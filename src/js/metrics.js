// Zentrale Mengen aus Parametern und Layout (Datenmodell Phase 3): Einzige
// Quelle für die Zahlen, die UI und die Kosten-Sidebar zeigen. house.js baut
// die Geometrie aus denselben Parametern (P/state); keine zweite Quelle.
// Die Flaechen sind NAEHERUNGEN mit Annahme-Kommentar - sie zeigen dem Nutzer,
// was aus seiner Konfiguration folgt, und sind in der Sidebar als Annahme
// gekennzeichnet; verbindlich sind immer die Masse der Offerte.
import {M,SLAB} from './state.js';
const {L,W}=M;
// Keller-Tiefe (licht) als Annahme (F2, docs/research/keller.md): house.js
// importiert diese Konstante, damit Geometrie und Mengen dieselbe Quelle haben.
// Keller (Phase 4, Schritt 4): Boden und Decke als feste Y-Level (Annahme,
 // docs/PHASE-4.md Abschnitt 1); lichte Tiefe KEL_T ist ihre Differenz.
export const KEL_YF=-2.85,KEL_YC=-.30;
export const KEL_T=KEL_YC-KEL_YF;
// Runder Keller, Terrasse und Bodenfenster (Phase 4, Schritte 4/5): eine Quelle
// für house.js (Geometrie) und die Mengen. Zentrum fest nach Nutzer-Skizze.
export const KEL={x:1.6,z:3.55};
const BOD=[{x:5.0,z:7.9,r:.55},{x:6.7,z:5.8,r:.45},{x:7.5,z:3.1,r:.32}];
const inL=(x,z,m)=>(x>-m&&x<L+m&&z>-m&&z<W+m)||(x>-m&&x<W+m&&z>3-m&&z<10+m);
export function terrace(P){
 const rk=P.kel/2,kx=KEL.x,kz=KEL.z,a1=-Math.asin(Math.min(1,kz/rk)),a2=Math.acos(Math.max(-1,-kx/rk)),seg=[];
 for(let i=0;i<=96;i++){const a=a1+(a2-a1)*i/96;seg.push([kx+Math.cos(a)*rk,kz+Math.sin(a)*rk])}
 seg.push([0,0]);
 const wins=BOD.filter(w=>Math.hypot(w.x-kx,w.z-kz)+w.r<=rk-.2&&!inL(w.x,w.z,w.r+.15));
 return{kx,kz,rk,seg,wins};
}
// Terrassenfläche ohne Hausfussabdruck (Raster 5 cm, Näherung)
function terraceArea(t){let n=0;for(let x=t.kx-t.rk+.025;x<t.kx+t.rk;x+=.05)for(let z=t.kz-t.rk+.025;z<t.kz+t.rk;z+=.05)if(x>=0&&z>=0&&Math.hypot(x-t.kx,z-t.kz)<t.rk&&!inL(x,z,0))n++;return n*.0025}

// Mengen für Seitenleiste, Kosten und Planung (Phase 4, Schritt 12). Näherungen
// aus Parametern, als Annahme gekennzeichnet; verbindlich sind die Offerten.
// Ab hier: m = Anzahl Module, net = Wohnfläche netto (14 cm Wand, minus zwei
// Treppenöffnungen), deck = Lärche-Dielen, win = Bodenfenster, gfl = Glasboden.
export function quantities(P,state){
 const lay=state.layout,top=lay==='bridge',n=lay==='one'?1:lay==='l'?2:3,H=P.rh+SLAB,F=.14,BAY=L/4,R=P.stair/2;
 const hole=Math.PI*(R+.06)**2,net=n*(L-2*F)*(W-2*F)-(top?2*hole:0);
 const t=top?terrace(P):null,win=t?t.wins.reduce((a,w)=>a+Math.PI*w.r*w.r,0):0;
 const ra=R+.07,cyl=top?Math.PI*(ra+.08)**2:0;
 const deck=lay==='l'?28:top?terraceArea(t)+12+(L*W-hole):0;
 const kelA=top?Math.PI*(P.kel/2)**2:0;
 const z0=3-BAY*P.kr,gf=top?Math.max(0,-z0):0;
 return{n,H,net,kelA,inner:net+kelA,outer:Math.max(0,deck-win-cyl),deck,win,cyl,
  gfl:gf>0?(gf-.12)*(W-.24):0,slide:lay==='one'?0:2,entry:lay!=='one',
  wall:lay==='one'?0:(L-2*F)*(H-.55)-1.1*(H-.55),rail:top?(4+3+3)+(3+7)*2:0,
  kv:top?kelA*KEL_T:0,stair:top,sail:top&&P.sail,
  height:top?2*H+P.auf+.05:H+.05,footprint:n===1?L*W:2*L*W+(top?W*gf:0)};
}
export function metrics(P,state){
 const lay=state.layout;
 const mods=lay==='one'?1:lay==='l'?2:3;
 const H=P.rh+SLAB,gh=H-.55,F=.14,BAY=L/4,R=P.stair/2,top=lay==='bridge';
 const area=mods*L*W;
 // Glas (Naeherung): Fassade je Glas-Modul 2 Laengsseiten (L-2F) x gh plus
 // Endflaechen (glassEnds) 2 x (W-2F) x gh; dazu Aufbau-Zylinder und
 // Treppenauge-Ring. Mullions und Schnitte nicht abgezogen (Annahme).
 let glass=0;
 if(lay!=='one'){
  const n=top?3:2;
  glass+=2*(L-2*F)*gh*n+2*(W-2*F)*gh*n;
  if(top)glass+=2*Math.PI*(R+.07)*P.auf+2*Math.PI*(R+.08)*P.rail;
 }
 // Begehbare Dielen (Naeherung): Terrasse 4 x 7, Balkon 4 x 3 und
 // Dachterrasse 3 x 7 minus Treppenloch. Die Lärchen-Fassade zaehlt nicht
 // mit (sie ist Wand, kein Belag).
 let deck=0;
 if(lay!=='one'){
  deck+=4*7+4*3;
  if(top)deck+=L*W-Math.PI*(R+.06)**2;
 }
 // Gelaenderlaenge (Naeherung): Balkon- und Dachterrasse-Perimeter plus
 // Treppenauge-Ring (house.js: railing je Kante, Aufbau-Ring).
 let rail=0;
 if(lay!=='one'){
  rail+=(4+3)*2;
  if(top)rail+=(3+7)*2+2*Math.PI*(R+.02);
 }
 // Kellervolumen (exakt aus Parametern): runder Schacht, lichte Tiefe KEL_T.
 const cellarVol=top?Math.PI*(P.kel/2)**2*KEL_T:0;
 return {
  mods,
  area,
  module:`Modul ${L.toFixed(2)} × ${W.toFixed(2)} × ${H.toFixed(2)} m`,
  glass,deck,rail,cellarVol,
 };
}