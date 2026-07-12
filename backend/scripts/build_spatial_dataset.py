"""
Build OSM-aligned UrbanOS spatial sidecar datasets (G2-B).

Reads backend/app/data/spatial_source_manifest.json, fetches attributable
OpenStreetMap geometry (Nominatim/Overpass), writes:

  - road_geometry.csv
  - district_geometries.csv
  - project_locations.csv
  - facility_locations.csv

Does not change analytical CSV fields except approved road display names in roads.csv
when --update-road-names is passed (default on).

Usage (from repo root or backend/):
  python backend/scripts/build_spatial_dataset.py
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import re
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "backend" / "app" / "data"
MANIFEST_PATH = DATA / "spatial_source_manifest.json"
CACHE = DATA / "spatial_cache"
UA = (
    "UrbanOS-G2B-SpatialBuild/1.0 "
    "(read-only OSM geometry construction for Riyadh prototype; local-dev)"
)
NOMINATIM = "https://nominatim.openstreetmap.org"
OVERPASS = "https://overpass-api.de/api/interpreter"
NORTH_BBOX = "24.74,46.58,24.86,46.72"  # south,west,north,east
MIN_ROAD_LENGTH_M = 350.0
MIN_ROAD_POINTS = 6
SIMPLIFY_TOLERANCE_DEG = 0.00004  # ~4–5 m
DISTRICT_BUFFER_M = 450.0
_last_req = 0.0


def log(msg: str) -> None:
    print(msg, flush=True)


def throttle(min_interval: float = 1.2) -> None:
    global _last_req
    elapsed = time.time() - _last_req
    if elapsed < min_interval:
        time.sleep(min_interval - elapsed)
    _last_req = time.time()


def cache_path(key: str) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha1(key.encode("utf-8")).hexdigest()
    return CACHE / f"{digest}.json"


def cache_get(key: str):
    path = cache_path(key)
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return None


def cache_set(key: str, payload):
    path = cache_path(key)
    path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    return payload


def http_get(url: str) -> str:
    throttle(1.15)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as resp:
        return resp.read().decode("utf-8")


def http_post(url: str, body: str) -> str:
    throttle(3.0)
    req = urllib.request.Request(
        url,
        data=body.encode("utf-8"),
        headers={"User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    attempts = 0
    while True:
        attempts += 1
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                return resp.read().decode("utf-8")
        except urllib.error.HTTPError as exc:
            if exc.code in {429, 504, 502} and attempts < 6:
                wait = min(60.0, 4.0 * attempts * attempts)
                log(f"  Overpass HTTP {exc.code}; backing off {wait:.0f}s")
                time.sleep(wait)
                continue
            raise


def overpass(query: str, cache_key: str) -> dict:
    cached = cache_get(cache_key)
    if cached is not None:
        return cached
    raw = http_post(OVERPASS, "data=" + urllib.request.quote(query))
    return cache_set(cache_key, json.loads(raw))


def nominatim_lookup_relation(relation_id: int) -> dict:
    key = f"nom_lookup_R{relation_id}"
    cached = cache_get(key)
    if cached is not None:
        return cached
    params = urllib.parse.urlencode(
        {
            "osm_ids": f"R{relation_id}",
            "format": "json",
            "polygon_geojson": 1,
            "extratags": 1,
        }
    )
    raw = http_get(f"{NOMINATIM}/lookup?{params}")
    data = json.loads(raw)
    return cache_set(key, data)


# ---------- geometry helpers (pure Python) ----------

def haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Points as (lng, lat)."""
    lng1, lat1 = a
    lng2, lat2 = b
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    x = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, x)))


def line_length_m(coords: list[list[float]]) -> float:
    if len(coords) < 2:
        return 0.0
    return sum(haversine_m(tuple(coords[i]), tuple(coords[i + 1])) for i in range(len(coords) - 1))


