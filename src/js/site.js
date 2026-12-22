// Gelände und Innenausbau ausserhalb der Module (Phase 4, Schritte 6, 10, 11):
// Mastering-Studio im runden Keller, Zufahrt mit Kies, autonomes E-Fahrzeug,
// Ladestation, Teich mit Wasserfall. Geometrie aus dem Referenz-Build
// claude.ai-Build übernommen (Phase 4); alle Masse sind Annahmen.
// Koordinaten: lokale Haus-Koordinaten (vor dem Ursprung ORIGIN).
import * as THREE from 'three';
import {CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {mulberry,PATH,M,ORIGIN} from './state.js';
import {height,fbm} from './terrain.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mat,boardUV} from './materials.js';
import {anim} from './anim.js';

const {L}=M;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),V2=(x,y)=>new THREE.Vector2(x,y);
function mesh(g,m,cast=true){const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;return o}
function box(w,h,d,m,x,y,z,cast=true){const o=mesh(new THREE.BoxGeometry(w,h,d),m,cast);o.position.set(x,y,z);return o}
function cyl(a,b,r,m,cast=true){const d=b.clone().sub(a),o=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m,cast);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return o}
function label(text,p,grp){const d=document.createElement('div');d.className='dim';d.textContent=text;const o=new CSS2DObject(d);o.position.copy(p);grp.add(o);return o}

// Ringsegment (Pult), Winkel in der XZ-Ebene (x = cos, z = sin)
function annulus(r0,r1,a0,a1,t){const s=new THREE.Shape(),n=40;for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,p=[Math.cos(a)*r1,-Math.sin(a)*r1];i?s.lineTo(...p):s.moveTo(...p)}for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;s.lineTo(Math.cos(a)*r0,-Math.sin(a)*r0)}const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:24});g.rotateX(-Math.PI/2);return g}
// Naturstein: Kugel mit glatter Rauschverformung (fbm), deterministisch je seed;
// mergeVertices für weiche Normalen ohne Facetten.
function rockGeo(r,seed,sy=.7){let g=new THREE.IcosahedronGeometry(r,4);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g);const p=g.attributes.position,v=new THREE.Vector3(),o=seed*7.31;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize(),k=1+fbm(n.x*1.6+o,n.y*1.6+n.z*1.3-o,3)*.6+Math.abs(fbm(n.x*4+n.z*3+o,n.y*4-o,3))*.35;v.multiplyScalar(k);v.y*=sy;if(v.y<-r*.25*sy)v.y=-r*.25*sy;p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();
 // Farbe je Vertex: Grautöne aus Rauschen, Moos auf nach oben zeigenden Flächen
 const nr=g.attributes.normal,c=new Float32Array(p.count*3),gr=new THREE.Color(),mo=new THREE.Color(.16,.22,.07);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=fbm(x*3+o,z*3+y*2,3),l=.3+f*.32;gr.setRGB(l*.94,l*.96,l);const m=Math.max(0,Math.min(1,(nr.getY(i)-.55)*3+fbm(x*6-o,z*6,2)*2));gr.lerp(mo,m*.8);c.set([gr.r,gr.g,gr.b],i*3)}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
const cylTheta=(a0,a1)=>[Math.PI/2-a1,a1-a0];

