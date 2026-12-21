// Kommune › 🌲 Eiendommer med hogstkvantum. Kort i kommuneanalysen for innkjøpere og rådgivere: brukeren angir
// minste hogstkvantum, og søket viser eiendommene (gnr/bnr) der de hogstmodne flatene har minst så mye. Logikken:
// hogstkvantum-kommune.js. Serveren (/api/hogstsok) gir tillatelse og logger hvem, når, kommune, grense og antall
// treff – aldri hvilke eiendommer. Listen kan ikke lastes ned, og den sorteres på matrikkelnummer, ikke volum.
import * as H from './hogstkvantum-kommune.js';
import { fmt } from './charts.js';
import { API } from './plan-synk.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TRESLAG = { G: 'Gran', F: 'Furu', L: 'Lauv' };
const FARGE = '#1f7a4d';
const rund = (m3) => Math.round(m3 / 10) * 10;

export function lagHogstkvantumKommuneUi({ kart, melding, el, api = API, hogstFlater, lagPlanFor }) {
  const lag = L.layerGroup(); const renderer = L.canvas({ padding: 0.3 });
  let data = null; let res = null; let arbeider = false; let stopp = false; let framdrift = null; let aktiv = false; let valgt = null;
  let minM3 = H.STANDARD_M3; let treslag = ['G', 'F', 'L']; let tilgang = null; let reservert = []; let erAdmin = false; // tilgang: null = ukjent, true, eller feiltekst
  const aapen = () => el.open;
  const innhold = () => $('#komHkInnhold');

  async function sjekkTilgang() {
    if (tilgang !== null) return;
    try {
      const r = await fetch(`${api}/api/hogstsok`, { credentials: 'same-origin' });
      if (r.ok) { const d = await r.json().catch(() => ({})); tilgang = true; reservert = d.reservert || []; erAdmin = !!d.admin; } else { const d = await r.json().catch(() => ({})); tilgang = d.feil || `Serveren svarte ${r.status}`; }
    } catch { tilgang = 'Ingen kontakt med SkogIQ-serveren.'; }
    tegn();
  }

  function tegnKart() {
    lag.clearLayers();
    if (!aktiv || !aapen() || !res) { lag.remove(); return; }
    for (const e of res.eiendommer) {
      if (!e.geometri) continue;
      const v = e.tekst === valgt;
      L.geoJSON(e.geometri, { renderer, style: { color: v ? '#ffd400' : FARGE, weight: v ? 4 : 2, fillColor: FARGE, fillOpacity: 0.12 } })
        .bindTooltip(`Gnr/bnr ${esc(e.tekst)}: ca. ${fmt(rund(e.m3))} m³ hogstmodent`, { sticky: true })
        .on('click', () => { valgt = e.tekst; tegn(); tegnKart(); el.querySelector(`[data-hk-rad="${CSS.escape(e.tekst)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); })
        .addTo(lag);
    }
    lag.addTo(kart);
  }

  function skjema() {
    return `<div class="skjema to-kol hk-skjema">
        <label>Minste hogstkvantum (m³) <input type="number" min="${H.MIN_M3}" step="100" value="${minM3}" data-hk-min></label>
        <fieldset class="hk-treslag"><legend>Treslag</legend>${Object.entries(TRESLAG).map(([k, n]) => `<label><input type="checkbox" data-hk-ts="${k}" ${treslag.includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</fieldset>
      </div>`;
  }

  function tegn() {
    const inn = innhold(); if (!inn) return;
    if (!data) { inn.innerHTML = '<p class="hint">Analyser en kommune først.</p>'; return; }
    const intro = `<p class="hint">Finner eiendommer i ${esc(data.kommune.navn)} der de hogstmodne flatene (sluttavvirkning, utenom MiS og vern, med filtrene for vei, natur og kulturminner) til sammen har minst valgt volum. Volumet er et anslag fra SR16 uten bark – kontroller mot flyfoto og befaring. Bare gårds- og bruksnummer vises, aldri eiere.</p>`;
    if (tilgang === null) { inn.innerHTML = `${intro}<p class="hint">Sjekker tilgang …</p>`; return; }
    if (tilgang !== true) { inn.innerHTML = `${intro}<p class="advarsel">${esc(tilgang)}</p>`; return; }
    if (arbeider) {
      inn.innerHTML = `${intro}<progress max="1" value="${framdrift?.andel ?? 0}"></progress><div class="hint">${esc(framdrift?.tekst || 'Starter …')}</div><div class="knapperad"><button type="button" class="knapp" data-hk="stopp">Stopp</button></div>`;
      return;
    }
    const personvern = `<p class="hint hk-personvern">🔒 Søket er for innkjøpere og rådgivere. Hvem som søker, når, i hvilken kommune, grensen og antall treff logges (ikke hvilke eiendommer) og lagres i 12 måneder. Listen kan ikke lastes ned. Skogeierne vet ikke at eiendommen vises her – ta kontakt på en respektfull måte, og respekter et nei. Skogeiere som ikke vil være med, kan reservere seg${reservert.length ? ` (${reservert.length} reservert)` : ''}. Se <a href="personvern.html" target="_blank" rel="noopener">personvernerklæringen</a>.</p>`;
    const adminSkjema = erAdmin ? `<div class="hk-admin"><h4 class="undertittel">Reservasjoner (administrator)</h4><p class="hint">Skogeiere som protesterer, tas aldri med i søket. Skriv kommunenummer og gnr/bnr, f.eks. 3035-12/3.</p>
      <div class="knapperad"><input data-hk-res placeholder="3035-12/3" size="14"><button type="button" class="knapp liten" data-hk="reserver">Reserver</button><button type="button" class="knapp liten" data-hk="opphev">Opphev</button></div>
      ${reservert.length ? `<p class="hint">${reservert.map(esc).join(', ')}</p>` : ''}</div>` : '';
    const sokKnapp = `<div class="knapperad"><button type="button" class="knapp primar" data-hk="sok">${res ? 'Søk på nytt' : 'Søk i kommunen'}</button></div>`;
    if (!res) { inn.innerHTML = `${intro}${skjema()}${sokKnapp}${personvern}${adminSkjema}`; return; }
    inn.innerHTML = `${intro}${skjema()}${sokKnapp}
      <div class="lpk-topp"><div class="lp-kpi" style="--farge:${FARGE}"><b>${res.eiendommer.length}</b><span>eiendommer med minst ${fmt(res.minM3)} m³ hogstmodent</span></div></div>
      <p class="hint">Søkt ${new Date(res.hentet).toLocaleDateString('nb-NO')}: ${fmt(res.punkter)} punkter med ${fmt(res.d)} m mellomrom, ${res.kandidater} eiendommer regnet nøyaktig.${res.feil ? ` ${res.feil} oppslag feilet.` : ''} Sortert på gårds- og bruksnummer.</p>
      ${res.eiendommer.length ? `<div class="lpk-liste">${res.eiendommer.map((e) => `<div class="lpk-rad ${e.tekst === valgt ? 'valgt' : ''}" data-hk-rad="${esc(e.tekst)}">
          <span class="lpk-navn"><b>Gnr/bnr ${esc(e.tekst)}</b>${e.sameie ? ' <span class="hint">(teig i sameie)</span>' : ''}</span>
          <span class="lpk-tall">ca. ${fmt(rund(e.m3))} m³</span>
          <span class="hint">${e.anslag ? `Anslag – ${esc(e.feil)}` : `${fmt(e.daa)} daa hogstmoden skog · ${Object.entries(e.perTreslag).filter(([, v]) => v > 0).map(([k, v]) => `${TRESLAG[k] || k} ${fmt(rund(v))} m³`).join(' · ')}`}</span>
          <span class="knapperad"><button type="button" class="knapp liten" data-hk="vis" data-id="${esc(e.tekst)}">Vis</button><button type="button" class="knapp liten" data-hk="plan" data-id="${esc(e.tekst)}">Lag skogbruksplan</button></span>
        </div>`).join('')}</div>` : `<div class="tom">Ingen eiendommer i kommunen har så mye hogstmoden skog i analysen.</div>`}
      ${personvern}${adminSkjema}`;
  }

  async function sok() {
    if (arbeider || !data) return;
    const flater = H.velgFlater(hogstFlater(), { treslag });
    if (!(minM3 >= H.MIN_M3)) { melding(`Minste hogstkvantum er ${H.MIN_M3} m³.`); return; }
    if (!treslag.length) { melding('Velg minst ett treslag.'); return; }
    if (!flater.length) { melding('Ingen hogstmodne flater med disse filtrene.'); return; }
    let id = null;
    try {
      const r = await fetch(`${api}/api/hogstsok`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kommunenr: data.kommune.nr, minM3 }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { melding(d.feil || `Serveren svarte ${r.status}`, 6000); if (r.status === 403) { tilgang = d.feil; tegn(); } return; }
      id = d.id;
    } catch { melding('Ingen kontakt med SkogIQ-serveren.'); return; }
    arbeider = true; stopp = false; framdrift = null; res = null; valgt = null; tegn(); tegnKart();
    try {
      const r = await H.finnEiendommer(flater, { minM3, reservert, framdrift: (f) => { framdrift = f; if (arbeider) tegn(); }, avbryt: () => stopp });
      if (stopp) { melding('Søket ble stoppet.'); return; }
      res = r;
      fetch(`${api}/api/hogstsok`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, treff: res.eiendommer.length }) }).catch(() => {});
      melding(`${res.eiendommer.length} eiendommer i ${data.kommune.navn} har minst ${fmt(minM3)} m³ hogstmoden skog.`);
    } catch (e) { melding(`Søket feilet: ${e.message}`, 6000); } finally { arbeider = false; tegn(); tegnKart(); }
  }

  el.addEventListener('toggle', () => { if (aapen()) sjekkTilgang(); tegn(); tegnKart(); });
  el.addEventListener('change', (e) => {
    if (e.target.matches('[data-hk-min]')) minM3 = Number(e.target.value);
    if (e.target.matches('[data-hk-ts]')) treslag = [...el.querySelectorAll('[data-hk-ts]:checked')].map((x) => x.dataset.hkTs);
  });
  el.addEventListener('click', (e) => {
    const k = e.target.closest('[data-hk]'); if (!k) return;
    const h = k.dataset.hk; const x = res?.eiendommer.find((y) => y.tekst === k.dataset.id);
    if (h === 'sok') sok();
    if (h === 'stopp') stopp = true;
    if ((h === 'reserver' || h === 'opphev') && erAdmin) {
      const v = el.querySelector('[data-hk-res]')?.value.trim();
      fetch(`${api}/api/hogstsok`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reserver: v, paa: h === 'reserver' }) })
        .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) { melding(d.feil || `Serveren svarte ${r.status}`); return; } reservert = d.reservert || []; if (res) res.eiendommer = res.eiendommer.filter((x) => !reservert.includes(`${x.kommunenr}-${x.tekst}`)); melding(h === 'reserver' ? `${v} er reservert mot søket.` : `Reservasjonen for ${v} er opphevet.`); tegn(); tegnKart(); })
        .catch(() => melding('Ingen kontakt med SkogIQ-serveren.'));
    }
    if (h === 'vis' && x) { valgt = x.tekst; tegn(); tegnKart(); if (x.geometri) kart.fitBounds(L.geoJSON(x.geometri).getBounds(), { padding: [30, 30] }); }
    if (h === 'plan' && x && confirm(`Lage skogbruksplan for gnr/bnr ${x.tekst}? Planen som er åpen, lagres først.`)) lagPlanFor({ kommunenr: x.kommunenr, gnr: x.gnr, bnr: x.bnr, fnr: x.fnr });
  });

  return {
    // Resultatet lagres ikke – en ny kommune eller nye kriterier gir et tomt kort.
    nyData(d) { data = d; res = null; valgt = null; tegn(); tegnKart(); },
    vis() { aktiv = true; tegnKart(); },
    skjul() { aktiv = false; tegnKart(); },
  };
}
