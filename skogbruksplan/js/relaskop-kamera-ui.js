// 📷 Kamerarelaskop: kamerabildet i full skjerm med et målebånd for relaskopfaktoren. Du snur deg rundt og trykker
// «Inne» når stammen er bredere enn båndet og «Grense» når den er like bred – tellingen går rett inn i relaskopskjemaet
// (felles for SkogIQ Felt og fullversjonen). Kompassringen viser hvor mye av sirkelen du har dekket og hvor du har talt
// trær. Helningen fra telefonen smalner båndet i hellende terreng. Synsfeltet kalibreres én gang per telefon og
// lagres i nettleseren. Kamerabildet brukes bare på telefonen – det lagres ikke og sendes ingen steder.
// Beregningene: relaskop-kamera.js.
import * as K from './relaskop-kamera.js';
import { BAF_VALG } from './relaskop.js';

const LS = 'skogiq-rk-kamera';
const TS = [['G', 'Gran', '🌲'], ['F', 'Furu', '🌳'], ['L', 'Lauv', '🍂']];
const FARGE = { G: '#3fae6a', F: '#e0a33a', L: '#d9d36a' };
const fmt = (v, d = 1) => Number(v || 0).toLocaleString('nb-NO', { maximumFractionDigits: d });
const lesKal = () => { try { const k = JSON.parse(localStorage.getItem(LS) || 'null'); return k && k.fn > 0 ? k : null; } catch { return null; } };
const lagreKal = (k) => { try { localStorage.setItem(LS, JSON.stringify(k)); } catch { /* privat modus */ } };

const CSS = `
.rkk { position: fixed; inset: 0; z-index: 10050; background: #000; color: #fff; font: 15px/1.35 system-ui, sans-serif; touch-action: manipulation; user-select: none; -webkit-user-select: none; overflow: hidden; }
.rkk video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform-origin: 50% 50%; }
.rkk-band { position: absolute; left: 50%; top: 22%; height: 44%; transform: translateX(-50%); border-left: 2px solid #ff3b30; border-right: 2px solid #ff3b30; background: rgba(255,59,48,.12); box-shadow: 0 0 0 1px rgba(0,0,0,.5); pointer-events: none; }
.rkk-band::after { content: ''; position: absolute; left: -14px; right: -14px; top: 50%; border-top: 1px dashed rgba(255,255,255,.85); }
.rkk-topp, .rkk-bunn { position: absolute; left: 0; right: 0; padding: 10px 12px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; background: linear-gradient(rgba(0,0,0,.65), rgba(0,0,0,0)); }
.rkk-topp { top: 0; padding-top: max(10px, env(safe-area-inset-top)); }
.rkk-bunn { bottom: 0; padding-bottom: max(12px, env(safe-area-inset-bottom)); background: linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.75)); flex-direction: column; align-items: stretch; }
.rkk button { font: inherit; border: 1px solid rgba(255,255,255,.35); background: rgba(0,0,0,.45); color: #fff; border-radius: 99px; padding: 7px 12px; cursor: pointer; }
.rkk button[aria-pressed="true"] { background: #fff; color: #111; border-color: #fff; }
.rkk .rkk-ferdig { margin-left: auto; background: #2f8f57; border-color: #2f8f57; font-weight: 600; }
.rkk-rad { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.rkk-stor { flex: 1; font-size: 18px !important; font-weight: 700; padding: 14px 8px !important; border-radius: 14px !important; }
.rkk-inne { background: #2f8f57 !important; border-color: #2f8f57 !important; }
.rkk-grense { background: #b7791f !important; border-color: #b7791f !important; }
.rkk-status { font-size: 13.5px; text-shadow: 0 1px 2px #000; }
.rkk-status b { font-size: 16px; }
.rkk-ring { position: absolute; right: 10px; top: calc(max(10px, env(safe-area-inset-top)) + 140px); width: 92px; height: 92px; pointer-events: none; filter: drop-shadow(0 1px 2px #000); }
.rkk-varsel { position: absolute; left: 50%; top: 68%; transform: translateX(-50%); width: max-content; max-width: calc(100% - 32px); text-align: center; background: rgba(0,0,0,.7); border-radius: 10px; padding: 6px 10px; font-size: 13.5px; }
.rkk-kal { position: absolute; left: 10px; right: 10px; bottom: max(10px, env(safe-area-inset-bottom)); background: rgba(0,0,0,.82); border-radius: 14px; padding: 14px; display: grid; gap: 10px; }
.rkk-kal input[type=range] { width: 100%; }
.rkk-kal input[type=number] { width: 64px; flex: none; box-sizing: border-box; font: inherit; padding: 4px 6px; border-radius: 6px; border: 0; }
.rkk-tom { position: absolute; inset: 0; display: grid; place-items: center; padding: 24px; text-align: center; }
`;
let cssLagt = false;

