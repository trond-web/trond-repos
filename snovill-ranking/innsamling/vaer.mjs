// Værmelding for kommende renn: MET Norway (api.met.no, samme data som yr.no), lisens CC BY 4.0.
// Posisjon fra innsamling/vaer-steder.json (punkter langs løypa), ellers fra stedsnavnet:
// Kartverket (Norge) eller OpenStreetMap Nominatim (andre land). Alt caches i DATA/kommende/vaer-lager.json.
import { logg } from "./felles.mjs";

const AGENT = "snovill-ranking/1.0 (+https://snovill-ranking-production.up.railway.app)";
export const HORISONT_DAGER = 10; // MET gir prognose ca. 9–10 dager fram
const FART_KMT = 15; // omtrentlig fart midt i feltet, for når feltet passerer punktene
const STANDARD_START = "10:00";
const MISS_DAGER = 7; // stedsnavn uten treff prøves igjen etter en uke

const LAND = { NOR: "no", SWE: "se", FIN: "fi", SUI: "ch", CHE: "ch", ITA: "it", AUT: "at", GER: "de", DEU: "de", FRA: "fr", EST: "ee", CZE: "cz", USA: "us", CAN: "ca" };
const LANDNAVN = /^(switzerland|sveits|sweden|sverige|finland|norway|norge|italy|italia|austria|østerrike|germany|tyskland|france|frankrike|estonia|czechia|usa|canada)$/i;

// MET-symboler -> ikon og norsk tekst
const SYMBOL = [
  [/thunder/, "⛈️", "Torden"],
  [/heavysnow/, "❄️", "Kraftig snø"],
  [/lightsnow/, "🌨️", "Lett snø"],
  [/snow/, "🌨️", "Snø"],
  [/sleet/, "🌨️", "Sludd"],
  [/heavyrain/, "🌧️", "Kraftig regn"],
  [/lightrain/, "🌦️", "Lett regn"],
  [/rain/, "🌧️", "Regn"],
  [/fog/, "🌫️", "Tåke"],
  [/^cloudy/, "☁️", "Skyet"],
  [/partlycloudy/, "⛅", "Delvis skyet"],
  [/fair_night|clearsky_night/, "🌙", "Klarvær"],
  [/fair/, "🌤️", "Lettskyet"],
  [/clearsky/, "☀️", "Klarvær"],
];
export function symbolInfo(kode) {
  const s = SYMBOL.find(([r]) => r.test(kode ?? ""));
  return s ? { ikon: s[1], tekst: kode?.startsWith("fair") && s[2] === "Klarvær" ? "Lettskyet" : s[2] } : { ikon: "🌡️", tekst: "" };
}

// ---------- Tid ----------

function offsetMin(ms, tz) {
  const d = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(ms))
      .map((p) => [p.type, p.value]),
  );
  return (Date.UTC(d.year, d.month - 1, d.day, d.hour, d.minute) - ms) / 60000;
}

// "2026-12-30T12:00" i tidssonen tz -> ms (UTC)
export function lokalTilUtc(lokal, tz = "Europe/Oslo") {
  const gjetning = Date.parse(`${lokal}:00Z`);
  let ms = gjetning - offsetMin(gjetning, tz) * 60000;
  ms = gjetning - offsetMin(ms, tz) * 60000;
  return ms;
}

export const klokke = (ms, tz = "Europe/Oslo") =>
  new Intl.DateTimeFormat("nb-NO", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));

// ---------- Posisjon ----------

