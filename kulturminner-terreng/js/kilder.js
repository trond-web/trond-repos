// Datakilder (alle tillater CORS, ingen nøkkel):
//  - Høydemodell DTM 1 m (Nasjonal detaljert høydemodell) fra Kartverkets WCS, levert i EPSG:4326 slik at
//    rutenettet ligger rett i kartet.
//  - Registrerte kulturminner (lokaliteter og enkeltminner fra Askeladden) fra Geonorge WFS.
//  - Stedsnavn og adresser fra Kartverket.
// Ingen DOM – kan testes i Node.

export const URL = {
  wcs: 'https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833',
  hoydeWms: 'https://wms.geonorge.no/skwms1/wms.hoyde-dtm-nhm-25833',
  kulturminnerWfs: 'https://wfs.geonorge.no/skwms1/wfs.kulturminner',
  kulturminnerWms: 'https://kart.ra.no/wms/kulturminner2',
  stedsnavn: 'https://ws.geonorge.no/stedsnavn/v1/navn',
  adresser: 'https://ws.geonorge.no/adresser/v1/sok',
};

const M_PER_GRAD_LAT = 111320;
export const mPerGradLon = (lat) => M_PER_GRAD_LAT * Math.cos(lat * Math.PI / 180);

// Kvadrat med side s meter rundt [lat, lon] → { vest, sor, ost, nord, bredde, hoyde, dx, dy } der bredde/høyde er
// antall piksler (ca. 1 m) og dx/dy er meter per piksel.
export function omrade(lat, lon, side, oppl = 1) {
  const dLat = side / 2 / M_PER_GRAD_LAT; const dLon = side / 2 / mPerGradLon(lat);
  const n = Math.round(side / oppl);
  return { vest: lon - dLon, sor: lat - dLat, ost: lon + dLon, nord: lat + dLat, bredde: n, hoyde: n, dx: side / n, dy: side / n, lat, lon, side };
}

export function wcsUrl(o) {
  const q = new URLSearchParams({
    service: 'WCS', request: 'GetCoverage', version: '1.0.0', coverage: 'nhm_dtm_topo_25833', crs: 'EPSG:4326',
    bbox: [o.vest, o.sor, o.ost, o.nord].map((v) => v.toFixed(7)).join(','), width: String(o.bredde), height: String(o.hoyde),
    format: 'GeoTIFF', interpolation: 'bilinear',
  });
  return `${URL.wcs}?${q}`;
}

export function wfsUrl(type, o, antall = 1000) {
  const q = new URLSearchParams({
    service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: `app:${type}`, count: String(antall),
    bbox: `${o.sor},${o.vest},${o.nord},${o.ost},urn:ogc:def:crs:EPSG::4258`,
  });
  return `${URL.kulturminnerWfs}?${q}`;
}

const VERN = { AUT: 'Automatisk fredet', VED: 'Vedtaksfredet', FOR: 'Forskriftsfredet', FPG: 'Fredet etter eldre lov', MID: 'Midlertidig fredet', LIST: 'Listeført', KOM: 'Kommunalt listeført', STAT: 'Statlig listeført', PBL: 'Regulert til bevaring', UAV: 'Uavklart vernestatus', IKKEV: 'Ikke vernet', IKKE: 'Ikke fredet', FJE: 'Fjernet', OPP: 'Fredning opphevet' };
export const vernTekst = (k) => VERN[k] || (k ? `Vernetype ${k}` : 'Ukjent vernestatus');
const KATEGORI = { 'L-ARK': 'Arkeologisk lokalitet', 'L-BVF': 'Bygninger og anlegg', 'L-KRK': 'Kirkested', 'E-ARK': 'Arkeologisk minne', 'E-BYG': 'Bygning', 'E-UTE': 'Anlegg', 'E-KRK': 'Kirke', 'E-TEK': 'Teknisk minne', 'E-BER': 'Bergkunst', 'E-RUI': 'Ruin' };
export const kategoriTekst = (k) => KATEGORI[k] || k || '';

