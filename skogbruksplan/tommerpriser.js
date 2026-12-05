// Felles læring om tømmerpriser (Tømmersalg i appen, js/tommerraad.js). Skogeiere som har samtykket, deler sine
// virkesoppgjør og kontrakter. Serveren lagrer bare det som trengs for statistikken, og publiserer bare sammenstilte
// tall. Vernet er laget for både personvern og konkurranserett (utveksling av prisinformasjon):
//   * Lagres: kjøperfirma (bare kjente organisasjoner), kvartal, landsdel, treslag- og hogstgruppe, terrengklasse,
//     avrundet volum og avviket i netto kr/m³ mot SkogIQ sin standardreferanse. Ikke priser, eiendom, bestand,
//     kontaktpersoner eller nøyaktig dato.
//   * Publiseres: bare forskjellen mellom en kjøper og snittet av kjøperne i samme gruppe (ikke prisnivå), avrundet til
//     5 kr, når minst 5 ulike skogeiere står bak kjøperen og minst 2 kjøpere har nok data i gruppen. Antall skogeiere
//     vises bare i intervaller. Bare avsluttede kvartaler (historiske data) og ikke eldre enn 3 år.
//   * Datakvalitet: urimelige verdier avvises, ekstreme avvik kappes, hver skogeier teller likt uansett antall oppgjør,
//     og tallet er medianen av skogeierne, så én ytterliggående skogeier ikke flytter det.
//   * Statistikken publiseres først når eieren slår det på (TOMMERPRISER_PUBLISER=1), etter juridisk vurdering.
//     Til da samles bare bidrag inn med samtykke.
//   * Samtykket kan trekkes når som helst; da slettes alt brukeren har delt. Slettes også med kontoen.
// Bare Node sitt standardbibliotek.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { rensOppgjor, vurderOppgjor, kjentKjoper, gruppeFor, terrengKlasse, cellerFor, LANDSDELER, DELES } from './js/tommerraad.js';
import { STANDARD_INNSTILLINGER } from './js/model.js';

export const REGLER = { minSkogeiere: 5, minKjopere: 2, maksAlderAar: 3, avrunding: 5, kapp: 250, maksPerBruker: 300, maksBody: 400 * 1024 };
export const SAMTYKKE_VERSJON = '1';

const kvartal = (dato) => { const [a, m] = String(dato).split('-').map(Number); return `${a}-K${Math.floor((m - 1) / 3) + 1}`; };
const kvartalNaa = (t) => { const d = new Date(t); return `${d.getUTCFullYear()}-K${Math.floor(d.getUTCMonth() / 3) + 1}`; };
const kvartalTall = (k) => { const [a, q] = k.split('-K').map(Number); return a * 4 + (q - 1); };
const intervall = (n) => (n >= 20 ? '20+' : n >= 10 ? '10–19' : '5–9');
const snitt = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// Rimelighetskontroll av én registrering (før avviket regnes).
export function rimelig(o) {
  const s = Object.values(o.sortiment || {}); if (!s.length) return false;
  if (s.some((x) => x.pris == null || x.pris < 50 || x.pris > 2000 || !(x.m3 > 0) || x.m3 > 50000)) return false;
  if (o.drift != null && (o.drift < 0 || o.drift > 800)) return false;
  const m3 = s.reduce((t, x) => t + x.m3, 0); return m3 >= 1;
}

// Det som lagres for én registrering (eller null hvis den ikke kan brukes).
export function lagreBidrag(rå, { landsdel, naa = Date.now() } = {}) {
  const o = rensOppgjor(rå); const kjoper = kjentKjoper(o.kjoper);
  if (!kjoper || !DELES.includes(o.kilde) || !rimelig(o)) return null;
  const alder = (naa - Date.parse(o.dato)) / (365.25 * 864e5); if (!(alder >= 0) || alder > REGLER.maksAlderAar) return null;
  const v = vurderOppgjor(o, STANDARD_INNSTILLINGER); if (!v || !Number.isFinite(v.avvik) || Math.abs(v.avvik) > 600) return null;
  return { id: String(o.id).slice(0, 40), kvartal: kvartal(o.dato), landsdel: LANDSDELER[landsdel] ? landsdel : null, kjoper, gruppe: gruppeFor(o), terreng: terrengKlasse(o.terreng), avvik: Math.round(v.avvik), m3: Math.round(v.m3 / 10) * 10 };
}

