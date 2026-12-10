// Tiltaksmotor: lager tiltak for kort (0–10 år) og lang sikt (10–30 år) ut fra biologi, bærekraft og økonomi.
// Fokus: flatehogst, lukket hogst, tynning, planting, markberedning og ungskogpleie. Reglene bygger på forskrift,
// forskning og fagråd (se KILDER). Ingen DOM – kan testes i Node.
import { tetthet } from './tetthet.js';
import { ungskogData, pleieDekning } from './ungskog.js';
import { STANDARD_INNSTILLINGER, startTilstand, laavesteHogstalder, beregnetHogstklasse, hogstklasseFor, foryngelse, arligTilvekstDaa, hogstAndel, hogstNettoPerM3, tiltakKostnad, nyId, TILTAKSTYPER, hkGrenser } from './model.js';
import { pefcAlder, avstand } from './pefc.js';
import { misForBestand } from './mis-bestand.js';
import { bestandsverdi, verdiVedAar, STANDARD_VERDI } from './verdi.js';
import * as MARKA from './markaforskrift.js';
import { planleggFlater, naboGraf, aapneNaa, planlagteFlater } from './flater.js';
import { risikoPerBestand } from './skade.js';
import { KILDER as SKJOTSEL_KILDER, treslagValg, plantetallVoksested, suppleringsgrense, treantallEtterPleie, forsteTynningSenest, sisteTynningHo, overhoyde, maksUttak, overholdtGran, raateAndel, RAATE_SKIFTE, ROTSTOP_TEKST, SKOGFOND_MIN_DAA } from './skjotselsregler.js';

export const MOTOR_VERSJON = 2;

export const KILDER = {
  forskrift: { navn: 'Forskrift om bærekraftig skogbruk §§ 6–7: foryngelsesplikt og tilrådd plantetall per bonitet', url: 'https://lovdata.no/dokument/SF/forskrift/2006-06-07-593' },
  tynning: { navn: 'NIBIO: Tynning og skogproduksjon – første tynning ved 12–14 m overhøyde, andre ved 16–18 m; én tynning i gran, to i furu', url: 'https://nibio.no/tema/skog/skogbehandling-og-skogskjotsel/tynning/tynning-og-skogproduksjon' },
  ungskogpleie: { navn: 'Statsforvalteren/Skogkurs: Tid for ungskogpleie – ved 1–5 m høyde, 150–250 trær/daa etterpå (100–140 i stormutsatte bestand)', url: 'https://www.nibio.no/tema/skog/skogbehandling-og-skogskjotsel/ungskogpleie' },
  snutebille: { navn: 'NIBIO/Landbruksdirektoratet: Snutebilleundersøkelsen 2017 – markberedning gir høyere overlevelse og mindre gnag', url: 'https://www.skogtiltaksfondet.no/' },
  lukket: { navn: 'NIBIO/NINA for Miljødirektoratet (2025): Arealeffekter av økt bruk av lukkede hogstformer – egnet særlig på middels og lav bonitet, blåbær- og tyttebærskog og eldre gran', url: 'https://www.miljodirektoratet.no/publikasjoner/2025/mars-2025/arealeffekter-av-okt-bruk-av-lukkede-hogstformer/' },
  lukketDef: { navn: 'Lukka hogst: mer enn 15 trær/daa står igjen, eller åpninger under 2 daa (Store norske leksikon)', url: 'https://snl.no/lukka_hogst' },
  pefc: { navn: 'Norsk PEFC Skogstandard (PEFC N 02:2022): laveste hogstalder, livsløpstrær, kantsoner og hogstformer', url: 'https://www.pefc.no/' },
  storm: { navn: 'Skogbrand: Forebygging av stormskader – ungskogpleie ved ca. 4 m, tynning før 14 m, maks 40 % uttak', url: 'https://www.skogbrand.no/forebygging/stormskader/' },
  karbonOmlop: { navn: 'Verra VM0045 (IFM): kreditter for økt karbonlager mot en referanse – utsatt hogst, redusert hogst, avsetning, gjødsling og bedre foryngelse', url: 'https://verra.org/documents/vm0045-improved-forest-management-using-dynamic-matched-baselines-from-national-forest-inventories-v1-2' },
  klimatiltak: { navn: 'Landbruksdirektoratet: tilskudd til klimatiltak i skog – gjødsling 40 %, tettere planting 30 %, suppleringsplanting 30 %', url: 'https://www.landbruksdirektoratet.no/nb/skogbruk/ordninger-for-skogbruk/tilskudd-til-tettere-skogplanting-som-klimatiltak' },
  torv: { navn: 'NIBIO: Hogst og grøfting på torvmark gir utslipp av CO₂ fra nedbrytning av torv', url: 'https://www.nibio.no/' },
  markaforskrift: MARKA.KILDE,
  okonomi: { navn: 'Faustmann – forventningsverdi og optimalt hogsttidspunkt (SkogIQ verdiberegning med dine priser og rente)', url: null },
  ...SKJOTSEL_KILDER,
};

// Prinsipper styrer vektingen mellom biologi, bærekraft og økonomi.
export const PRINSIPPER = {
  balansert: { navn: 'Balansert', beskrivelse: 'Økonomisk optimalt hogsttidspunkt, lukket hogst der det passer biologisk, jevn avvirkning rundt tilveksten.', hogstFaktor: 1.25, lukket: 0, forlengelse: 0 },
  okonomi: { navn: 'Økonomi først', beskrivelse: 'Hogst ved økonomisk optimum, flatehogst med planting på god bonitet, større rom for å ta ut hogstmoden skog tidlig.', hogstFaktor: 1.6, lukket: -1, forlengelse: 0 },
  biologi: { navn: 'Biologi og miljø først', beskrivelse: 'Mer lukket hogst, 10 år lengre omløp, avvirkning under tilveksten og mer naturlig foryngelse.', hogstFaktor: 0.9, lukket: 2, forlengelse: 10 },
  marka: { navn: 'Marka og friluftsliv', beskrivelse: 'Etter markaforskriften: hogstflater på høyst 30 eller 50 daa medregnet ungskog under 2 m, frøtre-, skjerm- og lukket hogst der skogen foryngres naturlig, søknad til kommunen før hogst og ingen plantevernmidler. Innenfor reglene legges hogstene og flatene der de gir best økonomi for skogeieren.', hogstFaktor: 1.25, lukket: 1, forlengelse: 0, marka: true },
  karbon: { navn: 'Karbon og klima', beskrivelse: 'For skog som skal gi karbonkreditter: 20 år lengre omløp, avvirkning godt under tilveksten, ingen flatehogst på torv, tett foryngelse med foredlede planter og gjødsling før hogst. Stormutsatt skog hogges før den blåser ned.', hogstFaktor: 0.6, lukket: 1, forlengelse: 20, karbon: true },
};

