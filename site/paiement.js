// Page « Paiement » : le formulaire de carte est affiché ici, dans le site.
// Les champs de carte appartiennent à Stripe : le numéro part directement chez eux, le site ne le voit jamais.
{
const S=window.SITE,{esc,ty,eur,pl,ico}=S,$=q=>document.querySelector(q);
const CADENAS=ico('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',18,2.6);
let charge;
const stripeJs=()=>charge??=new Promise((ok,non)=>{const s=document.createElement('script');s.src=S.CFG.stripe||'https://js.stripe.com/endive/stripe.js';s.onload=ok;s.onerror=()=>{charge=null;s.remove();non(new Error('stripe.js'))};document.head.append(s)});
const STYLE={theme:'stripe',labels:'above',variables:{colorPrimary:'#c3123f',colorBackground:'#ffffff',colorText:'#1f0018',colorTextSecondary:'#75405c',colorDanger:'#b3122f',fontFamily:'Figtree, system-ui, sans-serif',fontSizeBase:'16px',borderRadius:'14px',spacingUnit:'4px'},
 rules:{'.Input':{border:'2px solid #e3cbb6',boxShadow:'none',padding:'13px 14px'},'.Input:focus':{border:'2px solid #1f0018',boxShadow:'none'},'.Label':{fontWeight:'700'},'.Tab':{border:'2px solid #e3cbb6',boxShadow:'none'},'.Tab--selected':{border:'2px solid #1f0018',boxShadow:'none'}}};
const minutes=f=>{const r=Math.max(0,Math.round((f-Date.now())/1000));return`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`};
let tour=0,horloge=0;

function recapitulatif(o){const l=o.articles.map(a=>({...a,s:S.NO[a.i]})),k=l.filter(a=>a.kit).length;return`<aside class="recap"><h2>${pl(l.length,'histoire')}</h2><div class="rl">${l.map(({s,kit})=>`<div>${S.cv(s,{t:0}).replace('<span class="du">50 min</span>','')}<p><b>${ty(s.t)}</b><small>${S.taille(s)}${kit?', avec le kit':''}</small></p><span>${eur(S.PRIX[s.f])}</span></div>`).join('')}${k?`<div class="rk"><p>${pl(k,'kit')} de publication</p><span>${o.offert?'Offert'+(k>1?'s':''):eur(k*S.KIT)}</span></div>`:''}</div><p class="tot">Total <strong id="ptot">${eur(o.montant)}</strong></p></aside>`}

async function formulaire(o,moi){const f=$('#pform'),err=$('#perr'),ok=$('#pok');
 try{await stripeJs();if(moi!==tour)return;
  const c=Stripe(o.cle,{locale:'fr'}).initCheckoutElementsSdk({clientSecret:o.secret,elementsOptions:{appearance:STYLE,fonts:[{family:'Figtree',src:`url(${location.origin}/fonts/figtree.woff2)`,weight:'300 900'}]}});
  c.createContactDetailsElement().mount('#pmail');c.createPaymentElement({layout:'tabs'}).mount('#pcarte');
  const r=await c.loadActions();if(moi!==tour)return;if(r.type!=='success')throw new Error(r.error?.message);
  const total=x=>{$('#ptot').textContent=x.total.total.amount;if(!ok.dataset.va)ok.textContent='Payer '+x.total.total.amount};
  total(r.actions.getSession());c.on('change',total);ok.disabled=false;f.classList.add('pret');
  f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();if(ok.dataset.va)return;ok.dataset.va=1;ok.disabled=true;ok.textContent='Paiement en cours…';err.textContent='';
   // si le paiement passe, Stripe ouvre la page « Mes achats »
   let x;try{x=await r.actions.confirm()}catch{x={type:'error',error:{}}}
   if(x.type==='error'&&moi===tour){err.textContent=x.error.message||'Le paiement n\'est pas passé. Vérifie ta carte et réessaie.';delete ok.dataset.va;ok.disabled=false;total(r.actions.getSession());err.scrollIntoView({block:'center',behavior:S.calme?'auto':'smooth'})}};
 }catch(e){if(moi!==tour)return;console.warn('paiement',e.message);f.classList.add('pret');err.innerHTML='Le formulaire de paiement ne s\'affiche pas. Rien n\'a été débité. <button type="button" id="preco">Réessayer</button>';$('#preco').onclick=()=>window.PAIEMENT()}}

window.PAIEMENT=()=>{const M=$('#paiement'),o=S.attente(),moi=++tour;clearInterval(horloge);if(!M)return;
 if(!o||o.fin<Date.now()||!o.articles.every(a=>S.NO[a.i])){if(o)S.rends();M.innerHTML='<header class="tete"><h1>Rien à payer pour l\'instant</h1><p>Choisis une histoire, ajoute-la au panier, puis reviens ici.</p><p style="margin-top:26px"><a class="btn" href="#tout">Voir les histoires</a></p></header>';return}
 const demo=!o.secret;
 M.innerHTML=`<header class="tete"><h1>Paiement</h1><p>${o.articles.length>1?'Tes histoires sont réservées':'Ton histoire est réservée'} pour toi pendant encore <b class="dec2" id="pdec">${minutes(o.fin)}</b></p></header>
 <div class="pg"><form class="pcarte" id="pform" novalidate>${demo?`<h2>Ta carte</h2><div class="faux"><span>Carte bancaire</span><span>Apple Pay</span><span>Google Pay</span></div><p>Aperçu du site : sur le vrai site, le formulaire de carte s'affiche ici même, sans quitter la page. Rien n'est débité, ce bouton simule un achat.</p><button class="btn" type="submit">Simuler le paiement</button>`
  :`<div id="pmail"></div><div id="pcarte"></div><span class="attente" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><p class="err" id="perr" role="alert"></p><button class="btn" id="pok" type="submit" disabled>Payer ${eur(o.montant)}</button>`}<p class="sur">${CADENAS}<span>Paiement sécurisé par Stripe. Ta carte va directement chez eux, nous ne la voyons jamais.</span></p></form>${recapitulatif(o)}</div><button class="ann" id="pann">Annuler et revenir au panier</button>`;
 $('#pann').onclick=()=>S.rends(1);
 horloge=setInterval(()=>{const d=$('#pdec');if(!d)return clearInterval(horloge);d.textContent=minutes(o.fin);if(o.fin<=Date.now()&&!$('#pok')?.dataset.va){clearInterval(horloge);S.rends(1,'Le temps est écoulé, tes histoires sont de nouveau en vente')}},1000);
 if(demo)$('#pform').onsubmit=e=>{e.preventDefault();e.stopPropagation();S.fini()};else formulaire(o,moi)};
window.PAIEMENT.prepare=()=>{if(S.CFG.api)stripeJs().catch(()=>{})};
if($('#paiement'))window.PAIEMENT();
}
