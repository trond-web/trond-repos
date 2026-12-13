// Henter offentlige miljødata for en eiendom til PEFC-modulen:
//   NIBIO MiS (nøkkelbiotoper), Miljødirektoratet (verneområder, naturtyper DN-HB13 A/B, NiN-naturtyper,
//   utvalgte naturtyper, funksjonsområder for arter, kartlagte friluftslivsområder) og
//   Riksantikvaren (sikringssoner for kulturminner).
// Data om sensitive arter (f.eks. rovfuglreir) er ikke åpent tilgjengelig og må registreres manuelt.
import { geoTilUtm } from './proj.js';
import { hentNibioKml } from './nibio-vektor.js';
import { parseKml } from './kommuneanalyse.js';
import { overlapper, OBJEKTTYPER } from './pefc.js';
import { pefcObjekt } from './miljo-eksterne.js';
import * as MF from './miljofilter.js';
import { hentTurruter } from './turruter.js';

const MD = 'https://kart.miljodirektoratet.no/arcgis/rest/services';
// Hvilke PEFC-kravpunkter hver kilde brukes til.
export const KILDE_KRAV = { mis: [22], vern: [3, 11], hb13: [3, 22], nin: [3, 22, 28], utvalgte: [3, 22], art: [3, 22, 24], friluft: [3, 6], turrute: [3, 6, 11], kultur: [3, 30] };
const HB13_NAVN = { A: 'svært viktig (A)', B: 'viktig (B)', C: 'lokalt viktig (C)' };
const NIN_KVALITET = { 1: 'svært høy kvalitet', 2: 'høy kvalitet', 3: 'moderat kvalitet', 4: 'lav kvalitet', 5: 'svært lav kvalitet' };
const ARTSFUNKSJON = { 1: 'beiteområde', 2: 'trekkvei', 3: 'hiområde', 4: 'myteområde', 5: 'overnattingsområde', 6: 'rasteområde', 7: 'spill-/parringsområde', 8: 'yngleområde', 9: 'leveområde' };

async function hentJson(hent, url) {
  for (let i = 0; i < 3; i++) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 45000);
    try {
      const r = await hent(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error(`${new URL(url).host} svarte ${r.status}`);
      return await r.json();
    } catch (e) {
      const feil = ctrl.signal.aborted ? new Error(`${new URL(url).host} svarte ikke innen 45 sekunder`) : e;
      if (i === 2) throw feil;
      await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
    } finally { clearTimeout(t); }
  }
}

function bboxAv(geom) {
  const pts = (geom.type === 'Polygon' ? geom.coordinates : geom.coordinates.flat()).flat();
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  return [Math.min(...xs) - 0.003, Math.min(...ys) - 0.0015, Math.max(...xs) + 0.003, Math.max(...ys) + 0.0015];
}

