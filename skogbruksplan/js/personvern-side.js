// Skriptet til personvern.html (egen fil fordi Content-Security-Policy ikke tillater innebygde skript).
import { html, KORT } from './personvern.js';
import { OM, omHtml } from './versjon.js';
document.getElementById('om').innerHTML = `<h2>${OM.tittel}</h2>${omHtml()}`;
const el = document.getElementById('innhold');
el.innerHTML = `<ul class="kort">${KORT.map((t) => `<li>${t}</li>`).join('')}</ul>${html()}`;
// Åpne behandlingen det lenkes til (#pv-nettverk), og alle ved utskrift.
const apne = () => { const d = location.hash && document.querySelector(location.hash); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } else if (d) d.scrollIntoView(); };
apne(); window.addEventListener('hashchange', apne);
window.addEventListener('beforeprint', () => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
