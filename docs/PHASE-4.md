# Phase 4 - Artifact-Stand in die Modulstruktur übernehmen

**Abgeschlossen am 2026-12-21.** Schritte 6-16 in den Commits `237fe6e` bis zum Entfernen
der Referenz. Abweichungen und Stand: CLAUDE.md, Abschnitt "Phase 4".

Stand 2026-12-21. Grundlage: `src/artifact.html` (Single-File-Build aus claude.ai,
in den Sessions vom 20./21.12. mit dem Nutzer abgestimmt). Ziel: dieselben
Funktionen in `src/js/*` und `src/index.html`, ohne Doppelcode, mit Gate grün.

`src/artifact.html` ist Referenz, kein Ziel für Änderungen. Nach Abschluss von
Phase 4 wird sie gelöscht (eigener Commit).

## 1. Was der Artifact-Stand kann (Inventar)

Funktionsnamen beziehen sich auf `src/artifact.html`.

### Koordinaten
- Fester Ursprung `OFF = (-3.5, 0, -5)` statt BBox-Zentrierung. Grund: Gelände,
  Zufahrt, Teich und Waldschneise stehen fest und dürfen beim Umbau nicht wandern.
- Lokale Koordinaten wie bisher (A x 0..7/z 0..3, B x 0..3/z 3..10, C über x 0..3).

### Keller mit Mastering-Studio
- Kreisrund, Ø `P.kel` Default 13 m (Regler 8-16 m, Annahme). Zentrum fest bei
  lokal (1.6, 3.55), aus der Nutzer-Skizze abgeleitet (Massstab: Glaszylinder).
- Boden y = -2.85, Decke y = -0.30 (lichte Höhe ca. 2.55 m, Annahme).
- Kellerdecke als 4-cm-Scheibe mit Aussparungen für Treppe und Bodenfenster;
  Wand als offener Zylinder (`mat.cellar`), im Röntgenmodus transparent.
- `studio(g,kx,kz,rk,yF,yC,sx,sz)`: Abhörplatz gegenüber der Treppe, Pult als
  Ringsegment (`annulus`), 3 Bildschirme, Hauptmonitore im Stereodreieck ±30°,
  Subwoofer, Holzdiffusor (InstancedMesh), 2 Outboard-Racks, Stuhl, Sofa,
  Akustikpaneele nach Umfang (`round(2πr/1.1)`), Akustikwolke, LED-Voute
  (`mat.cove` folgt LED-Farbe), Haustechnik-Nische hinter Milchglas (Tank,
  Wasseraufbereitung, Speicher, Wechselrichter, Verteiler), 2 Punktlichter.
- Hinweis an den Nutzer gegeben: runde Räume sind akustisch heikel (Bündelung,
  Flatterecho), Akustikplanung nötig.

### Terrasse und Bodenfenster
- Terrasse = Kreisteil des Kellerkreises mit x ≥ 0 und z ≥ 0 (Polygon: Bogen von
  `a1 = -asin(kz/r)` bis `a2 = acos(-kx/r)` plus Punkt (0,0)); Seite zum Auto
  ist Kies, hinter dem Haus (x < 0) Erdreich. Lärche-Dielen (`mat.deckRound`).
- Drei Bodenfenster fest nach Skizze: (5.0, 7.9, r 0.55), (6.7, 5.8, r 0.45),
  (7.5, 3.1, r 0.32); Filter: im Kreis mit 0.2 m Rand, 0.15 m Abstand zum Haus.
  Edelstahlring, Lichtschacht bis Kellerdecke. Glas folgt dem globalen
  Spiegel-Schalter (`mat.win` in `applyGlass`).
- Boden und Lichtung bekommen ein Loch in Form des Terrassen-Polygons
  (`discGeo`, `setGroundHole`).

### OG-Auskragung, Glasboden, Balkon
- `kr` Default 3 (2.25 m Auskragung), damit das Auto darunter steht.
- Auskragender Teil von C hat einen begehbaren Glasboden (`moduleMesh`, Option
  `glassF`): Stahlrahmen, Querrippe, `mat.glassFloor`.
- Balkon bleibt fest auf Modul A (`onA = true`), auch wenn B-Rest grösser wäre.

