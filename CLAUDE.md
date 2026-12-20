# Tiny House Schweiz - Projektkontext für Claude Code

## Ziel
Interaktiver 3D-Konfigurator für ein modulares Tiny House (3 Module à 7 × 3 m) in einer Waldlichtung, plus Kostenrechner und Vorgangsmodell für Grundstück, Bewilligung und Finanzierung in der Schweiz.

## Arbeitsweise (verbindlich)
- Erst Plan-Mode, dann Act-Mode. Vor jeder Änderung die GESAMTE Codebase lesen, nichts doppelt implementieren.
- Commit-Messages immer auf Englisch (Conventional Commits).
- In Texten echte Umlaute (ä, ö, ü), nie ae/oe/ue. Keine langen Gedankenstriche, nur `-`.
- Keine erfundenen Fakten. Zahlen und Normen nur mit Quelle (siehe docs/RECHERCHE.md). Annahmen im UI als Annahme kennzeichnen.
- UI: wenig Text, 44px Touch-Ziele, mobil zuerst, `prefers-reduced-motion` respektieren.

## Struktur
```
src/index.html     3D-Konfigurator-Shell: Markup, Styles, Importmap, Bootstrap
src/js/            ES-Module ohne Build-Pipeline: state, scene, materials, forest, assets, house, ui
src/kosten.html    Kostenrechner, Standort-Check, Vorgangsmodell (Vanilla JS)
src/assets/        CC0-Assets (HDRI, PBR-Texturen); Lizenzmanifest assets.json, LICENSES.md daraus erzeugt
docs/grundriss-plan.jpg   Originalplan Modul 7000 × 3000 mm (Ceiling Lighting Layout)
docs/RECHERCHE.md  Recht, Kosten, Finanzierung, Datenquellen mit Links
docs/START-PROMPT.md  Einstiegsprompt für die nächste Session
tools/shot.py      Visuelles Regressions-Gate: Testmodus-Presets, Pixel-Diff gegen Baselines
tools/baselines/   Referenz-Screenshots, stack-spezifisch; neu erzeugen mit --update-baseline
tools/licenses.mjs Erzeugt src/assets/LICENSES.md aus assets.json
tools/audit-assets.py Prüft Manifest, Dateivollständigkeit und LICENSES.md
```

## Lokal starten und testen
```bash
cd src && python3 -m http.server 8765        # http://localhost:8765/index.html
python3 tools/shot.py                 # Gate: 4 Presets im Testmodus, Pixel-Diff gegen Baselines;
                                      # Konsolen- oder Seitenfehler und jede Pixel-Differenz = rot
python3 tools/shot.py --self-check    # Noise-Floor messen (jedes Preset zweimal rendern)
python3 tools/shot.py --update-baseline  # Baselines neu erzeugen (andere Hardware, nach Change)
python3 tools/shot.py --live          # alte Klick-Sequenz a.png-d.png für den Augenschein
python3 tools/audit-assets.py         # Manifest, Dateivollständigkeit, LICENSES.md-Konsistenz
node tools/licenses.mjs               # LICENSES.md aus assets.json neu erzeugen
# Testmodus der Seite: index.html?test=1&view=ecke|front|nah|oben rendert genau einen
# Frame nach allen Assets und Fonts und setzt window.__ready.
# Test-Screenshots (lokales three.js statt CDN, falls offline):
npm i three@0.169.0
sed 's#https://cdn.jsdelivr.net/npm/three@0.169.0/#/node_modules/three/#g' src/index.html > index.local.html
```

