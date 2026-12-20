# How the Mall interiors fit together

[Play](https://eshan327.github.io/umd-simulator/) · [All 68 stops](floor-audit.md) · [Photographs and classroom links](photo-study.md) · [Inventory decisions](room-inventory.md) · [Building sources](district.md#what-the-references-establish)

The first test of a floor is the walk from the door. At McKeldin, look straight through the gates. Popular reading should be ahead, computers to your left and the service side to your right. Walk through the narrow connection at the back, turn around and check what is still visible. A correct room list alone would miss most of this.

The old layout filled spare space by sorting rooms by size. Each playable stop now has an explicit arrangement of wings, doorways, room frontages and closed areas. The [library](../src/libraryPlan.ts), [Edward St. John](../src/esjPlan.ts) and [remaining 56 floors](../src/registeredFloors.ts) use the same coordinate system within each floor. A visitor faces into the building, with positive X to the right and decreasing Z ahead. The outdoor threshold sets the orientation on campus.

## Reading the evidence

The earlier [Facilities review](district.md#what-the-references-establish) covered 74 drawings. The closer pass compared the 56 playable floors outside the library and ESJ with their individual drawings. The [Libraries guide](https://www.lib.umd.edu/visit/libraries/mckeldin/navigate) and [Provost maps](https://provost.umd.edu/resources/esjmaps) supply the main visitor routes for the other twelve stops. The separate Academy Loft entrance counts as a stop on level 2. Seven inventory levels have no playable interior.

The most useful clues are edges, turns, connections, room order and landmarks visible from more than one position. Matching the room number, including its suffix, ties a [25Live photograph](room-photos.md) to a place. The teaching wall, direction of windows, tier changes and seating type help orient the view. A photograph of another room in the same building is weaker evidence. Of 92 teaching rooms, 90 have a catalog image. Taliaferro 1101 and Marie Mount 0100 use area, capacity and room type. The [service desk references](student-desks.md) help with offices outside the classroom catalog.

## Walks worth comparing

| Building | What changed in the model | Where uncertainty remains |
| --- | --- | --- |
| [McKeldin](library-rooms.md) | Projecting entrance, gates, computers and quiet study on the left, café and service desk to the right, narrower rear wing and perimeter carrels above | Boundaries within open collections, exact shelves and secondary vertical circulation |
| [Miller](floor-audit.md#adm) | Central lobby, cross gallery, projecting ends and a deeper central return behind the reception area | Subdivision of administrative offices and placement of visitor furniture |
| [Jiménez](floor-audit.md#jmz) | Two banks separated by a narrow connecting passage, 11xx before 12xx from the entrance, 0220 in the rear bank | Width of the connector and the partition lines around the language labs |
| [H.J. Patterson](floor-audit.md#hjp) | Long transverse corridor, perpendicular return, teaching space at the far end and smaller top floor | Exact footprint of the commons, interior glazing and closed office groups |
| [Edward St. John](esj-plan.md) | Atrium and concourse, 1202 opposite 1224, two groups of huddles, east laboratory corridor and separate loft | Wall angles, level alignment and some stair positions. B0322 retains 40 catalog places despite a 31-place [Provost listing](https://provost.umd.edu/resources/esjspaces) |
| [Symons](hall-alignment.md#symons) | The south entrance opens into 13xx. Turn east, then north along the spine, then west toward 0200 on G | Lobby fittings, room proportions, upper-floor partitions and shaft offsets |
| [Chincoteague](floor-audit.md#chc) | Shallow double-sided hall, 2113 opposite the 2108 group, reduced upper floor | Window spacing, conference table and departmental display |
| [Francis Scott Key](floor-audit.md#key) | 0106 behind the ground-floor classroom run, cross passage on 1 to Taliaferro, shorter upper level | Width of side passages and angled changes near the lecture hall |
| [Woods](floor-audit.md#wds) | Projecting end rooms, 1114 and 1127 at opposite ends, distinct mezzanine landing | Exact upper suite boundaries and extent of student access |
| [Marie Mount](floor-audit.md#mmh) | Rotated the reference to face into the entrance, restored cross passages around 1400 and separate returns on the upper levels | Oblique walls are squared off and the service areas are compressed |
| [Tydings](hall-alignment.md#tydings) | From the **Mall** entrance, 0130 lies on the right in the west wing and the stair is right of the elevator. On G, the sloped floor descends toward the Mall | Shaft offsets, exact depths, upper wing limits and office subdivisions |
| [Lee](floor-audit.md#lee) | Long gallery, cashiering at the left end, reception and waiting areas set back from the stairs | Graduate School frontage and queue arrangement |
| [Mitchell](floor-audit.md#mit) | Central registration frontage between 1111 and 1121, projecting ends and a separate ground-floor aid area | Admissions position, counter lengths and office partitions |
| [Taliaferro](floor-audit.md#tlf) | Asymmetric rear wing with a separate opening into the link to Key. 1101 and 1103 face the main hall | Width of the passage and movable seating in 1101 |
| [Skinner](floor-audit.md#skn) | Ground-level lecture hall beyond the centre of the transverse corridor, teaching rooms on both sides above, compact upper landing | Exact vestibule geometry, glazing and top-floor access |

## What the checks establish

The local inventory review accounts for 4,059 allocations. The game includes 748 distinct inventory numbers and eight additional visitor destinations. Some numbers denote open areas. Circulation, shared allocations, service spaces, unconfirmed access and omitted floors account for the balance. The [breakdown by building](room-inventory.md#accounting-for-all-4059-rows) explains the distinction.

The [footprint tests](../tests/floorPlates.test.mjs) check the room envelopes against the union of the wings, including the empty space between wings. The [walkthrough tests](../tests/interiors.mjs) use the player's collision radius, check the window openings and verify approaches to doors, stairs, the elevator and usable seats. The [camera list](../scripts/survey-views.mjs) lets the same room be visited again after an edit. These checks catch errors within the game.

The layouts remain reconstructions. Inventory areas constrain the product of width and depth. They leave room shapes, exact door positions, wall thicknesses and individual furniture placements uncertain. Some room suffixes and labels were ambiguous. Closed frontages group spaces without a confirmed visit. Each connected floor uses one working stair and elevator pair. The exterior and interior are independently modeled and some walls and window bays still differ. Use [UMD's campus map](https://maps.umd.edu/) and the official building guides for real visits.

For future additions, a photograph taken just **before** a turn and another looking back are often more useful than another view of the centre of the same room. Record the level, facing direction and date. Keep the raw drawings and the row-level inventory local.
