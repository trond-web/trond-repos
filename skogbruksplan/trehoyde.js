// Trehøyde fra satellitt: Meta og World Resources Institute sitt globale trehøydekart (Canopy Height Maps v2, CC BY 4.0).
// Dataene ligger som Cloud Optimized GeoTIFF på AWS Open Data (s3://dataforgood-fb-data/forests/v2/), én fil per kartflis
// på zoomnivå 10 (quadkey), 32768 × 32768 piksler i Web Mercator (EPSG:3857) med oppløsning som zoomnivå 17 (ca. 0,6 m i Norge).
// Verdien er trehøyde i hele meter (0–255). Filene har oversikter (2×, 4× …), så en kartflis på zoom 10–17 er nøyaktig
// et vindu på 256 × 256 piksler i ett av nivåene. AWS tillater ikke lesing direkte fra nettleseren (ingen CORS), så serveren
// henter bare de bitene som trengs (HTTP Range) og lager kartfliser (PNG) og rådata (høyde per piksel) til beregningene i appen.
// Ingen personopplysninger: AWS ser bare hvilke filer og bytes serveren ber om, ikke hvem som spør eller hvilken eiendom det gjelder.
import { inflateSync, deflateSync, gzipSync } from 'node:zlib';

export const KILDE = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3';
export const NIVA_FIL = 10; // zoomnivået filene er delt opp etter
export const NIVA_FULL = 17; // full oppløsning i filene
export const MIN_ZOOM = 11; // zoom 10 ville trengt et nivå filene ikke har
// Bare Norge (fastlandet med litt margin). Utenfor svares det med tom flis.
export const NORGE = { vest: 4, sor: 57.5, ost: 31.5, nord: 71.5 };
const FLIS = 256;

// Fargeskala for kartlaget: høyde i meter → farge. Under 2 m er gjennomsiktig (bakke, lav vegetasjon).
export const SKALA = [
  { h: 2, farge: [255, 247, 188] }, { h: 5, farge: [217, 240, 163] }, { h: 10, farge: [120, 198, 121] },
  { h: 15, farge: [49, 163, 84] }, { h: 20, farge: [0, 109, 44] }, { h: 25, farge: [29, 145, 192] },
  { h: 30, farge: [37, 52, 148] }, { h: 40, farge: [122, 1, 119] },
];
export function fargeFor(h) {
  if (h < SKALA[0].h) return null;
  for (let i = 1; i < SKALA.length; i++) {
    if (h <= SKALA[i].h) { const a = SKALA[i - 1]; const b = SKALA[i]; const t = (h - a.h) / (b.h - a.h); return a.farge.map((v, k) => Math.round(v + (b.farge[k] - v) * t)); }
  }
  return SKALA[SKALA.length - 1].farge;
}

// Kartflis (z, x, y) → quadkey for filen på zoom 10.
export function quadkey(x, y, z) {
  let s = '';
  for (let i = z; i > 0; i--) { const m = 1 << (i - 1); s += String((x & m ? 1 : 0) + (y & m ? 2 : 0)); }
  return s;
}

export function flisGyldig(z, x, y) {
  if (![z, x, y].every(Number.isInteger) || z < MIN_ZOOM || z > NIVA_FULL) return false;
  const n = 2 ** z; if (x < 0 || y < 0 || x >= n || y >= n) return false;
  const lon = (v) => (v / n) * 360 - 180; const lat = (v) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * v) / n))) * 180) / Math.PI;
  return lon(x + 1) > NORGE.vest && lon(x) < NORGE.ost && lat(y) > NORGE.sor && lat(y + 1) < NORGE.nord;
}

// Hvor i filen kartflisen ligger: filens quadkey, nivå (0 = full oppløsning, 1 = halv …) og pikselvinduet i det nivået.
export function vinduFor(z, x, y) {
  const d = z - NIVA_FIL; const fx = x >> d; const fy = y >> d;
  return { qk: quadkey(fx, fy, NIVA_FIL), niva: NIVA_FULL - z, px: (x - (fx << d)) * FLIS, py: (y - (fy << d)) * FLIS };
}

