// 🛡 Datavakt: kjører de ekte hentingene i SkogIQ.ai mot en fast eiendom og varsler eieren når noe slutter å virke.
// Kildesjekken (kildesjekk.mjs) ser om tjenestene svarer. Datavakten ser om dataene faktisk kan hentes og tolkes – den
// fanger for eksempel at NIBIO slutter å levere et format (KML i desember 2026), at et lag får nytt navn, eller at
// Kartverket endrer svaret for eiendommer. Bruker appens egne moduler (js/generator.js, js/datagrunnlag.js …).
//
//   node verktoy/datavakt.mjs                    kjør alle sjekkene og skriv resultatet
//   node verktoy/datavakt.mjs --varsle           send varsel (ntfy) ved ny feil, fortsatt feil (én gang i døgnet) og når det virker igjen
//   node verktoy/datavakt.mjs --test-varsel      send et testvarsel
//
// Miljø: NTFY_TOPIC (påkrevd for varsel), NTFY_TOKEN, NTFY_SERVER (standard https://ntfy.sh), DATAVAKT_STATE (tilstandsfil),
// DATAVAKT_PREFIX (mappe med node_modules for @turf/turf og polygon-clipping). Kjøres av .github/workflows/skogiq-datavakt.yml.
// Henter bare offentlige data om en offentlig eiendom (Asker 37/1). Ingen brukerdata.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => process.argv.includes(n);
const EIENDOM = { kommune: { nr: '3203', navn: 'Asker' }, gnr: 37, bnr: 1 };
const RAILWAY = 'https://skogiq-production.up.railway.app';
const PAGES = 'https://trond-web.github.io/trond-repos/skogbruksplan/';
const STATE = process.env.DATAVAKT_STATE || path.join(ROT, '.datavakt-state', 'state.json');
const DOGN = 24 * 3600 * 1000;

const lastModul = (navn) => {
  for (const d of [process.env.DATAVAKT_PREFIX, ROT, path.join(ROT, '..'), path.join(ROT, '..', '..')].filter(Boolean)) {
    try { return createRequire(path.join(d, 'x.js'))(navn); } catch { /* prøv neste */ }
  }
  return null;
};
const medTid = (p, ms, hva) => { let t; return Promise.race([p, new Promise((_, nei) => { t = setTimeout(() => nei(new Error(`${hva} svarte ikke innen ${ms / 1000} s`)), ms); })]).finally(() => clearTimeout(t)); };
const tall = (tekst, re) => Number((String(tekst || '').match(re) || [])[1] || 0);

// ---------- sjekkene ----------
// Hver sjekk gir { ok, tekst }. Planen lages én gang og deles av stegene.
let planLaget = null;
async function lagPlan() {
  if (planLaget) return planLaget;
  const turf = lastModul('@turf/turf'); const klipping = lastModul('polygon-clipping');
  if (!turf) throw new Error('Mangler @turf/turf (npm install @turf/turf@7.2.0 polygon-clipping@0.15.7)');
  const { genererPlan } = await import('../js/generator.js');
  const steg = {};
  const t0 = Date.now();
  planLaget = medTid(genererPlan(EIENDOM, { turf, klipping: klipping?.default || klipping, iAar: new Date().getFullYear(), logg: (id, status, tekst) => { steg[id] = { status, tekst }; } }), 240000, 'Lag skogbruksplan')
    .then((plan) => ({ plan, steg, sek: Math.round((Date.now() - t0) / 1000) }), (e) => ({ feil: e, steg, sek: Math.round((Date.now() - t0) / 1000) }));
  return planLaget;
}
const planSteg = (id, sjekk) => async () => {
  const r = await lagPlan(); const s = r.steg[id];
  if (s?.status === 'feil') return { ok: false, tekst: s.tekst };
  if (r.feil && (!s || s.status !== 'ok')) return { ok: false, tekst: `Planen stoppet før dette steget: ${r.feil.message}` };
  if (!s) return { ok: false, tekst: 'Steget ble ikke kjørt' };
  return sjekk ? sjekk(s.tekst, r) : { ok: true, tekst: s.tekst };
};
const minst = (re, min, hva) => (tekst) => { const n = tall(tekst, re); return n >= min ? { ok: true, tekst } : { ok: false, tekst: `Bare ${n} ${hva} (ventet minst ${min}): ${tekst}` }; };

