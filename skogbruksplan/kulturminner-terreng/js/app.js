// Kulturminner i terrenget (beta i SkogIQ) – kart, valg av område, analyse og resultatliste.
import { URL, omrade, hentDtm, hentKulturminner, sok, vernTekst, kategoriTekst, erFjernet } from './kilder.js';
import { lesGeoTiff } from './tiff.js';
import { analyser, tegn, TYPER } from './terreng.js';
import { avstand } from './geo.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tall = (v, d = 1) => Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d });
// Hva du ser etter når du går ut og sjekker treffet.
const FELT = {
  haug: 'Rund, jevn haug, ofte med en grop på toppen (gammelt plyndringshull). Ligger gjerne på tørre, høye punkter med utsikt, ofte flere sammen.',
  roys: 'Steinhaug, ofte mosegrodd, gjerne mange sammen ved gammel åker eller slåttemark.',
  kullgrop: 'Trakt med jordvoll rundt og ofte svart kullag i bunnen. Ligger gjerne i skog nær myr (myrmalm).',
  grop: 'Fangstgroper ligger ofte på rekke over et dyretrekk, i skar eller langs myrkanter. Tufter er firkantede.',
  hulvei: 'Nedsenket vei, ofte flere parallelle spor ned en bakke. Følg den – den går som regel et sted.',
  voll: 'Lav voll eller steinrekke, ofte langs gamle eiendoms- eller innmarksgrenser.',
};
const SIKKERHET_TEKST = { høy: 'tydelig form', middels: 'ganske tydelig', lav: 'svak form – mange slike er naturlige' };
const REGISTRERT_AVSTAND = 10;
const LITEN = matchMedia('(max-width: 860px)').matches; // mobil: kartet er lite, popupen ruller
const POPUP = LITEN ? { maxWidth: 280, maxHeight: 210, autoPanPaddingTopLeft: [10, 60], autoPanPaddingBottomRight: [10, 70] } : { maxWidth: 340, autoPanPaddingTopLeft: [20, 110], autoPanPaddingBottomRight: [20, 80] }; // m – kandidater nærmere enn dette et registrert kulturminne regnes som registrert

// ---------- Kart ----------
const kvAttr = '© <a href="https://www.kartverket.no/">Kartverket</a>';
const grunnkart = {
  Gråtone: L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/topograatone/default/webmercator/{z}/{y}/{x}.png', { maxZoom: 21, maxNativeZoom: 18, attribution: kvAttr }),
  Topografisk: L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png', { maxZoom: 21, maxNativeZoom: 18, attribution: kvAttr }),
  Flyfoto: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 21, maxNativeZoom: 19, attribution: 'Esri, Maxar, Earthstar Geographics' }),
  'Terrengskygge (hele landet)': L.tileLayer.wms(URL.hoydeWms, { layers: 'NHM_DTM_25833:skyggerelieff', format: 'image/png', maxZoom: 21, attribution: `${kvAttr} høydedata` }),
};
const kulturminneWms = L.tileLayer.wms(URL.kulturminnerWms, { layers: 'Lokaliteter,Sikringssoner,Lokalitetsikoner', format: 'image/png', transparent: true, opacity: 0.85, maxZoom: 21, attribution: 'Riksantikvaren' });

const kart = L.map('kart', { zoomControl: true, maxZoom: 21 }).setView([60.3515, 10.5025], 15);
grunnkart['Terrengskygge (hele landet)'].addTo(kart);
const lagKandidater = L.layerGroup().addTo(kart);
const lagRegistrerte = L.layerGroup().addTo(kart);
L.control.layers(grunnkart, {
  'Registrerte kulturminner (Riksantikvaren)': kulturminneWms,
  'Registrerte i analyseområdet': lagRegistrerte,
  'Mulige kulturminner': lagKandidater,
}, { collapsed: true }).addTo(kart);
L.control.scale({ imperial: false }).addTo(kart);

