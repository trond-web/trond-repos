// Fagmodell: normalisering av bestandsdata, hogstmodenhet, tilvekst/framskriving, økonomi og tiltaksforslag.
// Modellene er forenklede og ment for planlegging – alle satser kan justeres under Innstillinger.
import { tolkVegetasjon } from './vegetasjon.js';

export const TRESLAG = { G: 'Gran', F: 'Furu', L: 'Lauv' };
export const HOGSTKLASSER = [1, 2, 3, 4, 5];
// Tiltak som tar ut tømmer.
export const HOGSTTYPER = ['sluttavvirkning', 'tynning', 'lukkethogst'];
// Andel av stående volum som tas ut, og netto per m³, for hver hogsttype.
export function hogstAndel(type, inn = STANDARD_INNSTILLINGER, t = null) {
  if (type === 'tynning') return t?.uttak ?? inn.tynningUttak ?? 0.25;
  if (type === 'lukkethogst') return t?.uttak ?? inn.lukketUttak ?? 0.35;
  return 1;
}
export function hogstNettoPerM3(type, treslag, inn = STANDARD_INNSTILLINGER) {
  if (type === 'tynning') return rotnettoPerM3(treslag, inn, true);
  if (type === 'lukkethogst') return rotnettoPerM3(treslag, inn) - (inn.lukketTillegg ?? 40);
  return rotnettoPerM3(treslag, inn);
}
export const HK_NAVN = { 1: 'I – Skogfornyelse', 2: 'II – Ungskog', 3: 'III – Yngre produksjonsskog', 4: 'IV – Eldre produksjonsskog', 5: 'V – Hogstmoden skog' };
export const HK_ROMERTALL = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
export const BONITETER = [6, 8, 11, 14, 17, 20, 23, 26];

export const TILTAKSTYPER = {
  sluttavvirkning: { navn: 'Sluttavvirkning', gruppe: 'hogst' },
  tynning: { navn: 'Tynning', gruppe: 'hogst' },
  lukkethogst: { navn: 'Lukket hogst', gruppe: 'hogst' },
  planting: { navn: 'Planting', gruppe: 'kultur' },
  suppleringsplanting: { navn: 'Suppleringsplanting', gruppe: 'kultur' },
  markberedning: { navn: 'Markberedning', gruppe: 'kultur' },
  ungskogpleie: { navn: 'Ungskogpleie', gruppe: 'kultur' },
  stammekvisting: { navn: 'Stammekvisting', gruppe: 'kultur' },
  gjodsling: { navn: 'Gjødsling', gruppe: 'kultur' },
  groftrensk: { navn: 'Grøfterensk', gruppe: 'annet' },
  vei: { navn: 'Vei/driftsvei', gruppe: 'annet' },
  miljo: { navn: 'Miljøtiltak/nøkkelbiotop', gruppe: 'annet' },
  annet: { navn: 'Annet', gruppe: 'annet' },
};

export const STANDARD_INNSTILLINGER = {
  pris: { G: 620, F: 570, L: 430 },            // kr/m³ snittpris tømmer+massevirke (kalibreres mot SSB når planen lages)
  drift: { G: 180, F: 185, L: 200 },           // kr/m³ hogst og utkjøring, sluttavvirkning
  driftTynning: 280,                           // kr/m³ i tynning
  tynningUttak: 0.25,                          // andel av volum som tas ut i tynning
  lukketUttak: 0.35,                           // andel av volum som tas ut per inngrep i lukket hogst (plukk-/skjermhogst)
  lukketTillegg: 40,                           // ekstra driftskostnad kr/m³ ved lukket hogst (selektiv hogst mellom gjenstående trær)
  kostPerDaa: { planting: 1900, suppleringsplanting: 800, markberedning: 450, ungskogpleie: 650, stammekvisting: 900, gjodsling: 600, groftrensk: 300 },
  skogfondProsent: 15,                         // 4–40 % i henhold til skogfondsordningen
  co2PerM3: 1.4,
  hogstFordelingAar: 10,                       // spre foreslått sluttavvirkning over så mange år (1 = alt nå)                               // tonn CO₂ per m³ stammetilvekst inkl. greiner/røtter (grovt)
  // Alder for når bestandet regnes som hogstmodent, etter bonitet (H40). Fra Norsk PEFC Skogstandard (PEFC N 02:2022,
  // kravpunkt 15): gran og furu bruker «vanlig omløpstid», lauv bruker «nedre aldersgrense for hogst». Ingen verdier
  // er lavere enn PEFCs nedre aldersgrense (45–95 år), så appen foreslår aldri sluttavvirkning som bryter standarden.
  hogstalder: {
    G: { 6: 120, 8: 110, 11: 100, 14: 90, 17: 80, 20: 70, 23: 60, 26: 60 },
    F: { 6: 120, 8: 110, 11: 100, 14: 90, 17: 80, 20: 70, 23: 60, 26: 60 },
    L: { 6: 95, 8: 85, 11: 80, 14: 70, 17: 60, 20: 50, 23: 45, 26: 45 },
  },
};

