// Foryngelse etter hogst: de mest optimale skogkulturtiltakene for en hogd flate – markberedning, planting og
// ungskogpleie – med antall flekker og planter per daa og totalt, treslag og tydelig årstall og frist for hvert tiltak.
// Brukes når planen ajourføres fra satellitt (js/satellitt-avvik.js) og hogstmaskindata (js/ajourforing.js).
// Brukeren velger om tiltakene legges rett inn i planen (S.foryngelseModus = 'auto') eller foreslås og må bekreftes
// ('bekreft', standard). Forslag som venter, ligger i S.tiltaksforslag. Ingen DOM – kan testes i Node.
import { treslagValg, plantetallVoksested, suppleringsgrense, treantallEtterPleie } from './skjotselsregler.js';
import { gjelder as iMarka, TEKST as MARKA_TEKST } from './markaforskrift.js';
import { nyId as lagId } from './model.js';

export const MODUS = { auto: 'Legg tiltakene rett inn i planen', bekreft: 'Foreslå tiltakene – jeg bekrefter dem' };
export const STANDARD_MODUS = 'bekreft';
export const modus = (S) => (S?.foryngelseModus === 'auto' ? 'auto' : 'bekreft');

// Flekker per daa: om lag 20 % flere enn plantene, så planteren kan velge de beste plantestedene (rundet opp til 10).
export const flekkerPerDaa = (planter) => Math.ceil((planter * 1.2) / 10) * 10;
// År fra planting til ungskogen er om lag 2,5–3 m (riktig tid for ungskogpleie), etter bonitet. Lauv vokser raskere.
export function aarTilPleie(treslag, bonitet) {
  const bo = Math.max(6, Number(bonitet) || 11);
  if (treslag === 'L') return Math.max(4, Math.round(120 / bo));
  return Math.round(185 / bo) + (treslag === 'F' ? 2 : 0);
}
const organisk = (b) => /^8[bcd]/.test(b?.vegetasjon?.kode || '');
const tynnes = (ts, bo) => (ts === 'F' ? bo >= 11 : bo >= 14);
const maalTetthet = (ts, bo) => (ts === 'L' ? 120 : treantallEtterPleie(ts, bo, { tynning: tynnes(ts, bo) }));
const tall = (v) => Math.round(v).toLocaleString('nb-NO');
const avrund = (v, n = 10) => Math.round(v / n) * n;
const NAVN = { G: 'gran', F: 'furu', L: 'bjørk' };

