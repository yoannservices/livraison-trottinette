/* Décor de la ville : ciel, sols, arbres, garages, commissariat, voitures de police et policiers.
   Modèles faits en code, sauf les carrosseries de police (car-wagon.glb et veh-postvan.glb repeints ici, crédits dans assets/models/CREDITS.md).
   Repère des bâtiments : façade en z = 0 tournée vers +z, bâtiment vers -z, parvis vers +z, sol y = 0. */
'use strict';
window.createVille=(THREE,RK)=>{
const M=RK.M,A=RK.add,TAU=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ctex=(w,h,draw,o)=>RK.canvasTex(w,h,draw,Object.assign({color:true},o));
const clampTex=t=>{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
/* pavé aux UV en mètres / tile */
function box(w,h,d,tile){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,t=tile||1,s=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let i=0;i<24;i++){const f=s[i>>2];u.setXY(i,u.getX(i)*f[0]/t,u.getY(i)*f[1]/t)}return g}

/* fusion par matériau, puis toutes les matières unies et opaques en un seul maillage à couleurs de sommets : 3 à 4 fois moins d'appels de dessin */
const FLAT=M.std(0xffffff,.55,.12,{vertexColors:true}),GLOSS=M.std(0xffffff,.35,.6,{vertexColors:true});
function bake(group){
  const m=RK.merge(group);
  for(const mat of[FLAT,GLOSS]){const L=m.children.filter(o=>{const k=o.material;return k!==FLAT&&k!==GLOSS&&!k.map&&!k.transparent&&!k.vertexColors&&k.side===THREE.FrontSide&&k.emissive.getHex()===0&&(k.metalness>.3)===(mat===GLOSS)});if(!L.length)continue;
    const g=new THREE.BufferGeometry(),n=L.reduce((a,o)=>a+o.geometry.attributes.position.count,0);
    for(const k of['position','normal','color']){const a=new Float32Array(n*3);let i=0;for(const o of L){if(k==='color'){const c=o.material.color;for(let j=0;j<o.geometry.attributes.position.count;j++){a[i++]=c.r;a[i++]=c.g;a[i++]=c.b}}else{const b=o.geometry.attributes[k].array;a.set(b,i);i+=b.length}}g.setAttribute(k,new THREE.BufferAttribute(a,3))}
    const o=new THREE.Mesh(g,mat);o.castShadow=true;o.receiveShadow=L.some(x=>x.receiveShadow);L.forEach(x=>m.remove(x));m.add(o)}
  return m;
}

/* ---------- ciel ---------- */
function sky(){
  const r=RK.rng(21),t=ctex(2048,1024,(g,w,h)=>{
    const hz=h*.5,gr=g.createLinearGradient(0,0,0,hz);gr.addColorStop(0,'#2f6fb8');gr.addColorStop(.55,'#72abdc');gr.addColorStop(.9,'#bcd9ec');gr.addColorStop(1,'#d3e4ee');
    g.fillStyle=gr;g.fillRect(0,0,w,hz);g.fillStyle='#d3e4ee';g.fillRect(0,hz,w,hz);
    const puff=(x,y,rad,a)=>{for(const o of[-w,0,w]){const c=g.createRadialGradient(x+o,y,0,x+o,y,rad);c.addColorStop(0,'rgba(255,255,255,'+a+')');c.addColorStop(.5,'rgba(255,255,255,'+a*.55+')');c.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=c;g.fillRect(x+o-rad,y-rad,rad*2,rad*2)}};
    for(let i=0;i<26;i++){const cx=r()*w,cy=hz*(.36+r()*.5),k=1.25-cy/hz,L=70+r()*170;for(let j=0;j<26;j++){const u=(r()-.5)*2;puff(cx+u*L,cy-(1-u*u)*r()*34*k,(16+r()*34)*k*(1.2-Math.abs(u)*.6),.2)}}
  });
  t.mapping=THREE.EquirectangularReflectionMapping;return t;
}

/* ---------- sols : tuiles jointives, jamais superposées (pas de scintillement au loin) ---------- */
const speck=(g,w,h,n,a,seed,s)=>{const r=RK.rng(seed);for(let i=0;i<n;i++){g.fillStyle=r()<.5?'rgba(0,0,0,'+a*r()+')':'rgba(255,255,255,'+a*r()+')';const k=1+r()*(s||2);g.fillRect(r()*w,r()*h,k,k)}};
const blot=(g,w,h,n,cols,seed,rad)=>{const r=RK.rng(seed);for(let i=0;i<n;i++){const x=r()*w,y=r()*h,q=rad*(.4+r());for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const c=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,q);c.addColorStop(0,cols[i%cols.length]);c.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=c;g.fillRect(x+ox-q,y+oy-q,q*2,q*2)}}};
const slabs=(base,joint,n,seed)=>(g,w,h)=>{const r=RK.rng(seed),s=w/n;g.fillStyle=joint;g.fillRect(0,0,w,h);for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.fillStyle=base;g.fillRect(x*s+1.5,y*s+1.5,s-3,s-3);g.fillStyle='rgba('+(r()<.5?'0,0,0':'255,255,255')+','+r()*.09+')';g.fillRect(x*s+1.5,y*s+1.5,s-3,s-3)}speck(g,w,h,5000,.07,seed+1)};
const GROUND={ // clé : [mètres par tuile, taille, dessin]
  road:[9,512,(g,w,h)=>{g.fillStyle='#50545a';g.fillRect(0,0,w,h);blot(g,w,h,14,['rgba(0,0,0,.10)','rgba(255,255,255,.05)'],3,120);speck(g,w,h,26000,.16,4);g.strokeStyle='rgba(20,22,25,.35)';g.lineWidth=1.5;const r=RK.rng(8);for(let i=0;i<4;i++){let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(r()-.5)*44;y+=(r()-.3)*34;g.lineTo(x,y)}g.stroke()}}],
  kerb:[2,128,(g,w,h)=>{g.fillStyle='#b4b2ab';g.fillRect(0,0,w,h);speck(g,w,h,1500,.14,5);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,2,h);g.fillRect(0,0,w,2)}],
  walk:[4,512,slabs('#a5a39c','#85837c',8,11)],
  plaza:[6,512,slabs('#a9aaab','#86888a',5,31)],
  shop:[5,512,slabs('#ad9f8c','#8b7f6f',10,41)],
  dock:[10,512,(g,w,h)=>{g.fillStyle='#8a8984';g.fillRect(0,0,w,h);blot(g,w,h,18,['rgba(60,50,40,.13)','rgba(255,255,255,.06)','rgba(20,20,20,.14)'],7,90);speck(g,w,h,14000,.13,9);g.fillStyle='rgba(30,30,30,.4)';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);g.fillRect(0,h/2,w,2);g.fillRect(w/2,0,2,h)}],
  lawn:[12,512,(g,w,h)=>{g.fillStyle='#5f8543';g.fillRect(0,0,w,h);blot(g,w,h,34,['rgba(120,150,70,.28)','rgba(40,80,35,.26)','rgba(150,160,90,.14)'],13,70);const r=RK.rng(15);for(let i=0;i<15000;i++){const q=r();g.strokeStyle='rgba('+(62+q*68|0)+','+(98+q*66|0)+','+(38+q*34|0)+',.5)';const x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*4,y-2-r()*4);g.stroke()}}],
  path:[5,256,(g,w,h)=>{g.fillStyle='#b9a57f';g.fillRect(0,0,w,h);blot(g,w,h,10,['rgba(90,70,40,.12)','rgba(255,245,220,.12)'],17,60);speck(g,w,h,9000,.2,18)}],
  drive:[3,256,slabs('#8f8b86','#6d6a66',12,51)],
  yard:[6,512,(g,w,h)=>{g.fillStyle='#74787c';g.fillRect(0,0,w,h);blot(g,w,h,10,['rgba(0,0,0,.09)','rgba(255,255,255,.06)'],61,100);speck(g,w,h,12000,.12,62);g.fillStyle='rgba(20,22,25,.45)';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h)}]
};
const gb={};
function quad(k,x0,z0,x1,z1){const b=gb[k]||(gb[k]={p:[],u:[]}),s=GROUND[k][0];
  for(const[x,z]of[[x0,z0],[x0,z1],[x1,z1],[x0,z0],[x1,z1],[x1,z0]]){b.p.push(x,0,z);b.u.push(x/s,-z/s)}}
