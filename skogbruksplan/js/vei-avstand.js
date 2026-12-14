// Avstand til nærmeste bilvei i luftlinje – fra GPS-posisjonen og fra hvert bestand i SkogIQ Felt. Bruker bilveiene i
// planen (klasse 1–5 og ukjent, ikke planlagte) og veinettet fra NVDB rundt eiendommen (offentlige, private og
// skogsbilveier), som hentes når appen er på nett og huskes på enheten for bruk uten dekning.
import { geoTilUtm, utmTilGeo, bbox } from './proj.js';
import { VEIKLASSER, STANDARD_VEIINNSTILLINGER, bestandSenter, hentBilveinett } from './veier.js';

export const MARGIN_M = 2000; // veinettet hentes så langt utenfor eiendommen
export const LANG_M = STANDARD_VEIINNSTILLINGER.maksTerrengtransport; // over dette: lang terrengtransport
export const NETT_DAGER = 90; // veinettet hentes på nytt etter så mange dager
export const nettNokkel = (planId) => `veinett:${planId}`;

const tilM = ([lon, lat]) => geoTilUtm(lon, lat, 33);
function linjer(g) { return g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : []; }

// Bilveilinjer i UTM33: [{ navn, kilde: 'plan' | 'nvdb', pkt: [[x, y], …] }].
export function bilveiLinjer(P, nett = []) {
  const ut = [];
  for (const v of P?.veier?.veier || []) {
    if (v.status === 'planlagt' || !(VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei) continue;
    for (const l of linjer(v.geometri)) if (l.length > 1) ut.push({ navn: v.navn || v.vegnummer || 'Bilvei', kilde: 'plan', pkt: l.map(tilM) });
  }
  for (const v of nett || []) for (const l of linjer(v.geometri)) if (l.length > 1) ut.push({ navn: v.navn || 'Bilvei', kilde: 'nvdb', pkt: l.map(tilM) });
  return ut;
}

const RETNINGER = ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest'];
export function retning([x0, y0], [x1, y1]) {
  const g = ((Math.atan2(x1 - x0, y1 - y0) * 180) / Math.PI + 360) % 360;
  return { grader: Math.round(g), tekst: RETNINGER[Math.round(g / 45) % 8] };
}

// Nærmeste punkt på en bilvei fra [lon, lat]. Gir { meter, punkt: [lon, lat], navn, kilde, retning } eller null.
export function naermesteBilvei(lonLat, veier) {
  if (!veier?.length) return null;
  const p = tilM(lonLat); let best = null;
  for (const v of veier) {
    for (let i = 1; i < v.pkt.length; i++) {
      const [ax, ay] = v.pkt[i - 1]; const [bx, by] = v.pkt[i]; const dx = bx - ax; const dy = by - ay;
      const t = dx || dy ? Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy))) : 0;
      const q = [ax + t * dx, ay + t * dy]; const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (!best || d < best.meter) best = { meter: d, q, navn: v.navn, kilde: v.kilde };
    }
  }
  if (!best) return null;
  return { meter: Math.round(best.meter), punkt: utmTilGeo(best.q[0], best.q[1], 33), navn: best.navn, kilde: best.kilde, retning: retning(p, best.q) };
}

export const avstandTekst = (m) => (m == null ? '–' : m < 15 ? 'ved veien' : m >= 1000 ? `${(m / 1000).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} km` : `${Math.round(m / 10) * 10} m`);
export const niva = (m) => (m == null ? 'ukjent' : m <= 150 ? 'naer' : m <= LANG_M ? 'middels' : 'lang');

// Avstand fra midten av bestandet.
export const bestandSenterFor = (b) => bestandSenter(b.geometri);
export function bestandAvstand(b, veier) { return b?.geometri ? naermesteBilvei(bestandSenter(b.geometri), veier) : null; }

// Boks (UTM33) som veinettet hentes for: eiendommen pluss MARGIN_M.
export function nettBoks(P) {
  const g = [P?.eiendom?.grense, ...(P?.bestand || []).map((b) => b.geometri)].filter(Boolean); if (!g.length) return null;
  const [w, s, e, n] = bbox(g); const a = tilM([w, s]); const b = tilM([e, n]); const c = tilM([w, n]); const d = tilM([e, s]);
  return [Math.min(a[0], c[0]) - MARGIN_M, Math.min(a[1], d[1]) - MARGIN_M, Math.max(b[0], d[0]) + MARGIN_M, Math.max(b[1], c[1]) + MARGIN_M];
}

// Henter veinettet for planen, eller bruker det som er lagret på enheten. les/skriv = IndexedDB (store.js).
export async function veinettFor(P, { les, skriv, hent = fetch, naa = Date.now(), paaNett = true } = {}) {
  const bb = nettBoks(P); if (!bb) return null;
  const lagret = await les(nettNokkel(P.planId)).catch(() => null);
  const samme = lagret && lagret.bb?.every((v, i) => Math.abs(v - bb[i]) < 50);
  if (samme && (!paaNett || naa - lagret.tid < NETT_DAGER * 86400000)) return lagret;
  if (!paaNett) return lagret || null;
  try {
    const nett = await hentBilveinett(bb, { hent });
    const rund = (c) => c.map((x) => Math.round(x * 1e6) / 1e6);
    const ny = { bb, tid: naa, veier: nett.map((v) => ({ navn: v.navn, geometri: { type: v.geometri.type, coordinates: v.geometri.type === 'LineString' ? v.geometri.coordinates.map(rund) : v.geometri.coordinates.map((l) => l.map(rund)) } })) };
    await skriv(nettNokkel(P.planId), ny).catch(() => {});
    return ny;
  } catch (e) { return lagret || null; }
}
