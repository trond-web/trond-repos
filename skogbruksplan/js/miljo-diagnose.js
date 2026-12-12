// Diagnose av miljødatakilder i admin: faste regler som gir forslag til tiltak ut fra feilen, og grunnlaget for
// «Spør KI om tiltak» (sendes fra nettleseren med administratorens egen Anthropic-nøkkel, som «Spør AI»).
// Diagnosen lages på serveren (miljo-overvaking.js → diagnose): svar, statuskode, svartid, utdrag av svaret,
// lag og felt i tjenesten, og historikken fra overvåkingen. Den inneholder ingen opplysninger om brukere.
// Ingen DOM – kan testes i Node.

export const HANDLINGER = {
  sjekk_igjen: 'Sjekk igjen nå',
  skjul_kilde: 'Skjul midlertidig i løsningen',
  endre_tjeneste: 'Åpne tjenesten med endringen',
  kontakt_leverandor: 'Kopier melding til leverandøren',
  ingen: '',
};
export const ALVORLIGHET = { lav: 'Lav', middels: 'Middels', hoy: 'Høy' };
export const HVOR = { leverandor: 'Hos leverandøren', konfigurasjon: 'I oppsettet i SkogIQ', nettverk: 'Nettverk eller DNS', skogiq: 'I SkogIQ-koden', ukjent: 'Ukjent' };

const TIME = 3600 * 1000;
const varighet = (ms) => (ms < TIME ? `${Math.max(1, Math.round(ms / 60000))} min` : ms < 48 * TIME ? `${Math.round(ms / TIME)} timer` : `${Math.round(ms / (24 * TIME))} døgn`);

// Feltnavn som filteret bruker (SQL/CQL): ord før en sammenligning.
export function filterFelt(filter) {
  if (!filter) return [];
  const uten = String(filter).replace(/'(?:[^']|'')*'/g, "''"); // tekstverdier ut
  return [...new Set([...uten.matchAll(/([A-Za-zÆØÅæøå_][\wÆØÅæøå.]*)\s*(?:=|<>|!=|<=|>=|<|>|\s+(?:NOT\s+)?IN\b|\s+(?:NOT\s+)?LIKE\b|\s+IS\b|\s+BETWEEN\b)/gi)].map((m) => m[1]).filter((f) => !/^(AND|OR|NOT)$/i.test(f)))];
}

