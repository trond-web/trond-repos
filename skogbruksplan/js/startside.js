// 🏠 Startside per rolle: det første brukeren ser. Skogeieren får «Hva bør jeg gjøre i år?» (tiltak, frister og
// verdi fra planen), entreprenører, innkjøpere, rådgivere og offentlige brukere får sine viktigste verktøy først.
// Rollene kommer fra kontoen (auth.js BRUKERROLLER). Alle verktøyene er fortsatt tilgjengelige under «Alle verktøy»,
// og menylinja kan vise bare verktøyene for rollen («kompakt meny», valgfritt).
import { TILTAKSTYPER } from './model.js';
import { tilskuddsoversikt, kommendeFrister } from './tilskudd.js';
import { verdiberegning } from './verdi.js';
import { kpi, snarveier } from './omrader-ui.js';
import { fmt } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (x) => fmt(Math.round(x || 0), 0);
const trygt = (f, reserve = null) => { try { return f(); } catch (e) { console.warn(e); return reserve; } };

// Snarveier: [fane, ikon, navn, tekst]. Lenker utenfor appen: fane som starter med «side:».
export const ROLLER = {
  skogeier: { navn: 'Skogeier/gårdbruker', ikon: '🌲', ingress: 'Det viktigste for eiendommen din i år.',
    snarveier: [['tiltak', '✓', 'Tiltak', 'Hogst, kultur og vei – med år og prioritet'], ['bestand', '🗺️', 'Bestand', 'Skogen bestand for bestand'], ['verdi', '¤', 'Verdi', 'Skogverdi, slaktverdi og tømmersalg'], ['tilskudd', '💰', 'Tilskudd', 'Ordningene du kan søke, med frister'], ['nettverk', '🤝', 'Nettverk', 'Innkjøpere, entreprenører og rådgivere'], ['felt', '📱', 'Felt', 'Ut i skogen med mobilen']],
    faner: ['oversikt', 'bestand', 'tiltak', 'framskriving', 'veier', 'verdi', 'tilskudd', 'pefc', 'felt', 'rapporter'] },
  entreprenor: { navn: 'Entreprenør', ikon: '🚜', ingress: 'Oppdrag, skogeiere og driftsforhold.',
    snarveier: [['nettverk', '🤝', 'Nettverk', 'Skogeierne dine, forespørsler og chat'], ['tiltak', '✓', 'Tiltak og oppdrag', 'Hogst- og kulturoppdrag i planene'], ['veier', '🛣️', 'Veier og driftsforhold', 'Bilvei, traktorvei og terrengtransport'], ['side:produksjon.html', '📊', 'SkogIQ Produksjon', 'Maskinplan, velteplass og leveranser'], ['felt', '📱', 'Felt', 'Kart, GPS og registreringer i skogen']],
    faner: ['oversikt', 'bestand', 'tiltak', 'veier', 'felt', 'kommune'] },
  innkjoper: { navn: 'Innkjøper', ikon: '🪵', ingress: 'Skogeiere, tømmer og dokumentasjon.',
    snarveier: [['nettverk', '🤝', 'Nettverk', 'Skogeierne dine og skogeiere som mangler innkjøper'], ['kommune', '🗺️', 'Kommuneanalyse', 'Hogstmoden skog og eiendommer i kommunen'], ['verdi', '¤', 'Tømmer og verdi', 'Volum, sortiment og tømmerpriser'], ['eudr', '📑', 'EUDR', 'Avskogingsfritt og lovlig tømmer'], ['side:produksjon.html', '📊', 'SkogIQ Produksjon', 'Produksjonsplan for tømmer']],
    faner: ['oversikt', 'bestand', 'tiltak', 'verdi', 'kommune', 'eudr', 'pefc'] },
  radgiver: { navn: 'Rådgiver / regnskapsfører', ikon: '📊', ingress: 'Verdi, økonomi og dokumentasjon for skogeierne du hjelper.',
    snarveier: [['verdi', '¤', 'Verdi', 'Skogverdi, landbrukstakst og følsomhet'], ['framskriving', '📈', 'Prognose', 'Hogst, inntekter og kostnader framover'], ['tilskudd', '💰', 'Tilskudd', 'Ordninger, beløp og frister'], ['rapporter', '📄', 'Rapporter', 'Skogbruksplan og rapporter som PDF'], ['karbon', '🌱', 'Karbon', 'Binding og karbonkreditter'], ['skogbrand', '🔥', 'Skogbrand', 'Skadeforebygging, skaderegistrering og forsikring'], ['nettverk', '🤝', 'Nettverk', 'Skogeierne du er koblet til']],
    faner: ['oversikt', 'bestand', 'tiltak', 'framskriving', 'verdi', 'tilskudd', 'karbon', 'klima', 'pefc', 'skogbrand', 'rapporter'] },
  offentlig: { navn: 'Offentlig', ikon: '🏛', ingress: 'Kommunen, miljø og beredskap.',
    snarveier: [['kommune', '🗺️', 'Kommuneanalyse', 'Skogressurser, hogst, landskapsplaner og veier'], ['pefc', '🛡️', 'PEFC og miljø', 'Landskapsplan, BVO og miljøhensyn'], ['skogbrand', '🔥', 'Skogbrand', 'Skadeforebygging og skaderegistrering'], ['tilskudd', '💰', 'Tilskudd', 'Ordningene og fristene i kommunen'], ['rapporter', '📄', 'Rapporter', 'Rapporter og kart som PDF']],
    faner: ['kommune', 'oversikt', 'bestand', 'pefc', 'skogbrand', 'tilskudd', 'rapporter'] },
};
const REKKEFOLGE = Object.keys(ROLLER);