// Tiltakene for en hogd flate. b: bestandet (egenskapene før hogst: treslag, bonitet, vegetasjon, råte), hogstAar: året
// hogsten ble gjort (satellitt: sommeren den ble sett), hogstMnd: måned når den er kjent (hogstmaskin), arealDaa:
// arealet tiltakene gjelder (standard hele bestandet). kunPleie: eldre hogst som alt har ungskog – bare ungskogpleie.
export function foryngelsesplan(b, { hogstAar, hogstMnd = null, iAar = new Date().getFullYear(), arealDaa = b?.areal || 0, kunPleie = false, alder = null, marka = false } = {}) {
  const bo = Number(b?.bonitet) || 11; const daa = Math.max(0, Number(arealDaa) || 0);
  const valg = treslagValg({ ...b, bonitet: bo });
  const nyTs = valg.treslag === 'L' ? 'L' : valg.treslag === 'F' ? 'F' : 'G';
  const h = Number(hogstAar) || iAar;
  const ut = [];
  const tiltak = (type, aar, frist, prioritet, kommentar, begrunnelse, kilder, ekstra = {}) => {
    const a = Math.max(iAar, aar); const fr = Math.max(a, frist);
    ut.push({ type, aar: a, frist: fr, prioritet: a > fr ? 1 : prioritet, kommentar, begrunnelse, kilder, regel: `foryngelse-${type}`, periode: a < iAar + 10 ? 'kort' : 'lang', arealDaa: Math.round(daa * 10) / 10, ...ekstra });
  };
  const pleieTekst = (aar, frist, fraAar) => ({ kommentar: `Ungskogpleie ${aar} – senest ${frist}, ned til ca. ${maalTetthet(nyTs, bo)} trær/daa`, begrunnelse: `Ungskogpleie når den nye skogen er om lag 2,5–3 m høy, ca. ${aar - fraAar} år etter ${kunPleie ? 'hogsten' : 'plantingen'} på bonitet ${bo}. Gjør den senest i ${frist}, før trærne blir 4–5 m – senere blir trærne tynne og ustabile, og pleien dyrere. Fjern konkurrerende lauv og de dårligste trærne, og la ca. ${maalTetthet(nyTs, bo)} ${NAVN[nyTs]}trær/daa stå jevnt fordelt. Spar om lag 10 % lauv og trær langs bekker og myr (PEFC).` });
  if (kunPleie) {
    const a0 = (alder != null ? iAar - alder : h) + 1; // foryngelsen kom normalt året etter hogsten
    const aar = Math.max(iAar, a0 + aarTilPleie(nyTs, bo)); const frist = Math.max(aar, a0 + aarTilPleie(nyTs, bo) + 3);
    const p = pleieTekst(aar, frist, a0);
    tiltak('ungskogpleie', aar, frist, 2, p.kommentar, p.begrunnelse, ['ungskogpleie'], { maalTetthet: maalTetthet(nyTs, bo) });
    return ut;
  }
  const sen = hogstMnd != null && hogstMnd >= 9; // hogd om høsten/vinteren: markberedning og planting våren etter
  const plantAar = h + 1; const fristForyngelse = h + 3;
  const mbAar = sen ? h + 1 : h;
  const forfalt = iAar > fristForyngelse;
  const markberedes = !organisk(b);
  const naturligLauv = nyTs === 'L' && bo < 17;
  const pefcTekst = 'Ikke markbered nærmere enn 5 m fra bekk eller kulturminne, nærmere enn 2,5 m fra mye brukte stier, i kantsoner eller på myr (PEFC).';
  const markaTekst = marka ? ` ${MARKA_TEKST.markberedning}` : '';
  if (naturligLauv) {
    const flekker = 200;
    if (markberedes && !forfalt) tiltak('markberedning', mbAar, plantAar, 2, `Markberedning ${Math.max(iAar, mbAar)} – ca. ${flekker} flekker/daa, totalt ca. ${tall(avrund(flekker * daa))} flekker på ${String(Math.round(daa * 10) / 10).replace('.', ',')} daa`, `Bjørk spirer best på blottlagt mineraljord. Lett flekkmarkberedning eller harving ${sen ? 'våren etter hogsten' : 'samme høst som hogsten'} gir rask og tett naturlig foryngelse. ${pefcTekst}${markaTekst}`, ['snutebille', 'forskrift'], { flekkerDaa: flekker, flekker: avrund(flekker * daa) });
    const aar = plantAar + aarTilPleie('L', bo); const p = pleieTekst(aar, aar + 3, plantAar);
    tiltak('ungskogpleie', aar, aar + 3, 2, p.kommentar, `Naturlig foryngelse av bjørk. Kontroller at det står minst 150 småplanter/daa innen ${fristForyngelse} (foryngelsesplikt, forskriften § 6). ${p.begrunnelse}`, ['ungskogpleie', 'forskrift'], { maalTetthet: 120 });
    return ut;
  }
  const planter = plantetallVoksested(nyTs === 'L' ? 'G' : nyTs, bo, { markberedt: markberedes });
  const flekker = flekkerPerDaa(planter);
  const plantNavn = nyTs === 'L' ? 'bjørk' : NAVN[nyTs];
  const daaTekst = `${String(Math.round(daa * 10) / 10).replace('.', ',')} daa`;
  if (markberedes) {
    tiltak('markberedning', forfalt ? iAar : mbAar, forfalt ? iAar : plantAar, 1,
      `Markberedning ${Math.max(iAar, forfalt ? iAar : mbAar)}${forfalt ? '' : ` (${sen ? 'våren' : 'høsten'})`} – ca. ${flekker} flekker/daa, totalt ca. ${tall(avrund(flekker * daa))} flekker på ${daaTekst}`,
      `Markberedning før planting gir høyere overlevelse, mindre snutebillegnag og raskere etablering. Lag ca. ${flekker} flekker/daa – om lag 20 % flere enn plantene (${planter}/daa), så planteren kan velge de beste plantestedene. Flekkene skal ha minst 20 × 20 cm blottlagt mineraljord og ligge jevnt fordelt. Gjør markberedningen ${forfalt ? 'så snart som mulig' : sen ? `våren ${mbAar}, før plantingen` : `høsten ${mbAar}, samme høst som hogsten`}, og senest før plantingen. ${pefcTekst}${markaTekst}`,
      ['snutebille', 'forskrift', 'pefc'], { flekkerDaa: flekker, flekker: avrund(flekker * daa) });
  }
  const pAar = forfalt ? iAar : plantAar;
  tiltak('planting', pAar, Math.max(pAar, fristForyngelse), 1,
    `Planting av ${plantNavn} ${Math.max(iAar, pAar)} – senest ${Math.max(iAar, pAar, fristForyngelse)}: ca. ${planter} planter/daa, totalt ca. ${tall(avrund(planter * daa))} planter på ${daaTekst}`,
    `${forfalt ? `Foryngelsesfristen (${fristForyngelse}) er passert – plant så snart som mulig. ` : ''}Foryngelsesplikt: ny skog skal være etablert senest ${fristForyngelse}, tre år etter hogsten (forskrift om bærekraftig skogbruk § 6). Plant ${sen && !forfalt ? 'samme vår som markberedningen' : 'våren etter markberedningen'} – fram til 1. juli eller fra 20. august. ${planter} planter/daa er tilpasset ${plantNavn} på bonitet ${bo}${markberedes ? ' med markberedning' : ' uten markberedning (organisk jord – ikke markbered)'}, med om lag 15 % avgang regnet inn. Bruk foredlede planter (frøplantasjemateriale) av riktig proveniens, og ${marka ? 'mekanisk beskyttelse mot snutebiller (voks, lim eller hylse)' : 'beskyttelse mot snutebiller (behandlede eller mekanisk beskyttede planter)'}. Kontroller plantefeltet etter tre vekstsesonger og suppler om det står færre enn ${suppleringsgrense(nyTs === 'L' ? 'G' : nyTs, bo, { markberedt: markberedes })} levende planter/daa.${valg.tekst ? ` ${valg.tekst}` : ''}${marka ? ` ${MARKA_TEKST.planting}` : ''}`,
    ['forskrift', 'snutebille', 'utplanting', ...valg.kilder], { plantetall: planter, planter: avrund(planter * daa), treslag: nyTs, ...(valg.skifte ? { treslagsskifte: nyTs } : {}) });
  const uAar = Math.max(iAar, pAar) + aarTilPleie(nyTs, bo); const p = pleieTekst(uAar, uAar + 3, Math.max(iAar, pAar));
  tiltak('ungskogpleie', uAar, uAar + 3, 2, p.kommentar, p.begrunnelse, ['ungskogpleie', 'forskrift'], { maalTetthet: maalTetthet(nyTs, bo) });
  return ut;
}

