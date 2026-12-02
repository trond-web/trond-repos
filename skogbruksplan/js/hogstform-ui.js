// Hogstformkalkulatoren i appen (logikken: hogstform.js). Kort i bestandspanelet og en dialog med forutsetninger,
// nåverdi etter skatt per hogstform, stående volum over tid, inngrepsplan og følsomhetsanalyse. Forutsetningene lagres
// i planen (S.hogstform), slik at de gjelder alle bestand. Første inngrep kan legges inn som tiltak.
import { sammenlign, folsomhet, sikreForutsetninger, HOGSTFORMER, EIERTYPER, STANDARD_HOGSTFORM } from './hogstform.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 0) => (v == null || !Number.isFinite(v) ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d }));
const kr = (v) => `${fmt(v)} kr`;
const pst = (v) => (v == null || !Number.isFinite(v) ? '' : `${v > 0 ? '+' : ''}${fmt(v)} %`);
const kanVurderes = (b) => b && (b.treslag === 'G' || b.treslag === 'F' || !b.treslag) && (b.areal || 0) > 0;

// Kortet i bestandspanelet: beste hogstform og forskjellen mot flatehogst.
export function hogstformKortHtml(S, b, inn) {
  if (!kanVurderes(b)) return '';
  let r; try { r = sammenlign(b, inn, S.hogstform || {}); } catch { return ''; }
  if (r.alder < 30 || r.volumDaa < 5) return '';
  const best = r.resultat[r.beste]; const flate = r.resultat.flate;
  const lukketBest = ['skjerm', 'gruppe', 'bledning'].sort((a, c) => r.resultat[c].npv - r.resultat[a].npv)[0];
  const lb = r.resultat[lukketBest];
  return `<div class="hf-kort">
    <div class="hf-kort-topp"><b>⚖ Hogstform</b><span class="hint">nåverdi etter skatt, ${esc(EIERTYPER[r.p.eiertype]?.navn.toLowerCase() || '')}, ${fmt(r.p.rente, 1)} % rente</span></div>
    <p>${r.beste === 'flate'
    ? `<b>Flatehogst og planting</b> gir høyest nåverdi: ${kr(flate.npv)}/daa. Beste lukkede hogstform er ${esc(HOGSTFORMER[lukketBest].navn.toLowerCase())}, med ${kr(lb.npv)}/daa (${pst(lb.diffPst)}).`
    : `<b>${esc(HOGSTFORMER[r.beste].navn)}</b> gir høyest nåverdi: ${kr(best.npv)}/daa, ${pst(best.diffPst)} mot flatehogst.`}</p>
    <button type="button" class="knapp liten" data-handling="hogstform">Sammenlign hogstformer</button>
  </div>`;
}

// ---------- dialogen ----------
const tallFelt = (navn, etikett, verdi, steg = 1, hint = '') => `<label>${esc(etikett)}<input type="number" name="${navn}" value="${verdi ?? ''}" step="${steg}"${hint ? ` title="${esc(hint)}"` : ''}></label>`;

