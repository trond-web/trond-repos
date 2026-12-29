// Prognoser: rankingen for et renn slik den så ut før start (de påmeldte sortert på formpoeng).
// Lagres ved hver innsamling fram til starttidspunktet og låses deretter, så den kan sammenlignes med
// det faktiske resultatet etter rennet (appen gjør sammenligningen).

// Klokkeslett i rennets tidssone som "YYYY-MM-DDTHH:MM" (samme form som l.start)
export function lokalTid(naa, tidssone = "Europe/Oslo") {
  const d = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: tidssone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(naa)
      .map((p) => [p.type, p.value]),
  );
  return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}`;
}

// Prognosen kan lagres (og oppdateres) så lenge rennet ikke har startet. Uten starttid: til dagen før.
export function forStart(l, naa, iDag) {
  if (l.datoAnslatt) return false;
  if (l.start) return lokalTid(naa, l.tidssone ?? "Europe/Oslo") < l.start;
  return l.dato > iDag;
}

// Prognose for ett renn fra kommende.json: påmeldte med formpoeng, sortert (beste først)
export function lagPrognose(l, kommende, naa) {
  const ut = { id: l.id, navn: l.navn, dato: l.dato, start: l.start ?? null, km: l.km ?? null, lagret: naa.toISOString(), antatt: !!l.antattListe, felter: ["navn", "klubb", "født", "formpoeng"] };
  let antall = 0;
  for (const kj of ["M", "K"]) {
    ut[kj] = (l.pameldte?.[kj] ?? [])
      .filter((x) => typeof x === "number")
      .map((x) => kommende[kj][x])
      .filter((p) => p && p[4] > 0)
      .map((p) => [p[0], p[1], p[3] ?? null, p[4]])
      .sort((a, b) => b[3] - a[3]);
    antall += ut[kj].length;
  }
  return antall ? ut : null;
}
