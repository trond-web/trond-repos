// FIS-poeng i distanse (offisiell FIS-poengliste for langrenn), brukt som tillegg i formpoengene for seeding.
// Lista lastes ned som zip fra FIS ca. én gang i måneden; vi sjekker én gang i døgnet om det er kommet en ny.
import { inflateRawSync } from "node:zlib";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { logg, NETTLESER } from "../felles.mjs";

const SIDE = "https://www.fis-ski.com/DB/cross-country/fis-points-lists.html";

// Minimal zip-leser (bare filene vi trenger): { filnavn: Buffer }
export function pakkUt(zip, onsket = () => true) {
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65_557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("ugyldig zip");
  const antall = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);
  const ut = {};
  for (let n = 0; n < antall; n++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error("ugyldig zip-katalog");
    const metode = zip.readUInt16LE(p + 10);
    const storrelse = zip.readUInt32LE(p + 20);
    const navnLengde = zip.readUInt16LE(p + 28);
    const ekstra = zip.readUInt16LE(p + 30);
    const kommentar = zip.readUInt16LE(p + 32);
    const lokal = zip.readUInt32LE(p + 42);
    const navn = zip.subarray(p + 46, p + 46 + navnLengde).toString("utf8");
    p += 46 + navnLengde + ekstra + kommentar;
    if (!onsket(navn)) continue;
    const start = lokal + 30 + zip.readUInt16LE(lokal + 26) + zip.readUInt16LE(lokal + 28);
    const data = zip.subarray(start, start + storrelse);
    ut[navn] = metode === 0 ? Buffer.from(data) : metode === 8 ? inflateRawSync(data) : null;
  }
  return ut;
}

const tabell = (buf) => {
  const linjer = buf.toString("utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const hode = linjer[0].split("\t");
  return linjer.slice(1).map((l) => Object.fromEntries(l.split("\t").map((v, i) => [hode[i], v])));
};

// Bygger { liste, gyldigFra, gyldigTil, M: { fiskode: poeng }, K: {...}, navn: { "M|navn|år": fiskode } }
export function lesListe(filer) {
  const finn = (slutt) => Object.entries(filer).find(([n]) => n.toLowerCase().endsWith(slutt))?.[1];
  const hdr = tabell(finn("hdr.csv"))[0];
  const com = new Map(tabell(finn("com.csv")).map((r) => [r.Competitorid, r]));
  const ut = { liste: hdr.Listname, gyldigFra: hdr.Validfrom, gyldigTil: hdr.Validto, M: {}, K: {}, navn: {} };
  for (const r of tabell(finn("pts.csv"))) {
    if (r.Disciplinecode !== "DI" || !r.Fispoints) continue;
    const c = com.get(r.Competitorid);
    if (!c?.Fiscode) continue;
    const kj = c.Gender === "M" ? "M" : "K";
    ut[kj][c.Fiscode] = Number(r.Fispoints);
    const ar = c.Birthdate ? Number(c.Birthdate.slice(0, 4)) : null;
    if (ar) ut.navn[navnenokkel(kj, `${c.Firstname} ${c.Lastname}`, ar)] = c.Fiscode;
  }
  return ut;
}

// Navn uavhengig av rekkefølge, store/små bokstaver og aksenter
export function navnenokkel(kj, navn, ar) {
  const fold = navn
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/å/g, "a")
    .normalize("NFKD")
    .replace(/[^\p{L}\s-]/gu, "")
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(" ");
  return `${kj}|${fold}|${ar}`;
}

// Listene heter CCFP<nummer><sesong>F.zip, der sesong er de to siste sifrene i året sesongen slutter (2026/27 -> 27).
// Ny sesong starter i juni.
async function finnNyesteListe(iDag) {
  const ar = Number(iDag.slice(0, 4)) + (Number(iDag.slice(5, 7)) >= 6 ? 1 : 0);
  for (const sesong of [ar % 100, (ar - 1) % 100]) {
    for (let n = 12; n >= 1; n--) {
      const url = `https://assets.fis-ski.com/DB/v2/download/fis-list/CCFP${n}${String(sesong).padStart(2, "0")}F.zip`;
      try {
        const svar = await fetch(url, { method: "HEAD", headers: { "User-Agent": NETTLESER }, signal: AbortSignal.timeout(15_000) });
        if (svar.ok && Number(svar.headers.get("content-length") ?? 1e6) > 500_000) return url;
      } catch {}
    }
  }
  return null;
}

// Henter gjeldende liste (en gang i døgnet), og bruker forrige ved feil. Returnerer lista eller null.
export async function hentFisPoeng(mappe, { iDag, nett = true } = {}) {
  const fil = path.join(mappe, "fis-poeng.json");
  let lagret = null;
  try {
    lagret = JSON.parse(await readFile(fil, "utf8"));
  } catch {}
  if (!nett || lagret?.sjekket === iDag) return lagret;
  try {
    let url = null;
    try {
      const side = await (await fetch(SIDE, { headers: { "User-Agent": NETTLESER }, signal: AbortSignal.timeout(30_000) })).text();
      url = side.match(/https:\/\/assets\.fis-ski\.com\/DB\/v2\/download\/fis-list\/CCFP\d+F\.zip/)?.[0] ?? null;
    } catch {}
    // Siden kan vise en sjekk i stedet for lista (f.eks. fra servere): prøv filadressene direkte, nyeste først
    url ??= await finnNyesteListe(iDag);
    if (!url) throw new Error("fant ingen poengliste");
    if (lagret?.url !== url) {
      const svar = await fetch(url, { headers: { "User-Agent": NETTLESER }, signal: AbortSignal.timeout(120_000) });
      if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
      const filer = pakkUt(Buffer.from(await svar.arrayBuffer()), (n) => /(hdr|com|pts)\.csv$/i.test(n));
      lagret = { ...lesListe(filer), url };
      logg(`FIS: ny poengliste «${lagret.liste}» (${Object.keys(lagret.M).length} menn, ${Object.keys(lagret.K).length} kvinner)`);
    }
    lagret.sjekket = iDag;
    await mkdir(mappe, { recursive: true });
    await writeFile(fil, JSON.stringify(lagret));
  } catch (e) {
    logg(`FIS: kunne ikke hente poenglista: ${e.message}`);
  }
  return lagret;
}
