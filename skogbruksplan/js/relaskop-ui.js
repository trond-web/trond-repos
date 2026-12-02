// Skjema og meldinger for relaskopmåling (logikken: relaskop.js) – felles for fullversjonen og SkogIQ Felt.
//   skjemaHtml(m, b)        telleknapper per treslag, relaskopfaktor, høyde og resultatet fortløpende
//   handterKlikk(e, m)      oppdaterer målingen ved klikk i skjemaet; gir true når klikket ble brukt
//   forslagHtml(f)          «Oppdater bestandet?» med før/etter for volum, tilvekst, treslag og bonitet
//   bestandKortHtml(S, b)   kort i bestandspanelet med målingene, oppdatering og angring
import { beregn, sammendrag, forslag, meldingTekst, BAF_VALG, STANDARD_BAF, MIN_PUNKTER } from './relaskop.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 1) => (v == null || !Number.isFinite(Number(v)) ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const TS = [['G', 'Gran', '🌲'], ['F', 'Furu', '🌳'], ['L', 'Lauv', '🍂']];

export const nyMaaling = () => ({ baf: STANDARD_BAF, telling: { G: 0, F: 0, L: 0 }, hoyde: '', hoydeType: 'over' });

export function resultatHtml(m, b) {
  const r = beregn(m, b);
  if (!r.antall) return '<span class="hint">Tell trærne som er bredere enn relaskopets åpning («inne»). Trær som er like brede, telles som en halv.</span>';
  return `<b>${fmt(r.grunnflateHa)} m²/ha</b> grunnflate · ${r.volumDaa == null ? '<span class="rk-mangler">Registrer høyde for å få volum og kunne oppdatere bestandet</span>' : `<b>${fmt(r.volumDaa)} m³/daa</b> <span class="hint">(${esc(r.hoydeKilde)}, middelhøyde ${fmt(r.middelhoyde)} m)</span>`}`;
}

export function skjemaHtml(m, b) {
  return `<div class="rk-skjema" data-rk-skjema>
    <div class="rk-rad"><span class="rk-etikett">Relaskopfaktor</span><span class="rk-valg">${BAF_VALG.map((f) => `<button type="button" class="chip" data-rk-baf="${f}" aria-pressed="${Number(m.baf) === f}">${f}</button>`).join('')}</span><span class="hint">m²/ha per tre</span></div>
    ${TS.map(([k, navn, ikon]) => `<div class="rk-rad rk-teller"><span class="rk-etikett">${ikon} ${navn}</span>
      <button type="button" class="rk-knapp" data-rk-tell="${k}|-1" aria-label="${navn}: ett mindre">−</button>
      <output class="rk-tall" aria-live="polite">${fmt(m.telling[k])}</output>
      <button type="button" class="rk-knapp" data-rk-tell="${k}|0.5" aria-label="${navn}: grensetre (en halv)">½</button>
      <button type="button" class="rk-knapp rk-pluss" data-rk-tell="${k}|1" aria-label="${navn}: ett til">+</button></div>`).join('')}
    <div class="rk-rad"><label class="rk-etikett" for="rkHoyde">Høyde (m)</label><input id="rkHoyde" data-rk-hoyde type="number" inputmode="decimal" min="1" max="45" step="0.5" value="${esc(m.hoyde)}" placeholder="kreves for volum">
      <span class="rk-valg"><button type="button" class="chip" data-rk-htype="over" aria-pressed="${m.hoydeType !== 'middel'}">Overhøyde</button><button type="button" class="chip" data-rk-htype="middel" aria-pressed="${m.hoydeType === 'middel'}">Middelhøyde</button></span></div>
    <div class="rk-resultat" data-rk-resultat>${resultatHtml(m, b)}</div>
  </div>`;
}

