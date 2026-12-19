# McKeldin Mall in October

These images and timings document the outdoor revision. The [district guide](district.md) covers the current release.

![The Mall from a flying camera above the east lawn](realism/air.jpg)

[Open the interactive comparison](compare.html) in Chrome to slide between the first playable version and this build. The control works with arrow keys too. All project screenshots here are captures of the live 3D scene. The linked photos open on the original sites.

## What changed after looking at the photos

| Lower spillways | Upper end looking toward the administration building |
| --- | --- |
| ![Library and spillway steps](realism/fountain.jpg) | ![View over the inscription and reflecting pool](realism/upper.jpg) |

The [UMD view across the spillways](https://mdi.umd.edu/sites/default/files/styles/optimized/public/2020-11/CommencementVirtualBackgrounds_UMD_0012-3.jpg?itok=Ure9fKC5) shows a dark, narrow sheet of water between substantial granite shoulders. In the first version the water looked bright white and nearly filled the channel. The new cascades expose a dark bed behind the moving ribbons, thin foam at the impact line and steps beside each drop. A single moving reflection follows the closest pool. Distant pools and low settings use a less expensive approximation.

The [upper pool](https://odk.umd.edu/sites/default/files/styles/optimized/public/2026-05/ODK-Fountain-McKeldin-Mall.JPG?itok=3jEu6NMm) and [fall view](https://cvs.umd.edu/sites/default/files/styles/optimized/public/2022-01/odk.jpg?itok=Dcc8ftgt) show the engraved cap, transverse drain, red pavers and slender benches. The survey heights catch the raised edge here. I leveled the two narrow drain aprons in the render and walking surface, then blended them back into the original grade. The five terraces follow the 74.1 × 5.2 m surveyed pad, with about 2.38 m of drop. The individual tread sizes and lettering are estimates. Donor names are omitted.

| McKeldin Library | From the library plaza |
| --- | --- |
| ![McKeldin between the two green trees](realism/front.jpg) | ![Looking back downhill](realism/plaza.jpg) |

The [front-on campus photo](https://umd-main.transforms.svdcdn.com/production/umd/images/default/FirstDayClasses_08292022_SC_32861.jpg?auto=compress&dm=1729799877&fit=crop&h=1012&s=b1f1c692b00f3fb4a1857ae796c604d8&w=1800) and [McKeldin building reference](https://www.facilities.umd.edu/node/290) show a portico in deep shadow and two large green trees breaking up the brick front. The model now has recessed entries, paired outer columns, balcony rails, a hanging lantern, cornice and rooftop details. Eight adjoining entrances received individual treatments including [Miller Administration](https://admin.umd.edu/who-we-are), [H.J. Patterson](https://www.facilities.umd.edu/node/320) and [Chincoteague](https://facilities.umd.edu/node/308). Glass uses a generated panorama and different rooms light up after dark.

The [long lawn view](https://umd-main.transforms.svdcdn.com/production/umd/images/default/Mall_07132021_JC_1488-1.jpg?dm=1729188663&fit=max&fm=webp&h=1024&q=80&s=3d32bbf4370b3e73ad582259ca6ea23e&w=1024), [October photos](https://today.umd.edu/color-fall-view), [oak appraisal](https://arboretum.umd.edu/sustainable-projects/tree-appraisal-mckeldin-mall-oaks) and [Willow Walk guide](https://today.umd.edu/how-to-take-the-best-graduation-photos) informed the tree-lined edges. The center lawn stays open. The tree rows use a mixture of green, gold and russet crowns, irregular branches, wind, loose leaves and winter silhouettes. Low-level grass grows only near the viewer. Shadows now cross the lawn even outside the range of the detailed shadow camera.

The [original bronze terrapin](realism/bronze.jpg) beside the central approach is a nod to a [campus tradition](https://umpd.umd.edu/directory/testudo). Try E near its nose. The sculpture, placement, sundial, lamps, bike racks, façade details, weather and activity are artistic interpretations. This is an exterior reconstruction with no interiors, live campus feeds or multiplayer.

## Try the same view in different conditions

| Sunset | Night |
| --- | --- |
| ![Evening shadows and sunset](realism/sunset.jpg) | ![Illuminated windows, cascades and paths](realism/night.jpg) |
| **Spring rain** | **Winter snow** |
| ![Rain, umbrellas and wet paving](realism/rain.jpg) | ![Snow and bare branches](realism/snow.jpg) |

Press T to try a different season, set the time or run a twelve-minute day. Weather affects paving, windows, roofs, tree cover, footsteps, student activity and the sound of rain. The water stays on in every season for comparison. The lamps and underwater glow are illustrative. The day cycle includes a synthesized hourly note inspired by the [Memorial Chapel carillon](https://carillon.umd.edu/invited-students/frequently-asked-questions).

| Light and weather | Photo mode |
| --- | --- |
| ![Lighting panel beside the live scene](realism/panel.jpg) | ![Photo controls over the aerial view](realism/inspector.jpg) |

Press C for repeatable camera positions. Try **Upper pool** and aim the center line toward the administration building. **Match a reference photo** accepts a local image. Use the transparency slider to align the top of the coping and the distant roofline. T opens lighting without discarding the camera. H hides the controls. E saves just the 3D rendering. The live side panel and thumbnail presets take cues from [GitBook](https://www.saasframe.io/examples/gitbook-site-customization) and [Attio](https://www.saasframe.io/examples/attio-appearance-settings).

## Where the survey ends

The [supplied study](../study/SOURCES.md) contains the 600 × 240 m playable area. The survey's 26,031-vertex terrain and 1 m elevation grid remain intact. The terrain tests measure that source mesh. Authored steps, level apron corrections and the sundial add local differences.

The distant skyline is a separate background. [The import script](../scripts/distant.mjs) selects 153 [county building footprints](https://gis.princegeorgescountymd.gov/arcgis/rest/services/Cultural/Cultural/MapServer/12) outside the crop and converts heights from feet. It retains outer rings at 10 cm coordinate precision. The display uses simplified roofs, projected windows, estimated ground and tree silhouettes. It adds no travel destinations. Running `node scripts/distant.mjs` optionally refreshes the snapshot from the county service. The simulator itself makes no GIS requests. Credit and reuse details are in [the asset notices](../public/credits.txt) and [the county open data portal](https://gisdata.pgplanning.org/opendata/).

## Chrome measurements

Visible desktop Chrome 159.0.8154.112 on an M4 MacBook Air with 16 GB of memory used ANGLE Metal. The viewport was 1440 × 900 at device scale 2 with the high drawing buffer capped at 1833 × 1145. The default clear October afternoon, student activity, a 52° field of view and 60% in-app sound were active. The local Cloudflare preview took 3.03 seconds from fresh navigation to dismissal of the loading screen. That time includes scene preparation.

| Final build | FPS | p95 ms | p99 ms | Slowest ms | Above 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| [60 s high-quality walk](realism/chrome-1-walk.json) | 60.0 | 17.6 | 17.7 | 17.8 | 0 |
| [60 s Auto walk](realism/chrome-2-auto.json) | 60.0 | 17.7 | 17.7 | 17.8 | 0 |
| [30 s seated pan](realism/chrome-3-seat.json) | 60.0 | 17.6 | 17.7 | 17.8 | 0 |

Auto stayed at High. The measurements cover 9,000 browser animation-frame intervals after loading, across the scripted fountain walk, sundial turn, oak corridor and seated rotation. They include scheduling delays. These measurements do not establish a frame rate for native Retina resolution, prolonged thermal load, other hardware, aerial views or every weather mode.

To reproduce, run `npm run host:check`, start `npm run host:preview`, then run the commands below one at a time from the repository root. Keep the test window in the foreground.

```sh
npm test
npm run test:route
URL=http://127.0.0.1:8787/ npm run test:scenes
URL=http://127.0.0.1:8787/ RUNS=walk,auto,seat OUT=test-results/final-timing npm run bench
```

Twelve unit and study checks passed. The route check sampled the 453.5 m approach 18,210 times each way, climbed and descended the 44.8 m library approach and checked sitting and standing at all 40 fountain positions and 34 benches. One rim position is reserved. Walking the measured path took 312.3 simulated seconds. A downhill sprint took 100.9 seconds.

Chrome exercised the local Cloudflare build and the standalone file, including switching between the camera and lighting, pressing Space to rise, keyboard navigation, saving a PNG, loading and removing a reference, changing weather, and pausing the timed walk. The HTTP link test used a substitute clipboard to avoid changing the computer's clipboard. The hidden-tab test used simulated visibility events. The separate desktop walkthrough covered travel, the plaza, graphics settings, benchmark cancellation, narrow screens and requests to other origins. [Hosting details](hosting.md) include the cache and 404 checks.
