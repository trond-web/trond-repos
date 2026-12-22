// Adminsiden (admin.html): hvem som har registrert seg, og hvor mye SkogIQ.ai brukes. Data fra /api/admin/oversikt
// (auth.js). Bare for administratorer; andre sendes til appen av serveren.
import { RAILWAY, gyldigToken } from './innlogging.js';
import { lagAdminApi } from './admin-api.js';
import { skogKort } from './admin-skog.js';
import { lagAdminMiljo } from './admin-miljo.js';
import { startTofaktorKort } from './admin-tofaktor.js';
const ROLLENAVN = { skogeier: 'Skogeier/gårdbruker', entreprenor: 'Entreprenør', innkjoper: 'Innkjøper', radgiver: 'Rådgiver / regnskapsfører', offentlig: 'Offentlig' };

const API = /github\.io$/.test(location.hostname) ? RAILWAY : '';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tall = (v) => Number(v || 0).toLocaleString('nb-NO');
const dato = (t) => (t ? new Date(t).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
const tid = (t) => {
  if (!t) return '–'; const s = (Date.now() - t) / 1000;
  if (s < 120) return 'nå'; if (s < 3600) return `${Math.round(s / 60)} min siden`; if (s < 86400) return `${Math.round(s / 3600)} t siden`; if (s < 7 * 86400) return `${Math.round(s / 86400)} d siden`; return dato(t);
};
const timer = (m) => (m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} min` : `${m} min`);
const ROLLE = { skogeier: 'Skogeier', bonde: 'Bonde', radgiver: 'Rådgiver', entreprenor: 'Entreprenør', annet: 'Annet' };
const mb = (b) => `${(Number(b || 0) / 1048576).toLocaleString('nb-NO', { maximumFractionDigits: 1 })} MB`;
const FANER = { planer: 'Planer', kommune: 'Kommune', oversikt: 'Oversikt', bestand: 'Bestand', tiltak: 'Tiltak', framskriving: 'Prognose', felt: 'Felt', veier: 'Veier', verdi: 'Verdi', rapporter: 'Rapporter', skogbrand: 'Skogbrand', skifteplan: 'Skifteplan', ksl: 'KSL', karbon: 'Karbon', pefc: 'PEFC', data: 'Data', ai: 'Spør AI' };
const hode = () => (gyldigToken() ? { Authorization: `Bearer ${gyldigToken()}` } : {});

async function hent() {
  const r = await fetch(`${API}/api/admin/oversikt?dager=${$('#dager').value}`, { headers: hode(), credentials: 'same-origin', cache: 'no-store' });
  if (r.status === 401) { location.replace('logginn.html?neste=admin.html'); return null; }
  if (r.status === 403) { $('#innhold').innerHTML = '<div class="kort feil">Siden er bare for administrator.</div>'; return null; }
  if (!r.ok) throw new Error(`Serveren svarte ${r.status}`);
  return r.json();
}

// Aktive brukere per dag (søyler) med minutter som linje.
function graf(dager) {
  const w = 900; const h = 180; const p = { l: 30, r: 10, t: 12, b: 26 };
  const maks = Math.max(1, ...dager.map((d) => d.aktive)); const maksM = Math.max(1, ...dager.map((d) => d.minutter));
  const bw = (w - p.l - p.r) / dager.length; const y = (v) => p.t + (h - p.t - p.b) * (1 - v / maks);
  let s = `<svg class="graf" viewBox="0 0 ${w} ${h}" role="img" aria-label="Aktive brukere per dag">`;
  for (const v of [0, Math.ceil(maks / 2), maks]) s += `<line x1="${p.l}" x2="${w - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".12"/><text x="${p.l - 6}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
  dager.forEach((d, i) => {
    const x = p.l + i * bw; s += `<rect x="${x + 1}" y="${y(d.aktive)}" width="${Math.max(1, bw - 2)}" height="${h - p.b - y(d.aktive)}" fill="var(--accent)" rx="2"><title>${d.dag}: ${d.aktive} aktive brukere · ${d.sider} sider · ${timer(d.minutter)} aktiv tid</title></rect>`;
    if (dager.length <= 31 ? i % Math.ceil(dager.length / 10) === 0 : d.dag.endsWith('-01')) s += `<text x="${x + bw / 2}" y="${h - 8}" text-anchor="middle">${d.dag.slice(5).replace('-', '.')}</text>`;
  });
  const pts = dager.map((d, i) => `${p.l + i * bw + bw / 2},${p.t + (h - p.t - p.b) * (1 - d.minutter / maksM)}`).join(' ');
  s += `<polyline points="${pts}" fill="none" stroke="#c98500" stroke-width="2" opacity=".85"/></svg>`;
  return `${s}<p class="hint"><span style="color:var(--accent)">■</span> aktive brukere per dag · <span style="color:#c98500">—</span> aktiv tid (maks ${timer(maksM)} på én dag)</p>`;
}