// Oppdaterer tall og resultat uten å tegne skjemaet på nytt (beholder fokus i høydefeltet).
export function oppdaterSkjema(rot, m, b) {
  const tall = rot.querySelectorAll('.rk-teller output'); TS.forEach(([k], i) => { if (tall[i]) tall[i].textContent = fmt(m.telling[k]); });
  rot.querySelectorAll('[data-rk-baf]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.rkBaf) === Number(m.baf))));
  rot.querySelectorAll('[data-rk-htype]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.rkHtype === (m.hoydeType === 'middel' ? 'middel' : 'over'))));
  const res = rot.querySelector('[data-rk-resultat]'); if (res) res.innerHTML = resultatHtml(m, b);
}

export function handterKlikk(e, m) {
  const t = e.target.closest('[data-rk-tell]'); if (t) { const [k, d] = t.dataset.rkTell.split('|'); m.telling[k] = Math.max(0, Math.round(((m.telling[k] || 0) + Number(d)) * 2) / 2); try { navigator.vibrate?.(15); } catch { /* */ } return true; }
  const f = e.target.closest('[data-rk-baf]'); if (f) { m.baf = Number(f.dataset.rkBaf); return true; }
  const h = e.target.closest('[data-rk-htype]'); if (h) { m.hoydeType = h.dataset.rkHtype; return true; }
  return false;
}
export function lesHoyde(rot, m) { const v = rot.querySelector('[data-rk-hoyde]')?.value; m.hoyde = v === '' || v == null ? '' : Number(String(v).replace(',', '.')); }
export const tekstFor = (m, b) => { const r = beregn(m, b); return `Relaskop ${r.baf}: ${fmt(r.antall)} trær (gran ${fmt(r.telling.G)}, furu ${fmt(r.telling.F)}, lauv ${fmt(r.telling.L)}) → ${fmt(r.grunnflateHa)} m²/ha${r.volumDaa != null ? `, ${fmt(r.volumDaa)} m³/daa` : ''}${Number(m.hoyde) > 0 ? ` · ${m.hoydeType === 'middel' ? 'middelhøyde' : 'overhøyde'} ${fmt(m.hoyde)} m` : ''}`; };

const pst = (a, b) => { if (!a || !b) return ''; const p = Math.round(((b - a) / a) * 100); return ` (${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)} %)`; };
const andelTekst = (a) => (a ? [['G', 'gran'], ['F', 'furu'], ['L', 'lauv']].filter(([k]) => a[k] > 0).map(([k, n]) => `${Math.round(a[k] * 100)} % ${n}`).join(', ') : '–');

// «Oppdater bestandet?» – vises etter at en måling er lagret, og fra kortet i bestandspanelet.
export function forslagHtml(f, b) {
  if (!f) return '';
  const { sm } = f; const advar = sm.n < MIN_PUNKTER || !sm.sikker;
  return `<div class="rk-forslag">
    <p>${esc(meldingTekst(f))}</p>
    <p><b>Skal volumet og tilveksten for bestand ${esc(b.nr)} oppdateres ut fra målingene?</b></p>
    <table class="rk-tabell"><thead><tr><th></th><th>I planen</th><th>Etter målingene</th></tr></thead><tbody>
      <tr><td>Volum</td><td>${fmt(f.for.volumDaa)} m³/daa</td><td><b>${fmt(f.etter.volumDaa)} m³/daa</b>${pst(f.for.volumDaa, f.etter.volumDaa)}</td></tr>
      <tr><td>Tilvekst</td><td>${fmt(f.for.tilvekstDaa, 2)} m³/daa/år</td><td><b>${fmt(f.etter.tilvekstDaa, 2)} m³/daa/år</b></td></tr>
      <tr><td>Volum hele bestandet</td><td>${fmt(f.for.volumDaa * (b.areal || 0), 0)} m³</td><td>${fmt(f.etter.volumDaa * (b.areal || 0), 0)} m³</td></tr>
      ${sm.treslagAndel ? `<tr><td>Treslag</td><td>${esc(andelTekst(f.for.treslagAndel) === '–' ? ({ G: 'gran', F: 'furu', L: 'lauv' }[b.treslag] || '–') : andelTekst(f.for.treslagAndel))}</td><td>${esc(andelTekst(sm.treslagAndel))}</td></tr>` : ''}
      ${f.nyBonitet ? `<tr><td>Bonitet</td><td>${esc(b.treslag || 'G')}${esc(f.for.bonitet)}</td><td>${esc(b.treslag || 'G')}${f.nyBonitet} <span class="hint">fra overhøyde og alder</span></td></tr>` : ''}
    </tbody></table>
    <div class="rk-valg-liste">
      ${sm.treslagAndel ? '<label><input type="checkbox" data-rk-med="treslag" checked> Oppdater treslagsfordelingen</label>' : ''}
      ${f.nyBonitet ? `<label><input type="checkbox" data-rk-med="bonitet"> Endre bonitet til ${esc(b.treslag || 'G')}${f.nyBonitet}</label>` : ''}
    </div>
    ${advar ? '<p class="rk-advarsel">⚠ Anslaget er usikkert. Mål gjerne flere punkter før du oppdaterer.</p>' : ''}
    <p class="hint">Tilveksten beregnes på nytt fra det oppdaterte volumet. Endringen kan angres i bestandspanelet.</p>
    <div class="knapperad"><button type="button" class="knapp primar" data-rk="oppdater">Oppdater bestandet</button><button type="button" class="knapp" data-rk="ikke">Ikke nå</button></div>
  </div>`;
}
export const lesValg = (rot) => ({ treslag: !!rot.querySelector('[data-rk-med="treslag"]')?.checked, bonitet: !!rot.querySelector('[data-rk-med="bonitet"]')?.checked });

export function bestandKortHtml(S, b) {
  const sm = sammendrag(S, b); const brukt = b.ekstra?.RELASKOP;
  if (!sm && !brukt) return '';
  return `<div class="rk-kort">
    <div class="rk-kort-topp"><b>📐 Relaskopmålinger</b>${sm ? `<span class="hint">${sm.n + (sm.utenHoyde || 0)} punkt${sm.n + (sm.utenHoyde || 0) === 1 ? '' : 'er'}, sist ${new Date(sm.sist).toLocaleDateString('nb-NO')}</span>` : ''}</div>
    ${sm?.utenHoyde ? `<p class="rk-mangler">${sm.utenHoyde} måling${sm.utenHoyde === 1 ? '' : 'er'} mangler høyde og gir ikke volum. Registrer høyde for å få nytt volum på bestandet.</p>` : ''}
    ${sm?.n ? `<p>Grunnflate <b>${fmt(sm.grunnflateDaa)} m²/daa</b> · volum <b>${fmt(sm.volumDaa)} m³/daa</b>${sm.se != null ? ` ± ${fmt(sm.se)}` : ''}${sm.avvikPst != null && sm.avvikPst !== 0 ? ` · ${sm.avvikPst > 0 ? '+' : '−'}${Math.abs(sm.avvikPst)} % mot planen` : ''}</p>` : ''}
    ${brukt ? `<p class="hint">Bestandet ble oppdatert fra ${brukt.n} måling${brukt.n === 1 ? '' : 'er'} ${esc(new Date(`${brukt.dato}T12:00:00`).toLocaleDateString('nb-NO'))}: ${fmt(brukt.forrige.volumDaa)} → ${fmt(brukt.volumDaa)} m³/daa.</p>` : ''}
    <div class="knapperad">${sm?.n && (!brukt || brukt.n !== sm.n || brukt.volumDaa !== sm.volumDaa) ? '<button type="button" class="knapp liten primar" data-rk="vis-forslag">Oppdater bestandet …</button>' : ''}${brukt ? '<button type="button" class="knapp liten" data-rk="angre">Angre oppdateringen</button>' : ''}</div>
  </div>`;
}
export { forslag, sammendrag };
