// Tiltaksbøtte i Tiltak › Tiltaksplan (og i SkogIQ Felt): plukk tiltak i listen eller i kartet, se summer og bruk
// utvalget videre. Samme oppbygning som bestandsbøtta (utvalg-ui.js).
import { sikre, aktivtUtvalg, nyttUtvalg, slettUtvalg, tiltakI, trykkBestand, oppsummer, flyttAar, markerUtfort, tilOppdrag, somTekst, somCsv, leggFlateIBotte, forhandsvisFlate } from './tiltaksutvalg.js';
import { fordelPaaBestand, mpTilUtm } from './sporlogg.js';
import { veksle, settMange, TRESLAG, TRESLAG_NAVN } from './utvalg.js';
import { TILTAKSTYPER, HOGSTTYPER } from './model.js';
import { lagOppdrag, leggTil, AKTIVE_STATUS, OPPDRAGSSTATUS, OPPDRAGSTYPER } from './oppdrag.js';
import { svgKart } from './rapporter.js';
import { aktiverUtskrift } from './utskrift.js';
import { fmt } from './charts.js';

export const TILTAKSUTVALG_FARGE = '#0e7c86';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pst = (del, hel) => (hel ? Math.round((100 * del) / hel) : 0);
const TS_FARGE = { G: 'var(--ts-g)', F: 'var(--ts-f)', L: 'var(--ts-l)' };
const typeNavn = (ty) => TILTAKSTYPER[ty]?.navn || ty;
const kr = (v) => `${v < 0 ? '−' : ''}${fmt(Math.abs(v))} kr`;