// Tiltak motoren la inn før hogsten (planlagt foryngelse etter en hogst som nå er gjort): erstattes av de nye.
const erstattbar = (t) => t.kilde === 'motor' && t.status !== 'utfort' && !t.oppdragId && ['markberedning', 'planting', 'ungskogpleie'].includes(t.type);
// Legger foryngelsen for et hogd bestand inn i planen eller som forslag, etter brukerens valg. Hopper over typer som
// alt er planlagt for bestandet. Gir { modus, tiltak, tekst } – tekst er en linje til loggen for ajourføringen.
export function leggForyngelse(S, b, { hogstAar, hogstMnd = null, iAar = new Date().getFullYear(), kilde = 'ajourforing', ajourId = null, kunPleie = false, alder = null, typer = null, direkte = false, nyId = lagId } = {}) {
  if (!b || b.miljo) return { modus: modus(S), tiltak: [], tekst: '' };
  const har = (type) => (b.tiltak || []).some((t) => t.status !== 'utfort' && t.type === type && !erstattbar(t)) || (S.tiltaksforslag || []).some((t) => t.bestandId === b.id && t.type === type);
  const plan = foryngelsesplan(b, { hogstAar, hogstMnd, iAar, arealDaa: b.areal, kunPleie, alder, marka: iMarka(S, b, S.motor?.prinsipp) })
    .filter((t) => !har(t.type) && (!typer || typer.includes(t.type)));
  if (!plan.length) return { modus: modus(S), tiltak: [], tekst: '' };
  const m = direkte ? 'auto' : modus(S);
  const lagd = plan.map((t) => {
    const { begrunnelse, kilder, regel, periode, ...rest } = t;
    return { ...rest, id: nyId('t'), status: 'planlagt', kilde, motor: { regel, periode, begrunnelse, kilder }, ...(ajourId ? { ajourId } : {}) };
  });
  if (m === 'auto') b.tiltak = [...(b.tiltak || []).filter((t) => !(erstattbar(t) && lagd.some((x) => x.type === t.type))), ...lagd];
  else S.tiltaksforslag = [...(S.tiltaksforslag || []), ...lagd.map((t) => ({ ...t, bestandId: b.id }))];
  const kort = lagd.map((t) => `${t.type === 'markberedning' ? `markberedning ${t.aar} (${t.flekkerDaa} flekker/daa)` : t.type === 'planting' ? `planting ${t.aar} (${t.plantetall} ${NAVN[t.treslag] || ''}planter/daa, senest ${t.frist})` : `ungskogpleie ${t.aar}`}`).join(', ');
  return { modus: m, tiltak: lagd, tekst: `Foryngelse for bestand ${b.nr} ${m === 'auto' ? 'lagt inn' : 'foreslått – bekreft under Tiltak'}: ${kort}.` };
}

