# Where the rooms came from

[Visit the Mall](https://eshan327.github.io/umd-simulator/) · [All floors](floor-audit.md) · [Service desks](student-desks.md) · [Library guide](library-rooms.md) · [Classroom photographs](room-photos.md)

Press **B** and search for a room such as **WDS 1111A** or **MCK 2100M**. Inside a building, open the floor guide to locate an individual doorway. The game models 748 distinct room numbers from the Facilities inventory and eight additional destinations from service and visitor guides. Real appointments, bookings, eligibility and building access still apply.

Earlier screenshots. See the [revised map cases](interior-model-search.md) and [review of simulated displays](exterior-signs.md#stamp-and-interior-lettering) for current conditions.

| Finding a study room | Atlas drawers on 4 |
| --- | --- |
| ![Study room highlighted in the library floor guide](district/study-finder.jpg) | ![Wide flat files with room between banks to browse maps](district/map-collection.jpg) |
| **Workshop at Edward St. John** | **Sundial on the Mall** |
| ![Paired displays and rolling chairs in ESJ 0201](district/workshop.jpg) | ![The dial and calendar inset into the brick plaza](district/sundial.jpg) |

## Accounting for all 4,059 rows

Each row has a single disposition in the local review. The seven columns following the record count sum to that count. A number can describe part of an open floor. Conversely, several accounting allocations can belong to one physical room.

| Building | Records | Modeled IDs | Circulation | Shared or repeated | Support and other | No confirmed visits | Omitted level | Conflict or limited |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [ESJ](floor-audit.md#esj) | 317 | 90 | 83 | 12 | 39 | 87 | 6 | 0 |
| [MMH](floor-audit.md#mmh) | 408 | 52 | 80 | 0 | 44 | 232 | 0 | 0 |
| [MCK](floor-audit.md#mck) | 662 | 246 | 124 | 3 | 49 | 123 | 104 | 13 |
| [ADM](floor-audit.md#adm) | 184 | 15 | 27 | 0 | 20 | 110 | 12 | 0 |
| [JMZ](floor-audit.md#jmz) | 218 | 50 | 42 | 0 | 33 | 92 | 0 | 1 |
| [HJP](floor-audit.md#hjp) | 368 | 52 | 55 | 7 | 43 | 206 | 5 | 0 |
| [SYM](floor-audit.md#sym) | 366 | 38 | 49 | 1 | 36 | 242 | 0 | 0 |
| [CHC](floor-audit.md#chc) | 112 | 16 | 19 | 0 | 13 | 64 | 0 | 0 |
| [KEY](floor-audit.md#key) | 171 | 31 | 34 | 0 | 26 | 79 | 0 | 1 |
| [WDS](floor-audit.md#wds) | 86 | 17 | 17 | 0 | 16 | 36 | 0 | 0 |
| [TYD](floor-audit.md#tyd) | 394 | 57 | 62 | 0 | 49 | 226 | 0 | 0 |
| [LEE](floor-audit.md#lee) | 166 | 17 | 17 | 1 | 17 | 114 | 0 | 0 |
| [MIT](floor-audit.md#mit) | 191 | 19 | 22 | 2 | 19 | 129 | 0 | 0 |
| [TLF](floor-audit.md#tlf) | 201 | 28 | 35 | 0 | 19 | 109 | 10 | 0 |
| [SKN](floor-audit.md#skn) | 215 | 20 | 40 | 0 | 18 | 133 | 4 | 0 |
| **Total** | 4059 | 748 | 706 | 26 | 441 | 1982 | 141 | 15 |

- The 748 IDs include 92 [general classrooms](room-photos.md), seven huddle rooms, two named seminar rooms, the Academy Loft, 124 further numbered [library spaces](library-rooms.md), 58 other instructional spaces, 181 amenities, 138 reading and gathering areas, 78 conference and meeting rooms, 63 service and student destinations and four counters. Each has an individual position in the simulation. These categories are mutually exclusive for counting purposes.
- The eight additional destinations are two unnumbered library booths, Mitchell admissions, the Graduate School in Lee, CMNS student services in Symons and three services in Marie Mount. The addresses come from [visitor information](student-desks.md). Their reception areas are estimates.
- Shared or repeated covers 18 further allocations and eight matching entries after stripping organization data. Different numbered allocations that share a room number can contribute to its area. Repeated matches do not create another room.
- The 706 circulation records inform shared circulation. The game does not reproduce all 706 separately. Some lounges, including Marie Mount 1399 and Tydings 1198, share the connecting hall. The remaining categories include plant, custodial, office, research and storage areas, conflicting sources and levels without confirmed student routes. Some of those rooms could admit students by arrangement. There is no exhaustive room-by-room permissions register in these sources.

## Evidence and limits

[Facilities](https://facilities.umd.edu/info-resources/building-inventory) supplied the inventory numbers, assigned use and area. The accompanying 74 drawings were reviewed at overview scale. They do not establish scale, door swings, furniture, opening hours or student permissions. Neither the drawings nor the raw inventory are redistributed. The [ESJ maps](https://provost.umd.edu/resources/esjmaps) and [McKeldin guide](https://www.lib.umd.edu/visit/libraries/mckeldin/navigate) give more context for groups of rooms. The fourth floor includes a flat-file bank based on the [map collection](https://lib.guides.umd.edu/mckmaps) and its [drawer catalog](https://mapcollection3d.umd.edu/). Assigning that bank to the open stacks in 4200 is an estimate.

The [floor program](../src/interiorProgram.ts) reads [separate layouts](floor-registration.md) for each stop. Wings, door lines, closed rooms and room order are authored in the same local coordinates. The [destination list](../src/roomPlan.ts) supplies the inventory identity, name, use and net area. The 90 carrels run around three sides of the library's back wing. Side lengths and wall coordinates are fitted, including rooms with known areas. Some wings extend past the outline of the separately rendered exterior. Additional lobby, service and collection details are interpretations. This is not an accessible route map or a measured architectural model.

Student-facing office selections use the public sources linked above. Lab, meeting, event and amenity uses are broader candidates based on the recorded function. The game allows a visit during modeled building hours even where a real student might need a class, reservation, key or appointment. A closed frontage means that the model has no student destination there. It does not imply a particular office or real physical barrier.

## Rechecking

A fresh checkout includes the [public area list](../src/visitAreas.ts), [aggregate counts by building](../scripts/mall-baseline.mjs) and [reference camera positions](../scripts/survey-views.mjs). `npm test` checks room identities, net areas and camera coverage. `npm run test:geometry` also checks routes, seat approaches and whether any indoor camera lands in a wall or furniture. These checks establish consistency within the reconstruction. They cannot confirm that a real corridor follows the same route.

With the [production preview](../README.md#verification) on port 4181, a full capture and searchable local contact sheet take two commands.

```sh
SUITES=1 ALL_ROOMS=1 BOUNDS=1 OUT=test-results/survey node tests/survey.mjs
node scripts/photo-index.mjs test-results/survey
```

`RESUME=1` reuses photographs when the production entry file, viewport, camera link and image file still match. A development server has no versioned entry, so its photographs are retaken. When reviewing changes side by side, keep each run in a separate output directory.

The private check also needs the original four-column Facilities extract at `test-results/mall-room-inventory.txt`. `node scripts/reconcile.mjs --check` compares the generated public data with the repository and writes `test-results/reconciliation.tsv`. After the full capture, `SURVEY=test-results/survey node scripts/reconcile.mjs --check --verify-views` also matches each modeled ID to its floor, exact camera link and image. Keep the extract, drawings and row-level review local.

## Outdoors

The [ground study](ground-study.md), [canopy and plantings](landscape-study.md), [fountain and sundial](fountain-study.md), [site furniture](site-furniture.md) and [entrance study](porch-study.md) separate measured alignments from details placed by visual comparison. The survey covers the approaches, four elevations of each building and a grid over the modeled area. It cannot establish the exact location of every tree, curb, paving joint or fixture.
