// Terrenganalyse av en høydemodell (DTM) for å finne mulige kulturminner.
//  - Skyggerelieff fra flere lysretninger (får fram små former uansett hvilken vei de ligger).
//  - Lokalt relieff (LRM): terrenget minus et utjevnet terreng. Hauger blir positive, groper negative,
//    mens store landskapsformer (åser, daler) forsvinner.
//  - Kandidater: sammenhengende områder i LRM som er runde/ovale og har riktig størrelse og høyde for
//    gravhauger, rydningsrøyser, kullgroper, fangstgroper og hulveier.
// Alt er heuristikk: resultatet er forslag til feltkontroll, ikke registrerte kulturminner.
// Ingen DOM – kan testes i Node.

export const STANDARD = {
  radius: 15,        // m, utjevningsradius for lokalt relieff
  terskel: 0.1,      // m, avgrensning av hauger/groper i LRM
  minHoyde: 0.25,    // m, minste høyde (haug) eller dybde (grop)
  minDiameter: 2.5,  // m
  maxDiameter: 35,   // m
  minPoeng: 30,      // 0–100
};

// Erstatter manglende høyder (nodata, NaN, urimelige verdier) med snitt av naboene.
export function fyllHull(z, w, h, nodata = null) {
  const ut = Float32Array.from(z);
  const ugyldig = (v) => !Number.isFinite(v) || v < -500 || v > 9000 || (nodata != null && v === nodata);
  let mangler = [];
  for (let i = 0; i < ut.length; i++) if (ugyldig(ut[i])) { ut[i] = NaN; mangler.push(i); }
  for (let runde = 0; mangler.length && runde < 200; runde++) {
    const igjen = []; const nye = [];
    for (const i of mangler) {
      const x = i % w; const y = (i - x) / w; let s = 0; let n = 0;
      if (x > 0 && !Number.isNaN(ut[i - 1])) { s += ut[i - 1]; n++; }
      if (x < w - 1 && !Number.isNaN(ut[i + 1])) { s += ut[i + 1]; n++; }
      if (y > 0 && !Number.isNaN(ut[i - w])) { s += ut[i - w]; n++; }
      if (y < h - 1 && !Number.isNaN(ut[i + w])) { s += ut[i + w]; n++; }
      if (n) nye.push([i, s / n]); else igjen.push(i);
    }
    for (const [i, v] of nye) ut[i] = v;
    mangler = igjen;
  }
  if (mangler.length) for (const i of mangler) ut[i] = 0;
  return { z: ut, andelManglet: 0 }; // andelManglet settes av kalleren om ønskelig
}

