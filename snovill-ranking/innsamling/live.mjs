// Live-resultater fra EQ Timing for renn som pågår. Serveren (server.mjs) henter hvert minutt, men bare for
// EQ-renn der vi er mellom litt før start og forventet slutt. Appen viser stillingen på forsiden og sammenligner
// den med prognosen (rankingen før start).
//
// Hver rad i EQ sin resultatliste har siste passering (mellomtid eller mål) med km, akkumulert tid og status.
// Stillingen regnes som: lengst kommet først, så raskest tid ved den passeringen.

import { lokalTid } from "./prognose.mjs";

const API = "https://live.eqtiming.com/api";
export const FOR_START_MIN = 15; // vises fra et kvarter før start
const MAKS_RADER = 3000;

// "YYYY-MM-DDTHH:MM" pluss minutter (regnet som lokal klokketid, uten sommertidsskifte)
function leggTil(lokal, minutter) {
  const d = new Date(`${lokal}:00Z`);
  return new Date(d.getTime() + minutter * 60_000).toISOString().slice(0, 16);
}

// Hvor lenge rennet antas å vare: omtrent 10 km/t for de siste, minst 2 og høyst 9 timer, pluss en halvtime
export function varighetMin(km) {
  return Math.round(Math.min(9 * 60, Math.max(120, ((km || 30) / 10) * 60)) + 30);
}

// Renn fra kommende.json som pågår nå (eller starter om litt), med EQ-tidtaking
export function aktiveRenn(kommende, naa = new Date()) {
  return (kommende?.lop ?? []).filter((l) => {
    if (!/^eq-\d+-\d+$/.test(l.id) || !l.start || l.datoAnslatt) return false;
    const lokal = lokalTid(naa, l.tidssone ?? "Europe/Oslo");
    return lokal >= leggTil(l.start, -FOR_START_MIN) && lokal <= leggTil(l.start, varighetMin(l.km));
  });
}

