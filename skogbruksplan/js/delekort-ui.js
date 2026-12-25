// 📣 Del på sosiale medier: forhåndsvisning, valg av kort og format, tekstforslag, og deling via enhetens egen
// delingsmeny (Web Share) eller nedlasting. Bildet tegnes på et lerret i nettleseren – ingenting sendes til SkogIQ.
import { lagDelekort, innleggTekst, FORMATER } from './delekort.js';
import { stempelSvg } from './skogkarakter.js';
import { t } from './sprak.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FONT_D = "'Bricolage Grotesque', 'Schibsted Grotesk', system-ui, sans-serif";
const FONT_B = "'Schibsted Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif";
const TRESLAG_FARGE = { G: '#7fd1a4', F: '#f2c14e', L: '#ff9a6b' };
const TRESLAG_NAVN = { G: 'Gran', F: 'Furu', L: 'Lauv' };

function lastBilde(url) { return new Promise((ok, feil) => { const i = new Image(); i.onload = () => ok(i); i.onerror = feil; i.src = url; }); }
async function stempelBilde(r) {
  const svg = stempelSvg(r, { str: 600, id: 'skDel' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  return lastBilde(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}
function bryt(ctx, tekst, maks) {
  const ord = String(tekst).split(/\s+/); const linjer = []; let l = '';
  for (const o of ord) { const p = l ? `${l} ${o}` : o; if (ctx.measureText(p).width > maks && l) { linjer.push(l); l = o; } else l = p; }
  if (l) linjer.push(l); return linjer;
}
// Granskog-silhuett langs bunnen (fast mønster, så samme kort ser likt ut hver gang).
function skog(ctx, W, H, u) {
  let fro = 11; const rnd = () => { fro = (fro * 16807) % 2147483647; return (fro - 1) / 2147483646; };
  for (const [farge, bunn, hMin, hMaks, n] of [['rgba(127,209,164,.10)', H - 150 * u, 120, 230, 16], ['rgba(6,30,20,.55)', H - 60 * u, 160, 300, 12], ['#06201a', H + 10 * u, 200, 360, 9]]) {
    ctx.fillStyle = farge;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.15 + rnd() * 0.7) / n) * W; const h = (hMin + rnd() * (hMaks - hMin)) * u; const b = h * 0.36;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) { const y0 = bunn - h + (h * 0.88 * k) / 4; const y1 = bunn - h + (h * 0.88 * (k + 1.5)) / 4; const bb = b * (0.4 + (0.6 * (k + 1)) / 4); ctx.moveTo(x, y0); ctx.lineTo(x + bb, y1); ctx.lineTo(x - bb, y1); ctx.closePath(); }
      ctx.fill(); ctx.fillRect(x - h * 0.025, bunn - h * 0.13, h * 0.05, h * 0.14);
    }
  }
}

