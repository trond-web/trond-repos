// Statistikk over rennene: fullførte menn og kvinner per renn og sesong, påmeldte til kommende renn og
// totaler per sesong. Skrives til data/statistikk.json og vises i fanen Statistikk.
//
// Distansene i samme arrangement (Markatrimmen 12 km og 36 km) slås sammen til ett renn, og samme renn
// kobles mellom år på navnet uten årstall og distanse («Sjusjøen Skimarathon 2026 – Sjusjøen
// Langrennstadion» og «Sjusjøen Skimarathon – 40 km, fri» blir «Sjusjøen Skimarathon»).
import { foldTekst } from "./felles.mjs";
import { kjerne } from "./omtale.mjs";

const DAG = 86_400_000;

// Rennets navn uten årstall, distanse, variant og sted
export function rennNavn(tekst) {
  return kjerne(String(tekst ?? ""))
    .replace(/\b(19|20)\d{2}\b/g, "")
    .trim()
    .replace(/\s+-\s+.*$/, "")
    // «Marcialonga Bodø 22.mars», «Marcialonga Bodø Ski Classics, 21.mars»
    .replace(/,?\s*\d{1,2}\.\s*\p{L}+\.?$/u, "")
    .replace(/\s+Ski Classics$/i, "")
    .replace(/\s+(klassisk|fri|skøyting|classic|free|trim|mosjon)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}
export const rennNokkel = (tekst) => foldTekst(rennNavn(tekst)).replace(/[^a-z0-9]+/g, " ").trim();

const sum = (liste, kj) => liste.reduce((s, x) => s + (x[kj] ?? 0), 0);

// rankinger: Map sesong -> ren sesongranking (lop med antall {M, K}, og M/K-listene med løpere).
// kommende: kommende.json fra samme kjøring. iDag: "YYYY-MM-DD".
export function lagStatistikk(rankinger, kommende, { iDag, oppdatert = new Date().toISOString() } = {}) {
  const sesonger = [...rankinger.keys()].sort();
  const iDagMs = Date.parse(iDag);
  const grupper = new Map();

  // ---------- Renn per sesong ----------
  for (const sesong of sesonger) {
    const r = rankinger.get(sesong);
    for (const l of r.lop ?? []) {
      if (!l.antall || l.dato > iDag) continue;
      const navn = rennNavn(l.arrangement || l.navn);
      const k = rennNokkel(l.arrangement || l.navn);
      if (!k) continue;
      let g = grupper.get(k);
      if (!g) grupper.set(k, (g = { navn, land: l.land ?? null, niva: {}, per: {} }));
      if (l.dato >= (g.sist ?? "")) {
        g.sist = l.dato;
        g.navn = navn;
        if (l.land) g.land = l.land;
      }
      g.niva[l.niva] = (g.niva[l.niva] ?? 0) + 1;
      const s = (g.per[sesong] ??= { dato: l.dato, M: 0, K: 0, distanser: [] });
      if (l.dato < s.dato) s.dato = l.dato;
      s.M += l.antall.M ?? 0;
      s.K += l.antall.K ?? 0;
      s.distanser.push({ navn: l.navn, km: l.km ?? null, M: l.antall.M ?? 0, K: l.antall.K ?? 0, id: l.id });
    }
  }

  // ---------- Kommende renn: påmeldte, og fullførte sist rennet ble arrangert ----------
  const kommendeGrupper = new Map();
  for (const l of kommende?.lop ?? []) {
    if (!l.antall || l.dato < iDag) continue;
    const k = rennNokkel(l.navn);
    if (!k) continue;
    let g = kommendeGrupper.get(k);
    if (!g) kommendeGrupper.set(k, (g = { navn: rennNavn(l.navn), nokkel: k, dato: l.dato, land: l.land ?? null, niva: l.niva, M: 0, K: 0, antatt: false, distanser: [], side: l.side ?? null, id: l.id }));
    if (l.dato < g.dato) g.dato = l.dato;
    g.M += l.antall.M ?? 0;
    g.K += l.antall.K ?? 0;
    if (l.antattListe) g.antatt = true;
    g.distanser.push({ navn: l.navn, km: l.km ?? null, M: l.antall.M ?? 0, K: l.antall.K ?? 0, id: l.id });
  }
  const paameldt = [...kommendeGrupper.values()]
    .map((g) => {
      // Forrige utgave: siste sesong der rennet ble gått minst 200 dager før denne datoen
      const h = grupper.get(g.nokkel);
      const forrige = h
        ? Object.entries(h.per)
            .filter(([, s]) => Date.parse(g.dato) - Date.parse(s.dato) > 200 * DAG)
            .sort((a, b) => b[1].dato.localeCompare(a[1].dato))[0]
        : null;
      const { nokkel, ...rest } = g;
      return { ...rest, forrige: forrige ? { sesong: forrige[0], dato: forrige[1].dato, M: forrige[1].M, K: forrige[1].K } : null };
    })
    .sort((a, b) => a.dato.localeCompare(b.dato) || b.M + b.K - (a.M + a.K));

  // ---------- Totaler per sesong ----------
  const totaler = sesonger.map((sesong) => {
    const r = rankinger.get(sesong);
    const lop = (r.lop ?? []).filter((l) => l.antall && l.dato <= iDag);
    const arr = new Set(lop.map((l) => rennNokkel(l.arrangement || l.navn)));
    return {
      sesong,
      navn: r.navn ?? sesong,
      renn: arr.size,
      lop: lop.length,
      M: sum(lop.map((l) => l.antall), "M"),
      K: sum(lop.map((l) => l.antall), "K"),
      loperM: (r.M ?? []).length,
      loperK: (r.K ?? []).length,
      fra: lop.reduce((m, l) => (l.dato < m ? l.dato : m), "9999"),
      til: lop.reduce((m, l) => (l.dato > m ? l.dato : m), ""),
    };
  });

  // Sesongen så langt mot samme tid sesongen før (samme dato ett år tilbake)
  let saaLangt = null;
  const iaar = sesonger.at(-1);
  const fjor = sesonger.at(-2);
  if (iaar && fjor) {
    const grense = new Date(iDagMs - 365 * DAG).toISOString().slice(0, 10);
    const telle = (sesong, til) => {
      const r = rankinger.get(sesong);
      const lop = (r.lop ?? []).filter((l) => l.antall && l.dato <= til);
      const loperM = new Set();
      const loperK = new Set();
      const idx = new Set(lop.map((l) => r.lop.indexOf(l)));
      for (const [kj, sett] of [["M", loperM], ["K", loperK]]) for (const p of r[kj] ?? []) if ((p[7] ?? []).some((x) => idx.has(x[0]))) sett.add(p[0] + "|" + p[3]);
      return { renn: new Set(lop.map((l) => rennNokkel(l.arrangement || l.navn))).size, M: sum(lop.map((l) => l.antall), "M"), K: sum(lop.map((l) => l.antall), "K"), loperM: loperM.size, loperK: loperK.size };
    };
    saaLangt = { til: iDag, fjorTil: grense, iaar: { sesong: iaar, ...telle(iaar, iDag) }, fjor: { sesong: fjor, ...telle(fjor, grense) } };
  }

  // ---------- Alle renn ----------
  const renn = [...grupper.values()]
    .map((g) => {
      const niva = Object.entries(g.niva).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const per = Object.fromEntries(Object.entries(g.per).map(([s, x]) => [s, { ...x, distanser: x.distanser.sort((a, b) => (b.km ?? 0) - (a.km ?? 0)) }]));
      return { navn: g.navn, land: g.land, niva, sist: g.sist, per };
    })
    .sort((a, b) => a.navn.localeCompare(b.navn, "nb"));

  return { oppdatert, iDag, sesonger, totaler, saaLangt, paameldt, renn };
}
