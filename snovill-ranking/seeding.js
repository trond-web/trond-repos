"use strict";

// Seedingmotor: fordeler påmeldte løpere i startpuljer etter formpoeng.
//
//   - Løperne sorteres etter formpoeng; de sterkeste havner i pulje 1, de neste i pulje 2 osv.
//   - Puljene blir så like store som mulig (forskjellen er høyst én løper).
//   - Ingen pulje får flere enn maks antall deltakere. Får ikke alle plass, returneres resten som "uten plass",
//     sammen med hvor mange puljer som trengs.
//   - Løpere uten formpoeng (ingen resultater i fjor og i år) kan ikke seedes og kommer sist, sortert på navn.
//
function sorterEtterForm(lopere) {
  return [...lopere].sort((a, b) => (b.form || 0) - (a.form || 0) || String(a.navn).localeCompare(String(b.navn), "nb"));
}

const puljenavn = (navn, nummer) => (navn && String(navn).trim()) || `Pulje ${nummer}`;

// Like store puljer.
// lopere: [{ navn, form, ... }], antallPuljer: heltall ≥ 1, maksPerPulje: heltall ≥ 1, navn: valgfrie puljenavn
function seedPuljer(lopere, antallPuljer, maksPerPulje, navn = []) {
  const n = Math.max(1, Math.floor(antallPuljer));
  const maks = Math.max(1, Math.floor(maksPerPulje));
  const sortert = sorterEtterForm(lopere);
  const plasser = Math.min(sortert.length, n * maks);
  // Like store puljer: grunnstørrelse, og de første puljene får én ekstra når det ikke går opp
  const grunn = Math.floor(plasser / n);
  const rest = plasser % n;
  const puljer = [];
  let i = 0;
  for (let p = 0; p < n; p++) {
    const storrelse = grunn + (p < rest ? 1 : 0);
    puljer.push({ nummer: p + 1, navn: puljenavn(navn[p], p + 1), kapasitet: maks, lopere: sortert.slice(i, i + storrelse) });
    i += storrelse;
  }
  const utenPlass = sortert.slice(i);
  return {
    puljer,
    utenPlass,
    trengerPuljer: Math.ceil(sortert.length / maks),
    totalt: sortert.length,
  };
}

// Eget navn og antall per pulje. Puljene fylles i rekkefølge: de sterkeste i første pulje til den er full,
// så neste osv. oppsett: [{ navn, antall }]. mangler = hvor mange plasser som mangler for at alle skal få plass.
function seedPuljerTilpasset(lopere, oppsett) {
  const sortert = sorterEtterForm(lopere);
  const puljer = [];
  let i = 0;
  oppsett.forEach((o, p) => {
    const kapasitet = Math.max(0, Math.floor(Number(o.antall) || 0));
    puljer.push({ nummer: p + 1, navn: puljenavn(o.navn, p + 1), kapasitet, lopere: sortert.slice(i, i + kapasitet) });
    i += kapasitet;
  });
  const utenPlass = sortert.slice(i);
  const kapasitet = puljer.reduce((s, p) => s + p.kapasitet, 0);
  return { puljer, utenPlass, totalt: sortert.length, kapasitet, mangler: Math.max(0, sortert.length - kapasitet) };
}

// CSV (semikolon, slik Excel på norsk forventer) med én rad per løper
function puljerTilCsv(resultat, kolonner) {
  const vask = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const linjer = [["Pulje", "Nr i pulje", ...kolonner.map((k) => k.navn)].map(vask).join(";")];
  for (const pulje of resultat.puljer) {
    pulje.lopere.forEach((l, j) => linjer.push([pulje.navn ?? pulje.nummer, j + 1, ...kolonner.map((k) => k.verdi(l))].map(vask).join(";")));
  }
  for (const l of resultat.utenPlass) linjer.push(["Uten plass", "", ...kolonner.map((k) => k.verdi(l))].map(vask).join(";"));
  return "\uFEFF" + linjer.join("\r\n"); // BOM så Excel leser æøå riktig
}

if (typeof module !== "undefined") module.exports = { seedPuljer, seedPuljerTilpasset, puljerTilCsv };