// Middelfilter (boks) med radius r piksler, separabelt med løpende summer. Kantene normaliseres.
export function boks(z, w, h, r) {
  const tmp = new Float32Array(w * h); const ut = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const o = y * w; let s = 0; let n = 0;
    for (let x = 0; x <= Math.min(r, w - 1); x++) { s += z[o + x]; n++; }
    for (let x = 0; x < w; x++) {
      tmp[o + x] = s / n;
      const inn = x + r + 1; const ut0 = x - r;
      if (inn < w) { s += z[o + inn]; n++; }
      if (ut0 >= 0) { s -= z[o + ut0]; n--; }
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0; let n = 0;
    for (let y = 0; y <= Math.min(r, h - 1); y++) { s += tmp[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      ut[y * w + x] = s / n;
      const inn = y + r + 1; const ut0 = y - r;
      if (inn < h) { s += tmp[inn * w + x]; n++; }
      if (ut0 >= 0) { s -= tmp[ut0 * w + x]; n--; }
    }
  }
  return ut;
}

// Tilnærmet gaussisk utjevning: tre boksfiltre etter hverandre.
export function glatt(z, w, h, r) {
  const rr = Math.max(1, Math.round(r / Math.sqrt(3)));
  return boks(boks(boks(z, w, h, rr), w, h, rr), w, h, rr);
}

// Lokalt relieff: z − utjevnet z (meter).
export function lokaltRelieff(z, w, h, rPiksler) {
  const g = glatt(z, w, h, rPiksler);
  const ut = new Float32Array(w * h);
  for (let i = 0; i < ut.length; i++) ut[i] = z[i] - g[i];
  return ut;
}

// Skråning (grader) og skyggerelieff (0–1) fra flere lysretninger. dx, dy = cellestørrelse i meter.
export function skyggeOgHelning(z, w, h, dx, dy, { hoydevinkel = 35, overhoyde = 2, retninger = [270, 315, 0, 45] } = {}) {
  const skygge = new Float32Array(w * h); const helning = new Float32Array(w * h);
  const alt = hoydevinkel * Math.PI / 180;
  const lys = retninger.map((a) => { const az = a * Math.PI / 180; return [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt)]; });
  const sinAlt = Math.sin(alt);
  for (let y = 0; y < h; y++) {
    const y1 = Math.max(0, y - 1); const y2 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - 1); const x2 = Math.min(w - 1, x + 1);
      const gx = (z[y * w + x2] - z[y * w + x1]) / ((x2 - x1) * dx);       // stigning mot øst
      const gy = (z[y1 * w + x] - z[y2 * w + x]) / ((y2 - y1) * dy);       // stigning mot nord (rad 0 er nord)
      helning[y * w + x] = Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI;
      const ex = gx * overhoyde; const ey = gy * overhoyde;
      const norm = Math.sqrt(ex * ex + ey * ey + 1);
      let s = 0;
      for (const [lx, ly] of lys) s += Math.max(0, (-ex * lx - ey * ly + sinAlt) / norm);
      skygge[y * w + x] = s / lys.length;
    }
  }
  return { skygge, helning };
}

// Sammenhengende områder der maske er sann (4-nabolag). Gir etiketter og liste med piksler per område.
function omrader(maske, w, h) {
  const etikett = new Int32Array(w * h).fill(-1); const liste = []; const stakk = [];
  for (let start = 0; start < maske.length; start++) {
    if (!maske[start] || etikett[start] >= 0) continue;
    const id = liste.length; const px = []; etikett[start] = id; stakk.push(start);
    while (stakk.length) {
      const i = stakk.pop(); px.push(i); const x = i % w;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb) if (j >= 0 && j < maske.length && maske[j] && etikett[j] < 0) { etikett[j] = id; stakk.push(j); }
    }
    liste.push(px);
  }
  return { etikett, liste };
}

export const TYPER = {
  haug: { navn: 'Mulig gravhaug', farge: '#c0392b', tekst: 'Rund eller oval forhøyning, 7–35 m i diameter. Kan være gravhaug, men også naturlig kolle, steinblokk, tømmervelte eller fyllmasse.' },
  roys: { navn: 'Mulig rydningsrøys / gravrøys', farge: '#e67e22', tekst: 'Liten rund forhøyning, 2,5–7 m. Typisk for rydningsrøyser ved gammel dyrkingsmark, men kan også være små gravrøyser, stubber eller steiner.' },
  kullgrop: { navn: 'Mulig kullgrop', farge: '#6c3483', tekst: 'Rund grop med voll rundt. Typisk for kullgroper (jernvinne, kullbrenning), men kan også være fangstgrop, bombekrater eller rotvelt.' },
  grop: { navn: 'Mulig fangstgrop / grop', farge: '#2471a3', tekst: 'Rund grop, 2–10 m. Kan være fangstgrop, kullgrop, tuft, kjeller, grustak eller naturlig dødisgrop.' },
  hulvei: { navn: 'Mulig hulvei / gammel vei', farge: '#117a65', tekst: 'Lang, smal forsenkning. Kan være hulvei eller gammel ferdselsvei, men også grøft, bekkefar eller kjørespor.' },
  voll: { navn: 'Mulig voll / steingjerde', farge: '#7d6608', tekst: 'Lang, smal forhøyning. Kan være steingjerde, voll eller gammel veifylling, men også moderne fylling eller naturlig rygg.' },
};