let ramme = null; let rammeEtikett = null; let overlegg = null;
const tilstand = { lat: 60.3515, lon: 10.5025, side: 700, res: null, o: null, km: null, kandidater: [], merker: new Map() };

function tegnRamme() {
  const o = omrade(tilstand.lat, tilstand.lon, tilstand.side);
  const b = [[o.sor, o.vest], [o.nord, o.ost]];
  if (!ramme) { ramme = L.rectangle(b, { color: '#5a3e1b', weight: 2, dashArray: '6 5', fill: false, interactive: false }).addTo(kart); rammeEtikett = L.marker([o.nord, o.lon], { interactive: false, icon: L.divIcon({ className: 'ramme-etikett', html: '', iconSize: null }) }).addTo(kart); }
  else ramme.setBounds(b);
  rammeEtikett.setLatLng([o.nord, o.lon]);
  rammeEtikett.setIcon(L.divIcon({ className: 'ramme-etikett', iconSize: null, html: `<span>Analyseområde ${tilstand.side >= 1000 ? '1 × 1 km' : `${tilstand.side} × ${tilstand.side} m`}</span>` }));
}

function settOmrade(lat, lon, { zoom = false } = {}) {
  tilstand.lat = lat; tilstand.lon = lon;
  tegnRamme();
  if (zoom) kart.fitBounds(ramme.getBounds(), { padding: [30, 30] });
  oppdaterLenke();
}

function oppdaterLenke() {
  history.replaceState(null, '', `#${tilstand.lat.toFixed(5)},${tilstand.lon.toFixed(5)},${tilstand.side}`);
}

kart.on('click', (e) => { if (!tilstand.opptatt) { settOmrade(e.latlng.lat, e.latlng.lng); if (!tilstand.res || Math.abs(tilstand.o.lat - tilstand.lat) > 1e-6 || Math.abs(tilstand.o.lon - tilstand.lon) > 1e-6) hint('Ruta er flyttet. Trykk «Analyser området» i panelet for å lete her.'); } });

// ---------- Tegnforklaring ----------
let tfLukket = (() => { try { const v = localStorage.getItem('skogiq-km-tf-lukket'); return v == null ? matchMedia('(max-width: 860px)').matches : v === '1'; } catch { return false; } })();
function tegnforklaring() {
  const v = document.querySelector('input[name=visning]:checked').value;
  $('tegnforklaring').innerHTML = `<button type="button" class="tf-topp" data-tf-bytt aria-expanded="${!tfLukket}">Tegnforklaring <span aria-hidden="true">${tfLukket ? '▸' : '▾'}</span></button>
    ${tilstand.res && v !== 'skygge' ? '<b>Lokalt relieff</b><div class="skala"></div><div class="skalatekst"><span>−0,6 m</span><span>0</span><span>+0,6 m</span></div>' : ''}
    ${Object.entries(TYPER).map(([, t]) => `<span><i class="prikk" style="background:${t.farge}"></i>${esc(t.navn)}</span>`).join('')}
    <span><i class="reg-symbol"></i>Registrert kulturminne</span>`;
  $('tegnforklaring').classList.toggle('lukket', tfLukket);
}

// ---------- Analyse ----------
const status = (t, feil = false) => { $('status').textContent = t; $('status').classList.toggle('feil', feil); };
const vent = () => new Promise((r) => setTimeout(r, 30));

