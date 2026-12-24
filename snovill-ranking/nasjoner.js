"use strict";

// Nasjonsranking: regnes ut i nettleseren fra sesongrankingen.
//
//   Nasjonspoeng per kjønn = summen av sesongpoengene til nasjonens 10 beste løpere av det kjønnet
//   Nasjonspoeng for alle  = nasjonspoeng menn + nasjonspoeng kvinner (begge kjønn teller like mye)
//
// Topp 10 belønner både toppnivå og bredde, uten at nasjonen med flest deltakere vinner bare på antall.
// Har en nasjon færre enn 10 løpere, teller de den har. Løpere uten kjent nasjon er ikke med.
const NASJON_TOPP = 10;

// data: rankingfilen for en sesong ({ M: [...], K: [...] }, løper = [navn, klubb, nasjon, født, poeng, antallLøp,
// bestePlass, resultater]). Returnerer { M, K, alle }: lister med nasjoner sortert etter nasjonspoeng.
function lagNasjonsranking(data, topp = NASJON_TOPP) {
  const perKjonn = {};
  for (const kj of ["M", "K"]) {
    const nasjoner = new Map();
    (data[kj] ?? []).forEach((p, i) => {
      const nasjon = p[2];
      if (!nasjon) return;
      if (!nasjoner.has(nasjon)) nasjoner.set(nasjon, { nasjon, lopere: [], seire: 0, pall: 0 });
      const n = nasjoner.get(nasjon);
      n.lopere.push({ rank: i + 1, navn: p[0], klubb: p[1], poeng: p[4] });
      for (const r of p[7] ?? []) {
        if (r[1] === 1) n.seire++;
        if (r[1] <= 3) n.pall++;
      }
    });
    for (const n of nasjoner.values()) {
      // Rankinglisten er sortert etter poeng, så de første er de beste
      n.tellende = n.lopere.slice(0, topp);
      n.poeng = Math.round(n.tellende.reduce((s, l) => s + l.poeng, 0) * 10) / 10;
      n.antall = n.lopere.length;
    }
    perKjonn[kj] = nasjoner;
  }

  const sorter = (liste) => liste.sort((a, b) => b.poeng - a.poeng || b.antall - a.antall || a.nasjon.localeCompare(b.nasjon));
  const ut = {};
  for (const kj of ["M", "K"]) ut[kj] = sorter([...perKjonn[kj].values()]);

  const alle = new Map();
  for (const kj of ["M", "K"]) {
    for (const n of perKjonn[kj].values()) {
      if (!alle.has(n.nasjon)) alle.set(n.nasjon, { nasjon: n.nasjon, poeng: 0, antall: 0, seire: 0, pall: 0, M: null, K: null });
      const a = alle.get(n.nasjon);
      a[kj] = n;
      a.poeng = Math.round((a.poeng + n.poeng) * 10) / 10;
      a.antall += n.antall;
      a.seire += n.seire;
      a.pall += n.pall;
    }
  }
  ut.alle = sorter([...alle.values()]);
  return ut;
}

// IOC-kode -> flagg-emoji (via ISO-kode). Ukjente koder får ikke flagg.
const IOC_ISO = {
  NOR: "NO", SWE: "SE", FIN: "FI", DEN: "DK", ISL: "IS", GER: "DE", AUT: "AT", SUI: "CH", ITA: "IT", FRA: "FR",
  ESP: "ES", AND: "AD", CZE: "CZ", SVK: "SK", POL: "PL", SLO: "SI", CRO: "HR", EST: "EE", LAT: "LV", LTU: "LT",
  NED: "NL", BEL: "BE", LUX: "LU", GBR: "GB", IRL: "IE", USA: "US", CAN: "CA", AUS: "AU", NZL: "NZ", JPN: "JP",
  KOR: "KR", CHN: "CN", KAZ: "KZ", UKR: "UA", BLR: "BY", RUS: "RU", HUN: "HU", ROU: "RO", BUL: "BG", SRB: "RS",
  BIH: "BA", MNE: "ME", GRE: "GR", TUR: "TR", ISR: "IL", RSA: "ZA", ARG: "AR", CHI: "CL", BRA: "BR", MEX: "MX",
  POR: "PT", MON: "MC", LIE: "LI", GEO: "GE", ARM: "AM", MGL: "MN", IND: "IN", HKG: "HK", TPE: "TW", FAR: "FO",
};

function flagg(ioc) {
  const iso = IOC_ISO[ioc];
  if (!iso) return "";
  return String.fromCodePoint(...[...iso].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

if (typeof module !== "undefined") module.exports = { lagNasjonsranking, flagg, NASJON_TOPP };
