# McKeldin Mall

[Open McKeldin Mall in Chrome](https://eshan327.github.io/umd-simulator/) · [District guide and sources](docs/district.md) · [Hosting and releases](docs/hosting.md)

Start at the lower pool of ODK Fountain on a clear October afternoon. Walk uphill past the sundial, touch the bronze terrapin and go inside McKeldin Library. Explore the floors of 15 buildings and the streets and paths around the Mall at the University of Maryland, College Park.

![Looking uphill from ODK Fountain toward McKeldin Library](docs/district/start.jpg)

Use desktop Chrome with WebGL 2, a keyboard and a mouse or trackpad. The simulation runs in the browser. No account or installation is required to play online.

## First walk

1. Drag to look around, then walk with **WASD**. Press **E** when prompted to sit on a free section of the granite rim. Turn toward a cascade to hear the water shift between your headphones. Press **E** again to stand.
2. Follow the path west toward the library. At the entrance, press **E** to go inside. Use the stairs or elevator prompt to choose a landing, or press **B** to choose a floor. **B → Exit to the Mall** takes you back outside.
3. To meet someone, face a nearby student and press **F** when their name appears. Ask how their day is going with **1**, ask for directions with **2** or say goodbye with **3**. Students can remember a previous exchange during this visit.

### Catch a class change

Press **T** and set the campus clock to **1:20 PM on Wednesday, October 14, 2026**. Close the panel, press **B**, choose **Tydings Hall (TYD)** and press **E** to enter. Choose **B → G** for the ground floor. [Look inside 0130 during class](https://eshan327.github.io/umd-simulator/#view=-21.25,4.3,3.1416,-0.108,1.67,52,13.34,autumn,clear,1,2026-10-14,TYD,G) for a preview in photo mode. While walking, try **T → Next class change** to jump to 1:50 PM. Keep **Real time · 1×** on and watch the group leave over the next few minutes.

The default clock starts at 3:15 PM on that Wednesday. Campus time advances at real speed while the simulation runs. You can pause it, skip ahead or revisit an earlier hour. Building hours follow the simulated day. If a time jump would close your current building, the game asks before moving you outside.

## Controls

| Key or gesture | Action |
| --- | --- |
| **WASD** or arrows | Walk at 1.45 m/s. Hold **Shift** to run at 4.5 m/s |
| Drag or click the scene | Drag to look, or click to capture the mouse |
| **Esc** | Release the mouse, end a conversation, close a panel or stop a benchmark |
| **E** | Use the nearby door, stairs, elevator, seat or bronze terrapin |
| **B** | Browse entrances outdoors or change floors indoors |
| **F** | Talk to a nearby student. Use the numbered responses or click a choice |
| **M** | Travel to the east lawn, fountain or library plaza, or start the timed walk |
| **T** | Set the date, time, weather, season and student activity |
| **C** | Open photo mode. Move with **WASD**, rise with **Space**, descend with **Q**, save with **E** |
| **H** | Hide or show the controls |
| **R** | Return to the fountain |
| Speaker or gear | Mute the scene or adjust controls, audio, graphics and performance tools |

**Buildings.** On the map, west is left and the red dot marks your position. Choosing a building brings you to its entrance. Press **E** to enter during opening hours. Doors and floor changes switch between separate walkable scenes. The Academy Loft has its own entrance at Edward St. John.

**Sound.** Click or press a key to start the soundscape. Listen for footsteps and conversations as the fountain fades indoors. Replies appear as text. **Settings → Controls → Local voices** enables speech when the device provides a compatible English voice.

**Timed walk.** Choose **M → Timed walk to the library**. Take any route from the east lawn to within eight meters of the library plaza marker. The on-screen distance measures a straight line to the finish. Dialogs and hidden tabs pause the timer. Switching destinations, resetting, opening photo mode or starting a benchmark ends the challenge.

**Photography.** Try **C → Upper pool**, then **T → Sunset → Back to photo mode**. The camera can rise to 92 meters outdoors or 2.35 meters indoors. **Save photo** exports a PNG without controls. **Match a reference photo** overlays an image from your device for alignment. It stays local and is excluded from exports and links.

**Sharing.** On the hosted site, **Copy view link** saves the camera position, lens, campus date and time, season, weather, student setting and any interior floor in the URL. A shared view opens in photo mode with the clock paused. Conversations stay in the original session.

## How the district was built

- The [original study](study/README.md) covers 600 × 240 meters. The expanded terrain covers 680 × 420 meters, including a 620 × 360 meter walking area. It uses [Prince George’s County planning data](https://gisdata.pgplanning.org/opendata/) and [USGS Maryland Central lidar](https://www.fisheries.noaa.gov/inport/item/80067). The [extension script](scripts/outer-ground.py) registers tiles 209NE03 and 209NE04 against the original one-meter height grid and keeps the core samples intact. X points east, Y up and Z south.
- The fountain follows the outline of county pad 49005. Its five terraces drop about 2.38 meters in total. The granite, spillways, steps, tree positions, entrance approaches, parking details and [distant skyline](scripts/distant.mjs) are reconstructions.
- The [district guide](docs/district.md) distinguishes documented features from estimates. Floor plans and building hours are simulated. This is an independent exploration game. For actual campus directions, use the [university map](https://maps.umd.edu/).
- The 144 fictional students follow daily schedules that include destinations beyond the playable area. Only nearby activity is rendered in detail. A sample class uses [fall 2026 GVPT170 meeting times](https://app.testudo.umd.edu/soc/202608/GVPT). Attendance, friendships, conversations and trips are invented. Two base character models support the wardrobe, animation and pose variations.
- Geographic data, textures, characters, fonts and decoders ship with the game. The soundscape is synthesized in the browser. See the [original study sources](study/SOURCES.md), [asset and software credits](public/credits.txt), [character and decoder notices](public/assets/people/CREDITS.txt) and [project license](LICENSE).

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

Run the automated study and simulator checks with `npm test`. The following geometry and pedestrian tests also need installed Chrome or Playwright Chromium. They build the scenes in memory without a server.

```sh
npm run test:route
node --test tests/interiors.mjs
node --test tests/pedestrians.mjs
npm run test:audio
```

With the production preview on port 4181, run the browser checks one at a time in a second terminal.

```sh
npm run test:browser
npm run test:scenes
npm run test:district
npm run test:social
npm run bench
```

These use Chrome. The district suite visits every modeled level, checks class changes and closed doors, and restores an indoor camera link. The benchmark saves six JSON reports in `test-results/`. Set `URL` for another server or `OUT` to separate benchmark runs.

**Settings → Graphics → Auto** targets 60 FPS by adjusting reflection frequency, shadow range and resolution. **Settings → Performance** offers a frame counter, a 60-second outdoor walk and a 30-second seated view. Keep the window focused at a fixed size. These outdoor tests do not measure every interior or peak class change. The [exterior comparison](docs/realism.md) and [first walk results](docs/verification.md) document earlier builds.
