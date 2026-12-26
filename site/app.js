{
// Prix en centimes. Le serveur (ventes.js) a la même grille. NOEL à false enlève la décoration et les textes de Noël.
const CFG=window.SAGA,NOEL=true,CADEAU=5,MINUTES=5;
const PRIX={long:1990,kit:490,short:[[20,1390],[17,1190],[14,990],[0,790]]};
const prix=s=>s.f==='long'?PRIX.long:PRIX.short.find(p=>s.e>=p[0])[1];
// Remise sur le total : [à partir de, pour cent]. Elle se calcule histoire par histoire, arrondie en faveur du client.
const LOTS=[[15,15],[10,10]],[[N15,R15],[N10,R10]]=LOTS,taux=n=>(LOTS.find(([a])=>n>=a)||[0,0])[1];
const kit=()=>PRIX.kit,net=(p,n)=>Math.floor(p*(100-taux(n))/100),remise=l=>l.reduce((t,s)=>t+prix(s)-net(prix(s),l.length),0);
// Prix barré et badge : toujours le total des mêmes articles achetés à l'unité, un prix réellement pratiqué sur le site.
const moins=(avant,apres)=>`−${Math.floor(100-apres*100/avant)}&nbsp;%`,rabais=(avant,apres)=>`<span class="rabais"><s>${eur(avant)}</s><b>${eur(apres)}</b><em class="moins">${moins(avant,apres)}</em></span>`;
const FORM={short:{u:'shorts',n:'Shorts',d:'Des épisodes verticaux de 1 min 30 minimum, à publier un par jour.'},long:{u:'longues',n:'Vidéos longues',d:'Une seule vidéo horizontale pour YouTube, environ 30 minutes.'}};
// Les cinq styles. seg = morceau du triangle du logo, une = couverture montrée dans ce morceau à l'accueil.
const STY={
 F:{u:'fruits',n:'Fruits',d:'Des fruits qui aiment, qui mentent et qui se vengent.',c:'#86cf2b',seg:'fruit',une:18,y:.1},
 C:{u:'cinematique',n:'Cinématique',d:'Des humains réalistes, avec la lumière et le cadrage d\'un film.',c:'#ff3d7f',seg:'bas',une:129,y:.1},
 T:{u:'3d',n:'3D',d:'Des personnages, des objets et des animaux en images de synthèse.',c:'#d158e6',seg:'haut',une:1114,y:.86},
 A:{u:'anime',n:'Animé',d:'Le dessin japonais : grands yeux et émotions fortes.',c:'#3aa0ff',seg:'gauche',une:281},
 R:{u:'realiste',n:'Réaliste',d:'La vraie vie, comme filmée au téléphone.',c:'#ffa01f',seg:'droite',une:118}};
// Les treize catégories : couleurs de la tuile, phrase, et les couvertures en éventail (Shorts puis longues).
const CAT={
 Drama:{a:'#b8173a',b:'#5d0a2b',p:'Secrets, trahisons et héritages.',s:[133,361,145],l:[193,61,85]},
 Triste:{a:'#2563b4',b:'#122c66',p:'Celles qui serrent la gorge.',s:[146,14,38],l:[98,194,86]},
 'Drôle':{a:'#c2440c',b:'#7c1f12',p:'Des situations qui dérapent.',s:[39,15,3],l:[327,75,219]},
 Horreur:{a:'#256339',b:'#0b2a20',p:'À ne pas regarder seul.',s:[268,16,160],l:[88,316,304]},
 Amour:{a:'#cf2167',b:'#701247',p:'Des rencontres et des cœurs brisés.',s:[149,17,281],l:[329,77,185]},
 Vengeance:{a:'#97260f',b:'#43090d',p:'Ils auraient dû se méfier.',s:[162,18,6],l:[330,78,306]},
 Entrepreneur:{a:'#0b7269',b:'#07383f',p:'Partir de rien, arriver quelque part.',s:[391,19,163],l:[223,199,103]},
 'Mystère':{a:'#4c36a8',b:'#231656',p:'Un indice à la fois.',s:[44,20,272],l:[92,200,308]},
 Fantastique:{a:'#8a2fc4',b:'#431369',p:'Un pas hors du monde.',s:[33,141,129],l:[105,81,309]},
 Aventure:{a:'#167245',b:'#0a3a33',p:'Partir sans savoir revenir.',s:[274,262,10],l:[214,82,430]},
 Famille:{a:'#a8501a',b:'#5a220f',p:'On ne choisit pas la sienne.',s:[35,23,11],l:[95,323,227]},
 Contes:{a:'#a62a86',b:'#4f1052',p:'Il était une fois, autrement.',s:[168,144,12],l:[336,324,312]},
 Afrique:{a:'#c4490f',b:'#7a1530',p:'D\'Abidjan à Zanzibar : familles, légendes et secrets.',s:[1154,1085,1114,1088,1130,1104,1159],l:[1166,1167,1163,1187,1182]}};
const UNE=[18,1114,145,17,1107,27,162,391,1088,281,129,23,1153,274,175],SEULE=17,PARTIES=[13,244,1108],PANIER5=[162,1107,145,23,1153];
const VIDEOS={short:'videos/accueil-1',long:'videos/accueil-2'};
// Vrais extraits du ruban : {src, img, f:'short' ou 'long', t:'Titre'}
const FILMS=[[14,'short','Fruits'],[15,'short','Famille'],[3,'short','Fruits'],[1,'short','Drama'],[13,'long','Drama'],[9,'short','Animé'],[2,'short','3D'],[4,'long','Romance'],[5,'short','Fruits'],[8,'short','Cinématique'],[7,'long','3D'],[11,'short','Horreur'],[10,'short','Drama'],[6,'short','Réaliste'],[12,'short','Réaliste']].map(([n,f,t])=>({src:`videos/${n}.mp4`,img:`videos/${n}.jpg`,f,t}));
const SECTIONS=['accueil','categories','styles','exemples','tarifs','questions'],LEGAL=['cgv','mentions','confidentialite','merci','paiement','compte','favoris'];
const FMT={tout:{n:'Tout'},shorts:{k:'short',n:'Shorts'},longues:{k:'long',n:'Vidéos longues'}};
const CATS=Object.keys(CAT),NC=c=>c==='Afrique'?'Histoires africaines':c;
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const nrm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),ty=t=>esc(t).replace(/ ([:?!»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
const eur=c=>(c/100).toFixed(2).replace('.',',')+'\u00a0€',pl=(n,m)=>n+' '+m+(n>1?'s':''),nb=n=>n.toLocaleString('fr-FR');
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('saga-'+k))??d}catch{return d}},ecrire=(k,v)=>{try{localStorage.setItem('saga-'+k,JSON.stringify(v))}catch{}};
let H=[],ID={},NO={},pan=lire('panier',{}),fav=lire('favoris',[]),vendu=new Set(CFG.api?[]:lire('vendus',[])),bloque=new Map(),fond='',pret=0,retour=0,prets=null,demo=null,attente=CFG.api?lire('attente',null):null;/* attente : l'achat en cours de paiement */if(attente&&!(attente.fin>Date.now()))attente=null;
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
const pris=s=>vendu.has(s.id)||!!s.v,reserve=s=>bloque.get(s.id)>Date.now()&&!attente?.articles.some(a=>a.i===s.i);
// bloque : les histoires qu'une autre personne est en train de payer, avec l'heure où sa réservation s'arrête
const chrono=f=>{const r=Math.max(0,Math.ceil((f-Date.now())/1000));return`${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`},temps=s=>`<b data-fin="${bloque.get(s.id)}">${chrono(bloque.get(s.id))}</b>`;
// prets : histoires dont les vidéos sont prêtes à être livrées (null = toutes)
const prete=s=>!prets||prets.has(s.i);
const dispo=l=>l.filter(s=>!pris(s)).length,libre=n=>n?(n<4?'Plus que ':'')+nb(n)+(prets?' histoire':' disponible')+(n>1?'s':''):'Plus rien de disponible';
// paniers : combien de personnes ont chaque histoire dans leur panier. envoye : ce que notre propre panier y compte déjà.
let paniers=new Map(),envoye=new Set(lire('compte',[])),envoi=0,frais=0,tour=0;
const autres=s=>Math.max(0,(paniers.get(s.id)||0)-envoye.has(s.id)),gens=(n,a)=>n>1?`de ${nb(n)}\u00a0${a?'autres ':''}personnes`:`d'une${a?' autre':''} personne`;
const dedans=s=>{const n=autres(s);return!n||etat(s)?'':s.id in pan?`Aussi dans le panier ${gens(n,1)}`:`Dans le panier ${gens(n)}`};
const etat=s=>vendu.has(s.id)?'Plus disponible':s.v?'Réservée':'';
const tampon=s=>etat(s)?`<span class="tampon">${etat(s)}</span>`:reserve(s)?`<span class="encours"><span>En cours de réservation</span>${temps(s)}</span>`:dedans(s)?`<span class="pnr">${SAC}<span>${dedans(s)}</span><span class="bref">${s.id in pan?'Aussi dans':'Dans'} ${pl(autres(s),'panier')}</span></span>`:'';
// Les tranches de prix des Shorts, avec le plus petit et le plus grand nombre d'épisodes vraiment en ligne
// Guirlande de Noël : n festons de 5 ampoules
const guirlande=n=>`<span class="guir" aria-hidden="true">${Array.from({length:n},(_,k)=>`<span><svg viewBox="0 0 200 46" preserveAspectRatio="none"><path d="M0 4Q100 60 200 4" fill="none" stroke="#7d4a68" stroke-width="2"/></svg>${[.1,.3,.5,.7,.9].map((x,i)=>`<i style="left:${x*100}%;top:${4+112*x*(1-x)}px;--c:var(--${['jaune','rose','vert','bleu','violet'][(i+k*2)%5]});--r:${-((i*5+k*3)%9)/3}s"></i>`).join('')}</span>`).join('')}</span>`;
const paliers=()=>{const E=H.filter(s=>s.f==='short').map(s=>s.e),G=[...PRIX.short].reverse();return G.map(([a,p],i)=>({a:Math.max(a,Math.min(...E)),z:G[i+1]?G[i+1][0]-1:Math.max(...E),p}))};
const PETIT=PRIX.short.at(-1)[1],lot=n=>[n*(PETIT+PRIX.kit),n*net(PETIT,n)];
const taille=s=>s.f==='short'?s.e+' épisodes':'Environ 30 min';
const lien=(u,c,k)=>`#${u}${c||k?'-'+(c?nrm(c):'tous'):''}${k?'-'+STY[k].u:''}`;