const avstandKm = (a, b) => {
  const r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

const STADION = /\s+(ski)?(stadion|stadium|arena|anlegg|senter|skisenter|langrennsarena)$/i;

// Kartverket: foretrekk anlegg og tettsteder framfor vann, fjell og gårder
const TYPE_RANG = { Idrettsanlegg: 0, Tettsted: 1, Tettbebyggelse: 1, By: 1, Bydel: 2, Grend: 2, Bygdelag: 3, Bygd: 3, Skiløype: 3, Turisthytte: 3, Alpinanlegg: 3 };

async function hentJson(url) {
  const svar = await fetch(url, { headers: { "User-Agent": AGENT, Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!svar.ok) throw new Error(`HTTP ${svar.status} ${url}`);
  return svar.json();
}

async function kartverket(navn) {
  const d = await hentJson(`https://ws.geonorge.no/stedsnavn/v1/navn?sok=${encodeURIComponent(navn)}&treffPerSide=10&utkoordsys=4258`);
  const treff = (d.navn ?? [])
    .map((n) => ({ navn: n.skrivemåte, type: n.navneobjekttype, lat: n.representasjonspunkt?.nord, lon: n.representasjonspunkt?.øst, rang: TYPE_RANG[n.navneobjekttype] ?? 5 }))
    .filter((n) => n.lat && n.lon && n.navn?.toLowerCase() === navn.toLowerCase() && !/i sjø|Sund|Fjord|Havbukt|Skjær|Holme|Øy$/.test(n.type ?? ""));
  treff.sort((a, b) => a.rang - b.rang);
  return treff[0] ?? null;
}

let sistNominatim = 0;
async function nominatim(navn, land) {
  const vent = 1100 - (Date.now() - sistNominatim); // maks 1 kall i sekundet
  if (vent > 0) await new Promise((r) => setTimeout(r, vent));
  sistNominatim = Date.now();
  const cc = LAND[land] ? `&countrycodes=${LAND[land]}` : "";
  const d = await hentJson(`https://nominatim.openstreetmap.org/search?format=json&limit=1${cc}&q=${encodeURIComponent(navn)}`);
  return d[0] ? { navn, type: d[0].addresstype ?? d[0].type, lat: Number(d[0].lat), lon: Number(d[0].lon), rang: d[0].addresstype === "village" || d[0].addresstype === "town" ? 1 : 2 } : null;
}

async function finnSted(navn, land, lager) {
  const nokkel = `${land ?? ""}|${navn.toLowerCase()}`;
  const lagret = lager.steder[nokkel];
  if (lagret && (lagret.treff || Date.now() - Date.parse(lagret.sjekket) < MISS_DAGER * 86_400_000)) return lagret.treff;
  let treff = null;
  try {
    treff = (land === "NOR" || !land ? await kartverket(navn) : null) ?? (await nominatim(navn, land));
  } catch (e) {
    logg(`Vær: fant ikke «${navn}»: ${e.message}`);
    return null;
  }
  lager.steder[nokkel] = { treff, sjekket: new Date().toISOString() };
  return treff;
}

// Punkter for rennet: fra vaer-steder.json, ellers fra stedsnavnet ("A – B" blir start og mål når det passer med distansen)
export async function punkterFor(l, oppsett, lager) {
  if (oppsett?.punkter?.length) return oppsett.punkter;
  const deler = (l.sted ?? "")
    .split(/\s*(?:,|–|—|\s-\s|-(?=[A-ZÆØÅ]))\s*/)
    .map((d) => d.trim())
    .filter((d) => d && !LANDNAVN.test(d));
  if (!deler.length) deler.push(l.navn.split(/\s+/)[0]); // uten sted: prøv første ord i navnet ("Brokke Skirace")
  const kandidater = [];
  if (deler.length > 1) {
    const hel = await finnSted((l.sted ?? "").replace(/,\s*[^,]+$/, (m) => (LANDNAVN.test(m.replace(/^,\s*/, "")) ? "" : m)), l.land, lager);
    if (hel) kandidater.push({ ...hel, del: -1 });
  }
  for (const [i, d] of deler.entries()) {
    // «Vaset stadion» -> «Vaset» når hele navnet ikke gir treff
    const t = (await finnSted(d, l.land, lager)) ?? (STADION.test(d) ? await finnSted(d.replace(STADION, "").trim(), l.land, lager) : null);
    if (t) kandidater.push({ ...t, del: i, delnavn: d });
  }
  if (!kandidater.length) return [];
  // Start og mål: første og siste del, når de ligger mer enn 8 km fra hverandre og ikke lenger enn distansen
  const forste = kandidater.find((k) => k.del === 0);
  const siste = kandidater.find((k) => k.del === deler.length - 1 && k.del > 0);
  if (forste && siste && forste.rang <= 3 && siste.rang <= 3) {
    const avst = avstandKm(forste, siste);
    if (avst > 8 && (!l.km || avst <= l.km)) {
      return [
        { navn: forste.delnavn, km: 0, lat: forste.lat, lon: forste.lon },
        { navn: siste.delnavn, km: l.km ?? Math.round(avst), lat: siste.lat, lon: siste.lon },
      ];
    }
  }
  kandidater.sort((a, b) => a.rang - b.rang || a.del - b.del);
  const b = kandidater[0];
  return [{ navn: b.delnavn ?? deler[0], km: 0, lat: b.lat, lon: b.lon }];
}

// ---------- Prognose ----------

async function prognose(p, lager) {
  const lat = p.lat.toFixed(3);
  const lon = p.lon.toFixed(3);
  const nokkel = `${lat},${lon}`;
  const lagret = lager.met[nokkel];
  if (lagret && Date.now() < Date.parse(lagret.utloper)) return lagret.serie;
  const headers = { "User-Agent": AGENT };
  if (lagret?.endret) headers["If-Modified-Since"] = lagret.endret;
  const svar = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, { headers, signal: AbortSignal.timeout(20_000) });
  if (svar.status === 304 && lagret) {
    lagret.utloper = new Date(Date.parse(svar.headers.get("expires") ?? "") || Date.now() + 3_600_000).toISOString();
    return lagret.serie;
  }
  if (!svar.ok) throw new Error(`MET HTTP ${svar.status}`);
  const d = await svar.json();
  const serie = (d.properties?.timeseries ?? []).map((t) => {
    const n1 = t.data.next_1_hours;
    const n6 = t.data.next_6_hours;
    const i = t.data.instant.details;
    return {
      t: t.time,
      temp: i.air_temperature,
      vind: i.wind_speed,
      retning: i.wind_from_direction,
      symbol: n1?.summary?.symbol_code ?? n6?.summary?.symbol_code ?? null,
      nedbor: n1 ? n1.details?.precipitation_amount : n6 ? Math.round((n6.details?.precipitation_amount / 6) * 10) / 10 : null,
      timer: n1 ? 1 : 6,
    };
  });
  lager.met[nokkel] = {
    serie,
    utloper: new Date(Date.parse(svar.headers.get("expires") ?? "") || Date.now() + 3_600_000).toISOString(),
    endret: svar.headers.get("last-modified"),
    oppdatert: d.properties?.meta?.updated_at ?? null,
  };
  return serie;
}

// Nærmeste prognosetidspunkt (innen 3 timer)
function naermest(serie, ms) {
  let best = null;
  for (const s of serie) {
    const diff = Math.abs(Date.parse(s.t) - ms);
    if (diff <= 3 * 3_600_000 && (!best || diff < best.diff)) best = { ...s, diff };
  }
  return best;
}

// Grovt smøretips ut fra temperatur og nedbør ved start
export function foretips(temp, nedbor, symbol) {
  if (temp == null) return null;
  const sno = /snow|sleet/.test(symbol ?? "") && (nedbor ?? 0) > 0;
  if (temp >= 1) return "Plussgrader: klisterføre i klassisk, og vått og tregt føre.";
  if (temp > -2) return sno ? "Nysnø rundt null: det vanskeligste smøreføret." : "Rundt null: fuktig føre, ofte klister eller klisterklister.";
  if (temp > -8) return sno ? "Nysnø og lette minusgrader: blå eller lilla festevoks." : "Lette minusgrader: blå eller lilla festevoks.";
  if (temp > -15) return "Kaldt: blå eller grønn festevoks, og hard snø.";
  return "Svært kaldt: grønn voks, tregt føre og kald luft å puste inn.";
}

// Legger l.vaer på hvert renn innen horisonten. nett = false bruker bare lagrede prognoser.
export async function leggTilVaer(lop, { lager, steder = {}, nett = true, naa = Date.now() }) {
  lager.steder ??= {};
  lager.met ??= {};
  let hentet = 0;
  for (const l of lop) {
    const oppsett = Object.entries(steder).find(([n]) => !n.startsWith("_") && l.side?.startsWith(n))?.[1];
    const tz = l.tidssone || "Europe/Oslo";
    const startLokal = l.start ?? `${l.dato}T${oppsett?.start ?? STANDARD_START}`;
    const startMs = lokalTilUtc(startLokal, tz);
    if (startMs - naa > HORISONT_DAGER * 86_400_000 || startMs < naa - 12 * 3_600_000) continue;
    try {
      const punkter = nett ? await punkterFor(l, oppsett, lager) : (oppsett?.punkter ?? []);
      if (!punkter.length) continue;
      const ut = [];
      for (const p of punkter) {
        const serie = nett ? await prognose(p, lager) : (lager.met[`${p.lat.toFixed(3)},${p.lon.toFixed(3)}`]?.serie ?? []);
        hentet++;
        const ms = startMs + ((p.km ?? 0) / FART_KMT) * 3_600_000;
        const v = naermest(serie, ms);
        if (!v) continue;
        ut.push({ navn: p.navn, km: p.km ?? 0, klokke: klokke(ms, tz), temp: v.temp, vind: v.vind, retning: v.retning, symbol: v.symbol, ...symbolInfo(v.symbol), nedbor: v.nedbor, presisjon: v.timer });
      }
      if (!ut.length) continue;
      // Time for time ved start (fra en time før start og fire timer framover)
      const startserie = nett ? await prognose(punkter[0], lager) : (lager.met[`${punkter[0].lat.toFixed(3)},${punkter[0].lon.toFixed(3)}`]?.serie ?? []);
      const timer = startserie
        .filter((s) => s.timer === 1 && Date.parse(s.t) >= startMs - 3_600_000 && Date.parse(s.t) <= startMs + 4 * 3_600_000)
        .map((s) => ({ klokke: klokke(Date.parse(s.t), tz), temp: s.temp, vind: s.vind, symbol: s.symbol, ...symbolInfo(s.symbol), nedbor: s.nedbor }));
      const met = lager.met[`${punkter[0].lat.toFixed(3)},${punkter[0].lon.toFixed(3)}`];
      l.vaer = {
        start: klokke(startMs, tz),
        startAnslatt: !l.start && !oppsett?.start,
        punkter: ut,
        timer,
        tips: foretips(ut[0].temp, ut[0].nedbor, ut[0].symbol),
        oppdatert: met?.oppdatert ?? null,
        kilde: "MET Norway",
      };
    } catch (e) {
      logg(`Vær for ${l.navn}: ${e.message}`);
    }
  }
  return hentet;
}
