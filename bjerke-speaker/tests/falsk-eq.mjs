// Etterlignet EQ Timing med et renn som pågår akkurat nå. Alle navn er oppdiktet.
import http from "node:http";
import { naaLokal } from "../lib/eq.mjs";
export function falskEq({ start = naaLokal() - 9 * 60_000 } = {}) {
  const iso = (ms) => new Date(ms).toISOString().slice(0, 23);
  const dag = iso(start).slice(0, 10);
  const st = [["IS1", "Inn skyting", 1], ["Skyting 1", "Skyting", 2], ["US1", "Ut skyting", 3], ["Mål", "Mål", 4]];
  const Event = {
    UID: 1, Navn: "Prøverennet", Dato: `${dag}T00:00:00`, Sted: "Prøvebanen", Arrangor: "Prøvelaget", TidsSone: "Europe/Oslo", RangeringOpplosning: 100, Livestream: "",
    Etapper: { 10: { UID: 10, Navn: "Sprint", Type: "interval-shooting", VirtuellType: 0 } },
    Klasser: { 20: { UID: 20, Navn: "Senior", Rangering: true, Prioritet: 1 }, 21: { UID: 21, Navn: "Rekrutt", Rangering: false, Prioritet: 2 } },
    StasjonsOppsett: Object.fromEntries(st.map(([n, s, r]) => [100 + r, { UID: 100 + r, Navn: n, EtappeUID: 10, Sortering: r, Km: 0, Er_offentlig: true, Er_stopp: n === "Mål", Stasjon: { UID: 200 + r, ErSkyting: s === "Skyting", Navn: s } }])),
  };
  const folk = [["Ada", "Prøve", "Bjerke IL"], ["Bo", "Eksempel", "Testlaget"], ["Cato", "Dummy", "<b>Slemt & lag</b>"], ["Dina", "Fiktiv", "Bjerke IL"], ["Even", "Oppdiktet", "Testlaget"]];
  const Items = folk.map(([f, e, k], i) => ({
    UID: 300 + i, Startnummer: i + 1, Klubbnavn: k, Klasse: { UID: i === 4 ? 21 : 20 }, Utover: { UID: 400 + i, NavnFormatert: `${f} ${e}`, Aar: 2000, Land: { IOC: "NOR" } }, StafettDeltakere: {},
    EtappeDeltaker: { [500 + i]: { UID: 500 + i, Etappe: { UID: 10 }, Starttid: iso(start + i * 30_000) } },
  }));
  const passeringer = []; // legges til underveis av testen
  const skiver = [];
  const lag = (i, stasjon, kl, tillegg = "") => ({ EtappeDeltakerUID: 500 + i, StasjonsOppsettUID: 100 + stasjon, PasseringsTid: iso(kl), AkkumulertTid: kl - start - i * 30_000, RangeringsTid: kl - start - i * 30_000, PoengMS: 0, Tillegg: tillegg, StatusTekst: "TIME" });
  const pass = (...a) => { passeringer.push(lag(...a)); };
  const slett = (id) => { passeringer.splice(passeringer.findIndex((p) => `${p.EtappeDeltakerUID}-${p.StasjonsOppsettUID}` === id), 1); };
  const server = http.createServer((q, s) => {
    const sti = q.url.split("?")[0];
    const svar = sti === "/Events" ? [{ Id: 1, Name: "Prøverennet", Date: `${dag}T00:00:00`, Starttime: iso(start), EndTime: `${dag}T23:59:59`, Sport: { Id: 25 }, Organizer: { Name: "Prøvelaget" }, City: { Name: "Prøvebanen" }, Meta: { GotResults: true, GotContestants: true } }]
      : sti === "/Event/1" ? Event : sti === "/Startlist/1" ? { Items } : sti === "/Scroll/Total/1" ? { Items: passeringer } : sti.startsWith("/Result/Total/1/") ? { Items: [] } : sti === "/LiveShooting/202" ? skiver : null;
    s.writeHead(svar ? 200 : 404, { "Content-Type": "application/json" }).end(JSON.stringify(svar));
  });
  return { server, pass, utenLagring: lag, slett, siste: () => passeringer.at(-1), skiver, start, Event, Items };
}
