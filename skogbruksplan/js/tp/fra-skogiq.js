// Hogstoppdrag i SkogIQ → drifter i produksjonsplanleggeren (Tømmerplan). Ingen DOM – kan testes i Node.
// Volumet per sortiment regnes slik som ellers i SkogIQ: stående volum framskrevet til tiltaksåret × areal × hogstandel,
// fordelt på treslag (treslagsandel når den finnes) og sagtømmerandel per hogstform (SAGANDEL). Middelstammen anslås
// fra volum og treantall, driftsvanskeligheten fra bratthetsanalysen og koordinatene fra bestandenes figurer.
import { framskriv, hogstAndel, STANDARD_INNSTILLINGER } from '../model.js';
import { linjer, HOGSTOPPDRAG } from '../oppdrag.js';
import { etikettPunkt } from '../proj.js';
import { vurdering as brattVurdering } from '../bratthet.js';
import { fordelSortiment } from '../tommerkjoper.js';

const TERRENG = { lett: 2, bratt: 3, svart: 4, taubane: 5 };
const r2 = (v) => Math.round(v * 100) / 100;
export const erHogstoppdrag = (o) => !!o && HOGSTOPPDRAG.includes(o.type);

// Rader { treslag, hogst, m3 } for én linje (bestand + tiltak).
export function linjeVolum(b, t, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear() } = {}) {
  const aarFrem = Math.max(0, (t.aar || iAar) - iAar);
  const rader = framskriv([b], aarFrem, inn, { folgPlan: false, startAar: iAar }).perBestand.get(b.id) || [];
  const volumDaa = rader[aarFrem]?.volumDaa ?? rader.at(-1)?.volumDaa ?? b.volumDaa ?? 0;
  const m3 = volumDaa * (t.arealDaa ?? b.areal ?? 0) * hogstAndel(t.type, inn, t);
  const andel = b.treslagAndel && Object.values(b.treslagAndel).some((x) => x > 0) ? b.treslagAndel : { [b.treslag || 'G']: 1 };
  const sum = Object.values(andel).reduce((s, x) => s + (x || 0), 0) || 1;
  return { m3, rader: Object.entries(andel).filter(([, x]) => x > 0).map(([ts, x]) => ({ treslag: ts, hogst: t.type, m3: (m3 * x) / sum })), volumDaa, treantall: b.treantall };
}

// Ett hogstoppdrag → én drift. kilde = { type: 'feltoppdrag' | 'plan', id } brukes til å kjenne igjen drifta ved ny henting.
export function driftFraOppdrag(S, o, { inn = STANDARD_INNSTILLINGER, iAar = new Date().getFullYear(), kilde = null, eiendom = '' } = {}) {
  if (!erHogstoppdrag(o)) return null;
  const ls = linjer(S, o);
  if (!ls.length) return null;
  const alle = []; let m3 = 0; let stammeSum = 0; let stammeVekt = 0; let terreng = 0; let tVekt = 0; let lat = 0; let lon = 0; let pVekt = 0;
  for (const { bestand: b, tiltak: t } of ls) {
    const v = linjeVolum(b, t, { inn, iAar });
    alle.push(...v.rader); m3 += v.m3;
    // Middelstamme = volum per dekar / trær per dekar (bare når tallene er rimelige)
    const ms = v.treantall > 0 ? v.volumDaa / v.treantall : null;
    if (ms && ms >= 0.03 && ms <= 3) { stammeSum += ms * v.m3; stammeVekt += v.m3; }
    const niva = b.bratthet ? brattVurdering(b.bratthet)?.niva : null;
    terreng += (TERRENG[niva] ?? 2) * (v.m3 || 1); tVekt += v.m3 || 1;
    const p = etikettPunkt(b.geometri);
    if (p) { const w = t.arealDaa ?? b.areal ?? 1; lon += p[0] * w; lat += p[1] * w; pVekt += w; }
  }
  const volum = fordelSortiment(alle);
  const tynning = o.type === 'tynning';
  const navn = [eiendom || S.eiendom?.navn, o.nr, o.tittel].filter(Boolean).join(' – ');
  return {
    navn: navn.slice(0, 120),
    hogstform: tynning ? 'tynning' : 'slutt',
    middelstamme: stammeVekt ? r2(stammeSum / stammeVekt) : (tynning ? 0.12 : 0.3),
    terreng: Math.min(5, Math.max(1, Math.round(terreng / (tVekt || 1)))),
    volum: { gs: 0, gm: 0, fs: 0, fm: 0, lm: 0, en: 0, ...volum },
    lat: pVekt ? Math.round((lat / pVekt) * 1e5) / 1e5 : '',
    lon: pVekt ? Math.round((lon / pVekt) * 1e5) / 1e5 : '',
    tidligst: o.periode?.fra || '', frist: o.periode?.til || '',
    kilde: kilde ? { ...kilde, nr: o.nr || '', m3: Math.round(m3) } : null,
  };
}

// Legger forslagene inn i planen. Finnes drifta fra før (samme kilde), oppdateres bare volum, navn, koordinater og datoer;
// det brukeren har satt selv (lag, rekkefølge, veg, velteplass, føre) beholdes. Gir { nye, oppdatert }.
export function leggInnDrifter(plan, forslag, { nyId = (p) => p + Math.random().toString(36).slice(2, 8) } = {}) {
  let nye = 0; let oppdatert = 0;
  for (const f of forslag) {
    if (!f) continue;
    const gml = f.kilde && plan.drifter.find((d) => d.kilde?.type === f.kilde.type && d.kilde?.id === f.kilde.id);
    if (gml) {
      Object.assign(gml, { navn: f.navn, volum: f.volum, kilde: f.kilde, ...(f.lat !== '' ? { lat: f.lat, lon: f.lon } : {}), ...(f.tidligst ? { tidligst: f.tidligst } : {}), ...(f.frist ? { frist: f.frist } : {}) });
      oppdatert++; continue;
    }
    const lag = plan.lag[0]?.id || '';
    const nr = Math.max(0, ...plan.drifter.filter((d) => d.lag === lag).map((d) => +d.rekkefolge || 0)) + 1;
    plan.drifter.push({ id: nyId('d'), lag, rekkefolge: nr, kjoreavstand: 300, vegklasse: 1, skogsbilveiKm: 1, velteplass: 600, fore: 'helaar', ...f });
    nye++;
  }
  return { nye, oppdatert };
}
