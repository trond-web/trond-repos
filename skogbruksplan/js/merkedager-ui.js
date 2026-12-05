// Merkedager i appen og SkogIQ Felt (innholdet: merkedager.js). Et tydelig banner på dagen, med en dialog som
// forklarer dagen, gir råd og viser hva som gjelder skogeierens egen plan. Lukkes for resten av dagen med ✕.
import { dagensTema, lukketNokkel } from './merkedager.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IKON = { advarsel: '⚠️', info: 'ℹ️', god: '✅' };
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat modus */ } } };

export function temaDialogHtml(t) {
  return `<div class="hf-hode"><div><h3>${esc(t.ikon)} ${esc(t.tittel)} ${t.aar}</h3><p class="hint">${esc(t.bakgrunn)}</p></div>
      <button type="button" class="knapp ikon-knapp" data-tema="lukk" aria-label="Lukk">✕</button></div>
    <p class="tema-ingress">${esc(t.ingress)}</p>
    ${t.planpunkter.length ? `<h4>I din plan</h4><ul class="effekt-andre tema-plan">${t.planpunkter.map((p) => `<li class="${p.type}"><span>${IKON[p.type] || '•'}</span><span>${esc(p.tekst)}${p.nr?.length ? `<span class="tema-nr"><b>Bestand</b> <span data-ikke-oversett>${esc(p.nr.slice(0, 12).join(', '))}${p.nr.length > 12 ? ` +${p.nr.length - 12}` : ''}</span></span>` : ''}${p.bestand?.length ? ` <button type="button" class="knapp liten" data-tema="bestand" data-ider="${esc(p.bestand.join(','))}">Vis i kartet</button>` : ''}</span></li>`).join('')}</ul>` : ''}
    <h4>Slik tar du vare på skogsjorda</h4>
    <ul class="tema-raad">${t.raad.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <p class="hint">Kilder: ${t.kilder.map((k) => `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.navn)}</a>`).join(' · ')}</p>
    <div class="knapperad">${t.handling ? `<button type="button" class="knapp primar" data-tema="${esc(t.handling.id)}">${esc(t.handling.tekst)}</button>` : ''}<button type="button" class="knapp" data-tema="lukk">Lukk</button></div>`;
}

function aapneDialog(t, handlinger) {
  const d = document.createElement('dialog'); d.className = 'dialog hf-dialog tema-dialog';
  d.innerHTML = temaDialogHtml(t);
  document.body.append(d);
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-tema]'); if (!k) return;
    const h = k.dataset.tema;
    if (h === 'lukk') { d.close(); return; }
    if (h === 'bestand') { d.close(); handlinger.visBestander?.(k.dataset.ider.split(',')); return; }
    if (handlinger[h]) { d.close(); handlinger[h](); }
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}

// Viser banneret hvis det er en merkedag i dag og det ikke er lukket. hentPlan() gir planen (kan være tom).
// handlinger: { markfukt(), visBestander(ider) } – det som ikke finnes, vises ikke.
// aapne(html, rot): valgfri visning i stedet for dialogen (SkogIQ Felt bruker arket). rot får klikkhåndteringen.
export async function visTema({ hentPlan = () => null, handlinger = {}, dato = new Date(), vent = '#velkomst', aapne = null } = {}) {
  const t0 = dagensTema(dato, null); if (!t0 || ls.get(lukketNokkel(t0)) === '1' || document.querySelector('.tema-banner')) return null;
  // Velkomsten og andre dialoger først, så banneret ikke legger seg oppå dem.
  for (let i = 0; i < 40 && (document.querySelector(vent) || document.querySelector('dialog[open]')); i++) await new Promise((ok) => setTimeout(ok, 1000));
  if (document.querySelector('.tema-banner')) return null;
  const el = document.createElement('section'); el.className = 'tema-banner'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="tema-ikon" aria-hidden="true">${esc(t0.ikon)}</span>
    <div class="tema-tekst"><b>I dag er det ${esc(t0.tittel)}</b><span>${esc(t0.ingress.split('. ')[0])}.</span></div>
    <button type="button" class="knapp liten primar" data-tema="les">Les mer</button>
    <button type="button" class="tema-lukk" data-tema="skjul" aria-label="Lukk for i dag">✕</button>`;
  document.body.appendChild(el);
  const h = { ...handlinger }; if (!h.markfukt) delete h.markfukt;
  el.addEventListener('click', (e) => {
    const k = e.target.closest('[data-tema]')?.dataset.tema;
    if (k === 'skjul') { ls.set(lukketNokkel(t0), '1'); el.remove(); }
    else if (k === 'les') {
      const t = dagensTema(dato, hentPlan()); if (!h.markfukt) t.handling = null;
      if (!aapne) { aapneDialog(t, h); return; }
      const rot = aapne(temaDialogHtml(t).replace(/<button type="button" class="knapp ikon-knapp" data-tema="lukk"[^>]*>✕<\/button>/, ''));
      if (rot && !rot.dataset.temaKoblet) rot.dataset.temaKoblet = '1'; else return;
      rot.addEventListener('click', (ev) => { const b = ev.target.closest('[data-tema]'); if (!b) return; if (b.dataset.tema === 'lukk') h.lukk?.(); else if (b.dataset.tema === 'bestand') h.visBestander?.(b.dataset.ider.split(',')); else h[b.dataset.tema]?.(); });
    }
  });
  return el;
}
