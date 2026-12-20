# Treppenaufbau (runder Dachausstieg mit Tür am Spindelaustritt)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen.** Kein verifizierter Hersteller bietet einen runden Fertigaufbau
mit Tür für eine Spindeltreppe um Ø 1,8 m; VELUX führt nur rechteckige Flachdach-
Ausstiegsfenster mit Kuppel-Aufsatz. Der Aufbau wird daher als Attika-Zylinder über dem
bestehenden runden Dachdurchbruch modelliert, die Tür als eigene Geometrie.

## Masse und Kennwerte

| Angabe | Wert | Quelle |
|---|---|---|
| VELUX CXP Flachdach-Ausstiegsfenster (Basiseinheit, manuell, Oberelement KUPPEL ISD) | rechteckig, kein runder Turm; Aufbaumaße/Türmaße auf Seite nicht genannt | https://www.velux.de/fachkunden/produkt-informationen/flachdach-loesungen/dachausstiegs-fenster/cxp |
| VELUX CXU Elektro-Flachdachfenster (Ausstieg und Rauchableitung, ISU/KONVEX-GLAS) | gleiche Produktfamilie, Maße auf Seite nicht genannt | https://www.velux.de/fachkunden/produkt-informationen/flachdach-loesungen/dachausstiegs-fenster/cxu-isu-1093 |
| Produktübersicht Flachdach-Ausstiegsfenster | Overview ohne Maßtabschnitt | https://www.velux.de/fachkunden/produkt-informationen/flachdach-loesungen/dachausstiegs-fenster |
| Keller Treppenbau AG (CH, Treppenstudios Baden-Dättwil, Nyon, Urtenen-Schönbühl, Volketswil) | Spindeltreppe: Holz (Buche, Eiche, Ahorn), Stufen um geschlossenen Kern, Zentral­spindel; Ø, Dachausstieg oder runder Aufbau nicht auf Seite genannt | https://www.treppen.ch/treppentypen/spindeltreppe |
| dachbaustoffe.de Kategorie "Flachdachbelichtung und Ausstiege" | Kategorie existiert, Produkt-/Maßdaten nur per JS-Shop | https://www.dachbaustoffe.de/shop/kategorie/flachdach-dachbelichtung-ausstiege |
| Repo: runder Durchbruch | Öffnung `holeR` im A-Dach und `holeF` im C-Boden, Zentrum `sx=.2+R`, `sz=1.35+R` aus `P.stair` | src/js/house.js, CLAUDE.md |

## Assets

Keine. Empfohlen wird parametrisches Bauen; externe Assets würden nur einen runden Turm
ohne Maßreferenz liefern.

## 3D-Umsetzungsnotiz

Der Aufbau sitzt als Zylinder- oder Lathe-Geometrie über dem bestehenden runden
Dachdurchbruch (`holeR`) und folgt der Modulhöhe aus `P.h`; die Tür erscheint als
zylindrisches Segment oder schmales Rechteck-Loch in der Aufbautenwand. Stufenwerk
bleibt die vorhandene `stair()`-Geometrie aus `src/js/house.js`. Keine externen Assets,
keine Downloads.

## Offen

- Explizite runde Aufbauten/Turmaufbauten mit Tür für Spindeltreppen (Attika-Variante,
  Geländerhöhe, Türbreite/-höhe, Aufbauhöhe): kein verifizierter Hersteller mit
  Maßangaben gefunden.
- VELUX-Ausstiegsfenster: Aufbaumaße und Türmaße nicht auf der Produktseite genannt.
- Keller Treppenbau AG: Durchmesser und Dachanschluss-Lösungen nicht auf der Seite genannt.
- Ob Systeme für Spindeltreppen um Ø 1,8 m rund angeboten werden: offen.