// Mastering-Studio im runden Keller (Hinweis: runde Räume sind akustisch heikel,
// Akustikplanung nötig). g = Innenausbau-Gruppe, lab = Gruppe für Labels.
// Rückgabe: Anschlusspunkte Tank und Wechselrichter für Leitungen.
export function studio(g,lab,kx,kz,rk,yF,yC,sx,sz){
 const th=Math.atan2(sz-kz,sx-kx),phi=th+Math.PI;
 const dir=a=>V3(Math.cos(a),0,Math.sin(a)),atC=(a,d,y=0)=>V3(kx+Math.cos(a)*d,yF+y,kz+Math.sin(a)*d);
 const LP=V3(kx,yF,kz).add(dir(phi).multiplyScalar(.6)),atL=(a,d,y=0)=>LP.clone().add(dir(a).multiplyScalar(d)).setY(yF+y);
 const look=(o,p)=>{o.lookAt(p.x,o.position.y,p.z);return o};
 const fl=mesh(new THREE.CircleGeometry(rk,96),mat.studioFloor,false);fl.rotation.x=-Math.PI/2;fl.position.set(kx,yF+.002,kz);g.add(fl);
 const rug=mesh(new THREE.CircleGeometry(1.9,64),mat.rug,false);rug.rotation.x=-Math.PI/2;rug.position.copy(LP).setY(yF+.012);g.add(rug);
 const desk=mesh(annulus(.72,1.38,phi-.78,phi+.78,.06),mat.deskTop);desk.position.set(LP.x,yF+.72,LP.z);g.add(desk);
 for(const s of[-1,1]){const p=atL(phi+s*.7,1.05,.36);g.add(look(box(.05,.72,.62,mat.frame,p.x,p.y,p.z),LP))}
 for(const s of[-1,0,1]){const p=atL(phi+s*.36,1.2,1.12),o=box(s?.62:.78,s?.38:.44,.03,mat.screen,p.x,p.y,p.z,false);g.add(look(o,LP.clone().setY(p.y)))}
 const mc=atL(phi,.96,.81);g.add(look(box(.32,.07,.22,mat.rackBody,mc.x,mc.y,mc.z),LP));
 const kb=atL(phi-.35,.9,.795);g.add(look(box(.42,.03,.15,mat.frame,kb.x,kb.y,kb.z),LP));
 // Hauptmonitore im Stereodreieck (±30°), Subwoofer
 for(const s of[-1,1]){const sp=new THREE.Group(),p=atL(phi+s*.52,2.15);
  sp.add(box(.46,.36,.46,mat.frame,0,.18,0),box(.52,1.18,.5,mat.speaker,0,.36+.59,0));
  for(const [y,r] of[[.66,.18],[1.0,.13],[1.3,.045]]){const w=mesh(new THREE.CylinderGeometry(r,r,.03,40),mat.cone,false);w.rotation.x=Math.PI/2;w.position.set(0,y,.26);sp.add(w)}
  sp.position.copy(p);g.add(look(sp,LP))}
 const sub=atL(phi,2.75);g.add(look(box(.66,.56,.66,mat.speaker,sub.x,yF+.28,sub.z),LP));
 // Diffusor hinter den Monitoren (Holzklötze, instanziert)
 {const n=12*8,im=new THREE.InstancedMesh(new THREE.BoxGeometry(.095,.095,1),mat.diffuser,n),R=mulberry(3),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),pp=new THREE.Vector3(),sc=new THREE.Vector3();
  const base=atC(phi,rk-.32,1.45),grp=new THREE.Group();grp.position.copy(base);look(grp,V3(kx,base.y,kz));grp.updateMatrixWorld(true);let i=0;
  for(let a=0;a<12;a++)for(let b=0;b<8;b++){const d=.04+R()*.22;pp.set(-.55+a*.1,-.35+b*.1,d/2);sc.set(1,1,d);m4.compose(pp,q,sc);m4.premultiply(grp.matrixWorld);im.setMatrixAt(i++,m4)}
  im.castShadow=im.receiveShadow=true;g.add(im)}
 // Outboard-Racks links und rechts
 const unitC=[0xb8bcc0,0x1a1a1a,0x2b4b7c,0xd8cfb8,0x8a8f94],unitM=unitC.map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.6,roughness:.35}));
 for(const s of[-1,1]){const r=new THREE.Group(),p=atL(phi+s*1.5,1.45);r.add(box(.6,1.08,.56,mat.rackBody,0,.54,0));
  for(let u=0;u<8;u++){const y=.12+u*.12;r.add(box(.52,.1,.02,unitM[(u+(s>0?2:0))%5],0,y,.29,false));
   for(let k=0;k<3;k++)r.add(box(.016,.016,.01,k===1?mat.ledRed:mat.ledGreen,-.2+k*.05+u%2*.12,y+.02,.302,false))}
  r.position.copy(p);g.add(look(r,LP))}
 // Stuhl, Kundensofa
 {const c=new THREE.Group();c.add(cyl(V3(0,.05,0),V3(0,.46,0),.035,mat.steel),box(.56,.06,.56,mat.frame,0,.03,0),box(.52,.09,.5,mat.sofa,0,.5,0),box(.5,.62,.07,mat.sofa,0,.86,-.26));c.position.copy(LP);look(c,atL(phi,2,0));g.add(c)}
 {const a=th-1.05,p=atC(a,rk-.78),c=new THREE.Group();c.add(box(2.1,.42,.86,mat.sofa,0,.21,0),box(2.1,.5,.2,mat.sofa,0,.62,-.33),box(.2,.6,.86,mat.sofa,-.95,.3,0),box(.2,.6,.86,mat.sofa,.95,.3,0));c.position.copy(p);look(c,V3(kx,p.y,kz));g.add(c)}
 // Akustikpaneele an der Wand (frei: Treppe, Technik, Diffusor)
 const angd=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 const nP=Math.round(2*Math.PI*(rk-.06)/1.1);for(let i=0;i<nP;i++){const a=i/nP*Math.PI*2;if(angd(a,th)<.48||(angd(a,th+1.05)<.55)||angd(a,phi)<.3)continue;const p=atC(a,rk-.06,1.4);g.add(look(box(.82,1.6,.07,i%3?mat.fabric:mat.fabric2,p.x,p.y,p.z,false),V3(kx,p.y,kz)))}
 // Akustikwolke, LED-Voute
 g.add(box(2.7,.08,2.7,mat.fabricLight,LP.x,yC-.42,LP.z,false));
 const cove=mesh(new THREE.TorusGeometry(rk-.22,.03,8,160),mat.cove,false);cove.rotation.x=Math.PI/2;cove.position.set(kx,yC-.06,kz);g.add(cove);
 // Haustechnik-Nische hinter Milchglas (Volumen; Victron-Mass siehe house.js, Rest Annahme)
 const t0=th+.55,t1=th+1.55,[ts,tl]=cylTheta(t0,t1),part=mesh(new THREE.CylinderGeometry(rk-1.05,rk-1.05,yC-yF,48,1,true,ts,tl),mat.frost,false);part.position.set(kx,(yF+yC)/2,kz);g.add(part);
 // Licht im Studio (immer an)
 const l1=new THREE.PointLight(0xfff0dd,45,12,2);l1.position.copy(LP).setY(yC-.6);g.add(l1);
 const l2=new THREE.PointLight(0xffd6a0,10,7,2);l2.position.copy(atL(phi,1.8,1.8));g.add(l2);
 label('Mastering-Studio',LP.clone().setY(yC-.2),lab);label('Haustechnik',atC(t0+.5,rk-.6,2.0),lab);
 return{tech:(i,n)=>atC(t0+.12+i*(t1-t0-.24)/Math.max(1,n-1),rk-.45)};
}

