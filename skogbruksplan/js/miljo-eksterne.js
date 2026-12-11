// Eksterne miljødatatjenester som administrator legger til i admin (js/admin-miljo.js), i tillegg til de faste kildene i
// js/miljofilter.js. Typer: WMS, ArcGIS REST (MapServer/FeatureServer) og OGC API Features. Alt hentes via SkogIQ-serveren
// (miljo-ekstern-proxy.js), så tjenesten ser bare kartutsnittet og aldri hvem brukeren er, og nettleseren får lov å bruke
// bildene i kartbilde og PDF (CORS). Her: validering av oppsettet (brukes av server og admin) og kartlagene i appen.
// Ingen DOM ved import – testes i Node.

export const TYPER = {
  wms: { navn: 'WMS (kartbilder)', kart: true, objekter: false, filter: 'CQL_FILTER (GeoServer, valgfritt)' },
  arcgis: { navn: 'ArcGIS REST (MapServer / FeatureServer)', kart: true, objekter: true, filter: 'SQL where, f.eks. Verdi IN (\'A\',\'B\')' },
  ogcapi: { navn: 'OGC API Features (vektor)', kart: true, objekter: true, filter: 'CQL2-tekst, f.eks. kategori = \'A\'' },
};
// Hvilke PEFC-objekttyper en tjeneste kan levere (js/pefc.js OBJEKTTYPER).
export const PEFC_TYPER = ['naturtype', 'artsomrade', 'vern', 'kulturminne', 'noekkelbiotop', 'bvo', 'friluftsomrade', 'myr', 'vann', 'sti', 'tiurleik', 'rovfuglreir'];
export const MAKS_TJENESTER = 30;
const tekst = (v, maks) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maks);
const tallMellom = (v, min, maks, std) => { const n = Number(v); return Number.isFinite(n) ? Math.min(maks, Math.max(min, n)) : std; };
export const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

