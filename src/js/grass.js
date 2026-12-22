// Rasen aus instanzierten Grasbüscheln mit Wind im Vertex-Shader (Vorgehen wie im
// three.js-Forum üblich: InstancedMesh, MeshStandardMaterial per onBeforeCompile,
// Wind aus Sinus-Überlagerung je Instanzposition). Normalen zeigen nach oben, damit
// das Gras weich und ohne Flackern schattiert (leicht zur Biegerichtung gekippt);
// beide Seiten nutzen dieselbe Normale.
// Eigene Render-Ebene GRASS_LAYER: Spiegelkameras, Schattenkamera und Raycaster
// sehen das Gras nicht (Leistung). Dichten und Halmmasse sind Annahmen.
import * as THREE from 'three';
import {scene,camera,MOB} from './scene.js';
import {mulberry} from './state.js';
import {lawn,nearestRoad,fbm,TERRAIN} from './terrain.js';
import {anim} from './anim.js';

export const GRASS_LAYER=1;
camera.layers.enable(GRASS_LAYER);

// Büschel aus 8 Halmen (je 3 Segmente + Spitze, 5 Dreiecke), Höhe 0.08-0.18 m (Rasen), Breite 1.2-2 cm
function clumpGeo(){
 const R=mulberry(5),pos=[],col=[],nor=[],idx=[],base=[.035,.06,.015],tip=[.20,.30,.07];
 for(let b=0;b<8;b++){
  const a=R()*Math.PI*2,rd=Math.sqrt(R())*.07,ox=Math.cos(a)*rd,oz=Math.sin(a)*rd;
  const h=.08+R()*.1,w=.012+R()*.008,yaw=R()*Math.PI*2,cu=.12+R()*.22,tx=Math.cos(yaw),tz=Math.sin(yaw),bx=-tz,bz=tx,v0=pos.length/3;
  for(let s=0;s<=3;s++){const t=s/3,y=h*t,off=cu*h*t*t,ww=s<3?w*(1-t*.7)/2:0,cx=ox+bx*off,cz=oz+bz*off;
   for(const k of s<3?[-1,1]:[0]){pos.push(cx+tx*ww*k,y,cz+tz*ww*k);{const l=Math.hypot(bx*.55,.85);nor.push(bx*.55/l,.85/l,bz*.55/l)}for(let c=0;c<3;c++)col.push(base[c]+(tip[c]-base[c])*t)}}
  for(let s=0;s<2;s++){const i=v0+s*2;idx.push(i,i+1,i+2,i+1,i+3,i+2)}
  idx.push(v0+4,v0+5,v0+6);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g;
}
const geo=clumpGeo();
const grassMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide});
grassMat.onBeforeCompile=sh=>{
 sh.uniforms.uTime=anim.time;
 sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float gh=clamp(position.y/.18,0.,1.);
 vec2 ip=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);
 float gw=sin(uTime*1.3+ip.x*.21+ip.y*.17)*.6+sin(uTime*2.3+ip.x*.7-ip.y*.5)*.25+sin(uTime*.37+ip.x*.05)*.45;
 vec3 gd=vec3(gw*.035,0.,gw*.02)*gh*gh;
 transformed+=transpose(mat3(instanceMatrix))*gd/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);`);
 // Rückseiten behalten die Aufwärts-Normale (sonst wären sie schwarz)
 sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;'));
};
grassMat.customProgramCacheKey=()=>'grass1';

// Punkt in Polygon (Ring [[x,z],...])
function inPoly(x,z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}

let mesh=null;
// hole: Terrassen-Polygon (Welt) oder null; nogo: [{rect}|{c,r}] ohne Gras; flats: für lawn()
export function buildGrass(hole,nogo,flats){
 if(mesh){scene.remove(mesh);mesh.dispose();mesh=null}
 const R=mulberry(91),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),p=new THREE.Vector3(),s=new THREE.Vector3(),m4=new THREE.Matrix4(),col=new THREE.Color();
 const blocked=(x,z)=>{for(const f of nogo){if(f.rect){const [x0,z0,x1,z1]=f.rect;if(x>=x0&&x<=x1&&z>=z0&&z<=z1)return true}else if(Math.hypot(x-f.c[0],z-f.c[1])<f.r)return true}
  return(hole&&inPoly(x,z,hole))||nearestRoad(x,z).d<1.95};
 // Dichte nach Abstand vom Haus (Büschel/m², Annahme), mobil 40 %
 const rings=[[0,12,36],[12,22,18],[22,TERRAIN.flatR+1,8]],k=MOB?.4:1,pts=[];
 for(const [r0,r1,d] of rings){const n=Math.round(Math.PI*(r1*r1-r0*r0)*d*k);
  for(let i=0;i<n;i++){const r=Math.sqrt(r0*r0+R()*(r1*r1-r0*r0)),a=R()*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;
   // Rand: ausdünnen zum Wald hin
   if(r>28&&R()<(r-28)/7)continue;if(blocked(x,z))continue;pts.push(x,z)}}
 const n=pts.length/2;mesh=new THREE.InstancedMesh(geo,grassMat,n);
 for(let i=0;i<n;i++){const x=pts[i*2],z=pts[i*2+1],sc=.7+R()*.6;p.set(x,lawn(x,z,flats)-.01,z);q.setFromAxisAngle(up,R()*Math.PI*2);s.setScalar(sc);m4.compose(p,q,s);mesh.setMatrixAt(i,m4);
  // Farbe in Flecken (Rauschen): satteres Grün, trockenere gelbliche Stellen
  const f=fbm(x*.13+9,z*.13-4,2),g=fbm(x*.6,z*.6,1);col.setHSL(.23+f*.12+R()*.02,.42+g*.25,.55+f*.35+R()*.1);mesh.setColorAt(i,col)}
 mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 mesh.receiveShadow=true;mesh.castShadow=false;mesh.layers.set(GRASS_LAYER);
 scene.add(mesh);return n;
}
export function grassVisible(v){if(mesh)mesh.visible=v}
