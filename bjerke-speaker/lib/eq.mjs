// Henting fra EQ Timing (live.eqtiming.com/api) og omforming til en kompakt modell.
// Bare JSON-API-et brukes. Nettsidene til EQ hentes eller vises aldri.
const API = process.env.EQ_API || "https://live.eqtiming.com/api"; // EQ_API brukes bare av testene
const SKISKYTING = "25"; // idretts-id hos EQ
export const FRA_DATO = "2025-01-01";

export async function hent(sti, { frist = 30_000 } = {}) {
  const svar = await fetch(API + sti, { signal: AbortSignal.timeout(frist), headers: { Accept: "application/json" } });
  if (!svar.ok) throw new Error(`EQ Timing svarte ${svar.status} på ${sti.split("?")[0]}`);
  return svar.json();
}

// Alle tider er lokal klokketid på arrangementet, lagret som ms "som om" den var UTC.
export function lokalMs(s) {
  if (!s || String(s).startsWith("0001")) return null;
  const n = Date.parse(String(s).slice(0, 23) + "Z");
  return Number.isFinite(n) ? n : null;
}
export function naaLokal(tidssone = "Europe/Oslo", naa = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: tidssone || "Europe/Oslo", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(naa).map((d) => [d.type, d.value]));
  return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) + naa.getUTCMilliseconds();
}

const TIME = 3_600_000;
export function rennStatus(r, naa) {
  const idag = new Date(naa).toISOString().slice(0, 10);
  if (r.sluttdato < idag) return "ferdig";
  if (r.dato > idag) return "kommende";
  // EQ setter ofte start til 00:00 når tidspunktet ikke er lagt inn, så det betyr ukjent og ikke midnatt.
  const start = r.start && r.start % (24 * TIME) ? r.start : null;
  if (start && naa < start - TIME) return "kommende";
  // Regnes som pågående ut renndagen: arrangøren trenger data til kontroll, premier og etterarbeid
  return "pagar";
}

export async function hentRennliste(naa = naaLokal()) {
  const til = new Date(naa + 365 * 24 * TIME).toISOString().slice(0, 10);
  const liste = await hent(`/Events?dateFrom=${FRA_DATO}&dateTo=${til}&sportIds=${SKISKYTING}&take=5000`);
  return liste
    .filter((e) => String(e.Sport?.Id) === SKISKYTING && !/_kopi\b|tidtakerkurs|på teams\b/i.test(e.Name))
    .map((e) => {
      const r = {
        id: e.Id,
        navn: e.Name.trim().replace(/_$/, ""),
        dato: e.Date.slice(0, 10),
        sluttdato: (e.EndTime ?? e.Date).slice(0, 10),
        start: lokalMs(e.Starttime),
        slutt: lokalMs(e.EndTime),
        sted: (e.City?.Name ?? "").trim(),
        arrangor: (e.Organizer?.Name ?? "").trim(),
        resultat: Boolean(e.Meta?.GotResults),
        deltakere: Boolean(e.Meta?.GotContestants),
      };
      r.status = rennStatus(r, naa);
      return r;
    })
    .sort((a, b) => a.dato.localeCompare(b.dato) || (a.start ?? 0) - (b.start ?? 0));
}

// ---------- Ett renn ----------

const liste = (d) => (Array.isArray(d) ? d : d?.Items ? liste(d.Items) : Object.values(d ?? {}));
const navnAv = (u) => (u?.NavnFormatert || `${u?.Fornavn ?? ""} ${u?.Etternavn ?? ""}`).trim();

export function stasjonstype(navn, erSkyting) {
  const n = String(navn).trim();
  if (erSkyting) return "skyting";
  if (/^(is|ins|fvsk) ?\d*$/i.test(n) || /^inn? ?(skyt|stand)/i.test(n)) return "inn";
  if (/^(us|uts) ?\d*$/i.test(n) || /^ut ?(skyt|stand)/i.test(n)) return "ut";
  if (/^\d+\. ?skyting|^skyting ?\d*$|^s ?\d+$/i.test(n)) return "resultat"; // passering der bommene kommer, uten egen skive
  if (/^(pre|fv ?)veksling/i.test(n)) return "mellom";
  if (/^veksling/i.test(n)) return "veksling";
  return "mellom";
}

