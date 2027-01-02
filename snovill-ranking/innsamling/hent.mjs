#!/usr/bin/env node
// Samler inn resultater fra turrenn og langløp og lager rankingen for menn og kvinner.
//
//   node snovill-ranking/innsamling/hent.mjs [--data <mappe>] [--ut <mappe>] [--sesong 2025-26,2026-27] [--uten-nett]
//
// --data   Hvor løpsresultatene lagres (standard: snovill-ranking/data). Løp som er ferdige hentes aldri på nytt.
// --ut     Hvor rankingfilene skrives (standard: samme som --data).
// --sesong Hvilke sesonger. Standard: alle fra 2024-25 til sesongen vi er i nå.
// --uten-nett  Bare regn ut rankingen på nytt fra lagrede løp.
// --sider  Mappe for delingssider for kommende renn (lages bare når den er gitt). SIDE_URL = sidens adresse.
import { mkdir, readFile, writeFile, readdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sesongFor, sesongPeriode, sesongNavn, iParallell, logg } from "./felles.mjs";
import { lagRanking, sammeNavn } from "./poeng.mjs";
import { lagKommende, forrigeUtgave } from "./kommende.mjs";
import { lagLagRanking } from "./lagranking.mjs";
import { lagFunFacts } from "./funfacts.mjs";
import { lagDelesider, STANDARD_URL } from "./delesider.mjs";
import { lagResultatsider } from "./resultatsider.mjs";
import { leggTilVaer } from "./vaer.mjs";
import { leggTilSno } from "./snodybde.mjs";
import { leggTilOmtale } from "./omtale.mjs";
import { leggTilLoype, lastNedLoypebilder } from "./loypekart.mjs";
import { leggTilSmoring } from "./smoring.mjs";
import { lagResultatinfo } from "./resultatinfo.mjs";
import { lagStatistikk } from "./statistikk.mjs";
import { forStart, lagPrognose } from "./prognose.mjs";
import { sjekkKilder, blokkerteDomener, erBlokkert } from "./sikkerhet.mjs";
import * as eq from "./kilder/eq.mjs";
import * as birken from "./kilder/birken.mjs";
import * as vasaloppet from "./kilder/vasaloppet.mjs";
import * as skiclassics from "./kilder/skiclassics.mjs";
import * as fis from "./kilder/fis.mjs";

const HER = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (navn, standard) => {
  const i = args.indexOf(navn);
  return i >= 0 ? args[i + 1] : standard;
};
const DATA = path.resolve(arg("--data", path.join(HER, "..", "data")));
const UT = path.resolve(arg("--ut", DATA));
const UTEN_NETT = args.includes("--uten-nett");
// --sider <mappe>: lag delingssider for kommende renn (brukes i publiseringen: _site/snovill-ranking/renn)
const SIDER = arg("--sider", null);
const FORSTE_SESONG = "2024-25";
const SESONGER = arg("--sesong", null)?.split(",") ?? [...new Set([FORSTE_SESONG, sesongFor(new Date())])].sort();
const I_DAG = new Date().toISOString().slice(0, 10);

// Et løp regnes som ferdig når det er minst tre dager siden, og det ble hentet etter det.
function erFerdig(dato, hentet) {
  const grense = new Date(Date.parse(dato) + 3 * 86_400_000).toISOString().slice(0, 10);
  return I_DAG >= grense && hentet >= grense;
}

async function lesJson(fil, standard = null) {
  try {
    return JSON.parse(await readFile(fil, "utf8"));
  } catch {
    return standard;
  }
}

async function skrivJson(fil, data) {
  await mkdir(path.dirname(fil), { recursive: true });
  await writeFile(fil, JSON.stringify(data));
}