// --- Minimal GeoTIFF-leser (bare det disse filene bruker: flisdelt, 8 bit, Deflate, ett bånd) ---
const TYPE_STR = { 1: 1, 3: 2, 4: 4, 16: 8 };
function lesTall(dv, type, off, le) {
  if (type === 1) return dv.getUint8(off);
  if (type === 3) return dv.getUint16(off, le);
  if (type === 4) return dv.getUint32(off, le);
  if (type === 16) return Number(dv.getBigUint64(off, le));
  throw new Error(`Ukjent TIFF-type ${type}`);
}

// Leser IFD-ene fra starten av filen. lesBytes(fra, til) henter flere bytes ved behov. Gir bildenivåene sortert
// fra full oppløsning og ned (masker hoppes over).
export async function lesHode(start, lesBytes) {
  let buf = start;
  const sikre = async (til) => { if (til > buf.length) { const mer = await lesBytes(buf.length, Math.max(til, buf.length * 2)); buf = Buffer.concat([buf, mer]); } };
  const dv = () => new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const le = buf[0] === 0x49; if (lesTall(dv(), 3, 2, le) !== 42) throw new Error('Ikke en klassisk TIFF');
  let off = lesTall(dv(), 4, 4, le); const nivaer = [];
  for (let vakt = 0; off && vakt < 64; vakt++) {
    await sikre(off + 2); const n = lesTall(dv(), 3, off, le); await sikre(off + 2 + n * 12 + 4);
    const tagger = {};
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12; const tag = lesTall(dv(), 3, e, le); const type = lesTall(dv(), 3, e + 2, le); const antall = lesTall(dv(), 4, e + 4, le);
      const str = TYPE_STR[type]; if (!str) continue;
      const lengde = str * antall; let pos = e + 8;
      if (lengde > 4) { pos = lesTall(dv(), 4, e + 8, le); if ([324, 325].includes(tag) || antall <= 16) await sikre(pos + lengde); else continue; }
      const v = []; for (let k = 0; k < antall; k++) v.push(lesTall(dv(), type, pos + k * str, le));
      tagger[tag] = v;
    }
    const type = tagger[254]?.[0] || 0;
    if (!(type & 4)) {
      if ((tagger[259]?.[0] ?? 1) !== 8 && (tagger[259]?.[0] ?? 1) !== 32946) throw new Error('Ukjent komprimering');
      nivaer.push({ bredde: tagger[256][0], hoyde: tagger[257][0], flisB: tagger[322][0], flisH: tagger[323][0], offset: tagger[324], lengde: tagger[325], prediktor: tagger[317]?.[0] || 1, bits: tagger[258]?.[0] || 8, spp: tagger[277]?.[0] || 1 });
    }
    off = lesTall(dv(), 4, off + 2 + n * 12, le);
  }
  return nivaer.sort((a, b) => b.bredde - a.bredde);
}

export function dekodFlis(data, niva) {
  const ut = inflateSync(data); const b = niva.flisB;
  if (niva.prediktor === 2) for (let r = 0; r < niva.flisH; r++) for (let c = 1; c < b; c++) ut[r * b + c] = (ut[r * b + c] + ut[r * b + c - 1]) & 255;
  return ut;
}

