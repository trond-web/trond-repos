// Ekstra julestemning i SkogIQ.ai: snøfall, julelys langs toppen, julehilsen med nedtelling og (på sider uten den
// vanlige nisselua fra jul.js) en nisselue på logoen.
// Vises bare fra JULESTEMNING.fra til og med JULESTEMNING.til (lokal dato) og forsvinner av seg selv etterpå. Ingen nettverkskall,
// ingen data sendes noe sted. Snøen kan slås av (huskes i nettleseren), og står stille ved «redusert bevegelse».
// ?jul=1 viser pynten uansett dato (test), ?jul=0 skjuler den.
export const JULESTEMNING = { fra: '2026-12-22', til: '2026-12-25' };
const NOKKEL_SNO = 'skogiq-jst-sno'; const NOKKEL_LUKKET = 'skogiq-julestemning-lukket';

const lokalDato = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function julestemningAktiv(d = new Date(), sok = '') {
  const p = new URLSearchParams(sok).get('jul'); if (p === '1') return true; if (p === '0') return false;
  const x = lokalDato(d); return x >= JULESTEMNING.fra && x <= JULESTEMNING.til;
}
// Hilsen og nedtelling for dagen.
export function julehilsen(d = new Date()) {
  const aften = new Date(d.getFullYear(), 11, 24); const idag = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dager = Math.round((aften - idag) / 86400000);
  if (dager > 1) return { tittel: 'God jul fra SkogIQ.ai', tekst: `${dager} dager til julaften. Snart er det tid for å senke skuldrene – skogen vokser like godt i romjula.` };
  if (dager === 1) return { tittel: 'God jul fra SkogIQ.ai', tekst: 'I morgen er det julaften! Juletreet er vel hogd – helst fra egen skog.' };
  if (dager === 0) return { tittel: 'God jul!', tekst: 'Det er julaften. Takk for at du bruker SkogIQ.ai – vi ønsker deg og dine en riktig god jul.' };
  return { tittel: 'God jul!', tekst: 'God første juledag. Skogen står stille i snøen, og planene kan vente til romjula.' };
}
const les = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const skriv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat modus */ } };

const CSS = `
.jst-lys{position:fixed;left:0;right:0;top:0;height:30px;z-index:9001;pointer-events:none;overflow:hidden}
.jst-lys svg{display:block;width:100%;height:30px}
.jst-lys .p{animation:jst-blink 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.jst-lys .p:nth-child(3n+1){animation-delay:-.5s}.jst-lys .p:nth-child(3n+2){animation-delay:-1.05s}
@keyframes jst-blink{0%,100%{opacity:1;filter:drop-shadow(0 0 4px currentColor)}50%{opacity:.35;filter:none}}
.jst-sno{position:fixed;inset:0;z-index:9000;pointer-events:none}
.jst-lue{position:absolute;pointer-events:none;z-index:2;width:30px;height:24px;transform:rotate(-18deg)}
.jst-kort{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9002;width:min(330px,calc(100vw - 24px));display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;padding:14px 14px 14px 12px;border-radius:18px;background:linear-gradient(160deg,#9e1b2b,#6d0f1d);color:#fff6ee;box-shadow:0 14px 40px rgba(60,0,10,.35);font:14px/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;animation:jst-inn .6s ease-out both}
.jst-kort b{display:block;font-size:17px;margin-bottom:2px;letter-spacing:.2px}
.jst-kort p{margin:0;color:#fde7da}
.jst-kort .knapper{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}
.jst-kort button{width:auto;margin:0;line-height:1.2;font:600 13px system-ui,sans-serif;min-height:36px;padding:6px 12px;border-radius:99px;border:1px solid rgba(255,240,220,.45);background:rgba(255,255,255,.1);color:#fff6ee;cursor:pointer}
.jst-kort button:hover{background:rgba(255,255,255,.2)}
.jst-kort button:focus-visible,.jst-knapp:focus-visible{outline:2px solid #ffd76a;outline-offset:2px}
.jst-knapp{margin:0;padding:0;position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9002;width:44px;height:44px;border-radius:50%;border:0;background:#9e1b2b;color:#fff;box-shadow:0 6px 18px rgba(60,0,10,.35);cursor:pointer;display:grid;place-items:center}
@keyframes jst-inn{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.jst-lys .p,.jst-kort{animation:none}}
@media print{.jst-lys,.jst-sno,.jst-kort,.jst-knapp,.jst-lue{display:none!important}}
`;

