// Tømmersalg (beta): råd om hvilken kjøper som trolig gir best netto til skogeier for tømmeret i et bestand.
// Modellen lærer av skogeierens egne virkesoppgjør, kontrakter og tilbud (S.tommeroppgjor, og prisforslagene i
// «Del med tømmerkjøper»). Hver registrering sammenlignes med en referanse: det planen ville regnet som netto for
// samme sortimentsfordeling, hogstform og terreng. Avviket (kr/m³ netto over eller under referansen) sier hvor mye
// bedre eller dårligere kjøperen var enn planen regner med. For et nytt bestand vektes kjøperens avvik etter hvor like registreringene er
// (treslag, hogstform, bratthet, markfukt) og hvor ferske de er, og trekkes mot snittet når grunnlaget er tynt.
// Alt regnes lokalt i planen. Ingen DOM – kan testes i Node.
import { STANDARD_INNSTILLINGER, HOGSTTYPER } from './model.js';
import { vurdering as brattVurdering } from './bratthet.js';
import { vurdering as fuktVurdering } from './markfukt.js';
import { SORTIMENT } from './tommer-felles.js';
import { KJOPERE, SAGANDEL, volumer, fordelSortiment, delingPakke } from './tommerkjoper.js';

export const KILDER = {
  oppgjor: { navn: 'Virkesoppgjør', vekt: 1 },
  kontrakt: { navn: 'Kontrakt', vekt: 0.8 },
  tilbud: { navn: 'Tilbud', vekt: 0.5 },
};
export const SALGSFORMER = { leveranse: 'Leveransevirke (pris levert, drift trekkes)', rot: 'Rotsalg (pris på rot)' };
export const HALVERINGSTID = 2;   // år: et oppgjør teller halvparten etter to år
export const KRYMPING = 1;        // «antall registreringer» snittet teller som, når en kjøper har lite data
export const LITEN_FORSKJELL = 0.03;
export const MIN_RELEVANS = 0.25; // samlet vekt før en kjøper regnes å ha data for denne typen skog

// Forholdet mellom sagtømmer- og massevirkepris, brukt til å dele planens snittpris på sortiment.
const SAG_MASSE = { G: 1.75, F: 1.6 };
const BRATT = ['lett', 'bratt', 'svart', 'taubane'];
const FUKT = ['torr', 'fuktig', 'vat', 'svart'];
const TERRENG_DRIFT = { bratt: [0, 30, 80, 150], fukt: [0, 0, 20, 40] }; // kr/m³ ekstra drift etter nivå
const r0 = (v) => Math.round(v || 0);
const iDag = () => new Date().toISOString().slice(0, 10);
const innFor = (S) => ({ ...STANDARD_INNSTILLINGER, ...(S?.innstillinger || {}) });
const tsFor = (id) => SORTIMENT.find((s) => s.id === id)?.treslag || 'G';

// Referansepriser per sortiment fra planens snittpriser (kr/m³), slik at sluttavvirkning med vanlig sagandel gir snittprisen.
export function referansePriser(inn = STANDARD_INNSTILLINGER) {
  const ut = {};
  for (const ts of ['G', 'F']) {
    const p = inn.pris?.[ts] ?? STANDARD_INNSTILLINGER.pris[ts]; const a = SAGANDEL.sluttavvirkning[ts]; const k = SAG_MASSE[ts];
    const masse = p / (a * k + 1 - a);
    ut[`${ts.toLowerCase()}s`] = masse * k; ut[`${ts.toLowerCase()}m`] = masse;
  }
  ut.lm = inn.pris?.L ?? STANDARD_INNSTILLINGER.pris.L;
  return ut;
}

// Terrenget i bestandet som klasser (0 = lett/tørr … 3 = taubane/svært bløtt), fra bratthets- og markfuktkartet.
export function terrengFor(b) {
  const br = b?.bratthet ? brattVurdering(b.bratthet)?.niva : null; const fu = b?.markfukt ? fuktVurdering(b.markfukt)?.niva : null;
  return { bratt: br ? BRATT.indexOf(br) : null, fukt: fu ? FUKT.indexOf(fu) : null };
}
export const terrengTekst = (t = {}) => [t.bratt != null ? ['lett terreng', 'bratt', 'svært bratt', 'taubane'][t.bratt] : null, t.fukt != null ? ['tørr mark', 'fuktig', 'våt mark', 'svært bløtt'][t.fukt] : null].filter(Boolean).join(', ') || 'terreng ikke beregnet';

