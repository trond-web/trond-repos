// Tiltaksbøtte: navngitte utvalg av tiltak som lagres i planen (S.tiltaksutvalg, samme form som bestandsutvalgene i
// utvalg.js). Summer for volum per treslag, netto, areal og kostnad per tiltakstype, per år, skogfond og tilskudd.
// Ren logikk – grensesnittet ligger i tiltaksutvalg-ui.js.
import { HOGSTTYPER, TILTAKSTYPER, STANDARD_INNSTILLINGER, framskriv, hogstAndel, hogstNettoPerM3, tiltakKostnad, bestandAndeler } from './model.js';
import { sikreUtvalg, aktivtUtvalg as aktivt, nyttUtvalg as nytt, slettUtvalg as slett, TRESLAG } from './utvalg.js';
import { ledig, HOGSTOPPDRAG } from './oppdrag.js';

export const NOKKEL = 'tiltaksutvalg';
export const SKOGKULTUR = ['planting', 'suppleringsplanting', 'markberedning', 'ungskogpleie', 'stammekvisting'];
export const GJODSLING_ANDEL = 0.4;   // tilskudd til gjødsling av skog som klimatiltak (Landbruksdirektoratet)
export const TETTERE_ANDEL = 0.3;     // tettere planting som klimatiltak – av plantekostnaden ut over minstekravet

export const sikre = (S) => sikreUtvalg(S, NOKKEL);
export const aktivtUtvalg = (S) => aktivt(S, NOKKEL);
export const nyttUtvalg = (S, navn, naa = new Date()) => nytt(S, navn, naa, NOKKEL);
export const slettUtvalg = (S, id) => slett(S, id, NOKKEL);

// Tiltakene i utvalget som fortsatt finnes, som [{ b, t }] sortert etter år og bestand.
export function tiltakI(S, ut) {
  if (!ut) return [];
  const ider = new Set(ut.ider);
  return (S.bestand || []).flatMap((b) => (b.tiltak || []).filter((t) => t.id && ider.has(t.id)).map((t) => ({ b, t })))
    .sort((x, y) => (x.t.aar || 0) - (y.t.aar || 0) || String(x.b.nr).localeCompare(String(y.b.nr), 'nb', { numeric: true }));
}

// Tiltak i et bestand som et trykk i kartet skal gjelde: ikke utførte (og av typen i filteret, når det er satt).
export const tiltakForTrykk = (b, type = '') => (b.tiltak || []).filter((t) => t.id && t.status !== 'utfort' && (!type || t.type === type));

// Trykk på et bestand: ligger noen av tiltakene der i utvalget, tas de ut; ellers legges de i. Gir { handling, antall }.
export function trykkBestand(ut, b, { type = '', naa = new Date() } = {}) {
  const ider = new Set(ut.ider);
  const iUtvalg = (b.tiltak || []).filter((t) => ider.has(t.id));
  if (iUtvalg.length) {
    for (const t of iUtvalg) ider.delete(t.id);
    ut.ider = [...ider]; ut.endret = naa.toISOString().slice(0, 10);
    return { handling: 'fjernet', antall: iUtvalg.length };
  }
  const nye = tiltakForTrykk(b, type);
  for (const t of nye) ider.add(t.id);
  ut.ider = [...ider]; ut.endret = naa.toISOString().slice(0, 10);
  return { handling: nye.length ? 'lagt-til' : 'ingen', antall: nye.length };
}

// Økonomi for ett tiltak (samme regnemåte som tiltaksplanen): hogst gir volum (framskrevet til tiltaksåret), brutto,
// netto og skogfond; andre tiltak gir kostnad. Volumet fordeles på treslag etter bestandets treslagsandeler.
export function okonomi(t, b, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear() } = {}) {
  const areal = t.arealDaa ?? b.areal ?? 0;
  const r = { areal, m3: 0, brutto: 0, netto: 0, kostnad: 0, skogfond: 0, perTreslag: { G: 0, F: 0, L: 0 } };
  if (HOGSTTYPER.includes(t.type)) {
    const aarFrem = Math.max(0, (t.aar || iAar) - iAar);
    const rad = framskriv([b], aarFrem, inn, { folgPlan: false }).perBestand.get(b.id)?.[aarFrem];
    r.m3 = (rad?.volumDaa || 0) * areal * hogstAndel(t.type, inn, t);
    r.netto = r.m3 * hogstNettoPerM3(t.type, b, inn);
    r.brutto = r.m3 * (inn.pris?.[b.treslag] ?? inn.pris?.G ?? 0);
    r.skogfond = (r.brutto * (inn.skogfondProsent ?? 0)) / 100;
    for (const [ts, a] of Object.entries(bestandAndeler(b))) r.perTreslag[TRESLAG.includes(ts) ? ts : 'G'] += r.m3 * a;
  } else {
    r.kostnad = tiltakKostnad(t.type, areal, inn);
    r.netto = -r.kostnad;
  }
  return r;
}

