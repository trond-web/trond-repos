import * as M from "./modell.js";
import { Kommentator, lesHistorikk } from "./kommentarer.js";
import { lagVisninger } from "./visninger.js";

const app = document.getElementById("app");
const kort = document.getElementById("kort");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const minne = {
  les: (n, std = "") => { try { return localStorage.getItem(`bjerke-${n}`) ?? std; } catch { return std; } },
  skriv: (n, v) => { try { localStorage.setItem(`bjerke-${n}`, v); } catch {} },
};

const DEMO = window.__DEMO__ ?? null; // innebygd kopi av noen renn, brukt av demofila
async function hent(sti) {
  if (DEMO) { const d = DEMO[sti]; if (d) return structuredClone(d); throw new Error("Ikke med i demoen"); }
  const svar = await fetch(sti);
  const data = await svar.json().catch(() => ({}));
  if (!svar.ok) throw new Error(data.feil || "Noe gikk galt. Prøv igjen.");
  return data;
}

const S = {
  liste: null, fane: null, sok: "", aar: "", bareBjerke: false,
  r: null, side: "speaker", klasse: null, klubb: minne.les("klubb", "Bjerke IL"), viktige: false, krydder: minne.les("krydder", "ja") === "ja", komm: null, sagt: new Set(),
  modus: "ferdig", // live | reprise | ferdig | kommende
  forskyv: 0, t: 0, fart: 1, spiller: false, forrige: 0, strom: null, brudd: false, push: null, utc: null, maling: null, skiver: new Map(), video: "",
};

// Klokka appen regner ut fra: rennets lokale tid nå, tidspunktet i reprisen, eller "alt som har skjedd"
const naa = () => (S.modus === "live" ? Date.now() + S.forskyv : S.modus === "reprise" ? S.t : S.modus === "kommende" ? Date.now() + S.forskyv : Infinity);