async function kjorAnalyse() {
  if (tilstand.opptatt) return;
  tilstand.opptatt = true; $('analyser').disabled = true;
  const o = omrade(tilstand.lat, tilstand.lon, tilstand.side);
  try {
    hint('');
    status('Henter laserdata og registrerte kulturminner … (spaden blir hjemme – vi graver bare digitalt)');
    const kmLøfte = hentKulturminner(o).catch((e) => { console.warn(e); return null; });
    const t = lesGeoTiff(await hentDtm(o));
    status('Lyser opp terrenget fra fire kanter og trekker fra åsene … 🔦'); await vent();
    const t0 = performance.now();
    const res = analyser(t.z, t.bredde, t.hoyde, { dx: o.dx, dy: o.dy }, { nodata: t.nodata, minPoeng: 30 });
    const km = await kmLøfte;
    Object.assign(tilstand, { res, o, km, b: t.bredde, h: t.hoyde });
    tilstand.kandidater = res.kandidater.map((k, i) => {
      const lon = o.vest + (k.x + 0.5) / t.bredde * (o.ost - o.vest);
      const lat = o.nord - (k.y + 0.5) / t.hoyde * (o.nord - o.sor);
      const registrert = km ? [...km.enkeltminner, ...km.lokaliteter].filter((r) => !erFjernet(r)).map((r) => ({ r, d: avstand([lon, lat], r.geometri) })).filter((x) => x.d <= REGISTRERT_AVSTAND).sort((a, b) => a.d - b.d) : [];
      return { ...k, nr: i + 1, lat, lon, registrert: registrert.map((x) => x.r) };
    });
    tegnOverlegg(); tegnRegistrerte(); tegnKandidater();
    $('resultatKort').hidden = false;
    const tid = Math.round(performance.now() - t0);
    status(`Ferdig. Høyder ${tall(res.hoydeMin, 0)}–${tall(res.hoydeMax, 0)} moh. Analysert på ${tall(tid / 1000, 1)} s.${km ? '' : ' (Klarte ikke å hente registrerte kulturminner.)'}`);
    kart.fitBounds(ramme.getBounds(), { padding: [20, 20] });
    hint(tilstand.rekke.length ? 'Klikk på en sirkel for detaljer, eller bla med ◀ ▶ nederst – sterkeste treff først. Tallet er sikkerheten (0–100).' : 'Ingen treff med dette filteret. Prøv lavere «Minste sikkerhet» i panelet, eller flytt ruta.');
  } catch (e) {
    console.error(e);
    status(`Noe gikk galt: ${e.message}. Høydedata finnes bare for Norge – prøv et annet område eller en mindre rute.`, true);
  } finally {
    tilstand.opptatt = false; $('analyser').disabled = false;
  }
}

function tegnOverlegg() {
  const { res, o, b, h } = tilstand; if (!res) return;
  const modus = document.querySelector('input[name=visning]:checked').value;
  const c = document.createElement('canvas'); c.width = b; c.height = h;
  c.getContext('2d').putImageData(new ImageData(tegn(res, b, h, modus, 0.6), b, h), 0, 0);
  const url = c.toDataURL('image/png');
  const grenser = [[o.sor, o.vest], [o.nord, o.ost]];
  const dekk = $('gjennomsikt').value / 100;
  if (overlegg) { overlegg.setUrl(url); overlegg.setBounds(L.latLngBounds(grenser)); overlegg.setOpacity(dekk); } else overlegg = L.imageOverlay(url, grenser, { opacity: dekk, interactive: false, className: 'terreng' }).addTo(kart);
  overlegg.bringToBack(); // overlegget ligger under markørene
  tegnforklaring();
}

function regTekst(r) {
  return `<b>${esc(r.navn)}</b>${r.kategori ? ` – ${esc(kategoriTekst(r.kategori))}` : ''}<br>${esc(vernTekst(r.vern))}${r.lenke ? ` · <a href="${esc(r.lenke)}" target="_blank" rel="noopener">Kulturminnesøk</a>` : ''}`;
}

function tegnRegistrerte() {
  lagRegistrerte.clearLayers(); if (!tilstand.km) return;
  for (const r of [...tilstand.km.lokaliteter, ...tilstand.km.enkeltminner]) {
    if (erFjernet(r)) continue;
    const lok = r.type === 'Lokalitet';
    L.geoJSON(r.geometri, {
      style: { color: '#8a5a2b', weight: lok ? 1.5 : 2, dashArray: lok ? '5 4' : null, fillOpacity: lok ? 0.04 : 0.12 },
      pointToLayer: (_, ll) => L.circleMarker(ll, { radius: 6, color: '#8a5a2b', weight: 2, fillOpacity: 0.2 }),
    }).bindPopup(`<h3>Registrert ${lok ? 'lokalitet' : 'enkeltminne'}</h3>${regTekst(r)}${r.info ? `<p style="max-height:9em;overflow:auto">${esc(r.info)}</p>` : ''}`, { maxWidth: 320 }).addTo(lagRegistrerte);
  }
}

