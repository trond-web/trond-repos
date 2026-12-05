// Avvik fra satellitt: områder inne i bestandene der trehøyden fra satellitt (Meta/WRI, js/trehoyde.js) avviker
// vesentlig fra planen – hele bestand eller deler av dem. Brukeren går gjennom funnene ett for ett og kan oppdatere
// bestandet, lage et nytt bestand av området, eller ignorere funnet. Endringene lagres som en ajourføring
// (S.ajourforinger) og kan angres som andre ajourføringer.
// Ingen DOM – kan testes i Node. polygon-clipping sendes inn som PC.
import { ZOOM, MIN_KRONE, tilPiksel } from './trehoyde.js';
import { MIDDEL_AV_OVERHOYDE, planHoyde } from './relaskop.js';
import { mpTilUtm, arealUtm, forenkle } from './sporlogg.js';
import { nyId as lagId } from './model.js';
import { nyttNr } from './del.js';

export const STANDARD = {
  celle: 8,          // piksler på zoom 16 per rute (ca. 10 m i Sør-Norge)
  minDaa: 4,         // minste bestand – mindre områder, og deling som gir mindre rest, foreslås ikke
  helBestand: 0.8,   // dekker området mer enn dette, gjelder funnet hele bestandet
  avvikM: 3,         // vesentlig avvik i middelhøyde (m) …
  avvikAndel: 0.3,   // … og som andel av planens høyde
  hogdDekning: 0.2,  // under denne andelen trær over 2 m …
  hogdTopp: 4,       // … og lavere topp enn dette (m) regnes som hogd/åpen flate
  minPlanForHogd: 8, // bare bestand som etter planen har minst denne middelhøyden kan «se hogd ut»
};
export const TYPER = {
  hogd: { navn: 'Ser hogd ut', ikon: '🪓', farge: '#d0543c' },
  lavere: { navn: 'Lavere skog enn i planen', ikon: '⬇', farge: '#e08a1c' },
  hoyere: { navn: 'Høyere skog enn i planen', ikon: '⬆', farge: '#2a78d6' },
};
export const KILDE = 'Satellitt (Meta/WRI)';

