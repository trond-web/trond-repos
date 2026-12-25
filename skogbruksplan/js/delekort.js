// 📣 Delekort: inspirerende kort fra skogbruksplanen til sosiale medier (Facebook, Instagram, LinkedIn …).
// Kortene lages fra planen i nettleseren. De inneholder bare runde tall om skogen: ingen kart, ingen adresse og ingen
// gnr/bnr. Eiendomsnavnet er med bare hvis brukeren selv krysser av for det. Ingenting sendes til SkogIQ eller andre;
// brukeren laster ned bildet eller deler det via telefonens/maskinens egen delingsmeny.
// Modulen er ren beregning (Node og nettleser); tegningen ligger i js/delekort-ui.js.
import { sammendrag, STANDARD_INNSTILLINGER } from './model.js';

export const FORMATER = {
  kvadrat: { navn: 'Kvadrat 1:1', b: 1080, h: 1080, hint: 'Instagram, Facebook og LinkedIn' },
  staaende: { navn: 'Stående 4:5', b: 1080, h: 1350, hint: 'Feeden på Instagram og Facebook' },
  story: { navn: 'Story 9:16', b: 1080, h: 1920, hint: 'Stories og Reels' },
};
export const EMNEKNAGGER = '#skogbruk #skogeier #skog #bærekraft #SkogIQ';
export const PLANTER_PER_DAA = 200; // vanlig plantetetthet for gran (forskrift om bærekraftig skogbruk: 100–250)

const tall = (v, d = 0) => Number(v || 0).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: 0 });
// Runde tall: ingen falsk presisjon, og tallene peker ikke ut én bestemt eiendom.
export function rundt(v) {
  const a = Math.abs(v || 0);
  const steg = a >= 10000 ? 1000 : a >= 1000 ? 100 : a >= 100 ? 10 : 1;
  return Math.round((v || 0) / steg) * steg;
}

