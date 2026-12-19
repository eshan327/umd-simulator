# McKeldin Mall verification · first playable build

These screenshots and timings document the earlier build. See [the outdoor revision](realism.md) and [the current district](district.md).

The desktop simulator was tested on a MacBook Air with an Apple M4, eight GPU cores, 16 GB unified memory and macOS 27.2.1. The target was 60 FPS, at least 95% of frame intervals within 18 ms, 99% within 34 ms and no pauses over 50 ms.

## Camera views

Chrome captured these frames from the live 3D world at 1672 × 941 with the same afternoon lighting and a 52° vertical field of view. The standing views are the three saved destinations. The seated view comes from pressing E at the initial position.

| Facing uphill from ODK Fountain | Seated at the rim |
| --- | --- |
| ![Up the south path](fountain.jpg) | ![Reflections across the lower pool](seated.jpg) |
| **East lawn** | **Library plaza** |
| ![Looking across the Mall from the east](east-lawn.jpg) | ![Facing downhill from the plaza](plaza.jpg) |

Turning back toward the entrance from the steps reveals the porch, inset doors, arches, upper windows and brickwork.

![McKeldin Library from the steps](library.jpg)

## What passed

- TypeScript and Vite completed the production build. Eleven unit and survey tests passed. The browser geometry test separately sampled the 453.5 m route 18,210 times in each direction. The largest vertical change per sample there was 5.8 mm.
- The movement controller followed the route uphill in 312.3 simulated seconds and sprinted down in 100.9 seconds. The 44.8 m front stair and porch approach was tested separately in both directions. The largest step transition was 13.27 cm before camera smoothing. The timed route covered 87 m in 60 seconds.
- All three arrivals and 40 physical seat round trips passed. One of those seats belongs to a student, leaving 39 available. Tests also covered diagonal wall sliding, map boundaries, canceled travel from a seated position, blocked travel, stopping and preserving heading when standing up.
- The browser walkthrough tested the map pins and destination rows, each arrival, mouse drag, sprint, sit and stand, reset, volume toggle, hiding the controls, graphics selection and restoration, and canceling the comparison and seated test. The test detected no page errors, missing local assets or requests to external servers. A separate functional check advanced a simulated clock through the six comparison passes and confirmed that the previous seat and Manual choices returned. Simulated intervals were discarded.
- A separate student route check covered 20 simulated minutes. Eight walking figures follow paths and use distance to drive their animation clips. The four seated figures are stationary. Their poses and gait remain approximate, especially where paths turn or the grade changes.
- Graphics tests covered sustained low frame rates, delayed recovery and holding Manual settings. Audio checks covered the stereo pan, distance falloff and mute control. These checks do not assess the sound on every speaker or headphone.

## Timings

The runs used a 1440 × 900 viewport at a device scale factor of 2, a 52° vertical field of view, 60% in-app volume and the 2.1 MP cap. The starting drawing buffer was 1833 × 1145. Manual used high reflections and the far shadow range. The final seated comparison changed just the reflection setting to Sky only. The Auto run began at High. Students start at the same route times on each pass.

The walk starts on the south side of the fountain 15 m from its uphill end, rounds the sundial and turns south beneath the oaks. The seated run pans across the lower pool for 30 seconds. These are browser animation-frame intervals measured after loading. They include scheduling delays. They do not measure physical display latency. Fresh load means navigation to dismissal of the loading screen in a clean browser context on the local server.

### Chrome 159.0.8154.112

The visible Chrome test window used ANGLE Metal on Apple M4. The first page loaded in 2.45 s. The fixed walks averaged 59.97 FPS. All six runs met the percentile goals. The third walk had one pause beyond 50 ms. It occurred 40.75 seconds into the walk on the path south of the sundial. A build and a geometry check were running near this part of the third pass, so the cause is uncertain. The results below include that run.

