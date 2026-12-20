# Lärche (Fassade und Dielen)

Stand: 2026-12-20. Reine Recherche, keine Umsetzung.

## Entscheidung

**Parametrisch bauen.** Eine CC0-Lärchen-Textur existiert bei Poly Haven und ambientCG
nicht (offizielle Suche jeweils 0 Treffer für `larch`/`larix`). Fassade und Dielen bleiben
daher bei den bereits geladenen Maps; die warme Lärchen-Tönung erfolgt über
`material.color` als dokumentierte Annahme. Die drei CC0-Kandidaten unten stehen nur als
Vergleichstabelle und werden nicht heruntergeladen.

Beschluss (2026-12-20, Nutzer): CC0-Holz-Maps (Normal/Roughness) als Basis verwenden,
warme Lärchen-Tönung als dokumentierte Annahme. Dielenbreite massstäblich ableiten,
Dielen in Längsrichtung der Fläche verlegen. Die Kandidaten bleiben Vergleichstabelle.

## Masse und Kennwerte

| Angabe | Wert | Quelle |
|---|---|---|
| CC0-Lärche bei Poly Haven | 0 Treffer (`larch`, `larix`) | https://api.polyhaven.com/assets?type=textures |
| CC0-Lärche bei ambientCG | 0 Treffer (`larch`, `larix`) | https://ambientcg.com/hx/asset-list?q=larch |
| Kandidat Weathered Plank Siding, Diffuse 1k / 2k | 567'956 B / 2'362'951 B | https://api.polyhaven.com/files/weathered_plank_siding, Seite: https://polyhaven.com/a/weathered_plank_siding |
| Kandidat Wood Floor Deck, Diffuse 1k / 2k | 925'789 B / 3'804'436 B | https://api.polyhaven.com/files/wood_floor_deck, Seite: https://polyhaven.com/a/wood_floor_deck |
| Kandidat Exterior Wall Cladding, Diffuse 1k / 2k | 422'601 B / 1'777'702 B | https://api.polyhaven.com/files/exterior_wall_cladding, Seite: https://polyhaven.com/a/exterior_wall_cladding |
| Maps je Kandidat | AO, Diffuse, Displacement, nor_dx, nor_gl, Rough; 1k-8k (Cladding zusätzlich 16k) | https://polyhaven.com/a/exterior_wall_cladding |
| Lizenz Poly Haven | "Our assets are all licensed as CC0"; "You do not need to give credit or attribution when using them (although it is appreciated)." | https://polyhaven.com/license |
| Lizenz ambientCG | "Creative Commons CC0 1.0 Universal License"; "You don't need to give credit" | https://docs.ambientcg.com/license/ |
| Repo: mat.clad roughness 0.85, mat.deck 0.8, mat.floorX 0.55; metalness und color nie gesetzt | - | src/js/materials.js |
| Repo: Repeat geladener PBR-Sets: clad (4,1), deck (3,3), floorX (0.6,0.6) | - | src/js/assets.js |
| Lärchen-Brettdimension (Breite/Stärke außen) | nicht belegbar | siehe Offen |

## Assets (Kandidaten, nur Vergleich)

| id (Schema assets.json) | Datei | Quelle | Lizenz (Originalseite) | Auflösung/Größe | Polygonzahl |
|---|---|---|---|---|---|
| tex/clad_alt | tex/clad_alt/{diffuse,roughness,normal}.jpg | https://polyhaven.com/a/exterior_wall_cladding | CC0, https://polyhaven.com/license | 1k: Diffuse 422'601 B, Rough 139'063 B, Normal (GL) 898'524 B | - |
| tex/deck_alt | tex/deck_alt/{diffuse,roughness,normal}.jpg | https://polyhaven.com/a/wood_floor_deck | CC0, https://polyhaven.com/license | 1k: Diffuse 925'789 B, Rough 658'448 B, Normal (GL) 665'094 B | - |
| tex/fassade_alt | tex/fassade_alt/{diffuse,roughness,normal}.jpg | https://polyhaven.com/a/weathered_plank_siding | CC0, https://polyhaven.com/license | 1k: Diffuse 567'956 B, Rough 381'425 B, Normal (GL) 609'905 B | - |

Lizenzwortlaut Originalseite (Poly Haven): "Our assets are all licensed as CC0" und
"You do not need to give credit or attribution when using them (although it is
appreciated)." (https://polyhaven.com/license). Die Kandidaten bleiben vorerst außerhalb von
`src/assets/assets.json`.

## 3D-Umsetzungsnotiz

Gebaut wird weiter über `mat.clad` (Fassade, vertikale Bohlen-Map) und `mat.deck`
(Terrasse, horizontale Bohlen-Map) aus `src/js/materials.js`. Die Lärchen-Optik entsteht
über eine warme Tönung von `material.color` (Multiplikator auf die Diffuse-Map) plus
annehmbare Roughness-Anpassung; der Wert ist eine Annahme, keine Herstellerangabe, und
wird im UI/Beleg als solche gekennzeichnet. Ein späterer Asset-Vergleich gegen die
drei Kandidaten oben würde nur die Maps tauschen, Geometrie und Repeat bleiben gleich.

## Offen

- Lärchen-Dielenbreite und -stärke für Außenbereich: nicht belegbar. Suchmaschinen und
  Baumärkte in der Research-Umgebung blockiert (Captcha/JS-Challenge/DNS); Holz Zollhaus
  listet Lärche nur als Staketen ohne mm (https://holzzollhaus.ch/sortiment/);
  waldwissen.net (https://www.waldwissen.net/de/lebensraum-wald/baeume-und-waldpflanzen/nadelbaeume/die-laerche)
  und holz-experten.com (https://holz-experten.com/laerche/) ohne Brettdimensionen.
- cc0textures und ShareTextures: nicht geprüft, Lizenz dort nicht von Originalseite belegt.
- Tönungs- und Roughness-Werte: Annahme, keine Quellenzahl.