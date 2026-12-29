// Nyttårspynt i SkogIQ.ai: diskret fyrverkeri, glitterranke langs toppen og et kort med nedtelling til midnatt.
// Vises bare fra NYTTAAR.fra til NYTTAAR.til (faste tidspunkt, norsk tid) og forsvinner av seg selv etterpå. Ingen
// nettverkskall, ingen data sendes noe sted. Fyrverkeriet kan slås av (huskes i nettleseren), og vises ikke ved
// «redusert bevegelse». ?nyttaar=1 viser pynten uansett tid (test), ?nyttaar=0 skjuler den.
export const NYTTAAR = { fra: '2026-12-29T00:00:00+01:00', til: '2027-01-01T23:00:00+01:00', midnatt: '2027-01-01T00:00:00+01:00' };
const NOKKEL_FYR = 'skogiq-nyttaar-fyr'; const NOKKEL_LUKKET = 'skogiq-nyttaar-lukket';
const MIDNATT = () => new Date(NYTTAAR.midnatt).getTime();

export function nyttaarAktiv(d = new Date(), sok = '') {
  const p = new URLSearchParams(sok).get('nyttaar'); if (p === '1') return true; if (p === '0') return false;
  const t = d.getTime(); return t >= new Date(NYTTAAR.fra).getTime() && t < new Date(NYTTAAR.til).getTime();
}

