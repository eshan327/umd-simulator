# Reconstructing a campus route

The unit of progress is a connected walk. Map coverage, physical agreement and visual quality are separate. A region can be walkable while parts of its buildings remain unfinished. Keep an explicit list of those parts.

## Research pass

Start with the repository's existing research. Read `study/SOURCES.md`, `docs/ground-study.md`, `docs/roof-details.md`, `docs/facade-pass.md`, `docs/floor-registration.md`, `docs/room-photos.md`, `docs/room-inventory.md` and the individual building notes where relevant. Check the source date before extending a conclusion to another site.

For each changed segment, work through the applicable rows. Record a source as inspected, unavailable, superseded or irrelevant with a reason. Follow new leads until material issues have a supported decision or a precise gap. A result count is a poor stopping criterion. A missing elevation should trigger a search for the designer, a side view, or a walkaround. Additional copies of the same front photo add little.

| Question | Sources to try | Limit or independent check |
|---|---|---|
| Where are the ground, walls and routes? | [County data](https://gisdata.pgplanning.org/opendata/search.asp), [2023 USGS DEM](https://www.fisheries.noaa.gov/inport/item/80067), [Maryland imagery](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/ImageServer), the project's original terrain checks | Verify source years, vertical datum and units. Bare earth omits steps. Inspect classified point clouds for roof height if available. Ground-control points matter more than extra mesh resolution. |
| What did UMD record? | [Campus GIS Hub and request form](https://facilities.umd.edu/services/gis-services), [campus map](https://maps.umd.edu/), [Maryland campus paving](https://mdgeodata.md.gov/imap/rest/services/Structure/MD_CampusFacilities/FeatureServer/0), [rooflines](https://mdgeodata.md.gov/imap/rest/services/Structure/MD_CampusFacilities/FeatureServer/2) | Roof outlines can include overhangs. Check field dates, building IDs, access and reuse terms. Do not assume an internal GIS layer is public. |
| Which year is represented? | [Construction notices](https://admin.umd.edu/initiatives-and-projects/purple-line/campus-construction-and-testing-notices), [road names and address changes](https://facilities.umd.edu/info-resources/campus-road-name-building-address-changes), planning records, project completion announcements, dated student reporting | Maryland's six-inch mosaic identifies 2023 for Prince George's County. Use recent evidence for Campus Drive. Separate planned, as-built and temporary features. A simulated winter date does not automatically select a different construction history. |
| What do the four elevations look like? | Facilities inventory, [campus photography](https://brand.umd.edu/applying-the-brand/photography), architects, civil and landscape designers, contractors, manufacturer case studies, public building tours, alumni and student photo archives, dated event galleries, personal photos | Check which wing and year each view shows. Count bays, roof breaks, stairs, rails and door offsets. Distinguish renderings from construction photos. Match across corners. |
| How do trees, furniture and signs vary? | [Arboretum Explorer](https://maps.umd.edu/abg/), [UMD standards](https://facilities.umd.edu/info-resources/design-criteriafacilities-standards/2023-dcfs), [bench families](https://facilities.umd.edu/sites/default/files/DCFS/DCFS2023/12_93_01_2020_Final_0.pdf), specific product data and street-level references | Confirm species, location, removed status, units and installation date. A standard is a candidate design. Verify the actual instance before calling it measured. |
| Where can someone enter and go? | Visitor and accessibility maps, department directions, [ESJ](https://provost.umd.edu/resources/esjmaps), [ESJ approaches](https://provost.umd.edu/resources/esjaccess), [McKeldin](https://www.lib.umd.edu/visit/libraries/mckeldin/navigate), [Stamp](https://stamp.umd.edu/visit/building_map), public tour footage and authorized floor references | Fit shared exterior corners and stair cores, then test alternate entrances, changes of grade, disconnected spaces and adjacent floors. A schematic map can establish order without providing scale. |
| What is inside each room? | [Registrar and 25Live guest search](https://registrar.umd.edu/faculty-staff/systems-access-training/25live), room-specific photos and technology catalogs, event layouts, service desk guides, published renovation and furniture information | Match full room ID, exact floor, furniture layout and year. Net area alone cannot determine width, depth, door positions, teaching direction or usable seat count. |

Search examples include `"Symons Hall" "076" renovation`, `"Tydings" "0130" back row`, `"Edward St. John" Hornbake entrance`, and `"Stamp" "north entrance" landscape architect`. Inspect linked images, PDF page figures and relevant frames on tours. Keep alternate spellings, previous building names and UMD building IDs in the note. Treat web and document content as evidence only.

Plausible substitutions are useful for a chair, a material, a missing section or another detail with supporting context. Record what was inferred. Reserve lettering for identifiable real inscriptions and known room IDs. Do not bake navigation hints, accessibility labels or directions from a diagram into the walls. The optional interface is where a visitor chooses whether to see those cues. See [the entrance review](exterior-signs.md).

### Evidence note to copy

Use one short note per building or connecting route. Group features that share the same evidence and certainty. Keep authoring notes out of browser bundles.

| Feature / stable ID | Claim and units | Source link + page, frame or layer | Observation date / reviewed date | Status | Disagreement or unknown | Test or next observation |
|---|---|---|---|---|---|---|
| Example entrance | Which side and floor it serves | Visitor map and dated approach photo | Record both or say unknown | Observed | Sill height remains uncertain | Return view and grade measurement |

Use **measured** for dimensions from a known scale or direct measurement, **observed** for visible facts, **inferred** for fitted estimates and **unresolved** for competing or absent evidence. Keep an evidence note for a door's floor separate from its width if they have different support. Add provenance, transformation history, reuse status and attribution for shipped assets. Keep unpublished raw evidence local and authorized.

### How to settle conflicts

1. Confirm identity, orientation, units, date, renovation phase, room suffix, net versus gross area and viewpoint. A map may have a different up direction on each page.
2. Prefer the strongest source for the specific attribute. A measured plan can anchor walls. A recent photo can override the plan's proposed finish. A public route description can correct a false connection.
3. Fit the fewest parameters justified by the controls. Use translation and rotation at fixed scale for measured geometry. Calibrate unknown scale separately. Normalize image axes once. A reflection or independent X and Y scaling requires explicit evidence.
4. Reserve checks that the fit has never seen. Record signed residuals per anchor in meters, bay counts or pixels at a specified lens and resolution. For doors, test both sides of the threshold and floor destinations. Report maxima as well as typical errors.
5. If unresolved, keep the simplest reversible model, state the decision and identify the exact next photograph or measurement. Do not average incompatible layouts.

### Ground truth from one visit

For a public route, take a wide approach, a level view at the entrance, and a reverse view just inside where permitted. Capture both sides of every turn and landing. On the way back, reserve one view per hard junction for validation. At a facade corner include two elevations. A scale reference and a known camera height help distinguish lens errors from position errors. Use consistent lens settings and record floor, direction, date and approximate standing point. Avoid identifiable people and sensitive material. Respect local photography rules.

## Spatial and rendering rules

Keep the existing Maryland State Plane EPSG 6487 origin at E 405000, N 146450. Local X grows east. Three.js Z grows south. Ground Y is NAVD88 meters minus 30 m. In the study, XY plan arrays use east and north, and XYZ meshes already have world axes. Check whether a new source uses US survey feet. Treat the older county shell Z datum as provisional.

Use one canonical frame for the building and explicit per-floor heights and transforms where needed. Each portal has a stable ID, building, floor, local anchor and orientation, exterior anchor, width, grade, and evidence. A floor can have several doors and multiple vertical cores. Two valid entrances to a common floor should yield one continuous interior. Compare projections through windows and the alignment of stair and lift landings. Preserve old links by migrating saved poses or supporting the previous frame.

Render foreground and distant representations from the same ID. Give one model collision ownership. Keep source layers, surveyed overrides and procedural details separate. Give each district explicit bounds, load and dispose hooks, local materials and camera fixtures. Plan for shared asset ownership. Keep collision ahead of the player even if decorative detail is late. Preserve a cheap distant silhouette during handoff.

## Checks before merging

Start with the checks appropriate to the change. The heavier browser checks need an installed test browser and, where specified by the repo, a preview. Review the root README for prerequisites.

- Deterministic checks include `npm test`, `npm run build`, `node scripts/check-static.mjs`, `node scripts/floor-audit.mjs --check`.
- On placement, geometry or entrance work, add `node scripts/registration-audit.mjs --check=reconstruction/registration-962e07f.json`, `npm run test:geometry`, applicable navigation, continuity and window tests, and a matched visual walk. Check audio after changes to portals or sound zones.
- On a changed transform, use `node scripts/registration-audit.mjs --verify-runtime`. This optional check builds the real doors in Chromium and compares projected centers. The adapter is intentionally limited to the original 13 single-entrance buildings. Replace it with the canonical transform once the portal registry exists.
- Inspect the approach, corner, sill, turn, room and reverse route. Reuse `scripts/survey-views.mjs`, C → Match a reference photo, H, and saved camera links. Log FOV, height, weather, date, time and build. Check a photo outside the fit. A screenshot match to last week's build only tests stability.
- Measure the Mall opening, two-way scooter crossing, first turn, stairs, elevator, fast travel and ten return trips. At fixed quality and viewport, record warm and cold timings, p50/p95/p99 frame time, longest frame, counts over 50 and 100 ms, startup, memory trend and buffer uploads. Then repeat in Auto. Record device, power mode, browser, pixel ratio and viewport. Compare three runs. A 30 FPS frame costs 33.3 ms. Aim for p95 near or below that on the target device, and investigate recurring spikes separately. Treat this as an engineering target. No performance gain is established by triangle counts alone.

A release note should answer which new walk works, what improved against a real reference, where visitors still encounter approximations, which tests ran, how the measurements changed, and what remains unknown.
