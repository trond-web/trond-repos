// Maskinell lesing av virkesoppgjør, kontrakter og tilbud (PDF) til Tømmersalg. Teksten hentes ut i nettleseren
// (pdf-tekst.js) og tolkes her med regler: kjøper, dato, type, salgsform, volum og pris per sortiment og
// driftskostnad. Oppsettet varierer mellom kjøperne, så resultatet vises alltid for kontroll før det lagres.
// Ingen DOM – kan testes i Node.
import { KJOPERE } from './tommerkjoper.js';
import { SORTIMENT } from './tommer-felles.js';

// Norske tall: «1 234,56», «1.234,56», «1234.5», «-120».
const TALL_RE = /-?\d{1,3}(?:[   .]\d{3})+(?:,\d+)?(?![\d.,])|-?\d+(?:[.,]\d+)?/g;
export function tallNo(s) {
  let t = String(s).replace(/[   ]/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(',', '.');
  const v = Number(t); return Number.isFinite(v) ? v : null;
}
const DATO_RE = /\b(\d{1,2})[./](\d{1,2})[./](\d{2,4})\b|\b(\d{4})-(\d{2})-(\d{2})\b/g;
function datoFra(m) {
  let a; let mn; let d;
  if (m[4]) { a = +m[4]; mn = +m[5]; d = +m[6]; } else { d = +m[1]; mn = +m[2]; a = +m[3]; if (a < 100) a += 2000; }
  if (mn < 1 || mn > 12 || d < 1 || d > 31 || a < 2000 || a > 2100) return null;
  return `${a}-${String(mn).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
// Tall i en linje, uten datoer og årstall.
function tallI(linje) {
  const uten = linje.replace(DATO_RE, ' ');
  return [...uten.matchAll(TALL_RE)].map((m) => ({ v: tallNo(m[0]), i: m.index, s: m[0] })).filter((x) => x.v != null && !(Number.isInteger(x.v) && x.v >= 1990 && x.v <= 2100 && !/[ ,.]/.test(x.s)));
}

// Kjøpernavn med vanlige skrivemåter.
const KJOPER_ALIAS = [
  ['Glommen Mjøsen Skog', /glommen\s*mj[øo]sen|glommen\s+skog|mj[øo]sen\s+skog/i],
  ['Viken Skog', /viken\s+skog/i], ['AT Skog', /\bat\s+skog\b/i], ['Allskog', /\ballskog\b/i], ['Vestskog', /\bvestskog\b/i],
  ['Nortømmer', /\bnort[øo]mmer\b/i], ['Moelven', /\bmoelven\b/i], ['Norske Skog', /\bnorske\s+skog\b/i], ['Statskog', /\bstatskog\b/i],
];
export function finnKjoper(tekst) {
  let best = null;
  for (const [navn, re] of KJOPER_ALIAS) { const m = re.exec(tekst); if (m && (best == null || m.index < best.i)) best = { navn, i: m.index }; }
  return best?.navn || '';
}

// Sortiment fra en linje (gs, gm, fs, fm, lm) eller null.
export function sortimentFra(linje) {
  const l = linje.toLowerCase();
  const ts = /\bgran\b|^g\s|\bgr\.?\s/.test(l) ? 'g' : /\bfuru\b|^f\s|\bfu\.?\s/.test(l) ? 'f' : /\b(lauv|løv|bjørk|bjerk|osp|or|lauvtre)\b/.test(l) ? 'l' : null;
  if (!ts) return null;
  if (ts === 'l') return /masse|slip|cellulose|energi|ved|lauv|bjørk/.test(l) ? 'lm' : null;
  if (/masse|slip|cellulose|energi|flis/.test(l)) return `${ts}m`;
  if (/sag|skur|tømmer|t[øo]mmer|stokk|sagt/.test(l)) return `${ts}s`;
  return null;
}
const DRIFT_RE = /hogst|avvirkning|driftskost|drift\b|framkj[øo]ring|lassb[æa]rer|utkj[øo]ring|hogstmaskin|kj[øo]ring|hogst\s*og\s*kj/i;
const TREKK_RE = /skogfond|mva|merverdi|trekk|avgift|forskudd|tillegg|bonus|sum\s|totalt|å\s+betale|utbetal/i;

// Talltolkninger i en linje. Mellomrom kan være tusenskille («100 270,80») eller skille mellom kolonner
// («kl 1   145,32»), så alle sammenslåinger prøves: hver kandidat har hvilke ord (fra–til) den bruker.
function kandidater(linje) {
  const ord = linje.replace(DATO_RE, ' ').split(/[ \u00A0\u202F]+/).map((w) => w.replace(/[^\d,.-]/g, ''));
  const ut = [];
  for (let i = 0; i < ord.length; i++) {
    if (!/^-?\d+(?:[.,]\d+)?$|^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(ord[i])) continue;
    const v = tallNo(ord[i]); if (v != null && !(Number.isInteger(v) && v >= 1990 && v <= 2100)) ut.push({ v, fra: i, til: i });
    if (!/^-?\d{1,3}$/.test(ord[i])) continue;
    let s = ord[i];
    for (let j = i + 1; j < ord.length && /^\d{3}(?:,\d+)?$/.test(ord[j]); j++) { s += ord[j]; ut.push({ v: tallNo(s), fra: i, til: j }); if (ord[j].includes(',')) break; }
  }
  return ut.filter((x) => x.v > 0);
}
const overlapp = (a, b) => a.fra <= b.til && b.fra <= a.til;

// Volum og pris fra tallene i en linje: helst et trippel der volum × pris ≈ beløp.
export function volumPris(linje) {
  const t = kandidater(linje); if (t.length < 2) return null;
  for (const a of t) for (const b of t) {
    if (a === b || b.fra <= a.til || overlapp(a, b)) continue; // volum før pris
    const p = a.v * b.v;
    for (const c of t) {
      if (c.fra <= b.til || overlapp(c, a) || overlapp(c, b)) continue;
      if (Math.abs(p - c.v) / c.v < 0.01 && b.v >= 30 && b.v <= 2000) return { m3: a.v, pris: b.v, sum: c.v };
    }
  }
  // Uten beløp: «123,4 m3 … 645 kr/m3»
  const enhet = linje.match(/(\d[\d ,. ]*)\s*(?:f?m3|f?m³|fm)\b/i); const krm3 = linje.match(/(\d[\d ,. ]*)\s*kr\s*\/\s*(?:f?m3|f?m³)/i);
  if (enhet && krm3) { const m3 = tallNo(enhet[1].trim()); const pris = tallNo(krm3[1].trim()); if (m3 > 0 && pris >= 30 && pris <= 2000) return { m3, pris, sum: m3 * pris }; }
  return null;
}

// Tolk teksten fra én PDF. Gir et forslag til registrering og hva som ble funnet.
export function tolkTekst(tekst) {
  const linjer = String(tekst || '').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const hel = linjer.join('\n'); const topp = linjer.slice(0, 15).join(' ').toLowerCase();
  const merknader = [];
  // Type: det første nøkkelordet i toppen av dokumentet, ellers i hele teksten.
  const typeAv = (s) => { const m = /(virkesoppgj[øo]r|t[øo]mmeroppgj[øo]r|virkesavregning|avregning|kvantumsoppgj[øo]r|oppgj[øo]r)|(kj[øo]pekontrakt|kontrakt|avtale)|(pristilbud|tilbud|prisforslag)/i.exec(s); return m ? (m[1] ? 'oppgjor' : m[2] ? 'kontrakt' : 'tilbud') : null; };
  const kilde = typeAv(topp) || typeAv(hel) || 'oppgjor';
  const salgsform = /rotpris|pris\s+på\s+rot|rotsalg|på\s+rot\b/i.test(hel) ? 'rot' : 'leveranse';
  // Dato: helst etter «dato», ellers den første.
  let dato = null;
  for (const l of linjer) if (/dato|oppgj[øo]r|avregn|levert|periode/i.test(l)) { const m = [...l.matchAll(DATO_RE)].map(datoFra).filter(Boolean); if (m.length) { dato = m[m.length - 1]; break; } }
  if (!dato) { const m = [...hel.matchAll(DATO_RE)].map(datoFra).filter(Boolean); dato = m[0] || null; }
  // Sortiment og drift
  const sum = {}; const prisUten = {}; let driftKr = 0; let driftM3 = 0; let driftPerM3 = null;
  for (const l of linjer) {
    const s = sortimentFra(l); const vp = volumPris(l);
    if (s && vp && !DRIFT_RE.test(l)) { const x = sum[s] || { m3: 0, kr: 0 }; x.m3 += vp.m3; x.kr += vp.m3 * vp.pris; sum[s] = x; continue; }
    // Tilbud har ofte bare pris: «Gran sagtømmer 720 kr/m3»
    if (s && !DRIFT_RE.test(l) && !sum[s]) { const t = tallI(l).map((x) => x.v).filter((v) => v >= 30 && v <= 2000); if (t.length === 1 || (t.length && /kr/i.test(l))) { const p = prisUten[s] || []; p.push(t[t.length - 1]); prisUten[s] = p; continue; } }
    if (DRIFT_RE.test(l) && !TREKK_RE.test(l)) {
      const krm3 = l.match(/(\d[\d ,. ]*)\s*kr\s*\/\s*(?:f?m3|f?m³)/i);
      if (vp && vp.pris <= 800) { driftKr += vp.m3 * vp.pris; driftM3 += vp.m3; continue; }
      if (krm3) { const v = tallNo(krm3[1].trim()); if (v > 0 && v <= 800) { driftPerM3 = v; continue; } }
      const t = tallI(l).map((x) => Math.abs(x.v)).filter((v) => v > 0);
      if (t.length === 1 && t[0] <= 800) driftPerM3 = t[0]; else if (t.length) driftKr += Math.max(...t);
    }
  }
  const sortiment = {}; let m3 = 0;
  for (const { id } of SORTIMENT) if (sum[id]?.m3 > 0) { sortiment[id] = { m3: Math.round(sum[id].m3 * 100) / 100, pris: Math.round(sum[id].kr / sum[id].m3) }; m3 += sum[id].m3; }
  // Priser uten volum (tilbud): volumet må legges inn ved kontrollen.
  const utenVolum = [];
  for (const [id, p] of Object.entries(prisUten)) if (!sortiment[id]) { sortiment[id] = { m3: null, pris: Math.round(p.reduce((a, b) => a + b, 0) / p.length) }; utenVolum.push(SORTIMENT.find((x) => x.id === id).navn); }
  if (utenVolum.length) merknader.push(`Fant pris uten volum for ${utenVolum.join(', ').toLowerCase()}. Legg inn volumet.`);
  let drift = null;
  if (salgsform === 'leveranse') { if (driftKr > 0 && (driftM3 || m3) > 0) drift = Math.round(driftKr / (driftM3 || m3)); else if (driftPerM3) drift = driftPerM3; }
  if (drift != null && (drift < 30 || drift > 800)) { merknader.push(`Driftskostnaden (${drift} kr/m³) ser feil ut og er ikke tatt med.`); drift = null; }
  const kjoper = finnKjoper(hel);
  if (!kjoper) merknader.push('Fant ikke kjøperen. Velg kjøper.');
  if (!dato) merknader.push('Fant ikke datoen.');
  if (!Object.keys(sortiment).length) merknader.push('Fant ikke volum og pris per sortiment.');
  if (salgsform === 'leveranse' && drift == null && Object.keys(sortiment).length) merknader.push('Fant ikke driftskostnaden. Legg den inn hvis den står i oppgjøret.');
  const funnet = { kjoper: !!kjoper, dato: !!dato, sortiment: Object.keys(sortiment).length, drift: drift != null };
  const sikker = funnet.kjoper && funnet.dato && funnet.sortiment > 0 && !utenVolum.length && (salgsform === 'rot' || funnet.drift);
  return { kjoper, dato, kilde, salgsform, sortiment, drift, m3: Math.round(m3 * 10) / 10, merknader, funnet, sikker };
}

// JSON-skjema for KI-lesing (strukturert svar). Tall som ikke finnes, settes til 0.
export const KI_SKJEMA = {
  type: 'object', additionalProperties: false,
  required: ['kjoper', 'dato', 'type', 'salgsform', 'sortiment', 'driftKrPerM3'],
  properties: {
    kjoper: { type: 'string', description: `Kjøperorganisasjonen. En av: ${KJOPERE.join(', ')}, eller navnet slik det står.` },
    dato: { type: 'string', description: 'Oppgjørs-, kontrakts- eller tilbudsdato som YYYY-MM-DD, eller tom.' },
    type: { type: 'string', enum: ['oppgjor', 'kontrakt', 'tilbud'] },
    salgsform: { type: 'string', enum: ['leveranse', 'rot'] },
    sortiment: {
      type: 'object', additionalProperties: false, required: SORTIMENT.map((s) => s.id),
      properties: Object.fromEntries(SORTIMENT.map((s) => [s.id, { type: 'object', additionalProperties: false, required: ['m3', 'prisKrPerM3'], properties: { m3: { type: 'number', description: `${s.navn}: volum i m³ (0 hvis ikke med)` }, prisKrPerM3: { type: 'number', description: `${s.navn}: snittpris kr/m³ (0 hvis ikke med)` } } }])),
    },
    driftKrPerM3: { type: 'number', description: 'Hogst- og kjørekostnad per m³ som trekkes i oppgjøret (0 hvis ikke med eller rotsalg).' },
  },
};
export const KI_INSTRUKS = 'Dokumentet er et norsk virkesoppgjør, en tømmerkontrakt eller et pristilbud på tømmer. Hent ut kjøperen, datoen, typen, salgsformen, samlet volum og snittpris per sortiment (gran sagtømmer = gs, gran massevirke = gm, furu sagtømmer = fs, furu massevirke = fm, lauv massevirke = lm) og hogst- og kjørekostnaden per m³. Slå sammen kvalitetsklasser og lengder innen samme sortiment, volumvektet. Ta ikke med skogfond, mva, tillegg eller andre trekk i prisene. Bruk 0 for tall som ikke står i dokumentet.';
// Fra KI-svaret til samme form som tolkTekst.
export function fraKi(j = {}) {
  const sortiment = {}; let m3 = 0;
  for (const { id } of SORTIMENT) { const x = j.sortiment?.[id]; if (x?.m3 > 0 && x?.prisKrPerM3 > 0) { sortiment[id] = { m3: Math.round(x.m3 * 100) / 100, pris: Math.round(x.prisKrPerM3) }; m3 += x.m3; } }
  const kjoper = finnKjoper(j.kjoper || '') || String(j.kjoper || '').slice(0, 80);
  const dato = /^\d{4}-\d{2}-\d{2}$/.test(j.dato || '') ? j.dato : null;
  const drift = j.salgsform !== 'rot' && j.driftKrPerM3 > 0 ? Math.round(j.driftKrPerM3) : null;
  const merknader = []; if (!Object.keys(sortiment).length) merknader.push('Fant ikke volum og pris per sortiment.');
  return { kjoper, dato, kilde: ['oppgjor', 'kontrakt', 'tilbud'].includes(j.type) ? j.type : 'oppgjor', salgsform: j.salgsform === 'rot' ? 'rot' : 'leveranse', sortiment, drift, m3: Math.round(m3 * 10) / 10, merknader, funnet: { kjoper: !!kjoper, dato: !!dato, sortiment: Object.keys(sortiment).length, drift: drift != null }, sikker: !!(kjoper && dato && Object.keys(sortiment).length), ki: true };
}
// Er oppgjøret allerede registrert? (samme kjøper, dato og volum)
export function erDuplikat(liste, o) {
  const m3 = (s) => Object.values(s || {}).reduce((t, x) => t + (x.m3 || 0), 0);
  return (liste || []).some((x) => x.kjoper === o.kjoper && x.dato === o.dato && Math.abs(m3(x.sortiment) - m3(o.sortiment)) < 1);
}
