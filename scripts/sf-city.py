"""
San Francisco as it really is, for the village map: every lot, building,
street tree, park, lake and hill, from public records, in the map's own
metres (src/lib/adventure/sf.ts: x east, y south of 37.835 N, 122.52 W).

Where it comes from:
  - lots: the city's parcel map ("Parcels - Active and Retired", DataSF
    acdm-wktn), the same block and lot numbers the Assessor uses;
  - buildings: the city's building footprints ("Building Footprints",
    DataSF ynuv-fyni), each with its height measured from the air (LiDAR)
    and the lot it stands on;
  - homes: the Assessor-Recorder's 2025 secured roll (DataSF wv5m-vpq2),
    joined to their lots by parcel number (condos through their lot's map
    number); no owners' names, as the roll has none;
  - ZIP codes: the city's address list (Enterprise Addressing System,
    DataSF ramy-di5m), by parcel;
  - a second price: Zillow's Home Value Index by ZIP code (Zillow Research,
    free with credit to Zillow), carrying each home's last price forward;
  - a third price: Redfin's median sale price a square foot by ZIP code and
    kind of home (Redfin Data Center: non-commercial use only, with credit
    to Redfin; take it out if wheet ever earns money);
  - the land's share of a home's value: FHFA's land price data (Davis,
    Larson, Oliner and Shui, FHFA Working Paper 19-01, public domain);
  - street trees: the Street Tree List (DataSF tkzw-k3nq);
  - the shore: San Francisco's county outline (DataSF wamw-vt4s), trimmed
    to the water's edge by the elevation;
  - the ground's height: USGS 3D Elevation Program, bare earth;
  - parks, woods, beaches, golf courses and lakes: OpenStreetMap
    (© OpenStreetMap contributors, ODbL).

What it writes (into <public>):
  sf-city/base.bin.gz   the ground: heights (20 m grid), what covers it
                        (10 m), and how built-up each 20 m square is, for
                        the map from afar;
  sf-city/t/X_Y.json    each 500 m square's lots, buildings and trees;
  sf-city/index.json    which squares there are;
  sf-homes/...          the homes, by lot (CityHomes.tsx).

  python3 scripts/sf-city.py <cache dir for downloads> public
"""
import collections, csv, gzip, json, math, os, re, statistics, struct, sys, time, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw

CACHE, PUBLIC = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)

LON0, LAT0, MLON, MLAT = -122.52, 37.835, 87970, 111000
MAP = 15000
TILE = 500


def X(lon):
    return (lon - LON0) * MLON


def Y(lat):
    return (LAT0 - lat) * MLAT


# --- Downloads (kept in the cache) -------------------------------------------------------------


def fetch(url, path, data=None):
    if os.path.exists(path):
        return
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": "city-map-build/1.0"})
            with urllib.request.urlopen(req, timeout=900) as f:
                body = f.read()
            if path.endswith(".json"):
                json.loads(body)
            open(path, "wb").write(body)
            return
        except Exception as e:
            print("retrying", url[:80], e, flush=True)
            time.sleep(10 * (attempt + 1))
    raise SystemExit(f"couldn't download {url}")


def fetch_lines(url, path, keep):
    """Only the lines of a big text file worth keeping (and its header), streamed: Redfin's ZIP code file is 1.5 GB."""
    if os.path.exists(path):
        return
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "city-map-build/1.0"})
            out = []
            with urllib.request.urlopen(req, timeout=900) as f:
                for i, line in enumerate(f):
                    if i == 0 or keep(line):
                        out.append(line)
            open(path, "wb").write(b"".join(out))
            return
        except Exception as e:
            print("retrying", url[:80], e, flush=True)
            time.sleep(10 * (attempt + 1))
    raise SystemExit(f"couldn't download {url}")


def soda(ds, select, where, name, page=50000):
    rows, off = [], 0
    while True:
        path = f"{CACHE}/{name}_{off // page:03d}.json"
        q = urllib.parse.urlencode({"$select": select, "$where": where, "$order": ":id", "$limit": page, "$offset": off})
        fetch(f"https://data.sf.gov/resource/{ds}.json?" + q, path)
        got = json.load(open(path))
        rows += got
        if len(got) < page:
            return rows
        off += page


print("downloading", flush=True)
LOTS = soda("acdm-wktn", "blklot,mapblklot,zoning_code,from_address_num,to_address_num,street_name,street_type,shape", "active=true AND blklot=mapblklot", "lots")
SUBLOTS = soda("acdm-wktn", "blklot,mapblklot", "active=true AND blklot!=mapblklot", "sublots")
BLDGS = soda("ynuv-fyni", "sf16_bldgid,mblr,hgt_median_m,hgt_maxcm,gnd_min_m,shape", "1=1", "bldgs")
TREES = soda("tkzw-k3nq", "latitude,longitude,mapdbh,species", "latitude IS NOT NULL", "trees")
ROLL = soda(
    "wv5m-vpq2",
    "parcel_number,property_location,use_definition,property_class_code_definition,year_property_built,property_area,number_of_bedrooms,number_of_bathrooms,number_of_units,number_of_stories,current_sales_date,assessed_land_value,assessed_improvement_value,assessor_neighborhood,the_geom",
    "closed_roll_year='2025' AND use_definition in ('Single Family Residential','Multi-Family Residential')",
    "roll",
)
EAS = soda("ramy-di5m", "parcel_number,zip_code", "parcel_number IS NOT NULL AND zip_code IS NOT NULL", "eas")
ZHVI_SERIES = {"all": "sfrcondo", "house": "sfr", "condo": "condo"}
for k, s in ZHVI_SERIES.items():
    fetch(f"https://files.zillowstatic.com/research/public_csvs/zhvi/Zip_zhvi_uc_{s}_tier_0.33_0.67_sm_sa_month.csv", f"{CACHE}/zhvi_{k}.csv")
