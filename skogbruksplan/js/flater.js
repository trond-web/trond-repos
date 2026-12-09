// Hogstflater over tid: hvilke bestand er åpne (hogd, eller ungskog under 2 m) hvert år, hvor store de sammenhengende
// flatene blir, og en planlegger som legger hogstene slik at ingen flate blir større enn grensa i markaforskriften
// (30 eller 50 daa). Innenfor grensa velges rekkefølgen etter hva utsettelse koster skogeieren (nåverdi), og
// naboflater slås sammen til én drift når sparte flyttekostnader er større enn tapet ved å hogge tidligere.
// Ingen DOM – kan testes i Node.
import { avstand } from './pefc.js';
import { startTilstand, hogstklasseFor, STANDARD_INNSTILLINGER, framskriv } from './model.js';
import { aarTil2m, MARKAFORSKRIFT } from './markaforskrift.js';

// ---------- naboer ----------
// Bestand som grenser mot hverandre (eller ligger nærmere enn toleransen, standard 5 m). Map id → Set(id).
let grafCache = null; // { geom: [geometri …], graf } – gjenbrukes så lenge de samme geometriobjektene er med
export function naboGraf(bestand, { toleranse = 5 } = {}) {
  const geom = bestand.map((b) => b.geometri);
  if (grafCache && grafCache.toleranse === toleranse && grafCache.geom.length === geom.length && grafCache.geom.every((g, i) => g === geom[i]) && grafCache.ider === bestand.map((b) => b.id).join(',')) return grafCache.graf;
  const graf = new Map(bestand.map((b) => [b.id, new Set()]));
  for (let i = 0; i < bestand.length; i++) {
    const a = bestand[i]; if (!a.geometri) continue;
    for (let j = i + 1; j < bestand.length; j++) {
      const b = bestand[j]; if (!b.geometri) continue;
      if (avstand(a.geometri, b.geometri, toleranse) <= toleranse) { graf.get(a.id).add(b.id); graf.get(b.id).add(a.id); }
    }
  }
  grafCache = { toleranse, geom, ider: bestand.map((b) => b.id).join(','), graf };
  return graf;
}

// ---------- åpne arealer ----------
// Hendelse: { id, fra, til (første år den ikke lenger er åpen), daa, kilde }.
const hoydeReg = (b) => ((b.treslag || 'G') === 'L' ? b.ungskog?.hoydeLauv : b.ungskog?.hoydeBar) ?? b.hoyde ?? null;

// Bestand som er åpne i dag: hogstklasse I eller ung skog under 2 m (målt høyde går foran alder), og nylig hogd
// (utført sluttavvirkning) der dataene ennå ikke er oppdatert.
export function aapneNaa(S, { iAar = new Date().getFullYear(), inn = { ...STANDARD_INNSTILLINGER, ...S.innstillinger } } = {}) {
  const ut = [];
  for (const b of S.bestand || []) {
    const s = startTilstand(b); const L = aarTil2m(s.h40, b.treslag);
    const h = hoydeReg(b);
    let rest = 0;
    if (h != null && s.alder < 25) rest = h >= MARKAFORSKRIFT.ungskogHoyde ? 0 : Math.max(1, Math.ceil(((2 - h) / 2) * L));
    else if (hogstklasseFor(b, inn) === 1 || s.alder < L) rest = Math.max(1, L - Math.round(s.alder));
    const hogd = (b.tiltak || []).filter((t) => t.status === 'utfort' && t.type === 'sluttavvirkning').sort((a, c) => (c.aar || 0) - (a.aar || 0))[0];
    if (!rest && hogd && hogd.aar > iAar - L && s.alder >= L) rest = hogd.aar + L - iAar;
    if (rest > 0) ut.push({ id: b.id, fra: iAar - 1, til: iAar + rest, daa: b.areal || 0, kilde: 'naa' });
  }
  return ut;
}
// Planlagte sluttavvirkninger i planen (ikke utført) som hendelser. Lukket hogst teller ikke (markaforskriften § 3).
export function planlagteFlater(S, { iAar = new Date().getFullYear(), filter = () => true } = {}) {
  const ut = [];
  for (const b of S.bestand || []) {
    const s = startTilstand(b); const L = aarTil2m(s.h40, b.treslag);
    for (const t of b.tiltak || []) {
      if (t.type !== 'sluttavvirkning' || t.status === 'utfort' || !(t.aar >= iAar) || !filter(t, b)) continue;
      ut.push({ id: b.id, fra: t.aar, til: t.aar + L, daa: t.arealDaa ?? b.areal ?? 0, kilde: 'plan', tiltak: t.id, egen: t.kilde !== 'motor' });
    }
  }
  return ut;
}

