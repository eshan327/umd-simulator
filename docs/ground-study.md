# McKeldin Mall ground study

## Walks and courtyards

[UMD’s landmark guide](https://umd.edu/about/landmarks) explains how walkers shaped the routes across the lawn. The actual forks and curves come from the Prince George’s County Planning Department’s 2023 [sidewalk lines](https://gisdata.pgplanning.org/data/FGDB/Sidewalk_2023_Ln.zip) and [transportation polygons](https://gisdata.pgplanning.org/data/FGDB/Transportation_2023_Py.zip). See [survey sources, changes and license](../study/SOURCES.md). The earlier rendering stamped a square grid across diagonal paths. The revised concrete uses the direction and accumulated distance of each of 627 concrete line features to place transverse joints. Beyond the line survey, longer polygon edges provide approximate directions. Intersections and short sections can have uneven joints. The 2.28 m spacing, joint widths, repairs and weathering are visual estimates.

I compared the previous opening and walking views with [Maryland iMAP Six Inch Imagery](https://mdgeodata.md.gov/Imagery/rest/services/SixInch/SixInchImagery/ImageServer) and the [ODK fountain reference](https://odk.umd.edu/odk-fountain). The imagery was inspected in Maryland State Plane metres, EPSG 6487. The fountain reference area spans eastings 404948–405097 and northings 146431–146475. No aerial imagery is shipped.

- The old benches stood on grass. There are now two per terrace on each side, each on a locally graded concrete bay.
- The east end has a long, inset brick panel framed by concrete. The west end has a rectangular planting bed in the gap in county polygon 188222. The brick skirt, stone coping and seasonal plant palette are interpretations. [Maryland Today](https://today.umd.edu/how-to-take-the-best-graduation-photos) describes beds near the sundial.
- The [brick circle around the sundial](https://cmns.umd.edu/news-events/news/umd-sundial-fix-date-markers) has a radial perimeter course. A second brick field spans the central landing of McKeldin’s three flights, with light-colored margins. Individual brick dimensions and bonding patterns are illustrative.
- The street curb mesh follows the mapped road boundaries and meets the terrain at crossing cutouts. Its profile and the road paint are approximations. Crossing the street uses the continuous terrain for walking, without an additional collision barrier.

## Lawn

The previous ground stayed uniformly bright green across large areas. A shared, deterministic wear field now varies the density, height and color of the nearby blades and the distant turf together. The broader worn patches on the west lawn and the dry strips under the two oak rows reflect the aerial view and [UMD Arboretum’s observations about soil compaction](https://arboretum.umd.edu/sustainable-projects/tree-appraisal-mckeldin-mall-oaks). Individual brown patches are generated. Mower passes follow the fountain’s axis. Seasonal and wet weather shading still apply.

## Checks

The route, grade and exterior tests covered all 84 seat round trips, the eight paired-side fountain flights, and both directions of the 453.5 m east lawn to library walk. The largest change on that route was 0.98 cm between samples spaced about 2.5 cm apart. An isolated terrain render found all 20 fountain bench centers on hard paving and less than 6 mm of height mismatch at their footings. The pedestrian test also passed with the new planter in the collision list. To repeat the geometry checks, run `node --test tests/grade.test.mjs tests/exterior.test.mjs tests/route.mjs tests/pedestrians.mjs`.
