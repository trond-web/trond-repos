// Live-kanal: én per renn som pågår, uansett hvor mange som ser på. Tar imot push fra EQ (passeringer, løperendringer
// og skiver), poller som reserve, og sender alt nytt videre til lytterne med tidsstempel for når det kom.
import { hentRenn, hentSisteTider, hentStartliste, hentSkiver, skive, passering, statusFra, byggLopere, lokalMs, naaLokal } from "./eq.mjs";
import { klargjor, leggTil, oppdaterLopere } from "../public/modell.js";

const liste = (d) => (Array.isArray(d) ? d : Object.values(d?.Items ?? d ?? {}));
const nokkel = (p) => `${p[0]}-${p[1]}`;
const likt = (p) => p.slice(2).join();
const andel = (s, a) => (s.length ? s[Math.min(s.length - 1, Math.floor(s.length * a))] : null);

export class Kanal {
  lyttere = new Set(); // (type, data) => void
  skiver = new Map();
  #sett = new Map(); // passering -> { verdi, tid (når vi fikk den) }
  #avslutt = []; #stoppet = false; #bom = 0; #lopere = new Map();
  #maling = { push: 0, reserve: 0, ventetid: [] };

  constructor(modell, hub) { this.id = modell.id; this.hub = hub; this.r = klargjor(modell); this.tidssone = modell.tidssone; }

