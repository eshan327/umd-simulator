# Fall 2026 reconstruction review

Reviewed December 19–20, 2026. The reference build was `962e07f`. The revised build covers the Mall, a continuous section of Campus Drive and the public route through Stamp. **It remains an approximation.** A playable floor can contain only part of a building. The site and room studies record which parts are supported by references and where measurements are still missing.

## Walk it

At ODK Fountain press **B**, find **ESJ** and go to the ground entrance from the Mall. Press **H** to hide the interface. Follow the concourse north and take the east ramp out toward Hornbake. Go west along Campus Drive to Stamp’s southeast entrance. Turn left along the Book Center frontage and right into the open dining area. Upstairs, visit Gallery 1220 by the balcony. Leave through Main, take the west terrace ramp, then return via the H.J. Patterson doors on ESJ 1. The elevator returns to G and the Mall. The reverse trip starts at the same Mall entrance. **E** calls an elevator and opens the floor selector inside a car.

Both ESJ ground and first floors can be crossed independently in either direction. The Academy Loft remains separate. Use the [ESJ approach list](esj-plan.md) and [Stamp walk](stamp-interior.md) for stairs and alternatives. The directory and diagrams identify modeled accessible approaches. Actual grades, operating conditions and access require separate verification. The [signage review](exterior-signs.md) explains why the directions stay in the interface.

**Other behavior.** B immediately focuses room search, including after M. Try TYD 130 or JMZ 120. Exact numbers and suffixes remain distinct. The timed library walk permits running, disables both scooter controls and ends when a replacement destination is committed. Opening a shared photo pauses its clock. Sunset uses the date’s evening crossing of −0.833° solar elevation.

## Geometry and reference checks

| Measure | Original | Revised |
| --- | ---: | ---: |
| Buildings / playable stops / working door pairs | 15 / 68 / 17 | 16 / 70 / 23 |
| Interior transitions / usable seats | 202 / 5,466 | 212 / 5,556 |
| Transparent panes tested by rays | 4,094 | 4,093 |
| Symons centers outside, out of 39 | 19 | 0 |
| Tydings centers outside, out of 57 | 8 | 0 |
| Outside county polygons, out of 418 | 44 | 17 |
| More than two meters beyond those polygons | 26 | 2 |
| Symons corners outside, out of 156 | 93 | 0 |
| Tydings corners outside, out of 228 | 43 | 14 |

**How to read the numbers.** The audit compares 56 floors in 13 buildings. McKeldin, ESJ and Stamp have specialized plans. The 418 centers are a subset of all 828 search entries. The room and classroom audit uses another denominator, 748 distinct numbered visits and 92 teaching rooms. Bounds catch gross registration errors. A center inside the polygon cannot validate a doorway or a wall. Test geometry and authorship separately.