let dgLaget = null;
async function datagrunnlag() {
  if (dgLaget) return dgLaget;
  dgLaget = (async () => {
    const r = await lagPlan(); if (!r.plan) throw new Error('Planen ble ikke laget');
    const { hentDatagrunnlag } = await import('../js/datagrunnlag.js');
    const plan = { versjon: 1, eiendom: r.plan.eiendom, bestand: r.plan.bestand, registreringer: [] };
    const steg = {}; let n = 0;
    const svar = await medTid(hentDatagrunnlag(plan, { nyId: (p) => `${p}${++n}`, kommunenr: EIENDOM.kommune.nr, logg: (id, tekst, ok) => { steg[id] = { tekst, ok }; } }), 300000, 'Datagrunnlaget');
    return { plan, steg, feil: svar?.feil || [] };
  })().catch((e) => ({ unntak: e }));
  return dgLaget;
}
const dgSteg = (id, sjekk) => async () => {
  const r = await datagrunnlag(); if (r.unntak) return { ok: false, tekst: r.unntak.message };
  const s = r.steg[id];
  if (!s) return { ok: false, tekst: 'Ingen svar fra steget' };
  if (s.ok === false) return { ok: false, tekst: s.tekst };
  return sjekk ? sjekk(s.tekst, r) : { ok: true, tekst: s.tekst };
};

async function nettside(url, inneholder) {
  const r = await medTid(fetch(url, { headers: { 'User-Agent': 'SkogIQ-datavakt/1.0' } }), 30000, url);
  if (!r.ok) return { ok: false, tekst: `${url} svarte ${r.status}` };
  const t = await r.text();
  return inneholder && !inneholder.test(t) ? { ok: false, tekst: `${url} mangler forventet innhold` } : { ok: true, tekst: `${url} svarer` };
}