const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Finner kandidater. Returnerer liste sortert etter poeng (høyest først).
// Runde former finnes fra toppunkter (hauger) og bunnpunkter (groper) i LRM: fra hvert punkt måles avstanden ut
// til kanten i 16 retninger. Kanten er der LRM har falt til 30 % av toppen, eller der terrenget begynner å stige
// igjen (sadel mot en nabohaug). Slik skilles hauger som ligger tett i et gravfelt.
// Lange, smale former (hulveier, voller) finnes som sammenhengende områder over terskelen.
// geo: { dx, dy } i meter per piksel.
const RETNINGER = Array.from({ length: 16 }, (_, k) => [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);

function mal(f, w, h, cx, cy, topp, dx, dy, maksR) {
  const radier = []; let lukket = 0; const kantverdier = [];
  for (const [ux, uy] of RETNINGER) {
    let r = null; let min = topp; let minD = 0; let siste = topp;
    const steg = 0.5;
    for (let d = steg; d <= maksR; d += steg) {
      const x = Math.round(cx + ux * d / dx); const y = Math.round(cy - uy * d / dy);
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      const v = f[y * w + x]; siste = v;
      if (v < min) { min = v; minD = d; }
      if (v <= topp * 0.3) { r = d; kantverdier.push(v); break; }
      if (v > min + Math.max(0.08, topp * 0.15) && minD > 0) { r = minD; kantverdier.push(min); break; } // sadel
    }
    if (r != null) lukket++;
    radier.push(r ?? maksR);
    void siste;
  }
  return { radier, lukket, kant: kantverdier.length ? kantverdier.reduce((a, b) => a + b, 0) / kantverdier.length : 0 };
}

function rundeFormer(lrm, helning, w, h, dx, dy, o, fortegn) {
  const f = new Float32Array(w * h);
  for (let i = 0; i < f.length; i++) f[i] = fortegn * lrm[i];
  const vin = Math.max(1, Math.round(2 / Math.sqrt(dx * dy)));
  const topper = [];
  for (let y = vin; y < h - vin; y++) for (let x = vin; x < w - vin; x++) {
    const v = f[y * w + x]; if (v < o.minHoyde) continue;
    let maks = true;
    for (let yy = -vin; yy <= vin && maks; yy++) for (let xx = -vin; xx <= vin; xx++) if (f[(y + yy) * w + x + xx] > v) { maks = false; break; }
    if (maks) topper.push([x, y, v]);
  }
  topper.sort((a, b) => b[2] - a[2]);
  const maksR = o.maxDiameter / 2 * 1.1;
  const godtatt = [];
  for (const [x, y, v] of topper) {
    if (godtatt.some((g) => Math.hypot((g.x - x) * dx, (g.y - y) * dy) < g.r * 0.9)) continue;
    const { radier, lukket, kant } = mal(f, w, h, x, y, v, dx, dy, maksR);
    if (lukket < 12) continue;
    const s = [...radier].sort((a, b) => a - b);
    const median = (s[7] + s[8]) / 2;
    const snitt = radier.reduce((a, b) => a + b, 0) / 16;
    const cv = Math.sqrt(radier.reduce((a, b) => a + (b - snitt) ** 2, 0) / 16) / snitt;
    let lengst = 0; let kortest = Infinity;
    for (let k = 0; k < 8; k++) { const l = radier[k] + radier[k + 8]; lengst = Math.max(lengst, l); kortest = Math.min(kortest, l); }
    const diameter = 2 * median / 0.84; // kanten ved 30 % ligger ca. 84 % ut mot foten for en avrundet haug
    const forlengelse = lengst / Math.max(kortest, 0.5);
    let sh = 0; let n = 0;
    for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) { const xi = x + xx; const yi = y + yy; if (xi >= 0 && yi >= 0 && xi < w && yi < h) { sh += helning[yi * w + xi]; n++; } }
    godtatt.push({ x, y, r: median, v, radier, lukket, cv, diameter, forlengelse, kant, skraning: sh / n });
  }
  return godtatt;
}