function forutsetningerHtml(p, r) {
  return `<form class="hf-form" data-hf-form>
    <div class="hf-rad">
      <label>Skogeier<select name="eiertype">${Object.entries(EIERTYPER).map(([k, e]) => `<option value="${k}" ${p.eiertype === k ? 'selected' : ''}>${esc(e.navn)}</option>`).join('')}</select></label>
      ${tallFelt('skatt', 'Marginalskatt (%)', p.skatt, 1, EIERTYPER[p.eiertype]?.tekst)}
      ${tallFelt('rente', 'Kalkulasjonsrente (%)', p.rente, 0.5)}
      <label>Første lukkede inngrep<select name="forsteAar"><option value="">${r.flateAar ? `Som flatehogsten (om ${r.flateAar} år)` : 'Som flatehogsten (nå)'}</option><option value="0" ${p.forsteAar === 0 || p.forsteAar === '0' ? 'selected' : ''}>Nå</option>${[5, 10, 15, 20].map((a) => `<option value="${a}" ${Number(p.forsteAar) === a ? 'selected' : ''}>Om ${a} år</option>`).join('')}</select></label>
    </div>
    <div class="hf-rad">
      ${tallFelt('prisPaaslag', 'Prispåslag lukket hogst (%)', p.prisPaaslag, 1, 'Grovere dimensjoner kan gi bedre pris. Kan være negativt.')}
      ${tallFelt('kostPaaslag', 'Kostnadspåslag lukket hogst (kr/m³)', p.kostPaaslag, 5, 'Ekstra hogst- og utkjøringskostnad ved hogst mellom gjenstående trær.')}
      ${tallFelt('tilskuddPlanting', 'Tilskudd til planting (%)', p.tilskuddPlanting, 5, 'NMSK-tilskudd til skogkultur. Varierer per kommune.')}
      <label class="avkryss"><input type="checkbox" name="skogfond" ${p.skogfond ? 'checked' : ''}> Skogkultur dekkes av skogfond</label>
    </div>
    <details class="hf-detaljer"><summary>Forutsetninger per hogstform</summary>
      <div class="hf-rad">${tallFelt('svinn', 'Topp- og avfallssvinn (%)', p.svinn, 1)}${tallFelt('dodelighet', 'Dødelighet etter selektive inngrep (% per år)', p.dodelighet, 0.1, 'Vindfall og avgang blant gjenstående trær.')}</div>
      <h5>Skjermstillingshogst</h5>
      <div class="hf-rad">${tallFelt('skjerm.uttak', 'Uttak første hogst (%)', p.skjerm.uttak)}${tallFelt('skjerm.aar', 'År til skjermtrærne hogges', p.skjerm.aar)}${tallFelt('skjerm.forsinkelse', 'År til foryngelsen er etablert', p.skjerm.forsinkelse)}${tallFelt('skjerm.supplering', 'Supplering (% av full planting)', p.skjerm.supplering, 5)}${tallFelt('skjerm.vekstUnder', 'Vekst under skjerm (% av normal)', p.skjerm.vekstUnder, 5)}</div>
      <h5>Gruppehogst</h5>
      <div class="hf-rad">${tallFelt('gruppe.grupper', 'Antall grupper (deler av arealet)', p.gruppe.grupper)}${tallFelt('gruppe.intervall', 'År mellom inngrepene', p.gruppe.intervall)}${tallFelt('gruppe.forsinkelse', 'År til foryngelsen er etablert', p.gruppe.forsinkelse)}${tallFelt('gruppe.supplering', 'Supplering (% av full planting)', p.gruppe.supplering, 5)}${tallFelt('gruppe.kanttap', 'Tilvekstnedgang i gruppene (%)', p.gruppe.kanttap)}</div>
      <h5>Bledningshogst</h5>
      <div class="hf-rad">${tallFelt('bledning.uttak', 'Uttak per inngrep (% av volumet)', p.bledning.uttak)}${tallFelt('bledning.intervall', 'År mellom inngrepene', p.bledning.intervall)}${tallFelt('bledning.vekstfaktor', 'Tilvekst (% av jevnaldret skog)', p.bledning.vekstfaktor, 5)}${tallFelt('bledning.minVolum', 'Minste volum før inngrep (m³/daa)', p.bledning.minVolum)}</div>
    </details>
    <div class="knapperad"><button type="button" class="knapp liten" data-hf="standard">Tilbakestill</button></div>
  </form>`;
}

function stolperHtml(r) {
  const verdier = Object.keys(HOGSTFORMER).map((f) => r.resultat[f].npv); const maks = Math.max(1, ...verdier.map(Math.abs));
  return `<div class="hf-stolper">${Object.entries(HOGSTFORMER).map(([f, h]) => { const x = r.resultat[f]; const w = Math.max(0, (x.npv / maks) * 100); return `<div class="hf-stolpe ${r.beste === f ? 'beste' : ''}">
    <span class="hf-navn">${esc(h.navn)}${r.beste === f ? ' <span class="hf-merke">Høyest</span>' : ''}</span>
    <span class="hf-bar"><i style="width:${w}%;background:${h.farge}"></i></span>
    <span class="hf-tall"><b>${kr(x.npv)}</b>/daa<small>${f === 'flate' ? 'referanse' : `${x.diff >= 0 ? '+' : ''}${kr(x.diff)} (${pst(x.diffPst)})`}</small></span>
  </div>`; }).join('')}</div>`;
}

