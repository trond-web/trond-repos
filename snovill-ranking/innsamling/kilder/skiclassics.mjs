// Ski Classics (skiclassics.com): Pro Tour (SC World Championship) og Challengers.
// Dekker de store langløpene ute i verden (Marcialonga, Jizerská, La Diagonela, König Ludwig Lauf ...).
// Løper-ID-en hos Ski Classics er FIS-koden, som også EQ Timing oppgir. Dermed kan løpere kobles sikkert.
import { hent, avkodHtml, tidTilTideler, logg, NETTLESER } from "../felles.mjs";

const ROT = "https://skiclassics.com";
const AJAX = `${ROT}/wp-admin/admin-ajax.php`;
// Ski Classics kalte Pro Tour "pro-tour" fram til desember 2026, nå "world-championship"
export const SERIER = { "world-championship": "pro", challengers: "challengers" };

const MANEDER = { JANUARY: 1, FEBRUARY: 2, MARCH: 3, APRIL: 4, MAY: 5, JUNE: 6, JULY: 7, AUGUST: 8, SEPTEMBER: 9, OCTOBER: 10, NOVEMBER: 11, DECEMBER: 12 };

async function ajax(data) {
  const body = new URLSearchParams({ action: "filter_result" });
  for (const [k, v] of Object.entries(data)) if (k !== "agent") body.set(`data[${k}]`, v);
  body.set("agent", data.agent);
  return hent(AJAX, { metode: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
}

async function side(raceId) {
  return hent(`${ROT}/results/?race_id=${raceId}`, { tekst: true });
}

export async function finnLop({ til }) {
  const sesong = til.slice(0, 4); // Ski Classics nummererer sesongen etter vinteråret
  const ut = [];
  for (const [serie, kort] of Object.entries(SERIER)) {
    // Med kjønn i forespørselen svarer Ski Classics med løpslisten (herrenes løps-ID-er; damene hentes fra
    // herreløpets side). Uten kjønn kommer en tom liste.
    const svar = await ajax({ season: sesong, series: serie, gender: "M", agent: "series" });
    for (const m of String(svar?.html ?? "").matchAll(/data-post-id="(\d+)" value="(\d+)"[^>]*>([^<]+)</g)) {
      ut.push({ id: `sc-${m[2]}`, kilde: "skiclassics", serie: kort, scSerie: serie, sesong, postId: m[1], raceId: m[2], navn: avkodHtml(m[3]) });
    }
  }
  logg(`Ski Classics: ${ut.length} løp`);
  return ut;
}

function lesListe(html) {
  const rader = [];
  for (const m of html.matchAll(/<div class="result-list-item rank-\d+">([\s\S]*?)<span class="cntr[^"]*time-diff/g)) {
    const bit = m[1];
    const plass = bit.match(/<span class="rank">(\d+)<\/span>/)?.[1];
    const tid = tidTilTideler(bit.match(/<span class="time">([^<]+)<\/span>/)?.[1]);
    if (!plass || !tid) continue;
    const fis = bit.match(/\/skiers\/(\d+)/)?.[1] ?? null;
    const navn = avkodHtml(bit.match(/<span class="name">([\s\S]*?)<\/span>/)?.[1] ?? "");
    const nasjon = bit.match(/class="flag"[^>]*alt="([A-Z]{3})"/)?.[1] ?? null;
    const lag = avkodHtml(bit.match(/<span class="team">([\s\S]*?)<\/span>/)?.[1] ?? "");
    if (navn) rader.push([navn, lag, nasjon, tid, null, null, fis, null]);
  }
  return rader.sort((a, b) => a[3] - b[3]);
}

function lesDato(html) {
  const m = html.match(/\b(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER) (\d{1,2}) (\d{4})\b/);
  if (!m) return null;
  return `${m[3]}-${String(MANEDER[m[1]]).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

export async function hentResultater(lop) {
  const herrer = await side(lop.raceId);
  if (!herrer) return null;
  const dato = lesDato(herrer);
  // Løpslisten hos Ski Classics har også egne ID-er for damenes resultatliste. Damene hentes
  // allerede fra herreløpets side, så en dameside hoppes over (ellers havner damene blant herrene).
  if (/\bWOMEN SPLIT TIMES\b/.test(herrer)) return { dato, kvinneside: true };
  const svar = await ajax({ season: lop.sesong, series: lop.scSerie, race_id: lop.raceId, race_post_id: lop.postId, gender: "W", agent: "gender" });
  const kvinneId = svar?.redirect && svar.redirect !== lop.raceId ? svar.redirect : null;
  const damer = kvinneId ? await side(kvinneId) : null;
  return {
    dato,
    url: `${ROT}/results/?race_id=${lop.raceId}`,
    res: { M: lesListe(herrer), K: damer ? lesListe(damer) : [] },
  };
}

// ---------- Kommende Pro Tour-renn og registrerte Pro Team-løpere ----------
// Ski Classics publiserer ikke startlister før rennene. Pro Team-løperne er registrert for hele
// sesongen og stiller i Pro Tour-rennene, så de brukes som antatt startliste.

const vent = (ms) => new Promise((r) => setTimeout(r, ms));

// Siden har en botsjekk ("Please wait while your request is being verified") ved mange kall
// Svarer siden fortsatt med botsjekk etter et nytt forsøk, gis det opp for resten av kjøringen
// (da brukes siste lagrede liste), i stedet for å vente lenge på hver side.
let blokkert = false;
export const erBlokkert = () => blokkert;

async function sideRolig(url) {
  if (blokkert) return null;
  for (let i = 0; i < 2; i++) {
    const html = await hent(url, { tekst: true });
    if (html && !/request is being verified/i.test(html)) return html;
    if (i === 0) await vent(20_000);
  }
  blokkert = true;
  logg("Ski Classics svarer med botsjekk – bruker siste lagrede data");
  return null;
}

function tekstAv(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " | ")
    .replace(/(\s*\|\s*)+/g, " | ");
}

const LAND = { china: "CHN", sweden: "SWE", norway: "NOR", finland: "FIN", italy: "ITA", austria: "AUT", switzerland: "SUI", germany: "GER", france: "FRA", "czech republic": "CZE", czechia: "CZE", usa: "USA", canada: "CAN", australia: "AUS", japan: "JPN", estonia: "EST", poland: "POL" };

// Én rennside hos Ski Classics (/events/<serie>/<renn>/): navn, dato, distanse, stil, sted og starttid (CET)
export async function lesRennside(url, serie = "challengers") {
  const html = await sideRolig(url);
  if (!html) return null;
  const t = tekstAv(html);
  const m = t.match(/BACK TO EVENTS \| ([^|]+) \| [A-Z]+, ([A-Z]+) (\d{1,2}) (\d{4})/);
  if (!m) return null;
  const dato = `${m[4]}-${String(MANEDER[m[2]]).padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  const km = Number(t.match(/DISTANCE \| (\d+(?:[.,]\d+)?)\s*KM/i)?.[1]?.replace(",", ".")) || null;
  const stil = t.match(/DISTANCE \| [^|]+\| (classic|skate|free)/i)?.[1]?.toLowerCase() ?? null;
  const sted = t.match(/PLACE \| ([^|]+) \| ([^|]+) \|/);
  // Starttid oppgis i CET (norsk tid om vinteren)
  const start = t.match(/START TIMES \| MEN: (\d{1,2}):(\d{2}) CET/i);
  const navn = avkodHtml(m[1])
    .split(" ")
    .map((o) => (/^(ITT|SC|XC|TT)$/.test(o) ? o : o.charAt(0) + o.slice(1).toLowerCase()))
    .join(" ");
  return {
    id: `sc-kommende-${url.split("/").at(-2)}`,
    kilde: "skiclassics",
    serie: serie === "world-championship" || serie === "pro-tour" ? "pro" : serie,
    navn,
    arrangement: navn,
    dato,
    km,
    stil,
    land: sted ? (LAND[sted[2].trim().toLowerCase()] ?? null) : null,
    sted: sted ? `${sted[1].trim()}, ${sted[2].trim()}` : null,
    start: start ? `${dato}T${start[1].padStart(2, "0")}:${start[2]}` : null,
    tidssone: start ? "Europe/Oslo" : null,
    url,
    nettside: url,
    arrangor: "Ski Classics",
  };
}

export async function finnKommende({ fra, til }) {
  const lenker = new Set();
  for (const side of [`${ROT}/events/?world-championship`, `${ROT}/live-center/`, `${ROT}/`]) {
    const html = await sideRolig(side);
    // Rennsidene ligger under /events/world-championship/ (tidligere /events/pro-tour/)
    for (const m of html?.matchAll(/href="(https:\/\/skiclassics\.com\/events\/(?:world-championship|pro-tour)\/[a-z0-9-]+\/)"/g) ?? []) lenker.add(m[1]);
  }
  const ut = [];
  for (const url of lenker) {
    const html = await sideRolig(url);
    if (!html) continue;
    const t = tekstAv(html);
    const m = t.match(/BACK TO EVENTS \| ([^|]+) \| [A-Z]+, ([A-Z]+) (\d{1,2}) (\d{4})/);
    if (!m) continue;
    const dato = `${m[4]}-${String(MANEDER[m[2]]).padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    if (dato < fra || dato > til) continue;
    // Grand Finale er bare for kvalifiserte løpere, så Pro Team-listen blir feil der
    if (/grand finale/i.test(m[1])) continue;
    const km = Number(t.match(/DISTANCE \| (\d+(?:[.,]\d+)?)\s*KM/i)?.[1]?.replace(",", ".")) || null;
    const sted = t.match(/PLACE \| ([^|]+) \| ([^|]+) \|/);
    // "BAD GASTEIN ITT" -> "Bad Gastein ITT" (forkortelser beholdes)
    const navn = avkodHtml(m[1])
      .split(" ")
      .map((o) => (/^(ITT|SC|XC|TT)$/.test(o) ? o : o.charAt(0) + o.slice(1).toLowerCase()))
      .join(" ");
    ut.push({ id: `sc-kommende-${url.split("/").at(-2)}`, kilde: "skiclassics", serie: "pro", navn, arrangement: navn, dato, km, land: null, sted: sted ? `${sted[1].trim()}, ${sted[2].trim()}` : null, url, nettside: url, arrangor: "Ski Classics" });
  }
  return ut.sort((a, b) => a.dato.localeCompare(b.dato));
}

// Alle løpere på Pro Teams denne sesongen: { M: [rad...], K: [rad...] }. kjonnLager: { fis: "M"|"K" } (oppdateres)
export async function hentProTeamLopere(kjonnLager = {}) {
  const oversikt = await sideRolig(`${ROT}/pro-teams/`);
  const lag = [...new Set([...(oversikt ?? "").matchAll(/href="(https:\/\/skiclassics\.com\/pro-teams\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))];
  const lopere = new Map();
  const lagsider = new Map();
  for (const url of lag) {
    const html = await sideRolig(url);
    if (!html) continue;
    const lagnavn = avkodHtml(html.match(/<title>([^<]+?)\s*(?:&ndash;|–|-)\s*Ski Classics<\/title>/)?.[1] ?? "");
    const logo = html.match(/team-logo-field"><img[^>]*src="([^"]+)"/)?.[1] ?? null;
    const del = html.split("PRO TEAM ATHLETES")[1] ?? "";
    for (const m of del.matchAll(/href="https:\/\/skiclassics\.com\/skiers\/(\d+)\/?"[\s\S]*?<h3>([\s\S]*?)<\/h3>[\s\S]*?class="flag"[^>]*alt="([A-Z]{3})"/g)) {
      if (!lopere.has(m[1])) lopere.set(m[1], { fis: m[1], navn: avkodHtml(m[2]), nasjon: m[3], lag: lagnavn });
      lagsider.set(lagnavn, { url, logo });
    }
    await vent(1500);
  }
  // Mangler noen lag fordi Ski Classics stengte underveis, er listen ufullstendig: bruk forrige liste
  if (blokkert || lopere.size === 0) return { M: [], K: [], lag: [] };
  // Kjønn står på løpersiden (lenke til rankingen for M eller W). Hentes én gang per løper.
  for (const l of lopere.values()) {
    if (!kjonnLager[l.fis]) {
      const html = await sideRolig(`${ROT}/skiers/${l.fis}/`);
      const g = html?.match(/ranking\/\?gender=([MW])/)?.[1];
      if (g) kjonnLager[l.fis] = g === "W" ? "K" : "M";
      await vent(1500);
    }
  }
  const res = { M: [], K: [], lag: [...lagsider].map(([navn, { url, logo }]) => ({ navn, url, logo, kode: url.split("/").at(-2).toUpperCase() })) };
  for (const l of lopere.values()) {
    const kj = kjonnLager[l.fis];
    if (kj) res[kj].push([l.navn, l.lag, l.nasjon, 0, null, null, l.fis, null]);
  }
  return res;
}

// Offisiell sammenlagtstilling i Pro Team-konkurransen for en sesong (Ski Classics nummererer etter vinteråret)
export async function hentLagstilling(sesongAr) {
  const html = await sideRolig(`${ROT}/results/standings/?season=${sesongAr}&comp=2825&gender=all&nation=all`);
  if (!html) return [];
  const ut = [];
  for (const m of html.matchAll(/<div class="result-list-item[^"]*">([\s\S]*?)<\/div>/g)) {
    const celler = avkodHtml(m[1].replace(/<[^>]+>/g, " | ")).split("|").map((c) => c.trim()).filter(Boolean);
    if (celler.length >= 4 && /^\d+$/.test(celler[0]) && /^\d+$/.test(celler.at(-1))) {
      ut.push({ plass: Number(celler[0]), navn: celler[1], kode: celler[2], poeng: Number(celler.at(-1)) });
    }
  }
  return ut;
}

// Laster ned lagenes logoer til mappe/<KODE>.<filtype>. Allerede nedlastede logoer (samme adresse) hentes ikke
// på nytt. Returnerer { KODE: filnavn } for lagene som har logo.
export async function hentLaglogoer(lag, mappe) {
  const { mkdir, readFile, writeFile } = await import("node:fs/promises");
  const pathMod = await import("node:path");
  await mkdir(mappe, { recursive: true });
  const kildeFil = pathMod.join(mappe, "kilder.json");
  let kilder = {};
  try {
    kilder = JSON.parse(await readFile(kildeFil, "utf8"));
  } catch {}
  const ut = {};
  for (const l of lag) {
    if (!l.logo || !l.kode) continue;
    const filtype = (l.logo.match(/\.(png|jpe?g|webp|svg|gif)(?:\?|$)/i)?.[1] ?? "png").toLowerCase().replace("jpeg", "jpg");
    const fil = `${l.kode}.${filtype}`;
    if (kilder[l.kode]?.logo === l.logo && kilder[l.kode]?.fil === fil) {
      ut[l.kode] = fil;
      continue;
    }
    try {
      const svar = await fetch(l.logo, { headers: { "User-Agent": NETTLESER }, signal: AbortSignal.timeout(30_000) });
      const type = svar.headers.get("content-type") ?? "";
      if (!svar.ok || !type.startsWith("image/")) throw new Error(`HTTP ${svar.status} ${type}`);
      await writeFile(pathMod.join(mappe, fil), Buffer.from(await svar.arrayBuffer()));
      kilder[l.kode] = { logo: l.logo, fil };
      ut[l.kode] = fil;
      await vent(500);
    } catch (feil) {
      if (kilder[l.kode]?.fil) ut[l.kode] = kilder[l.kode].fil; // behold forrige logo
      logg(`  feil: logo for ${l.navn}: ${feil.message}`);
    }
  }
  await writeFile(kildeFil, JSON.stringify(kilder));
  return ut;
}
