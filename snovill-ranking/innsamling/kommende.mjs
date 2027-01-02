// Kommende renn: hvem som er påmeldt, og hvor sterke feltene er, ut fra rankingen i fjor og i år.
//
// Formpoeng = snittet av de 4 beste løpspoengene fra de siste tre årene, vektet etter alder som i den
//             løpende rankingen (full verdi i 12 måneder, halv etter to år, ingenting etter tre). Snitt (ikke
//             sum) fordi seedingen skal måle nivået, ikke hvor mange renn løperen har gått. Testet mot fasit
//             (24 store renn 2025/26, 11 279 løpere): rangkorrelasjon 0,854 mot 0,796 for summen av de 8 beste.
//             Aldersvekt mot den gamle sesongvekten (i fjor 75 %), 66 renn/kjønn 2025/26 med 32 642 løpere:
//             rangkorrelasjon 0,863 mot 0,852, bedre i 50 av 66; treff blant topp 50 80,3 % mot 78,8 %.
// Feltstyrke for et kommende renn (per kjønn) = formpoengene til de 10 beste påmeldte,
//             i prosent av formpoengene til de 10 beste i hele rankingen (100 = hele toppen stiller).
import { kobleLopere, slaSammenKlasser, sammeNavn, pentLopsnavn, REGLER, aldersvekt } from "./poeng.mjs";
import { rennNokkel } from "./statistikk.mjs";
import { foldTekst } from "./felles.mjs";
import { lagRennfakta } from "./rennfakta.mjs";
import { navnenokkel } from "./kilder/fis.mjs";

// Fast adresse for delingssiden: "Romjulsrennet Sjusjøen", 2026-12-30 -> "romjulsrennet-sjusjoen-2026-12-30"
export function sidenavn(navn, dato) {
  const grunn = foldTekst(navn).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return `${grunn || "renn"}-${dato}`;
}

export const KOMMENDE_REGLER = { aldring: true, fjorVekt: 0.75, beste: 4, metode: "snitt", styrkeTopp: 10, maksUtenPamelding: 3000, fisVekt: 0.7 };

// FIS-tillegg: FIS-poeng i distanse (lavere er bedre) regnet om til formpoeng, kalibrert på løpere med både
// FIS-poeng og minst 3 langløp i 2025/26 (formpoeng = a + b·ln(FIS-poeng), begrenset til 10–140).
// Teller med vekt fisVekt som ett av de 4 beste resultatene, men bare når det løfter snittet.
// Backtest 2025/26 (103 renn): rangkorrelasjon 0,352 -> 0,386, treff blant topp 50 66,1 % -> 68,2 %;
// 2026/27 hittil (12 renn): 0,462 -> 0,470.
export const FIS_KART = { M: { a: 159.9, b: -16.4 }, K: { a: 212.5, b: -24.3 } };
export const fisTilForm = (poeng, kj) => Math.max(10, Math.min(140, FIS_KART[kj].a + FIS_KART[kj].b * Math.log(Math.max(poeng, 5))));

const runde1 = (x) => Math.round(x * 10) / 10;

function nivaFraTidligere(lop, rankinger) {
  for (const r of rankinger) {
    const like = r.data.lop.filter((l) => l.kilde === lop.kilde && sammeNavn(l.navn, lop.navn));
    if (like.length === 0) continue;
    const best = like.sort((a, b) => Math.abs((a.km ?? 40) - (lop.km ?? 40)) - Math.abs((b.km ?? 40) - (lop.km ?? 40)))[0];
    return best.niva;
  }
  return lop.fis ? "fis" : "turrenn";
}

// rankinger: rankingdata (lagRanking) for sesongene som kan ha forrige utgave.
// Løperne som fullførte siste utgave av et renn (samme navn, minst 200 dager før), som antatt startliste.
// Rader som i påmeldingslistene: [navn, klubb, nasjon, 0, født, eq, fis, nif]
export function forrigeUtgave(rankinger, navn, dato) {
  let beste = null;
  // Samme renn: samme navn uten årstall og klasse («Vasaloppet China» er ikke «Vasaloppet»)
  const nokkel = rennNokkel(navn);
  for (const r of rankinger) {
    r.lop.forEach((l, i) => {
      if (rennNokkel(l.navn) !== nokkel || Date.parse(dato) - Date.parse(l.dato) < 200 * 86_400_000) return;
      if (!beste || l.dato > beste.l.dato) beste = { r, l, i };
    });
  }
  const ut = { M: [], K: [], fra: beste?.l.dato ?? null };
  if (!beste) return ut;
  for (const kj of ["M", "K"]) {
    for (const p of beste.r[kj]) {
      if (!(p[7] ?? []).some((x) => x[0] === beste.i)) continue;
      const intern = p.intern ?? {};
      ut[kj].push([p[0], p[1], p[2], 0, p[3] ?? null, intern.eq?.[0] ?? null, intern.fis?.[0] ?? null, intern.nif?.[0] ?? null]);
    }
  }
  return ut;
}

