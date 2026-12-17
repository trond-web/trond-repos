// Avvik fra satellitt: områder inne i bestandene som åpenbart er hogd etter at dataene for bestandet ble etablert
// (SR16, takst eller annet grunnlag) – hele bestand eller deler av dem – og svekket skog.
//   * Grunnlaget er de nyeste satellittbildene (Sentinel-2, sommeren i år eller i fjor, sentinel2.js på serveren).
//     Hogstindeksen NBR viser hogde og åpne flater med 10 m oppløsning. Hogståret anslås fra bildene for tidligere
//     somre (2017 og senere) og sammenlignes med grunnlagsåret for bestandet (grunnlagAar). Bare hogst etter
//     grunnlagsåret ajourføres automatisk. Er grunnlagsåret ukjent, må funnet gås gjennom manuelt. Hogst før
//     grunnlagsåret tas ikke med (dataene skal allerede vise den).
//   * Svekket skog (NBR har falt, men skogen står) gir et tiltak om å kontrollere i felt – bestandsdataene endres ikke.
//   * Trehøyden fra Meta/WRI (js/trehoyde.js, ca. 2018–2020) brukes ikke til å endre planen: bildene er for gamle og
//     usikre til å ajourføre høyde i bestand som ikke er hogd. Den vises bare som opplysning i bestandet.
// Brukeren går gjennom funnene ett for ett og kan oppdatere bestandet, lage et nytt bestand av området, eller ignorere
// funnet. Endringene lagres som en ajourføring (S.ajourforinger) og kan angres som andre ajourføringer.
// Ingen DOM – kan testes i Node. polygon-clipping sendes inn som PC.
import { ZOOM, MIN_KRONE, tilPiksel } from './trehoyde.js';
import { MIDDEL_AV_OVERHOYDE, planHoyde } from './relaskop.js';
import { mpTilUtm, arealUtm, glattRing } from './sporlogg.js';
import { nyId as lagId } from './model.js';
import { nyttNr } from './del.js';
import { ryddRester, staendeArmer, slaaSammenLike } from './rester.js';
import { skaderI, aarsak, aarsakTekst, AGENTER } from './skogskade.js';
import { foryngEtterAjourforing } from './foryngelse.js';

export const STANDARD = {
  celle: 8,          // piksler på zoom 16 per rute (ca. 10 m i Sør-Norge)
  minDaa: 4,         // minste bestand – mindre områder, og deling som gir mindre rest, foreslås ikke
  helBestand: 0.8,   // dekker området mer enn dette, gjelder funnet hele bestandet
  avvikM: 3,         // vesentlig avvik i middelhøyde (m) …
  avvikAndel: 0.3,   // … og som andel av planens høyde
  hogdDekning: 0.2,  // under denne andelen trær over 2 m …
  hogdTopp: 4,       // … og lavere topp enn dette (m) regnes som hogd/åpen flate
  minPlanForHogd: 8, // bare bestand som etter planen har minst denne middelhøyden kan «se hogd ut»
  s2Celle: 2,        // piksler på zoom 14 per rute (ca. 10 m, satellittens oppløsning)
  aapenNbr: 0.45,    // NBR under dette på sommerbildet: hogd eller åpen flate (skog ligger vanligvis på 0,6–0,8)
  minPlanS2: 6,      // bare bestand med minst denne middelhøyden i planen kan «se hogd ut» på de nye bildene
  svekketFall: 0.12, // NBR har falt minst så mye siden referansesommeren, men skogen står fortsatt: svekket skog
  svekketFor: 0.55,  // … og var frisk skog (NBR minst dette) i referansesommeren
  svekketAarFor: 2,  // referansesommeren: så mange år før de nyeste bildene
  minSvekketDaa: 2,  // svekket skog markeres fra 2 daa (tørre trær og barkbilleangrep kommer ofte i små flekker)
  // Tidligere hogst: flater som ble hogd etter 2017 og har grodd til igjen, ser ut som skog på de nyeste bildene.
  // Laveste NBR i en sommer etter 2017 under aapenNbr, og skog (minst skogFor) sommeren 2017.
  skogFor: 0.55,     // NBR sommeren 2017: det sto skog
  motstridAar: 10,   // planens alder er minst så mange år høyere enn årene siden hogsten: planen har ikke fått med hogsten
  ungskogAar: 5,     // så mange år etter hogsten, og grønt igjen (NBR minst ungskogNbr), regnes flaten som ungskog (HK II)
  ungskogNbr: 0.5,
};
// Økes når søket finner mer enn før, så planer som er sjekket med en eldre utgave, sjekkes på nytt (nyereBilder).
export const METODE = 2;
export const KILDER = {
  s2: { navn: 'Nyeste satellittbilder (Sentinel-2)', zoom: 14, kilde: 'Satellitt (Sentinel-2)' },
  hoyde: { navn: 'Trehøyde fra satellitt (Meta/WRI)', zoom: 16, kilde: 'Satellitt (Meta/WRI)' },
};
export const S2_FORSTE_AAR = 2017;
export const S2_INGEN = 255;
export const nbrFra = (v) => (v === S2_INGEN || v == null ? null : v / 100 - 1);
// Siste sommer med bilder: i år fra juli, ellers i fjor.
export function s2Aar(naa = new Date()) { return naa.getMonth() >= 6 ? naa.getFullYear() : naa.getFullYear() - 1; }
export const TYPER = {
  hogd: { navn: 'Ser hogd ut', ikon: '🪓', farge: '#d0543c' },
  lavere: { navn: 'Lavere skog enn i planen', ikon: '⬇', farge: '#e08a1c' },
  hoyere: { navn: 'Høyere skog enn i planen', ikon: '⬆', farge: '#2a78d6' },
  svekket: { navn: 'Svekket skog', ikon: '🍂', farge: '#9b5fc0' },
};
export const KILDE = 'Satellitt (Meta/WRI)';

