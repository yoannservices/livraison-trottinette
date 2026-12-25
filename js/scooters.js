/* Trottinettes de « Livraison à trottinette », modélisées en code : 10 modèles, 5 améliorations de 3 niveaux chacune.
   window.createScooterModels(THREE, RK) -> { DESIGNS, UPGRADES, build(id, color, up) }
   Repère : avant = +Z, sol y = 0, mètres. Toutes les attaches sont calculées depuis R (roue), top (plateau), zf/zr (essieux) :
   changer une cote ne décolle aucune pièce. */
(function(){'use strict';
window.createScooterModels=function(THREE,RK){
const TAU=Math.PI*2,PI=Math.PI,M=RK.M,A=RK.add,V=(x,y,z)=>new THREE.Vector3(x,y,z),LR=[-1,1],Y=V(0,1,0);
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;

/* ================= outils de géométrie ================= */
/* normales lissées sous l'angle `deg` : les arrondis paraissent ronds, les arêtes franches restent nettes */
function crease(g,deg){
  if(g.index)g=g.toNonIndexed();const P=g.attributes.position,n=P.count,fn=[],map=new Map(),cos=Math.cos((deg||38)*PI/180),a=V(),b=V(),c=V(),keys=new Array(n);
  for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);b.sub(a);c.sub(a);const f=b.clone().cross(c);fn.push(f,f.clone().normalize());
    for(let k=0;k<3;k++){const j=i+k,q=Math.round(P.getX(j)*2e4)+'_'+Math.round(P.getY(j)*2e4)+'_'+Math.round(P.getZ(j)*2e4);keys[j]=q;const l=map.get(q);l?l.push(i/3):map.set(q,[i/3])}}
  const N=new Float32Array(n*3),s=V();
  for(let j=0;j<n;j++){const f=(j/3|0),u=fn[f*2+1];s.set(0,0,0);for(const o of map.get(keys[j]))if(fn[o*2+1].dot(u)>cos)s.add(fn[o*2]);s.normalize();N[j*3]=s.x;N[j*3+1]=s.y;N[j*3+2]=s.z}
  g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g;
}
/* polygone à coins arrondis ; un point peut porter son propre rayon : [x, y, r] */
function poly(pts,r){
  const s=new THREE.Shape(),n=pts.length;
  for(let i=0;i<n;i++){const p=pts[(i+n-1)%n],c=pts[i],q=pts[(i+1)%n],d1=Math.hypot(p[0]-c[0],p[1]-c[1])||1,d2=Math.hypot(q[0]-c[0],q[1]-c[1])||1,k=Math.min(c[2]==null?r:c[2],d1*.48,d2*.48);
    const ax=c[0]+(p[0]-c[0])/d1*k,ay=c[1]+(p[1]-c[1])/d1*k;if(i)s.lineTo(ax,ay);else s.moveTo(ax,ay);
    if(k>1e-5)s.quadraticCurveTo(c[0],c[1],c[0]+(q[0]-c[0])/d2*k,c[1]+(q[1]-c[1])/d2*k)}
  s.closePath();return s;
}
const circle=(x,y,r)=>{const p=new THREE.Path();p.absarc(x,y,r,0,TAU,true);return p};
function ext(sh,d,b,cs){b=Math.min(b==null?.003:b,d*.45);
  return new THREE.ExtrudeGeometry(sh,{depth:d-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:cs||5,steps:1}).translate(0,0,-(d-2*b)/2)}
/* pièce usinée : profil dans le plan (z, y), épaisseur `th` selon X, centrée en x */
function plate(par,pts,th,mat,x,o){o=o||{};const s=pts.isShape?pts:poly(pts,o.r==null?.008:o.r);for(const h of o.holes||[])s.holes.push(h.length===3&&!Array.isArray(h[0])?circle(h[0],h[1],h[2]):poly(h,o.hr==null?.006:o.hr));
  return A(par,crease(ext(s,th,o.b,o.cs).rotateY(-PI/2)),mat,x||0,0,0)}
/* dalle : profil dans le plan (x, z), épaisseur `th` selon Y, centrée en y */
function slab(par,pts,th,mat,y,o){o=o||{};const s=pts.isShape?pts:poly(pts,o.r==null?.012:o.r);for(const h of o.holes||[])s.holes.push(poly(h,.006));
  return A(par,crease(ext(s,th,o.b,o.cs).rotateX(PI/2)),mat,0,y,0)}
/* contour symétrique à partir de la moitié droite, de l'avant vers l'arrière */
const sym=h=>[...h,...h.slice().reverse().map(p=>[-p[0],...p.slice(1)])];
/* section superelliptique variable le long d'une courbe : { p:[x,y,z], w: demi-largeur selon `ref` (X par défaut), h: demi-épaisseur, n: exposant } */
function sweep(path,o){
  o=o||{};const S=o.sides||18,seg=o.seg||(path.length-1)*7,cv=new THREE.CatmullRomCurve3(path.map(q=>V(q.p[0],q.p[1],q.p[2])),false,'catmullrom',.5),pos=[],idx=[],T=V(),s=V(),N=V(),p=V();
  for(let j=0;j<=seg;j++){const t=j/seg,u=t*(path.length-1),i=Math.min(path.length-2,Math.floor(u)),f=u-i,e=f*f*(3-2*f),a=path[i],b=path[i+1],w=lerp(a.w,b.w,e),h=lerp(a.h,b.h,e),n=lerp(a.n||2.6,b.n||2.6,e);
    cv.getPoint(t,p);cv.getTangent(t,T);if(o.ref)s.set(o.ref[0],o.ref[1],o.ref[2]);else s.set(1,0,0);s.addScaledVector(T,-s.dot(T)).normalize();N.crossVectors(T,s);
    for(let k=0;k<=S;k++){const g=k/S*TAU,c=Math.cos(g),z=Math.sin(g),x=Math.sign(c)*Math.pow(Math.abs(c),2/n)*w,y=Math.sign(z)*Math.pow(Math.abs(z),2/n)*h;pos.push(p.x+s.x*x+N.x*y,p.y+s.y*x+N.y*y,p.z+s.z*x+N.z*y)}}
  const L=S+1;for(let j=0;j<seg;j++)for(let k=0;k<S;k++){const a=j*L+k,b=a+1,d=a+L;idx.push(a,b,d,b,d+1,d)}
  for(const end of[0,1]){const j=end?seg:0,c=pos.length/3;cv.getPoint(end,p);pos.push(p.x,p.y,p.z);for(let k=0;k<S;k++){const a=j*L+k;end?idx.push(c,a,a+1):idx.push(c,a+1,a)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const uv=new Float32Array(pos.length/3*2);for(let j=0;j<=seg;j++)for(let k=0;k<=S;k++){uv[(j*L+k)*2]=k/S*2;uv[(j*L+k)*2+1]=j/seg*4}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  return crease(g,50);
}
/* coque d'arc autour d'une roue (garde-boue) : angles depuis l'avant, PI/2 = dessus ; w0/wm/w1 = demi-largeurs début, milieu, fin */
function arcShell(R,a0,a1,w0,wm,w1,o){
  o=o||{};const n=o.seg||26,m=10,th=o.th||.0035,drop=o.drop==null?.012:o.drop,pos=[],idx=[],L=m+1;
  for(const lay of[0,1])for(let j=0;j<=n;j++){const t=j/n,a=lerp(a0,a1,t),q=1-Math.pow(Math.abs(2*t-1),o.pow||3),w=t<.5?lerp(w0,wm,q):lerp(w1,wm,q),rr=R+(o.rise||0)*Math.pow(t<.5?1-2*t:0,2)+(o.tail||0)*Math.pow(t>.5?2*t-1:0,2);
    for(let k=0;k<=m;k++){const u=k/m*2-1,ridge=(o.ridge||0)*Math.max(0,1-Math.abs(u)*3),r=rr-drop*Math.pow(Math.abs(u),2.6)+ridge-(lay?th:0);pos.push(u*w*(lay?.985:1),r*Math.sin(a),r*Math.cos(a))}}
  const O=(n+1)*L;
  for(let j=0;j<n;j++)for(let k=0;k<m;k++){const a=j*L+k,b=a+1,c=a+L,d=c+1;idx.push(a,b,c,b,d,c,O+a,O+c,O+b,O+b,O+c,O+d)}
  for(let j=0;j<n;j++){let a=j*L,c=a+L;idx.push(a,c,O+a,c,O+c,O+a);a+=m;c+=m;idx.push(a,O+a,c,c,O+a,O+c)}
  for(let k=0;k<m;k++){let a=k,b=k+1;idx.push(a,O+a,b,b,O+a,O+b);a+=n*L;b+=n*L;idx.push(a,b,O+a,b,O+b,O+a)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const uv=new Float32Array(pos.length/3*2);for(let i=0;i<uv.length/2;i++){uv[i*2]=pos[i*3]*14;uv[i*2+1]=(Math.floor(i/L)%(n+1))/n*3}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return crease(g,55);
}
/* pneu bombé d'un seul galbe (celui du kit se creuse aux épaules quand il est rond) */
const tire=(R,W,rimR,o)=>{const h=R-rimR,sd=s=>[[rimR*.99,s*W*.38],[rimR+h*.12,s*W*.46],[rimR+h*.4,s*W*.5],[rimR+h*.62,s*W*.497]],d=.06+.22*o.round,n=16,tr=[];
  for(let i=0;i<=n;i++){const t=-1+2*i/n;tr.push([R-h*d*Math.pow(Math.abs(t),2.3),t*W*.455])}
  const p=[...sd(-1),...tr,...sd(1).reverse()],g=RK.lathe(p,o.seg).rotateZ(-PI/2);g.userData={v0:4/(p.length-1),v1:(4+n)/(p.length-1)};return g};
/* cylindre orienté selon X, avec arêtes cassées */
const cylX=(r,w,seg)=>{const b=Math.min(r,w)*.12;return RK.lathe([[0,-w/2],[r-b,-w/2],[r,-w/2+b],[r,w/2-b],[r-b,w/2],[0,w/2]],seg||20).rotateZ(-PI/2)};
/* vis à tête cylindrique six pans creux, tournée vers `dir` */
function bolt(par,x,y,z,dir,r,mat,dark){const g=new THREE.Group();g.position.set(x,y,z);g.quaternion.setFromUnitVectors(Y,V(dir[0],dir[1],dir[2]).normalize());par.add(g);
  A(g,new THREE.CylinderGeometry(r*.9,r,r*.9,12),mat,0,r*.45,0);A(g,new THREE.CircleGeometry(r*.52,6).rotateX(-PI/2),dark,0,r*.905,0,0,0,0,{noShadow:true});return g}
function coil(par,a,b,r,wire,turns,mat){
  const ax=b.clone().sub(a),L=ax.length();ax.normalize();const u=V(1,0,0).addScaledVector(ax,-ax.x).normalize(),v=V().crossVectors(ax,u),pt=[],n=turns*10;
  for(let i=0;i<=n;i++){const t=i/n,g=t*turns*TAU,e=clamp((t-.5)*1.06+.5,0,1);pt.push(a.clone().addScaledVector(ax,L*e).addScaledVector(u,Math.cos(g)*r).addScaledVector(v,Math.sin(g)*r))}
  return A(par,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt),n,wire,6,false),mat);
}
/* combiné ressort-amortisseur de a (bas) à b (haut) */
function shock(par,a,b,o){
  const r=o.r||.016,d=b.clone().sub(a),L=d.length(),at=t=>a.clone().lerp(b,t),e=Math.min(.12,.014/L);
  RK.rod(par,at(.04),at(.55),r*.62,o.body,16);RK.rod(par,at(.45),at(.96),r*.34,o.shaft,12);
  RK.rod(par,at(.12),at(.12+e),r*1.28,o.ring||o.body,20);RK.rod(par,at(.88-e),at(.88),r*1.28,o.ring||o.body,20);RK.rod(par,at(.18+e),at(.2+e*1.5),r*1.05,o.body,20);
  coil(par,at(.12+e),at(.88-e),r,r*.2,o.turns||6,o.spring);
  for(const q of[a,b]){A(par,cylX(r*.62,r*1.5,16),o.body,q.x,q.y,q.z);bolt(par,q.x+Math.sign(q.x||1)*r*.75,q.y,q.z,[Math.sign(q.x||1),0,0],r*.42,o.shaft,o.dark)}
  if(o.res){const n=V(0,-d.z,d.y).normalize().multiplyScalar((o.resSide||1)*r*2.15),p=at(.62).add(n),q=at(.95).add(n);RK.rod(par,p,q,r*.58,o.res,16);RK.rod(par,q,q.clone().add(d.clone().normalize().multiplyScalar(.004)),r*.45,o.ring||o.body,14);RK.rod(par,at(.93),q.clone().lerp(p,.1),r*.3,o.body,10)}
}
const hose=(par,pts,r,mat,seg)=>A(par,RK.tube(pts,r,{radial:7,seg:seg||pts.length*7}),mat,0,0,0);
function decal(par,tex,w,h,x,y,z,ry,rx){const mt=tex.isMaterial?tex:decalMat(tex);const m=A(par,new THREE.PlaneGeometry(w,h),mt,x,y,z,0,0,0,{noShadow:true});m.rotation.set(rx||0,ry||0,0,'YXZ');return m}
const decalMat=t=>new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.5,metalness:.1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const hex=c=>'#'+new THREE.Color(c).getHexString();

/* ================= textures ================= */
const TX={};
const tex=(k,w,h,f,o)=>TX[k]||(TX[k]=RK.canvasTex(w,h,f,Object.assign({color:true},o||{})));
/* antidérapant : grain + motif + nom du modèle (u = largeur, v = longueur, avant en haut) */
function gripTex(S){return tex('grip'+S.short,256,1024,(g,w,h)=>{
  const d=g.createImageData(w,h),r=RK.rng(11);for(let i=0;i<w*h;i++){const n=30+r()*26;d.data[i*4]=n;d.data[i*4+1]=n;d.data[i*4+2]=n+2;d.data[i*4+3]=255}g.putImageData(d,0,0);
  const c=hex(S.trim),k=S.gripStyle||0;g.strokeStyle=c;g.fillStyle=c;g.globalAlpha=.9;
  if(k===0){g.lineWidth=5;g.strokeRect(22,26,w-44,h-52)}
  if(k===1)for(let i=0;i<5;i++){g.lineWidth=12-i*2;g.beginPath();g.moveTo(20,150+i*34);g.lineTo(w/2,92+i*34);g.lineTo(w-20,150+i*34);g.stroke()}
  if(k===2){g.fillRect(24,0,9,h);g.fillRect(w-33,0,9,h);g.fillStyle='#0c0d0e';for(let y=70;y<h-40;y+=44){g.beginPath();g.ellipse(w/2,y,66,9,0,0,TAU);g.fill()}g.fillStyle=c}
  if(k===3){for(let i=0;i<9;i++){g.beginPath();g.moveTo(0,h-40-i*62);g.lineTo(0,h-66-i*62);g.lineTo(w,h-196-i*62);g.lineTo(w,h-170-i*62);g.globalAlpha=.8-i*.085;g.fill()}}
  g.globalAlpha=1;g.save();g.translate(w/2,k===3?250:h*.5);g.rotate(-PI/2);g.font='italic 900 '+(S.short.length>4?86:118)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.lineWidth=16;g.strokeStyle='#1d1e20';g.strokeText(S.short,0,0);g.fillStyle='#eef1f3';g.fillText(S.short,0,0);g.restore();
})}
const brandTex=()=>tex('brand',512,96,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#f3f6f8';g.font='italic 900 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('KUKIRIN',w/2,h/2+4)});
const nameTex=S=>tex('name'+S.short,512,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.font='italic 900 104px Arial';g.fillStyle=hex(S.trim);g.fillText(S.short.toUpperCase(),w/2,h/2+6)});
const wordTex=(t,c,bg)=>tex('w'+t+c+(bg||''),512,128,(g,w,h)=>{g.clearRect(0,0,w,h);if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.textAlign='center';g.textBaseline='middle';let s=92;do g.font='800 '+s+'px Arial';while(g.measureText(t).width>w*.92&&(s-=4)>20);g.fillStyle=c;g.fillText(t,w/2,h/2+5)});
const sideTex=(t,c)=>tex('side'+t+c,2048,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle=c;g.font='700 36px Arial';g.textBaseline='middle';g.textAlign='center';for(let i=0;i<3;i++){g.fillText(t,(i+.5)*w/3,h/2+3)}});

/* ================= 10 modèles ================= */
/* R roue, W pneu, zf/zr essieux, top plateau, dh épaisseur, dw largeur, bar hauteur du guidon, hw demi-guidon, rake inclinaison, rg/fg vides roue-plateau */
const DESIGNS={
 g2:   {name:'KUKIRIN G2',short:'G2',color:'#ff6a1a',trim:0xff7a24,R:.125,W:.05,zf:.5,zr:-.46,top:.178,dh:.06,dw:.17,bar:1.25,hw:.27,rake:.17,rg:.05,fg:.07,
   deck:'slim',neck:'tube',stem:'tube',fork:'rigid',rear:'rigid',rim:'five',light:'puck',fender:'short',bars:'flat',tread:'scooter',motors:1,gripStyle:0,note:'Fine et simple : potence tube, fourche rigide, une roue motrice.'},
 m4pro:{name:'KUKIRIN M4 Pro',short:'M4 Pro',color:'#2b8cff',trim:0xff8a1f,R:.132,W:.06,zf:.54,zr:-.51,top:.2,dh:.068,dw:.19,bar:1.27,hw:.29,rake:.17,rg:.085,fg:.075,
   deck:'skirt',neck:'tube',stem:'tube',fork:'spring',rear:'twin',rim:'six',light:'puck',fender:'short',bars:'rise',tread:'scooter',motors:1,gripStyle:1,note:'Fourche et bras arrière à ressorts, bas de caisse peints.'},
 g2pro:{name:'KUKIRIN G2 Pro',short:'G2 Pro',color:'#e8e8e8',trim:0xff5a1a,R:.134,W:.062,zf:.56,zr:-.53,top:.21,dh:.072,dw:.196,bar:1.28,hw:.3,rake:.18,rg:.085,fg:.085,
   deck:'taper',neck:'plates',stem:'aero',fork:'carm',rear:'twin',rim:'split',light:'shroud',fender:'long',bars:'rise',tread:'road',motors:1,gripStyle:1,note:'Suspension avant à bielles, phare intégré dans la potence.'},
 g2max:{name:'KUKIRIN G2 Max',short:'G2 Max',color:'#26c281',trim:0xffb52e,R:.14,W:.068,zf:.59,zr:-.56,top:.225,dh:.088,dw:.21,bar:1.29,hw:.32,rake:.18,rg:.09,fg:.085,
   deck:'cargo',neck:'plates',stem:'square',fork:'carm',rear:'twin',rim:'six',light:'duo',fender:'long',bars:'rise',tread:'road',motors:1,rack:1,gripStyle:2,note:'Version coursier : porte-colis, arceaux de protection, double phare.'},
 s1pro:{name:'KUKIRIN S1 Pro',short:'S1 Pro',color:'#9a5cff',trim:0xc9b6ff,R:.142,W:.06,zf:.6,zr:-.57,top:.205,dh:.066,dw:.2,bar:1.3,hw:.31,rake:.2,rg:.07,fg:.085,
   deck:'mono',neck:'mono',stem:'aero',fork:'aero',rear:'hidden',rim:'turbine',light:'slit',fender:'aero',bars:'clean',tread:'road',motors:1,led:1,gripStyle:0,note:'Coque d’une seule pièce, câbles cachés, jantes turbine.'},
 g3:   {name:'KUKIRIN G3',short:'G3',color:'#ffcf24',trim:0xd8dde2,K:1.06,R:.156,W:.084,zf:.64,zr:-.61,top:.255,dh:.084,dw:.222,bar:1.31,hw:.355,rake:.19,rg:.1,fg:.095,
   deck:'offroad',neck:'plates',stem:'square',fork:'carm2',rear:'box',rim:'six',light:'guard',fender:'mx',bars:'mx',tread:'knobby',motors:1,gripStyle:2,note:'Tout-terrain : pneus à crampons, sabot, arceaux, protège-mains.'},
 g3pro:{name:'KUKIRIN G3 Pro',short:'G3 Pro',color:'#ff3d5a',trim:0xffb02e,K:1.16,R:.166,W:.096,zf:.68,zr:-.65,top:.272,dh:.096,dw:.24,bar:1.33,hw:.365,rake:.19,rg:.1,fg:.1,
   deck:'offroad',neck:'plates',stem:'twin',fork:'carm2',rear:'box',rim:'split',light:'duo',fender:'mx',bars:'wide',tread:'knobby',motors:2,kick:1,led:1,signals:1,res:1,gripStyle:3,note:'Double potence, deux gros moteurs, pneus larges à crampons.'},
 g4:   {name:'KUKIRIN G4',short:'G4',color:'#16d3d3',trim:0xff8a1f,K:1.3,R:.178,W:.108,zf:.73,zr:-.7,top:.285,dh:.108,dw:.262,bar:1.35,hw:.375,rake:.21,rg:.1,fg:.1,
   deck:'forged',neck:'forged',stem:'square',fork:'usd',rear:'box',rim:'star',light:'bar',fender:'sport',bars:'wide',tread:'road',motors:2,kick:1,led:1,signals:1,res:1,gripStyle:3,note:'Fourche inversée de moto, plateau forgé, gros pneus route.'},
 g5:   {name:'KUKIRIN G5',short:'G5',color:'#f2f2f2',trim:0xe0262e,K:1.36,R:.186,W:.118,zf:.76,zr:-.73,top:.288,dh:.112,dw:.274,bar:1.35,hw:.375,rake:.22,rg:.1,fg:.1,
   deck:'race',neck:'forged',stem:'race',fork:'usd',rear:'race',rim:'mesh',light:'fly',fender:'sport',bars:'race',tread:'sport',motors:2,kick:1,led:1,signals:1,res:1,carbon:1,gripStyle:3,note:'Course : carbone, pneus larges, phares en V, amortisseur de direction.'},
 g6:   {name:'KUKIRIN G6',short:'G6',color:'#111418',trim:0x24d6cb,K:1.55,R:.202,W:.136,zf:.81,zr:-.79,top:.312,dh:.128,dw:.302,bar:1.39,hw:.4,rake:.23,rg:.105,fg:.105,
   deck:'hyper',neck:'forged',stem:'twin',fork:'usd',rear:'race',rim:'blade',light:'mask',fender:'sport',bars:'race',tread:'sport',motors:2,kick:1,led:2,signals:1,res:1,carbon:1,gripStyle:3,note:'La plus puissante : pneus énormes, double potence, gros moteurs, plateau massif.'}
};
/* Mêmes clés et mêmes libellés que UPS dans js/main.js ; `see` dit quoi regarder */
const UPGRADES=[
 {k:'brake',name:'Freins',base:'Étrier mécanique à câble',lv:['Disques hydrauliques','Étriers 4 pistons','Étriers radiaux + ABS'],see:['Disque plein, câble','Disque percé, durite, maître-cylindre au levier','Grand disque pétale, gros étrier de couleur','Disque flottant, étrier doré, capteur ABS']},
 {k:'tires',name:'Pneus',base:'Pneus d’origine',lv:['Tubeless route','Tubeless renforcé','Gomme grip 11 pouces'],see:['Pneu d’origine','Sculpture route, valve, marquage au flanc','Plus large, épaules à crampons, flanc épais','Roues plus grandes, gomme lisse, liseré de couleur']},
 {k:'battery',name:'Batterie',base:'Batterie intégrée au plateau',lv:['Pack +20 %','Pack +50 %','Pack double cellule'],see:['Plateau d’origine','Ventre un peu plus profond, filet de couleur','Ventre sculpté, ouïes, jauge à voyants','Double épaisseur fondue dans la coque, filet lumineux']},
 {k:'screen',name:'Écran',base:'Petit compteur rond',lv:['Écran couleur TFT','Écran sport + radar','Écran pro + alerte patrouille'],see:['Compteur rond à chiffres','Écran couleur fin','Écran large à casquette, radar discret sous le phare','Écran panoramique d’un seul bloc, alerte dans la tranche']},
 {k:'motor',name:'Moteur',base:'Moteur-moyeu d’origine',lv:['Contrôleur sport','Moteur renforcé','Double contrôleur'],see:['Moyeu lisse','Nervures de refroidissement sur le dos du col','Moteur plus gros, flasque usiné, ailettes','Nervures de couleur, anneau lumineux dans le moyeu']}
];

const OUTLINE={
 slim:[[.62,0],[.96,.09],[1,.2],[1,.86],[.8,1]],skirt:[[.6,0],[.94,.08],[1,.18],[1,.86],[.78,1]],taper:[[.5,0],[.8,.07],[1,.28],[1,.76],[.7,1]],
 cargo:[[.7,0],[1,.06],[1,.94],[.85,1]],mono:[[.34,0],[.7,.1],[1,.34],[.98,.7],[.62,1]],offroad:[[.6,0],[.92,.08],[1,.18],[1,.82],[.82,.94],[.66,1]],
 forged:[[.55,0],[.86,.06],[1,.24],[.94,.5],[1,.76],[.72,1]],race:[[.5,0],[.8,.08],[1,.32],[.9,.64],[.94,.86],[.62,1]],hyper:[[.46,0],[.9,.1],[1,.3],[.9,.52],[1,.78],[.66,1]]
};
/* fenêtres d'une jante : [début, fin, rayon int., rayon ext., demi-bâton ext., demi-bâton int., torsion] en tours et fractions du rayon */
function rimShape(r,style,ri){
  const s=new THREE.Shape();s.absarc(0,0,r*.97,0,TAU,false);
  const win=(a0,a1,i,o,so,si,sk)=>{i*=r;o*=r;let A0=a0+so*r/o,A1=a1-so*r/o,B0=a0+sk+si*r/i,B1=a1+sk-si*r/i;if(B1-B0<.05){const m=(a0+a1)/2+sk;B0=m-.025;B1=m+.025}if(A1-A0<.05||o-i<.006)return;
    const h=new THREE.Path(),q=(i+o)/2;h.absarc(0,0,o,A0,A1,false);let c=(A1+B1)/2+sk*.12;h.quadraticCurveTo(q*Math.cos(c),q*Math.sin(c),i*Math.cos(B1),i*Math.sin(B1));h.absarc(0,0,i,B1,B0,true);c=(A0+B0)/2+sk*.12;h.quadraticCurveTo(q*Math.cos(c),q*Math.sin(c),o*Math.cos(A0),o*Math.sin(A0));s.holes.push(h)};
  const loop=(n,f)=>{for(let k=0;k<n;k++)f(k/n*TAU,(k+1)/n*TAU)},O=.87;
  if(style==='five')loop(5,(a,b)=>win(a,b,ri,O,.12,.12,0));
  else if(style==='six')loop(6,(a,b)=>win(a,b,ri,O,.075,.09,0));
  else if(style==='split')loop(5,(a,b)=>{const m=(a+b)/2,d=.2;win(a+d,b-d,ri,O,.045,.05,0);win(b-d,b+d,ri*1.12,O,.05,.05,0)});
  else if(style==='turbine')loop(11,(a,b)=>win(a,b,ri,O+.02,.035,.05,.5));
  else if(style==='star')loop(5,(a,b)=>{win(a+.1,b-.1,ri,O,.05,.16,0);win(b-.1,b+.1,ri*1.2,O,.02,.02,0)});
  else if(style==='mesh')loop(10,(a,b)=>{const m=(a+b)/2;win(a,b,ri+(O-ri)*.52,O,.035,.05,0);win(m,m+b-a,ri,ri+(O-ri)*.4,.035,.05,0)});
  else loop(7,(a,b)=>{win(a,b-.32,ri,O+.01,.03,.05,.42);win(b-.32,b,ri*1.1,O+.01,.03,.03,.42)});
  return s;
}
const petal=(r,n,amp)=>{const s=new THREE.Shape(),k=n*10;for(let i=0;i<=k;i++){const a=i/k*TAU,q=r*(1-amp+amp*Math.cos(a*n));i?s.lineTo(q*Math.cos(a),q*Math.sin(a)):s.moveTo(q,0)}return s};
const gear=(r,n,d)=>{const s=new THREE.Shape();for(let i=0;i<n*4;i++){const a=(i+.5)/(n*4)*TAU,q=i%4<2?r:r-d;i?s.lineTo(q*Math.cos(a),q*Math.sin(a)):s.moveTo(q*Math.cos(a),q*Math.sin(a))}s.closePath();return s};
const drill=(s,r,n,d,off)=>{for(let k=0;k<n;k++){const a=(k+(off||0))/n*TAU;s.holes.push(circle(Math.cos(a)*r,Math.sin(a)*r,d))}return s};
const faceX=(s,th,b,cs)=>crease(ext(s,th,b,cs||14).rotateY(PI/2));

const slabIn=(g,pts,th,mat,y,r,o)=>slab(g,pts,th,mat,y,Object.assign({r},o||{}));
const plateIn=(g,pts,th,mat,x,r,o)=>plate(g,pts,th,mat,x,Object.assign({r},o||{}));
const sweep_=(par,path,mat,o)=>A(par,sweep(o&&o.n?path.map(q=>Object.assign({n:o.n},q)):path,o),mat,0,0,0);

/* ================= construction ================= */
function build(id,color,up){
  const S=DESIGNS[id]||DESIGNS.g2,L=Object.assign({brake:0,tires:0,battery:0,screen:0,motor:0},up),hi=S.motors===2,K=S.K||1,Kb=Math.sqrt(K),bel=[0,.018,.034,.05][L.battery]*Kb;
  const root=new THREE.Group(),tilt=new THREE.Group(),body=new THREE.Group(),B=new THREE.Group(),F=new THREE.Group();root.add(tilt);tilt.add(body);body.add(B);
  /* --- cotes --- */
  const R0=S.R,R=R0*(L.tires===3?1.075:1),W=S.W*[1,1.04,1.16,1.2][L.tires],rimR=R0*.6*(L.tires===3?1.12:1),WH=S.W*(1.22-.24*(K-1)),lift=R-R0;
  const {zf,zr,dh,rake}=S,top=S.top+lift,deckY=top-dh/2,bot=top-dh,hw2=S.dw/2,z0=zr+R0+S.rg,z1=zf-R0-S.fg,dz=z1-z0,barY=S.bar+lift,hw=S.hw;
  const axisZ=y=>zf-rake*(y-R),P=(y,o)=>V(0,y,axisZ(y)+(o||0)),axis=V(0,1,-rake).normalize(),tiltX=-Math.atan(rake);
  const crownY=2*R+(S.fender==='mx'?.08:.052),head0=crownY+.022,head1=crownY+.12,barZ=axisZ(barY);
  tilt.position.set(0,R,zr);body.position.set(0,-R,-zr);
  /* direction : `steer.rotation.y` tourne la roue, la fourche, la potence et le guidon autour de l'axe incliné */
  const piv=new THREE.Group(),steer=new THREE.Group(),q0=new THREE.Quaternion().setFromUnitVectors(Y,axis),p0=P(crownY);
  piv.position.copy(p0);piv.quaternion.copy(q0);body.add(piv);piv.add(steer);const inner=new THREE.Group();inner.quaternion.copy(q0).invert();inner.position.copy(p0).applyQuaternion(inner.quaternion).negate();steer.add(inner);inner.add(F);
  /* --- matériaux --- */
  const accent=M.paint(color||S.color,{metalness:.35,roughness:.3}),satin=M.std(0x1b1d20,.46,.55),black=M.plastic(0x0f1012,{roughness:.55}),rub=M.std(0x17181a,.93,0),alu=M.alu(0xb9c0c7),dark=M.alu(0x3a3f45,{roughness:.38}),steel=M.std(0xd3d8dc,.22,1),
    chrome=M.chrome({roughness:.08}),trim=M.alu(S.trim,{roughness:.28}),gold=M.alu(0xd9a53a,{roughness:.25}),hole=M.std(0x050506,.9,0),
    carbon=new THREE.MeshPhysicalMaterial({map:RK.carbonTex(),roughness:.38,metalness:.25,clearcoat:1,clearcoatRoughness:.05,envMap:RK.ENV}),
    braid=M.std(0x4a4f55,.42,.7),white=M.glow(0xfff6e4,2.2),red=M.glow(0xff2020,1.6),amber=M.glow(0xff9a14,.9),blue=M.glow(0x2f8bff,1.6),glow=M.glow(S.trim,1.5),orange=M.std(0xff6a10,.55,0),lens=M.lens(),
    shell=S.carbon?carbon:satin,arm=id==='g5'?M.alu(0x8b9299,{roughness:.3}):dark,rimMat=M.alu({g5:0x1d1f22,g6:0x24272b,g4:0x2a2d31,g3pro:0x2a2d31,g3:0x6d757d,s1pro:0xd4d8dc}[id]||0x8d959d,{roughness:.27}),NS={noShadow:true};
  const logo=decalMat(brandTex()),model=decalMat(nameTex(S));

  /* --- plateau --- */
  const outline=(k,cut)=>sym(OUTLINE[S.deck].map(p=>[p[0]*hw2*k,lerp(z1-(cut||0),z0+(cut||0),p[1])])),flat=S.deck!=='mono'&&S.deck!=='race'&&S.deck!=='hyper'&&S.deck!=='forged'&&S.deck!=='taper';
  const deckMat={slim:accent,skirt:satin,taper:accent,cargo:satin,mono:accent,offroad:satin,forged:accent,race:carbon,hyper:carbon}[S.deck];
  slab(B,outline(1),dh,deckMat,deckY,{b:S.deck==='mono'?.02:.008,r:.03});
  slab(B,outline(.86,.03),.014,black,bot-.004,{r:.02});
  slab(B,outline(1.012,-.003),.007,S.carbon?trim:alu,top-.012,{b:.002,r:.03});
  { const g=slab(B,outline(.93,.02),.007,black,top+.001,{b:.002,r:.028});g.receiveShadow=true;
    const sh=poly(outline(.9,.028),.026),gg=new THREE.ShapeGeometry(sh,6).rotateX(PI/2),q=gg.attributes.position,u=gg.attributes.uv;
    for(let i=0;i<q.count;i++){u.setXY(i,.5-q.getX(i)/S.dw,(q.getZ(i)-z0)/dz)}
    const ix=gg.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}gg.computeVertexNormals();
    const m=A(B,gg,M.std(0xffffff,.95,0,{map:gripTex(S),bumpMap:gripTex(S),bumpScale:.4}),0,top+.0052,0,0,0,0,{recv:true});m.castShadow=false }
  const zA=lerp(z1,z0,.22),zB=lerp(z1,z0,.8),zM=(zA+zB)/2,side=(f)=>{for(const s of LR)f(s,s*hw2)};
  if(S.led)slab(B,outline(1.006,-.001),S.led>1?.007:.005,glow,bot+.016,{b:.001,r:.03}).castShadow=false;
  if(S.deck==='skirt')side((s,x)=>{plate(B,[[zA+.03,top-.006],[zB-.02,top-.006],[zB,bot+.006],[zB+.03,bot-.012],[zA-.02,bot-.012],[zA+.01,bot+.01]],.016,accent,x+s*.007,{b:.005,r:.014});A(B,RK.rbox(.003,.007,dz*.36,.001,1),orange,x+s*.0158,bot+.008,zM)});
  if(S.deck==='taper')side((s,x)=>{for(let i=0;i<5;i++)A(B,RK.rbox(.006,dh*.36,.016,.002,1),hole,x-s*.001,deckY-.004,zM-.07+i*.03,.35)});
  if(S.deck==='cargo')side((s,x)=>{
    plate(B,[[zA+.05,top-.02],[zB-.04,top-.02],[zB-.04,bot+.012],[zA+.03,bot+.012]],.01,accent,x+s*.003,{b:.003,r:.012});
    const X=x+s*.032;A(B,RK.tube([[x*.9,deckY,zA+.1],[X,top-.004,zA+.055],[X,top+.004,zA],[X,top+.004,zB],[X,top-.004,zB-.05],[x*.9,deckY,zB-.09]],.0085,{seg:70,radial:12}),dark,0,0,0);
    for(const z of[lerp(zA,zB,.3),lerp(zA,zB,.7)])RK.rod(B,[X,top+.004,z],[x*.96,deckY,z],.006,dark,10)});
  if(S.deck==='offroad'){
    side((s,x)=>{
      plate(B,[[zA+.055,top-.012],[zB-.05,top-.012],[zB-.03,deckY],[zB+.0,bot+.004],[zA-.01,bot+.004],[zA+.03,deckY]],.012,accent,x+s*.005,{b:.003,r:.012,holes:[[[zB+.03,deckY+.014],[zB+.03,deckY-.018],[zB+.075,deckY-.018]],[[zB+.05,deckY+.016],[zB+.095,deckY+.016],[zB+.095,deckY-.016]]]});
      const X=x+s*.03;A(B,RK.tube([[x*.92,bot+.012,zA+.07],[X,bot+.02,zA+.03],[X+s*.004,top+.004,zA-.02],[X+s*.004,top+.004,zB+.02],[X,bot+.02,zB-.03],[x*.92,bot+.012,zB-.07]],.0095,{seg:80,radial:12}),S.motors===2?trim:alu,0,0,0);
      for(let i=0;i<4;i++)bolt(B,x+s*.011,top-.022,lerp(zA+.02,zB-.02,i/3),[s,0,0],.0045,steel,hole)});
    /* sabot */
    slab(B,outline(.74,.02),.006,alu,bot-.014-(bel?bel-.012:0),{r:.02,holes:[0,1,2].map(i=>{const z=lerp(zA,zB,.18+i*.28);return[[-.03,z],[.03,z],[.024,z-.045],[-.024,z-.045]]})});
    A(B,crease(ext(poly([[-.05,-.03],[.05,-.03],[.062,.03],[-.062,.03]],.012),.006,.002)),alu,0,bot+.012,z1+.012,-.7);
  }
  if(S.deck==='forged'){
    slab(B,outline(1.03,-.004),dh*.34,satin,bot+dh*.17,{b:.004,r:.03});
    side((s,x)=>{for(let i=0;i<11;i++)A(B,RK.rbox(.014,dh*.42,.007,.0025,1),dark,x*.965,deckY+.006,zM-.09+i*.018);
      plate(B,[[zA+.06,top-.01],[zA+.0,top-.01],[zA-.03,bot+.03],[zA+.02,bot+.03]],.008,trim,x*.985,{b:.002,r:.008})});
  }
  if(S.deck==='race'||S.deck==='hyper'){
    /* bas de caisse caréné, peint */
    side((s,x)=>{const k=S.deck==='hyper'?1:0;
      sweep_(B,[{p:[x*.62,deckY-.002,z1+.0],w:.006,h:.02},{p:[x*.98,deckY-.006,zA+.0],w:.011,h:dh*.36},{p:[x*(k?.94:.97),deckY-.01,zM],w:.013,h:dh*.4},{p:[x*(k?1:.95),deckY-.006,zB+.02],w:.011,h:dh*.34},{p:[x*.7,deckY+.004,z0+.005],w:.005,h:.012}],accent,{n:3});
      for(let i=0;i<3;i++)A(B,RK.rbox(.02,.006,.05,.002,1),hole,x*.97+s*.002,deckY-.012+i*.013,zM+.05-i*.012,.12)});
    if(!bel)slab(B,outline(.9,.02),.02,accent,bot-.006,{b:.007,r:.03});
  }
  if(flat||S.deck==='forged')side((s,x)=>{const w=Math.min(.2,dz*.5),on=S.deck==='skirt'?.0155:S.deck==='cargo'?.0086:S.deck==='offroad'?.0118:.0012;if(S.deck!=='forged')decal(B,S.deck==='offroad'?model:logo,S.deck==='offroad'?.1:w,S.deck==='offroad'?.025:w*96/512,x+s*on,deckY+(S.deck==='skirt'?.006:S.deck==='offroad'?.0:0),S.deck==='offroad'?zM+.02:zM,s*PI/2)});
  /* béquille */
  RK.rod(B,[-hw2*.7,bot+.004,z0+.17],[-hw2*.95-.03,.045+bot*.3,z0+.05],.0075*Kb,dark,12);bolt(B,-hw2*.7,bot-.002,z0+.17,[0,-1,0],.011,dark,hole);A(B,RK.rbox(.022,.008,.03,.003,1),rub,-hw2*.95-.032,.043+bot*.3,z0+.048);

  /* --- col de direction : il passe derrière et au-dessus de la roue avant --- */
  const pol=(a,r)=>[0,R+Math.sin(a)*r,zf+Math.cos(a)*r],hm=crownY+.072,nb=S.neck;
  const nk=(w0,w1,h0,h1,n)=>[{p:[0,deckY,z1-.09],w:w0*K,h:h0*Kb,n},{p:[0,deckY+.006,z1-.005],w:w0*.94*K,h:h0*Kb,n},{p:pol(2.72,R0+.088),w:lerp(w0,w1,.45)*K,h:h1*Kb,n},{p:pol(2.24,R0+.108),w:w1*K,h:h1*Kb,n},{p:[0,hm-.012,axisZ(hm)-.02],w:w1*.95*K,h:h1*.95*Kb,n}];
  if(nb==='tube')sweep_(B,nk(.034,.024,.026,.024,2.6),accent);
  if(nb==='mono')sweep_(B,nk(hw2*.62,.027,.031,.03,2.8),accent,{seg:46,sides:26});
  if(nb==='plates'||nb==='forged'){
    const fg=nb==='forged',w=fg?.036:.026;sweep_(B,nk(w,w*.8,.022,.02,4),fg?accent:satin,{seg:40,sides:22});
    const o=(a,r)=>{const p=pol(a,r);return[p[2],p[1]]},x=(fg?.041:.033)*K,Z=axisZ(hm);
    const pts=[[z1-.13,top-.008,.004],[z1-.1,bot+.012,.01],[z1+.004,bot+.014],o(2.86,R0+.05),o(2.5,R0+.062),o(2.12,R0+.07),[axisZ(head0)-.012,head0+.002],[axisZ(head1)-.012,head1-.004],[axisZ(head1)-.05,head1-.012],o(2.16,R0+.158),o(2.56,R0+.15),[z1-.045,top+.012]];
    const m=(a,r)=>o(a,R0+r);for(const s of LR)plate(B,pts,(fg?.011:.009)*K,fg?dark:accent,s*x,{b:.003,r:.016,holes:[[m(2.78,.082),m(2.55,.086),m(2.53,.124),m(2.7,.13)],[m(2.44,.088),m(2.24,.092),m(2.24,.132),m(2.43,.126)]]});
    for(const s of LR){for(const q of[[z1-.075,deckY+.004],o(2.35,R0+.11)])bolt(B,s*(x+.005*K),q[1],q[0],[s,0,0],.006,fg?trim:steel,hole);if(fg&&S.short!=='G4')decal(B,model,.07,.0175,s*(x+.0058*K),R+Math.sin(2.63)*(R0+.066),zf+Math.cos(2.63)*(R0+.066),s*PI/2)}
  }
  RK.rod(F,P(crownY),P(head1+.014),.0245*K,steel,24); /* pivot : ferme le jour entre col et tés */
  RK.rod(B,P(head0),P(head1),.03*K,nb==='mono'?accent:satin,28);for(const y of[head0,head1-.006])RK.rod(B,P(y),P(y+.008),.0335*K,S.carbon?trim:alu,28);
  /* câblage gainé entre guidon et col */
  hose(B,[[.034,head1+.056,axisZ(head1)-.046*K],[.034,hm+.01,axisZ(hm)-.055*K],[.03,pol(2.4,R0+.17)[1],pol(2.4,R0+.17)[2]],[.022,top+.012,z1-.02],[.02,top-.02,z1-.05]],.0065,rub);

  /* --- fourche avant --- */
  const fx=WH/2+(S.fork==='usd'?.012+.024*K:.026*K),zc=axisZ(crownY),fk=S.fork,crown=(w,l,th,mat,y,o)=>{const g=new THREE.Group();g.position.copy(P(y));g.rotation.x=tiltX;F.add(g);const a=w/2+(K-1)*.022,b=l/2*K;slabIn(g,[[a-.012,b*.7],[a,b*.1],[a,-b*.5],[a-.014,-b],[-a+.014,-b],[-a,-b*.5],[-a,b*.1],[-a+.012,b*.7],[-.02,b],[.02,b]],th,mat,0,.012,o);return g};
  if(fk==='rigid'||fk==='aero'){
    if(fk==='rigid'){crown(fx*2+.022,.058,.02,satin,crownY);for(const s of LR)plate(F,[[zc+.02,crownY+.004],[zc-.02,crownY+.004],[zf-.022,R+.05],[zf-.016,R-.018],[zf+.016,R-.018],[zf+.02,R+.05]],.012,satin,s*fx,{r:.012,holes:[[[lerp(zc,zf,.3)+.007,lerp(crownY,R,.3)],[lerp(zc,zf,.3)-.007,lerp(crownY,R,.3)],[zf-.012,R+.06],[zf+.008,R+.06]]]})}
    else{crown(fx*2+.026,.075,.026,accent,crownY);for(const s of LR)sweep_(F,[{p:[s*fx*.9,crownY+.004,zc],w:.01,h:.03},{p:[s*fx,lerp(crownY,R,.35),lerp(zc,zf,.35)-.004],w:.009,h:.026},{p:[s*fx,R+.03,zf],w:.009,h:.019},{p:[s*fx,R-.018,zf+.002],w:.007,h:.012}],accent,{n:2.6})}
  }else if(fk==='spring'){
    crown(fx*2+.05,.06,.024,satin,crownY);
    for(const s of LR){const a=V(s*fx,crownY,zc),b=V(s*fx,R,zf),t=k=>a.clone().lerp(b,k);RK.rod(F,t(-.06),t(.6),.0105,chrome,16);RK.rod(F,t(.5),t(.96),.0165,satin,18);RK.rod(F,t(.48),t(.53),.019,trim,18);coil(F,t(.1),t(.47),.0165,.0032,5.5,accent)}
  }else if(fk==='carm'||fk==='carm2'){
    const big=fk==='carm2',pz=zf-R0*.64,py=R+.01,ym=big?accent:satin,th=(big?.016:.013)*K;crown(fx*2+.034,.08,.028,ym,crownY);
    for(const s of LR){
      const x=s*fx;plate(F,[[zc+.034,crownY+.013],[zc-.034,crownY+.013],[pz-.036,lerp(crownY,py,.55)],[pz-.024,py-.022],[pz+.022,py-.024],[pz+.034,py+.03],[zc+.01,lerp(crownY,py,.42)]],th,ym,x,{r:.016,holes:[[[zc+.008,crownY-.028],[zc-.018,crownY-.028],[pz-.014,lerp(crownY,py,.55)],[pz+.004,lerp(crownY,py,.66)]]]});
      const X=x+s*(th/2+.008*K);plate(F,[[pz-.02,py+.012],[pz+.02,py+.02],[zf-.012,R+.026],[zf+.022,R+.018],[zf+.024,R-.014],[zf+.004,R-.024],[pz+.01,py-.02],[pz-.018,py-.014]],.013*K,big?trim:dark,X,{r:.013,holes:[[lerp(pz,zf,.36),py-.001,.008],[lerp(pz,zf,.64),R+.001,.0065]]});
      bolt(F,X+s*.0065*K,py,pz,[s,0,0],.0095,steel,hole);
      shock(F,V(X+s*.018*K,R+.012,zf-.006),V(X+s*.018*K,crownY-.002,zc+.02),{r:(big?.0185:.015)*K,turns:5.5,body:satin,shaft:chrome,spring:big?trim:accent,ring:alu,dark:hole,res:S.res?trim:null,resSide:-1});
    }
    if(big){const g=RK.rod(F,[-fx,lerp(crownY,py,.6),pz-.02],[fx,lerp(crownY,py,.6),pz-.02],.008,dark,12);void g}
  }else{ /* usd : fourche inversée de moto, deux tés */
    const tr={g4:dark,g5:satin,g6:gold}[id]||gold;crown(fx*2+.054,.086,.026,dark,crownY);crown(fx*2+.05,.08,.018,dark,head1+.018,{holes:[[[.012,.006],[.03,.004],[.026,-.022],[.014,-.022]],[[-.012,.006],[-.03,.004],[-.026,-.022],[-.014,-.022]]]});
    const ym=lerp(R,crownY,.52);
    for(const s of LR){const T=(y,o)=>V(s*fx,y,axisZ(y)+(o||0));
      RK.rod(F,T(ym),T(head1+.034),.0195*K,tr,24);RK.rod(F,T(ym-.004),T(ym+.012),.0215*K,satin,24);RK.rod(F,T(R+.03),T(ym),.0135*K,chrome,18);RK.rod(F,T(head1+.032),T(head1+.042),.0145*K,trim,6);
      plate(F,[[axisZ(R+.066)+.02*K,R+.066],[axisZ(R+.066)-.02*K,R+.066],[zf-.03*K,R+.01],[zf-.02*K,R-.02*K],[zf+.012*K,R-.026*K],[zf+.028*K,R]],.033*K,satin,s*fx,{r:.012,b:.004});
      for(const y of[crownY,head1+.018])bolt(F,s*(fx+.004),y,axisZ(y)+.029*K,[0,0,1],.0045,steel,hole)}
  }
  for(const s of LR)bolt(F,s*(fx+(fk==='usd'?.016:fk[0]==='c'?.022:.006)*K),R,zf,[s,0,0],.0105,S.carbon?trim:steel,hole);

  /* --- bras arrière --- */
  const ax=WH/2+.012+.012*K,rk=S.rear,kickY=top+.1;
  for(const s of LR){
    const x=s*ax;
    if(rk==='rigid')plate(B,[[z0+.12,deckY+.02],[z0+.12,bot+.008],[zr-.004,R-.022],[zr-.024,R-.002],[zr-.006,R+.022],[z0-.02,R+.026]],.013,satin,x,{r:.012,holes:[[[zr+.04,R+.01],[zr+.04,R-.012],[z0-.02,R-.008],[z0-.02,R+.012]]]});
    if(rk==='twin'||rk==='hidden')plate(B,[[z0+.1,deckY+.022],[z0+.1,bot+.012],[zr+.05,R-.024],[zr-.01,R-.024],[zr-.026,R],[zr-.008,R+.024],[zr+.07,R+.03],[z0+.0,top-.012]],rk==='hidden'?.018:.014,rk==='hidden'?accent:satin,x,{r:.016,b:rk==='hidden'?.006:.003,holes:rk==='hidden'?[]:[[[zr+.05,R+.012],[zr+.05,R-.01],[z0-.01,deckY-.012],[z0-.01,deckY+.012]]]});
    if(rk==='box'||rk==='race'){
      const h=(rk==='race'?.004:0)+.012*(K-1);plate(B,[[z0+.1,top-.016],[z0+.1,bot+.008],[zr+.06,R-.032*K],[zr-.012*K,R-.028*K],[zr-.032*K,R],[zr-.012*K,R+.028*K],[zr+.05,R+.036*K+h],[z0-.01,top+.004]],.018*K,arm,x,{r:.016,b:.004,holes:[[[zr+.05,R+.016],[zr+.05,R-.014],[zr+.098,R+.012]],[[zr+.078,R-.018],[z0-.015,deckY-.022],[z0-.015,deckY+.016],[zr+.118,R+.012]]]});
      A(B,cylX(.011,.03,18),dark,x,deckY,z0+.075)}
    bolt(B,x+s*(rk==='rigid'?.0065:.009*K),R,zr,[s,0,0],.0105,S.carbon?trim:steel,hole);if(rk!=='rigid')bolt(B,x+s*.009*K,deckY,z0+.07,[s,0,0],.009,steel,hole);
    if(rk==='twin'||rk==='box'||rk==='race'){
      const bx=s*(ax+.004+.008*K),big=rk!=='twin';
      plate(B,[[z0+.15,top-.004,.004],[z0+.0,top-.004,.006],[z0-.012,top+(S.kick?.1:.07)],[z0+.026,top+(S.kick?.1:.082)],[z0+.07,top+.04]],.009*K,big?dark:satin,bx,{r:.012,holes:[[[z0+.085,top+.012],[z0+.024,top+.012],[z0+.024,top+.05]]]});
      shock(B,V(s*(ax+.03*K),R+.026*K,zr+.045),V(s*(ax+.03*K),top+.066,z0+.008),{r:(big?.0185:.0145)*K,turns:6.5,body:satin,shaft:chrome,spring:rk==='race'?trim:accent,ring:alu,dark:hole,res:S.res?(S.carbon?gold:trim):null,resSide:1});
    }
  }
  if(rk==='box'||rk==='race')RK.rod(B,[-ax,R+.03,zr+R+.03],[ax,R+.03,zr+R+.03],.0085,dark,12);
  if(S.kick){ /* repose-pied arrière incliné */
    const g=new THREE.Group();g.position.set(0,top+.082,z0+.0);g.rotation.x=.62;B.add(g);const w=ax+.02,K=[[w,.07],[w+.004,.0],[w*.86,-.07],[-w*.86,-.07],[-w-.004,0],[-w,.07]];slabIn(g,K,.012,S.carbon?carbon:accent,0,.012);slabIn(g,K.map(p=>[p[0]*.88,p[1]*.82]),.005,rub,.0075,.01);
    for(let i=-2;i<=2;i++)A(g,RK.rbox(w*1.5,.003,.006,.001,1),dark,0,.0105,i*.02);
    A(g,RK.rbox(w*1.62,.0045,.004,.0015,1),red,0,-.001,-.071,0,0,0,NS);
  }

  /* --- garde-boue --- */
  const fd=S.fender,fm=S.carbon&&fd==='sport'?carbon:accent,Rf=R+.016,wf=Math.max(W,S.W*1.1)/2+.009;
  const shellAt=(par,z,geo,mat)=>A(par,geo,mat,0,R,z);
  const fr={short:[.75,2.35,.55,1,.8],long:[.42,2.62,.5,1,.85],aero:[.5,2.7,.35,1,.6],mx:[.42,2.05,.5,1.08,.75],sport:[.72,2.62,.3,1,.55]}[fd];
  shellAt(F,zf,arcShell(fd==='mx'?R+.05:Rf,fr[0],fr[1],wf*fr[2],wf*fr[3],wf*fr[4],{rise:fd==='mx'?.028:.004,ridge:fd==='short'?0:.005,tail:fd==='long'?.01:0}),fm);
  if(fd!=='mx')for(const s of LR){const a=fr[1]-.42;RK.rod(F,[s*wf*.93,R+Math.sin(a)*(Rf-.012),zf+Math.cos(a)*(Rf-.012)],[s*fx,R+.032,zf-.008],.0032,fd==='aero'?accent:satin,8);A(F,RK.rbox(Math.max(.006,fx-wf*.8),.012,.03,.003,1),satin,s*(fx+wf*.8)/2,R+Rf*.97,zf-rake*R+.0)}
  else{for(const s of LR)RK.rod(F,[s*.02,R*2+.045,zc+.004],[s*.02,crownY-.008,zc],.008,satin,10)}
  const ra=S.kick?1.5:rk==='rigid'?1.0:1.25,rb=fd==='mx'?2.75:fd==='short'?3.0:2.9,rw=fd==='sport'?.62:.86;
  shellAt(B,zr,arcShell(Rf,ra,rb,wf*(fd==='sport'?.6:.85),wf*1.02,wf*rw,{ridge:fd==='short'?0:.005,tail:.008}),fm);
  for(const s of LR){const a=ra+.35;if(K<1.2)RK.rod(B,[s*wf*.95,R+Math.sin(a)*(Rf-.01),zr+Math.cos(a)*(Rf-.01)],[s*ax,R+.025,zr+.03],.0036,satin,8);const c=rb-.45;RK.rod(B,[s*wf*.9,R+Math.sin(c)*(Rf-.01),zr+Math.cos(c)*(Rf-.01)],[s*ax,R+.018,zr-.004],.0036*K,satin,8)}
  { /* feu arrière, bavette, catadioptre */
    const a=rb-.12,g=new THREE.Group();g.position.set(0,R+Math.sin(a)*(Rf+.012),zr+Math.cos(a)*(Rf+.012));g.rotation.x=-(a-PI/2)+.0;B.add(g);
    if(S.carbon||id==='g4'){slabIn(g,[[.036,.02],[.05,-.022],[-.05,-.022],[-.036,.02]],.014,black,0,.006);A(g,RK.rbox(.088,.006,.004,.002,1),red,0,.002,-.022,0,0,0,NS);for(const s of LR)A(g,RK.rbox(.004,.012,.03,.0015,1),red,s*.046,.001,-.004,0,s*-.28,0,NS)}
    else{A(g,RK.rbox(wf*1.25,.018,.036,.007,2),black,0,.001,0);A(g,RK.rbox(wf*1.08,.012,.022,.005,2),red,0,.007,-.006,0,0,0,NS)}
    A(g,RK.rbox(wf*1.1,.003,.05,.001,1),rub,0,-.012,-.034,.25);
  }

  /* --- potence --- */
  const s0=head1+(fk==='usd'?.026:0),st=S.stem,sr={tube:.0195,aero:.024,square:.024,twin:.0165,race:.023}[st]*K,top1=barY-.012,mid=t=>lerp(s0,top1,t);
  const along=(y,fn)=>{const g=new THREE.Group();g.position.copy(P(y));g.rotation.x=tiltX;F.add(g);fn(g);return g}; /* repère local : Y le long de la potence, Z vers l'avant */
  /* articulation de pliage */
  along(s0+.03,g=>{g.scale.set(K,1.05,K);
    A(g,RK.lathe([[0,-.032],[.034,-.032],[.037,-.026],[.037,-.006],[.033,-.002],[.033,.02],[.028,.03],[0,.03]],28),st==='aero'&&S.deck==='mono'?accent:satin,0,0,0);
    A(g,cylX(.0135,.074,18),S.carbon?trim:alu,0,-.006,-.03);for(const s of LR)bolt(g,s*.037,-.006,-.03,[s,0,0],.0075,steel,hole);
    sweep_(g,[{p:[.044,-.012,-.03],w:.004,h:.011},{p:[.045,.03,-.036],w:.004,h:.009},{p:[.041,.088,-.032],w:.004,h:.0105},{p:[.041,.102,-.028],w:.003,h:.007}],hi?dark:black,{n:3});
    A(g,new THREE.TorusGeometry(.0345,.0042,10,36).rotateX(PI/2),S.carbon?trim:alu,0,.012,0);
  });
  if(st==='tube'){RK.rod(F,P(s0+.05),P(top1),sr,satin,28);RK.rod(F,P(mid(.24)),P(mid(.62)),sr+.0025,accent,28);for(const t of[.24,.62])RK.rod(F,P(mid(t)-.003),P(mid(t)+.003),sr+.004,trim,28)}
  if(st==='aero'||st==='race'){const mt=st==='race'?carbon:accent;
    sweep_(F,[{p:P(s0+.045).toArray(),w:.024*K,h:.03*K},{p:P(mid(.35)).toArray(),w:.02*K,h:.036*K},{p:P(mid(.72)).toArray(),w:.0185*K,h:.031*K},{p:P(top1).toArray(),w:.024*K,h:.022*K}],mt,{n:st==='race'?3.2:2.8,sides:26,seg:30});
    along(mid(.5),g=>{g.scale.set(K,1,K);const h=(top1-s0)*.29;for(const s of LR)A(g,RK.rbox(.003,h*2,.012,.0014,1),st==='race'?trim:satin,s*.0195,0,.002)})}
  if(st==='square'){const h=top1-s0-.05;
    sweep_(F,[{p:P(s0+.045).toArray(),w:.026*K,h:.028*K},{p:P(mid(.5)).toArray(),w:.022*K,h:.025*K},{p:P(top1).toArray(),w:.024*K,h:.023*K}],dark,{n:7,sides:32,seg:20});
    along(mid(.47),g=>{g.scale.set(K,1,K);A(g,crease(ext(poly([[-.017,-h*.36],[.017,-h*.36],[.0125,h*.33],[-.0125,h*.33]],.006),.007,.002)),accent,0,0,.0265);for(const y of[-h*.31,h*.28])bolt(g,0,y,.03,[0,0,1],.0042,steel,hole);
      for(const s of LR)for(let i=0;i<4;i++)A(g,RK.rbox(.002,.03,.011,.0009,1),hole,s*.0228,-h*.18+i*.052,0)})}
  if(st==='twin'){for(const s of LR){RK.rod(F,P(s0+.05).add(V(s*.036*K,0,0)),P(top1).add(V(s*.036*K,0,0)),sr,S.carbon?dark:satin,22);RK.rod(F,P(mid(.86)).add(V(s*.036*K,0,0)),P(mid(.93)).add(V(s*.036*K,0,0)),sr+.003,trim,22)}
    for(const t of[.1,.93])along(mid(t),g=>{g.scale.set(K,1,K);slabIn(g,[[.052,.018],[.052,-.018],[-.052,-.018],[-.052,.018]],.024,t<.5?dark:accent,0,.012,{b:.004});for(const s of LR)bolt(g,s*.036,.0,.0172,[0,0,1],.0045,steel,hole)});
    along(mid(.52),g=>{g.scale.set(K,1,K);const h=(top1-s0)*.25;{A(g,crease(ext(poly([[-.018,-h],[.018,-h],[.014,h],[-.014,h]],.007),.012,.003)),accent,0,0,.004);for(let i=0;i<5;i++)A(g,RK.rbox(.02,.0035,.014,.001,1),i%2?trim:dark,0,-h*.5+i*.02,.005)}})}

  /* --- guidon --- */
  const bt=S.bars,rise={flat:.004,rise:.03,clean:.012,mx:.055,wide:.028,race:-.004}[bt],back={flat:.03,rise:.035,clean:.05,mx:.03,wide:.03,race:.055}[bt],gy=barY+rise,gz=barZ-back,bm=bt==='clean'?accent:bt==='mx'||bt==='wide'?(bt==='mx'?trim:dark):satin,br=bt==='wide'||bt==='mx'||bt==='race'?.0145*Kb:.0125;
  const gripX=s=>s*(hw-.062);
  if(bt==='clean')sweep_(F,[-1,-.62,-.25,0,.25,.62,1].map(k=>({p:[k*hw,k===0?barY+.004:Math.abs(k)<.3?barY+.008:gy,Math.abs(k)<.3?barZ+.004:lerp(barZ,gz,Math.abs(k))],w:Math.abs(k)>.6?.0125:.02,h:Math.abs(k)>.6?.0125:.0145})),bm,{seg:50,sides:18,ref:[0,0,1]});
  else A(F,RK.tube([[-hw,gy,gz],[-hw*.62,gy,lerp(barZ,gz,.6)],[-hw*.3,lerp(barY,gy,.55),barZ-.002],[-.045,barY,barZ],[.045,barY,barZ],[hw*.3,lerp(barY,gy,.55),barZ-.002],[hw*.62,gy,lerp(barZ,gz,.6)],[hw,gy,gz]],br,{seg:64,radial:16}),bm,0,0,0);
  if(bt==='mx'||bt==='wide'){const y=gy-.002,x=hw*(bt==='mx'?.5:.44);RK.rod(F,[-x,y,barZ-.006],[x,y,barZ-.006],.0065,bt==='mx'?trim:dark,14);for(const s of LR)A(F,cylX(.0125,.02,14),satin,s*x,y,barZ-.006);if(bt==='mx'){const m=A(F,RK.rbox(.11,.03,.03,.013,3),satin,0,y,barZ-.004);void m}}
  along(barY,g=>{g.scale.set(K,1.05,K);const W2=st==='twin'?.108:.062;A(g,RK.rbox(W2,.036,.042,.011,3),satin,0,-.004,0);A(g,RK.rbox(W2*.86,.03,.014,.005,2),dark,0,-.003,.021);for(const s of LR)for(const y of[-.011,.007])bolt(g,s*W2*.34,y-.002,.028,[0,0,1],.0034,steel,hole)});
  const sw={tube:.0245,aero:.0235,square:.0265,twin:.054,race:.0235}[st]*K,JF=[-.036*K,s0+.03,axisZ(s0+.03)+.022*K]; /* passage des durites le long de la potence, raccord avant */
  const gprof=[];for(let i=0;i<=24;i++){const t=i/24;gprof.push([.0168+(i%2?.0016:0)+.0012*Math.sin(t*PI)+(i<2?.0045:0),-.058+t*.116])}
  const hc=[black,RK.M.std(0x23262a,.4,.6),RK.M.std(0x23262a,.4,.6),trim][L.brake];
  for(const s of LR){
    A(F,RK.lathe([[0,-.058],...gprof,[0,.058]],20).rotateZ(-PI/2*s),rub,gripX(s),gy,gz+(s*0));A(F,cylX(.0185,.01,18),hi||id==='g3'?trim:dark,s*(hw+.001),gy,gz);A(F,cylX(.0178,.007,18),dark,s*(hw-.123),gy,lerp(gz,barZ,.12));
    /* leviers : simple, puis maître-cylindre, bocal, levier de couleur */
    const lx=s*(hw-.148),lz=lerp(gz,barZ,.18),l3=L.brake;
    A(F,RK.rbox(.026,.031,.034,.008,2),black,lx,gy,lz);
    sweep_(F,[{p:[lx+s*.004,gy-.006,lz+.024],w:.0075,h:.0055},{p:[lx+s*.03,gy-.008,lz+.044],w:.0062,h:.0045},{p:[lx+s*.085,gy-.01,lz+.045],w:.006,h:.004},{p:[s*(hw-.012),gy-.013,lz+.049],w:.0068,h:.0048},{p:[s*(hw-.004),gy-.013,lz+.052],w:.006,h:.006}],l3>=3?trim:l3?alu:satin,{n:3,ref:[0,0,1]});
    if(l3){RK.rod(F,[lx-s*.03,gy+.002,lz+.022],[lx+s*.014,gy-.002,lz+.024],.0088,hc,16);RK.rod(F,[lx-s*.034,gy+.002,lz+.022],[lx-s*.028,gy+.002,lz+.022],.0068,trim,6)}
    if(l3){sweep_(F,[{p:[lx-s*.03,gy+.0145,lz+.02],w:.0105,h:.005},{p:[lx-s*.008,gy+.017,lz+.022],w:.0135,h:.008},{p:[lx+s*.016,gy+.015,lz+.021],w:.0105,h:.005}],black,{n:3.4,ref:[0,0,1]}); /* bocal plat, fondu dans le maître-cylindre */
      A(F,RK.rbox(.03,.0022,.017,.001,1),l3===3?trim:alu,lx-s*.008,gy+.0252,lz+.022)}
    const hm2=l3?braid:rub,hr=l3?.0032:.0026;
    hose(F,[[lx-s*.034,gy+.002,lz+.022],[lx-s*.075,gy-.002,barZ+.045],[s*.05,barY-.045,barZ+.05],[s*(sw+.004),mid(.86),axisZ(mid(.86))+.006],[s*sw,mid(.6),axisZ(mid(.6))],[s*sw,mid(.2),axisZ(mid(.2))],s<0?JF:[.034,head1+.05,axisZ(head1)-.046*K]],hr,hm2,60);
    for(const t of[.3,.72])A(F,RK.rbox(.009,.012,.012,.003,1),black,s*sw,mid(t),axisZ(mid(t)));
  }
  /* commodos : gâchette à droite, boutons à gauche */
  { const x=hw-.176,z=lerp(gz,barZ,.24);A(F,RK.rbox(.028,.034,.036,.009,2),black,x,gy,z);sweep_(F,[{p:[x+.01,gy-.012,z-.016],w:.006,h:.004},{p:[x+.026,gy-.024,z-.03],w:.009,h:.004},{p:[x+.04,gy-.028,z-.034],w:.008,h:.0035}],hi?trim:accent,{ref:[0,0,1]});
    A(F,RK.rbox(.034,.036,.032,.009,2),black,-x,gy,z);A(F,cylX(.005,.004,12).rotateZ(PI/2).rotateX(PI/2),red,-x-.007,gy+.008,z-.0175);A(F,RK.rbox(.012,.006,.004,.0015,1),amber,-x+.002,gy-.004,z-.0165);A(F,cylX(.0045,.004,12).rotateY(PI/2),alu,-x+.008,gy+.009,z-.0175) }
  if(id==='g2')along(barY,g=>{A(g,new THREE.SphereGeometry(.017,20,10,0,TAU,0,PI/2),chrome,.075,.018,0);A(g,new THREE.CylinderGeometry(.018,.018,.004,20),black,.075,.016,0)});
  if(S.signals)for(const s of LR){const x=s*(hw+.012);A(F,RK.rbox(.018,.016,.022,.006,2),black,x,gy,gz);A(F,RK.rbox(.008,.012,.026,.0035,1),amber,x+s*.007,gy,gz+.001,0,0,0,NS)}
  if(bt==='mx')for(const s of LR){ /* protège-mains */
    sweep_(F,[{p:[s*(hw+.006),gy+.004,gz+.004],w:.008,h:.004},{p:[s*(hw-.004),gy+.006,gz+.062],w:.014,h:.0045},{p:[s*(hw-.055),gy+.008,gz+.102],w:.022,h:.0045},{p:[s*(hw-.12),gy+.004,gz+.104],w:.019,h:.0045},{p:[s*(hw-.16),gy-.004,gz+.086],w:.009,h:.0045}],accent,{n:3,seg:26,ref:[0,1,0]});
    RK.rod(F,[s*(hw-.15),gy-.004,gz+.09],[s*(hw-.165),gy-.002,barZ-.01],.006,dark,10)}

  /* --- éclairage avant --- */
  const lamp=(par,x,y,z,r,ring)=>{const g=new THREE.Group();g.position.set(x,y,z);par.add(g);A(g,RK.lathe([[0,-r*.95],[r*.55,-r*.9],[r*.95,-r*.35],[r*1.12,0],[r*1.12,r*.34],[r*1.02,r*.4]],30).rotateX(PI/2),black,0,0,0);A(g,new THREE.TorusGeometry(r*1.06,r*.085,10,36),ring,0,0,r*.36);
    A(g,RK.lathe([[r*.18,-r*.3],[r*.6,-r*.1],[r*.98,r*.3]],28).rotateX(PI/2),M.chrome({roughness:.16,side:THREE.DoubleSide}),0,0,0);A(g,new THREE.SphereGeometry(r*.42,18,12),white,0,0,0,0,0,0,NS);A(g,new THREE.TorusGeometry(r*.8,r*.05,8,36),white,0,0,r*.24,0,0,0,NS);
    A(g,new THREE.SphereGeometry(r*1.5,26,8,0,TAU,0,.74).rotateX(PI/2).translate(0,0,-r*.76),lens,0,0,0,0,0,0,NS);return g};
  const lt=S.light,ly=barY-.12-.012*K;
  if(lt==='puck')along(ly,g=>{g.scale.setScalar(K);A(g,RK.rbox(.03,.026,.045,.008,2),satin,0,0,.03);lamp(g,0,0,.066,.027,trim).rotation.x=.17});
  if(lt==='shroud'||lt==='slit')along(ly-.03,g=>{ /* optique verticale noyée dans la potence */
    const h=lt==='slit'?.085:.05,w=lt==='slit'?.011:.02;A(g,crease(ext(poly([[-w-.008,-h-.01],[w+.008,-h-.01],[w+.01,h],[0,h+.02],[-w-.01,h]],.01),.02,.006)),black,0,0,.036);
    for(let i=0;i<(lt==='slit'?7:3);i++){const n=lt==='slit'?7:3,y=lerp(-h+.008,h-.012,i/(n-1));A(g,RK.rbox(w*1.5,h*2/n*.62,.006,.002,1),white,0,y,.0455,0,0,0,NS)}});
  if(lt==='duo'||lt==='guard')along(ly,g=>{g.scale.setScalar(K);for(const s of LR){A(g,RK.rbox(.05,.012,.02,.004,1),satin,s*.03,0,.03);lamp(g,s*.047,0,.062,.0295,lt==='guard'?dark:trim).rotation.x=.17}
    if(lt==='guard'){A(g,RK.rbox(.2,.074,.036,.017,3),satin,0,0,.044);A(g,RK.rbox(.15,.006,.034,.003,1),accent,0,.039,.05); /* bloc optique, deux barreaux au ras des verres */
      for(const y of[-.0135,.0135])hose(g,[[-.095,y,.05],[-.088,y,.078],[-.05,y,.0835],[.05,y,.0835],[.088,y,.078],[.095,y,.05]],.0025,dark,30)}});
  if(lt==='bar')along(ly,g=>{g.scale.setScalar(K);A(g,RK.rbox(.05,.03,.04,.008,2),satin,0,0,.03);const o=[[-.098,.014],[-.07,.03],[.07,.03],[.098,.014],[.074,-.024],[.02,-.03],[-.02,-.03],[-.074,-.024]];A(g,crease(ext(poly(o,.009),.036,.009)),accent,0,0,.055);A(g,crease(ext(poly(o.map(p=>[p[0]*.88,p[1]*.8]),.007),.01,.002)),black,0,0,.0715);
    for(let i=0;i<6;i++){const x=(i-2.5)*.024;A(g,RK.rbox(.0195,.0105,.004,.002,1),white,x,-.001,.0762,0,0,0,NS)}A(g,RK.rbox(.128,.0028,.004,.001,1),white,0,.0135,.0762,0,0,0,NS);for(const s of LR)A(g,RK.rbox(.03,.0035,.004,.001,1),glow,s*.05,-.0165,.0765,0,0,s*.2,NS)});
  if(lt==='fly'||lt==='mask')along(ly,g=>{ /* optique de roadster : deux facettes en V, verre noir, feux de jour fins, petite casquette */
    const big=lt==='mask',glass=M.paint(0x050608,{metalness:.2,roughness:.08}),drl=S.led>1?glow:white,tint=new THREE.MeshPhysicalMaterial({color:0x101316,transparent:true,opacity:.62,roughness:.05,clearcoat:1,envMap:RK.ENV,side:THREE.DoubleSide,depthWrite:false});
    g.scale.setScalar(K*(big?.94:.9));A(g,RK.rbox(st==='twin'?.09:.05,.034,.04,.008,2),satin,0,0,.026);
    for(const s of LR){const h=new THREE.Group();h.position.set(0,0,.016);h.rotation.set(-.1,s*.34,0,'YXZ');g.add(h);const m=a=>a.map(p=>[p[0]*s,p[1]]),shp=(a,q)=>poly(m(a),q);
      A(h,crease(ext(shp([[-.02,.031,.002],[.05,.034],[.108,.022],[.084,-.006],[.036,-.028],[-.02,-.036,.002]],.012),.036,.005)),accent,0,0,.036);
      A(h,crease(ext(shp([[.004,.0165],[.052,.0205],[.093,.0135],[.074,-.0055],[.034,-.0185],[.004,-.0225]],.006),.006,.0015)),glass,0,0,.0538);
      hose(h,[[s*.0085,.0118,.0572],[s*.03,.0142,.0572],[s*.053,.0158,.0572],[s*.084,.0095,.0572]],.0015,drl,18).castShadow=false; /* feu de jour en sourcil, puis barrettes de lentilles */
      for(let i=0;i<(big?4:3);i++){const x=.016+i*(big?.0142:.0165),c=[[x,.0062],[x+(big?.011:.013),.0072],[x+(big?.0085:.0105),-.0058+i*.0022],[x-.002,-.0078+i*.0022]];A(h,crease(ext(shp(c,.0016),.0024,.0007)),white,0,0,.0572,0,0,0,NS)}
      const w=A(h,ext(shp([[-.01,0],[.078,-.008],[.052,.046],[-.01,.062]],.012),.0025,.0008),tint,0,.03,.042,-.62,0,0,NS);w.renderOrder=3}});

  /* --- écran --- */
  const lx=L.screen,scr=new THREE.Group(),sy=barY+(bt==='mx'?.092:.036)+(lx>1?.012:0);scr.position.set(0,sy,axisZ(barY)+(bt==='mx'?-.012:lx>1?.012:.004));scr.rotation.set(.95,PI,0);F.add(scr); /* local : X droite, Y haut, +Z vers le pilote */
  const display=document.createElement('canvas');display.width=lx?512:256;display.height=lx?[0,304,276,256][lx]:256;const dg=display.getContext('2d'),displayTexture=new THREE.CanvasTexture(display);displayTexture.colorSpace=THREE.SRGBColorSpace;displayTexture.anisotropy=4;
  const dm=new THREE.MeshBasicMaterial({map:displayTexture,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});let sg;
  A(scr,RK.rbox(.03,.03,.034,.008,2),satin,0,-.004,-.022);
  if(lx===0){A(scr,RK.lathe([[0,-.012],[.026,-.012],[.031,-.006],[.031,.004],[.028,.007],[.0,.007]],32).rotateX(PI/2),black,0,0,0);A(scr,new THREE.TorusGeometry(.0285,.0018,8,36),alu,0,0,.0068);sg=new THREE.CircleGeometry(.0268,32).translate(0,0,.0076)}
  const bend=(g,k)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+p.getX(i)*p.getX(i)*k);g.computeVertexNormals();return g};
  /* dalle à coins ronds, découpée en tranches pour pouvoir se cintrer */
  const slate=(w,h,th,q,mat,k,z,y)=>{const n=22,pos=[],idx=[],lay=[[1,-th/2],[1,th/2-.0014],[.985,th/2]],hh=x=>{const e=Math.max(0,Math.abs(x)-(w/2-q));return h/2-q+Math.sqrt(Math.max(0,q*q-e*e))};
    const X=[];for(let i=0;i<=n;i++)X.push(-Math.cos(i/n*PI)*w/2);for(const [f,zz] of lay)for(const x of X){const e=hh(x);pos.push(x*f,e*f,zz,x*f,-e*f,zz)}
    const N=(n+1)*2;for(let i=0;i<n;i++){const a=i*2;for(let l=0;l<2;l++){const o=l*N,t=o+N;idx.push(o+a,t+a,o+a+2,o+a+2,t+a,t+a+2,o+a+1,o+a+3,t+a+1,o+a+3,t+a+3,t+a+1)}const f=2*N;idx.push(f+a,f+a+1,f+a+2,f+a+2,f+a+1,f+a+3,a,a+2,a+1,a+2,a+3,a+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);bend(g,k||0);return A(scr,crease(g,30),mat,0,y||0,z||0)};
  const cradle=w=>sweep_(scr,[{p:[-w,0,-.009],w:.012,h:.003},{p:[0,-.002,-.014],w:.02,h:.007},{p:[w,0,-.009],w:.012,h:.003}],satin,{n:3,ref:[0,1,0]});
  if(lx===1){slate(.09,.06,.009,.009,black);slate(.0925,.0625,.004,.01,alu,0,-.002);cradle(.028);sg=new THREE.PlaneGeometry(.08,.0475).translate(0,.0,.0052)}
  if(lx===2){slate(.124,.068,.01,.011,black);slate(.127,.071,.004,.012,dark,0,-.002);cradle(.04);sg=new THREE.PlaneGeometry(.108,.0582).translate(0,0,.0057);
    A(scr,crease(ext(poly([[-.058,0],[-.05,.02],[.05,.02],[.058,0]],.007),.0028,.001)),S.carbon?carbon:black,0,.0345,.003,PI/2-.16)}
  if(lx===3){slate(.17,.082,.009,.014,black,1.35);slate(.1735,.0855,.004,.0155,alu,1.35,-.0025);cradle(.056);sg=bend(new THREE.PlaneGeometry(.152,.0709,24,1).translate(0,-.0012,.0052),1.35);
    /* alerte patrouille : liseré rouge et bleu noyé dans le bord haut */
    for(const s of LR)A(scr,bend(new THREE.BoxGeometry(.05,.0022,.0016,10,1,1).translate(s*.03,.0378,.0048),1.35).toNonIndexed(),s<0?red:blue,0,0,0,0,0,0,NS)}
  const displayMesh=new THREE.Mesh(sg,dm);scr.add(displayMesh);displayMesh.userData.keep=1;
  if(lx>=2)along(ly-(lt==='mask'||lt==='fly'?.072:lt==='slit'||lt==='shroud'?.15:.062)*K,g=>{ /* radar : barrette de verre au ras de la potence */
    g.scale.setScalar(K);A(g,RK.rbox(.046,.014,.014,.006,3),black,0,0,.027);A(g,RK.rbox(.038,.007,.003,.0014,1),M.paint(0x06080c,{metalness:.2,roughness:.06}),0,0,.0338);A(g,RK.rbox(.003,.003,.002,.0008,1),blue,.0135,0,.0352,0,0,0,NS)});
  function drawScreen(o){
    o=o||{};const v=Math.round(o.speed||0),bat=o.bat==null?.82:o.bat,w=display.width,h=display.height,g=dg,c=hex(S.trim);g.setTransform(1,0,0,1,0,0);g.textAlign='center';g.textBaseline='middle';
    if(lx===0){g.fillStyle='#a9b7a4';g.fillRect(0,0,w,h);g.fillStyle='#10170f';g.font='bold 104px monospace';g.fillText(String(v),128,116);g.font='bold 30px monospace';g.fillText('km/h',128,188);for(let i=0;i<5;i++)if(i<Math.ceil(bat*5))g.fillRect(78+i*21,40,16,16)}
    else{const vm=o.vmax||120;g.fillStyle='#05080c';g.fillRect(0,0,w,h);
      if(lx===1){g.fillStyle=c;g.fillRect(0,0,w,10);g.fillStyle='#fff';g.font='900 168px Arial';g.fillText(String(v),256,142);g.fillStyle='#9fb0bd';g.font='700 38px Arial';g.fillText('km/h',256,244);g.fillStyle='#22303a';g.fillRect(24,276,464,14);g.fillStyle='#4dff8e';g.fillRect(24,276,464*bat,14)}
      if(lx===2){g.lineWidth=24;g.strokeStyle='#1c2731';g.beginPath();g.arc(170,150,112,PI*.8,PI*2.2);g.stroke();g.strokeStyle=c;g.beginPath();g.arc(170,150,112,PI*.8,PI*(.8+1.4*clamp(v/vm,.02,1)));g.stroke();g.fillStyle='#fff';g.font='900 104px Arial';g.fillText(String(v),170,146);g.fillStyle='#9fb0bd';g.font='700 28px Arial';g.fillText('km/h',170,214);
        g.save();g.translate(400,132);g.strokeStyle='#2c5a78';g.lineWidth=3;for(const r of[30,58,86]){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}g.fillStyle='rgba(47,139,255,.35)';g.beginPath();g.moveTo(0,0);g.arc(0,0,86,-2,-1.2);g.fill();g.fillStyle='#ff4040';g.beginPath();g.arc(-28,-46,8,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(0,-11);g.lineTo(8,9);g.lineTo(-8,9);g.fill();g.restore();g.fillStyle='#22303a';g.fillRect(316,240,168,12);g.fillStyle='#4dff8e';g.fillRect(316,240,168*bat,12)}
      if(lx===3){g.fillStyle='#0b1218';g.fillRect(0,0,150,h);g.fillRect(w-150,0,150,h);for(let i=0;i<24;i++){const on=i/24<clamp(v/vm,.02,1);g.fillStyle=on?(i>18?'#ff4040':c):'#1b2630';g.fillRect(12+i*20.4,12,15,26)}
        g.fillStyle='#fff';g.font='900 132px Arial';g.fillText(String(v),256,128);g.fillStyle='#9fb0bd';g.font='700 28px Arial';g.fillText('km/h',256,212);g.fillStyle='#4dff8e';g.font='800 40px Arial';g.fillText(Math.round(bat*100)+'%',75,92);g.fillStyle='#22303a';g.fillRect(20,122,110,12);g.fillStyle='#4dff8e';g.fillRect(20,122,110*bat,12);g.fillStyle=c;g.font='italic 900 34px Arial';g.fillText(S.short,75,180);
        g.fillStyle='#8ea0ad';g.font='700 24px Arial';g.fillText('POLICE',w-75,92);g.fillStyle=o.alert?'#e5323a':'#1b2a35';g.fillRect(w-132,116,114,44);g.fillStyle=o.alert?'#fff':'#6d8494';g.font='800 25px Arial';g.fillText(o.alert?'ALERTE':'RAS',w-75,139)}
    }displayTexture.needsUpdate=true}
  drawScreen({speed:0});

  /* --- batterie --- */
  /* coque par anneaux : chaque anneau est le contour du plateau, réduit ; [échelle, recul, y] */
  const hull=(rings,mat)=>{const Q=rings.map(([k,c,y])=>poly(outline(k,c),.03).getPoints(5).map(p=>[p.x,y,p.y])),n=Math.min(...Q.map(q=>q.length)),pos=[],idx=[],uv=[];for(const q of Q)for(let i=0;i<n;i++){pos.push(...q[i]);uv.push(q[i][0]*14,q[i][2]*8)}
    let ar=0;for(let i=0;i<n;i++){const a=Q[0][i],b=Q[0][(i+1)%n];ar+=a[0]*b[2]-b[0]*a[2]}const T=(a,b,c)=>ar>0?idx.push(a,b,c):idx.push(a,c,b);
    for(let j=0;j<Q.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;T(a,b,a+n);T(b,b+n,a+n)}
    const o=(Q.length-1)*n,c=pos.length/3;pos.push(0,rings[rings.length-1][2],(z0+z1)/2);uv.push(0,0);for(let i=0;i<n;i++)T(o+i,o+(i+1)%n,c);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return A(B,crease(g,32),mat,0,0,0)};
  const half=z=>{const t=clamp((z1-z)/dz,0,1),q=OUTLINE[S.deck];for(let i=1;i<q.length;i++)if(t<=q[i][1])return hw2*lerp(q[i-1][0],q[i][0],(t-q[i-1][1])/(q[i][1]-q[i-1][1]||1));return hw2*q[q.length-1][0]};
  if(bel){const k0=S.deck==='mono'?.86:S.deck==='forged'?1.0:.95,yt=bot+(S.deck==='mono'?.012:.003),d=bel,lv=L.battery;
    hull([[k0,.004,yt],[k0,.006,bot-d*.3],[k0*.965,.014,bot-d*.56],[k0*.84,.04,bot-d*.94],[k0*.8,.05,bot-d]],S.deck==='race'||S.deck==='mono'||S.deck==='slim'||S.deck==='taper'?accent:shell);
    slab(B,outline(k0*1.006,.002),lv===3?.0042:.003,lv===3?glow:S.carbon?trim:alu,bot-d*.16,{b:.0008,r:.03}).castShadow=false;
    if(lv>=2)for(const s of LR){const y=bot-d*.42,led=M.glow(0x4dff8e,1.5),off=M.std(0x18301f,.5,0),n=lv===3?8:5;
      for(let i=0;i<n;i++){const z=zM+(i-(n-1)/2)*.0145;A(B,RK.rbox(.003,.0042,.0105,.001,1),i<n-1?led:off,s*(half(z)*k0*.985+.0012),y,z,0,0,0,NS)}
      for(const e of LR)for(let i=0;i<4;i++){const z=zM+e*(.105+i*.016);A(B,RK.rbox(.005,d*.34,.0065,.0015,1),hole,s*half(z)*k0*.985,y,z,-.42)}}}

  /* --- contrôleur : nervures de refroidissement sur le dos du col, dans sa courbe --- */
  if(L.motor>=1){const hn=(nb==='mono'?.03:nb==='tube'?.024:.02)*Kb,wn=(nb==='tube'?.0062:.0085)*K;
    for(let i=-2;i<=2;i++){const dr=Math.abs(i)===2&&nb!=='plates'&&nb!=='forged'?.0045:0,pt=(a,r,h)=>({p:[i*wn,pol(a,R0+r+hn-dr)[1],pol(a,R0+r+hn-dr)[2]],w:.0016,h}),c=Math.abs(i)*.04;
      sweep_(B,[pt(2.8-c,.084,.001),pt(2.66,.092,.0055),pt(2.48,.1,.0065),pt(2.34,.105,.0055),pt(2.24+c,.108,.001)],L.motor>=3?trim:alu,{n:4,sides:8,seg:22})}}

  /* --- roues --- */
  const wheels=[],xd=WH/2+.0035,brakeR=rimR*[.86,.94,1.02,1.05][L.brake]*(L.tires===3?1/1.12*1.04:1);
  for(const [z,front,par,holder] of[[zf,true,F,F],[zr,false,body,B]]){
    const w=new THREE.Group();w.position.set(0,R,z);w.userData.r=R;par.add(w);wheels.push(w);const motor=!front||hi,big=L.motor>=2&&motor;
    /* pneu */
    const kind=L.tires===1?'road':L.tires===3?'sport':L.tires===2?(S.tread==='knobby'?'knobby':'road'):S.tread,tg=tire(R,W,rimR,{round:L.tires===3||S.tread==='sport'?.95:.6,seg:60});
    A(w,tg,RK.tireMat(kind==='knobby'?'scooter':kind,tg),0,0,0);
    if(kind==='knobby'||L.tires===2){const n=L.tires===2&&S.tread!=='knobby'?34:30,kn=RK.rbox(W*.2,R*.075,R*.13,.0022,1),ks=RK.rbox(W*.15,R*.07,R*.11,.0022,1),rows=S.tread==='knobby'?[[-.17,0],[.17,.5]]:[];
      for(let i=0;i<n;i++){for(const [x,o] of rows){const a=(i+o)/n*TAU,m=A(w,kn,rub,x*W,Math.sin(a)*(R-.0005),Math.cos(a)*(R-.0005));m.rotation.x=PI/2-a}for(const s of LR){const a=(i+.25+(s>0?.5:0))/n*TAU,r=R*.965-W*.02,m=A(w,ks,rub,s*W*.43,Math.sin(a)*r,Math.cos(a)*r);m.rotation.set(PI/2-a,0,s*-.55,'XYZ')}}}
    if(L.tires){const h=R-rimR,txt=['','TUBELESS  ROUTE','TUBELESS  RENFORCÉ','GRIP 11"  SOFT'][L.tires],m=decalMat(sideTex(txt,'#a7adb2'));m.side=THREE.DoubleSide;
      for(const s of LR){const g=RK.lathe([[rimR+h*.34,s*(W*.489+.0012)],[rimR+h*.5,s*(W*.5+.0012)],[rimR+h*.66,s*(W*.491+.0012)]],60).rotateZ(-PI/2);if(s>0){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i))}A(w,g,m,0,0,0,0,0,0,NS)}
      if(L.tires===3)for(const s of LR)A(w,new THREE.TorusGeometry(rimR+h*.13,.0015,8,60).rotateY(PI/2),trim,s*W*.47,0,0);
      if(L.tires===2)for(const s of LR)for(let i=0;i<36;i++){const a=i/36*TAU,r=rimR+h*.2;A(w,RK.rbox(.003,h*.16,.005,.001,1),rub,s*W*.473,Math.sin(a)*r,Math.cos(a)*r).rotation.x=PI/2-a}
      RK.rod(w,[W*.16,-rimR*.9,0],[W*.42,-rimR*.62,0],.0032,L.tires===3?trim:steel,10)}
    /* jante */
    const rm=rimR*(motor?(big?.68:hi?.62:.56):.3),ri=motor?(big?.735:hi?.68:.63):.36;
    A(w,faceX(rimShape(rimR,S.rim,ri),W*.5,.003,10),rimMat,0,0,0);
    A(w,RK.lathe([[rimR*.84,-W*.24],[rimR*.86,-W*.36],[rimR*.95,-W*.41],[rimR*1.02,-W*.43],[rimR*1.02,-W*.39],[rimR*.99,0],[rimR*1.02,W*.39],[rimR*1.02,W*.43],[rimR*.95,W*.41],[rimR*.86,W*.36],[rimR*.84,W*.24]],60).rotateZ(-PI/2),rimMat,0,0,0);
    for(const s of LR)A(w,new THREE.TorusGeometry(rimR*.99,.0026,8,60).rotateY(PI/2),S.trim&&(hi||id==='s1pro')?trim:alu,s*W*.425,0,0);
    /* moyeu ou moteur */
    if(motor){
      A(w,RK.lathe([[0,-W*.4],[rm*.86,-W*.4],[rm*.97,-W*.36],[rm,-W*.3],[rm,W*.3],[rm*.97,W*.36],[rm*.86,W*.4],[0,W*.4]],44).rotateZ(-PI/2),big?dark:black,0,0,0);
      for(const s of LR){const x=s*W*.4;
        if(big||hi){ /* flasque usiné : fond noir, voile ajouré, moyeu */
          A(w,cylX(rm*.84,.003,40),black,x,0,0);A(w,faceX(rimShape(rm*.86,big?'blade':'star',.4),.007,.0018,10),big?alu:dark,x+s*.0035,0,0);A(w,cylX(rm*.34,.013,30),dark,x+s*.004,0,0);A(w,new THREE.TorusGeometry(rm*.3,.0016,8,36).rotateY(PI/2),L.motor>=3||hi?trim:alu,x+s*.0105,0,0)}
        else{A(w,cylX(rm*.8,.005,36),dark,x,0,0);A(w,cylX(rm*.42,.012,28),satin,x+s*.003,0,0)}
        for(let k=0;k<6;k++){const a=(k+.5)/6*TAU,q=big||hi?.79:.64;bolt(w,x+s*(big||hi?.006:.0022),Math.sin(a)*rm*q,Math.cos(a)*rm*q,[s,0,0],.003,steel,hole)}
        if(big)for(let k=0;k<30;k++){const a=(k+.5)/30*TAU;A(w,RK.rbox(W*.05,rm*.11,.0028,.0009,1),dark,s*W*.36,Math.sin(a)*rm*.965,Math.cos(a)*rm*.965).rotation.x=PI/2-a}
        if(L.motor>=3)A(w,new THREE.TorusGeometry(rm*.905,.0017,8,56).rotateY(PI/2),glow,x+s*.0012,0,0,0,0,0,NS)}
    }else{A(w,RK.lathe([[0,-W*.44],[rm*.7,-W*.44],[rm*.85,-W*.36],[rm*.75,-W*.1],[rm*.75,W*.1],[rm*.85,W*.36],[rm*.7,W*.44],[0,W*.44]],28).rotateZ(-PI/2),rimMat,0,0,0);for(const s of LR)A(w,cylX(rm*.5,.01,20),dark,s*W*.45,0,0)}
    A(w,cylX(.0085*Kb,2*(front?fx:ax),14),steel,0,0,0);
    /* câble de phase, à l'arrière */
    if(motor&&!front)hose(B,[[ax-.004,R-.012,zr+.012],[ax+.011*K,R-.03,zr+.04],[ax+.01*K,lerp(R,deckY,.6)-.034,lerp(zr,z0,.62)],[ax-.004,deckY-.012,z0+.03]],big?.0048:.0036,big?braid:rub,24);
    if(motor&&front)hose(F,[[fx-.006,R+.01,zf-.01],[fx+.014*K,R+.05,zf-.045*K],[fx+.006,lerp(R,crownY,.6),axisZ(lerp(R,crownY,.6))-.045],[fx*.6,crownY-.01,zc-.045]],big?.0048:.0036,big?braid:rub,26);

    /* --- frein --- */
    const l=L.brake,rd=brakeR,dual=l>=2&&front&&(id==='g4'||id==='g5'||id==='g6');
    for(const s of dual?[-1,1]:[-1]){
      const x=s*xd;
      A(w,cylX(rimR*.32,Math.max(.006,xd-W*.4),24),dark,s*(xd+W*.4)/2,0,0);
      if(l===0){const d=new THREE.Shape();d.absarc(0,0,rd,0,TAU,false);d.holes.push(circle(0,0,rd*.68));A(w,faceX(d,.0028,.0006,30),steel,x,0,0)}
      if(l===1){const d=new THREE.Shape();d.absarc(0,0,rd,0,TAU,false);d.holes.push(circle(0,0,rd*.66));drill(d,rd*.76,14,rd*.034);drill(d,rd*.89,14,rd*.034,.5);A(w,faceX(d,.003,.0005,16),steel,x,0,0)}
      if(l===2){const d=petal(rd,10,.032);d.holes.push(circle(0,0,rd*.64));drill(d,rd*.74,20,rd*.03);drill(d,rd*.87,20,rd*.036,.5);A(w,faceX(d,.0036,.0006,10),steel,x,0,0)}
      if(l===3){const d=petal(rd,12,.036);d.holes.push(circle(0,0,rd*.7));drill(d,rd*.79,24,rd*.027);drill(d,rd*.9,24,rd*.03,.5);A(w,faceX(d,.004,.0007,10),steel,x,0,0);for(let k=0;k<8;k++){const a=k/8*TAU;A(w,cylX(.0044,.0085,12),gold,x,Math.sin(a)*rd*.68,Math.cos(a)*rd*.68)}
        const t=gear(rd*.46,30,rd*.045);t.holes.push(circle(0,0,rd*.36));A(w,faceX(t,.0024,0,4),steel,x+s*.0052,0,0)}
      { /* araignée du disque */
        const n=l>=3?8:l===2?6:5,o=l>=3?.7:l===0?.72:.69,sp=new THREE.Shape(),c=[];for(let k=0;k<n;k++){const a=k/n*TAU,q=.5*TAU/n;c.push([rd*o*Math.cos(a-.065),rd*o*Math.sin(a-.065)],[rd*o*Math.cos(a+.065),rd*o*Math.sin(a+.065)],[rd*.36*Math.cos(a+q),rd*.36*Math.sin(a+q)])}void sp;const q=poly(c,.004);q.holes.push(circle(0,0,rimR*.16));A(w,faceX(q,.0042,.001,8),dark,x,0,0);
        for(let k=0;k<n;k++){const a=k/n*TAU;bolt(w,x+s*.0021,Math.sin(a)*rd*.3,Math.cos(a)*rd*.3,[s,0,0],.0026,steel,hole)}}
      /* étrier : repère local, +Y vers l'extérieur du disque */
      const back=S.fork==='rigid'||S.fork==='spring'||S.fork==='aero'||S.fork==='usd',a=front?(back?2.55:.72):2.05,g=new THREE.Group();g.position.set(x,R+Math.sin(a)*rd*.82,z+Math.cos(a)*rd*.82);g.rotation.x=PI/2-a;g.scale.set(1,Math.pow(K,.75),Math.pow(K,.75));holder.add(g);
      const CB=(pts,th,mat,X,r,o)=>plate(g,pts,th,mat,X||0,Object.assign({r,b:.0035},o||{}));
      if(l===0){CB([[-.02,-.014],[.02,-.014],[.022,.012],[.01,.022],[-.014,.022],[-.022,.01]],.026,black,0,.006);plate(g,[[-.005,-.006],[.006,-.006],[.008,.034],[-.002,.036]],.004,steel,s*.0155,{r:.003});bolt(g,s*.0175,0,0,[s,0,0],.005,steel,hole)}
      if(l===1){CB([[-.026,-.015],[.026,-.015],[.03,.006],[.02,.023],[-.02,.023],[-.03,.006]],.03,black,0,.008);A(g,cylX(.0125,.036,22),dark,0,.001,0);bolt(g,s*.018,.001,0,[s,0,0],.0065,alu,hole);A(g,RK.rbox(.02,.006,.022,.002,1),steel,0,.022,0)}
      if(l===2){CB([[-.038,-.017],[.038,-.017],[.044,.006],[.032,.026],[-.032,.026],[-.044,.006]],.036,trim,0,.01);for(const q of LR){A(g,cylX(.0125,.042,24),trim,0,.002,q*.0175);for(const e of LR)bolt(g,e*.021,.002,q*.0175,[e,0,0],.0052,steel,hole)}A(g,RK.rbox(.0135,.006,.04,.002,1),hole,0,.024,0);decal(g,wordTex('4 PISTONS','#101214'),.034,.0085,s*.0187,.0185,0,s*PI/2)}
      if(l===3){CB([[-.046,-.018],[.046,-.018],[.052,.004],[.04,.03],[.014,.033],[-.014,.033],[-.04,.03],[-.052,.004]],.04,gold,0,.011,{holes:[[[-.014,.03],[.014,.03],[.011,.014],[-.011,.014]]]});for(const q of LR){A(g,cylX(.0135,.046,26),gold,0,.0,q*.0225);for(const e of LR)A(g,cylX(.0075,.003,18),trim,e*.0235,0,q*.0225);bolt(g,s*.006,.0305,q*.033,[0,1,0],.0052,trim,hole)}for(let i=-1;i<=1;i++)A(g,RK.rbox(.014,.012,.0036,.001,1),dark,0,.03,i*.007);
        /* capteur ABS */
        const b=.35,yy=R+Math.sin(a-b)*rd*.5,zz=z+Math.cos(a-b)*rd*.5;A(holder,cylX(.0048,.02,12),black,x+s*.0145,yy,zz);A(holder,RK.rbox(.006,.02,.012,.002,1),dark,x+s*.021,yy,zz)}
      /* patte de l'étrier et commande */
      plate(holder,[[z+Math.cos(a+.5)*.02,R+Math.sin(a+.5)*.02],[z+Math.cos(a-.5)*.02,R+Math.sin(a-.5)*.02],[z+Math.cos(a-.2)*rd*.86,R+Math.sin(a-.2)*rd*.86],[z+Math.cos(a+.2)*rd*.86,R+Math.sin(a+.2)*rd*.86]],.005,dark,x+s*.0125,{r:.006,b:.001});
      const c0=[x+s*.012,R+Math.sin(a)*(rd*.82+.026),z+Math.cos(a)*(rd*.82+.026)],hh=l?braid:rub,hr=l?.0032:.0026;
      if(front)hose(F,[c0,[s*(fx+.02),lerp(c0[1],crownY,.45),axisZ(lerp(c0[1],crownY,.45))-(back?.05:-.0)],[s*fx*.75,crownY+.03,zc+.045],[s*.036,head1-.01,axisZ(head1)+.034],s<0?JF:[0,head1+.02,axisZ(head1)+.046],...(s<0?[]:[JF])],hr,hh,46);
      else hose(B,[c0,[x-.012,c0[1]+.012,zr+.03],[-(ax+.012),lerp(R,top,.6)+.012,z0-.035],[-(ax-.002),deckY+.006,z0+.012]],hr,hh,30)}
    if(l>=1&&!front&&l<4&&0)void 0;
  }
  /* --- pièces propres à un modèle --- */
  if(S.rack){const y=2*R+.05,w=.075;for(const s of LR){hose(B,[[s*ax,top+.0,z0+.05],[s*w,y-.05,z0-.005],[s*w,y,z0-.045],[s*w,y,zr-.04],[s*w*.7,y+.012,zr-R-.03]],.0068,satin,40);RK.rod(B,[s*w,y,zr-.02],[s*(ax+.01),R+.03,zr+.0],.0055,satin,10)}
    for(let i=0;i<5;i++){const z=lerp(z0-.05,zr-.07,i/4);RK.rod(B,[-w,y,z],[w,y,z],.0048,satin,10)}RK.rod(B,[-w*.7,y+.012,zr-R-.03],[w*.7,y+.012,zr-R-.03],.0068,satin,12);A(B,RK.rbox(.07,.022,.012,.004,2),red,0,y+.004,zr-R-.036,0,0,0,NS);
    slab(B,[[-.05,z0-.055],[.05,z0-.055],[.05,zr-.075],[-.05,zr-.075]],.006,accent,y+.008,{r:.012,holes:[[[-.03,z0-.08],[.03,z0-.08],[.03,z0-.1],[-.03,z0-.1]],[[-.03,zr-.03],[.03,zr-.03],[.03,zr-.05],[-.03,zr-.05]]]})}
  if(id==='g5')along(head1+.04,g=>{g.scale.set(K,1,K); /* amortisseur de direction, bridé sur le té supérieur */
    RK.rod(g,[-.066,0,.046],[.016,0,.046],.0078,gold,18);RK.rod(g,[.012,0,.046],[.064,0,.046],.0042,chrome,12);RK.rod(g,[.006,0,.046],[.018,0,.046],.0088,dark,18);
    for(const x of[-.05,.06])A(g,RK.rbox(.013,.026,.04,.004,1),dark,x,-.006,.033)});
  if(id==='g6'){ /* flancs de carénage et diffuseur */
    for(const s of LR){const q=(a,r)=>{const p=pol(a,R0+r);return[p[2],p[1]]};plate(B,[q(2.92,.034),q(2.6,.036),q(2.28,.036),q(2.0,.075),q(1.86,.17),q(2.14,.125),q(2.4,.112),q(2.62,.128),[z1-.02,top+.012],[z1-.1,top-.012],[z1-.045,bot+.026]],.007,accent,s*(.041*K+.014),{r:.007,b:.0025,holes:[[q(2.26,.068),q(2.22,.1),q(2.5,.088),q(2.56,.066)]]});
      const a=pol(2.12,R0+.066),b=pol(2.8,R0+.05);hose(B,[[s*(.041*K+.0185),a[1],a[2]],[s*(.041*K+.0185),pol(2.46,R0+.05)[1],pol(2.46,R0+.05)[2]],[s*(.041*K+.0185),b[1],b[2]]],.0024,glow,20);RK.rod(B,[s*.04,R+Math.sin(2.66)*(R0+.1),zf+Math.cos(2.66)*(R0+.1)],[s*(.041*K+.014),R+Math.sin(2.66)*(R0+.1),zf+Math.cos(2.66)*(R0+.1)],.006,dark,10)}
    for(let i=-2;i<=2;i++)plate(B,[[z0+.09,bot+.004],[z0-.012,bot+.02],[z0-.018,bot-.0],[z0+.06,bot-.022]],.0035,carbon,i*hw2*.32,{r:.005,b:.001})}

  /* --- pilote articulé : pieds sur le plateau, mains sur les poignées (même contrat que l'ancien modèle) --- */
  const rider=new THREE.Group();body.add(rider);
  const shoes=M.std(0xe9e9e6,.7,0),sole=M.std(0x2a2a2a,.85,0),glove=M.std(0x18191b,.65,0),skin=M.std(0xd6a07c,.6,0),jacket=M.std(0x2d3640,.78,0),pants=M.std(0x2c3b57,.86,0),helm=M.paint(0xf2f2f0,{metalness:.1,roughness:.35}),visor=M.std(0x0b0c0e,.2,.4);
  const lean=.2,thigh=.44,shin=.43,upper=.29,fore=.27,dT=top+.006,pelvisH=dT+.86,torsoL=.5,gripW=V(hw-.064,gy+.004,gz);
  const so=V(0,torsoL*Math.cos(lean)-.04,torsoL*Math.sin(lean));let zr0;
  {const dy=gripW.y-(pelvisH+so.y),dx=gripW.x-.18,want=.49,d=Math.sqrt(Math.max(.02,want*want-dy*dy-dx*dx));zr0=clamp(gripW.z-d-so.z,z0+.17,z1-.2)}
  const hips=new THREE.Group();hips.position.set(0,pelvisH,zr0);rider.add(hips);const torso=new THREE.Group();hips.add(torso);torso.rotation.x=lean;
  A(torso,RK.loft([{z:0,w:.165,t:.105,b:.1,n:2.4},{z:.12,w:.155,t:.095,b:.09},{z:.24,w:.15,t:.085,b:.095},{z:.36,w:.185,t:.1,b:.115,n:2.6},{z:.46,w:.205,t:.095,b:.09,n:2.9},{z:.52,w:.12,t:.06,b:.06},{z:.56,w:.055,t:.05,b:.05}],{sides:24,sub:4}).rotateX(-PI/2),jacket,0,-.05,0);
  A(torso,RK.lathe([[0,0],[.06,0],[.065,.03],[.055,.06]],16),jacket,0,.46,0);
  const headG=new THREE.Group();headG.position.set(0,torsoL-.03,0);torso.add(headG);A(headG,new THREE.CylinderGeometry(.045,.05,.09,14),skin,0,.04,0);A(headG,new THREE.SphereGeometry(.1,20,16),skin,0,.16,.015).scale.set(.86,1.08,.98);
  RK.helmet(headG,helm,visor,{r:.135,style:'urban'}).position.set(0,.2,-.005);for(const s of LR)RK.rod(headG,[s*.1,.2,.02],[s*.07,.08,.06],.005,visor,6);
  const joints=[torso,headG];
  for(const [s,ft,ry] of[[-1,V(-.055,dT,zr0+.15),0],[1,V(.06,dT,zr0-.13),.3]]){
    const hj=V(s*.09,0,0),ankle=ft.sub(hips.position).add(V(0,.082,0)),knee=RK.ik2(hj,ankle,thigh,shin,V(s*.15,0,1)),leg=RK.bone(hips,hj,knee,.075,.06,pants,1.12),kn=RK.bone(leg,leg.userData.tip,leg.userData.tip.clone().add(ankle.clone().sub(knee)),.058,.045,pants,1.08),foot=new THREE.Group();
    foot.position.copy(ankle.clone().sub(knee));kn.add(foot);foot.rotation.y=ry;A(foot,RK.rbox(.09,.075,.26,.035,2),shoes,0,-.035,.06);A(foot,RK.rbox(.095,.025,.27,.01,1),sole,0,-.07,.06);joints.push(leg)}
  rider.updateMatrixWorld(true);const arms=[];
  for(const s of LR){
    const sh=V(s*.19,torsoL-.07,.01),grip=V(s*gripW.x,gripW.y,gripW.z),hand=torso.worldToLocal(rider.localToWorld(grip.clone())),elb=RK.ik2(sh,hand,upper,fore,V(s*.8,-1,-.35)),arm=RK.bone(torso,sh,elb,.052,.045,jacket,1.1),fa=RK.bone(arm,arm.userData.tip,arm.userData.tip.clone().add(hand.clone().sub(elb)),.043,.034,jacket,1.05),h=new THREE.Group();
    h.position.copy(hand.clone().sub(elb));fa.add(h);h.rotation.x=-lean;A(h,RK.rbox(.082,.05,.062,.022,3),glove,0,.004,-.004);joints.push(arm);arms.push({g:arm,sh,rest:hand.clone().sub(sh).normalize(),grip})}

  /* --- fusion par matériau : direction, corps, deux roues --- */
  F.remove(scr);
  const bake=(g,out)=>{const parent=g.parent,p=g.position.clone(),q=g.quaternion.clone();g.position.set(0,0,0);g.quaternion.identity();parent.remove(g);for(const w of wheels)if(w.parent===g)g.remove(w);const m=RK.merge(g);g.traverse(o=>{if(o.isMesh)o.geometry.dispose()});while(g.children.length)g.remove(g.children[0]);while(m.children.length)g.add(m.children[0]);g.position.copy(p);g.quaternion.copy(q);parent.add(g)};
  for(const w of wheels)bake(w);bake(F);bake(B);F.add(wheels[0]);
  {scr.remove(displayMesh);const g=RK.merge(scr);scr.traverse(o=>{if(o.isMesh)o.geometry.dispose()});while(scr.children.length)scr.remove(scr.children[0]);scr.add(g,displayMesh);F.add(scr)}
  root.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o!==displayMesh)o.receiveShadow=true;if(o.isMesh&&o.material.isMeshBasicMaterial)o.castShadow=false});
  root.userData={accent,wheels,tilt,steer,rider,riderBody:body,ragdollJoints:joints,display,displayMesh,dg,displayTexture,drawScreen,designId:id,
    hips,torso,arms,feet:V(0,dT,zr0),standY:pelvisH-dT,rearZ:zr,wheelR:R,jrest:joints.map(j=>j.quaternion.clone()),
    spots:{brake:V(-xd,R,zf),tires:V(0,R,zf),battery:V(0,bot,(z0+z1)/2),screen:V(0,sy,barZ),motor:V(0,top,z1-.1),neck:V(0,pol(2.45,R0+.12)[1],pol(2.45,R0+.12)[2]),rear:V(0,R,zr)},size:{R,W,top,barY,zf,zr,hw,K}};
  return root;
}
return{DESIGNS,UPGRADES,build};
};
})();
