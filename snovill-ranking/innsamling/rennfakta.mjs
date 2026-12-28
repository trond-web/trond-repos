// «Visste du at …» for hvert kommende renn: fakta om de påmeldte, regnet ut fra påmeldingslisten og rankingen.
// Hver fakta: { ikon, tall, tekst, detalj }, samme form som fun facts på forsiden.
import { sammeNavn } from "./poeng.mjs";

const NASJON = {
  NOR: "Norge", SWE: "Sverige", FIN: "Finland", DEN: "Danmark", ISL: "Island", GER: "Tyskland", AUT: "Østerrike",
  SUI: "Sveits", ITA: "Italia", FRA: "Frankrike", CZE: "Tsjekkia", SVK: "Slovakia", POL: "Polen", EST: "Estland",
  LAT: "Latvia", LTU: "Litauen", GBR: "Storbritannia", NED: "Nederland", BEL: "Belgia", ESP: "Spania", USA: "USA",
  CAN: "Canada", AUS: "Australia", NZL: "New Zealand", JPN: "Japan", SLO: "Slovenia", UKR: "Ukraina", KAZ: "Kasakhstan",
  ROU: "Romania", HUN: "Ungarn", IRL: "Irland", CHN: "Kina", KOR: "Sør-Korea", ARG: "Argentina", CHI: "Chile",
};
const IKKE_KLUBB = /^(|-+|ingen( klubb)?|uten klubb|privat|ukjent|none|no club|individuell|ikke medlem.*)$/i;
const NORGE_PA_LANGS = 2518; // Lindesnes–Nordkapp på vei
const JORDA_RUNDT = 40_075;
const MARATON = 42.195;

const kvinner = (n) => `${heltall(n)} ${n === 1 ? "kvinne" : "kvinner"}`;
const menn = (n) => `${heltall(n)} ${n === 1 ? "mann" : "menn"}`;
const tall1 = (x) => x.toLocaleString("nb-NO", { maximumFractionDigits: 1 });
const heltall = (x) => Math.round(x).toLocaleString("nb-NO");
const kortNavn = (n) => String(n ?? "").trim();

// Samme renn i en tidligere sesong (samme navn, nærmest i distanse, rundt ett år før)
function fjorarsRenn(l, rankinger) {
  const dato = Date.parse(l.dato);
  let best = null;
  rankinger.forEach((r, si) => {
    r.data.lop.forEach((x, li) => {
      if (!sammeNavn(x.navn, l.navn)) return;
      const dager = (dato - Date.parse(x.dato)) / 86_400_000;
      if (dager < 250 || dager > 480) return;
      const kmAvvik = l.km && x.km ? Math.abs(l.km - x.km) : 0;
      if (kmAvvik > 12) return;
      const poeng = kmAvvik + Math.abs(dager - 365) / 30;
      if (!best || poeng < best.poeng) best = { si, li, poeng, lop: x };
    });
  });
  return best;
}

// Plasseringen en påmeldt fikk i et bestemt renn (null hvis personen ikke gikk)
function plassI(person, renn) {
  for (const s of person.historikk ?? []) {
    if (s.sesong !== renn.si) continue;
    const res = (s.person[7] ?? []).find((r) => r[0] === renn.li);
    if (res) return res[1];
  }
  return null;
}

