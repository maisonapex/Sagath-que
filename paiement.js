// Page « Paiement » : la commande à gauche, le formulaire de paiement à droite, sans quitter le site.
// Les champs de carte appartiennent à Stripe : le numéro part directement chez eux, le site ne le voit jamais.
{
const S=window.SITE,{esc,ty,eur,pl,ico}=S,$=q=>document.querySelector(q);
const CADENAS=ico('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',18,2.4),RETOUR=ico('<path d="M19 12H5M11 6l-6 6 6 6"/>',20,2.4);
const NOMS={visa:'Visa',mastercard:'Mastercard',cb:'CB',amex:'American Express',paypal:'PayPal',applepay:'Apple Pay',googlepay:'Google Pay'};
const logos=l=>`<span class="logos">${l.map(n=>`<img src="img/pay/${n}.svg" alt="${NOMS[n]}" width="38" height="24">`).join('')}</span>`;
const CARTES=['visa','mastercard','cb','amex'];
let charge;
const stripeJs=()=>charge??=new Promise((ok,non)=>{const s=document.createElement('script');s.src=S.CFG.stripe||'https://js.stripe.com/endive/stripe.js';s.onload=ok;s.onerror=()=>{charge=null;s.remove();non(new Error('stripe.js'))};document.head.append(s)});
const STYLE={theme:'stripe',labels:'above',variables:{colorPrimary:'#c3123f',colorBackground:'#ffffff',colorText:'#1a1a1f',colorTextSecondary:'#5f5f6b',colorDanger:'#b3122f',fontFamily:'Figtree, system-ui, sans-serif',fontSizeBase:'16px',borderRadius:'8px',spacingUnit:'4px'},
 rules:{'.Input':{border:'1px solid #d5d5dd',boxShadow:'0 1px 2px #0000000d',padding:'12px'},'.Input:focus':{border:'1px solid #c3123f',boxShadow:'0 0 0 3px #c3123f26'},'.Label':{fontWeight:'600',fontSize:'14px'},'.AccordionItem':{border:'1px solid #d5d5dd',boxShadow:'none'}}};
const minutes=f=>{const r=Math.max(0,Math.round((f-Date.now())/1000));return`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`};
let tour=0,horloge=0;

function commande(o){const l=o.articles.map(a=>({...a,s:S.NO[a.i]})),k=l.filter(a=>a.kit).length,rem=S.remise(l.map(a=>a.s)),large=matchMedia('(min-width:900px)').matches;
 return`<section class="ckg"><div class="ckb"><div class="ckh"><button id="pann" type="button" aria-label="Annuler et revenir au panier">${RETOUR}<img src="logo-sagath7que.webp" alt="Sagath7que" width="1000" height="201"></button>${o.secret&&!/^pk_test/.test(o.cle)?'':`<span class="essai">${o.secret?'Mode test':'Aperçu'}</span>`}</div>
 <h1>Payer Sagath7que<strong id="ptot">${eur(o.montant)}</strong></h1><p class="ckt">${l.length>1?'Histoires réservées':'Histoire réservée'} pour toi pendant encore <b id="pdec">${minutes(o.fin)}</b></p>
 <details class="ckl" ${large?'open':''}><summary><span>Voir le détail (${pl(l.length,'histoire')})</span></summary><div class="rl">${l.map(({s})=>`<div>${S.cv(s,{t:0}).replace('<span class="du">50 min</span>','')}<p><b>${ty(s.t)}</b><small>${S.taille(s)}, exemplaire unique</small></p><span>${eur(S.prix(s))}</span></div>`).join('')}</div>
 ${k?`<p class="ckn"><span>${pl(k,'kit')} de publication</span><span>${o.offert?'Offert'+(k>1?'s':''):eur(k*S.kit())}</span></p>`:''}${rem?`<p class="ckn"><span>Remise de ${S.taux(l.length)} %, dès ${S.LOTS.find(([a])=>l.length>=a)[0]} histoires</span><span>−${eur(rem)}</span></p>`:''}<p class="ckn"><b>Total à payer</b><b>${eur(o.montant)}</b></p></details></div>
 <p class="ckp"><span>Propulsé par <img src="img/pay/stripe-blanc.svg" alt="Stripe" width="51" height="20"></span><a href="#cgv">Conditions</a><a href="#confidentialite">Confidentialité</a></p></section>`}

const PIED=m=>`<p class="err" id="perr" role="alert"></p><button class="payer-ok" id="pok" type="submit" ${m.demo?'':'disabled'}><span>Payer ${eur(m.montant)}</span>${CADENAS}</button><p class="sur">Paiement sécurisé et chiffré par Stripe. Ton numéro de carte va directement chez eux, nous ne le voyons jamais.</p>${logos([...CARTES,...m.paypal?['paypal']:[],'applepay','googlepay'])}`;

// Aperçu du site : la même page, avec une carte d'exemple déjà remplie. On ne peut rien y saisir.
const ICI='<p class="ici">C\'est à cette adresse que nous envoyons tes vidéos.</p>';
const exemple=o=>{const c=(n,v,x='')=>`<label ${x}>${n}<input value="${v}" readonly tabindex="-1"></label>`;return`<div class="rapides"><button type="submit" aria-label="Payer avec Apple Pay"><img src="img/pay/applepay-blanc.svg" alt="" width="51" height="24"></button><button type="submit" aria-label="Payer avec Google Pay"><img src="img/pay/googlepay-blanc.svg" alt="" width="56" height="23"></button></div><p class="oupar"><span>Ou payer par carte</span></p>
 <p class="note">Ceci est un aperçu : la carte est un exemple et rien n'est débité.</p>
 <h2>Coordonnées</h2>${c('E-mail','toi@exemple.fr')}${ICI}
 <h2>Moyen de paiement</h2><div class="moyens"><div class="moyen"><label class="choix"><input type="radio" name="moyen" value="carte" checked>Carte bancaire${logos(CARTES)}</label><div class="champs">${c('Numéro de carte','4242 4242 4242 4242','class="tout num"')}${c('Date d\'expiration','12 / 30')}${c('Code de sécurité','123')}${c('Pays','France','class="tout"')}</div></div>
 <div class="moyen"><label class="choix"><input type="radio" name="moyen" value="paypal">PayPal${logos(['paypal'])}</label><div class="champs"><p class="tout">PayPal s'ouvre pour valider le paiement, puis tu reviens ici.</p></div></div></div>${PIED({demo:1,montant:o.montant,paypal:1})}`};
const vrai=o=>`<div id="prapide"></div><p class="oupar" id="pou" hidden><span>Ou payer autrement</span></p>${/^pk_test/.test(o.cle)?'<p class="note">Mode test : utilise la carte 4242 4242 4242 4242, une date future et le code 123. Rien n\'est débité.</p>':''}
 <h2>Coordonnées</h2><div id="pmail"></div>${ICI}<h2>Moyen de paiement</h2><div id="pcarte"></div><span class="attente" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>${PIED({montant:o.montant,paypal:o.moyens?.includes('paypal')})}`;

const occupe=(b,oui,t)=>{b.classList.toggle('tourne',oui);b.disabled=oui;b.firstElementChild.textContent=t};
async function formulaire(o,moi){const f=$('#pform'),err=$('#perr'),ok=$('#pok');let va=0;
 try{await stripeJs();if(moi!==tour)return;
  const c=Stripe(o.cle,{locale:'fr'}).initCheckoutElementsSdk({clientSecret:o.secret,elementsOptions:{appearance:STYLE,fonts:[{family:'Figtree',src:`url(${location.origin}/fonts/figtree.woff2)`,weight:'300 900'}]}});
  const rapide=c.createExpressCheckoutElement({buttonHeight:48,paymentMethods:{paypal:'never',link:'never'}});rapide.on('availablepaymentmethodschange',e=>{const p=e.paymentMethods;$('#pou').hidden=!(p&&Object.values(p).some(Boolean))});rapide.mount('#prapide');
  c.createContactDetailsElement().mount('#pmail');c.createPaymentElement({layout:{type:'accordion',defaultCollapsed:false},wallets:{applePay:'never',googlePay:'never'}}).mount('#pcarte');
  const r=await c.loadActions();if(moi!==tour)return;if(r.type!=='success')throw new Error(r.error?.message);
  const total=x=>{$('#ptot').textContent=x.total.total.amount;if(!va)ok.firstElementChild.textContent='Payer '+x.total.total.amount};
  total(r.actions.getSession());c.on('change',total);ok.disabled=false;f.classList.add('pret');
  // si le paiement passe, Stripe ouvre la page « Mes achats »
  const confirme=async x=>{if(va)return;va=1;f.dataset.va=1;occupe(ok,true,'Paiement en cours…');err.textContent='';
   let d;try{d=await r.actions.confirm(x)}catch{d={type:'error',error:{}}}
   if(d.type==='error'&&moi===tour){va=0;delete f.dataset.va;err.textContent=d.error.message||'Le paiement n\'est pas passé. Vérifie ta carte et réessaie.';occupe(ok,false,'');total(r.actions.getSession());err.scrollIntoView({block:'center',behavior:S.calme?'auto':'smooth'})}};
  rapide.on('confirm',e=>confirme({expressCheckoutConfirmEvent:e}));
  f.onsubmit=e=>{e.preventDefault();e.stopPropagation();confirme()};
 }catch(e){if(moi!==tour)return;console.warn('paiement',e.message);f.classList.add('pret');err.innerHTML='Le formulaire de paiement ne s\'affiche pas. Rien n\'a été débité. <button type="button" id="preco">Réessayer</button>';$('#preco').onclick=()=>window.PAIEMENT()}}

window.PAIEMENT=()=>{const M=$('#paiement'),o=S.attente(),moi=++tour;clearInterval(horloge);if(!M)return;
 const rien=!o||o.fin<Date.now()||!o.articles.every(a=>S.NO[a.i]);document.body.classList.toggle('caisse',!rien);
 if(rien){if(o)S.rends();M.innerHTML='<header class="tete"><h1>Rien à payer pour l\'instant</h1><p>Choisis une histoire, ajoute-la au panier, puis reviens ici.</p><p style="margin-top:26px"><a class="btn" href="#tout">Voir les histoires</a></p></header>';return}
 const demo=!o.secret;M.innerHTML=`<div class="ck">${commande(o)}<form class="ckd" id="pform" novalidate><div>${demo?exemple(o):vrai(o)}</div></form></div>`;
 const f=$('#pform');$('#pann').onclick=()=>S.rends(1);
 horloge=setInterval(()=>{const d=$('#pdec');if(!d)return clearInterval(horloge);d.textContent=minutes(o.fin);if(o.fin<=Date.now()&&!f.dataset.va){clearInterval(horloge);S.rends(1,'Le temps est écoulé, tes histoires sont de nouveau en vente')}},1000);
 if(!demo)return formulaire(o,moi);
 const ok=$('#pok');f.onchange=()=>ok.firstElementChild.textContent=f.moyen.value==='paypal'?'Continuer avec PayPal':'Payer '+eur(o.montant);
 f.onsubmit=e=>{e.preventDefault();e.stopPropagation();if(f.dataset.va)return;f.dataset.va=1;occupe(ok,true,'Paiement en cours…');setTimeout(()=>{if(moi===tour&&f.isConnected)S.fini()},S.calme?0:1300)}};
window.PAIEMENT.prepare=()=>{if(S.CFG.api)stripeJs().catch(()=>{})};
if($('#paiement'))window.PAIEMENT();
}
