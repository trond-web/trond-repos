// Kommune › 🛰 Nye hogstflater: finner flater i hele kommunen som er hogd i løpet av den valgte perioden, fra
// satellittdata (Sentinel-2, sentinel2.js på serveren).
//   * Hogstindeksen NBR = (NIR − SWIR2) / (NIR + SWIR2) for sommeren (skyfri median juni–august) sammenlignes med
//     sommeren 1–3 år før. Skog ligger vanligvis på 0,6–0,8, en fersk hogstflate under 0,4.
//   * En piksel (ca. 20 m, zoom 12) regnes som ny hogst når det sto skog før (NBR minst forNbr), flaten er åpen nå
//     (under naaNbr), og fallet er minst fall. Bare arealer som er skog i AR5 (NIBIO) tas med, så åker og eng som er
//     pløyd eller slått, ikke kommer med.
//   * Sammenhengende piksler (4-naboer, også over flisgrensene) blir én flate. Flater under minDaa tas ikke med.
//   * Er perioden lengre enn ett år, anslås hogståret fra somrene imellom (første sommer flaten er åpen).
// Ingen DOM – kan testes i Node.
import { klassifiserRgb, AR5_WMS } from './kommunesim.js';

export const ZOOM = 12; // ca. 20 m piksler i Sør-Norge – samme oppløsning som SWIR2-båndet
export const FLIS = 256;
export const INGEN = 255;
export const FORSTE_AAR = 2017;
export const STANDARD = { forNbr: 0.55, naaNbr: 0.4, fall: 0.25, minDaa: 3, bareSkog: true };
export const PERIODER = [1, 2, 3];
export const MAKS_FLISER = 600; // større kommuner (Finnmark) går over på zoom 11
export const nbrFra = (v) => (v === INGEN || v == null ? null : v / 100 - 1);
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

// Siste sommer med bilder: i år fra juli, ellers i fjor.
export function sisteSommer(naa = new Date()) { return naa.getMonth() >= 6 ? naa.getFullYear() : naa.getFullYear() - 1; }

// ---------- Web Mercator-piksler
export const pikselX = (lon, N) => ((lon + 180) / 360) * N;
export const pikselY = (lat, N) => { const s = Math.sin((lat * Math.PI) / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N; };
export const lonFra = (x, N) => (x / N) * 360 - 180;
export const latFra = (y, N) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI;
// Pikselstørrelse på bakken (m) ved breddegraden.
export const pikselM = (lat, z) => (40075016.686 / (FLIS * 2 ** z)) * Math.cos((lat * Math.PI) / 180);

const polygoner = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);

// Kommunegrensen som ringer i pikselkoordinater på zoom z.
export function ringerFor(geometri, z) {
  const N = FLIS * 2 ** z;
  return polygoner(geometri).flatMap((p) => p.map((r) => r.map(([lon, lat]) => [pikselX(lon, N), pikselY(lat, N)])));
}

