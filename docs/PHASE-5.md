# Phase 5 - Planungswerkzeuge, Projekt-Score, Kredit- und Grundstücks-Modal

Stand 2026-12-21. Start erst nach Abschluss von Phase 4 (docs/PHASE-4.md). Ausnahme: reine
Rechen-Module ohne UI liegen schon vor (Abschnitt 4), sie berühren keine Phase-4-Datei.

Kein WebXR (Nutzer-Entscheid 2026-12-21).

## 1. Ziele

1. Planungswerkzeuge: Sonnenstand und Schatten, Energiebilanz, Finanzierung, Bewilligungs-Check,
   Variantenvergleich, Grundrisse als PDF/DXF, Mengenliste als Excel, Begehung in Ich-Perspektive.
2. Projekt-Score als Spiel-Gerüst (Abschnitt 3), alles offen gerechnet, Annahmen markiert.
3. Modal im Look der Seitenleiste mit weichgezeichnetem Hintergrund für Kredit und Grundstück.

## 2. Offene Entscheide (Vorgabe gilt, bis der Nutzer anders entscheidet)

| Nr | Frage | Vorgabe |
|---|---|---|
| E1 | Kredit: Hypothek über UBS key4 oder nur lokaler Rechner? | Lokaler Rechner. key4-Registrierung am 2026-12-21 nicht möglich (Portal: "Server error. Unable to send request"), später erneut versuchen |
| E2 | n8n-Instanz des Nutzers als Proxy für den API-Schlüssel? | Vertrag (Abschnitt 5.3) definieren, nichts deployen |
| E3 | Grundstücks-Finder: nur Schweiz oder auch Deutschland? | Zuerst Schweiz (geo.admin), Deutschland (BORIS) als eigener Schritt |
| E4 | Inserate von Portalen? | Keine. Kein Scraping (Nutzungsbedingungen) |
| E5 | Budget-Ziel im Score | CHF 139'500 (Kreditbetrag aus dem Chat), im UI änderbar |
| E6 | Tonalität Spielelemente | Sachlich: Anzeigen und Missionen, Abzeichen dezent |

## 3. Spielelemente (mit Planungsnutzen)

- **Projekt-Score**, immer sichtbar in der Seitenleiste, vier Anzeigen:
  Budget (Kosten gegen Ziel E5), Autarkie (Strom und Wasser aus eigener Quelle), Wohnqualität
  (Fläche, Tageslicht, Aussenraum), Bewilligungsrisiko (Ampel aus Höhe, Abständen, Zone).
  Jede Anzeige zeigt auf Klick die Rechnung und die Annahmen.
- **Missionen**: echte Planungsaufgaben, z.B. "unter CHF 400'000 mit mindestens 70 % Autarkie",
  "volle Sonne auf der Terrasse am 21. Juni um 18 Uhr", "ohne Ausnahmebewilligung".
- **Bauherren-Reise**: die 14 Schritte des Vorgangsmodells aus kosten.html als Fortschrittspfad mit
  Checkliste und Quellenlinks, Fortschritt in localStorage (try/catch).
- **Entdecken**: 10 Hotspots mit Fachwissen bei der Begehung (Lärche, SIA 358, Akustik Rundraum ...).
- **Abzeichen**: 8-10, nur für echtes Ausprobieren, keine Push-Meldungen, keine Dark Patterns.
- **Teilen**: Konfiguration als JSON/Link mit Score-Karte als Bild. Keine Rangliste (E6).

## 4. Bereits umgesetzt (reine Module, getestet mit `npm test`)

| Datei | Inhalt | Tests |
|---|---|---|
| `src/js/finance.js` | `annuity`, `flatTotal`, `schedule`, `summary` | tests/finance.test.mjs: 689.84 und 631.25 für 150'000 über 240 Monate (Werte aus dem Chat) |
| `src/js/sun.js` | `sunPosition(date,lat,lon)` nach NOAA/Meeus, `sunVector(az,el,northDeg)` | tests/sun.test.mjs: Mittagshöhe = 90 - Breite + Deklination, Ost/West, Vektorlänge |
| `src/js/geoadmin.js` | `search`, `zonesAt`, `zoneStatus` gegen api3.geo.admin.ch | tests/geoadmin.test.mjs mit Antworten nach realen Abfragen vom 2026-12-21 |

Geprüft gegen die Live-API (2026-12-21): Suche "Greppen" liefert `attrs.x` = Nord 1212204,
`attrs.y` = Ost 2675355 (LV95), `lat` 47.0566, `lon` 8.4305. Identify auf `ch.are.bauzonen` an
diesem Punkt (Toleranz > 0 nötig, mit `mapExtent`/`imageDisplay`) liefert u.a. Wohnzonen (Code 11)
und Mischzonen (Code 13) mit `kt_kz`, `bfs_no`, `flaeche`.