// ——— Morceaux de page ———
const img=(s,x='loading="lazy"')=>`<img src="${CFG.image(s)}" alt="" decoding="async" draggable="false" ${x}>`;
const cv=(s,{h,tag='span',x='',t=1,sty=''}={})=>`<${tag} class="cv ${s.f}" ${t?`data-h="${s.id}"`:''} ${h?`href="#h-${s.id}"`:''} style="--k:${s.k};${sty}" ${x}>${img(s)}${s.f==='long'?'<span class="du">30 min</span>':''}${t?tampon(s):''}</${tag}>`;
const ico=(d,n=22,w=3)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SAC=ico('<path d="M5 8l1.200 12h11.600L19 8zM9 8V6a3 3 0 0 1 6 0v2"/>',15,2.6);
const G='<path d="M15 5l-7 7 7 7"/>',D='<path d="M9 5l7 7-7 7"/>',coche='<svg class="coche" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M4 13l5.500 5.500L20 6.500"/></svg>';
const croix=`<button class="ferme" data-ferme aria-label="Fermer">${ico('<path d="M5 5l14 14M19 5L5 19"/>',20,3.4)}</button>`;
const dansBtn=p=>p?coche+'<span>Dans ton panier</span><span class="bref">Ajoutée</span>':'<span>Ajouter au panier</span><span class="bref">Ajouter</span>';
const bouton=s=>{const p=s.id in pan,e=etat(s)||(reserve(s)?'<span>Réservée encore</span><span class="bref">Encore</span>'+temps(s):prete(s)?'':'Bientôt en vente');return`<button class="aj ${p&&!e?'dans':''}" data-aj="${s.id}" ${e?'disabled':''}>${e?(s.v?'Déjà réservée':e):dansBtn(p)}</button>`};
// Favoris : fav garde les numéros des histoires, la dernière aimée en premier. Avec un compte, compte.js les y range aussi.
const COEUR='<path d="M12 20.300C6.500 16.400 3.400 13.200 3.400 9.300a4.500 4.500 0 0 1 8.600-1.900 4.500 4.500 0 0 1 8.600 1.900c0 3.900-3.100 7.100-8.600 11z"/>',motFav=o=>o?'Dans tes favoris':'Garder pour plus tard';
const coeur=(s,t)=>{const o=fav.includes(s.i);return s.v||vendu.has(s.id)&&!o?'':`<button class="coeur${t?' txt':''}" data-fav="${s.i}" aria-pressed="${o}" ${t?'':`aria-label="Favori : ${esc(s.t)}"`}>${ico(COEUR,t?22:19,2.4)}${t?`<span>${motFav(o)}</span>`:''}</button>`};
const carte=(s,i)=>`<article class="carte ${pris(s)?'pris':''}" style="--i:${i%10}">${cv(s,{h:1,tag:'a',x:`tabindex="-1" aria-hidden="true"`})}${coeur(s)}<h3><a href="#h-${s.id}">${ty(s.t)}</a></h3><p class="ac">${ty(s.a)}</p><div class="me"><span>${taille(s)}</span>${s.v?'':`<b>${eur(prix(s))}</b><em class="moins">−${R10}&nbsp;% dès ${N10}</em>`}</div>${bouton(s)}</article>`;
const mur=(n,o=0)=>`<div class="mur" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i style="--u:url(img/col${(i+o)%5+1}.webp);--v:${64+(i*17)%31}s"></i>`).join('')}</div>`;
const segm=(u,c,k)=>`<nav class="segm" aria-label="Format">${Object.entries(FMT).map(([q,y])=>`<a href="${lien(q,c,k)}" ${q===u?'aria-current="page"':''}>${y.n}</a>`).join('')}</nav>`;
const HP=ico('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="off" d="M16 9.500l5 5M21 9.500l-5 5"/>',20,2.4);
const extrait=(v,n)=>`<div class="ecran ${v.f}" data-film ${n?'aria-hidden="true"':''}><video src="${v.src}" poster="${v.img}" muted loop playsinline preload="none"></video><button class="son" aria-pressed="false" ${n?'tabindex="-1"':''}>${HP}<span>Activer le son</span></button><span class="leg">${esc(v.t)}</span><i class="jauge2"></i></div>`;
function tuiles(u){graine=7;const k=FMT[u].k,h=k==='long';return`<div class="cats">${CATS.map((c,i)=>{const y=CAT[c],l=h?y.l:y.s,m=(l.length-1)/2,L=H.filter(s=>s.c===c&&(!k||s.f===k));
 return`<a class="cat ${h?'h':''} ${c==='Afrique'?'large':''}" href="${lien(u,c)}" style="--a:${y.a};--b:${y.b}">${pluie(c==='Afrique'?20:9,c==='Afrique'?4:2)}<span class="main">${l.map((j,q)=>`<i style="background:url(img/e/${nrm(c)}-${h?'l':'s'}.webp) ${q/(l.length-1)*100}% 0/${l.length*100}% 100%;--n:${q-m};--p:${Math.abs(q-m)*4};--y:${(q-m)*17+12};--z:${h&&l.length<4?9-q:9-Math.abs(q-m)}"></i>`).join('')}</span><b ${c.length>10?'class="lgn"':''}>${NC(c)}</b>${c==='Afrique'?`<span class="bl">${y.p}</span>`:''}<small>${libre(dispo(L))}</small></a>`}).join('')}</div>`}
// Des étoiles qui tombent dans un bloc de couleur : des petites qui tournent, et des filantes. Elles s'arrêtent hors de l'écran.
let graine=7;const alea=()=>(graine=graine*16807%2147483647)/2147483647;
const pluie=(n,f=2)=>calme?'':`<span class="pluie" aria-hidden="true">${Array.from({length:n+f},(_,i)=>{const d=i<n?5+alea()*6:3.4+alea()*3;return`<i ${i<n?'':'class="f"'} style="--x:${Math.round(i<n?(i+alea())/n*100:20+alea()*80)}%;--s:${i<n?(6+alea()*11).toFixed(1):(44+alea()*34).toFixed()}px;--d:${d.toFixed(1)}s;--r:${(-alea()*d).toFixed(1)}s;--o:${(.45+alea()*.55).toFixed(2)};--t:${Math.round(120+alea()*300)*(i%2?1:-1)}deg"></i>`}).join('')}</span>`;
// Le bouton lecture du logo : chaque morceau est un style
let nTri=0;
function triangle(u,c){const k=FMT[u].k,id='t'+nTri++,l=s=>H.filter(x=>x.s===s&&(!c||x.c===c)&&(!k||x.f===k)),q=Object.keys(STY);
 const im=s=>c?(l(s).find(x=>x.f===(['A'].includes(s)?'short':'long')&&!x.v)||l(s).find(x=>!x.v)||l(s)[0]):NO[STY[s].une],av=TRIANGLE.jeu;
 return`<div class="tri" data-tri data-v data-u="${u}" data-c="${c||''}"><svg viewBox="-10 -10 842 815" role="group" aria-label="Les cinq styles"><defs>${q.map(s=>`<clipPath id="${id+s}"><path d="${TRIANGLE[STY[s].seg].d}"/></clipPath>`).join('')}<linearGradient id="${id}or" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff2b8"/><stop offset="1" stop-color="#ffb915"/></linearGradient></defs>
 ${q.map((s,i)=>{const g=TRIANGLE[STY[s].seg],[x,y,w,h]=g.b,o=im(s),r=o.f==='short'?16/9:9/16,W=Math.max(w,h/r)+16,Y=W*r;return`<g class="sg" data-s="${s}" tabindex="0" role="link" aria-label="${STY[s].n}, ${libre(dispo(l(s)))}" style="--c:${STY[s].c};--dx:${g.c[0]-411};--dy:${g.c[1]-397};--r:${(i%2?1:-1)*70};transition-delay:${i*70}ms"><g clip-path="url(#${id+s})"><image href="${CFG.image(o)}" x="${x+(w-W)/2}" y="${y+(h-Y)*(c?.6:STY[s].y??.5)}" width="${W}" height="${Y}" preserveAspectRatio="xMidYMid slice"/><path class="voile" d="${g.d}"/></g><path class="trait" d="${g.d}"/></g>`}).join('')}
 <g class="jeu" data-hasard tabindex="0" role="button" aria-label="Choisir une histoire au hasard"><path d="${av.d}" fill="url(#${id}or)"/></g></svg><div class="dt" aria-live="polite"></div></div>`}
function choisitStyle(t,s,main){const o=STY[s],u=t.dataset.u,c=t.dataset.c||0,k=FMT[u].k,l=H.filter(x=>x.s===s&&(!c||x.c===c)&&(!k||x.f===k));if(t.dataset.s!==s)t.dataset.t=performance.now();t.dataset.s=s;if(main)t.dataset.main=Date.now();
 t.querySelectorAll('.sg').forEach(g=>g.classList.toggle('on',g.dataset.s===s));t.closest('.styl')?.style.setProperty('--c',o.c);const g=t.querySelector('.sg.on');
 t.querySelector('.dt').style.setProperty('--c',o.c);t.querySelector('.dt').innerHTML=`<div class="pts" style="animation:none">${Object.entries(STY).map(([q,y])=>`<button data-pt="${q}" aria-label="${y.n}" aria-pressed="${q===s}" style="--c:${y.c}"><i></i></button>`).join('')}</div><h3>${o.n} <small>${libre(dispo(l))}</small></h3><p style="--i:1">${o.d}</p><a class="btn" style="--i:3" href="${lien(u,c,s)}">Voir ${s==='T'?'la 3D':s==='F'?'les fruits':'ce style'}</a><p class="av" style="--i:4">Tu hésites ? Appuie sur le bouton lecture, il choisit une histoire pour toi.</p>`}

// Le carrousel de l'accueil : des histoires à vendre, et entre elles quelques-unes déjà réservées
const uneListe=()=>{const l=UNE.map(i=>NO[i]).filter(s=>s&&!pris(s)).sort((a,b)=>prete(b)-prete(a));PARTIES.map(i=>NO[i]).filter(Boolean).forEach((s,j)=>l.splice(3+j*5,0,s));return l};

// ——— Pages ———
const V={
accueil(){const c=n=>H.filter(s=>s.f===n);return`<section class="hero">${mur(5)}<div class="w"><div class="dit"><h1>${'Des histoires complètes, prêtes à publier.'.split(' ').map((m,i)=>`<span style="--i:${i}">${m}</span>`).join(' ')}</h1><p>Choisis une histoire déjà créée, en Shorts ou en vidéo longue. Tu la reçois par <span style="white-space:nowrap">e-mail</span>, tu la publies, et personne d'autre ne pourra l'acheter.</p><div class="act2"><a class="btn" href="#categories">Choisir une catégorie</a><button class="btn2" data-hasard>Surprends-moi</button></div></div>
<div class="livres">${['short','long'].map(f=>`<a href="#${FORM[f].u}"><video src="${VIDEOS[f]}.mp4" poster="${VIDEOS[f]}.jpg" autoplay muted loop playsinline preload="metadata"></video><span class="txt"><b>${FORM[f].n}</b>${f==='long'?eur(PRIX.long):'Dès '+eur(paliers()[0].p)} l'histoire<br>${NOEL?'<small>Offre de Noël</small><br>':''}<span class="nb">${libre(dispo(c(f)))}</span></span></a>`).join('')}</div></div></section>
<section class="bloc w" id="categories"><div class="ent"><div><h2>Quelle histoire veux-tu raconter ?</h2><p class="sous">Choisis une catégorie, puis un style.</p></div></div>${tuiles('tout')}</section>
<section class="bloc styl" id="styles"><div class="w"><div class="ent"><h2>Cinq styles, une même envie d'appuyer sur lecture</h2></div>${triangle('tout')}</div></section>
<section class="bloc ex" id="exemples"><div class="w ent"><div><h2>Regarde ce que ça donne</h2><p class="sous">De vrais extraits, créés avec l'IA. Touche une vidéo pour l'écouter.</p></div><div class="fl"><button class="rond" data-def="-1" aria-label="Exemples précédents">${ico(G)}</button><button class="rond" data-def="1" aria-label="Exemples suivants">${ico(D)}</button></div></div><div class="defile" id="defile" tabindex="0" aria-label="Exemples de vidéos">${[0,1].map(n=>FILMS.map(v=>extrait(v,n)).join('')).join('')}</div></section>
<section class="bloc une" id="une"><div class="w ent"><h2>À prendre avant les autres</h2><div class="fl"><button class="rond" data-cf="-1" aria-label="Histoire précédente">${ico(G)}</button><button class="rond" data-cf="1" aria-label="Histoire suivante">${ico(D)}</button></div></div><div class="cf" id="cf">${uneListe().map((s,i)=>cv(s,{h:1,tag:'a',x:`data-i="${i}"`})).join('')}</div><div class="w cfd" id="cfd" aria-live="polite"></div></section>
<section class="bloc seul" data-v><div class="w"><div><h2>Une histoire, un seul propriétaire</h2><p>Chaque histoire n'existe qu'en un exemplaire. Dès que tu l'achètes, elle est retirée de la vente. Sa couverture reste visible sur le site, marquée « Plus disponible », et elle n'appartient qu'à toi.</p></div><div class="copies" aria-hidden="true">${[-2,2,-1,1,0].map((n,o)=>cv(NO[SEULE],{t:0,sty:`--n:${n};--o:${o}`}).replace('class="cv',n?'class="cv':'class="moi cv').replace('</span>',n?'</span>':'<span class="tampon">À toi</span></span>')).join('')}</div></div></section>
<section class="bloc w"><div class="ent"><h2>De la couverture à ta chaîne</h2></div><ol class="pas" style="list-style:none;margin:0;padding:0"><li data-v><div class="sc" aria-hidden="true">${[146,1153,1103].map(i=>NO[i]?cv(NO[i],{t:0}):'').join('')}</div><h3>Tu choisis</h3><p>Une catégorie, un style, un format. Tu vois à chaque étape combien d'histoires il reste.</p></li><li data-v><div class="sc" aria-hidden="true"><div class="tick"><span>1 histoire Short<b>${eur(prix({f:'short',e:14}))}</b></span><span>14 épisodes<b>inclus</b></span><strong>Total<b>${eur(prix({f:'short',e:14}))}</b></strong></div></div><h3>Tu paies une fois</h3><p>Pas d'abonnement. L'histoire est réservée pour toi pendant ${MINUTES} minutes, le temps de payer.</p></li><li data-v><div class="sc" aria-hidden="true"><div class="jours">${Array.from({length:14},(_,j)=>`<i style="--j:${j}"></i>`).join('')}</div></div><h3>Tu publies</h3><p>14 épisodes, c'est 14 jours de contenu à un épisode par jour. En vidéo longue, tu n'as qu'une seule vidéo à mettre en ligne.</p></li></ol></section>
<section class="bloc w" id="tarifs">${NOEL?guirlande(8):''}<div class="ent"><div><h2>Des petits prix, pour en prendre plusieurs</h2>${NOEL?'<p class="sous">Ce sont les prix de Noël.</p>':''}</div></div><div class="tar"><a class="bil c" href="#shorts" data-v><div><h3>Une histoire Short</h3><p>Le prix suit le nombre d'épisodes : moins de ${Math.floor(Math.max(...H.filter(s=>s.f==='short').map(s=>prix(s)/s.e)))+1} centimes l'épisode.</p></div>${cv(NO[391],{t:0})}<ol class="pal">${paliers().map(({a,z,p},j)=>`<li style="--j:${j}"><span>${a} à ${z} épisodes</span><b>${eur(p)}</b></li>`).join('')}</ol></a><a class="bil l" href="#longues"><div><h3>Une vidéo longue</h3><strong>${eur(PRIX.long)}</strong><p>Une seule vidéo pour YouTube, environ 30 minutes.</p></div>${cv(NO[333]||NO[82],{t:0})}</a><div class="kit" data-v><div><h3>Le kit de publication</h3><p>Titres, descriptions, hashtags et couvertures, prêts à copier : +${eur(kit())} par histoire.</p><ul class="lots">${[[CADEAU,'Kits offerts'],[N10,`Kits offerts et −${R10}&nbsp;%`],[N15,`Kits offerts et −${R15}&nbsp;%`]].map(([n,d])=>`<li><b>${n} histoires</b><span class="quoi">${d}</span>${rabais(...lot(n))}</li>`).join('')}</ul><p class="exem">Exemple avec des Shorts à ${eur(PETIT)} et leurs kits. Prix barré : les mêmes, achetés à l'unité.</p></div><div class="cinq" aria-hidden="true">${PANIER5.map((i,j)=>cv(NO[i],{t:0,sty:`--j:${j}`})).join('')}<span class="tampon">Kits offerts</span></div></div></div></section>
<section class="bloc w faq" id="questions"><h2>Avant d'acheter</h2><div>${[["Est-ce que quelqu'un d'autre aura la même histoire ?","Non. Chaque histoire est vendue une seule fois. Après ton achat, elle passe en « Plus disponible » pour tout le monde."],["Comment je reçois mes vidéos ?",`Par e-mail, à l'adresse que tu donnes au moment de payer${CFG.delai?`, sous ${CFG.delai}`:''}. Pense à regarder aussi dans tes courriers indésirables.`],["Pourquoi les prix sont différents ?",`Le prix d'une histoire Short dépend de son nombre d'épisodes : ${paliers().map(({a,z,p})=>`${eur(p)} de ${a} à ${z} épisodes`).join(', ')}. Une vidéo longue coûte ${eur(PRIX.long)}, car elles durent toutes environ 30 minutes.`],["Je paie moins cher si j'en prends plusieurs ?",`Oui. Dès ${CADEAU} histoires dans ton panier, tous les kits de publication sont offerts. Dès ${N10} histoires, tu as en plus ${R10} % de remise sur le total. Dès ${N15} histoires, cette remise passe à ${R15} %.`],["Je peux la publier où je veux ?","Oui : TikTok, YouTube, Instagram, Facebook, Snapchat. Active l'étiquette « contenu IA » quand la plateforme le demande."],["Mettre au panier réserve l'histoire ?",`Non, il n'existe qu'un exemplaire et le premier qui paie l'obtient. Quand tu passes au paiement, elle est réservée pour toi pendant ${MINUTES} minutes.`],["Est-ce que je vais faire des vues ?","Personne ne peut le garantir. Nos notes donnent un avis sur l'histoire. Le résultat dépend de ta régularité, de ta chaîne et des plateformes."],["Que veut dire « Réservée » ?",`Soit quelqu'un est en train de la payer : si le paiement n'aboutit pas, elle revient en vente au bout de ${MINUTES} minutes. Soit Sagath7que l'a mise de côté pour ses propres chaînes : le bouton dit alors « Déjà réservée », et elle ne sera pas vendue.`]].map(([q,r])=>`<details><summary>${ty(q)}</summary><p>${ty(r)}</p></details>`).join('')}</div></section>
<section class="fin">${mur(10,2)}<div class="w"><strong data-compte="${H.length}">${nb(H.length)}</strong><p>histoires différentes, et de nouvelles arrivent</p><a class="btn" href="#tout">Tout parcourir</a></div></section>`},
format(u){const k=FMT[u].k,l=H.filter(s=>!k||s.f===k);return`<div class="w"><header class="tete"><h1>${k?FORM[k].n:'Toutes les histoires'}</h1><p>${k?FORM[k].d+' ':''}${libre(dispo(l))}.</p><form class="cherche"><input type="search" placeholder="Un titre, un personnage, une idée" aria-label="Chercher une histoire"><button class="btn">Chercher</button></form>${segm(u)}</header>${tuiles(u)}</div><div class="bloc styl" style="margin-top:60px"><div class="w"><div class="ent"><h2>Ou choisis d'abord un style</h2></div>${triangle(u)}</div></div>`},
cat(u,c){const k=FMT[u].k,l=H.filter(s=>s.c===c&&(!k||s.f===k));return`${bande(NC(c),`${CAT[c].p} ${libre(dispo(l))}.`,u,c,0,l)}<div class="bloc styl"><div class="w"><div class="ent"><h2>Choisis ton style</h2></div>${triangle(u,c)}</div></div><div class="w bloc">${grilles(l)}</div>`},
style(u,c,q){const k=FMT[u].k,l=H.filter(s=>(!c||s.c===c)&&s.s===q&&(!k||s.f===k));return`${bande(c?`${NC(c)}, ${q==='T'?'3D':STY[q].n.toLowerCase()}`:STY[q].n,`${c?'':STY[q].d+' '}${libre(dispo(l))}. Chacune est vendue une seule fois.`,u,c,q,l)}<nav class="filtres" aria-label="Styles"><div class="w">${Object.entries(STY).map(([z,y])=>`<a href="${lien(u,c,z)}" style="--c:${y.c}" ${z===q?'aria-current="page"':''}>${y.n} <span>${dispo(H.filter(s=>(!c||s.c===c)&&s.s===z&&(!k||s.f===k)))}</span></a>`).join('')}</div></nav><div class="w">${grilles(l)}</div>`},
cherche(m){const q=nrm(m).split(/\s+/),l=H.filter(s=>{const x=nrm([s.t,s.a,s.r,NC(s.c),s.g||'',STY[s.s].n].join(' '));return q.every(w=>x.includes(w))});return`<div class="w"><header class="tete"><h1>« ${esc(m)} »</h1><p>${l.length?pl(l.length,'histoire')+'.':'Aucune histoire ne contient ce mot. Essaie un autre mot ou choisis une catégorie.'}</p><form class="cherche"><input type="search" value="${esc(m)}" aria-label="Chercher une histoire"><button class="btn">Chercher</button></form></header>${l.length?grilles(l):tuiles('tout')}</div>`},
favoris(){const l=lesFav();return`<div class="w favoris" id="favoris"><header class="tete"><h1>Mes favoris</h1><p>${l.length?`${pl(l.length,'histoire')} gardée${l.length>1?'s':''} pour plus tard.`:'Touche le cœur d\'une histoire pour la garder ici et l\'acheter plus tard.'}</p></header>${mesFav()}</div>`},
legal(p){return p==='favoris'?V.favoris():p==='merci'||p==='paiement'||p==='compte'?`<div class="w ${p==='paiement'?'payer':p}" id="${p}"></div>`:`<div class="w legal">${window.TEXTES?.[p]||'<h1>Bientôt disponible</h1>'}</div>`}};
// ——— Favoris et suggestions, sur leur page et dans l'espace client ———
const lesFav=()=>fav.map(i=>NO[i]).filter(Boolean),libreA=s=>!pris(s)&&prete(s)&&!reserve(s);
function mesFav(miens){const l=lesFav(),a=l.filter(s=>libreA(s)&&!(s.id in pan)).slice(0,20),n=a.length,t=a.reduce((x,s)=>x+net(prix(s),n),0);
 return`${n>1?`<div class="garde"><p><b>Tes ${n} favoris disponibles&nbsp;: ${eur(t)}</b>${n>=N10?`Kits offerts et ${taux(n)} % de remise compris.`:n>=CADEAU?'Les kits de publication sont offerts.':`Encore ${pl(CADEAU-n,'histoire')} et tous les kits de publication sont offerts.`}</p><button class="btn" data-toutfav>Tout ajouter au panier</button></div>`:''}${l.length?['short','long'].map(f=>{const x=l.filter(s=>s.f===f);return x.length?`<div class="gr-${f[0]}">${x.map(carte).join('')}</div>`:''}).join(''):'<p class="act2"><a class="btn" href="#tout">Voir les histoires</a></p>'}${pourToi(miens)}`}
