// Delingssider for resultater: én side per avsluttet renn de siste 60 dagene, med forhåndsbilde (Open Graph)
// som Facebook, Messenger, X, LinkedIn og Slack viser når lenken deles. Siden legges på samme adresse som
// delingssiden rennet hadde før start (renn/<navn>-<dato>/), så en lenke delt før rennet viser resultatene etterpå.
//
//   renn/<adresse>/index.html – pallen, topp 10, nøkkeltall og ranking mot resultat
//   renn/<adresse>/bilde.png  – delingsbilde 1200 × 630
//   data/resultatsider.json   – renn-id -> adresse, til Del-knappen i appen
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esc, heltall, datoTekst, kort, NIVA, lastResvg, skriftfiler, brytLinjer, storyRamme } from "./delesider.mjs";
import { sidenavn } from "./kommende.mjs";
import { logg, foldTekst } from "./felles.mjs";
import { penNavn } from "./live.mjs";
import { aldersvekt } from "./poeng.mjs";

const HER = path.dirname(fileURLToPath(import.meta.url));

// Tid i tideler -> 1:02:03 / 52:45
export function tidTekst(t) {
  if (!t) return "";
  const s = Math.round(t / 10);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sek = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sek).padStart(2, "0")}` : `${m}:${String(sek).padStart(2, "0")}`;
}

const norm = (s) => String(s ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// Resultatlistene for ett renn fra rankingen: { M: [{ navn, klubb, nasjon, fodt, plass, tid }], K }
function resultater(ranking, i) {
  const ut = {};
  for (const kj of ["M", "K"]) {
    ut[kj] = [];
    for (const p of ranking[kj]) for (const x of p[7]) if (x[0] === i) ut[kj].push({ navn: p[0], klubb: p[1], nasjon: p[2], fodt: p[3], plass: x[1], tid: x[2] });
    ut[kj].sort((a, b) => a.plass - b.plass || a.tid - b.tid);
  }
  return ut;
}

// Prognosen mot resultatet (samme regning som i appen: plassene blant de rangerte som fullførte)
export function sammenlign(prognose, liste) {
  if (!prognose?.length || !liste.length) return null;
  const medFodt = new Map(), utenFodt = new Map();
  prognose.forEach((p, i) => {
    medFodt.set(`${norm(p[0])}|${p[2] ?? ""}`, i);
    const k = norm(p[0]);
    utenFodt.set(k, utenFodt.has(k) ? -1 : i);
  });
  const brukt = new Set(), med = [];
  for (const r of liste) {
    let i = medFodt.get(`${norm(r.navn)}|${r.fodt ?? ""}`);
    if (i === undefined) i = utenFodt.get(norm(r.navn));
    if (i === undefined || i < 0 || brukt.has(i)) continue;
    brukt.add(i);
    med.push({ r, forventet: i + 1 });
  }
  if (med.length < 3) return null;
  [...med].sort((a, b) => a.forventet - b.forventet).forEach((x, i) => (x.fRel = i + 1));
  med.forEach((x, i) => (x.rel = i + 1));
  const topp = (k) => med.filter((x) => x.fRel <= k && x.rel <= k).length;
  const fav = med.find((x) => x.forventet === 1);
  return {
    n: med.length,
    pall: topp(Math.min(3, med.length)),
    topp10: topp(Math.min(10, med.length)),
    topp10Av: Math.min(10, med.length),
    eksakt: med.filter((x) => x.fRel === x.rel).length,
    favoritt: { navn: prognose[0][0], plass: fav?.r.plass ?? null },
    overraskelse: med.filter((x) => x.rel <= 10).sort((a, b) => b.fRel - b.rel - (a.fRel - a.rel))[0] ?? null,
  };
}

// ---------- Løperdata til delingssidene per løper (lages av serveren ved behov, se innsamling/loperside.mjs) ----------

// Plass i rankingen før og etter rennet: summen av de beste resultatene før rennets dato / til og med rennet
function rankingRundt(ranking, i, kj) {
  const lop = ranking.lop, dato = lop[i].dato, n = ranking.regler?.besteAntall ?? 8;
  const sum = (x) => x.sort((a, b) => b - a).slice(0, n).reduce((s, v) => s + v, 0);
  // Den løpende rankingen vekter eldre resultater etter alderen på rennets dato
  const vekt = lop.map((y) => (ranking.periode?.aldring ? aldersvekt((Date.parse(dato) - Date.parse(y.dato)) / 86_400_000) : 1));
  const foer = [], etter = [];
  for (const p of ranking[kj]) {
    const f = [], e = [];
    for (const r of p[7]) {
      const d = lop[r[0]].dato, v = r[3] * vekt[r[0]];
      if (d < dato) f.push(v);
      if (d < dato || r[0] === i || (d === dato && r[0] < i)) e.push(v);
    }
    foer.push(sum(f));
    etter.push(sum(e));
  }
  const plass = (verdier) => {
    const sortert = [...verdier].sort((a, b) => b - a);
    return (v) => (v > 0 ? sortert.findIndex((x) => x <= v) + 1 : null);
  };
  const senere = lop.some((y, j) => y.dato > dato || (y.dato === dato && j > i));
  const pf = plass(foer), pe = plass(etter);
  return (idx) => ({ foer: pf(foer[idx]), etter: senere ? pe(etter[idx]) : idx + 1 });
}

function loperdata(ranking, i, prognose, live) {
  const ut = {};
  for (const kj of ["M", "K"]) {
    const rundt = rankingRundt(ranking, i, kj);
    const liste = [];
    ranking[kj].forEach((p, idx) => {
      const x = p[7].find((r) => r[0] === i);
      if (x) liste.push({ idx, p, plass: x[1], tid: x[2], poeng: x[3] });
    });
    liste.sort((a, b) => a.plass - b.plass || a.tid - b.tid);
    const s = sammenlignMed(prognose?.[kj], liste.map((y) => ({ navn: y.p[0], fodt: y.p[3], plass: y.plass })));
    const liveRader = new Map((live?.[kj]?.rader ?? []).map((r) => [norm(penNavn(r[0])), r]));
    const brukt = new Map();
    ut[kj] = liste.map((y, k) => {
      let slug = foldTekst(y.p[0]).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "loper";
      const n = (brukt.get(slug) ?? 0) + 1;
      brukt.set(slug, n);
      if (n > 1) slug = `${slug}-${n}`;
      const m = s?.perNavn.get(k);
      const rr = rundt(y.idx);
      const lv = liveRader.get(norm(y.p[0]));
      const klasse = lv?.[8] || null;
      const iKlassen = klasse ? live[kj].rader.filter((r) => r[8] === klasse && r[7]) : [];
      return {
        s: slug, navn: y.p[0], klubb: y.p[1], plass: y.plass, tid: y.tid, poeng: y.poeng, antall: liste.length,
        rangert: m?.forventet ?? null, ventet: m?.fRel ?? null, ble: m?.rel ?? null,
        foer: rr.foer, etter: rr.etter, mellom: lv?.[9]?.length ? lv[9] : null, maal: lv?.[7] ?? 0,
        klasse, klassePlass: klasse ? iKlassen.indexOf(lv) + 1 || null : null, klasseAntall: iKlassen.length || null,
      };
    });
    ut[`vinner${kj}`] = liste[0]?.tid ?? null;
  }
  return ut;
}

// Som sammenlign, men med oppslag fra plass i listen til prognosetallene
function sammenlignMed(prognose, liste) {
  if (!prognose?.length || liste.length < 3) return null;
  const medFodt = new Map(), utenFodt = new Map();
  prognose.forEach((p, i) => {
    medFodt.set(`${norm(p[0])}|${p[2] ?? ""}`, i);
    const k = norm(p[0]);
    utenFodt.set(k, utenFodt.has(k) ? -1 : i);
  });
  const brukt = new Set(), med = [];
  liste.forEach((r, k) => {
    let i = medFodt.get(`${norm(r.navn)}|${r.fodt ?? ""}`);
    if (i === undefined) i = utenFodt.get(norm(r.navn));
    if (i === undefined || i < 0 || brukt.has(i)) return;
    brukt.add(i);
    med.push({ k, forventet: i + 1 });
  });
  [...med].sort((a, b) => a.forventet - b.forventet).forEach((x, i) => (x.fRel = i + 1));
  med.forEach((x, i) => (x.rel = i + 1));
  return { perNavn: new Map(med.map((x) => [x.k, x])) };
}

// ---------- Delingsbilde ----------

function bildeSvg(l, res, s, logo) {
  const W = 1200, H = 630;
  const tittel = kort(l.navn, 40);
  const tittelStr = tittel.length > 28 ? 58 : 70;
  const meta = ["Resultater", datoTekst(l.dato), l.km ? `${l.km} km` : null].filter(Boolean).join("  ·  ");
  const farge = ["#f2c14e", "#dfe6ee", "#e8a16e"];
  const kolonne = (kj, x) => {
    const liste = res[kj].slice(0, 5);
    const vinner = liste[0]?.tid;
    const linjer = liste.length
      ? liste
          .map((r, i) => {
            const y = 318 + i * 46;
            const tid = i === 0 ? tidTekst(r.tid) : `+${tidTekst(r.tid - vinner)}`;
            return `<text x="${x}" y="${y}" font-size="30" fill="#ffffff"><tspan font-weight="bold" fill="${farge[i] ?? "#dbe7fb"}">${r.plass}.</tspan> ${esc(kort(r.navn, 21))}</text><text x="${x + 500}" y="${y}" font-size="26" fill="#dbe7fb" text-anchor="end">${tid}</text>`;
          })
          .join("")
      : `<text x="${x}" y="318" font-size="28" fill="#dbe7fb">Ingen resultater</text>`;
    return `<text x="${x}" y="268" font-size="24" font-weight="bold" fill="#dbe7fb" letter-spacing="1">${kj === "M" ? "MENN" : "KVINNER"}</text>${linjer}`;
  };
  const iMal = res.M.length + res.K.length;
  const sM = s.M;
  const bunn = [
    `${heltall(iMal)} fullførte`,
    sM ? `rankingen traff ${sM.topp10} av ${sM.topp10Av} i topp ${sM.topp10Av}` : null,
    sM?.favoritt.plass === 1 ? "favoritten vant" : null,
  ]
    .filter(Boolean)
    .join("  ·  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f3a8a"/><stop offset="1" stop-color="#2f7ad8"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <path d="M0 560 L240 500 L420 540 L640 470 L880 530 L1200 480 L1200 630 L0 630 Z" fill="#ffffff" opacity="0.12"/>
  <rect x="0" y="${H - 14}" width="${W}" height="14" fill="#f2c14e"/>
  <image x="60" y="44" width="64" height="64" href="data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}"/>
  <text x="140" y="88" font-size="30" font-weight="bold" fill="#ffffff">Snøvill-ranking</text>
  <text x="${W - 60}" y="88" font-size="24" fill="#dbe7fb" text-anchor="end">${esc(NIVA[l.niva] ?? "Resultater")}</text>
  <text x="60" y="${tittelStr === 70 ? 182 : 176}" font-size="${tittelStr}" font-weight="bold" fill="#ffffff">${esc(tittel)}</text>
  <text x="60" y="222" font-size="28" fill="#dbe7fb">${esc(meta)}</text>
  ${kolonne("M", 60)}
  ${kolonne("K", 640)}
  <text x="60" y="${H - 44}" font-size="26" fill="#ffffff">${esc(bunn)}</text>
</svg>`;
}

// ---------- Instagram-story (1080 × 1920) ----------

const MEDALJE = ["#f2c14e", "#dfe6ee", "#e8a16e"];
export function storySvg(l, res, s, logo) {
  const tittel = brytLinjer(l.navn, 20, 2);
  const tStr = tittel.length > 1 ? 82 : 92;
  let y = 400;
  const tittelSvg = tittel.map((t, i) => `<text x="80" y="${y + i * (tStr + 8)}" font-size="${tStr}" font-weight="bold" fill="#ffffff">${esc(t)}</text>`).join("");
  y += (tittel.length - 1) * (tStr + 8) + 70;
  const meta = [datoTekst(l.dato), l.km ? `${l.km} km` : null].filter(Boolean).join("  ·  ");
  let ut = `${tittelSvg}<text x="80" y="${y}" font-size="38" fill="#dbe7fb">${esc(meta)}</text>`;
  y += 80;
  for (const kj of ["M", "K"]) {
    const liste = res[kj].slice(0, 3);
    if (!liste.length) continue;
    ut += `<text x="80" y="${y}" font-size="32" font-weight="bold" fill="#dbe7fb" letter-spacing="2">${kj === "M" ? "MENN" : "KVINNER"}</text>`;
    y += 30;
    const vinner = liste[0].tid;
    liste.forEach((r, i) => {
      const tid = i === 0 ? tidTekst(r.tid) : `+${tidTekst(r.tid - vinner)}`;
      ut += `<rect x="80" y="${y}" width="920" height="106" rx="22" fill="#ffffff" fill-opacity="${i === 0 ? 0.2 : 0.12}"/>
        <circle cx="146" cy="${y + 53}" r="34" fill="${MEDALJE[i]}"/><text x="146" y="${y + 66}" font-size="36" font-weight="bold" fill="#0b2e70" text-anchor="middle">${r.plass}</text>
        <text x="210" y="${y + 50}" font-size="38" font-weight="bold" fill="#ffffff">${esc(kort(r.navn, 24))}</text>
        <text x="210" y="${y + 88}" font-size="28" fill="#dbe7fb">${esc(kort(r.klubb || r.nasjon || "", 34))}</text>
        <text x="970" y="${y + 66}" font-size="36" fill="#ffffff" text-anchor="end">${tid}</text>`;
      y += 120;
    });
    y += 50;
  }
  const iMal = res.M.length + res.K.length;
  const linjer = [`🏁 ${heltall(iMal)} fullførte`];
  if (s.M) linjer.push(`🔮 Rankingen traff ${s.M.topp10} av ${s.M.topp10Av} i topp ${s.M.topp10Av}`);
  if (s.M?.favoritt?.plass === 1) linjer.push("⭐ Favoritten vant");
  // Emoji tegnes ikke av alle skrifter: én linje per tall, uten emoji
  // Aldri oppå pallen: tall som ikke får plass over adressen, droppes
  y += 10;
  linjer.filter((_, i) => y + i * 50 <= 1640).forEach((t, i) => (ut += `<text x="80" y="${y + i * 50}" font-size="34" fill="#ffffff">${esc(t.replace(/^\S+\s/, ""))}</text>`));
  return storyRamme(ut, logo, { topp: NIVA[l.niva] ?? "Resultater" });
}

// ---------- Siden ----------

function tabell(liste) {
  if (!liste.length) return `<p class="hint">Ingen resultater.</p>`;
  const vinner = liste[0].tid;
  return `<table><thead><tr><th class="tall">#</th><th>Løper</th><th class="tall">Tid</th></tr></thead><tbody>${liste
    .slice(0, 10)
    .map((r, i) => `<tr><td class="tall${r.plass <= 3 ? ` p${r.plass}` : ""}">${["🥇", "🥈", "🥉"][r.plass - 1] ?? `${r.plass}.`}</td><td><span class="navn">${esc(r.navn)}</span><span class="liten">${esc([r.klubb, r.nasjon].filter(Boolean).join(" · "))}</span></td><td class="tall">${i === 0 ? tidTekst(r.tid) : `+${tidTekst(r.tid - vinner)}`}</td></tr>`)
    .join("")}</tbody></table>`;
}

function prognoseBoks(s, kj) {
  if (!s) return "";
  const pst = (x) => `${Math.round(x * 100)} %`;
  const fav = s.favoritt.plass ? (s.favoritt.plass === 1 ? "vant" : `ble nr. ${s.favoritt.plass}`) : "fullførte ikke";
  const o = s.overraskelse && s.overraskelse.fRel - s.overraskelse.rel >= 3 ? `<li>🚀 <b>${esc(s.overraskelse.r.navn)}</b> var rangert ${s.overraskelse.forventet}. og ble ${s.overraskelse.r.plass}.</li>` : "";
  return `<div class="pg"><h3>${kj === "M" ? "Menn" : "Kvinner"}</h3>
    <div class="tall-rad"><div><b>${s.pall} av ${Math.min(3, s.n)}</b><span>på pallen tippet riktig</span></div><div><b>${s.topp10} av ${s.topp10Av}</b><span>i topp ${s.topp10Av} tippet riktig</span></div><div><b>🎯 ${s.eksakt}</b><span>eksakte treff (${pst(s.eksakt / s.n)})</span></div></div>
    <ul class="pg-liste"><li>⭐ Favoritten <b>${esc(s.favoritt.navn)}</b> ${fav}.</li>${o}</ul></div>`;
}

function side(l, res, s, { url, bildeUrl, hovedUrl, harBilde }) {
  const vinnere = ["M", "K"].map((kj) => res[kj][0]).filter(Boolean);
  const tittel = `${l.navn} ${l.dato.slice(0, 4)} – resultater | Snøvill-ranking`;
  const besk = [
    `${datoTekst(l.dato)}${l.km ? ` · ${l.km} km` : ""}${l.sted ? ` · ${l.sted}` : ""}.`,
    vinnere.length ? `Vinnere: ${vinnere.map((v) => `${v.navn} (${tidTekst(v.tid)})`).join(" og ")}.` : "",
    `${heltall(res.M.length + res.K.length)} fullførte.`,
    s.M ? `Rankingen før start traff ${s.M.topp10} av ${s.M.topp10Av} i topp ${s.M.topp10Av} for menn.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const delTekst = `${l.navn}: ${vinnere.map((v) => v.navn).join(" og ")} vant${vinnere.length > 1 ? "" : ""}. Resultater og ranking mot resultat på Snøvill-ranking`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(delTekst);
  const appUrl = `${hovedUrl}?lop=${encodeURIComponent(l.id)}`;
  return `<!DOCTYPE html>
<html lang="no">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(tittel)}</title>
<meta name="description" content="${esc(besk)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Snøvill-ranking">
<meta property="og:locale" content="nb_NO">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(`🏁 ${l.navn} – resultater`)}">
<meta property="og:description" content="${esc(besk)}">
<meta property="og:image" content="${esc(bildeUrl)}">
${harBilde ? `<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:type" content="image/png">` : ""}
<meta property="og:image:alt" content="${esc(`${l.navn}: topp 5 for menn og kvinner`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(`🏁 ${l.navn} – resultater`)}">
<meta name="twitter:description" content="${esc(besk)}">
<meta name="twitter:image" content="${esc(bildeUrl)}">
<meta name="theme-color" content="#0f3a8a">
<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../../icon-180.png">
<style>
:root { --bg: #f3f6f9; --flate: #fff; --flate2: #eaf0f5; --tekst: #0e1a24; --dempet: #586a7a; --linje: #d9e1e8; --aksent: #1d5fd1; --gull: #b7860b; --solv: #7b8794; --bronse: #a35c2b; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --bg: #0e1a24; --flate: #15232f; --flate2: #1d2d3a; --tekst: #e5edf4; --dempet: #95a6b5; --linje: #2a3a48; --aksent: #6aa5ff; --gull: #f2c14e; --solv: #c2ccd6; --bronse: #e09461; } }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; background: var(--bg); color: var(--tekst); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
a { color: var(--aksent); }
.app { max-width: 900px; margin: 0 auto; padding: 16px 16px 40px; }
.topp { display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit; font-weight: 700; }
.topp img { width: 36px; height: 36px; border-radius: 9px; }
.helt { background: linear-gradient(#0f3a8a, #2f7ad8); color: #fff; border-radius: 16px; padding: 20px; margin: 14px 0; }
.helt h1 { margin: 6px 0 4px; font-size: clamp(26px, 6vw, 40px); line-height: 1.15; overflow-wrap: anywhere; }
.helt .meta { color: #dbe7fb; }
.merke { display: inline-block; font-size: 12px; font-weight: 700; padding: 2px 9px; border-radius: 999px; background: rgba(255,255,255,0.18); }
.vinnere { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin-top: 14px; }
.vinnere div { background: rgba(255,255,255,0.14); border-radius: 12px; padding: 10px 12px; }
.vinnere b { display: block; font-size: 20px; overflow-wrap: anywhere; }
.vinnere span { color: #dbe7fb; font-size: 14px; }
.tall-rad { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin: 10px 0; }
.tall-rad div { background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; padding: 10px 12px; }
.tall-rad b { display: block; font-size: 22px; }
.tall-rad span { font-size: 13px; color: var(--dempet); }
.del { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.del a, .del button { font: inherit; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; min-height: 40px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--linje); background: var(--flate); color: var(--tekst); text-decoration: none; cursor: pointer; }
.del .hoved { background: var(--aksent); color: #fff; border-color: var(--aksent); }
.kolonner { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 700px) { .kolonner { grid-template-columns: 1fr; } }
h2 { font-size: 18px; margin: 18px 0 8px; } h3 { font-size: 16px; margin: 8px 0 4px; }
table { width: 100%; border-collapse: collapse; background: var(--flate); border: 1px solid var(--linje); border-radius: 12px; overflow: hidden; }
th, td { padding: 7px 10px; text-align: left; border-bottom: 1px solid var(--linje); }
th { font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--dempet); background: var(--flate2); }
tr:last-child td { border-bottom: 0; }
.tall { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.navn { display: block; font-weight: 600; overflow-wrap: anywhere; }
.liten { display: block; font-size: 12px; color: var(--dempet); overflow-wrap: anywhere; }
.p1 { color: var(--gull); } .p2 { color: var(--solv); } .p3 { color: var(--bronse); }
.hint { color: var(--dempet); font-size: 14px; }
.pg-liste { list-style: none; padding: 0; margin: 6px 0 0; display: grid; gap: 6px; }
.pg-liste li { background: var(--flate); border: 1px solid var(--linje); border-radius: 10px; padding: 8px 10px; }
.knapp-stor { display: block; text-align: center; margin: 18px 0; padding: 12px; border-radius: 12px; background: var(--aksent); color: #fff; font-weight: 700; text-decoration: none; }
</style>
</head>
<body>
<div class="app">
  <a class="topp" href="${esc(hovedUrl)}"><img src="../../icon-180.png" alt="" width="36" height="36"> Snøvill-ranking</a>
  <section class="helt">
    <span class="merke">🏁 Resultater${NIVA[l.niva] ? ` · ${esc(NIVA[l.niva])}` : ""}</span>
    <h1>${esc(l.navn)}</h1>
    <div class="meta">${esc([datoTekst(l.dato), l.km ? `${l.km} km` : null, l.sted].filter(Boolean).join(" · "))} · ${heltall(res.M.length + res.K.length)} fullførte</div>
    <div class="vinnere">${["M", "K"]
      .filter((kj) => res[kj][0])
      .map((kj) => `<div><span>🥇 Vinner ${kj === "M" ? "menn" : "kvinner"}</span><b>${esc(res[kj][0].navn)}</b><span>${tidTekst(res[kj][0].tid)}${l.km && res[kj][0].tid ? ` · ${(l.km / (res[kj][0].tid / 36000)).toLocaleString("nb-NO", { maximumFractionDigits: 1 })} km/t` : ""}</span></div>`)
      .join("")}</div>
  </section>
  <div class="del" aria-label="Del resultatene">
    <button type="button" class="hoved" id="del-native" hidden>Del</button>
    <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://wa.me/?text=${encodeURIComponent(`${delTekst} ${url}`)}" target="_blank" rel="noopener">WhatsApp</a>
    <a href="https://twitter.com/intent/tweet?url=${u}&amp;text=${t}" target="_blank" rel="noopener">X</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
    <button type="button" id="kopier">Kopier lenke</button>
  </div>
  <div class="kolonner">
    <div><h2>Topp 10 menn</h2>${tabell(res.M)}</div>
    <div><h2>Topp 10 kvinner</h2>${tabell(res.K)}</div>
  </div>
  ${s.M || s.K ? `<h2>🔮 Ranking mot resultat</h2><p class="hint">Rankingen før start (påmeldte sortert på formpoeng) mot hvordan det gikk, blant de rangerte som fullførte.</p><div class="kolonner">${prognoseBoks(s.M, "M")}${prognoseBoks(s.K, "K")}</div>` : ""}
  <a class="knapp-stor" href="${esc(appUrl)}">Se hele resultatlisten, løpsutvikling og poeng ›</a>
  <p class="hint">Snøvill-ranking rangerer turrenn- og langløpere i Norge og Norden etter resultatene. Tidene er fra arrangørens tidtaking.</p>
</div>
<script>
(function () {
  var url = ${JSON.stringify(url)}, tekst = ${JSON.stringify(delTekst)};
  var nativ = document.getElementById("del-native");
  if (navigator.share) {
    nativ.hidden = false;
    nativ.addEventListener("click", function () { navigator.share({ title: document.title, text: tekst, url: url }).catch(function () {}); });
  }
  document.getElementById("kopier").addEventListener("click", function () {
    var k = this;
    var ferdig = function () { k.textContent = "Kopiert ✓"; setTimeout(function () { k.textContent = "Kopier lenke"; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(ferdig, function () { window.prompt("Kopier lenken:", url); });
    else window.prompt("Kopier lenken:", url);
  });
})();
</script>
</body>
</html>`;
}

// rankinger: Map sesong -> ranking. opptatt: adresser som allerede brukes av delingssider for kommende renn.
// Delingssider per løper gjelder fra Romjulsrennet 2026 og alle renn etter det (også når de er eldre enn `dager`)
export const LOPERSIDER_FRA = "2026-12-30";

export async function lagResultatsider(rankinger, { mappe, dataMappe, prognoseMappe, baseUrl, iDag, dager = 60, opptatt = new Set() }) {
  const Resvg = lastResvg();
  const skrifter = skriftfiler();
  const logo = await readFile(path.join(HER, "..", "icon.svg"), "utf8");
  const fra = [new Date(Date.parse(iDag) - dager * 864e5).toISOString().slice(0, 10), LOPERSIDER_FRA].sort()[0];
  const sett = new Set(), kart = {};
  for (const [, r] of rankinger) {
    for (const [i, l] of r.lop.entries()) {
      if (l.dato < fra || l.dato > iDag || sett.has(l.id) || l.antall.M + l.antall.K < 5) continue;
      sett.add(l.id);
      const res = resultater(r, i);
      let prognose = null;
      const fil = path.join(prognoseMappe, `${l.id}.json`);
      if (existsSync(fil)) prognose = await readFile(fil, "utf8").then(JSON.parse).catch(() => null);
      const s = { M: sammenlign(prognose?.M, res.M), K: sammenlign(prognose?.K, res.K) };
      let adresse = sidenavn(l.navn, l.dato);
      if (opptatt.has(adresse)) adresse = `${adresse}-resultat`;
      const n = Object.values(kart).filter((a) => a === adresse || a.startsWith(`${adresse}-`)).length;
      if (n) adresse = `${adresse}-${n + 1}`;
      kart[l.id] = adresse;
      const dir = path.join(mappe, adresse);
      await mkdir(dir, { recursive: true });
      const url = `${baseUrl}renn/${adresse}/`;
      let harBilde = false;
      if (Resvg) {
        try {
          const png = new Resvg(bildeSvg(l, res, s, logo), { font: { loadSystemFonts: true, fontFiles: skrifter, defaultFontFamily: "DejaVu Sans" }, fitTo: { mode: "width", value: 1200 } }).render().asPng();
          await writeFile(path.join(dir, "bilde.png"), png);
          harBilde = true;
          const story = new Resvg(storySvg(l, res, s, logo), { font: { loadSystemFonts: true, fontFiles: skrifter, defaultFontFamily: "DejaVu Sans" }, fitTo: { mode: "width", value: 1080 } }).render().asPng();
          await writeFile(path.join(dir, "story.png"), story);
        } catch (feil) {
          logg(`  feil: resultatbilde ${l.navn}: ${feil.message}`);
        }
      }
      const versjon = `${res.M.length + res.K.length}-${prognose?.lagret?.slice(0, 10) ?? ""}`;
      const bildeUrl = harBilde ? `${url}bilde.png?v=${encodeURIComponent(versjon)}` : `${baseUrl}icon-180.png`;
      await writeFile(path.join(dir, "index.html"), side(l, res, s, { url, bildeUrl, hovedUrl: baseUrl, harBilde }));
      // Løperdata til delingssidene per løper
      if (l.dato >= LOPERSIDER_FRA) try {
        const liveFil = path.join(path.dirname(prognoseMappe), "live", `${l.id}.json`);
        const live = existsSync(liveFil) ? await readFile(liveFil, "utf8").then(JSON.parse).catch(() => null) : null;
        const data = loperdata(r, i, prognose, live);
        await mkdir(path.join(dataMappe, "resultater"), { recursive: true });
        await writeFile(path.join(dataMappe, "resultater", `${adresse}.json`), JSON.stringify({ id: l.id, navn: l.navn, dato: l.dato, km: l.km ?? null, sted: l.sted ?? null, niva: l.niva, adresse, ...data }));
      } catch (feil) {
        logg(`  feil: løperdata ${l.navn}: ${feil.message}`);
      }
    }
  }
  await mkdir(dataMappe, { recursive: true });
  await writeFile(path.join(dataMappe, "resultatsider.json"), JSON.stringify({ oppdatert: new Date().toISOString(), sider: kart }));
  logg(`Resultatsider: ${Object.keys(kart).length} renn${Resvg ? "" : " (uten delingsbilder)"}`);
  return kart;
}

export { bildeSvg as resultatBildeSvg };
