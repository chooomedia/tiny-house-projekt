# Schiebetür (Glas-Schiebesystem mit schmalen Profilen)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen.** Schmales Profil plus großflächiges Glas werden als Geometrie an
Modul C bzw. der Balkontür geführt; die WICSLIDE-Bautiefe dient als Maßreferenz.
Sichtkanten-Breiten der Systeme sind auf den Herstellerseiten nicht belegbar.

## Masse und Kennwerte

| System | Masse/Kennwerte | Quelle |
|---|---|---|
| WICONA WICSLIDE (Schiebesystem, Hydro-Gruppe, DE/CH-Markt) | Bautiefe 65 mm (zweibahnig) / 118 mm (dreibahnig); Füllungsdicken 24/28/32 mm; max. Flügelgewicht 80 kg (Einzelrollen) / 220 kg (Doppelrollen); max. Flügelformat 1500×2500 mm (B×H); Uw bis 1,5 W/(m²K); Sichtkanten-Breite nicht auf Seite | https://www.wicona.com/de-de/professionell/produkte/schiebetueren-wicslide/schiebesystem |
| WICONA WICSLIDE 160 (Hebe-Schiebesystem) | max. Flügelgewicht 400 kg; max. Flügelformat 3200×3400 mm; Bautiefe 160 mm (2-bahnig) / 245 mm (3-bahnig); Uw unter 1,0 W/(m²K); Sichtkante nicht auf Seite | https://www.wicona.com/de-de/professionell/produkte/schiebetueren-wicslide/hebe-schiebesystem |
| Schüco ASE 80.HI TipTronic (Hebe-Schiebe) | max. Flügelgewicht 600 kg; Flügel bewegbar bis 18 m (Fahrweg); 12 Öffnungsarten; Sichtkante/Bauhöhe hinter "Technical information"-Akkordeon/PDFs | https://www.schueco.com/de-en/architects/products/sliding-systems/sliding-and-lift-sliding-systems-/ase-80-hi-tiptronic |
| Weitere Schüco-Systeme (Sitemap-Fund, ohne abgerufene Maße) | ASS 39 PD.NI, AS-PD 75 Hi Performance Line, ASS 43.48, ASS 32 SC, AS-FD 75/90.HI | https://www.schueco.com/de-en/sitemap.xml |
| Hörmann | kein Wohnhaus-Glas-Schiebesystem im Sortiment (nur T30 Automatik-Schiebetüren im Objektbau) | https://www.hoermann.com/de/produkte/ |
| Hydro | verlinkt nur Marken Sapa/Technal/WICONA, keine Spezifikationen | https://www.hydro.com/de/global/aluminium/industries/baugewerbe/schiebesysteme/ |

## Assets

Keine. Das System wird parametrisch als Profil- und Glasgeometrie gebaut.

## 3D-Umsetzungsnotiz

Die Balkontür in Modul C (Option `door` in `moduleMesh()`, `src/js/house.js`) bekommt ein
schmales Randprofil mit der Bautiefe 65 mm (WICSLIDE-zweibahnig) als Maßreferenz und ein
großflächiges Glasfeld bis 1500×2500 mm. Die vorhandene `mat.glass`-Logik (Spiegel/Klar,
`applyGlass()` in `src/js/materials.js`) bleibt; nur Profil und Flügelteilung kommen als
neue Geometrie dazu.

## Umsetzung (2026-12-20, Phase 2)

In `src/js/house.js` (`moduleMesh`, Option `door`): Randprofil mit Bautiefe 65 mm nach
WICSLIDE-zweibahnig, Glasfüllung 25 mm (innerhalb der referenzierten 24-32 mm),
Mittelsteg als Flügelteilung, Handle in Edelstahl. Abweichung: Die Flügelbreite folgt
dem Glasfeldraster `BAY=1.75` (bei `kr=2`) und liegt damit über der referenzierten
Maximalbreite 1500 mm - Modellmaß aus dem Layout, die Systemmaße bleiben Referenz.

## Offen

- Sichtkanten-Breiten (mm) aller Systeme: offen (hinter technischen Akkordeons/PDFs).
- Schüco technische Daten (Bauhöhe, Sichtkante): offen.
- Hörmann/Hydro: keine relevanten Wohnhaus-Systeme bzw. keine Spezifikationen.