function vis(d) {
  const sum = (f) => d.dager.reduce((s, x) => s + x[f], 0);
  const faner = Object.entries(d.faner).sort((a, b) => b[1] - a[1]); const fMaks = Math.max(1, ...faner.map((f) => f[1]));
  $('#innhold').innerHTML = `
    ${d.server && !d.server.sikker ? `<div class="varsel">⚠ Serveren kjører Node.js ${esc(d.server.node)}, som har en kritisk sårbarhet i JSON.parse (CVE-2026-143945). Bygg og rull ut på nytt med Node.js 26.15.1 eller nyere.</div>` : ''}
    ${d.permanent ? '' : '<div class="varsel">⚠ Brukerne lagres ikke permanent på serveren (BRUKER_FIL er ikke satt). Registreringer og statistikk forsvinner ved neste utrulling. Koble et Railway-volum til /data og sett BRUKER_FIL=/data/brukere.json.</div>'}
    <div class="kort" id="skogKort">${skogKort(d.brukere)}</div>
    <div class="kort"><div class="tall">
      <div><b>${tall(d.totalt)}</b><span>registrerte brukere</span></div>
      <div><b>${tall(d.aktiveIdag)}</b><span>aktive i dag</span></div>
      <div><b>${tall(d.aktive7)}</b><span>aktive siste 7 dager</span></div>
      <div><b>${tall(d.aktive30)}</b><span>aktive siste 30 dager</span></div>
      <div><b>${tall(sum('sider'))}</b><span>sidevisninger i perioden</span></div>
      <div><b>${timer(sum('minutter'))}</b><span>aktiv tid i perioden</span></div>
    </div></div>
    <div class="kort"><h2>Bruk per dag</h2>${graf(d.dager)}</div>
    <div class="kort"><h2>Mest brukte moduler</h2>${faner.length ? `<div class="moduler">${faner.slice(0, 16).map(([f, n]) => `<div><span>${esc(FANER[f] || f)}</span><i style="width:${Math.max(2, (n / fMaks) * 100)}%"></i><span class="hint">${tall(n)}</span></div>`).join('')}</div>` : '<p class="hint">Ingen modulbruk registrert i perioden.</p>'}</div>
    <div class="kort"><h2>Roller</h2><div class="roller-oversikt">${Object.entries(ROLLENAVN).map(([k, n]) => `<div><b>${tall(d.brukere.filter((b) => (b.roller || b.profil?.roller || []).includes(k)).length)}</b><span>${esc(n)}</span></div>`).join('')}<div><b>${tall(d.brukere.filter((b) => !(b.roller || b.profil?.roller || []).length).length)}</b><span>uten rolle</span></div></div><p class="hint">En bruker kan ha flere roller. Brukere uten rolle blir bedt om å velge ved neste innlogging.</p></div>
    <div class="kort"><h2 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">Brukere (${d.brukere.length}) <button type="button" data-inviter>➕ Inviter bruker</button></h2><div class="tabell"><table>
      <thead><tr><th>Bruker</th><th>Registrert</th><th>Sist aktiv</th><th class="t">Innlogginger</th><th class="t">Aktive dager</th><th class="t">Aktiv tid</th><th class="t">Sider</th><th class="t">Planer i skyen</th><th>Mest brukt</th><th></th></tr></thead>
      <tbody>${d.brukere.map((b) => { const mest = Object.entries(b.faner || {}).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([f]) => FANER[f] || f).join(', '); return `<tr>
        <td class="navn"><b>${esc(b.navn)}</b> ${b.hovedadmin ? '<span class="pille admin" title="Satt på serveren (APP_BRUKER/APP_ADMIN). Kan gi og fjerne administratorrettigheter.">hovedadmin</span>' : b.admin ? '<span class="pille admin" title="Utnevnt av en hovedadministrator">admin</span>' : ''}${(b.roller || b.profil?.roller || []).map((r) => ` <span class="pille rolle">${esc(ROLLENAVN[r] || r)}</span>`).join('')}${(b.roller || b.profil?.roller || []).length ? '' : ' <span class="pille ingen-rolle" title="Blir bedt om å velge rolle ved neste innlogging">uten rolle</span>'}${b.sperret ? ' <span class="pille sperret">sperret</span>' : ''}${b.admin ? (b.tofaktor ? ` <span class="pille admin" title="Logger inn med passord og passkey">🔑 ${b.tofaktor}</span>` : ' <span class="pille glemt" title="Setter opp passkey ved neste innlogging">uten passkey</span>') : ''}${b.invitert ? (b.invitert.utlopt ? ` <span class="pille sperret" title="Lag et nytt midlertidig passord">✉ invitasjonen er utløpt</span>` : ` <span class="pille glemt" title="Har ikke logget inn ennå. Det midlertidige passordet gjelder til ${dato(b.invitert.utloper)}">✉ invitert – venter på første innlogging</span>`) : ''}${b.glemt ? ` <span class="pille glemt" title="Ba om nytt passord ${dato(b.glemt)}">🔑 ber om nytt passord</span>` : ''}<br><span class="hint">${esc(b.bruker)}${b.epost && b.epost !== b.bruker ? ` · <a href="mailto:${esc(b.epost)}">${esc(b.epost)}</a>` : ''}</span>${b.profil ? `<br><span class="hint">${[b.profil.rolle && ROLLE[b.profil.rolle], b.profil.foretak, b.profil.kommune, b.profil.telefon && `<a href="tel:${esc(b.profil.telefon.replace(/\s/g, ''))}">${esc(b.profil.telefon)}</a>`].filter(Boolean).map((x) => (x.startsWith('<a') ? x : esc(x))).join(' · ')}</span>` : ''}</td>
        <td>${dato(b.opprettet)}</td><td>${tid(b.sistAktiv)}</td><td class="t">${tall(b.innlogginger)}</td><td class="t">${tall(b.aktiveDager)}</td><td class="t">${timer(b.minutter)}</td><td class="t">${tall(b.sider)}</td><td class="t">${b.sky ? `${tall(b.sky.antall)}<br><span class="hint">${mb(b.sky.bytes)}</span>` : '–'}</td><td class="hint">${esc(mest) || '–'}</td>
        <td>${(() => { const deg = d.deg || {}; const selv = b.bruker === deg.bruker; const beskyttet = !selv && (b.hovedadmin || (b.admin && !deg.hovedadmin)); if (beskyttet) return `<span class="hint" title="${b.hovedadmin ? 'Hovedadministratorer styres fra serveren' : 'Bare hovedadministrator kan endre andre administratorer'}">🔒</span>`; return `<select data-bruker="${esc(b.bruker)}" aria-label="Handling for ${esc(b.bruker)}"><option value="">Handling …</option><option value="lenke">${b.glemt ? '🔑 ' : ''}Lag lenke for nytt passord</option>${selv ? '' : `<option value="midlertidig">${b.invitert ? '✉ ' : ''}Nytt midlertidig passord</option>`}${selv ? '' : b.sperret ? '<option value="aapne">Åpne</option>' : '<option value="sperr">Sperr</option>'}${deg.hovedadmin && !selv ? (b.admin ? '<option value="fjern-admin">Fjern admin</option>' : '<option value="admin">Gjør til admin</option>') : ''}${!selv && b.admin && b.tofaktor ? '<option value="nullstill-tofaktor">Nullstill tofaktor (passkey)</option>' : ''}${selv ? '' : '<option value="slett">Slett bruker</option>'}</select>`; })()}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="hint">Bruken telles per bruker og dag: sidevisninger, aktiv tid (minutter med klikk eller tastetrykk) og hvilke moduler som åpnes. Planene til brukerne lagres i skyen per bruker (antall og plass vises over), men innholdet vises ikke her. Sletter du en bruker, slettes også planene i skyen.</p></div>`;
}

const adminApi = lagAdminApi({ API: /github\.io$/.test(location.hostname) ? RAILWAY : '', hode: () => (gyldigToken() ? { Authorization: `Bearer ${gyldigToken()}` } : {}) });
const miljo = lagAdminMiljo({ API, hode });
startTofaktorKort({ API, hode, el: document.getElementById('tofaktor') });
async function last() { if (document.activeElement?.matches?.('[data-tb-svar]') || document.activeElement?.closest?.('#apiProv, #apiNyNokkel') || document.querySelector('dialog[open]')) return; /* ikke oppdater mens et svar skrives */ try { const d = await hent(); if (d) { vis(d); visBackup(); visTilbakemeldinger(); adminApi.vis(); miljo.last(); } } catch (e) { $('#innhold').innerHTML = `<div class="kort feil">${esc(e.message)}</div>`; } }

// Tilbakemeldinger og forbedringsforslag (tilbakemelding.js): snitt av stjerner, fordeling, filter, status og svar.
const TB_TYPE = { forslag: '💡 Forslag', feil: '🪲 Feil', ros: '🌸 Ros', annet: '🦉 Annet' };
const TB_STATUS = { ny: '🌱 Ny', vurderes: '🔍 Vurderes', planlagt: '🪓 Planlagt', lost: '✅ Løst', avvist: '🍂 Avvist' };
let tbFilter = { status: 'aapne', type: '' }; let tbData = null; const tbUtkast = new Map(); // id → påbegynt svar (overlever oppdateringen hvert minutt)
async function visTilbakemeldinger(ny = false) {
  let el = $('#tbKort'); if (!el) { el = document.createElement('div'); el.id = 'tbKort'; el.className = 'kort'; $('#innhold').prepend(el); }
  try { if (!tbData || ny !== 'lokal') tbData = await (await fetch(`${API}/api/admin/tilbakemelding`, { headers: hode(), credentials: 'same-origin', cache: 'no-store' })).json(); } catch { el.innerHTML = '<h2>Tilbakemeldinger</h2><p class="feil">Fikk ikke kontakt med serveren.</p>'; return; }
  const d = tbData; if (!d.liste) { el.innerHTML = `<h2>Tilbakemeldinger</h2><p class="hint">${esc(d.feil || 'Ikke tilgjengelig')}</p>`; return; }
  const maks = Math.max(1, ...d.fordeling);
  const venter = (x) => { const m = (x.traad || []).filter((y) => y.fra !== 'system'); return !m.length || m.at(-1).fra === 'bruker'; };
  const liste = d.liste.filter((x) => (tbFilter.status === 'aapne' ? !['lost', 'avvist'].includes(x.status) || x.ulest : tbFilter.status === 'uleste' ? x.ulest : tbFilter.status === 'venter' ? venter(x) && !['lost', 'avvist'].includes(x.status) : !tbFilter.status || x.status === tbFilter.status) && (!tbFilter.type || x.type === tbFilter.type));
  const ktid = (t) => new Date(t).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const boble = (fra, navn, tekst, t) => `<div style="max-width:85%;justify-self:${fra === 'admin' ? 'end' : 'start'};background:${fra === 'admin' ? 'var(--accent)' : 'var(--surface-2)'};color:${fra === 'admin' ? '#fff' : 'var(--text)'};border-radius:12px;padding:6px 10px;font-size:13.5px;white-space:pre-wrap;overflow-wrap:anywhere"><div style="font-size:11px;opacity:.8">${esc(navn)} · ${ktid(t)}</div>${esc(tekst)}</div>`;
  const stj = (n) => (n ? `<span style="color:#e0a100;letter-spacing:1px" aria-label="${n} stjerner">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>` : '<span class="hint">ingen stjerner</span>');
  el.innerHTML = `<h2>Tilbakemeldinger ${d.status.ny ? `<span class="pille glemt">${d.status.ny} nye</span>` : ''} ${d.uleste ? `<span class="pille sperret">${d.uleste} med uleste svar</span>` : ''}</h2>
    <div class="tall">
      <div><b>${d.snitt != null ? `${String(d.snitt).replace('.', ',')} ★` : '–'}</b><span>snitt fornøydhet</span></div>
      <div><b>${tall(d.antall)}</b><span>tilbakemeldinger totalt</span></div>
      <div><b>${tall(d.status.ny + d.status.vurderes + d.status.planlagt)}</b><span>åpne</span></div>
      <div><b>${tall(d.status.lost)}</b><span>løst</span></div>
    </div>
    <div class="moduler" style="margin:12px 0">${[5, 4, 3, 2, 1].map((n) => `<div><span>${'★'.repeat(n)}</span><i style="width:${Math.max(2, (d.fordeling[n - 1] / maks) * 100)}%;background:#e0a100"></i><span class="hint">${d.fordeling[n - 1]}</span></div>`).join('')}</div>
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px"><select data-tb-filter="status" aria-label="Status"><option value="aapne" ${tbFilter.status === 'aapne' ? 'selected' : ''}>Åpne</option><option value="uleste" ${tbFilter.status === 'uleste' ? 'selected' : ''}>Uleste svar fra bruker${d.uleste ? ` (${d.uleste})` : ''}</option><option value="venter" ${tbFilter.status === 'venter' ? 'selected' : ''}>Venter på svar fra oss</option><option value="" ${!tbFilter.status ? 'selected' : ''}>Alle</option>${Object.entries(TB_STATUS).map(([k, n]) => `<option value="${k}" ${tbFilter.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select data-tb-filter="type" aria-label="Type"><option value="">Alle typer</option>${Object.entries(TB_TYPE).map(([k, n]) => `<option value="${k}" ${tbFilter.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select></p>
    ${liste.length ? `<div style="display:grid;gap:8px">${liste.map((x) => `<div style="border:1px solid ${x.ulest ? 'var(--accent)' : 'var(--border)'};${x.ulest ? 'box-shadow:0 0 0 1px var(--accent) inset;' : ''}border-radius:12px;padding:10px 12px;display:grid;gap:8px" data-tb-id="${esc(x.id)}">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px"><span><b>${esc(TB_TYPE[x.type] || x.type)}</b> · ${stj(x.stjerner)} · <b>${esc(x.navn || x.bruker)}</b> <span class="hint">${esc(x.bruker)}</span>${x.ulest ? ` <span class="pille sperret">${x.ulest} nytt svar</span>` : ''}</span><span class="hint">${new Date(x.tid).toLocaleString('nb-NO')}${x.fane ? ` · fane ${esc(x.fane)}` : ''}${x.versjon ? ` · v${esc(x.versjon)}` : ''}</span></div>
      <div style="display:grid;gap:6px;max-height:340px;overflow:auto" data-tb-logg>
        ${boble('bruker', x.navn || x.bruker, x.tekst || (x.stjerner ? '★'.repeat(x.stjerner) : ''), x.tid)}
        ${(x.traad || []).map((m) => (m.fra === 'system' ? `<div style="justify-self:center;font-size:11.5px;color:var(--text-2);background:var(--surface-2);border-radius:99px;padding:1px 10px">${esc(m.tekst)} · ${ktid(m.tid)}</div>` : boble(m.fra, m.fra === 'admin' ? `SkogIQ.ai${m.navn ? ` (${m.navn})` : ''}` : (x.navn || x.bruker), m.tekst, m.tid))).join('')}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start"><select data-tb-status aria-label="Status">${Object.entries(TB_STATUS).map(([k, n]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <textarea data-tb-svar rows="2" maxlength="2000" placeholder="Skriv til ${esc(x.navn || x.bruker)} – vises i samtalen under «Mine tilbakemeldinger» (Ctrl+Enter sender)" style="flex:1;min-width:220px;font:inherit;font-size:13px;padding:6px 8px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text)">${esc(tbUtkast.get(x.id) || '')}</textarea>
        <button type="button" data-tb-lagre>Send svar</button>${x.ulest ? ' <button type="button" data-tb-lest>Merk som lest</button>' : ''}${x.bruker ? ` <a href="mailto:${encodeURIComponent(x.bruker).replace(/%40/g, '@')}?subject=${encodeURIComponent('Tilbakemeldingen din om SkogIQ.ai')}" class="hint" style="align-self:center">✉ E-post</a>` : ''}</div>
      </div>`).join('')}</div>` : '<p class="hint">Ingen tilbakemeldinger her. Stille i skogen. 🌲</p>'}`;
  rullLogger();
}
function rullLogger() { document.querySelectorAll('[data-tb-logg]').forEach((l) => { l.scrollTop = l.scrollHeight; }); }
async function oppdaterTb(id, kropp) {
  const r = await fetch(`${API}/api/admin/tilbakemelding/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...hode() }, credentials: 'same-origin', body: JSON.stringify(kropp) });
  const j = await r.json().catch(() => ({})); if (!r.ok) { alert(j.feil || 'Klarte ikke å lagre'); return; }
  if (kropp.melding) tbUtkast.delete(id); document.activeElement?.blur?.(); visTilbakemeldinger(true);
}
document.addEventListener('change', (e) => {
  const f = e.target.closest('[data-tb-filter]'); if (f) { tbFilter[f.dataset.tbFilter] = f.value; visTilbakemeldinger('lokal'); return; }
  const s = e.target.closest('[data-tb-status]'); if (s) oppdaterTb(s.closest('[data-tb-id]').dataset.tbId, { status: s.value });
});
document.addEventListener('click', (e) => {
  const l = e.target.closest('[data-tb-lest]'); if (l) { oppdaterTb(l.closest('[data-tb-id]').dataset.tbId, { lest: true }); return; }
  const b = e.target.closest('[data-tb-lagre]'); if (!b) return; const rad = b.closest('[data-tb-id]'); const tekst = rad.querySelector('[data-tb-svar]').value.trim(); if (!tekst) return; oppdaterTb(rad.dataset.tbId, { melding: tekst });
});
document.addEventListener('input', (e) => { if (e.target.matches?.('[data-tb-svar]')) tbUtkast.set(e.target.closest('[data-tb-id]').dataset.tbId, e.target.value); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.matches?.('[data-tb-svar]')) { e.preventDefault(); e.target.closest('[data-tb-id]').querySelector('[data-tb-lagre]').click(); } });