// Kiesband entlang einer Mittellinie (CatmullRom), Breite w
function ribbon(pts,w,y){const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],0,p[1]))),n=260,pos=[],uv=[],idx=[];let len=0,prev=null;
 for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),tg=c.getTangent(t),nx=-tg.z,nz=tg.x,l=Math.hypot(nx,nz);if(prev)len+=p.distanceTo(prev);prev=p;
  for(const s of[-1,1]){const vx=p.x+nx/l*w/2*s,vz=p.z+nz/l*w/2*s;pos.push(vx,y+height(vx+ORIGIN.x,vz+ORIGIN.z),vz);uv.push((s+1)/2*w/3,len/3)}
  if(i<n){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 if(g.attributes.normal.getY(0)<0){idx.reverse();g.setIndex(idx);g.computeVertexNormals()}
 return{g,len}}
export const ROAD_W=3.4,PAD={x0:0,x1:L,z0:-6.8};

// Zufahrt, Kiesplatz, Auto, Ladestation (Schritt 10). Rückgabe: Kiesfläche in m².
export function buildAccess(g){
 const rb=ribbon(PATH,ROAD_W,.05);g.add(mesh(rb.g,mat.gravel,false));
 const pg0=new THREE.ShapeGeometry(new THREE.Shape([[PAD.x0,0],[PAD.x1,0],[PAD.x1,-PAD.z0],[PAD.x0,-PAD.z0]].map(([x,y])=>V2(x,y))));
 pg0.rotateX(-Math.PI/2);const pad=mesh(pg0,mat.gravelPad,false);pad.position.y=.04;g.add(pad);
 // Radstopp aus Lärche
 g.add(mesh(boardUV(new THREE.BoxGeometry(1.5,.12,.14),1.5,.12,.14,'v',1),mat.clad).translateX(1.5).translateY(.06).translateZ(-.62));
 // Autonomes E-Fahrzeug, markenneutral (Annahme 4.70 x 1.86 x 1.50 m)
 const car=new THREE.Group(),CW=1.86;
 const ext=(sh,w,bv,m)=>{const gg=new THREE.ExtrudeGeometry(sh,{depth:w-2*bv,bevelEnabled:true,bevelSize:bv*.8,bevelThickness:bv,bevelSegments:4,curveSegments:24});gg.rotateY(-Math.PI/2);gg.translate((w-2*bv)/2,0,0);return mesh(gg,m)};
 const body=new THREE.Shape();body.moveTo(-2.3,.3);body.lineTo(-1.87,.3);body.absarc(-1.45,.36,.42,Math.PI,0,true);body.lineTo(1.03,.3);body.absarc(1.45,.36,.42,Math.PI,0,true);body.lineTo(2.3,.3);
 body.splineThru([V2(2.38,.5),V2(2.33,.72),V2(2.0,.87),V2(1.2,.99),V2(-.4,1.01),V2(-1.95,1.0),V2(-2.24,.93),V2(-2.35,.78),V2(-2.36,.55),V2(-2.3,.3)]);
 car.add(ext(body,CW,.08,mat.paint));
 const gh0=new THREE.Shape();gh0.moveTo(1.25,.95);gh0.splineThru([V2(.55,1.38),V2(0,1.47),V2(-.7,1.47),V2(-1.6,1.33),V2(-2.05,.98)]);gh0.lineTo(1.25,.95);
 car.add(ext(gh0,CW-.14,.06,mat.carGlass));
 for(const x of[-.82,.82])for(const z of[-1.45,1.45]){const w=new THREE.Group(),sg=Math.sign(x);
  const ty=mesh(new THREE.CylinderGeometry(.36,.36,.24,32),mat.tyre);ty.rotation.z=Math.PI/2;w.add(ty);
  const rim=mesh(new THREE.CylinderGeometry(.25,.25,.245,32),mat.rackBody,false);rim.rotation.z=Math.PI/2;w.add(rim);
  for(let k=0;k<5;k++){const sp=box(.02,.22,.06,mat.steel,sg*.125,0,0,false);sp.geometry.translate(0,.11,0);sp.rotation.x=k/5*Math.PI*2;w.add(sp)}
  w.position.set(x,.36,z);car.add(w)}
 car.add(box(1.6,.12,3.6,mat.tyre,0,.24,0,false));
 const ld=mesh(new THREE.CylinderGeometry(.13,.15,.14,32),mat.carGlass);ld.position.set(0,1.55,-.15);car.add(ld,box(.42,.03,.32,mat.rackBody,0,1.485,-.15,false));
 for(const x of[-.9,.9])for(const z of[1.95,-1.95]){const sn=mesh(new THREE.SphereGeometry(.05,16,10),mat.rackBody,false);sn.position.set(x,.72,z);car.add(sn)}
 for(const x of[-.97,.97])car.add(box(.1,.05,.06,mat.rackBody,x,1.02,.95,false));
 car.add(box(1.5,.035,.03,mat.ledWhite,0,.74,2.35,false),box(1.6,.04,.03,mat.ledRed,0,.86,-2.36,false));
 car.position.set(1.5,0,-2.65);g.add(car); // Nase unter der OG-Auskragung
 carSlot.g=g;carSlot.proc=car;placeCar();
 // Ladestation mit Kabel
 const ch=new THREE.Group();ch.add(box(.3,1.45,.2,mat.frame,0,.725,0),box(.24,.5,.02,mat.carGlass,0,1.05,-.105,false));
 const ring=mesh(new THREE.TorusGeometry(.07,.012,8,32),mat.ledGreen,false);ring.position.set(0,1.38,-.11);ch.add(ring);
 ch.position.set(3.05,0,-.45);ch.rotation.y=-Math.PI/2;g.add(ch);
 g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(2.94,.95,-.45),V3(2.78,.2,-.7),V3(2.6,.2,-1.0),V3(2.47,.8,-1.1)]),40,.018,6),mat.frame,false));
 // Weglichter (Abend/Nacht): Poller alle 6 m am Wegrand bis rund 40 m, Lichtkegel
 // als additive Scheibe statt echter Lichtquellen (Leistung, Annahme Abstand/Höhe).
 {const c=new THREE.CatmullRomCurve3(PATH.map(p=>V3(p[0],0,p[1]))),n=Math.floor(Math.min(40,rb.len)/6);
  for(let i=1;i<=n;i++){const t=c.getUtoTmapping(i*6/rb.len),p=c.getPoint(t),tg=c.getTangent(t),x=p.x+tg.z*(ROAD_W/2+.35),z=p.z-tg.x*(ROAD_W/2+.35),y=height(x+ORIGIN.x,z+ORIGIN.z);
   g.add(box(.12,.7,.12,mat.frame,x,y+.35,z),box(.14,.08,.14,mat.bollard,x,y+.66,z,false));
   const pl=mesh(new THREE.CircleGeometry(1.6,32),mat.pool,false);pl.rotation.x=-Math.PI/2;pl.position.set(x,y+.08,z);g.add(pl)}}
 return rb.len*ROAD_W+(PAD.x1-PAD.x0)*-PAD.z0;
}