export const SJEKKER = [
  { id: 'eiendom', navn: 'Eiendomsgrense (Kartverket)', kjor: planSteg('eiendom', minst(/(\d+) daa/, 1000, 'daa')) },
  { id: 'plan', navn: 'Tidligere skogbruksplan (NIBIO)', kjor: planSteg('plan', minst(/(\d+) bestand/, 50, 'bestand')) },
  { id: 'sr16', navn: 'Skogressurskart SR16 (NIBIO)', kjor: planSteg('sr16', minst(/(\d+) skogflater/, 50, 'SR16-flater')) },
  { id: 'mis', navn: 'Miljøregistreringer MiS (NIBIO)', kjor: planSteg('mis', minst(/(\d+)/, 1, 'nøkkelbiotoper')) },
  { id: 'markslag', navn: 'Markslag AR5 (NIBIO)', kjor: planSteg('markslag', (t) => (/Jordbruk/.test(t) ? { ok: true, tekst: t } : { ok: false, tekst: `Fant ikke jordbruksareal: ${t}` })) },
  { id: 'skifter', navn: 'Skifter fra AR5 og jordsmonn (NIBIO)', kjor: planSteg('skifter', minst(/(\d+) skifter/, 1, 'skifter')) },
  { id: 'bygg', navn: 'Bestand og sammenligning', kjor: planSteg('bygg', minst(/(\d+) bestand/, 50, 'bestand')) },
  { id: 'vegetasjon', navn: 'Vegetasjonstype (NIBIO)', kjor: planSteg('vegetasjon') },
  { id: 'miljo', navn: 'Miljødata til PEFC', kjor: dgSteg('miljo', (t, r) => { const f = r.feil.filter((x) => !/^(Miljødata|Veier|Traktorveier|SSB)/.test(x)); return f.length ? { ok: false, tekst: `${t} – feil: ${f.join('; ')}` } : { ok: true, tekst: t }; }) },
  { id: 'nvdb', navn: 'Skogsbilveier (NVDB)', kjor: dgSteg('nvdb') },
  { id: 'fkb', navn: 'Traktorveier og stier (Kartverket FKB)', kjor: dgSteg('fkb') },
  { id: 'ssb', navn: 'Tømmerpriser (SSB)', kjor: dgSteg('ssb') },
  { id: 'kommune', navn: 'Kommuneanalyse SR16 og MiS (Utsira)', kjor: async () => {
    const K = await import('../js/kommuneanalyse.js');
    const d = await medTid(K.hentKommunedata({ nr: '1151', navn: 'Utsira' }), 240000, 'Kommuneanalysen');
    const n = d?.flater?.length ?? d?.flater?.size ?? 0;
    return n >= 10 ? { ok: true, tekst: `${n} skogflater` } : { ok: false, tekst: `Bare ${n} skogflater (ventet minst 10)` };
  } },
  { id: 'hpr-sr16', navn: 'SR16 for hogstmaskindata', kjor: async () => {
    const H = await import('../js/hpr-sr16.js');
    const r = await medTid(H.hentSr16([250000, 6650000, 251000, 6651000]), 120000, 'SR16');
    const n = Array.isArray(r) ? r.length : r?.size ?? 0;
    return n >= 20 ? { ok: true, tekst: `${n} SR16-flater` } : { ok: false, tekst: `Bare ${n} SR16-flater (ventet minst 20)` };
  } },
  { id: 'railway', navn: 'SkogIQ-serveren (Railway)', kjor: () => nettside(`${RAILWAY}/healthz`, /ok/) },
  { id: 'pages', navn: 'SkogIQ på GitHub Pages', kjor: () => nettside(PAGES, /SkogIQ/) },
];

// Kjører en sjekk; feiler den, prøves den én gang til etter et minutt (NIBIO og andre har korte avbrudd).
async function kjorSjekk(s, { nyttForsok = true } = {}) {
  try { const r = await s.kjor(); if (r.ok || !nyttForsok) return r; } catch (e) { if (!nyttForsok) return { ok: false, tekst: e.message }; }
  return null;
}

// ---------- varsel ----------
async function varsle({ tittel, tekst, prioritet = 3, tagger = [] }) {
  const topic = process.env.NTFY_TOPIC; if (!topic) { console.log('(NTFY_TOPIC er ikke satt – varselet sendes ikke)'); return false; }
  const server = (process.env.NTFY_SERVER || 'https://ntfy.sh').replace(/\/$/, '');
  const lenke = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null;
  // JSON-publisering til roten av serveren: UTF-8 i tittel og tekst (hodene tåler bare ASCII).
  const r = await fetch(server, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(process.env.NTFY_TOKEN ? { Authorization: `Bearer ${process.env.NTFY_TOKEN}` } : {}) },
    body: JSON.stringify({ topic, title: tittel, message: tekst, priority: prioritet, tags: tagger, ...(lenke ? { click: lenke, actions: [{ action: 'view', label: 'Se detaljer', url: lenke }] } : {}) }),
  });
  if (!r.ok) console.log(`Varselet ble ikke sendt (ntfy svarte ${r.status})`);
  return r.ok;
}

