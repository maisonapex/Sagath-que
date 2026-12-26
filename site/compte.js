// Espace client : créer un compte, se connecter, et retrouver sur tous ses appareils ses histoires, ses favoris, ses commandes et sa carte.
// Les comptes sont tenus par Supabase Auth (CFG.compte), qui hache les mots de passe. Sans CFG.compte, rien ne s'affiche.
if(window.SITE?.CFG.compte){
const S=window.SITE,{esc,ty,eur,pl,ico,CFG}=S,$=q=>document.querySelector(q);
const BONHOMME=ico('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-4 4-6 7.500-6s6.500 2 7.500 6"/>',24,2.4),FLECHE=ico('<path d="M5 12h14M13 6l6 6-6 6"/>',20,2.6);
const OEIL=ico('<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>',22,2.2);
const jour=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),num=n=>'S7-'+String(n).padStart(4,'0');
const jetons=()=>S.lire('achats',[]).map(a=>a.j); // les commandes connues de cet appareil

// ——— Connexion ———
let ses=S.lire('compte',null),vu=null,relance=null,mail='';
const garde=d=>{ses=d?{a:d.access_token,r:d.refresh_token,f:Date.now()+(d.expires_in-60)*1000,p:ses?.p||'',m:ses?.m||'',c:ses?.c||[]}:null;if(!d)vu=null;S.ecrire('compte',ses);bouton()};
const auth=(chemin,corps,o={})=>fetch(CFG.compte+chemin,{method:'POST',signal:AbortSignal.timeout(12000),...o,headers:{apikey:CFG.cle,'content-type':'application/json',...o.headers},body:JSON.stringify(corps)});
const seul=f=>navigator.locks?navigator.locks.request('saga-compte',f):f(); // un seul onglet renouvelle à la fois
// Le jeton d'accès, renouvelé s'il est périmé. null : personne n'est connecté.
async function acces(){if(!ses)return null;if(ses.f>Date.now())return ses.a;
 return relance??=seul(async()=>{ses=S.lire('compte',null);if(!ses)return null;if(ses.f>Date.now())return ses.a;
  const r=await auth('/token?grant_type=refresh_token',{refresh_token:ses.r});if(r.ok){garde(await r.json());return ses.a}
  if(r.status<500&&r.status!==429){garde(null);return null}throw 0}).finally(()=>relance=null)}
const mots={400:'Cette adresse et ce mot de passe ne vont pas ensemble.',429:'Trop d\'essais. Attends une minute, puis réessaie.'},PANNE='Le compte ne répond pas. Réessaie dans un instant.';
async function connecte(email,password){const r=await auth('/token?grant_type=password',{email,password});if(!r.ok)throw new Error(mots[r.status]||PANNE);garde(await r.json())}
async function api(route,corps){const a=route==='inscription'?null:await acces(),r=await fetch(CFG.api+'/'+route,{method:'POST',signal:AbortSignal.timeout(20000),headers:{'content-type':'application/json',...a?{authorization:'Bearer '+a}:{}},body:JSON.stringify(corps)}),d=await r.json();
 if(!r.ok)throw Object.assign(new Error(d.erreur||PANNE),{code:r.status});return d}
// Les favoris ajoutés ou retirés sur cet appareil attendent dans « favq » d'être rangés dans le compte.
let envoi;const enFile=()=>Object.keys(S.lire('favq',{})).length;
async function envoie(){const f=S.lire('favq',{}),l=Object.keys(f);if(!ses||!l.length)return;const d=await api('ranger',{plus:l.filter(i=>f[i]).map(Number),moins:l.filter(i=>!f[i]).map(Number)}),g=S.lire('favq',{});
 l.forEach(i=>{if(g[i]===f[i])g[i]=undefined});S.ecrire('favq',g);if(!enFile())S.prendsFav(d.favoris)}
function aime(i,oui){S.ecrire('favq',{...S.lire('favq',{}),[i]:oui?1:0});if(!ses)return;clearTimeout(envoi);envoi=setTimeout(()=>envoie().catch(()=>{}),500)}
async function charge(l=[]){await envoie().catch(()=>{});try{vu=await api('compte',{jetons:l})}catch(e){if(e.code===401)garde(null);throw e}
 if(!enFile())S.prendsFav(vu.favoris);miennes(vu).forEach(a=>{if(vu.favoris.includes(a.i))S.aime(a.i,false)}); // une histoire achetée quitte les favoris
 if(vu.chaine&&!S.lire('nom',''))S.ecrire('nom',vu.chaine);
 if(ses){ses.p=vu.prenom||vu.email;ses.m=vu.email;if(vu.cartes)ses.c=vu.cartes.filter(bonne).map(({id,fin})=>({id,fin}));S.ecrire('compte',ses);bouton()}return vu}
