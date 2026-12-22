// Hausgeometrie: Module, Spindeltreppe, Geländer, Sonnensegel, Masslinien.
// lamps ist ein Holder ({list}), weil build() die Liste pro Aufbau ersetzt und
// applyLight in ui.js darüber iteriert - importierte let wären von aussen nicht
// ersetzbar.
import * as THREE from 'three';
import {CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {$,P,state,M,SLAB,ORIGIN} from './state.js';
import {scene,cubeCam,cubeCam2,renderer,MOB} from './scene.js';
import {mat,boardUV,BOARD} from './materials.js';
import {metrics,terrace,KEL,KEL_YF,KEL_YC} from './metrics.js';
import {setLawn,groundMats,clearing,grassVisible} from './forest.js';
import {studio,buildAccess,buildPond,person} from './site.js';

// Haus: alle Masse in Metern, Koordinaten vor dem Zentrieren
const W=M.W,L=M.L,BAY=L/4,F=.14;
// Keller-Niveaus KEL_YF/KEL_YC (ANNAHME, docs/PHASE-4.md Abschnitt 1) kommen
// aus metrics.js, damit Geometrie und Mengen dieselbe Quelle haben.
const house=new THREE.Group();export const dims=new THREE.Group();scene.add(house,dims);
export {house};
// Ebenen (A12): Keller, Technik, Leitungen und Entwässerung als eigene Groups.
// build() fürt sie nach house.clear() wieder ein; applyLevels() steuert
// Sichtbarkeit und Ghost-Material. Leitungen bekommen in Schritt 17 ihre
// farbcodierten Rohre, die Ebene bleibt bis dahin leer.
export const layers={cellar:new THREE.Group(),tech:new THREE.Group(),pipes:new THREE.Group(),drain:new THREE.Group()};
export const lamps={list:[]};
// LED-Kanten-Leisten: Sichtbarkeit schaltet applyLight in ui.js (bei Tag aus,
// damit der Tag-Strahl keine dunklen Boxen an der Fassade zeigt).
export const leds={list:[]};
const V2=(x,y)=>new THREE.Vector2(x,y),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function mesh(g,m,cast=true){const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;return o}
function box(w,h,d,m,x,y,z,cast=true){const o=mesh(new THREE.BoxGeometry(w,h,d),m,cast);o.position.set(x,y,z);return o}
// Wie box(), aber mit boardUV: die Bohlenbreite bleibt über alle Holzfächen
// und -grössen hinweg gleich (A3). axis/u-scaling siehe materials.js.
function boxB(w,h,d,m,x,y,z,axis,n,cast=true){const o=mesh(boardUV(new THREE.BoxGeometry(w,h,d),w,h,d,axis,n),m,cast);o.position.set(x,y,z);return o}
function slab(l,w,t,y,m,hole){
 if(!hole)return box(l,t,w,m,l/2,y+t/2,w/2);
 const s=new THREE.Shape([V2(0,0),V2(l,0),V2(l,-w),V2(0,-w)]),h=new THREE.Path();h.absarc(hole.x,-hole.z,hole.r,0,Math.PI*2,true);s.holes.push(h);
 const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:48});g.rotateX(-Math.PI/2);g.translate(0,y,0);return mesh(g,m);
}
function cyl(a,b,r,m){const d=b.clone().sub(a),o=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return o}
const toLocal=(m,wx,wz)=>m.r?{x:wz-m.z,z:m.x+W-wx}:{x:wx-m.x,z:wz-m.z};
const minus=(a,b,cuts)=>{let segs=[[a,b]];for(const [c0,c1] of cuts)segs=segs.flatMap(([s0,s1])=>c1<=s0||c0>=s1?[[s0,s1]]:[[s0,c0],[c1,s1]].filter(([p,q])=>q-p>.05));return segs};

