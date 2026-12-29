"use strict";

// Grunnlaget for formpoengene (og dermed seedingen) til en påmeldt løper: alle løpspoeng i fjor og i år,
// vektet (fjorårets teller f.eks. 75 %), og hvilke som teller (de 4 beste; formpoeng = snittet av dem).
// Brukes av forsiden og delingssidene.
//
// sesonger: [{ sesong: "2025-26", navn: "2025/26", data: rankingfil }], eldst først (sist = inneværende sesong)
// rank: plassering i hver sesongs ranking for løperen ([rankFjor, rankIaar], null der løperen ikke er rangert)
// fis: [FIS-poeng, formpoeng-ekvivalent (vektet), teller 1/0] når løperen har FIS-poeng i distanse
function beregnGrunnlag(sesonger, kj, rank, { fjorVekt = 0.75, beste = 4, fis = null, fisVekt = 0.7, fisListe = null } = {}) {
  const iaar = sesonger.at(-1)?.sesong;
  const rader = [];
  sesonger.forEach((s, si) => {
    const r = rank[si];
    const person = r && s.data?.[kj]?.[r - 1];
    if (!person) return;
    for (const res of person[7] ?? []) {
      const lop = s.data.lop[res[0]];
      const vekt = s.sesong === iaar ? 1 : fjorVekt;
      rader.push({
        sesong: s.navn,
        dato: lop?.dato ?? "",
        lop: lop?.navn ?? "",
        niva: lop?.niva ?? "",
        km: lop?.km ?? null,
        plass: res[1],
        tid: res[2],
        poeng: res[3],
        vekt,
        vektet: Math.round(res[3] * vekt * 10) / 10,
      });
    }
  });
  // FIS-tillegget teller bare når det løfter snittet (som i innsamlingen)
  if (fis) {
    rader.push({ sesong: "", dato: "", lop: `FIS-poeng distanse: ${String(fis[0]).replace(".", ",")}`, niva: "fis", km: null, plass: null, tid: null, poeng: Math.round((fis[1] / fisVekt) * 10) / 10, vekt: fisVekt, vektet: fis[1], fis: true, fisListe });
  }
  rader.sort((a, b) => b.vektet - a.vektet || b.dato.localeCompare(a.dato));
  const kandidater = fis && !fis[2] ? rader.filter((r) => !r.fis) : rader;
  kandidater.forEach((r, i) => (r.teller = i < beste));
  rader.forEach((r) => (r.teller = !!r.teller));
  const tellende = rader.filter((r) => r.teller);
  const sum = tellende.length ? Math.round((tellende.reduce((s, r) => s + (r.fis ? r.vektet : r.poeng * r.vekt), 0) / tellende.length) * 10) / 10 : 0;
  // Vises nyeste først (FIS-raden sist); hvilke som teller er avgjort over
  rader.sort((a, b) => (a.fis ? 1 : 0) - (b.fis ? 1 : 0) || b.dato.localeCompare(a.dato));
  return { rader, sum, beste, fjorVekt };
}

// HTML-tabell for grunnlaget. esc: escape-funksjon, tall: formatering av desimaltall.
function grunnlagHtml(g, esc, tall) {
  const fisRad = g.rader.find((r) => r.fis);
  if (!g.rader.length) return '<p class="hint">Ingen resultater i fjor eller i år, så løperen kan ikke seedes og kommer sist.</p>';
  const tid = (t) => {
    const s = Math.round(t / 10);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`;
  };
  const dato = (iso) => {
    const [a, mnd, d] = iso.split("-").map(Number);
    return `${d}.${mnd}.${String(a).slice(2)}`;
  };
  const rader = g.rader
    .map(
      (r) => `<tr class="${r.teller ? "teller" : "teller-ikke"}">
        <td><span class="navn">${esc(r.lop)}</span><span class="liten">${esc(r.fis ? [r.fisListe, "regnet om til løpspoeng", r.teller ? null : "teller ikke, senker snittet"].filter(Boolean).join(" · ") : [dato(r.dato), r.km ? `${r.km} km` : null, r.plass ? `${r.plass}. plass` : null, tid(r.tid)].filter(Boolean).join(" · "))}</span></td>
        <td class="tall">${tall(r.poeng)}<span class="liten">× ${Math.round(r.vekt * 100)} %</span></td>
        <td class="tall"><b>${tall(r.vektet)}</b></td>
      </tr>`,
    )
    .join("");
  const tellende = g.rader.filter((r) => r.teller).length;
  return `<p class="hint">Formpoeng = snittet av de ${g.beste} beste vektede løpspoengene i fjor og i år. Fjorårets løp teller ${Math.round(g.fjorVekt * 100)} %. Snittet måler nivået, ikke hvor mange renn løperen har gått.${fisRad ? ` FIS-poeng i distanse regnes om til løpspoeng og teller ${Math.round(fisRad.vekt * 100)} %, men bare når det løfter snittet.` : ""} ${tellende} av ${g.rader.length} resultater teller${g.rader.length > g.beste ? " – de overstrøkne teller ikke" : ""}.</p>
  <table class="grunnlag">
    <thead><tr><th>Renn</th><th class="tall">Løpspoeng</th><th class="tall">Teller</th></tr></thead>
    <tbody>${rader}</tbody>
    <tfoot><tr><td colspan="2"><b>Formpoeng</b> <span class="liten">snitt av ${tellende}</span></td><td class="tall"><b>${tall(g.sum)}</b></td></tr></tfoot>
  </table>`;
}

if (typeof module !== "undefined") module.exports = { beregnGrunnlag, grunnlagHtml };