/* rects = [clé,x0,z0,x1,z1], le dernier gagne ; découpe en tuiles jointives */
function tile(rects){
  const cut=i=>[...new Set(rects.flatMap(r=>[r[i],r[i+2]]))].sort((a,b)=>a-b),X=cut(1),Z=cut(2);
  for(let b=0;b<Z.length-1;b++){let run=null,s=0;const zc=(Z[b]+Z[b+1])/2;
    for(let a=0;a<X.length;a++){let k=null;if(a<X.length-1){const xc=(X[a]+X[a+1])/2;for(const r of rects)if(xc>r[1]&&xc<r[3]&&zc>r[2]&&zc<r[4])k=r[0]}
      if(k!==run){if(run)quad(run,X[s],Z[b],X[a],Z[b+1]);run=k;s=a}}}
}
function groundGroup(){const G=new THREE.Group();
  for(const k in gb){const b=gb[k],g=new THREE.BufferGeometry(),n=new Float32Array(b.p.length);for(let i=1;i<n.length;i+=3)n[i]=1;
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
    const m=new THREE.Mesh(g,groundMat(k));m.receiveShadow=true;m.name='sol-'+k;G.add(m)}
  return G}
const gm={};
function groundMat(k){return gm[k]||(gm[k]=new THREE.MeshLambertMaterial({map:ctex(GROUND[k][1],GROUND[k][1],GROUND[k][2])}))}

/* ---------- arbres : tronc + feuillage en touffes découpées, instanciés par bloc ---------- */
const leafTex=ctex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);const r=RK.rng(77);g.fillStyle='#6b5644';g.fillRect(w*.93,0,w*.07,h);
  for(let i=0;i<230;i++){const a=r()*TAU,q=Math.sqrt(r())*w*.42,x=w*.45+Math.cos(a)*q*.92,y=h/2+Math.sin(a)*q,l=.55+r()*.45;g.save();g.translate(x,y);g.rotate(r()*TAU);
    g.fillStyle='rgb('+(112*l|0)+','+(152*l|0)+','+(72*l|0)+')';g.beginPath();g.ellipse(0,0,15,7,0,0,TAU);g.fill();g.strokeStyle='rgba(30,50,15,.35)';g.beginPath();g.moveTo(-13,0);g.lineTo(13,0);g.stroke();g.restore()}});
const leafMat=new THREE.MeshLambertMaterial({map:leafTex,alphaTest:.45});
/* une carte de feuillage vue par la tranche fait une longue pointe : on ne la dessine pas */
leafMat.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)))<.3)discard;')};
/* touffes : cartes recto et verso, normales vers l'extérieur du houppier (éclairage doux) */
function crown(cx,cy,cz,rx,ry,n,size,seed){
  const r=RK.rng(seed),p=[],no=[],u=[],q=new THREE.Quaternion(),v=V(0,0,0),d=V(0,0,0);
  for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,s=Math.sqrt(1-y*y),a=i*2.39996,k=.62+r()*.34;d.set(Math.cos(a)*s,y,Math.sin(a)*s);
    const c=V(cx+d.x*rx*k,cy+d.y*ry*k,cz+d.z*rx*k),z=size*(.8+r()*.5);
    q.setFromUnitVectors(V(0,0,1),V(d.x+(r()-.5)*.9,d.y*.6+(r()-.5)*.7,d.z+(r()-.5)*.9).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),r()*TAU));
    const n2=d.clone().multiplyScalar(.8).add(V(0,.35,0)).normalize();
    for(const tri of[[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const j of tri){const uu=j===1||j===2?1:0,vv=j>1?1:0;v.set((uu-.5)*z,(vv-.5)*z,0).applyQuaternion(q).add(c);p.push(v.x,v.y,v.z);no.push(n2.x,n2.y,n2.z);u.push(.015+uu*.86,vv)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(no,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return g;
}
const joinG=l=>{const o=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2]]){const a=[];for(const g0 of l){const g=g0.index?g0.toNonIndexed():g0;a.push(...g.attributes[k].array)}o.setAttribute(k,new THREE.Float32BufferAttribute(a,s))}return o};
const trunk=(h,r0,br)=>{const l=[new THREE.CylinderGeometry(r0*.55,r0,h,7,1,true).translate(0,h/2,0)];for(let i=0;i<br;i++){const a=i/br*TAU+.4;l.push(new THREE.CylinderGeometry(r0*.2,r0*.42,1.5,5,1,true).translate(0,.75,0).rotateZ(.75).rotateY(a).translate(0,h*.82,0))}const g=joinG(l),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.97,.5);return g};
const TREES={
  round:joinG([trunk(2.7,.2,4),crown(0,4.3,0,2.1,1.7,30,1.9,1),crown(.5,5.3,.2,1.3,1.1,12,1.6,2)]),
  tall:joinG([trunk(2.4,.15,0),crown(0,4.9,0,1.15,3.0,30,1.45,3)]),
  bush:crown(0,.5,0,.75,.55,10,.95,4)
};
/* au-delà de 120 m : une seule silhouette légère pour les deux sortes d'arbres, sans buissons ni ombre */
const FAR=joinG([trunk(2.7,.2,0),crown(0,4.6,0,1.9,1.7,11,3,5)]);
/* list = [[type,x,z,échelle]] ; un InstancedMesh par type pour le bloc */
function trees(list){const lod=new THREE.LOD(),near=new THREE.Group(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),Y=V(0,1,0);
  const cx=list.reduce((a,t)=>a+t[1],0)/list.length,cz=list.reduce((a,t)=>a+t[2],0)/list.length;lod.position.set(cx,0,cz);
  const make=(geo,L,far)=>{const im=new THREE.InstancedMesh(geo,leafMat,L.length);
    L.forEach(([k,x,z,s],i)=>{const h=Math.abs(Math.sin(x*12.99+z*78.23)*43758.5)%1,thin=far&&k==='tall';m.compose(V(x-cx,0,z-cz),q.setFromAxisAngle(Y,h*TAU),V(thin?s*.6:s,s*(.88+h*.26)*(thin?1.22:1),thin?s*.6:s));im.setMatrixAt(i,m);im.setColorAt(i,c.setHSL(.25+h*.07,.12+h*.2,.72+((h*7)%1)*.22))});
    im.castShadow=!far&&geo!==TREES.bush;im.computeBoundingSphere();return im};
  for(const k in TREES){const L=list.filter(t=>t[0]===k);if(L.length)near.add(make(TREES[k],L))}
  const T=list.filter(t=>t[0]!=='bush');lod.addLevel(near,0);const far=new THREE.Group();if(T.length)far.add(make(FAR,T,true)); // dans un groupe : quality.js masque le maillage, le LOD masque le groupe
  lod.addLevel(far,120,.05);return lod}

