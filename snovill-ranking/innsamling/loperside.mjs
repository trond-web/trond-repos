// Delingsside per løper i et renn: /renn/<renn>/<løper>/ og /renn/<renn>/<løper>/bilde.png.
// Serveren (server.mjs) lager dem ved behov fra data/resultater/<renn>.json (skrevet av resultatsider.mjs),
// så det ikke må lages tusenvis av filer ved hver innsamling. Facebook, Messenger, X, LinkedIn og Slack
// henter siden og bildet når lenken deles.
import { esc, heltall, datoTekst, kort, NIVA, lastResvg, skriftfiler } from "./delesider.mjs";
import { tidTekst } from "./resultatsider.mjs";

const kmTekst = (km) => String(Math.round(km * 10) / 10).replace(".", ",");
const msTid = (ms) => tidTekst(Math.round(ms / 100));
const pil = (d) => (d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : "=");

export function finnLoper(renn, slug) {
  for (const kj of ["M", "K"]) {
    const x = (renn[kj] ?? []).find((y) => y.s === slug);
    if (x) return { kj, x };
  }
  return null;
}

function underveisTekst(x) {
  if (!x.mellom?.length) return "";
  const siste = Math.max(...x.mellom.map((m) => m[0]));
  return x.mellom.map((m) => `${m[0] === siste && x.maal ? "Mål" : `${kmTekst(m[0])} km`}: ${m[1]}.`).join("  →  ");
}

function beskrivelse(renn, kj, x) {
  const deler = [`${x.plass}. av ${heltall(x.antall)} i ${renn.navn}${x.tid ? ` på ${tidTekst(x.tid)}` : ""}.`];
  if (x.rangert) deler.push(`Rangert ${x.rangert}. før start.`);
  if (x.foer && x.etter) deler.push(`Rankingen ${x.foer}. → ${x.etter}.`);
  else if (x.etter) deler.push(`Inn i rankingen som nr. ${x.etter}.`);
  if (x.klasse && x.klassePlass) deler.push(`${x.klassePlass}. i ${x.klasse}.`);
  return deler.join(" ");
}

