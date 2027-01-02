// Kjør: node --test snovill-ranking/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { tidspoeng, bonus, distansevekt, kobleLopere, sammeNavn, slaSammenDuplikater, erLanglop, lagRanking, REGLER } from "../innsamling/poeng.mjs";
import { navnNokkel, snuNavn, tidTilTideler, sesongFor, penNavn } from "../innsamling/felles.mjs";

const rad = (navn, tid, ekstra = {}) => [navn, ekstra.klubb ?? "", ekstra.nasjon ?? "NOR", tid, ekstra.aar ?? null, ekstra.eq ?? null, ekstra.fis ?? null, ekstra.nif ?? null];

test("tidspoeng: vinneren får 100, saktere får mindre", () => {
  assert.equal(tidspoeng(1000, 1000), 100);
  assert.ok(Math.abs(tidspoeng(1000, 1100) - 75.13) < 0.01);
  assert.equal(tidspoeng(1000, 2000), 12.5);
});

test("plasseringsbonus og distansevekt", () => {
  assert.equal(bonus(1), 50);
  assert.equal(bonus(15), 2);
  assert.equal(bonus(16), 0);
  assert.equal(distansevekt(54), 1.0);
  assert.equal(distansevekt(42), 0.9);
  assert.equal(distansevekt(25), 0.8);
  assert.equal(distansevekt(null), 1.0);
});

test("navn: rekkefølge, komma og særnorske bokstaver", () => {
  assert.equal(snuNavn("Fleten, Emilie"), "Emilie Fleten");
  assert.equal(navnNokkel("Alnæs, Anikken Gjerde"), navnNokkel("Anikken Gjerde Alnæs"));
  assert.equal(navnNokkel("Håvard Solås Taugbøl"), navnNokkel("Havard Solas Taugbol"));
  assert.equal(penNavn("TAUGBØL Håvard Solås"), "Taugbøl Håvard Solås");
});

test("tider og sesonger", () => {
  assert.equal(tidTilTideler("2:23:17.7"), 85977);
  assert.equal(tidTilTideler("04:24:26"), 158660);
  assert.equal(tidTilTideler("1:50:22,6"), 66226);
  assert.equal(sesongFor("2026-03-21"), "2025-26");
  assert.equal(sesongFor("2025-08-01"), "2025-26");
  assert.equal(sesongFor("2026-11-21"), "2026-27");
});

test("kobling: FIS-kode slår sammen ulike navneformer, fødselsår skiller navnebrødre", () => {
  const rader = [
    { navn: "Ole Hansen", aar: 1980, eq: 1 },
    { navn: "Ole Hansen", aar: 1995, eq: 2 },
    { navn: "Ole Hansen", aar: 1980, eq: 3 }, // samme person, ny EQ-konto
    { navn: "Anikken Gjerde Alnæs", fis: "3425863" },
    { navn: "Anikken Alnaes Hagen", fis: "3425863" },
    { navn: "Kari Nordmann" },
    { navn: "Kari Nordmann" },
  ];
  const p = kobleLopere(rader);
  assert.equal(p[0], p[2]);
  assert.notEqual(p[0], p[1]);
  assert.equal(p[3], p[4]);
  assert.equal(p[5], p[6]);
});

test("samme løp hos Ski Classics og tidtakeren slås sammen", () => {
  assert.ok(sammeNavn("Holmenkollmarsjen 2026 – Holmenkollmarsjen 52km", "Holmenkollmarsjen"));
  assert.ok(sammeNavn("Furusjøen Rundt-rennet 2026", "Furusjen Rundt-rennet"));
  assert.ok(!sammeNavn("Trysil Skimaraton", "Hafjell Ski Marathon"));
  const eq = { id: "eq-1-1", kilde: "eq", navn: "Holmenkollmarsjen 52km", dato: "2026-02-14", km: 52, res: { M: [rad("Ola Elite", 8600), rad("Per Mosjon", 12000)], K: [] } };
  const sc = { id: "sc-1", kilde: "skiclassics", serie: "challengers", navn: "Holmenkollmarsjen", dato: "2026-02-14", res: { M: [rad("Ola Elite", 8600, { fis: "123" })], K: [] } };
  const ut = slaSammenDuplikater([eq, sc]);
  assert.equal(ut.length, 1);
  assert.equal(ut[0].serie, "challengers");
  assert.equal(ut[0].res.M[0][6], "123");
});

test("rulleski og sprint hos Ski Classics holdes utenfor", () => {
  const res = { M: [rad("A", 100), rad("B", 110), rad("C", 120)], K: [] };
  assert.ok(!erLanglop({ kilde: "skiclassics", navn: "Värnamorullen", dato: "2025-09-01", res }));
  assert.ok(!erLanglop({ kilde: "skiclassics", navn: "Bedřichov Sprint", dato: "2026-01-29", res }));
  assert.ok(erLanglop({ kilde: "skiclassics", navn: "Kangaroo Hoppet", dato: "2025-08-23", res }));
  assert.ok(erLanglop({ kilde: "skiclassics", navn: "Marcialonga", dato: "2026-01-25", res }));
});

test("ranking: menn og kvinner hver for seg, beste 8 teller, pro-løp veier tyngst", () => {
  const lop = [];
  for (let i = 0; i < 10; i++) {
    lop.push({
      id: `t${i}`,
      kilde: "eq",
      navn: `Turrenn ${i}`,
      dato: `2026-02-${String(i + 1).padStart(2, "0")}`,
      km: 50,
      res: { M: [rad("Turrenn Vinner", 100000, { eq: 7 }), rad("Nr To", 101000), rad("Nr Tre", 102000)], K: [rad("Kari Kvinne", 110000, { eq: 9 }), rad("Kvinne To", 120000), rad("Kvinne Tre", 130000)] },
    });
  }
  lop.push({ id: "pro", kilde: "eq", serie: "pro", navn: "Stort løp", dato: "2026-03-01", km: 54, res: { M: [rad("Pro Vinner", 90000), rad("Nr To", 95000), rad("Nr Tre", 96000)], K: [] } });
  const r = lagRanking(lop, { sesong: "2025-26", sesongNavn: "2025/26", oppdatert: "x" });
  const vinner = r.M.find((p) => p[0] === "Turrenn Vinner");
  assert.equal(vinner[5], 10); // ti løp
  assert.equal(vinner[7].filter((x) => x[4]).length, REGLER.besteAntall); // åtte teller
  assert.ok(r.K.every((p) => !r.M.some((m) => m[0] === p[0])));
  const proPoeng = r.M.find((p) => p[0] === "Pro Vinner")[7][0][3];
  const turPoeng = vinner[7][0][3];
  assert.ok(proPoeng > turPoeng);
  // Sortert etter poeng
  for (let i = 1; i < r.M.length; i++) assert.ok(r.M[i - 1][4] >= r.M[i][4]);
});

test("løpende ranking: eldre resultater teller etter alder (100 % i ett år, 50 % etter to, 0 etter tre)", async () => {
  const { aldersvekt } = await import("../innsamling/poeng.mjs");
  assert.equal(aldersvekt(200), 1);
  assert.equal(aldersvekt(365 * 1.5), 0.75);
  assert.equal(aldersvekt(365 * 2), 0.5);
  assert.equal(aldersvekt(365 * 3), 0);
  const lop = (id, dato, vinner) => ({ id, kilde: "eq", navn: `Renn ${id}`, dato, km: 50, res: { M: [rad(vinner, 100000), rad("Nr To", 101000), rad("Nr Tre", 102000)], K: [] } });
  const alle = [lop("gammel", "2025-06-30", "Gammel Vinner"), lop("ny", "2026-06-01", "Ny Vinner"), lop("borte", "2023-12-01", "Borte Vinner")];
  const r = lagRanking(alle, { sesong: "2026-27", sesongNavn: "x", oppdatert: "x", refDato: "2026-12-30" });
  const poeng = (n) => r.M.find((p) => p[0] === n);
  assert.ok(Math.abs(poeng("Gammel Vinner")[4] - poeng("Ny Vinner")[4] * 0.75) < 0.2); // 18 måneder: 75 %
  assert.equal(poeng("Gammel Vinner")[7][0][3], poeng("Ny Vinner")[7][0][3]); // resultatpoengene er uvektet
  assert.equal(poeng("Borte Vinner"), undefined); // over tre år: ute
  assert.ok(Math.abs(r.lop.find((l) => l.id === "gammel").aldring - 0.75) < 0.005);
  assert.equal(r.lop.find((l) => l.id === "ny").aldring, undefined);
});

test("lister uten ekte tider, med plassholdertider eller umulig fart droppes", async () => {
  const { gyldigListe } = await import("../innsamling/poeng.mjs");
  const plassholder = 17500000000000000;
  assert.equal(gyldigListe([rad("A", plassholder), rad("B", plassholder), rad("C", plassholder)], 30).length, 0);
  assert.equal(gyldigListe([rad("A", 500), rad("B", 500), rad("C", 500), rad("D", 500)], 30).length, 0);
  assert.equal(gyldigListe([rad("A", 4580), rad("B", 4600), rad("C", 4700)], 20).length, 0); // 20 km på 7,6 min
  assert.equal(gyldigListe([rad("A", 40000), rad("B", 41000), rad("C", 42000)], 30).length, 3);
});

