// Tømmersalg (beta) i appen (logikken: tommerraad.js). Et kort i bestandspanelet med forventet netto og hvilken
// kjøper som trolig gir best pris, og en dialog med rangering, hva modellen har lært om kjøperne, og skjema for å
// registrere virkesoppgjør, kontrakter og tilbud (lagres i planen: S.tommeroppgjor).
import { anbefaling, kjoperProfil, registreringer, rensOppgjor, sjekkOppgjor, nyttOppgjor, terrengTekst, KILDER, SALGSFORMER, SIKKERHET, GRUPPER } from './tommerraad.js';
import { KJOPERE } from './tommerkjoper.js';
import { SORTIMENT } from './tommer-felles.js';
import { TILTAKSTYPER, HOGSTTYPER } from './model.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 0) => (v == null || !Number.isFinite(v) ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d }));
const kr = (v) => `${fmt(v)} kr`;
const avv = (v) => (v == null || !Number.isFinite(v) ? '–' : `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))} kr/m³`);
const hogstNavn = (t) => TILTAKSTYPER[t]?.navn || t;
const SORT_NAVN = Object.fromEntries(SORTIMENT.map((s) => [s.id, s.navn]));
const RAAD_IKON = { tydelig: '✅', usikker: 'ℹ️', ingen: '💡' };

// Kortet i bestandspanelet.
export function tommerraadKortHtml(S, b, { inn, iAar = new Date().getFullYear() } = {}) {
  let a; try { a = anbefaling(S, b, { inn, iAar }); } catch { return ''; }
  if (!a) return '';
  const naar = a.salg.planlagt ? `${hogstNavn(a.salg.hogst).toLowerCase()} ${a.salg.aar}` : 'stående volum';
  return `<div class="hf-kort tr-kort">
    <div class="hf-kort-topp"><b>💰 Tømmersalg <span class="tr-beta">beta</span></b><span class="hint">${esc(naar)}</span></div>
    <div class="kb-tall">
      <div><b>${kr(a.ref.netto)}</b><span>forventet netto etter drift (${fmt(a.ref.perM3)} kr/m³, ${fmt(a.salg.m3)} m³)</span></div>
      <div><b>${a.best && a.type !== 'ingen' ? `<span data-ikke-oversett>${esc(a.best.navn)}</span>` : 'Innhent tilbud'}</b><span>${a.best && a.type !== 'ingen' ? `trolig best netto · treffsikkerhet ${esc(SIKKERHET[a.best.sikkerhet].toLowerCase())}` : 'ingen oppgjør å lære av ennå'}</span></div>
    </div>
    <p>${esc(a.raad)}</p>
    <button type="button" class="knapp liten" data-handling="tommerraad">Råd om kjøper og registrer oppgjør</button>
  </div>`;
}

function rangeringHtml(a) {
  const med = a.rader.filter((r) => r.relevant); const uten = a.rader.filter((r) => !r.relevant);
  return `<h4>Kjøpere for dette bestandet</h4>
    ${med.length ? `<div class="kb-rull"><table class="hf-tabell tr-tabell"><thead><tr><th>Kjøper</th><th class="t">Netto kr/m³</th><th class="t">Netto totalt</th><th class="t">Mot planen</th><th class="t">Grunnlag</th><th>Treffsikkerhet</th></tr></thead><tbody>
      ${med.map((r, i) => `<tr${i === 0 && a.type !== 'ingen' ? ' class="tr-best"' : ''}><td data-ikke-oversett>${esc(r.navn)}</td><td class="t">${fmt(r.perM3)}</td><td class="t">${kr(r.netto)}</td><td class="t">${avv(r.avvik)}</td><td class="t">${r.antall}</td><td>${esc(SIKKERHET[r.sikkerhet])}</td></tr>`).join('')}
    </tbody></table></div>` : ''}
    ${uten.length ? `<p class="hint">Uten data som ligner dette bestandet (regnet med snittet, ${avv(a.mu)} mot planen): ${esc(uten.map((r) => r.navn).join(', '))}.</p>` : ''}`;
}