const aapenDaa = (hendelser, id, aar) => hendelser.reduce((s, h) => s + (h.id === id && h.fra <= aar && aar < h.til ? h.daa : 0), 0);
// Sammenhengende åpne flater i et år: [{ daa, ider }], største først. Flater under 2 daa regnes ikke (§ 3).
export function klynger(graf, hendelser, aar, { minDaa = MARKAFORSKRIFT.minFlateDaa } = {}) {
  const aapne = new Map();
  for (const h of hendelser) if (h.fra <= aar && aar < h.til) aapne.set(h.id, (aapne.get(h.id) || 0) + h.daa);
  const sett = new Set(); const ut = [];
  for (const id of aapne.keys()) {
    if (sett.has(id)) continue;
    const ko = [id]; sett.add(id); let daa = 0; const ider = [];
    while (ko.length) {
      const x = ko.pop(); daa += aapne.get(x); ider.push(x);
      for (const n of graf.get(x) || []) if (aapne.has(n) && !sett.has(n)) { sett.add(n); ko.push(n); }
    }
    if (daa > minDaa) ut.push({ daa, ider });
  }
  return ut.sort((a, b) => b.daa - a.daa);
}
// Areal i flata som bestandet id hører til i et år.
function klyngeDaa(graf, hendelser, id, aar) {
  const sett = new Set([id]); const ko = [id]; let daa = 0;
  while (ko.length) {
    const x = ko.pop(); daa += aapenDaa(hendelser, x, aar);
    for (const n of graf.get(x) || []) if (!sett.has(n) && aapenDaa(hendelser, n, aar) > 0) { sett.add(n); ko.push(n); }
  }
  return daa;
}
// Kan en hogst (id, daa) legges i år aar uten at flata noen gang i åpenperioden blir større enn grensa?
export function lovlig(graf, hendelser, { id, daa, aar, L }, grense) {
  const ny = { id, fra: aar, til: aar + L, daa };
  const alle = [...hendelser, ny];
  for (let t = aar; t < aar + L; t++) if (klyngeDaa(graf, alle, id, t) > grense + 1e-6) return false;
  return true;
}