test("feltstyrken holder seg mellom 0,8 og 1 også med delte plasser", () => {
  const lik = Array.from({ length: 40 }, (_, i) => rad(`Løper ${i}`, 10000 + (i < 20 ? 0 : i)));
  const lop = [
    { id: "a", kilde: "eq", navn: "Likt løp", dato: "2026-02-01", km: 30, res: { M: lik, K: [] } },
    { id: "b", kilde: "eq", navn: "Annet løp", dato: "2026-02-02", km: 30, res: { M: lik.slice(0, 30).map((r, i) => [r[0], "", "NOR", 9000 + i * 10, null, null, null, null]), K: [] } },
  ];
  const r = lagRanking(lop, { sesong: "2025-26", sesongNavn: "2025/26", oppdatert: "x" });
  for (const l of r.lop) if (l.felt.M !== undefined) assert.ok(l.felt.M >= 0.8 && l.felt.M <= 1, `felt ${l.felt.M}`);
});

test("kommende renn: påmeldte kobles mot tidligere sesonger, eldre resultater teller etter alder", async () => {
  const { lagKommende } = await import("../innsamling/kommende.mjs");
  const { aldersvekt } = await import("../innsamling/poeng.mjs");
  const lop = (id, dato, rader) => ({ id, kilde: "eq", navn: `Renn ${id}`, dato, km: 50, res: { M: rader, K: [] } });
  const fjor = lagRanking(
    [lop("a", "2025-07-10", [rad("Ola Fjor", 100000, { eq: 1 }), rad("Per Begge", 101000, { eq: 2 }), rad("Kari Tredje", 102000)])],
    { sesong: "2025-26", sesongNavn: "2025/26", oppdatert: "x" },
  );
  const iaar = lagRanking(
    [lop("b", "2026-12-01", [rad("Per Begge", 100000, { eq: 2 }), rad("Nils Ny", 101000, { eq: 3 }), rad("Kari Tredje", 102000)])],
    { sesong: "2026-27", sesongNavn: "2026/27", oppdatert: "x" },
  );
  const pameldt = [{ id: "eq-9-1", kilde: "eq", navn: "Framtidsrennet", arrangement: "Framtidsrennet", dato: "2027-02-01", km: 50, res: { M: [rad("Ola Fjor", 0, { eq: 1 }), rad("Per Begge", 0, { eq: 2 }), rad("Helt Ukjent", 0)], K: [] } }];
  const k = lagKommende([{ sesong: "2025-26", data: fjor }, { sesong: "2026-27", data: iaar }], pameldt, { oppdatert: "x", iDag: "2026-12-10" });
  assert.equal(k.lop.length, 1);
  const l = k.lop[0];
  assert.equal(l.antall.M, 3);
  assert.equal(l.rangerte.M, 2);
  const forste = k.M[l.pameldte.M[0]];
  assert.equal(forste[0], "Per Begge"); // resultater begge år slår bare i fjor
  const ola = k.M[l.pameldte.M[1]];
  const olaFjor = fjor.M.find((p) => p[0] === "Ola Fjor")[4];
  const vekt = aldersvekt((Date.parse("2026-12-10") - Date.parse("2025-07-10")) / 86_400_000); // 17 måneder: ca. 79 %
  assert.ok(vekt > 0.75 && vekt < 0.85);
  assert.ok(Math.abs(ola[4] - olaFjor * vekt) < 0.2, `${ola[4]} vs ${olaFjor}`);
  assert.equal(k.regler.aldring, true);
  assert.equal(k.regler.ref, "2026-12-10");
  // Plass i den løpende rankingen kobles på ID (Per Begge har eq 2)
  const lopende = lagRanking(
    [lop("c", "2026-11-01", [rad("Nils Ny", 100000, { eq: 3 }), rad("Per Begge", 101000, { eq: 2 }), rad("Kari Tredje", 102000)])],
    { sesong: "2026-27", sesongNavn: "x", oppdatert: "x", refDato: "2026-12-10" },
  );
  const k2 = lagKommende([{ sesong: "2025-26", data: fjor }, { sesong: "2026-27", data: iaar }], pameldt, { oppdatert: "x", iDag: "2026-12-10", lopende });
  const perIdx = k2.M.findIndex((p) => p[0] === "Per Begge");
  assert.equal(k2.plass.M[perIdx], 2);
  assert.equal(k2.plass.M[k2.M.findIndex((p) => p[0] === "Ola Fjor")], undefined);
  assert.deepEqual(l.pameldte.M[2], ["Helt Ukjent", "", null]);
  assert.ok(l.styrke.M > 0 && l.styrke.M <= 100);
});

test("lagranking: to beste av hvert kjønn, 50 % ungdom og emerging land, Pro Team-poeng etter plass", async () => {
  const { lagLagRanking, championPoeng } = await import("../innsamling/lagranking.mjs");
  // Løpere: [navn, klubb (lag), nasjon, født, formpoeng, ...]
  const kommende = {
    sesonger: [{ navn: "2025/26" }],
    M: [
      ["A1", "Lag A", "NOR", 1990, 500],
      ["B1", "Lag B", "NOR", 1990, 400],
      ["A2", "Lag A", "NOR", 1990, 300],
      ["B2", "Lag B", "CZE", 2005, 200],
      ["A3", "Lag A", "NOR", 1990, 100],
    ],
    K: [
      ["AK", "Lag A", "SWE", 1990, 300],
      ["BK", "Lag B", "NOR", 1990, 200],
    ],
    lop: [{ dato: "2026-12-11", antattListe: true, pameldte: { M: [0, 1, 2, 3, 4], K: [0, 1, ["Ny", "Lag B", null]] } }],
  };
  const r = lagLagRanking(kommende, { fjor: [{ plass: 3, navn: "Lag B", kode: "B", poeng: 900 }], vinterAr: 2027, oppdatert: "x", fjorNavn: "2025/26" });
  const a = r.lag.find((l) => l.navn === "Lag A");
  const b = r.lag.find((l) => l.navn === "Lag B");
  // Lag A: menn plass 1 og 3, kvinne plass 1 (bare én kvinne)
  assert.equal(a.lagsum, championPoeng(1) + championPoeng(3) + championPoeng(1));
  // Lag B: menn plass 2 og 4, kvinner plass 2 og 3 (ukjent), + 50 % ungdom og 50 % emerging (B2, født 2005, CZE)
  assert.equal(b.lagsum, championPoeng(2) + championPoeng(4) + championPoeng(2) + championPoeng(3) + 0.5 * championPoeng(4) + 0.5 * championPoeng(4));
  // Lag B har høyest lagsum (to kvinner og bonusene), og får 200 Pro Team-poeng
  assert.ok(b.lagsum > a.lagsum);
  assert.equal(b.plass, 1);
  assert.equal(b.proTeamPoeng, 200);
  assert.equal(a.proTeamPoeng, 180);
  assert.deepEqual(b.fjor, { plass: 3, poeng: 900 });
  assert.equal(a.fjor, null);
});

test("distanse som gir urealistisk vinnerfart regnes som ukjent", () => {
  const lop = [{ id: "eq-1-1", kilde: "eq", navn: "Feil distanse", dato: "2026-02-01", km: 32, res: { M: [rad("A", 48 * 600), rad("B", 50 * 600), rad("C", 52 * 600)], K: [] } }];
  const r = lagRanking(lop, { sesong: "2025-26", sesongNavn: "2025/26", oppdatert: "x" });
  assert.equal(r.lop[0].km, null); // 32 km på 48 min = 40 km/t
  const ok = [{ id: "eq-2-1", kilde: "eq", navn: "Riktig distanse", dato: "2026-02-01", km: 18, res: { M: [rad("A", 48 * 600), rad("B", 50 * 600), rad("C", 52 * 600)], K: [] } }];
  assert.equal(lagRanking(ok, { sesong: "2025-26", sesongNavn: "2025/26", oppdatert: "x" }).lop[0].km, 18);
});

test("seeding: like store puljer etter formpoeng, maks per pulje og uten plass", async () => {
  const { createRequire } = await import("node:module");
  const { seedPuljer, puljerTilCsv } = createRequire(import.meta.url)("../seeding.js");
  const lopere = Array.from({ length: 23 }, (_, i) => ({ navn: `L${String(i).padStart(2, "0")}`, form: i < 20 ? 200 - i : 0 }));
  // 23 løpere i 5 puljer: 5, 5, 5, 4, 4 – sterkeste først, uten formpoeng sist
  const r = seedPuljer(lopere, 5, 10);
  assert.deepEqual(r.puljer.map((p) => p.lopere.length), [5, 5, 5, 4, 4]);
  assert.equal(r.puljer[0].lopere[0].form, 200);
  assert.equal(r.puljer[4].lopere.at(-1).form, 0);
  assert.equal(r.utenPlass.length, 0);
  // Rekkefølgen er bevart på tvers av puljene
  const alle = r.puljer.flatMap((p) => p.lopere.map((l) => l.form));
  assert.deepEqual(alle, [...alle].sort((a, b) => b - a));
  // For få plasser: 3 puljer à maks 6 = 18 plasser, 5 uten plass, trenger 4 puljer
  const t = seedPuljer(lopere, 3, 6);
  assert.deepEqual(t.puljer.map((p) => p.lopere.length), [6, 6, 6]);
  assert.equal(t.utenPlass.length, 5);
  assert.equal(t.trengerPuljer, 4);
  // CSV med semikolon og BOM
  const csv = puljerTilCsv(t, [{ navn: "Navn", verdi: (x) => x.navn }]);
  assert.ok(csv.startsWith("﻿Pulje;Nr i pulje;Navn"));
  assert.ok(csv.includes("\r\nPulje 1;1;L00"));
  assert.ok(csv.includes("Uten plass;;"));
});