// Summer for tiltakene ([{ b, t }]). satser: planens tilskuddssatser (S.tilskudd.satser), der skogkultur er kommunens %.
export function oppsummer(liste, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear(), satser = {} } = {}) {
  const s = {
    antall: liste.length, utfort: 0, bestand: new Set(), areal: 0, m3: 0, brutto: 0, nettoHogst: 0, kostnad: 0, netto: 0, skogfond: 0,
    perTreslag: { G: 0, F: 0, L: 0 }, perType: {}, perAar: {}, tilskudd: { poster: [], sum: 0, manglerSats: false },
  };
  for (const { b, t } of liste) {
    const o = okonomi(t, b, { inn, iAar });
    if (t.status === 'utfort') s.utfort++;
    s.bestand.add(b.id); s.areal += o.areal; s.m3 += o.m3; s.brutto += o.brutto; s.kostnad += o.kostnad; s.netto += o.netto; s.skogfond += o.skogfond;
    if (HOGSTTYPER.includes(t.type)) s.nettoHogst += o.netto;
    for (const ts of TRESLAG) s.perTreslag[ts] += o.perTreslag[ts];
    const pt = (s.perType[t.type] = s.perType[t.type] || { antall: 0, areal: 0, m3: 0, netto: 0, kostnad: 0 });
    pt.antall++; pt.areal += o.areal; pt.m3 += o.m3; pt.netto += o.netto; pt.kostnad += o.kostnad;
    const aar = t.aar || iAar;
    const pa = (s.perAar[aar] = s.perAar[aar] || { antall: 0, m3: 0, netto: 0, kostnad: 0, skogfond: 0 });
    pa.antall++; pa.m3 += o.m3; pa.netto += o.netto; pa.kostnad += o.kostnad; pa.skogfond += o.skogfond;
  }
  s.antallBestand = s.bestand.size; delete s.bestand;
  // Tilskudd (anslag): skogkultur med kommunens sats, gjødsling 40 %, og mulig tilskudd for tettere planting.
  const kostAv = (typer) => typer.reduce((sum, ty) => sum + (s.perType[ty]?.kostnad || 0), 0);
  const kultur = kostAv(SKOGKULTUR);
  if (kultur > 0) {
    const sats = Number(satser.skogkultur);
    if (Number.isFinite(sats) && satser.skogkultur !== '' && satser.skogkultur != null) s.tilskudd.poster.push({ navn: 'Skogkultur (NMSK)', kr: (kultur * sats) / 100, tekst: `${sats} % av ${Math.round(kultur)} kr` });
    else { s.tilskudd.poster.push({ navn: 'Skogkultur (NMSK)', kr: null, tekst: 'Legg inn kommunens sats under Tilskudd' }); s.tilskudd.manglerSats = true; }
  }
  const gj = kostAv(['gjodsling']);
  if (gj > 0) s.tilskudd.poster.push({ navn: 'Gjødsling som klimatiltak', kr: gj * GJODSLING_ANDEL, tekst: `${GJODSLING_ANDEL * 100} % av ${Math.round(gj)} kr` });
  const pl = kostAv(['planting', 'suppleringsplanting']);
  if (pl > 0) s.tilskudd.poster.push({ navn: 'Tettere planting som klimatiltak', kr: null, mulig: pl * TETTERE_ANDEL, tekst: `Inntil ${TETTERE_ANDEL * 100} % av plantekostnaden ut over minstekravet` });
  s.tilskudd.sum = s.tilskudd.poster.reduce((sum, p) => sum + (p.kr || 0), 0);
  return s;
}