// l: rennet (utdata). her: { M: [person], K: [person] } (personer med navn, klubb, nasjon, fodt, form, formrank, lag,
// historikk). rankinger: [{ sesong, data }]. lagNavn: { KODE: navn }.
export function lagRennfakta(l, her, { rankinger, lagNavn = {}, klasser = {} }) {
  const fakta = [];
  const M = her.M ?? [];
  const K = her.K ?? [];
  const alle = [...M, ...K];
  if (alle.length === 0) return fakta;
  const ar = Number(l.dato.slice(0, 4));
  const ord = l.antattListe ? "på startlisten" : "påmeldte";

  // Antall og kjønnsfordeling
  fakta.push({
    ikon: "📝",
    tall: alle.length,
    tekst: l.antattListe ? "løpere på den antatte startlisten" : "påmeldte",
    detalj: `${kvinner(K.length)} og ${menn(M.length)} (${Math.round((100 * K.length) / alle.length)} % kvinner)`,
  });

  // Fjorårets vinnere og gjengangere
  const fjor = fjorarsRenn(l, rankinger);
  if (fjor) {
    const vinnere = [];
    for (const [kj, liste] of [["M", M], ["K", K]]) {
      const v = liste.find((p) => plassI(p, fjor) === 1);
      if (v) vinnere.push(`${v.navn} (${kj === "M" ? "menn" : "kvinner"})`);
    }
    if (vinnere.length) {
      fakta.push({ ikon: "🏆", tall: vinnere.length === 1 ? vinnere[0].replace(/ \((menn|kvinner)\)$/, "") : `${vinnere.length} vinnere`, tekst: vinnere.length === 1 ? "vant i fjor – og stiller igjen" : "fra i fjor stiller igjen", detalj: vinnere.length === 1 ? `Vinner av ${fjor.lop.navn} i fjor (${vinnere[0].match(/\((.+)\)$/)[1]})` : vinnere.join(" og ") });
    }
    const gjengangere = alle.map((p) => ({ p, plass: plassI(p, fjor) })).filter((x) => x.plass);
    if (gjengangere.length >= 3) {
      fakta.push({
        ikon: "🔁",
        tall: gjengangere.length,
        tekst: `av de ${ord} gikk rennet i fjor også`,
        detalj: `Det er ${Math.round((100 * gjengangere.length) / alle.length)} % av feltet`,
      });
    }
  }

  // Favoritter: tett i toppen eller storfavoritt
  for (const [kj, liste] of [["M", M], ["K", K]]) {
    const rangert = liste.filter((p) => p.form > 0).sort((a, b) => b.form - a.form);
    if (rangert.length < 2) continue;
    const [a, b] = rangert;
    const gap = a.form - b.form;
    const kjonn = kj === "M" ? "menn" : "kvinner";
    if (gap / a.form < 0.03) {
      fakta.push({ ikon: "⚔️", tall: `${tall1(gap)} poeng`, tekst: `skiller de to største favorittene (${kjonn})`, detalj: `${a.navn} og ${b.navn} – det kan bli tett i toppen` });
    } else if (gap / a.form > 0.12) {
      fakta.push({ ikon: "⭐", tall: a.navn, tekst: `er storfavoritt (${kjonn})`, detalj: `${tall1(gap)} formpoeng foran ${b.navn}` });
    }
  }

  // Toppløpere fra formrankingen
  const topp100 = { M: M.filter((p) => p.formrank && p.formrank <= 100).length, K: K.filter((p) => p.formrank && p.formrank <= 100).length };
  if (topp100.M + topp100.K >= 2) {
    fakta.push({
      ikon: "📈",
      tall: topp100.M + topp100.K,
      tekst: "løpere fra topp 100 i formrankingen",
      detalj: `${menn(topp100.M)} og ${kvinner(topp100.K)}`,
    });
  }

  // Eldst og yngst
  const medAlder = alle.filter((p) => p.fodt && p.fodt >= 1915 && ar - p.fodt >= 6);
  if (medAlder.length) {
    const eldst = medAlder.reduce((a, b) => (b.fodt < a.fodt ? b : a));
    fakta.push({ ikon: "🧓", tall: `${ar - eldst.fodt} år`, tekst: `eldste ${l.antattListe ? "løper" : "påmeldte"}: ${eldst.navn}`, detalj: `Født ${eldst.fodt}` });
    const yngst = medAlder.reduce((a, b) => (b.fodt > a.fodt ? b : a));
    if (yngst.fodt !== eldst.fodt) fakta.push({ ikon: "🐣", tall: `${ar - yngst.fodt} år`, tekst: `yngste ${l.antattListe ? "løper" : "påmeldte"}: ${yngst.navn}`, detalj: `Født ${yngst.fodt}` });
    if (medAlder.length >= 10) {
      const snitt = (liste) => {
        const x = liste.filter((p) => medAlder.includes(p));
        return x.length ? Math.round(x.reduce((s, p) => s + (ar - p.fodt), 0) / x.length) : null;
      };
      const sM = snitt(M);
      const sK = snitt(K);
      fakta.push({ ikon: "🎂", tall: `${snitt(alle)} år`, tekst: "er snittalderen i feltet", detalj: [sM ? `menn ${sM}` : null, sK ? `kvinner ${sK}` : null].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase()) });
    }
  }

  // Nasjoner
  const nasjoner = new Map();
  for (const p of alle) if (p.nasjon) nasjoner.set(p.nasjon, (nasjoner.get(p.nasjon) ?? 0) + 1);
  if (nasjoner.size >= 2) {
    const hjemme = l.land || "NOR";
    const utenlandske = [...nasjoner].filter(([n]) => n !== hjemme).sort((a, b) => b[1] - a[1]);
    fakta.push({
      ikon: "🌍",
      tall: nasjoner.size,
      tekst: "nasjoner er representert",
      detalj: utenlandske.length ? `Flest fra utlandet: ${NASJON[utenlandske[0][0]] ?? utenlandske[0][0]} (${utenlandske[0][1]})` : "",
    });
  }

  // Største klubb
  const klubber = new Map();
  for (const p of alle) {
    const k = kortNavn(p.klubb);
    if (IKKE_KLUBB.test(k) || !/\p{L}{2}/u.test(k.replace(/&\w+;/g, ""))) continue;
    const nokkel = k.toLowerCase();
    if (!klubber.has(nokkel)) klubber.set(nokkel, { navn: k, antall: 0 });
    klubber.get(nokkel).antall++;
  }
  const storst = [...klubber.values()].sort((a, b) => b.antall - a.antall)[0];
  if (storst && storst.antall >= 3) fakta.push({ ikon: "🏠", tall: storst.antall, tekst: `${ord} fra ${storst.navn}`, detalj: "Klubben med flest i feltet" });

  // Pro Teams
  const lag = new Map();
  for (const p of alle) if (p.lag) lag.set(p.lag, (lag.get(p.lag) ?? 0) + 1);
  if (lag.size) {
    const [kode, n] = [...lag].sort((a, b) => b[1] - a[1])[0];
    const antall = [...lag.values()].reduce((a, b) => a + b, 0);
    fakta.push({ ikon: "🎽", tall: antall, tekst: `løpere fra ${lag.size} Ski Classics Pro Team${lag.size === 1 ? "" : "s"}`, detalj: `Flest fra ${lagNavn[kode] ?? kode} (${n})` });
  }

  // Kilometer til sammen
  if (l.km) {
    const km = alle.length * l.km;
    const sammenlign = km >= JORDA_RUNDT ? `${tall1(km / JORDA_RUNDT)} ganger rundt jorda` : km >= NORGE_PA_LANGS ? `${tall1(km / NORGE_PA_LANGS)} ganger Norge på langs` : `${heltall(km / MARATON)} maratonløp`;
    fakta.push({ ikon: "📏", tall: `${heltall(km)} km`, tekst: "går feltet til sammen", detalj: `Like langt som ${sammenlign}` });
  }

  // Største klasse
  const klasseTeller = new Map();
  for (const kj of ["M", "K"]) for (const k of klasser[kj] ?? []) if (k) klasseTeller.set(k, (klasseTeller.get(k) ?? 0) + 1);
  const storstKlasse = [...klasseTeller].sort((a, b) => b[1] - a[1])[0];
  if (storstKlasse && storstKlasse[1] >= 5 && klasseTeller.size >= 3) fakta.push({ ikon: "🎟️", tall: storstKlasse[1], tekst: `i største klasse: ${storstKlasse[0]}`, detalj: `${klasseTeller.size} klasser i alt` });

  // Vanligste fornavn
  const fornavn = new Map();
  for (const p of alle) {
    const f = kortNavn(p.navn).split(/\s+/)[0];
    if (f && f.length > 1) fornavn.set(f, (fornavn.get(f) ?? 0) + 1);
  }
  const vanligst = [...fornavn].sort((a, b) => b[1] - a[1])[0];
  if (vanligst && vanligst[1] >= 3) fakta.push({ ikon: "🔤", tall: vanligst[0], tekst: "er det vanligste fornavnet", detalj: `${vanligst[1]} ${ord} heter ${vanligst[0]}` });

  return fakta;
}