const rangee=(t,l)=>l.length?`<section class="rangee"><h2>${t}</h2><div class="pareil">${l.map(s=>`<div>${cv(s,{h:1,tag:'a',x:`aria-label="${esc(s.t)}, ${eur(prix(s))}"`})}<b>${eur(prix(s))}</b></div>`).join('')}</div></section>`:'';
// Des histoires proches de celles que la personne a aimées, achetées ou regardées, puis celles qu'elle vient de voir. Calculé sur son appareil.
function pourToi(miens=[]){const vu=lire('vues',[]).map(i=>NO[i]).filter(Boolean),deja=new Set([...fav,...miens]),g={},ok=s=>libreA(s)&&!deja.has(s.i)&&!(s.id in pan);
 [[lesFav(),3],[miens.map(i=>NO[i]).filter(Boolean),3],[vu,1]].forEach(([l,k])=>l.forEach(s=>[s.c,s.s,s.f].forEach((x,j)=>g[x]=(g[x]||0)+k*[3,2,1][j])));
 const gout=Object.keys(g).length,par={},l=gout?H.filter(s=>ok(s)&&!vu.includes(s)).map(s=>[(g[s.c]||0)+(g[s.s]||0)+(g[s.f]||0)+(+s.n[0]+ +s.n[1])/10,s]).sort((a,b)=>b[0]-a[0]).filter(([,s])=>(par[s.c]=(par[s.c]||0)+1)<5).slice(0,12).map(x=>x[1]):UNE.map(i=>NO[i]).filter(s=>s&&ok(s));
 return rangee(gout?'Dans le même esprit':'À prendre avant les autres',l)+rangee('Vues récemment',vu.filter(s=>!miens.includes(s.i)&&!pris(s)).slice(0,12))}