def point_in_ring(lng: float, lat: float, ring: list[list[float]]) -> bool:
    # Ray casting; ring is [[lng,lat], ...]
    inside = False
    n = len(ring)
    if n < 4:
        return False
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > lat) != (yj > lat)) and (
            lng < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-15) + xi
        ):
            inside = not inside
        j = i
    return inside


def polygons_from_geojson(geom: dict) -> list[list[list[list[float]]]]:
    """Return list of polygons; each polygon is list of rings; each ring list of [lng,lat]."""
    if not geom:
        return []
    gtype = geom.get("type")
    coords = geom.get("coordinates")
    if gtype == "Polygon":
        return [coords]
    if gtype == "MultiPolygon":
        return coords
    return []


def point_in_polygons(lng: float, lat: float, polygons: list) -> bool:
    for poly in polygons:
        if not poly:
            continue
        outer = poly[0]
        if not point_in_ring(lng, lat, outer):
            continue
        in_hole = False
        for hole in poly[1:]:
            if point_in_ring(lng, lat, hole):
                in_hole = True
                break
        if not in_hole:
            return True
    return False


def meters_to_deg(lat: float, meters: float) -> tuple[float, float]:
    dlat = meters / 111_320.0
    dlng = meters / (111_320.0 * max(0.2, math.cos(math.radians(lat))))
    return dlng, dlat


def point_near_polygons(lng: float, lat: float, polygons: list, buffer_m: float) -> bool:
    if point_in_polygons(lng, lat, polygons):
        return True
    # coarse: check distance to any outer-ring vertex/edge sample
    for poly in polygons:
        outer = poly[0]
        for i in range(len(outer) - 1):
            a = outer[i]
            b = outer[i + 1]
            # sample midpoint
            mid = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0)
            if haversine_m((lng, lat), mid) <= buffer_m:
                return True
            if haversine_m((lng, lat), (a[0], a[1])) <= buffer_m:
                return True
    return False


def centroid_of_polygons(polygons: list) -> tuple[float, float]:
    pts = []
    for poly in polygons:
        for lng, lat in poly[0][:-1]:
            pts.append((lng, lat))
    if not pts:
        return 46.6753, 24.7136
    lng = sum(p[0] for p in pts) / len(pts)
    lat = sum(p[1] for p in pts) / len(pts)
    return lng, lat


def ensure_closed(ring: list[list[float]]) -> list[list[float]]:
    if not ring:
        return ring
    if ring[0] != ring[-1]:
        return ring + [ring[0]]
    return ring


def douglas_peucker(coords: list[list[float]], tolerance: float) -> list[list[float]]:
    if len(coords) < 3:
        return coords

    def perp_dist(pt, start, end):
        if start == end:
            return math.hypot(pt[0] - start[0], pt[1] - start[1])
        x0, y0 = pt
        x1, y1 = start
        x2, y2 = end
        num = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
        den = math.hypot(y2 - y1, x2 - x1) or 1e-15
        return num / den

    stack = [(0, len(coords) - 1)]
    keep = {0, len(coords) - 1}
    while stack:
        start, end = stack.pop()
        max_d = 0.0
        idx = None
        for i in range(start + 1, end):
            d = perp_dist(coords[i], coords[start], coords[end])
            if d > max_d:
                max_d = d
                idx = i
        if idx is not None and max_d > tolerance:
            keep.add(idx)
            stack.append((start, idx))
            stack.append((idx, end))
    return [coords[i] for i in sorted(keep)]


