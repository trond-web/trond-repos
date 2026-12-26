// Utvalgsbøtte: navngitte utvalg av bestand som lagres i planen (S.utvalg), med summer for volum, treslag,
// hogstklasse, bonitet og verdi. Ren logikk – grensesnittet ligger i utvalg-ui.js.
import { startTilstand, framskrivTilAar, bestandAndeler, hogstklasseFor, STANDARD_INNSTILLINGER, nyId } from './model.js';
import { ledig, HOGSTOPPDRAG } from './oppdrag.js';

export const TRESLAG = ['G', 'F', 'L'];
export const TRESLAG_NAVN = { G: 'Gran', F: 'Furu', L: 'Lauv' };

// Sørger for at planen har en utvalgsliste: { liste: [{ id, navn, ider: [bestand-id], opprettet, endret }], aktiv: id|null }.
// nokkel: 'utvalg' for bestand, 'tiltaksutvalg' for tiltak (tiltaksutvalg.js) – samme form.
export function sikreUtvalg(S, nokkel = 'utvalg') {
  if (!S[nokkel] || !Array.isArray(S[nokkel].liste)) S[nokkel] = { liste: [], aktiv: null };
  return S[nokkel];
}
export function aktivtUtvalg(S, nokkel = 'utvalg') {
  const u = sikreUtvalg(S, nokkel);
  return u.liste.find((x) => x.id === u.aktiv) || null;
}
export function nyttUtvalg(S, navn, naa = new Date(), nokkel = 'utvalg') {
  const u = sikreUtvalg(S, nokkel); const dato = naa.toISOString().slice(0, 10);
  const nr = u.liste.length + 1;
  const ut = { id: nyId('u'), navn: String(navn || '').trim() || `Utvalg ${nr}`, ider: [], opprettet: dato, endret: dato };
  u.liste.push(ut); u.aktiv = ut.id; return ut;
}
export function slettUtvalg(S, id, nokkel = 'utvalg') {
  const u = sikreUtvalg(S, nokkel); u.liste = u.liste.filter((x) => x.id !== id);
  if (u.aktiv === id) u.aktiv = u.liste[0]?.id || null;
}
// Legger til eller fjerner ett bestand. Gir true når det ble lagt til.
export function veksle(ut, id, naa = new Date()) {
  const i = ut.ider.indexOf(id);
  if (i >= 0) ut.ider.splice(i, 1); else ut.ider.push(id);
  ut.endret = naa.toISOString().slice(0, 10);
  return i < 0;
}
export function settMange(ut, ider, med, naa = new Date()) {
  const sett = new Set(ut.ider);
  for (const id of ider) { if (med) sett.add(id); else sett.delete(id); }
  ut.ider = [...sett]; ut.endret = naa.toISOString().slice(0, 10);
}
// Bestandene i utvalget som fortsatt finnes i planen (bestand kan være slått sammen eller slettet siden).
export function bestandI(S, ut) {
  if (!ut) return [];
  const ider = new Set(ut.ider);
  return (S.bestand || []).filter((b) => ider.has(b.id));
}

// Summer for en liste bestand. Volum per treslag fordeles etter treslagsandelene i bestandet (ellers hovedtreslaget).
// «fram» er volumet skrevet fram til iAar med vekstmodellen for bestand med eldre takst.
export function oppsummer(bestand, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear() } = {}) {
  const tom = () => ({ G: 0, F: 0, L: 0 });
  const r = {
    antall: bestand.length, areal: 0, volum: 0, fram: 0, perTreslag: tom(), perTreslagFram: tom(), arealTreslag: tom(),
    perHk: {}, utenHk: 0, perBonitet: {}, alderSum: 0, alderAreal: 0, eldsteTakst: null, brutto: 0, drift: 0, netto: 0,
  };
  for (const b of bestand) {
    const a = Number(b.areal) || 0; const s = startTilstand(b);
    const v = (s.volumDaa || 0) * a;
    const kopi = { ...b, ekstra: { ...(b.ekstra || {}) } };
    framskrivTilAar(kopi, iAar);
    const vf = (startTilstand(kopi).volumDaa || 0) * a;
    r.areal += a; r.volum += v; r.fram += vf;
    const ts = TRESLAG.includes(b.treslag) ? b.treslag : 'G';
    r.arealTreslag[ts] += a;
    for (const [t, andel] of Object.entries(bestandAndeler(b))) {
      const k = TRESLAG.includes(t) ? t : 'G';
      r.perTreslag[k] += v * andel; r.perTreslagFram[k] += vf * andel;
      r.brutto += vf * andel * (inn.pris?.[k] ?? inn.pris?.G ?? 0);
      r.drift += vf * andel * (inn.drift?.[k] ?? inn.drift?.G ?? 0);
    }
    const hk = hogstklasseFor(b, inn);
    if (hk) r.perHk[hk] = (r.perHk[hk] || 0) + a; else r.utenHk += a;
    const bon = b.bonitet ? String(b.bonitet) : 'ukjent';
    r.perBonitet[bon] = (r.perBonitet[bon] || 0) + a;
    const alder = b.alder ?? (s.alder || null);
    if (alder !== null && alder !== undefined && a > 0) { r.alderSum += alder * a; r.alderAreal += a; }
    const ta = Number(b.takstAar) || null;
    if (ta && (r.eldsteTakst === null || ta < r.eldsteTakst)) r.eldsteTakst = ta;
  }
  r.netto = r.brutto - r.drift;
  r.m3Daa = r.areal ? r.volum / r.areal : 0;
  r.m3DaaFram = r.areal ? r.fram / r.areal : 0;
  r.alder = r.alderAreal ? r.alderSum / r.alderAreal : null;
  r.framskrevet = Math.abs(r.fram - r.volum) >= 0.5;
  return r;
}

