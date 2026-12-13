// Død ved fra PathFinder: europeisk kart over død ved (Mg/ha = tonn per hektar) med 10 m oppløsning, laget med Random Forest
// fra 78 420 prøveflater i landsskogtakseringene i 11 land (Moreno-Fernández mfl., Forest Ecosystems; CC BY 4.0).
// Dataene ligger på Zenodo som flisdelte BigTIFF-filer (256 × 256, ZSTD) i ETRS89-LAEA (EPSG:3035), én fil per 500 × 500 km.
// Verdiene er lagret som heltall × 100 (65535 = ingen data), og det finnes en egen fil med standardfeilen.
// Serveren henter bare bitene som trengs (HTTP Range), projiserer til Web Mercator og leverer kartfliser (PNG) og rådata
// (død ved og standardfeil per piksel) til beregningene i appen. Ingen personopplysninger: Zenodo ser bare hvilke filer og
// bytes serveren ber om, ikke hvem som spør eller hvilken eiendom det gjelder.
import { zstdDecompressSync, inflateSync, deflateSync, gzipSync } from 'node:zlib';

export const POST = 'https://zenodo.org/api/records/24282699';
export const KLIENT = 'SkogIQ (skogbruksplan)'; // Zenodo avviser klienter uten navn
export const MIN_ZOOM = 12;
export const MAKS_ZOOM = 16;
export const INGEN = 65535;
const FLIS = 256;
// Bare Norge (fastlandet med litt margin). Utenfor svares det med tom flis.
export const NORGE = { vest: 4, sor: 57.5, ost: 31.5, nord: 71.5 };

// Fargeklasser (Mg/ha) som i artikkelen. Indeks 0 er gjennomsiktig.
export const KLASSER = [
  { til: 2, farge: [16, 32, 140], alfa: 110 }, { til: 5, farge: [40, 200, 60], alfa: 200 }, { til: 10, farge: [240, 230, 30], alfa: 220 },
  { til: 20, farge: [245, 150, 20], alfa: 235 }, { til: Infinity, farge: [220, 30, 30], alfa: 245 },
];
export function klasseFor(v) { if (v === INGEN) return 0; const mg = v / 100; return KLASSER.findIndex((k) => mg < k.til) + 1 || KLASSER.length; }

// --- ETRS89-LAEA (EPSG:3035) fra lengde/bredde (GRS80) ---
const A = 6378137; const E2 = 0.0066943800229; const E = Math.sqrt(E2); const R = Math.PI / 180;
const qf = (p) => { const s = Math.sin(p); return (1 - E2) * (s / (1 - E2 * s * s) - (1 / (2 * E)) * Math.log((1 - E * s) / (1 + E * s))); };
const QP = qf(Math.PI / 2); const LAT0 = 52 * R; const LON0 = 10 * R; const B0 = Math.asin(qf(LAT0) / QP); const RQ = A * Math.sqrt(QP / 2);
const D = (A * Math.cos(LAT0)) / Math.sqrt(1 - E2 * Math.sin(LAT0) ** 2) / (RQ * Math.cos(B0));
export function tilLaea(lon, lat) {
  const b = Math.asin(qf(lat * R) / QP); const dl = lon * R - LON0;
  const BB = RQ * Math.sqrt(2 / (1 + Math.sin(B0) * Math.sin(b) + Math.cos(B0) * Math.cos(b) * Math.cos(dl)));
  return [4321000 + BB * D * Math.cos(b) * Math.sin(dl), 3210000 + (BB / D) * (Math.cos(B0) * Math.sin(b) - Math.sin(B0) * Math.cos(b) * Math.cos(dl))];
}
// Filene dekker 500 × 500 km med hjørner på 400 000 + n × 500 000 m. Navnet er sørvest-hjørnet i 100 km.
export function filnavn(x, y, se = false) {
  const e = (400000 + Math.floor((x - 400000) / 500000) * 500000) / 100000; const n = (400000 + Math.floor((y - 400000) / 500000) * 500000) / 100000;
  return `dw_${se ? 'se_' : ''}E${e}_N${n}.tif`;
}

export function flisGyldig(z, x, y) {
  if (![z, x, y].every(Number.isInteger) || z < MIN_ZOOM || z > MAKS_ZOOM) return false;
  const n = 2 ** z; if (x < 0 || y < 0 || x >= n || y >= n) return false;
  const lon = (v) => (v / n) * 360 - 180; const lat = (v) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * v) / n))) * 180) / Math.PI;
  return lon(x + 1) > NORGE.vest && lon(x) < NORGE.ost && lat(y) > NORGE.sor && lat(y + 1) < NORGE.nord;
}

