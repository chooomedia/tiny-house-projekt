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
src/js/            ES-Module ohne Build-Pipeline: state, scene, materials, forest, assets, house, ui, metrics, costs
src/kosten.html    Kostenrechner, Standort-Check, Vorgangsmodell (Vanilla JS)
src/planung.html   Demo-Seite Planungs-Modal (Phase 5): src/js/planung.js, Finanzierung + Grundstück
src/artifact.html  Referenz-Build aus claude.ai (Single File, Phase-4-Ziel); nicht ändern, nach Phase 4 löschen
docs/PHASE-4.md    Inventar Artifact-Stand, Unterschiede, Übernahme-Plan in 15 Schritten
docs/PHASE-5.md    Planungswerkzeuge, Projekt-Score, Kredit-/Grundstücks-Modal (nach Phase 4)
tests/             Unit-Tests (node --test) für reine Module: finance, sun, geoadmin, score, planexport
src/assets/        CC0-Assets (HDRI, PBR-Texturen); Lizenzmanifest assets.json, LICENSES.md daraus erzeugt
docs/grundriss-plan.jpg   Originalplan Modul 7000 × 3000 mm (Ceiling Lighting Layout)
docs/RECHERCHE.md  Recht, Kosten, Finanzierung, Datenquellen mit Links
docs/START-PROMPT.md  Einstiegsprompt für die nächste Session
tools/shot.py      Visuelles Regressions-Gate: Testmodus-Presets, Pixel-Diff gegen Baselines
tools/baselines/   Referenz-Screenshots, stack-spezifisch; neu erzeugen mit --update-baseline
tools/licenses.mjs Erzeugt src/assets/LICENSES.md aus assets.json
tools/audit-assets.py Prüft Manifest, Dateivollständigkeit und LICENSES.md
tools/artifact-smoke.py Smoke-Test für src/artifact.html (Fehler = rot, Screenshots, kein Pixel-Diff)
tools/planung-smoke.py  Smoke-Test Planungs-Modal (geo.admin gemockt, offline)
tools/serve.mjs    Lokaler Server ohne Abhängigkeiten (src/ + node_modules, --offline)
tools/devserver.py Startet serve.mjs für die Tests bei Bedarf (geteilt von shot.py und artifact-smoke.py)
package.json       Gepinnte JS-Pakete und npm-Skripte; requirements-dev.txt für Python
```

## Lokal starten und testen
Versionen sind gepinnt, damit alle Maschinen denselben Stand haben: Node 22 (`.nvmrc`),
`three` 0.169.0, `postprocessing` 6.39.6 und `maplibre-gl` 6.23.0 (`package.json` + `package-lock.json`), Playwright 1.63.0
mit Chromium-Build 1243 (`requirements-dev.txt`, im Projekt-venv `.venv`). Python 3 aus dem System
reicht (getestet mit 3.13 und 3.15), es bestimmt nur das venv, nicht das Rendering.
Referenz-Maschine der Baselines: macOS arm64, Chrome for Testing 153.0.8010.12 (Build 1243).
Auf anderen Plattformen rendert derselbe Build leicht anders: dort Baselines nur lokal erzeugen
und nicht committen.
Einmalig nach dem Klonen oder nach einem Versionswechsel:
```bash
nvm install && nvm use                # Node aus .nvmrc (22)
npm ci                                # three + postprocessing exakt nach Lockfile
npm run setup:py                      # Python-venv .venv mit Playwright 1.63.0 + passendem Chromium
npm run check:stack                   # muss "playwright 1.63.0" und Node v22 zeigen
npm run gate:baseline                 # Baselines für diesen Stack neu (eigener Commit)
```
Python-Werkzeuge laufen immer aus `.venv` (Homebrew-Python verbietet globale pip-Installationen,
PEP 668). Die npm-Skripte rufen `.venv/bin/python` direkt auf, ein `activate` ist nicht nötig.
Alltag:
```bash
npm run serve                         # http://localhost:8765/index.html (auch artifact.html, kosten.html)
npm run serve:offline                 # dasselbe, Importmaps zeigen auf node_modules statt jsDelivr
npm run gate                          # Gate: 8 Presets im Testmodus, Pixel-Diff gegen Baselines
                                      # (HUD-Text über .hud/.dim-Maske gejoint, 3D bleibt strict);
                                      # Konsolen- oder Seitenfehler und jede Pixel-Differenz = rot
