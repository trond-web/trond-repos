// Fasit: plassene appen regner ut skal være de samme som EQ Timing viser. Krever nett.
import { hentRenn, hent } from "../lib/eq.mjs";
import { klargjor, rangering, skyting, finnSerier } from "../public/modell.js";
const ider = process.argv.slice(2).map(Number);
const RENN = ider.length ? ider : [83959, 83962, 80894, 80895, 84827, 79229, 74804, 84780, 80108, 80116, 82561, 81702, 85182, 84847];
let feil = 0;
await Promise.all(RENN.map(async (id) => {
  const r = klargjor(await hentRenn(id));
  let n = 0, avvik = 0, bomAvvik = 0; const eks = [];
  for (const e of r.E.values()) {
    const mal = e.stasjoner.find((s) => s.type === "mal");
    const items = (await hent(`/Result/Total/${id}/${e.id}?count=20000&justTimeData=true&allpasses=true`)).Items;
    for (const i of items.filter((x) => x.StatusTekst === "TIME" && x.StasjonsOppsettUID === mal?.id)) {
      const l = r.L.get(i.EtappeDeltakerUID);
      if (!l || !r.K.get(l.klasse)?.rangert) continue;
      n++;
      const p = rangering(r, l.klasse, mal.id).find((x) => x.l === l)?.plass;
      if (p !== i.Plassering.Klasse) { avvik++; if (eks.length < 3) eks.push([l.nr, p, i.Plassering.Klasse, i.RangeringsTid, i.AkkumulertTid]); }
      const bom = skyting(r, l.ed).map((s) => s.bom).filter((x) => x !== null).join("+");
      if (bom !== (i.Tillegg ?? "")) { bomAvvik++; if (eks.length < 3) eks.push([l.nr, bom, i.Tillegg]); }
    }
    if (ider.length) console.log("  ", id, e.navn, "| serier:", e.serier.map((s) => Object.entries(s).filter(([, v]) => v).map(([k, v]) => r.S.get(v).navn).join("›")).join("  "));
  }
  if (avvik || bomAvvik) feil++;
  console.log(id, r.navn, `| løpere ${r.lopere.length}, passeringer ${r.alle.length}, sjekket ${n}, plassavvik ${avvik}, skyteavvik ${bomAvvik}`, eks.length ? JSON.stringify(eks) : "");
}));
process.exit(feil ? 1 : 0);
