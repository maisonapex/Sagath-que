// Espace client : créer un compte, se connecter, retrouver toutes ses commandes sur tous ses appareils.
// Les comptes sont tenus par Supabase Auth (CFG.compte), qui hache les mots de passe. Sans CFG.compte, rien ne s'affiche.
if(window.SITE?.CFG.compte){
const S=window.SITE,{esc,ty,eur,pl,ico,CFG}=S,$=q=>document.querySelector(q);
const BONHOMME=ico('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-4 4-6 7.500-6s6.500 2 7.500 6"/>',24,2.4),FLECHE=ico('<path d="M5 12h14M13 6l6 6-6 6"/>',20,2.6);
const OEIL=ico('<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>',22,2.2);
const jour=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),num=n=>'S7-'+String(n).padStart(4,'0');
const jetons=()=>S.lire('achats',[]).map(a=>a.j); // les commandes connues de cet appareil

// ——— Connexion ———
let ses=S.lire('compte',null),vu=null,relance=null,mail='';
const garde=d=>{ses=d?{a:d.access_token,r:d.refresh_token,f:Date.now()+(d.expires_in-60)*1000,p:ses?.p||''}:null;if(!d)vu=null;S.ecrire('compte',ses);bouton()};
const auth=(chemin,corps,o={})=>fetch(CFG.compte+chemin,{method:'POST',signal:AbortSignal.timeout(12000),...o,headers:{apikey:CFG.cle,'content-type':'application/json',...o.headers},body:JSON.stringify(corps)});
const seul=f=>navigator.locks?navigator.locks.request('saga-compte',f):f(); // un seul onglet renouvelle à la fois
// Le jeton d'accès, renouvelé s'il est périmé. null : personne n'est connecté.
async function acces(){if(!ses)return null;if(ses.f>Date.now())return ses.a;
 return relance??=seul(async()=>{ses=S.lire('compte',null);if(!ses)return null;if(ses.f>Date.now())return ses.a;
  const r=await auth('/token?grant_type=refresh_token',{refresh_token:ses.r});if(r.ok){garde(await r.json());return ses.a}
  if(r.status<500&&r.status!==429){garde(null);return null}throw 0}).finally(()=>relance=null)}
const mots={400:'Cette adresse et ce mot de passe ne vont pas ensemble.',429:'Trop d\'essais. Attends une minute, puis réessaie.'},PANNE='Le compte ne répond pas. Réessaie dans un instant.';
async function connecte(email,password){const r=await auth('/token?grant_type=password',{email,password});if(!r.ok)throw new Error(mots[r.status]||PANNE);garde(await r.json())}
async function api(route,corps){const a=route==='compte'?await acces():null,r=await fetch(CFG.api+'/'+route,{method:'POST',signal:AbortSignal.timeout(20000),headers:{'content-type':'application/json',...a?{authorization:'Bearer '+a}:{}},body:JSON.stringify(corps)}),d=await r.json();
 if(!r.ok)throw Object.assign(new Error(d.erreur||PANNE),{code:r.status});return d}
async function charge(l=[]){try{vu=await api('compte',{jetons:l})}catch(e){if(e.code===401)garde(null);throw e}if(ses){ses.p=vu.prenom||vu.email;S.ecrire('compte',ses);bouton()}return vu}
async function quitte(){const a=ses?.a,mien=new Set(vu?.commandes.map(c=>c.jeton));if(a)auth('/logout?scope=local',{},{headers:{authorization:'Bearer '+a}}).catch(()=>{});
 // les commandes du compte y restent : on les retire de cet appareil, qui peut être partagé
 S.ecrire('achats',S.lire('achats',[]).filter(a=>!mien.has(a.j)));S.ecrire('nom','');garde(null);page();scrollTo(0,0);S.dit('Tu es déconnecté')}

