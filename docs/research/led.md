# LED (Kantenprofile außen, Bloom-Umsetzung)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen plus Bloom über pmndrs postprocessing.** Die LED-Kanten werden als
emissive Leisten-Geometrie an Dach- und Attikakanten geführt; die Peer-Range von
postprocessing 6.39.x zu three 0.169.0 ist über die npm-Registry belegt. Echte
Herstellerprofile mit IP-Angaben und Querschnitten sind in dieser Recherche nicht
belegbar und bleiben offen.

## Masse und Kennwerte

| Angabe | Wert | Quelle |
|---|---|---|
| postprocessing@6.39.0 peerDependencies | three: ">= 0.168.0 < 0.184.0" | https://registry.npmjs.org/postprocessing/6.39.0 |
| postprocessing@6.39.6 (latest 6.39.x) peerDependencies | three: ">= 0.168.0 < 0.188.0" | https://registry.npmjs.org/postprocessing/6.39.6 |
| three im Projekt | 0.169.0 (Importmap), liegt in_range für beide peer-Ranges | src/index.html, https://cdn.jsdelivr.net/npm/three@0.169.0/ |
| UnrealBloomPass | `constructor(resolution, strength=1, radius, threshold)`; threshold steuert `highPassUniforms["luminosityThreshold"]` (LuminosityHighPassShader, smoothWidth fest 0.01); nur Pixel über dem Schwellwert tragen zum Bloom bei | https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/UnrealBloomPass.js |
| postprocessing BloomEffect / LuminanceMaterial | LuminanceMaterial erzeugt Graustufen-Lumanzmap, Konstruktor `(colorOutput=false, luminanceRange=null)`, Accessors threshold/smoothing (THRESHOLD-Define, wenn >0), kein whitePoint; SelectiveBloomEffect als Alternative | https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/BloomEffect.js~BloomEffect.html, https://pmndrs.github.io/postprocessing/public/docs/class/src/materials/LuminanceMaterial.js~LuminanceMaterial.html, https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/SelectiveBloomEffect.js~SelectiveBloomEffect.html |
| LuminanceMaterial-Quelle | Shader erzeugt Lumanzmap aus der Szene | https://raw.githubusercontent.com/pmndrs/postprocessing/main/src/materials/LuminanceMaterial.js |
| LED-Kantenprofile außen (IP65/67/68, Querschnitte 10×10/16×16/20×20 mm) | nicht belegbar: keine Suchmaschine nutzbar; btf-lighting.com erreichbar, aber Eignung/Querschnitte für Außenbereich nicht verifiziert; lumitex.de (436), lumineq.de (503), led-profitec.de, brilight.de, alucase.de, ledwell.de/ledco.de unbrauchbar | siehe Offen |

## Assets

Keine. LED-Kanten werden als Geometrie mit emissive Material geführt.

## 3D-Umsetzungsnotiz

Umgesetzt wird die Schwellwert-Methode: LED-Kanten als emissive Leiste mit Leuchtdichte
über dem Schwellwert, übrige Szene darunter; `UnrealBloomPass(resolution, strength,
radius, threshold)` mit threshold so gewählt, dass nur die Kanten zum Bloom beitragen.
Alternativ postprocessing's `BloomEffect` mit `LuminanceMaterial` (threshold/smoothing)
oder `SelectiveBloomEffect`. Die Peer-Range erlaubt den Einsatz mit three 0.169.0 ohne
Versionskonflikt; exakte Beispielwerte für threshold/strength sind in der Doku nicht
belegt und bleiben eine Annahme.

## Offen

- Herstellerprofile mit publizierten IP-Angaben (IP65/67/68) und Querschnitten
  (10×10/16×16/20×20 mm): nicht belegbar.
- Exakte Bloom-Beispielwerte (threshold, strength, radius): nicht in der Doku belegt.
- Mobile Performance (Schattenauflösung, Baumzahl) bleibt wie im Backlog offen.