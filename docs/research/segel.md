# Segel (mastlose Befestigung)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen.** Die reale Hardware (Sonnenmax, Golle) dient als Referenz für
Geometrie und Lastwerte; ein balkonspezifisches Befestigungssystem ist nicht belegbar.
Die Segel-Ecken und die Terrassen-/Balkonkante bekommen kleine Befestigungsgeometrie
(Augplatte, Karabiner, Wantenspanner, Bodenhülse) statt externer Assets.

## Masse und Kennwerte

| Bauteil | Masse/Kennwerte | Quelle |
|---|---|---|
| Sonnenmax Augplatte / Wandmontageplatte | Edelstahl 1.4301 (V2A), poliert, 100×60 mm, Lochabstände 80×40 mm, Bohrungen Ø6 mm gesenkt, Befestigung mit 4 Schrauben (nicht enthalten), für Mauerwerk/Hauswände; keine Lastangabe auf der Seite | https://www.sonnenmax.de/sonnensegel-wantenspanner/ |
| Sonnenmax Karabinerhaken (Öse zu Augplatte) | Edelstahl 1.4301, 80 mm, Material-Ø8 mm, Arbeitslast 200 kg, Mindestbruchlast 7,8 kN | https://www.sonnenmax.de/sonnensegel-wantenspanner/ |
| Sonnenmax Wantenspanner SW10077 | Edelstahl 1.4301 (V2A), Gesamtlänge 185 mm, einstellbar 170-250 mm, Gewinde M8, Arbeitslast 355 kg, Zug-/Bruchlast 1400 kg; Empfehlung 2 Ecken pro Segel, bei größeren Abständen Spanngurte | https://www.sonnenmax.de/sonnensegel-wantenspanner/ |
| Sonnenmax Edelstahlmasten V2A mit Bodenhülse | rund, 60×2 mm Querschnitt, stufenlos verstellbarer Justierring, 50 cm Bodenhülse aus Aluminium mit 10-Grad-Schnitt (Einbetonierung); Höhen 250 cm (ca. 2 m über Boden), 300 cm (ca. 2,5 m), 350 cm (ca. 3 m); keine Lastangaben für Masten/Bodenhülsen | https://www.sonnenmax.de/sonnensegel-wantenspanner/ |
| Sonnenmax Segelöse | Edelstahlösen Innendurchmesser 10 mm, Kantenabstand Ösenmitte 14 mm, Quetschung mittig zum Saum bei 28 mm | https://www.sonnenmax.de/sonnensegel-nach-mass/ |
| Sonnenmax Montagehöhe | empfohlen 2,70-3,50 m; Verankerungsplatten in unterschiedlichen Höhen für Regenablauf; Gefälle von Hauswand zum Garten; Spannstrecken über 50 cm unkritisch; horizontaler Abstand Wand (Segelkante zu Fassade) nicht belegt | https://www.sonnenmax.de/sonnensegel-nach-mass/ |
| Golle Zelte & Planen GmbH (sonnensegel.de, Plauen) | Wandhalter generisch (kein Typ), bündig via Keder-Segel + Schienensystem; Hinweis auf Wärme-/Kältebrücken bei gedämmten Fassaden; Abspannung via Ratschengurte oder Wantenspanner, bei langen Wegen Drahtseilabhängungen "in verzinkter oder Edelstahlausführung" (keine Stahlsorte); keine Lasten, keine Werkstoffangabe | https://sonnensegel.de/befestigungen, https://sonnensegel.de/haltesysteme/ |
| RUD Anschlagpunkte | Industrie-Hebe-/Anschlagpunkte: schraubbare Anschlagpunkte mit Tragfähigkeiten bis 250 t, Schweißvarianten bis 100 t WLL, Bruchlast 4-5× WLL, 100 % rissgeprüft; keine kN-Tabelle für Außen/Segel, keine V2A/V4A-Angabe auf der Kategorie-Seite | https://www.rud.com/produkte-services/anschlag-und-zurrmittel/anschlagpunkte |

## Assets

Keine. Befestigungsteile werden parametrisch als kleine Geometrien gebaut.

## 3D-Umsetzungsnotiz

An den beiden freien Segel-Ecken (Terrassenkante x=7.3) und am Hauswand-Anker erscheinen
Augplatte (100×60 mm), Karabiner und Wantenspanner als minimale Geometrie; die
Bodenhülse als kurzer Zylinder an der Terrassenkante. Die vorhandene `sailMesh()`-Logik
in `src/js/house.js` bleibt unverändert, nur die Ankerpunkte bekommen Hardware-Details.
Die Sonnenmax-Lastwerte (200 kg / 7,8 kN Karabiner, 355/1400 kg Wantenspanner) stehen als
dokumentierte Referenzwerte in der Doku, nicht im UI.

**Nachtrag Phase 3 (A2):** Masten und Bodenhülsen wurden entfernt. Anker jetzt:
Deckanker Terrassenecke (bündig im Deck), Balkonboden 1. OG und OG-Dachkante;
Augplatte/Karabiner/Wantenspanner bleiben an allen drei Ecken (segel.md-Masse).
Die statische Anbindung ist vom Bauingenieur zu bestätigen.

## Offen

- Arbeitslast/Bruchlast für Wandhalterungen und Bodenhülsen: nur Wantenspanner
  (355/1400 kg) und Karabiner (200 kg / 7,8 kN) bei Sonnenmax belegt; Augplatten und
  Bodenhusen ohne Lastangabe auf der Seite.
- V4A (1.4404): kein Produkt belegt, nur V2A (1.4301) und generisch "verzinkt/Edelstahl".
- Balkonspezifische Systeme (Geländerhalterung, Balkonschiene): nicht belegt.
- Einbetontiefe/Frostfreie Tiefe von Bodenhülsen/Erdankern: nicht belegt.
- Horizontale Einbauhöhe/Abstand Wand für die Segelkante: nicht belegt.
- Windlast-Bemessung (z. B. 0,6 kN/m²-Ansatz): nur aus nicht verifizierbaren
  Zusammenfassungen, nicht als Quelle verwendbar.
- CH/AT-Shops mit echten Befestigungsprodukten: nicht belegt (Sonnensegel Vetsch AG ohne
  Befestigungs-Infos, https://www.sonnensegel.ch/; S3 Selection verweigerte den Abruf).
- Kofi (kofi.de ist eine Kaffeerösterei, kofi.ch leitet auf meinradkofmel.ch um),
  Greilinger (TLS-Fehler), Zeltbauer (502/nicht erreichbar), Sunpreme (domain-parked),
  Hilti-Datenblatt: nicht erreichbar oder nicht identifizierbar.