// Faste forslag ut fra diagnosen. Gir [{ id, tittel, tekst, handling, endring? }], viktigst først.
export function regelForslag(d, { naa = Date.now() } = {}) {
  const ut = []; const leggTil = (id, tittel, tekst, handling = 'ingen', endring = null) => { if (!ut.some((x) => x.id === id)) ut.push({ id, tittel, tekst, handling, ...(endring ? { endring } : {}) }); };
  const proever = d.proever || []; const feil = proever.filter((p) => !p.ok);
  const nedeSiden = d.historikk?.sistOk ? naa - d.historikk.sistOk : null;
  const lenge = nedeSiden != null && nedeSiden > 24 * TIME;
  const ekstern = d.type === 'ekstern';
  for (const p of feil) {
    const kode = p.status || 0; const nett = p.nettfeil || '';
    if (/ENOTFOUND|EAI_AGAIN/.test(nett)) leggTil('dns', 'Adressen finnes ikke (DNS)', `Domenet ${p.vert || ''} svarer ikke i DNS. Tjenesten kan være flyttet eller lagt ned.${ekstern ? ' Sjekk adressen hos leverandøren og endre den.' : ''}`, ekstern ? 'endre_tjeneste' : 'kontakt_leverandor');
    else if (/CERT|SSL|TLS/i.test(nett)) leggTil('tls', 'Sertifikatfeil', 'Tjenesten har et ugyldig eller utløpt sertifikat. Dette må rettes hos leverandøren.', 'kontakt_leverandor');
    else if (p.tidsavbrudd || /ETIMEDOUT|ECONNRESET|ECONNREFUSED|UND_ERR/.test(nett)) leggTil('tid', 'Tjenesten svarer ikke', `Tjenesten svarte ikke innen fristen${nett ? ` (${nett})` : ''}. Ofte er dette midlertidig hos leverandøren.`, 'sjekk_igjen');
    else if (kode >= 300 && kode < 400) leggTil('flyttet', 'Tjenesten er flyttet', `Tjenesten omdirigerer${p.flyttetTil ? ` til ${p.flyttetTil}` : ''}. Bruk den nye adressen.`, ekstern && p.flyttetTil ? 'endre_tjeneste' : 'kontakt_leverandor', ekstern && p.flyttetTil ? { url: p.flyttetTil } : null);
    else if (kode === 401 || kode === 403) leggTil('tilgang', 'Ingen tilgang', `Tjenesten svarte ${kode}. Den krever nå innlogging eller nøkkel, eller blokkerer SkogIQ-serveren.`, 'kontakt_leverandor');
    else if (kode === 404) leggTil('404', 'Tjenesten eller laget finnes ikke', `Tjenesten svarte 404. Laget eller tjenesten er trolig flyttet eller har fått nytt navn.${d.lagliste?.length ? ' Se lagene tjenesten har nå, under.' : ''}`, ekstern ? 'endre_tjeneste' : 'kontakt_leverandor');
    else if (kode === 429) leggTil('429', 'For mange forespørsler', 'Leverandøren begrenser antall forespørsler. Overvåkingen sjekker hver halvtime, så dette går vanligvis over av seg selv.', 'sjekk_igjen');
    else if (kode >= 500) leggTil('5xx', 'Feil hos leverandøren', `Tjenesten svarte ${kode}. Feilen er hos leverandøren${lenge ? `, og har vart i ${varighet(nedeSiden)}` : ' og er ofte midlertidig'}.`, lenge ? 'kontakt_leverandor' : 'sjekk_igjen');
    else if (p.tjenestefeil) {
      const mangler = (d.filterFelt || []).filter((f) => d.felter?.length && !d.felter.some((x) => x.toLowerCase() === f.toLowerCase()));
      if (mangler.length) leggTil('felt', 'Filteret bruker felt som ikke finnes', `Feltene ${mangler.join(', ')} finnes ikke lenger i laget. Tjenesten har endret feltnavn.${ekstern ? ' Rett filteret.' : ' Filteret i SkogIQ-koden må oppdateres.'}`, ekstern ? 'endre_tjeneste' : 'kontakt_leverandor');
      else leggTil('tjenestefeil', 'Tjenesten gir feilmelding', `Tjenesten svarte: «${p.tjenestefeil}».`, ekstern ? 'endre_tjeneste' : 'kontakt_leverandor');
    } else if (p.feil) leggTil('innhold', 'Uventet svar', `${p.feil}. Tjenesten kan ha endret format.`, 'kontakt_leverandor');
  }
  if (d.lagMangler?.length) leggTil('lag', 'Laget finnes ikke lenger', `Tjenesten har ikke laget ${d.lagMangler.join(', ')} lenger.${d.lagliste?.length ? ` Lag som finnes: ${d.lagliste.slice(0, 8).map((l) => l.navn || l.id).join(', ')}.` : ''}`, ekstern ? 'endre_tjeneste' : 'kontakt_leverandor');
  const s = d.siste;
  if (s?.ok && d.tregGrense && s.ms > d.tregGrense) leggTil('treg', 'Tjenesten er treg', `Siste svar tok ${Math.round(s.ms / 100) / 10} s. Kartlag og PEFC-miljødata kan bli trege for brukerne.`, 'sjekk_igjen');
  if (s?.ok && s.antall === 0) leggTil('tom', 'Tjenesten er tom', 'Tjenesten svarer, men har ingen objekter. Dataene kan være midlertidig borte hos leverandøren.', 'kontakt_leverandor');
  if (s?.ok && s.antall > 0 && s.filtrert === 0) leggTil('filtertomt', 'Filteret tar bort alt', 'Ingen objekter passer filteret. Verdiene i tjenesten kan ha fått nye navn.', ekstern ? 'endre_tjeneste' : 'ingen');
  if (s?.ok && d.historikk?.forrigeAntall && s.antall != null && s.antall < d.historikk.forrigeAntall * 0.5) leggTil('fall', 'Mye færre objekter enn før', `Antallet falt fra ${d.historikk.forrigeAntall.toLocaleString('nb-NO')} til ${s.antall.toLocaleString('nb-NO')}. Sjekk om leverandøren har endret tjenesten.`, 'kontakt_leverandor');
  if (feil.length && lenge && d.vises) leggTil('skjul', 'Skjul kilden til den virker igjen', `Kilden har feilet i ${varighet(nedeSiden)}. Brukerne får tomme kartlag og ufullstendige PEFC-miljødata. Du kan skjule den midlertidig og slå den på igjen når den virker.`, 'skjul_kilde');
  if (!ut.length && !feil.length) leggTil('ok', 'Ingen feil funnet', 'Kilden svarer som den skal nå. Var det en feil tidligere, var den trolig midlertidig.', 'ingen');
  if (feil.length && !ut.some((x) => x.handling === 'sjekk_igjen')) leggTil('igjen', 'Sjekk på nytt', 'Kjør sjekken igjen for å se om feilen fortsatt er der.', 'sjekk_igjen');
  return ut;
}

// Det som sendes til KI: diagnosen uten administratorens navn eller e-post og med korte utdrag.
export function tilKi(d) {
  const { av, endretAv, ...ren } = d; // eslint-disable-line no-unused-vars
  const kort = (s, n) => (typeof s === 'string' && s.length > n ? `${s.slice(0, n)} …` : s);
  return { ...ren, tjeneste: ren.tjeneste ? (({ av: _a, endret: _e, ...t }) => t)(ren.tjeneste) : undefined, proever: (ren.proever || []).map((p) => ({ ...p, utdrag: kort(p.utdrag, 800) })), lagliste: (ren.lagliste || []).slice(0, 60), felter: (ren.felter || []).slice(0, 80), tjenester: (ren.tjenester || []).slice(0, 80) };
}

