// EQ Timing (live.eqtiming.com): de fleste norske turrenn og mange svenske langløp.
// Åpent JSON-API: /api/Events (søk), /api/Event/{id} (etapper), /api/Result/Gender/{id}/{etappe}/{male|female}
import { hent, penNavn, logg } from "../felles.mjs";

const API = "https://live.eqtiming.com/api";
// Langrenn, Turrenn, Längdskidor m.fl. (barn av "Cross Country Skiing" i EQ)
const SPORT_IDER = "2,138,258,267,276,377,419,277";

// Arrangementer som ikke er turrenn/langløp (karuseller, KM, ungdomsrenn, testarrangement osv.)
const IKKE_LANGLOP =
  /kopi|kopia|\btest|avlyst|påmelding|karusell|cuprenn|\bcup\b|backyard|terrengløp|rulleski|u\/tid|ute?n tid|utan tid|ingen tid|\bkm\b|\bnm\b|\bnnm\b|\bsm\b|mesterskap|mästerskap|klubbrenn|showrenn|\bdm\b|famil|fortropp|ungdom|barnas|barn |trenings|hodelykt|lysløype|kveldsrenn|onsdagsrenn|sprint|stafett|naborunden|skicross|langrennscross|spark|motbakke|uphill|bakkeløp/i;
// For etappenavn gjelder det samme, unntatt KM/NM (ellers faller "Turrenn 30 km" bort)
const IKKE_ETAPPE = new RegExp(IKKE_LANGLOP.source.replace("|\\bkm\\b|\\bnm\\b", ""), "i");
// Ordinære langrenn (krets-, sone- og landsrenn) har intervallstart. Turrenn på samme nivå
// med fellesstart (f.eks. HovdenTour) tas med.
const IKKE_NIVA = new Set(["Kretsrenn", "Sonerenn", "Landsrenn", "Klubbrenn", "Nasjonalt"]);
const STARTTYPER = new Set(["mass", "interval"]); // ikke sprintheat, stafett eller jaktstart

export const MIN_KM = 10;
// Uten registrert distanse regnes klassen som langløp når vinneren brukte minst så lenge
const MIN_VINNERTID_TIDELER = 25 * 60 * 10;

function kmFraNavn(navn) {
  const m = String(navn).match(/(\d+(?:[.,]\d+)?)\s*km/i);
  return m ? Number(m[1].replace(",", ".")) : 0;
}

// Svensk skikk: "Epic 55", "Classic 50", "Lofsdalen 18" (brukes bare når distansen ellers mangler)
function tallSist(navn) {
  const m = String(navn).trim().match(/\s(\d{2,3})$/);
  return m && Number(m[1]) >= 10 && Number(m[1]) <= 150 ? Number(m[1]) : 0;
}

export async function finnArrangementer({ fra, til }) {
  const url = `${API}/Events?dateFrom=${fra}&dateTo=${til}&sportIds=${SPORT_IDER}&take=5000`;
  const liste = (await hent(url)) ?? [];
  return liste
    .filter((e) => e.Meta?.GotResults)
    .filter((e) => !IKKE_LANGLOP.test(e.Name))
    // Mai–oktober er det rulleski og løping, ikke skiløp
    .filter((e) => {
      const mnd = Number(e.Date.slice(5, 7));
      return mnd < 5 || mnd > 10;
    })
    .map((e) => ({
      eqId: e.Id,
      navn: e.Name.trim(),
      dato: e.Date.slice(0, 10),
      land: e.City?.Country?.Ioc ?? e.Organization?.Country?.Ioc ?? null,
      sted: e.City?.Name ?? null,
      fis: /FIS/i.test(e.Sportlevel?.Name ?? ""),
      niva: e.Sportlevel?.Name ?? "",
    }));
}