test("seeding med eget navn og antall per pulje fyller puljene i rekkefølge", async () => {
  const { createRequire } = await import("node:module");
  const { seedPuljerTilpasset, seedPuljer, puljerTilCsv } = createRequire(import.meta.url)("../seeding.js");
  const lopere = Array.from({ length: 20 }, (_, i) => ({ navn: `L${String(i).padStart(2, "0")}`, form: 100 - i }));
  const r = seedPuljerTilpasset(lopere, [{ navn: "Elite", antall: 3 }, { navn: "", antall: 10 }, { navn: "Bølge 3 – 09:00", antall: 4 }]);
  assert.deepEqual(r.puljer.map((p) => p.navn), ["Elite", "Pulje 2", "Bølge 3 – 09:00"]);
  assert.deepEqual(r.puljer.map((p) => p.lopere.length), [3, 10, 4]);
  assert.equal(r.puljer[0].lopere[0].form, 100);
  assert.equal(r.utenPlass.length, 3);
  assert.equal(r.mangler, 3);
  assert.equal(r.kapasitet, 17);
  // Ledige plasser: siste pulje blir ikke full
  const ledig = seedPuljerTilpasset(lopere, [{ antall: 15 }, { antall: 15 }]);
  assert.deepEqual(ledig.puljer.map((p) => p.lopere.length), [15, 5]);
  assert.equal(ledig.mangler, 0);
  // Puljenavn i CSV
  const csv = puljerTilCsv(r, [{ navn: "Navn", verdi: (x) => x.navn }]);
  assert.ok(csv.includes("\r\nElite;1;L00"));
  assert.ok(csv.includes("\r\nBølge 3 – 09:00;1;L13"));
  // Like store puljer får standardnavn
  assert.equal(seedPuljer(lopere, 2, 10).puljer[1].navn, "Pulje 2");
});

test("Ski Classics: prolog teller med lav vekt, criterium fullt, sprint og lagtempo holdes utenfor", () => {
  const liste = (start) => [rad("A", start), rad("B", start + 30), rad("C", start + 60)];
  const sc = (id, navn, start) => ({ id, kilde: "skiclassics", serie: "pro", navn, dato: "2026-12-13", km: null, res: { M: liste(start), K: [] } });
  const r = lagRanking(
    [
      sc("sc-1", "Bad Gastein Prologue", 1500), // 2,5 min
      sc("sc-2", "Bad Gastein Criterium", 45000), // 75 min
      sc("sc-3", "Bedřichov Sprint", 1800),
      sc("sc-4", "Pro Team Tempo", 9000),
      sc("sc-5", "Orsa Grönklitt ITT", 70000), // lang tempo, ~2 t
    ],
    { sesong: "2026-27", sesongNavn: "2026/27", oppdatert: "x" },
  );
  const niva = Object.fromEntries(r.lop.map((l) => [l.navn, l.niva]));
  assert.deepEqual(niva, { "Bad Gastein Prologue": "kort", "Bad Gastein Criterium": "pro", "Orsa Grönklitt ITT": "pro" });
  const prolog = r.lop.find((l) => l.niva === "kort");
  const crit = r.lop.find((l) => l.navn === "Bad Gastein Criterium");
  assert.ok(prolog.vekt.M <= REGLER.niva.kort && crit.vekt.M > prolog.vekt.M * 2);
});

test("nasjonsranking: topp 10 per kjønn, begge kjønn teller likt, seire og pall", async () => {
  const { createRequire } = await import("node:module");
  const { lagNasjonsranking, flagg } = createRequire(import.meta.url)("../nasjoner.js");
  // Løper = [navn, klubb, nasjon, født, poeng, antallLøp, bestePlass, resultater [li, plass, tid, poeng, teller]]
  const p = (navn, nasjon, poeng, plass = 10) => [navn, "", nasjon, null, poeng, 1, plass, [[0, plass, 1000, poeng, 1]]];
  const data = {
    // 12 svenske menn: bare de 10 beste teller (100 + 99 + … + 91)
    M: [...Array.from({ length: 12 }, (_, i) => p(`S${i}`, "SWE", 100 - i, i === 0 ? 1 : 10)), p("N1", "NOR", 50, 2), p("Ukjent", null, 40)],
    K: [p("NK1", "NOR", 300, 1), p("SK1", "SWE", 20, 3)],
  };
  const r = lagNasjonsranking(data);
  const sweM = r.M.find((n) => n.nasjon === "SWE");
  assert.equal(sweM.poeng, 955); // 100+99+…+91
  assert.equal(sweM.antall, 12);
  assert.equal(sweM.seire, 1);
  assert.equal(r.M.length, 2); // løper uten nasjon er ikke med
  // Alle: menn + kvinner. Norge: 50 + 300 = 350, Sverige: 955 + 20 = 975
  assert.deepEqual(r.alle.map((n) => [n.nasjon, n.poeng]), [["SWE", 975], ["NOR", 350]]);
  assert.equal(r.alle.find((n) => n.nasjon === "NOR").pall, 2);
  assert.equal(r.K[0].nasjon, "NOR");
  assert.equal(flagg("NOR"), "🇳🇴");
  assert.equal(flagg("XXX"), "");
});

