// Hogstformkalkulator: nåverdi etter skatt for ett bestand ved flatehogst med planting, sammenlignet med lukket hogst
// (skjermstillingshogst, gruppehogst og bledningshogst). Inspirert av kalkulatoren NORSKOG, Norges Skogeierforbund og
// Skogkurs presenterte på SKOGFORUM 2026 (lanseres på Skogkurs sine sider på nyåret). Den bruker Blingsmos
// tilvekstfunksjon for gran og Hoens venteverditabell; de er ikke publisert, så her brukes SkogIQs egen vekstmodell
// (samme som i resten av planen) og standardiserte, justerbare forutsetninger for dødelighet, svinn, hogstintervaller,
// foryngelse og påslag ved lukket hogst.
//
// Modellen simulerer bestandet år for år i HORISONT år (tilnærmet uendelig ved vanlige renter), med kohorter:
//   • Jevnaldrende kohorter vokser langs vekstkurven (volumKurve) skalert til dagens volum.
//   • Etter et selektivt inngrep (skjerm, bledning) vokser gjenstående trær etter volumet de står med (tilvekst som
//     ved samme volum på vekstkurven, høyst tilveksten før inngrepet nedskalert), ganget med en vekstfaktor.
// Alle beløp er reelle (uten inflasjon), per dekar. Inntekter beskattes med marginalskatten; skogkultur dekket av
// skogfond får skattefordelen 85 % skattefritt (samme regel som ellers i SkogIQ). Ingen DOM – kan testes i Node.
import { startTilstand, volumKurve, STANDARD_INNSTILLINGER } from './model.js';
import { pefcAlder } from './pefc.js';

export const HORISONT = 300;
export const EIERTYPER = {
  kapital: { navn: 'Kapitalskogeier', skatt: 22, tekst: 'Skogsinntekten skattlegges som alminnelig inntekt (22 %).' },
  naering: { navn: 'Næringsdrivende skogeier', skatt: 40, tekst: 'Skogsinntekten er personinntekt: alminnelig inntekt, trygdeavgift og trinnskatt. Vanligvis 35–47 % – sett din egen marginalskatt.' },
};
export const HOGSTFORMER = {
  flate: { navn: 'Flatehogst og planting', kort: 'Flatehogst', farge: '#8a6d3b', tekst: 'Alt hogges på beste tidspunkt, flaten plantes, og nytt omløp med samme omløpstid.' },
  skjerm: { navn: 'Skjermstillingshogst', kort: 'Skjerm', farge: '#2a78d6', tekst: 'Første hogst tar det meste. Skjermtrærne gir frø og ly, og hogges når den nye skogen er etablert.' },
  gruppe: { navn: 'Gruppehogst (småflatehogst)', kort: 'Gruppe', farge: '#0ca30c', tekst: 'En del av bestandet hogges som små flater ved hvert inngrep, og forynges naturlig. Etter hvert blir bestandet en mosaikk.' },
  bledning: { navn: 'Bledningshogst (selektiv hogst)', kort: 'Bledning', farge: '#d0730f', tekst: 'De største trærne tas ut med jevne mellomrom. Skogen er alltid dekket, og foryngelsen kommer av seg selv.' },
};
export const STANDARD_HOGSTFORM = {
  rente: 3,               // % reell kalkulasjonsrente
  eiertype: 'kapital',
  skatt: 22,              // % marginalskatt på skogsinntekt
  skogfond: true,         // skogkultur dekkes av skogfond (85 % skattefritt)
  tilskuddPlanting: 0,    // % tilskudd til planting og supplering (NMSK, varierer per kommune)
  prisPaaslag: 0,         // % på tømmerprisen ved lukket hogst (grovere dimensjoner kan gi bedre pris)
  kostPaaslag: 40,        // kr/m³ ekstra driftskostnad ved lukket hogst
  svinn: 6,               // % topp- og avfallssvinn av hogd volum
  dodelighet: 0.3,        // % av volumet per år som dør (vindfall, råte) i glissen skog etter selektive inngrep
  forsteAar: null,        // år til første inngrep for lukket hogst (null = samme år som flatehogst)
  skjerm: { uttak: 65, aar: 12, forsinkelse: 3, supplering: 25, vekstUnder: 60 },
  gruppe: { grupper: 4, intervall: 15, forsinkelse: 5, supplering: 25, kanttap: 10 },
  bledning: { uttak: 30, intervall: 15, vekstfaktor: 85, minVolum: 12 },
};

