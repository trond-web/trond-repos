// Snøvill Pelletsmarked: leser data/*.json, regner om til norske kroner med Norges Banks kurs,
// og regner ut konkurransepris for Hallingdal Trepellets.
const loc = d3.formatLocale({ decimal: ',', thousands: ' ', grouping: [3], currency: ['', ''] });
const n0 = loc.format(',.0f');
const n2 = loc.format(',.2~f');
const n4 = loc.format(',.4~f');
const MND = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
const parse = d3.utcParse('%Y-%m-%d');
const dato = (s) => { const d = parse(s); return d ? `${d.getUTCDate()}. ${MND[d.getUTCMonth()]} ${d.getUTCFullYear()}` : s; };
const mnd = (s) => { const d = parse(s); return d ? `${MND[d.getUTCMonth()]} ${d.getUTCFullYear()}` : s; };
const farge = (i) => `var(--c${i % 3})`;
const trygg = (u) => (typeof u === 'string' && /^https?:\/\//.test(u) ? u : null);
const $ = (id) => document.getElementById(id);

const MVA = 0.25; // Norge, Sverige og Danmark har alle 25 % mva
// Standardforutsetninger for konkurranseprisen. Kan endres på siden.
const STANDARD = { fraktSe: 700, sjo: 30, havn: 350, margin: 3 };
const LAGRING = 'snovill-pellets-forutsetninger';
const VALUTAER = ['EUR', 'SEK', 'DKK', 'USD'];

let data = null;
let kurs = null; // { k: { valuta: { nok, dato } }, kilde }

async function hent(navn) {
  const r = await fetch(`data/${navn}.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${navn}.json: ${r.status}`);
  return r.json();
}

// Norges Bank: siste kurs, i CSV med koder. Kolonne 2 = valuta, 5 = dato, 6 = verdi, 9 = enhet (2 = per 100).
async function hentKurs() {
  try {
    const url = `https://data.norges-bank.no/api/data/EXR/B.${VALUTAER.join('+')}.NOK.SP?lastNObservations=1&format=csv-:-comma-false-flat`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const k = { NOK: { nok: 1, dato: null } };
    for (const linje of (await r.text()).trim().split('\n')) {
      const c = linje.split(',');
      const v = +c[6] / 10 ** (+c[9] || 0);
      if (VALUTAER.includes(c[2]) && v > 0) k[c[2]] = { nok: v, dato: c[5] };
    }
    if (VALUTAER.every((v) => k[v])) return { k, kilde: 'Norges Bank, hentet nå' };
  } catch (e) { /* bruker lagrede kurser */ }
  const k = {};
  for (const r of await hent('kurser')) k[r.valuta] = { nok: +r.nok, dato: r.dato };
  return { k, kilde: 'lagrede kurser fra Norges Bank' };
}

const tilNok = (pris, valuta) => (kurs.k[valuta] ? +pris * kurs.k[valuta].nok : NaN);
const nokRad = (r) => ({ ...r, nok_t: tilNok(r.pris, r.valuta) });

function sisteBolig(priser) {
  const ut = [];
  for (const [land, rader] of d3.group(priser.filter((r) => r.segment === 'bolig'), (r) => r.land)) {
    const maks = d3.max(rader, (r) => r.dato);
    const s = rader.filter((r) => r.dato === maks).map(nokRad);
    ut.push({ land, dato: maks, valuta: s[0].valuta, pris: d3.mean(s, (r) => +r.pris), nok_t: d3.mean(s, (r) => r.nok_t) });
  }
  return ut.sort((a, b) => b.nok_t - a.nok_t);
}

function baltikum(priser) {
  const s = priser.filter((r) => r.serie === 'Baltikum fob').sort((a, b) => d3.ascending(a.dato, b.dato)).map(nokRad);
  if (!s.length) return null;
  const siste = s.at(-1), forrige = s.length > 1 ? s.at(-2) : null;
  return { dato: siste.dato, eur: +siste.pris, nok: siste.nok_t, endring: forrige ? (siste.pris / forrige.pris - 1) * 100 : null };
}

// ---------- Forutsetninger (lagres i nettleseren) ----------
function lesForutsetninger() {
  try { return { ...STANDARD, ...JSON.parse(localStorage.getItem(LAGRING) || '{}') }; } catch (e) { return { ...STANDARD }; }
}
function lagreForutsetninger(f) { try { localStorage.setItem(LAGRING, JSON.stringify(f)); } catch (e) { /* ikke viktig */ } }
const FELT = { fraktSe: 'f-frakt-se', sjo: 'f-sjo', havn: 'f-havn', margin: 'f-margin' };
const EGNE = ['bulk', 'sekk', 'ind'];

// ---------- Konkurransepris for Hallingdal Trepellets ----------
function konkurransepris(f) {
  const b = sisteBolig(data.priser);
  const se = b.find((r) => r.land === 'Sverige'), no = b.find((r) => r.land === 'Norge');
  const balt = baltikum(data.priser);
  const under = 1 - f.margin / 100;
  const ut = {};
  if (se) {
    const eksMva = se.nok_t / (1 + MVA);
    const levert = eksMva + f.fraktSe;
    ut.bulk = { pris: levert * under, linjer: [
      [`Svensk bulk ${n0(se.pris)} SEK inkl. mva (${mnd(se.dato)})`, n0(se.nok_t)],
      ['Minus svensk mva 25 %', `−${n0(se.nok_t - eksMva)}`],
      ['Frakt til Hallingdal', `+${n0(f.fraktSe)}`],
      ['Importpris levert Hallingdal', n0(levert), true],
      [`${n2(f.margin)} % under`, `−${n0(levert - levert * under)}`],
    ] };
  }
  if (no) {
    const eksMva = no.nok_t / (1 + MVA);
    ut.sekk = { pris: eksMva * under, linjer: [
      [`Norsk sekkepris inkl. mva (${mnd(no.dato)})`, n0(no.nok_t)],
      ['Minus mva 25 %', `−${n0(no.nok_t - eksMva)}`],
      ['Konkurrentens pris ekskl. mva', n0(eksMva), true],
      [`${n2(f.margin)} % under`, `−${n0(eksMva - eksMva * under)}`],
    ] };
  }
  if (balt) {
    const sjo = f.sjo * kurs.k.EUR.nok;
    const levert = balt.nok + sjo + f.havn;
    ut.ind = { pris: levert * under, linjer: [
      [`Fob Baltikum ${n2(balt.eur)} €/t (${dato(balt.dato)})`, n0(balt.nok)],
      [`Sjøfrakt ${n0(f.sjo)} €/t`, `+${n0(sjo)}`],
      ['Havn, lossing og bil', `+${n0(f.havn)}`],
      ['Importpris levert Hallingdal', n0(levert), true],
      [`${n2(f.margin)} % under`, `−${n0(levert - levert * under)}`],
    ] };
  }
  return ut;
}

function tegnHallingdal() {
  const kp = konkurransepris(lesForutsetninger());
  for (const k of EGNE) {
    const r = kp[k];
    $(`hd-${k}-pris`).textContent = r ? n0(r.pris) : '—';
    $(`hd-${k}-mva`).textContent = r ? `${n0(r.pris * (1 + MVA))} kr/t inkl. mva` : 'Mangler markedspris';
    const dl = $(`hd-${k}-regn`); dl.replaceChildren();
    for (const [tekst, verdi, sum] of r ? r.linjer : []) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = tekst; dd.textContent = verdi;
      if (sum) { dt.className = 'sum'; dd.className = 'sum'; }
      dl.append(dt, dd);
    }
    const egen = +$(`egen-${k}`).value, st = $(`hd-${k}-status`);
    st.className = 'status';
    if (!r || !egen) { st.textContent = ''; continue; }
    const diff = egen - r.pris;
    if (diff <= 0) { st.textContent = `Konkurransedyktig: ${n0(-diff)} kr/t under taket`; st.classList.add('ok'); }
    else { st.textContent = `${n0(diff)} kr/t for høyt (${n2(Math.round((diff / r.pris) * 1000) / 10)} % over)`; st.classList.add('over'); }
  }
}

