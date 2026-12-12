// Beta-preget for «Kulturminner i terrenget» i SkogIQ: banneret (kan lukkes, huskes i nettleseren) og «Si fra»,
// som åpner den vanlige tilbakemeldingsdialogen i SkogIQ (tilbakemelding-ui.js, /api/tilbakemelding) med siden som fane.
// Verktøyet er frittstående foreløpig og skal etter hvert inn i SkogIQ (eiendommen, planen og hogstplanleggingen).
import { apneTilbakemelding } from '../../js/tilbakemelding-ui.js';

export const FANE = 'Kulturminner i terrenget (beta)';
const NOKKEL = 'skogiq-km-beta-lukket';

const banner = document.getElementById('betaBanner');
try { if (localStorage.getItem(NOKKEL) === '1') banner.hidden = true; } catch { /* privat modus */ }

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-si-fra]')) { apneTilbakemelding({ fane: FANE }); return; }
  if (e.target.closest('[data-beta-lukk]')) { banner.hidden = true; try { localStorage.setItem(NOKKEL, '1'); } catch { /* valgfritt */ } }
});
