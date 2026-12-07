// Skjema og meldinger for relaskopmåling (logikken: relaskop.js) – felles for fullversjonen og SkogIQ Felt.
//   skjemaHtml(m, b)        telleknapper per treslag, relaskopfaktor, høyde og resultatet fortløpende
//   handterKlikk(e, m)      oppdaterer målingen ved klikk i skjemaet; gir true når klikket ble brukt («📷 Mål med
//                           kameraet» åpner kamerarelaskopet, som går videre til høydemåleren, og «↕ Mål med kameraet»
//                           ved høydefeltet åpner høydemåleren direkte – relaskop-kamera-ui.js)
//   forslagHtml(f)          «Oppdater bestandet?» med før/etter for volum, tilvekst, treslag og bonitet
//   bestandKortHtml(S, b)   kort i bestandspanelet med målingene, oppdatering og angring
import { beregn, sammendrag, forslag, meldingTekst, planVolumNaa, BAF_VALG, STANDARD_BAF, MIN_PUNKTER } from './relaskop.js';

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
    <div class="rk-kamerastart"><button type="button" class="knapp primar rk-kameraknapp" data-rk-kamera>📷 Mål med kameraet</button><span class="hint">Tell grunnflaten med relaskopbåndet, og mål høyden på 2–3 grove trær – i samme visning.</span><button type="button" hidden data-rk-sync></button></div>
    <div class="rk-rad"><span class="rk-etikett">Relaskopfaktor</span><span class="rk-valg">${BAF_VALG.map((f) => `<button type="button" class="chip" data-rk-baf="${f}" aria-pressed="${Number(m.baf) === f}">${f}</button>`).join('')}</span><span class="hint">m²/ha per tre</span></div>
    ${TS.map(([k, navn, ikon]) => `<div class="rk-rad rk-teller"><span class="rk-etikett">${ikon} ${navn}</span>
      <button type="button" class="rk-knapp" data-rk-tell="${k}|-1" aria-label="${navn}: ett mindre">−</button>
      <output class="rk-tall" aria-live="polite">${fmt(m.telling[k])}</output>
      <button type="button" class="rk-knapp" data-rk-tell="${k}|0.5" aria-label="${navn}: grensetre (en halv)">½</button>
      <button type="button" class="rk-knapp rk-pluss" data-rk-tell="${k}|1" aria-label="${navn}: ett til">+</button></div>`).join('')}
    <div class="rk-rad"><label class="rk-etikett" for="rkHoyde">Høyde (m)</label><input id="rkHoyde" data-rk-hoyde type="number" inputmode="decimal" min="1" max="45" step="0.5" value="${esc(m.hoyde)}" placeholder="kreves for volum">
      <span class="rk-valg"><button type="button" class="chip" data-rk-htype="over" aria-pressed="${m.hoydeType !== 'middel'}">Overhøyde</button><button type="button" class="chip" data-rk-htype="middel" aria-pressed="${m.hoydeType === 'middel'}">Middelhøyde</button></span>
      ${hoydeKnapp('data-rk-hoydemaaler')}</div>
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