/* ---------- matériaux des bâtiments ---------- */
const GREEN=0x2fae80;
const B={
  clad:M.std(0xffffff,.5,.25,{map:ctex(128,128,(g,w,h)=>{g.fillStyle='#3a4046';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle='rgba(255,255,255,.10)';g.fillRect(x,0,3,h);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+12,0,3,h)}})}),
  dark:M.std(0x22262b,.45,.4),frame:M.std(0x2b3036,.35,.6),white:M.std(0xe9ebec,.6,.05),green:M.std(GREEN,.4,.1),
  inner:M.std(0xffffff,.9,0,{map:ctex(256,256,(g,w,h)=>{g.fillStyle='#d9dcdc';g.fillRect(0,0,w,h);g.fillStyle='#8f979c';g.fillRect(0,h*.72,w,h*.28);g.fillStyle='#2fae80';g.fillRect(0,h*.7,w,h*.025);speck(g,w,h,2500,.05,3)}),emissive:0xffffff,emissiveIntensity:.12}),
  floor:M.std(0xffffff,.35,0,{map:ctex(256,256,(g,w,h)=>{g.fillStyle='#8b9094';g.fillRect(0,0,w,h);speck(g,w,h,9000,.16,5)})}),
  ceil:M.std(0x4a4f55,.9,0),led:M.glow(0xffffff,1.1),ledG:M.glow(0x46e0a4,1.1),glass:M.std(0x9fc0cc,.04,.5,{transparent:true,opacity:.24,depthWrite:false}),
  steel:M.std(0xb9bfc4,.35,.75),yellow:M.std(0xe9b824,.5,.1),red:M.std(0xb3231f,.4,.2),wood:M.std(0x9a7348,.75,0),rubber:M.rubber(),black:M.std(0x121417,.5,.2),
  card:M.std(0xb58c5a,.9,0),orange:M.std(0xe8641b,.4,.15),
  door:M.std(0xffffff,.5,.35,{map:ctex(256,256,(g,w,h)=>{g.fillStyle='#b9bec2';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){g.fillStyle='rgba(255,255,255,.45)';g.fillRect(0,y,w,3);g.fillStyle='rgba(0,0,0,.38)';g.fillRect(0,y+28,w,4)}})}),
  tools:M.std(0xffffff,.8,0,{map:ctex(512,256,(g,w,h)=>{g.fillStyle='#c9ced1';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.22)';for(let y=8;y<h;y+=16)for(let x=8;x<w;x+=16)g.fillRect(x,y,3,3);
    const r=RK.rng(6);for(let i=0;i<13;i++){const x=26+i*37,H=70+r()*60;g.strokeStyle=['#2a2e33','#7d858b','#b3231f'][i%3];g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(x,36);g.lineTo(x,36+H);g.stroke();if(i%2){g.lineWidth=7;g.beginPath();g.arc(x,30,11,.9,5.4);g.stroke()}else{g.fillStyle='#e8641b';g.fillRect(x-7,36+H-34,14,38)}}
    for(let i=0;i<9;i++){g.strokeStyle='#5c646a';g.lineWidth=6;g.beginPath();g.arc(48+i*52,212,8+i*1.6,0,TAU);g.stroke()}}),emissive:0xffffff,emissiveIntensity:.1})
};
/* petite trottinette d'exposition (les vrais modèles, trop lourds, restent pour le joueur) */
function miniScooter(par,x,y,z,ry,mat){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);
  A(g,RK.rbox(.19,.075,.66,.03,1),B.black,0,.2,-.04);A(g,RK.rbox(.15,.012,.56,.005,1),mat,0,.243,-.04);
  RK.rod(g,[0,.2,.3],[0,.3,.44],.034,B.black,8);RK.rod(g,[0,.16,.5],[0,1.06,.35],.025,mat,10);RK.rod(g,[-.24,1.05,.35],[.24,1.05,.35],.014,B.black,8);
  for(const s of[-1,1])RK.rod(g,[s*.14,1.05,.35],[s*.26,1.05,.34],.02,B.rubber,8);
  A(g,RK.rbox(.08,.02,.07,.008,1),B.black,0,1.08,.37,-.5);A(g,RK.rbox(.05,.05,.05,.015,1),B.led,0,.86,.42);
  for(const zz of[.52,-.46]){A(g,new THREE.TorusGeometry(.1,.032,8,18),B.rubber,0,.132,zz,0,Math.PI/2,0);A(g,new THREE.CylinderGeometry(.07,.07,.04,14),B.steel,0,.132,zz,0,0,Math.PI/2)}
  A(g,RK.rbox(.09,.016,.2,.006,1),B.black,0,.275,-.48,.25);RK.rod(g,[.05,.17,0],[.13,.02,.04],.009,B.steel,6)}
const tyres=(g,x,y,z,n)=>{for(let i=0;i<n;i++)A(g,new THREE.TorusGeometry(.2,.08,8,18),B.rubber,x+(i%2)*.03,y+.08+i*.16,z,Math.PI/2)};
function sign(w,h,draw,o){const t=clampTex(ctex(1024,Math.round(1024*h/w),draw));return M.std(0xffffff,.5,0,Object.assign({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.55},o))}
const bolt=(g,x,y,s)=>{g.beginPath();g.moveTo(x+s*.12,y-s*.5);g.lineTo(x-s*.3,y+s*.08);g.lineTo(x-s*.03,y+s*.08);g.lineTo(x-s*.12,y+s*.5);g.lineTo(x+s*.3,y-s*.1);g.lineTo(x+s*.03,y-s*.1);g.closePath();g.fill()};
const fit=(g,txt,max,size,font)=>{let s=size;do{g.font='700 '+s+'px '+font;s-=2}while(g.measureText(txt).width>max&&s>10)};
const FONT='Barlow, Arial, sans-serif';