export async function tegnKort(canvas, k0, formatNavn = 'staaende', { eiendom = '' } = {}) {
  const kort = { ...k0, overtittel: t(k0.overtittel), enhet: t(k0.enhet), tekst: t(k0.tekst) }; // engelsk når brukeren har valgt det
  const f = FORMATER[formatNavn] || FORMATER.staaende; const W = f.b; const H = f.h; const u = W / 1080;
  canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d');
  try { await document.fonts?.ready; } catch { /* systemfont */ }
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b2d20'); g.addColorStop(0.6, '#164f37'); g.addColorStop(1, '#1f6b4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const glod = ctx.createRadialGradient(W * 0.85, H * 0.08, 0, W * 0.85, H * 0.08, W * 0.7); glod.addColorStop(0, 'rgba(127,209,164,.22)'); glod.addColorStop(1, 'rgba(127,209,164,0)');
  ctx.fillStyle = glod; ctx.fillRect(0, 0, W, H);
  skog(ctx, W, H, u);
  // Logo
  ctx.textBaseline = 'alphabetic'; ctx.font = `700 ${46 * u}px ${FONT_D}`; let x = 80 * u; const yLogo = 118 * u;
  for (const [t, c] of [['Skog', '#ffffff'], ['IQ', '#7fd1a4'], ['.ai', '#ffffff']]) { ctx.fillStyle = c; ctx.fillText(t, x, yLogo); x += ctx.measureText(t).width; }

  // Innhold: bygges som en liste av blokker som sentreres loddrett i området mellom logoen og skogen.
  const maksB = W - 160 * u; const blokker = [];
  const stempel = kort.skogkarakter ? await stempelBilde(kort.skogkarakter).catch(() => null) : null;
  if (stempel) blokker.push({ h: 460 * u, tegn: (y) => ctx.drawImage(stempel, (W - 420 * u) / 2, y, 420 * u, 420 * u) });
  else blokker.push({ h: 120 * u, tegn: (y) => { ctx.font = `${96 * u}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(kort.ikon, W / 2, y + 96 * u); ctx.textAlign = 'left'; } });
  blokker.push({ h: 64 * u, tegn: (y) => { ctx.font = `700 ${34 * u}px ${FONT_B}`; ctx.fillStyle = '#a9dcc0'; ctx.textAlign = 'center'; if ('letterSpacing' in ctx) ctx.letterSpacing = `${3 * u}px`; ctx.fillText(kort.overtittel.toUpperCase(), W / 2, y + 40 * u); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; } });
  let tallStr = 230 * u; ctx.font = `800 ${tallStr}px ${FONT_D}`;
  while (ctx.measureText(kort.tall).width > maksB && tallStr > 90 * u) { tallStr -= 10 * u; ctx.font = `800 ${tallStr}px ${FONT_D}`; }
  if (!stempel) blokker.push({ h: tallStr * 1.02, tegn: (y) => { ctx.font = `800 ${tallStr}px ${FONT_D}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(kort.tall, W / 2, y + tallStr * 0.82); ctx.textAlign = 'left'; } });
  ctx.font = `600 ${50 * u}px ${FONT_B}`; const enhet = bryt(ctx, kort.enhet, maksB);
  blokker.push({ h: enhet.length * 62 * u + 26 * u, tegn: (y) => { ctx.font = `600 ${50 * u}px ${FONT_B}`; ctx.fillStyle = '#e6f3ec'; ctx.textAlign = 'center'; enhet.forEach((l, i) => ctx.fillText(l, W / 2, y + 48 * u + i * 62 * u)); ctx.textAlign = 'left'; } });
  if (kort.treslag) {
    blokker.push({ h: 120 * u, tegn: (y) => {
      const bx = 80 * u; const bw = W - 160 * u; let px = bx; const by = y + 20 * u; const bh = 30 * u;
      ctx.save(); ctx.beginPath(); ctx.roundRect?.(bx, by, bw, bh, 15 * u) ?? ctx.rect(bx, by, bw, bh); ctx.clip();
      for (const t of ['G', 'F', 'L']) { const w = bw * (kort.treslag[t] || 0); ctx.fillStyle = TRESLAG_FARGE[t]; ctx.fillRect(px, by, Math.max(0, w - 3 * u), bh); px += w; }
      ctx.restore();
      ctx.font = `600 ${32 * u}px ${FONT_B}`; let lx = bx;
      for (const t of ['G', 'F', 'L']) { if (!(kort.treslag[t] > 0.005)) continue; ctx.fillStyle = TRESLAG_FARGE[t]; ctx.beginPath(); ctx.arc(lx + 12 * u, by + bh + 46 * u, 11 * u, 0, 6.29); ctx.fill(); ctx.fillStyle = '#e6f3ec'; const s = `${TRESLAG_NAVN[t]} ${Math.round(kort.treslag[t] * 100)} %`; ctx.fillText(s, lx + 32 * u, by + bh + 57 * u); lx += 32 * u + ctx.measureText(s).width + 40 * u; }
    } });
  }
  ctx.font = `400 ${38 * u}px ${FONT_B}`; const tekst = bryt(ctx, kort.tekst, maksB - 40 * u);
  blokker.push({ h: tekst.length * 52 * u + 20 * u, tegn: (y) => { ctx.font = `400 ${38 * u}px ${FONT_B}`; ctx.fillStyle = '#cfe9dc'; ctx.textAlign = 'center'; tekst.forEach((l, i) => ctx.fillText(l, W / 2, y + 40 * u + i * 52 * u)); ctx.textAlign = 'left'; } });
  const topp = 170 * u; const bunn = H - 300 * u; const sum = blokker.reduce((s, b) => s + b.h, 0);
  let y = topp + Math.max(0, (bunn - topp - sum) / 2);
  for (const b of blokker) { b.tegn(y); y += b.h; }
  // Bunntekst
  ctx.font = `600 ${30 * u}px ${FONT_B}`; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.textAlign = 'center';
  ctx.fillText(eiendom ? `${eiendom} · ${t('laget med SkogIQ.ai')}` : t('Laget med SkogIQ.ai'), W / 2, H - 56 * u); ctx.textAlign = 'left';
  return canvas;
}

