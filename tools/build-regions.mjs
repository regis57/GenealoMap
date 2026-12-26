// Builds the regions layer from Natural Earth (public domain), 1:10m first-level subdivisions:
//   hist/regions/<CC>.json   today's subdivisions of a country (départements, provinces, Länder, states, ...)
//   hist/regions/index.json  the countries present, with their bounding box (the page loads a country only when it is on screen)
//   hist/regions/hist.json   the dated historical regions listed in tools/hist-regions.txt: unions of today's subdivisions, outlines published by
//                            HistoGIS (Austrian Academy of Sciences, CC BY 4.0) or outlines of tools/hist-units.geojson
//   hist/regions/hist-<am|af|as|oc>.json   the same for the Americas, Africa, Asia and the Pacific, with the outlines of tools/hist-polities.geojson
//                            (Cliopatria, CC BY 4.0, prepared by tools/build-polities.py)
// No dependency. Usage:
//   node tools/build-regions.mjs                          downloads the sources
//   node tools/build-regions.mjs <file.geojson> [folder]  reads local copies: Natural Earth, and the folder of the HistoGIS files
// Format of a country file: {"f":[{"n":["local","fr","de","it","es","pt","nl"] and, in Haiti, "ht","c":"FR-57","k":[lon,lat],"a":area,"p":[rings]}]}
// Format of hist.json: {"langs":[...],"r":[{"y0","y1","d":[from,to] of the whole run when the outline changed (to = 0: still today),"n":[names in
//   langs, or one name for all],"k":[lon,lat],"a":area,"v":2 for a part of another region,"h":colour,"fill":[rings],"c":"FR-67 ..." for a union of
//   today's subdivisions, with "line":[lines] when its border is not the fill itself,"q":1 approximate outline,"e":1 first year approximate, 2 last, 3 both}]}
// Rings use the encoding of world.json and hist/<year>.json (hundredths of a degree, delta-encoded).
import {readFileSync, writeFileSync, mkdirSync, rmSync} from 'node:fs';

const SRC = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';
const HISTOGIS = 'https://raw.githubusercontent.com/acdh-oeaw/histogis-data/master/single_files/';
const text = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(SRC)).text();
const feats = JSON.parse(text).features;
const out = new URL('../hist/regions/', import.meta.url);
rmSync(out, {recursive: true, force: true}); mkdirSync(out, {recursive: true});

// Douglas-Peucker in degrees
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1; const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) { const [x, y] = pts[i]; let t = L ? ((x - x1) * dx + (y - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const ex = x1 + t * dx - x, ey = y1 + t * dy - y, d = ex * ex + ey * ey; if (d > md) { md = d; mi = i; } }
    if (mi > 0 && md > tol * tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return a / 2; };
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
function labelPoint(r) {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; x += (r[j][0] + r[i][0]) * f; y += (r[j][1] + r[i][1]) * f; }
  const c = a ? [x / (3 * a), y / (3 * a)] : r[0]; if (inside(c, r)) return c;
  const xs = []; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > c[1]) !== (r[j][1] > c[1])) xs.push((r[j][0] - r[i][0]) * (c[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]);
  xs.sort((p, q) => p - q); let best = null; for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]];
  return best ? [(best[0] + best[1]) / 2, c[1]] : c;
}
const enc = ring => { const flat = []; let px = 0, py = 0; for (const [x, y] of ring) { const X = Math.round(x * 100), Y = Math.round(y * 100); if (flat.length && X === px && Y === py) continue; flat.push(X - px, Y - py); px = X; py = Y; } return flat; };
const polys = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const clean = s => String(s || '').replace(/^(Département|Kanton|Provinz|Region|Woiwodschaft|Bezirk|Distrikt|Gouvernement|Grafschaft) /, '').trim();
const TOL = 0.015;
// The departments of Haiti in Haitian Creole (GeoNames); elsewhere the page shows the French name.
const CREOLE = {'HT-AR': 'Latibonit', 'HT-CE': 'Sant', 'HT-GA': 'Grandans', 'HT-ND': 'Nò', 'HT-NE': 'Nòdès', 'HT-NI': 'Nip', 'HT-NO': 'Nòdwès', 'HT-OU': 'Lwès', 'HT-SD': 'Sid', 'HT-SE': 'Sidès'};

