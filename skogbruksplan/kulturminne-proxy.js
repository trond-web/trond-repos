// Mellomledd til Riksantikvarens kulturminnekart (WMS) for kartbilde og PDF (js/kartbilde-ui.js).
// kart.ra.no tillater ikke at nettleseren leser bildene (CORS), så de kunne ikke tegnes inn i lerretet. Bare GetMap
// med de kjente kulturminnelagene, PNG og høyst 2048 × 2048 piksler slippes gjennom. Parameterne bygges på nytt her,
// så ingenting annet sendes videre. Ingen opplysninger om brukeren sendes til Riksantikvaren, og ingenting lagres på disk:
// bildene bufres en kort stund i minnet. Åpent som kartflisene (bilder lastes uten innlogging), med grense per IP.
export const RA_WMS = 'https://kart.ra.no/wms/kulturminner2';
export const RA_LAG = ['Lokaliteter', 'Sikringssoner', 'Lokalitetsikoner'];
const TALL = /^-?\d{1,8}(\.\d{1,10})?$/;

// Gir adressen hos Riksantikvaren, eller null når forespørselen ikke er et gyldig kartbilde av kulturminnelagene.
export function kulturminneUrl(sok) {
  const p = new Map(); for (const [k, v] of new URLSearchParams(sok)) p.set(k.toUpperCase(), v);
  if ((p.get('SERVICE') || 'WMS').toUpperCase() !== 'WMS' || (p.get('REQUEST') || '').toUpperCase() !== 'GETMAP') return null;
  const versjon = p.get('VERSION') || '1.3.0'; if (!['1.1.1', '1.3.0'].includes(versjon)) return null;
  const lag = String(p.get('LAYERS') || '').split(','); if (!lag.length || lag.some((l) => !RA_LAG.includes(l))) return null;
  const crs = p.get(versjon === '1.3.0' ? 'CRS' : 'SRS') || p.get('CRS') || p.get('SRS'); if (!/^EPSG:\d{4,5}$/.test(crs || '')) return null;
  const bbox = String(p.get('BBOX') || '').split(','); if (bbox.length !== 4 || !bbox.every((v) => TALL.test(v))) return null;
  const [w, h] = ['WIDTH', 'HEIGHT'].map((k) => Number(p.get(k))); if (![w, h].every((v) => Number.isInteger(v) && v >= 1 && v <= 2048)) return null;
  if ((p.get('FORMAT') || 'image/png') !== 'image/png') return null;
  const ut = new URLSearchParams({ SERVICE: 'WMS', REQUEST: 'GetMap', VERSION: versjon, LAYERS: lag.join(','), STYLES: '', FORMAT: 'image/png', TRANSPARENT: 'TRUE', [versjon === '1.3.0' ? 'CRS' : 'SRS']: crs, BBOX: bbox.join(','), WIDTH: String(w), HEIGHT: String(h) });
  return `${RA_WMS}?${ut}`;
}

export function lagKulturminneProxy({ hent = fetch, maks = 300, levetid = 15 * 60 * 1000 } = {}) {
  const buffer = new Map();
  return async (url) => {
    const naa = Date.now(); const b = buffer.get(url);
    if (b && naa - b.tid < levetid) return b.png;
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await hent(url, { signal: ctrl.signal, headers: { 'User-Agent': 'SkogIQ.ai (skogiq-production.up.railway.app)' } });
      if (!r.ok) throw new Error(`Riksantikvaren svarte ${r.status}`);
      if (!/^image\/png/.test(r.headers.get('content-type') || '')) throw new Error('Riksantikvaren svarte ikke med et bilde');
      const png = Buffer.from(await r.arrayBuffer());
      if (buffer.size >= maks) buffer.delete(buffer.keys().next().value);
      buffer.set(url, { tid: naa, png }); return png;
    } finally { clearTimeout(t); }
  };
}

export function kulturminneApi(proxy, req, res, sti, ekstraHoder = {}, corsFor = () => ({}), begrens = null) {
  if (sti !== '/api/kulturminner/wms') return false;
  const cors = corsFor(req);
  const feil = (s, t) => { res.writeHead(s, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...cors, ...ekstraHoder }); res.end(t); return true; };
  if (req.method !== 'GET') return feil(405, 'Metoden er ikke tillatt');
  if (!proxy) return feil(503, 'Kulturminnekartet er ikke slått på');
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (begrens && !begrens(ip)) return feil(429, 'For mange forespørsler. Prøv igjen om litt.');
  const url = kulturminneUrl(new URL(req.url, 'http://x').search);
  if (!url) return feil(400, 'Ugyldig kartforespørsel');
  proxy(url).then((png) => { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=900', ...cors, ...ekstraHoder }); res.end(png); })
    .catch((e) => feil(502, e.name === 'AbortError' ? 'Riksantikvaren svarte ikke' : e.message));
  return true;
}