function koblePaaForutsetninger() {
  const f = lesForutsetninger();
  for (const [k, id] of Object.entries(FELT)) {
    const el = $(id); el.value = f[k];
    el.addEventListener('input', () => {
      const ny = lesForutsetninger(); const v = parseFloat(el.value);
      if (Number.isFinite(v) && v >= 0) { ny[k] = v; lagreForutsetninger(ny); tegnHallingdal(); }
    });
  }
  for (const k of EGNE) {
    const el = $(`egen-${k}`);
    try { el.value = localStorage.getItem(`${LAGRING}-egen-${k}`) || ''; } catch (e) { /* tomt */ }
    el.addEventListener('input', () => { try { localStorage.setItem(`${LAGRING}-egen-${k}`, el.value); } catch (e) { /* tomt */ } tegnHallingdal(); });
  }
  $('f-nullstill').addEventListener('click', () => {
    try { localStorage.removeItem(LAGRING); } catch (e) { /* tomt */ }
    for (const [k, id] of Object.entries(FELT)) $(id).value = STANDARD[k];
    tegnHallingdal();
  });
}

// ---------- Tekst og nøkkeltall ----------
function tips(el) {
  const t = document.createElement('div'); t.className = 'tips'; t.hidden = true; el.appendChild(t);
  return {
    vis(ev, tittel, linjer) {
      t.replaceChildren(Object.assign(document.createElement('b'), { textContent: tittel }));
      linjer.forEach((l) => t.appendChild(Object.assign(document.createElement('div'), { textContent: l })));
      t.hidden = false;
      const r = el.getBoundingClientRect();
      let x = ev.clientX - r.left + 12;
      if (x + t.offsetWidth > el.clientWidth) x = Math.max(0, ev.clientX - r.left - t.offsetWidth - 12);
      t.style.left = `${x}px`; t.style.top = `${ev.clientY - r.top + 12}px`;
    },
    skjul() { t.hidden = true; },
  };
}