// Juletre tegnet i SVG (gran med lys, kuler og stjerne).
const TRE = `<svg viewBox="0 0 64 80" width="64" height="80" aria-hidden="true">
<path d="M32 10 12 40h10L8 60h48L42 40h10Z" fill="#1f6b3a"/><path d="M32 10 22 40h4L14 60h18Z" fill="#2c8a4b"/>
<rect x="28" y="60" width="8" height="10" rx="1.5" fill="#6b4423"/>
<path d="M18 36q14 6 28-2M14 52q18 8 36-2" fill="none" stroke="#ffd76a" stroke-width="1.6" stroke-dasharray="2 3"/>
<circle cx="24" cy="44" r="2.6" fill="#ff4d5e"/><circle cx="40" cy="48" r="2.6" fill="#5ab0ff"/><circle cx="31" cy="30" r="2.4" fill="#ffd76a"/><circle cx="20" cy="56" r="2.6" fill="#ffd76a"/><circle cx="45" cy="57" r="2.6" fill="#ff4d5e"/><circle cx="36" cy="38" r="2" fill="#fff"/>
<path d="m32 1 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z" fill="#ffd76a"/></svg>`;
const LUE = `<svg viewBox="0 0 30 24" aria-hidden="true"><path d="M3 18C6 8 14 2 24 5c2 1 3 4 2 7-4-3-9-2-11 6Z" fill="#c8102e"/><path d="M3 18C6 8 10 4 15 3c-4 3-6 8-7 15Z" fill="#e23a4e"/><rect x="1" y="16" width="20" height="6" rx="3" fill="#fff"/><circle cx="26" cy="13" r="3.2" fill="#fff"/></svg>`;

function lys() {
  const el = document.createElement('div'); el.className = 'jst-lys'; el.setAttribute('aria-hidden', 'true');
  const farger = ['#ff4d5e', '#ffd76a', '#4fd17a', '#5ab0ff', '#ff9a3c'];
  const n = 60; let p = '';
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * (2000 / n); const y = 9 + Math.sin(i * 0.9) * 2 + (i % 2 ? 4 : 0); const f = farger[i % farger.length]; p += `<g class="p" style="color:${f}"><rect x="${x - 2}" y="${y - 3}" width="4" height="4" rx="1" fill="#2b3a33"/><ellipse cx="${x}" cy="${y + 5}" rx="3.6" ry="5.4" fill="${f}"/></g>`; }
  let sti = 'M0 6'; for (let i = 0; i < n; i++) { const x = (i + 0.5) * (2000 / n); const y = 9 + Math.sin(i * 0.9) * 2 + (i % 2 ? 4 : 0); sti += ` Q${x - 2000 / n / 2} ${y - 6} ${x} ${y - 3}`; }
  el.innerHTML = `<svg viewBox="0 0 2000 30" preserveAspectRatio="xMidYMin slice"><path d="${sti}" fill="none" stroke="#1d2a24" stroke-width="1.4"/>${p}</svg>`;
  document.body.appendChild(el);
}

function sno() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { stopp() {} };
  const c = document.createElement('canvas'); c.className = 'jst-sno'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  const ctx = c.getContext('2d'); let w = 0; let h = 0; let fnugg = []; let raf = 0; let sist = 0; const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ny = (topp) => ({ x: Math.random() * w, y: topp ? -10 : Math.random() * h, r: 1 + Math.random() * 2.6, v: 18 + Math.random() * 40, fase: Math.random() * 6.28, sving: 8 + Math.random() * 18, a: 0.55 + Math.random() * 0.4 });
  const storrelse = () => { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const n = Math.round(Math.min(240, (w * h) / 5500)); while (fnugg.length < n) fnugg.push(ny(false)); fnugg.length = n; };
  const tegn = (t) => {
    raf = requestAnimationFrame(tegn); if (t - sist < 33) return; const dt = Math.min(0.1, (t - sist) / 1000); sist = t;
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(120,140,160,.6)'; ctx.shadowBlur = 2;
    for (const f of fnugg) {
      f.y += f.v * dt; f.fase += dt * 0.8; const x = f.x + Math.sin(f.fase) * f.sving;
      if (f.y > h + 10) Object.assign(f, ny(true));
      ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.283); ctx.fill();
    }
  };
  const start = () => { if (!raf && !document.hidden) { sist = performance.now(); raf = requestAnimationFrame(tegn); } };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  storrelse(); addEventListener('resize', storrelse); document.addEventListener('visibilitychange', () => (document.hidden ? pause() : start())); start();
  return { stopp() { pause(); removeEventListener('resize', storrelse); c.remove(); } };
}