// Stossgriff aussen, für alle Aussentüren gleich (Nutzer-Entscheid): schwarz,
// 1.60 m lang, 7.5 cm Abstand; s = Richtung nach aussen (+1/-1 in z).
function grip(x,yb,z,s){const g=new THREE.Group();g.add(cyl(V3(x,yb+.35,z+s*.075),V3(x,yb+1.95,z+s*.075),.016,mat.frame));for(const y of[yb+.5,yb+1.8])g.add(cyl(V3(x,y,z),V3(x,y,z+s*.075),.01,mat.frame));return g}
// Hebe-Schiebetür zur Terrasse (Schritt 8): festes Element aussen, Schiebeflügel
// innen, schlanke schwarze Profile, gleicher Griff wie alle Aussentüren.
function slider(o,gh,gy){
 const g=new THREE.Group(),s=o.side?1:-1,zf=o.side?W-.03:.03,y0=gy-gh/2,pw=(o.b-o.a)/2+.02,fp=.045;
 const panel=(x0,z)=>{const xc=x0+pw/2;g.add(box(pw,fp,.05,mat.frame,xc,y0+.03+fp/2,z),box(pw,fp,.05,mat.frame,xc,y0+gh-.06-fp/2,z),box(fp,gh-.09,.05,mat.frame,x0+fp/2,gy-.015,z),box(fp,gh-.09,.05,mat.frame,x0+pw-fp/2,gy-.015,z),box(pw-2*fp,gh-.09-2*fp,.02,mat.door,xc,gy-.015,z,false))};
 panel(o.b-pw,zf);panel(o.a,zf-s*.06);
 g.add(box(o.b-o.a,.03,.14,mat.steel,(o.a+o.b)/2,y0+.015,zf-s*.03),box(o.b-o.a,.06,.14,mat.frame,(o.a+o.b)/2,y0+gh-.03,zf-s*.03));
 g.add(grip(o.a+.12,y0,zf-s*.035,s));return g;
}
// Eingangstür in der Lärchenwand (Schritt 8): Blattmitte im Goldenen Schnitt der
// Wand (7.00 / 1.618), Lichtband im Goldenen Schnitt des Blatts, Fingerprint-Leser,
// Edelstahlschwelle, Trittstufe, LED-Linie. Kein Seitenteil (Nutzer-Entscheid).
const PHI=(1+Math.sqrt(5))/2;
export const ENTRY={a:L/PHI-.5,lw:1};
function entryDoor(e,gh,gy,H){
 const g=new THREE.Group(),t=.05,x0=e.a,lw=e.lw,x1=x0+lw,z=.06,y0=gy-gh/2,dh=gh-t,ly=y0+dh/2,mid=(x0+x1)/2;
 g.add(box(t,gh,.12,mat.frame,x0-t/2,gy,z),box(t,gh,.12,mat.frame,x1+t/2,gy,z),box(lw+2*t,t,.12,mat.frame,mid,y0+gh-t/2,z),box(lw+2*t,.02,.16,mat.steel,mid,y0+.01,z));
 const sx=x1-lw/PHI,sh=dh-.5,l0=x0+.005,r1=x1-.005,gl=sx-.075,gr=sx+.075,b0=y0+.005,t1=y0+dh-.005,gb=ly-sh/2-.015,gt=ly+sh/2+.015;
 const leaf=(w,h,x,y)=>boxB(w,h,.07,mat.clad,x,y,z,'v',12);
 g.add(leaf(gl-l0,t1-b0,(l0+gl)/2,(b0+t1)/2),leaf(r1-gr,t1-b0,(gr+r1)/2,(b0+t1)/2),leaf(gr-gl,gb-b0,sx,(b0+gb)/2),leaf(gr-gl,t1-gt,sx,(gt+t1)/2));
 g.add(box(.015,sh+.03,.074,mat.frame,sx-.0675,ly,z),box(.015,sh+.03,.074,mat.frame,sx+.0675,ly,z),box(.15,.015,.074,mat.frame,sx,ly-sh/2-.0075,z),box(.15,.015,.074,mat.frame,sx,ly+sh/2+.0075,z),box(.12,sh,.03,mat.door,sx,ly,z,false));
 g.add(grip(x0+.11,y0,z-.035,-1));
 g.add(box(.035,.13,.02,mat.rackBody,x0-t/2,y0+1.15,z-.07,false),box(.012,.012,.006,mat.ledGreen,x0-t/2,y0+1.2,z-.081,false));
 const led=box(lw+.4,.02,.02,mat.led,mid,H-.31,-.012,false);g.add(led);leds.list.push(led);
 g.add(box(lw+.5,.14,.45,mat.stone,mid,.07,-.23));
 return g;
}
// m: {x,z,lv,r, cut:{0:[[a,b]],1:[...]}, open:[0|1], glassEnds, solid:[side],
//     entry, slide:[{side,a,b}], glassF, holeF, holeR, door, wet}
function moduleMesh(m){
 const H=P.rh+SLAB,g=new THREE.Group(),gh=H-.55,gy=.25+gh/2;
 // Glasboden im auskragenden Teil (Schritt 7): Stahlrahmen, eine Querrippe,
 // begehbares Verbundglas (Annahme, Statik offen).
 const gf=m.glassF||0,sh=h=>h&&{...h,x:h.x-gf};
 const s0=slab(L-gf,W,.25,0,mat.frame,sh(m.holeF));s0.position.x+=gf;g.add(s0,slab(L,W,.3,H-.3,mat.frame,m.holeR));
 if(gf){g.add(box(gf,.25,.12,mat.frame,gf/2,.125,.06),box(gf,.25,.12,mat.frame,gf/2,.125,W-.06),box(.12,.25,W,mat.frame,.06,.125,W/2),box(.08,.18,W-.24,mat.frame,gf/2,.09,W/2));
  g.add(box(gf-.12,.05,W-.24,mat.glassFloor,.12+(gf-.12)/2,.225,W/2,false))}
 // Dachterrasse (A8): begehbarer Lärche-Belag auf dem C-Dach um Aufbau und
 // Treppendurchbruch (Loch = Dachdurchbruch). UVs getauscht und auf BOARD*10
 // skaliert, damit die Dielenbreite BOARD (A3) bleibt.
 if(m.deck){const dg=slab(L,W,.06,H,mat.deck,m.holeR),uv=dg.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)/(BOARD*10),uv.getX(i)/(BOARD*10));
  g.add(dg)}
 const x0=Math.max(.15,gf),fh=m.holeF&&{...m.holeF,x:m.holeF.x-x0,z:m.holeF.z-.15};
 const fl=fh?slab(L-.15-x0,W-.3,.006,.25,mat.floorX,fh):mesh(new THREE.PlaneGeometry(L-.15-x0,W-.3),mat.floor);
 if(fh)fl.position.set(x0,0,.15);else{fl.rotation.x=-Math.PI/2;fl.position.set((x0+L-.15)/2,.256,W/2)}
 g.add(fl);
 for(const x of[F/2,L-F/2])for(const z of[F/2,W-F/2])g.add(box(F,H,F,mat.frame,x,H/2,z));
 for(const side of[0,1]){
  // Geschlossene Längsseite (A5, Sanitär): Lärche statt Glas; auf Seite 0 von A
  // sitzt die Eingangstür (Schritt 8).
  if(m.solid?.includes(side)){const e=!side&&m.entry,cut=e?[[e.a-.05,e.a+e.lw+.05]]:[];
   for(const [a,b] of minus(F,L-F,cut))g.add(box(b-a,gh,.1,mat.clad,(a+b)/2,gy,side?W-.05:.05));
   if(e)g.add(entryDoor(e,gh,gy,H));continue}
  const sl=(m.slide||[]).filter(o=>o.side===side),z=side?W-.03:.03,mz=side?W-.05:.05,segs=minus(F,L-F,[...(m.cut?.[side]||[]),...sl.map(o=>[o.a,o.b])]);
  for(const o of sl)g.add(slider(o,gh,gy));
  for(const [a,b] of segs){g.add(box(b-a,gh,.04,mat.glass,(a+b)/2,gy,z,false));for(const e of[a,b])if(e>F+.01&&e<L-F-.01)g.add(box(F,H,F,mat.frame,e,H/2,side?W-F/2:F/2))}
  for(let i=1;i<4;i++){const x=BAY*i;if(segs.some(([a,b])=>x>a+.05&&x<b-.05))g.add(box(.06,gh,.08,mat.frame,x,gy,mz))}
 }
 for(const end of[0,1]){if(m.open?.includes(end))continue;const x=end?L-.06:.06;
  if(m.glassEnds){g.add(box(.04,gh,W-2*F,mat.glass,end?L-.03:.03,gy,W/2,false),box(.08,gh,.06,mat.frame,end?L-.05:.05,gy,W/2))}
  else g.add(boxB(.1,gh,W-2*F,mat.clad,x,gy,W/2,'v',12))}
 if(m.door){const d=m.door,dh=gh-.06,o=d.end?V3(L+.02,gy,(d.a+d.b)/2):V3((d.a+d.b)/2,gy,-.02),w=d.b-d.a;
  // Balkontür C: Glas-Schiebesystem mit schmalen Profilen (docs/research/schiebetuer.md),
  // Griff wie alle Aussentüren (Schritt 8).
  const p=new THREE.Group();p.position.copy(o);if(d.end)p.rotation.y=Math.PI/2;
  p.add(box(w-.05,dh-.05,.025,mat.door,0,0,0,false),box(w,.05,.065,mat.frame,0,dh/2,0),box(w,.05,.065,mat.frame,0,-dh/2,0),box(.05,dh,.065,mat.frame,-w/2,0,0),box(.05,dh,.065,mat.frame,w/2,0,0),box(.04,dh-.05,.065,mat.frame,0,0,0),grip(w/2-.14,-dh/2,-.015,-1));
  g.add(p)}
 if(m.wet)g.add(box(1.5,2.3,W-.4,mat.wet,L-.95,.25+1.15,W/2));
 // LED-Kante am Dachfries: schmale emittierende Leiste entlang aller vier Kanten
 const strips=[];
 for(const z of[.02,W-.02])strips.push(box(L,.06,.04,mat.led,L/2,H-.06,z,false));
 for(const x of[.02,L-.02])strips.push(box(.04,.06,W,mat.led,x,H-.06,W/2,false));
 strips.forEach(o=>g.add(o));leds.list.push(...strips);
 g.add(box(L*.55,.03,.5,mat.panel,L*.4,H-.32,W/2,false));
 const lamp=new THREE.PointLight(0xffb978,0,11,2);lamp.position.set(L*.4,H-.7,W/2);g.add(lamp);lamps.list.push(lamp);
 g.position.set(m.r?m.x+W:m.x,m.lv*H,m.z);g.rotation.y=m.r?-Math.PI/2:0;return g;
}
// Mehrteilige Spindeltreppe (Phase 4, Schritt 3, docs/PHASE-4.md). levels =
// Y-Level (Kellerboden, EG, 1. OG, Dach); egDir/topDir = Blickrichtungen von
// EG-Podest und oberem Austritt; Lu = Podestgroessen in Stufenwinkeln. Der
// Stufenwinkel a wird gelöst, damit der Austritt oben in topDir liegt und der
// Auftritt auf der Lauflinie nahe 23 cm bleibt (mind. 21 cm).
function stair(cx,cz,R,levels,egDir=Math.PI/2,topDir=Math.PI,Lu=[2,1]){
 const g=new THREE.Group(),rw=(R+.06)/2,land=[],info=[];
 const flights=levels.slice(1).map((y,i)=>{const rise=y-levels[i],n=Math.round(rise/.18);return{y0:levels[i],rise,n,s:rise/n}});
 const m=flights.length,S=Lu[0]/2+flights.slice(1).reduce((t,f)=>t+f.n-1,0)+Lu.slice(1,m-1).reduce((t,l)=>t+l,0)+1,D=((topDir-egDir)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
 let a=.25/rw,best=1e9;for(let k=0;k<12;k++){const ak=(2*Math.PI*k+D)/S,gw=ak*rw;if(gw>=.21&&Math.abs(gw-.23)<best){best=Math.abs(gw-.23);a=ak}}
 let th=(egDir-Lu[0]/2*a)-(flights[0].n-1)*a;
 g.add(cyl(V3(cx,levels[0],cz),V3(cx,levels.at(-1)+1,cz),.055,mat.frame)); // Spindel dunkel wie die Modulkanten
 flights.forEach((f,fi)=>{
  const rail=[];
  for(let i=1;i<f.n;i++){const y=f.y0+i*f.s,t=mesh(new THREE.CylinderGeometry(R,R,.045,20,1,false,th,a*1.04),mat.tread);t.position.set(cx,y-.0225,cz);g.add(t);
   const bx=cx+Math.sin(th+a/2)*(R-.04),bz=cz+Math.cos(th+a/2)*(R-.04);g.add(cyl(V3(bx,y,bz),V3(bx,y+.9,bz),.008,mat.steel));
   rail.push(V3(bx,y+.9,bz));th+=a}
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail),rail.length*8,.022,8),mat.steel,false));
  const yTop=f.y0+f.rise;
  const lw=fi<m-1?Lu[fi]*a:a*2;
  if(fi<m-1){const t=mesh(new THREE.CylinderGeometry(R,R,.045,24,1,false,th,lw),mat.tread);t.position.set(cx,yTop-.0225,cz);g.add(t)}
  land.push({y:yTop,th0:th,th1:th+lw});th+=lw;
  info.push(`${f.n} × ${(f.s*100).toFixed(1)} cm`);
 });
 info.push(`Auftritt ${(a*rw*100).toFixed(1)} cm`);
 return{g,land,info};
}
function railing(x0,z0,x1,z1,y){const g=new THREE.Group(),len=Math.hypot(x1-x0,z1-z0),h=P.rail,o=new THREE.Group();o.position.set((x0+x1)/2,y,(z0+z1)/2);o.rotation.y=-Math.atan2(z1-z0,x1-x0);
 o.add(box(len,h-.04,.02,mat.rail,0,(h-.04)/2,0,false),box(len,.04,.06,mat.steel,0,h-.02,0));
 // LED-Linie auf dem Handlauf (A11, Geländer-Oberkante): 2 mm versenkt, damit
 // keine Fläche koplanar zum Handlauf liegt.
 const led=box(len,.015,.025,mat.led,0,h+.0055,0,false);o.add(led);leds.list.push(led);
 g.add(o);return g}
