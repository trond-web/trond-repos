// Delingssider for kommende renn: én ferdig utfylt side per renn, med forhåndsbilde (Open Graph) som
// Facebook, Messenger, X, LinkedIn og Slack viser når lenken deles. Delingstjenestene kjører ikke JavaScript,
// så sidene og bildene lages ved publisering.
//
//   renn/<adresse>/index.html  – siden (favoritter, feltstyrke, påmeldte, delingsknapper)
//   renn/<adresse>/bilde.png   – delingsbilde 1200 × 630 (krever @resvg/resvg-js, se lastResvg)
//   renn/index.html            – oversikt over alle delingssidene
import { erBlokkert } from "./sikkerhet.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { logg } from "./felles.mjs";

const { merOmRennetHtml } = createRequire(import.meta.url)("../vaer.js");

const HER = path.dirname(fileURLToPath(import.meta.url));
export const STANDARD_URL = "https://trond-web.github.io/trond-repos/snovill-ranking/";

const MANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
const NIVA = { pro: "Ski Classics Pro Tour", challengers: "Ski Classics Challengers", fis: "FIS-langløp", turrenn: "Turrenn", kort: "Kort renn" };
const tall = (x) => Number(x ?? 0).toLocaleString("nb-NO", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const heltall = (x) => Number(x ?? 0).toLocaleString("nb-NO");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const datoTekst = (iso) => {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d}. ${MANEDER[m - 1]} ${a}`;
};
const kort = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1).trimEnd()}…` : String(s));

// SVG -> PNG. resvg installeres i publiseringen (npm). Uten den lages sidene med logoen som bilde.
// Skrifttyper til delingsbildet. Servere uten skrifttyper (f.eks. Railway) får DejaVu fra npm-pakken dejavu-fonts-ttf.
function skriftfiler() {
  const filer = [];
  for (const sted of [process.env.RESVG_DIR, HER].filter(Boolean)) {
    for (const navn of ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf"]) {
      try {
        filer.push(createRequire(path.join(sted, "noop.js")).resolve(`dejavu-fonts-ttf/ttf/${navn}`));
      } catch {}
    }
    if (filer.length) break;
  }
  return filer;
}

function lastResvg() {
  const steder = [process.env.RESVG_DIR, HER].filter(Boolean);
  for (const sted of steder) {
    try {
      return createRequire(path.join(sted, "noop.js"))("@resvg/resvg-js").Resvg;
    } catch {}
  }
  return null;
}

// Favorittene for ett kjønn: [{ navn, klubb, nasjon, form }]
function favoritter(kommende, l, kj, antall) {
  return (l.pameldte[kj] ?? [])
    .filter((p) => typeof p === "number")
    .slice(0, antall)
    .map((p) => {
      const [navn, klubb, nasjon, fodt, form] = kommende[kj][p];
      return { navn, klubb, nasjon, fodt, form, lag: kommende.lag?.[kj]?.[p] ?? null, plass: kommende.plass?.[kj]?.[p] ?? null };
    });
}

// Alle påmeldte for siden, i forventet rekkefølge:
// [navn, klubb, nasjon, formpoeng, klasse, lag, rank per sesong, født, FIS, plass i den løpende rankingen]
function sidedata(kommende, l) {
  const ut = {};
  for (const kj of ["M", "K"]) {
    ut[kj] = (l.pameldte[kj] ?? []).map((p, i) => {
      const klasse = l.klasser?.[kj]?.[i] || "";
      if (typeof p === "number") {
        const rad = kommende[kj][p];
        const [navn, klubb, nasjon, , form] = rad;
        // plassering i hver sesongs ranking, til grunnlaget for formpoengene
        const rank = (kommende.sesonger ?? []).map((_, si) => rad[7 + si * 2] ?? null);
        return [navn, klubb, nasjon, form, klasse, kommende.lag?.[kj]?.[p] ?? null, rank, rad[3] ?? null, kommende.fis?.[kj]?.[p] ?? null, kommende.plass?.[kj]?.[p] ?? null];
      }
      return [p[0], p[1], null, 0, klasse, null, null, p[2] ?? null, null, null];
    });
  }
  return ut;
}

function beskrivelse(kommende, l) {
  const fav = [...favoritter(kommende, l, "M", 2), ...favoritter(kommende, l, "K", 2)].map((f) => f.navn);
  const antall = (l.antall.M ?? 0) + (l.antall.K ?? 0);
  return [
    `${datoTekst(l.dato)}${l.km ? ` · ${l.km} km` : ""}${l.sted ? ` · ${l.sted}` : ""}.`,
    `${heltall(antall)} ${l.antattListe ? (l.antattFra ? "fullførte i fjor (antatt startliste)" : "Pro Team-løpere") : "påmeldte"}.`,
    fav.length ? `Favoritter: ${fav.join(", ")}.` : "",
    "Rangert etter formpoeng i Snøvill-ranking.",
  ]
    .filter(Boolean)
    .join(" ");
}

// ---------- Delingsbilde (SVG) ----------

function bildeSvg(kommende, l, logo) {
  const W = 1200;
  const H = 630;
  const tittel = kort(l.navn, 40);
  const tittelStr = tittel.length > 28 ? 58 : 70;
  const meta = [datoTekst(l.dato) + (l.datoAnslatt ? " (anslått)" : ""), l.km ? `${l.km} km` : null, l.sted].filter(Boolean).join("  ·  ");
  const kolonne = (kj, x) => {
    const liste = favoritter(kommende, l, kj, 5);
    const overskrift = `${kj === "M" ? "Favoritter menn" : "Favoritter kvinner"}`;
    const linjer = liste.length
      ? liste
          .map(
            (f, i) => `<text x="${x}" y="${318 + i * 46}" font-size="30" fill="#ffffff"><tspan font-weight="bold" fill="#f2c14e">${i + 1}.</tspan> ${esc(kort(f.navn, 24))}</text>`,
          )
          .join("")
      : `<text x="${x}" y="318" font-size="28" fill="#dbe7fb">Ingen påmeldte med resultater ennå</text>`;
    return `<text x="${x}" y="268" font-size="24" font-weight="bold" fill="#dbe7fb" letter-spacing="1">${overskrift.toUpperCase()}</text>${linjer}`;
  };
  const antall = (l.antall.M ?? 0) + (l.antall.K ?? 0);
  const styrke = Math.max(l.styrke?.M ?? 0, l.styrke?.K ?? 0);
  const bunn = `${heltall(antall)} ${l.antattListe ? `${l.antattFra ? "fullførte i fjor" : "Pro Team-løpere"} (antatt startliste)` : "påmeldte"}  ·  nivå ${tall(styrke)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1546a6"/><stop offset="1" stop-color="#2f7ad8"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <path d="M0 560 L240 500 L420 540 L640 470 L880 530 L1200 480 L1200 630 L0 630 Z" fill="#ffffff" opacity="0.12"/>
  <rect x="0" y="${H - 14}" width="${W}" height="14" fill="#eb6834"/>
  <image x="60" y="44" width="64" height="64" href="data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}"/>
  <text x="140" y="88" font-size="30" font-weight="bold" fill="#ffffff">Snøvill-ranking</text>
  <text x="${W - 60}" y="88" font-size="24" fill="#dbe7fb" text-anchor="end">${esc(NIVA[l.niva] ?? "")}</text>
  <text x="60" y="${tittelStr === 70 ? 182 : 176}" font-size="${tittelStr}" font-weight="bold" fill="#ffffff">${esc(tittel)}</text>
  <text x="60" y="222" font-size="28" fill="#dbe7fb">${esc(meta)}</text>
  ${kolonne("M", 60)}
  ${kolonne("K", 640)}
  <text x="60" y="${H - 44}" font-size="26" fill="#ffffff">${esc(bunn)}</text>
</svg>`;
}

