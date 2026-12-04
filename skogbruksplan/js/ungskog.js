// Ungskog (hogstklasse I–II): treantall før og etter regulering, høyde bar og høyde lauv – registrert eller beregnet –
// og effektberegning for ungskogpleie og planting: gjennomføre nå, utsette 5 år eller ikke gjennomføre.
// Ingen DOM – kan testes i Node. Alle beløp er reelle nåverdier (før skatt) med kalkulasjonsrenten fra verdiberegningen.
//
// Faglig grunnlag (forenklet, se kildene): ungskogpleie ved 1–5 m høyde ned til 150–250 trær/daa gir høyere tilvekst på
// framtidstrærne, bedre kvalitet (større sagtømmerandel) og mer stabile trær; utsatt pleie blir dyrere fordi trærne er
// større, og uten pleie overtar lauv og tette bestand produksjonen (lavere volum av bartrær, mer massevirke, senere og
// dyrere tynning, høyere risiko for snø- og stormskader). Tallene er anslag – juster satsene under Innstillinger og Verdi.
import { STANDARD_INNSTILLINGER, startTilstand, volumKurve, rotnettoPerM3, beregnetHogstklasse, hogstklasseFor, laavesteHogstalder, hkGrenser } from './model.js';
import { STANDARD_VERDI, jordverdi } from './verdi.js';
import { maalTetthet, plantetall, hoydeOm } from './tiltaksmotor.js';
import { pefcAlder } from './pefc.js';

export const UNGSKOG_FELT = {
  treantallFor: { navn: 'Treantall før regulering', enhet: 'trær/daa' },
  treantallEtter: { navn: 'Treantall etter regulering', enhet: 'trær/daa' },
  hoydeBar: { navn: 'Høyde bar', enhet: 'm' },
  hoydeLauv: { navn: 'Høyde lauv', enhet: 'm' },
};
export const EFFEKT_KILDER = [
  { navn: 'Skogkurs/Statsforvalteren: Ungskogpleie – tidspunkt, treantall og effekt', url: 'https://www.nibio.no/tema/skog/skogbehandling-og-skogskjotsel/ungskogpleie' },
  { navn: 'NIBIO: Ungskogpleie gir større og mer verdifulle trær', url: 'https://www.nibio.no/tema/skog/skogbehandling-og-skogskjotsel/ungskogpleie' },
];

const hk = (b, inn) => hogstklasseFor(b, inn);
export const erUngskog = (b, inn = STANDARD_INNSTILLINGER) => [1, 2].includes(hk(b, inn));
const utfort = (b, type) => (b.tiltak || []).filter((t) => t.type === type && t.status === 'utfort').sort((x, y) => String(y.utfortDato || y.aar).localeCompare(String(x.utfortDato || x.aar)))[0] || null;
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

// Treantallet i bestandsdataene kommer fra SR16 (laserdata) – generatoren merker kilden. SR16 teller trær over 5 cm i
// brysthøyde (produktarket for SR16), så i hogstklasse II mangler de fleste stammene.
export const fraSr16 = (b) => b.treantall != null && /SR16/.test(String(b.ekstra?.KILDE || b.ekstra?.kilde || ''));

