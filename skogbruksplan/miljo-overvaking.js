// Overvåking av miljødatakildene og lagring av miljøfilteret (js/miljofilter.js).
// Serveren sjekker hver kilde jevnlig (svar, svartid, antall objekter totalt og med filteret) og husker resultatet i
// 7 dager. Administrator ser status og endrer filteret i admin (js/admin-miljo.js). Filteret er åpent for appen
// (/api/miljofilter): det sier bare hvilke offentlige miljødata som vises. Det lagres hvilken administrator som endret
// filteret og når. Sjekkene sender ingen opplysninger om brukere, bare faste spørringer mot de offentlige tjenestene.
// Administrator kan også legge til eksterne tjenester (WMS, ArcGIS, OGC API Features). De lagres her, overvåkes som de
// faste kildene og hentes via serveren (miljo-ekstern-proxy.js, /api/miljodata/ekstern/<id>/kart|objekter).
import fs from 'node:fs';
import path from 'node:path';
import { KILDER, MD, STANDARD, rensFilter, avvik, settMiljofilter } from './js/miljofilter.js';
import { rensEkstern, offentlig, MAKS_TJENESTER, TYPER } from './js/miljo-eksterne.js';
import { lagEksternProxy } from './miljo-ekstern-proxy.js';

const DOGN = 24 * 3600 * 1000;
const BEHOLD = 7 * DOGN;
const TREG_MS = 8000;
// Testområde for Artskart (rundt Gran på Hadeland). Bare antall funn hentes.
const ARTSKART_OMRADE = 'POLYGON((10.6 60.3,10.8 60.3,10.8 60.4,10.6 60.4,10.6 60.3))';
const UA = { 'User-Agent': 'SkogIQ.ai miljodata (skogiq-production.up.railway.app)' };

