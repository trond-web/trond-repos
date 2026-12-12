// Kommune › 🛰 Nye hogstflater: eget valg i kommunefanen. Finner alle flater i kommunen som er hogd i perioden
// (Sentinel-2 via SkogIQ-serveren, AR5 fra NIBIO som skogmaske). Kart, liste, gnr/bnr ved klikk, satellittbilde
// før og etter, og eksport som GeoJSON og CSV. Logikken: nye-hogstflater.js.
import * as H from './nye-hogstflater.js';
import { hentKommunegrense } from './kommuneanalyse.js';
import { API } from './plan-synk.js';
import { lagreVerdi, hentVerdi } from './store.js';
import { fmt } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const des = (v, d = 1) => (v == null ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d }));
const AAR_FARGE = ['#d6136e', '#f08a24', '#7a4fd6', '#1a9bb0']; // nyest først – skiller seg fra naturtype- og MiS-lagene
const MAKS_RADER = 300;

async function dekodPng(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`NIBIO svarte ${r.status}`);
  const bmp = await createImageBitmap(await r.blob());
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0);
  return { w: bmp.width, h: bmp.height, data: x.getImageData(0, 0, bmp.width, bmp.height).data };
}
const vent = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
async function hentRa(aar, z, x, y, forsok = 0) {
  const r = await fetch(`${API}/api/sentinel2/ra/${aar}/${z}/${x}/${y}`);
  if (r.status === 204) return null;
  if ((r.status === 429 || r.status === 502) && forsok < 3) { await vent(4000 * (forsok + 1)); return hentRa(aar, z, x, y, forsok + 1); }
  if (!r.ok) throw new Error(r.status === 429 ? 'For mange forespørsler. Prøv igjen om litt.' : 'Fikk ikke hentet satellittdata.');
  const d = new Uint8Array(await r.arrayBuffer()); return d.length === H.FLIS * H.FLIS ? d : null;
}