// Navn skrevet med store bokstaver hos EQ (f.eks. «Runar Skaug MATHISEN») får vanlig skrivemåte
export function penNavn(navn) {
  return String(navn ?? "").replace(/\p{Lu}{2,}(?:['’]\p{Lu}+)?/gu, (ord) => ord.charAt(0) + ord.slice(1).toLowerCase());
}

// Én rad fra EQ: [navn, klubb, nasjon, født, km, tid (ms), passering, i mål (1/0), klasse, mellomtider] eller null (ikke startet)
export function liveRad(i) {
  const u = i.Deltaker?.Utover ?? {};
  const navn = penNavn((u.NavnFormatert || `${u.Fornavn ?? ""} ${u.Etternavn ?? ""}`).trim());
  const tid = i.AkkumulertTid || i.RangeringsTid || 0;
  const st = i.StasjonsOppsett ?? {};
  if (!navn || !(tid > 0) || i.StatusTekst !== "TIME") return null;
  const km = Number(st.Km) || 0;
  const maal = st.Er_stopp || /^m[aå]l$|finish/i.test(st.Navn ?? st.Stasjon?.Navn ?? "") ? 1 : 0;
  return [navn, i.Deltaker?.Klubbnavn || u.Klubbnavn || "", u.Land?.IOC || u.Land?.ISO3 || "", u.Aar || null, km, tid, st.Navn || st.Stasjon?.Navn || "", maal, i.Deltaker?.Klasse?.Navn || "", i.__mellom ?? []];
}

// Stillingen for ett kjønn fra EQ sine rader. tilTid: bare passeringer til og med dette tidspunktet (for testing).
export function byggStilling(items, { tilTid = null } = {}) {
  const rader = [];
  const status = {};
  for (const i of items) {
    if (i.StatusTekst && i.StatusTekst !== "TIME") status[i.StatusTekst] = (status[i.StatusTekst] ?? 0) + 1;
    if (tilTid && i.PasseringsTid && i.PasseringsTid.slice(0, 19) > tilTid) continue;
    const r = liveRad(i);
    if (r) rader.push(r);
  }
  rader.sort((a, b) => b[4] - a[4] || a[5] - b[5]);
  return { rader: rader.slice(0, MAKS_RADER), iMal: rader.filter((r) => r[7]).length, underveis: rader.filter((r) => !r[7]).length, status };
}

async function hentJson(url) {
  const svar = await fetch(url, { signal: AbortSignal.timeout(25_000), headers: { Accept: "application/json" } });
  if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
  return svar.json();
}

// Offentlige målestasjoner (mellomtider og mål) for etappen, fra arrangementet hos EQ. Uten parameter viser
// resultatlisten bare målpasseringer; med station=<UID> vises passeringene ved den stasjonen.
const stasjonsLager = new Map();
export function finnStasjoner(event, etappeId) {
  const funnet = new Map();
  const gaa = (o) => {
    if (Array.isArray(o)) return o.forEach(gaa);
    if (!o || typeof o !== "object") return;
    if ("Km" in o && "Er_offentlig" in o && o.UID && String(o.EtappeUID) === String(etappeId) && o.Er_offentlig && !o.Er_start && Number(o.Km) > 0) funnet.set(o.UID, { uid: o.UID, navn: o.Navn, km: Number(o.Km) });
    for (const v of Object.values(o)) gaa(v);
  };
  gaa(event);
  return [...funnet.values()].sort((a, b) => a.km - b.km);
}

async function stasjoner(eqId, etappeId) {
  const nokkel = `${eqId}-${etappeId}`;
  const lagret = stasjonsLager.get(nokkel);
  if (lagret && Date.now() - lagret.tid < 30 * 60_000) return lagret.liste;
  let liste = [];
  try {
    liste = finnStasjoner(await hentJson(`${API}/Event/${eqId}`), etappeId);
  } catch {}
  stasjonsLager.set(nokkel, { tid: Date.now(), liste });
  return liste;
}

// Live-stilling for ett renn (begge kjønn). Hver løper telles ved stasjonen lengst ut i løypa hen har passert.
export async function hentLive(l, { tilTid = null } = {}) {
  const [, eqId, etappeId] = l.id.split("-");
  const ut = { id: l.id, navn: l.navn, dato: l.dato, start: l.start, km: l.km ?? null, url: `https://live.eqtiming.com/${eqId}#result`, oppdatert: new Date().toISOString(), felter: ["navn", "klubb", "nasjon", "født", "km", "tid (ms)", "passering", "i mål", "klasse", "mellomtider [km, plass, tid]"] };
  const st = await stasjoner(eqId, etappeId);
  ut.stasjoner = st.map((s) => [s.navn, s.km]);
  for (const [kj, kjonn] of [["M", "male"], ["K", "female"]]) {
    const lister = await Promise.all((st.length ? st.map((s) => `&station=${s.uid}`) : [""]).map((q) => hentJson(`${API}/Result/Gender/${eqId}/${etappeId}/${kjonn}?count=20000${q}`).then((d) => d?.Items ?? [])));
    // Slå sammen: siste passering per deltaker (lengst km), statusene (DNF/DNS) fra listen med flest.
    // Plassen ved hver stasjon (blant kjønnet) tas vare på, til løpsutviklingen.
    const perDeltaker = new Map();
    const mellom = new Map(); // deltaker -> [[km, plass, tid (ms)], ...]
    const deltakerId = (i) => i.EtappeDeltakerUID ?? i.Deltaker?.UID ?? `${i.Deltaker?.Utover?.Fornavn} ${i.Deltaker?.Utover?.Etternavn}`;
    for (const items of lister) {
      const gyldige = items
        .filter((i) => i.StatusTekst === "TIME" && i.AkkumulertTid > 0 && !(tilTid && i.PasseringsTid && i.PasseringsTid.slice(0, 19) > tilTid))
        .sort((a, b) => a.AkkumulertTid - b.AkkumulertTid);
      gyldige.forEach((i, n) => {
        const id = deltakerId(i);
        const km = Number(i.StasjonsOppsett?.Km) || 0;
        if (!mellom.has(id)) mellom.set(id, []);
        mellom.get(id).push([km, n + 1, i.AkkumulertTid]);
        const f = perDeltaker.get(id);
        if (!f || km > (Number(f.StasjonsOppsett?.Km) || 0)) perDeltaker.set(id, i);
      });
    }
    const statusListe = lister.reduce((a, b) => (b.length > a.length ? b : a), []).filter((i) => i.StatusTekst && i.StatusTekst !== "TIME");
    for (const i of perDeltaker.values()) i.__mellom = (mellom.get(deltakerId(i)) ?? []).sort((a, b) => a[0] - b[0]);
    ut[kj] = byggStilling([...perDeltaker.values(), ...statusListe], { tilTid });
  }
  return ut;
}