function synlige() {
  const min = Number($('minPoeng').value);
  const typer = new Set([...document.querySelectorAll('#typefilter input:checked')].map((i) => i.value));
  const bareNye = $('bareNye').checked;
  return tilstand.kandidater.filter((k) => k.poeng >= min && typer.has(k.type) && (!bareNye || !k.registrert.length));
}

function popup(k) {
  const t = TYPER[k.type];
  const rad = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  return `<h3 style="color:${t.farge}">${esc(t.navn)}</h3>
    <table>
      ${rad('Sikkerhet', `<b>${k.poeng}</b> av 100 – ${k.sikkerhet} (${SIKKERHET_TEKST[k.sikkerhet] || ''})`)}
      ${k.diameter ? rad('Diameter', `ca. ${tall(k.diameter)} m`) : rad('Lengde × bredde', `ca. ${tall(k.lengde, 0)} × ${tall(k.bredde)} m`)}
      ${rad(k.fortegn > 0 ? 'Høyde' : 'Dybde', `ca. ${tall(k.hoyde, 2)} m`)}
      ${k.rundhet != null ? rad('Rundhet', `${tall(k.rundhet * 100, 0)} %`) : ''}
      ${k.type === 'kullgrop' ? rad('Voll rundt', `ca. ${tall(k.voll, 2)} m`) : ''}
      ${rad('Helning rundt', `${tall(k.skraning, 0)}°`)}
      ${rad('Posisjon', `${k.lat.toFixed(6)}, ${k.lon.toFixed(6)}`)}
    </table>
    <p style="margin:.3rem 0">${esc(t.tekst)}</p>
    <p class="felt-tips"><b>👢 I felt:</b> ${esc(FELT[k.type] || '')}</p>
    ${k.registrert.length ? `<div class="reg"><b>Registrert her:</b><br>${k.registrert.slice(0, 3).map(regTekst).join('<hr style="border:0;border-top:1px solid #e0d0bb">')}</div>` : '<div class="reg">Ikke registrert i Askeladden innenfor 10 m. Kan være et nytt funn – eller noe naturlig.</div>'}
    <p style="margin:.4rem 0 0"><a href="https://norgeskart.no/#!?project=norgeskart&layers=1002&zoom=17&lat=${k.lat}&lon=${k.lon}&markerLat=${k.lat}&markerLon=${k.lon}" target="_blank" rel="noopener">Norgeskart</a> · <a href="https://www.google.com/maps?q=${k.lat},${k.lon}" target="_blank" rel="noopener">Veibeskrivelse</a></p>`;
}