npm run gate:self-check               # Noise-Floor messen (jedes Preset zweimal rendern)
npm run smoke                         # Smoke-Test für src/artifact.html
npm run smoke:planung                 # Planungs-Modal: Finanzwerte, Tabs, Suche, Zonen-Ampel, Esc/Fokus
npm test                              # Unit-Tests der reinen Module (ohne Browser, ohne Netzwerk)
npm run audit                         # Manifest, Dateivollständigkeit, LICENSES.md-Konsistenz
npm run licenses                      # LICENSES.md aus assets.json neu erzeugen
.venv/bin/python tools/shot.py --live # alte Klick-Sequenz a.png-d.png für den Augenschein
# Testmodus der Seite: index.html?test=1&view=ecke|front|nah|oben|keller|dach rendert
# genau einen Frame nach allen Assets und Fonts und setzt window.__ready.
# Test-Presets mit Zustand: index.html?test=1&view=ecke&s={"night":true} (JSON mit
# state-Feldern; cost:true öffnet die Kosten-Sidebar). shot.py-Presets: ecke, front,
# nah, oben, nacht, keller, dach, kosten.
```
Port: Server und Tests nutzen `127.0.0.1:$PORT` (Default 8765). Ist der Port belegt, bricht der
Server mit Hinweis ab; dann `PORT=8766 npm run serve` und `PORT=8766 npm run gate` (bzw. `smoke`).
`gate`, `gate:baseline` und `smoke` starten den Server selbst, wenn unter der URL keiner läuft
(`tools/devserver.py`), und beenden ihn danach; ein fremder Dienst auf dem Port wird erkannt und gemeldet.
`tools/serve.mjs` ersetzt `python3 -m http.server` und den früheren sed-Umweg:
Es liefert `src/` aus, dazu `/node_modules/`, und schreibt mit `--offline` die jsDelivr-URLs nur in
der Antwort um. Baselines bleiben stack-spezifisch: Wer Playwright oder Chromium wechselt, erzeugt
sie neu.

## 3D-Konfigurator: Architektur (src/js/, Shell src/index.html)
- Modulgraph ohne Kreise: `state` ← `scene` ← `materials` ← `forest` ← `assets`, `house` ← `ui`; `index.html` importiert nur `ui` und `state` für die hot-Verdrahtung. Zurückgebundene RenderTargets laufen über Holder-Objekte (`env.rt`, `hdri.rt`, `hdriEve.rt`, `lamps.list`, `leds.list`), importierte `let` wären von aussen nicht ersetzbar. `applyLight()` liegt in `ui.js` - jeder andere Platz erzeugte einen Zyklus.
- Datenmodell (Phase 3): `src/js/metrics.js` berechnet analytisch aus `P`/`state` die Mengen (Module, Grundfläche, Glas, Dielen, Geländer, Kellervolumen) - einzige Quelle für UI-Texte und Kosten-Sidebar. `src/js/costs.js` ist die aus kosten.html extrahierte Kostenlogik (`F`, `D`, `calc()`, `chf()`); kosten.html und die Sidebar importieren dasselbe Modul, keine doppelte Quelle.
- Ebenen-System (A12): `layers={cellar,tech,pipes,drain}` in `house.js`, je eine Group; `state.levels` schaltet per Toggle (Button-Gruppe "Ebenen"). Unterirdische Ebenen erscheinen als Ghost (`mat.ghost`, `mat.plantX`, `depthTest:false` wie `mat.line`, X-Ray über Boden und Haus); die Entwässerung ist Building Fabric und bleibt materialgetreu sichtbar. `applyLevels()` läuft bei build() und direkt beim Toggle.
- Kosten-Sidebar (A13): einklappbar rechts (`#cost`), mobil Bottom-Sheet; Gruppen und Total aus `costs.js` über die Default-Werte, Mengen aus `metrics.js`, Split Belegt/Annahmen. Hover auf "Wasser und Abwasser"/"Strom (Insel)" blendet die Anlagenebene (Brunnen, Leitungen, PV) ein. Detail-Rechner bleibt kosten.html (Link).
- Three.js **0.169.0** per Importmap von jsDelivr (`three`, `three/addons/`). Addons: OrbitControls, Sky, CSS2DRenderer, CSS2DObject, BufferGeometryUtils, RGBELoader; zusätzlich `postprocessing` (6.39.6, Peer-Range zu three 0.169 belegt) für Bloom.
- Lichtzustände Tag/Abend/Nacht in `applyLight()`: Nacht ohne HDRI-Wechsel - Abend-HDRI (`hdriEve`) stark gedimmt nur als Reflexions-Environment, dunkler Himmel (Sky-Sonnenstand unter Horizon), kühles Mondlicht als DirectionalLight, dichter Fog, Innenlicht als Hauptlicht (Werte als Annahmen kommentiert). LED-Kanten (`mat.led`, `leds.list`) und Bloom (EffectComposer + UnrealBloomPass, lazy gebaut) wirken nur bei Abend/Nacht; Tag rendert direkt ohne Composer, ein Import-Fehlschlag fällt auf direktes Rendern zurück.
- LED-Steuerung (A11): `state.led={preset,color,int}` (Presets warm/neutral/kalt/gruen, freier Farbwähler, Helligkeit 0.2-1.5); `mat.led.emissive` folgt dem Zustand. LED an allen Kanten: Dachfries, Geländer-Oberkanten, Aufbau-Ring, Treppenauge.
- Performance (A16): Render-on-demand (`dirty`-Flag bei Tween/Damping/Eingabe/Licht/Layout, `setAnimationLoop` rendert nur bei Änderung); Qualitätsstufen über `QUAL` in `scene.js` (dPR, Schattenauflösung, Bloom halbe Auflösung mobil, Baumzahl); `shadowMap.autoUpdate=false` mit `needsUpdate` bei applyLight/build; Schatten erst nach der Spiegelkamera neu berechnen. Flimmer-Gate in shot.py (zweiter Frame nach 0.5° Orbit, isolierte Cluster) + `renderer.info` ins Report-JSON.
- Masslinien (A14): `buildingBox()` in `house.js` ist die explizite BBox der Layout-Form (bridge/L 7 × 10 m inkl. C-Auskragung, Einzel 7 × 3 m, Höhe bis Aufbau-Deckel 2H + `P.auf`); Handlauf-/LED-Details, Keller und Leitungen messen nicht mit. Keller-Ø-Label separat in der Keller-Ansicht (`layers.cellar`).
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
- Sanitär: Ecke von A (x 0.14..2.86, z 0.14..1.30); die Längsseite ist geschlossen (Lärche, `solid`), davor kein Milchglas mehr (A5).
- Spindeltreppe: Zentrum `sx=.2+R`, `sz=1.35+R`, Öffnung in A-Dach (`holeR`), C-Boden (`holeF`) und C-Dach (`holeR`), Umrechnung mit `toLocal()`; läuft durchgehend vom Kellerboden (-`KEL_T`) bis zur Aufbau-Schwelle (2H + `P.auf`), eine Spindel (A7).
- Keller (A9, `docs/research/keller.md` + `haustechnik.md`): runder Technikkeller unter Treppe/Sanitär, Ø `P.kel` (Regler 2.2-3.4, Annahme), lichte Tiefe `KEL_T=2.2` m (Annahme, F2); keine Luke, kein Aussenzug; Lüftung als Schlitz in der Sanitär-Längsseite; Haustechnik als Volumen (Victron 444×328×240 belegt, Rest Annahme) in `layers.tech`; nur im Brücken-Layout.
- Erschliessung (A12): Brunnen, Kleinkläranlage, PV und farbcodierte Rohrtrassen (Wasser/Abwasser/Strom) in `layers.pipes`; alle Masse als Annahme gekennzeichnet, Brunnen bewilligungspflichtig (`RECHERCHE.md:10`).
- Aufbau auf dem C-Dach: Glassylinder um den Spindeldurchbruch (r = Treppen-R + 0.07 Wandaufbau, Annahme), lichte Höhe `P.auf` (ANNAHME), Glas im Façaden-Modus, gebogene Schiebetür, flacher Deckel mit Ablauf.
- Terrasse: x 3..7, z 3..10, bündig mit Modulkanten.
- Balkon: grössere freie Dachfläche (A-Rest x 3..7/z 0..3 oder B-Rest), Glasgeländer `P.rail`, Schiebetür in C (`door`) automatisch zur Balkonseite.
- Sonnensegel (A2): Ecke C-Dach (x=3, y=2H, z=z0+7), Deckanker Terrassenecke und Balkonboden 1. OG - OHNE Masten, nur Anker-Hardware. Konkave Kanten + Durchhang `P.sag`.