const r1 = (v) => Math.round(v * 10) / 10;
const komma = (v) => String(v).replace('.', ',');
const tilGeoZ = (N) => ([x, y]) => [Math.round(((x / N) * 360 - 180) * 1e7) / 1e7, Math.round(((Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI) * 1e7) / 1e7];
const polygoner = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
const mpGeo = (mp, ox = 0, oy = 0, N = 256 * 2 ** ZOOM) => { const tilGeo = tilGeoZ(N); return mp.length ? { type: 'MultiPolygon', coordinates: mp.map((p) => p.map((ring) => ring.map(([x, y]) => tilGeo([x + ox, y + oy])))) } : null; };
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

// Klassifisering av én rute (liste med pikselverdier) for hvert grunnlag.
const RUTE = {
  hoyde: (l, plan, o) => { const topp = p90(l); const dekning = l.filter((v) => v >= MIN_KRONE).length / l.length; return { info: { topp, dekning }, klasse: klasse({ topp, dekning }, plan, o) }; },
  // Sentinel-2: hogd/åpen flate (NBR lav nå), eller svekket skog (står fortsatt, men NBR har falt tydelig siden
  // referansesommeren – tørre eller døende trær, barkbiller, vindfall i bestandet eller tynning). ref: verdiene samme sted før.
  s2: (l, plan, o, ref) => {
    const v = l.filter((x) => x !== S2_INGEN); if (v.length < l.length / 2) return { info: null, klasse: null };
    const nbr = nbrFra(median(v));
    if (o.historisk) { const rv = (ref || []).filter((x) => x != null && x !== S2_INGEN); const nbrFor = rv.length >= l.length / 2 ? nbrFra(median(rv)) : null; return { info: { nbr, nbrFor }, klasse: nbr < o.aapenNbr && nbrFor != null && nbrFor >= o.skogFor ? 'hogd' : 'ok' }; }
    if (plan >= o.minPlanS2 && nbr < o.aapenNbr) return { info: { nbr }, klasse: 'hogd' };
    const rv = (ref || []).filter((x) => x != null && x !== S2_INGEN); const nbrFor = rv.length >= l.length / 2 ? nbrFra(median(rv)) : null;
    const svekket = plan >= o.minPlanS2 && nbrFor != null && nbrFor >= o.svekketFor && nbrFor - nbr >= o.svekketFall;
    return { info: { nbr, nbrFor }, klasse: svekket ? 'svekket' : 'ok' };
  },
};

// Finner avvik i ett bestand. hentFlis(x, y) → Promise<Uint8Array | null> (256 × 256 på grunnlagets zoomnivå).
// hentRef(x, y): samme sted i referansesommeren (bare Sentinel-2, for svekket skog).
// Deler av et område som bare henger sammen gjennom en smal hals (1–2 ruter, ca. 10–20 m), skilles i hver sin gruppe:
// ruter med alle fire naboer i området er «kjerne». Kjerner som ikke henger sammen, blir hver sin del, og de andre rutene
// går til nærmeste kjerne. Deler under minRuter slås sammen med naboen igjen.
export function delVedHals(celler, nx, ny, minRuter) {
  const i = new Set(celler);
  const nab = (v) => { const x = v % nx; const y = (v - x) / nx; const r = []; if (x > 0) r.push(v - 1); if (x < nx - 1) r.push(v + 1); if (y > 0) r.push(v - nx); if (y < ny - 1) r.push(v + nx); return r; };
  const kjerne = new Set(celler.filter((v) => { const n = nab(v); return n.length === 4 && n.every((w) => i.has(w)); }));
  const eier = new Map(); const str = [];
  for (const s of kjerne) {
    if (eier.has(s)) continue; const k = str.length; const ko = [s]; eier.set(s, k); let n = 0;
    while (ko.length) { const v = ko.pop(); n++; for (const w of nab(v)) if (kjerne.has(w) && !eier.has(w)) { eier.set(w, k); ko.push(w); } }
    str.push(n);
  }
  const minK = Math.max(3, minRuter / 4);
  if (str.filter((n) => n >= minK).length < 2) return [celler];
  for (const [v, k] of [...eier]) if (str[k] < minK) eier.delete(v);
  let front = [...eier.keys()];
  while (front.length) { const neste = []; for (const v of front) for (const w of nab(v)) if (i.has(w) && !eier.has(w)) { eier.set(w, eier.get(v)); neste.push(w); } front = neste; }
  const grupper = new Map(); for (const v of celler) { const k = eier.get(v) ?? -1; if (!grupper.has(k)) grupper.set(k, []); grupper.get(k).push(v); }
  // Små grupper (og ruter som ikke nås) slås sammen med gruppen de grenser mest mot.
  let liste = [...grupper.values()];
  for (let runde = 0; runde < 10; runde++) {
    liste.sort((a, b) => a.length - b.length); const liten = liste.find((g) => g.length < minRuter); if (!liten || liste.length < 2) break;
    const ls = new Set(liten); const tell = new Map();
    liste.forEach((g, gi) => { if (g === liten) return; for (const v of g) for (const w of nab(v)) if (ls.has(w)) tell.set(gi, (tell.get(gi) || 0) + 1); });
    const best = [...tell].sort((a, b) => b[1] - a[1])[0]; if (!best) break;
    liste[best[0]].push(...liten); liste = liste.filter((g) => g !== liten);
  }
  return liste;
}

// Ingen småbiter og ingen flerdelte bestand: biter under SMAA_DAA (hogd eller rest) legges til den største biten de
// grenser mot. En liten bit som ikke grenser mot noe (bestandet var flerdelt fra før), blir med den største restbiten.
// Gir hogde biter og restbiter (største først) som multipolygoner i polygon-clipping-format (vanligvis én polygon hver).
export const SMAA_DAA = 2;
export function ryddBiter(hogd, rest, PC, daa) {
  const biter = [...hogd.map((p) => ({ mp: [p], h: true, daa: daa(p) })), ...rest.map((p) => ({ mp: [p], h: false, daa: daa(p) }))];
  const grenser = (a, b) => { try { return PC.union(a, b).length < a.length + b.length; } catch { return false; } };
  const ensomme = [];
  for (const b of biter.filter((x) => x.daa < SMAA_DAA).sort((x, y) => x.daa - y.daa)) {
    if (b.daa >= SMAA_DAA || !biter.includes(b)) continue;
    // Små restbiter (skog som står) legges bare til andre restbiter – ikke til hogstflaten. Hvor de hører hjemme, avgjøres
    // når funnet brukes (js/rester.js), der nabobestandene er kjent. Bare støy fra klippingen (under 0,1 daa) går til alt.
    const mal = biter.filter((x) => x !== b && (b.h || !x.h || b.daa < 0.1) && grenser(x.mp, b.mp)).sort((x, y) => y.daa - x.daa)[0];
    if (!mal) { if (b.h && biter.some((x) => x !== b && !x.h)) { ensomme.push(b); biter.splice(biter.indexOf(b), 1); } continue; }
    mal.mp = PC.union(mal.mp, b.mp); mal.daa += b.daa; biter.splice(biter.indexOf(b), 1);
  }
  const restListe = biter.filter((x) => !x.h).sort((x, y) => y.daa - x.daa);
  if (!restListe.length) for (const b of ensomme.splice(0)) (b.h ? biter : restListe).push(b);
  for (const b of ensomme) { restListe[0].mp = PC.union(restListe[0].mp, b.mp); restListe[0].daa += b.daa; }
  return { hogd: biter.filter((x) => x.h).map((x) => x.mp), rest: restListe.sort((x, y) => y.daa - x.daa).map((x) => x.mp) };
}
const enkel = (g) => (g?.type === 'MultiPolygon' && g.coordinates.length === 1 ? { type: 'Polygon', coordinates: g.coordinates[0] } : g);

export async function avvikIBestand(b, hentFlis, PC, { o = STANDARD, dato = null, kilde = 'hoyde', aar = null, hentRef = null, refAar = null } = {}) {
  const plan = planHoyde(b); if (plan == null || !b.geometri) return [];
  const zoom = KILDER[kilde].zoom; const N = 256 * 2 ** zoom;
  const polys = polygoner(b.geometri).map((p) => p.map((r) => r.map((c) => tilPiksel(c, zoom))));
  if (!polys.length) return [];
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const c = kilde === 's2' ? o.s2Celle : o.celle; const cx0 = Math.floor(x0 / c); const cy0 = Math.floor(y0 / c); const nx = Math.floor(x1 / c) - cx0 + 1; const ny = Math.floor(y1 / c) - cy0 + 1;
  const ox = cx0 * c; const oy = cy0 * c; const lokal = polys.map((p) => p.map((r) => r.map(([x, y]) => [Math.round((x - ox) * 1000) / 1000, Math.round((y - oy) * 1000) / 1000])));
  if (nx * ny > 400000) return [];
  const verdier = new Map(); const refVerdier = new Map(); // rute → pikselverdier (nå og i referansesommeren)
  for (let fy = Math.floor(y0 / 256); fy <= Math.floor(y1 / 256); fy++) {
    for (let fx = Math.floor(x0 / 256); fx <= Math.floor(x1 / 256); fx++) {
      const data = await hentFlis(fx, fy); if (!data) continue;
      const ref = hentRef ? await hentRef(fx, fy) : null;
      for (let py = Math.max(0, Math.floor(y0) - fy * 256); py < Math.min(256, Math.ceil(y1) - fy * 256); py++) {
        const y = fy * 256 + py + 0.5;
        for (let px = Math.max(0, Math.floor(x0) - fx * 256); px < Math.min(256, Math.ceil(x1) - fx * 256); px++) {
          const x = fx * 256 + px + 0.5; if (!iPolys(x, y, polys)) continue;
          const k = (Math.floor(y / c) - cy0) * nx + (Math.floor(x / c) - cx0);
          let l = verdier.get(k); if (!l) { l = []; verdier.set(k, l); } l.push(data[py * 256 + px]);
          if (ref) { let rl = refVerdier.get(k); if (!rl) { rl = []; refVerdier.set(k, rl); } rl.push(ref[py * 256 + px]); }
        }
      }
    }
  }
  if (!verdier.size) return [];
  // Ruter: klasse og verdier. Ruter med få piksler (langs kanten) får klassen til naboene.
  const kl = new Array(nx * ny).fill(null); const info = new Map();
  for (const [k, l] of verdier) {
    const r = RUTE[kilde](l, plan, o, refVerdier.get(k)); if (!r.info) continue;
    info.set(k, { ...r.info, n: l.length });
    if (l.length >= (c * c) / 4) kl[k] = r.klasse;
  }
  // Glatting: flertallet av rute og naboer (3 × 3) bestemmer klassen.
  const glatt = kl.slice();
  for (const k of verdier.keys()) {
    const i = k % nx; const j = (k - i) / nx; const tell = {};
    for (let b2 = -1; b2 <= 1; b2++) for (let a = -1; a <= 1; a++) { const ii = i + a; const jj = j + b2; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const v = kl[jj * nx + ii]; if (v) tell[v] = (tell[v] || 0) + 1; }
    const best = Object.entries(tell).sort((p, q) => q[1] - p[1])[0]; if (best) glatt[k] = best[0];
  }
  // Smale armer av bestandet (1–2 ruter, ca. 10–20 m) glattes ikke: der gjelder klassen i ruta selv, så en smal stripe
  // skog som står igjen ved en hogstflate, ikke regnes som hogd fordi naboene er det.
  {
    const inne = new Set(verdier.keys());
    const nab4 = (k) => { const i = k % nx; const j = (k - i) / nx; return [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, j > 0 ? k - nx : -1, j < ny - 1 ? k + nx : -1]; };
    const kjerne = [...inne].filter((k) => nab4(k).every((w) => w >= 0 && inne.has(w)));
    const aapen = new Set(kjerne); for (const k of kjerne) for (const w of nab4(k)) if (w >= 0 && inne.has(w)) aapen.add(w);
    for (const k of inne) if (!aapen.has(k) && kl[k]) glatt[k] = kl[k];
  }
  // Pikselstørrelse i meter (Web Mercator krymper med breddegraden).
  const lat = tilGeoZ(N)([0, (y0 + y1) / 2])[1]; const mPx = (40075016.686 / N) * Math.cos((lat * Math.PI) / 180);
  const arealB = daaGeo(b.geometri); const funn = [];
  for (const type of ['hogd', 'svekket', 'lavere', 'hoyere']) {
    const minDaa = type === 'svekket' ? o.minSvekketDaa : o.minDaa; const minRuter = (minDaa * 1000) / (c * mPx) ** 2;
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
    // Ruter → rektangler per rad → union → klippet mot bestandet, én gruppe om gangen (deler som bare henger sammen
    // gjennom en smal hals, blir hver sin gruppe). Lokale koordinater (piksler fra bestandets hjørne) – polygon-clipping
    // regner sikrere med små tall.
    const tilMp = (celler) => {
      const rekt = []; const iSett = new Set(celler);
      for (let j = 0; j < ny; j++) { let s = -1; for (let i = 0; i <= nx; i++) { const v = i < nx && iSett.has(j * nx + i); if (v && s < 0) s = i; if (!v && s >= 0) { const ax = s * c; const bx = i * c; const yy = j * c; rekt.push([[[ax, yy], [bx, yy], [bx, yy + c], [ax, yy + c], [ax, yy]]]); s = -1; } } }
      let mp = rekt.length === 1 ? [rekt[0]] : PC.union(...rekt);
      // Kantene glattes (ingen trappetrinn fra rutene). Går klippingen galt med glatte kanter, brukes rutekantene.
      const glatt = mp.map((poly) => poly.map((ring) => { const f = glattRing(ring.slice(0, -1), c * 0.8).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]); return f.length >= 3 ? [...f, f[0]] : ring; })).filter((p) => p[0].length >= 4);
      if (glatt.length) { try { return PC.intersection(lokal, PC.union(glatt)); } catch { /* rutekanter */ } }
      return mp.length ? PC.intersection(lokal, mp) : [];
    };
    let del; let biter;
    try {
      const grupper = deler.flatMap((d) => delVedHals(d, nx, ny, minRuter));
      let brukt = []; const hogd = [];
      for (const g of grupper) { let mp = tilMp(g); if (brukt.length && mp.length) mp = PC.difference(mp, brukt); for (const p of mp) hogd.push(p); brukt = brukt.length ? PC.union(brukt, mp) : mp; }
      biter = ryddBiter(hogd, PC.difference(lokal, brukt), PC, (p) => daaGeo(mpGeo([p], ox, oy, N)));
      del = biter.hogd.flat();
    } catch { continue; } // sjelden: geometrien lot seg ikke klippe
    const geo = enkel(mpGeo(del, ox, oy, N)); const areal = r1(daaGeo(geo)); if (!geo || areal < minDaa) continue;
    const delGeo = (mp) => { const g = enkel(mpGeo(mp, ox, oy, N)); return { geo: g, areal: r1(daaGeo(g)) }; };
    const restDeler = biter.rest.map(delGeo); const rest = restDeler.shift()?.geo || null; const arealRest = rest ? r1(daaGeo(rest)) : 0;
    const hogdDeler = biter.hogd.length > 1 ? biter.hogd.map(delGeo) : null;
    const andel = arealB ? Math.min(1, areal / arealB) : 1;
    const kanDele = areal >= o.minDaa && arealRest >= o.minDaa;
    const hele = andel >= o.helBestand || !kanDele;
    const sat = ruter.map((k) => info.get(k)).filter(Boolean);
    const felles = { bestandId: b.id, nr: b.nr, type, kilde, areal, arealBestand: r1(arealB), arealRest, andel: Math.round(andel * 100) / 100, plan, dato, hele, kanDele, valg: hele || type === 'svekket' ? 'hele' : 'del', // svekket: kontrolltiltak i bestandet, deling bare om brukeren vil
     geo, rest, ...(kanDele && hogdDeler ? { deler: hogdDeler } : {}), ...(restDeler.length ? { restDeler } : {}), status: 'ny' };
    if (kilde === 's2') {
      const nbrFor = type === 'svekket' ? median(sat.map((x) => x.nbrFor).filter((x) => x != null)) : null;
      funn.push({ id: `sa-${b.id}-s2-${type}`, ...felles, aar, nbr: Math.round(median(sat.map((x) => x.nbr)) * 100) / 100, ...(nbrFor != null ? { nbrFor: Math.round(nbrFor * 100) / 100, refAar } : {}), topp: null, middel: null, dekning: null });
    } else {
      const topp = median(sat.map((x) => x.topp)); const dekning = sat.reduce((s, x) => s + x.dekning, 0) / sat.length;
      funn.push({ id: `sa-${b.id}-${type}`, ...felles, topp, middel: r1(topp * (MIDDEL_AV_OVERHOYDE[b.treslag] || 0.88)), dekning: Math.round(dekning * 100) / 100 });
    }
  }
  return funn;
}

