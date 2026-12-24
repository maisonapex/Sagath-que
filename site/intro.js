// Ouverture : tes vidéos et tes couvertures volent, s'assemblent en bouton lecture, puis on plonge dedans jusqu'au site.
// Une seule vidéo (videos/mur.mp4) contient les 13 extraits et une seule image (img/ouverture.webp) 34 couvertures, pour rester fluide sur téléphone.
function ouverture({boite,calme,pret,cartes,arrive,fini}){
const cv=boite.querySelector('canvas'),gl=!calme&&cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
if(!gl){boite.classList.add('simple','pret');boite.onclick=()=>{boite.onclick=null;pret();arrive();boite.classList.add('part');setTimeout(()=>{fini();boite.remove()},460)};return}
const L=1440,M=1296,CLIPS=[];
for(let i=0;i<10;i++)CLIPS.push([i%5*288,(i/5|0)*512,288,512]);
for(let i=0;i<3;i++)CLIPS.push([i*480,1024,480,270]);
for(let i=0;i<24;i++)CLIPS.push([i%8*180,(i/8|0)*320,180,320]);
for(let i=0;i<10;i++)CLIPS.push([i%5*288,960+(i/5|0)*162,288,162]);
const N=CLIPS.length;
const COURT=2,LONG=12; // les deux extraits qui se posent dans les blocs Shorts et Vidéos longues

const VS=`#version 300 es
in vec2 a;uniform vec2 taille,grille;uniform mat3 m;uniform vec3 pos;uniform float asp;out vec2 u,l;
void main(){vec3 v=m*vec3(a*taille,0.)+pos;u=a+.5;l=grille+a*taille;gl_Position=vec4(v.x*2.2/asp,v.y*2.2,0.,2.2-v.z);}`;
const FS=`#version 300 es
precision highp float;in vec2 u,l;out vec4 o;uniform sampler2D tex,tex2;uniform float src;uniform vec4 clip;uniform vec2 taille;uniform float K,masque,lum,eclat,mode,t,force;
float tri(vec2 p){p.x+=.42*K;float r=.07*K;vec2 b=vec2(1.*K,0.),c=vec2(0.,.56*K);p.y=abs(p.y);
 vec2 e=b-c,n=normalize(vec2(-e.y,e.x));if(dot(n,-c)>0.)n=-n;float d1=dot(p-c,n)+r,d2=-p.x+r;
 return min(max(d1,d2),0.)+length(max(vec2(d1,d2),0.))-r;}
void main(){
 if(mode>2.5){float d=length(u-.5)*2.;float g=pow(max(0.,1.-d),2.2)*force;o=vec4(mix(vec3(1.,.27,.2),vec3(1.,.72,.25),g)*g,g*.55);return;}
 if(mode>1.5){float d=tri(l),a=atan(l.y,l.x),s=pow(.5+.5*cos(a+t*1.7),9.)+pow(.5+.5*cos(a+t*1.7+3.1416),9.);
  float g=(exp(-abs(d)*190./K*.75)*(.55+1.7*s)+exp(-max(d,0.)*16./K)*step(0.,d)*(.10+.42*s))*force;o=vec4(mix(vec3(1.,.44,.35),vec3(1.,.9,.6),s)*g,g*.7);return;}
 if(mode>.5){float g=smoothstep(0.,.5,u.y)*smoothstep(1.,.5,u.y)*smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*force;o=vec4(vec3(1.,.78,.5)*g,g*.3);return;}
 float ac=taille.x/taille.y,an=clip.z*${L}./(clip.w*${M}.);vec2 k=ac>an?vec2(1.,an/ac):vec2(ac/an,1.);
 vec2 w=vec2(.5,.42)+(vec2(u.x,1.-u.y)-.5)*k;w.y=clamp(w.y,(1.-k.y)*.0+.004,.996);w.x=clamp(w.x,.004,.996);if(k.y<1.)w.y=(1.-k.y)*.3+(1.-u.y)*k.y;
 vec2 z=clip.xy+w*clip.zw;vec3 c=src>.5?texture(tex2,z).rgb:texture(tex,z).rgb;
 vec2 q=abs(u-.5)*taille,h=taille*.5;float r=min(taille.x,taille.y)*.075;float d=length(max(q-h+r,0.))-r;float px=max(fwidth(d),.0008);float al=1.-smoothstep(-px,px,d);
 float bord=smoothstep(-.012,0.,d);c=c*lum+vec3(1.,.8,.55)*(bord*.22*lum+eclat);
 float dt=tri(l),pt=max(fwidth(dt),.0008);al*=mix(1.,1.-smoothstep(-pt,pt,dt),masque);
 o=vec4(c*al,al)*force;}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));gl.attachShader(P,x)};
const P=gl.createProgram();sh(gl.VERTEX_SHADER,VS);sh(gl.FRAGMENT_SHADER,FS);gl.linkProgram(P);gl.useProgram(P);
const U={};for(const n of['taille','grille','m','pos','asp','clip','K','masque','lum','eclat','mode','t','force','tex','tex2','src'])U[n]=gl.getUniformLocation(P,n);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]),gl.STATIC_DRAW);
const la=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
gl.uniform1i(U.tex,0);gl.uniform1i(U.tex2,1);
for(const u of[gl.TEXTURE1,gl.TEXTURE0]){gl.activeTexture(u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
const image=(x,u=gl.TEXTURE0)=>{gl.activeTexture(u);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,x)};

let W,H,asp,K,ecrans=[],graine=7;
const al=()=>(graine=graine*16807%2147483647)/2147483647,b01=x=>x<0?0:x>1?1:x,mix=(a,b,k)=>a+(b-a)*k;
const doux=x=>x*x*(3-2*x),sortie=x=>1-(1-x)**3,rebond=x=>1+2.2*(x-1)**3+1.2*(x-1)**2,vite=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2;
const HAUT=.17; // le bouton est un peu au-dessus du centre, le nom est dessous
function dedans(x,y){x+=.42*K;return x>-.02*K&&Math.abs(y)<.56*K*(1-x/K)+.02*K}
// Choisit l'extrait dont la copie la plus proche est la plus loin : jamais deux fois le même côte à côte.
// Une case sur deux prend une vidéo, l'autre une couverture verticale.
function loin(x,y,n){const a=n%2?13:0,q=n%2?24:13;let mieux=a,best=-1;for(let k=0;k<q;k++){const c=a+(k*5+n*3)%q;let d=9;for(const e of ecrans)if(e.c===c)d=Math.min(d,Math.hypot(e.g[0]-x,e.g[1]-y));if(d>best+1e-6){best=d;mieux=c}}return mieux}
function poser(){W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio||1,2);cv.width=W*d;cv.height=H*d;gl.viewport(0,0,cv.width,cv.height);asp=W/H;K=Math.min(asp*1.6,1.12);graine=7;ecrans=[];
 const C=6,l=K/C,h=1.12*K/5;let n=0;
 for(let c=0;c<C;c++)for(let r=0;r<6;r++){const x=-.42*K+(c+.5)*l,y=.56*K+h*(c%2?0:.5)-(r+.5)*h;let vu=0;for(const i of[-.5,0,.5])for(const j of[-.5,0,.5])vu+=dedans(x+i*l*.9,y+j*h*.9);if(vu)ecrans.push({c:loin(x,y,n++),g:[x,y],s:[l*.95,h*.95]})}
 for(let i=0;i<46;i++)ecrans.push({c:i%4?13+(i*7+3)%34:(i*4+1)%13,libre:[(al()*2-1)*(asp*1.6+.35),al()*3.2-1.6,-3.4+al()*2.3]});
 ecrans.forEach((e,i)=>{const q=CLIPS[e.c],p=q[2]<q[3];e.vrai=p?[.36,.64]:[.8,.45];const a=al()*6.283;
  e.de=[Math.cos(a)*(asp+1.1+al()),Math.sin(a)*(1.5+al()),-2.5+al()*4];e.rd=[al()*5-2.5,al()*6-3,al()*2-1];e.att=al()*.75;e.v=.03+al()*.05});
 const O=ecrans.map((_,i)=>i).sort((a,b)=>Math.sin(a*91.7)-Math.sin(b*91.7));O.forEach((k,j)=>{const e=ecrans[k],a=j*2.4;e.tun=[Math.cos(a)*(.3+asp*.55),Math.sin(a)*.86,-1.5-j*.24]});
 FIN=-1.5-ecrans.length*.24-1.6}
let FIN=0;
const rot=(x,y,z)=>{const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);return[c*e,a*f+b*d*e,b*f-a*d*e,-c*f,a*e-b*d*f,b*e+a*d*f,d,-b*c,a*c]};
const mul=(A,B)=>{const R=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)R.push(A[r]*B[c*3]+A[r+3]*B[c*3+1]+A[r+6]*B[c*3+2]);return R};
const app=(A,v)=>[0,1,2].map(r=>A[r]*v[0]+A[r+3]*v[1]+A[r+6]*v[2]);
const ID3=[1,0,0,0,1,0,0,0,1];
function dessine(o){gl.uniform1f(U.mode,o.mode||0);gl.uniform2fv(U.taille,o.s);gl.uniform2fv(U.grille,o.g||[0,0]);gl.uniformMatrix3fv(U.m,false,o.m||ID3);gl.uniform3fv(U.pos,o.p);gl.uniform1f(U.masque,o.masque||0);gl.uniform1f(U.lum,o.lum??1);gl.uniform1f(U.eclat,o.eclat||0);gl.uniform1f(U.force,o.force??1);
 if(o.c!==undefined){const q=CLIPS[o.c];gl.uniform4f(U.clip,q[0]/L,q[1]/M,q[2]/L,q[3]/M);gl.uniform1f(U.src,o.c>12?1:0)}gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

const film=document.createElement('video');film.muted=true;film.loop=true;film.playsInline=true;film.setAttribute('playsinline','');film.preload='auto';film.src='videos/mur.mp4';film.play().catch(()=>{});
let t0=0,tp=0,vu=-1,souris=[0,0],reg=[0,0],arret=0,arrivee=0,cibles=null,lache=0;
const bouge=e=>{souris=[e.clientX/W*2-1,1-e.clientY/H*2]};boite.addEventListener('pointermove',bouge);
const lache0=()=>{if(film.paused)film.play().catch(()=>{});if(!t0||tp||performance.now()-t0<700)return;tp=performance.now();boite.classList.add('part');pret()};
boite.addEventListener('click',lache0);

function image1(now){if(arret)return;requestAnimationFrame(image1);
 if(film.readyState>=2&&film.currentTime!==vu){vu=film.currentTime;image(film)}
 const t=(now-t0)/1000,p=tp?(now-tp)/1000:0;
 reg[0]+=(souris[0]-reg[0])*.07;reg[1]+=(souris[1]-reg[1])*.07;
 // 0 a .34 s : le bouton s'enfonce. Puis tout explose en tunnel. Vers 1.9 s les deux derniers ecrans se posent.
 const app1=tp?doux(b01(p/.2))*(1-b01((p-.26)/.12)):0,ex=tp?b01((p-.3)/.55):0,cam=tp?FIN*vite(b01((p-.42)/1.75)):0,jour=tp?doux(b01((p-1.75)/.5)):0;
 if(tp&&p>1.7&&!arrivee){arrivee=1;arrive();cibles=cartes().map(e=>{const r=e.getBoundingClientRect();return{x:(r.left+r.width/2)/W*2*asp-asp,y:1-(r.top+r.height/2)/H*2,w:e.offsetWidth*2/H,h:e.offsetHeight*2/H}})}
 gl.clearColor(.075*(1-jour),.024*(1-jour),.063*(1-jour),1-jour);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.uniform1f(U.asp,asp);gl.uniform1f(U.K,K);gl.uniform1f(U.t,t);
 const G=rot(-reg[1]*.28+Math.sin(t*.6)*.05,reg[0]*.42+Math.sin(t*.45)*.16,0),pousse=1-.13*app1,liste=[],ne=b01((t-1.15)/.7);
 dessine({mode:3,s:[K*3.4,K*3.4],p:[0,HAUT,-.6],force:(.34*ne+.06*Math.sin(t*2)*ne+app1*.5)*(1-ex)});
 for(const e of ecrans){let pos,R,s,lum,masque=0,eclat=0,g=[0,0];
  const n=b01((t-e.att)/1.25),k=e.g?rebond(n):sortie(n);
  if(e.g){const dx=e.g[0]-reg[0]*asp,dy=e.g[1]+HAUT-reg[1],pres=Math.exp(-(dx*dx+dy*dy)*26)*(Math.abs(reg[0])+Math.abs(reg[1])>.01?1:0);
   const z=.035*Math.sin(t*1.8-Math.hypot(...e.g)*9)+pres*.13-app1*.22,loc=app(G,[e.g[0]*pousse,e.g[1]*pousse,z]);
   pos=e.de.map((v,i)=>mix(v,[loc[0],loc[1]+HAUT,loc[2]][i],k));const rk=1-sortie(n);R=mul(G,rot(e.rd[0]*rk,e.rd[1]*rk,e.rd[2]*rk));
   const m=doux(b01((n-.45)/.5));s=[mix(e.vrai[0]*.8,e.s[0]*pousse,m),mix(e.vrai[1]*.8,e.s[1]*pousse,m)];g=[e.g[0]*pousse,e.g[1]*pousse];masque=m*(1-b01(ex*5));
   const on=(t-1.35-(e.g[0]/K+.42)*.55);eclat=on>0&&on<.5?.75*(1-on/.5)**2:0;eclat+=app1*.12;lum=mix(.75,1,m)+pres*.15}
  else{const y=((e.libre[1]+t*e.v+1.9)%3.8)-1.9;pos=e.de.map((v,i)=>mix(v,[e.libre[0]+reg[0]*.1*e.libre[2],y+reg[1]*.1*e.libre[2],e.libre[2]][i],k));R=rot(0,-e.libre[0]*.35+Math.sin(t*.4+e.att*9)*.12,0);s=e.vrai;lum=.3*k*b01((y+1.9)*2)*b01((1.9-y)*2)}
  if(ex){const j=vite(ex),d=e.tun;pos=pos.map((v,i)=>mix(v,d[i],j)-(i===2?cam:0));R=mul(rot(d[1]*.55*j,-d[0]/(.3+asp*.55)*.75*j,0),j<1?R.map((v,i)=>mix(v,ID3[i],j)):ID3);s=[mix(s[0],e.vrai[0]*1.15,j),mix(s[1],e.vrai[1]*1.15,j)];lum=mix(lum,1.05,j)*b01(1.25+pos[2]/13)}
  if(pos[2]<2.12)liste.push({c:e.c,p:pos,m:R,s,g,masque,lum,eclat,force:b01((2.12-pos[2])*4)*(e.g?b01(n*5):1)})}
 if(tp&&p>.6){const q=rebondFin(b01((p-1.95)/.7)),z=FIN-cam;[[COURT,-1,[.62,.88]],[LONG,1,[.62,.88]]].forEach(([c,sg,s],i)=>{const w=asp<1?[asp*.86,asp*1.24]:s,C=cibles?.[i],ax=sg*(w[0]*.53),k=C?q:0;
   liste.push({c,p:[mix(ax,C?C.x:0,k),mix(0,C?C.y:0,k),z],m:rot(0,(1-b01((p-1.2)/.8))*sg*-.6,-sg*-.0314*k*1),s:[mix(w[0],C?C.w:0,k),mix(w[1],C?C.h:0,k)],lum:b01(1.2+z/14),force:1})})}
 liste.sort((a,b)=>a.p[2]-b.p[2]);for(const o of liste)dessine(o);
 dessine({mode:2,s:[K*2.4,K*2.4],p:[0,HAUT,-app1*.22],m:G.map(v=>v*pousse),force:ne*(1-b01(ex*4))*(1+app1*2)});
 if(ex&&jour<1)for(let i=0;i<44;i++){const a=i*2.399,r=.25+(i*7%11)/11*.9,z=(-1-(i*.53))-cam;if(z<1.4)dessine({mode:1,s:[.007,1],m:[1,0,0,0,0,1.5+2.5*Math.sin(b01((p-.4)/1.7)*3.14),0,1,0],p:[Math.cos(a)*r*(.35+asp*.6),Math.sin(a)*r,z],force:.75*(1-jour)*ex})}
 if(tp&&p>2.68&&!lache){lache=1;fini(film.currentTime);boite.classList.add('fond');setTimeout(()=>{arret=1;film.pause();film.removeAttribute('src');film.load();removeEventListener('resize',poser);gl.getExtension('WEBGL_lose_context')?.loseContext();boite.remove()},380)}}
const rebondFin=x=>x<=0?0:x>=1?1:1+1.9*(x-1)**3+.9*(x-1)**2;
const go=()=>{if(t0)return;poser();addEventListener('resize',poser);t0=performance.now();boite.classList.add('pret');requestAnimationFrame(image1)};
const charge=(src,u)=>new Promise(ok=>{const i=new Image();i.onload=()=>{image(i,u);ok()};i.onerror=()=>{image(new ImageData(1,1),u);ok()};i.src=src});
Promise.all([charge('img/ouverture.webp',gl.TEXTURE1),charge('videos/mur.jpg',gl.TEXTURE0)]).then(go);
}
