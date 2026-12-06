// Skjøtselsregler for tiltaksmotoren (js/tiltaksmotor.js). Behovsvurderingen for innsikt og kommuneanalyse ligger i js/skjotsel.js.
// - treslagsvalg etter voksested (bonitet og markfuktighet) og råte
// - plantetall, treantall etter ungskogpleie og grenser for tynning
// - når gammel eller råten gran bør hogges
// Reglene følger vanlig praksis i Innlandet og på Østlandet og er fagråd, ikke krav. Ingen DOM – kan testes i Node.
import { tolkVegetasjon } from './vegetasjon.js';

export const KILDER = {
  voksested: { navn: 'Voksestedstilpasset treslagsvalg: furu på tørr og svak mark, gran på frisk og fuktig mark med god bonitet', url: 'https://www.skogkurs.no/' },
  raate: { navn: 'NIBIO: rotråte og treslagsskifte – lønnsomt å skifte fra gran til furu når mer enn ca. 35 % av trærne har råte', url: 'https://www.nibio.no/tema/skog/skoghelse/sopp-og-rate/rotrate' },
  utplanting: { navn: 'Standard for utplantingstall for gran og furu i Innlandet: plantetall per bonitet med og uten markberedning (15 % avgang er regnet inn)', url: 'https://www.statsforvalteren.no/innlandet/landbruk-og-mat/skogbruk/' },
};

// ---------- voksested ----------
// Markfuktighet: 'torr' | 'frisk' | 'friskFuktig' | 'fuktig'. Fra NIBIOs markfuktighetskart (b.markfukt) når det er
// hentet, ellers fra vegetasjonstypen. null når ingen av delene finnes.
const VEG_FUKT = { '4a': 'torr', '6a': 'torr', '7a': 'torr', '4b': 'frisk', '6b': 'frisk', '7b': 'frisk', '4c': 'friskFuktig', '6c': 'friskFuktig', '7c': 'friskFuktig', '4e': 'fuktig', '8a': 'fuktig', '8b': 'fuktig', '8c': 'fuktig', '8d': 'fuktig' };
export const FUKT_NAVN = { torr: 'tørr', frisk: 'frisk', friskFuktig: 'frisk–fuktig', fuktig: 'fuktig' };
export function markfuktighet(b) {
  const a = b?.markfukt?.andeler;
  if (a) {
    const vat = (a.vann || 0) + (a.d0 || 0) + (a.d25 || 0); // grunnvann mindre enn 0,5 m under bakken
    const fuktig = (a.d50 || 0) + (a.d75 || 0); // 0,5–1 m
    if (vat >= 0.4) return { klasse: 'fuktig', kilde: 'markfuktighetskartet' };
    if (vat + fuktig >= 0.4) return { klasse: 'friskFuktig', kilde: 'markfuktighetskartet' };
  }
  const kode = (b?.vegetasjon?.kode || tolkVegetasjon(b?.vegetasjon)?.kode || '').toLowerCase();
  if (VEG_FUKT[kode]) return { klasse: VEG_FUKT[kode], kilde: `vegetasjonstype ${kode}` };
  if (a) return { klasse: 'frisk', kilde: 'markfuktighetskartet' }; // grunnvannet dypere enn 1 m det meste av bestandet
  return null;
}

// Anbefalt treslag ved foryngelse etter bonitet og markfuktighet. 'F' furu, 'G' gran, 'GF' gran og/eller furu (begge passer).
const TABELL = { //  11    14    17    20    23
  torr: ['F', 'F', 'F', 'F', 'GF'],
  frisk: ['F', 'F', 'GF', 'GF', 'G'],
  friskFuktig: ['F', 'F', 'GF', 'G', 'G'],
  fuktig: ['F', 'G', 'G', 'G', 'G'],
};
const kolonne = (bo) => (bo <= 12 ? 0 : bo <= 15 ? 1 : bo <= 18 ? 2 : bo <= 21 ? 3 : 4);

// Råteandel (% av stammene/stubbene) for bestandet: registrert felt (b.raate) eller tall i merknaden («råte 40 %»).
export function raateAndel(b) {
  if (b?.raate != null && b.raate !== '' && Number.isFinite(Number(b.raate))) return Number(b.raate);
  const m = String(b?.merknad || '').match(/råte[^0-9%]{0,12}(\d{1,3})\s*%|(\d{1,3})\s*%\s*(?:med\s+)?råte/i);
  return m ? Number(m[1] || m[2]) : null;
}
export const RAATE_SKIFTE = 35; // % – over dette lønner det seg normalt å skifte fra gran til furu (eller bjørk)