test("delingssider: fast adresse, Open Graph-tagger og favoritter", async () => {
  const { sidenavn } = await import("../innsamling/kommende.mjs");
  const { lagDelesider } = await import("../innsamling/delesider.mjs");
  const { mkdtemp, readFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  assert.equal(sidenavn("Romjulsrennet Sjusjøen", "2026-12-30"), "romjulsrennet-sjusjoen-2026-12-30");
  const kommende = {
    oppdatert: "2026-12-28T10:00:00.000Z",
    regler: { beste: 8, fjorVekt: 0.75 },
    sesonger: [{ navn: "2025/26" }, { navn: "2026/27" }],
    M: [["Ola <Nordmann>", "IL Test", "NOR", 1990, 500.5]],
    K: [["Kari Nordmann", "IL Test", "NOR", 1992, 400]],
    lop: [{ id: "eq-1-2", side: "testrennet-2027-01-10", navn: "Testrennet", dato: "2027-01-10", km: 42, sted: "Sjusjøen", niva: "turrenn", url: "https://eksempel.no", antall: { M: 2, K: 1 }, rangerte: { M: 1, K: 1 }, styrke: { M: 12.3, K: 4 }, pameldte: { M: [0, ["Ukjent", "", null]], K: [0] } }],
  };
  const mappe = await mkdtemp(path.join(tmpdir(), "delesider-"));
  try {
    await lagDelesider(kommende, { mappe, baseUrl: "https://eksempel.no/r/" });
    const html = await readFile(path.join(mappe, "testrennet-2027-01-10", "index.html"), "utf8");
    assert.ok(html.includes('<meta property="og:url" content="https://eksempel.no/r/renn/testrennet-2027-01-10/">'));
    assert.ok(html.includes('property="og:image"'));
    assert.ok(html.includes("Ola &lt;Nordmann&gt;")); // navn escapes
    assert.ok(html.includes("?renn=eq-1-2"));
    assert.ok((await readFile(path.join(mappe, "index.html"), "utf8")).includes("testrennet-2027-01-10/"));
  } finally {
    await rm(mappe, { recursive: true, force: true });
  }
});

test("grunnlag: snittet av de 4 beste vektede løpspoengene gir formpoengene", async () => {
  const { createRequire } = await import("node:module");
  const { beregnGrunnlag, grunnlagHtml } = createRequire(import.meta.url)("../grunnlag.js");
  const lop = Array.from({ length: 6 }, (_, i) => ({ navn: `Renn ${i}`, dato: `2026-0${i + 1}-01`, km: 50 }));
  const fjor = { lop, M: [["A", "", "NOR", 1990, 0, 6, 1, lop.map((_, i) => [i, 1, 36000, 100 + i, 1])]] };
  const iaar = { lop, M: [["A", "", "NOR", 1990, 0, 4, 1, [0, 1, 2, 3].map((i) => [i, 2, 36000, 90, 1])]] };
  const g = beregnGrunnlag([{ sesong: "2025-26", navn: "2025/26", data: fjor }, { sesong: "2026-27", navn: "2026/27", data: iaar }], "M", [1, 1], { fjorVekt: 0.75, beste: 4 });
  assert.equal(g.rader.length, 10);
  assert.equal(g.rader.filter((r) => r.teller).length, 4);
  // De 4 beste vektede: 4 × 90 i år (fjorårets 105 × 0,75 = 78,75 er lavere) -> snitt 90
  assert.equal(g.sum, 90);
  assert.ok(grunnlagHtml(g, (x) => String(x), String).includes("teller-ikke"));
  assert.ok(grunnlagHtml(beregnGrunnlag([], "M", []), String, String).includes("Ingen resultater"));
});

test("kobling: mellomnavn som forbokstav med samme fødselsår er samme person", async () => {
  const { kobleLopere } = await import("../innsamling/poeng.mjs");
  const k = kobleLopere([
    { navn: "Kristian A Kjonerud", klubb: "Lyn Ski", aar: 1994 },
    { navn: "Kristian Andresen Kjonerud", klubb: "Lillehammer Skiklub", aar: 1994 },
    { navn: "Kristian B Kjonerud", klubb: "", aar: 1994 }, // annen forbokstav
    { navn: "Kristian A Kjonerud", klubb: "", aar: 1980 }, // annet fødselsår
  ]);
  assert.equal(k[0], k[1]);
  assert.notEqual(k[2], k[1]);
  assert.notEqual(k[3], k[1]);
});

test("rennfakta: fjorårsvinner, eldste, klubb og kilometer", async () => {
  const { lagRennfakta } = await import("../innsamling/rennfakta.mjs");
  const fjor = { sesong: "2025-26", data: { lop: [{ navn: "Testrennet", dato: "2026-01-10", km: 30 }] } };
  const person = (navn, fodt, klubb, plass) => ({ navn, fodt, klubb, nasjon: "NOR", form: plass ? 100 - plass : 0, historikk: plass ? [{ sesong: 0, person: [navn, klubb, "NOR", fodt, 0, 1, 1, [[0, plass, 36000, 50, 1]]] }] : [] });
  const M = [person("Ola Vinner", 1990, "IL Test", 1), person("Per Andre", 1950, "IL Test", 2), person("Ola Tredje", 2010, "IL Test", 0)];
  const l = { navn: "Testrennet", dato: "2027-01-09", km: 30, land: "NOR" };
  const fakta = lagRennfakta(l, { M, K: [] }, { rankinger: [fjor] });
  const tekst = fakta.map((f) => `${f.tall} ${f.tekst} ${f.detalj}`).join(" | ");
  assert.ok(tekst.includes("Ola Vinner vant i fjor"), tekst);
  assert.ok(tekst.includes("77 år eldste påmeldte: Per Andre"), tekst);
  assert.ok(tekst.includes("3 påmeldte fra IL Test"), tekst);
  assert.ok(tekst.includes("90 km går feltet til sammen"), tekst);
  assert.equal(lagRennfakta(l, { M: [], K: [] }, { rankinger: [] }).length, 0);
});

test("sikkerhet: lenker til angrepne domener (og underdomener) skjules", async () => {
  const { erBlokkert, blokkerteDomener } = await import("../innsamling/sikkerhet.mjs");
  const domener = blokkerteDomener({ "eqtiming.com": { blokkert: true, unntak: ["signup.eqtiming.com"] }, "signup.eqtiming.com": { blokkert: false }, "birken.no": { blokkert: false } });
  assert.deepEqual(domener, [{ domene: "eqtiming.com", unntak: ["signup.eqtiming.com"] }]);
  assert.ok(erBlokkert("https://live.eqtiming.com/81714#contestants", domener));
  assert.ok(erBlokkert("https://www.eqtiming.com/81714", domener));
  // Påmeldingen er et eget system og sjekkes for seg
  assert.ok(!erBlokkert("https://signup.eqtiming.com/?Event=brottumil", domener));
  assert.ok(erBlokkert("https://signup.eqtiming.com/?Event=1", blokkerteDomener({ "signup.eqtiming.com": { blokkert: true } })));
  assert.ok(!erBlokkert("https://www.birken.no/", domener));
  assert.ok(!erBlokkert("https://ikke-eqtiming.com/", domener));
  assert.ok(!erBlokkert("ugyldig", domener));
});

test("sikkerhet: angrepet side holdes i karantene i 12 timer etter at den er ren", async () => {
  const { sjekkKilder } = await import("../innsamling/sikkerhet.mjs");
  const orig = globalThis.fetch;
  globalThis.fetch = async () => new Response("<html><body>ren side</body></html>");
  try {
    const nylig = new Date(Date.now() - 2 * 3_600_000).toISOString();
    const lenge = new Date(Date.now() - 13 * 3_600_000).toISOString();
    const a = await sjekkKilder({ "eqtiming.com": { blokkert: true, sjekket: nylig } });
    assert.equal(a["eqtiming.com"].blokkert, true); // ren, men i karantene
    const b = await sjekkKilder({ "eqtiming.com": { blokkert: true, sistFunnet: lenge } });
    assert.equal(b["eqtiming.com"].blokkert, false); // ren lenge nok
    globalThis.fetch = async () => new Response('<div id="eqov"><iframe id="eqifr" src="/zz_eq_landing.html"></iframe></div>');
    const c = await sjekkKilder({});
    assert.equal(c["eqtiming.com"].blokkert, true);
  } finally {
    globalThis.fetch = orig;
  }
});

test("vær: lokal starttid, punkter langs løypa og visning", async () => {
  const { lokalTilUtc, leggTilVaer, symbolInfo, foretips } = await import("../innsamling/vaer.mjs");
  const { createRequire } = await import("node:module");
  const { vaerHtml } = createRequire(import.meta.url)("../vaer.js");
  // Vintertid i Norge er UTC+1, sommertid UTC+2
  assert.equal(new Date(lokalTilUtc("2027-03-20T08:00", "Europe/Oslo")).toISOString(), "2027-03-20T07:00:00.000Z");
  assert.equal(new Date(lokalTilUtc("2027-04-17T10:00", "Europe/Oslo")).toISOString(), "2027-04-17T08:00:00.000Z");
  assert.equal(symbolInfo("lightsnow").tekst, "Lett snø");
  assert.equal(symbolInfo("fair_day").tekst, "Lettskyet");
  assert.match(foretips(2, 0, "rain"), /klister/);

  // Prognose time for time: temperaturen synker 1 grad per time fra 0 grader kl. 06 UTC
  const serie = Array.from({ length: 24 }, (_, i) => ({
    time: new Date(Date.UTC(2027, 2, 20, i)).toISOString(),
    data: { instant: { details: { air_temperature: 6 - i, wind_speed: 3, wind_from_direction: 90 } }, next_1_hours: { summary: { symbol_code: "cloudy" }, details: { precipitation_amount: 0 } } },
  }));
  const orig = globalThis.fetch;
  let kall = 0;
  globalThis.fetch = async (url) => {
    kall++;
    assert.match(String(url), /api\.met\.no/);
    return new Response(JSON.stringify({ properties: { meta: { updated_at: "2027-03-19T10:00:00Z" }, timeseries: serie } }), { headers: { expires: new Date(Date.now() + 3_600_000).toUTCString() } });
  };
  try {
    const lop = [{ navn: "Birkebeinerrennet", side: "birkebeinerrennet-2027-03-20", dato: "2027-03-20", km: 54 }];
    const steder = { birkebeinerrennet: { start: "08:00", punkter: [{ navn: "Rena", km: 0, lat: 61.13, lon: 11.37 }, { navn: "Lillehammer", km: 54, lat: 61.13, lon: 10.51 }] } };
    const lager = {};
    await leggTilVaer(lop, { lager, steder, naa: Date.parse("2027-03-18T12:00:00Z") });
    const v = lop[0].vaer;
    assert.equal(v.start, "08:00");
    assert.equal(v.startAnslatt, false);
    assert.equal(v.punkter[0].temp, -1); // kl. 07 UTC
    assert.equal(v.punkter[1].klokke, "11:36"); // 54 km i 15 km/t
    assert.equal(v.punkter[1].temp, -5); // nærmeste time 11 UTC (10:36 UTC)
    assert.ok(v.timer.length >= 5);
    // Lagret prognose brukes til den går ut
    const for_ = kall;
    await leggTilVaer([{ ...lop[0], vaer: undefined }], { lager, steder, naa: Date.parse("2027-03-18T12:00:00Z") });
    assert.equal(kall, for_);
    // Renn mer enn 10 dager fram får ingen værmelding
    const langt = [{ ...lop[0], vaer: undefined }];
    await leggTilVaer(langt, { lager, steder, naa: Date.parse("2027-03-01T12:00:00Z") });
    assert.equal(langt[0].vaer, undefined);
    const html = vaerHtml(v, (s) => String(s));
    assert.match(html, /Langs løypa/);
    assert.match(html, /Lillehammer/);
    assert.match(vaerHtml(null, String, { dato: "2027-03-20" }), /under 10 dager/);
  } finally {
    globalThis.fetch = orig;
  }
});

test("snødybde: UTM33 og NVE-serie; omtale: filtrering av nyhetssaker", async () => {
  const { tilUtm33, leggTilSno } = await import("../innsamling/snodybde.mjs");
  const { lesRss, sokeord, kjerne } = await import("../innsamling/omtale.mjs");
  // Oslo sentrum i UTM33 (EUREF89): ca. 262 560 / 6 649 440
  const u = tilUtm33(59.9139, 10.7522);
  assert.ok(Math.abs(u.x - 262560) < 50 && Math.abs(u.y - 6649440) < 50, JSON.stringify(u));

  const orig = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /gts\.nve\.no\/api\/GridTimeSeries\/\d+\/\d+\/2026-12-21\/2027-01-07\/sd\.json/);
    return new Response(JSON.stringify({ NoDataValue: 65535, Altitude: 838, Data: Array.from({ length: 18 }, (_, i) => 20 + i) }));
  };
  try {
    const lop = [{ navn: "Romjulsrennet", side: "romjulsrennet-sjusjoen-2026-12-30", dato: "2026-12-30", land: "NOR" }];
    const steder = { "romjulsrennet-sjusjoen": { punkter: [{ navn: "Sjusjøen", km: 0, lat: 61.153, lon: 10.6918 }] } };
    await leggTilSno(lop, { lager: {}, vaerLager: {}, steder, iDag: "2026-12-28" });
    assert.deepEqual([lop[0].sno.idag, lop[0].sno.uke, lop[0].sno.renndag, lop[0].sno.hoyde], [27, 7, 29, 838]);
  } finally {
    globalThis.fetch = orig;
  }

  assert.equal(kjerne("Skeikampenrennet – 28 km"), "Skeikampenrennet");
  assert.deepEqual(sokeord("Marka Rundt – Trim"), ["Marka", "Rundt"]);
  const sak = (t, k = "Kondis") => `<item><title>${t} - ${k}</title><link>https://news.google.com/a</link><pubDate>${new Date().toUTCString()}</pubDate><source url="x">${k}</source></item>`;
  const xml = `<rss>${sak("Alt ligger til rette for et skarpt Romjulsrenn")}${sak("Marka, Tryvann | Flytebrygger")}${sak("Marka Rundt flyttes")}${sak("Resultater HalvBirken sykkel 2026")}${sak("Gammel sak").replace(/<pubDate>[^<]+/, "<pubDate>Mon, 01 Jan 2024 10:00:00 GMT")}</rss>`;
  assert.deepEqual(lesRss(xml, sokeord("Romjulsrennet Sjusjøen")).map((s) => s.tittel), ["Alt ligger til rette for et skarpt Romjulsrenn"]);
  assert.deepEqual(lesRss(xml, sokeord("Marka Rundt – Trim")).map((s) => s.tittel), ["Marka Rundt flyttes"]);
  assert.deepEqual(lesRss(xml, sokeord("HalvBirken ski")), []);
  assert.equal(lesRss(xml, sokeord("Romjulsrennet"))[0].kilde, "Kondis");
});