export function byggStasjoner(oppsett) {
  return liste(oppsett)
    .map((s) => ({
      id: s.UID,
      etappe: s.EtappeUID,
      navn: String(s.Navn ?? "").trim(),
      type: s.Er_stopp ? "mal" : s.Er_start ? "start" : stasjonstype(s.Navn, s.Stasjon?.ErSkyting),
      km: Number(s.Km) || null,
      rekke: s.Sortering ?? 0,
      vis: Boolean(s.Er_offentlig),
      skive: s.Stasjon?.ErSkyting ? s.Stasjon.UID : null,
    }))
    .sort((a, b) => a.etappe - b.etappe || a.rekke - b.rekke);
}

export function byggLopere(startliste) {
  const ut = [];
  for (const d of liste(startliste)) {
    const u = d.Utover ?? {};
    const lag = Object.values(d.StafettDeltakere ?? {}).sort((a, b) => a.Sortering - b.Sortering).map(navnAv);
    for (const ed of Object.values(d.EtappeDeltaker ?? {})) {
      ut.push({
        ed: ed.UID,
        did: d.UID,
        nr: d.Startnummer || null,
        navn: d.Anonym ? "Anonym" : navnAv(u) || d.TeamName || "Uten navn",
        klubb: (d.Klubbnavn || d.KlubbTeamFormatert || u.Klubb?.Navn || "").trim(),
        land: u.Land?.IOC ?? "",
        fodt: lag.length ? null : u.Aar || null,
        uid: d.Anonym || lag.length ? null : u.UID || null,
        klasse: d.Klasse?.UID ?? 0,
        etappe: ed.Etappe?.UID ?? 0,
        start: lokalMs(ed.Starttid),
        status: STATUSER.find((s) => ed[s]) ?? "",
        lag: lag.length ? lag : undefined,
      });
    }
  }
  return ut;
}

// Passering: [ed, stasjon, klokkeslett (ms), løpstid (ms), herav straffetid (ms), skyting ("1+0"), evt. rangeringstid]
export function passering(t, ed = t.EtappeDeltakerUID) {
  const kl = lokalMs(t.PasseringsTid ?? t.Tid);
  if (!kl || !ed || !t.StasjonsOppsettUID || !(t.AkkumulertTid > 0) || (t.StatusTekst && t.StatusTekst !== "TIME")) return null;
  const p = [ed, t.StasjonsOppsettUID, kl, t.AkkumulertTid, t.PoengMS || 0, String(t.Tillegg ?? "").trim()];
  // Delt plass settes av tidtakeren ved at rangeringstiden avviker litt fra løpstiden
  if (t.RangeringsTid > 0 && t.RangeringsTid !== t.AkkumulertTid && Math.abs(t.RangeringsTid - t.AkkumulertTid) < 1000) p.push(t.RangeringsTid);
  return p;
}