| Run | FPS | p95 ms | p99 ms | Peak ms | Peak at s | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Walk 1](timings/mall-chrome-1-walk.json) | 59.97 | 17.7 | 17.7 | 34.4 | 1.18 | 0 |
| [Walk 2](timings/mall-chrome-2-walk.json) | 60.00 | 17.7 | 17.7 | 17.8 | 7.35 | 0 |
| [Walk 3](timings/mall-chrome-3-walk.json) | 59.93 | 17.7 | 17.7 | 51.0 | 40.75 | 1 |
| [Auto walk](timings/mall-chrome-4-auto.json) | 60.00 | 17.7 | 17.7 | 17.8 | 3.35 | 0 |
| [Seated, live](timings/mall-chrome-5-seat.json) | 60.00 | 17.7 | 17.7 | 17.8 | 0.15 | 0 |
| [Seated, sky](timings/mall-chrome-6-sky.json) | 60.00 | 17.7 | 17.7 | 17.8 | 29.70 | 0 |
| [Walk repeated in isolation](timings/mall-chrome-7-repeat.json) | 60.00 | 17.7 | 17.7 | 17.8 | 27.22 | 0 |

Auto stayed at High for its entire minute. The seated test with a live reflection peaked at 229 draw calls, versus 140 for the sky approximation. The p95 time spent submitting the frame on the CPU was 5.0 ms with live reflections and 3.7 ms with sky only. The displayed frame rate was essentially identical. Keeping the live reflection made the trees, buildings and people visible in the water.

The original six Chrome recordings predate the final packaging and menu updates. The repeat used the final production build with no concurrent builds or tests. The first page loaded in 2.22 seconds and the repeat met all targets. Both the local server and the standalone 8.7 MB HTML file passed the Chrome interaction test. All assets were served locally. Two initial headless Chrome sessions closed early and supplied no timing results.

### Browser scope

Chrome is the target for this handoff. Native Safari performance is unverified. A preliminary Playwright WebKit 27.2 check averaged 29.9 and 30 FPS for two fixed walks before testing switched to Chrome only. That separate browser does not establish Safari performance.

## Visual and interaction review

The [opening concept](opening-concept.png) was a composition reference. The live scene follows the supplied map and the requested early reconstruction. The interface and framing were verified against the design by inspecting the concept and the final Chrome capture side by side with `view_image`. The concept and render were both 1672 × 941. The browser plugin was unavailable, so Playwright captured the actual page in installed Chrome. A separate 390 × 844 check covered the narrow layout and map overflow. Movement still requires desktop controls.

| Element | Reference and outcome |
| --- | --- |
| Title | A white serif title and spaced, uppercase location appear beside the gold compass. Source Serif 4 and Source Sans 3 are bundled locally. The lettering has a shadow to stay legible against sky and leaves. |
| Controls | The top right retains the map, speaker, gear and full-screen outline icons in four translucent circles. Sound and full-screen icons update with state. The narrow layout moves the group above the key hints. |
| Copy | The opening labels match McKeldin Mall, ODK Fountain, Move, Sprint, Look, Travel and Hide. The extra “E · Sit on the edge” prompt is intentional. It changes to “Stand up” and disappears away from the rim. |
| Composition | The path and the granite rim converge toward the library, with water on the right. Moving the nearest lamp back removed a crop at the top of the scene. The actual hill and terrace spacing determine the horizon and the visible height of the drops. |
| Light and trees | The concept had a large overhanging tree in the foreground. The survey leaves this part of the lawn open, so the green and gold canopy and dappled shadows sit farther to the sides. There are fewer people than in the concept to keep campus activity light. |
| Materials and motion | The render is a stylized real-time reconstruction. Its trees, people, library and bright cascades differ from the photographic concept. The five level surfaces and four moving drops use animated ripples and foam. An initial terrain overlap at the cascades was corrected. |
| Seating and travel | The seated camera puts reflected trees and tile in the foreground. The map stays separate from normal walking. Its markers and destination rows both trigger checked arrivals. |

The full project guide lists the [modeling approximations](../README.md#how-the-district-was-built) and [asset credits](../public/credits.txt). The initial scale study remains available separately. The measurements above are for the integrated scene. There is no comparable performance series for every intermediate modeling milestone.
