// «Kartbilde» i kartet: dra ut en rute, velg bakgrunn, oppløsning, UTM-sone og innhold, og last ned et georeferert
// JPG-bilde med verdensfil, projeksjon og LES_MEG i en ZIP – eller en PDF for utskrift med valgfri tittel, målestokk,
// tegnforklaring og nordpil. Beregningene ligger i kartbilde.js og kartpdf.js.
import * as KB from './kartbilde.js';
import * as KP from './kartpdf.js';
import { utmTilGeo } from './proj.js';
import { lagZip } from './maskindata.js';
import { etikettPunkt } from './proj.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function lagKartbilde({ L, kart, rot, hentPlan, fargeFor, fargeNavn = () => '', etikett = (b) => b.nr, melding, lastNed, settKartKlikk, planNavn = () => 'kartbilde', legende = () => ({ poster: [] }), app = 'SkogIQ.ai' }) {
  let aktiv = false; let rute = null; let start = null; let ramme = null; let arbeider = false; let utskrift = null;
  const valg = { bakgrunn: 'topo', opplosning: null, sone: null, bestand: true, etiketter: true, grense: true, kvalitet: 0.9,
    format: 'zip', papir: 'A4', retning: 'auto', malestokk: 0, tittel: '', visTittel: true, visMalestokk: true, visLegende: true, visNordpil: true };
  const el = () => rot();
  const S = () => hentPlan();

  function start_() {
    if (aktiv) return; aktiv = true; rute = null;
    const c = kart.getContainer(); c.classList.add('kartbilde-velger');
    kart.dragging.disable(); kart.boxZoom?.disable(); kart.doubleClickZoom.disable();
    settKartKlikk(() => {}); // klikk i kartet skal ikke åpne «Hva er her?» mens ruta dras
    c.addEventListener('pointerdown', ned, true);
    document.addEventListener('keydown', taster);
    tegnPanel();
  }
  function stopp() {
    if (!aktiv) return; aktiv = false;
    const c = kart.getContainer(); c.classList.remove('kartbilde-velger', 'kartbilde-drar');
    kart.dragging.enable(); kart.boxZoom?.enable(); kart.doubleClickZoom.enable();
    settKartKlikk(null);
    c.removeEventListener('pointerdown', ned, true); window.removeEventListener('pointermove', flytt, true); window.removeEventListener('pointerup', opp, true); window.removeEventListener('pointercancel', opp, true);
    document.removeEventListener('keydown', taster);
    ramme?.remove(); ramme = null; rute = null; start = null; utskrift?.remove(); utskrift = null;
    const e = el(); if (e) { e.hidden = true; e.innerHTML = ''; }
  }
  const taster = (e) => { if (e.key === 'Escape') stopp(); };

  // ---------- dra ut ruta ----------
  function ned(e) {
    if (rute && !e.target.closest('.leaflet-overlay-pane, .leaflet-tile-pane') && e.target !== kart.getContainer()) return;
    if (e.target.closest('.leaflet-control')) return;
    e.preventDefault(); e.stopPropagation();
    start = kart.mouseEventToLatLng(e); kart.getContainer().classList.add('kartbilde-drar');
    ramme?.remove(); utskrift?.remove(); utskrift = null; ramme = L.rectangle([start, start], { color: '#ff6a00', weight: 2, dashArray: '6 4', fillOpacity: 0.08, interactive: false }).addTo(kart);
    window.addEventListener('pointermove', flytt, true); window.addEventListener('pointerup', opp, true); window.addEventListener('pointercancel', opp, true);
  }
  function flytt(e) { if (!start) return; ramme.setBounds(L.latLngBounds(start, kart.mouseEventToLatLng(e))); }
  function opp(e) { 
    window.removeEventListener('pointermove', flytt, true); window.removeEventListener('pointerup', opp, true); window.removeEventListener('pointercancel', opp, true);
    kart.getContainer().classList.remove('kartbilde-drar');
    if (!start) return;
    const b = L.latLngBounds(start, kart.mouseEventToLatLng(e)); start = null;
    const a = kart.latLngToContainerPoint(b.getSouthWest()); const c = kart.latLngToContainerPoint(b.getNorthEast());
    if (Math.abs(a.x - c.x) < 12 || Math.abs(a.y - c.y) < 12) { ramme?.remove(); ramme = null; if (!rute) tegnPanel(); else ramme = L.rectangle(rute, ramme0()).addTo(kart); return; }
    rute = b; ramme.setBounds(b);
    valg.sone = KB.standardSone(b.getCenter().lng);
    valg.opplosning = KB.bestOpplosning(sv(), no(), { sone: valg.sone });
    tegnPanel();
  }
  const ramme0 = () => ({ color: '#ff6a00', weight: 2, dashArray: '6 4', fillOpacity: 0.08, interactive: false });
  const sv = () => [rute.getWest(), rute.getSouth()]; const no = () => [rute.getEast(), rute.getNorth()];
  const ut = () => KB.utsnitt(sv(), no(), { sone: valg.sone, opplosning: valg.opplosning });

  // ---------- panel ----------
  function tegnPanel() {
    const e = el(); if (!e) return; e.hidden = false;
    if (!rute) {
      e.innerHTML = `<div class="kb-topp"><b>🖼 Kartbilde</b><button type="button" class="knapp liten" data-kb="lukk" aria-label="Lukk">✕</button></div>
        <p class="hint"><b>Dra ut en rute i kartet</b> over området du vil eksportere.<span class="kb-lang"> Du får et georeferert JPG-bilde med verdensfil og projeksjon, klart for QGIS, ArcGIS og andre GIS-programmer.</span></p>`;
      return;
    }
    if (valg.format === 'pdf') return tegnPdfPanel(e);
    utskrift?.remove(); utskrift = null;
    const u = ut(); const stor = KB.forStort(u);
    const opp = KB.OPPLOSNINGER.map((r) => { const x = KB.utsnitt(sv(), no(), { sone: valg.sone, opplosning: r }); return `<option value="${r}" ${r === valg.opplosning ? 'selected' : ''} ${KB.forStort(x) ? 'disabled' : ''}>${String(r).replace('.', ',')} m per piksel – ${x.bredde.toLocaleString('nb-NO')} × ${x.hoyde.toLocaleString('nb-NO')}${KB.forStort(x) ? ' (for stort)' : ''}</option>`; }).join('');
    const farge = fargeNavn();
    e.innerHTML = `${topp()}
      <p class="kb-str ${stor ? 'feil' : ''}">${esc(KB.storrelseTekst(u))}</p>
      <label>Bakgrunn<select data-kb-valg="bakgrunn">${Object.entries(KB.BAKGRUNNER).map(([k, v]) => `<option value="${k}" ${k === valg.bakgrunn ? 'selected' : ''}>${esc(v.navn)}</option>`).join('')}</select></label>
      <label>Oppløsning<select data-kb-valg="opplosning">${opp}</select></label>
      <label>Koordinatsystem<select data-kb-valg="sone">${Object.entries(KB.SONER).map(([s, epsg]) => `<option value="${s}" ${Number(s) === valg.sone ? 'selected' : ''}>EUREF89 UTM ${s} (EPSG:${epsg})</option>`).join('')}</select></label>
      <fieldset class="kb-innhold"><legend>Innhold</legend>
        <label><input type="checkbox" data-kb-valg="bestand" ${valg.bestand ? 'checked' : ''}> Bestand${farge ? ` farget etter ${esc(farge.toLowerCase())}` : ''}</label>
        <label><input type="checkbox" data-kb-valg="etiketter" ${valg.etiketter ? 'checked' : ''}> Bestandsnummer</label>
        <label><input type="checkbox" data-kb-valg="grense" ${valg.grense ? 'checked' : ''}> Eiendomsgrense</label>
      </fieldset>
      <div class="kb-knapper"><button type="button" class="knapp primar" data-kb="eksporter" ${stor || arbeider ? 'disabled' : ''}>${arbeider ? esc(arbeider) : '⬇ Last ned (ZIP)'}</button><button type="button" class="knapp" data-kb="ny">Ny rute</button></div>
      <p class="hint">ZIP-fila har bildet (.jpg), verdensfil (.jgw), projeksjon (.prj og .aux.xml) og LES_MEG.txt. Pakk ut alt i samme mappe og åpne jpg-fila i GIS.</p>`;
  }
  const topp = () => `<div class="kb-topp"><b>🖼 Kartbilde</b><button type="button" class="knapp liten" data-kb="lukk" aria-label="Lukk">✕</button></div>
      <div class="kb-format" role="group" aria-label="Format"><button type="button" class="knapp liten ${valg.format === 'zip' ? 'aktiv' : ''}" data-kb="format" data-verdi="zip" aria-pressed="${valg.format === 'zip'}">Georeferert bilde</button><button type="button" class="knapp liten ${valg.format === 'pdf' ? 'aktiv' : ''}" data-kb="format" data-verdi="pdf" aria-pressed="${valg.format === 'pdf'}">PDF for utskrift</button></div>`;

  // ---------- PDF for utskrift ----------
  // Arket, rammen og utsnittet i UTM for valgene. Utsnittet ligger midt i ruta; med «Tilpass ruta» velges den minste
  // standard målestokken der hele ruta får plass.
  function pdfPlan() {
    const fp = valg.visLegende && valg.bestand ? legende() : { poster: [] };
    const poster = [...(valg.bestand ? fp.poster.map((x) => (x.tom ? { rgb: [255, 255, 255], kant: [150, 150, 150], tekst: x.tekst } : { rgb: blandHvit(rgb(x.farge), valg.bakgrunn === 'hvit' ? 0.85 : 0.5), tekst: x.tekst, kant: [27, 28, 25] })) : []),
      ...(valg.bestand ? [{ rgb: valg.bakgrunn === 'flyfoto' ? [242, 238, 90] : [27, 28, 25], tekst: 'Bestandsgrense', type: 'linje' }] : []),
      ...(valg.grense && S().eiendom?.grense ? [{ rgb: [208, 59, 59], tekst: 'Eiendomsgrense', type: 'stiplet' }] : [])];
    const legPoster = valg.visLegende ? poster : [];
    const u0 = KB.utsnitt(sv(), no(), { sone: valg.sone, opplosning: 1 });
    const liggende = valg.retning === 'auto' ? u0.meterBredde > u0.meterHoyde : valg.retning === 'liggende';
    const tittel = valg.visTittel ? (valg.tittel.trim() || planNavn()) : '';
    const o = KP.oppsett({ papir: valg.papir, liggende, tittel, legende: legPoster, malestokk: valg.visMalestokk, nordpil: valg.visNordpil });
    const auto = KP.tilpassMalestokk(u0.meterBredde, u0.meterHoyde, o.ramme); const ms = valg.malestokk || auto;
    const c = rute.getCenter();
    let dpi = KP.DPI; let u = KP.kartUtsnitt([c.lng, c.lat], o.ramme, ms, valg.sone, dpi);
    while (KB.forStort(u) && dpi > 100) { dpi -= 25; u = KP.kartUtsnitt([c.lng, c.lat], o.ramme, ms, valg.sone, dpi); }
    return { o, ms, auto, u, dpi, liggende, tittel, legPoster, fpTittel: fp.tittel, dekker: u.meterBredde >= u0.meterBredde * 0.999 && u.meterHoyde >= u0.meterHoyde * 0.999 };
  }
  // CSS-farge → [r, g, b] (via lerretet, som forstår alle CSS-farger).
  const rgbLerret = document.createElement('canvas').getContext('2d');
  function rgb(farge) {
    rgbLerret.fillStyle = '#000'; rgbLerret.fillStyle = farge;
    const f = rgbLerret.fillStyle; if (f[0] === '#') return [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));
    const m = f.match(/[\d.]+/g) || [255, 255, 255]; return m.slice(0, 3).map(Number);
  }
  // Bestandene er halvt gjennomsiktige i kartet; tegnforklaringen får samme farge som på lys bakgrunn.
  const blandHvit = (c, a) => c.map((v) => Math.round(v * a + 255 * (1 - a)));
  // Utskriftsrammen vises i kartet (blå), så brukeren ser hva som kommer med.
  function visUtskrift(u) {
    const hj = [[u.xmin, u.ymin], [u.xmax, u.ymin], [u.xmax, u.ymax], [u.xmin, u.ymax]].map(([x, y]) => { const [lo, la] = utmTilGeo(x, y, u.sone); return [la, lo]; });
    utskrift?.remove(); utskrift = L.polygon(hj, { color: '#1f6fd1', weight: 2, fill: false, interactive: false }).addTo(kart);
  }
  function tegnPdfPanel(e) {
    const P = pdfPlan(); visUtskrift(P.u);
    const msValg = [`<option value="0" ${!valg.malestokk ? 'selected' : ''}>Tilpass ruta (${KP.malestokkTekst(P.auto)})</option>`,
      ...KP.MALESTOKKER.map((m) => `<option value="${m}" ${m === valg.malestokk ? 'selected' : ''}>${KP.malestokkTekst(m)}</option>`)].join('');
    const stor = KB.forStort(P.u);
    e.innerHTML = `${topp()}
      <p class="kb-str ${stor ? 'feil' : ''}">${valg.papir} ${P.liggende ? 'liggende' : 'stående'} · ${KP.malestokkTekst(P.ms)} · kartet viser ${Math.round(P.u.meterBredde).toLocaleString('nb-NO')} × ${Math.round(P.u.meterHoyde).toLocaleString('nb-NO')} m${P.dekker ? '' : ' – <b>ruta er større enn arket</b>, velg mindre målestokk eller A3'}</p>
      <label>Tittel<input type="text" data-kb-valg="tittel" maxlength="80" value="${esc(valg.tittel)}" placeholder="${esc(planNavn())}"></label>
      <label>Papir<select data-kb-valg="papir">${['A4', 'A3'].map((x) => `<option ${x === valg.papir ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Retning<select data-kb-valg="retning">${[['auto', 'Etter ruta'], ['staende', 'Stående'], ['liggende', 'Liggende']].map(([k, t]) => `<option value="${k}" ${k === valg.retning ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Målestokk<select data-kb-valg="malestokk">${msValg}</select></label>
      <label>Bakgrunn<select data-kb-valg="bakgrunn">${Object.entries(KB.BAKGRUNNER).map(([k, v]) => `<option value="${k}" ${k === valg.bakgrunn ? 'selected' : ''}>${esc(v.navn)}</option>`).join('')}</select></label>
      <fieldset class="kb-innhold"><legend>Kartet</legend>
        <label><input type="checkbox" data-kb-valg="bestand" ${valg.bestand ? 'checked' : ''}> Bestand${fargeNavn() ? ` farget etter ${esc(fargeNavn().toLowerCase())}` : ''}</label>
        <label><input type="checkbox" data-kb-valg="etiketter" ${valg.etiketter ? 'checked' : ''}> Bestandsnummer</label>
        <label><input type="checkbox" data-kb-valg="grense" ${valg.grense ? 'checked' : ''}> Eiendomsgrense</label>
      </fieldset>
      <fieldset class="kb-innhold"><legend>På arket (valgfritt)</legend>
        <label><input type="checkbox" data-kb-valg="visTittel" ${valg.visTittel ? 'checked' : ''}> Tittel</label>
        <label><input type="checkbox" data-kb-valg="visMalestokk" ${valg.visMalestokk ? 'checked' : ''}> Målestokk</label>
        <label><input type="checkbox" data-kb-valg="visLegende" ${valg.visLegende ? 'checked' : ''}> Tegnforklaring</label>
        <label><input type="checkbox" data-kb-valg="visNordpil" ${valg.visNordpil ? 'checked' : ''}> Nordpil</label>
      </fieldset>
      <div class="kb-knapper"><button type="button" class="knapp primar" data-kb="eksporter" ${stor || arbeider ? 'disabled' : ''}>${arbeider ? esc(arbeider) : '⬇ Last ned PDF'}</button><button type="button" class="knapp" data-kb="ny">Ny rute</button></div>
      <p class="hint">Den blå rammen i kartet viser hva som kommer på arket. Skriv ut i 100 % (ikke «tilpass til side») for riktig målestokk.</p>`;
  }
  async function lagPdf() {
    if (arbeider || !rute) return;
    const P = pdfPlan(); if (KB.forStort(P.u)) return;
    const status = (t) => { arbeider = t; tegnPanel(); };
    try {
      const lerret = await lagLerret(P.u, status, { skala: P.dpi / 120, kilde: false });
      status('Lager PDF …');
      const blob = await new Promise((ok) => lerret.toBlob(ok, 'image/jpeg', 0.88));
      if (!blob) throw new Error('Kartet ble for stort for nettleseren. Velg A4 eller en annen målestokk.');
      const dato = new Date().toLocaleDateString('nb-NO');
      const { tittel, o } = P;
      const kilde = KB.BAKGRUNNER[valg.bakgrunn]?.kilde;
      const pdf = KP.lagKartPdf({
        jpeg: new Uint8Array(await blob.arrayBuffer()), bilde: [P.u.bredde, P.u.hoyde], oppsett: o,
        tittel, undertittel: tittel ? [valg.tittel.trim() && planNavn() !== valg.tittel.trim() ? planNavn() : '', dato].filter(Boolean).join(' · ') : '',
        malestokk: P.ms, visMalestokk: valg.visMalestokk, legende: P.legPoster, legendeTittel: P.fpTittel && valg.bestand ? `Tegnforklaring – ${P.fpTittel.toLowerCase()}` : 'Tegnforklaring', nordpil: valg.visNordpil,
        bunntekst: `EUREF89 UTM ${P.u.sone} (EPSG:${P.u.epsg})${kilde ? ` · Bakgrunn ${kilde}` : ''} · ${app} · ${dato} · Skriv ut i 100 % for riktig målestokk`,
        dokTittel: tittel || planNavn(),
      });
      lastNed(`${KB.trygtNavn(`${tittel || planNavn()}_${valg.papir}`)}.pdf`, new Blob([pdf], { type: 'application/pdf' }));
      arbeider = false; tegnPanel();
      melding(`PDF-en er lastet ned (${valg.papir}, ${KP.malestokkTekst(P.ms)}).`);
    } catch (err) {
      arbeider = false; tegnPanel();
      melding(err?.name === 'SecurityError' ? 'Nettleseren stoppet bakgrunnskartet. Prøv en annen bakgrunn.' : err?.message || 'Klarte ikke å lage PDF-en.', 7000);
    }
  }

  function klikk(e) {
    const k = e.target.closest('[data-kb]')?.dataset.kb; if (!k) return;
    if (k === 'lukk') stopp();
    if (k === 'ny') { rute = null; ramme?.remove(); ramme = null; utskrift?.remove(); utskrift = null; tegnPanel(); }
    if (k === 'eksporter') (valg.format === 'pdf' ? lagPdf() : eksporter());
    if (k === 'format') { valg.format = e.target.closest('[data-kb]').dataset.verdi; tegnPanel(); }
  }
  function endre(e) {
    const k = e.target.dataset.kbValg; if (!k) return;
    if (e.target.type === 'checkbox') valg[k] = e.target.checked;
    else if (k === 'tittel') { valg.tittel = e.target.value; return; } // ikke tegn panelet på nytt mens det skrives
    else if (['bakgrunn', 'papir', 'retning'].includes(k)) valg[k] = e.target.value;
    else { valg[k] = Number(e.target.value); if (k === 'sone' && KB.forStort(ut())) valg.opplosning = KB.bestOpplosning(sv(), no(), { sone: valg.sone }); }
    tegnPanel();
  }

  // ---------- eksport ----------
  const lastBilde = (url) => new Promise((ok, feil) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => feil(new Error('Fikk ikke hentet bakgrunnskartet.')); i.src = url; });
  async function eksporter() {
    if (arbeider || !rute) return;
    const u = ut(); if (KB.forStort(u)) return;
    const status = (t) => { arbeider = t; tegnPanel(); };
    try {
      const lerret = await lagLerret(u, status);
      status('Pakker filene …');
      const blob = await new Promise((ok) => lerret.toBlob(ok, 'image/jpeg', valg.kvalitet));
      if (!blob) throw new Error('Bildet ble for stort for nettleseren. Velg grovere oppløsning eller en mindre rute.');
      const navn = KB.trygtNavn(`${planNavn()}_kart_${u.opplosning}m`);
      const innhold = [valg.bestand && `bestand${fargeNavn() ? ` (${fargeNavn().toLowerCase()})` : ''}`, valg.etiketter && 'bestandsnummer', valg.grense && 'eiendomsgrense'].filter(Boolean);
      const filer = [
        { navn: `${navn}.jpg`, data: new Uint8Array(await blob.arrayBuffer()) },
        { navn: `${navn}.jgw`, data: KB.verdensfil(u) },
        { navn: `${navn}.prj`, data: KB.prj(u.sone) },
        { navn: `${navn}.jpg.aux.xml`, data: KB.auxXml(u.sone) },
        { navn: 'LES_MEG.txt', data: KB.lesMeg(u, { navn, bakgrunn: valg.bakgrunn, innhold, app }) },
      ];
      lastNed(`${navn}.zip`, new Blob([lagZip(filer)], { type: 'application/zip' }));
      arbeider = false; tegnPanel();
      melding(`Kartbildet er lastet ned (${u.bredde} × ${u.hoyde} piksler, EPSG:${u.epsg}).`);
    } catch (err) {
      arbeider = false; tegnPanel();
      melding(err?.name === 'SecurityError' ? 'Nettleseren stoppet bakgrunnskartet. Prøv en annen bakgrunn.' : err?.message || 'Klarte ikke å lage kartbildet.', 7000);
    }
  }

  // Lerretet med bakgrunn og bestand for utsnittet u (felles for ZIP og PDF).
  async function lagLerret(u, status, { skala = null, kilde = true } = {}) {
      status('Lager bildet …');
      const lerret = document.createElement('canvas'); lerret.width = u.bredde; lerret.height = u.hoyde;
      const g = lerret.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, u.bredde, u.hoyde);
      const bg = KB.BAKGRUNNER[valg.bakgrunn];
      if (bg?.fliser) await flyfoto(g, u, bg, status);
      if (bg?.wms) {
        // Flere ruter hentes samtidig (fire om gangen), og tegnes inn etter hvert som de kommer.
        const liste = KB.ruter(u, bg.maks); let ferdig = 0; let neste = 0;
        status(`Henter bakgrunn${liste.length > 1 ? ` (0 av ${liste.length})` : ''} …`);
        const arbeid = async () => {
          while (neste < liste.length) {
            const r = liste[neste++]; const bilde = await lastBilde(KB.bakgrunnUrl(valg.bakgrunn, r, u.epsg));
            g.drawImage(bilde, r.px, r.py, r.w, r.h); ferdig++;
            if (liste.length > 1) status(`Henter bakgrunn (${ferdig} av ${liste.length}) …`);
          }
        };
        await Promise.all(Array.from({ length: Math.min(4, liste.length) }, arbeid));
      }
      status('Tegner bestand …');
      tegnVektor(g, u, { skala, kilde });
      return lerret;
  }

  // Flyfoto: kartflisene hentes (seks om gangen) i en mosaikk og regnes om til UTM (kartbilde.js › omprojiser).
  async function flyfoto(g, u, bg, status) {
    const plan = KB.flisPlan(u, { maksZoom: bg.maksZoom });
    const mos = document.createElement('canvas'); mos.width = plan.bredde; mos.height = plan.hoyde;
    const mg = mos.getContext('2d', { willReadFrequently: true }); mg.fillStyle = '#ffffff'; mg.fillRect(0, 0, plan.bredde, plan.hoyde);
    const liste = []; for (let y = plan.y0; y <= plan.y1; y++) for (let x = plan.x0; x <= plan.x1; x++) liste.push([x, y]);
    let ferdig = 0; let neste = 0; let feil = 0;
    const arbeid = async () => {
      while (neste < liste.length) {
        const [x, y] = liste[neste++];
        try { const b = await lastBilde(KB.flisUrl(bg.fliser, plan.z, x, y)); mg.drawImage(b, (x - plan.x0) * 256, (y - plan.y0) * 256); } catch { feil++; }
        if (++ferdig % 10 === 0 || ferdig === liste.length) status(`Henter flyfoto (${ferdig} av ${liste.length} fliser) …`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, liste.length) }, arbeid));
    if (feil > liste.length / 4) throw new Error('Fikk ikke hentet flyfotoet. Prøv igjen, eller velg en annen bakgrunn.');
    status('Regner om til UTM …'); await new Promise((r) => setTimeout(r, 30));
    const kilde = mg.getImageData(0, 0, plan.bredde, plan.hoyde).data; mos.width = mos.height = 1;
    // I striper på 256 rader, så minnebruken holder seg nede på mobil.
    const RADER = 256; const stripe = g.createImageData(u.bredde, RADER);
    for (let fra = 0; fra < u.hoyde; fra += RADER) {
      const til = Math.min(u.hoyde, fra + RADER);
      KB.omprojiser(kilde, plan.bredde, plan.hoyde, plan, u, stripe.data, { fra, til });
      g.putImageData(stripe, 0, fra, 0, 0, u.bredde, til - fra);
    }
  }

  function tegnVektor(g, u, { skala: s = null, kilde: medKilde = true } = {}) {
    const plan = S(); const skala = s || Math.max(1, Math.min(u.bredde, u.hoyde) / 1200);
    const sti = (ringer) => { g.beginPath(); for (const ring of ringer) ring.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    if (valg.bestand) {
      for (const b of plan.bestand || []) {
        if (!b.geometri) continue;
        const farge = fargeFor(b);
        for (const poly of KB.pikselRinger(b.geometri, u)) {
          sti(poly);
          if (farge) { g.globalAlpha = valg.bakgrunn === 'hvit' ? 0.85 : 0.5; g.fillStyle = farge; g.fill('evenodd'); g.globalAlpha = 1; }
          g.lineWidth = 1.4 * skala; g.strokeStyle = valg.bakgrunn === 'flyfoto' ? '#f2ee5a' : '#1b1c19'; g.stroke();
        }
      }
    }
    if (valg.grense && plan.eiendom?.grense) {
      g.save(); g.setLineDash([8 * skala, 5 * skala]); g.lineWidth = 2.6 * skala; g.strokeStyle = '#d03b3b';
      for (const poly of KB.pikselRinger(plan.eiendom.grense, u)) { sti(poly); g.stroke(); }
      g.restore();
    }
    if (valg.etiketter) {
      const p = KB.tilPiksel(u); const fs = Math.round(15 * skala);
      g.font = `600 ${fs}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const b of plan.bestand || []) {
        const pt = b.geometri && etikettPunkt(b.geometri); if (!pt) continue;
        const [x, y] = p(...KB.utmFra(pt, u.sone));
        if (x < 0 || y < 0 || x > u.bredde || y > u.hoyde) continue;
        const t = String(etikett(b) ?? ''); if (!t) continue;
        g.lineWidth = 3 * skala; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, x, y); g.fillStyle = '#111'; g.fillText(t, x, y);
      }
    }
    // Kilde nederst til høyre.
    const kilde = medKilde && KB.BAKGRUNNER[valg.bakgrunn]?.kilde; if (kilde) {
      const fs = Math.round(10 * skala); g.font = `${fs}px system-ui, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'bottom';
      const t = `Bakgrunn ${kilde} · ${app}`; const w = g.measureText(t).width;
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(u.bredde - w - 8 * skala, u.hoyde - fs - 6 * skala, w + 8 * skala, fs + 6 * skala);
      g.fillStyle = '#222'; g.fillText(t, u.bredde - 4 * skala, u.hoyde - 3 * skala);
    }
  }

  return { start: start_, stopp, aktiv: () => aktiv, klikk, endre };
}
