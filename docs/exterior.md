# Walking the Mall

The outdoor model uses metres. Positive X points east, positive Y points up and positive Z points south. Survey inputs use northings, so the scene negates the map's second coordinate. The [survey notes](../study/SOURCES.md) describe the county building, paving and cultural layers and the USGS terrain grid. The [district guide](district.md) links the University of Maryland records for each building.

## Library approach

The county sidewalk approaching McKeldin branches. Feature 147318 ends on the transverse landing. Features 147319 and 147517 turn off it toward the lawn. Concrete polygon 188222 traces the two side approaches. The model follows those routes with a centered upper flight, a gently cross-sloped landing and two lower flights separated by grass. The local terrain mesh has finer triangles there. Walking, grass and paving agree on the landing height.

| Modeled stair | Width | Elevation change | Risers | Riser height |
| --- | ---: | ---: | ---: | ---: |
| Central upper | 11.65 m | 1.433 m | 9 | 15.9 cm |
| North lower | 7.93 m | 1.009 m | 6 | 16.8 cm |
| South lower | 7.86 m | 0.948 m | 6 | 15.8 cm |

The [stairs and local grade](../src/approach.ts) use estimates for individual treads, rails and risers. The elevation grid samples at one metre intervals. Walkers follow a continuous profile over the stepped geometry. On the former edge of the landing, X = −181 m, a jump of about 64 cm has been replaced by a height change below 5 mm per 25 mm walking sample on the two test paths.