// Treslag for ny skog etter hogst. Gir { treslag: 'G' | 'F' | 'L', skifte, tekst, kilder }.
export function treslagValg(b) {
  const ts = b?.treslag || 'G'; const bo = Number(b?.bonitet) || 11;
  const r = raateAndel(b); const fukt = markfuktighet(b);
  if (ts === 'G' && r != null && r >= RAATE_SKIFTE) {
    const bjork = fukt?.klasse === 'fuktig' || fukt?.klasse === 'friskFuktig';
    return { treslag: bjork ? 'L' : 'F', skifte: true, kilder: ['raate'], tekst: `Treslagsskifte fra gran til ${bjork ? 'bjørk (hengebjørk) – marka er for fuktig for furu' : 'furu'}: ${r} % råte i grana. Over ${RAATE_SKIFTE} % råte lønner det seg å skifte treslag, fordi ny gran blir smittet fra de gamle røttene. Bland ikke inn gran – da sprer råten seg videre. Råteflekker under 0,5 daa kan plantes som resten.` };
  }
  if (ts === 'L' || !fukt) return { treslag: ts, skifte: false, kilder: [], tekst: '' };
  const anbef = TABELL[fukt.klasse][kolonne(bo)];
  const fuktTekst = `${FUKT_NAVN[fukt.klasse]} mark (${fukt.kilde})`;
  if (anbef === 'GF' || anbef === ts) return { treslag: ts, skifte: false, kilder: ['voksested'], tekst: `${ts === 'F' ? 'Furu' : 'Gran'} passer på ${fuktTekst} og bonitet ${bo}.${anbef === 'GF' ? ' Både gran og furu passer her – furu på de tørreste kollene og gran i forsenkningene gir god utnyttelse og mer stormstabil skog.' : ''}` };
  return { treslag: anbef, skifte: true, kilder: ['voksested'], tekst: `Treslagsskifte til ${anbef === 'F' ? 'furu' : 'gran'}: ${fuktTekst} og bonitet ${bo} passer best for ${anbef === 'F' ? 'furu. Gran på furumark blir ofte glissen og stagnerer, og tåler tørke dårlig' : 'gran. Furu utnytter ikke produksjonsevnen på så frisk og fuktig mark'}.` };
}

// ---------- tall ----------
// Plantetall per daa etter bonitet (nærmeste trinn), med og uten markberedning. Avgang på ca. 15 % er regnet inn.
const PLANTER = {
  G: { mb: { 8: 140, 11: 170, 14: 190, 17: 210, 20: 230, 23: 250, 26: 250 }, ikke: { 8: 150, 11: 180, 14: 210, 17: 230, 20: 250, 23: 270, 26: 270 } },
  F: { mb: { 6: 90, 8: 90, 11: 150, 14: 190, 17: 210, 20: 230 }, ikke: { 6: 100, 8: 100, 11: 160, 14: 210, 17: 230, 20: 250 } },
};
const naer = (tab, bo) => { const t = Object.keys(tab).map(Number); return tab[t.reduce((a, x) => (Math.abs(x - bo) < Math.abs(a - bo) ? x : a), t[0])]; };
export function plantetallVoksested(treslag, bonitet, { markberedt = true } = {}) {
  const tab = PLANTER[treslag === 'F' ? 'F' : 'G'][markberedt ? 'mb' : 'ikke'];
  return naer(tab, Number(bonitet) || 11);
}
// Suppler når det tre år etter planting er færre enn 75 % av plantetallet.
export const suppleringsgrense = (treslag, bonitet, o = {}) => Math.round(plantetallVoksested(treslag, bonitet, o) * 0.75);

// Treantall etter siste ungskogpleie (ved ca. 5 m høyde), med og uten senere tynning.
const ETTER_PLEIE = {
  G: { tynning: { 8: 120, 11: 150, 14: 190, 17: 200, 20: 220, 23: 240, 26: 250 }, uten: { 8: 110, 11: 130, 14: 150, 17: 150, 20: 150, 23: 170, 26: 180 } },
  F: { tynning: { 8: 120, 11: 150, 14: 190, 17: 200, 20: 220, 23: 220, 26: 220 }, uten: { 8: 110, 11: 130, 14: 150, 17: 160, 20: 170, 23: 170, 26: 170 } },
};
export function treantallEtterPleie(treslag, bonitet, { tynning = true } = {}) {
  return naer(ETTER_PLEIE[treslag === 'F' ? 'F' : 'G'][tynning ? 'tynning' : 'uten'], Number(bonitet) || 11);
}

// Tynning: første tynning senest ved 15 m overhøyde (13 m på svak bonitet), all tynning før 18 m (gran) / 20 m (furu).
export const forsteTynningSenest = (treslag, bonitet) => ((Number(bonitet) || 11) <= 11 ? 13 : 15);
export const sisteTynningHo = (treslag) => (treslag === 'F' ? 20 : 18);
export const overhoyde = (middelhoyde) => middelhoyde / 0.88;
export const maksUttak = (forste) => (forste ? 0.4 : 0.35); // andel av grunnflata

// Gran bør være hogd senest ved alderen for hogstklasse V + 10 %. Eldre gran får mer råte og står dårligere mot vind.
export function overholdtGran(b, alderHk5, alder) {
  if ((b?.treslag || 'G') !== 'G' || !alderHk5 || alder == null) return false;
  return alder > alderHk5 * 1.1;
}

export const ROTSTOP_TEKST = 'Stubbebehandle mot rotråte (Rotstop) fra april til oktober når grana er mer enn 10 % av grunnflata, og legg bar i stikkveiene for å skåne røttene.';
export const SKOGFOND_MIN_DAA = 3000; // kr/daa – normalt nok til foryngelse og ungskogpleie