const tall = (v, d = 0) => (v === null || v === undefined ? '' : Number(v).toLocaleString('nb-NO', { minimumFractionDigits: d, maximumFractionDigits: d }));
const pst = (del, hel) => (hel ? Math.round((100 * del) / hel) : 0);

// Kort tekst til e-post eller melding (f.eks. til en tømmerkjøper).
export function somTekst(ut, bestand, sum, { eiendom = '', iAar = new Date().getFullYear() } = {}) {
  const ts = TRESLAG.filter((t) => sum.perTreslagFram[t] >= 0.5).map((t) => `${TRESLAG_NAVN[t]} ${tall(sum.perTreslagFram[t])} m³ (${pst(sum.perTreslagFram[t], sum.fram)} %)`);
  return [
    `${ut.navn}${eiendom ? ` – ${eiendom}` : ''}`,
    `${sum.antall} bestand, ${tall(sum.areal, 1)} daa`,
    `Volum ca. ${tall(sum.fram)} m³${sum.framskrevet ? ` (skrevet fram til ${iAar}; takst ${tall(sum.volum)} m³)` : ''}, ${tall(sum.m3DaaFram, 1)} m³/daa`,
    ts.length ? `Treslag: ${ts.join(', ')}` : '',
    sum.alder !== null ? `Middelalder ca. ${Math.round(sum.alder)} år` : '',
    `Bestand: ${bestand.map((b) => b.nr).join(', ')}`,
  ].filter(Boolean).join('\n');
}

// CSV (semikolon, desimalkomma) med én rad per bestand og en sumrad.
export function somCsv(bestand, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear() } = {}) {
  const felt = (v) => { const s = v === null || v === undefined ? '' : typeof v === 'number' ? String(Math.round(v * 10) / 10).replace('.', ',') : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const kol = ['Bestand', 'Teig', 'Areal daa', 'Treslag', 'Bonitet', 'Hogstklasse', 'Alder', 'm³/daa', 'Volum m³', `Volum ${iAar} m³`, 'Gran m³', 'Furu m³', 'Lauv m³'];
  const rader = bestand.map((b) => {
    const s = oppsummer([b], { inn, iAar });
    return [b.nr, b.teig ?? '', b.areal, b.treslag || '', b.bonitet ?? '', hogstklasseFor(b, inn) ?? '', s.alder !== null ? Math.round(s.alder) : '', s.m3Daa, s.volum, s.fram, s.perTreslagFram.G, s.perTreslagFram.F, s.perTreslagFram.L];
  });
  const t = oppsummer(bestand, { inn, iAar });
  rader.push(['Sum', '', t.areal, '', '', '', t.alder !== null ? Math.round(t.alder) : '', t.m3Daa, t.volum, t.fram, t.perTreslagFram.G, t.perTreslagFram.F, t.perTreslagFram.L]);
  return `\ufeff${[kol, ...rader].map((r) => r.map(felt).join(';')).join('\n')}`;
}

// ---------- Oppdrag fra utvalget ----------
// Planlegger et oppdrag av en tiltakstype for bestandene: et ledig planlagt tiltak av typen brukes (det tidligste),
// ellers lages et nytt for hele bestandet i året aar. Miljøfigurer holdes utenfor hogstoppdrag, og bestand der tiltaket
// allerede ligger i et aktivt oppdrag, hoppes over. Endrer ingenting – se utforOppdragsplan.
export function planleggOppdrag(S, bestand, type, { aar = new Date().getFullYear() } = {}) {
  const r = { bruk: [], nye: [], miljo: [], opptatt: [], type, aar };
  const hogst = HOGSTOPPDRAG.includes(type);
  for (const b of bestand) {
    if (hogst && b.miljo) { r.miljo.push(b); continue; }
    const avType = (b.tiltak || []).filter((t) => t.type === type && t.status !== 'utfort');
    const fri = avType.filter((t) => ledig(t, S.oppdrag)).sort((x, y) => (x.aar || 0) - (y.aar || 0))[0];
    if (fri) r.bruk.push({ bestand: b, tiltak: fri });
    else if (avType.length) r.opptatt.push(b);
    else r.nye.push(b);
  }
  return r;
}
// Lager de nye tiltakene og gir listen [{ bestand, tiltak }] som lagOppdrag/leggTil tar imot.
export function utforOppdragsplan(plan, { nyId: lagId = nyId, navn = '' } = {}) {
  const nye = plan.nye.map((b) => {
    const t = { id: lagId('t'), type: plan.type, aar: plan.aar, prioritet: 2, status: 'planlagt', kilde: 'oppdrag', kommentar: navn ? `Fra utvalget «${navn}»` : 'Lagt til da oppdraget ble laget' };
    b.tiltak = b.tiltak || []; b.tiltak.push(t); return { bestand: b, tiltak: t };
  });
  return [...plan.bruk, ...nye];
}
