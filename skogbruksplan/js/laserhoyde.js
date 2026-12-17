// Trehøyde fra laser og flybilder (Kartverket, Nasjonal detaljert høydemodell, CC BY 4.0): overflatemodellen (DOM) minus
// terrengmodellen (DTM) gir høyden på skogen med 1 m oppløsning. Langt mer nøyaktig enn trehøydekartet fra Meta/WRI
// (trehoyde.js), og hvert prosjekt har kjent år. Derfor kan høyden brukes til å ajourføre planen.
//   * Overflatemodellen hentes per prosjekt fra hoydedata.no (bildetjenesten «DOM», ett prosjekt om gangen med
//     lockRaster), slik at året er kjent for hver piksel. Nyeste prosjekt brukes; laser foran bilde når året er likt.
//     Bildebaserte overflatemodeller (prosjekter som heter «Bilde …», TYPE 2) er nyere, men litt mindre presise enn laser.
//   * Terrengmodellen er den nasjonale høydemodellen (NHM_DTM_25833). Terrenget endres lite, så ett lag holder.
//   * Begge hentes i Web Mercator (EPSG:3857) i blokker på 512 × 512 piksler på zoom 16 (ca. 1,2 m i Sør-Norge), så de
//     passer rett i kartet. Nettleseren henter direkte fra Kartverket (tjenesten tillater det); Kartverket ser
//     kartutsnittet, ikke hvem som spør.
//   * Høyeste punkt i hver 10 × 10 m-rute (om lag 100 trær per hektar). Overhøyde ≈ snittet av den høyeste halvdelen av
//     rutene (de dominerende trærne, uten glenner). Middelhøyde ≈ overhøyde × MIDDEL_AV_OVERHOYDE (som relaskopet).
//   * Høyden skrives fram fra dataåret til i år med høydekurven for bonitet (samme kurve som bonitetFraHoyde).
//   * Forslag om ny høyde gis bare når dataene er minst like nye som grunnlaget for bestandet (SR16, takst).
// Ingen DOM – kan testes i Node. hentJson(url) → objekt, hentBin(url) → ArrayBuffer.
import { MIDDEL_AV_OVERHOYDE, planHoyde, bonitetFraHoyde } from './relaskop.js';
import { tilPiksel, SKALA } from './trehoyde.js';

export const KILDE = { navn: 'Kartverket: Nasjonal detaljert høydemodell (laser og flybilder)', url: 'https://hoydedata.no', lisens: 'CC BY 4.0' };
export const ATTRIBUSJON = 'Trehøyde fra laser/flybilder © Kartverket (CC BY 4.0)';
export const TJENESTE = 'https://hoydedata.no/arcgis/rest/services';
export const DOM = `${TJENESTE}/DOM/ImageServer`;
export const DTM = `${TJENESTE}/NHM_DTM_25833/ImageServer`;
export const ZOOM = 16;
export const BLOKK = 512;
export const FORSTE_AAR = 2010; // eldre laser (ofte under 1 punkt per m²) er for grov til trehøyde
export const MIN_KRONE = 2;
export const MAKS_HOYDE = 50; // høyere enn dette er bygg, master eller feil – ikke trær
export const RUTE_M = 10;
export const MIN_PIKSLER = 150;
export const AVVIK_M = 2;      // avvik som må til for å foreslå ny høyde …
export const AVVIK_ANDEL = 0.1; // … og som andel av planens høyde
export const MAKS_BLOKKER = 400;
export { SKALA };

const R = 6378137; const OMKRETS = 2 * Math.PI * R;
const r1 = (v) => Math.round(v * 10) / 10;
const komma = (v) => String(v).replace('.', ',');