function sailMesh(p1,p2,p3){
 const g=new THREE.Group(),A=[p1,p2,p3],c=A.reduce((s,p)=>s.add(p),V3(0,0,0)).multiplyScalar(1/3);
 const Q=A.map(p=>p.clone().add(c.clone().sub(p).normalize().multiplyScalar(.4)));
 const qc=Q.reduce((s,p)=>s.add(p.clone()),V3(0,0,0)).multiplyScalar(1/3),N=30,pos=[],idx=[],id={};
 const at=(u,v)=>{const w=1-u-v,p=Q[0].clone().multiplyScalar(u).add(Q[1].clone().multiplyScalar(v)).add(Q[2].clone().multiplyScalar(w));p.add(qc.clone().sub(p).multiplyScalar(.55*(u*v+v*w+w*u)));p.y-=P.sag*27*u*v*w;return p};
 for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){id[i+','+j]=pos.length/3;const p=at(i/N,j/N);pos.push(p.x,p.y,p.z)}
 for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){const a=id[i+','+j],b=id[(i+1)+','+j],d=id[i+','+(j+1)];idx.push(a,b,d);if(j<N-i-1)idx.push(b,id[(i+1)+','+(j+1)],d)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
 g.add(mesh(geo,mat.sail));
 const edge=[];for(let k=0;k<=90;k++){const t=k/30,e=Math.floor(t)%3,f=t-Math.floor(t);edge.push(e==0?at(1-f,f):e==1?at(0,1-f):at(f,0))}
 g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge,true),180,.008,5,true),mat.steel,false));
 A.forEach((p,i)=>g.add(cyl(p,Q[i],.007,mat.steel)));
 return g;
}
// Fester Site-Ursprung (Phase 4, Schritt 1, docs/PHASE-4.md Abschnitt 2): Mitte
// des L im Weltursprung, damit Zufahrt, Wald-Schneise und Teich in den
// Folgeschritten zum Haus passen. Nicht mehr über die BBox zentrieren.
const OFF=V3(ORIGIN.x,0,ORIGIN.z);
const techPos=[];
// Gruppe Gelände (Zufahrt, Auto, Teich) und Zylinder-Spiegel (Schritt 9).
export const cylRef={hide:[],pos:null};
export const kellerC=new THREE.Vector3();
export const site={path:0,K:null};
export function build(){
 house.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose()});house.clear();house.position.set(0,0,0);lamps.list=[];leds.list=[];
 // Die Level-Groups überleben den Clear nur als Referenzen; Kinder und
 // Anhängung werden frisch aufgebaut.
 for(const k in layers){layers[k].clear();house.add(layers[k])}
 cylRef.hide=[];cylRef.pos=null;site.K=null;
 const H=P.rh+SLAB,lay=state.layout,mods=[],R=P.stair/2,top=lay==='bridge';
 const sx=.2+R,sz=1.35+R,hole={r:R+.06};
 let holeW=null;
 let info='';
 if(lay==='one')mods.push({x:0,z:0,lv:0,r:0,wet:true});
 else{
  // A4: Stirnseiten der EG-Module verglast (2 Elemente + Mittelpfosten);
  // A5: Sanitär-Längsseite (side 0) geschlossen aus Lärche, kein Milchglas-Feld.
  const A={x:0,z:0,lv:0,r:0,cut:{1:[[0,W]]},glassEnds:true,solid:[0],entry:ENTRY,slide:[{side:1,a:3.5,b:L-F}]},B={x:0,z:3,lv:0,r:1,open:[0],glassEnds:true,slide:[{side:0,a:3.5,b:L-F}]};
  mods.push(A,B);
  house.add(box(W-2*F,2.35,1.16,mat.wet,W/2,.25+1.175,F+.58));
  // Rechteckige Terrasse nur noch im L-Layout; bridge bekommt den runden
  // Kreisteil (Phase 4, Schritt 5) im Keller-Block.
  if(lay==='l')house.add(boxB(4,.25,7,mat.deck,W+2,.125,3+3.5,'u',10));
  // LED an den Aussenkanten der Terrasse (A11); mobil weggelassen (reduzierte Qualität).
  if(lay==='l'&&!MOB){const f1=box(.03,.015,7,mat.led,W+3.985,.2555,6.5,false),f2=box(4,.015,.03,mat.led,W+2,.2555,9.985,false);house.add(f1,f2);leds.list.push(f1,f2)}
  if(top){
   const z0=3-BAY*P.kr,C={x:0,z:z0,lv:1,r:1,glassEnds:true,deck:true,glassF:Math.max(0,-z0)};
   // Durchbrüche: A-Boden (neue Keller-Treppe), A-Dach, C-Boden, C-Dach - alle um
   // denselben Punkt (sx,sz); die Treppe führt vom Kellerboden (-KEL_T) bis 2H.
   A.holeF={...hole,...toLocal(A,sx,sz)};A.holeR={...hole,...toLocal(A,sx,sz)};C.holeF={...hole,...toLocal(C,sx,sz)};C.holeR={...hole,...toLocal(C,sx,sz)};mods.push(C);
   // Spindeltreppe bis ans OG-Dach (2H) weitergeführt (Beschluss 2026-12-20);
   // der Aufbau sitzt als Glassylinder auf dem C-Dach um denselben Durchbruch.
   const st=stair(sx,sz,R,[KEL_YF,.25,H+.25,2*H]);house.add(st.g);info=` · Treppe Ø ${P.stair.toFixed(2)} m · ${st.info.join(' / ')}`;
   // Treppenauge-Geländer (A7): Ring um den Durchbruch auf C-Boden (Oberkante
   // H+.25), Glasscheibe + Handlauf + LED-Kante. Die A-Dach-Öffnung liegt unter
   // C und ist nicht begehbar; die C-Dach-Öffnung umschliesst der Aufbau.
   {const rr=hole.r+.02,y=H+.25,h=P.rail;
    const wall=mesh(new THREE.CylinderGeometry(rr,rr,h-.04,48,1,true),mat.rail,false);wall.position.set(sx,y+(h-.04)/2,sz);house.add(wall);
    const hr=mesh(new THREE.TorusGeometry(rr,.025,8,48),mat.steel);hr.rotation.x=Math.PI/2;hr.position.set(sx,y+h-.02,sz);house.add(hr);
    const led=mesh(new THREE.TorusGeometry(rr,.012,8,48),mat.led,false);led.rotation.x=Math.PI/2;led.position.set(sx,y+h+.005,sz);house.add(led);leds.list.push(led);}
   // Aufbau: r = Treppen-R + Wandaufbau .07 je Seite (Annahme, analog F=.14);
   // Glassatz im Façaden-Modus (mat.glass, Spiegel via applyGlass), gebogene
   // Schiebetür mit Schmal-Profil, flacher Deckel mit Ablauf (Kleinzylinder).
   const ra=R+.07,doorH=P.auf-.08,doorT=.9,lt=st.land.at(-1),doorS=(lt.th0+lt.th1)/2-doorT/2; // Tür zum Treppenaustritt (Richtung -z, Nutzer-Entscheid)
   const auf=new THREE.Group();auf.position.set(sx,2*H,sz);
   const wall=mesh(new THREE.CylinderGeometry(ra,ra,P.auf,48,1,true,doorS+doorT,Math.PI*2-doorT),mat.glassCyl,false);wall.position.y=P.auf/2;auf.add(wall);
   const door=mesh(new THREE.CylinderGeometry(ra+.006,ra+.006,doorH,24,1,true,doorS,doorT),mat.doorCyl,false);door.position.y=doorH/2;auf.add(door);
   for(const s of[-1,1]){const th=doorS+(doorT/2)*s,e=new THREE.Group();e.position.set(Math.sin(th)*ra,0,Math.cos(th)*ra);e.rotation.y=th-Math.PI/2;e.add(box(.03,doorH,.03,mat.frame,0,doorH/2,0,false));auf.add(e)}
   {const th=doorS+doorT*.32,P0=(r,y)=>V3(Math.sin(th)*r,y,Math.cos(th)*r);auf.add(cyl(P0(ra+.09,.35),P0(ra+.09,1.95),.016,mat.frame));for(const y of[.5,1.8])auf.add(cyl(P0(ra+.015,y),P0(ra+.09,y),.01,mat.frame))}
   const lid=mesh(new THREE.CylinderGeometry(ra+.08,ra+.08,.05,48),mat.frame);lid.position.y=P.auf+.025;auf.add(lid);
   const drain=mesh(new THREE.CylinderGeometry(.045,.045,.12,12),mat.steel);drain.position.set(Math.sin(doorS+Math.PI)*(ra+.02),P.auf+.05,Math.cos(doorS+Math.PI)*(ra+.02));auf.add(drain);
   // LED-Ringe am Aufbau (A11): Lichtkranz am Deckelrand und an der Fusslinie;
   // mobil weggelassen (reduzierte Qualität).
   if(!MOB)for(const [ry,rr] of[[P.auf+.05,ra+.08],[.03,ra+.01]]){const t=mesh(new THREE.TorusGeometry(rr,.012,8,48),mat.led,false);t.rotation.x=Math.PI/2;t.position.y=ry;auf.add(t);leds.list.push(t)}
   house.add(auf);cylRef.hide=[wall,door];cylRef.pos=V3(sx,2*H+P.auf/2,sz);
   const rB=[0,Math.max(3,z0+L),W,10],onA=true,y=H; // Balkon fest auf Modul A (Schritt 7)
   // Balkonablauf-Platte 3 mm über Belag (A16/Schritt 5), sonst Oberkante
   // koplanar zum Balkon-Deck (Z-Fight).
   if(onA){house.add(boxB(4,.06,3,mat.deck,W+2,y+.03,1.5,'u',10));layers.drain.add(box(.3,.012,.3,mat.steel,W+3.6,y+.057,.35,false));const yy=y+.06;house.add(railing(W,.01,L-.01,.01,yy),railing(L-.01,0,L-.01,W,yy),railing(L,W-.01,W,W-.01,yy));C.door={a:BAY*(P.kr-1),b:BAY*P.kr}}
   else{const d=rB[3]-rB[1];house.add(boxB(W,.06,d,mat.deck,W/2,y+.03,rB[1]+d/2,'u',10));layers.drain.add(box(.3,.012,.3,mat.steel,.4,y+.057,rB[3]-.35,false));const yy=y+.06;house.add(railing(.01,rB[1],.01,10,yy),railing(0,9.99,W,9.99,yy),railing(W-.01,10,W-.01,rB[1],yy));C.door={end:1,a:W/2-.6,b:W/2+.6}}
   // Dachterrasse-Geländer (A8): Glasgeländer P.rail (Default 1.00 m, SIA 358)
   // um die ganze C-Dachfläche auf Belagshöhe der begehbaren Decks.
   {const yy=2*H+.06,z1=z0+L;
    house.add(railing(.01,z0+.01,.01,z1-.01,yy),railing(W-.01,z0+.01,W-.01,z1-.01,yy),
             railing(.01,z0+.01,W-.01,z0+.01,yy),railing(.01,z1-.01,W-.01,z1-.01,yy))}
   if(P.sail){
    // Segel ohne Masten (A2): drei Anker an statisch angebundenen Bauteilen -
    // OG-Dachkante (p1, wie bisher), Deckanker in der fernen Terrassenecke
    // (p2, bündig im Deck) und der Balkonboden 1. OG (p3, aussen liegende
    // Ecke). Masten und Bodenhülsen entfallen; die Hardware (Augplatte 100x60,
    // Karabiner Ø 80/8, Wantenspanner 185 M8, docs/research/segel.md) bleibt an
    // allen drei Ecken. sailMesh selbst bleibt unverändert. Der Deckanker sitzt
    // in der fernen statt der nahen Ecke (Abweichung von F1): nah hätte das
    // Segel als Vorhang in die Fassade gehängt, fern spannt es als Überdachung.
    // Seit der runden Terrasse (Phase 4) gibt es keine Terrassenecke mehr: drei Gebäudeanker
    // wie im Referenz-Build (OG-Dachkante, Dachecke B, Balkonecke A), weiterhin ohne Masten.
    const p1=V3(W,2*H,z0+L),p2=V3(W,H,10),p3=V3(L,H+.06,W);
    house.add(sailMesh(p1,p2,p3));
    const cen=p1.clone().add(p2).add(p3).multiplyScalar(1/3);
    for(const p of[p1,p2,p3]){const dir=cen.clone().sub(p).normalize();
     const kb=mesh(new THREE.TorusGeometry(.04,.004,8,20),mat.steel);kb.position.copy(p).add(dir.clone().multiplyScalar(.06));kb.rotation.x=Math.PI/2;house.add(kb);
     house.add(cyl(p.clone().add(dir.clone().multiplyScalar(.14)),p.clone().add(dir.clone().multiplyScalar(.325)),.012,mat.steel));
     // Augplatte bündig am Anker (Deck bzw. Balkonboden bzw. Dachkante).
     house.add(box(.1,.012,.06,mat.steel,p.x,p.y-.004,p.z,false))}
   }
  }
 }
 for(const m of mods)house.add(moduleMesh(m));
 // Entwässerung minimal sichtbar (docs/research/entwaesserung.md): je Dachrand ein
 // Attikaablauf bündig (30x30 cm nach DACHFIX-POINT, Edelstahl) mit Notüberlauf als
 // Anstauring (Ø 189 mm, Höhe 35 mm); Terrassenrinne als Schlitz mit Oberkante auf
 // Belagshöhe (Drainfix-Prinzip); Balkonabläufe flush (siehe Balcony-Branches).
 // Attikaablauf-Platte 3 mm über Oberkante (A16/Schritt 5): bündig würde die
 // Plattenoberkante mit der Dachoberkante fluchten und flimmern (Z-Fight).
 const drainAt=(x,y,z)=>{layers.drain.add(box(.3,.012,.3,mat.steel,x,y-.003,z,false));const r=mesh(new THREE.CylinderGeometry(.0945,.0945,.035,20),mat.steel);r.position.set(x+.42,y+.0175,z);layers.drain.add(r)};
 drainAt(6.3,H,2.6);
 // Terrassenrinne 3 mm über Belagshöhe (A16/Schritt 5): als Schlitz bündig
 // wäre die Oberkante koplanar zum Deck (Z-Fight); 3 mm Lesart als Rinnenkasten.
 if(lay!=='one')drainAt(.5,H,9.5);
 // Rinne nur an der Rechteck-Terrasse (L); die runde Terrasse entwässert über den Rand.
 if(lay==='l')layers.drain.add(box(3.9,.02,.04,mat.frame,5,.243,9.96,false));
 // Attikaablauf des C-Dachs auf Belagshöhe der Dachterrasse (A8).
 if(top)drainAt(2.3,2*H+.06,3-BAY*P.kr+6.5);
 // Fester Site-Ursprung (Phase 4, Schritt 1): das Haus liegt auf OFF, nicht
 // mehr über seine BBox zentriert. Der Technikkeller ist ein Schacht unter
 // Grund und verschiebt die Hausposition bei festem Ursprung ohnehin nicht.
 house.position.copy(OFF);house.updateMatrixWorld(true);
 // Masslinien (A14): nur die Gebäudemasse. Explizite BBox der Layout-Form
 // (bridge/L: 7 x 10 m, Einzel: 7 x 3 m) statt setFromObject, damit Handlauf-
 // und LED-Details sowie Keller/Leitungen nicht mitmessen. Die C-Auskragung
 // (kr=2: 0.50 m, kr=3: 2.25 m, CLAUDE.md) ist Gebädefassade und bleibt
 // enthalten; die Hoehe endet an der Aufbau-Deckel-Oberkante (2H + P.auf).
 const bb=buildingBox().translate(house.position);
 // Technikkeller (Phase 4, Schritt 4; A9, docs/research/keller.md): kreisrunder
 // Schacht mit festem Zentrum unter dem L, Ø P.kel (Annahme, Regler 8-16 m),
 // Boden KEL_YF und Decke KEL_YC (lichte Tiefe KEL_T, Annahme). Nur im
 // Brücken-Layout: die Treppe, die den Keller trägt, existiert dort. "weisse
 // Wanne" bleibt die vom Bauingenieur zu bestätigende Option. Das Terrassen-
 // Polygon bestimmt das Boden-Loch; der Belag folgt in Schritt 5.
 if(top){
  const T=terrace(P),KX=T.kx,KZ=T.kz,rk=T.rk,seg=T.seg,yF=KEL_YF,yC=KEL_YC;site.K={x:KX,z:KZ,r:rk};kellerC.set(KX+OFF.x,(yF+yC)/2,KZ+OFF.z);
  holeW=seg.map(([x,z])=>[x+OFF.x,z+OFF.z]);
  // Bodenfenster: drei Kreise (Referenz-Skizze), nur ausserhalb der Haus-
  // fusstrisse und innerhalb des Kellerkreises; lassen Licht in den Keller.
  const wins=T.wins;
  const withHoles=sh=>{for(const w of wins){const p=new THREE.Path();p.absarc(w.x,-w.z,w.r,0,Math.PI*2,true);sh.holes.push(p)}return sh};
  // Wand: offener Zylinder; Kellerdecke 4 cm mit Treppen- und Fenster-Loch; Boden.
  const wk=mesh(new THREE.CylinderGeometry(rk,rk,yC-yF+.15,128,1,true),mat.cellar,false);wk.position.set(KX,(yF+yC)/2-.075,KZ);layers.cellar.add(wk);
  const lid=new THREE.Shape();lid.absarc(KX,-KZ,rk,0,Math.PI*2,false);withHoles(lid);
  {const p=new THREE.Path();p.absarc(sx,-sz,R+.06,0,Math.PI*2,true);lid.holes.push(p)}
  const lg=new THREE.ExtrudeGeometry(lid,{depth:.04,bevelEnabled:false,curveSegments:96});lg.rotateX(-Math.PI/2);lg.translate(0,yC-.04,0);layers.cellar.add(mesh(lg,mat.cellar,false));
  const fl=mesh(new THREE.CylinderGeometry(rk,rk,.06,96),mat.cellar);fl.position.set(KX,yF-.03,KZ);layers.cellar.add(fl);
  // Terrassen-Belag: Kreisteil als Brücke über dem Boden-Loch, mit Fenster-
  // und Treppen-Aussparungen (Referenz :665-667).
  const ds=withHoles(new THREE.Shape(seg.map(([x,z])=>new THREE.Vector2(x,-z))));
  {const p=new THREE.Path();p.absarc(sx,-sz,R+.06,0,Math.PI*2,true);ds.holes.push(p)}
  const dg=new THREE.ExtrudeGeometry(ds,{depth:.54,bevelEnabled:false,curveSegments:96});dg.rotateX(-Math.PI/2);dg.translate(0,yC,0);house.add(mesh(dg,[mat.deckRound,mat.frame]));
  // Bodenfenster: Glas-Disc, Stahl-Ring und Lichtschacht in den Keller.
  for(const w of wins){const gl=mesh(new THREE.CircleGeometry(w.r,72),mat.win,false);gl.rotation.x=-Math.PI/2;gl.position.set(w.x,.226,w.z);house.add(gl);
   const rg=mesh(new THREE.RingGeometry(w.r-.012,w.r+.05,72),mat.steel,false);rg.rotation.x=-Math.PI/2;rg.position.set(w.x,.243,w.z);house.add(rg);
   const sh=mesh(new THREE.CylinderGeometry(w.r,w.r,.56,48,1,true),mat.frame,false);sh.position.set(w.x,yC+.24,w.z);house.add(sh)}
  // Haustechnik als Volumen (haustechnik.md): das Victron-Maß 48/5000
  // (444x328x240 mm, 30 kg) ist belegt; alle übrigen Quader sind Annahmen
  // ohne Herstellermaß und tragen im Beleg den Vermerk "Annahme".
  // Mastering-Studio (Schritt 6, site.js): Innenausbau sichtbar durch die
  // Bodenfenster; die Haustechnik steht in der Nische hinter Milchglas.
  const inner=new THREE.Group();house.add(inner);
  const stu=studio(inner,layers.cellar,KX,KZ,rk,yF,yC,sx,sz);
  const tp=[0,1,2,3,4].map(i=>stu.tech(i,5));techPos.length=0;techPos.push(...tp);
  const at=(i,w,h,d)=>box(w,h,d,mat.plant,tp[i].x,yF+h/2,tp[i].z);
  layers.tech.add(at(0,.444,.24,.328),at(1,.3,.8,.3),at(2,.5,.6,.4),at(3,.4,.7,.3),at(4,.4,.5,.15));
  // Lüftung über die Fassade (A9): schmaler Schlitz in der geschlossenen
  // Sanitär-Längsseite statt freistehendem Rohr; 2 cm vor der Wandfläche,
  // damit er als aufgesetztes Gitter lesbar ist (versenkt wäre er unsichtbar).
  house.add(box(.5,.15,.04,mat.frame,2.0,.35,0,false));
  // Keller-Ø-Label (A14): separat in der Keller-Ansicht (Ebene Keller an)
  // statt in den Masslinien; das Label liegt in layers.cellar und folgt dem
  // Toggle, damit es nicht durch den Boden scheint.
  const kd=document.createElement('div');kd.className='dim';kd.textContent=`Keller Ø ${P.kel.toFixed(2)} m · ${(Math.PI*rk*rk).toFixed(0)} m² (Annahme)`;
  const klab=new CSS2DObject(kd);klab.position.set(KX+rk,-.2,KZ);layers.cellar.add(klab);
 }
 // Erschliessung und Anlagengeometrie (A12/Schritt 17): Brunnen, Kleinklaeranlage
 // und PV als Annahmen-Geometrie; Rohrtrassen farbcodiert (Wasser/Abwasser/Strom,
 // depthTest:false wie mat.line, X-Ray ueber Grund und Haus). Alle Masse sind
 // ANNahmen: kein Mass stammt aus RECHERCHE.md; die Bohrtiefe 30 m und die
 // 5 kWp sind Kosten-Annahmen aus costs.js, die Geometrie waehlt eigene,
 // gekennzeichnete Anlisten. Der Brunnen ist gewaesserschutzrechtlich
 // bewilligungspflichtig (RECHERCHE.md:10), die Gemeinde entscheidet, ob
 // Brunnen + PV als Erschliessung genuegen (RECHERCHE.md:8).
 {
  const KX=KEL.x,KZ=KEL.z; // Keller-Fuss (festes Zentrum) in Haus-Koordinaten
  // Brunnen: Deckel und Bohrschacht (Annahme), Bohrung 30 m tief als Linie.
  layers.pipes.add(box(.6,.25,.6,mat.concrete,9,.125,-5,false));
  const shaft=mesh(new THREE.CylinderGeometry(.15,.15,1.2,16),mat.concrete);shaft.position.set(9,-.6,-5);layers.pipes.add(shaft);
  const bore=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(9,0,-5),V3(9,-30,-5)]),mat.wasser);bore.renderOrder=9;layers.pipes.add(bore);
  // Kleinklaeranlage (Annahme 2 x 1 x 0.8 m; Kostenposten costs.js ab).
  layers.pipes.add(box(2,.8,1,mat.plant,-6,.4,9,false));
  // PV als freistehende Inselanlage (Annahme 5 x 5 m; ~5 kWp wie costs.js kwp):
  // Zellenraster als LineSegments (1 Draw-Call), auf 4 Pfosten 0.5 m (Annahme).
  const pvG=new THREE.Group();pvG.position.set(12,.5,3);layers.pipes.add(pvG);
  pvG.add(mesh(new THREE.BoxGeometry(5,.06,5),mat.panel));
  for(const [px,pz] of[[-2.3,-2.3],[2.3,-2.3],[-2.3,2.3],[2.3,2.3]])pvG.add(box(.08,.5,.08,mat.frame,px,-.25,pz,false));
  const gp=[];for(let i=0;i<=5;i++){const t=-2.5+i;gp.push(V3(t,.031,-2.5),V3(t,.031,2.5),V3(-2.5,.031,t),V3(2.5,.031,t))}
  const grid=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gp),mat.line);grid.renderOrder=9;pvG.add(grid);
  // Rohrtrassen: Wasser Brunnen -> Keller, Abwasser Keller -> Kleinklaeranlage,
  // Strom PV -> Victron (Wechselrichter im Keller). Je Linie mit Knick unter Grund.
  const line=(pts,m)=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),m);l.renderOrder=9;layers.pipes.add(l)};
  if(top&&techPos.length){const [v,t]=[techPos[0],techPos[1]];
  line([V3(9,0,-5),V3(9,-1.5,-5),V3(t.x,-1.5,t.z),V3(t.x,KEL_YF,t.z)],mat.wasser);
  line([V3(t.x,KEL_YF,t.z),V3(t.x,-1.5,t.z),V3(-6,-1.5,9),V3(-6,0,9)],mat.abwasser);
  line([V3(12,.5,3),V3(12,-1.5,3),V3(v.x,-1.5,v.z),V3(v.x,KEL_YF+.12,v.z)],mat.strom)}
 }
 const sg=new THREE.Group();house.add(sg);site.path=buildAccess(sg);const pond=buildPond(sg,site.K);
 // Massstabsfigur neben dem Kiesplatz, Blick zum Haus
 const pers=person();pers.position.set(L+1.6,0,-.9);pers.rotation.y=-2.4;house.add(pers);
 // Eingangsleuchte über der Tür (Abend/Nacht, applyLight über lamps.list); Werte Annahme
 {const ex=ENTRY.a+ENTRY.lw/2,sp=new THREE.SpotLight(0xffd2a0,0,9,.8,.75,2);sp.position.set(ex,H-.3,-.3);sp.target.position.set(ex,0,-1.6);house.add(sp,sp.target,box(.3,.05,.12,mat.bollard,ex,H-.27,-.07,false));lamps.list.push(sp)}
 // Rasen (Welt-Meter): eben an Haus, Kies, Keller, Teich und Anlagen; kein Gras auf
 // Haus, Kies und Teich. Das Terrassenloch kommt als Polygon (holeW).
 {const w=(x0,z0,x1,z1)=>[x0+OFF.x,z0+OFF.z,x1+OFF.x,z1+OFF.z],zEnd=lay==='one'?W:L+W;
  const flats=[{rect:w(-.6,-7.4,L+.6,zEnd+.6)},{c:pond.c,r:pond.r},{c:pond.wf,r:1.2},{rect:w(9.2,.2,14.8,5.8)},{c:[9+OFF.x,-5+OFF.z],r:.6},{rect:w(-7.2,8.3,-4.8,9.7)}];
  if(site.K)flats.push({c:[site.K.x+OFF.x,site.K.z+OFF.z],r:site.K.r+.4});
  const nogo=[{rect:w(-.15,-6.95,L+.15,zEnd+.15)},{c:pond.c,r:2.35},{c:pond.wf,r:1}];
  setLawn(holeW,flats,nogo)}
 buildDims(bb);
 applyLevels();
 const mt=metrics(P,state);
 $('note').textContent=mt.module+info;
}
// Explizite BBox der Gebaeudemasse (A14): Haus-Koordinaten (vor der
// Zentrierung), layoutabhaengig. bridge/L: x 0..L, z 0..L+W; Einzel: 7 x 3.
// Die C-Auskragung (z0) bleibt in der BBox, weil sie reale Gebaedeflaeche ist.
function buildingBox(){
 const lay=state.layout,top=lay==='bridge',H=P.rh+SLAB;
 return new THREE.Box3(V3(0,0,top?3-BAY*P.kr:0),V3(L,top?2*H+P.auf+.05:H+.05,lay==='one'?W:L+W));
}
function buildDims(bb){
 dims.traverse(o=>o.geometry?.dispose());dims.clear();
 const {min,max}=bb,o=1.3,y=.06;
 const seg=(a,b,t)=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),mat.line);l.renderOrder=9;dims.add(l);const d=document.createElement('div');d.className='dim';d.textContent=t;const lab=new CSS2DObject(d);lab.position.copy(a).lerp(b,.5);dims.add(lab)};
 const m=v=>v.toFixed(2)+' m';
 seg(V3(min.x,y,max.z+o),V3(max.x,y,max.z+o),m(max.x-min.x));
 seg(V3(max.x+o,y,min.z),V3(max.x+o,y,max.z),m(max.z-min.z));
 seg(V3(min.x-o,0,min.z),V3(min.x-o,max.y,min.z),m(max.y));
 dims.visible=state.dims;
}
// Ebenen (A12): Toggles blenden Keller/Technik/Entwässerung ein oder aus.
// Die unterirdischen Ebenen erscheinen als Ghost (X-Ray über Boden und Haus,
// depthTest:false wie mat.line), damit sie auch von aussen sichtbar sind;
// die Entwässerung ist Building Fabric und bleibt materialgetreu sichtbar.
// build() ruft applyLevels() am Ende auf; der UI-Toggle ruft es direkt,
// ein Rebuild ist nicht nötig.
export function applyLevels(peek=null){
 for(const k in layers){const g=layers[k],on=!!state.levels[k]||k===peek;g.visible=on;
  const gm=k==='cellar'?mat.ghost:k==='tech'?mat.plantX:null;
  if(gm)g.traverse(o=>{if(o.isMesh){o.userData.m0??=o.material;o.material=gm}})}
 // Keller-Ebene an: Boden, Lichtung und Terrassenbelag durchscheinend, damit das
 // Studio von aussen sichtbar wird (Röntgen wie im Referenz-Build).
 const x=(!!state.levels.cellar||peek==='cellar')&&state.layout==='bridge';
 for(const [m,o] of[...groundMats.map(g=>[g,.25]),[mat.deckRound,.3]]){m.transparent=x;m.opacity=x?o:1;m.depthWrite=!x;m.needsUpdate=true}
 // Maske (Terrassenloch) bleibt; die Schwelle sinkt unter die Röntgen-Deckkraft.
 for(const g of groundMats)g.alphaTest=x?.1:.5;
 clearing.visible=!x;grassVisible(!x);
}
export function updateRefl(){
 house.visible=false;dims.visible=false;cubeCam.position.set(0,2,0);cubeCam.update(renderer,scene);house.visible=true;
 // Zylinder: eigene Kamera in seiner Mitte, ohne Zylinderglas und Ebenen (Schritt 9).
 if(cylRef.pos){const lv=Object.values(layers).map(g=>g.visible);cylRef.hide.forEach(o=>o.visible=false);Object.values(layers).forEach(g=>g.visible=false);house.updateMatrixWorld(true);
  cubeCam2.position.copy(cylRef.pos).add(house.position);cubeCam2.update(renderer,scene);cylRef.hide.forEach(o=>o.visible=true);Object.values(layers).forEach((g,i)=>g.visible=lv[i])}
 dims.visible=state.dims;
}
