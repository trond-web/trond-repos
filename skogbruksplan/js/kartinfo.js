// «Hva er her?» – alle objektene fra planen som ligger i et punkt i kartet, i én liste. Felles for fullversjonen,
// SkogIQ Felt og SkogIQ Entreprenør. Flater treffes når punktet ligger inni dem; linjer og punkter når de ligger
// innenfor en toleranse (i meter, regnet fra skjermpiksler slik at det er like lett å treffe på alle zoomnivå).
// Hvert treff: { id, gruppe, type, ikon, farge, tittel, under, detaljer: [[navn, verdi]], lenke, objekt, mis }.
// Ingen DOM – kan testes i Node.
import { punktIGeometri } from './proj.js';
import { OBJEKTTYPER } from './pefc.js';
import { VEIKLASSER, PUNKTTYPER } from './veier.js';
import { MARKSLAG } from './markslag.js';
import { TRESLAG, HK_ROMERTALL, startTilstand, hogstklasseFor } from './model.js';
import { misForBestand } from './mis-bestand.js';
import { KATEGORI as RELASKOP } from './relaskop.js';

export const GRUPPER = { skog: 'Skog', miljo: 'Natur og miljø', vei: 'Veier og stier', reg: 'Registreringer', jord: 'Jord', mark: 'Markslag' };
const fmt = (v, d = 0) => (v == null || !Number.isFinite(Number(v)) ? '–' : Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d }));
const dato = (d) => (d ? new Date(d).toLocaleDateString('nb-NO') : '');
const erFlate = (g) => g && /Polygon/.test(g.type);
const PEFC_IKON = { noekkelbiotop: '🌿', bvo: '🌿', vern: '🛡️', naturtype: '🦋', artsomrade: '🦉', rovfuglreir: '🦅', tiurleik: '🐦', kulturminne: '🏛️', vann: '💧', myr: '🟦', sti: '🥾', friluftsomrade: '🥾', livslopstre: '🌳', brann: '🔥', utenlandsk: '🌲' };

// Avstand i meter fra punktet p til en geometri (0 inni en flate).
function tilM(p, q) { const k = Math.cos((p[1] * Math.PI) / 180); return [(q[0] - p[0]) * k * 111320, (q[1] - p[1]) * 110540]; }
function stykke(p, a, b) {
  const [ax, ay] = tilM(p, a); const [bx, by] = tilM(p, b); const dx = bx - ax; const dy = by - ay; const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0; return Math.hypot(ax + t * dx, ay + t * dy);
}
export function avstandM(p, g) {
  if (!g) return Infinity;
  if (g.type === 'Point') return Math.hypot(...tilM(p, g.coordinates));
  if (g.type === 'MultiPoint') return Math.min(...g.coordinates.map((c) => Math.hypot(...tilM(p, c))));
  if (erFlate(g) && punktIGeometri(p, g)) return 0;
  const linjer = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [];
  let min = Infinity; for (const l of linjer) for (let i = 0; i < l.length - 1; i++) min = Math.min(min, stykke(p, l[i], l[i + 1]));
  return min;
}
const treff = (p, g, tol) => (erFlate(g) ? punktIGeometri(p, g) : avstandM(p, g) <= tol);

