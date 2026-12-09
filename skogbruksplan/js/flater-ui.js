// «Hogstflater år for år»: hogstkvantum per år (flatehogst, lukket hogst, tynning) mot tilveksten, og største
// sammenhengende åpne flate per år mot grensa i markaforskriften. Ren HTML/SVG-tekst – kobles til i app.js.
import { MARKAFORSKRIFT } from './markaforskrift.js';

export const FARGER = { flate: '#eb6834', lukket: '#2a78d6', tynning: '#c99a00' };
export const KART_FARGER = { hogd: '#eb6834', aapen: '#fab219', lukket: '#2a78d6' };
const SERIER = [['flate', 'Flatehogst'], ['lukket', 'Lukket hogst'], ['tynning', 'Tynning']];
const fmt = (v, d = 0) => Number(v || 0).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d });
const pent = (v) => { if (v <= 0) return 1; const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((m) => m * e).find((m) => m >= v); };

function aksen(W, H, m, maks, enhet) {
  const y = (v) => m.t + (H - m.t - m.b) * (1 - v / maks);
  let s = '';
  for (let i = 0; i <= 4; i++) { const v = (maks / 4) * i; s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="akse" x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
  s += `<text class="akse" x="4" y="10" text-anchor="start">${enhet}</text>`;
  return { y, s };
}

// Søyler med hogstkvantum per år og tilveksten som linje (samme enhet, én akse).
export function kvantumSvg(t, valgt) {
  const W = 640; const H = 214; const m = { t: 22, r: 8, b: 24, l: 50 };
  const sum = (r) => r.flate + r.lukket + r.tynning;
  const maks = pent(Math.max(...t.aar.map((r) => Math.max(sum(r), r.tilvekst)), 1));
  const { y, s: akse } = aksen(W, H, m, maks, 'm³');
  const bw = (W - m.l - m.r) / t.aar.length; const br = Math.max(2, Math.min(16, bw - 2));
  let s = akse;
  t.aar.forEach((r, i) => {
    const x = m.l + bw * i + (bw - br) / 2; let acc = 0;
    const synlige = SERIER.filter(([k]) => r[k] > 0);
    synlige.forEach(([k], si) => {
      const y0 = y(acc) - (si ? 2 : 0); const y1 = y(acc + r[k]); acc += r[k];
      if (y0 - y1 < 0.5) return;
      const rr = si === synlige.length - 1 ? Math.min(4, (y0 - y1) / 2, br / 2) : 0;
      s += `<path fill="${FARGER[k]}" d="M${x},${y0} V${y1 + rr} Q${x},${y1} ${x + rr},${y1} H${x + br - rr} Q${x + br},${y1} ${x + br},${y1 + rr} V${y0} Z"/>`;
    });
    if (r.aar === valgt) s += `<rect x="${m.l + bw * i}" y="${m.t}" width="${bw}" height="${H - m.t - m.b}" fill="none" stroke="var(--signal)" stroke-width="1.5" rx="3"/>`;
    s += `<rect data-fl-aar="${r.aar}" x="${m.l + bw * i}" y="${m.t}" width="${bw}" height="${H - m.t - m.b}" fill="transparent" style="cursor:pointer"><title>${r.aar}: ${SERIER.map(([k, n]) => `${n} ${fmt(r[k])} m³`).join(', ')} · tilvekst ${fmt(r.tilvekst)} m³</title></rect>`;
    if (i % 5 === 0 || i === t.aar.length - 1) s += `<text class="akse" x="${m.l + bw * i + bw / 2}" y="${H - 6}" text-anchor="middle">${r.aar}</text>`;
  });
  const pts = t.aar.map((r, i) => `${m.l + bw * i + bw / 2},${y(r.tilvekst)}`).join(' ');
  s += `<polyline points="${pts}" fill="none" stroke="var(--text)" stroke-width="2" stroke-dasharray="5 4" pointer-events="none"/>`;
  s += `<line class="grunnlinje" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/>`;
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hogstkvantum per år mot tilvekst">${s}</svg>
    <div class="legend">${SERIER.map(([k, n]) => `<span><i style="background:${FARGER[k]}"></i>${n}</span>`).join('')}<span><i style="background:none;border-top:2px dashed var(--text);border-radius:0;height:0;margin-top:6px"></i>Tilvekst</span></div>`;
}

// Største sammenhengende åpne flate (hogd + ungskog under 2 m) per år mot grensa.
export function flateSvg(t, valgt) {
  const W = 640; const H = 156; const m = { t: 22, r: 8, b: 24, l: 50 };
  const g = t.grense || 0;
  const maks = pent(Math.max(...t.aar.map((r) => r.maksFlate), g * 1.15, 1));
  const { y, s: akse } = aksen(W, H, m, maks, 'daa');
  const bw = (W - m.l - m.r) / t.aar.length; const br = Math.max(2, Math.min(16, bw - 2));
  let s = akse;
  t.aar.forEach((r, i) => {
    const x = m.l + bw * i + (bw - br) / 2; const y1 = y(r.maksFlate); const h = y(0) - y1;
    const over = g && r.maksFlate > g + 1e-6;
    if (h > 0.5) { const rr = Math.min(4, h / 2, br / 2); s += `<path fill="${over ? 'var(--critical)' : 'var(--accent)'}" d="M${x},${y(0)} V${y1 + rr} Q${x},${y1} ${x + rr},${y1} H${x + br - rr} Q${x + br},${y1} ${x + br},${y1 + rr} V${y(0)} Z"/>`; }
    if (r.aar === valgt) s += `<rect x="${m.l + bw * i}" y="${m.t}" width="${bw}" height="${H - m.t - m.b}" fill="none" stroke="var(--signal)" stroke-width="1.5" rx="3"/>`;
    s += `<rect data-fl-aar="${r.aar}" x="${m.l + bw * i}" y="${m.t}" width="${bw}" height="${H - m.t - m.b}" fill="transparent" style="cursor:pointer"><title>${r.aar}: største flate ${fmt(r.maksFlate, 1)} daa${g ? ` (grense ${g} daa)` : ''} · ${r.klynger.length} flater over 2 daa</title></rect>`;
    if (i % 5 === 0 || i === t.aar.length - 1) s += `<text class="akse" x="${m.l + bw * i + bw / 2}" y="${H - 6}" text-anchor="middle">${r.aar}</text>`;
  });
  if (g) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(g)}" y2="${y(g)}" stroke="var(--critical)" stroke-width="1.5" stroke-dasharray="6 4"/><text class="akse" x="${W - m.r}" y="${y(g) - 4}" text-anchor="end">grense ${g} daa</text>`;
  s += `<line class="grunnlinje" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/>`;
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="Største sammenhengende hogstflate per år">${s}</svg>`;
}

// Hele kortet. t = flateTidslinje(...), valgt = år, nr(id) = bestandsnummer, grenseInfo = flategrense(S) eller null.
export function flaterKortHtml(t, { valgt, nr = (id) => id, grenseInfo = null, esc = (x) => String(x), aapen = false, egneVarsel = true } = {}) {
  if (!t?.aar?.length) return '';
  const r = t.aar.find((x) => x.aar === valgt) || t.aar[0];
  const snittHogst = t.aar.reduce((s, x) => s + x.flate + x.lukket + x.tynning, 0) / t.aar.length;
  const snittTv = t.aar.reduce((s, x) => s + x.tilvekst, 0) / t.aar.length;
  const verst = t.aar.reduce((a, x) => (x.maksFlate > a.maksFlate ? x : a), t.aar[0]);
  const over = t.grense ? t.aar.filter((x) => x.over.length) : [];
  const navn = (ider) => ider.map((id) => esc(nr(id))).join(', ');
  const i0 = t.aar[0].aar;
  return `<details class="kort flater-kort" ${aapen ? 'open' : ''}><summary><b>Hogstflater år for år</b> <span class="hint">${grenseInfo ? `markaforskriften: høyst ${esc(grenseInfo.tekst)}` : 'hogstkvantum og sammenhengende flater'}</span></summary>
    <div class="flater-tall">
      <div><b>${fmt(snittHogst)} m³</b><small>hogst per år i snitt</small></div>
      <div><b>${fmt(snittTv)} m³</b><small>tilvekst per år i snitt</small></div>
      <div><b>${fmt(verst.maksFlate, 1)} daa</b><small>største flate (${verst.aar})</small></div>
    </div>
    ${(() => { if (!egneVarsel) return ''; const egne = over.filter((x) => x.over.some((k) => k.egne.length)); if (!egne.length) return ''; const f = egne[0]; const k = f.over.find((x) => x.egne.length); return `<p class="flater-varsel">⚠ Hogst du har lagt inn selv gir en sammenhengende flate på ${fmt(k.daa, 1)} daa i ${f.aar} (bestand ${navn([...new Set(k.egne)])}), over grensa på ${t.grense} daa. Tiltaksmotoren flytter ikke hogst du har lagt inn – del hogsten (tegn flaten i tiltaket), eller flytt den til et senere år.</p>`; })()}
    ${over.length ? `<p class="flater-varsel">⚠ ${over.length} år har en sammenhengende flate over ${t.grense} daa (${over.slice(0, 4).map((x) => x.aar).join(', ')}${over.length > 4 ? ' …' : ''}). Kjør tiltaksmotoren med prinsippet «Marka og friluftsliv», eller flytt hogster i tiltakslisten.</p>` : t.grense ? `<p class="hint">✓ Ingen sammenhengende flate blir større enn ${t.grense} daa i planperioden.</p>` : ''}
    <h4 class="flater-h">Hogstkvantum per år mot tilvekst</h4>
    ${kvantumSvg(t, r.aar)}
    <h4 class="flater-h">Største sammenhengende åpne flate per år</h4>
    ${flateSvg(t, r.aar)}
    <p class="hint">Åpen flate = hogd areal og ungskog under ${MARKAFORSKRIFT.ungskogHoyde} m middelhøyde som grenser til hverandre (markaforskriften § 3). Lukket hogst teller ikke. Tiden til ny skog er 2 m er anslått ut fra boniteten (ca. 11–16 år). Naboeiendommer er ikke med.</p>
    <label class="glider">År <b>${r.aar}</b><input type="range" id="flAar" min="0" max="${t.aar.length - 1}" value="${r.aar - i0}"></label>
    <div class="knapperad" style="margin:4px 0"><button type="button" class="knapp liten" data-fl-kart>Vis flatene i kartet</button></div>
    <div class="flater-aar">
      <div><b>${r.aar}</b>: ${fmt(r.flate)} m³ flatehogst · ${fmt(r.lukket)} m³ lukket hogst · ${fmt(r.tynning)} m³ tynning (tilvekst ${fmt(r.tilvekst)} m³)</div>
      ${r.hogd.length ? `<div>Hogges: ${navn([...new Set(r.hogd)])}</div>` : ''}
      ${r.klynger.length ? `<ul>${r.klynger.slice(0, 8).map((k) => `<li class="${t.grense && k.daa > t.grense + 1e-6 ? 'over' : ''}"><b>${fmt(k.daa, 1)} daa</b> – ${navn(k.ider)}</li>`).join('')}${r.klynger.length > 8 ? `<li>… og ${r.klynger.length - 8} mindre flater</li>` : ''}</ul>` : '<div class="hint">Ingen åpne flater over 2 daa dette året.</div>'}
    </div>
  </details>`;
}
