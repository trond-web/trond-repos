// Tegn traktorvei og sti i kartet (fra «Tegn»-menyen i kartverktøyet). Linjene lagres i planens veiregister
// (S.veier.veier for traktorvei, S.veier.stier for sti), slik at de vises og kan redigeres i Veier-fanen og brukes til
// terrengtransport. Punkter nær en eksisterende vei, sti eller annen linje festes til den, så en ny traktorvei kobles
// riktig på bilveien. Ingen DOM – kan testes i Node.
import { tomtVeiregister, lengdeM } from './veier.js';

export const LINJETYPER = {
  traktorvei: { navn: 'Traktorvei', ny: 'Ny traktorvei', klasse: 7 },
  sti: { navn: 'Sti', ny: 'Ny sti' },
};
export const FEST_M = 8; // punkter nærmere enn dette (meter) festes til en eksisterende linje

// Avstand i meter mellom to [lon, lat] (likeavstand – godt nok på korte avstander).
function avstandM(a, b) { const k = Math.cos(((a[1] + b[1]) / 2) * Math.PI / 180); return Math.hypot((a[0] - b[0]) * k * 111320, (a[1] - b[1]) * 110540); }
// Nærmeste punkt på linjestykket a–b fra p (alle [lon, lat]).
function naermestPaaStykke(p, a, b) {
  const k = Math.cos((p[1] * Math.PI) / 180); const ax = a[0] * k; const bx = b[0] * k; const px = p[0] * k;
  const dx = bx - ax; const dy = b[1] - a[1]; const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const linjerI = (g) => (g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : []);

// Fester punktet p til nærmeste eksisterende linje innenfor toleransen. Gir { punkt, festet }.
export function festPunkt(p, veiregister, { toleranse = FEST_M, ekstra = [] } = {}) {
  let best = null;
  const geom = [...(veiregister?.veier || []), ...(veiregister?.stier || [])].map((x) => x.geometri).concat(ekstra);
  for (const g of geom) for (const l of linjerI(g)) for (let i = 0; i < l.length - 1; i++) {
    const q = naermestPaaStykke(p, l[i], l[i + 1]); const d = avstandM(p, q);
    if (d <= toleranse && (!best || d < best.d)) best = { q, d };
  }
  return best ? { punkt: best.q.map((v) => Math.round(v * 1e7) / 1e7), festet: true } : { punkt: p, festet: false };
}

// Legger den tegnede linjen inn i veiregisteret. Gir det nye objektet (med .liste = 'veier' | 'stier').
export function leggTilLinje(S, type, koordinater, { nyId = (p) => p + Math.random().toString(36).slice(2, 8), dato = new Date().toISOString().slice(0, 10) } = {}) {
  if (!LINJETYPER[type]) throw new Error(`Ukjent linjetype: ${type}`);
  const punkter = (koordinater || []).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  if (punkter.length < 2) return null;
  S.veier = S.veier || tomtVeiregister(); S.veier.stier = S.veier.stier || [];
  const geometri = { type: 'LineString', coordinates: punkter };
  const lengde = Math.round(lengdeM(geometri));
  const nummer = (liste, navn) => liste.filter((x) => x.kilde === 'tegnet' && String(x.navn || '').startsWith(navn)).length + 1;
  if (type === 'sti') {
    const st = { id: nyId('st'), navn: `Sti ${nummer(S.veier.stier, 'Sti')}`, geometri, lengde, kilde: 'tegnet', tegnet: dato };
    S.veier.stier.push(st); return { ...st, liste: 'stier' };
  }
  const v = { id: nyId('v'), navn: `Traktorvei ${nummer(S.veier.veier, 'Traktorvei')}`, vegnummer: '', status: 'eksisterende', klasse: LINJETYPER.traktorvei.klasse, tilstand: 'ukjent', geometri, lengde, eiere: [], merknad: '', kilde: 'tegnet', tegnet: dato };
  S.veier.veier.push(v); return { ...v, liste: 'veier' };
}