test("FIS-tillegg: omregning, navnenøkkel, zip og grunnlaget teller bare når det løfter snittet", async () => {
  const { fisTilForm } = await import("../innsamling/kommende.mjs");
  const { navnenokkel, pakkUt } = await import("../innsamling/kilder/fis.mjs");
  const { createRequire } = await import("node:module");
  const { deflateRawSync } = await import("node:zlib");
  const { beregnGrunnlag } = createRequire(import.meta.url)("../grunnlag.js");
  assert.ok(fisTilForm(30, "M") > fisTilForm(100, "M") && fisTilForm(100, "M") > fisTilForm(800, "M"));
  assert.equal(Math.round(fisTilForm(60, "M")), 93);
  assert.equal(fisTilForm(0, "M"), fisTilForm(5, "M")); // 0 poeng gir ikke uendelig
  assert.equal(navnenokkel("M", "SANDVIK Edvard", 2003), navnenokkel("M", "Edvard Sandvik", 2003));
  assert.equal(navnenokkel("K", "Hedvig Ragnhild DOKSRØD", 2004), navnenokkel("K", "Doksrod Hedvig Ragnhild", 2004));

  // Liten zip med én komprimert fil
  const data = Buffer.from("Listid\tListname\n1\tTest\n");
  const komp = deflateRawSync(data);
  const navn = Buffer.from("CC1hdr.csv");
  const lokal = Buffer.alloc(30);
  lokal.writeUInt32LE(0x04034b50, 0); lokal.writeUInt16LE(8, 8); lokal.writeUInt32LE(komp.length, 18); lokal.writeUInt32LE(data.length, 22); lokal.writeUInt16LE(navn.length, 26);
  const sentral = Buffer.alloc(46);
  sentral.writeUInt32LE(0x02014b50, 0); sentral.writeUInt16LE(8, 10); sentral.writeUInt32LE(komp.length, 20); sentral.writeUInt32LE(data.length, 24); sentral.writeUInt16LE(navn.length, 28); sentral.writeUInt32LE(0, 42);
  const katalogStart = lokal.length + navn.length + komp.length;
  const slutt = Buffer.alloc(22);
  slutt.writeUInt32LE(0x06054b50, 0); slutt.writeUInt16LE(1, 8); slutt.writeUInt16LE(1, 10); slutt.writeUInt32LE(sentral.length + navn.length, 12); slutt.writeUInt32LE(katalogStart, 16);
  const zip = Buffer.concat([lokal, navn, komp, sentral, navn, slutt]);
  assert.equal(pakkUt(zip)["CC1hdr.csv"].toString(), data.toString());

  // Grunnlaget: tre resultater (100, 80, 60) og FIS-ekvivalent 90 som løfter snittet fra 80 til 82,5
  const sesonger = [{ sesong: "2026-27", navn: "2026/27", data: { lop: [{ navn: "A", dato: "2026-12-01" }, { navn: "B", dato: "2026-12-02" }, { navn: "C", dato: "2026-12-03" }], M: [["X", "", "NOR", 2000, 0, 3, 0, [[0, 1, 1, 100, 1], [1, 1, 1, 80, 1], [2, 1, 1, 60, 1]]]] } }];
  const g = beregnGrunnlag(sesonger, "M", [1], { fis: [40, 90, 1], fisVekt: 0.7 });
  assert.equal(g.sum, 82.5);
  assert.equal(g.rader.filter((r) => r.teller).length, 4);
  // FIS som ville senket snittet, teller ikke
  const g2 = beregnGrunnlag(sesonger, "M", [1], { fis: [900, 30, 0], fisVekt: 0.7 });
  assert.equal(g2.sum, 80);
  assert.equal(g2.rader.find((r) => r.fis).teller, false);
});

test("løypekart: klassifisering, største bildestørrelse, gamle kart og visning", async () => {
  const { velgLoypefiler } = await import("../innsamling/loypekart.mjs");
  const { createRequire } = await import("node:module");
  const { loypeHtml } = createRequire(import.meta.url)("../vaer.js");
  const v = velgLoypefiler(
    [
      "https://a.no/wp-content/uploads/2026/06/Sparkarta_1080x1350-768x960.jpg",
      "https://a.no/wp-content/uploads/2026/06/Sparkarta_1080x1350-240x300.jpg",
      "https://a.no/wp-content/uploads/2026/06/Banprofil.jpg",
      "https://a.no/wp-content/uploads/2014/01/Loypekart_2014.png",
      "https://a.no/wp-content/uploads/logo-kart.png",
      "https://a.no/wp-content/uploads/2026/flykt_birken_vasa_seed_2027.png",
    ],
    { iAar: 2026 },
  );
  assert.equal(v.kart.url, "https://a.no/wp-content/uploads/2026/06/Sparkarta_1080x1350-768x960.jpg");
  assert.equal(v.profil.url, "https://a.no/wp-content/uploads/2026/06/Banprofil.jpg");
  assert.equal(velgLoypefiler(["https://a.no/2014/Loypekart_2014.png"], { iAar: 2026 }).kart, null);
  const html = loypeHtml({ kart: { url: "https://a.no/k.png", bilde: "loype/abc.png" }, profil: { url: "https://a.no/p.pdf", pdf: true }, kilde: "https://www.a.no/renn" }, String, { prefiks: "../../data/" });
  assert.match(html, /src="\.\.\/\.\.\/data\/loype\/abc\.png"/);
  assert.match(html, /Løypeprofil \(PDF\)/);
  assert.match(html, />a\.no</);
  assert.equal(loypeHtml(null, String), "");
});

test("smøretips: føre, teknikk, glid og feste", async () => {
  const { lagSmoretips, teknikk } = await import("../innsamling/smoring.mjs");
  const { snohistorikk } = await import("../innsamling/snodybde.mjs");
  const { createRequire } = await import("node:module");
  const { smoreHtml } = createRequire(import.meta.url)("../vaer.js");
  const vaer = (temp, symbol = "cloudy", nedbor = 0) => ({ start: "10:00", punkter: [{ temp, symbol, nedbor }], timer: [{ klokke: "11:00", temp, symbol, nedbor }] });
  // Kald nysnø: blå/grønn festevoks
  const kald = lagSmoretips({ navn: "Test klassisk", km: 30, vaer: vaer(-12, "snow", 1) });
  assert.equal(kald.fore, "nysno");
  assert.match(kald.feste[0].navn, /Grønn festevoks/);
  assert.match(kald.glid.alternativer[0].navn, /Grønn/);
  // Mildvær siste uke, nå kaldt uten nysnø: klister
  const s = { tm: { "2027-01-10": -6, "2027-01-09": -4, "2027-01-08": 3 }, nysno: {}, vann: { "2027-01-08": 5 } };
  const fore = snohistorikk(s, "2027-01-10");
  assert.deepEqual(fore, { tm: -6, nysno3: 0, sidenNysno: null, mild: true, vatRenndag: false });
  const frossen = lagSmoretips({ navn: "Birkebeinerrennet", km: 54, vaer: vaer(-7), sno: { fore } });
  assert.equal(frossen.fore, "frossen");
  assert.equal(frossen.teknikk, "klassisk");
  assert.match(frossen.feste[0].navn, /Blå klister/);
  // Regn: våt snø, universalklister og grov struktur
  const vat = lagSmoretips({ navn: "Vårrenn", km: 20, vaer: vaer(3, "rain", 2) });
  assert.equal(vat.fore, "vat");
  assert.match(vat.feste[0].navn, /Universalklister/);
  assert.match(vat.glid.struktur, /Grov/);
  // Fri teknikk: ingen festetips
  assert.equal(teknikk({ navn: "Sjusjøen Skimarathon – 40 km, fri" }), "fri");
  assert.equal(teknikk({ navn: "SkøyteBirken" }), "fri");
  assert.equal(teknikk({ navn: "Flyktningerennet" }), null);
  const fri = lagSmoretips({ navn: "Hafjell Ski Marathon – Skøyting Helmaraton", km: 42, vaer: vaer(-3) });
  assert.equal(fri.feste, null);
  assert.match(smoreHtml(fri, String), /Fri teknikk: bare glid/);
  assert.equal(lagSmoretips({ navn: "Uten vær" }), null);
});