// ---------- Siden ----------

// «Visste du at …» for rennet (ferdig HTML, så den også vises uten JavaScript)
function faktaSeksjon(fakta) {
  if (!fakta?.length) return "";
  const tall = (x) => (typeof x === "number" ? x.toLocaleString("nb-NO") : x);
  return `<section class="fakta-seksjon" aria-label="Visste du at">
    <h2>Visste du at …</h2>
    <div class="fakta-rad">${fakta
      .map((f) => `<div class="fakta"><span class="ff-tall"><span aria-hidden="true">${esc(f.ikon)}</span> ${esc(tall(f.tall))}</span><span class="ff-tekst">${esc(f.tekst)}</span>${f.detalj ? `<span class="ff-detalj">${esc(f.detalj)}</span>` : ""}</div>`)
      .join("")}</div>
  </section>`;
}

// Laglogo fra data/lag/ (lastet ned fra Ski Classics ved publisering)
let LAG = {};
function logoHtml(kode) {
  const l = kode && LAG[kode];
  return l?.logo ? `<img class="laglogo" src="../../data/${esc(l.logo)}" alt="${esc(l.navn)}" title="${esc(l.navn)}" loading="lazy">` : "";
}

function tabell(liste, kj) {
  if (!liste.length) return `<p class="tom">Ingen påmeldte ${kj === "M" ? "menn" : "kvinner"} med resultater ennå.</p>`;
  return `<table>
    <thead><tr><th class="tall">Forv.</th><th>Løper</th><th class="tall">Formpoeng</th><th class="tall" title="Plass i rankingen">Ranking</th></tr></thead>
    <tbody>${liste
      .map(
        (f, i) => `<tr><td class="tall${i < 3 ? ` p${i + 1}` : ""}">${i + 1}.</td><td><span class="navn">${esc(f.navn)}${logoHtml(f.lag)}</span><span class="liten">${esc([f.klubb, f.nasjon].filter(Boolean).join(" · "))}</span></td><td class="tall"><b>${tall(f.form)}</b></td><td class="tall">${f.plass ? `${heltall(f.plass)}.` : "–"}</td></tr>`,
      )
      .join("")}</tbody>
  </table>`;
}

