// Kommentarer speakeren kan legge til, hentet fra løpernes tidligere renn. Alt skal være positivt og kunne etterprøves:
// svake resultater nevnes aldri, og innbyrdes oppgjør brukes ikke for løpere under 17 år.
const DAGER = 86_400_000;
const SIDEN = "siden januar 2025";
const TALL = ["", "én", "to", "tre", "fire", "fem", "seks", "sju", "åtte", "ni", "ti", "elleve", "tolv"];
const antallTekst = (n) => TALL[n] ?? String(n);
const dager = (fra, til) => Math.round((Date.parse(til) - Date.parse(fra)) / DAGER);

export const rennNavn = (n) => n.replace(/\s*\([^)]*\)/g, "").replace(/\s*[-–,]?\s*\b\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4}\b\.?/g, "").replace(/\s*\b\d{1,2}\. ?(?:jan|feb|mar|apr|mai|jun|jul|aug|sep|okt|nov|des)[a-zæøå]*\.?(?: \d{4})?/gi, "")
  .replace(/\s{2,}/g, " ").replace(/(?:[\s,_–-]+(?:mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag|20\d\d))+[\s,_–-]*$/i, "").replace(/[\s,_–-]+$/, "").trim() || n;
export function naar(dato, idag) {
  const d = dager(dato, idag);
  if (d === 1) return "i går";
  return new Intl.DateTimeFormat("nb", { day: "numeric", month: "long", timeZone: "UTC", ...(dato.slice(0, 4) === idag.slice(0, 4) ? {} : { year: "numeric" }) }).format(new Date(dato));
}
const bomListe = (s) => { const b = s ? s.split("+").map(Number) : []; return b.length && b.length <= 4 && b.every((x) => x >= 0 && x <= 5) ? b : []; };

// Svaret fra serveren gjort om til oppslag: utøver -> tidligere resultater, nyeste først
export function lesHistorikk(d) {
  return new Map(Object.entries(d.utovere).map(([uid, rader]) => [Number(uid), rader.map(([renn, klasse, plass, antall, skyting]) => ({ renn, klasse, plass, antall, skyting, ...d.renn[renn] }))]));
}

// Alt som er verdt å si om en løper, viktigst først
export function fakta(rader, idag) {
  const ut = [];
  const brukt = new Set();
  const si = (tekst, x) => { if (x && brukt.has(x.renn)) return; if (x) brukt.add(x.renn); ut.push(tekst); };
  const ekte = rader.filter((x) => !/prolog|kvalifisering|trening|\btest(?:renn|løp)?\b/i.test(x.navn));
  const i = (x) => `${rennNavn(x.navn)} ${naar(x.dato, idag)}`;
  // Klassen nevnes når navnet er kort nok til å sies, så en seier i M17 ikke høres ut som en seier blant seniorene
  const klasse = (x) => (x.klasse && x.klasse.length <= 12 ? `klasse ${x.klasse} i ` : "");
  const plass = (x) => (x.plass === 1 ? `Vant ${klasse(x)}${i(x)}, foran ${x.antall === 2 ? "én annen" : `${antallTekst(x.antall - 1)} andre`}` : `Ble nummer ${x.plass} av ${x.antall} i ${klasse(x)}${i(x)}`);
  const iMal = ekte.filter((x) => x.plass);
  const pall = iMal.filter((x) => x.plass <= 3 && x.antall >= 5);
  const seire = pall.filter((x) => x.plass === 1);

  const sist = iMal.find((x) => dager(x.dato, idag) <= 2 && x.antall >= 4 && (x.plass <= 3 || (x.plass <= 10 && x.plass <= x.antall / 2)));
  if (sist) si(plass(sist), sist);
  const nm = iMal.filter((x) => /\bNM\b/.test(x.navn) && x.antall >= 5 && x.plass <= 6).sort((a, b) => a.plass - b.plass || b.dato.localeCompare(a.dato))[0];
  if (nm) si(plass(nm), nm);
  let rekke = 0;
  while (iMal[rekke] && iMal[rekke] === ekte[rekke] && iMal[rekke].plass <= 3 && iMal[rekke].antall >= 5) rekke++;
  if (rekke >= 3) si(`Har vært på pallen i de ${antallTekst(rekke)} siste rennene`);
  if (seire[0]) si(plass(seire[0]), seire[0]);
  if (pall.length >= 3 && pall.length > rekke) si(`Har ${antallTekst(pall.length)} pallplasser ${SIDEN}${seire.length ? `, og ${antallTekst(seire.length)} av dem er ${seire.length === 1 ? "en seier" : "seire"}` : ""}`);
  else if (pall[0] && pall[0] !== seire[0]) si(plass(pall[0]), pall[0]);
  const skutt = ekte.map((x) => [x, bomListe(x.skyting)]).filter(([, b]) => b.length);
  const feilfri = skutt.find(([, b]) => b.length >= 2 && b.every((x) => x === 0));
  if (feilfri) si(`Skjøt feilfritt i ${i(feilfri[0])}`);
  const siste = skutt.slice(0, 10).flatMap(([, b]) => b);
  const treff = siste.length ? Math.round((100 * siste.reduce((a, x) => a + 5 - x, 0)) / (5 * siste.length)) : 0;
  if (siste.length >= 8 && treff >= 85) si(`Har truffet med ${treff} prosent av skuddene i de ${antallTekst(Math.min(10, skutt.length))} siste rennene`);
  if (!pall.length) {
    const beste = iMal.filter((x) => x.antall >= 10 && x.plass <= x.antall / 3).sort((a, b) => a.plass - b.plass)[0];
    if (beste) si(`Beste plass ${SIDEN} er nummer ${beste.plass} av ${beste.antall}, i ${klasse(beste)}${i(beste)}`, beste);
  }
  return ut;
}

