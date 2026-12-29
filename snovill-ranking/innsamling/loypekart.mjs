// Løypekart og løypeprofil fra arrangørens nettside: bilder og PDF-er på forsiden og opptil fire undersider
// om løypa, klassifisert etter filnavnet. Kan overstyres i innsamling/lenker.json («loypekart», «profil»;
// null skrur av). Mellomlagres en uke i DATA/kommende/loype-lager.json.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { logg, NETTLESER } from "./felles.mjs";

const MAKS_BILDE = 5_000_000;
const TYPER = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

// Laster ned bildene (ikke PDF-er) til mappe og kopierer dem til ut; setter f.bilde = "loype/<navn>".
// Arrangørenes nettsteder blokkerer ofte visning av bildene fra andre sider, så vi viser egne kopier.
export async function lastNedLoypebilder(lop, { mappe, ut, nett = true }) {
  await mkdir(mappe, { recursive: true });
  await mkdir(ut, { recursive: true });
  const indeksFil = path.join(mappe, "indeks.json");
  let indeks = {};
  try {
    indeks = JSON.parse(await readFile(indeksFil, "utf8"));
  } catch {}
  let nye = 0;
  for (const l of lop) {
    for (const t of ["kart", "profil"]) {
      const f = l.loype?.[t];
      if (!f || f.pdf) continue;
      let fil = indeks[f.url];
      if (!fil && nett) {
        try {
          const hent = () => fetch(f.url, { headers: { "User-Agent": NETTLESER, Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8" }, signal: AbortSignal.timeout(60_000) });
          let svar = await hent();
          // Noen nettsteder svarer av og til med en HTML-side i stedet for bildet: prøv én gang til
          if (!TYPER[(svar.headers.get("content-type") ?? "").split(";")[0].trim()]) {
            await svar.arrayBuffer().catch(() => {});
            await new Promise((r) => setTimeout(r, 2000));
            svar = await hent();
          }
          const type = (svar.headers.get("content-type") ?? "").split(";")[0].trim();
          if (!svar.ok || !TYPER[type]) throw new Error(`HTTP ${svar.status} ${type}`);
          const data = Buffer.from(await svar.arrayBuffer());
          if (data.length > MAKS_BILDE) throw new Error(`for stort (${Math.round(data.length / 1e6)} MB)`);
          fil = `${createHash("sha1").update(f.url).digest("hex").slice(0, 12)}.${TYPER[type]}`;
          await writeFile(path.join(mappe, fil), data);
          indeks[f.url] = fil;
          nye++;
        } catch (e) {
          logg(`Løypebilde for ${l.navn}: ${e.message}`);
        }
      }
      if (fil && existsSync(path.join(mappe, fil))) {
        await copyFile(path.join(mappe, fil), path.join(ut, fil));
        f.bilde = `loype/${fil}`;
      }
    }
  }
  await writeFile(indeksFil, JSON.stringify(indeks));
  return nye;
}

const MAKS_ALDER_DAGER = 7;
const UNDERSIDE = /l(ø|o|%c3%b8|&oslash;)yp|kart|profil|trase|trasé|course|bana|spår|track/i;
const PROFIL = /profil|hoyde|h%c3%b8yde|høyde|elevation|banprofil/i;
const KART = /kart|map|sparkarta|trase|l(ø|o|%c3%b8)ype/i;
const IKKE = /logo|icon|ikon|favicon|sponsor|seed|default|cropped|avatar|banner|facebook|instagram|resultat|pamelding|påmelding|premie|startnummer|mellomtid|bilder_\d|parkering|program/i;

async function hentSide(url) {
  const svar = await fetch(url, { headers: { "User-Agent": NETTLESER, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(20_000) });
  if (!svar.ok || !/html/i.test(svar.headers.get("content-type") ?? "")) return null;
  const tekst = await svar.text();
  return { html: tekst.slice(0, 2_000_000), url: svar.url };
}

const absolutt = (u, base) => {
  try {
    return new URL(u.replace(/&amp;/g, "&"), base).href;
  } catch {
    return null;
  }
};

// Alle bilde- og PDF-adresser på en side
export function filer(html, base) {
  const ut = new Set();
  for (const [, u] of html.matchAll(/(?:src|href|data-src|data-lazy-src|content)=["']([^"']+\.(?:png|jpe?g|webp|pdf|gif)(?:\?[^"']*)?)["']/gi)) ut.add(absolutt(u, base));
  for (const [, ss] of html.matchAll(/srcset=["']([^"']+)["']/gi)) for (const del of ss.split(",")) ut.add(absolutt(del.trim().split(/\s+/)[0], base));
  // Wix og lignende: bildeadresser uten filendelse i adressen, men med filnavn til slutt
  for (const [u] of html.matchAll(/https:\/\/static\.wixstatic\.com\/media\/[^"'\s)]+/g)) ut.add(u);
  return [...ut].filter((u) => u && /^https:\/\//.test(u));
}

// Undersider om løypa (samme nettsted)
export function undersider(html, base) {
  const host = new URL(base).hostname.replace(/^www\./, "");
  const ut = [];
  for (const [, href, tekst] of html.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    const u = absolutt(href, base);
    if (!u || /\.(pdf|png|jpe?g|webp|gif)(\?|$)/i.test(u)) continue;
    let h;
    try {
      h = new URL(u).hostname.replace(/^www\./, "");
    } catch {
      continue;
    }
    if (h !== host) continue;
    const t = decodeURIComponent(u) + " " + tekst.replace(/<[^>]+>/g, " ");
    if (UNDERSIDE.test(t) && !/nyhet|news|frivillig|loypelaget|dagens-loype|l(ø|o)ypenett|kontakt/i.test(t) && !ut.includes(u)) ut.push(u);
  }
  return ut.slice(0, 4);
}

const filnavn = (u) => {
  try {
    return decodeURIComponent(new URL(u).pathname.split("/").pop());
  } catch {
    return u;
  }
};
const aarstall = (u) => Math.max(0, ...[...u.matchAll(/(?:^|\D)(20[12]\d)(?=\D|$)/g)].map((m) => Number(m[1])));
// WordPress-varianter («bilde-1024x685.png») -> originalen
const original = (u) => u.replace(/-\d{2,4}x\d{2,4}(?=\.(png|jpe?g|webp)(\?|$))/i, "");

export function velgLoypefiler(adresser, { iAar = new Date().getFullYear() } = {}) {
  // Samme bilde i flere størrelser («bilde-768x960.jpg», «bilde.jpg»): bruk den største som faktisk står på siden
  const storst = new Map();
  for (const u of adresser) {
    const m = u.match(/-(\d{2,4})x(\d{2,4})(?=\.(png|jpe?g|webp)(\?|$))/i);
    const flate = m ? Number(m[1]) * Number(m[2]) : Infinity;
    const nokkel = original(u);
    if (!storst.has(nokkel) || flate > storst.get(nokkel).flate) storst.set(nokkel, { u, flate });
  }
  const kandidater = { kart: [], profil: [] };
  for (const [nokkel, { u }] of storst) {
    const navn = filnavn(nokkel);
    if (IKKE.test(navn)) continue;
    const ar = aarstall(nokkel);
    if (ar && ar < iAar - 6) continue; // gamle kart er ofte utdaterte
    const type = PROFIL.test(navn) ? "profil" : KART.test(navn) ? "kart" : null;
    if (type) kandidater[type].push({ url: u, ar, pdf: /\.pdf(\?|$)/i.test(u) });
  }
  const velg = (liste) => liste.sort((a, b) => b.ar - a.ar || a.pdf - b.pdf)[0] ?? null;
  return { kart: velg(kandidater.kart), profil: velg(kandidater.profil) };
}

// Legger l.loype = { kart: { url, pdf }, profil: { url, pdf }, kilde } på kommende renn
export async function leggTilLoype(lop, { lager, faste = {}, nett = true, naa = Date.now() }) {
  lager.sider ??= {};
  let hentet = 0;
  for (const l of lop) {
    const fast = Object.entries(faste).find(([n]) => !n.startsWith("_") && l.side?.startsWith(n))?.[1] ?? {};
    let funn = { kart: null, profil: null };
    const side = l.nettside;
    if (side && /^https?:\/\//.test(side)) {
      let lagret = lager.sider[side];
      // Treff lagres en uke; uten treff prøves siden igjen neste døgn (nettsider svarer av og til ufullstendig)
      const maksAlder = (lagret?.kart || lagret?.profil ? MAKS_ALDER_DAGER : 1) * 86_400_000;
      if (nett && (!lagret || naa - Date.parse(lagret.hentet) > maksAlder)) {
        try {
          const forside = await hentSide(side);
          const adresser = [];
          if (forside) {
            adresser.push(...filer(forside.html, forside.url));
            for (const u of undersider(forside.html, forside.url)) {
              const s = await hentSide(u).catch(() => null);
              if (s) adresser.push(...filer(s.html, s.url));
            }
          }
          // Svarte ikke siden, prøves den igjen neste kjøring (forrige funn brukes imens)
          if (forside) {
            lagret = { hentet: new Date(naa).toISOString(), ...velgLoypefiler(adresser) };
            lager.sider[side] = lagret;
            hentet++;
          }
        } catch (e) {
          logg(`Løypekart for ${l.navn}: ${e.message}`);
        }
      }
      if (lagret) funn = { kart: lagret.kart, profil: lagret.profil };
    }
    // Faste lenker: URL overstyrer, null skrur av
    for (const t of ["kart", "profil"]) {
      const n = t === "kart" ? "loypekart" : "profil";
      if (n in fast) funn[t] = fast[n] ? { url: fast[n], ar: 0, pdf: /\.pdf(\?|$)/i.test(fast[n]) } : null;
    }
    if (funn.kart || funn.profil) l.loype = { kart: funn.kart ? { url: funn.kart.url, pdf: funn.kart.pdf } : null, profil: funn.profil ? { url: funn.profil.url, pdf: funn.profil.pdf } : null, kilde: side ?? null };
  }
  for (const [k, v] of Object.entries(lager.sider)) if (naa - Date.parse(v.hentet) > 60 * 86_400_000) delete lager.sider[k];
  return hentet;
}