test("endringslogg: gyldige versjoner, nyeste først og datoer i rekkefølge", async () => {
  const { createRequire } = await import("node:module");
  const { ENDRINGSLOGG } = createRequire(import.meta.url)("../endringer.js");
  assert.ok(ENDRINGSLOGG.length > 0);
  const tall = (v) => v.split(".").map(Number);
  for (let i = 0; i < ENDRINGSLOGG.length; i++) {
    const v = ENDRINGSLOGG[i];
    assert.match(v.versjon, /^\d+\.\d+\.\d+$/);
    assert.match(v.dato, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(v.tittel && v.endringer.length > 0);
    if (i > 0) {
      const [a, b] = [tall(ENDRINGSLOGG[i - 1].versjon), tall(v.versjon)];
      const storre = a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];
      assert.ok(storre, `${ENDRINGSLOGG[i - 1].versjon} skal være nyere enn ${v.versjon}`);
      assert.ok(ENDRINGSLOGG[i - 1].dato >= v.dato);
    }
  }
  assert.equal(new Set(ENDRINGSLOGG.map((v) => v.versjon)).size, ENDRINGSLOGG.length);
});

test("resultatinfo: fakta, vær og saker i media", async () => {
  const { resultatfakta, oppsummerVaer, lesBing, wmoInfo } = await import("../innsamling/resultatinfo.mjs");
  const p = (navn, klubb, tid, fodt = 1990) => [navn, klubb, "NOR", fodt, tid];
  const M = Array.from({ length: 25 }, (_, i) => p(`Ola Nr${i}`, i % 2 ? "IL Fram" : "Ski IL", 30000 + i * 30, i === 24 ? 1950 : 1990));
  const fakta = resultatfakta({ dato: "2026-12-30", km: 30 }, { M, K: [] });
  assert.ok(fakta.length >= 3 && fakta.length <= 5);
  assert.match(fakta[0].tekst, /Spurt! Ola Nr0 vant blant herrene, 3 sekunder foran Nr1/);
  assert.ok(fakta.some((f) => /eldst i mål/.test(f.tekst) && f.tall === "76 år"));

  const serie = Array.from({ length: 24 }, (_, h) => ({ t: `2026-12-30T${String(h).padStart(2, "0")}:00`, temp: -8 + h * 0.2, nedbor: h === 11 ? 1 : 0, snofall: h === 11 ? 0.7 : 0, vind: 3, symbol: 3 }));
  const v = oppsummerVaer({ serie, tz: "Europe/Oslo" }, { start: "10:00", varighetTimer: 1.5, sted: "Sjusjøen" });
  assert.equal(v.temp, -6);
  assert.equal(v.timer[0].klokke, "09:00");
  assert.equal(v.snofall, 0.7);
  assert.equal(v.oppsummering, "Kaldt og overskyet: −6 °C ved start, lite vind og 0,7 cm nysnø underveis.");
  assert.equal(wmoInfo(73).tekst, "Snø");

  const xml = `<rss><channel>
    <item><title>Romjulsrennet: Hoel vant</title><link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3a%2f%2fwww.ostlendingen.no%2fsak%2f1</link><pubDate>Wed, 30 Dec 2026 15:00:00 GMT</pubDate><News:Source>Østlendingen</News:Source></item>
    <item><title>Romjulsrennet 2008</title><link>https://www.fjordingen.no/a</link><pubDate>Sun, 28 Dec 2008 07:46:00 GMT</pubDate></item>
    <item><title>Annet renn</title><link>https://example.no/b</link><pubDate>Wed, 30 Dec 2026 15:00:00 GMT</pubDate></item>
  </channel></rss>`;
  const saker = lesBing(xml, ["Romjulsrennet"], "2026-12-30");
  assert.equal(saker.length, 1);
  assert.equal(saker[0].lenke, "https://www.ostlendingen.no/sak/1");
  assert.equal(saker[0].kilde, "Østlendingen");

});

test("korte distanser (10–19 km) bare fra turrenn", async () => {
  const { erKortTurrenn, langNok } = await import("../innsamling/kilder/eq.mjs");
  const e = (etappeNavn) => ({ etappeNavn, km: 15 });
  assert.equal(erKortTurrenn({ navn: "Bessemerloppet 2026", niva: "All" }, e("Bessemerloppet 15 km")), true);
  assert.equal(erKortTurrenn({ navn: "Hafjell Ski Marathon", niva: "Ingen" }, e("Trim 13 km")), true);
  assert.equal(erKortTurrenn({ navn: "Markatrimmen 2026", niva: "Ingen" }, e("klassisk 12 km")), true);
  assert.equal(erKortTurrenn({ navn: "Dundret Runt 2026", niva: "All" }, e("13 km")), true);
  assert.equal(erKortTurrenn({ navn: "Hølondrennet 2026", niva: "Ingen" }, e("15 km")), false);
  assert.equal(erKortTurrenn({ navn: "Nyttårsrennet 2025", niva: "Ingen" }, e("10 km")), false);
  assert.equal(erKortTurrenn({ navn: "Kleivanerennet 2026", niva: "Ingen" }, e("10 km")), false);
  assert.equal(erKortTurrenn({ navn: "Nordlandscup 1 2025", niva: "Ingen" }, e("10km")), false);
  assert.equal(erKortTurrenn({ navn: "Natrudstilrennene dag 1", niva: "Kretsrenn" }, e("Trim 10 km")), false);
  assert.equal(erKortTurrenn({ navn: "Montebellorennet 2026", niva: "Ingen" }, e("Trim 14km 12-16år")), false);
  // Korte klasser trenger minst 15 i mål
  const res = (n) => ({ M: Array(n).fill([0, 0, 0, 1]), K: [] });
  assert.equal(langNok({ km: 13 }, res(5)), false);
  assert.equal(langNok({ km: 13 }, res(15)), true);
  assert.equal(langNok({ km: 30 }, res(5)), true);
});

test("distansevekt for korte renn", async () => {
  const { REGLER } = await import("../innsamling/poeng.mjs");
  assert.deepEqual(REGLER.distanse.at(-1), [10, 0.6]);
});

test("prognose lagres bare før start, sortert på formpoeng", async () => {
  const { forStart, lagPrognose, lokalTid } = await import("../innsamling/prognose.mjs");
  // 30.12.2026 kl. 10:59 UTC = 11:59 i Oslo
  assert.equal(lokalTid(new Date("2026-12-30T10:59:00Z"), "Europe/Oslo"), "2026-12-30T11:59");
  const l = { id: "eq-1-2", navn: "Romjulsrennet", dato: "2026-12-30", start: "2026-12-30T12:00", tidssone: "Europe/Oslo" };
  assert.equal(forStart(l, new Date("2026-12-30T10:59:00Z"), "2026-12-30"), true);
  assert.equal(forStart(l, new Date("2026-12-30T11:00:00Z"), "2026-12-30"), false);
  assert.equal(forStart({ ...l, start: null }, new Date("2026-12-29T20:00:00Z"), "2026-12-29"), true);
  assert.equal(forStart({ ...l, start: null }, new Date("2026-12-30T08:00:00Z"), "2026-12-30"), false);
  assert.equal(forStart({ ...l, datoAnslatt: true }, new Date("2026-12-01T08:00:00Z"), "2026-12-01"), false);
  const kommende = { M: [["A", "K1", "NOR", 1990, 50], ["B", "K2", "NOR", 1991, 80], ["C", "K3", "NOR", null, 0]], K: [] };
  const p = lagPrognose({ ...l, pameldte: { M: [0, 1, 2, ["Ukjent", "", null]], K: [] } }, kommende, new Date("2026-12-29T12:00:00Z"));
  assert.deepEqual(p.M.map((x) => x[0]), ["B", "A"]);
  assert.equal(lagPrognose({ ...l, pameldte: { M: [2], K: [] } }, kommende, new Date()), null);
});

test("navn der ett ledd mangler kobles når klubben er lik", async () => {
  const { kobleLopere } = await import("../innsamling/poeng.mjs");
  const p = kobleLopere([
    { navn: "Lars Halvor Stokstad Oserud", klubb: "Borgen I L", aar: 1986 },
    { navn: "Lars Halvor Stokstad", klubb: "Borgen IL", aar: null },
    { navn: "Anne Lise Holm", klubb: "Nittedal IL", aar: null }, // annen klubb enn det lange navnet: kobles ikke
    { navn: "Kari Nordmann Hansen", klubb: "Team Aker", aar: 1990 },
    { navn: "Kari Nordmann", klubb: "Team Aker", aar: null }, // bare to ledd: kobles ikke
    { navn: "Per Olav Berg", klubb: "Team Ski", aar: null },
    { navn: "Per Olav Berg Lund", klubb: "Team Ski", aar: null }, // bare generiske klubbord: kobles ikke
    { navn: "Ola Nils Dahl", klubb: "Lyn Ski", aar: 1970 },
    { navn: "Ola Nils Dahl Moe", klubb: "Lyn Ski", aar: 1985 }, // ulikt fødselsår: kobles ikke
    { navn: "Anne Lise Holm Berg", klubb: "Borgen IL", aar: 1980 },
  ]);
  assert.equal(p[0], p[1]);
  assert.notEqual(p[2], p[9]);
  assert.notEqual(p[3], p[4]);
  assert.notEqual(p[5], p[6]);
  assert.notEqual(p[7], p[8]);
});

test("like navn i ulike renn samme dag slås ikke sammen", async () => {
  const { kobleLopere } = await import("../innsamling/poeng.mjs");
  const p = kobleLopere([
    { navn: "Gustav Eriksson", klubb: "Mora", aar: null, dato: "2026-01-17", arrangement: "Moraloppet 2026" },
    { navn: "Gustav Eriksson", klubb: "Team X", aar: null, dato: "2026-01-17", arrangement: "Engadin La Diagonela" },
    { navn: "Gustav Eriksson", klubb: "Team X", aar: null, dato: "2026-01-25", arrangement: "Marcialonga" },
    { navn: "Kari Lie", klubb: "Ås", aar: null, dato: "2026-03-13", arrangement: "SkøyteBirken 2026" },
    { navn: "Kari Lie", klubb: "Ås", aar: null, dato: "2026-03-13", arrangement: "Birkebeinerrennet 2026" },
  ]);
  assert.notEqual(p[0], p[1]);
  assert.equal(p[1], p[2]);
  assert.equal(p[3], p[4]); // Birken-helgen: samme person kan gå begge
});