// m: relaskopmålingen ({ baf, telling }) som endres direkte. ferdig(): kalles når visningen lukkes.
export async function apneKamera(m, { ferdig = () => {} } = {}) {
  if (document.querySelector('.rkk')) return;
  if (!cssLagt) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); cssLagt = true; }
  // Retningssensoren krever tillatelse på iPhone – spør mens vi fortsatt er i trykket.
  try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission().catch(() => {}); } catch { /* ikke støttet */ }
  const el = document.createElement('div'); el.className = 'rkk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Kamerarelaskop');
  document.body.appendChild(el);
  const t = { valgt: 'G', zoom: 2, tellinger: [], dekning: K.nyDekning(), retning: null, helning: 0, kal: lesKal(), kalibrerer: false, kalPx: 60, kalBredde: 21, kalAvstand: 2 };
  let strom = null; let video = null;
  const stopp = () => { try { strom?.getTracks().forEach((x) => x.stop()); } catch { /* */ } window.removeEventListener('deviceorientationabsolute', ori, true); window.removeEventListener('deviceorientation', ori, true); window.removeEventListener('resize', tegnBand); el.remove(); ferdig(); };
  try {
    strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
  } catch {
    el.innerHTML = '<div class="rkk-tom"><div><p>📷 Kameraet er ikke tilgjengelig.</p><p style="opacity:.8">Gi SkogIQ tilgang til kameraet i nettleseren, eller tell med vanlig relaskop og knappene i skjemaet.</p><button type="button" data-rkk="lukk">Lukk</button></div></div>';
    el.addEventListener('click', (e) => { if (e.target.closest('[data-rkk="lukk"]')) stopp(); });
    return;
  }
  el.innerHTML = `<video playsinline muted autoplay></video><div class="rkk-band" data-rkk-band></div>
    <svg class="rkk-ring" viewBox="-50 -50 100 100" data-rkk-ring aria-hidden="true"></svg>
    <div class="rkk-varsel" data-rkk-varsel hidden></div>
    <div class="rkk-topp" data-rkk-topp></div>
    <div class="rkk-bunn" data-rkk-bunn></div>`;
  video = el.querySelector('video'); video.srcObject = strom; await video.play().catch(() => {});
  video.addEventListener('loadedmetadata', () => tegnBand());

  // ---------- tegning ----------
  const skala = () => K.dekkSkala(video.videoWidth, video.videoHeight, el.clientWidth, el.clientHeight);
  const fn = () => t.kal?.fn || K.STANDARD_FN;
  function bandBredde() { return K.bandPx({ baf: m.baf, fn: fn(), vb: video.videoWidth || el.clientWidth, skala: skala(), zoom: t.zoom, helning: t.helning }); }
  function tegnBand() {
    video.style.transform = `scale(${t.zoom})`;
    const b = el.querySelector('[data-rkk-band]'); if (b) b.style.width = `${Math.max(2, t.kalibrerer ? t.kalPx : bandBredde())}px`;
  }
  const antall = () => TS.reduce((s, [k]) => s + (Number(m.telling[k]) || 0), 0);
  function tegnTopp() {
    el.querySelector('[data-rkk-topp]').innerHTML = `
      <span class="rkk-rad">Faktor ${BAF_VALG.map((f) => `<button type="button" data-rkk-baf="${f}" aria-pressed="${Number(m.baf) === f}">${f}</button>`).join('')}</span>
      <span class="rkk-rad">Zoom ${[1, 2, 3].map((z) => `<button type="button" data-rkk-zoom="${z}" aria-pressed="${t.zoom === z}">${z}×</button>`).join('')}</span>
      <button type="button" data-rkk="kal">📏 ${t.kal ? 'Kalibrert' : 'Kalibrer'}</button>
      <button type="button" class="rkk-ferdig" data-rkk="lukk">✓ Ferdig</button>`;
  }
  function tegnBunn() {
    const n = antall(); const g = n * (Number(m.baf) || 0);
    el.querySelector('[data-rkk-bunn]').innerHTML = t.kalibrerer ? '' : `
      <div class="rkk-status">${t.kal ? '' : '⚠ Ikke kalibrert – trykk 📏 Kalibrer for riktig båndbredde. '}Trær: <b>${fmt(n)}</b> · grunnflate <b>${fmt(g)} m²/ha</b> · dekket <b>${K.dekketGrad(t.dekning)}°</b> av 360°${Math.abs(t.helning) >= 8 ? ` · helning ${Math.round(t.helning)}° (båndet ${Math.round((1 - K.helningsfaktor(t.helning)) * 100)} % smalere)` : ''}</div>
      <div class="rkk-rad">${TS.map(([k, navn, ikon]) => `<button type="button" data-rkk-ts="${k}" aria-pressed="${t.valgt === k}">${ikon} ${navn} ${fmt(m.telling[k])}</button>`).join('')}</div>
      <div class="rkk-rad"><button type="button" class="rkk-stor rkk-inne" data-rkk-tell="1">Inne +1</button><button type="button" class="rkk-stor rkk-grense" data-rkk-tell="0.5">Grense ½</button><button type="button" data-rkk="angre" ${t.tellinger.length ? '' : 'disabled'}>↶ Angre</button></div>`;
  }
  function tegnRing() {
    const r = 40; const sv = []; const steg = 360 / K.SEKTORER;
    for (let i = 0; i < K.SEKTORER; i++) {
      const a0 = (i * steg - 90) * K.GRAD; const a1 = ((i + 1) * steg - 90) * K.GRAD;
      sv.push(`<path d="M${(r * Math.cos(a0)).toFixed(1)} ${(r * Math.sin(a0)).toFixed(1)} A${r} ${r} 0 0 1 ${(r * Math.cos(a1)).toFixed(1)} ${(r * Math.sin(a1)).toFixed(1)}" stroke="${t.dekning[i] ? '#3fae6a' : 'rgba(255,255,255,.3)'}" stroke-width="7" fill="none"/>`);
    }
    for (const x of t.tellinger) if (x.retning != null) { const a = (x.retning - 90) * K.GRAD; sv.push(`<circle cx="${(30 * Math.cos(a)).toFixed(1)}" cy="${(30 * Math.sin(a)).toFixed(1)}" r="${x.d < 1 ? 2.2 : 3.2}" fill="${FARGE[x.k]}"/>`); }
    if (t.retning != null) { const a = (t.retning - 90) * K.GRAD; sv.push(`<line x1="0" y1="0" x2="${(46 * Math.cos(a)).toFixed(1)}" y2="${(46 * Math.sin(a)).toFixed(1)}" stroke="#fff" stroke-width="2.5"/>`); }
    else sv.push('<text x="0" y="4" text-anchor="middle" font-size="10" fill="#fff">uten kompass</text>');
    el.querySelector('[data-rkk-ring]').innerHTML = sv.join('');
  }
  function tegnKal() {
    let k = el.querySelector('.rkk-kal'); if (!t.kalibrerer) { k?.remove(); return; }
    const vb = video.videoWidth || el.clientWidth; const ny = K.kalibrer({ bredde: t.kalBredde / 100, avstand: t.kalAvstand, px: t.kalPx, vb, skala: skala(), zoom: t.zoom });
    if (!k) { k = document.createElement('div'); k.className = 'rkk-kal'; el.appendChild(k); }
    k.innerHTML = `<b>📏 Kalibrer kameraet (én gang per telefon)</b>
      <span>Hold et A4-ark på tvers (eller noe annet med kjent bredde) på kjent avstand, midt i bildet. Dra glidebryteren til det røde båndet er nøyaktig like bredt som arket.</span>
      <span class="rkk-rad">Bredde <input type="number" data-rkk-kb min="5" max="200" step="0.5" value="${t.kalBredde}"> cm · avstand <input type="number" data-rkk-ka min="0.5" max="20" step="0.1" value="${t.kalAvstand}"> m</span>
      <input type="range" data-rkk-kp min="10" max="${Math.round(el.clientWidth * 0.9)}" value="${Math.round(t.kalPx)}" aria-label="Båndbredde">
      <span style="opacity:.8">${ny ? `Synsfelt ca. ${Math.round(K.synsfelt(ny))}° vannrett` : 'Sjekk bredde og avstand'}</span>
      <span class="rkk-rad"><button type="button" data-rkk="kal-lagre" ${ny ? '' : 'disabled'}>Lagre kalibreringen</button><button type="button" data-rkk="kal-avbryt">Avbryt</button></span>`;
  }
  const tegn = () => { tegnTopp(); tegnBunn(); tegnRing(); tegnKal(); tegnBand(); };
  tegn();

  // ---------- sensorer ----------
  let sist = 0;
  function ori(e) {
    const o = K.orientering(e); if (!o) return;
    if (e.type === 'deviceorientation' && t.absolutt) return; // bruk den absolutte når den finnes
    if (e.type === 'deviceorientationabsolute') t.absolutt = true;
    K.merkSpenn(t.dekning, t.retning, o.retning); t.retning = o.retning; t.helning = o.helning;
    const n = performance.now(); if (n - sist > 120) { sist = n; tegnRing(); tegnBand(); const s = el.querySelector('.rkk-status'); if (s && !t.kalibrerer) tegnBunn(); }
  }
  window.addEventListener('deviceorientationabsolute', ori, true); window.addEventListener('deviceorientation', ori, true);
  window.addEventListener('resize', tegnBand);

  // ---------- trykk ----------
  const varsel = (tekst) => { const v = el.querySelector('[data-rkk-varsel]'); v.textContent = tekst; v.hidden = false; clearTimeout(varsel.t); varsel.t = setTimeout(() => { v.hidden = true; }, 2200); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.rkk === 'lukk') { stopp(); return; }
    if (d.rkkBaf) { m.baf = Number(d.rkkBaf); tegn(); return; }
    if (d.rkkZoom) { t.zoom = Number(d.rkkZoom); tegn(); return; }
    if (d.rkkTs) { t.valgt = d.rkkTs; tegnBunn(); return; }
    if (d.rkkTell) {
      const dd = Number(d.rkkTell); const naer = K.nesteTre(t.tellinger, t.retning);
      m.telling[t.valgt] = Math.round(((Number(m.telling[t.valgt]) || 0) + dd) * 2) / 2;
      t.tellinger.push({ k: t.valgt, d: dd, retning: t.retning });
      try { navigator.vibrate?.(dd < 1 ? [10, 40, 10] : 20); } catch { /* */ }
      if (naer) varsel('Du har talt et tre i nesten samme retning – angre hvis det var samme tre.');
      tegnBunn(); tegnRing(); return;
    }
    if (d.rkk === 'angre') { const x = t.tellinger.pop(); if (x) m.telling[x.k] = Math.max(0, Math.round(((Number(m.telling[x.k]) || 0) - x.d) * 2) / 2); tegnBunn(); tegnRing(); return; }
    if (d.rkk === 'kal') { t.kalibrerer = true; el.querySelector('[data-rkk-varsel]').hidden = true; t.kalPx = Math.max(20, Math.min(el.clientWidth * 0.9, 2 * fn() * (video.videoWidth || el.clientWidth) * (t.kalBredde / 100 / (2 * t.kalAvstand)) * skala() * t.zoom)); tegn(); return; }
    if (d.rkk === 'kal-avbryt') { t.kalibrerer = false; tegn(); return; }
    if (d.rkk === 'kal-lagre') {
      const ny = K.kalibrer({ bredde: t.kalBredde / 100, avstand: t.kalAvstand, px: t.kalPx, vb: video.videoWidth || el.clientWidth, skala: skala(), zoom: t.zoom });
      if (ny) { t.kal = { fn: ny, tid: new Date().toISOString() }; lagreKal(t.kal); setTimeout(() => varsel('Kalibreringen er lagret på denne telefonen.'), 50); }
      t.kalibrerer = false; tegn();
    }
  });
  el.addEventListener('input', (e) => {
    const d = e.target.dataset;
    if (d.rkkKp !== undefined) { t.kalPx = Number(e.target.value); tegnBand(); const s = el.querySelector('.rkk-kal span[style]'); const ny = K.kalibrer({ bredde: t.kalBredde / 100, avstand: t.kalAvstand, px: t.kalPx, vb: video.videoWidth || el.clientWidth, skala: skala(), zoom: t.zoom }); if (s) s.textContent = ny ? `Synsfelt ca. ${Math.round(K.synsfelt(ny))}° vannrett` : 'Sjekk bredde og avstand'; }
    if (d.rkkKb !== undefined) t.kalBredde = Number(String(e.target.value).replace(',', '.')) || 0;
    if (d.rkkKa !== undefined) t.kalAvstand = Number(String(e.target.value).replace(',', '.')) || 0;
  });
  el.addEventListener('change', (e) => { if (e.target.dataset.rkkKb !== undefined || e.target.dataset.rkkKa !== undefined) tegnKal(); });
}