// Alle kort som planen har data til. skogkarakter: resultatet fra js/skogkarakter.js (valgfritt).
export function lagDelekort(S, { iAar = new Date().getFullYear(), inn = STANDARD_INNSTILLINGER, skogkarakter = null } = {}) {
  const bestand = S?.bestand || []; if (!bestand.length) return [];
  const s = sammendrag(bestand, inn); const ut = [];

  if (s.tilvekst > 0) {
    const literTime = (s.tilvekst * 1000) / 8760;
    ut.push({
      id: 'tilvekst', ikon: '🌱', overtittel: 'Skogen min vokser', tall: tall(rundt(s.tilvekst)), enhet: 'm³ ny skog hvert år',
      tekst: `Det er rundt ${tall(literTime < 10 ? literTime : rundt(literTime), literTime < 10 ? 1 : 0)} liter tre i timen – døgnet rundt, helt av seg selv.`,
      innlegg: `Skogen min vokser med rundt ${tall(rundt(s.tilvekst))} m³ hvert år 🌱 Det er ${tall(literTime < 10 ? literTime : rundt(literTime), literTime < 10 ? 1 : 0)} liter tre i timen, døgnet rundt. Godt skogbruk handler om å ta vare på den veksten for neste generasjon.`,
    });
  }
  if (s.co2 > 0) {
    const kgDag = (s.co2 * 1000) / 365;
    const perDag = kgDag >= 1000 ? `${tall(kgDag / 1000, 1)} tonn` : `${tall(rundt(kgDag))} kg`;
    ut.push({
      id: 'co2', ikon: '🌍', overtittel: 'Skogen min binder karbon', tall: tall(rundt(s.co2)), enhet: 'tonn CO₂ tas opp hvert år',
      tekst: `Det er omtrent ${perDag} CO₂ hver eneste dag, bundet i stammer, greiner og røtter.`,
      innlegg: `Skogen min tar opp rundt ${tall(rundt(s.co2))} tonn CO₂ i året 🌍 Det er omtrent ${perDag} hver dag. Aktivt og bærekraftig skogbruk er et av de beste klimatiltakene vi har.`,
    });
  }
  // Skogkarakteren er med fra C (tilfredsstillende) og oppover – kortene skal være noe man har lyst til å dele.
  if (skogkarakter && skogkarakter.total != null && skogkarakter.karakter && skogkarakter.total >= 55) {
    const r = skogkarakter;
    ut.push({
      id: 'skogkarakter', ikon: '🏅', overtittel: 'SkogIQ Skogkarakter', tall: r.karakter, enhet: r.navn,
      tekst: `${r.total} av 100 poeng for hvor godt og bærekraftig skogen drives${r.forelopig ? ' (foreløpig karakter)' : ''}.`,
      innlegg: `Skogen min har fått Skogkarakter ${r.karakter} – ${String(r.navn).toLowerCase()} 🏅 Karakteren måler foryngelse, oppfølging, miljøverdier og langsiktig produksjon. Neste mål: enda bedre!`,
      skogkarakter: r,
    });
  }
  if (s.areal > 0 && s.volum > 0) {
    const sum = s.perTreslag.G + s.perTreslag.F + s.perTreslag.L || 1;
    const andel = { G: s.perTreslag.G / sum, F: s.perTreslag.F / sum, L: s.perTreslag.L / sum };
    const pst = (x) => `${Math.round(x * 100)} %`;
    ut.push({
      id: 'tall', ikon: '🌲', overtittel: 'Skogen min i tall', tall: tall(rundt(s.areal)), enhet: 'dekar skog',
      tekst: `${tall(rundt(s.volum))} m³ stående skog: ${pst(andel.G)} gran, ${pst(andel.F)} furu og ${pst(andel.L)} lauv.`,
      innlegg: `${tall(rundt(s.areal))} dekar skog og ${tall(rundt(s.volum))} m³ stående tømmer 🌲 ${pst(andel.G)} gran, ${pst(andel.F)} furu og ${pst(andel.L)} lauv. Nå har jeg full oversikt over skogen min.`,
      treslag: andel,
    });
  }
  // Årets innsats: utførte tiltak i år
  const iAarTiltak = [];
  for (const b of bestand) for (const t of b.tiltak || []) {
    if (t.status !== 'utfort') continue;
    const aar = Number(String(t.utfortDato || '').slice(0, 4)) || Number(t.aar);
    if (aar === iAar) iAarTiltak.push({ type: t.type, areal: Number(t.areal) || b.areal || 0 });
  }
  if (iAarTiltak.length) {
    const daa = (typer) => iAarTiltak.filter((t) => typer.includes(t.type)).reduce((x, t) => x + t.areal, 0);
    const plantet = daa(['planting', 'suppleringsplanting']); const pleie = daa(['ungskogpleie']); const tynnet = daa(['tynning']);
    const deler = [plantet && `plantet ${tall(rundt(plantet))} daa`, pleie && `ungskogpleie på ${tall(rundt(pleie))} daa`, tynnet && `tynnet ${tall(rundt(tynnet))} daa`].filter(Boolean);
    const planter = rundt(plantet * PLANTER_PER_DAA);
    ut.push({
      id: 'innsats', ikon: '💪', overtittel: `Skogåret ${iAar}`, tall: plantet ? `ca. ${tall(planter)}` : tall(iAarTiltak.length), enhet: plantet ? 'nye trær plantet' : (iAarTiltak.length === 1 ? 'tiltak gjennomført' : 'tiltak gjennomført'),
      tekst: deler.length ? `I år har jeg ${deler.join(', ').replace(/, ([^,]*)$/, ' og $1')}.` : `${tall(iAarTiltak.length)} tiltak i skogen er gjort i år.`,
      innlegg: `Skogåret ${iAar} 💪 ${deler.length ? `${deler.join(', ').replace(/, ([^,]*)$/, ' og $1').replace(/^./, (c) => c.toUpperCase())}.` : `${tall(iAarTiltak.length)} tiltak gjennomført.`}${plantet ? ` Det blir ca. ${tall(planter)} nye trær som skal vokse i 60–90 år.` : ''} Skogen er et generasjonsprosjekt.`,
    });
  }
  return ut;
}

// Ferdig tekst til innlegget (med eller uten emneknagger).
export function innleggTekst(kort, { emneknagger = true, lenke = '' } = {}) {
  return `${kort.innlegg}\n\nLaget med SkogIQ.ai${lenke ? ` – ${lenke}` : ''}${emneknagger ? `\n\n${EMNEKNAGGER}` : ''}`;
}