// Median NBR innenfor en geometri for ett år (Sentinel-2). hentS2(aar, x, y) → Uint8Array | null (zoom 14).
export async function nbrI(geo, aar, hentS2) {
  const z = KILDER.s2.zoom; const polys = polygoner(geo).map((p) => p.map((r) => r.map((c) => tilPiksel(c, z)))); if (!polys.length) return null;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const v = [];
  for (let fy = Math.floor(y0 / 256); fy <= Math.floor(y1 / 256); fy++) for (let fx = Math.floor(x0 / 256); fx <= Math.floor(x1 / 256); fx++) {
    const d = await hentS2(aar, fx, fy); if (!d) continue;
    for (let py = Math.max(0, Math.floor(y0) - fy * 256); py < Math.min(256, Math.ceil(y1) - fy * 256); py++) for (let px = Math.max(0, Math.floor(x0) - fx * 256); px < Math.min(256, Math.ceil(x1) - fx * 256); px++) {
      if (d[py * 256 + px] !== S2_INGEN && iPolys(fx * 256 + px + 0.5, fy * 256 + py + 0.5, polys)) v.push(d[py * 256 + px]);
    }
  }
  return v.length >= 4 ? nbrFra(median(v)) : null;
}

// Når ble flaten åpen? Søker gjennom somrene fra 2017 (halvering, forutsetter at flaten har vært åpen siden hogsten).
// Gir { hogstAar } (første sommer den er åpen) eller { aapenFra } når den var åpen allerede i 2017.
export async function daterHogst(f, hentS2, { o = STANDARD, aar = f.aar } = {}) {
  const lav = async (y) => { const n = await nbrI(f.geo, y, hentS2).catch(() => null); return n != null && n < o.aapenNbr + 0.05; };
  let lo = S2_FORSTE_AAR; let hi = aar;
  if (lo >= hi) return {};
  if (await lav(lo)) return { aapenFra: lo };
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (await lav(mid)) hi = mid; else lo = mid; }
  return { hogstAar: hi };
}