// ——— Bouton de l'en-tête, menu, bas de page ———
$('#bpan').insertAdjacentHTML('beforebegin','<a id="bcompte" href="#compte"></a>');
$('#menu .gr')?.insertAdjacentHTML('beforeend','<a href="#compte" style="--i:8">Mon compte</a>');
$('footer nav a[href="#merci"]')?.insertAdjacentHTML('beforebegin','<a href="#compte">Mon compte</a>');
function bouton(){const b=$('#bcompte');b.classList.toggle('la',!!ses);b.innerHTML=ses?.p?`<b>${esc([...ses.p][0].toUpperCase())}</b>`:BONHOMME;b.setAttribute('aria-label',ses?'Mon compte':'Mon compte : me connecter')}
bouton();addEventListener('storage',e=>{if(e.key==='saga-compte'){ses=S.lire('compte',null);if(!ses)vu=null;bouton();page()}});

// ——— La carte, la même avant et après la création du compte ———
const carte=(nom,l1,l2)=>`<div class="cartec"><img src="logo-symbole.webp" alt="" width="420" height="409"><small>Carte de propriétaire</small><strong id="cnomc">${esc(nom)}</strong><span id="cmailc">${esc(l1)}</span><em>${l2}</em></div>`;
// le nom rétrécit pour tenir sur la carte
const ajuste=()=>{const e=$('#cnomc');if(e)e.style.setProperty('--n',Math.max(6.5,Math.min(14,88/[...e.textContent].length)))};

// ——— Créer un compte ou se connecter ———
function entree(M,neuf=!S.lire('connu',0)){const n=jetons().length,champ=(nom,type,t,x)=>`<label>${t}<input name="${nom}" type="${type}" ${x}></label>`;
 M.innerHTML=`<div class="cpt"><header><h1>${neuf?'Crée ton compte':'Content de te revoir'}</h1><p>${neuf?'Toutes tes commandes, sur tous tes appareils.':'Connecte-toi pour retrouver toutes tes commandes.'}</p></header>${carte(neuf?'Ton prénom':'Ton compte',mail||'ton adresse e-mail','Une histoire, un seul propriétaire')}
 <form id="cform" novalidate><div class="bascule" role="group" aria-label="Compte"><button type="button" data-neuf="1" aria-pressed="${neuf}">Créer un compte</button><button type="button" data-neuf="" aria-pressed="${!neuf}">Me connecter</button></div>
 ${neuf?champ('prenom','text','Prénom <i>si tu veux</i>','maxlength="40" autocomplete="given-name"'):''}${champ('email','email','Adresse e-mail',`autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="200" value="${esc(mail)}"`)}
 <label>Mot de passe${neuf?' <i>8 caractères ou plus</i>':''}<span class="mdp"><input name="mdp" type="password" maxlength="72" autocomplete="${neuf?'new':'current'}-password"><button type="button" id="voir" aria-label="Afficher le mot de passe" aria-pressed="false">${OEIL}</button></span></label>
 <p class="err" id="cerr" role="alert"></p><button class="btn" type="submit"><span>${neuf?'Créer mon compte':'Me connecter'}</span>${FLECHE}</button>
 ${n?`<p class="pti">${n>1?`Les ${n} commandes faites sur cet appareil seront ajoutées`:'La commande faite sur cet appareil sera ajoutée'} à ton compte.</p>`:''}${neuf?'<p class="pti">Ton compte sert à retrouver tes commandes, <a href="#confidentialite">rien d\'autre</a>.</p>':CFG.contact?`<p class="pti">Mot de passe oublié ? Écris-nous à <a href="mailto:${CFG.contact}?subject=Mot%20de%20passe%20oubli%C3%A9">${CFG.contact}</a>.</p>`:''}</form></div>`;
 const f=$('#cform'),err=$('#cerr'),b=f.querySelector('.btn');ajuste();
 f.querySelectorAll('[data-neuf]').forEach(x=>x.onclick=()=>{mail=f.email.value.trim();S.ecrire('connu',x.dataset.neuf?0:1);entree(M);$('#cform')[$('#cform').prenom&&!mail?'prenom':mail?'mdp':'email'].focus({preventScroll:true})});
 $('#voir').onclick=e=>{const o=f.mdp.type==='password';f.mdp.type=o?'text':'password';e.currentTarget.setAttribute('aria-pressed',o);e.currentTarget.setAttribute('aria-label',o?'Cacher le mot de passe':'Afficher le mot de passe')};
 if(f.prenom)f.prenom.oninput=()=>{$('#cnomc').textContent=f.prenom.value.trim()||'Ton prénom';ajuste();if(!S.calme)$('#cnomc').animate([{transform:'scale(1.06) rotate(-1.500deg)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,1.25,.4,1)'})};
 f.email.oninput=()=>$('#cmailc').textContent=f.email.value.trim()||'ton adresse e-mail';
 const rate=(m,c)=>{err.textContent=m;c?.focus();if(!S.calme)f.animate([{transform:'none'},{transform:'translateX(-8px)'},{transform:'translateX(7px)'},{transform:'none'}],{duration:300})};
 f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();if(b.disabled)return;const email=f.email.value.trim(),mdp=f.mdp.value;err.textContent='';
  if(!/^\S+@\S+\.\S{2,}$/.test(email))return rate('Écris ton adresse e-mail complète.',f.email);
  if(!mdp||neuf&&mdp.length<8)return rate(neuf?'Choisis un mot de passe d\'au moins 8 caractères.':'Écris ton mot de passe.',f.mdp);
  b.disabled=true;b.firstElementChild.textContent='Un instant…';
  try{let cree=neuf;
   if(neuf)try{await api('inscription',{email,mdp,prenom:f.prenom.value})}catch(x){if(x.code!==409)throw x;cree=false; // le compte existe déjà : et si c'était le bon mot de passe ?
    try{await connecte(email,mdp)}catch{mail=email;S.ecrire('connu',1);entree(M);$('#cerr').textContent='Tu as déjà un compte avec cette adresse. Entre ton mot de passe.';$('#cform').mdp.focus();return}}
   if(!ses)await connecte(email,mdp);S.ecrire('connu',1);mail='';await charge(jetons());if($('#compte')){montre(M,vu,cree);scrollTo(0,0)}
  }catch(x){if(!f.isConnected)return;b.disabled=false;b.firstElementChild.textContent=neuf?'Créer mon compte':'Me connecter';rate(x.code||Object.values(mots).includes(x.message)?x.message:PANNE)}}}

