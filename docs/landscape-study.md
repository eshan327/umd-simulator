# Planting and woodland edges around McKeldin Mall

## What changed

I compared four walking views along the oak rows and closer views at the Tydings courtyard and the Key and Woods approaches against UMD photography. The original views had clean paving edges, bare ground against the buildings, and tree flares that sometimes disappeared into a bank on one side. The new version uses the slope of the rendered ground for each trunk and its shadow. The trunk base darkens around crevices and gets a little moss on the shaded side. A mix of green, yellow and bronze leaf litter gathers on roots and in small drifts against the walk. The field stays open for pedestrians.

There are 260 individually placed grove trees including 26 new courtyard and perimeter specimens. A shorter layer of sedges and flowering plants now runs through the smaller islands. Each plant has contact shading on the terrain. Color, dieback and visible litter vary with the seasons. The short plantings are passable. Tree trunks have collision circles, and new specimens use the paving and building masks to stay off walks and stairs.

## Evidence and limitations

- [Maryland Today’s Golden Opportunities](https://today.umd.edu/golden-opportunities) informed the group of three upright golden crowns in the west court of Edward St. John and leaves along the walks. [A Color-Fall View](https://today.umd.edu/color-fall-view) and [Picture-Perfect Campus Colors](https://today.umd.edu/picture-perfect-campus-colors) show the low sun through colored oaks. The long rows remain higher and less dense at eye level than the smaller courts.
- The [Maryland Natives Shade Garden](https://arboretum.umd.edu/maryland-natives-shade-garden) and its [plant list](https://arboretum.umd.edu/sites/default/files/documents/Maryland%20Natives%20Shade%20Garden%20Plant%20List.pdf) informed the strips of blue-eyed grass, sedge and aster-like flowers near Woods and Key. The [Edward St. John pollinator garden](https://arboretum.umd.edu/pollinator-garden-edward-st-john-learning-and-teaching-center) informed brighter flower clusters at the western approach.
- UMD's [native gardens](https://arboretum.umd.edu/sustainability-action/native-gardens) and [champion trees](https://arboretum.umd.edu/our-collections/champion-trees) informed the lower flowering tree shapes near Tydings, H.J. Patterson and Symons. [Maryland iMAP imagery](https://mdgeodata.md.gov/Imagery/rest/services/SixInch/SixInchImagery/ImageServer) provided overhead context. The planting positions, bloom timing and silhouettes are artistic estimates. The visual references stay outside the game assets.

## Checks

A headless Chrome fixture rendered the district at 1056 × 638 with a 52° field of view at 3:15 pm on October 14. It uses the game terrain, architecture, foliage, fountain, daylight and shadows without students, interface or postprocessing. The four comparison cameras stand 1.65 m above ground at local (x, z) coordinates (−101, −56), (92, −58), (−116, 55) and (94, 57). Additional snow views covered the south walk, shade garden and root flares.

One instanced draw handles the low plantings and another the fallen leaves. Both refresh only nearby geometry as the camera moves. The four daylight views submitted 5–10 more draw calls each overall, including the new trees and differences in visible cells. This comparison does not establish frame rate on a particular laptop. The route and pedestrian tests covered 84 bench round trips and 15 entrances.