// Flytter tiltakene som ikke er utført, til et annet år. Gir antall flyttet.
export function flyttAar(liste, aar) {
  let n = 0;
  for (const { t } of liste) if (t.status !== 'utfort' && t.aar !== aar) { t.aar = aar; n++; }
  return n;
}
// Merker tiltakene som utført med dato. nullstillHogst: bestand med sluttavvirkning settes til hogstklasse I.
export function markerUtfort(liste, { idag = new Date().toISOString().slice(0, 10), nullstillHogst = false } = {}) {
  let n = 0;
  for (const { b, t } of liste) {
    if (t.status === 'utfort') continue;
    t.status = 'utfort'; t.utfortDato = idag; n++;
    if (nullstillHogst && t.type === 'sluttavvirkning') { b.hogstklasse = null; b.alder = 0; b.volumDaa = 0; b.treantall = null; b.hoyde = null; }
  }
  return n;
}
// Tiltak som kan tas med i oppdrag: ikke utført, ikke i et aktivt oppdrag, og ikke hogst i miljøfigurer.
export function tilOppdrag(S, liste) {
  const ok = []; const hopp = { utfort: 0, opptatt: 0, miljo: 0 };
  for (const { b, t } of liste) {
    if (t.status === 'utfort') { hopp.utfort++; continue; }
    if (!ledig(t, S.oppdrag)) { hopp.opptatt++; continue; }
    if (b.miljo && HOGSTOPPDRAG.includes(t.type)) { hopp.miljo++; continue; }
    ok.push({ bestand: b, tiltak: t });
  }
  return { valgte: ok, hopp };
}

const tall = (v, d = 0) => Number(v || 0).toLocaleString('nb-NO', { minimumFractionDigits: d, maximumFractionDigits: d });
const typeNavn = (ty) => TILTAKSTYPER[ty]?.navn || ty;

export function somTekst(ut, liste, s, { eiendom = '' } = {}) {
  return [
    `${ut.navn}${eiendom ? ` – ${eiendom}` : ''}`,
    `${s.antall} tiltak i ${s.antallBestand} bestand, ${tall(s.areal, 1)} daa`,
    ...Object.entries(s.perType).map(([ty, p]) => `${typeNavn(ty)}: ${p.antall} stk, ${tall(p.areal, 1)} daa${p.m3 ? `, ca. ${tall(p.m3)} m³` : ''}${p.kostnad ? `, kostnad ca. ${tall(p.kostnad)} kr` : ''}`),
    s.m3 ? `Hogstvolum ca. ${tall(s.m3)} m³ (${TRESLAG.filter((ts) => s.perTreslag[ts] >= 0.5).map((ts) => `${{ G: 'gran', F: 'furu', L: 'lauv' }[ts]} ${tall(s.perTreslag[ts])}`).join(', ')})` : '',
    `Netto ca. ${tall(s.netto)} kr${s.skogfond ? `, skogfond ca. ${tall(s.skogfond)} kr` : ''}`,
    `År: ${Object.keys(s.perAar).join(', ')}`,
    `Bestand: ${[...new Set(liste.map(({ b }) => b.nr))].join(', ')}`,
  ].filter(Boolean).join('\n');
}