// Sikkerhetskopi (backup.js): status, ta kopi nå og last ned en lokal kopi.
let backupData = null;
async function visBackup(ny = null) {
  let el = $('#backupKort'); if (!el) { el = document.createElement('div'); el.id = 'backupKort'; el.className = 'kort'; $('#innhold').prepend(el); }
  try { backupData = ny || await (await fetch(`${API}/api/admin/backup`, { headers: hode(), credentials: 'same-origin', cache: 'no-store' })).json(); } catch { el.innerHTML = '<h2>Sikkerhetskopi</h2><p class="feil">Fikk ikke kontakt med serveren.</p>'; return; }
  const b = backupData;
  if (!b.aktiv) { el.innerHTML = '<h2>Sikkerhetskopi</h2><p class="hint">Ikke aktiv – BRUKER_FIL (datamappen) er ikke satt.</p>'; return; }
  const gammel = !b.siste || Date.now() - b.siste > (b.intervallTimer + 6) * 3600000;
  const varsler = [
    b.feil ? `⚠ Siste forsøk feilet: ${esc(b.feil)}` : '',
    gammel ? '⚠ Ingen sikkerhetskopi det siste døgnet.' : '',
    !b.kryptert ? '⚠ Kopiene er ikke kryptert. Sett BACKUP_NOKKEL på Railway (og ta vare på nøkkelen utenfor Railway).' : '',
    !b.s3 ? '⚠ Kopiene ligger bare på Railway-volumet. Sett opp lagring utenfor Railway (BACKUP_S3_*), ellers går de tapt sammen med volumet.' : '',
    b.s3Feil ? `⚠ Opplasting utenfor Railway: ${esc(b.s3Feil)}` : '',
  ].filter(Boolean);
  el.innerHTML = `<h2>Sikkerhetskopi</h2>
    ${varsler.map((v) => `<div class="varsel">${v}</div>`).join('')}
    <div class="tall">
      <div><b>${tid(b.siste)}</b><span>siste kopi</span></div>
      <div><b>${b.s3 ? tid(b.s3Siste) : '–'}</b><span>siste kopi utenfor Railway</span></div>
      <div><b>${b.kryptert ? '🔒 Ja' : 'Nei'}</b><span>kryptert (AES-256)</span></div>
      <div><b>${b.lokale.length}</b><span>kopier på volumet (beholder ${b.beholdLokalt})</span></div>
    </div>
    <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0 6px"><button type="button" data-backup-na>Ta sikkerhetskopi nå</button><span class="hint">Automatisk hver ${b.intervallTimer}. time${b.s3 ? `, og ${b.beholdS3} kopier beholdes utenfor Railway` : ''}.</span></p>
    ${b.historikk?.length ? `<div class="tabell"><table><thead><tr><th>Tid</th><th class="t">Filer</th><th class="t">Data</th><th class="t">Kopi</th><th>Utenfor Railway</th><th></th></tr></thead><tbody>
      ${b.historikk.slice(0, 30).map((h) => `<tr><td>${new Date(h.tid).toLocaleString('nb-NO')}${h.kilde === 'manuell' ? ' <span class="pille">manuell</span>' : ''}</td><td class="t">${tall(h.filer)}</td><td class="t">${mb(h.bytes)}</td><td class="t">${mb(h.storrelse)}</td><td>${{ ok: '✓ lastet opp', feil: '⚠ feilet', ukryptert: 'ikke sendt (ukryptert)' }[h.s3] || '–'}</td><td style="white-space:nowrap">${b.lokale.some((l) => l.navn === h.navn) ? `<button type="button" data-backup-fil="${esc(h.navn)}">Last ned</button> ` : ''}<button type="button" class="fare" data-backup-slett="${esc(h.navn)}" title="Slett kopien${h.s3 === 'ok' ? ' – også utenfor Railway' : ''}">Slett</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Ingen kopier ennå.</p>'}
    <p class="hint">Kopien inneholder alt på volumet: brukere, skylagrede planer, nettverk og chat, tilbud, tømmerdeling, PC↔mobil-synk og John Deere-koblinger. Gjenopprett med <code>verktoy/gjenopprett-backup.mjs</code> (se README).</p>`;
}
document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-backup-na]')) {
    const k = e.target.closest('[data-backup-na]'); k.disabled = true; k.textContent = 'Tar kopi …';
    try { const r = await fetch(`${API}/api/admin/backup`, { method: 'POST', headers: hode(), credentials: 'same-origin' }); const j = await r.json(); if (!r.ok) alert(j.feil || 'Sikkerhetskopien feilet'); visBackup(j.status); } catch { alert('Ingen kontakt med serveren'); visBackup(); }
  }
  const sl = e.target.closest('[data-backup-slett]');
  if (sl) {
    const navn = sl.dataset.backupSlett; const rad = backupData?.historikk?.find((h) => h.navn === navn);
    if (!confirm(`Slette sikkerhetskopien fra ${rad ? new Date(rad.tid).toLocaleString('nb-NO') : navn}?${rad?.s3 === 'ok' ? ' Kopien slettes både på volumet og utenfor Railway.' : ''} Dette kan ikke angres.`)) return;
    sl.disabled = true;
    try { const r = await fetch(`${API}/api/admin/backup/fil?navn=${encodeURIComponent(navn)}`, { method: 'DELETE', headers: hode(), credentials: 'same-origin' }); const j = await r.json(); if (!r.ok) alert(j.feil || 'Klarte ikke å slette kopien'); visBackup(j.status); } catch { alert('Ingen kontakt med serveren'); visBackup(); }
    return;
  }
  const f = e.target.closest('[data-backup-fil]');
  if (f) {
    const r = await fetch(`${API}/api/admin/backup/fil?navn=${encodeURIComponent(f.dataset.backupFil)}`, { headers: hode(), credentials: 'same-origin' });
    if (!r.ok) { alert('Klarte ikke å hente kopien'); return; }
    const url = URL.createObjectURL(await r.blob()); const a = document.createElement('a'); a.href = url; a.download = f.dataset.backupFil; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
});
$('#dager').addEventListener('change', last);
document.addEventListener('change', async (e) => {
  const s = e.target.closest('[data-bruker]'); if (!s || !s.value) return;
  if (s.value === 'lenke') { s.value = ''; return lagLenke(s.dataset.bruker); }
  if (s.value === 'midlertidig') {
    s.value = ''; if (!confirm(`Lage et nytt midlertidig passord for ${s.dataset.bruker}? Det gamle passordet slutter å virke, brukeren logges ut og må velge nytt passord ved neste innlogging.`)) return;
    const r = await fetch(`${API}/api/admin/bruker`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...hode() }, credentials: 'same-origin', body: JSON.stringify({ bruker: s.dataset.bruker, handling: 'midlertidig' }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) { alert(j.feil || 'Klarte ikke å lage passord'); return; }
    return visInvitasjon(j, { ny: false });
  }
  const tekst = { 'nullstill-tofaktor': 'Nullstille tofaktor (alle passkeys og reservekoder) for', sperr: 'Sperre', aapne: 'Åpne', admin: 'Gjøre til administrator (kan ikke gi admin videre)', 'fjern-admin': 'Fjerne admin for', slett: 'Slette' }[s.value];
  if (!confirm(`${tekst} ${s.dataset.bruker}?${s.value === 'slett' ? ' Brukeren og bruksstatistikken slettes.' : ''}${s.value === 'nullstill-tofaktor' ? ' Brukeren logges ut og må sette opp ny passkey ved neste innlogging. Gjør dette bare når du er sikker på at det er brukeren selv som har mistet passkeyen.' : ''}`)) { s.value = ''; return; }
  const r = await fetch(`${API}/api/admin/bruker`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...hode() }, credentials: 'same-origin', body: JSON.stringify({ bruker: s.dataset.bruker, handling: s.value }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) alert(j.feil || 'Klarte ikke å endre brukeren');
  last();
});
// Inviter en bruker: brukernavn (e-post eller kort navn) og et midlertidig passord som brukeren bytter ved første
// innlogging. Passordet lages på serveren hvis feltet er tomt, og vises bare én gang her.
const ROLLEVALG = Object.entries(ROLLENAVN);
function inviterDialog() {
  const d = document.createElement('dialog'); d.className = 'lenkedialog';
  d.innerHTML = `<form method="dialog" class="inviter" style="display:grid;gap:10px">
    <b>Inviter bruker</b>
    <p class="hint" style="margin:0">Brukeren logger inn med brukernavnet og det midlertidige passordet, og må velge sitt eget passord og godta vilkårene ved første innlogging. Det midlertidige passordet gjelder i 7 dager.</p>
    <label style="display:grid;gap:3px">Brukernavn <span class="hint">e-postadresse (anbefalt, gir «glemt passord») eller kort brukernavn</span><input name="bruker" required maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <label style="display:grid;gap:3px">Navn <span class="hint">valgfritt</span><input name="navn" maxlength="80" autocomplete="off"></label>
    <fieldset style="border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px 12px"><legend style="font-size:13px;margin-bottom:4px">Roller</legend>${ROLLEVALG.map(([k, n]) => `<label style="font-size:13px"><input type="checkbox" name="roller" value="${k}" ${k === 'skogeier' ? 'checked' : ''} style="width:auto"> ${esc(n)}</label>`).join('')}</fieldset>
    <label style="display:grid;gap:3px">Midlertidig passord <span class="hint">la stå tomt for å lage et tilfeldig passord (anbefalt)</span><input name="passord" minlength="8" autocomplete="new-password"></label>
    <div class="feil" role="alert" style="color:var(--danger);font-size:13px"></div>
    <div class="knapper"><button type="submit" class="knapp">Inviter</button><button type="button" data-lukk>Avbryt</button></div></form>`;
  document.body.appendChild(d); d.showModal();
  const f = d.querySelector('form');
  d.addEventListener('click', (e) => { if (e.target.closest('[data-lukk]')) { d.close(); d.remove(); } });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const feil = f.querySelector('.feil'); feil.textContent = '';
    const roller = [...f.querySelectorAll('[name=roller]:checked')].map((x) => x.value); if (!roller.length) { feil.textContent = 'Velg minst én rolle.'; return; }
    const knapp = f.querySelector('[type=submit]'); knapp.disabled = true;
    try {
      const r = await fetch(`${API}/api/admin/bruker`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...hode() }, credentials: 'same-origin', body: JSON.stringify({ handling: 'inviter', bruker: f.bruker.value.trim().toLowerCase(), navn: f.navn.value.trim(), roller, passord: f.passord.value || undefined }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) { feil.textContent = j.feil || `Serveren svarte ${r.status}`; return; }
      d.close(); d.remove(); visInvitasjon({ ...j, navn: f.navn.value.trim() }, { ny: true }); last();
    } catch { feil.textContent = 'Ingen kontakt med serveren'; } finally { knapp.disabled = false; }
  });
}
function visInvitasjon(j, { ny }) {
  const adr = new URL('logginn.html', location.href).href; const utl = dato(j.utloper);
  const tekst = `Hei${j.navn ? ` ${j.navn}` : ''}!\n\n${ny ? 'Du er invitert til SkogIQ.ai.' : 'Her er et nytt midlertidig passord til SkogIQ.ai.'} Logg inn her:\n${adr}\n\nBrukernavn: ${j.bruker}\nMidlertidig passord: ${j.passord}\n\nDu velger ditt eget passord første gang du logger inn. Det midlertidige passordet gjelder til ${utl}.\n\nHilsen`;
  const d = document.createElement('dialog'); d.className = 'lenkedialog';
  d.innerHTML = `<b>${ny ? '✉ Bruker invitert' : '🔑 Nytt midlertidig passord'}</b>
    <p class="hint">Gi brukernavnet og passordet til brukeren. Passordet vises bare nå og gjelder til ${esc(utl)}. Send det gjerne på en annen kanal enn brukernavnet (f.eks. SMS).</p>
    <label style="display:grid;gap:3px">Brukernavn<input readonly value="${esc(j.bruker)}"></label>
    <label style="display:grid;gap:3px">Midlertidig passord<input readonly value="${esc(j.passord)}" data-pw></label>
    <div class="knapper"><button type="button" data-kopier>Kopier melding</button>${/@/.test(j.bruker) ? `<a class="knapp" href="mailto:${encodeURIComponent(j.bruker)}?subject=${encodeURIComponent('Invitasjon til SkogIQ.ai')}&body=${encodeURIComponent(tekst)}">Send e-post</a>` : ''}<button type="button" data-lukk>Lukk</button></div>`;
  document.body.appendChild(d); d.showModal(); d.querySelector('[data-pw]').select();
  d.addEventListener('click', async (e) => {
    if (e.target.closest('[data-kopier]')) { try { await navigator.clipboard.writeText(tekst); e.target.textContent = 'Kopiert ✓'; } catch { e.target.textContent = 'Kunne ikke kopiere'; } }
    if (e.target.closest('[data-lukk]')) { d.close(); d.remove(); last(); }
  });
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-inviter]')) inviterDialog(); });