// Treslagsfordeling (andel av volumet) som brøker { G, F, L } med sum 1. Tar prosent (0–100) eller brøk (0–1).
// Gir null når ingen andeler er oppgitt.
export function treslagAndel(a) {
  const v = Object.fromEntries(['G', 'F', 'L'].map((k) => [k, Number.isFinite(a?.[k]) && a[k] > 0 ? a[k] : 0]));
  const sum = v.G + v.F + v.L; if (!(sum > 0)) return null;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Math.round((x / sum) * 1000) / 1000]));
}
// SR16-skogtypen omregnet til omtrentlig treslagsfordeling (brukes når planen lages fra SR16).
export const SR16_ANDEL = { 1: { G: 1 }, 2: { F: 1 }, 3: { G: 0.5, F: 0.5 }, 4: { G: 0.25, F: 0.25, L: 0.5 }, 5: { L: 1 } };
// SR16 treslagskode: 1 grandominert, 2 furudominert, 3 barblanding, 4 blanding (bar/lauv), 5 lauvdominert.
export const SR16_TRESLAG_TEKST = { 1: 'grandominert', 2: 'furudominert', 3: 'barblanding', 4: 'blanding', 5: 'lauvdominert' };
// Gir G/F/L. Bruker andel per treslag når den finnes (størst andel vinner), ellers koden.
export function treslagFraSR16(kode, andel = null) {
  if (andel) {
    const best = Object.entries(andel).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] > 0) return best[0];
  }
  return { 1: 'G', 2: 'F', 3: 'G', 4: 'L', 5: 'L' }[parseInt(kode, 10)] || null;
}

// ---------- Normalisering av importerte attributter ----------

const FELT = {
  // SP_-navnene er fra SOSI-standarden «Skogbruksplan – bestand» (planfirmaenes eksport).
  nr: ['BESTANDNR', 'BESTAND_NR', 'BESTANDSNR', 'BESTNR', 'BEST_NR', 'BESTAND', 'NR', 'BESTANDSNUMMER', 'SP_BESTNR', 'ID'],
  teig: ['TEIG', 'TEIGNR', 'TEIG_NR', 'SP_TEIGNR'],
  areal: ['AREAL_DAA', 'AREALDAA', 'PRODUKTIVT_AREAL', 'PROD_AREAL', 'AREAL', 'DAA', 'DEKAR', 'SP_BAREAL'],
  treslag: ['TRESLAG', 'HOVEDTRESLAG', 'TRESL', 'TRESLAG_KODE', 'TSL', 'TRESLAGSKODE', 'SP_ABONTRE'],
  bonitet: ['BONITET', 'BON', 'H40', 'SI', 'BONITET_H40', 'SITEINDEX', 'SP_AGJBON'],
  hogstklasse: ['HOGSTKLASSE', 'HKL', 'HK', 'HOGSTKL', 'SP_HKL'],
  tetthet: ['TETTHETSKLASSE', 'TETTHETKLASSE', 'TETTHET', 'TETTHET_KLASSE'],
  alder: ['ALDER', 'BESTANDSALDER', 'ALDER_TOT', 'TOTALALDER', 'ALDER_BRH', 'SP_ALDER'],
  volumDaa: ['VOLUM_DAA', 'M3_DAA', 'VOLUM_PR_DAA', 'VOLDAA', 'M3DAA', 'VOLUM_PER_DAA', 'SP_AVOLPRDA', 'SP_BVOLPRDA'],
  volum: ['VOLUM', 'VOLUM_TOTAL', 'TOTALVOLUM', 'M3', 'VOL', 'VOLUM_M3', 'TOT_VOLUM', 'SP_AVOLTOT'],
  treantall: ['TREANTALL', 'TREANTALL_DAA', 'TREANT_DAA', 'TRE_DAA', 'STAMMETALL', 'N_DAA'],
  raate: ['RAATE', 'RÅTE', 'RATE_PST', 'RAATE_PST', 'ROTRAATE', 'RÅTEANDEL'],
  hoyde: ['MIDDELHOYDE', 'HOYDE', 'HL', 'LOREYS_HOYDE', 'MHOYDE', 'SP_HOYDE', 'SP_BMIDHO'],
  // Ungskog (hogstklasse II)
  treantallFor: ['TREANTALL_FOR', 'TREANTALL_FOR_REGULERING', 'TRE_FOR_REG', 'SP_TREFREG'],
  treantallEtter: ['TREANTALL_ETTER', 'TREANTALL_ETTER_REGULERING', 'TRE_ETTER_REG', 'SP_TREEREG'],
  hoydeBar: ['HOYDE_BAR', 'BARHOYDE', 'SP_HBAR'],
  hoydeLauv: ['HOYDE_LAUV', 'LAUVHOYDE', 'SP_HLAUV'],
  gran: ['GRAN_PST', 'GRAN_PROSENT', 'ANDEL_GRAN', 'PST_GRAN'],
  furu: ['FURU_PST', 'FURU_PROSENT', 'ANDEL_FURU', 'PST_FURU'],
  lauv: ['LAUV_PST', 'LAUV_PROSENT', 'ANDEL_LAUV', 'PST_LAUV'],
  tiltak: ['TILTAK', 'TILTAK1', 'TILTAKSKODE', 'FORESLATT_TILTAK', 'TILTAKSTYPE'],
  tiltakAar: ['TILTAK_AAR', 'TILTAKAAR', 'TILTAKSAAR', 'AAR_TILTAK', 'TILTAK1_AAR', 'SP_AAR'],
  merknad: ['MERKNAD', 'KOMMENTAR', 'BESKRIVELSE', 'NOTAT', 'NOTE'],
  miljo: ['MILJOFIGUR', 'NOKKELBIOTOP', 'MIS', 'MILJO'],
  vegetasjon: ['VEGETASJONSTYPE', 'VEGETASJON', 'VEGTYPE', 'VEG_TYPE', 'VEGETASJONSKODE', 'SKOGTYPE'],
  // Året dataene gjelder for (takst, registrering eller måling). Skrives fram til i år ved import.
  takstAar: ['TAKSTAAR', 'TAKST_AAR', 'TAKSTÅR', 'REGAAR', 'REG_AAR', 'REGAAR_KORR', 'REGISTRERINGSAAR', 'TAKSERINGSAAR', 'MAALEAAR', 'SP_REGAAR', 'SP_TAKSTAAR', 'DATAFANGSTDATO'],
};