// Rollene i den rekkefølgen startsiden viser dem. Uten rolle: skogeier (vanligst), med beskjed om å velge.
export function rollerFor(meg) {
  const r = (meg?.roller?.length ? meg.roller : meg?.profil?.roller || []).filter((x) => ROLLER[x]);
  return { roller: r.length ? REKKEFOLGE.filter((x) => r.includes(x)) : ['skogeier'], valgt: r.length > 0 };
}
// Faner som alltid er i menyen for rollen, i alle områdene og uavhengig av driftsområdene i den åpne planen.
// Kommuneanalysen er hovedverktøyet for innkjøpere og offentlige brukere, og er ikke knyttet til egen eiendom.
// Skogbrand (skadeforebygging og skaderegistrering) er fast for rådgivere, som ofte jobber under Gården.
export const ALLTID = { innkjoper: ['kommune'], offentlig: ['kommune'], radgiver: ['skogbrand'] };
export const alltidFaner = (roller) => new Set(roller.flatMap((r) => ALLTID[r] || []));
// Fanene som hører til rollene (kompakt meny). Fellesfanene (planer, hjem, nettverk, ai, data) vises alltid.
export const kjerneFaner = (roller) => new Set(roller.flatMap((r) => ROLLER[r]?.faner || []));

// «Hva bør jeg gjøre i år?»: tiltak som er forsinket eller planlagt i år, neste års tiltak, tilskuddsfrister og verdien
// av hogstmoden skog. Hver rad: { niva: 'varsel' | 'gjor' | 'info', ikon, tittel, tekst, gaa }.
export function aarsliste(S, { iAar = new Date().getFullYear(), idag = new Date(), medVerdi = true } = {}) {
  const ut = [];
  if (!S?.bestand?.length) return [{ niva: 'gjor', ikon: '🌲', tittel: 'Lag skogbruksplanen din', tekst: 'Skriv inn kommune, gårds- og bruksnummer, så setter SkogIQ sammen planen fra åpne data.', gaa: 'planer' }];
  const alle = S.bestand.flatMap((b) => (b.tiltak || []).filter((t) => t.status !== 'utfort').map((t) => ({ ...t, b })));
  const grupper = (liste) => { const m = new Map(); for (const t of liste) { const g = m.get(t.type) || { type: t.type, n: 0, daa: 0, nr: [] }; g.n++; g.daa += t.b.areal || 0; g.nr.push(t.b.nr); m.set(t.type, g); } return [...m.values()].sort((a, b) => b.daa - a.daa); };
  const tekstFor = (g) => `${g.n} bestand, ${n0(g.daa)} daa (${g.nr.slice(0, 4).map(esc).join(', ')}${g.nr.length > 4 ? ' …' : ''})`;
  const navn = (t) => TILTAKSTYPER[t]?.navn || t;
  const forsinket = grupper(alle.filter((t) => t.aar < iAar));
  if (forsinket.length) ut.push({ niva: 'varsel', ikon: '⏰', tittel: `${forsinket.reduce((s, g) => s + g.n, 0)} tiltak er forsinket`, tekst: forsinket.slice(0, 3).map((g) => `${navn(g.type)}: ${tekstFor(g)}`).join(' · '), gaa: 'tiltak' });
  for (const g of grupper(alle.filter((t) => t.aar === iAar)).slice(0, 4)) ut.push({ niva: 'gjor', ikon: TILTAKSTYPER[g.type]?.gruppe === 'hogst' ? '🪓' : TILTAKSTYPER[g.type]?.gruppe === 'kultur' ? '🌱' : '🛠️', tittel: `${navn(g.type)} i ${iAar}`, tekst: tekstFor(g), gaa: 'tiltak' });
  const neste = alle.filter((t) => t.aar === iAar + 1);
  if (neste.length) ut.push({ niva: 'info', ikon: '📅', tittel: `${neste.length} tiltak neste år (${iAar + 1})`, tekst: grupper(neste).slice(0, 3).map((g) => `${navn(g.type)} ${n0(g.daa)} daa`).join(' · '), gaa: 'tiltak' });
  if (!alle.some((t) => t.aar <= iAar + 1)) ut.push({ niva: 'info', ikon: '✓', tittel: `Ingen tiltak planlagt i ${iAar} eller ${iAar + 1}`, tekst: 'Se gjennom tiltaksplanen, eller la SkogIQ foreslå tiltak ut fra hogstklasse og bonitet.', gaa: 'tiltak' });
  const ts = trygt(() => tilskuddsoversikt(S, iAar));
  for (const f of ts ? trygt(() => kommendeFrister(ts, idag), []).filter((x) => x.dager <= 120).slice(0, 2) : []) ut.push({ niva: f.dager <= 30 ? 'varsel' : 'info', ikon: '💰', tittel: `Søknadsfrist om ${f.dager} ${f.dager === 1 ? 'dag' : 'dager'}`, tekst: f.tekst, gaa: 'tilskudd' });
  if (medVerdi) {
    const v = trygt(() => verdiberegning(S, undefined, { iAar }));
    if (v?.hogstmodenSlakt > 0) ut.push({ niva: 'info', ikon: '🪵', tittel: `Hogstmoden skog for ca. ${v.hogstmodenSlakt >= 1e6 ? `${fmt(v.hogstmodenSlakt / 1e6, 1)} mill.` : n0(Math.round(v.hogstmodenSlakt / 1000) * 1000)} kr`, tekst: 'Slaktverdi (netto etter driftskostnader) i hogstklasse V. Sammenlign tilbud fra innkjøpere før du selger.', gaa: 'verdi' });
  }
  return ut;
}

