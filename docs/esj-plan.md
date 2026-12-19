# Edward St. John

The [Provost’s floor maps](https://provost.umd.edu/resources/esjmaps) place the rooms relative to the main entrances, the concourse and each other. The [inventory](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) sets net room areas. The [space guide](https://provost.umd.edu/resources/esjspaces) and [classroom photos](room-photos.md) help identify furniture and finishes. A photograph of desks inside a room cannot establish where its door sits in a corridor.

## What to look for

- On 1, arriving from the Mall, the atrium is on the left of the tiered 1224. Round-table 1202 is across the concourse, toward Campus Drive. A row of five huddle rooms, 1204 through 1212, backs onto 1202. The other pair, 1230 and 1232, faces the atrium.
- On G, the large 0202 and 0224 rooms face one another, with 0201 farther west and 0215 on the northeast side of the teaching core.
- On 2, the teaching rooms run west to east through 2204, 2208, 2212 and 2309. The chemistry wing continues east. Academy Loft 2101 uses its own entrance.
- Basement classrooms B0320, B0322 and B0324 follow one another toward the south at the east end.

The [project engineer’s gallery](https://muellerassoc.com/projects/higher-education/edward-st-john-learning-teaching-center/) shows the red stair through the glass behind the tables, the stainless handrails, narrow slot lights and light worktops. The [UMD technology photo](https://it.umd.edu/sites/default/files/styles/optimized/public/2025-07/UMDVideoConferencingScreen_0015.jpg?itok=fiqHwtt6) shows wood below the glass, smooth ceilings, paired downlights and tables outside the rooms. The model uses these details to give the approach and the view back from a classroom a common landmark.

## Limits of the reconstruction

The [floor geometry](../src/esjPlan.ts) uses a local grid in metres. Increasing X goes east and increasing Z goes toward the Mall. The [exterior reference](facade-pass.md#two-different-elevations-at-edward-st-john) gives the overall scale. The interior simplifies the angled walls into rectangular runs. Each floor has its own origin, so alignment between levels, stair positions, door offsets, unnumbered closed spaces and exact dimensions remain estimates. The open stair is modeled from the concourse, with the walkable flight inside the landing using the shared stair model. Level 3 has no visitor destination in this build. This model is unsuitable for real-world navigation.
