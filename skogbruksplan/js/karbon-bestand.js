// Karbon per bestand: hvor mye CO₂ bestandet har lagret, hvor mye det binder per år, og hvordan lageret endrer seg
// med tiltakene i planen og med ulike hogstformer. Ingen DOM – kan testes i Node.
//
// Lageret er levende biomasse over og under bakken, regnet fra stående volum med de samme faktorene som
// karbonmodulen (karbon.js: IPCC-densitet × 0,5 C × 44/12, med greiner, bar og røtter). Binding er tilveksten
// omregnet på samme måte. Hogst flytter karbonet ut av skogen: det vises som uttak, ikke som utslipp, fordi en del
// lagres videre i trelast og andre produkter. Dødt trevirke, jord og treprodukter er holdt utenfor, som i karbonmodulen.
// Vekstmodellen er den samme som i tiltaksplanen (framskriv) og hogstformkalkulatoren (sammenlign).
import { STANDARD_INNSTILLINGER, startTilstand, framskriv, HOGSTTYPER } from './model.js';
import { co2PerM3 } from './karbon.js';
import { sammenlign, HOGSTFORMER } from './hogstform.js';

export const HORISONT_PLAN = 30;      // år for planlagte tiltak (samme som karbonprosjektets periode)
export const HORISONT_HOGSTFORM = 100; // år for sammenligning av hogstformer (minst ett omløp)

const innFor = (S) => ({ ...STANDARD_INNSTILLINGER, ...(S?.innstillinger || {}) });

// Én bane (med eller uten tiltakene i planen): lager ved inngangen av hvert år, binding og uttak per år (t CO₂).
function bane(b, inn, horisont, iAar, folgPlan) {
  const f = co2PerM3(b.treslag || 'G'); const areal = b.areal || 0;
  const { aarRader, perBestand } = framskriv([b], horisont, inn, { folgPlan, startAar: iAar });
  const rader = perBestand.get(b.id);
  return {
    aar: aarRader.map((r) => r.aar),
    lager: rader.map((r) => r.volumFor * areal * f),
    binding: aarRader.map((r) => r.tilvekst * f),
    uttak: aarRader.map((r) => r.avvirkning * f),
    uttakM3: aarRader.map((r) => r.avvirkning),
    slutt: rader[rader.length - 1].volumFor * areal * f,
  };
}
const sum = (a, n = a.length) => a.slice(0, n).reduce((s, v) => s + v, 0);

// Lager, binding og endring for bestandet med tiltakene i planen, sammenlignet med å la skogen stå uten tiltak.
export function karbonBestand(S, b, { iAar = new Date().getFullYear(), horisont = HORISONT_PLAN } = {}) {
  if (!b || !(b.areal > 0)) return null;
  const inn = innFor(S); const f = co2PerM3(b.treslag || 'G'); const areal = b.areal;
  const s = startTilstand(b);
  const plan = bane(b, inn, horisont, iAar, true);
  const uten = bane(b, inn, horisont, iAar, false);
  const n10 = Math.min(10, horisont);
  // Hogsttiltak i perioden og hvor mye CO₂ hvert av dem tar ut av skogen.
  const tiltak = (b.tiltak || [])
    .filter((t) => t.status !== 'utfort' && HOGSTTYPER.includes(t.type) && t.aar >= iAar && t.aar <= iAar + horisont)
    .sort((x, y) => x.aar - y.aar)
    .map((t) => { const i = t.aar - iAar; return { id: t.id, type: t.type, aar: t.aar, uttakT: plan.uttak[i] || 0, uttakM3: plan.uttakM3[i] || 0, lagerFor: plan.lager[i] || 0 }; });
  const lagerNaa = s.volumDaa * areal * f;
  const bindingNaa = uten.binding[0] || 0;
  return {
    faktor: f, areal, horisont, iAar, aar: plan.aar,
    lagerNaa, lagerDaa: lagerNaa / areal,
    bindingNaa, bindingDaa: bindingNaa / areal,
    plan, uten, tiltak,
    // Snitt per år de første 10 årene: binding (tilvekst) minus uttak (hogst) = netto endring i skogen.
    bindingSnitt10: sum(plan.binding, n10) / n10, uttakSnitt10: sum(plan.uttak, n10) / n10,
    netto10: (sum(plan.binding, n10) - sum(plan.uttak, n10)) / n10,
    lager10: { plan: plan.lager[n10], uten: uten.lager[n10] },
    slutt: { plan: plan.slutt, uten: uten.slutt },
    endring: { plan: plan.slutt - lagerNaa, uten: uten.slutt - lagerNaa },
    // Hvor mye mindre karbon som står i skogen ved periodens slutt fordi tiltakene gjennomføres.
    tiltakEffekt: plan.slutt - uten.slutt,
    sumBinding: sum(plan.binding), sumUttak: sum(plan.uttak), sumUttakM3: sum(plan.uttakM3),
  };
}

// Hogstformene over lang tid: gjennomsnittlig lager er det riktige målet når hogstformer sammenlignes, fordi
// karbonet går ut og inn av skogen i hvert omløp. «Fri utvikling» er skogen uten hogst, med samme vekstmodell.
export function karbonHogstformer(S, b, { iAar = new Date().getFullYear(), horisont = HORISONT_HOGSTFORM } = {}) {
  if (!b || !(b.areal > 0) || b.treslag === 'L') return null; // hogstformmodellen er laget for barskog
  const inn = innFor(S); const f = co2PerM3(b.treslag || 'G'); const areal = b.areal;
  let r; try { r = sammenlign(b, inn, S?.hogstform || {}); } catch { return null; }
  const lagerNaa = startTilstand(b).volumDaa * areal * f;
  const former = {};
  const snitt = (a) => (a.length ? sum(a) / a.length : 0);
  for (const form of Object.keys(HOGSTFORMER)) {
    const sim = r.resultat[form]; if (!sim) continue;
    // Første punkt er dagens lager (før første inngrep), så alle kurvene starter likt og fallet ved inngrepet synes.
    const lager = [lagerNaa, ...sim.volum.slice(1, horisont + 1).map((v) => v * areal * f)];
    const hogdM3 = sim.flyt.filter((x) => x.aar <= horisont).reduce((s2, x) => s2 + (x.m3 || 0), 0) * areal;
    former[form] = { navn: HOGSTFORMER[form].navn, kort: HOGSTFORMER[form].kort, farge: HOGSTFORMER[form].farge, lager, snitt: snitt(lager), laveste: Math.min(...lager), om30: lager[Math.min(30, lager.length - 1)], hogdM3, hogdT: hogdM3 * f, npv: sim.npv };
  }
  const fri = bane(b, inn, horisont, iAar, false).lager.slice(0, horisont + 1);
  former.fri = { navn: 'Fri utvikling (ingen hogst)', kort: 'Ingen hogst', farge: '#6b7280', lager: fri, snitt: snitt(fri), laveste: Math.min(...fri), om30: fri[Math.min(30, fri.length - 1)], hogdM3: 0, hogdT: 0, npv: null };
  const ref = former.flate?.snitt ?? 0;
  for (const v of Object.values(former)) v.diff = v.snitt - ref;
  const rangert = Object.keys(former).filter((k) => k !== 'fri').sort((a, c) => former[c].snitt - former[a].snitt);
  return { faktor: f, areal, horisont, lagerNaa, former, rangert, mestKarbon: rangert[0], hogstform: r };
}
