// Adminsiden: «Tofaktor (passkey)» for den innloggede administratoren. Vis passkeys, legg til en til (f.eks. mobil og
// PC), fjern en, og lag nye reservekoder. Data fra /api/konto/tofaktor (auth.js).
import { lagPasskey, passkeyFeil, enhetsnavn } from './passkey.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dato = (t) => (t ? new Date(t).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');

export function startTofaktorKort({ API = '', hode = () => ({}), el }) {
  if (!el) return;
  let data = null; let melding = ''; let koder = null;
  const kall = async (kropp) => {
    const r = await fetch(`${API}/api/konto/tofaktor`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...hode() }, credentials: 'same-origin', body: JSON.stringify(kropp) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.feil || `Serveren svarte ${r.status}`); return j;
  };
  const tegn = () => {
    if (!data) { el.innerHTML = ''; return; }
    const pk = data.passkeys || [];
    el.innerHTML = `<div class="kort"><h2>🔑 Tofaktor (passkey)</h2>
      <p class="hint">${data.kreves ? 'Som administrator logger du inn med passord og passkey.' : 'Tofaktor er ikke påkrevd for kontoen din.'} Ha gjerne to passkeys, for eksempel på mobilen og PC-en, så du ikke blir låst ute hvis du mister den ene.</p>
      ${pk.length ? `<div class="tabell"><table><thead><tr><th>Passkey</th><th>Lagt til</th><th>Sist brukt</th><th></th></tr></thead><tbody>${pk.map((p) => `<tr><td>${esc(p.navn)}</td><td>${dato(p.opprettet)}</td><td>${dato(p.sistBrukt)}</td><td>${pk.length > 1 || !data.kreves ? `<button type="button" class="fare" data-tf-fjern="${esc(p.id)}">Fjern</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Ingen passkeys ennå.</p>'}
      <p class="hint">Reservekoder igjen: <b>${data.reservekoder}</b> av 10${data.reservekoder < 4 && pk.length ? ' – lag nye snart' : ''}.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        ${data.domene ? `<label class="hint">Navn <input id="tfNavn" value="${esc(enhetsnavn())}" maxlength="40" style="font:inherit;padding:5px 8px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text)"></label><button type="button" data-tf-ny>➕ Legg til passkey</button>` : '<span class="hint">Passkeys legges til på SkogIQs egen adresse (Railway).</span>'}
        ${pk.length ? '<button type="button" data-tf-koder>Lag nye reservekoder</button>' : ''}
      </div>
      ${koder ? `<div class="varsel" style="margin:12px 0 0"><b>Nye reservekoder.</b> De gamle virker ikke lenger. Ta vare på disse – de vises bare nå:<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin-top:8px;font:600 14px ui-monospace,monospace">${koder.map((k) => `<span>${esc(k)}</span>`).join('')}</div></div>` : ''}
      ${melding ? `<p class="${/^✓/.test(melding) ? 'hint' : 'feil'}">${esc(melding)}</p>` : ''}</div>`;
  };
  const last = async () => { try { data = await kall({ handling: 'status' }); } catch { data = null; } tegn(); };
  el.addEventListener('click', async (e) => {
    const knapp = e.target.closest('button'); if (!knapp) return; melding = '';
    try {
      if (knapp.matches('[data-tf-ny]')) {
        knapp.disabled = true; const navn = el.querySelector('#tfNavn')?.value || '';
        const s = await kall({ handling: 'start' }); let svar; try { svar = await lagPasskey(s.valg); } catch (x) { throw new Error(passkeyFeil(x)); }
        const r = await kall({ handling: 'legg-til', steg: s.steg, svar, navn, transports: svar.transports }); data = { ...data, ...r }; koder = r.reservekoderNye || null; melding = '✓ Passkeyen er lagt til.';
      } else if (knapp.matches('[data-tf-fjern]')) {
        if (!confirm('Fjerne denne passkeyen? Den kan ikke lenger brukes til å logge inn.')) return;
        const r = await kall({ handling: 'fjern', id: knapp.dataset.tfFjern }); data = { ...data, ...r }; melding = '✓ Passkeyen er fjernet.';
      } else if (knapp.matches('[data-tf-koder]')) {
        if (!confirm('Lage nye reservekoder? De gamle slutter å virke.')) return;
        const r = await kall({ handling: 'nye-koder' }); data = { ...data, ...r }; koder = r.reservekoderNye || null;
      } else return;
    } catch (x) { melding = x.message; }
    tegn();
  });
  last();
}
