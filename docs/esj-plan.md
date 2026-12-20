# Edward St. John

The [Provost’s floor maps](https://provost.umd.edu/resources/esjmaps) place the rooms relative to the main entrances, the concourse and each other. The [inventory](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) sets net room areas. The [space guide](https://provost.umd.edu/resources/esjspaces) and [classroom photos](room-photos.md) help identify furniture and finishes. A photograph of desks inside a room cannot establish where its door sits in a corridor.

## What to look for

- On 1, arriving from the Mall, the atrium is on the left of the tiered 1224. Round-table 1202 is across the concourse, toward Campus Drive. A row of five huddle rooms, 1204 through 1212, backs onto 1202. The other pair, 1230 and 1232, faces the atrium.
- On G, the large 0202 and 0224 rooms face one another, with 0201 farther west and 0215 on the northeast side of the teaching core.
- On 2, the teaching rooms run west to east through 2204, 2208, 2212 and 2309. The chemistry wing continues east. Academy Loft 2101 uses its own entrance.
- Basement classrooms B0320, B0322 and B0324 follow one another toward the south at the east end.

The [project engineer’s gallery](https://muellerassoc.com/projects/higher-education/edward-st-john-learning-teaching-center/) shows the red stair through the glass behind the tables, the stainless handrails, narrow slot lights and light worktops. The [UMD technology photo](https://it.umd.edu/sites/default/files/styles/optimized/public/2025-07/UMDVideoConferencingScreen_0015.jpg?itok=fiqHwtt6) shows wood below the glass, smooth ceilings, paired downlights and tables outside the rooms. The model uses these details to give the approach and the view back from a classroom a common landmark.

## Mall to Campus Drive in both directions

The [official approach guide](https://provost.umd.edu/resources/esjaccess) distinguishes automatic doors from manual doors. Read it with the [floor maps](https://provost.umd.edu/resources/esjmaps). Both sides of each floor share one plan, even when you arrive from outside at a different door. The simulator identifies the modeled accessible entrances in the Buildings list and on the floor diagrams. A sign identifies a route in the simulation. It cannot confirm current real-world access.

| Level and ID | World x, z in m | Sill y in m | Approach and confidence |
| --- | --- | --- | --- |
| G · ESJ-G | 44.01, −83.04 | 6.74 | South of the concourse, east of the historic stair. Step-free Mall entry. |
| G · ESJ-G-southwest | −5.80, −116.35 | 4.49 | The southwest ramp descends toward the lounge. A separately sheltered pair represents that entrance. |
| G · ESJ-G-hornbake | 64.85, −160.92 | 4.51 | The exit faces Hornbake. Take the ramp on the east side of the stair for a step-free crossing. |
| 1 · ESJ-1 | 32.02, −80.59 | 8.09 | The historic columned front and its stair. |
| 1 · ESJ-1-patterson | 2.80, −126.03 | 9.99 | West side facing H.J. Patterson, closest to the Mall. Marked accessible. |
| 1 · ESJ-1-lobby | 1.34, −149.86 | 9.98 | Second west bank near Campus Drive. The guide says the doors lack automatic openers. |

**What is fitted.** The guide and plans establish sides, order, floor connections and ramp landmarks with high confidence. The existing porch fits, exterior walls, terrain samples and simplified plan constrain the coordinates in this table. These are model values rounded for debugging. Threshold centers, tread count, operator appearance and grades have lower confidence. The checks in [doorFrame.test.mjs](../tests/doorFrame.test.mjs) verify transformed openings against approximate control points and round-trip coordinates. The controls cannot validate centimeter accuracy. The southwest profile drops 3.20 m over a 36.42 m run before the lower landing. Its uniform slope is an approximation. Neither this nor the Hornbake profile establishes real ramp compliance.

**What is simplified.** One working pair represents each bank. The interior uses a planar floor. When looking out, the exterior camera blends to the local sill between 14 and 2 m from it. The actual transitions in the concourse need a measured section. The east delivery entrance facing Symons has an automatic exterior door, a manual interior door and a nearby elevator according to the guide. It remains unmodeled until the landing and intervening partition can be placed together. The original independent Mall entrance to Loft 2101 remains separate from the second-floor corridor.

**Checks.** From G, walk to the northeast exit and turn east onto the ramp before the steps. Return from Campus Drive by the west accessible entrance on 1, take the elevator down and exit G to the Mall. Also enter the historic portico on 1 and return through the manual lobby. Reverse all routes. [The continuous visit](../tests/visitorWalk.mjs) includes same-floor crossings, stairs, elevator-only journeys and the Loft. The [rendered walk](../tests/renderedWalk.mjs) exercises the connected route with the HUD hidden. Follow [the public route through Stamp](stamp-interior.md) for the next section.

## Limits of the reconstruction

The [floor geometry](../src/esjPlan.ts) uses a local grid in metres. Increasing X goes east and increasing Z goes toward the Mall. The [exterior reference](facade-pass.md#two-different-elevations-at-edward-st-john) gives the overall scale. The interior simplifies the angled walls into rectangular runs. Each floor has its own origin, so alignment between levels, stair positions, door offsets, unnumbered closed spaces and exact dimensions remain estimates. The open stair is modeled from the concourse, with the walkable flight inside the landing using the shared stair model. Level 3 has no visitor destination in this build. This model is unsuitable for real-world navigation.

## Views from floors without a Mall door

The [public floor maps](https://provost.umd.edu/resources/esjmaps) show the 2204–2212 band above the north side of 1 and place the basement lounge west of the B0320 group. Prior views projected from each floor's local south landing as if the landing were a street entrance. That put the second-floor windows over the lawn and moved the basement toward the west wing. Saved indoor poses and furniture should stay in their original rooms.

The projection now uses a separate point for the actual entrance datum. The north face on 1 is at −39 relative to the interior origin and the sill is at +39. The matching face on 2 is at −24, so the sill projects to +54. This moves the level 2 view north by 39 m. The [window comparison](gis-model-search.md) gave a north extreme 40.24 m too far south before and 1.25 m south afterward. The south extreme ends 16.01 m short of the entire external layer. The isolated Loft is a separate visit. Extending the main corridor to match that extreme would create unsupported rooms over the green roof.

On B, register the east wall at +24 to +47 on G. The paired eastern stair symbols on the published drawings are about 398 and 265 pixels apart on B and G respectively at the reviewed render size. Transferring the northern limit of the drawn visitor area places it about 15 m behind the G north facade. At B z = −20 and G z ≈ −21 this gives an entrance datum of (−23, 39). This is an approximate fit to the occupied wing. The [full floor layer](gis-model-search.md#floor-envelopes-from-the-public-routing-model) independently places the eastern edge of B within 2 cm of G and includes space farther north and south, in the grayed-out areas of the visitor map. The projected basement pane range is now x 23.92…90.37, z −143.14…−109.49. The western pane falls about 7.57 m outside the indexed basement spaces. The 2019 windows also start much farther east. A basement section and light-well survey are needed to decide where glazing belongs. Do not stretch this partial visitor floor to the full external envelope.

The exterior eye, world location, acoustic listener and well depths use one offset. The camera and registration tests exercise all four levels and separate the origin from the spawn and stair landing. Reproduce with `WINDOWS=1 npm run test:geometry`. The script reports modeled interior pane extrema projected into world space. The window service and floor service can share CAD ancestry, so count them as one external source.