def merge_lines(lines: list[list[list[float]]], join_tol_m: float = 25.0) -> list[list[list[float]]]:
    """Greedily merge linestrings that share endpoints."""
    remaining = [list(map(list, line)) for line in lines if len(line) >= 2]
    if not remaining:
        return []
    merged: list[list[list[float]]] = []
    while remaining:
        current = remaining.pop(0)
        changed = True
        while changed:
            changed = False
            i = 0
            while i < len(remaining):
                other = remaining[i]
                c0, c1 = tuple(current[0]), tuple(current[-1])
                o0, o1 = tuple(other[0]), tuple(other[-1])
                if haversine_m(c1, o0) <= join_tol_m:
                    current = current + other[1:]
                    remaining.pop(i)
                    changed = True
                    continue
                if haversine_m(c1, o1) <= join_tol_m:
                    current = current + list(reversed(other[:-1]))
                    remaining.pop(i)
                    changed = True
                    continue
                if haversine_m(c0, o1) <= join_tol_m:
                    current = other[:-1] + current
                    remaining.pop(i)
                    changed = True
                    continue
                if haversine_m(c0, o0) <= join_tol_m:
                    current = list(reversed(other[1:])) + current
                    remaining.pop(i)
                    changed = True
                    continue
                i += 1
        merged.append(current)
    # keep longest components first; drop tiny leftovers
    merged.sort(key=line_length_m, reverse=True)
    return [m for m in merged if line_length_m(m) >= 80.0]


def interpolate_along(coords: list[list[float]], fraction: float) -> tuple[float, float, float, float]:
    """Return lng, lat, tangent_dx_m_approx bearing components."""
    total = line_length_m(coords)
    if total <= 0 or len(coords) < 2:
        lng, lat = coords[0]
        return lng, lat, 1.0, 0.0
    target = max(0.0, min(1.0, fraction)) * total
    walked = 0.0
    for i in range(len(coords) - 1):
        a = tuple(coords[i])
        b = tuple(coords[i + 1])
        seg = haversine_m(a, b)
        if walked + seg >= target or i == len(coords) - 2:
            t = 0.0 if seg == 0 else (target - walked) / seg
            t = max(0.0, min(1.0, t))
            lng = a[0] + (b[0] - a[0]) * t
            lat = a[1] + (b[1] - a[1]) * t
            # local east/north deltas in meters
            dx = haversine_m(a, (b[0], a[1])) * (1 if b[0] >= a[0] else -1)
            dy = haversine_m(a, (a[0], b[1])) * (1 if b[1] >= a[1] else -1)
            return lng, lat, dx, dy
        walked += seg
    lng, lat = coords[-1]
    return lng, lat, 1.0, 0.0


def offset_point(lng: float, lat: float, dx: float, dy: float, distance_m: float, side: int) -> tuple[float, float]:
    # perpendicular to (dx, dy)
    length = math.hypot(dx, dy) or 1.0
    ux, uy = -dy / length, dx / length
    east = ux * distance_m * side
    north = uy * distance_m * side
    dlng, dlat = meters_to_deg(lat, 1.0)
    return lng + east * dlng, lat + north * dlat


def clip_line_to_districts(
    coords: list[list[float]], polygons: list, buffer_m: float
) -> list[list[list[float]]]:
    """Return contiguous runs of points near/inside district polygons."""
    if len(coords) < 2:
        return []
    keep = [point_near_polygons(p[0], p[1], polygons, buffer_m) for p in coords]
    # keep segment if either endpoint kept
    runs: list[list[list[float]]] = []
    current: list[list[float]] = []
    for i, pt in enumerate(coords):
        if keep[i]:
            current.append(pt)
        else:
            if len(current) >= 2:
                runs.append(current)
            current = []
    if len(current) >= 2:
        runs.append(current)
    return runs


# ---------- fetch ----------

