// Skriptet til logginn.html (egen fil fordi Content-Security-Policy ikke tillater innebygde skript).
import { RAILWAY, LS_OKT } from './innlogging.js';
import { VILKAR, ANSVARLIG } from './personvern.js';
import { mailto } from './epost.js';
import { OM, kontaktHtml } from './versjon.js';
import { lagPasskey, brukPasskey, passkeyFeil, passkeyStottes, enhetsnavn } from './passkey.js';
document.querySelector('[data-om]').innerHTML = `<b>🌲 ${OM.tittel}</b><p>${OM.kort}</p><p>Kontakt: ${kontaktHtml()}</p>`;
const API = /github\.io$/.test(location.hostname) ? RAILWAY : '';
// Bare adresser i appen selv (ingen videresending til andre nettsteder).
// «?full» og «#…» gjelder appen i samme mappe (./), ikke innloggingssiden.
const neste = (() => { const n = new URLSearchParams(location.search).get('neste') || ''; if (!/^(\/(?!\/)|(\.\/)?[\w.-]*([?#].*)?$)/.test(n) || /^[a-z]+:/i.test(n)) return './'; return /^[?#]/.test(n) ? `./${n}` : n || './'; })();
const inn = document.getElementById('inn'); const reg = document.getElementById('reg'); const faner = document.getElementById('faner'); const glemt = document.getElementById('glemt'); const ny = document.getElementById('ny'); const tf = document.getElementById('tf'); const koderBoks = document.getElementById('koder');
let registrering = false;
const visFane = (f) => { inn.hidden = f !== 'inn'; reg.hidden = f !== 'reg'; glemt.hidden = f !== 'glemt'; ny.hidden = f !== 'ny'; tf.hidden = f !== 'tf'; koderBoks.hidden = f !== 'koder'; faner.hidden = !registrering || ['glemt', 'ny', 'tf', 'koder'].includes(f); for (const b of faner.querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.fane === f)); ({ inn: inn.bruker, reg: reg.navn, glemt: glemt.epost, ny: ny.passord })[f]?.focus(); };
let forste = null; // { bruker, passord } når det midlertidige passordet skal byttes
let resetToken = (location.hash.match(/tilbakestill=([\w-]+)/) || [])[1] || null;
// Lenken kan åpnes i en fane som allerede viser innloggingen (bare #-delen endres)
window.addEventListener('hashchange', () => { const t = (location.hash.match(/tilbakestill=([\w-]+)/) || [])[1]; if (t) { resetToken = t; visFane('ny'); } });
document.addEventListener('click', (e) => { if (e.target.closest('a[href="#glemt"]')) { e.preventDefault(); glemt.epost.value = inn.bruker.value.includes('@') ? inn.bruker.value : ''; visFane('glemt'); } if (e.target.closest('[data-tilbake]')) { e.preventDefault(); visFane('inn'); } });
faner.addEventListener('click', (e) => { const b = e.target.closest('[data-fane]'); if (b) visFane(b.dataset.fane); });
inn.bruker.focus();
if (resetToken) visFane('ny');
// Er registrering slått på? (og kreves kode?)
fetch(`${API}/api/meg`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).then((d) => {
  if (d.registrering) { registrering = true; faner.hidden = !!resetToken; document.getElementById('glemtLenke').hidden = false; document.getElementById('innTekst').textContent = 'Logg inn, eller registrer deg hvis du er ny.'; if (location.hash === '#registrer') visFane('reg'); }
  if (d.kodeKreves) document.getElementById('kodeFelt').hidden = false;
}).catch(() => {});
async function send(skjema, sti, kropp) {
  const feil = skjema.querySelector('.feil'); feil.textContent = ''; const knapp = skjema.querySelector('button[type=submit]'); knapp.disabled = true;
  try {
    const r = await fetch(`${API}${sti}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(kropp) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { feil.textContent = d.feil || `Serveren svarte ${r.status}`; return; }
    // Første innlogging med midlertidig passord fra administrator: velg eget passord før økten startes.
    if (d.maaBytte && !d.token) { forste = { bruker: d.bruker || kropp.bruker, passord: kropp.passord }; ny.u.value = forste.bruker; document.getElementById('nyTekst').innerHTML = `<b>Velkommen${d.navn ? `, ${d.navn.replace(/[&<>"']/g, '')}` : ''}!</b> Du har logget inn med et midlertidig passord fra administrator. Velg ditt eget passord for å fortsette. Nettleseren kan huske det for deg.`; ny.querySelector('button[type=submit]').textContent = 'Lagre passord og logg inn'; visFane('ny'); return; }
    if (d.tofaktor && !d.token) { visTofaktor(d, kropp); return; }
    await ferdig(d, kropp, sti);
  } catch { feil.textContent = 'Ingen kontakt med SkogIQ-serveren. Sjekk nettet.'; } finally { knapp.disabled = false; }
}
async function ferdig(d, kropp, sti) {
  {
    try { if (d.token) localStorage.setItem(LS_OKT, d.token); localStorage.setItem('skogiq-innlogget-for', '1'); if (sti === '/api/registrer' && (kropp.roller || []).includes('skogeier')) localStorage.setItem('skogiq-ny-skogeier', d.bruker || kropp.bruker); /* «Kom i gang» med nettverket i appen */ } catch { /* privat modus */ }
    // Be nettleseren huske brukernavn og passord (der det støttes)
    try { if (window.PasswordCredential) await navigator.credentials.store(new PasswordCredential({ id: d.bruker || kropp.bruker, password: kropp.nytt || kropp.passord, name: d.navn || kropp.navn || kropp.bruker })); } catch { /* ikke støttet */ }
    location.replace(neste || './');
  }
}
// Tofaktor: passordet var riktig, og brukeren er administrator.
let tfSteg = null; let tfData = null; let tfKropp = null; let tfKode = false;
function visTofaktor(d, kropp) {
  tfSteg = d.steg; tfData = d; tfKropp = kropp; tfKode = false; tf.querySelector('.feil').textContent = '';
  const oppsett = d.tofaktor === 'oppsett';
  document.getElementById('tfTekst').innerHTML = oppsett
    ? '<b>Administratorer må bruke tofaktor.</b> Lag en passkey på denne enheten: Face ID, fingeravtrykk, Windows Hello eller en sikkerhetsnøkkel. Du kan også bruke mobilen din. Etterpå logger du inn med passord og passkey.'
    : '<b>Bekreft at det er deg.</b> Bruk passkeyen din (Face ID, fingeravtrykk, Windows Hello, sikkerhetsnøkkel eller mobilen).';
  document.getElementById('tfNavnFelt').hidden = !oppsett; if (oppsett) tf.navn.value = enhetsnavn();
  document.getElementById('tfKodeFelt').hidden = true; tf.kode.value = '';
  document.getElementById('tfBytt').hidden = oppsett || !d.reservekoder; document.getElementById('tfBytt').textContent = 'Bruk en reservekode i stedet';
  document.getElementById('tfKnapp').textContent = oppsett ? 'Lag passkey' : 'Bruk passkey';
  if (API) tf.querySelector('.feil').textContent = 'Passkeys virker bare på SkogIQs egen adresse. Logg inn på https://skogiq-production.up.railway.app.';
  else if (!passkeyStottes()) tf.querySelector('.feil').textContent = 'Denne nettleseren støtter ikke passkeys. Bruk en nyere nettleser, eller en reservekode.';
  visFane('tf'); document.getElementById('tfKnapp').focus();
}
document.getElementById('tfBytt').addEventListener('click', () => {
  tfKode = !tfKode; document.getElementById('tfKodeFelt').hidden = !tfKode;
  document.getElementById('tfKnapp').textContent = tfKode ? 'Logg inn med reservekoden' : 'Bruk passkey';
  document.getElementById('tfBytt').textContent = tfKode ? 'Bruk passkey i stedet' : 'Bruk en reservekode i stedet';
  if (tfKode) tf.kode.focus();
});
tf.addEventListener('submit', async (e) => {
  e.preventDefault(); const feil = tf.querySelector('.feil'); feil.textContent = ''; const knapp = document.getElementById('tfKnapp'); knapp.disabled = true;
  try {
    let kropp = { steg: tfSteg };
    if (tfKode) { if (!tf.kode.value.trim()) { feil.textContent = 'Skriv en reservekode'; return; } kropp.reservekode = tf.kode.value.trim(); }
    else if (tfData.tofaktor === 'oppsett') { try { kropp.svar = await lagPasskey(tfData.valg); } catch (x) { feil.textContent = passkeyFeil(x); return; } kropp.navn = tf.navn.value.trim(); kropp.transports = kropp.svar.transports; }
    else { try { kropp.svar = await brukPasskey(tfData.valg); } catch (x) { feil.textContent = passkeyFeil(x); return; } }
    const r = await fetch(`${API}/api/tofaktor`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(kropp) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { feil.textContent = d.feil || `Serveren svarte ${r.status}`; if (d.utlopt) setTimeout(() => visFane('inn'), 2500); return; }
    if (d.reservekoder?.length) {
      document.getElementById('koderListe').innerHTML = d.reservekoder.map((k) => `<span>${String(k).replace(/[^a-z0-9-]/g, '')}</span>`).join('');
      visFane('koder'); document.getElementById('koderOk').onclick = () => ferdig(d, tfKropp, '/api/logginn'); return;
    }
    if (d.reservekoderIgjen != null && d.reservekoderIgjen < 4) alert(`Du har ${d.reservekoderIgjen} reservekoder igjen. Lag nye under Admin › Tofaktor.`);
    await ferdig(d, tfKropp, '/api/logginn');
  } catch { feil.textContent = 'Ingen kontakt med SkogIQ-serveren. Sjekk nettet.'; } finally { knapp.disabled = false; }
});
inn.addEventListener('submit', (e) => { e.preventDefault(); send(inn, '/api/logginn', { bruker: inn.bruker.value.trim(), passord: inn.passord.value }); });
reg.addEventListener('change', (e) => { if (e.target.name === 'vilkar') reg.querySelector('.godta').classList.remove('mangler'); if (e.target.name === 'roller') { reg.querySelector('.roller').classList.remove('mangler'); reg.querySelector('.feil').textContent = ''; } });
reg.addEventListener('submit', (e) => {
  e.preventDefault();
  if (reg.passord.value !== reg.passord2.value) { reg.querySelector('.feil').textContent = 'Passordene er ikke like'; return; }
  const roller = [...reg.querySelectorAll('input[name="roller"]:checked')].map((x) => x.value);
  if (!roller.length) { reg.querySelector('.feil').textContent = 'Velg minst én rolle.'; reg.querySelector('.roller').classList.add('mangler'); reg.querySelector('input[name="roller"]').focus(); return; }
  if (!reg.vilkar.checked) { reg.querySelector('.feil').textContent = 'Du må godta brukervilkårene og personvernerklæringen.'; reg.querySelector('.godta').classList.add('mangler'); reg.vilkar.focus(); return; }
  send(reg, '/api/registrer', { navn: reg.navn.value.trim(), bruker: reg.bruker.value.trim().toLowerCase(), passord: reg.passord.value, kode: reg.kode.value.trim(), roller, vilkar: VILKAR.versjon });
});
glemt.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = glemt.querySelector('.feil'); const ok = glemt.querySelector('.ok'); f.textContent = ''; ok.textContent = ''; const knapp = glemt.querySelector('button'); knapp.disabled = true;
  try {
    const r = await fetch(`${API}/api/glemt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ epost: glemt.epost.value.trim() }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { f.textContent = d.feil || `Serveren svarte ${r.status}`; return; }
    glemt.querySelector('.epost-knapp')?.remove();
    if (!d.epost && ANSVARLIG.epost) { const a = document.createElement('a'); a.className = 'epost-knapp'; a.href = mailto({ til: ANSVARLIG.epost, emne: 'Glemt passord – SkogIQ.ai', tekst: `Hei!\n\nJeg har bedt om nytt passord til SkogIQ.ai for ${glemt.epost.value.trim()}. Kan du sende meg en lenke for å velge nytt passord?\n\nHilsen` }); a.textContent = '✉ Send e-post til administrator'; ok.after(a); }
    ok.textContent = d.epost ? 'Er e-postadressen registrert, får du en e-post med lenke om litt. Lenken gjelder i én time – sjekk også søppelpost. Kommer det ingen e-post, går forespørselen til administrator.' : 'Forespørselen er sendt til administrator, som sender deg en lenke for å velge nytt passord.';
  } catch { f.textContent = 'Ingen kontakt med SkogIQ-serveren. Sjekk nettet.'; } finally { knapp.disabled = false; }
});
ny.addEventListener('submit', (e) => {
  e.preventDefault();
  if (ny.passord.value !== ny.passord2.value) { ny.querySelector('.feil').textContent = 'Passordene er ikke like'; return; }
  if (forste) { send(ny, '/api/logginn', { bruker: forste.bruker, passord: forste.passord, nytt: ny.passord.value }); return; }
  history.replaceState(null, '', location.pathname + location.search);
  send(ny, '/api/tilbakestill', { token: resetToken, passord: ny.passord.value });
});
