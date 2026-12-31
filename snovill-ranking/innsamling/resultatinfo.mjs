// Oppsummering av avsluttede renn (resultatsidene): antall i mål og brutte, været under rennet,
// fakta om resultatene og saker i media. Skrives til data/lopinfo-<sesong>.json.
// Været er fra Open-Meteo (historiske modelldata), saker i media fra Bing Nyheter (bare tittel og lenke, ingen bilder).
// Alt mellomlagres i DATA/resultat-lager.json; vær og saker for renn som er over tre uker gamle hentes ikke på nytt.
import { avkodHtml, logg, NETTLESER } from "./felles.mjs";
import { punkterFor } from "./vaer.mjs";
import { sokeord, treffer, kjerne } from "./omtale.mjs";
import { sidenavn } from "./kommende.mjs";

const DOGN = 86_400_000;
const STANDARD_START = "10:00";
const MAKS_VAER = 60; // nye værsøk per kjøring (resten tas neste gang)
const MAKS_MEDIA = 40; // renn med nye mediesøk per kjøring
const MEDIA_MAKS_SAKER = 10;
// Den første uka etter rennet sjekkes media ved hver innsamling (7 ganger i døgnet), så hver 12. time i tre uker
const MEDIA_HYPPIG_DAGER = 7;
const MEDIA_HYPPIG_MS = 90 * 60_000;
const IKKE_KLUBB = /^(|-+|ingen( klubb)?|uten klubb|privat|ukjent|none|no club|individuell|ikke medlem.*)$/i;

// ---------- Fakta om resultatene ----------