function volumGraf(r) {
  const W = 640; const H = 200; const pad = { v: 40, h: 26, t: 10, b: 26 };
  const maks = Math.max(1, ...Object.values(r.resultat).flatMap((x) => x.volum));
  const x = (i) => pad.v + (i / 100) * (W - pad.v - pad.h); const y = (v) => H - pad.b - (v / maks) * (H - pad.t - pad.b);
  const linjer = Object.entries(HOGSTFORMER).map(([f, h]) => `<polyline fill="none" stroke="${h.farge}" stroke-width="2" points="${r.resultat[f].volum.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"><title>${esc(h.navn)}</title></polyline>`).join('');
  const yTikk = [0, 0.5, 1].map((a) => `<line x1="${pad.v}" x2="${W - pad.h}" y1="${y(maks * a)}" y2="${y(maks * a)}" stroke="currentColor" stroke-opacity=".12"/><text x="${pad.v - 6}" y="${y(maks * a) + 4}" text-anchor="end">${fmt(maks * a)}</text>`).join('');
  const xTikk = [0, 25, 50, 75, 100].map((a) => `<text x="${x(a)}" y="${H - 8}" text-anchor="middle">${a === 0 ? 'nå' : `${a} år`}</text>`).join('');
  return `<figure class="hf-graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Stående volum per dekar de neste 100 årene">${yTikk}${xTikk}${linjer}</svg>
    <figcaption>Stående volum (m³/daa) de neste 100 årene · ${Object.entries(HOGSTFORMER).map(([, h]) => `<span class="hf-leg"><i style="background:${h.farge}"></i>${esc(h.kort)}</span>`).join(' ')}</figcaption></figure>`;
}

function inngrepHtml(r) {
  return `<div class="hf-inngrep">${Object.entries(HOGSTFORMER).map(([f, h]) => `<details ${f === r.beste ? 'open' : ''}><summary><i style="background:${h.farge}"></i>${esc(h.navn)}</summary>
    <p class="hint">${esc(h.tekst)}</p>
    <table class="hf-tabell"><thead><tr><th>År</th><th>Hva</th><th class="t">m³/daa</th><th class="t">kr/daa etter skatt</th></tr></thead><tbody>
    ${r.resultat[f].flyt.filter((y) => y.aar <= 100).map((y) => `<tr><td>${y.aar === 0 ? 'Nå' : `+${y.aar}`}</td><td>${esc(y.tekst)}</td><td class="t">${y.m3 ? fmt(y.m3, 1) : ''}</td><td class="t">${fmt(y.kr)}</td></tr>`).join('')}
    </tbody></table></details>`).join('')}</div>`;
}

function folsomhetHtml(f, r) {
  const former = Object.keys(HOGSTFORMER);
  return `<table class="hf-tabell hf-folsomhet"><thead><tr><th>Endring</th>${former.map((k) => `<th class="t">${esc(HOGSTFORMER[k].kort)}</th>`).join('')}<th>Høyest</th></tr></thead><tbody>
    ${f.map((rad) => { const best = former.reduce((a, k) => (rad.verdier[k] > rad.verdier[a] ? k : a), former[0]); return `<tr><td>${esc(rad.navn)}</td>${former.map((k) => `<td class="t ${k === best ? 'hf-best' : ''}">${fmt(rad.verdier[k])}</td>`).join('')}<td>${esc(HOGSTFORMER[best].kort)}</td></tr>`; }).join('')}
  </tbody></table><p class="hint">Nåverdi etter skatt i kr/daa når én forutsetning endres. Skifter vinneren, er valget følsomt for den forutsetningen.</p>`;
}

