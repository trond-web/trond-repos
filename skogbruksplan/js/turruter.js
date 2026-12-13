// Turrutebasen (Kartverket): merkede fotruter, skiløyper, sykkelruter og andre friluftsruter.
// Åpen WFS uten attributter – rutetypen kommer fra hvilket lag linjen ligger i. Linjer som henger sammen,
// slås sammen til én rute. Brukes i PEFC-datagrunnlaget (krav 3, 6 og 11) og i landskapsplanen (krav 4).
import { utmTilGeo } from './proj.js';
import { kjedeSammen, lengdeM } from './veier.js';

export const TURRUTE_WFS = 'https://wms.geonorge.no/skwms1/wms.friluftsruter2';
export const TYPER = {
  Fotrute: { navn: 'Merket fotrute', kort: 'fotrute' },
  Skiloype: { navn: 'Skiløype', kort: 'skiløype' },
  Sykkelrute: { navn: 'Sykkelrute', kort: 'sykkelrute' },
  AnnenRute: { navn: 'Annen friluftsrute', kort: 'annen rute' },
};

// bb = [minLon, minLat, maxLon, maxLat]. EPSG:4326 som URN har aksene lat, lon.
export const turruteUrl = (lag, bb) => `${TURRUTE_WFS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=ms:${lag}&srsName=urn:ogc:def:crs:EPSG::25833&count=5000&bbox=${[bb[1], bb[0], bb[3], bb[2]].map((v) => v.toFixed(6)).join(',')},urn:ogc:def:crs:EPSG::4326`;

// Linjene i et GML 3.2-svar som lister av [lon, lat].
export function tolkGml(tekst) {
  const ut = [];
  for (const m of String(tekst).matchAll(/<gml:posList[^>]*>([^<]+)<\/gml:posList>/g)) {
    const t = m[1].trim().split(/\s+/).map(Number);
    const l = [];
    for (let i = 0; i + 1 < t.length; i += 2) if (Number.isFinite(t[i]) && Number.isFinite(t[i + 1])) l.push(utmTilGeo(t[i], t[i + 1], 33).map((v) => Math.round(v * 1e7) / 1e7));
    if (l.length >= 2) ut.push(l);
  }
  return ut;
}

// Henter alle rutetyper i boksen. Gir [{ lag, navn, geometri (MultiLineString), lengde }].
export async function hentTurruter(bb, { hent = fetch } = {}) {
  const ut = [];
  await Promise.all(Object.keys(TYPER).map(async (lag) => {
    const r = await hent(turruteUrl(lag, bb));
    if (!r.ok) throw new Error(`Kartverket (Turrutebasen) svarte ${r.status}`);
    const tekst = await r.text();
    if (/ExceptionReport/.test(tekst)) throw new Error('Kartverket (Turrutebasen) ga en feilmelding');
    const linjer = tolkGml(tekst);
    for (const deler of kjedeSammen(linjer)) {
      const geometri = { type: 'MultiLineString', coordinates: deler };
      ut.push({ lag, navn: TYPER[lag].navn, geometri, lengde: Math.round(lengdeM(geometri)) });
    }
  }));
  return ut.sort((a, b) => Object.keys(TYPER).indexOf(a.lag) - Object.keys(TYPER).indexOf(b.lag) || b.lengde - a.lengde);
}
