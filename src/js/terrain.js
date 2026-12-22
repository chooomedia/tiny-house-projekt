// Gelände als Formel (reines Modul, ohne three): Hügel aus fraktalem Rauschen
// (fBm über 2D-Gradientenrauschen), flache Lichtung um das Haus, eingeebneter
// Korridor entlang der Zufahrt. Alle Koordinaten in Welt-Metern (Haus-lokal + ORIGIN).
// Formen und Höhen sind gestalterische Annahmen, kein reales Gelände.
import {mulberry,PATH,ORIGIN} from './consts.js';

export const TERRAIN={flatR:34,rampR:95,amp:16,scale:1/70,octaves:4,road:{flat:3.6,blend:9}};

// Gradientenrauschen (Perlin-Prinzip) mit fester Permutation, deterministisch
const perm=(()=>{const R=mulberry(2027),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(R()*(i+1));[p[i],p[j]]=[p[j],p[i]]}return Uint8Array.from([...p,...p])})();
const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+(b-a)*t;
const grad=(h,x,y)=>{const a=h&7,u=a<4?x:y,v=a<4?y:x;return((a&1)?-u:u)+((a&2)?-2*v:2*v)};
export function noise2(x,y){
 const X=Math.floor(x)&255,Y=Math.floor(y)&255,xf=x-Math.floor(x),yf=y-Math.floor(y),u=fade(xf),v=fade(yf);
 const aa=perm[perm[X]+Y],ab=perm[perm[X]+Y+1],ba=perm[perm[X+1]+Y],bb=perm[perm[X+1]+Y+1];
 return lerp(lerp(grad(aa,xf,yf),grad(ba,xf-1,yf),u),lerp(grad(ab,xf,yf-1),grad(bb,xf-1,yf-1),u),v)*.35;
}
export function fbm(x,y,oct=TERRAIN.octaves){let s=0,a=1,f=1,n=0;for(let i=0;i<oct;i++){s+=a*noise2(x*f,y*f);n+=a;a*=.5;f*=2.03}return s/n}
const smooth=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};

// Natürliche Höhe ohne Weg: 0 in der Lichtung, ansteigende Amplitude bis rampR.
// Der Sockel (+.35) hebt das Mittel leicht an, damit Senken nicht unter die Lichtung fallen.
export function natural(x,z){
 const d=Math.hypot(x,z),k=smooth(TERRAIN.flatR,TERRAIN.rampR,d);if(!k)return 0;
 return k*TERRAIN.amp*(fbm(x*TERRAIN.scale+11.3,z*TERRAIN.scale-4.7)+.35);
}
// Mittellinie der Zufahrt als dichte Polylinie (lineare Näherung der CatmullRom-Kurve)
const ROAD=(()=>{const W=PATH.map(([x,z])=>[x+ORIGIN.x,z+ORIGIN.z]),o=[];for(let i=0;i<W.length-1;i++){const [a,b]=[W[i],W[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5);for(let k=0;k<n;k++){const t=k/n;o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}o.push(W.at(-1));return o})();
// Längsprofil glätten (gleitender Mittelwert über ±9 Punkte, ca. ±13 m), damit die Fahrbahn nicht springt
const ROAD_H=(()=>{const h=ROAD.map(([x,z])=>natural(x,z));return h.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-9);j<=Math.min(h.length-1,i+9);j++){s+=h[j];n++}return s/n})})();
export function nearestRoad(x,z){let bi=0,bd=Infinity;for(let i=0;i<ROAD.length;i++){const d=(ROAD[i][0]-x)**2+(ROAD[i][1]-z)**2;if(d<bd){bd=d;bi=i}}return{d:Math.sqrt(bd),h:ROAD_H[bi]}}

// Rasen in der Lichtung: leicht hügelig (Wellen ~16 m) und uneben (~4 m), zusammen
// rund ±0.3 m (gestalterische Annahme). Am Lichtungsrand auf 0 ausgeblendet, damit
// der Übergang zu height() stetig bleibt; Haus, Terrasse, Kies, Weg und Teich bleiben
// eben (flats, Übergang über blend Meter).
export const LAWN={amp:.5,scale:1/16,amp2:.22,scale2:1/4,fadeR0:27,fadeR1:TERRAIN.flatR,blend:2.2,road:2.4};
// flats: [{c:[x,z],r}] Kreis oder [{rect:[x0,z0,x1,z1]}] Rechteck, Welt-Meter.
// Liefert 0 (eben) bis 1 (volle Rasenwelle).
export function flatWeight(x,z,flats=[]){
 let w=smooth(0,LAWN.blend,nearestRoad(x,z).d-LAWN.road);
 for(const f of flats){let d;
  if(f.rect){const [x0,z0,x1,z1]=f.rect;d=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1))}
  else d=Math.hypot(x-f.c[0],z-f.c[1])-f.r;
  if(d<LAWN.blend)w=Math.min(w,smooth(0,LAWN.blend,d))}
 return w;
}
export function lawn(x,z,flats=[]){
 const r=Math.hypot(x,z);if(r>=LAWN.fadeR1)return 0;
 const k=1-smooth(LAWN.fadeR0,LAWN.fadeR1,r);if(!k)return 0;
 const w=flatWeight(x,z,flats);if(!w)return 0;
 return k*w*(LAWN.amp*fbm(x*LAWN.scale+3.1,z*LAWN.scale-7.9,3)+LAWN.amp2*fbm(x*LAWN.scale2-5.3,z*LAWN.scale2+1.7,2));
}

// Geländehöhe: natürliche Höhe, im Wegkorridor auf das geglättete Wegprofil gezogen
export function height(x,z){
 const n=natural(x,z);if(Math.hypot(x,z)<TERRAIN.flatR)return n;
 const r=nearestRoad(x,z),k=1-smooth(TERRAIN.road.flat,TERRAIN.road.blend,r.d);
 return lerp(n,r.h,k);
}
