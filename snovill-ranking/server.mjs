// Snøvill-ranking på Railway: statisk server som også henter nye resultater selv.
// Ingen avhengigheter utover Node sitt standardbibliotek (@resvg/resvg-js er valgfri, for delingsbildene).
//
//   PORT=8080 DATA_DIR=./.data node server.mjs
//
// - Appen (index.html, app.js ...) serveres fra denne mappen, rankingfilene fra DATA_DIR/ut/data og
//   delingssidene fra DATA_DIR/ut/renn.
// - Innsamlingen (innsamling/hent.mjs) kjøres ved oppstart og så på faste tidspunkter. Løpsresultatene lagres i
//   DATA_DIR/lager (et volum på Railway), så bare nye løp hentes. Resultatene i repoet (data/lop) er utgangspunktet.
// - Ny utgave bygges i en egen mappe og byttes inn når den er ferdig, så siden aldri viser en halvferdig ranking.
// - Til første innsamling er ferdig, sendes data og delingssider videre til GitHub Pages-utgaven.
import http from "node:http";
import { spawn } from "node:child_process";
import { cp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { gzip as gzipCb } from "node:zlib";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lagTilbakemelding } from "./tilbakemelding.mjs";

const gzip = promisify(gzipCb);
const ROT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROT, ".data"));
const LAGER = path.join(DATA_DIR, "lager");
const UT = path.join(DATA_DIR, "ut");
const PAGES = "https://trond-web.github.io/trond-repos/snovill-ranking";
const OFFENTLIG = process.env.SIDE_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}/` : `http://localhost:${PORT}/`);
const VERSJON = (process.env.RAILWAY_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 8);
// Innsamling (UTC): samme tidspunkter som GitHub Actions, og ved oppstart. INNSAMLING=av slår den av.
const TIDER = (process.env.INNSAMLING_TIDER || "02:17,05:17,10:17,13:17,16:47,19:17,22:17").split(",").map((t) => t.trim());
const MAKS_TID = 40 * 60 * 1000;

// Appfilene som publiseres (ikke innsamlingen, testene eller rådataene)
const APPFILER = new Set(["/index.html", "/app.js", "/seeding.js", "/nasjoner.js", "/grunnlag.js", "/vaer.js", "/endringer.js", "/style.css", "/icon.svg", "/icon-180.png", "/icon-192.png", "/icon-512.png", "/icon-maskert-512.png", "/manifest.webmanifest", "/sw.js"]);
const TYPER = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};
const KOMPRIMER = /^(text\/|application\/json|image\/svg)/;
const SIKKERHET = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
};

const logg = (...x) => console.log(new Date().toISOString(), ...x);
const tilbakemelding = lagTilbakemelding({ dataDir: DATA_DIR, sikkerhet: SIKKERHET, logg });

// ---------- Live-resultater ----------
// Hvert minutt hentes stillingen fra EQ Timing for renn som pågår (se innsamling/live.mjs). Den holdes i minnet
// og serveres på /live.json, også til GitHub Pages-utgaven (CORS). LIVE=av slår det av.
// LIVE_SIMULER="<id>|<lokal tid>" viser et ferdig renn som om klokka var <lokal tid> (til testing).
const LIVE_INTERVALL = 60_000;
const live = { oppdatert: null, renn: new Map(), kommende: null, kommendeTid: 0 };

async function lesKommende() {
  try {
    const fil = path.join(UT, "data", "kommende.json");
    const info = await stat(fil);
    if (info.mtimeMs !== live.kommendeTid) {
      live.kommende = JSON.parse(await readFile(fil, "utf8"));
      live.kommendeTid = info.mtimeMs;
    }
  } catch {}
  return live.kommende;
}