// Globale piksler (zoom z) → Web Mercator-meter.
export const mercX = (px, z = ZOOM) => (px / (256 * 2 ** z)) * OMKRETS - OMKRETS / 2;
export const mercY = (py, z = ZOOM) => OMKRETS / 2 - (py / (256 * 2 ** z)) * OMKRETS;
export function blokkBbox(bx, by) { return [mercX(bx * BLOKK), mercY((by + 1) * BLOKK), mercX((bx + 1) * BLOKK), mercY(by * BLOKK)]; }
// Hjørnene som lengde/bredde (til bildelaget i kartet): [[sør, vest], [nord, øst]].
export function blokkGrenser(bx, by) {
  const lon = (px) => (px / (256 * 2 ** ZOOM)) * 360 - 180;
  const lat = (py) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * py) / (256 * 2 ** ZOOM)))) * 180) / Math.PI;
  return [[lat((by + 1) * BLOKK), lon(bx * BLOKK)], [lat(by * BLOKK), lon((bx + 1) * BLOKK)]];
}

// ---------- adresser ----------
export function prosjektUrl(bbox) {
  const g = JSON.stringify({ xmin: bbox[0], ymin: bbox[1], xmax: bbox[2], ymax: bbox[3], spatialReference: { wkid: 3857 } });
  const q = new URLSearchParams({ geometry: g, geometryType: 'esriGeometryEnvelope', inSR: '3857', spatialRel: 'esriSpatialRelIntersects', where: `CATEGORY=1 AND AARSTALL>=${FORSTE_AAR}`, outFields: 'OBJECTID,AARSTALL,LAS_PROJECT_NAME,PUNKTTETTHET,TYPE', returnGeometry: 'false', f: 'json' });
  return `${DOM}/query?${q}`;
}
export function eksportUrl(tjeneste, bbox, laas = null) {
  const q = new URLSearchParams({ bbox: bbox.join(','), bboxSR: '3857', imageSR: '3857', size: `${BLOKK},${BLOKK}`, format: 'tiff', pixelType: 'F32', noData: '-9999', interpolation: 'RSP_NearestNeighbor', f: 'image' });
  if (laas != null) q.set('mosaicRule', JSON.stringify({ mosaicMethod: 'esriMosaicLockRaster', lockRasterIds: [laas] }));
  return `${tjeneste}/exportImage?${q}`;
}

// Prosjektene i katalogen, nyeste først (laser foran bilde ved likt år, så tettest).
export function sorterProsjekter(features) {
  const sett = new Map();
  for (const f of features || []) {
    const a = f.attributes || f; if (!a.AARSTALL) continue;
    sett.set(a.OBJECTID, { id: a.OBJECTID, aar: a.AARSTALL, navn: a.LAS_PROJECT_NAME || '', tetthet: a.PUNKTTETTHET ?? null, type: String(a.TYPE) === '2' ? 'bilde' : 'laser' });
  }
  return [...sett.values()].sort((a, b) => b.aar - a.aar || (a.type === 'laser' ? 0 : 1) - (b.type === 'laser' ? 0 : 1) || (b.tetthet || 0) - (a.tetthet || 0));
}

// ---------- TIFF (ukomprimert, 32-bit flyttall, fliser eller striper) ----------
export function lesTiff(buf) {
  const dv = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const le = dv.getUint16(0) === 0x4949; if (!le && dv.getUint16(0) !== 0x4d4d) throw new Error('Ikke en TIFF-fil.');
  const u16 = (o) => dv.getUint16(o, le); const u32 = (o) => dv.getUint32(o, le);
  const ifd = u32(4); const n = u16(ifd); const tag = {};
  for (let i = 0; i < n; i++) {
    const o = ifd + 2 + i * 12; const t = u16(o); const type = u16(o + 2); const cnt = u32(o + 4);
    const size = type === 3 ? 2 : type === 4 ? 4 : 0; if (!size) continue;
    const start = cnt * size > 4 ? u32(o + 8) : o + 8;
    const v = []; for (let k = 0; k < cnt; k++) v.push(size === 2 ? u16(start + k * 2) : u32(start + k * 4));
    tag[t] = v;
  }
  const w = tag[256][0]; const h = tag[257][0];
  if ((tag[259]?.[0] ?? 1) !== 1) throw new Error('Komprimert TIFF støttes ikke.');
  if (tag[258][0] !== 32 || (tag[339]?.[0] ?? 3) !== 3) throw new Error('TIFF-fila er ikke 32-bit flyttall.');
  const data = new Float32Array(w * h).fill(NaN);
  const flytt = (off, x0, y0, bw, bh) => {
    for (let y = 0; y < bh; y++) {
      const yy = y0 + y; if (yy >= h) break;
      for (let x = 0; x < bw; x++) { const xx = x0 + x; if (xx >= w) continue; data[yy * w + xx] = dv.getFloat32(off + (y * bw + x) * 4, le); }
    }
  };
  if (tag[322]) {
    const tw = tag[322][0]; const th = tag[323][0]; const per = Math.ceil(w / tw);
    tag[324].forEach((off, i) => flytt(off, (i % per) * tw, Math.floor(i / per) * th, tw, th));
  } else {
    const rps = tag[278]?.[0] ?? h;
    tag[273].forEach((off, i) => flytt(off, 0, i * rps, w, rps));
  }
  return { w, h, data };
}