// Den publiserte statistikken fra alle brukernes bidrag.
export function sammenstill(brukere, { naa = Date.now() } = {}) {
  const denne = kvartalTall(kvartalNaa(naa)); const eldst = denne - REGLER.maksAlderAar * 4;
  const celler = new Map(); // celle → kjøper → bruker → [avvik]
  for (const [u, b] of Object.entries(brukere || {})) {
    if (!b?.samtykke) continue;
    for (const liste of Object.values(b.bidrag || {})) for (const r of liste) {
      const q = kvartalTall(r.kvartal); if (q >= denne || q < eldst) continue; // bare avsluttede kvartaler, ikke eldre enn 3 år
      const a = Math.max(-REGLER.kapp, Math.min(REGLER.kapp, r.avvik));
      for (const [celle] of cellerFor({ landsdel: r.landsdel, gruppe: r.gruppe, terreng: r.terreng })) {
        if (!celler.has(celle)) celler.set(celle, new Map()); const ck = celler.get(celle);
        if (!ck.has(r.kjoper)) ck.set(r.kjoper, new Map()); const cu = ck.get(r.kjoper);
        if (!cu.has(u)) cu.set(u, []); cu.get(u).push(a);
      }
    }
  }
  const ut = [];
  for (const [celle, ck] of celler) {
    const kjopere = [];
    for (const [kjoper, cu] of ck) {
      if (cu.size < REGLER.minSkogeiere) continue;
      // Hver skogeier teller likt (snittet av egne oppgjør), og medianen gjør at én ytterliggående skogeier ikke flytter tallet.
      const verdier = [...cu.values()].map(snitt).sort((x, y) => x - y); const h = verdier.length >> 1;
      kjopere.push({ kjoper, m: verdier.length % 2 ? verdier[h] : (verdier[h - 1] + verdier[h]) / 2, n: cu.size });
    }
    if (kjopere.length < REGLER.minKjopere) continue;
    const m0 = snitt(kjopere.map((k) => k.m));
    for (const k of kjopere) ut.push({ celle, kjoper: k.kjoper, rel: Math.round((k.m - m0) / REGLER.avrunding) * REGLER.avrunding || 0, bidrag: intervall(k.n) });
  }
  return ut.sort((a, b) => a.celle.localeCompare(b.celle) || a.kjoper.localeCompare(b.kjoper));
}

