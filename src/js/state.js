// Gemeinsamer Zustand, Parameter und DOM-Helfer. Kein three-Import: dieses Modul
// darf von ueberall importiert werden, ohne Abhaengigkeitskreise zu erzeugen.
export const $=id=>document.getElementById(id);
// Testmodus für deterministische Screenshots: ?test=1 rendert genau einen Frame
export const QS=new URLSearchParams(location.search);
export const TEST=QS.get('test')==='1';
export const M={L:7,W:3};
export const LAYOUTS={bridge:1,l:1,one:1};
// Parameter: Modulhöhe, Auskragung OG in Glasfeldern (2 = 0.50 m, 3 = 2.25 m), Treppe,
// Aufbauhöhe über dem OG-Dach (lichte Durchgangshöhe, Default 2.0 als ANNAHME),
// Keller-Ø des Technikkellers (aus dem Inhalt abgeleitet: Haustechnik + Spindelfuß +
// Bewegungsfläche, Annahme; docs/research/keller.md - Schacht bleibt unter Grund,
// Regler 2.2-3.4 m als Annahme), Geländer, Sonnensegel
// Boden + Dach (Boden 0.25, Dach 0.30, Annahme): Modulhoehe = lichte Hoehe + SLAB.
export const SLAB=.55;
export const DEF={rh:2.35,kr:3,stair:1.8,auf:2,kel:13,rail:1,sail:true,sag:.25};
export const P={...DEF};
// Migration alter Snapshots (Phase 4, Schritt 2): altes Modulhoehe-Feld h in
// lichte Hoehe rh uebersetzen (rh = h - SLAB, auf die Slider-Grenzen begrenzt);
// h verwerfen.
export function migrateParams(p){const o={...p};if(o.h!=null&&o.rh==null)o.rh=Math.min(4,Math.max(2.05,o.h-SLAB));delete o.h;return o}
// Ansichten: p = Kamera-Position, t = Kontroll-Ziel (Welt-Koordinaten, das
// Haus ist um den Ursprung zentriert). keller/dach sind Test-Presets
// (Schritt 21): keller zeigt den Technikkeller mit Ghost-Ebenen, dach die
// Dachterrasse mit Aufbau.
export const VIEWS={ecke:{p:[19,9,19],t:[0,2,0]},front:{p:[0,3.2,-24],t:[0,2,0]},nah:{p:[10,1.7,11],t:[0,2,0]},oben:{p:[0.01,44,0.01],t:[0,0,0]},keller:{p:[3.8,1.4,2.2],t:[-2.4,-1.5,-3.6]},dach:{p:[7.5,9.5,7],t:[-2,5.9,-1.5]}};
// LED-Farbpaletten (A11, Entscheid F4): Warm wie bisher, Neutral, Kalt, Grün.
export const LED_PRESETS={warm:'#ffd9a0',neutral:'#ffe9c8',kalt:'#d8e4ff',gruen:'#9fffc8'};
export const state={layout:'bridge',eve:false,night:false,mirror:true,dims:true,auto:false,p:P,name:'Tiny House im Wald',side:innerWidth>700,tab:'view',led:{preset:'warm',color:LED_PRESETS.warm,int:1},
 // Ebenen (A12): unterirdische Ebenen als Ghost einblendbar; Entwässerung ist
 // Building Fabric und standardmässig sichtbar.
 levels:{cellar:false,tech:false,pipes:false,drain:true}};
// Fester Site-Ursprung (Phase 4, Schritt 1) und Zufahrt (Schritt 10), lokale Haus-Koordinaten.
// forest.js spart entlang PATH eine Schneise aus, site.js legt dort den Kiesweg.
export const ORIGIN={x:-3.5,z:-5};
export const PATH=[[3.5,-6.7],[3.8,-10.5],[2.6,-18],[-2.5,-29],[-13,-46],[-29,-73],[-47,-108],[-66,-150]];
export const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};