def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def fetch_district_geometry(district: dict) -> dict:
    rel_id = int(district["osm_id"])
    data = nominatim_lookup_relation(rel_id)
    if not data:
        raise RuntimeError(f"Nominatim returned no data for relation/{rel_id}")
    item = data[0]
    geom = item.get("geojson")
    polygons = polygons_from_geojson(geom)
    if not polygons:
        # point fallback
        lat = float(item["lat"])
        lng = float(item["lon"])
        return {
            "geometry_type": "Point",
            "coordinates": [lng, lat],
            "centroid_lng": lng,
            "centroid_lat": lat,
            "polygons": [],
            "point_only": True,
            "osm_id": rel_id,
        }
    # normalize closed rings
    cleaned = []
    for poly in polygons:
        rings = [ensure_closed([[float(c[0]), float(c[1])] for c in ring]) for ring in poly]
        cleaned.append(rings)
    lng, lat = centroid_of_polygons(cleaned)
    gtype = "Polygon" if len(cleaned) == 1 else "MultiPolygon"
    coordinates = cleaned[0] if gtype == "Polygon" else cleaned
    return {
        "geometry_type": gtype,
        "coordinates": coordinates,
        "centroid_lng": lng,
        "centroid_lat": lat,
        "polygons": cleaned,
        "point_only": False,
        "osm_id": rel_id,
    }


def fetch_ways_by_ids(way_ids: list[int], cache_key: str) -> list[dict]:
    if not way_ids:
        return []
    ids = ",".join(str(i) for i in way_ids)
    query = f"[out:json][timeout:120];way(id:{ids});out geom;"
    data = overpass(query, cache_key)
    return [el for el in data.get("elements", []) if el.get("type") == "way"]


def fetch_ways_by_name(road: dict, cache_key: str) -> list[dict]:
    name_re = road["name_regex"]
    highways = "|".join(road["highway_allowlist"])
    query = f"""[out:json][timeout:120];
(
  way["highway"~"^({highways})$"]["name"~"{name_re}",i]({NORTH_BBOX});
);
out geom;"""
    data = overpass(query, cache_key)
    return [el for el in data.get("elements", []) if el.get("type") == "way"]


def way_coords(el: dict) -> list[list[float]]:
    geom = el.get("geometry") or []
    return [[float(p["lon"]), float(p["lat"])] for p in geom]


def filter_way(el: dict, road: dict) -> bool:
    tags = el.get("tags") or {}
    name = tags.get("name") or ""
    name_en = tags.get("name:en") or ""
    hwy = tags.get("highway") or ""
    if hwy not in road["highway_allowlist"]:
        return False
    blob = f"{name} {name_en}"
    if not re.search(road["name_regex"], blob, flags=re.IGNORECASE):
        return False
    excl = road.get("exclude_name_regex") or ""
    if excl and re.search(excl, blob, flags=re.IGNORECASE):
        return False
    return True


