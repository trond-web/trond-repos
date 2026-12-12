// Admin: eksterne miljødatatjenester (WMS, ArcGIS REST, OGC API Features). Administrator limer inn adressen, henter
// lagene fra tjenesten, bygger filteret fra feltene og verdiene i tjenesten, tester det, og velger visning og hvor
// tjenesten skal brukes (kart, SkogIQ Felt, PEFC-miljødata). Lagres på serveren (miljo-overvaking.js).
import { TYPER, PEFC_TYPER } from './miljo-eksterne.js';
import { OBJEKTTYPER } from './pefc.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tall = (n) => (n == null ? '–' : Number(n).toLocaleString('nb-NO'));
const NY = () => ({ type: 'wms', url: '', navn: '', eier: '', ikon: '🗺', beskrivelse: '', kildetekst: '', lag: [], filter: '', vis: true, overvak: true, wms: { versjon: '1.3.0', stiler: '', format: 'image/png' }, visning: { opasitet: 0.7, minZoom: 0, maxZoom: 22, standardPaa: false, farge: '#d0457a', tegnforklaring: '' }, bruk: { kart: true, felt: true, pefc: false }, pefc: { type: null, navnFelt: '', lenkeFelt: '', datoFelt: '' } });
// Filterverdi i SQL/CQL: tall som de er, tekst i enkle anførselstegn.
const verdi = (v) => (typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

export function lagEksternEditor({ kall, ferdig }) {
  let t = null; let info = null; let el = null; let melding = '';

  const felt = (navn, html, hint = '') => `<label style="display:grid;gap:3px;font-size:13px"><span><b>${navn}</b>${hint ? ` <span class="hint">${hint}</span>` : ''}</span>${html}</label>`;
  const inp = (k, v, extra = '') => `<input data-e="${k}" value="${esc(v)}" ${extra} style="font:inherit;font-size:13px;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);width:100%">`;
  const sel = (k, valg, v) => `<select data-e="${k}" style="width:100%;max-width:100%">${valg.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  const boks = (k, v, tekst) => `<label style="display:inline-flex;gap:5px;align-items:center;margin:2px 14px 2px 0;font-size:13.5px"><input type="checkbox" data-e="${k}" ${v ? 'checked' : ''}>${esc(tekst)}</label>`;
  const feltValg = (k, v) => sel(k, [['', '– ingen –'], ...(info?.felter || []).map((f) => [f.navn, f.tittel !== f.navn ? `${f.tittel} (${f.navn})` : f.navn])], v);
  const grid = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:8px 0';
  const seksjon = (tittel, html) => `<fieldset style="border:1px solid var(--border);border-radius:12px;padding:8px 12px;margin:0 0 10px"><legend style="padding:0 6px;font-weight:700;font-size:14px">${tittel}</legend>${html}</fieldset>`;

  function tegn() {
    if (!el || !t) return;
    const ty = TYPER[t.type]; const vektor = t.type === 'ogcapi' || (t.type === 'arcgis' && (info?.vektor || /FeatureServer\/?$/i.test(t.url)));
    el.innerHTML = `<div class="kort" style="border:2px solid var(--accent)"><h2>${t.id ? `Endre «${esc(t.navn)}»` : 'Legg til ekstern tjeneste'}</h2>
      ${seksjon('1. Tjenesten', `<div style="${grid}">${felt('Type', sel('type', Object.entries(TYPER).map(([k, v]) => [k, v.navn]), t.type))}
        ${felt('Adresse (https)', inp('url', t.url, `placeholder="${t.type === 'wms' ? 'https://…/wms' : t.type === 'arcgis' ? 'https://…/arcgis/rest/services/…/MapServer' : 'https://…/ogc/features'}"`))}</div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" data-e-hent>Hent lag fra tjenesten</button><span class="hint">${info ? `${esc(info.tittel || 'Tjenesten svarte')} · ${info.lag.length} lag${info.versjon ? ` · WMS ${esc(info.versjon)}` : ''}${info.vektor ? ' · vektor (FeatureServer)' : ''}${t.type === 'wms' && info.crs3857 === false ? ' · <b>støtter kanskje ikke EPSG:3857</b>' : ''}` : 'Henter lagliste, felt og verdier via SkogIQ-serveren.'}</span></div>
        ${info?.lag?.length ? `<div style="max-height:220px;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 8px;margin-top:8px">${info.lag.map((l) => `<label style="display:flex;gap:6px;font-size:13px;padding:1px 0"><input type="checkbox" data-e-lag value="${esc(l.id)}" ${t.lag.includes(l.id) ? 'checked' : ''}>${esc(l.navn || l.id)} <span class="hint">${esc(l.id)}</span></label>`).join('')}</div>` : t.lag.length ? `<p class="hint">Valgte lag: ${esc(t.lag.join(', '))}</p>` : ''}`)}
      ${seksjon('2. Navn og kilde', `<div style="${grid}">${felt('Navn i løsningen', inp('navn', t.navn))}${felt('Eier / leverandør', inp('eier', t.eier))}${felt('Ikon', inp('ikon', t.ikon, 'maxlength="4"'))}${felt('Kildetekst', inp('kildetekst', t.kildetekst), 'vises i kartet')}</div>${felt('Beskrivelse', inp('beskrivelse', t.beskrivelse))}`)}
      ${seksjon('3. Filter', `${felt(`Filter <span class="hint">(${esc(ty.filter)})</span>`, `<textarea data-e="filter" rows="2" style="font:13px ui-monospace,monospace;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);width:100%">${esc(t.filter)}</textarea>`, 'tomt = alt')}
        ${t.type !== 'wms' && info?.felter?.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><span style="font-size:13px"><b>Bygg filter:</b> felt</span>${feltValg('byggFelt', t._byggFelt || '')}<button type="button" data-e-verdier>Hent verdier</button></div>
          ${info.verdier ? `<div style="max-height:180px;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 8px;margin-top:6px">${info.verdier.length ? info.verdier.map((v) => `<label style="display:inline-flex;gap:5px;margin:2px 12px 2px 0;font-size:13px"><input type="checkbox" data-e-verdi value="${esc(JSON.stringify(v))}">${esc(v)}</label>`).join('') : '<span class="hint">Fant ingen verdier.</span>'}</div>
          <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap"><button type="button" data-e-bygg="erstatt">Bruk valgte verdier som filter</button><button type="button" data-e-bygg="og">Legg til med OG</button><button type="button" data-e-bygg="eller">Legg til med ELLER</button><button type="button" data-e-bygg="ikke">Utelat valgte verdier</button></div>` : ''}` : t.type === 'wms' ? '<p class="hint">WMS-filter krever at tjenesten støtter CQL_FILTER (GeoServer). Ellers velges utvalget med lag og stiler.</p>' : '<p class="hint">Hent lag og velg et lag for å bygge filteret fra feltene i tjenesten.</p>'}
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap"><button type="button" data-e-test>Test tjenesten og filteret</button><span data-e-testsvar class="hint">${info?.virker === true ? `✓ Virker${info.antall != null ? ` · ${tall(info.antall)} objekter${t.filter ? `, ${tall(info.filtrert)} med filteret` : ''}` : ''}` : info?.virker === false ? `<span class="feil">✗ ${esc(info.melding)}</span>` : ''}</span></div>`)}
      ${seksjon('4. Visning i kartet', `<div style="${grid}">${felt('Gjennomsiktighet', `<input type="range" data-e="visning.opasitet" min="0.1" max="1" step="0.05" value="${t.visning.opasitet}">`, `${Math.round(t.visning.opasitet * 100)} % dekkende`)}
        ${felt('Vises fra zoom', inp('visning.minZoom', t.visning.minZoom, 'type="number" min="0" max="20"'), '0 = alltid')}${felt('Til zoom', inp('visning.maxZoom', t.visning.maxZoom, 'type="number" min="1" max="22"'))}
        ${vektor ? felt('Farge', `<input type="color" data-e="visning.farge" value="${esc(t.visning.farge)}">`) : ''}${felt('Tegnforklaring', inp('visning.tegnforklaring', t.visning.tegnforklaring), 'kort tekst')}
        ${t.type === 'wms' ? `${felt('WMS-versjon', sel('wms.versjon', [['1.3.0', '1.3.0'], ['1.1.1', '1.1.1']], t.wms.versjon))}${felt('Stiler', inp('wms.stiler', t.wms.stiler), 'kommaseparert, tomt = standard')}${felt('Bildeformat', sel('wms.format', [['image/png', 'PNG (gjennomsiktig)'], ['image/jpeg', 'JPEG']], t.wms.format))}` : ''}</div>
        <div>${boks('visning.standardPaa', t.visning.standardPaa, 'Slått på i kartet som standard (brukeren kan slå av)')}</div>`)}
      ${seksjon('5. Hvor tjenesten brukes', `<div>${boks('vis', t.vis, 'Vis i løsningen')}${boks('bruk.kart', t.bruk.kart, 'Kartlag i fullversjonen (og kartbilde/PDF)')}${boks('bruk.felt', t.bruk.felt, 'SkogIQ Felt')}${boks('overvak', t.overvak, 'Overvåk tjenesten')}</div>
        ${ty.objekter ? `<div style="margin-top:6px">${boks('bruk.pefc', t.bruk.pefc, 'PEFC-miljødata: hent objekter på eiendommen')}</div>
          <div style="${grid};${t.bruk.pefc ? '' : 'opacity:.5'}">${felt('Objekttype i PEFC', sel('pefc.type', [['', '– velg –'], ...PEFC_TYPER.map((k) => [k, `${OBJEKTTYPER[k]?.navn || k} (krav ${(OBJEKTTYPER[k]?.krav || []).join(', ')})`])], t.pefc.type || ''))}
          ${felt('Navnefelt', info?.felter ? feltValg('pefc.navnFelt', t.pefc.navnFelt) : inp('pefc.navnFelt', t.pefc.navnFelt))}${felt('Lenkefelt (faktaark)', info?.felter ? feltValg('pefc.lenkeFelt', t.pefc.lenkeFelt) : inp('pefc.lenkeFelt', t.pefc.lenkeFelt))}${felt('Datofelt', info?.felter ? feltValg('pefc.datoFelt', t.pefc.datoFelt) : inp('pefc.datoFelt', t.pefc.datoFelt))}</div>` : '<p class="hint">WMS gir bare kartbilder, ikke objekter til PEFC.</p>'}`)}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" data-e-lagre style="background:var(--accent);color:#fff;border-color:var(--accent)">Lagre tjenesten</button><button type="button" data-e-avbryt>Avbryt</button><span class="feil">${esc(melding)}</span></div>
      <p class="hint">Alt hentes via SkogIQ-serveren: tjenesten ser bare kartutsnittet, aldri hvem brukeren er. Bare offentlige https-adresser godtas.</p></div>`;
  }

  // Leser skjemaet inn i t (uten å tegne på nytt).
  function les() {
    for (const i of el.querySelectorAll('[data-e]')) {
      const k = i.dataset.e; if (k === 'byggFelt') { t._byggFelt = i.value; continue; }
      const v = i.type === 'checkbox' ? i.checked : i.type === 'range' || i.type === 'number' ? Number(i.value) : i.value;
      const [a, b] = k.split('.'); if (b) t[a] = { ...t[a], [b]: v === '' && a === 'pefc' && b === 'type' ? null : v }; else t[a] = v;
    }
    const lag = [...el.querySelectorAll('[data-e-lag]')]; if (lag.length) t.lag = lag.filter((x) => x.checked).map((x) => x.value);
  }
  async function prov(ekstra = {}) {
    les(); melding = '';
    try { info = { ...(info || {}), verdier: undefined, ...(await kall('/api/admin/miljo/ekstern/prov', { method: 'POST', body: JSON.stringify({ type: t.type, url: t.url, lag: t.lag, filter: t.filter, ...ekstra }) })) }; t.url = info.url; if (!t.navn && info.tittel) t.navn = info.tittel.slice(0, 80); if (!t.eier && info.eier) t.eier = info.eier; if (info.versjon && t.type === 'wms') t.wms.versjon = info.versjon; } catch (e) { melding = e.message; info = info && { ...info, virker: false, melding: e.message }; }
    tegn();
  }

  function kobl() {
    el.addEventListener('click', async (e) => {
      const k = e.target.closest('button'); if (!k) return;
      if (k.matches('[data-e-hent]')) { k.disabled = true; k.textContent = 'Henter …'; info = null; await prov(); return; }
      if (k.matches('[data-e-test]')) { k.disabled = true; k.textContent = 'Tester …'; await prov(); return; }
      if (k.matches('[data-e-verdier]')) { les(); if (!t._byggFelt) return; k.disabled = true; await prov({ felt: t._byggFelt }); return; }
      if (k.dataset.eBygg) {
        les(); const valgt = [...el.querySelectorAll('[data-e-verdi]:checked')].map((x) => JSON.parse(x.value)); if (!valgt.length || !t._byggFelt) return;
        const del = `${t._byggFelt} ${k.dataset.eBygg === 'ikke' ? 'NOT IN' : 'IN'} (${valgt.map(verdi).join(',')})`;
        t.filter = k.dataset.eBygg === 'erstatt' || !t.filter ? del : k.dataset.eBygg === 'eller' ? `(${t.filter}) OR ${del}` : `(${t.filter}) AND ${del}`;
        if (info) info = { ...info, virker: undefined }; tegn(); return;
      }
      if (k.matches('[data-e-avbryt]')) { t = null; el.innerHTML = ''; return; }
      if (k.matches('[data-e-lagre]')) {
        les(); const { _byggFelt, ...ut } = t; k.disabled = true;
        try { const d = await kall('/api/admin/miljo/ekstern', { method: 'PUT', body: JSON.stringify({ tjeneste: ut }) }); t = null; el.innerHTML = ''; ferdig(d); } catch (x) { melding = x.message; tegn(); }
      }
    });
    el.addEventListener('change', (e) => {
      if (e.target.matches('[data-e="type"]')) { les(); info = null; t.lag = []; t.filter = ''; tegn(); return; }
      if (e.target.matches('[data-e="bruk.pefc"], [data-e="visning.opasitet"]')) { les(); tegn(); return; }
      if (e.target.matches('[data-e="filter"]')) { les(); if (info?.virker != null) { info = { ...info, virker: undefined }; const ts = el.querySelector('[data-e-testsvar]'); if (ts) ts.textContent = 'Filteret er endret – test på nytt'; } return; }
      if (e.target.matches('[data-e-lag]')) { les(); if (info) prov(); }
    });
  }

  return {
    apne(rot, tjeneste = null, { melding: m = '' } = {}) {
      el = rot; if (!el.dataset.koblet) { kobl(); el.dataset.koblet = '1'; }
      t = tjeneste ? JSON.parse(JSON.stringify({ ...NY(), ...tjeneste })) : NY(); info = null; melding = m; tegn();
      el.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      if (tjeneste) prov();
    },
  };
}

// Listen over eksterne tjenester i admin.
export function eksternListe(d) {
  const ekst = d.eksterne || [];
  return `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h2 style="margin:0">🌐 Eksterne miljødatatjenester</h2><button type="button" data-e-ny ${ekst.length >= (d.maksTjenester || 30) ? 'disabled' : ''}>+ Legg til tjeneste</button></div>
    <p class="hint">Legg til WMS-, ArcGIS- eller OGC API-tjenester med miljødata, for eksempel fra kommunen, fylket eller en forskningsinstitusjon. De vises som kartlag, i SkogIQ Felt og i PEFC-miljødata, og overvåkes som de faste kildene ovenfor.</p>
    ${ekst.length ? `<div class="tabell"><table><thead><tr><th>Tjeneste</th><th>Type</th><th>Lag og filter</th><th>Brukes i</th><th></th></tr></thead><tbody>${ekst.map((t) => `<tr><td class="navn"><b>${esc(t.ikon)} ${esc(t.navn)}</b>${t.vis ? '' : ' <span class="pille glemt">skjult</span>'}<br><span class="hint">${esc(t.eier || '')}${t.eier ? ' · ' : ''}${esc(new URL(t.url).hostname)}</span></td>
      <td>${esc(TYPER[t.type]?.navn.split(' (')[0] || t.type)}${t.vektor ? '<br><span class="hint">vektor</span>' : ''}</td>
      <td style="white-space:normal;max-width:280px">${esc(t.lag.join(', '))}${t.filter ? `<br><code style="font-size:11.5px">${esc(t.filter.length > 90 ? `${t.filter.slice(0, 90)} …` : t.filter)}</code>` : ''}</td>
      <td style="white-space:normal">${[t.bruk.kart && 'Kart', t.bruk.felt && 'Felt', t.bruk.pefc && `PEFC (${esc(OBJEKTTYPER[t.pefc.type]?.navn || t.pefc.type)})`].filter(Boolean).join(', ') || '–'}${t.visning.standardPaa ? '<br><span class="hint">på som standard</span>' : ''}<br><span class="hint">endret ${t.endret ? new Date(t.endret).toLocaleDateString('nb-NO') : '–'}${t.av ? ` av ${esc(t.av)}` : ''}</span></td>
      <td style="white-space:nowrap"><button type="button" data-e-endre="${esc(t.id)}">Endre</button> <button type="button" data-e-vis="${esc(t.id)}">${t.vis ? 'Skjul' : 'Vis'}</button> <button type="button" class="fare" data-e-slett="${esc(t.id)}">Slett</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Ingen eksterne tjenester ennå.</p>'}`;
}