const byCC = new Map(), byCode = new Map();
for (const f of feats) {
  const p = f.properties, cc = p.iso_a2; byCode.set(p.iso_3166_2, f);
  if (!/^[A-Z]{2}$/.test(cc || '')) continue;
  const rings = []; let big = null, bigA = 0;
  for (const poly of polys(f.geometry)) poly.forEach((ring, ri) => {
    const s = simplify(ring, TOL); if (s.length < 4) return; const a = Math.abs(area(s)); if (a < 1e-4) return;
    if (ri === 0 && a > bigA) { bigA = a; big = s; } rings.push(enc(s));
  });
  if (!rings.length || !big) continue;
  const k = labelPoint(big), n = [p.name, ...['fr', 'de', 'it', 'es', 'pt', 'nl'].map(l => clean(p['name_' + l]))].map(x => clean(x) || clean(p.name));
  if (CREOLE[p.iso_3166_2]) n.push(CREOLE[p.iso_3166_2]);
  (byCC.get(cc) || byCC.set(cc, []).get(cc)).push({n, c: p.iso_3166_2, k: [+k[0].toFixed(2), +k[1].toFixed(2)], a: +bigA.toFixed(2), p: rings, box: polys(f.geometry).flat(2)});
}
const index = {};
let total = 0;
for (const [cc, list] of [...byCC].sort()) {
  if (list.length < 2) continue;  // a country with a single subdivision has nothing to show
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90;
  for (const r of list) { for (const [x, y] of r.box) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } delete r.box; }
  const json = JSON.stringify({f: list}); writeFileSync(new URL(cc + '.json', out), json); total += json.length;
  index[cc] = [+x0.toFixed(1), +y0.toFixed(1), +x1.toFixed(1), +y1.toFixed(1)];
}
writeFileSync(new URL('index.json', out), JSON.stringify(index));

