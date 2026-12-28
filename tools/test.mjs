// Tests for index.html, run by CI after check.mjs. No dependency: `node tools/test.mjs`.
// The page's own script is loaded in a sandbox with a stand-in for the browser, then questioned:
//   1. every language has every interface text and every kinship term;
//   2. kinship titles match tools/kinship-expected.txt in all languages (rule: kinship must be true).
//      After a deliberate change of vocabulary, review the difference and run `node tools/test.mjs --update`;
//   3. blood relationships are consistent both ways on a fictional family, marriage never replaces blood;
//   4. dates, tables and the published-tree mode (living people hidden) behave as documented;
//   5. the faults found by the review of December 2026 do not come back;
//   6. adoptive parents are named as such, in every format, and never take the place of blood;
//   7. a file written to freeze the page does not;
//   8. the signature a tool pastes under a pull request is removed, and nothing else (tools/pr-footer.mjs).
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
import {withoutFooter} from './pr-footer.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = /<script>([\s\S]*?)<\/script>/.exec(html)[1];

// A stand-in that accepts anything: enough for the page to start without a screen.
const blank = new Proxy(function () {}, {
  get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : blank,
  apply: () => blank, construct: () => blank, set: () => true,
});
const els = new Map();
const el = sel => { if (!els.has(sel)) { const own = {}; els.set(sel, new Proxy(function () {}, { get: (t, k) => k in own ? own[k] : blank[k] ?? blank, set: (t, k, v) => { own[k] = v; return true; }, apply: () => blank })); } return els.get(sel); };
function sandbox(search) {
  els.clear();
  const ctx = {
    document: {querySelector: el, querySelectorAll: () => [], documentElement: el(':root'), createElement: () => blank, addEventListener() {}, body: blank, activeElement: null},
    window: {addEventListener() {}, devicePixelRatio: 1}, location: {search: search || '', hash: ''}, navigator: {language: 'en'},
    localStorage: {getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0},
    matchMedia: () => ({matches: false, addEventListener() {}}), getComputedStyle: () => ({getPropertyValue: () => ''}),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, MutationObserver: class { observe() {} }, Path2D: class { addPath() {} moveTo() {} lineTo() {} closePath() {} }, Image: class {},
    fetch: () => Promise.reject(new Error('no network in tests')), performance, URLSearchParams, URL, Intl, TextDecoder, Blob, console, setTimeout, Promise,
  };
  ctx.globalThis = ctx;
  el('#anon').checked = false; el('#tint').value = ''; el('#route').value = 'person'; el('#tpl').value = ''; el('#speed').value = '6'; el('#speed').options = [];
  el('#follow').checked = false; el('#lines').checked = false; el('#shLiving').checked = true;
  vm.runInNewContext(script + '\n;globalThis.T={S,proofsOf,linkify,countryCode,loose,gazAdd,resolvePlaces,gwToGed,degOf,treeEra,wholeTree,treeHtml,fanSvg,tree,L,LANGS,KIN,term,kin,titleOf,blood,loadGed,SAMPLE,parseDate,csvDate,csvToGed,decodeText,coord,town,lifeTxt,dispName,refSosa,locAt,share,byAd,parentsOf,pairOf,rowsToGed,yearData,routeOf,tint,histYear,pub,P,forgetCountries:()=>{ccNames=null},setLang:l=>{LANG=l;S.kinCache.clear()}};', ctx);
  return ctx.T;
}

const T = sandbox('');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };
const eq = (a, b, msg) => ok(a === b, `${msg}: got "${a}", expected "${b}"`);
const langs = Object.keys(T.LANGS);

// 1. completeness
for (const l of langs) {
  ok(T.L[l], `L has no entry for ${l}`); ok(T.KIN[l], `KIN has no entry for ${l}`);
  if (!T.L[l] || !T.KIN[l]) continue;
  for (const k of Object.keys(T.L.en)) ok(T.L[l][k] != null, `L.${l}.${k} is missing`);
  for (const k of Object.keys(T.L[l])) ok(T.L.en[k] != null, `L.${l}.${k} exists but not in English`);
  ok(T.L[l].cats.length === 10, `L.${l}.cats must have 10 entries`);
  for (const k of Object.keys(T.L.en.ev)) ok(T.L[l].ev[k], `L.${l}.ev.${k} is missing`);
  for (const k of ['anc', 'desc', 'sib', 'uncle', 'nephew', 'cousin', 'older', 'younger', 'title', 'spouse', 'stepParent', 'childIn', 'sibIn', 'parentIn', 'byMarriage', 'spouseOf', 'spouseSide', 'also', 'adop', 'byAdop', 'self', 'none', 'sosa'])
    ok(T.KIN[l][k] != null, `KIN.${l}.${k} is missing`);
  for (const k of Object.keys(T.L.en)) if (typeof T.L.en[k] === 'string') {
    const want = (T.L.en[k].match(/\{\d\}/g) || []).sort().join(), got = (T.L[l][k].match(/\{\d\}/g) || []).sort().join();
    ok([...new Set(want.split(','))].join() === [...new Set(got.split(','))].join(), `L.${l}.${k} does not use the same {n} slots as English`);
    ok(T.L.en[k].includes('|') === T.L[l][k].includes('|'), `L.${l}.${k}: singular|plural form differs from English`);
  }
}

// 2. kinship titles, all languages. du = generations from the reference person up to the common ancestor, dx = from the other person.
const cases = [];
for (const [du, dx] of [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [9, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 9], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [8, 1], [1, 2], [1, 3], [1, 4], [1, 6], [2, 2], [3, 3], [4, 4], [6, 6], [3, 2], [4, 2], [4, 3], [2, 3], [2, 4], [3, 4]])
  for (const sex of ['M', 'F']) cases.push([du, dx, sex, {aSex: 'F', cSex: 'F', upSex: 'M', half: false}]);
cases.push([2, 0, 'U', undefined], [1, 1, 'M', {aSex: 'U', cSex: 'U', upSex: 'U', half: true}], [1, 1, 'F', {aSex: 'U', cSex: 'U', upSex: 'U', half: true}], [3, 2, 'M', {aSex: 'M', cSex: 'U', upSex: 'M'}], [3, 2, 'F', {aSex: 'U', cSex: 'U', upSex: 'U'}], [2, 3, 'M', {aSex: 'U', cSex: 'M', upSex: 'U'}]);
const lines = [];
for (const l of langs) {
  T.setLang(l); const K = T.KIN[l];
  for (const [du, dx, sex, c] of cases) lines.push(`${l} ${du}/${dx} ${sex}${c && c.half ? ' half' : ''}${c ? ' ' + c.aSex + c.cSex : ''} = ${T.term(du, dx, sex, c)}`);
  for (const s of ['M', 'F']) lines.push(`${l} spouse ${s} = ${K.spouse(s)}`, `${l} step-parent ${s} = ${K.stepParent(s)}`, `${l} child-in-law ${s} = ${K.childIn(s)}`, `${l} sibling-in-law ${s} = ${K.sibIn(s)}`, `${l} parent-in-law ${s} = ${K.parentIn(s)}`,
    `${l} uncle by marriage ${s} = ${K.byMarriage(T.term(2, 1, s), s, T.term(2, 1, s === 'M' ? 'F' : 'M'), s === 'M' ? 'F' : 'M')}`);
  for (const s of ['M', 'F', 'U']) lines.push(`${l} adoptive parent ${s} = ${K.title(K.adop(T.term(1, 0, s), s, false), 'Camille')}`, `${l} adopted child ${s} = ${K.title(K.adop(T.term(0, 1, s), s, true), 'Camille')}`, `${l} adoptive sibling ${s} = ${K.title(K.adop(T.term(1, 1, s), s, false), 'Camille')}`);
  lines.push(`${l} by adoption = ${T.byAd({ad: true, s: 2, du: 2, dx: 0}, K.title(T.term(2, 0, 'M'), 'Camille'))}`);
  lines.push(`${l} title = ${K.title(T.term(2, 0, 'F'), 'Camille')}`, `${l} spouse of = ${K.spouseOf('F', 'Julien VERNHET', T.term(2, 1, 'M'))}`, `${l} spouse side = ${K.spouseSide(T.term(2, 2, 'F'), 'Rose MALAVAL')}`,
    `${l} also = ${K.also(K.spouse('F'), T.term(2, 2, 'F'))}`, `${l} self = ${K.self}`, `${l} none = ${K.none}`, `${l} sosa = ${K.sosa(12)}`);
}
const goldFile = new URL('kinship-expected.txt', import.meta.url);
const head = '# Expected kinship titles, checked by tools/test.mjs. Each line: language, generations up from the reference person / up from the other person,\n# sex of the other person, context = title. Review any change by hand before running: node tools/test.mjs --update\n';
if (process.argv.includes('--update') || !existsSync(goldFile)) { writeFileSync(goldFile, head + lines.join('\n') + '\n'); console.log(`kinship-expected.txt written (${lines.length} titles)`); }
else {
  const gold = readFileSync(goldFile, 'utf8').split('\n').filter(x => x && !x.startsWith('#'));
  const have = new Map(lines.map(x => [x.slice(0, x.indexOf(' = ')), x]));
  for (const g of gold) { const k = g.slice(0, g.indexOf(' = ')); if (!have.has(k)) errors.push(`kinship: case no longer produced: ${k}`); else if (have.get(k) !== g) errors.push(`kinship changed: expected "${g}" but the page gives "${have.get(k).slice(k.length + 3)}"`); have.delete(k); }
  for (const k of have.keys()) errors.push(`kinship: new case not in kinship-expected.txt: ${k} (run --update after review)`);
}