fetch("https://fhfa.gov/document/land-prices_2024_20_june.xlsx", f"{CACHE}/fhfa_land.xlsx")
fetch_lines(
    "https://redfin-public-data.s3.us-west-2.amazonaws.com/redfin_data_center/property_types/monthly/zips_in_top_50_metros.csv",
    f"{CACHE}/redfin_sf.csv",
    lambda line: b',"Zip","941' in line,
)
fetch("https://data.sf.gov/resource/wamw-vt4s.json?county=San%20Francisco", f"{CACHE}/county.json")
COUNTY = json.load(open(f"{CACHE}/county.json"))[0]["the_geom"]["coordinates"]
OSM_QUERIES = [
    'nwr["natural"~"^(water|wetland)$"]',
    'nwr["water"]',
    'nwr["landuse"~"^(reservoir|basin)$"]',
    'nwr["natural"~"^(wood|scrub|grassland|heath|bare_rock)$"]',
    'nwr["natural"~"^(beach|sand)$"]',
    'nwr["leisure"~"^(park|common|dog_park)$"]',
    'nwr["leisure"~"^(golf_course|garden|pitch|playground)$"]',
    'nwr["landuse"~"^(forest|grass|meadow|cemetery|recreation_ground|village_green)$"]',
]
OSM = []
for i, sel in enumerate(OSM_QUERIES, 1):
    q = f"[out:json][timeout:120];({sel}(37.690,-122.530,37.840,-122.340););out geom;"
    fetch("https://overpass-api.de/api/interpreter", f"{CACHE}/osm_{i}.json", urllib.parse.urlencode({"data": q}).encode())
    OSM += json.load(open(f"{CACHE}/osm_{i}.json"))["elements"]
# The ground's height, 10 m apart (3DEP sends square pixels in degrees, so the box comes back taller than asked: its own corner and size are in the file).
R = 10
dem_url = (
    "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?"
    f"bbox={LON0 - R / 2 / MLON},{LAT0 - (MAP + R / 2) / MLAT},{LON0 + (MAP + R / 2) / MLON},{LAT0 + R / 2 / MLAT}"
    f"&bboxSR=4326&imageSR=4326&size={MAP // R + 1},{MAP // R + 1}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image"
)
fetch(dem_url, f"{CACHE}/dem10.tif")


def read_dem(path):
    """A tiled float32 GeoTIFF: the grid (NaN where a tile is missing: open water), its corner and pixel size in degrees."""
    im = Image.open(path)
    t = im.tag_v2
    W, H, tw, th = t[256], t[257], t[322], t[323]
    raw = open(path, "rb").read()
    out = np.full((H, W), np.nan, dtype=np.float32)
    nx = (W + tw - 1) // tw
    for k, (o, c) in enumerate(zip(t[324], t[325])):
        if not o or not c:
            continue
        tile = np.frombuffer(raw, dtype="<f4", count=tw * th, offset=o).reshape(th, tw)
        r, q = (k // nx) * th, (k % nx) * tw
        h, w = min(th, H - r), min(tw, W - q)
        out[r : r + h, q : q + w] = tile[:h, :w]
    return out, t[33922][3], t[33922][4], t[33550][0], t[33550][1]


# --- Shapes -------------------------------------------------------------------------------------------


def ring_xy(ring):
    return [(X(lon), Y(lat)) for lon, lat in ring]


def area(pts):
    a = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i - 1]
        x1, y1 = pts[i]
        a += x0 * y1 - x1 * y0
    return a / 2


def centroid(pts):
    a = area(pts)
    if abs(a) < 1e-9:
        return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    cx = cy = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i - 1]
        x1, y1 = pts[i]
        f = x0 * y1 - x1 * y0
        cx += (x0 + x1) * f
        cy += (y0 + y1) * f
    return (cx / (6 * a), cy / (6 * a))


def simplify(pts, tol):
    """Douglas-Peucker on a closed ring (metres), keeping it a ring of at least three points."""
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    if len(pts) < 4:
        return pts
    # Start from the two points furthest apart.
    i0 = 0
    i1 = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)

    def dp(a, b):
        seq = pts[a : b + 1] if a < b else pts[a:] + pts[: b + 1]
        keep = [False] * len(seq)
        keep[0] = keep[-1] = True
        stack = [(0, len(seq) - 1)]
        while stack:
            s, e = stack.pop()
            (ax, ay), (bx, by) = seq[s], seq[e]
            dx, dy = bx - ax, by - ay
            L = math.hypot(dx, dy) or 1e-9
            best, bi = -1, -1
            for k in range(s + 1, e):
                px, py = seq[k]
                d = abs(dx * (ay - py) - dy * (ax - px)) / L
                if d > best:
                    best, bi = d, k
            if best > tol:
                keep[bi] = True
                stack += [(s, bi), (bi, e)]
        return [p for p, k in zip(seq, keep) if k]

    a = dp(i0, i1)
    b = dp(i1, i0)
    out = a[:-1] + b[:-1]
    return out if len(out) >= 3 else pts


def oriented(pts):
    """Every ring the same way round (positive area with y south), so the renderer knows which way each wall faces."""
    return pts if area(pts) > 0 else pts[::-1]


