// Tidligere resultater per utøver fra alle skiskytterrenn hos EQ siden 1. januar 2025. Bygges rolig i bakgrunnen
// (høyst tre renn om gangen) og lagres på disk. Utøvere under 13 år og klasser uten rangering tas ikke med.
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { hent, byggLopere } from "./eq.mjs";

const MIN_ALDER = 13;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const liste = (d) => Object.values(d?.Items ?? d ?? {});

export async function rennHistorikk(r) {
  const [e, sl] = await Promise.all([hent(`/Event/${r.id}`), hent(`/Startlist/${r.id}?count=20000`)]);
  const lopere = new Map(byggLopere(sl).map((l) => [l.ed, l]));
  const klasser = new Map(Object.values(e.Klasser).map((k) => [k.UID, k]));
  const rader = [];
  for (const et of Object.values(e.Etapper).filter((x) => x.VirtuellType === 0)) {
    const res = liste(await hent(`/Result/Total/${r.id}/${et.UID}?count=20000&allpasses=true&justTimeData=true`));
    const antall = new Map();
    for (const t of res) if (t.StatusTekst === "TIME") antall.set(t.KlasseUID, (antall.get(t.KlasseUID) ?? 0) + 1);
    for (const t of res) {
      const l = lopere.get(t.EtappeDeltakerUID);
      const k = klasser.get(l?.klasse);
      if (!l?.uid || !k?.Rangering || !l.fodt || Number(r.dato.slice(0, 4)) - l.fodt < MIN_ALDER || t.StatusTekst === "DNS") continue;
      const iMal = t.StatusTekst === "TIME";
      rader.push([l.uid, k.Navn.trim(), iMal ? t.Plassering?.Klasse || null : null, antall.get(t.KlasseUID) ?? 0, iMal ? "" : t.StatusTekst, iMal ? String(t.Tillegg ?? "").trim() : "", iMal ? t.Diff?.Klasse ?? 0 : null]);
    }
  }
  return rader;
}

export class Historikk {
  constructor(fil) { this.fil = fil; this.renn = {}; this.perUtover = new Map(); this.totalt = 0; }

  async start(hentListe) {
    try { this.renn = JSON.parse(await readFile(this.fil, "utf8")).renn ?? {}; } catch {}
    for (const [id, r] of Object.entries(this.renn)) this.#indekser(Number(id), r);
    for (;;) {
      try { await this.#oppdater(await hentListe()); } catch (feil) { console.warn("Historikk:", feil.message); }
      await pause(3 * 3_600_000);
    }
  }
  #indekser(id, r) {
    for (const rad of r.rader) {
      if (!this.perUtover.has(rad[0])) this.perUtover.set(rad[0], new Map());
      this.perUtover.get(rad[0]).set(`${id}|${rad[1]}`, { renn: id, dato: r.dato, navn: r.navn, klasse: rad[1], plass: rad[2], antall: rad[3], status: rad[4], skyting: rad[5], diff: rad[6] });
    }
  }
  async #oppdater(alle) {
    const ferdige = alle.filter((r) => r.status === "ferdig" && r.resultat).reverse();
    this.totalt = ferdige.length;
    let nye = 0;
    const ko = ferdige.filter((r) => !this.renn[r.id]);
    const arbeider = async () => {
      for (let r; (r = ko.shift()); ) {
        try {
          this.renn[r.id] = { dato: r.dato, navn: r.navn, rader: await rennHistorikk(r) };
          this.#indekser(r.id, this.renn[r.id]);
          if (++nye % 25 === 0) await this.#lagre();
        } catch (feil) { console.warn(`Historikk ${r.id}:`, feil.message); }
        await pause(250);
      }
    };
    await Promise.all([arbeider(), arbeider(), arbeider()]);
    if (nye) await this.#lagre();
  }
  async #lagre() {
    await mkdir(dirname(this.fil), { recursive: true });
    await writeFile(this.fil + ".ny", JSON.stringify({ renn: this.renn }));
    await rename(this.fil + ".ny", this.fil);
  }
  // Tidligere resultater for alle i et renn, slik de var kjent før rennet. Kompakt, siden det kan være flere hundre løpere.
  forRenn(m) {
    const rangert = new Set(m.klasser.filter((k) => k.rangert).map((k) => k.id));
    const ut = { klar: this.totalt > 0 && Object.keys(this.renn).length >= this.totalt * 0.98, renn: {}, utovere: {} };
    for (const l of m.lopere) {
      if (!l.uid || !rangert.has(l.klasse)) continue;
      const rader = [...(this.perUtover.get(l.uid)?.values() ?? [])].filter((x) => x.dato < m.dato).sort((a, b) => b.dato.localeCompare(a.dato));
      if (rader.length) ut.utovere[l.uid] = rader.map((x) => { ut.renn[x.renn] = { dato: x.dato, navn: x.navn }; return [x.renn, x.klasse, x.plass, x.antall, x.skyting]; });
    }
    return ut;
  }
  hentUtover(uid) {
    return { klare: Object.keys(this.renn).length, totalt: this.totalt, resultater: [...(this.perUtover.get(uid)?.values() ?? [])].sort((a, b) => b.dato.localeCompare(a.dato)) };
  }
}
