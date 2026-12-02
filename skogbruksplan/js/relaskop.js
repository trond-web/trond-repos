// Relaskopmåling (vinkeltelling etter Bitterlich): grunnflate fra tellingen, volum fra grunnflate × høyde × formtall,
// sammendrag av alle målingene i et bestand, og oppdatering av bestandets volum (og dermed tilveksten), treslagsfordeling
// og eventuelt bonitet – med angring. Brukes både i fullversjonen og i SkogIQ Felt. Ingen DOM – kan testes i Node.
//
// Grunnflate (m²/ha) = antall trær som er «inne» × relaskopfaktoren (BAF). Grensetrær telles som en halv.
// Volum under bark (m³/ha) ≈ grunnflate × middelhøyde (Lorey) × formtall × barkfaktor. Volum krever målt høyde:
// uten høyde gir målingen bare grunnflate, og den brukes ikke til å oppdatere bestandets volum. Formtall og barkfaktor er
// vanlige middelverdier for norsk skog; resultatet er et anslag og bør bygge på flere punkter i bestandet.
import { startTilstand, arligTilvekstDaa, framskrivTilAar, BONITETER } from './model.js';

export const KATEGORI = 'Relaskopmåling';
export const BAF_VALG = [1, 2, 4];
export const STANDARD_BAF = 2;
export const FORMTALL = { G: 0.5, F: 0.48, L: 0.45 };
export const BARKFAKTOR = { G: 0.89, F: 0.88, L: 0.88 };
export const MIDDEL_AV_OVERHOYDE = { G: 0.88, F: 0.88, L: 0.85 }; // middelhøyde ≈ andel av overhøyden
export const MIN_PUNKTER = 3;
export const MAKS_ALDER_DAGER = 3 * 365; // eldre målinger regnes ikke med i sammendraget
const r1 = (v) => Math.round(v * 10) / 10;
const TS = ['G', 'F', 'L'];

// Planens middelhøyde for bestandet (målt høyde, ellers fra høydekurven for bonitet og alder).
export function planHoyde(b) {
  if (b?.hoyde > 0) return b.hoyde;
  const s = startTilstand(b || {}); const bo = s.h40 || 11; const ts = b?.treslag || 'G';
  const tilBrh = Math.max(4, 14 - bo * 0.4) * (ts === 'L' ? 0.6 : 1); const bhAlder = Math.max(0, s.alder - tilBrh);
  return bhAlder > 0 ? r1(1.3 + 0.85 * bo * (bhAlder / 40) ** 0.75) : null;
}

// Én måling: { baf, telling: { G, F, L }, hoyde, hoydeType: 'over' | 'middel' } – eller { grunnflate (m²/ha), hoyde, hoydeType }
// når grunnflaten er registrert direkte – → beregnede verdier.
export function beregn(m, b = null) {
  const baf = BAF_VALG.includes(Number(m?.baf)) ? Number(m.baf) : STANDARD_BAF;
  const t = Object.fromEntries(TS.map((k) => [k, Math.max(0, Number(m?.telling?.[k]) || 0)]));
  const antall = TS.reduce((s, k) => s + t[k], 0);
  // Grunnflate fra tellingen, eller registrert direkte (m²/ha, f.eks. målt med eget relaskop eller fra en annen app)
  const direkte = !antall && Number(m?.grunnflate) > 0 ? Number(m.grunnflate) : null;
  const gHa = direkte ?? antall * baf; // m²/ha
  const andel = antall ? Object.fromEntries(TS.map((k) => [k, t[k] / antall])) : null;
  const hoved = andel ? TS.reduce((a, k) => (andel[k] > andel[a] ? k : a), 'G') : (b?.treslag || 'G');
  let middel = null; let hoydeKilde = null;
  const h = Number(m?.hoyde);
  if (h > 0) { middel = m.hoydeType === 'middel' ? h : h * MIDDEL_AV_OVERHOYDE[hoved]; hoydeKilde = m.hoydeType === 'middel' ? 'målt middelhøyde' : 'målt overhøyde'; }
  // Formtall og barkfaktor vektet med treslagsfordelingen i tellingen
  const vekt = (tab) => (andel ? TS.reduce((s, k) => s + andel[k] * tab[k], 0) : tab[hoved]);
  const vHa = middel ? gHa * middel * vekt(FORMTALL) * vekt(BARKFAKTOR) : null;
  return { baf, telling: t, antall, kilde: direkte != null ? 'direkte' : antall ? 'telling' : null, grunnflateHa: r1(gHa), grunnflateDaa: r1(gHa / 10), middelhoyde: middel ? r1(middel) : null, hoydeKilde, volumHa: vHa == null ? null : r1(vHa), volumDaa: vHa == null ? null : r1(vHa / 10), treslagAndel: andel, hovedtreslag: hoved };
}

