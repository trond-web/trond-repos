// Snødybde for kommende renn.
// Norge: NVE seNorge (gts.nve.no), modellert snødybde på 1 km-rutenett, med prognose ca. 9 dager fram.
// Andre land: Open-Meteo (modell), når det svarer. Mellomlagres per punkt og døgn i DATA/kommende/sno-lager.json.
import { logg } from "./felles.mjs";
import { punkterFor } from "./vaer.mjs";

const AGENT = "snovill-ranking/1.0 (+https://snovill-ranking-production.up.railway.app)";
const DAG = 86_400_000;

// WGS84 -> UTM sone 33N (EUREF89/UTM33, som NVE bruker)
export function tilUtm33(lat, lon) {
  const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, lon0 = (15 * Math.PI) / 180;
  const e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  const φ = (lat * Math.PI) / 180, λ = (lon * Math.PI) / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2);
  const T = Math.tan(φ) ** 2, C = ep2 * Math.cos(φ) ** 2, A = Math.cos(φ) * (λ - lon0);
  const M = a * ((1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * φ - ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * φ) + ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * φ) - ((35 * e2 ** 3) / 3072) * Math.sin(6 * φ));
  const x = k0 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5) / 120) + 500000;
  const y = k0 * (M + N * Math.tan(φ) * (A ** 2 / 2 + ((5 - T + 9 * C + 4 * C ** 2) * A ** 4) / 24 + ((61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6) / 720));
  return { x: Math.round(x), y: Math.round(y) };
}

const dagStr = (ms) => new Date(ms).toISOString().slice(0, 10);
const nveDato = (d) => d; // NVE tar ÅÅÅÅ-MM-DD

// Serie { "ÅÅÅÅ-MM-DD": cm } fra 7 dager siden til så langt prognosen rekker
async function nveSerie(p, iDag) {
  const { x, y } = tilUtm33(p.lat, p.lon);
  const fra = dagStr(Date.parse(iDag) - 7 * DAG);
  const til = dagStr(Date.parse(iDag) + 10 * DAG);
  const hent = async (tema, runde = (v) => Math.round(v)) => {
    const svar = await fetch(`https://gts.nve.no/api/GridTimeSeries/${x}/${y}/${nveDato(fra)}/${nveDato(til)}/${tema}.json`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(20_000) });
    if (!svar.ok) throw new Error(`NVE HTTP ${svar.status}`);
    const d = await svar.json();
    const ut = {};
    (d.Data ?? []).forEach((v, i) => {
      if (v != null && v !== d.NoDataValue) ut[dagStr(Date.parse(fra) + i * DAG)] = runde(v);
    });
    return { ut, hoyde: d.Altitude ?? null };
  };
  const sd = await hent("sd");
  // Til smøretipsene: døgntemperatur (°C), nysnødybde (cm) og snøtilstand (% fritt vann i snøen)
  const en = (v) => Math.round(v * 10) / 10;
  const [tm, nysno, vann] = await Promise.all([hent("tm", en), hent("sdfsw", en), hent("lwc", en)].map((p) => p.then((r) => r.ut).catch(() => null)));
  return { serie: sd.ut, tm, nysno, vann, hoyde: sd.hoyde, kilde: "NVE seNorge" };
}