test("live: stilling og hvilke renn som pågår", async () => {
  const { byggStilling, aktiveRenn } = await import("../innsamling/live.mjs");
  const rad = (navn, km, tid, mal, status = "TIME") => ({ StatusTekst: status, AkkumulertTid: tid, StasjonsOppsett: { Km: km, Er_stopp: mal, Navn: mal ? "Mål" : `${km} km` }, Deltaker: { Klubbnavn: "IL", Utover: { NavnFormatert: navn, Aar: 1990, Land: { IOC: "NOR" } } } });
  const s = byggStilling([rad("A", 10, 1_800_000, false), rad("B", 20, 3_600_000, true), rad("C", 10, 1_700_000, false), rad("D", 0, 0, false, "DNF")]);
  assert.deepEqual(s.rader.map((r) => r[0]), ["B", "C", "A"]); // lengst kommet først, så tid
  assert.equal(s.iMal, 1);
  assert.equal(s.underveis, 2);
  assert.equal(s.status.DNF, 1);
  const l = { id: "eq-1-2", start: "2026-12-30T12:00", km: 23, tidssone: "Europe/Oslo" };
  assert.equal(aktiveRenn({ lop: [l] }, new Date("2026-12-30T10:40:00Z")).length, 0); // 11:40 lokal: for tidlig
  assert.equal(aktiveRenn({ lop: [l] }, new Date("2026-12-30T10:50:00Z")).length, 1); // 11:50: et kvarter før
  assert.equal(aktiveRenn({ lop: [l] }, new Date("2026-12-30T13:00:00Z")).length, 1); // 14:00: underveis
  assert.equal(aktiveRenn({ lop: [l] }, new Date("2026-12-30T15:00:00Z")).length, 0); // 16:00: ferdig
  assert.equal(aktiveRenn({ lop: [{ ...l, id: "sc-kommende-x" }] }, new Date("2026-12-30T13:00:00Z")).length, 0); // bare EQ
});

test("live: navn med store bokstaver", async () => {
  const { penNavn } = await import("../innsamling/live.mjs");
  assert.equal(penNavn("Runar Skaug MATHISEN"), "Runar Skaug Mathisen");
  assert.equal(penNavn("Erik WIKLUND-ØSTBY"), "Erik Wiklund-Østby");
  assert.equal(penNavn("Anne O'NEILL"), "Anne O'Neill");
  assert.equal(penNavn("Ola Nordmann"), "Ola Nordmann");
  assert.equal(penNavn("Per Ås"), "Per Ås");
});

test("formtrend: plass mot forventet, uavhengig av rennets nivå", async () => {
  const { formMotForventet, formTrendHtml } = (await import("node:module")).createRequire(import.meta.url)("../grunnlag.js");
  // Renn 0 gir alle poeng (A sterkest); i renn 1 slår E (rangert 5.) alle
  const lop = [{ dato: "2026-01-01" }, { dato: "2026-02-01" }];
  const person = (navn, p0, plass1) => [navn, "", "", null, 0, 2, 0, [[0, 0, 0, p0, 1], [1, plass1, plass1 * 100, 1, 1]]];
  const data = { regler: { besteAntall: 8 }, lop, M: [person("A", 50, 2), person("B", 40, 3), person("C", 30, 4), person("D", 20, 5), person("E", 10, 1)] };
  const e = formMotForventet(data, "M", 4).get(1);
  assert.deepEqual([e.ventet, e.ble, e.n, e.verdi], [5, 1, 5, 80]);
  assert.equal(formMotForventet(data, "M", 0).get(1).verdi, -20);
  assert.equal(formMotForventet(data, "M", 0).has(0), false); // ingen poeng før første renn
  const fa = formTrendHtml([{ dato: "2026-02-01", navn: "x", poeng: 1, form: e }], String, String);
  assert.match(fa, /For få renn/);
});

test("historisk vekt: full i 12 måneder, halv etter to år, null etter tre", async () => {
  const { historiskVekt } = (await import("node:module")).createRequire(import.meta.url)("../grunnlag.js");
  assert.equal(historiskVekt(0), 1);
  assert.equal(historiskVekt(365), 1);
  assert.equal(historiskVekt(365 + 182.5), 0.75);
  assert.equal(historiskVekt(730), 0.5);
  assert.equal(historiskVekt(1095), 0);
  assert.equal(historiskVekt(2000), 0);
});

test("resultatmedia: rennet eller vinnerne i tittelen, dagene rundt rennet, ikke samme navn et annet sted", async () => {
  const { relevantSak, andreStederFor } = await import("../innsamling/resultatinfo.mjs");
  const krav = { ord: ["Romjulsrennet"], egneSted: ["sjusjøen", "langrennsarena"], vinnere: ["Runar Skaug Mathisen", "Magni Smedås"], dato: "2026-12-30" };
  const t = Date.parse("2026-12-30T15:00:00Z");
  assert.ok(relevantSak("Magni Smedås og Runar Skaug Mathisen strålte som sola i Romjulsrennet", t, krav));
  assert.ok(relevantSak("Resultater Romjulsrennet Sjusjøen 2026", t, krav));
  assert.ok(relevantSak("Runar Skaug Mathisen vant igjen", t + 86_400_000, krav)); // vinner de første dagene
  assert.ok(!relevantSak("Runar Skaug Mathisen vant igjen", t + 10 * 86_400_000, krav)); // men ikke senere
  assert.ok(!relevantSak("Resultater Romjulsrennet Rauland 2026", t, krav));
  assert.ok(!relevantSak("Resultater Romjulsrennet på Mosetertoppen 2026", t, krav));
  assert.ok(!relevantSak("Romjulsrennet Sjusjøen 2026", t + 30 * 86_400_000, krav)); // for lenge etter
  assert.ok(!relevantSak("Romjulsrennet på sykkel", t, krav));
  const andre = andreStederFor({ id: "a", navn: "Romjulsrennet Sjusjøen", sted: "Sjusjøen" }, [{ id: "a", navn: "Romjulsrennet Sjusjøen" }, { id: "b", navn: "Romjulsrennet Rauland", sted: "Rauland" }]);
  assert.ok(andre.has("rauland") && !andre.has("sjusjøen"));
});

test("media: frase for navn av korte ord, ingen tag-sider eller tomme resultatsider før rennet", async () => {
  const { relevantSak } = await import("../innsamling/resultatinfo.mjs");
  const t = Date.parse("2026-12-28T12:00:00Z");
  const k = { ord: ["vinn"], dato: "2027-03-26", fra: t - 1e10, til: t + 1e9, frase: "åk en mil vinn en bil" };
  assert.ok(!relevantSak("Vinn ny frisyr!", t, k));
  assert.ok(relevantSak("Åk en mil, vinn en bil – nå er påmeldingen åpen", t, { ...k, frase: "åk en mil vinn en bil" }) === false); // påmelding hoppes over
  assert.ok(relevantSak("Åk en mil vinn en bil fyller 30 år", t, k));
  const b = { ord: ["Budorrennet"], dato: "2027-01-09", fra: t - 1e10, til: t + 1e9 };
  assert.ok(!relevantSak("Resultater Budorrennet 2027", t, b));
  assert.ok(!relevantSak("Tag: budorrennet", t, b));
  assert.ok(relevantSak("Budorrennet får ny trasé", t, b));
});

test("storybilder til Instagram: 1080 × 1920 med pallen og løperens tall", async () => {
  const { storySvg } = await import("../innsamling/resultatsider.mjs");
  const { loperStorySvg } = await import("../innsamling/loperside.mjs");
  const l = { navn: "Romjulsrennet Sjusjøen", dato: "2026-12-30", km: 23, niva: "tur", vinnerM: 33976 };
  const r = (plass, navn, tid) => ({ plass, navn, klubb: "Lag", tid });
  const res = { M: [r(1, "Runar Skaug Mathisen", 33976), r(2, "Leopold Strand", 33986), r(3, "Vetle Thyli", 33986)], K: [r(1, "Magni Smedås", 37650)] };
  const svg = storySvg(l, res, { M: { topp10: 6, topp10Av: 10, favoritt: { plass: 1 } } }, "<svg/>");
  assert.match(svg, /width="1080" height="1920"/);
  assert.match(svg, /Runar Skaug Mathisen/);
  assert.match(svg, /Rankingen traff 6 av 10/);
  // Ingen tekst nederst oppå pallen: full pall for begge kjønn og tolinjers tittel
  const full = { M: res.M, K: [r(1, "Magni Smedås", 37650), r(2, "Hanna Lodin", 37696), r(3, "Amalie Ous Mollatt", 37812)] };
  const svg2 = storySvg({ ...l, navn: "Romjulsrennet Sjusjøen Langrennsarena" }, full, { M: { topp10: 6, topp10Av: 10, favoritt: { plass: 1 } } }, "<svg/>");
  const bokser = [...svg2.matchAll(/<rect x="80" y="(\d+)" width="920" height="106"/g)].map((m) => +m[1] + 106);
  const tekstY = [...svg2.matchAll(/<text x="80" y="(\d+)" font-size="34"/g)].map((m) => +m[1] - 30);
  assert.equal(tekstY.length, 3);
  assert.ok(Math.min(...tekstY) > Math.max(...bokser));
  assert.ok(Math.max(...tekstY) < 1650);
  const x = { navn: "Heikki Sakari Korpela", klubb: "Lag", plass: 37, antall: 234, tid: 37620, rangert: 29, ventet: 27, ble: 37, foer: 490, etter: 384, klasse: "M36-40", klassePlass: 5, klasseAntall: 21 };
  const ls = loperStorySvg(l, "M", x, "<svg/>");
  assert.match(ls, />37\.</);
  assert.match(ls, /▼ 10 under ventet/);
  assert.match(ls, /490\. → 384\./);
  assert.match(ls, /av 21/);
});