function bande(t,p,u,c,k,l){const y=c?CAT[c]:{a:`color-mix(in srgb,${STY[k].c} 55%,#1f0018)`},r=[...l.filter(s=>s.f==='short'&&!s.v).slice(0,6),...l.filter(s=>s.f==='long'&&!s.v).slice(0,3)];return`<header class="bande" style="--a:${y.a}">${c?pluie(14,4):''}<div class="rail" aria-hidden="true">${r.map(s=>cv(s,{t:0})).join('')}</div><div class="w"><h1>${t}</h1><p>${p}</p>${segm(u,c,k)}</div></header>`}
// Les grilles se remplissent au fil du défilement
let files=[];
function grilles(l){files=[];const deux=l.some(s=>s.f==='short')&&l.some(s=>s.f==='long');return['short','long'].map(f=>{const x=l.filter(s=>s.f===f).sort((a,b)=>pris(a)-pris(b)||prete(b)-prete(a));if(!x.length)return'';
 // les histoires qui ne sont pas à vendre se glissent entre les autres
 const a=x.filter(s=>!pris(s)),b=x.filter(pris),pas=Math.max(3,Math.ceil(a.length/(b.length+1))),o=[];a.forEach((s,i)=>{o.push(s);if((i+1)%pas===0&&b.length)o.push(b.shift())});o.push(...b);
 const n=files.push(o.slice(20))-1;return`<section class="grp">${deux?`<h2>${FORM[f].n}</h2>`:''}<div class="gr-${f[0]}">${o.slice(0,20).map(carte).join('')}</div>${files[n].length?`<i class="suite" data-suite="${n}"></i>`:''}</section>`}).join('')}

// ——— Navigation ———
function route(h){if(LEGAL.includes(h))return{p:h};const p=h.split('-'),u=FMT[p[0]]?p[0]:0;if(!u)return{};return{u,c:CATS.find(x=>nrm(x)===p[1]),k:Object.keys(STY).find(x=>STY[x].u===p[2])}}
function dessine(haut){const{u,c,k,p}=route(fond);clearInterval(cfT);$('#vue').innerHTML=(p?V.legal(p):k?V.style(u,c,k):c?V.cat(u,c):u?V.format(u):V.accueil()).replace(/« /g,'«\u00a0').replace(/ »/g,'\u00a0»');
 const f=[];if(u||p)f.push('<a href="#accueil">Accueil</a>');if(u&&(c||k))f.push(`<a href="#${u}">${FMT[u].n==='Tout'?'Catégories':FMT[u].n}</a>`);if(c&&k)f.push(`<a href="${lien(u,c)}">${NC(c)}</a>`);if(u)f.push(`<span>${k?STY[k].n:c?NC(c):FMT[u].k?FMT[u].n:'Catégories'}</span>`);$('#fil').innerHTML=f.join('');$('#fil').hidden=!f.length;
 $$('#nav a').forEach(x=>x.toggleAttribute('data-ici',x.hash==='#'+(u||fond)));document.body.classList.toggle('caisse',p==='paiement');if(haut)scrollTo(0,0);parle=null;ecranVu.disconnect();$$('[data-film]').forEach(x=>ecranVu.observe(x));if($('#cf'))carrousel();$$('[data-tri]').forEach(t=>choisitStyle(t,'F'));anime();if(p==='merci')window.MERCI?.();if(p==='paiement')window.PAIEMENT?.();if(p==='compte')window.COMPTE?window.COMPTE.page():location.replace('#merci')}
const transition=f=>{if(calme||!document.startViewTransition||!pret)return f();const r=document.documentElement;r.classList.add('vt');const t=document.startViewTransition(f);t.ready.catch(()=>{});t.finished.catch(()=>{}).finally(()=>{r.classList.remove('vt');$$('[style*="view-transition-name"]').forEach(x=>x.style.viewTransitionName='')})};
let touche=null;
function va(){const h=decodeURIComponent(location.hash.slice(1));if($('#menu').open)$('#menu').close();
 if(h.startsWith('h-')&&ID[h.slice(2)]){const s=ID[h.slice(2)];if(!fond){fond=lien('tout',s.c,s.s).slice(1);dessine(1)}
  const src=touche,ok=src?.isConnected;if(ok)src.style.viewTransitionName='couv';touche=null;transition(()=>{if(ok)src.style.viewTransitionName='';ouvre(s);const d=$('#fiche .fh .cv');if(ok&&d)d.style.viewTransitionName='couv'});pret=1;return}
 if($('#fiche').open)$('#fiche').close();const r=route(h),n=r.u||r.p?h:'accueil';
 if(n!==fond){fond=n;if(SECTIONS.includes(h)&&h!=='accueil')dessine();else transition(()=>dessine(1))}
 if(n==='accueil'&&SECTIONS.includes(h)&&!retour){const c=$('#'+h);if(h==='accueil')scrollTo({top:0,behavior:calme?'auto':'smooth'});else c?.scrollIntoView({behavior:calme||!pret?'auto':'smooth'})}retour=0;pret=1}