// Relaskopmålingene i bestandet (nyeste først), med beregnede verdier.
export function maalingerForBestand(S, b, { naa = Date.now() } = {}) {
  return (S?.registreringer || []).filter((r) => r.kategori === KATEGORI && r.bestandId === b.id && r.relaskop && naa - Date.parse(r.dato || 0) <= MAKS_ALDER_DAGER * 86400000)
    .map((r) => ({ r, ...beregn(r.relaskop, b) }));
}

// Sammendrag for bestandet: middel av punktene, standardfeil og avvik mot planen.
export function sammendrag(S, b, opt = {}) {
  const alle = maalingerForBestand(S, b, opt); if (!alle.length) return null;
  const pkt = alle.filter((p) => p.volumDaa != null); const utenHoyde = alle.length - pkt.length;
  if (!pkt.length) return { n: 0, utenHoyde, punkter: [], sist: alle.map((p) => p.r.dato).sort().at(-1), brukt: b.ekstra?.RELASKOP || null, grunnflateDaa: r1(alle.reduce((s, p) => s + p.grunnflateDaa, 0) / alle.length) };
  const n = pkt.length; const snitt = (f) => pkt.reduce((s, p) => s + f(p), 0) / n;
  const v = snitt((p) => p.volumDaa); const g = snitt((p) => p.grunnflateDaa); const h = snitt((p) => p.middelhoyde || 0);
  const sd = n > 1 ? Math.sqrt(pkt.reduce((s, p) => s + (p.volumDaa - v) ** 2, 0) / (n - 1)) : null;
  const se = sd != null ? sd / Math.sqrt(n) : null;
  const tot = pkt.reduce((s, p) => s + p.antall, 0);
  const andel = tot ? Object.fromEntries(TS.map((k) => [k, Math.round((pkt.reduce((s, p) => s + p.telling[k], 0) / tot) * 100) / 100])) : null;
  const plan = startTilstand(b).volumDaa || null;
  const maalteHoyder = pkt.some((p) => p.hoydeKilde?.startsWith('målt'));
  return {
    n, utenHoyde, punkter: pkt, volumDaa: r1(v), grunnflateDaa: r1(g), middelhoyde: h ? r1(h) : null, maalteHoyder, sd: sd == null ? null : r1(sd), se: se == null ? null : r1(se),
    relSe: se != null && v ? se / v : null, treslagAndel: andel, planVolumDaa: plan == null ? null : r1(plan),
    avvikPst: plan ? Math.round(((v - plan) / plan) * 100) : null, sikker: n >= MIN_PUNKTER && (se == null || se / v <= 0.2),
    sist: pkt.map((p) => p.r.dato).sort().at(-1), brukt: b.ekstra?.RELASKOP || null,
  };
}

// Planens volum (m³/daa) skrevet fram til i år – det målingene sammenlignes med.
export function planVolumNaa(b, iAar = new Date().getFullYear()) { const k = JSON.parse(JSON.stringify(b)); framskrivTilAar(k, iAar); return r1(startTilstand(k).volumDaa || 0) || null; }

// Bonitet (H40) som passer målt overhøyde og alder – nærmeste klasse. null uten målt overhøyde eller alder.
export function bonitetFraHoyde(overhoyde, alder, treslag = 'G') {
  if (!(overhoyde > 0) || !(alder > 0)) return null;
  let best = null;
  for (const bo of BONITETER) {
    const tilBrh = Math.max(4, 14 - bo * 0.4) * (treslag === 'L' ? 0.6 : 1); const bh = alder - tilBrh; if (bh <= 0) continue;
    const ho = 1.3 + bo * (bh / 40) ** 0.75; const avvik = Math.abs(ho - overhoyde);
    if (!best || avvik < best.avvik) best = { bo, avvik };
  }
  return best?.bo ?? null;
}

