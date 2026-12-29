// Rennet i media: siste nyhetssaker fra Google Nyheter (RSS), mellomlagret i DATA/kommende/omtale-lager.json.
import { avkodHtml, logg } from "./felles.mjs";

const AGENT = "snovill-ranking/1.0 (+https://snovill-ranking-production.up.railway.app)";
const MAKS_ALDER_TIMER = 12;
const DAGER = 180;
const VANLIGE = new Set(["rennet", "renn", "løpet", "loppet", "ski", "turrenn", "trim", "klassisk", "fri", "halv", "hel", "distanse", "motion", "konkurranse"]);

// Kjernenavnet uten distanse og variant: «Skeikampenrennet – 28 km» -> «Skeikampenrennet»
export function kjerne(navn) {
  return navn
    .split(/\s[–—-]\s/)[0]
    .replace(/\b\d+([.,]\d+)?\s*km\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const sokeord = (navn) =>
  kjerne(navn)
    .split(/\s+/)
    .map((o) => o.replace(/[^\p{L}\p{N}-]/gu, ""))
    .filter((o) => o.length >= 4 && !VANLIGE.has(o.toLowerCase()));

const vask = (s) => avkodHtml(String(s ?? "").replace(/<!\[CDATA\[|\]\]>/g, "")).trim();

const stamme = (o) => o.toLowerCase().replace(/(et|en|a|ene|er)$/, "");
function iTittel(tittel, ord) {
  const s = stamme(ord);
  return tittel
    .toLowerCase()
    .split(/[^\p{L}\p{N}-]+/u)
    .some((w) => w === ord.toLowerCase() || (s.length >= 5 && w.startsWith(s) && w.length <= ord.length + 2));
}

// Ett ord: må stå i tittelen. Flere ord («Marka Rundt»): alle ordene må stå der, eller første ord hvis det
// er særpreget nok (minst 8 bokstaver, som «Romjulsrennet»).
export function treffer(tittel, ord) {
  if (ord.length === 1) return iTittel(tittel, ord[0]);
  return ord.every((o) => iTittel(tittel, o)) || (ord[0].length >= 8 && iTittel(tittel, ord[0]));
}

export function lesRss(xml, ord, naa = Date.now()) {
  const ut = [];
  for (const [, it] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const kilde = vask(it.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1]);
    let tittel = vask(it.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
    if (kilde && tittel.endsWith(` - ${kilde}`)) tittel = tittel.slice(0, -(kilde.length + 3));
    const lenke = vask(it.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
    const dato = Date.parse(vask(it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]));
    if (!tittel || !/^https:\/\//.test(lenke) || !dato || naa - dato > DAGER * 86_400_000) continue;
    // Minst ett av søkeordene som eget ord i tittelen (bøyd form godtas: «Romjulsrenn» for «Romjulsrennet»),
    // så saken handler om rennet. Sykkel- og løpeutgaver og tomme resultatsider hoppes over.
    if (!treffer(tittel, ord)) continue;
    if (/sykkel|terrengløp|\bløpet\b.*\bjogg|^resultater\b|startlister og resultater/i.test(tittel)) continue;
    // «Sport, Flyktningerennet | Rennet ruster seg …» -> «Rennet ruster seg …»
    const vist = tittel.replace(/^[^|]{1,40}\|\s*/, "") || tittel;
    ut.push({ tittel: vist, kilde: kilde || null, lenke, dato: new Date(dato).toISOString() });
  }
  ut.sort((a, b) => b.dato.localeCompare(a.dato));
  const sett = new Set();
  return ut.filter((s) => !sett.has(s.tittel) && sett.add(s.tittel)).slice(0, 5);
}

// Legger l.media = [{ tittel, kilde, lenke, dato }] på kommende renn
export async function leggTilOmtale(lop, { lager, nett = true, naa = Date.now() }) {
  lager.sok ??= {};
  let hentet = 0;
  for (const l of lop) {
    const ord = sokeord(l.navn);
    if (!ord.length) continue;
    const q = ord.map((o) => `"${o}"`).join(" ");
    let lagret = lager.sok[q];
    if (nett && (!lagret || naa - Date.parse(lagret.hentet) > MAKS_ALDER_TIMER * 3_600_000)) {
      try {
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${DAGER}d`)}&hl=no&gl=NO&ceid=NO:no`;
        const svar = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(20_000) });
        if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
        lagret = { hentet: new Date(naa).toISOString(), saker: lesRss(await svar.text(), ord, naa) };
        lager.sok[q] = lagret;
        hentet++;
      } catch (e) {
        logg(`Omtale for ${l.navn}: ${e.message}`);
      }
    }
    if (lagret?.saker?.length) l.media = lagret.saker;
  }
  // Søk som ikke er brukt på en måned, ryddes bort
  for (const [k, v] of Object.entries(lager.sok)) if (naa - Date.parse(v.hentet) > 30 * 86_400_000) delete lager.sok[k];
  return hentet;
}