// «↕ Mål med kameraet»: høydemåleren i kamerarelaskopet. Snittet av trærne blir overhøyden.
const hoydeKnapp = (attr) => `<button type="button" class="knapp liten" ${attr}>↕ Mål med kameraet</button>`;
// Skriver målt høyde inn i feltet, slik at vertens lesHoyde() får den med.
function settHoydeFelt(rot, m) { const f = rot?.querySelector('[data-rk-hoyde], [data-rkh-felt="hoyde"]'); if (f && Number(m.hoyde) > 0) f.value = m.hoyde; }
// Etter kameraet: vis resultatet (og Lagre-knappen under) med en gang.
function visResultat(rot) { setTimeout(() => { const r = rot?.querySelector('[data-rk-resultat]'); if (!r) return; r.classList.add('rk-nytt'); r.scrollIntoView({ block: 'start', behavior: 'smooth' }); setTimeout(() => r.classList.remove('rk-nytt'), 2400); }, 60); }
// Åpner kameraet for skjemaet rot (brukes også av «Mål med kameraet»-knappene utenfor skjemaet).
export function apneKameraFor(rot, m, modus = 'telle') { import('./relaskop-kamera-ui.js').then((x) => x.apneKamera(m, { modus, ferdig: () => { settHoydeFelt(rot, m); rot?.querySelector('[data-rk-sync]')?.click(); visResultat(rot); } })); }
export function handterKlikk(e, m) {
  // 📷 Kamerarelaskop (relaskop-kamera-ui.js): tellingen går inn i målingen, og skjemaet oppdateres når det lukkes.
  const kam = e.target.closest('[data-rk-kamera]');
  if (kam) { apneKameraFor(kam.closest('[data-rk-skjema]'), m); return true; }
  const hm = e.target.closest('[data-rk-hoydemaaler]');
  if (hm) { apneKameraFor(hm.closest('[data-rk-skjema]'), m, 'hoyde'); return true; }
  if (e.target.closest('[data-rk-sync]')) return true;
  const t = e.target.closest('[data-rk-tell]'); if (t) { const [k, d] = t.dataset.rkTell.split('|'); m.telling[k] = Math.max(0, Math.round(((m.telling[k] || 0) + Number(d)) * 2) / 2); try { navigator.vibrate?.(15); } catch { /* */ } return true; }
  const f = e.target.closest('[data-rk-baf]'); if (f) { m.baf = Number(f.dataset.rkBaf); return true; }
  const h = e.target.closest('[data-rk-htype]'); if (h) { m.hoydeType = h.dataset.rkHtype; return true; }
  return false;
}
export function lesHoyde(rot, m) { const v = rot.querySelector('[data-rk-hoyde]')?.value; m.hoyde = v === '' || v == null ? '' : Number(String(v).replace(',', '.')); }
const trarTekst = (m) => (m.hoydeType !== 'middel' && Array.isArray(m.hoydeTrar) && m.hoydeTrar.length && Number(m.hoyde) === Math.round((m.hoydeTrar.reduce((a, x) => a + Number(x), 0) / m.hoydeTrar.length) * 10) / 10 ? ` (snitt av ${m.hoydeTrar.length === 1 ? '1 tre' : `${m.hoydeTrar.length} trær`} målt med kameraet)` : '');
export const tekstFor = (m, b) => { const r = beregn(m, b); if (r.kilde === 'direkte') return `Grunnflate ${fmt(r.grunnflateHa)} m²/ha${r.volumDaa != null ? ` → ${fmt(r.volumDaa)} m³/daa` : ''}${Number(m.hoyde) > 0 ? ` · ${m.hoydeType === 'middel' ? 'middelhøyde' : 'overhøyde'} ${fmt(m.hoyde)} m${trarTekst(m)}` : ''}`; return `Relaskop ${r.baf}: ${fmt(r.antall)} trær (gran ${fmt(r.telling.G)}, furu ${fmt(r.telling.F)}, lauv ${fmt(r.telling.L)}) → ${fmt(r.grunnflateHa)} m²/ha${r.volumDaa != null ? `, ${fmt(r.volumDaa)} m³/daa` : ''}${Number(m.hoyde) > 0 ? ` · ${m.hoydeType === 'middel' ? 'middelhøyde' : 'overhøyde'} ${fmt(m.hoyde)} m${trarTekst(m)}` : ''}`; };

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

// ---------- Hurtigregistrering i bestandspanelet ----------
// Én lukket linje («📐 Registrer grunnflate og høyde»). Åpnet: grunnflate og høyde side om side, over-/middelhøyde,
// forhåndsvisning av volumet mot planen og «Lagre». «Tell med relaskop i stedet» bytter til telleknappene.
// Lagringen lager en vanlig relaskopmåling i bestandet (posisjon midt i bestandet), og kaller etterLagring(b).
const hurtig = new Map(); // bestand-id → { apen, modus: 'grunnflate' | 'telling', m }
const hTilstand = (id) => { if (!hurtig.has(id)) hurtig.set(id, { apen: false, modus: 'grunnflate', m: { ...nyMaaling(), grunnflate: '' } }); return hurtig.get(id); };

function hurtigInnhold(b, h) {
  const m = h.m; const r = beregn(m, b);
  const planV = planVolumNaa(b);
  const forh = r.grunnflateHa > 0 ? (r.volumDaa != null
    ? `→ <b>${fmt(r.volumDaa)} m³/daa</b>${planV ? ` <span class="hint">· planen ${fmt(planV)} m³/daa${pst(planV, r.volumDaa).replace(/[()]/g, '').replace(' ', ', ')}</span>` : ''}`
    : '<span class="rk-mangler">Høyde kreves for volum</span>') : '<span class="hint">Volumet regnes ut når grunnflate og høyde er fylt inn.</span>';
  return `${h.modus === 'telling' ? skjemaHtml(m, b) : `<div class="rk-kamerastart"><button type="button" class="knapp primar rk-kameraknapp" data-rkh="kamera">📷 Mål med kameraet</button><span class="hint">Eller skriv inn grunnflate og høyde fra relaskop og høydemåler:</span></div>
    <div class="rk-hurtig-rad">
      <label><span>Grunnflate <span class="hint">m²/ha</span></span><input type="number" inputmode="decimal" min="0" max="80" step="1" data-rkh-felt="grunnflate" value="${esc(m.grunnflate ?? '')}" placeholder="f.eks. 28"></label>
      <label><span>Høyde <span class="hint">m</span></span><input type="number" inputmode="decimal" min="1" max="45" step="0.5" data-rkh-felt="hoyde" value="${esc(m.hoyde ?? '')}" placeholder="f.eks. 22"></label>
    </div>
    <div class="rk-valg"><button type="button" class="chip" data-rkh-htype="over" aria-pressed="${m.hoydeType !== 'middel'}">Overhøyde</button><button type="button" class="chip" data-rkh-htype="middel" aria-pressed="${m.hoydeType === 'middel'}">Middelhøyde</button>${hoydeKnapp('data-rkh="hoydemaaler"')}</div>`}
    <div class="rk-hurtig-bunn"><span data-rkh-forh>${h.modus === 'telling' ? '' : forh}</span>
      <span class="rk-hurtig-knapper"><button type="button" class="lenke-knapp" data-rkh="modus">${h.modus === 'telling' ? 'Skriv inn grunnflate i stedet' : 'Tell med relaskop i stedet'}</button><button type="button" class="knapp liten primar" data-rkh="lagre">Lagre</button></span></div>`;
}

