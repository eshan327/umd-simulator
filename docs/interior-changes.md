# Inside the Mall buildings

> Historical study. The [fall 2026 evidence review](exterior-signs.md#stamp-and-interior-lettering) supersedes the descriptions of illustrative exhibits, wall art, simulated slides and signs below.

This build uses 68 playable destinations in 15 buildings. The [field guide](district.md#what-the-references-establish) links each building inventory, floor list and selected room photographs. The exhibits, signs and hardware are original. No university drawings or classroom photographs are packaged with the game.

## Scale of the named teaching rooms

The area targets come from UMD Facilities Room Inventory. The room use filter separates a lecture room or classroom from adjacent records with the same prefix. Each [hall](../src/interiorProgram.ts) or [classroom](../src/teachingRooms.ts) definition stores its area in square feet. Multiplying by 0.09290304 gives the target in square metres.

For the halls below, the simulation chooses a depth and divides that target by the depth to obtain the width. For smaller classrooms, [the seating calculation](../src/teachingFit.ts) uses the frontage from the [floor plan](floor-registration.md) and compares row counts using chair spacing, clear aisle width and available depth. The cabinets, study areas and benches outside those rooms are inferred. The model rectangle therefore matches the target **by construction**. This is a scale check. Wall thickness, recessed corners, columns, side spaces and the university’s precise net area boundary remain uncertain. The widths, depths, ceiling heights, slopes, bank shapes and row counts are estimates. The paired ESJ theatres on each level share an estimated depth. Their position relative to each other and to the central hall follows the [public floor maps](esj-plan.md). All dimensions below are rounded for display.

| Facilities record | Inventory ft² | Inventory and modeled rectangle m² | Model width × depth in m | Chairs | Modeled arrangement |
| --- | ---: | ---: | ---: | ---: | --- |
| [TYD 0130](https://facilities.umd.edu/info-resources/building-inventory/bldg-042) | 4,051 | 376.4 | 18.63 × 20.20 | 502 | 18 rows, broad middle bank and two angled sides |
| [ESJ 1202](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | 3,712 | 344.9 | 18.34 × 18.80 | 132 | 22 white round tables on patterned carpet |
| [ESJ 1224](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | 3,157 | 293.3 | 15.60 × 18.80 | 156 | 12 rows across six shared levels |
| [ESJ 0202](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | 6,410 | 595.5 | 24.47 × 24.34 | 334 | 14 rows across seven shared levels |
| [ESJ 0224](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | 5,176 | 480.9 | 19.76 × 24.34 | 244 | 13 rows across seven levels |
| [ESJ 2204](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | 3,566 | 331.3 | 18.41 × 18.00 | 156 | 10 rows of shared worktops with red pads |
| [ESJ 2208](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | 3,688 | 342.6 | 19.03 × 18.00 | 161 | 10 rows with dark tables and black chairs |
| [JMZ 0220](https://facilities.umd.edu/info-resources/building-inventory/bldg-034) | 2,328 | 216.3 | 13.82 × 15.65 | 170 | 3 front table arcs and 7 rear rows of theater seats |
| [HJP 0226](https://facilities.umd.edu/info-resources/building-inventory/bldg-073) | 3,354 | 311.6 | 17.70 × 17.60 | 258 | 13 rows of red and black tablet chairs on a slope |
| [SYM 0200](https://facilities.umd.edu/info-resources/building-inventory/bldg-076) | 1,245 | 115.7 | 10.65 × 10.86 | 99 | 9 rows of fixed tablets on a level floor |
| [KEY 0106](https://facilities.umd.edu/info-resources/building-inventory/bldg-048) | 2,334 | 216.8 | 14.46 × 15.00 | 240 | 13 tiers of red tablet chairs |
| [WDS 1114](https://facilities.umd.edu/info-resources/building-inventory/bldg-047) | 688 | 63.9 | 7.37 × 8.67 | 35 | 5 rows of mobile seats |
| [TLF 1101](https://facilities.umd.edu/info-resources/building-inventory/bldg-043) | 481 | 44.7 | 6.16 × 7.26 | 32 | 4 rows of mobile seats |
| [MMH 1400](https://facilities.umd.edu/info-resources/building-inventory/bldg-046) | 2,192 | 203.6 | 13.58 × 15.00 | 193 | 13 tiers within a faceted teaching end |
| [SKN 0200](https://facilities.umd.edu/info-resources/building-inventory/bldg-044) | 3,125 | 290.3 | 16.76 × 17.32 | 280 | 14 rows of tablet chairs on a slope |

These 15 rooms account for 2,992 of the 5,570 chairs in the [92-room study](photo-study.md). [Tydings 0102](https://25live.collegenet.com/pro/umd#!/home/location/2454/details) has 32 places at straight powered tables on a flat floor, with a target of 817 ft² (75.9 m²). In 0130 and 1202 all chairs have player standing points. The remaining large rooms provide selected seats on aisles. Mobile chairs have casters, with placement fixed during a visit.

## Reading the building without floating labels

The printed floor guide under **B** is the index for the visit. Room plaques and exit markers are small. Floor previews leave out the player arrow and show the Mall exit only where a matching entrance exists.

The corridor fixtures use different panel lengths and alignments, paired fluorescent tubes, slim slots or recessed downlights according to the modeled wing. Floor joints range from 305 mm tiles to 1.22 m bays. A window-light calculation projects the current campus sun through the gallery end windows and main doorway onto nearby floors, using building orientation, sill heights, weather and pane spacing. This approximation leaves out obstructions like trees and large furniture. The finishes and lighting are visual estimates. The original floor overviews do not document each surface.

Where available, the high graphics setting adds contact shading from the visible depth buffer. It helps ground chair arms, books, shoes and rails. Thin silhouettes can still shimmer while the camera turns. The automatic setting can drop that pass. Use **Esc → Settings & controls → Graphics → Manual** to make a direct comparison.

The [finish textures](../src/interiorTextures.ts) include different carpet weaves for the study spaces, teaching rooms and older seminar rooms. Oak veneer, terrazzo, ceiling panels and wall paint have details at different scales. These are interpretations of the [room photographs](room-photos.md). The [floor program](../src/interiorProgram.ts) sets the room and corridor dimensions used by both the rendered floor and its reference cameras.

## Three walks to compare

- **McKeldin Library.** The [library guide](https://www.lib.umd.edu/visit/libraries/mckeldin/navigate) informs the entrance arrangement. Look straight ahead for popular books and eight lounge chairs. The desk sits off the centerline. The left side leads toward computers and stairs, the right toward FootNotes and the living wall. Check the second-floor portico, fourth-floor reading tables and the book ranges on 3, 5, 6 and 7. The fifth level uses the same floor plate as its neighbors. In the model, 3.24 m clear on the main level, six levels at 2.97 m and seven 0.30 m slab allowances total 23.16 m. That fits the existing roof peak with very little clearance. The real slab depths, roof section and window alignment remain unresolved.
- **Edward St. John.** Approach the small room-number plaque beside [1202](https://25live.collegenet.com/pro/umd#!/home/location/2952/details). The 22 tables each have six green-seat chairs, a pale top and a central connection. Check the alternating carpet tiles, tall shades, movable boards and linear lights. Across the hall, [1224](https://25live.collegenet.com/pro/umd#!/home/location/2954/details) is narrower and tiered. The ground floor has two larger collaborative rooms. The [UMD wayfinding guide](https://provost.umd.edu/resources/esjmaps) distinguishes the Loft from normal second-floor circulation.
- **Tydings.** View [0130](https://25live.collegenet.com/pro/umd#!/home/location/2457/details) from the back and then from the timber stage. Check the broad middle bank, angled side rows, pale columns, short burgundy returns, high window bays and shades, projectors and offset monitor pair. The simulated floor drops 1.91 m over 17.25 m, giving 3.20 m clear at the rear, 5.11 m at the front floor and about 4.81 m over the stage. Seat centers are 0.504 m apart along X with 0.865 m row pitch. Shortened rows leave space by the rear columns and near the front. Seat pads and tablet arms fold as people sit or leave. The 0.312 m collision envelope of a folded row leaves 0.553 m before the next one along Z. The capsule diameter is 0.52 m. Sideways steering follows the bend of each row while keeping the current camera direction and collision checks. This tight clearance is for walking through an empty row. The model does not establish occupied legroom or certify accessible seating or egress.

The floor guide carries the department and room names. In the rooms themselves, look for small door numbers, seat numbers and exit markers. Fixtures and trim vary by use. McKeldin has low book ranges and reading lamps, Edward St. John has long narrow lights over collaborative tables, and Tydings has a padded waiting bench opposite a noticeboard.

## Other buildings

The first column describes the layout used here. The last column describes illustrative details students can find in the simulation. Positions, finishes and exhibits are interpretations, even when the room arrangement draws on a reference.

| Building and route | Details to look for |
| --- | --- |
| Miller Administration · long visitor galleries and central service counter | A small case model of the library, trees, water and opposite portico |
| Jiménez · two wings with a cross connection, sloped 0220 downstairs | Listening stations with headphones and audio interfaces |
| H.J. Patterson · L-shaped teaching wings and smaller fourth floor | Textile panels over the commons and red and dark chairs in 0226 |
| Symons · courtyard between teaching wings | A herbarium display with mounted leaves, planter rows and the level 0200 floor |
| Chincoteague · narrow cross hall through the office floors | Map drawers, rolled charts and a meridian globe |
| Francis Scott Key · the tiered room on G and passage to Taliaferro on 1 | A pair of framed documents, curved seating alignment and red tablet seats |
| Woods · separate mezzanine stop and compact classroom 1114 | A layered field section and ceramic vessels |
| Marie Mount · central 1400 auditorium on 1 | Angled wall returns, tiered seating and a sound-wave panel |
| Lee · long service wing | Glazed privacy dividers, consultation counter and two check-in screens |
| Mitchell · administrative wings off the central entrance | Printed enrollment guides in a stepped rack and three check-in stations |
| Taliaferro · asymmetric wings linked to Key on 1 | Reference shelves beside the passage and 32 movable tablet chairs in 1101 |
| Skinner · central ground-floor auditorium and smaller top floor | A study of column orders, fluted shafts and the banked seating in 0200 |

## Repeatable checks

Run `node --test tests/interiors.mjs` from the project root. The [geometry suite](../tests/interiors.mjs) constructs all 68 destinations without drawing frames, checks the model rectangle against each inventory target and counts the chair instances. It tests each spawn, 202 transition markers, both ends of the connecting passage, room labels, seated heights and pedestrian lanes. In 0130, a flood fill reaches the aisles, then a 0.26 m radius probe samples the approaches to all 502 seats at intervals of at most 1 cm. The test also walks the player from both ends of every bank to an interior seat and back. These 108 round trips include sitting down, checking occupancy, standing up and checking the camera heading. The 1202 check samples a finer grid around all 132 chairs.

A successful geometry test establishes clearance in the authored model. Independent photographs and measured sections are still needed to validate real-world room dimensions. The student floors are selective reconstructions. Use the official campus resources for actual access and navigation.