// Modell for alle levende stammer per daa i ungskog før regulering (bar + lauv, også de tynne):
//   bar:  plantet antall (registrert eller tilrådd plantetall) × 85 % overlevelse; furu på lav bonitet og lauvbestand
//         forynges naturlig
//   lauv: naturlig oppslag av bjørk, osp, rogn og selje – mer på høy bonitet (120–700 per daa), bygges opp de første
//         ca. 6 årene
//   selvtynning: over ca. 6 m høyde (høydekurven for bonitet og alder) dør undertrykte stammer (−8 % per meter, ned til
//         halvparten)
// Nivåene er anslag fra skogkulturveiledningene (150–250 trær/daa etter pleie, ofte to–fire ganger så mange før) – mål i felt.
export function treantallModell(b, { plantet = undefined } = {}) {
  const s = startTilstand(b); const ts = b.treslag || 'G'; const bo = s.h40 || 11; const alder = Math.max(0, s.alder || 0);
  const p = plantet === undefined ? utfort(b, 'planting') : plantet;
  const lauvBase = bo >= 23 ? 700 : bo >= 20 ? 550 : bo >= 17 ? 400 : bo >= 14 ? 280 : bo >= 11 ? 180 : 120;
  let bar; let barTekst;
  if (ts === 'L') { bar = 0; barTekst = ''; } else if (!p && alder < 2) { bar = 0; barTekst = 'ikke plantet ennå'; } else if (p?.plantetall) { bar = p.plantetall * 0.85; barTekst = `plantet ${p.plantetall}/daa × 85 %`; } else if (ts === 'F' && bo <= 14 && !p) { bar = 250; barTekst = 'naturlig furuforyngelse ca. 250/daa'; } else { const pt = plantetall(ts, bo).anbefalt; bar = pt * 0.85; barTekst = `tilrådd plantetall ${pt}/daa × 85 %`; }
  const lauvFull = ts === 'L' ? lauvBase * 1.3 + 100 : lauvBase;
  const opp = Math.min(1, Math.max(0.25, alder / 6));
  const H = hoydeOm({ ...b, hoyde: null, ungskog: b.ungskog?.hoydeBar != null ? { hoydeBar: b.ungskog.hoydeBar } : undefined }, 0);
  const tynn = H > 6 ? Math.max(0.5, 1 - (H - 6) * 0.08) : 1;
  const lauv = lauvFull * opp;
  const verdi = Math.round((bar + lauv) * tynn);
  const deler = [barTekst, `ca. ${Math.round(lauv)} lauvtrær/daa (bonitet ${bo}${opp < 1 ? `, ${alder} år` : ''})`].filter(Boolean);
  return { verdi, bar: Math.round(bar * tynn), lauv: Math.round(lauv * tynn), forklaring: `Modell: ${deler.join(' + ')}${tynn < 1 ? `, minus selvtynning ved ${String(Math.round(H * 10) / 10).replace('.', ',')} m (${Math.round((1 - tynn) * 100)} %)` : ''}` };
}

// Hogstflate uten foryngelse: hogstklasse I, ikke plantet, ikke registrert treantall og under 3 år (eller tom for volum).
export const ikkeForynget = (b, inn = STANDARD_INNSTILLINGER) => hk(b, inn) === 1 && !utfort(b, 'planting') && b.ungskog?.treantallFor == null && b.treantall == null && (b.treslag || 'G') !== 'L' && !(b.ungskog?.hoydeBar > 0);

// Hvor mye av bestandet er ungskogpleiet (utførte ungskogpleier etter siste sluttavvirkning)?
// Gir { daa, andel, rest, dato, helt } eller null. Under 90 % regnes som delvis – resten bør fullføres.
export const PLEIE_HELT = 0.9;
export function pleieDekning(b) {
  const hogd = (b.tiltak || []).filter((t) => t.type === 'sluttavvirkning' && t.status === 'utfort').map((t) => String(t.utfortDato || t.aar)).sort().at(-1) || '';
  const liste = (b.tiltak || []).filter((t) => t.type === 'ungskogpleie' && t.status === 'utfort' && String(t.utfortDato || t.aar) >= hogd);
  if (!liste.length) return null;
  const areal = b.areal || 0;
  const daa = Math.min(areal || Infinity, liste.reduce((sum, t) => sum + (t.arealDaa ?? (t.helt === false ? 0 : areal)), 0));
  const andel = areal ? Math.min(1, daa / areal) : 1;
  const dato = liste.map((t) => String(t.utfortDato || t.aar)).sort().at(-1);
  return { daa: Math.round(daa * 10) / 10, andel, rest: Math.round(Math.max(0, areal - daa) * 10) / 10, dato, helt: andel >= PLEIE_HELT };
}