// Bestand i et aktivt karbonprosjekt får alltid karbonreglene, uansett prinsipp for resten av planen.
const PROSJEKT_AKTIV = ['forberedelse', 'validering', 'registrert', 'overvaking'];
export function iKarbonprosjekt(S, b) {
  const p = S.karbon?.prosjekt;
  return !!(p && PROSJEKT_AKTIV.includes(p.status) && (p.bestand || []).includes(b.id));
}
// Sumpskog/organisk jord (vegetasjonstype 8b–8d): flatehogst og grøfting frigjør karbon fra torva.
export const organiskJord = (b) => /^8[bcd]/.test(b.vegetasjon?.kode || '');

// ---------- faglige tabeller ----------
// Tilrådd plantetall (forskriften § 7) – midt i intervallet.
export function plantetall(treslag, bonitet) {
  const bo = bonitet || 11;
  if (treslag === 'F') return bo >= 17 ? { anbefalt: 250, min: 150, intervall: '190–340' } : bo >= 11 ? { anbefalt: 180, min: 100, intervall: '120–240' } : { anbefalt: 100, min: 50, intervall: '80–130' };
  return bo >= 20 ? { anbefalt: 220, min: 150, intervall: '150–300' } : bo >= 14 ? { anbefalt: 180, min: 100, intervall: '130–230' } : { anbefalt: 100, min: 50, intervall: '60–140' };
}
// Treantall etter siste ungskogpleie, etter treslag og bonitet. Tettere når bestandet skal tynnes senere (flere trær å
// velge mellom), glissere når det ikke skal tynnes. Tynning lønner seg normalt i gran fra G14 og i furu fra F11.
// Lauvbestand og stormutsatt skog: 120.
export const tynningEgnet = (treslag, bonitet) => (treslag === 'F' ? (Number(bonitet) || 11) >= 11 : (Number(bonitet) || 11) >= 14);
export function maalTetthet(treslag, bonitet, stormutsatt = false, { tynning = tynningEgnet(treslag, bonitet) } = {}) {
  if (treslag === 'L' || stormutsatt) return 120;
  return treantallEtterPleie(treslag, bonitet, { tynning });
}
// Middelhøyde etter alder (samme enkle høydekurve som Skogbrand-modulen), skalert til registrert høyde.
const modellH = (alder, h40) => (alder <= 0 ? 0 : Math.min(1.6, (alder / 40) ** 0.75) * h40 * 0.85);
export function hoydeOm(b, aar) {
  const s = startTilstand(b);
  const naa = modellH(s.alder, s.h40);
  // Registrert høyde for hovedtreslaget i ungskogfeltene går foran middelhøyden.
  const reg = ((b.treslag || 'G') === 'L' ? b.ungskog?.hoydeLauv : b.ungskog?.hoydeBar) ?? b.hoyde;
  const f = reg && naa > 0.5 ? reg / naa : 1;
  return (reg && aar === 0) ? reg : modellH(s.alder + aar, s.h40) * f;
}
// År til bestandet når høyde H (fra en gitt alder; brukes også for ny generasjon fra alder 0).
export function aarTilHoyde(H, h40, fraAlder = 0) { for (let a = fraAlder; a < fraAlder + 120; a++) if (modellH(a, h40) >= H) return a - fraAlder; return 120; }

// ---------- hjelpere ----------
// Foryngelse fra ajourføringen som venter på at brukeren bekrefter (js/foryngelse.js) – motoren legger ikke inn sin egen.
const venterForslag = (S, b) => (S.tiltaksforslag || []).some((t) => t.bestandId === b.id);
const planlagt = (b, typer) => (b.tiltak || []).some((t) => t.status !== 'utfort' && typer.includes(t.type));
const utfort = (b, type) => (b.tiltak || []).filter((t) => t.status === 'utfort' && t.type === type).sort((a, c) => (c.aar || 0) - (a.aar || 0));
const kr = (v) => `${Math.round(v).toLocaleString('nb-NO')} kr`;

// Bestand som ikke skal ha produksjonstiltak: miljøfigurer og bestand som overlapper nøkkelbiotop/BVO/verneområde.
function vernet(S, b) {
  if (b.miljo) return 'Miljøfigur';
  for (const o of S.pefc?.objekter || []) {
    if (!o.geometri || !b.geometri) continue;
    if (o.type === 'vern' && avstand(b.geometri, o.geometri, 0) === 0) return 'Verneområde';
  }
  // Nøkkelbiotop/BVO: bare når det meste av bestandet ligger i figuren (js/mis-bestand.js). Er bare en del av
  // bestandet nøkkelbiotop, kan resten hogges – figuren vises da tydelig i bestandspanelet.
  if (misForBestand(S, b)?.status === 'nei') return 'Nøkkelbiotop/BVO';
  return null;
}
// Miljøhensyn som taler for lukket hogst: friluftsliv, naturtyper, vann/kantsone (PEFC).
function miljohensyn(S, b) {
  const ut = [];
  for (const o of S.pefc?.objekter || []) {
    if (!o.geometri || !b.geometri) continue;
    if (o.type === 'friluftsomrade' && avstand(b.geometri, o.geometri, 0) === 0) ut.push('viktig friluftslivsområde');
    else if (['naturtype', 'artsomrade'].includes(o.type) && avstand(b.geometri, o.geometri, 0) === 0) ut.push('registrert naturtype/artsområde');
    else if (o.type === 'vann' && avstand(b.geometri, o.geometri, 25) <= 25) ut.push('kantsone mot vann');
  }
  return [...new Set(ut)];
}

// Velger hogstform for et hogstmodent bestand. Gir { form, for, mot, tekst }.
function velgHogstform(S, b, risiko, prinsipp, marka = false) {
  const s = startTilstand(b); const bo = s.h40; const ts = b.treslag || 'G';
  const forL = []; const motL = []; let poeng = PRINSIPPER[prinsipp].lukket;
  if (prinsipp === 'marka') forL.push('prinsippet «Marka og friluftsliv»');
  else if (marka) { poeng += 1; forL.push('bestandet ligger i Marka (markaforskriften § 4)'); }
  if (prinsipp === 'biologi') forL.push('prinsippet «biologi og miljø først»');
  if (prinsipp === 'okonomi') motL.push('prinsippet «økonomi først»');
  if (prinsipp === 'karbon') forL.push(iKarbonprosjekt(S, b) ? 'bestandet er med i karbonprosjektet' : 'prinsippet «karbon og klima»');
  if (prinsipp === 'karbon' && organiskJord(b)) { poeng += 3; forL.push(`organisk jord (${b.vegetasjon.kode}) – flatehogst frigjør karbon fra torva`); }
  if (ts === 'G' && bo <= 14) { poeng += 2; forL.push(`granskog på middels/lav bonitet (G${bo})`); }
  if (ts === 'F' && bo <= 11) { poeng += 1; forL.push(`furu på lav bonitet (F${bo})`); }
  if (bo >= 20) { poeng -= 2; motL.push(`høy bonitet (${ts}${bo}) gir best produksjon og økonomi med flatehogst og planting`); }
  const hensyn = miljohensyn(S, b);
  if (hensyn.length) { poeng += 2; forL.push(...hensyn); }
  const nedre = pefcAlder(bo)?.nedre ?? 60;
  if (s.alder >= nedre + 30) { poeng += 1; forL.push(`gammel skog (${Math.round(s.alder)} år)`); }
  if (risiko?.storm?.nivaa?.id === 'hoy') { poeng -= 3; motL.push('høy stormrisiko – gjenstående trær kan blåse ned'); }
  if (ts === 'L') { poeng -= 1; motL.push('lauvskog foryngres best med flatehogst'); }
  if (poeng >= 3) return { form: 'lukket', tekst: `Lukket hogst valgt: ${forL.join(', ')}${motL.length ? ` (vurdert mot: ${motL.join(', ')})` : ''}.` };
  const vurdert = forL.length ? ` Lukket hogst er vurdert (${forL.join(', ')}), men ${motL.length ? motL.join(', ') : 'samlet sett gir flatehogst bedre resultat her'}.` : motL.length ? ` ${motL[0][0].toUpperCase()}${motL.join(', ').slice(1)}.` : '';
  if (marka && ts === 'F' && bo <= 17 && risiko?.storm?.nivaa?.id !== 'hoy') return { form: 'frotre', tekst: `Frøtrestilling: furu foryngres godt naturlig med 5–10 frøtrær/daa og markberedning. ${MARKA.TEKST.foryngelse}${vurdert}` };
  if (ts === 'F' && bo <= 14) return { form: 'frotre', tekst: `Frøtrestilling: furu på middels/lav bonitet foryngres godt naturlig med 5–10 frøtrær/daa og markberedning.${vurdert}` };
  if (ts === 'L') return { form: 'flate-naturlig', tekst: `Flatehogst med naturlig foryngelse av lauv.${vurdert}` };
  return { form: 'flate', tekst: `Flatehogst med planting.${vurdert}` };
}

