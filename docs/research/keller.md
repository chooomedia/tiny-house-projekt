# Keller (runder Technikkeller)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen.** Der runde Technikkeller wird als Schachtgeometrie geführt.
Wavin TEGRA ist ein Kontrollschacht, kein begehbarer Technikraum: Ø 1250 mm ist dafür
zu klein, die Nennweiten dienen nur als Referenz für Kontrollschächte. Der Keller-Ø
läuft als Parameter; der Default wird aus dem Inhalt abgeleitet (Haustechnik plus
weitergeführte Spindeltreppe plus Bewegungsfläche) und als ANNAHME markiert.

Beschluss (2026-12-20, Nutzer): "Weisse Wanne" behalten, als "Option, vom
Bauingenieur zu bestätigen". Bauweise grossformatige Betonfertigteil-Ringe oder Ortbeton
nur mit belegter Quelle nennen, sonst offen.

## Masse und Kennwerte

| Produkt/Begriff | Wert | Quelle |
|---|---|---|
| Wavin TEGRA 1250 PE | Kontrollschacht (kein begehbarer Technikraum; Ø 1250 mm für Technikkeller zu klein), "Großraumschacht mit besonders hohen Anforderungen", Nennweite Ø 1250 mm im Produktnamen (PE) | https://www.wavin.de/de/s/C04_F015_S040/tegra-1250-pe-der-grossraumschacht-mit-besonders-hohen-anforderungen |
| Wavin TEGRA 1000 PP | Kontrollschacht, "Kanalschacht aus Polypropylen", Nennweite Ø 1000 mm im Produktnamen | https://www.wavin.de/de/s/C04_F015_S220/tegra-1000-pp-der-kanalschacht-aus-polypropylen |
| Wavin Schachtkonfigurator | Konfigurator online (Tiefe, Deckel/Luke, Stige, Lüftung: JS-Inhalte, nicht extrahierbar) | https://promo.wavin.com/de-de/schachtkonfigurator |
| "Weisse Wanne" | **Option, vom Bauingenieur zu bestätigen** (Beschluss 2026-12-20). Übliche Bauwesen-Deutung: wasserdichter Beton, Abdichtung durch den Beton selbst statt Außenbahn ("graue Wanne" = Sichtbeton + außenliegende Bahnenabdichtung). Auf seriöser Seite (sia.ch, DIBt, Wikipedia) nicht belegbar | siehe Offen |
| Roth Werke | Produktsuche als JS-App, Datenblätter existieren, aber keine in dieser Recherche verifizierbare Schacht-Produktseite | https://www.roth-werke.de/roth-produktsuche |

## Assets

Keine. Der Schacht wird parametrisch als Geometrie gebaut.

## 3D-Umsetzungsnotiz

Der Technikkeller erscheint als runder Schacht unter dem Hauskern: Zylinder- oder
Rohrgeometrie mit Deckel/Luke und Lüftungsrohr als eigene Kleinteile. Der Durchmesser
läuft als Parameter; der Default wird aus dem Inhalt abgeleitet (Haustechnik plus
weitergeführte Spindeltreppe plus Bewegungsfläche) und als ANNAHME gekennzeichnet. Die
Tiefe ebenfalls als Annahme. Die Wanne bleibt im Modell einfarbig (Beton-Optik), ohne
Abdichtungsdetails; "weisse Wanne" bleibt Option zur Bestätigung durch den
Bauingenieur.

**Nachtrag Phase 3 (A9):** Luke und freistehendes Lüftungsrohr wurden entfernt
(keine surface-Zugänge mehr); die Lüftung läuft als Schlitz in der geschlossenen
Sanitär-Längsseite. Der Keller (Wanne `layers.cellar` + Haustechnik-Volumen in
`layers.tech`, Ø-Regler `P.kel`, lichte Tiefe `KEL_T=2.2` m) existiert nur im
Brücken-Layout, wo die Treppe, die ihn trägt, auch läuft.

## Offen

- Runde Betonfertigteil-Schächte / Kellerschächte aus Betonfertigteilen: kein Hersteller
  in der Recherche verifizierbar (mbcc.de Verbindung nicht herstellbar; rathmann.de leitet
  auf eine Elektrofirma um; betonschacht.de existiert nicht).
- Typische Durchmesser 1,5-3 m, Tiefausbildung: offen.
- Zugang (Schachtdeckel, Luke, Stige): offen.
- Lüftungsrohr (Ø/Gitter): offen.
- Abdichtung (Bahnen, Dichtschlämme, PE-Folie): offen.
- "Weisse Wanne": Quelle der Deutung nicht belegbar (Wikipedia-API blockiert, Internet
  Archive "temporarily offline"); ob "weiss-hart-PVC" eine Bauweise ist: nicht belegt.
- Beworbene Fertigteil-Systeme für runde Technikkeller mit Durchmessern: offen.
- Bauweise grossformatige Betonfertigteil-Ringe oder Ortbeton: ohne belegte Quelle offen.
- Keller-Ø Default: Ableitung aus dem Inhalt (Haustechnik + Spindeltreppen-Verlängerung +
  Bewegungsfläche) ist Annahme, keine Normangabe.