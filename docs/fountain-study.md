# ODK Fountain and sundial

## Along the water

The [UMD Arboretum](https://arboretum.umd.edu/omicron-delta-kappa-odk-fountain) identifies granite as the fountain material. [ODK’s dedication and stone index](https://odk.umd.edu/odk-fountain) confirms five tiers and lists 49 groups of initiation years between 1927 and 2023. The [1997–98 panel](https://odk.umd.edu/sites/default/files/inline-images/ODK%201997-1998.jpg) and [1988–89 panel](https://odk.umd.edu/sites/default/files/inline-images/ODK%201988-1989.jpg) informed the paired years and star separators. The new side panels use the listed year ranges. Fine, irregular incisions suggest the spacing of the lettering. They omit individual names. The order along the two banks is an estimate, so the simulation cannot locate an individual’s stone.

| View | Reference | What to check in the simulator |
| --- | --- | --- |
| At the west end, looking toward Miller | [ODK’s upper pool photo](https://odk.umd.edu/sites/default/files/styles/optimized/public/2026-05/ODK-Fountain-McKeldin-Mall.JPG?itok=3jEu6NMm) | The staggered inscription sits above a quiet stretch of water. The sky reflected in that pool moves with the clouds above. |
| Looking uphill from the south path | [UMD spillway view](https://mdi.umd.edu/sites/default/files/styles/optimized/public/2020-11/CommencementVirtualBackgrounds_UMD_0012-3.jpg?itok=Ure9fKC5) | A sheet of water rolls over each lip. The smooth inlet gives way to narrowing strands, a broken foam band and dispersing bubbles. |
| Sitting by a pool in October | [Visitor Services photo](https://cvs.umd.edu/sites/default/files/styles/optimized/public/2022-01/odk.jpg?itok=Dcc8ftgt) | Look over the rim for the wet edge, reflected trees, a few drifting leaves and a glimpse of the submerged bed. The individual leaves and underwater finish are artistic choices. |

County pad 49005 supplies the inferred 74.135 × 5.21 m footprint. The [local grade model](../src/basinGrade.ts) retains five water levels with a combined drop of 2.38 m. The coping width, individual falls, 32 cm underwater depth and small tiles are estimates. This pass preserves all 40 modeled seating points, including the one reserved for a student.

The [water shader](../src/fountain.ts) samples the existing directional shadow map. Light patterns refract onto the bed, while surface reflections depend on view angle. The lower graphics setting and rays outside the live reflection use the same sky photograph and cloud motion as the outdoor scene. The distant tree and building silhouettes remain approximate in that mode. The two higher settings reuse one reflected view per refresh. [Stone inscriptions and leaves](../src/fountainDetails.ts) use a shared imprint texture and a single moving leaf mesh across all five pools.

## Sundial and calendar

The [North American Sundial Society registry](https://sundials.org/index.php/sundial-registry/onedial/260) gives a 25-foot concrete disk and a bronze gnomon 6 feet 6 inches high. It also describes the curved opening, metal seal and northern date scale. The [McCarthy Observatory photo and notes](https://www.mccarthyobservatory.org/newsletters/jjmo_news_06_14.pdf#page=18) independently give those dimensions. [UMD’s Arboretum](https://arboretum.umd.edu/sundial) documents the campus setting and the Class of 1965 gift.

The [model](../src/sundial.ts) uses a 7.62 m disk and a blade tip approximately 1.98 m above it. A raised metal relief sits inside the opening. Its small quartered shield is a stylized substitute for the university seal. The concrete has finer aggregate and subtle marks at the metal rings. The blade retains its existing collision boundary.

[UMD’s August 2026 restoration report](https://today.umd.edu/a-season-of-change-for-umds-sundial) explains the position of the brass month, solstice and equinox markers. The former model ended at the disk with five evenly spaced bars. The revised model extends north over the brick plaza. The [campus sun calculation](../src/solar.ts) locates local solar noon on each first of the month in 2026. The length of the tip’s projected shadow sets each mark, allowing for the different heights of the disk and approach. June and July fall close together near the blade. December and January fall near the far end.

The marker locations are a geometric reconstruction. The plaque styles, short labels and width of the extension are estimated. The historic time-correction graph is omitted. Shadows depend on simulation date, seasonal clock changes, weather and graphics quality. Read the dial as an illustration of solar time.

## Verification

`node --test tests/grade.test.mjs tests/exterior.test.mjs` checks the full disk perimeter, all eight flights, terrain seams, solar orientation and the library approaches. A separate local headless Chrome fixture rendered the fountain and sundial at walking height and from above using the actual shaders, an isolated landscape and a moving sun. The final checks retained 40 seats with no WebGL errors. The fixture did not measure frame rate for the complete campus.