async function oppdaterLive() {
  if (live.kjorer) return; // forrige runde er ikke ferdig
  live.kjorer = true;
  try {
    const { aktiveRenn, hentLive } = await import("./innsamling/live.mjs");
    // Når et renn har startet, er det ikke lenger med i kommende.json etter neste innsamling. Den lagrede
    // prognosen (data/prognoser/<id>.json) har starttid og distanse, så de brukes også.
    const kommende = await lesKommende();
    const kandidater = new Map((kommende?.lop ?? []).map((l) => [l.id, l]));
    try {
      const iDag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
      const liste = JSON.parse(await readFile(path.join(UT, "data", "prognoser.json"), "utf8")).prognoser ?? [];
      for (const p of liste) {
        if (p.dato !== iDag || kandidater.has(p.id)) continue;
        const l = await readFile(path.join(UT, "data", "prognoser", `${p.id}.json`), "utf8").then(JSON.parse).catch(() => null);
        if (l?.start) kandidater.set(l.id, { id: l.id, navn: l.navn, dato: l.dato, start: l.start, km: l.km });
      }
    } catch {}
    let aktive = aktiveRenn({ lop: [...kandidater.values()] });
    let tilTid = null;
    if (process.env.LIVE_SIMULER) {
      const [id, tid] = process.env.LIVE_SIMULER.split("|");
      const l = await readFile(path.join(UT, "data", "prognoser", `${id}.json`), "utf8").then(JSON.parse).catch(() => null);
      aktive = l ? [{ ...l, start: l.start ?? `${l.dato}T10:00` }] : [];
      tilTid = tid;
    }
    const ider = new Set(aktive.map((l) => l.id));
    for (const id of [...live.renn.keys()]) if (!ider.has(id)) live.renn.delete(id);
    for (const l of aktive) {
      try {
        const stilling = await hentLive(l, { tilTid });
        // Prognosen (rankingen før start) følger med, så appen kan sammenligne uten å hente mer
        const prognose = await readFile(path.join(UT, "data", "prognoser", `${l.id}.json`), "utf8").then(JSON.parse).catch(() => null);
        if (prognose) stilling.prognose = { lagret: prognose.lagret, M: prognose.M ?? [], K: prognose.K ?? [] };
        live.renn.set(l.id, stilling);
        // Siste stilling lagres på volumet, så løpsutviklingen kan vises på rennsiden etterpå
        if (!tilTid && (stilling.M.rader.length || stilling.K.rader.length)) {
          await mkdir(path.join(LAGER, "live"), { recursive: true });
          const { prognose: _, ...lagre } = stilling;
          await writeFile(path.join(LAGER, "live", `${l.id}.json`), JSON.stringify(lagre));
        }
      } catch (feil) {
        logg(`Live ${l.navn}: ${feil.message}`);
      }
    }
    live.oppdatert = new Date().toISOString();
  } catch (feil) {
    logg("Live:", feil.message);
  } finally {
    live.kjorer = false;
  }
}
const status = { klar: false, sist: null, varighet: null, feil: null, kjorer: false, neste: null };

// ---------- Innsamling ----------

