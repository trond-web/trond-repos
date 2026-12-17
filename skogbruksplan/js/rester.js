// Rester etter ajourføring (satellitt eller hogstmaskin). Når et bestand deles etter hogst, blir det ofte liggende
// igjen smale striper og små flekker av det gamle bestandet langs hogstflaten. De er ikke driftsmessig forsvarlige
// som egne bestand, og fordeles slik det er vanlig i praktisk skogbruk:
//   1. Grenser resten mot et bestand med lik skog – samme treslag, bonitet innenfor én klasse (±3), samme hogstklasse
//      og alder innenfor 15 år – legges den dit. Skogen er den samme og skjøttes sammen.
//   2. Ellers legges den til hogstflaten (hogstklasse I a). En smal stripe gammelskog langs en hogstflate blåser
//      gjerne ned og tas normalt sammen med hogsten, og kantsoner registreres som en del av flaten.
//   3. Små flekker (under 1 daa) uten slike naboer legges til naboen med lengst felles grense.
//   4. Større rester uten naboer får stå som eget bestand.
// En rest regnes som levedyktig (beholdes) når den er minst REST.minDaa og i snitt minst REST.minBredde bred
// (2 × areal / omkrets). Flere levedyktige deler av samme bestand blir egne bestand, så ingen bestand blir flerdelte.
// Smale armer som henger fast i en større rest, skilles ut først (krever Turf, T).
// Geometrien regnes med polygon-clipping (PC) og UTM-koordinater. Ingen DOM – kan testes i Node.
import { mpTilUtm, arealUtm } from './sporlogg.js';
import { nyId as lagId, hogstklasseFor } from './model.js';
import { nyttNr } from './del.js';

export const REST = { minDaa: 3, minBredde: 25, smaaDaa: 1, minFelles: 5, bonitet: 3, alder: 15, armDaa: 0.25 };

const kopi = (x) => JSON.parse(JSON.stringify(x));
const komma = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const HK = ['', 'I', 'II', 'III', 'IV', 'V'];
const polys = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
const geo = (mp) => (mp.length === 1 ? { type: 'Polygon', coordinates: mp[0] } : { type: 'MultiPolygon', coordinates: mp });
const omkrets = (mpUtm) => mpUtm.reduce((s, p) => s + p.reduce((t, ring) => { let l = 0; for (let k = 1; k < ring.length; k++) l += Math.hypot(ring[k][0] - ring[k - 1][0], ring[k][1] - ring[k - 1][1]); return t + l; }, 0), 0);
const maal = (mp) => { const u = mpTilUtm(geo(mp)); return { m2: arealUtm(u), omkrets: omkrets(u) }; };
const bbox = (mp) => { let a = [Infinity, Infinity, -Infinity, -Infinity]; for (const p of mp) for (const [x, y] of p[0]) a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; return a; };
const naer = (a, b, m = 0.0002) => a[0] <= b[2] + m && b[0] <= a[2] + m && a[1] <= b[3] + m && b[1] <= a[3] + m;

// Lik skog: samme treslag, bonitet innenfor én klasse (±3), alder innenfor 15 år, og høyst én hogstklasse forskjell
// (bestand på hver side av en klassegrense kan være like gamle). Ukjente verdier teller ikke mot.
const hkAv = (b) => { try { return hogstklasseFor(b); } catch { return b.hogstklasse ?? null; } };
export function likSkog(a, b, o = REST) {
  if (!a || !b || a.treslag !== b.treslag) return false;
  if (a.bonitet != null && b.bonitet != null && Math.abs(a.bonitet - b.bonitet) > o.bonitet) return false;
  const ha = hkAv(a); const hb = hkAv(b);
  if (ha && hb && Math.abs(ha - hb) > 1) return false;
  if (a.alder != null && b.alder != null && Math.abs(a.alder - b.alder) > o.alder) return false;
  return true;
}

// Felles grense i meter: (omkrets A + omkrets B − omkrets A∪B) / 2.
function fellesGrense(PC, a, b) {
  try { const u = PC.union(a, b); if (u.length >= a.length + b.length) return 0; return Math.max(0, (maal(a).omkrets + maal(b).omkrets - maal(u).omkrets) / 2); } catch { return 0; }
}