## 3D-Konfigurator: Architektur (src/js/, Shell src/index.html)
- Modulgraph ohne Kreise: `state` ← `scene` ← `materials` ← `forest` ← `assets`, `house` ← `ui`; `index.html` importiert nur `ui` und `state` für die hot-Verdrahtung. Zurückgebundene RenderTargets laufen über Holder-Objekte (`env.rt`, `hdri.rt`, `hdriEve.rt`, `lamps.list`, `leds.list`), importierte `let` wären von aussen nicht ersetzbar. `applyLight()` liegt in `ui.js` - jeder andere Platz erzeugte einen Zyklus.
- Three.js **0.169.0** per Importmap von jsDelivr (`three`, `three/addons/`). Addons: OrbitControls, Sky, CSS2DRenderer, CSS2DObject, BufferGeometryUtils, RGBELoader; zusätzlich `postprocessing` (6.39.6, Peer-Range zu three 0.169 belegt) für Bloom.
- Lichtzustände Tag/Abend/Nacht in `applyLight()`: Nacht ohne HDRI-Wechsel - Abend-HDRI (`hdriEve`) stark gedimmt nur als Reflexions-Environment, dunkler Himmel (Sky-Sonnenstand unter Horizon), kühles Mondlicht als DirectionalLight, dichter Fog, Innenlicht als Hauptlicht (Werte als Annahmen kommentiert). LED-Kanten (`mat.led`, `leds.list`) und Bloom (EffectComposer + UnrealBloomPass, lazy gebaut) wirken nur bei Abend/Nacht; Tag rendert direkt ohne Composer, ein Import-Fehlschlag fällt auf direktes Rendern zurück.
- 1 Einheit = 1 Meter. Renderer: ACES-Tonemapping, PCFSoft-Schatten, Sky-Shader + PMREM als Umgebungslicht.
- Spiegelglas: `CubeCamera` (512) rendert die Szene ohne Haus, `mat.glass.envMap` nutzt das Ergebnis. Neu rendern über `updateRefl()` nach jedem Umbau/Lichtwechsel.
- Texturen prozedural per Canvas (`tex`, `boards`, `speckle`), weil die claude.ai-Vorschau keine externen Bilder laden darf. Lokal/selbst gehostet können PBR-Texturen und HDRI genutzt werden.
- Fotorealismus: CC0-Assets aus `src/assets/` werden asynchron nachgeladen (`loadTex`, `loadSet`, `applyPBR`, `quiet` in `src/js/assets.js`). Fehlt ein Asset, bleibt die prozedurale Textur bzw. der Sky-PMREM stehen - die claude.ai-Vorschau läuft dadurch automatisch im Fallback. HDRI (`assets/hdri/`) liefert `scene.environment`, der Sky-Shader bleibt sichtbarer Hintergrund.
- Wald: InstancedMesh (Fichten, Laubbäume, Büsche), deterministischer Zufall `mulberry(seed)`.

### Koordinaten und Geometrie (vor dem Zentrieren)
- Konstanten: `L=7`, `W=3`, `BAY=L/4=1.75` (Glasfeldraster), `F=.14` (Rahmenstütze).
- Modul A (EG): x 0..7, z 0..3, unrotiert.
- Modul B (EG): rotiert (`r:1`), x 0..3, z 3..10. Offenes Ende zu A (`open:[0]`), A ohne Glas auf x 0..3 der Seite z=3 (`cut`).
- Modul C (OG, `lv:1`): rotiert, x 0..3, `z0 = 3 - BAY*P.kr`. `kr` nur 2 oder 3, damit Glaslinien von B und C fluchten (Auskragung 0.50 m oder 2.25 m).
- Sanitär: Ecke von A (x 0.14..2.86, z 0.14..1.30), davor Milchglas (`frost`).
- Spindeltreppe: Zentrum `sx=.2+R`, `sz=1.35+R`, Öffnung in A-Dach (`holeR`), C-Boden (`holeF`) und C-Dach (`holeR`), Umrechnung mit `toLocal()`; läuft bis ans OG-Dach (2H).
- Aufbau auf dem C-Dach: Glassylinder um den Spindeldurchbruch (r = Treppen-R + 0.07 Wandaufbau, Annahme), lichte Höhe `P.auf` (ANNAHME), Glas im Façaden-Modus, gebogene Schiebetür, flacher Deckel mit Ablauf.
- Terrasse: x 3..7, z 3..10, bündig mit Modulkanten.
- Balkon: grössere freie Dachfläche (A-Rest x 3..7/z 0..3 oder B-Rest), Glasgeländer `P.rail`, Schiebetür in C (`door`) automatisch zur Balkonseite.
- Sonnensegel: Ecke C-Dach (x=3, y=2H, z=z0+7) und zwei schräge Masten an Terrassen-Aussenkante x=7.3 (z 3.3 / 10.3). Konkave Kanten + Durchhang `P.sag`.