// Grunnlagsåret for bestandet: året dataene ble målt (SR16, takst eller annet grunnlag). DATAAAR settes når alder og
// volum skrives fram fra dataåret (model.js, generator.js). Uten det brukes takståret når det er eldre enn i år
// (det settes til i år når dataene skrives fram). null = ukjent.
export function grunnlagAar(b, { iAar = new Date().getFullYear() } = {}) {
  const d = Number(b?.ekstra?.DATAAAR); if (d > 1900 && d <= iAar) return d;
  const t = Number(b?.takstAar); if (t > 1900 && t < iAar) return t;
  return null;
}
// Er flaten åpenbart hogd etter grunnlagsåret? 'etter' | 'for' | 'ukjent'. Hogståret h betyr hogst mellom sommeren
// h − 1 og sommeren h; dataene fra grunnlagsåret G viser den ikke når h > G. Åpen allerede i 2017 (aapenFra) og
// grunnlag før det: dataene viste skog, så flaten er hogd etter grunnlaget.
export function hogstMotGrunnlag(f, G) {
  if (G == null) return 'ukjent';
  if (f.hogstAar) return f.hogstAar > G ? 'etter' : 'for';
  if (f.aapenFra) return f.aapenFra > G ? 'etter' : 'for';
  return 'ukjent';
}

