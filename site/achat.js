// Page « Mes achats » : après le paiement, l'envoi des vidéos par e-mail et le certificat de propriétaire unique.
{
const S=window.SITE,{esc,ty,eur,pl,ico}=S,$=q=>document.querySelector(q);
const T=ico('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',20,2.8),jour=d=>new Date(d||Date.now()).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const attends=t=>new Promise(r=>setTimeout(r,t));
const lit=async j=>{const r=await fetch(`${S.CFG.api}/commande?jeton=${encodeURIComponent(j)}`,{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw 0;return r.json()};
const image=u=>new Promise((o,n)=>{const i=new Image();i.onload=()=>o(i);i.onerror=n;i.src=u});
const num=c=>'S7-'+String(c.numero).padStart(4,'0');

// ——— Certificat dessiné, 1800 × 1200 ———
function lignes(x,t,l){const o=[];let c='';for(const m of t.split(' ')){const e=c?c+' '+m:m;if(x.measureText(e).width>l&&c){o.push(c);c=m}else c=e}o.push(c);return o}
async function certificat(can,c,a,nom){const s=S.NO[a.i],x=can.getContext('2d'),W=can.width=1800,h=can.height=1200,k=s?.k||'#ffd24a';
 const [cou,logo]=await Promise.all([s?image(S.CFG.image(s)).catch(()=>null):null,image('logo-sagath7que.webp').catch(()=>null),document.fonts.load('80px Caprasimo'),document.fonts.load('600 34px Figtree')]);
 x.fillStyle='#1f0018';x.fillRect(0,0,W,h);
 // le triangle du logo, en grand, coupé par le bord
 x.save();x.translate(1010,-150);x.scale(1.62,1.62);x.globalAlpha=.2;const cl={haut:'#d158e6',fruit:'#86cf2b',bas:'#ff3d7f',gauche:'#3aa0ff',droite:'#ffa01f'};for(const [n,g] of Object.entries(TRIANGLE))if(g.d&&cl[n]){x.fillStyle=cl[n];x.fill(new Path2D(g.d))}x.restore();
 // bord cranté, comme un billet
 x.fillStyle='#fff2de';for(let i=0;i<=30;i++)for(const y of [0,h]){x.beginPath();x.arc(i*60,y,15,0,7);x.fill()}
 const court=a.f==='short',iw=court?520:760,ih=court?924:428,ix=court?130:100,iy=(h-ih)/2+(court?0:-20);
 x.save();x.translate(ix+iw/2,iy+ih/2);x.rotate(-.045);x.fillStyle=k;x.beginPath();x.roundRect(-iw/2-16,-ih/2+20,iw+44,ih+22,46);x.fill();x.beginPath();x.roundRect(-iw/2,-ih/2,iw,ih,36);x.clip();if(cou){const r=Math.max(iw/cou.width,ih/cou.height);x.drawImage(cou,-cou.width*r/2,-cou.height*r/2,cou.width*r,cou.height*r)}else{x.fillStyle='#3b1432';x.fillRect(-iw/2,-ih/2,iw,ih)}x.restore();
 const X=court?770:950,L=W-X-110;let y=court?170:190;
 if(logo){const lw=400;x.drawImage(logo,X,y-60,lw,lw*logo.height/logo.width)}y+=130;
 x.textBaseline='alphabetic';x.fillStyle='#e0c3cf';x.font='600 34px Figtree';x.fillText('Certificat de propriétaire unique',X,y);
 let t=88,l;do{t-=4;x.font=`${t}px Caprasimo`;l=lignes(x,a.t,L)}while((l.length>4||l.some(m=>x.measureText(m).width>L))&&t>40);
 x.fillStyle='#fff2de';y+=26;for(const m of l){y+=t*1.08;x.fillText(m,X,y)}
 y+=88;x.fillStyle='#e0c3cf';x.font='600 34px Figtree';x.fillText('appartient à',X,y);
 let q=74;do{q-=3;x.font=`${q}px Caprasimo`}while(x.measureText(nom).width>L&&q>26);y+=q+10;x.fillStyle='#ffd24a';x.fillText(nom,X,y);
 x.fillStyle='#ffd24a';x.fillRect(X,y+20,Math.min(L,x.measureText(nom).width),6);
 y=Math.max(y+110,980);x.fillStyle='#fff2de';const ex=`Exemplaire 1 sur 1. ${court?'Histoire Short':'Vidéo longue'}, achetée le ${jour(c.date)}.`;let z=34;do{z-=2;x.font=`600 ${z}px Figtree`}while(x.measureText(ex).width>L&&z>18);x.fillText(ex,X,y);
 x.fillStyle='#e0c3cf';x.font=`500 ${Math.min(28,z)}px Figtree`;x.fillText(`Commande ${num(c)}. Cette histoire ne sera plus jamais vendue.`,X,y+48);
 if(c.mode!=='live'){x.save();x.translate(W-300,150);x.rotate(.12);x.strokeStyle=x.fillStyle='#ff3d7f';x.lineWidth=7;x.font='60px Caprasimo';const m='Exemple',w=x.measureText(m).width;x.strokeRect(-w/2-26,-56,w+52,84);x.fillText(m,-w/2,8);x.restore()}}

// ——— Page ———
const telecharge=(u,t,x='')=>`<a class="btn ${x}" href="${esc(u)}" target="_blank" rel="noopener">${T}${t}</a>`;
function article(a,i,c){const s=S.NO[a.i],l=a.f==='long';return`<article class="mien ${a.f}" style="--i:${i}"><div class="sort">${s?S.cv(s,{t:0}):''}<span class="tampon">À toi</span></div><div><h2>${ty(a.t)}</h2><p class="ac">${s?ty(s.a):''}</p></div><div class="tel">${a.lien?telecharge(a.lien,l?'Télécharger ma vidéo':'Télécharger mes vidéos'):`<p class="exc">${l?'Ta vidéo arrive':`Tes ${s?s.e+' ':''}vidéos arrivent`} par e-mail${a.kit&&!a.lien_kit?', avec le kit de publication':''}.</p>`}${a.kit&&a.lien_kit?telecharge(a.lien_kit,'Le kit de publication','b2'):''}</div></article>`}
async function montre(c,M,j){const n=c.articles.length;M.innerHTML=`<header class="tete"><h1>${n>1?'Elles sont':'Elle est'} à toi, et à personne d'autre</h1><p>Commande ${num(c)} du ${jour(c.date)}, ${eur(c.montant)}. ${c.mode==='demo'?'Ceci est un aperçu, rien n\'a été débité.':c.mode==='test'?'Paiement de test, rien n\'a été débité.':''}</p>${c.articles.every(a=>a.lien)?'':`<p>Nous envoyons tout à <b>${esc(c.email||'ton adresse e-mail')}</b>${S.CFG.delai?`, sous ${S.CFG.delai}`:''}. Regarde aussi dans tes courriers indésirables.${S.CFG.contact?` Une question ? Écris à ${esc(S.CFG.contact)}.`:''}</p>`}<p>Garde le lien de cette page pour retrouver ton certificat.</p></header>
 <div class="miens">${c.articles.map((a,i)=>article(a,i,c)).join('')}</div>${j&&window.COMPTE?.range(c,j)||''}
 <section class="certif"><div><h2>Ton certificat</h2><p>Écris ton nom ou celui de ta chaîne. Il apparaît tout de suite sur le certificat.</p><label>Nom du propriétaire<input id="cnom" maxlength="40" autocomplete="name" value="${esc(S.lire('nom',''))}" placeholder="Ta chaîne ou ton nom"></label>${n>1?`<label>Histoire<select id="cqui">${c.articles.map((a,i)=>`<option value="${i}">${esc(a.t)}</option>`).join('')}</select></label>`:''}<button class="btn" id="ctel">${T}Enregistrer le certificat</button></div><canvas id="ccan" width="1800" height="1200" role="img" aria-label="Certificat de propriétaire unique"></canvas></section>`;
 const can=$('#ccan'),art=()=>c.articles[+($('#cqui')?.value||0)],nom=()=>$('#cnom').value.trim()||'Ton nom ici';let td,seq=0;
 // on dessine hors écran, pour que deux saisies rapides ne se mélangent pas
 const trace=async()=>{const k=++seq,o=document.createElement('canvas');await certificat(o,c,art(),nom());if(k===seq)can.getContext('2d').drawImage(o,0,0)};
 $('#cnom').oninput=()=>{clearTimeout(td);td=setTimeout(()=>{S.ecrire('nom',$('#cnom').value.trim());trace()},140)};if($('#cqui'))$('#cqui').onchange=trace;
 $('#ctel').onclick=async()=>{await trace();can.toBlob(async b=>{if(!b)return S.dit('Garde le doigt appuyé sur le certificat pour l\'enregistrer');const f=new File([b],`certificat-${num(c)}-${art().i}.png`,{type:'image/png'});
  // sur téléphone, le partage permet d'enregistrer dans les photos
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4)},'image/png')};
 trace()}
function fete(){if(S.calme)return;const t=$('.miens .sort');if(!t)return;setTimeout(()=>{const r=t.getBoundingClientRect(),L=S.couche();S.eclats(L,r.left+r.width/2,r.top+r.height/2,34,260);setTimeout(()=>L.remove(),1500)},900)}
const message=(M,t,p,b)=>M.innerHTML=`<header class="tete"><h1>${t}</h1><p>${p}</p><p style="margin-top:26px">${b}</p></header>`;
const VOIR='<a class="btn" href="#tout">Voir les histoires</a>',ici=M=>M.isConnected;
async function commande(j,M){message(M,'On vérifie ton paiement','Ça prend quelques secondes. Laisse cette page ouverte.','<span class="attente" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>');
 for(let n=0;n<(S.attente()?.jeton===j?5:14);n++){let c;try{c=await lit(j)}catch{if(n<4){await attends(1500);continue}if(ici(M)){message(M,'La page ne répond pas','Ton paiement n\'est pas perdu. Recharge cette page dans un instant.','<button class="btn" id="reco">Recharger</button>');$('#reco').onclick=()=>location.reload()}return}
  if(!ici(M))return;
  if(!c)return message(M,'Achat introuvable','Le lien est incomplet. Ouvre celui que tu as reçu avec ton reçu de paiement.',VOIR);
  if(c.statut==='payee'){const l=S.lire('achats',[]),neuf=!l.some(a=>a.j===j);if(neuf){l.unshift({j,t:c.articles.map(a=>a.t),d:c.date,i:c.articles[0].i});S.ecrire('achats',l.slice(0,60));await S.paye()}
   if(!ici(M))return;montre(c,M,j);if(neuf)fete();return}
  if(c.statut==='remboursee'||c.statut==='conflit')return message(M,'Tu es remboursé','Une histoire de ta commande venait d\'être achetée par quelqu\'un d\'autre. Le montant complet revient sur ta carte sous 5 à 10 jours.',VOIR);
  if(c.statut==='annulee')return message(M,'Ce paiement a été annulé','Rien n\'a été débité. Les histoires sont revenues en vente.',VOIR);
  await attends(2200)}
 if(ici(M)&&S.attente()?.jeton===j)return message(M,'Le paiement n\'est pas terminé','Rien n\'a été débité. Tes histoires sont encore réservées pour toi.','<a class="btn" href="#paiement">Reprendre le paiement</a>');
 if(ici(M))message(M,'Ton paiement n\'est pas encore confirmé','Si tu viens de payer, recharge cette page dans une minute.',VOIR)}
window.MERCI=()=>{const M=$('#merci'),j=new URLSearchParams(location.search).get('commande');
 if(S.demo()){montre(S.demo(),M);fete();return}
 if(j&&S.CFG.api)return commande(j,M);
 if(window.COMPTE?.la())return location.replace('#compte');
 const l=S.CFG.api?S.lire('achats',[]):[],cpt=window.COMPTE?' <a class="btn b2" href="#compte">Mon compte</a>':'';if(!l.length)return message(M,'Aucun achat sur cet appareil','Tes histoires apparaîtront ici après ton achat. Si tu as acheté depuis un autre appareil, '+(cpt?'connecte-toi à ton compte ou ':'')+'ouvre le lien reçu avec ton reçu de paiement.',VOIR+cpt);
 M.innerHTML=`<header class="tete"><h1>Mes achats</h1><p>${pl(l.length,'commande')} sur cet appareil.</p></header><div class="achats">${l.map(a=>`<a href="?commande=${esc(a.j)}#merci">${S.NO[a.i]?S.cv(S.NO[a.i],{t:0}):''}<span><b>${ty(a.t[0])}</b>${a.t.length>1?`et ${a.t.length-1} autre${a.t.length>2?'s':''} histoire${a.t.length>2?'s':''}<br>`:''}${jour(a.d)}</span></a>`).join('')}</div>`};
}