// Kartflisene (zoom z) som kommunen dekker. Gir [[x, y], …] sortert rad for rad.
export function fliserFor(geometri, z = ZOOM) {
  const ringer = ringerFor(geometri, z); const sett = new Set(); const leggTil = (x, y) => sett.add(`${Math.floor(x / FLIS)}/${Math.floor(y / FLIS)}`);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of ringer) for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i]; x0 = Math.min(x0, ax); y0 = Math.min(y0, ay); x1 = Math.max(x1, ax); y1 = Math.max(y1, ay);
    const [bx, by] = r[(i + 1) % r.length]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (FLIS / 4)));
    for (let k = 0; k <= n; k++) leggTil(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n); // fliser grensen går gjennom
  }
  if (!ringer.length) return [];
  for (let ty = Math.floor(y0 / FLIS); ty <= Math.floor(y1 / FLIS); ty++) for (let tx = Math.floor(x0 / FLIS); tx <= Math.floor(x1 / FLIS); tx++) {
    if (iRinger((tx + 0.5) * FLIS, (ty + 0.5) * FLIS, ringer)) sett.add(`${tx}/${ty}`);
  }
  return [...sett].map((k) => k.split('/').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
// Zoomnivået for kommunen: 12, eller 11 når kommunen er så stor at det blir for mange fliser.
export function velgZoom(geometri) { return fliserFor(geometri, ZOOM).length > MAKS_FLISER ? ZOOM - 1 : ZOOM; }

// Partall/oddetall-regelen over alle ringene (hull og flere deler gir riktig svar).
export function iRinger(x, y, ringer) {
  let inne = false;
  for (const r of ringer) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]; const [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
}

// Hvilke piksler i flisen ligger i kommunen? Uint8Array 256 × 256 (1 = inne). Skannlinje per rad.
export function kommuneMaske(ringer, tx, ty) {
  const ut = new Uint8Array(FLIS * FLIS); const ya = ty * FLIS; const yb = ya + FLIS;
  const kanter = [];
  for (const r of ringer) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[j]; const b = r[i]; if (Math.max(a[1], b[1]) < ya || Math.min(a[1], b[1]) > yb || a[1] === b[1]) continue; kanter.push([a, b]);
  }
  for (let py = 0; py < FLIS; py++) {
    const y = ya + py + 0.5; const kryss = [];
    for (const [[xa, yA], [xb, yB]] of kanter) if (yA > y !== yB > y) kryss.push(xa + ((xb - xa) * (y - yA)) / (yB - yA) - tx * FLIS);
    kryss.sort((a, b) => a - b);
    for (let k = 0; k + 1 < kryss.length; k += 2) {
      const fra = Math.max(0, Math.ceil(kryss[k] - 0.5)); const til = Math.min(FLIS - 1, Math.floor(kryss[k + 1] - 0.5));
      for (let px = fra; px <= til; px++) ut[py * FLIS + px] = 1;
    }
  }
  return ut;
}

// Pikslene som ser nyhogd ut: skog før, åpen nå. naa og foer: Uint8Array med (NBR + 1) × 100, INGEN = mangler.
// inne (valgfri): kommunemasken. Gir Uint8Array (1 = kandidat) og antallet.
export function kandidater(naa, foer, inne = null, o = STANDARD) {
  const ut = new Uint8Array(FLIS * FLIS); let n = 0;
  const forMin = Math.round((o.forNbr + 1) * 100); const naaMaks = Math.round((o.naaNbr + 1) * 100); const fall = Math.round(o.fall * 100);
  for (let i = 0; i < ut.length; i++) {
    if (inne && !inne[i]) continue; const a = naa[i]; const b = foer[i];
    if (a === INGEN || b === INGEN) continue;
    if (b >= forMin && a < naaMaks && b - a >= fall) { ut[i] = 1; n++; }
  }
  return { flagg: ut, antall: n };
}

// AR5 (NIBIO) for kartflisen: bildet hentes i EPSG:3857 med 4 × 4 bildepunkter per piksel (ca. 10 m – NIBIO tegner
// ikke laget grovere enn ca. 12 m per bildepunkt).
export function ar5Url(z, tx, ty, px = FLIS * 4) {
  const M = 20037508.342789244; const s = (2 * M) / 2 ** z;
  const bb = [-M + tx * s, M - (ty + 1) * s, -M + (tx + 1) * s, M - ty * s];
  return `${AR5_WMS}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Arealtype&STYLES=&SRS=EPSG:3857&BBOX=${bb.map((v) => v.toFixed(2)).join(',')}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/png`;
}
// Skogmaske fra AR5-bildet: en piksel er skog når minst halvparten av bildepunktene i den er skog (klasse 1).
// Gir Uint8Array 256 × 256: 1 = skog, 0 = annet, 2 = ikke kartlagt (hvitt/tomt – tas med, så hull i AR5 ikke skjuler hogst).
export function ar5Skog(rgba, W, H = W) {
  const ut = new Uint8Array(FLIS * FLIS); const sx = W / FLIS; const sy = H / FLIS;
  for (let py = 0; py < FLIS; py++) for (let px = 0; px < FLIS; px++) {
    let skog = 0; let ukjent = 0; let n = 0;
    for (let b = 0; b < sy; b++) for (let a = 0; a < sx; a++) {
      const o = (Math.floor(py * sy + b) * W + Math.floor(px * sx + a)) * 4; n++;
      if (rgba[o + 3] === 0) { ukjent++; continue; }
      const k = klassifiserRgb(rgba[o], rgba[o + 1], rgba[o + 2]); if (k === 1) skog++; else if (k === 0) ukjent++;
    }
    ut[py * FLIS + px] = ukjent === n ? 2 : skog > 0 && skog * 2 >= n - ukjent ? 1 : 0; // flertallet av det som er kartlagt
  }
  return ut;
}