const r1 = (v) => Math.round(v * 10) / 10;
const komma = (v) => String(v).replace('.', ',');
const N = 256 * 2 ** ZOOM;
const tilGeo = ([x, y]) => [Math.round(((x / N) * 360 - 180) * 1e7) / 1e7, Math.round(((Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI) * 1e7) / 1e7];
const polygoner = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
const mpGeo = (mp, ox = 0, oy = 0) => (mp.length ? { type: 'MultiPolygon', coordinates: mp.map((p) => p.map((ring) => ring.map(([x, y]) => tilGeo([x + ox, y + oy])))) } : null);
const daaGeo = (g) => (g ? arealUtm(mpTilUtm(g)) / 1000 : 0);
const kopi = (x) => JSON.parse(JSON.stringify(x));
function iRing(x, y, r) { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; }
const iPolys = (x, y, polys) => polys.some((p) => iRing(x, y, p[0]) && !p.slice(1).some((h) => iRing(x, y, h)));
function p90(liste) { const s = liste.slice().sort((a, b) => a - b); return s[Math.floor(0.9 * (s.length - 1))]; }
const median = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

// Klassifiserer en rute mot planens middelhøyde.
export function klasse({ topp, dekning }, plan, o = STANDARD) {
  if (plan == null) return null;
  if (plan >= o.minPlanForHogd && dekning < o.hogdDekning && topp < o.hogdTopp) return 'hogd';
  const grense = Math.max(o.avvikM, o.avvikAndel * plan);
  const middel = topp * 0.88;
  if (middel < plan - grense) return 'lavere';
  if (middel > plan + grense) return 'hoyere';
  return 'ok';
}

// Finner avvik i ett bestand. hentFlis(x, y) → Promise<Uint8Array | null> (zoom 16, 256 × 256).
export async function avvikIBestand(b, hentFlis, PC, { o = STANDARD, dato = null } = {}) {
  const plan = planHoyde(b); if (plan == null || !b.geometri) return [];
  const polys = polygoner(b.geometri).map((p) => p.map((r) => r.map((c) => tilPiksel(c))));
  if (!polys.length) return [];
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const c = o.celle; const cx0 = Math.floor(x0 / c); const cy0 = Math.floor(y0 / c); const nx = Math.floor(x1 / c) - cx0 + 1; const ny = Math.floor(y1 / c) - cy0 + 1;
  const ox = cx0 * c; const oy = cy0 * c; const lokal = polys.map((p) => p.map((r) => r.map(([x, y]) => [Math.round((x - ox) * 1000) / 1000, Math.round((y - oy) * 1000) / 1000])));
  if (nx * ny > 400000) return [];
  const verdier = new Map(); // rute → høyder
  for (let fy = Math.floor(y0 / 256); fy <= Math.floor(y1 / 256); fy++) {
    for (let fx = Math.floor(x0 / 256); fx <= Math.floor(x1 / 256); fx++) {
      const data = await hentFlis(fx, fy); if (!data) continue;
      for (let py = Math.max(0, Math.floor(y0) - fy * 256); py < Math.min(256, Math.ceil(y1) - fy * 256); py++) {
        const y = fy * 256 + py + 0.5;
        for (let px = Math.max(0, Math.floor(x0) - fx * 256); px < Math.min(256, Math.ceil(x1) - fx * 256); px++) {
          const x = fx * 256 + px + 0.5; if (!iPolys(x, y, polys)) continue;
          const k = (Math.floor(y / c) - cy0) * nx + (Math.floor(x / c) - cx0);
          let l = verdier.get(k); if (!l) { l = []; verdier.set(k, l); } l.push(data[py * 256 + px]);
        }
      }
    }
  }
  if (!verdier.size) return [];
  // Ruter: klasse og verdier. Ruter med få piksler (langs kanten) får klassen til naboene.
  const kl = new Array(nx * ny).fill(null); const info = new Map();
  for (const [k, l] of verdier) {
    const topp = p90(l); const dekning = l.filter((v) => v >= MIN_KRONE).length / l.length;
    info.set(k, { topp, dekning, n: l.length });
    if (l.length >= (c * c) / 4) kl[k] = klasse({ topp, dekning }, plan, o);
  }
  // Glatting: flertallet av rute og naboer (3 × 3) bestemmer klassen.
  const glatt = kl.slice();
  for (const k of verdier.keys()) {
    const i = k % nx; const j = (k - i) / nx; const tell = {};
    for (let b2 = -1; b2 <= 1; b2++) for (let a = -1; a <= 1; a++) { const ii = i + a; const jj = j + b2; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const v = kl[jj * nx + ii]; if (v) tell[v] = (tell[v] || 0) + 1; }
    const best = Object.entries(tell).sort((p, q) => q[1] - p[1])[0]; if (best) glatt[k] = best[0];
  }
  // Pikselstørrelse i meter (Web Mercator krymper med breddegraden).
  const lat = tilGeo([0, (y0 + y1) / 2])[1]; const mPx = (40075016.686 / N) * Math.cos((lat * Math.PI) / 180);
  const minRuter = (o.minDaa * 1000) / (c * mPx) ** 2;
  const arealB = daaGeo(b.geometri); const funn = [];
  for (const type of ['hogd', 'lavere', 'hoyere']) {
    // Sammenhengende områder (4-naboer) av samme klasse.
    const sett = new Uint8Array(nx * ny); const deler = [];
    for (const s of verdier.keys()) {
      if (sett[s] || glatt[s] !== type) continue;
      const ko = [s]; const del = []; sett[s] = 1;
      while (ko.length) { const v = ko.pop(); del.push(v); const i = v % nx; const j = (v - i) / nx; for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a; const jj = j + b2; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const w = jj * nx + ii; if (!sett[w] && glatt[w] === type) { sett[w] = 1; ko.push(w); } } }
      if (del.length >= minRuter) deler.push(del);
    }
    if (!deler.length) continue;
    const ruter = deler.flat();
    // Ruter → rektangler per rad → union → klippet mot bestandet.
    // Lokale koordinater (piksler fra bestandets hjørne) – polygon-clipping regner sikrere med små tall.
    const rekt = []; const iSett = new Set(ruter);
    for (let j = 0; j < ny; j++) { let s = -1; for (let i = 0; i <= nx; i++) { const v = i < nx && iSett.has(j * nx + i); if (v && s < 0) s = i; if (!v && s >= 0) { const ax = s * c; const bx = i * c; const yy = j * c; rekt.push([[[ax, yy], [bx, yy], [bx, yy + c], [ax, yy + c], [ax, yy]]]); s = -1; } } }
    let del; let restMp;
    try {
      let mp = rekt.length === 1 ? [rekt[0]] : PC.union(...rekt);
      mp = mp.map((poly) => poly.map((ring) => { const f = forenkle(ring.slice(0, -1), c * 0.45).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]); return f.length >= 3 ? [...f, f[0]] : ring; })).filter((p) => p[0].length >= 4);
      del = mp.length ? PC.intersection(lokal, mp) : [];
      restMp = PC.difference(lokal, del);
    } catch { continue; } // sjelden: geometrien lot seg ikke klippe
    const geo = mpGeo(del, ox, oy); const areal = r1(daaGeo(geo)); if (!geo || areal < o.minDaa) continue;
    const rest = mpGeo(restMp, ox, oy); const arealRest = r1(daaGeo(rest));
    const andel = arealB ? Math.min(1, areal / arealB) : 1;
    const kanDele = areal >= o.minDaa && arealRest >= o.minDaa;
    const hele = andel >= o.helBestand || !kanDele;
    const sat = ruter.map((k) => info.get(k)).filter(Boolean);
    const topp = median(sat.map((x) => x.topp)); const dekning = sat.reduce((s, x) => s + x.dekning, 0) / sat.length;
    const middel = r1(topp * (MIDDEL_AV_OVERHOYDE[b.treslag] || 0.88));
    funn.push({
      id: `sa-${b.id}-${type}`, bestandId: b.id, nr: b.nr, type, areal, arealBestand: r1(arealB), arealRest, andel: Math.round(andel * 100) / 100,
      topp, middel, dekning: Math.round(dekning * 100) / 100, plan, dato, hele, kanDele, valg: hele ? 'hele' : 'del',
      geo, rest: kanDele ? rest : null, status: 'ny',
    });
  }
  return funn;
}