function tekst() {
  const b = baltikum(data.priser), bolig = sisteBolig(data.priser);
  const sk = bolig.filter((r) => ['Sverige', 'Danmark', 'Norge'].includes(r.land));
  const endr = b?.endring == null ? 'uten tidligere notering' : `${b.endring >= 0 ? 'opp' : 'ned'} ${n2(Math.abs(Math.round(b.endring * 10) / 10))} %`;
  $('ingress').textContent = b && sk.length
    ? `Industripellets fra Baltikum ble sist notert til ${n0(b.nok)} kr/t, ${endr} fra forrige notering. Av de skandinaviske landene er pellets til boliger dyrest i ${sk[0].land} (${n0(sk[0].nok_t)} kr/t) og billigst i ${sk.at(-1).land} (${n0(sk.at(-1).nok_t)} kr/t).`
    : 'Ingen prisnoteringer ennå.';
  $('sist').textContent = `Siste markedssignal: ${dato(d3.max(data.signaler, (r) => r.dato))}.`;
  for (const [k, land] of [['se', 'Sverige'], ['dk', 'Danmark'], ['no', 'Norge']]) {
    const r = bolig.find((x) => x.land === land);
    $(`k-${k}`).textContent = r ? n0(r.nok_t) : '—';
    $(`k-${k}-x`).textContent = r ? `${r.valuta === 'NOK' ? 'Inkl. mva' : `${n0(r.pris)} ${r.valuta}/t inkl. mva`} · ${mnd(r.dato)}` : '';
  }
  $('k-balt').textContent = b ? n0(b.nok) : '—';
  $('k-balt-x').textContent = b ? `${n2(b.eur)} €/t · ${dato(b.dato)}` : '';
  const kd = d3.max(VALUTAER, (v) => kurs.k[v].dato);
  $('kurs').textContent = `Kurs: 1 € = ${n4(kurs.k.EUR.nok)} kr, 1 SEK = ${n4(kurs.k.SEK.nok)} kr, 1 DKK = ${n4(kurs.k.DKK.nok)} kr, 1 USD = ${n4(kurs.k.USD.nok)} kr (${kurs.kilde}${kd ? `, ${dato(kd)}` : ''}).`;
}

