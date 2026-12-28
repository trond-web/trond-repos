"use strict";

// Grunnlaget for formpoengene (og dermed seedingen) til en påmeldt løper: alle løpspoeng i fjor og i år,
// vektet (fjorårets teller f.eks. 75 %), og hvilke som teller (de 4 beste; formpoeng = snittet av dem).
// Brukes av forsiden og delingssidene.
//
// sesonger: [{ sesong: "2025-26", navn: "2025/26", data: rankingfil }], eldst først (sist = inneværende sesong)
// rank: plassering i hver sesongs ranking for løperen ([rankFjor, rankIaar], null der løperen ikke er rangert)
function beregnGrunnlag(sesonger, kj, rank, { fjorVekt = 0.75, beste = 4 } = {}) {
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
  rader.sort((a, b) => b.vektet - a.vektet || b.dato.localeCompare(a.dato));
  rader.forEach((r, i) => (r.teller = i < beste));
  const tellende = rader.filter((r) => r.teller);
  const sum = tellende.length ? Math.round((tellende.reduce((s, r) => s + r.poeng * r.vekt, 0) / tellende.length) * 10) / 10 : 0;
  return { rader, sum, beste, fjorVekt };
}

// HTML-tabell for grunnlaget. esc: escape-funksjon, tall: formatering av desimaltall.
function grunnlagHtml(g, esc, tall) {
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
        <td><span class="navn">${esc(r.lop)}</span><span class="liten">${esc([dato(r.dato), r.km ? `${r.km} km` : null, r.plass ? `${r.plass}. plass` : null, tid(r.tid)].filter(Boolean).join(" · "))}</span></td>
        <td class="tall">${tall(r.poeng)}<span class="liten">× ${Math.round(r.vekt * 100)} %</span></td>
        <td class="tall"><b>${tall(r.vektet)}</b></td>
      </tr>`,
    )
    .join("");
  const tellende = g.rader.filter((r) => r.teller).length;
  return `<p class="hint">Formpoeng = snittet av de ${g.beste} beste vektede løpspoengene i fjor og i år. Fjorårets løp teller ${Math.round(g.fjorVekt * 100)} %. Snittet måler nivået, ikke hvor mange renn løperen har gått. ${tellende} av ${g.rader.length} resultater teller${g.rader.length > g.beste ? " – de overstrøkne teller ikke" : ""}.</p>
  <table class="grunnlag">
    <thead><tr><th>Renn</th><th class="tall">Løpspoeng</th><th class="tall">Teller</th></tr></thead>
    <tbody>${rader}</tbody>
    <tfoot><tr><td colspan="2"><b>Formpoeng</b> <span class="liten">snitt av ${tellende}</span></td><td class="tall"><b>${tall(g.sum)}</b></td></tr></tfoot>
  </table>`;
}

if (typeof module !== "undefined") module.exports = { beregnGrunnlag, grunnlagHtml };
