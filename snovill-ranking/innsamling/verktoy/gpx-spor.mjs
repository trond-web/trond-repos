// Gjør en GPX-fil for et renn om til et lite spor for rennsiden (kart, høydeprofil og avspilling av rennet).
// Bruk: node innsamling/verktoy/gpx-spor.mjs <fil.gpx> <løps-id> [offisiell km]
// Skriver innsamling/spor/<løps-id>.json; innsamlingen publiserer den som data/spor/<løps-id>.json.
// Avstanden skaleres til den offisielle distansen (GPS-sporet er sjelden helt likt), og høyden glattes litt
// før stigningen regnes (ellers teller GPS-støy som høydemeter).
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [fil, id, kmArg] = process.argv.slice(2);
if (!fil || !id) {
  console.error("Bruk: node innsamling/verktoy/gpx-spor.mjs <fil.gpx> <løps-id> [offisiell km]");
  process.exit(1);
}
const xml = await readFile(fil, "utf8");
const navn = xml.match(/<name>([^<]*)<\/name>/)?.[1]?.trim() ?? id;
const pkt = [...xml.matchAll(/<trkpt[^>]*lat="([-\d.]+)"[^>]*lon="([-\d.]+)"[^>]*>([\s\S]*?)<\/trkpt>/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3].match(/<ele>([-\d.]+)<\/ele>/)?.[1] ?? NaN)]);
if (pkt.length < 2) throw new Error("Fant ingen sporpunkter");
const R = 6371008.8, rad = Math.PI / 180;
const avstand = (a, b) => {
  const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const m = [0];
for (let i = 1; i < pkt.length; i++) m.push(m[i - 1] + avstand(pkt[i - 1], pkt[i]));
const gpsKm = m.at(-1) / 1000;
const km = Number(kmArg) || Math.round(gpsKm * 10) / 10;
const skala = km / gpsKm;
// Glatt høyde: snitt over ±100 m
const glatt = pkt.map((_, i) => {
  let s = 0, n = 0;
  for (let j = i; j >= 0 && m[i] - m[j] <= 100; j--) if (Number.isFinite(pkt[j][2])) (s += pkt[j][2]), n++;
  for (let j = i + 1; j < pkt.length && m[j] - m[i] <= 100; j++) if (Number.isFinite(pkt[j][2])) (s += pkt[j][2]), n++;
  return n ? s / n : pkt[i][2];
});
let opp = 0, ned = 0;
for (let i = 1; i < glatt.length; i++) {
  const d = glatt[i] - glatt[i - 1];
  if (d > 0) opp += d;
  else ned -= d;
}
// Tynn ut til ett punkt per ~25 m (nok for kart og profil)
const ut = [];
let sist = -Infinity;
pkt.forEach((p, i) => {
  if (m[i] - sist >= 25 || i === pkt.length - 1) {
    ut.push([Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5, Math.round(glatt[i] * 10) / 10, Math.round((m[i] / 1000) * skala * 1000) / 1000]);
    sist = m[i];
  }
});
const hoyder = ut.map((p) => p[2]);
const spor = {
  id, navn, km, gpsKm: Math.round(gpsKm * 100) / 100,
  stigning: Math.round(opp), fall: Math.round(ned),
  hoyest: Math.round(Math.max(...hoyder)), lavest: Math.round(Math.min(...hoyder)),
  felter: ["lat", "lon", "høyde (m)", "km"], punkter: ut,
};
const HER = path.dirname(fileURLToPath(import.meta.url));
await mkdir(path.join(HER, "..", "spor"), { recursive: true });
const utFil = path.join(HER, "..", "spor", `${id}.json`);
await writeFile(utFil, JSON.stringify(spor));
console.log(`${navn}: ${spor.punkter.length} punkter, GPS ${spor.gpsKm} km → ${km} km, +${spor.stigning} m / −${spor.fall} m, ${spor.lavest}–${spor.hoyest} moh. → ${utFil}`);