export async function hentRenn(id) {
  const [e, startliste, scroll] = await Promise.all([
    hent(`/Event/${id}`),
    hent(`/Startlist/${id}?count=20000`),
    // Alle passeringer hittil i rennet, også for løpere som ikke er i mål
    hent(`/Scroll/Total/${id}?count=200000&justTimeData=true`, { frist: 60_000 }).catch(() => ({ Items: [] })),
  ]);
  const lopere = byggLopere(startliste);
  const iBruk = new Set(lopere.map((l) => l.etappe));
  const etapper = liste(e.Etapper)
    .filter((x) => x.VirtuellType === 0 && !x.GjemFraLive && iBruk.has(x.UID))
    .map((x) => ({ id: x.UID, navn: (x.Navn ?? "").trim(), stafett: /relay/.test(x.Type ?? "") || lopere.some((l) => l.etappe === x.UID && l.lag), felles: /^mass/.test(x.Type ?? "") }));
  const med = new Set(etapper.map((x) => x.id));
  const perEd = new Map(lopere.map((l) => [l.ed, l]));
  const pass = new Map();
  for (const t of liste(scroll)) {
    const p = passering(t);
    if (p) pass.set(`${p[0]}-${p[1]}`, p);
  }
  // Resultatlisten har i tillegg status (DNF, DNS, DSQ) og passeringene til dem som ikke fullførte
  const res = await Promise.all(etapper.map((x) => hent(`/Result/Total/${id}/${x.id}?count=20000&passes=true&justTimeData=true`, { frist: 60_000 }).catch(() => null)));
  for (const t of res.flatMap((r) => liste(r))) {
    const l = perEd.get(t.EtappeDeltakerUID);
    if (l && t.StatusTekst && t.StatusTekst !== "TIME") l.status = t.StatusTekst;
    for (const [ed, serie] of Object.entries(t.Passeringer ?? {})) {
      for (const q of Object.values(serie)) {
        const p = passering(q, Number(ed));
        if (p && !pass.has(`${p[0]}-${p[1]}`)) pass.set(`${p[0]}-${p[1]}`, p);
      }
    }
  }
  const brukteKlasser = new Set(lopere.map((l) => l.klasse));
  return {
    id: e.UID,
    navn: (e.Navn ?? "").trim().replace(/_$/, ""),
    dato: e.Dato.slice(0, 10),
    sted: (e.Sted ?? "").trim(),
    arrangor: (e.Arrangor ?? "").trim(),
    tidssone: e.TidsSone || "Europe/Oslo",
    video: /^https:\/\//.test(e.Livestream ?? "") ? e.Livestream : "",
    etapper,
    klasser: liste(e.Klasser)
      .filter((k) => brukteKlasser.has(k.UID) && !k.GjemLive)
      .sort((a, b) => a.Prioritet - b.Prioritet)
      .map((k) => ({ id: k.UID, navn: k.Navn.trim(), rangert: Boolean(k.Rangering) })),
    stasjoner: byggStasjoner(e.StasjonsOppsett).filter((s) => med.has(s.etappe)),
    lopere: lopere.filter((l) => med.has(l.etappe)),
    pass: [...pass.values()].filter((p) => perEd.has(p[0])).sort((a, b) => a[2] - b[2]),
  };
}

export const hentSisteTider = async (id, antall) => liste(await hent(`/Scroll/Total/${id}?count=${antall}&justTimeData=true`, { frist: 8000 }));
export const hentStartliste = async (id) => byggLopere(await hent(`/Startlist/${id}?count=20000`));

const STATUSER = ["DSQ", "DNF", "DNS", "DNQ", "LAP"];
export const statusFra = (t) => (STATUSER.includes(t?.StatusTekst) && t.EtappeDeltakerUID ? t.StatusTekst : null);

// Skive fra EQ: Flaps har ett tegn per blink fra venstre (0 = falt, 1 = står). ShotOrder er skuddene i rekkefølge:
// M = bom, tall = treff på den blinken.
export function skive(d) {
  if (!d || d.Lane == null) return null;
  return {
    skive: d.Lane,
    nr: d.Number > 0 ? d.Number : null,
    navn: d.Name || "",
    did: d.ContestantID || null,
    renn: d.EventID || null,
    blinker: /^[01]{1,10}$/.test(d.Flaps ?? "") ? d.Flaps : "11111",
    skudd: Number.isInteger(d.Shots) ? d.Shots : -1,
    rekke: /^[M\d]*$/.test(d.ShotOrder ?? "") ? d.ShotOrder ?? "" : "",
    serie: d.ShootingNumber || null,
    tid: d.UsedTime || d.ActionTime || "",
    ferdig: Boolean(d.Done),
  };
}
export async function hentSkiver(stasjon) {
  return liste(await hent(`/LiveShooting/${stasjon}`, { frist: 8000 })).map(skive).filter(Boolean);
}