async function openMeteoSerie(p) {
  const svar = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(3)}&longitude=${p.lon.toFixed(3)}&daily=snow_depth_max,temperature_2m_mean,snowfall_sum&past_days=7&forecast_days=16&timezone=UTC`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(20_000) });
  if (!svar.ok) throw new Error(`Open-Meteo HTTP ${svar.status}`);
  const d = await svar.json();
  const ut = {}, tm = {}, nysno = {};
  (d.daily?.time ?? []).forEach((t, i) => {
    const m = d.daily.snow_depth_max?.[i];
    if (m != null) ut[t] = Math.round(m * 100);
    if (d.daily.temperature_2m_mean?.[i] != null) tm[t] = d.daily.temperature_2m_mean[i];
    if (d.daily.snowfall_sum?.[i] != null) nysno[t] = d.daily.snowfall_sum[i];
  });
  return { serie: ut, tm, nysno, vann: null, hoyde: d.elevation ?? null, kilde: "Open-Meteo" };
}

// Snøhistorikken fram til renndagen, til smøretipsene: nysnø siste tre døgn, døgn siden nysnø,
// om det har vært mildt (over null eller våt snø) siste uke, og om snøen er våt på renndagen
export function snohistorikk(s, dato) {
  if (!s?.tm || !dato) return null;
  const dag = (n) => dagStr(Date.parse(dato) - n * DAG);
  if (s.tm[dato] == null) return null;
  let nysno3 = 0, sidenNysno = null, mild = false;
  for (let n = 0; n <= 7; n++) {
    const ny = s.nysno?.[dag(n)] ?? 0;
    if (n <= 2) nysno3 += ny;
    if (sidenNysno == null && ny >= 1) sidenNysno = n;
    if (n >= 1 && ((s.tm[dag(n)] ?? -99) > 0.5 || (s.vann?.[dag(n)] ?? 0) > 0)) mild = true;
  }
  return { tm: s.tm[dato], nysno3: Math.round(nysno3 * 10) / 10, sidenNysno, mild, vatRenndag: (s.vann?.[dato] ?? 0) > 0 };
}

// Legger l.sno på kommende renn: { idag, uke (endring siste 7 dager), renndag (prognose), punkter, hoyde, kilde }
export async function leggTilSno(lop, { lager, vaerLager, steder = {}, iDag, nett = true }) {
  lager.punkter ??= {};
  let hentet = 0;
  for (const l of lop) {
    try {
      const oppsett = Object.entries(steder).find(([n]) => !n.startsWith("_") && l.side?.startsWith(n))?.[1];
      const punkter = nett ? await punkterFor(l, oppsett, vaerLager) : (oppsett?.punkter ?? []);
      if (!punkter.length) continue;
      const norsk = (l.land ?? "NOR") === "NOR";
      const ut = [];
      for (const p of punkter) {
        const nokkel = `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`;
        let s = lager.punkter[nokkel];
        if (nett && (s?.dag !== iDag || !("tm" in s))) {
          try {
            // NVE dekker fastlandet; utenfor (f.eks. Svalbard) brukes Open-Meteo
            s = { dag: iDag, ...(norsk ? await nveSerie(p, iDag).catch(() => openMeteoSerie(p)) : await openMeteoSerie(p)) };
            lager.punkter[nokkel] = s;
            hentet++;
          } catch (e) {
            if (!s) logg(`Snødybde for ${l.navn} (${p.navn}): ${e.message}`);
          }
        }
        if (!s?.serie) continue;
        const idag = s.serie[iDag] ?? null;
        const forUke = s.serie[dagStr(Date.parse(iDag) - 7 * DAG)] ?? null;
        ut.push({ navn: p.navn, km: p.km ?? 0, idag, uke: idag != null && forUke != null ? idag - forUke : null, renndag: s.serie[l.dato] ?? null, hoyde: s.hoyde, kilde: s.kilde, fore: snohistorikk(s, l.dato) });
      }
      const forste = ut.find((u) => u.idag != null);
      if (!forste) continue;
      l.sno = { idag: forste.idag, uke: forste.uke, renndag: forste.renndag, sted: forste.navn, hoyde: forste.hoyde, kilde: forste.kilde, punkter: ut.length > 1 ? ut.map(({ fore, ...u }) => u) : [] };
      if (forste.fore) l.sno.fore = forste.fore;
    } catch (e) {
      logg(`Snødybde for ${l.navn}: ${e.message}`);
    }
  }
  // Punkter som ikke er brukt på en måned, ryddes bort
  for (const [k, v] of Object.entries(lager.punkter)) if (Date.parse(iDag) - Date.parse(v.dag) > 30 * DAG) delete lager.punkter[k];
  return hentet;
}
