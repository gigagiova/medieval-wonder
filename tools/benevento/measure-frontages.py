"""Compare atlas roof proximity, using Shapely 2. Supply one or more map/plan.json files."""
import json
import sys
from pathlib import Path
import numpy as np
from shapely import LineString, Polygon, STRtree


def footprints(features):
    for f in features:
        kind = f.get("kind")
        if f["type"] == "court":
            # The earlier atlas used a third detail polygon for a reclaimed room.
            if kind == "home" or (not kind and len(f["detail"]) == 3):
                yield Polygon(f["detail"][-1])
        elif f["type"] == "house" or (
            f["type"] == "room" and kind in {"wool", "tack", "stores", "household"}
        ):
            yield Polygon(f["pts"]).buffer(0)


def probes(line):
    for i in range(int(line.length)):
        a, b = line.interpolate(i), line.interpolate(i + 1)
        for scale in (-10, 10):
            yield LineString([(a.x, a.y), (a.x - (b.y - a.y) * scale, a.y + (b.x - a.x) * scale)])


for path in sys.argv[1:]:
    features = json.loads(Path(path).read_text())["features"]
    roofs = STRtree(list(footprints(features)))
    print(path)
    for prefix in ("platea", "branch"):
        lines = (LineString(f["pts"]) for f in features
                 if f["id"].startswith(prefix) and f["type"] in {"road", "lane", "track"})
        sides = [p for line in lines for p in probes(line)]
        hits = np.unique(roofs.query(sides, predicate="intersects")[0])
        print(f"{prefix}   {len(hits)} / {len(sides)} samples near roofs   {len(hits)/len(sides):.1%}")
