// Kjør med: node tests/run.mjs        (LIVE=1 node tests/run.mjs tester også mot de ekte datatjenestene)
import assert from 'node:assert/strict';
import { lesGeoTiff } from '../js/tiff.js';
import { analyser, boks, fyllHull } from '../js/terreng.js';
import { omrade, wcsUrl, parseKulturminner, hentDtm, hentKulturminner } from '../js/kilder.js';
import { avstand } from '../js/geo.js';

let ok = 0;
const tester = [];
const test = (navn, fn) => tester.push([navn, fn]);

// Syntetisk terreng 300 × 300 m: skrått plan med bølger, en gravhaug (Ø 14 m, h 1,2 m), en rydningsrøys
// (Ø 5 m, h 0,6 m), en kullgrop med voll (Ø 5 m, dybde 0,8 m) og en hulvei (120 m lang, 4 m bred).
function terreng() {
  const w = 300; const h = 300; const z = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 200 + 0.05 * x + 0.03 * y + 2 * Math.sin(x / 40) * Math.cos(y / 55);
    const haug = (cx, cy, d, hh) => { const r = Math.hypot(x - cx, y - cy) / (d / 2); return r < 1 ? hh * (1 - r * r) : 0; };
    v += haug(80, 80, 14, 1.2) + haug(200, 90, 5, 0.6);
    const rg = Math.hypot(x - 90, y - 210);
    if (rg < 2.5) v -= 0.8 * (1 - (rg / 2.5) ** 2); else if (rg < 5) v += 0.3 * Math.sin((rg - 2.5) / 2.5 * Math.PI);
    if (x > 150 && x < 270) { const d = Math.abs(y - 230); if (d < 2) v -= 0.6 * (1 - (d / 2) ** 2); }
    z[y * w + x] = v;
  }
  return { z, w, h };
}

test('finner haug, røys, kullgrop og hulvei i syntetisk terreng', () => {
  const { z, w, h } = terreng();
  const res = analyser(z, w, h, { dx: 1, dy: 1 }, {});
  const naer = (x, y, typer) => res.kandidater.find((k) => typer.includes(k.type) && Math.hypot(k.x - x, k.y - y) < 4);
  const haug = naer(80, 80, ['haug']); assert.ok(haug, 'haug'); assert.ok(Math.abs(haug.diameter - 14) < 4, `diameter ${haug.diameter}`); assert.ok(haug.poeng >= 70);
  assert.ok(naer(200, 90, ['roys']), 'røys');
  const grop = naer(90, 210, ['kullgrop']); assert.ok(grop, 'kullgrop'); assert.ok(grop.voll > 0.05);
  assert.ok(res.kandidater.some((k) => k.type === 'hulvei' && Math.abs(k.y - 230) < 3), 'hulvei');
  assert.ok(res.kandidater.filter((k) => k.poeng >= 45).length <= 6, `for mange falske treff: ${res.kandidater.length}`);
});

test('boksfilter bevarer konstant flate og fyllHull fyller nodata', () => {
  const z = new Float32Array(50 * 40).fill(7);
  assert.ok(boks(z, 50, 40, 5).every((v) => Math.abs(v - 7) < 1e-5));
  z[100] = -32767; z[101] = NaN;
  const f = fyllHull(z, 50, 40).z; assert.equal(f[100], 7); assert.equal(f[101], 7);
});

