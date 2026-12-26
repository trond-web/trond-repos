// Utvalgsbøtte i Bestand-fanen: plukk bestand i kartet eller tabellen, se summer og bruk utvalget videre.
import { sikreUtvalg, aktivtUtvalg, nyttUtvalg, slettUtvalg, veksle, settMange, bestandI, oppsummer, somTekst, somCsv, TRESLAG, TRESLAG_NAVN } from './utvalg.js';
import { HOGSTKLASSER, HK_ROMERTALL, TILTAKSTYPER, nyId } from './model.js';
import { svgKart } from './rapporter.js';
import { aktiverUtskrift } from './utskrift.js';
import { fmt } from './charts.js';

export const UTVALG_FARGE = '#8e44ad';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pst = (del, hel) => (hel ? Math.round((100 * del) / hel) : 0);
const TS_FARGE = { G: 'var(--ts-g)', F: 'var(--ts-f)', L: 'var(--ts-l)' };

export function lagUtvalgUi({ hentPlan, endret, melding, inn, iAar, oppdaterKart, lastNed, filnavn, velgBestand, visFane }) {
  const panel = document.querySelector('#utvalgPanel');
  let plukk = false; let synlig = false;
  const flyt = document.createElement('div'); flyt.className = 'utvalg-flyt'; flyt.hidden = true; document.body.appendChild(flyt);

  const S = () => hentPlan();
  const lagre = () => { endret({ kart: true }); };

  function settPlukk(paa) {
    plukk = !!paa;
    if (plukk && !aktivtUtvalg(S())) nyttUtvalg(S());
    tegn(); oppdaterKart();
    if (plukk) melding('Trykk på bestand i kartet for å legge dem i utvalget. Trykk igjen for å ta dem ut.', 4500);
  }

  function sumHtml(ut, liste, s) {
    const tsSum = s.fram || 0;
    const bar = TRESLAG.filter((t) => s.perTreslagFram[t] >= 0.5).map((t) => `<span style="flex:${s.perTreslagFram[t]};background:${TS_FARGE[t]}" title="${TRESLAG_NAVN[t]} ${fmt(s.perTreslagFram[t])} m³"></span>`).join('');
    const hk = HOGSTKLASSER.filter((h) => s.perHk[h]).map((h) => `<tr><td>HK ${HK_ROMERTALL[h]}</td><td class="tall">${fmt(s.perHk[h], 1)} daa</td><td class="tall">${pst(s.perHk[h], s.areal)} %</td></tr>`).join('')
      + (s.utenHk ? `<tr><td>Uten hogstklasse</td><td class="tall">${fmt(s.utenHk, 1)} daa</td><td class="tall">${pst(s.utenHk, s.areal)} %</td></tr>` : '');
    const bon = Object.entries(s.perBonitet).sort((a, b) => (Number(b[0]) || 0) - (Number(a[0]) || 0))
      .map(([k, a]) => `<tr><td>${k === 'ukjent' ? 'Ukjent' : `H40 ${esc(k)}`}</td><td class="tall">${fmt(a, 1)} daa</td><td class="tall">${pst(a, s.areal)} %</td></tr>`).join('');
    return `
      <div class="utvalg-tall">
        <div><b>${s.antall}</b><span>bestand</span></div>
        <div><b>${fmt(s.areal, 1)}</b><span>daa</span></div>
        <div><b>${fmt(s.fram)}</b><span>m³${s.framskrevet ? ` i ${iAar}` : ''}</span></div>
        <div><b>${fmt(s.m3DaaFram, 1)}</b><span>m³/daa</span></div>
      </div>
      ${s.framskrevet ? `<p class="hint">Taksert volum ${fmt(s.volum)} m³ (${fmt(s.m3Daa, 1)} m³/daa${s.eldsteTakst ? `, eldste takst ${s.eldsteTakst}` : ''}), skrevet fram til ${iAar} med vekstmodellen.</p>` : ''}
      ${tsSum ? `<h4>Volum per treslag</h4><div class="utvalg-bar">${bar}</div>
        <ul class="utvalg-ts">${TRESLAG.map((t) => `<li><span class="ts-prikk" style="background:${TS_FARGE[t]}"></span>${TRESLAG_NAVN[t]} <b>${fmt(s.perTreslagFram[t])} m³</b> <span>${pst(s.perTreslagFram[t], tsSum)} %</span></li>`).join('')}</ul>
        <p class="hint">Fordelt etter treslagsandelene i hvert bestand. Areal etter hovedtreslag: ${TRESLAG.filter((t) => s.arealTreslag[t]).map((t) => `${TRESLAG_NAVN[t].toLowerCase()} ${fmt(s.arealTreslag[t], 1)} daa`).join(', ')}.</p>` : ''}
      <div class="utvalg-to">
        <div><h4>Hogstklasse</h4><table class="tabell kompakt"><tbody>${hk}</tbody></table></div>
        <div><h4>Bonitet</h4><table class="tabell kompakt"><tbody>${bon}</tbody></table></div>
      </div>
      ${s.alder !== null ? `<p>Middelalder (arealveid): <b>${Math.round(s.alder)} år</b></p>` : ''}
      <h4>Verdi</h4>
      <table class="tabell kompakt"><tbody>
        <tr><td>Bruttoverdi</td><td class="tall">${fmt(s.brutto)} kr</td></tr>
        <tr><td>Driftskostnad (hogst og utkjøring)</td><td class="tall">− ${fmt(s.drift)} kr</td></tr>
        <tr><td><b>Netto (rotnetto)</b></td><td class="tall"><b>${fmt(s.netto)} kr</b></td></tr>
      </tbody></table>
      <p class="hint">Dersom alt volum avvirkes nå, med planens tømmerpriser og driftskostnader per treslag (Innstillinger).</p>
      <h4>Bestand i utvalget</h4>
      <div class="utvalg-brikker">${liste.map((b) => `<span class="utvalg-brikke"><button type="button" class="lenkeknapp" data-utv="vis" data-id="${esc(b.id)}">${esc(b.nr)}</button><button type="button" class="lenkeknapp" data-utv="fjern" data-id="${esc(b.id)}" title="Ta ut av utvalget" aria-label="Ta ut ${esc(b.nr)}">×</button></span>`).join('')}</div>
      <div class="knapperad">
        <button type="button" class="knapp liten" data-utv="csv">⬇ Excel/CSV</button>
        <button type="button" class="knapp liten" data-utv="kopier">📋 Kopier som tekst</button>
        <button type="button" class="knapp liten" data-utv="skriv">🖨 Skriv ut / PDF</button>
      </div>
      <details class="utvalg-tiltak"><summary>Legg inn tiltak for alle ${s.antall} bestand</summary>
        <div class="knapperad">
          <select data-utv-felt="type" aria-label="Tiltak">${Object.entries(TILTAKSTYPER).map(([k, t]) => `<option value="${k}">${esc(t.navn)}</option>`).join('')}</select>
          <input type="number" data-utv-felt="aar" value="${iAar}" min="${iAar - 5}" max="${iAar + 30}" aria-label="År" style="width:90px">
          <button type="button" class="knapp liten primar" data-utv="tiltak">Legg inn</button>
        </div>
        <p class="hint">Bestand som allerede har samme tiltak samme år, hoppes over.</p>
      </details>`;
  }

  function tegn() {
    if (!panel) return;
    const P = S(); const u = sikreUtvalg(P); const ut = aktivtUtvalg(P);
    const liste = bestandI(P, ut);
    const s = liste.length ? oppsummer(liste, { inn: inn(), iAar }) : null;
    panel.innerHTML = `
      <div class="utvalg-topp">
        <h3>🪣 Utvalgsbøtte</h3>
        ${u.liste.length ? `<select data-utv-felt="aktiv" aria-label="Velg utvalg">${u.liste.map((x) => `<option value="${esc(x.id)}" ${x.id === u.aktiv ? 'selected' : ''}>${esc(x.navn)} (${bestandI(P, x).length})</option>`).join('')}</select>` : ''}
        <button type="button" class="knapp liten" data-utv="nytt" title="Nytt utvalg">＋ Nytt</button>
        ${ut ? `<button type="button" class="knapp liten" data-utv="navn" title="Gi nytt navn">✎</button><button type="button" class="knapp liten" data-utv="slett" title="Slett utvalget" aria-label="Slett utvalget">🗑</button>` : ''}
      </div>
      ${ut ? `<div class="knapperad">
          <button type="button" class="knapp liten ${plukk ? 'primar' : ''}" data-utv="plukk" aria-pressed="${plukk}">${plukk ? '✓ Plukker i kartet – trykk for å avslutte' : '🖱 Plukk i kartet'}</button>
          ${liste.length ? '<button type="button" class="knapp liten" data-utv="tom">Tøm</button>' : ''}
        </div>
        ${s ? sumHtml(ut, liste, s) : '<p class="hint">Utvalget er tomt. Slå på «Plukk i kartet» og trykk på bestandene, eller kryss av i tabellen under.</p>'}`
        : '<p class="hint">Samle bestand i et utvalg og se volum, treslag, hogstklasse og verdi samlet – f.eks. til et hogstoppdrag eller et tilbud. Utvalgene lagres i planen.</p>'}`;
    document.querySelector('#bestandTabell')?.classList.toggle('med-utvalg', !!ut);
    tegnFlyt(ut, s);
  }

  function tegnFlyt(ut, s) {
    flyt.hidden = !plukk || !ut;
    if (flyt.hidden) return;
    flyt.innerHTML = `🪣 <b>${esc(ut.navn)}</b>: ${s ? `${s.antall} bestand · ${fmt(s.areal, 1)} daa · ${fmt(s.fram)} m³` : 'tomt – trykk på bestand'} <button type="button" class="knapp liten" data-utv="ferdig">Ferdig</button>`;
  }
  flyt.addEventListener('click', (e) => { if (e.target.closest('[data-utv="ferdig"]')) { settPlukk(false); visFane('bestand'); } });

  function skrivUt(ut, liste, s) {
    const P = S(); const ider = new Set(liste.map((b) => b.id));
    const kart = svgKart(P, (b) => (ider.has(b.id) ? UTVALG_FARGE : '#eef0ea'), { bredde: 960, hoyde: 600, markslag: false });
    const rader = liste.map((b) => { const r = oppsummer([b], { inn: inn(), iAar }); return `<tr><td>${esc(b.nr)}</td><td class="t">${fmt(b.areal, 1)}</td><td>${esc(b.treslag || '')}</td><td class="t">${b.bonitet ?? ''}</td><td class="t">${r.alder !== null ? Math.round(r.alder) : ''}</td><td class="t">${fmt(r.m3DaaFram, 1)}</td><td class="t">${fmt(r.fram)}</td><td class="t">${fmt(r.perTreslagFram.G)}</td><td class="t">${fmt(r.perTreslagFram.F)}</td><td class="t">${fmt(r.perTreslagFram.L)}</td></tr>`; }).join('');
    const tittel = `${ut.navn} – ${P.eiendom?.navn || 'utvalg'}`;
    const w = window.open('', '_blank'); if (!w) { melding('Nettleseren blokkerte utskriftsvinduet.'); return; }
    w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(tittel)}</title><style>body{font:12px/1.45 system-ui,sans-serif;max-width:1000px;margin:20px auto;padding:0 16px;color:#111}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border-bottom:1px solid #ddd;padding:4px 6px;text-align:left}.t{text-align:right}.hint{color:#555}svg{max-width:100%;height:auto;border:1px solid #ccc}.leg{display:inline-block;width:12px;height:12px;vertical-align:middle;margin-right:4px}@media print{button{display:none}}</style>
      <h1>${esc(tittel)}</h1><p class="hint">${s.antall} bestand · ${fmt(s.areal, 1)} daa · skrevet ut ${new Date().toLocaleDateString('nb-NO')}</p>
      <table><tbody>
        <tr><th>Volum${s.framskrevet ? ` (skrevet fram til ${iAar})` : ''}</th><td class="t">${fmt(s.fram)} m³ (${fmt(s.m3DaaFram, 1)} m³/daa)</td></tr>
        ${s.framskrevet ? `<tr><th>Taksert volum</th><td class="t">${fmt(s.volum)} m³</td></tr>` : ''}
        ${TRESLAG.map((t) => `<tr><th>${TRESLAG_NAVN[t]}</th><td class="t">${fmt(s.perTreslagFram[t])} m³ (${pst(s.perTreslagFram[t], s.fram)} %)</td></tr>`).join('')}
        ${s.alder !== null ? `<tr><th>Middelalder</th><td class="t">${Math.round(s.alder)} år</td></tr>` : ''}
        ${HOGSTKLASSER.filter((h) => s.perHk[h]).map((h) => `<tr><th>Hogstklasse ${HK_ROMERTALL[h]}</th><td class="t">${fmt(s.perHk[h], 1)} daa</td></tr>`).join('')}
        <tr><th>Bruttoverdi / netto</th><td class="t">${fmt(s.brutto)} kr / ${fmt(s.netto)} kr</td></tr>
      </tbody></table>
      <h2>Kart</h2>${kart}<p class="hint"><span class="leg" style="background:${UTVALG_FARGE}"></span>bestand i utvalget</p>
      <h2>Bestand</h2><table><thead><tr><th>Bestand</th><th class="t">Daa</th><th>Treslag</th><th class="t">Bonitet</th><th class="t">Alder</th><th class="t">m³/daa</th><th class="t">m³</th><th class="t">Gran</th><th class="t">Furu</th><th class="t">Lauv</th></tr></thead><tbody>${rader}
      <tr><th>Sum</th><th class="t">${fmt(s.areal, 1)}</th><th colspan="4"></th><th class="t">${fmt(s.fram)}</th><th class="t">${fmt(s.perTreslagFram.G)}</th><th class="t">${fmt(s.perTreslagFram.F)}</th><th class="t">${fmt(s.perTreslagFram.L)}</th></tr></tbody></table>
      <p class="hint">Verdi dersom alt volum avvirkes nå, med planens priser og driftskostnader.</p>`);
    w.document.close(); aktiverUtskrift(w, { ms: 400 });
  }

  panel?.addEventListener('change', (e) => {
    const f = e.target.closest('[data-utv-felt="aktiv"]'); if (!f) return;
    sikreUtvalg(S()).aktiv = f.value; lagre(); tegn();
  });
  panel?.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-utv]'); if (!k) return;
    const h = k.dataset.utv; const P = S(); const ut = aktivtUtvalg(P);
    if (h === 'nytt') { const navn = prompt('Navn på utvalget:', `Utvalg ${sikreUtvalg(P).liste.length + 1}`); if (navn === null) return; nyttUtvalg(P, navn); lagre(); tegn(); return; }
    if (!ut) return;
    const liste = bestandI(P, ut);
    if (h === 'navn') { const navn = prompt('Nytt navn:', ut.navn); if (navn && navn.trim()) { ut.navn = navn.trim(); lagre(); tegn(); } return; }
    if (h === 'slett') { if (!confirm(`Slette utvalget «${ut.navn}»? Bestandene påvirkes ikke.`)) return; slettUtvalg(P, ut.id); if (!aktivtUtvalg(P)) plukk = false; lagre(); tegn(); return; }
    if (h === 'plukk') { settPlukk(!plukk); return; }
    if (h === 'tom') { if (!confirm('Ta alle bestand ut av utvalget?')) return; ut.ider = []; lagre(); tegn(); return; }
    if (h === 'fjern') { veksle(ut, k.dataset.id); lagre(); tegn(); return; }
    if (h === 'vis') { velgBestand(k.dataset.id); return; }
    if (!liste.length) return;
    const s = oppsummer(liste, { inn: inn(), iAar });
    if (h === 'csv') { lastNed(filnavn(`${ut.navn.toLowerCase().replace(/[^a-z0-9æøå]+/g, '-')}.csv`), somCsv(liste, { inn: inn(), iAar }), 'text/csv'); return; }
    if (h === 'kopier') {
      const tekst = somTekst(ut, liste, s, { eiendom: P.eiendom?.navn || '', iAar });
      try { await navigator.clipboard.writeText(tekst); melding('Oppsummeringen er kopiert.'); } catch { prompt('Kopier teksten:', tekst); }
      return;
    }
    if (h === 'skriv') { skrivUt(ut, liste, s); return; }
    if (h === 'tiltak') {
      const type = panel.querySelector('[data-utv-felt="type"]').value; const aar = Number(panel.querySelector('[data-utv-felt="aar"]').value) || iAar;
      const nye = liste.filter((b) => !(b.tiltak || []).some((t) => t.type === type && t.aar === aar));
      if (!nye.length) { melding('Alle bestandene har allerede dette tiltaket dette året.'); return; }
      if (!confirm(`Legge inn ${TILTAKSTYPER[type].navn.toLowerCase()} i ${aar} for ${nye.length} bestand?`)) return;
      for (const b of nye) { b.tiltak = b.tiltak || []; b.tiltak.push({ id: nyId('t'), type, aar, prioritet: 2, status: 'planlagt', kommentar: `Fra utvalget «${ut.navn}»` }); }
      lagre(); tegn(); melding(`${TILTAKSTYPER[type].navn} lagt inn for ${nye.length} bestand.`);
    }
  });

  return {
    tegn,
    plukker: () => plukk,
    settPlukk,
    // Synlig: Bestand-fanen er åpen – utvalget markeres da i kartet.
    settSynlig(v) { synlig = !!v; },
    markert(id) { const ut = (plukk || synlig) && aktivtUtvalg(S()); return !!ut && ut.ider.includes(id); },
    erMed(id) { const ut = aktivtUtvalg(S()); return !!ut && ut.ider.includes(id); },
    harAktivt: () => !!aktivtUtvalg(S()),
    // Trykk på et bestand i kartet mens plukking er på. Gir true når trykket er brukt.
    klikkBestand(b) {
      if (!plukk) return false;
      const ut = aktivtUtvalg(S()); if (!ut) return false;
      const lagtTil = veksle(ut, b.id); lagre(); tegn();
      melding(`Bestand ${b.nr} ${lagtTil ? 'lagt i' : 'tatt ut av'} «${ut.navn}».`, 1800);
      return true;
    },
    // Avkrysning i bestandstabellen.
    sett(ider, med) { const P = S(); const ut = aktivtUtvalg(P) || nyttUtvalg(P); settMange(ut, ider, med); lagre(); tegn(); },
  };
}
