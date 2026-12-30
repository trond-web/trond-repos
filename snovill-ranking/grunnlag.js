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
    const form = formMotForventet(s.data, kj, r - 1);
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
        form: form.get(res[0]) ?? null,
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

// Form mot forventet: i hvert renn sammenlignes plassen blant de rangerte i mål med plassen rankingen
// ventet (rangert etter poengene løperne hadde før rennet, de beste `besteAntall`). Verdien er hvor mange
// prosent av feltet løperen kom foran (+) eller bak (−) det som var ventet. Det gjør renn på ulikt nivå
// sammenlignbare: 1600. i Marcialonga og 16. i et turrenn måles begge mot sitt eget felt.
// Returnerer Map(løpsindeks -> { verdi, ventet, ble, n }) for personen med indeks idx i data[kj].
const FORM_LAGER = typeof WeakMap !== "undefined" ? new WeakMap() : null;
function formMotForventet(data, kj, idx) {
  const ut = new Map();
  const person = data?.[kj]?.[idx];
  if (!person || !data.lop) return ut;
  let lager = FORM_LAGER?.get(data);
  if (!lager) {
    lager = { felt: {}, lop: {} };
    FORM_LAGER?.set(data, lager);
  }
  // Deltakerne i hvert renn (bygges én gang per kjønn)
  if (!lager.felt[kj]) {
    const felt = new Map();
    data[kj].forEach((p, pi) => {
      for (const r of p[7] ?? []) {
        if (!felt.has(r[0])) felt.set(r[0], []);
        felt.get(r[0]).push([pi, r[1], r[2]]);
      }
    });
    lager.felt[kj] = felt;
  }
  const n = data.regler?.besteAntall ?? 8;
  for (const res of person[7] ?? []) {
    const li = res[0];
    const nokkel = `${kj}|${li}`;
    if (!(nokkel in lager.lop)) {
      const dato = data.lop[li]?.dato ?? "";
      const deltakere = (lager.felt[kj].get(li) ?? [])
        .map(([pi, plass, tid]) => {
          const foer = data[kj][pi][7]
            .filter((r) => (data.lop[r[0]]?.dato ?? "") < dato)
            .map((r) => r[3])
            .sort((a, b) => b - a)
            .slice(0, n)
            .reduce((sum, v) => sum + v, 0);
          return { pi, plass, tid, foer };
        })
        .filter((x) => x.foer > 0);
      const resultat = new Map();
      if (deltakere.length >= 5) {
        [...deltakere].sort((a, b) => a.plass - b.plass || a.tid - b.tid).forEach((x, i) => (x.ble = i + 1));
        [...deltakere].sort((a, b) => b.foer - a.foer).forEach((x, i) => (x.ventet = i + 1));
        for (const x of deltakere) resultat.set(x.pi, { verdi: Math.round(((x.ventet - x.ble) / deltakere.length) * 1000) / 10, ventet: x.ventet, ble: x.ble, n: deltakere.length });
      }
      lager.lop[nokkel] = resultat;
    }
    const f = lager.lop[nokkel].get(idx);
    if (f) ut.set(li, f);
  }
  return ut;
}