// Middelhøyde for ungskog: registrerte høyder er riktige. Snitt av bar og lauv (beregnet lauv/bar fyller inn
// når bare den ene er målt). Gir { verdi, kilde: 'registrert' | 'data', forklaring } – uten registrerte høyder:
// høyden i bestandsdataene.
export function middelhoyde(b, { inn = STANDARD_INNSTILLINGER } = {}) {
  const u = b.ungskog || {};
  if (u.hoydeBar == null && u.hoydeLauv == null) return { verdi: b.hoyde ?? null, kilde: b.hoyde != null ? 'data' : null, forklaring: 'Middelhøyde i bestandsdataene' };
  const d = ungskogData(b, { inn });
  const h = [d.hoydeBar.verdi, d.hoydeLauv.verdi].filter((x) => x != null);
  const verdi = h.length ? Math.round((h.reduce((x, y) => x + y, 0) / h.length) * 10) / 10 : null;
  return { verdi, kilde: 'registrert', forklaring: `Snitt av høyde bar (${String(d.hoydeBar.verdi).replace('.', ',')} m) og lauv (${String(d.hoydeLauv.verdi).replace('.', ',')} m${d.hoydeLauv.kilde === 'beregnet' ? ', beregnet' : ''})` };
}

// Verdiene for ungskogfeltene: registrert (b.ungskog) eller beregnet fra dataene, med forklaring.
export function ungskogData(b, { inn = STANDARD_INNSTILLINGER } = {}) {
  const u = b.ungskog || {}; const s = startTilstand(b); const ts = b.treslag || 'G'; const bo = s.h40;
  const dekning = pleieDekning(b);
  const pleid = dekning?.helt ? utfort(b, 'ungskogpleie') : null; const plantet = utfort(b, 'planting');
  const delvis = dekning && !dekning.helt ? dekning : null;
  const reg = u.kilde === 'import' ? 'Fra importert skogbruksplan' : 'Registrert';
  const maal = maalTetthet(ts, bo);
  const v = (felt, verdi, kilde, forklaring) => ({ felt, verdi: verdi == null ? null : Math.round(verdi * (felt.startsWith('hoyde') ? 10 : 1)) / (felt.startsWith('hoyde') ? 10 : 1), kilde, forklaring });
  // Treantall før regulering. SR16 teller bare trær over 5 cm i brysthøyde – i ungskog er det en nedre grense.
  let tf;
  const sr = fraSr16(b);
  if (u.treantallFor != null) tf = v('treantallFor', u.treantallFor, 'registrert', reg);
  else if (b.treantall != null && !pleid && !sr) tf = v('treantallFor', b.treantall, 'data', 'Treantall i bestandsdataene (takst)');
  else {
    const m = treantallModell(b, { plantet });
    const N = sr ? Math.max(m.verdi, b.treantall) : m.verdi;
    tf = v('treantallFor', N, 'beregnet', `${m.forklaring}${sr ? `. SR16 viser ${Math.round(b.treantall)}/daa, men teller bare trær over 5 cm i brysthøyde` : ''}`);
  }
  // Treantall etter regulering
  let te;
  if (u.treantallEtter != null) te = v('treantallEtter', u.treantallEtter, 'registrert', reg);
  else if (pleid) te = v('treantallEtter', b.treantall && b.treantall <= maal * 1.4 ? b.treantall : maal, 'beregnet', `Ungskogpleie utført ${pleid.utfortDato || pleid.aar} – målet er ${maal} trær/daa`);
  else if (ikkeForynget(b, inn)) te = v('treantallEtter', maal, 'beregnet', `Mål etter ungskogpleie for ${ts}${bo} når flaten er forynget – plant først`);
  else te = v('treantallEtter', maal, 'beregnet', `Anbefalt etter regulering for ${ts}${bo} (150–250 trær/daa, høyere på høy bonitet) – ikke regulert ennå`);
  // Høyder
  const hModell = hoydeOm(b, 0);
  let hb;
  if (u.hoydeBar != null) hb = v('hoydeBar', u.hoydeBar, 'registrert', reg);
  else if (ts !== 'L' && b.hoyde != null) hb = v('hoydeBar', b.hoyde, 'data', 'Middelhøyde i bestandsdataene');
  else hb = v('hoydeBar', ts === 'L' ? hModell * 0.8 : hModell, 'beregnet', `Høydekurve for bonitet ${bo} ved ${Math.round(s.alder)} år`);
  let hl;
  if (u.hoydeLauv != null) hl = v('hoydeLauv', u.hoydeLauv, 'registrert', reg);
  else if (ts === 'L' && b.hoyde != null) hl = v('hoydeLauv', b.hoyde, 'data', 'Middelhøyde i bestandsdataene');
  else {
    // Lauv (bjørk/osp/selje) vokser raskere enn gran de første 15–20 årene.
    const f = s.alder < 10 ? 1.5 : s.alder < 20 ? 1.25 : 1.05;
    hl = v('hoydeLauv', ts === 'L' ? hModell : (hb.verdi || hModell) * f, 'beregnet', ts === 'L' ? `Høydekurve for bonitet ${bo}` : `Lauv vokser raskere de første årene: bar × ${String(f).replace('.', ',')}`);
  }
  return { treantallFor: tf, treantallEtter: te, hoydeBar: hb, hoydeLauv: hl, maal, pleid, delvis, alder: s.alder, h40: bo, treslag: ts };
}