// Sammenhengende områder (4-naboer) over alle flisene. flagg: Map 'x/y' → Uint8Array (1 = kandidat).
// Gir [{ piksler: [[gx, gy], …] }] i globale pikselkoordinater, største først.
export function grupper(flagg) {
  const pk = (gx, gy) => gy * 4294967296 + gx; // nøkkel (inntil zoom 14 er gx under 2^22)
  const alle = new Set();
  for (const [k, f] of flagg) {
    const [tx, ty] = k.split('/').map(Number);
    for (let i = 0; i < f.length; i++) if (f[i] === 1) alle.add(pk(tx * FLIS + (i % FLIS), ty * FLIS + Math.floor(i / FLIS)));
  }
  const ut = [];
  for (const s of alle) {
    if (!alle.has(s)) continue; alle.delete(s);
    const ko = [s]; const p = [];
    while (ko.length) {
      const v = ko.pop(); const gx = v % 4294967296; const gy = (v - gx) / 4294967296; p.push([gx, gy]);
      for (const w of [pk(gx + 1, gy), pk(gx - 1, gy), pk(gx, gy + 1), pk(gx, gy - 1)]) if (alle.has(w)) { alle.delete(w); ko.push(w); }
    }
    ut.push({ piksler: p });
  }
  return ut.sort((a, b) => b.piksler.length - a.piksler.length);
}

// Omrisset av en pikselgruppe: ringer i pikselkoordinater (hjørnene), ytre ringer og hull, uten punkter på rette linjer.
// Gir polygoner [[ytre, hull …], …] (ringene lukket).
export function omriss(piksler) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of piksler) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const nx = x1 - x0 + 3; const ny = y1 - y0 + 3; const g = new Uint8Array(nx * ny);
  for (const [x, y] of piksler) g[(y - y0 + 1) * nx + (x - x0 + 1)] = 1;
  const inn = (i, j) => g[j * nx + i] === 1;
  // Kanter med flaten på høyre side (y nedover): topp →, høyre ↓, bunn ←, venstre ↑. Hjørne (i, j) → nøkkel.
  const V = nx + 1; const ut = new Map(); const leggTil = (a, b) => { if (!ut.has(a)) ut.set(a, []); ut.get(a).push(b); };
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (!inn(i, j)) continue;
    if (!inn(i, j - 1)) leggTil(j * V + i, j * V + i + 1);
    if (!inn(i + 1, j)) leggTil(j * V + i + 1, (j + 1) * V + i + 1);
    if (!inn(i, j + 1)) leggTil((j + 1) * V + i + 1, (j + 1) * V + i);
    if (!inn(i - 1, j)) leggTil((j + 1) * V + i, j * V + i);
  }
  const xy = (k) => [k % V, Math.floor(k / V)];
  const ringer = [];
  for (const [start, liste] of ut) {
    while (liste.length) {
      const ring = [start]; let fra = start; let til = liste.pop(); let vakt = 0;
      while (til !== start && vakt++ < 1e6) {
        ring.push(til); const neste = ut.get(til); if (!neste?.length) break;
        let valgt = 0;
        if (neste.length > 1) { // sadelpunkt: sving til høyre (holder diagonale naboer utenfor)
          const [ax, ay] = xy(fra); const [bx, by] = xy(til); const d = [bx - ax, by - ay];
          valgt = neste.findIndex((n) => { const [cx, cy] = xy(n); return d[0] * (cy - by) - d[1] * (cx - bx) > 0; });
          if (valgt < 0) valgt = 0;
        }
        fra = til; til = neste.splice(valgt, 1)[0];
      }
      const pts = ring.map((k) => { const [i, j] = xy(k); return [i - 1 + x0, j - 1 + y0]; });
      // Fjern punkter på rette linjer.
      const f = pts.filter((p, k) => { const a = pts[(k - 1 + pts.length) % pts.length]; const b = pts[(k + 1) % pts.length]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0; });
      if (f.length >= 3) ringer.push(f);
    }
  }
  // Ytre ringer går med klokka i bildet (y nedover) og har positivt areal; hull har negativt.
  const areal = (r) => { let s = 0; for (let k = 0; k < r.length; k++) { const [a, b] = r[k]; const [c, d] = r[(k + 1) % r.length]; s += a * d - c * b; } return s / 2; };
  const ytre = ringer.filter((r) => areal(r) > 0).map((r) => [r]); const hull = ringer.filter((r) => areal(r) < 0);
  for (const h of hull) {
    const [hx, hy] = h[0]; const eier = ytre.find((p) => iRinger(hx + 0.01, hy + 0.01, [p[0]]) || iRinger(hx - 0.01, hy - 0.01, [p[0]])) || ytre[0];
    eier?.push(h);
  }
  return ytre.map((p) => p.map((r) => [...r, r[0]]));
}