test("tilbakemelding: innsending, validering og innlogging til adminsiden", async () => {
  const http = await import("node:http");
  const { mkdtemp, readFile } = await import("node:fs/promises");
  const os = await import("node:os");
  const path = await import("node:path");
  const { lagTilbakemelding, lagHash } = await import("../tilbakemelding.mjs");
  const dir = await mkdtemp(path.join(os.tmpdir(), "tb-"));
  process.env.ADMIN_BRUKER = "Admin";
  process.env.ADMIN_PASSORD_HASH = await lagHash("hemmelig123");
  const tb = lagTilbakemelding({ dataDir: dir });
  const srv = http.createServer((req, res) => (req.url.startsWith("/api/") ? tb.sendInn(req, res) : tb.admin(req, res, new URL(req.url, "http://x").pathname)));
  await new Promise((r) => srv.listen(0, r));
  const B = `http://127.0.0.1:${srv.address().port}`;
  const post = (sti, body, headers = {}) => fetch(B + sti, { method: "POST", body, headers, redirect: "manual" });
  const json = (o) => post("/api/tilbakemelding", JSON.stringify(o), { "Content-Type": "application/json" });
  try {
    assert.equal((await json({ navn: "Ola", stjerner: 5, kommentar: "Bra" })).status, 200);
    assert.equal((await json({ navn: "Kari", stjerner: 3 })).status, 200); // kommentar er valgfri
    assert.equal((await json({ navn: "", stjerner: 4 })).status, 400); // navn må fylles ut
    assert.equal((await json({ navn: "Per", stjerner: 0 })).status, 400);
    assert.equal((await json({ navn: "Per", stjerner: 6 })).status, 400);
    assert.equal((await post("/api/tilbakemelding", JSON.stringify({ navn: "X", stjerner: 1 }), { "Content-Type": "application/json", Origin: "https://ukjent.example" })).status, 403);
    const linjer = (await readFile(path.join(dir, "tilbakemeldinger.jsonl"), "utf8")).trim().split("\n").map((l) => JSON.parse(l));
    assert.deepEqual(linjer.map((l) => [l.navn, l.stjerner, l.kommentar]), [["Ola", 5, "Bra"], ["Kari", 3, ""]]);
    // Uten innlogging: bare innloggingsskjemaet, ingen navn
    const uten = await (await fetch(`${B}/admin`)).text();
    assert.match(uten, /Logg inn/);
    assert.ok(!uten.includes("Ola"));
    assert.equal((await post("/admin/logg-inn", "bruker=Admin&passord=feil")).status, 401);
    const inn = await post("/admin/logg-inn", "bruker=admin&passord=hemmelig123");
    assert.equal(inn.status, 303);
    const kapsel = inn.headers.get("set-cookie").split(";")[0];
    const side = await (await fetch(`${B}/admin`, { headers: { Cookie: kapsel } })).text();
    assert.match(side, /Ola/);
    assert.match(side, /4,0/); // snitt av 5 og 3
    // Forfalsket kapsel slipper ikke inn
    const falsk = await (await fetch(`${B}/admin`, { headers: { Cookie: kapsel.slice(0, -2) + "xx" } })).text();
    assert.ok(!falsk.includes("Ola"));
  } finally {
    srv.close();
    delete process.env.ADMIN_BRUKER;
    delete process.env.ADMIN_PASSORD_HASH;
  }
});

test("statistikk: distanser slås sammen, renn kobles mellom år, påmeldte mot forrige utgave", async () => {
  const { lagStatistikk, rennNavn } = await import("../innsamling/statistikk.mjs");
  assert.equal(rennNavn("Sjusjøen Skimarathon 2026 - Sjusjøen Langrennstadion"), "Sjusjøen Skimarathon");
  assert.equal(rennNavn("Sjusjøen Skimarathon – 40 km, fri"), "Sjusjøen Skimarathon");
  assert.equal(rennNavn("Marcialonga Bodø Ski Classics, 21.mars"), "Marcialonga Bodø");
  assert.equal(rennNavn("Skeikampenrennet 40km"), "Skeikampenrennet");
  const lop = (id, arrangement, navn, dato, M, K) => ({ id, arrangement, navn, dato, niva: "turrenn", land: "NOR", antall: { M, K } });
  const r = new Map([
    ["2024-25", { lop: [lop("a", "Markatrimmen 2025", "Markatrimmen klassisk 36 km", "2025-02-08", 200, 40), lop("b", "Markatrimmen 2025", "Markatrimmen klassisk 12 km", "2025-02-08", 20, 10)], M: [["Ola", "", "NOR", 1980, 1, 1, 1, [[0, 1]]]], K: [] }],
    ["2025-26", { lop: [lop("c", "Markatrimmen 2026", "Markatrimmen klassisk 36 km", "2026-02-07", 252, 41)], M: [], K: [] }],
  ]);
  const kommende = { lop: [{ id: "k1", navn: "Markatrimmen – 36 km", dato: "2027-02-06", niva: "turrenn", land: "NOR", antall: { M: 15, K: 2 } }, { id: "k2", navn: "Markatrimmen – 12 km", dato: "2027-02-06", antall: { M: 3, K: 1 } }] };
  const st = lagStatistikk(r, kommende, { iDag: "2026-03-01" });
  const mt = st.renn.find((x) => x.navn === "Markatrimmen");
  assert.deepEqual([mt.per["2024-25"].M, mt.per["2024-25"].K, mt.per["2024-25"].distanser.length], [220, 50, 2]);
  assert.deepEqual([mt.per["2025-26"].M, mt.per["2025-26"].K], [252, 41]);
  const p = st.paameldt[0];
  assert.deepEqual([p.navn, p.M, p.K, p.distanser.length, p.forrige.sesong, p.forrige.M], ["Markatrimmen", 18, 3, 2, "2025-26", 252]);
  assert.deepEqual(st.totaler.map((t) => [t.sesong, t.renn, t.M, t.K]), [["2024-25", 1, 220, 50], ["2025-26", 1, 252, 41]]);
  assert.equal(st.saaLangt.fjor.sesong, "2024-25");
});

test("ekstra renn: de som fullførte forrige utgave blir antatt startliste, og lagrankingen bruker den ikke", async () => {
  const { lagKommende, forrigeUtgave } = await import("../innsamling/kommende.mjs");
  const lop = (id, navn, dato, rader) => ({ id, kilde: "eq", navn, dato, km: 50, res: { M: rader, K: [] } });
  const fjor = lagRanking(
    [
      lop("a", "Kinarennet", "2026-01-04", [rad("Li Vinner", 100000, { fis: 11 }), rad("Ola Nummer To", 101000, { fis: 12 }), rad("Kari Tredje", 102000)]),
      lop("c", "Kinarennet Mini", "2026-03-01", [rad("Stor Mengde", 100000), rad("Enda En", 101000), rad("Og En Til", 102000)]),
      lop("b", "Annet Renn", "2026-02-01", [rad("Ola Nummer To", 100000, { fis: 12 }), rad("Ikke Med", 101000), rad("Heller Ikke", 102000)]),
    ],
    { sesong: "2025-26", sesongNavn: "2025/26", oppdatert: "x" },
  );
  const res = forrigeUtgave([fjor], "Kinarennet", "2027-01-04");
  assert.equal(res.fra, "2026-01-04");
  assert.deepEqual(res.M.map((r) => r[0]).sort(), ["Kari Tredje", "Li Vinner", "Ola Nummer To"]);
  assert.equal(forrigeUtgave([fjor], "Kinarennet", "2026-01-05").fra, null); // samme utgave teller ikke
  // Et annet renn med et felles ord i navnet (som Vasaloppet og Vasaloppet China) er ikke forrige utgave
  assert.equal(forrigeUtgave([fjor], "Kinarennet", "2027-01-04").fra, "2026-01-04");
  assert.equal(forrigeUtgave([fjor], "Kinarennet Mini", "2027-03-01").M.length, 3);
  const k = lagKommende([{ sesong: "2025-26", data: fjor }], [{ id: "sc-kommende-kinarennet", kilde: "skiclassics", serie: "challengers", navn: "Kinarennet", dato: "2027-01-04", km: 50, antattListe: true, antattFra: res.fra, res: { M: res.M, K: [] } }], { oppdatert: "x", iDag: "2027-01-02" });
  const l = k.lop[0];
  assert.equal(l.antattFra, "2026-01-04");
  assert.equal(l.antall.M, 3);
  assert.equal(l.rangerte.M, 3);
  const { lagLagRanking } = await import("../innsamling/lagranking.mjs");
  const lag = lagLagRanking(k, { lag: [], fjor: [], vinterAr: 2027, oppdatert: "x", fjorNavn: "2025/26" });
  assert.ok(!lag || !(lag.renn?.id === l.id), "lagrankingen skal bare bruke Pro Team-listen");
});