// Adressen må være https, uten brukernavn/passord, og ikke peke til maskiner i et internt nett (serveren sjekker også DNS).
export function gyldigUrl(u) {
  let x; try { x = new URL(String(u || '').trim()); } catch { return null; }
  if (x.protocol !== 'https:' || x.username || x.password || x.port && x.port !== '443') return null;
  const h = x.hostname.toLowerCase();
  if (!h.includes('.') || /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/.test(h) || /^\[|^\d+\.\d+\.\d+\.\d+$/.test(h)) return null;
  x.hash = ''; return x.toString().replace(/\/+$/, '');
}

// Gjør et oppsett fra admin trygt. Kaster en feil med norsk tekst når noe vesentlig mangler.
export function rensEkstern(t = {}, { eksisterende = [] } = {}) {
  const type = TYPER[t.type] ? t.type : null; if (!type) throw new Error('Velg type tjeneste');
  let url = gyldigUrl(t.url); if (!url) throw new Error('Adressen må være en offentlig https-adresse');
  if (type === 'arcgis') { url = url.replace(/\/\d+$/, ''); if (!/\/(MapServer|FeatureServer)$/i.test(url)) throw new Error('ArcGIS-adressen må slutte på /MapServer eller /FeatureServer'); }
  if (type === 'ogcapi') url = url.replace(/\/collections(\/.*)?$/, '');
  const vektor = type === 'ogcapi' || (type === 'arcgis' && /FeatureServer$/i.test(url));
  const navn = tekst(t.navn, 80); if (!navn) throw new Error('Gi tjenesten et navn');
  const lag = (Array.isArray(t.lag) ? t.lag : String(t.lag || '').split(',')).map((x) => tekst(x, 120)).filter(Boolean).filter((x) => /^[\w.:\-/ æøåÆØÅ]+$/.test(x)).slice(0, 20);
  if (!lag.length) throw new Error('Velg minst ett lag');
  if (type === 'arcgis' && lag.some((x) => !/^\d+$/.test(x))) throw new Error('ArcGIS-lag oppgis med nummer');
  let id = slug(t.id || navn) || 'tjeneste'; const andre = eksisterende.filter((e) => e.id !== t.id).map((e) => e.id);
  if (!t.id) { const rot = id; let n = 2; while (andre.includes(id)) id = `${rot}-${n++}`; } else if (andre.includes(id)) throw new Error('Det finnes allerede en tjeneste med denne id-en');
  const filter = tekst(t.filter, 800);
  if (/;|--|\/\*/.test(filter)) throw new Error('Filteret kan ikke inneholde ; -- eller /*');
  const pefcType = PEFC_TYPER.includes(t.pefc?.type) ? t.pefc.type : null;
  return {
    id, type, url, navn, lag, filter, vektor,
    eier: tekst(t.eier, 80), beskrivelse: tekst(t.beskrivelse, 400), ikon: tekst(t.ikon, 4) || '🗺', kildetekst: tekst(t.kildetekst, 120),
    vis: t.vis !== false,
    wms: { versjon: t.wms?.versjon === '1.1.1' ? '1.1.1' : '1.3.0', stiler: tekst(t.wms?.stiler, 200).replace(/[^\w,.:\-]/g, ''), format: t.wms?.format === 'image/jpeg' ? 'image/jpeg' : 'image/png' },
    visning: {
      opasitet: tallMellom(t.visning?.opasitet, 0.1, 1, 0.7), minZoom: Math.round(tallMellom(t.visning?.minZoom, 0, 20, 0)), maxZoom: Math.round(tallMellom(t.visning?.maxZoom, 1, 22, 22)),
      standardPaa: t.visning?.standardPaa === true, farge: /^#[0-9a-f]{6}$/i.test(t.visning?.farge || '') ? t.visning.farge : '#d0457a',
      tegnforklaring: tekst(t.visning?.tegnforklaring, 120),
    },
    bruk: { kart: t.bruk?.kart !== false, felt: t.bruk?.felt !== false, pefc: !!pefcType && t.bruk?.pefc === true && TYPER[type].objekter },
    pefc: { type: pefcType, navnFelt: tekst(t.pefc?.navnFelt, 80), lenkeFelt: tekst(t.pefc?.lenkeFelt, 80), datoFelt: tekst(t.pefc?.datoFelt, 80) },
    overvak: t.overvak !== false,
  };
}

// Det appen får (uten adressen – alt går via serveren).
export const offentlig = (t) => ({ id: t.id, type: t.type, vektor: t.vektor, navn: t.navn, eier: t.eier, ikon: t.ikon, beskrivelse: t.beskrivelse, kildetekst: t.kildetekst, vis: t.vis, visning: t.visning, bruk: t.bruk, pefc: t.pefc });

// PEFC-objekt fra et GeoJSON-objekt fra tjenesten: navnet fra valgt felt (eller tjenestens navn).
export function pefcObjekt(t, f) {
  const p = f.properties || {}; const v = (felt) => (felt && p[felt] != null && String(p[felt]).trim() ? String(p[felt]).trim() : null);
  const navn = v(t.pefc.navnFelt); const lenke = v(t.pefc.lenkeFelt); const dato = v(t.pefc.datoFelt);
  return { type: t.pefc.type, navn: navn ? `${navn} (${t.navn})` : t.navn, geometri: f.geometry, lenke: lenke && /^https:\/\//.test(lenke) ? lenke : null, dato: dato && /^\d{10,13}$/.test(dato) ? Number(dato) : dato, kildeId: `ekst-${t.id}-${f.id ?? p.OBJECTID ?? p.objectid ?? p.id ?? JSON.stringify(f.geometry?.coordinates || []).slice(0, 60)}` };
}

// ---------- kartlag i appen (fullversjonen og SkogIQ Felt) ----------
// Bildetjenester (WMS og ArcGIS) som flislag i Web Mercator via serveren; OGC API Features som vektor som hentes for
// kartutsnittet (fra zoom 11 eller lagets minste zoom).
export function lagKartlag(L, t, base, valg = {}) {
  const v = t.visning; const kilde = `${t.navn}${t.eier ? ` © ${t.eier}` : ''}${t.kildetekst ? ` – ${t.kildetekst}` : ''}`;
  if (!t.vektor) {
    const Lag = L.TileLayer.extend({
      getTileUrl(c) {
        const nwse = this._tileCoordsToNwSe(c); const a = L.CRS.EPSG3857.project(nwse[0]); const b = L.CRS.EPSG3857.project(nwse[1]);
        const px = this.getTileSize().x * (L.Browser.retina ? 2 : 1);
        return `${base}/api/miljodata/ekstern/${encodeURIComponent(t.id)}/kart?${new URLSearchParams({ bbox: [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)].map((x) => x.toFixed(2)).join(','), crs: '3857', w: String(px), h: String(px) })}`;
      },
    });
    return new Lag('', { tileSize: 256, opacity: v.opasitet, minZoom: v.minZoom, maxZoom: Math.max(v.maxZoom, 20), maxNativeZoom: v.maxZoom, attribution: kilde, ...valg });
  }
  const gj = L.geoJSON(null, { ...valg, attribution: kilde, style: () => ({ color: v.farge, weight: 2, opacity: Math.min(1, v.opasitet + 0.2), fillColor: v.farge, fillOpacity: v.opasitet * 0.45 }), pointToLayer: (_f, ll) => L.circleMarker(ll, { radius: 5, color: v.farge, weight: 2, fillColor: v.farge, fillOpacity: v.opasitet }),
    onEachFeature: (f, l) => { const n = t.pefc?.navnFelt && f.properties?.[t.pefc.navnFelt]; l.bindTooltip(`${t.ikon} ${String(n || t.navn).replace(/[<>&]/g, '')}`, { sticky: true }); } });
  let kart = null; let sist = ''; let ctrl = null;
  const last = async () => {
    if (!kart) return; const z = kart.getZoom(); if (z < Math.max(11, v.minZoom) || z > v.maxZoom + 2) { gj.clearLayers(); sist = ''; return; }
    const b = kart.getBounds(); const bb = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((x) => x.toFixed(4)).join(',');
    if (bb === sist) return; sist = bb; ctrl?.abort(); ctrl = new AbortController();
    try { const r = await fetch(`${base}/api/miljodata/ekstern/${encodeURIComponent(t.id)}/objekter?bbox=${bb}`, { signal: ctrl.signal }); if (!r.ok) return; const d = await r.json(); gj.clearLayers(); gj.addData(d); } catch { /* avbrutt eller utilgjengelig */ }
  };
  gj.on('add', (e) => { kart = e.target._map; kart.on('moveend', last); sist = ''; last(); });
  gj.on('remove', () => { kart?.off('moveend', last); kart = null; ctrl?.abort(); });
  return gj;
}
