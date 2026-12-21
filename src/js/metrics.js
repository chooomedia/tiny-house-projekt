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