// Objektene i punktet p = [lon, lat]. opt: { toleranse (m), utelat: Set av grupper/typer som vises på annen måte, iAar }.
export function objekterIPunkt(S, p, { toleranse = 15, utelat = new Set(), iAar = new Date().getFullYear() } = {}) {
  const ut = [];
  // Bestand
  if (!utelat.has('bestand')) for (const b of S?.bestand || []) {
    if (!b.geometri || !punktIGeometri(p, b.geometri)) continue;
    const s = startTilstand(b); const hk = hogstklasseFor(b) || null; const mis = misForBestand(S, b);
    ut.push({ id: b.id, gruppe: 'skog', type: 'bestand', ikon: '🌲', farge: '#1f6b4a', tittel: `Bestand ${b.nr}`,
      under: [TRESLAG[b.treslag], b.bonitet ? `${b.treslag || 'G'}${b.bonitet}` : '', hk ? `HK ${HK_ROMERTALL[hk] || hk}` : '', `${fmt(b.areal, 1)} daa`].filter(Boolean).join(' · '),
      detaljer: [['Alder', s.alder ? `${fmt(s.alder)} år` : '–'], ['Volum', `${fmt(s.volumDaa, 1)} m³/daa (${fmt(s.volumDaa * (b.areal || 0))} m³)`], ...(mis ? [['Kan hogges', mis.kanHogges]] : []), ...(b.merknad ? [['Merknad', b.merknad]] : [])],
      objekt: b, mis });
  }
  // Natur og miljø (PEFC-objekter: nøkkelbiotoper, naturtyper, vern, arter, kulturminner, vann …)
  for (const o of S?.pefc?.objekter || []) {
    if (!o.geometri || utelat.has(o.type) || !treff(p, o.geometri, toleranse)) continue;
    const t = OBJEKTTYPER[o.type] || { navn: o.type, farge: '#666' };
    ut.push({ id: o.id || `${o.type}-${o.kildeId || o.navn}`, gruppe: 'miljo', type: o.type, ikon: PEFC_IKON[o.type] || '📍', farge: t.farge, tittel: o.navn || t.navn, under: t.navn,
      detaljer: [['Kilde', o.kilde === 'offentlig' ? 'Offentlig register' : 'Registrert i planen'], ...(o.verdi ? [['Verdi', o.verdi]] : []), ...(o.dato ? [['Dato', dato(o.dato)]] : []), ...(o.merknad || o.tekst ? [['Merknad', o.merknad || o.tekst]] : [])],
      lenke: o.lenke || null, objekt: o });
  }
  // Veier, stier og veipunkter
  const vr = S?.veier || {};
  if (!utelat.has('vei')) {
    for (const v of vr.veier || []) {
      if (!v.geometri || avstandM(p, v.geometri) > toleranse) continue;
      const k = VEIKLASSER[v.klasse] || VEIKLASSER[0];
      ut.push({ id: v.id, gruppe: 'vei', type: 'vei', ikon: k.bilvei ? '🛣️' : '🚜', farge: k.bilvei ? '#555' : '#8a5a2b', tittel: v.navn || k.navn, under: `${k.navn} · ${fmt(v.lengde)} m`,
        detaljer: [['Status', v.status || '–'], ['Tilstand', v.tilstand || 'ukjent'], ...(v.vegnummer ? [['Vegnummer', v.vegnummer]] : []), ['Kilde', v.kilde === 'tegnet' ? 'Tegnet i planen' : v.fkb ? 'Kartverket (FKB)' : 'NVDB / planen']], objekt: v });
    }
    for (const st of vr.stier || []) {
      if (!st.geometri || avstandM(p, st.geometri) > toleranse) continue;
      ut.push({ id: st.id, gruppe: 'vei', type: 'sti', ikon: '🥾', farge: '#b8402e', tittel: st.navn || 'Sti', under: `Sti · ${fmt(st.lengde)} m`, detaljer: [['Kilde', st.kilde === 'tegnet' ? 'Tegnet i planen' : 'Kartverket (FKB)']], objekt: st });
    }
    for (const pk of vr.punkter || []) {
      if (!pk.geometri || avstandM(p, pk.geometri) > toleranse) continue;
      ut.push({ id: pk.id, gruppe: 'vei', type: 'veipunkt', ikon: '📍', farge: '#555', tittel: pk.navn || PUNKTTYPER[pk.type]?.navn || 'Punkt', under: PUNKTTYPER[pk.type]?.navn || 'Veipunkt', detaljer: [['Tilstand', pk.tilstand || 'ukjent']], objekt: pk });
    }
  }
  // Registreringer
  if (!utelat.has('reg')) for (const r of S?.registreringer || []) {
    if (r.lat == null || avstandM(p, { type: 'Point', coordinates: [r.lon, r.lat] }) > toleranse) continue;
    ut.push({ id: r.id, gruppe: 'reg', type: 'registrering', ikon: r.kategori === RELASKOP ? '📐' : '📝', farge: '#e34948', tittel: r.kategori || 'Registrering', under: dato(r.dato), detaljer: r.tekst ? [['Beskrivelse', r.tekst]] : [], objekt: r });
  }
  // Skifter (jord)
  if (!utelat.has('skifte')) for (const sk of S?.skifteplan?.skifter || []) {
    if (!sk.geometri || !punktIGeometri(p, sk.geometri)) continue;
    ut.push({ id: sk.id, gruppe: 'jord', type: 'skifte', ikon: '🌾', farge: '#c9a227', tittel: `Skifte ${sk.nr}${sk.navn ? ` – ${sk.navn}` : ''}`, under: `${fmt(sk.areal, 1)} daa`, detaljer: [], objekt: sk });
  }
  // Markslag (AR5)
  if (!utelat.has('markslag')) for (const f of S?.markslag || []) {
    if (!f.geometri || !MARKSLAG[f.kategori] || !punktIGeometri(p, f.geometri)) continue;
    ut.push({ id: f.id || `ms-${f.nr}`, gruppe: 'mark', type: 'markslag', ikon: '🗺️', farge: MARKSLAG[f.kategori].farge, tittel: MARKSLAG[f.kategori].navn, under: `${fmt(f.areal, 1)} daa`, detaljer: [], objekt: f });
  }
  return ut;
}