def build_road_geometry(road: dict, district_polys: dict[str, list]) -> dict:
    clip_names = road["clip_districts"]
    polygons = []
    for name in clip_names:
        polygons.extend(district_polys.get(name) or [])
    if not polygons:
        return {"status": "BLOCKED", "reason": "No clip district polygons available"}

    ways = []
    seed_ids = road.get("osm_object_ids") or []
    if seed_ids:
        ways.extend(fetch_ways_by_ids(seed_ids, f"ways_ids_{road['road_id']}"))

    def accept_ways(raw_ways: list[dict]) -> list[dict]:
        by_id = {}
        for w in raw_ways:
            if filter_way(w, road):
                by_id[w["id"]] = w
        return list(by_id.values())

    ways = accept_ways(ways)

    # Name search only when seeds are absent or fail district intersection.
    def clip_collection(raw_ways: list[dict]):
        clipped: list[list[list[float]]] = []
        used: list[int] = []
        for w in raw_ways:
            coords = way_coords(w)
            if len(coords) < 2:
                continue
            runs = clip_line_to_districts(coords, polygons, DISTRICT_BUFFER_M)
            if not runs:
                continue
            used.append(int(w["id"]))
            clipped.extend(runs)
        return clipped, used

    clipped_lines, used_ids = clip_collection(ways)
    if not clipped_lines:
        try:
            named = accept_ways(fetch_ways_by_name(road, f"ways_name_{road['road_id']}"))
        except Exception as exc:
            return {
                "status": "BLOCKED",
                "reason": f"Overpass name fetch failed after empty seed clip: {exc}",
            }
        # merge unique
        by_id = {w["id"]: w for w in ways}
        for w in named:
            by_id[w["id"]] = w
        ways = list(by_id.values())
        clipped_lines, used_ids = clip_collection(ways)

    if not ways:
        return {"status": "BLOCKED", "reason": "No OSM ways matched name/highway filters"}

    if not clipped_lines:
        return {
            "status": "BLOCKED",
            "reason": "Matched ways have no meaningful intersection with approved district window",
            "candidate_way_ids": [int(w["id"]) for w in ways],
        }

    merged = merge_lines(clipped_lines)
    simplified = [douglas_peucker(line, SIMPLIFY_TOLERANCE_DEG) for line in merged]
    simplified = [line for line in simplified if len(line) >= 2 and line_length_m(line) >= 200.0]
    if not simplified:
        return {
            "status": "BLOCKED",
            "reason": "No corridor components remained after length filtering",
            "osm_object_ids": sorted(set(used_ids)),
        }
    total_len = sum(line_length_m(line) for line in simplified)
    total_pts = sum(len(line) for line in simplified)
    if total_len < MIN_ROAD_LENGTH_M or total_pts < MIN_ROAD_POINTS:
        return {
            "status": "BLOCKED",
            "reason": f"Clipped corridor too short/simple ({total_len:.1f} m, {total_pts} pts)",
            "osm_object_ids": sorted(set(used_ids)),
            "length_m": total_len,
        }

    # Prefer single LineString when one dominant component holds most length
    if len(simplified) == 1:
        geometry_type = "LineString"
        coordinates = simplified[0]
    else:
        # if one line is >85% of length, keep it alone
        lengths = [line_length_m(line) for line in simplified]
        if max(lengths) / total_len >= 0.85:
            geometry_type = "LineString"
            coordinates = simplified[lengths.index(max(lengths))]
            total_len = line_length_m(coordinates)
            total_pts = len(coordinates)
        else:
            geometry_type = "MultiLineString"
            coordinates = simplified

    ways_by_id = {int(w["id"]): w for w in ways}
    return {
        "status": "OK",
        "geometry_type": geometry_type,
        "coordinates": coordinates,
        "osm_object_ids": sorted(set(used_ids)),
        "segment_count": 1 if geometry_type == "LineString" else len(coordinates),
        "point_count": total_pts if geometry_type == "LineString" else sum(len(c) for c in coordinates),
        "length_m": total_len,
        "highway_classes": sorted(
            {
                (ways_by_id[i].get("tags") or {}).get("highway")
                for i in used_ids
                if i in ways_by_id
            }
            - {None}
        ),
    }


def primary_linestring(road_geom: dict) -> list[list[float]]:
    if road_geom["geometry_type"] == "LineString":
        return road_geom["coordinates"]
    # longest component
    return max(road_geom["coordinates"], key=line_length_m)


