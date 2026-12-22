// Gemeinsamer Animationstakt (Gras im Wind, Wasser). Kein three-Import, damit jedes
// Modul es ohne Abhängigkeitskreis nutzen kann. time ist ein Uniform-Objekt ({value}),
// das Shader direkt teilen; fns bekommen die Zeit in Sekunden. ui.js treibt den Takt
// (ohne prefers-reduced-motion und ausserhalb des Testmodus); im Testmodus bleibt t = 0.
export const anim={time:{value:0},fns:[]};
export function tick(t){anim.time.value=t;for(const f of anim.fns)f(t)}