// ——— Le compte ———
const article=a=>{const s=S.NO[a.i];return`<li class="${a.f}">${s?S.cv(s,{t:0}):''}<b>${ty(a.t)}</b>${a.kit?'<small>Avec le kit</small>':''}</li>`};
const commande=(c,i)=>{const r=c.statut==='remboursee';return`<article class="cmd${r?' rend':''}" style="--i:${Math.min(i,8)}"><div class="cmi"><h3>Commande ${num(c.numero)}</h3><p>${jour(c.date)}</p><strong>${eur(c.montant)}</strong><p>${r?'Remboursée':pl(c.articles.length,'histoire')}</p></div><ul>${c.articles.map(article).join('')}</ul>${r?'':`<a class="btn b2" href="?commande=${esc(c.jeton)}#merci">${c.articles.length>1?'Commande et certificats':'Commande et certificat'}${FLECHE}</a>`}</article>`};
function montre(M,d,neuf){const ok=d.commandes.filter(c=>c.statut==='payee'),n=ok.reduce((t,c)=>t+c.articles.length,0),nom=d.prenom||d.email.split('@')[0];
 M.innerHTML=`<div class="cpt la"><header><h1>${neuf?'Bienvenue':'Bonjour'}${d.prenom?' '+esc(d.prenom):''}</h1><p>${n?`Tu as ${pl(n,'histoire')} à toi, en ${pl(ok.length,'commande')}.`:'Tes histoires apparaîtront ici dès ton premier achat.'}</p><p class="act2"><a class="btn" href="#tout">Voir les histoires</a><button class="btn b2" id="cquit">Me déconnecter</button></p></header>${carte(nom,d.email,`${n?pl(n,'histoire'):'Aucune histoire'}<i>Depuis le ${jour(d.depuis)}</i>`)}</div>
 ${d.commandes.length?`<section class="cmds"><h2>Mes commandes</h2>${d.commandes.map(commande).join('')}</section>`:''}
 <details class="cmdp"><summary>Changer mon mot de passe</summary><form id="cmdp" novalidate><input type="email" autocomplete="username" value="${esc(d.email)}" hidden><label>Nouveau mot de passe <i>8 caractères ou plus</i><input name="mdp" type="password" maxlength="72" autocomplete="new-password"></label><button class="btn b2">Enregistrer</button><p class="err" role="alert"></p></form></details>${CFG.contact?`<p class="pti">Pour corriger ou supprimer ton compte, écris à <a href="mailto:${CFG.contact}?subject=Mon%20compte">${CFG.contact}</a>.</p>`:''}`;
 ajuste();$('#cquit').onclick=quitte;
 const f=$('#cmdp');f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();const err=f.querySelector('.err'),b=f.querySelector('.btn');err.textContent='';if(f.mdp.value.length<8){err.textContent='Choisis un mot de passe d\'au moins 8 caractères.';f.mdp.focus();return}
  b.disabled=true;try{const a=await acces(),r=await auth('/user',{password:f.mdp.value},{method:'PUT',headers:{authorization:'Bearer '+a}});if(!r.ok){const x=await r.json().catch(()=>({}));throw new Error(x.error_code==='same_password'?'C\'est déjà ton mot de passe.':PANNE)}f.reset();f.parentElement.open=false;S.dit('Ton mot de passe est changé')}catch(x){err.textContent=/^C'est/.test(x.message)?x.message:PANNE}b.disabled=false};
 if(neuf&&!S.calme)setTimeout(()=>{const c=$('.cartec');if(!c)return;const r=c.getBoundingClientRect(),L=S.couche();S.eclats(L,r.left+r.width/2,r.top+r.height/2,34,260);setTimeout(()=>L.remove(),1500)},650)}
async function page(){const M=$('#compte');if(!M)return;if(!ses)return entree(M);
 if(vu)montre(M,vu);else M.innerHTML='<div class="cpt attend"><h1>On ouvre ton compte</h1><span class="attente" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>';
 const avant=JSON.stringify(vu);
 try{await charge();if(M.isConnected&&JSON.stringify(vu)!==avant)montre(M,vu)}catch{if(!M.isConnected)return;if(!ses)return entree(M);
  if(!vu){M.innerHTML=`<header class="tete"><h1>Ton compte ne répond pas</h1><p>Tes commandes ne sont pas perdues. Réessaie dans un instant.</p><p style="margin-top:26px"><button class="btn" id="creco">Réessayer</button></p></header>`;$('#creco').onclick=page}}}

// ——— Sur la page d'une commande : la ranger dans le compte ———
function range(c,j){if(!c||c.mode==='demo'||c.statut!=='payee')return'';
 if(c.compte)return`<aside class="garde"><p><b>Cette commande est rangée dans ton compte.</b></p><a class="btn b2" href="#compte">${ses?'Toutes mes commandes':'Me connecter'}</a></aside>`;
 mail=c.email||'';return`<aside class="garde"><p><b>${ses?'Ajoute cette commande à ton compte':'Garde toutes tes histoires au même endroit'}</b>${ses?'Tu la retrouveras sur tous tes appareils.':'Crée ton compte : tes commandes et tes certificats t\'y attendent, sur tous tes appareils.'}</p><button class="btn" data-range="${esc(j)}">${ses?'Ajouter à mon compte':'Créer mon compte'}</button></aside>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-range]');if(!b)return;if(!ses){location.hash='compte';return}
 b.disabled=true;try{await charge([b.dataset.range]);location.hash='compte'}catch{b.disabled=false;if(!ses)location.hash='compte';else S.dit(PANNE)}});

window.COMPTE={page,range,la:()=>!!ses,
 // pour l'achat : dit à la vente quel compte achète. Un souci de compte n'empêche jamais d'acheter.
 entete:async()=>{try{const a=await Promise.race([acces(),new Promise(r=>setTimeout(r,4000))]);return a?{authorization:'Bearer '+a}:{}}catch{return{}}}};
}
