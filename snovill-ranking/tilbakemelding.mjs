// Tilbakemeldinger fra brukerne (1–5 stjerner, navn og valgfri kommentar) og adminsiden der de leses.
//
// - POST /api/tilbakemelding   { navn, stjerner, kommentar? }  – åpen, også fra GitHub Pages (CORS)
// - GET  /admin                 – innlogging, deretter oversikten (navn og kommentarer vises bare her)
// - POST /admin/logg-inn, /admin/logg-ut, /admin/slett
//
// Lagres som én JSON-linje per tilbakemelding i DATA_DIR/tilbakemeldinger.jsonl (volumet på Railway).
// Admin settes med miljøvariablene ADMIN_BRUKER og ADMIN_PASSORD_HASH («scrypt$<salt>$<hash>», lages med
// «node tilbakemelding.mjs hash <passord>»). Passordet ligger aldri i koden. Uten variablene er adminsiden av.
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { createHmac, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import path from "node:path";

const scrypt = promisify(scryptCb);
const MAKS_NAVN = 80;
const MAKS_KOMMENTAR = 2000;
const OKT_TIMER = 24 * 14;
const TILLATTE_OPPRINNELSER = [/^https:\/\/trond-web\.github\.io$/, /^https:\/\/[a-z0-9-]+\.up\.railway\.app$/, /^http:\/\/localhost(:\d+)?$/];

export async function lagHash(passord) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(passord, salt, 64, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

async function sjekkPassord(passord, lagret) {
  const [type, salt, hex] = String(lagret ?? "").split("$");
  if (type !== "scrypt" || !salt || !hex) return false;
  const fasit = Buffer.from(hex, "hex");
  const hash = await scrypt(String(passord), salt, fasit.length, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return hash.length === fasit.length && timingSafeEqual(hash, fasit);
}

const like = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

// Enkel grense per IP: maks antall hendelser i et tidsvindu
function lagGrense(maks, vinduMs) {
  const kart = new Map();
  return (nokkel) => {
    const naa = Date.now();
    const liste = (kart.get(nokkel) ?? []).filter((t) => naa - t < vinduMs);
    if (liste.length >= maks) {
      kart.set(nokkel, liste);
      return false;
    }
    liste.push(naa);
    kart.set(nokkel, liste);
    if (kart.size > 5000) kart.delete(kart.keys().next().value);
    return true;
  };
}

const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function lesKropp(req, maks = 16 * 1024) {
  const deler = [];
  let n = 0;
  for await (const d of req) {
    n += d.length;
    if (n > maks) throw new Error("for stor");
    deler.push(d);
  }
  return Buffer.concat(deler).toString("utf8");
}

export function lagTilbakemelding({ dataDir, sikkerhet = {}, logg = () => {} }) {
  const fil = path.join(dataDir, "tilbakemeldinger.jsonl");
  const bruker = process.env.ADMIN_BRUKER || "";
  const hash = process.env.ADMIN_PASSORD_HASH || "";
  const adminPaa = Boolean(bruker && hash);
  // Øktnøkkel avledet av passordhashen: øktene overlever omstart, og et nytt passord logger alle ut
  const oktNokkel = createHmac("sha256", hash || randomBytes(32)).update("snovill-admin-okt").digest();
  const innsendGrense = lagGrense(5, 60 * 60 * 1000);
  const loggInnGrense = lagGrense(8, 15 * 60 * 1000);

  const ip = (req) => String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "").split(",")[0].trim();
  const opprinnelse = (req) => {
    const o = req.headers.origin;
    return o && TILLATTE_OPPRINNELSER.some((r) => r.test(o)) ? o : null;
  };

  async function lesAlle() {
    try {
      return (await readFile(fil, "utf8"))
        .split("\n")
        .filter(Boolean)
        .map((l) => {
          try {
            return JSON.parse(l);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  // ---------- Økt (signert informasjonskapsel) ----------
  const signer = (tekst) => createHmac("sha256", oktNokkel).update(tekst).digest("base64url");
  function lagOkt() {
    const utloper = Date.now() + OKT_TIMER * 3_600_000;
    const tekst = `${bruker}.${utloper}`;
    return `${Buffer.from(tekst).toString("base64url")}.${signer(tekst)}`;
  }
  function erInnlogget(req) {
    if (!adminPaa) return false;
    const c = /(?:^|;\s*)snovill_admin=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
    if (!c) return false;
    const [b64, sig] = c.split(".");
    if (!b64 || !sig) return false;
    const tekst = Buffer.from(b64, "base64url").toString("utf8");
    if (!like(signer(tekst), sig)) return false;
    const [b, utloper] = tekst.split(".");
    return b === bruker && Number(utloper) > Date.now();
  }
  const kapsel = (verdi, maxAge) => `snovill_admin=${verdi}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

  function svarJson(res, kode, data, ekstra = {}) {
    res.writeHead(kode, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...sikkerhet, ...ekstra });
    res.end(JSON.stringify(data));
  }
  function svarHtml(res, kode, html, ekstra = {}) {
    res.writeHead(kode, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "X-Robots-Tag": "noindex, nofollow",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      ...sikkerhet,
      ...ekstra,
    });
    res.end(html);
  }
  const videre = (res, til, ekstra = {}) => {
    res.writeHead(303, { Location: til, "Cache-Control": "no-store", ...sikkerhet, ...ekstra });
    res.end();
  };

  // ---------- Innsending ----------
  async function sendInn(req, res) {
    const o = opprinnelse(req);
    const cors = o ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {};
    if (req.method === "OPTIONS") {
      res.writeHead(204, { ...cors, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", ...sikkerhet });
      return res.end();
    }
    if (req.method !== "POST") return svarJson(res, 405, { feil: "Bare POST" }, cors);
    if (req.headers.origin && !o) return svarJson(res, 403, { feil: "Ukjent opprinnelse" });
    let data;
    try {
      data = JSON.parse(await lesKropp(req));
    } catch {
      return svarJson(res, 400, { feil: "Ugyldig innhold" }, cors);
    }
    // Honningkrukke: et skjult felt som bare roboter fyller ut
    if (data.nettside) return svarJson(res, 200, { ok: true }, cors);
    const navn = String(data.navn ?? "").replace(/\s+/g, " ").trim().slice(0, MAKS_NAVN);
    const stjerner = Number(data.stjerner);
    const kommentar = String(data.kommentar ?? "").replace(/\r\n/g, "\n").trim().slice(0, MAKS_KOMMENTAR);
    if (!navn) return svarJson(res, 400, { feil: "Skriv inn navnet ditt" }, cors);
    if (!Number.isInteger(stjerner) || stjerner < 1 || stjerner > 5) return svarJson(res, 400, { feil: "Velg fra 1 til 5 stjerner" }, cors);
    if (!innsendGrense(ip(req))) return svarJson(res, 429, { feil: "For mange tilbakemeldinger på kort tid. Prøv igjen senere." }, cors);
    const rad = { id: randomUUID(), tid: new Date().toISOString(), navn, stjerner, kommentar, versjon: String(data.versjon ?? "").slice(0, 20), visning: String(data.visning ?? "").slice(0, 40) };
    await appendFile(fil, `${JSON.stringify(rad)}\n`);
    logg(`Tilbakemelding: ${stjerner} stjerner${kommentar ? " med kommentar" : ""}`);
    return svarJson(res, 200, { ok: true }, cors);
  }

  // ---------- Adminsiden ----------
  const side = (innhold) => `<!doctype html>
<html lang="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Tilbakemeldinger | Snøvill-ranking</title>
<style>
:root { color-scheme: light dark; --bg: #f3f6f9; --flate: #fff; --tekst: #0e1a24; --dempet: #586a7a; --linje: #dde5ec; --aksent: #1d5fd1; --gull: #e0a800; }
@media (prefers-color-scheme: dark) { :root { --bg: #0e1a24; --flate: #15232f; --tekst: #e5edf4; --dempet: #95a6b5; --linje: #2a3a48; --aksent: #6aa5ff; --gull: #f2c14e; } }
* { box-sizing: border-box; } body { margin: 0; background: var(--bg); color: var(--tekst); font: 16px/1.5 system-ui, -apple-system, sans-serif; }
main { max-width: 820px; margin: 0 auto; padding: 20px 16px 60px; }
h1 { font-size: 24px; margin: 0 0 4px; } .liten { color: var(--dempet); font-size: 14px; }
.kort { background: var(--flate); border: 1px solid var(--linje); border-radius: 14px; padding: 16px; margin: 14px 0; }
label { display: block; font-weight: 600; margin: 12px 0 4px; } input { width: 100%; padding: 10px 12px; font: inherit; border: 1px solid var(--linje); border-radius: 10px; background: var(--bg); color: inherit; }
button { font: inherit; font-weight: 600; padding: 10px 16px; border-radius: 10px; border: 0; background: var(--aksent); color: #fff; cursor: pointer; margin-top: 14px; }
button.lenke { background: none; color: var(--aksent); padding: 0; margin: 0; font-weight: 500; }
button.slett { background: none; color: var(--dempet); border: 1px solid var(--linje); padding: 4px 10px; font-size: 13px; margin: 0; }
.feil { color: #c0392b; font-weight: 600; } .topp { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.tall { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.tall div { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 12px; } .tall b { display: block; font-size: 26px; }
.fordeling { display: grid; grid-template-columns: auto 1fr auto; gap: 4px 10px; align-items: center; font-size: 14px; }
.stolpe { height: 10px; border-radius: 5px; background: var(--gull); min-width: 2px; }
.stjerner { color: var(--gull); letter-spacing: 2px; white-space: nowrap; } .tom { color: var(--linje); }
.rad { border-top: 1px solid var(--linje); padding: 12px 0; } .rad:first-child { border-top: 0; }
.rad-topp { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; flex-wrap: wrap; }
.kommentar { white-space: pre-wrap; margin: 6px 0 0; overflow-wrap: anywhere; }
form.inline { display: inline; }
</style></head><body><main>${innhold}</main></body></html>`;

  const stjerneTekst = (n) => `<span class="stjerner" aria-label="${n} av 5 stjerner">${"★".repeat(n)}<span class="tom">${"★".repeat(5 - n)}</span></span>`;

  function innloggingSide(feil = "") {
    return side(`<h1>Tilbakemeldinger</h1><p class="liten">Snøvill-ranking · bare for admin</p>
      <form class="kort" method="post" action="/admin/logg-inn">
        ${feil ? `<p class="feil">${escHtml(feil)}</p>` : ""}
        <label for="b">Brukernavn</label><input id="b" name="bruker" autocomplete="username" required autofocus>
        <label for="p">Passord</label><input id="p" name="passord" type="password" autocomplete="current-password" required>
        <button type="submit">Logg inn</button>
      </form>`);
  }

  async function oversiktSide() {
    const alle = (await lesAlle()).sort((a, b) => b.tid.localeCompare(a.tid));
    const n = alle.length;
    const snitt = n ? alle.reduce((s, r) => s + r.stjerner, 0) / n : 0;
    const medKommentar = alle.filter((r) => r.kommentar).length;
    const siste30 = alle.filter((r) => Date.now() - Date.parse(r.tid) < 30 * 86_400_000).length;
    const tellinger = [5, 4, 3, 2, 1].map((s) => [s, alle.filter((r) => r.stjerner === s).length]);
    const maks = Math.max(1, ...tellinger.map(([, t]) => t));
    const tid = (t) => new Date(t).toLocaleString("nb-NO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" });
    const komma = (x) => x.toFixed(1).replace(".", ",");
    const rader = alle
      .map(
        (r) => `<div class="rad"><div class="rad-topp"><div>${stjerneTekst(r.stjerner)} <b>${escHtml(r.navn)}</b></div>
        <div class="liten">${escHtml(tid(r.tid))}${r.versjon ? ` · v${escHtml(r.versjon)}` : ""}
        <form class="inline" method="post" action="/admin/slett"><input type="hidden" name="id" value="${escHtml(r.id)}"><button class="slett" type="submit" aria-label="Slett tilbakemeldingen fra ${escHtml(r.navn)}">Slett</button></form></div></div>
        ${r.kommentar ? `<p class="kommentar">${escHtml(r.kommentar)}</p>` : `<p class="liten">Ingen kommentar</p>`}</div>`,
      )
      .join("");
    return side(`<div class="topp"><div><h1>Tilbakemeldinger</h1><p class="liten">Snøvill-ranking · innlogget som ${escHtml(bruker)}</p></div>
      <form method="post" action="/admin/logg-ut"><button class="lenke" type="submit">Logg ut</button></form></div>
      <div class="tall">
        <div><b>${n ? komma(snitt) : "–"}</b><span class="liten">snitt av 5 stjerner</span></div>
        <div><b>${n}</b><span class="liten">tilbakemeldinger</span></div>
        <div><b>${medKommentar}</b><span class="liten">med kommentar</span></div>
        <div><b>${siste30}</b><span class="liten">siste 30 dager</span></div>
      </div>
      ${n ? `<div class="kort fordeling">${tellinger.map(([s, t]) => `${stjerneTekst(s)}<div class="stolpe" style="width:${Math.round((t / maks) * 100)}%"></div><span>${t}</span>`).join("")}</div>` : ""}
      <div class="kort">${rader || `<p class="liten">Ingen tilbakemeldinger ennå.</p>`}</div>`);
  }

  async function admin(req, res, sti) {
    if (!adminPaa) return svarHtml(res, 503, side(`<h1>Adminsiden er ikke satt opp</h1><p class="liten">Miljøvariablene ADMIN_BRUKER og ADMIN_PASSORD_HASH mangler.</p>`));
    // Skjemaer må komme fra denne siden (SameSite-kapselen stopper resten)
    if (req.method === "POST" && req.headers.origin && !/^https?:\/\//.test(req.headers.origin)) return svarHtml(res, 403, side("<h1>Ikke tillatt</h1>"));
    if (req.method === "POST" && req.headers.origin && req.headers.host && new URL(req.headers.origin).host !== req.headers.host) return svarHtml(res, 403, side("<h1>Ikke tillatt</h1>"));

    if (sti === "/admin/logg-inn" && req.method === "POST") {
      if (!loggInnGrense(ip(req))) return svarHtml(res, 429, innloggingSide("For mange forsøk. Vent et kvarter og prøv igjen."));
      let felt;
      try {
        felt = new URLSearchParams(await lesKropp(req, 4096));
      } catch {
        return svarHtml(res, 400, innloggingSide("Ugyldig innhold"));
      }
      const okBruker = like(String(felt.get("bruker") ?? "").trim().toLowerCase(), bruker.toLowerCase());
      const okPassord = await sjekkPassord(felt.get("passord") ?? "", hash);
      if (!okBruker || !okPassord) {
        logg("Admin: mislykket innlogging");
        return svarHtml(res, 401, innloggingSide("Feil brukernavn eller passord"));
      }
      logg("Admin: logget inn");
      return videre(res, "/admin", { "Set-Cookie": kapsel(lagOkt(), OKT_TIMER * 3600) });
    }
    if (sti === "/admin/logg-ut" && req.method === "POST") return videre(res, "/admin", { "Set-Cookie": kapsel("", 0) });
    if (!erInnlogget(req)) return req.method === "GET" || req.method === "HEAD" ? svarHtml(res, 200, innloggingSide()) : videre(res, "/admin");
    if (sti === "/admin/slett" && req.method === "POST") {
      const id = new URLSearchParams(await lesKropp(req, 4096)).get("id");
      const alle = await lesAlle();
      const igjen = alle.filter((r) => r.id !== id);
      if (igjen.length !== alle.length) await writeFile(fil, igjen.map((r) => JSON.stringify(r)).join("\n") + (igjen.length ? "\n" : ""));
      return videre(res, "/admin");
    }
    if (req.method !== "GET" && req.method !== "HEAD") return videre(res, "/admin");
    return svarHtml(res, 200, await oversiktSide());
  }

  return { sendInn, admin, adminPaa };
}

// node tilbakemelding.mjs hash <passord>  ->  verdien til ADMIN_PASSORD_HASH
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1])) && process.argv[2] === "hash") {
  if (!process.argv[3]) console.error("Bruk: node tilbakemelding.mjs hash <passord>");
  else console.log(await lagHash(process.argv[3]));
}