const bonne=c=>new Date(c.an,c.mois,1)>Date.now();
async function quitte(){const a=ses?.a,mien=new Set(vu?.commandes.map(c=>c.jeton));if(a)auth('/logout?scope=local',{},{headers:{authorization:'Bearer '+a}}).catch(()=>{});
 // les commandes du compte y restent : on les retire de cet appareil, qui peut être partagé
 S.ecrire('achats',S.lire('achats',[]).filter(a=>!mien.has(a.j)));S.ecrire('nom','');S.ecrire('favq',{});S.prendsFav([]);S.ecrire('vues',[]);onglet='histoires';garde(null);page();scrollTo(0,0);S.dit('Tu es déconnecté')}

// ——— Bouton de l'en-tête, menu, bas de page ———
$('#bpan').insertAdjacentHTML('beforebegin','<a id="bcompte" href="#compte"></a>');
$('#menu .gr')?.insertAdjacentHTML('beforeend','<a href="#compte" style="--i:9">Mon compte</a>');
$('footer nav a[href="#merci"]')?.insertAdjacentHTML('beforebegin','<a href="#compte">Mon compte</a>');
function bouton(){const b=$('#bcompte');b.classList.toggle('la',!!ses);b.innerHTML=ses?.p?`<b>${esc([...ses.p][0].toUpperCase())}</b>`:BONHOMME;b.setAttribute('aria-label',ses?'Mon compte':'Mon compte : me connecter')}
bouton();addEventListener('storage',e=>{if(e.key==='saga-compte'){ses=S.lire('compte',null);if(!ses)vu=null;bouton();page()}});

// ——— La carte, la même avant et après la création du compte ———
const carte=(nom,l1,l2)=>`<div class="cartec"><img src="logo-symbole.webp" alt="" width="420" height="409"><small>Carte de propriétaire</small><strong id="cnomc">${esc(nom)}</strong><span id="cmailc">${esc(l1)}</span><em>${l2}</em></div>`;
// le nom rétrécit pour tenir sur la carte
const ajuste=()=>{const e=$('#cnomc');if(e)e.style.setProperty('--n',Math.max(6.5,Math.min(14,88/[...e.textContent].length)))};

