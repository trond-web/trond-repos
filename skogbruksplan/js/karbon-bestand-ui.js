// Karbon per bestand i appen (logikken: karbon-bestand.js). Et kort i bestandspanelet med lager, årlig binding og
// endringen de neste 30 årene med tiltakene i planen, og en dialog med lageret år for år og sammenligning av hogstformer.
import { karbonBestand, karbonHogstformer, HORISONT_PLAN, HORISONT_HOGSTFORM } from './karbon-bestand.js';
import { TILTAKSTYPER } from './model.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 0) => (v == null || !Number.isFinite(v) ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d }));
const t = (v, d = 0) => `${fmt(v, d)} t CO₂`;
const fortegn = (v, d = 0) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${fmt(Math.abs(v), d)}`;
const tiltaksnavn = (type) => TILTAKSTYPER[type]?.navn || type;

// Kortet i bestandspanelet.
export function karbonKortHtml(S, b, { iAar = new Date().getFullYear() } = {}) {
  let k; try { k = karbonBestand(S, b, { iAar }); } catch { return ''; }
  if (!k) return '';
  const hogst = k.tiltak.length;
  const effekt = hogst ? `Tiltakene i planen tar ut ${t(k.sumUttak)} i perioden. Om ${k.horisont} år står det ${t(k.slutt.plan)} i bestandet, ${fmt(Math.abs(k.tiltakEffekt))} t ${k.tiltakEffekt < 0 ? 'mindre' : 'mer'} enn uten tiltak.`
    : `Ingen hogst er planlagt de neste ${k.horisont} årene. Om ${k.horisont} år står det ${t(k.slutt.plan)} i bestandet (${fortegn(k.endring.plan)} t).`;
  return `<div class="hf-kort kb-kort">
    <div class="hf-kort-topp"><b>🌍 Karbon</b><span class="hint">levende biomasse over og under bakken</span></div>
    <div class="kb-tall">
      <div><b>${t(k.lagerNaa)}</b><span>lagret nå (${fmt(k.lagerDaa, 1)} t/daa)</span></div>
      <div><b>${t(k.bindingNaa, 1)}/år</b><span>binding nå (${fmt(k.bindingDaa, 2)} t/daa)</span></div>
      <div><b>${fortegn(k.netto10, 1)} t/år</b><span>netto endring neste 10 år med tiltakene</span></div>
    </div>
    <p>${effekt}</p>
    <button type="button" class="knapp liten" data-handling="karbon-bestand">Karbon med tiltak og hogstform</button>
  </div>`;
}

// Linjediagram: flere serier (t CO₂) over år.
function graf(serier, { aar0 = 0, etikett = (i) => (i === 0 ? 'nå' : `${i} år`), tikk, tittel }) {
  const W = 640; const H = 210; const pad = { v: 52, h: 26, t: 10, b: 26 };
  const n = Math.max(...serier.map((s) => s.verdier.length)) - 1;
  const maks = Math.max(1, ...serier.flatMap((s) => s.verdier));
  const x = (i) => pad.v + (i / Math.max(1, n)) * (W - pad.v - pad.h); const y = (v) => H - pad.b - (v / maks) * (H - pad.t - pad.b);
  const linjer = serier.map((s) => `<polyline fill="none" stroke="${s.farge}" stroke-width="${s.tykk ? 3 : 2}"${s.stiplet ? ' stroke-dasharray="5 4"' : ''} points="${s.verdier.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"><title>${esc(s.navn)}</title></polyline>`).join('');
  const yTikk = [0, 0.5, 1].map((a) => `<line x1="${pad.v}" x2="${W - pad.h}" y1="${y(maks * a)}" y2="${y(maks * a)}" stroke="currentColor" stroke-opacity=".12"/><text x="${pad.v - 6}" y="${y(maks * a) + 4}" text-anchor="end">${fmt(maks * a)}</text>`).join('');
  const xTikk = (tikk || [0, Math.round(n / 2), n]).map((i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(etikett(i, aar0))}</text>`).join('');
  return `<figure class="hf-graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tittel)}">${yTikk}${xTikk}${linjer}</svg>
    <figcaption>${esc(tittel)} · ${serier.map((s) => `<span class="hf-leg"><i style="background:${s.farge}"></i>${esc(s.navn)}</span>`).join(' ')}</figcaption></figure>`;
}

