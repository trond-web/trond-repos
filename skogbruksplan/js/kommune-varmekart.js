// Varmekart for kommuneanalysen: hvor i kommunen ligger hogstmoden skog og tynningsbehovet tettest?
// Hver flate fra klassifiseringen (js/kommuneanalyse.js) bidrar med volumet sitt – stående volum for sluttavvirkning,
// anslått uttak for tynning – spredt jevnt ut med en kvartisk kjerne rundt flatens midtpunkt. Resultatet er m³ per km².
// Rutenettet er i lengde/bredde med cellestørrelse i meter ved kommunens midtbredde (godt nok for et oversiktskart).
// lagVarmekart er ren beregning (Node og nettleser); tegnVarmekart lager bildet i nettleseren.

export const VARMEKART_VALG = {
  begge: { navn: 'Hogst og tynning', tekst: 'sluttavvirkning (stående volum) og tynning (anslått uttak)' },
  hogst: { navn: 'Bare sluttavvirkning', tekst: 'stående volum i hogstmoden skog' },
  tynning: { navn: 'Bare tynning', tekst: 'anslått uttak i tynning (HK III–IV)' },
};
// Én varm farge fra lys til mørk (sekvensiell skala), med økende dekkevne: lave verdier lar kartet skinne gjennom.
export const VARMEKART_SKALA = [
  [0.0, [255, 237, 160, 0]],
  [0.12, [254, 217, 118, 0.45]],
  [0.35, [253, 141, 60, 0.62]],
  [0.65, [227, 26, 28, 0.72]],
  [1.0, [128, 0, 38, 0.8]],
];
const M_PER_GRAD = 111320;

export const volumHogst = (f) => (f.volumDaa || 0) * (f.areal || 0);
export const volumTynning = (f) => f.uttakM3 ?? (f.volumDaa || 0) * (f.areal || 0) * 0.25;

// bbox [lon0, lat0, lon1, lat1]; lister: { hogst: [...flater], tynning: [...flater] }
export function lagVarmekart(bbox, { hogst = [], tynning = [] } = {}, { maksCeller = 220, minCelleM = 150, radiusCeller = 3, minRadiusM = 800 } = {}) {
  const [lon0, lat0, lon1, lat1] = bbox;
  const midtLat = (lat0 + lat1) / 2; const mx = M_PER_GRAD * Math.cos(midtLat * Math.PI / 180); const my = M_PER_GRAD;
  const breddeM = (lon1 - lon0) * mx; const hoydeM = (lat1 - lat0) * my;
  const celleM = Math.max(minCelleM, Math.max(breddeM, hoydeM) / maksCeller);
  const radiusM = Math.max(minRadiusM, radiusCeller * celleM);
  const dLon = celleM / mx; const dLat = celleM / my;
  const nx = Math.max(1, Math.ceil(breddeM / celleM)); const ny = Math.max(1, Math.ceil(hoydeM / celleM));
  const r = Math.ceil(radiusM / celleM);
  // Kvartisk kjerne (1 − d²/R²)², normert så hver flates volum fordeles helt (summen bevares).
  const kjerne = []; let sum = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const q = ((dx * dx + dy * dy) * celleM * celleM) / (radiusM * radiusM);
    if (q < 1) { const v = (1 - q) ** 2; kjerne.push([dx, dy, v]); sum += v; }
  }
  for (const k of kjerne) k[2] /= sum;
  const celleKm2 = (celleM * celleM) / 1e6;
  const spre = (liste, vekt) => {
    const g = new Float32Array(nx * ny); let total = 0;
    for (const f of liste) {
      const w = vekt(f); if (!(w > 0) || !f.senter) continue; total += w;
      const cx = Math.floor((f.senter[0] - lon0) / dLon); const cy = Math.floor((lat1 - f.senter[1]) / dLat); // rad 0 = nord
      for (const [dx, dy, k] of kjerne) {
        const x = cx + dx; const y = cy + dy;
        if (x >= 0 && y >= 0 && x < nx && y < ny) g[y * nx + x] += (w * k) / celleKm2;
      }
    }
    return { g, total };
  };
  const h = spre(hogst, volumHogst); const t = spre(tynning, volumTynning);
  return { bbox, nx, ny, dLon, dLat, celleM, radiusM, hogst: h.g, tynning: t.g, totalHogst: h.total, totalTynning: t.total };
}