export function lagHogstflaterUi({ kart, melding, eiendomIPunkt, el, visVanlig }) {
  const lag = L.layerGroup(); const renderer = L.canvas({ padding: 0.3 });
  let aapen = false; let kommune = null; let grense = null; let res = null; let arbeider = false; let stopp = false; let framdrift = null;
  let periode = 1; let minDaa = H.STANDARD.minDaa; let bareSkog = true; let sortering = 'areal'; let aarFilter = null; let bilde = 'kart';
  const eiendom = new Map(); const flateLag = new Map(); let bildeLag = null;
  const naaAar = H.sisteSommer();
  const nokkel = () => `hogstflater:${kommune?.nr}:${periode}:${naaAar}`;
  const farge = (f) => (res?.periode > 1 ? AAR_FARGE[(res.naaAar - (f.hogstAar ?? res.naaAar)) % AAR_FARGE.length] : AAR_FARGE[0]);
  const liste = () => {
    if (!res) return [];
    let l = res.flater.filter((f) => f.areal >= minDaa && (!aarFilter || f.hogstAar === aarFilter));
    if (sortering === 'nyest') l = l.slice().sort((a, b) => (b.hogstAar ?? 0) - (a.hogstAar ?? 0) || b.areal - a.areal);
    else if (sortering === 'nord') l = l.slice().sort((a, b) => b.senter[1] - a.senter[1]);
    return l;
  };

  // ---------- kart
  function settBilde() {
    bildeLag?.remove(); bildeLag = null;
    if (!aapen || bilde === 'kart' || !res) return;
    const aar = bilde === 'naa' ? res.naaAar : res.forAar;
    if (!kart.getPane('nhBilde')) { kart.createPane('nhBilde'); kart.getPane('nhBilde').style.zIndex = 250; } // over bakgrunnskartet, under flatene
    bildeLag = L.tileLayer(`${API}/api/sentinel2/bilde/${aar}/{z}/{x}/{y}.png`, { pane: 'nhBilde', minZoom: 13, maxNativeZoom: 16, maxZoom: 22, attribution: `Inneholder modifiserte Copernicus Sentinel-data ${aar} (AWS Open Data)` }).addTo(kart);
    if (kart.getZoom() < 13) melding('Satellittbildet vises når du zoomer inn (fra ca. 1:70 000).', 4000);
  }
  function tegnKart() {
    lag.clearLayers(); flateLag.clear(); if (!aapen) return;
    if (grense) L.geoJSON(grense, { style: { color: '#1b1c19', weight: 2, fill: false }, interactive: false, renderer }).addTo(lag);
    for (const f of liste()) {
      const l = L.geoJSON(f.geometri, { renderer, style: { color: farge(f), weight: 1.5, fillColor: farge(f), fillOpacity: bilde === 'kart' ? 0.55 : 0.08 } });
      l.on('click', (e) => { L.DomEvent.stop(e); visPopup(f); });
      l.addTo(lag); flateLag.set(f.id, l);
    }
  }
  function legend() {
    const lg = document.getElementById('kartLegend'); if (!lg || !aapen) return;
    const aar = res?.periode > 1 ? Array.from({ length: res.periode }, (_, i) => res.naaAar - i) : null;
    lg.innerHTML = `<div class="legend-innhold"><b>Nye hogstflater${res ? ` ${res.forAar}–${res.naaAar}` : ''}</b>${aar ? aar.map((a) => `<div><i style="background:${AAR_FARGE[(res.naaAar - a) % AAR_FARGE.length]}"></i>Hogd ${a - 1}–${a}</div>`).join('') : `<div><i style="background:${AAR_FARGE[0]}"></i>Hogd siste år</div>`}<div><i style="background:transparent;border:2px solid #1b1c19"></i>Kommunegrense</div><div class="hint">Sentinel-2 (Copernicus) · AR5 (NIBIO)</div></div>`;
  }

  // ---------- popup og eiendom
  function eiendomHtml(f) {
    const e = eiendom.get(f.id);
    if (e === undefined) return `<button type="button" class="knapp liten" data-nh-eiendom="${esc(f.id)}">Finn gnr/bnr</button>`;
    if (e === null) return '<span class="hint">Slår opp gårds- og bruksnummer …</span>';
    if (!e.length) return '<span class="hint">Fant ingen eiendom midt i flaten.</span>';
    return e.map((x) => `<div class="kom-eiendom-rad">Gnr/bnr <b>${esc(x.tekst)}</b> <button type="button" class="knapp liten primar" data-lag-plan='${esc(JSON.stringify(x))}'>Lag skogbruksplan</button></div>`).join('');
  }
  const periodeTekst = (f) => (f.hogstAar ? `hogd mellom sommeren ${f.hogstAar - 1} og ${f.hogstAar}` : `hogd mellom sommeren ${f.forAar} og ${f.naaAar}`);
  function popupHtml(f) {
    return `<div class="kom-popup"><b>🛰 Ny hogstflate</b><br>${des(f.areal)} daa · ${periodeTekst(f)}<br>Hogstindeks (NBR) ${des(f.nbrFor, 2)} → ${des(f.nbrNaa, 2)}<div class="kom-eiendom" data-nh-eiendom-for="${esc(f.id)}">${eiendomHtml(f)}</div><span class="hint">Funnet i satellittbilder (Sentinel-2, ca. 20 m). Kontroller i flybilde eller i felt – stormfelling, brann og nydyrking kan gi samme utslag.</span></div>`;
  }
  function visPopup(f) { L.popup({ maxWidth: 300 }).setLatLng([f.senter[1], f.senter[0]]).setContent(popupHtml(f)).openOn(kart); }
  async function finnEiendom(id) {
    const f = res?.flater.find((x) => x.id === id); if (!f || eiendom.get(id) === null) return;
    eiendom.set(id, null); oppdaterEiendom(f);
    try { const e = await eiendomIPunkt(f.senter); eiendom.set(id, e); f.eiendom = e; if (res?.kommune) lagreVerdi(`hogstflater:${res.kommune.nr}:${res.periode}:${res.naaAar}`, res).catch(() => {}); } catch { eiendom.delete(id); melding('Fikk ikke slått opp eiendommen. Prøv igjen.', 4000); }
    oppdaterEiendom(f); tegnListe();
  }
  function oppdaterEiendom(f) { document.querySelectorAll(`[data-nh-eiendom-for="${CSS.escape(f.id)}"]`).forEach((n) => { n.innerHTML = eiendomHtml(f); }); }

  // ---------- panel
  function tegn() {
    if (!el) return; el.hidden = !aapen; if (!aapen) { el.innerHTML = ''; return; }
    const forAar = naaAar - periode;
    el.innerHTML = `<div class="detalj-topp"><h3>🛰 Nye hogstflater${kommune ? ` – ${esc(kommune.navn)}` : ''}</h3><button type="button" class="knapp liten" data-nh="lukk">Lukk</button></div>
      <p class="hint">Sammenligner hogstindeksen (NBR) fra Sentinel-2 for sommeren ${naaAar} med sommeren ${forAar} for hele kommunen, og finner skog som er blitt hogstflate. Jordbruk og annen mark holdes utenfor med AR5. Første gang tar det noen minutter – satellittbildene behandles på SkogIQ-serveren. Resultatet lagres på enheten.</p>
      <div class="verktoyrad">
        <select data-nh-felt="periode" aria-label="Periode" ${arbeider ? 'disabled' : ''}>${H.PERIODER.map((p) => `<option value="${p}" ${p === periode ? 'selected' : ''}>${p === 1 ? `Siste år (sommer ${naaAar - 1}–${naaAar})` : `Siste ${p} år (sommer ${naaAar - p}–${naaAar})`}</option>`).join('')}</select>
        <label>Minste flate (daa) <input type="number" min="1" step="1" value="${minDaa}" data-nh-felt="minDaa" style="width:5em"></label>
        <label class="avkrysning" title="Holder åker, eng og annen mark som ikke er skog i AR5 utenfor"><input type="checkbox" data-nh-felt="bareSkog" ${bareSkog ? 'checked' : ''} ${arbeider ? 'disabled' : ''}> Bare skog (AR5)</label>
        ${arbeider ? '<button type="button" class="knapp" data-nh="avbryt">Avbryt</button>' : `<button type="button" class="knapp primar" data-nh="start">${res ? 'Finn på nytt' : 'Finn nye hogstflater'}</button>`}
      </div>
      <div data-nh-framdrift ${arbeider ? '' : 'hidden'}><progress max="1" value="${framdrift?.andel || 0}"></progress><div class="hint">${esc(framdrift?.tekst || '')}</div></div>
      <div data-nh-resultat></div>`;
    tegnListe();
  }
  function tegnListe() {
    const r = el?.querySelector('[data-nh-resultat]'); if (!r) return;
    if (!res) { r.innerHTML = ''; return; }
    const l = liste(); const sum = H.oppsummer(l);
    const perAar = Object.entries(H.oppsummer(res.flater.filter((f) => f.areal >= minDaa)).perAar).sort((a, b) => b[0] - a[0]);
    r.innerHTML = `<div class="nokkeltall"><div><b>${fmt(sum.antall)}</b><span>hogstflater</span></div><div><b>${fmt(Math.round(sum.areal))}</b><span>daa til sammen</span></div><div><b>${des(sum.storste)}</b><span>daa største flate</span></div></div>
      ${res.periode > 1 ? `<div class="kom-treslag">${perAar.map(([a, v]) => `<button type="button" class="knapp liten ${aarFilter === Number(a) ? 'primar' : ''}" data-nh-aar="${a}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${AAR_FARGE[(res.naaAar - a) % AAR_FARGE.length]}"></i> Hogd ${a - 1}–${a}: ${v.antall} flater, ${fmt(Math.round(v.areal))} daa</button>`).join('')}${aarFilter ? '<button type="button" class="knapp liten" data-nh-aar="">Alle år</button>' : ''}</div>` : ''}
      <div class="verktoyrad">
        <select data-nh-felt="sortering" aria-label="Sorter"><option value="areal" ${sortering === 'areal' ? 'selected' : ''}>Sorter: størst areal</option><option value="nyest" ${sortering === 'nyest' ? 'selected' : ''}>Sorter: nyest hogst</option><option value="nord" ${sortering === 'nord' ? 'selected' : ''}>Sorter: nord til sør</option></select>
        <select data-nh-felt="bilde" aria-label="Bakgrunn"><option value="kart" ${bilde === 'kart' ? 'selected' : ''}>Bakgrunn: kart</option><option value="naa" ${bilde === 'naa' ? 'selected' : ''}>Satellittbilde sommeren ${res.naaAar}</option><option value="for" ${bilde === 'for' ? 'selected' : ''}>Satellittbilde sommeren ${res.forAar}</option></select>
        <button type="button" class="knapp" data-nh-eksport="geojson">Last ned GeoJSON</button>
        <button type="button" class="knapp" data-nh-eksport="csv">Last ned CSV</button>
      </div>
      ${l.length ? `<ol class="kom-liste nh-liste">${l.slice(0, MAKS_RADER).map((f) => `<li data-nh-flate="${esc(f.id)}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${farge(f)}"></i> <b>${des(f.areal)} daa</b> · ${f.hogstAar ? `hogd ${f.hogstAar - 1}–${f.hogstAar}` : `hogd ${f.forAar}–${f.naaAar}`} · NBR ${des(f.nbrFor, 2)} → ${des(f.nbrNaa, 2)}${f.eiendom?.length ? ` · gnr/bnr ${esc(f.eiendom.map((e) => e.tekst).join(', '))}` : ''}</li>`).join('')}</ol>${l.length > MAKS_RADER ? `<p class="hint">Viser de ${MAKS_RADER} første av ${fmt(l.length)} flater. Alle er i kartet og i nedlastingen.</p>` : ''}` : '<p class="hint">Fant ingen nye hogstflater med disse innstillingene.</p>'}
      <p class="fotnote">Hentet ${esc(new Date(res.hentet).toLocaleDateString('nb-NO'))} · ${fmt(res.fliser)} kartruter${res.mangler ? `, ${fmt(res.mangler)} uten skyfrie bilder` : ''}${res.ar5Feil ? `, ${fmt(res.ar5Feil)} uten AR5` : ''}. Skog før: NBR minst ${des(res.kriterier.forNbr, 2)}; åpen nå: under ${des(res.kriterier.naaNbr, 2)}; fall minst ${des(res.kriterier.fall, 2)}. Oppløsning ca. 20 m – smale striper, gjennomhogst og små flater kommer ikke med. Hogst om høsten og vinteren vises først sommeren etter.</p>`;
  }

  // ---------- analysen
  async function kjor({ tving = false } = {}) {
    if (!kommune || arbeider) return;
    if (!tving) {
      let lagret = null; try { lagret = await hentVerdi(nokkel()); } catch { /* hent på nytt */ }
      if (lagret?.flater && lagret.kriterier?.bareSkog === bareSkog && (lagret.kriterier?.minDaa ?? 99) <= minDaa) { res = lagret; grense = grense || lagret.grense; ferdig(); return; }
    }
    arbeider = true; stopp = false; framdrift = { andel: 0, tekst: `Henter kommunegrensen for ${kommune.navn} …` }; tegn();
    try {
      if (!grense) grense = (await hentKommunegrense(kommune.nr)).geometri;
      if (aapen) kart.fitBounds(L.geoJSON(grense).getBounds(), { padding: [10, 10] });
      const hentAr5 = async (z, x, y) => { const b = await dekodPng(H.ar5Url(z, x, y)); return H.ar5Skog(b.data, b.w, b.h); };
      const o = { ...H.STANDARD, minDaa: Math.min(minDaa, H.STANDARD.minDaa), bareSkog };
      let sist = 0;
      const r = await H.finnNyeHogstflater(grense, {
        naaAar, periode, hentRa, hentAr5, o, nr: kommune.nr, avbryt: () => stopp,
        framdrift: (p) => { framdrift = p; const n = Date.now(); if (n - sist < 250 && p.andel < 1) return; sist = n; const f = el?.querySelector('[data-nh-framdrift]'); if (f) { f.querySelector('progress').value = p.andel || 0; f.querySelector('.hint').textContent = p.tekst; } },
      });
      if (!r) { melding('Søket ble avbrutt.', 3000); return; }
      res = { ...r, kommune: { nr: kommune.nr, navn: kommune.navn }, grense };
      try { await lagreVerdi(nokkel(), res); } catch { /* fullt lager – vises likevel */ }
      melding(`Fant ${fmt(res.flater.filter((f) => f.areal >= minDaa).length)} nye hogstflater i ${kommune.navn}.`, 5000);
    } catch (e) {
      melding(`Søket stoppet: ${e.message}`, 6000);
    } finally { arbeider = false; framdrift = null; ferdig(); }
  }
  function ferdig() { eiendom.clear(); for (const f of res?.flater || []) if (f.eiendom) eiendom.set(f.id, f.eiendom); tegn(); tegnKart(); settBilde(); legend(); }

  function eksporter(type) {
    const l = liste(); if (!l.length) return;
    const navn = `nye-hogstflater-${(kommune?.navn || 'kommune').toLowerCase().replace(/\W+/g, '-')}-${res.forAar}-${res.naaAar}`;
    const eg = (f) => H.egenskaper(f, kommune || {});
    let innhold; let mime;
    if (type === 'geojson') { innhold = JSON.stringify({ type: 'FeatureCollection', features: l.map((f) => ({ type: 'Feature', geometry: f.geometri, properties: eg(f) })) }); mime = 'application/geo+json'; }
    else {
      const rader = l.map(eg); const kol = Object.keys(rader[0]);
      const celle = (v) => { const s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
      innhold = `﻿${[kol.join(';'), ...rader.map((r) => kol.map((k) => celle(r[k])).join(';'))].join('\n')}`; mime = 'text/csv';
    }
    const url = URL.createObjectURL(new Blob([innhold], { type: mime }));
    const a = document.createElement('a'); a.href = url; a.download = `${navn}.${type}`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  // ---------- hendelser
  el?.addEventListener('click', (e) => {
    const t = e.target.closest('[data-nh]');
    if (t?.dataset.nh === 'lukk') { lukk(); return; }
    if (t?.dataset.nh === 'start') { kjor({ tving: !!res }); return; }
    if (t?.dataset.nh === 'avbryt') { stopp = true; return; }
    const a = e.target.closest('[data-nh-aar]'); if (a) { aarFilter = a.dataset.nhAar ? Number(a.dataset.nhAar) : null; tegnListe(); tegnKart(); return; }
    const x = e.target.closest('[data-nh-eksport]'); if (x) { eksporter(x.dataset.nhEksport); return; }
    const rad = e.target.closest('[data-nh-flate]');
    if (rad) { const f = res?.flater.find((v) => v.id === rad.dataset.nhFlate); if (!f) return; const l = flateLag.get(f.id); if (l) kart.fitBounds(l.getBounds(), { maxZoom: 15, padding: [60, 60], animate: false }); visPopup(f); }
  });
  el?.addEventListener('change', (e) => {
    const k = e.target.dataset.nhFelt; if (!k) return;
    if (k === 'periode') { periode = Number(e.target.value); res = null; aarFilter = null; tegnKart(); kjor(); return; }
    if (k === 'minDaa') { minDaa = Math.max(1, Number(e.target.value) || H.STANDARD.minDaa); if (res && (res.kriterier?.minDaa ?? 99) > minDaa) melding('Trykk «Finn på nytt» for å ta med mindre flater.', 4000); tegnListe(); tegnKart(); return; }
    if (k === 'bareSkog') { bareSkog = e.target.checked; return; }
    if (k === 'sortering') { sortering = e.target.value; tegnListe(); return; }
    if (k === 'bilde') { bilde = e.target.value; tegnKart(); settBilde(); }
  });
  // Knappen ligger i Leaflet-popupen.
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-nh-eiendom]'); if (b) finnEiendom(b.dataset.nhEiendom); });

  function lukk() { stopp = true; aapen = false; lag.remove(); bildeLag?.remove(); bildeLag = null; kart.closePopup(); tegn(); visVanlig(true); }
  return {
    aapen: () => aapen,
    legend,
    // Åpner valget for kommunen (fra knappen i kommunefanen) og starter søket (eller viser lagret resultat).
    async start(k) {
      if (kommune?.nr !== k.nr) { kommune = k; grense = null; res = null; aarFilter = null; }
      if (!aapen) { aapen = true; visVanlig(false); lag.addTo(kart); }
      tegn(); legend(); el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await kjor();
    },
    vis() { if (aapen) { visVanlig(false); lag.addTo(kart); tegnKart(); settBilde(); legend(); } },
    skjul() { lag.remove(); bildeLag?.remove(); bildeLag = null; },
  };
}
