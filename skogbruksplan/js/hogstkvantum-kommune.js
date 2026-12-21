// Kommune › 🌲 Eiendommer med hogstkvantum: finner eiendommer (gnr/bnr) der de hogstmodne flatene fra
// kommuneanalysen (SR16, utenom MiS og vern) til sammen har minst et valgt volum. Ingen DOM.
//   1. Rutenett av punkter i de hogstmodne flatene, pluss midtpunktet i flater som er mindre enn ruta. Hvert punkt slås
//      opp i Kartverkets eiendom/v1/punkt, og volumet anslås per matrikkelenhet (rutens areal × flatens volum per daa,
//      eller hele flatens volum for midtpunktene).
//   2. Eiendommer med anslag over KANDIDAT_ANDEL av grensen hentes med teiggrenser, og volumet regnes per flate som
//      har midtpunktet i en av teigene.
// Bare matrikkelnummer – aldri eiere. Resultatet er et anslag fra SR16 og viser ikke rangering, bare med/ikke med.
import { punktIGeometri, bbox, geoTilUtm, utmTilGeo } from './proj.js';
import { velgAvstand, teigIPunkt, hentTeiger, matrikkel, MAKS_PUNKTER } from './landskapsplan-kommune.js';

export const MIN_M3 = 500;            // samme nedre grense som serveren (hogstsok.js)
export const STANDARD_M3 = 1000;
export const KANDIDAT_ANDEL = 0.6;    // anslag over 60 % av grensen sjekkes nøyaktig
export const MAKS_KANDIDATER = 300;   // høyst så mange eiendommer hentes med teiggrenser
const sum = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
const nokkel = (e) => `${e.kommunenr}-${matrikkel(e)}`;
export const volum = (f) => (f.volumDaa || 0) * (f.areal || 0);

// Flatene som teller: hogstmodne (fra klassifiser) og eventuelt bare valgte treslag.
export function velgFlater(hogst, { treslag = null } = {}) {
  return (hogst || []).filter((f) => f.geometri && (!treslag?.length || treslag.includes(f.treslag)));
}

// Punkter i rutenettet med flaten de ligger i: [{ lon, lat, f }]. Flater uten punkt (mindre enn ruta) får i tillegg
// midtpunktet sitt med hele volumet (hel: true), de største først og høyst ekstra punkter.
export function punkterMedFlate(flater, d, ekstra = MAKS_PUNKTER) {
  const sett = new Set(); const ut = [];
  for (const f of flater) {
    const bb = bbox([f.geometri]); if (!bb) continue;
    const [x0, y0] = geoTilUtm(bb[0], bb[1], 33); const [x1, y1] = geoTilUtm(bb[2], bb[3], 33);
    for (let gx = Math.ceil(Math.min(x0, x1) / d - 0.5); (gx + 0.5) * d <= Math.max(x0, x1); gx++) for (let gy = Math.ceil(Math.min(y0, y1) / d - 0.5); (gy + 0.5) * d <= Math.max(y0, y1); gy++) {
      const k = `${gx}:${gy}`; if (sett.has(k)) continue;
      const [lon, lat] = utmTilGeo((gx + 0.5) * d, (gy + 0.5) * d, 33);
      if (punktIGeometri([lon, lat], f.geometri)) { sett.add(k); ut.push({ lon, lat, f }); }
    }
  }
  const med = new Set(ut.map((p) => p.f));
  const uten = flater.filter((f) => !med.has(f) && f.senter).sort((a, b) => volum(b) - volum(a)).slice(0, ekstra);
  for (const f of uten) ut.push({ lon: f.senter[0], lat: f.senter[1], f, hel: true });
  return ut;
}

async function iParallell(liste, n, fn, avbryt) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, liste.length) }, async () => {
    while (i < liste.length && !avbryt()) { const j = i++; await fn(liste[j], j); }
  }));
}