// Fordeler restene etter delingene i en ajourføring (post.deling = [{ fra, hogd: [id], rest: [id] }]). Endrer S og
// posten (for, nye og logg), så angre virker som før. Gir antall rester som er flyttet.
// Smale armer (under minBredde) skilles fra resten med Turf: bufferen inn og ut igjen («åpning») gir kjernen, og det
// som faller bort, er armene. Bare armer på minst armDaa (0,25 daa) regnes; hjørner som rundes av, blir med kjernen.
// Erstatter punktene i ringen som ikke ligger på bestandsgrensen (buen fra bufferen), med rette linjer.
function rettKutt(ring, mp) {
  const kx = 111320 * Math.cos((ring[0][1] * Math.PI) / 180); const ky = 110540;
  const kanter = mp.flatMap((p) => p.flatMap((r) => r.slice(1).map((b, i) => [r[i], b])));
  const avstand = ([x, y]) => { let m = Infinity; for (const [a, b] of kanter) { const ax = (a[0] - x) * kx; const ay = (a[1] - y) * ky; const bx = (b[0] - x) * kx; const by = (b[1] - y) * ky; const dx = bx - ax; const dy = by - ay; const L = dx * dx + dy * dy; const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0; m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy)); } return m; };
  const pkt = ring.slice(0, -1); const paa = pkt.map((q) => avstand(q) < 0.5);
  if (paa.every(Boolean) || !paa.some(Boolean)) return null;
  const ut = pkt.filter((_, i) => paa[i]);
  return ut.length >= 3 ? [...ut, ut[0]] : null;
}

function delIArmer(PC, T, mp, o) {
  if (!T) return [mp];
  let aapen; try { aapen = T.buffer(T.buffer({ type: 'Feature', properties: {}, geometry: geo(mp) }, -o.minBredde / 2, { units: 'meters' }), o.minBredde / 2, { units: 'meters' }); } catch { return [mp]; }
  if (!aapen?.geometry) return [mp];
  try {
    // Buen der armen møter resten, forenkles (ca. 5–9 m), så grensen ikke blir en sirkelbue.
    // Buen der armen møter resten (fra bufferen), erstattes med en rett linje mellom punktene der buen treffer
    // bestandsgrensen, så grensen ikke blir en sirkelbue.
    const forenklet = (p) => { try { const r = rettKutt(p[0], mp); if (!r) return p; const k = PC.intersection(mp, [[r]]); return k.length === 1 ? k[0] : p; } catch { return p; } };
    const armer = PC.difference(mp, polys(aapen.geometry)).filter((p) => maal([p]).m2 / 1000 >= o.armDaa).map(forenklet);
    if (!armer.length) return [mp];
    let kjerne = PC.difference(mp, armer); let ut = armer;
    // Smuler etter forenklingen (under 100 m²) følger armene.
    const smuler = kjerne.filter((p) => maal([p]).m2 < 100); kjerne = kjerne.filter((p) => !smuler.includes(p));
    if (!kjerne.length) return [mp];
    if (smuler.length) ut = PC.union(armer, smuler);
    return [...kjerne.map((p) => [p]), ...ut.map((p) => [p])];
  } catch { return [mp]; }
}

// Armer av et bestand der skogen står (hogd andel under halvparten), når hele bestandet er oppdatert etter hogst.
// Gir { kjerne (geometri), armer (polygon-clipping) } eller null.
// Armene tas fra bestandsgrensen (ikke fra satellittrutene), og buen der armen møter resten, forenkles (ca. 3 m).
export function staendeArmer(PC, T, geometri, hogd, o = REST) {
  if (!PC || !T || !geometri || !hogd) return null;
  const mp = polys(geometri); const h = polys(hogd);
  const deler = mp.flatMap((p) => delIArmer(PC, T, [p], o).slice(1)); // første del er kjernen
  const armer = [];
  for (const [arm] of deler) {
    const a = arm; // allerede forenklet i delIArmer
    const m2 = maal([a]).m2; if (m2 / 1000 < o.armDaa) continue;
    let hogdM2 = 0; try { const x = PC.intersection([a], h); hogdM2 = x.length ? maal(x).m2 : 0; } catch { continue; }
    if (hogdM2 / m2 < 0.5) armer.push(a);
  }
  if (!armer.length) return null;
  // Bestandet uten armene. Smuler som blir igjen etter forenklingen (under 0,1 daa), følger armen de grenser mot.
  let kjerne; let ut = armer;
  try { kjerne = PC.difference(mp, armer); } catch { return null; }
  const smuler = kjerne.filter((p) => maal([p]).m2 < 100); kjerne = kjerne.filter((p) => !smuler.includes(p));
  if (!kjerne.length) return null;
  if (smuler.length) { try { ut = PC.union(armer, smuler); } catch { /* behold armene */ } }
  return { kjerne: geo(kjerne), armer: ut };
}

