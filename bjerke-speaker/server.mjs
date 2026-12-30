// Bjerke IL Speakertjeneste: statiske filer, mellomlagret innhenting fra EQ Timing og live-strøm (SSE) til nettleserne.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { hentRennliste, hentRenn, hentSistePasseringer, hentSkiver, skive, passering, naaLokal, rennStatus } from "./lib/eq.mjs";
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
  const m = await mellomlagret(`renn-${id}`, r.status === "ferdig" ? 900_000 : r.status === "pagar" ? 8000 : 60_000, () => hentRenn(id));
  return { ...m, status: r.status, naa: naaLokal(m.tidssone) };
}

// ---------- Live: én kanal per renn, uansett hvor mange som ser på ----------
const kanaler = new Map();
class Kanal {
  lyttere = new Set(); sett = new Map(); skiver = new Map(); avslutt = []; timere = []; stoppet = false;
  constructor(id) { this.id = id; }
  send(type, data, til = this.lyttere) {
    const tekst = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const l of til) l.write(tekst);
  }
  nyePasseringer(pass) {
    const nye = pass.filter((p) => p && this.sett.get(`${p[0]}-${p[1]}`) !== p.slice(2).join());
    for (const p of nye) this.sett.set(`${p[0]}-${p[1]}`, p.slice(2).join());
    if (nye.length) this.send("pass", nye);
  }
  nySkive(s) {
    if (!s || (s.renn && s.renn !== this.id)) return;
    const f = JSON.stringify(s);
    if (this.skiver.get(s.skive) === f) return;
    if (s.ferdig) this.skiver.delete(s.skive); else this.skiver.set(s.skive, f);
    this.send("skive", s);
  }
  gjenta(ms, fn) {
    const runde = async () => {
      try { await fn(); } catch (feil) { console.warn(`Renn ${this.id}:`, feil.message); }
      if (!this.stoppet) this.timere.push(setTimeout(runde, ms));
      this.timere = this.timere.slice(-6);
    };
    runde();
  }
  start(m) {
    for (const p of m.pass) this.sett.set(`${p[0]}-${p[1]}`, p.slice(2).join());
    const stasjoner = [...new Set(m.stasjoner.map((s) => s.skive).filter(Boolean))];
    this.avslutt.push(hub.abonner("EQLive", String(this.id), "JTDRankedRecentTimes", (d) => this.nyePasseringer(Object.values(d?.Items ?? d ?? {}).map((t) => passering(t)))));
    for (const s of stasjoner) this.avslutt.push(hub.abonner("EQLiveLiveShooting", String(s), "", (d) => [d].flat().forEach((x) => this.nySkive(skive(x)))));
    // Reserve når push-forbindelsen er nede, og fasit for det som eventuelt glapp
    this.gjenta(4000, async () => this.nyePasseringer(await hentSistePasseringer(this.id)));
    for (const s of stasjoner) this.gjenta(1500, async () => {
      const naa = await hentSkiver(s);
      naa.forEach((x) => this.nySkive(x));
      const aktive = new Set(naa.map((x) => x.skive));
      for (const [nr, f] of this.skiver) if (!aktive.has(nr)) this.nySkive({ ...JSON.parse(f), ferdig: true });
    });
    this.timere.push(setInterval(() => this.send("puls", { naa: naaLokal(m.tidssone), hub: hub.tilkoblet }), 10_000));
  }
  stopp() { this.stoppet = true; this.avslutt.forEach((f) => f()); this.timere.forEach((t) => { clearTimeout(t); clearInterval(t); }); }
}
async function strom(req, res, id) {
  const m = await renn(id);
  if (!m) return json(req, res, { feil: "Fant ikke rennet" }, 404);
  if (m.status !== "pagar") return json(req, res, { feil: "Rennet pågår ikke" }, 409);
  if (req.destroyed) return;
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
  let k = kanaler.get(id);
  if (!k) { k = new Kanal(id); kanaler.set(id, k); k.start(m); }
  k.lyttere.add(res);
  k.send("puls", { naa: naaLokal(m.tidssone), hub: hub.tilkoblet }, [res]);
  for (const s of k.skiver.values()) k.send("skive", JSON.parse(s), [res]);
  req.on("close", () => {
    k.lyttere.delete(res);
    // Vent litt før kanalen legges ned, så en omlasting ikke river alt
    setTimeout(() => { if (k.lyttere.size === 0 && kanaler.get(id) === k) { kanaler.delete(id); k.stopp(); } }, 15_000);
  });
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
    const sti = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (sti === "/healthz") return json(req, res, { ok: true });
    if (sti === "/api/renn") return json(req, res, { naa: naaLokal(), renn: await rennliste() });
    let m = sti.match(/^\/api\/renn\/(\d{1,9})$/);
    if (m) { const r = await renn(Number(m[1])); return json(req, res, r ?? { feil: "Fant ikke rennet" }, r ? 200 : 404); }
    m = sti.match(/^\/api\/renn\/(\d{1,9})\/strom$/);
    if (m) return await strom(req, res, Number(m[1]));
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