async function samleSesong(sesong) {
  const periode = sesongPeriode(sesong);
  const mappe = path.join(DATA, "lop", sesong);
  const indeksFil = path.join(mappe, "_indeks.json");
  const indeks = await lesJson(indeksFil, {});
  const lagre = (id, lop) => skrivJson(path.join(mappe, `${id}.json`), lop);
  const ferdigLagret = async (id) => {
    const l = await lesJson(path.join(mappe, `${id}.json`));
    return l && erFerdig(l.dato, l.hentet);
  };
  const nyttFraKilde = [];
  const feilet = [];

  // --- EQ Timing ---
  try {
    const arrangementer = (await eq.finnLop(periode)).filter((a) => a.dato <= I_DAG);
    await iParallell(arrangementer, 4, async (arr) => {
      const nokkel = `eq-${arr.eqId}`;
      const kjent = indeks[nokkel];
      // Løp lagret før antall brutte ble tatt med (status), hentes én gang til
      const medStatus = async (id) => (await ferdigLagret(id)) && "status" in ((await lesJson(path.join(mappe, `${id}.json`))) ?? {});
      if (kjent && kjent.v >= EQ_VERSJON && erFerdig(arr.dato, kjent.hentet) && (await Promise.all(kjent.lop.map(medStatus))).every(Boolean)) return;
      try {
        const etapper = await eq.langeEtapper(arr);
        const ider = [];
        for (const et of etapper) {
          const { status, ...res } = await eq.hentResultater(arr, et);
          if (res.M.length + res.K.length === 0 || !eq.langNok(et, res)) continue;
          const id = eq.lopId(arr, et);
          ider.push(id);
          await lagre(id, {
            id,
            kilde: "eq",
            navn: eq.lopNavn(arr, et, etapper.length),
            arrangement: arr.navn,
            dato: arr.dato,
            km: et.km,
            land: arr.land,
            sted: arr.sted,
            fis: arr.fis,
            url: eq.lopUrl(arr),
            hentet: I_DAG,
            status,
            res,
          });
          nyttFraKilde.push(id);
        }
        indeks[nokkel] = { navn: arr.navn, dato: arr.dato, hentet: I_DAG, lop: ider, v: EQ_VERSJON };
      } catch (feil) {
        feilet.push(`${arr.navn}: ${feil.message}`);
      }
    });
  } catch (feil) {
    feilet.push(`EQ Timing: ${feil.message}`);
  }

  // --- Birken, Vasaloppet og Ski Classics ---
  for (const [navn, kilde] of [
    ["Birken", birken],
    ["Vasaloppet", vasaloppet],
    ["Ski Classics", skiclassics],
  ]) {
    let liste = [];
    try {
      liste = await kilde.finnLop(periode);
    } catch (feil) {
      feilet.push(`${navn}: ${feil.message}`);
      continue;
    }
    await iParallell(liste, 2, async (lop) => {
      if (lop.dato && lop.dato > I_DAG) return;
      if (indeks[lop.id]?.kvinneside) return;
      if (indeks[lop.id]?.hoppOver && indeks[lop.id].hentet >= I_DAG.slice(0, 7)) return; // sjekkes på nytt hver måned
      if (await ferdigLagret(lop.id)) return;
      try {
        if (kilde === skiclassics) {
          const svar = await skiclassics.hentResultater(lop);
          const utenfor = !svar?.dato || svar.dato < periode.fra || svar.dato > periode.til || svar.kvinneside;
          if (utenfor) indeks[lop.id] = { hoppOver: true, navn: lop.navn, dato: svar?.dato ?? null, hentet: I_DAG, kvinneside: !!svar?.kvinneside };
          if (utenfor || svar.dato > I_DAG) return;
          if (svar.res.M.length + svar.res.K.length === 0) return;
          const { raceId, postId, scSerie, sesong: _s, ...rest } = lop;
          await lagre(lop.id, { ...rest, dato: svar.dato, url: svar.url, km: null, hentet: I_DAG, res: svar.res });
        } else {
          const res = await kilde.hentResultater(lop);
          if (res.M.length + res.K.length === 0) return;
          const { kode, arr100, bareKvinner, ...rest } = lop;
          await lagre(lop.id, { ...rest, hentet: I_DAG, res });
        }
        nyttFraKilde.push(lop.id);
      } catch (feil) {
        feilet.push(`${lop.navn}: ${feil.message}`);
      }
    });
  }

  await skrivJson(indeksFil, indeks);
  logg(`${sesongNavn(sesong)}: ${nyttFraKilde.length} løp hentet nå, ${feilet.length} feil`);
  for (const f of feilet.slice(0, 30)) logg(`  feil: ${f}`);
}

// Lagrede løp i en sesong. EQ-løp som ikke lenger er valgt for arrangementet sitt (f.eks. når reglene for
// korte distanser er endret), hoppes over. Filene ligger igjen, og repoets kopi legges tilbake ved hver kjøring.
async function lesSesongLop(sesong) {
  const mappe = path.join(DATA, "lop", sesong);
  if (!existsSync(mappe)) return null;
  const indeks = await lesJson(path.join(mappe, "_indeks.json"), {});
  const filer = (await readdir(mappe)).filter((f) => f.endsWith(".json") && !f.startsWith("_"));
  const lop = (await Promise.all(filer.map((f) => lesJson(path.join(mappe, f))))).filter(Boolean);
  return lop.filter((l) => {
    if (l.kilde !== "eq") return true;
    const kjent = indeks[l.id.split("-").slice(0, 2).join("-")];
    return !kjent?.lop || kjent.lop.includes(l.id);
  });
}

async function lagSesongRanking(sesong) {
  const lop = await lesSesongLop(sesong);
  if (!lop) return null;
  for (const l of lop) if (l.status) lagretStatus.set(l.id, { status: l.status });
  const ranking = lagRanking(lop, { sesong, sesongNavn: sesongNavn(sesong), oppdatert: new Date().toISOString() });
  await skrivJson(path.join(UT, `ranking-${sesong}.json`), ranking);
  logg(`${sesongNavn(sesong)}: ${ranking.lop.length} løp, ${ranking.M.length} menn og ${ranking.K.length} kvinner rangert`);
  rankinger.set(sesong, ranking);
  return { sesong, navn: sesongNavn(sesong), lop: ranking.lop.length, menn: ranking.M.length, kvinner: ranking.K.length };
}

const rankinger = new Map();
let kommendeUt = null; // kommende.json fra denne kjøringen, til forsidens «Neste uke»
// Øk når reglene for hvilke EQ-renn som tas med endres, så alle arrangementer vurderes på nytt
const EQ_VERSJON = 3;
const lagretStatus = new Map(); // løps-id -> { status } (antall brutte m.m. fra EQ Timing)