export function hurtigHtml(b, { tittel = '📐 Registrer grunnflate og høyde' } = {}) {
  const h = hTilstand(b.id);
  return `<details class="rk-hurtig" data-rkh-rot="${esc(b.id)}" ${h.apen ? 'open' : ''}><summary>${esc(tittel)}</summary><div class="rk-hurtig-innhold" data-rkh-innhold>${hurtigInnhold(b, h)}</div></details>`;
}

// Kobler hendelsene. lagre(reg) lagrer registreringen i planen; etterLagring(b) viser «Oppdater bestandet?».
export function kobleHurtig(rot, { b, lagre, etterLagring = () => {}, melding = () => {} }) {
  const el = rot?.querySelector?.(`[data-rkh-rot="${CSS.escape(b.id)}"]`) || (rot?.matches?.('[data-rkh-rot]') ? rot : null); if (!el || el.dataset.koblet) return;
  el.dataset.koblet = '1'; const h = hTilstand(b.id);
  const tegn = () => { el.querySelector('[data-rkh-innhold]').innerHTML = hurtigInnhold(b, h); };
  const forh = () => { const f = el.querySelector('[data-rkh-forh]'); if (f && h.modus !== 'telling') { const tmp = document.createElement('div'); tmp.innerHTML = hurtigInnhold(b, h); f.innerHTML = tmp.querySelector('[data-rkh-forh]').innerHTML; } };
  el.addEventListener('toggle', () => { h.apen = el.open; if (el.open) setTimeout(() => el.querySelector('[data-rkh-felt="grunnflate"]')?.focus(), 50); });
  el.addEventListener('input', (e) => {
    const f = e.target.dataset.rkhFelt; if (f) { h.m[f] = e.target.value === '' ? '' : Number(String(e.target.value).replace(',', '.')); forh(); return; }
    if (e.target.dataset.rkHoyde !== undefined) { lesHoyde(el, h.m); oppdaterSkjema(el, h.m, b); }
  });
  el.addEventListener('click', async (e) => {
    if (h.modus === 'telling' && handterKlikk(e, h.m)) { e.stopPropagation(); lesHoyde(el, h.m); oppdaterSkjema(el, h.m, b); return; }
    const ht = e.target.closest('[data-rkh-htype]'); if (ht) { e.stopPropagation(); h.m.hoydeType = ht.dataset.rkhHtype; tegn(); return; }
    const k = e.target.closest('[data-rkh]')?.dataset.rkh; if (!k) return; e.stopPropagation();
    if (k === 'kamera') { h.modus = 'telling'; h.m.grunnflate = ''; tegn(); apneKameraFor(el.querySelector('[data-rk-skjema]'), h.m); return; }
    if (k === 'hoydemaaler') { import('./relaskop-kamera-ui.js').then((x) => x.apneKamera(h.m, { modus: 'hoyde', ferdig: () => { tegn(); forh(); } })); return; }
    if (k === 'modus') { h.modus = h.modus === 'telling' ? 'grunnflate' : 'telling'; if (h.modus === 'telling') h.m.grunnflate = ''; else h.m.telling = { G: 0, F: 0, L: 0 }; tegn(); return; }
    if (k === 'lagre') {
      if (h.modus === 'telling') lesHoyde(el, h.m);
      const r = beregn(h.m, b);
      if (!(r.grunnflateHa > 0)) { melding(h.modus === 'telling' ? 'Tell minst ett tre før du lagrer.' : 'Skriv inn grunnflaten.'); el.querySelector('[data-rkh-felt="grunnflate"]')?.focus(); return; }
      if (!(Number(h.m.hoyde) > 0)) { melding('Høyde kreves for å få nytt volum på bestandet.'); el.querySelector('[data-rkh-felt="hoyde"], [data-rk-hoyde]')?.focus(); return; }
      const m = JSON.parse(JSON.stringify(h.m)); if (h.modus !== 'telling') { delete m.telling; m.grunnflate = Number(m.grunnflate); }
      await lagre({ kategori: 'Relaskopmåling', tekst: tekstFor(m, b), relaskop: m });
      hurtig.delete(b.id); etterLagring(b);
    }
  });
}