// Lenke for nytt passord (gyldig 24 timer): kopier eller send på e-post til brukeren.
async function lagLenke(bruker) {
  const r = await fetch(`${API}/api/admin/bruker`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...hode() }, credentials: 'same-origin', body: JSON.stringify({ bruker, handling: 'lenke' }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) { alert(j.feil || 'Klarte ikke å lage lenke'); return; }
  const emne = 'Nytt passord til SkogIQ.ai';
  const tekst = `Hei ${j.navn || ''}!\n\nHer er lenken for å velge nytt passord til SkogIQ.ai. Den gjelder i 24 timer:\n\n${j.lenke}\n\nHilsen Trond`;
  const d = document.createElement('dialog'); d.className = 'lenkedialog';
  d.innerHTML = `<b>Lenke for nytt passord</b><p class="hint">Gjelder i 24 timer for ${esc(j.navn)} (${esc(bruker)}). Send den til brukeren – den som har lenken, kan velge nytt passord.</p>
    <input readonly value="${esc(j.lenke)}" aria-label="Lenke">
    <div class="knapper"><button type="button" data-kopier>Kopier lenken</button>${j.epost ? `<a class="knapp" href="mailto:${encodeURIComponent(j.epost)}?subject=${encodeURIComponent(emne)}&body=${encodeURIComponent(tekst)}">Send e-post til ${esc(j.epost)}</a>` : ''}<button type="button" data-lukk>Lukk</button></div>`;
  document.body.appendChild(d); d.showModal(); d.querySelector('input').select();
  d.addEventListener('click', async (e) => {
    if (e.target.closest('[data-kopier]')) { try { await navigator.clipboard.writeText(j.lenke); e.target.textContent = 'Kopiert ✓'; } catch { d.querySelector('input').select(); document.execCommand?.('copy'); e.target.textContent = 'Kopiert ✓'; } }
    if (e.target.closest('[data-lukk]')) { d.close(); d.remove(); last(); }
  });
}
last();
setInterval(last, 60000);