// rankinger: [{ sesong, data }] (sesongene fra de siste tre årene, eldst først). data = lagRanking(...)
// kommendeLop: [{ id, kilde: "eq", navn, arrangement, dato, km, ..., res: { M: [rad...], K: [rad...] } }]
// lopende (valgfri): den løpende rankingen, for plassen hver løper har i den (ut.plass[kj][indeks])
export function lagKommende(rankinger, kommendeLop, { oppdatert, iDag, fisTilLag = new Map(), lagNavn = {}, fisPoeng = null, lopende = null }) {
  const iaar = rankinger.at(-1)?.sesong;
  const lop = slaSammenKlasser(kommendeLop)
    .filter((l) => (l.res.M?.length ?? 0) + (l.res.K?.length ?? 0) > 0 && l.dato >= iDag)
    .sort((a, b) => a.dato.localeCompare(b.dato) || a.navn.localeCompare(b.navn, "nb"));

  const utLop = lop.map((l) => ({
    id: l.id,
    navn: pentLopsnavn(l.navn) || l.navn,
    dato: l.dato,
    datoAnslatt: !!l.datoAnslatt,
    km: l.km ?? null,
    land: l.land ?? null,
    sted: l.sted ?? null,
    start: l.start ?? null, // lokal tid for første start ("2026-12-30T12:00"), når kilden oppgir den
    tidssone: l.tidssone ?? null,
    nettside: l.nettside ?? null,
    arrangor: l.arrangor ?? null,
    niva: l.serie ?? nivaFraTidligere(l, [...rankinger].reverse()),
    antattListe: !!l.antattListe,
    antattFra: l.antattFra ?? null, // antatt startliste fra forrige utgave (dato), ellers Pro Team-løpere
    url: l.url,
    pamelding: l.pamelding ?? null,
    antall: {},
    rangerte: {},
    styrke: {},
    pameldte: {},
  }));

  // Unik adresse per renn (to renn med samme navn og dato får -2, -3 ...)
  const brukt = new Map();
  for (const l of utLop) {
    const grunn = sidenavn(l.navn, l.dato);
    const n = (brukt.get(grunn) ?? 0) + 1;
    brukt.set(grunn, n);
    l.side = n === 1 ? grunn : `${grunn}-${n}`;
  }

  const ut = { oppdatert, regler: { ...KOMMENDE_REGLER, ref: iDag }, sesonger: rankinger.map((r) => ({ sesong: r.sesong, navn: r.data.navn })), lop: utLop };

  const herPerLop = utLop.map(() => ({}));
  for (const kj of ["M", "K"]) {
    // Én rad per kjent person og sesong (med alle ID-ene), og én per påmeldt
    const rader = [];
    rankinger.forEach((r, si) => {
      r.data[kj].forEach((p, pi) => {
        const base = { navn: p[0], klubb: p[1], aar: p[3], gruppe: `s${si}:${pi}`, sesong: si, person: p, rank: pi + 1 };
        rader.push(base);
        const intern = p.intern ?? { eq: [], fis: [], nif: [] };
        for (const eq of intern.eq) rader.push({ ...base, eq, kopi: true });
        for (const fis of intern.fis) rader.push({ ...base, fis, kopi: true });
        for (const nif of intern.nif) rader.push({ ...base, nif, kopi: true });
      });
    });
    const forstePamelding = rader.length;
    lop.forEach((l, li) => {
      (l.res[kj] ?? []).forEach((r, j) => {
        rader.push({ navn: r[0], klubb: r[1], nasjon: r[2], aar: r[4], eq: r[5], fis: r[6], nif: r[7], klasse: r[8] ?? null, gruppe: `p${li}:${j}`, pamelding: li });
      });
    });
    const klynge = kobleLopere(rader);

    // Samle per person (klynge)
    const personer = new Map();
    rader.forEach((r, i) => {
      if (r.kopi) return;
      const k = klynge[i];
      if (!personer.has(k)) personer.set(k, { sesonger: [], pameldt: new Set(), pameldtRad: null, klasser: new Map() });
      const p = personer.get(k);
      if (r.pamelding !== undefined) {
        p.pameldt.add(r.pamelding);
        if (!p.klasser.has(r.pamelding)) p.klasser.set(r.pamelding, r.klasse);
        p.pameldtRad ??= r;
      } else p.sesonger.push(r);
    });

    // Plass i den løpende rankingen: kobles på EQ-, FIS- og NIF-ID, ellers på navn og fødselsår
    const plassFor = new Map();
    (lopende?.[kj] ?? []).forEach((x, i) => {
      const intern = x.intern ?? {};
      for (const [felt, ider] of [["eq", intern.eq], ["fis", intern.fis], ["nif", intern.nif]]) for (const id of ider ?? []) if (!plassFor.has(`${felt}:${id}`)) plassFor.set(`${felt}:${id}`, i + 1);
      const n = `n:${foldTekst(x[0])}|${x[3] ?? ""}`;
      if (!plassFor.has(n)) plassFor.set(n, i + 1);
    });
    const finnPlass = (p) => {
      for (const s of p.sesonger) {
        const intern = s.person.intern ?? {};
        for (const [felt, ider] of [["eq", intern.eq], ["fis", intern.fis], ["nif", intern.nif]]) for (const id of ider ?? []) if (plassFor.has(`${felt}:${id}`)) return plassFor.get(`${felt}:${id}`);
      }
      const pr = p.pameldtRad;
      for (const felt of ["eq", "fis", "nif"]) if (pr?.[felt] && plassFor.has(`${felt}:${pr[felt]}`)) return plassFor.get(`${felt}:${pr[felt]}`);
      for (const s of p.sesonger) {
        const n = `n:${foldTekst(s.person[0])}|${s.person[3] ?? ""}`;
        if (plassFor.has(n)) return plassFor.get(n);
      }
      return null;
    };

    const liste = [];
    for (const p of personer.values()) {
      const vektet = [];
      const perSesong = rankinger.map(() => null);
      for (const s of p.sesonger) {
        const lopene = rankinger[s.sesong].data.lop;
        for (const res of s.person.intern?.resultater ?? []) {
          const vekt = aldersvekt((Date.parse(iDag) - Date.parse(lopene[res.li].dato)) / 86_400_000);
          if (vekt > 0) vektet.push(res.poeng * vekt);
        }
        // Samme person to ganger i samme sesong (navnebrødre slått sammen): behold den beste
        if (!perSesong[s.sesong] || perSesong[s.sesong].rank > s.rank) perSesong[s.sesong] = s;
      }
      const snitt = (v) => {
        const b = [...v].sort((x, y) => y - x).slice(0, KOMMENDE_REGLER.beste);
        return b.length ? b.reduce((x, y) => x + y, 0) / b.length : 0;
      };
      let form = runde1(snitt(vektet));
      const nyeste = [...p.sesonger].sort((a, b) => b.sesong - a.sesong)[0];
      const pr = p.pameldtRad;
      // FIS-tillegg: FIS-kode fra rankingen eller påmeldingen, ellers navn og fødselsår
      let fis = null;
      if (fisPoeng) {
        const koder = [...p.sesonger.flatMap((s) => s.person.intern?.fis ?? []), pr?.fis].filter(Boolean).map(String);
        let kode = koder.find((k) => fisPoeng[kj][k] != null);
        if (!kode) {
          const navn = nyeste?.person[0] ?? pr?.navn;
          const ar = nyeste?.person[3] ?? pr?.aar;
          if (navn && ar) kode = fisPoeng.navn[navnenokkel(kj, navn, ar)];
        }
        const poeng = kode != null ? fisPoeng[kj][kode] : null;
        if (poeng != null) {
          const ekv = runde1(fisTilForm(poeng, kj) * KOMMENDE_REGLER.fisVekt);
          const med = runde1(snitt([...vektet, ekv]));
          const teller = med > form;
          if (teller) form = med;
          fis = [poeng, ekv, teller ? 1 : 0];
        }
      }
      liste.push({
        form,
        pameldt: p.pameldt,
        navn: nyeste?.person[0] ?? pr?.navn,
        klubb: pr?.klubb || nyeste?.person[1] || "",
        nasjon: nyeste?.person[2] ?? pr?.nasjon ?? null,
        fodt: nyeste?.person[3] ?? pr?.aar ?? null,
        sesong: perSesong.map((s) => (s ? [s.person[4], s.rank] : null)),
        klasser: p.klasser,
        historikk: p.sesonger,
        fis,
        plass: lopende ? finnPlass(p) : null,
        // Pro Team denne sesongen (via FIS-kode fra påmeldingen eller rankingen)
        lag: [...p.sesonger.flatMap((s) => s.person.intern?.fis ?? []), pr?.fis]
          .filter(Boolean)
          .map((f) => fisTilLag.get(String(f)))
          .find(Boolean) ?? null,
      });
    }
    liste.sort((a, b) => b.form - a.form || a.navn.localeCompare(b.navn, "nb"));
    const rangert = liste.filter((p) => p.form > 0);
    rangert.forEach((p, i) => (p.formrank = i + 1));
    const toppSum = rangert.slice(0, KOMMENDE_REGLER.styrkeTopp).reduce((s, p) => s + p.form, 0) || 1;

    // Løperlisten: alle påmeldte med formpoeng, og de beste ellers
    const medIUt = rangert.filter((p, i) => p.pameldt.size > 0 || i < KOMMENDE_REGLER.maksUtenPamelding);
    const indeks = new Map(medIUt.map((p, i) => [p, i]));
    const formRank = new Map(rangert.map((p, i) => [p, i + 1]));
    ut[kj] = medIUt.map((p) => [p.navn, p.klubb, p.nasjon, p.fodt, p.form, formRank.get(p), ...p.sesong.flatMap((s) => s ?? [null, null])]);
    // Lagkode for løpere på et Pro Team: { indeks i løperlisten: kode }
    ut.lag ??= {};
    ut.lag[kj] = {};
    medIUt.forEach((p, i) => {
      if (p.lag) ut.lag[kj][i] = p.lag;
    });
    // FIS-poeng for løpere som har det: { indeks: [FIS-poeng, formpoeng-ekvivalent (vektet), teller 1/0] }
    ut.fis ??= {};
    ut.fis[kj] = {};
    medIUt.forEach((p, i) => {
      if (p.fis) ut.fis[kj][i] = p.fis;
    });
    // Plass i den løpende rankingen: { indeks: plass }
    ut.plass ??= {};
    ut.plass[kj] = {};
    medIUt.forEach((p, i) => {
      if (p.plass) ut.plass[kj][i] = p.plass;
    });

    // Per renn: påmeldte sortert etter formpoeng; ukjente til slutt som [navn, klubb, født]
    utLop.forEach((l, li) => {
      const her = liste.filter((p) => p.pameldt.has(li));
      const kjente = her.filter((p) => p.form > 0);
      const ukjente = her.filter((p) => p.form === 0).sort((a, b) => a.navn.localeCompare(b.navn, "nb"));
      herPerLop[li][kj] = her;
      l.antall[kj] = her.length;
      l.rangerte[kj] = kjente.length;
      l.styrke[kj] = runde1((100 * kjente.slice(0, KOMMENDE_REGLER.styrkeTopp).reduce((s, p) => s + p.form, 0)) / toppSum);
      l.pameldte[kj] = [...kjente.map((p) => indeks.get(p)), ...ukjente.map((p) => [p.navn, p.klubb, p.fodt])];
      // Klassen hos arrangøren for hver påmeldt, i samme rekkefølge som pameldte ("" når den ikke er kjent)
      l.klasser ??= {};
      l.klasser[kj] = [...kjente, ...ukjente].map((p) => p.klasser.get(li) ?? "");
    });
  }
  // «Visste du at …» for hvert renn
  utLop.forEach((l, li) => {
    try {
      l.fakta = lagRennfakta(l, herPerLop[li], { rankinger, lagNavn, klasser: l.klasser });
    } catch {
      l.fakta = [];
    }
  });
  ut.felter = {
    lopere: ["navn", "klubb", "nasjon", "fodt", "formpoeng", "formrank", ...ut.sesonger.flatMap((s) => [`poeng ${s.navn}`, `rank ${s.navn}`])],
    pameldte: "indeks i løperlisten, eller [navn, klubb, født] for påmeldte uten resultater",
    klasser: "klassen hos arrangøren for hver påmeldt, i samme rekkefølge som pameldte",
  };
  return ut;
}