// Modellert driftskostnad (kr/m³) for hogstformen, treslaget og terrenget.
export function referanseDrift(hogst, treslag, terreng = {}, inn = STANDARD_INNSTILLINGER) {
  let d = hogst === 'tynning' ? (inn.driftTynning ?? 280) : (inn.drift?.[treslag] ?? inn.drift?.G ?? 180);
  if (hogst === 'lukkethogst') d += inn.lukketTillegg ?? 40;
  if (terreng.bratt != null) d += TERRENG_DRIFT.bratt[terreng.bratt] || 0;
  if (terreng.fukt != null) d += TERRENG_DRIFT.fukt[terreng.fukt] || 0;
  return d;
}

const sumM3 = (sort) => Object.values(sort || {}).reduce((s, v) => s + (typeof v === 'number' ? v : v?.m3 || 0), 0);
const hovedTreslag = (sort) => {
  const per = { G: 0, F: 0, L: 0 }; for (const [id, v] of Object.entries(sort || {})) per[tsFor(id)] += typeof v === 'number' ? v : v?.m3 || 0;
  return Object.entries(per).sort((a, c) => c[1] - a[1])[0][0];
};

// Referansenetto (kr) for en sortimentsfordeling { gs: m3, ... } – det planen ville regnet med.
export function referanseNetto(sort, { hogst = 'sluttavvirkning', terreng = {}, inn = STANDARD_INNSTILLINGER } = {}) {
  const pris = referansePriser(inn); let brutto = 0; let drift = 0; let m3 = 0;
  for (const [id, v] of Object.entries(sort || {})) {
    const q = typeof v === 'number' ? v : v?.m3 || 0; if (!(q > 0) || pris[id] == null) continue;
    brutto += q * pris[id]; drift += q * referanseDrift(hogst, tsFor(id), terreng, inn); m3 += q;
  }
  return { brutto, drift, netto: brutto - drift, m3, perM3: m3 ? (brutto - drift) / m3 : null };
}

// ---------- registreringene (virkesoppgjør, kontrakter og tilbud) ----------
const tall = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v));
const tekst = (v, n) => (v == null ? '' : String(v).trim().slice(0, n));
export function rensOppgjor(o = {}) {
  const sortiment = {};
  for (const { id } of SORTIMENT) { const m3 = tall(o.sortiment?.[id]?.m3); const pris = tall(o.sortiment?.[id]?.pris); if (m3) sortiment[id] = { m3, pris }; }
  const t = o.terreng || {}; const kl = (v) => (Number.isInteger(v) && v >= 0 && v <= 3 ? v : null);
  return {
    id: tekst(o.id, 20) || `to${Math.random().toString(36).slice(2, 9)}`,
    dato: /^\d{4}-\d{2}-\d{2}$/.test(String(o.dato || '')) ? String(o.dato) : iDag(),
    kjoper: tekst(o.kjoper, 80), kilde: KILDER[o.kilde] ? o.kilde : 'oppgjor', salgsform: SALGSFORMER[o.salgsform] ? o.salgsform : 'leveranse',
    bestandId: tekst(o.bestandId, 60), bestandNr: tekst(o.bestandNr, 20),
    hogst: HOGSTTYPER.includes(o.hogst) ? o.hogst : 'sluttavvirkning',
    treslag: ['G', 'F', 'L'].includes(o.treslag) ? o.treslag : hovedTreslag(sortiment),
    terreng: { bratt: kl(t.bratt), fukt: kl(t.fukt) },
    sortiment, drift: tall(o.drift), merknad: tekst(o.merknad, 500),
  };
}
export function sjekkOppgjor(o) {
  if (!o.kjoper) return 'Oppgi kjøper';
  const s = Object.values(o.sortiment || {}); if (!s.length) return 'Oppgi volum for minst ett sortiment';
  if (s.some((x) => x.pris == null)) return 'Oppgi pris for hvert sortiment med volum';
  return null;
}
// Ny registrering fra et bestand: treslag, hogstform og terreng hentes fra planen.
export function nyttOppgjor(S, b, felt = {}) {
  const v = b ? (() => { try { return volumer(b, { inn: innFor(S) }); } catch { return null; } })() : null;
  return rensOppgjor({ hogst: v?.hogst?.type, treslag: b?.treslag, terreng: b ? terrengFor(b) : {}, bestandId: b?.id || '', bestandNr: b?.nr || '', ...felt });
}

