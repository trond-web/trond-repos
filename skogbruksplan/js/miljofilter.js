// Miljøfilter: hvilke miljødata som vises i SkogIQ.ai (kartlag, PEFC-miljødata, kommuneanalyse og artsfilter), og hvilke
// kilder som overvåkes i admin. Én kilde for utvalgene som før lå spredt i naturdata.js, pefc-data.js og artsfilter.js.
// STANDARD er utvalget slik det var før filteret kom. Administrator endrer filteret i admin (admin-miljo.js), serveren
// lagrer det (miljo-overvaking.js), og appen henter det fra /api/miljofilter ved oppstart (hentMiljofilter).
// Ingen DOM – brukes både i nettleseren og på serveren, og testes i Node.

export const MD = 'https://kart.miljodirektoratet.no/arcgis/rest/services';
const HB13_OPPHAV = "Opphav = 'Naturtyper på land og i ferskvann (HB13)'";

// Kildene. sjekk = hvordan overvåkingen tester kilden: arcgis (tjeneste/lag, antall objekter totalt og med filteret),
// url (svar med riktig innhold), ogc (OGC API Features, numberMatched) eller artskart (antall funn i et testområde).
export const KILDER = [
  { id: 'mis', navn: 'Nøkkelbiotoper (MiS)', eier: 'NIBIO', brukes: 'PEFC-miljødata, AR i felt', sjekk: [{ type: 'url', url: 'https://wms.nibio.no/cgi-bin/mis?SERVICE=WMS&REQUEST=GetCapabilities', inneholder: 'Nokkelbiotop' }] },
  { id: 'vern', navn: 'Verneområder', eier: 'Miljødirektoratet', brukes: 'PEFC-miljødata, AR i felt', sjekk: [{ type: 'arcgis', lag: 'vern/MapServer/0' }] },
  { id: 'hb13', navn: 'Naturtyper (DN-håndbok 13)', eier: 'Miljødirektoratet', brukes: 'PEFC-miljødata', sjekk: [{ type: 'arcgis', lag: 'naturtyper_kuverdi/MapServer/0', grunn: HB13_OPPHAV, filter: (f) => hb13Where(f) }] },
  { id: 'nin', navn: 'Naturtyper (NiN)', eier: 'Miljødirektoratet', brukes: 'Kartlag, kommuneanalyse, driftsveg, PEFC-miljødata', sjekk: [{ type: 'arcgis', lag: 'naturtyper_nin/MapServer/0', filter: (f) => ninWhere(f) }] },
  { id: 'utvalgte', navn: 'Utvalgte naturtyper', eier: 'Miljødirektoratet', brukes: 'PEFC-miljødata', sjekk: [{ type: 'arcgis', lag: 'naturtyper_utvalgte2/MapServer/0' }] },
  { id: 'art', navn: 'Arter av nasjonal forvaltningsinteresse', eier: 'Miljødirektoratet', brukes: 'Kartlag, kommuneanalyse, driftsveg, PEFC-miljødata', sjekk: [{ type: 'arcgis', lag: 'artfunksjon/MapServer/0', filter: (f) => artWhere(f) }] },
  { id: 'friluft', navn: 'Friluftslivsområder', eier: 'Miljødirektoratet', brukes: 'PEFC-miljødata', sjekk: [{ type: 'arcgis', lag: 'friluftsliv_kartlagt/MapServer/0', filter: (f) => friluftWhere(f) }] },
  { id: 'kultur', navn: 'Kulturminner', eier: 'Riksantikvaren', brukes: 'Kartlag, kartbilde og PDF, kommuneanalyse, PEFC-miljødata', sjekk: [
    { type: 'ogc', url: 'https://api.ra.no/LokaliteterEnkeltminnerOgSikringssoner/collections/sikringssoner/items?f=json&limit=1', navn: 'sikringssoner (api.ra.no)' },
    { type: 'url', url: 'https://kart.ra.no/wms/kulturminner2?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=Lokaliteter&STYLES=&FORMAT=image/png&TRANSPARENT=TRUE&SRS=EPSG:25832&BBOX=597000,6642000,598000,6643000&WIDTH=64&HEIGHT=64', bilde: true, navn: 'kartet (kart.ra.no)' },
  ] },
  { id: 'artskart', navn: 'Artsfunn (Artskart)', eier: 'Artsdatabanken', brukes: 'Artsfilter i bestandet', sjekk: [{ type: 'artskart' }] },
  { id: 'rodliste', navn: 'Norsk rødliste for arter 2021', eier: 'Artsdatabanken', brukes: 'Artsfilter (livsmiljø)', sjekk: [{ type: 'url', url: 'https://lister.artsdatabanken.no/odata/v1/SpeciesAssessment2021?$top=1&$select=id', inneholder: '"value"' }], utenVis: true },
];