async function finnes(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function samleInn() {
  if (status.kjorer) return;
  status.kjorer = true;
  const start = Date.now();
  const ny = path.join(DATA_DIR, "ny");
  try {
    await mkdir(path.join(LAGER, "lop"), { recursive: true });
    // Resultatene i repoet er utgangspunktet (overskriver ikke det som er hentet senere)
    await cp(path.join(ROT, "data", "lop"), path.join(LAGER, "lop"), { recursive: true, force: false, errorOnExist: false });
    await rm(ny, { recursive: true, force: true });
    await mkdir(ny, { recursive: true });
    const args = [path.join(ROT, "innsamling", "hent.mjs"), "--data", LAGER, "--ut", path.join(ny, "data"), "--sider", path.join(ny, "renn")];
    const kode = await new Promise((ok) => {
      const barn = spawn(process.execPath, args, { env: { ...process.env, SIDE_URL: OFFENTLIG, RESVG_DIR: ROT, NODE_USE_ENV_PROXY: "1" }, stdio: ["ignore", "inherit", "inherit"] });
      const vakt = setTimeout(() => barn.kill("SIGTERM"), MAKS_TID);
      barn.on("exit", (k) => {
        clearTimeout(vakt);
        ok(k);
      });
      barn.on("error", () => ok(-1));
    });
    if (kode !== 0) throw new Error(`innsamlingen avsluttet med kode ${kode}`);
    if (!(await finnes(path.join(ny, "data", "kommende.json")))) throw new Error("innsamlingen laget ingen kommende.json");
    // Bytt inn den nye utgaven
    const gammel = path.join(DATA_DIR, "gammel");
    await rm(gammel, { recursive: true, force: true });
    if (await finnes(UT)) await rename(UT, gammel);
    await rename(ny, UT);
    await rm(gammel, { recursive: true, force: true });
    hurtig.clear();
    status.klar = true;
    status.sist = new Date().toISOString();
    status.feil = null;
    logg(`Innsamling ferdig på ${Math.round((Date.now() - start) / 1000)} s`);
  } catch (feil) {
    status.feil = feil.message;
    logg(`Innsamling feilet: ${feil.message} (forrige utgave beholdes)`);
  } finally {
    status.varighet = Math.round((Date.now() - start) / 1000);
    status.kjorer = false;
  }
}

function nesteKjoring(fra = new Date()) {
  const kandidater = [];
  for (const dag of [0, 1]) {
    for (const t of TIDER) {
      const [h, m] = t.split(":").map(Number);
      const d = new Date(Date.UTC(fra.getUTCFullYear(), fra.getUTCMonth(), fra.getUTCDate() + dag, h, m));
      if (d > fra) kandidater.push(d);
    }
  }
  return kandidater.sort((a, b) => a - b)[0];
}

function planlegg() {
  const neste = nesteKjoring();
  status.neste = neste.toISOString();
  setTimeout(async () => {
    await samleInn();
    planlegg();
  }, neste - Date.now());
}

// ---------- Server ----------

const hurtig = new Map(); // fil -> { mtime, etag, raa, gz, type }

async function lesFil(fil) {
  const info = await stat(fil);
  if (!info.isFile()) return null;
  const type = TYPER[path.extname(fil).toLowerCase()] ?? "application/octet-stream";
  const h = hurtig.get(fil);
  if (h && h.mtime === info.mtimeMs) return h;
  let raa = await readFile(fil);
  if (fil === path.join(ROT, "index.html")) {
    // Versjonsnummer på kode og stil, så nettlesere ikke blander ny HTML med gammel app.js
    raa = Buffer.from(raa.toString("utf8").replace(/(app|seeding|nasjoner|grunnlag|vaer|endringer)\.js"/g, `$1.js?v=${VERSJON}"`).replace(/style\.css"/g, `style.css?v=${VERSJON}"`));
  }
  const ny = { mtime: info.mtimeMs, etag: `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}-${VERSJON}"`, raa, gz: KOMPRIMER.test(type) && raa.length > 1024 ? await gzip(raa) : null, type };
  if (raa.length < 8 * 1024 * 1024) hurtig.set(fil, ny);
  return ny;
}

function finnFil(sti) {
  if (sti === "/" || sti === "") return path.join(ROT, "index.html");
  if (APPFILER.has(sti)) return path.join(ROT, sti);
  if (sti.startsWith("/data/")) return path.join(UT, sti);
  if (sti === "/renn" || sti.startsWith("/renn/")) return path.join(UT, sti.endsWith("/") ? `${sti}index.html` : sti);
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    let sti = decodeURIComponent(url.pathname);
    if (sti.includes("..") || sti.includes("\0")) return svar(res, 400, "Ugyldig adresse");
    // Tilbakemeldinger (åpen innsending) og adminsiden med innlogging
    if (sti === "/api/tilbakemelding") return await tilbakemelding.sendInn(req, res);
    if (sti === "/admin" || sti.startsWith("/admin/")) return await tilbakemelding.admin(req, res, sti);
    if (req.method !== "GET" && req.method !== "HEAD") return svar(res, 405, "Ikke tillatt");
    if (sti === "/healthz") return svar(res, 200, "ok");
    // Filliste for speilingen til GitHub Pages (innsamling/speil.mjs), så bare Railway henter fra kildene
    if (sti === "/filer.json") {
      if (!status.klar) return svar(res, 503, "Ingen ferdig innsamling ennå");
      const filer = [];
      const gaa = async (mappe, rel) => {
        for (const e of await readdir(mappe, { withFileTypes: true })) {
          if (e.isDirectory()) await gaa(path.join(mappe, e.name), `${rel}${e.name}/`);
          else filer.push(`${rel}${e.name}`);
        }
      };
      await gaa(UT, "");
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SIKKERHET });
      return res.end(JSON.stringify({ sist: status.sist, versjon: VERSJON, filer }));
    }
    if (sti === "/live.json") {
      const kropp = Buffer.from(JSON.stringify({ oppdatert: live.oppdatert, intervall: LIVE_INTERVALL / 1000, renn: [...live.renn.values()] }));
      const brukGz = kropp.length > 1024 && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
      const ut = brukGz ? await gzip(kropp) : kropp;
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", Vary: "Accept-Encoding", ...(brukGz ? { "Content-Encoding": "gzip" } : {}), ...SIKKERHET });
      return res.end(req.method === "HEAD" ? undefined : ut);
    }
    if (sti === "/status.json") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SIKKERHET });
      return res.end(JSON.stringify({ ...status, versjon: VERSJON }));
    }
    // Gamle GitHub Pages-stier
    if (sti.startsWith("/snovill-ranking/")) return videre(res, sti.slice("/snovill-ranking".length) + url.search);
    // Delingsside per løper i et renn: /renn/<renn>/<løper>/ og .../bilde.png (lages ved behov)
    const lm = /^\/renn\/([a-z0-9-]+)\/([a-z0-9-]+)(\/|\/bilde\.png|\/story\.png)?$/.exec(sti);
    if (lm && status.klar && !(await finnes(path.join(UT, "renn", lm[1], lm[2])))) {
      if (!lm[3]) return videre(res, `${sti}/${url.search}`);
      return loperside(req, res, lm[1], lm[2], lm[3] === "/bilde.png" ? "bilde" : lm[3] === "/story.png" ? "story" : null);
    }
    // Mappeadresse uten skråstrek: /renn/xyz -> /renn/xyz/
    if (/^\/renn(\/[^/.]+)?$/.test(sti)) return videre(res, `${sti}/${url.search}`);
    // Til første innsamling er ferdig: data og delingssider fra GitHub Pages
    if (!status.klar && (sti.startsWith("/data/") || sti.startsWith("/renn"))) return videre(res, PAGES + sti + url.search);

    const fil = finnFil(sti);
    if (!fil) return svar(res, 404, "Fant ikke siden");
    let f;
    try {
      f = await lesFil(fil);
    } catch {
      f = null;
    }
    if (!f) return svar(res, 404, "Fant ikke siden");
    const hoder = {
      "Content-Type": f.type,
      ETag: f.etag,
      // Data og sider endres ved hver innsamling; kode og ikoner har versjonsnummer
      "Cache-Control": /\.(html|json|webmanifest)$|sw\.js$/.test(fil) ? "no-cache" : url.searchParams.has("v") ? "public, max-age=31536000, immutable" : "public, max-age=3600",
      Vary: "Accept-Encoding",
      ...SIKKERHET,
    };
    if (req.headers["if-none-match"] === f.etag) {
      res.writeHead(304, hoder);
      return res.end();
    }
    const brukGz = f.gz && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
    const kropp = brukGz ? f.gz : f.raa;
    res.writeHead(200, { ...hoder, ...(brukGz ? { "Content-Encoding": "gzip" } : {}), "Content-Length": kropp.length });
    res.end(req.method === "HEAD" ? undefined : kropp);
  } catch (feil) {
    logg("Feil:", feil.message);
    if (!res.headersSent) svar(res, 500, "Noe gikk galt");
  }
});