### Treppe
- `stair(cx,cz,R,levels,egDir=π/2,topDir=π,Lu=[2,1])`: Der Stufenwinkel `a` wird
  so gelöst, dass das EG-Podest Richtung +x (Wohnraum) und der Austritt oben
  Richtung -z (grosse Dachfläche) liegt; Auftritt auf der Lauflinie nahe 23 cm,
  mind. 21 cm (Standard: 21.2 cm). Podest 1. OG eine Stufenbreite.
- Kopfhöhe dadurch ca. 2.5 m (14 Stufen pro Umdrehung).

### Türen und Griffe
- `grip(x,yb,z,s)`: ein Stossgriff für alle Aussentüren, schwarz, 1.60 m lang,
  7.5 cm Abstand.
- `entryDoor(e,gh,gy,H)`: Eingangstür in der Lärchenwand von A, Blattmitte im
  Goldenen Schnitt der Wand (7.00 / 1.618 = 4.33 m), Blatt 1.00 m, Lärche
  flächenbündig, schmales Lichtband (Spiegelglas) im Goldenen Schnitt des
  Blatts, Fingerprint-Leser, Edelstahlschwelle, Trittstufe, LED-Linie.
  Kein Seitenteil (vom Nutzer gestrichen).
- `slider(o,gh,gy)`: Hebe-Schiebetüren zur Terrasse, A Seite 1 und B Seite 0,
  je von 3.5 bis `L-F`; festes Element aussen, Schiebeflügel innen.
- Balkontür C und gebogene Zylindertür nutzen denselben Griff.

### Glaszylinder
- Zweite CubeCamera (`cubeCam2`) im Zylinderzentrum für realistische Spiegelung
  (`mat.glassCyl`, `mat.doorCyl`); `updateRefl()` rendert beide.

### Zufahrt und Garten
- Weg: CatmullRom-Band (`ribbon`, Breite 3.4 m) entlang `PATH`, Wald spart einen
  Korridor aus (`makeForest(skip)`).
- Kiesfläche: Rechteck x 0..7, z -6.8..0, bündig an Sanitärwand und A-Stirnseite.
- Autonomes E-Fahrzeug, markenneutral: Seitenprofil extrudiert mit Radkästen,
  Glaskuppel, Lidar-Dom, Eckradare, Kameras statt Spiegel, Lichtbänder;
  Position lokal (1.5, -2.65), Nase unter der Auskragung.
- Ladestation (3.05, -0.45) mit Kabel zur Ladebuchse vorne rechts.
- Teich mit Wasserfall: Richtung 0.33 rad vom Kellerzentrum, Abstand r + 2.7 m.
- Kein Zen-Garten mehr (vom Nutzer gestrichen).

### Oberfläche
- Seitenleiste `#side` mit Tabs Ansicht / Gebäude / Kosten, mobil Bottom-Sheet,
  Kamera-Ansichten und Zoom bleiben unten in der Mitte.
- Kopf der Leiste: Projektname, Export/Import, Flächenübersicht (`renderAreas`):
  Module Aussenmass, Wohnfläche netto (14 cm Wand, minus 2 Treppenöffnungen),
  Keller, Innen gesamt, Aussen (Dielen minus Bodenfenster minus Zylinder),
  Gesamt nutzbar.
- Name im Chip oben links und in der Leiste direkt editierbar (Enter/Esc),
  `localStorage` `th3d-name` (in try/catch).
- JSON-Export/Import: Format `tiny-house-3d-konfiguration`, `version: 1`,
  Felder `name`, `view`, `params`, `costs`. Import prüft Format und Version,
  übernimmt nur bekannte Felder, begrenzt Zahlen auf die Reglerbereiche,
  max. 200 KB. Export in claude.ai über die Plattform-Fähigkeit `downloads`
  (`claude.use('downloads')`), lokal fehlt sie: im Repo-Build einen Fallback
  per Blob-Link vorsehen.
- Massstab mit Erklärung im Tooltip (1 cm am Bildschirm entspricht x m, Bildmitte, 96 dpi).

### Kosten (alle Annahmen, im UI so gekennzeichnet)
Zusätzlich zu den Phase-3-Gruppen: Mastering-Studio (0, Offerte eintragen),
Bodenfenster 3'000 CHF/m², Eingangstür 7'500, Hebe-Schiebetüren 8'000 je
Element, Glasboden OG 2'500 CHF/m², Zufahrt 60 CHF/m², Ladestation 2'500,
Teich mit Wasserfall 12'000.

