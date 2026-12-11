// Georeferert kartbilde: et utsnitt av kartet som JPG i EUREF89 UTM, med verdensfil (.jgw), projeksjonsfil (.prj),
// GDAL-hjelpefil (.jpg.aux.xml) og LES_MEG.txt, pakket i en ZIP. Bakgrunnen hentes direkte i UTM fra Kartverkets WMS
// (topografisk og gråtone) eller Esris flyfoto, slik at bildet ligger nøyaktig rett i GIS uten omprojisering.
// Bestand, etiketter og eiendomsgrense tegnes oppå i nettleseren (js/kartbilde-ui.js). Ingen DOM – kan testes i Node.
import { geoTilUtm, utmTilGeo } from './proj.js';

export const SONER = { 32: 25832, 33: 25833, 35: 25835 };
// UTM-sonen som brukes i Norge for lengdegraden: 32 i sør og vest, 33 i midten og nord, 35 i Øst-Finnmark.
export const standardSone = (lon) => (lon < 12 ? 32 : lon < 24 ? 33 : 35);

export const BAKGRUNNER = {
  topo: { navn: 'Topografisk kart (Kartverket)', kilde: '© Kartverket', wms: 'https://wms.geonorge.no/skwms1/wms.topo', lag: 'topo', maks: 4096 },
  graa: { navn: 'Gråtonekart (Kartverket)', kilde: '© Kartverket', wms: 'https://wms.geonorge.no/skwms1/wms.topograatone', lag: 'topograatone', maks: 4096 },
  // Flyfoto fra kartflisene (Web Mercator), regnet om til UTM i nettleseren (se omprojiser) – raskere og sikrere enn
  // Esris eksporttjeneste, som gir tidsavbrudd på store og detaljerte bilder.
  flyfoto: { navn: 'Flyfoto (Esri World Imagery)', kilde: 'Esri, Maxar, Earthstar Geographics og GIS-brukermiljøet', fliser: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', maksZoom: 19 },
  hvit: { navn: 'Hvit bakgrunn', kilde: null },
};
export const OPPLOSNINGER = [0.25, 0.5, 1, 2, 5, 10]; // meter per piksel
// Grenser for bildestørrelsen: nettlesere på mobil klarer ikke større lerret enn ca. 16 millioner piksler.
export const MAKS = { piksler: 16e6, side: 12000 };

// Utsnittet i UTM fra hjørnene i kartet (grader). Ruta i kartet (Web Mercator) er litt skjev i UTM, så bildet dekker
// den omsluttende UTM-boksen, rundet utover til hele piksler.
export function utsnitt(sv, no, { sone = standardSone((sv[0] + no[0]) / 2), opplosning = 1 } = {}) {
  const hj = [[sv[0], sv[1]], [no[0], sv[1]], [no[0], no[1]], [sv[0], no[1]]].map(([lon, lat]) => geoTilUtm(lon, lat, sone));
  const r = opplosning;
  const xmin = Math.floor(Math.min(...hj.map((p) => p[0])) / r) * r; const xmax = Math.ceil(Math.max(...hj.map((p) => p[0])) / r) * r;
  const ymin = Math.floor(Math.min(...hj.map((p) => p[1])) / r) * r; const ymax = Math.ceil(Math.max(...hj.map((p) => p[1])) / r) * r;
  const bredde = Math.round((xmax - xmin) / r); const hoyde = Math.round((ymax - ymin) / r);
  return { sone, epsg: SONER[sone], opplosning: r, xmin, ymin, xmax, ymax, bredde, hoyde, piksler: bredde * hoyde, meterBredde: xmax - xmin, meterHoyde: ymax - ymin };
}
export const forStort = (u) => u.piksler > MAKS.piksler || u.bredde > MAKS.side || u.hoyde > MAKS.side;
// Fineste oppløsning som gir et bilde nettleseren klarer.
export function bestOpplosning(sv, no, o = {}) {
  for (const r of OPPLOSNINGER) { const u = utsnitt(sv, no, { ...o, opplosning: r }); if (!forStort(u) && u.bredde >= 1 && u.hoyde >= 1) return r; }
  return OPPLOSNINGER.at(-1);
}

// Verdensfil (.jgw): pikselstørrelse og koordinaten til midten av pikselen øverst til venstre.
export function verdensfil(u) {
  const r = u.opplosning; const f = (v) => v.toFixed(6);
  return [f(r), f(0), f(0), f(-r), f(u.xmin + r / 2), f(u.ymax - r / 2)].join('\r\n') + '\r\n';
}

// Projeksjonen som WKT (ESRI-varianten som .prj-filer bruker, og som QGIS og ArcGIS leser).
export function prj(sone) {
  const mer = sone * 6 - 183;
  return `PROJCS["ETRS_1989_UTM_Zone_${sone}N",GEOGCS["GCS_ETRS_1989",DATUM["D_ETRS_1989",SPHEROID["GRS_1980",6378137.0,298.257222101]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",${mer}.0],PARAMETER["Scale_Factor",0.9996],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]`;
}
// GDAL leser projeksjonen fra .aux.xml (QGIS bruker GDAL), med EPSG-koden.
export function auxXml(sone) {
  const epsg = SONER[sone]; const mer = sone * 6 - 183;
  const wkt = `PROJCS["ETRS89 / UTM zone ${sone}N",GEOGCS["ETRS89",DATUM["European_Terrestrial_Reference_System_1989",SPHEROID["GRS 1980",6378137,298.257222101,AUTHORITY["EPSG","7019"]],AUTHORITY["EPSG","6258"]],PRIMEM["Greenwich",0,AUTHORITY["EPSG","8901"]],UNIT["degree",0.0174532925199433,AUTHORITY["EPSG","9122"]],AUTHORITY["EPSG","4258"]],PROJECTION["Transverse_Mercator"],PARAMETER["latitude_of_origin",0],PARAMETER["central_meridian",${mer}],PARAMETER["scale_factor",0.9996],PARAMETER["false_easting",500000],PARAMETER["false_northing",0],UNIT["metre",1,AUTHORITY["EPSG","9001"]],AXIS["Easting",EAST],AXIS["Northing",NORTH],AUTHORITY["EPSG","${epsg}"]]`;
  return `<PAMDataset>\n  <SRS dataAxisToSRSAxisMapping="1,2">${wkt.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</SRS>\n</PAMDataset>\n`;
}

// Bakgrunnen hentes i ruter, siden tjenestene har en største bildestørrelse.
export function ruter(u, maks = 4000) {
  const ut = [];
  for (let py = 0; py < u.hoyde; py += maks) {
    for (let px = 0; px < u.bredde; px += maks) {
      const w = Math.min(maks, u.bredde - px); const h = Math.min(maks, u.hoyde - py);
      const x0 = u.xmin + px * u.opplosning; const y1 = u.ymax - py * u.opplosning;
      ut.push({ px, py, w, h, boks: [x0, y1 - h * u.opplosning, x0 + w * u.opplosning, y1] });
    }
  }
  return ut;
}
export function bakgrunnUrl(navn, rute, epsg) {
  const b = BAKGRUNNER[navn]; const bb = rute.boks.map((v) => +v.toFixed(3)).join(',');
  if (b?.wms) return `${b.wms}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${b.lag}&STYLES=&CRS=EPSG:${epsg}&BBOX=${bb}&WIDTH=${rute.w}&HEIGHT=${rute.h}&FORMAT=image/jpeg`;
  return null;
}
// Et WMS-kartlag fra kartet (Leaflets wmsParams) hentet rett i UTM for en rute – samme tjeneste, lag og stil som i
// kartet, men uten omregning fra kartflisene.
export function wmsUtmUrl(url, params, rute, epsg) {
  const p = { ...params }; delete p.width; delete p.height; delete p.bbox; delete p.crs; delete p.srs;
  const v13 = String(p.version || '1.1.1') >= '1.3';
  const q = { ...p, [v13 ? 'crs' : 'srs']: `EPSG:${epsg}`, bbox: rute.boks.map((v) => +v.toFixed(3)).join(','), width: rute.w, height: rute.h };
  const base = url.replace(/[?&]+$/, '');
  return base + (base.includes('?') ? '&' : '?') + Object.entries(q).map(([k, v]) => `${encodeURIComponent(k.toUpperCase())}=${encodeURIComponent(v)}`).join('&');
}
// Leaflets getLatLngs() (vilkårlig nøstet) → liste med ringer [[lon, lat], …].
export function latLngRinger(ll) {
  if (!Array.isArray(ll) || !ll.length) return [];
  if (!Array.isArray(ll[0])) return [ll.map((p) => [p.lng, p.lat])];
  return ll.flatMap(latLngRinger);
}

// ---------- kartfliser (Web Mercator) → UTM ----------
const R_JORD = 6378137; const FLIS = 256;
// Global pikselposisjon i Web Mercator på zoomnivå z.
export function mercPiksel(lon, lat, z) {
  const n = FLIS * 2 ** z; const s = Math.sin((lat * Math.PI) / 180);
  return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
}
// Flisene som dekker utsnittet: zoomnivå med pikselstørrelse på bakken minst like fin som bildet (men ikke flere
// piksler enn nettleseren klarer), og flisområdet.
export function flisPlan(u, { maksZoom = 19, minZoom = 1, maks = MAKS.piksler } = {}) {
  const midt = utmTilGeo((u.xmin + u.xmax) / 2, (u.ymin + u.ymax) / 2, u.sone);
  const bakke = (z) => (2 * Math.PI * R_JORD * Math.cos((midt[1] * Math.PI) / 180)) / (FLIS * 2 ** z);
  let z = Math.min(maksZoom, Math.max(1, minZoom, Math.ceil(Math.log2(bakke(0) / u.opplosning))));
  const omraade = (zz) => {
    const pk = []; const steg = 8;
    for (let i = 0; i <= steg; i++) for (const [x, y] of [[u.xmin + (i / steg) * (u.xmax - u.xmin), u.ymin], [u.xmin + (i / steg) * (u.xmax - u.xmin), u.ymax], [u.xmin, u.ymin + (i / steg) * (u.ymax - u.ymin)], [u.xmax, u.ymin + (i / steg) * (u.ymax - u.ymin)]]) pk.push(mercPiksel(...utmTilGeo(x, y, u.sone), zz));
    const x0 = Math.floor(Math.min(...pk.map((p) => p[0])) / FLIS); const x1 = Math.floor(Math.max(...pk.map((p) => p[0])) / FLIS);
    const y0 = Math.floor(Math.min(...pk.map((p) => p[1])) / FLIS); const y1 = Math.floor(Math.max(...pk.map((p) => p[1])) / FLIS);
    return { z: zz, x0, y0, x1, y1, bredde: (x1 - x0 + 1) * FLIS, hoyde: (y1 - y0 + 1) * FLIS, antall: (x1 - x0 + 1) * (y1 - y0 + 1) };
  };
  let o = omraade(z);
  while (z > Math.max(1, minZoom) && o.bredde * o.hoyde > maks) o = omraade(--z);
  return { ...o, bakke: bakke(z) };
}
export const flisUrl = (mal, z, x, y) => mal.replace('{z}', z).replace('{x}', x).replace('{y}', y);

// Regner en mosaikk av fliser (RGBA, øverst til venstre i flis x0,y0) om til UTM-bildet. Den nøyaktige omregningen
// gjøres i et rutenett hvert 16. piksel og interpoleres lineært imellom (feilen er langt under en piksel), og fargen
// hentes bilineært fra mosaikken. ut: RGBA for radene fra–til (u.bredde × (til − fra)), så bildet kan lages i striper.
// alfa: gjennomsiktige kartlag (WMS-overlegg o.l.) – fargen vektes med gjennomsiktigheten, så kantene ikke blir mørke.
export function omprojiser(kilde, kb, kh, plan, u, ut, { fra = 0, til = u.hoyde, alfa = false } = {}) {
  const S = 16; const gx = Math.ceil(u.bredde / S) + 1; const gy = Math.ceil(u.hoyde / S) + 1;
  const mx = new Float64Array(gx * gy); const my = new Float64Array(gx * gy);
  const ox = plan.x0 * FLIS; const oy = plan.y0 * FLIS; const r = u.opplosning;
  for (let j = 0; j < gy; j++) {
    for (let i = 0; i < gx; i++) {
      const x = u.xmin + (i * S + 0.5) * r; const y = u.ymax - (j * S + 0.5) * r;
      const [px, py] = mercPiksel(...utmTilGeo(x, y, u.sone), plan.z); mx[j * gx + i] = px - ox - 0.5; my[j * gx + i] = py - oy - 0.5;
    }
  }
  for (let py = fra; py < til; py++) {
    const j = Math.floor(py / S); const fy = (py - j * S) / S;
    for (let px = 0; px < u.bredde; px++) {
      const i = Math.floor(px / S); const fx = (px - i * S) / S; const a = j * gx + i;
      const sx = (mx[a] * (1 - fx) + mx[a + 1] * fx) * (1 - fy) + (mx[a + gx] * (1 - fx) + mx[a + gx + 1] * fx) * fy;
      const sy = (my[a] * (1 - fx) + my[a + 1] * fx) * (1 - fy) + (my[a + gx] * (1 - fx) + my[a + gx + 1] * fx) * fy;
      const x0 = Math.max(0, Math.min(kb - 2, Math.floor(sx))); const y0 = Math.max(0, Math.min(kh - 2, Math.floor(sy)));
      const tx = Math.max(0, Math.min(1, sx - x0)); const ty = Math.max(0, Math.min(1, sy - y0));
      const k00 = (y0 * kb + x0) * 4; const k10 = k00 + 4; const k01 = k00 + kb * 4; const k11 = k01 + 4; const o = ((py - fra) * u.bredde + px) * 4;
      if (alfa) {
        const w00 = (1 - tx) * (1 - ty) * kilde[k00 + 3]; const w10 = tx * (1 - ty) * kilde[k10 + 3]; const w01 = (1 - tx) * ty * kilde[k01 + 3]; const w11 = tx * ty * kilde[k11 + 3];
        const sum = w00 + w10 + w01 + w11; ut[o + 3] = sum;
        for (let c = 0; c < 3; c++) ut[o + c] = sum ? (kilde[k00 + c] * w00 + kilde[k10 + c] * w10 + kilde[k01 + c] * w01 + kilde[k11 + c] * w11) / sum : 0;
        continue;
      }
      for (let c = 0; c < 3; c++) ut[o + c] = (kilde[k00 + c] * (1 - tx) + kilde[k10 + c] * tx) * (1 - ty) + (kilde[k01 + c] * (1 - tx) + kilde[k11 + c] * tx) * ty;
      ut[o + 3] = 255;
    }
  }
  return ut;
}

export const utmFra = ([lon, lat], sone) => geoTilUtm(lon, lat, sone);
// Fra UTM til piksel i bildet (piksel 0,0 er hjørnet øverst til venstre).
export const tilPiksel = (u) => (x, y) => [(x - u.xmin) / u.opplosning, (u.ymax - y) / u.opplosning];
// Ringene i en geometri (WGS84) som pikselkoordinater.
export function pikselRinger(geom, u) {
  const p = tilPiksel(u); const ring = (r) => r.map(([lon, lat]) => p(...geoTilUtm(lon, lat, u.sone)));
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates.map(ring)];
  if (geom.type === 'MultiPolygon') return geom.coordinates.map((pl) => pl.map(ring));
  if (geom.type === 'LineString') return [[ring(geom.coordinates)]];
  if (geom.type === 'MultiLineString') return [geom.coordinates.map(ring)];
  return [];
}