const heltall = (x) => Math.round(x).toLocaleString("nb-NO");
const tall1 = (x) => x.toLocaleString("nb-NO", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const etternavn = (n) => String(n).trim().split(/\s+/).slice(1).join(" ") || n;

// tideler -> «1 sekund», «47 sekunder», «1:15», «1:02:03»
export function avstandTekst(tideler) {
  const s = Math.round(tideler / 10);
  if (s < 60) return `${s} ${s === 1 ? "sekund" : "sekunder"}`;
  const t = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return t ? `${t}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const kort = (tideler) => (tideler < 600 ? `${Math.round(tideler / 10)} s` : avstandTekst(tideler));

// liste per kjønn: [[navn, klubb, nasjon, født, tid], …] sortert på tid. Returnerer fakta { ikon, tall, tekst, detalj }.
export function resultatfakta(l, liste) {
  const ut = [];
  const ar = Number(l.dato.slice(0, 4));
  for (const [kj, ord] of [["M", "herrene"], ["K", "damene"]]) {
    const r = liste[kj];
    if (r.length < 2) continue;
    const margin = r[1][4] - r[0][4];
    ut.push({
      ikon: margin < 50 ? "📸" : "⏱️",
      tall: kort(margin),
      tekst: `${margin < 50 ? "Spurt! " : ""}${r[0][0]} vant blant ${ord}, ${avstandTekst(margin)} foran ${etternavn(r[1][0])}`,
      prio: margin < 100 ? 0 : 3,
    });
  }
  const forste = liste.M[0] ?? liste.K[0];
  if (l.km && forste) {
    const kmt = l.km / (forste[4] / 36_000);
    if (kmt > 5 && kmt < 45) ut.push({ ikon: "🚀", tall: `${tall1(kmt)} km/t`, tekst: `Snittfarten til ${forste[0]} over ${l.km} km`, prio: 2 });
  }
  const alle = [...liste.M, ...liste.K];
  const nasjoner = new Set(alle.map((p) => p[2]).filter(Boolean));
  if (nasjoner.size >= 2) ut.push({ ikon: "🌍", tall: nasjoner.size, tekst: "nasjoner hadde løpere i mål", prio: 4 });
  const klubber = new Map();
  for (const p of alle) {
    const k = String(p[1] ?? "").trim();
    if (!IKKE_KLUBB.test(k)) klubber.set(k, (klubber.get(k) ?? 0) + 1);
  }
  const [storst, antall] = [...klubber].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (antall >= 3) ut.push({ ikon: "🏠", tall: antall, tekst: `${storst} hadde flest løpere i mål`, prio: 3 });
  const medAlder = alle.filter((p) => p[3] > 1900 && p[3] < ar - 8);
  if (medAlder.length >= 10) {
    const eldst = medAlder.reduce((a, b) => (b[3] < a[3] ? b : a));
    if (ar - eldst[3] >= 60) ut.push({ ikon: "🧓", tall: `${ar - eldst[3]} år`, tekst: `${eldst[0]} var eldst i mål`, prio: 1 });
  }
  if (l.km && alle.length >= 20) ut.push({ ikon: "🎿", tall: `${heltall(alle.length * l.km)} km`, tekst: "gikk løperne i mål til sammen", prio: 5 });
  for (const [kj, ord] of [["M", "herrene"], ["K", "damene"]]) {
    const r = liste[kj];
    if (r.length >= 20 && r[9][4] - r[0][4] < 1200) {
      ut.push({ ikon: "🤏", tall: kort(r[9][4] - r[0][4]), tekst: `skilte vinneren og nummer ti blant ${ord}`, prio: 2 });
      break;
    }
  }
  return ut
    .sort((a, b) => a.prio - b.prio)
    .slice(0, 5)
    .map(({ prio, ...f }) => f);
}

// ---------- Været under rennet (Open-Meteo) ----------

// WMO-værkoder -> ikon og tekst
const WMO = [
  [[0], "☀️", "Klarvær"],
  [[1], "🌤️", "Lettskyet"],
  [[2], "⛅", "Delvis skyet"],
  [[3], "☁️", "Skyet"],
  [[45, 48], "🌫️", "Tåke"],
  [[51, 53, 55, 56, 57], "🌦️", "Yr"],
  [[61, 63, 80, 81], "🌧️", "Regn"],
  [[65, 82], "🌧️", "Kraftig regn"],
  [[66, 67], "🌨️", "Underkjølt regn"],
  [[71, 73, 77, 85], "🌨️", "Snø"],
  [[75, 86], "❄️", "Kraftig snø"],
  [[95, 96, 99], "⛈️", "Torden"],
];
export function wmoInfo(kode) {
  const w = WMO.find(([k]) => k.includes(kode));
  return w ? { ikon: w[1], tekst: w[2] } : { ikon: "🌡️", tekst: "" };
}

const grad = (t) => `${Math.round(t) > 0 ? "+" : ""}${Math.round(t)} °C`.replace("-", "−");

// Kort tekst om været: «Kaldt og klart: −8 °C ved start, lite vind og opphold.»
export function vaerTekst(v) {
  const t = v.temp;
  const kulde = t <= -15 ? "Bitende kaldt" : t <= -6 ? "Kaldt" : t <= -1 ? "Kjølig" : t <= 1.5 ? "Rundt null grader" : "Mildt";
  const kode = v.symbol;
  const himmel = kode <= 1 ? "klart" : kode === 2 ? "delvis skyet" : kode === 3 ? "overskyet" : kode < 50 ? "tåke" : v.snofall >= 0.5 ? "snø" : v.nedbor >= 0.5 ? "regn" : "gråvær";
  const vind = v.vind < 4 ? "lite vind" : v.vind < 8 ? "noe vind" : "kraftig vind";
  const nedbor = v.snofall >= 0.5 ? `${tall1(v.snofall)} cm nysnø underveis` : v.nedbor >= 0.5 ? `${tall1(v.nedbor)} mm nedbør` : "opphold";
  return `${kulde} og ${himmel}: ${grad(t)} ved start, ${vind} og ${nedbor}.`;
}

async function hentJson(url) {
  const svar = await fetch(url, { headers: { "User-Agent": "snovill-ranking/1.0", Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  const d = await svar.json().catch(() => null);
  if (!svar.ok || !d || d.error) throw new Error(d?.reason ?? `HTTP ${svar.status}`);
  return d;
}

// Timeserie for dagen: [{ t: "2026-12-27T10:00", temp, nedbor, snofall, vind, symbol }]
async function timeserie(p, dato) {
  const felles = `latitude=${p.lat.toFixed(3)}&longitude=${p.lon.toFixed(3)}&start_date=${dato}&end_date=${dato}&hourly=temperature_2m,precipitation,snowfall,wind_speed_10m,weather_code&timezone=auto&wind_speed_unit=ms`;
  let d;
  try {
    d = await hentJson(`https://historical-forecast-api.open-meteo.com/v1/forecast?${felles}`);
  } catch {
    d = await hentJson(`https://archive-api.open-meteo.com/v1/archive?${felles}`);
  }
  const h = d.hourly ?? {};
  return {
    tz: d.timezone,
    serie: (h.time ?? []).map((t, i) => ({ t, temp: h.temperature_2m[i], nedbor: h.precipitation[i], snofall: h.snowfall[i], vind: h.wind_speed_10m[i], symbol: h.weather_code[i] })),
  };
}