export function lagTiltaksutvalgUi({ hentPlan, endret, melding, inn, iAar, oppdaterKart, lastNed, filnavn, visBestand, apneOppdrag, visPanel, filterType = () => '', nyId, tegnFlate = null, endreFlate = null, rot = document, panelSel = '#tiltaksutvalgPanel', erSynlig = null, vedPlukk = null }) {
  let plukk = false; let synlig = false; let apenEndre = false; let maal = ''; let nyttAar = iAar + 1;
  let skjema = false; let flateType = ''; let flateAar = iAar; let tegner = false;
  const S = () => hentPlan();
  const finnPanel = () => document.querySelector(panelSel);
  const flyt = document.createElement('div'); flyt.className = 'utvalg-flyt tiltak'; flyt.hidden = true; document.body.appendChild(flyt);
  const lagre = () => endret();
  const aktiveOppdrag = () => (S().oppdrag || []).filter((o) => AKTIVE_STATUS.includes(o.status));
  const sum = (liste) => oppsummer(liste, { inn: inn(), iAar, satser: S().tilskudd?.satser || {} });

  function settPlukk(paa) {
    plukk = !!paa;
    if (plukk && !aktivtUtvalg(S())) nyttUtvalg(S());
    tegn(); oppdaterKart(); vedPlukk?.(plukk);
    if (plukk) melding(`Trykk på bestand i kartet for å legge tiltakene der i bøtta${filterType() ? ` (bare ${typeNavn(filterType()).toLowerCase()})` : ''}. Trykk igjen for å ta dem ut.`, 4500);
  }

  function sumHtml(liste, s) {
    const bar = TRESLAG.filter((t) => s.perTreslag[t] >= 0.5).map((t) => `<span style="flex:${s.perTreslag[t]};background:${TS_FARGE[t]}" title="${TRESLAG_NAVN[t]} ${fmt(s.perTreslag[t])} m³"></span>`).join('');
    const typer = Object.entries(s.perType).sort((a, b) => b[1].antall - a[1].antall);
    return `
      <div class="utvalg-tall">
        <div><b>${s.antall}</b><span>tiltak i ${s.antallBestand} bestand</span></div>
        <div><b>${fmt(s.areal, 1)}</b><span>daa</span></div>
        <div><b>${fmt(s.m3)}</b><span>m³ hogst</span></div>
        <div><b>${kr(s.netto)}</b><span>netto</span></div>
      </div>
      ${s.utfort ? `<p class="hint">${s.utfort} av tiltakene er utført.</p>` : ''}
      <h4>Per tiltakstype</h4>
      <table class="tabell kompakt"><tbody>${typer.map(([ty, p]) => `<tr><td>${esc(typeNavn(ty))}</td><td class="tall">${p.antall} stk</td><td class="tall">${fmt(p.areal, 1)} daa</td><td class="tall">${p.m3 ? `${fmt(p.m3)} m³` : ''}</td><td class="tall">${HOGSTTYPER.includes(ty) ? kr(p.netto) : `−${fmt(p.kostnad)} kr`}</td></tr>`).join('')}</tbody></table>
      ${s.m3 ? `<h4>Hogstvolum per treslag</h4><div class="utvalg-bar">${bar}</div>
        <ul class="utvalg-ts">${TRESLAG.map((t) => `<li><span class="ts-prikk" style="background:${TS_FARGE[t]}"></span>${TRESLAG_NAVN[t]} <b>${fmt(s.perTreslag[t])} m³</b> <span>${pst(s.perTreslag[t], s.m3)} %</span></li>`).join('')}</ul>
        <p class="hint">Volumet er skrevet fram til året tiltaket er planlagt, og fordelt etter treslagsandelene i bestandet.</p>` : ''}
      <h4>Per år</h4>
      <table class="tabell kompakt"><tbody>${Object.entries(s.perAar).sort((a, b) => a[0] - b[0]).map(([aar, p]) => `<tr><td>${aar}${Number(aar) < iAar ? ' ⚠️' : ''}</td><td class="tall">${p.antall} stk</td><td class="tall">${p.m3 ? `${fmt(p.m3)} m³` : ''}</td><td class="tall">${kr(p.netto)}</td></tr>`).join('')}</tbody></table>
      <h4>Økonomi</h4>
      <table class="tabell kompakt"><tbody>
        ${s.brutto ? `<tr><td>Bruttoverdi hogst</td><td class="tall">${fmt(s.brutto)} kr</td></tr><tr><td>Netto hogst</td><td class="tall">${kr(s.nettoHogst)}</td></tr>` : ''}
        ${s.kostnad ? `<tr><td>Kostnad kulturtiltak m.m.</td><td class="tall">−${fmt(s.kostnad)} kr</td></tr>` : ''}
        <tr><td><b>Netto</b></td><td class="tall"><b>${kr(s.netto)}</b></td></tr>
        ${s.skogfond ? `<tr><td>Avsetning til skogfond (${inn().skogfondProsent ?? ''} %)</td><td class="tall">${fmt(s.skogfond)} kr</td></tr>` : ''}
        ${s.tilskudd.poster.map((p) => `<tr><td>Tilskudd: ${esc(p.navn)}<br><span class="hint">${esc(p.tekst)}</span></td><td class="tall">${p.kr != null ? `${fmt(p.kr)} kr` : p.mulig ? `inntil ${fmt(p.mulig)} kr` : '–'}</td></tr>`).join('')}
      </tbody></table>
      <p class="hint">Anslag med planens priser og kostnader (Innstillinger). ${s.skogfond && s.kostnad ? 'Skogfondet kan brukes til å dekke kulturtiltakene med skattefordel. ' : ''}Tilskudd avgjøres av kommunen etter søknad.</p>
      <h4>Tiltak i bøtta</h4>
      <div class="utvalg-brikker">${liste.map(({ b, t }) => `<span class="utvalg-brikke tiltak${t.status === 'utfort' ? ' utfort' : ''}"><button type="button" class="lenkeknapp" data-tutv="vis" data-id="${esc(b.id)}">${t.status === 'utfort' ? '✓ ' : ''}${t.aar} ${esc(typeNavn(t.type))} ${esc(b.nr)}${t.dekning ? ` <span class="tutv-del" title="Tiltaket dekker en del av bestandet">◐ ${fmt(t.arealDaa ?? 0, 1)} av ${fmt(b.areal ?? 0, 1)} daa</span>` : ''}</button>${endreFlate && t.status !== 'utfort' ? `<button type="button" class="lenkeknapp" data-tutv="flate" data-b="${esc(b.id)}" data-id="${esc(t.id)}" title="${t.dekning ? 'Endre flaten i kartet' : 'Tegn flate i kartet – når tiltaket bare gjelder en del av bestandet'}" aria-label="${t.dekning ? 'Endre flate' : 'Tegn flate'}">✎</button>` : ''}<button type="button" class="lenkeknapp" data-tutv="fjern" data-id="${esc(t.id)}" title="Ta ut av bøtta" aria-label="Ta ut">×</button></span>`).join('')}</div>
      <div class="knapperad">
        <button type="button" class="knapp liten" data-tutv="csv">⬇ Excel/CSV</button>
        <button type="button" class="knapp liten" data-tutv="kopier">📋 Kopier som tekst</button>
        <button type="button" class="knapp liten" data-tutv="skriv">🖨 Skriv ut / PDF</button>
      </div>
      <details class="utvalg-tiltak" ${apenEndre ? 'open' : ''}><summary>Endre alle og lag oppdrag</summary>
        <div class="knapperad">
          <input type="number" data-tutv-felt="aar" value="${nyttAar}" min="${iAar - 5}" max="${iAar + 40}" aria-label="Nytt år" style="width:90px">
          <button type="button" class="knapp liten" data-tutv="flytt">Flytt til året</button>
          <button type="button" class="knapp liten" data-tutv="utfort">✓ Marker alle utført</button>
        </div>
        <div class="knapperad">
          <select data-tutv-felt="maal" aria-label="Oppdrag"><option value="">Nye oppdrag (ett per tiltakstype)</option>${aktiveOppdrag().map((o) => `<option value="${esc(o.id)}" ${o.id === maal ? 'selected' : ''}>Legg til i ${esc(o.nr)} ${esc(o.tittel || '')} (${esc(OPPDRAGSSTATUS[o.status]?.navn || o.status)})</option>`).join('')}</select>
          <button type="button" class="knapp liten primar" data-tutv="oppdrag">📋 Lag oppdrag</button>
        </div>
        <p class="hint">Utførte tiltak flyttes ikke. Oppdrag tar ikke med tiltak som er utført eller ligger i et aktivt oppdrag, og ikke hogst i miljøfigurer. Til et oppdrag som finnes, legges bare tiltak av samme type.</p>
      </details>`;
  }

  function skjemaHtml() {
    const ty = flateType || filterType() || 'sluttavvirkning';
    return `<div class="tutv-skjema">
      <div class="knapperad">
        <select data-tutv-felt="ftype" aria-label="Tiltakstype">${Object.entries(TILTAKSTYPER).map(([k, v]) => `<option value="${esc(k)}" ${k === ty ? 'selected' : ''}>${esc(v.navn)}</option>`).join('')}</select>
        <input type="number" data-tutv-felt="faar" value="${flateAar}" min="${iAar - 5}" max="${iAar + 40}" aria-label="År" style="width:90px">
        <button type="button" class="knapp liten primar" data-tutv="tegnflate" ${tegner ? 'disabled' : ''}>Tegn i kartet</button>
      </div>
      <p class="hint">Tegn området tiltaket skal gjelde – f.eks. bare den nedre delen av et bestand. Flaten kan gå over flere bestand; hvert bestand får sin del. Har bestandet allerede et planlagt tiltak av samme type innen to år, får det den nye flaten og året, ellers lages et nytt. Arealet, volumet og kostnaden i bøtta regnes av flaten.</p>
    </div>`;
  }

  function tegn() {
    const P = S(); const u = sikre(P); const ut = aktivtUtvalg(P);
    const liste = tiltakI(P, ut); const s = liste.length ? sum(liste) : null;
    tegnFlyt(ut, s);
    document.querySelectorAll('[data-tutv-rad]').forEach((cb) => { cb.checked = !!ut && ut.ider.includes(cb.dataset.tutvRad); });
    document.body.classList.toggle('med-tiltaksutvalg', !!ut);
    const panel = finnPanel(); if (!panel) return;
    panel.innerHTML = `
      <div class="utvalg-topp">
        <h3>🧺 Tiltaksbøtte</h3>
        ${u.liste.length ? `<select data-tutv-felt="aktiv" aria-label="Velg tiltaksutvalg">${u.liste.map((x) => `<option value="${esc(x.id)}" ${x.id === u.aktiv ? 'selected' : ''}>${esc(x.navn)} (${tiltakI(P, x).length})</option>`).join('')}</select>` : ''}
        <button type="button" class="knapp liten" data-tutv="nytt">＋ Nytt</button>
        ${ut ? '<button type="button" class="knapp liten" data-tutv="navn" title="Gi nytt navn">✎</button><button type="button" class="knapp liten" data-tutv="slett" title="Slett tiltaksutvalget" aria-label="Slett tiltaksutvalget">🗑</button>' : ''}
      </div>
      ${ut ? `<div class="knapperad">
          <button type="button" class="knapp liten ${plukk ? 'primar' : ''}" data-tutv="plukk" aria-pressed="${plukk}">${plukk ? '✓ Plukker i kartet – trykk for å avslutte' : '🖱 Plukk i kartet'}</button>
          ${tegnFlate ? `<button type="button" class="knapp liten ${skjema ? 'aktiv' : ''}" data-tutv="skjema" aria-expanded="${skjema}">✏️ Tegn tiltaksflate</button>` : ''}
          ${liste.length ? '<button type="button" class="knapp liten" data-tutv="tom">Tøm</button>' : ''}
        </div>
        ${skjema && tegnFlate ? skjemaHtml() : ''}
        ${s ? sumHtml(liste, s) : '<p class="hint">Bøtta er tom. Kryss av tiltak i listen, eller slå på «Plukk i kartet» og trykk på bestandene – da legges tiltakene der i bøtta (bare typen i filteret, hvis du har valgt en).</p>'}`
        : '<p class="hint">Samle tiltak i en bøtte, f.eks. «Kulturarbeid 2027», og se volum, netto, kostnad, skogfond og tilskudd samlet. Flytt år, marker utført eller lag oppdrag for alle på en gang. Bøttene lagres i planen.</p>'}`;
  }

  function tegnFlyt(ut, s) {
    flyt.hidden = !plukk || !ut;
    if (flyt.hidden) return;
    flyt.innerHTML = `<span class="utvalg-flyt-tekst">🧺 <b>${esc(ut.navn)}</b>: ${s ? `${s.antall} tiltak · ${fmt(s.areal, 1)} daa${s.m3 ? ` · ${fmt(s.m3)} m³` : ''}` : 'tom – trykk på bestand'}</span> <button type="button" class="knapp liten" data-tutv="ferdig">Ferdig</button>`;
  }
  flyt.addEventListener('click', (e) => { if (e.target.closest('[data-tutv="ferdig"]')) { settPlukk(false); visPanel(); } });

  function skrivUt(ut, liste, s) {
    const P = S(); const ider = new Set(liste.map(({ b }) => b.id));
    const kart = svgKart(P, (b) => (ider.has(b.id) ? TILTAKSUTVALG_FARGE : '#eef0ea'), { bredde: 960, hoyde: 600, markslag: false });
    const tittel = `${ut.navn} – ${P.eiendom?.navn || 'tiltak'}`;
    const w = window.open('', '_blank'); if (!w) { melding('Nettleseren blokkerte utskriftsvinduet.'); return; }
    w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(tittel)}</title><style>body{font:12px/1.45 system-ui,sans-serif;max-width:1000px;margin:20px auto;padding:0 16px;color:#111}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border-bottom:1px solid #ddd;padding:4px 6px;text-align:left}.t{text-align:right}.hint{color:#555}svg{max-width:100%;height:auto;border:1px solid #ccc}.leg{display:inline-block;width:12px;height:12px;vertical-align:middle;margin-right:4px}</style>
      <h1>${esc(tittel)}</h1><p class="hint">${s.antall} tiltak i ${s.antallBestand} bestand · ${fmt(s.areal, 1)} daa · skrevet ut ${new Date().toLocaleDateString('nb-NO')}</p>
      <table><thead><tr><th>Tiltakstype</th><th class="t">Antall</th><th class="t">Daa</th><th class="t">m³</th><th class="t">Netto / kostnad</th></tr></thead><tbody>
      ${Object.entries(s.perType).map(([ty, p]) => `<tr><td>${esc(typeNavn(ty))}</td><td class="t">${p.antall}</td><td class="t">${fmt(p.areal, 1)}</td><td class="t">${p.m3 ? fmt(p.m3) : ''}</td><td class="t">${kr(p.netto)}</td></tr>`).join('')}
      <tr><th>Sum</th><th class="t">${s.antall}</th><th class="t">${fmt(s.areal, 1)}</th><th class="t">${s.m3 ? fmt(s.m3) : ''}</th><th class="t">${kr(s.netto)}</th></tr></tbody></table>
      ${s.m3 ? `<p>Hogstvolum: ${TRESLAG.map((t) => `${TRESLAG_NAVN[t]} ${fmt(s.perTreslag[t])} m³`).join(' · ')}</p>` : ''}
      <table><tbody>${s.skogfond ? `<tr><th>Skogfond</th><td class="t">${fmt(s.skogfond)} kr</td></tr>` : ''}${s.tilskudd.poster.map((p) => `<tr><th>Tilskudd: ${esc(p.navn)}</th><td class="t">${p.kr != null ? `${fmt(p.kr)} kr` : esc(p.tekst)}</td></tr>`).join('')}</tbody></table>
      <h2>Kart</h2>${kart}<p class="hint"><span class="leg" style="background:${TILTAKSUTVALG_FARGE}"></span>bestand med tiltak i bøtta</p>
      <h2>Tiltak</h2><table><thead><tr><th>År</th><th>Bestand</th><th>Tiltak</th><th>Status</th><th class="t">Daa</th><th>Kommentar</th></tr></thead><tbody>
      ${liste.map(({ b, t }) => `<tr><td>${t.aar ?? ''}</td><td>${esc(b.nr)}</td><td>${esc(typeNavn(t.type))}</td><td>${t.status === 'utfort' ? 'Utført' : 'Planlagt'}</td><td class="t">${fmt(t.arealDaa ?? b.areal, 1)}</td><td>${esc(t.kommentar || '')}</td></tr>`).join('')}</tbody></table>
      <p class="hint">Anslag med planens priser og kostnader. Tilskudd avgjøres av kommunen etter søknad.</p>`);
    w.document.close(); aktiverUtskrift(w, { ms: 400 });
  }

  const iPanel = (e) => !!e.target.closest?.(panelSel);
  rot.addEventListener('toggle', (e) => { if (iPanel(e) && e.target.classList?.contains('utvalg-tiltak')) apenEndre = e.target.open; }, true);
  rot.addEventListener('change', (e) => {
    // Avkrysning i tiltakslisten
    const rad = e.target.closest?.('[data-tutv-rad]');
    if (rad) { const P = S(); const ut = aktivtUtvalg(P) || nyttUtvalg(P); settMange(ut, [rad.dataset.tutvRad], rad.checked); lagre(); tegn(); return; }
    if (!iPanel(e)) return;
    const felt = e.target.dataset?.tutvFelt;
    if (felt === 'aktiv') { sikre(S()).aktiv = e.target.value; lagre(); tegn(); oppdaterKart(); return; }
    if (felt === 'aar') { nyttAar = Number(e.target.value) || nyttAar; return; }
    if (felt === 'ftype') { flateType = e.target.value; return; }
    if (felt === 'faar') { flateAar = Number(e.target.value) || flateAar; return; }
    if (felt === 'maal') { maal = e.target.value; }
  });
  rot.addEventListener('click', async (e) => {
    if (!iPanel(e)) return;
    const k = e.target.closest('[data-tutv]'); if (!k) return;
    const h = k.dataset.tutv; const P = S(); const ut = aktivtUtvalg(P);
    if (h === 'nytt') { const navn = prompt('Navn på tiltaksbøtta:', `Tiltak ${sikre(P).liste.length + 1}`); if (navn === null) return; nyttUtvalg(P, navn); lagre(); tegn(); oppdaterKart(); return; }
    if (!ut) return;
    const liste = tiltakI(P, ut);
    if (h === 'navn') { const navn = prompt('Nytt navn:', ut.navn); if (navn && navn.trim()) { ut.navn = navn.trim(); lagre(); tegn(); } return; }
    if (h === 'slett') { if (!confirm(`Slette tiltaksbøtta «${ut.navn}»? Tiltakene påvirkes ikke.`)) return; slettUtvalg(P, ut.id); if (!aktivtUtvalg(P)) plukk = false; lagre(); tegn(); oppdaterKart(); return; }
    if (h === 'plukk') { settPlukk(!plukk); return; }
    if (h === 'tom') { if (!confirm('Ta alle tiltak ut av bøtta?')) return; ut.ider = []; lagre(); tegn(); oppdaterKart(); return; }
    if (h === 'fjern') { veksle(ut, k.dataset.id); lagre(); tegn(); oppdaterKart(); return; }
    if (h === 'vis') { visBestand(k.dataset.id); return; }
    if (h === 'skjema') { skjema = !skjema; tegn(); return; }
    if (h === 'tegnflate' && tegnFlate && !tegner) {
      const pan = finnPanel();
      const type = pan?.querySelector('[data-tutv-felt="ftype"]')?.value || flateType || 'sluttavvirkning'; flateType = type;
      const aar = Number(pan?.querySelector('[data-tutv-felt="faar"]')?.value) || flateAar; flateAar = aar;
      if (plukk) settPlukk(false);
      tegner = true;
      let r = null; try { r = await tegnFlate({ tittel: `${typeNavn(type)} ${aar} – tiltaksbøtte` }); } finally { tegner = false; }
      if (!r?.geometri) { tegn(); visPanel(); return; }
      const P2 = S(); const ut2 = aktivtUtvalg(P2) || nyttUtvalg(P2);
      const ford = fordelPaaBestand(mpTilUtm(r.geometri), P2.bestand, r.PC);
      const fv = forhandsvisFlate(ut2, ford, { type, aar });
      if (!fv.bestand) { melding('Flaten dekker ingen bestand.'); tegn(); visPanel(); return; }
      const deler = [fv.nye ? `${fv.nye} nye tiltak lages` : '', fv.endres ? `${fv.endres} planlagte tiltak av samme type får den nye flaten og året ${aar}` : ''].filter(Boolean).join(', og ');
      if (!confirm(`${typeNavn(type)} ${aar} på ${fmt(fv.daa, 1)} daa i ${fv.bestand} bestand?\n\n${deler[0].toUpperCase()}${deler.slice(1)}.`)) { tegn(); visPanel(); return; }
      const svar = leggFlateIBotte(ut2, ford, { type, aar, nyId });
      skjema = false; lagre(); tegn(); oppdaterKart(); visPanel(); melding(svar.tekst, 6000); return;
    }
    if (h === 'flate' && endreFlate) {
      const b = P.bestand.find((x) => x.id === k.dataset.b); const t = b?.tiltak?.find((x) => x.id === k.dataset.id); if (!t) return;
      if (plukk) settPlukk(false);
      await endreFlate(b, t); tegn(); oppdaterKart(); visPanel(); return;
    }
    if (!liste.length) return;
    const s = sum(liste);
    if (h === 'csv') { lastNed(filnavn(`${ut.navn.toLowerCase().replace(/[^a-z0-9æøå]+/g, '-')}.csv`), somCsv(liste, { inn: inn(), iAar }), 'text/csv'); return; }
    if (h === 'kopier') { const tekst = somTekst(ut, liste, s, { eiendom: P.eiendom?.navn || '' }); try { await navigator.clipboard.writeText(tekst); melding('Oppsummeringen er kopiert.'); } catch { prompt('Kopier teksten:', tekst); } return; }
    if (h === 'skriv') { skrivUt(ut, liste, s); return; }
    if (h === 'flytt') {
      const aar = Number(finnPanel()?.querySelector('[data-tutv-felt="aar"]')?.value) || nyttAar; nyttAar = aar;
      const n = liste.filter(({ t }) => t.status !== 'utfort' && t.aar !== aar).length;
      if (!n) { melding('Ingen tiltak å flytte.'); return; }
      if (!confirm(`Flytte ${n} tiltak til ${aar}?`)) return;
      flyttAar(liste, aar); lagre(); tegn(); melding(`${n} tiltak flyttet til ${aar}.`); return;
    }
    if (h === 'utfort') {
      const igjen = liste.filter(({ t }) => t.status !== 'utfort'); if (!igjen.length) { melding('Alle tiltakene er allerede utført.'); return; }
      if (!confirm(`Merke ${igjen.length} tiltak som utført i dag?`)) return;
      const hogst = igjen.filter(({ t }) => t.type === 'sluttavvirkning').length;
      const nullstill = hogst > 0 && confirm(`Sette ${hogst} bestand med sluttavvirkning til hogstklasse I (alder 0, volum 0)?`);
      const n = markerUtfort(liste, { nullstillHogst: nullstill }); lagre(); tegn(); oppdaterKart(); melding(`${n} tiltak merket utført.`); return;
    }
    if (h === 'oppdrag') {
      const { valgte, hopp } = tilOppdrag(P, liste);
      const o = aktiveOppdrag().find((x) => x.id === maal) || null;
      const brukes = o ? valgte.filter((v) => (OPPDRAGSTYPER[v.tiltak.type] ? v.tiltak.type : 'annet') === o.type) : valgte;
      const merk = [hopp.utfort ? `${hopp.utfort} utført` : '', hopp.opptatt ? `${hopp.opptatt} i aktivt oppdrag` : '', hopp.miljo ? `${hopp.miljo} hogst i miljøfigur` : '', o && brukes.length < valgte.length ? `${valgte.length - brukes.length} av annen type` : ''].filter(Boolean).join(', ');
      if (!brukes.length) { melding(`Ingen tiltak kan tas med${merk ? ` (${merk})` : ''}.`); return; }
      if (!confirm(`${o ? `Legge ${brukes.length} tiltak til oppdrag ${o.nr}` : `Lage oppdrag for ${brukes.length} tiltak`}?${merk ? `\n\nHoppes over: ${merk}.` : ''}`)) return;
      if (o) { const n = leggTil(P, o, brukes); lagre(); tegn(); apneOppdrag(o.id); melding(`${n} tiltak lagt til i oppdrag ${o.nr}.`); return; }
      const r = lagOppdrag(P, brukes, { nyId, iAar });
      for (const x of r.oppdrag) x.tittel = `${ut.navn} – ${x.tittel}`;
      lagre(); tegn(); if (r.oppdrag.length === 1) apneOppdrag(r.oppdrag[0].id);
      melding(`${r.oppdrag.length} oppdrag laget (${r.oppdrag.map((x) => x.nr).join(', ')}).${merk ? ` Hoppet over: ${merk}.` : ''}`, 6000);
    }
  });

  return {
    tegn, settPlukk,
    plukker: () => plukk,
    settSynlig(v) { synlig = !!v; },
    // Bestand med tiltak i bøtta markeres i kartet når bøtta vises eller plukking er på.
    // Gir 'del' når alle tiltakene i bøtta i bestandet bare dekker en del av det (da vises delflaten tydelig).
    markert(b) {
      const ut = (plukk || synlig || erSynlig?.()) && aktivtUtvalg(S()); if (!ut) return false;
      const i = (b.tiltak || []).filter((t) => ut.ider.includes(t.id)); if (!i.length) return false;
      return i.every((t) => t.dekning) ? 'del' : true;
    },
    erMed(tid) { const ut = aktivtUtvalg(S()); return !!ut && ut.ider.includes(tid); },
    harAktivt: () => !!aktivtUtvalg(S()),
    // Avkrysningsboks for et tiltak i listen (vises når en tiltaksbøtte er aktiv).
    radBoks(t) { return t?.id && !t.forslag ? `<input type="checkbox" class="tutv-boks" data-tutv-rad="${esc(t.id)}" aria-label="I tiltaksbøtta" title="Legg i tiltaksbøtta" ${this.erMed(t.id) ? 'checked' : ''}>` : ''; },
    klikkBestand(b) {
      if (!plukk) return false;
      const ut = aktivtUtvalg(S()); if (!ut) return false;
      const r = trykkBestand(ut, b, { type: filterType() });
      lagre(); tegn(); oppdaterKart();
      melding(r.handling === 'fjernet' ? `${r.antall} tiltak i bestand ${b.nr} tatt ut.` : r.handling === 'lagt-til' ? `${r.antall} tiltak i bestand ${b.nr} lagt i «${ut.navn}».` : `Bestand ${b.nr} har ingen planlagte tiltak${filterType() ? ` av typen ${typeNavn(filterType()).toLowerCase()}` : ''}.`, 2200);
      return true;
    },
  };
}
