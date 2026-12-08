// «Slett alle mine data»: tømmer alt brukeren har lagt inn i SkogIQ.ai, men beholder kontoen. Brukes fra Planer-fanen
// og fra profilen (innlogging.js), i fullversjonen og i SkogIQ Felt.
//   1. Serveren (/api/konto/tom, krever passordet): alle planene i skyen med papirkurv og historikk, oppdrag i SkogIQ
//      Entreprenør, produksjonsplanen og bidragene til felles tømmerpriser. Tidspunktet huskes, slik at andre enheter
//      som fortsatt har planene, tømmer seg i stedet for å laste dem opp igjen (sky.js).
//   2. Denne enheten: alle planene og filene i IndexedDB, offline-kart og lokale innstillinger for planene.
//   3. Andre faner på enheten lastes på nytt, og brukeren sendes til «Lag skogbruksplan» (index.html#ny-plan).
// Kontoen, profilen, nettverket med chat, tilbakemeldingene og API-nøklene beholdes – de slettes med kontoen.
import { innloggetBruker, tomMineData } from './innlogging.js';
import { tomLokalt, tomNettleserlager } from './store.js';
import { FLIS_CACHE } from './offline-kart.js';

const rens = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const SLETTES = [
  'Alle skogbruksplanene dine – i skyen (også papirkurven og tidligere versjoner) og på denne enheten',
  'Bestand, tiltak, registreringer, bilder, sporlogger, notater og alt annet som ligger i planene',
  'Oppdrag du har sendt eller fått i SkogIQ Entreprenør, og produksjonsplanen',
  'Bidragene dine til felles tømmerpriser',
  'Offline-kart og lokale innstillinger for planene på denne enheten',
];
export const BEHOLDES = 'Kontoen, profilen, nettverket med chat og tilbakemeldingene dine beholdes.';

// Tøm enheten og gå til «Lag skogbruksplan». Kalles etter at serveren er tømt (eller uten innlogging).
export async function tomEnheten(bruker = innloggetBruker()?.bruker || null) {
  try { new BroadcastChannel('skogiq').postMessage({ type: 'data-tomt' }); } catch { /* ikke støttet */ }
  await tomLokalt(bruker);
  tomNettleserlager();
  try { if ('caches' in window) await caches.delete(FLIS_CACHE); } catch { /* ingen cache */ }
  tilNyPlan();
}
// Last index.html på nytt med «Lag skogbruksplan» (også fra index.html selv, der bare # ville endret seg).
export function tilNyPlan() { history.replaceState(null, '', 'index.html#ny-plan'); location.reload(); }

export function apneSlettAlleData() {
  const meg = innloggetBruker(); const medKonto = !!meg?.registrering;
  document.querySelector('dialog.slett-data')?.remove();
  const d = document.createElement('dialog'); d.className = 'slett-data';
  d.style.cssText = 'border:0;border-radius:18px;padding:0;max-width:520px;width:calc(100% - 24px);max-height:calc(100% - 24px);font:15px/1.45 system-ui,sans-serif;color:#10241c;background:#fbfcfa';
  const felt = 'padding:10px;border-radius:8px;border:1px solid #bbb;font:inherit;width:100%;box-sizing:border-box';
  d.innerHTML = `<form method="dialog" style="display:grid;gap:12px;padding:20px">
    <b style="font-size:19px;color:#b4302f">🗑 Slett alle mine data</b>
    <div style="padding:12px 14px;border-radius:12px;background:#fbeaea;display:grid;gap:6px">
      <b>Dette slettes for godt:</b>
      <ul style="margin:0;padding-left:20px;display:grid;gap:3px">${SLETTES.map((t) => `<li>${rens(t)}</li>`).join('')}</ul>
    </div>
    <p style="margin:0;color:#43544b;font-size:14px">${rens(BEHOLDES)} Andre enheter du er logget inn på, tømmes neste gang de kobler seg til. Etterpå kommer du rett til «Lag skogbruksplan».</p>
    <p style="margin:0;font-size:14px"><b>Dette kan ikke angres.</b> Vil du ta vare på noe, last ned en sikkerhetskopi av planen først (Data › Eksport og sikkerhetskopi).</p>
    ${medKonto ? `<input type="text" name="u" autocomplete="username" value="${rens(meg.bruker)}" hidden><label style="display:grid;gap:3px;font-size:13px">Passordet ditt<input type="password" data-sd-passord autocomplete="current-password" style="${felt}"></label>` : ''}
    <label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer;font-size:14px"><input type="checkbox" data-sd-forstar style="width:18px;height:18px;flex:none;margin:1px 0 0;accent-color:#b4302f"><span>Jeg forstår at alle dataene slettes og ikke kan gjenopprettes.</span></label>
    <div data-sd-feil role="alert" style="color:#b4302f;min-height:18px;font-size:13px"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
      <button value="avbryt" formnovalidate style="padding:10px 16px;border-radius:9px;border:1px solid #bbb;background:#fff;font:inherit;cursor:pointer">Avbryt</button>
      <button type="button" data-sd-slett disabled style="padding:10px 16px;border-radius:9px;border:0;background:#b4302f;color:#fff;font:inherit;font-weight:700;cursor:pointer">Slett alle dataene</button>
    </div></form>`;
  document.body.appendChild(d); d.showModal();
  const $ = (s) => d.querySelector(s); const knapp = $('[data-sd-slett]'); const feil = (t) => { $('[data-sd-feil]').textContent = t; };
  const oppdater = () => { knapp.disabled = !$('[data-sd-forstar]').checked || (medKonto && !$('[data-sd-passord]').value); knapp.style.opacity = knapp.disabled ? '.5' : '1'; };
  d.addEventListener('input', oppdater); d.addEventListener('change', oppdater); oppdater();
  d.addEventListener('close', () => d.remove());
  (medKonto ? $('[data-sd-passord]') : $('[data-sd-forstar]')).focus();
  knapp.addEventListener('click', async () => {
    if (knapp.disabled) return;
    knapp.disabled = true; knapp.textContent = 'Sletter …'; feil('');
    window.dispatchEvent(new Event('skogiq-tommer')); // appen stopper lagring og synkronisering
    if (medKonto) {
      const r = await tomMineData($('[data-sd-passord]').value);
      if (r.feil) { feil(r.feil); knapp.textContent = 'Slett alle dataene'; oppdater(); window.dispatchEvent(new Event('skogiq-tommer-avbrutt')); return; }
    }
    try { await tomEnheten(meg?.bruker || null); } catch (e) { feil(`Dataene på serveren er slettet, men ikke alt på enheten: ${e.message}. Last siden på nytt.`); }
  });
}
