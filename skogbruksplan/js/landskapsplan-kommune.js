// Kommune › ⛰ Landskapsplan: finner eiendommer i kommunen der landskapsplan er påkrevd etter PEFC krav 4
// (sammenhengende teig med mer enn 10 000 daa produktiv skog). Ingen DOM.
//   1. Rutenett av punkter i skogflatene fra kommuneanalysen (SR16). Hvert punkt slås opp i Kartverkets
//      eiendom/v1/punkt, og skogarealet anslås per matrikkelenhet (gnr/bnr/fnr). Bare matrikkelnummer – ingen eiere.
//   2. Eiendommer over ca. 6 000 daa i anslaget hentes med teiggrenser (eiendom/v1/geokoding), og skogarealet regnes
//      nøyaktig per teig. Teiger av samme eiendom som ligger inntil 25 m fra hverandre (f.eks. delt av vei eller bekk),
//      regnes som sammenhengende.
import { geoTilUtm, utmTilGeo, punktIGeometri, bbox } from './proj.js';
import { avstand } from './pefc.js';
import { PLIKT_DAA } from './landskapsplan.js';

export const KARTVERKET = 'https://ws.geonorge.no';
export const NAER_DAA = 8000; // «nær grensen»
export const KANDIDAT_DAA = 6000; // anslag som gir nøyaktig sjekk
export const SAMMENHENG_M = 25;
export const MAKS_PUNKTER = 1500;

const sum = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
export const matrikkel = (e) => `${e.gnr}/${e.bnr}${e.fnr ? `/${e.fnr}` : ''}`;
const nokkel = (e) => `${e.kommunenr}-${matrikkel(e)}`;

// Avstand mellom punktene (m): fint nok til at en eiendom på 10 000 daa får minst ca. 20 punkter, men aldri mer enn
// maks punkter i kommunen.
export function velgAvstand(flater, maks = MAKS_PUNKTER) {
  const m2 = sum(flater, (f) => f.areal) * 1000;
  return Math.max(500, Math.round(Math.sqrt(m2 / maks) / 50) * 50);
}

// Punkter i et rutenett (UTM33, avstand d) som ligger i en skogflate. Gir [{ lon, lat }].
export function rutenettPunkter(flater, d) {
  const sett = new Set(); const ut = [];
  for (const f of flater) {
    if (!f.geometri) continue;
    const bb = bbox([f.geometri]); if (!bb) continue;
    const [x0, y0] = geoTilUtm(bb[0], bb[1], 33); const [x1, y1] = geoTilUtm(bb[2], bb[3], 33);
    // Punktene ligger midt i rutene (forskjøvet en halv rute), så de ikke havner på rette kanter i dataene.
    for (let gx = Math.ceil(Math.min(x0, x1) / d - 0.5); (gx + 0.5) * d <= Math.max(x0, x1); gx++) for (let gy = Math.ceil(Math.min(y0, y1) / d - 0.5); (gy + 0.5) * d <= Math.max(y0, y1); gy++) {
      const k = `${gx}:${gy}`; if (sett.has(k)) continue;
      const [lon, lat] = utmTilGeo((gx + 0.5) * d, (gy + 0.5) * d, 33);
      if (punktIGeometri([lon, lat], f.geometri)) { sett.add(k); ut.push({ lon, lat }); }
    }
  }
  return ut;
}

// Teigen i et punkt: { lokalid, kommunenr, gnr, bnr, fnr, sameie } eller null (vann, veg, umatrikulert).
export async function teigIPunkt({ lon, lat }, { hent = fetch } = {}) {
  const r = await hent(`${KARTVERKET}/eiendom/v1/punkt?nord=${lat.toFixed(6)}&ost=${lon.toFixed(6)}&koordsys=4258&radius=1&maksTreff=10`);
  if (!r.ok) throw new Error(`Kartverket svarte ${r.status}`);
  const d = await r.json();
  const e = (d.eiendom || []).filter((x) => x.gardsnummer && x.bruksnummer).sort((a, b) => (a.meterFraPunkt ?? 0) - (b.meterFraPunkt ?? 0))[0];
  return e ? { lokalid: e.lokalid, kommunenr: String(e.kommunenummer).padStart(4, '0'), gnr: e.gardsnummer, bnr: e.bruksnummer, fnr: e.festenummer || 0, sameie: !!e.teigmedflerematrikkelenheter } : null;
}

async function iParallell(liste, n, fn, avbryt) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, liste.length) }, async () => {
    while (i < liste.length && !avbryt()) { const j = i++; await fn(liste[j], j); }
  }));
}

// Steg 1: anslått skogareal per matrikkelenhet. Gir { d, punkter, eiendommer: [{ ...e, punkter, anslagDaa }] }.
export async function anslaEiendommer(flater, { hent = fetch, framdrift = () => {}, parallelle = 6, avbryt = () => false, maks = MAKS_PUNKTER } = {}) {
  const d = velgAvstand(flater, maks);
  const punkter = rutenettPunkter(flater, d);
  const per = new Map(); let ferdig = 0; let feil = 0;
  await iParallell(punkter, parallelle, async (p) => {
    let t = null;
    for (let forsok = 0; forsok < 3 && !t; forsok++) {
      try { t = await teigIPunkt(p, { hent }); break; } catch { feil++; await new Promise((ok) => { setTimeout(ok, 500 * (forsok + 1)); }); }
    }
    if (t) {
      const k = nokkel(t);
      if (!per.has(k)) per.set(k, { kommunenr: t.kommunenr, gnr: t.gnr, bnr: t.bnr, fnr: t.fnr, tekst: matrikkel(t), sameie: t.sameie, punkter: 0, teiger: new Set() });
      const e = per.get(k); e.punkter++; e.teiger.add(t.lokalid); e.sameie ||= t.sameie;
    }
    ferdig++;
    if (ferdig % 10 === 0 || ferdig === punkter.length) framdrift({ tekst: `Slår opp eiendom for punkt ${ferdig} av ${punkter.length} …`, andel: ferdig / punkter.length });
  }, avbryt);
  const pd = (d * d) / 1000;
  const eiendommer = [...per.values()].map((e) => ({ ...e, teiger: [...e.teiger], anslagDaa: e.punkter * pd })).sort((a, b) => b.anslagDaa - a.anslagDaa);
  return { d, punkter: punkter.length, feil, eiendommer };
}

