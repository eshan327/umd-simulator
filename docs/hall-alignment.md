# Aligning Symons and Tydings with their Mall doors

Review of 19–20 December 2026 for the fall 2026 reconstruction. Comparison against `962e07f`. The existing Mall thresholds are the controls. Neither entrance moves. The two errors had different causes.

- At Symons the long hall ran east–west across the entrance. The drawing's right edge points north. The long hall belongs to the **east** of a west-facing court.
- At Tydings the model used the plan as if arriving from the south. The working door is **north**, between the two wings. A right turn inside leads west, toward the lecture theatre.

[Symons plates](SYM-alignment.svg) · [Tydings plates](TYD-alignment.svg) · [Room and photo index](photo-study.md) · [Reproduction script](../scripts/hall-study.mjs)

## Symons

[Facilities inventory 076](https://facilities.umd.edu/info-resources/building-inventory/bldg-076) identifies the building and its 2000 renovation. On the authorized G and 1 references, north is page right and west is page top. The south steps reach 1399, 1302 is west, and the stair is west of the lift. From the entrance, follow 13xx east past the 1321 side and turn left into 11xx. On G, 0300 is on the west end of the south arm. 0200 is on the west end of the **north** arm. 0202 and 0203 intervene between it and the 0209/0215 pair. These are high-confidence orientation and ordering checks. The model groups some spaces as closed frontages and retains 1300 as a visitor suite.

The façade photographs resolve an apparent disagreement. Four columns can be picked out in the plan reading. The [AGNR front photograph](https://agnr.umd.edu/sites/agnr.umd.edu/files/styles/optimized/public/2019-01/Four%20Year%20Plan%20Picture_1.jpg?itok=JOhQQPc0) shows **six**. See also [the AGNR approach](https://agnr.umd.edu/sites/agnr.umd.edu/files/styles/optimized/public/2019-01/remsberg20170801-334.JPG?itok=hWFAKHR4). The model keeps six. The 2019 directory dates are publication clues only. The [UMD entrance booklet](https://facilities.umd.edu/sites/default/files/DCFS/DCFS2020/UMD_Entrance_Door_Criteria_Booklet_FINAL_2.pdf#page=15), printed pp. 13 and 34, shows different door treatments including a single leaf with sidelights. The working pair remains a simplification. A square-on approach with a measured sill and a return view from 1399 would resolve the leaf and reveal dimensions.

**Fit.** A quarter turn maps the former page axes `(x,z)` to `(z,−x)`. Rotating the entire old plate into a good outline fit would displace its sill by about 47 m. Instead the portico anchors the south arm, the spine follows the eastern wall and the north arm returns west. The [four floor layouts](../src/registeredFloors.ts) preserve room areas, refit individual frontages, and place the arm joints independently. The east spine runs through local x ≈ 15. The front walls are 1.64 m behind the central entrance face, against about 1.69 and 1.68 m at ±9 m on the county ring. The old front was flat there. The northwest corner check on that ring is (−22.087, −76.717) m relative to the sill, compared with (−22, −76.8) m on the model. The difference is about 0.12 m within the same survey family.

**Room cross-checks.** [SHEL directions](https://shel.arec.umd.edu/gettinghere.php), [CMNS advising](https://cmns.umd.edu/undergraduate/current-students/office-student-services) and [IAA visitor information](https://www.iaa.umd.edu/about/visitor-information-0) support the 0115, 1300 and 3303 destinations. Those pages do not establish exact boundaries. The [25Live 0200 view](https://25live.collegenet.com/pro/umd#!/home/location/2399/details) independently checks the room after the turn. Look for windows at the rear, double leaves, a board and screen, burgundy wall panels, red upholstery, dark backs and pale timber ends. Exact window spacing and finish dates remain uncertain.

![Comparison of the four Symons floors looking north from the south sill](SYM-alignment.svg)

## Tydings

[Facilities inventory 042](https://facilities.umd.edu/info-resources/building-inventory/bldg-042) identifies Millard E. Tydings Hall. On 042.1, plotted 18 February 2026, the north arrow points up. The four-column courtyard entrance opens between 1102 west and 1101 east. Their classroom doors open off the transverse hall to the south. The six-column south steps serve 1199. The [courtyard photograph](https://econweb.umd.edu/~coughlin/Tydings.jpg) dated 7 June 2005 by its metadata independently shows four columns, a balcony, a white upper door and a lower arch. The [Feller Center directions](https://fellercenter.umd.edu/visiting-feller-center) describe the approach from the Mowatt Lane side. Applying its left/right directions to the Mall reverses the building.

**Fit.** Keep the map north-up in geographic coordinates. Convert to a visitor facing south by reversing both page axes. This makes positive local x west. The revised long bar spans x = −30.6 to 30.8 m, with flanks from −24.8 to −3.55 m relative to the sill. The front wall setback is about 3.5 m on the county ring. On G through 3, the ends project 12.4 m toward the Mall past the door. The southwest corner near (30.8, −24.2) m on the ring is at (30.8, −24.8) m on the model. The west end of G is broader by about 0.6 m to preserve the 502-seat theatre, rear aisle and rake. The short wings end below the upper bar in the 2020 shell. Extending the bar alone through levels 4 and 5 is an inference. Level 5 retains circulation only. Check the roof section before adding any program there.

**Room cross-checks.** The authorized G reference places 0130 on the west with the stage north and the rear doors south. Its [October 2019 25Live view](https://25live.collegenet.com/pro/umd#!/home/location/2457/details) supports three banks, two rear entrances flanking the center, four blinded windows on the student's left, two columns and dark red-brown sides at the front. From the rear, the floor falls toward the Mall. On 1, 1132 sits north of 1118 and west of 1136. [25Live 1132, image 710](https://25live.collegenet.com/pro/umd#!/home/location/2468/details) shows four divided windows and radiators on the left, three wood doors with narrow lights opposite, dark chairs, light tablets and a grey teaching wall. These images were kept out of the footprint fit. They establish relative orientation and visible detail. Spacing, row pitch and current furniture remain estimates.

**Vertical circulation.** The stair is west of the lift on 042.1, to the right when entering from the north courtyard. The model keeps both landings 21.34 m inside the north sill in the south bar. Their positions and the flight details are estimates. Both assemblies rotate through 180° relative to Symons in entrance coordinates, keeping the signs readable and the ascending flight on the north side. The modeled car serves all six levels. The [2020 accessibility update](https://facilities.umd.edu/sites/default/files/2025-06/ADA_Transition_Plan_Update_2020_accessible.pdf#page=32), action 41, also describes a car that did not reach level 5. Actual current service is unresolved. Use the official building information for visits.

![Comparison of the six Tydings floors looking south from the Mall courtyard](TYD-alignment.svg)

## Geography and evidence limits

The plates show the original and revised boundaries in one unchanged doorway frame, oriented as a visitor faces inward. The gold shape repeats the **ground** outline on every floor. It cannot establish setbacks on upper levels or the face of an interior partition.

- The fit uses the Prince George’s County Planning Department [2023 building outlines](https://gisdata.pgplanning.org/data/FGDB/Building_2023_Py.zip) and the older [2020 3D buildings](https://gisdata.pgplanning.org/data/FGDB/Building_2020_3D_Py.zip), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The diagrams transform the rings from [the local study](../study/SOURCES.md). Symons uses polygon 29052 and shell 458069. Tydings uses 29047 and 458067. Older shell elevations have a provisional vertical datum.
- The [UMD campus map layer](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/CampusMapDefault_NoInsite/FeatureServer/0), objects 60 and 182, and [Maryland campus rooflines](https://mdgeodata.md.gov/imap/rest/services/Structure/MD_CampusFacilities/FeatureServer/2), objects 293 and 247, show the court directions. The latter is an older compilation with aerial survey ancestry. Treat the campus polygons as one family. Roof edges overhang walls.
- Visual checks of the Maryland 2023 six-inch mosaic for [Symons](https://mdgeodata.md.gov/Imagery/rest/services/SixInch/SixInchImagery/ImageServer/exportImage?bbox=405093,146520,405165,146626&bboxSR=6487&imageSR=6487&size=576,848&format=jpg&f=image) and [Tydings](https://mdgeodata.md.gov/Imagery/rest/services/SixInch/SixInchImagery/ImageServer/exportImage?bbox=404803,146292,404897,146363&bboxSR=6487&imageSR=6487&size=752,568&format=jpg&f=image), plus USGS NAIP Plus for [Symons](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox=-8565056.94,4719751.91,-8564964.34,4719888.61&bboxSR=3857&imageSR=3857&size=360,530&format=jpg&f=image) and [Tydings](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox=-8565429.73,4719458.01,-8565308.90,4719549.53&bboxSR=3857&imageSR=3857&size=470,355&format=jpg&f=image), confirm the roof returns and open sides. Different shadows and parallax make these poor jamb controls. The exact NAIP exposures are unknown. Exports can change with the imagery service.
- The public inventory pages alone could not settle which way the plans faced. Authorized visual review of G and 1 resolved this for both buildings. No independent survey of the active thresholds or dimensioned upper-level fit was available. Upper partitions and grouped closed areas rely on earlier [floor review](floor-registration.md), area allocations and continuity. Review the upper levels from both ends before claiming room-by-room agreement. The project includes no raw plans or copied room images.

## Projections and residuals

Campus coordinates below are metres east and south of E 405000, N 146450 in EPSG 6487. Heights are NAVD88 metres less 30. In each plan x increases right and z grows toward the entrance, whose local coordinates are (0, bridge). The [front section](../src/entryGrade.ts) supplies the gable origin and angle, with sine s and cosine c. The finished sill is 0.635 m outward from that origin. For `d = z − bridge + 0.635` the projected offset from the gable is `(−sx + cd, −cx − sd)`. This includes the existing 0.024 radian rotation from the compass axes. Calculated positions below are rounded to the millimetre for regression. Field accuracy is lower.

| Control or room center | 962e07f (east, south) | Revised (east, south) |
| --- | --- | --- |
| Symons level 1 sill | 126.745, −83.765 | unchanged |
| Symons left and right jambs | 125.795, −83.742 and 127.696, −83.788 | unchanged |
| Symons stair and lift | 123.097, −86.578 and 130.465, −86.755 | unchanged |
| Symons 0200 | 155.618, −128.581 | 108.958, −153.008 |
| Tydings level 1 sill | −151.015, 116.845 | unchanged |
| Tydings left and right jambs | −150.065, 116.822 and −151.966, 116.868 | unchanged |
| Tydings stair and lift on 1 | −148.192, 121.109 and −154.930, 121.270 | −154.522, 138.276 and −147.784, 138.114 |
| Tydings 0130 | −126.710, 143.019 | −171.545, 120.039 |
| Tydings 1132 | −123.294, 150.316 | −175.791, 109.411 |

The modeled jamb spacing is 1.902 m. Landing heights from G upward are −0.182, 3.668, 7.518 and 11.368 m at Symons and 14.012, 17.512, 21.772, 26.032, 30.292 and 34.552 m at Tydings. These are simulator coordinates. The [floor report](floor-audit.md) retains inventory areas and nominal capacities.

The original [registration audit](../scripts/registration-audit.mjs) placed 19 of 39 Symons centers outside the county outline, 16 by more than 2 m, with 2300 worst at 24.954 m. At Tydings it placed 8 of 57 outside, all by over 2 m, with 2141 worst at 11.174 m. All 96 revised centers fall inside. A stronger check projects the four corners of each modeled room. The following counts and maxima include only corners beyond the outline. Distances are to the nearest boundary segment.

| Hall and floor | Outside corners before | Largest old excess (m) | Outside corners now | Largest new excess (m) |
| --- | ---: | --- | ---: | --- |
| SYM G | 30 | 0215 · 14.201 | 0 | — |
| SYM 1 | 17 | 1300 · 26.874 | 0 | — |
| SYM 2 | 22 | 2300 · 26.272 | 0 | — |
| SYM 3 | 24 | 3208 · 14.088 | 0 | — |
| TYD G | 10 | 0130 · 12.657 | 5 | 0130 · 0.435 |
| TYD 1 | 14 | 1132 · 13.851 | 5 | 1102 · 0.620 |
| TYD 2 | 11 | 2141 · 16.498 | 3 | 2109 · 0.201 |
| TYD 3 | 8 | 3140 · 15.129 | 0 | — |
| TYD 4 | 0 | — | 1 | 4103 · 0.006 |
| TYD 5 | 0 | no modeled rooms | 0 | no modeled rooms |

That is 93 → 0 of 156 corners at Symons and 43 → 14 of 228 at Tydings. The median excess over all 384 corners, counting inside as zero, is zero in both versions. Of the 14 remaining positive distances the median is 0.236 m. The largest remaining differences occur where the working entrance, classroom depths and rear circulation compete for space. Measuring across 1101 and 1102 and from the 0130 rear doors to the stage would help distinguish wall error from threshold offset. Compressing those rooms to erase the residuals would imply a precision the evidence cannot support.

## Repeating the review

Run from the repository root with Node 24. The script writes to stdout. Without `--json` it returns the SVG. With it, each level includes its old and new projected contour, vertical controls, current room centers, corners and signed distances (positive outside). To repeat the original room check, run the same script in an isolated `962e07f` snapshot with that revision's source and study data.

```sh
node scripts/hall-study.mjs SYM --json
node scripts/hall-study.mjs TYD --json
node --test tests/hallAlignment.test.mjs tests/floorPlates.test.mjs
node scripts/registration-audit.mjs --check=reconstruction/registration-962e07f.json
BUILDINGS=SYM,TYD node --test tests/interiors.mjs
node --test tests/hallCores.mjs
```

The Tydings controller test starts on G and walks every adjacent pair in both directions by stair and car. It checks the switchback height and the open and closed elevator threshold at the player’s collision radius. It runs without WebGL.

Against a production preview, run `URL=http://127.0.0.1:4181/ OUT=/tmp/hall-walks node tests/hallWalks.mjs`. From the approach, hide the HUD and cross the sill on foot. Visit the classrooms and turn back through their doors, using the stairs one way and the elevator the other. Repeat with the trips reversed. Fixed time steps make this a movement check. Measure performance separately.

[Saved views](../src/hallViews.ts) migrate the known room cameras, old Tydings landing and lobby views, and two earlier 0130 links. Arbitrary user poses have no recorded room identity. They can still need a fresh view after the layout changes.

## Additional check from projected interior glass

Run `WINDOWS=1 npm run test:geometry` to compare actual pane ends with the [2019 university model](gis-model-search.md). The [floor extents](gis-model-search.md#floor-envelopes-from-the-public-routing-model) and apertures are from the same campus scene. Compare shapes, not record counts. The window extrema provide a separate check on the room-center fit against county ground outlines.

| Level | X west / east residual, m | Z north / south residual, m |
| --- | --- | --- |
| Symons 2 | −0.28 / +2.79 | −0.56 / +2.70 |
| Tydings 2 | +0.16 / +0.40 | +0.97 / +3.78 |
| Tydings 4 | +0.03 / +0.40 | −2.92 / +3.78 |

Residual = simulator minus reference. The Tydings north window setback from 3 to 4 is 12.99 m here, compared to 16.88 m at the reference windows and 16.74 m for the indexed floor spaces. Prioritize a section from the courtyard through the upper return. The two eastern Symons corners and south bar at Tydings also need comparisons at actual sill height. Matching the ground outline alone cannot resolve those differences.