def place_projects(projects: list[dict], road_geoms: dict[str, dict]) -> list[dict]:
    note = (
        "Derived prototype position from associated OSM-aligned road geometry; "
        "not an official project coordinate."
    )
    by_road: dict[str, list[dict]] = defaultdict(list)
    for p in projects:
        by_road[p["road_id"]].append(p)
    for rid in by_road:
        by_road[rid].sort(key=lambda p: p["project_id"])

    used: set[tuple[float, float]] = set()
    rows = []
    for rid, items in by_road.items():
        geom = road_geoms.get(rid)
        if not geom or geom.get("status") != "OK":
            for p in items:
                rows.append(
                    {
                        "project_id": p["project_id"],
                        "road_id": rid,
                        "lat": "",
                        "lng": "",
                        "source_type": "derived_prototype",
                        "accuracy_level": "approximate",
                        "geometry_source_note": (
                            "Placement unavailable: associated road geometry is blocked/unrepaired."
                        ),
                        "_blocked": True,
                    }
                )
            continue
        line = primary_linestring(geom)
        n = len(items)
        for idx, p in enumerate(items):
            # avoid endpoints: map to (i+1)/(n+1)
            frac = (idx + 1) / (n + 1)
            lng, lat, dx, dy = interpolate_along(line, frac)
            # tiny deterministic lateral offset for visual separation
            side = 1 if (hash(p["project_id"]) % 2 == 0) else -1
            lng, lat = offset_point(lng, lat, dx, dy, 8.0, side)
            key = (round(lat, 6), round(lng, 6))
            bump = 0
            while key in used and bump < 20:
                bump += 1
                lng, lat = offset_point(lng, lat, dx, dy, 8.0 + bump * 3.0, side)
                key = (round(lat, 6), round(lng, 6))
            used.add(key)
            rows.append(
                {
                    "project_id": p["project_id"],
                    "road_id": rid,
                    "lat": f"{lat:.6f}",
                    "lng": f"{lng:.6f}",
                    "source_type": "derived_prototype",
                    "accuracy_level": "approximate",
                    "geometry_source_note": note,
                    "_blocked": False,
                    "_lat": lat,
                    "_lng": lng,
                }
            )
    return rows


def place_facilities(facilities: list[dict], road_geoms: dict[str, dict]) -> list[dict]:
    note = (
        "Derived prototype position from associated OSM-aligned road geometry and "
        "model distance_m; not an official facility coordinate."
    )
    by_road: dict[str, list[dict]] = defaultdict(list)
    for f in facilities:
        by_road[f["road_id"]].append(f)
    for rid in by_road:
        by_road[rid].sort(key=lambda f: f["facility_id"])

    used: set[tuple[float, float]] = set()
    rows = []
    for rid, items in by_road.items():
        geom = road_geoms.get(rid)
        if not geom or geom.get("status") != "OK":
            for f in items:
                rows.append(
                    {
                        "facility_id": f["facility_id"],
                        "road_id": rid,
                        "lat": "",
                        "lng": "",
                        "source_type": "derived_prototype",
                        "accuracy_level": "approximate",
                        "geometry_source_note": (
                            "Placement unavailable: associated road geometry is blocked/unrepaired."
                        ),
                        "_blocked": True,
                    }
                )
            continue
        line = primary_linestring(geom)
        n = len(items)
        for idx, f in enumerate(items):
            frac = (idx + 1) / (n + 1)
            lng, lat, dx, dy = interpolate_along(line, frac)
            dist = float(f.get("distance_m") or 40)
            side = 1 if (int(re.sub(r"\D", "", f["facility_id"]) or "0") % 2 == 0) else -1
            lng2, lat2 = offset_point(lng, lat, dx, dy, dist, side)
            key = (round(lat2, 6), round(lng2, 6))
            bump = 0
            while key in used and bump < 25:
                bump += 1
                frac2 = min(0.95, max(0.05, frac + bump * 0.02 * side))
                lng, lat, dx, dy = interpolate_along(line, frac2)
                lng2, lat2 = offset_point(lng, lat, dx, dy, dist + bump, side)
                key = (round(lat2, 6), round(lng2, 6))
            used.add(key)
            rows.append(
                {
                    "facility_id": f["facility_id"],
                    "road_id": rid,
                    "lat": f"{lat2:.6f}",
                    "lng": f"{lng2:.6f}",
                    "source_type": "derived_prototype",
                    "accuracy_level": "approximate",
                    "geometry_source_note": note,
                    "_blocked": False,
                    "_lat": lat2,
                    "_lng": lng2,
                    "_anchor_lng": lng,
                    "_anchor_lat": lat,
                    "_distance_m": dist,
                }
            )
    return rows