export function loperSvg(renn, kj, x, logo) {
  const W = 1200, H = 630;
  const navn = kort(x.navn, 30);
  const navnStr = navn.length > 22 ? 58 : 68;
  const vinner = renn[`vinner${kj}`];
  const boks = (bx, tall, tekst, detalj) => `
    <rect x="${bx}" y="300" width="340" height="150" rx="18" fill="#ffffff" fill-opacity="0.13"/>
    <text x="${bx + 24}" y="368" font-size="${tall.length > 10 ? 38 : tall.length > 7 ? 44 : 54}" font-weight="bold" fill="#ffffff">${esc(tall)}</text>
    <text x="${bx + 24}" y="404" font-size="24" fill="#dbe7fb">${esc(tekst)}</text>
    <text x="${bx + 24}" y="434" font-size="22" fill="#f2c14e">${esc(detalj)}</text>`;
  const bak = x.plass === 1 ? "vinner" : vinner && x.tid ? `+${tidTekst(x.tid - vinner)}` : "";
  const ranking = x.foer && x.etter ? `${x.foer}. → ${x.etter}.` : x.etter ? `${x.etter}.` : "–";
  const rankingDetalj = x.foer && x.etter ? pil(x.foer - x.etter) : "første resultat";
  const rangert = x.rangert ? `${x.rangert}.` : "–";
  const rangertDetalj = x.ventet && x.ble ? (x.ventet === x.ble ? "= som ventet" : `${pil(x.ventet - x.ble)} mot ventet`) : "ikke rangert";
  const under = underveisTekst(x);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f3a8a"/><stop offset="1" stop-color="#2f7ad8"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect x="0" y="${H - 14}" width="${W}" height="14" fill="#f2c14e"/>
  <image x="60" y="40" width="56" height="56" href="data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}"/>
  <text x="130" y="80" font-size="28" font-weight="bold" fill="#ffffff">Snøvill-ranking</text>
  <text x="${W - 60}" y="80" font-size="24" fill="#dbe7fb" text-anchor="end">${esc(kort(`${renn.navn} · ${datoTekst(renn.dato)}`, 52))}</text>
  <text x="60" y="${navnStr === 68 ? 190 : 184}" font-size="${navnStr}" font-weight="bold" fill="#ffffff">${esc(navn)}</text>
  <text x="60" y="236" font-size="28" fill="#dbe7fb">${esc(kort([x.klubb, x.klasse].filter(Boolean).join("  ·  "), 60))}</text>
  ${boks(60, `${x.plass}.`, `av ${heltall(x.antall)}${x.tid ? ` · ${tidTekst(x.tid)}` : ""}`, bak)}
  ${boks(430, rangert, "rangert før start", rangertDetalj)}
  ${boks(800, ranking, "i rankingen før → etter", rankingDetalj)}
  ${under ? `<text x="60" y="${H - 92}" font-size="20" font-weight="bold" fill="#dbe7fb" letter-spacing="1">UNDERVEIS</text><text x="60" y="${H - 52}" font-size="26" fill="#ffffff">${esc(kort(under, 70))}</text>` : `<text x="60" y="${H - 52}" font-size="26" fill="#ffffff">${esc(`${renn.km ? `${kmTekst(renn.km)} km · ` : ""}${NIVA[renn.niva] ?? ""}`)}</text>`}
</svg>`;
}

const bildeLager = new Map();
let logoSvg = null;
export async function loperBilde(renn, kj, x, nokkel, lesLogo) {
  if (bildeLager.has(nokkel)) return bildeLager.get(nokkel);
  const Resvg = lastResvg();
  if (!Resvg) return null;
  logoSvg ??= await lesLogo();
  const png = new Resvg(loperSvg(renn, kj, x, logoSvg), { font: { loadSystemFonts: true, fontFiles: skriftfiler(), defaultFontFamily: "DejaVu Sans" }, fitTo: { mode: "width", value: 1200 } }).render().asPng();
  if (bildeLager.size > 400) bildeLager.delete(bildeLager.keys().next().value);
  bildeLager.set(nokkel, png);
  return png;
}

export function loperHtml(renn, kj, x, { url, bildeUrl, hovedUrl }) {
  const tittel = `${x.navn} – ${x.plass}. i ${renn.navn}`;
  const besk = beskrivelse(renn, kj, x);
  const delTekst = `${x.navn} ble ${x.plass}. i ${renn.navn}${x.tid ? ` (${tidTekst(x.tid)})` : ""}`;
  const u = encodeURIComponent(url);
  const appUrl = `${hovedUrl}?lop=${encodeURIComponent(renn.id)}`;
  const vinner = renn[`vinner${kj}`];
  const kort1 = (tall, tekst, detalj) => `<div><b>${esc(tall)}</b><span>${esc(tekst)}</span>${detalj ? `<em>${esc(detalj)}</em>` : ""}</div>`;
  const rader = (x.mellom ?? [])
    .map((m, k) => {
      const siste = Math.max(...x.mellom.map((y) => y[0]));
      const d = k ? x.mellom[k - 1][1] - m[1] : 0;
      return `<tr><td>${m[0] === siste && x.maal ? "Mål" : `${kmTekst(m[0])} km`}</td><td class="tall">${m[1]}.${k && d ? ` <span class="${d > 0 ? "opp" : "ned"}">${pil(d)}</span>` : ""}</td><td class="tall">${msTid(m[2])}</td></tr>`;
    })
    .join("");
  return `<!DOCTYPE html>
<html lang="no">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(tittel)} | Snøvill-ranking</title>
<meta name="description" content="${esc(besk)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Snøvill-ranking">
<meta property="og:locale" content="nb_NO">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(tittel)}">
<meta property="og:description" content="${esc(besk)}">
<meta property="og:image" content="${esc(bildeUrl)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/png">
<meta property="og:image:alt" content="${esc(`${x.navn}: ${x.plass}. i ${renn.navn}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(tittel)}">
<meta name="twitter:description" content="${esc(besk)}">
<meta name="twitter:image" content="${esc(bildeUrl)}">
<meta name="theme-color" content="#0f3a8a">
<link rel="icon" href="${esc(hovedUrl)}icon.svg" type="image/svg+xml">
<style>
:root { --bg: #f3f6f9; --flate: #fff; --tekst: #0e1a24; --dempet: #586a7a; --linje: #d9e1e8; --aksent: #1d5fd1; --opp: #2d7a4b; --ned: #b4232a; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --bg: #0e1a24; --flate: #15232f; --tekst: #e5edf4; --dempet: #95a6b5; --linje: #2a3a48; --aksent: #6aa5ff; --opp: #74d39b; --ned: #ff8a8f; } }
* { box-sizing: border-box; } [hidden] { display: none !important; }
body { margin: 0; background: var(--bg); color: var(--tekst); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
a { color: var(--aksent); }
.app { max-width: 720px; margin: 0 auto; padding: 16px 16px 40px; }
.topp { display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit; font-weight: 700; }
.topp img { width: 36px; height: 36px; border-radius: 9px; }
.helt { background: linear-gradient(#0f3a8a, #2f7ad8); color: #fff; border-radius: 16px; padding: 20px; margin: 14px 0; }
.helt h1 { margin: 4px 0; font-size: clamp(26px, 7vw, 40px); line-height: 1.15; overflow-wrap: anywhere; }
.helt .meta { color: #dbe7fb; }
.tall-rad { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; margin: 14px 0; }
.tall-rad div { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; }
.tall-rad b { font-size: 26px; } .tall-rad span { font-size: 14px; color: var(--dempet); } .tall-rad em { font-style: normal; font-size: 14px; font-weight: 600; }
.del { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.del a, .del button { font: inherit; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; min-height: 40px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--linje); background: var(--flate); color: var(--tekst); text-decoration: none; cursor: pointer; }
.del .hoved { background: var(--aksent); color: #fff; border-color: var(--aksent); }
table { width: 100%; border-collapse: collapse; background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; overflow: hidden; }
th, td { padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--linje); } tr:last-child td { border-bottom: 0; }
th { font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--dempet); }
.tall { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.opp { color: var(--opp); } .ned { color: var(--ned); }
.knapp-stor { display: block; text-align: center; margin: 18px 0; padding: 12px; border-radius: 12px; background: var(--aksent); color: #fff; font-weight: 700; text-decoration: none; }
.hint { color: var(--dempet); font-size: 14px; }
</style>
</head>
<body>
<div class="app">
  <a class="topp" href="${esc(hovedUrl)}"><img src="${esc(hovedUrl)}icon-180.png" alt="" width="36" height="36"> Snøvill-ranking</a>
  <section class="helt">
    <div class="meta">${esc([renn.navn, datoTekst(renn.dato), renn.km ? `${kmTekst(renn.km)} km` : null].filter(Boolean).join(" · "))}</div>
    <h1>${esc(x.navn)}</h1>
    <div class="meta">${esc([x.klubb, x.klasse].filter(Boolean).join(" · "))}</div>
  </section>
  <div class="tall-rad">
    ${kort1(`${x.plass}.`, `plass av ${heltall(x.antall)}`, [x.tid ? tidTekst(x.tid) : null, x.plass === 1 ? "vinner" : vinner && x.tid ? `+${tidTekst(x.tid - vinner)}` : null].filter(Boolean).join(" · "))}
    ${kort1(x.rangert ? `${x.rangert}.` : "–", "rangert før start", x.ventet && x.ble ? `ventet ${x.ventet}. blant de rangerte, ble ${x.ble}. ${pil(x.ventet - x.ble)}` : "ikke rangert før start")}
    ${kort1(x.foer && x.etter ? `${x.foer}. → ${x.etter}.` : x.etter ? `${x.etter}.` : "–", "i rankingen før → etter", x.foer && x.etter ? pil(x.foer - x.etter) : "første resultat i rankingen")}
    ${x.klasse && x.klassePlass ? kort1(`${x.klassePlass}.`, `i ${x.klasse}`, `av ${x.klasseAntall}`) : ""}
  </div>
  ${rader ? `<h2>Underveis</h2><table><thead><tr><th>Stasjon</th><th class="tall">Plass</th><th class="tall">Tid</th></tr></thead><tbody>${rader}</tbody></table>` : ""}
  <div class="del" aria-label="Del">
    <button type="button" class="hoved" id="del-native" hidden>Del</button>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://wa.me/?text=${encodeURIComponent(`${delTekst} ${url}`)}" target="_blank" rel="noopener">WhatsApp</a>
    <a href="https://twitter.com/intent/tweet?url=${u}&amp;text=${encodeURIComponent(delTekst)}" target="_blank" rel="noopener">X</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
    <button type="button" id="kopier">Kopier lenke</button>
  </div>
  <a class="knapp-stor" href="${esc(appUrl)}">Se hele resultatlisten og ${esc(x.navn.split(" ")[0])}s løperkort ›</a>
  <p class="hint">Snøvill-ranking rangerer turrenn- og langløpere etter resultatene. Rangert før start er rankingen av de påmeldte på formpoeng.</p>
</div>
<script>
(function () {
  var url = ${JSON.stringify(url)}, tekst = ${JSON.stringify(delTekst)};
  var nativ = document.getElementById("del-native");
  if (navigator.share) { nativ.hidden = false; nativ.addEventListener("click", function () { navigator.share({ title: document.title, text: tekst, url: url }).catch(function () {}); }); }
  document.getElementById("kopier").addEventListener("click", function () {
    var k = this, ferdig = function () { k.textContent = "Kopiert ✓"; setTimeout(function () { k.textContent = "Kopier lenke"; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(ferdig, function () { window.prompt("Kopier lenken:", url); }); else window.prompt("Kopier lenken:", url);
  });
})();
</script>
</body>
</html>`;
}
