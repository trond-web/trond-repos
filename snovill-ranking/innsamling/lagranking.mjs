// Lagranking for Ski Classics Pro Teams før sesongstart, etter Ski Classics' egen modell for
// Pro Team-konkurransen (Rules & Regulations sesong XVIII, punkt 57 og vedlegg 2):
//
//   Lagsum per renn = Champion-poengene til lagets to beste menn og to beste kvinner
//                   + 50 % av Champion-poengene til lagets beste ungdomsløper (26 år eller yngre)
//                   + 50 % av Champion-poengene til lagets beste løper fra et "emerging" land (QCI)
//                   (+ sprint- og klatrepoeng, som ikke kan forutsies og derfor er utelatt)
//   Lagene sorteres på lagsum og får Pro Team-poeng: 200, 180, 160, 140, 120, 100, 90, 85 ...
//
// Før sesongen finnes ingen resultater. Forventet plassering i et vanlig Pro Tour-renn (Pro Event 300)
// er rekkefølgen etter formpoeng (i fjor og i år) blant alle Pro Team-løpere av samme kjønn.

// Champion-poeng i et vanlig Pro Tour-renn (Pro Event 300), plass 1–79. Plass 80 og bakover gir 1 poeng.
export const CHAMPION_300 = [300, 260, 230, 200, 180, 175, 170, 165, 160, 155, 152, 149, 146, 143, 140, 137, 134, 131, 128, 125, 122, 119, 116, 113, 110, 107, 104, 101, 98, 95, 92, 89, 86, 83, 80, 77, 74, 71, 68, 65, 62, 59, 56, 53, 50, 47, 44, 41, 38, 35, 33, 31, 29, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
// Pro Team-poeng per renn etter plassering, plass 1–35
export const PRO_TEAM_POENG = [200, 180, 160, 140, 120, 100, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 9, 8, 7, 6, 5];

export const LAG_REGLER = {
  bestePerKjonn: 2,
  ungdomAlder: 26,
  ungdomAndel: 0.5,
  qciAndel: 0.5,
  // Regelverket sier ikke hvor grensen går. Norge (49,97 %) og Sverige (27,18 %) står for tre fjerdedeler
  // av Quota Country Index og regnes her som etablerte; alle andre land som "emerging".
  etablerte: ["NOR", "SWE"],
};

export const championPoeng = (plass) => CHAMPION_300[plass - 1] ?? 1;
export const proTeamPoeng = (plass) => PRO_TEAM_POENG[plass - 1] ?? 0;

const fold = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/[^a-z0-9]/g, "");

// kommende: utdata fra lagKommende (med et Ski Classics-renn med antatt startliste = alle Pro Team-løpere)
// lag: [{ navn, url, kode }], fjor: offisiell sammenlagtstilling [{ plass, navn, kode, poeng }]
export function lagLagRanking(kommende, { lag = [], fjor = [], vinterAr, oppdatert, fjorNavn }) {
  const renn = kommende.lop.find((l) => l.antattListe && !l.antattFra);
  if (!renn) return null;
  const lagMap = new Map();
  const hentLag = (navn) => {
    if (!lagMap.has(navn)) {
      const info = lag.find((l) => l.navn === navn) ?? {};
      const forrige = fjor.find((f) => (info.kode && f.kode === info.kode) || fold(f.navn) === fold(navn));
      lagMap.set(navn, { navn, kode: info.kode ?? null, url: info.url ?? null, fjor: forrige ? { plass: forrige.plass, poeng: forrige.poeng } : null, lopere: [] });
    }
    return lagMap.get(navn);
  };

  for (const kj of ["M", "K"]) {
    // Påmeldte er allerede sortert etter formpoeng; uten resultater kommer sist og deler siste plass
    const liste = renn.pameldte[kj] ?? [];
    let utenPlass = null;
    liste.forEach((p, n) => {
      const kjent = typeof p === "number";
      const [navn, klubb, nasjon, fodt, form] = kjent ? kommende[kj][p] : [p[0], p[1], null, p[2], 0];
      const plass = kjent ? n + 1 : (utenPlass ??= n + 1);
      hentLag(klubb).lopere.push({ navn, kj, nasjon, fodt, form, plass, champion: championPoeng(plass), roller: [] });
    });
  }

  const ungdomFodt = vinterAr - LAG_REGLER.ungdomAlder; // alder regnes ut fra året Ski Classics-finalen går
  for (const l of lagMap.values()) {
    const sortert = [...l.lopere].sort((a, b) => b.champion - a.champion || b.form - a.form);
    let sum = 0;
    for (const kj of ["M", "K"]) {
      for (const p of sortert.filter((x) => x.kj === kj).slice(0, LAG_REGLER.bestePerKjonn)) {
        p.roller.push(kj === "M" ? "topp 2 menn" : "topp 2 kvinner");
        sum += p.champion;
      }
    }
    const ungdom = sortert.find((p) => p.fodt && p.fodt >= ungdomFodt);
    if (ungdom) {
      ungdom.roller.push("ungdom");
      sum += LAG_REGLER.ungdomAndel * ungdom.champion;
    }
    const qci = sortert.find((p) => p.nasjon && !LAG_REGLER.etablerte.includes(p.nasjon));
    if (qci) {
      qci.roller.push("emerging land");
      sum += LAG_REGLER.qciAndel * qci.champion;
    }
    l.lagsum = Math.round(sum * 10) / 10;
    l.antall = { M: l.lopere.filter((p) => p.kj === "M").length, K: l.lopere.filter((p) => p.kj === "K").length };
    l.formSnitt = Math.round((l.lopere.reduce((s, p) => s + p.form, 0) / Math.max(1, l.lopere.length)) * 10) / 10;
    l.lopere = sortert;
  }

  const lagListe = [...lagMap.values()].sort((a, b) => b.lagsum - a.lagsum || b.formSnitt - a.formSnitt);
  lagListe.forEach((l, i) => {
    l.plass = i + 1;
    l.proTeamPoeng = proTeamPoeng(i + 1);
  });
  return {
    oppdatert,
    regler: { ...LAG_REGLER, championTabell: "Pro Event 300", proTeamPoeng: PRO_TEAM_POENG },
    fjorNavn,
    sesongstart: renn.dato,
    grunnlag: kommende.sesonger.map((s) => s.navn),
    lag: lagListe,
  };
}