// ---------- planlegger ----------
// kandidater: [{ b, aar (tidligste år etter økonomi og balansering), nedreAar (PEFC), tidlig, L? }]. verdi(b, aar) gir
// nåverdi per daa ved hogst i aar. Gir { plan: Map(b.id → { deler: [{aar, daa, nr, av}], utsatt, samdrift }), tilLukket: [b] }.
export function planleggFlater(S, kandidater, { iAar, slutt, grense, graf = naboGraf(S.bestand), hendelser = [], verdi = () => 0, flytteKost = MARKAFORSKRIFT.flytteKost, rente = 3, maksUtsett = 15 } = {}) {
  const hend = [...hendelser];
  const plan = new Map(); const tilLukket = [];
  const deler = [];
  for (const k of kandidater) {
    const areal = k.areal ?? k.b.areal ?? 0; const L = k.L || aarTil2m(startTilstand(k.b).h40, k.b.treslag);
    const n = Math.max(1, Math.ceil(areal / grense - 1e-9));
    const p = { k, L, n, deler: [], utsatt: 0, samdrift: [] };
    plan.set(k.b.id, p);
    for (let i = 1; i <= n; i++) deler.push({ p, nr: i, daa: areal / n, fra: i === 1 ? k.aar : Infinity });
  }
  // År for år: de klare hogstene legges inn – først de som haster, så de som taper mest på å vente ett år.
  const tap = (d, y) => (verdi(d.p.k.b, y) - verdi(d.p.k.b, y + 1)) * d.daa;
  for (let y = iAar; y <= slutt; y++) {
    const klare = deler.filter((d) => !d.aar && !d.droppet && d.fra <= y)
      .sort((a, c) => (!!c.p.k.tidlig - !!a.p.k.tidlig) || tap(c, y) - tap(a, y));
    for (const d of klare) {
      if (d.nr === 1 && d.p.n === 1 && y - d.fra > maksUtsett) { d.droppet = true; continue; }
      if (!lovlig(graf, hend, { id: d.p.k.b.id, daa: d.daa, aar: y, L: d.p.L }, grense)) continue;
      d.aar = y; hend.push({ id: d.p.k.b.id, fra: y, til: y + d.p.L, daa: d.daa, kilde: 'motor', del: d });
      d.p.deler.push({ aar: y, daa: d.daa, nr: d.nr, av: d.p.n });
      if (d.nr === 1) d.p.utsatt = y - d.p.k.aar;
      const neste = deler.find((x) => x.p === d.p && x.nr === d.nr + 1); if (neste) neste.fra = y + 1;
    }
  }
  for (const p of plan.values()) if (!p.deler.length) { tilLukket.push(p.k.b); plan.delete(p.k.b.id); }

  // Samdrift: en nabo som ellers hogges innen 5 år, tas samtidig når sparte flyttekostnader veier opp for tapet.
  const r = rente / 100;
  for (const A of [...plan.values()].sort((a, c) => a.deler[0].aar - c.deler[0].aar)) {
    if (A.n !== 1) continue;
    const y = A.deler[0].aar;
    for (const nid of graf.get(A.k.b.id) || []) {
      const B = plan.get(nid); if (!B || B.n !== 1 || B.samdrift.length || A.samdrift.includes(nid)) continue;
      const yB = B.deler[0].aar;
      if (yB <= y || yB > y + 5 || B.k.nedreAar > y) continue;
      const daa = B.deler[0].daa;
      const gevinst = flytteKost / (1 + r) ** (yB - iAar) + (verdi(B.k.b, y) - verdi(B.k.b, yB)) * daa;
      if (gevinst <= 0) continue;
      const uten = hend.filter((h) => !(h.id === nid && h.kilde === 'motor'));
      if (!lovlig(graf, uten, { id: nid, daa, aar: y, L: B.L }, grense)) continue;
      hend.splice(0, hend.length, ...uten, { id: nid, fra: y, til: y + B.L, daa, kilde: 'motor' });
      B.deler[0].aar = y; B.samdrift.push(A.k.b.id); A.samdrift.push(nid); B.gevinst = Math.round(gevinst);
    }
  }
  return { plan, tilLukket, hendelser: hend };
}

// ---------- år for år ----------
// Hogstkvantum per år (flate, lukket, tynning) mot tilveksten, og de største sammenhengende åpne flatene, for planen
// slik den er. Brukes til diagrammet og kartet «Hogstflater år for år».
export function flateTidslinje(S, { iAar = new Date().getFullYear(), horisont = 30, grense = null, inn = { ...STANDARD_INNSTILLINGER, ...S.innstillinger } } = {}) {
  const graf = naboGraf(S.bestand);
  const hend = [...aapneNaa(S, { iAar, inn }), ...planlagteFlater(S, { iAar })];
  const { aarRader } = framskriv(S.bestand, horisont - 1, inn, { folgPlan: true, startAar: iAar });
  const aar = aarRader.map((r) => {
    const k = klynger(graf, hend, r.aar);
    const hogd = hend.filter((h) => h.fra === r.aar && h.kilde === 'plan').map((h) => h.id);
    return { aar: r.aar, flate: r.avvType?.flate || 0, lukket: r.avvType?.lukket || 0, tynning: r.avvType?.tynning || 0, tilvekst: r.tilvekst, klynger: k, maksFlate: k[0]?.daa || 0, hogd, over: grense ? k.filter((x) => x.daa > grense + 1e-6).map((x) => ({ ...x, egne: x.ider.filter((id) => hend.some((h) => h.egen && h.id === id && h.fra <= r.aar && r.aar < h.til)) })) : [] };
  });
  return { aar, grense, hendelser: hend };
}
// Status for et bestand i et år til kartet: 'hogd' (hogges dette året), 'aapen' (hogd tidligere / ungskog under 2 m),
// 'lukket' (lukket hogst dette året) eller null.
export function statusIAar(S, tidslinje, id, aar) {
  const r = tidslinje.aar.find((x) => x.aar === aar); if (!r) return null;
  if (r.hogd.includes(id)) return 'hogd';
  if (tidslinje.hendelser.some((h) => h.id === id && h.fra <= aar && aar < h.til)) return 'aapen';
  const b = S.bestand.find((x) => x.id === id);
  if ((b?.tiltak || []).some((t) => t.type === 'lukkethogst' && t.status !== 'utfort' && t.aar === aar)) return 'lukket';
  return null;
}
