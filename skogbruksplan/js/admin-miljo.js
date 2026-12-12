// Admin: overvåking av miljødatakildene og miljøfilteret (miljo-overvaking.js på serveren, js/miljofilter.js i appen).
// Statustabellen oppdateres hvert minutt. Filterskjemaet tegnes bare på nytt når det lagres eller tilbakestilles, så det
// ikke forsvinner mens administrator endrer det.
import { lagEksternEditor, eksternListe } from './admin-miljo-ekstern.js';
import { lagDiagnose } from './admin-miljo-diagnose.js';
import { KILDER, STANDARD, NIN_KVALITET, HB13_VERDI, RODLISTE, ARTSFUNKSJON, FRILUFT, rensFilter, avvik } from './miljofilter.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tall = (n) => (n == null ? '–' : Number(n).toLocaleString('nb-NO'));
const tid = (t) => (t ? new Date(t).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');
const sek = (ms) => (ms == null ? '–' : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} s`);
const prosent = (p) => (p == null ? '–' : `${p.toLocaleString('nb-NO')} %`);
const STATUS = { ok: ['#2e8b57', 'I drift'], treg: ['#c98a00', 'Treg'], feil: ['#c0392b', 'Feiler'], ukjent: ['#8a948e', 'Ikke sjekket ennå'] };
const prikk = (s) => `<span title="${STATUS[s][1]}" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${STATUS[s][0]};margin-right:6px;vertical-align:baseline"></span>`;
// De siste sjekkene som små søyler: høyden er svartiden, rødt er feil.
function strek(h, grense) {
  if (!h.length) return '';
  const maks = Math.max(grense, ...h.map((r) => r.ms || 0)); const b = 4; const w = h.length * b;
  return `<svg width="${w}" height="18" viewBox="0 0 ${w} 18" aria-hidden="true" style="vertical-align:middle">${h.map((r, i) => { const y = Math.max(2, Math.round(((r.ms || 0) / maks) * 18)); return `<rect x="${i * b}" y="${18 - (r.ok ? y : 18)}" width="${b - 1}" height="${r.ok ? y : 18}" fill="${!r.ok ? '#c0392b' : r.ms > grense ? '#c98a00' : '#2e8b57'}" rx="1"></rect>`; }).join('')}</svg>`;
}

const boks = (navn, verdi, tekst, paa, std) => `<label style="display:inline-flex;gap:5px;align-items:center;margin:2px 12px 2px 0;font-size:13.5px"><input type="checkbox" data-mf="${navn}" value="${esc(verdi)}" ${paa ? 'checked' : ''}>${esc(tekst)}${std ? ' <span class="hint" title="Med i standardfilteret">★</span>' : ''}</label>`;
const valg = (navn, liste, valgt, std) => Object.entries(liste).map(([k, t]) => boks(navn, k, t, valgt.map(String).includes(String(k)), std.map(String).includes(String(k)))).join('');

function skjema(f) {
  const delar = {
    hb13: `<div>Verdi: ${HB13_VERDI.map((v) => boks('hb13.verdier', v, v, f.hb13.verdier.includes(v), STANDARD.hb13.verdier.includes(v))).join('')}</div>`,
    nin: `<div>Lokalitetskvalitet til og med <select data-mf="nin.maksKvalitet">${Object.entries(NIN_KVALITET).map(([k, t]) => `<option value="${k}" ${Number(k) === f.nin.maksKvalitet ? 'selected' : ''}>${k} – ${esc(t)}${Number(k) === STANDARD.nin.maksKvalitet ? ' ★' : ''}</option>`).join('')}</select></div>
      <div>${boks('nin.truet', '1', 'Ta også med truede og nær truede naturtyper uansett kvalitet', f.nin.truet, STANDARD.nin.truet)}</div>
      <p class="hint" style="margin:2px 0 0">PEFC-miljødata tar med lokaliteter uten kvalitetsvurdering. Kartet og kommuneanalysen tar med truede og nær truede.</p>`,
    art: `<div>Rødlistestatus: ${valg('art.rodliste', RODLISTE, f.art.rodliste, STANDARD.art.rodliste)}</div>
      <div>${boks('art.prioritert', '1', 'Prioriterte arter', f.art.prioritert, STANDARD.art.prioritert)}</div>
      <div>Funksjonsområde: ${valg('art.funksjoner', ARTSFUNKSJON, f.art.funksjoner, STANDARD.art.funksjoner)}</div>
      <p class="hint" style="margin:2px 0 0">En art vises når ett av valgene passer.</p>`,
    friluft: `<div>Verdi: ${valg('friluft.verdier', FRILUFT, f.friluft.verdier, STANDARD.friluft.verdier)}</div>`,
    artskart: `<div>Kategorier: ${valg('artskart.kategorier', RODLISTE, f.artskart.kategorier, STANDARD.artskart.kategorier)}</div>`,
  };
  const av = avvik(f);
  return KILDER.filter((k) => !k.utenVis).map((k) => `<fieldset data-mf-kilde="${k.id}" style="border:1px solid ${av.includes(k.id) ? 'var(--warn)' : 'var(--border)'};border-radius:12px;padding:8px 12px;margin:0 0 8px">
    <legend style="padding:0 6px;font-weight:700;font-size:14px">${esc(k.navn)} <span class="hint" style="font-weight:400">· ${esc(k.eier)}</span>${av.includes(k.id) ? ' <span class="pille glemt">endret fra standard</span>' : ''}</legend>
    <div>${boks(`${k.id}.vis`, '1', 'Vis i løsningen', f[k.id].vis, true)} <span class="hint">Brukes i: ${esc(k.brukes)}</span></div>
    ${delar[k.id] ? `<div data-mf-detalj style="${f[k.id].vis ? '' : 'opacity:.5'}">${delar[k.id]}</div>` : ''}
  </fieldset>`).join('');
}

// Leser skjemaet tilbake til et filter.
function lesSkjema(rot) {
  const f = JSON.parse(JSON.stringify(STANDARD));
  const boksene = (n) => [...rot.querySelectorAll(`[data-mf="${n}"]`)];
  for (const id of Object.keys(f)) { const b = boksene(`${id}.vis`)[0]; if (b) f[id].vis = b.checked; }
  const liste = (n, tallverdi) => boksene(n).filter((b) => b.checked).map((b) => (tallverdi ? Number(b.value) : b.value));
  f.hb13.verdier = liste('hb13.verdier');
  f.nin.maksKvalitet = Number(rot.querySelector('[data-mf="nin.maksKvalitet"]').value); f.nin.truet = boksene('nin.truet')[0].checked;
  f.art.rodliste = liste('art.rodliste'); f.art.prioritert = boksene('art.prioritert')[0].checked; f.art.funksjoner = liste('art.funksjoner', true);
  f.friluft.verdier = liste('friluft.verdier'); f.artskart.kategorier = liste('artskart.kategorier');
  return rensFilter(f);
}

export function lagAdminMiljo({ API = '', hode = () => ({}), rot = () => document.getElementById('miljo') }) {
  let data = null; let endret = false; let kobletTil = null;
  const kall = async (sti, valg = {}) => { const r = await fetch(`${API}${sti}`, { credentials: 'same-origin', cache: 'no-store', ...valg, headers: { ...(valg.body ? { 'Content-Type': 'application/json' } : {}), ...hode() } }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.feil || `Feil ${r.status}`); return j; };

  function visStatus() {
    const el = rot().querySelector('[data-miljo-status]'); if (!el || !data) return;
    const feil = data.kilder.filter((k) => k.status === 'feil');
    el.innerHTML = `${feil.length ? `<div class="varsel" style="border-left-color:var(--danger)">⚠ ${feil.map((k) => `<b>${esc(k.navn)}</b>: ${esc(k.siste?.melding || 'feiler')} <button type="button" class="knapp liten" data-dg-diagnose="${k.ekstern ? 'ekst:' : ''}${esc(k.id)}">🔍 Finn årsak og tiltak</button>`).join('<br>')}</div>` : ''}
      <div class="tabell"><table><thead><tr><th>Kilde</th><th>Status</th><th class="t">Svartid</th><th class="t">Oppetid 24 t</th><th class="t">7 d</th><th class="t">Objekter</th><th class="t">Med filteret</th><th>Sist sjekket</th><th>Siste sjekker</th></tr></thead><tbody>
      ${data.kilder.map((k) => `<tr><td class="navn"><b>${esc(k.navn)}</b><br><span class="hint">${esc(k.eier)}${(data.filter[k.id] && !data.filter[k.id].vis) || k.skjult ? ' · <b>skjult i løsningen</b>' : ''}${k.ekstern ? ' · <span class="pille">ekstern</span>' : ''}</span></td>
        <td>${prikk(k.status)}${STATUS[k.status][1]} <button type="button" class="knapp liten" data-dg-diagnose="${k.ekstern ? 'ekst:' : ''}${esc(k.id)}" title="Undersøk kilden og få forslag til tiltak (også med KI)" style="padding:1px 6px">🔍</button>${k.status === 'feil' && k.sistOk ? `<br><span class="hint">sist i drift ${tid(k.sistOk)}</span>` : ''}${k.siste?.deler ? `<br><span class="hint">${k.siste.deler.map((d) => `${d.ok ? '✓' : '✗'} ${esc(d.navn)}`).join('<br>')}</span>` : ''}</td>
        <td class="t">${sek(k.siste?.ms)}</td><td class="t">${prosent(k.oppetid24)}</td><td class="t">${prosent(k.oppetid7)}</td>
        <td class="t">${tall(k.siste?.antall)}</td><td class="t">${k.siste?.filtrert != null && k.siste.filtrert !== k.siste.antall ? `${tall(k.siste.filtrert)}<br><span class="hint">${Math.round((k.siste.filtrert / Math.max(1, k.siste.antall)) * 100)} %</span>` : k.siste?.antall != null ? 'alle' : '–'}</td>
        <td>${tid(k.siste?.t)}</td><td>${strek(k.historikk, data.tregGrense)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="hint">Serveren sjekker kildene hver halvtime og husker resultatet i 7 dager. «Objekter» er alt kilden har i Norge. For Artskart er tallet funn i et fast testområde. «Med filteret» er det som vises i løsningen med filteret nedenfor (tallet gjelder filteret fra forrige sjekk).</p>`;
  }

  function visFilter() {
    const el = rot().querySelector('[data-miljo-filter]'); if (!el || !data) return;
    const av = avvik(data.filter);
    el.innerHTML = `<p class="hint" style="margin-top:0">Filteret bestemmer hvilke miljødata som vises i kartlagene, PEFC-miljødata, kommuneanalysen og artsfilteret for alle brukere. ★ = med i standardfilteret. ${data.endret ? `Sist endret ${tid(data.endret)}${data.av ? ` av ${esc(data.av)}` : ''}.` : 'Standardfilteret er i bruk.'}${av.length ? ` <b>Avviker fra standard: ${av.map((id) => esc(KILDER.find((k) => k.id === id)?.navn || id)).join(', ')}.</b>` : ''}</p>
      <form data-mf-skjema>${skjema(data.filter)}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><button type="submit" data-mf-lagre style="background:var(--accent);color:#fff;border-color:var(--accent)">Lagre filteret</button><button type="button" data-mf-angre>Angre endringene</button><button type="button" data-mf-standard ${av.length ? '' : 'disabled'}>Tilbakestill til standard</button><span class="hint" data-mf-melding></span></div></form>
      <p class="hint">Filteret gjelder fra neste gang brukerne åpner appen. Nøkkelbiotoper og miljøfigurer som eieren har i egen plan, vises alltid.</p>`;
    endret = false;
  }

  async function last(ny) {
    const el = rot(); if (!el) return;
    if (!el.querySelector('[data-miljo-status]')) {
      el.innerHTML = `<div class="kort"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h2 style="margin:0">🌿 Miljødata – overvåking</h2><button type="button" data-miljo-sjekk>Sjekk nå</button></div><div data-miljo-status style="margin-top:10px">Henter …</div><div data-miljo-diagnose hidden style="margin-top:10px"></div></div>
        <div class="kort"><h2>🌿 Miljødata – filter</h2><div data-miljo-filter>Henter …</div></div>
        <div class="kort" data-miljo-ekstern></div><div data-miljo-editor></div>`;
      kobl(el);
    }
    try { data = ny || await kall('/api/admin/miljo'); } catch (e) { el.querySelector('[data-miljo-status]').innerHTML = `<p class="feil">${esc(e.message)}</p>`; return; }
    if (data.aktiv === false) { el.innerHTML = '<div class="kort"><h2>🌿 Miljødata</h2><p class="hint">Overvåkingen er slått av på serveren (MILJO_OVERVAKING=0).</p></div>'; return; }
    visStatus();
    if (!endret || ny) visFilter();
    const ek = el.querySelector('[data-miljo-ekstern]'); if (ek) ek.innerHTML = eksternListe(data);
  }

  const editor = lagEksternEditor({ kall: (sti, valg) => kall(sti, valg), ferdig: (d) => last(d) });
  const diagnose = lagDiagnose({ kall: (sti, valg) => kall(sti, valg), hentData: () => data, last: (d) => last(d), editor, rot });
  function kobl(el) {
    if (kobletTil === el) return; kobletTil = el; diagnose.kobl(el);
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-e-ny]')) { editor.apne(el.querySelector('[data-miljo-editor]')); return; }
      const en = e.target.closest('[data-e-endre]'); if (en) { editor.apne(el.querySelector('[data-miljo-editor]'), data.eksterne.find((t) => t.id === en.dataset.eEndre)); return; }
      const ev = e.target.closest('[data-e-vis]');
      if (ev) { const t = data.eksterne.find((x) => x.id === ev.dataset.eVis); try { await last(await kall('/api/admin/miljo/ekstern', { method: 'PUT', body: JSON.stringify({ tjeneste: { ...t, vis: !t.vis } }) })); } catch (x) { alert(x.message); } return; }
      const es = e.target.closest('[data-e-slett]');
      if (es) { const t = data.eksterne.find((x) => x.id === es.dataset.eSlett); if (!confirm(`Slette «${t.navn}»? Den forsvinner for alle brukere.`)) return; try { await last(await kall(`/api/admin/miljo/ekstern?id=${encodeURIComponent(t.id)}`, { method: 'DELETE' })); } catch (x) { alert(x.message); } return; }
      const s = e.target.closest('[data-miljo-sjekk]');
      if (s) { s.disabled = true; s.textContent = 'Sjekker …'; try { const d = await kall('/api/admin/miljo/sjekk', { method: 'POST' }); data = d; visStatus(); } catch (x) { alert(x.message); } s.disabled = false; s.textContent = 'Sjekk nå'; return; }
      if (e.target.closest('[data-mf-angre]')) { visFilter(); return; }
      if (e.target.closest('[data-mf-standard]')) {
        if (!confirm('Tilbakestille miljøfilteret til standard for alle brukere?')) return;
        try { await last(await kall('/api/admin/miljo/filter', { method: 'PUT', body: JSON.stringify({ standard: true }) })); } catch (x) { alert(x.message); }
      }
    });
    el.addEventListener('change', (e) => {
      if (!e.target.closest('[data-mf-skjema]')) return; endret = true;
      const fs = e.target.closest('[data-mf-kilde]'); const d = fs?.querySelector('[data-mf-detalj]'); if (d && e.target.dataset.mf?.endsWith('.vis')) d.style.opacity = e.target.checked ? '' : '.5';
      const m = el.querySelector('[data-mf-melding]'); if (m) m.textContent = 'Ikke lagret';
    });
    el.addEventListener('submit', async (e) => {
      if (!e.target.closest('[data-mf-skjema]')) return;
      e.preventDefault(); const f = lesSkjema(e.target);
      const skjult = KILDER.filter((k) => !k.utenVis && !f[k.id].vis).map((k) => k.navn);
      if (skjult.length && !confirm(`Disse skjules for alle brukere:\n\n${skjult.join('\n')}\n\nLagre?`)) return;
      try { await last(await kall('/api/admin/miljo/filter', { method: 'PUT', body: JSON.stringify({ filter: f }) })); const m = el.querySelector('[data-mf-melding]'); if (m) m.textContent = 'Lagret ✓'; } catch (x) { alert(x.message); }
    });
  }

  return { last };
}