// ---------- motor ----------
// Gir forslag: { b, type, aar, prioritet, kommentar, begrunnelse, kilder, periode, hogstform?, uttak?, regel }.
export function genererTiltak(S, { iAar = new Date().getFullYear(), horisont = 30, prinsipp = 'balansert', bestandIder = null, balanser = true } = {}) {
  const inn = { ...STANDARD_INNSTILLINGER, ...S.innstillinger };
  const vInn = { ...STANDARD_VERDI, ...S.verdi };
  const P = PRINSIPPER[prinsipp] || PRINSIPPER.balansert;
  const slutt = iAar + horisont - 1;
  let risiko = null;
  // Stormrisiko (naboer, høyde) beregnes for hele planen; ved små oppdateringer av enkeltbestand hoppes den over for fart.
  if (!bestandIder || bestandIder.length > 20) { try { risiko = risikoPerBestand(S, { iAar }); } catch { risiko = null; } }
  const ut = [];
  const prinsippFor = (b) => (iKarbonprosjekt(S, b) ? 'karbon' : prinsipp);
  const legg = (b, type, aar, prioritet, kommentar, begrunnelse, kilder, ekstra = {}) => {
    if (aar > slutt) return;
    ut.push({ b, type, aar: Math.max(iAar, Math.round(aar)), prioritet, kommentar, begrunnelse, kilder, periode: aar < iAar + 10 ? 'kort' : 'lang', regel: ekstra.regel || type, ...ekstra });
  };
  const hogstKandidater = [];
  const egneHogster = [];
  let tynningSpredt = 0;
  const utvalg = S.bestand.filter((b) => !bestandIder || bestandIder.includes(b.id));

  // Foryngelseskjede etter hogst (flate) eller for hogstflater uten foryngelse.
  const foryngelseKjede = (b, hogstAar, form, kilde = 'etter hogst') => {
    const s = startTilstand(b); const ts = b.treslag || 'G'; const bo = s.h40;
    const karbon = PRINSIPPER[prinsippFor(b)].karbon;
    if (form === 'lukket') return;
    if (form === 'flate-naturlig' || (ts === 'L' && bo < 17)) {
      legg(b, 'ungskogpleie', hogstAar + aarTilHoyde(3, bo), 2, `Ungskogpleie av naturlig foryngelse, ned til ${maalTetthet('L', bo)} trær/daa`, 'Lauv foryngres naturlig. Ungskogpleie ved 2–4 m høyde gir færre og bedre trær.', ['ungskogpleie'], { regel: 'ungskogpleie-naturlig' });
      return;
    }
    if (form === 'frotre') {
      legg(b, 'markberedning', hogstAar, 1, 'Markberedning (flekk/harving) for naturlig foryngelse under frøtrær', 'Furufrø spirer best på blottlagt mineraljord. Markberedning samme høst som frøtrestillingen øker spiring og overlevelse.', ['snutebille', 'forskrift'], { regel: 'markberedning-frotre' });
      legg(b, 'annet', hogstAar + 10, 3, 'Fjern frøtrærne når foryngelsen er etablert', 'Når foryngelsen er sikret (normalt 8–12 år), hogges frøtrærne. Behold livsløpstrær (PEFC).', ['pefc', 'forskrift'], { regel: 'frotre-fjerning' });
      legg(b, 'ungskogpleie', hogstAar + aarTilHoyde(3, bo), 2, `Ungskogpleie ned til ${maalTetthet('F', bo)} trær/daa`, 'Naturlig furuforyngelse blir ofte tett. Ungskogpleie ved 2–4 m høyde.', ['ungskogpleie'], { regel: 'ungskogpleie-etter-hogst' });
      return;
    }
    // Treslag for den nye skogen: etter voksestedet (bonitet og markfuktighet) og råte i grana.
    const valgTs = treslagValg({ ...b, bonitet: bo });
    const nyTs = valgTs.treslag === 'L' ? 'L' : valgTs.treslag === 'F' ? 'F' : 'G';
    const markberedes = !organiskJord(b);
    if (nyTs === 'L') {
      if (markberedes) legg(b, 'markberedning', hogstAar, 2, 'Markberedning (flekk) for bjørk', 'Bjørk spirer best på blottlagt mineraljord. Markberedning samme høst som hogsten.', ['snutebille'], { regel: 'markberedning' });
      legg(b, 'planting', hogstAar + 1, 1, 'Foryngelse med bjørk (planting eller naturlig foryngelse), ca. 150–200 planter/daa', `${valgTs.tekst} Foryngelsesplikt etter hogst (forskriften § 6).`, ['forskrift', ...valgTs.kilder], { regel: 'planting-skifte', treslagsskifte: 'L' });
      legg(b, 'ungskogpleie', hogstAar + 1 + aarTilHoyde(3, bo), 2, `Ungskogpleie ned til ${maalTetthet('L', bo)} trær/daa`, 'Ungskogpleie ved 2–4 m høyde gir færre og bedre trær.', ['ungskogpleie'], { regel: 'ungskogpleie-etter-hogst' });
      return;
    }
    const pt = plantetall(nyTs, bo);
    const vt = plantetallVoksested(nyTs, bo, { markberedt: markberedes });
    // Karbon: øvre del av tilrådd intervall (tettere planting) og foredlede planter gir raskere oppbygging av karbonlageret.
    const antall = karbon ? Math.max(vt, Number(String(pt.intervall).split('–')[1]) || pt.anbefalt) : Math.max(vt, pt.min);
    const navn = nyTs === 'F' ? 'furu' : 'gran';
    if (markberedes) legg(b, 'markberedning', hogstAar, 2, 'Markberedning før planting', 'Markberedning gir høyere overlevelse og mindre gnag av snutebiller, og bedre etablering – også på svak bonitet. Flekkene bør være minst 20 × 20 cm.', ['snutebille'], { regel: 'markberedning' });
    const skifteTekst = valgTs.tekst ? ` ${valgTs.tekst}` : '';
    legg(b, 'planting', hogstAar + 1, 1, `Planting av ${navn}, ca. ${antall} planter/daa (forskriften: tilrådd ${pt.intervall}, minst ${pt.min})${valgTs.skifte ? ' – treslagsskifte' : ''}${karbon ? ' – tett planting med foredlede planter' : ''}`, `Foryngelsesplikt etter hogst (forskriften § 6). Plantetallet er tilpasset bonitet ${bo}${markberedes ? ' og markberedning' : ' uten markberedning'}, med om lag 15 % avgang regnet inn.${skifteTekst} Plant våren etter hogst og markberedning (fram til 1. juli) eller fra 20. august; bruk behandlede eller skjermede planter mot snutebiller. Kontroller plantefeltet etter tre vekstsesonger og suppler om det står færre enn ${suppleringsgrense(nyTs, bo, { markberedt: markberedes })} levende planter/daa.${karbon ? ' Karbon: rask foryngelse, plantetall i øvre del av intervallet og foredlet plantemateriale gir høyere tilvekst og raskere binding. Tettere planting får 30 % statlig klimatilskudd – det kan gjøre tiltaket ikke-addisjonelt for karbonkreditter (se fanen Karbon).' : ''}`, [...(karbon ? ['forskrift', 'snutebille', 'klimatiltak'] : ['forskrift', 'snutebille']), 'utplanting', ...valgTs.kilder], { regel: karbon ? 'planting-karbon' : 'planting', plantetall: antall, ...(valgTs.skifte ? { treslagsskifte: nyTs } : {}) });
    legg(b, 'ungskogpleie', hogstAar + 1 + aarTilHoyde(3, bo), 2, `Ungskogpleie ned til ${maalTetthet(nyTs, bo)} trær/daa`, 'Ungskogpleie ved 1–5 m høyde, mens stubbene er små (mindre råteinngang). Fjern konkurrerende lauv, men la om lag 10 % lauv stå (forskriften/PEFC).', ['ungskogpleie', 'forskrift'], { regel: 'ungskogpleie-etter-hogst' });
    if (tynningEgnet(nyTs, bo)) legg(b, 'tynning', hogstAar + 1 + aarTilHoyde(13, bo), 3, 'Førstegangstynning ved 12–14 m overhøyde', 'Tynning gir grovere trær og høyere rotnetto ved sluttavvirkning.', ['tynning'], { regel: 'tynning-lang' });
  };

  // Karbon: gjødsling (ca. 15 kg N/daa) av eldre gran- og furuskog ca. 10 år før hogst gir 1–2 m³/daa ekstra tilvekst.
  // Ikke på organisk jord, i lauvskog eller på svært høy/lav bonitet. Gjelder bare karbonprinsippet.
  const gjodsling = (b, aar) => {
    const s = startTilstand(b); const ts = b.treslag || 'G'; const bo = s.h40;
    if (!PRINSIPPER[prinsippFor(b)].karbon || ts === 'L' || bo < 8 || bo > 20 || organiskJord(b)) return;
    if (planlagt(b, ['gjodsling']) || utfort(b, 'gjodsling').some((t) => t.aar >= iAar - 10)) return;
    if (s.alder < Math.max(30, (pefcAlder(bo)?.nedre ?? 60) - 25)) return;
    legg(b, 'gjodsling', Math.max(iAar + 1, aar), 3, 'Gjødsling ca. 15 kg N/daa (klimatiltak)', 'Gjødsling av hogstmoden eller eldre produksjonsskog 10 år før hogst gir 1–2 m³/daa ekstra tilvekst og binding. Ikke nærmere vann enn 25 m og ikke i nøkkelbiotoper (PEFC). Gjødsling får 40 % statlig klimatilskudd – tar du tilskudd, kan bindingen normalt ikke selges som kreditter. Avklar med kjøper/standard om det kan gi kreditter.', ['klimatiltak', 'karbonOmlop', 'pefc'], { regel: 'gjodsling-karbon' });
  };

  for (const b of utvalg) {
    const vern = vernet(S, b);
    if (vern) continue;
    const s = startTilstand(b); const ts = b.treslag || 'G'; const bo = s.h40;
    const min = laavesteHogstalder(b, inn) || 999;
    const hk = hogstklasseFor(b, inn);
    const h = hoydeOm(b, 0);
    const r = risiko?.get(b.id);
    const storm = r?.storm?.nivaa?.id === 'hoy';
    const tynnet = utfort(b, 'tynning');
    const Pb = PRINSIPPER[prinsippFor(b)];
    const hogd = utfort(b, 'sluttavvirkning')[0];

    // 1. Hogstflate / skogfornyelse uten foryngelse
    const nyligHogd = hogd && hogd.aar >= iAar - 5;
    if ((hk === 1 || nyligHogd || s.alder < 3) && foryngelse(b) !== 'forynget' && !planlagt(b, ['planting', 'markberedning', 'suppleringsplanting', 'ungskogpleie']) && !venterForslag(S, b)) {
      if (!utfort(b, 'planting').length && !utfort(b, 'markberedning').length) {
        const hAar = hogd?.aar ?? iAar - 1;
        const form = ts === 'F' && bo <= 14 ? 'frotre' : ts === 'L' && bo < 17 ? 'flate-naturlig' : 'flate';
        foryngelseKjede(b, Math.max(iAar - 1, hAar), form, 'hogstflate');
        continue;
      }
    }

    // 2. Ungskogpleie
    if (hk === 2 || (s.alder > 0 && h < 8 && hk <= 3)) {
      // Delvis utført ungskogpleie (under 90 % av arealet): foreslå å fullføre resten.
      const dekning = pleieDekning(b);
      const gjort = dekning?.helt;
      if (!gjort && !planlagt(b, ['ungskogpleie']) && !venterForslag(S, b)) {
        const maal = maalTetthet(ts, bo, storm);
        // Registrert treantall før regulering går foran takst; SR16 (bare trær over 5 cm) erstattes av treantallsmodellen.
        const tre = ungskogData(b).treantallFor.verdi;
        const tett = tre == null || tre > maal * 1.3;
        if (tett) {
          const om = h >= 1 ? 0 : aarTilHoyde(1.5, bo, s.alder);
          const sen = h > 6;
          if (dekning) {
            legg(b, 'ungskogpleie', iAar, 1, `Fullfør ungskogpleien på resterende ${String(dekning.rest).replace('.', ',')} daa – ned til ca. ${maal} trær/daa (nå ${tre}). ${String(dekning.daa).replace('.', ',')} daa ble pleiet ${dekning.dato}.`, `Bare ${Math.round(dekning.andel * 100)} % av bestandet er pleiet. Resten står tett med lauv som konkurrerer med bartrærne; pleien er billigst og gir størst effekt mens trærne er 1–5 m.`, ['ungskogpleie'], { regel: 'ungskogpleie-rest', maalTetthet: maal, arealDaa: dekning.rest });
          } else
          legg(b, 'ungskogpleie', iAar + om, sen ? 1 : 2, `Ungskogpleie ned til ca. ${maal} trær/daa${tre ? ` (nå ${tre})` : ''}`, `${sen ? 'Bestandet er over 6 m – ungskogpleie haster for å unngå tynne, ustabile trær. ' : `Høyde om lag ${h.toFixed(1)} m – riktig fase for ungskogpleie (1–5 m). `}${storm ? 'Glissent (100–140 trær/daa) fordi bestandet er stormutsatt' : `${maal} trær/daa ${tynningEgnet(ts, bo) ? 'passer når bestandet skal tynnes senere' : 'passer fordi bestandet trolig ikke tynnes – da bør det stå glissent fra start'}`}. Det gir stabile trær med stor krone og god rot; behold om lag 10 % lauv. Pleie mens trærne er små gir mindre råteinngang i stubbene.`, storm ? ['ungskogpleie', 'storm'] : ['ungskogpleie'], { regel: 'ungskogpleie', maalTetthet: maal });
        }
      }
    }

    // 2b. Ungskog med mindre tilfredsstillende tetthet (II b): suppler mens bestandet er ungt. Bare når klassen er
    // registrert eller treantallet er målt (ungskogfeltene) – treantall fra SR16 er for usikkert i ung skog.
    if (hk === 2 && ts !== 'L' && s.alder <= 12 && !planlagt(b, ['suppleringsplanting']) && !utfort(b, 'suppleringsplanting').length && (() => { const t = tetthet(b, { hk }); return t.klasse === 'b' && (t.kilde === 'registrert' || t.grunnlag === 'ungskog'); })()) {
      const pt = plantetall(ts, bo);
      legg(b, 'suppleringsplanting', iAar + 1, 1, `Suppleringsplanting – mindre tilfredsstillende tetthet (II b), minst ${pt.min} planter/daa`, `For få trær til å utnytte markas produksjonsevne. Forskriften § 7 krever minst ${pt.min} planter/daa for ${ts}${bo}. Suppler mens bestandet er ungt (under ca. 10–12 år) – senere blir de nye plantene skygget ut.`, ['forskrift'], { regel: 'supplering' });
    }

    // 3. Tynning (først 12–14 m, furu ev. andre gang 16–18 m)
    if (!planlagt(b, ['tynning', 'sluttavvirkning', 'lukkethogst']) && hk >= 2 && hk <= 4 && ts !== 'L') {
      // Karbon: tynning tar ut en fjerdedel av lageret og gir lite merproduksjon – bare på god bonitet.
      const egnet = Pb.karbon ? (ts === 'G' && bo >= 17) || (ts === 'F' && bo >= 14) : (ts === 'G' && bo >= 14) || (ts === 'F' && bo >= 11);
      const forste = !tynnet.length;
      const andre = ts === 'F' && tynnet.length === 1 && iAar - tynnet[0].aar >= 8;
      const fra = forste ? 12 : 16; const til = forste ? 14 : 18;
      if (egnet && (forste || andre)) {
        let om = h >= fra ? 0 : null;
        if (om === null) for (let k = 1; k <= 30; k++) if (hoydeOm(b, k) >= fra) { om = k; break; }
        const hDa = om != null ? hoydeOm(b, om) : 0;
        // All tynning før ca. 18 m overhøyde i gran og 20 m i furu – senere øker stormfaren og gevinsten blir liten.
        const forSent = overhoyde(h) > sisteTynningHo(ts) || (forste && h > 16);
        if (om != null && !forSent && hDa <= til + 2 && (b.treantall == null || b.treantall > 100)) {
          const volDa = s.volumDaa * (1 + 0.03 * om);
          const uttakDaa = volDa * hogstAndel('tynning', inn);
          if (uttakDaa >= 3) {
            const netto = uttakDaa * (b.areal || 0) * hogstNettoPerM3('tynning', b, inn);
            // Marka: tynning som skulle vært gjort, spres over de tre første årene (jevnere drift og færre søknader på én gang).
            if (P.marka && om === 0) om = (tynningSpredt++) % 3;
            legg(b, 'tynning', iAar + om, om === 0 ? 1 : 2, `${forste ? 'Første' : 'Andre'}gangstynning ved ${fra}–${til} m (ca. ${Math.round(uttakDaa * (b.areal || 0))} m³)`, `Overhøyde om lag ${hDa.toFixed(0)} m i ${iAar + om}. ${forste ? `Første tynning bør skje senest ved ${forsteTynningSenest(ts, bo)} m overhøyde. ` : ''}Tynning tar ut ${Math.round(hogstAndel('tynning', inn) * 100)} % (maks ${Math.round(maksUttak(forste) * 100)} % av grunnflata for stabilitet) og gir grovere, mer verdifulle trær. Anslått netto ${kr(netto)}.${ts === 'G' ? ` ${ROTSTOP_TEKST}` : ''}`, ['tynning', 'storm'], { regel: 'tynning' });
          }
        }
      }
    }

    // 3b. Marka-prinsippet: hogst skogeieren selv har lagt inn (planlagt, ikke fra motoren): foryngelse etterpå, søknad i Marka og
    // videre drift av resten av bestandet når bare en del skal hogges (tiltaksareal mindre enn bestandet).
    // Gjelder bare når prinsippet «Marka og friluftsliv» er valgt.
    const egen = prinsipp === 'marka' && (b.tiltak || []).filter((t) => t.type === 'sluttavvirkning' && t.status !== 'utfort' && t.kilde !== 'motor' && t.aar >= iAar).sort((a, c) => a.aar - c.aar)[0];
    let restDaa = 0;
    if (egen) {
      const delDaa = egen.arealDaa > 0 && egen.arealDaa < (b.areal || 0) - 0.05 ? egen.arealDaa : null;
      egneHogster.push({ b, t: egen });
      if (!planlagt(b, ['planting', 'markberedning', 'suppleringsplanting'])) {
        const form = egen.hogstform === 'frotre' ? 'frotre' : ts === 'L' && bo < 17 ? 'flate-naturlig' : 'flate';
        const fra = ut.length;
        foryngelseKjede(b, egen.aar, form);
        for (const f of ut.slice(fra)) { if (delDaa) f.arealDaa = Math.round(delDaa * 10) / 10; f.begrunnelse = `Etter hogsten du har lagt inn i ${egen.aar}${delDaa ? ` (${String(Math.round(delDaa * 10) / 10).replace('.', ',')} daa)` : ''}. ${f.begrunnelse}`; f.etterEgenHogst = egen.id || true; }
      }
      const andre = (b.tiltak || []).some((t) => t !== egen && t.status !== 'utfort' && ['sluttavvirkning', 'lukkethogst'].includes(t.type));
      if (delDaa && !andre) restDaa = Math.round(((b.areal || 0) - delDaa) * 100) / 100;
    }

    // 4. Sluttavvirkning eller lukket hogst (for resten av bestandet når skogeieren har lagt inn hogst av en del)
    if ((!planlagt(b, ['sluttavvirkning', 'lukkethogst']) || restDaa >= 1) && hk >= 3 && s.volumDaa >= 5) {
      let opt;
      try { opt = bestandsverdi(b, inn, vInn, { iAar }); } catch { opt = null; }
      const nedreAar = iAar + Math.max(0, Math.ceil((pefcAlder(bo)?.nedre ?? min) - s.alder));
      let maalAar = Math.max(opt?.hogstAar ?? iAar + Math.max(0, min - s.alder), nedreAar) + Pb.forlengelse;
      if (storm && s.alder >= (pefcAlder(bo)?.nedre ?? min)) maalAar = Math.min(maalAar, iAar + 2);
      // Gran (og furu) bør være hogd senest ved yngste alder for hogstklasse V + 10 %. Råten gran (≥ 35 %) og skog med
      // svekket helse (kontroll fra satellitt) bør hogges tidlig – råten gran kan vurderes alt i hogstklasse IV.
      const hk5 = laavesteHogstalder(b, inn);
      const grenser = hkGrenser(b, inn);
      const overholdt = ts !== 'L' && overholdtGran({ ...b, treslag: 'G' }, hk5, s.alder);
      const raate = raateAndel(b);
      const raaten = ts === 'G' && raate != null && raate >= RAATE_SKIFTE && grenser?.IV && s.alder >= grenser.IV;
      const svekket = (b.tiltak || []).some((t) => t.kilde === 'satellitt' && t.status !== 'utfort') && s.alder >= (grenser?.IV ?? min);
      const tidlig = overholdt ? 'overholdt' : raaten ? 'raate' : svekket ? 'svekket' : null;
      if (tidlig) maalAar = Math.min(maalAar, iAar + (tidlig === 'svekket' ? 2 : 1));
      if (restDaa) maalAar = Math.max(maalAar, egen.aar + 1);
      if (maalAar <= slutt) hogstKandidater.push({ b, maalAar, s, opt, risiko: r, tidlig, raate, ...(restDaa ? { rest: restDaa, etterEgen: egen.aar } : {}) });
      else if (Pb.karbon) gjodsling(b, iAar + 1);
    }
  }

  // Bærekraft: hogstvolum fordeles slik at hver femårsperiode holder seg innenfor tilveksten × faktor.
  const tilvekst = S.bestand.reduce((x, b) => x + arligTilvekstDaa(b) * (b.areal || 0), 0);
  // Marka: jevn avvirkning år for år (ett års perioder), ellers femårsperioder.
  const PL = P.marka ? 1 : 5;
  const tak = Math.max(1, tilvekst * PL * P.hogstFaktor);
  const periodeVolum = new Map();
  const periode = (aar) => Math.floor((aar - iAar) / PL);
  hogstKandidater.sort((a, c) => a.maalAar - c.maalAar || c.s.alder - a.s.alder);
  const markaB = (b) => MARKA.gjelder(S, b, prinsipp);
  const plasserte = [];
  for (const k of hogstKandidater) {
    const { b, s } = k;
    k.marka = markaB(b);
    k.valg = velgHogstform(S, b, k.risiko, prinsippFor(b), k.marka);
    const andel = k.valg.form === 'lukket' ? hogstAndel('lukkethogst', inn) : 1;
    let aar = k.maalAar;
    const vol = (a) => s.volumDaa * (1 + 0.015 * Math.max(0, a - iAar)) * (k.rest ?? b.areal ?? 0) * andel;
    if (balanser) {
      while (aar <= slutt && (periodeVolum.get(periode(aar)) || 0) + vol(aar) > tak && (periodeVolum.get(periode(aar)) || 0) > 0) aar += PL - ((aar - iAar) % PL);
      if (aar > slutt) continue;
      periodeVolum.set(periode(aar), (periodeVolum.get(periode(aar)) || 0) + vol(aar));
    }
    k.aar = aar; k.balansertAar = aar;
    plasserte.push(k);
  }

  // Markaforskriften § 3: flater (flatehogst og frøtrestilling) planlegges slik at ingen sammenhengende flate – hogd
  // areal pluss ungskog under 2 m – blir større enn 30/50 daa. Store bestand deles i flere flater over tid; kan en hogst
  // ikke legges innen 15 år etter planen (ungskogen på naboflata må nå 2 m først), blir den lukket hogst (som ikke omfattes av arealgrensa).
  const grense = MARKA.gjelderPlan(S, prinsipp) ? MARKA.flategrense(S) : null;
  const markaPlan = new Map();
  if (grense) {
    const flater = plasserte.filter((k) => k.marka && k.valg.form !== 'lukket');
    if (flater.length) {
      const nedre = (k) => iAar + Math.max(0, Math.ceil((pefcAlder(k.s.h40)?.nedre ?? 0) - k.s.alder));
      const res = planleggFlater(S, flater.map((k) => ({ b: k.b, aar: k.aar, nedreAar: nedre(k), tidlig: k.tidlig, areal: k.rest })), {
        iAar, slutt, grense: grense.daa,
        graf: naboGraf(S.bestand),
        hendelser: [...aapneNaa(S, { iAar, inn }), ...planlagteFlater(S, { iAar })],
        verdi: (b, a) => verdiVedAar(b, a, inn, vInn, { iAar }),
        flytteKost: Number(S.markaFlate?.flytteKost) || MARKA.MARKAFORSKRIFT.flytteKost,
        rente: vInn.rente,
      });
      for (const [id, p] of res.plan) markaPlan.set(id, p);
      for (const b of res.tilLukket) { const k = flater.find((x) => x.b === b); k.valg = { form: 'lukket', tekst: `Lukket hogst valgt: en flatehogst her ville gitt en sammenhengende flate over ${grense.daa} daa med naboflater og ungskog i mer enn 15 år framover (markaforskriften § 3). Lukket hogst omfattes ikke av arealgrensa.` }; k.tilLukket = true; }
    }
  }

  for (const k of plasserte) {
    const { b, s, opt } = k; const ts = b.treslag || 'G'; const bo = s.h40;
    const valg = k.valg;
    const andel = valg.form === 'lukket' ? hogstAndel('lukkethogst', inn) : 1;
    const vol = (a) => s.volumDaa * (1 + 0.015 * Math.max(0, a - iAar)) * (k.rest ?? b.areal ?? 0) * andel;
    const mp = markaPlan.get(b.id);
    const aar = mp ? mp.deler[0].aar : k.aar;
    const m3 = vol(aar);
    if (aar - iAar >= 8) gjodsling(b, aar - 10);
    const utsatt = k.balansertAar > k.maalAar ? ` Utsatt fra ${k.maalAar} for jevn avvirkning innenfor tilveksten.` : '';
    const markaTekst = !mp ? '' : `${mp.utsatt > 0 ? ` Markaforskriften § 3: utsatt ${mp.utsatt} år (fra ${k.balansertAar}) så flata ikke blir større enn ${grense.daa} daa sammen med naboflater og ungskog under 2 m.` : ` Flata holder seg innenfor ${grense.daa} daa (markaforskriften § 3) sammen med naboflater og ungskog under 2 m.`}${mp.samdrift.length && mp.gevinst ? ` Hogges sammen med nabobestand (samdrift) – sparer en flytting av maskinene, anslått gevinst ${kr(mp.gevinst)} i nåverdi.` : mp.samdrift.length ? ' Nabobestand hogges samtidig (samdrift).' : ''}`;
    const tidligTekst = {
      overholdt: ` Bestandet er eldre enn yngste alder for hogstklasse V + 10 %. ${ts === 'G' ? 'Gammel gran får mer råte, også i neste omløp, og står dårlig mot vind' : 'Furu kan stå lenger der trærne vokser inn i bedre betalte sortiment, men tynning av så gammel furu lønner seg sjelden'}.`,
      raate: ` ${k.raate} % råte i grana – råten gran bør hogges tidlig, gjerne alt i hogstklasse IV, før verdien faller mer.`,
      svekket: ' Satellittbildene viser svekket skog her – bestand med dårlig sunnhet bør prioriteres for hogst.',
    }[k.tidlig] || '';
    const raatefri = ts === 'G' && (k.raate === 0 || /råtefri|uten råte|ingen råte/i.test(b.merknad || ''));
    const vinterTekst = raatefri ? ' Grana er råtefri – hogg om vinteren, så smitter ikke råten inn i stubbene.' : '';
    const okonomi = opt ? ` Økonomisk optimalt hogstår er ${opt.hogstAar} (alder ${opt.alderVedHogst}) med ${vInn.rente} % rente.` : '';
    const Pk = PRINSIPPER[prinsippFor(b)];
    const karbonTekst = Pk.karbon && aar > k.maalAar - Pk.forlengelse ? ` Karbon: hogsten er lagt minst ${Pk.forlengelse} år etter økonomisk optimum for å bygge karbonlager${k.risiko?.storm?.nivaa?.id === 'hoy' ? ', men framskyndet fordi stormrisikoen er høy (tap må dekkes fra bufferen)' : ''}.` : '';
    if (valg.form === 'lukket') {
      const netto = m3 * hogstNettoPerM3('lukkethogst', b, inn);
      legg(b, 'lukkethogst', aar, aar <= iAar + 2 ? 1 : 2, `Lukket hogst (plukk-/gruppehogst), uttak ca. ${Math.round(andel * 100)} % – ca. ${Math.round(m3)} m³`, `${valg.tekst} Mer enn 15 trær/daa står igjen, åpninger under 2 daa, og ny generasjon kommer naturlig. Anslått netto ${kr(netto)} (inkl. ${inn.lukketTillegg ?? 40} kr/m³ høyere driftskostnad).${okonomi}${karbonTekst}${utsatt}`, Pk.karbon ? ['lukket', 'lukketDef', 'pefc', 'okonomi', 'karbonOmlop'] : ['lukket', 'lukketDef', 'pefc', 'okonomi'], { regel: 'lukket', hogstform: 'selektiv', uttak: andel, ...(k.rest ? { arealDaa: Math.round(k.rest * 10) / 10 } : {}) });
      for (let n = aar + 15; n <= slutt; n += 15) legg(b, 'lukkethogst', n, 3, `Nytt lukket hogstinngrep (ca. ${Math.round(andel * 100)} %)`, 'Lukket hogst gjentas med 15–20 års mellomrom mens skogen holdes kontinuerlig dekket.', ['lukket', 'lukketDef'], { regel: 'lukket-gjentak', hogstform: 'selektiv', uttak: andel, ...(k.rest ? { arealDaa: Math.round(k.rest * 10) / 10 } : {}) });
    } else {
      const formTekst = valg.form === 'frotre' ? 'frøtrestilling (5–10 frøtrær/daa)' : 'flatehogst';
      const delListe = mp && mp.n > 1 ? mp.deler : [null];
      for (const del of delListe) {
        const aarD = del ? del.aar : aar;
        const m3d = vol(aarD) * (del ? del.daa / (k.rest || b.areal || 1) : 1);
        const nettoD = m3d * hogstNettoPerM3('sluttavvirkning', b, inn);
        legg(b, 'sluttavvirkning', aarD, aarD <= iAar + 2 ? 1 : 2, `Sluttavvirkning – ${formTekst}${k.rest ? ` av resten av bestandet` : ''}${del ? ` – flate ${del.nr} av ${del.av} (ca. ${String(Math.round(del.daa * 10) / 10).replace('.', ',')} daa)` : k.rest ? ` (ca. ${String(Math.round(k.rest * 10) / 10).replace('.', ',')} daa)` : ''}, ca. ${Math.round(m3d)} m³`, `${valg.tekst} Alder ${Math.round(s.alder)} år, laveste hogstalder etter PEFC er ${pefcAlder(bo)?.nedre ?? '–'} år. Anslått netto ${kr(nettoD)}. Behold minst 10 livsløpstrær/daa og kantsoner mot vann (PEFC).${tidligTekst}${vinterTekst} Sett av nok skogfond til ny skog – normalt minst ${SKOGFOND_MIN_DAA.toLocaleString('nb-NO')} kr/daa ved flatehogst.${okonomi}${karbonTekst}${utsatt}${markaTekst}${k.rest ? ` Du har lagt inn hogst av en del av bestandet i ${k.etterEgen}; dette er videre drift av resten${grense ? ', som tas når flata ikke blir for stor sammen med den første delen' : ''}.` : ''}${del ? ` ${k.rest ? 'Resten' : 'Bestandet'} er større enn ${grense.daa} daa og deles i ${del.av} flater som hogges etter hverandre når ungskogen på forrige flate har nådd 2 m.` : ''}`, Pk.karbon ? ['okonomi', 'pefc', 'karbonOmlop'] : ['okonomi', 'pefc'], { regel: 'sluttavvirkning', hogstform: valg.form === 'frotre' ? 'frotre' : 'flatehogst', ...(k.tidlig ? { tidlig: k.tidlig } : {}), ...(del || k.rest ? { arealDaa: Math.round((del ? del.daa : k.rest) * 10) / 10 } : {}) });
        const fra = ut.length;
        foryngelseKjede(b, aarD, valg.form);
        if (del || k.rest) for (const f of ut.slice(fra)) f.arealDaa = Math.round((del ? del.daa : k.rest) * 10) / 10;
      }
    }
  }
  // Marka: tilpass tekstene og legg inn søknad til kommunen før hver hogst (markaforskriften §§ 4–7).
  const soknader = [];
  for (const f of ut) {
    if (!markaB(f.b)) continue;
    const kilde = () => { if (!f.kilder.includes('markaforskrift')) f.kilder = [...f.kilder, 'markaforskrift']; };
    if (f.type === 'markberedning') { f.begrunnelse = `${f.begrunnelse} ${MARKA.TEKST.markberedning}`; kilde(); }
    if (f.type === 'planting' || f.type === 'suppleringsplanting') { f.begrunnelse = `${f.begrunnelse.replace('bruk behandlede eller skjermede planter mot snutebiller', 'bruk mekanisk beskyttede planter mot snutebiller')} ${MARKA.TEKST.planting}`; kilde(); }
    if (['sluttavvirkning', 'lukkethogst', 'tynning'].includes(f.type)) {
      f.begrunnelse = `${f.begrunnelse} ${MARKA.TEKST.drift}`; f.marka = true; kilde();
      if (f.aar >= iAar + 10) continue; // søknaden er gyldig i 2 år – søknader på lang sikt legges inn når planen rulleres
      soknader.push({ b: f.b, type: 'annet', aar: Math.max(iAar, f.aar - 1), prioritet: 1, kommentar: `Søk kommunen om godkjenning av ${TILTAKSTYPER[f.type]?.navn?.toLowerCase() || f.type} ${f.aar} (markaforskriften § 7)`, begrunnelse: MARKA.TEKST.soknad, kilder: ['markaforskrift'], periode: f.periode, regel: 'marka-soknad', soknadFor: f.aar });
    }
  }
  for (const { b, t } of egneHogster) {
    if (!markaB(b) || t.aar >= iAar + 10) continue;
    if ((b.tiltak || []).some((x) => x.status !== 'utfort' && x.type === 'annet' && /søk|søknad/i.test(x.kommentar || ''))) continue;
    soknader.push({ b, type: 'annet', aar: Math.max(iAar, t.aar - 1), prioritet: 1, kommentar: `Søk kommunen om godkjenning av hogsten ${t.aar}${t.arealDaa ? ` (${String(t.arealDaa).replace('.', ',')} daa)` : ''} (markaforskriften § 7)`, begrunnelse: MARKA.TEKST.soknad, kilder: ['markaforskrift'], periode: t.aar < iAar + 10 ? 'kort' : 'lang', regel: 'marka-soknad', soknadFor: t.aar });
  }
  ut.push(...soknader);
  return ut.sort((a, c) => a.aar - c.aar || a.prioritet - c.prioritet);
}