// Meter per skjermpiksel ved breddegrad og zoom (Web Mercator) – for toleransen.
export const meterPerPiksel = (lat, zoom) => (40075016.686 * Math.cos((lat * Math.PI) / 180)) / 2 ** (zoom + 8);

// HTML-liste med treffene (felles stil). Hver rad kan åpnes for detaljer; data-kartinfo="indeks" på radene.
export function listeHtml(treffListe, { esc = (s) => String(s ?? ''), knapper = () => '' } = {}) {
  if (!treffListe.length) return '';
  return `<div class="ki-liste">${treffListe.map((x, i) => `<details class="ki-rad ki-${x.gruppe}" data-kartinfo="${i}">
    <summary><span class="ki-ikon" style="--ki-farge:${x.farge}" aria-hidden="true">${x.ikon}</span><span class="ki-tekst"><b>${esc(x.tittel)}</b><small>${esc(x.under || GRUPPER[x.gruppe])}</small></span>${x.mis ? `<span class="ki-merke ki-mis-${x.mis.status}">${x.mis.status === 'nei' ? '🚫 Ikke hogst' : x.mis.status === 'delvis' ? '⚠ Delvis' : '🌿 Hensyn'}</span>` : ''}</summary>
    <div class="ki-detaljer">${x.detaljer.length ? `<dl>${x.detaljer.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}${x.lenke ? `<a href="${esc(x.lenke)}" target="_blank" rel="noopener">Faktaark ↗</a>` : ''}${knapper(x, i)}</div>
  </details>`).join('')}</div>`;
}

// Veier, stier og veipunkter fra planen som et enkelt, ikke-klikkbart kartlag (SkogIQ Felt og Entreprenør). Trykk i
// kartet går da til «Her ligger». Samme stil som Veier-fanen i fullversjonen.
export function veilag(L, S, { pane } = {}) {
  const g = L.featureGroup(); const vr = S?.veier || {}; const o = (x) => ({ interactive: false, ...(pane ? { pane } : {}), ...x });
  for (const v of vr.veier || []) {
    if (!v.geometri) continue; const bil = (VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei;
    L.geoJSON(v.geometri, o({ style: { color: bil ? '#6b6b6b' : '#8a5a2b', weight: bil ? 4 : 3, opacity: 0.9, dashArray: bil ? (v.status === 'planlagt' ? '8 6' : null) : '9 5', lineCap: bil ? 'round' : 'butt' } })).addTo(g);
  }
  for (const st of vr.stier || []) if (st.geometri) L.geoJSON(st.geometri, o({ style: { color: '#b8402e', weight: 2.5, opacity: 0.95, dashArray: '1 6', lineCap: 'round' } })).addTo(g);
  for (const pk of vr.punkter || []) if (pk.geometri?.type === 'Point') L.circleMarker([pk.geometri.coordinates[1], pk.geometri.coordinates[0]], o({ radius: 5, color: '#fff', weight: 2, fillColor: '#555', fillOpacity: 1 })).addTo(g);
  return g;
}
