"""Compare the inventory against the downloaded 2020 county multipatch database."""

import argparse
import json
from pathlib import Path

from osgeo import ogr


ROOT = Path(__file__).resolve().parents[1]


def read(relative):
    return json.loads((ROOT / relative).read_text())


def bounds(xyz):
    x, y, z = xyz[0::3], xyz[1::3], xyz[2::3]
    return min(x), max(x), min(z), max(z), min(y), max(y)


def check(layer):
    survey = read("reconstruction/evidence-inventory.json")
    local = {s["id"]: s for s in read("study/data/shells.json")}
    east, north, up = read("study/data/grade.json")["origin"]
    foot = 1200 / 3937  # Same nominal ftUS scale as the study, Z datum unresolved.
    seen = set()
    worst = 0
    for site in survey["entries"]:
        geometry = site["geometry"]
        models = geometry["models"] + geometry["archiveOnly"]
        if not models:
            raise ValueError(f"{site['code']} lacks a county archive model")
        for model in models:
            key = model["id"]
            feature = layer.GetFeature(key)
            if not feature or not feature.GetGeometryRef():
                raise ValueError(f"Missing county feature {key}")
            source = feature.GetField("MODEL_SOURCE")
            lod = feature.GetField("LEVEL_OF_DETAIL")
            if source != model["source"] or lod != model["lod"]:
                raise ValueError(f"{key} has different tags {source!r}, {lod!r}")
            x0, x1, n0, n1, y0, y1 = feature.GetGeometryRef().GetEnvelope3D()
            actual = [
                x0 * foot - east, x1 * foot - east,
                north - n1 * foot, north - n0 * foot,
                y0 * foot - up, y1 * foot - up,
            ]
            expected = model.get("worldBoundsXZy")
            if expected is None:
                expected = bounds(local[key]["xyz"])
            errors = [abs(round(x, 3) - y) for x, y in zip(actual, expected, strict=True)]
            if max(errors) > 0.001001:
                raise ValueError(f"{key} envelope changed beyond 1 mm rounding: {actual}")
            seen.add(key)
            worst = max(worst, max(errors))
            print(f"{site['code']} {key}  LOD {lod}  {source}  {max(errors):.3f} m")
    print(f"{len(seen)} unique archive objects, max rounded envelope delta {worst:.3f} m")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("gdb", help="Path to extracted 3D_Building_Data.gdb")
    args = parser.parse_args()
    ogr.UseExceptions()
    db = ogr.Open(args.gdb, 0)
    layer = db.GetLayerByName("Building_3D_Mp")
    if not layer or layer.GetSpatialRef().GetAuthorityCode(None) != "2248":
        raise ValueError("Expected the 2020 Building_3D_Mp layer in EPSG:2248")
    check(layer)
