// Lokal lagring i IndexedDB. Planene til innloggede brukere lagres i tillegg i skyen (sky.js); den lokale kopien
// gjør at appen virker uten nett.
// «hoved» er planen som er åpen nå. Hver plan lagres også under «plan:<id>», og «planliste» holder oversikten.
import { planHash } from './plan-synk.js';

const DB = 'skogbruksplan';
const STORE = 'tilstand';

let dbLover;
function aapne() {
  if (!dbLover) {
    dbLover = new Promise((res, rej) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }
  return dbLover;
}

let laast = false; // settes når alle dataene er slettet: ingen flere skrivinger før siden lastes på nytt
async function skriv(nokkel, verdi) {
  if (laast) return;
  const db = await aapne();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    if (verdi === undefined) tx.objectStore(STORE).delete(nokkel); else tx.objectStore(STORE).put(verdi, nokkel);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

async function les(nokkel) {
  try {
    const db = await aapne();
    return await new Promise((res, rej) => {
      const req = db.transaction(STORE).objectStore(STORE).get(nokkel);
      req.onsuccess = () => res(req.result ?? null);
      req.onerror = () => rej(req.error);
    });
  } catch {
    return null;
  }
}

export const lagre = (tilstand) => skriv('hoved', tilstand);
export const lagreVerdi = (nokkel, verdi) => skriv(nokkel, verdi);
export const hentVerdi = (nokkel) => les(nokkel);
export const hent = () => les('hoved');

export async function listPlaner() {
  return (await les('planliste')) || [];
}

export async function lagrePlan(plan) {
  if (!plan.planId) throw new Error('Planen mangler id');
  await skriv(`plan:${plan.planId}`, plan);
  const liste = (await listPlaner()).filter((p) => p.id !== plan.planId);
  liste.unshift({
    id: plan.planId,
    navn: plan.eiendom?.navn || 'Plan uten navn',
    areal: plan.bestand.reduce((s, b) => s + (b.areal || 0), 0),
    antall: plan.bestand.length,
    endret: new Date().toISOString(),
    laget: plan.metadata?.laget || null,
    synk: !!plan.synk?.id,
    eier: plan.eier || null,
    kommunenr: plan.eiendom?.kommunenr || null, gnrbnr: plan.eiendom?.gnrbnr || null, // naboeiendommer (naboeiendommer.js)
    // Skylagring (sky.js): «lagret» = siste versjon er i skyen, «endret» = har endringer som ikke er sendt ennå.
    sky: plan.sky ? (planHash(plan) === plan.sky.hash ? 'lagret' : 'endret') : null,
  });
  await skriv('planliste', liste);
}

export const hentPlan = (id) => les(`plan:${id}`);

export async function slettPlan(id) {
  await skriv(`plan:${id}`, undefined);
  await skriv('planliste', (await listPlaner()).filter((p) => p.id !== id));
}

// «Slett alle mine data»: tøm alt på enheten for brukeren – åpen plan, alle planene, filer, buffere og oppsett.
// Planer som tilhører en annen bruker på samme enhet, blir liggende. Etterpå skrives ingenting mer (siden lastes på nytt).
export async function tomLokalt(bruker = null) {
  const db = await aapne();
  const nokler = await new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).getAllKeys(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); });
  const behold = new Set();
  for (const k of nokler) {
    if (k === 'planliste') continue;
    if (String(k).startsWith('plan:')) { const p = await les(k); if (bruker && p?.eier && p.eier !== bruker) { behold.add(p.planId); continue; } }
    await skriv(k, undefined);
  }
  await skriv('planliste', (await listPlaner()).filter((p) => behold.has(p.id)));
  laast = true;
  return { slettet: nokler.length - behold.size - (nokler.includes('planliste') ? 1 : 0), beholdt: behold.size };
}
// Innstillinger i nettleseren som beholdes når dataene slettes: innloggingen, språk, tema og visningsvalg.
const BEHOLD_LS = /^skogiq-(okt|innlogget-for|tema|sprak|sprak-samle|rail-smal|tegnforklaring|sett-versjon|tale-ok|rk-kamera|rk-hoyde|velkommen-.*)$/;
export function tomNettleserlager(lager = globalThis.localStorage) {
  let n = 0;
  try { for (let i = lager.length - 1; i >= 0; i--) { const k = lager.key(i); if (k?.startsWith('skogiq-') && !BEHOLD_LS.test(k)) { lager.removeItem(k); n++; } } } catch { /* privat modus */ }
  return n;
}