/* ---------- garage : showroom vitré, atelier ouvert, seconde porte, parvis à bornes de recharge ---------- */
let garTpl=null;
function garageBody(){
  if(garTpl)return garTpl;const g=new THREE.Group(),H=5.6,D=14,W=13;
  A(g,box(26,.05,D,2),B.floor,0,.0,-D/2,0,0,0,{noShadow:true,recv:true});
  A(g,box(26,H,.3,2),B.clad,0,H/2,-D+.15,0,0,0,{recv:true});for(const s of[-1,1])A(g,box(.3,H,D,2),B.clad,s*(W-.15),H/2,-D/2,0,0,0,{recv:true});
  A(g,box(26.3,.3,D+.3,2),B.dark,0,H+.15,-D/2,0,0,0,{recv:true});A(g,box(25.4,.04,D-.4,2),B.ceil,0,H-.35,-D/2,0,0,0,{noShadow:true});
  /* acrotère et bandeau d'enseigne */
  for(const s of[-1,1])A(g,box(.25,.9,D+.3,2),B.clad,s*W,H+.5,-D/2);A(g,box(26.3,.9,.25,2),B.clad,0,H+.5,-D);
  A(g,RK.rbox(26.7,2.0,.7,.08,2),B.dark,0,5.25,.05);A(g,RK.rbox(26.8,.12,.8,.04,1),B.green,0,6.3,.05);A(g,RK.rbox(26.3,.07,.1,.02,1),B.ledG,0,4.27,.32,0,0,0,{noShadow:true});
  /* poteaux de façade */
  for(const[x,w]of[[-12.75,.5],[-1.75,.6],[5.5,.6],[12.75,.5]])A(g,RK.rbox(w,4.4,.55,.05,1),B.white,x,2.2,-.1);
  /* showroom : vitrage, montants, porte coulissante */
  A(g,box(10.4,.32,.3,1),B.dark,-7.3,.16,-.15);
  A(g,new THREE.PlaneGeometry(10.4,3.95),B.glass,-7.3,2.3,-.12,0,0,0,{noShadow:true});
  for(let i=0;i<=4;i++)A(g,RK.rbox(.09,3.95,.14,.02,1),B.frame,-12.45+i*2.6,2.3,-.12);A(g,RK.rbox(10.4,.09,.14,.02,1),B.frame,-7.3,3.1,-.12);
  for(const s of[-1,1])A(g,RK.rbox(.04,.7,.06,.015,1),B.steel,-7.25+s*.14,1.3,.0);
  A(g,box(.2,H-.4,D-.6,2),B.inner,-1.9,H/2-.2,-D/2);
  A(g,box(10.6,H-.4,.2,H-.4),B.inner,-7.3,H/2-.2,-7.4,0,0,0,{recv:true});
  /* intérieur du showroom : podiums, comptoir, casques */
  const cols=[B.orange,B.green,B.white];
  for(let i=0;i<3;i++){const x=-11.1+i*2.75;A(g,new THREE.CylinderGeometry(.95,1.02,.28,28),B.white,x,.16,-2.3);A(g,new THREE.TorusGeometry(.97,.025,6,32),B.ledG,x,.3,-2.3,Math.PI/2,0,0,{noShadow:true});miniScooter(g,x,.3,-2.3,.75+i*.25,cols[i]);
    A(g,new THREE.CylinderGeometry(.09,.13,.22,12),B.black,x,4.85,-1.9,.35);}
  A(g,RK.rbox(2.6,1.05,.7,.06,2),B.dark,-4.2,.53,-5.6);A(g,RK.rbox(2.75,.06,.85,.02,1),B.wood,-4.2,1.08,-5.6);A(g,RK.rbox(.5,.34,.04,.015,1),B.black,-4.5,1.32,-5.6,0,.3);
  for(let y=0;y<3;y++){A(g,RK.rbox(4.6,.05,.4,.015,1),B.wood,-9.9,1.2+y*.95,-7.1);for(let i=0;i<5;i++)A(g,new THREE.SphereGeometry(.16,14,10),[B.black,B.white,B.orange,B.green,B.red][(i+y*2)%5],-11.7+i*.9,1.4+y*.95,-7.08).scale.set(.9,1,1.12)}
  for(const z of[-1.6,-4.4])A(g,RK.rbox(9,.07,.16,.03,1),B.led,-7.3,H-.45,z,0,0,0,{noShadow:true});
  /* atelier : établi, panneau d'outils, pont élévateur, servante, rayonnage */
  A(g,box(14.5,H-.4,.2,H-.4),B.inner,5.5,H/2-.2,-9.4,0,0,0,{recv:true});A(g,new THREE.PlaneGeometry(5,2.1),B.tools,1.9,2.5,-9.27,0,0,0,{noShadow:true});
  A(g,RK.rbox(5,.1,.85,.02,1),B.wood,1.9,.95,-8.8);for(const x of[-.4,1.9,4.2])A(g,RK.rbox(.09,.92,.75,.02,1),B.frame,x,.46,-8.8);A(g,RK.rbox(1.3,.5,.7,.03,1),B.red,3.1,.62,-8.8);for(let i=0;i<3;i++)A(g,RK.rbox(1.1,.02,.02,.008,1),B.steel,3.1,.48+i*.14,-8.44);
  A(g,RK.rbox(.22,.18,.28,.03,1),B.steel,.2,1.09,-8.6);A(g,RK.rbox(.5,.3,.36,.03,1),B.orange,1.2,1.15,-8.8);
  A(g,RK.rbox(1.3,.08,2.1,.03,1),B.yellow,1.9,.78,-4.6);A(g,RK.rbox(1.5,.1,2.2,.03,1),B.dark,1.9,.07,-4.6);
  for(const s of[-1,1]){RK.rod(g,[1.9+s*.5,.1,-5.5],[1.9+s*.5,.76,-3.8],.04,B.steel,8);RK.rod(g,[1.9+s*.42,.1,-3.8],[1.9+s*.42,.76,-5.5],.04,B.steel,8)}miniScooter(g,1.9,.8,-4.6,.35,B.orange);
  A(g,RK.rbox(.75,.95,.5,.04,2),B.red,4.3,.6,-5.4);for(let i=0;i<5;i++)A(g,RK.rbox(.6,.02,.02,.008,1),B.steel,4.3,.3+i*.16,-5.14);
  for(let y=0;y<3;y++){A(g,RK.rbox(.6,.05,3.4,.015,1),B.steel,-1.4,.6+y*1.0,-6.6);for(let i=0;i<3;i++)A(g,RK.rbox(.42,.42,.6,.02,1),(i+y)%3?B.card:B.white,-1.4,.84+y*1.0,-7.7+i*1.05)}
  tyres(g,4.7,.03,-7.4,5);tyres(g,4.2,.03,-7.8,3);
  for(const z of[-2.2,-5.6])A(g,RK.rbox(4.6,.07,.16,.03,1),B.led,1.9,H-.45,z,0,0,0,{noShadow:true});
  /* porte 1 levée (tambour), porte 2 fermée avec bande vitrée */
  A(g,box(6.6,.55,.1,2),B.door,1.88,4.05,-.2);A(g,RK.rbox(6.6,.1,.14,.03,1),B.rubber,1.88,3.76,-.2);
  A(g,box(6.6,4.2,.12,2),B.door,9.12,2.15,-.25);for(let i=0;i<4;i++){A(g,RK.rbox(1.25,.5,.05,.04,1),B.frame,6.85+i*1.52,2.5,-.19);A(g,RK.rbox(1.1,.36,.05,.03,1),B.black,6.85+i*1.52,2.5,-.175)}A(g,RK.rbox(.5,.07,.08,.02,1),B.black,9.12,.7,-.15);
  for(const x of[-1.35,5.1,5.9,12.35])A(g,new THREE.CylinderGeometry(.11,.11,1,14),B.yellow,x,.5,.55);
  /* toiture : climatisation, lanterneaux */
  for(const x of[-9,-5.5]){A(g,RK.rbox(1.7,.95,1.1,.05,1),B.white,x,H+.8,-9);A(g,new THREE.CylinderGeometry(.38,.38,.06,20),B.black,x,H+1.29,-9)}
  for(const x of[1.5,5.5,9.5])A(g,RK.rbox(1.6,.4,3,.12,2),B.white,x,H+.45,-6);
  /* appliques */
  for(const x of[-1.75,5.5]){A(g,RK.rbox(.16,.34,.16,.04,1),B.black,x,3.3,.24);A(g,RK.rbox(.1,.05,.1,.02,1),B.led,x,3.12,.24,0,0,0,{noShadow:true})}
  /* parvis : bornes de recharge, trottinettes en charge, bacs plantés */
  for(let i=0;i<4;i++){const x=-11.8+i*2.2;A(g,RK.rbox(.42,1.55,.26,.07,2),B.white,x,.78,1.15);A(g,RK.rbox(.3,.42,.03,.02,1),B.black,x,1.2,1.285);A(g,RK.rbox(.3,.05,.03,.015,1),B.ledG,x,.92,1.285,0,0,0,{noShadow:true});A(g,RK.rbox(.44,.08,.28,.03,1),B.green,x,1.56,1.15);
    if(i!==2){RK.rod(g,[x+.1,.75,1.28],[x+.2,.45,1.7],.014,B.black,6);miniScooter(g,x+.25,0,2.3,Math.PI+.15,[B.white,B.orange,0,B.green][i])}}
  tyres(g,12.4,.0,1.5,4);
  garTpl=bake(g);garTpl.traverse(o=>{if(o.isMesh)o.receiveShadow=true});return garTpl;
}
function garage(name){
  const g=new THREE.Group();g.add(garageBody().clone());
  const e=new THREE.Group();g.add(e);
  A(e,new THREE.PlaneGeometry(15,1.5),sign(15,1.5,(c,w,h)=>{c.fillStyle='#22262b';c.fillRect(0,0,w,h);c.fillStyle='#46e0a4';c.beginPath();c.arc(h*.55,h/2,h*.4,0,TAU);c.fill();c.fillStyle='#22262b';bolt(c,h*.55,h/2,h*.62);c.fillStyle='#fff';c.textBaseline='middle';fit(c,name.toUpperCase(),w-h*1.4,h*.7,FONT);c.fillText(name.toUpperCase(),h*1.15,h*.54)}),0,5.25,.42,0,0,0,{noShadow:true});
  /* totem au bord du trottoir */
  A(e,RK.rbox(1.7,6.4,.42,.1,2),B.dark,-14.4,3.2,7.6);A(e,RK.rbox(1.8,.12,.5,.04,1),B.green,-14.4,6.42,7.6);A(e,RK.rbox(2.1,.3,.9,.06,1),B.steel,-14.4,.15,7.6);
  const tm=sign(1.5,5.6,(c,w,h)=>{c.fillStyle='#22262b';c.fillRect(0,0,w,h);c.fillStyle='#46e0a4';c.fillRect(0,0,w,w*.98);c.fillStyle='#22262b';bolt(c,w/2,w*.49,w*.75);c.fillStyle='#fff';c.textAlign='center';
    c.font='700 215px '+FONT;c.fillText('GARAGE',w/2,w*1.3);c.font='600 130px '+FONT;c.fillStyle='#aeb7be';['Boutique','Atelier','Recharge'].forEach((t,i)=>c.fillText(t,w/2,w*1.75+i*w*.32))});
  for(const s of[0,Math.PI])A(e,new THREE.PlaneGeometry(1.5,5.6),tm,-14.4,3.35,7.6+(s?-.22:.22),0,s,0,{noShadow:true});
  /* marquage du parvis */
  const mk=clampTex(ctex(1024,512,(c,w,h)=>{c.clearRect(0,0,w,h);const X=x=>(x+13)/26*w,Y=z=>z/10*h;c.strokeStyle='#e8ebe9';c.lineWidth=5;for(let i=0;i<5;i++){c.beginPath();c.moveTo(X(-12.9+i*2.2),Y(1));c.lineTo(X(-12.9+i*2.2),Y(3.6));c.stroke()}
    c.fillStyle='rgba(47,174,128,.85)';c.fillRect(X(-1.3),Y(.4),X(5.1)-X(-1.3),Y(9.6)-Y(.4));c.fillStyle='#f2f5f3';for(const z of[2.2,5.4]){c.beginPath();c.moveTo(X(1.9),Y(z));c.lineTo(X(3.3),Y(z+1.4));c.lineTo(X(2.3),Y(z+1.4));c.lineTo(X(2.3),Y(z+2.6));c.lineTo(X(1.5),Y(z+2.6));c.lineTo(X(1.5),Y(z+1.4));c.lineTo(X(.5),Y(z+1.4));c.closePath();c.fill()}
    c.strokeStyle='#e9b824';c.lineWidth=6;c.setLineDash([22,14]);c.strokeRect(X(5.9),Y(.4),X(12.3)-X(5.9),Y(5)-Y(.4))}));
  A(e,new THREE.PlaneGeometry(26,10).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:mk,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),0,.015,5,0,0,0,{noShadow:true,recv:true});
  g.add(trees([['bush',-13.6,3.2,.9],['bush',-13.6,1.6,.8],['bush',13.7,3.4,.9],['bush',13.7,5.2,1]]));
  /* atelier ouvert : on peut entrer de 2,5 m, le reste est plein */
  g.userData.boxes=[[-7.3,-7,11.6,14],[1.9,-8.3,7.4,11.4],[9.3,-7,7.6,14],[-8.5,1.1,7.2,.5],[-14.4,7.6,1.9,.7]];
  return g;
}