// Kostnad per daa for ungskogpleie ved høyde H (m) og treantall N: dyrere når trærne er høye og mange.
export function pleieKostPerDaa(H, N, inn = STANDARD_INNSTILLINGER) {
  const grunn = inn.kostPerDaa?.ungskogpleie ?? 650;
  const fH = H <= 3 ? 1 : H <= 5 ? 1.15 : H <= 7 ? 1.4 : 1.8;
  const fN = 1 + Math.min(0.6, Math.max(0, (N - 400) / 1000) * 0.5);
  return grunn * fH * fN;
}

// Beste hogstalder (Faustmann-omløp, aldri under PEFCs nedre grense) for treslag/bonitet.
function omlop(ts, h40, inn, vInn) { const j = jordverdi(ts, h40, inn, vInn); return { T: Math.max(j.omlop || 70, pefcAlder(h40)?.nedre ?? 40), lev: j.lev }; }

// Effekt av ungskogpleie. Gir tre alternativer med nåverdi per daa og totalt, og andre effekter.
export function effektUngskogpleie(b, { inn = STANDARD_INNSTILLINGER, vInn = STANDARD_VERDI, iAar = new Date().getFullYear(), arealDaa = null } = {}) {
  const d = ungskogData(b, { inn });
  const ts = d.treslag === 'L' ? 'L' : d.treslag; const h40 = d.h40; const A = arealDaa ?? (d.delvis ? d.delvis.rest : b.areal) ?? 0;
  const r = (vInn.rente ?? 3) / 100; const netto = rotnettoPerM3(ts, inn);
  const N = d.treantallFor.verdi;
  const ratio = N && d.maal ? N / d.maal : 1;
  // Lauv over bartrærne: målt gir full effekt, beregnet (typisk i upleiet ungskog) halv effekt.
  const lauvHoyere = d.hoydeLauv.verdi != null && d.hoydeBar.verdi != null && ts !== 'L' && d.hoydeLauv.verdi > d.hoydeBar.verdi * 1.1;
  const lauvOver = lauvHoyere && d.hoydeLauv.kilde !== 'beregnet';
  const Hn = d.hoydeBar.verdi ?? 0; const H5 = hoydeOm(b, 5);
  const behov = !d.pleid && ratio > 1.3;
  // Uten pleie (kalibrert mot Bergseng 2016 i Skogtiltaksfondets rapport om ungskogpleie: rotnettoen blir om lag
  // halvert når lauvet ikke ryddes, både på G17 og G11): 10–40 % lavere barvolum, 8–12 % lavere pris (mindre
  // sagtømmer, mer lauv/massevirke) og hogst 5–8 år senere.
  // Uten behov (treantallet er nær eller under målet, og lauvet skygger ikke over baret) er det ingenting å rydde,
  // og «ikke gjennomfør» gir samme produksjon uten kostnaden.
  const ingenGevinst = !behov && !lauvOver && !d.pleid;
  const tapUten = ingenGevinst ? 0 : Math.min(0.4, 0.1 + Math.max(0, ratio - 1.3) * 0.08 + (lauvOver ? 0.12 : lauvHoyere ? 0.06 : 0));
  const kvalitet = ingenGevinst ? 0 : lauvHoyere || ratio > 2 ? 0.12 : 0.08; const forsinkelse = ingenGevinst ? 0 : lauvOver ? 8 : 5;
  const tapUtsatt = tapUten * 0.4; // utsatt 5 år: deler av effekten tapt, mer når trærne er høye
  const alder = Math.max(0, d.alder);
  // Kostnad etter tilskudd (NMSK, varierer per kommune) og skattefordel ved bruk av skogfond (85 % skattefritt).
  const tilskudd = Math.min(100, Math.max(0, vInn.tilskuddUngskogpleie ?? 0)) / 100;
  const skatt = Math.min(60, Math.max(0, vInn.skogfondSkatt ?? 22)) / 100;
  const netKost = (k) => k * (1 - tilskudd) * (1 - 0.85 * skatt);
  const Kbrutto0 = pleieKostPerDaa(Hn, N, inn); const Kbrutto5 = pleieKostPerDaa(H5, N * 1.05, inn);
  const K0 = netKost(Kbrutto0); const K5 = netKost(Kbrutto5);
  // Nåverdi ved rente r (jordverdien etter hogst kan ikke være negativ – eieren må ikke forynge med tap).
  const beregn = (rente) => {
    const r = rente / 100; const { T, lev: levR } = omlop(ts, h40, inn, { ...vInn, rente }); const lev = Math.max(0, levR);
    const tilHogst = Math.max(1, T - alder);
    const V = volumKurve(T, h40, ts); const Vsen = volumKurve(T + forsinkelse, h40, ts);
    const nv = (inntekt, aar) => inntekt / (1 + r) ** aar;
    return { T, lev, tilHogst, V, Vsen,
      naa: nv(V * netto + lev, tilHogst) - K0,
      utsett: nv(V * (1 - tapUtsatt) * netto + lev, tilHogst) - nv(K5, 5),
      uten: nv(Vsen * (1 - tapUten) * netto * (1 - kvalitet) + lev, tilHogst + forsinkelse) };
  };
  const rente = vInn.rente ?? 3;
  const v = beregn(rente); const { T, lev, tilHogst, V, Vsen } = v;
  // Internrente: renten der ungskogpleie nå og ingen pleie gir samme nåverdi.
  let internrente = null;
  if (!d.pleid) {
    const g = (x) => { const y = beregn(x); return y.naa - y.uten; };
    let lo = 0.5; let hi = 12;
    if (g(lo) > 0 && g(hi) < 0) { for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; } internrente = Math.round(((lo + hi) / 2) * 10) / 10; } else if (g(hi) >= 0) internrente = hi;
  }
  const alt = {
    naa: { navn: 'Gjennomfør nå', kost: K0, kostBrutto: Kbrutto0, hogstAar: iAar + tilHogst, volum: V, pris: netto, nv: v.naa },
    utsett: { navn: 'Utsett 5 år', kost: K5, kostBrutto: Kbrutto5, hogstAar: iAar + tilHogst, volum: V * (1 - tapUtsatt), pris: netto, nv: v.utsett },
    uten: { navn: 'Ikke gjennomfør', kost: 0, kostBrutto: 0, hogstAar: iAar + tilHogst + forsinkelse, volum: Vsen * (1 - tapUten), pris: netto * (1 - kvalitet), nv: v.uten },
  };
  if (d.delvis) { alt.naa.navn = 'Fullfør resten nå'; alt.utsett.navn = 'Utsett resten 5 år'; alt.uten.navn = 'La resten stå'; }
  for (const a of Object.values(alt)) { a.nvTotal = a.nv * A; a.volumTotal = a.volum * A; a.kostTotal = a.kost * A; }
  const gevinst = alt.naa.nv - alt.uten.nv; const tapVedUtsettelse = alt.naa.nv - alt.utsett.nv;
  const andre = [];
  if (d.pleid) andre.push({ type: 'info', tekst: `Ungskogpleie er utført ${d.pleid.utfortDato || d.pleid.aar}. Beregningen viser hva den har betydd.` });
  else if (d.delvis) andre.unshift({ type: 'advarsel', tekst: `Ungskogpleie er bare utført på ${String(d.delvis.daa).replace('.', ',')} av ${String(b.areal).replace('.', ',')} daa (${Math.round(d.delvis.andel * 100)} %, ${d.delvis.dato}). De resterende ${String(d.delvis.rest).replace('.', ',')} daa står fortsatt tett – fullfør mens trærne er lave og pleien er billig.` });
  else if (!behov) andre.push({ type: 'info', tekst: `Treantallet (${N ?? '?'}/daa) er nær målet (${d.maal}/daa) – lite behov for regulering nå.` });
  if (lauvOver) andre.push({ type: 'advarsel', tekst: `Lauvet (${r1(d.hoydeLauv.verdi)} m) er høyere enn bartrærne (${r1(d.hoydeBar.verdi)} m) og skygger dem ned. Uten pleie tapes mye av barproduksjonen.` });
  if (d.pleid) { /* høydefasen er ikke lenger aktuell */ } else if (Hn > 6) andre.push({ type: 'advarsel', tekst: `Bestandet er over 6 m – pleien haster. Kostnaden stiger, og tynne, ustabile trær gir snø- og stormskader.` });
  else if (Hn >= 1 && Hn <= 5) andre.push({ type: 'god', tekst: `Høyden (${r1(Hn)} m) er i riktig fase for ungskogpleie (1–5 m).` });
  else if (Hn < 1) andre.push({ type: 'info', tekst: `Bestandet er lavt (${r1(Hn)} m). Ungskogpleie passer best ved 1–5 m – ca. ${Math.max(1, Math.round(5 * (1 - Hn)))} år fram.` });
  andre.push({ type: 'god', tekst: 'Med pleie: grovere og mer stabile trær, mer sagtømmer, tynning blir lønnsom tidligere.' });
  andre.push({ type: 'info', tekst: 'Behold ca. 10 % lauv og noen trær rundt stubber, bekker og myrkanter – det er viktig for artsmangfold og krav i PEFC.' });
  andre.push({ type: 'advarsel', tekst: 'Uten pleie: tett og lauvdominert skog, mer massevirke, senere og dyrere tynning og høyere risiko for snøbrekk.' });
  return { type: 'ungskogpleie', data: d, delvis: d.delvis, arealDaa: A, rente, alt, gevinst, gevinstTotal: gevinst * A, tapVedUtsettelse, tapVedUtsettelseTotal: tapVedUtsettelse * A, behov, lauvOver, tapUten, internrente, forutsetninger: { T, tilHogst, netto, tapUten, kvalitet, forsinkelse, tapUtsatt, lev, tilskudd, skatt }, andre };
}