// Netto per m³ i en registrering og avviket mot referansen (kr/m³).
export function vurderOppgjor(o, inn = STANDARD_INNSTILLINGER) {
  const m3 = sumM3(o.sortiment); if (!m3) return null;
  let brutto = 0; for (const [id, v] of Object.entries(o.sortiment)) brutto += (v.pris || 0) * (v.m3 || 0);
  const ref = referanseNetto(o.sortiment, { hogst: o.hogst, terreng: o.terreng, inn });
  // Rotsalg: prisene er netto på rot. Leveranse: driften trekkes; mangler den, brukes modellert drift (bare prisen sammenlignes).
  const drift = o.salgsform === 'rot' ? 0 : o.drift != null ? o.drift * m3 : ref.drift;
  const netto = brutto - drift;
  return { m3, brutto, drift, netto, perM3: netto / m3, ref, avvik: netto / m3 - ref.perM3 };
}

// Prisforslag fra «Del med tømmerkjøper» som registreringer (kilde: tilbud).
export function tilbudFraDelinger(S, { inn = innFor(S), iAar = new Date().getFullYear() } = {}) {
  const ut = []; const best = new Map((S?.bestand || []).map((b) => [b.id, b]));
  for (const d of S?.tommerdeling || []) {
    if (!d.svar?.length) continue;
    let pakke; try { pakke = delingPakke(S, d, { inn, iAar }); } catch { continue; }
    const sort = pakke.sum?.sortiment || {}; if (!sumM3(sort)) continue;
    const bl = (d.bestand || []).map((id) => best.get(id)).filter(Boolean);
    const terr = bl.map(terrengFor); const maks = (k) => { const v = terr.map((t) => t[k]).filter((x) => x != null); return v.length ? Math.max(...v) : null; };
    const hogst = bl.map((b) => volumer(b, { inn, iAar }).hogst?.type).filter(Boolean)[0] || 'sluttavvirkning';
    for (const s of d.svar) {
      if (!s.firma || s.fastSum != null || !SORTIMENT.some(({ id }) => sort[id] && s.priser?.[id] != null)) continue;
      const sortiment = {}; for (const { id } of SORTIMENT) if (sort[id] && s.priser?.[id] != null) sortiment[id] = { m3: sort[id], pris: s.priser[id] };
      ut.push({ ...rensOppgjor({ id: `${d.id}-${s.mottakerId || s.firma}`, dato: String(s.mottatt || d.laget || '').slice(0, 10), kjoper: s.firma, kilde: d.valgt && d.valgt === s.mottakerId ? 'kontrakt' : 'tilbud', salgsform: d.salgsform === 'rot' ? 'rot' : 'leveranse', hogst, terreng: { bratt: maks('bratt'), fukt: maks('fukt') }, sortiment, drift: d.salgsform === 'leveranse' ? s.drift : null }), fraDeling: true });
    }
  }
  return ut;
}

// Alle registreringer som modellen lærer av, med vurdering.
export function registreringer(S, { inn = innFor(S), iAar, medDelinger = true } = {}) {
  const egne = (S?.tommeroppgjor || []).map((o) => ({ ...o, fraDeling: false }));
  const alle = [...egne, ...(medDelinger ? tilbudFraDelinger(S, { inn, iAar }) : [])];
  return alle.map((o) => ({ ...o, v: vurderOppgjor(o, inn) })).filter((o) => o.v && Number.isFinite(o.v.avvik));
}

