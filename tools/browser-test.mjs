// Browser run of the page, used by CI after check.mjs and test.mjs: `node tools/browser-test.mjs`.
// It serves this folder on a local port, opens index.html in Chromium (Playwright) and drives it like a visitor,
// with fictional data only. Any console error, page error or policy violation fails the run.
// Locally it uses the `playwright` package; in CI `playwright-core` with the runner's Google Chrome.
import {createServer} from 'node:http';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {deflateRawSync, gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join, extname, normalize} from 'node:path';

const require = createRequire(import.meta.url);
let pw; for (const m of ['playwright-core', 'playwright']) { try { pw = require(m); break; } catch (e) {} }
if (!pw) { console.error('✗ playwright-core or playwright is needed: npm install --no-save playwright-core'); process.exit(1); }
const root = fileURLToPath(new URL('..', import.meta.url));

// --- fictional files served or uploaded during the run
const html = readFileSync(join(root, 'index.html'), 'utf8');
const SAMPLE = /const SAMPLE=`([\s\S]*?)`/.exec(html)[1];
function crc32(b) { let c, crc = ~0; for (let i = 0; i < b.length; i++) { c = (crc ^ b[i]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function zip(files) {
  const parts = [], cd = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const nb = Buffer.from(name), raw = Buffer.from(text), def = deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc32(raw), 14); h.writeUInt32LE(def.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nb.length, 26);
    parts.push(h, nb, def);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc32(raw), 16); c.writeUInt32LE(def.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    cd.push(c, nb); off += 30 + nb.length + def.length;
  }
  const cdb = Buffer.concat(cd), e = Buffer.alloc(22), n = Object.keys(files).length;
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cdb, e]);
}
const cell = (r, v, t, s) => '<c r="' + r + '"' + (t ? ' t="' + t + '"' : '') + (s ? ' s="' + s + '"' : '') + '><v>' + v + '</v></c>';
const strs = ['id', 'given', 'surname', 'sex', 'birth_date', 'birth_place', 'father_id', 'A1', 'Anne', 'Testard', 'F', 'Florac, Lozère, France', 'A2', 'Paul', 'M', 'Mende, Lozère, France @44.518,3.501'];
const XLSX = zip({
  'xl/sharedStrings.xml': '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + strs.map(s => '<si><t>' + s + '</t></si>').join('') + '</sst>',
  'xl/styles.xml': '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
  'xl/workbook.xml': '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><workbookPr/></workbook>',
  'xl/worksheets/sheet1.xml': '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1">' + [0, 1, 2, 3, 4, 5, 6].map((i, k) => cell('ABCDEFG'[k] + '1', i, 's')).join('') + '</row>'
    + '<row r="2">' + cell('A2', 7, 's') + cell('B2', 8, 's') + cell('C2', 9, 's') + cell('D2', 10, 's') + cell('E2', 14000, null, 1) + cell('F2', 11, 's') + cell('G2', 12, 's') + '</row>'
    + '<row r="3">' + cell('A3', 12, 's') + cell('B3', 13, 's') + cell('C3', 9, 's') + cell('D3', 14, 's') + cell('E3', 1905) + cell('F3', 15, 's') + '</row></sheetData></worksheet>'});
const oc = v => '<table:table-cell office:value-type="string"><text:p>' + v + '</text:p></table:table-cell>';
const ODS = zip({'content.xml': '<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:spreadsheet><table:table table:name="S"><table:table-row>'
  + ['id', 'prenom', 'nom', 'sexe', 'naissance_date', 'naissance_lieu', 'pere_id'].map(oc).join('') + '</table:table-row><table:table-row>' + oc('B1') + oc('Lise') + oc('Odsart') + oc('F')
  + '<table:table-cell office:value-type="date" office:date-value="1931-04-02"><text:p>02/04/1931</text:p></table:table-cell>' + oc('Mende, Lozère, France') + oc('B2') + '</table:table-row><table:table-row>' + oc('B2') + oc('Jean') + oc('Odsart') + oc('M') + oc('vers 1900') + '</table:table-row></table:table></office:spreadsheet></office:body></office:document-content>'});