function profilHtml(S, inn, iAar) {
  const p = kjoperProfil(S, { inn, iAar }); if (!p.length) return '';
  return `<h4>Hva modellen har lært om kjøperne</h4>
    <p class="hint">Netto per m³ mot planens referanse for samme sortiment, hogstform og terreng. Pluss betyr bedre enn planen regner med. Antall registreringer i parentes.</p>
    <div class="kb-rull"><table class="hf-tabell"><thead><tr><th>Kjøper</th><th class="t">Alle</th>${GRUPPER.map((g) => `<th class="t">${esc(g.navn)}</th>`).join('')}</tr></thead><tbody>
      ${p.map((r) => `<tr><td data-ikke-oversett>${esc(r.navn)}</td><td class="t">${avv(r.alle.avvik)} <span class="hint">(${r.antall})</span></td>${GRUPPER.map((g) => `<td class="t">${r.grupper[g.id] ? `${avv(r.grupper[g.id].avvik)} <span class="hint">(${r.grupper[g.id].n})</span>` : '–'}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}

function listeHtml(S, inn, iAar) {
  const reg = registreringer(S, { inn, iAar }); const ugyldige = (S.tommeroppgjor || []).filter((o) => !reg.some((r) => r.id === o.id));
  if (!reg.length && !ugyldige.length) return '';
  const rad = (o) => `<li><span><b data-ikke-oversett>${esc(o.kjoper)}</b> · ${esc(KILDER[o.kilde]?.navn || o.kilde)} ${esc(o.dato)}${o.bestandNr ? ` · bestand <span data-ikke-oversett>${esc(o.bestandNr)}</span>` : ''} · ${esc(hogstNavn(o.hogst).toLowerCase())}<br><span class="hint">${fmt(o.v?.m3)} m³ · netto ${o.v ? `${fmt(o.v.perM3)} kr/m³ (${avv(o.v.avvik)} mot planen)` : 'kan ikke regnes'} · ${esc(terrengTekst(o.terreng))}${o.fraDeling ? ' · fra Del med tømmerkjøper' : ''}</span></span>
    ${o.fraDeling ? '' : `<button type="button" class="knapp liten fare" data-tr="slett" data-id="${esc(o.id)}" aria-label="Slett">Slett</button>`}</li>`;
  return `<h4>Registrert (${reg.length + ugyldige.length})</h4><ul class="tr-liste">${[...reg].sort((x, y) => y.dato.localeCompare(x.dato)).map(rad).join('')}${ugyldige.map(rad).join('')}</ul>`;
}

function skjemaHtml(S, b) {
  const o = nyttOppgjor(S, b); const ider = SORTIMENT.map((s) => s.id);
  return `<details class="tr-ny"${(S.tommeroppgjor || []).length ? '' : ' open'}><summary><b>+ Registrer virkesoppgjør, kontrakt eller tilbud</b></summary>
    <form class="tr-skjema" data-tr-skjema>
      <datalist id="tr-kjopere">${KJOPERE.map((k) => `<option value="${esc(k)}">`).join('')}</datalist>
      <div class="tr-rad">
        <label>Kjøper<input name="kjoper" list="tr-kjopere" required maxlength="80" autocomplete="off"></label>
        <label>Type<select name="kilde">${Object.entries(KILDER).map(([k, v]) => `<option value="${k}">${esc(v.navn)}</option>`).join('')}</select></label>
        <label>Dato<input name="dato" type="date" value="${esc(o.dato)}"></label>
      </div>
      <div class="tr-rad">
        <label>Bestand<select name="bestandId"><option value="">Ikke knyttet til bestand</option>${(S.bestand || []).map((x) => `<option value="${esc(x.id)}"${x.id === b?.id ? ' selected' : ''}>${esc(x.nr)}${x.teig ? ` (${esc(x.teig)})` : ''}</option>`).join('')}</select></label>
        <label>Hogstform<select name="hogst">${HOGSTTYPER.map((h) => `<option value="${h}"${h === o.hogst ? ' selected' : ''}>${esc(hogstNavn(h))}</option>`).join('')}</select></label>
        <label>Salgsform<select name="salgsform">${Object.entries(SALGSFORMER).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      </div>
      <div class="kb-rull"><table class="hf-tabell tr-sort"><thead><tr><th>Sortiment</th><th>m³</th><th>Pris kr/m³</th></tr></thead><tbody>
        ${ider.map((id) => `<tr><td>${esc(SORT_NAVN[id])}</td><td><input name="m3-${id}" type="number" min="0" step="0.1" inputmode="decimal"></td><td><input name="pris-${id}" type="number" min="0" step="1" inputmode="decimal"></td></tr>`).join('')}
      </tbody></table></div>
      <div class="tr-rad">
        <label>Driftskostnad kr/m³ <span class="hint">(leveransevirke)</span><input name="drift" type="number" min="0" step="1" inputmode="decimal"></label>
        <label class="tr-bred">Merknad<input name="merknad" maxlength="500" placeholder="F.eks. kvalitet, tillegg, sertifisering"></label>
      </div>
      <p class="hint">Fra virkesoppgjøret: innmålt volum og pris per sortiment, og hogst- og kjørekostnaden. Tillegg og trekk kan legges inn i prisen. Treslag og terreng hentes fra bestandet.</p>
      <p class="tr-feil" role="alert" hidden></p>
      <div class="knapperad"><button type="submit" class="knapp primar">Lagre</button></div>
    </form></details>`;
}

function innhold(S, b, inn, iAar) {
  const a = anbefaling(S, b, { inn, iAar });
  const s = a?.salg;
  return `<div class="hf-hode"><div><h3>💰 Tømmersalg – bestand <span data-ikke-oversett>${esc(b.nr)}</span> <span class="tr-beta">beta</span></h3>
      <p class="hint">${s ? `${esc(s.planlagt ? `${hogstNavn(s.hogst)} ${s.aar}` : 'Stående volum')} · ${fmt(s.m3)} m³ · ${esc(Object.entries(s.sortiment).map(([k, v]) => `${SORT_NAVN[k]} ${fmt(v)} m³`).join(' · '))} · ${esc(terrengTekst(s.terreng))}` : 'Ikke noe volum å selge i bestandet.'}</p></div>
      <button type="button" class="knapp ikon-knapp" data-tr="lukk" aria-label="Lukk">✕</button></div>
    ${a ? `<div class="tr-raad tr-${a.type}"><span aria-hidden="true">${RAAD_IKON[a.type]}</span><p>${esc(a.raad)}</p></div>
      <p class="hint">Planen regner med ${kr(a.ref.netto)} netto (${fmt(a.ref.perM3)} kr/m³): brutto ${kr(a.ref.brutto)} minus drift ${kr(a.ref.drift)}, med prisene og driftskostnadene i innstillingene og tillegg for bratt og vått terreng.</p>
      ${rangeringHtml(a)}` : ''}
    ${profilHtml(S, inn, iAar)}
    ${listeHtml(S, inn, iAar)}
    ${skjemaHtml(S, b)}
    <p class="hint hf-kilde">Beta. Rådet bygger bare på oppgjørene, kontraktene og tilbudene i denne planen. Hver registrering sammenlignes med det planen ville regnet for samme sortiment, hogstform og terreng. Like og ferske registreringer teller mest (et oppgjør teller halvparten etter to år, et tilbud halvparten av et oppgjør), og kjøpere med lite data trekkes mot snittet. Rådet erstatter ikke tilbud: priser endrer seg, og kvalitet, tillegg og avtalevilkår betyr mye. Registreringene lagres i planen og deles ikke med andre.</p>
    <div class="knapperad"><button type="button" class="knapp" data-tr="lukk">Lukk</button></div>`;
}

const tallFra = (f, n) => { const v = f.get(n); return v === '' || v == null ? null : Number(String(v).replace(',', '.')); };

export function aapneTommerraad({ S, b, inn, iAar = new Date().getFullYear(), endret = () => {}, melding = () => {} }) {
  const d = document.createElement('dialog'); d.className = 'dialog hf-dialog tr-dialog';
  const tegn = () => { const apen = d.querySelector('.tr-ny')?.open; d.innerHTML = innhold(S, b, inn, iAar); if (apen != null) d.querySelector('.tr-ny').open = apen; };
  tegn(); document.body.append(d);
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-tr]'); if (!k) return;
    if (k.dataset.tr === 'lukk') d.close();
    else if (k.dataset.tr === 'slett') {
      if (!confirm('Slette registreringen?')) return;
      S.tommeroppgjor = (S.tommeroppgjor || []).filter((o) => o.id !== k.dataset.id); endret(); tegn();
    }
  });
  d.addEventListener('submit', (e) => {
    const skjema = e.target.closest('[data-tr-skjema]'); if (!skjema) return; e.preventDefault();
    const f = new FormData(skjema); const best = (S.bestand || []).find((x) => x.id === f.get('bestandId')) || null;
    const sortiment = {}; for (const { id } of SORTIMENT) { const m3 = tallFra(f, `m3-${id}`); if (m3) sortiment[id] = { m3, pris: tallFra(f, `pris-${id}`) }; }
    const o = rensOppgjor({ ...nyttOppgjor(S, best), kjoper: f.get('kjoper'), kilde: f.get('kilde'), dato: f.get('dato'), hogst: f.get('hogst'), salgsform: f.get('salgsform'), sortiment, drift: tallFra(f, 'drift'), merknad: f.get('merknad'), ...(best ? {} : { treslag: undefined }) });
    const feil = sjekkOppgjor(o); const fe = skjema.querySelector('.tr-feil');
    if (feil) { fe.textContent = feil; fe.hidden = false; return; }
    if (!Array.isArray(S.tommeroppgjor)) S.tommeroppgjor = [];
    S.tommeroppgjor.push(o); endret(); melding(`${KILDER[o.kilde].navn} fra ${o.kjoper} er lagret.`);
    tegn(); const ny = d.querySelector('.tr-ny'); if (ny) ny.open = false;
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}