// Innbyrdes oppgjør mellom to løpere i samme klasse
export function moter(a, b) {
  const hos = new Map(b.map((x) => [`${x.renn}|${x.klasse}`, x]));
  return a.filter((x) => x.plass).map((x) => [x, hos.get(`${x.renn}|${x.klasse}`)]).filter(([x, y]) => y?.plass && y.plass !== x.plass);
}
const av = (n, alle) => (n < alle ? `${antallTekst(n)} av ${antallTekst(alle)}` : alle === 2 ? "begge" : `alle ${antallTekst(alle)}`);
const ung = (l, idag) => !l.fodt || Number(idag.slice(0, 4)) - l.fodt < 17;
function oppgjor(hist, l, mot, foranNaa, idag) {
  if (!mot?.uid || ung(l, idag) || ung(mot, idag)) return null;
  const m = moter(hist.get(l.uid) ?? [], hist.get(mot.uid) ?? []);
  const vant = m.filter(([x, y]) => x.plass < y.plass).length;
  if (m.length >= 2 && vant * 2 >= m.length) return `Var foran ${mot.navn} i ${av(vant, m.length)} tidligere møter ${SIDEN}`;
  if (m.length >= 2 && foranNaa) return `${mot.navn} var foran i ${av(m.length - vant, m.length)} tidligere møter ${SIDEN}`;
  return null;
}

// Holder styr på hva som er sagt, så samme løper får en ny kommentar hver gang
export class Kommentator {
  constructor(hist, idag) { this.hist = hist; this.idag = idag; this.gitt = new Map(); this.brukt = new Map(); }
  om(l, rangert = true) { return rangert && l.uid ? fakta(this.hist.get(l.uid) ?? [], this.idag) : []; }
  // u er en setning fra utsagn(). feltetInne er andelen av klassen som er i mål.
  til(u, feltetInne = 0) {
    if (this.gitt.has(u.nokkel)) return this.gitt.get(u.nokkel);
    const { l } = u;
    const mulige = [];
    if (u.klasse.rangert && l.uid) {
      const beste = Math.min(...(this.hist.get(l.uid) ?? []).filter((x) => x.antall >= 5 && x.plass).map((x) => x.plass));
      if (u.ferdig && feltetInne >= 0.7 && u.plass && Number.isFinite(beste) && u.plass < beste) mulige.push(`Ligger an til sin beste plass ${SIDEN}. Den beste til nå er nummer ${beste}`);
      const o = u.plass && u.plass <= 3 ? oppgjor(this.hist, l, u.mot, u.plass === 1, this.idag) : null;
      if (o) mulige.push(o);
      mulige.push(...this.om(l));
    }
    const sagt = this.brukt.get(l.ed) ?? new Set();
    const valgt = mulige.find((x) => !sagt.has(x)) ?? null;
    if (valgt) this.brukt.set(l.ed, sagt.add(valgt));
    this.gitt.set(u.nokkel, valgt);
    return valgt;
  }
}