test('GeoTIFF-leser: flislagt float32', () => {
  // Lag en minimal TIFF 3 × 2 med én flis 16 × 16.
  const w = 3; const h = 2; const tw = 16; const tags = [];
  const buf = new ArrayBuffer(8 + 2 + 12 * 12 + 4 + 64 + tw * tw * 4); const dv = new DataView(buf);
  dv.setUint16(0, 0x4949); dv.setUint16(2, 42, true); dv.setUint32(4, 8, true);
  const ekstra = 8 + 2 + 12 * 12 + 4; const data = ekstra + 64;
  dv.setFloat64(ekstra, 0.5, true); dv.setFloat64(ekstra + 8, 0.25, true); dv.setFloat64(ekstra + 16, 0, true);
  [0, 0, 0, 10, 60, 0].forEach((v, i) => dv.setFloat64(ekstra + 24 + i * 8, v, true)); // tiepoint: 6 doubles fra ekstra+24
  tags.push([256, 3, 1, w], [257, 3, 1, h], [258, 3, 1, 32], [259, 3, 1, 1], [277, 3, 1, 1], [322, 3, 1, tw], [323, 3, 1, tw], [324, 4, 1, data], [325, 4, 1, tw * tw * 4], [339, 3, 1, 3], [33550, 12, 3, ekstra], [33922, 12, 6, ekstra + 24]);
  dv.setUint16(8, tags.length, true);
  tags.forEach(([id, type, n, v], i) => { const p = 10 + i * 12; dv.setUint16(p, id, true); dv.setUint16(p + 2, type, true); dv.setUint32(p + 4, n, true); if (type === 3 && n === 1) dv.setUint16(p + 8, v, true); else dv.setUint32(p + 8, v, true); });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dv.setFloat32(data + (y * tw + x) * 4, 100 + y * 10 + x, true);
  const t = lesGeoTiff(buf);
  assert.equal(t.bredde, 3); assert.equal(t.hoyde, 2); assert.deepEqual([...t.z], [100, 101, 102, 110, 111, 112]);
  assert.equal(t.x0, 10); assert.equal(t.y0, 60); assert.equal(t.dx, 0.5); assert.equal(t.dy, 0.25);
});

test('område, WCS-adresse og WFS-tolkning', () => {
  const o = omrade(60.35, 10.5, 500);
  assert.equal(o.bredde, 500); assert.ok(Math.abs((o.nord - o.sor) * 111320 - 500) < 0.01);
  assert.match(wcsUrl(o), /crs=EPSG%3A4326/);
  const xml = `<wfs:member><app:Enkeltminne gml:id="x"><app:navn>Gravhaug</app:navn><app:kulturminneId>123-1</app:kulturminneId><app:vernetype>AUT</app:vernetype><app:enkeltminnekategori>E-ARK</app:enkeltminnekategori>
    <app:område><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>60.35 10.5 60.3501 10.5 60.3501 10.5002 60.35 10.5002 60.35 10.5</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></app:område></app:Enkeltminne></wfs:member>`;
  const [k] = parseKulturminner(xml, 'Enkeltminne');
  assert.equal(k.navn, 'Gravhaug'); assert.equal(k.vern, 'AUT'); assert.equal(k.geometri.type, 'MultiPolygon');
  assert.equal(avstand([10.5001, 60.35005], k.geometri), 0);
  assert.ok(Math.abs(avstand([10.5001, 60.3502], k.geometri) - 11.1) < 0.5);
});

if (process.env.LIVE) {
  test('LIVE: høydemodell og kulturminner ved et gravfelt i Gran', async () => {
    const o = omrade(60.3522, 10.5006, 300);
    const [buf, km] = await Promise.all([hentDtm(o), hentKulturminner(o)]);
    const t = lesGeoTiff(buf);
    assert.equal(t.bredde, 300); assert.ok(Math.abs(t.x0 - o.vest) < 1e-6);
    const res = analyser(t.z, t.bredde, t.hoyde, { dx: o.dx, dy: o.dy }, {});
    assert.ok(res.hoydeMin > 150 && res.hoydeMax < 400);
    assert.ok(km.enkeltminner.length > 5, 'enkeltminner');
    assert.ok(res.kandidater.some((k) => k.type === 'haug'));
  });
}

for (const [navn, fn] of tester) {
  try { await fn(); ok++; console.log(`✓ ${navn}`); } catch (e) { console.error(`✗ ${navn}\n  ${e.stack}`); process.exitCode = 1; }
}
console.log(`${ok}/${tester.length} tester ok`);
