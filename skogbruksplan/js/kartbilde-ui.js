// «Kartbilde» i kartet: dra ut en rute, velg bakgrunn, oppløsning, UTM-sone og innhold, og last ned et georeferert
// JPG-bilde med verdensfil, projeksjon og LES_MEG i en ZIP – eller en PDF for utskrift med valgfri tittel, målestokk,
// tegnforklaring og nordpil. Beregningene ligger i kartbilde.js og kartpdf.js.
import * as KB from './kartbilde.js';
import * as KP from './kartpdf.js';
import { utmTilGeo } from './proj.js';
import { lagZip } from './maskindata.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function lagKartbilde({ L, kart, rot, hentPlan, fargeFor, fargeNavn = () => '', etikett = (b) => b.nr, melding, lastNed, settKartKlikk, planNavn = () => 'kartbilde', legende = () => ({ poster: [] }), kartlag = () => ({}), wmsMellomledd = () => null, app = 'SkogIQ.ai' }) {
  let aktiv = false; let rute = null; let start = null; let ramme = null; let arbeider = false; let utskrift = null;
  const valg = { bakgrunn: 'kart', lagAv: new Set(), opplosning: null, sone: null, kvalitet: 0.9,
    format: 'zip', papir: 'A4', retning: 'auto', malestokk: 0, tittel: '', visTittel: true, visMalestokk: true, visLegende: true, visNordpil: true };
  const el = () => rot();
  const S = () => hentPlan();

  function start_() {
    if (aktiv) return; aktiv = true; rute = null; valg.bakgrunn = 'kart';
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
    e.innerHTML = `${topp()}
      <p class="kb-str ${stor ? 'feil' : ''}">${esc(KB.storrelseTekst(u))}</p>
      ${bakgrunnValg()}
      <label>Oppløsning<select data-kb-valg="opplosning">${opp}</select></label>
      <label>Koordinatsystem<select data-kb-valg="sone">${Object.entries(KB.SONER).map(([s, epsg]) => `<option value="${s}" ${Number(s) === valg.sone ? 'selected' : ''}>EUREF89 UTM ${s} (EPSG:${epsg})</option>`).join('')}</select></label>
      ${lagValg()}
      <div class="kb-knapper"><button type="button" class="knapp primar" data-kb="eksporter" ${stor || arbeider ? 'disabled' : ''}>${arbeider ? esc(arbeider) : '⬇ Last ned (ZIP)'}</button><button type="button" class="knapp" data-kb="ny">Ny rute</button></div>
      <p class="hint">ZIP-fila har bildet (.jpg), verdensfil (.jgw), projeksjon (.prj og .aux.xml) og LES_MEG.txt. Pakk ut alt i samme mappe og åpne jpg-fila i GIS.</p>`;
  }
  const topp = () => `<div class="kb-topp"><b>🖼 Kartbilde</b><button type="button" class="knapp liten" data-kb="lukk" aria-label="Lukk">✕</button></div>
      <div class="kb-format" role="group" aria-label="Format"><button type="button" class="knapp liten ${valg.format === 'zip' ? 'aktiv' : ''}" data-kb="format" data-verdi="zip" aria-pressed="${valg.format === 'zip'}">Georeferert bilde</button><button type="button" class="knapp liten ${valg.format === 'pdf' ? 'aktiv' : ''}" data-kb="format" data-verdi="pdf" aria-pressed="${valg.format === 'pdf'}">PDF for utskrift</button></div>`;

  // ---------- PDF for utskrift ----------
  // Arket, rammen og utsnittet i UTM for valgene. Utsnittet ligger midt i ruta; med «Tilpass ruta» velges den minste
  // standard målestokken der hele ruta får plass.
  function pdfPlan() {
    // Tegnforklaringen: bestandsfargene («Farg etter»), bestands- og eiendomsgrensen og hvert kartlag som er med.
    const grupper = kartlagListe(); const med = (navn) => grupper.some((x) => x.navn === navn && !valg.lagAv.has(navn));
    const bestandSti = grupper.find((x) => x.navn === 'Bestand')?.blader.find((l) => l instanceof L.Path);
    const fp = med('Bestand') ? legende() : { poster: [] };
    const fyllA = bestandSti?.options.fillOpacity ?? 0.5; const kant = rgb(bestandSti?.options.color || '#1b1c19');
    const poster = [...fp.poster.map((x) => (x.tom ? { rgb: [255, 255, 255], kant: [150, 150, 150], tekst: x.tekst } : { rgb: blandHvit(rgb(x.farge), fyllA), tekst: x.tekst, kant })),
      ...(med('Bestand') ? [{ rgb: kant, tekst: 'Bestandsgrense', type: 'linje' }] : []),
      ...(med('Eiendomsgrense') ? [{ rgb: [208, 59, 59], tekst: 'Eiendomsgrense', type: 'stiplet' }] : [])];
    for (const x of kartlag().legende?.() || []) {
      if (!med(x.navn) || !x.poster?.length) continue;
      poster.push({ type: 'overskrift', tekst: x.tittel || x.navn, lag: x.navn }, ...x.poster.map((y) => ({ rgb: blandHvit(rgb(y.farge), y.alfa ?? 1), tekst: y.tekst, type: y.type, kant: [90, 90, 90], lag: x.navn })));
    }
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
      ${bakgrunnValg()}
      ${lagValg()}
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
      const { lerret, kilder, advarsler } = await lagLerret(P.u, status, { skala: P.dpi / 120, kilde: false });
      status('Lager PDF …');
      const blob = await new Promise((ok) => lerret.toBlob(ok, 'image/jpeg', 0.88));
      if (!blob) throw new Error('Kartet ble for stort for nettleseren. Velg A4 eller en annen målestokk.');
      const dato = new Date().toLocaleDateString('nb-NO');
      const { tittel, o } = P;
      const kilde = kilder.join(' · ');
      const pdf = KP.lagKartPdf({
        jpeg: new Uint8Array(await blob.arrayBuffer()), bilde: [P.u.bredde, P.u.hoyde], oppsett: o,
        tittel, undertittel: tittel ? [valg.tittel.trim() && planNavn() !== valg.tittel.trim() ? planNavn() : '', dato].filter(Boolean).join(' · ') : '',
        malestokk: P.ms, visMalestokk: valg.visMalestokk, legende: P.legPoster.filter((x) => !x.lag || !advarsler.has(x.lag)) /* lag som ikke kunne hentes, står ikke i tegnforklaringen */, legendeTittel: P.fpTittel && fpMed() ? `Tegnforklaring – ${P.fpTittel.toLowerCase()}` : 'Tegnforklaring', nordpil: valg.visNordpil,
        bunntekst: `EUREF89 UTM ${P.u.sone} (EPSG:${P.u.epsg})${kilde ? ` · Kilder: ${kilde}` : ''} · ${app} · ${dato} · Skriv ut i 100 % for riktig målestokk`,
        dokTittel: tittel || planNavn(),
      });
      lastNed(`${KB.trygtNavn(`${tittel || planNavn()}_${valg.papir}`)}.pdf`, new Blob([pdf], { type: 'application/pdf' }));
      arbeider = false; tegnPanel();
      melding(`PDF-en er lastet ned (${valg.papir}, ${KP.malestokkTekst(P.ms)}).${advarselTekst(advarsler)}`, advarsler.size ? 9000 : undefined);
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
    const lag = e.target.dataset.kbLag; if (lag != null) { if (e.target.checked) valg.lagAv.delete(lag); else valg.lagAv.add(lag); tegnPanel(); return; }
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
      const { lerret, kilder, advarsler } = await lagLerret(u, status);
      status('Pakker filene …');
      const blob = await new Promise((ok) => lerret.toBlob(ok, 'image/jpeg', valg.kvalitet));
      if (!blob) throw new Error('Bildet ble for stort for nettleseren. Velg grovere oppløsning eller en mindre rute.');
      const navn = KB.trygtNavn(`${planNavn()}_kart_${u.opplosning}m`);
      const innhold = kartlagListe().filter((x) => !valg.lagAv.has(x.navn)).map((x) => lagEtikett(x.navn)).filter((n) => !advarsler.has(n)); // lag som ikke kunne hentes, står under «Ikke med»
      const filer = [
        { navn: `${navn}.jpg`, data: new Uint8Array(await blob.arrayBuffer()) },
        { navn: `${navn}.jgw`, data: KB.verdensfil(u) },
        { navn: `${navn}.prj`, data: KB.prj(u.sone) },
        { navn: `${navn}.jpg.aux.xml`, data: KB.auxXml(u.sone) },
        { navn: 'LES_MEG.txt', data: KB.lesMeg(u, { navn, bakgrunn: bakgrunnNokkel() || 'hvit', bakgrunnNavn: bakgrunnNokkel() ? null : grunnkartInfo().navn, innhold, ikkeMed: [...advarsler], kilder, app }) },
      ];
      lastNed(`${navn}.zip`, new Blob([lagZip(filer)], { type: 'application/zip' }));
      arbeider = false; tegnPanel();
      melding(`Kartbildet er lastet ned (${u.bredde} × ${u.hoyde} piksler, EPSG:${u.epsg}).${advarselTekst(advarsler)}`, advarsler.size ? 9000 : undefined);
    } catch (err) {
      arbeider = false; tegnPanel();
      melding(err?.name === 'SecurityError' ? 'Nettleseren stoppet bakgrunnskartet. Prøv en annen bakgrunn.' : err?.message || 'Klarte ikke å lage kartbildet.', 7000);
    }
  }

  // Lerretet for utsnittet u (felles for ZIP og PDF): bakgrunnen, og så kartlagene slik de vises i kartet.
  async function lagLerret(u, status, { skala = null, kilde = true } = {}) {
    status('Lager bildet …');
    const lerret = document.createElement('canvas'); lerret.width = u.bredde; lerret.height = u.hoyde;
    const g = lerret.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, u.bredde, u.hoyde);
    const nokkel = bakgrunnNokkel(); const bg = KB.BAKGRUNNER[nokkel];
    if (bg?.fliser) await flyfoto(g, u, bg, status);
    if (bg?.wms) {
      // Flere ruter hentes samtidig (fire om gangen), og tegnes inn etter hvert som de kommer.
      const liste = KB.ruter(u, bg.maks); let ferdig = 0; let neste = 0;
      status(`Henter bakgrunn${liste.length > 1 ? ` (0 av ${liste.length})` : ''} …`);
      const arbeid = async () => {
        while (neste < liste.length) {
          const r = liste[neste++]; const bilde = await lastBilde(KB.bakgrunnUrl(nokkel, r, u.epsg));
          g.drawImage(bilde, r.px, r.py, r.w, r.h); ferdig++;
          if (liste.length > 1) status(`Henter bakgrunn (${ferdig} av ${liste.length}) …`);
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, liste.length) }, arbeid));
    }
    const sk = skala || Math.max(1, Math.min(u.bredde, u.hoyde) / 1200);
    const advarsler = new Set(); const kilder = new Set(bg?.kilde ? [bg.kilde] : []);
    await tegnKartlag(g, u, { skala: sk, status, advarsler, kilder });
    if (kilde) tegnKilde(g, u, sk, [...kilder]);
    return { lerret, kilder: [...kilder], advarsler };
  }
  const advarselTekst = (a) => (a.size ? ` Disse kartlagene kunne ikke tas med (tjenesten tillater det ikke eller svarte ikke): ${[...a].join(', ')}.` : '');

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

  // ---------- kartlagene slik de vises i kartet ----------
  // Bildet/PDF-en skal vise det brukeren ser: alle kartlag som er slått på (bestand, etiketter, grenser, MiS,
  // kantsoner, veier, naturtyper, arealplaner, markfuktighet, egne lag …), med samme farger, streker og rekkefølge.
  const grunnkartInfo = () => kartlag().grunnkart || {};
  // «Som i kartet»: topografisk, gråtone og flyfoto hentes rett i UTM (skarpere). Andre grunnkart (ØK, satellitt)
  // tegnes fra kartlaget selv.
  const bakgrunnNokkel = () => { if (valg.bakgrunn !== 'kart') return valg.bakgrunn; const n = grunnkartInfo().nokkel; return KB.BAKGRUNNER[n] ? n : null; };
  function bakgrunnValg() {
    const gk = grunnkartInfo().navn;
    return `<label>Bakgrunn<select data-kb-valg="bakgrunn"><option value="kart" ${valg.bakgrunn === 'kart' ? 'selected' : ''}>Som i kartet${gk ? ` (${esc(gk)})` : ''}</option>${Object.entries(KB.BAKGRUNNER).map(([k, v]) => `<option value="${k}" ${k === valg.bakgrunn ? 'selected' : ''}>${esc(v.navn)}</option>`).join('')}</select></label>`;
  }
  const lagEtikett = (navn) => (navn === 'Bestand' && fargeNavn() ? `Bestand farget etter ${fargeNavn().toLowerCase()}` : navn);
  function lagValg() {
    const gr = kartlagListe().filter((x) => x.navn !== 'Grunnkart');
    if (!gr.length) return '<p class="hint">Ingen kartlag er slått på i kartet – bare bakgrunnen kommer med.</p>';
    return `<fieldset class="kb-innhold"><legend>Kartlag (som i kartet)</legend>${gr.map((x) => `<label><input type="checkbox" data-kb-lag="${esc(x.navn)}" ${valg.lagAv.has(x.navn) ? '' : 'checked'}> ${esc(lagEtikett(x.navn))}</label>`).join('')}</fieldset>`;
  }
  const fpMed = () => kartlagListe().some((x) => x.navn === 'Bestand' && !valg.lagAv.has('Bestand'));

  // Alle kartlag i kartet, samlet per navn (fra lagvelgeren eller appen). Bare «bladene» tegnes; grupper (GeoJSON,
  // layerGroup) gir navnet. Faste etiketter knyttet til en flate hører til flatens lag.
  function kartlagListe() {
    const info = kartlag(); const navnFor = info.navn || new Map(); const ignorer = new Set([...(info.ignorer || []), ramme, utskrift].filter(Boolean));
    const alle = []; kart.eachLayer((l) => alle.push(l));
    const forelder = new Map();
    for (const l of alle) if (l instanceof L.LayerGroup) l.eachLayer((c) => forelder.set(c, l));
    for (const l of alle) if (l instanceof L.Tooltip && l._source && !forelder.has(l)) forelder.set(l, l._source);
    const topp = (l) => { let x = l; const sett = new Set(); while (forelder.has(x) && !sett.has(x)) { sett.add(x); x = forelder.get(x); } return x; };
    const grunn = grunnkartInfo().lag; const brukGrunn = valg.bakgrunn === 'kart' && !bakgrunnNokkel();
    const grupper = new Map();
    for (const l of alle) {
      if (l instanceof L.LayerGroup || l instanceof L.Popup) continue;
      if (l instanceof L.Tooltip && !l.options.permanent) continue;
      if (!(l instanceof L.GridLayer || l instanceof L.Path || l instanceof L.Marker || l instanceof L.Tooltip)) continue;
      const t = topp(l);
      if (ignorer.has(t) || ignorer.has(l)) continue;
      if (t === grunn && !brukGrunn) continue;
      if (t !== grunn && Object.values(info.grunnkartLag || {}).includes(t)) continue; // andre grunnkart som ligger igjen
      const navn = t === grunn ? 'Grunnkart' : navnFor.get(t) || 'Andre kartlag';
      if (!grupper.has(navn)) grupper.set(navn, { navn, blader: [] });
      grupper.get(navn).blader.push(l);
    }
    return [...grupper.values()];
  }

  const PANE_Z = { tilePane: 200, overlayPane: 400, shadowPane: 500, markerPane: 600, tooltipPane: 650 };
  const paneZ = (navn) => { const el = kart.getPane(navn); const z = el && parseFloat(getComputedStyle(el).zIndex); return Number.isFinite(z) ? z : PANE_Z[navn] ?? 400; };
  const lagZ = (l) => {
    if (l instanceof L.GridLayer) return paneZ(l.options.pane || 'tilePane') + (l.options.zIndex || 1) / 1000;
    if (l instanceof L.Tooltip) return paneZ(l.options.pane || 'tooltipPane');
    if (l instanceof L.Marker) return paneZ(l.options.pane || 'markerPane');
    return paneZ(l.options.pane || 'overlayPane');
  };
  const rensHtml = (h) => String(h || '').replace(/<[^>]*>/g, '').replace(/&copy;/g, '©').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

  async function tegnKartlag(g, u, { skala, status, advarsler, kilder }) {
    const grupper = kartlagListe().filter((x) => !valg.lagAv.has(x.navn));
    const blader = grupper.flatMap((x) => x.blader.map((l) => ({ l, navn: x.navn }))).map((x, i) => ({ ...x, i, z: lagZ(x.l) })).sort((a, b) => a.z - b.z || a.i - b.i);
    const px = pikselFn(u);
    for (const { l, navn } of blader) {
      try {
        if (l instanceof L.GridLayer) { status(`Henter ${navn === 'Grunnkart' ? 'grunnkartet' : `«${lagEtikett(navn)}»`} …`); await tegnRaster(g, u, l); }
        else if (l instanceof L.Path) await tegnSti(g, u, l, skala, px);
        else await tegnMerke(g, u, l, skala, px);
        const a = rensHtml(l.getAttribution?.() || l.options?.attribution); if (a) kilder.add(a);
      } catch (e) { if (e?.name === 'SecurityError' || l instanceof L.GridLayer) advarsler.add(lagEtikett(navn)); }
    }
    status('Tegner …');
  }
  const pikselFn = (u) => { const p = KB.tilPiksel(u); return ([lon, lat]) => p(...KB.utmFra([lon, lat], u.sone)); };

  // Rasterlag (WMS, kartfliser, egne flislag): på et eget lerret, så gjennomsiktighet og filter blir som i kartet.
  async function tegnRaster(g, u, l) {
    const lc = document.createElement('canvas'); lc.width = u.bredde; lc.height = u.hoyde; const lg = lc.getContext('2d');
    let ok = false;
    if (l.wmsParams && l._url) {
      // WMS hentes rett i UTM med samme lag og stil som i kartet. Støtter ikke tjenesten UTM, brukes kartflisene.
      try {
        const liste = KB.ruter(u, 2048); let neste = 0;
        const arbeid = async () => { while (neste < liste.length) { const r = liste[neste++]; lg.drawImage(await lastBilde(KB.wmsUtmUrl(wmsMellomledd(l._url) || l._url, l.wmsParams, r, u.epsg)), r.px, r.py, r.w, r.h); } };
        await Promise.all(Array.from({ length: Math.min(4, liste.length) }, arbeid));
        lg.getImageData(0, 0, 1, 1); ok = true;
      } catch { lg.clearRect(0, 0, u.bredde, u.hoyde); }
    }
    if (!ok) await fraFliser(lg, u, l);
    const c = l.getContainer?.(); const f = c && !c.classList.contains('grunnkart') ? getComputedStyle(c).filter : 'none';
    g.save(); g.globalAlpha = l.options.opacity ?? 1; if (f && f !== 'none') g.filter = f; g.drawImage(lc, 0, 0); g.restore();
    lc.width = lc.height = 1;
  }
  async function fraFliser(lg, u, l) {
    const o = l.options;
    const plan = KB.flisPlan(u, { maksZoom: Math.min(19, o.maxNativeZoom ?? o.maxZoom ?? 19), minZoom: Math.max(1, o.minNativeZoom ?? o.minZoom ?? 1) });
    const mos = document.createElement('canvas'); mos.width = plan.bredde; mos.height = plan.hoyde;
    const mg = mos.getContext('2d', { willReadFrequently: true });
    const liste = []; for (let y = plan.y0; y <= plan.y1; y++) for (let x = plan.x0; x <= plan.x1; x++) liste.push([x, y]);
    let neste = 0; let feil = 0;
    const flis = async (x, y) => {
      const c = L.point(x, y); c.z = plan.z;
      if (l instanceof L.TileLayer) {
        const gammel = l._tileZoom; l._tileZoom = plan.z; let url; try { url = l.getTileUrl(c); } finally { l._tileZoom = gammel; }
        return lastBilde(url);
      }
      return new Promise((ok, nei) => { const tid = setTimeout(() => nei(new Error('tid')), 20000); const el = l.createTile(c, (e, t) => { clearTimeout(tid); if (e) nei(e); else ok(t || el); }); });
    };
    const arbeid = async () => { while (neste < liste.length) { const [x, y] = liste[neste++]; try { mg.drawImage(await flis(x, y), (x - plan.x0) * 256, (y - plan.y0) * 256, 256, 256); } catch { feil++; } } };
    await Promise.all(Array.from({ length: Math.min(6, liste.length) }, arbeid));
    if (feil === liste.length) throw new Error('ingen fliser');
    const kilde = mg.getImageData(0, 0, plan.bredde, plan.hoyde).data; mos.width = mos.height = 1; // SecurityError hvis tjenesten ikke tillater det
    const RADER = 256; const stripe = lg.createImageData(u.bredde, RADER);
    for (let fra = 0; fra < u.hoyde; fra += RADER) {
      const til = Math.min(u.hoyde, fra + RADER);
      KB.omprojiser(kilde, plan.bredde, plan.hoyde, plan, u, stripe.data, { fra, til, alfa: true });
      lg.putImageData(stripe, 0, fra, 0, 0, u.bredde, til - fra);
    }
  }

  // Flater, linjer og punkter med stilen de har i kartet (farge, strek, stipling, fyll og skravur).
  const strek = (d, sk) => String(d || '').split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0).map((n) => n * sk);
  async function tegnSti(g, u, l, skala, px) {
    const o = l.options;
    g.save(); g.beginPath();
    if (l instanceof L.CircleMarker) {
      const c = l.getLatLng(); const [x, y] = px([c.lng, c.lat]);
      const rad = l instanceof L.Circle ? l.getRadius() / u.opplosning : (o.radius ?? 10) * skala;
      if (x < -rad || y < -rad || x > u.bredde + rad || y > u.hoyde + rad) { g.restore(); return; }
      g.arc(x, y, Math.max(0.5, rad), 0, Math.PI * 2);
    } else {
      const lukket = l instanceof L.Polygon;
      for (const ring of KB.latLngRinger(l.getLatLngs())) { ring.forEach((pt, i) => { const [x, y] = px(pt); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (lukket) g.closePath(); }
    }
    if (o.fill) {
      const farge = o.fillColor || o.color || '#3388ff'; const regel = o.fillRule || 'evenodd';
      g.globalAlpha = o.fillOpacity ?? 0.2;
      const m = /^url\(['"]?#([^'")]+)/.exec(farge);
      if (m) { const bilde = await monster(m[1], u, skala); if (bilde) { g.save(); g.clip(regel); g.drawImage(bilde, 0, 0); g.restore(); } }
      else { g.fillStyle = farge; g.fill(regel); }
    }
    if (o.stroke !== false && (o.weight ?? 3) > 0 && (o.opacity ?? 1) > 0) {
      g.globalAlpha = o.opacity ?? 1; g.strokeStyle = o.color || '#3388ff'; g.lineWidth = (o.weight ?? 3) * skala;
      g.lineCap = o.lineCap || 'round'; g.lineJoin = o.lineJoin || 'round'; g.setLineDash(strek(o.dashArray, skala)); g.stroke();
    }
    g.restore();
  }
  // SVG-mønstrene i kartet (MiS-skravur, myr, impediment …) som et bilde over hele utsnittet, klippet til flaten.
  const monstre = new Map();
  function monster(id, u, skala) {
    const n = `${id}|${u.bredde}x${u.hoyde}|${skala}`; if (monstre.has(n)) return monstre.get(n);
    const el = document.getElementById(id); if (!el) return null;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${u.bredde}" height="${u.hoyde}" viewBox="0 0 ${u.bredde / skala} ${u.hoyde / skala}"><defs>${new XMLSerializer().serializeToString(el)}</defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
    const p = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
    if (monstre.size > 20) monstre.clear(); monstre.set(n, p); return p;
  }
  // Etiketter og merker (bestandsnummer, teignavn, ikoner …) slik de står i kartet.
  async function tegnMerke(g, u, l, skala, px) {
    const el = l.getElement?.() || l._icon || l._container; if (!el?.isConnected) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return;
    const ll = l.getLatLng(); const [x, y] = px([ll.lng, ll.lat]);
    if (x < -50 || y < -50 || x > u.bredde + 50 || y > u.hoyde + 50) return;
    const tekst = (el.innerText || '').split('\n').map((t) => t.trim()).filter(Boolean);
    if (!tekst.length) {
      const img = el.tagName === 'IMG' ? el : el.querySelector('img'); if (!img?.src) return;
      const b = await lastBilde(img.src); const w = (img.width || b.width) * skala; const h = (img.height || b.height) * skala;
      const a = l.options.icon?.options?.iconAnchor; const ax = a ? a[0] * skala : w / 2; const ay = a ? a[1] * skala : h / 2;
      g.drawImage(b, x - ax, y - ay, w, h); return;
    }
    const tcs = getComputedStyle(el.querySelector('span, b') || el);
    const fs = (parseFloat(tcs.fontSize) || 12) * skala; const lh = fs * 1.15;
    g.save(); g.font = `${tcs.fontWeight} ${fs}px ${tcs.fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const y0 = y - ((tekst.length - 1) * lh) / 2;
    const bg = cs.backgroundColor;
    if (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg)) {
      const w = Math.max(...tekst.map((t) => g.measureText(t).width)) + 8 * skala; const h = tekst.length * lh + 4 * skala;
      g.fillStyle = bg; g.fillRect(x - w / 2, y - h / 2, w, h);
    }
    const farge = tcs.color || '#111'; const lys = rgb(farge).reduce((s, v, i) => s + v * [0.3, 0.59, 0.11][i], 0) > 150;
    tekst.forEach((t, i) => {
      g.lineWidth = 3 * skala; g.strokeStyle = lys ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.9)'; g.strokeText(t, x, y0 + i * lh);
      g.fillStyle = farge; g.fillText(t, x, y0 + i * lh);
    });
    g.restore();
  }
  // Kilder nederst til høyre (bare i georeferert bilde – PDF-en har dem i bunnteksten).
  function tegnKilde(g, u, skala, kilder) {
    if (!kilder.length) return;
    const fs = Math.round(10 * skala); g.font = `${fs}px system-ui, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'bottom';
    let t = `${kilder.join(' · ')} · ${app}`; while (t.length > 20 && g.measureText(t).width > u.bredde - 16 * skala) t = `${t.slice(0, -2)}…`;
    const w = g.measureText(t).width;
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(u.bredde - w - 8 * skala, u.hoyde - fs - 6 * skala, w + 8 * skala, fs + 6 * skala);
    g.fillStyle = '#222'; g.fillText(t, u.bredde - 4 * skala, u.hoyde - 3 * skala);
  }

  return { start: start_, stopp, aktiv: () => aktiv, klikk, endre };
}