// Historical regions (tools/hist-regions.txt). Three kinds of outline:
// - today's subdivisions: the fill is their rings, the line keeps only the edges that are not shared by two members;
// - histogis:<file> and unit:<id>: one outline, used for both (no `line` in the result, no `c`). Neighbours share many border points: a point
//   where several outlines meet is always kept, so that two neighbours are simplified the same way between two such points.
const units = new Map(JSON.parse(readFileSync(new URL('hist-units.geojson', import.meta.url), 'utf8')).features.map(f => [f.id, f.geometry]));
const outline = async spec => {
  const [kind, id] = spec.split(':');
  if (kind === 'unit') { if (!units.has(id)) throw new Error('unknown unit ' + id); return units.get(id); }
  const f = process.argv[3] ? readFileSync(process.argv[3] + '/' + id + '.geojson', 'utf8') : await (await fetch(HISTOGIS + id + '.geojson')).text();
  return JSON.parse(f).geometry;
};
const pick = code => { const found = !code.endsWith('*') ? [byCode.get(code)] : code === 'GB-NIR-*' ? feats.filter(f => f.properties.geonunit === 'Northern Ireland') : feats.filter(f => f.properties.iso_a2 === code.slice(0, 2)); if (!found.length || !found[0]) throw new Error('unknown subdivision ' + code); return found; };
const polities = new Map(); for (const f of JSON.parse(readFileSync(new URL('hist-polities.geojson', import.meta.url), 'utf8')).features) (polities.get(f.id) || polities.set(f.id, []).get(f.id)).push(f);
const OPEN = 9999, years = s => { const m = /^(≈?)(\d*)(?:\((≈?)(\d*)\))?$/.exec(s); if (!m) throw new Error('hist-regions.txt: bad year ' + s); const far = m[4] !== undefined; return {draw: m[2] ? +m[2] : OPEN, show: far ? (m[4] ? +m[4] : OPEN) : m[2] ? +m[2] : OPEN, about: !!(far ? m[3] : m[1]), raw: m[2]}; };
const powers = new Map(), AREAS = ['eu', 'am', 'af', 'as', 'oc'];
const rows = []; let last = null, colour = '', place = 'eu';
for (const line of readFileSync(new URL('hist-regions.txt', import.meta.url), 'utf8').split('\n')) {
  if (line.startsWith('>')) { place = line.slice(1).trim(); if (!AREAS.includes(place)) throw new Error('hist-regions.txt: unknown part of the world ' + place); colour = ''; continue; }
  if (line.startsWith('[')) { colour = line.slice(line.lastIndexOf(']') + 1).trim(); continue; }
  if (!line.trim() || line.startsWith('#')) continue;
  const c = line.split('|').map(x => x.trim());
  if (line.startsWith('@')) { if (c.length !== 11) throw new Error('hist-regions.txt: bad line: ' + line); powers.set(c[0].slice(1), {map: c[1], n: c.slice(2)}); continue; }
  const same = c.length === 5 && c[4] === '='; if (c.length !== 5 && c.length !== 13) throw new Error('hist-regions.txt: bad line: ' + line);
  const from = years(c[0]), to = years(c[1]), [v, own] = c[2].split('@'), spec = c[3], power = own ? powers.get(own) : null, clio = spec.startsWith('clio:');
  if (own && !power) throw new Error('hist-regions.txt: unknown state in ' + line);
  const r = {y0: from.draw, y1: to.draw, d: [from.show, to.show], e: from.about + 2 * to.about, v: +v, spec, place, colour: power ? power.map : v === '1' && (spec.includes(':') || place !== 'eu') ? colour : ''};
  if (!(r.y0 <= r.y1) || !(r.v === 1 || r.v === 2)) throw new Error('hist-regions.txt: bad years or level: ' + line);
  if (same && !last) throw new Error('hist-regions.txt: "=" out of order: ' + line);
  if (same) { r.n = last[0].n; if (last.at(-1).y1 >= r.y0) throw new Error('hist-regions.txt: "=" out of order: ' + line); if (last.at(-1).y1 + 1 === r.y0) last.push(r); else last = [r]; }  // a gap: the same names, another run
  else { r.n = c.length === 5 ? [c[4]] : c.slice(4); if (power) r.n = power.n.map((p, i) => `${r.n[i] || r.n[0]} (${p})`); if (new Set(r.n).size === 1) r.n = [r.n[0]]; last = [r]; }
  r.run = last;
  if (!clio) { r.geo = spec.includes(':') ? await outline(spec) : null; rows.push(r); continue; }
  const parts = polities.get(`${from.raw}|${to.raw}|${spec}`); if (!parts) throw new Error('run tools/build-polities.py: no outline for ' + line);
  last.pop(); for (const f of parts) { const p = {...r, y0: f.properties.y0, y1: f.properties.y1, geo: f.geometry, q: 1, run: last}; last.push(p); rows.push(p); }
}
const key = ([x, y]) => Math.round(x * 1e5) + ',' + Math.round(y * 1e5), near4 = ([x, y]) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4);
const beside = new Map();  // border point -> the points next to it, over all outlines: more than two = a junction
for (const r of rows) if (r.geo && !r.q) for (const poly of polys(r.geo)) for (const ring of poly) for (let i = 0; i + 1 < ring.length; i++) { const a = near4(ring[i]), b = near4(ring[i + 1]); if (a === b) continue; for (const [p, q] of [[a, b], [b, a]]) (beside.get(p) || beside.set(p, new Set()).get(p)).add(q); }
function simplifyRing(ring) {  // cut at the junctions, simplify each piece from the same end whatever the direction, join again
  const pts = ring.slice(0, -1), cuts = pts.map((p, i) => i).filter(i => beside.get(near4(pts[i]))?.size > 2);
  if (!cuts.length) { let m = 0; pts.forEach((p, i) => { if (p[0] < pts[m][0] || (p[0] === pts[m][0] && p[1] < pts[m][1])) m = i; }); cuts.push(m); }
  const res = [];
  cuts.forEach((from, n) => {
    const to = cuts[(n + 1) % cuts.length], arc = [pts[from]]; let i = from; do { i = (i + 1) % pts.length; arc.push(pts[i]); } while (i !== to);
    if (arc.length === pts.length + 1) { let far = 0, d = -1; arc.forEach((p, k) => { const e = Math.hypot(p[0] - arc[0][0], p[1] - arc[0][1]); if (e > d) { d = e; far = k; } }); res.push(...simplify(arc.slice(0, far + 1), TOL).slice(0, -1), ...simplify(arc.slice(far), TOL).slice(0, -1)); return; }
    const back = key(arc[0]) > key(arc.at(-1)), s = back ? simplify(arc.slice().reverse(), TOL).reverse() : simplify(arc, TOL); res.push(...s.slice(0, -1));
  });
  return res.length < 3 ? [] : [...res, res[0]];
}
// Colours (0 to 5, the classes of hist/<year>.json): the one the state has on the maps of the time, unless a larger neighbour already has it.
const hash = n => { let k = 0; for (const ch of n) k = (k * 31 + ch.charCodeAt(0)) >>> 0; return k % 6; };
const runs = [...new Set(rows.filter(r => r.colour).map(r => r.run))].map(run => {
  const cells = new Set(); let a = 0;
  for (const r of run) for (const poly of r.geo ? polys(r.geo) : r.spec.split(/\s+/).flatMap(pick).flatMap(f => polys(f.geometry))) { a = Math.max(a, Math.abs(area(poly[0]))); for (const ring of poly) for (const [x, y] of ring) cells.add(Math.round(x * 20) + ',' + Math.round(y * 20)); }
  return {run, cells, a, name: run[0].colour === 'own' ? run[0].n[0] : run[0].colour, fixed: run[0].colour !== 'own'};
}).sort((p, q) => q.fixed - p.fixed || q.a - p.a);
runs.forEach((p, i) => {
  const cost = Array(6).fill(0);
  if (!p.fixed) for (const q of runs.slice(0, i)) { if (q.run[0].place !== p.run[0].place || q.run[0].y0 > p.run.at(-1).y1 || p.run[0].y0 > q.run.at(-1).y1) continue; let n = 0; for (const c of p.cells) if (q.cells.has(c)) n++; if (n > 2) cost[q.k] += n; }
  const h = hash(p.name); p.k = cost[h] ? cost.indexOf(Math.min(...cost)) : h; for (const r of p.run) r.k = p.k;
});
const H = Object.fromEntries(AREAS.map(a => [a, []]));
const span = specs => { let a = 0; for (const f of specs) for (const p of polys(f.geometry)) a += Math.abs(area(p[0])); return a; };
for (const r of rows) {
  const parts = r.geo ? null : r.spec.split(/\s+/).flatMap(pick), size = parts ? span(parts) : 0;
  const tol = r.place === 'eu' || r.q ? TOL : size > 5 ? 0.03 : size > 0.3 ? TOL : 0.004, min = r.place === 'eu' ? 2e-4 : Math.min(2e-4, size / 500);
  let fill = [], lines = [], big = null, bigA = 0, sum = 0;
  const take = (s, ri) => { const a = s.length >= 4 ? Math.abs(area(s)) : 0; if (a < min) return; const e = enc(s); if (e.length < 8) return; fill.push(e); sum += ri ? -a : a; if (ri === 0 && a > bigA) { bigA = a; big = s; } };
  if (r.q) { for (const poly of polys(r.geo)) poly.forEach(take); }
  else if (r.geo) { for (const poly of polys(r.geo)) poly.forEach((ring, ri) => take(simplifyRing(ring), ri)); }
  else {
    const seg = new Map(); let shut = true;
    for (const f of parts) for (const poly of polys(f.geometry)) poly.forEach((ring, ri) => {
      take(simplify(ring, tol), ri);
      for (let i = 0; i + 1 < ring.length; i++) { const a = key(ring[i]), b = key(ring[i + 1]), k = a < b ? a + '|' + b : b + '|' + a; seg.set(k, seg.has(k) ? null : [ring[i], ring[i + 1]]); }
    });
    // chain the remaining edges into lines, then simplify them
    const next = new Map(); for (const s of seg.values()) if (s) { for (const [p, q] of [[s[0], s[1]], [s[1], s[0]]]) (next.get(key(p)) || next.set(key(p), []).get(key(p))).push(q); }
    const used = new Set();
    for (const [k0, outs] of next) for (const q0 of outs) {
      const e0 = k0 < key(q0) ? k0 + '|' + key(q0) : key(q0) + '|' + k0; if (used.has(e0)) continue; used.add(e0);
      const pts = [k0.split(',').map(v => +v / 1e5), q0]; let cur = q0;
      for (;;) { const nx = (next.get(key(cur)) || []).find(q => { const e = key(cur) < key(q) ? key(cur) + '|' + key(q) : key(q) + '|' + key(cur); return !used.has(e); }); if (!nx) break; const e = key(cur) < key(nx) ? key(cur) + '|' + key(nx) : key(nx) + '|' + key(cur); used.add(e); pts.push(nx); cur = nx; }
      const closed = key(pts[0]) === key(pts.at(-1)), h = pts.length >> 1, s = closed ? [...simplify(pts.slice(0, h + 1), tol).slice(0, -1), ...simplify(pts.slice(h), tol)] : simplify(pts, tol);
      if (!closed) shut = false; if (s.length >= 2) lines.push(s);
    }
    // elsewhere than in Europe (whole countries, islands), the border alone is enough: it is filled and drawn
    if (r.place !== 'eu' && shut) { const all = lines.filter(s => Math.abs(area(s)) >= min && enc(s).length >= 8); if (all.length) { fill = all.map(enc); lines = []; big = null; bigA = 0; for (const s of all) { const a = Math.abs(area(s)); if (a > bigA) { bigA = a; big = s; } } } }
    lines = lines.map(enc);
    if (!big) { // atolls smaller than the grid of the map: a dot of land
      const p = polys(parts.reduce((m, f) => span([f]) > span([m]) ? f : m).geometry).reduce((m, q) => Math.abs(area(q[0])) > Math.abs(area(m[0])) ? q : m)[0][0], u = 0.01;
      big = [[p[0] - u, p[1]], [p[0], p[1] + u], [p[0] + u, p[1]], [p[0], p[1] - u], [p[0] - u, p[1]]]; fill = [enc(big)]; lines = []; sum = 2 * u * u;
    }
  }
  if (!big) throw new Error('nothing left of ' + r.spec);
  const k = labelPoint(big), o = {y0: r.y0, y1: r.y1, n: r.n, k: [+k[0].toFixed(2), +k[1].toFixed(2)], a: +sum.toFixed(r.place !== 'eu' && sum < 0.1 ? 4 : 2), fill};
  const d = [r.run[0].d[0], r.run.at(-1).d[1]]; if (r.run.length > 1 || d[0] !== r.y0 || d[1] !== r.y1 || d[1] === OPEN) o.d = [d[0], d[1] === OPEN ? 0 : d[1]];
  if (r.e) o.e = r.e;
  if (r.v > 1) o.v = r.v;
  if (r.k !== undefined) o.h = r.k;
  if (r.q) o.q = 1;
  if (!r.geo) { o.c = r.spec; if (lines.length) o.line = lines; }
  H[r.place].push(o);
}
console.log(`${Object.keys(index).length} countries, ${Math.round(total / 1024)} KB`);
for (const a of AREAS) {
  const json = JSON.stringify({langs: ['en', 'fr', 'de', 'it', 'es', 'pt', 'nl', 'lb', 'ht'], r: H[a]});
  writeFileSync(new URL(a === 'eu' ? 'hist.json' : `hist-${a}.json`, out), json); console.log(`${a}: ${H[a].length} dated outlines of historical regions, ${Math.round(json.length / 1024)} KB`);
}