def read_csv(name: str) -> list[dict[str, str]]:
    with (DATA / name).open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def atomic_write_csv(path: Path, fieldnames: list[str], rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", newline="", delete=False, dir=str(path.parent)
    ) as tmp:
        writer = csv.DictWriter(tmp, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({k: row.get(k, "") for k in fieldnames})
        tmp_path = Path(tmp.name)
    tmp_path.replace(path)


def update_manifest_ids(manifest: dict, road_results: dict[str, dict]) -> None:
    for road in manifest["roads"]:
        result = road_results.get(road["road_id"])
        if result and result.get("status") == "OK":
            road["osm_object_ids"] = result["osm_object_ids"]
            road["highway_classification"] = ",".join(result.get("highway_classes") or [])
            road["final_geometry_type"] = result["geometry_type"]
            road["segment_count"] = result["segment_count"]
            road["point_count"] = result["point_count"]
            road["length_m"] = round(result["length_m"], 1)
            road["build_status"] = "OK"
        elif result:
            road["build_status"] = "BLOCKED"
            road["block_reason"] = result.get("reason")
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def update_road_names(manifest: dict) -> None:
    rename = {r["road_id"]: r["name_en"] for r in manifest["roads"]}
    rows = read_csv("roads.csv")
    for row in rows:
        rid = row["road_id"]
        if rid in rename:
            row["road_name"] = rename[rid]
    atomic_write_csv(
        DATA / "roads.csv",
        [
            "road_id",
            "road_name",
            "district",
            "length_km",
            "lanes",
            "surface_age_years",
            "last_maintenance",
            "road_type",
        ],
        rows,
    )


def main() -> int:
    log(f"G2-B spatial build starting ({date.today().isoformat()})")
    manifest = load_manifest()

    # Districts
    district_rows = []
    district_polys: dict[str, list] = {}
    for district in manifest["districts"]:
        log(f"District {district['district_name']} rel/{district['osm_id']}")
        built = fetch_district_geometry(district)
        district_polys[district["district_name"]] = built["polygons"]
        note = (
            "OSM administrative boundary (relation), aligned for UrbanOS prototype map. "
            "Not official municipal GIS."
            if not built["point_only"]
            else "OSM reference point only; polygon reconstruction unavailable."
        )
        district_rows.append(
            {
                "district_name": district["district_name"],
                "centroid_lat": f"{built['centroid_lat']:.6f}",
                "centroid_lng": f"{built['centroid_lng']:.6f}",
                "geometry_type": built["geometry_type"],
                "coordinates_json": json.dumps(built["coordinates"], separators=(",", ":")),
                "source_type": "openstreetmap",
                "accuracy_level": "source_aligned" if not built["point_only"] else "approximate",
                "geometry_source_note": note,
            }
        )
        log(f"  -> {built['geometry_type']} point_only={built['point_only']}")

    # Roads
    road_results: dict[str, dict] = {}
    road_rows = []
    for road in manifest["roads"]:
        log(f"Road {road['road_id']} {road['name_en']}")
        result = build_road_geometry(road, district_polys)
        road_results[road["road_id"]] = result
        if result["status"] != "OK":
            log(f"  BLOCKED: {result.get('reason')}")
            continue
        note = (
            "OSM-aligned prototype corridor geometry from OpenStreetMap ways; "
            "clipped to the approved UrbanOS model district window. "
            "Not official municipal GIS or survey-grade data."
        )
        road_rows.append(
            {
                "road_id": road["road_id"],
                "geometry_type": result["geometry_type"],
                "coordinates_json": json.dumps(result["coordinates"], separators=(",", ":")),
                "source_type": "openstreetmap",
                "accuracy_level": "source_aligned",
                "geometry_source_note": note,
            }
        )
        log(
            f"  OK {result['geometry_type']} segs={result['segment_count']} "
            f"pts={result['point_count']} len={result['length_m']:.0f}m "
            f"ways={len(result['osm_object_ids'])}"
        )

    blocked = [rid for rid, r in road_results.items() if r.get("status") != "OK"]
    if blocked:
        log(f"HARD STOP candidates blocked: {blocked}")
        # Still write nothing if ANY required road blocked? Spec says mark BLOCKED and report,
        # update only verified geometry. We need 12 records for integrity OR explicit contract.
        # Contract: write OK roads; for blocked roads keep explicit unrepaired placeholder
        # that fails "source_aligned" claim — use empty unavailable markers for projects.
        # For road_geometry integrity requires 12 rows. Write blocked rows as unavailable?
        # Spec: "do not fabricate". "Update road_geometry.csv only with verified geometry."
        # And tests expect 12 records when all pass, otherwise explicit blocked-road records.
        # I'll write blocked roads with geometry_type LineString of empty? That fails validation.
        # Better: keep old geometry but mark source still prototype_mock? Spec says don't retain
        # old random as repaired. So for blocked: omit from "repaired" and use a Point? No.
        #
        # Practical contract matching tests: all 12 must load. For blocked roads write a
        # LineString with coordinates still needing to be valid Riyadh — BUT that invents geometry.
        #
        # Spec hard stop: mark BLOCKED and report. "exactly 12 road geometry records when all
        # roads pass, otherwise explicit blocked-road records according to the selected contract"
        #
        # Selected contract: do not write final CSVs if any road blocked (fail the build).
        log("Aborting CSV write because one or more roads are BLOCKED.")
        update_manifest_ids(manifest, road_results)
        summary = {
            "blocked_roads": {
                rid: road_results[rid].get("reason") for rid in blocked
            },
            "ok_roads": [rid for rid in road_results if rid not in blocked],
        }
        (CACHE / "build_summary.json").write_text(
            json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        return 2

    projects = read_csv("projects.csv")
    facilities = read_csv("facilities.csv")
    project_rows = place_projects(projects, road_results)
    facility_rows = place_facilities(facilities, road_results)

    if any(r.get("_blocked") for r in project_rows + facility_rows):
        log("Aborting: blocked placements present")
        return 2

    # Empty lat/lng not allowed by model — all must be placed since all roads OK
    update_road_names(manifest)

    atomic_write_csv(
        DATA / "district_geometries.csv",
        [
            "district_name",
            "centroid_lat",
            "centroid_lng",
            "geometry_type",
            "coordinates_json",
            "source_type",
            "accuracy_level",
            "geometry_source_note",
        ],
        sorted(district_rows, key=lambda r: r["district_name"]),
    )
    atomic_write_csv(
        DATA / "road_geometry.csv",
        [
            "road_id",
            "geometry_type",
            "coordinates_json",
            "source_type",
            "accuracy_level",
            "geometry_source_note",
        ],
        sorted(road_rows, key=lambda r: r["road_id"]),
    )
    atomic_write_csv(
        DATA / "project_locations.csv",
        [
            "project_id",
            "road_id",
            "lat",
            "lng",
            "source_type",
            "accuracy_level",
            "geometry_source_note",
        ],
        sorted(project_rows, key=lambda r: r["project_id"]),
    )
    atomic_write_csv(
        DATA / "facility_locations.csv",
        [
            "facility_id",
            "road_id",
            "lat",
            "lng",
            "source_type",
            "accuracy_level",
            "geometry_source_note",
        ],
        sorted(facility_rows, key=lambda r: r["facility_id"]),
    )

    update_manifest_ids(manifest, road_results)

    summary = {
        "roads_ok": len(road_rows),
        "districts": len(district_rows),
        "projects": len(project_rows),
        "facilities": len(facility_rows),
        "road_stats": {
            rid: {
                "geometry_type": road_results[rid]["geometry_type"],
                "segment_count": road_results[rid]["segment_count"],
                "point_count": road_results[rid]["point_count"],
                "length_m": round(road_results[rid]["length_m"], 1),
                "osm_object_ids": road_results[rid]["osm_object_ids"],
            }
            for rid in sorted(road_results)
        },
    }
    (CACHE / "build_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    log("G2-B spatial build completed successfully")
    log(json.dumps({"roads": summary["roads_ok"], "districts": summary["districts"]}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
