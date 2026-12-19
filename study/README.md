# College Park · McKeldin Mall

> This directory preserves the supplied scale viewer, normalized geography, tests, timing helper and source notes from `College-Park-Codex.zip`. The original viewer rebuild scripts, sample measurements and planning documents mentioned below remain in the ZIP. Use [the project instructions](../README.md) to run the new simulator.

Open **Mall-Study.html** directly in a desktop WebGL 2 browser. All assets are embedded. The viewer works offline without opening a terminal. If a chat preview suppresses scripts, download the ZIP and open the extracted HTML in Safari or Chrome.

The study answers three questions. How high is the hill? Which pathways, tree lines and building envelopes are already in public data? How much terrain geometry can be removed within a measured tolerance? This is an independent, untextured scale study. It omits detailed facades, stairs, collision, tree meshes, sounds and people. The colored pad approximates where the water goes. The canopy toggle paints mapped cover on the ground. A few buildings extend over the edge because their whole geometry was retained.

## Look around

- Select **Overview** or **Plan**. Drag to orbit and use the scroll wheel or trackpad to zoom. Reselect a view to reset it. Toggle **Canopy map** and **Walk lines** to inspect the data.
- Select **Library**, **Fountain** or **East lawn**. Drag to look. Use WASD or arrow keys to move. Hold Shift for faster travel. This camera samples the regular ground grid at 1.65 m, ignores walls and has no walking physics. Touch supports camera selection and drag. Free movement needs a keyboard.
- Select **Run 60 s test** and leave the window focused. Save the resulting JSON. Toggle **Adaptive terrain** and repeat at the same size. Resizing, switching windows or pressing Escape discards the run. A measured 60 seconds may end a little later with a slow renderer.

The trace is a deterministic camera pass, traveling west at 6 m/s for 54 seconds from local X 155 and Z 2, turning over one second and returning for five. It tests geometry cost with constant scene content. It cannot measure streaming or native input latency. There is no telemetry. The JSON includes user agent and display settings. The files under checks/ are single runs from software-rendered Chromium on Linux, with a 1200 × 542 internal buffer. They are smoke tests only. All reported CPU times cover camera work and rendering submission, excluding asynchronous GPU execution and some interface work.

## Develop

Use the current viewer as a reference. **FIRST-TASK.md** is the opening brief for Codex. **BLUEPRINT.md** is the full guide, including art direction, sizing, source links and goals. **SOURCES.md** contains data and attribution details. The PDF is provided separately.

Node 24 with npm was used here. The initial install needs access to the public npm registry. A viewer rebuild needs no GIS software.

```sh
npm ci
npm test
npm run build
```

Edit study.mjs or page.html before rebuilding. build.mjs bundles Three.js, viewer code, data and license into Mall-Study.html. Keep generated output separate from authored changes. The study has no API keys, CDN dependencies or analytics. Stop tracking node_modules if initializing a repository.

## Interpret the data

The crop is 600 × 240 meters. Local X is east, Y up, Z south. The horizontal origin in Maryland State Plane EPSG 6487 is E 405000, N 146450. Ground Y = NAVD88 meters − 30. Included plan points use local east and **north**, so negate the second value for Three Z. Shell vertices are already local Three XYZ.

- data/grade.json contains one-meter grid vertices stored in centimeters relative to the height origin. North is row zero. Index x = column − 290 and z = row − 120.
- data/compact.json contains indices into sampleIds, which reference the flat row-major grid. Its tolerance compares discrete elevations against a resampled grid. The viewer retains both meshes for A/B testing. Use one in production.
- data/shells.json contains nonindexed triangle lists. Approximate shell elevations should be checked against the terrain, especially at the doors. data/buildings.json has 2023 footprint rings with original height attributes in feet.
- data/paving.json, pads.json and canopy.json contain polygons as a list of rings, with holes after the first. data/walks.json contains polylines. IDs are source feature IDs. Clipping may split one source feature into several parts.
- Features can disagree across years. Preserve the raw outputs, correct them with overlays, and record the observation behind each correction.

County data adapted from the [Prince George’s County Planning Department](https://gisdata.pgplanning.org/opendata/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Terrain from USGS via NOAA. See SOURCES.md for changes, notices and reproducibility.