function tegnKandidater() {
  lagKandidater.clearLayers(); tilstand.merker.clear();
  const vis = synlige();
  for (const k of vis) {
    const t = TYPER[k.type];
    const r = k.diameter ? Math.max(2.5, k.diameter / 2) : Math.max(4, k.bredde);
    const m = L.circle([k.lat, k.lon], { radius: r, color: t.farge, weight: k.registrert.length ? 1.5 : 2.5, dashArray: k.registrert.length ? '3 3' : null, fillColor: t.farge, fillOpacity: 0.18 + 0.3 * (k.poeng / 100) })
      .bindPopup(() => popup(k), POPUP).bindTooltip(`${t.navn} (${k.poeng})`, { direction: 'top' });
    const p = L.circleMarker([k.lat, k.lon], { radius: 4, color: '#fff', weight: 1.5, fillColor: t.farge, fillOpacity: 1 }).bindPopup(() => popup(k), POPUP);
    for (const lag of [m, p]) lag.on('popupopen', () => merkValgt(k.nr));
    lagKandidater.addLayer(m); lagKandidater.addLayer(p);
    tilstand.merker.set(k.nr, m);
  }
  tilstand.rekke = [...vis].sort((a, b) => b.poeng - a.poeng);
  if (!tilstand.rekke.some((k) => k.nr === tilstand.valgt)) tilstand.valgt = null;
  oppdaterBlar();
  // Oppsummering og liste
  const alle = tilstand.kandidater.filter((k) => k.poeng >= Number($('minPoeng').value));
  const nye = vis.filter((k) => !k.registrert.length).length;
  const reg = tilstand.km ? tilstand.km.lokaliteter.filter((r) => !erFjernet(r)).length : null;
  $('oppsummering').innerHTML = (vis.length ? '' : 'Ingen treff her. Enten er terrenget urørt, eller så var forfedrene uvanlig ryddige. ') + `Viser <b>${vis.length}</b> mulige kulturminner (${nye} ikke registrert).${reg != null ? ` Området har <b>${reg}</b> registrerte lokaliteter i Askeladden.` : ''}${alle.length > vis.length ? ` ${alle.length - vis.length} er skjult av filteret.` : ''}`;
  $('liste').innerHTML = vis.slice(0, 200).map((k) => {
    const t = TYPER[k.type];
    return `<li tabindex="0" data-nr="${k.nr}"${k.nr === tilstand.valgt ? ' class="valgt"' : ''}><i class="prikk" style="background:${t.farge}"></i><span><span class="navn">${esc(t.navn)}</span><br><span class="mer">${k.diameter ? `Ø ${tall(k.diameter)} m` : `${tall(k.lengde, 0)} m lang`} · ${k.fortegn > 0 ? 'h' : 'dybde'} ${tall(k.hoyde, 2)} m</span></span>${k.registrert.length ? '<span class="merke-reg">registrert</span>' : ''}<span class="poeng">${k.poeng}</span></li>`;
  }).join('') + (vis.length > 200 ? `<li class="mer">… og ${vis.length - 200} til. Øk minste sikkerhet for å se færre.</li>` : '');
}

function lagTypefilter() {
  $('typefilter').innerHTML = Object.entries(TYPER).map(([id, t]) => `<label><input type="checkbox" value="${id}" ${id === 'voll' ? '' : 'checked'}><i class="prikk" style="background:${t.farge}"></i>${esc(t.navn.replace('Mulig ', ''))}</label>`).join('');
}

function lastNed() {
  const fc = {
    type: 'FeatureCollection',
    features: synlige().map((k) => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: [+k.lon.toFixed(7), +k.lat.toFixed(7)] },
      properties: { nr: k.nr, type: TYPER[k.type].navn, poeng: k.poeng, sikkerhet: k.sikkerhet, diameter_m: k.diameter, lengde_m: k.lengde, bredde_m: k.bredde, hoyde_m: k.fortegn > 0 ? k.hoyde : -k.hoyde, rundhet: k.rundhet, helning_grader: k.skraning, registrert: k.registrert.map((r) => `${r.navn} (${r.id})`).join('; ') || null },
    })),
  };
  const a = document.createElement('a');
  a.href = window.URL.createObjectURL(new Blob([JSON.stringify(fc, null, 1)], { type: 'application/geo+json' }));
  a.download = `mulige-kulturminner-${tilstand.lat.toFixed(4)}-${tilstand.lon.toFixed(4)}.geojson`;
  a.click(); setTimeout(() => window.URL.revokeObjectURL(a.href), 2000);
}

