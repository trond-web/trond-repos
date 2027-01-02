import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { gzipSync, deflateSync } from "node:zlib";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { falskEq } from "./falsk-eq.mjs";
import { byggStasjoner, byggLopere, passering, skive, rennStatus, stasjonstype, naaLokal } from "../lib/eq.mjs";
import * as M from "../public/modell.js";

let ok = 0;
const test = async (navn, fn) => { try { await fn(); ok++; } catch (f) { console.error(`FEIL: ${navn}\n`, f); process.exitCode = 1; } };

const S = (navn, type, rekke, ekstra = {}) => ({ id: rekke, navn, type, rekke, etappe: 1, vis: true, ...ekstra });
function renn(stasjoner, lopere, pass, { rangert = true, stafett = false } = {}) {
  return M.klargjor({ id: 1, etapper: [{ id: 1, navn: "E", stafett }], klasser: [{ id: 1, navn: "K", rangert }], stasjoner, lopere: lopere.map((l, i) => ({ ed: i + 1, nr: i + 1, navn: `L${i + 1}`, klubb: "", klasse: 1, etappe: 1, start: 0, status: "", ...l })), pass });
}
const MIN = 60_000;
const SPRINT = [S("IS1", "inn", 1), S("Skyting 1", "skyting", 2), S("US1", "ut", 3), S("IS2", "inn", 4), S("Skyting 2", "skyting", 5), S("US2", "ut", 6), S("Mål", "mal", 7)];

