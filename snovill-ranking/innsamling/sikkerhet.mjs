// Sjekker om kildenes nettsider er angrepet, så Snøvill-ranking ikke sender besøkende dit.
//
// EQ Timing ble i desember 2026 rammet av ClickFix: et overlegg over hele siden med en falsk «Verify you are human»-side
// som ber brukeren lime inn en kommando i PowerShell. Så lenge kjennetegnene finnes, skjules lenkene til eqtiming.com.
// Selve innsamlingen bruker bare JSON-API-et og kjører aldri noe fra sidene.
import { NETTLESER } from "./felles.mjs";

// Timer en angrepet side må ha vært ren før lenkene kommer tilbake
const KARANTENE_TIMER = 12;

const SJEKKER = [
  {
    // www og live (live sender videre til www). Påmeldingen (signup) er et eget system og sjekkes for seg.
    domene: "eqtiming.com",
    unntak: ["signup.eqtiming.com"],
    navn: "EQ Timing",
    sider: ["https://www.eqtiming.com/", "https://live.eqtiming.com/"],
    // Kjennetegn på innlagt ClickFix-overlegg (og typiske ClickFix-tekster)
    tegn: /zz_eq_landing|cfk_pass_|id="eqifr"|npajwejrvckf|z-index:\s*2147483647[^>]*>\s*<iframe|Press and hold the Windows key|Windows key \+ X|verification window, press Ctrl \+ V/i,
  },
  {
    domene: "signup.eqtiming.com",
    navn: "EQ Timing påmelding",
    sider: ["https://signup.eqtiming.com/?Event=brottumil"],
    tegn: /zz_eq_landing|cfk_pass_|id="eqifr"|npajwejrvckf|z-index:\s*2147483647[^>]*>\s*<iframe|Press and hold the Windows key|Windows key \+ X|verification window, press Ctrl \+ V/i,
  },
];

// forrige: { domene: { blokkert, sjekket, sistFunnet, grunn } } fra forrige kjøring. Blir en side ikke hentet,
// beholdes forrige svar.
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
    const f = forrige[s.domene];
    if (hentet === 0) {
      ut[s.domene] = f ?? { navn: s.navn, blokkert: false, sjekket: null };
      continue;
    }
    const naa = new Date().toISOString();
    // Sist angrepet: nå, eller fra forrige kjøring (eldre filer har bare blokkert + sjekket)
    const sistFunnet = funn ? naa : (f?.sistFunnet ?? (f?.blokkert ? f.sjekket : null));
    // Karantene: lenkene kommer først tilbake når siden har vært ren i KARANTENE_TIMER (angrep kommer ofte tilbake)
    const iKarantene = !funn && sistFunnet && Date.now() - Date.parse(sistFunnet) < KARANTENE_TIMER * 3_600_000;
    ut[s.domene] = {
      navn: s.navn,
      blokkert: Boolean(funn) || Boolean(iKarantene),
      unntak: s.unntak ?? [],
      sjekket: naa,
      sistFunnet,
      grunn: funn ?? (iKarantene ? `ren nå, men i karantene til ${new Date(Date.parse(sistFunnet) + KARANTENE_TIMER * 3_600_000).toISOString()}` : null),
    };
  }
  return ut;
}

// Domener som er blokkert akkurat nå: [{ domene, unntak }] (unntak = underdomener som sjekkes for seg)
export const blokkerteDomener = (sikkerhet) =>
  Object.entries(sikkerhet ?? {})
    .filter(([, v]) => v.blokkert)
    .map(([domene, v]) => ({ domene, unntak: v.unntak ?? [] }));

// Er adressen på et blokkert domene (eller et underdomene av det som ikke er unntatt)?
export function erBlokkert(url, domener) {
  try {
    const host = new URL(url).hostname;
    return domener.some(({ domene, unntak = [] }) => (host === domene || host.endsWith(`.${domene}`)) && !unntak.includes(host));
  } catch {
    return false;
  }
}
