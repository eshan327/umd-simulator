# Inside Stamp from the food court to Gallery 1220

The public walk in building 163 covers part of G and 1. Use **SSU** in building data. The search also accepts STU. The two entrances have different elevations and serve different floors. See [Campus Drive and the Stamp approaches](stamp-evidence.md) for the landing surveys, coordinate system and exterior sources.

## What a visitor can follow

1. At the southeast entrance on G, follow the passage west along the Book Center frontage. Turn north into the food court, then return to its south end. The switchback stairs lead up one level. For the elevator, continue west to the southwest corner, call the car, board and choose 1.
2. On 1, follow the walk east of the open dining area. Gallery 1220 opens on the right through a white glazed partition. Return south past the Information Desk and leave through Main. Use the portico steps or follow the deck west to the terrace approach. From the west, stay on the deck until clear of the rail before turning to face the center doors.
3. In reverse, the Main doors put the Information Desk on the right. Look down into the dining area from the rail, visit the gallery, then descend by the stairs or the southwest elevator. Leave G by following the long corridor east to the southeast doors.

## Evidence for the layout

The [Stamp visitor maps](https://stamp.umd.edu/visit/building_map) distinguish basement, ground, first, second and third levels. The fall 2026 [ground](https://stamp.umd.edu/sites/default/files/inline-images/FA26_STAMP%20Updated%20Floorplans%20and%20KeyFloorplan_GroundFloor_0.jpg) and [first](https://stamp.umd.edu/sites/default/files/inline-images/FA26_STAMP%20Updated%20Floorplans%20and%20KeyFloorplan_FirstFloor.jpg) maps establish the entrances, order of landmarks, court opening, stairs and elevator symbols. The [gallery listing](https://stamp.umd.edu/visit/explore_our_spaces/stamp_gallery) gives 1220 on 1. [Visitor directions](https://stamp.umd.edu/visit/stamp_gallery/contact_us) place the gallery upstairs from the court. The floor above the open bay must allow a view down. The gallery occupies the adjacent east side.

The [building access guide](https://stamp.umd.edu/visit/accessibility_resources) supports sidewalk or ramp access, automatic doors and elevators. The southwest symbol on the maps matches a point in the [UMD elevator layer](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/CampusServices/FeatureServer/18), object 78. Its projected easting 404745.913 and northing 146665.426 give world x −254.087 and z −215.426 m. This point anchors the car on both floors. The door orientation, car size, call controls, switchback shape and exact corridors are inferred. The model cannot establish accessibility compliance or current service.

### Reproducing the fit

For the two 801 × 801 images, read pixels from the upper left. A rough registration of the ground plan against the building outline gives x ≈ 0.174u − 275.8 and z ≈ 0.173v − 321.7 m. On the first plan, add 9.5 to u and 14.5 to v before applying those expressions. Labels occupy several meters at this scale. The location of a printed label is a weak constraint on the footprint of a room.

| Feature | Map estimate in world x, z (m) | Model center in world x, z (m) | Interpretation |
| --- | --- | --- | --- |
| Court, G near pixel 295, 500 | −224.47, −235.20 | −224.48, −233.23 | The dining marker is about 2 m south of the label estimate. |
| Gallery, 1 near pixel 350, 445 | −213.25, −242.21 | −213.18, −242.06 | This comparison moved the first draft 9.5 m north. It is a fit control. |

[stampPlan.ts](../src/stampPlan.ts) sets the local origin of each approach at its own sill, with the entrance at local x 0 and z equal to the floor's bridge. Rotate local x and z minus bridge by the door yaw and translate by the sill to recover world coordinates. The two landings give a 4.35 m floor separation. The common elevator center and rise agree by construction. The stair reference point 2.6 m west of the stair edge projects to (−224.02, −216.23) on G and (−224.00, −215.40) on 1. The 0.83 m disagreement in northing remains unresolved. Aligning the interior furniture in each view keeps the two renderings of the open bay consistent.

As a containment check, transform the four corners of each public wing and test them against the [county building polygon](https://gis.princegeorgescountymd.gov/arcgis/rest/services/Cultural/Cultural/MapServer/12), feature 1257947. All 16 ground and 20 first-floor corners were inside. The lower entrance touches the edge within rounding precision. This checks gross extent only. A measured walk from each sill to the stairs and a scaled plan showing the elevator door and balcony would test the remaining offsets independently.

## Ground concourse and Book Center

The [fall 2026 ground plan](https://stamp.umd.edu/sites/default/files/inline-images/FA26_STAMP%20Updated%20Floorplans%20and%20KeyFloorplan_GroundFloor_0.jpg) shows the Book Center along the south side of the building, with three small projections opposite the Food Court stairs. Its printed name sits far west of the doorways. A first pass ran a continuous timber storefront toward the southeast doors, placing the shop in the bank and stair bays. That version is retired.

- **Door positions.** See item 23 on [printed page 7, PDF page 9, ICN 2012 booklet](https://icn2012.umd.edu/docs/ICN2012_ONLINE_wbookmarks_AUG01.pdf#page=9). The north wall has two double doors between three projections. At a 9,600 px page height, crop from (1,400, 7,140) with a 1,350 × 740 px window. The stair axis falls at about 721 px across the crop. The pairs fall near 650 and 795, about 48 px across each pair. Assuming a 1.82 m pair gives about 0.038 m per pixel and 5.5 m between centers. The model uses 5.4 m, a 14.7 m opening and an approximately 0.9 m recess. These are estimates. The old and new plans may share a source. The [Henson Day location](https://innovate.umd.edu/hensonday2025) independently places the store by the food court.
- **Door appearance.** The [UMD leadership program photo](https://smlp.umd.edu/images/resources.jpeg) shows red frames, paired door leaves, narrow divided sidelights, yellow piers with black diagonals, a dark fascia with pale serif capitals and alternating warm and pale bands across the terrazzo. The [image on UMD’s Henson Day page](https://innovate.umd.edu/sites/default/files/2025-09/University%20Book%20Center%20Stamp.png) shows an earlier-looking ochre finish, a dark red return and similar glazing. The page date cannot establish the paint date. Use the red scheme provisionally. Both views support the name. Only one fascia is lettered, with the bay assignment inferred from the display on the right. Check against a dated wide photograph before changing it. Stock, shelving, floor band spacing and lights are estimates. Temporary promotional displays are omitted.
- **East end.** The current bank marker near u = 524 projects to world x ≈ −184.6 m. Two public [front](https://www.linkedin.com/posts/matt-mcshane-a07581108_yesterday-marked-the-1st-anniversary-of-m-activity-6768559483808440320-geYK) and [oblique](https://www.linkedin.com/posts/brittanyaddison_yesterday-marked-our-1-year-anniversary-of-activity-6768563336977113088-RP0Q) anniversary photographs show the glass door pair offset toward the left, a side window, pale timber floor, rounded white counter, two chairs and a lamp. These are views of the same fit-out. Use the shapes and colors as a reference. Leave the mural, graphics and temporary contents out. The window width, shallow room depth and 2026 fit-out need a further check.
- **Opposite wall.** The 2012 plan locates three pairs of leaves to the east of the central stairs along the northern edge of the passage. The 2026 plan retains the two retail units there. The dark inset doors, heights and pier spacing remain estimates. None of these shops, the secondary stair or the lift into the bookstore is open to visitors in this build.

The [placement checks](../tests/stamp.test.mjs) project the modeled frontage back onto the ground plan. Inspect `book-center-SSU`, `book-center-reverse-SSU`, `shops-SSU` and `east-concourse-SSU` in the [camera survey](../scripts/survey-views.mjs). In the east corridor view the bands became wavy when rendered as separate strips. They now use the same filtered terrazzo surface at every distance, retaining the close view and averaging the subpixel pattern. Validate the route with the southwest elevator as well as the central stair. The three projecting piers have pedestrian collision.

## Materials and hours

- Directions and entrance labels belong to the optional interface. The ground map establishes the route but supplies no evidence for arrows or overhead signage. The reconstruction leaves the concourse, Information Desk and gallery free of invented text.
- [UMD dining photograph](https://cvs.umd.edu/sites/default/files/inline-images/Student%20Union%20food%20court.jpg) shows terracotta paving with pale bands, purple piers, light rails, framed panels over the counters and dark tables with light chairs. The same view shows a shallow curved ceiling, light along its edge, an analog clock and open-backed pale wood chairs with thin metal legs. Both walkable floors share the same seat silhouettes and clock time. The clock end, radii, section and spacing are estimates. The small artwork on the dial and the historic photo collages remain unresolved. The 56 dining seats and four upper bench positions are representative. Furniture counts, counter assignments and colors in fall 2026 are unconfirmed.
- [UMD gallery interior](https://cvs.umd.edu/sites/default/files/styles/optimized/public/2022-01/stampart.jpg) shows pale walls and posts, wood flooring and track lights. The [Clio entrance photograph](https://theclio.com/entry/200571) supports the white divided glazing toward the corridor. [stampInterior.ts](../src/stampInterior.ts) models the permanent partition, piers, track and floor. It omits temporary exhibitions. Photographs and floor maps are references only. No runtime downloads are needed.
- [Fall 2026 building hours](https://stamp.umd.edu/visit/hours_operation) govern entry in the simulator. Monday through Thursday run 7 am to midnight, Friday 7 am to 1:30 am, Saturday 8 am to 1:30 am and Sunday 11 am to midnight. Weekend early openings after midnight carry over from the preceding evening. The normal term repeats on the simulator calendar. The [Gallery schedule](https://stamp.umd.edu/visit/explore_our_spaces/stamp_gallery) applies separately. Monday through Thursday run 10 am to 8 pm, Friday 10 am to 5 pm, Saturday 11 am to 5 pm and Sunday closed. The glass pair closes to incoming visitors. Visitors inside retain an exit. No holiday, shop or exhibition-specific exceptions are modeled.

## Scope and checks

Other entrances, shops, event rooms, basement, second and third floors remain outside this walk. The third-floor access behind the Information Desk should be distinguished from the southwest car. [Room data](https://stamp.umd.edu/host_event/rooms_capacities_rates) distinguish Grand Ballroom 1206 and Colony Ballroom 2203. Colony's listed 98 × 72 ft implies 7,056 ft², while its published area is 6,480 ft². Keep that discrepancy open before extending the map. The [DPR](https://www.dpr.com/projects/university-of-maryland-stamp-student-union-north-entrance-renovation) and [Floura Teeter](https://www.flourateeter.com/portfolio/stamp-student-union-north-entrance/) renovation references describe the north entrance. Neither supplies the position of the south Information Desk.

Run with Node 24 and project dependencies. Browser checks use local Chrome or Playwright Chromium.

| Command | What it checks |
| --- | --- |
| `node --test tests/stamp.test.mjs` | Search, entry floor, overnight hours, stair offsets, lift registration and common elevation. |
| `BUILDINGS=SSU node --test tests/interiors.mjs` | Interior mesh, seating, windows, transitions and room reachability. |
| `npm run test:visit` | Door alignment, real controller movement and collision, both destinations, stair and elevator trips, Campus Drive, both ESJ floors and the reverse routes. |

The [visitor test](../tests/visitorWalk.mjs) places the walker once per connected round trip. The step-free path uses the ESJ northeast ramp, Stamp west terrace, both elevators and the accessible west entrance by H.J. Patterson. The stairs path uses the north steps, Stamp switchback and main steps, and ESJ's manual Campus Drive lobby. A separate check walks all linked ESJ doors on each floor and visits the isolated Loft. Set `BUILDINGS=ESJ` or `BUILDINGS=SSU` to isolate a building and skip the connected trip.

By default ten additional Stamp backtracks alternate stair and elevator use. Each round retreats to the original outdoor area, detaches and disposes the northern scene, checks disposal events on geometry, materials and maps, reloads and records post-collection JavaScript heap. Set `ROUNDS` to shorten debugging runs. The test uses fixed simulation steps, in-memory bundling and placeholder texture loading. Live loading, GPU memory, rendering speed, lighting, audio and the offline build need separate checks.

## Rendered return trip

Build the same revision for both editions and serve the production preview. Run [renderedWalk.mjs](../tests/renderedWalk.mjs) with Chrome. For example, with the preview on port 4181 and the offline file in its default location, run

```sh
URL=http://127.0.0.1:4181/ PORTABLE=portable/McKeldin-Mall.html OUT=test-results/rendered-walk node tests/renderedWalk.mjs
```

The test plans the step-free trip on a separate page. In each production build it uses the directory once to reach ESJ G, hides the interface with H and drives the complete circuit with pointer drags, W, E and the car buttons. Shift speeds up straight sections of at least 5 m. The file edition runs with the browser offline. To isolate an edition set `EDITION=served` or `EDITION=portable`.

Inspect each edition's `walk.json` and numbered views in travel order. Look for seams at the doors, the lower dining floor visible through the upper rail, continuous paving across Campus Drive and consistent approaches on the reverse walk. The browser clock advances in frames of up to 100 ms to make walking distances repeatable. Use separate real-time tests for performance and walking times.