const FARGE = { varsel: '#c77800', gjor: 'var(--accent)', info: 'var(--text-2)' };
const rad = (x) => `<button type="button" class="hjem-rad" data-gaa="${esc(x.gaa)}" style="--farge:${FARGE[x.niva] || FARGE.info}"><i aria-hidden="true">${x.ikon}</i><span><b>${esc(x.tittel)}</b><span class="hint">${x.tekst}</span></span><span class="hjem-pil" aria-hidden="true">›</span></button>`;
const snar = (liste) => snarveier(liste.filter(([f]) => !f.startsWith('side:'))) + (liste.some(([f]) => f.startsWith('side:')) ? `<div class="omr-snarveier">${liste.filter(([f]) => f.startsWith('side:')).map(([f, ikon, navn, tekst]) => `<a class="omr-snarvei" href="${esc(f.slice(5))}"><span class="omr-ikon" aria-hidden="true">${ikon}</span><span><b>${esc(navn)}</b><span class="hint">${esc(tekst)}</span></span></a>`).join('')}</div>` : '');

// Hele startsiden. alleFaner: [[fane, navn]] for «Alle verktøy». kompakt: om menylinja bare viser rollens verktøy.
export function startsideHtml({ meg, S, iAar = new Date().getFullYear(), idag = new Date(), alleFaner = [], kompakt = false, startHer = true } = {}) {
  const { roller, valgt } = rollerFor(meg);
  const navn = String(meg?.navn || '').split(/\s+/)[0];
  const eiendom = S?.eiendom?.navn || '';
  const skogeier = roller.includes('skogeier');
  const liste = skogeier ? aarsliste(S, { iAar, idag }) : [];
  const v = skogeier && S?.bestand?.length ? trygt(() => verdiberegning(S, undefined, { iAar })) : null;
  const tiltakIAar = (S?.bestand || []).flatMap((b) => b.tiltak || []).filter((t) => t.status !== 'utfort' && t.aar <= iAar).length;
  const seksjon = (r) => { const R = ROLLER[r]; return `<section class="hjem-rolle" data-rolle="${r}"><h3>${roller.length > 1 ? `${R.ikon} ${esc(R.navn)}` : 'Snarveier'}</h3>${roller.length > 1 || r !== 'skogeier' ? `<p class="hint">${esc(R.ingress)}</p>` : ''}${r === 'skogeier' ? '' : `<p class="hjem-nett hint" data-hjem-nett="${r}" hidden></p>`}${snar(R.snarveier)}</section>`; };
  return `<div class="hjem">
    <div class="hjem-topp"><h2>${navn ? `Hei, ${esc(navn)}!` : 'Velkommen!'}</h2><p class="hint">${roller.map((r) => `<span class="pille hjem-pille">${ROLLER[r].ikon} ${esc(ROLLER[r].navn)}</span>`).join(' ')} ${valgt ? '<a href="#" data-hjem="profil" class="hint">Endre roller</a>' : '<a href="#" data-hjem="profil">Velg rollen din</a> – da tilpasser SkogIQ startsiden til deg.'}</p></div>
    ${skogeier ? `<section class="hjem-aar">
      <div class="detalj-topp"><h3>Hva bør jeg gjøre i år?</h3>${eiendom ? `<span class="hint">${esc(eiendom)}</span>` : ''}</div>
      ${S?.bestand?.length ? `<div class="kpi-rad">${kpi(n0(tiltakIAar), `tiltak i ${iAar} eller tidligere`, '', 'tiltak')}${v ? kpi(fmt(v.skog / 1e6, 1), 'mill. kr skogverdi', 'Nåverdi av skogen', 'verdi') : ''}${kpi(n0(S.bestand.reduce((s, b) => s + (b.areal || 0), 0)), 'daa skog', `${S.bestand.length} bestand`, 'bestand')}</div>` : ''}
      <div class="hjem-liste">${liste.map(rad).join('')}</div></section>` : ''}
    ${roller.map(seksjon).join('')}
    <details class="hjem-alle"><summary>Alle verktøy (${alleFaner.length})</summary><div class="hjem-alle-liste">${alleFaner.map(([f, n]) => `<button type="button" class="knapp liten" data-gaa="${esc(f)}">${esc(n)}</button>`).join('')}</div></details>
    <div class="hjem-valg">
      <label><input type="checkbox" data-hjem="kompakt" ${kompakt ? 'checked' : ''}> Vis bare verktøyene for ${roller.length > 1 ? 'rollene mine' : 'rollen min'} i menyen</label>
      <label><input type="checkbox" data-hjem="start" ${startHer ? 'checked' : ''}> Åpne SkogIQ på denne siden</label>
    </div>
  </div>`;
}