// Laglogoer lastes ned fra Ski Classics (lagres mellom kjøringene) og publiseres i data/lag/.
// Skriver data/lag.json og returnerer FIS-kode -> lagkode.
let laginfo = {}; // { KODE: { navn, url, logo } } til delingssidene
async function lagLaginfo(sc, sesong) {
  const fisTilLag = new Map();
  const navnTilKode = new Map((sc.lag ?? []).map((l) => [l.navn, l.kode]));
  for (const kj of ["M", "K"]) for (const r of sc[kj] ?? []) if (r[6] && navnTilKode.has(r[1])) fisTilLag.set(String(r[6]), navnTilKode.get(r[1]));
  if (!(sc.lag ?? []).length) return fisTilLag;
  const logoMappe = path.join(DATA, "kommende", "logoer");
  let filer = {};
  try {
    if (UTEN_NETT) {
      const kilder = await lesJson(path.join(logoMappe, "kilder.json"), {});
      for (const [kode, k] of Object.entries(kilder)) filer[kode] = k.fil;
    } else filer = await skiclassics.hentLaglogoer(sc.lag, logoMappe);
    await mkdir(path.join(UT, "lag"), { recursive: true });
    for (const fil of Object.values(filer)) await copyFile(path.join(logoMappe, fil), path.join(UT, "lag", fil));
  } catch (feil) {
    logg(`Laglogoer: ${feil.message}`);
  }
  const lag = {};
  for (const l of sc.lag) lag[l.kode] = { navn: l.navn, url: l.url, logo: filer[l.kode] ? `lag/${filer[l.kode]}` : null };
  await skrivJson(path.join(UT, "lag.json"), { sesong, lag });
  logg(`Laglogoer: ${Object.keys(filer).length} av ${sc.lag.length} lag, ${fisTilLag.size} løpere på Pro Teams`);
  laginfo = lag;
  return fisTilLag;
}