export function lagMiljoOvervaking({ fil = null, hent = fetch, oppslag, intervall = 30 * 60 * 1000, forsteEtter = 60 * 1000, tidsfrist = 20000, naa = () => Date.now() } = {}) {
  let tilstand = { filter: rensFilter(), endret: null, av: null, historikk: {}, eksterne: [] };
  try { if (fil && fs.existsSync(fil)) { const d = JSON.parse(fs.readFileSync(fil, 'utf8')); tilstand = { ...tilstand, ...d, filter: rensFilter(d.filter), historikk: d.historikk || {}, eksterne: [] }; for (const t of d.eksterne || []) { try { tilstand.eksterne.push({ ...rensEkstern(t, { eksisterende: tilstand.eksterne }), id: t.id, endret: t.endret || null, av: t.av || null }); } catch { /* ugyldig oppsett hoppes over */ } } } } catch (e) { console.warn('Miljøfilter: kunne ikke lese', e.message); }
  const proxy = lagEksternProxy({ hent, ...(oppslag ? { oppslag } : {}), tjeneste: (id) => tilstand.eksterne.find((t) => t.id === id) || null });
  settMiljofilter(tilstand.filter);
  const lagre = () => { if (!fil) return; try { fs.mkdirSync(path.dirname(fil), { recursive: true }); const tmp = `${fil}.tmp`; fs.writeFileSync(tmp, JSON.stringify(tilstand)); fs.renameSync(tmp, fil); } catch (e) { console.warn('Miljøfilter: kunne ikke lagre', e.message); } };

  const medFrist = async (url, fn) => {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), tidsfrist);
    try { const r = await hent(url, { signal: ctrl.signal, headers: UA }); return await fn(r); } finally { clearTimeout(t); }
  };
  const antallArcgis = (lag, where) => medFrist(`${MD}/${lag}/query?${new URLSearchParams({ where, returnCountOnly: 'true', f: 'json' })}`, async (r) => {
    if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { kode: r.status });
    const d = await r.json(); if (d.error) throw new Error(d.error.message || 'Feil fra tjenesten'); if (typeof d.count !== 'number') throw new Error('Mangler antall');
    return d.count;
  });

  async function sjekkEn(s, f) {
    if (s.type === 'arcgis') {
      const grunn = s.grunn || '1=1'; const antall = await antallArcgis(s.lag, grunn);
      const filtrert = s.filter ? await antallArcgis(s.lag, s.grunn ? `(${grunn}) AND (${s.filter(f)})` : s.filter(f)) : antall;
      return { antall, filtrert };
    }
    if (s.type === 'ogc') return medFrist(s.url, async (r) => { if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { kode: r.status }); const d = await r.json(); if (typeof d.numberMatched !== 'number') throw new Error('Mangler antall'); return { antall: d.numberMatched }; });
    if (s.type === 'artskart') {
      const q = (st) => medFrist(`https://artskart.artsdatabanken.no/publicapi/api/observations/list?${new URLSearchParams({ 'filter.wktPolygon': ARTSKART_OMRADE, 'filter.crs': 'EPSG:4326', crs: 'EPSG:4326', pageSize: '1', pageIndex: '0', ...(st ? { 'filter.status': st } : {}) })}`, async (r) => { if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { kode: r.status }); const d = await r.json(); if (typeof d.TotalCount !== 'number') throw new Error('Mangler antall'); return d.TotalCount; });
      const kat = f.artskart.kategorier.join(',');
      return { antall: await q(''), filtrert: kat ? await q(kat) : 0 };
    }
    return medFrist(s.url, async (r) => {
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { kode: r.status });
      if (s.bilde) { if (!/^image\//.test(r.headers.get('content-type') || '')) throw new Error('Svarte ikke med et bilde'); await r.arrayBuffer(); return {}; }
      const t = await r.text(); if (s.inneholder && !t.includes(s.inneholder)) throw new Error('Uventet svar'); return {};
    });
  }

  let pagaar = null;
  async function sjekk() {
    if (pagaar) return pagaar;
    pagaar = (async () => {
      const f = tilstand.filter;
      await Promise.all(KILDER.map(async (k) => {
        const start = naa(); const rad = { t: start, ok: true, ms: 0 }; const deler = [];
        for (const s of k.sjekk) {
          const t0 = Date.now();
          try { const r = await sjekkEn(s, f); deler.push({ navn: s.navn || null, ok: true, ms: Date.now() - t0, ...r }); } catch (e) { deler.push({ navn: s.navn || null, ok: false, ms: Date.now() - t0, kode: e.kode || null, melding: e.name === 'AbortError' ? 'Svarte ikke innen fristen' : String(e.message || e).slice(0, 200) }); }
        }
        rad.ok = deler.every((d) => d.ok); rad.ms = Math.max(...deler.map((d) => d.ms));
        const forste = deler.find((d) => d.antall != null); if (forste) { rad.antall = forste.antall; rad.filtrert = forste.filtrert ?? forste.antall; }
        const feil = deler.filter((d) => !d.ok); if (feil.length) { rad.melding = feil.map((d) => (d.navn ? `${d.navn}: ` : '') + d.melding).join(' · '); rad.kode = feil[0].kode; }
        if (deler.length > 1) rad.deler = deler.map(({ navn, ok, ms }) => ({ navn, ok, ms }));
        const h = (tilstand.historikk[k.id] ||= []); h.push(rad);
        const grense = naa() - BEHOLD; while (h.length && h[0].t < grense) h.shift();
      }));
      await Promise.all(tilstand.eksterne.filter((t) => t.overvak).map(async (t) => {
        const t0 = Date.now(); const rad = { t: naa(), ok: true, ms: 0 };
        try { Object.assign(rad, await proxy.antall(t)); } catch (e) { rad.ok = false; rad.melding = String(e.message || e).slice(0, 200); rad.kode = e.kode || null; }
        rad.ms = Date.now() - t0;
        const h = (tilstand.historikk[`ekst:${t.id}`] ||= []); h.push(rad);
        const grense = naa() - BEHOLD; while (h.length && h[0].t < grense) h.shift();
      }));
      tilstand.sistSjekket = naa(); lagre();
      return status();
    })().finally(() => { pagaar = null; });
    return pagaar;
  }

  const statusFor = (r) => (!r ? 'ukjent' : !r.ok ? 'feil' : r.ms > TREG_MS ? 'treg' : 'ok');
  const oppetid = (h, ms) => { const fra = naa() - ms; const x = h.filter((r) => r.t >= fra); return x.length ? Math.round((x.filter((r) => r.ok).length / x.length) * 1000) / 10 : null; };
  const brukesTekst = (t) => [t.bruk.kart && 'Kartlag', t.bruk.felt && 'SkogIQ Felt', t.bruk.pefc && 'PEFC-miljødata'].filter(Boolean).join(', ') || 'Ingen steder';
  function rad(nokkel, info) {
    const h = tilstand.historikk[nokkel] || []; const siste = h[h.length - 1] || null;
    const sistOk = [...h].reverse().find((r) => r.ok) || null;
    return { ...info, status: statusFor(siste), siste, sistOk: sistOk ? sistOk.t : null, oppetid24: oppetid(h, DOGN), oppetid7: oppetid(h, BEHOLD), historikk: h.slice(-48).map((r) => ({ t: r.t, ok: r.ok, ms: r.ms })) };
  }
  function status() {
    return {
      filter: tilstand.filter, standard: STANDARD, avvik: avvik(tilstand.filter), endret: tilstand.endret, av: tilstand.av, sistSjekket: tilstand.sistSjekket || null, tregGrense: TREG_MS,
      kilder: [...KILDER.map((k) => rad(k.id, { id: k.id, navn: k.navn, eier: k.eier, brukes: k.brukes, utenVis: !!k.utenVis })),
        ...tilstand.eksterne.filter((t) => t.overvak).map((t) => rad(`ekst:${t.id}`, { id: t.id, navn: `${t.ikon} ${t.navn}`, eier: t.eier || new URL(t.url).hostname, brukes: brukesTekst(t), ekstern: true, skjult: !t.vis }))],
      eksterne: tilstand.eksterne, typer: TYPER, maksTjenester: MAKS_TJENESTER,
    };
  }

  function settFilter(f, av) { tilstand.filter = rensFilter(f); tilstand.endret = naa(); tilstand.av = av || null; settMiljofilter(tilstand.filter); lagre(); return status(); }

  // Ny eller endret ekstern tjeneste (id = eksisterende id ved endring). Kaster feil med norsk tekst.
  function lagreEkstern(t, av) {
    const finnes = t?.id ? tilstand.eksterne.find((x) => x.id === t.id) : null;
    if (t?.id && !finnes) throw Object.assign(new Error('Finner ikke tjenesten'), { status: 404 });
    if (!finnes && tilstand.eksterne.length >= MAKS_TJENESTER) throw Object.assign(new Error(`Høyst ${MAKS_TJENESTER} eksterne tjenester`), { status: 400 });
    const ny = { ...rensEkstern(t, { eksisterende: tilstand.eksterne }), endret: naa(), av: av || null };
    if (finnes) tilstand.eksterne[tilstand.eksterne.indexOf(finnes)] = ny; else tilstand.eksterne.push(ny);
    lagre(); return ny;
  }
  function slettEkstern(id) {
    const i = tilstand.eksterne.findIndex((x) => x.id === id); if (i < 0) return false;
    tilstand.eksterne.splice(i, 1); delete tilstand.historikk[`ekst:${id}`]; lagre(); return true;
  }

  let tidtaker = null; let forste = null;
  return {
    filter: () => tilstand.filter, status, sjekk, settFilter, proxy, lagreEkstern, slettEkstern,
    eksterne: () => tilstand.eksterne.filter((t) => t.vis).map(offentlig),
    // Administratoren som sist endret filteret eller en ekstern tjeneste, er den eneste personopplysningen her.
    slettBruker(u) { if (!u) return; let e = false; if (tilstand.av === u) { tilstand.av = null; e = true; } for (const t of tilstand.eksterne) if (t.av === u) { t.av = null; e = true; } if (e) lagre(); },
    eksport: (u) => { if (!u) return null; const ut = { ...(tilstand.av === u ? { sistEndretFilteret: tilstand.endret } : {}), ...(tilstand.eksterne.some((t) => t.av === u) ? { eksterneTjenester: tilstand.eksterne.filter((t) => t.av === u).map((t) => ({ navn: t.navn, endret: t.endret })) } : {}) }; return Object.keys(ut).length ? ut : null; },
    start() { if (tidtaker) return; forste = setTimeout(() => sjekk().catch(() => {}), forsteEtter); forste.unref?.(); tidtaker = setInterval(() => sjekk().catch(() => {}), intervall); tidtaker.unref?.(); },
    stopp() { clearTimeout(forste); clearInterval(tidtaker); tidtaker = null; },
  };
}

