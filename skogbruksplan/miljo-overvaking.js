// Overvåking av miljødatakildene og lagring av miljøfilteret (js/miljofilter.js).
// Serveren sjekker hver kilde jevnlig (svar, svartid, antall objekter totalt og med filteret) og husker resultatet i
// 7 dager. Administrator ser status og endrer filteret i admin (js/admin-miljo.js). Filteret er åpent for appen
// (/api/miljofilter): det sier bare hvilke offentlige miljødata som vises. Det lagres hvilken administrator som endret
// filteret og når. Sjekkene sender ingen opplysninger om brukere, bare faste spørringer mot de offentlige tjenestene.
import fs from 'node:fs';
import path from 'node:path';
import { KILDER, MD, STANDARD, rensFilter, avvik, settMiljofilter } from './js/miljofilter.js';

const DOGN = 24 * 3600 * 1000;
const BEHOLD = 7 * DOGN;
const TREG_MS = 8000;
// Testområde for Artskart (rundt Gran på Hadeland). Bare antall funn hentes.
const ARTSKART_OMRADE = 'POLYGON((10.6 60.3,10.8 60.3,10.8 60.4,10.6 60.4,10.6 60.3))';
const UA = { 'User-Agent': 'SkogIQ.ai miljodata (skogiq-production.up.railway.app)' };

export function lagMiljoOvervaking({ fil = null, hent = fetch, intervall = 30 * 60 * 1000, forsteEtter = 60 * 1000, tidsfrist = 20000, naa = () => Date.now() } = {}) {
  let tilstand = { filter: rensFilter(), endret: null, av: null, historikk: {} };
  try { if (fil && fs.existsSync(fil)) { const d = JSON.parse(fs.readFileSync(fil, 'utf8')); tilstand = { ...tilstand, ...d, filter: rensFilter(d.filter), historikk: d.historikk || {} }; } } catch (e) { console.warn('Miljøfilter: kunne ikke lese', e.message); }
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
      tilstand.sistSjekket = naa(); lagre();
      return status();
    })().finally(() => { pagaar = null; });
    return pagaar;
  }

  const statusFor = (r) => (!r ? 'ukjent' : !r.ok ? 'feil' : r.ms > TREG_MS ? 'treg' : 'ok');
  const oppetid = (h, ms) => { const fra = naa() - ms; const x = h.filter((r) => r.t >= fra); return x.length ? Math.round((x.filter((r) => r.ok).length / x.length) * 1000) / 10 : null; };
  function status() {
    return {
      filter: tilstand.filter, standard: STANDARD, avvik: avvik(tilstand.filter), endret: tilstand.endret, av: tilstand.av, sistSjekket: tilstand.sistSjekket || null, tregGrense: TREG_MS,
      kilder: KILDER.map((k) => {
        const h = tilstand.historikk[k.id] || []; const siste = h[h.length - 1] || null;
        const sistOk = [...h].reverse().find((r) => r.ok) || null;
        return { id: k.id, navn: k.navn, eier: k.eier, brukes: k.brukes, utenVis: !!k.utenVis, status: statusFor(siste), siste, sistOk: sistOk ? sistOk.t : null, oppetid24: oppetid(h, DOGN), oppetid7: oppetid(h, BEHOLD), historikk: h.slice(-48).map((r) => ({ t: r.t, ok: r.ok, ms: r.ms })) };
      }),
    };
  }

  function settFilter(f, av) { tilstand.filter = rensFilter(f); tilstand.endret = naa(); tilstand.av = av || null; settMiljofilter(tilstand.filter); lagre(); return status(); }

  let tidtaker = null; let forste = null;
  return {
    filter: () => tilstand.filter, status, sjekk, settFilter,
    // Administratoren som sist endret filteret, er den eneste personopplysningen her.
    slettBruker(u) { if (u && tilstand.av === u) { tilstand.av = null; lagre(); } },
    eksport: (u) => (u && tilstand.av === u ? { sistEndretFilteret: tilstand.endret } : null),
    start() { if (tidtaker) return; forste = setTimeout(() => sjekk().catch(() => {}), forsteEtter); forste.unref?.(); tidtaker = setInterval(() => sjekk().catch(() => {}), intervall); tidtaker.unref?.(); },
    stopp() { clearTimeout(forste); clearInterval(tidtaker); tidtaker = null; },
  };
}

// /api/miljofilter (åpent: appen trenger utvalget før innlogging) og /api/admin/miljo* (bare administrator).
export function miljoApi(m, { erAdmin, cors = () => ({}) }, req, res, sti, ekstraHoder = {}) {
  if (sti !== '/api/miljofilter' && sti !== '/api/admin/miljo' && sti !== '/api/admin/miljo/filter' && sti !== '/api/admin/miljo/sjekk') return false;
  const json = (s, o, cache = 'no-store') => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, ...cors(req), ...ekstraHoder }); res.end(JSON.stringify(o)); return true; };
  if (sti === '/api/miljofilter') {
    if (req.method !== 'GET') return json(405, { feil: 'Metoden er ikke tillatt' });
    return json(200, { filter: m ? m.filter() : rensFilter() }, 'public, max-age=60');
  }
  const a = erAdmin(req); if (!a) return json(a === null ? 401 : 403, { feil: 'Bare for administrator', innlogging: a === null });
  if (!m) return json(200, { aktiv: false });
  if (sti === '/api/admin/miljo' && req.method === 'GET') return json(200, { aktiv: true, ...m.status() });
  if (sti === '/api/admin/miljo/sjekk' && req.method === 'POST') { m.sjekk().then((s) => json(200, { aktiv: true, ...s })).catch((e) => json(500, { feil: e.message })); return true; }
  if (sti === '/api/admin/miljo/filter' && (req.method === 'PUT' || req.method === 'POST')) {
    let n = 0; const d = [];
    req.on('data', (b) => { n += b.length; if (n > 20000) req.destroy(); else d.push(b); });
    req.on('end', () => {
      let kropp; try { kropp = JSON.parse(Buffer.concat(d).toString('utf8') || '{}'); } catch { return json(400, { feil: 'Ugyldig JSON' }); }
      const f = kropp.standard === true ? STANDARD : kropp.filter;
      if (!f || typeof f !== 'object') return json(400, { feil: 'Mangler filter' });
      const svar = json(200, { aktiv: true, ...m.settFilter(f, typeof a === 'string' ? a : null) });
      m.sjekk().catch(() => {}); // nye tall «med filteret»
      return svar;
    });
    return true;
  }
  return json(405, { feil: 'Metoden er ikke tillatt' });
}