def inside(pts, x, y):
    hit = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def encode(pts, ox, oy):
    """A ring as whole decimetres: the first point from the square's corner, then each step from the last."""
    out = []
    px, py = None, None
    for x, y in pts:
        qx, qy = round((x - ox) * 10), round((y - oy) * 10)
        if px is None:
            out += [qx, qy]
        else:
            if qx == px and qy == py:
                continue
            out += [qx - px, qy - py]
        px, py = qx, qy
    return out


# --- Rasters --------------------------------------------------------------------------------------------


def fill(raster, scale, rings, value):
    """Fill a polygon (outer ring then holes, in metres) on a raster of `scale` metres a pixel, holes left as they were."""
    outer = [(x / scale, y / scale) for x, y in rings[0]]
    xs = [p[0] for p in outer]
    ys = [p[1] for p in outer]
    H, W = raster.shape
    x0, x1 = max(0, int(min(xs))), min(W, int(max(xs)) + 2)
    y0, y1 = max(0, int(min(ys))), min(H, int(max(ys)) + 2)
    if x1 <= x0 or y1 <= y0:
        return
    m = Image.new("L", (x1 - x0, y1 - y0), 0)
    d = ImageDraw.Draw(m)
    d.polygon([(x - x0, y - y0) for x, y in outer], fill=1)
    for hole in rings[1:]:
        d.polygon([(x / scale - x0, y / scale - y0) for x, y in hole], fill=0)
    mask = np.array(m, dtype=bool)
    raster[y0:y1, x0:x1][mask] = value


# --- The lots -------------------------------------------------------------------------------------------

TYPES = {"ST": "St", "AV": "Ave", "AVE": "Ave", "DR": "Dr", "BL": "Blvd", "BLVD": "Blvd", "WY": "Way", "WAY": "Way", "CT": "Ct", "PL": "Pl", "TR": "Ter", "TER": "Ter", "LN": "Ln", "RD": "Rd", "HY": "Hwy", "HWY": "Hwy", "PZ": "Plaza", "AL": "Alley", "CR": "Cir", "CIR": "Cir", "PK": "Park", "WK": "Walk", "SQ": "Sq", "RW": "Row", "HL": "Hill", "LP": "Loop", "PT": "Point", "EX": "Expy", "TN": "Tunnel"}


def word(w):
    if re.match(r"^\d+(ST|ND|RD|TH)$", w):
        return w.lower()
    if w.startswith("MC") and len(w) > 2:
        return "Mc" + w[2:].capitalize()
    if "'" in w:
        return "'".join(p.capitalize() for p in w.split("'"))
    return w.capitalize()


def street(name, kind):
    if not name:
        return ""
    s = " ".join(word(w) for w in name.split())
    k = (kind or "").strip().upper()
    return s + (" " + TYPES.get(k, k.capitalize()) if k else "")


def lot_address(r):
    s = street(r.get("street_name"), r.get("street_type"))
    if not s:
        return ""
    a = (r.get("from_address_num") or "").lstrip("0")
    b = (r.get("to_address_num") or "").lstrip("0")
    if not a or a == "0":
        return s
    return f"{a}–{b} {s}" if b and b != a and b != "0" else f"{a} {s}"


def lot_kind(zoning):
    z = (zoning or "").upper()
    if re.match(r"^(RH|RM|RTO|RED|RSD|RCD)", z):
        return "r"
    if re.match(r"^(PDR|M-|SLI|SALI|SSO)", z):
        return "i"
    if z.startswith("P") and not z.startswith("PDR"):
        return "p"
    return "c"


print("lots", len(LOTS), flush=True)
lots = {}
for r in LOTS:
    g = r.get("shape")
    if not g:
        continue
    parts = []
    for poly in g["coordinates"]:
        outer = ring_xy(poly[0])
        if abs(area(outer)) < 2:
            continue
        parts.append([outer] + [ring_xy(h) for h in poly[1:]])
    if not parts:
        continue
    biggest = max(parts, key=lambda p: abs(area(p[0])))
    lots[r["blklot"]] = {
        "id": r["blklot"],
        "parts": parts,
        "c": centroid(biggest[0]),
        "area": sum(abs(area(p[0])) for p in parts),
        "kind": lot_kind(r.get("zoning_code")),
        "zoning": (r.get("zoning_code") or "").strip(),
        "addr": lot_address(r),
    }
sub = {r["blklot"]: r["mapblklot"] for r in SUBLOTS}