// Finner etappene (distansene) i et arrangement som er lange nok til å regnes som langløp.
export async function langeEtapper(arr) {
  const ev = await hent(`${API}/Event/${arr.eqId}`);
  if (!ev?.Etapper) return [];
  const stasjoner = Object.values(ev.StasjonsOppsett ?? {});
  const ut = [];
  for (const e of Object.values(ev.Etapper)) {
    if (e.VirtuellType !== 0 || e.Seksjon || e.GjemFraLive) continue;
    if (e.Type && !STARTTYPER.has(e.Type)) continue;
    if (e.Type === "interval" && IKKE_NIVA.has(arr.niva)) continue;
    if (IKKE_ETAPPE.test(e.Navn ?? "")) continue;
    // Distansen i klassenavnet ("Mosjon 32 km") går foran det arrangøren har registrert
    let km = kmFraNavn(e.Navn) || Number(e.Km) || tallSist(e.Navn) || 0;
    if (km > 150) km = kmFraNavn(arr.navn); // feilregistrert distanse (f.eks. 3000)
    if (!km) {
      const maks = Math.max(0, ...stasjoner.filter((s) => s.EtappeUID === e.UID).map((s) => Number(s.Km) || 0));
      km = maks || kmFraNavn(arr.navn);
    }
    if (km && km < MIN_KM) continue;
    // km = null: ukjent distanse, avgjøres av vinnertiden når resultatene er hentet
    // Første start (lokal tid i arrangementets tidssone), til værmeldingen for kommende renn
    const forsteStart = /T\d{2}:\d{2}/.test(e.ForsteStart ?? "") && !/T00:00/.test(e.ForsteStart) ? e.ForsteStart.slice(0, 16) : null;
    const nettside = /^https?:\/\/[^\s]+\.[a-z]{2,}/i.test(ev.Url ?? "") ? ev.Url.trim() : null;
    ut.push({ etappeId: e.UID, etappeNavn: (e.Navn ?? "").trim(), km: km || null, forsteStart, tidssone: ev.TidsSone || null, nettside, arrangor: (ev.Arrangor ?? "").trim() || null });
  }
  // Distanser under 20 km tas med bare når arrangementet eller klassen heter noe som sier turrenn
  // (maraton, loppet, rundt, trim, mosjon …). Da tas alle klassene på samme distanse med, så konkurranse-
  // og mosjonsklassen havner i samme liste. Ordinære langrenn på 10–15 km holdes utenfor.
  const korteKm = new Set(ut.filter((e) => e.km && e.km < LANG_KM && erKortTurrenn(arr, e)).map((e) => e.km));
  return ut.filter((e) => !e.km || e.km >= LANG_KM || (korteKm.has(e.km) && !IKKE_KORT.test(e.etappeNavn ?? "")));
}

export const LANG_KM = 20;
const TURRENN_ORD = /maraton|marathon|loppet|løpet|rundt|runt|turrenn|trim|mosjon|motion|epic|classic|skirace|hematt|marsj|fifteen|låmi|vinn en bil|marcialonga|ski classics/i;
// Korte klasser må ha minst så mange i mål (ordinære langrenn har ofte små felt)
export const MIN_I_MAL_KORT = 15;
const IKKE_KORT = /cup|krets|sone|skistemn|tour de|pinglan|natrudstil|klubb|landsrenn|kvalifiser|junior|\b\d{1,2} ?[-–] ?\d{1,2} ?år/i;
export function erKortTurrenn(arr, e) {
  if (IKKE_NIVA.has(arr.niva) || IKKE_KORT.test(arr.navn) || IKKE_KORT.test(e.etappeNavn ?? "")) return false;
  return TURRENN_ORD.test(arr.navn) || TURRENN_ORD.test(e.etappeNavn ?? "");
}

function rad(item) {
  const d = item.Deltaker ?? {};
  const u = d.Utover ?? {};
  const lisens = Object.values(d.Lisens ?? {});
  const kode = (type) => lisens.find((l) => l.Type === type)?.Kode ?? null;
  const navn = penNavn(`${u.Fornavn ?? ""} ${u.Etternavn ?? ""}`);
  const klubb = (d.Klubbnavn || u.Klubb?.Navn || "").trim();
  // Klasser uten rangering har en plassholder i RangeringsTid; da brukes den faktiske tiden
  const DOGN = 86_400_000;
  const ms = [item.RangeringsTid, item.AkkumulertTidNetto, item.AkkumulertTid].find((t) => t > 0 && t < DOGN) ?? 0;
  const tid = Math.round(ms / 100); // ms -> tideler
  return [navn, klubb, u.Land?.IOC ?? null, tid, u.Aar || null, u.UID || null, kode("FISCODE"), kode("NIF PERSONID")];
}

async function kjonnsliste(eqId, etappeId, kjonn) {
  const data = await hent(`${API}/Result/Gender/${eqId}/${etappeId}/${kjonn}?count=20000`);
  const items = data?.Items ?? [];
  // Antall per status (DNF = brøt, DNS = startet ikke, DSQ = disket), til oppsummeringen av rennet
  const status = {};
  for (const i of items) if (i.StatusTekst && i.StatusTekst !== "TIME") status[i.StatusTekst] = (status[i.StatusTekst] ?? 0) + 1;
  const rader = items
    .filter((i) => i.StatusTekst === "TIME")
    .map(rad)
    .filter((r) => r[0] && r[3] > 0)
    .sort((a, b) => a[3] - b[3]);
  return { rader, status };
}

