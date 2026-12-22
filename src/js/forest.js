// Landschaft: Boden, Lichtung und der instanzierte Wald. Eigener Zufallsstrom
// (Seed 42), bewusst nicht der Textur-Stream (Seed 7) aus materials.js.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry,PATH,ORIGIN} from './state.js';
import {scene,QUAL,MOB} from './scene.js';
import {height,lawn,TERRAIN} from './terrain.js';
import {tGround,tGrass} from './materials.js';
import {buildGrass,grassVisible} from './grass.js';

// Boden: Hügelring (terrain.js) und in der Lichtung ein Rasen-Netz (Polarnetz mit
// leichter Welle aus lawn()). UVs wie die Hügel (x/UVS+.5), dadurch nahtlos am Rand.
// Das Terrassenloch schneidet eine Alpha-Maske in Weltkoordinaten statt der
// Geometrie (alphaTest), damit das Netz gleichmässig bleibt und der Rand sauber ist.
const GR=TERRAIN.flatR,UVS=840;
const mask=document.createElement('canvas');mask.width=mask.height=MOB?512:1024;
const maskTex=new THREE.CanvasTexture(mask);maskTex.colorSpace=THREE.NoColorSpace;
{const k=UVS/(2*GR),u0=.5-GR/UVS;maskTex.repeat.set(k,k);maskTex.offset.set(-u0*k,-u0*k)}
const groundMat=new THREE.MeshStandardMaterial({map:tGround,roughness:1,alphaMap:maskTex,alphaTest:.5});
function lawnGeo(flats){
 const NR=MOB?60:96,NT=MOB?192:320,pos=[0,lawn(0,0,flats),0],uv=[.5,.5],col=[1,1,1,1],idx=[];
 for(let i=1;i<=NR;i++){const r=GR*i/NR,al=1-Math.min(1,Math.max(0,(r-27)/8));
  for(let j=0;j<NT;j++){const a=j/NT*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;pos.push(x,lawn(x,z,flats),z);uv.push(x/UVS+.5,-z/UVS+.5);col.push(1,1,1,al*al*(3-2*al))}}
 for(let j=0;j<NT;j++)idx.push(0,1+(j+1)%NT,1+j);
 for(let i=1;i<NR;i++)for(let j=0;j<NT;j++){const a=1+(i-1)*NT+j,b=1+(i-1)*NT+(j+1)%NT,c=a+NT,d=b+NT;idx.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setIndex(idx);g.computeVertexNormals();return g;
}
export const ground=new THREE.Mesh(lawnGeo([]),groundMat);
ground.receiveShadow=true;scene.add(ground);
function hillsGeo(r0,r1,nr,nt){
 const pos=[],uv=[],idx=[];
 for(let i=0;i<=nr;i++){const r=r0+(r1-r0)*(i/nr)**1.7;for(let j=0;j<=nt;j++){const a=j/nt*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;pos.push(x,height(x,z),z);uv.push(x/UVS+.5,-z/UVS+.5)}}
 for(let i=0;i<nr;i++)for(let j=0;j<nt;j++){const a=i*(nt+1)+j,b=a+nt+1;idx.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export const hills=new THREE.Mesh(hillsGeo(GR,420,MOB?70:110,MOB?192:320),groundMat);
hills.receiveShadow=true;scene.add(hills);
// Grüne Rasenschicht über dem Waldboden: gleiche Geometrie, Deckkraft über die
// Vertex-Alpha zum Waldrand ausgeblendet, Terrassenloch über dieselbe Maske.
tGrass.repeat.set(UVS/3,UVS/3);
export const clearing=new THREE.Mesh(ground.geometry,new THREE.MeshStandardMaterial({map:tGrass,vertexColors:true,alphaMap:maskTex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
clearing.receiveShadow=true;scene.add(clearing);
export const groundMats=[groundMat];
// Rasen, Loch und Gras nur neu bauen, wenn sich Loch oder ebene Flächen ändern.
// hole: Terrassen-Polygon in Welt-Metern; flats: eben zu haltende Flächen (lawn);
// nogo: Flächen ohne Gras (Haus, Kies, Teich). Rückgabe: Anzahl Grasbüschel.
let lastKey='',grassN=0;
export function setLawn(hole,flats=[],nogo=[]){
 const key=JSON.stringify([hole,flats,nogo]);if(key===lastKey)return grassN;lastKey=key;
 const g=mask.getContext('2d'),N=mask.width,px=v=>(v+GR)/(2*GR)*N;
 g.fillStyle='#fff';g.fillRect(0,0,N,N);
 if(hole){g.fillStyle='#000';g.beginPath();hole.forEach(([x,z],i)=>i?g.lineTo(px(x),px(z)):g.moveTo(px(x),px(z)));g.closePath();g.fill()}
 maskTex.needsUpdate=true;
 const old=ground.geometry;ground.geometry=clearing.geometry=lawnGeo(flats);old.dispose();
 grassN=buildGrass(hole,nogo,flats);return grassN;
}
export {grassVisible};

// Wald (instanziert). Jeder Platz wird gemerkt (Matrix, Streuung k, Abstand r).
// Sofort sichtbar sind Low-Poly-Formen; upgradeTrees() ersetzt sie durch
// EZ-Tree-Bäume (MIT) in zwei Detailstufen: voll bis EZ_R (wirft Schatten),
// reduziert dahinter und für Büsche (weniger Segmente und Blätter, einfache
// Billboards, ohne Schatten). Budget: rund 2 Mio. Dreiecke Wald am Desktop.
const EZ_R=MOB?40:55,slots={spruce:[],decid:[],bush:[]},fallback=[];
{
 const R=mulberry(42),up=new THREE.Vector3(0,1,0),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),col=new THREE.Color();
 const spruce=mergeGeometries([0,1,2,3,4,5,6].map(i=>new THREE.ConeGeometry(2.8-i*.36,3.6,16,1,true).translate(0,3+i*1.85,0)));
 const trunkS=new THREE.CylinderGeometry(.14,.3,4,7).translate(0,2,0);
 const crown=new THREE.IcosahedronGeometry(2.8,2).scale(1,1.2,1).translate(0,7,0);
 const trunkD=new THREE.CylinderGeometry(.12,.22,5.5,7).translate(0,2.75,0);
 const bush=new THREE.IcosahedronGeometry(.8,1).scale(1,.6,1).translate(0,.35,0);
 const leaf=new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide});
 const bark=new THREE.MeshStandardMaterial({color:0x3b2c22,roughness:1});
 // A16: nur nahe Instanzen (r < NEAR_R) des Fallbacks werfen Schatten.
 const NEAR_R=30;
 // Schneise für die Zufahrt (Phase 4, Schritt 10): kein Stamm näher als 1.7 m + pad
 // an der Mittellinie des Kieswegs (PATH, lokale Haus-Koordinaten + ORIGIN).
 const road=new THREE.CatmullRomCurve3(PATH.map(([x,z])=>new THREE.Vector3(x+ORIGIN.x,0,z+ORIGIN.z))).getSpacedPoints(400);
 const onRoad=(x,z,pad)=>road.some(q=>Math.hypot(q.x-x,q.z-z)<1.7+pad);
 const plant=(kind,n,geoms,rMin,rMax,k0,k1,hsl,pad)=>{
  const mk=sh=>geoms.map(([g,m])=>{const im=new THREE.InstancedMesh(g,m,n);im.castShadow=sh;im.receiveShadow=true;scene.add(im);fallback.push(im);return im});
  const near=mk(true),far=mk(false);let iN=0,iF=0;
  for(let i=0;i<n;i++){let a,r,t=0;do{a=R()*Math.PI*2;r=rMin+R()**.8*(rMax-rMin)}while(onRoad(Math.cos(a)*r,Math.sin(a)*r,pad)&&++t<30);
   const k=k0+R()*(k1-k0);p.set(Math.cos(a)*r,0,Math.sin(a)*r);p.y=height(p.x,p.z)-.15;s.set(k,k*(.9+R()*.3),k);q.setFromAxisAngle(up,R()*6.28);m4.compose(p,q,s);
   col.setHSL(hsl[0]+R()*hsl[1],hsl[2],hsl[3]+R()*hsl[4]);slots[kind].push({m:m4.clone(),k,r});
   if(r<NEAR_R){near.forEach(m=>m.setMatrixAt(iN,m4));near[0].setColorAt(iN,col);iN++}else{far.forEach(m=>m.setMatrixAt(iF,m4));far[0].setColorAt(iF,col);iF++}}
  near.forEach(m=>{m.count=iN;m.instanceMatrix.needsUpdate=true});far.forEach(m=>{m.count=iF;m.instanceMatrix.needsUpdate=true})};
 // Baumzahl folgt der Qualitätsstufe (A16): mobil weniger Instanzen.
 plant('spruce',Math.round(620*QUAL.trees),[[spruce,leaf],[trunkS,bark]],32,140,.8,1.5,[.3,.05,.38,.07,.06],5);
 plant('decid',Math.round(120*QUAL.trees),[[crown,leaf],[trunkD,bark]],34,120,.8,1.3,[.22,.06,.38,.13,.07],4.5);
 plant('bush',Math.round(260*QUAL.trees),[[bush,leaf]],26,50,.6,1.6,[.24,.06,.36,.1,.07],3);
}

// EZ-Tree (github.com/dgreenheck/ez-tree, MIT; Rinden CC0 von Poly Haven und
// texturecan, Blätter MIT). Varianten: [Preset, Seed, Zielhöhe m]. Zielhöhen
// sind Annahmen: Fichte 17-22 m, Laubbaum 12-15 m, Busch 1.2-1.6 m (mal Streuung k).
const EZ_VARIANTS={
 spruce:[['Pine Large',44166,20],['Pine Medium',7,17],['Pine Large',913,22]],
 decid:[['Oak Medium',3,13],['Aspen Medium',11,15],['Ash Medium',5,12]],
 bush:[['Bush 1',21,1.4],['Bush 2',22,1.2],['Bush 2',23,1.6]]
};
function toStandard(m,leaf){
 const s=new THREE.MeshStandardMaterial({map:m.map,normalMap:m.normalMap||null,aoMap:m.aoMap||null,color:m.color,roughness:leaf?.8:1,alphaTest:m.alphaTest||0,side:leaf?THREE.DoubleSide:THREE.FrontSide});
 if(m.normalScale&&s.normalMap)s.normalScale.copy(m.normalScale);return s;
}
// Reduzierte Detailstufe für die Ferne
function lowDetail(o,keepLeaves){
 for(const k in o.branch.sections)o.branch.sections[k]=Math.max(3,Math.round(o.branch.sections[k]*.4));
 for(const k in o.branch.segments)o.branch.segments[k]=Math.max(3,Math.ceil(o.branch.segments[k]*.5));
 if(keepLeaves){o.leaves.size*=1.15;return}
 o.leaves.count=Math.max(1,Math.ceil(o.leaves.count*.4));o.leaves.size*=1.55;o.leaves.billboard='single';
}
export async function upgradeTrees(){
 const {Tree}=await import('@dgreenheck/ez-tree');
 const R=mulberry(77),q=new THREE.Quaternion(),pp=new THREE.Vector3(),ss=new THREE.Vector3(),sc=new THREE.Matrix4(),col=new THREE.Color(),mats={};
 const made=[];
 for(const kind of['spruce','decid','bush']){
  for(const lod of[0,1]){
   // Büsche immer in der reduzierten Stufe und ohne Schattenwurf (Budget A16)
   const list=slots[kind].filter(o=>kind==='bush'?lod===1:(lod?o.r>=EZ_R:o.r<EZ_R));if(!list.length)continue;
   const vars=EZ_VARIANTS[kind].map(([preset,seed,target])=>{const t=new Tree();t.loadPreset(preset);t.options.seed=seed;if(lod)lowDetail(t.options,kind==='bush');t.generate();
    const box=new THREE.Box3().setFromObject(t),key=preset+seed;mats[key]??={b:toStandard(t.branchesMesh.material,false),l:toStandard(t.leavesMesh.material,true)};
    return{f:target/(box.max.y-box.min.y),geoB:t.branchesMesh.geometry,geoL:t.leavesMesh.geometry,mat:mats[key],list:[]}});
   list.forEach((o,i)=>vars[i%vars.length].list.push(o));
   for(const v of vars){if(!v.list.length)continue;
    const mB=new THREE.InstancedMesh(v.geoB,v.mat.b,v.list.length),mL=new THREE.InstancedMesh(v.geoL,v.mat.l,v.list.length);
    v.list.forEach((o,i)=>{o.m.decompose(pp,q,ss);ss.multiplyScalar(v.f/o.k*(.85+o.k*.15));sc.compose(pp,q,ss);mB.setMatrixAt(i,sc);mL.setMatrixAt(i,sc);col.setHSL(.27,.15,.78+R()*.22);mL.setColorAt(i,col)});
    for(const m of[mB,mL]){m.castShadow=!lod;m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;made.push(m)}
   }
  }
 }
 // Erst tauschen, wenn alles erzeugt ist (kein halber Wald bei Fehlern)
 fallback.forEach(m=>{scene.remove(m);m.dispose()});made.forEach(m=>scene.add(m));
}