// ——— Fiche ———
function ouvre(s){ecrire('vues',[s.i,...lire('vues',[]).filter(i=>i!==s.i)].slice(0,16));const e=s.e,q=[1,2,3,4].map(i=>Math.round(e*i/4)),v=pris(s),c=s.f==='short',dur=Math.floor(e*1.5)+' minutes minimum',pts=n=>[1,2,3,4,5].map(i=>`<i class="${i<=n?'p':''}"></i>`).join('');
 const voisins=H.filter(x=>x!==s&&x.c===s.c&&x.f===s.f&&!pris(x)).sort((a,b)=>(b.s===s.s)-(a.s===s.s)).slice(0,8);
 $('#fiche').innerHTML=`${croix}<div class="def ${v?'pris':''}"><div class="amb" aria-hidden="true">${img(s,'')}</div><div class="fh ${s.f}">${cv(s)}<div><div class="eti"><span>${etat(s)||'Exemplaire unique'}</span><span>${NC(s.c)}</span>${s.g?`<span>${s.g}</span>`:''}<span>${STY[s.s].n}</span></div><h2 id="ft">${ty(s.t)}</h2><p class="ac">${ty(s.a)}</p><div class="ach">${s.v?'':`<span class="prx">${NOEL?'<em class="moins">Offre de Noël</em>':''}<strong>${eur(prix(s))}</strong></span>`}${bouton(s)}</div><p class="pnf" data-pn="${s.id}">${dedans(s)}</p>${coeur(s,1)}${s.v?'':`<p class="dix">Dès ${N10} histoires, celle-ci et son kit : ${rabais(prix(s)+PRIX.kit,net(prix(s),N10))}</p>`}</div></div>
 <div class="fc"><section class="tt"><h3>L'histoire</h3><p style="font-size:1.14rem;max-width:64ch">${ty(s.r)}</p></section>
 <section class="tt"><h3>${c?'La saison':'La vidéo'} en quatre temps</h3><div class="actes">${['Le départ','L\'engrenage','La bascule','Le dénouement'].map((n,i)=>`<div style="--i:${i};--c:${['#3aa0ff','#d158e6','#ff3d7f','#ffa01f'][i]}"><b>${n}</b>${c?`Ép. ${i?q[i-1]+1:1} à ${q[i]}`:''}</div>`).join('')}</div></section>
 <dl class="faits tt">${(c?[['Épisodes',e],["Durée d'un épisode",'1 min 30 minimum'],['Durée totale',dur],['Un épisode par jour',e+' jours de contenu'],['Image','Verticale, 9:16'],['Idéal pour','TikTok, Shorts, Reels']]:[['Format','Une seule vidéo longue'],['Durée','Environ 30 minutes'],['Image','Horizontale, 16:9'],['Idéal pour','YouTube, Facebook']]).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
 <section><h3>Ce que tu reçois par e-mail</h3><ul class="recu">${c?`<li>Les ${e} vidéos, sans logo</li><li>L'ordre de publication</li>`:'<li>La vidéo complète, sans logo</li>'}<li>En option, le kit de publication : titres, descriptions, hashtags et couvertures</li></ul><p style="margin-top:8px;color:var(--doux);font-size:.95rem">Ton certificat de propriétaire unique s'affiche juste après le paiement.</p></section>
 <section><h3>Notre avis</h3><div class="note">Accroche<span role="img" aria-label="${s.n[0]} sur 5">${pts(+s.n[0])}</span></div><div class="note">${c?'Envie de voir la suite':'Envie de rester jusqu\'au bout'}<span role="img" aria-label="${s.n[1]} sur 5">${pts(+s.n[1])}</span></div><p style="margin-top:8px;color:var(--doux);font-size:.95rem">Un avis sur l'histoire, pas une promesse de vues.</p></section>
 <p class="exc tt">${s.v?'Cette histoire est déjà réservée. Elle n\'est pas à vendre.':v?'Cette histoire a trouvé son propriétaire. Elle ne sera plus jamais vendue.':'Cette histoire n\'existe qu\'une fois. Après ton achat, personne d\'autre ne pourra l\'avoir.'}</p>
 ${voisins.length?`<section class="tt"><h3>Dans le même univers</h3><div class="pareil">${voisins.map(x=>cv(x,{h:1,tag:'a',x:`aria-label="${esc(x.t)}"`})).join('')}</div></section>`:''}</div></div>`;
 if(!$('#fiche').open)$('#fiche').showModal();$('#fiche .def').scrollTop=0}
const fermeFiche=()=>{retour=1;location.hash=fond||'accueil'};

// ——— Panier ———
function compte(){const l=Object.keys(pan).map(i=>ID[i]).filter(s=>s&&!pris(s)&&prete(s)&&!reserve(s)),off=l.length>=CADEAU;const r=remise(l);let t=-r;for(const s of l)t+=prix(s)+(!off&&pan[s.id]?kit():0);return{l,off,t,r}}
function maj(){if(H.length)for(const i in pan)if(!ID[i]||pris(ID[i])||!prete(ID[i]))delete pan[i];ecrire('panier',pan);partage();if(!CFG.api)ecrire('vendus',[...vendu]);const{l,t}=compte();$('#bq').textContent=l.length;$('#btot').textContent=l.length?eur(t):'Panier';$('#bpan').setAttribute('aria-label',l.length?`Ouvrir le panier, ${pl(l.length,'histoire')}`:'Ouvrir le panier')}
const boutons=()=>$$('[data-aj]').forEach(b=>{const p=b.dataset.aj in pan;if(!b.disabled){b.classList.toggle('dans',p);b.innerHTML=dansBtn(p)}});
const DIT=$('#dit');let td;function dit(m,lien,mot){const d=DIT;($('dialog[open]')||document.body).append(d);d.textContent=m;if(lien)d.insertAdjacentHTML('beforeend',` <a href="${lien}" data-lien>${mot}</a>`);d.classList.add('on');clearTimeout(td);td=setTimeout(()=>d.classList.remove('on'),lien?4200:2600)}
// Ajoute une histoire aux favoris, ou l'en retire
function aime(i,oui){fav=fav.filter(x=>x!==i);if(oui)fav.unshift(i);ecrire('favoris',fav);window.COMPTE?.aime(i,oui);coeurs()}
function coeurs(){$$('[data-fav]').forEach(b=>{const o=fav.includes(+b.dataset.fav);b.setAttribute('aria-pressed',o);if(b.lastElementChild.matches('span'))b.lastElementChild.textContent=motFav(o)});$$('[data-nfav]').forEach(e=>e.textContent=fav.length||'')}
// Moyens de paiement acceptés, avec leurs logos
const PAYE=`<span class="logos">${[['visa','Visa'],['mastercard','Mastercard'],['cb','CB'],['amex','American Express'],...CFG.paypal?[['paypal','PayPal']]:[],['applepay','Apple Pay'],['googlepay','Google Pay']].map(([f,n])=>`<img src="img/pay/${f}.svg" alt="${n}" width="38" height="24">`).join('')}</span>`;
if($('#paye'))$('#paye').innerHTML=PAYE;
function panier(){const carteE=window.COMPTE?.carte(),{l,off,t,r}=compte(),n=l.length,neuf=!$('#panier').open,ok=!neuf&&$('#accord')?.checked,y=neuf?0:$('#panier .def')?.scrollTop,sum=l.reduce((a,s)=>a+prix(s),0),nk=l.filter(s=>pan[s.id]).length;
 // les histoires du panier qu'une autre personne est en train de payer
 const occ=Object.keys(pan).map(i=>ID[i]).filter(s=>s&&reserve(s)).map(s=>`<div class="lg file">${cv(s,{h:1,tag:'a',t:0,x:`data-lien aria-label="${esc(s.t)}"`}).replace('<span class="du">30 min</span>','')}<div><b>${ty(s.t)}</b><small class="clin">En cours de réservation, encore ${temps(s)}</small></div><b>${eur(prix(s))}</b><small>Une autre personne est en train de l'acheter. Si elle se libère, elle revient dans ton total.</small><button data-ote="${s.id}">Retirer</button></div>`).join('');
 $('#panier').innerHTML=`${croix}<div class="def"><div class="corps"><h2 id="pt">Ton panier</h2>${l.length?`<div class="cad">${r?`Tes ${n} kits sont offerts et tu as ${taux(n)}&nbsp;% de remise, soit ${eur(n*kit()+r)} économisés.${n<N15?` Encore ${pl(N15-n,'histoire')} et tu passes à ${R15}&nbsp;%.`:''}`:off?`Tes ${n} kits sont offerts. Encore ${pl(N10-n,'histoire')} et tu as ${R10}&nbsp;% de remise sur le total.`:`Encore ${pl(CADEAU-n,'histoire')} et tous les kits de publication sont offerts.`}<div class="jauge"><i style="width:${Math.min(100,n*100/N15)}%"></i></div><div class="crans"><span class="${off?'ok':''}">${CADEAU} : kits offerts</span><span class="${n>=N10?'ok':''}">${N10} : −${R10}&nbsp;%</span><span class="${n>=N15?'ok':''}">${N15} : −${R15}&nbsp;%</span></div></div>${l.map(s=>`<div class="lg">${cv(s,{h:1,tag:'a',t:0,x:`data-lien aria-label="${esc(s.t)}"`}).replace('<span class="du">30 min</span>','')}<div><b>${ty(s.t)}</b><small>${taille(s)}, ${STY[s.s].n}</small><small class="pnf" data-pn="${s.id}">${dedans(s)}</small></div><b>${eur(prix(s))}</b><label><input type="checkbox" data-kit="${s.id}" ${off||pan[s.id]?'checked':''} ${off?'disabled':''}>${off?'Kit offert':'Ajouter le kit, +'+eur(kit())}</label><span class="lgb"><button data-tard="${s.id}">Garder pour plus tard</button><button data-ote="${s.id}">Retirer</button></span></div>`).join('')}${occ}<p class="pt">${pl(l.length,'histoire')} : ${eur(sum)}${off?', kits offerts':nk?`, ${pl(nk,'kit')} : ${eur(nk*kit())}`:''}${r?`, remise de ${taux(n)} % : −${eur(r)}`:''}. ${n>1?'Exemplaires uniques : le premier qui paie les obtient':'Exemplaire unique : le premier qui paie l\'obtient'}.</p><label class="accord"><input type="checkbox" id="accord" ${ok?'checked':''}><span>J'accepte les <a href="#cgv" data-lien>conditions de vente</a>. Je veux recevoir mes vidéos sans attendre 14 jours, et je renonce à mon droit de rétractation dès leur envoi.</span></label>`:occ||`<p>Il est vide pour l'instant. Choisis une première histoire.</p><p class="act2"><a class="btn" href="#shorts" data-lien>Voir les Shorts</a>${fav.length?'<a class="btn b2" href="#favoris" data-lien>Mes favoris</a>':''}</p>`}</div></div>${l.length?`<div class="act"><strong>${eur(t)}${off?`<small><s>${eur(sum+n*kit())}</s> <em class="moins">${moins(sum+n*kit(),t)}</em> kits compris</small>`:''}</strong>${carteE?`<button class="btn" data-payer data-carte="${esc(carteE.id)}">Payer avec ma carte •••• ${esc(carteE.fin)}</button><button class="autre" data-payer>Payer autrement</button>`:'<button class="btn" data-payer>Passer au paiement</button>'}${PAYE}</div>`:''}`;if(neuf)$('#panier').showModal();else $('#panier .def').scrollTop=y;if(l.length)window.PAIEMENT?.prepare()}
