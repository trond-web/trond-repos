// Merkedager: dagsaktuell informasjon som vises i appen og SkogIQ Felt på bestemte datoer, koblet til skogeierens
// egen plan. Ingen DOM – kan testes i Node. Nye dager legges inn i MERKEDAGER.
import { HOGSTTYPER } from './model.js';
import { vurdering as fuktVurdering } from './markfukt.js';

const sum = (liste, f) => liste.reduce((s, x) => s + f(x), 0);
const daa = (v) => `${Math.round(v * 10) / 10}`.replace('.', ',');

export const MERKEDAGER = [
  {
    id: 'jorddag',
    dato: '12-05', // hvert år
    ikon: '🌱',
    tittel: 'Verdens jorddag',
    ingress: 'Ansvarlig skogbruk begynner i jorda. Skogsjorda gir trærne vann og næring, er hjem for det meste av livet i skogen og lagrer mer karbon enn trærne selv. Skader på jorda tar tiår å reparere.',
    bakgrunn: 'Verdens jorddag markeres 5. desember hvert år. Den er en FN-dag, og FNs organisasjon for ernæring og landbruk (FAO) står bak.',
    raad: [
      'Kjør når marka bærer: på frossen mark eller i tørre perioder. Sjekk markfuktighetskartet før drifta planlegges.',
      'Legg greiner og topper i kjøresporene på bløte partier. Avslutt eller flytt drifta hvis sporene blir dype.',
      'Hold avstand til bekker og vann. Kantsonen skal ikke kjøres i, og bekker krysses bare på bru eller klopp.',
      'Ikke nygrøft myr og sumpskog. Torva lagrer mye karbon, og grøfting frigjør det. PEFC-standarden tillater ikke nygrøfting.',
      'Markbered skånsomt og bare så mye som trengs for foryngelsen. Flekker er skånsommere enn sammenhengende spor.',
      'La død ved, lauvtrær og noe hogstavfall bli igjen. Det gir næring og liv i jorda.',
    ],
    kilder: [
      { navn: 'FAO: World Soil Day', url: 'https://www.fao.org/world-soil-day/en/' },
      { navn: 'NIBIO: Markfuktighetskart', url: 'https://www.nibio.no/tema/jord/arealressurser/andre-kart/markfuktighet' },
    ],
    handling: { id: 'markfukt', tekst: 'Vis markfuktighet i kartet' },
    // Det som gjelder akkurat denne planen.
    plan(S, { iAar }) {
      const best = S?.bestand || []; if (!best.length) return [];
      const ut = [];
      const kode = (b) => String(b.vegetasjon?.kode || '');
      const torv = best.filter((b) => /^8[bcd]/.test(kode(b)));
      const fukt = best.filter((b) => kode(b) === '8a');
      const hogst = best.filter((b) => (b.tiltak || []).some((t) => t.status !== 'utfort' && HOGSTTYPER.includes(t.type) && t.aar >= iAar && t.aar <= iAar + 1));
      if (torv.length) ut.push({ type: 'advarsel', tekst: `${torv.length} bestand (${daa(sum(torv, (b) => b.areal || 0))} daa) står på myr- eller sumpskog med organisk jord. Flatehogst og kjøring her frigjør karbon fra torva. Vurder lukket hogst, og kjør bare på frossen mark.`, bestand: torv.map((b) => b.id), nr: torv.map((b) => b.nr) });
      if (fukt.length) ut.push({ type: 'info', tekst: `${fukt.length} bestand (${daa(sum(fukt, (b) => b.areal || 0))} daa) er fuktskog. Her er faren for sporskader stor.`, bestand: fukt.map((b) => b.id), nr: fukt.map((b) => b.nr) });
      // Markfuktighetskartet (NIBIO), hvis det er beregnet for bestandene (b.markfukt)
      const vate = best.filter((b) => b.markfukt && ['vat', 'svart'].includes(fuktVurdering(b.markfukt)?.niva));
      if (vate.length) ut.push({ type: 'advarsel', tekst: `Markfuktighetskartet viser mye våt mark i ${vate.length} bestand (${daa(sum(vate, (b) => b.areal || 0))} daa). Kjør her bare på tele eller snø, eller i tørre perioder med armerte spor.`, bestand: vate.map((b) => b.id), nr: vate.map((b) => b.nr) });
      if (hogst.length) ut.push({ type: 'info', tekst: `Du har hogst planlagt i ${hogst.length} bestand i ${iAar} og ${iAar + 1}. Sjekk markfuktigheten for hvert av dem, og legg drifta til en periode da marka bærer.`, bestand: hogst.map((b) => b.id), nr: hogst.map((b) => b.nr) });
      const beregnet = best.some((b) => b.markfukt);
      if (!torv.length && !fukt.length && !vate.length) ut.unshift({ type: 'god', tekst: beregnet ? 'Ingen av bestandene står på myr, sumpskog eller fuktskog, og markfuktighetskartet viser lite våt mark.' : 'Ingen av bestandene i planen er registrert på myr, sumpskog eller fuktskog. Slå på markfuktighet i kartet for å finne bløte partier inne i bestandene.' });
      else if (!beregnet) ut.push({ type: 'info', tekst: 'Slå på markfuktighet i kartet for å se hvor mye våt mark hvert bestand har.' });
      return ut;
    },
  },
];

const mmdd = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Dagens merkedag (eller null), med det som gjelder planen S.
export function dagensTema(dato = new Date(), S = null) {
  const m = MERKEDAGER.find((x) => x.dato === mmdd(dato)); if (!m) return null;
  return { ...m, aar: dato.getFullYear(), planpunkter: m.plan ? m.plan(S, { iAar: dato.getFullYear() }) : [] };
}
// Nøkkel for «lukket i dag» (per merkedag og år).
export const lukketNokkel = (t) => `skogiq-tema-${t.id}-${t.aar}`;