// Teigene til en eiendom fra Kartverket. Gir [{ lokalid, geometri }].
export async function hentTeiger({ kommunenr, gnr, bnr, fnr = 0 }, { hent = fetch } = {}) {
  const q = new URLSearchParams({ kommunenummer: kommunenr, gardsnummer: gnr, bruksnummer: bnr, omrade: 'true', utkoordsys: '4258' });
  if (fnr) q.set('festenummer', fnr);
  const r = await hent(`${KARTVERKET}/eiendom/v1/geokoding?${q}`);
  if (!r.ok) throw new Error(`Kartverket svarte ${r.status}`);
  const d = await r.json();
  return (d.features || []).filter((f) => f.geometry && /Polygon/.test(f.geometry.type) && Number(f.properties?.festenummer || 0) === Number(fnr || 0))
    .map((f) => ({ lokalid: f.properties?.lokalid, geometri: f.geometry }));
}

// Steg 2: nøyaktig skogareal per teig og per sammenhengende gruppe av teiger.
export function vurderTeiger(teiger, flater) {
  const med = teiger.map((t) => ({ ...t, bb: bbox([t.geometri]), skogDaa: 0 }));
  for (const f of flater) {
    const c = f.senter; if (!c) continue;
    const t = med.find((x) => x.bb && c[0] >= x.bb[0] && c[0] <= x.bb[2] && c[1] >= x.bb[1] && c[1] <= x.bb[3] && punktIGeometri(c, x.geometri));
    if (t) t.skogDaa += f.areal || 0;
  }
  // Grupper teiger som ligger inntil SAMMENHENG_M fra hverandre (union–find).
  const forelder = med.map((_, i) => i);
  const finn = (i) => { while (forelder[i] !== i) { forelder[i] = forelder[forelder[i]]; i = forelder[i]; } return i; };
  for (let i = 0; i < med.length; i++) for (let j = i + 1; j < med.length; j++) {
    if (!med[i].skogDaa && !med[j].skogDaa) continue;
    if (avstand(med[i].geometri, med[j].geometri, SAMMENHENG_M) <= SAMMENHENG_M) forelder[finn(i)] = finn(j);
  }
  const grupper = new Map();
  med.forEach((t, i) => { const r = finn(i); if (!grupper.has(r)) grupper.set(r, []); grupper.get(r).push(t); });
  const ut = [...grupper.values()].map((l) => ({ skogDaa: sum(l, (t) => t.skogDaa), teiger: l.map((t) => t.lokalid), geometri: { type: 'MultiPolygon', coordinates: l.flatMap((t) => (t.geometri.type === 'Polygon' ? [t.geometri.coordinates] : t.geometri.coordinates)) } }))
    .sort((a, b) => b.skogDaa - a.skogDaa);
  return { teiger: med.map(({ bb, ...t }) => t), grupper: ut };
}

export function status(skogDaa) {
  return skogDaa > PLIKT_DAA ? 'pliktig' : skogDaa >= NAER_DAA ? 'naer' : 'under';
}

// Hele søket. data = kommuneanalysen ({ kommune, flater }). Gir { d, punkter, feil, eiendommer: [...] } der hver
// eiendom har storsteDaa (største sammenhengende skogareal), skogDaa (alle teiger), status og geometri.
export async function finnLandskapsplanEiendommer(data, { hent = fetch, framdrift = () => {}, parallelle = 6, avbryt = () => false, maks = MAKS_PUNKTER } = {}) {
  const flater = data?.flater || [];
  if (!flater.length) throw new Error('Kommuneanalysen har ingen skogflater.');
  const s1 = await anslaEiendommer(flater, { hent, framdrift, parallelle, avbryt, maks });
  const kandidater = s1.eiendommer.filter((e) => e.anslagDaa >= KANDIDAT_DAA);
  const ut = [];
  let n = 0;
  for (const e of kandidater) {
    if (avbryt()) break;
    framdrift({ tekst: `Regner nøyaktig skogareal for ${e.tekst} (${++n} av ${kandidater.length}) …`, andel: n / kandidater.length });
    try {
      const teiger = await hentTeiger(e, { hent });
      const v = vurderTeiger(teiger, flater);
      const storste = v.grupper[0] || { skogDaa: 0, geometri: null, teiger: [] };
      ut.push({ ...e, skogDaa: sum(v.teiger, (t) => t.skogDaa), storsteDaa: storste.skogDaa, antallTeiger: v.teiger.length, teigerIGruppe: storste.teiger.length, geometri: storste.geometri, status: status(storste.skogDaa) });
    } catch (err) {
      ut.push({ ...e, feil: err.message, storsteDaa: e.anslagDaa, skogDaa: e.anslagDaa, status: status(e.anslagDaa), anslag: true });
    }
  }
  return { d: s1.d, punkter: s1.punkter, feil: s1.feil, kandidater: kandidater.length, eiendommer: ut.filter((e) => e.status !== 'under').sort((a, b) => b.storsteDaa - a.storsteDaa), hentet: new Date().toISOString() };
}
