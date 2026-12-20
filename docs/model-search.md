# Campus model search

Reviewed 20 December 2026 for permanent features on the fall 2026 campus. Start with the [16-building inventory](evidence-inventory.md) to find a building by number, compare its photographs and see the gaps in its survey coverage.

| Question | Best available check | Limitation |
| --- | --- | --- |
| Where do the wings and upper floors end? | [GIS and 3D services](gis-model-search.md) compare the county models with public window extents for Symons, Tydings and ESJ. | The 2019 scene uses a uniform 17-foot floor spacing. Use lidar and entrance observations for height. |
| What fits inside? | [Interior models and construction records](interior-model-search.md) document the McKeldin fourth-floor wall and cabinet comparison, tours and design references. | The collection tour covers part of one floor. |
| Which statue is on the terrace? | [Landmark scans](sculpture-model-search.md) distinguish the McKeldin Testudo and its base from other castings and document the sundial. | Identity alone establishes neither scale nor placement. |

## A 2016 model of McKeldin Mall

Pei-Jo Yang and Yifan Yu's [Unity VR project at commit 3c1c709](https://github.com/peijoy/McKeldin_Mall/tree/3c1c7095eb1533c6bbd5915edb72082eba6b8659/Assets) contains a mix of local and unrelated landmarks. The review covered the 11,887-entry repository tree, six embedded SketchUp previews and their metadata, Unity importer files, `Project3d.unity` and the 1,517,321-byte terrain file `v3_McKeldin_Geomap_Elevation.fbx`. No reuse license was found. The importer's “Free” label conveys no asset permission. Keep these files as visual references only.

| SketchUp asset | Bytes | Preview evidence | Latitude, longitude | World x, z in meters |
| --- | ---: | --- | --- | --- |
| `First+night.skp` | 4,645,719 | McKeldin's central pediment, staircase, lower arches, six pilasters and stepped rear massing | 38.985973, −76.945024 | −236.917, −0.505 |
| `Statue.skp` | 8,866,714 | Testudo, M marker and plinth | 38.98596348230904, −76.94456538077455 | −197.182, +0.528 |
| `mariemount 1.skp` | 4,764,232 | Marie Mount textures and dormer ends | 38.984979, −76.940815 | +127.819, +109.611 |

To reproduce, pass latitude then longitude to `cs2cs EPSG:4326 EPSG:6487`. Set x = E − 405000 and z = 146450 − N. Testudo's file anchor is about 3.57 m from the [simulator marker](../src/terrapin.ts) at (−198.6, 3.8). The anchor's relationship to the pedestal center is unknown. Keep the current placement until a second source locates the same physical point.

Exclude three misleading filenames from campus comparisons. `hall1.skp` depicts Macaulay Hall at Johns Hopkins (39.330188, −76.620872), `hall2.skp` the Hopkins Club in Baltimore (39.329737, −76.622516), and the sundial belongs to Ingleside Terrace in San Francisco (37.724676, −122.468742).

## Other leads and decisions

- [Keith Richard Taylor's 2012 thesis](https://drum.lib.umd.edu/items/845ef4df-f621-45c2-8fe6-0d4a982c38b2/full) documents a campus CAD model for radio propagation. [Figure 5.4, printed page 69](https://api.drum.lib.umd.edu/server/api/core/bitstreams/e373cefc-7e75-4586-9b33-543b1b7e0bab/content#page=80) covers 17 engineering sites outside this district. Page 70 discusses vertical uncertainty.
- [BOXX3D's $55 listing](https://www.cgtrader.com/3d-models/exterior/landscape/university-of-maryland) advertises three SKP, six DAE, two DWG, two FBX, three OBJ and two Lumion files. The listing reports zero polygons. Contents, scale and coverage remain unverified. No purchase was made. The [3DMDB catalog](https://3dmdb.com/) returned HTTP 403.
- [CampusMapper](https://campusmapper.com/campus-map/university-of-maryland/) supplied no authoritative dimensions. [Campus Crusher](https://www.campuscrusher.com/campuses/u-maryland-college-park) uses OpenStreetMap with 232 uniquely named buildings and some estimated heights. [Terp's Minecraft account](https://terp.umd.edu/um-ade-in-minecraft) describes a hand-built interpretation.
- [nick-romano/deprectiated](https://github.com/nick-romano/deprectiated) shows the CAD data process in screenshots. [janzagar0/3d-tour-app](https://github.com/janzagar0/3d-tour-app) provides viewer code for the McKeldin capstone. The [Inika-T](https://github.com/Inika-T/UMDSimulator) and [ayushj15234](https://github.com/ayushj15234/UMDSimulator) simulator links draw on OpenStreetMap and add no independent survey control.
- [McKeldin After Hours](https://github.com/jerondu/McKeldin-After-Hours) distorts the setting. [UMDGIS](https://github.com/UMDGIS/UMDGIS.github.io) covers crime mapping. [DavidQChuang's campus map](https://github.com/DavidQChuang/campus-mapping-umd) uses 2D OpenStreetMap data.
