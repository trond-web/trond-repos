// Skogskader fra European Forest Disturbance Atlas (EFDA, Viana-Soto & Senf, CC BY 4.0, versjon 3.0.0).
// EFDA er laget fra Landsat (30 m, 1985–2024) og angir årsaken til skader i skogen: vind/barkbiller, brann eller hogst.
// SkogIQ har pakket ut den siste skaden av vind/barkbiller eller brann for Norge (data/efda, ca. 3 MB, verktoy/efda.md).
// Filene ligger i appen, så nettleseren spør ingen tredjepart. Vindfall og barkbiller skilles ikke i EFDA.
// Ingen DOM – kan testes i Node. hentBlokk(bx, by) → Promise<Uint8Array(blokk²) | null>.
export const EFDA = {
  navn: 'European Forest Disturbance Atlas', kort: 'EFDA', versjon: '3.0.0', lisens: 'CC BY 4.0', doi: '10.5281/zenodo.21722408', konsept: '8389085', zenodo: '21722408',
  x0: 4039927.933345846, y0: 5415550.42282364, piksel: 30, blokk: 2048, fraAar: 1985, tilAar: 2024,
};
export const AGENTER = { vind: { navn: 'vindfall eller barkbiller', ikon: '🌪' }, brann: { navn: 'brann', ikon: '🔥' } };

// ETRS89 / LAEA Europe (EPSG:3035) fra lengde/bredde (GRS80, EPSG-metode 9820).
const A = 6378137; const E2 = 0.0066943800229; const E = Math.sqrt(E2); const RAD = Math.PI / 180;
const q = (f) => { const s = Math.sin(f); return (1 - E2) * (s / (1 - E2 * s * s) - (1 / (2 * E)) * Math.log((1 - E * s) / (1 + E * s))); };
const QP = q(Math.PI / 2); const F0 = 52 * RAD; const L0 = 10 * RAD; const B0 = Math.asin(q(F0) / QP); const RQ = A * Math.sqrt(QP / 2);
const D = (A * Math.cos(F0)) / Math.sqrt(1 - E2 * Math.sin(F0) ** 2) / (RQ * Math.cos(B0));
export function laea([lon, lat]) {
  const b = Math.asin(q(lat * RAD) / QP); const dl = lon * RAD - L0;
  const BB = RQ * Math.sqrt(2 / (1 + Math.sin(B0) * Math.sin(b) + Math.cos(B0) * Math.cos(b) * Math.cos(dl)));
  return [4321000 + BB * D * Math.cos(b) * Math.sin(dl), 3210000 + (BB / D) * (Math.cos(B0) * Math.sin(b) - Math.sin(B0) * Math.cos(b) * Math.cos(dl))];
}

// Én piksel: 0 = ingen skade. Ellers år, årsak og om området ble hogd senere (ofte opprydding etter vindfall).
export function dekod(v) {
  if (!v) return null;
  return { aar: 1984 + (v & 63), agent: v & 64 ? 'brann' : 'vind', hogdEtter: !!(v & 128) };
}

const polygoner = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
function iRing(x, y, r) { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; }
const iPolys = (x, y, polys) => polys.some((p) => iRing(x, y, p[0]) && !p.slice(1).some((h) => iRing(x, y, h)));

// Skader innenfor en geometri: antall piksler i alt, og per årsak med år. Null når området er utenfor dataene.
export async function skaderI(geo, hentBlokk, { fraAar = EFDA.fraAar } = {}) {
  const polys = polygoner(geo).map((p) => p.map((r) => r.map((c) => { const [x, y] = laea(c); return [(x - EFDA.x0) / EFDA.piksel, (EFDA.y0 - y) / EFDA.piksel]; })));
  if (!polys.length) return null;
  let [c0, r0, c1, r1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [c, r] of p[0]) { c0 = Math.min(c0, c); r0 = Math.min(r0, r); c1 = Math.max(c1, c); r1 = Math.max(r1, r); }
  if ((c1 - c0) * (r1 - r0) > 4e6) return null; // over ca. 36 km² – ikke ment for så store flater
  const N = EFDA.blokk; let n = 0; let utenfor = 0; const per = { vind: { n: 0, aar: {}, hogdEtter: 0 }, brann: { n: 0, aar: {}, hogdEtter: 0 } };
  const blokker = new Map();
  for (let r = Math.floor(r0); r <= Math.ceil(r1); r++) {
    for (let c = Math.floor(c0); c <= Math.ceil(c1); c++) {
      if (!iPolys(c + 0.5, r + 0.5, polys)) continue;
      n++;
      const bx = Math.floor(c / N); const by = Math.floor(r / N); const k = `${bx}_${by}`;
      if (!blokker.has(k)) blokker.set(k, bx < 0 || by < 0 ? null : await hentBlokk(bx, by).catch(() => undefined));
      const d = blokker.get(k); if (d === undefined) { utenfor++; continue; } if (!d) continue;
      const s = dekod(d[(r - by * N) * N + (c - bx * N)]); if (!s || s.aar < fraAar) continue;
      const x = per[s.agent]; x.n++; x.aar[s.aar] = (x.aar[s.aar] || 0) + 1; if (s.hogdEtter) x.hogdEtter++;
    }
  }
  if (!n || utenfor === n) return null;
  return { n, ...per };
}

// Sannsynlig årsak til et avvik: vind/barkbiller eller brann når minst 20 % av området er merket (og minst 3 piksler).
// Gir { agent, andel, aar, hogdEtter } – aar er året med flest piksler.
export function aarsak(st, { minAndel = 0.2 } = {}) {
  if (!st?.n) return null;
  const best = ['vind', 'brann'].map((a) => ({ a, x: st[a] })).sort((p, q2) => q2.x.n - p.x.n)[0];
  if (best.x.n < 3 || best.x.n / st.n < minAndel) return null;
  const aar = Number(Object.entries(best.x.aar).sort((p, q2) => q2[1] - p[1] || Number(q2[0]) - Number(p[0]))[0][0]);
  return { agent: best.a, andel: Math.round((best.x.n / st.n) * 100) / 100, aar, hogdEtter: best.x.hogdEtter / best.x.n >= 0.5 };
}

export function aarsakTekst(a) {
  if (!a) return '';
  return `Skogskadeatlaset EFDA (Landsat) viser ${AGENTER[a.agent].navn} her i ${a.aar} (${Math.round(a.andel * 100)} % av området)${a.hogdEtter ? ', og at området ble hogd etterpå' : ''}.`;
}