export function ryddRester(S, post, PC, { nyId = lagId, o = REST, T = null } = {}) {
  if (!PC || !post?.deling?.length) return 0;
  const finn = (id) => S.bestand.find((x) => x.id === id);
  const husk = (b) => { if (!post.nye.includes(b.id) && !post.for.some((x) => x.id === b.id)) post.for.push(kopi(b)); };
  const fjern = (b) => { S.bestand = S.bestand.filter((x) => x !== b); post.nye = post.nye.filter((id) => id !== b.id); };
  let flyttet = 0;
  for (const d of post.deling) {
    const hogd = d.hogd.map(finn).filter(Boolean); if (!hogd.length) continue;
    const hogdIds = new Set(hogd.map((x) => x.id));
    for (const c of d.rest.map(finn).filter(Boolean)) {
      const biter = polys(c.geometri).flatMap((p) => delIArmer(PC, T, [p], o)).map((mp) => mp[0]).map((p) => { const m = maal([p]); return { mp: [p], daa: m.m2 / 1000, bredde: m.omkrets ? (2 * m.m2) / m.omkrets : 0 }; });
      if (!biter.length) continue;
      // Når hele bestandet er oppdatert, er ingen rest et eget bestand på forhånd – alt fordeles om det kan.
      const lev = (x) => !d.hele && x.daa >= o.minDaa && x.bredde >= o.minBredde;
      const beholdt = biter.filter(lev).sort((x, y) => y.daa - x.daa);
      const svake = biter.filter((x) => !lev(x)).sort((x, y) => x.daa - y.daa);
      const igjen = []; let flyttetHer = 0;
      for (const bit of svake) {
        const bb = bbox(bit.mp);
        const naboer = S.bestand.filter((n) => n !== c && n.geometri && naer(bb, bbox(polys(n.geometri))))
          .map((n) => ({ n, m: fellesGrense(PC, bit.mp, polys(n.geometri)) })).filter((x) => x.m >= o.minFelles).sort((x, y) => y.m - x.m);
        let valg = naboer.find((x) => !hogdIds.has(x.n.id) && likSkog(c, x.n, o)); let grunn = 'lik skog';
        if (!valg) { valg = naboer.find((x) => hogdIds.has(x.n.id)); grunn = 'hogstflaten'; }
        // Små flekker: blir med resten av bestandet når de henger fast i den, ellers til naboen med lengst felles grense.
        if (!valg && bit.daa < o.smaaDaa && !biter.some((x) => x !== bit && fellesGrense(PC, bit.mp, x.mp) >= o.minFelles)) { valg = naboer[0]; grunn = 'naboen'; }
        if (!valg) { igjen.push(bit); continue; }
        const n = valg.n; husk(n); const stille = d.hele && n.id === d.fra; // tilbake i bestandet som ble oppdatert
        let u; try { u = PC.union(polys(n.geometri), bit.mp); } catch { igjen.push(bit); continue; }
        n.geometri = geo(u); n.areal = Math.round((maal(u).m2 / 1000) * 100) / 100;
        const hva = `${bit.bredde < o.minBredde ? 'smal stripe' : 'liten flekk'} på ${komma(bit.daa)} daa av bestand ${c.nr}${c.hogstklasse ? ` (HK ${HK[c.hogstklasse]})` : ''}`;
        if (!stille) n.merknad = [n.merknad, grunn === 'hogstflaten' ? `Rest etter hogsten (${hva}) er lagt til hogstflaten – kontroller gjenstående trær` : `Rest etter hogsten (${hva}) er lagt til – ${grunn}`].filter(Boolean).join(' · ');
        if (!stille) post.logg.push(`${hva[0].toUpperCase()}${hva.slice(1)} er lagt til bestand ${n.nr} (${grunn}).`);
        flyttet++; flyttetHer++;
      }
      // Det som er igjen av bestandet (deler som henger sammen, slås sammen igjen): største del beholder bestandet,
      // andre deler blir egne bestand.
      if (!beholdt.length && !igjen.length) { if (!c.midlertidigRest) post.logg.push(`Bestand ${c.nr} er borte – hele resten er fordelt på nabobestandene.`); fjern(c); continue; }
      if (c.midlertidigRest) { const fra = c.nr; delete c.midlertidigRest; c.nr = nyttNr(fra, S.bestand.map((x) => x.nr)); post.logg.push(`Skog som står igjen etter hogsten i bestand ${fra}, er nytt bestand ${c.nr}.`); }
      let samlet; try { samlet = PC.union(...[...beholdt, ...igjen].map((x) => x.mp)); } catch { samlet = [...beholdt, ...igjen].map((x) => x.mp[0]); }
      const rest = samlet.map((p) => ({ mp: [p], daa: maal([p]).m2 / 1000 })).sort((x, y) => y.daa - x.daa);
      if (!flyttetHer && rest.length === 1 && polys(c.geometri).length === 1) continue; // uendret
      husk(c); c.geometri = geo(rest[0].mp); c.areal = Math.round(rest[0].daa * 100) / 100;
      for (const bit of rest.slice(1)) {
        const nb = { ...kopi(c), id: nyId('b'), nr: nyttNr(c.nr, S.bestand.map((x) => x.nr)), geometri: geo(bit.mp), areal: Math.round(bit.daa * 100) / 100, tiltak: (c.tiltak || []).map((t) => ({ ...kopi(t), id: nyId('t') })) };
        delete nb.oppdragId; delete nb.trehoyde; delete nb.laserhoyde;
        S.bestand.push(nb); post.nye.push(nb.id);
        post.logg.push(`Del av bestand ${c.nr} som ligger for seg selv (${komma(bit.daa)} daa), er nytt bestand ${nb.nr}.`);
      }
    }
  }
  return flyttet;
}