// Fahrzeug: glTF-Modell "Car Concept" (Khronos, CC-BY-4.0, Logos entfernt,
// tools/prepare-car.mjs, Nachweis in assets.json und unter Quellen). Bis es
// geladen ist (oder falls es fehlt), bleibt das einfache Fahrzeug stehen.
// Die Geometrie ist geteilt (userData.keep): build() gibt sie nicht frei.
const carSlot={g:null,proc:null};let carModel=null;
function placeCar(){
 if(!carModel||!carSlot.g)return;
 carSlot.proc.visible=false;const m=carModel.clone();m.position.copy(carSlot.proc.position);carSlot.g.add(m);
}
export const carSettled=(async()=>{
 try{
  const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js')]);
  const gl=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/models/car.glb');
  gl.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.keep=true;const m=o.material;m.envMapIntensity=1.2;if(m.iridescence)m.iridescence*=.3}});
  carModel=gl.scene;placeCar();return true;
 }catch(e){console.warn('Fahrzeugmodell nicht geladen, einfaches Fahrzeug bleibt:',e?.message||e);return false}
})();

// Massstabsfigur 1.75 m (Annahme), aus Drehkörpern: neutral wie in Architekturmodellen.
export function person(){
 const g=new THREE.Group(),lathe=(pts,m)=>mesh(new THREE.LatheGeometry(pts.map(([r,y])=>V2(r,y)),32),m);
 const leg=s=>{const l=lathe([[.001,0],[.05,.01],[.055,.06],[.06,.45],[.07,.5],[.085,.86],[.1,.95],[.001,.96]],mat.person);l.position.x=s*.09;return l};
 g.add(leg(-1),leg(1));
 const tor=lathe([[.001,.9],[.16,.92],[.17,1.0],[.15,1.12],[.18,1.33],[.2,1.42],[.12,1.47],[.06,1.5],[.001,1.5]],mat.person);tor.scale.set(1,1,.62);g.add(tor);
 const arm=s=>{const a=lathe([[.001,0],[.035,.02],[.04,.25],[.045,.3],[.05,.55],[.055,.6],[.001,.62]],mat.person);a.position.set(s*.22,.82,0);a.rotation.z=s*.06;return a};
 g.add(arm(-1),arm(1));
 const neck=lathe([[.045,1.48],[.05,1.56],[.001,1.57]],mat.person),head=mesh(new THREE.SphereGeometry(.1,32,20),mat.person);head.scale.set(.85,1.15,1);head.position.y=1.65;
 g.add(neck,head);return g;
}