const to = (n) => String(n).padStart(2, '0');
// Hilsen og nedtelling. Gir { tittel, tekst, nedtelling (ms til midnatt, eller null) }.
export function nyttaarshilsen(d = new Date()) {
  const igjen = MIDNATT() - d.getTime();
  if (igjen <= 0) {
    return igjen > -3600000
      ? { tittel: 'Godt nytt år! 🎆', tekst: 'Velkommen til 2027! Takk for at du bruker SkogIQ.ai – vi ønsker deg et godt skogår med god tilvekst og trygge hogster.', nedtelling: null }
      : { tittel: 'Godt nytt år fra SkogIQ.ai', tekst: 'Første dag i 2027. Skogen har tatt nyttårsferie, men planene står klare når du gjør det samme.', nedtelling: null };
  }
  const dager = Math.floor(igjen / 86400000);
  if (dager >= 1) return { tittel: 'Godt nytt år fra SkogIQ.ai', tekst: `${dager === 1 ? 'I morgen er det nyttårsaften' : `${dager} dager til nyttårsaften`}. Hva med å se over tiltaksplanen for 2027 før rakettene går til værs?`, nedtelling: null };
  return { tittel: 'Godt nytt år fra SkogIQ.ai', tekst: 'Det er nyttårsaften! Husk at fyrverkeri og tørr skog ikke hører sammen – og at hunder og vilt setter pris på litt avstand.', nedtelling: igjen };
}
export const formaterNedtelling = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${to(Math.floor(s / 3600))}:${to(Math.floor((s % 3600) / 60))}:${to(s % 60)}`; };

const les = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const skriv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat modus */ } };

const CSS = `
.nyt-ranke{position:fixed;left:0;right:0;top:0;height:26px;z-index:9001;pointer-events:none;overflow:hidden}
.nyt-ranke svg{display:block;width:100%;height:26px}
.nyt-ranke .g{animation:nyt-glimt 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.nyt-ranke .g:nth-child(4n+1){animation-delay:-.6s}.nyt-ranke .g:nth-child(4n+2){animation-delay:-1.2s}.nyt-ranke .g:nth-child(4n+3){animation-delay:-1.8s}
@keyframes nyt-glimt{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.7)}}
.nyt-fyr{position:fixed;inset:0;z-index:9000;pointer-events:none}
.nyt-kort{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9002;width:min(340px,calc(100vw - 24px));display:grid;grid-template-columns:64px 1fr;gap:10px 12px;align-items:center;padding:14px 16px;border-radius:16px;background:linear-gradient(150deg,#141b3a,#2a1f4f 60%,#3d2a12);color:#fff;font:14px/1.4 system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.35);border:1px solid rgba(255,215,120,.35);animation:nyt-inn .5s ease-out}
.nyt-kort b{display:block;font-size:17px;margin-bottom:2px;letter-spacing:.2px;color:#ffe08a}
.nyt-kort p{margin:0;color:#e8e4ff}
.nyt-kort .nyt-teller{display:block;font:700 22px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;color:#ffe08a;margin-top:4px;letter-spacing:1px}
.nyt-kort .knapper{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}
.nyt-kort button{width:auto;margin:0;line-height:1.2;font:600 13px system-ui,sans-serif;min-height:36px;padding:6px 12px;border-radius:99px;border:1px solid rgba(255,230,170,.45);background:rgba(255,255,255,.1);color:#fff;cursor:pointer}
.nyt-kort button:hover{background:rgba(255,255,255,.2)}
.nyt-kort button:focus-visible,.nyt-knapp:focus-visible{outline:2px solid #ffe08a;outline-offset:2px}
.nyt-knapp{margin:0;padding:0;position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9002;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,215,120,.5);background:#1d1f45;color:#ffe08a;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3)}
@keyframes nyt-inn{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.nyt-ranke .g,.nyt-kort{animation:none}}
@media print{.nyt-ranke,.nyt-fyr,.nyt-kort,.nyt-knapp{display:none!important}}
`;

// Rakett som smeller, med «2027».
const BILDE = `<svg viewBox="0 0 64 72" width="64" height="72" aria-hidden="true">
<g stroke-linecap="round" stroke-width="2.2"><path d="M32 22V8M32 22l10-10M32 22h14M32 22l10 10M32 22 22 12M32 22H18M32 22 22 32" stroke="#ffd76a"/>
<path d="M32 22l6-13M32 22l13-6M32 22l-6-13M32 22l-13-6" stroke="#ff7ab6" stroke-width="1.6"/></g>
<circle cx="32" cy="22" r="3" fill="#fff"/>
<path d="M14 44 8 62M50 44l6 18" stroke="#9aa4ff" stroke-width="1.4" stroke-dasharray="2 3"/>
<text x="32" y="60" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="17" fill="#ffe08a">2027</text></svg>`;

function ranke() {
  const el = document.createElement('div'); el.className = 'nyt-ranke'; el.setAttribute('aria-hidden', 'true');
  const farger = ['#ffd76a', '#e9e9f2', '#ffb84d', '#c9b8ff'];
  const n = 70; let p = ''; let sti = 'M0 5';
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (2000 / n); const y = 8 + Math.sin(i * 0.7) * 2.5 + (i % 2 ? 3 : 0);
    sti += ` Q${x - 2000 / n / 2} ${y - 5} ${x} ${y - 2}`;
    const f = farger[i % farger.length];
    p += i % 3 === 0
      ? `<path class="g" d="M${x} ${y - 4}l1.4 3.2 3.4.4-2.6 2.2.8 3.4-3-1.8-3 1.8.8-3.4-2.6-2.2 3.4-.4Z" fill="${f}"/>`
      : `<circle class="g" cx="${x}" cy="${y + 2}" r="${i % 2 ? 2.2 : 1.6}" fill="${f}"/>`;
  }
  el.innerHTML = `<svg viewBox="0 0 2000 26" preserveAspectRatio="xMidYMin slice"><path d="${sti}" fill="none" stroke="#c9a24a" stroke-width="1.2" opacity=".8"/>${p}</svg>`;
  document.body.appendChild(el);
}

// Diskret fyrverkeri: en rakett av og til (oftere rundt midnatt), lav tetthet, ingen klikk fanges.
function fyrverkeri() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { stopp() {} };
  const c = document.createElement('canvas'); c.className = 'nyt-fyr'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  const ctx = c.getContext('2d'); let w = 0; let h = 0; let raf = 0; let sist = 0; let neste = 0; const dpr = Math.min(2, window.devicePixelRatio || 1);
  // Mettede farger, så gnistene synes både på lyse kart og mørke flater.
  const FARGER = ['#e8a400', '#e0245e', '#1d8fe0', '#7b4dff', '#18a34a', '#ff6b00', '#c2185b', '#d4a017'];
  let raketter = []; let gnister = [];
  const storrelse = () => { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const intervall = () => { const igjen = MIDNATT() - Date.now(); return Math.abs(igjen) < 15 * 60000 ? 450 : 2600; }; // rundt midnatt: mye mer
  const skyt = () => raketter.push({ x: w * (0.15 + Math.random() * 0.7), y: h + 5, vy: -(h * (0.55 + Math.random() * 0.25)), topp: h * (0.12 + Math.random() * 0.3), f: FARGER[Math.floor(Math.random() * FARGER.length)] });
  const smell = (r) => {
    const n = 46 + Math.floor(Math.random() * 30); const fart = 70 + Math.random() * 70; const to2 = Math.random() < 0.35 ? FARGER[Math.floor(Math.random() * FARGER.length)] : r.f;
    for (let i = 0; i < n; i++) { const v = (i / n) * 6.283; const s = fart * (0.6 + Math.random() * 0.5); gnister.push({ x: r.x, y: r.y, vx: Math.cos(v) * s, vy: Math.sin(v) * s, liv: 1, f: i % 2 ? r.f : to2 }); }
  };
  const tegn = (t) => {
    raf = requestAnimationFrame(tegn); if (t - sist < 33) return; const dt = Math.min(0.1, (t - sist) / 1000); sist = t;
    if (t > neste) { skyt(); neste = t + intervall() * (0.6 + Math.random() * 0.8); }
    ctx.clearRect(0, 0, w, h);
    for (const r of raketter) { r.y += r.vy * dt; ctx.globalAlpha = 0.8; ctx.fillStyle = r.f; ctx.fillRect(r.x - 1, r.y, 2, 7); }
    raketter = raketter.filter((r) => { if (r.y <= r.topp) { smell(r); return false; } return true; });
    for (const g of gnister) {
      g.vy += 42 * dt; g.vx *= 0.985; g.vy *= 0.985; g.x += g.vx * dt; g.y += g.vy * dt; g.liv -= dt * 0.6;
      ctx.globalAlpha = Math.min(1, Math.max(0, g.liv) * 1.1) * 0.85; ctx.fillStyle = g.f; ctx.beginPath(); ctx.arc(g.x, g.y, 2.2 * Math.max(0.5, g.liv), 0, 6.283); ctx.fill();
    }
    gnister = gnister.filter((g) => g.liv > 0);
  };
  const start = () => { if (!raf && !document.hidden) { sist = performance.now(); neste = sist + 800; raf = requestAnimationFrame(tegn); } };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  storrelse(); addEventListener('resize', storrelse); const synlig = () => (document.hidden ? pause() : start());
  document.addEventListener('visibilitychange', synlig); start();
  return { stopp() { pause(); removeEventListener('resize', storrelse); document.removeEventListener('visibilitychange', synlig); c.remove(); } };
}

function kort(fyrAv, fyrPaa) {
  const dag = new Date().toISOString().slice(0, 10);
  const knapp = document.createElement('button'); knapp.type = 'button'; knapp.className = 'nyt-knapp'; knapp.setAttribute('aria-label', 'Vis nyttårshilsen'); knapp.title = 'Godt nytt år!';
  knapp.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 12V3M12 12l6-6M12 12h9M12 12l6 6M12 12l-6-6M12 12H3M12 12l-6 6M12 12v9"/></svg>';
  const el = document.createElement('div'); el.className = 'nyt-kort'; el.setAttribute('role', 'status');
  let teller = 0;
  const tegn = () => {
    const h = nyttaarshilsen(); const paa = les(NOKKEL_FYR) !== 'av';
    el.innerHTML = `${BILDE}<div><b>${h.tittel}</b><p>${h.tekst}</p>${h.nedtelling != null ? `<span class="nyt-teller" aria-label="Tid til midnatt">${formaterNedtelling(h.nedtelling)}</span>` : ''}</div><div class="knapper"><button type="button" data-nyt="fyr">${paa ? 'Slå av fyrverkeriet' : 'Slå på fyrverkeriet'}</button><button type="button" data-nyt="lukk">Lukk</button></div>`;
  };
  // Nedtellingen oppdateres hvert sekund på nyttårsaften (bare tallet, så knappene ikke mister fokus).
  const tikk = () => {
    const h = nyttaarshilsen(); const t = el.querySelector('.nyt-teller');
    if (h.nedtelling != null && t) t.textContent = formaterNedtelling(h.nedtelling);
    else if ((h.nedtelling != null) !== !!t || (!t && h.nedtelling == null && el.dataset.tittel !== h.tittel)) { tegn(); el.dataset.tittel = h.tittel; }
  };
  const vis = (apen) => { el.hidden = !apen; knapp.hidden = apen; };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nyt]'); if (!b) return;
    if (b.dataset.nyt === 'lukk') { skriv(NOKKEL_LUKKET, dag); vis(false); knapp.focus(); }
    if (b.dataset.nyt === 'fyr') { if (les(NOKKEL_FYR) === 'av') { skriv(NOKKEL_FYR, 'paa'); fyrPaa(); } else { skriv(NOKKEL_FYR, 'av'); fyrAv(); } tegn(); el.querySelector('[data-nyt="fyr"]')?.focus(); }
  });
  knapp.addEventListener('click', () => { vis(true); el.querySelector('button')?.focus(); });
  // Over menylinja nederst (appen på mobil), ellers nede i hjørnet.
  const plasser = () => { const r = document.querySelector('.rail')?.getBoundingClientRect(); const bunn = r && r.top > innerHeight / 2 && r.height < innerHeight / 3 ? Math.round(innerHeight - r.top + 12) : null; for (const x of [el, knapp]) x.style.bottom = bunn ? `${bunn}px` : ''; };
  tegn(); el.dataset.tittel = nyttaarshilsen().tittel; document.body.append(el, knapp); vis(les(NOKKEL_LUKKET) !== dag); plasser();
  addEventListener('resize', plasser); setTimeout(plasser, 1500); teller = setInterval(tikk, 1000);
  return () => clearInterval(teller);
}

// «God jul» under logoen i menylinja (jul.js) blir «Godt nytt år» i nyttårsperioden.
function menyTekst() {
  const bytt = () => { const t = document.querySelector('.rail .jul-tekst'); if (t && t.textContent !== 'Godt nytt år') { t.textContent = 'Godt nytt år'; t.title = 'Godt nytt år fra SkogIQ.ai!'; } };
  bytt(); setTimeout(bytt, 1500); setTimeout(bytt, 5000);
}

export function startNyttaar() {
  if (typeof document === 'undefined' || !nyttaarAktiv(new Date(), location.search) || document.querySelector('.nyt-ranke')) return;
  // Julepynten (julestemning.js) er over, men skulle begge vises samtidig (?jul=1), vinner nyttårspynten.
  for (const x of document.querySelectorAll('.jst-lys, .jst-sno, .jst-kort, .jst-knapp')) x.remove();
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  document.documentElement.classList.add('nyttaar');
  ranke(); menyTekst();
  let f = les(NOKKEL_FYR) === 'av' ? null : fyrverkeri();
  kort(() => { f?.stopp(); f = null; }, () => { if (!f) f = fyrverkeri(); });
  // Pynten forsvinner av seg selv når perioden er over, også om siden står åpen.
  const slutt = new Date(NYTTAAR.til).getTime() - Date.now();
  if (slutt > 0 && slutt < 2147483647 && new URLSearchParams(location.search).get('nyttaar') !== '1') setTimeout(() => { f?.stopp(); for (const x of document.querySelectorAll('.nyt-ranke, .nyt-kort, .nyt-knapp')) x.remove(); document.documentElement.classList.remove('nyttaar'); }, slutt);
}

if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startNyttaar); else startNyttaar(); }