// Effekt av planting (foryngelse) på snaumark: plante nå, utsette 5 år, eller naturlig foryngelse.
export function effektPlanting(b, { inn = STANDARD_INNSTILLINGER, vInn = STANDARD_VERDI, iAar = new Date().getFullYear(), arealDaa = null } = {}) {
  const s = startTilstand(b); const ts = b.treslag === 'F' ? 'F' : 'G'; const h40 = s.h40; const A = arealDaa ?? b.areal ?? 0;
  const r = (vInn.rente ?? 3) / 100; const netto = rotnettoPerM3(ts, inn);
  const { T, lev: levR } = omlop(ts, h40, inn, vInn); const lev = Math.max(0, levR);
  const kost = (inn.kostPerDaa?.planting ?? 1900) + (h40 >= 11 ? (inn.kostPerDaa?.markberedning ?? 450) : 0);
  const V = volumKurve(T, h40, ts);
  // Naturlig foryngelse: senere etablering og lavere produksjon (ujevn tetthet, mer lauv) – mest på høy bonitet, der
  // gras og lauv tar over. Ofte trengs suppleringsplanting etter ca. 5 år (forventet kostnad: halvparten av satsen).
  const nat = h40 >= 17 ? { forsinkelse: 10, tap: 0.35, pris: 0.85 } : h40 >= 11 ? { forsinkelse: 8, tap: 0.3, pris: 0.9 } : { forsinkelse: 5, tap: 0.2, pris: 0.95 };
  const suppl = (inn.kostPerDaa?.suppleringsplanting ?? 800) * 0.5;
  const alt = {
    naa: { navn: 'Plant nå', kost, hogstAar: iAar + T, volum: V, nv: (V * netto + lev) / (1 + r) ** T - kost },
    utsett: { navn: 'Utsett 5 år', kost, hogstAar: iAar + T + 5, volum: V, nv: (V * netto + lev) / (1 + r) ** (T + 5) - kost / (1 + r) ** 5 },
    uten: { navn: 'Naturlig foryngelse', kost: suppl, hogstAar: iAar + T + nat.forsinkelse, volum: V * (1 - nat.tap), nv: (V * (1 - nat.tap) * netto * nat.pris + lev) / (1 + r) ** (T + nat.forsinkelse) - suppl / (1 + r) ** 5 },
  };
  for (const a of Object.values(alt)) { a.nvTotal = a.nv * A; a.volumTotal = a.volum * A; a.kostTotal = a.kost * A; }
  const andre = [
    { type: 'advarsel', tekst: 'Foryngelsesplikt: hogstflaten skal være foryngret innen 3 år etter hogst (forskrift om bærekraftig skogbruk § 6). Naturlig foryngelse må være tilfredsstillende.' },
    { type: 'god', tekst: 'Planting med foredlede planter gir raskere etablering, jevnere bestand og høyere tilvekst – og raskere karbonbinding.' },
    { type: 'info', tekst: 'Utsatt planting gir mer gras og lauv som konkurrerer, og større fare for snutebillegnag uten markberedning.' },
  ];
  return { type: 'planting', arealDaa: A, rente: vInn.rente ?? 3, alt, gevinst: alt.naa.nv - alt.uten.nv, gevinstTotal: (alt.naa.nv - alt.uten.nv) * A, tapVedUtsettelse: alt.naa.nv - alt.utsett.nv, tapVedUtsettelseTotal: (alt.naa.nv - alt.utsett.nv) * A, forutsetninger: { T, netto, lev, ...nat }, andre };
}

