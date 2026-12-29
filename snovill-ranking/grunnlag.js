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

// Formtrend: løpspoengene i tidsrekkefølge som en liten kurve, med glidende snitt av tre renn og
// en kort tekst som sammenligner de siste tre rennene med de før.
// resultater: [{ dato: "2026-01-31", navn, poeng }]; esc: escape-funksjon, tall: formatering av desimaltall.
// Brukes på løperkortet, i grunnlaget for formpoeng og på delingssidene.
function formTrendHtml(resultater, esc, tall) {
  const pkt = resultater
    .filter((x) => x.dato)
    .sort((a, b) => a.dato.localeCompare(b.dato));
  if (pkt.length < 2) return "";
  const B = 320, H = 120, ML = 30, MR = 8, MT = 10, MB = 22;
  const min = Math.max(0, Math.floor(Math.min(...pkt.map((x) => x.poeng)) / 10) * 10);
  const maks = Math.ceil(Math.max(...pkt.map((x) => x.poeng)) / 10) * 10 || 10;
  // Hvert renn får lik plass (lange opphold om sommeren ville ellers presset sammen de siste rennene)
  const xi = (i) => ML + (pkt.length > 1 ? (i / (pkt.length - 1)) * (B - ML - MR - 6) + 3 : (B - ML - MR) / 2);
  const y = (v) => MT + (1 - (v - min) / (maks - min || 1)) * (H - MT - MB);
  const linje = (verdier) => verdier.map((v, i) => `${i ? "L" : "M"}${xi(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  // Opphold på over to måneder (ny sesong) markeres med en loddrett strek
  const skiller = pkt
    .map((p, i) => (i && Date.parse(p.dato) - Date.parse(pkt[i - 1].dato) > 60 * 864e5 ? (xi(i - 1) + xi(i)) / 2 : null))
    .filter((v) => v !== null);
  const snitt = pkt.map((_, i) => {
    const s = pkt.slice(Math.max(0, i - 2), i + 1);
    return s.reduce((sum, p) => sum + p.poeng, 0) / s.length;
  });
  let tekst = "";
  if (pkt.length >= 4) {
    const n = Math.min(3, pkt.length - 1);
    const sist = pkt.slice(-n).reduce((s, p) => s + p.poeng, 0) / n;
    const for_ = pkt.slice(0, -n).reduce((s, p) => s + p.poeng, 0) / (pkt.length - n);
    const pst = Math.round(((sist - for_) / (for_ || 1)) * 100);
    const [pil, ord, klasse] = pst >= 5 ? ["↗", "Stigende form", "opp"] : pst <= -5 ? ["↘", "Fallende form", "ned"] : ["→", "Jevn form", "jevn"];
    tekst = `<p class="trend-tekst ${klasse}"><b>${pil} ${ord}</b> – snitt ${tall(Math.round(sist * 10) / 10)} poeng de siste ${n} rennene mot ${tall(Math.round(for_ * 10) / 10)} før (${pst > 0 ? "+" : ""}${pst} %)</p>`;
  } else {
    tekst = `<p class="trend-tekst">For få renn til å si noe om formen ennå.</p>`;
  }
  const kort = (d) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.${d.slice(2, 4)}`;
  return `<section class="formtrend" aria-label="Formtrend">
    <h3>Formtrend</h3>
    ${tekst}
    <svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Løpspoeng per renn over tid">
      <line class="akse" x1="${ML}" x2="${B - MR}" y1="${y(min)}" y2="${y(min)}"/>
      <line class="akse svak" x1="${ML}" x2="${B - MR}" y1="${y(maks)}" y2="${y(maks)}"/>
      <text x="${ML - 4}" y="${y(maks) + 4}" text-anchor="end">${maks}</text>
      <text x="${ML - 4}" y="${y(min) + 4}" text-anchor="end">${min}</text>
      ${skiller.map((sx) => `<line class="skiller" x1="${sx.toFixed(1)}" x2="${sx.toFixed(1)}" y1="${MT - 4}" y2="${y(min)}"/>`).join("")}
      ${pkt.length >= 3 ? `<path class="snitt" d="${linje(snitt)}"/>` : ""}
      <path class="kurve" d="${linje(pkt.map((p) => p.poeng))}"/>
      ${pkt.map((p) => `<circle cx="${xi(pkt.indexOf(p)).toFixed(1)}" cy="${y(p.poeng).toFixed(1)}" r="3.5"><title>${esc(p.navn)} ${kort(p.dato)}: ${tall(p.poeng)} poeng</title></circle>`).join("")}
      <text x="${ML}" y="${H - 6}">${kort(pkt[0].dato)}</text>
      <text x="${B - MR}" y="${H - 6}" text-anchor="end">${kort(pkt.at(-1).dato)}</text>
    </svg>
    <div class="trend-forklaring"><span class="pr-kurve"></span>løpspoeng${pkt.length >= 3 ? ` <span class="pr-snitt"></span>snitt av 3 renn` : ""}${skiller.length ? ` <span class="pr-skiller"></span>ny sesong` : ""}</div>
  </section>`;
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
  const trend = formTrendHtml(g.rader.filter((r) => !r.fis).map((r) => ({ dato: r.dato, navn: r.lop, poeng: r.poeng })), esc, tall);
  return `${trend}<p class="hint">Formpoeng = snittet av de ${g.beste} beste vektede løpspoengene i fjor og i år. Fjorårets løp teller ${Math.round(g.fjorVekt * 100)} %. Snittet måler nivået, ikke hvor mange renn løperen har gått.${fisRad ? ` FIS-poeng i distanse regnes om til løpspoeng og teller ${Math.round(fisRad.vekt * 100)} %, men bare når det løfter snittet.` : ""} ${tellende} av ${g.rader.length} resultater teller${g.rader.length > g.beste ? " – de overstrøkne teller ikke" : ""}.</p>
  <div class="tabellramme"><table class="grunnlag">
    <thead><tr><th>Renn</th><th class="tall">Løpspoeng</th><th class="tall">Teller</th></tr></thead>
    <tbody>${rader}</tbody>
    <tfoot><tr><td colspan="2"><b>Formpoeng</b> <span class="liten">snitt av ${tellende}</span></td><td class="tall"><b>${tall(g.sum)}</b></td></tr></tfoot>
  </table></div>`;
}

if (typeof module !== "undefined") module.exports = { beregnGrunnlag, grunnlagHtml, formTrendHtml };