// ——— Créer un compte ou se connecter ———
function entree(M,neuf=!S.lire('connu',0)){const n=jetons().length,nf=S.lire('favoris',[]).length,champ=(nom,type,t,x)=>`<label>${t}<input name="${nom}" type="${type}" ${x}></label>`;
 M.innerHTML=`<div class="cpt"><header><h1>${neuf?'Crée ton compte':'Content de te revoir'}</h1><p>${neuf?'Tes histoires, tes favoris et tes commandes, sur tous tes appareils.':'Connecte-toi pour retrouver tes histoires et tes favoris.'}</p></header>${carte(neuf?'Ton prénom':'Ton compte',mail||'ton adresse e-mail','Une histoire, un seul propriétaire')}
 <form id="cform" novalidate><div class="bascule" role="group" aria-label="Compte"><button type="button" data-neuf="1" aria-pressed="${neuf}">Créer un compte</button><button type="button" data-neuf="" aria-pressed="${!neuf}">Me connecter</button></div>
 ${neuf?champ('prenom','text','Prénom <i>si tu veux</i>','maxlength="40" autocomplete="given-name"'):''}${champ('email','email','Adresse e-mail',`autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="200" value="${esc(mail)}"`)}
 <label>Mot de passe${neuf?' <i>8 caractères ou plus</i>':''}<span class="mdp"><input name="mdp" type="password" maxlength="72" autocomplete="${neuf?'new':'current'}-password"><button type="button" id="voir" aria-label="Afficher le mot de passe" aria-pressed="false">${OEIL}</button></span></label>
 <p class="err" id="cerr" role="alert"></p><button class="btn" type="submit"><span>${neuf?'Créer mon compte':'Me connecter'}</span>${FLECHE}</button>
 ${n?`<p class="pti">${n>1?`Les ${n} commandes faites sur cet appareil seront ajoutées`:'La commande faite sur cet appareil sera ajoutée'} à ton compte.</p>`:''}${nf?`<p class="pti"><a href="#favoris">${nf>1?`Tes ${nf} favoris`:'Ton favori'}</a> ${nf>1?'seront gardés':'sera gardé'} dans ton compte.</p>`:''}${neuf?'<p class="pti">Ton compte sert à retrouver tes histoires, tes favoris et ta carte, <a href="#confidentialite">rien d\'autre</a>.</p>':CFG.contact?`<p class="pti">Mot de passe oublié ? Écris-nous à <a href="mailto:${CFG.contact}?subject=Mot%20de%20passe%20oubli%C3%A9">${CFG.contact}</a>.</p>`:''}</form></div>`;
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
const ICONES={histoires:'<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M10.500 9.200v5.600l4.600-2.800z" fill="currentColor"/>',favoris:'<path d="M12 20.300C6.500 16.400 3.400 13.200 3.400 9.300a4.500 4.500 0 0 1 8.600-1.900 4.500 4.500 0 0 1 8.600 1.900c0 3.900-3.100 7.100-8.600 11z"/>',commandes:'<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8.500h6M9 12.500h6"/>',carte:'<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18M6.500 14.500h4"/>',infos:'<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-4 4-6 7.500-6s6.500 2 7.500 6"/>'};
const ONGLETS={histoires:'Histoires',favoris:'Favoris',commandes:'Commandes',carte:'Ma carte',infos:'Infos'};
let onglet=new URLSearchParams(location.search).has('carte')?'carte':'histoires';
// Mes histoires : une ligne par histoire achetée, avec le nombre d'épisodes déjà publiés
const payees=d=>d.commandes.filter(c=>c.statut==='payee'),miennes=d=>payees(d).flatMap(c=>c.articles.map(a=>({...a,jeton:c.jeton,max:a.f==='short'?S.NO[a.i]?.e||1:1}))),fait=(d,a)=>Math.min(a.max,d.suivi[a.i]||0);
const etape=(d,a)=>{const n=fait(d,a),fini=n===a.max;return a.f==='long'?`<button class="pub" data-pub="${a.i}" data-n="${fini?0:1}" aria-pressed="${fini}">${fini?'Publiée':'Je l\'ai publiée'}</button>`:`<div class="pas2"><button data-pub="${a.i}" data-n="${n-1}" ${n?'':'disabled'} aria-label="Retirer un épisode publié">−</button><span><b>${n}</b> sur ${a.max} publiés</span><button data-pub="${a.i}" data-n="${n+1}" ${fini?'disabled':''} aria-label="Ajouter un épisode publié">+</button></div>`};
const ligne=(d,a,i)=>{const s=S.NO[a.i],n=fait(d,a);return`<li class="his ${a.f}${n===a.max?' finie':''}" data-i="${a.i}" style="--i:${Math.min(i,8)};--p:${n/a.max}">${s?S.cv(s,{h:1,tag:'a',t:0,x:`aria-label="${esc(a.t)}"`}):''}<div><h3>${ty(a.t)}</h3><p>${s?S.taille(s):''}${a.kit?', avec le kit':''}</p><i class="jau"></i>${etape(d,a)}<a class="cer" href="?commande=${esc(a.jeton)}#merci">Mon certificat</a></div></li>`};
const bilan=d=>{const l=miennes(d),r=l.reduce((t,a)=>t+(a.f==='short'?a.max-fait(d,a):0),0),v=l.filter(a=>a.f==='long'&&!fait(d,a)).length;return r||v?`Il te reste ${[r&&S.pl(r,'épisode'),v&&(v>1?v+' vidéos longues':'une vidéo longue')].filter(Boolean).join(' et ')} à publier${r>1?`. À un épisode par jour, ça fait ${r} jours de contenu`:''}.`:'Tout est publié, bravo.'};
const VUES={
histoires(d){const l=miennes(d);return`${l.length?`<div class="tit"><h2>Mes histoires</h2><p id="cbilan">${bilan(d)}</p></div><ul class="hiss">${l.map((a,i)=>ligne(d,a,i)).join('')}</ul>`:'<div class="tit"><h2>Mes histoires</h2><p>Elles apparaîtront ici dès ton premier achat, avec ton certificat de propriétaire et le suivi de tes publications.</p></div><p class="act2"><a class="btn" href="#tout">Voir les histoires</a></p>'}${S.pourToi(l.map(a=>a.i))}`},
favoris(d){const n=S.lire('favoris',[]).length;return`<div class="tit"><h2>Mes favoris</h2><p>${n?'Gardés pour plus tard. Le premier qui paie une histoire l\'obtient.':'Touche le cœur d\'une histoire pour la garder ici et l\'acheter plus tard.'}</p></div>${S.mesFav(miennes(d).map(a=>a.i))}`},
commandes(d){return`<div class="tit"><h2>Mes commandes</h2>${d.commandes.length?'':'<p>Tu n\'as pas encore passé de commande.</p>'}</div>${d.commandes.length?`<section class="cmds">${d.commandes.map(commande).join('')}</section>`:'<p class="act2"><a class="btn" href="#tout">Voir les histoires</a></p>'}`},
carte(d){const l=d.cartes,v=window.PAIEMENT.visage;return`<div class="tit"><h2>Ma carte</h2><p>${!l?'Tes cartes ne répondent pas pour le moment. Réessaie dans un instant.':l.length?'Dans ton panier, un seul bouton suffit pour payer. Rien n\'est jamais débité sans toi.':'Enregistre ta carte une fois. Ensuite, dans ton panier, un seul bouton suffit pour payer.'}</p></div>${l?`<ul class="cbs">${l.map((c,i)=>`<li class="cb" style="--i:${i}"><span>${v(c.marque,c.fin)}</span><p>${bonne(c)?'Expire en':'Expirée depuis'} ${String(c.mois).padStart(2,'0')}/${String(c.an).slice(-2)}</p><button data-retire="${esc(c.id)}">Retirer</button></li>`).join('')}</ul><div id="cajout">${l.length<5?`<button class="btn ${l.length?'b2':''}" data-ajcarte>${l.length?'Ajouter une autre carte':'Ajouter ma carte'}</button><p class="err" role="alert"></p>`:''}</div>`:''}<p class="pti">Ta carte est gardée par Stripe, qui gère nos paiements. Nous ne voyons que ses 4 derniers chiffres et sa date d'expiration.</p>`},
infos(d){return`<div class="tit"><h2>Mes infos</h2></div><div class="deux"><form id="cfic" class="fo" novalidate><label>Prénom<input name="prenom" maxlength="40" autocomplete="given-name" value="${esc(d.prenom||'')}"></label><label>Nom de ta chaîne <i>écrit sur tes certificats</i><input name="chaine" maxlength="40" value="${esc(d.chaine||'')}"></label><label>Adresse e-mail<input type="email" value="${esc(d.email)}" readonly></label><button class="btn">Enregistrer</button><p class="err" role="alert"></p></form>
 <div><form id="cmdp" class="fo" novalidate><input type="email" autocomplete="username" value="${esc(d.email)}" hidden><label>Nouveau mot de passe <i>8 caractères ou plus</i><input name="mdp" type="password" maxlength="72" autocomplete="new-password"></label><button class="btn b2">Changer mon mot de passe</button><p class="err" role="alert"></p></form><p class="act2"><button class="btn b2" id="cquit">Me déconnecter</button></p>${CFG.contact?`<p class="pti">Pour changer ton adresse ou supprimer ton compte, écris à <a href="mailto:${CFG.contact}?subject=Mon%20compte">${CFG.contact}</a>.</p>`:''}</div></div>`}};
const compteurs=d=>({histoires:miennes(d).length,favoris:S.lire('favoris',[]).length,commandes:d.commandes.length});
function vue(d){const C=compteurs(d);$('#cong').innerHTML=Object.entries(ONGLETS).map(([k,t])=>`<button role="tab" id="o-${k}" data-ong="${k}" aria-selected="${k===onglet}" aria-controls="cvue" ${k===onglet?'':'tabindex="-1"'}>${ico(ICONES[k],24,2.2)}<span>${t}</span>${k in C?`<em ${k==='favoris'?'data-nfav':''}>${C[k]||''}</em>`:''}</button>`).join('');
 const V=$('#cvue');V.setAttribute('aria-labelledby','o-'+onglet);V.innerHTML=VUES[onglet](d);V.dataset.o=onglet;branche(d)}
function montre(M,d,neuf){const l=miennes(d),n=l.length,nom=d.prenom||d.email.split('@')[0];
 M.innerHTML=`<div class="cpt la"><header><h1>${neuf?'Bienvenue':'Bonjour'}${d.prenom?' '+esc(d.prenom):''}</h1><p>${n?`Tu as ${pl(n,'histoire')} à toi, et à personne d'autre.`:'Garde ici les histoires qui te plaisent.'}</p></header>${carte(d.chaine||nom,d.email,`${n?pl(n,'histoire'):'Aucune histoire'}<i>Depuis le ${jour(d.depuis)}</i>`)}</div><div class="cong" id="cong" role="tablist" aria-label="Mon compte"></div><div id="cvue" role="tabpanel" tabindex="-1"></div>`;
 ajuste();vue(d);
 if(neuf&&!S.calme)setTimeout(()=>{const c=$('.cartec');if(!c)return;const r=c.getBoundingClientRect(),L=S.couche();S.eclats(L,r.left+r.width/2,r.top+r.height/2,34,260);setTimeout(()=>L.remove(),1500)},650)}
// Un petit formulaire du compte : fait() rend le message à afficher, ou lance une erreur
const forme=(f,fait)=>{if(!f)return;const err=f.querySelector('.err'),b=f.querySelector('.btn');f.onsubmit=async e=>{e.preventDefault();e.stopPropagation();if(b.disabled)return;err.textContent='';b.disabled=true;try{S.dit(await fait())}catch(x){err.textContent=x.clair||PANNE}b.disabled=false}};
const clair=m=>Object.assign(new Error(m),{clair:m});
function branche(d){const q=$('#cquit');if(q)q.onclick=quitte;
 forme($('#cfic'),async()=>{const f=$('#cfic'),x={prenom:f.prenom.value.trim(),chaine:f.chaine.value.trim()};await api('ranger',{fiche:x});if(x.chaine)S.ecrire('nom',x.chaine);Object.assign(vu,{prenom:x.prenom||null,chaine:x.chaine||null});ses.p=x.prenom||vu.email;S.ecrire('compte',ses);bouton();$('#cnomc').textContent=x.chaine||x.prenom||vu.email.split('@')[0];ajuste();$('.cpt.la h1').textContent='Bonjour'+(x.prenom?' '+x.prenom:'');return'C\'est enregistré'});
 forme($('#cmdp'),async()=>{const f=$('#cmdp');if(f.mdp.value.length<8){f.mdp.focus();throw clair('Choisis un mot de passe d\'au moins 8 caractères.')}const a=await acces(),r=await auth('/user',{password:f.mdp.value},{method:'PUT',headers:{authorization:'Bearer '+a}});if(!r.ok){const x=await r.json().catch(()=>({}));throw x.error_code==='same_password'?clair('C\'est déjà ton mot de passe.'):new Error(PANNE)}f.reset();return'Ton mot de passe est changé'})}
// Ajouter une carte : le formulaire de Stripe s'ouvre dans la page
async function ajoute(b){const Z=$('#cajout'),err=Z.querySelector('.err');b.disabled=true;err.textContent='';
 try{const o=await api('carte',{retour:location.origin});if(!Z.isConnected)return;window.PAIEMENT.carte(Z,o,vu.email,async()=>{const n=vu.cartes?.length||0;await charge();if((vu.cartes?.length||0)<=n){await new Promise(r=>setTimeout(r,1500));await charge()}if(onglet==='carte'&&$('#cong'))vue(vu);S.dit('Ta carte est enregistrée')})}
 catch(x){b.disabled=false;err.textContent=x.code&&x.code!==500?x.message:PANNE}}
document.addEventListener('click',async e=>{const q=x=>e.target.closest(x);let b;
 if(b=q('[data-ong]')){if(!vu)return;onglet=b.dataset.ong;vue(vu);$('#o-'+onglet).focus({preventScroll:true});const y=$('#cong').getBoundingClientRect().top;if(y<60)scrollBy({top:y-76,behavior:S.calme?'auto':'smooth'});return}
 if(b=q('[data-ajcarte]'))return ajoute(b);
 if(b=q('[data-retire]')){if(!b.dataset.sur){b.dataset.sur=1;b.textContent='Retirer pour de bon ?';setTimeout(()=>{if(b.isConnected){b.textContent='Retirer';b.dataset.sur=''}},4000);return}
  b.disabled=true;try{const d=await api('carte',{retire:b.dataset.retire});vu.cartes=d.cartes;ses.c=d.cartes.filter(bonne).map(({id,fin})=>({id,fin}));S.ecrire('compte',ses);if(onglet==='carte')vue(vu);S.dit('Carte retirée')}catch{b.disabled=false;S.dit(PANNE)}return}
 if(b=q('[data-pub]')){const i=+b.dataset.pub,n=+b.dataset.n,avant=vu.suivi[i]||0,li=b.closest('.his'),a=miennes(vu).find(x=>x.i===i);vu.suivi[i]=n;
  const pose=()=>{const v=fait(vu,a),p=li.querySelector('.pas2,.pub'),x=b.getAttribute('aria-label');li.style.setProperty('--p',v/a.max);li.classList.toggle('finie',v===a.max);p.outerHTML=etape(vu,a);(li.querySelector(x?`[aria-label="${x}"]:not(:disabled)`:'.pub')||li.querySelector('[data-pub]:not(:disabled)'))?.focus({preventScroll:true});$('#cbilan').textContent=bilan(vu)};pose();
  if(n===a.max&&!S.calme){const r=li.querySelector('.cv').getBoundingClientRect(),L=S.couche();S.eclats(L,r.left+r.width/2,r.top+r.height/2,20,130);setTimeout(()=>L.remove(),1500)}
  clearTimeout(li.t);li.t=setTimeout(()=>api('ranger',{suivi:{i,n:vu.suivi[i]}}).catch(()=>{vu.suivi[i]=avant;if(li.isConnected)pose();S.dit(PANNE)}),600);return}});
// flèches du clavier entre les onglets
document.addEventListener('keydown',e=>{const o=e.target.closest?.('[data-ong]'),k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!o||!k)return;const l=Object.keys(ONGLETS);e.preventDefault();$('#o-'+l[(l.indexOf(o.dataset.ong)+k+l.length)%l.length]).click()});
// Retour de la banque après l'ajout d'une carte
function retourCarte(){if(!new URLSearchParams(location.search).has('carte'))return;history.replaceState(null,'',location.pathname+'#compte');S.dit(vu.cartes?.length?'Ta carte est enregistrée':'Ta carte n\'a pas été enregistrée')}
async function page(){const M=$('#compte');if(!M)return;if(!ses)return entree(M);
 if(vu)montre(M,vu);else M.innerHTML='<div class="cpt attend"><h1>On ouvre ton compte</h1><span class="attente" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>';
 const avant=JSON.stringify(vu);
 try{await charge();if(M.isConnected&&JSON.stringify(vu)!==avant)montre(M,vu);retourCarte()}catch{if(!M.isConnected)return;if(!ses)return entree(M);
  if(!vu){M.innerHTML=`<header class="tete"><h1>Ton compte ne répond pas</h1><p>Rien n'est perdu. Réessaie dans un instant.</p><p style="margin-top:26px"><button class="btn" id="creco">Réessayer</button></p></header>`;$('#creco').onclick=page}}}

