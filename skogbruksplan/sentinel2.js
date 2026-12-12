// Nyeste satellittbilder: Sentinel-2 (Copernicus, ESA) nivå 2A som Cloud Optimized GeoTIFF på AWS Open Data
// (s3://sentinel-cogs, «Sentinel-2 Cloud-Optimized GeoTIFFs», åpne data uten nøkkel). Nye scener kommer hvert 2.–5. døgn,
// så bildene fra inneværende sommer er med. Serveren henter bare de bitene som trengs (HTTP Range) og lager:
//   * rådata (ra): skyfri sammenstilling for sommeren (juni–august) av hogstindeksen NBR = (NIR − SWIR2) / (NIR + SWIR2),
//     per piksel i en kartflis på zoom 14 (ca. 5 m piksler i Norge, satellittens 10 m). Brukes til å finne hogde og åpne flater.
//   * bilde: fargebilde (sant fargebilde, TCI) fra de minst skyete scenene, som kartfliser (PNG) på zoom 13–16.
//   * info: datoene for scenene som er brukt.
// Skyer, skygge og snø fjernes med scenenes egen klassifisering (SCL). Sammenstillingen er medianen av de beste scenene.
// Ingen personopplysninger: AWS ser bare hvilke filer og bytes serveren ber om, ikke hvem som spør.
import { inflateSync, deflateSync, gzipSync } from 'node:zlib';
import { lesHode, NORGE } from './trehoyde.js';
import { geoTilUtm } from './js/proj.js';

export const KILDE = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com';
const PREFIKS = 'sentinel-s2-l2a-cogs';
export const ZOOM = 14; // rådata
export const RA_ZOOM = { min: 12, maks: 14 }; // zoom 12–13: grovere rådata (ca. 20 m) for store områder, f.eks. en hel kommune
export const BILDE_ZOOM = { min: 13, maks: 16 };
export const FORSTE_AAR = 2017;
export const MAANEDER = [6, 7, 8];
export const MAKS_SKY = 60; // scener med mer skyer enn dette (prosent av hele scenen) brukes ikke
export const SCENER_RA = 5; // antall scener i sammenstillingen
export const SCENER_BILDE = 3;
export const GYLDIG_SCL = new Set([4, 5, 6]); // vegetasjon, bar mark, vann – alt annet (skyer, skygge, snø, mangler) hoppes over
export const INGEN = 255; // ingen data i rådata
const FLIS = 256;

// ---------- MGRS (Sentinel-2-rutene på 100 × 100 km) ----------
export function utmSone(lon, lat) {
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) return 32; // unntaket for Vestlandet
  if (lat >= 72 && lat < 84) { if (lon >= 0 && lon < 9) return 31; if (lon >= 9 && lon < 21) return 33; if (lon >= 21 && lon < 33) return 35; if (lon >= 33 && lon < 42) return 37; }
  return Math.floor((lon + 180) / 6) + 1;
}
export function mgrs(lon, lat) {
  const sone = utmSone(lon, lat); const [E, N] = geoTilUtm(lon, lat, sone);
  const band = 'CDEFGHJKLMNPQRSTUVWX'[Math.max(0, Math.min(19, Math.floor((lat + 80) / 8)))];
  const kol = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'][(sone - 1) % 3][Math.floor(E / 100000) - 1];
  const rad = 'ABCDEFGHJKLMNPQRSTUV'[(Math.floor(N / 100000) + (sone % 2 === 0 ? 5 : 0)) % 20];
  return { sone, band, kvadrat: `${kol}${rad}`, rute: `${sone}${band}${kol}${rad}`, E, N };
}

