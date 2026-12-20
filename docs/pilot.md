# First expansion  ·  From the Mall through ESJ to Stamp

Engineering sequence for the fall 2026 reconstruction, starting at `962e07f`. Each numbered change should be testable and reviewable on its own. Start collecting the evidence for later changes immediately. Avoid bundling map edits with renderer or input refactors.

## 1  Establish the benchmark and correct the obvious interaction bugs

Capture matched views at ODK, ESJ, Symons, Tydings, and inside McKeldin looking out. Preserve the original build and test data. Model permanent fall 2026 features and omit temporary barriers and detours. The current start date is October 14. Time of day, season and construction history are separate.

- In `src/district.ts` and `src/main.ts`, make B focus search. Test real keystrokes B then MCK, not just setting the input's value. Press B while Travel is open and verify that Buildings opens. Respect typing in fields.
- In `src/roomCatalog.ts`, preserve exact matches and intentional prefixes. Offer a missing-leading-zero exact suggestion before unrelated prefix results. Preserve suffixes and library collection queries. Test all existing numbered addresses plus the 123 shortened cases. Include TYD 130 and JMZ 120.
- Keep the library challenge on foot. Block both scooter controls with an explanation and preserve the timer. Allow running. Changing destination should cancel the old challenge per the current guide. Verify only one destination remains.
- Restore shared photos with their clock paused. Check links with time advance on and off. Replace the fixed 17.35 sunset hour with the evening crossing of the −0.833° solar elevation in `src/solar.ts`. Test June, October and December.

Give these small changes their own tests. Keep them independent of the expansion work.

## 2  Investigate and correct Symons and Tydings

Run the registration audit. At the reviewed revision it compares 418 center points on 56 floors across 13 buildings to 2023 county polygons. It flags 44 centers outside, 26 by more than 2 m. Of those 26, 16 are in Symons and 8 in Tydings. The 2 m cutoff sorts the work by severity. It is not an accuracy specification. The earlier 29 flags refer to rectangular bounds on older 3D shells, a different test.

[Inspect the Symons experiment](symons-study.svg). Rotating the plan a quarter turn and matching the centers of the bounding boxes eliminates all 19 flags there. It also moves the interior entrance 47.2 m from the exterior sill. Reject that fit as a finished solution. It is a clue that the local plan orientation and chosen entry may be coupled incorrectly.