export function lagTommerpriser({ fil = null, naa = () => Date.now(), publiser = false } = {}) {
  let data = { brukere: {} };
  if (fil) try { data = { brukere: {}, ...JSON.parse(readFileSync(fil, 'utf8')) }; } catch { /* ny */ }
  let t = null; let buffer = null;
  const skriv = () => { writeFileSync(`${fil}.tmp`, JSON.stringify(data)); renameSync(`${fil}.tmp`, fil); };
  const lagre = () => { buffer = null; if (!fil) return; clearTimeout(t); t = setTimeout(() => { try { skriv(); } catch (e) { console.error('Tømmerpriser ble ikke lagret:', e.message); } }, 500); };
  const antall = (b) => Object.values(b?.bidrag || {}).reduce((s, l) => s + l.length, 0);
  // Rydd bort det som er eldre enn 3 år (lagringstiden).
  const rydd = () => {
    const eldst = kvartalTall(kvartalNaa(naa())) - REGLER.maksAlderAar * 4 - 1; let endret = false;
    for (const b of Object.values(data.brukere)) for (const [p, l] of Object.entries(b.bidrag || {})) { const f = l.filter((r) => kvartalTall(r.kvartal) >= eldst); if (f.length !== l.length) { b.bidrag[p] = f; endret = true; } }
    if (endret) lagre();
  };
  rydd();
  return {
    mine(u) { const b = data.brukere[u]; return { samtykke: b?.samtykke || null, antall: antall(b) }; },
    // Samtykke og bidrag fra én plan (erstatter det som er delt fra planen før).
    del(u, { samtykke, planId, landsdel, bidrag } = {}) {
      const b = data.brukere[u];
      if (!b?.samtykke && samtykke !== SAMTYKKE_VERSJON) return { feil: 'Samtykke mangler', status: 403 };
      if (!Array.isArray(bidrag)) return { feil: 'Bidrag mangler', status: 400 };
      const p = String(planId || 'plan').slice(0, 60);
      const ny = data.brukere[u] || { samtykke: { versjon: SAMTYKKE_VERSJON, dato: new Date(naa()).toISOString() }, bidrag: {} };
      const rensede = []; let avvist = 0; const sett = new Set();
      for (const r of bidrag.slice(0, REGLER.maksPerBruker)) { const x = lagreBidrag(r, { landsdel, naa: naa() }); if (!x || sett.has(x.id)) { avvist++; continue; } sett.add(x.id); rensede.push(x); }
      const andre = antall(ny) - (ny.bidrag[p]?.length || 0);
      if (andre + rensede.length > REGLER.maksPerBruker) return { feil: `Du kan dele høyst ${REGLER.maksPerBruker} oppgjør`, status: 413 };
      ny.bidrag[p] = rensede; if (!rensede.length) delete ny.bidrag[p];
      data.brukere[u] = ny; lagre();
      return { ok: true, delt: rensede.length, avvist, antall: antall(ny) };
    },
    trekk(u) { const had = !!data.brukere[u]; delete data.brukere[u]; if (had) lagre(); return { ok: true }; },
    statistikk() {
      if (buffer && naa() - buffer.tid < 3600e3) return buffer.svar;
      rydd(); const celler = publiser ? sammenstill(data.brukere, { naa: naa() }) : [];
      buffer = { tid: naa(), svar: { publisert: !!publiser, oppdatert: new Date(naa()).toISOString(), regler: { minSkogeiere: REGLER.minSkogeiere, minKjopere: REGLER.minKjopere, maksAlderAar: REGLER.maksAlderAar, avrunding: REGLER.avrunding }, celler } };
      return buffer.svar;
    },
    slettBruker(u) { if (data.brukere[u]) { delete data.brukere[u]; lagre(); } },
    eksport(u) { return data.brukere[u] || null; },
    flush() { if (fil) { clearTimeout(t); try { skriv(); } catch (e) { console.error('Tømmerpriser ble ikke lagret:', e.message); } } },
    _data: () => data,
  };
}

// HTTP: GET /api/tommerpriser (statistikken), GET/PUT/DELETE /api/tommerpriser/mine (samtykke og egne bidrag).
// Krever innlogget bruker.
export function tommerpriserApi(tp, { bruker, cors = () => ({}) }, req, res, sti, ekstraHoder = {}) {
  if (sti !== '/api/tommerpriser' && sti !== '/api/tommerpriser/mine') return false;
  const json = (status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req), ...ekstraHoder }); res.end(JSON.stringify(obj)); };
  const u = bruker(req); if (!u) { json(401, { feil: 'Logg inn i SkogIQ.ai', innlogging: true }); return true; }
  if (!tp) { json(503, { feil: 'Felles læring er ikke slått på' }); return true; }
  if (sti === '/api/tommerpriser') { if (req.method !== 'GET') json(405, { feil: 'Metoden er ikke tillatt' }); else json(200, tp.statistikk()); return true; }
  if (req.method === 'GET') { json(200, tp.mine(u)); return true; }
  if (req.method === 'DELETE') { json(200, tp.trekk(u)); return true; }
  if (req.method !== 'PUT') { json(405, { feil: 'Metoden er ikke tillatt' }); return true; }
  let n = 0; const d = [];
  req.on('data', (b) => { n += b.length; if (n > REGLER.maksBody) { req.destroy(); json(413, { feil: 'For mye data' }); } else d.push(b); });
  req.on('end', () => {
    if (n > REGLER.maksBody) return;
    let b; try { b = JSON.parse(Buffer.concat(d).toString('utf8') || '{}'); } catch { return json(400, { feil: 'Ugyldig forespørsel' }); }
    const r = tp.del(u, b);
    return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r);
  });
  req.on('error', () => {});
  return true;
}