## 4b. Umgesetzt: Modal, Schritte 1-3 (2026-12-21)

- `src/js/planung.js`: `openPlanning({ tab, amount, trigger })`, eigenständig mit `.pl-`-Styles.
  `<dialog>`/`showModal()`, `::backdrop` mit Blur (Fallback Abdunklung), Tabs mit Pfeiltasten,
  Esc und Klick auf den Hintergrund schliessen, Fokus zurück, mobil Vollbild, 44 px Ziele.
- Finanzierung: Annuität oder Pauschalzins, Zins als Annahme markiert (Default 2 %), Laufzeit
  1-40 Jahre, Tilgungsplan nach Jahren.
- Grundstück: Suche (`search`, 250 ms Debounce, AbortController), Karte MapLibre GL 6.23.0
  (lazy, BSD-3) mit WMTS Landeskarte + `ch.are.bauzonen`, Kartenklick über `wgs84ToLv95`
  (swisstopo-Näherung) nach `zonesAt`, Ampel aus `zoneStatus`. Fällt die Karte aus, bleiben
  Suche und Zonen-Check nutzbar.
- `src/planung.html`: Demo-Seite (Betrag vorbelegt aus `calc(D).tot`), `?open=fin|plot`.
- `tools/planung-smoke.py` / `npm run smoke:planung`: geo.admin gemockt, Kacheln blockiert.
- Noch offen: Einbindung in `index.html` (Importmap-Eintrag `maplibre-gl`, CSS-Link, Knopf in der
  Seitenleiste) erst nach Phase 4. Kachel-Darstellung live nur lokal prüfbar (Sandbox ohne WMTS).

## 4c. Umgesetzt im Artifact: Planung-Tab (2026-12-21)

Referenz: `src/artifact.html` (= claude.ai-Artifact). Reine Logik zusätzlich als Module mit Tests:
`src/js/score.js` (Ortszeit, Energie, Bewilligung, Score) und `src/js/planexport.js` (SVG, DXF, PDF, ZIP),
`tests/plan.test.mjs`.

- Sonnenstudie: Datum, Uhrzeit (4-22 Uhr), Nordrichtung (Annahme), Standort Greppen LU als Beispiel.
  Sonnenstand nach `sun.js`, MEZ/MESZ nach EU-Regel. Unter 10° Elevation Abendlicht, unter -1° Nacht.
  Besonnung der Terrasse per Raycast gegen Haus und Wald.
- Energie: kWp aus PV-Fläche (200 W/m², Annahme) × 950 kWh/kWp (BFE, KEV-Annahme gute Anlagen),
  Verbrauch als Annahme (2500 kWh). Nur Jahresbilanz: PVGIS-Monatswerte waren nicht abrufbar
  (robots.txt), Winterlücke und Speicher sind nicht abgebildet.
- Score: Budget, Autarkie, Wohnqualität, Bewilligung; Rechnung im Tooltip, Zielwerte als Annahmen.
- Missionen (6), Abzeichen (10), Bauherren-Reise (14 Schritte aus kosten.html), Fortschritt in
  localStorage und Snapshot.
- Bewilligungs-Check: Bauzone (ja/unklar/nein/Wald) + max. Höhe + max. Grundfläche als Eingabe
  der Gemeindewerte. Hinweise: Wald nach Waldgesetz Art. 5 (Rodungsverbot), ausserhalb der
  Bauzone nach RPG Art. 24 (Ausnahmebewilligung).
- Varianten: bis 8, gespeichert als Export-JSON plus Kennzahlen, Vergleichstabelle, Laden.
- Exporte über `claude.use('downloads')`: PNG, PDF (A4 quer 1:100), SVG, DXF (in ZIP, weil `.dxf`
  nicht auf der Download-Liste der Plattform steht), CSV (UTF-8 mit BOM, `;`). XLSX nicht umgesetzt.
- Begehung: Ich-Perspektive, Ebenen Aussen/EG/OG/Dach/Keller, Pfeiltasten/WASD, Ziehen zum Umschauen,
  Infopunkte mit Projektwissen (Annahmen gekennzeichnet). Keine Kollision mit Wänden.
- Nicht im Artifact: Karte und Bauzonen (CSP ohne externe Abrufe), dafür `planung.js`.
- Offen: Step 12 (Bankangebot via n8n) bis key4 erreichbar ist.

## 5. Modal: Kredit und Grundstück

### 5.1 UX-Vorgaben
- Gleicher Look wie die Seitenleiste (`.box`, `--glass`, `--line`, Archivo), Hintergrund
  `backdrop-filter: blur(...)` plus Abdunklung; ohne Unterstützung nur Abdunklung.
- `<dialog>` mit `showModal()`: Fokus bleibt im Modal, Esc schliesst, Fokus zurück auf den Auslöser,
  `aria-labelledby`. Mobil Vollbild-Sheet. Touch-Ziele 44 px, `prefers-reduced-motion` ohne Animation.