export function normaliserNokkel(k) {
  return String(k).toUpperCase()
    .replace(/Æ/g, 'AE').replace(/Ø/g, 'O').replace(/Å/g, 'AA')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function tall(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function tolkTreslag(v) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().toUpperCase();
  if (['1', 'G', 'GRAN', 'GR'].includes(s) || s.startsWith('GRAN')) return 'G';
  if (['2', 'F', 'FURU', 'FU'].includes(s) || s.startsWith('FURU')) return 'F';
  if (['3', '4', 'L', 'LAUV', 'LAUVTRE', 'BJORK', 'BJØRK', 'B'].includes(s) || s.startsWith('LAUV') || s.startsWith('BJ')) return 'L';
  if (/^[GFL]\d+$/.test(s)) return s[0];
  return null;
}

export function tolkBonitet(v) {
  if (v === null || v === undefined || v === '') return { h40: null, treslag: null };
  const s = String(v).trim().toUpperCase();
  const m = s.match(/^([GFLB])\s*(\d+)$/);
  if (m) return { h40: Number(m[2]), treslag: m[1] === 'B' ? 'L' : m[1] };
  const n = tall(s);
  return { h40: n, treslag: null };
}

// Hogstklasse fra «4», «IV», «2A», «II b», «2 B» eller SOSI-koden SP_HKL (11, 12, 21 … 52: klasse og a/b).
export function tolkHogstklasse(v) {
  if (v === null || v === undefined || v === '') return null;
  const t = String(v).trim().toUpperCase();
  const sosi = t.match(/^([1-5])([12])$/); if (sosi) return Number(sosi[1]);
  const s = t.replace(/[\s.-]*[AB]$/, '').replace(/[^IVX0-9]/g, '');
  const rom = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
  if (rom[s]) return rom[s];
  const n = parseInt(s, 10);
  return n >= 1 && n <= 5 ? n : null;
}

// Tetthetsklasse a/b fra «a», «B», «2A», «II b» eller SOSI-koden (21 = a, 22 = b). a = tilfredsstillende tetthet
// (i HK I: tilfredsstillende ryddet), b = mindre tilfredsstillende.
export function tolkTetthet(v) {
  if (v === null || v === undefined || v === '') return null;
  const t = String(v).trim().toUpperCase();
  const sosi = t.match(/^[1-5]([12])$/); if (sosi) return sosi[1] === '1' ? 'a' : 'b';
  const m = t.match(/(?:^|[\dIVX\s.-])([AB])$/); if (m) return m[1].toLowerCase();
  if (/^TILFREDS/.test(t)) return 'a';
  if (/^(MINDRE|IKKE)/.test(t)) return 'b';
  return null;
}

export function tolkTiltak(v) {
  if (!v) return null;
  const s = normaliserNokkel(v);
  if (/SLUTT|FLATE|AVVIRK|SNAUHOGST/.test(s)) return 'sluttavvirkning';
  if (/TYNN/.test(s)) return 'tynning';
  if (/SUPPL/.test(s)) return 'suppleringsplanting';
  if (/PLANT/.test(s)) return 'planting';
  if (/MARKB/.test(s)) return 'markberedning';
  if (/UNGSKOG|RYDD|PLEIE/.test(s)) return 'ungskogpleie';
  if (/KVIST/.test(s)) return 'stammekvisting';
  if (/GJOD/.test(s)) return 'gjodsling';
  if (/GROFT/.test(s)) return 'groftrensk';
  if (/VEI/.test(s)) return 'vei';
  return 'annet';
}

let teller = 0;
export function nyId(prefiks = 'b') {
  teller += 1;
  return `${prefiks}${Date.now().toString(36)}${teller.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// Gjør om et vilkårlig attributtsett til et bestandsobjekt. arealGeom er areal fra geometri i daa.
// Årstall fra et felt: 2015, «2015-06-01», «20150601» eller «registrert 2015». Bare 1950 – i år godtas.
export function tolkAar(v, iAar = new Date().getFullYear()) {
  if (v === null || v === undefined || v === '') return null;
  const m = String(v).match(/(19[5-9]\d|20\d\d)/); const a = m ? Number(m[1]) : null;
  return a && a <= iAar ? a : null;
}

export function normaliserBestand(props, geometri, arealGeomDaa, iAar = new Date().getFullYear()) {
  const p = {};
  for (const [k, v] of Object.entries(props || {})) p[normaliserNokkel(k)] = v;
  const hent = (felt) => {
    for (const k of FELT[felt]) if (p[k] !== undefined && p[k] !== null && p[k] !== '') return p[k];
    return null;
  };
  const brukt = new Set(Object.values(FELT).flat());

  const bon = tolkBonitet(hent('bonitet'));
  let treslag = tolkTreslag(hent('treslag')) || bon.treslag;
  if (!treslag) {
    const andel = { G: tall(hent('gran')) || 0, F: tall(hent('furu')) || 0, L: tall(hent('lauv')) || 0 };
    const max = Object.entries(andel).sort((a, b) => b[1] - a[1])[0];
    treslag = max[1] > 0 ? max[0] : 'G';
  }
  let areal = tall(hent('areal'));
  if (areal !== null && areal > 5000) areal /= 1000; // trolig m²
  if (areal === null || areal <= 0) areal = arealGeomDaa || 0;

  let volumDaa = tall(hent('volumDaa'));
  const volumTot = tall(hent('volum'));
  if (volumDaa === null && volumTot !== null && areal > 0) volumDaa = volumTot / areal;

  const tiltak = [];
  const tType = tolkTiltak(hent('tiltak'));
  if (tType) {
    tiltak.push({ id: nyId('t'), type: tType, aar: tall(hent('tiltakAar')) || iAar, status: 'planlagt', prioritet: 2, kommentar: String(hent('tiltak')) });
  }

  const ekstra = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (!brukt.has(normaliserNokkel(k)) && !k.startsWith('_') && v !== null && typeof v !== 'object') ekstra[k] = v;
  }

  return {
    id: nyId('b'),
    nr: String(hent('nr') ?? '').trim(),
    teig: hent('teig') !== null ? String(hent('teig')) : '',
    areal: runde(areal, 2),
    treslag,
    bonitet: bon.h40,
    hogstklasse: tolkHogstklasse(hent('hogstklasse')),
    tetthetsklasse: tolkTetthet(hent('tetthet')) || tolkTetthet(hent('hogstklasse')),
    alder: tall(hent('alder')),
    volumDaa: volumDaa !== null ? runde(volumDaa, 2) : null,
    treantall: tall(hent('treantall')),
    ...(() => { const r = tall(hent('raate')); return r != null && r >= 0 && r <= 100 ? { raate: r } : {}; })(),
    hoyde: tall(hent('hoyde')),
    miljo: Boolean(hent('miljo')) && !['0', 'NEI', 'N', 'FALSE'].includes(String(hent('miljo')).toUpperCase()),
    merknad: hent('merknad') ? String(hent('merknad')) : '',
    vegetasjon: tolkVegetasjon(hent('vegetasjon')),
    ...(() => { const a = treslagAndel({ G: tall(hent('gran')), F: tall(hent('furu')), L: tall(hent('lauv')) }); return a ? { treslagAndel: a } : {}; })(),
    ...(() => { const u = Object.fromEntries(['treantallFor', 'treantallEtter', 'hoydeBar', 'hoydeLauv'].map((k) => [k, tall(hent(k))]).filter(([, v]) => v !== null && v >= 0)); return Object.keys(u).length ? { ungskog: { ...u, kilde: 'import' } } : {}; })(),
    tiltak,
    ekstra,
    takstAar: tolkAar(hent('takstAar'), iAar) || iAar,
    geometri: geometri || null,
  };
}

export function runde(v, d = 0) {
  if (v === null || v === undefined || !Number.isFinite(v)) return v;
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

// ---------- Hogstmodenhet ----------

function naermesteBonitet(h40) {
  return BONITETER.reduce((a, b) => (Math.abs(b - h40) < Math.abs(a - h40) ? b : a));
}

export function laavesteHogstalder(b, inn = STANDARD_INNSTILLINGER) {
  if (!b.bonitet) return null;
  const tab = inn.hogstalder[b.treslag || 'G'] || inn.hogstalder.G;
  return tab[naermesteBonitet(b.bonitet)] ?? null;
}

// Nedre aldersgrense (totalalder) for hogstklasse III og IV etter treslag og bonitet (H40). Hogstklasse V starter ved
// laveste hogstalder (innstillingene). Kalibrert mot NIBIOs skogbruksplandata (2 905 takserte bestand, Flå 2009 og
// Nannestad): grensene skiller takstmennenes klasser best, og stemmer med Landsskogtakseringen (III fra 15–55 år etter
// bonitet; G20: III 20, IV 45, V 70 år). Gran og furu har samme grenser.
export const HK_GRENSER = {
  bar: { III: { 6: 55, 8: 45, 11: 35, 14: 30, 17: 25, 20: 20, 23: 15, 26: 15 }, IV: { 6: 85, 8: 75, 11: 70, 14: 60, 17: 55, 20: 45, 23: 40, 26: 35 } },
  L: { III: { 6: 40, 8: 35, 11: 30, 14: 25, 17: 20, 20: 15, 23: 15, 26: 10 }, IV: { 6: 65, 8: 60, 11: 55, 14: 45, 17: 40, 20: 30, 23: 30, 26: 25 } },
};
// Aldersgrensene for et bestand: { III, IV, V }.
export function hkGrenser(b, inn = STANDARD_INNSTILLINGER) {
  if (!b?.bonitet) return null;
  const t = HK_GRENSER[b.treslag === 'L' ? 'L' : 'bar']; const bon = naermesteBonitet(b.bonitet);
  return { III: t.III[bon], IV: t.IV[bon], V: laavesteHogstalder(b, inn) };
}

// Hogstklasse ut fra alder (brukes i framskriving og når HK mangler). grenser = hkGrenser(b); uten grenser brukes
// forholdstall av laveste hogstalder (0,3 og 0,65) som reserve.
// ---------- Hogstklasse I: skog under fornying ----------
// Hogstklasse I er areal som ennå ikke er tilfredsstillende forynget – uavhengig av alder. Et plantet (eller
// tilstrekkelig naturlig forynget) areal går over i hogstklasse II samme dag (SNL «hogstklasser», SOSI SP_HKL 11/12).
// Grensen er minste plantetall i forskriften om bærekraftig skogbruk § 7 (samme tall som tiltaksmotorens plantetall).
export function minForyngelse(treslag, bonitet) {
  const bo = bonitet || 11;
  if (treslag === 'L') return 100;
  if (treslag === 'F') return bo >= 17 ? 150 : bo >= 11 ? 100 : 50;
  return bo >= 20 ? 150 : bo >= 14 ? 100 : 50;
}
const sisteUtfort = (b, typer) => (b.tiltak || []).filter((t) => typer.includes(t.type) && t.status === 'utfort').map((t) => String(t.utfortDato || t.aar || '')).sort().at(-1) || null;
const erSr16 = (b) => /SR16/.test(String(b.ekstra?.KILDE || ''));
// 'forynget' | 'ikke' | null (ukjent). SR16 teller bare trær over 5 cm og sier lite om ung foryngelse – brukes bare
// når det alene viser nok trær.
export function foryngelse(b) {
  const hogd = sisteUtfort(b, ['sluttavvirkning']); const plantet = sisteUtfort(b, ['planting', 'suppleringsplanting']);
  if (plantet && (!hogd || plantet >= hogd)) return 'forynget';
  const min = minForyngelse(b.treslag, b.bonitet);
  const u = b.ungskog || {};
  const N = u.treantallEtter ?? u.treantallFor ?? (b.treantall != null && !erSr16(b) ? b.treantall : null);
  if (N != null) return N >= min ? 'forynget' : 'ikke';
  if (b.treantall != null && erSr16(b) && b.treantall >= min) return 'forynget';
  if (hogd) return 'ikke';
  return null;
}
// Hogstklassen for et bestand: registrert, ellers fra alder/bonitet – rettet for foryngelse i den unge delen.
export function hogstklasseFor(b, inn = STANDARD_INNSTILLINGER) {
  if (b.hogstklasse) return b.hogstklasse;
  const s = startTilstand(b);
  const hk = beregnetHogstklasse(s.alder, laavesteHogstalder(b, inn), s.volumDaa, hkGrenser(b, inn));
  if (!hk || hk > 2) return hk;
  const f = foryngelse(b);
  if (f === 'forynget') return 2;
  if (f === 'ikke') return 1;
  return hk;
}

// Generatoren antok tidligere «hogd» når SR16 viste under 3 m³/daa mot HK IV–V i en eldre plan. I glissen fjellskog
// står det likevel mange trær over 5 cm og høy skog. Vurdering ut fra SR16: 'hogd' | 'gjenvekst' | 'glissen'.
export function vurderLiteVolum({ treantall = null, hoyde = null, srAlder = null } = {}) {
  if (treantall == null || treantall < 30) return 'hogd'; // under ca. 30 trær/daa over 5 cm: frøtrær/livsløpstrær
  if ((hoyde != null && hoyde < 6) && (srAlder == null || srAlder < 30)) return 'gjenvekst';
  return 'glissen';
}
// Retter bestand fra eldre genererte planer der «Mulig hogd» ble satt på glissen skog. Gir antall rettede bestand.
export function rettFeilHogd(bestand) {
  let n = 0;
  for (const b of bestand || []) {
    const m = String(b.merknad || '').match(/Mulig hogd etter (\d{4}): SR16 viser ([\d,]+) m³\/daa mot HK (\d) i planen – kontroller/);
    if (!m || b.alder !== 0 || (b.tiltak || []).some((t) => t.type === 'sluttavvirkning' && t.status === 'utfort')) continue;
    const srAlder = b.ekstra?.SR16_ALDER ?? null;
    const v = vurderLiteVolum({ treantall: b.treantall, hoyde: b.hoyde, srAlder });
    if (v === 'hogd') continue;
    b.alder = srAlder != null ? Math.round(srAlder) : null;
    const ny = v === 'glissen'
      ? `Glissen skog: SR16 viser ${m[2]} m³/daa, men ${Math.round(b.treantall)} trær/daa over 5 cm og ${String(b.hoyde ?? '?').replace('.', ',')} m høyde – ikke hogd (HK ${m[3]} i planen ${m[1]}), kontroller`
      : `Hogd etter ${m[1]} og forynget: SR16 viser ${Math.round(b.treantall)} trær/daa over 5 cm og ${String(b.hoyde ?? '?').replace('.', ',')} m høyde`;
    b.merknad = String(b.merknad).replace(m[0], ny);
    n++;
  }
  return n;
}

export function beregnetHogstklasse(alder, minAlder, volumDaa, grenser = null) {
  const V = grenser?.V ?? minAlder;
  if (alder === null || alder === undefined || !V) return null;
  if (alder < 3 || volumDaa === 0) return alder < 3 ? 1 : 2;
  if (alder < (grenser?.III ?? 0.3 * V)) return 2;
  if (alder < (grenser?.IV ?? 0.65 * V)) return 3;
  if (alder < V) return 4;
  return 5;
}

// Kontroll: registrert (manuell/importert) hogstklasse mot klassen alder og bonitet tilsier. Hogstklasse I og II
// avgjøres av foryngelsen, ikke alderen alene, så de godtas så lenge alderen er under grensen for III.
export function hogstklasseAvvik(b, inn = STANDARD_INNSTILLINGER) {
  if (!b.hogstklasse || !b.bonitet) return null;
  const s = startTilstand(b); if (!s.alder && s.alder !== 0) return null;
  const g = hkGrenser(b, inn); if (!g) return null;
  const beregnet = beregnetHogstklasse(s.alder, g.V, null, g);
  if (!beregnet || beregnet === b.hogstklasse) return null;
  if (b.hogstklasse <= 2 && beregnet <= 2) return null;
  return { registrert: b.hogstklasse, beregnet, alder: Math.round(s.alder), grenser: g };
}

// ---------- Tilvekstmodell ----------
// Forenklet Chapman–Richards-kurve for volum per daa som funksjon av alder og bonitet.
// Brukes relativt: fremtidig volum = nåvolum × f(alder+t)/f(alder), slik at registrerte data er ankeret.

const MAKS_FAKTOR = { G: 3.0, F: 2.4, L: 2.0 };

export function volumKurve(alder, h40, treslag = 'G') {
  if (!h40 || alder <= 0) return 0;
  const k = 0.012 + 0.0012 * h40;
  return MAKS_FAKTOR[treslag] * h40 * (1 - Math.exp(-k * alder)) ** 3;
}

function estimerAlder(volumDaa, h40, treslag) {
  if (!volumDaa || !h40) return null;
  let lo = 1; let hi = 250;
  if (volumDaa >= volumKurve(hi, h40, treslag)) return hi;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (volumKurve(mid, h40, treslag) < volumDaa) lo = mid; else hi = mid;
  }
  return Math.round(lo);
}

// Startverdier for et bestand (alder/volum) med fallback der data mangler.
// Alder (totalalder) fra middelhøyde i ungskog: år til brysthøyde (lengre på lav bonitet) + samme høydekurve som
// tiltaksmotoren. Brukes når en hogd flate (alder 0) har fått målt høyde i ungskogfeltene.
export function alderFraHoyde(H, h40, treslag = 'G') {
  if (!(H > 0)) return null;
  const bo = h40 || 11;
  const tilBrh = Math.max(4, 14 - bo * 0.4) * (treslag === 'L' ? 0.6 : 1);
  return Math.round(tilBrh * Math.min(1, H / 1.3) + (H > 1.3 ? 40 * ((H - 1.3) / (0.85 * bo)) ** (4 / 3) : 0));
}
export function startTilstand(b) {
  const h40 = b.bonitet || 11;
  let alder = b.alder;
  let volumDaa = b.volumDaa;
  // Hogd flate med målt ungskog: alderen følger høyden (ellers blir den stående på 0 og bestandet regnes som HK I).
  const hMaalt = (b.treslag === 'L' ? b.ungskog?.hoydeLauv : b.ungskog?.hoydeBar) ?? null;
  if ((alder == null || alder < 3) && hMaalt >= 0.5) alder = Math.max(alder || 0, alderFraHoyde(hMaalt, h40, b.treslag));
  if (alder === null || alder === undefined) alder = estimerAlder(volumDaa, h40, b.treslag) ?? (b.hogstklasse === 1 ? 0 : null);
  if ((volumDaa === null || volumDaa === undefined) && alder !== null) volumDaa = volumKurve(alder, h40, b.treslag);
  return { alder: alder ?? 0, volumDaa: volumDaa ?? 0, h40 };
}

function vekst(volumDaa, alder, h40, treslag, aar) {
  const f0 = volumKurve(alder, h40, treslag);
  const f1 = volumKurve(alder + aar, h40, treslag);
  // Ligger volumet langt over kurven for alderen (f.eks. når alderen er for lav), følges kurven fra det punktet der
  // den har samme volum – ellers ville veksten blitt urimelig høy.
  if (volumDaa > 0 && f0 > 0.5 && volumDaa > 1.5 * f0) { const ae = estimerAlder(volumDaa, h40, treslag); if (!ae || ae >= 250) return volumDaa; const g0 = volumKurve(ae, h40, treslag); return g0 > 0 ? volumDaa * (volumKurve(ae + aar, h40, treslag) / g0) : volumDaa; }
  if (volumDaa > 0 && f0 > 0.5) return volumDaa * (f1 / f0);
  // Svært unge bestand eller manglende volum: legg veksten langs kurven til det målte volumet (følg kurven når
  // den ligger høyere).
  return Math.max((volumDaa || 0) + Math.max(0, f1 - f0), f1);
}

// Skriver alder og volum frem fra bestandets takstår til iAar med vekstmodellen, slik at hogstklasse, hogstmodenhet og
// tiltak stemmer når planen åpnes et senere år. Gir antall år det ble skrevet frem (0 = uendret).
export function framskrivTilAar(b, iAar = new Date().getFullYear()) {
  const fra = Number(b.takstAar); const aar = iAar - fra;
  if (!fra || aar <= 0 || aar > 60) return 0;
  // Grunnlagsåret (da dataene ble målt) huskes før takståret flyttes til i år – avvik fra satellitt bruker det.
  b.ekstra = { ...(b.ekstra || {}), DATAAAR: Number(b.ekstra?.DATAAAR) || fra };
  const s = startTilstand(b);
  if ((b.alder !== null && b.alder !== undefined) || s.alder) {
    b.volumDaa = Math.round(vekst(s.volumDaa, s.alder, s.h40, b.treslag, aar) * 10) / 10;
    b.alder = Math.round(s.alder + aar);
  }
  b.takstAar = iAar;
  return aar;
}

// Skriver alle bestand med eldre data fram til i år, legger en merknad på hvert av dem og gir et sammendrag:
// { antall, fra (eldste dataår), til (nyeste dataår), aar: iAar }. kilde brukes i merknaden («importert fil» osv.).
export function framskrivListe(liste, iAar = new Date().getFullYear(), { kilde = '', merknad = true } = {}) {
  let antall = 0; let fra = null; let til = null;
  for (const b of liste || []) {
    const dataAar = Number(b.takstAar); if (!dataAar || dataAar >= iAar) continue;
    const fv = b.volumDaa; const fa = b.alder;
    const n = framskrivTilAar(b, iAar); if (!n) continue;
    if (fv === b.volumDaa && fa === b.alder) continue; // ingenting å skrive fram (mangler alder og volum)
    antall++; fra = fra === null ? dataAar : Math.min(fra, dataAar); til = til === null ? dataAar : Math.max(til, dataAar);
    b.ekstra = { ...(b.ekstra || {}), DATAAAR: Number(b.ekstra?.DATAAAR) || dataAar }; // det opprinnelige dataåret (grunnlagsåret) beholdes når planen skrives fram år etter år
    if (merknad) b.merknad = [b.merknad, `Alder og volum${kilde ? ` fra ${kilde}` : ''} skrevet fram ${n} år fra ${dataAar} til ${iAar}`].filter(Boolean).join('; ');
  }
  return { antall, fra, til, aar: iAar };
}
// Kort tekst om framskrivingen til brukeren.
export function framskrivTekst(f) {
  if (!f?.antall) return '';
  const aar = f.fra === f.til ? `${f.fra}` : `${f.fra}–${f.til}`;
  return `Alder og volum i ${f.antall} bestand gjaldt ${aar} og er skrevet fram ${f.aar - f.til === f.aar - f.fra ? f.aar - f.fra : `${f.aar - f.til}–${f.aar - f.fra}`} år til ${f.aar} med vekstmodellen. Hvert bestand har en merknad om dette.`;
}

export function arligTilvekstDaa(b) {
  const s = startTilstand(b);
  return Math.max(0, vekst(s.volumDaa, s.alder, s.h40, b.treslag, 1) - s.volumDaa);
}

// ---------- Økonomi ----------

// Treslagsandelene for et bestand: registrert/importert fordeling, ellers bare hovedtreslaget. Sum 1.
export function bestandAndeler(b) { return (b?.treslagAndel && treslagAndel(b.treslagAndel)) || { [b?.treslag || 'G']: 1 }; }
// Rotnetto per m³ (pris – driftskostnad). treslag er 'G'/'F'/'L', eller et bestand: da veies netto etter
// treslagsfordelingen (volum per treslag), slik at f.eks. 60 % gran og 40 % furu gir 0,6 × gran + 0,4 × furu.
export function rotnettoPerM3(treslag, inn = STANDARD_INNSTILLINGER, tynning = false) {
  if (treslag && typeof treslag === 'object') return Object.entries(bestandAndeler(treslag)).reduce((s, [t, a]) => s + a * rotnettoPerM3(t, inn, tynning), 0);
  const pris = inn.pris[treslag] ?? inn.pris.G;
  const drift = tynning ? inn.driftTynning : (inn.drift[treslag] ?? inn.drift.G);
  return pris - drift;
}

export function tiltakKostnad(type, arealDaa, inn = STANDARD_INNSTILLINGER) {
  return (inn.kostPerDaa[type] || 0) * (arealDaa || 0);
}

// ---------- Framskriving ----------
// Simulerer hele eiendommen år for år. Med folgPlan = true utføres planlagte sluttavvirkninger og tynninger.
export function framskriv(bestandListe, aarFrem, inn = STANDARD_INNSTILLINGER, { folgPlan = true, startAar = new Date().getFullYear() } = {}) {
  const tilstand = bestandListe.map((b) => ({ b, ...startTilstand(b), rest: b.areal || 0 }));
  const aarRader = [];
  const perBestand = new Map(bestandListe.map((b) => [b.id, []]));

  for (let t = 0; t <= aarFrem; t++) {
    const aar = startAar + t;
    let staaende = 0; let tilvekst = 0; let avvirkning = 0; let inntekt = 0; let kostnad = 0;
    const avvType = { flate: 0, lukket: 0, tynning: 0 };
    for (const s of tilstand) {
      const { b } = s;
      const areal = b.areal || 0;
      staaende += s.volumDaa * areal; // stående volum ved inngangen av året, før årets hogst
      const volumFor = s.volumDaa;
      if (folgPlan) {
        for (const tk of b.tiltak || []) {
          if (tk.status === 'utfort' || tk.aar !== aar) continue;
          if (tk.type === 'sluttavvirkning' && s.volumDaa > 0 && tk.arealDaa > 0 && tk.arealDaa < s.rest - 0.05) {
            // Del av bestandet (f.eks. flate delt etter markaforskriften): volumet på delen tas ut, resten står videre.
            const andel = tk.arealDaa / s.rest;
            const m3 = s.volumDaa * areal * andel;
            avvirkning += m3; avvType.flate += m3;
            inntekt += m3 * rotnettoPerM3(b, inn);
            s.volumDaa *= (1 - andel); s.rest -= tk.arealDaa;
          } else if (tk.type === 'sluttavvirkning' && s.volumDaa > 0) {
            const m3 = s.volumDaa * areal;
            avvirkning += m3; avvType.flate += m3;
            inntekt += m3 * rotnettoPerM3(b, inn);
            s.volumDaa = 0; s.alder = 0; s.rest = areal;
          } else if (tk.type === 'lukkethogst' && s.volumDaa > 0) {
            // Lukket hogst: en del av volumet tas ut, skogen står videre (alderen beholdes, ny generasjon kommer inn under).
            const andel = hogstAndel('lukkethogst', inn, tk);
            const m3 = s.volumDaa * areal * andel;
            avvirkning += m3; avvType.lukket += m3;
            inntekt += m3 * hogstNettoPerM3('lukkethogst', b, inn);
            s.volumDaa *= (1 - andel);
          } else if (tk.type === 'tynning' && s.volumDaa > 0) {
            const m3 = s.volumDaa * areal * inn.tynningUttak;
            avvirkning += m3; avvType.tynning += m3;
            inntekt += m3 * rotnettoPerM3(b, inn, true);
            s.volumDaa *= (1 - inn.tynningUttak);
          } else {
            kostnad += tiltakKostnad(tk.type, areal, inn);
          }
        }
      }
      const minAlder = laavesteHogstalder({ ...b, bonitet: s.h40 }, inn);
      perBestand.get(b.id).push({ aar, alder: Math.round(s.alder), volumDaa: s.volumDaa, volumFor, hk: beregnetHogstklasse(s.alder, minAlder, s.volumDaa, hkGrenser({ ...b, bonitet: s.h40 }, inn)) });
      const neste = vekst(s.volumDaa, s.alder, s.h40, b.treslag, 1);
      tilvekst += (neste - s.volumDaa) * areal;
      s.volumDaa = neste;
      s.alder += 1;
    }
    aarRader.push({ aar, staaende, tilvekst, avvirkning, avvType, inntekt, kostnad, co2: tilvekst * inn.co2PerM3 });
  }
  return { aarRader, perBestand };
}

// ---------- Tiltaksforslag ----------
export function foreslaaTiltak(b, inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear()) {
  const forslag = [];
  const s = startTilstand(b);
  const minAlder = laavesteHogstalder(b, inn);
  const hk = hogstklasseFor(b, inn);
  const har = (type) => (b.tiltak || []).some((t) => t.type === type && t.status !== 'utfort');
  if (b.miljo) return forslag; // aldri foreslå hogst i miljøfigurer

  const hogstmoden = hk === 5 || (minAlder && s.alder >= minAlder);
  if (hogstmoden && b.volumDaa !== null && b.volumDaa !== undefined && b.volumDaa < 8) {
    // Gammel nok, men lite volum: trolig allerede hogd, glissen eller feil i data. Hogst lønner seg ikke.
    if (!har('annet')) forslag.push({ type: 'annet', aar: iAar, prioritet: 2, kommentar: `Kontroller i felt: alder ${Math.round(s.alder)} år, men bare ${String(runde(b.volumDaa, 1)).replace(".", ",")} m³/daa – hogd, glissen eller feil alder?` });
  } else if (hogstmoden) {
    if (!har('sluttavvirkning')) {
      const overmoden = minAlder && s.alder >= minAlder + 20;
      forslag.push({ type: 'sluttavvirkning', aar: iAar, prioritet: overmoden ? 1 : 2, kommentar: `Alder ${Math.round(s.alder)} år ≥ laveste hogstalder ${minAlder ?? '?'} år` });
      if (!har('planting') && (s.h40 >= 11 && b.treslag !== 'L')) {
        forslag.push({ type: 'planting', aar: iAar + 1, prioritet: 1, kommentar: 'Foryngelse etter hogst (plikt etter skogbruksloven)' });
      }
    }
  } else if (hk === 1 && !har('planting') && s.h40 >= 11) {
    forslag.push({ type: 'planting', aar: iAar, prioritet: 1, kommentar: 'Skogfornyelsesflate uten registrert foryngelse' });
  } else if (hk === 2 && !har('ungskogpleie') && ((b.treantall ?? 0) > 280 || (b.treantall == null && s.alder >= 6 && s.alder <= 20))) {
    forslag.push({ type: 'ungskogpleie', aar: iAar, prioritet: (b.treantall ?? 0) > 400 ? 1 : 2, kommentar: b.treantall ? `${b.treantall} trær/daa – vurder regulering` : 'Vurder behov for ungskogpleie' });
  } else if (hk === 3 && !har('tynning') && s.h40 >= 14 && b.treslag !== 'L' && ((b.treantall ?? 0) > 150 || (b.treantall == null && s.volumDaa >= 12))) {
    forslag.push({ type: 'tynning', aar: iAar + 2, prioritet: 3, kommentar: 'Tett bestand på god bonitet – vurder tynning' });
  }
  return forslag;
}

// Forslag for hele eiendommen. Sluttavvirkning spres over inn.hogstFordelingAar år for jevn avvirkning:
// mest overmodne bestand først, hvert år fylles opp mot et volummål. Planting følger året etter hogst.
export function foreslaaForEiendom(bestandListe, inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear()) {
  const alle = bestandListe.flatMap((b) => foreslaaTiltak(b, inn, iAar).map((f) => ({ ...f, b })));
  const hogst = alle.filter((f) => f.type === 'sluttavvirkning');
  const n = Math.max(1, Math.round(inn.hogstFordelingAar || 1));
  if (hogst.length && n > 1) {
    const vol = (b) => startTilstand(b).volumDaa * (b.areal || 0);
    const overskudd = (b) => startTilstand(b).alder - (laavesteHogstalder(b, inn) || 0);
    hogst.sort((x, y) => x.prioritet - y.prioritet || overskudd(y.b) - overskudd(x.b));
    const sum = hogst.reduce((s, f) => s + vol(f.b), 0);
    const maal = sum / n;
    const perAar = new Array(n).fill(0);
    for (const f of hogst) {
      // Første år med plass; et stort bestand får et tomt år for seg selv.
      let i = perAar.findIndex((v) => v === 0 || v + vol(f.b) <= maal * 1.0001);
      if (i < 0) i = perAar.indexOf(Math.min(...perAar));
      perAar[i] += vol(f.b);
      f.aar = iAar + i;
      const planting = alle.find((x) => x.b === f.b && x.type === 'planting');
      if (planting) planting.aar = f.aar + 1;
    }
  }
  return alle;
}

// ---------- Sammendrag ----------
export function sammendrag(bestandListe, inn = STANDARD_INNSTILLINGER) {
  let areal = 0; let volum = 0; let tilvekst = 0; let verdiHogstmoden = 0;
  const perHk = {}; const perTreslag = { G: 0, F: 0, L: 0 };
  for (const hk of HOGSTKLASSER) perHk[hk] = { G: 0, F: 0, L: 0 };
  let utenHk = 0;
  for (const b of bestandListe) {
    const s = startTilstand(b);
    const a = b.areal || 0;
    areal += a;
    volum += s.volumDaa * a;
    tilvekst += arligTilvekstDaa(b) * a;
    perTreslag[b.treslag || 'G'] += s.volumDaa * a;
    const hk = hogstklasseFor(b, inn);
    if (hk) perHk[hk][b.treslag || 'G'] += a; else utenHk += a;
    if (hk === 5) verdiHogstmoden += s.volumDaa * a * rotnettoPerM3(b, inn);
  }
  return { areal, volum, tilvekst, verdiHogstmoden, perHk, perTreslag, utenHk, co2: tilvekst * inn.co2PerM3, antall: bestandListe.length };
}