const GDZ = zip({'gedcom.ged': SAMPLE.replace('1 CHAR UTF-8', '1 GEDC\n2 VERS 7.0')});
const CSV = readFileSync(join(root, 'template.csv'));
const GRAMPS_XML = `<?xml version="1.0" encoding="UTF-8"?>
<database xmlns="http://gramps-project.org/xml/1.7.1/">
<events>
<event handle="_e1" id="E1"><type>Birth</type><dateval val="1871-01-20"/><place hlink="_p1"/></event>
<event handle="_e2" id="E2"><type>Death</type><dateval val="1940"/><place hlink="_p2"/></event>
<event handle="_e3" id="E3"><type>Birth</type><dateval val="1876" quality="estimated"/><place hlink="_p2"/></event>
<event handle="_e4" id="E4"><type>Marriage</type><dateval val="1898"/><place hlink="_p2"/></event>
<event handle="_e5" id="E5"><type>Birth</type><dateval val="1902-10-11"/><place hlink="_p2"/></event>
</events>
<people>
<person handle="_i1" id="I1"><gender>M</gender><name type="Birth Name"><first>Firmin</first><surname>Vernhet</surname></name><eventref hlink="_e1" role="Primary"/><eventref hlink="_e2" role="Primary"/><parentin hlink="_f1"/></person>
<person handle="_i2" id="I2"><gender>F</gender><name type="Birth Name"><first>Léonie</first><surname>Pagès</surname></name><eventref hlink="_e3" role="Primary"/><parentin hlink="_f1"/></person>
<person handle="_i3" id="I3"><gender>M</gender><name type="Birth Name"><first>Augustin</first><surname>Vernhet</surname></name><eventref hlink="_e5" role="Primary"/><childof hlink="_f1"/></person>
</people>
<families>
<family handle="_f1" id="F1"><rel type="Married"/><father hlink="_i1"/><mother hlink="_i2"/><eventref hlink="_e4" role="Family"/><childref hlink="_i3"/></family>
</families>
<places>
<placeobj handle="_p1" id="P1" type="City"><pname value="Florac"/><coord long="3.594" lat="44.326"/><placeref hlink="_p3"/></placeobj>
<placeobj handle="_p2" id="P2" type="City"><pname value="Alès"/><coord long="E4°4'52&quot;" lat="N44°7'30&quot;"/><placeref hlink="_p4"/></placeobj>
<placeobj handle="_p3" id="P3" type="Department"><pname value="Lozère"/><placeref hlink="_p5"/></placeobj>
<placeobj handle="_p4" id="P4" type="Department"><pname value="Gard"/><placeref hlink="_p5"/></placeobj>
<placeobj handle="_p5" id="P5" type="Country"><pname value="France"/></placeobj>
</places>
</database>`;
const tar = (name, data) => { const h = Buffer.alloc(512); h.write(name, 0); h.write('0000644\0', 100); h.write(data.length.toString(8).padStart(11, '0') + '\0', 124); h.write('ustar', 257); return Buffer.concat([h, data, Buffer.alloc((512 - data.length % 512) % 512), Buffer.alloc(1024)]); };
const GRAMPS = gzipSync(Buffer.from(GRAMPS_XML)), GPKG = gzipSync(tar('data.gramps', GRAMPS));
const GW = Buffer.from(`encoding: utf-8
gwplus

fam VERNHET Baptiste 1838 #bp Florac,_Lozère,_France 1904 +1867 #mp Florac,_Lozère,_France AGULHON Victoire 1845 1899
beg
- h Firmin 20/1/1871 #bp Florac,_Lozère,_France 1940 #dp Alès,_Gard,_France
end
`);
const BIG = execFileSync(process.execPath, [join(root, 'tools/make-big-tree.mjs'), '20000'], {maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore']});

// --- a small static server for this folder; /test-tree.ged is a published fictional tree
const types = {'.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.csv': 'text/csv'};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // the same folder as Cloudflare Pages serves it: index.html answers with a redirect to the folder
  if (path === '/pages/index.html') { res.writeHead(308, {location: './' + new URL(req.url, 'http://x').search}); res.end(); return; }
  if (path.startsWith('/pages/')) path = path.slice(6);
  if (path === '/test-tree.ged') { res.writeHead(200, {'content-type': 'text/plain; charset=utf-8'}); res.end(SAMPLE); return; }
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': types[extname(file)] || 'application/octet-stream'}); res.end(readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';

let browser;
for (const opt of process.env.CI ? [{channel: 'chrome'}, {}] : [{}, {channel: 'chrome'}]) { try { browser = await pw.chromium.launch(opt); break; } catch (e) {} }
if (!browser) { console.error('✗ no Chromium or Chrome could be started'); server.close(); process.exit(1); }

const failures = []; let count = 0;
const check = (cond, msg) => { count++; if (!cond) failures.push(msg); };
async function page(query, opt) {
  const p = await browser.newPage({viewport: {width: 1300, height: 800}, ...(opt || {})});
  p.errors = [];
  p.on('console', m => { if (m.type() === 'error') p.errors.push(m.text()); });
  p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(base + 'index.html' + (query || ''));
  await p.waitForFunction(() => typeof S !== 'undefined' && S.persons.size > 0);
  await p.waitForTimeout(400);
  return p;
}
const done = async (p, label) => { check(!p.errors.length, label + ': console or page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.close(); };
// `node tools/browser-test.mjs 2/3` runs one step in three (three such commands side by side make a full run); `... studio` runs the steps whose title holds the word
const only = process.argv[2] || '', part = /^(\d+)\/(\d+)$/.exec(only); let nth = 0;
const step = async (label, fn) => { nth++; if (part ? nth % +part[2] !== part[1] % part[2] : only && !label.includes(only)) return; const t = Date.now(); try { await fn(); } catch (e) { failures.push(label + ': ' + e.message.split('\n')[0]); } console.log((Date.now() - t + ' ms').padStart(8), label); };

await step('every language loads without errors or untranslated labels', async () => {
  for (const l of ['fr', 'en', 'de', 'it', 'es', 'pt', 'nl', 'lb', 'ht']) {
    const p = await page('?lang=' + l);
    const r = await p.evaluate(() => ({lang: LANG, n: S.persons.size, raw: [...document.querySelectorAll('[data-i]')].filter(e => e.textContent === e.dataset.i).map(e => e.dataset.i), title: document.title}));
    check(r.lang === l && r.n === 14 && r.title === 'GenealoMap', l + ': page did not start on the fictional example');
    check(!r.raw.length, l + ': untranslated labels ' + r.raw.join(','));
    await done(p, l);
  }
});

await step('Haitian Creole: countries, former states and regions by their Creole names', async () => {
  const p = await page('?lang=ht&year=1850');
  await p.waitForFunction(() => { histName('Prussia'); return hist.dict && hist.dict.langs.length; });
  const r = await p.evaluate(() => { hist.names = null; const it = regionNames('ht'); return [it.of('HT'), it.of('DE'), it.of('KE'), histName('Prussia'), histName('Kingdom of France'), histName('Germany'), document.documentElement.lang].join('|'); });
  check(r === 'Ayiti|Almay|Kenya|Pris|Wayòm Frans|Almay|ht', 'Creole names: ' + r);
  await p.evaluate(() => { setYear(1780, 2); S.target = null; Object.assign(S.cam, {x: mx(-72), y: my(19), z: 7}); dirty(); });
  await p.waitForFunction(() => reg.hist.some(h => h.n[0].startsWith('Saint-Domingue')), null, {timeout: 8000});
  const names = await p.evaluate(() => histRegs(1780).map(histRegName)); check(names.some(n => n.startsWith('Sendomeng')), 'Saint-Domingue in Creole: ' + names.slice(0, 5).join(', '));
  await p.evaluate(() => regCountry('HT')); await p.waitForFunction(() => regCountry('HT'));
  check(await p.evaluate(() => regCountry('HT').f.some(f => regName(f) === 'Latibonit')), 'departments of Haiti not in Creole');
  await done(p, 'Creole');
});

await step('playback, map click, search and person sheet', async () => {
  const p = await page('?lang=fr&year=1880');
  const y0 = await p.evaluate(() => S.year);
  await p.click('#play'); await p.waitForTimeout(1200);
  const y1 = await p.evaluate(() => S.year); check(y1 > y0, 'playback did not advance the year');
  await p.click('#play');
  const c = await p.evaluate(() => { setYear(1936, 2); fitAll(true); paint(); const c = S.clusters[0]; return c && {x: c.x, y: c.y}; });
  const box = await p.locator('#map').boundingBox();
  if (c) { await p.mouse.click(box.x + c.x, box.y + c.y); await p.waitForTimeout(200); }
  check(await p.evaluate(() => S.sel.type === 'place' || S.sel.type === 'cluster'), 'clicking a marker does not open the place');
  await p.fill('#q', 'firmin'); await p.click('#qres button[data-p]');
  check((await p.textContent('#panel h2')) === 'Firmin VERNHET', 'search does not open the person sheet');
  await p.evaluate(() => { setPlaying(true); selectPerson('@I4@', false); });
  check(await p.evaluate(() => !S.playing), 'opening a person does not pause playback');
  await p.keyboard.press('Escape'); check(await p.evaluate(() => S.sel.type === 'year'), 'Esc does not close the sheet');
  await done(p, 'playback');
});

await step('no place hidden under the year card when the map frames the family', async () => {
  for (const viewport of [{width: 1300, height: 850}, {width: 1000, height: 620}, {width: 390, height: 844}, {width: 844, height: 390}]) {
    const p = await page('?lang=fr', {viewport});
    const r = await p.evaluate(() => { const T = $('#time'), bad = []; let n = 0; for (let y = S.minY; y <= S.maxY; y++) { setYear(y, 2); fitAll(true); const s = scale(); for (const G of yearData(y).groups) { n++; const X = (mx(G.Q.lon) - S.cam.x) * s + W / 2, Y = (my(G.Q.lat) - S.cam.y) * s + H / 2; if (X < 0 || Y < 0 || X > W || Y > H || X < T.offsetLeft + T.offsetWidth && Y < T.offsetTop + T.offsetHeight) bad.push(y + ' ' + G.k); } } return {n, bad}; });
    check(r.n > 200 && !r.bad.length, viewport.width + ' x ' + viewport.height + ': ' + r.bad.length + ' hidden places out of ' + r.n + ': ' + r.bad.slice(0, 3).join(', '));
    await done(p, 'framing');
  }
});

await step('reference person removed and restored', async () => {
  const p = await page('?lang=fr');
  await p.click('#refchip'); check(await p.evaluate(() => S.ref === null && /Aucune/.test($('#refchip').textContent)), 'reference not removed');
  await p.click('#refchip'); check(await p.evaluate(() => S.ref === '@I1@'), 'reference not restored');
  await done(p, 'reference');
});

await step('tree view: whole family, choosing and letting go, charts, moving up and down', async () => {
  const p = await page('?lang=fr&view=tree&year=1936');
  const ids = () => p.evaluate(() => [...document.querySelectorAll('#treebody [data-p]')].map(e => e.dataset.p).join(' '));
  const pressed = () => p.evaluate(() => $('#trMode button[aria-pressed=true]').dataset.m);
  // the whole family by default, over the whole timeline: six generations although a reference person is set
  check(await pressed() === 'w', 'whole family is not the default chart');
  check(await ids() === '@I12@ @I10@ @I7@ @I9@ @I4@ @I6@ @I2@ @I1@ @I14@', 'whole family chart does not hold every line');
  check(await p.locator('#treebody li li li li li li .nd').count() === 1, 'whole family chart does not reach the sixth generation');
  // a click chooses a person, a second click lets them go
  await p.click('#treebody .nd[data-p="@I4@"]');
  check(await p.evaluate(() => S.sel.id === '@I4@' && document.querySelector('#treebody .root b').textContent === 'Augustin VERNHET'), 'a click does not choose the person');
  await p.click('#treebody .nd[data-p="@I4@"]');
  check(await p.evaluate(() => S.sel.type === 'year' && tree.rootId === null && !document.querySelector('#treebody .root')), 'a second click does not let the person go');
  // contemporaries ticked: only the living of the year; unticked: everybody again
  await p.check('#trNow'); check(await ids() === '@I7@ @I4@ @I6@ @I2@', 'contemporaries of 1936 not trimmed to the living');
  await p.uncheck('#trNow'); check((await ids()).split(' ').length === 9, 'unticking contemporaries does not bring everybody back');
  // a chart button pressed twice goes back to the whole family
  await p.click('#trMode button[data-m=d]'); await p.evaluate(() => selectPerson('@I4@', false));
  check(await p.evaluate(() => document.querySelector('#treebody .root b').textContent) === 'Augustin VERNHET', 'descendants chart not on the selected person');
  await p.click('#treebody .trnav button[data-p="@I7@"]');
  check(await p.evaluate(() => document.querySelector('#treebody .root b').textContent) === 'Firmin VERNHET', 'cannot move up to a parent');
  check(await p.locator('#treebody .tv li li li li .nd').count() === 1, 'descendants of Firmin do not reach Camille');
  await p.click('#trMode button[data-m=d]'); check(await pressed() === 'w', 'a second click on the chart button does not go back to the whole family');
  check(await p.evaluate(() => document.querySelector('#treebody .root b').textContent) === 'Firmin VERNHET', 'the chosen person is not framed in the whole family');
  await p.evaluate(() => selectPerson('@I4@', false)); await p.click('#trMode button[data-m=h]');
  check(await p.locator('#treebody .hg .tv.up .root').count() === 1 && await p.locator('#treebody .hgd .nd').count() >= 2, 'hourglass lacks ancestors or descendants');
  await p.selectOption('#trDir', 'h'); check(await p.locator('#treebody .hgh .th.rev .nd').count() >= 2, 'horizontal hourglass lacks descendants');
  await p.click('#trMode button[data-m=f]'); check(await p.locator('#treebody svg.fan g.fs').count() >= 7, 'fan chart not drawn');
  await p.locator('#treebody g[data-p="@I7@"]').click(); check(await p.evaluate(() => tree.rootId) === '@I7@', 'a fan sector does not open the person');
  await p.emulateMedia({media: 'print'});
  check(await p.evaluate(() => getComputedStyle($('#map')).display === 'none' && getComputedStyle($('#panel')).display === 'none' && getComputedStyle($('#tree')).position === 'static'), 'print layout does not show the tree alone');
  await p.emulateMedia({media: 'screen'});
  await done(p, 'tree');
});

await step('tree view on a phone and a tablet: the tree has room and opens on the oldest ancestor', async () => {
  // measured: 230 px here, 198 px with the fonts of the CI runner; the reported fault was 65 px
  for (const [w, h, minH] of [[390, 664, 160], [900, 700, 300]]) {
    const p = await page('?lang=fr&view=tree&year=1936', {viewport: {width: w, height: h}, isMobile: w < 500, hasTouch: w < 500, deviceScaleFactor: 1});
    const r = await p.evaluate(() => { const T = $('#tree').getBoundingClientRect(), b = $('#treebar').getBoundingClientRect(), t = $('#time').getBoundingClientRect(), j = document.querySelector('#treebody .nd[data-p="@I12@"]').getBoundingClientRect();
      return {h: T.height, overlap: b.top < t.bottom - 1 && b.right > t.left && b.left < t.right, under: T.top >= b.bottom - 1, seen: j.top >= T.top - 1 && j.bottom <= T.bottom + 1 && j.left >= T.left - 1 && j.right <= T.right + 1}; });
    check(r.h >= minH, w + ' px wide: the tree area is only ' + Math.round(r.h) + ' px high');
    check(!r.overlap && r.under, w + ' px wide: the tree tools overlap the timeline or the tree');
    check(r.seen, w + ' px wide: the oldest ancestor is not in view when the tree opens');
    await done(p, 'tree on ' + w + ' px');
  }
});

// what a visitor does without thinking: keys, Back button, step buttons, settings kept, a header that never pushes the map away
await step('ease of use: keyboard, settings panel, search, Back button, year buttons, options kept', async () => {
  const p = await page('?lang=fr'), ev = f => p.evaluate(f);
  await p.focus('#setbtn'); await p.keyboard.press('Space');
  check(await ev(() => !$('#settings').hidden && !S.playing && document.activeElement.id === 'setX'), 'Space on the Settings button does not simply open the settings');
  await p.keyboard.press('Escape'); check(await ev(() => $('#settings').hidden && document.activeElement.id === 'setbtn'), 'Escape does not close the settings');
  await p.fill('#q', 'vernhet'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); const name = await ev(() => document.activeElement.textContent); await p.keyboard.press('Enter');
  check(name && name.startsWith(await ev(() => S.sel.type === 'person' ? P(S.sel.id).name : '?')), 'arrows and Enter do not open a person found: ' + name);
  await p.goBack(); check(await ev(() => S.sel.type === 'year'), 'the Back button does not return to the year');
  await p.goForward(); await p.click('#viewbtn'); await p.goBack(); check(await ev(() => !tree.on && S.sel.type === 'person'), 'the Back button does not leave the tree');
  await p.click('#panel [data-back]');
  const y = await ev(() => S.year); await p.click('#ynext'); check(await ev(() => S.year) === y + 1, 'the next year button does not move by one year');
  await p.click('#yprev'); await p.click('#yprev'); check(await ev(() => S.year) === y - 1, 'the previous year button does not move by one year');
  const h = await (await p.$('#histo')).boundingBox(); await p.mouse.click(h.x + 8, h.y + 10); check(await ev(() => S.year === S.minY), 'a click on the curve does not go to that year');
  await ev(() => { S.sel = {type: 'places'}; renderPanel(); setView(true); document.querySelector('#panel [data-place]').click(); });
  check(await ev(() => !tree.on && !$('#placing').hidden), 'placing a town by hand does not show the map and what to do');
  await p.keyboard.press('Escape'); check(await ev(() => !placing && $('#placing').hidden), 'Escape does not give up placing a town');
  await ev(() => { $('#anon').click(); $('#lines').click(); $('#follow').click(); }); await p.reload(); await p.waitForFunction(() => S.persons.size > 0 && S.world);
  check(await ev(() => $('#anon').checked && !$('#lines').checked && !$('#follow').checked), 'the options chosen are lost on the next visit');
  await done(p, 'ease of use');
});

await step('header and map in every language, from a small phone to a computer', async () => {
  // twice: with the fonts of this machine, then with wide letters, since a phone may not have the page's first choice
  for (const wide of [false, true]) { const p = await page('');
  if (wide) await p.evaluate(() => { for (const v of ['--f-body', '--f-display']) document.documentElement.style.setProperty(v, 'DejaVu Sans, Verdana, sans-serif'); for (const e of document.querySelectorAll('body, button, select, input, label')) e.style.fontFamily = 'DejaVu Sans, Verdana, sans-serif'; });
  for (const [w, h, max] of [[320, 568, 100], [390, 844, 100], [768, 1024, 100], [844, 390, 52], [1280, 720, 56]]) {
    await p.setViewportSize({width: w, height: h});
    const bad = await p.evaluate(async max => { const out = [];
      for (const l of Object.keys(LANGS)) { setLang(l); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const b = document.querySelector('.bar'), r = cv.getBoundingClientRect(), side = document.documentElement.scrollWidth > innerWidth;
        if (b.offsetHeight > max || side || Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) out.push(l + ' ' + b.offsetHeight + ' px' + (side ? ', wider than the screen' : '') + (Math.abs(r.height - H) > 1 ? ', map distorted' : '')); }
      return out; }, max);
    check(!bad.length, w + ' x ' + h + (wide ? ', wide letters' : '') + ': ' + bad.join('; '));
  }
  await done(p, 'header'); }
  const t = await page('?lang=fr', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}), size = () => t.evaluate(() => { const r = cv.getBoundingClientRect(); return Math.abs(r.height - H) < 1 ? Math.round(H) : -1; });
  const a = await size(); await t.tap('#grip'); await t.waitForTimeout(150); const b = await size(); await t.tap('#grip'); await t.waitForTimeout(150);
  check(a > 0 && b > a + 200 && await size() === a, 'on a phone the handle does not give the screen to the map and back: ' + a + ', ' + b);
  await done(t, 'handle on a phone');
});

await step('the person chosen is never hidden by the year card, and no name is written over another', async () => {
  for (const [w, h] of [[1366, 768], [768, 1024], [844, 390], [390, 664], [320, 568]]) {
    const p = await page('?lang=fr', {viewport: {width: w, height: h}, isMobile: w < 900, hasTouch: w < 900, deviceScaleFactor: 1});
    const r = await p.evaluate(() => { const hid = [], T = $('#time'); let n = 0;
      for (const y of [1840, 1880, 1905, 1936, 1960, 1990, 2020]) { setYear(y, 2); fitAll(true);
        for (const q of yearData(y).living) { selectPerson(q.id, false); if (S.target) { Object.assign(S.cam, S.target); S.target = null; } const l = locAt(q, y); if (!l) continue;
          const Q = S.places.get(l.k), X = sx(mx(Q.lon)), Y = sy(my(Q.lat)); n++; if (X < 20 || X > W - 20 || Y < 15 || Y > H - 15 || X < T.offsetLeft + T.offsetWidth && Y < T.offsetTop + T.offsetHeight) hid.push(y + ' ' + q.id); } }
      return {n, hid}; });
    check(r.n > 20 && !r.hid.length, w + ' x ' + h + ': person hidden after a choice: ' + r.hid.slice(0, 4).join(', '));
    if (w === 1366) {
      const names = await p.evaluate(() => { S.sel = {type: 'year'}; setYear(1905, 2); fitAll(true); const seen = [], old = ctx.fillText; ctx.fillText = function (s, x, y) { seen.push(s); return old.apply(this, arguments); }; frame(); ctx.fillText = old; return seen; });
      check(names.length > 10 && names.filter(s => s === 'Alès').length === 1, 'Alès is written ' + names.filter(s => s === 'Alès').length + ' times on the map');
      check(await p.evaluate(() => S.cam.z) < 10.6, 'the first view is too close to show where the family lives');
    }
    await done(p, 'choice at ' + w + ' px');
  }
});

// faults found by the review of December 2026
await step('no way to get stuck: damaged storage, impossible files, frames without storage', async () => {
  const p = await page('?lang=fr'), ev = (f, a) => p.evaluate(f, a), up = async (name, text) => { await p.setInputFiles('#file', {name, mimeType: 'text/plain', buffer: Buffer.from(text)}); };
  const one = (n, date) => '0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME ' + n + ' /Testard/\n1 BIRT\n2 DATE ' + date + '\n0 TRLR';
  await up('future.ged', one('Anne', 2190)); await p.waitForFunction(() => S.fileName === 'future.ged'); await p.reload(); await p.waitForFunction(() => S.persons.size > 0 && S.world);
  check(await ev(() => S.fileName === 'future.ged' && W > 0), 'a tree with an impossible year does not open again');
  await ev(() => { localStorage.setItem('cg.manual', 'null'); localStorage.setItem('cg.custom.future.ged', 'null'); }); await p.reload(); await p.waitForFunction(() => S.persons.size > 0 && S.world, null, {timeout: 8000});
  // a refused file says so, even while playing or with the text version open, and the way back works
  await ev(() => { S.sel = {type: 'chrono'}; renderPanel(); setPlaying(true); }); await up('x.txt', 'nothing useful'); await p.waitForFunction(() => /Fichier non/.test($('#panel').textContent)); await p.waitForTimeout(400);
  check(await ev(() => /Fichier non/.test($('#panel').textContent) && !S.playing), 'the message about a refused file does not stay'); await p.click('#panel [data-back]'); check(await ev(() => !/Fichier non/.test($('#panel').textContent)), 'the message about a refused file does not go away');
  // "Forget my file" asks first, then leaves nothing
  await ev(() => { const i = $('#tpl'); i.value = 'https://example.org/{id}'; i.onchange({target: i}); }); let asked = 0; p.on('dialog', d => { asked++; asked === 1 ? d.dismiss() : d.accept(); });
  await p.click('#setbtn'); await p.click('#forget'); check(await ev(() => S.fileName === 'future.ged'), 'the file is forgotten although the visitor said no');
  await p.click('#forget'); check(asked === 2 && await ev(() => S.isSample && !$('#tpl').value && !Object.keys(localStorage).some(k => /^cg\.(ged|name|tpl|manual)/.test(k))), 'the file is not completely forgotten');
  await done(p, 'damaged storage');
  const f = await browser.newPage({viewport: {width: 1000, height: 700}}), errs = []; f.on('pageerror', e => errs.push(e.message)); await f.goto(base + 'world.json');
  await f.setContent('<iframe sandbox="allow-scripts" width="900" height="600" src="' + base + 'index.html?lang=fr"></iframe>'); const fr = f.frames()[1] || await f.waitForEvent('frameattached');
  await fr.waitForFunction(() => typeof S !== 'undefined' && S.persons.size === 14, null, {timeout: 10000}).catch(() => check(false, 'the page does not start in a sandboxed frame: ' + errs.join(' | '))); await f.close();
});

await step('small faults: search, custom title, follow option, regions, detailed map, undated person, printing', async () => {
  const p = await page('?lang=fr'), ev = (f, a) => p.evaluate(f, a); let tiles = 0; await p.route('https://tile.openstreetmap.org/**', async r => { tiles++; await new Promise(d => setTimeout(d, 300)); await r.fulfill({status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')}).catch(() => {}); });
  await ev(() => { $('#tilesOpt').click(); $('#tilesOpt').click(); }); await p.waitForTimeout(700); check(tiles <= 1, 'OpenStreetMap is still asked for ' + tiles + ' images after the option was switched off');
  // a custom title: Escape gives up, nothing is saved
  await ev(() => selectPerson('@I7@', true)); const title = await ev(() => $('#ttl').textContent); await p.click('#panel [data-edit]'); await p.keyboard.type('zzz'); await p.keyboard.press('Escape');
  check(await ev(() => $('#ttl').textContent) === title, 'Escape keeps the title that was being typed');
  // the map stays where it is when it must not follow the family
  await ev(() => { $('#follow').click(); S.target = null; S.cam.x += .01; }); const x = await ev(() => S.cam.x); await ev(() => setPlaying(true)); await p.waitForTimeout(600); await ev(() => setPlaying(false)); check(await ev(() => S.cam.x) === x, 'the map moves during playback although it must not follow the family');
  // only the outlines on screen are drawn, and today's regions stay when the borders of the time are off
  await ev(() => { setYear(1905, 2); fitAll(true); S.cam.z = 11; dirty(); }); await p.waitForTimeout(300);
  check(await ev(() => { const g = reg.vis.flatMap(r => r.g); return g.length > 20 && g.filter(f => f.w).length < g.length / 2; }), 'the outline of whole countries is drawn for a few kilometres on screen');
  await ev(() => { setYear(1890, 2); S.cam = {x: mx(10.5), y: my(51), z: 6}; $('#histOpt').click(); }); await p.waitForTimeout(500);
  check(await ev(() => !histRegs(1890).length && reg.act.length === 0), 'historical regions still hide those of today when the borders of the time are off');
  await p.emulateMedia({media: 'print'}); check(await ev(() => getComputedStyle($('#mapwrap')).display !== 'none' && getComputedStyle($('#map')).display !== 'none' && getComputedStyle($('#time')).display !== 'none'), 'the map view prints a blank page'); await p.emulateMedia({media: 'screen'});
  await p.setInputFiles('#file', {name: 'u.ged', mimeType: 'text/plain', buffer: Buffer.from('0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Anne /Saint-Clair/\n1 BIRT\n2 DATE 1850\n0 @I2@ INDI\n1 NAME Augustin /Testard/\n1 DEAT Y\n0 TRLR')}); await p.waitForFunction(() => S.fileName === 'u.ged');
  for (const [q, n] of [['sain', 1], ['saint', 1], ['st clair', 1], ['aug', 1]]) { await p.fill('#q', q); check(await p.locator('#qres button').count() === n && (q === 'aug' || /SAINT-CLAIR/.test(await p.innerText('#qres'))), 'search "' + q + '": ' + await p.innerText('#qres')); }
  await p.fill('#q', ''); await ev(() => selectPerson('@I2@', true)); check(!/\b0\b|null|undefined|NaN/.test(await p.innerText('#panel')), 'a person without any date: ' + (await p.innerText('#panel')).slice(0, 160));
  await done(p, 'small faults');
});

await step('files: CSV, Excel, OpenDocument, GEDCOM 7 package, Gramps, GeneWeb', async () => {
  const p = await page('?lang=fr');
  for (const [name, buf, n] of [['t.csv', CSV, 6], ['t.xlsx', XLSX, 2], ['t.ods', ODS, 2], ['t.gdz', GDZ, 14], ['t.gramps', GRAMPS, 3], ['t.gpkg', GPKG, 3], ['t.xml', Buffer.from(GRAMPS_XML), 3], ['t.gw', GW, 3]]) {
    await p.setInputFiles('#file', {name, mimeType: 'application/octet-stream', buffer: buf});
    await p.waitForFunction(f => S.fileName === f, name);
    check(await p.evaluate(() => S.persons.size) === n, name + ': wrong number of people');
    if (/gramps|gpkg|xml/.test(name)) check(await p.evaluate(() => { const Q = S.places.get('Alès, Gard, France'); return Q && Q.q === 'gedcom' && Math.abs(Q.lat - 44.125) < 1e-3 && [...S.persons.values()].some(p => p.name === 'Augustin VERNHET' && p.b === 1902); }), name + ': places, coordinates or dates not read');
  }
  await done(p, 'files');
});

await step('adoptive parents: names, legend, tree, fan, Gramps', async () => {
  const p = await page('?lang=fr'), ev = (f, a) => p.evaluate(f, a), I = (id, name, sex, year, end, ...more) => ['0 @' + id + '@ INDI', '1 NAME ' + name, '1 SEX ' + sex, '1 BIRT', '2 DATE ' + year, '2 PLAC Mende, Lozère, France', ...(end ? ['1 DEAT', '2 DATE ' + end] : []), ...more];
  const ged = ['0 HEAD', '1 CHAR UTF-8', ...I('X', 'Léa /Testard/', 'F', 1910, 1990, '1 FAMC @FB@', '1 FAMC @FA@', '2 PEDI adopted'), ...I('A', 'Alain /Pages/', 'M', 1880, 1960), ...I('B', 'Berthe /Roux/', 'F', 1882, 1961), ...I('C', 'Cyril /Pages/', 'M', 1908, 1980), ...I('G', 'Gaston /Pages/', 'M', 1850, 1930), ...I('P', 'Pierre /Testard/', 'M', 1885, 1915), ...I('M', 'Marie /Dupin/', 'F', 1886, 1916),
    '0 @FA@ FAM', '1 HUSB @A@', '1 WIFE @B@', '1 CHIL @C@', '1 CHIL @X@', '0 @FB@ FAM', '1 HUSB @P@', '1 WIFE @M@', '1 CHIL @X@', '0 @FG@ FAM', '1 HUSB @G@', '1 CHIL @A@', '0 TRLR'].join('\n');
  const up = async (name, text) => { await p.setInputFiles('#file', {name, mimeType: 'text/plain', buffer: Buffer.from(text)}); await p.waitForFunction(f => S.fileName === f, name); };
  check(!/adoption/.test(await p.textContent('#legend')), 'the legend speaks of adoption for a family without any');
  await up('adoption.ged', ged); check(/sang ou l’adoption/.test(await p.textContent('#legend')), 'the legend does not say that the colour covers adoption');
  await ev(() => { setYear(1912, 2); selectPerson('@A@', true); }); check(await p.textContent('#ttl') === 'père adoptif de Léa', 'title of the adoptive father: ' + await p.textContent('#ttl')); check(/fille adoptive/.test(await p.textContent('#panel')), 'the sheet of the adoptive father does not name his adopted daughter');
  await ev(() => selectPerson('@C@', true)); check(await p.textContent('#ttl') === 'frère adoptif de Léa' && !/Ancêtre commun/.test(await p.textContent('#panel')), 'adoptive brother: ' + (await p.textContent('#panel')).slice(0, 200));
  // every chart says which link is an adoption: words in the box, dashed line
  await ev(() => selectPerson('@X@', true)); await p.click('#viewbtn');
  for (const [m, n] of [['w', 1], ['a', 2], ['h', 2]]) { await ev(k => { tree.pref = k; tree.html = ''; renderTree(); }, m); const r = await ev(() => [...document.querySelectorAll('#treebody li.ad')].map(li => getComputedStyle(li, '::after').borderLeftStyle + getComputedStyle(li, '::after').borderTopStyle + (/adopti/.test(li.querySelector('.nd').textContent) ? ' said' : ''))); check(r.length === n && r.every(x => /dashed/.test(x) && / said/.test(x)), 'chart ' + m + ': adoption not shown: ' + r.join(' | ')); }
  await up('adopted-only.ged', ged.replace('1 FAMC @FB@\n', '').replace('1 WIFE @M@\n1 CHIL @X@', '1 WIFE @M@')); await ev(() => { tree.pref = 'f'; tree.html = ''; renderTree(); });
  check(await p.locator('#treebody g.fs.adp').count() === 2 && /par adoption/.test(await p.getAttribute('#treebody g.fs.adp', 'aria-label')), 'the fan does not show the adoptive parents as such');
  await up('adoption.gramps', GRAMPS_XML.replace('<childref hlink="_i3"/>', '<childref hlink="_i3" mrel="Birth" frel="Adopted"/>')); await ev(() => { S.ref = '@I3@'; S.kinCache.clear(); });
  check(await ev(() => titleOf('@I1@').text) === 'père adoptif d’Augustin' && await ev(() => titleOf('@I2@').text) === 'mère d’Augustin · Sosa 3', 'Gramps: ' + await ev(() => titleOf('@I1@').text + ' / ' + titleOf('@I2@').text));
  await done(p, 'adoption');
});

await step('published tree hides people presumed living', async () => {
  const p = await page('?lang=fr&file=test-tree.ged&year=2000');
  await p.waitForFunction(() => pub.on);
  const r = await p.evaluate(() => ({names: yearData(2000).living.map(x => x.name), chip: $('#refchip').textContent, stored: localStorage.getItem('cg.ged')}));
  check(!r.names.includes('Camille VERNHET') && !/Camille/.test(r.chip), 'a living person is visible in a published tree');
  check(!r.stored, 'a published tree was stored in the browser');
  await done(p, 'published');
});

await step('historical borders, export, keyboard', async () => {
  const p = await page('?lang=fr&year=1905');
  await p.waitForFunction(() => /1900/.test($('#histnote').textContent), null, {timeout: 10000});
  await p.evaluate(() => { setYear(1890, 2); S.target = null; Object.assign(S.cam, {x: mx(6.6), y: my(48.6), z: 6}); dirty(); });
  await p.waitForFunction(() => reg.shown && reg.hist.length && /1880/.test($('#histnote').textContent) && /régions actuelles/.test($('#histnote').textContent), null, {timeout: 10000});
  check(await p.evaluate(() => reg.hist.some(h => h.y0 === 1871 && h.y1 === 1918) && [...reg.ld.values()].some(r => r.ok)), 'regions or Alsace-Lorraine not loaded');
  check(await p.evaluate(() => { LANG = 'de'; hist.names = null; const n = histName('Kingdom of France'); LANG = 'fr'; hist.names = null; return n === 'Königreich Frankreich'; }), 'former state names not translated');
  // historical regions: the right ones for the year, named in the language, over the colours of the map; today's Länder give way, French départements stay
  const regs = await p.evaluate(() => {
    const at = (y, lo, la) => { S.year = y; return histRegs(y).filter(h => covers.isPointInPath(h.f, mx(lo) * 1000, my(la) * 1000, 'evenodd')).map(h => (h.n[1] || h.n[0]) + (h.v > 1 ? '*' : '')); };
    const r = {breslau: at(1880, 17.03, 51.1), koenigsberg: at(1905, 20.5, 54.7), munich: at(1850, 11.57, 48.13), prague: at(1900, 14.42, 50.08), naples: at(1840, 14.6, 40.95), trent: at(1600, 11.35, 46.5), arlon: at(1830, 5.8, 49.7), burgos: at(1900, -3.7, 42.35), evora: at(1950, -7.9, 38.55), warsaw: at(1850, 21, 52.2), vienna: at(2000, 16.4, 48.2)};
    S.year = 1880; histRegs(1880); const left = cc => { const c = reg.ld.get(cc); if (!c || !c.ok) return null; regLeft(c); return [c.g.length, c.f.length]; };
    return {...r, de: left('DE'), fr: left('FR')};
  });
  const want = {breslau: 'Silésie (Prusse)', koenigsberg: 'Prusse-Orientale', munich: 'Bavière,Haute-Bavière*', prague: 'Bohême', naples: 'Royaume des Deux-Siciles', trent: 'Cercle d’Autriche', arlon: 'Grand-duché de Luxembourg', burgos: 'Vieille-Castille', evora: 'Haut-Alentejo', warsaw: 'Royaume de Pologne', vienna: ''};
  for (const k in want) check(regs[k].join() === want[k], `historical region at ${k}: ${regs[k].join() || 'none'}`);
  check(regs.de && regs.de[0] === 0 && regs.fr && regs.fr[0] === regs.fr[1], "today's subdivisions under historical regions: " + JSON.stringify([regs.de, regs.fr]));
  // the rest of the world: its files are loaded when it is on screen; owner in brackets, true years, approximate outlines marked
  await p.evaluate(() => { S.target = null; Object.assign(S.cam, {x: .5, y: .4, z: 1}); regLoad(); });
  await p.waitForFunction(() => ['Martinique', 'Sokoto Caliphate', 'Siam', 'Kingdom of Hawaii'].every(n => reg.hist.some(h => h.w && h.n[0].startsWith(n))), null, {timeout: 10000});
  const far = await p.evaluate(() => {
    const at = (y, lo, la) => { S.year = y; return histRegs(y).filter(h => covers.isPointInPath(h.f, mx(lo) * 1000, my(la) * 1000, 'evenodd')).map(h => histRegName(h) + ' ' + histRegYears(h) + (h.q ? ' ~' : '')).join(' + '); };
    LANG = 'fr'; reg.y = null;
    const r = {
      martinique1700: at(1700, -61.02, 14.65), martinique2000: at(2000, -61.02, 14.65), guadeloupe1812: at(1812, -61.62, 16.2), barth: at(1850, -62.83, 17.9), stCroix1900: at(1900, -64.75, 17.73), stCroix1920: at(1920, -64.75, 17.73),
      haiti1780: at(1780, -72.33, 19), haiti1830: at(1830, -70.2, 18.9), jamaica: at(1600, -76.8, 18.05), quebec: at(1750, -71.2, 46.8), texas: at(1840, -98, 31), bogota: at(1825, -74, 4.6),
      charleston: at(1850, -81.6, 38.35), austin: at(1851, -97.7, 30.3), bismarck: at(1885, -100.8, 46.8), nashville: at(1785, -86.8, 36.2),
      ouaga1950: at(1950, -1.5, 12.4), ouaga1940: at(1940, -1.5, 12.4), congo: at(1950, 24, -3), sokoto: at(1850, 5.3, 13), tana: at(1930, 47.5, -18.9), mauritius: at(1700, 57.55, -20.25),
      poona: at(1780, 74.5, 18.5), ceylon: at(1930, 80.6, 7.9), hanoi: at(1930, 105.8, 21), bangkok: at(1850, 100.5, 14.5), java: at(1900, 110, -7.5), persia: at(1800, 53, 32), damascus: at(1925, 36.3, 33.5),
      tahiti1830: at(1830, -149.4, -17.65), tahiti1850: at(1850, -149.4, -17.65), samoa: at(1905, -172.45, -13.62), tonga: at(1905, -175.2, -21.2), france: at(2000, 2, 47)};
    LANG = 'de'; r.guam = at(1905, 144.8, 13.45); LANG = 'fr'; return r;
  });
  const wantFar = {
    martinique1700: 'Martinique (France) 1635–1794', martinique2000: 'Martinique (France) 1814–', guadeloupe1812: 'Guadeloupe (Grande-Bretagne) 1810–1814', barth: 'Saint-Barthélemy (Suède) 1784–1878', stCroix1900: 'Antilles danoises (Danemark) 1815–1917', stCroix1920: 'Îles Vierges (États-Unis) 1917–',
    haiti1780: 'Saint-Domingue (France) 1697–1804 ~', haiti1830: 'Haïti (île entière) 1822–1844', jamaica: 'Jamaïque (Espagne) 1509–1655', quebec: 'Nouvelle-France (France) 1608–1763 ~', texas: 'République du Texas 1836–1845 ~', bogota: 'Grande Colombie 1819–1830 ~',
    charleston: 'Virginie 1776–', austin: 'Texas (États-Unis) 1845–', bismarck: 'Territoire du Dakota 1861–1889', nashville: 'Caroline du Nord 1776–',
    ouaga1950: 'Haute-Volta (France) 1947–1960', ouaga1940: '', congo: 'Congo belge (Belgique) 1908–1960', sokoto: 'Califat de Sokoto 1804–1903 ~', tana: 'Madagascar (France) 1897–1960', mauritius: 'Maurice (Pays-Bas) 1638–1710',
    poona: 'Confédération marathe 1674–1818 ~', ceylon: 'Ceylan (Grande-Bretagne) 1796–1948', hanoi: 'Tonkin (France) 1883–1949', bangkok: 'Siam 1782–1939 ~', java: 'Indes orientales néerlandaises (Pays-Bas) 1800–1949 ~', persia: 'Perse 1501–1935 ~', damascus: 'Syrie et Liban (mandat) (France) 1920–1946 ~',
    tahiti1830: 'Royaume de Tahiti 1791–1842', tahiti1850: 'Tahiti et Moorea (France) 1842–', samoa: 'Samoa allemandes (Allemagne) 1900–1914', tonga: 'Tonga (Grande-Bretagne) 1900–1970', france: '', guam: 'Guam (Vereinigte Staaten) 1898–'};
  for (const k in wantFar) check(far[k] === wantFar[k], `historical region outside Europe, ${k}: ${far[k] || 'none'}`);
  // the eastern tip of Russia lies across the 180th meridian: it must not draw a band around the world
  check(await p.evaluate(() => { const at = (lo, la) => covers.isPointInPath(S.worldPath, mx(lo) * 1000, my(la) * 1000, 'evenodd'); return !at(0, 67) && !at(-30, 71.2 - 5) && at(-175, 67) && at(170, 67); }), 'land drawn in the sea north of Europe');
  await p.focus('#map'); await p.keyboard.press('PageDown'); await p.keyboard.press('Enter');
  check(await p.evaluate(() => S.sel.type !== 'year'), 'keyboard cannot open a place on the map');
  await done(p, 'borders');
});

await step('share studio: image', async () => {
  const p = await page('?lang=fr&year=1990');
  // the share menu of the device is replaced by a witness
  await p.evaluate(() => { window.sent = []; Object.defineProperty(navigator, 'canShare', {configurable: true, value: d => d.files.length === 1}); Object.defineProperty(navigator, 'share', {configurable: true, value: async d => { sent.push([d.files[0].name, d.files[0].type, d.files[0].size, Object.keys(d).join()]); }});
    window.said = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (this.canvas.id === 'stCv') said.push(String(t)); return f.call(this, t, ...a); }; });
  await p.click('#sharebtn');
  check(await p.evaluate(() => $('#studio').open && !S.playing), 'the studio did not open');
  const sizes = {};
  for (const f of ['v', 's', 'l', 'e']) { await p.click(`#stFmt [data-v=${f}]`); sizes[f] = await p.evaluate(() => [$('#stCv').width, $('#stCv').height].join('x')); }
  check(sizes.v === '1080x1920' && sizes.s === '1080x1080' && sizes.l === '1920x1080' && /^2400x\d+$|^\d+x2400$/.test(sizes.e), 'image sizes: ' + JSON.stringify(sizes));
  await p.waitForFunction(() => studio.png); await p.click('#stShare'); await p.waitForFunction(() => sent.length === 1);
  const s = await p.evaluate(() => sent[0]);
  check(s[0] === 'genealomap-1990.png' && s[1] === 'image/png' && s[2] > 20000 && s[3] === 'files', 'shared image: ' + s.join());
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#stSave')]);
  check(/\.png$/.test(dl.suggestedFilename()), 'image export did not produce a PNG');
  // people presumed living: absent from the picture, which says so; back when the box is unticked
  const look = () => p.evaluate(() => { said = []; stDraw(); const c = stCounts(); return {n: onStage(stScene(), () => viewData(1990).living.map(x => x.alive)), y1: c.y1, said: said.join('|')}; });
  const hid = await look(); await p.uncheck('#shLiving'); const all = await look(); await p.check('#shLiving');
  check(hid.n.length && !hid.n.includes(true) && all.n.includes(true) && all.y1 > hid.y1, 'living people in a shared image: ' + JSON.stringify([hid.n, all.n]));
  check(/présumées vivantes non montrées/.test(hid.said) && !/présumées vivantes/.test(all.said), 'the picture does not say that living people are left out');
  check(await p.evaluate(() => { const own = S.year; let bad = 0; for (let y = S.minY; y <= S.maxY; y++) for (const l of onStage({...stScene(), year: y}, () => stEvents(y))) for (const q of S.persons.values()) if (q.alive && l.includes(q.name)) bad++; return bad === 0 && S.year === own && !share.on; }), 'a living person is announced in a shared image');
  // a life, only of someone who can be shown
  check(await p.evaluate(() => !!studio.life && !P(studio.life).alive || !studio.life), 'the life of a living person is offered');
  await p.click('#stX'); await p.waitForFunction(() => !studio.open && !$('#studio').open, null, {timeout: 5000});
  // the tree: boxes and fan, names of the living replaced
  for (const c of ['w', 'f']) {
    await p.evaluate(c => { tree.pref = c; setView(true); $('#sharebtn').click(); }, c); await p.waitForFunction(() => studio.png, null, {timeout: 10000});
    const r = await p.evaluate(() => ({what: studio.what.i, w: $('#stCv').width, said: said.join('|'), page: $('#treebody').textContent}));
    check(r.what === 'tree' && r.w > 600, 'tree picture: ' + r.what + ' ' + r.w);
    if (c === 'w') check(/Baptiste VERNHET/.test(r.said) && /Personne vivante/.test(r.said) && !/\|Camille/.test(r.said), 'tree picture: names');
    check(/Camille/.test(r.page), 'the tree on the page lost its names');
    await p.evaluate(() => { said = []; $('#stX').click(); setView(false); }); await p.waitForFunction(() => !studio.open);
  }
  await done(p, 'studio image');
});

await step('share studio: video', async () => {
  const p = await page('?lang=en&year=1900');
  await p.evaluate(() => { studio.test = 1.5; const g = [...S.persons.values()].find(q => !q.alive && q.name.startsWith('Julien')); selectPerson(g.id, true); });
  await p.click('#sharebtn'); await p.click('#stKind [data-v=v]'); await p.selectOption('#stWhat', 'life');
  check(await p.evaluate(() => [$('#stCv').width, $('#stCv').height].join('x')) === '720x1280', 'video size');
  await p.click('#stRec'); await p.waitForFunction(() => studio.rec && studio.rec.mr, null, {timeout: 15000});
  await p.waitForFunction(() => studio.blob, null, {timeout: 30000});
  const v = await p.evaluate(() => ({n: studio.name, s: studio.blob.size, t: studio.blob.type, m: $('#shMsg').textContent, y: S.year, o: [$('#stSave').hidden, $('#stAgain').hidden, $('#stRec').hidden].join()}));
  check(/^genealomap-1936-2011\.(mp4|webm)$/.test(v.n) && /^video\//.test(v.t) && v.s > 5000 && /ready/.test(v.m), 'video: ' + JSON.stringify(v));
  check(v.o === 'false,false,true' && v.y !== 2011, 'state after the recording: ' + v.o + ' ' + v.y);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#stSave')]); check(dl.suggestedFilename() === v.n, 'video not saved');
  await p.click('#stAgain'); check(await p.evaluate(() => !studio.blob && !$('#stRec').hidden), 'cannot start again');
  // closing while recording drops the video
  await p.click('#stRec'); await p.waitForFunction(() => studio.rec && studio.rec.mr, null, {timeout: 15000}); await p.click('#stX'); await p.waitForFunction(() => !studio.rec, null, {timeout: 10000});
  check(await p.evaluate(() => !studio.blob && !studio.open), 'a dropped recording was kept');
  await done(p, 'studio video');
});

for (const [host, dir] of [['', ''], [' (host that redirects index.html)', 'pages/']]) await step('installable, and works offline once visited' + host, async () => {
  const ctx = await browser.newContext({viewport: {width: 1300, height: 800}});
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(base + dir + 'index.html?lang=fr');
  await p.evaluate(() => navigator.serviceWorker.ready);
  // "ready" comes once everything is saved; the last file of the list proves it (waitForFunction would not wait for an async answer)
  check(await p.evaluate(async name => { const c = await caches.open(name); return !!(await c.match('world.json')) && !!(await c.match('hist/2010.json')); }, /const CACHE = '([^']+)'/.exec(readFileSync(join(root, 'sw.js'), 'utf8'))[1]), 'offline copy incomplete');
  check(await p.evaluate(() => fetch('app/manifest.webmanifest').then(r => r.json()).then(m => m.icons.length >= 2 && m.start_url === '../')), 'manifest not served');
  // another file of the folder opened in a tab must not take the place of the page in the offline copy
  const q = await ctx.newPage(); await q.goto(base + dir + 'world.json'); await q.waitForTimeout(300); await q.close();
  await ctx.setOffline(true);
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.persons.size === 14 && S.world, null, {timeout: 15000});
  await p.evaluate(() => setYear(1836, 2)); await p.waitForFunction(() => /1815/.test($('#histnote').textContent), null, {timeout: 10000});
  check(await p.evaluate(() => /enregistrée|saved/.test($('#offMsg').textContent)), 'offline status not shown');
  check(!p.errors.length, 'offline: page errors: ' + p.errors.join(' | '));
  await ctx.close();
});

await step('large fictional tree (20,000 people) plays smoothly', async () => {
  const p = await page('?lang=fr');
  await p.setInputFiles('#file', {name: 'big.ged', mimeType: 'text/plain', buffer: BIG});
  await p.waitForFunction(() => S.persons.size === 20000, null, {timeout: 120000});
  const r = await p.evaluate(async () => {
    setYear(1750, 2); await new Promise(r => setTimeout(r, 300));
    const long = []; const po = new PerformanceObserver(l => { for (const e of l.getEntries()) long.push(e.duration); }); po.observe({type: 'longtask'});
    $('#speed').value = '15'; const y0 = S.year; setPlaying(true); await new Promise(r => setTimeout(r, 3000)); setPlaying(false); po.disconnect();
    return {years: S.year - y0, worst: Math.max(0, ...long)};
  });
  check(r.years >= 20, 'playback too slow on a large tree: ' + r.years + ' years in 3 s');
  check(r.worst < 1000, 'a single step took ' + Math.round(r.worst) + ' ms on a large tree');
  await done(p, 'large tree');
});

await browser.close(); server.close();
if (failures.length) { console.error(failures.map(f => '✗ ' + f).join('\n')); console.error(`\n${failures.length} of ${count} checks failed`); process.exit(1); }
console.log(`browser run OK (${count} checks)`);
