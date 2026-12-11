// Flater fra NIBIOs WMS uten KML. I desember 2026 fjernet NIBIO KML og KMZ fra kartserveren (wms.nibio.no), så
// GetMap med FORMAT=kml gir «Unsupported output format (kml)». Kartserveren kan fortsatt tegne kartet som SVG, der hver
// figur er én fylt sti (i piksler), og GetFeatureInfo med RADIUS=bbox gir alle figurene med egenskaper og nøyaktig
// avgrensningsboks. Stiene kobles til figurene via boksene, og resultatet bygges som det samme KML-svaret som før –
// <Placemark><name>lag.id</name><Polygon>…</Polygon></Placemark> i lon/lat – slik at alle KML-tolkerne virker uendret.
// Ingen DOM – kan testes i Node.
import { utmTilGeo, arealM2, punktIGeometri } from './proj.js';

// Feltene som ga id-en i KML-navnet (skogbruksplan: sl_sdeid, SR16 og de fleste andre: gid).
const ID_FELT = ['sl_sdeid', 'gid', 'figurid', 'figur_id', 'objid', 'ogc_fid', 'fid', 'id'];
const MARG_PX = 4; // MapServer tegner litt utenfor bildet før det klippes

export const erNibioKml = (url) => /\/\/wms\.nibio\.no\//i.test(String(url)) && /[?&]FORMAT=km[lz](?:&|$)/i.test(String(url));
const param = (url, navn) => { const m = String(url).match(new RegExp(`[?&]${navn}=([^&]*)`, 'i')); return m ? decodeURIComponent(m[1]) : null; };
const settParam = (url, navn, verdi) => (new RegExp(`[?&]${navn}=`, 'i').test(url) ? url.replace(new RegExp(`([?&]${navn}=)[^&]*`, 'i'), `$1${verdi}`) : `${url}&${navn}=${verdi}`);

export const svgUrl = (url) => settParam(url, 'FORMAT', 'image%2Fsvg%2Bxml');
export function gfiUrl(url) {
  const lag = param(url, 'LAYERS'); const w = Number(param(url, 'WIDTH')) || 2000; const h = Number(param(url, 'HEIGHT')) || 2000;
  return `${String(url).split('?')[0]}?SERVICE=WMS&VERSION=1.1.1&SRS=${encodeURIComponent(param(url, 'SRS') || 'EPSG:25833')}&BBOX=${param(url, 'BBOX')}&STYLES=&REQUEST=GetFeatureInfo&LAYERS=${lag}&QUERY_LAYERS=${lag}&WIDTH=${w}&HEIGHT=${h}&X=${Math.round(w / 2)}&Y=${Math.round(h / 2)}&RADIUS=bbox&FEATURE_COUNT=100000&INFO_FORMAT=application/vnd.ogc.gml`;
}

// Kartkoordinater i SRS → [lon, lat].
function tilGeo(srs) {
  const s = String(srs || '').toUpperCase();
  const utm = s.match(/^EPSG:258(3[1-6])$/); if (utm) { const z = Number(utm[1]); return (x, y) => utmTilGeo(x, y, z); }
  if (s === 'EPSG:3857' || s === 'EPSG:900913') return (x, y) => [(x / 6378137) * (180 / Math.PI), (Math.atan(Math.exp(y / 6378137)) * 2 - Math.PI / 2) * (180 / Math.PI)];
  return (x, y) => [x, y]; // EPSG:4326 / CRS:84 i WMS 1.1.1: x = lon
}