// Avec data-carte, le paiement part tout de suite avec la carte enregistrée : le prix est affiché juste à côté du bouton.
async function payer(b){const a=$('#accord');if(!a.checked){dit('Coche la case pour continuer');a.focus();a.closest('label').animate([{transform:'none'},{transform:'translateX(-9px)'},{transform:'translateX(8px)'},{transform:'none'}],{duration:320});return}
 const{l,off,t}=compte(),o={articles:l.map(s=>({i:s.i,kit:off||!!pan[s.id]})),offert:off,montant:t,fin:Date.now()+MINUTES*6e4,page:fond};
 if(CFG.api){const mot=b.textContent;b.disabled=true;b.textContent='Un instant…';let m='Le paiement ne répond pas. Rien n\'a été débité, réessaie dans un instant.',d={};
  try{const r=await fetch(CFG.api+'/achat',{method:'POST',headers:{'content-type':'application/json',...await window.COMPTE?.entete()},body:JSON.stringify({accord:true,retour:location.origin,ancien:attente?.jeton,articles:l.map(s=>({i:s.i,kit:!!pan[s.id]}))})});d=await r.json();
   if(r.status===409){attente=null;ecrire('attente',null);await etats();const p=(d.pris||d.pasprets||[]).map(i=>NO[i]).filter(Boolean);if(d.pasprets)p.forEach(s=>delete pan[s.id]);maj();dessine();panier();dit(d.pasprets?'Une histoire n\'est pas encore en vente, je l\'ai retirée':p.some(reserve)?'Une autre personne est en train de réserver une de tes histoires':p.some(pris)?'Une histoire vient d\'être vendue, je l\'ai retirée':'Une histoire n\'est pas libre, réessaie dans un instant');return}
   if(d.erreur)m=d.erreur}catch{}
  if(!d.secret){b.disabled=false;b.textContent=mot;dit(m);return}
  Object.assign(o,d);if(d.reste)o.fin=Date.now()+d.reste*1000;ecrire('attente',o);
  if(d.montant===t)o.direct=b.dataset.carte}
 attente=o;$('#panier').close();location.hash==='#paiement'?dessine(1):location.hash='paiement'}
// Paiement abandonné : les histoires reviennent en vente, et le panier se rouvre
async function rends(rouvre,mot){const o=attente;attente=null;ecrire('attente',null);if(!o)return;
 if(o.jeton){try{const d=await(await fetch(CFG.api+'/annuler',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jeton:o.jeton})})).json();if(d.statut==='payee'){location.href='?commande='+o.jeton+'#merci';return}}catch{}await etats();maj()}
 if(rouvre){if(fond==='paiement')location.hash=o.page&&o.page!=='paiement'?o.page:'accueil';setTimeout(()=>{if(Object.keys(pan).length)panier();if(mot)dit(mot)},450)}}
function fini(){const o=attente;attente=null;demo={numero:1,statut:'payee',montant:o.montant,mode:'demo',date:new Date().toISOString(),articles:o.articles.map(({i,kit})=>({i,t:NO[i].t,f:NO[i].f,kit,lien:null,lien_kit:null}))};o.articles.forEach(a=>vendu.add(NO[a.i].id));pan={};maj();location.hash='merci'}
// Ce qui est vendu ou réservé en ce moment, d'après la base des ventes
// (CFG.direct, sinon la fonction de vente). Rend la liste de ce qui a changé.
async function etats(){if(!CFG.api)return[];const k=tour;try{const r=await fetch(CFG.direct||CFG.api+'/etat',{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();return k===tour?lis(d):[]/* notre panier vient de partir : sa réponse est plus récente */}catch{return[]}}
function lis(d){const V=new Set(d.vendues.map(i=>NO[i]?.id)),B=new Map(Object.entries(d.delais).map(([i,n])=>[NO[i]?.id,Date.now()+n*1000])),
 l=[...new Set([...vendu,...V,...bloque.keys(),...B.keys()])].filter(i=>i&&(vendu.has(i)!==V.has(i)||bloque.has(i)!==B.has(i)||Math.abs(bloque.get(i)-B.get(i))>2500));vendu=V;bloque=B;prets=d.pretes?new Set(d.pretes):null;
 if(d.paniers){const P=new Map(Object.entries(d.paniers).map(([i,n])=>[NO[i]?.id,n])),c=[...paniers.keys(),...P.keys()].filter(i=>i&&paniers.get(i)!==P.get(i));paniers=P;combien(c)}return l}
// Des histoires viennent d'être réservées, vendues ou rendues
function recoit(l){if(!l.length)return;const avant=Object.keys(pan).length;maj();change(l);if(Object.keys(pan).length<avant)dit('Une histoire de ton panier vient d\'être vendue')}
// Notre panier compte dans « Dans le panier de 3 personnes » : son contenu part à chaque changement, sous un numéro au hasard.
// Panier vide : le numéro est oublié.
async function partage(){if(!CFG.panier||!H.length||envoi)return;const l=Object.keys(pan);if(l.length===envoye.size&&l.every(x=>envoye.has(x))&&(frais||!l.length))return;
 let q=lire('qui',null),d;if(!q)ecrire('qui',q=crypto.randomUUID());envoi=1;tour++;
 try{const r=await fetch(CFG.panier,{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({p_panier:q,p_ids:l.map(x=>ID[x].i)})});if(r.ok)d=await r.json()}catch{}
 envoi=0;tour++;if(!d)return;frais=1;const avant=[...envoye];envoye=new Set(l);ecrire('compte',l);if(!l.length)ecrire('qui',null);const c=lis(d);combien([...new Set([...avant,...l])]);recoit(c);partage()}
// Met à jour le nombre de paniers de ces histoires, là où elles sont affichées
function combien(l){for(const id of l){const s=ID[id];if(!s)continue;const t=dedans(s);
 $$(`[data-h="${id}"]`).forEach(c=>{const e=c.querySelector('.pnr');if(!e){if(t&&!c.querySelector('.tampon,.encours'))c.insertAdjacentHTML('beforeend',tampon(s).replace('"pnr"','"pnr neuf"'))}
  else if(e.querySelector('span').textContent!==t)e.outerHTML=tampon(s).replace('"pnr"','"pnr neuf"')});
 $$(`[data-pn="${id}"]`).forEach(p=>{if(p.textContent!==t)p.textContent=t})}}
// Met à jour ces histoires là où elles sont affichées, sans redessiner la page
function change(l){for(const id of l){const s=ID[id],f=$('#fiche');if(!s)continue;
 $$(`[data-h="${id}"]`).forEach(c=>{const e=c.querySelector('.tampon,.encours,.pnr');if(e)e.outerHTML=tampon(s);else c.insertAdjacentHTML('beforeend',tampon(s));c.closest('.carte')?.classList.toggle('pris',pris(s))});
 if(vendu.has(id)&&f.open&&location.hash==='#h-'+id){const y=f.querySelector('.def').scrollTop;ouvre(s);f.querySelector('.def').scrollTop=y}
 $$(`[data-aj="${id}"]`).forEach(b=>b.outerHTML=bouton(s))}
 if($('#panier').open&&l.some(id=>id in pan))panier()}

// ——— Ajout au panier : la couverture tourne, file en arc jusqu'au sac, et le sac l'avale ———
function couche(){const c=document.createElement('div');c.className='couche';if(c.showPopover)c.popover='manual';document.body.append(c);c.showPopover?.();return c}
function eclats(c,x,y,n,force=110){if(calme)return;for(let i=0;i<n;i++){const p=document.createElement('i'),g=Math.PI*2*i/n+Math.random()*.6,d=force*(.45+Math.random()*.75),z=9+i%4*4;p.className='ec';p.style.cssText=`left:${x}px;top:${y}px;background:${['#ffd24a','#ff3d7f','#3aa0ff','#86cf2b','#d158e6','#ffa01f'][i%6]};width:${z}px;height:${z}px;clip-path:polygon(0 0,100% 50%,0 100%)`;c.append(p);p.animate([{transform:'translate(-50%,-50%) scale(.3)'},{transform:`translate(${Math.cos(g)*d}px,${Math.sin(g)*d-24}px) rotate(${g*160}deg) scale(1)`,offset:.55,easing:'ease-in'},{transform:`translate(${Math.cos(g)*d*1.15}px,${Math.sin(g)*d+90}px) rotate(${g*320}deg) scale(.1)`}],{duration:850+Math.random()*350,easing:'cubic-bezier(.1,.8,.4,1)',fill:'forwards'})}}
function vole(b){if(calme)return;const src=b.closest('#cfd')?$('#cf .cv[data-d="0"]'):(b.closest('dialog')||b.closest('.carte')).querySelector('.cv');if(!src)return;const a=src.getBoundingClientRect(),reel=$('#bpan'),z=reel.getBoundingClientRect(),L=couche();
 const sac=reel.cloneNode(true);sac.className='bpan vedette';sac.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));sac.removeAttribute('id');sac.style.cssText=`position:fixed;margin:0;left:${z.left}px;top:${Math.max(8,z.top)}px;min-width:${z.width}px;height:${z.height}px`;L.append(sac);
 const c=document.createElement('div');c.className='vol';c.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;const av=src.cloneNode(true);av.className=src.className+' face';av.removeAttribute('style');const dos=document.createElement('span');dos.className='face dosl';c.append(dos,av);L.append(c);
 const x0=a.left+a.width/2,y0=a.top+a.height/2,ic=sac.querySelector('svg').getBoundingClientRect(),x1=ic.left+ic.width/2,y1=ic.top+ic.height/2,cx=(x0+x1)/2-Math.min(150,innerWidth*.28),cy=Math.max(y0,y1)-40,k0=Math.min(1.12,innerHeight*.5/a.height),K=[];
 K.push({transform:'none',offset:0,easing:'cubic-bezier(.2,1.500,.4,1)'},{transform:`translate(0,-22px) rotate(-5deg) scale(${k0})`,offset:.2});
 for(let i=1;i<=14;i++){const t=i/14,e=t*t*(3-2*t),m=1-e,X=m*m*x0+2*m*e*cx+e*e*x1-x0,Y=m*m*(y0-22)+2*m*e*cy+e*e*y1-y0,k=k0*Math.pow(1-e,1.100)+.07;K.push({transform:`translate(${X}px,${Y}px) rotateY(${e*540}deg) rotate(${-5+e*30}deg) scale(${k})`,offset:.2+.8*t})}
 eclats(L,x0,y0-20,10,a.width*.9);sac.classList.add('ouvre');
 c.animate(K,{duration:1050,fill:'forwards'}).onfinish=()=>{c.remove();sac.classList.remove('ouvre');sac.classList.add('avale');sac.querySelector('.q').textContent=$('#bq').textContent;sac.children[1].textContent=$('#btot').textContent;eclats(L,x1,y1,16,90);const o=document.createElement('i');o.className='onde';o.style.cssText=`left:${x1}px;top:${y1}px`;L.append(o);setTimeout(()=>L.remove(),1050)}}