const lonFra = (v, n) => (v / n) * 360 - 180;
const latFra = (v, n) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * v) / n))) * 180) / Math.PI;
export function flisGyldig(z, x, y, { min = ZOOM, maks = ZOOM } = {}) {
  if (![z, x, y].every(Number.isInteger) || z < min || z > maks) return false;
  const n = 2 ** z; if (x < 0 || y < 0 || x >= n || y >= n) return false;
  return lonFra(x + 1, n) > NORGE.vest && lonFra(x, n) < NORGE.ost && latFra(y, n) > NORGE.sor && latFra(y + 1, n) < NORGE.nord;
}
export function aarGyldig(aar, iAar = new Date().getUTCFullYear()) { return Number.isInteger(aar) && aar >= FORSTE_AAR && aar <= iAar; }

// Dekoder én intern flis (Deflate, prediktor 1/2, 8 eller 16 bit, ett eller flere bånd per piksel).
export function dekod(data, niva) {
  const ut = inflateSync(data); const spp = niva.spp || 1; const b = niva.flisB * spp;
  if ((niva.bits || 8) === 16) {
    const v = new Uint16Array(ut.buffer.slice(ut.byteOffset, ut.byteOffset + ut.length));
    if (niva.prediktor === 2) for (let r = 0; r < niva.flisH; r++) for (let c = spp; c < b; c++) v[r * b + c] = (v[r * b + c] + v[r * b + c - spp]) & 0xffff;
    return v;
  }
  if (niva.prediktor === 2) for (let r = 0; r < niva.flisH; r++) for (let c = spp; c < b; c++) ut[r * b + c] = (ut[r * b + c] + ut[r * b + c - spp]) & 255;
  return ut;
}

// ---------- PNG (RGBA) ----------
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(b) { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function bit(type, data) { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); }
export function lagPngRgba(rgba, b = FLIS, h = FLIS) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(b, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const rader = Buffer.alloc((b * 4 + 1) * h);
  for (let r = 0; r < h; r++) rader.set(rgba.subarray(r * b * 4, (r + 1) * b * 4), r * (b * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bit('IHDR', ihdr), bit('IDAT', deflateSync(rader)), bit('IEND', Buffer.alloc(0))]);
}
const TOM_PNG = lagPngRgba(new Uint8Array(FLIS * FLIS * 4));