async function arcgis(hent, tjeneste, bb, where = '1=1') {
  // Tjenesten gir et begrenset antall objekter per svar; bla videre så lenge den melder at grensen er nådd.
  const ut = [];
  for (let side = 0; side < 20; side++) {
    const q = new URLSearchParams({ where, geometry: bb.join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326', outSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: '*', returnGeometry: 'true', f: 'geojson' });
    if (side) q.set('resultOffset', String(ut.length));
    const d = await hentJson(hent, `${MD}/${tjeneste}/query?${q}`);
    const f = d.features || [];
    ut.push(...f);
    if (!f.length || !(d.exceededTransferLimit || d.properties?.exceededTransferLimit)) break;
  }
  return ut;
}

// Kulturminner (sikringssoner) fra Riksantikvaren i boksen bb = [minLon, minLat, maxLon, maxLat]. Brukes også av AR i felt.
export async function hentKulturminner(bb, { hent = fetch } = {}) {
  if (!MF.vis('kultur')) return []; // skjult i miljøfilteret (admin)
  const alle = [];
  let url = `https://api.ra.no/LokaliteterEnkeltminnerOgSikringssoner/collections/sikringssoner/items?f=json&limit=500&bbox=${bb.join(',')}`;
  for (let side = 0; url && side < 20; side++) {
    const d = await hentJson(hent, url);
    alle.push(...(d.features || []));
    url = (d.links || []).find((l) => l.rel === 'next')?.href || null;
  }
  return alle.filter((f) => f.geometry).map((f) => {
    const p = f.properties;
    // Beskrivelsen starter ofte med en lokal kode som «R01.1:»; den fjernes, og første setning brukes som navn.
    const tekst = (p.informasjon || '').replace(/^\s*[A-ZÆØÅ]?\d+(\.\d+)?\s*[:.]\s*/, '').trim();
    const kort = tekst.split(/(?<=[a-zæøå)])[.:]\s/)[0].slice(0, 60);
    return { type: 'kulturminne', navn: `Kulturminne ${p.kulturminneId}${kort ? `: ${kort}` : ''}`, geometri: f.geometry, kildeId: `ra-${p.kulturminneId}`, beskrivelse: p.informasjon, lenke: `https://www.kulturminnesok.no/sok/?q=${p.kulturminneId}`, dato: p.oppdateringsdato, kilde: 'offentlig' };
  });
}

export async function hentMiljodata(grense, { hent = fetch, logg = () => {} } = {}) {
  const bb = bboxAv(grense);
  const ut = [];
  const feil = [];
  // Metadata per kilde til oversikten over datagrunnlaget: når hentet, antall og hvilken periode dataene er fra.
  const kilder = {};
  // Kildene hentes samtidig; hver får sin egen «legg», så objektene merkes med riktig kilde.
  const leggFor = (kid) => (type, navn, geometri, ekstra = {}, dato = null) => {
    if (!geometri || !overlapper(geometri, grense)) return;
    ut.push({ type, navn, geometri, kilde: 'offentlig', kildeNokkel: kid, ...ekstra });
    const k = kilder[kid]; k.antall++;
    const d = typeof dato === 'number' ? new Date(dato) : dato ? new Date(dato) : null;
    if (d && !Number.isNaN(d.getTime())) {
      const iso = d.toISOString().slice(0, 10);
      if (!k.dataFra || iso < k.dataFra) k.dataFra = iso;
      if (!k.dataTil || iso > k.dataTil) k.dataTil = iso;
    }
  };
  const rekkefolge = []; const venter = []; let ferdig = 0;
  const steg = (id, navn, eier, fn) => {
    if (!MF.vis(id)) return; // slått av i miljøfilteret (admin)
    rekkefolge.push(id);
    kilder[id] = { id, navn, eier, hentet: new Date().toISOString(), antall: 0, dataFra: null, dataTil: null, feil: null, krav: KILDE_KRAV[id] };
    venter.push((async () => { try { await fn(leggFor(id)); } catch (e) { kilder[id].feil = e.message; feil.push(`${navn}: ${e.message}`); } logg(`${++ferdig} av ${rekkefolge.length} miljøkilder ferdig (sist: ${navn})`); })());
  };

  steg('mis', 'Nøkkelbiotoper (MiS)', 'NIBIO', async (legg) => {
    const h = [[bb[0], bb[1]], [bb[0], bb[3]], [bb[2], bb[1]], [bb[2], bb[3]]].map(([x, y]) => geoTilUtm(x, y, 33));
    const u = [Math.min(...h.map((p) => p[0])), Math.min(...h.map((p) => p[1])), Math.max(...h.map((p) => p[0])), Math.max(...h.map((p) => p[1]))];
    const kml = await hentNibioKml(`https://wms.nibio.no/cgi-bin/mis?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Nokkelbiotop&STYLES=&SRS=EPSG:25833&BBOX=${u.join(',')}&WIDTH=2000&HEIGHT=2000&FORMAT=kml`, async (x) => { const r = await hent(x); if (!r.ok) throw new Error(`NIBIO svarte ${r.status}`); return r.text(); });
    for (const [id, g] of parseKml(kml)) legg('noekkelbiotop', `Nøkkelbiotop (MiS ${id})`, g, { kildeId: `mis-${id}` });
  });
  steg('vern', 'Verneområder', 'Miljødirektoratet', async (legg) => {
    for (const f of await arcgis(hent, 'vern/MapServer/0', bb)) legg('vern', `${f.properties.verneform || 'Verneområde'}: ${f.properties.navn}`, f.geometry, { kildeId: `vern-${f.properties.naturvernId || f.properties.navn}` }, f.properties.vernedato);
  });
  steg('hb13', 'Naturtyper (DN-håndbok 13)', 'Miljødirektoratet', async (legg) => {
    // Miljødirektoratet fjernet tjenesten naturtyper_hb13 i 2026. DN-håndbok 13-lokalitetene ligger nå i naturtyper_kuverdi
    // med verdi etter veilederen M-1941: A (svært viktig) ≈ stor eller svært stor verdi, B (viktig) ≈ middels verdi.
    const hb13 = MF.hb13Where(); // miljøfilteret; standard: svært stor, stor og middels verdi
    for (const f of await arcgis(hent, 'naturtyper_kuverdi/MapServer/0', bb, hb13)) {
      const p = f.properties; const verdi = p.Verdikategori === 'Middels verdi' ? 'B' : 'A';
      legg('naturtype', `${p['Områdenavn'] || p.Naturtype || 'Naturtype'}${p['Områdenavn'] && p.Naturtype ? ` (${p.Naturtype})` : ''} – ${HB13_NAVN[verdi]}, ${String(p.Verdikategori || '').toLowerCase()}`, f.geometry, { verdi, kildeId: `hb13-${p.KuverdiNaturtypeId || p.OBJECTID}`, lenke: p.FaktaarkLokalitet || p.Faktaark }, p.Registreringsdato);
    }
  });
  steg('nin', 'Naturtyper (NiN)', 'Miljødirektoratet', async (legg) => {
    for (const f of await arcgis(hent, 'naturtyper_nin/MapServer/0', bb)) {
      const p = f.properties; const kv = Number(p.Lokalitetskvalitet);
      if (!MF.ninMedPefc(kv)) continue; // miljøfilteret; standard: moderat kvalitet eller bedre
      legg('naturtype', `${p.Naturtype} (${p['Områdenavn'] || 'NiN'}) – ${NIN_KVALITET[kv] || 'ikke kvalitetsvurdert'}`, f.geometry, { kildeId: `nin-${p.NiNID}`, lenke: p.Faktaark }, p.Kartleggingsdato);
    }
  });
  steg('utvalgte', 'Utvalgte naturtyper', 'Miljødirektoratet', async (legg) => {
    for (const f of await arcgis(hent, 'naturtyper_utvalgte2/MapServer/0', bb)) legg('naturtype', `Utvalgt naturtype: ${f.properties.UtvalgtNaturtype} (${f.properties['Områdenavn'] || ''})`, f.geometry, { utvalgt: true, kildeId: `utv-${f.properties.UtvalgtNaturtypeId}` }, f.properties.Registreringsdato);
  });
  steg('art', 'Artsområder (rødlistede/prioriterte)', 'Miljødirektoratet', async (legg) => {
    for (const f of await arcgis(hent, 'artfunksjon/MapServer/0', bb)) {
      const p = f.properties;
      const rl = String(p.roedlisteStatus || '').replace(/[^A-Z]/g, ''); // f.eks. «NTº»
      const viktig = MF.artMed({ rodliste: rl, prioritert: Number(p.prioritertArt) === 1, funksjon: p.funksjon });
      if (!viktig) continue; // miljøfilteret; // f.eks. store beiteområder for elg tas ikke med
      legg('artsomrade', `${p.norskNavn || 'Art'} – ${ARTSFUNKSJON[p.funksjon] || 'funksjonsområde'}${rl ? ` (${rl})` : ''}${Number(p.prioritertArt) === 1 ? ', prioritert art' : ''}`, f.geometry, { kildeId: `art-${p.artForekomstId}`, lenke: p.faktaark }, p.registreringsDato);
    }
  });
  steg('friluft', 'Friluftslivsområder', 'Miljødirektoratet', async (legg) => {
    for (const f of await arcgis(hent, 'friluftsliv_kartlagt/MapServer/0', bb, MF.friluftWhere())) { // miljøfilteret; standard: svært viktige og viktige
      const p = f.properties;
      legg('friluftsomrade', `${p.omraadenavn || 'Friluftslivsområde'} – ${p.omraadeverdi === 'sværtViktigFriluftslivsområde' ? 'svært viktig' : 'viktig'}`, f.geometry, { kildeId: `fri-${p.id || p.omraadenavn}`, lenke: p.faktaark }, p.datafangst_dato);
    }
  });
  steg('turrute', 'Tur- og friluftsruter (Turrutebasen)', 'Kartverket', async (legg) => {
    (await hentTurruter(bb, { hent })).forEach((t, i) => legg('sti', `${t.navn} (Turrutebasen)`, t.geometri, { kildeId: `tur-${t.lag}-${i}`, rutetype: t.lag }));
  });
  steg('kultur', 'Kulturminner (sikringssoner)', 'Riksantikvaren', async (legg) => {
    for (const k of await hentKulturminner(bb, { hent })) legg('kulturminne', k.navn, k.geometri, { kildeId: k.kildeId, beskrivelse: k.beskrivelse, lenke: k.lenke }, k.dato);
  });
  // Eksterne tjenester som administrator har lagt til, med PEFC-type (js/miljo-eksterne.js), hentes via SkogIQ-serveren.
  for (const t of MF.eksterneTjenester().filter((x) => x.bruk?.pefc && x.pefc?.type)) {
    KILDE_KRAV[`ekst-${t.id}`] ||= OBJEKTTYPER[t.pefc.type]?.krav || [3];
    steg(`ekst-${t.id}`, t.navn, t.eier || 'Ekstern tjeneste', async (legg) => {
      const r = await hent(`${MF.tjenesteBase()}/api/miljodata/ekstern/${encodeURIComponent(t.id)}/objekter?bbox=${bb.map((x) => x.toFixed(5)).join(',')}`);
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))).feil) || `HTTP ${r.status}`);
      for (const f of (await r.json()).features || []) { const o = pefcObjekt(t, f); legg(o.type, o.navn, o.geometri, { kildeId: o.kildeId, lenke: o.lenke, ekstern: t.id }, o.dato); }
    });
  }
  logg(`Henter miljødata fra ${rekkefolge.length} kilder samtidig …`);
  await Promise.all(venter);
  // Samme rekkefølge som før (kilde for kilde), uansett hvilken kilde som svarte først.
  ut.sort((x, y) => rekkefolge.indexOf(x.kildeNokkel) - rekkefolge.indexOf(y.kildeNokkel));
  feil.sort((x, y) => rekkefolge.findIndex((id) => x.startsWith(kilder[id].navn)) - rekkefolge.findIndex((id) => y.startsWith(kilder[id].navn)));
  logg(`Ferdig: ${ut.length} miljøobjekter på eiendommen${feil.length ? `, ${feil.length} kilder svarte ikke` : ''}.`);
  return { objekter: ut, feil, kilder };
}