const tilBlob = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/png'));

// Åpner delingsvinduet. hentPlan: () => plan. skogkarakter: () => resultat (valgfritt).
export function lagDeling({ hentPlan, skogkarakter = () => null, melding = () => {}, inn = () => undefined, iAar = new Date().getFullYear() }) {
  let dlg = null; let kortListe = []; let valgt = null; let format = 'staaende'; let medEiendom = false; let medKnagger = true; let tekstEndret = false;
  const canvas = document.createElement('canvas');
  const eiendomsnavn = () => String(hentPlan()?.eiendom?.navn || '').trim();
  const kort = () => kortListe.find((k) => k.id === valgt) || kortListe[0];
  const lagTekst = () => innleggTekst({ ...kort(), innlegg: t(kort().innlegg) }, { emneknagger: medKnagger, lenke: location.host }).replace('Laget med SkogIQ.ai', t('Laget med SkogIQ.ai'));
  const filnavn = () => `skogiq-${kort().id}-${format}.png`;

  async function tegnForhand() {
    if (!dlg || !kort()) return;
    await tegnKort(canvas, kort(), format, { eiendom: medEiendom ? eiendomsnavn() : '' });
    const img = dlg.querySelector('.dk-bilde'); img.src = canvas.toDataURL('image/png'); img.alt = `${kort().overtittel}: ${kort().tall} ${kort().enhet}. ${kort().tekst}`;
    img.style.aspectRatio = `${FORMATER[format].b} / ${FORMATER[format].h}`;
  }
  function tegnValg() {
    dlg.querySelector('.dk-kortvalg').innerHTML = kortListe.map((k) => `<button type="button" class="chip" data-dk-kort="${k.id}" aria-pressed="${k.id === kort().id}">${k.ikon} ${esc(k.overtittel)}</button>`).join('');
    dlg.querySelector('.dk-formatvalg').innerHTML = Object.entries(FORMATER).map(([id, f]) => `<button type="button" class="chip" data-dk-format="${id}" aria-pressed="${id === format}" title="${esc(f.hint)}">${esc(f.navn)}</button>`).join('');
    if (!tekstEndret) dlg.querySelector('.dk-tekst').value = lagTekst();
  }
  async function del() {
    const blob = await tilBlob(canvas); const fil = new File([blob], filnavn(), { type: 'image/png' }); const tekst = dlg.querySelector('.dk-tekst').value;
    if (navigator.canShare?.({ files: [fil] })) {
      try { await navigator.share({ files: [fil], text: tekst }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    lastNed(blob); await kopier(true);
    melding('Bildet er lastet ned og teksten kopiert. Lim inn teksten og legg ved bildet i innlegget ditt.', 7000);
  }
  function lastNed(blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filnavn(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  async function kopier(stille = false) {
    const t = dlg.querySelector('.dk-tekst').value;
    try { await navigator.clipboard.writeText(t); if (!stille) melding('Teksten er kopiert.'); } catch { dlg.querySelector('.dk-tekst').select(); if (!stille) melding('Merk teksten og kopier den (Ctrl+C).'); }
  }

  function lag() {
    dlg = document.createElement('dialog'); dlg.className = 'dialog dk-dialog'; dlg.setAttribute('aria-label', 'Del på sosiale medier');
    dlg.innerHTML = `<div class="dk-hode"><h3>📣 Del skogen din på sosiale medier</h3><button type="button" class="knapp ikon-knapp" data-dk="lukk" aria-label="Lukk">✕</button></div>
      <div class="dk-innhold"><div class="dk-forhand"><img class="dk-bilde" alt=""></div>
      <div class="dk-skjema">
        <div class="dk-gruppe"><span class="dk-etikett">Velg kort</span><div class="dk-kortvalg" role="group" aria-label="Kort"></div></div>
        <div class="dk-gruppe"><span class="dk-etikett">Format</span><div class="dk-formatvalg" role="group" aria-label="Format"></div></div>
        <label class="avkrysning"><input type="checkbox" class="dk-eiendom"> Vis eiendomsnavnet på bildet</label>
        <label class="avkrysning"><input type="checkbox" class="dk-knagger" checked> Ta med emneknagger</label>
        <label class="dk-etikett" for="dkTekst">Tekst til innlegget (kan endres)</label>
        <textarea id="dkTekst" class="dk-tekst" rows="6"></textarea>
        <div class="knapperad dk-knapper"><button type="button" class="knapp primar" data-dk="del">📤 Del …</button><button type="button" class="knapp" data-dk="last">⬇ Last ned bilde</button><button type="button" class="knapp" data-dk="kopier">📋 Kopier tekst</button></div>
        <p class="hint dk-personvern">🔒 Bildet lages på enheten din og inneholder bare runde tall: ingen kart, ingen adresse og ingen gnr/bnr. Det deles bare når du selv trykker «Del» eller laster det ned.</p>
      </div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', async (e) => {
      if (e.target === dlg) { dlg.close(); return; }
      const k = e.target.closest('[data-dk-kort]'); if (k) { valgt = k.dataset.dkKort; tekstEndret = false; tegnValg(); tegnForhand(); return; }
      const f = e.target.closest('[data-dk-format]'); if (f) { format = f.dataset.dkFormat; tegnValg(); tegnForhand(); return; }
      const b = e.target.closest('[data-dk]'); if (!b) return;
      if (b.dataset.dk === 'lukk') dlg.close();
      if (b.dataset.dk === 'del') del();
      if (b.dataset.dk === 'last') { lastNed(await tilBlob(canvas)); melding('Bildet er lastet ned.'); }
      if (b.dataset.dk === 'kopier') kopier();
    });
    dlg.addEventListener('change', (e) => {
      if (e.target.classList.contains('dk-eiendom')) { medEiendom = e.target.checked; tegnForhand(); }
      if (e.target.classList.contains('dk-knagger')) { medKnagger = e.target.checked; tekstEndret = false; tegnValg(); }
    });
    dlg.addEventListener('input', (e) => { if (e.target.classList.contains('dk-tekst')) tekstEndret = true; });
  }

  return {
    async apne(startKort = null) {
      const S = hentPlan();
      kortListe = lagDelekort(S, { iAar, inn: inn(), skogkarakter: skogkarakter() });
      if (!kortListe.length) { melding('Legg inn bestand i planen først – da kan du lage kort å dele.'); return; }
      if (!dlg) lag();
      valgt = kortListe.some((k) => k.id === startKort) ? startKort : kortListe[0].id; tekstEndret = false;
      dlg.querySelector('.dk-eiendom').disabled = !eiendomsnavn();
      dlg.querySelector('.dk-eiendom').checked = medEiendom && !!eiendomsnavn();
      tegnValg(); dlg.showModal(); await tegnForhand();
    },
  };
}