/* ---------- commissariat : habillage posé devant un bâtiment du kit (34 x 14 m) ---------- */
function station(h){
  const g=new THREE.Group(),blue=M.std(0x173a86,.35,.25),glassB=M.std(0x2d5fae,.08,.5),stone=M.std(0xc9c7c1,.85,0),fr=[0x1c3f94,0xf1f1ef,0xc4222c].map(c=>M.std(c,.7,0,{side:THREE.DoubleSide}));
  /* tour d'entrée vitrée bleue */
  A(g,box(8.4,h+1.6,2.6,2),stone,0,(h+1.6)/2,-.1);A(g,RK.rbox(6.6,h-3.6,.12,.03,1),glassB,0,4.3+(h-3.6)/2,1.24);
  for(let i=0;i<=4;i++)A(g,RK.rbox(.1,h-3.6,.18,.02,1),B.white,-3.3+i*1.65,4.3+(h-3.6)/2,1.28);for(let y=4.3;y<h+.8;y+=1.75)A(g,RK.rbox(6.6,.1,.18,.02,1),B.white,0,y,1.28);
  /* marches, portes, auvent */
  for(let i=0;i<3;i++)A(g,RK.rbox(8.4-i*.5,.15,2.5-i*.5,.03,1),stone,0,.075+i*.15,2.2-i*.25);
  A(g,box(5,3,.1,1),B.black,0,1.95,1.22);for(const s of[-1,1]){A(g,RK.rbox(1.15,2.6,.06,.03,1),glassB,s*.62,1.78,1.3);A(g,RK.rbox(.04,.9,.08,.015,1),B.steel,s*.14,1.7,1.38);A(g,RK.rbox(.09,2.7,.1,.02,1),B.white,s*1.24,1.8,1.3);A(g,RK.rbox(1.05,2.6,.06,.03,1),glassB,s*1.85,1.78,1.3)}
  A(g,RK.rbox(8.8,.32,3.1,.08,2),blue,0,3.75,2.4);A(g,RK.rbox(7.6,.05,.12,.02,1),B.led,0,3.57,3.2,0,0,0,{noShadow:true});for(const s of[-1,1])A(g,new THREE.CylinderGeometry(.1,.1,3.3,14),B.white,s*3.9,1.95,3.4);
  /* enseignes */
  A(g,new THREE.PlaneGeometry(8.4,1.05),sign(8.4,1.05,(c,w,H)=>{c.fillStyle='#173a86';c.fillRect(0,0,w,H);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,'COMMISSARIAT DE POLICE',w*.94,H*.72,FONT);c.fillText('COMMISSARIAT DE POLICE',w/2,H*.54)}),0,h+1,1.22,0,0,0,{noShadow:true});
  A(g,RK.rbox(26,.5,.16,.03,1),blue,0,3.72,.12);A(g,RK.rbox(26,.09,.18,.02,1),fr[2],0,3.4,.12);
  A(g,RK.rbox(.12,.12,1.0,.03,1),B.frame,5.4,3.05,.6);A(g,RK.rbox(.42,.62,.95,.06,1),B.white,5.4,2.7,1.3);
  const pol=sign(.95,.55,(c,w,H)=>{c.fillStyle='#1f4db0';c.fillRect(0,0,w,H);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,'POLICE',w*.86,H*.7,FONT);c.fillText('POLICE',w/2,H*.54)},{emissiveIntensity:1});for(const s of[-1,1])A(g,new THREE.PlaneGeometry(.9,.52),pol,5.4+s*.225,2.7,1.3,0,s*Math.PI/2,0,{noShadow:true});
  /* drapeaux */
  for(const x of[-6.4,-9.3]){RK.rod(g,[x,0,3.4],[x,8,3.4],.05,B.white,10);A(g,new THREE.SphereGeometry(.09,12,8),B.yellow,x,8.03,3.4);
    if(x===-6.4)for(let i=0;i<3;i++)A(g,new THREE.PlaneGeometry(.62,1.25),fr[i],x-.36-i*.62,7.2,3.4+Math.sin(i*1.3)*.08,0,.12*(i-1));else A(g,new THREE.PlaneGeometry(1.86,1.25),fr[0],x-.98,7.2,3.4)}
  /* mât radio, bornes, bancs, haies */
  RK.rod(g,[8,h+.5,-8],[8,h+8,-8],.07,B.steel,8);for(let i=0;i<4;i++)RK.rod(g,[7.4,h+3.5+i*1.1,-8],[8.6,h+3.5+i*1.1,-8],.025,B.steel,6);A(g,new THREE.SphereGeometry(.12,10,8),B.red,8,h+8.05,-8);
  for(let i=0;i<8;i++)if(i<2||i>5||i===3||i===4)A(g,new THREE.CylinderGeometry(.11,.13,.95,14),B.dark,-7+i*2,.47,8.8);
  const m=bake(g);m.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
  const park=clampTex(ctex(1024,512,(c,w,H)=>{c.clearRect(0,0,w,H);c.strokeStyle='#e8ebe9';c.lineWidth=7;for(let i=0;i<5;i++){c.beginPath();c.moveTo(6+i*(w-12)/4,0);c.lineTo(6+i*(w-12)/4,H);c.stroke()}c.fillStyle='rgba(31,77,176,.9)';c.textAlign='center';c.font='700 78px '+FONT;for(let i=0;i<4;i++)c.fillText('POLICE',6+(i+.5)*(w-12)/4,H*.93)}));
  const pm=new THREE.MeshLambertMaterial({map:park,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  A(m,new THREE.PlaneGeometry(12,6).rotateX(-Math.PI/2),pm,11.4,.015,5,0,0,0,{noShadow:true,recv:true});
  m.add(trees([-15,-13.4,-11.8,-10.2].flatMap(x=>[['bush',x,1.3,1]]).concat([['tall',-15.5,7,.9],['tall',-11.5,7,.85]])));
  m.userData.boxes=[[0,-7,34,14],[0,.6,8.4,1.4],[-3.9,3.4,.3,.3],[3.9,3.4,.3,.3],[-6.4,3.4,.3,.3],[-9.3,3.4,.3,.3],[-15.5,7,.5,.5],[-11.5,7,.5,.5],...[7.05,9.95,12.85,15.75].slice(0,3).map(x=>[x,4.6,2,4.6])];
  m.userData.cars=[7.05,9.95,12.85];
  return m;
}

/* ---------- enseignes de commerces (un seul matériau pour toute la ville) ---------- */
const SHOPS=[['BOULANGERIE','#8a4b1f'],['PHARMACIE','#1c7a45'],['CAFÉ DU CENTRE','#4a2c22'],['LIBRAIRIE','#1f3f66'],['ÉPICERIE FINE','#3e5d2a'],['FLEURISTE','#8c3560'],['PIZZERIA','#a8261f'],['COIFFEUR','#2b2f35']];
const shopMat=()=>{const t=ctex(1024,1024,(g,w,h)=>SHOPS.forEach(([n,c],i)=>{const H=h/8,y=i*H;g.fillStyle=c;g.fillRect(0,y,w,H);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;g.strokeRect(9,y+9,w-18,H-18);g.fillStyle='#fdf8ec';g.textAlign='center';g.textBaseline='middle';fit(g,n,w*.85,H*.66,FONT);g.fillText(n,w/2,y+H*.54)}));return new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18})};
const shopSign=(i,w,h)=>{const g=new THREE.PlaneGeometry(w,h).toNonIndexed(),u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setY(k,1-(i%8+1-u.getY(k))/8);return g};

