// Prozedurale Texturen und Materialien. rnd ist ein eigener Zufallsstrom (Seed 7);
// die Verbrauchsreihenfolge der Texturen bestimmt ihr Aussehen und darf sich nicht
// mit dem Wald-Stream (Seed 42 in forest.js) vermischen.
import * as THREE from 'three';
import {mulberry,state} from './state.js';
import {aniso,cubeRT,cubeRT2} from './scene.js';
import {anim} from './anim.js';

const rnd=mulberry(7);

// Texturen (prozedural, keine externen Bilder)
function tex(w,h,draw,rx=1,ry=rx,color=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=aniso;return t}
function speckle(g,w,h,base,cols,n,sz){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.globalAlpha=.3+rnd()*.55;g.fillStyle=cols[i%cols.length];const s=1+rnd()*sz;g.fillRect(rnd()*w,rnd()*h,s,s*(.6+rnd()))}g.globalAlpha=1}
function boards(g,w,h,c,n,vert){const bw=(vert?w:h)/n;for(let i=0;i<n;i++){const k=.8+rnd()*.32;g.fillStyle=`rgb(${c[0]*k|0},${c[1]*k|0},${c[2]*k|0})`;vert?g.fillRect(i*bw,0,bw,h):g.fillRect(0,i*bw,w,bw);g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1;for(let j=0;j<16;j++){const o=i*bw+rnd()*bw,d=()=>rnd()*5-2.5;g.beginPath();if(vert){g.moveTo(o,0);g.bezierCurveTo(o+d(),h*.33,o+d(),h*.66,o,h)}else{g.moveTo(0,o);g.bezierCurveTo(w*.33,o+d(),w*.66,o+d(),w,o)}g.stroke()}g.fillStyle='rgba(0,0,0,.55)';vert?g.fillRect(i*bw,0,2,h):g.fillRect(0,i*bw,w,2)}}
// Dielen in Längsrichtung der Fläche: auf der Fassade (Endfläche, u quer) horizontale
// Bohlen, auf der Terrasse (oben, v entlang z) senkrechte Streifen im Texturrum.
// Die Breite ergibt sich aus Repeat und Bohlenzahl je Tile (Annahme ~13-16 cm).
// Die Aussenhölzer (clad/deck) tragen die Bohlen über boardUV in der Geometrie:
// Repeat bleibt 1, damit die Skalierung allein aus der Flächenmasse folgt.
const tClad=tex(512,512,(g,w,h)=>boards(g,w,h,[214,170,120],12,false),1,1);
const tOak=tex(512,512,(g,w,h)=>boards(g,w,h,[196,150,104],8,false),4,2);
const tOakX=tOak.clone();tOakX.repeat.set(.6,.6);tOakX.needsUpdate=true;
const tDeck=tex(512,512,(g,w,h)=>boards(g,w,h,[214,172,124],10,true),1,1);
// Dielenbreite Lärche (A3). docs/research/laerche.md nennt keine Brettdimension,
// darum Annahme 15 cm; alle Aussenhölzer teilen diese Breite.
export const BOARD=.15;
// Skaliert die UVs einer 1-Segment-BoxGeometry, damit die Bohlenbreite weltweit
// BOARD bleibt, unabhängig von der Flächenmasse (A3). BoxGeometry-Face-Reihenfolge
// px,nx,py,ny,pz,nz; je Face 4 Verts. widthAxis 'v': Bohlenbreite über Textur-v
// (horizontale Bohlen, Fassade/Endfläche); 'u': über Textur-u (Deck von oben).
export function boardUV(geo,w,h,d,widthAxis,n){
 const uv=geo.attributes.uv;
 // Weltmasse je Face entlang Textur-u und -v.
 const su=[d,d,w,w,w,w],sv=[h,h,d,d,h,h];
 for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;
  uv.setXY(k,uv.getX(k)*su[f]/(BOARD*n),uv.getY(k)*sv[f]/(BOARD*n))}
 uv.needsUpdate=true;return geo;
}
export const tGround=tex(512,512,(g,w,h)=>speckle(g,w,h,'#3a3925',['#4b4a2c','#5c4e33','#2c3820','#6e5c3c','#3f5229','#7a6a48'],9000,3),110);
export const tGrass=tex(512,512,(g,w,h)=>speckle(g,w,h,'#4b6630',['#5d7a38','#3d5824','#6f8a45','#4a5f2c','#80984f'],9000,2.4),24);