// Like bestand som grenser mot hverandre, slås sammen etter ajourføringen. Ofte blir to nye hogstflater (fra samme eller
// to funn, eller fra hogstmaskin) liggende inntil hverandre med de samme verdiene. Like verdier: samme treslag, bonitet,
// hogstklasse, tetthetsklasse og miljøfigur, alder innenfor 1 år, og volum, treantall og høyde innenfor 5 % (eller
// tomme begge steder). Felles grense minst LIKE.minFelles. Bestandet som fantes fra før (eller har lavest nummer),
// beholdes. Endrer S og posten (for, nye og logg), så angre virker. Gir antall sammenslåinger.
export const LIKE = { minFelles: 5, alder: 1, andel: 0.05 };
const naerTall = (a, b, o) => (a == null || a === '' ? b == null || b === '' : b != null && b !== '' && Math.abs(a - b) <= Math.max(o.andel * Math.max(Math.abs(a), Math.abs(b)), 0.5));
export function likeVerdier(a, b, o = LIKE) {
  if (!a || !b || a.treslag !== b.treslag || (a.bonitet ?? null) !== (b.bonitet ?? null)) return false;
  if (hkAv(a) !== hkAv(b) || (a.tetthetsklasse || null) !== (b.tetthetsklasse || null) || !!a.miljo !== !!b.miljo) return false;
  if ((a.alder == null) !== (b.alder == null) || (a.alder != null && Math.abs(a.alder - b.alder) > o.alder)) return false;
  return naerTall(a.volumDaa, b.volumDaa, o) && naerTall(a.treantall, b.treantall, o) && naerTall(a.hoyde, b.hoyde, o);
}
const nrTall = (nr) => String(nr).split(/\D+/).filter(Boolean).map(Number);
const lavereNr = (a, b) => { const x = nrTall(a.nr); const y = nrTall(b.nr); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] ?? -1) !== (y[i] ?? -1)) return (x[i] ?? -1) < (y[i] ?? -1); } return String(a.nr) <= String(b.nr); };
export function slaaSammenLike(S, post, PC, { o = LIKE, ider = [] } = {}) {
  if (!PC || !post) return 0;
  const husk = (b) => { if (!post.nye.includes(b.id) && !post.for.some((x) => x.id === b.id)) post.for.push(kopi(b)); };
  const berort = () => new Set([...ider, ...post.nye, ...post.for.map((x) => x.id)]);
  let antall = 0;
  for (let runde = 0; runde < 20; runde++) {
    let funnet = false;
    for (const a of S.bestand.filter((x) => berort().has(x.id) && x.geometri)) {
      const pa = polys(a.geometri); const bb = bbox(pa);
      const n = S.bestand.filter((x) => x !== a && x.geometri && naer(bb, bbox(polys(x.geometri))) && likeVerdier(a, x, o))
        .map((x) => ({ x, m: fellesGrense(PC, pa, polys(x.geometri)) })).filter((x) => x.m >= o.minFelles).sort((p, q) => q.m - p.m)[0]?.x;
      if (!n) continue;
      let u; try { u = PC.union(pa, polys(n.geometri)); } catch { continue; }
      if (u.length !== 1) continue;
      // Behold bestandet som fantes fra før, ellers det med lavest nummer.
      const aNy = post.nye.includes(a.id); const nNy = post.nye.includes(n.id);
      const [behold, borte] = aNy !== nNy ? (aNy ? [n, a] : [a, n]) : lavereNr(a, n) ? [a, n] : [n, a];
      husk(behold); husk(borte);
      behold.geometri = geo(u); behold.areal = Math.round((maal(u).m2 / 1000) * 100) / 100;
      const ider = new Set((behold.tiltak || []).map((t) => `${t.type}|${t.aar}|${t.status}`));
      behold.tiltak = [...(behold.tiltak || []), ...(borte.tiltak || []).filter((t) => !ider.has(`${t.type}|${t.aar}|${t.status}`))];
      if (borte.hogsthistorikk?.length) behold.hogsthistorikk = [...(behold.hogsthistorikk || []), ...borte.hogsthistorikk];
      behold.merknad = [behold.merknad, `Bestand ${borte.nr} med like verdier er slått sammen med bestandet`].filter(Boolean).join(' · ');
      for (const ob of S.oppdrag || []) for (const l of ob.linjer || []) if (l.bestandId === borte.id) l.bestandId = behold.id;
      for (const t of S.tiltaksforslag || []) if (t.bestandId === borte.id) t.bestandId = behold.id;
      S.bestand = S.bestand.filter((x) => x !== borte); post.nye = post.nye.filter((id) => id !== borte.id);
      post.slaattSammen = { ...(post.slaattSammen || {}), [borte.id]: behold.id };
      post.logg.push(`Bestand ${borte.nr} og ${behold.nr} grenser mot hverandre og har like verdier – slått sammen til bestand ${behold.nr} (${komma(behold.areal)} daa).`);
      antall++; funnet = true; break;
    }
    if (!funnet) break;
  }
  return antall;
}

// Planer som ble ajourført før regelen over fantes: like naboer blant bestandene som ajourføringene har laget eller
// endret, slås sammen én gang når planen åpnes. Blir en egen ajourføring i historikken, så den kan angres.
export function ryddLikeNaboer(S, PC, { dato = new Date().toISOString().slice(0, 10), id } = {}) {
  if (!PC || S.likeNaboerRyddet || !(S.ajourforinger || []).length) return null;
  S.likeNaboerRyddet = true;
  const ider = new Set(S.ajourforinger.flatMap((p) => [...(p.nye || []), ...(p.for || []).map((b) => b.id)]));
  const post = { id: id || `aj${Date.now().toString(36)}l`, dato, kilde: 'Sammenslåing av like naboer', oppdragId: null, logg: [], for: [], nye: [], m3: null };
  if (!slaaSammenLike(S, post, PC, { ider: [...ider] })) return null;
  S.ajourforinger.push(post);
  return post;
}