// ---------- Ruter ----------
addEventListener("hashchange", rute);
async function rute() {
  if (kort.open) kort.close();
  // #renn-<id>-<side> er arbeidsflatene, #skjerm-<id>?vis=… er publikumsskjermene
  const [, id, side, valg] = location.hash.match(/^#(?:renn|skjerm)-(\d+)(?:-(\w+))?(?:\?(.*))?$/) ?? [];
  const skjerm = location.hash.startsWith("#skjerm-");
  document.body.classList.toggle("skjerm", Boolean(id) && skjerm);
  if (!id) { stengRenn(); return visVelger(); }
  const n = Number(id);
  // Fra skjerm og tilbake åpnes rennet på nytt, så en reprise på skjermen ikke henger igjen
  if (S.r?.id !== n || S.side === "skjerm" || skjerm) { stengRenn(); if (!(await apneRenn(n))) return; }
  if (skjerm) { S.side = "skjerm"; return V.apneSkjerm(new URLSearchParams(valg)); }
  if (side && side !== S.side) app.innerHTML = "";
  S.side = side || (S.modus === "kommende" ? "startliste" : S.modus === "live" && !S.r.alle.length ? "start" : S.modus === "ferdig" ? "resultater" : "speaker");
  tegnRenn();
}
function stengRenn() {
  S.strom?.close();
  Object.assign(S, { r: null, strom: null, klasse: null, spiller: false, brudd: false, push: null, maling: null });
  S.skiver.clear(); S.sagt.clear();
  S.skjerm = null; S.side = null; S.komm = null;
  document.body.classList.remove("stor");
  document.getElementById("topp-renn").textContent = "";
}

// ---------- Rennvelger ----------
const DAG = new Intl.DateTimeFormat("nb", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const MND = new Intl.DateTimeFormat("nb", { month: "long", year: "numeric", timeZone: "UTC" });
const FANER = [["pagar", "Pågår nå"], ["kommende", "Neste renn"], ["ferdig", "Tidligere renn"]];
const erBjerke = (r) => /\bbjerke/i.test(`${r.navn} ${r.arrangor}`);

async function visVelger() {
  document.title = "Bjerke IL Speakertjeneste";
  if (!S.liste) app.innerHTML = '<p class="tom">Henter renn fra EQ Timing …</p>';
  try { S.liste = (await hent("/api/renn")).renn; } catch (f) {
    if (!S.liste) { app.innerHTML = `<div class="velger"><p class="feil">${esc(f.message)}</p><button data-gjor="last">Prøv igjen</button></div>`; return; }
  }
  if (/^#(renn|skjerm)-/.test(location.hash)) return;
  S.fane ??= DEMO ? "ferdig" : S.liste.some((r) => r.status === "pagar") ? "pagar" : "kommende";
  app.innerHTML = `<div class="velger"><h1>Velg renn</h1>${DEMO ? '<p class="kildenote">Demo med tre ferdige renn. Pågående og kommende renn, løperhistorikk og direkte skiver krever serveren.</p>' : ""}<nav class="faner" id="v-faner" aria-label="Type renn"></nav>
    <div class="filter"><input type="search" id="sok" placeholder="Søk etter renn, sted eller arrangør" aria-label="Søk etter renn" value="${esc(S.sok)}">
    <select id="aar" aria-label="År"><option value="">2025 og 2026</option><option>2026</option><option>2025</option></select>
    <label><input type="checkbox" id="bare" ${S.bareBjerke ? "checked" : ""}> Bare Bjerkes egne renn</label></div><div id="v-liste"></div></div>`;
  app.querySelector("#aar").value = S.aar;
  app.querySelector("#sok").oninput = (e) => { S.sok = e.target.value; tegnListe(); };
  app.querySelector("#aar").onchange = (e) => { S.aar = e.target.value; tegnListe(); };
  app.querySelector("#bare").onchange = (e) => { S.bareBjerke = e.target.checked; tegnListe(); };
  tegnListe();
}
function tegnListe() {
  const ord = S.sok.toLowerCase().split(/\s+/).filter(Boolean);
  const treff = S.liste.filter((r) => ord.every((o) => `${r.navn} ${r.sted} ${r.arrangor}`.toLowerCase().includes(o)) && (!S.bareBjerke || erBjerke(r)));
  const i = (f) => treff.filter((r) => r.status === f && (f !== "ferdig" || (r.resultat && r.dato < "2027" && (!S.aar || r.dato.startsWith(S.aar)))));
  app.querySelector("#v-faner").innerHTML = FANER.map(([f, n]) => `<button data-gjor="fane" data-v="${f}" aria-current="${f === S.fane}">${n} (${i(f).length})</button>`).join("");
  app.querySelector("#aar").hidden = S.fane !== "ferdig";
  const rader = i(S.fane);
  if (S.fane === "ferdig") rader.reverse();
  let mnd = "";
  app.querySelector("#v-liste").innerHTML = rader.map((r) => {
    const d = new Date(r.dato);
    const m = MND.format(d);
    const hode = m !== mnd ? `<h2>${m}</h2>` : "";
    mnd = m;
    const hoyre = r.status === "pagar" ? '<span class="direkte">Pågår</span>' : r.status === "kommende" ? (r.deltakere ? "Startliste klar" : "Ingen startliste ennå") : "";
    return `${hode}<a class="rennrad${erBjerke(r) ? " egen" : ""}" href="#renn-${r.id}"><span class="tall">${DAG.format(d)}</span><span><b>${esc(r.navn)}</b><small>${esc([r.arrangor, r.sted].filter(Boolean).join(", "))}</small></span><span class="hoyre">${hoyre}</span></a>`;
  }).join("") || `<p class="tom">${S.fane === "pagar" && !ord.length && !S.bareBjerke ? "Ingen skiskytterrenn pågår akkurat nå. Se neste renn, eller åpne et tidligere renn og spill det av." : "Ingen renn passer med søket."}</p>`;
}

// ---------- Åpne renn og live-strøm ----------
async function apneRenn(id) {
  app.innerHTML = '<p class="tom">Henter rennet …</p>';
  let m;
  try { m = await hent(`/api/renn/${id}`); } catch (f) {
    app.innerHTML = `<div class="velger"><p class="feil">${esc(f.message)}</p><a href="#renn">Til rennlisten</a></div>`;
    // En skjerm står uten tilsyn og må prøve igjen selv
    const her = location.hash;
    if (her.startsWith("#skjerm-")) setTimeout(() => { if (location.hash === her && !S.r) rute(); }, 15_000);
    return false;
  }
  if (!new RegExp(`^#(renn|skjerm)-${id}\\b`).test(location.hash)) return false;
  S.r = M.klargjor(m);
  S.forskyv = m.naa - Date.now();
  S.modus = m.direkte ? "live" : m.status === "kommende" ? "kommende" : "ferdig";
  S.video = minne.les(`video-${id}`, m.video || "");
  document.title = `${m.navn} – Bjerke IL Speakertjeneste`;
  document.getElementById("topp-renn").textContent = m.navn;
  if (S.modus === "live") { koble(id); stillKlokke(); }
  if (!location.hash.startsWith("#skjerm-")) hentKommentarer(id);
  return true;
}
// Tidligere resultater til speakerens kommentarer. Hentes på nytt når serveren ikke er ferdig med å lese dem inn, eller når løpere kommer til.
async function hentKommentarer(id) {
  if (DEMO || S.r?.id !== id) return;
  const antall = S.r.lopere.length;
  let klar = false;
  try {
    const d = await hent(`/api/renn/${id}/historikk`);
    if (S.r?.id !== id) return;
    klar = d.klar;
    if (klar) { S.komm = new Kommentator(lesHistorikk(d), S.r.dato); S.komm.antall = antall; tikk(); }
  } catch {}
  if (!klar) setTimeout(() => { if (!S.komm) hentKommentarer(id); }, 60_000);
}
async function friskOpp() {
  const id = S.r?.id;
  if (!id || !["live", "kommende"].includes(S.modus)) return;
  try {
    const m = await hent(`/api/renn/${id}`);
    if (S.r?.id !== id || !["live", "kommende"].includes(S.modus)) return;
    S.r = M.klargjor(m);
    S.forskyv = m.naa - Date.now();
    if (S.komm && S.komm.antall !== S.r.lopere.length) hentKommentarer(id);
    // Går selv over til direkte når rennet begynner, og til resultater når det er slutt
    if (m.direkte && S.modus === "kommende") { S.modus = "live"; koble(id); stillKlokke(); }
    else if (!m.direkte && S.modus === "live") { S.strom?.close(); S.strom = null; S.modus = m.status === "kommende" ? "kommende" : "ferdig"; S.skiver.clear(); app.innerHTML = ""; }
    if (S.side === "skjerm") V.tegnSkjermramme(); else if (kort.open) tikk(); else tegnRenn();
  } catch {}
}
function koble(id) {
  const es = (S.strom = new EventSource(`/api/renn/${id}/strom`));
  es.onopen = () => { if (S.brudd) friskOpp(); S.brudd = false; };
  es.onerror = () => {
    S.brudd = true;
    if (es.readyState === EventSource.CLOSED) setTimeout(() => { if (S.strom === es) koble(id); }, 10_000);
    tikk();
  };
  es.addEventListener("puls", (e) => { const d = JSON.parse(e.data); S.forskyv = d.naa - Date.now(); S.push = d.hub; });
  es.addEventListener("pass", (e) => {
    if (S.r?.id !== id) return;
    const d = JSON.parse(e.data);
    M.leggTil(S.r, d.pass);
    tikk();
    maltForsinkelse(d);
  });
  es.addEventListener("lopere", (e) => {
    if (S.r?.id !== id) return;
    const d = JSON.parse(e.data);
    if (M.oppdaterLopere(S.r, d.lopere)) tikk(); else friskOpp();
  });
  es.addEventListener("frisk", friskOpp);
  es.addEventListener("skive", (e) => {
    const s = JSON.parse(e.data);
    const f = S.skiver.get(s.skive);
    if (s.ferdig) s.borte = Date.now() + 12_000;
    // Ny skytter på skiva: ikke arv den forrige sine skudd
    S.skiver.set(s.skive, { ...s, nr: s.nr ?? (f?.ferdig ? null : f?.nr), startet: f && !f.ferdig && f.nr === s.nr ? f.startet : Date.now() });
    tikk();
  });
}
setInterval(friskOpp, 90_000);

// Forsinkelse fra serveren fikk passeringen til den står på skjermen. Klokkene stilles med de raskeste av fem kall.
async function stillKlokke() {
  let best = Infinity;
  for (let i = 0; i < 5; i++) try {
    const a = Date.now();
    const { utc } = await hent("/api/v1/tid");
    const b = Date.now();
    if (b - a < best) { best = b - a; S.utc = utc - (a + b) / 2; }
  } catch {}
}
function maltForsinkelse(d) {
  if (d.kilde === "kontroll" || S.utc === null) return;
  requestAnimationFrame(() => { S.maling = Math.max(0, Date.now() + S.utc - d.mottatt); });
}

// ---------- Tegne rennet ----------
const SIDER = [["speaker", "Speaker"], ["standplass", "Standplass"], ["leder", "Standplassleder"], ["start", "Start"], ["avvik", "Avvik"], ["resultater", "Resultater"], ["premier", "Premier"], ["startliste", "Startliste"], ["skjermer", "Skjermer"]];
const sett = (id, html) => { const e = document.getElementById(id); if (e && e._html !== html) { e.innerHTML = html; e._html = html; } };
const egen = (l) => Boolean(S.klubb) && l.klubb.toLowerCase().includes(S.klubb.toLowerCase());
const klasseNavn = (l) => S.r.K.get(l.klasse)?.navn ?? "";

function tegnRenn() {
  const r = S.r;
  const sider = S.modus === "kommende" ? SIDER.filter(([s]) => s === "startliste" || s === "skjermer") : SIDER;
  if (!sider.some(([s]) => s === S.side)) S.side = sider[0][0];
  const spill = S.modus === "ferdig" && r.alle.length ? '<button class="primar" data-gjor="reprise">Spill av rennet som direkte</button>' : "";
  const kropp = {
    speaker: `<div class="speaker"><div><section class="panel"><header><h2>Si dette</h2><label><input type="checkbox" data-gjor="krydder" ${S.krydder ? "checked" : ""}> Fra andre renn</label><label><input type="checkbox" data-gjor="viktige" ${S.viktige ? "checked" : ""}> Bare det viktigste</label></header><div id="utsagn"></div></section></div>
      <div><section class="panel"><header><h2>På standplass</h2><span id="antall" class="dempet"></span></header><div id="skyttere"></div></section>
      <section class="panel"><header><h2>Ventes inn</h2><span class="dempet">Anslag</span></header><div id="ventes"></div></section>
      <section class="panel" id="start-panel"><header><h2>Neste på start</h2></header><div id="neste"></div></section>
      <section class="panel" id="ute-panel"><header><h2>Startet ikke, brutt eller disket</h2></header><div id="ute"></div></section></div>
      <div><section class="panel"><header><h2 id="still-navn">Stilling</h2></header><div id="stilling"></div></section></div></div>`,
    standplass: `<div class="verktoy"><button data-gjor="stor">Storskjerm</button><button data-gjor="video">${S.video ? "Endre video" : "Legg til video fra standplass"}</button></div><p class="kildenote" id="note"></p>
      ${S.video ? `<div class="medvideo"><div class="video">${videoHtml(S.video)}</div><div class="standplass" id="baner"></div></div>` : '<div class="standplass" id="baner"></div>'}`,
    resultater: '<div id="resultater"></div>',
    startliste: '<div id="startliste"></div>',
    leder: V.lederRamme, start: V.startRamme, skjermer: '<div id="skjermer"></div>', avvik: '<div id="avvik"></div>', premier: '<div id="premier"></div>',
  }[S.side];
  app.innerHTML = `<div class="verktoy"><nav class="faner" aria-label="Visning">${sider.map(([s, n]) => `<a href="#renn-${r.id}-${s}" ${s === S.side ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
    <select id="klasse" aria-label="Klasse"><option value="">Alle klasser</option>${r.klasser.map((k) => `<option value="${k.id}">${esc(k.navn)}</option>`).join("")}</select>
    <button data-gjor="finn">Finn løper</button><button data-gjor="klubb">Uthev: ${esc(S.klubb || "ingen klubb")}</button>${spill}</div>
    <div id="reprise"></div><div id="varsel"></div><p id="linje" class="kildenote"></p>${kropp}`;
  const naaFane = app.querySelector(".faner [aria-current]");
  if (naaFane) naaFane.parentElement.scrollLeft = naaFane.offsetLeft - 60;
  const v = app.querySelector("#klasse");
  v.value = S.klasse ?? "";
  v.onchange = () => velgKlasse(Number(v.value) || null);
  if (S.modus === "reprise") tegnReprise();
  tikk();
}
function velgKlasse(k) {
  S.klasse = k;
  if (S.modus === "reprise" && k) {
    const ps = S.r.alle.filter((p) => S.r.L.get(p[0]).klasse === k);
    if (ps.length && (S.t < ps[0][2] - 120_000 || S.t > ps.at(-1)[2])) S.t = ps[0][2] - 20_000;
  }
  tikk();
}

function tikk() {
  if (!S.r) return;
  const t = naa();
  document.getElementById("klokke").textContent = Number.isFinite(t) && (S.modus !== "kommende" || S.side === "skjerm") ? M.klokke(t) : "";
  if (S.modus === "reprise") oppdaterReprise();
  sett("varsel", S.modus === "live" && S.brudd ? '<p class="feil">Mistet forbindelsen. Tallene kan være gamle, og siden prøver å koble til igjen.</p>' : "");
  sett("linje", S.modus === "live" && !S.brudd && S.push !== null ? `${S.push ? "Direkte fra EQ." : "Direkteforbindelsen til EQ er nede, så passeringene hentes omtrent hvert sekund."}${S.maling !== null ? ` Siste passering kom fram på ${(S.maling / 1000).toFixed(1).replace(".", ",")} sekunder etter at serveren fikk den.` : ""}` : "");
  for (const [k, s] of S.skiver) if (s.borte && s.borte < Date.now()) S.skiver.delete(k);
  ({ speaker: tegnSpeaker, standplass: tegnStandplass, resultater: tegnResultater, startliste: tegnStartliste, leder: V.tegnLeder, start: V.tegnStart, avvik: V.tegnAvvik, premier: V.tegnPremier, skjermer: V.tegnSkjermer, skjerm: V.tegnSkjerm })[S.side]?.(t);
}
setInterval(() => {
  if (!S.r) return;
  const na = performance.now();
  if (S.modus === "reprise" && S.spiller) S.t = Math.min(S.slutt, S.t + (na - S.forrige) * S.fart);
  if (S.modus === "reprise" && S.t >= S.slutt && S.spiller) { S.spiller = false; tegnReprise(); }
  S.forrige = na;
  if (S.modus === "live" || S.side === "skjerm" || (S.modus === "reprise" && S.spiller)) tikk();
}, 500);

// ---------- Reprise ----------
function startReprise() {
  const a = S.r.alle.filter((p) => !S.klasse || S.r.L.get(p[0]).klasse === S.klasse);
  S.start = S.r.alle[0][2] - 60_000;
  S.slutt = S.r.alle.at(-1)[2] + 30_000;
  Object.assign(S, { modus: "reprise", t: a[0][2] - 15_000, fart: 5, spiller: true, forrige: performance.now() });
  S.sagt.clear();
  if (S.komm) S.komm = Object.assign(new Kommentator(S.komm.hist, S.r.dato), { antall: S.komm.antall });
  if (["speaker", "standplass", "leder", "start", "avvik", "premier"].includes(S.side)) tegnRenn(); else location.hash = `#renn-${S.r.id}-speaker`;
}
function tegnReprise() {
  const e = document.getElementById("reprise");
  if (!e) return;
  e.innerHTML = `<div class="reprise"><button class="primar" data-gjor="spill">${S.spiller ? "Pause" : "Spill"}</button><button data-gjor="hopp" data-v="-60000">−1 min</button><button data-gjor="hopp" data-v="60000">+1 min</button><button data-gjor="neste" id="neste-knapp" hidden>Hopp over pausen</button>
    <input type="range" id="tidslinje" aria-label="Tidspunkt i rennet" min="${S.start}" max="${S.slutt}" step="1000"><select id="fart" aria-label="Hastighet">${[1, 5, 10, 30, 60].map((f) => `<option value="${f}" ${f === S.fart ? "selected" : ""}>${f}× fart</option>`).join("")}</select><button data-gjor="avslutt">Avslutt reprise</button></div>`;
  e.querySelector("#tidslinje").oninput = (x) => { S.t = Number(x.target.value); tikk(); };
  e.querySelector("#fart").onchange = (x) => { S.fart = Number(x.target.value); };
  oppdaterReprise();
}
const nestePassering = () => S.r.alle.find((p) => p[2] > S.t && (!S.klasse || S.r.L.get(p[0]).klasse === S.klasse))?.[2];
function oppdaterReprise() {
  const e = document.getElementById("tidslinje");
  if (!e) return;
  e.value = S.t;
  document.getElementById("neste-knapp").hidden = !(nestePassering() - S.t > 60_000);
}

// ---------- Felles biter ----------
const blinker = (l) => l.map((x) => `<i class="${x}"></i>`).join("");
function rad5(bom, stafett) {
  if (bom === null || stafett) return "";
  return `<span class="rad5" role="img" aria-label="${5 - bom} av 5 treff">${blinker(Array.from({ length: 5 }, (_, i) => (i < 5 - bom ? "treff" : "bom")))}</span>`;
}
const stafett = (l) => S.r.E.get(l.etappe).stafett;
const etappeNr = (l, serie) => { // hvem i stafettlaget som skyter: seriene er likt fordelt på lagmedlemmene når det går opp
  const n = S.r.E.get(l.etappe).serier.length;
  return l.lag && n % l.lag.length === 0 ? l.lag[Math.floor((serie - 1) / (n / l.lag.length))] : null;
};
const hvem = (l, serie) => { const u = serie && etappeNr(l, serie); return u ? `${esc(u)} <span class="dempet">(${esc(l.navn)})</span>` : esc(l.navn); };
const bomRad = (b) => b.map((x) => (x === null ? "–" : x)).join("+");
const klasseFor = (t) => { // uten valgt klasse følger stillingen klassen med ferskest passering
  if (S.klasse) return S.klasse;
  let siste = null;
  for (const p of S.r.alle) { if (p[2] > t) break; siste = p; }
  return siste ? S.r.L.get(siste[0]).klasse : S.r.klasser[0]?.id;
};

const STATUS = { DNS: "Startet ikke", DNF: "Brutt", DSQ: "Disket" };

const krydderFor = (l) => { const f = S.komm && S.krydder ? S.komm.om(l, S.r.K.get(l.klasse)?.rangert)[0] : null; return f ? `<span class="krydder">${esc(f)}.</span>` : ""; };

// ---------- Speaker ----------
function tegnSpeaker(t) {
  const r = S.r;
  const slutt = Number.isFinite(t);
  const u = M.utsagnFor(r, slutt ? t : r.alle.at(-1)?.[2] ?? 0, { klasse: S.klasse, klubb: S.klubb, vinduMs: slutt ? 6 * 60_000 : Infinity, maks: 60 }).filter((x) => !S.viktige || x.vekt >= 3);
  // Eldste først, så den viktigste kommentaren kommer første gang løperen nevnes
  const krydder = new Map();
  if (S.komm && S.krydder) for (const x of u.slice(0, 30).reverse()) krydder.set(x.nokkel, S.komm.til(x, x.ferdig ? M.andelIMal(r, x.l.klasse, x.kl) : 0));
  sett("utsagn", u.slice(0, 30).map((x) => `<button class="utsagn${x.vekt >= 4 ? " viktig" : ""}${x.egen ? " egen" : ""}${S.sagt.has(x.nokkel) ? " sagt" : ""}" data-gjor="sagt" data-v="${x.nokkel}" aria-pressed="${S.sagt.has(x.nokkel)}">
    <span class="meta"><span class="tall">${M.klokke(x.kl)}</span><span>${esc(x.klasse.navn)}</span><span>${esc(x.merke)}</span><span class="tall">nr ${x.l.nr ?? "–"}</span></span>
    <span class="si"><b>${esc(x.l.navn)}</b>, ${esc(x.l.klubb)}, ${esc(x.tekst)}.</span>${krydder.get(x.nokkel) ? `<span class="krydder">${esc(krydder.get(x.nokkel))}.</span>` : ""}</button>`).join("") || `<p class="tom">${S.viktige ? "Ingenting viktig de siste minuttene." : "Setninger kommer her etter hvert som løperne passerer, skyter og går i mål."}</p>`);

  const inne = samletStandplass(t);
  sett("antall", inne.filter((x) => !x.ferdig).length ? `${inne.filter((x) => !x.ferdig).length} inne` : "");
  sett("skyttere", inne.slice(0, 12).map((x) => `<button class="skyter${x.l && egen(x.l) ? " egen" : ""}" ${x.l ? `data-ed="${x.l.ed}"` : ""}>
    <span class="hvem"><b><span class="tall">${x.nr ?? ""}</span> ${x.l ? hvem(x.l, x.serie) : esc(x.navn || `Skive ${x.skive}`)}</b><small>${x.l ? `${esc(klasseNavn(x.l))}, ${esc(x.l.klubb)}` : ""}</small></span>
    ${x.blink}<span class="status"><span>${x.skive ? `Skive ${x.skive}, ` : ""}${x.serie ? `skyting ${x.serie}` : ""}${x.for ? `, før: ${x.for}` : ""}</span><span class="tall">${x.tid}</span></span></button>`).join("") || '<p class="tom">Ingen på standplass nå.</p>');

  const v = slutt ? M.ventesInn(r, t, { klasse: S.klasse }) : [];
  sett("ventes", v.slice(0, 8).map((x) => {
    const om = Math.round((x.kl - t) / 1000);
    return `<button class="linje${egen(x.l) ? " egen" : ""}" data-ed="${x.l.ed}"><span class="tall ${om <= 5 ? "naa" : ""}">${om <= 5 ? "nå" : M.tid(om * 1000, false)}</span><span><b>${esc(x.l.navn)}</b><small>${esc(klasseNavn(x.l))}${x.bom.length ? `, ${x.bom.join("+")}` : ""}</small></span><span class="anslag">${x.mal ? "<b>Mål</b>" : `Skyting ${x.serie}`}${x.plass ? `<small>ca. nr ${x.plass}</small>` : ""}</span></button>`;
  }).join("") || '<p class="tom">Ingen ventet de neste minuttene.</p>');

  const n = slutt ? r.lopere.filter((l) => l.start && l.start >= t && l.start - t < 10 * 60_000 && l.status !== "DNS" && (!S.klasse || l.klasse === S.klasse)).sort((a, b) => a.start - b.start) : [];
  document.getElementById("start-panel").hidden = !n.length;
  const samtidig = new Map();
  for (const l of n) samtidig.set(l.start, [...(samtidig.get(l.start) ?? []), l]);
  sett("neste", [...samtidig].slice(0, 5).map(([kl, ls]) => ls.length > 3
    ? `<div class="linje"><span class="tall">${M.klokke(kl, false)}</span><span><b>Fellesstart ${esc([...new Set(ls.map(klasseNavn))].join(", "))}</b><small>${ls.length} løpere</small></span></div>`
    : ls.map((l) => `<button class="linje${egen(l) ? " egen" : ""}" data-ed="${l.ed}"><span class="tall">${M.klokke(kl)}</span><span><b>${l.nr ?? ""} ${esc(l.navn)}</b><small>${esc(klasseNavn(l))}, ${esc(l.klubb)}</small>${krydderFor(l)}</span></button>`).join("")).join(""));

  // Statusene har ikke klokkeslett i ferdige renn, så listen vises bare direkte
  const ute = S.modus === "live" ? r.lopere.filter((l) => STATUS[l.status] && (!S.klasse || l.klasse === S.klasse)).sort((a, b) => (b.statusKl ?? 0) - (a.statusKl ?? 0) || (a.nr ?? 0) - (b.nr ?? 0)) : [];
  document.getElementById("ute-panel").hidden = !ute.length;
  sett("ute", ute.slice(0, 15).map((l) => `<button class="linje${egen(l) ? " egen" : ""}" data-ed="${l.ed}"><span class="tall">${l.statusKl ? M.klokke(l.statusKl, false) : ""}</span><span><b>${l.nr ?? ""} ${esc(l.navn)}</b><small>${esc(klasseNavn(l))}, ${esc(l.klubb)}</small></span><span class="anslag">${STATUS[l.status]}</span></button>`).join(""));

  const kid = klasseFor(t);
  const k = r.K.get(kid);
  sett("still-navn", `Stilling ${esc(k?.navn ?? "")}`);
  sett("stilling", tabellStilling(kid, t, 25));
}

const V = lagVisninger(M, { S, app, minne, esc, sett, egen, klasseNavn, etappeNr, stafett, bomRad, samletStandplass, baneHtml, STATUS, DEMO });

function tabellStilling(kid, t, maks = Infinity) {
  const k = S.r.K.get(kid);
  if (!k) return '<p class="tom">Ingen klasse å vise.</p>';
  let rader = M.stilling(S.r, kid, t).filter((x) => !x.venter);
  if (!k.rangert) rader.sort((a, b) => (a.l.nr ?? 0) - (b.l.nr ?? 0));
  if (!rader.length) return '<p class="tom">Ingen har passert ennå.</p>';
  let forrige = null;
  return `<div class="rull"><table><thead><tr>${k.rangert ? "<th>Plass</th>" : ""}<th>Løper</th><th>Skyting</th>${k.rangert ? '<th class="h">Tid</th>' : ""}</tr></thead><tbody>${rader.slice(0, maks).map((x) => {
    const skille = k.rangert && x.stasjon.id !== forrige;
    forrige = x.stasjon.id;
    return `${skille ? `<tr><th colspan="4">${x.mal ? "I mål" : `Sist passert ${esc(x.stasjon.navn)}`}</th></tr>` : ""}<tr data-ed="${x.l.ed}" class="${egen(x.l) ? "egen" : ""}">${k.rangert ? `<td>${x.plass ?? esc(x.l.status)}</td>` : ""}<td><button class="navn">${esc(x.l.navn)}</button><small>${x.l.nr ?? ""} ${esc(x.l.klubb)}</small></td><td>${bomRad(x.bom.filter((b) => b !== null))}</td>${k.rangert ? `<td class="h">${M.tid(x.tid)}<small>${x.diff ? `+${M.tid(x.diff)}` : ""}</small></td>` : ""}</tr>`;
  }).join("")}</tbody></table></div>${k.rangert ? "" : '<p class="sammendrag">Klassen rangeres ikke, så tider og plass vises ikke.</p>'}`;
}

// ---------- Standplass ----------
// Skivedata fra EQ går foran. Resten utledes av hvem som har passert inn, men ikke ut.
function samletStandplass(t) {
  if (!Number.isFinite(t)) return [];
  const ut = [];
  const brukt = new Set();
  if (S.modus === "live") for (const s of [...S.skiver.values()].sort((a, b) => a.skive - b.skive)) {
    const l = s.nr ? S.r.lopere.find((x) => x.nr === s.nr && (!s.did || x.did === s.did)) ?? S.r.lopere.find((x) => x.nr === s.nr) : null;
    if (S.klasse && l && l.klasse !== S.klasse) continue;
    if (l) brukt.add(l.ed);
    const skudd = s.rekke.match(/M|\d/g) ?? [];
    ut.push({
      l, nr: s.nr, navn: s.navn, skive: s.skive, serie: s.serie, ferdig: s.ferdig, live: true,
      blink: `<span class="rad5" role="img" aria-label="${[...s.blinker].filter((x) => x === "0").length} treff">${blinker([...s.blinker].map((x) => (x === "0" ? "treff" : s.ferdig ? "bom" : "")))}</span>`,
      antallSkudd: skudd.length, innMs: s.ferdig ? 0 : Date.now() - s.startet,
      skudd: skudd.map((x) => (x === "M" ? '<b class="m">✕</b>' : `<b>${x}</b>`)).join(""),
      for: l ? M.skyting(S.r, l.ed, t).slice(0, (s.serie ?? 1) - 1).map((x) => x.bom).filter((x) => x !== null).join("+") : "",
      tid: s.tid ? esc(s.tid) : s.ferdig ? "ferdig" : M.tid(Date.now() - s.startet, false),
    });
  }
  for (const x of M.paStandplass(S.r, t, S.klasse)) {
    if (brukt.has(x.l.ed)) continue;
    const ferdig = x.bom !== null;
    ut.push({
      l: x.l, nr: x.l.nr, serie: x.serie, ferdig, for: x.tidligere.filter((b) => b !== null).join("+"), skudd: "", innMs: ferdig ? 0 : t - x.inn,
      blink: ferdig ? (stafett(x.l) ? `<b>${x.bom === 0 ? "Uten bom" : `EQ viser ${x.bom}`}</b>` : rad5(x.bom)) : `<span class="rad5" role="img" aria-label="Skyter">${blinker(Array(5).fill("venter"))}</span>`,
      tid: ferdig ? `ut etter ${M.tid(x.varighet, false)}` : `inne ${M.tid(t - x.inn, false)}`,
    });
  }
  return ut;
}
function tegnStandplass(t) {
  const b = samletStandplass(t);
  sett("note", S.modus === "live"
    ? S.skiver.size ? "Direkte fra de elektroniske skivene. Hvit blink er treff, og skuddene vises i rekkefølge." : "Skivene sender ikke akkurat nå. Så lenge vises hvem som har passert inn på standplass, og resultatet når løperen er ute igjen."
    : S.modus === "reprise" ? "Reprise med de virkelige passeringstidene. EQ lagrer antall bom per serie, men ikke hvilke blinker det gjaldt. Bommene vises derfor alltid til høyre." : "Rennet er ferdig. Spill det av som direkte for å se standplass.");
  sett("baner", b.map(baneHtml).join("") || '<p class="tom">Ingen på standplass nå.</p>');
}
function baneHtml(x) {
  return `<button class="bane${x.ferdig ? " ferdig" : ""}${x.l && egen(x.l) ? " egen" : ""}" ${x.l ? `data-ed="${x.l.ed}"` : ""}>
    <span class="linje1"><span class="nr">${x.nr ?? "–"}</span><b>${x.l ? esc(etappeNr(x.l, x.serie) ?? x.l.navn) : esc(x.navn || "Ukjent")}</b>${x.skive ? `<span>Skive ${x.skive}</span>` : ""}</span>
    <span class="linje2"><span>${x.l ? `${esc(klasseNavn(x.l))}, ${esc(x.l.lag ? x.l.navn : x.l.klubb)}` : ""}</span></span>${x.blink}
    <span class="linje2"><span>${x.skudd ? `<span class="skudd">${x.skudd}</span>` : `${x.serie ? `Skyting ${x.serie}` : ""}${x.for ? `, før: ${x.for}` : ""}`}</span><strong>${x.tid}</strong></span></button>`;
}
function videoHtml(url) {
  let u;
  try { u = new URL(url); } catch { return ""; }
  if (u.protocol !== "https:") return "";
  const vert = u.hostname.replace(/^(www|m)\./, "");
  const yt = vert === "youtu.be" ? u.pathname.slice(1) : vert === "youtube.com" ? u.searchParams.get("v") ?? u.pathname.match(/^\/(?:live|embed)\/([\w-]+)/)?.[1] : null;
  if (yt && /^[\w-]{6,20}$/.test(yt)) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1" allow="autoplay; fullscreen; encrypted-media" allowfullscreen title="Video fra standplass"></iframe>`;
  if (/\.(mp4|webm|m3u8)$/i.test(u.pathname)) return `<video src="${esc(u.href)}" controls autoplay muted playsinline></video>`;
  return `<iframe src="${esc(u.href)}" sandbox="allow-scripts allow-same-origin" allow="autoplay; fullscreen" allowfullscreen title="Video fra standplass"></iframe>`;
}

// ---------- Resultater og startliste ----------
function tegnResultater(t) {
  const kl = S.klasse ? [S.klasse] : S.r.klasser.map((k) => k.id);
  sett("resultater", kl.map((id) => {
    const k = S.r.K.get(id);
    const st = M.skytestatistikk(S.r, id, t);
    const antall = S.r.lopere.filter((l) => l.klasse === id).length;
    return `<section class="panel"><header><h2>${esc(k.navn)}</h2><span class="dempet">${antall} påmeldt</span></header>${st.prosent !== null && k.rangert ? `<p class="sammendrag">Treffprosent i klassen: ${st.prosent}. ${st.feilfrie ? `${st.feilfrie} skjøt feilfritt.` : "Ingen feilfrie."}</p>` : ""}${tabellStilling(id, t)}</section>`;
  }).join("") || '<p class="tom">Ingen klasser.</p>');
}
function tegnStartliste() {
  const ls = S.r.lopere.filter((l) => !S.klasse || l.klasse === S.klasse).sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity) || (a.nr ?? 1e9) - (b.nr ?? 1e9) || a.navn.localeCompare(b.navn, "nb"));
  sett("startliste", ls.length ? `<section class="panel"><header><h2>Startliste</h2><span class="dempet">${ls.length} løpere, ${ls.filter(egen).length} fra ${esc(S.klubb || "valgt klubb")}</span></header><div class="rull"><table><thead><tr><th>Start</th><th>Nr</th><th>Løper</th><th>Klasse</th></tr></thead><tbody>${ls.map((l) => `<tr data-ed="${l.ed}" class="${egen(l) ? "egen" : ""}"><td>${l.start && l.start % 86_400_000 ? M.klokke(l.start) : "–"}</td><td>${l.nr ?? "–"}</td><td><button class="navn">${esc(l.navn)}</button><small>${esc(l.klubb)}</small></td><td>${esc(klasseNavn(l))}</td></tr>`).join("")}</tbody></table></div></section>` : '<p class="tom">Startlisten er ikke klar ennå.</p>');
}

// ---------- Løperkort ----------
async function visKort(ed) {
  const r = S.r;
  const l = r.L.get(ed);
  const t = naa();
  const k = r.K.get(l.klasse);
  const sk = M.skyting(r, ed, t).filter((s) => s.bom !== null);
  const ps = M.passert(r, ed, t).filter((p) => { const s = r.S.get(p[1]); return s.vis && s.type !== "skyting"; });
  const straff = ps.at(-1)?.[4] ?? 0;
  kort.innerHTML = `<article class="kort"><header><div><h2>${l.nr ?? ""} ${esc(l.navn)}</h2><p>${esc([l.klubb, k.navn, l.fodt ? `født ${l.fodt}` : "", l.land].filter(Boolean).join(", "))}</p>${l.lag ? `<p>${l.lag.map(esc).join(", ")}</p>` : ""}</div><button data-gjor="lukk">Lukk</button></header>
    ${l.status && l.status !== "TIME" ? `<section><b>${esc({ DNS: "Startet ikke", DNF: "Fullførte ikke", DSQ: "Diskvalifisert", LAP: "Tatt igjen med en runde" }[l.status] ?? l.status)}</b></section>` : ""}
    ${(() => { const f = S.komm?.om(l, k.rangert) ?? []; return f.length ? `<section><h3>Verdt å nevne</h3><ul class="nevne">${f.slice(0, 6).map((x) => `<li>${esc(x)}.</li>`).join("")}</ul></section>` : ""; })()}
    ${sk.length ? `<section><h3>Skyting i dag</h3><table><thead><tr><th>Serie</th><th>Resultat</th><th class="h">Tid inn til ut</th></tr></thead><tbody>${sk.map((s) => `<tr><td>${s.nr}${etappeNr(l, s.nr) ? `, ${esc(etappeNr(l, s.nr))}` : ""}</td><td>${stafett(l) ? s.bom : `${rad5(s.bom)} ${s.bom === 0 ? "" : `${s.bom} bom`}`}</td><td class="h">${M.tid(s.varighet, false) || "–"}</td></tr>`).join("")}</tbody></table></section>` : ""}
    ${ps.length && k.rangert ? `<section><h3>Passeringer</h3>${straff ? `<p class="dempet">Tidene inkluderer ${M.tid(straff, false)} i tillegg.</p>` : ""}<div class="rull"><table><thead><tr><th>Sted</th><th class="h">Klokka</th><th class="h">Tid</th><th class="h">Plass</th><th class="h">Bak teten</th></tr></thead><tbody>${ps.map((p) => { const x = M.rangering(r, l.klasse, p[1], t).find((y) => y.l === l); return `<tr><td>${esc(r.S.get(p[1]).navn)}</td><td class="h">${M.klokke(p[2])}</td><td class="h">${M.tid(p[3])}</td><td class="h">${x?.plass ?? "–"}</td><td class="h">${x ? M.tid(x.diff) : ""}</td></tr>`; }).join("")}</tbody></table></div></section>` : ""}
    <section id="hist">${l.uid && k.rangert ? '<p class="dempet">Henter tidligere resultater …</p>' : ""}</section></article>`;
  if (!kort.open) kort.showModal();
  kort.scrollTop = 0;
  if (!l.uid || !k.rangert) return;
  const boks = kort.querySelector("#hist");
  try {
    const h = await hent(`/api/utover/${l.uid}`);
    // I reprise og eldre renn skal historikken bare vise det som var kjent da
    const alle = h.resultater.filter((x) => x.dato < r.dato);
    const serier = alle.flatMap((x) => (x.skyting && x.skyting.split("+").length <= 4 ? M.serier(x.skyting) : []));
    const beste = Math.min(...alle.map((x) => x.plass ?? Infinity));
    const ufullstendig = h.klare < h.totalt ? `<p class="dempet">Historikken bygges: ${h.klare} av ${h.totalt} renn er lest inn.</p>` : "";
    boks.innerHTML = `<h3>Tidligere renn siden januar 2025</h3>${alle.length ? `<div class="nokkel"><span><b>${alle.length}</b>renn</span>${Number.isFinite(beste) ? `<span><b>${beste}.</b>beste plass</span>` : ""}<span><b>${alle.filter((x) => x.plass && x.plass <= 3).length}</b>pallplasser</span>${serier.length ? `<span><b>${Math.round((100 * M.sum(serier.map((x) => Math.max(0, 5 - x)))) / (5 * serier.length))} %</b>treff på ${serier.length * 5} skudd</span>` : ""}</div>
      <div class="rull"><table><thead><tr><th>Dato</th><th>Renn</th><th class="h">Plass</th><th class="h">Skyting</th></tr></thead><tbody>${alle.slice(0, 12).map((x) => `<tr><td>${x.dato.split("-").reverse().join(".")}</td><td>${esc(x.navn)}<small>${esc(x.klasse)}</small></td><td class="h">${x.plass ? `${x.plass} av ${x.antall}` : esc(x.status)}</td><td class="h">${esc(x.skyting)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="dempet">Ingen tidligere renn funnet.</p>'}${ufullstendig}`;
  } catch { boks.innerHTML = `<p class="dempet">${DEMO ? "Tidligere resultater vises når løsningen kjører på server." : "Fikk ikke hentet tidligere resultater."}</p>`; }
}

// ---------- Finn løper ----------
function visSok() {
  kort.innerHTML = `<article class="kort"><header><div><h2>Finn løper</h2></div><button data-gjor="lukk">Lukk</button></header><section><form><input type="search" id="finn" placeholder="Startnummer, navn eller klubb" aria-label="Søk etter løper" autocomplete="off"></form></section><div id="treff" aria-live="polite"></div></article>`;
  const felt = kort.querySelector("#finn");
  felt.oninput = () => {
    const t = naa();
    const treff = M.finnLoper(S.r, felt.value);
    kort.querySelector("#treff").innerHTML = treff.map((l) => {
      const siste = M.passert(S.r, l.ed, t).at(-1);
      const s = siste && S.r.S.get(siste[1]);
      const plass = s?.type === "mal" && S.r.K.get(l.klasse)?.rangert ? M.rangering(S.r, l.klasse, s.id, t).find((x) => x.l === l)?.plass : null;
      return `<button class="linje${egen(l) ? " egen" : ""}" data-ed="${l.ed}"><span class="tall">${l.nr ?? "–"}</span><span><b>${esc(l.navn)}</b><small>${esc(klasseNavn(l))}, ${esc(l.klubb)}</small></span><span class="anslag">${STATUS[l.status] ?? (plass ? `Nummer ${plass}` : s?.type === "mal" ? "I mål" : s ? "Ute i løypa" : l.start && l.start % 86_400_000 ? `Start ${M.klokke(l.start, false)}` : "")}</span></button>`;
    }).join("") || (felt.value.trim() ? '<p class="tom">Ingen løpere passer med søket.</p>' : "");
  };
  kort.querySelector("form").onsubmit = (e) => { e.preventDefault(); kort.querySelector("#treff [data-ed]")?.click(); };
  if (!kort.open) kort.showModal();
  felt.focus();
}

// ---------- Hendelser ----------
function skjema(tittel, forklaring, verdi, type, lagre) {
  kort.innerHTML = `<article class="kort"><header><div><h2>${tittel}</h2></div><button data-gjor="lukk">Lukk</button></header><section><form method="dialog"><p>${forklaring}</p><p class="filter" style="margin-top:12px"><input type="${type}" id="felt" value="${esc(verdi)}" aria-label="${tittel}" style="flex:1"><button class="primar">Lagre</button></p></form></section></article>`;
  kort.querySelector("form").onsubmit = () => lagre(kort.querySelector("#felt").value.trim());
  kort.showModal();
}
document.addEventListener("click", (e) => {
  if (e.target === kort) return kort.close();
  if (S.side === "skjerm") { if (app.contains(e.target)) document.documentElement.requestFullscreen?.().catch(() => {}); return; }
  const g = e.target.closest("[data-gjor]");
  const v = g?.dataset.v;
  switch (g?.dataset.gjor) {
    case "last": return visVelger();
    case "fane": S.fane = v; return tegnListe();
    case "lukk": return kort.close();
    case "viktige": S.viktige = g.checked; return tikk();
    case "finn": return visSok();
    case "delt": { const d = new Set(minne.les(`premier-${S.r.id}`).split(",").filter(Boolean)); g.checked ? d.add(v) : d.delete(v); minne.skriv(`premier-${S.r.id}`, [...d].join(",")); return tikk(); }
    case "krydder": S.krydder = g.checked; minne.skriv("krydder", g.checked ? "ja" : "nei"); return tikk();
    case "sagt": S.sagt.has(v) ? S.sagt.delete(v) : S.sagt.add(v); return tikk();
    case "reprise": return startReprise();
    case "spill": S.spiller = !S.spiller; S.forrige = performance.now(); return tegnReprise();
    case "hopp": S.t = Math.max(S.start, Math.min(S.slutt, S.t + Number(v))); return tikk();
    case "neste": S.t = (nestePassering() ?? S.t) - 5000; return tikk();
    case "avslutt": S.modus = "ferdig"; S.spiller = false; return tegnRenn();
    case "kopier": return navigator.clipboard.writeText(v).then(() => { g.textContent = "Kopiert"; }, () => { g.previousElementSibling?.select?.(); });
    case "stor": document.body.classList.add("stor"); document.documentElement.requestFullscreen?.().catch(() => {}); return;
    case "klubb": return skjema("Uthev klubb", "Løpere fra denne klubben merkes med gult og løftes fram i setningene.", S.klubb, "text", (x) => { S.klubb = x; minne.skriv("klubb", x); tegnRenn(); });
    case "video": return skjema("Video fra standplass", "Lim inn en lenke til en direktesending, for eksempel fra YouTube. La feltet stå tomt for å fjerne videoen.", S.video, "url", (x) => { S.video = videoHtml(x) ? x : ""; minne.skriv(`video-${S.r.id}`, S.video); tegnRenn(); });
  }
  const rad = e.target.closest("[data-ed]");
  if (rad) visKort(Number(rad.dataset.ed));
});
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) document.body.classList.remove("stor"); });
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && S.r && S.side !== "skjerm" && !kort.open && !/^(INPUT|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); return visSok(); }
  if (e.key === "Escape") document.body.classList.remove("stor"); });

rute();
