# Haustechnik (typische Maße der Anlagenteile)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen.** Belegt sind nur die Victron-MultiPlus-Maße; alle übrigen
Volumina (Druckbehälter, Wasseraufbereitung, Batteriespeicher, Verteiler,
Kleinkläranlage) bleiben explizit gekennzeichnete Annahmen, da die Herstellerseiten in
der Research-Umgebung nicht erreichbar oder ihre Maße nicht extrahierbar waren.

## Masse und Kennwerte

| Anlagenteil | Masse/Kennwerte | Quelle |
|---|---|---|
| Victron MultiPlus 12/24/48 V, 800 VA-20 kVA (Wechselrichter/Ladegerät) | Compact 12/800/35-16: 375×214×110 mm, 10 kg; 24/3000/70-16: 362×258×218 mm, 18 kg; 48/5000/70-100: 444×328×240 mm, 30 kg; 48/20k/250-100: 616×422×357 mm, 80 kg | https://www.victronenergy.com/inverters-chargers/multiplus-12v-24v-48v-800va-3kva |
| Victron Datenblatt MultiPlus 800VA-5kVA (auf Produktseite verlinkt, nicht geladen) | PDF | https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-inverter-charger-800VA-5kVA-EN-.pdf |
| Victron Maßzeichnung MultiPlus 48V20k (auf Produktseite verlinkt, nicht geladen) | PDF | https://www.victronenergy.com/upload/documents/DimensionDrawing-MultiPlus-48V20k.pdf |
| BWT Enthärtungsanlagen (Wasseraufbereitung) | nur Kategorieseite, Maße auf Detailseiten nicht abgerufen | https://www.bwt.com/de-de/produkte-fuer-zuhause/bestes-wasser-im-haus/enthaertungsanlagen/ |
| BWT UV-Desinfektion | nur Kategorieseite | https://www.bwt.com/de-de/produkte-fuer-zuhause/bestes-wasser-im-haus/uv-desinfektion/ |
| BWT Trinkwasserfilter | nur Kategorieseite | https://www.bwt.com/de-de/produkte-fuer-zuhause/bestes-wasser-im-haus/trinkwasserfilter/ |
| Druckbehälter (Trinkwasser-Druckspeicher/Membranausdehnungsgefäß) | offen: reflex.de/flamco.com ohne ø×H-Angabe, reflex-winkelmann.com Timeout, watts.com 403, calorgas.ch nicht erreichbar | siehe Offen |
| Batteriespeicher (LiFePO4) | offen: pylontech.com ist aktuell eine koreanische HVAC-Firma; dyness-energy.com, basen.com, seplos-battery.com, eg4power.com, ltimesolar.com, ampere-time.com nicht erreichbar; sokbattery.com erreichbar (200), Datenblatt-Maße nicht abgerufen | siehe Offen |
| Verteiler (Wechselstrom-Unterverteiler) | offen: hager.de erreichbar, Modulliste/Einbaubreite nicht abgerufen | siehe Offen |
| Kleinkläranlage (Belebungsanlage EFH) | offen: narah.de nur Domain-Parking; umwelt-tec.de, envipuro.de, biotec-umwelttechnik.de, kleinklaeranlagen24.de, utsch.de nicht erreichbar; atu.de 403; sewt.de, herculessan.de tot | siehe Offen |

## Assets

Keine. Die Anlagenteile werden als parametrische Volumina geführt.

## 3D-Umsetzungsnotiz

Im Technikkeller (siehe keller.md) erscheinen die Anlagenteile als beschriftete
Volumen-Quader: Das belegte Victron-Maß (z. B. 444×328×240 mm für den 48/5000) dient als
Referenzvolumen für den Wechselrichter, alle übrigen Kisten tragen im Beleg den Vermerk
"Annahme, keine Herstellermaß". Die Genauigkeit der Anlagengrößen ist damit bewusst
begrenzt und im UI nicht als Normmaß ausgegeben.

## Offen

- Druckbehälter, Batteriespeicher, Verteiler, Kleinkläranlage: keine Maßblatt-Angabe
  belegbar (Details siehe Tabelle).
- BWT: konkrete Maße (H/ø in mm) erst auf den nicht abgerufenen Detailseiten.
- Victron-Datenblatt und Maßzeichnung: nur als verlinkte PDFs vorhanden, nicht in das Repo
  geladen (Regel: keine Downloads).