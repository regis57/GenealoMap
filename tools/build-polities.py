# Builds tools/hist-polities.geojson: the outlines of the kingdoms, states and colonies written "clio:<name> + <name> @west,south,east,north" in
# tools/hist-regions.txt, one per period. Needs Python and shapely, only when one of these lines changes; the result is kept in the repository.
#   python3 tools/build-polities.py <cliopatria.geojson> <ne_10m_admin_1_states_provinces.geojson> [--all]
# Lines already in the result are kept as they are, unless --all is given.
# Source: Cliopatria (Seshat Global History Databank, CC BY 4.0), github.com/Seshat-Global-History-Databank/cliopatria, cliopatria.geojson.zip.
# Its outlines are approximate and its coast is coarse: they are cut to the land of Natural Earth, and their coastal edge is brought to it.
# Changes made: periods that differ by less than a tenth, or last less than three years, are joined; outlines are simplified.
import json, os, re, sys
from multiprocessing import Pool
from shapely import make_valid, set_precision
from shapely.geometry import shape, box, mapping, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

here = os.path.dirname(os.path.abspath(__file__))
SNAP, TOL, GAP = 0.25, 0.03, 12     # degrees, degrees, years without data that may be bridged
polys = lambda g: [] if g is None or g.is_empty else [g] if isinstance(g, Polygon) else [p for q in getattr(g, 'geoms', []) for p in polys(q)]
year = lambda s: int(re.match(r'≈?(\d+)', s)[1])

specs = []
for line in open(os.path.join(here, 'hist-regions.txt'), encoding='utf8'):
    c = [x.strip() for x in line.split('|')]
    if not line.startswith(('#', '@', '[', '>')) and len(c) > 3 and c[3].startswith('clio:'): specs.append((year(c[0]), year(c[1]), c[3]))
by = {}
for f in json.load(open(sys.argv[1], encoding='utf8'))['features']:
    p = f['properties']
    if f['geometry'] and p['ToYear'] >= 1450: by.setdefault(p['Name'], []).append((p['FromYear'], p['ToYear'], f['geometry']))
land = [p for f in json.load(open(sys.argv[2], encoding='utf8'))['features'] if f['geometry'] for p in polys(make_valid(shape(f['geometry']).simplify(0.01)))]
tree = STRtree(land)

def fit(g):  # to the land, with the coastal strip the source left out; only the pieces the source has
    near = unary_union([land[i].buffer(0.002) for i in tree.query(g.buffer(SNAP))])
    strip = near.boundary.simplify(0.02).buffer(SNAP) if not near.is_empty else near
    whole = near.intersection(g.union(g.buffer(SNAP).intersection(strip)))
    keep = []
    for p in polys(make_valid(whole)):
        if p.area < 0.002 or p.intersection(g).area < 0.3 * p.area: continue
        p = p.simplify(TOL)
        for q in polys(make_valid(p)):
            if q.area > 0.002: keep.append(Polygon(q.exterior, [r for r in q.interiors if Polygon(r).area > 0.02]))
    return polys(set_precision(unary_union(keep), 0.01)) if keep else []

def outlines(row):
    (y0, y1, spec), out, notes, cache = row, [], [], {}
    names, _, cut = spec[5:].partition('@')
    cut = box(*map(float, cut.split(','))) if cut else None
    feats = []
    for n in names.split(' + '):
        n = n.strip()
        if n not in by: raise SystemExit('unknown polity: ' + n)
        for a, b, g in by[n]:
            if b < y0 - GAP or a > y1 + GAP: continue
            if id(g) not in cache: cache[id(g)] = make_valid(shape(g))
            s = cache[id(g)] if cut is None else cache[id(g)].intersection(cut)
            if s.area > 0.01: feats.append((a, b, s))
    marks = sorted({a for a, b, s in feats} | {b + 1 for a, b, s in feats}); steps = []
    for a, b in zip(marks, marks[1:]):
        on = [s for p, q, s in feats if p <= a and q >= b - 1]
        if on: steps.append([a, b - 1, unary_union(on) if len(on) > 1 else on[0]])
    if not steps: raise SystemExit('nothing for ' + spec)
    joined = []
    for s in steps:  # bridge the small gaps, join what hardly changes
        if joined:
            last = joined[-1]
            if s[0] - last[1] <= GAP + 1: last[1] = s[0] - 1
            if s[0] == last[1] + 1:
                if last[2].symmetric_difference(s[2]).area < 0.1 * max(last[2].area, s[2].area): last[1] = s[1]; continue
                if last[1] - max(last[0], y0) < 2: joined.pop(); s = [last[0], s[1], s[2]]
        joined.append(list(s))
    joined = [s for s in joined if s[1] >= y0 and s[0] <= y1] or [min(joined, key=lambda s: min(abs(s[0] - y1), abs(s[1] - y0)))]
    if joined[0][0] - y0 <= GAP: joined[0][0] = y0
    if y1 - joined[-1][1] <= GAP: joined[-1][1] = y1
    if len(joined) > 1 and min(joined[-1][1], y1) - joined[-1][0] < 2: joined[-2][1] = joined[-1][1]; joined.pop()
    if joined[0][0] > y0 or joined[-1][1] < y1: notes.append(f'{spec}: {y0}-{y1} asked, {joined[0][0]}-{joined[-1][1]} known')
    for a, b, s in joined:
        ps = fit(s)
        if not ps: notes.append(f'{spec} {a}-{b}: nothing left on land'); continue
        rings = [[[[round(x, 2), round(y, 2)] for x, y in r.coords] for r in (p.exterior, *p.interiors)] for p in ps]
        out.append({'type': 'Feature', 'id': f'{y0}|{y1}|{spec}', 'properties': {'y0': max(a, y0), 'y1': min(b, y1)}, 'geometry': {'type': 'MultiPolygon', 'coordinates': rings}})
    return out, notes

dest = os.path.join(here, 'hist-polities.geojson'); kept = {}
if '--all' not in sys.argv and os.path.exists(dest):
    for f in json.load(open(dest, encoding='utf8'))['features']: kept.setdefault(f['id'], []).append(f)
todo = [r for r in specs if '%d|%d|%s' % r not in kept]
with Pool() as pool: done = dict(zip(todo, pool.map(outlines, todo, chunksize=1)))
out, notes = [f for r in specs for f in (done[r][0] if r in done else kept['%d|%d|%s' % r])], [n for r in done.values() for n in r[1]]
with open(dest, 'w', encoding='utf8') as f:
    f.write('{"type":"FeatureCollection","source":"Cliopatria, Seshat Global History Databank, CC BY 4.0, adapted","features":[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n]}\n')
print(len(specs), 'regions,', len(todo), 'made anew,', len(out), 'outlines,', os.path.getsize(dest) // 1024, 'KB'); print('\n'.join(notes))
