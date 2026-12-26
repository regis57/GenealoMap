# Builds tools/hist-units.geojson: outlines that tools/build-regions.mjs cannot compose itself, because their parts do not share exactly the
# same border points. Needs Python and shapely, only when a unit changes; the result is kept in the repository.
#   python3 tools/build-units.py <concelhos.json> <folder of the HistoGIS files>
# - Portugal, provinces of 1936 (Decreto-Lei 27 424): unions of municipalities of the Carta Administrativa Oficial de Portugal (CAOP 2025,
#   Direcao-Geral do Territorio, CC BY 4.0), as simplified in github.com/bernardopaulino/portugal-agora, public/geo/concelhos.json.
# - Bavaria from 1867: union of its eight districts in HistoGIS (CC BY 4.0).
import json, sys
from shapely.geometry import shape, mapping, Polygon, MultiPolygon
from shapely.ops import unary_union

muni = [(f['properties']['district'], f['properties']['name'], shape(f['geometry']).buffer(0)) for f in json.load(open(sys.argv[1], encoding='utf8'))['features']]
D = {}
for d, n, g in muni: D.setdefault(d, {})[n] = g
islands = {'madeira', 'acores'}
whole = lambda d: {(d, n) for n in D[d]}
some = lambda d, names: {(d, n) for n in names.split(', ')}
out_of = {  # municipalities that did not belong to the province of the rest of their district
  'tras-os-montes': some('viseu', 'Armamar, Lamego, São João da Pesqueira, Tabuaço') | some('guarda', 'Vila Nova de Foz Côa'),
  'douro-litoral': some('aveiro', 'Arouca, Castelo de Paiva, Espinho, Santa Maria da Feira') | some('viseu', 'Cinfães, Resende'),
  'beira-alta': some('coimbra', 'Oliveira do Hospital, Tábua'),
  'beira-baixa': some('coimbra', 'Pampilhosa da Serra') | some('santarem', 'Mação'),
  'beira-litoral': some('leiria', 'Alvaiázere, Ansião, Batalha, Castanheira de Pêra, Figueiró dos Vinhos, Leiria, Pedrógão Grande, Pombal') | some('santarem', 'Ourém'),
  'ribatejo': some('lisboa', 'Azambuja, Vila Franca de Xira') | some('portalegre', 'Ponte de Sor'),
  'baixo-alentejo': some('setubal', 'Alcácer do Sal, Grândola, Santiago do Cacém, Sines'),
}
rest = {'minho': ['braga', 'viana-do-castelo'], 'tras-os-montes': ['vila-real', 'braganca'], 'douro-litoral': ['porto'], 'beira-litoral': ['aveiro', 'coimbra'],
        'beira-alta': ['viseu', 'guarda'], 'beira-baixa': ['castelo-branco'], 'ribatejo': ['santarem'], 'estremadura': ['lisboa', 'leiria', 'setubal'],
        'alto-alentejo': ['evora', 'portalegre'], 'baixo-alentejo': ['beja'], 'algarve': ['faro']}
moved = set().union(*out_of.values())
prov = {p: (set().union(*(whole(d) for d in ds)) - moved) | out_of.get(p, set()) for p, ds in rest.items()}
allm = [m for p in prov.values() for m in p]
# totals given by Infopedia and others: Beira Litoral 38, Beira Alta 33, Tras-os-Montes 31, Estremadura 31 with the two municipalities made since, Baixo Alentejo 18
assert [len(prov[p]) for p in ('beira-litoral', 'beira-alta', 'tras-os-montes', 'estremadura', 'baixo-alentejo')] == [38, 33, 31, 31, 18]
assert len(allm) == len(set(allm)) == sum(len(v) for d, v in D.items() if d not in islands), 'every mainland municipality belongs to one province'

def dissolve(shapes, gap):
    u = unary_union([s.buffer(gap, join_style=2) for s in shapes]).buffer(-gap, join_style=2)
    ps = [u] if isinstance(u, Polygon) else list(u.geoms)
    keep = [Polygon(p.exterior, [r for r in p.interiors if Polygon(r).area > 3e-4]) for p in ps if p.area > 1e-4]
    return MultiPolygon(keep)

feats = []
def add(i, g, src):
    m = mapping(g); r = lambda c: [[[round(x, 4), round(y, 4)] for x, y in ring] for ring in c]
    feats.append({'type': 'Feature', 'id': i, 'properties': {'source': src}, 'geometry': {'type': 'MultiPolygon', 'coordinates': [r(p) for p in m['coordinates']]}})
for p, ms in prov.items():
    print(p, len(ms)); add('PT-' + p, dissolve([D[d][n] for d, n in ms], .002), 'CAOP 2025, Direcao-Geral do Territorio, CC BY 4.0')
B = ['oberbayern__1880-01-01_1910-12-31', 'niederbayern__1880-01-01_1919-12-31', 'pfalz__1838-01-01_1919-12-31', 'oberpfalz-und-regensburg__1880-01-01_1894-12-31', 'oberfranken__1838-01-01_1919-12-31',
     'mittelfranken__1880-01-01_1894-12-31', 'unterfranken-und-aschaffenburg__1867-01-01_1919-12-31', 'schwaben-und-neuburg__1880-01-01_1910-12-31']
add('bavaria-1867', dissolve([shape(json.load(open(f'{sys.argv[2]}/{b}.geojson', encoding='utf8'))['geometry']).buffer(0) for b in B], .003), 'HistoGIS, CC BY 4.0')
json.dump({'type': 'FeatureCollection', 'features': feats}, open(__file__.replace('build-units.py', 'hist-units.geojson'), 'w', encoding='utf8'), separators=(',', ':'))