// 3. a fictional family: grandparents G1+G2, children A (m. X) and B (m. Y), cousins C (of A) and D (of B) who marry each other and have E; H is A's half-brother.
const fam = `0 HEAD
0 @G1@ INDI
1 NAME Jean /Test/
1 SEX M
1 BIRT
2 DATE 1800
1 DEAT
2 DATE 1870
1 FAMS @F0@
1 FAMS @F9@
0 @G2@ INDI
1 NAME Marie /Essai/
1 SEX F
1 BIRT
2 DATE 1802
1 DEAT
2 DATE 1860
1 FAMS @F0@
0 @G3@ INDI
1 NAME Anne /Autre/
1 SEX F
1 BIRT
2 DATE 1805
1 DEAT
2 DATE 1880
1 FAMS @F9@
0 @A@ INDI
1 NAME Paul /Test/
1 SEX M
1 BIRT
2 DATE 1825
1 DEAT
2 DATE 1890
1 FAMC @F0@
1 FAMS @F1@
0 @X@ INDI
1 NAME Lise /Dehors/
1 SEX F
1 BIRT
2 DATE 1828
1 DEAT
2 DATE 1895
1 FAMS @F1@
1 FAMC @FX@
0 @XP@ INDI
1 NAME Marc /Dehors/
1 SEX M
1 BIRT
2 DATE 1795
1 DEAT
2 DATE 1860
1 FAMS @FX@
1 FAMC @FXG@
0 @XB@ INDI
1 NAME Remi /Dehors/
1 SEX M
1 BIRT
2 DATE 1830
1 DEAT
2 DATE 1890
1 FAMC @FX@
0 @XG@ INDI
1 NAME Yves /Dehors/
1 SEX M
1 BIRT
2 DATE 1765
1 DEAT
2 DATE 1830
1 FAMS @FXG@
0 @B@ INDI
1 NAME Rose /Test/
1 SEX F
1 BIRT
2 DATE 1827
1 DEAT
2 DATE 1899
1 FAMC @F0@
1 FAMS @F2@
0 @Y@ INDI
1 NAME Louis /Venu/
1 SEX M
1 BIRT
2 DATE 1824
1 DEAT
2 DATE 1888
1 FAMS @F2@
0 @H@ INDI
1 NAME Luc /Test/
1 SEX M
1 BIRT
2 DATE 1840
1 DEAT
2 DATE 1900
1 FAMC @F9@
0 @C@ INDI
1 NAME Henri /Test/
1 SEX M
1 BIRT
2 DATE 1850
1 DEAT
2 DATE 1920
1 FAMC @F1@
1 FAMS @F3@
0 @D@ INDI
1 NAME Jeanne /Venu/
1 SEX F
1 BIRT
2 DATE 1853
1 DEAT
2 DATE 1925
1 FAMC @F2@
1 FAMS @F3@
0 @E@ INDI
1 NAME Zoe /Test/
1 SEX F
1 BIRT
2 DATE 1990
1 FAMC @F3@
0 @FX@ FAM
1 HUSB @XP@
1 CHIL @X@
1 CHIL @XB@
0 @FXG@ FAM
1 HUSB @XG@
1 CHIL @XP@
0 @F0@ FAM
1 HUSB @G1@
1 WIFE @G2@
1 CHIL @A@
1 CHIL @B@
0 @F9@ FAM
1 HUSB @G1@
1 WIFE @G3@
1 CHIL @H@
0 @F1@ FAM
1 HUSB @A@
1 WIFE @X@
1 CHIL @C@
0 @F2@ FAM
1 HUSB @Y@
1 WIFE @B@
1 CHIL @D@
0 @F3@ FAM
1 HUSB @C@
1 WIFE @D@
1 CHIL @E@
0 TRLR`;
T.loadGed(fam, 'test', false); T.setLang('fr');
const lab = (a, b) => T.kin(a, b).label;
eq(lab('@C@', '@G1@'), 'grand-père', 'grandfather');
eq(lab('@A@', '@B@'), 'sœur', 'sister');
eq(lab('@A@', '@H@'), 'demi-frère', 'half-brother');
eq(lab('@C@', '@B@'), 'tante', 'aunt');
eq(lab('@B@', '@C@'), 'neveu', 'nephew');
eq(lab('@C@', '@D@'), 'épouse (et cousine germaine)', 'wife who is also a first cousin: blood is kept, marriage is added');
eq(T.kin('@C@', '@D@').cat, 'blood', 'a spouse who is a cousin stays a blood relative');
eq(lab('@C@', '@Y@'), 'oncle par alliance', 'uncle by marriage');
eq(T.kin('@C@', '@Y@').cat, 'ally', 'an uncle by marriage is not a blood relative');
eq(lab('@A@', '@X@'), 'épouse', 'wife');
eq(lab('@X@', '@G1@'), 'beau-père', 'father-in-law');
eq(lab('@G1@', '@X@'), 'belle-fille', 'daughter-in-law');
eq(lab('@X@', '@B@'), 'belle-sœur', 'sister-in-law');
eq(lab('@E@', '@H@'), 'grand-oncle', 'great-uncle (half-brother of a grandparent)');
eq(lab('@X@', '@G3@'), 'sans lien de parenté connu', 'no invented relationship');
// relatives of the spouse of a blood relative: named through that relative, never left as "no known relationship"
eq(lab('@G1@', '@X@'), 'belle-fille', 'daughter-in-law');
eq(lab('@G1@', '@XP@'), 'beau-père de Paul TEST (fils)', 'father of a son\'s wife');
eq(lab('@G1@', '@XB@'), 'beau-frère de Paul TEST (fils)', 'brother of a son\'s wife');
eq(lab('@G1@', '@XG@'), 'grand-père de Lise DEHORS (épouse de Paul TEST (fils))', 'grandfather of a son\'s wife');
eq(T.kin('@G1@', '@XP@').cat, 'ally', 'a relative of a spouse is by marriage, not by blood');
eq(lab('@H@', '@XP@'), 'beau-père de Paul TEST (demi-frère)', 'father-in-law of a half-brother');
// Haitian Creole: the name follows the term without a preposition, before a detail in brackets; a half-brother is named after the shared parent
T.setLang('ht');
eq(lab('@A@', '@H@'), 'frè menm papa', 'ht: half-brother by the father');
for (const [du, dx, sex, c, want] of [[2, 0, 'F', {}, 'grann Camille'], [4, 0, 'M', {}, 'zansèt Camille (4yèm jenerasyon)'], [3, 2, 'M', {aSex: 'M'}, 'kouzen jèmen papa Camille'], [4, 2, 'F', {aSex: 'F'}, 'kouzin jèmèn grann Camille'],
  [5, 1, 'F', {upSex: 'M'}, 'sè yon zansèt Camille (4yèm jenerasyon)'], [2, 6, 'M', {cSex: 'M'}, 'desandan yon kouzen jèmen Camille (4yèm jenerasyon)'], [1, 1, 'F', {half: true, hSex: 'F'}, 'sè menm manman ak Camille'], [1, 1, 'M', {half: true}, 'demi frè Camille']])
  eq(T.KIN.ht.title(T.term(du, dx, sex, {aSex: 'U', cSex: 'U', upSex: 'U', ...c}), 'Camille'), want, 'ht: title with a name');