// ——— Le bouton lecture tire une histoire au sort ———
let tirage=0;
function hasard(t){const u=t?.dataset.u||'tout',c=t?.dataset.c,k=FMT[u].k,l=H.filter(s=>!etat(s)&&!reserve(s)&&(!c||s.c===c)&&(!k||s.f===k));if(!l.length||tirage)return;const s=l[Math.floor(Math.random()*l.length)],fin=()=>{tirage=0;t?.classList.remove('tourne');location.hash='h-'+s.id};
 if(!t||calme)return fin();tirage=1;t.classList.add('tourne');t.dataset.main=Date.now();const q=['T','F','R','C','A'],n=15+q.indexOf(s.s);let i=0;const pas=()=>{t.querySelectorAll('.sg').forEach(g=>g.classList.toggle('on',g.dataset.s===q[i%5]));t.closest('.styl')?.style.setProperty('--c',STY[q[i%5]].c);if(i++<n)setTimeout(pas,55+Math.pow(i/n,3)*230);else{choisitStyle(t,s.s,1);setTimeout(fin,420)}};pas()}

// ——— Carrousel en relief ———
let cfT=0,cfI=0,cfG=0;
function carrousel(){cfI=0;poseCf(0);legende();cfT=setInterval(()=>{const c=$('#cf');if(!c||document.hidden||calme||Date.now()<cfG)return;const r=c.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight&&!$('dialog[open]')){cfI++;poseCf(0);legende()}},3600)}
function poseCf(dx){const l=$$('#cf .cv'),n=l.length,e=innerWidth<700;l.forEach((c,i)=>{let d=((i-cfI-dx)%n+n)%n;if(d>n/2)d-=n;const a=Math.abs(d),g=Math.sign(d),x=g*(Math.min(a,1)*(e?62:74)+Math.max(0,a-1)*(e?22:36));c.dataset.d=Math.round(d);c.style.transform=`translate(-50%,-50%) translateX(${x}%) translateZ(${-Math.min(a,1)*150-a*38}px) rotateY(${-g*Math.min(a,1)*46}deg)`;c.style.zIndex=99-Math.round(a*10);c.style.visibility=a>(e?3:5)?'hidden':'';c.style.filter=`brightness(${Math.max(.35,1-Math.min(a,4)*.2)})`;c.tabIndex=Math.round(d)?-1:0})}
function legende(){const l=$$('#cf .cv'),n=l.length,c=l[((Math.round(cfI)%n)+n)%n];if(!c)return;const s=ID[c.hash.slice(3)];$('#une').style.setProperty('--k',s.k);$('#cfd').innerHTML=`<h3>${ty(s.t)}</h3><p style="--i:1">${ty(s.a)}</p><div class="act2" style="--i:2">${bouton(s)}<a class="btn2" style="min-height:48px" href="#h-${s.id}">Lire la fiche${s.v?'':', '+eur(prix(s))}</a></div>`}
let tireX=null,glisse=0;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('#cf');if(c){tireX=e.clientX;glisse=0;cfG=Date.now()+9e3}});
document.addEventListener('pointermove',e=>{if(tireX===null)return;const d=e.clientX-tireX;if(Math.abs(d)>6){glisse=1;$('#cf')?.classList.add('tire');poseCf(-d/190)}});
const lacheCf=e=>{if(tireX===null)return;const d=(e.clientX||tireX)-tireX;tireX=null;$('#cf')?.classList.remove('tire');if(glisse){const n=Math.round(-d/190)||(Math.abs(d)>40?-Math.sign(d):0);cfI+=n;poseCf(0);legende();setTimeout(()=>glisse=0,50)}};
addEventListener('pointerup',lacheCf);addEventListener('pointercancel',lacheCf);

// ——— Gestes ———
document.addEventListener('click',e=>{const q=x=>e.target.closest(x);let b;
 if(b=q('#cf .cv')){if(glisse){e.preventDefault();return}if(+b.dataset.d){e.preventDefault();cfI+=+b.dataset.d;cfG=Date.now()+9e3;poseCf(0);legende();return}}
 if(b=q('[data-cf]')){cfI+=+b.dataset.cf;cfG=Date.now()+9e3;poseCf(0);legende();return}
 if((b=q('a[href^="#h-"]')))touche=b.classList.contains('cv')?b:b.closest('.carte')?.querySelector('.cv')||(b.closest('#cfd')?$('#cf .cv[data-d="0"]'):null);
 if(q('#burger')){$('#menu').showModal();return}
 if(b=q('.sg')){const t=b.closest('[data-tri]');if(t.dataset.s===b.dataset.s&&performance.now()-t.dataset.t>450)location.hash=lien(t.dataset.u,t.dataset.c||0,b.dataset.s);else choisitStyle(t,b.dataset.s,1);return}
 if(b=q('[data-pt]')){choisitStyle(b.closest('[data-tri]'),b.dataset.pt,1);return}
 if(b=q('[data-hasard]')){hasard(b.closest('[data-tri]'));return}
 if(b=q('[data-film]')){sonne(b);return}
 if(b=q('[data-def]')){const d=$('#defile');gel=Date.now()+4000;d.scrollBy({left:b.dataset.def*d.clientWidth*.7,behavior:calme?'auto':'smooth'});return}
 if((b=q('a[href]'))&&b.hash===location.hash&&SECTIONS.includes(b.hash.slice(1))){if($('#menu').open)$('#menu').close();va()}
 if(b=q('[data-aj]')){const s=ID[b.dataset.aj];if(s.id in pan){panier();return}pan[s.id]=false;vole(b);maj();boutons();{const n=compte().l.length;combien([s.id]);dit(n===CADEAU?'5 histoires : tous les kits sont offerts':n===N10||n===N15?`${n} histoires : ${taux(n)} % de remise sur le total`:'Ajoutée au panier')};return}
 if(b=q('[data-fav]')){const i=+b.dataset.fav,oui=!fav.includes(i);aime(i,oui);if(oui&&!calme){const r=b.getBoundingClientRect(),L=couche();b.classList.add('bat');setTimeout(()=>b.classList.remove('bat'),600);eclats(L,r.left+(b.matches('.txt')?26:r.width/2),r.top+r.height/2,9,48);setTimeout(()=>L.remove(),1300)}
  if(oui)dit('Gardée dans tes favoris','#favoris','Voir');return}
 if(b=q('[data-tard]')){const s=ID[b.dataset.tard];delete pan[s.id];if(!fav.includes(s.i))aime(s.i,true);maj();boutons();panier();dit('Gardée pour plus tard','#favoris','Voir');return}
 if(q('[data-toutfav]')){const l=lesFav().filter(s=>libreA(s)&&!(s.id in pan)),k=Math.max(0,20-Object.keys(pan).length);l.slice(0,k).forEach(s=>pan[s.id]=false);maj();boutons();panier();if(l.length>k)dit('Un panier contient 20 histoires au maximum');return}
 if(q('#bpan'))return panier();
 if(b=q('[data-ote]')){delete pan[b.dataset.ote];maj();boutons();combien([b.dataset.ote]);return panier()}
 if(b=q('[data-payer]'))return payer(b);
 if(q('[data-lien]')){if($('#panier').open)$('#panier').close();DIT.classList.remove('on');return}
 if(q('[data-ferme]')||e.target.matches('dialog')){const d=q('dialog');if(d.id==='fiche')fermeFiche();else d.close();return}
 if(q('#raz')){vendu.clear();pan={};maj();dessine();dit('Toutes les histoires sont de nouveau en vente')}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.sg,.jeu')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('focusin',e=>{const g=e.target.closest?.('.sg');if(g&&g.matches(':focus-visible'))choisitStyle(g.closest('[data-tri]'),g.dataset.s,1)});
document.addEventListener('pointerover',e=>{const g=e.pointerType==='mouse'&&e.target.closest('.sg');if(g&&!tirage){const t=g.closest('[data-tri]');if(t.dataset.s!==g.dataset.s)choisitStyle(t,g.dataset.s,1)}});
document.addEventListener('change',e=>{const k=e.target.dataset.kit;if(k){pan[k]=e.target.checked;maj();panier()}});
document.addEventListener('submit',e=>{e.preventDefault();const m=e.target.querySelector('input')?.value.trim();if(m){if($('#menu').open)$('#menu').close();fond='recherche';history.pushState(0,'','#recherche');transition(()=>{$('#vue').innerHTML=V.cherche(m);$('#fil').innerHTML='<a href="#accueil">Accueil</a><span>Recherche</span>';$('#fil').hidden=false;scrollTo(0,0);anime()})}});
$('#fiche').addEventListener('cancel',e=>{e.preventDefault();fermeFiche()});
document.addEventListener('load',e=>{if(e.target.matches?.('.cv img,.amb img'))e.target.classList.add('ok')},true);

// ——— Les extraits : muets dans la page, avec le son au clic, un seul à la fois ———
let parle=null;
function muet(){if(!parle)return;const e=parle,b=e.querySelector('.son');parle=null;e.querySelector('video').muted=true;e.classList.remove('parle');b.setAttribute('aria-pressed','false');b.lastElementChild.textContent='Activer le son';gel=Date.now()+900}
function sonne(e){if(parle===e)return muet();muet();const v=e.querySelector('video'),b=e.querySelector('.son'),d=$('#defile');v.currentTime=0;v.muted=false;v.volume=1;v.play().catch(()=>{});parle=e;e.classList.add('parle');b.setAttribute('aria-pressed','true');b.lastElementChild.textContent='Couper le son';d.scrollTo({left:e.offsetLeft-d.offsetLeft-(d.clientWidth-e.offsetWidth)/2,behavior:calme?'auto':'smooth'})}
const ecranVu=new IntersectionObserver(l=>l.forEach(x=>{const v=x.target.querySelector('video');if(x.isIntersecting){v.muted=parle!==x.target;v.play().catch(()=>{})}else{v.pause();if(parle===x.target)muet()}}),{threshold:.08});
document.addEventListener('timeupdate',e=>{const f=e.target.closest?.('[data-film]');if(f&&e.target.duration)f.querySelector('.jauge2').style.setProperty('--p',e.target.currentTime/e.target.duration)},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)muet()});
let gel=0,pos=0,avant=0;const stop=e=>{if(e.target.closest?.('#defile'))gel=Date.now()+3500};['pointerdown','wheel','touchmove','focusin','pointermove'].forEach(t=>document.addEventListener(t,stop,{passive:true}));
// Le ruban attend d'être à l'écran, puis encore 3 secondes, pour que les premières vidéos soient vues en premier.
const aVue=d=>{const r=d.getBoundingClientRect(),v=r.top<innerHeight*.8&&r.bottom>0;if(v&&!d.dataset.vu){d.dataset.vu=1;gel=Math.max(gel,Date.now()+3000)}return v};
function ruban(t){const d=$('#defile'),dt=Math.min(50,t-avant);avant=t;if(d&&!calme&&!document.hidden&&aVue(d)){const m=d.scrollWidth/2;if(parle||Date.now()<gel)pos=d.scrollLeft;else{if(Math.abs(pos-d.scrollLeft)>3)pos=d.scrollLeft;pos+=dt*.045;if(pos>=m)pos-=m;d.scrollLeft=pos}}requestAnimationFrame(ruban)}requestAnimationFrame(ruban);