// Forslag: hva som endres om bestandet oppdateres fra målingene (før/etter for volum, tilvekst, treslag og bonitet).
export function forslag(S, b, opt = {}) {
  const sm = sammendrag(S, b, opt); if (!sm || !sm.n) return null; // volum krever målt høyde
  const iAar = opt.iAar ?? new Date().getFullYear();
  const kopi = JSON.parse(JSON.stringify(b)); framskrivTilAar(kopi, iAar);
  const for_ = { volumDaa: r1(startTilstand(kopi).volumDaa), tilvekstDaa: arligTilvekstDaa(kopi), bonitet: kopi.bonitet, treslagAndel: kopi.treslagAndel || null };
  const overhoyder = sm.punkter.filter((p) => p.r.relaskop?.hoydeType !== 'middel' && Number(p.r.relaskop?.hoyde) > 0).map((p) => Number(p.r.relaskop.hoyde));
  const nyBonitet = overhoyder.length ? bonitetFraHoyde(overhoyder.reduce((a, x) => a + x, 0) / overhoyder.length, startTilstand(kopi).alder, kopi.treslag || 'G') : null;
  const etter = { ...kopi, volumDaa: sm.volumDaa };
  return { sm, for: for_, etter: { volumDaa: sm.volumDaa, tilvekstDaa: arligTilvekstDaa(etter), treslagAndel: sm.treslagAndel }, nyBonitet: nyBonitet && nyBonitet !== kopi.bonitet ? nyBonitet : null };
}

// Oppdaterer bestandet fra målingene. valg: { treslag = true, bonitet = false, hoyde = true }. Lagrer forrige verdier for angring.
export function oppdaterBestand(S, b, { treslag = true, bonitet = false, hoyde = true, iAar = new Date().getFullYear(), dato = new Date().toISOString().slice(0, 10) } = {}) {
  const f = forslag(S, b, { iAar }); if (!f) return null;
  const forrige = { volumDaa: b.volumDaa ?? null, alder: b.alder ?? null, takstAar: b.takstAar ?? null, treslagAndel: b.treslagAndel ?? null, bonitet: b.bonitet ?? null, hoyde: b.hoyde ?? null, merknad: b.merknad ?? null, harEkstra: !!b.ekstra };
  framskrivTilAar(b, iAar);
  if (b.alder == null) { const s = startTilstand(b); if (s.alder) b.alder = Math.round(s.alder); }
  b.volumDaa = f.sm.volumDaa; b.takstAar = iAar;
  if (treslag && f.sm.treslagAndel) b.treslagAndel = f.sm.treslagAndel;
  if (hoyde && f.sm.maalteHoyder && f.sm.middelhoyde) b.hoyde = f.sm.middelhoyde;
  if (bonitet && f.nyBonitet) b.bonitet = f.nyBonitet;
  b.ekstra = { ...(b.ekstra || {}), RELASKOP: { forrige, dato, n: f.sm.n, volumDaa: f.sm.volumDaa, grunnflateDaa: f.sm.grunnflateDaa } };
  const merk = `Oppdatert fra ${f.sm.n} relaskopmåling${f.sm.n === 1 ? '' : 'er'} ${dato}: ${String(f.for.volumDaa).replace('.', ',')} → ${String(f.sm.volumDaa).replace('.', ',')} m³/daa`;
  b.merknad = [String(b.merknad || '').split('; ').filter((m) => m && !m.startsWith('Oppdatert fra ') ).join('; '), merk].filter(Boolean).join('; ');
  b.endret = new Date().toISOString();
  return f;
}

// Angrer siste oppdatering fra relaskopmålinger.
export function angre(b) {
  const k = b?.ekstra?.RELASKOP; if (!k) return false;
  const { harEkstra, ...forrige } = k.forrige;
  for (const [n, v] of Object.entries(forrige)) { if (v === null || v === undefined) delete b[n]; else b[n] = v; }
  const { RELASKOP, ...rest } = b.ekstra; if (harEkstra || Object.keys(rest).length) b.ekstra = rest; else delete b.ekstra;
  b.endret = new Date().toISOString();
  return true;
}

// Tekst til meldingen etter at en måling er lagret: hva målingene viser, og om bestandet bør oppdateres.
export function meldingTekst(f) {
  if (!f) return '';
  const { sm } = f; const fmt = (v) => String(v).replace('.', ',');
  const avvik = sm.avvikPst == null ? '' : ` Planen har ${fmt(sm.planVolumDaa)} m³/daa (${sm.avvikPst > 0 ? '+' : sm.avvikPst < 0 ? '−' : ''}${Math.abs(sm.avvikPst)} %).`;
  const usikker = sm.n < MIN_PUNKTER ? ` Med ${sm.n} punkt${sm.n === 1 ? '' : 'er'} er anslaget usikkert – mål helst minst ${MIN_PUNKTER} punkter spredt i bestandet.` : !sm.sikker ? ' Spredningen mellom punktene er stor, så anslaget er usikkert.' : '';
  return `${sm.n} relaskopmåling${sm.n === 1 ? '' : 'er'} i bestandet gir ${fmt(sm.volumDaa)} m³/daa (grunnflate ${fmt(sm.grunnflateDaa)} m²/daa).${avvik}${usikker}`;
}