T.setLang('fr');
eq(lab('@XG@', '@G1@'), 'beau-père de Lise DEHORS (petite-fille)', 'the same link seen from the other family');
const ids = [...T.S.persons.keys()];
for (const a of ids) for (const b of ids) { if (a === b) continue; const x = T.blood(a, b), y = T.blood(b, a); ok(!x === !y, `blood(${a},${b}) and blood(${b},${a}) disagree`); if (x && y) ok(x.du === y.dx && x.dx === y.du, `generations between ${a} and ${b} are not mirrored`); const k = T.kin(a, b); ok(!x || k.cat === 'direct' || k.cat === 'blood', `${a}/${b}: a blood relationship is shown as "${k.cat}"`); ok(x || k.cat === 'ally' || k.cat === 'none', `${a}/${b}: no common ancestor but shown as "${k.cat}"`); }
// lines of the reference person E: father's side through C, mother's side through D; G1 is on both
T.S.ref = '@E@'; els.get('#tint').value = 'branch';
eq(T.tint('@X@'), 'pat', 'paternal line'); eq(T.tint('@A@'), 'both', 'the parents are cousins: their common family is on both lines'); eq(T.tint('@Y@'), 'mat', 'maternal line'); eq(T.tint('@G1@'), 'both', 'ancestor on both lines'); eq(T.tint('@G3@'), 'ally', 'unrelated person');
els.get('#tint').value = '';

