# UMD Simulator

Build a continuous, recognizable, near-1:1 University of Maryland campus. Preserve the quality of the Mall. Extend connected geography before NPCs, game modes or student services. Architectural accuracy and stable frame pacing are part of geographic work.

Read `docs/campus.md`, `docs/reconstruction.md`, the affected district and building notes, and relevant tests before edits. For the pilot see `docs/pilot.md`. Follow the current user request and keep a change focused on one outcome.

## Before editing the world

- Identify the exact approach, facade, floor and route under review. Use fall 2026 permanent conditions by default. Track temporary construction and later changes separately. Distinguish survey dates from publication dates.
- Inspect every relevant and accessible source family in the research guide. Open the map, drawing, photo or frame itself. A link or search result alone does not count as a visual inspection. Follow credible leads and try the building number, aliases, former names, abbreviations, room suffix and design team. Seek conflicting evidence and a reverse view.
- Add to a building or route evidence note. For each consequential decision give the source, locator, effective date, what it actually establishes, conflicts, confidence and how to check it. Record failed attempts and specific evidence gaps. Reuse prior checked sources where still valid.
- Check at least two independent sources for high-impact claims when available. A derivative map and its underlying dataset count once. Keep an independent view, measurement or route out of the fit. State when no holdout exists.
- Use plausible estimates for geometry, furniture, materials and replacements when the references support their role and location. Mark estimates in the evidence notes. Keep invented directions, map labels, promotional graphics and simulator navigation out of the physical world. Put those cues in the hideable interface. Confirm architectural lettering against photographs and room numbers against the inventory.
- Never invent dimensions or connectivity to complete a checklist. Mark inferred values and distinguish unknowns. Keep unsupported zones as exterior massing or closed, unnamed space. Work on supported parts while evidence is missing.
- Keep restricted plans, raw inventories, identifiable faces and unlicensed imagery out of the project, release and generated reports. Check permissions for derived data as well. Preserve attribution. No live dependency on reference websites.

## Engineering

- Preserve meters, datum, map origin, stable IDs and older saved views. Validate against a shared building frame, with a distinct ID and local anchor for each door. Share transform logic across geometry, collision, maps, navigation, sound and rendering.
- Keep measured facts and local corrections separate from generators and renderers. Add regression coverage before changing behavior. Prefer small adapters to broad rewrites. Make resource ownership and disposal explicit.
- Keep 30 FPS with good frame pacing on the target M4 Air as the working floor, 60 as headroom. First remove wasted work. Preserve silhouette, close-up materials, sightlines, weather, spatial audio, reflections, shadows and walking continuity. Compare equivalent views at matched resolution and quality. Never infer real hardware speed from software rendering.

## Before reporting completion

- Run relevant checks from `docs/reconstruction.md`. Compare matched before/after views, check unseen references and travel the route in both directions with the HUD hidden. Test an entrance from the other side, plus the return view.
- Report changes, sources actually examined, unsupported features, measured deviations, verified performance conditions, failures and next smallest useful task. Separate model consistency from real-world validation. Never mark a skipped test as passed or change a baseline merely to pass.