const navnNokkel = (n) => String(n || '').toLowerCase().replace(/\s+/g, ' ').trim();
// Hvor lik en registrering er bestandet (0–1).
export function likhet(o, mal) {
  let w = o.treslag === mal.treslag ? 1 : 0.4;
  w *= o.hogst === mal.hogst ? 1 : (o.hogst === 'tynning') !== (mal.hogst === 'tynning') ? 0.4 : 0.8;
  if (o.terreng?.bratt != null && mal.terreng?.bratt != null) w *= 1 / (1 + Math.abs(o.terreng.bratt - mal.terreng.bratt));
  if (o.terreng?.fukt != null && mal.terreng?.fukt != null) w *= 0.85 ** Math.abs(o.terreng.fukt - mal.terreng.fukt);
  return w;
}
const aarSiden = (dato, idag) => Math.max(0, (Date.parse(idag) - Date.parse(dato)) / (365.25 * 864e5)) || 0;
export const vekt = (o, mal, idag = iDag()) => (KILDER[o.kilde]?.vekt ?? 0.5) * 0.5 ** (aarSiden(o.dato, idag) / HALVERINGSTID) * likhet(o, mal);

// Det som selges fra bestandet: planlagt hogst, ellers stående volum, fordelt på sortiment.
export function salgFor(S, b, { inn = innFor(S), iAar = new Date().getFullYear() } = {}) {
  if (!b) return null;
  const v = volumer(b, { inn, iAar }); const hogst = v.hogst?.type || 'sluttavvirkning';
  const m3 = v.hogst ? v.hogst.m3 : b.miljo ? 0 : v.staaende;
  if (!(m3 > 0)) return null;
  const sort = fordelSortiment([{ treslag: b.treslag || 'G', hogst, m3 }]);
  return { hogst, aar: v.hogst?.aar ?? null, planlagt: !!v.hogst, m3, sortiment: Object.fromEntries(Object.entries(sort).filter(([, x]) => x > 0)), treslag: b.treslag || 'G', terreng: terrengFor(b) };
}

// ---------- felles læring (tommerpriser.js på serveren) ----------
// Skogeiere som samtykker, deler oppgjør og kontrakter anonymt. Serveren publiserer bare sammenstilt statistikk:
// hvor mye bedre eller dårligere hver kjøper er enn snittet av kjøperne i samme gruppe, med minst fem skogeiere bak.
export const LANDSDELER = { ost: 'Østlandet', sor: 'Sørlandet', vest: 'Vestlandet', midt: 'Trøndelag', nord: 'Nord-Norge' };
const FYLKE_LANDSDEL = {
  '01': 'ost', '02': 'ost', '03': 'ost', '04': 'ost', '05': 'ost', '06': 'ost', '07': 'ost', '08': 'ost', '30': 'ost', '31': 'ost', '32': 'ost', '33': 'ost', '34': 'ost', '38': 'ost', '39': 'ost', '40': 'ost',
  '09': 'sor', 10: 'sor', 42: 'sor', 11: 'vest', 12: 'vest', 14: 'vest', 15: 'vest', 46: 'vest', 16: 'midt', 17: 'midt', 50: 'midt', 18: 'nord', 19: 'nord', 20: 'nord', 54: 'nord', 55: 'nord', 56: 'nord',
};
export function landsdelFor(S) { const nr = String(S?.eiendom?.kommunenr || '').replace(/\D/g, ''); return nr.length >= 3 ? FYLKE_LANDSDEL[nr.padStart(4, '0').slice(0, 2)] || null : null; }
export const gruppeFor = (o) => `${o.treslag === 'G' ? 'G' : 'FL'}-${o.hogst === 'tynning' ? 'T' : 'S'}`;
export const terrengKlasse = (t = {}) => (t?.bratt == null && t?.fukt == null ? null : (t.bratt ?? 0) >= 1 || (t.fukt ?? 0) >= 2 ? 'K' : 'L');
// Cellene en registrering hører til, fra den mest presise til hele landet, med vekten cellen får i rådet.
export function cellerFor({ landsdel = null, gruppe, terreng = null }) {
  const ut = [];
  if (landsdel && terreng) ut.push([`${landsdel}|${gruppe}|${terreng}`, 1]);
  if (landsdel) ut.push([`${landsdel}|${gruppe}`, 0.8], [landsdel, 0.5]);
  ut.push([`*|${gruppe}`, 0.5], ['*', 0.3]);
  return ut;
}
// Bare kjente kjøperorganisasjoner deles (ikke fritekst, som kan være navn på personer).
export function kjentKjoper(navn) { const k = navnNokkel(navn); return KJOPERE.find((x) => navnNokkel(x) === k) || null; }
export const DELES = ['oppgjor', 'kontrakt'];
// Det som sendes når skogeieren har samtykket: egne oppgjør og kontrakter med kjent kjøper. Serveren regner avviket
// mot standardreferansen og lagrer verken priser, bestand eller eiendom.
export function bidragFra(S) {
  return (S?.tommeroppgjor || []).filter((o) => DELES.includes(o.kilde) && kjentKjoper(o.kjoper)).map((o) => ({
    id: o.id, dato: o.dato, kjoper: kjentKjoper(o.kjoper), kilde: o.kilde, salgsform: o.salgsform, hogst: o.hogst, treslag: o.treslag, terreng: o.terreng, sortiment: o.sortiment, drift: o.drift,
  }));
}
export const BIDRAG_VEKT = { '5–9': 0.6, '10–19': 1.2, '20+': 2 };
// Indeks over den publiserte statistikken: celle → kjøper → { rel, bidrag }.
export function fellesIndeks(felles) {
  const m = new Map(); for (const c of felles?.celler || []) { if (!m.has(c.celle)) m.set(c.celle, new Map()); m.get(c.celle).set(navnNokkel(c.kjoper), c); }
  return m;
}
function fellesFor(indeks, mal, navn) {
  if (!indeks?.size) return null;
  for (const [celle, vekt] of cellerFor(mal)) { const c = indeks.get(celle)?.get(navnNokkel(navn)); if (c) return { rel: c.rel, bidrag: c.bidrag, celle, vekt: (BIDRAG_VEKT[c.bidrag] ?? 0.6) * vekt }; }
  return null;
}

