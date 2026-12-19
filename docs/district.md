# McKeldin Mall field guide

[Coverage by floor](floor-audit.md) · [Building and classroom views](photo-study.md) · [Play in Chrome](https://eshan327.github.io/umd-simulator/) · [Interior measurements](interior-changes.md) · [Exterior details](exterior.md) · [Student life](student-life.md) · [Fall classes](classes.md) · [Earlier exterior comparison](realism.md)

Start at ODK Fountain at 3:15 p.m. on Wednesday, October 14, 2026. Use **B** to search for a room, building or code. Confirm travel or walk to the entrance. The doors open as you approach during visiting hours. **E** assists with crossing. Inside, **B** shows a schematic of the playable floor, your position, other floors and the exit. You can also take the stairs or press **E** to call the elevator. Walk into the car and press **E** again to choose a floor. Walk through the first-floor passage between Key and Taliaferro. The Academy Loft has a separate Mall entrance.

For the class-change scene, choose Tydings in **B**, enter, select **G** and set the time to 1:20 p.m. in **T → Date & weather**. Use the check mark to apply. Find 0130 in the west wing. Jump forward to 1:50 p.m. and watch the group head out. To meet people outside, walk west along the south side of the fountain. Turn toward a nearby student and press **F**. People remember the conversation for the rest of this page visit.

## On the walk

| [McKeldin Library steps](https://eshan327.github.io/umd-simulator/#view=-147,0,1.579,.115,1.65,48,15.25,autumn,clear,1) | [Edward St. John](https://eshan327.github.io/umd-simulator/#view=31,-48,0,.12,1.65,57,15.25,autumn,clear,1) |
| --- | --- |
| ![Library exterior](district/front-door.jpg) | ![Edward St. John from the shaded path](district/esj-entrance.jpg) |
| **McKeldin, floor 5** | **Edward St. John, entrance gallery** |
| ![Library stacks](district/MCK-5.jpg) | ![Entrance hall and seating](district/lobby-ESJ.jpg) |
| **McKeldin Library floor guide** | **[GVPT170 in Tydings 0130](https://eshan327.github.io/umd-simulator/#view=v2,-17.976,4.08,3.1416,-0.108,1.67,52,13.34,autumn,clear,1,2026-10-14,TYD,G)** |
| ![Floor guide for the library lobby](district/library-guide.jpg) | ![A model lecture in progress](district/auditorium.jpg) |

The links open a camera view. Press **Esc** to walk from the restored position, usually the floor landing. In the modeled lecture halls at Tydings, H.J. Patterson and Key, the projectors follow selected course times. The instructor, lesson text, gallery exhibits and student activity are original additions. Bike parking at Skinner draws on its entrance photo. Other racks and bicycles are illustrative.

| [Collaborative classroom, ESJ 1202](https://eshan327.github.io/umd-simulator/#view=v2,-14.5,3.9,3.14,-.11,1.65,52,13.34,autumn,clear,1,2026-10-14,ESJ,1) | [Looking out from McKeldin](https://eshan327.github.io/umd-simulator/#view=v2,0,27.85,3.1416,-.085,1.65,56,15.25,autumn,clear,1,2026-10-14,MCK,1) |
| --- | --- |
| ![The classroom from the back](district/esj-1202.jpg) | ![View through the doors](district/mck-inside.jpg) |

## Chrome checks

The district test visits all 68 stops across 15 buildings, including the Academy Loft. The walk test crosses McKeldin, Tydings and Edward St. John in both directions using movement keys. It climbs the library stairs, calls the elevator, returns to the Mall, boards again with a student and checks their identity on floor 5. The walk uses fixed animation steps for consistent distances.

The independent geometry checks cover 202 transition markers, 309 circulation lanes and 6,315 positions from which a player can stand up. The [student checks](student-life.md) include 183 attendees for the sample Tydings lecture across rendering quality settings. Audio tests compare stereo levels at varying distances, through open and closed doors, and with individual sources muted.

The geometry test checks sightlines through 3,761 interior window openings. A separate visual review covers 90 camera positions on the lowest and highest modeled floors. From outside, most fixed windows show perspective projections of furnished rooms. The [door and window notes](exterior.md) explain how these differ from the live doorway views.

### Streaming and material update on Apple M4

These are individual Chrome 159 runs of the production build on a 1440 × 900 viewport at device pixel ratio 2. The same MacBook Air ran the same route before and after the update. Auto can change resolution within a run, and other work on the machine affects the result.

| Auto scene | Average FPS before | Average FPS after | Slowest second after | Longest frame after |
| --- | ---: | ---: | ---: | ---: |
| 60-second outdoor walk | 44.2 | 44.6 | 26 | 83.9 ms |
| 30 seconds by the fountain | 45.3 | 49.6 | 42 | 67.6 ms |

The 95th percentile frame interval was 34.0 ms walking and 33.4 ms seated. Auto raised the pixel budget at 31.4 seconds and stepped back at 52.7 seconds. The walk included nine frames longer than 50 ms. The slowest sliding second dipped under 30 FPS. Door transitions and initial loading are separate from this timing. To repeat the pair, use `RUNS=auto,autoseat npm run bench` against a [production preview](../README.md#verification).

The [turn test](../tests/turns.mjs) rotates the camera about 180°, holds for 11.5 seconds and turns back. From the library plaza, lower pool and Miller approach, each return recorded zero bytes of new static buffer uploads and a longest frame of 34 ms. The first turns took up to 83, 34 and 67 ms respectively. An earlier five-second release policy had re-uploaded about 26 MB on the library return. Moving to another part of campus still [retires distant buffers](exterior.md#moving-between-sections). These figures cover WebGL static buffers, excluding textures and animated data.

### Earlier inventory build on Chrome 159 and Apple M4

These two local production runs used automatic graphics, a 1440 × 900 viewport and a device pixel ratio of 2. The walk lowered detail after 19.23 seconds. Both runs ended at 2059 × 1286. The frame times include animation and rendering. The outdoor benchmark now checks that walkers experience a full minute of campus time.

| Scene | Average FPS | Slowest second | 95th percentile frame interval | Longest frame | Frames over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| [60-second outdoor walk](district/rooms-auto.json) | 47.98 | 38 | 33.5 ms | 83.4 ms | 5 |
| [24-second Tydings class change](district/rooms-class-change.json) | 50.55 | 26 | 33.4 ms | 133.7 ms | 10 |

The [one-second check](../tests/frameRate.mjs) counts completed frames in every full second beginning at a recorded frame. The 30–60 FPS target allows occasional drops. Startup, network transfer and travel between floors are outside the sample. On this laptop, first load from the local server took about 8.1 seconds. First visits to new floors may still hitch during construction or resource uploads.

### How resolution changes

Automatic quality starts with a 3.36-megapixel limit. Nine consecutive one-second samples above about 46.5 FPS at High can raise it to 4.16 megapixels. Under load, the first adjustment gives up the extra resolution while keeping the scene detail. A 45-second cooldown limits repeated switching. Manual graphics still offers native resolution. The sample above never reached that extra step. Timing depends on the view and other work on the machine.

The building tour starts the player 2.1 m outside each entrance. Pressing **E** walks to the doorway at 1.44 m/s. The median across 15 first entries was 1,515 ms. This includes about 1.46 seconds of movement and two frames after the lobby appears.

### Previous build measurements

The building tour on an Apple M4 MacBook Air visited all 68 destinations, tested closed hours and class changes and reopened a shared interior view. From pressing **E** to two frames after the lobby was detected, the median of 15 first entries was 257 ms. At 1440 × 900, the shared Tydings view averaged 60 fps over five seconds. The in-memory scene checks covered 202 transitions, 311 pedestrian lanes and 4,262 stand-up positions. The audio tests used a virtual stereo output to verify direction, distance, indoor attenuation, muffled voices, mute and volume restoration.

Before the last bike and lecture details, the [one-minute walk](district/chrome-1-auto.json) averaged 59.75 fps and the [seated fountain view](district/chrome-2-seat.json) averaged 59.33 fps in Chrome 159. Automatic quality rendered 1833 × 1145 pixels. The 95th percentile frame intervals were 17.7 and 18.6 ms respectively. Neither run recorded a frame over 50 ms. First load took about six seconds from the local preview. Network conditions and screen size affect the hosted experience.

## What the references establish

The building links below open the individual University of Maryland Facilities records. In Safari, the review covered the exterior photo, Room Inventory rows and the floor plan listings for each building, with 74 drawings reviewed at overview scale. The figures in the third column are **inventory totals**, including nonpublic spaces. The [row-by-row reconciliation](room-inventory.md) identifies 748 modeled numbers plus eight additional destinations. The game uses original, compressed layouts. The diagrams, photos and room exports from Facilities are not distributed. The floor guide is generated from the simulated walls and furniture. It is unsuitable for navigating a real building.

The [registrar's 25Live guide](https://registrar.umd.edu/faculty-staff/systems-access-training/25live) covers general-purpose classrooms. The review searched all 15 buildings in the [guest location catalog](https://25live.collegenet.com/pro/umd#!/home/search/location/list), reviewed [all 94 matching records](room-photos.md) including 90 with visual references, and cross-checked the [schedule](classes.md). A blank search can mean that a building has no general-purpose classrooms in this catalog. It says nothing about whether the building is publicly accessible.

| Building and inventory | Listed drawings | Inventory rooms | Playable levels | Reference used for the model |
| --- | --- | ---: | --- | --- |
| [McKeldin Library](https://facilities.umd.edu/info-resources/building-inventory/bldg-035) | B, 1–8 | 662 | 1–7 | The [student guide](https://www.lib.umd.edu/visit/libraries/mckeldin/navigate) covers the service desk, Footnotes, learning commons, portico, stacks and upper reading areas. No 25Live match. |
| [Miller Administration](https://facilities.umd.edu/info-resources/building-inventory/bldg-077) | B, G, 1–2 | 184 | G, 1–2 | Broad stairs and portico, long wings and visitor counters. No 25Live match. |
| [Jiménez](https://facilities.umd.edu/info-resources/building-inventory/bldg-034) | G, 1–4 | 218 | G, 1–4 | Paired wings and central connection. [0220](https://25live.collegenet.com/pro/umd#!/home/location/1470/details) has 170 fixed places on a slope. |
| [H.J. Patterson](https://facilities.umd.edu/info-resources/building-inventory/bldg-073) | B, G, 1–4 | 368 | G, 1–4 | L-shaped wings and smaller top floor. [0226](https://25live.collegenet.com/pro/umd#!/home/location/1362/details) has 258 places with red and dark seats. |
| [Edward St. John](https://facilities.umd.edu/info-resources/building-inventory/bldg-226) | B, G, 1–3 | 317 | B, G, 1, 2 and Loft | [Official wayfinding](https://provost.umd.edu/resources/esjmaps) distinguishes Loft 2101 from the rest of floor 2. [0202](https://25live.collegenet.com/pro/umd#!/home/location/2948/details) is tiered, [1202](https://25live.collegenet.com/pro/umd#!/home/location/2952/details) has round tables, and [1224](https://25live.collegenet.com/pro/umd#!/home/location/2954/details) is tiered. |
| [Symons](https://facilities.umd.edu/info-resources/building-inventory/bldg-076) | G, 1–3 | 366 | G, 1–3 | U-shaped courtyard. [0200](https://25live.collegenet.com/pro/umd#!/home/location/2399/details) has 99 fixed places on a flat floor. |
| [Chincoteague](https://facilities.umd.edu/info-resources/building-inventory/bldg-059) | 1–4 | 112 | 1–4 | Raised columns, three openings at the base and a narrow central hall. No 25Live match. |
| [Francis Scott Key](https://facilities.umd.edu/info-resources/building-inventory/bldg-048) | G, 1–3 | 171 | G, 1–3 | Broad steps and a link to Taliaferro. [0106](https://25live.collegenet.com/pro/umd#!/home/location/1283/details) has 240 tiered tablet seats. |
| [Woods](https://facilities.umd.edu/info-resources/building-inventory/bldg-047) | G, mezzanine, 1–2 | 86 | G, M, 1–2 | Smaller upper footprint. [1114](https://25live.collegenet.com/pro/umd#!/home/location/2567/details) has 35 movable chairs. |
| [Marie Mount](https://facilities.umd.edu/info-resources/building-inventory/bldg-046) | G, 1–3 | 408 | G, 1–3 | Angular wings and central auditorium. [1400](https://25live.collegenet.com/pro/umd#!/home/location/1858/details) has 193 tiered seats. |
| [Tydings](https://facilities.umd.edu/info-resources/building-inventory/bldg-042) | G, 1–5 | 394 | G, 1–5 | Courtyard entrance, smaller upper levels and [0130](https://25live.collegenet.com/pro/umd#!/home/location/2457/details), a 502-seat sloped auditorium with a stage. |
| [Lee](https://facilities.umd.edu/info-resources/building-inventory/bldg-071) | G, 1–3 | 166 | G, 1–3 | Long administrative wing, six-column front and service spaces. No 25Live match. |
| [Mitchell](https://facilities.umd.edu/info-resources/building-inventory/bldg-052) | G, 1–3 | 191 | G, 1–3 | Central entrance, long corridor and offset end rooms. No 25Live match. |
| [Taliaferro](https://facilities.umd.edu/info-resources/building-inventory/bldg-043) | B, G, 1–3 | 201 | G, 1–3 | Asymmetric wings. [1101](https://25live.collegenet.com/pro/umd#!/home/location/2414/details) has 32 movable chairs. |
| [Skinner](https://facilities.umd.edu/info-resources/building-inventory/bldg-044) | B, G, 1–4 | 215 | G, 1–4 | Six-column entrance, long upper corridors and a smaller top level. [0200](https://25live.collegenet.com/pro/umd#!/home/location/2306/details) has 280 sloped seats. |

## What remains approximate

- The 68 playable floor stops include the separately accessed Loft. Unconfirmed basements, the library's eighth floor and ESJ's third floor are excluded. Upper-level corridors in office buildings and the Woods mezzanine are modeled as student-accessible estimates. No real access rights are implied. Staff-only offices, back-of-house areas, restricted collections and technical spaces are omitted or closed.
- The exterior uses measured ground and building data plus modeled entrances, stairs, glazing, tree cover and landscaping. Room proportions, wall positions, seats, interiors beyond the named destinations and some finishes are interpretations. The stairs, door leaves and elevator cars are walkable. They connect separately modeled floor scenes using aligned openings, with estimated stair and lift placement. The interior walls and window counts can differ from the surveyed shell.
- [General academic building hours](https://umpd.umd.edu/about-us/our-units/building-security-systems), [ESJ hours](https://provost.umd.edu/resources/esjfaq) and [library hours](https://umd.libcal.com/hours) inform recurring time rules. The game uses weekday office hours of 8–5 and a representative library week. Special events and building-specific exceptions are not live. The calendar uses local campus wall time, with a separate artistic season control.
- The 432 fictional students share two base rigs. Off-map stops, friend groups, conversations, occupancy and crowd counts are simulated. A subset of seats is usable. The [soundscape](exterior.md) mixes CC0 field recordings and local synthesis. Replies use available local English voices with text captions. They are scripted and use distance at the start of speech. Environmental audio and nearby footfalls are spatially mixed.
- All data needed during play ships with the build. Reloading clears social memory. Class data does not include student records. See [credits](../public/credits.txt) for geography, textures and models.
