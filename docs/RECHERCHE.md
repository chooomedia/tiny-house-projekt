# Recherche Tiny House Schweiz (Stand Dezember 2026)

Keine Rechts- oder Finanzberatung. Verbindlich sind Gemeinde und kantonale Ämter.

## Recht
- **Wald:** Rodungen sind verboten (Art. 5 WaG). Wohnen im Wald ist nicht bewilligungsfähig. Teilung von Wald braucht eine kantonale Bewilligung (Art. 25 WaG). https://www.lexfind.ch/tolv/249820/de
- **Bauzone:** Tiny House grundsätzlich nur in der Bauzone (Gutachten Law Clinic Uni Luzern). Autark möglich. https://dev01.unilu.ch/fileadmin/user_upload/Gutachten_Law_Clinic_-_Team_Tiny_Houses.pdf
- **Erschliessung:** Art. 19/22 RPG - Zufahrt, Wasser, Energie, Abwasser müssen anschliessbar sein. Ob Brunnen + PV genügen, entscheidet die Gemeinde (Bauvoranfrage!). Kanton BE formuliert offener ("Einrichtungen ... bestehen").
- **Zweitwohnungen:** Gemeinden mit > 20 % Zweitwohnungen: keine neuen Zweitwohnungen (ZWG). 337 Gemeinden betroffen, v.a. Berner Oberland, Wallis, Graubünden.
- **Brunnen/Bohrung:** gewässerschutzrechtlich bewilligungspflichtig (z.B. VS immer, SO Sondierung Grundgebühr CHF 250).
- **Elektro:** Sicherheitsnachweis nach NIV durch kontrollberechtigte Person für fest angeschlossene Installationen.
- **Waldabstand:** z.B. ZH 30 m ohne Waldabstandslinie, < 15 m forstrechtliche Bewilligung.
- **Geländer:** ab 1 m Absturzhöhe mind. 100 cm (SIA 358, Suva). https://www.suva.ch/Gelaender
- **Spindeltreppe (Best Practice):** Ø ab 180 cm (Stahl), Laufbreite ≥ 80 cm, Auftritt Lauflinie ≥ 23 cm, Schrittmass 2s + a = 59-65 cm.

## Kosten-Richtwerte
- Wald: CHF 0.50-5.00/m², Median ZH 2021 CHF 2.10/m².
- Land ausserhalb Baugebiet BL 2025: Ø CHF 4/m². Wohnbauland BL 2025: Ø CHF 1'430/m².
- Günstige Gemeinden BL (Ø 2023/2025): Titterten 310, Lampenberg 361, Eptingen 369 CHF/m².
- Kantone (RealAdvisor 2026): Jura 150 (vermutlich alt), Wallis 540, Solothurn 550, Glarus 560, Freiburg 620, Bern 760, Luzern 1'160.
- Import: Einfuhr-MWST 8.1 % auf Zollwert inkl. Fracht. Industriezölle seit 2024 aufgehoben (Tarif auf tares.ch prüfen).
- Kostenrechner-Startwerte (meist Annahmen): Total ca. CHF 168'000 inkl. 15 % Reserve.

## Finanzierung
- Budget 150'000 EUR ≈ CHF 139'500 (Kurs ~0.93, Dez. 2026).
- 240 Monate: 1 % p.a. = EUR 689.84/Monat; 5 % = CHF 921; 7 % = CHF 1'082; 9.95 % = CHF 1'342.
- Bank-Barkredite meist max. 84 Monate. KKG gilt nur CHF 500-80'000; Höchstzins Barkredit 2026: 10 %.
- Bei privatem Darlehen: schriftlicher Vertrag, Währungsrisiko EUR/CHF regeln.

## Offene Datenquellen
- Bauzonen CH: `https://api3.geo.admin.ch/rest/services/api/MapServer/ch.are.bauzonen` / Karte `https://map.geo.admin.ch/?layers=ch.are.bauzonen`
- Gemeindetypen: `ch.are.gemeindetypen`
- ÖREB-Kataster (Webservice GetEGRID, GetExtractById): https://www.cadastre.ch/oereb
- Baulandpreise ZH (CSV): https://www.web.statistik.zh.ch/ogd/data/KANTON_ZUERICH_199.csv
- Baulandpreise BL pro Gemeinde seit 1979 (CSV/JSON, Opendatasoft API): https://data.bl.ch/api/v2/catalog/datasets/12070/exports/csv?use_labels=true
- Baulandangebote Gemeinden LU (echte Parzellen): opendata.swiss Datensatz `baulandangebot`, Kontakt raumdatenpool@lu.ch
- Thurgau: Statistik seit 2025 eingestellt.
- Inserate-Portale (Homegate, ImmoScout24): keine öffentliche API bekannt, Scraping widerspricht in der Regel den AGB.

## Idee für Automatisierung (n8n)
Parzelle/Adresse → geo.admin Suche → Bauzone + Gemeindetyp → ÖREB-Auszug → Bodenpreis-Lookup (ZH/BL CSV) → Ampel im Kostenrechner.
