# Public 3D model search for the Mall and Stamp

Checked 20 December 2026. These were evaluated against the [16-site inventory](evidence-inventory.md) after its first review. The campus scene supplies useful independent checks on upper-floor extents. Its uniform heights, and the coarse extrusions below, are unsuitable for setting finished levels. No source meshes, floor plans, datasets or account credentials are needed by the application.

## UMD exterior window controls

The university ArcGIS organization hosts [Floors_25](https://www.arcgis.com/home/item.html?id=13ba10b536284a0d89b17eaa57452c19), [Doors_25](https://www.arcgis.com/home/item.html?id=2a6c6fe428574ed189f605afbd1a6231) and [Windows_25](https://www.arcgis.com/home/item.html?id=f5d4f9fb76544327bf9474ed813dfd03). The first item was modified 12 June 2019 and the latter two on 12 July 2019. These are routing models with no explicit redistribution grant. Keep these measurements as comparison notes. Seek approval before importing source artwork or geometry.

Public aggregate [floor statistics](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Floors_25/SceneServer/layers/0/statistics/f_4?f=json), [door statistics](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Doors_25/SceneServer/layers/0/statistics/f_2?f=json) and [window statistics](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Windows_25/SceneServer/layers/0/statistics/f_2?f=json) account for all 5,832, 19,416 and 34,184 indexed values respectively. Thirteen simulator IDs occur in all three lists. MCK 035, TLF 043 and SSU 163 have no independent entry. Related sections can be merged. Counts are model records and can represent individual lines or an entire floor. No corresponding public door-bank names or surveyed entrance centers were established from these statistics.

For the exterior check, read the [Windows layer schema](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Windows_25/SceneServer/layers/0?f=pjson) and [root node](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Windows_25/SceneServer/layers/0/nodes/root?f=json). Inspect the building keys on root children 0 through 29, substituting 7-0 through 7-3 for parent 7. Matching leaves were 0–5, 7-0…7-3, 11, 12, 16 and 29.

1. Under each matching node use `attributes/f_2/0` for building number, `f_3` for floor and `f_5` for nominal base elevation. Gzip-decode responses as needed. Strings follow two little-endian uint32 header words and one length per record. Doubles start at byte 8.
2. In `geometries/0` the first two uint32 values give vertex and feature counts V and F. The position array starts at byte 8, with three float32 offsets per vertex. Inclusive triangle ranges start at byte 8 + 36V + 8F as pairs of uint32 values. For each feature collect vertices 3 × first through 3 × last + 2.
3. Add the node's `mbs` center, then transform longitude and latitude from EPSG:4326 to EPSG:6487 in traditional GIS order. Report x = E − 405000 and z = 146450 − N in meters. The table bounds all matching exterior window vertices per level. Round only after aggregation.

| Site | Floor | Records | X min…max | Z min…max |
| --- | --- | ---: | --- | --- |
| Symons 076 | 0 | 1 | 104.58…149.54 | −162.54…−86.05 |
| | 1 | 264 | 103.22…149.27 | −161.97…−86.49 |
| | 2 | 258 | 103.20…149.35 | −161.64…−86.39 |
| | 3 | 165 | 103.47…149.19 | −161.53…−86.68 |
| Tydings 042 | 0 | 1 | −181.40…−120.24 | 102.79…140.39 |
| | 1 | 210 | −181.82…−120.24 | 102.79…140.83 |
| | 2 | 237 | −181.88…−120.24 | 102.79…140.83 |
| | 3 | 264 | −181.88…−120.24 | 102.79…140.83 |
| | 4 | 162 | −181.75…−120.24 | 119.67…140.83 |
| ESJ 226 | B0 | 143 | 46.64…78.95 | −160.36…−111.22 |
| | 0 | 4,245 | −7.99…92.38 | −161.50…−83.78 |
| | 1 | 10,765 | 3.42…92.38 | −161.50…−83.82 |
| | 2 | 6,257 | 3.42…92.11 | −161.22…−83.51 |

The counts agree with all 688 Symons and 874 Tydings records. ESJ yielded 21,410 of 21,411. Its missing record remains unresolved. Check the **16.88 m north-end setback** between Tydings 3 and 4 and **11.41 m change in western reach** between ESJ 0 and 1 against the modeled apertures. Window extents need not reach wall corners. For Symons the upper western extent on 1–3 varies by only 0.27 m. Confirm orientation and a common horizontal datum before using absolute residuals. Nominal bases advance by exactly 17 feet throughout and each vertical slice is 4 feet tall. These are standardized routing elevations. Keep the field and photographic checks for actual story height, sill and grade.

## Two other building products

The [UMD Buildings Only Scene](https://www.arcgis.com/home/item.html?id=fc042efd20be46acb7ecaebc8597ab81) links to a [Z-enabled polygon service](https://services1.arcgis.com/g2TonOxuRkIqSOFx/arcgis/rest/services/UMD_Buildings_OnlyScene_WFL1/FeatureServer/0) modified 11 July 2017. The 42 records intersecting the study rectangle all have constant Z per feature with only 10, 15 and 20 represented. The scene uses a fill symbol without a solid extrusion. Reuse terms are unspecified. Reject this as a height source and check the old ESJ outline before using it as a plan reference.

[Open City Model](https://github.com/opencitymodel/opencitymodel) publishes CityGML 2.0 solids under the [ODbL](https://opendatacommons.org/licenses/odbl/). Checked all ten June 2019 Maryland FIPS 24033 archives. Only [file 002](https://opencitymodel.s3.amazonaws.com/2019-jun/gml/Maryland/24033/Maryland-24033-002.zip) and [file 004](https://opencitymodel.s3.amazonaws.com/2019-jun/gml/Maryland/24033/Maryland-24033-004.zip) supplied the best matches. All 16 are distinct solids sourced from OpenStreetMap polygons with model-predicted height **9.31 m** in every case. The results are diagnostic. Do not substitute them for locally measured roofs. No geometry was redistributed.

Reproduce using the 340 candidate centroids in longitude −76.952…−76.932 and latitude 38.981…38.991. Project the first exterior `gml:posList` to EPSG:6487, keeping XY. For both products use the first exterior ring of each [state roofline](https://mdgeodata.md.gov/imap/rest/services/Structure/MD_CampusFacilities/FeatureServer/2) queried in the rectangle E 404640…405360, N 146240…146752. Repair invalid polygons and compute intersection area divided by union area. Match the 2017 layer by building ID and the CityGML solid by greatest overlap. Treat partial wings and holes cautiously. These comparisons measure overlap between sources only.

| Building | Floors / doors / windows indexed | 2017 overlap | CityGML overlap | File |
| --- | --- | ---: | ---: | --- |
| MCK 035 | — | .964 | .858 | 002 |
| ADM 077 | 186 / 249 / 416 | .930 | .744 | 002 |
| JMZ 034 | 193 / 512 / 5 | .902 | .764 | 002 |
| HJP 073 | 331 / 3765 / 6 | .939 | .741 | 002 |
| ESJ 226 | 282 / 3326 / 21411 | .195 | .764 | 002 |
| SYM 076 | 332 / 621 / 688 | .926 | .767 | 002 |
| CHC 059 | 100 / 1359 / 2120 | .882 | .686 | 002 |
| KEY 048 | 156 / 359 / 4 | .921 | .745 | 002 |
| WDS 047 | 87 / 228 / 3 | .894 | .480 | 002 |
| MMH 046 | 374 / 638 / 2323 | .952 | .854 | 002 |
| TYD 042 | 360 / 906 / 874 | .935 | .756 | 004 |
| LEE 071 | 159 / 343 / 837 | .896 | .714 | 002 |
| MIT 052 | 177 / 390 / 506 | .898 | .709 | 002 |
| TLF 043 | — | .906 | .773 | 004 |
| SKN 044 | 197 / 726 / 1537 | .915 | .596 | 004 |
| SSU 163 | — | .972 | .898 | 002 |

## Other checked sources and limits

- [USA Structures](https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24), credited to Oak Ridge National Laboratory and FEMA, lists CC BY 4.0 and was modified 17 November 2026. Its [feature service](https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0) returned 45 polygons in the same rectangle. Using the same maximum-overlap method, the overlap and raw HEIGHT pairs were SYM .891 / 14.89, TYD .928 / 16.73, MCK .927 / 22.60, SSU .966 / 13.68 and ESJ .259 / 8.27. ESJ and both shared pairs are poor candidates. The service gives one attribute per outline without roof planes. Confirm imagery year and height convention before using it. Another similarly titled [service](https://services9.arcgis.com/FF3qnCUixr5w9JQi/ArcGIS/rest/services/Structures/FeatureServer/0) returned no local features.
- The [PrinceGeorgesCounty scene](https://www.arcgis.com/home/item.html?id=543179d17b52488faaddb131453fecfa) is a [public I3S object layer](https://services5.arcgis.com/fxnFqGOVRzV4g6ac/ArcGIS/rest/services/PrinceGeorgesCounty/SceneServer/layers/0) with CC BY 4.0 credit to Prince George’s County Planning Department. Inspected root and node page zero. It advertises the same 2018 lidar vintage as the local multipatches and selective detailed Sanborn models. No evidence establishes higher campus detail. Its linked feature endpoint required a token, so the check stopped there. [Maryland Buildings](https://www.arcgis.com/home/item.html?id=614ef8746f554f4fb33e8c466de462d4) starts north of 39.08° and misses campus.
- The [UMD service catalog](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services) exposed 21 point layers under CampusServices, including Elevators. BuildingAllSearch and CampusMapDefault_NoInsite have no Z-enabled polygon layers. The Z-enabled CampusReference PurpleLine is a polyline. Searching ArcGIS by university organization, title, scene service, web scene, CityEngine and 3D Tiles types identified no additional reusable campus tileset. The [McKeldin tour draft](https://www.arcgis.com/home/item.html?id=9007a01cffe34456bf49a8bde6569610) exposes McKeldin_Walls_Draft as a multipatch specific to the tour. Scope it to that project.
- [GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas) places its LoD1 package under CC BY-NC 4.0. Local coverage was not evaluated. The [Clark Engineering visualization](https://ifmm.com/work/clark-engineering-building/) is outside these 16 buildings. A design rendering or reference to BIM does not establish public access to a reusable construction model.

## Floor envelopes from the public routing model

The [Floors_25 layer](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Floors_25/SceneServer/layers/0?f=pjson) adds a check on the basement and upper-floor setbacks. The table covers **every indexed space feature** for these three buildings in the June 2019 scene. Each row gives the extrema of its combined vertices. The source represents separate spaces and can omit walls, voids and unrepresented wings. Treat each result as an envelope of the available spaces. A rectangle spanning the extrema would overstate the floor area. The source labels `0` and `B0` correspond to G and basement in the ESJ comparison. Other source levels are shown even where the simulator has no visitor stop.

| Site | Source level | Records | World X min…max, m | World Z min…max, m |
| --- | --- | ---: | --- | --- |
| ESJ 226 | B0 | 35 | 31.488…91.911 | −161.009…−91.095 |
| | 0 | 103 | −9.817…91.897 | −161.015…−81.937 |
| | 1 | 84 | 3.734…91.890 | −161.014…−84.336 |
| | 2 | 56 | 3.735…91.879 | −160.984…−84.022 |
| | 3 | 4 | 3.868…91.545 | −160.998…−104.087 |
| Symons 076 | 0 | 79 | 103.421…149.076 | −163.593…−86.523 |
| | 1 | 89 | 103.637…148.863 | −161.595…−86.919 |
| | 2 | 95 | 103.710…148.836 | −161.104…−86.809 |
| | 3 | 69 | 103.675…148.985 | −161.325…−86.833 |
| Tydings 042 | 0 | 45 | −181.466…−120.652 | 103.269…142.229 |
| | 1 | 66 | −181.466…−120.652 | 103.308…140.430 |
| | 2 | 64 | −181.466…−120.652 | 103.308…140.430 |
| | 3 | 95 | −181.466…−120.652 | 103.308…140.430 |
| | 4 | 57 | −181.461…−120.652 | 120.048…140.430 |
| | 5 | 33 | −179.695…−122.396 | 121.715…140.504 |

### What the offsets support

- **ESJ basement.** B0's north and east limits agree with G within 0.006 and 0.014 m respectively. Its west and south limits recede by 41.305 and 9.158 m. Compare the *extent* of the eastern wing. Within 0.25 m of the northernmost z, B0 and G each have only one distinct x at the reported precision. The nearest vertex to the hypothetical northeast corner (max X, min Z) is 1.881 m away on B0 and 2.008 m on G. Extending two straight walls to that corner would invent geometry.
- **ESJ ground and upper floors.** The westward change from 1 to G measures 13.551 m in spaces and 11.41 m in windows. G extends 13.112 m west of [state roofline 226](https://mdgeodata.md.gov/imap/rest/services/Structure/MD_CampusFacilities/FeatureServer/2/query?where=BUILDINGID%3D%27226%27&outFields=BUILDINGID&outSR=6487&returnGeometry=true&f=pjson). This discrepancy warrants a local section through the grade change before modifying the roof. For east and north context, the state roofline reaches x 92.993 and z −161.575. [County mesh](../study/data/shells.json) 458093 reaches x 90.281 and z −160.748.
- **Tydings and Symons.** From 3 to 4 the Tydings north limit retreats 16.740 m in spaces and 16.88 m in windows. Symons levels 1 through 3 vary by 0.073 m at the space envelope's west edge. The two scene layers belong to the same routing project. Agreement supports their internal alignment. It provides no independent survey precision.

### Repeat the aggregate check

1. Use the [public I3S 1.6 root](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/Floors_25/SceneServer/layers/0/nodes/root?f=json). All 24 children, IDs 0 through 23, were leaves. Decode `attributes/f_4/0` (BUILDING) on each as in the [window workflow](#umd-exterior-window-controls). Preserve leading zeros. All 5,832 values were accounted for.
2. For leaves 5, 6, 9, 12 and 23, read `attributes/f_5/0` (FLOOR) and `geometries/0`. Use the same little-endian [I3S schema](https://github.com/Esri/i3s-spec) and inclusive triangle ranges as above. Check the two attribute counts equal F and the geometry length equals 8 + 36V + 16F bytes. ESJ contributed 101, 4 and 177 features from 5, 6 and 23. Symons contributed 332 from 5. Tydings contributed 176 and 184 from 9 and 12.
3. Add node-center longitude and latitude to the offsets before projection. Transform all XY points to EPSG:6487, with longitude first. Group by building and floor and keep minimum and maximum x and z in local meters. Round last. The displayed decimals support reproducing the extraction only. The check used public geometry in memory and retained no raw geometry or individual space attributes in the project.