// ---------- én blokk ----------
// Gir { h: Float32Array (BLOKK²; NaN = mangler), kilde: Uint8Array (indeks + 1 i prosjekter), prosjekter } eller null.
export async function hentBlokk(bx, by, { hentJson, hentBin, maksProsjekter = 3 }) {
  const bbox = blokkBbox(bx, by);
  const pr = sorterProsjekter((await hentJson(prosjektUrl(bbox)))?.features).slice(0, maksProsjekter);
  if (!pr.length) return null;
  const dtm = lesTiff(await hentBin(eksportUrl(DTM, bbox))).data;
  const N = BLOKK * BLOKK; const h = new Float32Array(N).fill(NaN); const kilde = new Uint8Array(N);
  const brukt = [];
  for (let i = 0; i < pr.length; i++) {
    let dom; try { dom = lesTiff(await hentBin(eksportUrl(DOM, bbox, pr[i].id))).data; } catch { continue; }
    let fylt = 0;
    for (let k = 0; k < N; k++) {
      if (kilde[k]) continue;
      const a = dom[k]; const t = dtm[k];
      if (!(a > -1000) || !(t > -1000)) continue;
      const v = Math.max(0, a - t); if (v > MAKS_HOYDE) continue;
      h[k] = v; kilde[k] = brukt.length + 1; fylt++;
    }
    if (fylt) brukt.push(pr[i]);
    let tomme = 0; for (let k = 0; k < N; k++) if (!kilde[k] && dtm[k] > -1000) tomme++;
    if (tomme < N * 0.01) break;
  }
  if (!brukt.length) return null;
  return { h, kilde, prosjekter: brukt };
}

// ---------- statistikk per bestand ----------
function polygoner(g) { return g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []; }
function iRing(x, y, r) { let inne = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne; } return inne; }