export const mat={
 frame:new THREE.MeshStandardMaterial({color:0x1b1e20,roughness:.5,metalness:.65}),
 // Helle Lärche: Diffuse aus der CC0-Textur aufgehellt (tools/lighten-wood.py,
 // Palette als Annahme, docs/research/laerche.md); keine Farbtönung mehr.
 clad:new THREE.MeshStandardMaterial({map:tClad,roughness:.85}),
 floor:new THREE.MeshStandardMaterial({map:tOak,roughness:.55}),
 deck:new THREE.MeshStandardMaterial({map:tDeck,roughness:.8}),
 // Runder Terrassen-Belag (Phase 4, Schritt 5): dieselbe helle Lärche wie mat.deck,
 // für den Extrude-Kreisteil (UV in Metern, Repeat in assets.js).
 deckRound:new THREE.MeshStandardMaterial({map:tDeck,roughness:.78}),
 wet:new THREE.MeshStandardMaterial({color:0x2d2f30,roughness:.35}),
 panel:new THREE.MeshStandardMaterial({color:0x202020,emissive:0xffc58a,emissiveIntensity:0}),
 glass:new THREE.MeshPhysicalMaterial({color:0x9fb0b4,metalness:1,roughness:.03}),
 rail:new THREE.MeshPhysicalMaterial({color:0xdcebea,roughness:.05,transparent:true,opacity:.3}),
 // Bodenfenster (Phase 4, Schritt 5): dunkles Spiegelglas, Referenz mat.win.
 win:new THREE.MeshPhysicalMaterial({color:0xa8b6b8,metalness:1,roughness:.04}),
 steel:new THREE.MeshStandardMaterial({color:0xb9c0c3,metalness:.9,roughness:.3}),
 // Technikkeller (A9): Wanne einfarbig in Beton-Optik ("weisse Wanne" bleibt
 // Option zur Bestätigung durch den Bauingenieur, docs/research/keller.md);
 // Anlagenteile als Volumen in Anlagen-Grau (docs/research/haustechnik.md).
 concrete:new THREE.MeshStandardMaterial({color:0x9a9d9f,roughness:.95,side:THREE.DoubleSide}),
 // Keller (Phase 4): Wanne in Beton-Optik, wie mat.concrete; "weisse Wanne"
 // bleibt die vom Bauingenieur zu bestätigende Option (docs/research/keller.md).
 cellar:new THREE.MeshStandardMaterial({color:0xa9a8a3,roughness:.92,side:THREE.DoubleSide}),
 plant:new THREE.MeshStandardMaterial({color:0x5f7482,roughness:.55,metalness:.2}),
 // Ebenen-System (A12): Ghost-Materialien für unterirdische Ebenen - X-Ray über
 // Boden und Haus (depthTest:false wie mat.line), damit die Toggles auch von
 // aussen etwas zeigen; Keller-Wanne blass, Anlagenteile farbig.
 ghost:new THREE.MeshStandardMaterial({color:0xaebfc9,transparent:true,opacity:.18,depthWrite:false,depthTest:false}),
 plantX:new THREE.MeshStandardMaterial({color:0x5f7482,transparent:true,opacity:.55,depthWrite:false,depthTest:false}),
 tread:new THREE.MeshStandardMaterial({color:0xb98a5a,roughness:.6}),
 floorX:new THREE.MeshStandardMaterial({map:tOakX,roughness:.55}),
 sail:new THREE.MeshStandardMaterial({color:0xece6da,roughness:.95,side:THREE.DoubleSide}),
 // LED-Kanten: emissive, erst Abend/Nacht aktiv (applyLight in ui.js); der Bloom
 // (postprocessing) blüht nur über dem Schwellwert, docs/research/led.md.
 led:new THREE.MeshStandardMaterial({color:0x14161a,emissive:0xffd9a0,emissiveIntensity:0,roughness:.4}),
 line:new THREE.LineBasicMaterial({color:0x2bd17e,depthTest:false,transparent:true}),
 // Rohrtrassen (A12/Schritt 17): farbcodiert wie mat.line (depthTest:false,
 // X-Ray ueber Grund und Haus). Die Farben sind reine UI-Wahl, keine Norm.
 wasser:new THREE.LineBasicMaterial({color:0x2f7fd1,depthTest:false,transparent:true}),
 abwasser:new THREE.LineBasicMaterial({color:0x8a5a2f,depthTest:false,transparent:true}),
 strom:new THREE.LineBasicMaterial({color:0xd1a02f,depthTest:false,transparent:true})
};
// Phase 4 (Schritte 6-11): Studio, Türen, Glasboden, Zufahrt, Auto, Teich.
// Farben und Rauheit aus dem früheren claude.ai-Build (Phase 4) übernommen.
const tGravel=tex(512,512,(g,w,h)=>speckle(g,w,h,'#a39a8a',['#8c8475','#b8b0a2','#6f685d','#c9c2b5','#9a917f','#7d766a'],26000,3.2));
const tGrav3=tGravel.clone();tGrav3.repeat.set(1/3,1/3);tGrav3.needsUpdate=true;
const tScreen=tex(512,300,(g,w,h)=>{g.fillStyle='#0b1118';g.fillRect(0,0,w,h);g.strokeStyle='#33d1a0';g.lineWidth=2;g.beginPath();for(let x=0;x<w;x++){const y=h*.35+Math.sin(x*.09)*22*Math.sin(x*.013)+Math.sin(x*.41)*6;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
 for(let i=0;i<24;i++){const v=.25+Math.abs(Math.sin(i*.7))*.7;g.fillStyle=i<16?'#3aa0ff':'#f2c14e';g.fillRect(16+i*20,h-12-v*90,14,v*90)}},1,1);
const tStudio=tOak.clone();tStudio.repeat.set(5,5);tStudio.needsUpdate=true;
const pOff={polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3};
// Wasser (Teich, Wasserfall): kachelbare Wellen-Normalen aus Sinus-Überlagerung
// (ganzzahlige Frequenzen, darum nahtlos), zwei Lagen in Gegenrichtung bewegt;
// Fallwasser als Streifen mit Alpha, nach unten verschoben (anim.js).
function waveNormals(n,waves,S){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let dx=0,dy=0;for(const [fx,fy,a,ph] of waves){const cs=Math.cos(2*Math.PI*(fx*x+fy*y)/n+ph)*a;dx+=cs*fx;dy+=cs*fy}
  const nx=-dx*S,ny=-dy*S,l=Math.hypot(nx,ny,1),i=(y*n+x)*4;im.data[i]=(nx/l*.5+.5)*255;im.data[i+1]=(ny/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=aniso;return t}
const tWave=waveNormals(256,[[1,2,1,.3],[3,-1,.6,1.1],[2,5,.35,2],[6,3,.25,.7],[-5,7,.18,2.6],[9,-4,.12,.4],[11,13,.06,1.9]],.09);tWave.repeat.set(.3,.3);
const tWave2=tWave.clone();tWave2.repeat.set(.55,.55);tWave2.rotation=1.1;tWave2.needsUpdate=true;
const tFall=tex(128,256,(g,w,h)=>{const im=g.createImageData(w,h),P2=Math.PI*2;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,a=.42+.28*Math.sin(u*P2*7+Math.sin(v*P2*2)*1.5)+.2*Math.sin(u*P2*19+v*P2*3)+.16*Math.sin(v*P2*9+u*P2*4),i=(y*w+x)*4;
 im.data[i]=232;im.data[i+1]=243;im.data[i+2]=255;im.data[i+3]=Math.max(0,Math.min(1,a))*255}g.putImageData(im,0,0)},1,1.5);
// Lichtkegel am Boden (Weglichter): weicher Kreis, additiv
const tPool=tex(128,128,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,214,160,1)');r.addColorStop(.35,'rgba(255,200,140,.45)');r.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
anim.fns.push(t=>{tWave.offset.set(t*.011,t*.006);tWave2.offset.set(-t*.008,t*.013);tFall.offset.y=t*1.6});
Object.assign(mat,{
 door:new THREE.MeshPhysicalMaterial({color:0xc4cdcc,metalness:.9,roughness:.06}),
 glassFloor:new THREE.MeshPhysicalMaterial({color:0xdcebea,roughness:.05,transparent:true,opacity:.3,depthWrite:false}),
 gravel:new THREE.MeshStandardMaterial({map:tGravel,roughness:1,...pOff}),
 gravelPad:new THREE.MeshStandardMaterial({map:tGrav3,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
 stone:new THREE.MeshStandardMaterial({color:0x8d8b86,roughness:.85}),
 rock:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),
 water:new THREE.MeshPhysicalMaterial({color:0x0d2a2a,roughness:.06,metalness:.05,normalMap:tWave,normalScale:new THREE.Vector2(.12,.12),clearcoat:1,clearcoatRoughness:.02,clearcoatNormalMap:tWave2,clearcoatNormalScale:new THREE.Vector2(.08,.08),envMapIntensity:1.4,...pOff}),
 fall:new THREE.MeshStandardMaterial({map:tFall,transparent:true,depthWrite:false,roughness:.15,side:THREE.DoubleSide,emissive:0x9fd6ff,emissiveIntensity:.12}),
 foam:new THREE.MeshStandardMaterial({color:0xf4fbff,transparent:true,opacity:.7,roughness:.6,depthWrite:false,...pOff}),
 // Weglichter (Abend/Nacht, applyLight): Leuchtkopf und additiver Lichtkegel am Boden
 bollard:new THREE.MeshStandardMaterial({color:0x2a2c2e,emissive:0xffd2a0,emissiveIntensity:0,roughness:.4}),
 pool:new THREE.MeshBasicMaterial({map:tPool,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,...pOff}),
 person:new THREE.MeshStandardMaterial({color:0xd9d6d0,roughness:.75}),
 paint:new THREE.MeshPhysicalMaterial({color:0xe9ebec,metalness:.35,roughness:.3,clearcoat:1,clearcoatRoughness:.06}),
 carGlass:new THREE.MeshPhysicalMaterial({color:0x0e161c,metalness:.6,roughness:.05}),
 tyre:new THREE.MeshStandardMaterial({color:0x141414,roughness:.9}),
 ledWhite:new THREE.MeshBasicMaterial({color:new THREE.Color(0xffffff).multiplyScalar(1.6)}),
 ledRed:new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2a2a).multiplyScalar(4)}),
 ledGreen:new THREE.MeshBasicMaterial({color:new THREE.Color(0x2bd17e).multiplyScalar(4)}),
 studioFloor:new THREE.MeshStandardMaterial({map:tStudio,color:0x6a5242,roughness:.5}),
 rug:new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:1}),
 deskTop:new THREE.MeshStandardMaterial({color:0x1e1f22,roughness:.35,metalness:.2}),
 screen:new THREE.MeshBasicMaterial({map:tScreen}),
 rackBody:new THREE.MeshStandardMaterial({color:0x17181a,roughness:.4,metalness:.5}),
 speaker:new THREE.MeshStandardMaterial({color:0x22201e,roughness:.45}),
 cone:new THREE.MeshStandardMaterial({color:0x0c0c0c,roughness:.7}),
 diffuser:new THREE.MeshStandardMaterial({color:0xc49466,roughness:.7}),
 fabric:new THREE.MeshStandardMaterial({color:0x34373b,roughness:1}),
 fabric2:new THREE.MeshStandardMaterial({color:0x5a4636,roughness:1}),
 fabricLight:new THREE.MeshStandardMaterial({color:0xcfcac2,roughness:1}),
 // LED-Voute im Studio: folgt der LED-Farbe (applyLight), immer an.
 cove:new THREE.MeshBasicMaterial({color:0xffffff}),
 frost:new THREE.MeshStandardMaterial({color:0xf2f4f3,roughness:.9,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}),
 sofa:new THREE.MeshStandardMaterial({color:0x3b2f2a,roughness:.6})
});
mat.glassCyl=mat.glass.clone();mat.doorCyl=mat.door.clone();
mat.glass.envMap=cubeRT.texture;
for(const m of[mat.door,mat.win,mat.water,mat.paint,mat.carGlass])m.envMap=cubeRT.texture;
mat.glassCyl.envMap=cubeRT2.texture;mat.doorCyl.envMap=cubeRT2.texture;

// Glasmodus: Fassade, Zylinder, Türen und Bodenfenster folgen dem Spiegel-Schalter.
export function applyGlass(){
 const ev=state.eve||state.night;
 for(const g of[mat.glass,mat.glassCyl]){if(state.mirror){g.metalness=1;g.roughness=.03;g.color.set(0x9fb0b4);g.transparent=ev;g.opacity=ev?.6:1}else{g.metalness=0;g.roughness=.02;g.color.set(0xe3ecee);g.transparent=true;g.opacity=.22}g.needsUpdate=true}
 for(const d of[mat.door,mat.doorCyl]){if(state.mirror){d.metalness=.9;d.roughness=.06;d.color.set(0xc4cdcc);d.transparent=ev;d.opacity=ev?.65:1}else{d.metalness=0;d.roughness=.03;d.color.set(0xeef3f3);d.transparent=true;d.opacity=.32}d.needsUpdate=true}
 const w=mat.win;if(state.mirror){w.metalness=1;w.roughness=.04;w.color.set(0xa8b6b8);w.transparent=ev;w.opacity=ev?.55:1}else{w.metalness=0;w.roughness=.02;w.color.set(0xdfeeee);w.transparent=true;w.opacity=.16}w.needsUpdate=true;
}