export function finnKandidater(lrm, helning, w, h, { dx, dy }, valg = {}) {
  const o = { ...STANDARD, ...valg };
  const ut = [];
  for (const fortegn of [1, -1]) {
    for (const k of rundeFormer(lrm, helning, w, h, dx, dy, o, fortegn)) {
      if (k.diameter < o.minDiameter || k.diameter > o.maxDiameter || k.forlengelse > 2.2) continue;
      let type = fortegn > 0 ? (k.diameter < 7 ? 'roys' : 'haug') : (k.diameter <= 10 ? 'grop' : null);
      if (!type) continue;
      const hoyde = k.v - k.kant; // høyde over kanten (relieff)
      if (hoyde < o.minHoyde * 0.8) continue;
      // Voll rundt groper: snitt av LRM i en ring 0,5–3 m utenfor kanten.
      let voll = 0;
      if (type === 'grop') {
        let s = 0; let n = 0;
        for (const [ux, uy] of RETNINGER) for (let d = k.r + 0.5; d <= k.r + 3; d += 0.5) {
          const x = Math.round(k.x + ux * d / dx); const y = Math.round(k.y - uy * d / dy);
          if (x >= 0 && y >= 0 && x < w && y < h) { s += lrm[y * w + x]; n++; }
        }
        voll = n ? s / n : 0;
        if (voll > 0.05) type = 'kullgrop';
      }
      const form = klem(1 - k.cv * 1.6) * (k.lukket / 16) * klem(1.8 / k.forlengelse);
      const tydelig = klem(0.35 + hoyde / 0.9);
      const bratt = k.skraning < 12 ? 1 : k.skraning < 30 ? 1 - (k.skraning - 12) / 30 : 0.4;
      let poeng = 100 * klem(form * 1.25) * tydelig * bratt;
      if (type === 'kullgrop') poeng = Math.min(100, poeng + 10);
      if (type === 'roys' && hoyde < 0.35) poeng *= 0.85;
      poeng = Math.round(poeng);
      if (poeng < o.minPoeng) continue;
      ut.push({
        type, fortegn, poeng, sikkerhet: poeng >= 70 ? 'høy' : poeng >= 50 ? 'middels' : 'lav', x: k.x, y: k.y,
        diameter: +k.diameter.toFixed(1), lengde: +(Math.max(...k.radier) * 2).toFixed(1), bredde: +(Math.min(...k.radier) * 2).toFixed(1),
        hoyde: +hoyde.toFixed(2), forlengelse: +k.forlengelse.toFixed(2), rundhet: +(1 - k.cv).toFixed(2), skraning: +k.skraning.toFixed(1), voll: +voll.toFixed(2),
      });
    }
    // Lange, smale former
    const maske = new Uint8Array(w * h);
    for (let i = 0; i < maske.length; i++) maske[i] = fortegn * lrm[i] > o.terskel ? 1 : 0;
    for (const px of omrader(maske, w, h).liste) {
      const n = px.length; if (n * dx * dy < 40) continue;
      let sx = 0; let sy = 0; let topp = 0; let sh = 0; let kant = false;
      for (const i of px) { const x = i % w; const y = (i - x) / w; sx += x; sy += y; topp = Math.max(topp, fortegn * lrm[i]); sh += helning[i]; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) kant = true; }
      if (topp < o.minHoyde || kant) continue;
      const cx = sx / n; const cy = sy / n; let sxx = 0; let syy = 0; let sxy = 0;
      for (const i of px) { const x = (i % w - cx) * dx; const y = (Math.floor(i / w) - cy) * dy; sxx += x * x; syy += y * y; sxy += x * y; }
      sxx /= n; syy /= n; sxy /= n;
      const spor = sxx + syy; const r = Math.sqrt(Math.max(0, spor * spor / 4 - (sxx * syy - sxy * sxy)));
      const l1 = spor / 2 + r; const l2 = Math.max(1e-6, spor / 2 - r);
      const lengde = 4 * Math.sqrt(l1); const bredde = 4 * Math.sqrt(l2); const forlengelse = Math.sqrt(l1 / l2);
      const fylling = klem(n * dx * dy / (4 * Math.PI * Math.sqrt(l1 * l2)));
      if (!(forlengelse > 4 && lengde >= 25 && bredde <= 8 && fylling > 0.6)) continue;
      // Nærmeste piksel i formen til tyngdepunktet, så markøren havner på selve formen.
      let best = px[0]; let bd = Infinity;
      for (const i of px) { const d = (i % w - cx) ** 2 + (Math.floor(i / w) - cy) ** 2; if (d < bd) { bd = d; best = i; } }
      const skr = sh / n; const bratt = skr < 12 ? 1 : skr < 30 ? 1 - (skr - 12) / 30 : 0.4;
      const poeng = Math.round(70 * klem((forlengelse - 4) / 6 + 0.5) * fylling * klem(0.4 + topp / 1.0) * bratt);
      if (poeng < o.minPoeng) continue;
      ut.push({
        type: fortegn > 0 ? 'voll' : 'hulvei', fortegn, poeng, sikkerhet: poeng >= 70 ? 'høy' : poeng >= 50 ? 'middels' : 'lav',
        x: best % w, y: Math.floor(best / w), diameter: null, lengde: +lengde.toFixed(1), bredde: +bredde.toFixed(1), hoyde: +topp.toFixed(2),
        forlengelse: +forlengelse.toFixed(2), rundhet: null, skraning: +skr.toFixed(1), voll: 0,
      });
    }
  }
  return ut.sort((a, b) => b.poeng - a.poeng);
}

