// Åpent grensesnitt (v1) for andre skjermer og løsninger. Samme data som appen bruker, men med navngitte felt.
// Feltene er en avtale med andre: legg gjerne til nye, men ikke endre eller fjern dem som finnes.
import { rangering, serier, skyting, tid, klargjor, leggTil } from "../public/modell.js";

const klokke = (ms) => (ms == null ? null : new Date(ms).toISOString().slice(0, 23));
const STASJON = { inn: "inn-standplass", ut: "ut-standplass", skyting: "skyting", resultat: "skyting", mal: "mal", veksling: "veksling", start: "start", mellom: "mellomtid" };

export function loper(r, l) {
  const k = r.K.get(l.klasse);
  return { id: l.ed, startnr: l.nr, navn: l.navn, klubb: l.klubb, nasjon: l.land || null, klasse: k?.navn ?? "", klasseId: l.klasse, etappeId: l.etappe, start: klokke(l.start), status: l.status || "OK", statusTid: klokke(l.statusKl), lag: l.lag ?? null };
}

// Rangeres ikke klassen hos EQ (de yngste), sendes verken tid, plass eller avstand
export function passering(r, p, rang = null) {
  const l = r.L.get(p[0]);
  const s = r.S.get(p[1]);
  const k = r.K.get(l.klasse);
  const x = k?.rangert ? (rang ?? rangering(r, l.klasse, s.id)).find((y) => y.l.ed === l.ed) : null;
  const serie = r.E.get(l.etappe).serier.findIndex((q) => Object.values(q).includes(s.id));
  return {
    id: `${p[0]}-${p[1]}`, loperId: l.ed, startnr: l.nr, navn: l.navn, klubb: l.klubb, klasse: k?.navn ?? "", klasseId: l.klasse,
    stasjon: s.navn, stasjonId: s.id, type: STASJON[s.type] ?? "mellomtid", serie: serie >= 0 ? serie + 1 : null, offentlig: s.vis,
    klokke: klokke(p[2]), tidMs: k?.rangert ? p[3] : null, tid: k?.rangert ? tid(p[3]) : null, straffMs: k?.rangert ? p[4] : null,
    skyting: serier(p[5]), plass: x?.plass ?? null, bakMs: x?.diff ?? null,
  };
}
export function passeringer(r, pass = r.alle) {
  const lagret = new Map();
  return pass.map((p) => {
    const n = `${r.L.get(p[0]).klasse}-${p[1]}`;
    if (!lagret.has(n)) lagret.set(n, rangering(r, r.L.get(p[0]).klasse, p[1]));
    return passering(r, p, lagret.get(n));
  });
}

export function skive(r, s) {
  const l = s.nr ? r.lopere.find((x) => x.nr === s.nr) : null;
  return {
    skive: s.skive, startnr: s.nr, loperId: l?.ed ?? null, navn: l?.navn ?? s.navn ?? "", klubb: l?.klubb ?? "", klasse: r.K.get(l?.klasse)?.navn ?? "", serie: s.serie,
    blinker: [...s.blinker].map((x) => (x === "0" ? "treff" : s.ferdig ? "bom" : "star")),
    skudd: (s.rekke.match(/M|\d/g) ?? []).map((x, i) => ({ nr: i + 1, treff: x !== "M", blink: x === "M" ? null : Number(x) })),
    ferdig: s.ferdig,
  };
}

export function oversikt(r, { status, skiver = [] } = {}) {
  return {
    renn: { id: r.id, navn: r.navn, dato: r.dato, sted: r.sted, arrangor: r.arrangor, tidssone: r.tidssone, status },
    klasser: r.klasser.map((k) => ({ id: k.id, navn: k.navn, rangert: k.rangert })),
    stasjoner: r.stasjoner.map((s) => ({ id: s.id, navn: s.navn, etappeId: s.etappe, type: STASJON[s.type] ?? "mellomtid", rekkefolge: s.rekke, offentlig: s.vis })),
    lopere: r.lopere.map((l) => ({ ...loper(r, l), skyting: skyting(r, l.ed).map((x) => x.bom) })),
    passeringer: passeringer(r),
    skiver: skiver.map((s) => skive(r, s)),
  };
}

// Oversetter en hendelse fra kanalen til hendelsene i v1
export function hendelser(kanal, type, data) {
  const r = kanal.r;
  const tidsmerke = { mottatt: data.mottatt && new Date(data.mottatt).toISOString(), kilde: data.kilde };
  if (type === "pass") return passeringer(r, data.pass).map((p) => ["passering", { ...p, ...tidsmerke }]);
  if (type === "lopere") return data.lopere.map((l) => ["loper", { ...loper(r, r.L.get(l.ed)), ...tidsmerke }]);
  if (type === "skive") return [["skive", { ...skive(r, data), mottatt: tidsmerke.mottatt }]];
  if (type === "puls") return [["puls", { tid: new Date(data.utc).toISOString(), push: data.hub }]];
  if (type === "frisk") return [["oversikt", oversikt(r, { status: "pagar", skiver: [...kanal.skiver.values()].map((s) => JSON.parse(s)) })]];
  return [];
}

// Et ferdig renn sendt på nytt i samme format, så skjermer kan bygges og testes uten et renn som pågår
export function reprise(modell, { fra = null, fart = 1 }, send) {
  const r = klargjor({ ...modell, pass: [] });
  const alle = [...modell.pass].filter((p) => r.L.has(p[0]) && r.S.has(p[1])).sort((a, b) => a[2] - b[2]);
  const forst = alle[0]?.[2] ?? 0;
  const start = fra ? Date.parse(`${new Date(forst).toISOString().slice(0, 10)}T${fra}Z`) : forst - 5000;
  let i = alle.findIndex((p) => p[2] > start);
  if (i < 0) i = alle.length;
  leggTil(r, alle.slice(0, i));
  send("oversikt", { ...oversikt(r, { status: "reprise" }), reprise: { fart, fra: klokke(start) } });
  const t0 = Date.now();
  const klokka = setInterval(() => {
    const t = start + (Date.now() - t0) * fart;
    const nye = [];
    while (i < alle.length && alle[i][2] <= t) nye.push(alle[i++]);
    if (nye.length) leggTil(r, nye);
    for (const p of passeringer(r, nye)) send("passering", { ...p, mottatt: new Date().toISOString(), kilde: "reprise" });
    if (i >= alle.length) { clearInterval(klokka); clearInterval(puls); send("slutt", {}); }
  }, 100);
  const puls = setInterval(() => send("puls", { tid: new Date().toISOString(), push: false }), 10_000);
  return () => { clearInterval(klokka); clearInterval(puls); };
}
