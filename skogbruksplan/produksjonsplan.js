// Produksjonsplanen for tømmer (produksjon.html) lagret på kontoen, slik at den er den samme på PC og mobil.
// Én plan per bruker, med versjonsnummer: lagring med en eldre grunnversjon gir 409 og den nyeste planen tilbake.
// Bare innkjøpere, entreprenører og administratorer har tilgang. Lagres i en JSON-fil på volumet, og slettes og
// eksporteres sammen med kontoen. Bare Node sitt standardbibliotek.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

export const MAKS_PLAN = 3 * 1024 * 1024; // tegn (JSON)
export const ROLLER = ['innkjoper', 'entreprenor'];

export function lagProduksjonsplan({ fil = null, naa = () => Date.now() } = {}) {
  let data = { planer: {} };
  if (fil) try { data = { planer: {}, ...JSON.parse(readFileSync(fil, 'utf8')) }; } catch { /* ny */ }
  let t = null;
  const skriv = () => { writeFileSync(`${fil}.tmp`, JSON.stringify(data)); renameSync(`${fil}.tmp`, fil); };
  const lagre = () => { if (!fil) return; clearTimeout(t); t = setTimeout(() => { try { skriv(); } catch (e) { console.error('Produksjonsplan ble ikke lagret:', e.message); } }, 500); };
  return {
    hent(u) { const p = data.planer[u]; return p ? { plan: p.plan, versjon: p.versjon, endret: p.endret } : { plan: null, versjon: 0, endret: null }; },
    lagre(u, { plan, grunnVersjon } = {}) {
      if (!plan || typeof plan !== 'object' || !Array.isArray(plan.drifter)) return { feil: 'Planen mangler drifter', status: 400 };
      const tekst = JSON.stringify(plan); if (tekst.length > MAKS_PLAN) return { feil: 'Planen er for stor', status: 413 };
      const gml = data.planer[u];
      if (gml && Number(grunnVersjon) !== gml.versjon) return { feil: 'Planen er endret på en annen enhet', status: 409, plan: gml.plan, versjon: gml.versjon, endret: gml.endret };
      const p = { plan: JSON.parse(tekst), versjon: (gml?.versjon || 0) + 1, endret: naa() };
      data.planer[u] = p; lagre();
      return { ok: true, versjon: p.versjon, endret: p.endret };
    },
    slettBruker(u) { if (data.planer[u]) { delete data.planer[u]; lagre(); } },
    eksport(u) { return data.planer[u] || null; },
    flush() { if (fil) { clearTimeout(t); try { skriv(); } catch (e) { console.error('Produksjonsplan ble ikke lagret:', e.message); } } },
    _data: () => data,
  };
}

// HTTP: GET/PUT /api/produksjon – krever innlogget bruker med rollen innkjøper eller entreprenør (eller administrator).
export function produksjonsplanApi(pp, { bruker, harTilgang = () => true, cors = () => ({}) }, req, res, sti, ekstraHoder = {}) {
  if (sti !== '/api/produksjon') return false;
  const json = (status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req), ...ekstraHoder }); res.end(JSON.stringify(obj)); };
  const u = bruker(req); if (!u) { json(401, { feil: 'Logg inn i SkogIQ.ai', innlogging: true }); return true; }
  if (!pp) { json(503, { feil: 'Produksjonsplanen krever registrering av brukere på serveren' }); return true; }
  if (!harTilgang(u)) { json(403, { feil: 'Produksjonsplanleggeren er for innkjøpere og entreprenører. Legg til rollen i Min profil.' }); return true; }
  if (req.method === 'GET') { json(200, { ...pp.hent(u), bruker: u }); return true; }
  if (req.method !== 'PUT') { json(405, { feil: 'Metoden er ikke tillatt' }); return true; }
  let n = 0; const d = [];
  req.on('data', (b) => { n += b.length; if (n > MAKS_PLAN + 10000) { req.destroy(); json(413, { feil: 'Planen er for stor' }); } else d.push(b); });
  req.on('end', () => {
    if (n > MAKS_PLAN + 10000) return;
    let b; try { b = JSON.parse(Buffer.concat(d).toString('utf8') || '{}'); } catch { return json(400, { feil: 'Ugyldig forespørsel' }); }
    const r = pp.lagre(u, b);
    return r.feil ? json(r.status || 400, { ...r, status: undefined }) : json(200, r);
  });
  req.on('error', () => {});
  return true;
}