// Kommende renn med påmeldte (EQ Timing, Birken og Ski Classics Pro Teams), rangert ut fra rankingen i fjor og i år.
// Siste versjon lagres så --uten-nett også virker.
//
// EQ Timing skånes: etappene for et renn hentes én gang i døgnet, og påmeldingslistene etter hvor nært rennet er
// (EQ_MAKS_ALDER). Den siste uka før rennet hentes listen hver gang, så de ferskeste påmeldingene kommer med.
const EQ_MAKS_ALDER = [
  { dager: 7, timer: 0 }, // den siste uka: hver gang
  { dager: 30, timer: 6 }, // inntil en måned unna: hver 6. time
  { dager: Infinity, timer: 24 }, // lenger unna: én gang i døgnet
];
const maksAlderTimer = (dato) => {
  const dager = (Date.parse(dato) - Date.parse(I_DAG)) / 86_400_000;
  return EQ_MAKS_ALDER.find((g) => dager <= g.dager).timer;
};
async function lagKommendeRenn() {
  const iaar = sesongFor(new Date());
  const forrigeAr = Number(iaar.slice(0, 4)) - 1;
  const fjor = `${forrigeAr}-${String((forrigeAr + 1) % 100).padStart(2, "0")}`;
  const forfjor = `${forrigeAr - 1}-${String(forrigeAr % 100).padStart(2, "0")}`;
  // Formpoengene bruker de siste tre årene med aldersvekt, som den løpende rankingen
  const brukte = [forfjor, fjor, iaar].filter((s) => rankinger.has(s)).map((s) => ({ sesong: s, data: rankinger.get(s) }));
  if (brukte.length === 0) return;
  const lager = path.join(DATA, "kommende", "pameldte.json");
  let kommende = await lesJson(lager, []);
  if (!UTEN_NETT) {
    try {
      const { til } = sesongPeriode(iaar);
      const arrangementer = await eq.finnKommende({ fra: I_DAG, til });
      const nye = [];
      const eqLagerFil = path.join(DATA, "kommende", "eq-lager.json");
      const eqLager = await lesJson(eqLagerFil, {});
      const naa = Date.now();
      const teller = { hentet: 0, gjenbrukt: 0, etapper: 0 };
      await iParallell(arrangementer, 4, async (arr) => {
        const lagret = eqLager[arr.eqId];
        // Ferske nok påmeldte fra forrige kjøring: brukes som de er
        if (lagret?.rader?.every((r) => "nettside" in r) && lagret.dato === arr.dato && naa - lagret.tid < maksAlderTimer(arr.dato) * 3_600_000) {
          for (const r of lagret.rader) nye.push({ ...r, pamelding: arr.pamelding });
          teller.gjenbrukt++;
          return;
        }
        try {
          // Etappene endres nesten aldri: hentes én gang i døgnet
          let lange = lagret?.etapperDag === I_DAG && (lagret.etapper ?? []).every((e) => "nettside" in e) ? lagret.etapper : null;
          if (!lange) {
            lange = await eq.langeEtapper(arr);
            teller.etapper++;
          }
          const etapper = await eq.hentPameldte(arr, lange);
          teller.hentet++;
          const rader = [];
          for (const et of etapper) {
            rader.push({
              id: eq.lopId(arr, et),
              kilde: "eq",
              navn: eq.lopNavn(arr, et, etapper.length),
              arrangement: arr.navn,
              dato: arr.dato,
              km: et.km,
              land: arr.land,
              sted: arr.sted,
              fis: arr.fis,
              url: `https://live.eqtiming.com/${arr.eqId}#contestants`,
              pamelding: arr.pamelding,
              start: et.forsteStart ?? null,
              tidssone: et.tidssone ?? null,
              nettside: et.nettside ?? null,
              arrangor: et.arrangor ?? null,
              res: { M: et.M, K: et.K },
            });
          }
          nye.push(...rader);
          eqLager[arr.eqId] = { tid: naa, dato: arr.dato, etapperDag: I_DAG, etapper: lange, rader };
        } catch (feil) {
          logg(`  feil: påmeldte ${arr.navn}: ${feil.message}`);
          // Forrige liste er bedre enn ingen
          if (lagret?.rader) for (const r of lagret.rader) nye.push({ ...r, pamelding: arr.pamelding });
        }
      });
      // Renn som er gått eller ikke lenger har påmelding, ryddes bort
      const aktive = new Set(arrangementer.map((a) => String(a.eqId)));
      for (const id of Object.keys(eqLager)) if (!aktive.has(id)) delete eqLager[id];
      await skrivJson(eqLagerFil, eqLager);
      logg(`EQ påmeldte: ${teller.hentet} hentet (${teller.etapper} med etapper), ${teller.gjenbrukt} ferske nok fra forrige kjøring`);
      // Birken: påmeldingslisten er også startlisten
      try {
        for (const l of await birken.finnKommende({ fra: I_DAG, til })) {
          const res = await birken.hentPameldte(l);
          if (res.M.length + res.K.length === 0) continue;
          const { arrId, arr100, ar, ...rest } = l;
          nye.push({ ...rest, res });
        }
      } catch (feil) {
        logg(`  feil: påmeldte Birken: ${feil.message}`);
      }
      // Ski Classics: ingen startlister før rennene. Registrerte Pro Team-løpere brukes som antatt
      // startliste i kommende Pro Tour-renn (renn som har ekte påmeldingsliste fra før hoppes over).
      try {
        const rennFil = path.join(DATA, "kommende", "sc-renn.json");
        let scRenn = await skiclassics.finnKommende({ fra: I_DAG, til });
        if (scRenn.length) await skrivJson(rennFil, scRenn);
        else {
          // Ingen Pro Tour-renn funnet: enten botsjekk, eller at Ski Classics har endret sidene sine
          if (!skiclassics.erBlokkert()) logg("ADVARSEL: fant ingen kommende Pro Tour-renn hos Ski Classics – har sidene endret seg? Bruker siste lagrede kalender.");
          scRenn = (await lesJson(rennFil, [])).filter((r) => r.dato >= I_DAG);
        }
        const proRenn = scRenn.filter(
          (r) => !nye.some((n) => sammeNavn(n.navn, r.navn) && Math.abs(Date.parse(n.dato) - Date.parse(r.dato)) <= 86_400_000),
        );
        if (proRenn.length) {
          const kjonnFil = path.join(DATA, "kommende", "sc-kjonn.json");
          const loperFil = path.join(DATA, "kommende", "sc-lopere.json");
          const kjonn = await lesJson(kjonnFil, {});
          // Kjønn er kjent fra rankingen når løperen har FIS-kode der
          for (const r of rankinger.values()) for (const kj of ["M", "K"]) for (const p of r[kj]) for (const f of p.intern?.fis ?? []) kjonn[f] ??= kj;
          // Pro Team-listen endres sjelden og hentes bare én gang i døgnet
          let lopere = await lesJson(loperFil, { M: [], K: [], lag: [] });
          // Hentes på nytt én gang i døgnet, og når den lagrede listen er fra før logoene ble tatt med
          if (lopere.hentet !== I_DAG || !(lopere.lag ?? []).some((l) => "logo" in l)) {
            const ferske = await skiclassics.hentProTeamLopere(kjonn);
            if (ferske.M.length + ferske.K.length > 0) {
              lopere = { ...ferske, hentet: I_DAG };
              await skrivJson(loperFil, lopere);
            } // ellers svarte ikke Ski Classics: bruk forrige liste
          }
          await skrivJson(kjonnFil, kjonn);
          for (const r of proRenn) if (lopere.M.length + lopere.K.length > 0) nye.push({ ...r, antattListe: true, res: { M: lopere.M, K: lopere.K } });
          // Fjorårets offisielle lagstilling, til sammenligning i lagrankingen
          const fjorAr = Number(iaar.slice(0, 4));
          const stillingFil = path.join(DATA, "kommende", `sc-lagstilling-${fjorAr}.json`);
          if (!existsSync(stillingFil)) {
            const stilling = await skiclassics.hentLagstilling(fjorAr);
            if (stilling.length) await skrivJson(stillingFil, stilling);
          }
        }
      } catch (feil) {
        logg(`  feil: Ski Classics Pro Teams: ${feil.message}`);
      }
      // Ekstra renn uten påmeldingsliste (innsamling/ekstra-renn.json), f.eks. Vasaloppet China: rennsiden hos
      // Ski Classics gir dato og distanse, og de som fullførte forrige utgave er antatt startliste
      try {
        const ekstra = (await lesJson(path.join(HER, "ekstra-renn.json"), { renn: [] })).renn ?? [];
        const ekstraFil = path.join(DATA, "kommende", "ekstra-renn.json");
        const lagretEkstra = await lesJson(ekstraFil, {});
        for (const e of ekstra) {
          let r = await skiclassics.lesRennside(e.url, e.serie).catch(() => null);
          if (r) lagretEkstra[e.url] = r;
          else r = lagretEkstra[e.url] ?? null; // Ski Classics svarte ikke: bruk forrige
          if (!r || r.dato < I_DAG || r.dato > til) continue;
          if (nye.some((n) => sammeNavn(n.navn, r.navn) && Math.abs(Date.parse(n.dato) - Date.parse(r.dato)) <= 86_400_000)) continue;
          const res = forrigeUtgave(rankinger.values(), r.navn, r.dato);
          if (res.M.length + res.K.length === 0) continue;
          // Arrangørens egen nettside kan settes i ekstra-renn.json (ellers Ski Classics-siden)
          nye.push({ ...r, ...(e.nettside ? { nettside: e.nettside, arrangor: e.arrangor ?? null } : {}), antattListe: true, antattFra: res.fra, res: { M: res.M, K: res.K } });
          logg(`Ekstra renn: ${r.navn} ${r.dato}, antatt startliste fra ${res.fra}: ${res.M.length} menn og ${res.K.length} kvinner`);
        }
        await skrivJson(ekstraFil, lagretEkstra);
      } catch (feil) {
        logg(`  feil: ekstra renn: ${feil.message}`);
      }
      kommende = nye;
      await skrivJson(lager, kommende);
    } catch (feil) {
      logg(`Kommende renn: ${feil.message} (bruker forrige liste)`);
    }
  }
  // Pro Teams denne sesongen: hvilke FIS-koder som hører til hvilket lag, og lagenes logoer
  const sc = await lesJson(path.join(DATA, "kommende", "sc-lopere.json"), { lag: [] });
  const fisTilLag = await lagLaginfo(sc, iaar);

  const lagNavn = Object.fromEntries((sc.lag ?? []).map((l) => [l.kode, l.navn]));
  // Er kildenes nettsider angrepet? Da skjules lenkene dit (data/sikkerhet.json)
  const sikkerhetFil = path.join(DATA, "sikkerhet.json");
  let sikkerhet = await lesJson(sikkerhetFil, {});
  if (!UTEN_NETT) {
    sikkerhet = await sjekkKilder(sikkerhet);
    await skrivJson(sikkerhetFil, sikkerhet);
  }
  await skrivJson(path.join(UT, "sikkerhet.json"), sikkerhet);
  const blokkert = blokkerteDomener(sikkerhet);
  if (blokkert.length) logg(`ADVARSEL: lenker skjules til ${blokkert.map((b) => b.domene).join(", ")} (siden er angrepet)`);

  // FIS-poeng i distanse (offisiell FIS-liste) som tillegg i formpoengene
  const fisPoeng = await fis.hentFisPoeng(path.join(DATA, "fis"), { iDag: I_DAG, nett: !UTEN_NETT });
  const ut = lagKommende(brukte, kommende, { oppdatert: new Date().toISOString(), iDag: I_DAG, fisTilLag, lagNavn, fisPoeng, lopende: rullerende });
  if (fisPoeng) ut.fisListe = { navn: fisPoeng.liste, gyldigFra: fisPoeng.gyldigFra, gyldigTil: fisPoeng.gyldigTil };
  logg(`FIS-tillegg: ${["M", "K"].reduce((n, kj) => n + Object.keys(ut.fis?.[kj] ?? {}).length, 0)} løpere med FIS-poeng, ${["M", "K"].reduce((n, kj) => n + Object.values(ut.fis?.[kj] ?? {}).filter((f) => f[2]).length, 0)} der det teller`);
  // Faste lenker lagt inn for hånd (innsamling/lenker.json), f.eks. påmeldingen til et renn
  const faste = await lesJson(path.join(HER, "lenker.json"), {});
  for (const l of ut.lop) {
    const fast = Object.entries(faste).find(([nokkel]) => !nokkel.startsWith("_") && l.side?.startsWith(nokkel))?.[1];
    if (fast?.pamelding) l.pamelding = fast.pamelding;
    if (fast?.url) l.url = fast.url;
    if (fast?.nettside) l.nettside = fast.nettside;
  }
  // Værmelding for renn de neste dagene (MET Norway), med steder langs løypa fra innsamling/vaer-steder.json
  const vaerFil = path.join(DATA, "kommende", "vaer-lager.json");
  const vaerLager = await lesJson(vaerFil, {});
  const vaerSteder = await lesJson(path.join(HER, "vaer-steder.json"), {});
  const vaerPunkter = await leggTilVaer(ut.lop, { lager: vaerLager, steder: vaerSteder, nett: !UTEN_NETT });
  // Snødybde (NVE seNorge i Norge, Open-Meteo ellers) for alle kommende renn
  const snoFil = path.join(DATA, "kommende", "sno-lager.json");
  const snoLager = await lesJson(snoFil, {});
  const snoHentet = await leggTilSno(ut.lop, { lager: snoLager, vaerLager, steder: vaerSteder, iDag: I_DAG, nett: !UTEN_NETT });
  if (!UTEN_NETT) await skrivJson(vaerFil, vaerLager);
  if (!UTEN_NETT) await skrivJson(snoFil, snoLager);
  logg(`Værmelding: ${ut.lop.filter((l) => l.vaer).length} renn (${vaerPunkter} punkter). Snødybde: ${ut.lop.filter((l) => l.sno).length} renn (${snoHentet} punkter hentet)`);
  logg(`Smøretips: ${leggTilSmoring(ut.lop)} renn`);
  // Rennet i media (Google Nyheter og Bing Nyheter)
  const omtaleFil = path.join(DATA, "kommende", "omtale-lager.json");
  const omtaleLager = await lesJson(omtaleFil, {});
  const omtaleHentet = await leggTilOmtale(ut.lop, { lager: omtaleLager, nett: !UTEN_NETT });
  if (!UTEN_NETT) await skrivJson(omtaleFil, omtaleLager);
  logg(`Medieomtale: ${ut.lop.filter((l) => l.media).length} renn (${omtaleHentet} søk)`);
  // Løypekart og profil fra arrangørens nettside (overstyres i lenker.json)
  const loypeFil = path.join(DATA, "kommende", "loype-lager.json");
  const loypeLager = await lesJson(loypeFil, {});
  const loypeHentet = await leggTilLoype(ut.lop, { lager: loypeLager, faste, nett: !UTEN_NETT });
  if (!UTEN_NETT) await skrivJson(loypeFil, loypeLager);
  logg(`Løypekart: ${ut.lop.filter((l) => l.loype?.kart).length} renn med kart, ${ut.lop.filter((l) => l.loype?.profil).length} med profil (${loypeHentet} nettsider sjekket)`);
  // Lenker til angrepne nettsteder skjules også her
  for (const l of ut.lop) {
    if (!l.loype) continue;
    for (const t of ["kart", "profil"]) if (l.loype[t] && erBlokkert(l.loype[t].url, blokkert)) l.loype[t] = null;
    if (!l.loype.kart && !l.loype.profil) delete l.loype;
  }
  const loypeBilder = await lastNedLoypebilder(ut.lop, { mappe: path.join(DATA, "kommende", "loype"), ut: path.join(UT, "loype"), nett: !UTEN_NETT });
  if (loypeBilder) logg(`Løypekart: ${loypeBilder} nye bilder lastet ned`);
  await skrivJson(path.join(UT, "kommende.json"), ut);
  kommendeUt = ut;

  // Prognoser: rankingen for rennet slik den er før start lagres (og låses ved start) for sammenligning med resultatet
  const naaTid = new Date();
  let nyePrognoser = 0;
  for (const l of ut.lop) {
    if (!forStart(l, naaTid, I_DAG)) continue;
    const prognose = lagPrognose(l, ut, naaTid);
    if (!prognose) continue;
    await skrivJson(path.join(DATA, "prognoser", `${l.id}.json`), prognose);
    nyePrognoser++;
  }
  if (nyePrognoser) logg(`Prognoser: ${nyePrognoser} renn lagret før start`);

  // Inneværende sesongs ranking får vite hvilke løpere som er på et Pro Team (ikke fjoråret: lagene har endret seg)
  const iaarRanking = rullerende?.sesong === iaar ? rullerende : rankinger.get(iaar);
  if (iaarRanking && fisTilLag.size) {
    iaarRanking.lag = { M: {}, K: {} };
    for (const kj of ["M", "K"]) {
      iaarRanking[kj].forEach((p, i) => {
        const kode = (p.intern?.fis ?? []).map((f) => fisTilLag.get(String(f))).find(Boolean);
        if (kode) iaarRanking.lag[kj][i] = kode;
      });
    }
    await skrivJson(path.join(UT, `ranking-${iaar}.json`), iaarRanking);
  }
  if (SIDER) {
    try {
      await lagDelesider(ut, { mappe: path.resolve(SIDER), baseUrl: process.env.SIDE_URL || STANDARD_URL, lag: laginfo, blokkert });
    } catch (feil) {
      logg(`Delingssider: ${feil.message}`);
    }
  }

  // Lagranking for Ski Classics Pro Teams (bruker den antatte startlisten med alle Pro Team-løpere)
  // Ski Classics nummererer sesongen etter vinteråret: sesongen 2025/26 er "2026"
  const scFjorAr = Number(iaar.slice(0, 4));
  const fjorStilling = await lesJson(path.join(DATA, "kommende", `sc-lagstilling-${scFjorAr}.json`), []);
  const lagUt = lagLagRanking(ut, { lag: sc.lag ?? [], fjor: fjorStilling, vinterAr: scFjorAr + 1, oppdatert: ut.oppdatert, fjorNavn: sesongNavn(fjor) });
  if (lagUt) {
    await skrivJson(path.join(UT, "lag-ranking.json"), lagUt);
    logg(`Lagranking: ${lagUt.lag.length} Pro Teams`);
  }

  // "Visste du at ..."-fakta øverst på siden
  const fakta = lagFunFacts({ kommende: ut, fjor: rankinger.get(fjor) ?? null, iaar: rankinger.get(iaar) ?? null, iDag: I_DAG, oppdatert: ut.oppdatert });
  await skrivJson(path.join(UT, "fun-facts.json"), fakta);
  logg(`Fun facts: ${fakta.fakta.length}`);
  logg(`Kommende renn: ${ut.lop.length} renn, ${ut.lop.reduce((s, l) => s + l.antall.M + l.antall.K, 0)} påmeldte`);
}