function side(kommende, l, { url, bildeUrl, hovedUrl, harBilde }) {
  const tittel = `${l.navn} – favoritter og påmeldte | Snøvill-ranking`;
  const besk = beskrivelse(kommende, l);
  const meta = [datoTekst(l.dato) + (l.datoAnslatt ? " (anslått dato)" : ""), l.km ? `${l.km} km` : null, l.sted, l.land].filter(Boolean).join(" · ");
  const delTekst = `${l.navn} ${datoTekst(l.dato)}: favoritter og påmeldte, rangert av Snøvill-ranking`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(delTekst);
  const oppdatert = new Date(kommende.oppdatert).toLocaleString("nb-NO", { timeZone: "Europe/Oslo", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return `<!DOCTYPE html>
<html lang="no">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(tittel)}</title>
<meta name="description" content="${esc(besk)}">
<meta name="author" content="Trond Harald Sand">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Snøvill-ranking">
<meta property="og:locale" content="nb_NO">
<meta property="og:title" content="${esc(`${l.navn} – favoritter og påmeldte`)}">
<meta property="og:description" content="${esc(besk)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(bildeUrl)}">
${harBilde ? `<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:type" content="image/png">` : ""}
<meta property="og:image:alt" content="${esc(`${l.navn}: favorittene for menn og kvinner`)}">
<meta name="twitter:card" content="${harBilde ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${esc(`${l.navn} – favoritter og påmeldte`)}">
<meta name="twitter:description" content="${esc(besk)}">
<meta name="twitter:image" content="${esc(bildeUrl)}">
<meta name="theme-color" content="#1546a6">
<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../../icon-180.png">
<style>
:root { --bg: #f3f6f9; --flate: #fff; --flate2: #eaf0f5; --tekst: #0e1a24; --dempet: #586a7a; --linje: #d9e1e8; --aksent: #1d5fd1; --gull: #b7860b; --solv: #7b8794; --bronse: #a35c2b; --tur: #2d7a4b; --pro: #b4232a; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --bg: #0e1a24; --flate: #15232f; --flate2: #1d2d3a; --tekst: #e5edf4; --dempet: #95a6b5; --linje: #2a3a48; --aksent: #6aa5ff; --gull: #f2c14e; --solv: #c2ccd6; --bronse: #e09461; --tur: #74d39b; --pro: #ff8a8f; } }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
/* Formtrend på løperkortet */
.formtrend { margin: 14px 0; padding: 12px 14px; border: 1px solid var(--linje); border-radius: 12px; background: var(--flate); }
.formtrend h3 { margin: 0 0 4px; font-size: 15px; }
.formtrend svg { display: block; width: 100%; height: auto; max-height: 200px; overflow: visible; }
.formtrend svg text { font-size: 10px; fill: var(--dempet); font-family: inherit; }
.formtrend .akse { stroke: var(--linje); stroke-width: 1; }
.formtrend .akse.svak { stroke-dasharray: 2 3; }
.formtrend .kurve { fill: none; stroke: var(--aksent); stroke-width: 2; stroke-linejoin: round; }
.formtrend .snitt { fill: none; stroke: var(--dempet); stroke-width: 1.5; stroke-dasharray: 4 3; }
.formtrend circle { fill: var(--aksent); stroke: var(--flate); stroke-width: 1.5; }
.trend-tekst { margin: 0 0 8px; font-size: 14px; color: var(--dempet); }
.trend-tekst b { color: var(--tekst); }
.trend-tekst.opp b { color: var(--tur, #2d7a4b); }
.trend-tekst.ned b { color: var(--pro, #b4232a); }
.trend-ikke { margin-top: 8px; font-size: 13px; color: var(--dempet); }
.trend-ikke summary { cursor: pointer; }
.trend-ikke ul { margin: 6px 0 0; padding-left: 18px; }
.trend-ikke b { color: var(--tekst); font-weight: 600; }
.trend-forklaring { display: flex; align-items: center; gap: 6px; margin-top: 4px; font-size: 12px; color: var(--dempet); }
.trend-forklaring span { display: inline-block; width: 16px; height: 0; border-top: 2px solid var(--aksent); }
.formtrend .skiller { stroke: var(--dempet); stroke-width: 1; stroke-dasharray: 1 3; }
.trend-forklaring .pr-skiller { width: 0; height: 12px; border-top: 0; border-left: 1px dotted var(--dempet); margin-left: 8px; }
.trend-forklaring .pr-snitt { border-top: 2px dashed var(--dempet); margin-left: 8px; }
body { margin: 0; background: var(--bg); color: var(--tekst); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
a { color: var(--aksent); }
.app { max-width: 900px; margin: 0 auto; padding: 16px 16px 40px; }
.topp { display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit; font-weight: 700; }
.topp img { width: 36px; height: 36px; border-radius: 9px; }
.helt { background: linear-gradient(#1546a6, #2f7ad8); color: #fff; border-radius: 16px; padding: 20px; margin: 14px 0; }
.helt h1 { margin: 6px 0 4px; font-size: clamp(26px, 6vw, 40px); line-height: 1.15; overflow-wrap: anywhere; }
.helt .meta { color: #dbe7fb; }
.merke { display: inline-block; font-size: 12px; font-weight: 700; padding: 2px 9px; border-radius: 999px; background: rgba(255,255,255,0.18); }
.tall-rad { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin: 14px 0; }
.tall-rad div { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 10px 12px; }
.tall-rad b { display: block; font-size: 22px; }
.tall-rad span { font-size: 13px; color: var(--dempet); }
.del { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.del a, .del button { font: inherit; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; min-height: 40px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--linje); background: var(--flate); color: var(--tekst); text-decoration: none; cursor: pointer; }
.del .hoved { background: var(--aksent); color: #fff; border-color: var(--aksent); }
.kolonner { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 700px) { .kolonner { grid-template-columns: 1fr; } }
h2 { font-size: 18px; margin: 18px 0 8px; }
table { width: 100%; border-collapse: collapse; background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; overflow: hidden; }
th, td { padding: 7px 10px; text-align: left; border-bottom: 1px solid var(--linje); }
th { font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--dempet); background: var(--flate2); }
tr:last-child td { border-bottom: 0; }
.tall { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.navn { display: block; font-weight: 600; overflow-wrap: anywhere; }
.liten { display: block; font-size: 12px; color: var(--dempet); overflow-wrap: anywhere; }
.p1 { color: var(--gull); font-weight: 700; } .p2 { color: var(--solv); font-weight: 700; } .p3 { color: var(--bronse); font-weight: 700; }
.tom, .hint { color: var(--dempet); font-size: 14px; }
.styring { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 18px 0 8px; }
.styring select, .styring input { font: inherit; color: inherit; background: var(--flate); border: 1px solid var(--linje); border-radius: 8px; padding: 7px 10px; min-height: 40px; max-width: 100%; }
.styring input { flex: 1 1 200px; min-width: 0; }
.bryter { display: inline-flex; background: var(--flate2); border-radius: 10px; padding: 3px; }
.bryter button { font: inherit; font-weight: 600; border: 0; background: none; color: var(--dempet); padding: 6px 14px; border-radius: 8px; cursor: pointer; min-height: 34px; }
.bryter button.aktiv { background: var(--flate); color: var(--tekst); box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
.knapp { font: inherit; font-weight: 600; min-height: 40px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--linje); background: var(--flate); color: var(--tekst); cursor: pointer; }
.uten td { color: var(--dempet); }
.vaer { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 12px 14px; margin: 10px 0 14px; }
.vaer h2, .vaer h3 { margin: 0 0 8px; }
.vaer h3 { font-size: 14px; color: var(--dempet); text-transform: uppercase; letter-spacing: 0.04em; }
.vaer .liten { font-size: 12px; color: var(--dempet); }
.vaer-hoved { display: flex; align-items: center; gap: 12px; }
.vaer-ikon { font-size: 40px; line-height: 1; }
.vaer-temp { font-size: 38px; font-weight: 700; line-height: 1; white-space: nowrap; }
.vaer-temp.kald { color: #1d5fd1; } .vaer-temp.varm { color: #c0392b; }
@media (prefers-color-scheme: dark) { .vaer-temp.kald { color: #6aa5ff; } .vaer-temp.varm { color: #ff8a7a; } }
.vaer-info { display: flex; flex-direction: column; min-width: 0; }
.vaer-timer { display: flex; gap: 6px; overflow-x: auto; margin: 10px 0 2px; padding-bottom: 4px; }
.vaer-time { flex: 0 0 58px; display: flex; flex-direction: column; align-items: center; background: var(--flate2); border-radius: 10px; padding: 6px 2px; font-size: 18px; }
.vaer-time b { font-size: 15px; } .vaer-time.na { outline: 2px solid var(--aksent); }
.vaer-langs { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px; font-family: inherit; font-variant-numeric: tabular-nums; }
.vaer-langs td, .vaer-langs th { font-family: inherit; }
.vaer-langs caption { text-align: left; font-size: 13px; color: var(--dempet); padding-bottom: 4px; }
.vaer-langs th, .vaer-langs td { padding: 5px 6px; border-bottom: 1px solid var(--linje); text-align: left; }
.vaer-langs .tall { text-align: right; white-space: nowrap; }
.vaer-tips { margin: 10px 0 4px; font-size: 14px; }
.vaer .hint { margin: 4px 0 0; font-size: 12px; color: var(--dempet); }
@media (max-width: 480px) { .vaer { padding: 10px; } .vaer-langs { font-size: 13px; } .vaer-langs th, .vaer-langs td { padding: 5px 2px; } .vaer-langs td:first-child { overflow-wrap: anywhere; } }
.vaer { margin: 18px 0 8px; }
.media { margin: 10px 0 14px; }
.media h3 { font-size: 14px; margin: 0 0 8px; color: var(--dempet); text-transform: uppercase; letter-spacing: 0.04em; }
.media ul { list-style: none; margin: 0; padding: 0; background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; }
.media li { padding: 8px 12px; border-bottom: 1px solid var(--linje); }
.media li:last-child { border-bottom: 0; }
.media li a { display: block; font-weight: 600; }
.media .liten { font-size: 12px; color: var(--dempet); }
.media .hint { font-size: 12px; color: var(--dempet); margin: 4px 0 0; }
.sno .vaer-temp { color: var(--aksent); }
.media { margin: 22px 0 8px; }
.loype { margin: 10px 0 14px; }
.loype h3 { font-size: 14px; margin: 0 0 8px; color: var(--dempet); text-transform: uppercase; letter-spacing: 0.04em; }
.loype-bilder { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.loype figure { margin: 0; background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 8px; }
.loype img { display: block; width: 100%; max-height: 360px; object-fit: contain; border-radius: 6px; background: #fff; }
.loype figcaption { font-size: 13px; color: var(--dempet); margin-top: 4px; }
.loype-pdf { display: flex; align-items: center; gap: 8px; background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 12px; font-weight: 600; }
.loype .hint { font-size: 12px; color: var(--dempet); margin: 6px 0 0; }
.loype { margin: 22px 0 8px; }
.smoring { margin: 10px 0 14px; }
.smoring h3 { font-size: 14px; margin: 0 0 8px; color: var(--dempet); text-transform: uppercase; letter-spacing: 0.04em; }
.smore-fore { margin: 0 0 8px; font-size: 14px; }
.smore-deler { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; }
.smore-del { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 10px 12px; }
.smore-del h4 { margin: 0 0 6px; font-size: 15px; }
.smore-del ol { margin: 0; padding-left: 20px; }
.smore-del li { margin: 0 0 6px; font-size: 14px; }
.smore-del li span { display: block; font-size: 13px; color: var(--dempet); }
.smore-del li.smore-forst strong { color: var(--aksent, inherit); }
.smoring .hint { font-size: 12px; color: var(--dempet); margin: 6px 0 0; }
.smoring { margin: 22px 0 8px; }
.fakta-seksjon { margin: 22px 0 8px; }
.fakta-seksjon h2 { margin: 0 0 10px; }
.fakta-rad { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.fakta { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 10px 12px; min-width: 0; }
.fakta .ff-tall { display: block; font-size: 21px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
.fakta .ff-tekst { display: block; font-size: 14px; margin-top: 2px; }
.fakta .ff-detalj { display: block; font-size: 12.5px; color: var(--dempet); margin-top: 4px; }
@media (max-width: 560px) {
  .fakta-rad { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
  .fakta { flex: 0 0 72%; scroll-snap-align: start; }
}
tr.klikk { cursor: pointer; }
tr.klikk:hover td, tr.klikk:focus td { background: var(--flate2); }
dialog#grunnlag { width: min(760px, calc(100vw - 16px)); max-height: calc(100vh - 32px); border: 0; border-radius: 16px; padding: 0; background: var(--bg); color: var(--tekst); box-shadow: 0 20px 60px rgba(0,0,0,0.35); }
dialog#grunnlag::backdrop { background: rgba(10, 20, 35, 0.55); }
.dialoghode { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; padding: 16px 18px 8px; position: sticky; top: 0; background: var(--bg); }
.dialoghode h2 { margin: 0; font-size: 20px; }
#grunnlag-innhold { padding: 0 18px 18px; }
.forventet { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 4px 0 12px; }
.forventet > div { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 10px 12px; min-width: 0; }
.forventet b { display: block; font-size: 24px; line-height: 1.2; }
.forventet span { display: block; }
.forventet .liten { color: var(--dempet); font-size: 13px; }
dialog#grunnlag { overscroll-behavior: contain; }
.dialoghode { z-index: 1; border-bottom: 1px solid var(--linje); margin-bottom: 12px; }
html.dialog-apen { overflow: hidden; }
#grunnlag-lukk:focus:not(:focus-visible) { outline: none; }
/* Mobil: fullskjerm, med plass til statuslinjen og adresselinjen, så toppen ikke havner bak dem */
@media (max-width: 640px) {
  dialog#grunnlag { width: 100%; max-width: 100%; height: 100dvh; max-height: 100dvh; margin: 0; border-radius: 0; box-shadow: none; }
  .dialoghode { padding: calc(12px + env(safe-area-inset-top)) 14px 10px; }
  #grunnlag-innhold { padding: 0 12px calc(24px + env(safe-area-inset-bottom)); }
}
.grunnlag { width: 100%; border-collapse: collapse; background: var(--flate); border-radius: 12px; overflow: hidden; }
.grunnlag th, .grunnlag td { padding: 7px 8px; border-bottom: 1px solid var(--linje); text-align: left; }
.grunnlag th.tall, .grunnlag td.tall { text-align: right; white-space: nowrap; }
.grunnlag .navn, .grunnlag .liten { display: block; }
.grunnlag td.tall .liten { font-size: 12px; color: var(--dempet); display: block; }
.grunnlag .teller-ikke td { color: var(--dempet); }
.grunnlag .teller-ikke td:last-child b { text-decoration: line-through; font-weight: 400; }
.grunnlag tfoot td { border-bottom: 0; }
.laglogo { height: 18px; width: auto; max-width: 54px; object-fit: contain; vertical-align: -3px; margin-left: 6px; background: #fff; border-radius: 4px; padding: 1px 3px; box-shadow: 0 0 0 1px var(--linje); }
.mer-om { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; margin: 12px 0 14px; }
.mer-del { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; }
.mer-del > summary { display: flex; align-items: center; gap: 10px; padding: 10px 12px; cursor: pointer; list-style: none; min-height: 52px; }
.mer-del > summary::-webkit-details-marker { display: none; }
.mer-del > summary::after { content: "›"; margin-left: auto; font-size: 22px; color: var(--dempet); transition: transform 0.15s; }
.mer-del[open] > summary::after { transform: rotate(90deg); }
.mer-ikon { font-size: 22px; flex: none; }
.mer-tekst { display: flex; flex-direction: column; min-width: 0; }
.mer-tekst b { font-size: 15px; }
.mer-tekst span { font-size: 13px; color: var(--dempet); overflow-wrap: anywhere; }
.mer-innhold { padding: 0 12px 12px; min-width: 0; overflow-wrap: anywhere; }
.mer-del, .mer-innhold > section { min-width: 0; max-width: 100%; }
.mer-innhold > section { margin: 0; }
.mer-innhold > section + section { margin-top: 12px; }
.mer-innhold > section > :is(h2, h3):first-child { display: none; }
.mer-innhold > section.sno > :is(h2, h3):first-child { display: block; }
.mer-tittel { font-size: 18px; margin: 22px 0 0; }
@media (max-width: 640px) {
  .helt { padding: 14px 16px; margin: 10px 0; border-radius: 14px; }
  .tall-rad { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 10px 0; }
  .tall-rad div { padding: 8px 6px; border-radius: 10px; }
  .tall-rad b { font-size: 17px; }
  .tall-rad span { display: block; font-size: 11px; line-height: 1.25; }
  .del a, .del button { min-height: 36px; padding: 6px 11px; font-size: 13px; }
}
.lenkeboks { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 14px; margin-top: 18px; }
footer { margin-top: 28px; color: var(--dempet); font-size: 13px; }
</style>
</head>
<body>
<div class="app">
  <a class="topp" href="${esc(hovedUrl)}"><img src="../../icon.svg" alt="">Snøvill-ranking</a>

  <section class="helt">
    <span class="merke">${esc(NIVA[l.niva] ?? "Turrenn")}</span>
    <h1>${esc(l.navn)}</h1>
    <div class="meta">${esc(meta)}</div>
  </section>

  <div class="tall-rad">
    <div><b>${heltall(l.antall.M ?? 0)}</b><span>${l.antattListe ? (l.antattFra ? "fullførte i fjor, menn" : "Pro Team-løpere, menn") : "påmeldte menn"}</span></div>
    <div><b>${heltall(l.antall.K ?? 0)}</b><span>${l.antattListe ? (l.antattFra ? "fullførte i fjor, kvinner" : "Pro Team-løpere, kvinner") : "påmeldte kvinner"}</span></div>
    <div><b>${tall(l.styrke?.M ?? 0)}</b><span>nivå på feltet, menn</span></div>
    <div><b>${tall(l.styrke?.K ?? 0)}</b><span>nivå på feltet, kvinner</span></div>
  </div>

  <div class="kolonner" id="statisk">
    <section><h2>Favoritter menn</h2>${tabell(favoritter(kommende, l, "M", 20), "M")}</section>
    <section><h2>Favoritter kvinner</h2>${tabell(favoritter(kommende, l, "K", 20), "K")}</section>
  </div>

  <section id="interaktiv" hidden>
    <div class="styring">
      <div class="bryter" role="group" aria-label="Kjønn">
        <button type="button" data-kj="M" class="aktiv" aria-pressed="true">Menn</button>
        <button type="button" data-kj="K" aria-pressed="false">Kvinner</button>
      </div>
      <select id="klasse" aria-label="Klasse"></select>
      <input id="sok" type="search" placeholder="Søk etter navn eller klubb" aria-label="Søk etter navn eller klubb">
      <button type="button" class="knapp" id="alle">Vis alle</button>
    </div>
    <p class="hint" id="info"></p>
    <table>
      <thead><tr><th class="tall">Forv.</th><th class="tall" id="klasse-kol" hidden>I klassen</th><th>Løper</th><th class="tall">Formpoeng</th><th class="tall" title="Plass i rankingen">Ranking</th></tr></thead>
      <tbody id="liste"></tbody>
    </table>
  </section>

  <h2 class="mer-tittel">Mer om rennet</h2>
  ${merOmRennetHtml(l, esc, { tittel: "h2", prefiks: "../../data/", fakta: faktaSeksjon(l.fakta) })}

  <div class="del" aria-label="Del rennet">
    <button type="button" class="hoved" id="del-native" hidden>Del</button>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://wa.me/?text=${encodeURIComponent(`${delTekst} ${url}`)}" target="_blank" rel="noopener">WhatsApp</a>
    <a href="https://twitter.com/intent/tweet?url=${u}&amp;text=${t}" target="_blank" rel="noopener">X</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
    <button type="button" id="kopier">Kopier lenke</button>
  </div>

  ${l.antattListe ? `<p class="hint"><b>Antatt startliste.</b> ${l.antattFra ? "Det finnes ingen offentlig påmeldingsliste for dette rennet. Listen viser løperne som fullførte forrige utgave." : "Ski Classics publiserer ikke startlister før rennet. Listen viser løperne som er registrert på et Pro Team denne sesongen."}</p>` : ""}

  <script type="application/json" id="data">${JSON.stringify(sidedata(kommende, l)).replace(/</g, "\\u003c")}</script>
  <script type="application/json" id="grunnlagdata">${JSON.stringify({ sesonger: (kommende.sesonger ?? []).map((s) => ({ sesong: s.sesong, navn: s.navn })), regler: { aldring: !!kommende.regler?.aldring, ref: kommende.regler?.ref ?? null, fjorVekt: kommende.regler?.fjorVekt ?? 0.75, beste: kommende.regler?.beste ?? 8, fisVekt: kommende.regler?.fisVekt ?? 0.7, fisListe: kommende.fisListe?.navn ?? null } }).replace(/</g, "\\u003c")}</script>
  <dialog id="grunnlag"><div class="dialoghode"><div id="grunnlag-tittel"></div><button type="button" class="knapp" id="grunnlag-lukk" aria-label="Lukk">✕</button></div><div id="grunnlag-innhold"></div></dialog>
  <script type="application/json" id="lagdata">${JSON.stringify(Object.fromEntries(Object.entries(LAG).filter(([, v]) => v.logo).map(([k, v]) => [k, { navn: v.navn, logo: `../../data/${v.logo}` }]))).replace(/</g, "\\u003c")}</script>

  <div class="lenkeboks">
    <a href="${esc(`${hovedUrl}?renn=${encodeURIComponent(l.id)}`)}"><b>Se alle påmeldte, søk etter løpere og seed puljer</b></a>
    ${l.pamelding && !erBlokkert(l.pamelding, BLOKKERT) ? ` · <a href="${esc(l.pamelding)}" target="_blank" rel="noopener">Påmelding</a>` : ""}${l.url && !erBlokkert(l.url, BLOKKERT) ? ` · <a href="${esc(l.url)}" target="_blank" rel="noopener">Arrangørens deltakerliste</a>` : ""}${l.nettside && !erBlokkert(l.nettside, BLOKKERT) ? ` · <a href="${esc(l.nettside)}" target="_blank" rel="noopener">${esc(l.arrangor ? `Nettside (${l.arrangor})` : "Arrangørens nettside")}</a>` : ""}
  </div>

  <p class="hint">Favorittene er rangert etter formpoeng: snittet av de ${kommende.regler.beste} beste rennpoengene ${kommende.regler.aldring ? "de siste tre årene, der resultater eldre enn 12 måneder teller mindre" : `i ${kommende.sesonger.map((s) => s.navn).join(" og ")}, der fjorårets renn teller ${Math.round(kommende.regler.fjorVekt * 100)} %`}${kommende.regler.fisVekt ? ", og FIS-poeng i distanse teller med når de løfter snittet" : ""}. Feltstyrke 100 betyr at hele toppen av rankingen stiller. Oppdatert ${esc(oppdatert)}.</p>

  <footer>Snøvill-ranking · data fra EQ Timing, Birken, Vasaloppet og Ski Classics · rankingen er ikke offisiell · <a href="${esc(hovedUrl)}">til forsiden</a><br>Utviklet av Trond Harald Sand</footer>
</div>
<script src="../../grunnlag.js"></script>
<script>
// Besøkstelling (samme tellere som forsiden): sidevisning hver gang, unikt besøk første gang i denne nettleseren
(function () {
  if (!/(\\.github\\.io|\\.up\\.railway\\.app)$/.test(location.hostname)) return;
  var T = "https://abacus.jasoncameron.dev/hit/trond-web-snovill-ranking/";
  fetch(T + "sidevisninger").catch(function () {});
  try {
    if (localStorage.getItem("snovill-ranking-besokt") !== "1") {
      fetch(T + "unike-besok").then(function (r) { if (r.ok) localStorage.setItem("snovill-ranking-besokt", "1"); }).catch(function () {});
    }
  } catch (e) {}
})();
</script>
<script>
// Klassefilter, søk og «Vis alle». Uten JavaScript vises topp 20 (det delingstjenestene leser).
(function () {
  var data = JSON.parse(document.getElementById("data").textContent);
  var lag = JSON.parse(document.getElementById("lagdata").textContent);
  var logo = function (kode) { var l = kode && lag[kode]; return l ? '<img class="laglogo" src="' + esc(l.logo) + '" alt="' + esc(l.navn) + '" title="' + esc(l.navn) + '" loading="lazy">' : ""; };
  var kj = "M", klasse = "", alle = false, TOPP = window.matchMedia("(max-width: 640px)").matches ? 10 : 20;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fmt = function (x) { return Number(x).toLocaleString("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  function fyllKlasser() {
    var teller = {};
    data[kj].forEach(function (r) { if (r[4]) teller[r[4]] = (teller[r[4]] || 0) + 1; });
    var navn = Object.keys(teller).sort(function (a, b) { return a.localeCompare(b, "nb", { numeric: true }); });
    $("klasse").innerHTML = '<option value="">Alle klasser</option>' + navn.map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + " (" + teller[k] + ")</option>"; }).join("");
    $("klasse").hidden = navn.length === 0;
    if (teller[klasse]) $("klasse").value = klasse; else klasse = "";
  }
  function vis() {
    var sok = $("sok").value.trim().toLowerCase();
    var iKlasse = 0, rader = [];
    data[kj].forEach(function (r, i) {
      if (klasse && r[4] !== klasse) return;
      if (r[3] > 0) iKlasse++;
      if (sok && (r[0] + " " + r[1]).toLowerCase().indexOf(sok) < 0) return;
      rader.push({ r: r, i: i, forv: r[3] > 0 ? i + 1 : null, iKlasse: r[3] > 0 ? iKlasse : null });
    });
    var visRader = alle || sok ? rader : rader.filter(function (x) { return x.forv; }).slice(0, TOPP);
    $("klasse-kol").hidden = !klasse;
    $("liste").innerHTML = visRader.length ? visRader.map(function (x) {
      var p = x.forv && x.forv <= 3 && !klasse ? " p" + x.forv : x.iKlasse && x.iKlasse <= 3 && klasse ? " p" + x.iKlasse : "";
      return '<tr class="' + (x.forv ? "klikk" : "uten") + '"' + (x.forv ? ' data-i="' + x.i + '" tabindex="0"' : "") + '><td class="tall' + (klasse ? "" : p) + '">' + (x.forv ? x.forv + "." : "–") + "</td>" +
        (klasse ? '<td class="tall' + p + '">' + (x.iKlasse ? x.iKlasse + "." : "–") + "</td>" : "") +
        '<td><span class="navn">' + esc(x.r[0]) + logo(x.r[5]) + '</span><span class="liten">' + esc([x.r[1], x.r[2], klasse ? null : x.r[4]].filter(Boolean).join(" · ")) + "</span></td>" +
        '<td class="tall">' + (x.r[3] > 0 ? "<b>" + fmt(x.r[3]) + "</b>" : "–") + "</td>" +
        '<td class="tall">' + (x.r[9] ? x.r[9].toLocaleString("nb-NO") + "." : "–") + "</td></tr>";
    }).join("") : '<tr><td colspan="5" class="tom">Ingen påmeldte passer filteret.</td></tr>';
    var totalt = rader.length, rangert = rader.filter(function (x) { return x.forv; }).length;
    $("info").textContent = (klasse ? klasse + ": " : "") + totalt + " påmeldte, " + rangert + " med resultater. " +
      (alle || sok ? "Viser alle." : "Viser de " + Math.min(TOPP, rangert) + " beste.") + " Trykk på en løper for grunnlaget." + (klasse ? " «I klassen» er forventet plassering i klassen." : "") + " Forv. er forventet plassering blant alle " + (kj === "M" ? "menn" : "kvinner") + ", Ranking er plassen i rankingen.";
    $("alle").textContent = alle ? "Vis topp " + TOPP : "Vis alle";
  }
  document.querySelectorAll(".bryter button").forEach(function (b) {
    b.addEventListener("click", function () {
      kj = b.dataset.kj;
      document.querySelectorAll(".bryter button").forEach(function (x) { x.classList.toggle("aktiv", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      fyllKlasser(); vis();
    });
  });
  $("klasse").addEventListener("change", function () { klasse = this.value; vis(); });
  $("sok").addEventListener("input", vis);
  $("alle").addEventListener("click", function () { alle = !alle; vis(); });

  // Grunnlaget for formpoengene: hentes fra sesongrankingene når noen trykker på en løper
  var gd = JSON.parse(document.getElementById("grunnlagdata").textContent);
  var lager = {};
  var hentFil = function (f) { return fetch("../../data/" + f).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  // Den løpende rankingen har fjorårets renn med; grunnlaget bruker ren sesong (egen fil)
  var lopende = {};
  var hentRanking = function (s) { return lager[s] || (lager[s] = hentFil("ranking-" + s + ".json").then(function (d) { if (d.periode && d.periode.rullerende) { lopende[s] = d; return hentFil("ranking-" + s + "-sesong.json"); } return d; })); };
  // Formtrenden regnes likt som på løperkortet i appen: fra den løpende rankingen og prognosene fra før start
  var normNavn = function (t) { return String(t == null ? "" : t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
  var prognoseOversikt = null, prognoseFiler = {};
  function formtrend(r) {
    var d = lopende[gd.sesonger.length ? gd.sesonger[gd.sesonger.length - 1].sesong : ""];
    if (!d) return Promise.resolve(null);
    var n = normNavn(r[0]), fodt = r[7];
    var idx = -1;
    for (var i = 0; i < d[kj].length; i++) if (normNavn(d[kj][i][0]) === n && (!fodt || !d[kj][i][3] || d[kj][i][3] === fodt)) { idx = i; break; }
    if (idx < 0) return Promise.resolve(null);
    var p = d[kj][idx];
    prognoseOversikt = prognoseOversikt || hentFil("prognoser.json").catch(function () { return { prognoser: [] }; });
    return prognoseOversikt.then(function (o) {
      var ider = {};
      (o.prognoser || []).forEach(function (x) { ider[x.id] = true; });
      var prognoser = new Map();
      return Promise.all(p[7].map(function (res) {
        var id = d.lop[res[0]].id;
        if (!ider[id]) return null;
        prognoseFiler[id] = prognoseFiler[id] || hentFil("prognoser/" + encodeURIComponent(id) + ".json").catch(function () { return null; });
        return prognoseFiler[id].then(function (f) { if (f) prognoser.set(res[0], f); });
      })).then(function () {
        var form = formMotForventet(d, kj, idx, prognoser);
        return formTrendHtml(p[7].map(function (res) { var l = d.lop[res[0]]; return { dato: l.dato, navn: l.navn, poeng: res[3], form: form.get(res[0]) || null, grunn: form.grunner.get(res[0]) || null }; }), esc, fmt);
      });
    }).catch(function () { return null; });
  }
  // Forventet plass totalt og i klassen (de påmeldte står i forventet rekkefølge)
  function forventetHtml(r) {
    if (!(r[3] > 0)) return "";
    var rangerte = data[kj].filter(function (x) { return x[3] > 0; });
    var plass = rangerte.filter(function (x) { return x[3] > r[3]; }).length + 1;
    var html = '<div class="forventet"><div><b>' + plass + '.</b><span>forventet plass</span><span class="liten">av ' + rangerte.length + " rangerte " + (kj === "M" ? "menn" : "kvinner") + "</span></div>";
    if (r[4]) {
      var iKlasse = rangerte.filter(function (x) { return x[4] === r[4]; });
      html += "<div><b>" + (iKlasse.filter(function (x) { return x[3] > r[3]; }).length + 1) + ".</b><span>forventet i " + esc(r[4]) + '</span><span class="liten">av ' + iKlasse.length + " rangerte i klassen</span></div>";
    }
    return html + "</div>";
  }
  function visGrunnlag(r) {
    var dlg = $("grunnlag");
    $("grunnlag-tittel").innerHTML = "<h2>" + esc(r[0]) + logo(r[5]) + '</h2><div class="liten">' + esc([r[1], r[2], r[7] ? "født " + r[7] : null].filter(Boolean).join(" · ")) + "</div>";
    $("grunnlag-innhold").innerHTML = '<p class="hint">Henter resultatene …</p>';
    if (!dlg.open) {
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
      document.documentElement.classList.add("dialog-apen");
      dlg.scrollTop = 0;
      // Tilbake-knappen/-sveipen på mobil lukker dialogen i stedet for å forlate siden
      history.pushState({ grunnlag: true }, "");
    }
    Promise.all(gd.sesonger.map(function (s) { return hentRanking(s.sesong).then(function (data) { return { sesong: s.sesong, navn: s.navn, data: data }; }); }))
      .then(function (sesonger) { return formtrend(r).then(function (trend) { $("grunnlag-innhold").innerHTML = forventetHtml(r) + grunnlagHtml(beregnGrunnlag(sesonger, kj, r[6] || [], Object.assign({}, gd.regler, { fis: r[8] || null })), esc, fmt, trend); }); })
      .catch(function () { $("grunnlag-innhold").innerHTML = '<p class="hint">Klarte ikke å hente resultatene. Prøv igjen om litt.</p>'; });
  }
  $("liste").addEventListener("click", function (e) { var tr = e.target.closest("tr[data-i]"); if (tr) visGrunnlag(data[kj][Number(tr.dataset.i)]); });
  $("liste").addEventListener("keydown", function (e) { var tr = e.target.closest("tr[data-i]"); if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); visGrunnlag(data[kj][Number(tr.dataset.i)]); } });
  $("grunnlag-lukk").addEventListener("click", function () { $("grunnlag").close(); });
  $("grunnlag").addEventListener("close", function () {
    document.documentElement.classList.remove("dialog-apen");
    if (history.state && history.state.grunnlag) history.back();
  });
  window.addEventListener("popstate", function () { var d = $("grunnlag"); if (d.open) d.close(); });
  $("grunnlag").addEventListener("click", function (e) { if (e.target === this) this.close(); });
  if (!data.M.length && data.K.length) document.querySelector('.bryter [data-kj="K"]').click();
  $("statisk").hidden = true;
  $("interaktiv").hidden = false;
  fyllKlasser(); vis();
})();
(function () {
  var url = ${JSON.stringify(url)};
  var tekst = ${JSON.stringify(delTekst)};
  var nativ = document.getElementById("del-native");
  if (navigator.share) {
    nativ.hidden = false;
    nativ.addEventListener("click", function () { navigator.share({ title: document.title, text: tekst, url: url }).catch(function () {}); });
  }
  var kopier = document.getElementById("kopier");
  kopier.addEventListener("click", function () {
    var ferdig = function () { kopier.textContent = "Lenken er kopiert"; setTimeout(function () { kopier.textContent = "Kopier lenke"; }, 2500); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(ferdig, function () { window.prompt("Kopier lenken:", url); });
    else window.prompt("Kopier lenken:", url);
  });
})();
</script>
</body>
</html>
`;
}

function oversikt(kommende, lop, hovedUrl) {
  const rader = lop
    .map((l) => `<li><a href="${esc(l.side)}/"><b>${esc(l.navn)}</b></a> <span class="liten">${esc(datoTekst(l.dato))} · ${heltall((l.antall.M ?? 0) + (l.antall.K ?? 0))} ${l.antattListe ? "Pro Team-løpere" : "påmeldte"}</span></li>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="no"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Kommende renn – delingssider | Snøvill-ranking</title>
<meta name="description" content="Delbare sider for kommende turrenn og langløp, med favoritter og påmeldte rangert av Snøvill-ranking.">
<meta property="og:title" content="Kommende renn – Snøvill-ranking"><meta property="og:type" content="website">
<meta property="og:image" content="${esc(`${hovedUrl}icon-180.png`)}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<style>:root{color-scheme:light dark;--bg:#f3f6f9;--t:#0e1a24;--d:#586a7a;--a:#1d5fd1}@media (prefers-color-scheme:dark){:root{--bg:#0e1a24;--t:#e5edf4;--d:#95a6b5;--a:#6aa5ff}}body{margin:0;background:var(--bg);color:var(--t);font:16px/1.6 system-ui,sans-serif}.app{max-width:760px;margin:0 auto;padding:16px}a{color:var(--a)}.liten{color:var(--d);font-size:14px}li{margin:6px 0}</style>
</head><body><div class="app"><p><a href="${esc(hovedUrl)}">← Snøvill-ranking</a></p><h1>Kommende renn</h1><p class="liten">Hver side kan deles på sosiale medier.</p><ul>${rader}</ul></div></body></html>`;
}

// kommende: utdata fra lagKommende (med l.side). mappe: der renn/ skal ligge. baseUrl: sidens offentlige adresse.
let SKRIFTER = [];
let BLOKKERT = [];
export async function lagDelesider(kommende, { mappe, baseUrl = STANDARD_URL, lag = {}, blokkert = [] }) {
  BLOKKERT = blokkert;
  SKRIFTER = skriftfiler();
  LAG = lag;
  const Resvg = lastResvg();
  const logo = await readFile(path.join(HER, "..", "icon.svg"), "utf8");
  const lop = kommende.lop.filter((l) => l.side && (l.antall.M ?? 0) + (l.antall.K ?? 0) > 0);
  for (const l of lop) {
    const dir = path.join(mappe, l.side);
    await mkdir(dir, { recursive: true });
    const url = `${baseUrl}renn/${l.side}/`;
    let harBilde = false;
    if (Resvg) {
      try {
        const png = new Resvg(bildeSvg(kommende, l, logo), { font: { loadSystemFonts: true, fontFiles: SKRIFTER, defaultFontFamily: "DejaVu Sans" }, fitTo: { mode: "width", value: 1200 } }).render().asPng();
        await writeFile(path.join(dir, "bilde.png"), png);
        harBilde = true;
      } catch (feil) {
        logg(`  feil: delingsbilde ${l.navn}: ${feil.message}`);
      }
    }
    const bildeUrl = harBilde ? `${url}bilde.png?v=${encodeURIComponent(kommende.oppdatert.slice(0, 13))}` : `${baseUrl}icon-180.png`;
    await writeFile(path.join(dir, "index.html"), side(kommende, l, { url, bildeUrl, hovedUrl: baseUrl, harBilde }));
  }
  await writeFile(path.join(mappe, "index.html"), oversikt(kommende, lop, baseUrl));
  logg(`Delingssider: ${lop.length} renn${Resvg ? "" : " (uten delingsbilder: @resvg/resvg-js mangler)"}`);
  return lop.length;
}

export { bildeSvg };
// Bryter tekst i linjer på maks tegn (for SVG, som ikke bryter selv)
export function brytLinjer(tekst, maks, maksLinjer = 3) {
  const linjer = [];
  let linje = "";
  for (const ord of String(tekst).split(/\s+/)) {
    if (linje && (linje + " " + ord).length > maks) {
      linjer.push(linje);
      linje = ord;
    } else linje = linje ? `${linje} ${ord}` : ord;
  }
  if (linje) linjer.push(linje);
  if (linjer.length > maksLinjer) linjer.splice(maksLinjer - 1, linjer.length, kort(linjer.slice(maksLinjer - 1).join(" "), maks));
  return linjer;
}

// Ramme for Instagram-story (1080 × 1920): bakgrunn, logo øverst og adressen nederst. Innholdet legges i
// området y 300–1640, utenfor feltene Instagram dekker med profilnavn og svarfelt.
export const STORY = { W: 1080, H: 1920 };
export function storyRamme(innhold, logo, { adresse = "snovill-ranking-production.up.railway.app", topp = "" } = {}) {
  const { W, H } = STORY;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2e70"/><stop offset="0.55" stop-color="#1d5fd1"/><stop offset="1" stop-color="#3b8ae6"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <path d="M0 1700 L200 1620 L380 1680 L600 1580 L820 1660 L1080 1590 L1080 1920 L0 1920 Z" fill="#ffffff" opacity="0.10"/>
  <path d="M0 1780 L260 1720 L520 1770 L760 1700 L1080 1760 L1080 1920 L0 1920 Z" fill="#ffffff" opacity="0.10"/>
  <image x="80" y="190" width="76" height="76" href="data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}"/>
  <text x="176" y="244" font-size="40" font-weight="bold" fill="#ffffff">Snøvill-ranking</text>
  ${topp ? `<text x="${W - 80}" y="244" font-size="30" fill="#dbe7fb" text-anchor="end">${esc(topp)}</text>` : ""}
  ${innhold}
  <text x="${W / 2}" y="1700" font-size="30" fill="#ffffff" text-anchor="middle" opacity="0.9">${esc(adresse)}</text>
</svg>`;
}

export { esc, heltall, datoTekst, kort, NIVA, lastResvg, skriftfiler };