const EKST = /^\/api\/miljodata\/ekstern\/([a-z0-9-]{1,40})\/(kart|objekter)$/;
const lesKropp = (req, maks = 40000) => new Promise((ok) => { let n = 0; const d = []; req.on('data', (b) => { n += b.length; if (n > maks) { req.destroy(); ok(null); } else d.push(b); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(d).toString('utf8') || '{}')); } catch { ok(null); } }); req.on('error', () => ok(null)); });

// /api/miljofilter og /api/miljodata/ekstern/* (åpne: appen trenger utvalget og kartbildene før innlogging, og bilder
// lastes uten innloggingshode) og /api/admin/miljo* (bare administrator).
export function miljoApi(m, { erAdmin, cors = () => ({}), begrens = null }, req, res, sti, ekstraHoder = {}) {
  const ekst = sti.match(EKST);
  if (!ekst && sti !== '/api/miljofilter' && !sti.startsWith('/api/admin/miljo')) return false;
  if (sti.startsWith('/api/admin/miljo') && !/^\/api\/admin\/miljo(\/filter|\/sjekk|\/ekstern|\/ekstern\/prov)?$/.test(sti)) return false;
  const json = (s, o, cache = 'no-store') => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, ...cors(req), ...ekstraHoder }); res.end(JSON.stringify(o)); return true; };
  if (sti === '/api/miljofilter') {
    if (req.method !== 'GET') return json(405, { feil: 'Metoden er ikke tillatt' });
    return json(200, { filter: m ? m.filter() : rensFilter(), eksterne: m ? m.eksterne() : [] }, 'public, max-age=60');
  }
  if (ekst) {
    if (req.method !== 'GET') return json(405, { feil: 'Metoden er ikke tillatt' });
    if (!m) return json(503, { feil: 'Ikke slått på' });
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
    if (begrens && !begrens(ip)) return json(429, { feil: 'For mange forespørsler. Prøv igjen om litt.' });
    const sok = new URL(req.url, 'http://x').search;
    const p = ekst[2] === 'kart' ? m.proxy.kart(ekst[1], sok) : m.proxy.objekter(ekst[1], sok);
    p.then((r) => {
      if (ekst[2] === 'kart') { res.writeHead(200, { 'Content-Type': r.ct, 'Cache-Control': 'public, max-age=600', ...cors(req), ...ekstraHoder }); res.end(r.data); } else json(200, r, 'public, max-age=600');
    }).catch((e) => json(e.status || 502, { feil: e.message }));
    return true;
  }
  const a = erAdmin(req); if (!a) return json(a === null ? 401 : 403, { feil: 'Bare for administrator', innlogging: a === null });
  if (!m) return json(200, { aktiv: false });
  const av = typeof a === 'string' ? a : null;
  if (sti === '/api/admin/miljo' && req.method === 'GET') return json(200, { aktiv: true, ...m.status() });
  if (sti === '/api/admin/miljo/sjekk' && req.method === 'POST') { m.sjekk().then((s) => json(200, { aktiv: true, ...s })).catch((e) => json(500, { feil: e.message })); return true; }
  if (sti === '/api/admin/miljo/ekstern' && req.method === 'DELETE') {
    const id = new URL(req.url, 'http://x').searchParams.get('id');
    return m.slettEkstern(id) ? json(200, { aktiv: true, ...m.status() }) : json(404, { feil: 'Finner ikke tjenesten' });
  }
  if (sti === '/api/admin/miljo/ekstern/prov' && req.method === 'POST') {
    lesKropp(req).then((k) => { if (!k || !TYPER[k.type]) return json(400, { feil: 'Velg type og adresse' }); return m.proxy.prov(k).then((r) => json(200, r)).catch((e) => json(e.status || 502, { feil: e.message })); });
    return true;
  }
  if (sti === '/api/admin/miljo/ekstern' && (req.method === 'PUT' || req.method === 'POST')) {
    lesKropp(req).then((k) => {
      if (!k?.tjeneste) return json(400, { feil: 'Mangler tjeneste' });
      let t; try { t = m.lagreEkstern(k.tjeneste, av); } catch (e) { return json(e.status || 400, { feil: e.message }); }
      json(200, { aktiv: true, lagret: t.id, ...m.status() }); m.sjekk().catch(() => {}); return true;
    });
    return true;
  }
  if (sti === '/api/admin/miljo/filter' && (req.method === 'PUT' || req.method === 'POST')) {
    lesKropp(req, 20000).then((kropp) => {
      if (!kropp) return json(400, { feil: 'Ugyldig JSON' });
      const f = kropp.standard === true ? STANDARD : kropp.filter;
      if (!f || typeof f !== 'object') return json(400, { feil: 'Mangler filter' });
      const svar = json(200, { aktiv: true, ...m.settFilter(f, av) });
      m.sjekk().catch(() => {}); // nye tall «med filteret»
      return svar;
    });
    return true;
  }
  return json(405, { feil: 'Metoden er ikke tillatt' });
}