The library front spans approximately 74.72 m, close to the county shell’s 74.88 m north–south extent. The modeled entry elevation is 13.58 m above the local vertical origin. [The campus photo](https://umd-main.transforms.svdcdn.com/production/umd/images/default/FirstDayClasses_08292022_SC_32861.jpg?auto=compress&dm=1729799877&fit=crop&h=1012&s=b1f1c692b00f3fb4a1857ae796c604d8&w=1800) provides a visual reference for the portico, green trees and wings.

## Doors and building fronts

The [building-by-building reference review](facade-pass.md) compares campus photographs with each modeled elevation.

The 16 buildings have 23 working exterior door pairs. The [seven ESJ entrances](esj-plan.md) include the separate Academy Loft door. [Stamp](stamp-interior.md) has two entrances at different heights. Each pair shares its sill location, outward-facing yaw, open fraction and passage width with the crossing logic. The hardware includes bilateral handles, hinge barrels, kickplates and a closer housing. The moving panes tint the visible scene without writing to the depth buffer. Closed glass still blocks the walker. Decorative side bays remain fixed.

The [county shell assignments and trim](../src/facades.ts) separate adjoining halls even when two buildings share a survey mesh. The roof silhouettes and massing come from the county geometry. Window pitch, finish, fanlight details, masonry courses, lamp locations and hardware are interpretations. The brick facades now have recessed upper and lower window openings. Viewed from outside, stationary glass combines a sky and canopy panorama with a perspective projection of an enclosed room. Shelves, desks, shades and ceiling strips move in perspective as you pass. These are illustrative spaces and do not reflect actual layouts or occupancy. Entry glazing shows the modeled lobby when its doorway view is active and a recessed projection beyond that range.

| Front | Details to look for |
| --- | --- |
| McKeldin | Three arches, columns, stepped base, grilles and balcony rails |
| Miller Administration | Broad central flight and paired lanterns, flanked by two recessed porticos with four columns each |
| Jiménez | Three segmental arches, one through-door and a balcony |
| H.J. Patterson | Lantern, flat entrance and arched dormers |
| Edward St. John | Historic Mall colonnade, separate Loft, west atrium and ramps to the southwest and Hornbake doors |
| Symons | Alternating masonry blocks and low vents |
| Chincoteague | Stone arcade with three openings and elevated columns |
| Francis Scott Key | Wide stairs, lamp brackets, raised head trim and keyed lintels |
| Woods | Narrow window bays, simpler surround and vents |
| Marie Mount | Wider windows, raised door cornice and bronze lanterns |
| Tydings | Arched courtyard entrance and raised balcony |
| Lee | Four columns, peaked dormers and a second decorative doorway |
| Mitchell | Curved treads and layered door jambs |
| Taliaferro | Asymmetric wings, deep side blocks and brick lintels |
| Skinner | Stone columns, stepped portal trim and stone window keys |
| Stamp Student Union | Main portico and steps, west terrace and lower southeast entrance |

## Outdoor lettering

The model retains lettering on the masonry only where a photographic reference indicates a building name. McKeldin uses the [Facilities facade](https://www.facilities.umd.edu/node/290). The shorter Tydings inscription follows the [departmental entrance image](https://econweb.umd.edu/~coughlin/). [Key](https://alumni.umd.edu/networks/academic), [Woods](https://drupal-setup3.bsos.umd.edu/gradprofile/efird/mary), [Symons](https://www.arec.umd.edu/graduate/ms), [Chincoteague](https://www.gvpt.umd.edu/research-lab-researchers), [Lee](https://www.facilities.umd.edu/node/319), [Mitchell](https://admissions.umd.edu/connect) and [Edward St. John](https://sustainability.umd.edu/buildings) provide other entrance references. The model uses smaller engraved lettering over the original stone. Size, punctuation, apparent depth and historic wording are approximate. The secondary ESJ canopies remain unlettered. The Patterson frieze follows the [lecture directions photo](https://science.umd.edu/labs/atrium/Symposium10/directions.htm).

The west capstone retains the [ODK name](https://odk.umd.edu/). The [east-end photograph](https://www.worldatlas.com/cities/8-of-the-most-walkable-towns-in-maryland.html) informed the simple ΟΔΚ medallion, low riser and two bronze inserts near the end of the pool. Their placement and dimensions are estimates. The [49 panels](fountain-study.md#along-the-water) show initiation years and omit individual names. Their order along the banks is approximate. Numbers around the sundial serve as hour markers. The [entrance and lettering review](exterior-signs.md) removed three pedestrian signs whose locations had no photographic support.

## Fountain and planting

County pad 49005 anchors the modeled 74.135 × 5.21 m fountain. Its identification is inferred from position and shape. Five pool surfaces descend a total of 2.38 m through four falls. The model leaves 4.25 m clear between the coping edges, with a 2.93 m opening at each spillway. Pool levels, freeboard and stone sizes are estimates informed by the [spillway](https://mdi.umd.edu/sites/default/files/styles/optimized/public/2020-11/CommencementVirtualBackgrounds_UMD_0012-3.jpg?itok=Ure9fKC5) and [upper pool](https://odk.umd.edu/sites/default/files/styles/optimized/public/2026-05/ODK-Fountain-McKeldin-Mall.JPG?itok=3jEu6NMm) views.

The sloping stone curb beside each flight follows the modeled grade. Five shallow treads accommodate each drop. The count, granite aggregate, recessed ceramic faces and fine joints are visual approximations. Wind ripples cross waves from the drops, with small rings around the eastern riser. The thin falling sheets separate into streams and foam at their bases.

At 1.45 m/s a straight walk along the fountain takes approximately 51 seconds. The 40 modeled rim spots sit about 33–55 cm above adjacent standing points. Seated eyes are 93.5 cm above water. The dark bed, wet stone, fine surface ripples and foam remain visible at low graphics quality. At higher quality the nearest live reflection fades between pools over 0.31 seconds. The old camera projection stays paired with its image. Only one new reflection is rendered per refresh. More distant and low-quality views use a sky and campus approximation.

The [oak rows](https://arboretum.umd.edu/sustainable-projects/tree-appraisal-mckeldin-mall-oaks) and mapped canopy guide tree locations. Individual trees vary in flare, branching, pruned limbs, width, height and color. Soft contact shadows follow the coping, bench feet, porch slabs and brick stair cheeks. Concrete panels vary in weathering, with discoloration collecting at joints and along the edge. Ground contact tint carries a second mask for exposed soil at the roots. The [green lawn](https://cgs.umd.edu/news/qiu-receives-prestigious-award-pioneering-research-low-carbon-technologies) and [autumn colors](https://marylandglobal.umd.edu/global-learning-all/study-abroad/affordability/scholarships/umd-education-abroad-scholarship) informed the seasonal grass palette. Mowing lines rotate toward the side lawns. Short tufts lean with the cut and thin out at exposed roots. Slightly worn soil frames the paths. Fallen leaves collect along paving edges. The precise tree inventory, leaf distribution and furniture placement are approximate.

## Distant views

[From the library plaza](https://eshan327.github.io/umd-simulator/#view=v2,-195,.4,-1.556,-.076,1.65,52,15.25,autumn,clear,1,2026-10-14) · [Across the fountain](https://eshan327.github.io/umd-simulator/#view=v2,-9,-2.3,-1.558,-.036,1.65,52,15.25,autumn,clear,1,2026-10-14) · [Uphill from the east lawn](https://eshan327.github.io/umd-simulator/#view=v2,155,-4,1.584,.025,1.65,52,15.25,autumn,clear,1,2026-10-14) · [Through McKeldin’s front windows](https://eshan327.github.io/umd-simulator/#view=v2,0,27.85,3.1416,-.085,1.65,52,15.25,autumn,clear,1,2026-10-14,MCK,1)

These views use a 1.65 m eye and 52° vertical field of view. Compare the central sightline with [the university's summer view](https://umd-main.transforms.svdcdn.com/production/umd/images/default/Mall_07132021_JC_1488-1.jpg?dm=1729188663&fit=max&fm=webp&h=1024&q=80&s=3d32bbf4370b3e73ad582259ca6ea23e&w=1024) and [the view toward Miller](https://admin.umd.edu/sites/default/files/styles/optimized/public/2024-07/Students_Mall_11062020_JC_8664.tif__1.jpg?itok=6VjLBlKh). The cameras and dates differ. Looking back from the fountain revealed two side pediments missing from the original survey model. [UMD’s closer photograph](https://admin.umd.edu/who-we-are) helped place the colonnades and trees. The side doors are decorative.

In clear weather, the afternoon haze blends in about 4% sky color at 400 m on axis. Rain, snow, mist and lower light increase that contribution. Distant scenery fades toward the sky beyond the Mall. On browsers with clip control and floating-point targets, [the camera](../src/optics.ts) uses reversed depth to keep overlapping frames, roofs and brickwork distinct hundreds of metres away. Conventional depth remains available on other hardware. The light follows the walk in shadow-map pixel increments. Mapped canopy shade blends in at the edge of the moving shadow map.

The same branch meshes and folded foliage remain in place from all viewpoints. Seasons determine the leaf count and the shape of exposed winter branches. Camera movement and quality changes leave those meshes intact. Each 3.21 m lawn tile has up to 49 × 49 tufts that shrink into the soil between 5.15 and 11.86 m. Shorter blades taper earlier. The nine-by-nine grid recycles rows at least 12.84 m away. Scattered leaves taper out between 19 and 35 m, inside the 42 m upload radius. The larger buildings beyond the district retain their footprint and roof silhouette with simpler windows. Window grids, masonry joints, lawn stripes and paving seams soften as their projected size falls below a pixel. Exterior lettering uses filtered transparency.

## Daylight and sound

The model uses [NOAA’s fractional-year solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) at approximately 38.986° N, 76.942° W with the Eastern time offset on the simulated date. On October 14 at 3:15 pm the sun is about 33° above the southwest horizon. Choosing a visual season changes vegetation while the selected calendar date governs solar direction. Entry cover suppresses precipitation under the nearest porch and slightly adjusts exposure.

Four separately positioned [cascades](water-source.md) use a mix of three field recordings. The pool's high frequencies and faint pump follow a distance-weighted position between the falls. The [footsteps](step-source.md) alternate among six takes per surface. The mixer transforms the listener through the entry, reduces high frequencies as doors close and varies ventilation and reflections with the room and time of day. These are interpretations. The source recordings were made elsewhere.

## Moving between sections

[Outdoor tiles](../src/tiles.ts) give the large terrain and façade meshes independent vertex and index buffers. All visible sections draw immediately. Window views, reflections and shadows count as use. One extra section per frame can warm up within 125 m, even behind the visitor. A section can release its graphics buffers after ten seconds out of view, once the player has moved more than 64 m from the last viewing point and the section is over 165 m away. At most one section retires per frame. Turning around in place retains the whole view. The current download includes the entire Mall and keeps the geometry locally for offline play.

[Interior streaming](../src/district.ts) keeps up to three floors. The player's position and direction help choose the next entrance, stair, passage or lift destination. The occupied floor and a visible connecting floor stay loaded. Pending requests can survive a quick turn and are cancelled on departure. [Doorway views](../src/portals.ts) prepare shaders and upload static batches ahead of a turn. At 21–30 m, the rendered glass blends over the live lobby. Cropping the second camera to the opening keeps the same perspective and limits work on the rest of the scene.

## Checks

- `node --test tests/grade.test.mjs` checks the terrain for open seams, samples the full sundial perimeter and compares the walking height with all eight fountain flights. The test samples each tread at three distances from the pool.
- `node --test tests/optics.test.mjs` checks depth precision and both reflection projections. Run `node tests/turns.mjs` against the local preview to measure static uploads during turns by the library, the pool and Miller.
- `node --test tests/tiles.test.mjs` checks that splitting the large district meshes for visibility testing preserves triangles, vertex attributes and bounds across tile edges. It also exercises release and return from opposite ends of the district.
- `node --test tests/exterior.mjs` checks window brightness, the evening light transition and the invariance of tree geometry in an isolated software WebGL fixture.
- `node --test tests/exterior.test.mjs` checks solar direction, daylight-saving offsets, stair elevations and lateral grade continuity.
- `node --test tests/route.mjs` probes the two side approaches, both full-length fountain paths, standing points, closed door leaves, open passages and standing-height sightlines from either side of each doorway.
- `node --test tests/audio.mjs` uses offline stereo output to check listener rotation, distance, open and shut doors, floor finishes, master mute and separate channel levels.