const sikkerhet = (n) => (n < MIN_RELEVANS ? 'ingen' : n < 1.2 ? 'lav' : n < 3 ? 'middels' : 'god');
export const SIKKERHET = { ingen: 'Ingen data', lav: 'Lav', middels: 'Middels', god: 'God' };

// Rangering av kjøpere for bestandet, og rådet.
export function anbefaling(S, b, { inn = innFor(S), iAar = new Date().getFullYear(), idag = iDag(), kjopere = KJOPERE, felles = null } = {}) {
  const salg = salgFor(S, b, { inn, iAar }); if (!salg) return null;
  const ref = referanseNetto(salg.sortiment, { hogst: salg.hogst, terreng: salg.terreng, inn });
  const mal = { treslag: salg.treslag, hogst: salg.hogst, terreng: salg.terreng };
  const fmal = { landsdel: landsdelFor(S), gruppe: gruppeFor(salg), terreng: terrengKlasse(salg.terreng) };
  const indeks = felles instanceof Map ? felles : fellesIndeks(felles);
  const reg = registreringer(S, { inn, iAar });
  // Snittet av alle registreringer (vektet) er det en kjøper uten data antas å gi.
  let sw = 0; let swr = 0; for (const o of reg) { const w = vekt(o, mal, idag); sw += w; swr += w * o.v.avvik; }
  const mu = sw > 0 ? swr / sw : 0;
  const per = new Map();
  for (const n of kjopere) per.set(navnNokkel(n), { navn: n, liste: [] });
  for (const o of reg) { const k = navnNokkel(o.kjoper); if (!per.has(k)) per.set(k, { navn: o.kjoper, liste: [] }); per.get(k).liste.push(o); }
  const rader = [...per.values()].map(({ navn, liste }) => {
    let w = 0; let wr = 0; let wr2 = 0;
    const med = liste.map((o) => ({ o, w: vekt(o, mal, idag) }));
    for (const { o, w: x } of med) { w += x; wr += x * o.v.avvik; wr2 += x * o.v.avvik ** 2; }
    // Felles data gir kjøperens utgangspunkt (snittet + kjøperens forskjell fra snittet), egne data justerer det.
    const f = fellesFor(indeks, fmal, navn); const pv = f?.vekt || 0; const K = KRYMPING + pv;
    const avvik = (wr + K * (mu + (f?.rel || 0))) / (w + K); const tot = w + pv;
    const sd = w > 0 ? Math.sqrt(Math.max(0, wr2 / w - (wr / w) ** 2)) : null;
    const nermest = med.sort((a, c) => c.w - a.w)[0]?.o || null;
    return { navn, antall: liste.length, vekt: tot, egenVekt: w, felles: f, relevant: tot >= MIN_RELEVANS, sikkerhet: sikkerhet(tot), avvik, sd, netto: ref.netto + avvik * ref.m3, perM3: ref.perM3 + avvik, sist: liste.map((o) => o.dato).sort().pop() || null, nermest };
  }).sort((a, c) => c.relevant - a.relevant || c.netto - a.netto);
  const medData = rader.filter((r) => r.relevant);
  const best = medData[0] || null; const nest = medData[1] || null;
  const forskjell = best && nest ? (best.netto - nest.netto) / Math.abs(nest.netto || 1) : null;
  let raad; let type;
  if (!reg.length && !best) { type = 'ingen'; raad = 'Ingen oppgjør, kontrakter eller tilbud er registrert ennå. Innhent tilbud fra minst tre kjøpere med «Del med tømmerkjøper», og registrer oppgjøret etter salget. Da lærer modellen hvilken kjøper som gir best netto for din skog.'; }
  else if (!best) { type = 'ingen'; raad = 'Registreringene ligner lite på dette bestandet. Innhent tilbud fra flere kjøpere.'; }
  else if (medData.length < 2) { type = 'usikker'; raad = `Bare ${best.navn} har data som ligner dette bestandet. Innhent tilbud fra flere kjøpere for å kunne sammenligne.`; }
  else if (best.sikkerhet === 'lav' || forskjell < LITEN_FORSKJELL) { type = 'usikker'; raad = `${best.navn} ser ut til å gi best netto, men ${forskjell < LITEN_FORSKJELL ? 'forskjellen til neste er liten' : 'grunnlaget er tynt'}. Innhent tilbud fra ${best.navn} og ${nest.navn} og sammenlign.`; }
  else { type = 'tydelig'; raad = `${best.navn} har gitt best netto for skog som ligner dette bestandet, om lag ${Math.round(forskjell * 100)} % mer enn ${nest.navn}. Be ${best.navn} om tilbud først, men innhent gjerne ett tilbud til.`; }
  if (best && type !== 'ingen' && rader.some((r) => r.relevant && r.felles)) raad += ' Rådet bygger også på sammenstilte oppgjør fra andre skogeiere.';
  return { salg, ref, mu, rader, best, nest, forskjell, raad, type, antallReg: reg.length, landsdel: fmal.landsdel, fellesBrukt: rader.some((r) => r.felles) };
}