// Alle bestand. hentS2(aar, x, y): Sentinel-2 (zoom 14). hentFlis og kilde brukes ikke lenger (trehøyden fra Meta/WRI
// endrer ikke planen) – parametrene står igjen for eldre kall.
// hentEfda(bx, by): blokker fra skogskadeatlaset EFDA (js/skogskade.js) – gir sannsynlig årsak (vind/barkbiller, brann).
export async function finnAvvik(S, hentFlis, PC, { o = STANDARD, framdrift = () => {}, hentS2 = null, aar = s2Aar(), datoer = null, hentEfda = null, iAar = new Date().getFullYear() } = {}) {
  const liste = (S.bestand || []).filter((b) => b.geometri); const ut = []; let i = 0;
  const s2dato = datoer?.length ? datoer.at(-1) : `${aar}`;
  if (!hentS2) return { laget: new Date().toISOString().slice(0, 10), funn: [] };
  { const ras = hentS2; const mem = new Map(); hentS2 = (y, x, z) => { const k = `${y}/${x}/${z}`; if (!mem.has(k)) { mem.set(k, Promise.resolve(ras(y, x, z)).catch(() => null)); if (mem.size > 400) mem.delete(mem.keys().next().value); } return mem.get(k); }; }
  // Laveste verdi per piksel over somrene etter 2017 (tidligere hogst som har grodd til igjen).
  const minFlis = async (x, y) => {
    let m = null;
    for (let aa = S2_FORSTE_AAR + 1; aa <= aar; aa++) { const d = await hentS2(aa, x, y); if (!d) continue; if (!m) { m = Uint8Array.from(d); continue; } for (let i = 0; i < m.length; i++) if (d[i] !== S2_INGEN && (m[i] === S2_INGEN || d[i] < m[i])) m[i] = d[i]; }
    return m;
  };
  for (const b of liste) {
    i++; if (i % 5 === 1) framdrift(`Leter etter hogst og skade på satellittbildene … ${i} av ${liste.length} bestand`);
    try {
      const refAar = aar - o.svekketAarFor; const medRef = refAar >= S2_FORSTE_AAR;
      const nye = await avvikIBestand(b, (x, y) => hentS2(aar, x, y), PC, { o, kilde: 's2', aar, dato: s2dato, hentRef: medRef ? (x, y) => hentS2(refAar, x, y).catch(() => null) : null, refAar: medRef ? refAar : null });
      const G = grunnlagAar(b, { iAar }); const behold = [];
      for (const f of nye) {
        if (f.type === 'hogd') {
          Object.assign(f, await daterHogst(f, hentS2, { o, aar }));
          f.grunnlagAar = G; f.motGrunnlag = hogstMotGrunnlag(f, G);
          if (f.motGrunnlag === 'for') continue; // hogd før dataene ble etablert – dataene skal allerede vise det
        }
        behold.push(f);
      }
      if (o.skogFor != null && !behold.some((f) => f.type === 'hogd')) behold.push(...await tidligereHogst(b, { o, aar, iAar, hentS2, minFlis, PC, dato: s2dato, G }));
      if (hentEfda) for (const f of behold) { const a = aarsak(await skaderI(f.geo, hentEfda).catch(() => null)); if (a) f.efda = a; }
      ut.push(...behold);
    } catch { /* ett bestand som feiler, stopper ikke resten */ }
  }
  // Ignorerte funn fra før holdes ignorert.
  const ignorert = new Set((S.satAvvik?.funn || []).filter((f) => f.status === 'ignorert').map((f) => `${f.id}|${Math.round(f.areal)}`));
  for (const f of ut) if (ignorert.has(`${f.id}|${Math.round(f.areal)}`)) f.status = 'ignorert';
  const orden = (f) => ({ hogd: 0, svekket: 1 }[f.type] ?? 2);
  return { laget: new Date().toISOString().slice(0, 10), metode: METODE, funn: ut.sort((a, b) => orden(a) - orden(b) || String(a.nr).localeCompare(String(b.nr), 'nb', { numeric: true })) };
}

// Tidligere hogst i ett bestand: områder som var skog sommeren 2017, var åpne en sommer etter det, og som planen
// fortsatt har som eldre skog (alderen i planen er minst motstridAar høyere enn årene siden hogsten). Flaten kan ha
// grodd til igjen, så de nyeste bildene alene viser den ikke. Hogståret er første sommer flaten var åpen.
export async function tidligereHogst(b, { o = STANDARD, aar, iAar = new Date().getFullYear(), hentS2, minFlis, PC, dato = null, G = null }) {
  if (b.alder == null || aar <= S2_FORSTE_AAR + 1) return [];
  if (b.alder < o.motstridAar + 1) return []; // ung skog i planen: en hogst etter 2017 kan ikke gi stor motstrid
  const funn = await avvikIBestand(b, minFlis, PC, { o: { ...o, historisk: true }, kilde: 's2', aar, dato, hentRef: (x, y) => hentS2(S2_FORSTE_AAR, x, y) });
  const ut = [];
  for (const f of funn.filter((x) => x.type === 'hogd')) {
    const serie = {}; for (let aa = S2_FORSTE_AAR + 1; aa <= aar; aa++) serie[aa] = await nbrI(f.geo, aa, hentS2).catch(() => null);
    const h = Object.keys(serie).map(Number).find((aa) => serie[aa] != null && serie[aa] < o.aapenNbr + 0.05); if (h == null) continue;
    const nbrMin = Math.min(...Object.values(serie).filter((x) => x != null));
    // En hogstflate gror sakte til: den er åpen flere somre på rad. Én enkelt sommer med lav verdi (skyer, tørke,
    // ungskogpleie) regnes ikke. Tydelig: åpen (under 0,5) de tre første somrene, eller alle somrene siden hogsten.
    const etter = [h, h + 1, h + 2].filter((aa) => aa <= aar).map((aa) => serie[aa]);
    if (h < aar && !(serie[h + 1] != null && serie[h + 1] < o.aapenNbr + 0.1)) continue;
    const tydelig = etter.every((x) => x != null && x < 0.5);
    const siden = iAar - h; if (b.alder - siden < o.motstridAar) continue; // planen har allerede ung skog her
    const nbrNaa = await nbrI(f.geo, aar, hentS2).catch(() => null);
    ut.push({ ...f, id: `sa-${b.id}-s2-tidligere`, historisk: true, tydelig, nbrSerie: Object.entries(serie).filter(([, v]) => v != null).map(([k, v]) => [Number(k), Math.round(v * 100) / 100]), hogstAar: h, nbrMin: nbrMin != null ? Math.round(nbrMin * 100) / 100 : null, nbrNaa: nbrNaa != null ? Math.round(nbrNaa * 100) / 100 : null, planAlder: b.alder, grunnlagAar: G, motGrunnlag: hogstMotGrunnlag({ hogstAar: h }, G) });
  }
  return ut;
}