// Oppsummering av et sett forslag.
export function oppsummer(forslag, S) {
  const inn = { ...STANDARD_INNSTILLINGER, ...S.innstillinger };
  const perType = {}; let kort = 0; let lang = 0; let kost = 0;
  for (const f of forslag) {
    perType[f.type] = (perType[f.type] || 0) + 1;
    if (f.periode === 'kort') kort++; else lang++;
    if (!['sluttavvirkning', 'tynning', 'lukkethogst'].includes(f.type)) kost += tiltakKostnad(f.type, f.b.areal || 0, inn);
  }
  return { antall: forslag.length, kort, lang, perType, kost, tekst: Object.entries(perType).map(([t, n]) => `${n} ${(TILTAKSTYPER[t]?.navn || t).toLowerCase()}`).join(', ') };
}

// ---------- endringer på bestand ----------
// Signatur over det som påvirker tiltakene. Når den endres etter at motoren har kjørt, foreslås nye tiltak.
export function signatur(b) {
  const s = startTilstand(b);
  return JSON.stringify([b.treslag, b.bonitet, Math.round(s.alder / 3), Math.round(s.volumDaa), b.ungskog?.treantallFor ?? b.treantall, b.hoyde ? Math.round(b.hoyde) : null, b.hogstklasse, Math.round((b.areal || 0) * 2), !!b.miljo,
    (b.tiltak || []).filter((t) => t.status === 'utfort').map((t) => `${t.type}:${t.aar}`).sort().join(','), ...(b.tetthetsklasse ? [b.tetthetsklasse] : []), ...(b.raate != null ? [`raate:${b.raate}`] : [])]);
}
export function merkKjort(b, prinsipp) { b.motor = { signatur: signatur(b), kjort: new Date().toISOString().slice(0, 10), prinsipp, versjon: MOTOR_VERSJON }; }