// --- PNG med palett (8 bit): verdien (høyde i m) er indeksen, så fargen kommer fra paletten. ---
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(b) { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function bit(type, data) {
  const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]);
}
const PALETT = (() => {
  const p = Buffer.alloc(256 * 3); const a = Buffer.alloc(256);
  for (let i = 0; i < 256; i++) { const f = fargeFor(i); if (f) { p[i * 3] = f[0]; p[i * 3 + 1] = f[1]; p[i * 3 + 2] = f[2]; a[i] = 255; } }
  return { plte: bit('PLTE', p), trns: bit('tRNS', a) };
})();
export function lagPng(verdier, b = FLIS, h = FLIS) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(b, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3;
  const rader = Buffer.alloc((b + 1) * h);
  for (let r = 0; r < h; r++) { rader[r * (b + 1)] = 0; verdier.copy ? verdier.copy(rader, r * (b + 1) + 1, r * b, r * b + b) : rader.set(verdier.subarray(r * b, r * b + b), r * (b + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bit('IHDR', ihdr), PALETT.plte, PALETT.trns, bit('IDAT', deflateSync(rader)), bit('IEND', Buffer.alloc(0))]);
}
const TOM_PNG = lagPng(Buffer.alloc(FLIS * FLIS));

// Punkt i (Multi)Polygon, og omsluttende boks [vest, sør, øst, nord].
function iRing([x, y], r) { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; }
export function iGeom(pt, g) {
  const poly = (p) => iRing(pt, p[0]) && !p.slice(1).some((r) => iRing(pt, r));
  return g?.type === 'Polygon' ? poly(g.coordinates) : g?.type === 'MultiPolygon' ? g.coordinates.some(poly) : false;
}
function boksFor(g) {
  const p = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : null; if (!p) return null;
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const poly of p) for (const [x, y] of poly[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
}

// --- Henting med hurtigbuffer ---
export function lagTrehoyde({ kilde = KILDE, hent = (u, o) => fetch(u, o), maksFliser = 160, maksHoder = 100 } = {}) {
  const hoder = new Map(); const fliser = new Map(); const datoer = new Map(); const venter = new Map();
  const lru = (m, k, v, maks) => { m.delete(k); m.set(k, v); while (m.size > maks) m.delete(m.keys().next().value); };
  const en = (nokkel, f) => { if (venter.has(nokkel)) return venter.get(nokkel); const p = f().finally(() => venter.delete(nokkel)); venter.set(nokkel, p); return p; };
  const url = (qk) => `${kilde}/chm/${qk}.tif`;
  async function bytes(qk, fra, til) {
    const r = await hent(url(qk), { headers: { Range: `bytes=${fra}-${til - 1}` } });
    if (r.status === 404 || r.status === 403) return null;
    if (r.status !== 206 && r.status !== 200) throw new Error(`AWS svarte ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }
  async function hode(qk) {
    if (hoder.has(qk)) { const h = hoder.get(qk); lru(hoder, qk, h, maksHoder); return h; }
    return en(`h${qk}`, async () => {
      const start = await bytes(qk, 0, 131072);
      const h = start ? await lesHode(start, async (fra, til) => (await bytes(qk, fra, til)) || Buffer.alloc(0)) : null;
      lru(hoder, qk, h, maksHoder); return h;
    });
  }
  async function intern(qk, nivaNr, tx, ty) {
    const k = `${qk}/${nivaNr}/${tx}/${ty}`;
    if (fliser.has(k)) { const f = fliser.get(k); lru(fliser, k, f, maksFliser); return f; }
    return en(k, async () => {
      const h = await hode(qk); const niva = h?.[nivaNr]; if (!niva) return null;
      const i = ty * Math.ceil(niva.bredde / niva.flisB) + tx; const off = niva.offset[i]; const len = niva.lengde[i];
      let f = null;
      if (len) { const data = await bytes(qk, off, off + len); f = data ? dekodFlis(data, niva) : null; }
      lru(fliser, k, f, maksFliser); return f;
    });
  }
  // Høyde i meter for kartflisen (256 × 256, rad for rad), eller null der det ikke finnes data.
  async function vindu(z, x, y) {
    if (!flisGyldig(z, x, y)) return null;
    const v = vinduFor(z, x, y); const h = await hode(v.qk); const niva = h?.[v.niva]; if (!niva) return null;
    const ut = Buffer.alloc(FLIS * FLIS); let funnet = false;
    for (let ty = Math.floor(v.py / niva.flisH); ty <= Math.floor((v.py + FLIS - 1) / niva.flisH); ty++) {
      for (let tx = Math.floor(v.px / niva.flisB); tx <= Math.floor((v.px + FLIS - 1) / niva.flisB); tx++) {
        const f = await intern(v.qk, v.niva, tx, ty); if (!f) continue; funnet = true;
        for (let r = 0; r < FLIS; r++) {
          const gy = v.py + r - ty * niva.flisH; if (gy < 0 || gy >= niva.flisH) continue;
          for (let c = 0; c < FLIS; c++) { const gx = v.px + c - tx * niva.flisB; if (gx >= 0 && gx < niva.flisB) ut[r * FLIS + c] = f[gy * niva.flisB + gx]; }
        }
      }
    }
    return funnet ? ut : null;
  }
  // Datoen satellittbildet ble tatt i midten av kartflisen. Metadatafilen (flater med dato, et par MB) leses én gang per fil.
  async function dato(z, x, y) {
    if (!flisGyldig(z, x, y)) return null;
    const { qk } = vinduFor(z, x, y);
    let flater = datoer.get(qk);
    if (flater === undefined) {
      flater = await en(`d${qk}`, async () => {
        const r = await hent(`${kilde}/metadata/${qk}.geojson`);
        let f = null;
        if (r.ok) f = ((await r.json()).features || []).map((x) => ({ dato: String(x.properties?.acq_date || '').slice(0, 10), geom: x.geometry, boks: boksFor(x.geometry) })).filter((x) => x.dato && x.boks);
        else if (r.status !== 404 && r.status !== 403) throw new Error(`AWS svarte ${r.status}`);
        lru(datoer, qk, f, 40); return f;
      });
    }
    if (!flater) return null;
    const n = 2 ** z; const lon = ((x + 0.5) / n) * 360 - 180; const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))) * 180) / Math.PI;
    const treff = flater.find((f) => lon >= f.boks[0] && lon <= f.boks[2] && lat >= f.boks[1] && lat <= f.boks[3] && iGeom([lon, lat], f.geom));
    return { dato: treff?.dato || null };
  }
  return { vindu, dato, png: async (z, x, y) => { const v = await vindu(z, x, y); return v ? lagPng(v) : TOM_PNG; }, tomPng: TOM_PNG };
}

// Enkel begrensning per IP-adresse, så tjenesten ikke kan brukes til å laste ned hele landet.
export function lagBegrensning({ perMinutt = 1500, naa = () => Date.now() } = {}) {
  const m = new Map();
  return (ip) => {
    const t = naa(); const x = m.get(ip) || { start: t, n: 0 };
    if (t - x.start > 60000) { x.start = t; x.n = 0; }
    x.n++; m.set(ip, x); if (m.size > 5000) m.clear();
    return x.n <= perMinutt;
  };
}

const LANG = 'public, max-age=2592000';
// GET /api/trehoyde/flis/{z}/{x}/{y}.png  – kartlaget
// GET /api/trehoyde/ra/{z}/{x}/{y}        – høyde i meter per piksel (256 × 256 bytes) til beregning per bestand
// GET /api/trehoyde/dato/{z}/{x}/{y}      – når satellittbildet ble tatt (midt i kartflisen)
export function trehoydeApi(th, req, res, sti, ekstraHoder = {}, corsFor = () => ({}), begrens = null) {
  if (!sti.startsWith('/api/trehoyde/')) return false;
  const m = sti.match(/^\/api\/trehoyde\/(flis|ra|dato)\/(\d+)\/(\d+)\/(\d+)(\.png)?$/);
  const cors = corsFor(req);
  const feil = (s, t) => { res.writeHead(s, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...cors, ...ekstraHoder }); res.end(t); return true; };
  if (req.method !== 'GET' && req.method !== 'HEAD') return feil(405, 'Metoden er ikke tillatt');
  if (!m || (m[1] === 'flis') !== !!m[5]) return feil(404, 'Finnes ikke');
  if (!th) return feil(503, 'Trehøyde er ikke slått på');
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (begrens && !begrens(ip)) return feil(429, 'For mange forespørsler. Prøv igjen om litt.');
  const [z, x, y] = [m[2], m[3], m[4]].map(Number);
  (async () => {
    try {
      if (m[1] === 'flis') {
        const png = flisGyldig(z, x, y) ? await th.png(z, x, y) : th.tomPng;
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(req.method === 'HEAD' ? undefined : png);
      } else if (m[1] === 'ra') {
        const v = await th.vindu(z, x, y);
        if (!v) { res.writeHead(204, { 'Cache-Control': LANG, ...cors, ...ekstraHoder }); return res.end(); }
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'gzip', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(req.method === 'HEAD' ? undefined : gzipSync(v));
      } else {
        const g = await th.dato(z, x, y);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(JSON.stringify(g || { dato: null }));
      }
    } catch (e) {
      console.warn('trehøyde:', e.message);
      if (!res.headersSent) feil(502, 'Fikk ikke hentet trehøyde fra Meta/WRI (AWS). Prøv igjen senere.'); else res.end();
    }
  })();
  return true;
}
