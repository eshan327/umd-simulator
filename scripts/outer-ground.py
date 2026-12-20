"""Optional district data refresh from four local snapshots, independent of npm.

Run with Python 3, GDAL with NumPy support and the four positional files
described below. Compare outputs in an empty scratch directory before copying
into src. The game and its builds never run this tool or contact map services.

The two USGS tiles (2023 Maryland Central lidar, CC0, NOAA InPort 80067)
share a west-east seam just behind the Library. Supply the GeoTIFF files
USGS_OPR_MD_Central_Processing_D24_209NE03.tif and then ...209NE04.tif from
https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/OPR/Projects/MD_Central_Processing_D24/MD_Central_Processing_3_D24/TIFF/

The final two files are ESRI JSON polygon responses from Prince George's
County Planning Department. See public/credits.txt for attribution and the
CC BY 4.0 license. Use the query endpoints of these layers in order.
https://gis.princegeorgescountymd.gov/arcgis/rest/services/Transportation/Transportation/MapServer/5
https://gis.princegeorgescountymd.gov/arcgis/rest/services/Environment/Tree_Canopy/MapServer/3
Both use where=1%3D1&geometry=404660,146250,405340,146670&geometryType=esriGeometryEnvelope&inSR=6487&outSR=6487&spatialRel=esriSpatialRelIntersects&returnGeometry=true&f=json
For transportation append &outFields=FEATURE_CODE,SURFACE&geometryPrecision=3
For canopy append &maxAllowableOffset=0.15&geometryPrecision=2
"""

import argparse
import json
from pathlib import Path

import numpy as np
from osgeo import gdal, ogr

gdal.UseExceptions()
ROOT = Path(__file__).resolve().parents[1]
EXTENT = json.loads((ROOT / "src/extents.json").read_text())["terrain"]
STUDY = json.loads((ROOT / "study/data/grade.json").read_text())
E0, N0, DATUM = STUDY["origin"]
WEST, EAST = E0 + EXTENT["west"], E0 + EXTENT["east"]
SOUTH, NORTH = N0 - EXTENT["south"], N0 - EXTENT["north"]
W, S, E, N = STUDY["bounds"]
COLS = slice(W + E0 - WEST, E + E0 - WEST + 1)
ROWS = slice(NORTH - N0 - N, NORTH - N0 - S + 1)


def terrain(west_tile, east_tile):
    # Read only relevant 1 ft source blocks. Preserve US survey feet until
    # after reprojection. All four arrays exclude the original study.
    west = gdal.Translate("", west_tile, format="MEM", srcWin=[5632, 0, 368, 2048])
    east = gdal.Translate("", east_tile, format="MEM", srcWin=[0, 0, 2560, 2048])
    reference = np.array(STUDY["rowsNorthToSouthCm"])
    # PROJ datum grids differ between machines. Fit a shared horizontal
    # translation against the study. Never adjust the height datum itself.
    dz, dx = np.gradient(reference)
    slope = np.stack([dz.ravel(), dx.ravel()], axis=1)
    x, z = 0.0, 0.0
    for _ in range(4):
        grid = gdal.Warp(
            "", [west, east], format="MEM", srcSRS="EPSG:2893", dstSRS="EPSG:6487",
            outputBounds=(WEST - .5 + x, SOUTH - .5 - z, EAST + .5 + x, NORTH + .5 - z),
            width=EAST - WEST + 1, height=NORTH - SOUTH + 1, resampleAlg="bilinear", dstNodata=-9999,
        )
        levels = grid.ReadAsArray().astype(float) * 1200 / 3937
        if not (10 < levels.min() <= levels.max() < 95):
            raise ValueError("Invalid height or missing tile data")
        cm = (levels - DATUM) * 100
        residual = cm[ROWS, COLS] - reference
        shift_z, shift_x = np.linalg.lstsq(slope, residual.ravel(), rcond=None)[0]
        z -= shift_z
        x -= shift_x
    rounded = np.rint(cm).astype(int)
    mismatch = abs(rounded[ROWS, COLS] - reference)
    if mismatch.max() > 2 or abs(x) > 2 or abs(z) > 2:
        raise ValueError("Tile registration differs from Mall study")
    print(f"Registration shift in metres ({x:.4f}, {z:.4f}), max error {mismatch.max()} cm")
    bands = [rounded[:ROWS.start], rounded[ROWS, :COLS.start],
             rounded[ROWS, COLS.stop:], rounded[ROWS.stop:]]
    return [np.diff(band, axis=1, prepend=0).tolist() for band in bands]


def polygons(geometry):
    if geometry.IsEmpty():
        return
    if geometry.GetGeometryName() == "POLYGON":
        yield geometry
    else:
        for part in geometry:
            yield from polygons(part)


def clipped(filename, roads):
    meta = json.loads(Path(filename).read_text())
    if meta.get("exceededTransferLimit") or meta["spatialReference"]["latestWkid"] != 6487:
        raise ValueError("Incomplete or incorrectly projected county data")
    source = gdal.OpenEx(filename)
    # Include 5 cm of overlap so the old polygon clip is not visible through
    # the antialiased edges of the runtime material masks.
    w, e = E0 + W + .05, E0 + E - .05
    s, n = N0 + S + .05, N0 + N - .05
    collar = ogr.CreateGeometryFromWkt(
        f"POLYGON (({WEST} {SOUTH},{EAST} {SOUTH},{EAST} {NORTH},"
        f"{WEST} {NORTH},{WEST} {SOUTH}),({w} {s},{w} {n},{e} {n},{e} {s},{w} {s}))"
    )
    features = []
    for item in source.GetLayer(0):
        g = item.GetGeometryRef().Clone()
        if not g.IsValid():
            g = g.MakeValid()
        exterior = g.Intersection(collar).SimplifyPreserveTopology(.025 if roads else .18)
        for polygon in polygons(exterior):
            if polygon.Area() < .085:
                continue
            rings = [
                [[round(x - E0, 2), round(n - N0, 2)] for x, n, *_ in ring.GetPoints()]
                for ring in polygon
            ]
            result = {"xy": rings}
            if roads:
                result.update(code=item.GetField("FEATURE_CODE"),
                              surface=item.GetField("SURFACE") or "Concrete")
            features.append(result)
    if not features:
        raise ValueError("No polygons in expanded district")
    return features


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Recreate the outer Mall survey files")
    for key in ["west_tif", "east_tif", "transportation_json", "canopy_json"]:
        parser.add_argument(key)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    snapshots = {
        "outerGrade": terrain(args.west_tif, args.east_tif),
        "outerPaving": clipped(args.transportation_json, True),
        "outerCanopy": clipped(args.canopy_json, False),
    }
    args.output.mkdir(exist_ok=True, parents=True)
    for name, data in snapshots.items():
        with (args.output / (name + ".json")).open("x", encoding="utf-8") as handle:
            json.dump(data, handle, separators=(",", ":"))
