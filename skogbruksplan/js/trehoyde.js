// Trehøyde fra satellitt per bestand: Meta og World Resources Institute sitt globale trehøydekart (Canopy Height Maps v2,
// CC BY 4.0), levert av SkogIQ-serveren (trehoyde.js) som kartfliser og rådata. Høyden er beregnet med KI fra satellittbilder
// (Vantor/Maxar, ofte 2018–2020 i Norge) og trent mot laserdata. Den er mindre nøyaktig enn laser, og hogst og vekst etter
// bildedatoen vises ikke. Brukes derfor som kontroll av planen og forslag til ajourføring, ikke som fasit.
import { MIDDEL_AV_OVERHOYDE, planHoyde } from './relaskop.js';

export const KILDER = {
  meta: { navn: 'Meta og World Resources Institute – Canopy Height Maps v2 (CC BY 4.0)', url: 'https://ai.meta.com/blog/world-resources-institute-dino-canopy-height-maps-v2/' },
  aws: { navn: 'AWS Open Data – dataforgood-fb-forestsv2', url: 'https://registry.opendata.aws/dataforgood-fb-forestsv2/' },
  artikkel: { navn: 'Brandt mfl. (2026): CHMv2 – global kart over trehøyde med meteroppløsning (arXiv 2603.06382)', url: 'https://arxiv.org/abs/2603.06382' },
};
export const ATTRIBUSJON = 'Trehøyde © Meta og WRI (CC BY 4.0)';
export const ZOOM = 16; // ca. 1,2 m piksler i Sør-Norge
export const MIN_KRONE = 2; // piksler lavere enn dette regnes som bakke eller lav vegetasjon
export const MIN_PIKSLER = 200; // færre piksler (ca. 300 m²) gir ingen vurdering
export const AVVIK_M = 2; // avvik som må til for å foreslå ajourføring …
export const AVVIK_ANDEL = 0.2; // … og som andel av planens høyde
export const MAKS_FLISER = 2500;
export const flisUrl = (api = '') => `${api}/api/trehoyde/flis/{z}/{x}/{y}.png`;
export const raUrl = (api, z, x, y) => `${api}/api/trehoyde/ra/${z}/${x}/${y}`;
export const datoUrl = (api, z, x, y) => `${api}/api/trehoyde/dato/${z}/${x}/${y}`;

// Fargeskalaen i kartlaget (samme som på serveren).
export const SKALA = [
  { h: 2, farge: '#fff7bc', leg: '2 m' }, { h: 5, farge: '#d9f0a3', leg: '5 m' }, { h: 10, farge: '#78c679', leg: '10 m' },
  { h: 15, farge: '#31a354', leg: '15 m' }, { h: 20, farge: '#006d2c', leg: '20 m' }, { h: 25, farge: '#1d91c0', leg: '25 m' },
  { h: 30, farge: '#253494', leg: '30 m' }, { h: 40, farge: '#7a0177', leg: '40 m og mer' },
];

// Lengde/bredde → globale piksler i Web Mercator på zoomnivå z.
export function tilPiksel([lon, lat], z = ZOOM) {
  const n = 256 * 2 ** z; const s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}

function polygoner(g) { return g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []; }
function iRing(x, y, r) { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; }

// Persentil fra et histogram over hele meter.
function persentil(hist, n, p) {
  if (!n) return null; const mal = p * (n - 1); let sum = 0;
  for (let h = 0; h < hist.length; h++) { sum += hist[h]; if (sum > mal) return h; }
  return hist.length - 1;
}

// Statistikk for én geometri fra rådata-fliser. hentFlis(x, y) gir Uint8Array (256 × 256) eller null.
// Gir { topp (95-persentil av kronene, ≈ overhøyde), snitt (snitt av kronene), dekning (andel ≥ 2 m), n (piksler), mangler }.
export async function statistikk(geom, hentFlis, z = ZOOM) {
  const polys = polygoner(geom).map((p) => p.map((r) => r.map((c) => tilPiksel(c, z))));
  if (!polys.length) return null;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const hist = new Uint32Array(256); let n = 0; let mangler = 0;
  const [fx0, fy0, fx1, fy1] = [Math.floor(x0 / 256), Math.floor(y0 / 256), Math.floor(x1 / 256), Math.floor(y1 / 256)];
  if ((fx1 - fx0 + 1) * (fy1 - fy0 + 1) > MAKS_FLISER) throw new Error('Flaten er for stor til å beregne trehøyde.');
  const alle = new Map();
  for (let fy = fy0; fy <= fy1; fy++) for (let fx = fx0; fx <= fx1; fx++) alle.set(`${fx}/${fy}`, hentFlis(fx, fy));
  for (let fy = fy0; fy <= fy1; fy++) {
    for (let fx = fx0; fx <= fx1; fx++) {
      const data = await alle.get(`${fx}/${fy}`);
      for (let py = Math.max(0, Math.floor(y0) - fy * 256); py < Math.min(256, Math.ceil(y1) - fy * 256); py++) {
        const y = fy * 256 + py + 0.5;
        for (let px = Math.max(0, Math.floor(x0) - fx * 256); px < Math.min(256, Math.ceil(x1) - fx * 256); px++) {
          const x = fx * 256 + px + 0.5;
          if (!polys.some((p) => iRing(x, y, p[0]) && !p.slice(1).some((r) => iRing(x, y, r)))) continue;
          if (!data) { mangler++; continue; }
          hist[data[py * 256 + px]]++; n++;
        }
      }
    }
  }
  if (!n) return { n: 0, mangler, topp: null, snitt: null, dekning: null };
  let kroner = 0; let sum = 0; const kHist = new Uint32Array(256);
  for (let h = MIN_KRONE; h < 256; h++) { kroner += hist[h]; sum += h * hist[h]; kHist[h] = hist[h]; }
  return { n, mangler, dekning: Math.round((kroner / n) * 100) / 100, topp: persentil(kHist, kroner, 0.95), snitt: kroner ? Math.round((sum / kroner) * 10) / 10 : null };
}