const oversikt = [];
for (const sesong of SESONGER) {
  if (!UTEN_NETT) await samleSesong(sesong);
  const s = await lagSesongRanking(sesong);
  if (s) oversikt.push(s);
}
// Ta med sesonger som er lagret fra før, selv om de ikke ble oppdatert nå
if (existsSync(path.join(DATA, "lop"))) {
  for (const s of (await readdir(path.join(DATA, "lop"))).sort()) {
    if (!oversikt.some((o) => o.sesong === s) && /^\d{4}-\d{2}$/.test(s)) {
      const r = await lagSesongRanking(s);
      if (r) oversikt.push(r);
    }
  }
}
oversikt.sort((a, b) => b.sesong.localeCompare(a.sesong));

// Løpende ranking: inneværende sesong publiseres med alle renn de siste tre årene. Renn fra de siste 12
// månedene teller fullt, eldre teller mindre (halv verdi etter to år, ingenting etter tre).
// rankinger (per sesong, uten fjorårets renn) brukes fortsatt til formpoeng, fun facts og lagranking.
let rullerende = null;
{
  const naa = sesongFor(new Date());
  const fra = new Date(Date.parse(I_DAG) - 3 * 365 * 86_400_000).toISOString().slice(0, 10);
  const alle = [];
  if (existsSync(path.join(DATA, "lop"))) {
    for (const s of (await readdir(path.join(DATA, "lop"))).filter((s) => /^\d{4}-\d{2}$/.test(s))) {
      for (const l of (await lesSesongLop(s)) ?? []) if (l.dato > fra && l.dato <= I_DAG) alle.push(l);
    }
  }
  if (rankinger.has(naa) && alle.length) {
    rullerende = lagRanking(alle, { sesong: naa, sesongNavn: sesongNavn(naa), oppdatert: new Date().toISOString(), refDato: I_DAG });
    rullerende.periode = { fra, til: I_DAG, rullerende: true, aldring: true, fullVekt: new Date(Date.parse(I_DAG) - 365 * 86_400_000).toISOString().slice(0, 10) };
    // Kontroll av sammenslåingen: samme person i ulike arrangementer samme dag tyder på to personer
    for (const kj of ["M", "K"]) {
      const mistenkte = rullerende[kj].filter((p) => {
        const perDag = new Map();
        for (const r of p[7]) {
          const l = rullerende.lop[r[0]];
          if (!perDag.has(l.dato)) perDag.set(l.dato, new Set());
          perDag.get(l.dato).add(l.arrangement || l.navn);
        }
        return [...perDag.values()].some((a) => a.size > 1 && ![...a].every((x) => /birke/i.test(x)) && ![...a].every((x) => /gastein/i.test(x)));
      });
      if (mistenkte.length) logg(`Kontroll (${kj}): ${mistenkte.length} løpere har ulike renn samme dag – ${mistenkte.slice(0, 5).map((p) => p[0]).join(", ")}`);
    }
    await skrivJson(path.join(UT, `ranking-${naa}.json`), rullerende);
    // Ren sesong (uten fjorårets renn) til grunnlaget for formpoeng: plasseringene i kommende.json peker hit
    await skrivJson(path.join(UT, `ranking-${naa}-sesong.json`), rankinger.get(naa));
    const o = oversikt.find((x) => x.sesong === naa);
    if (o) Object.assign(o, { lop: rullerende.lop.length, menn: rullerende.M.length, kvinner: rullerende.K.length, rullerende: true });
    logg(`Løpende ranking (tre år fra ${fra}, eldre enn 12 måneder teller mindre): ${rullerende.lop.length} løp, ${rullerende.M.length} menn og ${rullerende.K.length} kvinner`);
  }
}
await lagKommendeRenn();