export function aapneHogstform({ S, b, inn, endret = () => {}, nyId = (p) => p + Math.random().toString(36).slice(2, 8), melding = () => {}, visDetalj = () => {} }) {
  const d = document.createElement('dialog'); d.className = 'dialog hf-dialog';
  document.body.append(d);
  let p = sikreForutsetninger(S.hogstform || {}); d._apen = typeof window !== 'undefined' && window.innerWidth > 700;
  const tegn = () => {
    const r = sammenlign(b, inn, p); const f = folsomhet(b, inn, p); const best = r.resultat[r.beste];
    d.innerHTML = `<div class="hf-hode"><div><h3>⚖ Sammenlign hogstformer – bestand ${esc(b.nr)}</h3>
        <p class="hint">${esc({ G: 'Gran', F: 'Furu', L: 'Lauv' }[r.treslag])} bonitet ${r.h40} · ${r.alder} år · ${fmt(r.volumDaa, 1)} m³/daa · ${fmt(r.areal, 1)} daa · beste omløp ved flatehogst ${r.omlop} år (PEFC nedre grense ${r.nedre} år)</p></div>
        <button type="button" class="knapp ikon-knapp" data-hf="lukk" aria-label="Lukk">✕</button></div>
      <div class="hf-oppsummering"><b>${esc(HOGSTFORMER[r.beste].navn)}</b> gir høyest nåverdi etter skatt: <b>${kr(best.npv)}/daa</b>, ${kr(best.npvTotal)} for hele bestandet${r.beste === 'flate' ? '' : ` (${pst(best.diffPst)} mot flatehogst)`}.</div>
      ${r.varsler.map((v) => `<p class="hf-varsel">⚠ ${esc(v)}</p>`).join('')}
      ${stolperHtml(r)}
      <details class="hf-forutsetninger" ${d._apen ? 'open' : ''}><summary>Forutsetninger: ${esc(EIERTYPER[p.eiertype]?.navn || '')}, ${fmt(p.skatt)} % skatt, ${fmt(p.rente, 1)} % rente${p.prisPaaslag ? `, prispåslag ${fmt(p.prisPaaslag)} %` : ''}, kostnadspåslag ${fmt(p.kostPaaslag)} kr/m³</summary>${forutsetningerHtml(p, r)}</details>
      ${volumGraf(r)}
      <h4>Inngrep de neste 100 årene</h4>${inngrepHtml(r)}
      <h4>Følsomhetsanalyse</h4>${folsomhetHtml(f, r)}
      <div class="knapperad"><button type="button" class="knapp primar" data-hf="tiltak">Legg inn første inngrep for ${esc(HOGSTFORMER[r.beste].kort.toLowerCase())} som tiltak</button><button type="button" class="knapp" data-hf="lukk">Lukk</button></div>
      <p class="hint hf-kilde">Inspirert av kalkulatoren for lønnsomhet ved lukket hogst fra NORSKOG, Norges Skogeierforbund og Skogkurs (presentert på SKOGFORUM 2026, lanseres hos Skogkurs på nyåret). Den bruker Blingsmos tilvekstfunksjon for gran og Hoens venteverditabell. Her brukes SkogIQs egen vekstmodell og forenklede, justerbare forutsetninger. Nåverdien er summen av alle inntekter og kostnader de neste 300 årene, diskontert med kalkulasjonsrenten, i dagens kroner og etter skatt. Skogkultur dekket av skogfond er 85 % skattefri. Tallene er anslag. Lukket hogst krever stabil skog, god foryngelse og erfaren entreprenør – vurder bestandet i felt.</p>`;
    d._r = r;
  };
  const les = () => {
    const f = d.querySelector('[data-hf-form]'); if (!f) return;
    const ny = sikreForutsetninger({ ...p });
    for (const el of f.elements) {
      if (!el.name) continue;
      const v = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' && el.name !== 'forsteAar' ? el.value : el.value === '' ? null : Number(el.value);
      if (el.name.includes('.')) { const [a, c] = el.name.split('.'); if (Number.isFinite(v)) ny[a][c] = v; } else if (el.name === 'forsteAar') ny.forsteAar = el.value === '' ? null : Number(el.value); else if (v !== null && (typeof v !== 'number' || Number.isFinite(v))) ny[el.name] = v;
    }
    if (ny.eiertype !== p.eiertype) ny.skatt = EIERTYPER[ny.eiertype]?.skatt ?? ny.skatt;
    p = sikreForutsetninger(ny); S.hogstform = p; endret({ kart: false });
  };
  d.addEventListener('change', (e) => { if (!e.target.closest('[data-hf-form]')) return; const apen = d.querySelector('.hf-detaljer')?.open; const rull = d.scrollTop; d._apen = true; les(); tegn(); if (apen) d.querySelector('.hf-detaljer').open = true; d.scrollTop = rull; });
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-hf]'); if (!k) return;
    if (k.dataset.hf === 'lukk') { d.close(); return; }
    if (k.dataset.hf === 'standard') { p = sikreForutsetninger(STANDARD_HOGSTFORM); S.hogstform = p; endret({ kart: false }); tegn(); return; }
    if (k.dataset.hf === 'tiltak') {
      const r = d._r; const f = r.beste; const forste = r.resultat[f].flyt.find((y) => y.m3 > 0); if (!forste) return;
      const aar = new Date().getFullYear() + forste.aar;
      const type = f === 'flate' ? 'sluttavvirkning' : 'lukkethogst';
      const uttak = f === 'skjerm' ? r.p.skjerm.uttak / 100 : f === 'bledning' ? r.p.bledning.uttak / 100 : f === 'gruppe' ? 1 / r.p.gruppe.grupper : undefined;
      b.tiltak = b.tiltak || [];
      b.tiltak.push({ id: nyId('t'), type, aar, prioritet: 2, status: 'planlagt', ...(uttak ? { uttak } : {}), kommentar: `${HOGSTFORMER[f].navn} etter hogstformkalkulatoren: ${forste.tekst}, ca. ${fmt(forste.m3 * (b.areal || 0))} m³. Nåverdi etter skatt ${fmt(r.resultat[f].npv)} kr/daa.` });
      endret(); d.close(); visDetalj(); melding(`${HOGSTFORMER[f].navn} lagt inn som tiltak i ${aar}.`);
    }
  });
  d.addEventListener('close', () => d.remove());
  tegn(); d.showModal();
}