// ---------- hovedprogram ----------
async function main() {
  if (arg('--test-varsel')) {
    const ok = await varsle({ tittel: '🛡 SkogIQ datavakt – testvarsel', tekst: 'Datavakten er satt opp. Du får beskjed her når noe i SkogIQ.ai slutter å virke, og når det virker igjen.', tagger: ['white_check_mark'] });
    console.log(ok ? 'Testvarsel sendt.' : 'Testvarselet ble ikke sendt.');
    if (!arg('--varsle')) return;
  }
  const tilstand = (() => { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch { return { sjekker: {} }; } })();
  const naa = Date.now();
  const resultat = [];
  for (const s of SJEKKER) {
    const t0 = Date.now(); let r = await kjorSjekk(s);
    resultat.push({ s, r, sek: Math.round((Date.now() - t0) / 1000) });
  }
  // Nytt forsøk for det som feilet (etter et minutt, med ny plan)
  const feilet = resultat.filter((x) => !x.r?.ok);
  if (feilet.length) {
    await new Promise((ok) => setTimeout(ok, arg('--raskt') ? 0 : 60000));
    planLaget = null; dgLaget = null;
    for (const x of feilet) { const t0 = Date.now(); x.r = await kjorSjekk(x.s, { nyttForsok: false }); x.sek += Math.round((Date.now() - t0) / 1000); x.forsok = 2; }
  }

  const linjer = resultat.map(({ s, r, sek, forsok }) => `${r.ok ? '✅' : '❌'} ${s.navn} (${sek} s${forsok ? ', 2 forsøk' : ''}): ${String(r.tekst || '').slice(0, 300)}`);
  console.log(linjer.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 🛡 SkogIQ datavakt\n\n${resultat.map(({ s, r, sek }) => `| ${r.ok ? '✅' : '❌'} | ${s.navn} | ${sek} s | ${String(r.tekst || '').replace(/\|/g, '/').slice(0, 300)} |`).join('\n').replace(/^/, '| | Sjekk | Tid | Resultat |\n|---|---|---|---|\n')}\n`);

  // Varsler: ny feil, fortsatt feil (høyst én gang i døgnet) og virker igjen
  const nye = []; const fortsatt = []; const igjen = [];
  for (const { s, r } of resultat) {
    const f = tilstand.sjekker[s.id] || { ok: true };
    if (!r.ok) {
      if (f.ok) { nye.push({ s, r }); tilstand.sjekker[s.id] = { ok: false, siden: naa, varslet: naa, tekst: r.tekst }; }
      else { if (naa - (f.varslet || 0) >= DOGN) { fortsatt.push({ s, r, siden: f.siden }); f.varslet = naa; } f.tekst = r.tekst; }
    } else {
      if (f.ok === false) igjen.push({ s, siden: f.siden });
      tilstand.sjekker[s.id] = { ok: true, siden: f.ok === false ? naa : (f.siden || naa) };
    }
  }
  tilstand.sist = naa;
  if (arg('--varsle')) {
    const dato = (t) => new Date(t).toLocaleString('nb-NO', { timeZone: 'Europe/Oslo', dateStyle: 'short', timeStyle: 'short' });
    if (nye.length) await varsle({ tittel: `🔴 SkogIQ: ${nye.length === 1 ? nye[0].s.navn : `${nye.length} ting`} virker ikke`, prioritet: 4, tagger: ['rotating_light'], tekst: nye.map(({ s, r }) => `❌ ${s.navn}\n${r.tekst}`).join('\n\n') });
    if (fortsatt.length) await varsle({ tittel: `🟠 SkogIQ: fortsatt feil i ${fortsatt.length === 1 ? fortsatt[0].s.navn : `${fortsatt.length} sjekker`}`, tagger: ['warning'], tekst: fortsatt.map(({ s, r, siden }) => `❌ ${s.navn} (siden ${dato(siden)})\n${r.tekst}`).join('\n\n') });
    if (igjen.length) await varsle({ tittel: `✅ SkogIQ: ${igjen.length === 1 ? igjen[0].s.navn : `${igjen.length} ting`} virker igjen`, prioritet: 2, tagger: ['white_check_mark'], tekst: igjen.map(({ s, siden }) => `✅ ${s.navn}${siden ? ` (feilet fra ${dato(siden)})` : ''}`).join('\n') });
  }
  fs.mkdirSync(path.dirname(STATE), { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(tilstand, null, 1));
  if (resultat.some((x) => !x.r.ok)) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exitCode = 2; });