// Været ved start og de neste timene (vinnertiden, minst to timer), fra den lagrede timeserien
export function oppsummerVaer({ serie, tz }, { start, varighetTimer, sted }) {
  const fra = Number(start.slice(0, 2));
  const til = fra + Math.max(2, Math.ceil(varighetTimer));
  const timer = serie.filter((s) => s.temp != null && Number(s.t.slice(11, 13)) >= fra - 1 && Number(s.t.slice(11, 13)) <= til);
  const iRennet = timer.filter((s) => Number(s.t.slice(11, 13)) >= fra);
  const ved = iRennet[0];
  if (!ved) return null;
  const sum = (k) => Math.round(iRennet.reduce((a, s) => a + (s[k] ?? 0), 0) * 10) / 10;
  const v = {
    sted,
    start,
    tz,
    temp: ved.temp,
    min: Math.min(...iRennet.map((s) => s.temp)),
    maks: Math.max(...iRennet.map((s) => s.temp)),
    vind: Math.max(...iRennet.map((s) => s.vind ?? 0)),
    nedbor: sum("nedbor"),
    snofall: sum("snofall"),
    symbol: ved.symbol,
    ...wmoInfo(ved.symbol),
    timer: timer.slice(0, 6).map((s) => ({ klokke: s.t.slice(11, 16), temp: s.temp, vind: s.vind, ...wmoInfo(s.symbol) })),
  };
  v.oppsummering = vaerTekst(v);
  return v;
}

// ---------- I media (Google Nyheter og Bing Nyheter) ----------