// Valgene i admin. Rekkefølgen her er rekkefølgen i skjemaet.
export const NIN_KVALITET = { 1: 'Svært høy', 2: 'Høy', 3: 'Moderat', 4: 'Lav', 5: 'Svært lav' };
export const HB13_VERDI = ['Svært stor verdi', 'Stor verdi', 'Middels verdi', 'Noe verdi'];
export const RODLISTE = { CR: 'Kritisk truet (CR)', EN: 'Sterkt truet (EN)', VU: 'Sårbar (VU)', NT: 'Nær truet (NT)', DD: 'Datamangel (DD)', LC: 'Livskraftig (LC)' };
export const ARTSFUNKSJON = { 1: 'Beiteområde', 2: 'Trekkvei', 3: 'Hiområde', 4: 'Myteområde', 5: 'Overnattingsområde', 6: 'Rasteområde', 7: 'Spill-/parringsområde', 8: 'Yngleområde', 9: 'Leveområde' };
export const FRILUFT = { sværtViktigFriluftslivsområde: 'Svært viktig', viktigFriluftslivsområde: 'Viktig', registrertFriluftslivsområde: 'Registrert', ikkeVerdisattFriluftslivsområde: 'Ikke verdisatt' };

// Utvalget slik det var før filteret kom (endres ikke uten at standarden skal endres).
export const STANDARD = Object.freeze({
  mis: { vis: true },
  vern: { vis: true },
  hb13: { vis: true, verdier: ['Svært stor verdi', 'Stor verdi', 'Middels verdi'] },
  nin: { vis: true, maksKvalitet: 3, truet: true },
  utvalgte: { vis: true },
  art: { vis: true, rodliste: ['CR', 'EN', 'VU', 'NT'], prioritert: true, funksjoner: [3, 7, 8] },
  friluft: { vis: true, verdier: ['sværtViktigFriluftslivsområde', 'viktigFriluftslivsområde'] },
  kultur: { vis: true },
  artskart: { vis: true, kategorier: ['CR', 'EN', 'VU', 'NT', 'DD'] },
});

const klon = (o) => JSON.parse(JSON.stringify(o));
const utvalg = (liste, lov, std) => (Array.isArray(liste) ? [...new Set(liste.map((x) => (typeof lov[0] === 'number' ? Number(x) : String(x))).filter((x) => lov.includes(x)))].sort((a, b) => lov.indexOf(a) - lov.indexOf(b)) : [...std]);

// Gjør et filter fra serveren eller skjemaet trygt: ukjente kilder og verdier fjernes, manglende felt får standardverdien.
export function rensFilter(f = {}) {
  const ut = klon(STANDARD);
  for (const id of Object.keys(ut)) {
    const x = f?.[id]; if (!x || typeof x !== 'object') continue;
    if (typeof x.vis === 'boolean') ut[id].vis = x.vis;
  }
  if (f?.hb13) ut.hb13.verdier = utvalg(f.hb13.verdier, HB13_VERDI, STANDARD.hb13.verdier);
  if (f?.nin) { const k = Number(f.nin.maksKvalitet); if (k >= 1 && k <= 5 && Number.isInteger(k)) ut.nin.maksKvalitet = k; if (typeof f.nin.truet === 'boolean') ut.nin.truet = f.nin.truet; }
  if (f?.art) { ut.art.rodliste = utvalg(f.art.rodliste, ['CR', 'EN', 'VU', 'NT', 'DD', 'LC'], STANDARD.art.rodliste); if (typeof f.art.prioritert === 'boolean') ut.art.prioritert = f.art.prioritert; ut.art.funksjoner = utvalg(f.art.funksjoner, [1, 2, 3, 4, 5, 6, 7, 8, 9], STANDARD.art.funksjoner); }
  if (f?.friluft) ut.friluft.verdier = utvalg(f.friluft.verdier, Object.keys(FRILUFT), STANDARD.friluft.verdier);
  if (f?.artskart) ut.artskart.kategorier = utvalg(f.artskart.kategorier, ['CR', 'EN', 'VU', 'NT', 'DD', 'LC'], STANDARD.artskart.kategorier);
  return ut;
}

// Kildene der filteret avviker fra standarden (til admin og testene).
export const avvik = (f) => Object.keys(STANDARD).filter((id) => JSON.stringify(rensFilter(f)[id]) !== JSON.stringify(STANDARD[id]));