  // Push regnes som nede også når den er tilkoblet, men poller stadig finner passeringer den ikke har levert
  get push() { return this.hub.tilkoblet && this.#bom < 3; }

  // Modellen slik den er akkurat nå, i samme form som hentRenn gir
  modell() { const { L, S, K, E, P, alle, median, ...m } = this.r; return { ...m, pass: alle }; }
  send(type, data) { for (const l of this.lyttere) l(type, data); }
  puls() { return { naa: naaLokal(this.tidssone), utc: Date.now(), hub: this.push }; }

  nyeTider(items, kilde) {
    const mottatt = Date.now();
    const status = [];
    const nye = [];
    for (const t of items) {
      const p = passering(t);
      if (p) {
        const f = this.#sett.get(nokkel(p));
        // Ukjent stasjon eller løper i direktedata: oppsettet er endret siden vi hentet det
        if (kilde === "push" && (!this.r.L.has(p[0]) || !this.r.S.has(p[1]))) this.snartKontroll();
        if (f?.verdi === likt(p) || !this.r.L.has(p[0]) || !this.r.S.has(p[1])) continue;
        this.#sett.set(nokkel(p), { verdi: likt(p), tid: mottatt });
        nye.push(p);
        if (!f) this.#mal(p, kilde, mottatt);
      } else {
        const s = statusFra(t);
        const l = s && this.r.L.get(t.EtappeDeltakerUID);
        if (l && l.status !== s) status.push({ ...l, status: s });
      }
    }
    if (kilde === "push") this.#bom = 0;
    if (nye.length) { leggTil(this.r, nye); this.send("pass", { mottatt, kilde, pass: nye }); }
    if (status.length) this.nyeLopere(status, kilde);
  }
  #mal(p, kilde, mottatt) {
    this.#maling[kilde === "push" ? "push" : "reserve"]++;
    if (kilde === "reserve") this.#bom++;
    // Skytepasseringer kan ha kunstig klokkeslett, så de sier ingenting om forsinkelsen
    if (kilde === "kontroll" || this.r.S.get(p[1]).type === "skyting") return;
    this.#maling.ventetid.push(naaLokal(this.tidssone, new Date(mottatt)) - p[2]);
    if (this.#maling.ventetid.length > 5000) this.#maling.ventetid.shift();
  }
  maling() {
    const s = [...this.#maling.ventetid].sort((a, b) => a - b);
    return { push: this.push, passeringerViaPush: this.#maling.push, passeringerViaReserve: this.#maling.reserve, fraRegistreringTilServerMs: { antall: s.length, median: andel(s, 0.5), p95: andel(s, 0.95) } };
  }

  // tomStatus: false når kilden ikke kan brukes til å oppheve en DNS, DNF eller DSQ
  nyeLopere(lopere, kilde, tomStatus = true) {
    const kjent = new Set(this.r.etapper.map((e) => e.id));
    const endret = lopere.filter((l) => kjent.has(l.etappe)).map((l) => {
      const f = this.r.L.get(l.ed);
      return f?.status && !l.status && !tomStatus ? { ...l, status: f.status } : l;
    }).filter((l) => JSON.stringify(l) !== JSON.stringify(this.#uten(this.r.L.get(l.ed))));
    if (!endret.length) return;
    const mottatt = Date.now();
    const naa = naaLokal(this.tidssone);
    for (const l of endret) if (l.status && l.status !== this.r.L.get(l.ed)?.status) l.statusKl = naa; else if (l.status) l.statusKl = this.r.L.get(l.ed)?.statusKl;
    oppdaterLopere(this.r, endret);
    this.send("lopere", { mottatt, kilde, lopere: endret });
  }
  #uten(l) { if (!l) return null; const { statusKl, ...resten } = l; return resten; }

  nySkive(s) {
    if (!s || (s.renn && s.renn !== this.id)) return;
    const f = JSON.stringify(s);
    if (this.skiver.get(s.skive) === f || (s.ferdig && !this.skiver.has(s.skive))) return;
    if (s.ferdig) this.skiver.delete(s.skive); else this.skiver.set(s.skive, f);
    this.send("skive", { mottatt: Date.now(), ...s });
  }

  // Arrangøren kan endre oppsettet midt i rennet. Da må vi hente det på nytt med en gang, men aldri oftere enn hvert femte sekund.
  #snart = null; #sistSnart = 0;
  snartKontroll() {
    if (this.#snart || this.#stoppet) return;
    this.#snart = setTimeout(() => {
      this.#snart = null;
      this.#sistSnart = Date.now();
      this.kontroll().catch((feil) => console.warn(`Renn ${this.id}:`, feil.message));
    }, Math.max(500, this.#sistSnart + 5000 - Date.now()));
  }

  // Full kontroll mot EQ: fanger rettelser, slettede passeringer og nye løpere
  async kontroll() {
    const startet = Date.now();
    const m = await hentRenn(this.id);
    if (this.#stoppet || (!m.lopere.length && this.r.lopere.length)) return;
    const har = new Set(m.pass.map(nokkel));
    const slettet = m.pass.length > 0 && [...this.#sett].some(([k, v]) => !har.has(k) && v.tid < startet - 20_000);
    const nyttOppsett = JSON.stringify([m.klasser, m.stasjoner, m.etapper]) !== JSON.stringify([this.r.klasser, this.r.stasjoner, this.r.etapper]);
    if (slettet || nyttOppsett) {
      // Det som kom mens vi hentet, er ikke med i svaret og må beholdes
      const ferske = [...this.r.alle].filter((p) => !har.has(nokkel(p)) && this.#sett.get(nokkel(p))?.tid >= startet - 20_000);
      for (const l of m.lopere) if (l.status) l.statusKl = this.r.L.get(l.ed)?.statusKl;
      this.r = klargjor({ ...m, pass: [...m.pass, ...ferske] });
      this.#sett = new Map(this.r.alle.map((p) => [nokkel(p), { verdi: likt(p), tid: startet }]));
      this.send("frisk", { mottatt: Date.now() });
      return;
    }
    const nye = m.pass.filter((p) => this.#sett.get(nokkel(p))?.verdi !== likt(p) && !(this.#sett.get(nokkel(p))?.tid >= startet));
    const mottatt = Date.now();
    for (const p of nye) { if (!this.#sett.has(nokkel(p))) this.#mal(p, "kontroll", mottatt); this.#sett.set(nokkel(p), { verdi: likt(p), tid: mottatt }); }
    if (nye.length) { leggTil(this.r, nye); this.send("pass", { mottatt, kilde: "kontroll", pass: nye }); }
    this.nyeLopere(m.lopere, "kontroll");
  }

  eldre(ms) { for (const v of this.#sett.values()) v.tid -= ms; } // for testene: lat som om alt kom tidligere

  #gjenta(fn, ventetid, forsteOm = 0) {
    let timer;
    const runde = async () => {
      let feilet = false;
      try { await fn(); } catch (feil) { feilet = true; if (!this.#stoppet) console.warn(`Renn ${this.id}:`, feil.message); }
      if (!this.#stoppet) timer = setTimeout(runde, feilet ? Math.max(3000, ventetid()) : ventetid());
    };
    timer = setTimeout(runde, forsteOm);
    this.#avslutt.push(() => clearTimeout(timer));
  }
  start() {
    const naa = Date.now();
    for (const p of this.r.alle) this.#sett.set(nokkel(p), { verdi: likt(p), tid: naa });
    const id = String(this.id);
    const skivestasjoner = [...new Set(this.r.stasjoner.map((s) => s.skive).filter(Boolean))];
    this.#avslutt.push(
      this.hub.abonner("EQLive", id, "JTDRankedRecentTimes", (d) => this.nyeTider(liste(d), "push")),
      this.hub.abonner("EQLive", id, "ContestantsChanged", (d) => this.nyeLopere(byggLopere(liste(d).filter((x) => x?.EtappeDeltaker)), "push")),
      this.hub.abonner("EQLive", id, "ContestantsDeleted", () => this.snartKontroll()),
      this.hub.abonner("EQLive", id, "EventChanged", () => this.snartKontroll()),
      ...skivestasjoner.map((s) => this.hub.abonner("EQLiveLiveShooting", String(s), "", (d) => [d].flat().forEach((x) => this.nySkive(skive(x))))),
    );
    // Reserve. Går tett når push er nede, og rolig som kontroll når den virker
    this.#gjenta(async () => this.nyeTider(await hentSisteTider(this.id, this.push ? 200 : 80), "reserve"), () => (this.push ? 3000 : 600));
    this.#gjenta(async () => this.nyeLopere(await hentStartliste(this.id), "reserve", false), () => (this.push ? 20_000 : 5000), 3000);
    this.#gjenta(() => this.kontroll(), () => 60_000, 60_000);
    for (const s of skivestasjoner) this.#gjenta(async () => {
      const inne = await hentSkiver(s);
      inne.forEach((x) => this.nySkive(x));
      // Skiver som er borte hos EQ, er ferdige. Med flere skivestasjoner vet vi ikke hvilken skiva hørte til
      const aktive = new Set(inne.map((x) => x.skive));
      if (skivestasjoner.length === 1) for (const [nr, f] of this.skiver) if (!aktive.has(nr)) this.nySkive({ ...JSON.parse(f), ferdig: true });
    }, () => (this.push ? 1500 : 700));
    const puls = setInterval(() => this.send("puls", this.puls()), 10_000);
    const logg = setInterval(() => this.#logg(), 300_000);
    this.#avslutt.push(() => clearInterval(puls), () => clearInterval(logg));
    return this;
  }
  #logg() { if (this.#maling.push + this.#maling.reserve) console.log(`Renn ${this.id} måling:`, JSON.stringify(this.maling())); }
  stopp() { this.#stoppet = true; clearTimeout(this.#snart); this.#logg(); this.#avslutt.forEach((f) => f()); }
}
