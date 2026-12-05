// Tømmersalg (beta) i appen (logikken: tommerraad.js). Et kort i bestandspanelet med forventet netto og hvilken
// kjøper som trolig gir best pris, og en dialog med rangering, hva modellen har lært om kjøperne, og skjema for å
// registrere virkesoppgjør, kontrakter og tilbud (lagres i planen: S.tommeroppgjor). Med samtykke deles oppgjørene
// anonymt i felles læring (tommerpriser.js på serveren), og rådet bruker den sammenstilte statistikken.
import { anbefaling, kjoperProfil, registreringer, rensOppgjor, sjekkOppgjor, nyttOppgjor, terrengTekst, bidragFra, landsdelFor, fellesIndeks, KILDER, SALGSFORMER, SIKKERHET, GRUPPER, LANDSDELER } from './tommerraad.js';
import { API } from './plan-synk.js';
import { lagLeser, lesHtml, kobleLes } from './oppgjor-les-ui.js';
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

// ---------- felles læring ----------
export const SAMTYKKE_VERSJON = '1';
export const SAMTYKKE_TEKST = 'Jeg samtykker til at virkesoppgjørene og kontraktene mine med kjente tømmerkjøpere deles anonymt i SkogIQ sin felles læring. Det som lagres, er kjøperen, kvartal, landsdel, treslag- og hogstgruppe, terrengklasse, avrundet volum og hvor mye netto per m³ lå over eller under SkogIQ sin referanse. Prisene, eiendommen og bestandene lagres ikke. Andre ser bare sammenstilt statistikk med minst 5 skogeiere bak hvert tall. Jeg kan trekke samtykket når som helst, og da slettes alt jeg har delt.';
const LS_FELLES = 'skogiq-tommerpriser';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat modus */ } } };
let felles = null; let fellesIdx = null;
const settFelles = (d) => { felles = d; fellesIdx = fellesIndeks(d); };
try { const x = JSON.parse(ls.get(LS_FELLES) || 'null'); if (x?.data) settFelles(x.data); } catch { /* ugyldig */ }
async function kall(sti, { metode = 'GET', kropp } = {}) {
  let r; try { r = await fetch(`${API}${sti}`, { method: metode, headers: kropp ? { 'Content-Type': 'application/json' } : {}, body: kropp ? JSON.stringify(kropp) : undefined, cache: 'no-store' }); } catch { throw new Error('Ingen kontakt med SkogIQ-serveren. Sjekk nettet.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.feil || `Serveren svarte ${r.status}`); return d;
}
// Henter den sammenstilte statistikken (høyst hver 6. time). Gir true når den er ny.
export async function lastFelles({ tving = false } = {}) {
  try { const x = JSON.parse(ls.get(LS_FELLES) || 'null'); if (!tving && x?.tid && Date.now() - x.tid < 6 * 3600e3) return false; } catch { /* hent */ }
  try { const d = await kall('/api/tommerpriser'); ls.set(LS_FELLES, JSON.stringify({ tid: Date.now(), data: d })); const ny = JSON.stringify(d.celler) !== JSON.stringify(felles?.celler); settFelles(d); return ny; } catch { return false; }
}
// Sender planens oppgjør når brukeren har samtykket (erstatter det som er delt fra planen før).
export async function delOppgjor(S, { samtykke = false } = {}) {
  return kall('/api/tommerpriser/mine', { metode: 'PUT', kropp: { ...(samtykke ? { samtykke: SAMTYKKE_VERSJON } : {}), planId: S.planId || 'plan', landsdel: landsdelFor(S), bidrag: bidragFra(S) } });
}

// Kortet i bestandspanelet.
export function tommerraadKortHtml(S, b, { inn, iAar = new Date().getFullYear() } = {}) {
  let a; try { a = anbefaling(S, b, { inn, iAar, felles: fellesIdx }); } catch { return ''; }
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
      ${med.map((r, i) => `<tr${i === 0 && a.type !== 'ingen' ? ' class="tr-best"' : ''}><td data-ikke-oversett>${esc(r.navn)}</td><td class="t">${fmt(r.perM3)}</td><td class="t">${kr(r.netto)}</td><td class="t">${avv(r.avvik)}</td><td class="t">${r.antall}${r.felles ? ` + <span title="skogeiere i felles data">${esc(r.felles.bidrag)}</span>` : ''}</td><td>${esc(SIKKERHET[r.sikkerhet])}</td></tr>`).join('')}
    </tbody></table></div>` : ''}
    ${a.fellesBrukt ? '<p class="hint">Grunnlag: egne registreringer + antall skogeiere i felles data.</p>' : ''}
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

function fellesHtml(S, status) {
  const egne = bidragFra(S).length; const ld = LANDSDELER[landsdelFor(S)];
  const stat = felles ? (felles.publisert ? (felles.celler?.length ? `Felles data finnes for ${new Set(felles.celler.map((c) => c.kjoper)).size} kjøpere.` : 'Ingen kjøpere har nok felles data ennå. Hvert tall krever minst 5 skogeiere.') : 'Felles statistikk er ikke publisert ennå. Bidrag samles inn med samtykke og vises når nok skogeiere har delt.') : '';
  let inn;
  if (status === null) inn = '<p class="hint">Henter status …</p>';
  else if (status?.feil) inn = `<p class="hint">Felles læring krever innlogging og kontakt med serveren.</p>`;
  else if (status?.samtykke) inn = `<p>Du deler ${fmt(status.antall)} oppgjør anonymt. Nye og slettede oppgjør oppdateres automatisk.</p>
      <div class="knapperad"><button type="button" class="knapp liten" data-tr="del-na">Oppdater nå</button><button type="button" class="knapp liten fare" data-tr="trekk">Trekk samtykket og slett det jeg har delt</button></div>`;
  else inn = `<p>Del oppgjørene dine anonymt, så får alle skogeiere et tydeligere råd om hvilken kjøper som gir best netto. ${egne ? `Du har ${egne} oppgjør eller kontrakter med kjente kjøpere som kan deles.` : 'Bare virkesoppgjør og kontrakter med kjente kjøperorganisasjoner deles.'}</p>
      <ul class="tr-vern"><li>Prisene, eiendommen og bestandene deles ikke, bare hvor mye bedre eller dårligere enn referansen oppgjøret var.</li><li>Andre ser bare forskjellen mellom kjøpere, med minst 5 skogeiere bak hvert tall og bare fra avsluttede kvartaler.</li><li>Tømmerkjøperne får ikke tallene.</li><li>Du kan trekke samtykket når som helst, og da slettes alt du har delt.</li></ul>
      <div class="knapperad"><button type="button" class="knapp liten primar" data-tr="samtykke">Del mine oppgjør anonymt …</button></div>`;
  return `<section class="tr-felles"><h4>🤝 Felles læring <span class="hint">(valgfritt)</span></h4>${inn}<p class="hint">${esc(stat)}${ld ? ` Din landsdel: ${esc(ld)}.` : ''}</p></section>`;
}

function innhold(S, b, inn, iAar, status, leser) {
  const a = anbefaling(S, b, { inn, iAar, felles: fellesIdx });
  const s = a?.salg;
  return `<div class="hf-hode"><div><h3>💰 Tømmersalg – bestand <span data-ikke-oversett>${esc(b.nr)}</span> <span class="tr-beta">beta</span></h3>
      <p class="hint">${s ? `${esc(s.planlagt ? `${hogstNavn(s.hogst)} ${s.aar}` : 'Stående volum')} · ${fmt(s.m3)} m³ · ${esc(Object.entries(s.sortiment).map(([k, v]) => `${SORT_NAVN[k]} ${fmt(v)} m³`).join(' · '))} · ${esc(terrengTekst(s.terreng))}` : 'Ikke noe volum å selge i bestandet.'}</p></div>
      <button type="button" class="knapp ikon-knapp" data-tr="lukk" aria-label="Lukk">✕</button></div>
    ${a ? `<div class="tr-raad tr-${a.type}"><span aria-hidden="true">${RAAD_IKON[a.type]}</span><p>${esc(a.raad)}</p></div>
      <p class="hint">Planen regner med ${kr(a.ref.netto)} netto (${fmt(a.ref.perM3)} kr/m³): brutto ${kr(a.ref.brutto)} minus drift ${kr(a.ref.drift)}, med prisene og driftskostnadene i innstillingene og tillegg for bratt og vått terreng.</p>
      ${rangeringHtml(a)}` : ''}
    ${profilHtml(S, inn, iAar)}
    ${listeHtml(S, inn, iAar)}
    ${leser ? lesHtml(leser, S) : ''}
    ${skjemaHtml(S, b)}
    ${fellesHtml(S, status)}
    <p class="hint hf-kilde">Beta. Rådet bygger på oppgjørene, kontraktene og tilbudene i denne planen, og på felles data fra andre skogeiere når den finnes. Hver registrering sammenlignes med det planen ville regnet for samme sortiment, hogstform og terreng. Like og ferske registreringer teller mest (et oppgjør teller halvparten etter to år, et tilbud halvparten av et oppgjør), og kjøpere med lite data trekkes mot snittet. Rådet erstatter ikke tilbud: priser endrer seg, og kvalitet, tillegg og avtalevilkår betyr mye. Registreringene lagres i planen og deles bare hvis du samtykker til felles læring.</p>
    <div class="knapperad"><button type="button" class="knapp" data-tr="lukk">Lukk</button></div>`;
}

const tallFra = (f, n) => { const v = f.get(n); return v === '' || v == null ? null : Number(String(v).replace(',', '.')); };

export function aapneTommerraad({ S, b, inn, iAar = new Date().getFullYear(), endret = () => {}, melding = () => {} }) {
  const d = document.createElement('dialog'); d.className = 'dialog hf-dialog tr-dialog';
  let status = null;
  // PDF-lesing: tegnes på nytt etter hver fil. Fokus og markør i feltet brukeren skriver i, beholdes.
  const leser = lagLeser({ S: () => S, varsle: () => { if (d.isConnected) tegn(); } });
  const tegn = () => {
    const apen = d.querySelector('.tr-ny')?.open; const rull = d.scrollTop;
    const a = document.activeElement; const fokus = a && d.contains(a) && a.dataset?.felt && a.closest('[data-pdf]') ? { kort: a.closest('[data-pdf]').dataset.pdf, felt: a.dataset.felt, pos: (() => { try { return a.selectionStart; } catch { return null; } })() } : null;
    d.innerHTML = innhold(S, b, inn, iAar, status, leser); if (apen != null) d.querySelector('.tr-ny').open = apen; d.scrollTop = rull;
    if (fokus) { const el = d.querySelector(`[data-pdf="${fokus.kort}"] [data-felt="${fokus.felt}"]`); if (el) { el.focus(); try { if (fokus.pos != null) el.setSelectionRange(fokus.pos, fokus.pos); } catch { /* ikke tekstfelt */ } } }
  };
  tegn(); document.body.append(d);
  // Samtykkestatus og fersk statistikk fra serveren.
  kall('/api/tommerpriser/mine').then((x) => { status = x; }, (e) => { status = { feil: e.message }; }).then(async () => { await lastFelles(); if (d.isConnected) tegn(); });
  // Når brukeren deler: send planens oppgjør på nytt etter hver endring.
  const synk = async () => { if (!status?.samtykke) return; try { const r = await delOppgjor(S); status = { ...status, antall: r.antall }; if (d.isConnected) tegn(); } catch (e) { melding(`Oppgjørene ble ikke delt: ${e.message}`); } };
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-tr]'); if (!k) return;
    if (k.dataset.tr === 'lukk') d.close();
    else if (k.dataset.tr === 'slett') {
      if (!confirm('Slette registreringen?')) return;
      S.tommeroppgjor = (S.tommeroppgjor || []).filter((o) => o.id !== k.dataset.id); endret(); tegn(); synk();
    } else if (k.dataset.tr === 'samtykke') {
      if (!confirm(`${SAMTYKKE_TEKST}\n\nVil du dele oppgjørene dine?`)) return;
      delOppgjor(S, { samtykke: true }).then((r) => { status = { samtykke: { versjon: SAMTYKKE_VERSJON }, antall: r.antall }; melding(`Takk! ${r.delt} oppgjør er delt anonymt.${r.avvist ? ` ${r.avvist} kunne ikke brukes.` : ''}`); tegn(); }, (e) => melding(e.message));
    } else if (k.dataset.tr === 'del-na') synk().then(() => melding('Oppgjørene er oppdatert.'));
    else if (k.dataset.tr === 'trekk') {
      if (!confirm('Trekke samtykket? Alt du har delt i felles læring slettes fra serveren. Registreringene i planen beholdes.')) return;
      kall('/api/tommerpriser/mine', { metode: 'DELETE' }).then(() => { status = { samtykke: null, antall: 0 }; melding('Samtykket er trukket, og det du har delt er slettet.'); tegn(); }, (e) => melding(e.message));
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
    tegn(); synk(); const ny = d.querySelector('.tr-ny'); if (ny) ny.open = false;
  });
  kobleLes(d, leser, { S: () => S, tegn, melding, lagre: (liste) => { if (!Array.isArray(S.tommeroppgjor)) S.tommeroppgjor = []; S.tommeroppgjor.push(...liste); endret(); synk(); } });
  d.addEventListener('close', () => { leser.tom(); d.remove(); }); // filinnholdet forkastes
  d.showModal();
}