// ——— Mouvements au défilement ———
const vues=new IntersectionObserver(l=>l.forEach(x=>{if(!x.isIntersecting)return;const e=x.target;vues.unobserve(e);
 if(e.dataset.suite){const f=files[+e.dataset.suite],g=e.previousElementSibling;g.insertAdjacentHTML('beforeend',f.splice(0,20).map(carte).join(''));if(f.length)requestAnimationFrame(()=>vues.observe(e));else e.remove();return}
 e.classList.remove('attend');e.classList.add('vu');const n=+e.dataset.compte;if(n&&!calme){const t0=performance.now(),f=t=>{const p=Math.min(1,(t-t0)/1500);e.textContent=nb(Math.round(n*(1-Math.pow(1-p,4))));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}}),{threshold:.1,rootMargin:'0px 0px 80px'});
const etoiles=new IntersectionObserver(l=>l.forEach(x=>x.target.classList.toggle('vit',x.isIntersecting)));
function anime(){vues.disconnect();etoiles.disconnect();$$('.pluie').forEach(e=>etoiles.observe(e));$$('[data-v],[data-compte],[data-suite]').forEach(e=>{if(!calme&&e.dataset.v!==undefined)e.classList.add('attend');vues.observe(e)})}
// Le triangle passe d'un style à l'autre tant qu'on n'y touche pas
setInterval(()=>{if(calme||document.hidden||tirage||$('dialog[open]'))return;$$('[data-tri].vu').forEach(t=>{const r=t.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||Date.now()-(t.dataset.main||0)<12e3)return;const q=['T','F','R','C','A'];choisitStyle(t,q[(q.indexOf(t.dataset.s)+1)%5])})},3400);
// Les couvertures s'inclinent sous la souris
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!calme){let der;document.addEventListener('pointermove',e=>{const c=e.target.closest?.('.carte:not(.pris) .cv');if(der&&der!==c)der.style.transform='';der=c;if(c){const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(800px) rotateY(${x*20}deg) rotateX(${-y*14}deg) translateY(-8px) scale(1.02)`;c.style.setProperty('--mx',(x+.5)*100+'%');c.style.setProperty('--my',(y+.5)*100+'%')}},{passive:true})}
const barre=()=>$('#barre').classList.toggle('bas',scrollY>20);addEventListener('scroll',barre,{passive:true});addEventListener('resize',()=>{if($('#cf'))poseCf(0)});

// ——— Ouverture (intro.js), jouée quand on arrive sur l'accueil ———
const P=$('#portes');
if(NOEL){$('#barre').insertAdjacentHTML('beforebegin',`<a id="noel" href="#tarifs"><span>Pour Noël, tout le site est à petit prix</span></a>`);
 P.setAttribute('aria-label',`Entrer dans Sagath7que. Pour Noël, tout le site est à petit prix. Dès ${CADEAU} histoires, kit gratuit. Dès ${N10} histoires, ${R10} % de réduction. Dès ${N15} histoires, ${R15} % de réduction.`);
 P.insertAdjacentHTML('beforeend',`<span class="neige">${Array.from({length:26},(_,i)=>`<i style="left:${(i*37+11)%100}%;--d:${7+i*13%8}s;--r:${-(i*29%15)}s;--x:${(i*17%9-4)*9}px;--s:${3+i*7%5}px"></i>`).join('')}</span>${guirlande(10)}<span class="offre"><span class="etq"><b>Pour Noël, tout le site est à petit prix</b><span>Shorts dès ${eur(PRIX.short.at(-1)[1])}<br>Vidéos longues à ${eur(PRIX.long)}</span><span class="marches">${[[CADEAU,'Kit gratuit'],[N10,`−${R10}&nbsp;%`],[N15,`−${R15}&nbsp;%`]].map(([n,d])=>`<span>Dès ${n} histoires<em>${d}</em></span>`).join('')}</span></span></span>`)}
if(location.hash||location.search)P.remove();
else{document.documentElement.classList.add('js','avant');P.classList.add('on');
 ouverture({boite:P,calme,pret(){},cartes:()=>$$('.livres a'),arrive(){document.body.classList.add('entree')},
  fini(t){document.documentElement.classList.remove('avant');if(t){document.body.classList.add('pose');$$('.livres video').forEach(v=>{v.currentTime=t})}}})}
window.SITE={H:()=>H,NO,CFG,prix,kit,remise,taux,LOTS,attente:()=>attente,rends,fini,dit,cv,ty,esc,eur,taille,pl,ico,calme,couche,eclats,chrono,lire,ecrire,demo:()=>demo,panier,mesFav,pourToi,aime,
 // les favoris du compte remplacent ceux de l'appareil
 prendsFav(l){if(l.join()===fav.join())return;fav=l;ecrire('favoris',fav);coeurs()},
 // la commande est payée : le panier se vide et les histoires achetées quittent la vente
 async paye(){pan={};attente=null;ecrire('attente',null);await etats();maj()}};
// En direct : tant que la page est regardée, on relit les réservations et les ventes toutes les 10 secondes
if(CFG.api){let lu=Date.now(),la=Date.now();
 const relit=async()=>{lu=Date.now();partage();recoit(await etats())};
 ['pointerdown','pointermove','keydown','scroll','touchstart'].forEach(t=>addEventListener(t,()=>{const dort=Date.now()-la>18e4;la=Date.now();if(dort)relit()},{passive:true}));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&H.length){la=Date.now();relit()}});
 setInterval(()=>{if(document.hidden||!H.length||fond==='paiement'||fond==='merci')return;let fini=0;
  $$('[data-fin]').forEach(e=>{e.textContent=chrono(+e.dataset.fin);if(+e.dataset.fin<=Date.now())fini=1});
  if(Date.now()-lu>(fini?2e3:1e4)&&(fini||Date.now()-la<18e4))relit()},1000)}
fetch('histoires.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(async d=>{if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));H=d;for(const s of H){ID[s.id]=s;NO[s.i]=s}await Promise.race([etats(),new Promise(r=>setTimeout(r,2500))]);maj();$('#mcats').innerHTML=CATS.map((c,i)=>`<a href="${lien('tout',c)}" style="--i:${i}">${NC(c)} <span>${dispo(H.filter(s=>s.c===c))}</span></a>`).join('');if(!CFG.api)$('#outils').insertAdjacentHTML('afterbegin','<button id="raz">Remettre toutes les histoires en vente</button>');va();addEventListener('hashchange',va)}).catch(()=>{$('#vue').innerHTML='<div class="w tete"><h1>Les histoires ne répondent pas</h1><p>Recharge la page pour les afficher.</p></div>'});
}