- Zwei Tabs: "Finanzierung" und "Grundstück". Ein Weg zurück zur 3D-Ansicht ist immer sichtbar.
- Jede externe Zahl mit Quelle und Abrufzeit; Annahmen als "Annahme" markiert.

### 5.2 Finanzierung
- Lokaler Rechner (finance.js): Betrag aus der Kostensumme vorbelegt, Zins, Laufzeit, Modus
  Annuität/pauschal, Monatsrate, Gesamtzins, Tilgungsplan einklappbar.
- Optional "Indikatives Angebot" (E1): UBS key4 Mortgage Offer API, nur Test-Zugang, nur Testdaten.
  - Quelle: developer.ubs.com, "Mortgage Offer API" (indikativ, unverbindlich); Test-Schlüssel über
    Registrierung im Developer-Portal; Produktivbetrieb nur als Partner.
  - Stand 2026-12-21: die key4-Rechner auf ubs.com melden "currently offline". Vor dem Bau prüfen.
  - Hypothek setzt Bauland voraus (kein Waldgrundstück).
- Keine Schlüssel im Browser. Kein Versand echter Personendaten im Test.

### 5.3 Proxy-Vertrag (n8n, E2)
- `POST {N8N_URL}/webhook/tinyhouse-mortgage-offer`, JSON-Body nur mit Objekt- und
  Finanzierungsdaten (Kaufpreis, Eigenmittel, Einkommen als Zahl, Kanton), ohne Namen/Adresse.
- n8n hält den Subscription-Key, ruft die UBS-API auf und gibt nur die indikativen Konditionen
  zurück. CORS nur für die eigene Domain. Rate-Limit im Workflow.
- Die Seite liest `N8N_URL` aus einer lokalen, nicht eingecheckten Konfiguration; fehlt sie,
  bleibt der Knopf ausgeblendet.

### 5.4 Grundstück (E3)
- Karte: MapLibre GL (npm, gepinnt) mit WMTS-Kacheln von geo.admin (Landeskarte/Luftbild) und der
  Ebene `ch.are.bauzonen`. Quellenangabe sichtbar (ATTRIBUTION in geoadmin.js).
- Suche (Ort, PLZ, Adresse, Parzelle) über `search()`, Klick auf die Karte über `zonesAt()`,
  Ampel über `zoneStatus()` mit Hinweis "keine Rechtsauskunft, Zonenplan der Gemeinde massgebend".
- Daten der amtlichen Vermessung: kommerzielle Nutzung braucht Erlaubnis des Datenhalters.
- Deutschland später: Bodenrichtwerte BORIS je Bundesland als WMS (z.B. NRW, Lizenz dl-de/zero-2-0).
- Österreich: noch nicht recherchiert.

## 6. Schritte (je ein Commit, danach Gate + `npm test`)

1. `feat: modal shell with blurred backdrop` (dialog, Tabs, Fokus, mobil)
2. `feat: financing tab with local calculator` (finance.js, Werte aus costs.js)
3. `feat: plot finder with geoadmin search and building zones` (MapLibre, geoadmin.js)
4. `feat: sun position and shadow study` (sun.js an das DirectionalLight, Datum/Uhrzeit-Regler, Nordrichtung als Parameter, Annahme)
5. `feat: energy balance` (PV-Ertrag aus PVGIS einmalig als Daten-Datei mit Quelle und Datum)
6. `feat: project score and missions`
7. `feat: builder journey from process model`
8. `feat: permit check overlays` (Grenzwerte als Nutzereingabe je Gemeinde)
9. `feat: variant comparison`
10. `feat: floor plans pdf/dxf and quantity list xlsx`
11. `feat: first-person walkthrough with hotspots and badges`
12. `feat: optional mortgage offer via n8n proxy` (nur nach E1/E2)
13. `docs: sync phase 5 documentation`

Netzwerk-Abhängigkeiten im Gate: geo.admin und UBS in Tests immer mit festen Antworten (fetchImpl),
das Gate bleibt offline-fähig.

## 7. Quellen
- UBS Developer Portal, Mortgage Offer API: https://developer.ubs.com/custom-product-page/mortgage-offer-api
- UBS key4 für Partner: https://developer.ubs.com/key4
- GeoAdmin REST-Services: https://api.geo.admin.ch/services/sdiservices.html
- Bauzonen Schweiz (harmonisiert): https://opendata.swiss/de/dataset/bauzonen-schweiz-harmonisiert
- BORIS-NRW (WMS, dl-de/zero-2-0): https://ckan.open.nrw.de/dataset/bodenrichtwerte-nrw-geo-nrw
- NOAA Solar Calculator (Formeln nach Meeus): https://gml.noaa.gov/grad/solcalc/