// Oppsummering av avsluttede renn: brutte, været under rennet, fakta og saker i media (data/lopinfo-<sesong>.json)
{
  const lagerFil = path.join(DATA, "resultat-lager.json");
  const lager = await lesJson(lagerFil, {});
  const vaerFil = path.join(DATA, "kommende", "vaer-lager.json");
  const vaerLager = await lesJson(vaerFil, {});
  const steder = await lesJson(path.join(HER, "vaer-steder.json"), {});
  const { info, nyeVaer, nyeMedia } = await lagResultatinfo(rankinger, { lagret: lagretStatus, lager, vaerLager, steder, nett: !UTEN_NETT });
  for (const [sesong, data] of info) await skrivJson(path.join(UT, `lopinfo-${sesong}.json`), data);
  if (!UTEN_NETT) {
    await skrivJson(lagerFil, lager);
    await skrivJson(vaerFil, vaerLager);
  }
  const alle = [...info.values()].flatMap((d) => Object.values(d));
  logg(`Resultatinfo: ${alle.length} renn, ${alle.filter((x) => x.vaer).length} med vær, ${alle.filter((x) => x.media).length} med saker i media (${nyeVaer} værsøk, ${nyeMedia} mediesøk nå)`);
}

// Forsiden: renn den neste uken og resultater fra de siste to ukene (data/aktuelt.json, liten fil)
{
  const dag = (n) => new Date(Date.parse(I_DAG) + n * 86_400_000).toISOString().slice(0, 10);
  const neste = (kommendeUt?.lop ?? [])
    .filter((l) => l.dato >= I_DAG && l.dato <= dag(7))
    .map((l) => ({
      id: l.id,
      navn: l.navn,
      dato: l.dato,
      start: l.start?.slice(11, 16) ?? null,
      sted: l.sted ?? null,
      km: l.km ?? null,
      niva: l.niva,
      pameldte: (l.antall?.M ?? 0) + (l.antall?.K ?? 0),
      antatt: !!l.antattListe,
      vaer: l.vaer?.punkter?.[0] ? { ikon: l.vaer.punkter[0].ikon, temp: l.vaer.punkter[0].temp } : null,
      side: l.side ?? null,
    }));
  const siste = [];
  for (const [sesong, r] of rankinger) {
    const vinner = {};
    for (const kj of ["M", "K"]) for (const p of r[kj]) for (const x of p[7]) if (x[1] === 1) (vinner[x[0]] ??= {})[kj] = [p[0], x[2]];
    r.lop.forEach((l, i) => {
      if (l.dato < dag(-14) || l.dato > I_DAG) return;
      siste.push({ id: l.id, sesong, navn: l.navn, dato: l.dato, km: l.km, sted: l.sted, niva: l.niva, fullforte: l.antall.M + l.antall.K, vinnere: vinner[i] ?? {} });
    });
  }
  siste.sort((a, b) => b.dato.localeCompare(a.dato) || b.fullforte - a.fullforte);
  await skrivJson(path.join(UT, "aktuelt.json"), { oppdatert: new Date().toISOString(), iDag: I_DAG, neste, siste });
  logg(`Forsiden: ${neste.length} renn neste uke, ${siste.length} resultater siste to uker`);
}
// Delingssider for resultatene de siste 60 dagene (renn/<adresse>/, samme adresse som før start)
if (SIDER) {
  try {
    // Den løpende rankingen først, så rankingen før og etter rennet blir den samme som i appen
    await lagResultatsider(new Map([...(rullerende ? [["løpende", rullerende]] : []), ...rankinger]), {
      mappe: path.resolve(SIDER),
      dataMappe: UT,
      prognoseMappe: path.join(DATA, "prognoser"),
      baseUrl: process.env.SIDE_URL || STANDARD_URL,
      iDag: I_DAG,
      opptatt: new Set((kommendeUt?.lop ?? []).map((l) => l.side).filter(Boolean)),
    });
  } catch (feil) {
    logg(`Resultatsider: ${feil.message}`);
  }
}