// Hva modellen har lært om hver kjøper: snittavvik (kr/m³) i grupper av skog og terreng.
export const GRUPPER = [
  { id: 'gran', navn: 'Gran', f: (o) => o.treslag === 'G' },
  { id: 'furu', navn: 'Furu og lauv', f: (o) => o.treslag !== 'G' },
  { id: 'lett', navn: 'Lett terreng', f: (o) => (o.terreng?.bratt ?? 0) <= 0 && (o.terreng?.fukt ?? 0) <= 1 },
  { id: 'krevende', navn: 'Bratt eller vått', f: (o) => (o.terreng?.bratt ?? 0) >= 1 || (o.terreng?.fukt ?? 0) >= 2 },
  { id: 'tynning', navn: 'Tynning', f: (o) => o.hogst === 'tynning' },
];
export function kjoperProfil(S, { inn = innFor(S), iAar, idag = iDag() } = {}) {
  const reg = registreringer(S, { inn, iAar }); const per = new Map();
  for (const o of reg) { const k = navnNokkel(o.kjoper); if (!per.has(k)) per.set(k, { navn: o.kjoper, liste: [] }); per.get(k).liste.push(o); }
  return [...per.values()].map(({ navn, liste }) => {
    const snitt = (l) => { let w = 0; let wr = 0; for (const o of l) { const x = (KILDER[o.kilde]?.vekt ?? 0.5) * 0.5 ** (aarSiden(o.dato, idag) / HALVERINGSTID); w += x; wr += x * o.v.avvik; } return w ? { avvik: wr / w, n: l.length } : null; };
    return { navn, antall: liste.length, alle: snitt(liste), grupper: Object.fromEntries(GRUPPER.map((g) => [g.id, snitt(liste.filter(g.f))])) };
  }).sort((a, c) => c.alle.avvik - a.alle.avvik);
}

