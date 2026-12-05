// Les virkesoppgjør, kontrakter og tilbud fra PDF i Tømmersalg-dialogen (tommerraad-ui.js). Mange filer kan velges
// eller slippes samtidig. Filene leses i nettleseren (pdf-tekst.js) og tolkes (oppgjor-les.js). De lastes ikke opp
// til SkogIQ-serveren, og innholdet forkastes når dataene er hentet ut. Skannede eller uklare filer kan leses med KI
// med brukerens egen Anthropic-nøkkel, bare når brukeren selv velger det. Alt vises for kontroll før det lagres.
import { pdfTekst, MAKS_BYTE } from './pdf-tekst.js';
import { tolkTekst, fraKi, erDuplikat, KI_SKJEMA, KI_INSTRUKS } from './oppgjor-les.js';
import { rensOppgjor, sjekkOppgjor, nyttOppgjor, KILDER, SALGSFORMER } from './tommerraad.js';
import { SORTIMENT } from './tommer-felles.js';
import { TILTAKSTYPER, HOGSTTYPER } from './model.js';
import { SDK_URL, MODELL, NOKKEL } from './assistent.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hogstNavn = (t) => TILTAKSTYPER[t]?.navn || t;
const SAMTIDIG = 3;
const STATUS = { venter: '⏳ Venter', leser: '⏳ Leser …', lest: '✅ Lest', usikker: '⚠️ Kontroller', skannet: '🖼 Skannet (uten tekst)', ki: '🤖 Leser med KI …', feil: '❌ Kunne ikke leses' };
const harNokkel = () => { try { return !!localStorage.getItem(NOKKEL); } catch { return false; } };
const nyId = () => `pf${Math.random().toString(36).slice(2, 9)}`;

// Kø med filer som leses. Filinnholdet (data) holdes bare til teksten er hentet ut, eller til KI-lesingen er ferdig.
export function lagLeser({ S, varsle = () => {} }) {
  const ko = [];
  const settForslag = (x, f) => {
    x.forslag = f; x.merknader = []; x.status = f.sikker ? 'lest' : 'usikker';
    const o = rensOppgjor({ ...nyttOppgjor(S(), null), kjoper: f.kjoper, kilde: f.kilde, salgsform: f.salgsform, drift: f.drift, sortiment: Object.fromEntries(Object.entries(f.sortiment).map(([k, v]) => [k, { m3: v.m3 ?? 0, pris: v.pris }])) });
    x.utkast = { ...o, sortiment: Object.fromEntries(Object.entries(f.sortiment).map(([k, v]) => [k, { m3: v.m3, pris: v.pris }])), dato: f.dato || '', merknad: `Lest fra ${x.navn}${f.ki ? ' med KI' : ''}` };
    x.duplikat = erDuplikat(S().tommeroppgjor, x.utkast); x.valgt = !x.duplikat && Object.keys(f.sortiment).length > 0;
  };
  async function lesEn(x) {
    x.status = 'leser'; varsle();
    try {
      const r = await pdfTekst(x.data.slice()); // PDF.js overtar bufferen; originalen trengs til eventuell KI-lesing
      if (!r.harTekst) { x.status = 'skannet'; x.merknader = ['PDF-en er et bilde uten tekst. Den kan leses med KI.']; }
      else { settForslag(x, tolkTekst(r.tekst)); if (x.status === 'lest') x.data = null; } // filen forkastes når dataene er hentet ut
    } catch (e) { x.status = 'feil'; x.merknader = [`Kunne ikke lese filen: ${e.message || e}`]; x.data = null; }
    varsle();
  }
  async function kjor() {
    const venter = () => ko.find((x) => x.status === 'venter');
    const arbeider = async () => { for (let x = venter(); x; x = venter()) await lesEn(x); };
    await Promise.all(Array.from({ length: SAMTIDIG }, arbeider));
  }
  return {
    ko,
    async leggTil(filer) {
      for (const f of filer) {
        if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { ko.push({ id: nyId(), navn: f.name, status: 'feil', merknader: ['Bare PDF-filer kan leses.'] }); continue; }
        if (f.size > MAKS_BYTE) { ko.push({ id: nyId(), navn: f.name, status: 'feil', merknader: ['Filen er større enn 15 MB.'] }); continue; }
        ko.push({ id: nyId(), navn: f.name, status: 'venter', data: new Uint8Array(await f.arrayBuffer()), merknader: [] });
      }
      varsle(); await kjor();
    },
    // KI-lesing av valgte filer med brukerens egen nøkkel (Anthropic).
    async lesMedKi(ider) {
      let nokkel = ''; try { nokkel = localStorage.getItem(NOKKEL) || ''; } catch { /* ingen */ }
      if (!nokkel) throw new Error('Legg inn din Anthropic-nøkkel under «Spør AI» først.');
      const sdk = await import(SDK_URL); const klient = new sdk.default({ apiKey: nokkel, dangerouslyAllowBrowser: true });
      const les = async (x) => {
        if (!x.data) return; x.status = 'ki'; varsle();
        try {
          let s = ''; for (let i = 0; i < x.data.length; i += 0x8000) s += String.fromCharCode(...x.data.subarray(i, i + 0x8000));
          const svar = await klient.messages.create({
            model: MODELL, max_tokens: 4000,
            output_config: { effort: 'low', format: { type: 'json_schema', schema: KI_SKJEMA } },
            messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: btoa(s) } }, { type: 'text', text: KI_INSTRUKS }] }],
          });
          if (svar.stop_reason === 'refusal') throw new Error('KI-en kunne ikke lese dokumentet');
          const tekst = svar.content.find((c) => c.type === 'text')?.text || '';
          settForslag(x, fraKi(JSON.parse(tekst))); x.data = null; // forkastes etter lesing
        } catch (e) { x.status = 'feil'; x.merknader = [`KI-lesingen feilet: ${e.message || e}`]; x.data = null; }
        varsle();
      };
      const liste = ko.filter((x) => ider.includes(x.id));
      const arbeider = async () => { for (let x = liste.shift(); x; x = liste.shift()) await les(x); };
      await Promise.all(Array.from({ length: 2 }, arbeider));
    },
    fjern(id) { const i = ko.findIndex((x) => x.id === id); if (i >= 0) ko.splice(i, 1); },
    tom() { ko.length = 0; },
  };
}