// ——— Sur la page d'une commande : la ranger dans le compte ———
function range(c,j){if(!c||c.mode==='demo'||c.statut!=='payee')return'';
 if(c.compte)return`<aside class="garde"><p><b>Cette commande est rangée dans ton compte.</b></p><a class="btn b2" href="#compte">${ses?'Toutes mes commandes':'Me connecter'}</a></aside>`;
 mail=c.email||'';return`<aside class="garde"><p><b>${ses?'Ajoute cette commande à ton compte':'Garde toutes tes histoires au même endroit'}</b>${ses?'Tu la retrouveras sur tous tes appareils.':'Crée ton compte : tes histoires, tes certificats et tes favoris t\'y attendent, sur tous tes appareils.'}</p><button class="btn" data-range="${esc(j)}">${ses?'Ajouter à mon compte':'Créer mon compte'}</button></aside>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-range]');if(!b)return;if(!ses){location.hash='compte';return}
 b.disabled=true;try{await charge([b.dataset.range]);location.hash='compte'}catch{b.disabled=false;if(!ses)location.hash='compte';else S.dit(PANNE)}});

window.COMPTE={page,range,aime,la:()=>!!ses,
 // la carte enregistrée à proposer dans le panier, et l'adresse à remplir d'avance au paiement
 carte:()=>ses?.c?.[0],mail:()=>ses?.m||'',
 // pour l'achat : dit à la vente quel compte achète. Un souci de compte n'empêche jamais d'acheter.
 entete:async()=>{try{const a=await Promise.race([acces(),new Promise(r=>setTimeout(r,4000))]);return a?{authorization:'Bearer '+a}:{}}catch{return{}}}};
}