// Prognosene publiseres (de siste 13 månedene) med en oversikt appen slår opp i
try {
  const mappe = path.join(DATA, "prognoser");
  const oversiktP = [];
  if (existsSync(mappe)) {
    const fra = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
    for (const f of (await readdir(mappe)).filter((f) => f.endsWith(".json"))) {
      const p = await lesJson(path.join(mappe, f));
      if (!p?.id || p.dato < fra) continue;
      await skrivJson(path.join(UT, "prognoser", f), p);
      oversiktP.push({ id: p.id, navn: p.navn, dato: p.dato, km: p.km, lagret: p.lagret, antall: { M: p.M.length, K: p.K.length } });
    }
  }
  // Siste live-stilling (med mellomtider) for renn med prognose, til løpsutviklingen på rennsiden
  const liveMappe = path.join(DATA, "live");
  for (const p of oversiktP) {
    const fil = path.join(liveMappe, `${p.id}.json`);
    if (existsSync(fil)) {
      await skrivJson(path.join(UT, "live", `${p.id}.json`), await lesJson(fil));
      p.utvikling = true;
    }
  }
  oversiktP.sort((a, b) => a.dato.localeCompare(b.dato) || a.navn.localeCompare(b.navn));
  await skrivJson(path.join(UT, "prognoser.json"), { oppdatert: new Date().toISOString(), prognoser: oversiktP });
} catch (feil) {
  logg(`ADVARSEL: prognosene ble ikke publisert: ${feil.message}`);
}