// Verdiene (m³/km²) for et valg: begge, hogst eller tynning.
export function verdier(vk, valg = 'begge') {
  if (valg === 'hogst') return vk.hogst;
  if (valg === 'tynning') return vk.tynning;
  const g = new Float32Array(vk.hogst.length); for (let i = 0; i < g.length; i++) g[i] = vk.hogst[i] + vk.tynning[i];
  return g;
}

// Toppen av skalaen: 98-persentilen av cellene med volum, så ett enkelt «hot spot» ikke gjør resten blekt.
export function skalaMaks(g) {
  const v = []; for (const x of g) if (x > 0) v.push(x);
  if (!v.length) return 0;
  v.sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.floor(v.length * 0.98))];
}

// Verdi i et punkt [lon, lat] (for klikk i kartet).
export function verdiI(vk, [lon, lat]) {
  const x = Math.floor((lon - vk.bbox[0]) / vk.dLon); const y = Math.floor((vk.bbox[3] - lat) / vk.dLat);
  if (x < 0 || y < 0 || x >= vk.nx || y >= vk.ny) return null;
  const i = y * vk.nx + x; return { hogst: vk.hogst[i], tynning: vk.tynning[i] };
}

export function fargeFor(andel) {
  const a = Math.max(0, Math.min(1, andel));
  for (let i = 1; i < VARMEKART_SKALA.length; i++) {
    const [p1, c1] = VARMEKART_SKALA[i]; const [p0, c0] = VARMEKART_SKALA[i - 1];
    if (a <= p1) { const t = (a - p0) / (p1 - p0); return c0.map((v, j) => v + (c1[j] - v) * t); }
  }
  return VARMEKART_SKALA.at(-1)[1];
}

// Lager et PNG-bilde (data-URL) klippet til kommunegrensen. Nettleser.
export function tegnVarmekart(vk, g, maks, kommuneGeom, { doc = document, storrelse = 1400 } = {}) {
  const liten = doc.createElement('canvas'); liten.width = vk.nx; liten.height = vk.ny;
  const lc = liten.getContext('2d'); const img = lc.createImageData(vk.nx, vk.ny);
  for (let i = 0; i < g.length; i++) {
    if (!(g[i] > 0) || !maks) continue;
    const [r, gr, b, a] = fargeFor(Math.sqrt(g[i] / maks)); // kvadratrot: lave tettheter blir synlige
    img.data[i * 4] = r; img.data[i * 4 + 1] = gr; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = Math.round(a * 255);
  }
  lc.putImageData(img, 0, 0);
  const skala = Math.max(1, Math.floor(storrelse / Math.max(vk.nx, vk.ny)));
  const c = doc.createElement('canvas'); c.width = vk.nx * skala; c.height = vk.ny * skala;
  const ctx = c.getContext('2d');
  // Klipp til kommunegrensen
  const [lon0, , , lat1] = vk.bbox; const px = (lon) => ((lon - lon0) / vk.dLon) * skala; const py = (lat) => ((lat1 - lat) / vk.dLat) * skala;
  const pol = kommuneGeom?.type === 'Polygon' ? [kommuneGeom.coordinates] : kommuneGeom?.coordinates || [];
  if (pol.length) {
    ctx.beginPath();
    for (const p of pol) for (const ring of p) ring.forEach(([lon, lat], i) => (i ? ctx.lineTo(px(lon), py(lat)) : ctx.moveTo(px(lon), py(lat))));
    ctx.clip('evenodd');
  }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(liten, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/png'), bounds: [[vk.bbox[3] - vk.ny * vk.dLat, lon0], [lat1, lon0 + vk.nx * vk.dLon]] };
}