/* ---------- police : carrosserie réelle repeinte en blanc, livrée projetée sur la tôle ---------- */
function repaint(img){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data;
  const W=c.width,hit=new Uint8Array(p.length/4);for(let i=0;i<p.length;i+=4){const mx=Math.max(p[i],p[i+1],p[i+2]),mn=Math.min(p[i],p[i+1],p[i+2]);if(mx>30&&(mx-mn)/mx>.28)hit[i/4]=1}
  for(let q=0;q<hit.length;q++){const i=q*4,mx=Math.max(p[i],p[i+1],p[i+2]),near=()=>hit[q-2]+hit[q+2]+hit[q-2*W]+hit[q+2*W]>=2;if(hit[q]||near()){const v=Math.min(246,150+mx*.62);p[i]=v;p[i+1]=v+1;p[i+2]=v+3}}
  g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
/* livrée : bande bleue, liseré rouge, damier jaune à l'arrière ; rev = côté gauche (avant à gauche de l'image) */
const livery=(rev)=>clampTex(ctex(1024,256,(g,w,h)=>{g.clearRect(0,0,w,h);if(rev){g.translate(w,0);g.scale(-1,1)}
  g.beginPath();g.moveTo(14,h*.5);g.lineTo(w*.62,h*.3);g.lineTo(w-16,h*.44);g.lineTo(w-16,h*.62);g.lineTo(w*.62,h*.86);g.lineTo(14,h*.86);g.closePath();g.fillStyle='#17348a';g.fill();
  g.beginPath();g.moveTo(14,h*.42);g.lineTo(w*.62,h*.22);g.lineTo(w-16,h*.37);g.lineTo(w-16,h*.41);g.lineTo(w*.62,h*.27);g.lineTo(14,h*.47);g.closePath();g.fillStyle='#d0202b';g.fill();
  for(let i=0;i<6;i++){g.fillStyle=i%2?'#d9e021':'#17348a';g.beginPath();g.moveTo(14+i*22,h*.5);g.lineTo(36+i*22,h*.5);g.lineTo(26+i*22,h*.86);g.lineTo(4+i*22+10,h*.86);g.fill()}
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 112px '+FONT;g.fillText('POLICE',w*(rev?.56:.44),h*.6)}));
const plateTex=(txt,bg,fg)=>clampTex(ctex(512,128,(g,w,h)=>{g.clearRect(0,0,w,h);if(bg){g.fillStyle=bg;g.fillRect(6,6,w-12,h-12)}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='900 104px '+FONT;g.fillText(txt,w/2,h*.55)}));
/* copie les faces tournées vers l'axe demandé, posées 5 mm au-dessus, avec UV planes ; hors cadre = transparent (texture bornée) */
function project(root,meshes,keep,uvOf,tex){
  const p=[],n=[],u=[],a=[V(0,0,0),V(0,0,0),V(0,0,0)],na=[V(0,0,0),V(0,0,0),V(0,0,0)],f=V(0,0,0),e=V(0,0,0),nm=new THREE.Matrix3();root.updateMatrixWorld(true);
  for(const m of meshes){const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,I=g.index,c=I?I.count:P.count;nm.getNormalMatrix(m.matrixWorld);
    for(let i=0;i<c;i+=3){for(let k=0;k<3;k++){const j=I?I.getX(i+k):i+k;a[k].fromBufferAttribute(P,j).applyMatrix4(m.matrixWorld);na[k].fromBufferAttribute(N,j).applyMatrix3(nm).normalize()}
      f.subVectors(a[1],a[0]).cross(e.subVectors(a[2],a[0])).normalize();if(!keep(f,a))continue;const uv=a.map(uvOf);if([0,1].some(q=>uv.every(t=>t[q]<=0)||uv.every(t=>t[q]>=1)))continue;
      for(let k=0;k<3;k++){a[k].addScaledVector(na[k],.005);p.push(a[k].x,a[k].y,a[k].z);n.push(na[k].x,na[k].y,na[k].z);u.push(uv[k][0],uv[k][1])}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
  return A(root,g,new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.35,metalness:.05,envMap:RK.ENV,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),0,0,0,0,0,0,{noShadow:true});
}
const POLICE={cop:{file:'car-wagon',R:.33,bar:-.15,y:[.3,.93],z:[-1.95,1.75],hood:[1.15,1.75],rear:[.62,.8],W:1.12},van:{file:'veh-postvan',R:.41,bar:.75,y:[.45,1.25],z:[-2.45,1.9],hood:[1.95,2.35],rear:[.6,.82],W:1.35}};
let polMat={};
function policeBody(kind,src){
  const C=POLICE[kind],s=src.clone(true),box3=new THREE.Box3().setFromObject(s),c=box3.getCenter(V(0,0,0)),g=new THREE.Group();s.position.set(-c.x,-box3.min.y,-c.z);g.add(s);g.updateMatrixWorld(true);
  const body=[],drop=[];g.traverse(o=>{if(!o.isMesh)return;if(/decal/i.test(o.name)){drop.push(o);return}if(/wheel|glass|optics/i.test(o.name))return;body.push(o);
    const k=o.material.uuid;o.material=polMat[k]||(polMat[k]=Object.assign(o.material.clone(),{map:repaint(o.material.map.image),envMap:RK.ENV,roughness:.38,metalness:.1}));o.material.map.flipY=false;o.material.map.wrapS=o.material.map.wrapT=THREE.RepeatWrapping});
  drop.forEach(o=>o.parent.remove(o));
  const[z0,z1]=C.z,[y0,y1]=C.y,L=z1-z0,vy=p=>(p.y-y0)/(y1-y0);
  /* pas de livrée sur les roues : centres retrouvés aux points d'appui au sol */
  const v=V(0,0,0),wz=[[],[]];for(const o of body.concat(s.getObjectsByProperty('isMesh',true)))for(let i=0,P=o.geometry.attributes.position;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(v.y<.03)wz[v.z>0?0:1].push(v.z)}
  const wc=wz.map(l=>l.length?(Math.min(...l)+Math.max(...l))/2:99),noW=a=>!wc.some(z=>{const Z=(a[0].z+a[1].z+a[2].z)/3-z,Y=(a[0].y+a[1].y+a[2].y)/3-.36;return Z*Z+Y*Y<C.R*C.R});
  project(g,body,(n,a)=>n.x>.35&&noW(a),p=>[(z1-p.z)/L,vy(p)],livery(true));project(g,body,(n,a)=>n.x<-.35&&noW(a),p=>[(p.z-z0)/L,vy(p)],livery(false));
  const[h0,h1]=C.hood;project(g,body,(n,a)=>n.y>.5&&a[0].z>h0-.6,p=>[(p.x+.5)/1,(h1-p.z)/(h1-h0)],plateTex('POLICE',null,'#17348a'));
  project(g,body,n=>n.z<-.4,p=>[(.32-p.x)/.64,(p.y-C.rear[0])/(C.rear[1]-C.rear[0])],plateTex('POLICE',null,'#17348a'));
  /* hauteur réelle du toit sous la rampe */
  const ray=new THREE.Raycaster(V(0,6,C.bar),V(0,-1,0));const hit=ray.intersectObjects(body,false)[0],y=hit?hit.point.y:box3.max.y-box3.min.y;
  A(g,RK.rbox(C.W+.12,.05,.3,.02,2),B.black,0,y+.045,C.bar);for(const s2 of[-1,1])A(g,RK.rbox(.07,.05,.22,.02,1),B.black,s2*C.W*.42,y+.02,C.bar);
  A(g,RK.rbox(C.W+.08,.075,.25,.035,2),M.lens({opacity:.35}),0,y+.105,C.bar,0,0,0,{noShadow:true});A(g,RK.rbox(.24,.07,.2,.02,1),B.white,0,y+.1,C.bar);
  RK.rod(g,[.3,y,C.bar-.9],[.32,y+.5,C.bar-1.05],.008,B.black,6);
  const m=RK.merge(g);m.userData.bar=[y+.1,C.bar,C.W];return m;
}
/* halo des gyrophares */
const haloTex=ctex(64,64,(g)=>{const c=g.createRadialGradient(32,32,0,32,32,32);c.addColorStop(0,'rgba(255,255,255,1)');c.addColorStop(.25,'rgba(255,255,255,.45)');c.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=c;g.fillRect(0,0,64,64)});
const halo=()=>new THREE.SpriteMaterial({map:haloTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});

/* ---------- policier : membres articulés, gilet pare-balles, ceinturon, casquette ---------- */
let offTpl=null;
function officer(skin){
  if(!offTpl){
    const O={uni:M.std(0x1c2b4d,.85,0),pant:M.std(0x151d33,.9,0),vest:M.std(0x0f1523,.75,0),boot:M.plastic(0x0d0e10),hair:M.std(0x2a1d14,.9,0),eye:M.plastic(0x111111),badge:M.std(0xd9b44a,.3,.8),
      lab:M.std(0xffffff,.7,0,{map:plateTex('POLICE','#0f1523','#ffffff')}),cap:M.std(0x121b33,.7,0),band:M.std(0xe4e8ea,.4,0)};
    const up=(secs,o)=>RK.loft(secs,Object.assign({sides:22,sub:3},o)).rotateX(-Math.PI/2),part=f=>{const g=new THREE.Group();f(g);return bake(g)};
    const limb=(g,L,a,b,mat,bulge)=>A(g,RK.limbGeo(L,a,b,1+bulge).rotateX(Math.PI),mat);
    offTpl={
      thigh:part(g=>{limb(g,.45,.088,.066,O.pant,.12);}),
      shin:part(g=>{limb(g,.32,.066,.052,O.pant,.14);A(g,new THREE.CylinderGeometry(.056,.062,.17,14),O.boot,0,-.33,0);A(g,RK.rbox(.105,.1,.28,.045,2),O.boot,0,-.42,.055);A(g,RK.rbox(.107,.026,.284,.012,1),B.rubber,0,-.46,.055)}),
      holster:part(g=>{A(g,RK.rbox(.05,.2,.11,.02,1),O.boot,-.1,-.14,.01);A(g,RK.rbox(.035,.07,.05,.015,1),B.black,-.1,-.02,-.02);A(g,new THREE.TorusGeometry(.086,.01,6,18),O.boot,0,-.2,0,Math.PI/2)}),
      upper:part(g=>{A(g,new THREE.SphereGeometry(.069,16,12),O.uni,0,0,0);limb(g,.24,.068,.06,O.uni,.1);limb(g,.3,.048,.042,skin,.06);A(g,RK.rbox(.012,.06,.05,.005,1),O.badge,.066,-.08,0)}),
      fore:part(g=>{limb(g,.25,.044,.034,skin,.14);A(g,RK.rbox(.062,.1,.075,.028,2),O.boot,0,-.29,.005);A(g,RK.rbox(.055,.06,.05,.02,1),O.boot,0,-.35,.02)}),
      torso:part(g=>{
        A(g,up([{z:.88,w:.15,t:.105,n:2.6},{z:.97,w:.165,t:.112,n:2.6},{z:1.08,w:.152,t:.104,n:2.5},{z:1.28,w:.185,t:.118,n:2.6},{z:1.42,w:.19,t:.102,n:2.5},{z:1.48,w:.12,t:.075,n:2.2},{z:1.52,w:.062,t:.058,n:2}]),O.uni);
        A(g,up([{z:1.04,w:.172,t:.128,n:3},{z:1.12,w:.182,t:.138,n:3},{z:1.3,w:.196,t:.146,n:3},{z:1.42,w:.165,t:.13,n:2.8},{z:1.455,w:.12,t:.1,n:2.6}]),O.vest);
        A(g,new THREE.PlaneGeometry(.25,.066),O.lab,0,1.34,.154,-.05);A(g,new THREE.PlaneGeometry(.29,.08),O.lab,0,1.34,-.154,.05,Math.PI,0);
        for(const[x,m]of[[-.1,O.boot],[0,O.boot],[.1,O.boot]]){A(g,RK.rbox(.075,.1,.045,.015,1),m,x,1.15,.15);A(g,RK.rbox(.077,.03,.05,.01,1),O.vest,x,1.19,.152)}
        A(g,RK.rbox(.05,.11,.035,.012,1),B.black,.125,1.36,.135,-.1);RK.rod(g,[.125,1.41,.135],[.13,1.5,.12],.005,B.black,5);A(g,RK.rbox(.045,.05,.012,.006,1),O.badge,-.12,1.4,.132,-.1);
        A(g,up([{z:.945,w:.176,t:.124,n:2.8},{z:.995,w:.176,t:.124,n:2.8}],{sub:1}),O.boot);A(g,RK.rbox(.06,.05,.02,.008,1),B.steel,0,.97,.125);
        for(const[x,z]of[[.17,.05],[.12,-.11],[-.05,-.125],[-.13,-.1]])A(g,RK.rbox(.06,.085,.05,.015,1),O.boot,x,.955,z);RK.rod(g,[.19,.98,-.04],[.2,.72,-.06],.014,B.black,8);
        A(g,new THREE.CylinderGeometry(.05,.056,.1,14),skin,0,1.55,-.005);
        A(g,up([{z:1.565,w:.032,t:.03,b:.062,y:.0,n:2},{z:1.6,w:.062,t:.068,b:.088,n:2.2},{z:1.67,w:.078,t:.092,b:.094,n:2.2},{z:1.75,w:.08,t:.1,b:.092,n:2.1},{z:1.81,w:.06,t:.075,b:.065,n:2},{z:1.83,w:.02,t:.02,b:.02,n:2}]),skin);
        A(g,RK.rbox(.02,.045,.026,.009,1),skin,0,1.675,.1);A(g,RK.rbox(.042,.008,.01,.003,1),O.hair,0,1.632,.09);
        for(const s of[-1,1]){A(g,new THREE.SphereGeometry(.0085,8,6),O.eye,s*.031,1.703,.088);A(g,RK.rbox(.03,.007,.01,.003,1),O.hair,s*.032,1.722,.091,0,0,s*-.08);A(g,new THREE.SphereGeometry(.02,10,8),skin,s*.08,1.685,-.005).scale.set(.45,1.2,.8)}
        A(g,up([{z:1.63,w:.07,t:.088,b:.0,y:.012,n:2.2},{z:1.7,w:.083,t:.1,b:.0,y:.004,n:2.2},{z:1.76,w:.084,t:.104,b:.02,n:2.1}]),O.hair);
        A(g,up([{z:1.735,w:.089,t:.108,b:.099,n:2.1},{z:1.775,w:.09,t:.108,b:.1,n:2.1},{z:1.825,w:.078,t:.09,b:.08,n:2.2},{z:1.85,w:.03,t:.035,b:.03,n:2}]),O.cap);
        A(g,RK.rbox(.15,.012,.1,.006,1),O.cap,0,1.742,.135,.18);A(g,new THREE.PlaneGeometry(.085,.024),O.lab,0,1.785,.103,-.08);
      })
    };
  }
  const T=offTpl,g=new THREE.Group(),legs=[],arms=[],knees=[],elbows=[];g.add(T.torso.clone());
  for(const s of[-1,1]){
    const hip=new THREE.Group();hip.position.set(s*.088,.93,0);g.add(hip);hip.add(T.thigh.clone());if(s<0)hip.add(T.holster.clone());legs.push(hip);
    const kn=new THREE.Group();kn.position.y=-.45;hip.add(kn);kn.add(T.shin.clone());knees.push(kn);
    const sh=new THREE.Group();sh.position.set(s*.212,1.405,0);sh.rotation.z=s*.09;g.add(sh);const u=T.upper.clone();u.scale.x=s;sh.add(u);arms.push(sh);
    const el=new THREE.Group();el.position.y=-.29;el.rotation.x=-.25;sh.add(el);el.add(T.fore.clone());elbows.push(el);
  }
  return{g,legs,arms,knees,elbows};
}
return{sky,tile,quad,groundGroup,groundMat,trees,garage,station,shopMat,shopSign,SHOPS,policeBody,POLICE,halo,officer};
};