// Alle bestand. hentDato(b) → dato for satellittbildet (fra b.trehoyde om den finnes).
export async function finnAvvik(S, hentFlis, PC, { o = STANDARD, framdrift = () => {} } = {}) {
  const liste = (S.bestand || []).filter((b) => b.geometri); const ut = []; let i = 0;
  for (const b of liste) {
    i++; if (i % 5 === 1) framdrift(`Leter etter avvik fra satellitt … ${i} av ${liste.length} bestand`);
    try { ut.push(...await avvikIBestand(b, hentFlis, PC, { o, dato: b.trehoyde?.dato || null })); } catch { /* ett bestand som feiler, stopper ikke resten */ }
  }
  // Ignorerte funn fra før holdes ignorert.
  const ignorert = new Set((S.satAvvik?.funn || []).filter((f) => f.status === 'ignorert').map((f) => `${f.id}|${Math.round(f.areal)}`));
  for (const f of ut) if (ignorert.has(`${f.id}|${Math.round(f.areal)}`)) f.status = 'ignorert';
  return { laget: new Date().toISOString().slice(0, 10), funn: ut.sort((a, b) => (a.type === 'hogd' ? 0 : 1) - (b.type === 'hogd' ? 0 : 1) || String(a.nr).localeCompare(String(b.nr), 'nb', { numeric: true })) };
}

// Hva som endres i bestandet (eller den nye delen) når funnet brukes.
export function endringer(b, f, { iAar = new Date().getFullYear() } = {}) {
  const aar = f.dato ? Number(f.dato.slice(0, 4)) : null;
  if (f.type === 'hogd') return { hogstklasse: 1, alder: aar ? Math.max(0, iAar - aar) : 0, volumDaa: 0, treantall: null, hoyde: null, tetthetsklasse: null };
  return { hoyde: f.middel };
}
const FELT = { hogstklasse: 'Hogstklasse', alder: 'Alder', volumDaa: 'Volum (m³/daa)', treantall: 'Treantall (per daa)', hoyde: 'Middelhøyde (m)', tetthetsklasse: 'Tetthet' };
export function endringsliste(b, f, o = {}) {
  const e = endringer(b, f, o);
  return Object.entries(e).filter(([k, v]) => (b[k] ?? null) !== (v ?? null)).map(([k, v]) => ({ felt: k, navn: FELT[k] || k, for: b[k] ?? null, etter: v ?? null }));
}