const rennData = new Map(); // adresse -> { mtime, data }
async function loperside(req, res, adresse, slug, bilde) {
  const fil = path.join(UT, "data", "resultater", `${adresse}.json`);
  let info;
  try {
    info = await stat(fil);
  } catch {
    return svar(res, 404, "Fant ikke rennet");
  }
  let lagret = rennData.get(adresse);
  if (!lagret || lagret.mtime !== info.mtimeMs) {
    lagret = { mtime: info.mtimeMs, data: JSON.parse(await readFile(fil, "utf8")) };
    rennData.set(adresse, lagret);
  }
  const { finnLoper, loperHtml, loperBilde } = await import("./innsamling/loperside.mjs");
  const treff = finnLoper(lagret.data, slug);
  if (!treff) return svar(res, 404, "Fant ikke løperen i dette rennet");
  const url = `${OFFENTLIG}renn/${adresse}/${slug}/`;
  if (bilde) {
    const png = await loperBilde(lagret.data, treff.kj, treff.x, `${adresse}/${slug}/${info.mtimeMs}`, () => readFile(path.join(ROT, "icon.svg"), "utf8"), bilde === "story");
    if (!png) return videre(res, `${OFFENTLIG}icon-512.png`);
    // Appen på GitHub Pages henter storybildet herfra for å dele det
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*", "Content-Length": png.length, ...SIKKERHET });
    return res.end(req.method === "HEAD" ? undefined : png);
  }
  const html = Buffer.from(loperHtml(lagret.data, treff.kj, treff.x, { url, bildeUrl: `${url}bilde.png?v=${Math.round(info.mtimeMs).toString(36)}`, hovedUrl: OFFENTLIG }));
  const brukGz = /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
  const kropp = brukGz ? await gzip(html) : html;
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", Vary: "Accept-Encoding", ...(brukGz ? { "Content-Encoding": "gzip" } : {}), "Content-Length": kropp.length, ...SIKKERHET });
  res.end(req.method === "HEAD" ? undefined : kropp);
}

function svar(res, kode, tekst) {
  res.writeHead(kode, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...SIKKERHET });
  res.end(tekst);
}

function videre(res, til) {
  res.writeHead(302, { Location: til, "Cache-Control": "no-store", ...SIKKERHET });
  res.end();
}

server.listen(PORT, async () => {
  logg(`Snøvill-ranking på port ${PORT}, data i ${DATA_DIR}, offentlig adresse ${OFFENTLIG}`);
  // Forrige utgave fra volumet kan vises med en gang
  try {
    const info = await stat(path.join(UT, "data", "kommende.json"));
    status.klar = true;
    status.sist = new Date(info.mtimeMs).toISOString(); // tidspunktet for forrige utgave, til ny innsamling er ferdig
  } catch {}
  if (process.env.LIVE !== "av") {
    oppdaterLive();
    setInterval(oppdaterLive, LIVE_INTERVALL);
  }
  if (process.env.INNSAMLING === "av") return;
  samleInn().then(planlegg);
});