// ---------- Grafer ----------
function grafBolig() {
  const el = $('g-bolig'); el.replaceChildren();
  const rader = sisteBolig(data.priser), W = el.clientWidth || 400, rh = 38, m = { t: 4, r: 64, b: 4, l: 72 };
  const H = m.t + m.b + rader.length * rh;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Søylediagram: pris på pellets til bolig per land i kroner per tonn');
  const x = d3.scaleLinear().domain([0, d3.max(rader, (r) => r.nok_t) || 1]).range([m.l, W - m.r]);
  const y = d3.scaleBand().domain(rader.map((r) => r.land)).range([m.t, H - m.b]).padding(0.3);
  const tp = tips(el);
  const g = svg.selectAll('g.r').data(rader).join('g');
  g.append('text').attr('x', m.l - 8).attr('y', (r) => y(r.land) + y.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text((r) => r.land);
  g.append('rect').attr('x', m.l).attr('y', (r) => y(r.land)).attr('height', y.bandwidth()).attr('rx', 3)
    .attr('width', (r) => Math.max(0, x(r.nok_t) - m.l))
    .style('fill', (r) => (r.land === 'Tyskland' ? 'var(--nøytral)' : 'var(--c0)'))
    .on('pointermove', (ev, r) => tp.vis(ev, r.land, [`${n0(r.nok_t)} kr/t inkl. mva`, r.valuta !== 'NOK' ? `${n0(r.pris)} ${r.valuta}/t` : '', `Notert ${mnd(r.dato)}`].filter(Boolean)))
    .on('pointerleave', () => tp.skjul());
  g.append('text').attr('class', 'verdi').attr('x', (r) => x(r.nok_t) + 6).attr('y', (r) => y(r.land) + y.bandwidth() / 2).attr('dy', '0.35em').text((r) => n0(r.nok_t));
}

function grafIndustri() {
  const el = $('g-ind'); el.replaceChildren();
  const rader = data.priser.filter((r) => r.segment === 'industri').map(nokRad).map((r) => ({ ...r, t: parse(r.dato), v: r.nok_t })).filter((r) => r.t && Number.isFinite(r.v));
  const navn = [...new Set(rader.map((r) => r.serie))];
  $('f-ind').replaceChildren(...navn.map((s, i) => {
    const sp = document.createElement('span'); const ic = document.createElement('i'); ic.style.background = farge(i);
    sp.append(ic, s); return sp;
  }));
  const W = el.clientWidth || 400, H = 240, m = { t: 16, r: 52, b: 26, l: 48 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Linjediagram: industripellets i kroner per tonn over tid');
  const x = d3.scaleUtc().domain(d3.extent(rader, (r) => r.t)).range([m.l, W - m.r]);
  const lo = d3.min(rader, (r) => r.v), hi = d3.max(rader, (r) => r.v);
  const y = d3.scaleLinear().domain([Math.floor((lo - 200) / 200) * 200, Math.ceil((hi + 200) / 200) * 200]).range([H - m.b, m.t]);
  svg.append('g').attr('class', 'rutenett').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(n0)).call((g) => g.select('.domain').remove());
  svg.append('g').attr('class', 'akse').attr('transform', `translate(0,${H - m.b})`)
    .call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(W / 110))).tickFormat((t) => `${MND[t.getUTCMonth()]} ${String(t.getUTCFullYear()).slice(2)}`));
  const tp = tips(el), linje = d3.line().x((r) => x(r.t)).y((r) => y(r.v)), ender = [];
  for (const [s, pts] of d3.groups(rader, (r) => r.serie)) {
    const c = farge(navn.indexOf(s));
    pts.sort((a, b) => a.t - b.t);
    svg.append('path').datum(pts).attr('d', linje).style('fill', 'none').style('stroke', c).style('stroke-width', 2)
      .style('stroke-dasharray', navn.indexOf(s) === 2 ? '6 4' : null); // stiplet, så linjer oppå hverandre synes
    svg.selectAll(null).data(pts).join('circle').attr('cx', (r) => x(r.t)).attr('cy', (r) => y(r.v)).attr('r', 4.5).style('fill', c)
      .on('pointermove', (ev, r) => tp.vis(ev, r.serie, [`${n0(r.v)} kr/t`, `${n2(+r.pris)} ${r.valuta}/t`, dato(r.dato)]))
      .on('pointerleave', () => tp.skjul());
    const sist = pts.at(-1);
    ender.push({ x: x(sist.t) + 7, y: y(sist.v), t: n0(sist.v) });
  }
  ender.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ender.length; i++) {
    if (Math.abs(ender[i - 1].x - ender[i].x) < 40 && ender[i].y - ender[i - 1].y < 14) ender[i].y = ender[i - 1].y + 14;
  }
  ender.forEach((e) => svg.append('text').attr('class', 'verdi').attr('x', e.x).attr('y', e.y).attr('dy', '0.35em').text(e.t));
}

