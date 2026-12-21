// Logg og tilgangskontroll for «🌲 Eiendommer med hogstkvantum» i kommuneanalysen (js/hogstkvantum-kommune-ui.js).
// Søket finner eiendommer (gnr/bnr) med anslått hogstmodent volum over en grense. Selve søket går i nettleseren mot
// åpne data (SR16 og Kartverkets matrikkel) og lagres ikke her. Serveren gir tillatelse bare til innkjøpere, rådgivere
// og administrator, og logger hvem som søkte, når, i hvilken kommune, med hvilken grense og hvor mange treff –
// aldri hvilke eiendommer. Loggen beholdes i 12 måneder, og slettes og eksporteres sammen med kontoen.
// Skogeiere som protesterer (GDPR art. 21), føres på en reservasjonsliste (kommunenr-gnr/bnr) av administrator.
// Eiendommene på listen tas aldri med i søket.
// Bare Node sitt standardbibliotek.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

export const ROLLER = ['innkjoper', 'radgiver'];
export const MIN_M3 = 500; // laveste grense brukeren kan velge
export const MAKS_M3 = 1000000;
export const LAGRES_MS = 365 * 24 * 3600 * 1000;
export const PER_DOGN = 30; // søk per bruker per døgn
export const RESERVASJON = /^\d{4}-\d{1,5}\/\d{1,5}(\/\d{1,4})?$/;
const MAKS_ANTALL = 50000;

export function lagHogstsok({ fil = null, naa = () => Date.now() } = {}) {
  let data = { logg: [], reservert: [] };
  if (fil) try { data = { logg: [], reservert: [], ...JSON.parse(readFileSync(fil, 'utf8')) }; } catch { /* ny */ }
  let t = null;
  const skriv = () => { try { writeFileSync(`${fil}.tmp`, JSON.stringify(data)); renameSync(`${fil}.tmp`, fil); } catch (e) { console.error('Hogstsøk-logg:', e.message); } };
  const lagre = () => { if (!fil) return; clearTimeout(t); t = setTimeout(skriv, 500); };
  const rydd = () => { const grense = naa() - LAGRES_MS; const for0 = data.logg.length; data.logg = data.logg.filter((x) => x.tid >= grense); if (data.logg.length > MAKS_ANTALL) data.logg.splice(0, data.logg.length - MAKS_ANTALL); return for0 !== data.logg.length; };
  rydd();
  return {
    // Start av et søk: sjekker grensen og logger. Gir { ok, id } som brukes når antall treff meldes.
    start(u, { kommunenr, minM3 } = {}) {
      const k = String(kommunenr ?? ''); const m = Number(minM3);
      if (!/^\d{4}$/.test(k)) return { feil: 'Ugyldig kommunenummer', status: 400 };
      if (!Number.isFinite(m) || m < MIN_M3 || m > MAKS_M3) return { feil: `Minste hogstkvantum må være mellom ${MIN_M3} og ${MAKS_M3} m³`, status: 400 };
      const tid = naa();
      if (data.logg.filter((x) => x.bruker === u && tid - x.tid < 24 * 3600 * 1000).length >= PER_DOGN) return { feil: 'Du har søkt mange ganger det siste døgnet – prøv igjen i morgen.', status: 429 };
      const id = `${tid.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      data.logg.push({ id, bruker: u, tid, kommunenr: k, minM3: Math.round(m), treff: null });
      rydd(); lagre(); return { ok: true, id };
    },
    // Antall treff (bare tallet) når søket er ferdig.
    ferdig(u, id, treff) {
      const x = data.logg.find((y) => y.id === id && y.bruker === u); if (!x) return { feil: 'Finnes ikke', status: 404 };
      const n = Number(treff); if (!Number.isInteger(n) || n < 0 || n > 100000) return { feil: 'Ugyldig antall', status: 400 };
      x.treff = n; lagre(); return { ok: true };
    },
    // Reservasjon mot søket (administrator). Nøkkel: «kommunenr-gnr/bnr[/fnr]», f.eks. 3035-12/3.
    reservert() { return [...data.reservert]; },
    reserver(nokkel, paa = true) {
      const k = String(nokkel || '').trim();
      if (!RESERVASJON.test(k)) return { feil: 'Skriv kommunenummer og gnr/bnr, f.eks. 3035-12/3', status: 400 };
      data.reservert = data.reservert.filter((x) => x !== k); if (paa) data.reservert.push(k);
      lagre(); return { ok: true, reservert: [...data.reservert] };
    },
    mine(u) { return data.logg.filter((x) => x.bruker === u).map(({ bruker, ...x }) => x).reverse(); },
    // Oversikt for administrator: alle søk, nyeste først.
    alle() { return [...data.logg].reverse(); },
    eksport(u) { return this.mine(u); },
    slettBruker(u) { const for0 = data.logg.length; data.logg = data.logg.filter((x) => x.bruker !== u); if (for0 !== data.logg.length) lagre(); },
    flush() { if (fil && t) { clearTimeout(t); t = null; skriv(); } },
    rydd() { if (rydd()) lagre(); },
  };
}

// /api/hogstsok: POST { kommunenr, minM3 } → { ok, id } · POST { id, treff } → { ok } · GET → egne søk (admin: alle).
export function hogstsokApi(hs, { meg, cors = () => ({}) }, req, res, sti, ekstraHoder = {}) {
  if (sti !== '/api/hogstsok') return false;
  const json = (status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req), ...ekstraHoder }); res.end(JSON.stringify(obj)); };
  const m = meg(req); if (!m) { json(401, { feil: 'Logg inn i SkogIQ.ai', innlogging: true }); return true; }
  if (!hs) { json(503, { feil: 'Søket krever registrering av brukere på serveren' }); return true; }
  const tilgang = m.admin || (m.roller || []).some((r) => ROLLER.includes(r));
  if (!tilgang) { json(403, { feil: 'Søket etter eiendommer med hogstkvantum er for innkjøpere og rådgivere. Legg til rollen i Min profil.' }); return true; }
  if (req.method === 'GET') { json(200, { sok: m.admin && /[?&]alle=1/.test(req.url || '') ? hs.alle() : hs.mine(m.bruker), reservert: hs.reservert(), admin: !!m.admin }); return true; }
  if (req.method !== 'POST') { json(405, { feil: 'Metoden er ikke tillatt' }); return true; }
  let n = 0; const d = [];
  req.on('data', (b) => { n += b.length; if (n > 2000) { req.destroy(); json(413, { feil: 'For stor forespørsel' }); } else d.push(b); });
  req.on('end', () => {
    if (n > 2000) return;
    let b; try { b = JSON.parse(Buffer.concat(d).toString('utf8') || '{}'); } catch { return json(400, { feil: 'Ugyldig forespørsel' }); }
    if (b.reserver !== undefined) { if (!m.admin) return json(403, { feil: 'Bare administrator kan endre reservasjoner' }); const r = hs.reserver(b.reserver, b.paa !== false); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r); }
    const r = b.id ? hs.ferdig(m.bruker, String(b.id), b.treff) : hs.start(m.bruker, b);
    return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r);
  });
  req.on('error', () => {});
  return true;
}