// hentBlokk(bx, by) → blokk (se over) eller null. Gir { overhoyde, p95, snitt, dekning, n, mangler, aar, prosjekt, type, andel }.
export async function statistikk(geom, hentBlokk) {
  const polys = polygoner(geom).map((p) => p.map((r) => r.map((c) => tilPiksel(c, ZOOM))));
  if (!polys.length) return null;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const [bx0, by0, bx1, by1] = [Math.floor(x0 / BLOKK), Math.floor(y0 / BLOKK), Math.floor(x1 / BLOKK), Math.floor(y1 / BLOKK)];
  if ((bx1 - bx0 + 1) * (by1 - by0 + 1) > MAKS_BLOKKER) throw new Error('Flaten er for stor til å beregne trehøyde fra laser.');
  // Pikselstørrelsen på bakken og rutene på ca. 10 × 10 m.
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * ((y0 + y1) / 2)) / (256 * 2 ** ZOOM)))) * 180) / Math.PI;
  const gpx = (OMKRETS / (256 * 2 ** ZOOM)) * Math.cos((lat * Math.PI) / 180);
  const c = Math.max(1, Math.round(RUTE_M / gpx));
  const ruter = new Map(); const kroner = []; let n = 0; let mangler = 0; const perKilde = new Map();
  for (let by = by0; by <= by1; by++) {
    for (let bx = bx0; bx <= bx1; bx++) {
      const b = await hentBlokk(bx, by);
      for (let py = Math.max(0, Math.floor(y0) - by * BLOKK); py < Math.min(BLOKK, Math.ceil(y1) - by * BLOKK); py++) {
        const y = by * BLOKK + py + 0.5;
        for (let px = Math.max(0, Math.floor(x0) - bx * BLOKK); px < Math.min(BLOKK, Math.ceil(x1) - bx * BLOKK); px++) {
          const x = bx * BLOKK + px + 0.5;
          if (!polys.some((p) => iRing(x, y, p[0]) && !p.slice(1).some((r) => iRing(x, y, r)))) continue;
          const k = py * BLOKK + px; const v = b ? b.h[k] : NaN;
          if (!(v >= 0)) { mangler++; continue; }
          n++;
          const pr = b.prosjekter[b.kilde[k] - 1]; perKilde.set(pr, (perKilde.get(pr) || 0) + 1);
          if (v >= MIN_KRONE) kroner.push(v);
          const rk = `${Math.floor(x / c)},${Math.floor(y / c)}`; const ru = ruter.get(rk);
          if (ru) { ru.n++; if (v > ru.maks) ru.maks = v; } else ruter.set(rk, { n: 1, maks: v });
        }
      }
    }
  }
  if (!n) return { n: 0, mangler, overhoyde: null, p95: null, snitt: null, dekning: null, aar: null, prosjekt: null, type: null };
  kroner.sort((a, b) => a - b);
  const topper = [...ruter.values()].filter((r) => r.n >= c * c * 0.5 && r.maks >= MIN_KRONE).map((r) => r.maks);
  const topp = topper.sort((x, y) => y - x).slice(0, Math.max(1, Math.ceil(topper.length / 2)));
  const [pr, ant] = [...perKilde.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    n, mangler,
    dekning: Math.round((kroner.length / n) * 100) / 100,
    // Overhøyde: snittet av den høyeste halvdelen av rutemaksimaene (de dominerende trærne). Kalibrert mot laser
    // 2015 og SR16 på 187 bestand: middelhøyden i planen ≈ 0,87 × dette (MIDDEL_AV_OVERHOYDE), overhøyden ≈ 1,03 ×.
    overhoyde: topper.length ? r1(topp.reduce((s2, v) => s2 + v, 0) / topp.length) : null,
    p95: kroner.length ? r1(kroner[Math.floor(0.95 * (kroner.length - 1))]) : null,
    snitt: kroner.length ? r1(kroner.reduce((s, v) => s + v, 0) / kroner.length) : null,
    aar: pr.aar, prosjekt: pr.navn, type: pr.type, tetthet: pr.tetthet, andel: Math.round((ant / n) * 100) / 100,
  };
}

// Alle bestand med geometri. Blokkene hentes én gang og deles mellom bestandene.
export async function perBestand(bestand, { hentBlokk: hb, framdrift = () => {}, idag = new Date().toISOString().slice(0, 10) } = {}) {
  const blokker = new Map(); const ut = new Map(); const liste = bestand.filter((b) => b.geometri);
  const hent = (bx, by) => { const k = `${bx}/${by}`; if (!blokker.has(k)) blokker.set(k, hb(bx, by).catch(() => null)); return blokker.get(k); };
  let i = 0;
  for (const b of liste) {
    i++; if (i % 5 === 1) framdrift(`Henter trehøyde fra laser … ${i} av ${liste.length} bestand`);
    const st = await statistikk(b.geometri, hent).catch(() => null); if (!st || !st.n) continue;
    ut.set(b.id, { ...st, hentet: idag });
  }
  return { perBestand: ut, blokker };
}

