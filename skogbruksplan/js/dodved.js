// Død ved per bestand og dødvedrike områder på eiendommen, fra PathFinder-kartet over død ved i Europa (10 m, CC BY 4.0),
// levert av SkogIQ-serveren (dodved.js) som kartfliser og rådata. Kartet er modellert med Random Forest fra prøveflatene i
// landsskogtakseringene i 11 land, så verdiene er estimater: gode til å peke ut områder med relativt mye død ved, men usikre
// for én enkelt 10 m-rute. Standardfeilen følger med.

export const KILDER = {
  artikkel: { navn: 'Moreno-Fernández mfl. – European-wide wall-to-wall map of deadwood stocks (Forest Ecosystems)', url: 'https://www.sciencedirect.com/science/article/pii/S2197562026001661' },
  data: { navn: 'Zenodo: European-wide wall-to-wall map of deadwood stocks at a resolution of 10 m (CC BY 4.0)', url: 'https://zenodo.org/records/24282699' },
  portal: { navn: 'PathFinder-portalen', url: 'https://portal.pathfinder-heu.eu/' },
};
export const ATTRIBUSJON = 'Død ved © Moreno-Fernández mfl., PathFinder (CC BY 4.0)';
export const ZOOM = 14; // ca. 4,8 m piksler i Sør-Norge; dataene har 10 m
export const INGEN = 65535;
export const RIK_MAKS = 5; // over 5 tonn/ha regnes alltid som mye død ved …
export const RIK_MIN = 2.5; // … ellers de 10 % rikeste pikslene på eiendommen, men aldri under 2,5 tonn/ha
export const MIN_FLEKK_DAA = 1;
export const MAKS_FLISER = 400;
export const flisUrl = (api = '') => `${api}/api/dodved/flis/{z}/{x}/{y}.png`;
export const raUrl = (api, z, x, y) => `${api}/api/dodved/ra/${z}/${x}/${y}`;

// Fargeklassene i kartlaget (samme som på serveren og i artikkelen).
export const KLASSER = [
  { til: 2, farge: '#10208c', leg: '0–2 t/ha' }, { til: 5, farge: '#28c83c', leg: '2–5 t/ha' }, { til: 10, farge: '#f0e61e', leg: '5–10 t/ha' },
  { til: 20, farge: '#f59614', leg: '10–20 t/ha' }, { til: Infinity, farge: '#dc1e1e', leg: 'over 20 t/ha' },
];

export function tilPiksel([lon, lat], z = ZOOM) {
  const n = 256 * 2 ** z; const s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}
export function fraPiksel(x, y, z = ZOOM) {
  const n = 256 * 2 ** z;
  return [(x / n) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI];
}
// Areal av én piksel i m² ved breddegraden.
export const pikselM2 = (lat, z = ZOOM) => ((40075016.686 * Math.cos((lat * Math.PI) / 180)) / (256 * 2 ** z)) ** 2;

function polygoner(g) { return g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []; }
function iRing(x, y, r) { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; }

// Rådataflis (gzip-utpakket av nettleseren): 256 × 256 Uint16 død ved, så 256 × 256 Uint16 standardfeil, × 100.
export function tolkRa(buf) {
  if (!buf || buf.byteLength < 256 * 256 * 4) return null;
  return { dw: new Uint16Array(buf, 0, 65536), se: new Uint16Array(buf, 131072, 65536) };
}

// Går gjennom pikslene i geometrien. f(gx, gy, dw, se) får globale pikselkoordinater og verdier i tonn/ha (null = ingen data).
async function forHverPiksel(geom, hentFlis, f, z = ZOOM) {
  const polys = polygoner(geom).map((p) => p.map((r) => r.map((c) => tilPiksel(c, z))));
  if (!polys.length) return;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const [fx0, fy0, fx1, fy1] = [Math.floor(x0 / 256), Math.floor(y0 / 256), Math.floor(x1 / 256), Math.floor(y1 / 256)];
  if ((fx1 - fx0 + 1) * (fy1 - fy0 + 1) > MAKS_FLISER) throw new Error('Området er for stort til å beregne død ved.');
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
          const i = py * 256 + px; const v = data ? data.dw[i] : INGEN;
          f(fx * 256 + px, fy * 256 + py, v === INGEN ? null : v / 100, !data || data.se[i] === INGEN ? null : data.se[i] / 100);
        }
      }
    }
  }
}

const r1 = (v) => Math.round(v * 10) / 10;
const persentil = (sortert, p) => (sortert.length ? sortert[Math.min(sortert.length - 1, Math.floor(p * sortert.length))] : null);

// Statistikk for én geometri: snitt, 90-persentil og maks (tonn/ha), snitt av standardfeilen, andel over terskelen og antall piksler.
export async function statistikk(geom, hentFlis, { terskel = RIK_MAKS } = {}) {
  const v = []; let se = 0; let nSe = 0;
  await forHverPiksel(geom, hentFlis, (gx, gy, dw, s) => { if (dw == null) return; v.push(dw); if (s != null) { se += s; nSe++; } });
  if (!v.length) return { n: 0 };
  v.sort((a, b) => a - b);
  return { n: v.length, snitt: r1(v.reduce((a, b) => a + b, 0) / v.length), p90: r1(persentil(v, 0.9)), maks: r1(v.at(-1)), se: nSe ? r1(se / nSe) : null, rikAndel: Math.round((v.filter((x) => x >= terskel).length / v.length) * 100) / 100 };
}

// Terskel for «mye død ved» på eiendommen: 90-persentilen, men mellom RIK_MIN og RIK_MAKS.
export const terskelFor = (p90) => r1(Math.min(RIK_MAKS, Math.max(RIK_MIN, p90 ?? RIK_MAKS)));