// Godta eller forkast forslag som venter. ider: liste med tiltak-id (alle når null).
export function godtaForslag(S, ider = null) {
  const valgt = (S.tiltaksforslag || []).filter((t) => !ider || ider.includes(t.id));
  for (const t of valgt) {
    const b = S.bestand.find((x) => x.id === t.bestandId); if (!b) continue;
    const { bestandId, ...rest } = t; void bestandId;
    b.tiltak = [...(b.tiltak || []).filter((x) => !(erstattbar(x) && x.type === t.type)), rest];
  }
  S.tiltaksforslag = (S.tiltaksforslag || []).filter((t) => !valgt.includes(t));
  if (!S.tiltaksforslag.length) delete S.tiltaksforslag;
  return valgt.length;
}
export function forkastForslag(S, ider = null) {
  const n = (S.tiltaksforslag || []).filter((t) => !ider || ider.includes(t.id)).length;
  S.tiltaksforslag = (S.tiltaksforslag || []).filter((t) => ider && !ider.includes(t.id));
  if (!S.tiltaksforslag.length) delete S.tiltaksforslag;
  return n;
}
// Forslag for bestand som ikke lenger finnes (slettet, slått sammen) ryddes bort.
export function ryddForslag(S) {
  if (!S.tiltaksforslag) return;
  S.tiltaksforslag = S.tiltaksforslag.filter((t) => S.bestand.some((b) => b.id === t.bestandId));
  if (!S.tiltaksforslag.length) delete S.tiltaksforslag;
}

// Etter en ajourføring: foryngelse for de hogde bestandene. jobber: [{ id, hogstAar, hogstMnd, kunPleie, alder, typer }].
// Bestand som er slått sammen med en nabo (post.slaattSammen), får tiltakene på det sammenslåtte bestandet, én gang.
// Linjene legges i post.logg, og post.foryngelse husker modus og tiltakene (så angre kan rydde forslagene).
export function foryngEtterAjourforing(S, post, jobber, o = {}) {
  const til = (id) => { let x = id; for (let i = 0; i < 20 && post.slaattSammen?.[x]; i++) x = post.slaattSammen[x]; return x; };
  const gjort = new Set(); const ider = [];
  let m = null;
  for (const j of jobber) {
    const id = til(j.id); if (gjort.has(id)) continue; gjort.add(id);
    const b = S.bestand.find((x) => x.id === id); if (!b) continue;
    const r = leggForyngelse(S, b, { ...o, ...j, ajourId: post.id });
    if (r.tekst) { post.logg.push(r.tekst); ider.push(...r.tiltak.map((t) => t.id)); m = r.modus; }
  }
  if (ider.length) post.foryngelse = { modus: m, tiltak: ider };
  return ider.length;
}
// Angre: forslag fra ajourføringen fjernes (tiltak som alt er lagt inn, forsvinner når bestandene settes tilbake).
export function angreForslag(S, ajourId) {
  if (!S.tiltaksforslag) return;
  S.tiltaksforslag = S.tiltaksforslag.filter((t) => t.ajourId !== ajourId);
  if (!S.tiltaksforslag.length) delete S.tiltaksforslag;
}
