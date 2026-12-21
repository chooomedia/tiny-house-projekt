# Übergabe Phase 3 (Stand 2026-12-21, Branch `feat/phase-3`)

## Was Phase 3 geleistet hat

Abnahme A1-A16 aus dem Nutzer-Brief (c134), umgesetzt als 22 Schritte mit je einem
Commit auf `feat/phase-3`:

- **Datenmodell**: `src/js/metrics.js` (Mengen analytisch aus `P`/`state`: Module,
  Grundfläche, Glas, Dielen, Geländer, Kellervolumen - Einzige Quelle für UI-Texte
  und Sidebar) und `src/js/costs.js` (aus kosten.html extrahierte Kostenlogik
  `F`/`D`/`calc()`/`chf()`; kosten.html und Sidebar teilen sich diese Quelle).
- **Anforderungen A1-A15**: Tür OG im Glasmodus, Segel ohne Masten (nur Anker-
  Hardware), Lärche-Dielen 15 cm (boardUV), verglaste EG-Stirnseiten, geschlossene
  Sanitär-Längsseite, Raumhöhe bis 4.00 m, Treppe durchgehend Keller→Aufbau (eine
  Spindel), Dachterrasse 2. OG begehbar, runder Technikkeller (Ø-Regler, Haustechnik
  als Volumen, Lüftung als Fassadenschlitz), Entwässerung minimal + Ghost-Ebenen,
  LED an allen Kanten mit Presets/Farbwähler/Helligkeit + Bloom, Ebenen-Toggles
  (Technik/Leitungen/Entwässerung/Keller) als Ghost, Kosten-Sidebar mit Mengen aus
  Geometrie + Hover→3D, Masslinien nur Gebäudemasse (`buildingBox`), UX/Mobil.
- **A16 (Bildqualität)**: Flimmer-Gate in shot.py (zweiter Frame nach 0.5° Orbit,
  isolierte-Cluster-Heuristik), `renderer.info` ins Report-JSON, Render-on-demand,
  Qualitätsstufen (`QUAL`), Schatten- und PMREM-Kamera-Fixes, koplanare Flächen
  behoben. Budget: Draw Calls < 200 Desktop / < 120 mobil gemessen (155 Desktop).
- **Test-Presets**: shot.py jetzt 8 Presets (ecke, front, nah, oben, nacht, keller,
  dach, kosten); Zustände über `?s=<json>` (ui.js TEST-Zweig), VIEWS als `{p,t}`.

## Wichtig für die nächste Session

- **Baselines**: `tools/baselines/` ist stack-spezifisch (Chromium/SwiftShader).
  Nach Bildänderungen: `python3 tools/shot.py --update-baseline` und in einem
  eigenen Commit (`test: update baselines for ...`) einchecken.
- **HUD-Maske im Gate**: shot.py joint die DOM-Text-Overlays (`.hud`, `.dim`) im
  Pixel-Diff aus (MASK_JS/DIFF_JS). Grund: DOM-Text rendert cross-process in
  headless SwiftShader in leicht unterschiedlichen Subpixel-Zuständen (False
  Positives im strict Gate), obwohl Inhalt und Font identisch sind. Die 3D-Fläche
  bleibt unmaskiert und strict. Eine reine Text-/Layout-Regression ausserhalb der
  3D-Fläche fällt daher nicht mehr aufs Gate - dafür Interaktions-Regression und
  DOM-Text-Vergleich.
- **Mess-Artefakt (wichtig!)**: `renderer.info.render.calls` verhält sich beim
  ersten Frame nach `__ready` anders als bei manueller `__render()` (Schatten-Pass
  mit anderer Frustum-Culling). Vor jeder Messung `window.__render()` aufrufen;
  ready-vs-ready (shot.py) ist davon nicht betroffen.
- **Debug-Hooks** (nur Testmodus): `window.__scene`, `window.__house`, `window.__cam`,
  `window.__ctrl`, `window.__render()`, `window.__info()`, `window.__orbit(deg)`.
- **Zentrierung**: `build()` berechnet die BBox VOR Keller/Anlagengraf/Person;
  die Masslinien kommen aus `buildingBox()` (explizite Layout-BBox), nicht aus
  `setFromObject`.
- **Ebenen**: `layers={cellar,tech,pipes,drain}` in house.js; `applyLevels()` bei
  build() und Toggle; Ghost-Materialien `mat.ghost`/`mat.plantX` (`depthTest:false`).

## Offene Punkte (vom Nutzer zu bestätigen)

1. Segel-Anker Terrassenecke/Balkonboden: statische Anbindung durch den
   Bauingenieur (Halterung nicht belegt, `docs/research/segel.md`).
2. Keller: "weisse Wanne" als Option (Bauingenieur, `docs/research/keller.md`);
   Keller-Ø/Tiefe Annahmen (F2: 2.2 m licht).
3. Reale Modulhöhe + Herstellerdaten (Statik, Dämmung, Elektro); Pfostenraster
   (F5) erst mit Herstellerdaten.

## Nächste Schritte (Backlog in CLAUDE.md)

1. glTF-Bäume statt Primitive (CC0-Quelle oder Blender-Export).
2. Innenausbau als eigene, ein-/ausblendbare Gruppe.
3. Export: Screenshot-Button, Masse als CSV/JSON.
4. Optional: Vite oder SvelteKit (Build-Pipeline).