// ---------- vurdering mot planen ----------
// Grunnlagsåret for bestandet (som i satellitt-avvik.js): året dataene ble målt. null = ukjent.
export function grunnlagAar(b, iAar = new Date().getFullYear()) {
  const d = Number(b?.ekstra?.DATAAAR); if (d) return d;
  const t = Number(b?.takstAar); return t && t < iAar ? t : null;
}
const tilBrh = (bo, ts) => Math.max(4, 14 - bo * 0.4) * (ts === 'L' ? 0.6 : 1);
// Alder i år (alderen i planen gjelder takståret).
export function alderNaa(b, iAar = new Date().getFullYear()) {
  if (!(b?.alder > 0)) return null; const t = Number(b.takstAar) || iAar; return b.alder + Math.max(0, iAar - t);
}
// Overhøyden skrevet fram fra dataåret til i år langs høydekurven (1,3 + bo · (bh/40)^0,75). Uten alder: som målt.
export function framskrivOverhoyde(h, b, dataAar, iAar = new Date().getFullYear()) {
  const aar = iAar - dataAar; const a = alderNaa(b, iAar);
  if (!(h > 1.3) || aar <= 0 || !a) return h;
  const bo = b.bonitet || 14; const ts = b.treslag || 'G';
  const bhNaa = a - tilBrh(bo, ts); const bhDa = bhNaa - aar; if (bhDa < 3) return h;
  return r1(1.3 + (h - 1.3) * (bhNaa / bhDa) ** 0.75);
}

// niva: ok | avvik | hogd | eldre | usikker. forslag: { hoyde, bonitet } når planen bør ajourføres, ellers null.
export function vurdering(b, l = b?.laserhoyde, { iAar = new Date().getFullYear() } = {}) {
  if (!l || !l.n) return null;
  const ts = b.treslag || 'G'; const faktor = MIDDEL_AV_OVERHOYDE[ts] || 0.88;
  const kildeTekst = `${l.type === 'bilde' ? 'flybilder' : 'laser'} ${l.aar}`;
  const overNaa = l.overhoyde != null ? framskrivOverhoyde(l.overhoyde, b, l.aar, iAar) : null;
  const middelNaa = overNaa != null ? r1(overNaa * faktor) : null;
  const plan = planHoyde(b); const G = grunnlagAar(b, iAar);
  const aDa = alderNaa(b, iAar) != null ? alderNaa(b, iAar) - (iAar - l.aar) : null;
  const bo = l.overhoyde != null && aDa > 0 ? bonitetFraHoyde(l.overhoyde, aDa, ts) : null;
  const base = { overNaa, middelNaa, plan, aar: l.aar, kilde: kildeTekst, grunnlag: G, bonitet: bo && bo !== b.bonitet ? bo : null };
  const fram = overNaa != null && l.overhoyde != null && overNaa !== l.overhoyde ? ` (overhøyde ${komma(l.overhoyde)} m i ${l.aar}, skrevet fram til ${iAar})` : '';
  if (l.n < MIN_PIKSLER) return { ...base, niva: 'usikker', tekst: 'For lite areal til å vurdere trehøyden fra laser.', forslag: null };
  if ((l.dekning ?? 0) < 0.15 && (plan ?? 0) >= 8) return { ...base, niva: 'hogd', tekst: `Ser hogd eller svært glissen ut i ${kildeTekst}: bare ${Math.round((l.dekning || 0) * 100)} % av flaten har trær over 2 m. Planen har ${komma(plan)} m. Sjekk «🛰 Avvik fra satellitt» eller i felt.`, forslag: null };
  if (middelNaa == null) return { ...base, niva: 'ok', tekst: `For få trær over 2 m til å beregne overhøyden fra ${kildeTekst}.`, forslag: null };
  if (G && l.aar < G) return { ...base, niva: 'eldre', tekst: `Middelhøyde etter ${kildeTekst} er omtrent ${komma(middelNaa)} m${fram}. Dataene i planen (${G}) er nyere, så høyden endres ikke.`, forslag: null };
  if (plan == null) return { ...base, niva: 'avvik', tekst: `Middelhøyde etter ${kildeTekst} er omtrent ${komma(middelNaa)} m${fram}. Planen har ingen høyde.`, forslag: { hoyde: middelNaa, bonitet: base.bonitet } };
  const diff = r1(middelNaa - plan);
  if (Math.abs(diff) >= AVVIK_M && Math.abs(diff) >= AVVIK_ANDEL * plan) {
    return { ...base, niva: 'avvik', diff, tekst: `${l.type === 'bilde' ? 'Flybildene' : 'Laseren'} (${l.aar}) gir omtrent ${komma(middelNaa)} m middelhøyde${fram}, ${komma(Math.abs(diff))} m ${diff > 0 ? 'høyere' : 'lavere'} enn planen (${komma(plan)} m).`, forslag: { hoyde: middelNaa, bonitet: base.bonitet } };
  }
  return { ...base, niva: 'ok', diff, tekst: `${l.type === 'bilde' ? 'Flybildene' : 'Laseren'} (${l.aar}) gir omtrent ${komma(middelNaa)} m middelhøyde${fram}. Det stemmer med planen (${komma(plan)} m).`, forslag: null };
}