// Hvilken effektberegning passer for bestandet (eller et bestemt tiltak)? Ungskogpleie prioriteres.
export function effektFor(b, { inn = STANDARD_INNSTILLINGER, vInn = STANDARD_VERDI, iAar = new Date().getFullYear(), tiltak = null } = {}) {
  // En hogstflate som ikke er forynget, skal plantes før det er aktuelt med ungskogpleie – også når en senere
  // ungskogpleie allerede ligger i planen.
  const venter = (ty) => (b.tiltak || []).some((t) => t.status !== 'utfort' && t.type === ty);
  const type = tiltak?.type || (ikkeForynget(b, inn) && (b.treslag || 'G') !== 'L' ? 'planting'
    : venter('ungskogpleie') ? 'ungskogpleie'
    : venter('planting') ? 'planting'
      : erUngskog(b, inn) && hk(b, inn) === 2 ? 'ungskogpleie'
        : erUngskog(b, inn) && hk(b, inn) === 1 && !utfort(b, 'planting') && (b.treslag || 'G') !== 'L' ? 'planting' : null);
  const arealDaa = tiltak?.arealDaa ?? null;
  if (type === 'ungskogpleie') return effektUngskogpleie(b, { inn, vInn, iAar, arealDaa });
  if (type === 'planting') return effektPlanting(b, { inn, vInn, iAar, arealDaa });
  return null;
}