// Dødvedrike flekker: sammenhengende piksler over terskelen (8 naboer), minst MIN_FLEKK_DAA.
export function flekker(piksler, terskel, { z = ZOOM, minDaa = MIN_FLEKK_DAA, maks = 20 } = {}) {
  const rike = new Map(); for (const p of piksler) if (p.dw >= terskel) rike.set(`${p.gx},${p.gy}`, p);
  const sett = new Set(); const ut = [];
  for (const [k, p0] of rike) {
    if (sett.has(k)) continue;
    const ko = [p0]; sett.add(k); const del = [];
    while (ko.length) {
      const p = ko.pop(); del.push(p);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nk = `${p.gx + dx},${p.gy + dy}`; if (!sett.has(nk) && rike.has(nk)) { sett.add(nk); ko.push(rike.get(nk)); }
      }
    }
    const mx = del.reduce((s, p) => s + p.gx + 0.5, 0) / del.length; const my = del.reduce((s, p) => s + p.gy + 0.5, 0) / del.length;
    const [lon, lat] = fraPiksel(mx, my, z); const daa = (del.length * pikselM2(lat, z)) / 1000;
    if (daa < minDaa) continue;
    ut.push({ lon: Math.round(lon * 1e6) / 1e6, lat: Math.round(lat * 1e6) / 1e6, daa: r1(daa), snitt: r1(del.reduce((s, p) => s + p.dw, 0) / del.length), maks: r1(Math.max(...del.map((p) => p.dw))) });
  }
  return ut.sort((a, b) => b.daa * b.snitt - a.daa * a.snitt).slice(0, maks);
}

// Beregner hele planen: per bestand og for eiendommen (fordeling per klasse, terskel og flekker).
// hentRa(z, x, y) → { dw, se } | null. Gir { perBestand: Map(id → {...}), sammendrag }.
export async function beregn(S, { hentRa, framdrift = () => {}, idag = new Date().toISOString().slice(0, 10) } = {}) {
  const fliser = new Map(); let feil = 0; let sisteFeil = null;
  const hentFlis = (x, y) => { const k = `${x}/${y}`; if (!fliser.has(k)) fliser.set(k, hentRa(ZOOM, x, y).catch((e) => { feil++; sisteFeil = e; return null; })); return fliser.get(k); };
  const grense = S.eiendom?.grense || (S.bestand || []).find((b) => b.geometri)?.geometri;
  const piksler = []; let seSum = 0; let seN = 0;
  framdrift('Henter dødvedkartet …');
  if (S.eiendom?.grense) await forHverPiksel(S.eiendom.grense, hentFlis, (gx, gy, dw, se) => { if (dw == null) return; piksler.push({ gx, gy, dw }); if (se != null) { seSum += se; seN++; } });
  if (!piksler.length && feil) throw new Error(sisteFeil?.message || 'Fikk ikke hentet dødvedkartet.');
  const sortert = piksler.map((p) => p.dw).sort((a, b) => a - b);
  const terskel = terskelFor(persentil(sortert, 0.9));
  const perBestand = new Map(); const liste = (S.bestand || []).filter((b) => b.geometri); let i = 0;
  for (const b of liste) {
    i++; if (i % 10 === 1) framdrift(`Beregner død ved … ${i} av ${liste.length} bestand`);
    const st = await statistikk(b.geometri, hentFlis, { terskel }); if (!st.n) continue;
    perBestand.set(b.id, { snitt: st.snitt, p90: st.p90, maks: st.maks, se: st.se, rikAndel: st.rikAndel, hentet: idag });
  }
  const lat = grense ? polygoner(grense)[0]?.[0]?.[0]?.[1] ?? 60 : 60;
  const fordeling = KLASSER.map((k, j) => sortert.filter((v) => v >= (j ? KLASSER[j - 1].til : 0) && v < k.til).length / (sortert.length || 1));
  const fl = flekker(piksler, terskel);
  const sammendrag = sortert.length ? {
    hentet: idag, terskel, daa: r1((sortert.length * pikselM2(lat)) / 1000),
    snitt: r1(sortert.reduce((a, b) => a + b, 0) / sortert.length), p90: r1(persentil(sortert, 0.9)), maks: r1(sortert.at(-1)), se: seN ? r1(seSum / seN) : null,
    fordeling: fordeling.map((x) => Math.round(x * 1000) / 1000), flekker: fl, flekkDaa: r1(fl.reduce((s, f) => s + f.daa, 0)),
    ...(feil ? { ufullstendig: true } : {}),
  } : { hentet: idag, tom: true };
  return { perBestand, sammendrag };
}

const komma = (v, d = 1) => (v == null ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d }));
// Tekst om død ved i et bestand, til detaljvisningen.
export function bestandTekst(b, S) {
  const d = b?.dodved; if (!d) return null;
  const t = S?.dodved?.terskel ?? RIK_MAKS;
  return `Død ved (estimat): ${komma(d.snitt)} tonn/ha i snitt${d.se != null ? ` (± ${komma(d.se)})` : ''}, høyest ${komma(d.maks)}.${d.rikAndel >= 0.25 ? ` ${Math.round(d.rikAndel * 100)} % av bestandet har mye død ved (over ${komma(t)} tonn/ha).` : ''}`;
}
// Er bestandet rikt på død ved sammenlignet med resten av eiendommen? Brukes i BVO-forslagene.
export const rikt = (b, S) => !!b?.dodved && (b.dodved.rikAndel >= 0.25 || b.dodved.snitt >= (S?.dodved?.terskel ?? RIK_MAKS));
