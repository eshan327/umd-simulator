# Ground-level details around the Mall

I compared the university photographs below with the simulated approaches. The photos establish which objects belong in each view. Positions, counts, post heights, finishes and bicycle colors are estimates. The [survey](../study/SOURCES.md) supplies the paths and terrain. Reference photos stay outside the simulator.

## Building approaches

- **Miller Administration.** The [Division of Administration photograph](https://admin.umd.edu/sites/default/files/styles/optimized/public/2021-10/MillerAdminBuilding_01222021_JC_9790.jpg?itok=8c9W91Pg) shows the flanking masts, flags and low round bollards much more clearly than the [distant Mall view](https://www.facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/077.jpg?itok=hiKlMQJP). The model has eight grooved bollards with a gap aligned to the crossing, two tapered masts, rope cleats and original cloth meshes. The [flag artwork](../src/courtFlags.ts) uses the [Maryland Secretary of State’s flag description](https://sos.maryland.gov/pages/maryland-flag-protocol-description-and-care.aspx). Both flags fly at full staff. The simulation does not track ceremonial dates.
- **Tydings.** The [Facilities photo](https://www.facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/042.jpg?itok=ns0rDIV2) and [Economics courtyard view](https://econweb.umd.edu/~coughlin/Tydings.jpg) show bicycle parking beside the central approach. Each of the two new bays has four hoops and a brick inset within a concrete border. UMD’s [32.33.13 bicycle rack standard](https://facilities.umd.edu/sites/default/files/DCFS/DCFS2023/32_33_13_2023_0.pdf#page=1) informed the 1.90-inch pipe diameter, four-foot spacing and 45° orientation. Parked bicycles use the existing procedural model. The [bike parking module](../src/bikeParking.ts) samples both tire contacts and uses several short collision boxes along each diagonal rack.
- **Woods and Marie Mount.** The [Woods photograph](https://www.facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/047.jpg?itok=7wvFWcTQ) shows low capped brick walls alongside the landing. [Marie Mount](https://www.facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/046.jpg?itok=Uzxgpss7) has dark metal pickets above the brick. The model follows that distinction and shortens the walls where a path passes the building.

## Walkways and seating areas

The eight isolated bins sat in the lawn. [Paired collection stations](../src/siteFurniture.ts) now stand on small concrete pads at the edges of the north and south walks. UMD’s [32.33.23 exterior receptacle standard](https://facilities.umd.edu/sites/default/files/DCFS/DCFS2023/32_33_23_2023_0_0.pdf#page=1) describes combined steel trash and recycling containers, removable liners and a narrower opening for bottles and cans. The blue coating and individual locations are illustrative. The benches and seat positions are unchanged.

## Checks

`node --test --test-concurrency=1 tests/route.mjs` checked all 17 entrance approaches and 84 outdoor seat round trips. An additional local check sampled 27 short paths at intervals of up to 10 cm with a 26 cm player radius. These included the gaps between Miller bollards, the walks beside the collection stations and the central and side approaches at the three south-side halls. All were clear. The concrete and brick pads follow the terrain and use a shallow raised edge. Walking height remains the underlying ground surface.

I also checked seven close-up views of the new geometry in a separate software render. The fixture preview uses the campus height mesh and a neutral ground color. It omits the vegetation and buildings. No flag art or furniture model requires an external download.
