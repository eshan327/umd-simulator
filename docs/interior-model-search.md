# Interior models, construction records and tour references

Review date 20 December 2026. The target is permanent construction visible in fall 2026. This adds to the [building inventory and public GIS checks](evidence-inventory.md), [library study](library-rooms.md), [ESJ study](esj-plan.md) and [Stamp interior study](stamp-interior.md). Public inspection succeeded for a full-floor 3D scene at McKeldin. I found no released current whole-building Revit, IFC, E57, LAS, Matterport scan or photogrammetric interior for the 16 buildings. Access to a public viewer does not establish redistribution rights. No source imagery, geometry, credentials or external runtime dependencies were added.

## McKeldin Library 035, level 4

The [UMD Map Collection tour](https://mapcollection3d.umd.edu/) is a 2024 GIS capstone. Its [map definition](https://mapcollection3d.umd.edu/map.js) points to the [final Web Scene](https://www.arcgis.com/home/item.html?id=10b6da9352ec421c919777071c3f3755), created 5 November 2024 UTC and last modified 16 June 2025. The [scene data](https://www.arcgis.com/sharing/rest/content/items/10b6da9352ec421c919777071c3f3755/data?f=pjson) identify the layers. Besides drawer lookups, the scene contains a floor perimeter and interior walls. The [wall scene](https://www.arcgis.com/home/item.html?id=a404449e00374f91a79d86b857f8a1a1) and [associated feature service](https://www.arcgis.com/home/item.html?id=d5a084da77d34462b7fad8a609f46b3a) returned public metadata with no license text. Use for comparison only pending permission from UMD Libraries and the author. The earlier [draft](https://www.arcgis.com/home/item.html?id=9007a01cffe34456bf49a8bde6569610) gave a missing layer at feature index 0. The final scene resolves the correct IDs.

| Final public service | Inspected contents | Constraint |
| --- | --- | --- |
| [Basemap](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WFL1/FeatureServer/0) | 52 polygon features | Drawing context. Likely shared lineage with the walls. |
| [Wall objects](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL1/SceneServer/layers/0?f=pjson) and [associated geometry](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL1/FeatureServer/1) | 63 multipatches. Object 1 returns an outer ring and an inner ring in the planar query. | Relative vertical limits 0–3.048 m. This appears to be a nominal 10 ft extrusion. No fourth-floor elevation or evidence of surveyed ceiling height. |
| [Environment](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL2/FeatureServer/4) | 6 features, local vertical range 0–3.048 m in the scene | Use to investigate the collection setting. |
| [Selectable](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL4/FeatureServer/3) and [nonselectable](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL3/FeatureServer/2) | 801 selectable features with 49 distinct Cabinet values and 786 distinct Cabinet/Drawer pairs. 106 nonselectable features. | Some drawer polygons stack vertically. Do not infer the number of cabinets from feature count. The two XY envelopes agree within 0.022 m and come from the same project. |

### Reproducing the comparison

1. Use each linked FeatureServer layer's **Query** form. Set `where=1=1`, `outSR=6487`, `f=json` and request count and extent separately. For the wall perimeter set `objectIds=1`. Request `outFields=OBJECTID`, `returnGeometry=true` and add `Cabinet,Drawer` only for the selectable layer. The response geometry is planar polygon rings despite the multipatch source type. Inspect the SceneServer metadata for height. Use the final item’s associated layer IDs above, which differ from its scene indices.
2. Convert each returned easting and northing to world X = E − 405000 and Z = 146450 − N. The [projected wall extent](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL1/FeatureServer/1/query?where=1%3D1&returnExtentOnly=true&outSR=6487&f=pjson) gives X −282.907…−211.425 and Z −36.714…37.464 m. The matching [selectable extent](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL4/FeatureServer/3/query?where=1%3D1&returnExtentOnly=true&outSR=6487&f=pjson) gives X −265.243…−246.835 and Z −18.079…−2.539 m.
3. Use the existing [entrance](../src/architecture.ts), [floor plate](../src/libraryPlan.ts), [upper-floor setback](../src/interiors.ts) and [camera transform](../src/portals.ts) without refitting. In meters, put a = X + 212.74, b = Z − 0.48, c = cos(0.009), s = sin(0.009). Local x = −s·a − c·b increases north. Local z = c·a − s·b + 34.987 increases toward the Mall. The constant is the 35 m bridge plus 4.5 m setback less the 4.513 m entrance projection. Transform actual ring vertices before bounding. Projecting the corners of the world bounding rectangle introduces extra width.

### Measured residuals before the furniture refit

All coordinates below are meters in that local frame. Residuals are simulator minus source. Decimals support reproduction of the calculation. The scene, origin, wall thickness and frame rotation have unknown physical errors.

| Control | Tour geometry | Simulator | Residual or implication |
| --- | --- | --- | --- |
| Perimeter 1, x | −36.658…37.191 | −37…37 | Width +0.15. South edge −0.34, north edge −0.19. |
| Perimeter 1, z | −34.936…35.974 | −34.5…35 | Depth −1.41. West edge +0.44, east edge −0.97. |
| South return in rear wing | x about −25.0 from z +1.01 to −5.72, then x −26.62 | Straight x −27 at z below 0 | About 1.68 m of inset over 6.73 m. Confirm the wall face before introducing a notch. |
| Selectable drawer group in 4200 | 681 records. x 3.491…19.007, z −17.451…−8.072 | 60 simulated case blockers. x 3.372…20.868, z −22.057…−6.652 | Modeled span +1.98 north–south, +6.03 east–west. Center +0.87 north, −1.59 east. |
| Detached drawer group by the junction | 120 records. x 4.629…16.501, z −1.272…+0.967 | No separate bank here | Gap of 6.80 m between the two source groups. Inspect ramp clearances and the junction with 4200F and 4200G. |

[Room 4200](../src/libraryPlan.ts) is an open collection area. Its 4,855 ft² inventory and 23.36 m chosen width yield a 19.308 m depth in [mappedPlan.ts](../src/mappedPlan.ts). The corresponding rectangle is x 0.44…23.80, z −23.454…−4.146. Group selectable footprints by whether their maximum local z exceeds that eastern edge. All 120 in the detached group are wholly east of it. The original [furniture generator](../src/fitSuites.ts) placed five cases on either side of the aisle in each of six rows, case collision dimensions 1.526 × 1.105 m, 2.86 m row pitch. Compare aggregate extents only. A drawer face, a whole unit and a collision blocker have different dimensions.

To reproduce the old layout at revision `962e07f`, the columns per side were floor((23.36 / 2 − 2.54) / 1.526) = 5. Rows were floor((19.308 − 1.57) / 2.86) = 6. This gives 2 × 5 × 6 = 60 cases with x = 12.12 ± (1.118 + (i + 0.5) × 1.526) and z = −13.8 + 1.95 − 19.308 / 2 + 2.86j, starting both indices at zero. Their rectangular envelope covered 17.496 × 15.405 = 269.5 m² including aisles. The main selectable group spans 15.516 × 9.380 ≈ 145.5 m², about 46% smaller. The old blockers themselves covered 60 × 1.526 × 1.105 ≈ 101.2 m². Summing the new reference footprints once per case or grouped block gives roughly 63.2 m² before handles and shell thickness.

### Main map cases in 4200

Within the 681 records, 43 Cabinet values define **four paired runs of 40 case footprints in total plus three narrow-compartment blocks**. Use the middle of each footprint to locate a case. The broad cases measure about 1.067 m across local x and 1.346 m along z, with housing up to about 1.09 m across x. Cases 9–14 measure about 0.762 × 1.397 m. The long edges and likely drawer fronts run almost parallel to local **z**. The centerlines drift roughly +0.01 m in x per 1.35 m along z. The low-x half of each pair plausibly opens south and the high-x half north. These pull directions are inferred from adjacency.

All entries read from west to east in increasing local z. Local x gives the start and end of a run. Tops are the highest selectable geometry above the scene floor, in meters. A repeated value applies to all cases in the run.

| Cabinet order | Local x | Local z centers | Selectable tops |
| --- | --- | --- | --- |
| 1 → 4 | 4.03…4.06 | −16.77, −15.42, −14.07, −12.72 | 0.92 |
| 8 → 5 | 5.10…5.13 | −16.77, −15.42, −14.07, −12.72 | 0.92 |
| 9 → 14 | 7.60…7.64 | −16.74, −15.34, −13.94, −12.53, −11.13, −9.73 | 1.11 |
| 19 → 15 | 8.58…8.61 | −16.36, −15.01, −12.45, −11.10, −9.75 | 0.80, then 1.32 |
| 20 → 25 | 11.23…11.28 | −16.51, −15.16, −13.81, −12.46, −11.12, −9.77 | 1.72, 1.72, 1.61, 1.61, 1.72, 1.72 |
| 30 → 26 | 12.31…12.35 | −15.17, −13.82, −12.47, −11.12, −9.77 | 1.72 |
| 32 → 36 | 14.79…14.83 | −15.59, −14.24, −12.89, −11.54, −10.19 | 1.72, 1.72, 2.01, 1.72, 1.72 |
| 41 → 37 | 15.86…15.91 | −16.44, −15.09, −12.90, −11.55, −10.20 | 1.76, then 1.72 |
| 48, 49, 50 | 18.49, 18.48, 18.26 | −15.26, −13.22, −9.93 | 1.02, 1.25, 1.02 |

The last three blocks span approximately 1.04 × 3.71, 0.91 × 0.36 and 1.02 × 3.71 m in x × z. They contain 32, 4 and 32 distinct planar subdivisions respectively. Do not duplicate a row at Cabinet 31 or merge the detached Cabinet 41 with its namesake in the main group. Cases 9–14 are represented by whole solids. Most other broad units have drawers about 0.080 m high over a 0.114 m base. Cabinet 34 has 25 selectable tiers. The missing base under some cases may be a modeling omission.

For vertical verification, the [selectable 3D layer](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL4/SceneServer/layers/0?f=pjson) supplies the buffer layout. Use each [node’s](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL4/SceneServer/layers/0/nodepages/0?f=json) geometry resource at `nodes/{resource}/geometries/0`. Read per-feature face ranges, add the node center elevation to the referenced vertices' z coordinates and join feature IDs to OBJECTID. This reproduced all 801 IDs with a total elevation range of 0…2.012 m. The planar feature query alone gives no drawer heights.

### Clearance and rendering budget

Repeating the vertex check on all 106 [nonselectable parts](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL3/SceneServer/layers/0?f=pjson) identifies 91 in the main group. Their top caps bring the first pair to 0.928 m, cases 9–14 to 1.158 m, 15–18 to 1.330 m and 19 to 0.814 m. The last two pairs reach 1.733 m except cases 22–23 at 1.618 m, 34 at 2.021 m and 41 at 1.798 m. Blocks 48–50 reach 1.067, 1.270 and 1.067 m. The tallest case leaves 2.970 − 2.021 = 0.949 m below the [simulator ceiling](../src/interiorProgram.ts). The scene wall height would give 1.027 m. Neither number establishes an actual clear distance below light fixtures.

Subtracting the maximum x of each run from the minimum x of the next gives gaps of 1.54, 1.54, 1.36 and 1.30 m from south to north. These are bounds on the selectable shapes. The [rounded refit](../src/mapFiles.ts) and [blockers](../src/fitSuites.ts) allow 0.06 m extra on each drawer side, leaving 1.47, 1.49, 1.30 and 1.225 m between adjacent runs at their narrowest bounds. The main bank passed [reachability and all four aisle sweeps](../tests/interiors.mjs) with a 0.26 m radius capsule. The sweeps sample every 0.10 m from z −18.6 toward −7.4 at x 6.43, 9.92, 13.56 and 17.08.

The old case bodies and drawer hardware alone cost 60 × (3 + 10 × 4) = 2,580 box calls before batching, excluding shadows, books and folios. The 681 selectable records include 571 ordinary drawer shapes, six whole solids and 104 narrow subdivisions. The refit uses 43 × 3 body boxes, 571 × 4 drawer boxes, 6 × 2 cabinet details and 33 × 4 representative slot details, or **2,557 boxes**. There are 43 case blockers covering about 66.2 m². These are construction counts. Measure actual render calls and frame times on the finished scene.

### Static check after the refit

Matching the [43 rounded centers](../src/mapFiles.ts) by the Cabinet order above to the midpoint of each source footprint envelope gives 0.013 m mean planar error, 0.015 m RMS and 0.030 m maximum. The rounded case bodies span x 3.520…19.005 and z −17.440…−8.080. Including handle allowance takes the low-x edge to 3.460. The tallest modeled top including its 0.022 m wooden cap is 2.032 m, 0.011 m above the source maximum. These residuals describe agreement with the design reference used for the fit. They provide no estimate of survey accuracy.

### Detached cases at the wing junction, deferred

The 120 records form two staggered rows of seven cases in total, each about 1.34 × 1.07 m along local x × z. Heights include the separate top caps. The [2026 library map](https://www.lib.umd.edu/sites/default/files/2026-08/McK%20Map%20for%20Web%20-%20Floor%204%20%282026%29.png) confirms ramps at the junction and Maps/Atlases in the west wing. It gives no drawer dimensions or grade.

| Cabinet order | Centers (x, z), m | Tops, m |
| --- | --- | --- |
| 47, 46, 45, 44 | (5.30, 0.39), (6.96, 0.41), (9.65, 0.42), (11.06, 0.43) | 1.33, 1.33, 1.73, 1.73 |
| 43, 42, 41 | (13.11, −0.73), (14.46, −0.73), (15.83, −0.71) | 1.33, 1.73, 1.33 |

The second row extends about 0.46 m into the [4200F and 4200G study zones](../src/libraryPlan.ts), which end at z −0.80 and −0.79. The cases miss both desks. The conflict is with the surrounding construction. The [simulated junction](../src/mappedInterior.ts) is level and open. In the tour, [walls 4 and 5](https://services1.arcgis.com/qTQ6qYkHpxlu0G82/arcgis/rest/services/McK_3D_Tour_Final_WSL1/FeatureServer/1/query?objectIds=3%2C4%2C5%2C6&outFields=OBJECTID&outSR=6487&returnGeometry=true&f=pjson) rise 3.05 m behind the two rows. Low returns 3 and 6 rise 1.07 m. At x 20.64, return 3 spans about z −2.58…−2.34, overlapping the [4200G chair blocker](../src/interiorFurniture.ts) at z −2.58…−2.07. Verify ramp landings, wall ends and current seating together before fitting the seven cases. Then test both approaches and the chair exit. The four main aisle sweeps stop well west of this junction.

### Independent views and design history

- A [UMD computer science panorama example](https://www.cs.umd.edu/~egolub/Photojournalism360/HowTo/) opens the [Testudo viewpoint](https://www.cs.umd.edu/~egolub/Photojournalism360/HowTo/index360still01.html). Its public [equirectangular photo](https://www.cs.umd.edu/~egolub/Photojournalism360/HowTo/McKeldinMall360.jpg) is 4096 × 2048, with Ricoh Theta S metadata dated 23 February 2017. Validate the camera position and horizon before checking angular relationships among the doors, statue and Mall. The metadata may date processing. A single panorama has no depth solution.
- [Marshall Craft’s first-floor study](https://mcadesign.flywheelsites.com/portfolio/university-of-maryland-college-park-mckeldin-library/) describes a 39,286 ft² scope, lobby and staircase history. [UMD’s 2012 reprogramming report](https://api.drum.lib.umd.edu/server/api/core/bitstreams/c0110ee5-14db-4f42-b871-a84a175f045c/content) describes participatory planning. Neither establishes the current finished layout. The [campus tour](https://umd.edu/visit) links a McKeldin Mall and Library video.

## Stamp 163 and Edward St. John 226

| Source | Useful scope and cautions |
| --- | --- |
| [2012 UMD conference booklet, PDF pp. 9–10](https://icn2012.umd.edu/docs/ICN2012_ONLINE_wbookmarks_AUG01.pdf#page=9) | Inspected the four historical drawings. Printed pp. 7–8 show the basement through second, with partitions, column lines and stairs visible behind the conference labels. G identifies Food Court 0496. Level 1 identifies Gallery 1220 beside the central opening and the Grand Ballroom. Level 2 identifies the Colony Ballroom. Check against [visitor maps](https://stamp.umd.edu/visit/building_map) before tracing any span. The two publications could inherit a common drawing. |
| [Grunley project record](https://grunley.com/portfolio-project/umcp-stamp-adele-h-student-union/) and [UMD food court and Book Center images](https://today.umd.edu/what-it-takes-running-the-stamp-student-union) | Grunley identifies CHK as architect and describes 282,000 ft² of existing building and a 30,000 ft² addition. Its scope includes dining, a two-level bookstore, paving and retaining walls. The court photograph identifier suggests January 2020. Neither area constrains the dining rectangle. |
| [Avancé concept brochure](https://stamp.umd.edu/sites/default/files/2022-07/SIS%20Brochure.pdf) and [Kalmia project record](https://www.kalmiaconstruction.com/portfolio/umd-stamp-student-union/) | The brochure was produced in 2015–16. The 11,000 ft² Student Involvement Suite and its renderings concern student offices. Do not reuse a reception image to infer the Main information desk. |
| [Wallace Montgomery](https://www.wallacemontgomery.com/project/stamp-student-union/), [DPR](https://www.dpr.com/projects/university-of-maryland-stamp-student-union-north-entrance-renovation) and [Floura Teeter](https://www.flourateeter.com/portfolio/stamp-student-union-north-entrance/) | Site, plaza, vestibule and landscape evidence for the **north** approach. Wallace Montgomery describes civil design and demolition plans. No public signed drawing set was located. |
| [Ayers Saint Gross](https://ayerssaintgross.com/work/project/university-of-maryland-edward-st-john-learning-and-teaching-center/) and [architect’s gallery](https://architizer.com/projects/edward-st-john-learning-and-teaching-center-university-of-maryland/) | The 2017 project record provides multiple angles of the red feature stair, daylit landings, old/new corridor junction, teaching spaces and exterior entries. Prioritize a common camera fit to those stair views. They do not establish the geometry of every stair core. |
| [Clark’s 2014 invitation](https://mwmca.org/multimedias/opportunityFiles/attachment935.pdf), [construction account](https://www.sashamarks.com/project-2) and [Clark’s finished project](https://www.clarkconstruction.com/our-work/projects/umd-edward-st-john-learning-teaching-center) | The invitation separates three bid packages. Access to the plan room required arrangements. It gives 183,000 GSF, the architect gives 187,000 GSF, and Clark’s project description gives 95,800 ft². Differences in scope or phase are unresolved. Reject whole-building rescaling from any one figure. |

## The other thirteen buildings

| Buildings | Additional leads and limits |
| --- | --- |
| Miller Administration 077 | [Whitman, Requardt & Associates](https://wrallp.com/our-work/main-administration-building) documents the elevator insertion, preserved roof profile, first-floor paneling and terrazzo infill. Use the old Main Administration name when requesting the renovation drawings. |
| Chincoteague 059 | [Marshall Craft](https://www.mca.design/umcp-gallery) identifies the former Journalism Building. [UMD](https://sustainability.umd.edu/buildings) and a [2012 account by the glass fabricator](https://lookingatglass.wordpress.com/2012/08/09/chincoteague-hall/) report 22,648 ft². The fabricator describes six panels in an approximately 8 × 7 ft installation, about 2.44 × 2.13 m. Check location and orientation. This gives a size reference only. Artwork reproduction rights remain unresolved. |
| H.J. Patterson 073 | [UMD renovation record](https://sustainability.umd.edu/buildings) covers Wing 1. [University Archives’ 2017 campaign](https://hornbakelibrary.wordpress.com/2017/05/11/best-of-the-building-campaign/) specifically mentions the renovated café. Separate it from the other wings. |
| Francis Scott Key 048, Taliaferro 043, Jiménez 034, Marie Mount 046, Skinner 044 and Woods 047 | [Arts and Humanities facilities](https://arhu.umd.edu/about/facilities) and the [archive campaign](https://hornbakelibrary.wordpress.com/2017/05/11/best-of-the-building-campaign/) supply identity and period context. Search separately by number where a county object combines buildings. The [2024 construction map](https://maps.umd.edu/PDFs/construction-activity/P%26C_Construction_Activity_Map_January_2024.pdf) is a phase lead only. No usable measured interior model surfaced in the targeted project and repository searches. |
| Lee 071 and Mitchell 052 | [UMD exterior door replacement policy](https://facilities.umd.edu/sites/default/files/DCFS/DCFS2023/01_83_16_2023_0.pdf) explicitly includes these two and Main Administration in the historic approach. Its wood preference describes a design standard. Installed material, leaf widths and operators still need inspection. |
| Symons 076 and Tydings 042 | [2017 planning update](https://facilities.umd.edu/sites/default/files/2023-01/Master%20Plan%20Update%202017.pdf) documents a planning period. The [campus guide](https://www.ugst.umd.edu/quietspaces/centralcampus.html) provides visual context. Neither supersedes the [existing control study](hall-alignment.md). No new independent dimensioned plans were confirmed. |

## Access and next verification

The [Facilities Archival Library contact page](https://facilities.umd.edu/form/contact-archives) describes institutional sign-in and appointments. [UMD’s School of Architecture resources](https://arch.umd.edu/student-experience/student-resources/research-tools-resources) describes educational reference access and copyright limits. [UMD’s school drawing rescue project](https://drum.lib.umd.edu/items/f301a15a-9858-42c5-8491-587b0187c1f6) concerns another building. I found no in-scope campus scan on public Matterport, Sketchfab or 3D Warehouse listings. No credentials were used, forms submitted or people contacted.

For a future authorized request, identify building, level, project phase and drawing date. Ask for released architectural sheets or simplified public-area geometry, dimension lines, datum, revision status and written derivative-use terms. Start with the fourth-floor west junction at McKeldin, Stamp’s lower concourse and open bay, and the ESJ north and west landings. Keep restricted systems and nonpublic spaces out of the request. Compare a held-out cross-section or independently measured aisle before accepting changes.