await test("stasjonsnavn tolkes riktig", () => {
  const f = { IS1: "inn", "INS 2": "inn", "Inn skyting 1": "inn", FVSK3: "inn", US1: "ut", UTS2: "ut", "Ut standplass": "ut", "1. skyting": "resultat", S4: "resultat", "MT1-1": "mellom", "Inn arena": "mellom", "FV mål": "mellom", "Veksling 1": "veksling", PreVeksling1: "mellom" };
  for (const [n, t] of Object.entries(f)) assert.equal(stasjonstype(n, false), t, n);
  assert.equal(stasjonstype("Hva som helst", true), "skyting");
});
await test("serier finnes også når startstreken ligger ved standplass", () => {
  const s = [S("Inn skyting", "inn", 1), S("Ut skyting", "ut", 2), S("MT1", "mellom", 3), S("IS1", "inn", 4), S("Skyting 1", "skyting", 5), S("US1", "ut", 6), S("Mål", "mal", 7)];
  assert.deepEqual(M.finnSerier(s), [{ inn: 4, skyting: 5, ut: 6 }]);
});
await test("resultatpunkt uten skive hører til samme serie, og forrige målepunkt er inngangen", () => {
  const s = [S("2,5 km", "mellom", 1), S("S1", "skyting", 2), S("UTS1", "ut", 3), S("Skyting 1", "resultat", 4), S("3,3 km", "mellom", 5)];
  assert.deepEqual(M.finnSerier(s), [{ skyting: 2, ut: 3, resultat: 4, inn: 1 }]);
});
await test("skytingen avsløres ikke før løperen er ute av standplass", () => {
  // Skytepasseringen er kunstig satt 15 sekunder etter inngang
  const r = renn(SPRINT, [{}], [[1, 1, 5 * MIN, 5 * MIN, 0, ""], [1, 2, 5 * MIN + 15_000, 5 * MIN, 0, "2"], [1, 3, 6 * MIN, 6 * MIN, 0, "2"]]);
  assert.equal(M.skyting(r, 1, 5 * MIN + 30_000)[0].bom, null);
  assert.equal(M.paStandplass(r, 5 * MIN + 30_000).length, 1);
  const etter = M.skyting(r, 1, 6 * MIN)[0];
  assert.deepEqual([etter.bom, etter.varighet], [2, MIN]);
  assert.equal(M.paStandplass(r, 6 * MIN + 5000)[0].bom, 2);
  assert.equal(M.paStandplass(r, 7 * MIN).length, 0);
});
await test("rangering: eksakt tid, delt plass og diskvalifisert", () => {
  const p = (ed, tid, x) => [ed, 7, 20 * MIN + ed, tid, 0, "0+0", ...(x ? [x] : [])];
  const r = renn(SPRINT, [{}, {}, {}, { status: "DSQ" }], [p(1, 1000010), p(2, 1000000), p(3, 1000400, 1000010), p(4, 900000)]);
  assert.deepEqual(M.rangering(r, 1, 7).map((x) => [x.l.ed, x.plass]), [[2, 1], [1, 2], [3, 2]]);
});
await test("rettet passering erstatter den gamle", () => {
  const r = renn(SPRINT, [{}], [[1, 7, MIN, MIN, 0, ""]]);
  assert.equal(M.leggTil(r, [[1, 7, 2 * MIN, 2 * MIN, 0, ""]]).length, 0);
  assert.equal(r.alle.length, 1);
  assert.equal(r.alle[0][3], 2 * MIN);
});
await test("setninger: ledelse, feilfri skyting og urangert klasse", () => {
  const pass = [[1, 7, 10 * MIN, 600_000, 0, "1+0"], [2, 3, 5 * MIN, 5 * MIN, 0, "0"], [2, 6, 8 * MIN, 8 * MIN, 0, "0+0"], [2, 7, 11 * MIN, 594_300, 0, "0+0"]];
  const r = renn(SPRINT, [{}, {}], pass);
  assert.equal(M.utsagn(r, r.alle.at(-1)).tekst, "går i mål til ny ledelse, 5,7 sekunder foran L1, med 10 av 10 treff");
  assert.equal(M.utsagn(r, r.alle[1]).tekst, "skyter fullt hus på andre skyting og har 10 av 10");
  const u = renn(SPRINT, [{}, {}], pass, { rangert: false });
  assert.equal(M.utsagn(u, u.alle.at(-1)).tekst, "er i mål, med 10 av 10 treff");
});
await test("ventes inn: fellesstart teller med dem som kommer først", () => {
  const st = [S("MT", "mellom", 1), S("Mål", "mal", 2)];
  const r = renn(st, [{}, {}, {}, {}], [[1, 1, 0, 60_000, 0, ""], [1, 2, MIN, 120_000, 0, ""], [2, 1, 1000, 61_000, 0, ""], [2, 2, MIN + 1000, 121_000, 0, ""], [3, 1, 40_000, 100_000, 0, ""], [4, 1, 45_000, 105_000, 0, ""]]);
  assert.deepEqual(M.ventesInn(r, MIN + 2000).map((x) => [x.l.ed, x.plass]), [[3, 3], [4, 4]]);
});
const DAG = Date.UTC(2026, 0, 10), KL = DAG + 10 * 60 * MIN; // kl. 10
await test("startoversikt: DNS, ute, i mål og løpere som burde vært passert", () => {
  const st = [S("MT", "mellom", 1), S("Mål", "mal", 2)];
  const lop = [0, 1, 2, 3, 4, 30].map((m, i) => ({ start: KL + m * MIN, status: i === 3 ? "DNS" : "" }));
  const p = (ed, s, m) => [ed, s, KL + m * MIN, 1, 0, ""];
  const r = renn(st, [...lop, { start: DAG }], [p(1, 1, 3), p(1, 2, 8), p(2, 1, 4), p(3, 1, 5)]);
  const ved = (m) => M.startoversikt(r, KL + m * MIN).map((x) => x.tilstand);
  assert.deepEqual(ved(-1), ["skal", "skal", "skal", "dns", "skal", "skal"]); // uten klokkeslett (midnatt) er ikke med
  assert.deepEqual(ved(6), ["ute", "ute", "ute", "dns", "gatt", "skal"]);
  assert.deepEqual(ved(12), ["mal", "ute", "ute", "dns", "mangler", "skal"]);
});
await test("standplass: gjenstående skyting, siste skytinger og ventede rett fra start", () => {
  const p = (ed, s, m, b = "") => [ed, s, KL + m * MIN, m * MIN, 0, b];
  const r = renn(SPRINT, [0, 0, 0, 0].map((x, i) => ({ start: KL + x, status: i === 3 ? "DNS" : "" })).concat({ start: KL + 4 * MIN }), [p(1, 1, 5), p(1, 2, 5.2, "1"), p(1, 3, 6, "1"), p(2, 1, 5), p(2, 3, 6.5, "0")]);
  const [x] = M.igjenPaStandplass(r, KL + 7 * MIN);
  assert.deepEqual([x.lopere, x.serier, x.totalt], [4, 6, 8]);
  assert.deepEqual(M.sisteSkytinger(r, KL + 7 * MIN).map((y) => [y.l.ed, y.serie, y.bom]), [[2, 1, 0], [1, 1, 1]]);
  assert.deepEqual(M.sisteSkytinger(r, KL + 5.5 * MIN), [], "avsløres ikke før løperen er ute");
  assert.deepEqual(M.ventesInn(r, KL + 6.6 * MIN).map((y) => [y.l.ed, y.serie, (y.kl - KL) / MIN]), [[5, 1, 9]]);
});
await test("publikum: skjulte stasjoner brukes ikke, og urangerte klasser får verken tid eller plass", () => {
  const st = [S("MT", "mellom", 1), S("Hemmelig", "mellom", 2, { vis: false }), S("Mål", "mal", 3)];
  const pass = [[1, 1, 1000, 1000, 0, ""], [1, 2, 2000, 2000, 0, ""], [2, 1, 1500, 1500, 0, ""], [2, 3, 3000, 3000, 0, ""]];
  const r = renn(st, [{}, {}], pass);
  assert.deepEqual(M.stilling(r, 1, Infinity, { bareVis: true }).map((x) => x.stasjon.navn), ["Mål", "MT"]);
  assert.deepEqual(M.sisteIMal(r, Infinity).map((x) => [x.l.ed, x.plass, x.tid]), [[2, 1, 3000]]);
  assert.deepEqual(M.sisteIMal(renn(st, [{}, {}], pass, { rangert: false }), Infinity).map((x) => [x.plass, x.tid]), [[null, null]]);
});
await test("kommentarer: viktigst først, bare positivt, og aldri samme to ganger", async () => {
  const { Kommentator, fakta, rennNavn, naar, lesHistorikk } = await import("../public/kommentarer.js");
  assert.equal(rennNavn("Testcup - KM Fellesstart 23.03.25 (NE Grønkjær)"), "Testcup - KM Fellesstart");
  assert.deepEqual(["ASKO CUP, Sprint 25.jan", "NM Sprint fredag 31. januar 2025", "Solbergrennet 2025", "Sprint Lørdag"].map(rennNavn), ["ASKO CUP, Sprint", "NM Sprint", "Solbergrennet", "Sprint"]);
  assert.deepEqual([naar("2026-01-09", "2026-01-10"), naar("2026-01-03", "2026-01-10"), naar("2025-12-30", "2026-01-10")], ["i går", "3. januar", "30. desember 2025"]);
  const x = (renn, dato, navn, plass, antall, skyting = "") => ({ renn, dato, navn, klasse: "K", plass, antall, skyting });
  const a = [x(4, "2026-01-09", "Vintercup", 2, 20, "0+0"), x(3, "2025-12-01", "NM Normal", 5, 40, "4+5"), x(2, "2025-11-01", "Høstrenn", 1, 12), x(1, "2025-10-01", "Bunnrenn", 30, 30)];
  assert.deepEqual(fakta(a, "2026-01-10"), ["Ble nummer 2 av 20 i klasse K i Vintercup i går", "Ble nummer 5 av 40 i klasse K i NM Normal 1. desember 2025", "Vant klasse K i Høstrenn 1. november 2025, foran elleve andre", "Skjøt feilfritt i Vintercup i går"]);
  assert.deepEqual(fakta([x(1, "2025-10-01", "Bunnrenn", 30, 30, "5+5"), { ...x(2, "2025-10-02", "Brutt", null, 30), status: "DNF" }], "2026-01-10"), [], "svake resultater nevnes ikke");
  const b = [x(4, "2026-01-09", "Vintercup", 7, 20), x(3, "2025-12-01", "NM Normal", 9, 40), x(2, "2025-11-01", "Høstrenn", 2, 12)];
  const L = (ed, uid, fodt = 1995) => ({ ed, uid, fodt, navn: `L${ed}` });
  const u = (nokkel, l, mot, ekstra = {}) => ({ nokkel, l, mot, klasse: { rangert: true }, plass: 1, ...ekstra });
  const k = new Kommentator(new Map([[1, a], [2, b]]), "2026-01-10");
  const alle = [1, 2, 3, 4, 5, 6].map((n) => k.til(u(`${n}`, L(1, 1), L(2, 2))));
  assert.equal(alle[0], "Var foran L2 i alle tre tidligere møter siden januar 2025");
  assert.equal(new Set(alle).size, 6);
  assert.equal(alle[5], null);
  assert.equal(k.til(u("1", L(1, 1), L(2, 2))), alle[0], "samme setning beholder kommentaren");
  assert.equal(k.til(u("7", L(2, 2), L(1, 1))), "L1 var foran i alle tre tidligere møter siden januar 2025");
  assert.ok(!/foran/.test(k.til(u("8", L(3, 1, 2012), L(2, 2)))), "ikke innbyrdes oppgjør for unge");
  assert.equal(k.til(u("9", L(4, 1), L(2, 2), { klasse: { rangert: false } })), null);
  assert.equal(lesHistorikk({ renn: { 5: { dato: "2026-01-01", navn: "N" } }, utovere: { 1: [[5, "K", 1, 9, "0"]] } }).get(1)[0].navn, "N");
});
await test("avvik: bare det som skiller seg fra resten av klassen", () => {
  const st = [S("MT", "mellom", 1), ...SPRINT.slice(0, 3).map((s) => ({ ...s, id: s.id + 1, rekke: s.rekke + 1 })), S("Ubrukt", "mellom", 5), S("Mål", "mal", 6)];
  const lop = (ed, uten = [], b = "0") => [[1, 2], [2, 4], [3, 4.2], [4, 5], [6, 10]].filter(([s]) => !uten.includes(s)).map(([s, m]) => [ed, s, KL + (ed + m) * MIN, m * MIN, 0, s >= 3 ? b : ""]);
  const pass = [...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => lop(n)), ...lop(9, [1]), ...lop(10, [3], ""), ...lop(11, [6]), ...lop(12, [6]), ...lop(13), ...lop(14, [6])];
  const r = renn(st, Array.from({ length: 15 }, (_, i) => ({ start: KL + (i + 1) * MIN, status: { 11: "DNF", 12: "DNS" }[i] ?? "" })), pass);
  const f = (t) => M.avvik(r, t).map((x) => [x.type, x.l.ed]);
  assert.deepEqual(f(Infinity), [["mangler", 15], ["slutt", 14], ["slutt", 11], ["dns", 13], ["skyting", 10], ["passering", 9]]);
  assert.ok(!f(KL + 18 * MIN).some(([, ed]) => ed === 14 || ed === 15), "for tidlig å varsle");
  assert.ok(!f(KL + 8 * MIN).length);
});
await test("premier: klar når alle er i mål eller ute, delt plass tas med, og urangerte får ikke plass", () => {
  const st = [S("Mål", "mal", 1)];
  const lop = [{}, {}, {}, {}, { status: "DNF" }, { status: "DNS" }];
  const p = (ed, tid) => [ed, 1, tid, tid, 0, ""];
  const r = renn(st, lop, [p(1, 100), p(2, 200), p(3, 300), p(4, 300)]);
  assert.deepEqual([M.premier(r, 250)[0].klar, M.premier(r, 250)[0].igjen.length], [false, 2]);
  const [x] = M.premier(r);
  assert.deepEqual([x.klar, x.sist, x.topp.map((y) => [y.l.ed, y.plass])], [true, 300, [[1, 1], [2, 2], [3, 3], [4, 3]]]);
  assert.deepEqual(M.premier(renn(st, lop, [p(1, 100)], { rangert: false }))[0].topp, []);
});
await test("finn løper på startnummer, navn og klubb", () => {
  const r = renn(SPRINT, [{ navn: "Ada Prøve", klubb: "Bjerke IL", nr: 12 }, { navn: "Bo Adamsen", klubb: "Testlaget", nr: 2 }, { navn: "Cato Dummy", klubb: "Bjerke IL", nr: 3 }], []);
  const f = (q) => M.finnLoper(r, q).map((l) => l.nr);
  assert.deepEqual([f("2"), f("ada"), f("bjerke"), f("bjerke cato"), f("  "), f("xyz")], [[2], [12, 2], [3, 12], [3], [], []]);
});
await test("rennet er åpent hele renndagen, også når EQ har satt start til 00:00", async () => {
  const { rennStatus } = await import("../lib/eq.mjs");
  const d = (s) => Date.parse(s + "Z");
  const r = (start, sluttdato = "2027-01-02") => ({ dato: "2027-01-02", sluttdato, start: d(start), slutt: d("2027-01-02T23:59:59") });
  const midnatt = r("2027-01-02T00:00:00"), ti = r("2027-01-02T10:00:00");
  for (const kl of ["00:01", "08:01", "15:00", "23:59"]) assert.equal(rennStatus(midnatt, d(`2027-01-02T${kl}:00`)), "pagar", kl);
  assert.deepEqual(["08:30", "09:30", "19:00", "23:59"].map((kl) => rennStatus(ti, d(`2027-01-02T${kl}:00`))), ["kommende", "pagar", "pagar", "pagar"]);
  assert.deepEqual([rennStatus(midnatt, d("2027-01-01T23:59:00")), rennStatus(midnatt, d("2027-01-03T00:01:00"))], ["kommende", "ferdig"]);
  assert.equal(rennStatus(r("2027-01-02T10:00:00", "2027-01-03"), d("2027-01-03T12:00:00")), "pagar");
});
await test("bom nevnes ikke i setninger om klasser uten rangering", () => {
  const pass = [[1, 1, 1000, 1000, 0, ""], [1, 2, 2000, 2000, 0, "4"], [1, 3, 3000, 3000, 0, "4"]];
  const tekst = (rangert) => M.utsagn(renn(SPRINT, [{}], pass, { rangert }), pass[2]).tekst;
  assert.equal(tekst(false), "er ferdig på første skyting");
  assert.match(tekst(true), /^får fire bom/);
});
await test("versjonsnummeret på sidene følger package.json", async () => {
  const les = (f) => readFile(new URL(`../${f}`, import.meta.url), "utf8");
  const { version } = JSON.parse(await les("package.json"));
  for (const f of ["public/index.html", "public/api.html"]) assert.ok((await les(f)).includes(`Versjon ${version}.`), f);
});
await test("tidsformat", () => {
  assert.deepEqual([M.tid(596_740), M.tid(3_725_000), M.tid(5000, false), M.klokke(10 * 3_600_000)], ["9:56,7", "1:02:05,0", "0:05", "10:00:00"]);
});
await test("skivedata fra EQ", () => {
  const s = skive({ Number: 12, Lane: 3, Flaps: "10101", Shots: 3, ShotOrder: "M4M2", Name: "X", ShootingNumber: 1, Done: false, EventID: 9, ContestantID: 5 });
  assert.deepEqual([s.skive, s.nr, s.blinker, s.rekke, s.renn], [3, 12, "10101", "M4M2", 9]);
  assert.equal(skive({ Lane: 1, Flaps: "<script>", ShotOrder: "<b>" }).rekke, "");
});
await test("status: pågår, kommende og ferdig", () => {
  const kl = (t) => Date.parse(`2026-12-20T${t}:00Z`);
  const r = { dato: "2026-12-20", sluttdato: "2026-12-20", start: kl("10:00"), slutt: kl("23:59") };
  assert.deepEqual(["08:00", "09:30", "12:00", "20:00"].map((t) => rennStatus(r, kl(t))), ["kommende", "pagar", "pagar", "pagar"]);
  assert.equal(naaLokal("Europe/Oslo", new Date("2026-07-01T10:00:00Z")), Date.parse("2026-07-01T12:00:00Z"));
});
await test("push-klienten: håndtrykk, abonnement og pakkede data", async () => {
  const { Hub, pakkUt } = await import("../lib/hub.mjs");
  assert.deepEqual(pakkUt(gzipSync('[{"a":1}]').toString("base64")), [{ a: 1 }]);
  assert.deepEqual(pakkUt(deflateSync('{"a":1}').toString("base64")), { a: 1 });
  const ekte = [globalThis.fetch, globalThis.WebSocket];
  let ws; const sendt = [];
  globalThis.fetch = async (u) => ({ json: async () => (String(u).includes("/client/") ? { connectionToken: "t" } : { url: "https://x.test/client/?hub=q", accessToken: "a" }) });
  globalThis.WebSocket = class { constructor(u) { ws = this; this.u = u; } send(x) { sendt.push(x); } close() { this.onclose?.(); } };
  try {
    const h = new Hub(); const fikk = [];
    const av = h.abonner("EQLiveLiveShooting", "202", "", (d) => fikk.push(d));
    await new Promise((r) => setTimeout(r, 20));
    assert.match(ws.u, /^wss:\/\/x\.test\/client\/\?hub=q&id=t/);
    ws.onopen(); ws.onmessage({ data: "{}\x1e" });
    assert.deepEqual(JSON.parse(sendt[1].slice(0, -1)).arguments, ["EQLiveLiveShooting", "202", ""]);
    const m = JSON.stringify({ type: 1, target: "DataReceived", arguments: ['{"Lane":4,"Number":7}', "EQLiveLiveShooting", "202", ""] }) + "\x1e";
    ws.onmessage({ data: m.slice(0, 30) }); ws.onmessage({ data: m.slice(30) }); // delt over to pakker
    assert.deepEqual(fikk, [{ Lane: 4, Number: 7 }]);
    av(); assert.equal(h.tilkoblet, false);
  } finally { [globalThis.fetch, globalThis.WebSocket] = ekte; }
});
await test("server: live-strøm med passeringer og skudd for skudd", async () => {
  const eq = falskEq();
  await new Promise((r) => eq.server.listen(0, r));
  eq.pass(0, 1, naaLokal() - 20_000);
  const port = 20000 + Math.floor(Math.random() * 20000);
  const p = spawn(process.execPath, [new URL("../server.mjs", import.meta.url).pathname], { env: { PATH: process.env.PATH, PORT: port, EQ_API: `http://localhost:${eq.server.address().port}`, EQ_HUB: "http://localhost:1/x", HISTORIKK: "av", DATA_DIR: mkdtempSync(join(tmpdir(), "bjerke-")) }, stdio: ["ignore", "pipe", "ignore"] });
  try {
    await new Promise((r) => p.stdout.once("data", r));
    const u = `http://localhost:${port}`;
    assert.equal((await (await fetch(`${u}/api/renn`)).json()).renn[0].status, "pagar");
    assert.equal((await (await fetch(`${u}/api/renn/1`)).json()).lopere.length, 5);
    assert.equal((await fetch(`${u}/api/renn/2`)).status, 404);
    const stopp = new AbortController();
    const strom = await fetch(`${u}/api/renn/1/strom`, { signal: stopp.signal });
    let tekst = "";
    (async () => { try { for await (const b of strom.body) tekst += Buffer.from(b).toString(); } catch {} })();
    const vent = async (re) => { for (let i = 0; i < 80; i++) { if (re.test(tekst)) return; await new Promise((r) => setTimeout(r, 100)); } assert.fail(`Kom ikke: ${re}\n${tekst}`); };
    eq.skiver.push({ Lane: 1, Number: 1, Flaps: "11111", ShotOrder: "", Shots: 0, ShootingNumber: 1, EventID: 1 });
    await vent(/event: skive\ndata: .*"blinker":"11111"/);
    Object.assign(eq.skiver[0], { Flaps: "10111", ShotOrder: "M2", Shots: 2 });
    await vent(/"blinker":"10111".*"rekke":"M2"/);
    eq.skiver.pop();
    await vent(/"rekke":"M2".*"ferdig":true/);
    eq.pass(0, 3, naaLokal(), "1");
    await vent(/event: pass\ndata: .*"kilde":"reserve","pass":\[\[500,103/);
    assert.equal(tekst.match(/event: pass/g).length, 1, "samme passering sendes bare én gang");
    stopp.abort();
  } finally { p.kill(); eq.server.close(); eq.server.closeAllConnections(); }
});
console.log(`${ok} tester bestått`);
process.exit();