- **Symons and Tydings.** Authorized Facilities G and 1 drawings, campus map, county geometry, state imagery, entrance views and room references including 25Live 0200, 0130 and 1132 resolved the two orientations. All ten levels use the revised frames. The original exterior sills stay fixed. See [control points, before and after plans and room-level residuals](hall-alignment.md). Tydings’ largest remaining corner excess is 0.620 m. The 2019 glass and floor controls flag an upper Tydings setback difference of about 4 m and a Symons east and south mismatch approaching 3 m.
- **McKeldin.** The [map collection study](interior-model-search.md) separates 681 records in the main bank from 120 beside the ramp. The 43 main case groups agree with the source model within 3 cm at their centers. Four aisles were swept with a 0.26 m radius walker. The seven detached groups conflict with the current ramp and study-area assumptions. Preserve the open junction until its section is known.
- **ESJ.** [Official maps and separate projection checks](esj-plan.md) informed the two crossing floors and the projected views from B and 2. The north edge of level 2’s modeled glazing moved from 40.24 m south of the reference to 1.25 m south. B still projects beyond part of the indexed floor space. The east delivery vestibule remains unresolved.
- **Stamp.** [County multipatches, lidar, photography and terrain](stamp-evidence.md) constrain the exterior. The modeled difference in entry levels is 4.35 m compared with 4.37 m from the point samples. The southeast wing has a separate low roof. The [fall 2026 plans and photos](stamp-interior.md) support the food court, balcony, gallery and Information Desk. The [ground-floor shopfronts](stamp-interior.md#ground-concourse-and-book-center) use paired photographic views and the 2012 and 2026 plans. The shops remain closed. The other floors and many rooms on these levels remain unbuilt.
- **Coverage.** [Building-by-building evidence](evidence-inventory.md) includes 16 primary Facilities photographs, 15 additional facade views, nine quiet-space images, 15 distinct county 3D objects and 94 previously reviewed guest catalog entries. Teaching photos cover 90 of 92. Marie Mount 0100 and Taliaferro 1101 lack layout images. Selected plans and room views were rechecked during this work. [The model search](model-search.md) distinguishes individual buildings, room models, campus layers and landmark scans from unrelated or unverifiable files.

## Outdoor shimmer

The floating-point scene pass bypassed the canvas edge sampling. The outdoor renderer now uses a small local contrast filter and projects the prior frame into the current view. It compares interpolated and nearest depths, clips color history to neighborhood contrast and limits persistence during fast movement. The weight fades from 6 m out to zero at 1.8 m from a door. History resets indoors, in photo mode, on resize, on large turns and on long frames. The two display buffers cost 8 bytes per pixel, about 16 MiB at 1833 × 1145. They are released above 4.2 million pixels, where the spatial filter still operates on supported hardware.

Paving uses stable sun samples. Treads avoid coincident edge geometry. The sun map tracks a snapped light transform and refreshes on motion, lighting changes and the end of a swing. Boundary foliage has depth. The Campus Drive contact lines use camera-facing strips with fractional pixel coverage. The physical wire diameters and supports stay fixed. The 800 × 500 view from the main terrace revealed the earlier broken lines clearly. Use `SHOTS=contact-wires BOUNDS=1 INSPECT=1 node tests/survey.mjs` to inspect the correction.

The comparison below used Chrome at 1440 × 900 with equal 1/60 s animation ticks. Each replay ran 54 frames with nine settling frames excluded. The statistic is the average proportion of pixels where the absolute second difference of 8-bit luminance exceeds 85. These measurements compare the original outdoor renderer and the stabilized candidate after the lettering review and before the final cable and ground concourse passes.

| View | Original | Stabilized | Relative reduction |
| --- | ---: | ---: | ---: |
| ODK lateral walk | 2.829% | 1.539% | 45.6% |
| Library approach | 2.092% | 1.938% | 7.4% |
| Symons approach | 4.234% | 4.068% | 3.9% |
| ESJ approach | 5.639% | 5.420% | 3.9% |
| East lawn | 0.868% | 0.051% | 94.2% |
| Plaza turn | 12.476% | 11.981% | 4.0% |

This signal includes real motion, water, parallax and swinging doors. The plaza turn is particularly sensitive to movement. Average luminance changed by at most 0.21%. Adjacent-pixel contrast fell about 26% at ODK and 35% on the lawn. Fine grass looks softer. The three additional 110-frame door approaches and reversals crossed the history cutoff. Frame pairs from the largest whole-image brightness steps at the library, Symons and ESJ show the dark door leaves clearing the lit lobby. No claim is made that all shimmer or every lighting transient is gone.

## Real-time measurements

MacBook Air M4, Chrome 159.0.8154.113, Apple Metal via ANGLE. CSS viewport 1440 × 900 at DPR 2, FOV 52°. Fixed high uses a 1833 × 1145 buffer with pixels, shadows and water at 2. Auto may change resolution. Walking runs last 60 seconds, seated runs 30 seconds. The table shows the median of each metric across three repeats. The minimum one-second frame count scans every frame-aligned second.

| Revision and mode | FPS | p50 / p95 / p99 ms | Worst ms | Frames >50 / >100 ms | Minimum in 1 s |
| --- | ---: | --- | ---: | ---: | ---: |
| Original fixed walk | 49.64 | 16.7 / 33.5 / 34.4 | 101.0 | 12 / 1 | 28 |
| Original fixed seat | 46.44 | 16.7 / 34.1 / 49.0 | 99.4 | 6 / 0 | 33 |
| Original Auto walk | 47.57 | 16.7 / 33.7 / 34.4 | 116.6 | 9 / 1 | 26 |
| Original Auto seat | 51.93 | 16.7 / 33.4 / 34.3 | 50.2 | 2 / 0 | 36 |
| Stabilized fixed walk | 59.98 | 16.7 / 17.6 / 17.7 | 34.2 | 0 / 0 | 58 |
| Stabilized fixed seat | 60.00 | 16.7 / 17.6 / 17.7 | 17.9 | 0 / 0 | 59 |
| Stabilized Auto walk | 51.87 | 16.7 / 33.4 / 34.3 | 100.2 | 2 / 1 | 30 |
| Stabilized Auto seat | 59.13 | 16.7 / 17.6 / 33.3 | 34.3 | 0 / 0 | 53 |

**Power changed between sessions.** Low Power Mode was on at baseline and off during the three stabilized runs. Median fresh-page ready time was 6.67 s and 5.06 s respectively. The latter runs preceded the last landing, case, lettering, edge and wire changes. These observations do not establish a controlled speedup. Auto still had long frames.

I repeated the walk once per mode with Low Power Mode on, after the lettering pass and before the wire and shop changes. Use these figures as a check against the first session. They are single runs.

| Mode | FPS | p50 / p95 / p99 ms | Worst ms | Frames >50 / >100 ms | Minimum in 1 s |
| --- | ---: | --- | ---: | ---: | ---: |
| Fixed high | 59.78 | 16.7 / 17.7 / 17.7 | 34.3 | 0 / 0 | 55 |
| Auto | 46.75 | 16.7 / 33.9 / 34.4 | 150.0 | 14 / 2 | 26 |

Auto missed the 30 FPS floor. Its level changed at 24.19 s and 44.31 s, alongside frame intervals of 117 ms and 66.5 ms. The longest interval began around 20.75 s. A resolution change alone cannot account for all stalls. For the steadier walk on this machine, choose **Settings → Graphics → Manual** with High water reflections, Far shadows and the 2.1 MP limit. The Auto opening buffer was 2318 × 1449.

## Verification and remaining limits

- TypeScript, production bundle, static-file validation, standalone export, 80 unit tests, runtime projection, the 68-stop legacy floor audit, evidence audit, exterior checks, geometry, audio, 20 adjacent Tydings stair/elevator transfers and 8,564 north approach samples passed.
- Four rendered hall trials alternated stair and lift in both buildings, visiting TYD 1132, TYD 0130 and SYM 0200 with outdoor returns. These preceded the final decor review. The fixed camera regression exercised 18 old links in clear and rainy weather plus a 390 × 844 directory. A separate walk tested McKeldin stairs and elevator, the return outside and the Tydings and ESJ entrances. The closed-car optimization skips the outdoor pass only while the car is traveling. The older and current cabin JPEGs differ, so pixel identity has not been established.
- The controller suite exercised 82 crossings in 477,426 simulation ticks, including ramp, stair and elevator paths. Ten unload/rebuild cycles kept 386 scene children with post-collection JS heap about 64.28–64.40 MB. This measures JavaScript heap only. The live streaming test withheld a cold request, canceled travel, then rode through the district, reversed and made ten returns to Stamp. One chunk request served the visit. The initial observation includes startup and deliberate request delay. Keep it separate from warm pacing. In the wire build, before the Stamp shopfront changes, first arrival had a 17.7 ms p95 and one frame reached 199.9 ms. Each of ten warm returns had a p95 at or below 17.7 ms. The longest warm frame was 66.6 ms. All ten retained 1,892 WebGL buffers, 61 textures, 125 programs, 1,153 vertex arrays and 62 framebuffers with zero buffer uploads on the returns. The initial uploads and the subsequent building entry are separate. These object counts cannot measure GPU memory in bytes.
- The rendered route ran in both served and offline editions at 800 × 500. Each produced 29 HUD-free views in 7,834 frames with 12 crossings and four rides, including the reverse route. Offline used zero HTTP requests. Long straights use Shift and fixed simulation steps up to 100 ms. These are path tests. The served walk preceded the final cable and shop changes. The separate 12-view offline cable survey and the 15-view Stamp survey cover those additions.
- Earlier headless Chrome sessions closed during longer runs. The complete walks passed using installed windowed Chrome. The initial full photographic crawl hit an AudioContext error. The targeted 23-view survey, legacy camera pairs, window checks and rendered walks cover selected views. They do not constitute an exhaustive visual inspection of every address. The two missing 25Live photos, room heights, glazing, upper setbacks and most furniture remain limitations.

## Repeat locally

Use Node 24, installed project dependencies and Chrome. Run the production build and `npm run portable` in a separate checkout if preserving an existing portable export. Start the production preview on port 4181. Use a separate output directory for each run.

```sh
npm run check
npm test
npm run build
node scripts/check-static.mjs
npm run audit:evidence
npm run audit:registration
node scripts/registration-audit.mjs --verify-runtime
node scripts/floor-audit.mjs --check
WINDOWS=1 npm run test:geometry
npm run test:north
npm run test:visit
npm run test:cores
npm run test:audio
npm run portable
npm run preview -- --port 4181
```

With that preview running, use another terminal.

```sh
export URL=http://127.0.0.1:4181/
npm run test:interactions
npm run test:windows
npm run test:continuity
npm run test:reconstruction
npm run test:streaming
VIEW=1440x900 npm run test:motion
WALK_SMALL=1 npm run test:rendered
for hall in SYM TYD; do
  for mode in lift stairs; do
    HALL_SMALL=1 HALL=$hall ORDER=$mode OUT=test-results/$hall-$mode node tests/hallWalks.mjs
  done
done
for n in 1 2 3; do
  OUT=test-results/bench$n RUNS=walk,seat,auto,autoseat npm run bench
done
node scripts/frame-report.mjs test-results/bench1 test-results/bench2 test-results/bench3
```

The local comparison page is at `test-results/Fall-2026/index.html`. The separate standalone file is `portable/UMD-Fall-2026.html`. Both are local outputs, excluded from version control. Keep their relative location for the comparison page’s saved camera links.

The most useful next measurement is a section through the Tydings courtyard and upper return. It can test the remaining setback error without moving the verified entrance or shrinking classrooms. In parallel, establish McKeldin’s ramp section before placing the second bank of cabinets.