function planHtml(k) {
  const tikk = [0, 10, 20, 30].filter((i) => i <= k.horisont);
  return `<h4>De neste ${k.horisont} årene med tiltakene i planen</h4>
    <div class="kb-tall">
      <div><b>${t(k.lagerNaa)}</b><span>lagret nå</span></div>
      <div><b>${t(k.sumBinding)}</b><span>bundet i perioden (tilvekst)</span></div>
      <div><b>${t(k.sumUttak)}</b><span>tatt ut ved hogst (${fmt(k.sumUttakM3)} m³)</span></div>
      <div><b>${t(k.slutt.plan)}</b><span>lagret om ${k.horisont} år (${fortegn(k.endring.plan)} t)</span></div>
      <div><b>${t(k.slutt.uten)}</b><span>om ${k.horisont} år uten tiltak (${fortegn(k.endring.uten)} t)</span></div>
    </div>
    ${graf([{ navn: 'Med tiltakene i planen', verdier: k.plan.lager, farge: '#0ca30c', tykk: true }, { navn: 'Uten tiltak', verdier: k.uten.lager, farge: '#6b7280', stiplet: true }],
    { aar0: k.iAar, etikett: (i, a0) => String(a0 + i), tikk, tittel: 'Karbonlager i bestandet (t CO₂)' })}
    ${k.tiltak.length ? `<div class="kb-rull"><table class="hf-tabell"><thead><tr><th>År</th><th>Tiltak</th><th class="t">Uttak m³</th><th class="t">Uttak t CO₂</th><th class="t">Andel av lageret</th></tr></thead><tbody>
      ${k.tiltak.map((x) => `<tr><td>${x.aar}</td><td>${esc(tiltaksnavn(x.type))}</td><td class="t">${fmt(x.uttakM3)}</td><td class="t">${fmt(x.uttakT)}</td><td class="t">${x.lagerFor ? fmt((x.uttakT / x.lagerFor) * 100) : '–'} %</td></tr>`).join('')}
    </tbody></table></div>` : `<p class="hint">Ingen hogst er planlagt de neste ${k.horisont} årene. Legg inn tiltak i bestandet for å se hvordan de endrer lageret.</p>`}
    <p class="hint">Uttaket er karbonet i tømmeret som tas ut av skogen. Det blir ikke utslipp med en gang: en del lagres videre i trelast og andre treprodukter, resten går til papir og energi. Etter hogst binder ny skog karbonet igjen.</p>`;
}

