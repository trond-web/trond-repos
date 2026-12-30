// Bjerke IL Speakertjeneste: statiske filer, mellomlagret innhenting fra EQ Timing og live-strøm (SSE) til nettleserne.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { hentRennliste, hentRenn, naaLokal, rennStatus } from "./lib/eq.mjs";
import { Kanal } from "./lib/kanal.mjs";
import * as apent from "./lib/apent.mjs";
import { klargjor } from "./public/modell.js";
import { Hub } from "./lib/hub.mjs";
import { Historikk } from "./lib/historikk.mjs";

const HER = fileURLToPath(new URL(".", import.meta.url));
const OFFENTLIG = join(HER, "public");
const PORT = Number(process.env.PORT) || 3000;
const DATA = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || join(HER, "data");
const pakk = promisify(gzip);
const hub = new Hub();
const historikk = new Historikk(join(DATA, "historikk.json"));

// ---------- Mellomlager: samtidige kall deler ett oppslag, og feil hos EQ gir forrige svar ----------
const lager = new Map();
async function mellomlagret(nokkel, levetid, lag) {
  const f = lager.get(nokkel);
  if (f?.verdi !== undefined && Date.now() - f.tid < levetid) return f.verdi;
  if (f?.lover) return f.lover;
  const lover = lag().then(
    (verdi) => { lager.delete(nokkel); lager.set(nokkel, { verdi, tid: Date.now() }); return verdi; },
    (feil) => {
      if (f?.verdi !== undefined) { lager.set(nokkel, { verdi: f.verdi, tid: Date.now() - levetid + 10_000 }); return f.verdi; }
      lager.delete(nokkel);
      throw feil;
    });
  lager.set(nokkel, { ...f, lover });
  // Behold bare de sist brukte rennene
  const renn = [...lager.keys()].filter((k) => k.startsWith("renn-") && !lager.get(k).lover);
  for (const k of renn.slice(0, Math.max(0, renn.length - 8))) lager.delete(k);
  return lover;
}
async function rennliste() {
  const liste = await mellomlagret("liste", 120_000, () => hentRennliste());
  const naa = naaLokal();
  return liste.map((r) => ({ ...r, status: rennStatus(r, naa) }));
}
async function renn(id) {
  const r = (await rennliste()).find((x) => x.id === id);
  if (!r) return null;
  const m = kanaler.get(id)?.modell() ?? await mellomlagret(`renn-${id}`, r.status === "ferdig" ? 900_000 : r.status === "pagar" ? 8000 : 60_000, () => hentRenn(id));
  const ut = { ...m, status: r.status, naa: naaLokal(m.tidssone) };
  return { ...ut, direkte: kanDirekte(ut) };
}

// ---------- Live: én kanal per renn, uansett hvor mange som ser på ----------
const kanaler = new Map();
const MAKS_STROMMER = 1000;
let strommer = 0;
function apneStrom(req, res) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
  res.write("retry: 1000\n\n");
  req.socket.setNoDelay(true);
  strommer++;
  req.on("close", () => { strommer--; });
  return (type, data) => {
    // En seer som ikke henger med, kobles fra og får alt på nytt når den kobler til igjen
    if (res.writableLength > 20_000_000) return res.destroy();
    res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
  };
}
function koblePa(m, req, lytter) {
  let k = kanaler.get(m.id);
  if (!k) kanaler.set(m.id, (k = new Kanal(m, hub).start()));
  k.lyttere.add(lytter);
  req.on("close", () => {
    k.lyttere.delete(lytter);
    // Vent litt før kanalen legges ned, så en omlasting ikke river alt
    setTimeout(() => { if (k.lyttere.size === 0 && kanaler.get(m.id) === k) { kanaler.delete(m.id); k.stopp(); } }, 15_000);
  });
  return k;
}
const kanDirekte = (m) => m.status === "pagar" || (m.status === "kommende" && m.dato === new Date(m.naa).toISOString().slice(0, 10));

async function strom(req, res, id) {
  const m = await renn(id);
  if (!m) return json(req, res, { feil: "Fant ikke rennet" }, 404);
  if (!kanDirekte(m)) return json(req, res, { feil: "Rennet pågår ikke" }, 409);
  if (strommer >= MAKS_STROMMER) return json(req, res, { feil: "For mange som ser på" }, 503);
  if (req.destroyed) return;
  const send = apneStrom(req, res);
  const k = koblePa(m, req, send);
  send("puls", k.puls());
  for (const s of k.skiver.values()) send("skive", JSON.parse(s));
}
async function apenStrom(req, res, id, valg) {
  const m = await renn(id);
  if (!m) return json(req, res, { feil: "Fant ikke rennet" }, 404);
  const somReprise = valg.get("reprise") === "1";
  if (somReprise ? !m.pass.length : !kanDirekte(m)) return json(req, res, { feil: somReprise ? "Rennet har ingen passeringer å spille av" : "Rennet pågår ikke. Bruk ?reprise=1 for å teste med et ferdig renn." }, 409);
  if (strommer >= MAKS_STROMMER) return json(req, res, { feil: "For mange som ser på" }, 503);
  if (req.destroyed) return;
  const send = apneStrom(req, res);
  if (somReprise) {
    const fart = Math.min(60, Math.max(1, Number(valg.get("fart")) || 1));
    const fra = /^\d\d:\d\d(:\d\d)?$/.test(valg.get("fra") ?? "") ? valg.get("fra").padEnd(8, ":00") : null;
    return req.on("close", apent.reprise(m, { fart, fra }, send));
  }
  let k;
  k = koblePa(m, req, (type, data) => { for (const h of apent.hendelser(k, type, data)) send(...h); });
  send("oversikt", apent.oversikt(k.r, { status: m.status, skiver: [...k.skiver.values()].map((s) => JSON.parse(s)) }));
  send("puls", { tid: new Date().toISOString(), push: k.push });
}