// --- Minimal BigTIFF-leser (det disse filene bruker: ett flisdelt bilde, 16 bit, ZSTD/Deflate/ingen komprimering) ---
const STR = { 3: 2, 4: 4, 12: 8, 16: 8 };
function tall(b, type, off) { return type === 3 ? b.readUInt16LE(off) : type === 4 ? b.readUInt32LE(off) : type === 12 ? b.readDoubleLE(off) : Number(b.readBigUInt64LE(off)); }
// les(fra, til) → Buffer. Gir { bredde, hoyde, flisB, flisH, komp, offset, lengde, x0, y0, px }.
export async function lesHode(les) {
  const h = await les(0, 16);
  if (h[0] !== 0x49 || h.readUInt16LE(2) !== 43) throw new Error('Ikke en BigTIFF (little endian)');
  const off = Number(h.readBigUInt64LE(8)); const n = Number((await les(off, off + 8)).readBigUInt64LE(0));
  const ifd = await les(off + 8, off + 8 + n * 20); const t = {};
  for (let i = 0; i < n; i++) {
    const o = i * 20; const tag = ifd.readUInt16LE(o); const type = ifd.readUInt16LE(o + 2); const antall = Number(ifd.readBigUInt64LE(o + 4));
    const str = STR[type]; if (!str) continue;
    if (str * antall <= 8) { t[tag] = Array.from({ length: antall }, (_, k) => tall(ifd, type, o + 12 + k * str)); continue; }
    if (![324, 325, 33550, 33922].includes(tag)) continue;
    const pos = Number(ifd.readBigUInt64LE(o + 12)); const b = await les(pos, pos + str * antall);
    t[tag] = Array.from({ length: antall }, (_, k) => tall(b, type, k * str));
  }
  if ((t[258]?.[0] ?? 16) !== 16 || !t[322] || !t[324] || !t[33550] || !t[33922]) throw new Error('Ukjent TIFF-oppsett');
  return { bredde: t[256][0], hoyde: t[257][0], flisB: t[322][0], flisH: t[323][0], komp: t[259]?.[0] ?? 1, offset: t[324], lengde: t[325], px: t[33550][0], x0: t[33922][3], y0: t[33922][4] };
}
export function dekodFlis(data, komp) {
  const raw = komp === 50000 ? zstdDecompressSync(data) : komp === 8 || komp === 32946 ? inflateSync(data) : komp === 1 ? data : null;
  if (!raw) throw new Error(`Ukjent komprimering ${komp}`);
  return new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
}

// --- PNG med palett: klassen er indeksen ---
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(b) { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function bit(type, data) { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); }
const PALETT = (() => {
  const p = Buffer.alloc((KLASSER.length + 1) * 3); const a = Buffer.alloc(KLASSER.length + 1);
  KLASSER.forEach((k, i) => { p.set(k.farge, (i + 1) * 3); a[i + 1] = k.alfa; });
  return { plte: bit('PLTE', p), trns: bit('tRNS', a) };
})();
export function lagPng(klasser) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(FLIS, 0); ihdr.writeUInt32BE(FLIS, 4); ihdr[8] = 8; ihdr[9] = 3;
  const rader = Buffer.alloc((FLIS + 1) * FLIS);
  for (let r = 0; r < FLIS; r++) rader.set(klasser.subarray(r * FLIS, r * FLIS + FLIS), r * (FLIS + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bit('IHDR', ihdr), PALETT.plte, PALETT.trns, bit('IDAT', deflateSync(rader)), bit('IEND', Buffer.alloc(0))]);
}
const TOM_PNG = lagPng(new Uint8Array(FLIS * FLIS));

// Enkel kø som holder antall kall til Zenodo under grensen per minutt (Zenodo begrenser gjester).
export function lagKvote({ perMinutt = 50, naa = () => Date.now(), vent = (ms) => new Promise((r) => setTimeout(r, ms)), maksVent = 20000 } = {}) {
  const tider = [];
  return async () => {
    for (;;) {
      const t = naa(); while (tider.length && t - tider[0] > 60000) tider.shift();
      if (tider.length < perMinutt) { tider.push(t); return; }
      const ms = 60000 - (t - tider[0]) + 10; if (ms > maksVent) throw new Error('Zenodo-kvoten er brukt opp. Prøv igjen om et minutt.');
      await vent(ms);
    }
  };
}