- Verify the identity of county shape 29052 and shell 458069. Compare [UMD Facilities 076](https://facilities.umd.edu/info-resources/building-inventory/bldg-076), approved prior records, the public map, and recent photographs. Floor plans require login. Only use material already authorized for this work.
- Pin the main threshold, one exterior corner and one distinct return or stair core. Check which way the courtyard opens. Keep another corner and a view through a window out of the fit. Revisit which threshold a drawing actually represents.
- Compare the building frame, floor transforms and per-door anchors. If an entrance moves in local space, fix its relation to the floor and adjacent corridor instead of moving the campus doorway to suit the plan. Do not scale each room until the count reaches zero.
- Prove the approach, door, turn into the corridor, route to 0200, window orientation, lift and return. Check the other three floors before applying shared edits. Review Tydings next for a systematic offset, especially the returns on both sides of the entrance.

For Tydings match county shape 29047 and shell 458067 to building 042. Check the courtyard, both returns and sightlines in 0130 and 1132. Check the vertical cores on all six floors, including the narrower upper stories, and preserve older auditorium links. Apply independently supported changes to each hall, then repeat the walks and record uncertainty before expansion.

## 3  Use Edward St. John to separate buildings from doors

Read `src/district.ts`, `src/portals.ts`, `src/exteriorDoors.ts`, `src/entryGrade.ts`, `src/roomCatalog.ts`, `src/wayfinding.ts`, `src/bearings.ts` and `src/interiorProgram.ts`. Current lookups by building-floor can retain only one door. Make building, floor and doorway IDs distinct. One building owns a frame, a floor owns a layout, and each opening has its own transform. Keep the existing single-door behavior behind an adapter. Avoid introducing a second set of coordinates just for the minimap.

[Official floor maps](https://provost.umd.edu/resources/esjmaps) document Mall and Campus Drive access to both G and 1, and separate access to Loft 2101. [The entrance guide](https://provost.umd.edu/resources/esjaccess) provides ramp landmarks. Verify their current positions before modeling.

Identify accessible entrances on the optional map. Test ramps and elevators with stairs excluded, then walk the stair routes separately. Keep the ordinary floor controls. The acceptance walk enters a supported Mall-side door and leaves through the Campus Drive side of the same floor. Do the reverse. Test both levels as their geometry becomes supported. The two doors must preserve the same room and window positions. The exit must land at the actual door used with correct direction, collision, grade, lighting, audio, pin and minimap. Never create a shortcut to the Loft from the second floor. Verify transitions from an old shared view.

## 4  Cross one district boundary

Keep the coordinate frame fixed. Replace hard-coded bounds in `src/extension.ts`, `src/world.ts`, `src/bearings.ts` and `scripts/outer-ground.py` with data for separate terrain, playable, minimap and distant extents. Preserve the measured Mall core and test both sides of a seam. Handle existing far structures in `scripts/distant.mjs` and `src/horizon.ts`. Retire the old collision footprint when a detailed building takes over.

`src/tiles.ts` partitions some already-built meshes and keeps CPU copies. Move district loading before mesh construction. Start with a single neighboring cell and a cheap persistent silhouette. Keep paving density at nine texels per meter near the player. Use overlapping texture borders with matching mip edges. The current RGBA8 paving mask costs about 118 MiB with mipmaps by calculation. Doubling both dimensions would approach 471 MiB for that one texture. Measure actual memory and frame pacing.

Test walking, a scooter crossing, a sudden U-turn, teleport, a cold-cache return and extended backtracking. Warm likely turns and doors from heading, speed and approach. Keep enough loaded behind the player for a reversal. Verify no unloaded ground, duplicate facade, wall across the doorway, sky pop, dropped shadow, repeating upload or retained-resource growth. Implement a closed-elevator outdoor-pass skip separately and compare identical frames before and after. Keep exterior views intact wherever visible.

## 5  Complete one continuous public walk at Stamp

Walk from the Mall through ESJ G to the Stamp food court and Gallery 1220, exit outdoors and return through ESJ 1. Reverse the walk with the map hidden and repeat it in the offline edition. Build in layers. Survey approaches and changes of grade, then place all visible massing and major roof shapes. Verify the entrance elevations and visible sides. Add the verified public walk from an entrance through the food court to the gallery and back outdoors. Keep other spaces explicitly pending until supported. Capture reverse angles and return paths before expanding the next district.

| Evidence | Useful test |
|---|---|
| [UMD visitor maps](https://stamp.umd.edu/visit/building_map) | Verify basement, ground, first, second and third levels. The third-floor approach is behind the Information Desk. Check each actual map image and its orientation. |
| [Accessibility](https://stamp.umd.edu/visit/accessibility_resources) | Distinguish sidewalk-level entries and ramps. Validate door equipment and elevator connections. |
| [Stamp gallery location](https://stamp.umd.edu/visit/explore_our_spaces/stamp_gallery) and [visitor directions](https://stamp.umd.edu/visit/stamp_gallery/contact_us) | Gallery 1220 is upstairs from the food court. Test the public route and level relationship. This does not establish exact vertical alignment. |
| [Room dimensions, capacities and photos](https://stamp.umd.edu/host_event/rooms_capacities_rates) | Colony Ballroom 2203 lists 98 × 72 ft and 6,480 ft². Their product is 7,056 ft². Keep the discrepancy open. Grand Ballroom 1206 is a different room. Calvert 2100 lists 27 × 18 ft and 486 ft². Use these as checks on the extraction. |
| [Floura Teeter](https://www.flourateeter.com/portfolio/stamp-student-union-north-entrance/) and [DPR](https://www.dpr.com/projects/university-of-maryland-stamp-student-union-north-entrance-renovation) | Inspect the rebuilt north plaza, seating, circulation, vestibule and lobby. Compare the completed project with present-day photos. Do not apply the north elevation to the Mall-facing facade. |

These are research leads with specific facts to recheck. The maps and galleries still need camera matching. Collect actual corner views, curb and ramp transitions, planting beds, lettering, glazing, stair rails and interior turns. Keep unresolved details visible in the authoring notes.

## Beyond Stamp

Prioritize continuous public routes toward Hornbake Plaza, the engineering corridor and Iribe. Then choose another complete link toward the north campus residences, stadium and Eppley or toward south campus and College Park. Choose by evidence, overlap with completed walks and visibility from the current edge. Each expansion should also retire a serious previously known mismatch. Add rich occupancy and activities later. Preserve data for path widths, entrances, seat locations and surfaces as part of the reconstruction.