// Mykere kanter (Chaikin, én runde) så trappetrinnene fra pikslene ikke syns så godt.
export function myk(ring) {
  const r = ring.slice(0, -1); if (r.length < 4) return ring;
  const ut = [];
  for (let k = 0; k < r.length; k++) { const [ax, ay] = r[k]; const [bx, by] = r[(k + 1) % r.length]; ut.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); }
  return [...ut, ut[0]];
}

const median = (l) => { if (!l.length) return null; const s = l.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Flatene: grupper av kandidatpiksler → GeoJSON med areal, senter og NBR før og nå.
// verdi(aar, gx, gy) → rå NBR-verdi (0–200) eller INGEN, for årene som er hentet.
export function lagFlater(grp, z, { naaAar, forAar, verdi, o = STANDARD, nr = '' }) {
  const N = FLIS * 2 ** z; const ut = [];
  for (const g of grp) {
    let sx = 0; let sy = 0; for (const [x, y] of g.piksler) { sx += x + 0.5; sy += y + 0.5; }
    const senter = [lonFra(sx / g.piksler.length, N), latFra(sy / g.piksler.length, N)];
    const m = pikselM(senter[1], z); const areal = (g.piksler.length * m * m) / 1000;
    if (areal < o.minDaa) continue;
    const poly = omriss(g.piksler).map((p) => p.map((r) => myk(r).map(([x, y]) => [Math.round(lonFra(x, N) * 1e6) / 1e6, Math.round(latFra(y, N) * 1e6) / 1e6])));
    if (!poly.length) continue;
    const geometri = poly.length === 1 ? { type: 'Polygon', coordinates: poly[0] } : { type: 'MultiPolygon', coordinates: poly };
    const nbr = (aar) => { const v = g.piksler.map(([x, y]) => verdi(aar, x, y)).filter((v) => v != null && v !== INGEN); return v.length ? r2(nbrFra(median(v))) : null; };
    ut.push({ id: `nh-${nr}-${Math.round(senter[0] * 1e5)}-${Math.round(senter[1] * 1e5)}`, geometri, senter: senter.map((v) => Math.round(v * 1e6) / 1e6), areal: r1(areal), piksler: g.piksler.length, nbrFor: nbr(forAar), nbrNaa: nbr(naaAar), forAar, naaAar, hogstAar: forAar + 1 === naaAar ? naaAar : null });
  }
  return ut.sort((a, b) => b.areal - a.areal);
}

// Hogståret for en flate når perioden er lengre enn ett år: første sommer etter forAar der flaten er åpen.
// nbrPerAar: { aar: median NBR i flaten } for somrene imellom. «Hogst år X» betyr hogd mellom sommeren X − 1 og X.
export function hogstAar(f, nbrPerAar, o = STANDARD) {
  for (let a = f.forAar + 1; a < f.naaAar; a++) { const v = nbrPerAar[a]; if (v != null && v < o.naaNbr + 0.05) return a; }
  return f.naaAar;
}

// Oppsummering: antall, areal og fordeling per hogstår.
export function oppsummer(flater) {
  const perAar = {};
  for (const f of flater) { const a = f.hogstAar ?? f.naaAar; perAar[a] = perAar[a] || { antall: 0, areal: 0 }; perAar[a].antall++; perAar[a].areal += f.areal; }
  for (const v of Object.values(perAar)) v.areal = r1(v.areal);
  return { antall: flater.length, areal: r1(flater.reduce((s, f) => s + f.areal, 0)), storste: flater[0]?.areal || 0, perAar };
}

// Hele analysen. hentRa(aar, z, x, y) → Promise<Uint8Array | null>; hentAr5(z, x, y) → Promise<Uint8Array | null>
// (skogmaske fra ar5Skog). Gir { flater, oppsummering, … }. avbryt() → true stopper underveis.
export async function finnNyeHogstflater(geometri, { naaAar, periode = 1, hentRa, hentAr5 = null, o = STANDARD, framdrift = () => {}, parallelle = 4, avbryt = () => false, nr = '', z = null } = {}) {
  const forAar = naaAar - periode; if (forAar < FORSTE_AAR) throw new Error(`Satellittbildene starter sommeren ${FORSTE_AAR}.`);
  z = z ?? velgZoom(geometri); const fliser = fliserFor(geometri, z); const ringer = ringerFor(geometri, z);
  const data = new Map(); // 'x/y' → { [aar]: Uint8Array }
  const flagg = new Map(); let ferdig = 0; let mangler = 0; let kandidatPiksler = 0;
  const kjor = async (liste, f) => { let i = 0; await Promise.all(Array.from({ length: Math.min(parallelle, liste.length) }, async () => { while (i < liste.length && !avbryt()) await f(liste[i++]); })); };
  framdrift({ steg: 'bilder', andel: 0, tekst: `Henter satellittdata for ${fliser.length} ruter (sommeren ${forAar} og ${naaAar}) …` });
  await kjor(fliser, async ([x, y]) => {
    const [naa, foer] = await Promise.all([hentRa(naaAar, z, x, y), hentRa(forAar, z, x, y)]);
    ferdig++;
    if (!naa || !foer) { mangler++; } else {
      const k = kandidater(naa, foer, kommuneMaske(ringer, x, y), o);
      if (k.antall) { flagg.set(`${x}/${y}`, k.flagg); data.set(`${x}/${y}`, { [naaAar]: naa, [forAar]: foer }); kandidatPiksler += k.antall; }
    }
    framdrift({ steg: 'bilder', andel: (ferdig / fliser.length) * (o.bareSkog && hentAr5 ? 0.8 : 0.95), tekst: `Satellittdata: ${ferdig} av ${fliser.length} ruter …` });
  });
  if (avbryt()) return null;
  // AR5: bare skog (og arealer som ikke er kartlagt) tas med.
  let ar5Feil = 0;
  if (o.bareSkog && hentAr5) {
    const med = [...flagg.keys()]; let n = 0;
    await kjor(med, async (k) => {
      const [x, y] = k.split('/').map(Number); let m = null;
      try { m = await hentAr5(z, x, y); } catch { m = null; }
      n++; framdrift({ steg: 'ar5', andel: 0.8 + (n / med.length) * 0.15, tekst: `Holder jordbruk og annen mark utenfor (AR5): ${n} av ${med.length} ruter …` });
      if (!m) { ar5Feil++; return; }
      const f = flagg.get(k); for (let i = 0; i < f.length; i++) if (f[i] && m[i] === 0) f[i] = 0;
    });
    if (avbryt()) return null;
  }
  const verdi = (aar, gx, gy) => { const d = data.get(`${Math.floor(gx / FLIS)}/${Math.floor(gy / FLIS)}`)?.[aar]; return d ? d[(gy % FLIS) * FLIS + (gx % FLIS)] : null; };
  const flater = lagFlater(grupper(flagg), z, { naaAar, forAar, verdi, o, nr });
  // Hogståret for lengre perioder: somrene imellom hentes bare for flisene med flater.
  if (periode > 1 && flater.length) {
    const trengs = new Set(); for (const f of flater) for (const [x, y] of fliserForFlate(f, z)) trengs.add(`${x}/${y}`);
    const liste = [...trengs]; let n = 0;
    await kjor(liste, async (k) => {
      const [x, y] = k.split('/').map(Number); const d = data.get(k) || {}; data.set(k, d);
      for (let a = forAar + 1; a < naaAar; a++) d[a] = await hentRa(a, z, x, y).catch(() => null);
      n++; framdrift({ steg: 'aar', andel: 0.95 + (n / liste.length) * 0.05, tekst: `Anslår hogståret: ${n} av ${liste.length} ruter …` });
    });
    if (avbryt()) return null;
    const N = FLIS * 2 ** z;
    for (const f of flater) {
      const piksler = pikslerI(f, N); const per = {};
      for (let a = forAar + 1; a < naaAar; a++) { const v = piksler.map(([x, y]) => verdi(a, x, y)).filter((v) => v != null && v !== INGEN); per[a] = v.length ? nbrFra(median(v)) : null; }
      f.hogstAar = hogstAar(f, per, o);
    }
  }
  for (const f of flater) delete f.piksler;
  framdrift({ steg: 'ferdig', andel: 1, tekst: '' });
  return { flater, oppsummering: oppsummer(flater), naaAar, forAar, periode, zoom: z, fliser: fliser.length, mangler, kandidatPiksler, ar5Feil, kriterier: { ...o }, hentet: new Date().toISOString() };
}
// Flisene en flate ligger i, og pikslene i den (fra omrisset – brukes bare for årene imellom).
function fliserForFlate(f, z) {
  const N = FLIS * 2 ** z; const sett = new Set();
  for (const p of polygoner(f.geometri)) for (const [lon, lat] of p[0]) sett.add(`${Math.floor(pikselX(lon, N) / FLIS)}/${Math.floor(pikselY(lat, N) / FLIS)}`);
  return [...sett].map((k) => k.split('/').map(Number));
}
function pikslerI(f, N) {
  const ringer = polygoner(f.geometri).flatMap((p) => p.map((r) => r.map(([lon, lat]) => [pikselX(lon, N), pikselY(lat, N)])));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of ringer) for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const ut = [];
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) if (iRinger(x + 0.5, y + 0.5, ringer)) ut.push([x, y]);
  return ut;
}

// Eksport: egenskaper per flate (GeoJSON og CSV).
export function egenskaper(f, kommune = {}) {
  return { HOGSTAAR: f.hogstAar ?? null, PERIODE: `${f.forAar}–${f.naaAar}`, AREAL_DAA: f.areal, NBR_FOR: f.nbrFor, NBR_NAA: f.nbrNaa, LON: f.senter[0], LAT: f.senter[1], GNR_BNR: f.eiendom?.map((e) => e.tekst).join(', ') || null, KOMMUNENR: kommune.nr || null, KOMMUNE: kommune.navn || null, KILDE: 'Sentinel-2 (Copernicus) og AR5 (NIBIO), SkogIQ.ai' };
}
