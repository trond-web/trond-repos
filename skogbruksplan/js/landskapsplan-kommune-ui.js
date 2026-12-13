// Kommune › ⛰ Eiendommer som må ha landskapsplan (PEFC krav 4). Kort i kommuneanalysen med søk, liste, kartlag
// og CSV. Logikken: landskapsplan-kommune.js.
import * as K from './landskapsplan-kommune.js';
import { PLIKT_DAA } from './landskapsplan.js';
import { lagreVerdi, hentVerdi } from './store.js';
import { fmt } from './charts.js';
import { lagLandskapsplanKommuneRapport } from './rapporter.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FARGE = { pliktig: '#c0392b', naer: '#d68910' };
const NAVN = { pliktig: 'Påkrevd', naer: 'Nær grensen' };

export function lagLandskapsplanKommuneUi({ kart, melding, el, lagPlanFor, visRapportHtml = () => {} }) {
  const lag = L.layerGroup(); const renderer = L.canvas({ padding: 0.3 });
  let data = null; let res = null; let arbeider = false; let stopp = false; let framdrift = null; let aktiv = false; let valgt = null; let antallPunkter = null;
  const nokkel = () => `landskapsplan-kommune:${data?.kommune?.nr}`;
  const aapen = () => el.open;

  function tegnKart() {
    lag.clearLayers();
    if (!aktiv || !aapen() || !res) { lag.remove(); return; }
    for (const e of res.eiendommer) {
      if (!e.geometri) continue;
      const v = e.tekst === valgt;
      L.geoJSON(e.geometri, { renderer, style: { color: v ? '#ffd400' : FARGE[e.status], weight: v ? 4 : 2, fillColor: FARGE[e.status], fillOpacity: 0.15 } })
        .bindTooltip(`${esc(e.tekst)}: ${fmt(e.storsteDaa)} daa skog`, { sticky: true })
        .on('click', () => { valgt = e.tekst; tegn(); tegnKart(); el.querySelector(`[data-lpk-rad="${CSS.escape(e.tekst)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); })
        .addTo(lag);
    }
    lag.addTo(kart);
  }

  function tegn() {
    const innhold = $('#komLpInnhold');
    if (!data) { innhold.innerHTML = '<p class="hint">Analyser en kommune først.</p>'; return; }
    const intro = `<p class="hint">Finner eiendommer i ${esc(data.kommune.navn)} med sammenhengende teig over ${fmt(PLIKT_DAA)} daa produktiv skog, der Norsk PEFC Skogstandard krever landskapsplan (krav 4). Skogarealet er fra SR16. Teiger av samme eiendom som ligger inntil ${K.SAMMENHENG_M} m fra hverandre (delt av vei eller bekk), regnes som sammenhengende. Bare gårds- og bruksnummer hentes – ingen eiere.</p>`;
    if (arbeider) {
      innhold.innerHTML = `${intro}<progress max="1" value="${framdrift?.andel ?? 0}"></progress><div class="hint">${esc(framdrift?.tekst || 'Starter …')}</div><div class="knapperad"><button type="button" class="knapp" data-lpk="stopp">Stopp</button></div>`;
      return;
    }
    if (!res) {
      innhold.innerHTML = `${intro}<div class="knapperad"><button type="button" class="knapp primar" data-lpk="sok">Søk i kommunen</button></div><p class="hint">Søket slår opp eiendommen for ca. ${fmt(antallPunkter ??= K.rutenettPunkter(data.flater, K.velgAvstand(data.flater)).length)} punkter i skogen hos Kartverket og tar noen minutter.</p>`;
      return;
    }
    const pl = res.eiendommer.filter((e) => e.status === 'pliktig'); const na = res.eiendommer.filter((e) => e.status === 'naer');
    innhold.innerHTML = `${intro}
      <div class="lpk-topp"><div class="lp-kpi" style="--farge:${FARGE.pliktig}"><b>${pl.length}</b><span>eiendommer med påkrevd landskapsplan</span></div>
        <div class="lp-kpi" style="--farge:${FARGE.naer}"><b>${na.length}</b><span>nær grensen (${fmt(K.NAER_DAA)}–${fmt(PLIKT_DAA)} daa)</span></div></div>
      <p class="hint">Søkt ${new Date(res.hentet).toLocaleDateString('nb-NO')}: ${fmt(res.punkter)} punkter med ${fmt(res.d)} m mellomrom, ${res.kandidater} eiendommer sjekket nøyaktig.${res.feil ? ` ${res.feil} oppslag feilet.` : ''}</p>
      ${res.eiendommer.length ? `<div class="lpk-liste">${res.eiendommer.map((e) => `<div class="lpk-rad ${e.tekst === valgt ? 'valgt' : ''}" data-lpk-rad="${esc(e.tekst)}">
          <span class="lpk-navn"><b>${esc(e.tekst)}</b> <span class="pefc-pille" style="--farge:${FARGE[e.status]}">${NAVN[e.status]}</span></span>
          <span class="lpk-tall">${fmt(e.storsteDaa)} daa</span>
          <span class="hint">${e.anslag ? `Anslag – ${esc(e.feil)}` : `Største sammenhengende skog${e.teigerIGruppe > 1 ? ` (${e.teigerIGruppe} teiger)` : ''}. Alle teiger: ${fmt(e.skogDaa)} daa i ${e.antallTeiger} ${e.antallTeiger === 1 ? 'teig' : 'teiger'}.`}${e.sameie ? ' Teig med flere matrikkelenheter (sameie).' : ''}</span>
          <span class="knapperad"><button type="button" class="knapp liten" data-lpk="vis" data-id="${esc(e.tekst)}">Vis</button><button type="button" class="knapp liten" data-lpk="plan" data-id="${esc(e.tekst)}">Lag skogbruksplan</button></span>
        </div>`).join('')}</div>` : '<div class="tom">Ingen eiendommer i kommunen er over eller nær grensen.</div>'}
      <div class="knapperad"><button type="button" class="knapp primar" data-lpk="rapport">Vis rapport</button><button type="button" class="knapp" data-lpk="pdf">Skriv ut / PDF</button><button type="button" class="knapp" data-lpk="csv">Last ned CSV</button><button type="button" class="knapp" data-lpk="sok">Søk på nytt</button></div>
      <p class="hint">Eiendommer som eies sammen med naboeiendommer, kan til sammen være over grensen uten å vises her – matrikkelen sier ikke hvem som eier hva. Skog utenfor kommunen er ikke med.</p>`;
  }

  async function sok() {
    if (arbeider || !data) return;
    arbeider = true; stopp = false; framdrift = null; res = null; tegn(); tegnKart();
    try {
      const r = await K.finnLandskapsplanEiendommer(data, { framdrift: (f) => { framdrift = f; if (arbeider) tegn(); }, avbryt: () => stopp });
      if (stopp) { melding('Søket ble stoppet.'); return; }
      res = r;
      try { await lagreVerdi(nokkel(), res); } catch { /* valgfritt */ }
      melding(`${res.eiendommer.filter((e) => e.status === 'pliktig').length} eiendommer i ${data.kommune.navn} må ha landskapsplan.`);
    } catch (e) { melding(`Søket feilet: ${e.message}`, 6000); } finally { arbeider = false; tegn(); tegnKart(); }
  }

  function csv() {
    const kol = ['Kommunenr', 'Gnr/bnr', 'Status', 'Største sammenhengende skog daa', 'Skog alle teiger daa', 'Teiger', 'Sameie'];
    const rader = res.eiendommer.map((e) => [e.kommunenr, e.tekst, NAVN[e.status], Math.round(e.storsteDaa), Math.round(e.skogDaa), e.antallTeiger ?? '', e.sameie ? 'Ja' : '']);
    const innhold = `﻿${[kol, ...rader].map((r) => r.join(';')).join('\n')}`;
    const url = URL.createObjectURL(new Blob([innhold], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `landskapsplan-${data.kommune.navn}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  el.addEventListener('toggle', () => { tegn(); tegnKart(); });
  el.addEventListener('click', (e) => {
    const k = e.target.closest('[data-lpk]'); if (!k) return;
    const h = k.dataset.lpk; const x = res?.eiendommer.find((y) => y.tekst === k.dataset.id);
    if (h === 'sok') sok();
    if (h === 'stopp') stopp = true;
    if (h === 'csv') csv();
    if ((h === 'rapport' || h === 'pdf') && res) visRapportHtml(lagLandskapsplanKommuneRapport(res, data.kommune), { tittel: `Landskapsplan – ${data.kommune.navn}`, csv, skrivUt: h === 'pdf' });
    if (h === 'vis' && x) { valgt = x.tekst; tegn(); tegnKart(); if (x.geometri) kart.fitBounds(L.geoJSON(x.geometri).getBounds(), { padding: [30, 30] }); }
    if (h === 'plan' && x && confirm(`Lage skogbruksplan for gnr/bnr ${x.tekst}? Planen som er åpen, lagres først.`)) lagPlanFor({ kommunenr: x.kommunenr, gnr: x.gnr, bnr: x.bnr, fnr: x.fnr });
  });

  return {
    async nyData(d) {
      data = d; res = null; valgt = null; antallPunkter = null;
      try { const r = await hentVerdi(nokkel()); if (r?.eiendommer && data === d) res = r; } catch { /* ikke lagret */ }
      tegn(); tegnKart();
    },
    vis() { aktiv = true; tegnKart(); },
    skjul() { aktiv = false; tegnKart(); },
  };
}