### Wichtige Funktionen
| Funktion | Zweck |
|---|---|
| `moduleMesh(m)` | baut ein Modul aus Optionen `{x,z,lv,r,cut,open,glassEnds,holeF,holeR,door,wet,frost}` |
| `slab()` | Boden-/Dachplatte, optional mit runder Öffnung (ExtrudeGeometry) |
| `stair(cx,cz,R,y0,rise)` | Spindeltreppe, Stufenzahl `round(rise/0.18)`, Auftritt 25 cm auf Lauflinie |
| `railing()` | Glasgeländer mit Handlauf |
| `sailMesh(p1,p2,p3)` | Segel als Dreiecksnetz (N=30) + Randseil + Spannseile |
| `build()` | baut Layout neu, zentriert, Masslinien (`buildingBox`), Chip-Texte |
| `applyLevels()` | Ebenen-Toggles: Keller/Technik/Leitungen/Entwässerung als Ghost ein/aus |
| `applyLight()` | Tag/Abend/Nacht, Himmel, Nebel, Innenlicht, LED, Glasmodus, Reflexion, Bloom-Composer |
| `metrics(P,state)` | Mengen aus Parametern/Layout (einzige Quelle für UI und Sidebar) |
| `calc(werte)` | Kosten aus costs.js (geteilt mit kosten.html) |