// ---------- filteret som gjelder i denne nettleseren / på serveren ----------
let aktivt = rensFilter();
const lyttere = new Set();
export const miljofilter = () => aktivt;
export function settMiljofilter(f) { aktivt = rensFilter(f); for (const l of lyttere) { try { l(aktivt); } catch { /* lytteren feilet */ } } return aktivt; }
export const vedEndring = (fn) => { lyttere.add(fn); return () => lyttere.delete(fn); };
export const vis = (id, f = aktivt) => f[id]?.vis !== false;

// ---------- utvalg (ArcGIS where, kartlag og tester per objekt) ----------
const sql = (v) => `'${String(v).replace(/'/g, "''")}'`;
export function hb13Where(f = aktivt) { const v = f.hb13.verdier; return v.length ? `${HB13_OPPHAV} AND Verdikategori IN (${v.map(sql).join(',')})` : '1=0'; }
export function artWhere(f = aktivt) {
  const a = f.art; const deler = [...a.rodliste.map((k) => `roedlisteStatus LIKE '${k}%'`), ...(a.prioritert ? ['prioritertArt=1'] : []), ...(a.funksjoner.length ? [`funksjon IN (${a.funksjoner.join(',')})`] : [])];
  return deler.length ? deler.join(' OR ') : '1=0';
}
export function friluftWhere(f = aktivt) { const v = f.friluft.verdier; return v.length ? `omraadeverdi IN (${v.map(sql).join(',')})` : '1=0'; }
const TRUET_NIN = 'UK_Truet=1 OR UK_NærTruet=1';
export function ninWhere(f = aktivt) { return `Lokalitetskvalitet <= ${f.nin.maksKvalitet}${f.nin.truet ? ` OR ${TRUET_NIN}` : ''}`; }
// Kartlaget (ArcGIS export): lag 2–6 er kvalitet 1–5, lag 7 er ikke kvalitetsvurdert. Lag over grensen tas med bare for
// truede og nær truede naturtyper (når det er valgt).
export function ninEksport(f = aktivt) {
  const lag = []; const defs = {};
  for (let k = 1; k <= 6; k++) {
    const id = k + 1; const innenfor = k <= 5 && k <= f.nin.maksKvalitet;
    if (innenfor) lag.push(id); else if (f.nin.truet) { lag.push(id); defs[id] = TRUET_NIN; }
  }
  return { tjeneste: 'naturtyper_nin', lag: `show:${lag.length ? lag.join(',') : '-1'}`, defs };
}
export const artEksport = (f = aktivt) => ({ tjeneste: 'artfunksjon', lag: 'show:0', defs: { 0: artWhere(f) } });
// Per objekt. Kart og kommuneanalyse: kvalitet innenfor grensen, eller truet/nær truet. PEFC: kvalitet innenfor grensen,
// og lokaliteter uten kvalitetsvurdering tas med (slik PEFC-modulen alltid har gjort).
export const ninMed = (n, f = aktivt) => (n.kvalitet && n.kvalitet <= f.nin.maksKvalitet) || (f.nin.truet && (n.truet || n.naerTruet));
export const ninMedPefc = (kv, f = aktivt) => !kv || kv <= f.nin.maksKvalitet;
export const artMed = ({ rodliste, prioritert, funksjon }, f = aktivt) => f.art.rodliste.includes(rodliste) || (f.art.prioritert && !!prioritert) || f.art.funksjoner.includes(Number(funksjon));
export const artskartStatus = (f = aktivt) => f.artskart.kategorier.join(',');

// ---------- appen: hent filteret fra serveren (huskes for bruk uten nett) ----------
// Eksterne tjenester (js/miljo-eksterne.js) følger med: listen og adressen til serveren som henter dem.
let eksterne = []; let base = '';
export const eksterneTjenester = () => eksterne;
export const tjenesteBase = () => base;
export function settEksterne(liste, b = base) { eksterne = Array.isArray(liste) ? liste.filter((t) => t && t.id && t.vis !== false) : []; base = b; }
const LS = 'skogiq-miljofilter';
export async function hentMiljofilter(b = '', { hent = fetch, lager = globalThis.localStorage } = {}) {
  base = b;
  try { const l = lager?.getItem(LS); if (l) { const d = JSON.parse(l); settEksterne(d.eksterne, b); settMiljofilter(d.filter); } } catch { /* privat modus eller ødelagt */ }
  try {
    const r = await hent(`${b}/api/miljofilter`, { cache: 'no-store' }); if (!r.ok) return aktivt;
    const d = await r.json(); settEksterne(d.eksterne, b); settMiljofilter(d.filter);
    try { lager?.setItem(LS, JSON.stringify({ filter: aktivt, eksterne })); } catch { /* fullt eller privat */ }
  } catch { /* uten nett: forrige eller standard */ }
  return aktivt;
}