function kortHtml(x, S) {
  const u = x.utkast; const v = (k) => (u?.sortiment?.[k] || {});
  return `<li class="tr-pdf tr-pdf-${x.status}" data-pdf="${esc(x.id)}">
    <div class="tr-pdf-topp">
      ${u ? `<label class="tr-pdf-ta"><input type="checkbox" data-felt="valgt"${x.valgt ? ' checked' : ''}> Ta med</label>` : ''}
      <b data-ikke-oversett>${esc(x.navn)}</b><span class="tr-pdf-status">${esc(STATUS[x.status] || x.status)}${x.forslag?.ki ? ' · KI' : ''}</span>
      <button type="button" class="knapp ikon-knapp liten" data-tr="pdf-fjern" data-id="${esc(x.id)}" aria-label="Fjern">✕</button>
    </div>
    ${[...(x.merknader || []), ...(x.forslag?.merknader || []), ...(x.duplikat ? ['Ser ut til å være registrert fra før (samme kjøper, dato og volum).'] : [])].map((m) => `<p class="hint tr-pdf-merk">${esc(m)}</p>`).join('')}
    ${u ? `<div class="tr-rad">
        <label>Kjøper<input data-felt="kjoper" list="tr-kjopere" value="${esc(u.kjoper)}" maxlength="80" autocomplete="off"></label>
        <label>Type<select data-felt="kilde">${Object.entries(KILDER).map(([k, n]) => `<option value="${k}"${k === u.kilde ? ' selected' : ''}>${esc(n.navn)}</option>`).join('')}</select></label>
        <label>Dato<input data-felt="dato" type="date" value="${esc(u.dato)}"></label>
        <label>Salgsform<select data-felt="salgsform">${Object.entries(SALGSFORMER).map(([k, n]) => `<option value="${k}"${k === u.salgsform ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label>Bestand<select data-felt="bestandId"><option value="">Ikke knyttet til bestand</option>${(S.bestand || []).map((y) => `<option value="${esc(y.id)}"${y.id === u.bestandId ? ' selected' : ''}>${esc(y.nr)}</option>`).join('')}</select></label>
        <label>Hogstform<select data-felt="hogst">${HOGSTTYPER.map((h) => `<option value="${h}"${h === u.hogst ? ' selected' : ''}>${esc(hogstNavn(h))}</option>`).join('')}</select></label>
      </div>
      <div class="kb-rull"><table class="hf-tabell tr-sort"><thead><tr><th>Sortiment</th><th>m³</th><th>Pris kr/m³</th></tr></thead><tbody>
        ${SORTIMENT.map(({ id, navn }) => `<tr><td>${esc(navn)}</td><td><input data-felt="m3-${id}" type="number" min="0" step="0.01" value="${esc(v(id).m3 ?? '')}"></td><td><input data-felt="pris-${id}" type="number" min="0" step="1" value="${esc(v(id).pris ?? '')}"></td></tr>`).join('')}
      </tbody></table></div>
      <div class="tr-rad"><label>Driftskostnad kr/m³<input data-felt="drift" type="number" min="0" step="1" value="${esc(u.drift ?? '')}"></label></div>
      <p class="tr-feil" role="alert"${x.feil ? '' : ' hidden'}>${esc(x.feil || '')}</p>` : ''}
  </li>`;
}

export function lesHtml(leser, S) {
  const ko = leser.ko; const venter = ko.some((x) => ['venter', 'leser', 'ki'].includes(x.status));
  const kiKandidater = ko.filter((x) => x.data && ['skannet', 'usikker'].includes(x.status));
  const valgte = ko.filter((x) => x.valgt).length;
  return `<section class="tr-les">
    <h4>📄 Les virkesoppgjør og tilbud fra PDF</h4>
    <label class="tr-slipp" data-tr-slipp><input type="file" accept="application/pdf,.pdf" multiple hidden data-tr-filer>
      <span>Slipp PDF-filer her, eller trykk for å velge filer. Du kan velge mange samtidig.</span></label>
    <p class="hint">Filene leses i nettleseren og lastes ikke opp til SkogIQ-serveren. Innholdet forkastes når dataene er hentet ut. Kontroller tallene før du lagrer.</p>
    ${ko.length ? `<ul class="tr-pdf-liste">${ko.map((x) => kortHtml(x, S)).join('')}</ul>
      ${kiKandidater.length ? `<div class="tr-ki"><p>${kiKandidater.length} ${kiKandidater.length === 1 ? 'fil' : 'filer'} kunne ikke leses sikkert. ${harNokkel() ? `${kiKandidater.length === 1 ? 'Den' : 'De'} kan leses med KI med din egen Anthropic-nøkkel.` : `Med en Anthropic-nøkkel under «Spør AI» kan ${kiKandidater.length === 1 ? 'den' : 'de'} leses med KI.`}</p>${harNokkel() ? '<button type="button" class="knapp liten" data-tr="pdf-ki">🤖 Les med KI …</button>' : ''}</div>` : ''}
      <div class="knapperad"><button type="button" class="knapp primar" data-tr="pdf-lagre"${venter || !valgte ? ' disabled' : ''}>Lagre valgte (${valgte})</button><button type="button" class="knapp" data-tr="pdf-tom">Forkast alle</button></div>` : ''}
  </section>`;
}

// Leser verdiene i et kort tilbake til utkastet (kalles ved hver endring).
function lesKort(el, x) {
  const f = (n) => el.querySelector(`[data-felt="${n}"]`);
  if (!x.utkast) return;
  x.valgt = !!f('valgt')?.checked;
  for (const k of ['kjoper', 'kilde', 'dato', 'salgsform', 'bestandId', 'hogst']) if (f(k)) x.utkast[k] = f(k).value;
  const tall = (n) => { const v = f(n)?.value; return v === '' || v == null ? null : Number(v); };
  x.utkast.drift = tall('drift');
  const s = {}; for (const { id } of SORTIMENT) { const m3 = tall(`m3-${id}`); const pris = tall(`pris-${id}`); if (m3 || pris) s[id] = { m3, pris }; }
  x.utkast.sortiment = s;
}

// Kobler hendelsene i dialogen. lagre(liste) legger oppgjørene inn i planen.
export function kobleLes(d, leser, { S, tegn, melding, lagre }) {
  d.addEventListener('change', (e) => {
    if (e.target.matches('[data-tr-filer]')) { const filer = [...e.target.files]; e.target.value = ''; if (filer.length) leser.leggTil(filer); return; }
    const kort = e.target.closest('[data-pdf]'); if (kort) { const x = leser.ko.find((y) => y.id === kort.dataset.pdf); if (x) { lesKort(kort, x); if (e.target.dataset.felt === 'valgt') tegn(); } }
  });
  d.addEventListener('input', (e) => { const kort = e.target.closest('[data-pdf]'); if (kort) { const x = leser.ko.find((y) => y.id === kort.dataset.pdf); if (x) lesKort(kort, x); } });
  d.addEventListener('dragover', (e) => { if (e.target.closest('[data-tr-slipp]')) { e.preventDefault(); e.target.closest('[data-tr-slipp]').classList.add('over'); } });
  d.addEventListener('dragleave', (e) => e.target.closest('[data-tr-slipp]')?.classList.remove('over'));
  d.addEventListener('drop', (e) => { const z = e.target.closest('[data-tr-slipp]'); if (!z) return; e.preventDefault(); z.classList.remove('over'); const filer = [...(e.dataTransfer?.files || [])]; if (filer.length) leser.leggTil(filer); });
  d.addEventListener('click', (e) => {
    const k = e.target.closest('[data-tr]'); if (!k) return; const h = k.dataset.tr;
    if (h === 'pdf-fjern') { leser.fjern(k.dataset.id); tegn(); }
    else if (h === 'pdf-tom') { leser.tom(); tegn(); }
    else if (h === 'pdf-ki') {
      const ider = leser.ko.filter((x) => x.data && ['skannet', 'usikker'].includes(x.status)).map((x) => x.id);
      if (!confirm(`${ider.length} PDF-${ider.length === 1 ? 'fil' : 'filer'} sendes til Anthropic (USA) med din egen API-nøkkel for å leses. Dokumentene kan inneholde navn, adresse og kontonummer. Anthropic behandler dem etter sine vilkår. SkogIQ.ai lagrer dem ikke.\n\nVil du fortsette?`)) return;
      leser.lesMedKi(ider).catch((er) => melding(er.message));
    } else if (h === 'pdf-lagre') {
      const ok = []; let feil = 0;
      for (const x of leser.ko.filter((y) => y.valgt && y.utkast)) {
        const best = (S().bestand || []).find((y) => y.id === x.utkast.bestandId) || null;
        const base = nyttOppgjor(S(), best);
        const o = rensOppgjor({ ...x.utkast, id: undefined, bestandId: base.bestandId, bestandNr: base.bestandNr, terreng: base.terreng, treslag: best ? best.treslag : undefined });
        const f = (!x.utkast.kjoper && 'Oppgi kjøper') || (!/^\d{4}-\d{2}-\d{2}$/.test(x.utkast.dato || '') && 'Oppgi dato')
          || (Object.values(x.utkast.sortiment).some((s) => !(s.m3 > 0)) && 'Oppgi volum for hvert sortiment med pris') || sjekkOppgjor(o);
        if (f) { x.feil = f; feil++; continue; }
        x.feil = null; ok.push(o); x.lagret = true;
      }
      if (ok.length) lagre(ok);
      for (let i = leser.ko.length - 1; i >= 0; i--) if (leser.ko[i].lagret) leser.ko.splice(i, 1);
      melding(`${ok.length} ${ok.length === 1 ? 'registrering' : 'registreringer'} er lagret.${feil ? ` ${feil} mangler opplysninger.` : ''}`);
      tegn();
    }
  });
}