const median = (l) => { const s = l.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---------- henting med hurtigbuffer ----------
export function lagSentinel2({ kilde = KILDE, hent = (u, o) => fetch(u, o), maksFliser = 48, maksHoder = 300, maksLister = 400, iAar = () => new Date().getUTCFullYear() } = {}) {
  const hoder = new Map(); const fliser = new Map(); const lister = new Map(); const venter = new Map();
  const lru = (m, k, v, maks) => { m.delete(k); m.set(k, v); while (m.size > maks) m.delete(m.keys().next().value); };
  const en = (nokkel, f) => { if (venter.has(nokkel)) return venter.get(nokkel); const p = f().finally(() => venter.delete(nokkel)); venter.set(nokkel, p); return p; };
  const fraBuffer = (m, k, maks) => { if (!m.has(k)) return undefined; const v = m.get(k); lru(m, k, v, maks); return v; };

  async function bytes(url, fra, til) {
    const r = await hent(url, { headers: { Range: `bytes=${fra}-${til - 1}` } });
    if (r.status === 404 || r.status === 403) return null;
    if (r.status !== 206 && r.status !== 200) throw new Error(`AWS svarte ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }
  async function hode(url) {
    const h = fraBuffer(hoder, url, maksHoder); if (h !== undefined) return h;
    return en(`h${url}`, async () => {
      const start = await bytes(url, 0, 65536);
      const x = start ? await lesHode(start, async (fra, til) => (await bytes(url, fra, til)) || Buffer.alloc(0)) : null;
      lru(hoder, url, x, maksHoder); return x;
    });
  }
  async function intern(url, tx, ty, nr = 0) {
    const k = `${url}#${nr}#${tx}/${ty}`; const f0 = fraBuffer(fliser, k, maksFliser); if (f0 !== undefined) return f0;
    return en(k, async () => {
      const h = await hode(url); const niva = h?.[nr]; let f = null;
      if (niva) {
        const i = ty * Math.ceil(niva.bredde / niva.flisB) + tx; const off = niva.offset[i]; const len = niva.lengde[i];
        if (len) { const data = await bytes(url, off, off + len); f = data ? { data: dekod(data, niva), niva } : null; }
      }
      lru(fliser, k, f, maksFliser); return f;
    });
  }
  // Leser verdier for mange piksler i ett bånd: punkter [[kol, rad], …] i båndets oppløsning. Gir Array (null = mangler).
  // nr: oversiktsnivå i COG-en (0 = full oppløsning, 1 = halv).
  async function les(url, punkter, nr = 0) {
    const h = await hode(url); const niva = h?.[nr]; if (!niva) return punkter.map(() => null);
    const trengs = new Map();
    for (const [c, r] of punkter) { if (c < 0 || r < 0 || c >= niva.bredde || r >= niva.hoyde) continue; const k = `${Math.floor(c / niva.flisB)}/${Math.floor(r / niva.flisH)}`; if (!trengs.has(k)) trengs.set(k, intern(url, Math.floor(c / niva.flisB), Math.floor(r / niva.flisH), nr)); }
    const ferdige = new Map(); for (const [k, p] of trengs) ferdige.set(k, await p);
    const spp = niva.spp || 1;
    return punkter.map(([c, r]) => {
      if (c < 0 || r < 0 || c >= niva.bredde || r >= niva.hoyde) return null;
      const f = ferdige.get(`${Math.floor(c / niva.flisB)}/${Math.floor(r / niva.flisH)}`); if (!f) return null;
      const i = ((r % niva.flisH) * niva.flisB + (c % niva.flisB)) * spp;
      return spp === 1 ? f.data[i] : Array.from(f.data.subarray(i, i + spp));
    });
  }

  // Scenene for én rute og ett år (juni–august), sortert etter skydekke. Hver scene: { id, dato, sky, mangler, x0, y0, base, skala, offset }.
  async function scener(m, aar) {
    const k = `${m.rute}/${aar}`; const s0 = fraBuffer(lister, k, maksLister); if (s0 !== undefined) return s0;
    return en(`l${k}`, async () => {
      const navn = [];
      for (const mnd of MAANEDER) {
        const prefiks = `${PREFIKS}/${m.sone}/${m.band}/${m.kvadrat}/${aar}/${mnd}/`;
        const r = await hent(`${kilde}/?list-type=2&delimiter=/&prefix=${encodeURIComponent(prefiks)}`);
        if (!r.ok) { if (r.status === 404 || r.status === 403) continue; throw new Error(`AWS svarte ${r.status}`); }
        const xml = await r.text();
        for (const x of xml.matchAll(/<Prefix>([^<]+_L2A)\/<\/Prefix>/g)) navn.push(x[1]);
      }
      const ut = [];
      for (let i = 0; i < navn.length; i += 8) {
        const del = await Promise.all(navn.slice(i, i + 8).map(async (p) => {
          const id = p.split('/').pop();
          try {
            const r = await hent(`${kilde}/${p}/${id}.json`); if (!r.ok) return null;
            const j = await r.json(); const pr = j.properties || {}; const t = j.assets?.nir?.['proj:transform'] || j.assets?.red?.['proj:transform'];
            const rb = (a) => j.assets?.[a]?.['raster:bands']?.[0] || {};
            // Nyere scener (prosessering 04.00 og senere) er allerede rettet for BOA-forskyvningen når dette er satt.
            const ofs = pr['earthsearch:boa_offset_applied'] === true;
            if (!t) return null;
            return { id, base: `${kilde}/${p}`, dato: String(pr.datetime || '').slice(0, 10), sky: Number(pr['eo:cloud_cover'] ?? 100), mangler: Number(pr['s2:nodata_pixel_percentage'] ?? 0), x0: t[2], y0: t[5], skala: rb('nir').scale ?? 0.0001, offset: ofs ? 0 : rb('nir').offset ?? 0, skala12: rb('swir22').scale ?? 0.0001, offset12: ofs ? 0 : rb('swir22').offset ?? 0 };
          } catch { return null; }
        }));
        ut.push(...del.filter(Boolean));
      }
      // Minst skyer først; scener som mangler mye av ruta (kanten av en bane) kommer bak.
      const s = ut.filter((x) => x.sky <= MAKS_SKY).sort((a, b) => a.sky + a.mangler * 0.5 - (b.sky + b.mangler * 0.5));
      lru(lister, k, s, maksLister); return s;
    });
  }

  // Pikslene i en kartflis gruppert per Sentinel-2-rute.
  function piksler(z, x, y) {
    const n = 2 ** z * FLIS; const grupper = new Map();
    for (let r = 0; r < FLIS; r++) {
      const lat = latFra(y * FLIS + r + 0.5, n);
      for (let c = 0; c < FLIS; c++) {
        const m = mgrs(lonFra(x * FLIS + c + 0.5, n), lat);
        let g = grupper.get(m.rute); if (!g) { g = { m, i: [], E: [], N: [] }; grupper.set(m.rute, g); }
        g.i.push(r * FLIS + c); g.E.push(m.E); g.N.push(m.N);
      }
    }
    return [...grupper.values()];
  }

  // Skyfri NBR for sommeren: Uint8Array 256 × 256 med (NBR + 1) × 100 (0–200), INGEN der det ikke finnes data.
  // Gir { data, datoer } eller null. På zoom 12 (ca. 20 m piksler) leses NIR fra oversiktsnivået på 20 m, som SWIR2,
  // så en hel kommune kan gås gjennom uten å laste ned 10 m-bildene.
  async function ra(aar, z, x, y) {
    if (!flisGyldig(z, x, y, RA_ZOOM) || !aarGyldig(aar, iAar())) return null;
    const grov = z <= 12;
    const obs = Array.from({ length: FLIS * FLIS }, () => []); const datoer = new Set();
    for (const g of piksler(z, x, y)) {
      const liste = (await scener(g.m, aar)).slice(0, SCENER_RA);
      for (const s of liste) {
        const p10 = g.E.map((E, k) => [Math.floor((E - s.x0) / 10), Math.floor((s.y0 - g.N[k]) / 10)]);
        const p20 = p10.map(([c, r]) => [c >> 1, r >> 1]);
        const [scl, nir, swir] = await Promise.all([les(`${s.base}/SCL.tif`, p20), grov ? les(`${s.base}/B08.tif`, p20, 1) : les(`${s.base}/B08.tif`, p10), les(`${s.base}/B12.tif`, p20)]);
        let brukt = false;
        for (let k = 0; k < g.i.length; k++) {
          if (!GYLDIG_SCL.has(scl[k]) || !nir[k] || !swir[k]) continue;
          const a = nir[k] * s.skala + s.offset; const b = swir[k] * s.skala12 + s.offset12; if (a + b <= 0) continue;
          obs[g.i[k]].push(Math.max(-1, Math.min(1, (a - b) / (a + b)))); brukt = true;
        }
        if (brukt) datoer.add(s.dato);
      }
    }
    const ut = new Uint8Array(FLIS * FLIS).fill(INGEN); let funnet = false;
    for (let i = 0; i < ut.length; i++) if (obs[i].length) { ut[i] = Math.round((median(obs[i]) + 1) * 100); funnet = true; }
    return funnet ? { data: ut, datoer: [...datoer].sort() } : null;
  }

  // Fargebilde (TCI) for sommeren som PNG. Medianen av de minst skyete scenene, uten skyer.
  async function bilde(aar, z, x, y) {
    if (!flisGyldig(z, x, y, { min: BILDE_ZOOM.min, maks: BILDE_ZOOM.maks }) || !aarGyldig(aar, iAar())) return TOM_PNG;
    const obs = Array.from({ length: FLIS * FLIS }, () => []);
    for (const g of piksler(z, x, y)) {
      for (const s of (await scener(g.m, aar)).slice(0, SCENER_BILDE)) {
        const p10 = g.E.map((E, k) => [Math.floor((E - s.x0) / 10), Math.floor((s.y0 - g.N[k]) / 10)]);
        const [scl, tci] = await Promise.all([les(`${s.base}/SCL.tif`, p10.map(([c, r]) => [c >> 1, r >> 1])), les(`${s.base}/TCI.tif`, p10)]);
        for (let k = 0; k < g.i.length; k++) if (tci[k] && GYLDIG_SCL.has(scl[k]) && (tci[k][0] || tci[k][1] || tci[k][2])) obs[g.i[k]].push(tci[k]);
      }
    }
    const rgba = new Uint8Array(FLIS * FLIS * 4); let funnet = false;
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i]; if (!o.length) continue; funnet = true;
      for (let b = 0; b < 3; b++) rgba[i * 4 + b] = median(o.map((v) => v[b]));
      rgba[i * 4 + 3] = 255;
    }
    return funnet ? lagPngRgba(rgba) : TOM_PNG;
  }

  // Datoene for scenene som brukes midt i kartflisen.
  async function info(aar, z, x, y) {
    if (!flisGyldig(z, x, y, { min: 10, maks: 18 }) || !aarGyldig(aar, iAar())) return null;
    const n = 2 ** z; const m = mgrs(lonFra(x + 0.5, n), latFra(y + 0.5, n));
    const s = await scener(m, aar);
    return { rute: m.rute, aar, scener: s.slice(0, SCENER_RA).map((x) => ({ dato: x.dato, sky: Math.round(x.sky) })), antall: s.length };
  }
  return { ra, bilde, info, scener, tomPng: TOM_PNG };
}

