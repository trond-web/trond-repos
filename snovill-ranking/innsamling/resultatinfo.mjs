// Oppsummering av avsluttede renn (resultatsidene): antall i mål og brutte, været under rennet,
// fakta om resultatene og saker i media med bilde. Skrives til data/lopinfo-<sesong>.json.
// Været er fra Open-Meteo (historiske modelldata), saker og bilder fra Bing Nyheter og artiklenes forsidebilde (og:image).
// Alt mellomlagres i DATA/resultat-lager.json; vær og saker for renn som er over tre uker gamle hentes ikke på nytt.
import { avkodHtml, logg, NETTLESER } from "./felles.mjs";
import { punkterFor } from "./vaer.mjs";
import { sokeord, treffer } from "./omtale.mjs";
import { sidenavn } from "./kommende.mjs";

const DOGN = 86_400_000;
const STANDARD_START = "10:00";
const MAKS_VAER = 60; // nye værsøk per kjøring (resten tas neste gang)
const MAKS_MEDIA = 40;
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

// ---------- I media (Bing Nyheter) med bilde fra artikkelen ----------

const MARKED = { NOR: "nb-NO", SWE: "sv-SE", FIN: "fi-FI", ITA: "it-IT", AUT: "de-AT", SUI: "de-CH", GER: "de-DE", FRA: "fr-FR", USA: "en-US", CAN: "en-CA", AUS: "en-AU" };
const vask = (s) => avkodHtml(String(s ?? "").replace(/<!\[CDATA\[|\]\]>/g, "")).trim();

// Saker fra rett før rennet til tre uker etter, som nevner rennet i tittelen
export function lesBing(xml, ord, dato) {
  const d0 = Date.parse(dato);
  const ut = [];
  for (const [, it] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const tittel = vask(it.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
    const lenke = vask(it.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
    const kilde = vask(it.match(/<News:Source>([\s\S]*?)<\/News:Source>/i)?.[1]).replace(/ on MSN$/, "") || null;
    const tid = Date.parse(vask(it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]));
    let url = lenke;
    try {
      url = new URL(lenke).searchParams.get("url") || lenke; // Bing sender via apiclick.aspx?url=…
    } catch {}
    if (!tittel || !/^https:\/\//.test(url) || !tid || tid < d0 - 2 * DOGN || tid > d0 + 21 * DOGN) continue;
    if (!treffer(tittel, ord)) continue;
    if (/sykkel|terrengløp|startlist/i.test(tittel) || /amazon|^msn$/i.test(kilde ?? "")) continue;
    ut.push({ tittel, kilde, lenke: url, dato: new Date(tid).toISOString() });
  }
  const sett = new Set();
  return ut.filter((s) => !sett.has(s.tittel.toLowerCase()) && sett.add(s.tittel.toLowerCase())).slice(0, 5);
}

// Artikkelens forsidebilde (og:image). Logoer og standardbilder hoppes over.
export function lesForsidebilde(html, base) {
  const meta = (navn) =>
    html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${navn}["'][^>]*content=["']([^"']+)["']`, "i"))?.[1] ??
    html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${navn}["']`, "i"))?.[1];
  const src = meta("og:image") ?? meta("twitter:image");
  if (!src) return null;
  let url;
  try {
    url = new URL(avkodHtml(src), base).href;
  } catch {
    return null;
  }
  if (!url.startsWith("https://") || /logo|default|placeholder|fallback|favicon|share-image|og-default/i.test(url)) return null;
  return url;
}

async function forsidebilde(url) {
  try {
    const svar = await fetch(url, { headers: { "User-Agent": NETTLESER, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(12_000) });
    if (!svar.ok) return null;
    const html = (await svar.text()).slice(0, 400_000);
    return lesForsidebilde(html, svar.url || url);
  } catch {
    return null;
  }
}

async function mediesaker(l) {
  const ord = sokeord(l.navn);
  if (!ord.length) return [];
  const q = ord.map((o) => `"${o}"`).join(" ");
  const mkt = MARKED[l.land] ?? "nb-NO";
  const svar = await fetch(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setmkt=${mkt}&count=50`, {
    headers: { "User-Agent": NETTLESER },
    signal: AbortSignal.timeout(20_000),
  });
  if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
  const saker = lesBing(await svar.text(), ord, l.dato);
  for (const s of saker.slice(0, 4)) s.bilde = await forsidebilde(s.lenke);
  return saker;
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
    const mediaFerdig = m && (gammel ? true : naa - Date.parse(m.hentet) < DOGN / 2);
    if (nett && !mediaFerdig && nyeMedia < MAKS_MEDIA && naa - Date.parse(l.dato) > -DOGN) {
      nyeMedia++;
      try {
        m = { saker: await mediesaker(l), hentet: new Date(naa).toISOString() };
        lager.media[l.id] = m;
      } catch (e) {
        logg(`Resultatmedia for ${l.navn}: ${e.message}`);
      }
    }
    if (m?.saker?.length) info.media = m.saker;

    if (!ut.has(sesong)) ut.set(sesong, {});
    ut.get(sesong)[l.id] = info;
  }
  return { info: ut, nyeVaer, nyeMedia };
}