export function somCsv(liste, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear() } = {}) {
  const felt = (v) => { const x = v === null || v === undefined ? '' : typeof v === 'number' ? String(Math.round(v)).replace('.', ',') : String(v); return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const kol = ['År', 'Bestand', 'Tiltak', 'Status', 'Areal daa', 'Volum m³', 'Gran m³', 'Furu m³', 'Lauv m³', 'Netto kr', 'Kostnad kr', 'Skogfond kr', 'Kommentar'];
  const rader = liste.map(({ b, t }) => { const o = okonomi(t, b, { inn, iAar }); return [t.aar, b.nr, typeNavn(t.type), t.status === 'utfort' ? 'utført' : 'planlagt', String(Math.round(o.areal * 10) / 10).replace('.', ','), o.m3, o.perTreslag.G, o.perTreslag.F, o.perTreslag.L, o.netto, o.kostnad, o.skogfond, t.kommentar || '']; });
  const s = oppsummer(liste, { inn, iAar });
  rader.push(['Sum', '', '', '', String(Math.round(s.areal * 10) / 10).replace('.', ','), s.m3, s.perTreslag.G, s.perTreslag.F, s.perTreslag.L, s.netto, s.kostnad, s.skogfond, '']);
  return `\ufeff${[kol, ...rader].map((r) => r.map(felt).join(';')).join('\n')}`;
}

// ---------- delflater ----------
export const HELT_ANDEL = 0.95; // en tegnet flate som dekker mer enn dette av bestandet, gjelder hele bestandet
export const MIN_DAA = 0.1;     // smale biter mot nabobestand tas ikke med …
export const KANT = { andel: 0.05, daa: 1 }; // … heller ikke biter under 5 % av bestandet når de er under 1 daa
const taMed = (f, minDaa) => f.daa >= minDaa && !(f.andel < KANT.andel && f.daa < KANT.daa);
export const AAR_SLINGRING = 2; // et planlagt tiltak av samme type innen ± 2 år regnes som det samme tiltaket
const kandidater = (b, type, aar, ider) => (b.tiltak || []).filter((t) => t.id && t.type === type && t.status !== 'utfort' && Math.abs((t.aar ?? aar) - aar) <= AAR_SLINGRING)
  .sort((x, y) => (ider.has(y.id) - ider.has(x.id)) || Math.abs((x.aar ?? aar) - aar) - Math.abs((y.aar ?? aar) - aar));

// Hva en tegnet flate vil gjøre, før den brukes: { bestand, nye, endres, daa }.
export function forhandsvisFlate(ut, fordeling, { type, aar, minDaa = MIN_DAA }) {
  const ider = new Set(ut.ider); const r = { bestand: 0, nye: 0, endres: 0, daa: 0 };
  for (const f of fordeling) { if (!taMed(f, minDaa)) continue; r.bestand++; r.daa += f.daa; if (kandidater(f.b, type, aar, ider).length) r.endres++; else r.nye++; }
  return r;
}

// Setter flaten på ett tiltak. Dekker den (nesten) hele bestandet, gjelder tiltaket hele bestandet igjen.
export function settFlate(t, { geometri, daa, andel }, { heltAndel = 0.98, idag = new Date().toISOString().slice(0, 10) } = {}) {
  if (!geometri || andel >= heltAndel) { delete t.dekning; delete t.arealDaa; if (geometri) t.helt = true; else delete t.helt; }
  else { t.dekning = geometri; t.arealDaa = Math.round(daa * 100) / 100; t.helt = false; }
  t.endret = idag;
  return t;
}

// Tegnet flate fordelt på bestandene ([{ b, daa, andel, geometri }] fra fordelPaaBestand i sporlogg.js). I hvert bestand
// får et planlagt tiltak av samme type innen ± 2 år flaten og det valgte året – helst ett som alt ligger i bøtta, ellers
// det med nærmeste år. Finnes ingen, lages et nytt tiltak. Alle legges i bøtta. Gir { antall, nye, endret, daa, tekst }.
export function leggFlateIBotte(ut, fordeling, { type, aar, nyId, minDaa = MIN_DAA, heltAndel = HELT_ANDEL, idag = new Date().toISOString().slice(0, 10) }) {
  const ider = new Set(ut.ider); let nye = 0; let endret = 0; let daa = 0; const nr = [];
  for (const f of fordeling) {
    if (!taMed(f, minDaa)) continue;
    const b = f.b; b.tiltak = b.tiltak || [];
    let t = kandidater(b, type, aar, ider)[0];
    if (t) endret++;
    else { t = { id: nyId('t'), type, aar, prioritet: 2, status: 'planlagt', kilde: 'manuell', kommentar: '' }; b.tiltak.push(t); nye++; }
    t.aar = aar; settFlate(t, f, { heltAndel, idag });
    ider.add(t.id); daa += t.arealDaa ?? b.areal ?? f.daa; nr.push(b.nr);
  }
  ut.ider = [...ider]; ut.endret = idag;
  const antall = nye + endret; const k = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const tekst = antall ? `${TILTAKSTYPER[type]?.navn || type} på ${k(daa)} daa i ${antall} bestand (${nr.slice(0, 8).join(', ')}${nr.length > 8 ? ' …' : ''})${nye ? ` – ${nye} nye tiltak` : ''}${endret ? `${nye ? ',' : ' –'} ${endret} fikk ny flate` : ''}. Lagt i «${ut.navn}».`
    : 'Flaten dekker ingen bestand.';
  return { antall, nye, endret, daa, tekst };
}