// Nøyaktig volum for én eiendom: flatene med midtpunkt i en av teigene. Gir { m3, daa, perTreslag, flater, geometri }.
export function volumITeiger(teiger, flater) {
  const med = teiger.map((t) => ({ ...t, bb: bbox([t.geometri]) }));
  const inne = flater.filter((f) => { const c = f.senter; return c && med.some((t) => t.bb && c[0] >= t.bb[0] && c[0] <= t.bb[2] && c[1] >= t.bb[1] && c[1] <= t.bb[3] && punktIGeometri(c, t.geometri)); });
  const perTreslag = {};
  for (const f of inne) perTreslag[f.treslag || '?'] = (perTreslag[f.treslag || '?'] || 0) + volum(f);
  const geometri = teiger.length ? { type: 'MultiPolygon', coordinates: teiger.flatMap((t) => (t.geometri.type === 'Polygon' ? [t.geometri.coordinates] : t.geometri.coordinates)) } : null;
  return { m3: sum(inne, volum), daa: sum(inne, (f) => f.areal), perTreslag, flater: inne.map((f) => f.id), geometri };
}

// Hele søket. Gir { d, punkter, feil, kandidater, minM3, eiendommer: [{ kommunenr, gnr, bnr, fnr, tekst, m3, daa, perTreslag, geometri, anslag? }] }.
// Eiendommene sorteres på matrikkelnummer (ikke volum), så listen ikke blir en rangering.
export async function finnEiendommer(flater, { minM3 = STANDARD_M3, reservert = [], hent = fetch, framdrift = () => {}, parallelle = 6, avbryt = () => false, maks = MAKS_PUNKTER } = {}) {
  if (!(minM3 >= MIN_M3)) throw new Error(`Minste hogstkvantum er ${MIN_M3} m³.`);
  if (!flater.length) throw new Error('Kommuneanalysen har ingen hogstmodne flater.');
  const d = velgAvstand(flater, maks);
  const punkter = punkterMedFlate(flater, d);
  const per = new Map(); let ferdig = 0; let feil = 0;
  const rute = (d * d) / 1000;
  await iParallell(punkter, parallelle, async (p) => {
    let t = null;
    for (let forsok = 0; forsok < 3 && !t; forsok++) {
      try { t = await teigIPunkt(p, { hent }); break; } catch { feil++; await new Promise((ok) => { setTimeout(ok, 500 * (forsok + 1)); }); }
    }
    if (t) {
      const k = nokkel(t);
      if (!per.has(k)) per.set(k, { kommunenr: t.kommunenr, gnr: t.gnr, bnr: t.bnr, fnr: t.fnr, tekst: matrikkel(t), sameie: t.sameie, anslagM3: 0 });
      const e = per.get(k); e.anslagM3 += p.hel ? volum(p.f) : rute * (p.f.volumDaa || 0); e.sameie ||= t.sameie;
    }
    ferdig++;
    if (ferdig % 10 === 0 || ferdig === punkter.length) framdrift({ tekst: `Slår opp eiendom for punkt ${ferdig} av ${punkter.length} …`, andel: ferdig / punkter.length });
  }, avbryt);
  const reserv = new Set(reservert);
  const kandidater = [...per.values()].filter((e) => !reserv.has(`${e.kommunenr}-${e.tekst}`) && e.anslagM3 >= minM3 * KANDIDAT_ANDEL).sort((a, b) => b.anslagM3 - a.anslagM3).slice(0, MAKS_KANDIDATER);
  const ut = []; let n = 0;
  for (const e of kandidater) {
    if (avbryt()) break;
    framdrift({ tekst: `Regner volum for ${e.tekst} (${++n} av ${kandidater.length}) …`, andel: n / kandidater.length });
    try {
      const v = volumITeiger(await hentTeiger(e, { hent }), flater);
      ut.push({ kommunenr: e.kommunenr, gnr: e.gnr, bnr: e.bnr, fnr: e.fnr, tekst: e.tekst, sameie: e.sameie, m3: v.m3, daa: v.daa, perTreslag: v.perTreslag, geometri: v.geometri });
    } catch (err) {
      ut.push({ kommunenr: e.kommunenr, gnr: e.gnr, bnr: e.bnr, fnr: e.fnr, tekst: e.tekst, sameie: e.sameie, m3: e.anslagM3, daa: null, perTreslag: {}, geometri: null, anslag: true, feil: err.message });
    }
  }
  const sorterMatr = (a, b) => a.gnr - b.gnr || a.bnr - b.bnr || a.fnr - b.fnr;
  return { d, punkter: punkter.length, feil, kandidater: kandidater.length, minM3, eiendommer: ut.filter((e) => e.m3 >= minM3).sort(sorterMatr), hentet: new Date().toISOString() };
}