// Åpent for alle nettsider: bare lesing av data som allerede er offentlige, uten innlogging eller informasjonskapsler
async function apentApi(req, res, sti, valg) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (sti === "/api/v1/tid") return json(req, res, { tid: new Date().toISOString(), utc: Date.now() });
  if (sti === "/api/v1/renn") return json(req, res, { renn: (await rennliste()).map((r) => ({ id: r.id, navn: r.navn, dato: r.dato, sted: r.sted, arrangor: r.arrangor, status: r.status })) });
  const [, id, del] = sti.match(/^\/api\/v1\/renn\/(\d{1,9})(?:\/(strom|maling))?$/) ?? [];
  if (!id) return json(req, res, { feil: "Ukjent adresse" }, 404);
  if (del === "strom") return apenStrom(req, res, Number(id), valg);
  const k = kanaler.get(Number(id));
  if (del === "maling") return json(req, res, k ? k.maling() : { feil: "Ingen ser på rennet direkte nå" }, k ? 200 : 404);
  const m = await renn(Number(id));
  if (!m) return json(req, res, { feil: "Fant ikke rennet" }, 404);
  return json(req, res, apent.oversikt(k?.r ?? klargjor(m), { status: m.status, skiver: [...(k?.skiver.values() ?? [])].map((s) => JSON.parse(s)) }));
}

// ---------- HTTP ----------
const TYPER = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
async function send(req, res, kode, type, kropp, ekstra = {}) {
  const hoder = { "Content-Type": type, "Cache-Control": "no-cache", ...ekstra };
  if (/\bgzip\b/.test(req.headers["accept-encoding"] ?? "") && kropp.length > 1000) { kropp = await pakk(kropp); hoder["Content-Encoding"] = "gzip"; }
  res.writeHead(kode, hoder).end(kropp);
}
const json = (req, res, data, kode = 200) => send(req, res, kode, "application/json; charset=utf-8", JSON.stringify(data));
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-src https:; media-src https:; object-src 'none'; base-uri 'none'";

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  try {
    if (req.method !== "GET" && req.method !== "HEAD") return json(req, res, { feil: "Bare lesing" }, 405);
    const adresse = new URL(req.url, "http://x");
    const sti = decodeURIComponent(adresse.pathname);
    if (sti === "/healthz") return json(req, res, { ok: true });
    if (sti.startsWith("/api/v1/")) return await apentApi(req, res, sti, adresse.searchParams);
    if (sti === "/api/renn") return json(req, res, { naa: naaLokal(), renn: await rennliste() });
    let m = sti.match(/^\/api\/renn\/(\d{1,9})$/);
    if (m) { const r = await renn(Number(m[1])); return json(req, res, r ?? { feil: "Fant ikke rennet" }, r ? 200 : 404); }
    m = sti.match(/^\/api\/renn\/(\d{1,9})\/strom$/);
    if (m) return await strom(req, res, Number(m[1]));
    m = sti.match(/^\/api\/renn\/(\d{1,9})\/historikk$/);
    if (m) { const r = await renn(Number(m[1])); return json(req, res, r ? historikk.forRenn(r) : { feil: "Fant ikke rennet" }, r ? 200 : 404); }
    m = sti.match(/^\/api\/utover\/(\d{1,12})$/);
    if (m) return json(req, res, historikk.hentUtover(Number(m[1])));
    if (sti.startsWith("/api/")) return json(req, res, { feil: "Ukjent adresse" }, 404);
    const fil = normalize(join(OFFENTLIG, sti === "/" ? "index.html" : sti));
    if (!fil.startsWith(OFFENTLIG)) return json(req, res, { feil: "Ukjent adresse" }, 404);
    const innhold = await readFile(fil).catch(() => null);
    if (!innhold) return send(req, res, 404, "text/plain; charset=utf-8", "Fant ikke siden");
    return await send(req, res, 200, TYPER[extname(fil)] ?? "application/octet-stream", innhold, { "Content-Security-Policy": CSP });
  } catch (feil) {
    console.error(req.url, feil.message);
    if (!res.headersSent) json(req, res, { feil: "Får ikke kontakt med EQ Timing akkurat nå" }, 502); else res.end();
  }
});
server.listen(PORT, () => console.log(`Bjerke IL Speakertjeneste på port ${PORT}`));
if (process.env.HISTORIKK !== "av") historikk.start(rennliste);
