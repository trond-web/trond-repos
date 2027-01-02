// Live-kanalen og det åpne grensesnittet mot en etterlignet EQ-server og push-hub.
import assert from "node:assert/strict";
import { createServer } from "node:net";
const port = await new Promise((r) => { const s = createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
process.env.EQ_API = `http://localhost:${port}`; // må settes før modulene lastes
const { falskEq } = await import("./falsk-eq.mjs");
const { hentRenn, naaLokal } = await import("../lib/eq.mjs");
const { Kanal } = await import("../lib/kanal.mjs");
const apent = await import("../lib/apent.mjs");

const eq = falskEq();
await new Promise((r) => eq.server.listen(port, r));
const hub = { tilkoblet: true, fn: new Map(), abonner(t, n, p, fn) { const k = [t, n, p].join("|"); this.fn.set(k, fn); return () => this.fn.delete(k); } };
const push = (nokkel, data) => hub.fn.get(nokkel)(JSON.parse(JSON.stringify(data)));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const naa = naaLokal();
eq.pass(1, 1, naa - 120_000); eq.pass(1, 3, naa - 70_000, "1");
const k = new Kanal(await hentRenn(1), hub);
const fikk = [];
k.lyttere.add((t, d) => fikk.push(...apent.hendelser(k, t, d).map(([navn, x]) => ({ ...x, hendelse: navn, etter: Date.now() }))));
k.start();
const vent = async (hva, fn, frist = 4000) => { for (const slutt = Date.now() + frist; Date.now() < slutt; await pause(20)) { const x = fikk.find(fn); if (x) return x; } assert.fail(`Kom ikke: ${hva}\n${JSON.stringify(fikk, null, 1)}`); };

// 1. Push av passering går rett gjennom, og kommer ikke en gang til når reserven ser den
eq.pass(3, 3, naaLokal() - 300, "0");
const sendt = Date.now();
push("EQLive|1|JTDRankedRecentTimes", [eq.siste()]);
const p = await vent("pushet passering", (x) => x.hendelse === "passering" && x.id === "503-103");
assert.equal(p.kilde, "push");
assert.ok(p.etter - sendt < 100, `brukte ${p.etter - sendt} ms`);
assert.deepEqual([p.navn, p.type, p.serie, p.skyting, p.plass], ["Dina Fiktiv", "ut-standplass", 1, [0], 2]);
await pause(3500);
assert.equal(fikk.filter((x) => x.id === "503-103").length, 1);

// 2. DNS via push, med klokkeslett. Startlisten i EQ henger etter og skal ikke oppheve den
const dns = structuredClone(eq.Items[2]);
dns.EtappeDeltaker[502].DNS = true;
push("EQLive|1|ContestantsChanged", { [dns.UID]: dns });
const l = await vent("DNS", (x) => x.hendelse === "loper" && x.status === "DNS");
assert.equal(l.startnr, 3);
assert.match(l.statusTid, /^\d{4}-\d\d-\d\dT/);
await pause(300);
k.nyeLopere([{ ...k.r.L.get(502), status: "" }].map(({ statusKl, ...x }) => x), "reserve", false);
assert.equal(k.r.L.get(502).status, "DNS");
assert.equal(apent.oversikt(k.r).lopere.find((x) => x.startnr === 3).status, "DNS");
// … men en ekte opphevelse fra EQ gjelder
push("EQLive|1|ContestantsChanged", [eq.Items[2]]);
await vent("DNS opphevet", (x) => x.hendelse === "loper" && x.startnr === 3 && x.status === "OK");
assert.equal(k.r.L.get(502).statusKl, undefined);
// DNF kan også komme som en tid
push("EQLive|1|JTDRankedRecentTimes", [{ EtappeDeltakerUID: 501, StasjonsOppsettUID: 104, StatusTekst: "DNF", AkkumulertTid: 0, PasseringsTid: "0001-01-01T00:00:00" }]);
await vent("DNF", (x) => x.hendelse === "loper" && x.startnr === 2 && x.status === "DNF");

// 3. Skudd for skudd
push("EQLiveLiveShooting|202|", { Lane: 4, Number: 1, Flaps: "10111", ShotOrder: "M2", Shots: 2, ShootingNumber: 1, EventID: 1 });
const s = await vent("skive", (x) => x.hendelse === "skive");
assert.deepEqual([s.navn, s.blinker[1], s.skudd], ["Ada Prøve", "treff", [{ nr: 1, treff: false, blink: null }, { nr: 2, treff: true, blink: 2 }]]);

// 4. Push nede: reserven leverer innen ett sekund
hub.tilkoblet = false;
await pause(3200); // forrige rolige runde går ut
eq.pass(4, 1, naaLokal() - 100);
const a = Date.now();
const q = await vent("reserve", (x) => x.hendelse === "passering" && x.id === "504-101");
assert.equal(q.kilde, "reserve");
assert.ok(q.etter - a < 1000, `brukte ${q.etter - a} ms`);
assert.deepEqual([q.tid, q.tidMs, q.plass, q.bakMs], [null, null, null, null], "urangert klasse får ikke tid eller plass");
hub.tilkoblet = true;

// 5. Full kontroll: slettet passering gir ny oversikt, men en helt fersk beholdes
eq.slett("501-101");
k.eldre(30_000);
push("EQLive|1|JTDRankedRecentTimes", [eq.utenLagring(0, 1, naaLokal())]);
await k.kontroll();
const o = await vent("ny oversikt", (x) => x.hendelse === "oversikt");
const ider = o.passeringer.map((x) => x.id);
assert.ok(!ider.includes("501-101") && ider.includes("500-101") && ider.includes("503-103"), ider.join());

// Ny stasjon lagt til midt i rennet: fanges opp med en gang, sammen med passeringen som avslørte den
fikk.length = 0;
eq.Event.StasjonsOppsett[105] = { ...eq.Event.StasjonsOppsett[101], UID: 105, Navn: "MT1", Sortering: 3.5, Stasjon: { UID: 205, ErSkyting: false, Navn: "MT" } };
eq.pass(0, 5, naaLokal());
push("EQLive|1|JTDRankedRecentTimes", [eq.siste()]);
const o2 = await vent("oversikt med ny stasjon", (x) => x.hendelse === "oversikt", 2500);
assert.ok(o2.stasjoner.some((x) => x.navn === "MT1") && o2.passeringer.some((x) => x.id === "500-105"));

assert.equal(k.maling().passeringerViaPush, 2);
k.stopp();
assert.equal(hub.fn.size, 0);

// 6. Reprise i samme format
const m = await hentRenn(1);
const rep = [];
await new Promise((ferdig) => apent.reprise(m, { fart: 60 }, (t, d) => { rep.push([t, d]); if (t === "slutt") ferdig(); }));
assert.equal(rep[0][0], "oversikt");
assert.equal(rep[0][1].passeringer.length, 0);
assert.equal(rep.filter(([t]) => t === "passering").length, m.pass.length);

eq.server.close(); eq.server.closeAllConnections();
console.log("Kanal og åpent grensesnitt: bestått");
process.exit();