// Hele analysen for et rutenett i meter. Gir lag til visning og kandidatlisten.
export function analyser(dtm, w, h, { dx, dy }, valg = {}) {
  const o = { ...STANDARD, ...valg };
  const z = fyllHull(dtm, w, h, valg.nodata ?? null).z;
  const lrm = lokaltRelieff(z, w, h, o.radius / Math.sqrt(dx * dy));
  const { skygge, helning } = skyggeOgHelning(z, w, h, dx, dy);
  const kandidater = finnKandidater(lrm, helning, w, h, { dx, dy }, o);
  let min = Infinity; let max = -Infinity;
  for (const v of z) { if (v < min) min = v; if (v > max) max = v; }
  return { z, lrm, skygge, helning, kandidater, hoydeMin: min, hoydeMax: max };
}

// RGBA-bilder til kartet. modus: 'skygge' | 'lrm' | 'kombinert'
export function tegn(res, w, h, modus = 'kombinert', lrmMaks = 0.5) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = res.skygge[i];
    let r = 255 * s; let g = 255 * s; let b = 255 * s;
    if (modus !== 'skygge') {
      const t = klem(res.lrm[i] / lrmMaks, -1, 1);
      // Divergerende: blå (grop) – hvit – rød (haug)
      const [cr, cg, cb] = t >= 0 ? [255, 255 - 170 * t, 255 - 190 * t] : [255 + 215 * t, 255 + 120 * t, 255];
      if (modus === 'lrm') { r = cr; g = cg; b = cb; } else {
        // Dempede farger over skyggerelieffet, slik at småformene i terrenget fortsatt synes.
        const k = 0.3 + 0.7 * s; const a = 0.65;
        r = (255 + (cr - 255) * a) * k; g = (255 + (cg - 255) * a) * k; b = (255 + (cb - 255) * a) * k;
      }
    }
    px[i * 4] = r; px[i * 4 + 1] = g; px[i * 4 + 2] = b; px[i * 4 + 3] = 255;
  }
  return px;
}