// Midtpunkt (snitt av ytterringen) for å finne bildedatoen.
export function midtpunkt(geom) {
  const r = polygoner(geom).sort((a, b) => b[0].length - a[0].length)[0]?.[0]; if (!r?.length) return null;
  return [r.reduce((s, c) => s + c[0], 0) / r.length, r.reduce((s, c) => s + c[1], 0) / r.length];
}

// Beregner alle bestand med geometri. hentRa(z, x, y) → Uint8Array | null; hentDato(z, x, y) → 'ÅÅÅÅ-MM-DD' | null.
export async function perBestand(bestand, { hentRa, hentDato, framdrift = () => {}, idag = new Date().toISOString().slice(0, 10) } = {}) {
  const fliser = new Map(); const ut = new Map(); const liste = bestand.filter((b) => b.geometri);
  const hentFlis = (x, y) => { const k = `${x}/${y}`; if (!fliser.has(k)) fliser.set(k, hentRa(ZOOM, x, y).catch(() => null)); return fliser.get(k); };
  let i = 0;
  for (const b of liste) {
    i++; if (i % 5 === 1) framdrift(`Henter trehøyde fra satellitt … ${i} av ${liste.length} bestand`);
    const st = await statistikk(b.geometri, hentFlis); if (!st || !st.n) continue;
    const m = midtpunkt(b.geometri); let dato = null;
    if (m) { const [px, py] = tilPiksel(m); try { dato = await hentDato(ZOOM, Math.floor(px / 256), Math.floor(py / 256)); } catch { dato = null; } }
    ut.set(b.id, { topp: st.topp, snitt: st.snitt, dekning: st.dekning, n: st.n, dato, hentet: idag });
  }
  return ut;
}

const r1 = (v) => Math.round(v * 10) / 10;
const komma = (v) => String(v).replace('.', ',');

// Sammenligner satellitthøyden med planen – bare som opplysning. niva: ok | avvik | hogd | usikker. forslag er alltid
// null: trehøyden (bilder fra ca. 2018–2020) er for gammel og usikker til å endre høyden i bestand som ikke er hogd.
// Hogst etter grunnlaget finnes med de nyeste satellittbildene (satellitt-avvik.js).
export function vurdering(b, t = b?.trehoyde) {
  if (!t || t.topp == null && t.dekning == null) return null;
  const aar = t.dato ? t.dato.slice(0, 4) : null; const bilde = aar ? `satellittbildet fra ${aar}` : 'satellittbildet';
  const ts = b.treslag || 'G';
  const middel = t.topp != null ? r1(t.topp * (MIDDEL_AV_OVERHOYDE[ts] || 0.88)) : null;
  const plan = planHoyde(b); const takst = b.takstAar ? ` (takst ${b.takstAar})` : ''; const takstK = b.takstAar ? `, takst ${b.takstAar}` : '';
  const base = { middel, plan, aar };
  if (t.n < MIN_PIKSLER) return { ...base, niva: 'usikker', tekst: 'For lite areal til å vurdere trehøyden fra satellitt.', forslag: null };
  if ((t.dekning ?? 0) < 0.15 && (plan ?? 0) >= 8) return { ...base, niva: 'hogd', tekst: `Ser hogd eller svært glissen ut på ${bilde}: bare ${Math.round((t.dekning || 0) * 100)} % av flaten har trær over ${MIN_KRONE} m, mens planen har ${komma(plan)} m middelhøyde${takst}. Kontroller om bestandet er hogd.`, forslag: null };
  if (middel == null || plan == null) return { ...base, niva: 'ok', tekst: middel != null ? `Middelhøyde etter ${bilde} er omtrent ${komma(middel)} m. Planen har ingen høyde å sammenligne med.` : 'Ingen trær over 2 m på satellittbildet.', forslag: null };
  const diff = r1(middel - plan);
  if (Math.abs(diff) >= AVVIK_M && Math.abs(diff) >= AVVIK_ANDEL * plan) {
    return { ...base, niva: 'avvik', tekst: `Satellitten viser omtrent ${komma(middel)} m middelhøyde (${bilde}), ${komma(Math.abs(diff))} m ${diff > 0 ? 'høyere' : 'lavere'} enn planen (${komma(plan)} m${takstK}). Satellitthøyden er bare et anslag og endrer ikke planen – mål gjerne i felt med relaskop.`, forslag: null };
  }
  return { ...base, niva: 'ok', tekst: `Satellitten viser omtrent ${komma(middel)} m middelhøyde (${bilde}). Det stemmer med planen (${komma(plan)} m${takstK}).`, forslag: null };
}