function grafMarked() {
  const el = $('g-marked'); el.replaceChildren();
  const nøkler = [['forbruk_kt', 'Forbruk'], ['produksjon_kt', 'Produksjon'], ['import_kt', 'Import']];
  $('f-marked').replaceChildren(...nøkler.map(([, lab], i) => {
    const sp = document.createElement('span'); const ic = document.createElement('i'); ic.style.background = farge(i);
    sp.append(ic, lab); return sp;
  }));
  const rader = data.marked, W = el.clientWidth || 400, gh = 84, m = { t: 4, r: 52, b: 4, l: 72 };
  const H = m.t + m.b + rader.length * gh;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Søylediagram: forbruk, produksjon og import av pellets per land i tusen tonn');
  const x = d3.scaleLinear().domain([0, d3.max(rader, (r) => d3.max(nøkler, ([k]) => +r[k])) || 1]).range([m.l, W - m.r]);
  const y0 = d3.scaleBand().domain(rader.map((r) => r.land)).range([m.t, H - m.b]).padding(0.15);
  const y1 = d3.scaleBand().domain(nøkler.map((k) => k[0])).range([0, y0.bandwidth()]).padding(0.12);
  const tp = tips(el);
  for (const r of rader) {
    const g = svg.append('g').attr('transform', `translate(0,${y0(r.land)})`);
    g.append('text').attr('x', m.l - 8).attr('y', y0.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(r.land);
    nøkler.forEach(([k, lab], i) => {
      const v = +r[k];
      g.append('rect').attr('x', m.l).attr('y', y1(k)).attr('height', y1.bandwidth()).attr('rx', 2).attr('width', Math.max(0, x(v) - m.l)).style('fill', farge(i))
        .on('pointermove', (ev) => tp.vis(ev, `${r.land} · ${lab}`, [`ca. ${n0(v)} tusen tonn per år`, r.kommentar]))
        .on('pointerleave', () => tp.skjul());
      g.append('text').attr('class', 'verdi').attr('x', x(v) + 5).attr('y', y1(k) + y1.bandwidth() / 2).attr('dy', '0.35em').text(n0(v));
    });
  }
}

// ---------- Tabeller ----------
function celle(tr, t, kl) { const td = document.createElement('td'); if (kl) td.className = kl; td.textContent = t; tr.appendChild(td); return td; }
function lenke(tr, t, url) {
  const td = document.createElement('td'), u = trygg(url);
  if (u) td.appendChild(Object.assign(document.createElement('a'), { href: u, target: '_blank', rel: 'noopener', textContent: t }));
  else td.textContent = t;
  tr.appendChild(td);
}

function tabeller() {
  const ord = { opp: 'Opp', ned: 'Ned', flat: 'Flatt' };
  $('t-signaler').replaceChildren(...[...data.signaler].sort((a, b) => d3.descending(a.dato, b.dato)).map((r) => {
    const tr = document.createElement('tr');
    celle(tr, dato(r.dato)); celle(tr, r.land);
    const td = document.createElement('td');
    td.appendChild(Object.assign(document.createElement('span'), { className: `pille ${ord[r.retning] ? r.retning : 'flat'}`, textContent: ord[r.retning] || r.retning }));
    tr.appendChild(td);
    celle(tr, r.tekst); lenke(tr, r.kilde, r.url);
    return tr;
  }));
  $('t-priser').replaceChildren(...[...data.priser].sort((a, b) => d3.descending(a.dato, b.dato)).map(nokRad).map((r) => {
    const tr = document.createElement('tr');
    celle(tr, dato(r.dato)); celle(tr, r.land); celle(tr, r.segment);
    celle(tr, n2(+r.pris), 'tall'); celle(tr, r.valuta); celle(tr, Number.isFinite(r.nok_t) ? n0(r.nok_t) : '—', 'tall'); celle(tr, r.merknad); lenke(tr, r.kilde, r.url);
    return tr;
  }));
}

function grafer() { grafBolig(); grafIndustri(); grafMarked(); }

(async () => {
  try {
    const [priser, signaler, marked, k] = await Promise.all([hent('priser'), hent('signaler'), hent('marked'), hentKurs()]);
    data = { priser, signaler, marked };
    kurs = k;
    tekst(); koblePaaForutsetninger(); tegnHallingdal(); grafer(); tabeller();
    let bredde = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== bredde) { bredde = window.innerWidth; grafer(); } });
  } catch (e) {
    $('ingress').textContent = `Dataene kunne ikke lastes (${e.message}).`;
    $('ingress').classList.add('feil');
  }
})();
