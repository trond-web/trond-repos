// Mellomledd til eksterne miljødatatjenester som administrator har lagt til (js/miljo-eksterne.js).
// Nettleseren spør bare SkogIQ-serveren om en tjeneste-id og et kartutsnitt. Adressen hos tjenesten bygges her fra det
// lagrede oppsettet, så ingen kan bruke serveren til å hente vilkårlige adresser. Tjenesten ser bare serveren og
// kartutsnittet, aldri hvem brukeren er. Adresser som peker til interne nett avvises (også etter DNS-oppslag), og
// omdirigeringer følges ikke. Svarene bufres en kort stund i minnet.
import { lookup } from 'node:dns/promises';
import dns from 'node:dns';
import https from 'node:https';
import { gyldigUrl } from './js/miljo-eksterne.js';

const UA = { 'User-Agent': 'SkogIQ.ai miljodata (skogiq-production.up.railway.app)' };
const TALL = /^-?\d{1,8}(\.\d{1,10})?$/;
const CRS_LOV = ['3857', '25832', '25833', '25835'];
const MAKS_BILDE = 6 * 1024 * 1024; const MAKS_JSON = 20 * 1024 * 1024; const MAKS_OBJEKTER = 3000;

// fetch-lik henting der adressen sjekkes i selve tilkoblingen. Navnet slås opp én gang, og forbindelsen går til
// akkurat den adressen som ble godkjent. Da hjelper det ikke å la DNS svare én offentlig adresse ved sjekken og en
// intern rett etterpå (DNS-rebinding).
export function laastHent(url, { signal, headers = {}, maksBytes = MAKS_JSON + 1 } = {}) {
  return new Promise((ok, nei) => {
    const vakt = (vert, opt, cb) => dns.lookup(vert, { ...opt, all: true }, (feil, adr) => {
      if (feil) return cb(feil);
      if (!adr?.length || adr.some((a) => erIntern(a.address))) return cb(Object.assign(new Error('Adressen peker til et internt nett'), { status: 400 }));
      if (opt?.all) return cb(null, adr);
      return cb(null, adr[0].address, adr[0].family);
    });
    const req = https.get(url, { headers, lookup: vakt, signal }, (res) => {
      const biter = []; let n = 0;
      res.on('data', (b) => { n += b.length; if (n > maksBytes) { req.destroy(Object.assign(new Error('Svaret er for stort'), { status: 502 })); return; } biter.push(b); });
      res.on('end', () => {
        const data = Buffer.concat(biter);
        ok({ status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300, headers: { get: (k) => { const v = res.headers[String(k).toLowerCase()]; return v == null ? null : String(v); } }, arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) });
      });
      res.on('error', nei);
    });
    req.on('error', nei);
  });
}

// Private, lokale og reserverte adresser (IPv4 og IPv6).
export function erIntern(ip) {
  const v = String(ip).toLowerCase().replace(/^::ffff:/, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v)) {
    const [a, b] = v.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  return v === '::' || v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || /^ff/.test(v);
}