// 4. dates, tables, routes, published tree
const d = T.parseDate('ABT 14 MAR 1802'); ok(d && d.y === 1802 && d.m === 3 && d.d === 14 && d.q === '~', 'parseDate ABT 14 MAR 1802');
ok(T.parseDate('BEF 1850').q === '<' && T.parseDate('AFT 1850').q === '>' && T.parseDate('') === null, 'parseDate qualifiers');
eq(T.csvDate('1968-03-14'), '14 MAR 1968', 'csvDate ISO'); eq(T.csvDate('~1802'), 'ABT 1802', 'csvDate about'); eq(['anviwon', 'anvan', 'apre', 'après'].map(w => T.csvDate(w + ' 1802')).join(), 'ABT 1802,BEF 1802,AFT 1802,AFT 1802', 'csvDate words'); eq(T.csvDate('14/03/1968'), '14 MAR 1968', 'csvDate day first');
const ged = T.csvToGed('id;prenom;nom;sexe;naissance_date;pere_id\nP1;Ann;Test;F;1850;P2\nP2;Bob;Test;M;1820;\n');
ok(ged && /0 @P1@ INDI/.test(ged) && /1 FAMC @F1@/.test(ged) && /1 HUSB @P2@/.test(ged), 'CSV table with French headers and semicolons becomes GEDCOM');
ok(T.csvToGed('just some text\nwithout columns') === null, 'a text that is not a table is refused');
ok(T.histYear(1836) === 1815 && T.histYear(1500) === 1500 && T.histYear(1450) === 1400 && T.histYear(700) === 800 && T.histYear(1879) === 1878 && T.histYear(2020) === 0, 'reference date of historical borders');
T.loadGed(T.SAMPLE, 'sample', true);
const r = T.routeOf('@I7@', 'person').map(s => s.y + ' ' + s.k.split(',')[0]).join(' > ');
eq(r, '1871 Florac > 1898 Alès', 'route of a person follows dated, located events');
ok(T.routeOf('@I2@', 'pat')[0].k.startsWith('Florac'), 'route of a paternal line starts with the oldest ancestor');
// tree of contemporaries: follows the year
const era = y => { T.S.year = y; const n = {c: 0}; const h = T.treeEra(T.P('@I1@'), 6, n); return [...h.matchAll(/data-p="([^"]+)"/g)].map(m => m[1]).join(' '); };
eq(era(1936), '@I7@ @I4@ @I6@ @I2@', 'in 1936 the tree starts from the oldest living ancestor and holds the living family only');
eq(era(1880), '@I12@ @I10@ @I7@ @I14@', 'in 1880 it has moved up: a dead parent appears only to link the living brother and sister');
eq(era(2000), '@I4@ @I6@ @I2@ @I1@', 'in 2000 the reference person appears with her living father and aunt');
ok(T.yearData(2000).living.some(p => p.id === '@I1@'), 'a living person is shown in an ordinary tree');
const P2 = sandbox('?file=tree.ged'); P2.pub.on = true; P2.loadGed(P2.SAMPLE, 'tree.ged', false);
ok(P2.P('@I1@').hid === true && !P2.P('@I7@').hid, 'published tree: people presumed living are marked hidden');
ok(!P2.yearData(2000).living.some(p => p.hid), 'published tree: hidden people are not in the year view');
ok(![...P2.S.events.values()].flat().some(e => e.p === '@I1@'), 'published tree: no event of a hidden person in the text version');
ok(!/Camille/.test(P2.titleOf('@I2@').text), 'published tree: the name of a hidden reference person is not used in titles');
// GeneWeb file (fictional Vernhet family): people, families, places, notes and events read
const GW = `encoding: utf-8
gwplus

fam VERNHET Jean ~1802 #bp Florac,_Lozère,_France 1866 #dp Florac,_Lozère,_France +1836 #mp Florac,_Lozère,_France COMBES Marguerite 1809 #bp Mende,_Lozère,_France 1871 #dp Florac,_Lozère,_France
beg
- h Baptiste 1838 #bp Florac,_Lozère,_France 1904 #dp Florac,_Lozère,_France
- f Zélie 1841 #bp Florac,_Lozère,_France 1920 #dp Mende,_Lozère,_France
end

fam VERNHET Baptiste +1867 #mp Florac,_Lozère,_France AGULHON Victoire 1845 1899
beg
- h Firmin 20/1/1871 #bp Florac,_Lozère,_France #occu Mineur 1940 #dp Alès,_Gard,_France
end

notes VERNHET Firmin
beg
Mineur à Alès.
end notes

pevt VERNHET Firmin
#resi 1898 #p Alès,_Gard,_France
end pevt
`;
const gw = T.gwToGed(GW);
ok(/1 NAME Firmin \/VERNHET\//.test(gw) && /2 DATE 20 JAN 1871/.test(gw) && /2 DATE ABT 1802/.test(gw) && /1 RESI\n2 DATE 1898\n2 PLAC Alès, Gard, France/.test(gw) && /1 NOTE Mineur à Alès\./.test(gw) && /1 OCCU Mineur/.test(gw), 'GeneWeb: people, dates, places, notes and events');
T.loadGed(gw, 'test.gw', false);
const byName = n => [...T.S.persons.values()].find(p => p.name === n).id;
eq(T.S.persons.size, 6, 'GeneWeb: six people'); eq(T.S.fams.size, 2, 'GeneWeb: two families');
T.setLang('fr'); eq(T.kin(byName('Firmin VERNHET'), byName('Jean VERNHET')).label, 'grand-père', 'GeneWeb: grandfather link read through two families');
eq(T.kin(byName('Firmin VERNHET'), byName('Zélie VERNHET')).label, 'tante', 'GeneWeb: aunt (child listed between beg and end)');
ok(Math.abs(T.degOf('N44°7\'30"') - 44.125) < 1e-6 && Math.abs(T.degOf('W73.588') + 73.588) < 1e-9 && Math.abs(T.degOf('-3,5') + 3.5) < 1e-9, 'coordinates in degrees-minutes-seconds and decimals');

// old or faulty spellings of places: matched loosely, inside the country only, and always flagged approximate
eq(T.loose('Mallroy'), T.loose('Malroy'), 'loose spelling: doubled letters and y/i'); eq(T.loose('Mets'), T.loose('Metz'), 'loose spelling: silent final letters');
eq(T.loose('Saint-Julien'), T.loose('St Julien'), 'loose spelling: saint / st'); ok(T.loose('Metz') !== T.loose('Nancy'), 'loose spelling keeps different places apart');
T.S.gaz = [['Malroy', 'FR', 49.17, 6.21, 500, ''], ['Thionville', 'FR', 49.36, 6.16, 40000, 'Diedenhofen'], ['Malroy', 'BE', 50.6, 4.4, 300, '']];
T.S.gazIndex = new Map(); T.S.gazGrid = new Map(); T.S.gazLoose = new Map(); T.gazAdd(0);
T.loadGed('0 HEAD\n0 @A@ INDI\n1 NAME Ann /Test/\n1 BIRT\n2 DATE 1850\n2 PLAC Mallroy, Moselle, France\n1 DEAT\n2 DATE 1900\n2 PLAC Diedenhofen, Moselle, France\n0 TRLR', 'loose', false);
T.resolvePlaces();
const Qm = T.S.places.get('Mallroy, Moselle, France'), Qd = T.S.places.get('Diedenhofen, Moselle, France');
ok(Qm && Qm.q === 'approx' && Math.abs(Qm.lat - 49.17) < .01, 'an old spelling is placed, flagged approximate, in its own country');
ok(Qd && Qd.q === 'exact' && Math.abs(Qd.lat - 49.36) < .01, 'an old name listed in the gazetteer is placed exactly');
// the four countries whose names are also kept in their own writing (a hamlet named with its country alone is flagged: nothing in the file confirms it)
T.S.gaz = [['Mtsensk', 'RU', 53.279, 36.58, 47, 'Мценск'], ['Qingdao', 'CN', 36.065, 120.38, 66, '青岛'], ['Akanuma', 'JP', 39.727, 140.141, 0, '赤沼'], ['Lviv', 'UA', 49.838, 24.023, 59, 'Lemberg|Львів'], ['Bake', 'CN', 29.9, 107.02, 1, '八颗'], ['Bake', 'CN', 25, 110, 1, '八颗']];
T.S.gazIndex = new Map(); T.S.gazGrid = new Map(); T.S.gazLoose = new Map(); T.gazAdd(0);
const own = {'Мценск, Россия': [53.279, 'exact'], 'Мценскъ, Россія': [53.279, 'approx'], '赤沼, 日本': [39.727, 'approx'], 'Львів, Україна': [49.838, 'exact'], '大山村, 青岛, 中国': [36.065, 'approx'], '八颗, 中国': [29.9, 'approx']};
T.S.world = [{c: 'RU'}, {c: 'CN'}, {c: 'JP'}, {c: 'UA'}]; T.forgetCountries();
T.loadGed('0 HEAD\n' + Object.keys(own).map((n, i) => `0 @O${i}@ INDI\n1 NAME A${i} /Test/\n1 BIRT\n2 DATE 1850\n2 PLAC ${n}\n`).join('') + '0 TRLR', 'own', false);
T.resolvePlaces();
for (const [n, [lat, q]] of Object.entries(own)) { const Q = T.S.places.get(n); ok(Q && Q.q === q && Math.abs(Q.lat - lat) < .01, `${n}: got ${Q && Q.q} ${Q && Q.lat}, expected ${q} ${lat}`); }
// Haitian Creole: countries and towns written in Creole are found, even while the page is in another language
T.S.gaz = [['Jacmel', 'HT', 18.236, -72.537, 51, 'Jakmèl|Yáquimo'], ['Jacmel', 'FR', 44, 1, 10, '']]; T.S.world = [{c: 'HT'}, {c: 'FR'}, {c: 'US'}, {c: 'DE'}]; T.forgetCountries();
T.S.gazIndex = new Map(); T.S.gazGrid = new Map(); T.S.gazLoose = new Map(); T.gazAdd(0);
for (const [n, c] of Object.entries({Ayiti: 'HT', Etazini: 'US', Almay: 'DE', Frans: 'FR', 'Haïti': 'HT'})) eq(T.countryCode(n), c, 'country written ' + n);
T.loadGed('0 HEAD\n0 @A@ INDI\n1 NAME Ann /Test/\n1 BIRT\n2 DATE 1850\n2 PLAC Jakmèl, Ayiti\n0 TRLR', 'creole', false); T.resolvePlaces();
{ const Q = T.S.places.get('Jakmèl, Ayiti'); ok(Q && Q.q === 'exact' && Math.abs(Q.lat - 18.236) < .01, 'a town of Haiti written in Creole is placed exactly'); }
T.S.gaz = null; T.S.world = null; T.forgetCountries();

// links: every address the GEDCOM holds, written under the person or in a shared note, source or media record
T.loadGed(`0 HEAD
0 @A@ INDI
1 NAME Ann /Test/
1 WWW www.example.org/ann
1 WWW https://example.org/second
1 NOTE @N1@
1 SOUR @S1@
2 PAGE https://example.org/page?a=1&amp;b=2
1 OBJE @O1@
1 EXID 9CQK
2 TYPE https://gedcom.io/terms/v7/exid-type/FamilySearch-PersonId
1 BIRT
2 DATE 1850
2 NOTE @N1@
2 SOUR @S1@
3 PAGE p. 12
1 DEAT
2 DATE 1900
2 SOUR @S9@
2 SNOTE @N2@
0 @N1@ NOTE Baptism seen (https://example.org/scan_(1850).jpg).
1 CONT proof 7
0 @N2@ SNOTE See https://example.org/long
1 CONC name/x
0 @S1@ SOUR
1 TITL Parish register
1 REPO @R1@
1 WWW https://example.org/register
1 NOTE @N1@
0 @O1@ OBJE
1 FILE https://example.org/photo.jpg
2 FORM jpg
0 @R1@ REPO
1 WWW https://archives.example.org
0 @N3@ NOTE Proof 7 : https://example.org/proof7.
0 TRLR`, 'links', false);
const An = T.P('@A@'), pl = T.proofsOf(An.text);
eq(An.www, 'https://www.example.org/ann', 'links: an address without https:// is completed');
eq(pl.other.slice().sort().join(' '), ['https://www.example.org/ann', 'https://example.org/second', 'https://example.org/scan_(1850).jpg', 'https://example.org/page?a=1&b=2', 'https://example.org/register', 'https://example.org/photo.jpg', 'https://example.org/longname/x'].sort().join(' '), 'links: found in shared notes, sources and media, without the archive\'s own site nor identifier types');
eq(JSON.stringify(pl.list), '[["7","https://example.org/proof7"]]', 'links: numbered proof named in a shared note');
eq(An.notes[0], 'Baptism seen (https://example.org/scan_(1850).jpg).\nproof 7', 'a shared note is shown by its text');
eq(An.ev.find(e => e.tag === 'BIRT').src, 'Parish register, p. 12', 'a shared source is shown by its title and page'); eq(An.ev.find(e => e.tag === 'DEAT').src, '', 'a source missing from the file shows nothing');
T.setLang('en'); eq(T.linkify('a <b> (https://example.org/x). "javascript:alert(1)"'), 'a &lt;b&gt; (<a href="https://example.org/x" target="_blank" rel="noopener noreferrer">' + T.L.en.link + '</a>). &quot;javascript:alert(1)&quot;', 'links in a text: escaped, only http(s)');

// no reference person: no title, neutral colours, and a tree of everybody alive that year
T.loadGed(T.SAMPLE, 'sample', true); T.S.ref = null;
eq(T.titleOf('@I4@').text, '', 'no reference: no kinship title'); eq(T.titleOf('@I4@').cat, 'ally', 'no reference: neutral category');
eq(T.tint('@I4@'), 'ally', 'no reference: neutral colour'); eq(T.kin(null, '@I4@').label, '', 'kin() without a reference gives no label');
const eraAll = y => { T.S.year = y; return [...T.treeEra(null, 6, {c: 0}).matchAll(/data-p="([^"]+)"/g)].map(m => m[1]).join(' '); };
eq(eraAll(1936), '@I7@ @I4@ @I6@ @I2@', 'no reference, 1936: the living family of the year, each person once');
eq(eraAll(1916), '@I12@ @I10@ @I7@ @I9@ @I4@ @I14@', 'no reference, 1916: one tree, nobody twice (a dead ancestor links two living branches)');
eq(eraAll(1810), '@I12@', 'no reference, 1810: the only person alive');
ok(eraAll(1700) === '', 'no reference, 1700: nobody, no failure');
T.S.ref = '@I1@';
// whole family: every line from its oldest known ancestors, whatever the year; contemporaries ticked keeps only the living and the dead who link them
const pids = h => [...h.matchAll(/data-p="([^"]+)"/g)].map(m => m[1]).join(' ');
const whole = (y, hl) => { T.S.year = y; return T.wholeTree(hl || null, {c: 0}); };
eq(pids(whole(1936)), '@I12@ @I10@ @I7@ @I9@ @I4@ @I6@ @I2@ @I1@ @I14@', 'whole family: six generations from the oldest ancestor, children by birth');
ok(whole(1700) === whole(1700) && pids(whole(1700)) === pids(whole(2020)), 'whole family is not trimmed by the year');
{ const h = whole(1936), named = [...h.matchAll(/⚭ ([^<]+)</g)].map(m => m[1]).join(', ').split(', ');
  eq([...T.S.persons.keys()].filter(id => !h.includes('data-p="' + id + '"') && !named.includes(T.P(id).name)).join(' '), '', 'whole family: everybody is a box or named as a spouse');
  eq(named.length, 5, 'whole family: the five spouses with no known parents are named in the box of their husband'); }
eq((whole(1936, '@I4@').match(/class="nd[^"]*root/g) || []).length, 1, 'whole family: the chosen person is framed once');
ok(/class="nd[^"]*root[^"]*" data-p="@I7@"/.test(whole(1936, '@I8@')), 'whole family: a spouse with no known parents is shown by the box that names her');
T.S.year = 1936; eq(pids(T.treeHtml('@I7@', 6, true, {c: 0}, true, true)), '@I7@ @I4@ @I6@ @I2@', 'descendants, contemporaries of 1936: Émile (died 1917) and the unborn Camille are left out');
T.S.year = 1890; eq(pids(T.treeHtml('@I2@', 6, false, {c: 0}, true, true)), '@I2@ @I4@ @I7@ @I10@ @I11@ @I8@', 'ancestors, contemporaries of 1890: the chosen person stays, the unborn father links the living, Jean and Marguerite (dead) go');
T.S.year = 1936; eq(pids(T.fanSvg(T.P('@I1@'), 5, {c: 0}, true)), '@I1@ @I2@ @I4@ @I5@ @I7@ @I8@', 'fan chart, contemporaries of 1936: only living ancestors and those who lead to them');
ok(pids(T.fanSvg(T.P('@I1@'), 5, {c: 0}, false)).split(' ').length === 9, 'fan chart without contemporaries: every known ancestor');
ok(sandbox('?file=../secret.ged').pub.name === '' && sandbox('?file=https://x.org/a.ged').pub.name === '' && sandbox('?file=tree.ged').pub.name === 'tree.ged', 'published file must be a bare name in the same folder');
const P3 = sandbox('?file=tree.ged&living=1'); P3.pub.on = true; P3.loadGed(P3.SAMPLE, 'tree.ged', false);
ok(!P3.P('@I1@').hid, 'published tree with living=1 shows everyone');

// 5. faults found by the review of December 2026 (fictional Testard family)
const T5 = sandbox(''); T5.setLang('fr');
const file5 = (...l) => '0 HEAD\n1 CHAR UTF-8\n' + l.join('\n') + '\n0 TRLR';
const indi = (id, name, sex, ...l) => [`0 @${id}@ INDI`, '1 NAME ' + name, '1 SEX ' + sex, ...l].join('\n');
const ymd = s => { const r = T5.parseDate(s); return r ? [r.y, r.m || 0, r.d || 0].join('-') + r.q : null; };
for (const [s, want] of Object.entries({'@#DFRENCH R@ 18 BRUM 8': '1799-11-9', '@#DFRENCH R@ 1 VEND 1': '1792-9-22', '@#DFRENCH R@ 9 THER 2': '1794-7-27', 'FRENCH_R 12 VEND 5': '1796-10-3', 'BEF @#DFRENCH R@ 1 NIVO 14': '1805-12-22<',
  '@#DHEBREW@ 13 CSH 5700': '1939-0-0~', '@#DHEBREW@ 1 NSN 5700': '1940-0-0~', '100 B.C.': null, 'ABOUT 1850': '1850-0-0~', '(vers 1850)': '1850-0-0~', 'CA 1850': '1850-0-0~', 'VOR 1850': '1850-0-0<', 'NACH 1850': '1850-0-0>', 'INT 1850 (Paques)': '1850-0-0~', '12 JAN 1850': '1850-1-12', '5700': null}))
  eq(ymd(s), want, 'date ' + s);
for (const [s, want] of Object.entries({'73.588W': -73.588, '33.9S': -33.9, 'N48.85': 48.85, '48,85': 48.85, '-3.5': -3.5, "45°30'0\" N": 45.5, "N45°30'0\"": 45.5})) ok(Math.abs(T5.coord(s) - want) < 1e-6, 'coordinate ' + s + ': ' + T5.coord(s)); ok(isNaN(T5.coord('')) && isNaN(T5.coord(undefined)), 'no coordinate');
// file encodings
const bytes = (s, map = {}) => Uint8Array.from([...s].flatMap(c => map[c] || [c.charCodeAt(0)]));
const utf16 = s => Uint8Array.from([0xff, 0xfe, ...[...s].flatMap(c => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
eq(T5.decodeText(utf16('0 HEAD Hélène')), '0 HEAD Hélène', 'UTF-16 file'); eq(T5.decodeText(new TextEncoder().encode('0 HEAD\n1 CHAR ANSI\nHélène')), '0 HEAD\n1 CHAR ANSI\nHélène', 'UTF-8 file that says ANSI');
eq(T5.decodeText(bytes('0 HEAD\nHélène')), '0 HEAD\nHélène', 'Windows file with two accents'); eq(T5.decodeText(bytes('0 HEAD\n1 CHAR ANSEL\nHélène François', {'é': [0xe2, 101], 'è': [0xe1, 101], 'ç': [0xf0, 99]})), '0 HEAD\n1 CHAR ANSEL\nHélène François', 'ANSEL file');
// deaths without a date, records that are not life events, text kept
T5.loadGed(file5(indi('A', 'Anne /Testard/', 'F', '1 BIRT', '2 DATE 1935', '1 DEAT Y'), indi('B', 'Luc /Testard/', 'M', '1 BIRT', '2 DATE 1990', '1 DEAT', '2 PLAC Mende, Lozère, France'), indi('C', 'Marc /Testard/', 'M', '1 BIRT', '2 DATE 1995'),
  indi('D', 'Paul /Testard/', 'M', '1 CREA', '2 DATE 3 MAR 2024'), indi('E', 'Jean Testard', 'M', '2 GIVN Jean', '2 SURN Testard').replace('1 SEX M\n2 GIVN Jean\n2 SURN Testard', '2 GIVN Jean\n2 SURN Testard\n1 SEX M')), 'deaths', false);
ok(!T5.P('@A@').alive && T5.P('@A@').dead, 'DEAT Y is a death'); ok(!T5.P('@B@').alive && T5.P('@B@').e < new Date().getFullYear(), 'a death with only a place is not in the future'); ok(T5.P('@C@').alive, 'born in 1995, no death: presumed living');
ok(T5.P('@D@').b == null && T5.P('@D@').alive, 'the date a record was created is not a life event; nobody knows if this person is dead: presumed living'); eq(T5.P('@E@').name, 'Jean TESTARD', 'name without slashes, with its parts');
// undated ancestors of a dead person are not presumed living
T5.loadGed(file5(indi('A', 'Anne /Testard/', 'F', '1 FAMC @F@', '1 DEAT Y'), indi('B', 'Luc /Testard/', 'M'), '0 @F@ FAM', '1 HUSB @B@', '1 CHIL @A@'), 'undated', false); ok(!T5.P('@B@').alive, 'the undated father of a dead woman is not presumed living');
// Sosa numbers belong to the file that is open
T5.loadGed(T5.SAMPLE, 'sample', true); T5.refSosa();
const three = (a, b) => file5(indi('I1', 'Zoé /Testard/', 'F', '1 BIRT', '2 DATE 1950', '1 FAMC @F1@'), indi('I2', 'Rose /Agulhon/', 'F', '1 BIRT', '2 DATE 1920'), indi('I3', 'Yves /Testard/', 'M', '1 BIRT', '2 DATE 1918'), '0 @F1@ FAM', '1 HUSB @I3@', '1 WIFE @I2@', '1 CHIL @I1@');
T5.loadGed(three(), 'three', false); T5.S.ref = '@I1@'; eq(T5.refSosa().get('@I2@'), 3, 'the mother is Sosa 3 after another file was open'); eq(T5.refSosa().get('@I3@'), 2, 'the father is Sosa 2');
// step, foster and adoptive families; the same family written twice; two mothers
const step = ped => file5(indi('X', 'Léa /Testard/', 'F', '1 BIRT', '2 DATE 1950', '1 FAMC @F1@', '1 FAMC @F1@', '1 FAMC @F2@', '2 PEDI ' + ped), indi('Y', 'Hugo /Pages/', 'M', '1 BIRT', '2 DATE 1960', '1 FAMC @F2@'), indi('P', 'Yves /Testard/', 'M', '1 BIRT', '2 DATE 1918'), indi('M', 'Rose /Agulhon/', 'F', '1 BIRT', '2 DATE 1920'), indi('S', 'Noël /Pages/', 'M', '1 BIRT', '2 DATE 1921'),
  '0 @F1@ FAM', '1 HUSB @P@', '1 WIFE @M@', '1 CHIL @X@', '0 @F2@ FAM', '1 HUSB @S@', '1 WIFE @M@', '1 CHIL @X@', '1 CHIL @Y@');
T5.loadGed(step('step'), 'step', false); T5.S.ref = '@X@'; ok(/^beau-père/.test(T5.kin('@X@', '@S@').label), 'a stepfather is not a father: ' + T5.kin('@X@', '@S@').label); ok(/^demi-frère/.test(T5.kin('@X@', '@Y@').label), 'a half-brother is not a brother: ' + T5.kin('@X@', '@Y@').label); eq(T5.kin('@X@', '@P@').label, 'père', 'the father stays the father');
T5.loadGed(step('adopted'), 'adopted', false); T5.S.ref = '@X@'; ok(!T5.refSosa().get('@S@') && T5.refSosa().get('@P@') === 2, 'an adoptive father beside the birth father has no Sosa number');
T5.loadGed(file5(indi('X', 'Léa /Testard/', 'F', '1 BIRT', '2 DATE 1990', '1 FAMC @F1@'), indi('M', 'Rose /Agulhon/', 'F', '1 BIRT', '2 DATE 1960'), indi('N', 'Lise /Pages/', 'F', '1 BIRT', '2 DATE 1961'), '0 @F1@ FAM', '1 WIFE @M@', '1 WIFE @N@', '1 CHIL @X@'), 'two', false); eq(T5.kin('@X@', '@N@').label, 'mère', 'the second mother of a couple of women'); ok(T5.kin('@M@', '@N@').cat === 'ally', 'the two women are a couple');
// a hidden living person is not named in the title of somebody else
T5.loadGed(file5(indi('R', 'Émile /Testard/', 'M', '1 BIRT', '2 DATE 1880', '1 DEAT', '2 DATE 1950'), indi('K', 'Jean /Testard/', 'M', '1 BIRT', '2 DATE 1910', '1 DEAT', '2 DATE 1980'), indi('Z', 'Zoé /Testard/', 'F', '1 BIRT', '2 DATE 1950'), indi('H', 'Marc /Pages/', 'M', '1 BIRT', '2 DATE 1948', '1 DEAT', '2 DATE 2010'),
  '0 @F1@ FAM', '1 HUSB @R@', '1 CHIL @K@', '0 @F2@ FAM', '1 HUSB @K@', '1 CHIL @Z@', '0 @F3@ FAM', '1 HUSB @H@', '1 WIFE @Z@'), 'hide', false); T5.S.ref = '@R@';
ok(/Zoé/.test(T5.titleOf('@H@').text), 'on the page the title names the linking person'); T5.share.on = true; T5.share.hide = true; ok(!/Zoé/.test(T5.titleOf('@H@').text), 'in a picture without living people the title does not name her: ' + T5.titleOf('@H@').text); T5.share.on = false; ok(/Zoé/.test(T5.titleOf('@H@').text), 'and the page still does afterwards');
// two events in the same year, in the order of the calendar and not of the file; death last
T5.loadGed(file5(indi('A', 'Anne /Testard/', 'F', '1 BIRT', '2 DATE 1900', '1 RESI', '2 DATE DEC 1950', '2 PLAC Mende', '3 MAP', '4 LATI N44.5', '4 LONG E3.5', '1 RESI', '2 DATE JAN 1950', '2 PLAC Florac', '3 MAP', '4 LATI N44.3', '4 LONG E3.6')), 'order', false); eq(T5.locAt(T5.P('@A@'), 1950).k, 'Mende', 'December comes after January');
// an estimated birth never contradicts the file
T5.loadGed(file5(indi('A', 'Jean /Testard/', 'M', '1 OCCU mineur', '2 DATE 1840'), indi('B', 'Luc /Testard/', 'M', '1 BIRT', '2 DATE 1885'), '0 @F@ FAM', '1 HUSB @A@', '1 CHIL @B@', '1 MARR', '2 DATE 1845'), 'estimate', false); ok(T5.P('@A@').b <= 1827, 'at work in 1840 and married in 1845, so not born in ' + T5.P('@A@').b);
// countries of the United Kingdom, regions named alone, homonyms, empty parts
T5.S.gaz = [['Boston', 'US', 42.36, -71.06, 58, ''], ['Boston', 'GB', 52.98, -.03, 45, ''], ['Lozere', 'FR', 48.7, 2.2, 0, 'Lozère'], ['Florac', 'FR', 44.32, 3.59, 33, ''], ['Paris', 'FR', 48.85, 2.35, 63, ''], ['Paris', 'US', 33.66, -95.55, 44, ''], ['France', 'FR', 45.8, -.9, 0, '']];
T5.S.gazIndex = new Map(); T5.S.gazGrid = new Map(); T5.S.gazLoose = new Map(); T5.gazAdd(0); T5.S.world = [{c: 'FR', k: [2.5, 46.6]}, {c: 'GB', k: [-2, 53]}, {c: 'US', k: [-98, 39]}]; T5.forgetCountries();
const spots = {'Boston, Lincolnshire, England': [52.98, 'exact'], 'Lozère, France': [44.32, 'approx'], 'Florac, Lozère, France': [44.32, 'exact'], 'France': [46.6, 'approx'], 'Paris, Texas': [48.85, 'approx'], ',Florac,,Lozère,France,': [44.32, 'exact']};
for (const c of ['England', 'Scotland', 'Wales', 'Pays de Galles', 'Schottland', 'Inghilterra', 'Escocia', 'Schotland']) eq(T5.countryCode(c), 'GB', 'country ' + c);
T5.loadGed(file5(...Object.keys(spots).map((n, i) => indi('O' + i, 'A' + i + ' /Testard/', 'F', '1 BIRT', '2 DATE 1850', '2 PLAC ' + n))), 'spots', false); T5.resolvePlaces();
for (const [n, [lat, q]] of Object.entries(spots)) { const Q = T5.S.places.get(n); ok(Q && Q.q === q && Math.abs(Q.lat - lat) < .06, `${n}: got ${Q && Q.q} ${Q && Q.lat}, expected ${q} ${lat}`); }
eq(T5.town(',Florac,Lozère,France'), 'Florac', 'a place whose first part is empty'); T5.S.gaz = null; T5.S.world = null;
// a single impossible date does not stop the page
T5.loadGed(file5(indi('A', 'Anne /Testard/', 'F', '1 BIRT', '2 DATE 5700')), 'future', false); ok(T5.P('@A@').b == null, 'a year that has not come yet is not a birth');
// GeneWeb: death unknown, manner of death, wedding types, relations between blocks
const gw5 = T5.gwToGed(`encoding: utf-8
gwplus

fam TESTARD Jean 1890 ? +1912 #mp Mende PAGES Rose 1892 k22/8/1914 #dp Verdun
beg
- m Luc 1913 1980
- f Marie 18/2/8F 1850
end

rel TESTARD Luc
beg
- godp : AGULHON Yves
end

fam TESTARD Yves 1870 1930 +1890 #noment mf ODSART Lise 1872 nd
beg
- f Zoé 1891 mj
end
`);
T5.loadGed(gw5, 'gw', false); const names = [...T5.S.persons.values()].map(p => p.name).sort().join(', ');
eq(names, 'Jean TESTARD, Lise ODSART, Luc TESTARD, Marie TESTARD, Rose PAGES, Yves TESTARD, Zoé TESTARD', 'GeneWeb: nobody is invented'); eq(T5.S.fams.size, 2, 'GeneWeb: a relations block does not swallow the next family');
{ const by = n => [...T5.S.persons.values()].find(p => p.name === n); eq(by('Rose PAGES').e, 1914, 'GeneWeb: killed in 1914'); eq(by('Luc TESTARD').sex, 'M', 'GeneWeb: a son written m'); eq([by('Marie TESTARD').b, by('Marie TESTARD').bDate.m, by('Marie TESTARD').bDate.d].join('-'), '1799-11-9', 'GeneWeb: a republican date'); ok(by('Zoé TESTARD').dead && !by('Jean TESTARD').dead, 'GeneWeb: died young, and death unknown'); }
// tables: Italian and Portuguese headers, women in Spanish, Portuguese and Dutch, a space in an identifier
const tb = T5.csvToGed('id;nome;cognome;sex;birth_date;spouse_ids\nA 1;Rosa;Testard;Mujer;1850;B 2\nB 2;Luigi;Pages;Varón;1848;\nC;Ana;Agulhon;Mulher;1860;\nD;Griet;Odsart;Vrouw;1861;\n');
ok(/1 NAME Rosa \/Testard\/\n1 SEX F/.test(tb) && /1 NAME Luigi \/Pages\/\n1 SEX M/.test(tb) && (tb.match(/1 SEX F/g) || []).length === 3, 'table: given names under "nome", women read as women'); ok(/1 HUSB \S+\n1 WIFE \S+/.test(tb), 'table: a couple whose identifiers hold a space');

// 6. adoption. X (Léa) and the family that adopted her: Alain and Berthe, their son Cyril, Alain's father Gaston, Alain's brother Urbain and his daughter Viviane
const T6 = sandbox('?lang=fr'); T6.setLang('fr');
const who6 = [['X', 'Léa', 'F', 1950], ['A', 'Alain', 'M', 1920], ['B', 'Berthe', 'F', 1922], ['C', 'Cyril', 'M', 1945], ['G', 'Gaston', 'M', 1890], ['U', 'Urbain', 'M', 1925], ['V', 'Viviane', 'F', 1952], ['P', 'Pierre', 'M', 1921], ['M', 'Marie', 'F', 1924], ['Y', 'Yvon', 'M', 1955], ['E', 'Élie', 'M', 1975], ['Q', 'Odile', 'F', 1926]];
const tree6 = (add, ...recs) => file5(...who6.map(([id, n, s, y]) => indi(id, n + ' /Testard/', s, '1 BIRT', '2 DATE ' + y, ...(add[id] || []))), ...recs);
const fam6 = (id, h, w, ...ch) => ['0 @' + id + '@ FAM', ...(h ? ['1 HUSB @' + h + '@'] : []), ...(w ? ['1 WIFE @' + w + '@'] : []), ...ch.flatMap(c => Array.isArray(c) ? ['1 CHIL @' + c[0] + '@', ...c.slice(1)] : ['1 CHIL @' + c + '@'])].join('\n');
const old6 = [fam6('FG', 'G', '', 'A', 'U'), fam6('FU', 'U', '', 'V'), fam6('FX', '', 'X', 'E')];
const see = (name, text, ref, want) => { T6.loadGed(text, 'adoption', false); T6.S.ref = '@' + ref + '@'; for (const [id, w] of Object.entries(want)) eq(T6.titleOf('@' + id + '@').text, w, 'adoption, ' + name + ', ' + id); };
const by6 = {A: 'père adoptif de Léa', B: 'mère adoptive de Léa', C: 'frère adoptif de Léa', G: 'grand-père de Léa (par adoption)', U: 'oncle de Léa (par adoption)', V: 'cousine germaine de Léa (par adoption)', E: 'fils de Léa'};
const sosa6 = {A: ' · Sosa 2', B: ' · Sosa 3', G: ' · Sosa 4'}, with6 = Object.fromEntries(Object.entries(by6).map(([k, v]) => [k, v + (sosa6[k] || '')]));
// the ways of writing it: PEDI, ADOP event with or without FAMC, GEDCOM 7 capitals, _FREL / _MREL, child status of Heredis
const ways = {
  'PEDI': tree6({X: ['1 FAMC @FA@', '2 PEDI adopted']}, ...old6, fam6('FA', 'A', 'B', 'C', 'X')),
  'PEDI of GEDCOM 7': tree6({X: ['1 FAMC @FA@', '2 PEDI ADOPTED']}, ...old6, fam6('FA', 'A', 'B', 'C', 'X')),
  'ADOP event': tree6({X: ['1 ADOP Y', '2 FAMC @FA@', '3 ADOP BOTH', '1 FAMC @FA@']}, ...old6, fam6('FA', 'A', 'B', 'C', 'X')),
  'ADOP event alone': tree6({X: ['1 ADOP', '2 DATE 1953', '2 FAMC @FA@']}, ...old6, fam6('FA', 'A', 'B', 'C')),
  '_FREL and _MREL': tree6({}, ...old6, fam6('FA', 'A', 'B', 'C', ['X', '2 _FREL Adopted', '2 _MREL Adopted'])),
  '_FIL': tree6({X: ['1 _FIL ADOPTED_CHILD', '1 FAMC @FA@']}, ...old6, fam6('FA', 'A', 'B', 'C', 'X')),
};
for (const [name, text] of Object.entries(ways)) { see(name, text, 'X', with6); see(name + ' seen by the father', text, 'A', {X: 'fille adoptive de Alain'.replace('de A', 'd’A'), C: 'fils d’Alain', E: 'petit-fils d’Alain (par adoption)'}); see(name + ' seen by the grandfather', text, 'G', {X: 'petite-fille de Gaston (par adoption)', C: 'petit-fils de Gaston'}); }
ok(T6.S.adopt, 'the file is known to hold an adoption');
// birth parents known as well: both couples are named, the numbers stay with the birth parents
const both6 = tree6({X: ['1 FAMC @FA@', '2 PEDI adopted', '1 FAMC @FP@', '2 PEDI birth']}, ...old6, fam6('FA', 'A', 'B', 'C', 'X'), fam6('FP', 'P', 'M', 'X', 'Y'));
see('both couples', both6, 'X', {...by6, P: 'père de Léa · Sosa 2', M: 'mère de Léa · Sosa 3', Y: 'frère de Léa'}); eq(T6.parentsOf('@X@').join(), '@P@,@M@,@A@,@B@', 'birth parents come first'); eq(T6.pairOf('@X@').join(), '@P@,@M@', 'the line of the fathers and of the mothers is the line of birth');
see('birth brother and adoptive father', both6, 'Y', {X: 'sœur d’Yvon', A: 'sans lien de parenté connu'});
// the husband of the mother adopts her child, in one family or beside the birth family
const step6 = {'_FREL only': tree6({}, fam6('FA', 'A', 'M', ['X', '2 _FREL Adopted', '2 _MREL Natural'], 'Y')), 'ADOP HUSB': tree6({X: ['1 ADOP', '2 FAMC @FA@', '3 ADOP HUSB', '1 FAMC @FA@']}, fam6('FA', 'A', 'M', 'X', 'Y')), 'ADOP HUSB and PEDI': tree6({X: ['1 ADOP', '2 FAMC @FA@', '3 ADOP HUSB', '1 FAMC @FA@', '2 PEDI adopted']}, fam6('FA', 'A', 'M', 'X', 'Y'))};
for (const [name, text] of Object.entries(step6)) see(name, text, 'X', {A: 'père adoptif de Léa', M: 'mère de Léa · Sosa 3', Y: 'demi-frère de Léa'});
see('second husband, father known', tree6({X: ['1 FAMC @FP@', '1 FAMC @FA@', '2 PEDI adopted']}, fam6('FP', 'P', 'M', 'X'), fam6('FA', 'A', 'M', 'X', 'Y')), 'X', {P: 'père de Léa · Sosa 2', M: 'mère de Léa · Sosa 3', A: 'père adoptif de Léa', Y: 'demi-frère de Léa'});
see('adopted by one of the couple only', tree6({X: ['1 FAMC @FP@', '1 ADOP', '2 FAMC @FA@', '3 ADOP HUSB']}, fam6('FP', 'P', 'M', 'X'), fam6('FA', 'A', 'B', 'C')), 'X', {A: 'père adoptif de Léa', B: 'belle-mère (conjoint d’un parent) de Léa', C: 'frère adoptif de Léa'});
// a relative adopts: both links are true, both are said
see('adopted by an uncle', tree6({X: ['1 FAMC @FP@', '1 FAMC @FU@', '2 PEDI adopted']}, fam6('FG', 'G', '', 'P', 'U'), fam6('FP', 'P', 'M', 'X'), fam6('FU', 'U', '', 'V', 'X')), 'X', {U: 'père adoptif de Léa (et oncle)', V: 'sœur adoptive de Léa (et cousine germaine)', G: 'grand-père de Léa · Sosa 4', P: 'père de Léa · Sosa 2'});
see('adopted by the grandfather', tree6({X: ['1 FAMC @FP@', '1 FAMC @FG@', '2 PEDI adopted']}, fam6('FG', 'G', '', 'P', 'U', 'X'), fam6('FP', 'P', 'M', 'X')), 'X', {G: 'père adoptif de Léa (et grand-père) · Sosa 4', U: 'frère adoptif de Léa (et oncle)', P: 'père de Léa · Sosa 2'});
// marriage beside adoption
see('in-laws', tree6({X: ['1 FAMC @FA@', '2 PEDI adopted']}, ...old6, fam6('FA', 'A', 'B', 'C', 'X'), fam6('FQ', 'U', 'Q')), 'X', {Q: 'épouse d’Urbain TESTARD (oncle, par adoption)'});
// the birth of an adopted child says nothing about where the adoptive parents were
T6.loadGed(file5(indi('A', 'Alain /Testard/', 'M', '1 BIRT', '2 DATE 1920', '2 PLAC Mende', '3 MAP', '4 LATI N44.5', '4 LONG E3.5'), indi('X', 'Léa /Testard/', 'F', '1 BIRT', '2 DATE 1950', '2 PLAC Florac', '3 MAP', '4 LATI N44.3', '4 LONG E3.6', '1 FAMC @F@', '2 PEDI adopted'), fam6('F', 'A', '', 'X')), 'where', false); eq(T6.locAt(T6.P('@A@'), 1951).k, 'Mende', 'the adoptive father is not placed at the birth of the child');
// GeneWeb: the couple known as such, or a man and a woman nobody says are married
const gw6 = rel => T6.gwToGed(`encoding: utf-8\nfam Testard Alain 1920 + Pages Berthe 1922\nbeg\n- h Cyril 1945\nend\n\nfam Dupin Pierre 1921 + Roux Marie 1924\nbeg\n- f Léa 1950\nend\n\nrel Dupin Léa\nbeg\n${rel}\n- godp fath : Testard Gaston\nend\n\nnotes Dupin Léa\nbeg\nUne note\nend notes\n`);
const name6 = n => '@' + [...T6.S.persons.values()].find(p => p.given === n).id.replace(/@/g, '') + '@';
for (const [rel, want] of [['- adop: Testard Alain + Pages Berthe', {Alain: 'père adoptif de Léa', Berthe: 'mère adoptive de Léa', Cyril: 'frère adoptif de Léa', Pierre: 'père de Léa · Sosa 2'}], ['- adop fath : Testard Alain', {Alain: 'père adoptif de Léa', Berthe: 'belle-mère (conjoint d’un parent) de Léa'}], ['- adop moth : Roche Jeanne 1915', {Jeanne: 'mère adoptive de Léa', Marie: 'mère de Léa · Sosa 3'}], ['- adop: Roche Jean 1910 1980 + Blanc Jeanne 1915', {Jean: 'père adoptif de Léa', Jeanne: 'mère adoptive de Léa'}]]) {
  T6.loadGed(gw6(rel), 'gw', false); T6.S.ref = name6('Léa'); for (const [n, w] of Object.entries(want)) eq(T6.titleOf(name6(n)).text, w, 'GeneWeb "' + rel + '", ' + n); eq(T6.P(name6('Léa')).notes.length, 1, 'the note after the relations is still read');
  if (/Jean /.test(rel)) { eq(T6.P(name6('Jean')).b, 1910, 'dates of an adoptive father written in the relation'); T6.S.ref = name6('Jean'); eq(T6.kin(name6('Jean'), name6('Jeanne')).cat, 'none', 'two people who adopt the same child are not said to be married'); }
}
// table: optional columns
T6.loadGed(T6.csvToGed('id;prenom;nom;sexe;date_naissance;pere_id;mere_id;pere_adoptif_id;mere_adoptive_id;conjoint_ids\n1;Léa;Testard;F;1950;;2;3;;\n2;Marie;Roux;F;1924;;;;;3\n3;Alain;Testard;M;1920;;;;;2\n4;Yvon;Testard;M;1955;3;2;;;\n5;Noé;Testard;M;1960;;;3;2;'), 'csv', false); T6.S.ref = '@1@';
for (const [id, w] of [['@3@', 'père adoptif de Léa'], ['@2@', 'mère de Léa · Sosa 3'], ['@4@', 'demi-frère de Léa']]) eq(T6.titleOf(id).text, w, 'table, ' + id); T6.S.ref = '@5@'; for (const [id, w] of [['@3@', 'père adoptif de Noé · Sosa 2'], ['@2@', 'mère adoptive de Noé · Sosa 3']]) eq(T6.titleOf(id).text, w, 'table, ' + id);
// the tree says it too, in the box and with a dashed link; nothing of all this in a file without adoption
T6.loadGed(both6, 'tree', false); T6.S.year = 1960; T6.S.ref = '@X@'; const boxes = T6.treeHtml('@X@', 3, false, {c: 0}, true, false); eq((boxes.match(/<li class="ad">/g) || []).length, 2, 'two dashed links above an adopted child'); ok(/Alain/.test(boxes) && /Pierre/.test(boxes), 'the tree of ancestors shows the birth parents and the adoptive parents');
T6.loadGed(T6.SAMPLE, 'sample', true); ok(!T6.S.adopt && ![...T6.S.persons.values()].some(p => p.par), 'the fictional family holds no adoption');

// 7. hostile files. Each of these kept the tab busy for seconds or minutes: a pattern read the same text again from each of its characters
const T7 = sandbox('?lang=en'), big = 60000;
const traps = {digits: '1'.repeat(big), 'open brackets': '1[http://a'.repeat(big / 10), spaces: 'a' + ' '.repeat(big) + 'b', parentheses: 'a' + '('.repeat(big), commas: ','.repeat(big), chevrons: '<'.repeat(big)};
const quick = (what, fn) => { const from = performance.now(); fn(); const ms = Math.round(performance.now() - from); ok(ms < 1500, `hostile file, ${what}: ${ms} ms`); };
for (const [what, x] of Object.entries(traps)) {
  quick('note of ' + what, () => { T7.loadGed('0 HEAD\n0 @A@ INDI\n1 NAME Ann /Test/\n1 NOTE ' + x + '\n0 TRLR', 'trap', false); T7.proofsOf('Proof ' + x); T7.linkify(x); });
  quick('place of ' + what, () => { T7.loadGed('0 HEAD\n0 @A@ INDI\n1 NAME Ann /Test/\n1 BIRT\n2 DATE 1850\n2 PLAC ' + x + '\n0 TRLR', 'trap', false); T7.resolvePlaces(); });
  quick('table of ' + what, () => T7.csvToGed('id;given;surname;birth_place;birth_date\n1;Ann;Test;' + x + ';' + x + '\n'));
}
// the same patterns still read what they are for
T7.loadGed('0 HEAD\n0 @A@ INDI\n1 NAME Ann /Test/\n1 NOTE See proof 12 and 7b.\n1 NOTE 12 [record https://example.org/a?b=1] 7b[https://example.org/b], 2020 [no link], x3  [https://example.org/c]\n0 TRLR', 'proofs', false);
eq([...T7.S.proofs].map(x => x.join('=')).join(' '), '12=https://example.org/a?b=1 7b=https://example.org/b 3=https://example.org/c', 'numbered links');
ok(/2 PLAC Mende\n3 MAP\n4 LATI N44\.5\n4 LONG W3\.5/.test(T7.csvToGed('id;given;surname;birth_place\n1;Ann;Test;Mende  @ 44.5 , -3.5 \n')), 'table: place with its position');
// names that JavaScript objects already carry are identifiers like any other
T7.loadGed('0 HEAD\n0 @__proto__@ INDI\n1 NAME Ann /Test/\n1 FAMC @constructor@\n0 @toString@ INDI\n1 NAME Bob /Test/\n0 @constructor@ FAM\n1 HUSB @toString@\n1 CHIL @__proto__@\n0 TRLR', 'names', false);
eq(T7.S.persons.size, 2, 'identifiers named like object properties'); eq(T7.parentsOf('@__proto__@').join(), '@toString@', 'and their parents'); eq(Object.keys(Object.prototype).length, 0, 'nothing added to every object');

// 8. descriptions of pull requests
const words = 'What changes\n\n- one thing\n- another', sign = '_Generated by [Tool](https://example.org/code)_';
for (const [what, text, want] of [
  ['signature and its rule', words + '\n\n---\n' + sign, words], ['Windows line ends', words + '\r\n\r\n---\r\n' + sign + '\r\n', words],
  ['with a robot and a session link', words + '\n\n---\n\n🤖 Generated with [Tool](https://example.org/code)\n\nhttps://example.org/code/session_01Ab-c\n', words],
  ['no signature', words + '\n', words + '\n'], ['same words in the middle', words + '\n\n' + sign + '\n\nMore.', words + '\n\n' + sign + '\n\nMore.'],
  ['a rule of the author', 'One\n\n---\n\nTwo', 'One\n\n---\n\nTwo'], ['signature alone', sign, ''], ['no description', null, ''],
]) { eq(withoutFooter(text), want, 'pull request, ' + what); eq(withoutFooter(want), want, 'pull request, ' + what + ', twice'); }

if (errors.length) { console.error(errors.map(e => '✗ ' + e).join('\n')); console.error(`\n${errors.length} failure(s)`); process.exit(1); }
console.log(`tests OK (${langs.length} languages, ${lines.length} kinship titles)`);