function hogstformHtml(h) {
  if (!h) return '<h4>Hogstformer</h4><p class="hint">Hogstformene sammenlignes bare for gran- og furubestand. Modellen er laget for barskog.</p>';
  const rekke = [...h.rangert, 'fri']; const ref = h.former.flate.snitt;
  const maks = Math.max(1, ...rekke.map((f) => h.former[f].snitt));
  const tikk = [0, 25, 50, 75, 100].filter((i) => i <= h.horisont);
  return `<h4>Hogstformer over ${h.horisont} år</h4>
    <p>Når hogstformer sammenlignes, er gjennomsnittlig lager over lang tid det riktige målet, fordi karbonet går ut og inn av skogen i hvert omløp.
      <b>${esc(h.former[h.mestKarbon].navn)}</b> holder mest karbon i skogen i snitt: ${t(h.former[h.mestKarbon].snitt)}${h.mestKarbon === 'flate' ? '' : `, ${fmt(h.former[h.mestKarbon].snitt - ref)} t mer enn flatehogst`}.</p>
    <div class="hf-stolper">${rekke.map((f) => { const x = h.former[f]; return `<div class="hf-stolpe ${f === h.mestKarbon ? 'beste' : ''}">
      <span class="hf-navn">${esc(x.navn)}${f === h.mestKarbon ? ' <span class="hf-merke">Mest karbon</span>' : ''}</span>
      <span class="hf-bar"><i style="width:${Math.max(0, (x.snitt / maks) * 100)}%;background:${x.farge}"></i></span>
      <span class="hf-tall"><b>${t(x.snitt)}</b> i snitt<small>${f === 'flate' ? 'referanse' : `${fortegn(x.diff)} t mot flatehogst`}</small></span></div>`; }).join('')}</div>
    <div class="kb-rull"><table class="hf-tabell"><thead><tr><th>Hogstform</th><th class="t">Snitt lager</th><th class="t">Laveste lager</th><th class="t">Om 30 år</th><th class="t">Hogd tømmer</th><th class="t">CO₂ i tømmeret</th><th class="t">Nåverdi kr/daa</th></tr></thead><tbody>
      ${rekke.map((f) => { const x = h.former[f]; return `<tr><td><i class="kb-prikk" style="background:${x.farge}"></i>${esc(x.kort)}</td><td class="t">${fmt(x.snitt)}</td><td class="t">${fmt(x.laveste)}</td><td class="t">${fmt(x.om30)}</td><td class="t">${fmt(x.hogdM3)} m³</td><td class="t">${fmt(x.hogdT)}</td><td class="t">${x.npv == null ? '–' : fmt(x.npv)}</td></tr>`; }).join('')}
    </tbody></table></div>
    ${graf(rekke.map((f) => ({ navn: h.former[f].kort, verdier: h.former[f].lager, farge: h.former[f].farge, stiplet: f === 'fri' })), { tikk, tittel: `Karbonlager (t CO₂) de neste ${h.horisont} årene` })}
    <p class="hint">Hogstformene bruker forutsetningene fra hogstformkalkulatoren («Sammenlign hogstformer»), og nåverdien er etter skatt derfra. Mer karbon i skogen gir ofte mindre tømmer og lavere nåverdi. Tabellen viser begge, så du kan se hva karbonet koster. «Ingen hogst» har ingen naturlig avgang i modellen, og overvurderer derfor lageret i gammel skog.</p>`;
}

export function aapneKarbonBestand({ S, b, iAar = new Date().getFullYear() }) {
  const k = karbonBestand(S, b, { iAar, horisont: HORISONT_PLAN }); if (!k) return;
  let h = null; try { h = karbonHogstformer(S, b, { iAar, horisont: HORISONT_HOGSTFORM }); } catch { h = null; }
  const d = document.createElement('dialog'); d.className = 'dialog hf-dialog kb-dialog';
  d.innerHTML = `<div class="hf-hode"><div><h3>🌍 Karbon – bestand ${esc(b.nr)}</h3>
      <p class="hint">${esc({ G: 'Gran', F: 'Furu', L: 'Lauv' }[b.treslag] || '')} · ${fmt(b.areal, 1)} daa · ${fmt(k.faktor, 2)} t CO₂ per m³ stående volum (inkl. greiner, bar og røtter)</p></div>
      <button type="button" class="knapp ikon-knapp" data-kb="lukk" aria-label="Lukk">✕</button></div>
    ${planHtml(k)}
    ${hogstformHtml(h)}
    <p class="hint hf-kilde">Lageret er levende biomasse over og under bakken. Det regnes fra stående volum med IPCC-densitet per treslag, 50 % karbon i tørrstoffet og 44/12 t CO₂ per t C, og er det samme som i Karbonkreditter-fanen. Dødt trevirke, jord og treprodukter er holdt utenfor. Vekstmodellen er den samme som i tiltaksplanen. Tallene er anslag og ikke en verifisert karbonberegning.</p>
    <div class="knapperad"><button type="button" class="knapp" data-kb="lukk">Lukk</button></div>`;
  document.body.append(d);
  d.addEventListener('click', (e) => { if (e.target.closest('[data-kb="lukk"]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}
