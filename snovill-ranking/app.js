"use strict";

// Snøvill-ranking: viser rankingfilene som innsamlingen (innsamling/hent.mjs) lager.
// Feltene i rankingfilen: løper = [navn, klubb, nasjon, født, poeng, antallLøp, bestePlass, resultater]
//                         resultat = [løpsindeks, plass, tid i tideler, poeng, teller (1/0)]

const SIDE = 100;
const tilstand = { data: null, sesong: null, kjonn: "M", vist: SIDE, lopIndeks: null };
const $ = (s) => document.querySelector(s);

const MANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
const KORT_MND = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];
const tallFormat = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const heltall = new Intl.NumberFormat("nb-NO");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function tid(tideler) {
  const t = Math.round(tideler / 10);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

function dato(iso, kort = false) {
  const [a, m, d] = iso.split("-").map(Number);
  return kort ? `${d}. ${KORT_MND[m - 1]}` : `${d}. ${MANEDER[m - 1]} ${a}`;
}

function merke(niva) {
  const tekst = { pro: "Pro Tour", challengers: "Challengers", fis: "FIS", turrenn: "Turrenn", kort: "Kort renn" }[niva] ?? niva;
  return `<span class="merke ${niva === "kort" ? "kortrenn" : esc(niva)}">${esc(tekst)}</span>`;
}

function plassKlasse(p) {
  return p <= 3 ? `plass-${p}` : "";
}

function vinterAr() {
  return Number(tilstand.sesong.slice(0, 4)) + 1;
}

function alder(fodt) {
  return fodt ? vinterAr() - fodt : null;
}

// ---------- Lasting ----------

async function hentJson(url) {
  const svar = await fetch(url, { cache: "no-cache" });
  if (!svar.ok) throw new Error(`${url}: HTTP ${svar.status}`);
  return svar.json();
}

async function start() {
  try {
    const oversikt = await hentJson("data/sesonger.json");
    const valg = $("#sesong");
    valg.innerHTML = oversikt.sesonger.map((s) => `<option value="${esc(s.sesong)}">${esc(s.navn)}</option>`).join("");
    const fraAdresse = new URLSearchParams(location.search).get("sesong");
    // Siden åpner på inneværende (nyeste) sesong. ?sesong=2025-26 i adressen åpner en annen.
    const forvalgt = oversikt.sesonger.find((s) => s.sesong === fraAdresse) ?? oversikt.sesonger[0];
    if (!forvalgt) throw new Error("Ingen sesonger med resultater ennå");
    valg.value = forvalgt.sesong;
    valg.addEventListener("change", () => lastSesong(valg.value));
    await Promise.all([lastLaglogoer(), lastSikkerhet()]);
    await lastSesong(forvalgt.sesong);
    if (forvalgt === oversikt.sesonger[0]) visFramgang();
    apneFraAdresse();
  } catch (feil) {
    $("#status").textContent = "klarte ikke å laste data";
    $("#rankingtabell tbody").innerHTML = `<tr><td colspan="6" class="tom">${esc(feil.message)}</td></tr>`;
  }
}

// ---------- Angrepne kildesider ----------
// data/sikkerhet.json sier om en kildes nettside er angrepet (f.eks. EQ Timing med ClickFix i desember 2026).
// Da skjules lenkene dit.
const sikkerhet = { blokkert: [] };

async function lastSikkerhet() {
  try {
    const data = await hentJson("data/sikkerhet.json");
    sikkerhet.blokkert = Object.entries(data ?? {}).filter(([, v]) => v.blokkert).map(([domene, v]) => ({ domene, unntak: v.unntak ?? [] }));
  } catch {
    sikkerhet.blokkert = [];
  }
  // Statiske lenker (bunnteksten) til blokkerte domener blir ren tekst
  document.querySelectorAll("a[href]").forEach((a) => {
    if (erBlokkertUrl(a.href)) a.replaceWith(document.createTextNode(a.textContent));
  });
}

function erBlokkertUrl(url) {
  try {
    const host = new URL(url, location.href).hostname;
    return sikkerhet.blokkert.some(({ domene, unntak }) => (host === domene || host.endsWith(`.${domene}`)) && !unntak.includes(host));
  } catch {
    return false;
  }
}

// Ekstern lenke, eller tom tekst hvis domenet er blokkert
const ekstern = (url, tekst) => (url && !erBlokkertUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${tekst}</a>` : "");

// ---------- Laglogoer (Ski Classics Pro Teams denne sesongen) ----------
const laginfo = { data: null };

async function lastLaglogoer() {
  try {
    laginfo.data = await hentJson("data/lag.json");
  } catch {
    laginfo.data = null; // uten logoer virker alt som før
  }
}

// <img> med lagets logo, eller tom tekst. kode = lagkoden (f.eks. "ENG").
function laglogo(kode, klasse = "laglogo") {
  const l = kode && laginfo.data?.lag?.[kode];
  if (!l?.logo) return "";
  return `<img class="${klasse}" src="data/${esc(l.logo)}" alt="${esc(l.navn)}" title="${esc(l.navn)}" loading="lazy" decoding="async">`;
}

// Lagkode for en løper i sesongrankingen (bare inneværende sesong har lag)
const rankingLag = (kj, nr) => tilstand.data?.lag?.[kj]?.[nr - 1] ?? null;

// ?renn=<id> åpner et kommende renn (brukes av delingssidene)
async function apneFraAdresse() {
  // Snarveier fra app-ikonet (?fane=kommende)
  const fane = new URLSearchParams(location.search).get("fane");
  if (fane) document.querySelector(`.faner [data-fane="${CSS.escape(fane)}"]`)?.click();
  const id = new URLSearchParams(location.search).get("renn");
  if (!id) return;
  document.querySelector('.faner [data-fane="kommende"]').click();
  await lastKommende();
  const i = kommende.data?.lop.findIndex((l) => l.id === id) ?? -1;
  if (i >= 0) visKommendeDetalj(i);
}

// «siste 12 måneder» for den løpende rankingen, ellers «sesongen 2025/26»
function periodeTekst(data = tilstand.data) {
  return data?.periode?.aldring ? "løpende ranking" : data?.periode?.rullerende ? "siste 12 måneder" : `sesongen ${data?.navn ?? ""}`;
}

async function lastSesong(sesong) {
  $("#status").textContent = "laster …";
  const data = await hentJson(`data/ranking-${sesong}.json`);
  tilstand.data = data;
  tilstand.sesong = sesong;
  tilstand.vist = SIDE;
  tilstand.lopIndeks = null;
  const oppdatert = new Date(data.oppdatert);
  $("#status").textContent = `${periodeTekst(data)} · ${data.lop.filter((l) => l.dato > (data.periode?.fullVekt ?? "")).length} renn · oppdatert ${oppdatert.toLocaleDateString("nb-NO", { day: "numeric", month: "long" })} kl. ${oppdatert.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" })}`;
  fyllNasjoner();
  visRanking();
  visLop();
  visRegler();
  tilstand.nasjoner = null;
  visNasjonsranking();
}

// ---------- Rangering ----------

function fyllNasjoner() {
  const telling = new Map();
  for (const kj of ["M", "K"]) for (const l of tilstand.data[kj]) if (l[2]) telling.set(l[2], (telling.get(l[2]) ?? 0) + 1);
  const valg = $("#nasjon");
  const forrige = valg.value;
  valg.innerHTML =
    `<option value="">Alle nasjoner</option>` +
    [...telling.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([n, a]) => `<option value="${esc(n)}">${esc(n)} (${heltall.format(a)})</option>`)
      .join("");
  if (telling.has(forrige)) valg.value = forrige;
}

function filtrertRanking() {
  const liste = tilstand.data[tilstand.kjonn];
  const sok = $("#sok").value.trim().toLowerCase();
  const nasjon = $("#nasjon").value;
  const [fra, til] = ($("#alder").value || "-").split("-").map((x) => (x === "" ? null : Number(x)));
  const ut = [];
  liste.forEach((l, i) => {
    if (sok && !`${l[0]} ${l[1]}`.toLowerCase().includes(sok)) return;
    if (nasjon && l[2] !== nasjon) return;
    if (fra !== null || til !== null) {
      const a = alder(l[3]);
      if (a === null) return;
      if (fra !== null && a < fra) return;
      if (til !== null && a > til) return;
    }
    ut.push([i + 1, l]);
  });
  return ut;
}

function visRanking() {
  const rader = filtrertRanking();
  const tbody = $("#rankingtabell tbody");
  const filtrert = $("#sok").value || $("#nasjon").value || $("#alder").value;
  $("#rankinghint").innerHTML = `${heltall.format(rader.length)} ${tilstand.kjonn === "M" ? "menn" : "kvinner"}${filtrert ? " i utvalget" : " rangert"}.<span class="skjul-smal"> # er plassering i hele rankingen.</span> Trykk på en løper for alle resultatene.`;
  visFolger();
  oppdaterFiltertall();
  if (rader.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="tom">Ingen løpere passer søket.</td></tr>`;
    $("#flere").hidden = true;
    return;
  }
  tbody.innerHTML = rader
    .slice(0, tilstand.vist)
    .map(([nr, l]) => {
      const info = [l[2], l[3] ? `f. ${l[3]}` : null].filter(Boolean).join(" · ");
      return `<tr class="klikk" data-nr="${nr}">
        <td class="tall ${plassKlasse(nr)}">${nr}</td>
        <td><div class="navn">${folgerMerke(tilstand.kjonn, l)}${esc(l[0])}${laglogo(rankingLag(tilstand.kjonn, nr))}</div><div class="liten-tekst">${esc(info)}</div></td>
        <td class="skjul-smal">${esc(l[1])}</td>
        <td class="tall">${l[5]}</td>
        <td class="tall skjul-smal ${plassKlasse(l[6])}">${l[6]}.</td>
        <td class="tall poeng">${tallFormat.format(l[4])}</td>
      </tr>`;
    })
    .join("");
  $("#flere").hidden = rader.length <= tilstand.vist;
  $("#flere").textContent = `Vis flere (${heltall.format(rader.length - tilstand.vist)} til)`;
}

// ---------- Rennet på løperkortet ----------
// Rankingen før og etter et renn: poengene er summen av de beste resultatene (regler.besteAntall), regnet med
// resultatene før rennets dato og til og med rennet. Mellomlagret per kjønn og renn.
const rankingRundt = new Map();
function rankingFoerEtter(kj, i) {
  const nokkel = `${tilstand.sesong}|${kj}|${i}`;
  if (rankingRundt.has(nokkel)) return rankingRundt.get(nokkel);
  const lop = tilstand.data.lop, dato = lop[i].dato, n = tilstand.data.regler.besteAntall;
  const sum = (liste) => liste.sort((a, b) => b - a).slice(0, n).reduce((s, x) => s + x, 0);
  const ref = Date.parse(dato), vekt = lop.map((_, j) => rankingVekt(tilstand.data, j, ref));
  const foer = [], etter = [];
  for (const p of tilstand.data[kj]) {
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
  const ut = { foer, etter, plassFoer: plass(foer), plassEtter: plass(etter) };
  rankingRundt.set(nokkel, ut);
  return ut;
}

async function lopKontekstHtml(nr, p, i) {
  const kj = tilstand.kjonn;
  const l = tilstand.data.lop[i];
  const r = p[7].find((x) => x[0] === i);
  if (!r) return "";
  const liste = lopIndeks()[kj][i];
  const vinner = liste[0]?.[2];
  const [prognose, utvikling] = await Promise.all([prognoseFor(l), utviklingFor(l)]);
  const s = prognose?.[kj]?.length ? sammenlignPrognose(prognose[kj], liste) : null;
  const x = s?.med.find((m) => m.nr === nr);
  const rr = rankingFoerEtter(kj, i);
  // Uten senere renn i rankingen er «etter» rankingen nå (samme rekkefølge ved like poeng)
  const senere = tilstand.data.lop.some((y, j) => y.dato > l.dato || (y.dato === l.dato && j > i));
  const foer = rr.plassFoer(rr.foer[nr - 1]), etter = senere ? rr.plassEtter(rr.etter[nr - 1]) : nr;
  const pil = (d) => (d > 0 ? `<span class="pg-opp">▲ ${d}</span>` : d < 0 ? `<span class="pg-ned">▼ ${-d}</span>` : `<span class="pg-lik">=</span>`);

  // Løpsutviklingen fra live-stillingen
  const liveRad = (utvikling?.[kj]?.rader ?? []).find((u) => normNavn(u[0]) === normNavn(p[0]));
  let utv = "";
  if (liveRad?.[9]?.length) {
    const beste = new Map();
    for (const u of utvikling[kj].rader) for (const m of u[9] ?? []) if (!beste.has(m[0]) || m[2] < beste.get(m[0])) beste.set(m[0], m[2]);
    const sisteKm = Math.max(...liveRad[9].map((m) => m[0]));
    utv = `<h4>Underveis</h4><div class="tabellramme"><table class="tabell utv-tabell"><thead><tr><th>Stasjon</th><th class="tall">Plass</th><th class="tall">Tid</th><th class="tall">Bak</th></tr></thead><tbody>${liveRad[9]
      .map((m, k) => {
        const d = k ? liveRad[9][k - 1][1] - m[1] : 0;
        const bak = m[2] - beste.get(m[0]);
        return `<tr><td>${m[0] === sisteKm && liveRad[7] ? "Mål" : `${liveKm(m[0])} km`}</td><td class="tall">${m[1]}.${k ? ` ${pil(d)}` : ""}</td><td class="tall">${liveTid(m[2])}</td><td class="tall">${bak > 0 ? `+${liveTid(bak)}` : "–"}</td></tr>`;
      })
      .join("")}</tbody></table></div><p class="hint">${esc(utviklingKommentar(p[0].split(" ")[0], liveRad[9], liveRad[7]))}</p>`;
  }

  // Fun facts
  const fakta = [];
  const poengListe = p[7].map((y) => y[3]).sort((a, b) => b - a);
  if (p[7].length === 1) fakta.push(`🆕 ${tallFormat.format(r[3])} poeng – første resultat i rankingen.`);
  else if (r[3] === poengListe[0]) fakta.push(`⭐ ${tallFormat.format(r[3])} poeng – beste resultat i rankingen.`);
  else fakta.push(`🏅 ${tallFormat.format(r[3])} poeng – ${poengListe.indexOf(r[3]) + 1}. beste av ${p[7].length} resultater${r[4] ? "" : " (teller ikke)"}.`);
  if (r[1] === 1) fakta.push(`🥇 Vant rennet${p[7].filter((y) => y[1] === 1).length === 1 ? " – første seier i rankingen" : ""}.`);
  else if (vinner && r[2] && vinner[2]) {
    const pst = ((r[2] - vinner[2]) / vinner[2]) * 100;
    fakta.push(`⏱️ ${tid(r[2] - vinner[2])} bak vinneren (${pst < 0.1 ? "under 0,1" : tallFormat.format(Math.round(pst * 10) / 10)} %)${l.km ? `, ${tallFormat.format(Math.round((l.km / (r[2] / 36000)) * 10) / 10)} km/t i snitt` : ""}.`);
  }
  if (liveRad?.[8]) {
    const iKlassen = utvikling[kj].rader.filter((u) => u[8] === liveRad[8] && u[7]);
    const kp = iKlassen.findIndex((u) => u === liveRad) + 1;
    if (kp) fakta.push(`🏷️ ${kp}. av ${iKlassen.length} i ${esc(liveRad[8])}.`);
  }
  if (x) {
    const slo = s.med.filter((m) => m.fRel < x.fRel && m.rel > x.rel).length;
    if (slo) fakta.push(`💪 Slo ${slo} som var rangert foran ${p[0].split(" ")[0]} før start.`);
  }
  const besteKlubb = liste.filter(([, q]) => q[1] && q[1] === p[1]);
  if (p[1] && besteKlubb.length > 1 && besteKlubb[0][0] === nr) fakta.push(`🏠 Beste fra ${esc(p[1])} (${besteKlubb.length} i mål).`);

  resultatsider ??= hentJson("data/resultatsider.json").catch(() => ({ sider: {} }));
  const adresse = (await resultatsider).sider?.[l.id];
  const delKnapp = adresse && l.dato >= "2026-12-30" ? `<button class="live-del" data-delloper="${esc(adresse)}" data-navn="${esc(p[0])}" data-lopnavn="${esc(l.navn)}" data-kj="${kj}" aria-label="Del ${esc(p[0])} i ${esc(l.navn)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Del</button><button class="live-del" data-storyloper="${esc(adresse)}" data-navn="${esc(p[0])}" data-kj="${kj}" title="Bilde til Instagram" aria-label="Bilde til Instagram av ${esc(p[0])} i ${esc(l.navn)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg></button>` : "";
  return `<section class="lopkontekst">
    <div class="lk-topp"><div><span class="liten-tekst">${esc(dato(l.dato))}${l.km ? ` · ${l.km} km` : ""}</span><h3>${esc(l.navn)}</h3></div>${delKnapp}</div>
    <div class="nokkeltall lk-tall">
      <div><b>${r[1]}.</b><span>plass i rennet</span><span class="nk-detalj">av ${heltall.format(liste.length)}${r[2] ? ` · ${tid(r[2])}` : ""}</span></div>
      <div><b>${x ? `${x.forventet}.` : "–"}</b><span>rangert før start</span><span class="nk-detalj">${x ? `ventet ${x.fRel}. blant de rangerte, ble ${x.rel}. ${pil(x.fRel - x.rel)}` : "ingen prognose"}</span></div>
      <div><b>${foer ? `${foer}.` : "–"} → ${etter ? `${etter}.` : "–"}</b><span>i rankingen før → etter</span><span class="nk-detalj">${foer && etter ? pil(foer - etter) : "første resultat i rankingen"}${senere && etter !== nr ? ` · nå ${nr}.` : ""}</span></div>
    </div>
    ${utv}
    ${fakta.length ? `<ul class="live-fakta">${fakta.map((f) => `<li>${f}</li>`).join("")}</ul>` : ""}
  </section>`;
}

// ---------- Historikk: eldre sesonger på løperkortet og i formkurven ----------
// Den løpende rankingen har bare de siste 12 månedene. Løperkortet henter i tillegg de eldre sesongene
// (tilbake til HISTORIKK_FRA) første gang et kort åpnes, og slår dem sammen til ett datasett: de eldre
// rennene først, så rankingens renn (indeksene forskyves med `base`). Løperne i rankingen beholder
// plassen sin i listene; løpere som bare finnes i eldre sesonger legges til bakerst, så feltene i de
// eldre rennene blir hele. Eldre resultater teller ikke i rankingen, men brukes i formkurven med
// historiskVekt (full verdi i 12 måneder, halv etter to år, borte etter tre).
const HISTORIKK_FRA = "2024-25";
const historikk = { for: null, lover: null };

function lastHistorikk() {
  const d = tilstand.data;
  if (!d?.periode?.rullerende) return Promise.resolve(null);
  if (historikk.for === d) return historikk.lover;
  historikk.for = d;
  historikk.lover = (async () => {
    const oversikt = await hentJson("data/sesonger.json");
    const eldre = oversikt.sesonger.filter((s) => !s.rullerende && s.sesong >= HISTORIKK_FRA && s.sesong < tilstand.sesong).sort((a, b) => a.sesong.localeCompare(b.sesong));
    if (!eldre.length) return null;
    const filer = await Promise.all(eldre.map((s) => hentJson(`data/ranking-${s.sesong}.json`)));
    const fra = d.periode.fra;
    const kjente = new Set(d.lop.map((l) => l.id));
    const lop = [], flytt = filer.map(() => new Map());
    filer.forEach((f, si) =>
      f.lop.forEach((l, i) => {
        if (l.dato >= fra || kjente.has(l.id)) return;
        kjente.add(l.id);
        flytt[si].set(i, lop.length);
        lop.push(l);
      }),
    );
    const base = lop.length;
    const samlet = { regler: d.regler, periode: d.periode, lop: [...lop, ...d.lop], base, sesonger: eldre.map((s) => s.navn) };
    for (const kj of ["M", "K"]) {
      const personer = d[kj].map((p) => [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7].map((r) => [r[0] + base, ...r.slice(1)])]);
      const medFodt = new Map(), utenFodt = new Map();
      const registrer = (p, i) => {
        medFodt.set(`${normNavn(p[0])}|${p[3] ?? ""}`, i);
        const k = normNavn(p[0]);
        utenFodt.set(k, utenFodt.has(k) ? -1 : i);
      };
      personer.forEach(registrer);
      filer.forEach((f, si) => {
        for (const p of f[kj]) {
          const res = p[7].filter((r) => flytt[si].has(r[0])).map((r) => [flytt[si].get(r[0]), r[1], r[2], r[3], 0]);
          if (!res.length) continue;
          let i = medFodt.get(`${normNavn(p[0])}|${p[3] ?? ""}`);
          if (i === undefined && p[3] == null) i = utenFodt.get(normNavn(p[0]));
          if (i === undefined || i < 0) {
            i = personer.length;
            personer.push([p[0], p[1], p[2], p[3], 0, 0, 0, []]);
            registrer(personer[i], i);
          }
          personer[i][7].push(...res);
        }
      });
      samlet[kj] = personer;
    }
    return samlet;
  })().catch(() => null);
  return historikk.lover;
}

// Formtrenden på løperkortet (data: rankingen, eller det sammenslåtte datasettet med eldre sesonger)
function loperFormtrend(data, kj, nr, prognoser = null) {
  const l = data[kj][nr - 1];
  const form = formMotForventet(data, kj, nr - 1, prognoser);
  return formTrendHtml(l[7].map((r) => ({ dato: data.lop[r[0]]?.dato ?? "", navn: data.lop[r[0]]?.navn ?? "", poeng: r[3], form: form.get(r[0]) ?? null, grunn: form.grunner.get(r[0]) ?? null })), esc, (x) => tallFormat.format(x));
}

function eldreResultaterHtml(samlet, kj, nr) {
  const l = samlet[kj][nr - 1];
  const iDag = Date.parse(new Date().toISOString().slice(0, 10));
  const eldre = l[7].filter((r) => r[0] < samlet.base).sort((a, b) => samlet.lop[b[0]].dato.localeCompare(samlet.lop[a[0]].dato));
  if (!eldre.length) return "";
  const rader = eldre
    .map((r) => {
      const lp = samlet.lop[r[0]];
      const vekt = historiskVekt((iDag - Date.parse(lp.dato)) / 86_400_000);
      return `<tr>
        <td class="tall">${dato(lp.dato, true)}<div class="liten-tekst">${lp.dato.slice(0, 4)}</div></td>
        <td><div>${esc(lp.navn)}</div><div class="liten-tekst">${merke(lp.niva)} ${lp.km ? `${lp.km} km` : ""}</div></td>
        <td class="tall ${plassKlasse(r[1])}">${r[1]}.</td>
        <td class="tall skjul-smal">${tid(r[2])}</td>
        <td class="tall poeng">${tallFormat.format(r[3])}<span class="liten-tekst eldre-vekt">× ${Math.round(vekt * 100)} %</span></td>
      </tr>`;
    })
    .join("");
  return `<h3 class="eldre-tittel">Eldre resultater</h3>
    <p class="hint">${eldre.length} renn fra før ${esc(dato(samlet.periode.fra))} (${esc(samlet.sesonger.join(" og "))}). De teller ikke i rankingen, men brukes i formkurven: full verdi de første 12 månedene, halv verdi etter to år og ingenting etter tre. Prosenten viser vekten i dag.</p>
    <div class="tabellramme"><table class="tabell lopertabell eldre-tabell">
      <thead><tr><th class="tall">Dato</th><th>Renn</th><th class="tall">Plass</th><th class="tall skjul-smal">Tid</th><th class="tall">Poeng</th></tr></thead>
      <tbody>${rader}</tbody>
    </table></div>`;
}

// Formtrenden til en påmeldt løper, regnet likt som på løperkortet: fra den løpende rankingen (tre år med
// renn) og prognosene fra før start. Løperen finnes på navn og fødselsår. null når løperen ikke er rangert.
async function formtrendFraRankingen(sesong, kj, navn, fodt) {
  try {
    const data = await rankingFor(sesong);
    if (!data?.periode?.rullerende) return null;
    const n = normNavn(navn);
    const i = data[kj].findIndex((x) => normNavn(x[0]) === n && (!fodt || !x[3] || x[3] === fodt));
    if (i < 0) return null;
    const prognoser = new Map();
    await Promise.all(
      data[kj][i][7].map(async (r) => {
        const p = await prognoseFor(data.lop[r[0]]);
        if (p) prognoser.set(r[0], p);
      }),
    );
    return loperFormtrend(data, kj, i + 1, prognoser);
  } catch {
    return null;
  }
}

// Etter at kortet er vist: hent eldre sesonger og prognosene, og tegn formkurven og eldre resultater
async function oppdaterLoperkort(kj, nr) {
  const data = tilstand.data;
  const samlet = await lastHistorikk();
  if (tilstand.data !== data) return;
  const kilde = samlet ?? data;
  const prognoser = new Map();
  await Promise.all(
    kilde[kj][nr - 1][7].map(async (r) => {
      const p = await prognoseFor(kilde.lop[r[0]]);
      if (p) prognoser.set(r[0], p);
    }),
  );
  if (tilstand.data !== data) return;
  const el = document.querySelector(`#detalj-innhold [data-formloper="${kj}|${nr}"]`);
  if (!el) return;
  if (samlet || prognoser.size) {
    const apen = el.querySelector(".trend-ikke")?.open;
    el.innerHTML = loperFormtrend(kilde, kj, nr, prognoser);
    if (apen) el.querySelector(".trend-ikke")?.setAttribute("open", "");
  }
  const eldre = document.querySelector(`#detalj-innhold [data-eldre="${kj}|${nr}"]`);
  if (eldre && samlet) eldre.innerHTML = eldreResultaterHtml(samlet, kj, nr);
}

function visLoper(nr, kontekst = null) {
  const l = tilstand.data[tilstand.kjonn][nr - 1];
  if (!l) return;
  if (kontekst?.lop != null) lopKontekstHtml(nr, l, kontekst.lop).then((html) => {
    const el = $("#lopkontekst");
    if (el && el.dataset.nr === String(nr)) el.outerHTML = html;
  });
  const lop = tilstand.data.lop;
  const tellende = l[7].filter((r) => r[4]).length;
  const kode = rankingLag(tilstand.kjonn, nr);
  $("#detalj-tittel").innerHTML = `<h2>${esc(l[0])}${laglogo(kode, "laglogo stor")}</h2><div class="liten-tekst">${esc([kode ? laginfo.data.lag[kode].navn : l[1], l[2], l[3] ? `født ${l[3]}` : null].filter(Boolean).join(" · "))}</div>${folgKnapp(tilstand.kjonn, l)}`;
  const rader = l[7]
    .map((r) => {
      const lp = lop[r[0]];
      return `<tr class="klikk" data-lop="${r[0]}">
        <td class="tall">${dato(lp.dato, true)}${lp.aldring != null ? `<div class="liten-tekst">${lp.dato.slice(0, 4)}</div>` : ""}</td>
        <td><div>${esc(lp.navn)}</div><div class="liten-tekst">${merke(lp.niva)} ${lp.km ? `${lp.km} km` : ""}</div></td>
        <td class="tall ${plassKlasse(r[1])}">${r[1]}.</td>
        <td class="tall skjul-smal">${tid(r[2])}</td>
        <td class="tall poeng ${r[4] ? "" : "ikke-tellende"}">${tallFormat.format(r[3])}${lp.aldring != null ? `<span class="liten-tekst eldre-vekt">× ${Math.round(lp.aldring * 100)} %</span>` : ""}</td>
      </tr>`;
    })
    .join("");
  $("#detalj-innhold").innerHTML = `
    ${kontekst?.lop != null ? `<div id="lopkontekst" data-nr="${nr}"></div>` : ""}
    <div class="nokkeltall">
      <div><b>${nr}.</b><span>plass i rankingen</span></div>
      <div><b>${tallFormat.format(l[4])}</b><span>${tilstand.data.periode?.aldring ? "rankingpoeng" : "sesongpoeng"}</span></div>
      <div><b>${l[5]}</b><span>renn</span></div>
      <div><b>${l[6]}.</b><span>beste plassering</span></div>
    </div>
    <div data-formloper="${tilstand.kjonn}|${nr}">${loperFormtrend(tilstand.data, tilstand.kjonn, nr)}</div>
    <p class="hint">${tellende} av ${l[5]} resultater teller (de ${tilstand.data.regler.besteAntall} beste). Overstrøkne poeng teller ikke.${l[7].some((r) => lop[r[0]].aldring != null) ? " Resultater eldre enn 12 måneder teller mindre (prosenten viser vekten): halv verdi etter to år, ingenting etter tre." : ""} Trykk på et renn for hele resultatlisten.</p>
    <div class="tabellramme"><table class="tabell lopertabell">
      <thead><tr><th class="tall">Dato</th><th>Renn</th><th class="tall">Plass</th><th class="tall skjul-smal">Tid</th><th class="tall">Poeng</th></tr></thead>
      <tbody>${rader}</tbody>
    </table></div>
    <div data-eldre="${tilstand.kjonn}|${nr}"></div>`;
  apneDetalj();
  oppdaterLoperkort(tilstand.kjonn, nr);
}

// ---------- Løp ----------

// Resultatlister per løp bygges fra løperlistene første gang de trengs.
function lopIndeks() {
  if (tilstand.lopIndeks) return tilstand.lopIndeks;
  const indeks = { M: tilstand.data.lop.map(() => []), K: tilstand.data.lop.map(() => []) };
  for (const kj of ["M", "K"]) {
    tilstand.data[kj].forEach((l, i) => {
      for (const r of l[7]) indeks[kj][r[0]].push([i + 1, l, r]);
    });
    for (const liste of indeks[kj]) liste.sort((a, b) => a[2][1] - b[2][1] || a[2][2] - b[2][2]);
  }
  tilstand.lopIndeks = indeks;
  return indeks;
}

function visLop() {
  const sok = $("#lopsok").value.trim().toLowerCase();
  const niva = $("#niva").value;
  const indeks = lopIndeks();
  const fullVekt = tilstand.data.periode?.fullVekt ?? "";
  const lop = tilstand.data.lop
    .map((l, i) => [i, l])
    .filter(([, l]) => l.dato > fullVekt && (!niva || l.niva === niva) && (!sok || `${l.navn} ${l.arrangement} ${l.sted ?? ""} ${l.land ?? ""}`.toLowerCase().includes(sok)))
    .reverse();
  if (lop.length === 0) {
    $("#lopliste").innerHTML = `<div class="tom">Ingen renn passer søket.</div>`;
    return;
  }
  let maned = "";
  const html = [];
  for (const [i, l] of lop) {
    const m = l.dato.slice(0, 7);
    if (m !== maned) {
      maned = m;
      html.push(`<div class="maned">${MANEDER[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</div>`);
    }
    const vinner = (kj) => {
      const v = indeks[kj][i][0];
      return v ? `${kj === "M" ? "♂" : "♀"} ${esc(v[1][0])} ${tid(v[2][2])}` : "";
    };
    const [a, mnd, d] = l.dato.split("-");
    html.push(`<button class="lopkort" data-lop="${i}">
      <div class="dato"><b>${Number(d)}</b>${KORT_MND[Number(mnd) - 1]}${l.datoAnslatt ? "*" : ""}</div>
      <div class="info">
        <div class="tittel">${esc(l.navn)}</div>
        <div class="vinnere">${[vinner("M"), vinner("K")].filter(Boolean).join(" · ")}</div>
      </div>
      <div class="hoyre">${merke(l.niva)}<br>${[l.km ? `${l.km} km` : null, l.land].filter(Boolean).join(" · ")}<br>${heltall.format(l.antall.M + l.antall.K)} i mål</div>
    </button>`);
  }
  $("#lopliste").innerHTML = html.join("");
}

// Oppsummering av avsluttede renn (brutte, vær, fakta, media), lastes per sesong ved behov
const lopinfoLager = new Map();
function lopinfoFor(sesong) {
  if (!lopinfoLager.has(sesong)) lopinfoLager.set(sesong, hentJson(`data/lopinfo-${sesong}.json`).catch(() => ({})));
  return lopinfoLager.get(sesong);
}

const MEDALJE = { 1: "🥇", 2: "🥈", 3: "🥉" };
const MEDALJE_NAVN = { 1: "Gull", 2: "Sølv", 3: "Bronse" };

function resultatVaerHtml(v) {
  const grad = (t) => `${Math.round(t) === 0 ? 0 : Math.round(t)}°`.replace("-", "−");
  const mm = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
  return `<section class="vaer" aria-label="Været under rennet">
    <div class="vaer-hoved"><span class="vaer-ikon" aria-hidden="true">${esc(v.ikon)}</span><span class="vaer-temp${v.temp < 0 ? " kald" : " varm"}">${grad(v.temp)}</span><span class="vaer-info"><b>${esc(v.tekst)}</b><span>${esc([`${Math.round(v.vind)} m/s`, v.snofall >= 0.1 ? `${mm(v.snofall)} cm snø` : v.nedbor >= 0.1 ? `${mm(v.nedbor)} mm` : "Opphold"].join(" · "))}</span><span class="liten">${esc(v.sted)}, kl. ${esc(v.start)} · ${grad(v.min)} til ${grad(v.maks)} under rennet</span></span></div>
    ${v.timer?.length ? `<div class="vaer-timer" aria-label="Time for time">${v.timer.map((t) => `<div class="vaer-time${t.klokke === v.start ? " na" : ""}"><span class="liten">${esc(t.klokke)}</span><span aria-hidden="true">${esc(t.ikon)}</span><b>${grad(t.temp)}</b><span class="liten">${Math.round(t.vind)} m/s</span></div>`).join("")}</div>` : ""}
    <p class="vaer-tips">${esc(v.oppsummering)}</p>
    <p class="hint">Modellberegnet vær fra <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> for ${esc(v.sted)}. Starttiden er anslått${v.start === "10:00" ? " til kl. 10" : ""}, og forholdene i løypa kan ha vært annerledes.</p>
  </section>`;
}

// sjekket: når mediene sist ble sjekket (resultatsiden); uten den er det kommende renn (Google Nyheter)
function mediaListeHtml(media, sjekket = null) {
  const dag = (d) => new Date(d).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Oslo" });
  const sist = sjekket ? `${new Date(sjekket).toLocaleDateString("nb-NO", { day: "numeric", month: "short", timeZone: "Europe/Oslo" })} kl. ${new Date(sjekket).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" })}` : "";
  const liste = media.length
    ? `<ul>${media.map((m) => `<li><a href="${esc(m.lenke)}" target="_blank" rel="noopener nofollow">${m.pluss ? '<span class="pluss" title="Krever abonnement">🔒</span> ' : ""}${esc(m.tittel)}</a><span class="liten">${esc([m.kilde, dag(m.dato)].filter(Boolean).join(" · "))}</span></li>`).join("")}</ul>`
    : `<p class="hint">Ingen saker funnet ennå.</p>`;
  const hint = sjekket
    ? `Saker fra Google Nyheter og Bing Nyheter som nevner rennet eller vinnerne, fra dagene rundt rennet. Sjekkes flere ganger i døgnet den første uka etter rennet, deretter to ganger i døgnet i tre uker. Sist sjekket ${esc(sist)}.`
    : "Saker fra Google Nyheter som nevner rennet.";
  return `<section class="media">${liste}<p class="hint">${hint}</p></section>`;
}

// ---------- Nedtelling til start ----------
// Starttid i norsk tid ("2026-12-30", "12:00") som UTC-millisekunder
function osloTilUtc(dato, hhmm) {
  const gjett = Date.parse(`${dato}T${hhmm}:00Z`);
  const lokal = new Date(gjett).toLocaleString("sv-SE", { timeZone: "Europe/Oslo" }).replace(" ", "T");
  return gjett - (Date.parse(`${lokal}Z`) - gjett);
}
// Antatt varighet som på serveren (innsamling/live.mjs): ca. 10 km/t for de siste, 2–9 timer, pluss en halvtime
const rennVarighetMs = (km) => (Math.min(540, Math.max(120, ((Number(km) || 30) / 10) * 60)) + 30) * 60_000;
const klokke = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function oppdaterNedtellinger() {
  const naa = Date.now();
  for (const el of document.querySelectorAll(".nedtelling")) {
    const start = Number(el.dataset.start);
    if (!start) continue;
    const igjen = start - naa;
    const pagar = igjen <= 0 && naa < start + rennVarighetMs(el.dataset.km);
    let tekst = "";
    if (el.dataset.klokke) {
      // Live-boksen: nedtelling før start, så løpstid
      tekst = igjen > 0 ? `⏱ Start om ${klokke(igjen)}` : pagar ? `⏱ Løpstid ${klokke(-igjen)}` : "";
    } else if (igjen > 0 && igjen < 36 * 3_600_000) {
      tekst = `⏱ Start om ${klokke(igjen)}`;
    } else if (pagar) {
      tekst = el.dataset.eq === "1" ? "🔴 LIVE nå – se stillingen ›" : "🔴 Pågår nå";
    }
    el.classList.toggle("er-live", pagar && !el.dataset.klokke);
    el.hidden = !tekst;
    if (el.textContent !== tekst) el.textContent = tekst;
  }
}
setInterval(() => document.visibilityState === "visible" && oppdaterNedtellinger(), 1000);

// ---------- Pågår nå (live) ----------
// /live.json på Railway: stillingen fra EQ Timing for renn som pågår, oppdatert hvert minutt, med prognosen.
// GitHub Pages-utgaven henter den fra Railway.

const LIVE_URL = location.hostname.endsWith("railway.app") || location.hostname === "localhost" ? "live.json" : "https://snovill-ranking-production.up.railway.app/live.json";
const liveTilstand = { data: null, kjonn: {}, valg: {}, timer: null };

function liveTid(ms) {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sek = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sek).padStart(2, "0")}` : `${m}:${String(sek).padStart(2, "0")}`;
}
const liveKm = (km) => String(Math.round(km * 10) / 10).replace(".", ",");

// Løpsutvikling fra mellomtidene: [[km, plass, tid], ...] sortert på km (plass blant kjønnet ved stasjonen)
function utviklingLinje(mellom, maal) {
  if (!mellom || mellom.length < 2) return "";
  const f = mellom[0], s = mellom[mellom.length - 1];
  const d = f[1] - s[1];
  const pil = d > 0 ? ` ▲${d}` : d < 0 ? ` ▼${-d}` : "";
  return `${liveKm(f[0])} km: ${f[1]}. → ${maal ? "mål" : `${liveKm(s[0])} km`}: ${s[1]}.${pil}`;
}
function utviklingKommentar(navn, mellom, maal) {
  if (!mellom?.length) return "";
  const f = mellom[0], s = mellom[mellom.length - 1];
  if (mellom.length < 2) return `${navn} passerte ${liveKm(f[0])} km som nr. ${f[1]}.`;
  const d = f[1] - s[1];
  const ledet = mellom.slice(0, -1).filter((m) => m[1] === 1).map((m) => `${liveKm(m[0])} km`);
  const start = `${navn} ${ledet.length && s[1] !== 1 ? `ledet ved ${ledet.join(" og ")}` : `lå ${f[1]}. ved ${liveKm(f[0])} km`} og ${maal ? `endte ${s[1]}.` : `er ${s[1]}. ved ${liveKm(s[0])} km`}`;
  if (s[1] === 1 && f[1] === 1) return `${start} – ledet hele veien.`;
  if (d >= 10) return `${start} – en sterk ${maal ? "avslutning" : "andre del"}, ${d} plasser tatt.`;
  if (d >= 3) return `${start} – jobbet seg fram ${d} plasser.`;
  if (d <= -10) return `${start} – tapte ${-d} plasser${maal ? " mot slutten" : ""}.`;
  if (d <= -3) return `${start} – mistet ${-d} plasser.`;
  return `${start} – jevnt renn.`;
}

// Live-stilling mot prognosen for ett kjønn: plassene regnes blant løperne som er med i begge
function liveSammenligning(renn, kj) {
  const rader = renn[kj]?.rader ?? [];
  const prognose = renn.prognose?.[kj] ?? [];
  if (!prognose.length || rader.length < 3) return null;
  const liste = rader.map((r, i) => [null, [r[0], r[1], r[2], r[3]], [0, i + 1]]);
  const s = sammenlignPrognose(prognose, liste);
  if (!s) return null;
  // Live: ▲/▼ er rangering før start minus plass nå, så tallet stemmer med «rangert N.»
  for (const x of s.med) x.diff = x.forventet - x.r[1];
  s.perPlass = new Map(s.med.map((x) => [x.r[1], x]));
  return s;
}

function liveFakta(renn, kj, s) {
  const rader = renn[kj]?.rader ?? [];
  const fakta = [];
  const leder = rader[0];
  if (!leder) return fakta;
  const fart = leder[4] && leder[5] ? leder[4] / (leder[5] / 3_600_000) : null;
  fakta.push(`🥇 <b>${esc(leder[0])}</b> ${leder[7] ? "har beste tid i mål:" : `leder ved ${liveKm(leder[4])} km:`} ${liveTid(leder[5])}${fart ? ` (${tallFormat.format(Math.round(fart * 10) / 10)} km/t)` : ""}.`);
  if (s) {
    const lederX = s.perPlass.get(1);
    if (lederX && lederX.forventet > 10) fakta.push(`😮 Lederen var rangert som nr. ${lederX.forventet} før start.`);
    else if (!lederX && renn.prognose?.[kj]?.length) fakta.push(`😮 Lederen var ikke rangert før start.`);
    const fav = renn.prognose[kj][0];
    const favX = s.med.find((x) => x.forventet === 1);
    if (fav && favX?.r[1] !== 1) fakta.push(favX ? `⭐ Favoritten ${esc(fav[0])} ligger ${favX.r[1]}.${rader[favX.r[1] - 1]?.[7] ? " (i mål)" : ""}` : `⭐ Favoritten ${esc(fav[0])} er ikke registrert ved noen passering ennå.`);
    const klatrer = s.med.filter((x) => x.r[1] <= 20 && x.diff >= 3).sort((a, b) => b.diff - a.diff)[0];
    if (klatrer) fakta.push(`🚀 <b>${esc(klatrer.p[0])}</b> (rangert ${klatrer.forventet}.) ligger ${klatrer.r[1]}. – ${klatrer.diff} plasser bedre enn ventet.`);
    if (s.n >= 10) fakta.push(`🎯 ${s.topp10} av de 10 høyest rangerte ligger i topp 10.`);
  }
  // Største fremgang mellom første og siste passering, blant de 20 beste nå
  const fram = rader.slice(0, 20).filter((r) => r[9]?.length >= 2).map((r) => ({ r, d: r[9][0][1] - r[9][r[9].length - 1][1] })).sort((a, b) => b.d - a.d)[0];
  if (fram && fram.d >= 3) {
    const m = fram.r[9];
    fakta.push(`📈 <b>${esc(fram.r[0])}</b> har gått fra ${m[0][1]}. ved ${liveKm(m[0][0])} km til ${m[m.length - 1][1]}. ${fram.r[7] ? "i mål" : `ved ${liveKm(m[m.length - 1][0])} km`}.`);
  }
  return fakta.slice(0, 5);
}

function liveRennHtml(renn) {
  const kj = liveTilstand.kjonn[renn.id] ?? (renn.M?.rader?.length || !renn.K?.rader?.length ? "M" : "K");
  const st = renn[kj] ?? { rader: [], iMal: 0, underveis: 0 };
  const s = liveSammenligning(renn, kj);
  const tiden = new Date(renn.oppdatert).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" });
  const iMal = (renn.M?.iMal ?? 0) + (renn.K?.iMal ?? 0);
  const underveis = (renn.M?.underveis ?? 0) + (renn.K?.underveis ?? 0);
  // Filter: klasse og topp 10 / alle
  const valg = (liveTilstand.valg[`${renn.id}-${kj}`] ??= { klasse: "", alle: false });
  const klasser = [...new Set(st.rader.map((r) => r[8]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "nb", { numeric: true }));
  if (valg.klasse && !klasser.includes(valg.klasse)) valg.klasse = "";
  const utvalg = st.rader.map((r, i) => ({ r, total: i + 1 })).filter((x) => !valg.klasse || x.r[8] === valg.klasse);
  const vises = valg.alle ? utvalg : utvalg.slice(0, 10);
  const lederVed = new Map();
  for (const { r } of utvalg) if (!lederVed.has(r[4])) lederVed.set(r[4], r[5]);
  const rader = vises
    .map(({ r, total }, i) => {
      const x = s?.perPlass.get(total);
      const best = lederVed.get(r[4]);
      const tidTekst = r[5] === best ? liveTid(r[5]) : `+${liveTid(r[5] - best)}`;
      const diff = x ? (x.diff > 0 ? `<span class="pg-opp">▲ ${x.diff}</span>` : x.diff < 0 ? `<span class="pg-ned">▼ ${-x.diff}</span>` : `<span class="pg-lik">=</span>`) : `<span class="pg-lik" title="Ikke rangert før start">–</span>`;
      const info = [r[1], valg.klasse ? `${total}. totalt` : r[8], x ? `rangert ${x.forventet}.` : null].filter(Boolean).join(" · ");
      const utv = utviklingLinje(r[9], r[7]);
      return `<tr><td class="tall">${i + 1}.</td><td><div class="nt"><b>${esc(r[0])}</b></div><div class="liten-tekst nt">${esc(info)}</div>${utv ? `<div class="liten-tekst nt live-utv">${esc(utv)}</div>` : ""}</td><td class="tall">${tidTekst}<span class="liten-tekst live-sted">${r[7] ? "i mål" : `${liveKm(r[4])} km`}</span></td><td class="tall">${diff}</td></tr>`;
    })
    .join("");
  const filter = st.rader.length
    ? `<div class="live-filter">
      ${klasser.length > 1 ? `<label class="live-klasse"><select aria-label="Klasse" data-liveklasse="${esc(renn.id)}" data-livekjonn="${kj}"><option value="">Alle klasser</option>${klasser.map((k) => `<option value="${esc(k)}"${k === valg.klasse ? " selected" : ""}>${esc(k)} (${st.rader.filter((r) => r[8] === k).length})</option>`).join("")}</select></label>` : ""}
      <div class="kjonn live-antall" role="group" aria-label="Antall">
        <button data-livealle="0" data-liveid="${esc(renn.id)}" class="${valg.alle ? "" : "aktiv"}">Topp 10</button>
        <button data-livealle="1" data-liveid="${esc(renn.id)}" class="${valg.alle ? "aktiv" : ""}">Alle (${heltall.format(utvalg.length)})</button>
      </div>
    </div>`
    : "";
  const fakta = liveFakta(renn, kj, s);
  return `<article class="live-renn" data-liveid="${esc(renn.id)}">
    <div class="live-topp">
      <span class="live-merke"><span class="live-prikk" aria-hidden="true"></span>LIVE</span>
      <h2>${esc(renn.navn)}</h2>
      <span class="liten-tekst">oppdatert ${tiden}</span>
      <button class="live-del" data-livedel="${esc(renn.id)}" aria-label="Del live-stillingen for ${esc(renn.navn)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Del</button>
    </div>
    ${renn.start ? `<p class="live-klokke nedtelling" data-start="${osloTilUtc(renn.start.slice(0, 10), renn.start.slice(11, 16))}" data-km="${renn.km ?? ""}" data-klokke="1"></p>` : ""}
    <p class="live-status">${heltall.format(iMal)} i mål · ${heltall.format(underveis)} underveis${renn.km ? ` · ${liveKm(renn.km)} km` : ""}</p>
    <div class="kjonn" role="group" aria-label="Kjønn">
      <button data-livekj="M" data-liveid="${esc(renn.id)}" class="${kj === "M" ? "aktiv" : ""}">Menn (${heltall.format(renn.M?.rader?.length ?? 0)})</button>
      <button data-livekj="K" data-liveid="${esc(renn.id)}" class="${kj === "K" ? "aktiv" : ""}">Kvinner (${heltall.format(renn.K?.rader?.length ?? 0)})</button>
    </div>
    ${fakta.length ? `<ul class="live-fakta">${fakta.map((f) => `<li>${f}</li>`).join("")}</ul>` : ""}
    ${filter}
    ${st.rader.length ? `<div class="tabellramme"><table class="tabell live-tabell">
      <thead><tr><th class="tall">#</th><th>Løper</th><th class="tall">Tid</th><th class="tall" title="Mot rankingen før start">±</th></tr></thead>
      <tbody>${rader}</tbody></table></div>` : `<p class="hint">Ingen passeringer ennå. Første tider kommer når løperne passerer en målestasjon.</p>`}
    <p class="hint">Stillingen hentes fra EQ Timing hvert minutt: lengst kommet først, så tid. ± er plasser bedre eller dårligere enn rankingen før start. <a href="${esc(renn.url)}" target="_blank" rel="noopener">Alle live-resultater ›</a></p>
  </article>`;
}

// Del live-stillingen: lenken åpner forsiden og ruller til rennet
async function delLive(id) {
  const renn = liveTilstand.data?.renn?.find((r) => r.id === id);
  if (!renn) return;
  const url = `${location.origin}${location.pathname}?live=${encodeURIComponent(id)}`;
  const leder = (kj) => renn[kj]?.rader?.[0];
  const lederTekst = ["M", "K"].map((kj) => leder(kj) && `${leder(kj)[0]} ${leder(kj)[7] ? "best i mål" : `leder ved ${liveKm(leder(kj)[4])} km`}`).filter(Boolean).join(", ");
  const tekst = `🔴 ${renn.navn} live – stillingen mot rankingen før start, oppdatert hvert minutt.${lederTekst ? ` Nå: ${lederTekst}.` : ""}`;
  try {
    if (navigator.share) return await navigator.share({ title: `${renn.navn} – live | Snøvill-ranking`, text: tekst, url });
  } catch (e) {
    if (e.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(`${tekst} ${url}`);
    liveMelding("Lenken er kopiert");
  } catch {
    prompt("Kopier lenken:", url);
  }
}

function liveMelding(tekst) {
  let el = $("#live-melding");
  if (!el) {
    el = document.createElement("div");
    el.id = "live-melding";
    el.className = "live-melding";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = tekst;
  el.classList.add("vis");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("vis"), 2500);
}

function visLive() {
  const el = $("#live");
  const renn = liveTilstand.data?.renn ?? [];
  el.hidden = renn.length === 0;
  if (!renn.length) return (el.innerHTML = "");
  el.innerHTML = `<h2 class="live-overskrift">Pågår nå</h2>${renn.map(liveRennHtml).join("")}`;
  oppdaterNedtellinger();
  // Delt lenke (?live=<id>): rull til rennet første gang
  const delt = new URLSearchParams(location.search).get("live");
  if (delt && !liveTilstand.rullet) {
    liveTilstand.rullet = true;
    (el.querySelector(`[data-liveid="${CSS.escape(delt)}"]`) ?? el).scrollIntoView({ block: "start" });
  }
}

// Navn med store bokstaver fra EQ (også i lagrede live-stillinger) får vanlig skrivemåte
const penNavn = (navn) => String(navn ?? "").replace(/\p{Lu}{2,}(?:['’]\p{Lu}+)?/gu, (ord) => ord.charAt(0) + ord.slice(1).toLowerCase());
function penereLive(renn) {
  for (const kj of ["M", "K"]) for (const r of renn?.[kj]?.rader ?? []) r[0] = penNavn(r[0]);
  return renn;
}

async function hentLiveData() {
  clearTimeout(liveTilstand.timer);
  try {
    const svar = await fetch(LIVE_URL, { cache: "no-store" });
    if (svar.ok) {
      liveTilstand.data = await svar.json();
      for (const renn of liveTilstand.data.renn ?? []) penereLive(renn);
      visLive();
    }
  } catch {}
  // Hvert minutt mens siden er synlig (tregere når ingen renn pågår)
  const aktive = liveTilstand.data?.renn?.length;
  if (document.visibilityState === "visible") liveTilstand.timer = setTimeout(hentLiveData, aktive ? 60_000 : 5 * 60_000);
}

async function apneLiveLenke() {
  const q = new URLSearchParams(location.search);
  const id = q.get("live") ?? q.get("lop");
  if (!id) return;
  await hentLiveData();
  if (q.has("live") && liveTilstand.data?.renn?.some((r) => r.id === id)) return; // pågår: live-boksen vises
  for (let n = 0; n < 50 && !tilstand.data; n++) await new Promise((r) => setTimeout(r, 200));
  const i = tilstand.data?.lop.findIndex((l) => l.id === id) ?? -1;
  if (i >= 0) return visLopDetalj(i);
  await lastKommende();
  const k = kommende.data?.lop.findIndex((l) => l.id === id) ?? -1;
  if (k >= 0) visKommendeDetalj(k);
}

function startLive() {
  const q = new URLSearchParams(location.search);
  if (q.has("live") || q.has("lop")) apneLiveLenke();
  else hentLiveData();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") hentLiveData();
    else clearTimeout(liveTilstand.timer);
  });
  $("#live").addEventListener("change", (e) => {
    const sel = e.target.closest("[data-liveklasse]");
    if (!sel) return;
    (liveTilstand.valg[`${sel.dataset.liveklasse}-${sel.dataset.livekjonn}`] ??= { klasse: "", alle: false }).klasse = sel.value;
    visLive();
  });
  $("#live").addEventListener("click", (e) => {
    const del = e.target.closest("[data-livedel]");
    if (del) return delLive(del.dataset.livedel);
    const alle = e.target.closest("[data-livealle]");
    if (alle) {
      const id = alle.dataset.liveid;
      const renn = liveTilstand.data?.renn?.find((r) => r.id === id);
      const kj = liveTilstand.kjonn[id] ?? (renn?.M?.rader?.length || !renn?.K?.rader?.length ? "M" : "K");
      (liveTilstand.valg[`${id}-${kj}`] ??= { klasse: "", alle: false }).alle = alle.dataset.livealle === "1";
      return visLive();
    }
    const knapp = e.target.closest("[data-livekj]");
    if (!knapp) return;
    liveTilstand.kjonn[knapp.dataset.liveid] = knapp.dataset.livekj;
    visLive();
  });
}

// ---------- Prognose mot resultat ----------
// data/prognoser.json: renn der rankingen før start er lagret; data/prognoser/<id>.json: de påmeldte sortert på formpoeng

const prognoseLager = { oversikt: null, filer: new Map() };
const normNavn = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

async function prognoseFor(l) {
  prognoseLager.oversikt ??= hentJson("data/prognoser.json").catch(() => ({ prognoser: [] }));
  const oversikt = await prognoseLager.oversikt;
  const rennNavn = (s) => normNavn(s).replace(/\b(19|20)\d\d\b/g, "").trim();
  const treff =
    oversikt.prognoser.find((p) => p.id === l.id) ??
    oversikt.prognoser.find((p) => p.dato === l.dato && p.km === l.km && (rennNavn(p.navn) === rennNavn(l.navn) || rennNavn(p.navn).split(" ")[0] === rennNavn(l.navn).split(" ")[0]));
  if (!treff) return null;
  if (!prognoseLager.filer.has(treff.id)) prognoseLager.filer.set(treff.id, hentJson(`data/prognoser/${encodeURIComponent(treff.id)}.json`).catch(() => null));
  return prognoseLager.filer.get(treff.id);
}

// ---------- Filter i tabellene på rennsiden (søk og klasse) ----------
const sokTekst = (...x) => normNavn(x.filter(Boolean).join(" "));

function tabellFilterHtml(maal, klasser, antall) {
  return `<div class="tabellfilter" data-filtermaal="${maal}">
    <input type="search" data-filtersok placeholder="Søk navn eller klubb" aria-label="Søk navn eller klubb" autocomplete="off">
    ${klasser.length > 1 ? `<select data-filterklasse aria-label="Klasse"><option value="">Alle klasser</option>${klasser.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}</select>` : ""}
    <span class="liten-tekst" data-filterantall>${heltall.format(antall)} løpere</span>
  </div>`;
}

function filtrerTabell(boks) {
  const maal = boks.dataset.filtermaal;
  const tabell = document.querySelector(`table[data-filter="${maal}"]`);
  if (!tabell) return;
  const ord = normNavn(boks.querySelector("[data-filtersok]").value).split(" ").filter(Boolean);
  const klasse = boks.querySelector("[data-filterklasse]")?.value ?? "";
  let n = 0;
  for (const tr of tabell.tBodies[0].rows) {
    const vis = (!klasse || tr.dataset.klasse === klasse) && ord.every((o) => tr.dataset.sok.includes(o));
    tr.hidden = !vis;
    // Plass i klassen i første kolonne når en klasse er valgt; plass totalt først i linja under navnet
    const celle = tr.cells[0];
    celle.dataset.orig ??= celle.innerHTML;
    if (vis) n++;
    celle.innerHTML = klasse && vis ? `${n}.` : celle.dataset.orig;
    tr.querySelector(".klasse-tot")?.remove();
    const under = tr.cells[1]?.querySelector(".liten-tekst");
    if (klasse && vis && under) under.insertAdjacentHTML("afterbegin", `<span class="klasse-tot">${tr.dataset.plass}. totalt · </span>`);
  }
  boks.querySelector("[data-filterantall]").textContent = `${heltall.format(n)} ${klasse || ord.length ? `av ${heltall.format(tabell.tBodies[0].rows.length)} ` : ""}løpere`;
}

let resultatsider = null;
// Del en løper i et renn: delingssiden ligger alltid på Railway (lages der ved behov)
const RAILWAY = "https://snovill-ranking-production.up.railway.app/";
$("#detalj-innhold").addEventListener("click", async (e) => {
  const k = e.target.closest("[data-delloper]");
  if (!k) return;
  e.stopPropagation();
  let url = null;
  try {
    const d = await hentJson(`data/resultater/${encodeURIComponent(k.dataset.delloper)}.json`);
    const x = (d[k.dataset.kj] ?? []).find((y) => y.navn === k.dataset.navn);
    if (x) url = `${RAILWAY}renn/${k.dataset.delloper}/${x.s}/`;
  } catch {}
  if (!url) return liveMelding("Fant ikke delingssiden");
  const tekst = `${k.dataset.navn} i ${k.dataset.lopnavn}`;
  try {
    if (navigator.share) return await navigator.share({ title: tekst, text: `${tekst} – Snøvill-ranking`, url });
  } catch (feil) {
    if (feil.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(url);
    liveMelding("Lenken er kopiert");
  } catch {
    prompt("Kopier lenken:", url);
  }
});

// Storybilde (1080 × 1920) til Instagram: deles som fil, så Instagram (Story/Innlegg) kommer opp i
// delemenyen på mobilen. Der filer ikke kan deles (PC), lastes bildet ned.
async function delBilde(url, filnavn, tittel) {
  liveMelding("Lager bildet …");
  let blob;
  try {
    const svar = await fetch(url, { cache: "no-cache" });
    if (!svar.ok || !/^image\//.test(svar.headers.get("content-type") ?? "")) throw new Error(svar.status);
    blob = await svar.blob();
  } catch {
    return liveMelding("Fant ikke bildet");
  }
  const fil = new File([blob], filnavn, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [fil] })) return await navigator.share({ files: [fil], title: tittel });
  } catch (feil) {
    if (feil.name === "AbortError") return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filnavn;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  liveMelding("Bildet er lastet ned – legg det ut på Instagram");
}

$("#detalj-innhold").addEventListener("click", async (e) => {
  const r = e.target.closest("[data-storyrenn]");
  const k = e.target.closest("[data-storyloper]");
  if (!r && !k) return;
  e.stopPropagation();
  if (r) return delBilde(new URL(`renn/${r.dataset.storyrenn}/story.png`, location.href.split(/[?#]/)[0]).href, `${r.dataset.storyrenn}.png`, r.dataset.navn);
  let url = null;
  try {
    const d = await hentJson(`data/resultater/${encodeURIComponent(k.dataset.storyloper)}.json`);
    const x = (d[k.dataset.kj] ?? []).find((y) => y.navn === k.dataset.navn);
    if (x) url = `${RAILWAY}renn/${k.dataset.storyloper}/${x.s}/story.png`;
  } catch {}
  if (!url) return liveMelding("Fant ikke løperen");
  delBilde(url, `${k.dataset.navn.toLowerCase().replace(/[^a-zæøå0-9]+/g, "-")}.png`, `${k.dataset.navn} i ${k.dataset.storyloper}`);
});

$("#detalj-innhold").addEventListener("click", async (e) => {
  const k = e.target.closest("[data-delresultat]");
  if (!k) return;
  e.stopPropagation();
  const url = new URL(`renn/${k.dataset.delresultat}/`, location.href.split(/[?#]/)[0]).href;
  const tekst = `🏁 ${k.dataset.navn}: resultater og ranking mot resultat`;
  try {
    if (navigator.share) return await navigator.share({ title: `${k.dataset.navn} – resultater`, text: tekst, url });
  } catch (feil) {
    if (feil.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(url);
    liveMelding("Lenken er kopiert");
  } catch {
    prompt("Kopier lenken:", url);
  }
});

$("#detalj-innhold").addEventListener("input", (e) => {
  const boks = e.target.closest("[data-filtermaal]");
  if (boks) filtrerTabell(boks);
});

// Løpsutviklingen: siste live-stilling med mellomtider (data/live/<id>.json), for renn som ble fulgt live
async function utviklingFor(l) {
  prognoseLager.oversikt ??= hentJson("data/prognoser.json").catch(() => ({ prognoser: [] }));
  const treff = (await prognoseLager.oversikt).prognoser.find((p) => p.id === l.id && p.utvikling);
  if (!treff) return null;
  const nokkel = `live-${treff.id}`;
  if (!prognoseLager.filer.has(nokkel)) prognoseLager.filer.set(nokkel, hentJson(`data/live/${encodeURIComponent(treff.id)}.json`).then(penereLive).catch(() => null));
  return prognoseLager.filer.get(nokkel);
}

function utviklingHtml(u, kjonn, liste) {
  const rader = (u[kjonn]?.rader ?? []).filter((r) => r[9]?.length);
  if (!rader.some((r) => r[9].length >= 2)) return "";
  const nrFor = new Map(liste.map(([nr, p]) => [normNavn(p[0]), nr]));
  const klikk = (r) => (nrFor.has(normNavn(r[0])) ? ` class="klikk" data-nr="${nrFor.get(normNavn(r[0]))}" data-kjonn="${kjonn}"` : "");
  // Ledere ved hver stasjon
  const stasjoner = [...new Set(rader.flatMap((r) => r[9].map((m) => m[0])))].sort((a, b) => a - b);
  const ledere = stasjoner
    .map((km) => {
      const r = rader.find((r) => r[9].some((m) => m[0] === km && m[1] === 1));
      const m = r?.[9].find((m) => m[0] === km);
      return r ? `<li${klikk(r)}><span class="pg-navn">${km === stasjoner[stasjoner.length - 1] && r[7] ? "Mål" : `${liveKm(km)} km`}</span><span class="pg-detalj">${esc(r[0])}</span><span class="tall">${liveTid(m[2])}</span></li>` : "";
    })
    .join("");
  const iMal = rader.filter((r) => r[7] && r[9].length >= 2).map((r) => ({ r, d: r[9][0][1] - r[9][r[9].length - 1][1] }));
  const linje = ({ r, d }) => `<li${klikk(r)}><span class="pg-navn">${esc(r[0])}</span><span class="pg-detalj">${esc(utviklingLinje(r[9], r[7]).replace(/ [▲▼]\d+$/, ""))}</span>${d > 0 ? `<span class="pg-opp">▲ ${d}</span>` : d < 0 ? `<span class="pg-ned">▼ ${-d}</span>` : `<span class="pg-lik">=</span>`}</li>`;
  const opp = [...iMal].filter((x) => x.d > 0).sort((a, b) => b.d - a.d || a.r[9].at(-1)[1] - b.r[9].at(-1)[1]).slice(0, 5);
  const ned = [...iMal].filter((x) => x.d < 0).sort((a, b) => a.d - b.d).slice(0, 5);
  const alle = rader
    .slice(0, 400)
    .map((r, i) => `<li${klikk(r)}><span class="tall pg-nr">${r[7] ? `${r[9].at(-1)[1]}.` : "–"}</span><span>${esc(utviklingKommentar(r[0], r[9], r[7]))}</span></li>`)
    .join("");
  return `<section class="prognose utvikling" aria-label="Rennutvikling">
    <h3>📈 Rennutvikling</h3>
    <p class="hint">Fra mellomtidene hos EQ Timing, slik de ble hentet under rennet. Plassene er blant ${kjonn === "M" ? "menn" : "kvinner"} ved hver stasjon.</p>
    <h4>Ledet ved</h4><ul class="pg-liste">${ledere}</ul>
    <div class="pg-to">
      <div><h4>Sterkest avslutning</h4>${opp.length ? `<ul class="pg-liste">${opp.map(linje).join("")}</ul>` : `<p class="hint">Ingen.</p>`}</div>
      <div><h4>Tapte mest</h4>${ned.length ? `<ul class="pg-liste">${ned.map(linje).join("")}</ul>` : `<p class="hint">Ingen.</p>`}</div>
    </div>
    <details class="pg-hele"><summary>Rennutviklingen for alle</summary><ul class="utv-alle">${alle}</ul></details>
  </section>`;
}

// Sammenligner prognosen med resultatlisten ([nr, person, resultat] sortert på plass).
// Plassene regnes om blant løperne som er med i begge, så urangerte løpere i resultatet ikke teller.
function sammenlignPrognose(prognose, liste) {
  const nokkel = (navn, fodt) => `${normNavn(navn)}|${fodt ?? ""}`;
  const medFodt = new Map(), utenFodt = new Map();
  prognose.forEach((p, i) => {
    medFodt.set(nokkel(p[0], p[2]), i);
    const k = normNavn(p[0]);
    utenFodt.set(k, utenFodt.has(k) ? -1 : i); // -1: navnet er ikke entydig
  });
  const brukt = new Set();
  const med = [];
  for (const [nr, p, r] of liste) {
    let i = medFodt.get(nokkel(p[0], p[3]));
    if (i === undefined) i = utenFodt.get(normNavn(p[0]));
    if (i === undefined || i < 0 || brukt.has(i)) continue;
    brukt.add(i);
    med.push({ nr, p, r, forventet: i + 1 });
  }
  if (med.length < 3) return null;
  const etterForventet = [...med].sort((a, b) => a.forventet - b.forventet);
  etterForventet.forEach((x, i) => (x.fRel = i + 1));
  med.forEach((x, i) => {
    x.rel = i + 1;
    x.diff = x.fRel - x.rel; // positivt = bedre enn ventet
  });
  const n = med.length;
  const topp = (k) => etterForventet.slice(0, k).filter((x) => x.rel <= k).length;
  const sumD2 = med.reduce((s, x) => s + x.diff ** 2, 0);
  // Standardavviket for avviket (snittet er 0, siden begge er plasser 1..n blant de samme løperne).
  // Godt treff: innenfor ett standardavvik. Overraskelse: mer enn to standardavvik.
  const sigma = Math.sqrt(sumD2 / med.length);
  const grense = Math.max(1, Math.round(sigma));
  return {
    sigma,
    grense,
    eksakt: med.filter((x) => x.diff === 0).length,
    innenfor: med.filter((x) => Math.abs(x.diff) <= grense).length,
    overraskelser: med.filter((x) => Math.abs(x.diff) > 2 * sigma && Math.abs(x.diff) >= 2),
    med,
    etterForventet,
    n,
    antallPrognose: prognose.length,
    pall: Math.min(3, n) ? topp(Math.min(3, n)) : 0,
    topp10: topp(Math.min(10, n)),
    topp10Av: Math.min(10, n),
    avvik: med.reduce((s, x) => s + Math.abs(x.diff), 0) / n,
    rho: n > 1 ? 1 - (6 * sumD2) / (n * (n * n - 1)) : 0,
    favoritt: { navn: prognose[0][0], plass: med.find((x) => x.forventet === 1)?.r[1] ?? null },
    uteAvTopp10: prognose.slice(0, 10).filter((_, i) => !brukt.has(i)).length,
  };
}

function prognoseHtml(prognose, s, kjonn, klasseFor = new Map(), klasser = []) {
  const pst = (x) => `${Math.round(x * 100)} %`;
  const vurdering = s.rho >= 0.8 ? "svært god" : s.rho >= 0.6 ? "god" : s.rho >= 0.4 ? "middels" : "svak";
  const lagret = new Date(prognose.lagret);
  const lagretTekst = `${dato(lagret.toISOString().slice(0, 10))} kl. ${lagret.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" })}`;
  const navnCelle = (x) => `<div class="navn"><span class="nt">${esc(x.p[0])}</span>${laglogo(rankingLag(kjonn, x.nr))}</div><div class="liten-tekst nt">${esc([x.p[1], x.p[2]].filter(Boolean).join(" · "))}</div>`;
  const diffTekst = (d) => (d > 0 ? `<span class="pg-opp">▲ ${d}</span>` : d < 0 ? `<span class="pg-ned">▼ ${-d}</span>` : `<span class="pg-lik" title="Eksakt treff">🎯</span>`);
  const liste = (rader) =>
    rader.length
      ? `<ul class="pg-liste">${rader.map((x) => `<li class="klikk" data-nr="${x.nr}" data-kjonn="${kjonn}"><span class="pg-navn">${esc(x.p[0])}</span><span class="pg-detalj">ventet ${x.fRel}. · ble ${x.rel}.</span>${diffTekst(x.diff)}</li>`).join("")}</ul>`
      : `<p class="hint">Ingen.</p>`;
  // Overraskelser: mer enn to standardavvik fra prognosen (ellers de største avvikene)
  const overOpp = s.overraskelser.filter((x) => x.diff > 0), overNed = s.overraskelser.filter((x) => x.diff < 0);
  const opp = (overOpp.length ? overOpp : s.med.filter((x) => x.diff > 0)).sort((a, b) => b.diff - a.diff || a.rel - b.rel).slice(0, 8);
  const ned = (overNed.length ? overNed : s.med.filter((x) => x.diff < 0)).sort((a, b) => a.diff - b.diff || a.fRel - b.fRel).slice(0, 8);
  const sigmaTekst = tallFormat.format(Math.round(s.sigma * 10) / 10);
  const fav = s.favoritt.plass ? `ble nr. ${s.favoritt.plass}` : "fullførte ikke";
  const tabell = s.etterForventet
    .slice(0, 300)
    .map((x) => `<tr class="klikk" data-nr="${x.nr}" data-kjonn="${kjonn}" data-plass="${x.fRel}" data-sok="${esc(sokTekst(x.p[0], x.p[1]))}" data-klasse="${esc(klasseFor.get(normNavn(x.p[0])) ?? "")}"><td class="tall">${x.fRel}.</td><td>${navnCelle(x)}</td><td class="tall">${x.rel}.${x.r[1] !== x.rel ? `<span class="liten-tekst pg-plass">${x.r[1]}. totalt</span>` : ""}</td><td class="tall">${diffTekst(x.diff)}</td></tr>`)
    .join("");
  return `<section class="prognose" aria-label="Ranking mot resultat">
    <h3>🔮 Ranking mot resultat</h3>
    <p class="hint">Rankingen før start (påmeldte sortert på formpoeng, lagret ${esc(lagretTekst)}) mot hvordan det gikk. ${heltall.format(s.n)} av ${heltall.format(s.antallPrognose)} rangerte ${kjonn === "M" ? "menn" : "kvinner"} fullførte; plassene er regnet blant dem.${prognose.antatt ? " Startlisten var antatt (lagenes løpere)." : ""}</p>
    <div class="nokkeltall pg-tall">
      <div><span class="nk-tall">${s.pall} av ${Math.min(3, s.n)}</span><span class="nk-tekst">på pallen</span><span class="nk-detalj">tippet riktig</span></div>
      <div><span class="nk-tall">${s.topp10} av ${s.topp10Av}</span><span class="nk-tekst">i topp ${s.topp10Av}</span><span class="nk-detalj">tippet riktig</span></div>
      <div><span class="nk-tall">${tallFormat.format(Math.round(s.avvik * 10) / 10)}</span><span class="nk-tekst">plasser i snitt</span><span class="nk-detalj">fra prognosen</span></div>
      <div><span class="nk-tall">${pst(Math.max(0, s.rho))}</span><span class="nk-tekst">treffsikkerhet</span><span class="nk-detalj">${vurdering}</span></div>
      <div><span class="nk-tall">🎯 ${heltall.format(s.eksakt)}</span><span class="nk-tekst">eksakt treff</span><span class="nk-detalj">${pst(s.eksakt / s.n)} fikk nøyaktig plassen de var rangert til</span></div>
      <div><span class="nk-tall">${pst(s.innenfor / s.n)}</span><span class="nk-tekst">godt treff</span><span class="nk-detalj">${heltall.format(s.innenfor)} innenfor ±${s.grense} plasser</span></div>
    </div>
    <p class="hint">Godt treff: innenfor ±${s.grense} plasser fra det ventede. Overraskelse: mer enn ±${heltall.format(Math.round(2 * s.sigma))} plasser. Grensene følger hvor mye rankingen bommet i dette rennet (se Poeng-siden).</p>
    <p class="pg-favoritt">Favoritten <b>${esc(s.favoritt.navn)}</b> ${fav}.${s.uteAvTopp10 ? ` ${s.uteAvTopp10} av de 10 høyest rangerte fullførte ikke.` : ""}</p>
    <div class="pg-to">
      <div><h4>${overOpp.length ? `Overrasket positivt (${overOpp.length})` : "Bedre enn ventet"}</h4>${liste(opp)}</div>
      <div><h4>${overNed.length ? `Under forventning (${overNed.length})` : "Under forventning"}</h4>${liste(ned)}</div>
    </div>
    <details class="pg-hele"><summary>Hele prognosen mot resultatet</summary>
      ${tabellFilterHtml("pg", klasser, Math.min(300, s.etterForventet.length))}
      <div class="tabellramme"><table class="tabell pg-tabell" data-filter="pg">
        <thead><tr><th class="tall">Ventet</th><th>Løper</th><th class="tall">Ble</th><th class="tall">±</th></tr></thead>
        <tbody>${tabell}</tbody>
      </table></div>
    </details>
  </section>`;
}

async function visLopDetalj(i, kjonn = tilstand.kjonn) {
  tilstand.aktivtLop = i;
  const l = tilstand.data.lop[i];
  const liste = lopIndeks()[kjonn][i];
  const vekt = l.vekt[kjonn];
  const forrige = tilstand.sesong.replace(/^(\d{4})-(\d{2})$/, (_, a, b) => `${Number(a) - 1}-${String(Number(b) - 1).padStart(2, "0")}`);
  const info = (await lopinfoFor(tilstand.sesong))[l.id] ?? (l.dato < `${tilstand.sesong.slice(0, 4)}-07-01` ? (await lopinfoFor(forrige))[l.id] : null) ?? {};
  const prognose = await prognoseFor(l);
  const sammenligning = prognose?.[kjonn]?.length ? sammenlignPrognose(prognose[kjonn], liste) : null;
  const utvikling = await utviklingFor(l);
  resultatsider ??= hentJson("data/resultatsider.json").catch(() => ({ sider: {} }));
  const delside = (await resultatsider).sider?.[l.id] ?? null;
  // Klassene fra live-stillingen (EQ), for filteret
  const klasseFor = new Map((utvikling?.[kjonn]?.rader ?? []).filter((r) => r[8]).map((r) => [normNavn(r[0]), r[8]]));
  const klasser = [...new Set(klasseFor.values())].sort((a, b) => a.localeCompare(b, "nb", { numeric: true }));
  $("#detalj-tittel").innerHTML = `<h2>${esc(l.navn)}</h2><div class="liten-tekst">${esc([`${dato(l.dato)}${l.datoAnslatt ? " (anslått dato)" : ""}`, l.km ? `${l.km} km` : null, l.sted, l.land].filter(Boolean).join(" · "))}</div>`;
  const plassCelle = (p) => (MEDALJE[p] ? `<span class="medalje" role="img" aria-label="${MEDALJE_NAVN[p]}, ${p}. plass">${MEDALJE[p]}</span>` : `${p}.`);
  const rader = liste
    .slice(0, 1000)
    .map(([nr, p, r]) => `<tr class="klikk" data-nr="${nr}" data-kjonn="${kjonn}" data-plass="${r[1]}" data-sok="${esc(sokTekst(p[0], p[1]))}" data-klasse="${esc(klasseFor.get(normNavn(p[0])) ?? "")}">
        <td class="tall ${plassKlasse(r[1])}">${plassCelle(r[1])}</td>
        <td><div class="navn"><span class="nt">${folgerMerke(kjonn, p)}${esc(p[0])}</span>${laglogo(rankingLag(kjonn, nr))}</div><div class="liten-tekst nt">${esc([p[1], p[2]].filter(Boolean).join(" · "))}</div></td>
        <td class="tall">${tid(r[2])}<span class="kun-smal poeng-smal">${tallFormat.format(r[3])} p</span></td>
        <td class="tall poeng skjul-smal">${tallFormat.format(r[3])}</td>
        <td class="tall skjul-smal">${nr}.</td>
      </tr>`)
    .join("");

  // Pallen
  const pall = liste.slice(0, 3);
  const vinnertid = pall[0]?.[2][2];
  const pallHtml = pall.length
    ? `<div class="pall" aria-label="Pallen">${pall
        .map(([nr, p, r]) => {
          const kode = rankingLag(kjonn, nr);
          return `<button class="pall-kort p${r[1]}" data-nr="${nr}" data-kjonn="${kjonn}"><span class="pall-medalje" aria-hidden="true">${MEDALJE[r[1]] ?? ""}</span><span class="pall-navn">${esc(p[0])}</span>${kode ? `<span class="pall-lag">${laglogo(kode)}</span>` : ""}<span class="pall-klubb">${esc(kode ? laginfo.data?.lag?.[kode]?.navn ?? p[1] : p[1])}</span><span class="pall-tid">${r[1] === 1 || !vinnertid ? tid(r[2]) : `+${tid(r[2] - vinnertid)}`}</span></button>`;
        })
        .join("")}</div>`
    : "";

  // Nøkkeltall
  const iMal = l.antall.M + l.antall.K;
  const brutt = info.brutt ? info.brutt.M + info.brutt.K : null;
  const fordeling = (m, k) => `${heltall.format(m)} menn · ${heltall.format(k)} kvinner`;
  const fart = l.km && vinnertid ? l.km / (vinnertid / 36000) : null;
  const tall = [
    { ikon: "🏁", tall: heltall.format(iMal), tekst: "fullførte", detalj: fordeling(l.antall.M, l.antall.K) },
    brutt != null ? { ikon: "🚫", tall: heltall.format(brutt), tekst: "brøt", detalj: iMal + brutt ? `${String(Math.round((1000 * brutt) / (iMal + brutt)) / 10).replace(".", ",")} % av dem som startet` : "" } : null,
    vinnertid ? { ikon: "⏱️", tall: tid(vinnertid), tekst: `vinnertid ${kjonn === "M" ? "menn" : "kvinner"}`, detalj: fart ? `${tallFormat.format(fart)} km/t i snitt` : "" } : null,
    info.vaer ? { ikon: info.vaer.ikon, tall: `${Math.round(info.vaer.temp)}°`.replace("-", "−"), tekst: info.vaer.tekst.toLowerCase(), detalj: `ved start, ${Math.round(info.vaer.vind)} m/s` } : null,
  ].filter(Boolean);
  const tallHtml = `<div class="nokkeltall">${tall.map((t) => `<div><span class="nk-tall"><span aria-hidden="true">${esc(t.ikon)}</span> ${esc(t.tall)}</span><span class="nk-tekst">${esc(t.tekst)}</span>${t.detalj ? `<span class="nk-detalj">${esc(t.detalj)}</span>` : ""}</div>`).join("")}</div>`;

  // Mer om rennet: korte, sammenleggbare kort med en oppsummering (ranking mot resultat, løpsutvikling, løypa,
  // vær, fakta og media), så resultatlisten kommer høyt opp
  const deler = [];
  if (sammenligning) {
    const s = sammenligning;
    deler.push({ id: "prognose", ikon: "🔮", navn: "Ranking mot resultat", teaser: `Favoritten ${s.favoritt.navn} ${s.favoritt.plass ? `ble nr. ${s.favoritt.plass}` : "fullførte ikke"} · ${s.pall} av ${Math.min(3, s.n)} på pallen tippet riktig`, html: prognoseHtml(prognose, s, kjonn, klasseFor, klasser).replace(/<h3>.*?<\/h3>/, "") });
  }
  const utviklingInnhold = utvikling ? utviklingHtml(utvikling, kjonn, liste) : "";
  if (utviklingInnhold) deler.push({ id: "utvikling", ikon: "📈", navn: "Rennutvikling", teaser: "Hvem ledet underveis, og hvem avsluttet sterkest", html: utviklingInnhold.replace(/<h3>.*?<\/h3>/, "") });
  // I media: vises når det er saker, eller rennet er så nytt at det fortsatt overvåkes
  const nyttRenn = Date.now() - Date.parse(l.dato) < 21 * 86_400_000;
  if (info.media?.length || (nyttRenn && info.mediaSjekket)) {
    const n = info.media?.length ?? 0;
    deler.push({ id: "media", ikon: "📰", navn: n ? `I media (${n})` : "I media", teaser: n ? info.media[0].tittel : "Ingen saker ennå – sjekkes flere ganger i døgnet", html: mediaListeHtml(info.media ?? [], info.mediaSjekket ?? null) });
  }
  deler.push({ id: "loype", plassholder: true });
  if (info.vaer) deler.push({ id: "vaer", ikon: info.vaer.ikon, navn: "Været under rennet", teaser: info.vaer.oppsummering, html: resultatVaerHtml(info.vaer) });
  if (info.fakta?.length) deler.push({ id: "fakta", ikon: "💡", navn: "Visste du at …", teaser: info.fakta[0].tekst, html: faktaHtml(info.fakta).replace(/<h3>.*?<\/h3>/, "") });

  const merHtml = deler.length
    ? `<div class="mer-om">${deler.map((d, n) => d.plassholder ? `<details class="mer-del" data-del="loype" id="loype-boks" data-lop="${esc(l.id)}" hidden></details>` : `<details class="mer-del" data-del="${d.id}"${n === 0 && innerWidth > 900 ? " open" : ""}><summary><span class="mer-ikon" aria-hidden="true">${esc(d.ikon)}</span><span class="mer-tekst"><b>${esc(d.navn)}</b><span>${esc(d.teaser)}</span></span></summary><div class="mer-innhold">${d.html}</div></details>`).join("")}</div>`
    : "";

  $("#detalj-innhold").innerHTML = `
    <div class="kontroller">
      <div class="kjonn" role="group" aria-label="Kjønn">
        <button data-lopkjonn="M" data-lop="${i}" class="${kjonn === "M" ? "aktiv" : ""}">Menn (${heltall.format(l.antall.M)})</button>
        <button data-lopkjonn="K" data-lop="${i}" class="${kjonn === "K" ? "aktiv" : ""}">Kvinner (${heltall.format(l.antall.K)})</button>
      </div>
      ${merke(l.niva)}
    </div>
    ${pallHtml}
    ${tallHtml}
    ${merHtml}
    <div class="lenker">${delside ? `<button class="live-del" data-delresultat="${esc(delside)}" data-navn="${esc(l.navn)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Del resultatene</button><button class="live-del" data-storyrenn="${esc(delside)}" data-navn="${esc(l.navn)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>Bilde til Instagram</button>` : ""}${ekstern(l.url, "Offisielle resultater")}${ekstern(l.scUrl, "Ski Classics")}</div>
    ${liste.length ? `<h3 class="resultat-tittel">Resultater ${kjonn === "M" ? "menn" : "kvinner"}</h3>${tabellFilterHtml("res", klasser, liste.length)}<div class="tabellramme"><table class="tabell resultattabell" data-filter="res">
      <thead><tr><th class="tall"><span class="skjul-smal">Plass</span><span class="kun-smal" aria-hidden="true">#</span></th><th>Løper</th><th class="tall">Tid</th><th class="tall skjul-smal">Poeng</th><th class="tall skjul-smal">Ranking</th></tr></thead>
      <tbody>${rader}</tbody>
    </table></div>${liste.length > 1000 ? `<p class="hint">Viser de 1000 første av ${heltall.format(liste.length)}.</p>` : ""}` : `<div class="tom">Ingen resultater.</div>`}
    <p class="hint">${vekt ? `Rennvekt ${String(vekt).replace(".", ",")} (feltstyrke ${String(l.felt[kjonn]).replace(".", ",")}).` : "For få i mål til å gi poeng."} Ranking er plassen i rankingen nå. Trykk på en løper for å se alle rennene.</p>`;
  apneDetalj();
  // Løypa (kart, høydeprofil, avspilling) når rennet har løypespor
  sporFor(l).then((spor) => {
    const boks = $("#loype-boks");
    if (!spor || !boks || boks.dataset.lop !== l.id) return;
    const avspilling = (utvikling?.[kjonn]?.rader ?? []).some((r) => r[7] && r[9]?.length);
    boks.innerHTML = `<summary><span class="mer-ikon" aria-hidden="true">🗺️</span><span class="mer-tekst"><b>Løypa</b><span>${esc(`${km1(spor.km)} km · +${spor.stigning} høydemeter${avspilling ? " · spill av rennet" : ""}`)}</span></span></summary><div class="mer-innhold">${loypeHtml(spor, utvikling, kjonn).replace(/<h3>.*?<\/h3>/, "")}</div>`;
    boks.hidden = false;
    startLoype(boks, spor, utvikling, kjonn);
  });
}

// ---------- Løypa: kart, høydeprofil, avspilling av rennet og etappene ----------
// data/spor.json sier hvilke renn som har løypespor (GPX gjort om med innsamling/verktoy/gpx-spor.mjs);
// data/spor/<id>.json: punkter [lat, lon, høyde, km]. Avspillingen flytter løperne langs løypa ut fra
// mellomtidene i live-stillingen (lineært mellom stasjonene), så den viser omtrent hvor de var.
const sporLager = { oversikt: null, filer: new Map() };
async function sporFor(l) {
  sporLager.oversikt ??= hentJson("data/spor.json").catch(() => ({ spor: {} }));
  if (!(await sporLager.oversikt).spor?.[l.id]) return null;
  if (!sporLager.filer.has(l.id)) sporLager.filer.set(l.id, hentJson(`data/spor/${encodeURIComponent(l.id)}.json`).catch(() => null));
  return sporLager.filer.get(l.id);
}
const km1 = (km) => (Math.round(km * 10) / 10).toLocaleString("nb-NO");
const LOYPE_FARGER = ["#f2c14e", "#c2ccd6", "#e09461", "#6aa5ff", "#74d39b", "#c3a6ff", "#ff8a8f", "#5fd3d3", "#f59ad4", "#b8d36a"];

function sporPunkt(spor, km) {
  const p = spor.punkter;
  if (km <= p[0][3]) return p[0];
  if (km >= p.at(-1)[3]) return p.at(-1);
  let lo = 0, hi = p.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (p[m][3] <= km) lo = m;
    else hi = m;
  }
  const a = p[lo], b = p[hi], f = (km - a[3]) / (b[3] - a[3] || 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, km];
}

// Kilometer ved tiden t (ms etter start), og tiden ved en kilometer, ut fra knutepunktene [[km, ms]]
function kmVed(knuter, t) {
  if (t <= 0) return 0;
  for (let i = 1; i < knuter.length; i++) {
    const [k0, t0] = knuter[i - 1], [k1, t1] = knuter[i];
    if (t <= t1) return k0 + ((k1 - k0) * (t - t0)) / (t1 - t0 || 1);
  }
  return knuter.at(-1)[0];
}
function tidVed(knuter, km) {
  for (let i = 1; i < knuter.length; i++) {
    const [k0, t0] = knuter[i - 1], [k1, t1] = knuter[i];
    if (km <= k1) return t0 + ((t1 - t0) * (km - k0)) / (k1 - k0 || 1);
  }
  return knuter.at(-1)[1];
}
const knuterFor = (r) => [[0, 0], ...r[9].map((m) => [m[0], m[2]])];
// Avstand: «0:03», «1:12», «1:02:05»
const loypeBak = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sek = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sek}` : `${m}:${sek}`;
};
const loypeKlokke = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function stigningMellom(spor, fra, til) {
  let opp = 0, ned = 0, forrige = sporPunkt(spor, fra)[2];
  for (const p of spor.punkter) {
    if (p[3] <= fra || p[3] >= til) continue;
    const d = p[2] - forrige;
    if (d > 0) opp += d;
    else ned -= d;
    forrige = p[2];
  }
  const d = sporPunkt(spor, til)[2] - forrige;
  if (d > 0) opp += d;
  else ned -= d;
  return { opp: Math.round(opp), ned: Math.round(ned) };
}

function loypeHtml(spor, live, kjonn) {
  const p = spor.punkter;
  // Kartet: enkel projeksjon (lengdegrad skalert med cos(breddegrad)), nord opp
  const lat0 = ((Math.min(...p.map((x) => x[0])) + Math.max(...p.map((x) => x[0]))) / 2) * (Math.PI / 180);
  const xs = p.map((x) => x[1] * Math.cos(lat0)), ys = p.map((x) => -x[0]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 18;
  const s = Math.min((600 - 2 * pad) / (maxX - minX || 1), (420 - 2 * pad) / (maxY - minY || 1));
  const KW = Math.round((maxX - minX) * s + 2 * pad), KH = Math.round((maxY - minY) * s + 2 * pad);
  const xy = (q) => [pad + (q[1] * Math.cos(lat0) - minX) * s, pad + (-q[0] - minY) * s];
  // Fargen på løypa etter stigningen over ±100 m
  const klasse = (i) => {
    let a = i, b = i;
    while (a > 0 && p[i][3] - p[a][3] < 0.1) a--;
    while (b < p.length - 1 && p[b][3] - p[i][3] < 0.1) b++;
    const g = ((p[b][2] - p[a][2]) / ((p[b][3] - p[a][3]) * 1000 || 1)) * 100;
    return g > 6 ? "bratt" : g > 2.5 ? "opp" : g < -2.5 ? "ned" : "flat";
  };
  const biter = [];
  let bit = null;
  for (let i = 1; i < p.length; i++) {
    const k = klasse(i);
    if (!bit || bit.k !== k) {
      bit = { k, pkt: [xy(p[i - 1])] };
      biter.push(bit);
    }
    bit.pkt.push(xy(p[i]));
  }
  const linje = (pkt) => pkt.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const stasjoner = (live?.stasjoner ?? []).filter(([, km]) => km > 0);
  const kmMerker = [];
  for (let k = 5; k < spor.km - 1; k += 5) kmMerker.push(k);
  const [sx, sy] = xy(p[0]), [mx, my] = xy(p.at(-1));
  const runde = Math.hypot(sx - mx, sy - my) < 12;
  const kart = `<svg class="loype-kart" viewBox="0 0 ${KW} ${KH}" role="img" aria-label="Kart over løypa">
    <path class="lk-skygge" d="${linje(p.map(xy))}"/>
    ${biter.map((b) => `<path class="lk-${b.k}" d="${linje(b.pkt)}"/>`).join("")}
    ${kmMerker.map((k) => { const [x, y] = xy(sporPunkt(spor, k)); return `<g class="lk-km"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/><text x="${(x + 6).toFixed(1)}" y="${(y - 5).toFixed(1)}">${k}</text></g>`; }).join("")}
    ${stasjoner.filter(([, km]) => km < spor.km - 0.05).map(([navn, km]) => { const [x, y] = xy(sporPunkt(spor, km)); return `<g class="lk-stasjon"><rect x="${(x - 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="8" height="8" rx="2"/><text x="${(x + 8).toFixed(1)}" y="${(y + 14).toFixed(1)}">${esc(navn)} ${km1(km)} km</text></g>`; }).join("")}
    <g class="lk-start"><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="7"/><text x="${sx.toFixed(1)}" y="${(sy + 3.5).toFixed(1)}">${runde ? "S/M" : "S"}</text></g>
    ${runde ? "" : `<g class="lk-mal"><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7"/><text x="${mx.toFixed(1)}" y="${(my + 3.5).toFixed(1)}">M</text></g>`}
    <g class="lk-lopere"></g>
    <circle class="lk-peker" r="6" cx="-20" cy="-20"/>
  </svg>`;
  // Høydeprofilen
  const PW = 600, PH = 150, ML = 40, MR = 8, MT = 10, MB = 22;
  const hMin = Math.floor(spor.lavest / 20) * 20, hMax = Math.ceil(spor.hoyest / 20) * 20;
  const px = (km) => ML + (km / spor.km) * (PW - ML - MR);
  const py = (h) => MT + (1 - (h - hMin) / (hMax - hMin || 1)) * (PH - MT - MB);
  const profilLinje = p.map((q, i) => `${i ? "L" : "M"}${px(q[3]).toFixed(1)},${py(q[2]).toFixed(1)}`).join("");
  const profil = `<svg class="loype-profil" viewBox="0 0 ${PW} ${PH}" role="img" aria-label="Høydeprofil">
    <path class="lp-flate" d="${profilLinje}L${px(spor.km).toFixed(1)},${py(hMin)}L${px(0)},${py(hMin)}Z"/>
    <path class="lp-linje" d="${profilLinje}"/>
    <text x="${ML - 4}" y="${py(hMax) + 4}" text-anchor="end">${hMax}</text>
    <text x="${ML - 4}" y="${py(hMin) + 4}" text-anchor="end">${hMin}</text>
    ${[0, ...kmMerker, spor.km].map((k) => `<text x="${px(k).toFixed(1)}" y="${PH - 6}" text-anchor="middle">${km1(k)}</text>`).join("")}
    ${stasjoner.filter(([, km]) => km < spor.km - 0.05).map(([navn, km]) => `<line class="lp-stasjon" x1="${px(km).toFixed(1)}" x2="${px(km).toFixed(1)}" y1="${MT}" y2="${PH - MB}"/><text class="lp-stasjon-tekst" x="${(px(km) - 3).toFixed(1)}" y="${MT + 10}" text-anchor="end">${esc(navn)}</text>`).join("")}
    <g class="lp-lopere"></g>
    <line class="lp-peker" x1="-10" x2="-10" y1="${MT}" y2="${PH - MB}"/>
    <rect class="lp-flate-trykk" x="${ML}" y="0" width="${PW - ML - MR}" height="${PH}" fill="transparent"/>
  </svg>`;
  // Etappene: høydemeter og de raskeste (alle i mål med alle mellomtidene)
  const rader = (live?.[kjonn]?.rader ?? []).filter((r) => r[7] && r[9]?.length);
  const punkter = [0, ...stasjoner.map(([, km]) => km)];
  const etapper = [];
  for (let e = 1; e < punkter.length; e++) {
    const fra = punkter[e - 1], til = punkter[e];
    const tider = rader
      .map((r) => {
        const kn = knuterFor(r);
        const a = kn.find((k) => Math.abs(k[0] - fra) < 0.01), b = kn.find((k) => Math.abs(k[0] - til) < 0.01);
        return a && b ? { r, t: b[1] - a[1] } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.t - b.t);
    if (!tider.length) continue;
    const navnFra = e === 1 ? "Start" : stasjoner[e - 2][0], navnTil = stasjoner[e - 1][0];
    etapper.push({ fra, til, navnFra, navnTil, ...stigningMellom(spor, fra, til), raskest: tider.slice(0, 3) });
  }
  const etappeHtml = etapper.length
    ? `<h4>Etappene</h4><div class="tabellramme"><table class="tabell etappe-tabell">
      <thead><tr><th>Etappe</th><th class="tall">Høydemeter</th><th>Raskest</th></tr></thead>
      <tbody>${etapper
        .map(
          (e) => `<tr><td><b>${esc(e.navnFra)} → ${esc(e.navnTil)}</b><div class="liten-tekst">${km1(e.fra)}–${km1(e.til)} km · ${km1(e.til - e.fra)} km</div></td>
          <td class="tall">+${e.opp}<div class="liten-tekst">−${e.ned}</div></td>
          <td>${e.raskest.map((x, n) => `<div class="etappe-lop"><span>${n + 1}. ${esc(x.r[0])}</span><span class="tall">${loypeBak(x.t)}</span></div>`).join("")}</td></tr>`,
        )
        .join("")}</tbody></table></div>`
    : "";
  // Avspillingen: topp 10 og valgfri løper
  const iMal = rader.slice().sort((a, b) => a[5] - b[5]);
  const avspilling = iMal.length
    ? `<div class="avspilling">
      <div class="av-kontroller">
        <button class="av-spill" data-avspill aria-label="Spill av rennet">▶</button>
        <input type="range" class="av-tid" min="0" max="1000" value="0" aria-label="Tid i rennet">
        <span class="av-klokke tall">0:00:00</span>
      </div>
      <label class="av-folg">Følg også <select data-avfolg><option value="">velg løper …</option>${iMal.map((r, n) => `<option value="${n}">${n + 1}. ${esc(r[0])}</option>`).join("")}</select></label>
      <ol class="av-stilling"></ol>
      <p class="hint">Posisjonene er regnet ut fra mellomtidene (jevn fart mellom stasjonene), så de viser omtrent hvor løperne var.</p>
    </div>`
    : "";
  return `<section class="loype" aria-label="Løypa">
    <h3><span aria-hidden="true">🗺️</span> Løypa</h3>
    <p class="loype-fakta">${km1(spor.km)} km · <b>+${spor.stigning} m</b> / −${spor.fall} m · ${spor.lavest}–${spor.hoyest} moh.<span class="loype-lesing"></span></p>
    <div class="loype-grid"><div>${kart}<div class="lk-forklaring"><span class="lkf flat"></span>flatt <span class="lkf opp"></span>stigning <span class="lkf bratt"></span>bratt <span class="lkf ned"></span>utfor</div></div>
    <div>${profil}${avspilling}</div></div>
    ${etappeHtml}
  </section>`;
}

function startLoype(boks, spor, live, kjonn) {
  const p = spor.punkter;
  const kart = boks.querySelector(".loype-kart"), profil = boks.querySelector(".loype-profil");
  if (!kart || !profil) return;
  // Samme projeksjon som i loypeHtml
  const lat0 = ((Math.min(...p.map((x) => x[0])) + Math.max(...p.map((x) => x[0]))) / 2) * (Math.PI / 180);
  const xs = p.map((x) => x[1] * Math.cos(lat0)), ys = p.map((x) => -x[0]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 18, s = Math.min((600 - 2 * pad) / (maxX - minX || 1), (420 - 2 * pad) / (maxY - minY || 1));
  const xy = (q) => [pad + (q[1] * Math.cos(lat0) - minX) * s, pad + (-q[0] - minY) * s];
  const PW = 600, PH = 150, ML = 40, MR = 8, MT = 10, MB = 22;
  const hMin = Math.floor(spor.lavest / 20) * 20, hMax = Math.ceil(spor.hoyest / 20) * 20;
  const px = (km) => ML + (km / spor.km) * (PW - ML - MR);
  const py = (h) => MT + (1 - (h - hMin) / (hMax - hMin || 1)) * (PH - MT - MB);
  const lesing = boks.querySelector(".loype-lesing");
  const peker = kart.querySelector(".lk-peker"), pekerP = profil.querySelector(".lp-peker");
  const visKm = (km) => {
    const q = sporPunkt(spor, km);
    const [x, y] = xy(q);
    peker.setAttribute("cx", x.toFixed(1));
    peker.setAttribute("cy", y.toFixed(1));
    pekerP.setAttribute("x1", px(km).toFixed(1));
    pekerP.setAttribute("x2", px(km).toFixed(1));
    lesing.textContent = ` · ${km1(km)} km: ${Math.round(q[2])} moh.`;
  };
  const svgPunkt = (svg, e) => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };
  profil.addEventListener("pointermove", (e) => {
    const { x } = svgPunkt(profil, e);
    visKm(Math.min(spor.km, Math.max(0, ((x - ML) / (PW - ML - MR)) * spor.km)));
  });
  kart.addEventListener("pointermove", (e) => {
    const { x, y } = svgPunkt(kart, e);
    let best = 0, bestD = Infinity;
    p.forEach((q, i) => {
      const [qx, qy] = xy(q);
      const d = (qx - x) ** 2 + (qy - y) ** 2;
      if (d < bestD) (bestD = d), (best = i);
    });
    if (bestD < 900) visKm(p[best][3]);
  });

  // Avspilling
  const rader = (live?.[kjonn]?.rader ?? []).filter((r) => r[7] && r[9]?.length).sort((a, b) => a[5] - b[5]);
  const spill = boks.querySelector("[data-avspill]");
  if (!spill || !rader.length) return;
  const glider = boks.querySelector(".av-tid"), klokkeEl = boks.querySelector(".av-klokke"), stilling = boks.querySelector(".av-stilling");
  const valg = boks.querySelector("[data-avfolg]");
  const gK = kart.querySelector(".lk-lopere"), gP = profil.querySelector(".lp-lopere");
  let viste = [];
  const velg = () => {
    viste = rader.slice(0, 10).map((r, n) => ({ r, n, kn: knuterFor(r), farge: LOYPE_FARGER[n] }));
    const ekstra = valg.value === "" ? null : Number(valg.value);
    if (ekstra != null && ekstra >= 10) viste.push({ r: rader[ekstra], n: ekstra, kn: knuterFor(rader[ekstra]), farge: "#ffffff", folg: true });
    if (ekstra != null && ekstra < 10) viste[ekstra].folg = true;
    gK.innerHTML = viste.map((v) => `<g class="lk-loper${v.folg ? " folg" : ""}"><circle r="${v.folg ? 7 : 5.5}" fill="${v.farge}"/><text y="3.5">${v.n + 1}</text></g>`).join("");
    gP.innerHTML = viste.map((v) => `<circle class="lp-loper${v.folg ? " folg" : ""}" r="${v.folg ? 5 : 4}" fill="${v.farge}"/>`).join("");
  };
  velg();
  const slutt = () => Math.max(...viste.map((v) => v.kn.at(-1)[1]));
  let t = 0, kjorer = false, sist = 0;
  const VARIGHET = 30_000; // hele rennet på 30 sekunder
  const tegn = () => {
    const posisjoner = viste.map((v) => ({ ...v, km: kmVed(v.kn, t) }));
    const kE = [...gK.children], pE = [...gP.children];
    posisjoner.forEach((v, i) => {
      const q = sporPunkt(spor, v.km);
      const [x, y] = xy(q);
      kE[i].setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      pE[i].setAttribute("cx", px(v.km).toFixed(1));
      pE[i].setAttribute("cy", py(q[2]).toFixed(1));
    });
    // Lederen tegnes øverst (sist i SVG-en)
    const rekke = [...posisjoner].sort((a, b) => b.km - a.km || a.r[5] - b.r[5]);
    for (const v of [...rekke].reverse()) {
      const i = posisjoner.indexOf(v);
      gK.appendChild(kE[i]);
      gP.appendChild(pE[i]);
    }
    const leder = rekke[0];
    stilling.innerHTML = rekke
      .map((v, i) => {
        const iMal = v.km >= spor.km - 0.001;
        const bak = i && !iMal ? t - tidVed(leder.kn, v.km) : iMal ? v.kn.at(-1)[1] - leder.kn.at(-1)[1] : 0;
        return `<li class="${v.folg ? "folg" : ""}"><span class="av-prikk" style="background:${v.farge}"></span><span class="av-navn">${esc(v.r[0])}</span><span class="tall">${iMal ? `${i ? `+${loypeBak(bak)}` : loypeKlokke(v.kn.at(-1)[1])} 🏁` : `${km1(v.km)} km${i && bak > 500 ? ` · +${loypeBak(bak)}` : ""}`}</span></li>`;
      })
      .join("");
    klokkeEl.textContent = loypeKlokke(t);
    glider.value = String(Math.round((t / slutt()) * 1000));
  };
  const steg = (naa) => {
    if (!kjorer || !boks.isConnected) return;
    const dt = naa - sist;
    sist = naa;
    t = Math.min(slutt(), t + (dt * slutt()) / VARIGHET);
    tegn();
    if (t >= slutt()) {
      kjorer = false;
      spill.textContent = "↺";
      return;
    }
    requestAnimationFrame(steg);
  };
  spill.addEventListener("click", () => {
    if (kjorer) {
      kjorer = false;
      spill.textContent = "▶";
      return;
    }
    if (t >= slutt()) t = 0;
    kjorer = true;
    spill.textContent = "⏸";
    sist = performance.now();
    requestAnimationFrame(steg);
  });
  glider.addEventListener("input", () => {
    t = (Number(glider.value) / 1000) * slutt();
    tegn();
  });
  valg.addEventListener("change", () => {
    velg();
    tegn();
  });
  tegn();
}

// ---------- Regler ----------

function visRegler() {
  if (kommende.data) {
    $("#r-kbeste").textContent = kommende.data.regler.beste;
  }
  if (!tilstand.data) return;
  const r = tilstand.data.regler;
  const komma = (x) => String(x).replace(".", ",");
  $("#r-beste").textContent = r.besteAntall;
  $("#r-eks").textContent = r.eksponent;
  $("#r-bonus").textContent = r.bonus.map((b, i) => `${i + 1}.: ${b}`).join("  ·  ");
  $("#r-felt").textContent = `${komma(r.feltMin)}–1,0`;
  $("#tidstabell tbody").innerHTML = [0, 2, 5, 10, 20, 30, 50, 100]
    .map((p) => `<tr><td>${p === 0 ? "Vinner" : `${p} %`}</td><td class="tall">${tallFormat.format(100 * (1 / (1 + p / 100)) ** r.eksponent)}</td></tr>`)
    .join("");
  $("#r-niva").innerHTML = Object.entries(r.niva)
    .map(([k, v]) => `<tr><td>${merke(k)} ${esc(tilstand.data.nivaNavn[k])}</td><td class="tall">${komma(v.toFixed(1))}</td></tr>`)
    .join("");
  const d = [...r.distanse].reverse();
  $("#r-distanse").innerHTML = d
    .map(([km, v], i) => `<tr><td>${i < d.length - 1 ? `${km}–${d[i + 1][0] - 1} km` : `${km} km og lengre`}</td><td class="tall">${komma(v.toFixed(1))}</td></tr>`)
    .join("");
}

// ---------- Kommende renn ----------
// kommende.json: løpere = [navn, klubb, nasjon, født, formpoeng, formrank, poeng/rank per sesong ...]
// pameldte per renn og kjønn = indeks i løperlisten, eller [navn, klubb, født] for dem uten resultater

const kommende = { data: null, laster: null, kjonn: "M" };

async function lastKommende() {
  if (kommende.data || kommende.laster) return kommende.laster;
  kommende.laster = hentJson("data/kommende.json")
    .then((d) => {
      kommende.data = d;
      visRegler();
      visKommende();
    })
    .catch(() => {
      kommende.laster = null; // prøv igjen neste gang fanen åpnes
      $("#kommendehint").textContent = "Klarte ikke å hente påmeldingene. Prøv igjen om litt.";
    });
  return kommende.laster;
}

// Nivået på feltet (0–100) vises først når minst 10 påmeldte har formpoeng; med færre sier tallet lite
const NIVA_MIN_RANGERTE = 10;
function styrkeBar(verdi, maks, rangerte = NIVA_MIN_RANGERTE) {
  if (rangerte < NIVA_MIN_RANGERTE) return "";
  const bredde = maks > 0 ? Math.max(2, Math.round((100 * verdi) / maks)) : 0;
  return `<div class="styrke"><span>Nivå</span><div class="bar"><span style="width:${bredde}%"></span></div><b class="tall">${tallFormat.format(verdi)}</b></div>`;
}

function visKommende() {
  const d = kommende.data;
  if (!d) return;
  const kj = kommende.kjonn;
  const sok = $("#ksok").value.trim().toLowerCase();
  const sortering = $("#ksortering").value;
  let lop = d.lop.map((l, i) => [i, l]).filter(([, l]) => (l.antall[kj] ?? 0) > 0);
  const treff = sok.length >= 2 ? finnPameldte(sok) : [];
  if (sok) {
    const medTreff = new Set(treff.filter((t) => t.kj === kj).map((t) => t.i));
    lop = lop.filter(([i, l]) => medTreff.has(i) || `${l.navn} ${l.sted ?? ""}`.toLowerCase().includes(sok));
  }
  if (sortering === "styrke") lop.sort((a, b) => b[1].styrke[kj] - a[1].styrke[kj]);
  if (sortering === "pameldte") lop.sort((a, b) => b[1].antall[kj] - a[1].antall[kj]);
  const maks = Math.max(1, ...d.lop.map((l) => l.styrke[kj] ?? 0));
  const oppdatert = new Date(d.oppdatert);
  $("#kommendehint").innerHTML = `${d.lop.length} kommende renn med påmeldte.<span class="skjul-smal"> Formpoeng fra ${esc(d.sesonger.map((s) => s.navn).join(" og "))}. Påmeldingene ble hentet ${oppdatert.toLocaleDateString("nb-NO", { day: "numeric", month: "long" })}.</span> Trykk på et renn for alle påmeldte.`;
  oppdaterFiltertall();
  const html = [];
  if (treff.length) html.push(treffTabell(treff, sok));
  if (lop.length === 0) {
    $("#kommendeliste").innerHTML = html.join("") + (treff.length ? "" : `<div class="tom">Ingen kommende renn eller påmeldte passer søket.</div>`);
    return;
  }
  if (treff.length) html.push(`<div class="maned">Renn</div>`);
  let maned = "";
  for (const [i, l] of lop) {
    const m = l.dato.slice(0, 7);
    if (sortering === "dato" && m !== maned) {
      maned = m;
      html.push(`<div class="maned">${MANEDER[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</div>`);
    }
    const favoritter = l.pameldte[kj]
      .filter((p) => typeof p === "number")
      .slice(0, 3)
      .map((p) => esc(d[kj][p][0]))
      .join(", ");
    const [, mnd, dag] = l.dato.split("-");
    html.push(`<button class="lopkort" data-kommende="${i}">
      <div class="dato"><b>${Number(dag)}</b>${KORT_MND[Number(mnd) - 1]}${l.datoAnslatt ? "*" : ""}</div>
      <div class="info">
        <div class="tittel">${esc(l.navn)}</div>
        <div class="vinnere">${favoritter ? `Favoritter: ${favoritter}` : "Ingen påmeldte med resultater ennå"}</div>
        ${l.antattListe ? `<div class="liten-tekst">Antatt startliste: ${l.antattFra ? "de som fullførte i fjor" : "registrerte Pro Team-løpere"}</div>` : ""}
        ${styrkeBar(l.styrke[kj], maks, l.rangerte?.[kj] ?? 0)}
      </div>
      <div class="hoyre">${merke(l.niva)}${[l.km ? `${l.km} km` : null, l.land].filter(Boolean).length ? `<span>${[l.km ? `${l.km} km` : null, l.land].filter(Boolean).join(" · ")}</span>` : ""}<span>${heltall.format(l.antall[kj])} ${l.antattListe ? (l.antattFra ? "fullførte i fjor" : "Pro Team-løpere") : "påmeldt"}</span></div>
    </button>`);
  }
  $("#kommendeliste").innerHTML = html.join("");
}

// Alle påmeldte (begge kjønn) som passer søket, med forventet plassering i hvert renn
function finnPameldte(sok) {
  const d = kommende.data;
  const ut = [];
  for (const kj of ["M", "K"]) {
    d.lop.forEach((l, i) => {
      const liste = l.pameldte[kj] ?? [];
      const rangerte = l.rangerte[kj] ?? 0;
      liste.forEach((p, n) => {
        const kjent = typeof p === "number";
        const [navn, klubb, fodt] = kjent ? [d[kj][p][0], d[kj][p][1], d[kj][p][3]] : p;
        if (!`${navn} ${klubb}`.toLowerCase().includes(sok)) return;
        ut.push({ i, kj, navn, klubb, fodt, forv: kjent ? n + 1 : null, rangerte, antall: l.antall[kj], form: kjent ? d[kj][p][4] : 0, lag: kjent ? (d.lag?.[kj]?.[p] ?? null) : null });
      });
    });
  }
  return ut.sort((a, b) => a.navn.localeCompare(b.navn, "nb") || d.lop[a.i].dato.localeCompare(d.lop[b.i].dato));
}

function treffTabell(treff, sok) {
  const d = kommende.data;
  const vis = treff.slice(0, 200);
  const rader = vis
    .map((t) => {
      const l = d.lop[t.i];
      const plass = t.forv ? `<b class="${plassKlasse(t.forv)}">${t.forv}.</b> <span class="liten-tekst">av ${heltall.format(t.rangerte)}</span>` : `<span class="liten-tekst">uten resultater</span>`;
      return `<tr class="klikk" data-ktreff="${t.i}" data-kkj="${t.kj}" data-navn="${esc(t.navn)}">
        <td><div class="navn">${esc(t.navn)}${laglogo(t.lag)}</div><div class="liten-tekst">${esc([t.kj === "M" ? "Menn" : "Kvinner", t.klubb, t.fodt ? `f. ${t.fodt}` : null].filter(Boolean).join(" · "))}</div></td>
        <td><div>${esc(l.navn)}</div><div class="liten-tekst">${dato(l.dato, true)}${l.datoAnslatt ? "*" : ""} · ${heltall.format(t.antall)} påmeldt</div></td>
        <td class="tall">${plass}</td>
        <td class="tall poeng skjul-smal">${t.form ? tallFormat.format(t.form) : "–"}</td>
      </tr>`;
    })
    .join("");
  return `<div class="maned">Påmeldte som passer «${esc(sok)}» (${heltall.format(treff.length)})</div>
    <div class="tabellramme"><table class="tabell">
      <thead><tr><th>Løper</th><th>Renn</th><th class="tall">Forventet</th><th class="tall skjul-smal">Formpoeng</th></tr></thead>
      <tbody>${rader}</tbody>
    </table></div>${treff.length > vis.length ? `<p class="hint">Viser de ${vis.length} første. Skriv mer av navnet for å snevre inn.</p>` : ""}`;
}

// «Visste du at …» for ett renn (samme kort som fun facts-boksen)
function faktaHtml(fakta) {
  if (!fakta?.length) return "";
  return `<section class="rennfakta" aria-label="Visste du at"><h3>Visste du at …</h3><div class="funfacts-rad">${fakta
    .map(
      (f) => `<div class="fakta"><span class="ff-tall"><span class="ff-ikon" aria-hidden="true">${esc(f.ikon)}</span>${esc(typeof f.tall === "number" ? heltall.format(f.tall) : f.tall)}</span><span class="ff-tekst">${esc(f.tekst)}</span>${f.detalj ? `<span class="ff-detalj">${esc(f.detalj)}</span>` : ""}</div>`,
    )
    .join("")}</div></section>`;
}

// ---------- Grunnlaget for formpoeng og seeding ----------

// Ren sesong (uten fjorårets renn) for formpoeng-grunnlaget. Den løpende rankingen har egen fil for det.
const sesongLager = new Map();
function sesongRanking(sesong) {
  if (!sesongLager.has(sesong))
    sesongLager.set(
      sesong,
      rankingFor(sesong).then((r) => (r?.periode?.rullerende ? hentJson(`data/ranking-${sesong}-sesong.json`) : r)),
    );
  return sesongLager.get(sesong);
}

const rankingLager = new Map();
async function rankingFor(sesong) {
  if (tilstand.sesong === sesong && tilstand.data) return tilstand.data;
  if (!rankingLager.has(sesong)) rankingLager.set(sesong, hentJson(`data/ranking-${sesong}.json`));
  return rankingLager.get(sesong);
}

// kj + indeks i kommende-løperlisten. tilbake: rennet dialogen skal tilbake til ({ i, kj })
async function visGrunnlag(kj, idx, tilbake) {
  const d = kommende.data;
  const p = d[kj][idx];
  if (!p) return;
  const kode = d.lag?.[kj]?.[idx];
  $("#detalj-tittel").innerHTML = `<h2>${esc(p[0])}${laglogo(kode, "laglogo stor")}</h2><div class="liten-tekst">${esc([kode ? laginfo.data?.lag?.[kode]?.navn : p[1], p[2], p[3] ? `født ${p[3]}` : null].filter(Boolean).join(" · "))}</div>`;
  const tilbakeKnapp = tilbake ? `<button type="button" class="lenkeknapp" data-tilbake="${tilbake.i}" data-tkj="${tilbake.kj}">← Tilbake til påmeldingslisten</button>` : "";
  $("#detalj-innhold").innerHTML = `${tilbakeKnapp}<p class="hint">Henter resultatene …</p>`;
  apneDetalj();
  try {
    const sesonger = await Promise.all(d.sesonger.map(async (s) => ({ ...s, data: await sesongRanking(s.sesong) })));
    const rank = d.sesonger.map((_, si) => p[7 + si * 2] ?? null);
    const trend = await formtrendFraRankingen(d.sesonger.at(-1).sesong, kj, p[0], p[3]);
    const g = beregnGrunnlag(sesonger, kj, rank, { fjorVekt: d.regler.fjorVekt, aldring: !!d.regler.aldring, ref: d.regler.ref ?? null, beste: d.regler.beste, fis: d.fis?.[kj]?.[idx] ?? null, fisVekt: d.regler.fisVekt ?? 0.7, fisListe: d.fisListe?.navn ?? null });
    // Forventet plass i rennet (påmeldte med formpoeng, i rekkefølge) og i klassen hos arrangøren
    let forventet = "";
    const l = tilbake ? d.lop[tilbake.i] : null;
    if (l && p[4] > 0) {
      const kjenteIdx = (l.pameldte[kj] ?? []).filter((x) => typeof x === "number");
      const klasser = l.klasser?.[kj] ?? [];
      const n = kjenteIdx.indexOf(idx);
      const rangerte = kjenteIdx.map((x, m) => ({ form: d[kj][x]?.[4] ?? 0, klasse: klasser[m] ?? "" })).filter((x) => x.form > 0);
      if (n >= 0) {
        const plass = rangerte.filter((x) => x.form > p[4]).length + 1;
        const klasse = klasser[n] ?? "";
        const iKlasse = rangerte.filter((x) => x.klasse === klasse);
        const kort = (tall, tekst, detalj) => `<div><b>${tall}</b><span>${tekst}</span>${detalj ? `<span class="nk-detalj">${detalj}</span>` : ""}</div>`;
        forventet = `<div class="nokkeltall forventet">
          ${kort(`${plass}.`, "forventet plass", `av ${heltall.format(rangerte.length)} rangerte ${kj === "M" ? "menn" : "kvinner"}`)}
          ${klasse ? kort(`${iKlasse.filter((x) => x.form > p[4]).length + 1}.`, `forventet i ${esc(klasse)}`, `av ${heltall.format(iKlasse.length)} rangerte i klassen`) : ""}
        </div>
        <p class="hint forventet-hint">Forventet plass i ${esc(l.navn)} ut fra formpoengene til de påmeldte.</p>`;
      }
    }
    $("#detalj-innhold").innerHTML = `${tilbakeKnapp}
      ${forventet}
      <div class="nokkeltall">
        <div><b>${tallFormat.format(p[4])}</b><span>formpoeng</span></div>
        ${d.plass ? `<div><b>${d.plass[kj]?.[idx] ? `${heltall.format(d.plass[kj][idx])}.` : "–"}</b><span>plass i rankingen</span></div>` : ""}
        ${d.sesonger.map((s, si) => `<div><b>${p[7 + si * 2] ? `${p[7 + si * 2]}.` : "–"}</b><span>i rankingen ${esc(s.navn)}</span></div>`).join("")}
      </div>
      ${grunnlagHtml(g, esc, (x) => tallFormat.format(x), trend)}`;
  } catch {
    $("#detalj-innhold").innerHTML = `${tilbakeKnapp}<p class="hint">Klarte ikke å hente resultatene. Prøv igjen om litt.</p>`;
  }
}

// ---------- Seeding i puljer ----------

// rader: eget navn og antall per pulje ({ navn, antall, endret }); endret = brukeren har satt antallet selv
const seedOppsett = { puljer: 5, maks: null, kjonn: "MK", apen: false, renn: null, siste: null, tilpass: false, rader: [] };

// Holder én rad per pulje. Antall som brukeren ikke har endret, settes til like store puljer.
function oppdaterPuljeRader() {
  const i = Number($("#seeding").dataset.renn);
  const l = kommende.data.lop[i];
  const n = Math.max(1, Math.min(200, Math.floor(Number($("#seed-puljer").value) || 1)));
  const totalt = seedLopere(l, $("#seed-kjonn").value).length;
  const rader = seedOppsett.rader.slice(0, n);
  for (let p = 0; p < n; p++) rader[p] ??= { navn: "", antall: 0, endret: false };
  // Puljer brukeren ikke har satt antall på, deler resten av de påmeldte likt mellom seg
  // (maks per pulje gjelder ikke når hver pulje har eget antall)
  const frie = rader.filter((r) => !r.endret);
  const igjen = Math.max(0, totalt - rader.filter((r) => r.endret).reduce((sum, r) => sum + r.antall, 0));
  frie.forEach((r, k) => (r.antall = Math.floor(igjen / frie.length) + (k < igjen % frie.length ? 1 : 0)));
  seedOppsett.rader = rader;
  return { totalt };
}

function tegnPuljeOppsett() {
  const boks = $("#seed-oppsett");
  seedOppsett.tilpass = $("#seed-tilpass").checked;
  $("#seed-maks").closest("label").hidden = seedOppsett.tilpass; // maks gjelder bare like store puljer
  if (!seedOppsett.tilpass) {
    boks.innerHTML = "";
    return;
  }
  const { totalt } = oppdaterPuljeRader();
  boks.innerHTML = `
    <div class="seed-rader">
      ${seedOppsett.rader
        .map(
          (r, p) => `<div class="seed-rad">
            <span class="tall">${p + 1}</span>
            <input type="text" data-pnavn="${p}" value="${esc(r.navn)}" placeholder="Pulje ${p + 1}" aria-label="Navn på pulje ${p + 1}" maxlength="60">
            <input type="number" data-pantall="${p}" value="${r.antall}" min="0" max="20000" inputmode="numeric" aria-label="Antall i pulje ${p + 1}">
          </div>`,
        )
        .join("")}
    </div>
    <p class="hint" id="seed-kapasitet"></p>`;
  visKapasitet(totalt);
}

function visKapasitet(totalt = seedLopere(kommende.data.lop[Number($("#seeding").dataset.renn)], $("#seed-kjonn").value).length) {
  const el = $("#seed-kapasitet");
  if (!el) return;
  const kap = seedOppsett.rader.reduce((s, r) => s + (Number(r.antall) || 0), 0);
  el.textContent = `Plass til ${heltall.format(kap)} av ${heltall.format(totalt)} påmeldte${kap < totalt ? ` – mangler ${heltall.format(totalt - kap)} plasser` : kap > totalt ? ` – ${heltall.format(kap - totalt)} ledige plasser` : ""}. Puljene fylles i rekkefølge med de sterkeste først. Antall du setter selv, beholdes; de andre puljene deler resten likt.`;
}

function seedLopere(l, kjonn) {
  const d = kommende.data;
  const ut = [];
  for (const kj of kjonn === "MK" ? ["M", "K"] : [kjonn]) {
    for (const p of l.pameldte[kj] ?? []) {
      if (typeof p === "number") {
        const [navn, klubb, nasjon, fodt, form, formRank] = d[kj][p];
        ut.push({ navn, klubb, nasjon, fodt, form, formRank, kj, lag: d.lag?.[kj]?.[p] ?? null, idx: p });
      } else ut.push({ navn: p[0], klubb: p[1], nasjon: null, fodt: p[2], form: 0, formRank: null, kj });
    }
  }
  return ut;
}

function kjorSeeding() {
  const i = Number($("#seeding").dataset.renn);
  const l = kommende.data.lop[i];
  const puljer = Number($("#seed-puljer").value);
  const maks = Number($("#seed-maks").value);
  const kjonn = $("#seed-kjonn").value;
  Object.assign(seedOppsett, { puljer, maks, kjonn, renn: i, apen: true });
  const tilpass = seedOppsett.tilpass;
  if (!(puljer >= 1) || (!tilpass && !(maks >= 1))) {
    $("#seed-resultat").innerHTML = `<p class="hint">Skriv inn antall puljer og maks per pulje (minst 1).</p>`;
    return;
  }
  if (tilpass) oppdaterPuljeRader();
  const res = tilpass ? seedPuljerTilpasset(seedLopere(l, kjonn), seedOppsett.rader) : seedPuljer(seedLopere(l, kjonn), puljer, maks);
  seedOppsett.siste = { res, renn: l.navn, kjonn };
  const spenn = (pl) => {
    const f = pl.lopere.filter((x) => x.form > 0).map((x) => x.form);
    return f.length ? `${tallFormat.format(Math.max(...f))}–${tallFormat.format(Math.min(...f))}` : "uten resultater";
  };
  const fordeling = (pl) => {
    const m = pl.lopere.filter((x) => x.kj === "M").length;
    const k = pl.lopere.length - m;
    return kjonn === "MK" ? ` · ${heltall.format(m)} menn, ${heltall.format(k)} kvinner` : "";
  };
  const rader = (pl) =>
    pl.lopere
      .map(
        (x, j) => `<tr${x.idx !== undefined ? ` class="klikk" data-kperson="${x.idx}" data-kkjonn="${x.kj}" data-renn="${i}"` : ""}>
          <td class="tall">${j + 1}</td>
          <td><div class="navn">${esc(x.navn)}${laglogo(x.lag)}</div><div class="liten-tekst">${esc([kjonn === "MK" ? (x.kj === "M" ? "Mann" : "Kvinne") : null, x.klubb, x.fodt ? `f. ${x.fodt}` : null].filter(Boolean).join(" · "))}</div></td>
          <td class="tall poeng">${x.form ? tallFormat.format(x.form) : "–"}</td>
        </tr>`,
      )
      .join("");
  const ikkePlass = !res.utenPlass.length
    ? ""
    : tilpass
      ? `<p class="seed-varsel"><b>${heltall.format(res.utenPlass.length)} får ikke plass.</b> Puljene har plass til ${heltall.format(res.kapasitet)}. Øk antallet i puljene med til sammen ${heltall.format(res.mangler)}, eller legg til en pulje.</p>`
      : `<p class="seed-varsel"><b>${heltall.format(res.utenPlass.length)} får ikke plass</b> med ${res.puljer.length} puljer à maks ${heltall.format(maks)}. Det trengs ${res.trengerPuljer} puljer, eller maks ${heltall.format(Math.ceil(res.totalt / res.puljer.length))} per pulje.</p>`;
  const storrelser = res.puljer.map((p) => p.lopere.length);
  $("#seed-resultat").innerHTML = `
    <p class="hint">${heltall.format(res.totalt)} løpere fordelt i ${res.puljer.length} puljer${res.utenPlass.length ? "" : ` på ${heltall.format(Math.min(...storrelser))}–${heltall.format(Math.max(...storrelser))} løpere`}. <button type="button" class="lenkeknapp" id="seed-csv">Last ned som CSV (Excel)</button></p>
    ${ikkePlass}
    ${res.puljer
      .map(
        (pl) => `<details class="pulje">
          <summary><b>${esc(pl.navn)}</b> · ${heltall.format(pl.lopere.length)}${tilpass ? ` av ${heltall.format(pl.kapasitet)}` : ""} løpere${fordeling(pl)} · formpoeng ${spenn(pl)}</summary>
          ${pl.lopere.length ? `<div class="tabellramme"><table class="tabell"><thead><tr><th class="tall">Nr</th><th>Løper</th><th class="tall">Formpoeng</th></tr></thead><tbody>${rader(pl)}</tbody></table></div>` : `<p class="hint">Tom pulje.</p>`}
        </details>`,
      )
      .join("")}
    ${res.utenPlass.length ? `<details class="pulje"><summary><b>Uten plass</b> · ${heltall.format(res.utenPlass.length)} løpere</summary><div class="tabellramme"><table class="tabell"><tbody>${rader({ lopere: res.utenPlass })}</tbody></table></div></details>` : ""}`;
}

function lastNedSeeding() {
  const s = seedOppsett.siste;
  if (!s) return;
  const csv = puljerTilCsv(s.res, [
    { navn: "Navn", verdi: (x) => x.navn },
    { navn: "Kjønn", verdi: (x) => (x.kj === "M" ? "M" : "K") },
    { navn: "Klubb/lag", verdi: (x) => x.klubb },
    { navn: "Nasjon", verdi: (x) => x.nasjon ?? "" },
    { navn: "Født", verdi: (x) => x.fodt ?? "" },
    { navn: "Formpoeng", verdi: (x) => (x.form ? String(x.form).replace(".", ",") : "") },
  ]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `puljer-${s.renn.toLowerCase().replace(/[^a-z0-9æøå]+/gi, "-")}.csv`;
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}

// Filtrerer påmeldingslisten i dialogen, men beholder forventet plassering
function filtrerDetalj() {
  const sok = ($("#kdsok")?.value ?? "").trim().toLowerCase();
  const klasse = $("#kdklasse")?.value ?? "";
  let synlige = 0;
  let iKlasse = 0;
  document.querySelectorAll("#detalj-innhold [data-s]").forEach((el) => {
    const iRiktigKlasse = !klasse || el.dataset.k === klasse;
    if (iRiktigKlasse && el.tagName === "TR") iKlasse++;
    const vis = iRiktigKlasse && (!sok || el.dataset.s.includes(sok));
    el.hidden = !vis;
    if (vis && el.tagName === "TR") synlige++;
    // Forventet plassering, og i klassen når en klasse er valgt
    const celle = el.tagName === "TR" ? el.querySelector("td") : null;
    if (celle) celle.textContent = klasse ? `${el.dataset.forv}. (${iKlasse}.)` : `${el.dataset.forv}.`;
  });
  const info = $("#kdinfo");
  if (info)
    info.textContent = [
      klasse ? `${klasse}: ${heltall.format(iKlasse)} med resultater. Tallet i parentes er forventet plassering i klassen.` : "",
      sok ? `${heltall.format(synlige)} med resultater passer søket.` : "",
    ]
      .filter(Boolean)
      .join(" ");
}

function visKommendeDetalj(i, kj = kommende.kjonn, forhandsSok = "") {
  const d = kommende.data;
  const l = d.lop[i];
  const pameldte = l.pameldte[kj] ?? [];
  const kjenteIdx = pameldte.filter((p) => typeof p === "number");
  const kjente = kjenteIdx.map((p) => d[kj][p]);
  const ukjente = pameldte.filter((p) => typeof p !== "number");
  // Klassen hos arrangøren, i samme rekkefølge som pameldte (kjente først, så ukjente)
  const klasser = l.klasser?.[kj] ?? [];
  const klasseTeller = new Map();
  for (const k of klasser) if (k) klasseTeller.set(k, (klasseTeller.get(k) ?? 0) + 1);
  const klasseValg = [...klasseTeller].sort((a, b) => a[0].localeCompare(b[0], "nb", { numeric: true }));
  $("#detalj-tittel").innerHTML = `<h2>${esc(l.navn)}</h2><div class="liten-tekst">${dato(l.dato)}${l.datoAnslatt ? " (anslått dato)" : ""} · ${esc([l.km ? `${l.km} km` : null, l.sted, l.land].filter(Boolean).join(" · "))}</div>`;
  const sesongKolonner = d.sesonger.map((s) => `<th class="tall skjul-smal">Ranking ${esc(s.navn)}</th>`).join("");
  const rader = kjente
    .map((p, n) => {
      const sesonger = d.sesonger.map((_, si) => `<td class="tall skjul-smal">${p[7 + si * 2] ? `${p[7 + si * 2]}.` : "–"}</td>`).join("");
      return `<tr class="klikk" data-kperson="${kjenteIdx[n]}" data-kkjonn="${kj}" data-renn="${i}" data-s="${esc(`${p[0]} ${p[1]}`.toLowerCase())}" data-k="${esc(klasser[n] ?? "")}" data-forv="${n + 1}">
        <td class="tall ${plassKlasse(n + 1)}">${n + 1}.</td>
        <td><div class="navn">${esc(p[0])}${laglogo(d.lag?.[kj]?.[kjenteIdx[n]])}</div><div class="liten-tekst">${esc([p[1], p[2], p[3] ? `f. ${p[3]}` : null, klasser[n]].filter(Boolean).join(" · "))}</div></td>
        <td class="tall poeng">${tallFormat.format(p[4])}</td>
        <td class="tall">${d.plass?.[kj]?.[kjenteIdx[n]] ? `${heltall.format(d.plass[kj][kjenteIdx[n]])}.` : "–"}</td>
        ${sesonger}
      </tr>`;
    })
    .join("");
  $("#detalj-innhold").innerHTML = `
    <div class="kontroller">
      <div class="kjonn" role="group" aria-label="Kjønn">
        <button data-kdetalj="${i}" data-kkj="M" class="${kj === "M" ? "aktiv" : ""}">Menn (${heltall.format(l.antall.M ?? 0)})</button>
        <button data-kdetalj="${i}" data-kkj="K" class="${kj === "K" ? "aktiv" : ""}">Kvinner (${heltall.format(l.antall.K ?? 0)})</button>
      </div>
      ${merke(l.niva)}
    </div>
    <div class="nokkeltall">
      ${(l.rangerte?.[kj] ?? 0) >= NIVA_MIN_RANGERTE ? `<div><b>${tallFormat.format(l.styrke[kj] ?? 0)}</b><span>nivå på feltet (100 = hele toppen)</span></div>` : ""}
      <div><b>${heltall.format(l.antall[kj] ?? 0)}</b><span>${l.antattListe ? (l.antattFra ? "fullførte i fjor" : "Pro Team-løpere") : "påmeldt"}</span></div>
      <div><b>${heltall.format(l.rangerte[kj] ?? 0)}</b><span>med resultater</span></div>
    </div>
    ${l.antattListe && l.antattFra ? `<p class="hint"><b>Antatt startliste.</b> Det finnes ingen offentlig påmeldingsliste for dette rennet. Listen viser løperne som fullførte forrige utgave (${esc(dato(l.antattFra))}), og favorittene er de av dem som har best formpoeng nå.</p>` : ""}
    ${l.antattListe && !l.antattFra ? `<p class="hint"><b>Antatt startliste.</b> Ski Classics publiserer ikke startlister før rennet. Listen viser alle løpere registrert på et Pro Team denne sesongen, som normalt stiller i Pro Tour-rennene. Åpne klasser (amatører) er ikke med.</p>` : ""}
    <p class="hint">${l.antattFra ? "Løperne" : "Påmeldte"} sortert etter formpoeng (snittet av de ${d.regler.beste} beste rennene ${d.regler.aldring ? "de siste tre årene, eldre enn 12 måneder teller mindre" : `i fjor og i år, fjorårets teller ${Math.round(d.regler.fjorVekt * 100)} %`}${d.regler.fisVekt ? ", og FIS-poeng i distanse teller med når de løfter snittet" : ""}). Det gir en forventet resultatliste. Trykk på en løper for grunnlaget.</p>
    <div class="lenker">${l.side ? `<a href="renn/${encodeURIComponent(l.side)}/" target="_blank" rel="noopener"><b>Del rennet</b></a>` : ""}${l.antattFra ? "" : ekstern(l.url, "Deltakerliste hos arrangøren")}${ekstern(l.pamelding, "Påmelding")}${ekstern(l.nettside, l.arrangor ? `Nettside (${l.arrangor})` : "Arrangørens nettside")}</div>
    <details class="seeding" id="seeding" data-renn="${i}"${seedOppsett.apen ? " open" : ""}>
      <summary>Seed i puljer</summary>
      <div class="seed-skjema">
        <label>Antall puljer <input id="seed-puljer" type="number" min="1" max="200" inputmode="numeric" value="${seedOppsett.puljer}"></label>
        <label>Maks per pulje <input id="seed-maks" type="number" min="1" max="20000" inputmode="numeric" value="${seedOppsett.maks ?? Math.ceil(((l.antall.M ?? 0) + (l.antall.K ?? 0)) / seedOppsett.puljer)}"></label>
        <label>Kjønn <select id="seed-kjonn">
          <option value="MK"${seedOppsett.kjonn === "MK" ? " selected" : ""}>Menn og kvinner sammen</option>
          <option value="M"${seedOppsett.kjonn === "M" ? " selected" : ""}>Bare menn</option>
          <option value="K"${seedOppsett.kjonn === "K" ? " selected" : ""}>Bare kvinner</option>
        </select></label>
        <button type="button" class="knapp" id="seed-kjor">Seed puljer</button>
      </div>
      <label class="seed-valg"><input type="checkbox" id="seed-tilpass"${seedOppsett.tilpass ? " checked" : ""}> Eget navn og antall per pulje</label>
      <div id="seed-oppsett"></div>
      <p class="hint">Løperne sorteres etter formpoeng og fordeles i puljene med de sterkeste i pulje 1. Puljene blir like store, med mindre du setter eget navn og antall per pulje. Påmeldte uten resultater i fjor og i år kan ikke seedes og kommer i de siste puljene. Formpoengene er regnet mot vinneren av eget kjønn, så menn og kvinner kan seedes sammen.</p>
      <div id="seed-resultat"></div>
    </details>
    ${typeof merOmRennetHtml === "function" ? merOmRennetHtml(l, esc, { fakta: faktaHtml(l.fakta), dato: l.dato }) : faktaHtml(l.fakta)}
    <div class="kontroller"><input id="kdsok" type="search" placeholder="Finn påmeldt løper eller klubb" aria-label="Finn påmeldt løper eller klubb" value="${esc(forhandsSok)}">${klasseValg.length ? `<select id="kdklasse" aria-label="Klasse"><option value="">Alle klasser</option>${klasseValg.map(([k, n]) => `<option value="${esc(k)}">${esc(k)} (${heltall.format(n)})</option>`).join("")}</select>` : ""}</div>
    <p class="hint" id="kdinfo"></p>
    ${kjente.length ? `<div class="tabellramme"><table class="tabell">
      <thead><tr><th class="tall"><span class="skjul-smal">Forventet</span><span class="kun-smal">Forv.</span></th><th>Løper</th><th class="tall">Formpoeng</th><th class="tall" title="Plass i rankingen">Ranking</th>${sesongKolonner}</tr></thead>
      <tbody>${rader}</tbody>
    </table></div>` : `<div class="tom">Ingen av de påmeldte har resultater fra i fjor eller i år.</div>`}
    ${ukjente.length ? `<p class="ukjente"><b>Uten resultater i fjor og i år (${heltall.format(ukjente.length)}):</b> ${ukjente.map((p, j) => `<span class="uk" data-s="${esc(`${p[0]} ${p[1]}`.toLowerCase())}" data-k="${esc(klasser[kjente.length + j] ?? "")}">${esc(p[0])}</span>`).join("")}</p>` : ""}`;
  apneDetalj();
  if (forhandsSok) filtrerDetalj();
  tegnPuljeOppsett();
  if (seedOppsett.apen && seedOppsett.renn === i) kjorSeeding();
}

function settKommendeKjonn(kj) {
  kommende.kjonn = kj;
  document.querySelectorAll("#fane-kommende [data-kkjonn]").forEach((b) => {
    b.classList.toggle("aktiv", b.dataset.kkjonn === kj);
    b.setAttribute("aria-pressed", String(b.dataset.kkjonn === kj));
  });
  visKommende();
}

document.querySelectorAll("#fane-kommende [data-kkjonn]").forEach((b) => b.addEventListener("click", () => settKommendeKjonn(b.dataset.kkjonn)));
$("#ksortering").addEventListener("change", () => visKommende());
let kSokTimer;
$("#ksok").addEventListener("input", () => {
  clearTimeout(kSokTimer);
  kSokTimer = setTimeout(visKommende, 150);
});
$("#kommendeliste").addEventListener("click", (e) => {
  const treffRad = e.target.closest("tr[data-ktreff]");
  if (treffRad) return visKommendeDetalj(Number(treffRad.dataset.ktreff), treffRad.dataset.kkj, treffRad.dataset.navn);
  const kort = e.target.closest("[data-kommende]");
  if (kort) visKommendeDetalj(Number(kort.dataset.kommende));
});

// ---------- Lagranking (Ski Classics Pro Teams) ----------

const lagdata = { data: null, laster: null };

function lastLag() {
  if (lagdata.data || lagdata.laster) return lagdata.laster;
  lagdata.laster = hentJson("data/lag-ranking.json")
    .then((d) => {
      lagdata.data = d;
      visLag();
    })
    .catch(() => {
      lagdata.laster = null;
      $("#laghint").textContent = "Fant ingen lagranking ennå.";
    });
  return lagdata.laster;
}

function visLag() {
  const d = lagdata.data;
  $("#laghint").textContent = `${d.lag.length} Pro Teams før sesongstarten ${dato(d.sesongstart)}. Formpoeng fra ${d.grunnlag.join(" og ")}. «I fjor» er den offisielle Pro Team-stillingen ${d.fjorNavn}. Trykk på et lag for løperne.`;
  $("#lagtabell tbody").innerHTML = d.lag
    .map(
      (l, i) => `<tr class="klikk" data-lag="${i}">
        <td class="tall ${plassKlasse(l.plass)}">${l.plass}</td>
        <td><div class="navn lagnavn">${laglogo(l.kode, "laglogo foran")}${esc(l.navn)}</div><div class="liten-tekst">${esc(l.lopere.filter((p) => p.roller.length).slice(0, 4).map((p) => p.navn).join(", "))}</div></td>
        <td class="tall poeng">${tallFormat.format(l.lagsum)}</td>
        <td class="tall skjul-smal">${l.proTeamPoeng}</td>
        <td class="tall">${l.fjor ? `${l.fjor.plass}.` : "ny"}</td>
        <td class="tall skjul-smal">${l.antall.M} + ${l.antall.K}</td>
      </tr>`,
    )
    .join("");
}

function visLagDetalj(i) {
  const d = lagdata.data;
  const l = d.lag[i];
  $("#detalj-tittel").innerHTML = `<h2>${laglogo(l.kode, "laglogo stor foran")}${l.plass}. ${esc(l.navn)}</h2><div class="liten-tekst">Lagsum ${tallFormat.format(l.lagsum)} · ${l.proTeamPoeng} Pro Team-poeng per renn${l.fjor ? ` · i fjor ${l.fjor.plass}. med ${heltall.format(l.fjor.poeng)} poeng` : " · nytt lag"}</div>`;
  const rader = l.lopere
    .map(
      (p) => `<tr>
        <td><div class="navn">${esc(p.navn)}</div><div class="liten-tekst">${esc([p.kj === "M" ? "Mann" : "Kvinne", p.nasjon, p.fodt ? `f. ${p.fodt}` : null].filter(Boolean).join(" · "))}</div>${p.roller.map((r) => `<span class="merke ${r === "ungdom" ? "fis" : r === "emerging land" ? "challengers" : "pro"}">${esc(r)}</span>`).join(" ")}</td>
        <td class="tall">${p.plass}.</td>
        <td class="tall skjul-smal">${p.form ? tallFormat.format(p.form) : "–"}</td>
        <td class="tall poeng">${p.champion}</td>
      </tr>`,
    )
    .join("");
  $("#detalj-innhold").innerHTML = `
    <p class="hint">Forventet plassering blant alle Pro Team-løpere av samme kjønn i et vanlig Pro Tour-renn, og Champion-poengene det gir. Merkede løpere teller i lagsummen: topp 2 menn og topp 2 kvinner fullt, ungdom og emerging land med 50 %.${l.url ? ` <a href="${esc(l.url)}" target="_blank" rel="noopener">Laget hos Ski Classics</a>` : ""}</p>
    <div class="tabellramme"><table class="tabell">
      <thead><tr><th>Løper</th><th class="tall">Forv.</th><th class="tall skjul-smal">Formpoeng</th><th class="tall">Champion</th></tr></thead>
      <tbody>${rader}</tbody>
    </table></div>`;
  apneDetalj();
}

$("#lagtabell tbody").addEventListener("click", (e) => {
  const rad = e.target.closest("tr[data-lag]");
  if (rad) visLagDetalj(Number(rad.dataset.lag));
});

// ---------- Nasjonsranking ----------

let nasjonKjonn = "alle";

function nasjonsdata() {
  tilstand.nasjoner ??= lagNasjonsranking(tilstand.data);
  return tilstand.nasjoner;
}

function nasjonCelle(kode) {
  const f = flagg(kode);
  return `${f ? `<span aria-hidden="true">${f}</span> ` : ""}<b>${esc(kode)}</b>`;
}

function visNasjonsranking() {
  if (!tilstand.data) return;
  const n = nasjonsdata();
  const liste = n[nasjonKjonn];
  const kjonnTekst = { alle: "menn og kvinner", M: "menn", K: "kvinner" }[nasjonKjonn];
  $("#nasjonhint").textContent = `${liste.length} nasjoner, ${kjonnTekst}, ${periodeTekst()}. Poeng = ${tilstand.data.periode?.aldring ? "rankingpoengene" : "sesongpoengene"} til nasjonens ${NASJON_TOPP} beste løpere${nasjonKjonn === "alle" ? " av hvert kjønn" : ""}. Trykk på en nasjon for løperne.`;
  $("#nasjontabell").classList.toggle("kun-kjonn", nasjonKjonn !== "alle");
  $("#nasjontabell tbody").innerHTML = liste
    .map((x, i) => {
      const m = nasjonKjonn === "alle" ? x.M : nasjonKjonn === "M" ? x : null;
      const k = nasjonKjonn === "alle" ? x.K : nasjonKjonn === "K" ? x : null;
      return `<tr class="klikk" data-nasjon="${esc(x.nasjon)}">
        <td class="tall ${plassKlasse(i + 1)}">${i + 1}</td>
        <td>${nasjonCelle(x.nasjon)}</td>
        <td class="tall poeng">${tallFormat.format(x.poeng)}</td>
        <td class="tall skjul-smal kjonnskolonne">${m ? tallFormat.format(m.poeng) : "–"}</td>
        <td class="tall skjul-smal kjonnskolonne">${k ? tallFormat.format(k.poeng) : "–"}</td>
        <td class="tall">${heltall.format(x.antall)}</td>
        <td class="tall skjul-smal">${heltall.format(x.seire)}</td>
        <td class="tall skjul-smal">${heltall.format(x.pall)}</td>
      </tr>`;
    })
    .join("");
}

function visNasjonDetalj(kode) {
  const n = nasjonsdata();
  const plass = n[nasjonKjonn].findIndex((x) => x.nasjon === kode) + 1;
  const x = n.alle.find((a) => a.nasjon === kode);
  const vis = nasjonKjonn === "alle" ? ["M", "K"] : [nasjonKjonn];
  $("#detalj-tittel").innerHTML = `<h2>${plass}. ${nasjonCelle(kode)}</h2><div class="liten-tekst">${tallFormat.format(nasjonKjonn === "alle" ? x.poeng : x[nasjonKjonn].poeng)} nasjonspoeng · ${esc(periodeTekst())}</div>`;
  const tabell = (kj) => {
    const d = x[kj];
    if (!d) return `<h3>${kj === "M" ? "Menn" : "Kvinner"}</h3><p class="hint">Ingen rangerte ${kj === "M" ? "menn" : "kvinner"}.</p>`;
    const rader = d.lopere
      .slice(0, 25)
      .map(
        (l, j) => `<tr class="klikk${j < NASJON_TOPP ? "" : " ikke-tellende-rad"}" data-nr="${l.rank}" data-kjonn="${kj}">
          <td class="tall">${l.rank}.</td>
          <td><div class="navn">${esc(l.navn)}${laglogo(rankingLag(kj, l.rank))}</div><div class="liten-tekst">${esc(l.klubb)}</div></td>
          <td class="tall poeng ${j < NASJON_TOPP ? "" : "ikke-tellende"}">${tallFormat.format(l.poeng)}</td>
        </tr>`,
      )
      .join("");
    return `<h3>${kj === "M" ? "Menn" : "Kvinner"}: ${tallFormat.format(d.poeng)} poeng · ${heltall.format(d.antall)} løpere · ${d.seire} seire · ${d.pall} pallplasser</h3>
      <div class="tabellramme"><table class="tabell">
        <thead><tr><th class="tall">Ranking</th><th>Løper</th><th class="tall">${tilstand.data?.periode?.aldring ? "Rankingpoeng" : "Sesongpoeng"}</th></tr></thead>
        <tbody>${rader}</tbody>
      </table></div>${d.antall > 25 ? `<p class="hint">Viser de 25 beste av ${heltall.format(d.antall)}.</p>` : ""}`;
  };
  $("#detalj-innhold").innerHTML = `<p class="hint">De ${NASJON_TOPP} beste av hvert kjønn teller. Overstrøkne poeng teller ikke. Trykk på en løper for alle resultatene.</p>${vis.map(tabell).join("")}`;
  apneDetalj();
}

document.querySelectorAll("#fane-nasjoner [data-nkjonn]").forEach((b) =>
  b.addEventListener("click", () => {
    nasjonKjonn = b.dataset.nkjonn;
    document.querySelectorAll("#fane-nasjoner [data-nkjonn]").forEach((x) => {
      x.classList.toggle("aktiv", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    visNasjonsranking();
  }),
);
$("#nasjontabell tbody").addEventListener("click", (e) => {
  const rad = e.target.closest("tr[data-nasjon]");
  if (rad) visNasjonDetalj(rad.dataset.nasjon);
});

// ---------- Dialog og hendelser ----------

// Navigering i detaljvinduet: «Tilbake» går til forrige visning (løp -> løper -> løp …), også med
// telefonens tilbake-knapp eller sveip. Hver visning legges i nettleserhistorikken mens vinduet er åpent.
const detaljStabel = [];
let detaljHistorikk = 0; // oppføringer lagt i historikken mens vinduet er åpent
let lukkerViaHistorikk = false;

function visTilbakeKnapp() {
  $("#detalj-tilbake").hidden = detaljStabel.length === 0;
}

// Kalles før en ny visning tegnes over den gamle i det åpne vinduet
function lagreDetaljVisning() {
  const d = $("#detalj");
  if (!d.open) return;
  detaljStabel.push({ tittel: $("#detalj-tittel").innerHTML, innhold: $("#detalj-innhold").innerHTML, scroll: d.scrollTop });
  history.pushState({ detalj: detaljStabel.length }, "");
  detaljHistorikk++;
}

function apneDetalj() {
  const d = $("#detalj");
  if (!d.open) {
    detaljStabel.length = 0;
    d.showModal();
    document.documentElement.classList.add("dialog-apen");
    history.pushState({ detalj: 0 }, "");
    detaljHistorikk = 1;
  }
  d.scrollTop = 0;
  visTilbakeKnapp();
}

addEventListener("popstate", () => {
  const d = $("#detalj");
  if (!d.open) return;
  detaljHistorikk = Math.max(0, detaljHistorikk - 1);
  const v = detaljStabel.pop();
  if (v) {
    $("#detalj-tittel").innerHTML = v.tittel;
    $("#detalj-innhold").innerHTML = v.innhold;
    d.scrollTop = v.scroll;
    visTilbakeKnapp();
  } else {
    lukkerViaHistorikk = true;
    d.close();
  }
});

$("#detalj").addEventListener("close", () => {
  document.documentElement.classList.remove("dialog-apen");
  detaljStabel.length = 0;
  // Lukket med krysset eller Esc: fjern vinduets oppføringer fra historikken
  if (!lukkerViaHistorikk && detaljHistorikk > 0) history.go(-detaljHistorikk);
  detaljHistorikk = 0;
  lukkerViaHistorikk = false;
});

$("#detalj-tilbake").addEventListener("click", () => history.back());
$("#lukk").addEventListener("click", () => $("#detalj").close());
$("#detalj").addEventListener("input", (e) => {
  if (e.target.id === "kdsok") filtrerDetalj();
  const t = e.target;
  if (t.dataset.pnavn !== undefined) seedOppsett.rader[Number(t.dataset.pnavn)].navn = t.value;
  if (t.dataset.pantall !== undefined) {
    const r = seedOppsett.rader[Number(t.dataset.pantall)];
    r.antall = Math.max(0, Math.floor(Number(t.value) || 0));
    r.endret = true;
    // Oppdater de andre (ikke endrede) puljene uten å tegne om feltet brukeren skriver i
    oppdaterPuljeRader();
    document.querySelectorAll("[data-pantall]").forEach((el) => {
      if (el !== t) el.value = seedOppsett.rader[Number(el.dataset.pantall)].antall;
    });
    visKapasitet();
  }
  if (["seed-puljer", "seed-maks"].includes(t.id) && seedOppsett.tilpass) tegnPuljeOppsett();
});
$("#detalj").addEventListener("change", (e) => {
  if (e.target.id === "kdklasse") filtrerDetalj();
  if (e.target.id === "seed-tilpass" || (e.target.id === "seed-kjonn" && seedOppsett.tilpass)) tegnPuljeOppsett();
});
$("#detalj").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (["seed-puljer", "seed-maks"].includes(e.target.id) || e.target.dataset.pnavn !== undefined || e.target.dataset.pantall !== undefined)) {
    e.preventDefault();
    kjorSeeding();
  }
});
$("#detalj").addEventListener(
  "toggle",
  (e) => {
    if (e.target.id === "seeding") seedOppsett.apen = e.target.open;
  },
  true,
);
$("#detalj").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close();
  // Ny visning i samme vindu: husk den gamle, så «Tilbake» kan vise den igjen
  if (e.target.closest("tr[data-lop], tr[data-nr], li[data-nr], .pall-kort[data-nr], [data-kdetalj], tr[data-kperson]") && !e.target.closest("[data-lopkjonn], .kjonn, a")) lagreDetaljVisning();
  if (e.target.id === "seed-kjor") return kjorSeeding();
  if (e.target.id === "seed-csv") return lastNedSeeding();
  const tilbakeKnapp = e.target.closest("[data-tilbake]");
  if (tilbakeKnapp) return visKommendeDetalj(Number(tilbakeKnapp.dataset.tilbake), tilbakeKnapp.dataset.tkj);
  const personRad = e.target.closest("tr[data-kperson]");
  if (personRad) return visGrunnlag(personRad.dataset.kkjonn, Number(personRad.dataset.kperson), { i: Number(personRad.dataset.renn), kj: personRad.dataset.kkjonn });
  const kKnapp = e.target.closest("[data-kdetalj]");
  if (kKnapp) return visKommendeDetalj(Number(kKnapp.dataset.kdetalj), kKnapp.dataset.kkj, $("#kdsok")?.value ?? "");
  const kjonnKnapp = e.target.closest("[data-lopkjonn]");
  if (kjonnKnapp) return visLopDetalj(Number(kjonnKnapp.dataset.lop), kjonnKnapp.dataset.lopkjonn);
  const lopRad = e.target.closest("tr[data-lop]");
  if (lopRad) return visLopDetalj(Number(lopRad.dataset.lop));
  const loperRad = e.target.closest("tr[data-nr], li[data-nr], .pall-kort[data-nr]");
  if (loperRad) {
    if (loperRad.dataset.kjonn && loperRad.dataset.kjonn !== tilstand.kjonn) settKjonn(loperRad.dataset.kjonn);
    // Fra en rennside: løperkortet viser rennet øverst
    const fraLop = tilstand.aktivtLop != null && loperRad.closest("#detalj-innhold") ? tilstand.aktivtLop : null;
    visLoper(Number(loperRad.dataset.nr), fraLop != null ? { lop: fraLop } : null);
  }
});

document.querySelectorAll(".faner button").forEach((knapp) =>
  knapp.addEventListener("click", () => {
    document.querySelectorAll(".faner button").forEach((b) => {
      b.classList.toggle("aktiv", b === knapp);
      b.setAttribute("aria-selected", String(b === knapp));
    });
    document.querySelectorAll(".fane").forEach((f) => f.classList.toggle("aktiv", f.id === `fane-${knapp.dataset.fane}`));
    // Bytter man fane langt nede i en liste, starter den nye fanen øverst
    const topp = document.querySelector("main").getBoundingClientRect().top + scrollY - 70;
    if (scrollY > topp) scrollTo({ top: Math.max(0, topp), behavior: "instant" });
    if (knapp.dataset.fane === "kommende" || knapp.dataset.fane === "poeng") lastKommende();
    if (knapp.dataset.fane === "lag") lastLag();
    if (knapp.dataset.fane === "statistikk") lastStatistikk();
  }),
);

function settKjonn(kj) {
  tilstand.kjonn = kj;
  tilstand.vist = SIDE;
  document.querySelectorAll("#fane-ranking [data-kjonn]").forEach((b) => {
    b.classList.toggle("aktiv", b.dataset.kjonn === kj);
    b.setAttribute("aria-pressed", String(b.dataset.kjonn === kj));
  });
  visRanking();
}

document.querySelectorAll("#fane-ranking [data-kjonn]").forEach((b) => b.addEventListener("click", () => settKjonn(b.dataset.kjonn)));

let sokTimer;
for (const id of ["#sok", "#nasjon", "#alder"]) {
  $(id).addEventListener(id === "#sok" ? "input" : "change", () => {
    clearTimeout(sokTimer);
    sokTimer = setTimeout(() => {
      tilstand.vist = SIDE;
      visRanking();
    }, 150);
  });
}
$("#lopsok").addEventListener("input", () => visLop());
$("#niva").addEventListener("change", () => visLop());
$("#flere").addEventListener("click", () => {
  tilstand.vist += SIDE * 2;
  visRanking();
});
$("#rankingtabell tbody").addEventListener("click", (e) => {
  const rad = e.target.closest("tr[data-nr]");
  if (rad) visLoper(Number(rad.dataset.nr));
});
$("#lopliste").addEventListener("click", (e) => {
  const kort = e.target.closest("[data-lop]");
  if (kort) visLopDetalj(Number(kort.dataset.lop));
});

// ---------- Unike besøk ----------
// Telles hos abacus.jasoncameron.dev (gratis teller uten innlogging). Hver nettleser telles bare
// første gang den besøker siden; senere besøk leser bare tallet. Sidevisninger telles ved hver lasting
// (også delingssidene). Bare de publiserte sidene telles (GitHub Pages og Railway).
const TELLER = "https://abacus.jasoncameron.dev";
const TELLER_NOKKEL = "trond-web-snovill-ranking/unike-besok";
const VISNING_NOKKEL = "trond-web-snovill-ranking/sidevisninger";
const erPublisert = () => /(\.github\.io|\.up\.railway\.app)$/.test(location.hostname);

async function visBesok() {
  if (!erPublisert()) return;
  let besoktFor = false;
  let lagring = true;
  try {
    besoktFor = localStorage.getItem("snovill-ranking-besokt") === "1";
  } catch {
    lagring = false; // privat modus o.l.: les tallet, men ikke tell (ellers telles hvert besøk)
  }
  try {
    const tell = lagring && !besoktFor;
    const [svar, visninger] = await Promise.all([
      fetch(`${TELLER}/${tell ? "hit" : "get"}/${TELLER_NOKKEL}`),
      fetch(`${TELLER}/hit/${VISNING_NOKKEL}`)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]);
    if (!svar.ok) return;
    const { value } = await svar.json();
    if (!Number.isFinite(value)) return;
    if (tell) {
      try {
        localStorage.setItem("snovill-ranking-besokt", "1");
      } catch {}
    }
    const v = visninger?.value;
    $("#besok").textContent = `${heltall.format(value)} unike besøk${Number.isFinite(v) ? ` · ${heltall.format(v)} sidevisninger` : ""}`;
    $("#besok").hidden = false;
  } catch {
    // Telleren er ikke viktig nok til å vise feil
  }
}

// ---------- Visste du at ... ----------
// ---------- Forsiden: neste uke og siste resultater (data/aktuelt.json) ----------

async function visAktuelt() {
  let d;
  try {
    d = await hentJson("data/aktuelt.json");
  } catch {
    return;
  }
  const iDag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
  const dagTekst = (iso) => {
    const dager = Math.round((Date.parse(iso) - Date.parse(iDag)) / 86_400_000);
    if (dager === 0) return "I dag";
    if (dager === 1) return "I morgen";
    if (dager === -1) return "I går";
    const t = new Date(`${iso}T12:00:00`).toLocaleDateString("nb-NO", { weekday: "short", day: "numeric", month: "short" });
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const grad = (t) => `${Math.round(t) === 0 ? 0 : Math.round(t)}°`.replace("-", "−");
  const neste = d.neste.filter((l) => l.dato >= iDag).sort((a, b) => a.dato.localeCompare(b.dato) || b.pameldte - a.pameldte).slice(0, 12);
  const siste = d.siste.filter((l) => l.dato <= iDag).slice(0, 12);
  $("#akt-neste").innerHTML = neste
    .map(
      (l) => `<button class="akt-kort" data-akt-renn="${esc(l.id)}">
        <span class="akt-dato">${esc(dagTekst(l.dato))}${l.start ? ` · kl. ${esc(l.start)}` : ""}${l.vaer ? `<span class="akt-vaer">${esc(l.vaer.ikon)} ${grad(l.vaer.temp)}</span>` : ""}</span>
        <b class="akt-navn">${esc(l.navn)}</b>
        <span class="akt-info">${esc([l.km ? `${l.km} km` : null, l.sted].filter(Boolean).join(" · "))}</span>
        <span class="akt-bunn">${merke(l.niva)}${l.pameldte && !l.antatt ? `<span class="liten-tekst">${heltall.format(l.pameldte)} påmeldte</span>` : ""}</span>
        ${l.start ? `<span class="akt-nedtelling nedtelling" data-start="${osloTilUtc(l.dato, l.start)}" data-km="${l.km ?? ""}" data-eq="${/^eq-/.test(l.id) ? 1 : 0}" hidden></span>` : ""}
      </button>`,
    )
    .join("");
  $("#akt-siste").innerHTML = siste
    .map(
      (l) => `<button class="akt-kort" data-akt-lop="${esc(l.id)}" data-akt-sesong="${esc(l.sesong)}">
        <span class="akt-dato">${esc(dagTekst(l.dato))}</span>
        <b class="akt-navn">${esc(l.navn)}</b>
        ${["M", "K"].filter((kj) => l.vinnere[kj]).map((kj) => `<span class="akt-vinner"><span aria-hidden="true">🥇</span> ${esc(l.vinnere[kj][0])} <span class="liten-tekst">${tid(l.vinnere[kj][1])}</span></span>`).join("")}
        <span class="akt-bunn">${merke(l.niva)}<span class="liten-tekst">${heltall.format(l.fullforte)} i mål</span></span>
      </button>`,
    )
    .join("");
  $("#akt-neste-blokk").hidden = !neste.length;
  $("#akt-siste-blokk").hidden = !siste.length;
  $("#aktuelt").hidden = !neste.length && !siste.length && $("#akt-framgang-blokk").hidden;
  oppdaterNedtellinger();
}

$("#aktuelt").addEventListener("click", async (e) => {
  // Et renn som pågår: gå til live-stillingen på forsiden
  const liveKort = e.target.closest("[data-akt-renn]");
  if (liveKort?.querySelector(".nedtelling.er-live") && !$("#live").hidden) {
    e.stopImmediatePropagation();
    return $("#live").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const fane = e.target.closest("[data-akt-fane]");
  if (fane) return document.querySelector(`.faner [data-fane="${fane.dataset.aktFane}"]`).click();
  const renn = e.target.closest("[data-akt-renn]");
  if (renn) {
    await lastKommende();
    const i = kommende.data?.lop.findIndex((l) => l.id === renn.dataset.aktRenn) ?? -1;
    if (i >= 0) visKommendeDetalj(i);
    return;
  }
  const lop = e.target.closest("[data-akt-lop]");
  if (lop) {
    if (lop.dataset.aktSesong !== tilstand.sesong) {
      $("#sesong").value = lop.dataset.aktSesong;
      await lastSesong(lop.dataset.aktSesong);
    }
    const i = tilstand.data?.lop.findIndex((l) => l.id === lop.dataset.aktLop) ?? -1;
    if (i >= 0) visLopDetalj(i);
  }
});

// «Stor framgang» på forsiden: løperne som har klatret mest i den løpende rankingen de siste 30 dagene
// (rankingen nå mot rankingen regnet med resultatene før perioden). Blant de 300 beste nå, og sortert etter
// hvor mange ganger bedre plassen er, så 20. → 5. teller mer enn 480. → 250.
const framgang = { data: null, sesong: null };
function finnFramgang(d, dager) {
  const iDag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
  const fra = new Date(Date.parse(iDag) - dager * 864e5).toISOString().slice(0, 10);
  const n = d.regler.besteAntall;
  const ut = {};
  for (const kj of ["M", "K"]) {
    const ref = Date.parse(fra);
    const foer = d[kj].map((p) => p[7].filter((r) => d.lop[r[0]].dato <= fra).map((r) => r[3] * rankingVekt(d, r[0], ref)).sort((a, b) => b - a).slice(0, n).reduce((s, x) => s + x, 0));
    const sortert = [...foer].sort((a, b) => b - a);
    const plassFoer = (v) => sortert.findIndex((x) => x <= v) + 1;
    const kandidater = [];
    d[kj].slice(0, 300).forEach((p, i) => {
      const nye = p[7].filter((r) => d.lop[r[0]].dato > fra && d.lop[r[0]].dato <= iDag);
      if (!nye.length || !(foer[i] > 0)) return;
      const f = plassFoer(foer[i]), naa = i + 1;
      if (f - naa < 5) return;
      const beste = nye.reduce((a, b) => (b[3] > a[3] ? b : a));
      kandidater.push({ kj, p, naa, foer: f, opp: f - naa, faktor: f / naa, beste });
    });
    ut[kj] = kandidater.sort((a, b) => b.faktor - a.faktor || b.opp - a.opp).slice(0, 6);
  }
  return ut;
}

function visFramgang() {
  const d = tilstand.data;
  if (!d?.lop?.length) return;
  let dager = 30, liste = finnFramgang(d, dager);
  for (const flere of [60, 90]) {
    if (liste.M.length + liste.K.length >= 4) break;
    dager = flere;
    liste = finnFramgang(d, dager);
  }
  framgang.data = d;
  framgang.sesong = tilstand.sesong;
  const kort = [];
  for (let k = 0; k < 6; k++) for (const kj of ["M", "K"]) if (liste[kj][k]) kort.push(liste[kj][k]);
  $("#akt-framgang").innerHTML = kort
    .map((x) => {
      const l = d.lop[x.beste[0]];
      return `<button class="akt-kort framgang-kort" data-framgang-kj="${x.kj}" data-framgang-navn="${esc(x.p[0])}" data-framgang-fodt="${esc(x.p[3] ?? "")}">
        <span class="akt-dato">${x.kj === "M" ? "Menn" : "Kvinner"}<span class="framgang-opp">▲ ${heltall.format(x.opp)}</span></span>
        <b class="akt-navn">${esc(x.p[0])}</b>
        <span class="akt-info"><span class="framgang-plass">${heltall.format(x.foer)}. → <b>${heltall.format(x.naa)}.</b></span> i rankingen</span>
        <span class="akt-bunn"><span class="liten-tekst">${x.beste[1]}. i ${esc(l.navn)}</span></span>
      </button>`;
    })
    .join("");
  $("#akt-framgang-periode").textContent = `siste ${dager} dager`;
  $("#akt-framgang-blokk").hidden = !kort.length;
  if (kort.length) $("#aktuelt").hidden = false;
}

$("#akt-framgang").addEventListener("click", async (e) => {
  const k = e.target.closest("[data-framgang-kj]");
  if (!k || !framgang.data) return;
  if (tilstand.sesong !== framgang.sesong) {
    $("#sesong").value = framgang.sesong;
    await lastSesong(framgang.sesong);
  }
  const kj = k.dataset.framgangKj;
  if (tilstand.kjonn !== kj) settKjonn(kj);
  const nr = tilstand.data[kj].findIndex((p) => p[0] === k.dataset.framgangNavn && String(p[3] ?? "") === k.dataset.framgangFodt) + 1;
  if (nr) visLoper(nr);
});

async function visFunFacts() {
  try {
    const { fakta } = await hentJson("data/fun-facts.json");
    if (!fakta?.length) return;
    $("#funfacts-rad").innerHTML = fakta
      .map((f) => {
        const tall = Number.isInteger(f.tall) ? heltall.format(f.tall) : tallFormat.format(f.tall);
        return `<div class="fakta">
          <span class="ff-tall"><span class="ff-ikon" aria-hidden="true">${esc(f.ikon)}</span>${tall}${f.enhet ? `<small>${esc(f.enhet)}</small>` : ""}</span>
          <span class="ff-tekst">${esc(f.tekst)}</span>
          <span class="ff-detalj">${esc(f.detalj)}</span>
        </div>`;
      })
      .join("");
    $("#funfacts").hidden = false;
    let nr = 0;
    const visKort = () => {
      const f = fakta[nr % fakta.length];
      const tall = Number.isInteger(f.tall) ? heltall.format(f.tall) : tallFormat.format(f.tall);
      $("#ff-kort").innerHTML = `<b>${esc(f.ikon)} ${tall}${f.enhet ? ` ${esc(f.enhet)}` : ""}</b> ${esc(f.tekst)}`;
    };
    visKort();
    $("#ff-neste").addEventListener("click", () => {
      nr++;
      visKort();
    });
    const veksle = () => {
      const apen = $("#funfacts").classList.toggle("apen");
      $("#ff-apne").setAttribute("aria-expanded", String(apen));
      $("#ff-alle").setAttribute("aria-expanded", String(apen));
      $("#ff-alle").textContent = apen ? "Vis færre" : `Vis alle (${fakta.length})`;
    };
    $("#ff-alle").textContent = `Vis alle (${fakta.length})`;
    $("#ff-alle").hidden = fakta.length <= 5;
    $("#ff-apne").addEventListener("click", veksle);
    $("#ff-alle").addEventListener("click", veksle);
  } catch {
    // Boksen er bare pynt; uten data vises den ikke
  }
}

// ---------- Mobil: filterknapp, faste kontroller og «til toppen» ----------
document.querySelectorAll(".filterknapp").forEach((k) =>
  k.addEventListener("click", () => {
    const apen = k.closest(".kontroller").classList.toggle("vis-filter");
    k.setAttribute("aria-expanded", String(apen));
  }),
);

function oppdaterFiltertall() {
  const tell = (seksjon, antall) => {
    const merke = document.querySelector(`${seksjon} .filtertall`);
    if (!merke) return;
    merke.hidden = antall === 0;
    merke.textContent = antall;
  };
  tell("#fane-ranking", [$("#nasjon").value, $("#alder").value].filter(Boolean).length);
  tell("#fane-kommende", $("#ksortering").value !== "dato" ? 1 : 0);
}

// Høyden på de faste kontrollene, så tabelloverskriften kan stå rett under dem
const kontrollMaler = new ResizeObserver((oppføringer) => {
  for (const o of oppføringer) o.target.closest(".fane")?.style.setProperty("--kontroll-h", `${Math.ceil(o.target.getBoundingClientRect().height)}px`);
});
document.querySelectorAll(".fane .kontroller").forEach((k) => kontrollMaler.observe(k));

let tilToppenVent = false;
addEventListener(
  "scroll",
  () => {
    if (tilToppenVent) return;
    tilToppenVent = true;
    requestAnimationFrame(() => {
      $("#til-toppen").hidden = scrollY < 1200;
      tilToppenVent = false;
    });
  },
  { passive: true },
);
$("#til-toppen").addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

// ---------- Følg løpere (lagres i nettleseren) ----------
const FOLG_NOKKEL = "snovill-ranking-folger";
const folgNokkel = (kj, l) => `${kj}|${l[0]}|${l[3] ?? ""}`;
function folgerListe() {
  try {
    const liste = JSON.parse(localStorage.getItem(FOLG_NOKKEL) ?? "[]");
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}
const folgerMerke = (kj, l) => (folgerListe().includes(folgNokkel(kj, l)) ? `<span class="folger-stjerne" title="Du følger denne løperen">★</span>` : "");
function folgKnapp(kj, l) {
  const folger = folgerListe().includes(folgNokkel(kj, l));
  return `<button class="folg${folger ? " aktiv" : ""}" data-folg="${esc(folgNokkel(kj, l))}" aria-pressed="${folger}">${folger ? "★ Følger" : "☆ Følg"}</button>`;
}
function visFolger() {
  const boks = $("#folger");
  const data = tilstand.data?.[tilstand.kjonn];
  const mine = folgerListe().filter((n) => n.startsWith(`${tilstand.kjonn}|`));
  if (!data || !mine.length) {
    boks.hidden = true;
    return;
  }
  const funnet = [];
  data.forEach((l, i) => {
    if (mine.includes(folgNokkel(tilstand.kjonn, l))) funnet.push([i + 1, l]);
  });
  boks.hidden = false;
  boks.innerHTML = `<span class="folger-tittel">Du følger</span>${
    funnet.length
      ? funnet.map(([nr, l]) => `<button class="folger-chip" data-folgnr="${nr}"><b>${nr}.</b> ${esc(l[0])} <span class="tall">${tallFormat.format(l[4])}</span></button>`).join("")
      : `<span class="liten-tekst">Ingen av dem du følger er med i rankingen.</span>`
  }`;
}
$("#folger").addEventListener("click", (e) => {
  const chip = e.target.closest("[data-folgnr]");
  if (chip) visLoper(Number(chip.dataset.folgnr));
});
$("#detalj").addEventListener("click", (e) => {
  const knapp = e.target.closest("[data-folg]");
  if (!knapp) return;
  const liste = folgerListe();
  const n = knapp.dataset.folg;
  const ny = liste.includes(n) ? liste.filter((x) => x !== n) : [...liste, n];
  try {
    localStorage.setItem(FOLG_NOKKEL, JSON.stringify(ny));
  } catch {}
  const folger = ny.includes(n);
  knapp.classList.toggle("aktiv", folger);
  knapp.setAttribute("aria-pressed", String(folger));
  knapp.textContent = folger ? "★ Følger" : "☆ Følg";
  visRanking();
});

// ---------- Versjon og endringslogg ----------
const VERSJON_NOKKEL = "snovill-ranking-versjon";
function visVersjon() {
  if (typeof ENDRINGSLOGG === "undefined" || !ENDRINGSLOGG.length) return;
  const naa = ENDRINGSLOGG[0].versjon;
  $("#versjon").textContent = naa;
  let sett = null;
  try {
    sett = localStorage.getItem(VERSJON_NOKKEL);
    if (sett === null) localStorage.setItem(VERSJON_NOKKEL, naa); // første besøk: alt er nytt, ingen prikk
  } catch {}
  $("#ny-prikk").hidden = sett === null || sett === naa;
}
function visEndringslogg() {
  const naa = ENDRINGSLOGG[0].versjon;
  try {
    localStorage.setItem(VERSJON_NOKKEL, naa);
  } catch {}
  $("#ny-prikk").hidden = true;
  $("#detalj-tittel").innerHTML = `<h2>Hva er nytt?</h2><div class="liten-tekst">Snøvill-ranking versjon ${esc(naa)}</div>`;
  $("#detalj-innhold").innerHTML = ENDRINGSLOGG.map(
    (v) => `<section class="endring">
      <h3><span class="endring-versjon">${esc(v.versjon)}</span> ${esc(v.tittel)} <span class="liten-tekst">${dato(v.dato)}</span></h3>
      <ul>${v.endringer.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>
    </section>`,
  ).join("");
  const d = $("#detalj");
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
$("#versjonknapp").addEventListener("click", visEndringslogg);

// ---------- App (PWA): installering, snarvei og bruk uten nett ----------
const somApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const erIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let installerHendelse = null;

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

function oppdaterInstaller() {
  // Knappen øverst vises når nettleseren kan installere direkte, eller på iPhone/iPad (der det gjøres fra Del-menyen)
  $("#installer").hidden = somApp || !(installerHendelse || erIos);
  $("#installer-lenke").hidden = somApp;
}
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installerHendelse = e;
  oppdaterInstaller();
});
addEventListener("appinstalled", () => {
  installerHendelse = null;
  $("#installer").hidden = true;
});

function visInstallerHjelp() {
  $("#detalj-tittel").innerHTML = `<h2>Installer som app</h2><div class="liten-tekst">Snøvill-ranking på hjemskjermen, uten adressefelt, og med siste data også uten nett</div>`;
  const steg = (tittel, liste, aktiv) => `<section class="installsteg${aktiv ? " aktiv" : ""}"><h3>${tittel}</h3><ol>${liste.map((s) => `<li>${s}</li>`).join("")}</ol></section>`;
  const android = /android/i.test(navigator.userAgent);
  $("#detalj-innhold").innerHTML = `
    ${installerHendelse ? `<p><button class="knapp" id="installer-na" type="button">Installer nå</button></p>` : ""}
    ${steg("iPhone og iPad (Safari)", ["Trykk på <b>Del</b>-knappen (firkanten med pil opp) nederst eller øverst i Safari.", "Bla ned og velg <b>Legg til på Hjem-skjerm</b>.", "Trykk <b>Legg til</b>. Snøvill-ikonet ligger nå på hjemskjermen."], erIos)}
    ${steg("Android (Chrome, Edge, Samsung Internett)", ["Trykk på menyen <b>⋮</b> øverst til høyre.", "Velg <b>Installer app</b> eller <b>Legg til på startsiden</b>.", "Bekreft. Appen ligger nå blant appene og på startskjermen."], android)}
    ${steg("PC og Mac (Chrome og Edge)", ["Klikk på installer-ikonet til høyre i adressefeltet, eller åpne menyen <b>⋮</b>.", "Velg <b>Installer Snøvill-ranking</b>.", "Appen åpnes i eget vindu og kan festes til oppgavelinjen eller Dock."], !erIos && !android)}
    <p class="hint">Holder du inne app-ikonet, får du snarveier rett til «Kommende renn» og «Nasjoner» (Android og PC).</p>`;
  const d = $("#detalj");
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

async function installer() {
  if (!installerHendelse) return visInstallerHjelp();
  installerHendelse.prompt();
  const { outcome } = await installerHendelse.userChoice.catch(() => ({}));
  if (outcome === "accepted") installerHendelse = null;
  oppdaterInstaller();
}
$("#installer").addEventListener("click", installer);
$("#installer-hjelp").addEventListener("click", visInstallerHjelp);
$("#detalj").addEventListener("click", (e) => {
  if (e.target.closest("#installer-na")) {
    $("#detalj").close();
    installer();
  }
});
oppdaterInstaller();

// Uten nett: vis det, siden dataene da er siste lagrede versjon
function visNettstatus() {
  document.body.classList.toggle("uten-nett", !navigator.onLine);
}
addEventListener("online", visNettstatus);
// Som app: hent kommende renn i bakgrunnen, så de også er lagret til man er uten nett
if (somApp && navigator.onLine) (window.requestIdleCallback ?? ((f) => setTimeout(f, 3000)))(() => lastKommende().catch(() => {}));
addEventListener("offline", visNettstatus);
visNettstatus();

start();
visFunFacts();
visAktuelt();
startLive();
visVersjon();
visBesok();

// ---------- Tilbakemelding ----------
// Sendes til serveren på Railway (også fra GitHub Pages). Navn og kommentar vises bare på adminsiden.
(() => {
  const dlg = document.getElementById("tilbakemelding");
  const knapp = document.getElementById("tilbakemelding-knapp");
  if (!dlg || !knapp) return;
  const skjema = document.getElementById("tb-skjema");
  const takk = document.getElementById("tb-takk");
  const feil = document.getElementById("tb-feil");
  const send = document.getElementById("tb-send");
  const tekst = document.getElementById("tb-stjernetekst");
  const ORD = ["", "Dårlig", "Ikke så bra", "Greit", "Bra", "Veldig bra!"];
  const visFeil = (t) => {
    feil.textContent = t;
    feil.hidden = !t;
  };
  const apne = () => {
    skjema.hidden = false;
    takk.hidden = true;
    visFeil("");
    try {
      const navn = localStorage.getItem("tb-navn");
      if (navn && !skjema.navn.value) skjema.navn.value = navn;
    } catch {}
    dlg.showModal();
  };
  knapp.addEventListener("click", apne);
  document.getElementById("tb-topp-knapp")?.addEventListener("click", apne);
  // Invitasjonskort fra andre besøk: borte når man har gitt tilbakemelding, og i 30 dager når det lukkes
  const inv = document.getElementById("tb-invitasjon");
  const les = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const skriv = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };
  try {
    if (!sessionStorage.getItem("tb-okt")) {
      sessionStorage.setItem("tb-okt", "1");
      skriv("tb-besok", String(Number(les("tb-besok") ?? 0) + 1));
    }
  } catch {}
  const avvist = Number(les("tb-avvist") ?? 0);
  if (inv && !les("tb-gitt") && Number(les("tb-besok") ?? 0) >= 2 && Date.now() - avvist > 30 * 86_400_000) inv.hidden = false;
  document.getElementById("tb-inv-knapp")?.addEventListener("click", apne);
  document.getElementById("tb-inv-lukk")?.addEventListener("click", () => {
    inv.hidden = true;
    skriv("tb-avvist", String(Date.now()));
  });
  const lukk = () => dlg.close();
  document.getElementById("tb-lukk").addEventListener("click", lukk);
  document.getElementById("tb-ferdig").addEventListener("click", lukk);
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) lukk();
  });
  skjema.addEventListener("input", (e) => {
    if (e.target.name === "navn" && e.target.value.trim()) visFeil("");
  });
  skjema.addEventListener("change", (e) => {
    if (e.target.name === "stjerner") {
      tekst.textContent = `${e.target.value} av 5 – ${ORD[e.target.value]}`;
      visFeil("");
    }
  });
  skjema.addEventListener("submit", async (e) => {
    e.preventDefault();
    const stjerner = Number(skjema.querySelector("input[name=stjerner]:checked")?.value ?? 0);
    const navn = skjema.navn.value.trim();
    if (!stjerner) return visFeil("Velg hvor mange stjerner du vil gi.");
    if (!navn) {
      skjema.navn.focus();
      return visFeil("Skriv inn navnet ditt.");
    }
    send.disabled = true;
    send.textContent = "Sender …";
    visFeil("");
    try {
      // På Railway (og lokalt med server.mjs) til samme server, ellers (GitHub Pages) til Railway
      const url = location.hostname.endsWith(".up.railway.app") || location.port === "8080" ? "/api/tilbakemelding" : `${RAILWAY}api/tilbakemelding`;
      const svar = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stjerner, navn, kommentar: skjema.kommentar.value, nettside: skjema.nettside.value, versjon: document.getElementById("versjon")?.textContent ?? "", visning: tilstandFane() }),
      });
      const data = await svar.json().catch(() => ({}));
      if (!svar.ok) throw new Error(data.feil || "Noe gikk galt. Prøv igjen.");
      skriv("tb-navn", navn);
      skriv("tb-gitt", new Date().toISOString());
      if (inv) inv.hidden = true;
      skjema.reset();
      tekst.textContent = "";
      skjema.hidden = true;
      takk.hidden = false;
    } catch (feilen) {
      visFeil(feilen.message === "Failed to fetch" ? "Fikk ikke kontakt med serveren. Prøv igjen." : feilen.message);
    } finally {
      send.disabled = false;
      send.textContent = "Send tilbakemelding";
    }
  });
  function tilstandFane() {
    return document.querySelector("[data-fane][aria-selected=true], [data-fane].aktiv")?.dataset.fane ?? "";
  }
})();

// ---------- Statistikk ----------
// data/statistikk.json (innsamling/statistikk.mjs): fullførte menn og kvinner per renn og sesong, påmeldte
// til kommende renn og totaler per sesong
let statistikk = null;
const statTilstand = { sok: "", niva: "", sorter: "storst", apne: new Set() };
async function lastStatistikk() {
  const boks = $("#statistikk");
  if (statistikk) return visStatistikk();
  try {
    statistikk = await hentJson("data/statistikk.json");
    visStatistikk();
  } catch {
    boks.innerHTML = `<div class="tom">Statistikken er ikke klar ennå. Prøv igjen senere.</div>`;
  }
}

const sesongVis = (s) => s.replace("-", "/");
const prosent = (del, av) => (av ? Math.round((del / av) * 100) : 0);
function endringTekst(naa, foer) {
  if (!foer) return "";
  const e = Math.round(((naa - foer) / foer) * 100);
  return `<span class="stat-endring ${e > 0 ? "opp" : e < 0 ? "ned" : ""}">${e > 0 ? "▲" : e < 0 ? "▼" : "="} ${Math.abs(e)} %</span>`;
}
// Stolpe med menn og kvinner, skalert mot maks
function kjonnStolpe(M, K, maks) {
  const b = (n) => (maks ? Math.max(n ? 0.6 : 0, (n / maks) * 100) : 0);
  return `<div class="stat-stolpe" aria-hidden="true"><span class="m" style="width:${b(M)}%"></span><span class="k" style="width:${b(K)}%"></span></div>`;
}
const MK = (M, K) => `<span class="stat-mk"><span class="m">${heltall.format(M)}</span> · <span class="k">${heltall.format(K)}</span></span>`;

function visStatistikk() {
  const d = statistikk;
  const boks = $("#statistikk");
  const iaar = d.saaLangt?.iaar;
  const fjor = d.saaLangt?.fjor;
  const dag = (x) => new Date(x).toLocaleDateString("nb-NO", { day: "numeric", month: "short", timeZone: "UTC" });
  const dagAar = (x) => new Date(x).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const forklaring = `<p class="stat-forklaring"><span class="m">■</span> menn <span class="k">■</span> kvinner</p>`;

  // 1. Nøkkeltall for sesongen så langt
  let tall = "";
  if (iaar && fjor) {
    const fI = iaar.M + iaar.K;
    const fF = fjor.M + fjor.K;
    const lI = iaar.loperM + iaar.loperK;
    const lF = fjor.loperM + fjor.loperK;
    tall = `<div class="kort stat-kort"><h2>Sesongen ${sesongVis(iaar.sesong)} så langt</h2>
      <p class="hint">Til og med ${dagAar(d.saaLangt.til)}, sammenlignet med samme dato sesongen før (${dagAar(d.saaLangt.fjorTil)}).</p>
      <div class="stat-tall">
        <div><b>${heltall.format(iaar.renn)}</b><span>renn gjennomført</span><small>i fjor ${heltall.format(fjor.renn)}</small></div>
        <div><b>${heltall.format(fI)}</b><span>fullførte</span><small>${MK(iaar.M, iaar.K)} ${endringTekst(fI, fF)}</small></div>
        <div><b>${heltall.format(lI)}</b><span>ulike løpere</span><small>${MK(iaar.loperM, iaar.loperK)} ${endringTekst(lI, lF)}</small></div>
        <div><b>${prosent(iaar.K, fI)} %</b><span>kvinner</span><small>i fjor ${prosent(fjor.K, fF)} %</small></div>
      </div></div>`;
  }

  // 2. Påmeldt nå
  const paa = d.paameldt.filter((p) => p.M + p.K > 0);
  const maksPaa = Math.max(1, ...paa.map((p) => Math.max(p.M + p.K, p.forrige ? p.forrige.M + p.forrige.K : 0)));
  const totPaa = paa.reduce((s, p) => [s[0] + p.M, s[1] + p.K], [0, 0]);
  const paameldt = paa.length
    ? `<div class="kort stat-kort"><h2>Påmeldt nå</h2>
      <p class="hint">${heltall.format(totPaa[0] + totPaa[1])} påmeldte til ${paa.length} kommende renn: ${MK(totPaa[0], totPaa[1])} (${prosent(totPaa[1], totPaa[0] + totPaa[1])} % kvinner). «Sist» er hvor mange som fullførte forrige gang rennet ble arrangert. Påmeldingen er ofte åpen til rett før start.</p>
      ${forklaring}
      <div class="tabell-ramme"><table class="stat-tabell"><thead><tr><th>Dato</th><th>Renn</th><th class="tall">Påmeldt</th><th class="tall">Sist</th></tr></thead><tbody>
      ${paa
        .map((p) => {
          const n = p.M + p.K;
          const f = p.forrige;
          return `<tr${p.side ? ` class="klikk" data-statrenn="${esc(p.id)}"` : ""}><td class="stat-dato">${dag(p.dato)}</td>
            <td><span class="navn">${esc(p.navn)}</span>${kjonnStolpe(p.M, p.K, maksPaa)}<span class="liten-tekst">${[p.land, p.distanser.length > 1 ? `${p.distanser.length} distanser` : null, p.antatt ? "anslått liste" : null].filter(Boolean).join(" · ")}</span></td>
            <td class="tall"><b>${heltall.format(n)}</b><br>${MK(p.M, p.K)}</td>
            <td class="tall">${f ? `${heltall.format(f.M + f.K)}<br><span class="liten-tekst">${f.dato.slice(0, 4)}</span>` : `<span class="liten-tekst">–</span>`}</td></tr>`;
        })
        .join("")}
      </tbody></table></div></div>`
    : "";

  // 3. Sesong for sesong
  const maksSes = Math.max(1, ...d.totaler.map((t) => t.M + t.K));
  const sesonger = `<div class="kort stat-kort"><h2>Sesong for sesong</h2>
    <p class="hint">Fullførte i resultatlistene som inngår i rankingen (langløp og turrenn), og antall ulike løpere. ${d.totaler.at(-1) ? `Sesongen ${sesongVis(d.totaler.at(-1).sesong)} er i gang.` : ""}</p>
    ${forklaring}
    <div class="tabell-ramme"><table class="stat-tabell"><thead><tr><th>Sesong</th><th class="tall">Renn</th><th class="tall">Fullførte</th><th class="tall">Kvinner</th><th class="tall">Løpere</th></tr></thead><tbody>
    ${d.totaler
      .map(
        (t) => `<tr><td><b>${sesongVis(t.sesong)}</b>${kjonnStolpe(t.M, t.K, maksSes)}</td><td class="tall">${heltall.format(t.renn)}</td>
        <td class="tall"><b>${heltall.format(t.M + t.K)}</b><br>${MK(t.M, t.K)}</td><td class="tall">${prosent(t.K, t.M + t.K)} %</td>
        <td class="tall">${heltall.format(t.loperM + t.loperK)}<br>${MK(t.loperM, t.loperK)}</td></tr>`,
      )
      .join("")}
    </tbody></table></div></div>`;

  // 4. Største renn siste hele sesong
  const hel = [...d.totaler].reverse().find((t) => t.til < d.iDag && t.lop > 50) ?? d.totaler.at(-2);
  let storste = "";
  if (hel) {
    const topp = d.renn
      .filter((r) => r.per[hel.sesong])
      .map((r) => ({ r, x: r.per[hel.sesong] }))
      .sort((a, b) => b.x.M + b.x.K - (a.x.M + a.x.K))
      .slice(0, 15);
    const maks = Math.max(1, ...topp.map((t) => t.x.M + t.x.K));
    storste = `<div class="kort stat-kort"><h2>Største renn ${sesongVis(hel.sesong)}</h2>${forklaring}
      <ol class="stat-storste">${topp
        .map(({ r, x }) => `<li><div class="stat-storste-topp"><span class="navn">${esc(r.navn)}</span><span class="tall">${heltall.format(x.M + x.K)}</span></div>${kjonnStolpe(x.M, x.K, maks)}<span class="liten-tekst">${MK(x.M, x.K)} · ${prosent(x.K, x.M + x.K)} % kvinner${r.land ? ` · ${esc(r.land)}` : ""}</span></li>`)
        .join("")}</ol></div>`;
  }

  // 5. Alle renn over tid
  const alle = `<div class="kort stat-kort"><h2>Alle renn</h2>
    <p class="hint">Fullførte per sesong, alle distanser i samme renn sammen. Trykk på et renn for distansene og alle sesongene.</p>
    <div class="kontroller stat-kontroller">
      <input id="stat-sok" type="search" placeholder="Søk etter renn" aria-label="Søk etter renn" value="${esc(statTilstand.sok)}">
      <select id="stat-niva" aria-label="Nivå">
        <option value="">Alle nivåer</option><option value="pro">Ski Classics Pro Tour</option><option value="challengers">Ski Classics Challengers</option><option value="fis">FIS-langløp</option><option value="turrenn">Turrenn</option>
      </select>
      <select id="stat-sorter" aria-label="Sorter">
        <option value="storst">Størst</option><option value="vekst">Størst vekst</option><option value="nedgang">Størst nedgang</option><option value="kvinner">Høyest andel kvinner</option><option value="navn">Navn</option><option value="dato">Dato i sesongen</option>
      </select>
    </div>
    ${forklaring}
    <div id="stat-alle"></div></div>`;

  boks.innerHTML = `${tall}${paameldt}${sesonger}${storste}${alle}<p class="hint stat-oppdatert">Oppdatert ${new Date(d.oppdatert).toLocaleString("nb-NO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" })}.</p>`;
  $("#stat-niva").value = statTilstand.niva;
  $("#stat-sorter").value = statTilstand.sorter;
  visAlleRenn();
}

function visAlleRenn() {
  const d = statistikk;
  const ses = d.sesonger;
  const siste = ses.at(-1);
  const forrige = ses.at(-2);
  const tot = (x) => (x ? x.M + x.K : 0);
  // Endring: siste sesong rennet er gått mot sesongen før
  const endring = (r) => {
    const s = ses.filter((x) => r.per[x]);
    if (s.length < 2) return null;
    const a = tot(r.per[s.at(-2)]);
    const b = tot(r.per[s.at(-1)]);
    return a ? (b - a) / a : null;
  };
  const fold = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/æ/g, "ae");
  const sok = fold(statTilstand.sok.trim());
  let liste = d.renn.filter((r) => (!statTilstand.niva || r.niva === statTilstand.niva) && (!sok || fold(`${r.navn} ${r.land ?? ""}`).includes(sok)));
  const sistTot = (r) => tot(r.per[ses.filter((x) => r.per[x]).at(-1)]);
  const kvinneAndel = (r) => {
    const x = r.per[ses.filter((y) => r.per[y]).at(-1)];
    return x && x.M + x.K >= 30 ? x.K / (x.M + x.K) : -1;
  };
  const sorter = {
    storst: (a, b) => sistTot(b) - sistTot(a),
    vekst: (a, b) => (endring(b) ?? -9) - (endring(a) ?? -9),
    nedgang: (a, b) => (endring(a) ?? 9) - (endring(b) ?? 9),
    kvinner: (a, b) => kvinneAndel(b) - kvinneAndel(a),
    navn: (a, b) => a.navn.localeCompare(b.navn, "nb"),
    dato: (a, b) => (a.sist ?? "").slice(5).localeCompare((b.sist ?? "").slice(5)) || a.navn.localeCompare(b.navn, "nb"),
  }[statTilstand.sorter];
  liste = [...liste].sort(sorter);
  const maks = Math.max(1, ...liste.map((r) => Math.max(...ses.map((s) => tot(r.per[s])))));
  const celle = (x) => (x ? `<b>${heltall.format(x.M + x.K)}</b><br>${MK(x.M, x.K)}` : `<span class="liten-tekst">–</span>`);
  $("#stat-alle").innerHTML = liste.length
    ? `<p class="liten-tekst">${liste.length} renn</p><div class="tabell-ramme"><table class="stat-tabell stat-alle"><thead><tr><th>Renn</th>${ses.map((s, j) => `<th class="tall${j < ses.length - 2 ? " stat-eldre" : ""}">${sesongVis(s)}</th>`).join("")}</tr></thead><tbody>
      ${liste
        .map((r, i) => {
          const e = endring(r);
          const apen = statTilstand.apne.has(r.navn);
          const sisteX = r.per[ses.filter((x) => r.per[x]).at(-1)];
          const detaljer = apen
            ? `<tr class="stat-detalj"><td colspan="${ses.length + 1}">${ses
                .filter((s) => r.per[s])
                .map((s) => `<div class="stat-detalj-sesong"><b>${sesongVis(s)}</b> · ${new Date(r.per[s].dato).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}<ul>${r.per[s].distanser.map((x) => `<li><span>${esc(x.navn)}</span>${MK(x.M, x.K)}</li>`).join("")}</ul></div>`)
                .join("")}</td></tr>`
            : "";
          return `<tr class="klikk" data-statapne="${esc(r.navn)}" aria-expanded="${apen}"><td><span class="navn">${esc(r.navn)}</span>${kjonnStolpe(sisteX?.M ?? 0, sisteX?.K ?? 0, maks)}<span class="liten-tekst">${[r.land, NIVA_NAVN[r.niva] ?? null].filter(Boolean).join(" · ")}${e != null ? ` · ${endringTekst(1 + e, 1)}` : ""}</span></td>${ses.map((s, j) => `<td class="tall${j < ses.length - 2 ? " stat-eldre" : ""}">${celle(r.per[s])}</td>`).join("")}</tr>${detaljer}`;
        })
        .join("")}</tbody></table></div>`
    : `<div class="tom">Ingen renn passer søket.</div>`;
}

const NIVA_NAVN = { pro: "Pro Tour", challengers: "Challengers", fis: "FIS", turrenn: "Turrenn", kort: "Kort renn" };

$("#statistikk").addEventListener("input", (e) => {
  if (e.target.id === "stat-sok") {
    statTilstand.sok = e.target.value;
    clearTimeout(statTilstand.timer);
    statTilstand.timer = setTimeout(visAlleRenn, 150);
  }
});
$("#statistikk").addEventListener("change", (e) => {
  if (e.target.id === "stat-niva") statTilstand.niva = e.target.value;
  else if (e.target.id === "stat-sorter") statTilstand.sorter = e.target.value;
  else return;
  visAlleRenn();
});
$("#statistikk").addEventListener("click", (e) => {
  const rad = e.target.closest("[data-statapne]");
  if (rad) {
    const n = rad.dataset.statapne;
    statTilstand.apne.has(n) ? statTilstand.apne.delete(n) : statTilstand.apne.add(n);
    return visAlleRenn();
  }
  // Kommende renn: åpne påmeldingslisten
  const k = e.target.closest("[data-statrenn]");
  if (k)
    lastKommende().then(() => {
      const i = kommende.data?.lop.findIndex((l) => l.id === k.dataset.statrenn) ?? -1;
      if (i >= 0) visKommendeDetalj(i);
    });
});
