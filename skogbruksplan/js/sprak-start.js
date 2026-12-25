// Starter språkvalget på hver side (eget skript fordi Content-Security-Policy ikke tillater innebygde skript).
import { startSprak, kobleSprakKnapper } from './sprak.js';
startSprak();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => kobleSprakKnapper()); else kobleSprakKnapper();