### Parameter (`DEF` / `P`, Regler im Panel "Parameter")
| Key | Default | Bereich | Hinweis |
|---|---|---|---|
| `h` | 2.90 | 2.60-4.00 | Modulhöhe ist ANNAHME, im Plan nicht angegeben; bis 4.00 m skaliert (A6) |
| `kr` | 2 | 2/3 | Auskragung OG 0.50 / 2.25 m |
| `stair` | 1.80 | 1.40-2.00 | < 1.80 wird orange markiert |
| `auf` | 2.00 | 1.80-2.40 | Aufbauhöhe über dem OG-Dach (lichte Durchgangshöhe, ANNAHME) |
| `kel` | 2.60 | 2.2-3.4 | Keller-Ø Technikkeller (aus dem Inhalt abgeleitet, ANNAHME; Regler, Schacht unter Grund) |
| `rail` | 1.00 | 0.90-1.10 | SIA 358: mind. 1.00 m ab 1 m Absturzhöhe |
| `sail` | true | | Sonnensegel an/aus |
| `sag` | 0.25 | 0-0.5 | Durchhang Segelmitte |

LED-Zustand (A11, kein Regler-Parameter): `state.led={preset,color,int}` - Presets warm/neutral/kalt/gruen, freier Farbwähler, Helligkeit 0.2-1.5. Die Masten des Sonnensegels entfielen mit A2 (`mast` gestrichen).

State + Parameter werden über `window.claude.hot.snapshot` gesichert (nur in claude.ai relevant, lokal ignorierbar).

## Offene Punkte (vom Nutzer zu bestätigen)
1. Segel-Anker: Terrassenecke und Balkonboden 1. OG sind Annahmen (balconyspezifische Halterung nicht belegt, `docs/research/segel.md`) - statische Anbindung durch den Bauingenieur bestätigen lassen.
2. Keller: "weisse Wanne" bleibt Option (Bauingenieur bestätigen, `docs/research/keller.md`); Keller-Ø und -Tiefe sind Annahmen (F2: 2.2 m licht).
3. Reale Modulhöhe und Herstellerdaten (Statik, Dämmung, Elektro); Pfostenraster als eigener Parameter (F5) erst mit Herstellerdaten.

## Phase 4 (aktuell)
Den Stand aus `src/artifact.html` in die Modulstruktur übernehmen: Plan, Entscheide und Reihenfolge in `docs/PHASE-4.md`. Bei Widerspruch zwischen dieser Datei (Phase-3-Beschreibung) und `docs/PHASE-4.md` Abschnitt 2 gilt PHASE-4.md.

## Phase 5 (danach)
Plan, offene Entscheide E1-E6 und Schritte in `docs/PHASE-5.md`. Die reinen Module `finance.js`, `sun.js`, `geoadmin.js`, `score.js` und `planexport.js` sind fertig und getestet; der Planung-Tab läuft im Artifact (`src/artifact.html`, Phase-4-Schritt 15); `planung.js` (Modal, Schritte 1-3) läuft auf `src/planung.html`, Einbindung in `index.html` nach Phase 4. Netzwerkzugriffe in Tests immer über injiziertes `fetchImpl`.

## Backlog (Vorschlag, priorisiert)
1. Fotorealismus lokal: HDRI + PBR-Texturen erledigt (Poly Haven, CC0, `src/assets/`, Fallback prozedural). Offen: glTF-Bäume statt Primitive - dafür braucht es eine geprüfte CC0-.glb-Quelle oder Blender für den Export.
2. Innenausbau (Küche, Bett, Sanitär-Objekte) als eigene Gruppe, ein-/ausblendbar.
3. Erledigt (Phase 0-3): Code in `src/js/{state,scene,materials,forest,assets,house,ui,metrics,costs}.js`; Datenmodell (metrics/costs) geteilt mit kosten.html; Pixel-Diff-Grün je Extraktion; danach optional Vite oder SvelteKit.
4. Erledigt (Phase 3): Kosten-Sidebar mit Geometriemengen (A13), Ebenen-Toggles als Ghost (A12), Keller mit Haustechnik (A9), Treppe Keller→Aufbau (A7), Dachterrasse (A8), LED-Steuerung (A11), Masslinien nur Gebäudemasse (A14), UX/Mobil (A15), Flimmer-Gate + Performance-Budget (A16), Test-Presets (nacht/keller/dach/kosten).
5. Export: Screenshot-Button, Masse als CSV/JSON.
6. Pfostenraster-Parameter (F5) mit Herstellerdaten; Grundriss-Abgleich (docs/grundriss-plan.jpg, Nutzer-Messung ANNAHME ±3 cm).