export const KI_SYSTEM = `Du er driftsassistent for SkogIQ.ai, en norsk skogbruksplan-app. Appen henter miljødata (nøkkelbiotoper, verneområder, naturtyper, arter, friluftsliv, kulturminner, artsfunn) fra offentlige karttjenester (ArcGIS REST, WMS, OGC API Features) hos NIBIO, Miljødirektoratet, Riksantikvaren, Artsdatabanken og andre. En server overvåker tjenestene hver halvtime.

Du får en diagnose av én kilde som feiler, er treg eller ser rar ut: forsøkene serveren nettopp gjorde (adresse, HTTP-status, svartid, nettverksfeil, utdrag av svaret), lag og felt tjenesten har nå, filteret som brukes, historikken og faste forslag fra regelverket. Finn den mest sannsynlige årsaken og foreslå konkrete tiltak administrator kan gjøre.

Regler:
- Skriv kort og konkret på norsk bokmål, for en administrator som ikke nødvendigvis er utvikler.
- Bygg på diagnosen. Gjett ikke på adresser, lag eller feltnavn som ikke står i diagnosen. Er du usikker, si det.
- Tiltak med handling "endre_tjeneste" er bare mulig for eksterne tjenester (type "ekstern"). Fyll da ut endring med ny adresse (url), lag-id-er (lag) og/eller filter, og list i "endrer" hvilke av dem du endrer. Lag må være id-er fra lagliste. Feltnavn i filteret må finnes i felter. Administrator tester endringen før den lagres.
- For innebygde kilder kan administrator ikke endre adressen. Bruk da "kontakt_leverandor", "sjekk_igjen" eller "skjul_kilde", og si om SkogIQ-koden må oppdateres (hvor = "skogiq").
- "skjul_kilde" bare når feilen har vart lenge eller gir feil data til brukerne.
- meldingTilLeverandor: en høflig, kort e-post til leverandøren som beskriver feilen med adresse, tidspunkt og svar, eller tom streng hvis ikke aktuelt. Ingen personopplysninger.`;

const ENDRING = { type: 'object', additionalProperties: false, required: ['endrer', 'url', 'lag', 'filter'], properties: { endrer: { type: 'array', items: { type: 'string', enum: ['url', 'lag', 'filter'] } }, url: { type: 'string' }, lag: { type: 'array', items: { type: 'string' } }, filter: { type: 'string' } } };
export const KI_SKJEMA = {
  type: 'object', additionalProperties: false, required: ['arsak', 'alvorlighet', 'hvor', 'tiltak', 'meldingTilLeverandor'],
  properties: {
    arsak: { type: 'string' },
    alvorlighet: { type: 'string', enum: Object.keys(ALVORLIGHET) },
    hvor: { type: 'string', enum: Object.keys(HVOR) },
    tiltak: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['tittel', 'beskrivelse', 'handling', 'endring'], properties: { tittel: { type: 'string' }, beskrivelse: { type: 'string' }, handling: { type: 'string', enum: Object.keys(HANDLINGER) }, endring: ENDRING } } },
    meldingTilLeverandor: { type: 'string' },
  },
};

// Sjekker KI-svaret mot diagnosen: endringer bare for eksterne tjenester, lag som finnes, og bare https-adresser.
export function rensKiSvar(s, d) {
  if (!s || typeof s !== 'object') throw new Error('Tomt svar fra KI');
  const lagOk = new Set((d.lagliste || []).map((l) => String(l.id)));
  const tiltak = (Array.isArray(s.tiltak) ? s.tiltak : []).slice(0, 8).map((t) => {
    let handling = HANDLINGER[t.handling] !== undefined ? t.handling : 'ingen'; let endring = null;
    if (handling === 'endre_tjeneste') {
      if (d.type !== 'ekstern') handling = 'kontakt_leverandor';
      else {
        const e = t.endring || {}; endring = {};
        if (e.endrer?.includes('url') && /^https:\/\/[^\s]+$/.test(e.url || '')) endring.url = e.url;
        if (e.endrer?.includes('lag') && Array.isArray(e.lag)) { const l = e.lag.map(String).filter((x) => !lagOk.size || lagOk.has(x)); if (l.length) endring.lag = l; }
        if (e.endrer?.includes('filter') && typeof e.filter === 'string') endring.filter = e.filter.slice(0, 2000);
        if (!Object.keys(endring).length) { endring = null; handling = 'ingen'; }
      }
    }
    return { tittel: String(t.tittel || '').slice(0, 160), beskrivelse: String(t.beskrivelse || '').slice(0, 1500), handling, ...(endring ? { endring } : {}) };
  });
  return { arsak: String(s.arsak || '').slice(0, 2000), alvorlighet: ALVORLIGHET[s.alvorlighet] ? s.alvorlighet : 'middels', hvor: HVOR[s.hvor] ? s.hvor : 'ukjent', tiltak, meldingTilLeverandor: String(s.meldingTilLeverandor || '').slice(0, 4000) };
}