// Bestand som er endret siden motoren sist kjørte, med forslag til nye tiltak og tiltak som ikke lenger passer.
export function endringer(S, { iAar = new Date().getFullYear(), bestandIder = null } = {}) {
  if (!S.motor) return [];
  const endret = S.bestand.filter((b) => (!bestandIder || bestandIder.includes(b.id)) && (!b.motor || b.motor.signatur !== signatur(b)));
  if (!endret.length) return [];
  const prinsipp = S.motor.prinsipp || 'balansert';
  // Kjør motoren uten de automatiske tiltakene som fortsatt er planlagt, så de kan sammenlignes.
  const kopi = { ...S, bestand: S.bestand.map((b) => (endret.includes(b) ? { ...b, tiltak: (b.tiltak || []).filter((t) => !(t.kilde === 'motor' && t.status !== 'utfort')) } : b)) };
  const forslag = genererTiltak(kopi, { iAar, horisont: S.motor.horisont || 30, prinsipp, bestandIder: endret.map((b) => b.id), balanser: false });
  return endret.map((b) => {
    const nye = forslag.filter((f) => f.b.id === b.id).map((f) => ({ ...f, b }));
    const gamle = (b.tiltak || []).filter((t) => t.kilde === 'motor' && t.status !== 'utfort');
    const leggTil = nye.filter((f) => !gamle.some((t) => t.type === f.type && Math.abs(t.aar - f.aar) <= 2));
    const fjern = gamle.filter((t) => !nye.some((f) => f.type === t.type && Math.abs(t.aar - f.aar) <= 2));
    return { b, leggTil, fjern, ny: !b.motor };
  }).filter((x) => x.leggTil.length || x.fjern.length || x.ny);
}

