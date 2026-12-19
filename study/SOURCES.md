# Data, credit and provenance

Research snapshot for 18 December 2026. The viewer is an independent technical study. No endorsement is implied. Keep this file and the viewer credits when sharing.

## Inputs in the study

**Prince George’s County Planning Department** · [Open data and disclaimers](https://gisdata.pgplanning.org/opendata/) · [Data index](https://gisdata.pgplanning.org/opendata/search.asp) · [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include selecting a local extent, coordinate conversion, clipping, geometry repair, splitting, triangle extraction, simplification of displayed attributes and illustrative coloring. No warranty of accuracy, completeness or fitness. Keep author, link to material and license, and a notice of changes in downstream credits. The 2020 archive includes a PDF guide explaining the county's LOD labels.

- [Building_2020_3D_Py.zip](https://gisdata.pgplanning.org/data/FGDB/Building_2020_3D_Py.zip) includes the Building_3D_Mp layer. We retain only the shape and a few non-personal tags.
- [Building_2023_Py.zip](https://gisdata.pgplanning.org/data/FGDB/Building_2023_Py.zip) covers plan shapes, roof and heights. The [online layer description](https://gis.princegeorgescountymd.gov/arcgis/rest/services/Cultural/Cultural/MapServer/12) also describes the height field in feet. The kit uses the 2023 archive.
- [Sidewalk_2023_Ln.zip](https://gisdata.pgplanning.org/data/FGDB/Sidewalk_2023_Ln.zip) and [Transportation_2023_Py.zip](https://gisdata.pgplanning.org/data/FGDB/Transportation_2023_Py.zip) include codes 1201 for roads, 1202 for parking, 1206 for street sidewalks, 1208 for other sidewalks and 1211 for crosswalks. A line is not a verified accessible route.
- [Tree_Canopy_2023_Py.zip](https://gisdata.pgplanning.org/data/FGDB/Tree_Canopy_2023_Py.zip) maps woodlands. [Cultural_Feature_2023_Py.zip](https://gisdata.pgplanning.org/data/FGDB/Cultural_Feature_2023_Py.zip) labels pad 49005 only as a pad. Its identification as the fountain is an inference based on shape and placement.
- Tile selection was by intersection. Full buildings are retained. The other plan layers were clipped. The extraction ran with GDAL 3.10.3, which reported a self-intersecting input ring. The extraction script tests validity, applies MakeValid to invalid plan features, and exports the selected polygon or line components. Inspect surfaces when building collision.

**Terrain** · [USGS Maryland Central 2023 via NOAA, InPort 80067](https://www.fisheries.noaa.gov/inport/item/80067) · CC0 1.0 per metadata · [USGS tile 209NE04](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/OPR/Projects/MD_Central_Processing_D24/MD_Central_Processing_3_D24/TIFF/USGS_OPR_MD_Central_Processing_D24_209NE04.tif). Resampled to 1 m, converted to local centimeters and triangulated. The 7 × 7 native-pixel medians in checks/transects.csv use the original tile, independent of the resampled grid. DEM heights are estimates of bare earth. The earlier 3D county archive lacks an explicit vertical datum in its layer CRS. Its Z alignment is provisional.

## Optional regeneration

The normalized arrays are included. For a rebuild use a separate working copy. Download the six linked county FGDB archives and extract them under raw/ without changing the .gdb folder names. Download the full tile there or use tools/profile.py, which downloads only the needed blocks of the original TIFF using curl byte ranges, validates their lengths, and writes a subset and profile next to the script. If the upstream block layout changes use the full tile. Python needs GDAL bindings with NumPy support for extraction and SciPy for fitting. Different projection data or Qhull versions can cause small changes. Inspect diffs before updating the tests.

```sh
python3 tools/profile.py
python3 tools/extract.py raw tools/Mall_2023_NAVD88_ftUS.tif
python3 tools/reduce.py
npm test
npm run build
```

The regular grid is a single continuous surface. The adaptive simplifier starts with points every 20 m, adds the largest residual per offending triangle and verifies all input samples. An independent Node test rechecks the exported topology using integer barycentric coordinates. Accuracy limits apply at grid points only. The displayed normal at each retained vertex is sampled from the regular grid.

## Reference only

- [UMD CampusPlantInventory](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/CampusPlantInventory/FeatureServer/0) and [UMD public building layer](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/CampusMapDefault_NoInsite/FeatureServer/0). Consult [Campus GIS](https://facilities.umd.edu/services/gis-services) before redistributing these inputs. The [Mall query](https://services9.arcgis.com/1rOwFRpAwrxe0rBl/arcgis/rest/services/CampusPlantInventory/FeatureServer/0/query?geometry=-76.94475%2C38.98535%2C-76.93985%2C38.98662&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&f=geojson&where=1%3D1&outFields=genus%2Cspecies%2Cheight%2Ccradavg%2Ccradavg_m%2Cremoved) uses a smaller box than the study. Filter Quercus phellos, removed No, height and cradavg_m above zero. Median cradavg_m was 10.48512 m across 112 records. UMD plant and building features are excluded from the viewer and data package.
- [Maryland six-inch imagery](https://mdgeodata.md.gov/Imagery/rest/services/SixInch/SixInchImagery/ImageServer) was a visual check. Verify rights before extracting textures or derived content. [USDA NAIP Maryland 2021](https://www.fisheries.noaa.gov/inport/item/68088) has explicit reuse information and requests credit to the USDA-FSA Aerial Photography Field Office. It is older and will contain baked shadows. No imagery is bundled.
- No OpenStreetMap data is used. If adding it, track [ODbL terms](https://www.openstreetmap.org/copyright) separately. Use campus images for study and obtain specific rights for redistributed content. Do not ship scraped commercial mapping tiles, other simulators’ assets, identifiable faces or private audio.
- [UMD Simulator](https://umdsimulator.pages.dev/) and [Terp Days](https://esemati05.github.io/terp-days/) informed observations through play. [Stanford Simulator retrospective](https://matthewyu.dev/work/stanford-simulator) is background on how the creator organized the work. This package has original code and independently processed data.
- Material, tree, audio and prop candidate links are on page 9 of BLUEPRINT.md. They are not bundled. asset-audit.txt contains measured model metadata. The lamp total adds GLTF, binary and three distinct JPEGs. Run tools/inspect_gltf.py with glTF or GLB file paths for geometry counts. Recheck terms and record author, source URL, acquisition date, license, edits and file hash for every shipped asset.

## Software

The bundled Three.js 0.187.0 license appears in THREE-LICENSE.txt and as an HTML comment. esbuild is only used at build time. The offline viewer makes no external asset calls. The two external credit links and the terrain citation are opened only if selected.