// Bestandene der laserhøyden bør ajourføre planen.
export function forslagListe(S, { iAar = new Date().getFullYear() } = {}) {
  return (S.bestand || []).map((b) => ({ b, v: vurdering(b, b.laserhoyde, { iAar }) })).filter((x) => x.v?.forslag);
}

// Ajourfører høyden (og eventuelt boniteten) i de valgte bestandene. Lagres som én ajourføring som kan angres
// (ajourforing.js angre). Gir posten eller null.
export function anvend(S, ider, { bonitet = false, iAar = new Date().getFullYear(), idag = new Date().toISOString().slice(0, 10) } = {}) {
  const for_ = []; const logg = [];
  for (const id of ider) {
    const b = S.bestand.find((x) => x.id === id); if (!b) continue;
    const v = vurdering(b, b.laserhoyde, { iAar }); if (!v?.forslag) continue;
    for_.push(JSON.parse(JSON.stringify(b)));
    const fra = b.hoyde ?? null; b.hoyde = v.forslag.hoyde;
    const deler = [`høyde ${fra != null ? `${komma(fra)} → ` : ''}${komma(v.forslag.hoyde)} m`];
    if (bonitet && v.forslag.bonitet) { deler.push(`bonitet ${b.bonitet ?? '–'} → ${v.forslag.bonitet}`); b.bonitet = v.forslag.bonitet; }
    b.merknad = [b.merknad, `Ajourført fra ${v.kilde} (Kartverket) ${idag}: ${deler.join(', ')}`].filter(Boolean).join('; ');
    b.endret = new Date().toISOString();
    logg.push(`Bestand ${b.nr}: ${deler.join(', ')}.`);
  }
  if (!for_.length) return null;
  const post = { id: `aj${Date.now().toString(36)}`, dato: idag, kilde: 'Laser og flybilder (Kartverket)', logg, for: for_, nye: [] };
  S.ajourforinger = [...(S.ajourforinger || []), post].slice(-10);
  return post;
}

// ---------- kartlag ----------
// Farge for høyden (som trehøydekartet). null under 2 m.
export function fargeFor(v) {
  if (!(v >= MIN_KRONE)) return null;
  let k = SKALA[0]; for (const s of SKALA) if (v >= s.h) k = s; return k.farge;
}
// RGBA-piksler for en blokk (til et lerret i kartet).
export function rgba(blokk) {
  const ut = new Uint8ClampedArray(BLOKK * BLOKK * 4); const cache = new Map();
  for (let k = 0; k < BLOKK * BLOKK; k++) {
    const f = fargeFor(blokk.h[k]); if (!f) continue;
    let c = cache.get(f); if (!c) { c = [parseInt(f.slice(1, 3), 16), parseInt(f.slice(3, 5), 16), parseInt(f.slice(5, 7), 16)]; cache.set(f, c); }
    ut[k * 4] = c[0]; ut[k * 4 + 1] = c[1]; ut[k * 4 + 2] = c[2]; ut[k * 4 + 3] = 210;
  }
  return ut;
}