## 2. Unterschiede zum Modul-Build (Entscheide für die Übernahme)

| Thema | `src/index.html` (Phase 3) | `src/artifact.html` | Übernahme |
|---|---|---|---|
| Höhe | `P.h` Modulhöhe 2.60-4.00 | `P.rh` lichte Höhe 2.05-4.00, `SLAB=.55` | `P.rh` übernehmen, `P.h` migrieren (`rh = h - .55`) |
| Keller | Technikkeller Ø 2.6 m, Tiefe 2.2 | Studio Ø 13 m, Zentrum fest | Artifact (Nutzer-Entscheid) |
| Auskragung | Default 2 | Default 3 | 3 |
| LED | `state.led={preset,color,int}` | `P.led`, `P.ledI` | Phase-3-Modell behalten, Artifact-Werte darauf abbilden |
| Ebenen | `cellar,tech,pipes,drain` | `keller,technik,leitungen,entw` | Phase-3-Namen behalten |
| Segel | ohne Masten (A2) | 3 Modi, Default `gebaeude` = ohne Masten | Phase 3 behalten; Mast-Modi nur wenn Nutzer will |
| Mengen | `metrics.js` analytisch | `Q` aus Geometrie | `metrics.js` erweitern (Kreissegment analytisch oder Raster 5 cm) |
| Kosten | `costs.js` geteilt mit kosten.html | `COST` inline | neue Gruppen in `costs.js` |
| Texturen | PBR/HDRI mit prozeduralem Fallback | nur prozedural | Phase 3 behalten |
| Zentrierung | BBox | fester Ursprung `OFF` | `OFF` übernehmen, `buildingBox()` nur noch für Masslinien |

## 3. Plan in Schritten (je ein Commit, danach Gate)

Reihenfolge so gewählt, dass jeder Schritt einzeln lauffähig bleibt.

1. `refactor: fixed site origin` - `OFF` statt BBox-Zentrierung; Baselines neu.
2. `feat: migrate height to clear room height` - `P.rh`, Migration alter Snapshots.
3. `feat: solve stair angle for roof exit` - neuer `stair()` mit `egDir/topDir/Lu`.
4. `feat: round cellar with fixed centre` - Keller, Kellerdecke, Boden-Loch.
5. `feat: segment terrace with floor windows` - Terrasse, 3 Fenster, `mat.win`.
6. `feat: studio interior group` - `studio()` als eigene Gruppe (Innenausbau-Backlog).
7. `feat: overhang glass floor and fixed balcony` - `glassF`, `kr=3`, `onA`.
8. `feat: unified grips, entrance door, lift-slide doors` - `grip`, `entryDoor`, `slider`.
9. `feat: second cube camera for roof cylinder`.
10. `feat: access road, gravel, ev and charger` - inkl. Waldkorridor.
11. `feat: pond with waterfall`.
12. `feat: extend metrics and costs` - Flächenübersicht, neue Kostengruppen in `costs.js`.
13. `feat: sidebar with tabs, editable name, json export/import` - inkl. Blob-Fallback.
14. `test: presets zufahrt, studio, terrasse-klar` + Baselines.
15. `feat: planning tab` (Stand 2026-12-21 im Artifact, siehe docs/PHASE-5.md Abschnitt 4c):
    Score, Missionen, Abzeichen, Sonnenstudie, Energie, Bewilligungs-Check, Varianten, Bauherren-Reise,
    Exporte (PNG, PDF, SVG, DXF als ZIP, CSV) und Begehung. Logik aus `src/js/score.js`,
    `src/js/sun.js` und `src/js/planexport.js` importieren, nicht aus dem Artifact kopieren;
    `planung.js` (Karte, Bauzonen) als zweiten Einstieg im Planung-Tab verlinken.
16. `docs: sync phase 4 documentation`, danach `chore: remove artifact reference`.

Nach jedem Schritt: `python3 tools/shot.py` (Baselines bei gewollter Bildänderung
in eigenem Commit `test: update baselines for ...`) und
`python3 tools/artifact-smoke.py` als Vergleich.

## 4. Offen beim Nutzer
- Akustik Studio im Rundraum (Fachplanung).
- Statik: Auskragung 2.25 m mit Glasboden, Bodenfenster begehbar (Verbundglas).
- Auftritt 21.2 cm oder Treppe Ø 2.0 m (dann 0.3 m Rest zum Geländer).
