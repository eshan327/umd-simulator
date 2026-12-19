# McKeldin Mall

[Open McKeldin Mall in Chrome](https://eshan327.github.io/umd-simulator/) · [Reconstructing campus](docs/campus.md) · [District guide and sources](docs/district.md) · [Hosting and releases](docs/hosting.md)

Start at the lower pool of ODK Fountain on a clear October afternoon. Walk uphill past the sundial, touch the bronze terrapin and go inside McKeldin Library. Explore the floors of 15 buildings and the streets and paths around the Mall at the University of Maryland, College Park.

![Looking uphill from ODK Fountain toward McKeldin Library](docs/district/start.jpg)

Use desktop Chrome with WebGL 2, a keyboard and a mouse or trackpad. The simulation runs in the browser. No account or installation is required to play online.

[Floor-by-floor coverage](docs/floor-audit.md) · [Before and after · 15 buildings and 92 classroom links](docs/photo-study.md) · [Classroom photo index](docs/room-photos.md) · [Student services and studios](docs/services.md)

[Inside the 15 buildings](docs/interior-changes.md) · [Exterior reconstruction](docs/exterior.md) · [Student schedules and memory](docs/student-life.md)

Use [the floor audit](docs/floor-audit.md) to jump to any of 68 stops. Use **B** to find a room and see its position. The [room review](docs/room-inventory.md) accounts for 4,059 Facilities records. It identifies 748 distinct modeled numbers plus eight spaces from visitor guides. These include [library carrels and studios](docs/library-rooms.md), [student services](docs/student-desks.md), [workshops and a gallery](docs/named-fittings.md). Dimensions, circulation and access are partly inferred. Seven levels without confirmed student access are omitted and the Academy Loft has its own entrance.

Explore the [fountain terraces](docs/fountain-study.md), [walks and courts](docs/ground-study.md), [plantings](docs/landscape-study.md), [entrances](docs/porch-study.md) and [site furniture](docs/site-furniture.md).

## First walk

1. Drag to look around, then walk with **WASD**. Press **E** when prompted to sit on a free section of the granite rim. Turn toward a cascade to hear the water shift between your headphones. Press **E** again to stand.
2. Follow the path west toward the library. Walk straight toward the door, or press **E** to step inside. The stairs are on the left. Walk up the right-hand flight, turn on the half landing and follow the next flight to the floor above. The elevator is on the right. Press **E** to call it, step inside and press **E** again to select a floor. **B → Exit to the Mall** takes you back outside.
3. To meet someone, face a nearby student and press **F** when their name appears. Ask how their day is going with **1**, ask for directions with **2** or say goodbye with **3**. Students can remember a previous exchange during this visit.

### Catch a class change

Press **T** and open **Date & weather**. Set the campus clock to **1:20 PM on Wednesday, October 14, 2026**. Apply the change with the check mark. Press **B**, search for **0130**, choose **Tydings Hall (TYD) → Travel to entrance** and press **E**. Choose **B → G → Travel to floor G** for the ground floor. [Look inside 0130 during class](https://eshan327.github.io/umd-simulator/#view=v2,-17.976,4.08,3.1416,-0.108,1.67,52,13.34,autumn,clear,1,2026-10-14,TYD,G) for a preview in photo mode. While walking, try **T → Class ends → ✓** to jump to 1:50 PM. Keep **Real time · 1×** on and watch the group leave over the next few minutes.

The default clock starts at 3:15 PM on that Wednesday. Campus time advances at real speed while the simulation runs. You can pause it, skip ahead or revisit an earlier hour. Building hours follow the simulated day. If a time jump would close your current building, the game asks before moving you outside.

## Controls

| Key or gesture | Action |
| --- | --- |
| **WASD** or arrows | Walk at 1.45 m/s. Hold **Shift** to run at 4.5 m/s |
| Drag or click the scene | Drag to look, or click to capture the mouse |
| **Esc** | Open the visit menu, release the mouse, end a conversation, close a panel or stop a benchmark |
| **E** | Use the nearby door, elevator, seat or bronze terrapin |
| **B** | Search by name, building code or room outdoors. Preview and travel between floors indoors |
| **F** | Talk to a nearby student. Use the numbered responses or click a choice |
| **M** | Travel to the east lawn, fountain or library plaza, or start the timed walk |
| **T** | Preview the time. Use ← and → for minutes, hold Shift for five minutes. Enter applies changes, Esc discards them |
| **C** | Open photo mode. Move with **WASD**, rise with **Space**, descend with **Q**, save with **E** |
| **H** | Hide or show the controls |
| **R** | Return to the fountain |
| Right-click or **Esc** | Resume, travel, take a photo or open settings for sound, controls, accessibility and graphics |

**Buildings.** On the map, west is left and the red dot marks your position. Select a building for its approach and hours. Travel to an entrance or walk there. The game aligns local floor models with outdoor thresholds, the stairs and a moving elevator. Use **B** for floor names and room locations. Click a floor plan to enlarge it, then click again to return to the floor list. The Academy Loft has its own entrance at Edward St. John.

**Sound.** Click or press a key to start the soundscape. Listen for footsteps and conversations as the fountain fades indoors. Replies appear as text. **Settings → Controls → Local voices** enables speech when the device provides a compatible English voice.

**Timed walk.** Choose **M → Timed walk to the library**. Take any route from the east lawn to within eight meters of the library plaza marker. The on-screen distance measures a straight line to the finish. Dialogs and hidden tabs pause the timer. Switching destinations, resetting, opening photo mode or starting a benchmark ends the challenge.

**Photography.** Try **C → Upper pool**, then **T → Date & weather → Sunset → ✓**. The camera can rise to 92 meters outdoors or 2.35 meters indoors. **Save photo** exports a PNG without controls. **Match a reference photo** overlays an image from your device for alignment. It stays local and is excluded from exports and links.

**Sharing.** On the hosted site, **Copy view link** saves the camera position, lens, campus date and time, season, weather, student setting and any interior floor in the URL. A shared view opens in photo mode with the clock paused. Version 2 links preserve room coordinates. Older links also load, with a correction for the original Tydings back row. If furniture occupies a saved position, the view starts at the landing. Conversations stay in the original session.

## How the district was built

- The [original study](study/README.md) covers 600 × 240 meters. The expanded terrain covers 680 × 420 meters, including a 620 × 360 meter walking area. It uses [Prince George’s County planning data](https://gisdata.pgplanning.org/opendata/) and [USGS Maryland Central lidar](https://www.fisheries.noaa.gov/inport/item/80067). The [extension script](scripts/outer-ground.py) registers tiles 209NE03 and 209NE04 against the original one-meter height grid and keeps the core samples intact. X points east, Y up and Z south.
- The fountain follows the outline of county pad 49005. Its five terraces drop about 2.38 meters in total. The granite, spillways, steps, tree positions, entrance approaches, parking details and [distant skyline](scripts/distant.mjs) are reconstructions.
- The [district guide](docs/district.md) distinguishes documented features from estimates. Floor plans and building hours are simulated. This is an independent exploration game. For actual campus directions, use the [university map](https://maps.umd.edu/).
- The 432 fictional students follow daily schedules that include destinations beyond the playable area. Only nearby activity is rendered in detail. A sample class uses [fall 2026 GVPT170 meeting times](https://app.testudo.umd.edu/soc/202608/GVPT). Attendance, friendships, conversations and trips are invented. Two base character models support the wardrobe, animation and pose variations.
- Geographic data, textures, characters, fonts, recordings and decoders ship with the game. Web Audio mixes [cascade recordings](docs/water-source.md), [stone and grass steps](docs/step-source.md), [crowd sounds](docs/crowd-source.md) and synthesized ambience. See the [original study sources](study/SOURCES.md), [asset and software credits](public/credits.txt), [character and decoder notices](public/assets/people/CREDITS.txt) and [project license](LICENSE).

## Run from source

Use Node.js 24 and npm from the repository root. The initial install needs network access.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. For a production preview, stop the dev server and run the following commands.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4181 --strictPort
```

Open [the local build](http://127.0.0.1:4181/). For offline use, run `npm run portable` after installing dependencies and open `portable/McKeldin-Mall.html` in Chrome. The single HTML file includes the scene and notices. Link sharing requires a served site. If local file storage is restricted, preferences last for the current visit.

## Verification

Run `node scripts/floor-audit.mjs --check` to compare the level tables to the model. After a survey, `node scripts/photo-index.mjs test-results/survey` makes a searchable local review at `test-results/campus.html`. The review can combine multiple capture directories. When the same view appears twice the later one wins.

To repeat the walkthrough photographs against a production preview on port 4181, run `OUT=test-results/survey node tests/survey.mjs`. Set `ALL_ROOMS=1 SUITES=1` for individual rooms and landings or `BOUNDS=1` for the outdoor grid. `SHOTS='^room-JMZ-'` restricts the run to Jiménez classrooms. The generated `links.json` contains the camera positions for the same views in the game. See [rechecking the rooms](docs/room-inventory.md#rechecking) for resuming a capture and matching individual rooms.

Run the automated study and simulator checks with `npm test`. The following geometry and pedestrian tests also need installed Chrome or Playwright Chromium. They build the scenes in memory without a server.

```sh
npm run test:geometry
node --test --test-concurrency=1 tests/studentPortals.mjs tests/studentRendering.mjs
npm run test:audio
npm run soundwalk
```

With the production preview on port 4181, run the browser checks one at a time in a second terminal.

```sh
npm run test:browser
npm run test:scenes
npm run test:district
npm run test:windows
npm run test:continuity
node tests/turns.mjs
npm run test:lecture
npm run test:social
npm run bench
```

These use Chrome. The district suite visits every modeled level, checks class changes and closed doors, and restores an indoor camera link. The continuity test follows a rider from the lobby to the library stacks with repeatable frame steps. The lecture test uses real elapsed time, turns through the rear aisle at the end of class and saves the frame intervals. The benchmark saves six JSON reports in `test-results/`. Set `URL` for another server or `OUT` to separate benchmark runs.

**Settings → Graphics → Auto** targets 30–60 FPS. It keeps the higher resolution at a steady 40 FPS, reduces detail as the frame budget runs low and waits for sustained headroom before restoring it. **Settings → Performance** offers a frame counter, a 60-second outdoor walk and a 30-second seated view. Keep the window focused at a fixed size. These outdoor tests do not measure every interior or peak class change. The [exterior comparison](docs/realism.md) and [first walk results](docs/verification.md) document earlier builds.

`npm run soundwalk` writes a 36-second stereo WAV to `test-results/soundwalk/walk.wav`. The listener turns at the fountain, crosses pavement and grass, enters a gallery, moves into a reading room and rides the elevator. The recording uses the same audio graph as the game. It needs no microphone or system audio capture.