function lue() {
  if (document.querySelector('.rail')) return; // appen har sin egen nisselue (jul.js)
  const logo = document.querySelector('h1.logo, header .logo, .logo'); if (!logo || logo.querySelector('.jul-lue, .jst-lue')) return;
  const cs = getComputedStyle(logo); if (cs.position === 'static') logo.style.position = 'relative';
  const el = document.createElement('span'); el.className = 'jst-lue'; el.innerHTML = LUE;
  const img = logo.querySelector('img');
  Object.assign(el.style, img ? { left: '2px', top: '-6px' } : { left: '-14px', top: '-14px' });
  logo.appendChild(el);
}

function kort(snoAv, snoPaa) {
  const dag = lokalDato(new Date()); const h = julehilsen();
  const knapp = document.createElement('button'); knapp.type = 'button'; knapp.className = 'jst-knapp'; knapp.setAttribute('aria-label', 'Vis julehilsen'); knapp.title = 'God jul!';
  knapp.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2M4 10.5l3.4-.3L6 7M20 13.5l-3.4.3L18 17M4 13.5l3.4.3L6 17M20 10.5l-3.4-.3L18 7"/></svg>';
  const el = document.createElement('div'); el.className = 'jst-kort'; el.setAttribute('role', 'status');
  const tegn = () => {
    const paa = les(NOKKEL_SNO) !== 'av';
    el.innerHTML = `${TRE}<div><b>${h.tittel}</b><p>${h.tekst}</p></div><div class="knapper"><button type="button" data-jst="sno">${paa ? 'Slå av snøen' : 'Slå på snøen'}</button><button type="button" data-jst="lukk">Lukk</button></div>`;
  };
  const vis = (apen) => { el.hidden = !apen; knapp.hidden = apen; };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-jst]'); if (!b) return;
    if (b.dataset.jst === 'lukk') { skriv(NOKKEL_LUKKET, dag); vis(false); knapp.focus(); }
    if (b.dataset.jst === 'sno') { if (les(NOKKEL_SNO) === 'av') { skriv(NOKKEL_SNO, 'paa'); snoPaa(); } else { skriv(NOKKEL_SNO, 'av'); snoAv(); } tegn(); }
  });
  knapp.addEventListener('click', () => { vis(true); el.querySelector('button')?.focus(); });
  // Over menylinja nederst (appen på mobil), ellers nede i hjørnet.
  const plasser = () => { const r = document.querySelector('.rail')?.getBoundingClientRect(); const bunn = r && r.top > innerHeight / 2 && r.height < innerHeight / 3 ? Math.round(innerHeight - r.top + 12) : null; for (const x of [el, knapp]) x.style.bottom = bunn ? `calc(${bunn}px)` : ''; };
  tegn(); document.body.append(el, knapp); vis(les(NOKKEL_LUKKET) !== dag); plasser(); addEventListener('resize', plasser); setTimeout(plasser, 1500);
}

export function startJulestemning() {
  if (typeof document === 'undefined' || !julestemningAktiv(new Date(), location.search) || document.querySelector('.jst-lys')) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  document.documentElement.classList.add('julestemning');
  lys(); lue();
  let s = les(NOKKEL_SNO) === 'av' ? null : sno();
  kort(() => { s?.stopp(); s = null; }, () => { if (!s) s = sno(); });
}

if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startJulestemning); else startJulestemning(); }