// Klasser uten kjent distanse tas med når vinneren (herrer, ellers damer) brukte minst 50 minutter.
export function langNok(etappe, res) {
  if (etappe.km && etappe.km < LANG_KM) return res.M.length + res.K.length >= MIN_I_MAL_KORT;
  if (etappe.km) return true;
  const vinner = res.M[0]?.[3] ?? res.K[0]?.[3] ?? 0;
  return vinner >= MIN_VINNERTID_TIDELER;
}

export async function hentResultater(arr, etappe) {
  const [M, K] = [await kjonnsliste(arr.eqId, etappe.etappeId, "male"), await kjonnsliste(arr.eqId, etappe.etappeId, "female")];
  return { M: M.rader, K: K.rader, status: { M: M.status, K: K.status } };
}

// Alle langløp fra EQ i perioden, som løpsbeskrivelser (uten resultater).
export async function finnLop(periode) {
  const arrangementer = await finnArrangementer(periode);
  logg(`EQ Timing: ${arrangementer.length} aktuelle arrangementer med resultater`);
  return arrangementer;
}

export function lopId(arr, etappe) {
  return `eq-${arr.eqId}-${etappe.etappeId}`;
}

export function lopUrl(arr) {
  return `https://live.eqtiming.com/${arr.eqId}#result`;
}

export function lopNavn(arr, etappe, antallEtapper) {
  const grunn = arr.navn.replace(/\s*[-–]\s*\d{4}-\d{2}-\d{2}\s*$/, "").trim();
  if (antallEtapper <= 1) return grunn;
  return `${grunn} – ${etappe.etappeNavn || (etappe.km ? `${etappe.km} km` : "")}`.replace(/ – $/, "");
}

// ---------- Kommende renn og påmeldte ----------

// Arrangementer fram i tid som har påmeldte.
export async function finnKommende({ fra, til }) {
  const url = `${API}/Events?dateFrom=${fra}&dateTo=${til}&sportIds=${SPORT_IDER}&take=5000`;
  const liste = (await hent(url)) ?? [];
  return liste
    .filter((e) => e.Meta?.GotContestants && !e.Meta?.GotResults)
    .filter((e) => !IKKE_LANGLOP.test(e.Name))
    .filter((e) => {
      const mnd = Number(e.Date.slice(5, 7));
      return mnd < 5 || mnd > 10;
    })
    .map((e) => ({
      eqId: e.Id,
      navn: e.Name.trim(),
      dato: e.Date.slice(0, 10),
      land: e.City?.Country?.Ioc ?? e.Organization?.Country?.Ioc ?? null,
      sted: e.City?.Name ?? null,
      fis: /FIS/i.test(e.Sportlevel?.Name ?? ""),
      niva: e.Sportlevel?.Name ?? "",
      pamelding: e.Signup?.Active ? e.Signup?.ExternalUrl || `https://signup.eqtiming.com/?Event=${e.Id}` : null,
    }));
}

const UGYLDIG_STATUS = /avmeld|strøk|stryk|slett|kansell|ikke møtt|dns/i;

// Påmeldte per lang etappe: { etappeId: { M: [...], K: [...] } }, rader som i resultatene men uten tid.
// etapper: ferdig hentede lange etapper (langeEtapper), så de ikke må hentes på nytt hver gang.
export async function hentPameldte(arr, etapper = null) {
  etapper ??= await langeEtapper(arr);
  if (etapper.length === 0) return [];
  const data = await hent(`${API}/Contestants/${arr.eqId}`);
  const deltakere = Array.isArray(data) ? data : Object.values(data ?? {});
  const perEtappe = new Map(etapper.map((e) => [e.etappeId, { ...e, M: [], K: [] }]));
  for (const d of deltakere) {
    if (d.Status && (d.Status.Visible === false || UGYLDIG_STATUS.test(d.Status.Navn ?? ""))) continue;
    const u = d.Utover ?? {};
    const kjonn = u.Kjonn === "m" ? "M" : u.Kjonn === "f" || u.Kjonn === "k" ? "K" : null;
    if (!kjonn) continue;
    const lisens = Object.values(d.Lisens ?? {});
    const kode = (type) => lisens.find((l) => l.Type === type)?.Kode ?? null;
    const rad = [penNavn(`${u.Fornavn ?? ""} ${u.Etternavn ?? ""}`), (d.Klubbnavn || u.Klubb?.Navn || "").trim(), u.Land?.IOC ?? null, 0, u.Aar || null, u.UID || null, kode("FISCODE"), kode("NIF PERSONID"), (d.Klasse?.Navn ?? "").trim() || null];
    if (!rad[0]) continue;
    for (const ed of Object.values(d.EtappeDeltaker ?? {})) {
      const et = perEtappe.get(ed.Etappe?.UID);
      if (et) et[kjonn].push(rad);
    }
  }
  return [...perEtappe.values()].filter((e) => e.M.length + e.K.length > 0);
}