export function lagEksternProxy({ hent = laastHent, oppslag = (h) => lookup(h, { all: true }), tjeneste = () => null, maks = 400, levetid = 10 * 60 * 1000, tidsfrist = 25000 } = {}) {
  const buffer = new Map(); const dnsOk = new Map();
  async function sjekkVert(url) {
    const h = new URL(url).hostname; const b = dnsOk.get(h); if (b && Date.now() - b < 10 * 60 * 1000) return;
    const adr = await oppslag(h); if (!adr?.length || adr.some((a) => erIntern(a.address))) throw Object.assign(new Error('Adressen peker til et internt nett'), { status: 400 });
    dnsOk.set(h, Date.now());
  }
  async function hentFra(url, { type = 'json', maksBytes = MAKS_JSON } = {}) {
    if (!gyldigUrl(url.split('?')[0])) throw Object.assign(new Error('Ugyldig adresse'), { status: 400 });
    await sjekkVert(url);
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), tidsfrist);
    try {
      const r = await hent(url, { signal: ctrl.signal, headers: UA, redirect: 'manual' });
      if (r.status >= 300 && r.status < 400) throw Object.assign(new Error('Tjenesten omdirigerer – bruk den endelige adressen'), { status: 502 });
      if (!r.ok) throw Object.assign(new Error(`Tjenesten svarte ${r.status}`), { status: 502, kode: r.status });
      const ct = r.headers.get('content-type') || '';
      const data = Buffer.from(await r.arrayBuffer()); if (data.length > maksBytes) throw Object.assign(new Error('Svaret er for stort'), { status: 502 });
      if (type === 'bilde') { if (!/^image\//.test(ct)) throw Object.assign(new Error(`Tjenesten svarte ikke med et bilde${/xml|text/.test(ct) ? `: ${data.toString('utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)}` : ''}`), { status: 502 }); return { data, ct }; }
      if (type === 'tekst') return data.toString('utf8');
      try { return JSON.parse(data.toString('utf8')); } catch { throw Object.assign(new Error('Tjenesten svarte ikke med JSON'), { status: 502 }); }
    } catch (e) { if (e.name === 'AbortError') throw Object.assign(new Error('Tjenesten svarte ikke innen fristen'), { status: 504 }); throw e; } finally { clearTimeout(t); }
  }
  const bufret = async (nokkel, fn) => {
    const b = buffer.get(nokkel); if (b && Date.now() - b.tid < levetid) return b.v;
    const v = await fn(); if (buffer.size >= maks) buffer.delete(buffer.keys().next().value); buffer.set(nokkel, { tid: Date.now(), v }); return v;
  };
  const medParam = (base, p) => { const u = new URL(base); const fjern = new Set(Object.keys(p).map((k) => k.toUpperCase())); for (const k of [...u.searchParams.keys()]) if (fjern.has(k.toUpperCase())) u.searchParams.delete(k); for (const [k, v] of Object.entries(p)) if (v != null) u.searchParams.set(k, v); return u.toString(); };

  // ---------- kartbilde ----------
  function kartUrl(t, sok) {
    const q = new URLSearchParams(sok); const bbox = String(q.get('bbox') || '').split(','); const crs = String(q.get('crs') || '3857');
    const w = Number(q.get('w') || 256); const h = Number(q.get('h') || 256);
    if (bbox.length !== 4 || !bbox.every((v) => TALL.test(v)) || !CRS_LOV.includes(crs) || ![w, h].every((v) => Number.isInteger(v) && v >= 16 && v <= 2048)) return null;
    if (t.type === 'wms') {
      const v13 = t.wms.versjon === '1.3.0';
      return medParam(t.url, { SERVICE: 'WMS', REQUEST: 'GetMap', VERSION: t.wms.versjon, LAYERS: t.lag.join(','), STYLES: t.wms.stiler || '', FORMAT: t.wms.format, TRANSPARENT: 'TRUE', [v13 ? 'CRS' : 'SRS']: `EPSG:${crs}`, BBOX: bbox.join(','), WIDTH: String(w), HEIGHT: String(h), CQL_FILTER: t.filter || null });
    }
    if (t.type === 'arcgis' && !t.vektor) {
      const p = { bbox: bbox.join(','), bboxSR: crs, imageSR: crs, size: `${w},${h}`, format: 'png32', transparent: 'true', layers: `show:${t.lag.join(',')}`, dpi: '96', f: 'image' };
      if (t.filter) p.layerDefs = JSON.stringify(Object.fromEntries(t.lag.map((l) => [l, t.filter])));
      return `${t.url}/export?${new URLSearchParams(p)}`;
    }
    return null;
  }
  async function kart(id, sok) {
    const t = tjeneste(id); if (!t || !t.vis) throw Object.assign(new Error('Finner ikke tjenesten'), { status: 404 });
    const url = kartUrl(t, sok); if (!url) throw Object.assign(new Error('Ugyldig kartforespørsel'), { status: 400 });
    return bufret(url, () => hentFra(url, { type: 'bilde', maksBytes: MAKS_BILDE }));
  }

  // ---------- objekter (GeoJSON i WGS84) til vektorlag og PEFC ----------
  async function hentObjekter(t, bb, { maksAntall = MAKS_OBJEKTER } = {}) {
    const ut = [];
    for (const lag of t.lag) {
      for (let side = 0; side < 10 && ut.length < maksAntall; side++) {
        let url; let d;
        if (t.type === 'arcgis') {
          url = `${t.url}/${lag}/query?${new URLSearchParams({ where: t.filter || '1=1', geometry: bb.join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326', outSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: '*', returnGeometry: 'true', resultOffset: String(side * 1000), resultRecordCount: '1000', f: 'geojson' })}`;
          d = await hentFra(url); if (d.error) throw Object.assign(new Error(d.error.message || 'Feil fra tjenesten'), { status: 502 });
          const f = d.features || []; ut.push(...f); if (!f.length || !(d.exceededTransferLimit || d.properties?.exceededTransferLimit)) break;
        } else if (t.type === 'ogcapi') {
          url = `${t.url}/collections/${encodeURIComponent(lag)}/items?${new URLSearchParams({ bbox: bb.join(','), limit: '1000', offset: String(side * 1000), f: 'json', ...(t.filter ? { filter: t.filter, 'filter-lang': 'cql2-text' } : {}) })}`;
          d = await hentFra(url); const f = d.features || []; ut.push(...f); if (f.length < 1000) break;
        } else break;
      }
    }
    return { type: 'FeatureCollection', features: ut.slice(0, maksAntall).map((f) => ({ type: 'Feature', id: f.id, geometry: f.geometry, properties: f.properties || {} })) };
  }
  async function objekter(id, sok) {
    const t = tjeneste(id); if (!t || !t.vis) throw Object.assign(new Error('Finner ikke tjenesten'), { status: 404 });
    if (!(t.type === 'ogcapi' || t.type === 'arcgis')) throw Object.assign(new Error('Tjenesten gir ikke objekter'), { status: 400 });
    const bb = String(new URLSearchParams(sok).get('bbox') || '').split(',').map(Number);
    if (bb.length !== 4 || bb.some((v) => !Number.isFinite(v)) || bb[0] >= bb[2] || bb[1] >= bb[3] || bb[0] < -180 || bb[2] > 180 || bb[1] < -90 || bb[3] > 90) throw Object.assign(new Error('Ugyldig utsnitt'), { status: 400 });
    if (bb[2] - bb[0] > 1.2 || bb[3] - bb[1] > 0.6) throw Object.assign(new Error('Utsnittet er for stort – zoom inn'), { status: 400 });
    return bufret(`obj|${t.id}|${t.filter}|${bb.map((x) => x.toFixed(4)).join(',')}`, () => hentObjekter(t, bb));
  }

  // ---------- admin: prøv en tjeneste (lag, felt, verdier og antall) ----------
  async function lagliste(type, url) {
    if (type === 'wms') {
      const x = await hentFra(medParam(url, { SERVICE: 'WMS', REQUEST: 'GetCapabilities' }), { type: 'tekst', maksBytes: MAKS_JSON });
      if (!/WMS_Capabilities|WMT_MS_Capabilities/.test(x)) throw Object.assign(new Error('Fant ikke WMS GetCapabilities på adressen'), { status: 400 });
      const ren = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').trim();
      const service = x.split(/<Capability>/)[0];
      const lag = x.split(/<Layer[\s>]/).slice(1).map((d) => d.split(/<Layer[\s>]/)[0]).map((d) => ({ id: ren(d.match(/<Name>([\s\S]*?)<\/Name>/)?.[1]), navn: ren(d.match(/<Title>([\s\S]*?)<\/Title>/)?.[1]) })).filter((l) => l.id);
      const versjon = x.match(/<WMS_Capabilities[^>]*version="([\d.]+)"/)?.[1] || (/WMT_MS_Capabilities/.test(x) ? '1.1.1' : '1.3.0');
      return { tittel: ren(service.match(/<Title>([\s\S]*?)<\/Title>/)?.[1]), eier: ren(service.match(/<ContactOrganization>([\s\S]*?)<\/ContactOrganization>/)?.[1]), lag, versjon, crs3857: /EPSG:3857/.test(x) };
    }
    if (type === 'arcgis') {
      const d = await hentFra(`${url}?f=json`); if (d.error) throw Object.assign(new Error(d.error.message || 'Feil fra tjenesten'), { status: 400 });
      if (!Array.isArray(d.layers)) throw Object.assign(new Error('Fant ingen lag – oppgi adressen til MapServer eller FeatureServer'), { status: 400 });
      return { tittel: d.documentInfo?.Title || d.mapName || d.serviceDescription?.slice(0, 80) || '', eier: String(d.copyrightText || '').slice(0, 80), lag: d.layers.filter((l) => !l.subLayerIds?.length).map((l) => ({ id: String(l.id), navn: l.name })), vektor: /FeatureServer$/i.test(url) };
    }
    const land = await hentFra(`${url}?f=json`).catch(() => ({}));
    const d = await hentFra(`${url}/collections?f=json`);
    if (!Array.isArray(d.collections)) throw Object.assign(new Error('Fant ingen samlinger (collections) – oppgi adressen til OGC API-et'), { status: 400 });
    return { tittel: land.title || '', eier: '', lag: d.collections.map((c) => ({ id: c.id, navn: c.title || c.id })) };
  }
  async function felter(type, url, lag) {
    if (type === 'arcgis') { const d = await hentFra(`${url}/${lag}?f=json`); return (d.fields || []).filter((f) => !/Geometry|Blob|Raster/.test(f.type)).map((f) => ({ navn: f.name, tittel: f.alias || f.name, type: /String/.test(f.type) ? 'tekst' : /Date/.test(f.type) ? 'dato' : 'tall' })); }
    if (type === 'ogcapi') {
      const q = await hentFra(`${url}/collections/${encodeURIComponent(lag)}/queryables?f=json`).catch(() => null);
      if (q?.properties) return Object.entries(q.properties).filter(([, v]) => !/geometry/i.test(v.format || v.$ref || '')).map(([k, v]) => ({ navn: k, tittel: v.title || k, type: v.type === 'string' ? 'tekst' : 'tall' }));
      const d = await hentFra(`${url}/collections/${encodeURIComponent(lag)}/items?limit=1&f=json`); const p = d.features?.[0]?.properties || {};
      return Object.entries(p).map(([k, v]) => ({ navn: k, tittel: k, type: typeof v === 'number' ? 'tall' : 'tekst' }));
    }
    return [];
  }
  async function verdier(type, url, lag, felt) {
    if (!/^[\wæøåÆØÅ.\-]+$/.test(felt || '')) return [];
    if (type === 'arcgis') { const d = await hentFra(`${url}/${lag}/query?${new URLSearchParams({ where: '1=1', outFields: felt, returnDistinctValues: 'true', returnGeometry: 'false', orderByFields: felt, resultRecordCount: '200', f: 'json' })}`); return [...new Set((d.features || []).map((f) => f.attributes?.[felt]).filter((v) => v != null && v !== ''))].slice(0, 200); }
    if (type === 'ogcapi') { const d = await hentFra(`${url}/collections/${encodeURIComponent(lag)}/items?limit=1000&f=json`); return [...new Set((d.features || []).map((f) => f.properties?.[felt]).filter((v) => v != null && v !== ''))].sort().slice(0, 200); }
    return [];
  }
  // Antall objekter totalt og med filteret (ArcGIS/OGC API), eller om kartbildet virker (WMS).
  async function antall(t) {
    if (t.type === 'arcgis') {
      const tell = async (where) => { let s = 0; for (const l of t.lag) { const d = await hentFra(`${t.url}/${l}/query?${new URLSearchParams({ where, returnCountOnly: 'true', f: 'json' })}`); if (d.error) throw Object.assign(new Error(d.error.message || 'Feil fra tjenesten'), { status: 502 }); s += d.count || 0; } return s; };
      const a = await tell('1=1'); return { antall: a, filtrert: t.filter ? await tell(t.filter) : a };
    }
    if (t.type === 'ogcapi') {
      const tell = async (filter) => { let s = 0; for (const l of t.lag) { const d = await hentFra(`${t.url}/collections/${encodeURIComponent(l)}/items?${new URLSearchParams({ limit: '1', f: 'json', ...(filter ? { filter, 'filter-lang': 'cql2-text' } : {}) })}`); s += typeof d.numberMatched === 'number' ? d.numberMatched : NaN; } return Number.isFinite(s) ? s : null; };
      const a = await tell(''); return { antall: a, filtrert: t.filter ? await tell(t.filter) : a };
    }
    // WMS: et lite kartbilde over Sør-Norge i 25833 (de fleste norske tjenester støtter det), ellers 3857.
    try { await hentFra(kartUrl({ ...t, vis: true }, 'bbox=200000,6600000,300000,6700000&crs=25833&w=64&h=64'), { type: 'bilde', maksBytes: MAKS_BILDE }); } catch { await hentFra(kartUrl({ ...t, vis: true }, 'bbox=1100000,8400000,1200000,8500000&crs=3857&w=64&h=64'), { type: 'bilde', maksBytes: MAKS_BILDE }); }
    return {};
  }
  async function prov({ type, url, lag, felt, filter }) {
    const u = gyldigUrl(url); if (!u) throw Object.assign(new Error('Adressen må være en offentlig https-adresse'), { status: 400 });
    const rot = type === 'arcgis' ? u.replace(/\/\d+$/, '') : type === 'ogcapi' ? u.replace(/\/collections(\/.*)?$/, '') : u;
    const info = await lagliste(type, rot);
    const ut = { url: rot, ...info };
    const valgt = (Array.isArray(lag) ? lag : []).map(String).filter((l) => info.lag.some((x) => x.id === l));
    if (valgt.length) {
      ut.felter = await felter(type, rot, valgt[0]).catch(() => []);
      if (felt) ut.verdier = await verdier(type, rot, valgt[0], felt).catch(() => []);
      try { Object.assign(ut, await antall({ type, url: rot, lag: valgt, filter: String(filter || ''), wms: { versjon: info.versjon || '1.3.0', stiler: '', format: 'image/png' }, vektor: info.vektor })); ut.virker = true; } catch (e) { ut.virker = false; ut.melding = e.message; }
    }
    return ut;
  }

  return { kart, objekter, hentObjekter, prov, antall, kartUrl };
}