// Løypespor (GPX gjort om med innsamling/verktoy/gpx-spor.mjs) til kartet, høydeprofilen og avspillingen
// på rennsiden: innsamling/spor/<løps-id>.json -> data/spor/<løps-id>.json, med oversikt i data/spor.json
try {
  const sporMappe = path.join(HER, "spor");
  const sporOversikt = {};
  if (existsSync(sporMappe)) {
    for (const f of (await readdir(sporMappe)).filter((f) => f.endsWith(".json"))) {
      const s = await lesJson(path.join(sporMappe, f));
      if (!s?.id || !s.punkter?.length) continue;
      await skrivJson(path.join(UT, "spor", f), s);
      sporOversikt[s.id] = { km: s.km, stigning: s.stigning, fall: s.fall, hoyest: s.hoyest, lavest: s.lavest };
    }
  }
  await skrivJson(path.join(UT, "spor.json"), { oppdatert: new Date().toISOString(), spor: sporOversikt });
  logg(`Løypespor: ${Object.keys(sporOversikt).length}`);
} catch (feil) {
  logg(`ADVARSEL: løypesporene ble ikke publisert: ${feil.message}`);
}

// Statistikk: fullførte per renn og sesong, påmeldte til kommende renn (fanen Statistikk)
try {
  const stat = lagStatistikk(rankinger, kommendeUt, { iDag: I_DAG });
  await skrivJson(path.join(UT, "statistikk.json"), stat);
  logg(`Statistikk: ${stat.renn.length} renn, ${stat.paameldt.length} kommende med påmeldte`);
} catch (feil) {
  logg(`ADVARSEL: statistikken ble ikke laget: ${feil.message}`);
}

await skrivJson(path.join(UT, "sesonger.json"), { oppdatert: new Date().toISOString(), sesonger: oversikt.filter((o) => o.lop > 0) });