// Stiene for figurene i SVG-en: [{ ringer: [[[px, py], …], …], bb: [x0, y0, x1, y1] }] i piksler. Klippestier hoppes over.
export function svgStier(svg) {
  const tagger = [...String(svg).matchAll(/<path\b[^>]*>/g)].map(([tag]) => ({ fill: (tag.match(/\sfill="([^"]*)"/) || [])[1], stroke: (tag.match(/\sstroke="([^"]*)"/) || [])[1], d: (tag.match(/\sd="([^"]+)"/) || [])[1] })).filter((t) => t.d);
  // Lag som bare tegnes med omriss (f.eks. MiS), brukes omrisset; ellers bare de fylte stiene.
  const fylte = tagger.filter((t) => t.fill && t.fill !== 'none');
  const valgte = fylte.length ? fylte : tagger.filter((t) => t.stroke && t.stroke !== 'none');
  const ut = [];
  for (const { d } of valgte) {
    const ringer = []; let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const del of d.split(/(?=M)/)) {
      const tall = (del.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi) || []).map(Number); const r = [];
      for (let i = 0; i + 1 < tall.length; i += 2) {
        const p = [tall[i], tall[i + 1]]; if (r.length && p[0] === r.at(-1)[0] && p[1] === r.at(-1)[1]) continue; r.push(p);
        if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
      }
      if (r.length >= 3) ringer.push(r);
    }
    if (ringer.length) ut.push({ ringer, bb: [x0, y0, x1, y1] });
  }
  return ut;
}

// Figurene i GetFeatureInfo-svaret (GML): [{ attr, boks: [x0, y0, x1, y1] }] i kartkoordinater.
export function gmlObjekter(gml, lag) {
  const ut = [];
  for (const [, f] of String(gml).matchAll(new RegExp(`<${lag}_feature>([\\s\\S]*?)</${lag}_feature>`, 'g'))) {
    const attr = {}; for (const [, k, v] of f.matchAll(/<(\w+)>([^<]*)<\/\1>/g)) attr[k] = v;
    const k = (f.match(/<gml:coordinates>([^<]+)<\/gml:coordinates>/) || [])[1];
    const tall = k ? k.trim().split(/[\s,]+/).map(Number) : [];
    ut.push({ attr, boks: tall.length === 4 && tall.every(Number.isFinite) ? [Math.min(tall[0], tall[2]), Math.min(tall[1], tall[3]), Math.max(tall[0], tall[2]), Math.max(tall[1], tall[3])] : null });
  }
  return ut;
}

// Ringer (lon/lat, lukket) → Polygon/MultiPolygon: den største ringen er ytre, ringer inne i en annen blir hull.
function ringerTilGeometri(ringer) {
  if (!ringer.length) return null;
  const areal = (r) => Math.abs(arealM2({ type: 'Polygon', coordinates: [r] }));
  ringer.sort((x, y) => areal(y) - areal(x));
  const poly = [];
  for (const r of ringer) {
    const ytre = poly.find((p) => punktIGeometri(r[0], { type: 'Polygon', coordinates: [p[0]] }));
    if (ytre) ytre.push(r); else poly.push([r]);
  }
  return poly.length === 1 ? { type: 'Polygon', coordinates: poly[0] } : { type: 'MultiPolygon', coordinates: poly };
}
const kmlRing = (r) => `<LinearRing><coordinates>${r.map((p) => `${p[0]},${p[1]}`).join(' ')}</coordinates></LinearRing>`;
const kmlPolygon = (p) => `<Polygon><outerBoundaryIs>${kmlRing(p[0])}</outerBoundaryIs>${p.slice(1).map((r) => `<innerBoundaryIs>${kmlRing(r)}</innerBoundaryIs>`).join('')}</Polygon>`;
const kmlGeometri = (g) => (g.type === 'Polygon' ? kmlPolygon(g.coordinates) : `<MultiGeometry>${g.coordinates.map(kmlPolygon).join('')}</MultiGeometry>`);

// Bygger KML (som NIBIOs gamle svar) fra SVG-kartet og GetFeatureInfo-svaret for samme utsnitt.
// opt: { lag, bbox: [x0, y0, x1, y1] i srs, w, h, srs, behold(attr) }. kmlFraSvgOgGml.sist viser tallene fra siste kall.
export function kmlFraSvgOgGml(svg, gml, { lag, bbox, w, h, srs = 'EPSG:25833', behold = null }) {
  const [b0, b1, b2, b3] = bbox; const sx = (b2 - b0) / w; const sy = (b3 - b1) / h; const geo = tilGeo(srs);
  const kart = ([px, py]) => [b0 + px * sx, b3 - py * sy];
  const stier = svgStier(svg); const objekter = gmlObjekter(gml, lag);
  // Figurens boks slik den ser ut i bildet (klippet ved bildekanten + margen), i piksler.
  const synlig = (bk) => [Math.max((bk[0] - b0) / sx, -MARG_PX), Math.max((b3 - bk[3]) / sy, -MARG_PX), Math.min((bk[2] - b0) / sx, w + MARG_PX), Math.min((b3 - bk[1]) / sy, h + MARG_PX)];
  const bokser = objekter.map((o) => (o.boks ? synlig(o.boks) : null));
  // Kartserveren tegner figurene i samme rekkefølge som GetFeatureInfo lister dem. Stiene kobles derfor i rekkefølge,
  // med et lite vindu for figurer som ikke tegnes (under en piksel) og figurer i flere deler. Stien må ligge innenfor
  // figurens boks; best treff på sidene som ikke er klippet i bildekanten vinner.
  // Kommer rekkefølgen ut av takt (kartserveren tegner ikke alltid i samme rekkefølge som den lister), eller passer
  // ingen figur i vinduet godt, søkes det blant alle figurene (via et rutenett av boksene), og rekken tas opp igjen der.
  const grupper = new Map(); let ukoblet = 0; let j = 0; const TOL = 1.5; const VINDU = 8; const GOD = 3;
  const iKant = (v, kant) => Math.abs(v - kant) < 0.6;
  const CELLE = 64; const nett = new Map();
  bokser.forEach((bk, k) => {
    if (!bk) return;
    for (let cx = Math.floor(bk[0] / CELLE); cx <= Math.floor(bk[2] / CELLE); cx++) for (let cy = Math.floor(bk[1] / CELLE); cy <= Math.floor(bk[3] / CELLE); cy++) {
      const n = `${cx},${cy}`; if (!nett.has(n)) nett.set(n, []); nett.get(n).push(k);
    }
  });
  stier.forEach((st, i) => {
    if (!objekter.length) { grupper.set(`s${i}`, [...st.ringer]); return; }
    const [p0, p1, p2, p3] = st.bb; const kant = [iKant(p0, -MARG_PX), iKant(p1, -MARG_PX), iKant(p2, w + MARG_PX), iKant(p3, h + MARG_PX)];
    const passer = (k) => {
      const bk = bokser[k]; if (!bk) return Infinity;
      if (p0 < bk[0] - TOL || p1 < bk[1] - TOL || p2 > bk[2] + TOL || p3 > bk[3] + TOL) return Infinity; // ikke innenfor figurens boks
      let score = 0; [p0, p1, p2, p3].forEach((v, n) => { if (!kant[n]) score += Math.abs(v - bk[n]); });
      return score;
    };
    let best = -1; let bestScore = Infinity; let bestPass = Infinity;
    for (let k = Math.max(0, j - 1); k < Math.min(objekter.length, j + VINDU); k++) {
      const pass = passer(k); if (pass === Infinity) continue;
      const score = pass + Math.abs(k - j) * 0.5 + (k < j ? 4 : 0); // foretrekk neste i rekken
      if (score < bestScore) { bestScore = score; best = k; bestPass = pass; }
    }
    if (best < 0 || bestPass > GOD) {
      const mx = Math.floor(((p0 + p2) / 2) / CELLE); const my = Math.floor(((p1 + p3) / 2) / CELLE);
      for (const k of nett.get(`${mx},${my}`) || []) {
        const pass = passer(k); if (pass === Infinity) continue;
        const score = pass + Math.min(Math.abs(k - j), 50) * 0.01;
        if (pass < bestPass - 0.5 || (best < 0 && score < bestScore)) { bestScore = score; best = k; bestPass = pass; }
      }
    }
    if (best < 0) { ukoblet++; return; }
    j = best + 1;
    if (!grupper.has(best)) grupper.set(best, []);
    grupper.get(best).push(...st.ringer);
  });
  const placemarks = [];
  for (const [j, ringerPx] of grupper) {
    const sett = new Set(); const ringer = [];
    for (const r of ringerPx) {
      const g = r.map((p) => geo(...kart(p)).map((v) => Math.round(v * 1e7) / 1e7));
      if (g[0][0] !== g.at(-1)[0] || g[0][1] !== g.at(-1)[1]) g.push([...g[0]]);
      const n = g.map((p) => p.join(',')).join(' '); if (g.length < 4 || sett.has(n)) continue; // samme figur tegnet to ganger
      sett.add(n); ringer.push(g);
    }
    const geom = ringerTilGeometri(ringer); if (!geom) continue;
    const attr = typeof j === 'number' ? objekter[j].attr : {};
    if (behold && typeof j === 'number' && !behold(objekter[j])) continue;
    const idf = ID_FELT.find((k) => attr[k] != null && /^\w+$/.test(attr[k]));
    placemarks.push(`<Placemark><name>${lag}.${idf ? attr[idf] : (typeof j === 'number' ? `f${j}` : j)}</name>${kmlGeometri(geom)}</Placemark>`);
  }
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${placemarks.join('')}</Document></kml>`;
  kmlFraSvgOgGml.sist = { figurer: objekter.length, stier: stier.length, placemarks: placemarks.length, ukoblet };
  return kml;
}

export const MAKS_PX = 4000; // NIBIO avviser større bilder
const nokkel = (o) => { const k = ID_FELT.find((f) => o.attr[f] != null); return k ? `${k}=${o.attr[k]}` : `boks=${(o.boks || []).join(',')}`; };
const medBboks = (url, b, w, h) => settParam(settParam(settParam(url, 'BBOX', b.map((v) => v.toFixed(2)).join(',')), 'WIDTH', String(w)), 'HEIGHT', String(h));

// Drop-in for henting av en NIBIO-URL med FORMAT=kml/kmz: gir KML-tekst som før. hentTekst(url) → Promise<string>.
// Feilsvar fra kartserveren (ServiceException) sendes uendret videre, slik at kallerne kan dele ruten eller melde feil.
// SVG-kartet klipper figurene i bildekanten. Går en figur utenfor utsnittet, hentes kart og egenskaper for et utsnitt
// som rommer alle figurene helt (samme oppløsning, høyst MAKS_PX), og bare figurene i det opprinnelige utsnittet beholdes.
export async function hentNibioKml(url, hentTekst) {
  const lag = param(url, 'LAYERS'); const srs = param(url, 'SRS') || param(url, 'CRS') || 'EPSG:25833';
  const bbox = String(param(url, 'BBOX') || '').split(',').map(Number); const w = Number(param(url, 'WIDTH')) || 2000; const h = Number(param(url, 'HEIGHT')) || 2000;
  const gml = async (u) => { try { const t = await hentTekst(gfiUrl(u)); return /<ServiceException\b/.test(t) ? '' : t; } catch { return ''; } };
  const gml0 = await gml(url); const obj0 = gmlObjekter(gml0, lag);
  // Utsnittet som rommer alle figurene helt
  const r = Math.max((bbox[2] - bbox[0]) / w, (bbox[3] - bbox[1]) / h);
  const e = obj0.reduce((a, o) => (o.boks ? [Math.min(a[0], o.boks[0]), Math.min(a[1], o.boks[1]), Math.max(a[2], o.boks[2]), Math.max(a[3], o.boks[3])] : a), [...bbox]);
  const utenfor = e[0] < bbox[0] - r || e[1] < bbox[1] - r || e[2] > bbox[2] + r || e[3] > bbox[3] + r;
  if (!utenfor) {
    const svg = await hentTekst(svgUrl(url));
    if (/<ServiceException\b/.test(svg) || !/<svg\b/.test(svg)) return svg;
    return kmlFraSvgOgGml(svg, gml0, { lag, bbox, w, h, srs });
  }
  const m = 2 * r; const eb = [e[0] - m, e[1] - m, e[2] + m, e[3] + m];
  const skala = Math.max(1, Math.max((eb[2] - eb[0]) / r, (eb[3] - eb[1]) / r) / MAKS_PX);
  const ew = Math.max(50, Math.round((eb[2] - eb[0]) / (r * skala))); const eh = Math.max(50, Math.round((eb[3] - eb[1]) / (r * skala)));
  const eu = medBboks(url, eb, ew, eh);
  const [svg, gmlE] = await Promise.all([hentTekst(svgUrl(eu)), gml(eu)]);
  if (/<ServiceException\b/.test(svg) || !/<svg\b/.test(svg)) return svg;
  const behold = new Set(obj0.map(nokkel));
  return kmlFraSvgOgGml(svg, gmlE, { lag, bbox: eb, w: ew, h: eh, srs, behold: (o) => behold.has(nokkel(o)) });
}