const LANG = 'public, max-age=86400'; // nye scener kommer for inneværende år – derfor ett døgn
export function sentinel2Api(s2, req, res, sti, ekstraHoder = {}, corsFor = () => ({}), begrens = null) {
  if (!sti.startsWith('/api/sentinel2/')) return false;
  const m = sti.match(/^\/api\/sentinel2\/(ra|bilde|info)\/(\d{4})\/(\d+)\/(\d+)\/(\d+)(\.png)?$/);
  const cors = corsFor(req);
  const feil = (s, t) => { res.writeHead(s, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...cors, ...ekstraHoder }); res.end(t); return true; };
  if (req.method !== 'GET' && req.method !== 'HEAD') return feil(405, 'Metoden er ikke tillatt');
  if (!m || (m[1] === 'bilde') !== !!m[6]) return feil(404, 'Finnes ikke');
  if (!s2) return feil(503, 'Satellittbilder er ikke slått på');
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (begrens && !begrens(ip)) return feil(429, 'For mange forespørsler. Prøv igjen om litt.');
  const [aar, z, x, y] = [m[2], m[3], m[4], m[5]].map(Number);
  (async () => {
    try {
      if (m[1] === 'bilde') {
        const png = await s2.bilde(aar, z, x, y);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(req.method === 'HEAD' ? undefined : png);
      } else if (m[1] === 'ra') {
        const v = await s2.ra(aar, z, x, y);
        if (!v) { res.writeHead(204, { 'Cache-Control': LANG, ...cors, ...ekstraHoder }); return res.end(); }
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'gzip', 'X-Datoer': v.datoer.join(','), 'Access-Control-Expose-Headers': 'X-Datoer', 'Cache-Control': LANG, ...cors, ...ekstraHoder });
        res.end(req.method === 'HEAD' ? undefined : gzipSync(v.data));
      } else {
        const v = await s2.info(aar, z, x, y);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(JSON.stringify(v || { scener: [] }));
      }
    } catch (e) {
      console.warn('sentinel-2:', e.message);
      if (!res.headersSent) feil(502, 'Fikk ikke hentet satellittbilder (Sentinel-2, AWS). Prøv igjen senere.'); else res.end();
    }
  })();
  return true;
}