// Hva som endres i bestandet (eller den nye delen) når funnet brukes.
export function endringer(b, f, { iAar = new Date().getFullYear() } = {}) {
  const aar = f.kilde === 's2' ? (f.hogstAar || f.aapenFra || f.aar) : f.dato ? Number(f.dato.slice(0, 4)) : null;
  if (f.type === 'svekket') return {}; // egenskapene er ukjente – et kontrolltiltak legges inn i stedet
  // Ny hogstflate: I a. Foryngelsen skal være på plass innen fristen i forskriften, og tettheten vurderes i felt etterpå.
  // Tidligere hogst som har grodd til: ungskog (HK II) når det er gått noen år og flaten er grønn igjen.
  if (f.type === 'hogd' && f.historisk && aar && iAar - aar >= STANDARD.ungskogAar && (f.nbrNaa ?? 0) >= STANDARD.ungskogNbr) return { hogstklasse: 2, alder: iAar - aar, volumDaa: 0, treantall: null, hoyde: null, tetthetsklasse: null };
  if (f.type === 'hogd') return { hogstklasse: 1, alder: aar ? Math.max(0, iAar - aar) : 0, volumDaa: 0, treantall: null, hoyde: null, tetthetsklasse: 'a' };
  return { hoyde: f.middel };
}
const FELT = { hogstklasse: 'Hogstklasse', alder: 'Alder', volumDaa: 'Volum (m³/daa)', treantall: 'Treantall (per daa)', hoyde: 'Middelhøyde (m)', tetthetsklasse: 'Tetthet' };
export function endringsliste(b, f, o = {}) {
  const e = endringer(b, f, o);
  return Object.entries(e).filter(([k, v]) => (b[k] ?? null) !== (v ?? null)).map(([k, v]) => ({ felt: k, navn: FELT[k] || k, for: b[k] ?? null, etter: v ?? null }));
}

// Året bildet er fra.
export const bildeAar = (f) => (f.kilde === 's2' ? f.aar : f.dato ? Number(f.dato.slice(0, 4)) : null);

export function tekst(f, { medEfda = true } = {}) { const t = tekstUten(f); return f.efda && medEfda ? `${t} ${aarsakTekst(f.efda)}` : t; }
export { aarsakTekst };
function tekstUten(f) {
  if (f.kilde === 's2' && f.type === 'svekket') {
    const omfang = f.andel >= 0.95 ? `Hele bestandet (${komma(f.areal)} daa)` : `${komma(f.areal)} daa (${Math.round(f.andel * 100)} % av bestandet)`;
    const fall = f.nbrFor != null ? ` Vegetasjonsindeksen (NBR) har falt fra ${komma(f.nbrFor)} til ${komma(f.nbr)} siden sommeren ${f.refAar}.` : '';
    return `${omfang} ser svekket ut på de nyeste satellittbildene (Sentinel-2, sommeren ${f.aar}): skogen står fortsatt, men er tydelig tørrere eller glissere enn før.${fall} Det kan være tørre eller døende trær, barkbiller, vindfall i bestandet eller en tynning. Kontroller i felt.`;
  }
  if (f.kilde === 's2' && f.historisk) {
    const omfang = f.andel >= 0.95 ? `Hele bestandet (${komma(f.areal)} daa)` : `${komma(f.areal)} daa (${Math.round(f.andel * 100)} % av bestandet)`;
    const gront = f.nbrNaa != null && f.nbrNaa >= STANDARD.ungskogNbr ? ` Flaten har grodd til igjen (NBR ${komma(f.nbrNaa)} sommeren ${f.aar}), så den ser ut som skog på de nyeste bildene alene.` : '';
    const usikker = f.tydelig ? '' : ' Flaten grodde raskt til igjen, så det kan også ha vært en tynning eller ungskogpleie. Kontroller før du oppdaterer.';
    return `${omfang} ble trolig hogd mellom sommeren ${f.hogstAar - 1} og sommeren ${f.hogstAar}: satellittbildene (Sentinel-2) viser skog i 2017 og en åpen flate fra ${f.hogstAar} (NBR ned til ${komma(f.nbrMin)}). Planen har ${f.planAlder} år gammel skog her, men hogsten er bare omtrent ${Math.max(0, f.aar - f.hogstAar)} år gammel.${gront}${usikker}`;
  }
  if (f.kilde === 's2') {
    const omfang = f.andel >= 0.95 ? `Hele bestandet (${komma(f.areal)} daa)` : `${komma(f.areal)} daa (${Math.round(f.andel * 100)} % av bestandet)`;
    const naar = f.hogstAar ? ` Bildene fra tidligere somre viser at flaten trolig ble hogd mellom sommeren ${f.hogstAar - 1} og sommeren ${f.hogstAar}.` : f.aapenFra ? ` Flaten var åpen allerede sommeren ${f.aapenFra}.` : '';
    const grunnlag = f.motGrunnlag === 'etter' ? ` Dataene for bestandet er fra ${f.grunnlagAar}, så hogsten har skjedd etter at bestandet ble registrert.` : f.motGrunnlag === 'ukjent' ? (f.grunnlagAar == null ? ' Vi vet ikke hvilket år dataene for bestandet er fra, så SkogIQ kan ikke se om hogsten skjedde før eller etter. Kontroller før du oppdaterer.' : ' Bildene viser ikke når flaten ble hogd. Kontroller før du oppdaterer.') : '';
    return `${omfang} ser hogd eller åpent ut på de nyeste satellittbildene (Sentinel-2, sommeren ${f.aar}), mens planen har ${komma(f.plan)} m middelhøyde.${naar}${grunnlag}`;
  }
  const bilde = f.dato ? `satellittbildet fra ${f.dato.slice(0, 4)}` : 'satellittbildet';
  const omfang = f.andel >= 0.95 ? `Hele bestandet (${komma(f.areal)} daa)` : `${komma(f.areal)} daa (${Math.round(f.andel * 100)} % av bestandet)`;
  if (f.type === 'hogd') return `${omfang} ser hogd eller åpent ut på ${bilde}: bare ${Math.round(f.dekning * 100)} % har trær over 2 m, mens planen har ${komma(f.plan)} m middelhøyde.${f.gront ? ` De nyeste satellittbildene (sommeren ${f.gront}) viser vegetasjon igjen, så flaten har trolig fått ungskog.` : ''}`;
  return `${omfang} har omtrent ${komma(f.middel)} m middelhøyde på ${bilde}, mens planen har ${komma(f.plan)} m.`;
}

