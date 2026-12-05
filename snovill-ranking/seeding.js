"use strict";

// Seedingmotor: fordeler påmeldte løpere i startpuljer etter formpoeng.
//
//   - Løperne sorteres etter formpoeng; de sterkeste havner i pulje 1, de neste i pulje 2 osv.
//   - Puljene blir så like store som mulig (forskjellen er høyst én løper).
//   - Ingen pulje får flere enn maks antall deltakere. Får ikke alle plass, returneres resten som "uten plass",
//     sammen med hvor mange puljer som trengs.
//   - Løpere uten formpoeng (ingen resultater i fjor og i år) kan ikke seedes og kommer sist, sortert på navn.
//
// lopere: [{ navn, form, ... }], antallPuljer: heltall ≥ 1, maksPerPulje: heltall ≥ 1
function seedPuljer(lopere, antallPuljer, maksPerPulje) {
  const n = Math.max(1, Math.floor(antallPuljer));
  const maks = Math.max(1, Math.floor(maksPerPulje));
  const sortert = [...lopere].sort(
    (a, b) => (b.form || 0) - (a.form || 0) || String(a.navn).localeCompare(String(b.navn), "nb"),
  );
  const plasser = Math.min(sortert.length, n * maks);
  // Like store puljer: grunnstørrelse, og de første puljene får én ekstra når det ikke går opp
  const grunn = Math.floor(plasser / n);
  const rest = plasser % n;
  const puljer = [];
  let i = 0;
  for (let p = 0; p < n; p++) {
    const storrelse = grunn + (p < rest ? 1 : 0);
    puljer.push({ nummer: p + 1, lopere: sortert.slice(i, i + storrelse) });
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

// CSV (semikolon, slik Excel på norsk forventer) med én rad per løper
function puljerTilCsv(resultat, kolonner) {
  const vask = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const linjer = [["Pulje", "Nr i pulje", ...kolonner.map((k) => k.navn)].map(vask).join(";")];
  for (const pulje of resultat.puljer) {
    pulje.lopere.forEach((l, j) => linjer.push([pulje.nummer, j + 1, ...kolonner.map((k) => k.verdi(l))].map(vask).join(";")));
  }
  for (const l of resultat.utenPlass) linjer.push(["Uten plass", "", ...kolonner.map((k) => k.verdi(l))].map(vask).join(";"));
  return "﻿" + linjer.join("\r\n"); // BOM så Excel leser æøå riktig
}

if (typeof module !== "undefined") module.exports = { seedPuljer, puljerTilCsv };