// Lagrer et ungskogfelt (null/'' fjerner registreringen, så beregnet verdi brukes igjen).
export function settUngskog(b, felt, verdi, { idag = new Date().toISOString().slice(0, 10) } = {}) {
  if (!UNGSKOG_FELT[felt]) return false;
  const n = verdi === '' || verdi == null ? null : Number(String(verdi).replace(',', '.'));
  if (n != null && (!Number.isFinite(n) || n < 0 || (felt.startsWith('treantall') && n > 20000) || (felt.startsWith('hoyde') && n > 40))) return false;
  b.ungskog = { ...(b.ungskog || {}) }; delete b.ungskog.kilde;
  // En ny total gjelder i stedet for treantallet per treslag (js/treslag.js).
  if (felt === 'treantallFor') delete b.ungskog.treslagFor; if (felt === 'treantallEtter') delete b.ungskog.treslagEtter;
  if (n == null) delete b.ungskog[felt]; else b.ungskog[felt] = felt.startsWith('treantall') ? Math.round(n) : Math.round(n * 10) / 10;
  b.ungskog.dato = idag;
  // Registrerte høyder er riktige: middelhøyden i bestandsdataene følger snittet av bar og lauv.
  if (felt.startsWith('hoyde') && ((b.treslag || 'G') === 'L' ? b.ungskog.hoydeLauv != null : b.ungskog.hoydeBar != null)) b.hoyde = middelhoyde(b).verdi;
  if (!Object.keys(b.ungskog).some((k) => UNGSKOG_FELT[k])) delete b.ungskog;
  return true;
}