// Bruker ett funn. valg: 'hele' | 'del'. Gir posten som lagres i S.ajourforinger (kan angres).
export function anvend(S, f, { valg = f.valg, nyId = lagId, idag = new Date().toISOString().slice(0, 10), iAar = new Date().getFullYear(), PC = null, T = null } = {}) {
  const b = S.bestand.find((x) => x.id === f.bestandId); if (!b) return null;
  const for_ = [kopi(b)]; const nye = []; const logg = [];
  const ba = bildeAar(f); const kildeNavn = KILDER[f.kilde || 'hoyde'].kilde;
  const merk = (x) => { x.merknad = [x.merknad, `${TYPER[f.type].navn} på satellittbilde${ba ? ` ${ba}` : ''} (${f.kilde === 's2' ? 'Sentinel-2' : 'Meta/WRI'})${f.hogstAar ? `, trolig hogd ${f.hogstAar - 1}–${f.hogstAar}` : ''}${f.efda ? `; EFDA: ${AGENTER[f.efda.agent].navn} ${f.efda.aar}` : ''}`].filter(Boolean).join(' · '); };
  let maalListe = [b]; const deling = [];
  if (valg === 'del' && f.kanDele && f.rest) {
    // Hver hogd del blir eget bestand, og løse rester av bestandet blir egne bestand med de gamle egenskapene,
    // så ingen bestand blir flerdelte.
    const alleNr = () => S.bestand.map((x) => x.nr);
    const orig = kopi(b); maalListe = [];
    for (const d of f.deler?.length ? f.deler : [{ geo: f.geo, areal: f.areal }]) {
      const nb = { ...kopi(orig), id: nyId('b'), nr: nyttNr(b.nr, alleNr()), geometri: d.geo, areal: d.areal, tiltak: [], hogsthistorikk: [] };
      delete nb.oppdragId; delete nb.trehoyde; delete nb.laserhoyde;
      S.bestand.push(nb); nye.push(nb.id); maalListe.push(nb);
    }
    const restNr = []; const restIds = [b.id];
    // Med geometribiblioteket fordeler ryddRester restene (js/rester.js); da samles de i bestandet først.
    const samleRester = !!PC && f.type === 'hogd' && f.restDeler?.length;
    if (samleRester) b.geometri = { type: 'MultiPolygon', coordinates: [f.rest, ...f.restDeler.map((d) => d.geo)].flatMap((g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)) };
    for (const d of samleRester ? [] : f.restDeler || []) {
      const nb = { ...kopi(orig), id: nyId('b'), nr: nyttNr(b.nr, alleNr()), geometri: d.geo, areal: d.areal, tiltak: (orig.tiltak || []).map((t) => ({ ...t, id: nyId('t') })) };
      delete nb.oppdragId; delete nb.trehoyde; delete nb.laserhoyde;
      nb.merknad = [nb.merknad, `Skilt ut fra bestand ${b.nr} – delen ligger for seg selv etter hogsten`].filter(Boolean).join(' · ');
      S.bestand.push(nb); nye.push(nb.id); restNr.push(nb.nr); restIds.push(nb.id);
    }
    if (!samleRester) b.geometri = f.rest;
    b.areal = f.arealRest; delete b.trehoyde;
    deling.push({ fra: b.id, hogd: maalListe.map((x) => x.id), rest: restIds });
    const nyeNr = maalListe.map((x) => x.nr);
    logg.push(`Bestand ${b.nr} delt: ${nyeNr.length === 1 ? `området (${komma(f.areal)} daa) er nytt bestand ${nyeNr[0]}` : `de ${nyeNr.length} hogde områdene (${komma(f.areal)} daa) er nye bestand ${nyeNr.join(', ')}`}, resten (${komma(f.arealRest)} daa) beholder ${b.nr}.${restNr.length ? ` Deler av resten som ligger for seg selv, er egne bestand: ${restNr.join(', ')}.` : ''}`);
  }
  // Hele bestandet: skog som står igjen (smale striper og flekker utenfor det hogde området), skilles ut og fordeles
  // som rester (js/rester.js) – til nabobestand med lik skog, ellers tilbake til hogstflaten.
  if (maalListe[0] === b && f.type === 'hogd' && PC && T) {
    const sk = staendeArmer(PC, T, b.geometri, f.geo);
    if (sk) {
      const orig = kopi(b);
      const tmp = { ...orig, id: nyId('b'), nr: b.nr, midlertidigRest: true, geometri: { type: 'MultiPolygon', coordinates: sk.armer }, tiltak: (orig.tiltak || []).map((t) => ({ ...t, id: nyId('t') })) };
      delete tmp.oppdragId; delete tmp.trehoyde;
      b.geometri = sk.kjerne; b.areal = r1(daaGeo(b.geometri)); delete b.trehoyde;
      S.bestand.push(tmp); nye.push(tmp.id); deling.push({ fra: b.id, hogd: [b.id], rest: [tmp.id], hele: true });
    }
  }
  for (const maal of maalListe) {
  const e = endringer(maal, f, { iAar });
  if (e.hoyde !== undefined && maal.hoyde !== e.hoyde) maal.hoydeFor = maal.hoyde ?? null;
  Object.assign(maal, e); if (f.type === 'hogd') { delete maal.ungskog; maal.ekstra = { ...(maal.ekstra || {}), DATAAAR: bildeAar(f) || iAar }; }
  if (f.type === 'svekket') maal.tiltak = [...(maal.tiltak || []), kontrollTiltak(f, { nyId, iAar })];
  maal.hoydeKilde = f.type === 'hogd' ? undefined : f.type === 'svekket' ? maal.hoydeKilde : `${kildeNavn}${ba ? `, bilde ${ba}` : ''}`;
  if (maal.hoydeKilde === undefined) delete maal.hoydeKilde;
  merk(maal);
  logg.push(f.type === 'svekket' ? `Bestand ${maal.nr} er merket som svekket skog, med tiltak: kontroller skogskade (${iAar}).` : f.type === 'hogd' ? (f.historisk && endringer(maal, f, { iAar }).hogstklasse === 2 ? `Bestand ${maal.nr} er satt til hogstklasse II, ${iAar - f.hogstAar} år (trolig hogd ${f.hogstAar - 1}–${f.hogstAar}, nå ungskog).` : f.hogstAar ? `Bestand ${maal.nr} er satt til hogstklasse I (trolig hogd ${f.hogstAar - 1}–${f.hogstAar}).` : `Bestand ${maal.nr} er satt til hogstklasse I (hogd${ba ? ` før ${ba}` : ''}).`) : `Middelhøyden i bestand ${maal.nr} er satt til ${komma(f.middel)} m.`);
  }
  const post = { id: `aj${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, dato: idag, kilde: kildeNavn, oppdragId: null, logg, for: for_, nye, m3: null, ...(deling.length ? { deling } : {}) };
  if (deling.length && f.type === 'hogd') ryddRester(S, post, PC, { nyId, T });
  if (f.type === 'hogd') slaaSammenLike(S, post, PC);
  // Foryngelse for de hogde bestandene: markberedning, planting og ungskogpleie (js/foryngelse.js) – lagt rett inn
  // eller foreslått, etter brukerens valg. Eldre hogst som alt er ungskog (hogstklasse II), får bare ungskogpleie.
  if (f.type === 'hogd') {
    foryngEtterAjourforing(S, post, maalListe.map((m) => (m.hogstklasse === 2 ? { id: m.id, hogstAar: f.hogstAar || f.aapenFra || f.aar || iAar, kunPleie: true, alder: m.alder ?? null } : { id: m.id, hogstAar: f.hogstAar || f.aapenFra || f.aar || iAar })), { iAar, kilde: 'satellitt', nyId });
  }
  S.ajourforinger = [...(S.ajourforinger || []), post].slice(-10);
  f.status = 'brukt'; f.brukt = { valg: valg === 'del' && nye.length ? 'del' : 'hele', nytt: post.nye[0] || null, ajourforing: post.id };
  // Andre funn i bestand som er delt eller har fått rester, passer ikke lenger med grensene.
  const endret = new Set(nye.length ? post.for.map((x) => x.id) : []);
  for (const g of S.satAvvik?.funn || []) if (g !== f && endret.has(g.bestandId) && g.status === 'ny') { g.status = 'utgatt'; g.utgattAv = post.id; }
  return post;
}

// Svekket skog: et tiltak om å kontrollere skaden i felt (og eventuelt ta ut skadde trær).
export function kontrollTiltak(f, { nyId = lagId, iAar = new Date().getFullYear() } = {}) {
  return { id: nyId('t'), type: 'annet', aar: iAar, prioritet: 1, status: 'planlagt', kilde: 'satellitt', kommentar: `Kontroller skogskade (${komma(f.areal)} daa svekket skog på satellittbilde ${f.aar}): tørre trær, barkbiller, vindfall eller råte. Ta eventuelt ut skadde trær.` };
}

// Funn som venter på gjennomgang. Eldre funn fra trehøyden (Meta/WRI) og høydeavvik (lavere/høyere skog) vises ikke
// lenger – de skal ikke endre planen. Gamle hogstfunn fra Sentinel-2 uten vurdering mot grunnlaget regnes som ukjente.
export const ventende = (S) => (S.satAvvik?.funn || []).filter((f) => f.status === 'ny' && f.kilde === 's2' && (f.type === 'hogd' || f.type === 'svekket'));

// Kan funnet ajourføres automatisk? Bare hogst som åpenbart er etter grunnlagsåret.
// Tidligere hogst brukes automatisk: planens alder strider tydelig mot hogsten (se tidligereHogst).
export const automatisk = (f) => f.type === 'hogd' && (f.historisk ? !!f.tydelig : f.motGrunnlag === 'etter');
// Hvorfor funnet må gås gjennom manuelt (eller null).
export const manuellGrunn = (f) => (automatisk(f) ? null : f.type === 'svekket' ? 'svekket' : 'ukjent');

// Hva automatisk ajourføring vil gjøre (uten å endre noe). manuelt: funn som må gås gjennom ett og ett.
export function automatiskPlan(S) {
  const liste = ventende(S); const bruk = liste.filter(automatisk); const manuelt = liste.filter((f) => !automatisk(f));
  const bestand = new Set(bruk.map((f) => f.bestandId));
  return { bruk, manuelt, ukjent: manuelt.filter((f) => f.type === 'hogd' && !f.historisk), usikker: manuelt.filter((f) => f.type === 'hogd' && f.historisk), svekket: manuelt.filter((f) => f.type === 'svekket'), bestand: bestand.size, nye: bruk.filter((f) => f.valg === 'del' && f.kanDele).length };
}

// Automatisk ajourføring: bruker hogstfunnene som åpenbart er etter grunnlagsåret, med SkogIQ sitt forslag (nytt
// bestand der bare en del er hogd, ellers hele bestandet). Andre funn hoppes over og må gås gjennom manuelt. Alt
// lagres som ÉN ajourføring, så alt kan angres med ett trykk.
export function anvendAlle(S, { iAar = new Date().getFullYear(), idag = new Date().toISOString().slice(0, 10), nyId = lagId, PC = null, T = null } = {}) {
  const { bruk, manuelt } = automatiskPlan(S); const eldre = manuelt;
  const rekke = bruk.slice();
  const forFor = new Map(); const nye = []; const logg = []; const brukt = []; let utgatt = 0; const forPoster = new Set((S.ajourforinger || []).map((x) => x.id));
  for (const f of rekke) {
    if (f.status !== 'ny') { utgatt++; continue; } // bestandet ble delt av et tidligere funn
    const b = S.bestand.find((x) => x.id === f.bestandId); if (!b) continue;
    if (!forFor.has(b.id) && !nye.includes(b.id)) forFor.set(b.id, kopi(b));
    const p = anvend(S, f, { valg: f.valg === 'del' && f.kanDele ? 'del' : 'hele', iAar, idag, nyId, PC, T });
    if (!p) continue;
    for (const x of p.for) if (!forFor.has(x.id) && !nye.includes(x.id)) forFor.set(x.id, x); // nabobestand som fikk rester
    nye.push(...p.nye); logg.push(...p.logg); brukt.push(f);
  }
  // Slå sammen til én post.
  const egne = (S.ajourforinger || []).filter((x) => !forPoster.has(x.id));
  if (!egne.length) return { post: null, brukt, eldre, manuelt: eldre, utgatt };
  const post = { id: `aj${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, dato: idag, kilde: 'Satellitt – automatisk ajourføring', oppdragId: null, logg, for: [...forFor.values()], nye, m3: null, automatisk: true, deling: egne.flatMap((x) => x.deling || []) };
  S.ajourforinger = [...(S.ajourforinger || []).filter((x) => forPoster.has(x.id)), post].slice(-10);
  for (const f of brukt) f.brukt.ajourforing = post.id;
  const egneId = new Set(egne.map((x) => x.id));
  for (const t of S.tiltaksforslag || []) if (egneId.has(t.ajourId)) t.ajourId = post.id;
  for (const b of S.bestand) for (const t of b.tiltak || []) if (egneId.has(t.ajourId)) t.ajourId = post.id;
  const fy = egne.flatMap((x) => x.foryngelse?.tiltak || []); if (fy.length) post.foryngelse = { modus: egne.find((x) => x.foryngelse)?.foryngelse.modus, tiltak: fy };
  for (const g of S.satAvvik?.funn || []) if (g.utgattAv && egne.some((x) => x.id === g.utgattAv)) g.utgattAv = post.id;
  return { post, brukt, eldre, manuelt: eldre, utgatt };
}

// Har det kommet nyere bilder enn de som ble brukt sist? sisteDato: nyeste scene som finnes nå (ÅÅÅÅ-MM-DD).
export function nyereBilder(S, { aar, sisteDato = null } = {}) {
  const sa = S.satAvvik; if (!sa) return null;
  if (aar > (sa.aar || 0)) return { grunn: 'aar', aar };
  if ((sa.metode || 1) < METODE && sa.kilde !== 'hoyde') return { grunn: 'metode', aar };
  const brukt = sa.datoer?.at(-1);
  // En scene som fantes alt da søket ble kjørt, er ikke ny – den ble valgt bort (f.eks. skyer over eiendommen), og
  // ville blitt valgt bort igjen. Nye scener legges ut på AWS noen dager etter opptaket, derfor 5 dagers margin.
  const kjort = sa.laget ? new Date(Date.parse(sa.laget) - 5 * 864e5).toISOString().slice(0, 10) : null;
  if (sisteDato && brukt && sisteDato > brukt && (!kjort || sisteDato >= kjort)) return { grunn: 'dato', aar, dato: sisteDato };
  return null;
}