# A quick lookup of lots by place: 50 m buckets.
B = 50
buckets = collections.defaultdict(list)
for L in lots.values():
    xs = [x for p in L["parts"] for x, _ in p[0]]
    ys = [y for p in L["parts"] for _, y in p[0]]
    for i in range(int(min(xs) // B), int(max(xs) // B) + 1):
        for j in range(int(min(ys) // B), int(max(ys) // B) + 1):
            buckets[(i, j)].append(L)


def lot_at(x, y):
    for L in buckets.get((int(x // B), int(y // B)), []):
        for p in L["parts"]:
            if inside(p[0], x, y) and not any(inside(h, x, y) for h in p[1:]):
                return L
    return None


# --- The ground: land, cover and height ---------------------------------------------------------------

print("ground", flush=True)
N10 = MAP // 10
land = np.zeros((N10, N10), dtype=np.uint8)
for poly in COUNTY:
    rings = [ring_xy(r) for r in poly]
    if min(x for x, _ in rings[0]) < -2000:
        continue  # The Farallon Islands, 40 km out.
    fill(land, 10, rings, 1)
inlot = np.zeros((N10, N10), dtype=np.uint8)
for L in lots.values():
    for p in L["parts"]:
        fill(inlot, 10, p, 1)
dem, dox, doy, dpx, dpy = read_dem(f"{CACHE}/dem10.tif")


def dem_at(xs, ys):
    """The ground's height (m) at map points, bilinear; NaN over open water."""
    lon = LON0 + xs / MLON
    lat = LAT0 - ys / MLAT
    c = (lon - dox) / dpx - 0.5
    r = (doy - lat) / dpy - 0.5
    c0 = np.clip(np.floor(c).astype(int), 0, dem.shape[1] - 2)
    r0 = np.clip(np.floor(r).astype(int), 0, dem.shape[0] - 2)
    fc = np.clip(c - c0, 0, 1)
    fr = np.clip(r - r0, 0, 1)
    a, b, cc, d = dem[r0, c0], dem[r0, c0 + 1], dem[r0 + 1, c0], dem[r0 + 1, c0 + 1]
    return a * (1 - fc) * (1 - fr) + b * fc * (1 - fr) + cc * (1 - fc) * fr + d * fc * fr


gx, gy = np.meshgrid(np.arange(N10) * 10 + 5.0, np.arange(N10) * 10 + 5.0)
h10 = dem_at(gx, gy)
# The water's edge: the county outline where the elevation says land, plus every lot (piers and fill); the open water is at or below 0 m.
wet = np.isnan(h10) | (h10 <= 0.2)
land = ((land == 1) & ~(wet & (inlot == 0))) | (inlot == 1)

# What covers the ground (10 m): 0 water, 1 city, 2 park, 3 forest, 4 grass, 5 golf, 6 beach, 7 sand.
COVER = {"water": 0, "city": 1, "park": 2, "forest": 3, "grass": 4, "golf": 5, "beach": 6, "sand": 7}


def osm_kind(t):
    if t.get("covered") == "yes" or t.get("location") == "underground":
        return None
    n, w, le, lu = t.get("natural"), t.get("water"), t.get("leisure"), t.get("landuse")
    if n == "water" or w or lu in ("reservoir", "basin"):
        return "water"
    if n == "beach":
        return "beach"
    if n in ("sand", "bare_rock"):
        return "sand"
    if n == "wood" or lu == "forest":
        return "forest"
    if le == "golf_course":
        return "golf"
    if n in ("scrub", "grassland", "heath") or lu in ("grass", "meadow", "cemetery", "village_green"):
        return "grass"
    if le in ("park", "common", "dog_park", "garden", "pitch", "playground") or lu == "recreation_ground":
        return "park"
    return None


def join_rings(ways):
    """Ways (lists of points) joined end to end into closed rings."""
    ways = [w[:] for w in ways if len(w) >= 2]
    rings = []
    while ways:
        cur = ways.pop()
        changed = True
        while cur[0] != cur[-1] and changed:
            changed = False
            for i, w in enumerate(ways):
                if w[0] == cur[-1]:
                    cur += w[1:]
                elif w[-1] == cur[-1]:
                    cur += w[::-1][1:]
                elif w[-1] == cur[0]:
                    cur = w[:-1] + cur
                elif w[0] == cur[0]:
                    cur = w[::-1][:-1] + cur
                else:
                    continue
                ways.pop(i)
                changed = True
                break
        if len(cur) >= 4:
            rings.append(cur)
    return rings


shapes = []  # (kind, name, [outer rings], [inner rings]) in metres
for e in OSM:
    t = e.get("tags", {})
    k = osm_kind(t)
    if not k:
        continue
    if e["type"] == "way" and e.get("geometry"):
        pts = [(X(p["lon"]), Y(p["lat"])) for p in e["geometry"]]
        if len(pts) >= 4 and pts[0] == pts[-1]:
            shapes.append((k, t.get("name", ""), [pts], []))
    elif e["type"] == "relation":
        outer = join_rings([[(X(p["lon"]), Y(p["lat"])) for p in m.get("geometry", [])] for m in e["members"] if m["type"] == "way" and m["role"] in ("outer", "")])
        inner = join_rings([[(X(p["lon"]), Y(p["lat"])) for p in m.get("geometry", [])] for m in e["members"] if m["type"] == "way" and m["role"] == "inner"])
        if outer:
            shapes.append((k, t.get("name", ""), outer, inner))
cover = np.where(land, 1, 0).astype(np.uint8)
ORDER = ["park", "grass", "golf", "forest", "beach", "sand", "water"]
# Bigger shapes first within a kind, so a small wood in a park still shows.
for k in ORDER:
    for kind, name, outer, inner in sorted((s for s in shapes if s[0] == k), key=lambda s: -sum(abs(area(r)) for r in s[2])):
        for ring in outer:
            holes = [h for h in inner if inside(ring, *h[0])]
            tmp = np.zeros_like(cover)
            fill(tmp, 10, [ring] + holes, 1)
            # (A lake is water even inside a lot: Lake Merced and Stow Lake are in the city's lots.)
            sel = (tmp == 1) & land
            cover[sel] = COVER[kind]
cover[~land] = 0

# Lots in parks, woods, lakes and on beaches are open ground: drawn as the park (or the lake), not as a lot.
for L in lots.values():
    cx, cy = L["c"]
    i, j = int(cx // 10), int(cy // 10)
    if 0 <= i < N10 and 0 <= j < N10 and cover[j, i] != 1 and (L["area"] > 1500 or L["kind"] == "p"):
        L["kind"] = "o"

# Heights on a 20 m grid of points (0, 20, ... 15000), decimetres; the water 0.
N20 = MAP // 20 + 1
px, py = np.meshgrid(np.arange(N20) * 20.0, np.arange(N20) * 20.0)
h20 = dem_at(px, py)
h20 = np.where(np.isnan(h20), 0, np.maximum(h20, 0))
terrain = np.round(h20 * 10).astype(np.int16)

# --- The buildings -------------------------------------------------------------------------------------

print("buildings", len(BLDGS), flush=True)
bldgs = []
nolot = 0
for r in BLDGS:
    g = r.get("shape")
    if not g:
        continue
    try:
        h = float(r.get("hgt_median_m") or 0)
    except ValueError:
        h = 0
    try:
        hmax = float(r.get("hgt_maxcm") or 0) / 100
    except ValueError:
        hmax = 0
    for poly in g["coordinates"]:
        outer = ring_xy(poly[0])
        a = abs(area(outer))
        if a < 6:
            continue
        cx, cy = centroid(outer)
        i, j = int(cx // 10), int(cy // 10)
        if not (0 <= i < N10 and 0 <= j < N10) or not land[j, i]:
            continue  # Over the county line, in Daly City or Brisbane.
        lot = (r.get("mblr") or "")[2:]
        if lot not in lots:
            L = lot_at(cx, cy)
            lot = L["id"] if L else ""
            if not L:
                nolot += 1
        bldgs.append({"pts": outer, "c": (cx, cy), "area": a, "h": max(2.5, min(h, 330)), "hmax": max(h, min(hmax, 340)), "lot": lot})
print("buildings kept", len(bldgs), "without a lot", nolot, flush=True)

# How built-up each 20 m square is (for the map from afar): built share, average height (2 m units), share that's a garden lot, share that's any lot.
N2 = MAP // 2
built2 = np.zeros((N2, N2), dtype=np.uint8)
height2 = np.zeros((N2, N2), dtype=np.float32)
for b in sorted(bldgs, key=lambda b: b["h"]):
    fill(built2, 2, [b["pts"]], 1)
    fill(height2, 2, [b["pts"]], b["h"])
yard2 = np.zeros((N2, N2), dtype=np.uint8)
lot2 = np.zeros((N2, N2), dtype=np.uint8)
for L in lots.values():
    if L["kind"] == "o":
        continue
    for p in L["parts"]:
        fill(lot2, 2, p, 1)
        if L["kind"] == "r":
            fill(yard2, 2, p, 1)


def per20(a):
    return a.reshape(MAP // 20, 10, MAP // 20, 10).mean(axis=(1, 3))


built20 = per20(built2.astype(np.float32))
hsum20 = per20(height2 * built2)
height20 = np.where(built20 > 0, hsum20 / np.maximum(built20, 1e-6), 0)
yard20 = per20(yard2.astype(np.float32))
lot20 = per20(lot2.astype(np.float32))
del built2, height2, yard2, lot2

# --- Street trees --------------------------------------------------------------------------------------

trees = []
for r in TREES:
    try:
        lat, lon = float(r["latitude"]), float(r["longitude"])
    except (KeyError, ValueError):
        continue
    x, y = X(lon), Y(lat)
    if not (0 <= x < MAP and 0 <= y < MAP):
        continue
    try:
        dbh = float(r.get("mapdbh") or 0)
    except ValueError:
        dbh = 0
    sp = (r.get("species") or "").lower()
    kind = 2 if "palm" in sp or "phoenix" in sp or "washingtonia" in sp else 1 if re.search(r"pine|cypress|redwood|cedar|sequoia|spruce|fir\b|podocarpus|juniper", sp) else 0
    # Trunk width (inches) to a canopy's radius (metres), roughly.
    size = max(1, min(9, round(1.2 + dbh * 0.16)))
    trees.append((x, y, size, kind))
print("street trees", len(trees), flush=True)

# --- The homes (the Assessor's roll), joined to their lots -----------------------------------------------


def roll_address(loc):
    if not loc or len(loc) < 12:
        return None
    num = loc[5:9].strip().lstrip("0") or loc[0:4].strip().lstrip("0")
    name = loc[10:30].strip()
    rest = loc[30:]
    t = rest[:2].strip()
    unit = rest[2:].strip()
    if t and not t.isalpha():
        unit = (t + unit).strip()
        t = ""
    if not name:
        return None
    a = (f"{num} " if num else "") + " ".join(word(w) for w in name.split()) + (" " + TYPES.get(t, t.capitalize()) if t else "")
    unit = unit.lstrip("0")
    if unit:
        a += f" #{unit}"
    return a


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


KIND = {"Condominium": "c", "Live/Work Condominium": "c", "Condominium BMR": "c", "Condominium Economic Unit": "c", "Coop Units Unsegregated": "c", "Dwelling": "h", "Dwellings - Apt 4 units or less": "h", "Flats & Duplex": "f", "Apartment 5 to 14 Units": "a", "Apartment 4 units or less": "a", "Apartment 15 Units or more": "a", "Flat & Store 4 units or less": "f"}
homes = []
unjoined = 0
for r in ROLL:
    a = roll_address(r.get("property_location"))
    if not a:
        continue
    p = r["parcel_number"]
    lot = p if p in lots else sub.get(p, "")
    if lot not in lots:
        g = r.get("the_geom")
        L = lot_at(X(g["coordinates"][0]), Y(g["coordinates"][1])) if g else None
        lot = L["id"] if L else ""
    if not lot:
        unjoined += 1
        continue
    x, y = lots[lot]["c"]
    sale = (r.get("current_sales_date") or "")[:7]
    k = KIND.get(r.get("property_class_code_definition") or "", "h" if r.get("use_definition") == "Single Family Residential" else "a")
    homes.append(
        dict(p=p, lot=lot, x=x, y=y, a=a, k=k, yr=int(num(r.get("year_property_built"))) or 0, sq=int(num(r.get("property_area"))), bd=int(num(r.get("number_of_bedrooms"))), ba=num(r.get("number_of_bathrooms")),
             u=int(num(r.get("number_of_units"))), st=int(num(r.get("number_of_stories"))), sale=sale, av=int(num(r.get("assessed_land_value")) + num(r.get("assessed_improvement_value"))), n=r.get("assessor_neighborhood") or "")
    )
print("homes", len(homes), "not on any lot", unjoined, flush=True)
# The estimate: a home sold since 2024 is worth its assessed value (California assesses a home at its price when it's sold); otherwise its floor area times the median dollars a square foot of homes of its kind in its neighbourhood sold since 2023 (never less than its assessed value).
groups = collections.defaultdict(list)
bykind = collections.defaultdict(list)
for r in homes:
    if r["sale"] >= "2023-01" and r["sq"] >= 300 and r["av"] >= 100000 and not (r["k"] == "c" and r["av"] < 250000):
        ppsf = r["av"] / r["sq"]
        if 150 < ppsf < 4000:
            groups[(r["n"], r["k"])].append(ppsf)
            bykind[r["k"]].append(ppsf)
med = {k: statistics.median(v) for k, v in groups.items() if len(v) >= 8}
medk = {k: statistics.median(v) for k, v in bykind.items()}


ROLL_YEAR = 2025


def rounded(e):
    step = 5000 if e >= 1_000_000 else 1000
    return int(-(-e // step) * step)


def estimate(r):
    if r["sale"] >= "2024-01" and r["av"] > 0:
        return r["av"]
    m = med.get((r["n"], r["k"]), medk.get(r["k"], 900))
    if r["sq"] >= 200:
        e = r["sq"] * m
    else:
        yrs = max(0, ROLL_YEAR - int(r["sale"][:4])) if r["sale"] else 30
        e = r["av"] * min(8, 1.04**yrs)
    return rounded(max(e, r["av"]))


for r in homes:
    r["e"] = estimate(r)
homes_on = collections.Counter(r["lot"] for r in homes)

# --- A second price, and the land under each home -------------------------------------------------------

# Each home's ZIP code: the most common one among its parcel's addresses (else its lot's, else its neighbourhood's).
by_parcel = collections.defaultdict(collections.Counter)
for r in EAS:
    z = (r.get("zip_code") or "")[:5]
    if z.isdigit():
        by_parcel[r["parcel_number"]][z] += 1
by_lot = collections.defaultdict(collections.Counter)
for p, c in by_parcel.items():
    by_lot[p if p in lots else sub.get(p, "")].update(c)
by_nb = collections.defaultdict(collections.Counter)
for r in homes:
    c = by_parcel.get(r["p"]) or by_lot.get(r["lot"])
    r["z"] = c.most_common(1)[0][0] if c else ""
    if r["z"]:
        by_nb[r["n"]][r["z"]] += 1
for r in homes:
    if not r["z"] and by_nb.get(r["n"]):
        r["z"] = by_nb[r["n"]].most_common(1)[0][0]


def zhvi(path):
    """Zillow's home value index for San Francisco's ZIP codes, by month: {zip: {"YYYY-MM": dollars}}."""
    out = {}
    with open(path, newline="", encoding="utf-8") as f:
        rows = csv.reader(f)
        head = next(rows)
        col = {h: i for i, h in enumerate(head)}
        months = [(i, h[:7]) for i, h in enumerate(head) if re.fullmatch(r"\d{4}-\d{2}-\d{2}", h)]
        for v in rows:
            if v[col["State"]] == "CA" and v[col["CountyName"]] == "San Francisco County":
                out[v[col["RegionName"]].zfill(5)] = {m: float(v[i]) for i, m in months if v[i]}
    return out


ZHVI = {k: zhvi(f"{CACHE}/zhvi_{k}.csv") for k in ZHVI_SERIES}
ZHVI_MONTH = max(m for s in ZHVI["all"].values() for m in s)
ZHVI_KIND = {"h": "house", "c": "condo", "f": "all", "a": "all"}


def zillow(r):
    """Its last price carried forward by Zillow's home value index for its ZIP code and kind (0: sold before 2000, when the index starts, or no index for its ZIP)."""
    s = ZHVI[ZHVI_KIND[r["k"]]].get(r["z"]) or ZHVI["all"].get(r["z"])
    then = s.get(r["sale"]) if s and r["sale"] else None
    if not then or r["av"] <= 0:
        return 0
    # What it sold for: the roll's value less Proposition 13's yearly rise since (2%, the cap, which it nearly always is).
    paid = r["av"] / 1.02 ** max(0, ROLL_YEAR - int(r["sale"][:4]))
    return rounded(paid * s[max(s)] / then)


def fhfa_shares(path):
    """FHFA's land share of a single-family home's value (its latest year): by ZIP code in San Francisco, and for the whole city."""
    import openpyxl

    wb = openpyxl.load_workbook(path, read_only=True)
    latest = {}
    for v in wb["Panel ZIP Codes"].iter_rows(min_row=3, values_only=True):
        if isinstance(v[0], int) and 94100 <= v[0] <= 94199 and v[4] is not None and v[1] >= latest.get(v[0], (0, 0))[0]:
            latest[v[0]] = (v[1], v[4])
    city = max((v[3], v[6]) for v in wb["Panel Counties"].iter_rows(min_row=3, values_only=True) if v[2] == 6075 and v[6] is not None)
    # How land's worth grows with the lot's size (land value ~ size^this), from FHFA's fit for the county.
    grow = next(v[3] for v in wb["Standardization Parameters"].iter_rows(min_row=3, values_only=True) if v[2] == 6075)
    return {f"{z:05d}": s for z, (_, s) in latest.items()}, city[1], city[0], grow


LAND_ZIP, LAND_SF, LAND_YEAR, LAND_GROW = fhfa_shares(f"{CACHE}/fhfa_land.xlsx")
# The cost approach ("abstraction"): the land is what's left of the price once the building is paid for, new less its wear.
COST = {"h": 440, "f": 440, "c": 510, "a": 510}  # building it new, dollars a square foot: the middles of RLB's San Francisco ranges (2024), houses $330-550, apartments $400-625
WEAR = 0.023  # a year (Harding, Rosenthal and Sirmans 2007, the rate FHFA uses)
WORN = 40  # years of wear at most: the city's old buildings are kept up (an appraiser's "effective age")


def land_share(r):
    """The land's share of its price: FHFA's for its ZIP code (from new homes' appraisals), less where the building itself is worth more than that leaves."""
    top = LAND_ZIP.get(r["z"], LAND_SF)
    if r["sq"] < 200 or r["e"] <= 0:
        return top
    age = min(WORN, max(0, ROLL_YEAR - r["yr"])) if r["yr"] else WORN
    building = r["sq"] * COST[r["k"]] * (1 - WEAR) ** age
    return min(top, max(0.15, 1 - building / r["e"]))


def redfin_prices(path):
    """Redfin's median sale price a square foot, {(zip, kind): dollars}, from its latest three months, or the last year's if those were few sales; and the month it runs to."""
    rows = collections.defaultdict(list)
    with open(path, newline="", encoding="utf-8") as f:
        for v in csv.DictReader(f):
            ppsf, sold = v["MEDIAN SALE PRICE PER SQ.FT. ($)"], v["HOMES SOLD"]
            if v["FREQUENCY"] == "Rolling 3 Months" and ppsf not in ("", "NA") and sold not in ("", "NA"):
                rows[(v["REGION NAME"].zfill(5), v["PROPERTY TYPE"])].append((v["PERIOD END"], float(ppsf), float(sold)))
    last = max(e for rs in rows.values() for e, _, _ in rs)
    out = {}
    for key, rs in rows.items():
        rs.sort()
        if rs[-1][0] != last:
            continue
        if rs[-1][2] >= 10:
            out[key] = rs[-1][1]
        else:
            year = [r for r in rs if r[0] > f"{int(last[:4]) - 1}{last[4:]}"]
            if sum(r[2] for r in year) >= 10:
                out[key] = sum(r[1] * r[2] for r in year) / sum(r[2] for r in year)
    return out, last[:7]


REDFIN, REDFIN_MONTH = redfin_prices(f"{CACHE}/redfin_sf.csv")
REDFIN_KIND = {"h": "Single Family Residential", "c": "Condo/Co-op", "f": "Multi-Family (2-4 Units)", "a": "Multi-Family (2-4 Units)"}


def redfin(r):
    """Its floor area times Redfin's median sale price a square foot for homes of its kind in its ZIP code lately (0: no floor area, a building of 5 homes or more, or too few sales)."""
    if r["sq"] < 200 or (r["k"] == "a" and r["u"] > 4):
        return 0
    m = REDFIN.get((r["z"], REDFIN_KIND[r["k"]]))
    return rounded(r["sq"] * m) if m else 0


for r in homes:
    r["zw"] = zillow(r)
    r["rf"] = redfin(r)
on_lot = collections.defaultdict(list)
for r in homes:
    on_lot[r["lot"]].append(r)
# Houses and flats: their own land. Its price a square metre of lot is what the land round about is worth.
CELL = 250
per_m2 = collections.defaultdict(list)
for lid, rs in on_lot.items():
    if all(r["k"] in ("h", "f") for r in rs):
        for r in rs:
            r["land"] = rounded(r["e"] * land_share(r))
        L = lots[lid]
        if L["area"] >= 40:
            per_m2[(int(L["c"][0] // CELL), int(L["c"][1] // CELL))].append(sum(r["land"] for r in rs) / L["area"])
SF_M2 = statistics.median(v for vs in per_m2.values() for v in vs)


def land_m2(x, y):
    """What a square metre of land is worth here: the middle of the nearest houses' (within 2 km)."""
    i, j = int(x // CELL), int(y // CELL)
    got = []
    for ring in range(9):
        got += [v for di in range(-ring, ring + 1) for dj in range(-ring, ring + 1) if max(abs(di), abs(dj)) == ring for v in per_m2.get((i + di, j + dj), ())]
        if len(got) >= 5:
            return statistics.median(got)
    return SF_M2


BIG = 1000  # m²: past this a lot's land is worth less a square metre, as FHFA's fit has it (LAND_GROW)


def lot_land(L):
    a = L["area"]
    m2 = land_m2(*L["c"])
    return rounded(m2 * a if a <= BIG else m2 * BIG * (a / BIG) ** LAND_GROW)


# Every other private lot (condos, apartments, shops, workshops, empty): its area at the land price round about; a condo or flat in a building has its share, by price.
for L in lots.values():
    rs = on_lot.get(L["id"], [])
    if rs and all("land" in r for r in rs):
        L["land"] = sum(r["land"] for r in rs)
    elif L["kind"] in ("r", "c", "i"):
        L["land"] = lot_land(L)
        total = sum(r["e"] for r in rs)
        for r in rs:
            r["land"] = rounded(min(r["e"] * land_share(r), L["land"] * r["e"] / total)) if total else 0
        if rs:
            L["land"] = sum(r["land"] for r in rs)
    else:
        L["land"] = 0
        for r in rs:
            r["land"] = rounded(r["e"] * land_share(r))
print("zips", sum(1 for r in homes if r["z"]), "of", len(homes), "zillow prices", sum(1 for r in homes if r["zw"]), "index to", ZHVI_MONTH, "redfin prices", sum(1 for r in homes if r["rf"]), "to", REDFIN_MONTH, "land share city", LAND_SF, LAND_YEAR, "grows ^", round(LAND_GROW, 3), "land m2 median", round(SF_M2), flush=True)

# --- Writing it out -------------------------------------------------------------------------------------

print("writing", flush=True)
tiles = collections.defaultdict(lambda: {"lots": [], "bldgs": [], "trees": []})
lot_ref = {}
for L in sorted(lots.values(), key=lambda L: L["id"]):
    tx, ty = int(L["c"][0] // TILE), int(L["c"][1] // TILE)
    if not (0 <= tx < MAP // TILE and 0 <= ty < MAP // TILE):
        continue
    t = tiles[(tx, ty)]
    ox, oy = tx * TILE, ty * TILE
    parts = [encode(oriented(simplify(p[0], 0.3)), ox, oy) for p in L["parts"]]
    parts = [p for p in parts if len(p) >= 6]
    if not parts:
        continue
    lot_ref[L["id"]] = ((tx, ty), len(t["lots"]))
    t["lots"].append([L["id"], L["kind"], L["zoning"], L["addr"], homes_on.get(L["id"], 0), parts, L.get("land", 0)])
for b in sorted(bldgs, key=lambda b: (b["c"][0] + b["c"][1])):
    ref = lot_ref.get(b["lot"])
    key = ref[0] if ref else (int(b["c"][0] // TILE), int(b["c"][1] // TILE))
    if not (0 <= key[0] < MAP // TILE and 0 <= key[1] < MAP // TILE):
        continue
    ox, oy = key[0] * TILE, key[1] * TILE
    ring = encode(oriented(simplify(b["pts"], 0.3)), ox, oy)
    if len(ring) < 6:
        continue
    tiles[key]["bldgs"].append([ref[1] if ref else -1, round(b["h"] * 10), round(b["hmax"] * 10), ring])
for x, y, size, kind in trees:
    key = (int(x // TILE), int(y // TILE))
    tiles[key]["trees"].append([round((x - key[0] * TILE) * 10), round((y - key[1] * TILE) * 10), size, kind])

out = f"{PUBLIC}/sf-city"
os.makedirs(f"{out}/t", exist_ok=True)
for f in os.listdir(f"{out}/t"):
    os.remove(f"{out}/t/{f}")
for (tx, ty), t in tiles.items():
    json.dump(t, open(f"{out}/t/{tx}_{ty}.json", "w"), separators=(",", ":"))

# The ground in one file: heights as steps along each row (they're small, so it packs well).
steps = np.diff(terrain.astype(np.int32), axis=1, prepend=0).astype(np.int16)
q = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8)
body = b"".join(
    [
        b"SFC1",
        struct.pack("<6i", N20, 20, N10, 10, MAP // 20, 20),
        steps.astype("<i2").tobytes(),
        cover.astype(np.uint8).tobytes(),
        q(built20 * 255).tobytes(),
        q(height20 / 2).tobytes(),
        q(yard20 * 255).tobytes(),
        q(lot20 * 255).tobytes(),
    ]
)
open(f"{out}/base.bin.gz", "wb").write(gzip.compress(body, 9))
json.dump(
    {
        "tile": TILE,
        "tiles": sorted(f"{tx}_{ty}" for tx, ty in tiles),
        "counts": {"lots": sum(len(t["lots"]) for t in tiles.values()), "buildings": sum(len(t["bldgs"]) for t in tiles.values()), "trees": sum(len(t["trees"]) for t in tiles.values()), "homes": len(homes)},
    },
    open(f"{out}/index.json", "w"),
    separators=(",", ":"),
)

# The homes, by the square their lot is in.
hout = f"{PUBLIC}/sf-homes"
os.makedirs(hout, exist_ok=True)
for f in os.listdir(hout):
    os.remove(f"{hout}/{f}")
NB = sorted(set(r["n"] for r in homes))
nbi = {n: i for i, n in enumerate(NB)}
htiles = collections.defaultdict(list)
for r in homes:
    key = lot_ref[r["lot"]][0] if r["lot"] in lot_ref else (int(r["x"] // TILE), int(r["y"] // TILE))
    htiles[key].append([r["p"], round(r["x"]), round(r["y"]), r["a"], r["k"], r["yr"], r["sq"], r["bd"], r["ba"] if r["ba"] % 1 else int(r["ba"]), r["u"], r["st"], r["sale"], r["av"], r["e"], nbi[r["n"]], r["lot"], r["z"], r["zw"], r["land"], r["rf"]])
for (tx, ty), lst in htiles.items():
    lst.sort(key=lambda v: (v[15], v[3]))
    json.dump(lst, open(f"{hout}/{tx}_{ty}.json", "w"), separators=(",", ":"))
json.dump(
    {"neighbourhoods": NB, "tile": TILE, "tiles": sorted(f"{tx}_{ty}" for tx, ty in htiles), "roll": ROLL_YEAR, "count": len(homes), "zillowMonth": ZHVI_MONTH, "redfinMonth": REDFIN_MONTH, "landYear": LAND_YEAR},
    open(f"{hout}/index.json", "w"),
    separators=(",", ":"),
)


def size(d):
    return sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(d) for f in fs)


print("tiles", len(tiles), "city bytes", size(out), "base gz", os.path.getsize(f"{out}/base.bin.gz"), "homes bytes", size(hout), flush=True)
