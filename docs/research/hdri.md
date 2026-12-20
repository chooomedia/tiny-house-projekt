# HDRI (Abend und Nacht im Wald)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Externes Asset (Kandidaten).** Das vorhandene `hdri/autumn_forest_02_2k.hdr` bleibt die
Tages-Umgebung. Für Abend und Nacht werden CC0-Kandidaten von Poly Haven vorgemerkt.
Eine Nacht-Wald-Kombination existiert bei Poly Haven und ambientCG nicht; Nacht bleibt
daher eine explicit gekennzeichnete Annäherung (Baum-Silhouetten statt geschlossenem Wald).

## Masse und Kennwerte

Größen sind exakte Bytes der HDR-Datei aus der offiziellen Datei-API
`https://api.polyhaven.com/files/<id>` (die Asset-Seiten zeigen nur 4K-EXR- und 8K-JPG-Größen).

| Kandidat | Zeit/Attribute (Seite) | 1k HDR | 2k HDR | Autor | Quelle |
|---|---|---|---|---|---|
| Sunset Forest | Sunset, Partly Cloudy, Natural light, Low contrast, Summer, Nadelwald, 12 EV | 1'843'297 B | 7'301'510 B | Andreas Mischok | https://polyhaven.com/a/sunset_forest |
| Dark Autumn Forest | Sunset ("low sunrise/sunset light"), Clear, Medium contrast, Autumn, 12 EV | 1'899'638 B | 7'537'076 B | Dimitrios Savva (Foto), Greg Zaal (Processing) | https://polyhaven.com/a/dark_autumn_forest |
| Autumn Forest 04 | Sunset, Clear, High contrast, Autumn, 27 EV | 1'959'488 B | 7'737'715 B | Alexander Scholten | https://polyhaven.com/a/autumn_forest_04 |
| Narrow Moonlit Road | Night, Moon, Stars, Tree (Asphaltstraße, kein Wald), High contrast, 23 EV | 1'727'787 B | 6'957'881 B | Greg Zaal | https://polyhaven.com/a/narrow_moonlit_road |
| Moonlit Golf | Night, Moon, faint Stars, "silhouetted trees", offenes Feld, High contrast, 21 EV | 1'725'527 B | 6'981'963 B | Greg Zaal | https://polyhaven.com/a/moonlit_golf |
| Autumn Forest 02 (vorhanden) | Midday, Overcast, Low contrast, 12 EV | - | 7'595'326 B | Andreas Mischok | https://polyhaven.com/a/autumn_forest_02 |
| Autumn Forest 01 / 03 | Afternoon, Overcast (kein Abend), 16K bzw. 20K | - | 7'562'813 B / 7'553'436 B | Andreas Mischok | https://polyhaven.com/a/autumn_forest_01, https://polyhaven.com/a/autumn_forest_03 |

Lizenzwortlaut Originalseite (Poly Haven): "Our assets are all licensed as CC0" und
"You do not need to give credit or attribution when using them (although it is
appreciated)." (https://polyhaven.com/license). ambientCG gleichwertig:
https://docs.ambientcg.com/license/.

## Assets (Kandidaten)

| id (Schema assets.json) | Datei | Quelle | Lizenz (Originalseite) | Auflösung/Größe | Polygonzahl |
|---|---|---|---|---|---|
| hdri/sunset_forest_2k | hdri/sunset_forest_2k.hdr | https://polyhaven.com/a/sunset_forest | CC0, https://polyhaven.com/license | 2k: 7'301'510 B | - (HDRI) |
| hdri/dark_autumn_forest_2k | hdri/dark_autumn_forest_2k.hdr | https://polyhaven.com/a/dark_autumn_forest | CC0, https://polyhaven.com/license | 2k: 7'537'076 B | - |
| hdri/autumn_forest_04_2k | hdri/autumn_forest_04_2k.hdr | https://polyhaven.com/a/autumn_forest_04 | CC0, https://polyhaven.com/license | 2k: 7'737'715 B | - |
| hdri/moonlit_golf_2k | hdri/moonlit_golf_2k.hdr | https://polyhaven.com/a/moonlit_golf | CC0, https://polyhaven.com/license | 2k: 6'981'963 B | - |

Kandidaten bleiben vorerst außerhalb von `src/assets/assets.json`; ein späterer Download
erfolgt als eigener Schritt mit Manifest-Eintrag (status "candidate") und Audit-Lauf.

## 3D-Umsetzungsnotiz

Der Loader in `src/js/assets.js` (`hdriP`, RGBELoader) lädt aktuell
`hdri/autumn_forest_02_2k.hdr` als `scene.environment`; der Sky-Shader bleibt sichtbarer
Hintergrund. Neue HDRIs folgen demselben Muster: Abend-Kandidaten ersetzen oder ergänzen
die Tages-HDRI, Nacht (moonlit_golf) wird zusammen mit Fog- und Lichtanpassung über
`applyLight()` in `src/js/ui.js` geschaltet und im Beleg als Annahme gekennzeichnet.

## Offen

- Nacht + Wald kombiniert: bei Poly Haven nicht vorhanden (Tag-Abfrage
  https://api.polyhaven.com/assets?type=hdris: 11 Assets mit night/moon, keines davon Wald;
  umgekehrt kein Wald-HDRI mit night-Tag). Bei ambientCG: `q=forest` liefert nur
  DayEnvironment/Backdrop/Bark, `q=night` nur Abendhimmel ohne Wald
  (https://ambientcg.com/hx/asset-list?q=forest, ?q=night).
- "Similar Assets"-Block der autumn_forest_02-Seite: Namen per Seitenabruf nicht
  extrahierbar.
- cc0textures und ShareTextures: nicht geprüft.