const avkod = (s) => String(s || '').replace(/&#xd;/gi, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").trim();

// GML posList i EPSG::4258 (lat lon) → [[lon, lat], ...]
function ring(tekst) {
  const t = tekst.trim().split(/\s+/).map(Number); const ut = [];
  for (let i = 0; i + 1 < t.length; i += 2) ut.push([t[i + 1], t[i]]);
  return ut;
}

// Parser lokaliteter/enkeltminner fra WFS-svaret.
export function parseKulturminner(xml, type) {
  const ut = [];
  for (const [, innhold] of String(xml).matchAll(new RegExp(`<app:${type}\\b[^>]*>([\\s\\S]*?)</app:${type}>`, 'g'))) {
    const f = (n) => { const m = new RegExp(`<app:${n}>([^<]*)</app:${n}>`).exec(innhold); return m ? avkod(m[1]) : null; };
    const polygoner = [];
    for (const [, poly] of innhold.matchAll(/<gml:Polygon\b[^>]*>([\s\S]*?)<\/gml:Polygon>/g)) {
      const ringer = [...poly.matchAll(/<gml:posList[^>]*>([^<]+)<\/gml:posList>/g)].map((m) => ring(m[1]));
      if (ringer.length) polygoner.push(ringer);
    }
    const punkter = [...innhold.matchAll(/<gml:Point\b[^>]*>\s*<gml:pos[^>]*>([^<]+)<\/gml:pos>/g)].map((m) => ring(m[1])[0]);
    const linjer = [...innhold.matchAll(/<gml:(?:LineString|Curve)\b[^>]*>[\s\S]*?<gml:posList[^>]*>([^<]+)<\/gml:posList>/g)].map((m) => ring(m[1]));
    const geometri = polygoner.length ? { type: 'MultiPolygon', coordinates: polygoner }
      : punkter.length ? (punkter.length === 1 ? { type: 'Point', coordinates: punkter[0] } : { type: 'MultiPoint', coordinates: punkter })
        : linjer.length ? { type: 'MultiLineString', coordinates: linjer } : null;
    if (!geometri) continue;
    const id = f('kulturminneId') || f('lokalId');
    ut.push({
      type, id, navn: f('navn') || (type === 'Lokalitet' ? 'Lokalitet' : 'Enkeltminne'), info: f('informasjon'),
      kategori: f(type === 'Lokalitet' ? 'lokalitetskategori' : 'enkeltminnekategori'), art: f(type === 'Lokalitet' ? 'lokalitetsart' : 'enkeltminneart'),
      vern: f('vernetype'), synlig: f('synlig'), noyaktighet: Number(f('nøyaktighet')) || null,
      lenke: f('linkKulturminnesøk') || (id ? `https://kulturminnesok.no/ra/lokalitet/${id.split('-')[0]}` : null), askeladden: f('linkAskeladden'),
      geometri,
    });
  }
  return ut;
}

export const erArkeologisk = (k) => /ARK/.test(k.kategori || '');
export const erFjernet = (k) => k.vern === 'FJE';

async function hentTekst(url, { hent = fetch, signal } = {}) {
  const r = await hent(url, { signal });
  if (!r.ok) throw new Error(`HTTP ${r.status} fra ${new globalThis.URL(url).host}`);
  return r.text();
}

export async function hentDtm(o, { hent = fetch, signal } = {}) {
  const r = await hent(wcsUrl(o), { signal });
  if (!r.ok) throw new Error(`Høydemodellen svarte ${r.status}`);
  const type = r.headers.get('content-type') || '';
  if (!/tiff/.test(type)) { const t = await r.text(); throw new Error(`Høydemodellen svarte ikke med data: ${t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}`); }
  return r.arrayBuffer();
}

export async function hentKulturminner(o, valg = {}) {
  const [lok, enk] = await Promise.all(['Lokalitet', 'Enkeltminne'].map((t) => hentTekst(wfsUrl(t, o), valg).then((x) => parseKulturminner(x, t))));
  return { lokaliteter: lok, enkeltminner: enk };
}

// Søk etter stedsnavn og adresser. Gir [{ navn, beskrivelse, lat, lon }].
export async function sok(tekst, { hent = fetch, signal } = {}) {
  const t = tekst.trim(); if (t.length < 2) return [];
  const m = /^\s*(-?\d{1,2}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)\s*$/.exec(t);
  if (m) { const lat = Number(m[1].replace(',', '.')); const lon = Number(m[2].replace(',', '.')); return [{ navn: `${lat.toFixed(5)}, ${lon.toFixed(5)}`, beskrivelse: 'Koordinat', lat, lon }]; }
  const [sn, ad] = await Promise.allSettled([
    hent(`${URL.stedsnavn}?${new URLSearchParams({ sok: `${t}*`, fuzzy: 'true', treffPerSide: '8', utkoordsys: '4258' })}`, { signal }).then((r) => r.json()),
    hent(`${URL.adresser}?${new URLSearchParams({ sok: t, treffPerSide: '5', utkoordsys: '4258' })}`, { signal }).then((r) => r.json()),
  ]);
  const ut = [];
  if (ad.status === 'fulfilled') for (const a of ad.value.adresser || []) if (a.representasjonspunkt) ut.push({ navn: a.adressetekst, beskrivelse: `Adresse, ${a.poststed || a.kommunenavn || ''}`.replace(/, $/, ''), lat: a.representasjonspunkt.lat, lon: a.representasjonspunkt.lon });
  if (sn.status === 'fulfilled') for (const s of sn.value.navn || []) if (s.representasjonspunkt) ut.push({ navn: s.skrivemåte, beskrivelse: [s.navneobjekttype, s.kommuner?.[0]?.kommunenavn].filter(Boolean).join(', '), lat: s.representasjonspunkt.nord, lon: s.representasjonspunkt.øst });
  return ut.slice(0, 10);
}
