// Sjekker om kildenes nettsider er angrepet, så Snøvill-ranking ikke sender besøkende dit.
//
// EQ Timing ble i desember 2026 rammet av ClickFix: et overlegg over hele siden med en falsk «Verify you are human»-side
// som ber brukeren lime inn en kommando i PowerShell. Så lenge kjennetegnene finnes, skjules lenkene til eqtiming.com.
// Selve innsamlingen bruker bare JSON-API-et og kjører aldri noe fra sidene.
import { NETTLESER } from "./felles.mjs";

const SJEKKER = [
  {
    domene: "eqtiming.com",
    navn: "EQ Timing",
    sider: ["https://www.eqtiming.com/", "https://live.eqtiming.com/"],
    // Kjennetegn på innlagt ClickFix-overlegg (og typiske ClickFix-tekster)
    tegn: /zz_eq_landing|cfk_pass_|id="eqifr"|npajwejrvckf|z-index:\s*2147483647[^>]*>\s*<iframe|Press and hold the Windows key|Windows key \+ X|verification window, press Ctrl \+ V/i,
  },
];

// forrige: { domene: { blokkert, sjekket, grunn } } fra forrige kjøring. Blir en side ikke hentet, beholdes forrige svar.
export async function sjekkKilder(forrige = {}) {
  const ut = {};
  for (const s of SJEKKER) {
    let funn = null;
    let hentet = 0;
    for (const side of s.sider) {
      try {
        const svar = await fetch(side, { headers: { "User-Agent": NETTLESER, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(30_000) });
        const html = await svar.text();
        hentet++;
        const m = html.match(s.tegn);
        if (m) funn ??= `${side}: «${m[0].slice(0, 60)}»`;
      } catch {}
    }
    if (hentet === 0) ut[s.domene] = forrige[s.domene] ?? { navn: s.navn, blokkert: false, sjekket: null };
    else ut[s.domene] = { navn: s.navn, blokkert: Boolean(funn), sjekket: new Date().toISOString(), grunn: funn };
  }
  return ut;
}

// Domener som er blokkert akkurat nå
export const blokkerteDomener = (sikkerhet) => Object.entries(sikkerhet ?? {}).filter(([, v]) => v.blokkert).map(([d]) => d);

// Er adressen på et blokkert domene (eller et underdomene av det)?
export function erBlokkert(url, domener) {
  try {
    const host = new URL(url).hostname;
    return domener.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}