// ---------- Søk ----------
let sokTimer = null; let sokAvbryt = null; let treff = [];
function visForslag(liste) {
  treff = liste; const ul = $('forslag');
  ul.hidden = !liste.length;
  ul.innerHTML = liste.map((s, i) => `<li role="option" data-i="${i}">${esc(s.navn)}<small>${esc(s.beskrivelse)}</small></li>`).join('');
}
function velg(s) {
  visForslag([]); $('sokefelt').value = s.navn; $('sokefelt').blur();
  settOmrade(s.lat, s.lon, { zoom: true });
}
$('sokefelt').addEventListener('input', () => {
  clearTimeout(sokTimer);
  sokTimer = setTimeout(async () => {
    sokAvbryt?.abort(); sokAvbryt = new AbortController();
    try { visForslag(await sok($('sokefelt').value, { signal: sokAvbryt.signal })); } catch { /* avbrutt */ }
  }, 250);
});
$('sok').addEventListener('submit', async (e) => {
  e.preventDefault();
  const liste = treff.length ? treff : await sok($('sokefelt').value).catch(() => []);
  if (liste[0]) velg(liste[0]); else status('Fant ikke stedet.', true);
});
$('forslag').addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) velg(treff[Number(li.dataset.i)]); });
document.addEventListener('click', (e) => { if (!e.target.closest('.sok')) visForslag([]); });

// ---------- Hendelser ----------
$('analyser').addEventListener('click', kjorAnalyse);
$('storrelse').addEventListener('change', (e) => { tilstand.side = Number(e.target.value); tegnRamme(); oppdaterLenke(); });
document.querySelectorAll('input[name=visning]').forEach((i) => i.addEventListener('change', tegnOverlegg));
$('gjennomsikt').addEventListener('input', (e) => overlegg?.setOpacity(e.target.value / 100));
$('minPoeng').addEventListener('input', (e) => { $('minPoengUt').textContent = e.target.value; tegnKandidater(); });
$('typefilter').addEventListener('change', tegnKandidater);
$('bareNye').addEventListener('change', tegnKandidater);
$('lastNed').addEventListener('click', lastNed);
const fraListe = (e) => {
  const li = e.target.closest('li[data-nr]'); if (!li) return;
  const m = tilstand.merker.get(Number(li.dataset.nr)); if (!m) return;
  kart.setView(m.getLatLng(), Math.max(kart.getZoom(), 18)); m.openPopup();
};
$('liste').addEventListener('click', fraListe);
$('liste').addEventListener('keydown', (e) => { if (e.key === 'Enter') fraListe(e); });

// ---------- Navigering i kartet ----------
function hint(tekst) {
  const lukket = (() => { try { return sessionStorage.getItem('skogiq-km-hint') === '1'; } catch { return false; } })();
  $('karthintTekst').textContent = tekst; $('karthint').hidden = !tekst || lukket;
}
$('karthintLukk').addEventListener('click', () => { $('karthint').hidden = true; try { sessionStorage.setItem('skogiq-km-hint', '1'); } catch { /* valgfritt */ } });

function merkValgt(nr) {
  tilstand.valgt = nr; oppdaterBlar();
  for (const li of $('liste').querySelectorAll('li[data-nr]')) li.classList.toggle('valgt', Number(li.dataset.nr) === nr);
  // Rull bare lista (ikke hele siden – på mobil skal kartet bli stående)
  const ul = $('liste'); const li = ul.querySelector('li.valgt');
  if (li && ul.scrollHeight > ul.clientHeight + 4) ul.scrollTop = li.offsetTop - ul.offsetTop - ul.clientHeight / 2;
}
function oppdaterBlar() {
  const r = tilstand.rekke || []; $('blar').hidden = !r.length;
  const i = r.findIndex((k) => k.nr === tilstand.valgt);
  $('blarTekst').innerHTML = i < 0 ? `<b>${r.length}</b> treff – trykk ▶ for det sterkeste` : `Treff <b>${i + 1}</b> av ${r.length} · ${esc(TYPER[r[i].type].navn.replace('Mulig ', ''))} (${r[i].poeng})`;
}
function blaTil(retning) {
  const r = tilstand.rekke || []; if (!r.length) return;
  const i = r.findIndex((k) => k.nr === tilstand.valgt);
  const ny = i < 0 ? (retning > 0 ? 0 : r.length - 1) : (i + retning + r.length) % r.length;
  const m = tilstand.merker.get(r[ny].nr); if (!m) return;
  $('karthint').hidden = true;
  kart.setView(m.getLatLng(), Math.max(kart.getZoom(), 18)); m.openPopup();
}
$('forrige').addEventListener('click', () => blaTil(-1));
$('neste').addEventListener('click', () => blaTil(1));
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'n') { e.preventDefault(); blaTil(1); }
  if (e.key === 'ArrowLeft' || e.key === 'p') { e.preventDefault(); blaTil(-1); }
});

