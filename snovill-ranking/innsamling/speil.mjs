// Speiler ferdige rankingfiler og delingssider fra Railway-serveren til GitHub Pages, så bare Railway henter fra
// EQ Timing, Birken, Vasaloppet og Ski Classics. Feiler noe (eller er dataene for gamle), avsluttes med feilkode, og
// publiseringen samler inn selv som før.
//
//   node snovill-ranking/innsamling/speil.mjs --fra https://snovill-ranking-production.up.railway.app --ut _site/snovill-ranking
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const arg = (navn) => {
  const i = args.indexOf(navn);
  return i >= 0 ? args[i + 1] : null;
};
const FRA = (arg("--fra") ?? "").replace(/\/$/, "");
const UT = path.resolve(arg("--ut") ?? ".");
const MAKS_ALDER_TIMER = Number(arg("--maks-alder") ?? 12);

async function hent(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const svar = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
      return Buffer.from(await svar.arrayBuffer());
    } catch (feil) {
      if (i === 2) throw new Error(`${url}: ${feil.message}`);
      await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i));
    }
  }
}

try {
  if (!FRA) throw new Error("mangler --fra");
  const liste = JSON.parse((await hent(`${FRA}/filer.json`)).toString("utf8"));
  const alder = (Date.now() - Date.parse(liste.sist)) / 3_600_000;
  if (!(alder <= MAKS_ALDER_TIMER)) throw new Error(`siste innsamling på Railway er ${Math.round(alder)} timer gammel`);
  const filer = liste.filer.filter((f) => /^(data|renn)\/[\w./-]+$/.test(f) && !f.includes(".."));
  if (!filer.includes("data/kommende.json")) throw new Error("kommende.json mangler");
  let neste = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (neste < filer.length) {
        const f = filer[neste++];
        const innhold = await hent(`${FRA}/${f}`);
        await mkdir(path.dirname(path.join(UT, f)), { recursive: true });
        await writeFile(path.join(UT, f), innhold);
      }
    }),
  );
  console.log(`[speil] ${filer.length} filer fra ${FRA} (innsamling ${liste.sist})`);
} catch (feil) {
  console.log(`[speil] feilet: ${feil.message} – samler inn selv`);
  process.exit(1);
}