const klon = (o) => JSON.parse(JSON.stringify(o));
export function sikreForutsetninger(p = {}) {
  const s = klon(STANDARD_HOGSTFORM);
  const ut = { ...s, ...p, skjerm: { ...s.skjerm, ...(p.skjerm || {}) }, gruppe: { ...s.gruppe, ...(p.gruppe || {}) }, bledning: { ...s.bledning, ...(p.bledning || {}) } };
  ut.gruppe.grupper = Math.max(2, Math.min(10, Math.round(ut.gruppe.grupper)));
  ut.gruppe.intervall = Math.max(3, Math.round(ut.gruppe.intervall)); ut.bledning.intervall = Math.max(3, Math.round(ut.bledning.intervall));
  ut.skjerm.aar = Math.max(2, Math.round(ut.skjerm.aar));
  return ut;
}

// ---------- vekst ----------
// Alder på vekstkurven som gir volumet v (med skala), ved halvering.
function alderFor(v, h40, ts, skala) {
  if (v <= 0) return 0; let lo = 0; let hi = 300;
  if (volumKurve(hi, h40, ts) * skala <= v) return hi;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (volumKurve(m, h40, ts) * skala < v) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const kurveTilvekst = (a, h40, ts, skala) => (volumKurve(a + 1, h40, ts) - volumKurve(a, h40, ts)) * skala;
// Ett år for én kohort: { andel, alder, V, skala, modus: 'alder' | 'volum', faktor, iRef, Vref }
function vokse(k, h40, ts, p) {
  if (k.modus === 'alder') { k.V += kurveTilvekst(k.alder, h40, ts, k.skala) * (k.faktor ?? 1); }
  else {
    const i = kurveTilvekst(alderFor(k.V, h40, ts, k.skala), h40, ts, k.skala);
    const tak = k.iRef * (k.V / k.Vref) ** 0.6;
    k.V += Math.max(0, Math.min(i, tak)) * (k.faktor ?? 1) - k.V * (p.dodelighet / 100);
  }
  k.V = Math.max(0, k.V); k.alder += 1;
}

// ---------- økonomi ----------
function okonomi(b, inn, p) {
  const ts = b.treslag === 'F' || b.treslag === 'L' ? b.treslag : 'G';
  const t = Math.min(0.7, Math.max(0, p.skatt / 100));
  const pris = inn.pris?.[ts] ?? STANDARD_INNSTILLINGER.pris[ts]; const drift = inn.drift?.[ts] ?? STANDARD_INNSTILLINGER.drift[ts];
  const kost = inn.kostPerDaa || STANDARD_INNSTILLINGER.kostPerDaa;
  const kultur = (k) => k * (1 - Math.min(100, Math.max(0, p.tilskuddPlanting)) / 100) * (p.skogfond ? 1 - 0.85 * t : 1);
  return {
    ts, t,
    // Netto etter skatt for hogd volum m³/daa (salgbart volum etter svinn)
    salg: (m3, lukket) => m3 * (1 - p.svinn / 100) * ((pris * (lukket ? 1 + p.prisPaaslag / 100 : 1)) - drift - (lukket ? p.kostPaaslag : 0)) * (1 - t),
    planting: kultur(kost.planting || 0), markberedning: kultur(kost.markberedning || 0), pleie: kultur(kost.ungskogpleie || 0),
  };
}

// Beste omløpstid (≥ PEFCs nedre aldersgrense) og jordverdi etter skatt for flatehogst med planting.
export function omlopEtterSkatt(h40, ts, o, rente) {
  const r = rente / 100; const nedre = pefcAlder(h40)?.nedre ?? 40;
  let best = { lev: -Infinity, T: null };
  for (let T = Math.max(nedre, 30); T <= 160; T++) {
    const R = o.salg(volumKurve(T, h40, ts), false);
    const C = (o.planting + o.markberedning) * (1 + r) ** T + o.pleie * (1 + r) ** (T - 12);
    const lev = (R - C) / ((1 + r) ** T - 1);
    if (lev > best.lev) best = { lev, T };
  }
  return best;
}

// ---------- simulering ----------
// Gir { npv, flyt: [{ aar, m3, kr, tekst }], volum: [stående m³/daa per år de første 100 årene] }.
function simuler(form, b, inn, p, { forste, T }) {
  const s = startTilstand(b); const h40 = s.h40; const o = okonomi(b, inn, p); const ts = o.ts; const r = p.rente / 100;
  const skala0 = volumKurve(s.alder, h40, ts) > 0.5 && s.volumDaa > 0 ? s.volumDaa / volumKurve(s.alder, h40, ts) : 1;
  let koh = [{ andel: 1, alder: s.alder, V: s.volumDaa, skala: skala0, modus: 'alder' }];
  const flyt = []; const volum = []; let npv = 0;
  const post = (aar, kr, m3, tekst) => { if (!kr && !m3) return; flyt.push({ aar, kr, m3, tekst }); npv += kr / (1 + r) ** aar; };
  const ny = (andel, faktor = 1) => ({ andel, alder: 0, V: 0, skala: 1, modus: 'alder', faktor });
  const planlagt = []; // { aar, gjor() }
  const plan = (aar, gjor) => planlagt.push({ aar, gjor });
  const kultur = (aar, andel, supplering = 1, tekst = 'Planting') => {
    post(aar, -(o.planting * supplering + (supplering >= 1 ? o.markberedning : 0)) * andel, 0, tekst);
    post(aar + 12, -o.pleie * andel, 0, 'Ungskogpleie');
  };

  if (form === 'flate') {
    const flatehogst = (aar) => {
      const m3 = koh.reduce((x, k) => x + k.V * k.andel, 0);
      post(aar, o.salg(m3, false), m3, aar === forste ? 'Flatehogst' : 'Flatehogst (nytt omløp)');
      koh = [ny(1)]; kultur(aar, 1);
      plan(aar + T, () => flatehogst(aar + T));
    };
    plan(forste, () => flatehogst(forste));
  }
  if (form === 'skjerm') {
    const q = p.skjerm;
    const skjermhogst = (aar) => {
      const k = koh.reduce((a, x) => (x.V > a.V ? x : a), koh[0]); const m3 = k.V * (q.uttak / 100);
      post(aar, o.salg(m3, true), m3, `Skjermstillingshogst – ${q.uttak} % tas ut`);
      const iRef = kurveTilvekst(k.modus === 'alder' ? k.alder : alderFor(k.V, h40, ts, k.skala), h40, ts, k.skala);
      Object.assign(k, { V: k.V - m3, modus: 'volum', iRef: iRef * (1 - q.uttak / 100), Vref: k.V - m3, faktor: 1 });
      koh = [k];
      plan(aar + q.forsinkelse, () => { koh.push(ny(1, q.vekstUnder / 100)); if (q.supplering > 0) kultur(aar + q.forsinkelse, 1, q.supplering / 100, 'Supplering av naturlig foryngelse'); else post(aar + q.forsinkelse + 12, -o.pleie, 0, 'Ungskogpleie'); });
      plan(aar + q.aar, () => {
        const skjerm = koh.find((x) => x.modus === 'volum'); const ung = koh.find((x) => x !== skjerm);
        if (skjerm) post(aar + q.aar, o.salg(skjerm.V, true), skjerm.V, 'Skjermtrærne hogges');
        koh = ung ? [Object.assign(ung, { faktor: 1 })] : [ny(1)];
        const neste = aar + q.forsinkelse + T; plan(neste, () => skjermhogst(neste));
      });
    };
    plan(forste, () => skjermhogst(forste));
  }
  if (form === 'gruppe') {
    const q = p.gruppe; const n = q.grupper;
    // Kohortene får et gruppenummer; ved hvert inngrep hogges den eldste gruppen (først deler av det opprinnelige bestandet).
    let gamle = 1; // andel av opprinnelig bestand som står igjen
    const inngrep = (aar, nr) => {
      let m3 = 0;
      if (gamle > 1e-9) {
        const k = koh.find((x) => x.opprinnelig); const andel = 1 / n; m3 = k.V * andel;
        gamle -= andel; k.andel = gamle; if (gamle <= 1e-9) koh = koh.filter((x) => x !== k);
      } else {
        const eldst = koh.reduce((a, x) => (x.alder > a.alder ? x : a), koh[0]); m3 = eldst.V * eldst.andel; koh = koh.filter((x) => x !== eldst);
      }
      post(aar, o.salg(m3, true), m3, `Gruppehogst – ${Math.round(100 / n)} % av arealet`);
      plan(aar + q.forsinkelse, () => { koh.push({ ...ny(1 / n, 1 - q.kanttap / 100) }); if (q.supplering > 0) kultur(aar + q.forsinkelse, 1 / n, q.supplering / 100, 'Supplering i gruppene'); else post(aar + q.forsinkelse + 12, -o.pleie / n, 0, 'Ungskogpleie'); });
      plan(aar + q.intervall, () => inngrep(aar + q.intervall, nr + 1));
    };
    koh[0].opprinnelig = true;
    plan(forste, () => inngrep(forste, 0));
  }
  if (form === 'bledning') {
    const q = p.bledning;
    const inngrep = (aar) => {
      const k = koh[0];
      if (k.V >= q.minVolum) {
        const m3 = k.V * (q.uttak / 100);
        const iRef = kurveTilvekst(k.modus === 'alder' ? k.alder : alderFor(k.V, h40, ts, k.skala), h40, ts, k.skala);
        post(aar, o.salg(m3, true), m3, `Bledningshogst – ${q.uttak} % av volumet`);
        Object.assign(k, { V: k.V - m3, modus: 'volum', faktor: q.vekstfaktor / 100, iRef: k.modus === 'volum' ? Math.max(k.iRef, iRef) : iRef, Vref: k.modus === 'volum' ? k.Vref : k.V - m3 });
      }
      plan(aar + q.intervall, () => inngrep(aar + q.intervall));
    };
    plan(forste, () => inngrep(forste));
  }

  for (let aar = 0; aar <= HORISONT; aar++) {
    for (let i = 0; i < planlagt.length; i++) if (planlagt[i].aar === aar) { const { gjor } = planlagt[i]; planlagt.splice(i, 1); i--; gjor(); }
    if (aar <= 100) volum.push(koh.reduce((x, k) => x + k.V * k.andel, 0));
    for (const k of koh) vokse(k, h40, ts, p);
  }
  return { npv, flyt: flyt.filter((f) => f.aar <= HORISONT).sort((a, c) => a.aar - c.aar), volum };
}

// Sammenligner hogstformene for bestandet b. inn = planens innstillinger (priser, driftskostnader, kulturkostnader).
export function sammenlign(b, inn = STANDARD_INNSTILLINGER, forutsetninger = {}) {
  const p = sikreForutsetninger(forutsetninger);
  const s = startTilstand(b); const o = okonomi(b, inn, p); const h40 = s.h40;
  const { T, lev } = omlopEtterSkatt(h40, o.ts, o, p.rente);
  const nedre = pefcAlder(h40)?.nedre ?? 40;
  // Beste år for flatehogst: hogst nå eller senere (aldri under PEFCs nedre aldersgrense), med jordverdien etterpå.
  const r = p.rente / 100; const skala = volumKurve(s.alder, h40, o.ts) > 0.5 && s.volumDaa > 0 ? s.volumDaa / volumKurve(s.alder, h40, o.ts) : 1;
  let flateAar = 0; let best = -Infinity;
  for (let t = Math.max(0, Math.ceil(nedre - s.alder)); t <= Math.max(0, Math.ceil(nedre - s.alder)) + 80; t++) {
    const v = (o.salg(volumKurve(s.alder + t, h40, o.ts) * skala, false) + lev) / (1 + r) ** t;
    if (v > best) { best = v; flateAar = t; }
  }
  const forste = p.forsteAar == null || p.forsteAar === '' ? flateAar : Math.max(0, Math.round(Number(p.forsteAar)));
  const areal = b.areal || 0;
  const resultat = {};
  for (const form of Object.keys(HOGSTFORMER)) {
    const sim = simuler(form, b, inn, p, { forste: form === 'flate' ? flateAar : forste, T });
    resultat[form] = { ...sim, npvTotal: sim.npv * areal };
  }
  const ref = resultat.flate.npv;
  for (const f of Object.keys(resultat)) { resultat[f].diff = resultat[f].npv - ref; resultat[f].diffPst = ref ? ((resultat[f].npv - ref) / Math.abs(ref)) * 100 : null; }
  const rangert = Object.keys(resultat).sort((a, c) => resultat[c].npv - resultat[a].npv);
  const varsler = [];
  if (o.ts === 'L') varsler.push('Modellen er laget for barskog. For lauvskog er tallene grove anslag.');
  if (s.alder < 30) varsler.push('Bestandet er ungt. Lukket hogst krever et bestand med trær som kan stå og gi frø og ly, og første inngrep er derfor langt fram i tid.');
  if (p.gruppe.grupper * p.gruppe.intervall < nedre) varsler.push(`Med ${p.gruppe.grupper} grupper og ${p.gruppe.intervall} år mellom inngrepene blir hver gruppe hogd ved ${p.gruppe.grupper * p.gruppe.intervall} år, under PEFCs nedre aldersgrense (${nedre} år).`);
  if (o.ts === 'F' && p.bledning) varsler.push('Furu er lyskrevende og forynger seg dårlig under skjerm av store trær. Bledningshogst passer best i granskog.');
  return { p, alder: Math.round(s.alder), volumDaa: s.volumDaa, h40, treslag: o.ts, omlop: T, flateAar, forste, nedre, areal, resultat, rangert, beste: rangert[0], varsler };
}

// Følsomhet: nåverdi per hogstform når én forutsetning endres.
export function folsomhet(b, inn = STANDARD_INNSTILLINGER, forutsetninger = {}) {
  const p = sikreForutsetninger(forutsetninger);
  const kjør = (endring, innEndring = (x) => x) => { const r = sammenlign(b, innEndring(inn), { ...p, ...endring }); return Object.fromEntries(Object.entries(r.resultat).map(([k, v]) => [k, v.npv])); };
  const pris = (f) => (x) => ({ ...x, pris: Object.fromEntries(Object.entries(x.pris || STANDARD_INNSTILLINGER.pris).map(([k, v]) => [k, v * f])) });
  return [
    { navn: 'Rente 2 %', verdier: kjør({ rente: 2 }) }, { navn: `Rente ${p.rente} % (valgt)`, verdier: kjør({}) }, { navn: 'Rente 4 %', verdier: kjør({ rente: 4 }) },
    { navn: 'Tømmerpris −20 %', verdier: kjør({}, pris(0.8)) }, { navn: 'Tømmerpris +20 %', verdier: kjør({}, pris(1.2)) },
    { navn: 'Ingen kostnadspåslag ved lukket hogst', verdier: kjør({ kostPaaslag: 0 }) }, { navn: 'Dobbelt kostnadspåslag', verdier: kjør({ kostPaaslag: p.kostPaaslag * 2 }) },
    { navn: 'Prispåslag +10 % ved lukket hogst', verdier: kjør({ prisPaaslag: p.prisPaaslag + 10 }) },
    { navn: `Næringsdrivende (${EIERTYPER.naering.skatt} % skatt)`, verdier: kjør({ eiertype: 'naering', skatt: EIERTYPER.naering.skatt }) },
  ];
}
