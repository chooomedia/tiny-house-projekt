// Zentrale Mengen aus Parametern und Layout (Datenmodell Phase 3): Einzige
// Quelle für die Zahlen, die UI und später die Kosten-Sidebar zeigen. house.js
// baut die Geometrie aus denselben Parametern (P/state); keine zweite Quelle.
import {M} from './state.js';
const {L,W}=M;
export function metrics(P,state){
 const lay=state.layout;
 const mods=lay==='one'?1:lay==='l'?2:3;
 const H=P.h;
 return {
  mods,
  area:mods*L*W,
  module:`Modul ${L.toFixed(2)} × ${W.toFixed(2)} × ${H.toFixed(2)} m`,
 };
}