// Teich-Effekte (Ringwellen am Wasserfall): Holder, weil build() die Meshes ersetzt.
const pondFx={rings:[]};
anim.fns.push(t=>{pondFx.rings.forEach((r,i)=>{const k=((t*.55+i/pondFx.rings.length)%1);r.scale.setScalar(.35+k*1.1);r.material.opacity=.55*(1-k)})});

// Teich mit kleinem Wasserfall vor der runden Terrasse (Schritt 11).
// K = Kellerkreis {x,z,r}; ohne Keller (L/Einzel) ein fester Ersatzpunkt.
export function buildPond(g,K){
 const a=.33,dx=Math.cos(a),dz=Math.sin(a),c0=K?[K.x,K.z,K.r]:[5,6.5,3.6],PC=[c0[0]+dx*(c0[2]+2.7),c0[1]+dz*(c0[2]+2.7)];
 const pr=t=>1.65*(1+.12*Math.sin(t*3)+.06*Math.cos(t*5)),ps=new THREE.Shape();
 for(let i=0;i<=48;i++){const t=i/48*Math.PI*2,p=[PC[0]+Math.cos(t)*pr(t)*1.15,-(PC[1]+Math.sin(t)*pr(t)*.85)];i?ps.lineTo(...p):ps.moveTo(...p)}
 const pg=new THREE.ShapeGeometry(ps,48);pg.rotateX(-Math.PI/2);const pond=mesh(pg,mat.water,false);pond.position.y=.07;g.add(pond);
 for(let i=0;i<18;i++){const t=i/18*Math.PI*2,r=pr(t)+.12,o=mesh(rockGeo(.16+((i*7)%5)*.03,40+i,.6),mat.rock);o.position.set(PC[0]+Math.cos(t)*r*1.15,.08,PC[1]+Math.sin(t)*r*.85);g.add(o)}
 const WF=[PC[0]+dx*2.15,PC[1]+dz*2.15];
 for(const [y,r,s,o] of[[.25,.62,21,0],[.72,.48,22,.1],[1.12,.36,23,.05]]){const m=mesh(rockGeo(r,s,.75),mat.rock);m.position.set(WF[0]+dx*o,y,WF[1]+dz*o);g.add(m)}
 // Fallwasser: gebogenes Band (Wurfparabel weg vom Fels), Streifen fliessen nach unten
 const fg=new THREE.PlaneGeometry(.34,1.05,1,14),fp=fg.attributes.position;for(let i=0;i<fp.count;i++){const t=(.525-fp.getY(i))/1.05;fp.setZ(i,.28*t*t)}fg.computeVertexNormals();
 const fall=mesh(fg,mat.fall,false);fall.position.set(WF[0]-dx*.42,.62,WF[1]-dz*.42);fall.rotation.set(0,Math.atan2(-dx,-dz),0);fall.rotateX(-.12);g.add(fall);
 const foam=mesh(new THREE.CircleGeometry(.32,24),mat.foam,false);foam.rotation.x=-Math.PI/2;foam.position.set(WF[0]-dx*.68,.075,WF[1]-dz*.68);g.add(foam);
 pondFx.rings=[0,1,2].map(()=>{const r=mesh(new THREE.RingGeometry(.3,.34,48),mat.foam.clone(),false);r.rotation.x=-Math.PI/2;r.position.set(WF[0]-dx*.68,.076,WF[1]-dz*.68);g.add(r);return r});
 // Ebene Fläche und Gras-Aussparung für den Rasen (Welt = lokal + ORIGIN)
 return{c:[PC[0]+ORIGIN.x,PC[1]+ORIGIN.z],r:2.6,wf:[WF[0]+ORIGIN.x,WF[1]+ORIGIN.z]};
}
