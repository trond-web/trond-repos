// Admin › Miljødata: 🔍 Diagnose og 🤖 KI-forslag når en kilde feiler, er treg eller ser rar ut.
// Serveren undersøker kilden (POST /api/admin/miljo/diagnose) og gir faste forslag (js/miljo-diagnose.js). Administrator
// kan be KI om årsak og tiltak: diagnosen sendes til Anthropic fra nettleseren med administratorens egen nøkkel (samme
// nøkkel som «Spør AI»). Den inneholder ingen opplysninger om brukere. Tiltakene gjøres bare når administrator trykker:
// sjekk igjen, skjul kilden midlertidig, åpne den eksterne tjenesten med endringen (testes før lagring) eller kopier en
// melding til leverandøren.
import { HANDLINGER, ALVORLIGHET, HVOR, KI_SYSTEM, KI_SKJEMA, tilKi, rensKiSvar } from './miljo-diagnose.js';
import { SDK_URL, MODELL, NOKKEL } from './assistent.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sek = (ms) => (ms == null ? '–' : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} s`);
const tid = (t) => (t ? new Date(t).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');
const FARGE = { lav: '#2e8b57', middels: '#c98a00', hoy: '#c0392b' };
const lesNokkel = () => { try { return localStorage.getItem(NOKKEL) || ''; } catch { return ''; } };

// Standardmelding til leverandøren fra diagnosen (når KI ikke er brukt).
export function standardMelding(d) {
  const feil = (d.proever || []).filter((p) => !p.ok);
  const linjer = feil.map((p) => `- ${p.url}\n  ${p.status ? `HTTP ${p.status}` : p.tidsavbrudd ? 'Ingen svar innen fristen' : p.nettfeil || ''}${p.tjenestefeil ? ` – ${p.tjenestefeil}` : p.feil ? ` – ${p.feil}` : ''}`).join('\n');
  return `Hei,\n\nVi bruker tjenesten «${d.navn}» fra ${d.eier} i SkogIQ.ai (skogbruksplaner). Fra ${d.historikk?.sistOk ? `${tid(d.historikk.sistOk)} (sist den virket)` : tid(d.tid)} får vi feil når vi henter data:\n\n${linjer || '- (se vedlagt diagnose)'}\n\nKan dere se på dette, eller si fra om tjenesten er flyttet eller endret?\n\nVennlig hilsen\nSkogIQ.ai`;
}

export function lagDiagnose({ kall, hentData, last, editor, rot }) {
  let d = null; let ki = null; let kiStatus = ''; let arbeider = false; let aktiv = null; let melding = '';
  const el = () => rot().querySelector('[data-miljo-diagnose]');

  function knapp(h, i, kilde) {
    if (!h || h === 'ingen') return '';
    return `<button type="button" class="knapp liten" data-dg-handling="${h}" data-dg-i="${i}" data-dg-kilde="${kilde}">${esc(HANDLINGER[h])}</button>`;
  }
  function tegn() {
    const e = el(); if (!e) return;
    if (!d && !arbeider) { e.innerHTML = ''; e.hidden = true; return; }
    e.hidden = false;
    if (arbeider && !d) { e.innerHTML = `<div class="kort" style="border:2px solid var(--accent)"><h3 style="margin:0">🔍 Undersøker kilden …</h3><p class="hint">Serveren sjekker tjenesten, lagene og feltene. Det tar noen sekunder.</p></div>`; return; }
    const harNokkel = !!lesNokkel();
    e.innerHTML = `<div class="kort" style="border:2px solid var(--accent)">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">🔍 Diagnose – ${esc(d.navn)}</h3><span><button type="button" data-dg="pa-nytt">Undersøk på nytt</button> <button type="button" data-dg="lukk">Lukk</button></span></div>
      <p class="hint">${esc(d.eier)} · ${d.type === 'ekstern' ? 'ekstern tjeneste' : 'innebygd kilde'} · brukes i ${esc(d.brukes)}${d.vises ? '' : ' · <b>skjult i løsningen</b>'} · undersøkt ${tid(d.tid)}${d.historikk?.sistOk ? ` · sist i drift ${tid(d.historikk.sistOk)}` : ''}${d.historikk?.oppetid7 != null ? ` · oppetid 7 d ${d.historikk.oppetid7.toLocaleString('nb-NO')} %` : ''}</p>
      <div class="tabell"><table><thead><tr><th>Forsøk</th><th>Svar</th><th class="t">Tid</th><th>Merknad</th></tr></thead><tbody>
      ${d.proever.map((p) => `<tr><td><b>${esc(p.navn || 'Tjenesten')}</b><br><span class="hint" style="word-break:break-all">${esc(p.url)}</span></td><td>${p.ok ? '✓' : '✗'} ${p.status ? `HTTP ${p.status}` : p.tidsavbrudd ? 'tidsavbrudd' : p.nettfeil ? esc(p.nettfeil) : ''}</td><td class="t">${sek(p.ms)}</td><td>${esc(p.tjenestefeil || p.feil || p.melding || (p.flyttetTil ? `Flyttet til ${p.flyttetTil}` : '') || (p.antall != null ? `${p.antall.toLocaleString('nb-NO')} objekter` : ''))}</td></tr>`).join('')}
      </tbody></table></div>
      ${d.filter ? `<p class="hint">Filter: <code>${esc(d.filter)}</code>${d.lagnavn ? ` · lag «${esc(d.lagnavn)}»` : ''}${d.felter ? ` · ${d.felter.length} felt` : ''}${d.lagliste ? ` · ${d.lagliste.length} lag i tjenesten` : ''}</p>` : ''}
      <h4 style="margin:12px 0 4px">Forslag til tiltak</h4>
      <ol style="margin:0;padding-left:20px">${d.forslag.map((f, i) => `<li style="margin:4px 0"><b>${esc(f.tittel)}</b> – ${esc(f.tekst)} ${knapp(f.handling, i, 'regel')}</li>`).join('')}</ol>
      <h4 style="margin:14px 0 4px">🤖 Spør KI om årsak og tiltak</h4>
      ${harNokkel ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" data-dg="ki" ${kiStatus === 'tenker' ? 'disabled' : ''} style="background:var(--accent);color:#fff;border-color:var(--accent)">${kiStatus === 'tenker' ? 'KI tenker …' : ki ? 'Spør KI på nytt' : 'Spør KI'}</button><button type="button" data-dg="ny-nokkel" class="knapp liten">Endre nøkkel</button></div>`
        : `<form data-dg-nokkel style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="password" placeholder="Anthropic API-nøkkel (sk-ant-…)" autocomplete="off" style="flex:1;min-width:220px;font:inherit;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text)"><button type="submit">Lagre nøkkelen</button></form><p class="hint">Samme nøkkel som «Spør AI» i appen. Den lagres bare i denne nettleseren.</p>`}
      <p class="hint">Diagnosen over (adresser, svar, lag, felt og historikk) sendes til Anthropic med din nøkkel. Den inneholder ingen opplysninger om brukere. KI-en endrer ingenting selv – du velger hvilke tiltak som gjøres.</p>
      ${kiStatus && kiStatus !== 'tenker' ? `<p class="feil">${esc(kiStatus)}</p>` : ''}
      ${ki ? `<div style="border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-top:8px">
        <p style="margin:0 0 6px"><span class="pille" style="background:${FARGE[ki.alvorlighet]};color:#fff">${esc(ALVORLIGHET[ki.alvorlighet])} alvorlighet</span> <span class="hint">Feilen ligger: ${esc(HVOR[ki.hvor])}</span></p>
        <p style="margin:0 0 8px"><b>Årsak:</b> ${esc(ki.arsak)}</p>
        <ol style="margin:0;padding-left:20px">${ki.tiltak.map((t, i) => `<li style="margin:5px 0"><b>${esc(t.tittel)}</b> – ${esc(t.beskrivelse)}${t.endring ? `<br><span class="hint">Endring: ${Object.entries(t.endring).map(([k, v]) => `${k} = <code>${esc(Array.isArray(v) ? v.join(', ') : v)}</code>`).join(' · ')}</span>` : ''} ${knapp(t.handling, i, 'ki')}</li>`).join('')}</ol>
        ${ki.meldingTilLeverandor ? `<details style="margin-top:8px"><summary>Melding til leverandøren</summary><textarea data-dg-melding rows="8" style="width:100%;font:13px ui-monospace,monospace;margin-top:6px">${esc(ki.meldingTilLeverandor)}</textarea></details>` : ''}
        <p class="hint" style="margin:6px 0 0">Forslag fra KI kan være feil. Endringer i eksterne tjenester testes i skjemaet før de lagres.</p></div>` : ''}
      ${melding ? `<p class="hint"><b>${esc(melding)}</b></p>` : ''}
    </div>`;
  }

  async function undersok(id) {
    aktiv = id; arbeider = true; d = null; ki = null; kiStatus = ''; melding = ''; tegn();
    el()?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    try { d = await kall('/api/admin/miljo/diagnose', { method: 'POST', body: JSON.stringify({ id }) }); } catch (e) { d = null; arbeider = false; tegn(); alert(e.message); return; }
    arbeider = false; tegn();
  }

  let sdk = null;
  async function sporKi() {
    if (!d || kiStatus === 'tenker') return;
    kiStatus = 'tenker'; tegn();
    try {
      if (!sdk) sdk = await import(SDK_URL);
      const c = new sdk.default({ apiKey: lesNokkel(), dangerouslyAllowBrowser: true });
      const strom = c.beta.messages.stream({
        model: MODELL, max_tokens: 16000,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: KI_SKJEMA } },
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        system: KI_SYSTEM,
        messages: [{ role: 'user', content: `<diagnose>\n${JSON.stringify(tilKi(d), null, 1)}\n</diagnose>\n\nHva er årsaken, og hva bør administrator gjøre?` }],
      });
      const svar = await strom.finalMessage();
      if (svar.stop_reason === 'refusal') throw new Error('KI-en kunne ikke svare på dette.');
      if (svar.stop_reason === 'max_tokens') throw new Error('Svaret ble for langt. Prøv igjen.');
      const tekst = svar.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      ki = rensKiSvar(JSON.parse(tekst), d); kiStatus = '';
    } catch (e) {
      const A = sdk?.default;
      kiStatus = A && e instanceof A.AuthenticationError ? 'API-nøkkelen ble avvist. Trykk «Endre nøkkel».' : A && e instanceof A.RateLimitError ? 'For mange forespørsler akkurat nå. Prøv igjen om litt.' : A && e instanceof A.APIConnectionError ? 'Fikk ikke kontakt med Anthropic.' : `KI-en svarte ikke: ${e.message || e}`;
    }
    tegn();
  }

  async function handling(h, forslag) {
    const data = hentData(); const t = d.type === 'ekstern' ? data.eksterne.find((x) => x.id === d.id) : null;
    if (h === 'sjekk_igjen') { melding = 'Sjekker alle kildene …'; tegn(); try { await last(await kall('/api/admin/miljo/sjekk', { method: 'POST' })); } catch (e) { alert(e.message); } await undersok(d.nokkel || d.id); return; }
    if (h === 'skjul_kilde') {
      if (!confirm(`Skjule «${d.navn}» for alle brukere til du slår den på igjen?`)) return;
      try {
        if (t) await last(await kall('/api/admin/miljo/ekstern', { method: 'PUT', body: JSON.stringify({ tjeneste: { ...t, vis: false } }) }));
        else { const f = JSON.parse(JSON.stringify(data.filter)); f[d.id] = { ...f[d.id], vis: false }; await last(await kall('/api/admin/miljo/filter', { method: 'PUT', body: JSON.stringify({ filter: f }) })); }
        d.vises = false; melding = 'Kilden er skjult. Slå den på igjen i filteret (eller i listen over eksterne tjenester) når den virker.'; tegn();
      } catch (e) { alert(e.message); }
      return;
    }
    if (h === 'endre_tjeneste') {
      if (!t) return;
      const ny = { ...t, ...(forslag?.endring || {}) };
      editor.apne(rot().querySelector('[data-miljo-editor]'), ny, { melding: forslag?.endring ? 'Forslag fra diagnosen er fylt inn. Trykk «Hent lag fra tjenesten» og «Test tjenesten og filteret» før du lagrer.' : '' });
      return;
    }
    if (h === 'kontakt_leverandor') {
      const tekst = el()?.querySelector('[data-dg-melding]')?.value || ki?.meldingTilLeverandor || standardMelding(d);
      try { await navigator.clipboard.writeText(tekst); melding = 'Meldingen er kopiert. Lim den inn i en e-post til leverandøren.'; } catch { melding = ''; prompt('Kopier meldingen:', tekst); }
      tegn();
    }
  }

  function kobl(rotEl) {
    rotEl.addEventListener('click', (e) => {
      const a = e.target.closest('[data-dg-diagnose]'); if (a) { undersok(a.dataset.dgDiagnose); return; }
      if (!d) return;
      const b = e.target.closest('[data-dg]');
      if (b?.dataset.dg === 'lukk') { d = null; ki = null; tegn(); return; }
      if (b?.dataset.dg === 'pa-nytt') { undersok(d.nokkel || d.id); return; }
      if (b?.dataset.dg === 'ki') { sporKi(); return; }
      if (b?.dataset.dg === 'ny-nokkel') { try { localStorage.removeItem(NOKKEL); } catch { /* valgfritt */ } tegn(); return; }
      const h = e.target.closest('[data-dg-handling]');
      if (h) { const liste = h.dataset.dgKilde === 'ki' ? ki?.tiltak : d.forslag; handling(h.dataset.dgHandling, liste?.[Number(h.dataset.dgI)]); }
    });
    rotEl.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-dg-nokkel]'); if (!f) return; e.preventDefault();
      const n = f.querySelector('input').value.trim(); if (!/^sk-ant-/.test(n)) { alert('Nøkkelen skal starte med «sk-ant-».'); return; }
      try { localStorage.setItem(NOKKEL, n); } catch { alert('Nettleseren tillater ikke lagring av nøkkelen.'); return; }
      tegn();
    });
  }
  return { kobl, tegn, aktiv: () => aktiv };
}