// Formtrend: hvert renn målt mot forventet (se formMotForventet) som en liten kurve, med glidende snitt av tre
// renn. Med minst FORM_MIN_RENN slike renn sammenlignes de siste tre med de før i en kort tekst.
// resultater: [{ dato: "2026-01-31", navn, poeng, form: { verdi, ventet, ble, n } | null }]
// esc: escape-funksjon, tall: formatering av desimaltall. Brukes på løperkortet, i grunnlaget og på delingssidene.
const FORM_MIN_RENN = 6;
function formTrendHtml(resultater, esc, tall) {
  const pkt = resultater
    .filter((x) => x.dato && x.form)
    .sort((a, b) => a.dato.localeCompare(b.dato))
    .map((x) => ({ ...x, v: x.form.verdi }));
  const prosent = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(Math.round(v))} %`;
  const omtale = (v) => (Math.abs(v) < 1 ? "som ventet" : `${Math.abs(Math.round(v))} % av feltet ${v > 0 ? "foran" : "bak"} det ventede`);
  let tekst;
  if (pkt.length >= FORM_MIN_RENN) {
    const k = 3;
    const sist = pkt.slice(-k).reduce((s, p) => s + p.v, 0) / k;
    const for_ = pkt.slice(0, -k).reduce((s, p) => s + p.v, 0) / (pkt.length - k);
    const d = sist - for_;
    const [pil, ord, klasse] = d >= 5 ? ["↗", "Stigende form", "opp"] : d <= -5 ? ["↘", "Fallende form", "ned"] : ["→", "Jevn form", "jevn"];
    tekst = `<p class="trend-tekst ${klasse}"><b>${pil} ${ord}</b> – de siste ${k} rennene i snitt ${omtale(sist)}, mot ${omtale(for_)} før</p>`;
  } else {
    tekst = `<p class="trend-tekst">For få renn til å si noe om formen ennå (${pkt.length} av ${FORM_MIN_RENN} renn som kan måles mot rankingen).</p>`;
  }
  if (pkt.length < 2) return `<section class="formtrend" aria-label="Formtrend"><h3>Formtrend</h3>${tekst}</section>`;
  const B = 320, H = 120, ML = 34, MR = 8, MT = 10, MB = 22;
  const grense = Math.max(10, Math.ceil(Math.max(...pkt.map((p) => Math.abs(p.v))) / 10) * 10);
  const xi = (i) => ML + (i / (pkt.length - 1)) * (B - ML - MR - 6) + 3;
  const y = (v) => MT + (1 - (v + grense) / (2 * grense)) * (H - MT - MB);
  const linje = (verdier) => verdier.map((v, i) => `${i ? "L" : "M"}${xi(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const skiller = pkt
    .map((p, i) => (i && Date.parse(p.dato) - Date.parse(pkt[i - 1].dato) > 60 * 864e5 ? (xi(i - 1) + xi(i)) / 2 : null))
    .filter((v) => v !== null);
  const snitt = pkt.map((_, i) => {
    const s = pkt.slice(Math.max(0, i - 2), i + 1);
    return s.reduce((sum, p) => sum + p.v, 0) / s.length;
  });
  const kort = (d) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.${d.slice(2, 4)}`;
  return `<section class="formtrend" aria-label="Formtrend">
    <h3>Formtrend</h3>
    ${tekst}
    <svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Plassering mot det rankingen ventet, per renn">
      <line class="akse" x1="${ML}" x2="${B - MR}" y1="${y(0)}" y2="${y(0)}"/>
      <line class="akse svak" x1="${ML}" x2="${B - MR}" y1="${y(grense)}" y2="${y(grense)}"/>
      <line class="akse svak" x1="${ML}" x2="${B - MR}" y1="${y(-grense)}" y2="${y(-grense)}"/>
      <text x="${ML - 4}" y="${y(grense) + 4}" text-anchor="end">+${grense}</text>
      <text x="${ML - 4}" y="${y(0) + 4}" text-anchor="end">0</text>
      <text x="${ML - 4}" y="${y(-grense) + 4}" text-anchor="end">−${grense}</text>
      ${skiller.map((sx) => `<line class="skiller" x1="${sx.toFixed(1)}" x2="${sx.toFixed(1)}" y1="${MT - 4}" y2="${y(-grense)}"/>`).join("")}
      ${pkt.length >= 3 ? `<path class="snitt" d="${linje(snitt)}"/>` : ""}
      <path class="kurve" d="${linje(pkt.map((p) => p.v))}"/>
      ${pkt.map((p, i) => `<circle cx="${xi(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.5"><title>${esc(p.navn)} ${kort(p.dato)}: ventet ${p.form.ventet}., ble ${p.form.ble}. av ${p.form.n} rangerte (${prosent(p.v)})</title></circle>`).join("")}
      <text x="${ML}" y="${H - 6}">${kort(pkt[0].dato)}</text>
      <text x="${B - MR}" y="${H - 6}" text-anchor="end">${kort(pkt.at(-1).dato)}</text>
    </svg>
    <div class="trend-forklaring"><span class="pr-kurve"></span>% av feltet foran (+) eller bak (−) plassen rankingen ventet${pkt.length >= 3 ? ` <span class="pr-snitt"></span>snitt av 3 renn` : ""}${skiller.length ? ` <span class="pr-skiller"></span>ny sesong` : ""}</div>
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
  const trend = formTrendHtml(g.rader.filter((r) => !r.fis).map((r) => ({ dato: r.dato, navn: r.lop, poeng: r.poeng, form: r.form })), esc, tall);
  return `${trend}<p class="hint">Formpoeng = snittet av de ${g.beste} beste vektede løpspoengene i fjor og i år. Fjorårets løp teller ${Math.round(g.fjorVekt * 100)} %. Snittet måler nivået, ikke hvor mange renn løperen har gått.${fisRad ? ` FIS-poeng i distanse regnes om til løpspoeng og teller ${Math.round(fisRad.vekt * 100)} %, men bare når det løfter snittet.` : ""} ${tellende} av ${g.rader.length} resultater teller${g.rader.length > g.beste ? " – de overstrøkne teller ikke" : ""}.</p>
  <div class="tabellramme"><table class="grunnlag">
    <thead><tr><th>Renn</th><th class="tall">Løpspoeng</th><th class="tall">Teller</th></tr></thead>
    <tbody>${rader}</tbody>
    <tfoot><tr><td colspan="2"><b>Formpoeng</b> <span class="liten">snitt av ${tellende}</span></td><td class="tall"><b>${tall(g.sum)}</b></td></tr></tfoot>
  </table></div>`;
}

if (typeof module !== "undefined") module.exports = { beregnGrunnlag, grunnlagHtml, formTrendHtml, formMotForventet };
