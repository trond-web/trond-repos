// "Visste du at ..."-fakta øverst på siden, regnet ut fra rankingen og påmeldingslistene.
const JORDA_RUNDT_KM = 40_075;

const kjonnsListe = (data) => [...(data.M ?? []).map((p) => ["M", p]), ...(data.K ?? []).map((p) => ["K", p])];

// kommende: utdata fra lagKommende. fjor: rankingen for forrige sesong. iaar: rankingen for inneværende sesong.
export function lagFunFacts({ kommende, fjor, iaar, iDag, oppdatert }) {
  const fakta = [];
  const vinterAr = Number(iDag.slice(0, 4)) + (Number(iDag.slice(5, 7)) >= 7 ? 1 : 0);

  if (kommende) {
    // Ekte påmeldingslister (ikke de antatte Ski Classics-listene)
    const ekte = kommende.lop.filter((l) => !l.antattListe);
    const menn = ekte.reduce((s, l) => s + (l.antall.M ?? 0), 0);
    const kvinner = ekte.reduce((s, l) => s + (l.antall.K ?? 0), 0);
    if (menn + kvinner > 0) {
      fakta.push({
        ikon: "📝",
        tall: menn + kvinner,
        tekst: "påmeldinger til kommende renn",
        detalj: `${kvinner.toLocaleString("nb-NO")} kvinner og ${menn.toLocaleString("nb-NO")} menn (${Math.round((100 * kvinner) / (menn + kvinner))} % kvinner)`,
      });
    }
    let eldste = null;
    for (const l of ekte) {
      for (const kj of ["M", "K"]) {
        for (const p of l.pameldte[kj] ?? []) {
          const [navn, fodt] = typeof p === "number" ? [kommende[kj][p][0], kommende[kj][p][3]] : [p[0], p[2]];
          if (fodt && fodt >= 1915 && (!eldste || fodt < eldste.fodt)) eldste = { navn, fodt, renn: l.navn };
        }
      }
    }
    if (eldste) {
      fakta.push({ ikon: "👴", tall: vinterAr - eldste.fodt, enhet: "år", tekst: "er den eldste påmeldte", detalj: `${eldste.navn} (født ${eldste.fodt}) skal gå ${eldste.renn}` });
    }
    const storst = [...ekte].sort((a, b) => b.antall.M + b.antall.K - (a.antall.M + a.antall.K))[0];
    if (storst) fakta.push({ ikon: "🏁", tall: storst.antall.M + storst.antall.K, tekst: `påmeldte til ${storst.navn}`, detalj: "flest påmeldte av alle kommende renn så langt" });
  }

  // Kilometer med konkurranser i sesongen: renn som er gått + kommende renn
  if (kommende || iaar) {
    const gatt = (iaar?.lop ?? []).reduce((s, l) => s + (l.km ?? 0), 0);
    const kommer = (kommende?.lop ?? []).reduce((s, l) => s + (l.km ?? 0), 0);
    const antall = (iaar?.lop?.length ?? 0) + (kommende?.lop?.length ?? 0);
    if (gatt + kommer > 0) fakta.push({ ikon: "📏", tall: Math.round(gatt + kommer), enhet: "km", tekst: "med konkurranser denne sesongen", detalj: `fordelt på ${antall} renn som er gått eller har påmelding` });
  }

  if (fjor) {
    const lop = fjor.lop;
    const km = lop.reduce((s, l) => s + (l.km ?? 0) * ((l.antall.M ?? 0) + (l.antall.K ?? 0)), 0);
    fakta.push({ ikon: "🌍", tall: Math.round(km), enhet: "km", tekst: `gikk alle løperne til sammen i ${fjor.navn}`, detalj: `${(km / JORDA_RUNDT_KM).toLocaleString("nb-NO", { maximumFractionDigits: 0 })} ganger rundt jorda` });

    let tideler = 0;
    for (const [, p] of kjonnsListe(fjor)) for (const r of p[7]) tideler += r[2];
    const timer = tideler / 36_000;
    fakta.push({ ikon: "⏱️", tall: Math.round(timer), enhet: "timer", tekst: `i sporet i ${fjor.navn}`, detalj: `${(timer / 24 / 365).toLocaleString("nb-NO", { maximumFractionDigits: 0 })} år med staking, sammenlagt` });

    const storst = [...lop].sort((a, b) => b.antall.M + b.antall.K - (a.antall.M + a.antall.K))[0];
    if (storst) fakta.push({ ikon: "👥", tall: storst.antall.M + storst.antall.K, tekst: `i mål i ${storst.navn} i ${fjor.navn}`, detalj: "det største feltet i fjor" });

    const flest = kjonnsListe(fjor).sort((a, b) => b[1][5] - a[1][5])[0];
    if (flest) fakta.push({ ikon: "🔁", tall: flest[1][5], enhet: "renn", tekst: `gikk ${flest[1][0]} i ${fjor.navn}`, detalj: "flest renn av alle i rankingen" });

    // Raskeste vinnerfart (km/t) i renn med kjent distanse
    let raskest = null;
    for (const [kj, p] of kjonnsListe(fjor)) {
      for (const r of p[7]) {
        const l = lop[r[0]];
        if (r[1] !== 1 || !l.km || l.km < 20) continue;
        const fart = l.km / (r[2] / 36_000);
        if (fart < 40 && (!raskest || fart > raskest.fart)) raskest = { fart, navn: p[0], renn: l.navn, kj };
      }
    }
    if (raskest) fakta.push({ ikon: "🚀", tall: Math.round(raskest.fart * 10) / 10, enhet: "km/t", tekst: "var raskeste vinnerfart i fjor", detalj: `${raskest.navn} i ${raskest.renn}` });

    const nasjoner = new Set(kjonnsListe(fjor).map(([, p]) => p[2]).filter(Boolean));
    fakta.push({ ikon: "🏳️", tall: nasjoner.size, tekst: `nasjoner i rankingen for ${fjor.navn}`, detalj: `${kjonnsListe(fjor).length.toLocaleString("nb-NO")} løpere totalt` });
  }

  return { oppdatert, fakta };
}