// --- Henting med hurtigbuffer ---
export function lagDodved({ post = POST, hent = (u, o) => fetch(u, o), maksFliser = 120, kvote = lagKvote() } = {}) {
  const hoder = new Map(); const fliser = new Map(); const venter = new Map(); let filer = null; let filerTid = 0;
  const lru = (m, k, v, maks) => { m.delete(k); m.set(k, v); while (m.size > maks) m.delete(m.keys().next().value); };
  const en = (k, f) => { if (venter.has(k)) return venter.get(k); const p = f().finally(() => venter.delete(k)); venter.set(k, p); return p; };
  const hoderUt = { 'User-Agent': KLIENT };
  async function filliste() {
    if (filer && Date.now() - filerTid < 86400000) return filer;
    return en('filer', async () => {
      await kvote();
      const r = await hent(post, { headers: { ...hoderUt, Accept: 'application/json' } });
      if (!r.ok) throw new Error(`Zenodo svarte ${r.status}`);
      const j = await r.json(); filer = new Map((j.files || []).map((f) => [f.key, f.links?.self || f.links?.content])); filerTid = Date.now();
      return filer;
    });
  }
  async function bytes(navn, fra, til) {
    const url = (await filliste()).get(navn); if (!url) return null;
    await kvote();
    const r = await hent(url, { headers: { ...hoderUt, Range: `bytes=${fra}-${til - 1}` } });
    if (r.status === 404) return null;
    if (r.status !== 206 && r.status !== 200) throw new Error(`Zenodo svarte ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()); return r.status === 200 ? b.subarray(fra, til) : b;
  }
  async function hode(navn) {
    if (hoder.has(navn)) return hoder.get(navn);
    return en(`h${navn}`, async () => {
      if (!(await filliste()).has(navn)) { hoder.set(navn, null); return null; }
      const h = await lesHode(async (fra, til) => { const b = await bytes(navn, fra, til); if (!b) throw new Error('Mangler fil'); return b; });
      hoder.set(navn, h); return h;
    });
  }
  // Henter flere interne fliser i samme fil. Fliser som ligger tett i filen, hentes med ett kall.
  async function interne(navn, h, liste) {
    const mangler = liste.filter((i) => !fliser.has(`${navn}/${i}`) && h.lengde[i]).sort((a, b) => h.offset[a] - h.offset[b]);
    const grupper = []; for (const i of mangler) { const g = grupper.at(-1); if (g && h.offset[i] - g.til < 65536 && h.offset[i] + h.lengde[i] - g.fra < 4194304) { g.ider.push(i); g.til = Math.max(g.til, h.offset[i] + h.lengde[i]); } else grupper.push({ fra: h.offset[i], til: h.offset[i] + h.lengde[i], ider: [i] }); }
    await Promise.all(grupper.map((g) => en(`${navn}/${g.fra}`, async () => {
      const b = await bytes(navn, g.fra, g.til); if (!b) return;
      for (const i of g.ider) lru(fliser, `${navn}/${i}`, dekodFlis(b.subarray(h.offset[i] - g.fra, h.offset[i] - g.fra + h.lengde[i]), h.komp), maksFliser);
    })));
    const ut = new Map(); for (const i of liste) ut.set(i, fliser.get(`${navn}/${i}`) || null); return ut;
  }
  // Verdier (× 100) for kartflisen z/x/y, 256 × 256 rad for rad, med nærmeste piksel. se = standardfeilen.
  async function vindu(z, x, y, { se = false } = {}) {
    if (!flisGyldig(z, x, y)) return null;
    const n = 2 ** z; const pkt = new Float64Array(FLIS * FLIS * 2); const perFil = new Map();
    for (let r = 0; r < FLIS; r++) {
      const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (r + 0.5) / FLIS)) / n))) * 180) / Math.PI;
      for (let c = 0; c < FLIS; c++) {
        const lon = ((x + (c + 0.5) / FLIS) / n) * 360 - 180; const [lx, ly] = tilLaea(lon, lat);
        pkt[(r * FLIS + c) * 2] = lx; pkt[(r * FLIS + c) * 2 + 1] = ly;
        const f = filnavn(lx, ly, se); if (!perFil.has(f)) perFil.set(f, null);
      }
    }
    const ut = new Uint16Array(FLIS * FLIS).fill(INGEN); let funnet = false;
    for (const navn of perFil.keys()) {
      const h = await hode(navn); if (!h) continue;
      const per = Math.ceil(h.bredde / h.flisB); const trengs = new Set(); const pos = new Int32Array(FLIS * FLIS).fill(-1);
      for (let i = 0; i < FLIS * FLIS; i++) {
        const lx = pkt[i * 2]; const ly = pkt[i * 2 + 1]; if (filnavn(lx, ly, se) !== navn) continue;
        const kol = Math.floor((lx - h.x0) / h.px); const rad = Math.floor((h.y0 - ly) / h.px);
        if (kol < 0 || rad < 0 || kol >= h.bredde || rad >= h.hoyde) continue;
        const ti = Math.floor(rad / h.flisH) * per + Math.floor(kol / h.flisB); trengs.add(ti);
        pos[i] = ti * 65536 + (rad % h.flisH) * h.flisB + (kol % h.flisB);
      }
      if (trengs.size > 64) throw new Error('For stort område');
      const data = await interne(navn, h, [...trengs]);
      for (let i = 0; i < FLIS * FLIS; i++) {
        if (pos[i] < 0) continue; const f = data.get(Math.floor(pos[i] / 65536)); if (!f) continue;
        const v = f[pos[i] % 65536]; if (v !== INGEN) { ut[i] = v; funnet = true; }
      }
    }
    return funnet ? ut : null;
  }
  async function png(z, x, y) {
    const v = await vindu(z, x, y); if (!v) return TOM_PNG;
    const k = new Uint8Array(FLIS * FLIS); for (let i = 0; i < k.length; i++) k[i] = klasseFor(v[i]);
    return lagPng(k);
  }
  // Rådata: død ved etterfulgt av standardfeil, begge Uint16 little endian (× 100, 65535 = ingen data).
  async function ra(z, x, y) {
    const v = await vindu(z, x, y); if (!v) return null;
    const s = (await vindu(z, x, y, { se: true })) || new Uint16Array(FLIS * FLIS).fill(INGEN);
    const b = Buffer.alloc(FLIS * FLIS * 4); for (let i = 0; i < FLIS * FLIS; i++) { b.writeUInt16LE(v[i], i * 2); b.writeUInt16LE(s[i], FLIS * FLIS * 2 + i * 2); }
    return b;
  }
  return { vindu, png, ra, tomPng: TOM_PNG };
}

const LANG = 'public, max-age=2592000';
// GET /api/dodved/flis/{z}/{x}/{y}.png – kartlaget
// GET /api/dodved/ra/{z}/{x}/{y}        – død ved og standardfeil per piksel til beregning per bestand
export function dodvedApi(dv, req, res, sti, ekstraHoder = {}, corsFor = () => ({}), begrens = null) {
  if (!sti.startsWith('/api/dodved/')) return false;
  const m = sti.match(/^\/api\/dodved\/(flis|ra)\/(\d+)\/(\d+)\/(\d+)(\.png)?$/);
  const cors = corsFor(req);
  const feil = (s, t) => { res.writeHead(s, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...cors, ...ekstraHoder }); res.end(t); return true; };
  if (req.method !== 'GET' && req.method !== 'HEAD') return feil(405, 'Metoden er ikke tillatt');
  if (!m || (m[1] === 'flis') !== !!m[5]) return feil(404, 'Finnes ikke');
  if (!dv) return feil(503, 'Dødvedkartet er ikke slått på');
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (begrens && !begrens(ip)) return feil(429, 'For mange forespørsler. Prøv igjen om litt.');
  const [z, x, y] = [m[2], m[3], m[4]].map(Number);
  (async () => {
    try {
      if (m[1] === 'flis') {
        const png = flisGyldig(z, x, y) ? await dv.png(z, x, y) : dv.tomPng;
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(req.method === 'HEAD' ? undefined : png);
      } else {
        const v = flisGyldig(z, x, y) ? await dv.ra(z, x, y) : null;
        if (!v) { res.writeHead(204, { 'Cache-Control': LANG, ...cors, ...ekstraHoder }); return res.end(); }
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'gzip', 'Cache-Control': LANG, ...cors, ...ekstraHoder }); res.end(req.method === 'HEAD' ? undefined : gzipSync(v));
      }
    } catch (e) {
      console.warn('død ved:', e.message);
      if (!res.headersSent) feil(502, 'Fikk ikke hentet dødvedkartet fra Zenodo. Prøv igjen senere.'); else res.end();
    }
  })();
  return true;
}