const MARKED = { NOR: "nb-NO", SWE: "sv-SE", FIN: "fi-FI", ITA: "it-IT", AUT: "de-AT", SUI: "de-CH", GER: "de-DE", FRA: "fr-FR", USA: "en-US", CAN: "en-CA", AUS: "en-AU" };
const GOOGLE = { NOR: ["no", "NO", "NO:no"], SWE: ["sv", "SE", "SE:sv"], FIN: ["fi", "FI", "FI:fi"], ITA: ["it", "IT", "IT:it"], GER: ["de", "DE", "DE:de"], AUT: ["de", "AT", "AT:de"], SUI: ["de", "CH", "CH:de"], FRA: ["fr", "FR", "FR:fr"], CZE: ["cs", "CZ", "CZ:cs"] };
const vask = (s) => avkodHtml(String(s ?? "").replace(/<!\[CDATA\[|\]\]>/g, "")).trim();
const ordIn = (t) => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Ord som skiller andre renn med samme kjernenavn fra dette («Rauland» og «Mosetertoppen» for Romjulsrennet
// Sjusjøen). En sak som nevner et av dem, men ikke dette rennets sted, handler om et annet renn.
const GENERELLE = new Set(["classic", "classics", "klassisk", "skøyting", "fristil", "distanse", "trim", "mosjon", "turklasse", "januar", "februar", "mars", "april", "desember", "skistadion", "langrennsarena", "stadion", "arena", "rennet", "løpet", "loppet", "lang", "kort", "halv", "junior", "ungdom", "barn", "stafett", "team", "sprint"]);
export function andreStederFor(l, alleLop) {
  const k = sokeord(l.navn)[0]?.toLowerCase();
  if (!k) return new Set();
  const egne = new Set(ordIn(`${l.navn} ${l.sted ?? ""} ${l.arrangement ?? ""}`));
  const ut = new Set();
  for (const a of alleLop) {
    if (a.id === l.id || sokeord(a.navn)[0]?.toLowerCase() !== k) continue;
    for (const o of ordIn(`${a.navn} ${a.sted ?? ""} ${a.arrangement ?? ""}`)) if (o.length >= 4 && !egne.has(o) && !/\d/.test(o) && !GENERELLE.has(o)) ut.add(o);
  }
  return ut;
}

// Er saken relevant for rennet? Den må være fra tre dager før til tre uker etter, og nevne rennet i tittelen
// (eller en vinner med fullt navn de første fem dagene), og ikke et annet renn med samme navn.
const VANLIGE_ETTER = new Set(["direkte", "live", "results", "resultater", "resultat", "bilder", "video", "startliste", "etter", "før", "med", "og", "er", "ble", "var", "the", "og", "classic", "classics", "pro", "tour", "challengers", "visma", "ski", "team"]);
export function relevantSak(tittel, tid, { ord, andre = new Set(), egneSted = [], vinnere = [], dato, fra, til, frase = null }) {
  const d0 = Date.parse(dato);
  if (!tittel || !tid || tid < (fra ?? d0 - 3 * DOGN) || tid > (til ?? d0 + 22 * DOGN)) return false;
  if (/sykkel|terrengløp|startlist|påmelding|^tag:/i.test(tittel)) return false;
  // Resultatsider publisert før rennet er tomme
  if (tid < d0 && /^resultater?\b/i.test(tittel)) return false;
  // Navn av korte, vanlige ord («Åk en mil vinn en bil»): hele navnet må stå i tittelen
  if (frase) return tittel.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").includes(frase);
  const tOrd = new Set(ordIn(tittel));
  if ([...andre].some((o) => tOrd.has(o)) && !egneSted.some((o) => tOrd.has(o))) return false;
  // «Romjulsrennet Rauland», «Romjulsrennet på Mosetertoppen»: et stedsnavn rett etter rennavnet som ikke er
  // dette rennets sted, betyr et annet renn med samme navn
  if (ord.length) {
    const etter = new RegExp(`${ord[0].slice(0, Math.max(5, ord[0].length - 3))}\\p{L}*\\s+(?:(?:på|i|ved)\\s+)?(\\p{Lu}\\p{L}{2,})`, "u").exec(tittel)?.[1];
    if (etter && !VANLIGE_ETTER.has(etter.toLowerCase()) && !egneSted.includes(etter.toLowerCase()) && !ord.some((o) => o.toLowerCase() === etter.toLowerCase())) return false;
  }
  if (treffer(tittel, ord)) return true;
  const t = tittel.toLowerCase();
  return tid >= d0 - DOGN / 2 && tid <= d0 + 5 * DOGN && vinnere.some((v) => v && t.includes(v.toLowerCase()));
}

// «(+) Tittel» -> { tittel: "Tittel", pluss: true }; «Tittel - Kilde» (Google) -> tittel og kilde
function rensTittel(tittel, kilde) {
  let t = tittel;
  if (kilde && t.endsWith(` - ${kilde}`)) t = t.slice(0, -(kilde.length + 3));
  const pluss = /^\(\+\)\s*/.test(t);
  t = t.replace(/^\(\+\)\s*/, "").replace(/^[^|]{1,40}\|\s*/, "");
  return { tittel: t, pluss };
}

export function lesNyheter(xml, krav, kildeType) {
  const ut = [];
  for (const [, it] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const raaTittel = vask(it.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
    const lenke = vask(it.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
    const kilde = (kildeType === "google" ? vask(it.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1]) : vask(it.match(/<News:Source>([\s\S]*?)<\/News:Source>/i)?.[1]).replace(/ on MSN$/, "")) || null;
    const tid = Date.parse(vask(it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]));
    let url = lenke;
    try {
      url = new URL(lenke).searchParams.get("url") || lenke; // Bing sender via apiclick.aspx?url=…
    } catch {}
    if (!/^https:\/\//.test(url) || /amazon|^msn$/i.test(kilde ?? "")) continue;
    const { tittel, pluss } = rensTittel(raaTittel, kilde);
    const helTittel = raaTittel.replace(/^\(\+\)\s*/, "").replace(kilde ? ` - ${kilde}` : /$^/, "");
    if (!relevantSak(tittel, tid, krav) && !(helTittel !== tittel && relevantSak(helTittel.replace("|", " – "), tid, krav))) continue;
    ut.push({ tittel, kilde, lenke: url, dato: new Date(tid).toISOString(), ...(pluss ? { pluss: true } : {}) });
  }
  return ut;
}

// Bakoverkompatibel: bare Bing, bare rennavnet
export function lesBing(xml, ord, dato) {
  return lesNyheter(xml, { ord, dato }, "bing").slice(0, 5);
}

const isoDag = (ms) => new Date(ms).toISOString().slice(0, 10);
async function hentRss(url) {
  const svar = await fetch(url, { headers: { "User-Agent": NETTLESER }, signal: AbortSignal.timeout(20_000) });
  if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
  return svar.text();
}

// kommende: saker fra det siste halvåret fram til nå (forhåndssaker), uten vinnersøk
export async function mediesaker(l, { andre = new Set(), vinnere = [], naa = Date.now(), kommende = false }) {
  const ord = sokeord(l.navn);
  if (!ord.length) return [];
  const egneSted = ordIn(`${l.sted ?? ""} ${l.navn}`).filter((o) => o.length >= 4 && !ord.some((w) => w.toLowerCase() === o));
  const d0 = Date.parse(l.dato);
  const fra = kommende ? naa - 180 * DOGN : d0 - 3 * DOGN;
  const til = kommende ? naa + DOGN : d0 + 22 * DOGN;
  // Står under halvparten av ordene i navnet igjen som søkeord, søkes det på hele navnet som frase
  const navnOrd = kjerne(l.navn).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const frase = ord.length * 2 < navnOrd.split(" ").length ? navnOrd : null;
  const krav = { ord, andre, egneSted, vinnere: kommende ? [] : vinnere, dato: l.dato, fra, til, frase };
  const q = frase ? `"${frase}"` : ord.map((o) => `"${o}"`).join(" ");
  const [hl, gl, ceid] = GOOGLE[l.land] ?? GOOGLE.NOR;
  const google = (sok) => `https://news.google.com/rss/search?q=${encodeURIComponent(`${sok} after:${isoDag(fra - DOGN)} before:${isoDag(til + DOGN)}`)}&hl=${hl}&gl=${gl}&ceid=${ceid}`;
  const sok = [
    ["google", google(q)],
    ["bing", `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setmkt=${MARKED[l.land] ?? "nb-NO"}&count=50`],
  ];
  // Vinnerne de første dagene: saker som «Smedås og Skaug Mathisen strålte …» nevner ikke alltid rennet
  if (!kommende && naa - d0 < 6 * DOGN) for (const v of vinnere.filter(Boolean)) sok.push(["google", google(`"${v}"`)]);
  const saker = [];
  let feil = 0;
  for (const [type, url] of sok) {
    try {
      saker.push(...lesNyheter(await hentRss(url), krav, type));
    } catch (e) {
      feil++;
      if (feil === sok.length) throw e;
    }
  }
  const sett = new Set();
  const norm = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return saker
    .sort((a, b) => b.dato.localeCompare(a.dato))
    // Samme sak med litt ulik tittel («Dette var næringslivets raskeste i Marcialonga:» med og uten sitat)
    .filter((s) => {
      const k = norm(s.tittel).slice(0, 40);
      return !sett.has(k) && !sett.has(s.lenke) && sett.add(k) && sett.add(s.lenke);
    })
    .slice(0, MEDIA_MAKS_SAKER);
}

// ---------- Samlet ----------

// rankinger: Map sesong -> ranking (lop, M, K). lagret: id -> lagret løpsfil (for status). Returnerer sesong -> { id: info }.
export async function lagResultatinfo(rankinger, { lagret = new Map(), lager, vaerLager, steder = {}, nett = true, naa = Date.now() }) {
  lager.vaer ??= {};
  lager.media ??= {};
  vaerLager.steder ??= {};
  let nyeVaer = 0;
  let nyeMedia = 0;
  const ut = new Map();
  // Nyeste renn først, så de som nettopp er gått får vær og saker med en gang
  const alle = [];
  for (const [sesong, r] of rankinger) {
    const per = r.lop.map(() => ({ M: [], K: [] }));
    for (const kj of ["M", "K"]) for (const p of r[kj]) for (const x of p[7]) per[x[0]]?.[kj].push([p[0], p[1], p[2], p[3], x[2]]);
    for (const liste of per) for (const kj of ["M", "K"]) liste[kj].sort((a, b) => a[4] - b[4]);
    r.lop.forEach((l, i) => alle.push({ sesong, l, liste: per[i] }));
  }
  alle.sort((a, b) => b.l.dato.localeCompare(a.l.dato));
  const alleLop = alle.map((x) => x.l);

  for (const { sesong, l, liste } of alle) {
    const info = {};
    const fil = lagret.get(l.id);
    if (fil?.status) {
      const tell = (kj, s) => fil.status[kj]?.[s] ?? 0;
      info.brutt = { M: tell("M", "DNF"), K: tell("K", "DNF") };
      info.disket = { M: tell("M", "DSQ"), K: tell("K", "DSQ") };
    }
    info.fakta = resultatfakta(l, liste);
    const gammel = naa - Date.parse(l.dato) > 21 * DOGN;

    // Vær
    const vk = l.id;
    let v = lager.vaer[vk];
    const vaerFerdig = v && (v.serie || (v.mangler && naa - Date.parse(v.hentet) < 30 * DOGN)) && (gammel || naa - Date.parse(v.hentet) < DOGN);
    if (nett && !vaerFerdig && nyeVaer < MAKS_VAER && naa - Date.parse(l.dato) > DOGN / 2) {
      nyeVaer++;
      try {
        const oppsett = Object.entries(steder).find(([n]) => !n.startsWith("_") && sidenavn(l.navn, l.dato).startsWith(n))?.[1];
        // Uten stedsnavn (Ski Classics) blir posisjonen for usikker, så da hoppes været over
        const punkter = oppsett?.punkter?.length ? oppsett.punkter : l.sted ? await punkterFor(l, null, vaerLager) : [];
        if (!punkter.length) v = { mangler: true, hentet: new Date(naa).toISOString() };
        else {
          const p = punkter[0];
          const ts = await timeserie(p, l.dato);
          v = { ...ts, sted: p.navn, start: oppsett?.start ?? STANDARD_START, hentet: new Date(naa).toISOString() };
        }
        lager.vaer[vk] = v;
      } catch (e) {
        logg(`Resultatvær for ${l.navn}: ${e.message}`);
      }
    }
    if (v?.serie?.length) {
      const vinner = liste.M[0]?.[4] ?? liste.K[0]?.[4] ?? 0;
      info.vaer = oppsummerVaer(v, { start: v.start, varighetTimer: vinner / 36_000, sted: v.sted });
      if (!info.vaer) delete info.vaer;
    }

    // Media
    let m = lager.media[l.id];
    const alder = naa - Date.parse(l.dato);
    const intervall = alder < MEDIA_HYPPIG_DAGER * DOGN ? MEDIA_HYPPIG_MS : DOGN / 2;
    // Ferdig når saken er hentet nylig nok, eller rennet er over tre uker gammelt og sjekket etter at det ble det
    const mediaFerdig = m && (gammel ? Date.parse(m.hentet) - Date.parse(l.dato) > 21 * DOGN || m.v === 2 : naa - Date.parse(m.hentet) < intervall && m.v === 2);
    if (nett && !mediaFerdig && nyeMedia < MAKS_MEDIA && alder > -DOGN && alder < 30 * DOGN) {
      nyeMedia++;
      try {
        const vinnere = [liste.M[0]?.[0], liste.K[0]?.[0]];
        m = { v: 2, saker: await mediesaker(l, { andre: andreStederFor(l, alleLop), vinnere, naa }), hentet: new Date(naa).toISOString() };
        lager.media[l.id] = m;
      } catch (e) {
        logg(`Resultatmedia for ${l.navn}: ${e.message}`);
      }
    }
    if (m?.saker?.length) info.media = m.saker.map(({ bilde, ...sak }) => sak);
    if (m?.hentet) info.mediaSjekket = m.hentet;

    if (!ut.has(sesong)) ut.set(sesong, {});
    ut.get(sesong)[l.id] = info;
  }
  return { info: ut, nyeVaer, nyeMedia };
}
