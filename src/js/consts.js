// Reine Konstanten ohne Browser-Globals (für Module mit Node-Tests, z.B. terrain.js).
// state.js exportiert sie weiter.

// Fester Site-Ursprung (Phase 4, Schritt 1) und Zufahrt (Schritt 10), lokale Haus-Koordinaten.
// forest.js spart entlang PATH eine Schneise aus, site.js legt dort den Kiesweg.
export const ORIGIN={x:-3.5,z:-5};
export const PATH=[[3.5,-6.7],[3.8,-10.5],[2.6,-18],[-2.5,-29],[-13,-46],[-29,-73],[-47,-108],[-66,-150]];
// Deterministischer Zufall (mulberry32)
export const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