const tall = (v, d = 0) => Number(v).toLocaleString('nb-NO', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/ /g, ' ');
export const storrelseTekst = (u) => `${tall(u.bredde)} × ${tall(u.hoyde)} piksler · ${tall(u.meterBredde / 1000, 2)} × ${tall(u.meterHoyde / 1000, 2)} km · ${String(u.opplosning).replace('.', ',')} m per piksel`;

export function lesMeg(u, { navn, bakgrunn, bakgrunnNavn = null, kilder = [], innhold = [], ikkeMed = [], dato = new Date().toISOString().slice(0, 10), app = 'SkogIQ.ai' } = {}) {
  const b = BAKGRUNNER[bakgrunn];
  return [
    `Georeferert kartbilde fra ${app}`, '',
    `Laget: ${dato}`,
    `Koordinatsystem: EUREF89 / ETRS89 UTM sone ${u.sone}N (EPSG:${u.epsg})`,
    `Oppløsning: ${u.opplosning} m per piksel`,
    `Størrelse: ${u.bredde} x ${u.hoyde} piksler`,
    `Utsnitt (øst/nord): ${u.xmin.toFixed(2)} ${u.ymin.toFixed(2)} – ${u.xmax.toFixed(2)} ${u.ymax.toFixed(2)}`, '',
    'Filer:',
    `  ${navn}.jpg          bildet`,
    `  ${navn}.jgw          verdensfil (pikselstørrelse og plassering)`,
    `  ${navn}.prj          koordinatsystemet`,
    `  ${navn}.jpg.aux.xml  koordinatsystemet for GDAL og QGIS`, '',
    'Bruk: pakk ut alle filene i samme mappe og åpne jpg-fila i QGIS, ArcGIS eller et annet GIS-program.',
    'Bildet legger seg da på riktig sted. Filene må ha samme navn og ligge sammen.', '',
    `Bakgrunn: ${bakgrunnNavn || b?.navn || 'ingen'}${b?.kilde ? ` – ${b.kilde}` : ''}`,
    ...(innhold.length ? [`Kartlag: ${innhold.join(', ')}`] : []),
    ...(ikkeMed.length ? [`Ikke med (tjenesten tillater ikke bruk i bilde, eller svarte ikke): ${ikkeMed.join(', ')}`] : []),
    ...(kilder.length ? [`Kilder: ${kilder.join(' · ')}`] : []),
    '',
  ].join('\r\n');
}

// Filnavn uten tegn som skaper trøbbel i GIS-programmer.
export const trygtNavn = (s) => String(s || 'kartbilde').normalize('NFKD').replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'kartbilde';