function byttGrunnkart(navn) {
  for (const [n, lag] of Object.entries(grunnkart)) { if (n === navn) lag.addTo(kart); else kart.removeLayer(lag); }
  overlegg?.bringToBack(); for (const lag of Object.values(grunnkart)) lag.bringToBack?.();
  visGrunnkart(navn);
}
const visGrunnkart = (navn) => { for (const b of document.querySelectorAll('[data-grunnkart]')) b.setAttribute('aria-pressed', String(b.dataset.grunnkart === navn)); };
document.querySelector('.segment').addEventListener('click', (e) => { const b = e.target.closest('[data-grunnkart]'); if (b) byttGrunnkart(b.dataset.grunnkart); });
kart.on('baselayerchange', (e) => visGrunnkart(Object.keys(grunnkart).find((n) => grunnkart[n] === e.layer)));

$('tilRuta').addEventListener('click', () => kart.fitBounds(ramme.getBounds(), { padding: [30, 30] }));
$('minPos').addEventListener('click', () => {
  if (!navigator.geolocation) { status('Nettleseren kan ikke finne posisjonen din.', true); return; }
  status('Finner deg … 🛰'); 
  navigator.geolocation.getCurrentPosition((p) => { settOmrade(p.coords.latitude, p.coords.longitude, { zoom: true }); status('Ruta står der du er. Trykk «Analyser området».'); hint('Ruta står der du er. Trykk «Analyser området» i panelet.'); },
    () => status('Fikk ikke posisjonen. Sjekk at nettleseren har lov til å bruke posisjon.', true), { enableHighAccuracy: true, timeout: 15000 });
});
$('hjelp').addEventListener('click', () => $('guide').showModal());
kart.on('popupopen', () => document.body.classList.add('popup-aapen')); kart.on('popupclose', () => document.body.classList.remove('popup-aapen'));
$('guide').addEventListener('click', (e) => { if (e.target === $('guide')) $('guide').close(); });
$('tegnforklaring').addEventListener('click', (e) => {
  if (!e.target.closest('[data-tf-bytt]')) return;
  tfLukket = !tfLukket; try { localStorage.setItem('skogiq-km-tf-lukket', tfLukket ? '1' : '0'); } catch { /* valgfritt */ }
  tegnforklaring();
});

// ---------- Start ----------
lagTypefilter();
const fraHash = /^#(-?[\d.]+),(-?[\d.]+)(?:,(\d+))?/.exec(location.hash);
if (fraHash) {
  tilstand.side = Number(fraHash[3]) || tilstand.side;
  if ([...$('storrelse').options].some((o) => Number(o.value) === tilstand.side)) $('storrelse').value = String(tilstand.side);
  else tilstand.side = Number($('storrelse').value);
}
settOmrade(fraHash ? Number(fraHash[1]) : tilstand.lat, fraHash ? Number(fraHash[2]) : tilstand.lon, { zoom: true });
tegnforklaring();
if (fraHash) kjorAnalyse();
else status('Eksempel: et gravfelt med mange gravhauger i Gran på Hadeland. Trykk «Analyser området» – vikingene har ventet lenge nok.');
if (!fraHash) hint('👆 Klikk i kartet for å flytte den stiplede ruta, og trykk «Analyser området». Første gang? Trykk ❓ for en rask innføring.');