// Gjør et forslag om til et tiltak i planen.
export function tilTiltak(f) {
  const { b, periode, begrunnelse, kilder, regel, ...rest } = f;
  return { ...rest, id: nyId('t'), status: 'planlagt', kilde: 'motor', motor: { regel, periode, begrunnelse, kilder } };
}

// Legger motorens tiltak direkte inn i planen (brukes når planen lages). erstatt: fjern tidligere automatiske,
// planlagte tiltak først. Manuelle tiltak beholdes alltid.
export function anvend(S, { iAar = new Date().getFullYear(), horisont = 30, prinsipp = 'balansert', erstatt = true } = {}) {
  if (erstatt) for (const b of S.bestand) b.tiltak = (b.tiltak || []).filter((t) => !(t.kilde === 'motor' && t.status !== 'utfort'));
  const forslag = genererTiltak(S, { iAar, horisont, prinsipp });
  for (const f of forslag) f.b.tiltak.push(tilTiltak(f));
  for (const b of S.bestand) merkKjort(b, prinsipp);
  S.motor = { prinsipp, horisont, kjort: new Date().toISOString().slice(0, 10), versjon: MOTOR_VERSJON };
  return oppsummer(forslag, S);
}

// Oppdaterer ett bestand etter endring: fjerner automatiske tiltak som ikke lenger passer og legger inn nye.
export function oppdaterBestand(S, e) {
  e.b.tiltak = (e.b.tiltak || []).filter((t) => !e.fjern.includes(t));
  for (const f of e.leggTil) e.b.tiltak.push(tilTiltak(f));
  merkKjort(e.b, S.motor?.prinsipp || 'balansert');
}
