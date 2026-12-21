// Landschaft: Boden, Lichtung und der instanzierte Wald. Eigener Zufallsstrom
// (Seed 42), bewusst nicht der Textur-Stream (Seed 7) aus materials.js.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry,PATH,ORIGIN} from './state.js';
import {scene,QUAL} from './scene.js';
import {tGround,tGrass,tFade} from './materials.js';

// Boden und Lichtung (mit Aussparung über dem Keller, Phase 4 Schritt 4).
// discGeo erzeugt eine Scheibe mit optionalem Polygon-Loch; die UVs werden
// über die Position normalisiert, damit die Textur am Lochrand nicht springt.
function discGeo(R,h,seg){const s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2,false);if(h)s.holes.push(new THREE.Path(h.map(([x,z])=>new THREE.Vector2(x,-z))));
 const g=new THREE.ShapeGeometry(s,seg),uv=g.attributes.uv,ps=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,ps.getX(i)/(2*R)+.5,ps.getY(i)/(2*R)+.5);g.rotateX(-Math.PI/2);return g}
export const ground=new THREE.Mesh(discGeo(420,null,72),new THREE.MeshStandardMaterial({map:tGround,roughness:1}));
ground.receiveShadow=true;scene.add(ground);
export const clearing=new THREE.Mesh(discGeo(36,null,72),new THREE.MeshStandardMaterial({map:tGrass,alphaMap:tFade,transparent:true,depthWrite:false,roughness:1}));
clearing.position.y=.02;clearing.receiveShadow=true;scene.add(clearing);
// Loch nur neu bauen, wenn sich das Polygon ändert (schlanker Cache).
let lastHole='';
export function setGroundHole(h){const k=h?h.length+':'+h[0].join()+h[h.length>>1].join():'';if(k===lastHole)return;lastHole=k;ground.geometry.dispose();ground.geometry=discGeo(420,h,96);clearing.geometry.dispose();clearing.geometry=discGeo(36,h,96)}

// Wald (instanziert)
{
 const R=mulberry(42),up=new THREE.Vector3(0,1,0),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),col=new THREE.Color();
 const spruce=mergeGeometries([0,1,2,3,4,5,6].map(i=>new THREE.ConeGeometry(2.8-i*.36,3.6,16,1,true).translate(0,3+i*1.85,0)));
 const trunkS=new THREE.CylinderGeometry(.14,.3,4,7).translate(0,2,0);
 const crown=new THREE.IcosahedronGeometry(2.8,2).scale(1,1.2,1).translate(0,7,0);
 const trunkD=new THREE.CylinderGeometry(.12,.22,5.5,7).translate(0,2.75,0);
 const bush=new THREE.IcosahedronGeometry(.8,1).scale(1,.6,1).translate(0,.35,0);
 const leaf=new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide});
 const bark=new THREE.MeshStandardMaterial({color:0x3b2c22,roughness:1});
 // A16: nur nahe Instanzen (r < NEAR_R) werfen Schatten. Ferne werfen auf
 // der Lichtung keinen sichtbaren Schatten, kosteten aber bei jedem
 // Schatten-Update die gesamte Instance-Zeichnung (die Bounding-Sphere eines
 // InstancedMesh spannt alle Instanzen, darum frustet keins einzeln raus).
 // Nah und fern sind getrennte Meshes: die ferne Gruppe hat castShadow=false
 // und wird in der Schattenkarte gar nicht erst gerendert.
 const NEAR_R=30;
 // Schneise für die Zufahrt (Phase 4, Schritt 10): kein Stamm näher als 1.7 m + pad
 // an der Mittellinie des Kieswegs (PATH, lokale Haus-Koordinaten + ORIGIN).
 const road=new THREE.CatmullRomCurve3(PATH.map(([x,z])=>new THREE.Vector3(x+ORIGIN.x,0,z+ORIGIN.z))).getSpacedPoints(400);
 const onRoad=(x,z,pad)=>road.some(q=>Math.hypot(q.x-x,q.z-z)<1.7+pad);
 const plant=(n,geoms,rMin,rMax,k0,k1,hsl,pad)=>{
  const mk=sh=>geoms.map(([g,m])=>{const im=new THREE.InstancedMesh(g,m,n);im.castShadow=sh;im.receiveShadow=true;scene.add(im);return im});
  const near=mk(true),far=mk(false);
  let iN=0,iF=0;
  for(let i=0;i<n;i++){let a,r,t=0;do{a=R()*Math.PI*2;r=rMin+R()**.8*(rMax-rMin)}while(onRoad(Math.cos(a)*r,Math.sin(a)*r,pad)&&++t<30);const k=k0+R()*(k1-k0);p.set(Math.cos(a)*r,0,Math.sin(a)*r);s.set(k,k*(.9+R()*.3),k);q.setFromAxisAngle(up,R()*6.28);m4.compose(p,q,s);col.setHSL(hsl[0]+R()*hsl[1],hsl[2],hsl[3]+R()*hsl[4]);if(r<NEAR_R){near.forEach(m=>m.setMatrixAt(iN,m4));near[0].setColorAt(iN,col);iN++}else{far.forEach(m=>m.setMatrixAt(iF,m4));far[0].setColorAt(iF,col);iF++}}
  near.forEach(m=>{m.count=iN;m.instanceMatrix.needsUpdate=true});far.forEach(m=>{m.count=iF;m.instanceMatrix.needsUpdate=true})};
 // Baumzahl folgt der Qualitätsstufe (A16): mobil weniger Instanzen.
 plant(Math.round(620*QUAL.trees),[[spruce,leaf],[trunkS,bark]],32,140,.8,1.5,[.3,.05,.38,.07,.06],5);
 plant(Math.round(120*QUAL.trees),[[crown,leaf],[trunkD,bark]],34,120,.8,1.3,[.22,.06,.38,.13,.07],4.5);
 plant(Math.round(260*QUAL.trees),[[bush,leaf]],26,50,.6,1.6,[.24,.06,.36,.1,.07],3);
}