### Wichtige Funktionen
| Funktion | Zweck |
|---|---|
| `moduleMesh(m)` | baut ein Modul aus Optionen `{x,z,lv,r,cut,open,glassEnds,holeF,holeR,door,wet,frost}` |
| `slab()` | Boden-/Dachplatte, optional mit runder Öffnung (ExtrudeGeometry) |
| `stair(cx,cz,R,y0,rise)` | Spindeltreppe, Stufenzahl `round(rise/0.18)`, Auftritt 25 cm auf Lauflinie |
| `railing()` | Glasgeländer mit Handlauf |
| `sailMesh(p1,p2,p3)` | Segel als Dreiecksnetz (N=30) + Randseil + Spannseile |
| `build()` | baut Layout neu, zentriert, Masslinien, Chip-Texte |
| `applyLight()` | Tag/Abend/Nacht, Himmel, Nebel, Innenlicht, LED, Glasmodus, Reflexion, Bloom-Composer |

### Parameter (`DEF` / `P`, Regler im Panel "Parameter")
| Key | Default | Bereich | Hinweis |
|---|---|---|---|
| `h` | 2.90 | 2.60-3.20 | Modulhöhe ist ANNAHME, im Plan nicht angegeben |
| `kr` | 2 | 2/3 | Auskragung OG 0.50 / 2.25 m |
| `stair` | 1.80 | 1.40-2.00 | < 1.80 wird orange markiert |
| `auf` | 2.00 | 1.80-2.40 | Aufbauhöhe über dem OG-Dach (lichte Durchgangshöhe, ANNAHME) |
| `kel` | 2.60 | - | Keller-Ø Technikkeller (aus dem Inhalt abgeleitet, ANNAHME; Schacht unter Grund, kein Regler) |
| `rail` | 1.00 | 0.90-1.10 | SIA 358: mind. 1.00 m ab 1 m Absturzhöhe |
| `sail` | true | | Sonnensegel an/aus |
| `sag` | 0.25 | 0-0.5 | Durchhang Segelmitte |
| `mast` | 3.4 | 2.6-4.2 | zweiter Mast 0.4 m tiefer (Verwindung) |

State + Parameter werden über `window.claude.hot.snapshot` gesichert (nur in claude.ai relevant, lokal ignorierbar).

## Offene Punkte (vom Nutzer zu bestätigen)
1. Segel-Ankerpunkte: aktuell 1× OG-Dachecke + 2 Masten an Aussenkante x=7. Alternative: Masten an beiden freien Terrassenkanten.
2. Schiebetür OG führt direkt auf den Balkon - bestätigen.
3. Reale Modulhöhe und Herstellerdaten (Statik, Dämmung, Elektro).

## Backlog (Vorschlag, priorisiert)
1. Fotorealismus lokal: HDRI + PBR-Texturen erledigt (Poly Haven, CC0, `src/assets/`, Fallback prozedural). Offen: glTF-Bäume statt Primitive - dafür braucht es eine geprüfte CC0-.glb-Quelle oder Blender für den Export.
2. Treppenauge-Geländer im OG (Bodenöffnung der Spindeltreppe): der Dachaufbau mit Glas und Schiebetür ist in Phase 2 erledigt, die Geländerung der Bodenöffnung bleibt offen.
3. Innenausbau (Küche, Bett, Sanitär-Objekte) als eigene Gruppe, ein-/ausblendbar.
4. Erledigt (Phase 0): Code liegt in `src/js/{state,scene,materials,forest,assets,house,ui}.js`, Pixel-Diff je Extraktion gruen; danach optional Vite oder SvelteKit.
5. Parameter mit Kostenrechner koppeln (Flächen, Geländerlänge, Segel, Terrasse → Kostenposten).
6. Export: Screenshot-Button, Masse als CSV/JSON.
7. Performance mobil: Schattenauflösung und Baumzahl nach Gerät.