export function tekst(f) {
  const bilde = f.dato ? `satellittbildet fra ${f.dato.slice(0, 4)}` : 'satellittbildet';
  const omfang = f.andel >= 0.95 ? `Hele bestandet (${komma(f.areal)} daa)` : `${komma(f.areal)} daa (${Math.round(f.andel * 100)} % av bestandet)`;
  if (f.type === 'hogd') return `${omfang} ser hogd eller åpent ut på ${bilde}: bare ${Math.round(f.dekning * 100)} % har trær over 2 m, mens planen har ${komma(f.plan)} m middelhøyde.`;
  return `${omfang} har omtrent ${komma(f.middel)} m middelhøyde på ${bilde}, mens planen har ${komma(f.plan)} m.`;
}

// Bruker ett funn. valg: 'hele' | 'del'. Gir posten som lagres i S.ajourforinger (kan angres).
export function anvend(S, f, { valg = f.valg, nyId = lagId, idag = new Date().toISOString().slice(0, 10), iAar = new Date().getFullYear() } = {}) {
  const b = S.bestand.find((x) => x.id === f.bestandId); if (!b) return null;
  const for_ = [kopi(b)]; const nye = []; const logg = [];
  const merk = (x) => { x.merknad = [x.merknad, `${TYPER[f.type].navn} på satellittbilde${f.dato ? ` ${f.dato.slice(0, 4)}` : ''} (Meta/WRI)`].filter(Boolean).join(' · '); };
  let maal = b;
  if (valg === 'del' && f.kanDele && f.rest) {
    const nb = { ...kopi(b), id: nyId('b'), nr: nyttNr(b.nr, S.bestand.map((x) => x.nr)), geometri: f.geo, areal: f.areal, tiltak: [], hogsthistorikk: [] };
    delete nb.oppdragId; delete nb.trehoyde;
    b.geometri = f.rest; b.areal = f.arealRest; delete b.trehoyde;
    S.bestand.push(nb); nye.push(nb.id); maal = nb;
    logg.push(`Bestand ${b.nr} delt: området (${komma(f.areal)} daa) er nytt bestand ${nb.nr}, resten (${komma(f.arealRest)} daa) beholder ${b.nr}.`);
  }
  const e = endringer(maal, f, { iAar });
  if (e.hoyde !== undefined && maal.hoyde !== e.hoyde) maal.hoydeFor = maal.hoyde ?? null;
  Object.assign(maal, e); if (f.type === 'hogd') delete maal.ungskog;
  maal.hoydeKilde = f.type === 'hogd' ? undefined : `${KILDE}${f.dato ? `, bilde ${f.dato.slice(0, 4)}` : ''}`;
  if (maal.hoydeKilde === undefined) delete maal.hoydeKilde;
  merk(maal);
  logg.push(f.type === 'hogd' ? `Bestand ${maal.nr} er satt til hogstklasse I (hogd${f.dato ? ` før ${f.dato.slice(0, 4)}` : ''}).` : `Middelhøyden i bestand ${maal.nr} er satt til ${komma(f.middel)} m.`);
  const post = { id: `aj${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, dato: idag, kilde: KILDE, oppdragId: null, logg, for: for_, nye, m3: null };
  S.ajourforinger = [...(S.ajourforinger || []), post].slice(-10);
  f.status = 'brukt'; f.brukt = { valg: valg === 'del' && nye.length ? 'del' : 'hele', nytt: nye[0] || null, ajourforing: post.id };
  // Andre funn i samme bestand passer ikke lenger med grensene.
  if (nye.length) for (const g of S.satAvvik?.funn || []) if (g !== f && g.bestandId === b.id && g.status === 'ny') { g.status = 'utgatt'; g.utgattAv = post.id; }
  return post;
}

export const ventende = (S) => (S.satAvvik?.funn || []).filter((f) => f.status === 'ny');
