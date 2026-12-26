import { visBruker, registrerBruk, innloggetBruker, gyldigToken, erAktor } from './innlogging.js'; // først: økten følger med alle kall til serveren
import { cdnSkript } from './cdn.js';
import { hogstformKortHtml, aapneHogstform } from './hogstform-ui.js';
import { karbonKortHtml, aapneKarbonBestand } from './karbon-bestand-ui.js';
import * as TH from './trehoyde.js';
import * as LH from './laserhoyde.js';
import * as SA from './satellitt-avvik.js';
import { tommerraadKortHtml, aapneTommerraad, lastFelles as lastTommerpriser } from './tommerraad-ui.js';
import * as RK from './relaskop.js';
import * as RKUI from './relaskop-ui.js';
import { LINJETYPER, festPunkt, leggTilLinje } from './tegn-linje.js';
import { misForBestand, misHtml } from './mis-bestand.js';
import { objekterIPunkt, meterPerPiksel, listeHtml as kartinfoListe } from './kartinfo.js';
import { initEgneLag } from './egne-lag-ui.js';
import { ER_EGET_LAG } from './egne-lag.js';
import { lagVelkomst } from './velkommen.js';
import { visTema } from './merkedager-ui.js';
import * as MARKA from './marka.js';
import * as MARKAFORSKRIFT from './markaforskrift.js';
import { flateTidslinje, statusIAar as flateStatus } from './flater.js';
import { flaterKortHtml, KART_FARGER as FLATE_FARGER } from './flater-ui.js';
import { lagArcgisUi } from './arcgis-ui.js';
import { arealM2, punktIGeometri, bbox, fraWgs84, etikettPunkt, utmTilGeo, geoTilUtm } from './proj.js';
import { lagSosi } from './sosi.js';
import {
  TRESLAG, HOGSTKLASSER, HK_NAVN, HK_ROMERTALL, BONITETER, TILTAKSTYPER, STANDARD_INNSTILLINGER,
  normaliserBestand, laavesteHogstalder, beregnetHogstklasse, startTilstand, arligTilvekstDaa,
  rotnettoPerM3, hogstklasseFor, rettFeilHogd, tiltakKostnad, framskriv, foreslaaForEiendom, sammendrag, nyId, runde, HOGSTTYPER, hogstAndel, hogstNettoPerM3,hkGrenser, hogstklasseAvvik, framskrivTilAar, framskrivListe, framskrivTekst
} from './model.js';
import { lesFil, slaaSammen } from './importers.js';
import { ryddLikeNaboer } from './rester.js';
import { visJul } from './jul.js';
import { lagDemo } from './demo.js';
import { lagre, hent, listPlaner, lagrePlan, hentPlan, slettPlan, hentVerdi, lagreVerdi } from './store.js';
import { initFlereEiendommer } from './flere-eiendommer.js';
import { STATUSER, skjemaVerdier, endreTiltak, slettTiltak, slettTekst } from './tiltak-endring.js';
import { startFlateRedigering } from './flate-redigering.js';
import { synligeTiltaksflater, treffVed, tiltakStil, tiltakNavn, tiltakLinje, tiltakDetaljer } from './treff.js';
import { flisUrler, FLIS_CACHE } from './offline-kart.js';
import { genererPlan, hentKommuner, finnKommune } from './generator.js';
import { initKommune } from './kommune-ui.js';
import { initVeier } from './veier-ui.js';
import { lagInnsikt } from './innsikt.js';
import { skjotselsbehov, skjotselsTiltak } from './skjotsel.js';
import { initSok } from './sok-ui.js';
import { initKommando } from './kommando.js';
import { skjulte as driftSkjulte, velgDriftsomrader, settDrift, harValgt as driftValgt, kortTekst as driftTekst, MENY, FELLES_FANER, omradeFor, synligeOmrader, faneNokkel } from './driftsomrader.js';
import { jordHtml, husdyrHtml, gardHtml } from './omrader-ui.js';
import * as START from './startside.js';
import { finnTeiger } from './teiger.js';
import { initPefc } from './pefc-ui.js';
import { delFlate, nyttNr } from './del.js';
import { initAssistent } from './assistent.js';
import { initSkogbrand } from './skogbrand-ui.js';
import { initSkifteplan } from './skifteplan-ui.js';
import { misMonster, misFigurer, misKartlag, misLegendStil, miljoLegendStil } from './miljokart.js';
import { VERSJON, UTGITT, UTVIKLER, APPNAVN, signatur, OM, omHtml, kontaktHtml } from './versjon.js';
import { ENDRINGER, html as endringsloggHtml, sidenSist, nyere } from './endringslogg.js';
import { KAPITLER as HJELP, innholdHtml as hjelpInnhold, tocHtml as hjelpToc, sok as hjelpSok, heleHtml as hjelpHele } from './hjelp.js';
import { lagSkifteinndeling, hentJordsmonnFlater, jordbruksBoks } from './skifteplan.js';
import { genererTiltak, oppsummer as motorOppsummer, PRINSIPPER, KILDER as MOTOR_KILDER, endringer as motorEndringer, merkKjort, tilTiltak, anvend as anvendMotor, oppdaterBestand as motorOppdaterBestand, MOTOR_VERSJON, signatur as motorSignatur } from './tiltaksmotor.js';
import { RAPPORTER, lagRapport, lagRapportCsv } from './rapporter.js';
import { lagUtvalgUi, UTVALG_FARGE } from './utvalg-ui.js';
import { lagTiltaksutvalgUi, TILTAKSUTVALG_FARGE } from './tiltaksutvalg-ui.js';
import { settFlate as settTiltaksflate } from './tiltaksutvalg.js';
import { MARKSLAG, monsterDefs, symbolFyll, symbolRute, arealfordeling, hentAr5, lagFigurer, klippTil, trekkUtAvBestand } from './markslag.js';
import { skadeOppsummering, RISIKONIVAA } from './skade.js';
import { initVerdi, utenProduksjon } from './verdi-ui.js';
import { initLandbrukstakst } from './landbrukstakst-ui.js';
import { initSkogkarakter } from './skogkarakter-ui.js';
import { lagDeling } from './delekort-ui.js'; // 📣 del på sosiale medier
import { initTommerkjoper } from './tommerkjoper-ui.js';
import { hentDatagrunnlag } from './datagrunnlag.js';
import { kalibrerPriser, verdiberegning, STANDARD_VERDI } from './verdi.js';
import { VEIKLASSER, VEDLIKEHOLDSTYPER, VEISTIL } from './veier.js';
import { synligPadding } from './kartutsnitt.js';
import { initOppdrag } from './oppdrag-ui.js';
import { initKsl } from './ksl-ui.js';
import { initKarbon } from './karbon-ui.js';
import { initKlima } from './klima-ui.js';
import { initTilskudd } from './tilskudd-ui.js';
import { initEudr } from './eudr-ui.js';
import { initHprSr16 } from './hpr-sr16-ui.js';
import { initTransport } from './transport-ui.js';
import { lagAjourforingUi } from './ajourforing-ui.js';
import { angre as angreAjourforing } from './ajourforing.js';
import * as FY from './foryngelse.js';
import { lagHurtigTilbud } from './tilbud-hurtig.js';
import { lagMaaling } from './maaling-ui.js';
import { lagKartbilde } from './kartbilde-ui.js';
import { lagNettverk } from './nettverk-ui.js';
import { WMS as FUKT_WMS, LAG as FUKT_LAG, KLASSER as FUKT_KLASSER, perBestand as fuktPerBestand, vurdering as fuktVurdering, dekodPng as fuktDekod } from './markfukt.js';
import { hentBratthet, flater as brattFlater, statistikk as brattStat, vurdering as brattVurdering, KLASSER as BRATT_KLASSER } from './bratthet.js';
import { lagOppdrag, leggTil as leggTilOppdrag, ledig as tiltakLedig, OPPDRAGSSTATUS, OPPDRAGSTYPER, typeFor as oppdragstype } from './oppdrag.js';
const oppdragstypeNokkel = (t) => (OPPDRAGSTYPER[t] ? t : 'annet');
import { KRAVPUNKTER, overlapper } from './pefc.js';
import { tetthet, hkTekst, tetthetNavn } from './tetthet.js';
import { nyttUtvalg, kanLageTiltak, kandidater as utvalgKandidater, bestandStatus, trykkBestand, brukFlate, settValgt, angre as angreUtvalg, harEndringer, rullTilbake, bekreft as bekreftUtvalg, oppsummer as oppsummerUtvalg } from './oppdrag-utvalg.js';
import { mpTilUtm, mpTilGeo, fordelPaaBestand } from './sporlogg.js';
import { erUngskog, ungskogData, effektFor, settUngskog, fraSr16, middelhoyde, ikkeForynget } from './ungskog.js';
import { ungskogHtml, effektHtml } from './effekt-html.js';
import { eiendomGrenseLag as eiendomGrenseLagRod } from './eiendomslag.js';
import { apneTilbakemelding, oppdaterMerke as tbMerke, ulesteSvar as tbUleste } from './tilbakemelding-ui.js';
import { startSkogen } from './skogen-ui.js';
import * as AF from './artsfilter.js';
import * as JUL from './juletre.js';
import { lagStolpeUi } from './stolpe-ui.js';
import { lagOkLag } from './ok-kart.js';
import * as KANT from './kantsone.js';
import { TRESLAG_REKKE, TRESLAG_NAVN, TRESLAG_FARGE, volumPerTreslag, settTreslagAndel, avvikHovedtreslag, visTreantallTreslag, treantallPerTreslag, settTreantallTreslag } from './treslag.js';
import { VEG_TYPER, SKOGTYPER, vegFarge, vegTekst, settVegetasjon } from './vegetasjon.js';

const VEIKLASSER_NAVN = (k) => (VEIKLASSER[k] || VEIKLASSER[0]).navn;
// Oppdrag: valg av tiltak i tiltakslisten og bestand som er uthevet i kartet for oppdraget som er åpent.
let kslVisning = null; let karbonVisning = null; let klimaVisning = null; let tilskuddVisning = null; let eudrVisning = null; let hprVisning = null;
let valgModus = false; let valgteTiltak = new Set(); let maalOppdrag = null; let uthevet = new Set(); let oppdragVisning = null;
let kartUtvalg = null; // velg-modus: trykk på bestand i kartet og tegnede flater (oppdrag-utvalg.js), deler valgteTiltak
const VEDLIKEHOLD_NAVN = (t) => VEDLIKEHOLDSTYPER[t]?.navn || t;
import { stabletSoyle, linje, fmt } from './charts.js';
import { lagPlanSynk, merkSlettet, lenkeMedKode, API as SYNK_API } from './plan-synk.js';
import { KART as PLAN_KART, GRUPPER as PLAN_GRUPPER, hent as hentArealplan, analyser as analyserArealplan, vurdering as planVurdering, bestandTekst as planBestandTekst, punktUrl as planPunktUrl, tolkPunkt as tolkPlanPunkt, formalInfo } from './arealplan.js';
import * as NABO from './naboeiendommer.js';
import * as NATUR from './naturdata.js';
import { hentMiljofilter, vedEndring as vedMiljofilter, vis as visMiljo, eksterneTjenester, tjenesteBase } from './miljofilter.js';
import { lagKartlag as lagEksterntLag } from './miljo-eksterne.js';
import * as KULTUR from './kulturminner.js';
import { lagSkyKlient, synkPlan as skySynkPlan, synkAlle as skySynkAlle, synkTekst as skyTekst, mb as skyMb, merkSky, erForTomt } from './sky.js';
import { lagSatellittVisning, bestandStripeHtml, SATELLITT_AAR, SISTE_SATELLITTAAR } from './satellitt.js';
import { aktiverUtskrift } from './utskrift.js';

const IAAR = new Date().getFullYear();
const S2AAR = SA.s2Aar(); // siste sommer med satellittbilder (Sentinel-2)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const klon = (o) => JSON.parse(JSON.stringify(o));

let S = { versjon: 1, eiendom: { navn: '', kommune: '', gnrbnr: '', eier: '', takstAar: IAAR }, bestand: [], registreringer: [], innstillinger: klon(STANDARD_INNSTILLINGER) };
let valgtId = null;
let sortering = { felt: 'nr', retning: 1 };
let frResultat = null;

// ---------------------------------------------------------------- hjelpere
function inn() { return S.innstillinger; }
function finnBestand(id) { return S.bestand.find((b) => b.id === id); }
function css(navn) { return getComputedStyle(document.documentElement).getPropertyValue(navn).trim(); }
function hk(b) { return hogstklasseFor(b, inn()); }
function hogstmodenAar(b) {
  const min = laavesteHogstalder(b, inn());
  const s = startTilstand(b);
  if (!min || (!b.alder && !b.volumDaa)) return null;
  return s.alder >= min ? IAAR : IAAR + Math.ceil(min - s.alder);
}
function sortNr(a, b) { return String(a).localeCompare(String(b), 'nb', { numeric: true }); }

let lagreTimer;
let tommer = false; // «Slett alle mine data» pågår: ingen lagring eller synkronisering (slett-data.js)
let maaLagePlan = false; // ny bruker uten data: bare «Lag skogbruksplan» (settMaaLagePlan)
// SkogIQ Felt (mobilversjonen) og fullversjonen i andre faner varsler hverandre når en plan er endret.
const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('skogiq') : null;
let stilleLagring = false;
// Skylagring (sky.js): status for synkroniseringen av planene til den innloggede brukeren.
let skyTimer = null; let skySistAlle = 0;
const sky = { aktiv: false, synker: false, sist: null, feil: null, bruk: null };
function lagreSnart() {
  clearTimeout(lagreTimer); if (tommer) return;
  if (!stilleLagring) {
    S.endret = new Date().toISOString(); if (S.synk?.id) { clearTimeout(synkTimer); synkTimer = setTimeout(() => synkAktiv(), 10000); } // brukes når planen synkroniseres med mobilen
    if (sky.aktiv) { if (!S.eier) S.eier = innloggetBruker()?.bruker || undefined; clearTimeout(skyTimer); skyTimer = setTimeout(() => skyAktiv(), 5000); } // skylagring
  }
  lagreTimer = setTimeout(async () => {
    try {
      await lagre(S);
      if (S.planId) { await lagrePlan(S); tegnPlanListe(); if (!stilleLagring) kanal?.postMessage({ type: 'plan-endret', planId: S.planId, fra: 'full' }); }
      stilleLagring = false;
    } catch (e) { melding(`Kunne ikke lagre: ${e.message}`); }
  }, 300);
}
let meldingTimer;
// Én melding om gangen nederst. Varigheten følger lengden (lange meldinger står lenger), og et trykk lukker den.
function melding(tekst, ms = null) {
  const m = $('#melding'); m.textContent = tekst; m.hidden = false; m.classList.toggle('lang', String(tekst).length > 90);
  const tid = typeof ms === 'number' ? ms : Math.min(9000, Math.max(3500, String(tekst).length * 55));
  clearTimeout(meldingTimer); meldingTimer = setTimeout(() => { m.hidden = true; }, tid);
}
function lastNed(navn, innhold, type = 'application/octet-stream') {
  const url = URL.createObjectURL(innhold instanceof Blob ? innhold : new Blob([innhold], { type }));
  const a = document.createElement('a'); a.href = url; a.download = navn; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}
function filnavn(ending) {
  const n = (S.eiendom.navn || 'skogbruksplan').toLowerCase().replace(/[^a-z0-9æøå]+/g, '-').replace(/^-|-$/g, '');
  return `${n}-${new Date().toISOString().slice(0, 10)}.${ending}`;
}

// ---------------------------------------------------------------- kart
let kartKlikk = null; // overstyrer kartklikk mens en annen modul tegner (f.eks. veier)
let kart; let bestandLag; let bratthetLag = null; let fuktLag = null; let trehoydeLag = null; let laserLag = null; let satAvvikLag = null; let s2Lag = null; let kpLag = null; let rpLag = null; let markaLag = null; let eiendomGrenseLag = null; let naboLag = null; let ninLag = null; let artLag = null; let artsfunnLag = null; let kulturLag = null; let misLag; let misMerker = null; let markslagLag; let regLag; let gpsMarkor; let gpsSirkel; let valgtPunkt;
const lagPerBestand = new Map();
const etikettPerBestand = new Map();
let kantsoneLag = null; let kantsoneHenter = false; const kantsoneFeilet = new Set(); // planer der hentingen feilet (prøves ikke igjen før «Oppdater kantsoner»)
let etikettLag; let flyfotoAktiv = false; let okAktiv = false; /* ØK-kart som grunnkart: gjennomsiktige bestandsfarger */ let lagKontroll = null; let andreVisning = null;
let satellitt = null; let grunnkart = {};

function initKart() {
  kart = L.map('kart', { zoomControl: false, attributionControl: false, preferCanvas: false }).setView([60.85, 11.2], 9);
  L.control.zoom({ position: 'topleft' }).addTo(kart);
  L.control.attribution({ position: 'bottomleft', prefix: '<a href="https://leafletjs.com">Leaflet</a>' }).addTo(kart);
  const topo = L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png', {
    maxZoom: 20, maxNativeZoom: 18, attribution: '© <a href="https://www.kartverket.no/">Kartverket</a>', className: 'grunnkart',
  });
  const graa = L.tileLayer('https://cache.kartverket.no/v1/wmts/1.0.0/topograatone/default/webmercator/{z}/{y}/{x}.png', {
    maxZoom: 20, maxNativeZoom: 18, attribution: '© <a href="https://www.kartverket.no/">Kartverket</a>', className: 'grunnkart',
  });
  const flyfoto = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 20, maxNativeZoom: 19, attribution: 'Flyfoto © Esri, Maxar, Earthstar Geographics',
  });
  // ØK-kart: Kartverkets N5 Raster (etterfølgeren til Økonomisk kartverk 1:5000) med høydekurver (5 m), og de skannede
  // førsteutgavene av ØK (historiske, med gamle bonitetsmerker). Svart-hvitt – bestandsfargene legges gjennomsiktig over.
  const ok = lagOkLag(L, { lag: 'n5raster' }); const okForste = lagOkLag(L, { lag: 'n5raster_foerstegang' }); // js/ok-kart.js (UTM → kartet)
  // Satellitt: Kartverkets skyfrie Sentinel-2-mosaikker per sommer, med sammenligning av to år (satellitt.js).
  satellitt = lagSatellittVisning(kart);
  grunnkart = { graa, topo, ok, okForste, flyfoto, satellitt: satellitt.lag };
  const wms = (url, layers, navn) => L.tileLayer.wms(url, { layers, format: 'image/png', transparent: true, opacity: 0.6, attribution: `${navn} © NIBIO` });
  const overlays = {
    'SR16 Volum (NIBIO)': wms('https://wms.nibio.no/cgi-bin/sr16', 'SRRVOLMB', 'SR16'),
    'SR16 Treslag (NIBIO)': wms('https://wms.nibio.no/cgi-bin/sr16', 'SRRTRESLAG', 'SR16'),
    'SR16 Bonitet (NIBIO)': wms('https://wms.nibio.no/cgi-bin/sr16', 'SRRBONITET', 'SR16'),
    'SR16 Trehøyde (NIBIO)': wms('https://wms.nibio.no/cgi-bin/sr16', 'SRRHOYDEM', 'SR16'),
    'AR5 Arealtype (NIBIO)': wms('https://wms.nibio.no/cgi-bin/ar5', 'Arealtype', 'AR5'),
  };
  bratthetLag = L.featureGroup();
  // Markfuktighet og bratthet over bestandsfargene (egen pane, klikk går gjennom til bestandene)
  kart.createPane('analysePane'); kart.getPane('analysePane').style.zIndex = 430; kart.getPane('analysePane').style.pointerEvents = 'none';
  // Kommuneplan og reguleringsplaner (DiBK, nasjonalt arealplankart). Klikk i kartet viser formål og hensynssoner.
  const planWms = (k, navn) => L.tileLayer.wms(PLAN_KART[k].url, { layers: PLAN_KART[k].lag, format: 'image/png', transparent: true, opacity: 0.55, pane: 'analysePane', maxZoom: 20, attribution: `${navn} © kommunene / DiBK` });
  kpLag = planWms('kp', 'Kommuneplan'); rpLag = planWms('rp', 'Reguleringsplaner');
  // Markagrensa (markaloven) – Kartverket / Klima- og miljødepartementet.
  // Tegnes som en tynn stiplet linje uten fyll fra grensa i planen (S.marka). Uten den: bare grenselinja fra Kartverkets WMS.
  markaLag = L.featureGroup();
  // Eiendomsgrenser med gårds- og bruksnummer (Kartverket matrikkel, synlig fra ca. 1:40 000).
  naboLag = L.featureGroup();
  // NiN-naturtyper og arter av nasjonal forvaltningsinteresse (Miljødirektoratet). Klikk i kartet viser detaljer.
  ninLag = NATUR.lagKartlag(L, 'nin', { pane: 'analysePane' });
  artLag = NATUR.lagKartlag(L, 'art', { pane: 'analysePane' });
  artsfunnLag = L.layerGroup(); // rødlistede artsfunn fra Artskart (js/artsfilter.js)
  // Kulturminner (Riksantikvaren): lokaliteter, sikringssoner og ikoner. Klikk viser navn, vernestatus og lenker.
  kulturLag = L.tileLayer.wms(KULTUR.KART.url, { layers: KULTUR.KART.lag, format: 'image/png', transparent: true, opacity: 0.85, pane: 'analysePane', maxZoom: 20, attribution: 'Kulturminner © Riksantikvaren' });
  eiendomGrenseLag = eiendomGrenseLagRod(L, { pane: 'analysePane' }); // røde grenser (js/eiendomslag.js)
  kantsoneLag = L.layerGroup(); // 💧 15 m kantsone mot bekker, elver og vann (js/kantsone.js) – på som standard
  satAvvikLag = L.featureGroup();
  // Nyeste satellittbilder (Sentinel-2, sommeren i år eller i fjor) som fargebilde fra SkogIQ-serveren (sentinel2.js).
  s2Lag = L.tileLayer(`${SYNK_API}/api/sentinel2/bilde/${S2AAR}/{z}/{x}/{y}.png`, { minZoom: 13, maxNativeZoom: 16, maxZoom: 22, attribution: `Inneholder modifiserte Copernicus Sentinel-data ${S2AAR} (AWS Open Data)` });
  laserLag = L.layerGroup(); // 📡 trehøyde fra laser og flybilder (Kartverket, js/laserhoyde.js) – tegnes per blokk
  trehoydeLag = L.tileLayer(TH.flisUrl(SYNK_API), { minZoom: 11, maxNativeZoom: 17, maxZoom: 22, opacity: 0.8, pane: 'analysePane', attribution: TH.ATTRIBUSJON });
  fuktLag = L.tileLayer.wms(FUKT_WMS, { layers: FUKT_LAG, format: 'image/png', transparent: true, opacity: 0.75, pane: 'analysePane', attribution: 'Markfuktighet © NIBIO' });
  graa.addTo(kart);
  kantsoneLag.addTo(kart);
  markslagLag = L.featureGroup().addTo(kart);
  bestandLag = L.featureGroup().addTo(kart);
  // Tiltak med egen flate (sporlogg/tegnet) over bestandene. Klikk går gjennom til bestandene og identifiseres der.
  kart.createPane('tiltakPane'); kart.getPane('tiltakPane').style.zIndex = 420; kart.getPane('tiltakPane').style.pointerEvents = 'none';
  tiltaksflateLag = L.layerGroup().addTo(kart);
  // Nøkkelbiotoper (MiS) og miljøfigurer i eget lag over bestandene, synlig i alle faner. Klikk går gjennom til bestandene.
  kart.createPane('misPane'); kart.getPane('misPane').style.zIndex = 450; kart.getPane('misPane').style.pointerEvents = 'none';
  misLag = L.featureGroup().addTo(kart);
  // SVG-mønstre for markslagssymbolene (myr, impediment, …) og MiS-skravur – brukes av kartet via fill="url(#…)".
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${monsterDefs('ms').replace('</defs>', `${misMonster('mis')}</defs>`)}</svg>`);
  // 📌 Egne kartlag (GPX/KML/KMZ) over bestandene og MiS – klikkbare (popup med navn og opplysninger)
  kart.createPane('egneLagPane'); kart.getPane('egneLagPane').style.zIndex = 460;
  etikettLag = L.layerGroup();
  regLag = L.featureGroup().addTo(kart);
  lagKontroll = L.control.layers({ 'Topografisk (gråtone)': graa, 'Topografisk': topo, 'ØK-kart med høydekurver (N5)': ok, 'ØK førsteutgave (historisk)': okForste, 'Flyfoto': flyfoto, 'Satellitt (Sentinel-2, 2018–2025)': satellitt.lag }, { ...overlays, '💧 Kantsone 15 m mot bekker, elver og vann': kantsoneLag, '⛰ Bratthet – drivbarhet (Kartverket)': bratthetLag, '💧 Markfuktighet – våt mark (NIBIO)': fuktLag, '📡 Trehøyde fra laser (Kartverket)': laserLag, '🛰 Trehøyde fra satellitt (Meta/WRI)': trehoydeLag, '🛰 Avvik fra satellitt – gå gjennom': satAvvikLag, [`🛰 Satellittbilde sommeren ${S2AAR} (Sentinel-2, nyeste)`]: s2Lag, '🏘 Kommuneplan – arealformål og hensynssoner': kpLag, '📐 Reguleringsplaner': rpLag, '🌲 Markagrensa (Oslomarka)': markaLag, '🏠 Eiendomsgrenser og gnr/bnr (Kartverket)': eiendomGrenseLag, '🏡 Naboeiendommer – har eller mangler skogbruksplan': naboLag, '🌿 Naturtyper (NiN, Miljødirektoratet)': ninLag, '🦉 Arter av nasjonal forvaltningsinteresse': artLag, '🦋 Rødlistede artsfunn (Artskart)': artsfunnLag, '🏛 Kulturminner (Riksantikvaren)': kulturLag, 'Tiltaksflater (sporlogg/tegnet)': tiltaksflateLag, 'Nøkkelbiotoper (MiS)': misLag, 'Markslag – uproduktiv mark (AR5)': markslagLag, 'Bestand': bestandLag, 'Registreringer': regLag }, { position: 'topleft' }).addTo(kart);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(kart);
  // NiN-naturtyper og arter vises som standard i kartet i alle faner (som nøkkelbiotopene). Valget huskes.
  const NATUR_LS = 'skogiq-natur-lag';
  const lesNatur = () => { try { return localStorage.getItem(NATUR_LS); } catch { return null; } };
  if (lesNatur() !== '0') { ninLag.addTo(kart); artLag.addTo(kart); }
  const KULTUR_LS = 'skogiq-kultur-lag'; let kv = null; try { kv = localStorage.getItem(KULTUR_LS); } catch { /* privat modus */ }
  if (kv !== '0') kulturLag.addTo(kart);
  kart.on('overlayadd overlayremove', (e) => { if (e.layer === kulturLag) { try { localStorage.setItem(KULTUR_LS, kart.hasLayer(kulturLag) ? '1' : '0'); } catch { /* privat modus */ } } });
  kart.on('overlayadd overlayremove', (e) => { if (e.layer === ninLag || e.layer === artLag) { try { localStorage.setItem(NATUR_LS, kart.hasLayer(ninLag) || kart.hasLayer(artLag) ? '1' : '0'); } catch { /* privat modus */ } } });
  // Miljøfilteret (admin): skjulte kilder tas ut av kartet og lagvelgeren, og NiN/arter tegnes på nytt med nytt utvalg.
  const MILJO_KART = [[ninLag, 'nin', '🌿 Naturtyper (NiN, Miljødirektoratet)', () => lesNatur() !== '0'], [artLag, 'art', '🦉 Arter av nasjonal forvaltningsinteresse', () => lesNatur() !== '0'], [kulturLag, 'kultur', '🏛 Kulturminner (Riksantikvaren)', () => { try { return localStorage.getItem(KULTUR_LS) !== '0'; } catch { return true; } }]];
  const skjultAvFilter = new Set();
  const brukMiljofilter = () => {
    for (const [lag, id, navn, paa] of MILJO_KART) {
      if (!visMiljo(id)) { if (!skjultAvFilter.has(lag)) { skjultAvFilter.add(lag); lagKontroll.removeLayer(lag); if (kart.hasLayer(lag)) kart.removeLayer(lag); } continue; }
      if (skjultAvFilter.delete(lag)) { lagKontroll.addOverlay(lag, navn); if (paa()) lag.addTo(kart); }
      if (lag !== kulturLag && kart.hasLayer(lag)) lag.redraw();
    }
    // Eksterne tjenester som administrator har lagt til (js/miljo-eksterne.js). Valget huskes per tjeneste.
    const nokkel = JSON.stringify(eksterneTjenester().filter((t) => t.bruk?.kart));
    if (nokkel !== eksternNokkel) {
      eksternNokkel = nokkel;
      for (const l of eksterneLag) { lagKontroll.removeLayer(l); if (kart.hasLayer(l)) kart.removeLayer(l); }
      eksterneLag = [];
      for (const t of eksterneTjenester().filter((x) => x.bruk?.kart)) {
        const l = lagEksterntLag(L, t, tjenesteBase(), { pane: 'analysePane' }); l._skogiqEkstern = t.id; eksterneLag.push(l);
        lagKontroll.addOverlay(l, `${t.ikon} ${t.navn}`);
        let v = null; try { v = localStorage.getItem(`skogiq-ekstern-${t.id}`); } catch { /* privat modus */ }
        if (v === '1' || (v === null && t.visning?.standardPaa)) l.addTo(kart);
      }
    }
    try { tegnLegend(); } catch { /* kartet er ikke ferdig ennå */ }
  };
  let eksterneLag = []; let eksternNokkel = '';
  kart.on('overlayadd overlayremove', (e) => { if (e.layer?._skogiqEkstern) { try { localStorage.setItem(`skogiq-ekstern-${e.layer._skogiqEkstern}`, e.type === 'overlayadd' ? '1' : '0'); } catch { /* privat modus */ } } });
  vedMiljofilter(brukMiljofilter); hentMiljofilter(SYNK_API);

  // Plukking til bestands- eller tiltaksbøtta: trykket går til bestandet under, også når et annet kartlag (artsområder,
  // naturtyper, MiS) ligger over og ellers ville åpnet sin egen boks.
  kart.getContainer().addEventListener('click', (e) => {
    if (!(utvalgVisning?.plukker() || tiltaksutvalgVisning?.plukker()) || kartKlikk || deling || tegning) return;
    if (e.target.closest?.('.leaflet-control, .leaflet-popup, .leaflet-marker-icon, button, a')) return;
    const ll = kart.mouseEventToLatLng(e);
    const b = S.bestand.find((x) => x.geometri && punktIGeometri([ll.lng, ll.lat], x.geometri)); if (!b) return;
    e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault(); kart.closePopup();
    if (!utvalgVisning?.klikkBestand(b)) tiltaksutvalgVisning?.klikkBestand(b);
  }, true);
  kart.on('click', (e) => {
    if (kartKlikk) { kartKlikk(e.latlng); return; }
    if (deling) { leggTilDelepunkt(e.latlng); return; }
    if (tegning) { leggTilTegnepunkt(e.latlng); return; }
    hvaErHer(e.latlng);
  });
  kart.on('zoomend', () => { oppdaterEtiketter(); visMisMerker(); oppdaterNaboEtiketter(); });
  // Mens en infoboks er åpen, viker den lukkede tegnforklaringen (mobil), så boksene ikke ligger oppå hverandre.
  kart.on('popupopen', () => document.body.classList.add('popup-apen')); kart.on('popupclose', () => document.body.classList.remove('popup-apen'));
  kart.on('overlayadd overlayremove', () => { oppdaterEtiketter(); visMisMerker(); tegnLegend(); });
  kart.on('overlayadd overlayremove', (e) => { if (e.layer === artsfunnLag) kart.attributionControl[e.type === 'overlayadd' ? 'addAttribution' : 'removeAttribution']('Artsfunn © Artsdatabanken (CC BY 4.0)'); });
  kart.on('overlayadd', (e) => { if (e.layer === markaLag) tegnMarkaLag(); });
  kart.on('overlayadd', (e) => { if (e.layer === artsfunnLag) { if (S.artsfunn) tegnArtsfunn(); else hentArtsfunnForPlan(); } if (e.layer === bratthetLag) visBratthet(); if (e.layer === fuktLag) beregnFukt(); if (e.layer === satAvvikLag) { if (!S.satAvvik) kjorAvvik(); tegnSatAvvik(); } if (e.layer === s2Lag && kart.getZoom() < 13) melding('Zoom inn for å se satellittbildet.', 4000); if (e.layer === laserLag) { if (S.laserHentet && S.bestand.some((b) => b.laserhoyde)) tegnLaser(); else beregnLaser(); } if (e.layer === trehoydeLag) { beregnTrehoyde(); if (kart.getZoom() < 11) melding('Zoom inn for å se trehøyden i kartet.', 4000); } if ((e.layer === kpLag || e.layer === rpLag) && !S.arealplan) hentPlaner({ stille: true }); if (e.layer === naboLag) visNaboer(); });
  // På flyfoto tegnes bestandene som i skogbruksplankart: gule grenser og hvit tekst.
  kart.on('baselayerchange', (e) => {
    flyfotoAktiv = e.layer === flyfoto || e.layer === satellitt.lag; okAktiv = e.layer === ok || e.layer === okForste;
    kart.getContainer().classList.toggle('flyfoto', flyfotoAktiv); kart.getContainer().classList.toggle('ok-aktiv', okAktiv);
    oppdaterStiler();
  });
}

// Viser satellittbildet for året som grunnkart, sammenlignet med året før (glideren i kartet), og zoomer til bestandet.
function visSatellittAar(aar, b) {
  for (const l of [grunnkart.graa, grunnkart.topo, grunnkart.ok, grunnkart.okForste, grunnkart.flyfoto]) if (l && kart.hasLayer(l)) kart.removeLayer(l);
  okAktiv = false; kart.getContainer().classList.remove('ok-aktiv');
  const forrige = SATELLITT_AAR.includes(aar - 1) ? aar - 1 : null;
  satellitt.vis(aar, forrige); if (!kart.hasLayer(satellitt.lag)) satellitt.lag.addTo(kart);
  flyfotoAktiv = true; kart.getContainer().classList.add('flyfoto'); oppdaterStiler();
  if (b?.geometri) kart.fitBounds(L.geoJSON(b.geometri).getBounds(), { padding: [60, 60], maxZoom: 16 });
  melding(`Satellitt ${aar}${forrige ? ` – dra glideren nederst i kartet for å sammenligne med ${forrige}` : ''}.`);
}

function settValgtPunkt(ll) {
  if (valgtPunkt) valgtPunkt.setLatLng(ll); else valgtPunkt = L.circleMarker(ll, { radius: 6, color: css('--text'), weight: 2, fillOpacity: 0 }).addTo(kart);
}

let terrengCache = null;
// Tradisjonelle skogbruksplanfarger: I hvit, II gul, III lys grønn, IV grønn, V rød/oransje.
const HK_FARGER = ['#fcfdfe', '#f8f6a9', '#d9f6c7', '#9bd47f', '#ef9a7c'];
function rampe(verdi, min, maks) {
  const steg = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b'];
  if (verdi === null || verdi === undefined) return null;
  const t = Math.max(0, Math.min(1, (verdi - min) / (maks - min)));
  return steg[Math.round(t * (steg.length - 1))];
}
const TILTAK_FARGER = { hogst: '#eb6834', kultur: '#1baf7a', annet: '#2a78d6' };
const SKJOTSEL_FARGER = { ungskog: '#1baf7a', tynning: '#c99a00' }; let skjotselCache = null; // nullstilles ved hver tegning

function fargeFor(b) {
  const modus = $('#fargeEtter').value;
  if (modus === 'hogstklasse') { const h = hk(b); return h ? HK_FARGER[h - 1] : null; }
  if (modus === 'treslag') return css(`--ts-${(b.treslag || 'G').toLowerCase()}`);
  if (modus === 'bonitet') return rampe(b.bonitet, 6, 26);
  if (modus === 'vegetasjon') return b.vegetasjon?.kode ? vegFarge(b.vegetasjon.kode) : null;
  if (modus === 'volum') return rampe(startTilstand(b).volumDaa, 0, 45);
  if (modus === 'skjotsel') { const s = skjotselCache || (skjotselCache = (() => { const r = skjotselsbehov(S); return new Map([...r.ungskog.map((x) => [x.b.id, 'ungskog']), ...r.tynning.map((x) => [x.b.id, 'tynning'])]); })()); return SKJOTSEL_FARGER[s.get(b.id)] || null; }
  if (modus === 'tiltak') {
    const t = (b.tiltak || []).filter((x) => x.status !== 'utfort').sort((x, y) => x.aar - y.aar)[0];
    return t ? TILTAK_FARGER[TILTAKSTYPER[t.type]?.gruppe || 'annet'] : null;
  }
  if (/risiko$/.test(modus)) {
    const r = skogbrandVisning?.risiko(b.id, modus.replace('risiko', ''));
    return r ? r.nivaa.farge : null;
  }
  if (modus === 'terreng') {
    const d = terrengCache?.get(b.id)?.meter;
    return d === undefined || !Number.isFinite(d) ? null : rampe(d, 0, 1000);
  }
  if (modus === 'flater') {
    const t = flaterTidslinje(); if (!t) return null;
    const st = flateStatus(t.plan || S, t, b.id, flAarValgt);
    return st ? FLATE_FARGER[st] : null;
  }
  if (modus === 'framskrevet') {
    const fr = sikreFramskriving();
    const aar = Number($('#frAar').value);
    const h = fr.perBestand.get(b.id)?.[aar]?.hk;
    return h ? HK_FARGER[h - 1] : null;
  }
  return null;
}

const LEGEND_LS = 'skogiq-tegnforklaring'; let legendLukket = (() => { try { return localStorage.getItem(LEGEND_LS) !== 'apen'; } catch { return true; } })();
// Fargene bestandene har i kartet (etter «Farg etter»), som en liste – brukt av tegnforklaringen og PDF-utskriften.
// tom: ingen fyllfarge (bare kant). hint: liten forklaring under.
function fargePoster(modus = $('#fargeEtter').value) {
  const p = (farge, tekst) => ({ farge, tekst }); const tom = (tekst) => ({ farge: 'transparent', tekst, tom: true });
  let tittel = ''; let poster = []; let hint = '';
  if (modus === 'hogstklasse' || modus === 'framskrevet') {
    tittel = modus === 'framskrevet' ? `Hogstklasse i ${IAAR + Number($('#frAar').value)}` : 'Hogstklasse';
    poster = HOGSTKLASSER.map((h) => p(HK_FARGER[h - 1], HK_NAVN[h]));
    if (modus === 'hogstklasse' && S.bestand.some((b) => !hk(b))) poster.push(tom('Ukjent (mangler bonitet eller alder)'));
  } else if (modus === 'treslag') { tittel = 'Treslag'; poster = Object.entries(TRESLAG).map(([k, v]) => p(css(`--ts-${k.toLowerCase()}`), v)); }
  else if (modus === 'bonitet') { tittel = 'Bonitet (H40)'; poster = [6, 11, 17, 23, 26].map((v) => p(rampe(v, 6, 26), `${v}`)); }
  else if (modus === 'vegetasjon') {
    const koder = [...new Set(S.bestand.map((b) => b.vegetasjon?.kode).filter(Boolean))].sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
    tittel = 'Vegetasjonstype';
    poster = koder.map((k) => p(vegFarge(k), `${k} ${VEG_TYPER[k]?.navn || S.bestand.find((b) => b.vegetasjon?.kode === k).vegetasjon.navn}`));
    if (S.bestand.some((b) => !b.vegetasjon?.kode)) poster.push(tom('Ikke satt'));
    if (S.bestand.some((b) => b.vegetasjon?.kilde === 'anslag')) hint = 'Stiplet kant = anslått fra treslag og bonitet';
  } else if (modus === 'volum') { tittel = 'Volum m³/daa'; poster = [0, 10, 20, 30, 45].map((v) => p(rampe(v, 0, 45), v === 45 ? '45+' : `${v}`)); }
  else if (modus === 'terreng') { tittel = 'Avstand til bilvei'; poster = [0, 250, 500, 750, 1000].map((v) => p(rampe(v, 0, 1000), v === 1000 ? '1000 m +' : `${v} m`)); poster.push(tom('Ingen veier registrert')); }
  else if (/risiko$/.test(modus)) { tittel = $('#fargeEtter').selectedOptions[0].textContent; poster = [...RISIKONIVAA].reverse().map((n) => p(n.farge, n.navn)); hint = 'Se Skogbrand → Forebygging'; }
  else if (modus === 'skjotsel') { tittel = 'Skjøtselsbehov'; poster = [p(SKJOTSEL_FARGER.ungskog, 'Ungskogpleie (HK II)'), p(SKJOTSEL_FARGER.tynning, 'Tynning (HK III–IV)'), tom('Ikke behov, eller tiltak er planlagt')]; }
  else if (modus === 'flater') {
    const t = flaterTidslinje(); const r = t?.aar.find((x) => x.aar === flAarValgt);
    tittel = `Hogstflater ${flAarValgt}`; poster = [p(FLATE_FARGER.hogd, 'Hogges dette året'), p(FLATE_FARGER.aapen, 'Åpen flate (hogd, ungskog under 2 m)'), p(FLATE_FARGER.lukket, 'Lukket hogst dette året')];
    if (r) hint = `Største flate ${fmt(r.maksFlate, 1)} daa${t.grense ? ` (grense ${t.grense} daa)` : ''}. Velg år under Tiltak → Hogstflater år for år.`;
  } else if (modus === 'tiltak') { tittel = 'Første planlagte tiltak'; poster = [p(TILTAK_FARGER.hogst, 'Hogst'), p(TILTAK_FARGER.kultur, 'Skogkultur'), p(TILTAK_FARGER.annet, 'Annet'), tom('Ingen')]; }
  return { tittel, poster, hint };
}

// Kartlagene for kartbildet og PDF-en (kartbilde-ui.js): navn per lag (som i lagvelgeren), grunnkartet, lag som ikke
// skal med (valgt punkt, GPS-posisjon, markeringer mens man tegner), og tegnforklaring per lag.
const GRUNNKART_NAVN = { graa: 'Topografisk (gråtone)', topo: 'Topografisk', ok: 'ØK-kart (N5)', okForste: 'ØK førsteutgave', flyfoto: 'Flyfoto', satellitt: 'Satellitt (Sentinel-2)' };
function kartlagInfo() {
  const navn = new Map();
  for (const x of lagKontroll?._layers || []) if (x.overlay) navn.set(x.layer, x.name.replace(/^[^\p{L}\d]+/u, '').trim());
  for (const [l, n] of [[bestandLag, 'Bestand'], [etikettLag, 'Bestandsnummer'], [grenseLag, 'Eiendomsgrense'], [markslagLag, 'Uproduktiv mark'], [tiltaksflateLag, 'Tiltaksflater'],
    [misLag, 'Nøkkelbiotoper og miljøfigurer'], [teigLag, 'Teiger'], [juletreLag, 'Juletrær'], [skiltLag, 'Skiltplan'], [driftsvegLag, 'Driftsveg'], [hogstdataLag, 'Hogstdata fra maskin'],
    [stanfordLag, 'Hogstdata (StanForD)'], [veiVisning?.kartlag, 'Veier'], [regLag, 'Registreringer']]) if (l) navn.set(l, n);
  const nokkel = Object.keys(grunnkart).find((k) => grunnkart[k] && kart.hasLayer(grunnkart[k]));
  return {
    navn, grunnkartLag: grunnkart, grunnkart: { nokkel, navn: GRUNNKART_NAVN[nokkel] || '', lag: grunnkart[nokkel] },
    ignorer: [valgtPunkt, gpsMarkor, gpsSirkel, misMarkering, tegneLinje].filter(Boolean),
    legende: () => kartlagLegende(navn),
  };
}
// Tegnforklaring per kartlag (samme innhold som tegnforklaringen i kartet). alfa: lagets gjennomsiktighet i kartet.
function kartlagLegende(navn) {
  const ut = []; const p = (farge, tekst, ekstra = {}) => ({ farge, tekst, ...ekstra });
  const leg = (lag, tittel, poster) => { if (lag && kart.hasLayer(lag) && poster.length) ut.push({ navn: navn.get(lag), tittel, poster }); };
  const mis = misFigurer(S);
  leg(misLag, 'Miljø', [...(mis.some((f) => f.type === 'mis') ? [p('#c2187a', 'Nøkkelbiotop (MiS)', { alfa: 0.5 })] : []), ...(mis.some((f) => f.type === 'miljofigur') ? [p('#c2187a', 'Miljøfigur (bestand)', { type: 'stiplet' })] : [])]);
  leg(laserLag, 'Trehøyde fra laser', LH.SKALA.map((k) => p(k.farge, k.leg, { alfa: 0.8 })));
  leg(trehoydeLag, 'Trehøyde fra satellitt', TH.SKALA.map((k) => p(k.farge, k.leg, { alfa: 0.8 })));
  leg(fuktLag, 'Markfuktighet', FUKT_KLASSER.map((k) => p(k.farge, k.leg, { alfa: 0.75 })));
  if (S.artsfunn) leg(artsfunnLag, 'Rødlistede artsfunn', Object.entries(AF.KATEGORI).map(([k, v]) => p(v.farge, `${k} – ${v.navn}`)));
  if (S.kantsone?.geometri) leg(kantsoneLag, 'Vann', [p('#3b8fe8', `Kantsone mot bekk, elv og vann – ${S.kantsone.bredde || 15} m`, { alfa: 0.45 })]);
  leg(ninLag, 'Naturtyper', [p(NATUR.FARGE.nin, 'Naturtyper (NiN)', { alfa: 0.6 })]);
  leg(artLag, 'Arter', [p(NATUR.FARGE.art, 'Arter – funksjonsområder', { alfa: 0.6 })]);
  leg(kulturLag, 'Kulturminner', [p(KULTUR.FARGE, 'Kulturminner (Riksantikvaren)', { alfa: 0.85 })]);
  leg(naboLag, 'Naboeiendommer', Object.values(NABO.STATUS).map((st) => p(st.farge, st.navn, st.fyll ? { alfa: Math.max(0.3, st.fyll) } : { type: 'linje' })));
  const formal = (S.arealplan?.formal || []).slice(0, 6);
  const planPoster = formal.length ? formal.map((f) => p(f.farge, `${f.navn}${f.plan === 'rp' ? ' (reg.)' : ''}`, { alfa: 0.55 })) : ['lnfr', 'spredt', 'bolig', 'fritid', 'gronn', 'samferdsel'].map((g) => p(PLAN_GRUPPER[g].farge, PLAN_GRUPPER[g].navn, { alfa: 0.55 }));
  leg(kart.hasLayer(kpLag) ? kpLag : rpLag, 'Arealplaner', planPoster);
  leg(bratthetLag, 'Bratthet (helning)', BRATT_KLASSER.slice(1).map((k) => p(k.farge, k.navn, { alfa: 0.6 })));
  const vr = S.veier || {};
  const harBil = (vr.veier || []).some((v) => (VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei); const harTrak = (vr.veier || []).some((v) => !(VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei);
  leg(veiVisning?.kartlag, 'Veier', [...(harBil ? [p('#8a8a85', 'Bilvei', { type: 'linje' })] : []), ...(harTrak ? [p(VEISTIL.traktorvei.farge, 'Traktorvei', { type: 'stiplet' })] : []), ...(vr.stier?.length ? [p(VEISTIL.sti.farge, 'Sti', { type: 'stiplet' })] : [])]);
  const kat = [...new Set((S.markslag || []).map((f) => f.kategori))];
  leg(markslagLag, 'Uproduktiv mark', Object.keys(MARKSLAG).filter((k) => kat.includes(k)).map((k) => p(MARKSLAG[k].farge || '#ddd', MARKSLAG[k].kort)));
  const fl = kart.hasLayer(tiltaksflateLag) ? synligeTiltaksflater(S, { iAar: IAAR }) : [];
  leg(tiltaksflateLag, 'Tiltaksflater', [...(fl.some(({ t }) => t.status === 'utfort') ? [p('#1f8f5a', 'Utført (siste 2 år)', { alfa: 0.6 })] : []), ...(fl.some(({ t }) => t.status !== 'utfort') ? [p('#2a78d6', 'Planlagt', { alfa: 0.5 })] : [])]);
  return ut;
}

function tegnLegend() {
  const modus = $('#fargeEtter').value;
  const rad = (farge, tekst) => `<div><i style="background:${farge}${HK_FARGER.includes(farge) ? ';box-shadow:inset 0 0 0 1.5px #1b1c19' : ''}"></i>${esc(tekst)}</div>`;
  const fp = fargePoster(modus);
  let html = (fp.tittel && modus !== 'hogstklasse' && modus !== 'treslag' ? `<b>${esc(fp.tittel)}</b>` : '')
    + fp.poster.map((x) => rad(x.tom ? 'transparent;border:1px solid #999' : x.farge, x.tekst)).join('')
    + (fp.hint ? `<div class="hint" style="font-size:11px">${esc(fp.hint)}</div>` : '');
  const kat = [...new Set((S.markslag || []).map((f) => f.kategori))];
  const mis = misFigurer(S);
  if (mis.length && kart.hasLayer(misLag)) {
    html += `<b class="leg-tittel">Miljø</b>`;
    if (mis.some((f) => f.type === 'mis')) html += `<div><i style="${misLegendStil}"></i>Nøkkelbiotop (MiS)</div>`;
    if (mis.some((f) => f.type === 'miljofigur')) html += `<div><i style="${miljoLegendStil}"></i>Miljøfigur (bestand)</div>`;
  }
  const vr = S.veier || {};
  if (laserLag && kart.hasLayer(laserLag)) html += `<b class="leg-tittel">📡 Trehøyde fra laser</b>${LH.SKALA.map((k) => rad(k.farge, k.leg)).join('')}<div class="hint" style="font-size:11px">Kartverket: overflatemodell minus terreng fra nyeste laser eller flybilder. Under 2 m er ikke farget.</div>`;
  if (trehoydeLag && kart.hasLayer(trehoydeLag)) html += `<b class="leg-tittel">🛰 Trehøyde fra satellitt</b>${TH.SKALA.map((k) => rad(k.farge, k.leg)).join('')}<div class="hint" style="font-size:11px">Meta/WRI, beregnet med KI fra satellittbilder (ofte 2018–2020). Under 2 m er ikke farget.</div>`;
  if (fuktLag && kart.hasLayer(fuktLag)) html += `<b class="leg-tittel">💧 Markfuktighet (dybde til grunnvann)</b>${FUKT_KLASSER.map((k) => rad(k.farge, k.leg)).join('')}<div class="hint" style="font-size:11px">Over 1 m: tørt (ikke farget). Våt mark gir sporskader.</div>`;
  if (artsfunnLag && kart.hasLayer(artsfunnLag) && S.artsfunn) html += `<b class="leg-tittel">Rødlistede artsfunn</b>${Object.entries(AF.KATEGORI).map(([k, v]) => rad(v.farge, `${k} – ${v.navn}`)).join('')}<div class="hint" style="font-size:11px">Artskart, Artsdatabanken. Ingen funn ≠ ingen arter.</div>`;
  if (kantsoneLag && kart.hasLayer(kantsoneLag) && S.kantsone?.geometri) html += `<b class="leg-tittel">Vann</b>${rad('rgba(59,143,232,.45)', `Kantsone mot bekk, elv og vann – ${S.kantsone.bredde || 15} m${S.kantsone.bred ? `, ${S.kantsone.bred} m i edellauv-, høgstaude-, storbregne- og sumpskog` : ''}`)}`;
  if ((ninLag && kart.hasLayer(ninLag)) || (artLag && kart.hasLayer(artLag)) || (kulturLag && kart.hasLayer(kulturLag))) html += `<b class="leg-tittel">Natur og kulturminner</b>${kart.hasLayer(ninLag) ? rad(NATUR.FARGE.nin, 'Naturtyper (NiN) – mørkere = høyere kvalitet') : ''}${kart.hasLayer(artLag) ? rad(NATUR.FARGE.art, 'Arter – funksjonsområder') : ''}${kart.hasLayer(kulturLag) ? rad(KULTUR.FARGE, 'Kulturminner (Riksantikvaren)') : ''}<div class="hint" style="font-size:11px">Klikk i kartet for naturtype, art og faktaark.</div>`;
  if (naboLag && kart.hasLayer(naboLag)) {
    const o = naboData?.oppsummert;
    html += `<b class="leg-tittel">🏡 Naboeiendommer</b>${Object.entries(NABO.STATUS).map(([k, st]) => rad(`${st.farge}${st.fyll ? '' : ';background:transparent;border:2px solid ' + st.farge}`, `${st.navn}${o ? ` (${o[k].antall})` : ''}`)).join('')}<div class="hint" style="font-size:11px">${naboStatus ? esc(naboStatus) : 'Klikk på en eiendom – mangler den plan, kan du lage den.'}</div>`;
  }
  if ((kpLag && kart.hasLayer(kpLag)) || (rpLag && kart.hasLayer(rpLag))) {
    const vis = (S.arealplan?.formal || []).slice(0, 6);
    html += `<b class="leg-tittel">🏘 Arealplaner</b>${vis.length ? vis.map((f) => rad(f.farge, `${f.navn}${f.plan === 'rp' ? ' (reg.)' : ''}`)).join('') : ['lnfr', 'spredt', 'bolig', 'fritid', 'gronn', 'samferdsel'].map((g) => rad(PLAN_GRUPPER[g].farge, PLAN_GRUPPER[g].navn)).join('')}<div class="hint" style="font-size:11px">Skravur = hensynssone. Klikk i kartet for formål og planer.</div>`;
  }
  if (kart.hasLayer(bratthetLag)) html += `<b class="leg-tittel">⛰ Bratthet (helning)</b>${BRATT_KLASSER.slice(1).map((k) => rad(k.farge, k.navn)).join('')}<div class="hint" style="font-size:11px">Over 50 %: ikke drivbart med vanlige skogsmaskiner.</div>`;
  const harBil = (vr.veier || []).some((v) => (VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei); const harTrak = (vr.veier || []).some((v) => !(VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei);
  if (harBil || harTrak || vr.stier?.length) {
    const strek = (farge, monster, h = 3) => `<i style="height:${h}px;align-self:center;background:${monster ? `repeating-linear-gradient(90deg, ${farge} 0 ${monster[0]}px, transparent ${monster[0]}px ${monster[0] + monster[1]}px)` : farge}"></i>`;
    html += '<b class="leg-tittel">Veier</b>'
      + (harBil ? `<div>${strek('#8a8a85', null, 4)}Bilvei</div>` : '')
      + (harTrak ? `<div>${strek(VEISTIL.traktorvei.farge, [6, 3])}Traktorvei</div>` : '')
      + (vr.stier?.length ? `<div>${strek(VEISTIL.sti.farge, [2, 4])}Sti</div>` : '');
  }
  if (kat.length && kart.hasLayer(markslagLag)) html += `<b class="leg-tittel">Uproduktiv mark</b>${Object.keys(MARKSLAG).filter((k) => kat.includes(k)).map((k) => `<div>${symbolRute(k)} ${esc(MARKSLAG[k].kort)}</div>`).join('')}`;
  if (kart.hasLayer(tiltaksflateLag)) {
    const fl = synligeTiltaksflater(S, { iAar: IAAR });
    if (fl.length) html += `<b class="leg-tittel">Tiltaksflater</b>${fl.some(({ t }) => t.status === 'utfort') ? '<div><i style="background:#1f8f5a;opacity:.6;box-shadow:inset 0 0 0 1.5px #0d4d30"></i>Utført (siste 2 år)</div>' : ''}${fl.some(({ t }) => t.status !== 'utfort') ? '<div><i style="background:repeating-linear-gradient(45deg,#2a78d6 0 3px,#cfe0f7 3px 6px);box-shadow:inset 0 0 0 1.5px #1d4f91"></i>Planlagt</div>' : ''}<div class="hint" style="font-size:11px">Klikk i flaten for å se tiltaket</div>`;
  }
  html += andreVisning?.legend() || '';
  const seksjoner = (html.match(/<b[ >]/g) || []).length || (html ? 1 : 0);
  $('#kartLegend').innerHTML = html ? `<button type="button" class="legend-knapp" aria-expanded="${!legendLukket}"><span aria-hidden="true">🗺</span> Tegnforklaring${legendLukket && seksjoner > 1 ? ` <span class="legend-antall">${seksjoner}</span>` : ''} <span class="legend-pil" aria-hidden="true">${legendLukket ? '▸' : '▾'}</span></button><div class="legend-innhold" ${legendLukket ? 'hidden' : ''}>${html}</div>` : '';
  $('#kartLegend').classList.toggle('apen', !legendLukket);
}

// Flater registrert på tiltakene i valgt bestand (sporlogg eller tegnet), vist over bestandet.
let tiltaksflateLag = null; let valgtTiltakId = null;
function tegnTiltaksflater() {
  if (!tiltaksflateLag) return;
  tiltaksflateLag.clearLayers();
  for (const { t } of synligeTiltaksflater(S, { iAar: IAAR })) L.geoJSON(t.dekning, { pane: 'tiltakPane', style: tiltakStil(t, t.id === valgtTiltakId), interactive: false }).addTo(tiltaksflateLag);
}
// 🔎 «Her ligger»: ett klikk i kartet gir én samlet boks med det som finnes i punktet – tiltak, bestand og
// uproduktiv mark med en gang, og naturtyper, arter, kulturminner og arealplan når de er hentet. Bestandet markeres i
// kartet og i Bestand-fanen, men panelet bytter ikke fane av seg selv. Tomme kilder vises ikke.
let hvaNr = 0;
function hvaErHer(ll) {
  const nr = ++hvaNr; settValgtPunkt(ll);
  const pt = [ll.lng, ll.lat];
  const b = S.bestand.find((x) => x.geometri && punktIGeometri(pt, x.geometri)) || null;
  const ms = kart.hasLayer(markslagLag) ? (S.markslag || []).find((f) => f.geometri && MARKSLAG[f.kategori] && punktIGeometri(pt, f.geometri)) : null;
  const h = kart.hasLayer(tiltaksflateLag) ? treffVed(S, ll.lat, ll.lng, { iAar: IAAR }) : { tiltak: [], bestand: b };
  const best = h.bestand || b;
  if (best && best.id !== valgtId) velgBestand(best.id, { zoom: false });
  // 🔎 Alle andre objekter fra planen i punktet (js/kartinfo.js): natur og miljø, veier og stier, registreringer, skifter
  const andre = objekterIPunkt(S, pt, { toleranse: 14 * meterPerPiksel(ll.lat, kart.getZoom()), utelat: new Set(['bestand', 'markslag']), iAar: IAAR });
  const KI_KNAPP = { miljo: ['pefc', 'Åpne i PEFC'], vei: ['veier', 'Åpne i Veier'], jord: ['skifteplan', 'Åpne skifteplanen'] };
  const andreHtml = () => (andre.length ? `<div class="hva-andre"><div class="hva-andre-tittel">${best || ms || h.tiltak.length ? 'Også her' : 'Her ligger'} (${andre.length})</div>${kartinfoListe(andre, { esc, knapper: (x) => `${KI_KNAPP[x.gruppe] ? `<button type="button" class="knapp liten" data-ki-fane="${KI_KNAPP[x.gruppe][0]}">${KI_KNAPP[x.gruppe][1]}</button>` : ''}${x.type === 'sti' && x.objekt.kilde === 'tegnet' ? `<button type="button" class="knapp liten fare" data-ki-slett-sti="${esc(x.id)}">Slett sti</button>` : ''}` })}</div>` : '');
  const div = document.createElement('div'); div.className = 'hva-her';
  div.addEventListener('click', (e) => {
    const f = e.target.closest('[data-ki-fane]')?.dataset.kiFane; if (f) { kart.closePopup(); visFane(f); return; }
    const sid = e.target.closest('[data-ki-slett-sti]')?.dataset.kiSlettSti;
    if (sid && confirm('Slette stien?')) { S.veier.stier = (S.veier.stier || []).filter((x) => x.id !== sid); kart.closePopup(); endret({ kart: false }); veiVisning?.oppdater(); melding('Stien er slettet.'); }
  });
  // Innholdet byttes ut ved klikk. Leaflet ser da ikke lenger at klikket var i popupen og lukker den – stopp klikket her.
  L.DomEvent.disableClickPropagation(div); div.addEventListener('click', (e) => e.stopPropagation());
  const hoved = document.createElement('div'); const ekstra = document.createElement('div'); ekstra.className = 'hva-ekstra'; div.append(hoved, ekstra);
  const bestandRad = (x) => { const k = hk(x); return `<div class="hva-rad"><i style="background:${fargeFor(x) || 'var(--surface-2)'}"></i><div><b>Bestand ${esc(x.nr)}</b>${(() => { const m = misForBestand(S, x); return m ? ` <span class="ki-merke ki-mis-${m.status}">${m.status === 'nei' ? '🚫 Ikke hogst' : m.status === 'delvis' ? '⚠ Delvis nøkkelbiotop' : '🌿 Hensyn til nøkkelbiotop'}</span>` : x.miljo ? ' <span class="hva-merke">miljøfigur</span>' : ''; })()}<small>${esc([TRESLAG[x.treslag], x.bonitet ? `bonitet ${x.bonitet}` : '', k ? `HK ${HK_ROMERTALL[k]}` : '', x.alder != null ? `${x.alder} år` : '', x.volumDaa != null ? `${fmt(x.volumDaa, 1)} m³/daa` : '', `${fmt(x.areal, 1)} daa`].filter(Boolean).join(' · '))}</small></div></div>`; };
  const markRad = (f) => `<div class="hva-rad">${symbolRute(f.kategori)}<div><b>${esc(MARKSLAG[f.kategori].navn)}</b><small>${esc([f.nr ? `figur ${f.nr}` : '', `${fmt(f.areal, 1)} daa`, f.ar5?.treslag && f.ar5.treslag !== 'Ikke tresatt' ? f.ar5.treslag.toLowerCase() : '', f.ar5?.grunnforhold ? f.ar5.grunnforhold.toLowerCase() : ''].filter(Boolean).join(' · '))}</small></div></div>`;
  const standard = () => {
    valgtTiltakId = null; tegnTiltaksflater();
    hoved.innerHTML = `${best ? bestandRad(best) : ''}${ms ? markRad(ms) : ''}${best ? '<div class="knapperad hva-knapper"><button type="button" class="knapp liten primar" data-hva="bestand">Åpne bestandet</button><button type="button" class="knapp liten" data-hva="zoom">Zoom</button></div>' : ''}${andreHtml()}`;
    hoved.onclick = (e) => { const k = e.target.closest('[data-hva]')?.dataset.hva; if (k === 'bestand') { kart.closePopup(); velgBestand(best.id, { zoom: false }); visFane('bestand'); if (erMobil()) settArk('halv'); } if (k === 'zoom') { kart.closePopup(); velgBestand(best.id); } };
  };
  // Tiltaksflater i punktet: liste med tiltakene og bestandet, og et kort per tiltak.
  const liste = () => {
    valgtTiltakId = null; tegnTiltaksflater();
    hoved.innerHTML = `<div class="treff-liste">${h.tiltak.map(({ b: tb, t }, i) => `<button type="button" data-treff="${i}"><span class="treff-ikon ${t.status === 'utfort' ? 'utfort' : 'planlagt'}"></span><span><b>${esc(tiltakNavn(t))}</b><small>${esc(tiltakLinje(tb, t))} · bestand ${esc(tb.nr)}</small></span></button>`).join('')}
      ${best ? `<button type="button" data-treff="bestand"><span class="treff-ikon bestand"></span><span><b>Bestand ${esc(best.nr)}</b><small>${esc(TRESLAG[best.treslag] || '')}${best.bonitet ? ` · bonitet ${esc(best.bonitet)}` : ''} · ${fmt(best.areal, 1)} daa</small></span></button>` : ''}</div>${ms ? markRad(ms) : ''}${andreHtml()}`;
    hoved.onclick = (e) => {
      const v = e.target.closest('[data-treff]')?.dataset.treff; if (v == null) return;
      if (v === 'bestand') { kart.closePopup(); velgBestand(best.id, { zoom: false }); visFane('bestand'); return; }
      kort(Number(v));
    };
  };
  const kort = (i) => {
    const { b: tb, t } = h.tiltak[i]; valgtTiltakId = t.id; tegnTiltaksflater();
    const utfort = t.status === 'utfort';
    hoved.innerHTML = `<b>${esc(tiltakNavn(t))}</b> <span class="hint">${utfort ? 'utført' : 'planlagt'}</span>
      <dl class="treff-dl">${tiltakDetaljer(tb, t).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${t.kommentar ? `<p class="hint" style="margin:4px 0">${esc(t.kommentar)}</p>` : ''}
      <div class="knapperad" style="margin:6px 0 0"><button type="button" class="knapp liten primar" data-k="endre">✎ Endre</button><button type="button" class="knapp liten" data-k="utfort">${utfort ? 'Angre utført' : '✓ Utført'}</button><button type="button" class="knapp liten" data-k="bestand">Bestand ${esc(tb.nr)}</button>${h.tiltak.length > 1 || best ? '<button type="button" class="knapp liten" data-k="tilbake">← Tilbake</button>' : ''}</div>`;
    hoved.onclick = (e) => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      if (k === 'endre') { kart.closePopup(); aapneTiltakDialog(tb, t); }
      if (k === 'utfort') { settUtfort(tb, t, !utfort); endret({ kart: true }); if (valgtId === tb.id) visDetalj(); kort(i); }
      if (k === 'bestand') { kart.closePopup(); velgBestand(tb.id, { zoom: false }); visFane('bestand'); }
      if (k === 'tilbake') liste();
    };
  };
  if (h.tiltak.length === 1 && !best) kort(0); else if (h.tiltak.length) liste(); else standard();
  const harHoved = !!hoved.innerHTML.trim();
  const plan = !!kpLag && (kart.hasLayer(kpLag) || kart.hasLayer(rpLag));
  const hent = punktLagAktive();
  if (!harHoved && !hent) return;
  let popup = null;
  const apne = () => { popup = L.popup({ maxWidth: 340, minWidth: 250, maxHeight: Math.max(240, innerHeight - (erMobil() ? 260 : 240)), className: 'hva-pop', autoPanPaddingTopLeft: erMobil() ? [16, 180] : [60, 175], autoPanPaddingBottomRight: erMobil() ? [16, 24] : [40, 60] }).setLatLng(ll).setContent(div).openOn(kart).on('remove', () => { if (valgtTiltakId) { valgtTiltakId = null; tegnTiltaksflater(); } }); };
  if (harHoved || plan) apne();
  // Boksen vokser når en rad åpnes eller ekstra data kommer – flytt kartet så hele boksen er synlig.
  const juster = () => { if (!popup) return; popup.update(); popup._adjustPan?.(); };
  div.addEventListener('toggle', juster, true);
  if (!hent) return;
  if (popup) ekstra.innerHTML = '<p class="hint hva-laster">Henter natur, kulturminner og planer …</p>';
  Promise.all([
    plan ? planPunktHtml(ll) : '',
    kart.hasLayer(ninLag) ? naturPunktHtml(ll, 'nin', { stille: true }) : '',
    kart.hasLayer(artLag) ? naturPunktHtml(ll, 'art', { stille: true }) : '',
    kart.hasLayer(kulturLag) ? kulturPunktHtml(ll, { stille: true }) : '',
  ]).then((deler) => {
    if (nr !== hvaNr) return;
    const html = deler.filter(Boolean).map((x) => `<section class="hva-del">${x}</section>`).join('');
    if (!html) { if (popup) { if (harHoved) ekstra.remove(); else ekstra.innerHTML = '<p class="hint">Ingen registreringer i dette punktet.</p>'; popup.update(); } return; }
    ekstra.innerHTML = html;
    if (!popup) apne(); else juster();
  });
}
// Kobling mellom lister og kart: bestandet under musepekeren i en tabell eller liste utheves i kartet, og radene for
// bestandet under musepekeren i kartet utheves i listene. Attributtene under bærer bestand-id i listene.
const BESTAND_ATTR = ['data-bestand', 'data-id', 'data-vis', 'data-bestand-vis', 'data-rk-bestand', 'data-st-best', 'data-sb-bestand', 'data-jt-best', 'data-hs-bestand', 'data-tk-b', 'data-sok-bestand', 'data-kb-best', 'data-kb-b', 'data-stolpe-befaring'];
let hoverId = null;
function restil(id) { const lag = lagPerBestand.get(id); const b = id && finnBestand(id); if (!lag || !b) return; const st = stilFor(b); lag.setStyle(st); sistStil.set(lag, JSON.stringify(st)); }
function settHover(id) {
  if (id === hoverId) return;
  const gammel = hoverId; hoverId = id; restil(gammel); restil(id);
  if (id) lagPerBestand.get(id)?.bringToFront(); else if (valgtId) lagPerBestand.get(valgtId)?.bringToFront();
}
function bestandIdFra(el) {
  for (let x = el; x && x !== document.body; x = x.parentElement) {
    if (x.closest?.('.leaflet-container')) return null;
    for (const a of BESTAND_ATTR) { const v = x.getAttribute?.(a); if (v && lagPerBestand.has(v)) return v; }
  }
  return null;
}
function markerRader(id, pa) {
  document.querySelectorAll('.kart-hover').forEach((x) => x.classList.remove('kart-hover'));
  if (!pa || !id) return;
  const sel = BESTAND_ATTR.map((a) => `[${a}="${CSS.escape(id)}"]`).join(',');
  document.querySelectorAll(sel).forEach((x) => { if (!x.closest('.leaflet-container')) (x.closest('.tiltak-rad, tr, .motor-endring, .rad, li') || x).classList.add('kart-hover'); });
}
const venterForyngelse = (b) => (S.tiltaksforslag || []).some((t) => t.bestandId === b.id);

function stilFor(b) {
  const farge = fargeFor(b);
  if (b.id === hoverId) return { color: '#00a3e0', weight: 4.5, opacity: 1, dashArray: null, fillColor: farge || '#00a3e0', fillOpacity: farge ? 0.85 : 0.25 };
  const valgt = b.id === valgtId; const vs = valgModus && kartUtvalg?.type ? bestandStatus(S, kartUtvalg, b) : null;
  if (!valgt && !vs && utvalgVisning?.markert(b.id)) return { color: UTVALG_FARGE, weight: 3, opacity: 1, dashArray: null, fillColor: UTVALG_FARGE, fillOpacity: 0.5 };
  const tum = !valgt && !vs && tiltaksutvalgVisning?.markert(b);
  if (tum) return { color: TILTAKSUTVALG_FARGE, weight: 3, opacity: 1, dashArray: tum === 'del' ? '5 4' : null, fillColor: TILTAKSUTVALG_FARGE, fillOpacity: tum === 'del' ? 0.1 : 0.5 };
  const ut = uthevet.has(b.id) || vs === 'valgt'; const kand = vs === 'kandidat';
  if (kand && !valgt) return { color: '#ff6a00', weight: 2.5, opacity: 0.95, dashArray: '6 5', fillColor: fargeFor(b) || '#999', fillOpacity: fargeFor(b) ? 0.7 : 0.08 };
  if (vs === 'valgt' && !valgt) return { color: '#ff6a00', weight: 3, opacity: 0.95, dashArray: null, fillColor: '#ff6a00', fillOpacity: 0.45 };
  // Foryngelse etter hogst som venter på bekreftelse: grønn stiplet kant.
  if (!valgt && !ut && venterForyngelse(b)) return { color: '#12a150', weight: 3.5, opacity: 1, dashArray: '7 5', fillColor: farge || '#999', fillOpacity: !farge ? 0.15 : 0.75 };
  return {
    color: valgt ? (flyfotoAktiv ? '#36e0ff' : '#ffd400') : ut ? '#ff6a00' : flyfotoAktiv ? '#e6e04b' : '#1b1c19', weight: valgt ? 3.5 : ut ? 3 : flyfotoAktiv ? 1.6 : 1.2, opacity: 0.9,
    fillColor: farge || '#999', fillOpacity: !farge ? 0.08 : flyfotoAktiv ? 0.3 : okAktiv ? 0.5 : HK_FARGER.includes(farge) ? 0.85 : 0.7,
    // Anslått vegetasjonstype vises med stiplet kant, kartlagt med heltrukken.
    ...($('#fargeEtter').value === 'vegetasjon' && b.vegetasjon?.kilde === 'anslag' && !valgt ? { dashArray: '4 3' } : { dashArray: null }),
  };
}

// Nøkkelbiotoper (MiS) og miljøfigurer – felles stil fra miljokart.js.
let misNokkel = '';
function tegnMis(bareVedEndring = false) {
  const nokkel = misFigurer(S).map((f) => `${f.id}:${f.type}:${f.areal.toFixed(2)}`).join('|');
  if (bareVedEndring && nokkel === misNokkel) return;
  misNokkel = nokkel;
  misLag.clearLayers();
  const { flater, merker } = misKartlag(L, misFigurer(S), { pane: 'misPane', klikk: (ll) => { if (kartKlikk) { kartKlikk(ll); return; } hvaErHer(ll); } });
  flater.addTo(misLag); misMerker = merker; visMisMerker();
}
function visMisMerker() {
  if (!misMerker) return;
  const vis = kart.getZoom() >= 12 && kart.hasLayer(misLag);
  if (vis && !misLag.hasLayer(misMerker)) misMerker.addTo(misLag);
  if (!vis && misLag.hasLayer(misMerker)) misLag.removeLayer(misMerker);
}

let grenseLag = null;
function tegnMarkslag() {
  markslagLag.clearLayers();
  for (const f of S.markslag || []) {
    const m = MARKSLAG[f.kategori]; if (!m || !f.geometri) continue;
    const l = L.geoJSON(f.geometri, { style: { color: '#5b5346', weight: 0.8, opacity: 0.8, fillColor: symbolFyll(f.kategori), fillOpacity: 0.95 } });
    l.on('click', (e) => { L.DomEvent.stopPropagation(e); if (kartKlikk) { kartKlikk(e.latlng); return; } if (deling) { leggTilDelepunkt(e.latlng); return; } if (tegning) { leggTilTegnepunkt(e.latlng); return; } const b = S.bestand.find((x) => x.geometri && punktIGeometri([e.latlng.lng, e.latlng.lat], x.geometri)); if (b && utvalgVisning?.klikkBestand(b)) return; if (b && tiltaksutvalgVisning?.klikkBestand(b)) return; if (valgModus && b && kartVelg(b)) return; hvaErHer(e.latlng); });
    l.addTo(markslagLag);
  }
}

function tegnBestandKart(zoom = false) {
  tegnMarkslag(); tegnArtsfunn();
  bestandLag.clearLayers(); lagPerBestand.clear(); etikettLag.clearLayers(); etikettPerBestand.clear();
  if (bratthetLag && kart.hasLayer(bratthetLag) && bratthetFor !== S) visBratthet(); // annen plan lastet: tegn bratthet på nytt
  terrengCache = $('#fargeEtter').value === 'terreng' && veiVisning ? veiVisning.terrengtransport() : null; skjotselCache = null;
  if (grenseLag) { grenseLag.remove(); grenseLag = null; }
  if (S.eiendom.grense) {
    grenseLag = L.geoJSON(S.eiendom.grense, { style: { color: '#d03b3b', weight: 2.5, dashArray: '8 5', fill: false }, interactive: false }).addTo(kart);
  }
  oppdaterTeiger(); tegnTeigLag();
  for (const b of S.bestand) {
    if (!b.geometri) continue;
    const lag = L.geoJSON(b.geometri, { style: () => stilFor(b) });
    lag.on('click', (e) => { L.DomEvent.stopPropagation(e); if (kartKlikk) { kartKlikk(e.latlng); return; } if (deling) { leggTilDelepunkt(e.latlng); return; } if (tegning) { leggTilTegnepunkt(e.latlng); return; } if (utvalgVisning?.klikkBestand(b)) return; if (tiltaksutvalgVisning?.klikkBestand(b)) return; if (valgModus && kartVelg(b)) return; hvaErHer(e.latlng); });
    lag.on('mouseover', () => markerRader(b.id, true)); lag.on('mouseout', () => markerRader(b.id, false));
    lag.addTo(bestandLag);
    lagPerBestand.set(b.id, lag);
    const pt = etikettPunkt(b.geometri);
    if (pt) etikettPerBestand.set(b.id, L.tooltip({ permanent: true, direction: 'center', className: 'bestand-etikett', interactive: false }).setLatLng([pt[1], pt[0]]).setContent(etikettHtml(b)).addTo(etikettLag));
  }
  tegnMis();
  oppdaterEtiketter();
  tegnLegend();
  tegnTiltaksflater();
  if (zoom) zoomTilAlle();
}

// Stil og etikett settes bare når de faktisk er endret – setContent på en etikett tvinger nettleseren til å
// beregne layout på nytt, og med mange bestand ga det merkbar heng ved hvert klikk.
const sistStil = new WeakMap(); const sistEtikett = new WeakMap();
function oppdaterStiler() {
  tegnMis(true);
  terrengCache = $('#fargeEtter').value === 'terreng' && veiVisning ? veiVisning.terrengtransport() : null; skjotselCache = null;
  for (const b of S.bestand) {
    const lag = lagPerBestand.get(b.id); if (lag) { const st = stilFor(b); const k = JSON.stringify(st); if (sistStil.get(lag) !== k) { lag.setStyle(st); sistStil.set(lag, k); } }
    const et = etikettPerBestand.get(b.id); if (et) { const h = etikettHtml(b); if (sistEtikett.get(et) !== h) { et.setContent(h); sistEtikett.set(et, h); } }
  }
  tegnLegend();
}

// Etikett som i skogbruksplankart: bestandsnr, hogstklasse/ treslag+bonitet og areal (daa).
function etikettHtml(b) {
  const h = hk(b);
  const ts = b.treslag ? `${b.treslag}${b.bonitet ?? ''}` : '';
  const k = h ? tetthet(b, { inn: inn(), hk: h }).klasse : null;
  return `<b>${esc(b.nr || '?')}</b><span class="mer">${h || '–'}${k || ''}/ ${esc(ts)}</span><span class="mer">${fmt(b.areal || 0, 2)}</span>`;
}
function oppdaterEtiketter() {
  const z = kart.getZoom();
  const vis = z >= 14 && kart.hasLayer(bestandLag);
  if (vis && !kart.hasLayer(etikettLag)) etikettLag.addTo(kart);
  if (!vis && kart.hasLayer(etikettLag)) etikettLag.remove();
  kart.getContainer().classList.toggle('etiketter-full', z >= 15);
  if (!vis) return;
  // Små flater på skjermen får bare bestandsnummer, eller ingen etikett, så etikettene ikke flyter over hverandre.
  for (const [id, t] of etikettPerBestand) {
    const el = t.getElement(); const lag = lagPerBestand.get(id); if (!el || !lag) continue;
    const bb = lag.getBounds(); const a = kart.latLngToLayerPoint(bb.getNorthWest()); const b = kart.latLngToLayerPoint(bb.getSouthEast());
    const bredde = Math.abs(b.x - a.x); const hoyde = Math.abs(b.y - a.y);
    el.classList.toggle('etikett-liten', bredde < 64 || hoyde < 48);
    el.classList.toggle('etikett-skjult', bredde < 22 || hoyde < 16);
  }
}

// Avgrensningsboks for den åpne planen.
function bboxFor() { return bbox([...S.bestand.map((b) => b.geometri), S.eiendom.grense].filter(Boolean)); }
function zoomTilAlle() {
  const bb = bbox([...S.bestand.map((b) => b.geometri), S.eiendom.grense]);
  if (bb) kart.fitBounds([[bb[1], bb[0]], [bb[3], bb[2]]], synligPadding(kart, 20));
}

// ---------------------------------------------------------------- tegning og redigering av grenser
let tegning = false; let tegnePunkter = []; let tegneLinje = null;
function startTegning() {
  avsluttGrenseRedigering();
  tegning = true; tegnePunkter = [];
  kart.doubleClickZoom.disable();
  $('#tegnHjelp').hidden = false;
  kart.getContainer().style.cursor = 'crosshair';
}
function leggTilTegnepunkt(ll) {
  tegnePunkter.push([ll.lng, ll.lat]);
  const lls = tegnePunkter.map(([x, y]) => [y, x]);
  if (tegneLinje) tegneLinje.setLatLngs(lls); else tegneLinje = L.polygon(lls, { color: '#ffd400', weight: 2, dashArray: '4 4', fillOpacity: 0.1 }).addTo(kart);
}
// 🌿 Vis nøkkelbiotopene i og inntil bestandet i kartet (markeres en stund, sammen med bestandet).
let misMarkering = null;
function visMisIKart(b) {
  const m = misForBestand(S, b); if (!m?.figurer.length) return;
  misMarkering?.remove();
  misMarkering = L.featureGroup([
    ...m.figurer.map((o) => L.geoJSON(o.geometri, { interactive: false, style: { color: '#c2187a', weight: 3, dashArray: '6 4', fillColor: '#c2187a', fillOpacity: 0.25 } })),
    ...(b.geometri ? [L.geoJSON(b.geometri, { interactive: false, style: { color: '#ffd400', weight: 3, fill: false } })] : []),
  ]).addTo(kart);
  kart.fitBounds(misMarkering.getBounds(), { ...synligPadding(kart, 40), maxZoom: 17 });
  setTimeout(() => { misMarkering?.remove(); misMarkering = null; }, 12000);
}

// ✏ Tegn traktorvei eller sti (js/tegn-linje.js): klikk langs linjen; punkter nær en vei/sti festes til den.
let linjeTegning = null; // { type, punkter, linje, festet: [] }
function startLinjeTegning(type) {
  avsluttGrenseRedigering(); if (tegning) stoppTegning(); stoppLinjeTegning();
  linjeTegning = { type, punkter: [], linje: null, merker: [] };
  kartKlikk = leggTilLinjepunkt; kart.doubleClickZoom.disable(); kart.getContainer().style.cursor = 'crosshair';
  $('#linjeHjelp').hidden = false; oppdaterLinjeHjelp();
}
function oppdaterLinjeHjelp() {
  const t = linjeTegning; if (!t) return; const n = t.punkter.length;
  $('#linjeHjelp .tekst').textContent = n < 2 ? `${LINJETYPER[t.type].navn}: klikk langs ${t.type === 'sti' ? 'stien' : 'traktorveien'} i kartet. Punkter nær en vei eller sti festes til den.` : `${LINJETYPER[t.type].navn}: ${fmt(lengdeLinje(t.punkter))} m. Dobbeltklikk eller trykk «Fullfør».`;
  $('#linjeAngre').disabled = !n; $('#linjeFerdig').disabled = n < 2;
}
const lengdeLinje = (p) => p.slice(1).reduce((s, q, i) => s + kart.distance([p[i][1], p[i][0]], [q[1], q[0]]), 0);
function leggTilLinjepunkt(ll) {
  const t = linjeTegning; if (!t) return;
  const { punkt, festet } = festPunkt([ll.lng, ll.lat], S.veier, { ekstra: t.punkter.length > 2 ? [{ type: 'LineString', coordinates: t.punkter.slice(0, -1) }] : [] });
  t.punkter.push(punkt);
  const lls = t.punkter.map(([x, y]) => [y, x]);
  const farge = t.type === 'sti' ? '#b8402e' : '#8a5a2b';
  if (t.linje) t.linje.setLatLngs(lls); else t.linje = L.polyline(lls, { color: farge, weight: 4, dashArray: t.type === 'sti' ? '1 7' : '10 6', lineCap: 'round', interactive: false }).addTo(kart);
  t.merker.push(L.circleMarker([punkt[1], punkt[0]], { radius: festet ? 6 : 4, color: '#fff', weight: 2, fillColor: festet ? '#ffd400' : farge, fillOpacity: 1, interactive: false }).addTo(kart));
  if (festet && t.punkter.length > 1) melding('Festet til eksisterende vei/sti.', 1500);
  oppdaterLinjeHjelp();
}
function angreLinjepunkt() {
  const t = linjeTegning; if (!t?.punkter.length) return;
  t.punkter.pop(); t.merker.pop()?.remove();
  if (t.linje) t.linje.setLatLngs(t.punkter.map(([x, y]) => [y, x]));
  oppdaterLinjeHjelp();
}
function stoppLinjeTegning() {
  const t = linjeTegning; if (!t) return;
  t.linje?.remove(); t.merker.forEach((m) => m.remove());
  linjeTegning = null; if (kartKlikk === leggTilLinjepunkt) kartKlikk = null;
  $('#linjeHjelp').hidden = true; kart.doubleClickZoom.enable(); kart.getContainer().style.cursor = '';
}
function fullforLinjeTegning() {
  const t = linjeTegning; if (!t) return;
  if (t.punkter.length < 2) { melding('Sett minst to punkter.'); return; }
  const ny = leggTilLinje(S, t.type, t.punkter, { nyId });
  stoppLinjeTegning();
  endret({ kart: false }); veiVisning?.oppdater();
  melding(t.type === 'sti' ? `${ny.navn} lagt inn (${fmt(ny.lengde)} m). Klikk på stien for å slette den.` : `${ny.navn} lagt inn (${fmt(ny.lengde)} m). Navn, klasse og tilstand endres i Veier-fanen.`, 4500);
}

function stoppTegning() {
  tegning = false; $('#tegnHjelp').hidden = true; kart.doubleClickZoom.enable(); kart.getContainer().style.cursor = '';
  if (tegneLinje) { tegneLinje.remove(); tegneLinje = null; }
}
function fullforTegning() {
  if (tegnePunkter.length < 3) { melding('Du må sette minst tre punkter.'); return; }
  const ring = [...tegnePunkter, tegnePunkter[0]];
  const geom = { type: 'Polygon', coordinates: [ring] };
  const nesteNr = S.bestand.reduce((m, b) => Math.max(m, parseInt(b.nr, 10) || 0), 0) + 1;
  const b = normaliserBestand({ nr: String(nesteNr) }, geom, arealM2(geom) / 1000, IAAR);
  b.hogstklasse = null;
  S.bestand.push(b);
  stoppTegning();
  endret({ kart: true });
  velgBestand(b.id); visFane('bestand');
  melding(`Bestand ${b.nr} opprettet (${fmt(b.areal, 1)} daa). Fyll inn data under.`);
}

let redigerMarkorer = [];
function startGrenseRedigering(b) {
  avsluttGrenseRedigering();
  if (!b.geometri || b.geometri.type !== 'Polygon') { melding('Kun enkle polygoner kan redigeres.'); return; }
  const ring = b.geometri.coordinates[0].slice(0, -1);
  const ikon = L.divIcon({ className: '', html: '<div style="width:12px;height:12px;background:#ffd400;border:2px solid #111;border-radius:50%"></div>', iconSize: [12, 12], iconAnchor: [6, 6] });
  ring.forEach((pt, i) => {
    const m = L.marker([pt[1], pt[0]], { draggable: true, icon: ikon }).addTo(kart);
    m.on('drag', () => {
      const ll = m.getLatLng(); ring[i] = [ll.lng, ll.lat];
      b.geometri = { type: 'Polygon', coordinates: [[...ring, ring[0]], ...b.geometri.coordinates.slice(1)] };
      lagPerBestand.get(b.id)?.clearLayers().addData(b.geometri);
    });
    m.on('dragend', () => { b.areal = runde(arealM2(b.geometri) / 1000, 2); endret({ kart: true }); visDetalj(); startGrenseRedigering(b); });
    redigerMarkorer.push(m);
  });
  melding('Dra de gule punktene for å flytte grensen. Trykk «Ferdig» når du er ferdig.', 5000);
}
function avsluttGrenseRedigering() { redigerMarkorer.forEach((m) => m.remove()); redigerMarkorer = []; }

// ---------------------------------------------------------------- dele et bestand i to med en tegnet linje
let deling = null; // { b, punkter, linje, forhandsvis, res }
let sisteDeling = null; // for «Angre deling»
const DEL_FARGER = ['#ff8a3d', '#36e0ff'];
function startDeling(b) {
  if (!b.geometri || !/Polygon/.test(b.geometri.type)) { melding('Bestandet har ingen flate i kartet som kan deles.'); return; }
  avsluttGrenseRedigering(); if (tegning) stoppTegning(); stoppLinjeTegning();
  deling = { b, punkter: [], linje: null, forhandsvis: L.layerGroup().addTo(kart), res: null };
  kart.doubleClickZoom.disable();
  kart.getContainer().style.cursor = 'crosshair';
  $('#delHjelp').hidden = false; $('#delFerdig').disabled = true;
  $('#delHjelp .tekst').textContent = `Del bestand ${b.nr}: klikk punkter for en linje tvers over bestandet.`;
  if (erMobil()) settArk('lav');
  const lag = lagPerBestand.get(b.id); if (lag) kart.fitBounds(lag.getBounds(), { ...synligPadding(kart, 60), maxZoom: 18 });
}
function tegnDeling() {
  const d = deling; const lls = d.punkter.map(([x, y]) => [y, x]);
  if (d.linje) d.linje.setLatLngs(lls); else d.linje = L.polyline(lls, { color: '#d03b3b', weight: 3, dashArray: '6 5', interactive: false }).addTo(kart);
  d.forhandsvis.clearLayers();
  d.punkter.forEach(([x, y]) => L.circleMarker([y, x], { radius: 4, color: '#fff', weight: 2, fillColor: '#d03b3b', fillOpacity: 1, interactive: false }).addTo(d.forhandsvis));
  d.res = d.punkter.length >= 2 ? delFlate(d.b.geometri, d.punkter) : null;
  if (d.res?.deler) {
    d.res.deler.forEach((g, i) => L.geoJSON(g, { interactive: false, style: { color: DEL_FARGER[i], weight: 3, fillColor: DEL_FARGER[i], fillOpacity: 0.35 } }).addTo(d.forhandsvis));
    const [a, b] = d.res.deler.map((g) => arealM2(g) / 1000);
    $('#delHjelp .tekst').textContent = `Bestand ${d.b.nr} deles i ${fmt(a, 1)} daa (oransje) og ${fmt(b, 1)} daa (blå).`;
  } else {
    $('#delHjelp .tekst').textContent = d.punkter.length < 2 ? `Del bestand ${d.b.nr}: klikk punkter for en linje tvers over bestandet.` : d.res.feil;
  }
  $('#delFerdig').disabled = !d.res?.deler;
}
function leggTilDelepunkt(ll) {
  const p = [ll.lng, ll.lat]; const sist = deling.punkter.at(-1);
  if (sist && Math.abs(sist[0] - p[0]) < 1e-9 && Math.abs(sist[1] - p[1]) < 1e-9) return; // dobbeltklikk gir to like punkter
  deling.punkter.push(p); tegnDeling();
}
function stoppDeling() {
  if (!deling) return;
  deling.linje?.remove(); deling.forhandsvis.remove();
  deling = null; $('#delHjelp').hidden = true;
  kart.doubleClickZoom.enable(); kart.getContainer().style.cursor = '';
}
function fullforDeling() {
  if (!deling?.res?.deler) { melding(deling?.res?.feil || 'Tegn en linje tvers over bestandet først.'); return; }
  const { b, res } = deling;
  const for_ = klon(b);
  const [ga, gb] = res.deler;
  const ny = {
    ...klon(b), id: nyId('b'), nr: nyttNr(b.nr, S.bestand.map((x) => x.nr)), geometri: gb, areal: runde(arealM2(gb) / 1000, 2),
    tiltak: (b.tiltak || []).map((t) => ({ ...klon(t), id: nyId('t') })),
    merknad: [b.merknad, `Delt fra bestand ${b.nr} ${new Date().toLocaleDateString('nb-NO')}`].filter(Boolean).join('. '),
  };
  b.geometri = ga; b.areal = runde(arealM2(ga) / 1000, 2);
  S.bestand.splice(S.bestand.indexOf(b) + 1, 0, ny);
  sisteDeling = { for: for_, nyId: ny.id };
  stoppDeling();
  endret({ kart: true });
  velgBestand(b.id, { zoom: false }); visFane('bestand');
  melding(`Bestand ${b.nr} er delt: ${fmt(b.areal, 1)} daa beholdt, ${fmt(ny.areal, 1)} daa ble bestand ${ny.nr}. Rediger data for hver del under.`, 6000);
}
function angreDeling() {
  if (!sisteDeling) return;
  const i = S.bestand.findIndex((x) => x.id === sisteDeling.for.id);
  if (i < 0) { sisteDeling = null; return; }
  S.bestand[i] = sisteDeling.for;
  S.bestand = S.bestand.filter((x) => x.id !== sisteDeling.nyId);
  const id = sisteDeling.for.id; sisteDeling = null;
  endret({ kart: true }); velgBestand(id, { zoom: false });
  melding('Delingen er angret.');
}

// ---------------------------------------------------------------- faner
let kommuneVisning = null; let arcgisVisning = null;
let veiVisning = null; let transportVisning = null; /* 🚛 tømmertransport (js/transport-ui.js) */ let sokVisning = null; /* 🔎 egenskapssøk (js/sok-ui.js) */ let egneLagVisning = null; // 📌 egne kartlag (GPX/KML/KMZ, js/egne-lag-ui.js)
let pefcVisning = null;
let utvalgVisning = null; // utvalgsbøtte i Bestand-fanen (utvalg-ui.js)
let tiltaksutvalgVisning = null; // tiltaksbøtte i Tiltak › Tiltaksplan (tiltaksutvalg-ui.js)
let verdiVisning = null; let takstVisning = null; let sosialDeling = null; let skogkarakter = null; let tommerVisning = null; let ajourVisning = null; let hurtigTilbud = null; let maaling = null; let nettverk = null;
let aiVisning = null;
let skogbrandVisning = null;
let skifteplanVisning = null;
const FANE_TITLER = { planer: 'Planer', hjem: 'Start', nettverk: 'Nettverk', kommune: 'Kommuneanalyse', oversikt: 'Skogoversikt', jordoversikt: 'Jordoversikt', husdyroversikt: 'Husdyroversikt', gardsoversikt: 'Gårdsoversikt', bestand: 'Bestand', tiltak: 'Tiltak', framskriving: 'Framskriving', veier: 'Veier', verdi: 'Verdiberegning', rapporter: 'Rapporter', skogbrand: 'Skogbrand', skifteplan: 'Skifteplan', ksl: 'KSL', karbon: 'Karbon', klima: 'Klimabalanse', tilskudd: 'Tilskudd', eudr: 'EUDR', pefc: 'PEFC skogstandard', ai: 'Spør AI', felt: 'Felt', data: 'Data og oppsett' };
const erMobil = () => window.matchMedia('(max-width: 860px)').matches;
function settArk(tilstand) { $('#panel').dataset.ark = tilstand; }
// Kapittel i brukerveiledningen for hver fane («?» i panelets overskrift).
const HJELP_FOR_FANE = { planer: 'kom-i-gang', hjem: 'kom-i-gang', nettverk: 'nettverk', oversikt: 'kom-i-gang', jordoversikt: 'miljo', husdyroversikt: 'miljo', gardsoversikt: 'kom-i-gang', kommune: 'kommune', bestand: 'bestand', tiltak: 'tiltak', framskriving: 'verdi', veier: 'veier', verdi: 'verdi', rapporter: 'rapporter', skogbrand: 'miljo', skifteplan: 'miljo', ksl: 'miljo', karbon: 'miljo', klima: 'karbon', tilskudd: 'kom-i-gang', eudr: 'pefc', pefc: 'miljo', ai: 'data', felt: 'felt', data: 'data' };
// 🧭 Område i menylinja (js/driftsomrader.js MENY): Skog, Jord, Husdyr eller Gården. Hvert område viser bare sine
// egne faner pluss fellesfanene, og starter på sitt eget dashboard. Valget huskes i nettleseren.
const OMRADE_LS = 'skogiq-omrade';
let omrade = (() => { try { const o = localStorage.getItem(OMRADE_LS); return MENY[o] ? o : 'skog'; } catch { return 'skog'; } })();
const UNDER_TITLER = { skifter: 'Skifter', gjodsling: 'Gjødsling', sproyting: 'Plantevern', maskin: 'Maskin', krav: 'Krav', husdyr: 'Dyr og fjøs', 'husdyr-gjodsel': 'Husdyrgjødsel', 'husdyr-for': 'Fôr og beite', 'husdyr-mattilsynet': 'Mattilsynet', 'husdyr-tilskudd': 'Produksjonstilskudd' };
function settOmrade(o, { gaa = false } = {}) {
  if (!MENY[o]) return;
  if (o !== omrade) { omrade = o; try { localStorage.setItem(OMRADE_LS, o); } catch { /* privat modus */ } }
  brukMeny();
  if (gaa) visFane(MENY[omrade].start);
}
const visStart = () => visFane(MENY[omrade]?.start || 'oversikt');
// Viser fanene for området i menylinja, i rekkefølgen fra MENY (CSS order), med fellesfanene over og under.
function brukMeny() {
  const synlige = synligeOmrader(S); if (!synlige.includes(omrade)) omrade = synlige[0];
  $$('.omrader [data-omrade]').forEach((b) => { b.hidden = !synlige.includes(b.dataset.omrade); const er = b.dataset.omrade === omrade; b.classList.toggle('aktiv', er); b.setAttribute('aria-selected', String(er)); });
  const sk = driftSkjulte(S); const liste = MENY[omrade].faner; const rolleAlltid = alltidForRolle();
  $$('.faner button[data-fane]').forEach((b) => {
    const f = b.dataset.fane; const n = faneNokkel(f, b.dataset.under); const felles = FELLES_FANER.indexOf(f);
    const i = liste.indexOf(n);
    if (rolleAlltid.has(f)) { b.hidden = false; b.style.order = 100; return; } // 🏠 rollens faste faner (startside.js ALLTID)
    b.hidden = sk.faner.has(f) || sk.underfaner.has(b.dataset.under) || (felles < 0 && i < 0) || (felles < 0 && kompaktSkjuler(f));
    b.style.order = felles === 0 ? -10 : felles === 1 ? -9 : felles > 0 ? 100 + felles : i;
  });
  const topp = $('.faner [data-skille="topp"]'); if (topp) topp.style.order = -5;
  const bunn = $('.faner [data-skille="bunn"]'); if (bunn) bunn.style.order = 99;
  $('.rail').dataset.aktivtOmrade = omrade;
}
// 🏠 Startside per rolle (js/startside.js). «Kompakt meny»: menylinja viser bare fanene for rollene til brukeren
// (fellesfanene alltid). «Åpne på startsiden»: appen starter her i stedet for på skogoversikten. Begge huskes i nettleseren.
const KOMPAKT_LS = 'skogiq-kompakt-meny'; const START_LS = 'skogiq-start';
const lesLs = (k, std) => { try { return localStorage.getItem(k) ?? std; } catch { return std; } };
const skrivLs = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat modus */ } };
function alltidForRolle() { const { roller, valgt } = START.rollerFor(innloggetBruker()); return valgt ? START.alltidFaner(roller) : new Set(); }
function kompaktSkjuler(fane) {
  if (lesLs(KOMPAKT_LS, '0') !== '1') return false;
  const { roller, valgt } = START.rollerFor(innloggetBruker()); if (!valgt) return false;
  return !START.kjerneFaner(roller).has(fane);
}
function tegnHjem() {
  const el = $('#hjemInnhold'); if (!el || $('#fane-hjem').hidden) return;
  const meg = innloggetBruker() || {};
  const sk = driftSkjulte(S);
  const alleFaner = [...new Map($$('.faner button[data-fane]').filter((b) => !['planer', 'hjem'].includes(b.dataset.fane) && (alltidForRolle().has(b.dataset.fane) || !sk.faner.has(b.dataset.fane)) && !sk.underfaner.has(b.dataset.under)).map((b) => { const n = faneNokkel(b.dataset.fane, b.dataset.under); return [n, [n, b.querySelector('span')?.textContent || b.title]]; })).values()];
  el.innerHTML = START.startsideHtml({ meg, S, iAar: IAAR, alleFaner, kompakt: lesLs(KOMPAKT_LS, '0') === '1', startHer: lesLs(START_LS, 'hjem') === 'hjem' });
  // Nettverket for aktørene og rådgiverne: antall skogeiere, signaler og uleste meldinger.
  const nett = $$('[data-hjem-nett]', el); if (!nett.length || !meg.registrering) return;
  fetch(`${SYNK_API}/api/nettverk`, { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return; const aktive = (d.koblinger || []).filter((k) => k.status === 'aktiv' && k.jegEr === 'aktor').length; const sig = (d.signaler || []).filter((x) => !x.interessert).length;
    const t = [`🤝 <b>${aktive} skogeier${aktive === 1 ? '' : 'e'}</b> i nettverket ditt.`, sig ? `${sig} skogeier${sig === 1 ? '' : 'e'} i fylket mangler innkjøper eller entreprenør.` : '', d.ulest ? `<b>${d.ulest} ulest${d.ulest === 1 ? '' : 'e'} melding${d.ulest === 1 ? '' : 'er'}.</b>` : '', d.forespørsler ? `<b>${d.forespørsler} ny${d.forespørsler === 1 ? '' : 'e'} forespørsel${d.forespørsler === 1 ? '' : 'er'}.</b>` : ''].filter(Boolean).join(' ');
    for (const p of nett) { p.innerHTML = `${t} <a href="#" data-gaa="nettverk">Åpne nettverket ›</a>`; p.hidden = false; }
  }).catch(() => {});
}
document.addEventListener('change', (e) => {
  const k = e.target.closest('[data-hjem]'); if (!k) return;
  if (k.dataset.hjem === 'kompakt') { skrivLs(KOMPAKT_LS, k.checked ? '1' : '0'); brukMeny(); melding(k.checked ? 'Menyen viser nå bare verktøyene for rollen din. Resten finner du under «Alle verktøy» på startsiden.' : 'Menyen viser alle verktøyene igjen.'); }
  if (k.dataset.hjem === 'start') skrivLs(START_LS, k.checked ? 'hjem' : 'kart');
});
document.addEventListener('click', (e) => { if (e.target.closest('[data-hjem="profil"]')) { e.preventDefault(); $('[data-profil-knapp]')?.click(); } });
for (const h of ['skogiq-innlogget', 'skogiq-profil']) window.addEventListener(h, () => { brukMeny(); tegnHjem(); });

// Marker aktiv knapp i menylinja (fane, eller fane:underfane for Skifteplan).
function merkAktiv(navn, under = null) {
  $$('.faner button[data-fane]').forEach((b) => b.classList.toggle('aktiv', b.dataset.fane === navn && (!b.dataset.under || b.dataset.under === under)));
  $('#faneTittel').textContent = (navn === 'skifteplan' && UNDER_TITLER[under]) || FANE_TITLER[navn] || navn;
}
// Skifteplan bytter underfane selv (lenker inni fanen): menylinja og området følger etter.
function vedUnderfane(under) {
  if ($('#fane-skifteplan').hidden) return;
  const o = omradeFor('skifteplan', under); if (o && o !== omrade) settOmrade(o);
  merkAktiv('skifteplan', under);
}
function tegnOmrader() {
  const vis = (id, f) => { const el = $(`#${id}`); if (el && !el.closest('.fane').hidden) el.innerHTML = f(S, IAAR); };
  vis('jordOversikt', jordHtml); vis('husdyrOversikt', husdyrHtml); vis('gardOversikt', gardHtml);
}
// Ny bruker (eller etter «Slett alle mine data») uten planer: bare «Lag skogbruksplan» er tilgjengelig til en plan er laget.
function settMaaLagePlan(paa) {
  maaLagePlan = !!paa; document.body.classList.toggle('maa-lage-plan', maaLagePlan);
  const el = $('#forstePlan'); if (el) el.hidden = !maaLagePlan;
  if (maaLagePlan) { visFane('planer'); if (!erMobil()) setTimeout(() => $('#genKommune')?.focus({ preventScroll: true }), 50); }
}
const erSkogeierEllerUkjent = (meg) => { const r = meg?.roller?.length ? meg.roller : (meg?.profil?.roller || []); return !r.length || r.includes('skogeier'); };
async function sjekkForstePlan(meg) {
  if (!meg?.bruker || sky.feil || harInnhold(S) || S.eiendom?.grense) return;
  if ((await minePlaner()).length || sky.bruk?.antall) return;
  if (erSkogeierEllerUkjent(meg) || location.hash === '#ny-plan') settMaaLagePlan(true);
}
function visFane(navn, { under = null } = {}) {
  if (String(navn).includes(':')) [navn, under] = navn.split(':');
  if (maaLagePlan && navn !== 'planer') { navn = 'planer'; under = null; } // ny bruker uten data: lag en plan først
  if (navn === 'skifteplan') {
    // Uten underfane: bli i området (Husdyr → Dyr og fjøs, ellers den aktive jord-underfanen).
    const naa = skifteplanVisning?.aktivUnderfane?.() || 'skifter';
    if (!under) under = omrade === 'husdyr' ? (naa.startsWith('husdyr') ? naa : 'husdyr') : (naa.startsWith('husdyr') ? 'skifter' : naa);
    if (driftSkjulte(S).underfaner.has(under)) under = null;
  }
  const rolleFane = alltidForRolle().has(navn); // 🏠 rollens faste faner gjelder i alle områdene
  if (!rolleFane && driftSkjulte(S).faner.has(navn)) navn = MENY[omrade]?.start || 'oversikt'; // 🧭 fanen hører til et driftsområde som er slått av
  if (!rolleFane && driftSkjulte(S).faner.has(navn)) navn = 'gardsoversikt';
  const o = rolleFane ? null : omradeFor(navn, under); if (o && o !== omrade) settOmrade(o);
  const hk = $('#panelHjelp'); if (hk) hk.dataset.hjelp = HJELP_FOR_FANE[navn] || 'kom-i-gang';
  registrerBruk('fane', navn); // bruksstatistikk for administrator (innlogging.js)
  if (deling && navn !== 'bestand') stoppDeling();
  if (pefcVisning) { if (navn === 'pefc') setTimeout(() => pefcVisning.vis(), 0); else pefcVisning.skjul(); }
  if (skogbrandVisning) { if (navn === 'skogbrand') setTimeout(() => skogbrandVisning.vis(), 0); else skogbrandVisning.skjul(); }
  if (navn === 'data') setTimeout(() => arcgisVisning?.tegn(), 0);
  if (skifteplanVisning) { if (navn === 'skifteplan') { if (under) skifteplanVisning.underfane(under); setTimeout(() => skifteplanVisning.vis(), 0); } else skifteplanVisning.skjul(); }
  veiVisning?.synlig(navn !== 'kommune');
  if (navn === 'veier') { veiVisning?.vis(); transportVisning?.vis(); } else transportVisning?.skjul();
  if (kommuneVisning) { if (navn === 'kommune') kommuneVisning.vis(); else { kommuneVisning.skjul(); tegnLegend(); } }
  $('.kartverktoy').hidden = navn === 'kommune';
  $$('.fane').forEach((f) => { f.hidden = f.id !== `fane-${navn}`; });
  if (utvalgVisning) { utvalgVisning.settSynlig(navn === 'bestand'); tiltaksutvalgVisning?.settSynlig(navn === 'tiltak'); oppdaterStiler(); }
  if (navn !== 'tiltak' && navn !== 'karbon' && navn !== 'bestand' && uthevet.size) { uthevet = new Set(); oppdaterStiler(); } // bestand: treff fra egenskapssøket
  if (navn === 'tiltak' && !$('#oppdragPanel').hidden) oppdragVisning?.tegn();
  if (navn === 'data') { hprVisning?.tegn(); tegnAjourPanel(); }
  if (navn === 'ksl') kslVisning?.vis();
  if (navn === 'karbon') karbonVisning?.vis();
  if (navn === 'klima') klimaVisning?.tegn();
  if (navn === 'tilskudd') tilskuddVisning?.tegn();
  if (navn === 'eudr') eudrVisning?.tegn();
  if (navn === 'framskriving') tegnFramskriving();
  if (navn === 'verdi') { verdiVisning?.tegn(); takstVisning?.tegn(); tommerVisning?.tegn(); }
  if (navn === 'nettverk') nettverk?.vis(); else nettverk?.skjul();
  if (navn === 'ai') aiVisning?.vis();
  if (navn === 'rapporter') tegnRapportKort();
  if (navn === 'planer') { tegnPlanListe(); lastKommuner(); }
  merkAktiv(navn, navn === 'skifteplan' ? (under || skifteplanVisning?.aktivUnderfane?.()) : null);
  if (/oversikt$/.test(navn)) tegnOmrader();
  if (navn === 'hjem') tegnHjem();
  $('.panel-innhold').scrollTop = 0;
  if (erMobil() && $('#panel').dataset.ark === 'lav') settArk('halv');
  if (!erMobil() && document.body.classList.contains('panel-skjult')) $('#panelLukk').click();
  setTimeout(() => kart.invalidateSize(), 50);
}

// ---------------------------------------------------------------- 🧭 driftsområder (js/driftsomrader.js)
// Skjuler fanene for skog, jord eller husdyr når eiendommen ikke bruker dem, og viser valget øverst i Oversikt.
function brukDrift() {
  const sk = driftSkjulte(S);
  brukMeny();
  const aktiv = $('.faner button.aktiv'); if (!aktiv || aktiv.hidden || sk.faner.has(aktiv.dataset.fane)) visStart();
  const l = $('#driftLinje'); if (l) l.innerHTML = `<span class="hint">Viser</span> <b>${esc(driftTekst(S))}</b> <button type="button" class="knapp liten" data-drift-velg title="Velg hvilke deler av løsningen du vil se for denne eiendommen">Tilpass</button>`;
}
async function velgDrift({ forste = false } = {}) {
  const valg = await velgDriftsomrader(S, { forste }); if (!valg) return;
  settDrift(S, valg); lagreSnart(); brukDrift(); skifteplanVisning?.tegn?.();
  melding(`Viser nå: ${driftTekst(S)}. Endre når som helst med «Tilpass» øverst i Gården › Oversikt.`);
}
// Spør én gang per eiendom (ikke for demoen), når ingen annen dialog er åpen.
function sporDriftOmNodvendig(forsok = 0) {
  if (driftValgt(S) || /fiktiv/i.test(S.eiendom?.navn || '') || !(S.bestand?.length || S.skifteplan || S.markslag?.length)) return;
  if (document.querySelector('dialog[open]')) { if (forsok < 20) setTimeout(() => sporDriftOmNodvendig(forsok + 1), 3000); return; }
  velgDrift({ forste: true });
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-drift-velg]')) { e.preventDefault(); velgDrift(); } });

// ---------------------------------------------------------------- oversikt
function tegnInnsikt() {
  const liste = lagInnsikt(S, { iAar: IAAR, pefcFunn: pefcVisning?.funn(), motorEndringer: S.motor ? aktuelleEndringer().filter((e) => e.leggTil.length || e.fjern.length).length : 0, skogbrand: { ...skadeOppsummering(S), brann: S.skogbrand?.data?.brann?.dager?.[0]?.nivaa || null }, skifteplan: skifteplanVisning?.oppsummering() || null, ksl: kslVisning?.varsler() || [], karbon: karbonVisning?.varsler() || [], terrengtransport: S.veier?.veier?.length && veiVisning ? veiVisning.terrengtransport() : null, maksTerreng: veiVisning?.maks() ?? 500 });
  $('#innsikt').hidden = !liste.length;
  $('#innsiktListe').innerHTML = liste.slice(0, 4).map((i) => `<div class="innsikt-kort" style="--farge:${i.farge}"><span class="prikk"></span><div><b>${esc(i.tittel)}</b><span>${esc(i.tekst)}</span></div>${i.handling ? `<span class="innsikt-knapper"><button type="button" class="knapp liten" data-innsikt="${esc(i.handling.id)}">${esc(i.handling.tekst)}</button>${i.handling2 ? `<button type="button" class="knapp liten" data-innsikt="${esc(i.handling2.id)}">${esc(i.handling2.tekst)}</button>` : ''}</span>` : ''}</div>`).join('');
}

function utforHandling(id) {
  const [type, verdi] = id.split(/:(.*)/s);
  if (type === 'fane') visFane(verdi);
  else if (type === 'foresla') { visFane('tiltak'); kjorMotor(motorForhand || S.motor || {}); }
  else if (type === 'bestand') { velgBestand(verdi); visFane('bestand'); }
  else if (type === 'farge') { $('#fargeEtter').value = verdi; oppdaterStiler(); if (erMobil()) settArk('lav'); }
  else if (type === 'skjotsel') leggInnSkjotsel(verdi);
}
// «Legg inn tiltak» fra innsikten: ungskogpleie eller tynning i bestandene som trolig trenger det (js/skjotsel.js).
function leggInnSkjotsel(type) {
  const forslag = skjotselsTiltak(skjotselsbehov(S), type, IAAR); if (!forslag.length) return;
  const navn = type === 'ungskog' ? 'ungskogpleie' : 'tynning';
  if (!confirm(`Legge inn ${navn} som planlagt tiltak i ${forslag.length} bestand? Du kan endre eller slette tiltakene under Tiltak.`)) return;
  const naa = new Date().toISOString();
  for (const { bid, tiltak } of forslag) { const b = finnBestand(bid); if (b) (b.tiltak ||= []).push({ ...tiltak, id: nyId('t'), endret: naa }); }
  endret({ kart: true }); melding(`${forslag.length} tiltak med ${navn} er lagt inn.`); visFane('tiltak');
}

function tegnArealfordeling() {
  const el = $('#arealfordeling'); if (!el) return;
  // Vises også for gårder uten skog, når planen har markslag eller eiendomsgrense (AR5 kan hentes).
  if (!S.bestand.length && !(S.markslag || []).length && !S.eiendom?.grense) { el.closest('.kort').hidden = true; return; }
  el.closest('.kort').hidden = false;
  const a = arealfordeling(S);
  const har = (S.markslag || []).length;
  const rad = (k, r) => `<tr><td>${k === 'produktiv' ? `<span class="ms-rute" style="background:${MARKSLAG.produktiv.farge}"></span>` : symbolRute(k)}</td><td>${esc(MARKSLAG[k].navn)}</td><td class="tall">${r.antall}</td><td class="tall">${fmt(r.areal, 1)}</td><td class="tall">${fmt(a.total ? (r.areal / a.total) * 100 : 0, 1)}</td></tr>`;
  el.innerHTML = `${har ? `<div class="tabell-wrap"><table class="tabell ms-tabell"><thead><tr><th></th><th>Markslag</th><th class="tall">Figurer</th><th class="tall">Daa</th><th class="tall">%</th></tr></thead><tbody>
    ${Object.entries(a.rader).filter(([, r]) => r.areal > 0).map(([k, r]) => rad(k, r)).join('')}
    ${a.ukjent > 0.5 ? `<tr><td></td><td class="hint">Ikke klassifisert (avvik mellom AR5 og eiendomsgrensen)</td><td></td><td class="tall">${fmt(a.ukjent, 1)}</td><td class="tall">${fmt((a.ukjent / a.total) * 100, 1)}</td></tr>` : ''}</tbody>
    <tfoot><tr><td></td><td>Sum eiendom</td><td></td><td class="tall">${fmt(a.total, 1)}</td><td class="tall">100</td></tr></tfoot></table></div>` : `<p class="hint">Markslag er ikke hentet for denne planen.${S.bestand.length ? ' Uproduktiv mark (impediment, myr, åpen fastmark) kan da ligge inne i bestandene.' : ''}</p>`}
    <div class="knapperad"><button type="button" class="knapp" id="hentMarkslag">${har ? 'Oppdater markslag (AR5)' : 'Hent markslag fra AR5'}</button>${har && S.bestand.length ? '<button type="button" class="knapp" id="trekkUtMarkslag">Trekk uproduktiv mark ut av bestandene</button>' : ''}</div>`;
  $('#hentMarkslag').onclick = hentMarkslagForPlan;
  if ($('#trekkUtMarkslag')) $('#trekkUtMarkslag').onclick = trekkUtMarkslag;
}

// Henter AR5 for eiendommen og lagrer markslagsfigurene i planen. Brukes av Oversikt og Skifteplan.
async function lastAr5(logg = () => {}) {
  const grense = S.eiendom.grense || (() => { const f = S.bestand.filter((b) => b.geometri).flatMap((b) => (b.geometri.type === 'Polygon' ? [b.geometri.coordinates] : b.geometri.coordinates)); return f.length ? { type: 'MultiPolygon', coordinates: f } : null; })();
  if (!grense) throw new Error('Planen mangler eiendomsgrense');
  const klipping = await lastKlipping();
  if (!klipping) throw new Error('Geometribiblioteket kunne ikke lastes');
  const foren = (gs) => { const mp = klipping.union(...gs.map((g) => g.coordinates)); return mp.length === 1 ? { type: 'Polygon', coordinates: mp[0] } : { type: 'MultiPolygon', coordinates: mp }; };
  const flater = await hentAr5(grense, { klipp: klippTil(grense, klipping), foren, logg });
  S.markslag = lagFigurer(flater, nyId);
  const sum = {}; for (const f of flater) sum[f.kategori] = (sum[f.kategori] || 0) + f.areal;
  S.metadata = { ...S.metadata, ar5: Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(v * 10) / 10])) };
  S.datakilder = { ...S.datakilder, ar5: { id: 'ar5', navn: 'Markslag AR5', eier: 'NIBIO', hentet: new Date().toISOString(), antall: flater.length, krav: [3] } };
  endret({ kart: true });
  return S.markslag;
}
async function hentMarkslagForPlan() {
  const knapp = $('#hentMarkslag'); knapp.disabled = true;
  try {
    await lastAr5((t) => { knapp.textContent = t; });
    melding(`Markslag hentet: ${S.markslag.length} uproduktive figurer.`);
  } catch (e) { melding(`Kunne ikke hente markslag: ${e.message}`, 6000); tegnArealfordeling(); } finally { knapp.disabled = false; }
}

async function trekkUtMarkslag() {
  if (!confirm('Trekke uproduktiv mark (impediment, myr, åpen fastmark, jordbruk, bebyggelse og vann) ut av bestandene? Bestandsgrensene endres, og areal og volum reduseres.')) return;
  const klipping = await lastKlipping();
  if (!klipping) { melding('Geometribiblioteket kunne ikke lastes.'); return; }
  const r = trekkUtAvBestand(S, klipping);
  if (valgtId && !finnBestand(valgtId)) valgtId = null;
  endret({ kart: true });
  melding(r.endret || r.fjernet ? `${fmt(r.daa, 1)} daa uproduktiv mark trukket ut: ${r.endret} bestand endret${r.fjernet ? `, ${r.fjernet} fjernet` : ''}.` : 'Ingen bestand overlappet uproduktiv mark.', 6000);
}

// ---------------------------------------------------------------- 🧩 teiger (js/teiger.js)
// Eiendommer med flere teiger får en teigvelger (◀ teig ▶) øverst i Oversikt og Bestand, et Teiger-kort i
// Oversikt, og teignavn i kartet. Valgt teig avgrenser nøkkeltallene, diagrammet, neste tiltak og bestandslisten.
let teigListe = []; let aktivTeig = null; let teigFor = null; let teigLag = null;
function oppdaterTeiger() {
  teigListe = finnTeiger(S);
  if (teigFor !== S) { aktivTeig = null; teigFor = S; } // ny plan
  if (aktivTeig && !teigListe.some((t) => t.id === aktivTeig)) aktivTeig = null;
}
const aktivTeigObj = () => (teigListe.length > 1 ? teigListe.find((t) => t.id === aktivTeig) || null : null);
const teigSett = () => { const t = aktivTeigObj(); return t ? new Set(t.bestand) : null; };
function teigBestand() { const m = teigSett(); return m ? S.bestand.filter((b) => m.has(b.id)) : S.bestand; }
function tegnTeigLag() {
  if (teigLag) { teigLag.remove(); teigLag = null; }
  if (teigListe.length < 2) return;
  teigLag = L.layerGroup();
  if (!kart.getPane('teigPane')) kart.createPane('teigPane').style.zIndex = 660; // over bestandsnumrene
  for (const t of teigListe) {
    const er = t.id === aktivTeig;
    if (t.geometri && er) L.geoJSON(t.geometri, { style: { color: '#ffd400', weight: 4, fill: false }, interactive: false }).addTo(teigLag);
    if (t.punkt) L.marker([t.punkt[1], t.punkt[0]], { pane: 'teigPane', icon: L.divIcon({ className: `teig-etikett${er ? ' aktiv' : ''}`, html: `<span>${esc(t.navn)}</span>`, iconSize: null }), keyboard: false })
      .on('click', (e) => { L.DomEvent.stopPropagation(e); velgTeig(t.id === aktivTeig ? null : t.id); }).addTo(teigLag);
  }
  teigLag.addTo(kart);
}
function teigVelgerHtml() {
  const sum = S.bestand.reduce((s, b) => s + (b.areal || 0), 0);
  const m = new Map(S.bestand.map((b) => [b.id, b])); const skog = (t) => t.bestand.reduce((s, id) => s + (m.get(id)?.areal || 0), 0);
  return `<div class="teig-velger" role="group" aria-label="Velg teig">
    <button type="button" class="knapp ikon-knapp" data-teig-steg="-1" title="Forrige teig" aria-label="Forrige teig">‹</button>
    <select data-teig-velg aria-label="Teig"><option value="">Alle ${teigListe.length} teiger · ${fmt(sum)} daa skog</option>${teigListe.map((t) => `<option value="${esc(t.id)}" ${t.id === aktivTeig ? 'selected' : ''}>${esc(t.navn)} · ${fmt(skog(t), 1)} daa skog · ${t.bestand.length} bestand</option>`).join('')}</select>
    <button type="button" class="knapp ikon-knapp" data-teig-steg="1" title="Neste teig" aria-label="Neste teig">›</button>
  </div>`;
}
function tegnTeiger() {
  const flere = teigListe.length > 1;
  $$('.teig-velger-plass').forEach((el) => { el.hidden = !flere; el.innerHTML = flere ? teigVelgerHtml() : ''; });
  const kort = $('#teigKort'); if (!kort) return; kort.hidden = !flere; if (!flere) return;
  const m = new Map(S.bestand.map((b) => [b.id, b]));
  const rader = teigListe.map((t) => {
    const liste = t.bestand.map((id) => m.get(id)).filter(Boolean); const s = sammendrag(liste, inn());
    const moden = liste.filter((b) => hk(b) === 5).reduce((x, b) => x + (b.areal || 0), 0);
    const tiltak = liste.flatMap((b) => b.tiltak || []).filter((x) => x.status !== 'utfort');
    return `<tr data-teig="${esc(t.id)}" class="${t.id === aktivTeig ? 'valgt' : ''}" tabindex="0"><td><b>${esc(t.navn)}</b></td><td class="tall">${fmt(s.areal, 1)}</td><td class="tall">${liste.length}</td><td class="tall">${fmt(s.volum)}</td><td class="tall">${fmt(moden, 1)}</td><td class="tall">${tiltak.length}${tiltak.some((x) => x.aar <= IAAR) ? ' <span class="teig-forfalt" title="Forfalt eller i år">●</span>' : ''}</td></tr>`;
  }).join('');
  $('#teigTabell').innerHTML = `<div class="tabell-wrap"><table class="tabell teig-tabell"><thead><tr><th>Teig</th><th class="tall" title="Produktiv skog i teigen">Daa</th><th class="tall">Bestand</th><th class="tall" title="Stående volum">m³</th><th class="tall" title="Hogstmoden skog (hogstklasse V), daa">HK V</th><th class="tall" title="Planlagte tiltak">Tiltak</th></tr></thead><tbody>${rader}</tbody></table></div>
    <p class="hint">Trykk på en teig for å zoome til den og se tallene for bare den teigen. Teignavnene i kartet kan også trykkes på.</p>`;
}
function velgTeig(id, { zoom = true } = {}) {
  aktivTeig = id || null;
  const t = aktivTeigObj();
  if (zoom) { if (t?.bbox) kart.fitBounds([[t.bbox[1], t.bbox[0]], [t.bbox[3], t.bbox[2]]], { maxZoom: 16, ...synligPadding(kart, 30) }); else zoomTilAlle(); }
  tegnTeigLag(); tegnOversikt(); tegnBestandTabell();
}
function stegTeig(retning) {
  if (teigListe.length < 2) return;
  const i = teigListe.findIndex((t) => t.id === aktivTeig);
  const n = i < 0 ? (retning > 0 ? 0 : teigListe.length - 1) : (i + retning + teigListe.length) % teigListe.length;
  velgTeig(teigListe[n].id);
}

function tegnOversikt() {
  tegnOmrader();
  skogkarakter?.tegn();
  tegnInnsikt();
  tegnArealfordeling();
  tegnArealplan();
  tegnMarka();
  tegnTeiger();
  const utvalg = teigBestand(); const teigS = teigSett();
  const s = sammendrag(utvalg, inn());
  const kpi = (verdi, etikett, under = '') => `<div class="kpi"><div class="verdi">${verdi}</div><div class="etikett">${etikett}</div>${under ? `<div class="under">${under}</div>` : ''}</div>`;
  const planlagt = alleTiltak().filter((t) => t.status !== 'utfort' && (!teigS || teigS.has(t.bestand.id)));
  $('#kpi').innerHTML = S.bestand.length ? [
    kpi(fmt(s.areal), 'daa produktiv skog', `${s.antall} bestand${teigS ? ` i ${esc(aktivTeigObj().navn.toLowerCase())}` : ''}`),
    kpi(fmt(s.volum), 'm³ stående volum', `${fmt(s.areal ? s.volum / s.areal : 0, 1)} m³/daa`),
    kpi(fmt(s.tilvekst), 'm³ tilvekst per år', `${fmt(s.volum ? (s.tilvekst / s.volum) * 100 : 0, 1)} % av volumet`),
    kpi(`${fmt(s.verdiHogstmoden / 1e6, 2)} mill`, 'kr rotnetto i HK V', 'Estimat med dagens priser'),
    kpi(fmt(s.co2), 't CO₂ bundet per år', 'Grovt estimat fra tilvekst'),
    kpi(fmt(planlagt.length), 'planlagte tiltak', `${planlagt.filter((t) => t.aar <= IAAR).length} forfalt/i år`),
  ].join('') : '<div class="kort tom">Ingen bestand ennå. <a href="#" data-gaa="planer">Lag en skogbruksplan</a> fra kommune, gårds- og bruksnummer, importer en plan under <a href="#" data-gaa="data">Data</a>, tegn bestand i kartet, eller <a href="#" id="demoLenke">last en demo-eiendom</a>.</div>';
  const demoLenke = $('#demoLenke'); if (demoLenke) demoLenke.onclick = (e) => { e.preventDefault(); lastDemo(); };

  const serier = Object.entries(TRESLAG).map(([k, v]) => ({ key: k, navn: v, farge: css(`--ts-${k.toLowerCase()}`) }));
  stabletSoyle($('#hkDiagram'), {
    kategorier: HOGSTKLASSER.map((h) => ({ navn: HK_NAVN[h], kort: `HK ${HK_ROMERTALL[h]}`, verdier: s.perHk[h] })),
    serier, enhet: 'daa',
  });

  const neste = planlagt.sort((a, b) => a.aar - b.aar || (a.prioritet || 9) - (b.prioritet || 9)).slice(0, 6);
  $('#nesteTiltak').innerHTML = neste.length ? neste.map(tiltakRadHtml).join('') : '<div class="tom">Ingen planlagte tiltak. Bruk «Foreslå tiltak» i Tiltak-fanen.</div>';
}

// ---------------------------------------------------------------- bestand
let bestandRaderVist = [];
function tegnBestandTabell() {
  const sok = $('#bestandSok').value.trim().toLowerCase();
  const fHk = $('#bestandFilterHk').value; const fTs = $('#bestandFilterTs').value;
  const utvalg = sokVisning?.utvalg();
  const iTeig = teigSett();
  const rader = S.bestand.filter((b) => {
    if (iTeig && !iTeig.has(b.id)) return false;
    if (utvalg && !utvalg.has(b.id)) return false;
    if (fHk && String(hk(b)) !== fHk) return false;
    if (fTs && b.treslag !== fTs) return false;
    if (sok && !`${b.nr} ${b.teig} ${b.merknad}`.toLowerCase().includes(sok)) return false;
    return true;
  }).map((b) => {
    const s = startTilstand(b);
    return { b, nr: b.nr, areal: b.areal, treslag: b.treslag, bonitet: b.bonitet, hogstklasse: hk(b), alder: b.alder ?? (s.alder || null), volumDaa: s.volumDaa, volum: s.volumDaa * (b.areal || 0), hogstmoden: hogstmodenAar(b) };
  });
  const { felt, retning } = sortering;
  rader.sort((a, b) => {
    const x = a[felt]; const y = b[felt];
    if (felt === 'nr' || felt === 'treslag') return sortNr(x ?? '', y ?? '') * retning;
    return ((x ?? -Infinity) - (y ?? -Infinity)) * retning;
  });
  $('#bestandTabell tbody').innerHTML = rader.map((r) => `
    <tr data-id="${r.b.id}" class="${r.b.id === valgtId ? 'valgt' : ''}">
      <td class="utv-kol"><input type="checkbox" data-utv-rad aria-label="I utvalget" ${utvalgVisning?.erMed(r.b.id) ? 'checked' : ''}></td>
      <td>${esc(r.nr)}${r.b.miljo ? ' 🦉' : ''}${r.b.geometri ? '' : ' <span title="Mangler kartgeometri">⚠️</span>'}</td>
      <td class="tall">${fmt(r.areal, 1)}</td>
      <td><span class="ts-prikk" style="background:var(--ts-${(r.treslag || 'g').toLowerCase()})"></span>${r.treslag || ''}</td>
      <td class="tall">${r.bonitet ?? ''}</td><td>${r.hogstklasse ? hkTekst(r.b, { inn: inn(), hk: r.hogstklasse }) : ''}</td>
      <td class="tall">${r.alder !== null && r.alder !== undefined ? Math.round(r.alder) : ''}</td>
      <td class="tall">${fmt(r.volumDaa, 1)}</td><td class="tall">${fmt(r.volum)}</td>
      <td class="tall">${r.hogstmoden ? (r.hogstmoden <= IAAR ? 'Nå' : r.hogstmoden) : ''}</td>
    </tr>`).join('') || '<tr><td colspan="10" class="tom">Ingen bestand å vise.</td></tr>';
  utvalgVisning?.tegn(); bestandRaderVist = rader.map((r) => r.b.id);
  const alleMed = rader.length && rader.every((r) => utvalgVisning?.erMed(r.b.id)); const hode = $('#utvAlle'); if (hode) hode.checked = !!alleMed;
  const sumA = rader.reduce((s, r) => s + (r.areal || 0), 0); const sumV = rader.reduce((s, r) => s + r.volum, 0);
  $('#bestandTabell tfoot').innerHTML = rader.length ? `<tr><td class="utv-kol"></td><td>${rader.length} stk</td><td class="tall">${fmt(sumA, 1)}</td><td colspan="4"></td><td class="tall">${fmt(sumA ? sumV / sumA : 0, 1)}</td><td class="tall">${fmt(sumV)}</td><td></td></tr>` : '';
  $$('#bestandTabell th').forEach((th) => { th.textContent = th.textContent.replace(/ [▲▼]$/, '') + (th.dataset.sort === felt ? (retning > 0 ? ' ▲' : ' ▼') : ''); });
}

function velgBestand(id, { zoom = true } = {}) {
  valgtId = id;
  oppdaterStiler();
  tegnTiltaksflater();
  tegnBestandTabell();
  visDetalj();
  const lag = lagPerBestand.get(id);
  if (id) $('#bestandDetalj').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (zoom && lag) kart.fitBounds(lag.getBounds(), { maxZoom: 16, ...synligPadding(kart, 40) });
  if (lag) lag.bringToFront();
}

function opsjoner(liste, valgt) { return liste.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valgt ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join(''); }

// Kilde og grunnlag for vegetasjonstypen, vist under feltet i bestandsdetaljen.
function vegKildeHtml(b) {
  const v = b.vegetasjon;
  if (!v) return `<span class="veg-kilde">Ikke satt.${S.bestand.some((x) => !x.vegetasjon) ? ' <button class="lenkeknapp" type="button" data-handling="hent-veg">Hent for planen</button>' : ''}</span>`;
  const pst = (x) => `${Math.round(x * 100)} %`;
  if (v.kilde === 'vk') return `<span class="veg-kilde">NIBIO vegetasjonskart${v.aar ? ` (${v.aar})` : ''}: ${v.typer.map((t) => `${esc(t.kode)} ${pst(t.andel)}`).join(', ')}${v.dekning < 0.95 ? ` – ${pst(v.dekning)} kartlagt` : ''}</span>`;
  if (v.kilde === 'anslag') return `<span class="veg-kilde">Anslått fra ${esc(v.grunnlag)} (${esc(v.skogtype)}) – ${v.kartlagt ? `vegetasjonskartet${v.kartlagt.aar ? ` (${v.kartlagt.aar})` : ''} viser ${v.kartlagt.typer.map((t) => `${esc(t.kode)} ${esc(t.navn.toLowerCase())} ${pst(t.andel)}`).join(', ')}` : 'ikke kartlagt her'}, kontroller i felt</span>`;
  return `<span class="veg-kilde">${v.kilde === 'import' ? 'Fra importert fil' : 'Satt manuelt'}</span>`;
}

// Vegetasjonstype for en plan som er laget før funksjonen fantes (eller importert uten typen).
async function hentVegetasjonForPlan() {
  melding('Henter vegetasjonskart fra NIBIO …');
  try {
    const r = await settVegetasjon(S.bestand, { klipping: await lastKlipping() });
    S.datakilder = { ...S.datakilder, vegetasjon: { id: 'vegetasjon', navn: 'Vegetasjonskart', eier: 'NIBIO', hentet: new Date().toISOString(), antall: r.flater, dataFra: r.aar ? `${r.aar}` : null, dataTil: r.aar ? `${r.aar}` : null, feil: r.feil, krav: [3] } };
    endret({ kart: true }); visDetalj();
    melding(r.kartlagt ? `Vegetasjonstype: ${r.kartlagt} bestand fra vegetasjonskartet, ${r.anslatt} anslått` : `Ikke vegetasjonskartlagt her – ${r.anslatt} bestand anslått fra treslag og bonitet${r.feil ? ` (${r.feil})` : ''}`);
  } catch (e) { melding(`Kunne ikke hente vegetasjonstype: ${e.message}`); }
}

// ---------- 🪵 Stolpepotensial (js/stolpe.js, js/stolpe-ui.js) – furubestand med sannsynlige stolpetrær ----------
let stolpeUi = null;
function stolpe() {
  if (!stolpeUi) stolpeUi = lagStolpeUi({
    hentPlan: () => S, inn, kart, L, etikettPunkt, velgBestand, visFane, melding,
    avstand: (b) => { const a = veiVisning?.avstand(b.id); return a && Number.isFinite(a.meter) ? a.meter : null; },
    innlogget: () => !!innloggetBruker()?.registrering, navn: () => innloggetBruker()?.navn || '',
  });
  return stolpeUi;
}
function startStolper() {
  const mal = $('#maalBtn'); if (!mal || $('#stolpeBtn')) return;
  mal.insertAdjacentHTML('afterend', '<button id="stolpeBtn" class="knapp stolpe-knapp" type="button" title="Hvor står det sannsynligvis stolpetrær av furu?">🪵 Stolper</button>');
  $('#stolpeBtn').addEventListener('click', () => { if (stolpe().apen()) stolpe().lukk(); else { lukkJuletrær(); stolpe().vis(); } });
}

// ---------- 🎄 Juletresjekken (js/juletre.js) – bare fra 15. november til og med 23. desember ----------
let juletreLag = null;
function startJuletid() {
  if (!JUL.erJuletid() || $('#juletreBtn')) return;
  const mal = $('#maalBtn'); if (!mal) return;
  mal.insertAdjacentHTML('afterend', '<button id="juletreBtn" class="knapp juletre-knapp" type="button" title="Hvor finner du lettest et fint juletre?">🎄 Juletrær</button>');
  $('#juletreBtn').addEventListener('click', () => ($('.juletre-panel') ? lukkJuletrær() : (stolpeUi?.lukk(), visJuletrær())));
}
function lukkJuletrær() { $('.juletre-panel')?.remove(); juletreLag?.clearLayers(); }
function sno() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || $('.sno')) return;
  const el = document.createElement('div'); el.className = 'sno'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 97) % 100}%;animation-delay:${((i * 37) % 50) / 10}s;animation-duration:${6 + ((i * 13) % 50) / 10}s;font-size:${10 + ((i * 7) % 14)}px">❄</i>`).join('');
  document.body.appendChild(el); setTimeout(() => el.parentNode?.removeChild(el), 13000);
}
function visJuletrær() {
  lukkJuletrær(); sno();
  const avst = (b) => { const a = veiVisning?.avstand(b.id); return a && Number.isFinite(a.meter) ? a.meter : null; };
  const gode = JUL.toppliste(S.bestand, { inn: inn(), avstand: avst });
  const liste = gode.length ? gode : JUL.toppliste(S.bestand, { inn: inn(), avstand: avst, min: 1, antall: 3 }); // ingen gode: vis det nærmeste
  const dager = JUL.dagerTilJul();
  const p = document.createElement('div'); p.className = 'juletre-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Juletresjekken');
  p.innerHTML = `<div class="jt-topp"><b>🎄 Juletresjekken</b><button type="button" class="jt-lukk" data-jt="lukk" aria-label="Lukk">×</button></div>
    <p class="jt-dager">${dager === 0 ? 'God jul! 🎅' : dager === 1 ? 'I morgen er det julaften!' : `${dager} dager til julaften`} – her finner du lettest et fint juletre på ${esc(S.eiendom?.navn || 'eiendommen')}.</p>
    ${S.bestand.length ? (liste.length ? `${gode.length ? '' : '<p class="hint">Ingen ideelle juletresteder her – men dette er det nærmeste du kommer:</p>'}<ol class="jt-liste">${liste.map((x, i) => `<li data-jt-best="${esc(x.b.id)}"><span class="jt-nr">${i + 1}</span><div><b>Bestand ${esc(x.b.nr)}</b> <span class="jt-stj" aria-label="${x.stjerner} av 5">${'★'.repeat(x.stjerner)}${'☆'.repeat(5 - x.stjerner)}</span> <span class="hint">${fmt(x.b.areal, 1)} daa · ${x.score} poeng</span><small>${x.grunner.map(esc).join(' · ')}</small></div></li>`).join('')}</ol>` : '<p>Ingen ungskog med gran i juletrehøyde i denne planen. Kanskje naboen har? 😉</p>') : '<p>Åpne eller lag en skogbruksplan, så finner nissen de beste stedene.</p>'}
    <details class="jt-def"><summary>Hva er et fint juletre?</summary><ul>${JUL.KRITERIER.map((k) => `<li>${esc(k)}</li>`).join('')}</ul><p class="hint">I skogen står de fineste i ungskog med gran på 1,5–5 m middelhøyde, moderat bonitet og lys rundt seg – gjerne langs vei, myr og åker. Kilder: ${JUL.KILDER.map((k) => `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.navn)}</a>`).join(', ')}.</p></details>
    <p class="jt-tips">🎅 ${esc(JUL.nisseTips())}</p>
    <p class="hint jt-fot">Hogg bare på egen eiendom eller med grunneierens tillatelse – allemannsretten gir ikke rett til å ta juletre. Juletresjekken er på fra 15. november til julaften.</p>
    <p class="jt-glimt">😉 ${esc(JUL.glimtTips())}</p>`;
  $('#kart').parentElement.appendChild(p);
  // Rett under verktøylinja (den kan bryte over to linjer)
  const vl = $('.kartverktoy'); if (vl && innerWidth > 860) p.style.top = `${vl.offsetTop + vl.offsetHeight + 8}px`;
  // 🎄 i kartet på de beste bestandene
  if (!juletreLag) juletreLag = L.layerGroup().addTo(kart);
  for (const [i, x] of liste.entries()) { const pt = etikettPunkt(x.b.geometri); if (pt) L.marker([pt[1], pt[0]], { icon: L.divIcon({ className: 'jt-markor', html: `<span>🎄<b>${i + 1}</b></span>`, iconSize: [34, 34], iconAnchor: [17, 30] }), keyboard: false, zIndexOffset: 1000 }).on('click', () => velgBestand(x.b.id)).addTo(juletreLag); }
  p.addEventListener('click', (e) => { if (e.target.closest('[data-jt="lukk"]')) { lukkJuletrær(); return; } const r = e.target.closest('[data-jt-best]'); if (r && !e.target.closest('a')) { visFane('bestand'); velgBestand(r.dataset.jtBest); } });
}

// «Om SkogIQ.ai»: hvem som har laget løsningen, at den er ikke-kommersiell, og kontakt (js/versjon.js).
function visOm() {
  if (document.querySelector('.om-dialog')) return;
  const d = document.createElement('dialog'); d.className = 'om-dialog';
  d.innerHTML = `<div class="om-dialog-inn"><div class="om-topp"><h2>🌲 ${esc(OM.tittel)}</h2><button type="button" class="tb-lukk" data-om-lukk aria-label="Lukk">×</button></div>${omHtml()}<p class="hint">${esc(APPNAVN)} versjon ${esc(VERSJON)} (${esc(UTGITT)}) · <a href="personvern.html" target="_blank" rel="noopener">Vilkår og personvern</a></p></div>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-om-lukk]')) d.close(); });
  d.addEventListener('close', () => d.parentNode?.removeChild(d));
}

// Tilbakemelding (📣 i sidemenyen): fanen brukeren står i følger med.
function aktivFaneNavn() { return document.querySelector('.faner button.aktiv')?.dataset.fane || ''; }
document.addEventListener('click', (e) => { if (e.target.closest('[data-tilbakemelding]')) apneTilbakemelding({ fane: aktivFaneNavn(), visning: tbUleste ? 'mine' : 'ny' }); });
// Svar fra SkogIQ.ai på tilbakemeldinger: rødt merke på 📣 (sjekkes ved innlogging, hvert 5. minutt og når appen vises igjen)
const startTbMerke = () => { tbMerke(); setInterval(() => { if (document.visibilityState === 'visible') tbMerke(); }, 5 * 60000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tbMerke(); }); };
if (innloggetBruker()) startTbMerke(); else window.addEventListener('skogiq-innlogget', startTbMerke, { once: true });
// 🌲 Skogen siste døgn: hvor mange som har vært i SkogIQ.ai (bare antall, js/skogen-ui.js)
if (innloggetBruker()) startSkogen(); else window.addEventListener('skogiq-innlogget', () => startSkogen(), { once: true });
// SkogIQ Produksjon (produksjon.html) vises for innkjøpere, entreprenører og administratorer.
const visProduksjonLenke = () => { const m = innloggetBruker(); for (const el of document.querySelectorAll('[data-produksjon-lenke]')) el.hidden = !(m && (erAktor(m) || m.admin)); };
if (innloggetBruker()) visProduksjonLenke(); window.addEventListener('skogiq-innlogget', visProduksjonLenke); window.addEventListener('skogiq-profil', visProduksjonLenke);
document.addEventListener('click', (e) => { const b = e.target.closest?.('button[data-produksjon-lenke]'); if (b) location.href = b.dataset.href; });
// Kulturminner i terrenget (beta): frittstående side, skal etter hvert inn i SkogIQ.
document.addEventListener('click', (e) => { const b = e.target.closest?.('button[data-beta-lenke]'); if (b) location.href = b.dataset.href; });
// Smal sidemeny på PC (bare ikoner). Valget huskes i nettleseren; kartet får ny bredde.
const settRailSmal = (paa) => {
  document.documentElement.classList.toggle('rail-smal', paa);
  for (const k of document.querySelectorAll('[data-rail-smal]')) { k.setAttribute('aria-pressed', String(paa)); k.title = paa ? 'Vis navnene i menyen' : 'Smal meny – bare ikoner'; k.setAttribute('aria-label', k.title); }
  try { localStorage.setItem('skogiq-rail-smal', paa ? '1' : '0'); } catch { /* privat modus */ }
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
};
settRailSmal(document.documentElement.classList.contains('rail-smal'));
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-rail-smal]')) settRailSmal(!document.documentElement.classList.contains('rail-smal')); });

// ❄ Snødybde for bestandet fra NVE seNorge (1 × 1 km, via serverens /api/nve): to dager bakover og prognose 8 dager fram.
const snoCache = new Map();
function snoNokkel(b) {
  const bb = b.geometri ? bbox([b.geometri]) : null; if (!bb) return null;
  const [x, y] = geoTilUtm((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, 33); return `${Math.floor(x / 1000) * 1000 + 500}:${Math.floor(y / 1000) * 1000 + 500}`;
}
async function hentSno(k) {
  const [x, y] = k.split(':'); const dag = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const r = await fetch(`${SYNK_API}/api/nve/GridTimeSeries/${x}/${y}/${dag(-2)}/${dag(8)}/sd.json`, { credentials: 'same-origin' });
  if (!r.ok) throw new Error(`NVE svarte ${r.status}`);
  const j = await r.json(); const [dd, mm, aa] = String(j.StartDate).slice(0, 10).split('.'); const start = Date.UTC(+aa, +mm - 1, +dd);
  return (j.Data || []).map((v, i) => ({ dato: new Date(start + i * 864e5).toISOString().slice(0, 10), cm: v === j.NoDataValue || v == null ? null : Math.round(v) }));
}
function snoHtml(b) {
  const k = snoNokkel(b); if (!k) return '';
  const c = snoCache.get(k);
  if (!c) {
    snoCache.set(k, { henter: true });
    hentSno(k).then((d) => snoCache.set(k, { d })).catch((e) => snoCache.set(k, { feil: e.message })).finally(() => { const el = document.querySelector(`#bestandDetalj [data-sno="${k}"]`); if (el) el.innerHTML = snoInnhold(snoCache.get(k)); });
  }
  return `<div class="bd-sno" data-sno="${k}">${snoInnhold(snoCache.get(k))}</div>`;
}
function snoInnhold(c) {
  if (!c || c.henter) return '<span class="hint">❄ Snødybde: henter fra NVE …</span>';
  if (c.feil || !c.d?.length) return '<span class="hint">❄ Snødybde: ikke tilgjengelig akkurat nå.</span>';
  const idag = new Date().toISOString().slice(0, 10); const d = c.d.filter((x) => x.cm != null); const naa = d.find((x) => x.dato === idag) || d.filter((x) => x.dato <= idag).at(-1);
  if (!naa) return '<span class="hint">❄ Snødybde: ingen data.</span>';
  const fram = d.filter((x) => x.dato > idag); const maks = Math.max(30, ...d.map((x) => x.cm)); // minst 30 cm, så litt snø ser lite ut
  if (d.every((x) => x.cm === 0)) return '<span>❄ <b>Ingen snø</b> i dag</span> <span class="hint">og ingen meldt de neste 8 dagene (NVE seNorge)</span>';
  const om = (n) => fram[n - 1]; const tre = om(3); const endring = tre ? tre.cm - naa.cm : 0;
  const topp = fram.reduce((a, x) => (x.cm > (a?.cm ?? -1) ? x : a), null);
  const trend = !tre ? '' : Math.abs(endring) >= 3 ? (endring > 0 ? `øker til ${tre.cm} cm om 3 dager` : `minker til ${tre.cm} cm om 3 dager`) : topp && topp.cm - naa.cm >= 3 ? `opptil ${topp.cm} cm ${new Date(`${topp.dato}T12:00:00`).toLocaleDateString('nb-NO', { weekday: 'long' })}` : 'omtrent uendret de neste dagene';
  const dagNavn = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('nb-NO', { weekday: 'short' }).replace('.', '');
  return `<div class="bd-sno-topp"><span>❄ Snødybde i dag: <b>${naa.cm} cm</b></span>${trend ? `<span class="hint">${trend}</span>` : ''}</div>
    <div class="bd-sno-stolper" aria-label="Snødybde per dag">${d.map((x) => `<span class="${x.dato === naa.dato ? 'idag' : x.dato < idag ? 'for' : ''}" title="${new Date(`${x.dato}T12:00:00`).toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' })}: ${x.cm} cm">${x.cm > 0 ? `<b>${x.cm}</b>` : ''}<i style="height:${Math.max(2, Math.round((x.cm / maks) * 34))}px"></i><small>${dagNavn(x.dato)}</small></span>`).join('')}</div>
    <div class="hint bd-sno-kilde">NVE seNorge (1 × 1 km) · 2 dager bakover og prognose 8 dager fram</div>`;
}
// Kort linje øverst i bestandspanelet: areal, treslag og bonitet, hogstklasse, alder og volum.
function bdSammendrag(b) {
  const s = startTilstand(b);
  return `<span>${fmt(b.areal, 1)} daa</span><span>${esc(TRESLAG[b.treslag] || '–')}${b.bonitet ? ` · ${esc(b.treslag || '')}${b.bonitet}` : ''}</span><span>HK ${hk(b) ? HK_ROMERTALL[hk(b)] : '–'}</span><span>${s.alder != null ? `${Math.round(s.alder)} år` : '–'}</span><span>${fmt(s.volumDaa, 1)} m³/daa</span>`;
}
function visDetalj() {
  const boks = $('#bestandDetalj');
  const b = finnBestand(valgtId);
  if (!b) { boks.hidden = true; return; }
  boks.hidden = false;
  const s = startTilstand(b);
  const min = laavesteHogstalder(b, inn());
  const tilv = arligTilvekstDaa(b) * (b.areal || 0);
  const om10 = framskriv([b], 10, inn(), { folgPlan: false }).perBestand.get(b.id)[10].volumDaa * (b.areal || 0);
  const hm = hogstmodenAar(b);
  const ekstra = Object.entries(b.ekstra || {});
  // Terreng og miljø: hver del er tom når den ikke gjelder bestandet.
  const miljo = { kantsone: KANT.harKantsone(b) ? `<div class="kantsone-linje"><b>💧 ${esc(KANT.kantsoneTekst(b, S.kantsone?.bredde))}</b><span>${esc(KANT.HENSYN)}</span></div>` : '', natur: (() => { const nv = (S.pefc?.objekter || []).filter((o) => ['naturtype', 'artsomrade', 'kulturminne'].includes(o.type) && o.geometri && b.geometri && overlapper(b.geometri, o.geometri)); return nv.length ? `<div class="bratt-linje plan-2"><span>${nv.slice(0, 4).map((o) => `${o.type === 'artsomrade' ? '🦉' : o.type === 'kulturminne' ? '🏛' : '🌿'} ${o.lenke ? `<a href="${esc(o.lenke)}" target="_blank" rel="noopener">${esc(o.navn)}</a>` : esc(o.navn)}`).join('<br>')}${nv.length > 4 ? `<br><small>+ ${nv.length - 4} til</small>` : ''}<br><small>${nv.some((o) => o.type === 'kulturminne') ? 'Kulturminne: ikke kjør over eller skad det, og hold sikringssonen fri (PEFC krav 30). ' : ''}${nv.some((o) => o.type !== 'kulturminne') ? 'Naturtype eller art – vurderes av skogbiologisk kompetanse før hogst (PEFC krav 22).' : ''}</small></span></div>` : ''; })(), marka: MARKA.bestandAndel(S, b.id) ? `<div class="bratt-linje plan-1"><span>🌲 <b>${MARKA.bestandAndel(S, b.id) >= 0.99 ? 'I Marka' : `${Math.round(MARKA.bestandAndel(S, b.id) * 100)} % i Marka`}</b> <span>Hogst er tillatt, men veier og terrenginngrep krever plan eller dispensasjon, og stier og løyper skal holdes åpne.</span> <a href="${MARKA.HJEMMEL.lov.url}" target="_blank" rel="noopener">Markaloven</a></span></div>` : '', plan: S.arealplan?.bestand?.[b.id] ? (() => { const t = planBestandTekst(S.arealplan.bestand[b.id]); return t?.tekst ? `<div class="bratt-linje plan-${t.alvor}"><div class="bratt-stolpe">${S.arealplan.bestand[b.id].formal.map((f) => `<span style="flex:${f.andel};background:${formalInfo(f.kode).farge}" title="${esc(formalInfo(f.kode).navn)}: ${Math.round(f.andel * 100)} %"></span>`).join('')}</div><span>🏘 ${esc(t.tekst)}${t.raad ? `<br><small>${esc(t.raad)}</small>` : ''}</span></div>` : ''; })() : '', bratt: b.bratthet ? (() => { const v = brattVurdering(b.bratthet); return `<div class="bratt-linje bratt-${v.niva}"><div class="bratt-stolpe">${BRATT_KLASSER.map((k) => (b.bratthet.andel[k.id] ? `<span style="flex:${b.bratthet.andel[k.id]};background:${k.farge || '#cfe3c7'}" title="${esc(k.navn)}: ${Math.round(b.bratthet.andel[k.id] * 100)} %"></span>` : '')).join('')}</div><span>⛰ ${esc(v.tekst)}</span></div>`; })() : '', fukt: b.markfukt ? (() => { const v = fuktVurdering(b.markfukt); return `<div class="bratt-linje fukt-${v.niva}"><div class="bratt-stolpe">${FUKT_KLASSER.map((k) => (b.markfukt.andeler[k.id] ? `<span style="flex:${b.markfukt.andeler[k.id]};background:${k.farge}" title="${esc(k.leg)}: ${Math.round(b.markfukt.andeler[k.id] * 100)} %"></span>` : '')).join('')}${b.markfukt.andeler.torr ? `<span style="flex:${b.markfukt.andeler.torr};background:#e6e1c8" title="Tørt: ${Math.round(b.markfukt.andeler.torr * 100)} %"></span>` : ''}</div><span>💧 ${esc(v.tekst)}</span></div>`; })() : '' };
  const antMiljo = Object.values(miljo).filter((x) => String(x || '').trim()).length;
  // Varselmerker øverst: det som krever oppmerksomhet. Trykk åpner fanen der det står mer.
  const merker = [
    hm && hm <= IAAR ? ['oversikt', '🪓 Hogstmoden', 'hoy'] : null,
    b.miljo ? ['skogdata', '🛡 Miljøfigur', 'info'] : null,
    miljo.kantsone ? ['miljo', '💧 Kantsone mot vann', 'info'] : null,
    b.bratthet && brattVurdering(b.bratthet).niva !== 'lett' ? ['miljo', '⛰ Bratt terreng', 'middels'] : null,
    b.markfukt && ['vat', 'svart'].includes(fuktVurdering(b.markfukt).niva) ? ['miljo', '💦 Våt mark', 'middels'] : null,
    miljo.natur ? ['miljo', '🌿 Naturverdier', 'middels'] : null,
    miljo.marka ? ['miljo', '🌲 Marka', 'info'] : null,
    miljo.plan && /plan-[12]/.test(miljo.plan) ? ['miljo', '🏘 Arealplan', 'middels'] : null,
    ...(() => { const v = b.trehoyde && b.geometri ? TH.vurdering(b) : null; return v?.niva === 'hogd' ? [['satellitt', '🛰 Ser hogd ut', 'hoy']] : v?.niva === 'avvik' ? [['satellitt', '🛰 Høyden avviker', 'middels']] : []; })(),
  ].filter(Boolean);
  const fane = visDetalj.fane || 'oversikt';
  const FANER = [['oversikt', 'Oversikt', (b.tiltak || []).filter((t) => t.status !== 'utfort').length || ''], ['skogdata', 'Skogdata', ''], ['miljo', 'Terreng og miljø', antMiljo || ''], ...(b.geometri ? [['satellitt', 'Satellitt', '']] : [])];
  boks.innerHTML = `
    <div class="detalj-topp">
      <h3>Bestand ${esc(b.nr)}${b.teig ? ` <span class="hint">teig ${esc(b.teig)}</span>` : ''}</h3>
      <div class="knapperad" style="margin:0">
        <button class="knapp liten" data-handling="zoom" type="button">Zoom</button>
        <button class="knapp liten" data-handling="skog3d" type="button" title="Gå rundt i skogen fra bakkenivå – også med VR-briller">🥽 Gå inn i skogen</button>
        <button class="knapp liten" data-handling="grense" type="button">${redigerMarkorer.length ? 'Ferdig' : 'Rediger grense'}</button>
        <button class="knapp liten" data-handling="del" type="button" title="Del bestandet i to med en linje">Del i to</button>
        ${sisteDeling && (sisteDeling.for.id === b.id || sisteDeling.nyId === b.id) ? '<button class="knapp liten" data-handling="angre-deling" type="button">Angre deling</button>' : ''}
        <button class="knapp liten fare" data-handling="slett" type="button">Slett</button>
      </div>
    </div>
    <div class="bd-sammendrag">${bdSammendrag(b)}</div>
    ${misHtml(misForBestand(S, b), { esc })}
    ${merker.length ? `<div class="bd-merker">${merker.map(([f, t, n]) => `<button type="button" class="bd-merke bd-${n}" data-bd-fane="${f}">${esc(t)}</button>`).join('')}</div>` : ''}
    <div class="bd-faner" role="tablist">${FANER.map(([id, navn, n]) => `<button type="button" role="tab" data-bd-fane="${id}" aria-selected="${id === fane}" class="${id === fane ? 'aktiv' : ''}">${esc(navn)}${n ? ` <span class="bd-antall">${n}</span>` : ''}</button>`).join('')}</div>
    <div class="bd-panel" data-bd-panel="oversikt" ${fane === 'oversikt' ? '' : 'hidden'}>
    <div class="nokkeltall">
      <div><b>${fmt(s.volumDaa * (b.areal || 0))} m³</b><span>stående volum</span></div>
      <div><b>${fmt(tilv, 1)} m³/år</b><span>tilvekst (est.)</span></div>
      <div><b>${fmt(om10)} m³</b><span>volum om 10 år uten hogst</span></div>
      <div><b>${hm ? (hm <= IAAR ? 'Nå' : hm) : '–'}</b><span>hogstmoden${min ? ` (≥ ${min} år)` : ''}</span></div>
      <div><b>${fmt(s.volumDaa * (b.areal || 0) * rotnettoPerM3(b, inn()) / 1000)} k</b><span>kr rotnetto ved hogst nå</span></div>
      ${(() => { const a = veiVisning?.avstand(b.id); return a && Number.isFinite(a.meter) ? `<div><b>${fmt(a.meter)} m</b><span>til nærmeste bilvei${a.meter > veiVisning.maks() ? ' – lang terrengtransport' : ''}</span></div>` : ''; })()}
    </div>
    ${RKUI.hurtigHtml(b)}
    ${snoHtml(b)}
    ${stolpe().kortHtml(b)}
    ${ungskogSeksjonHtml(b)}
    <div data-rk-bestand="${esc(b.id)}">${RKUI.bestandKortHtml(S, b)}</div>
    ${hogstformKortHtml(S, b, inn())}
    ${karbonKortHtml(S, b, { iAar: IAAR })}
    ${tommerraadKortHtml(S, b, { inn: inn(), iAar: IAAR })}
      <h4 class="undertittel">Tiltak for bestandet</h4>
    <div id="motorBanner">${motorBannerHtml(b)}</div>
    <div>${(b.tiltak || []).sort((x, y) => x.aar - y.aar).map((t) => tiltakRadHtml({ ...t, bestand: b })).join('') || '<div class="tom">Ingen tiltak registrert.</div>'}</div>
    <form class="verktoyrad" id="nyttTiltakSkjema">
      <select name="type">${opsjoner(Object.entries(TILTAKSTYPER).map(([k, v]) => [k, v.navn]))}</select>
      <input name="aar" type="number" value="${IAAR}" style="width:90px" aria-label="År">
      <select name="prioritet"><option value="1">Prioritet 1</option><option value="2" selected>Prioritet 2</option><option value="3">Prioritet 3</option></select>
      <button class="knapp primar" type="submit">Legg til</button>
    </form>
    </div>
    <div class="bd-panel" data-bd-panel="skogdata" ${fane === 'skogdata' ? '' : 'hidden'}>
    ${treslagSeksjonHtml(b)}
      <h4 class="undertittel">Bestandsdata</h4>
    <form class="skjema tre-kol" id="detaljSkjema">
      <label>Bestandsnr <input name="nr" value="${esc(b.nr)}"></label>
      <label>Teig <input name="teig" value="${esc(b.teig)}"></label>
      <label>Areal (daa) <input name="areal" type="number" step="0.1" value="${b.areal ?? ''}"></label>
      <label>Treslag <select name="treslag">${opsjoner(Object.entries(TRESLAG), b.treslag)}</select></label>
      <label>Bonitet (H40) <select name="bonitet"><option value="">–</option>${opsjoner(BONITETER.map((v) => [v, `${b.treslag || 'G'}${v}`]), b.bonitet)}</select></label>
      <label>Hogstklasse <select name="hogstklasse"><option value="">Beregn fra alder${!b.hogstklasse && hk(b) ? ` (${HK_ROMERTALL[hk(b)]})` : ''}</option>${opsjoner(HOGSTKLASSER.map((h) => [h, HK_NAVN[h]]), b.hogstklasse)}</select>${(() => { const a = hogstklasseAvvik(b, inn()); return a ? `<span class="hk-avvik">Alder ${a.alder} år og bonitet ${esc(b.treslag || 'G')}${b.bonitet} tilsier hogstklasse ${HK_ROMERTALL[a.beregnet]} (III fra ${a.grenser.III}, IV fra ${a.grenser.IV}, V fra ${a.grenser.V} år). Velg «Beregn fra alder» hvis registreringen er utdatert.</span>` : ''; })()}</label>
      ${tetthetFeltHtml(b)}
      <label>Alder (år) <input name="alder" type="number" value="${b.alder ?? ''}"></label>
      <label>Volum (m³/daa) <input name="volumDaa" type="number" step="0.1" value="${b.volumDaa ?? ''}"></label>
      <label>Treantall (per daa) <input name="treantall" type="number" value="${b.treantall ?? ''}">${fraSr16(b) && erUngskog(b, inn()) ? `<span class="hint" style="font-weight:400">SR16 teller bare trær over 5 cm. Modell for alle stammer: ca. ${fmt(ungskogData(b, { inn: inn() }).treantallFor.verdi)}/daa (se Ungskog).</span>` : ''}</label>
      <label>Middelhøyde (m) <input name="hoyde" type="number" step="0.1" value="${b.hoyde ?? ''}">${(() => { const mh = middelhoyde(b, { inn: inn() }); return mh.kilde === 'registrert' && mh.verdi !== b.hoyde ? `<span class="hint" style="font-weight:400">${esc(mh.forklaring)}: ${fmt(mh.verdi, 1)} m – brukes i stedet.</span>` : ''; })()}</label>
      <label>Vegetasjonstype <select name="vegetasjon"><option value="">–</option>${opsjoner([...new Set([...SKOGTYPER, b.vegetasjon?.kode].filter(Boolean))].map((k) => [k, `${k} ${VEG_TYPER[k]?.navn || b.vegetasjon?.navn || ''}`]), b.vegetasjon?.kode)}</select>${vegKildeHtml(b)}</label>
      <label>Råte (% av stammene) <input name="raate" type="number" min="0" max="100" step="5" value="${b.raate ?? ''}" placeholder="ukjent"><span class="hint" style="font-weight:400">Brukes i tiltaksforslagene: mye råte i gran gir tidligere hogst og treslagsskifte.</span></label>
      <label class="avkrysning" style="flex-direction:row;align-items:center;margin-top:18px"><input type="checkbox" name="miljo" ${b.miljo ? 'checked' : ''}> Miljøfigur / nøkkelbiotop</label>
      <label class="hel">Merknad <textarea name="merknad" rows="2">${esc(b.merknad)}</textarea></label>
    </form>
    ${ekstra.length ? `<details class="ekstra"><summary>Andre felt fra importen (${ekstra.length})</summary>${ekstra.map(([k, v]) => `<div><b>${esc(k)}</b>: ${esc(v)}</div>`).join('')}</details>` : ''}
    </div>
    <div class="bd-panel" data-bd-panel="miljo" ${fane === 'miljo' ? '' : 'hidden'}>
    ${antMiljo ? '' : '<p class="hint">Ingen kjente hensyn for bestandet. Kantsone, bratthet, markfuktighet, naturtyper, Marka og planer vises her når de er hentet.</p>'}
    ${miljo.kantsone}${miljo.bratt}${miljo.fukt}${miljo.natur}${miljo.marka}${miljo.plan}
    ${artsSeksjonHtml(b)}
    </div>
    <div class="bd-panel" data-bd-panel="satellitt" ${fane === 'satellitt' ? '' : 'hidden'}>
    ${laserHtml(b)}
    ${trehoydeHtml(b)}
    ${b.geometri ? `<details class="sat-detalj" id="satDetalj" open><summary>🛰 Satellittbilder ${SATELLITT_AAR[0]}–${SISTE_SATELLITTAAR} – se endringer siden taksten</summary><div id="satStripe"></div></details>` : ''}
    </div>`;

  // Satellittbildene lastes først når delen åpnes (åtte bilder per bestand).
  const satD = $('#satDetalj');
  if (satD) {
    const fyll = () => { if (satD.open && !satD.closest('[hidden]') && !$('#satStripe').innerHTML) $('#satStripe').innerHTML = bestandStripeHtml(b); };
    satD.addEventListener('toggle', () => { visDetalj.satAapen = satD.open; fyll(); }); fyll();
    satD.addEventListener('click', (e) => { const k = e.target.closest('[data-sat-aar]'); if (k) visSatellittAar(Number(k.dataset.satAar), b); });
  }
  $('#detaljSkjema').addEventListener('change', (e) => {
    if (e.target.name === 'vegetasjon' && S.kantsone) setTimeout(() => sikreKantsone({ tving: true, stille: true }), 300); // ny vegetasjonstype kan gi 30 m kantsone
    const f = e.target; const navn = f.name;
    let v = f.type === 'checkbox' ? f.checked : f.value;
    if (['areal', 'alder', 'volumDaa', 'treantall', 'hoyde', 'bonitet', 'hogstklasse', 'raate'].includes(navn)) v = v === '' ? null : Number(v);
    if (navn === 'raate') { if (v == null || !Number.isFinite(v)) delete b.raate; else b.raate = Math.max(0, Math.min(100, v)); endret({ kart: false }); return; }
    if (navn === 'tetthetsklasse') { b.tetthetsklasse = v || null; if (!v) delete b.tetthetsklasse; endret({ kart: true }); visDetalj(); return; }
    if (navn === 'vegetasjon') { b.vegetasjon = v ? { kode: v, navn: VEG_TYPER[v]?.navn || b.vegetasjon?.navn || v, kilde: 'manuell' } : null; endret({ kart: true }); visDetalj(); return; }
    b[navn] = v;
    if (['alder', 'volumDaa', 'treantall', 'hoyde'].includes(navn)) b.takstAar = IAAR; // registrert i år
    endret({ kart: false });
    const sm = $('#bestandDetalj .bd-sammendrag'); if (sm) sm.innerHTML = bdSammendrag(b);
    if (navn === 'treslag') visDetalj();
    // Tiltaksmotoren sjekker om endringen gir nye eller utgåtte tiltak.
    clearTimeout(visDetalj.motorT); visDetalj.motorT = setTimeout(() => {
      const el = $('#motorBanner'); if (!el || valgtId !== b.id) return;
      el.innerHTML = motorBannerHtml(b);
      const us = $('#ungskogSeksjon'); const ny = ungskogSeksjonHtml(b);
      if (!!us !== !!ny) visDetalj(); else if (us && !us.contains(document.activeElement)) us.outerHTML = ny, kobleUngskog(b);
    }, 500);
  });
  kobleUngskog(b); kobleTreslag(b); kobleArter();
  $('#nyttTiltakSkjema').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    b.tiltak.push({ id: nyId('t'), type: d.get('type'), aar: Number(d.get('aar')), prioritet: Number(d.get('prioritet')), status: 'planlagt', kommentar: '' });
    endret(); visDetalj();
  });
  boks.querySelector('[data-handling="zoom"]').onclick = () => velgBestand(b.id);
  boks.querySelector('[data-mis="vis"]')?.addEventListener('click', () => visMisIKart(b));
  RKUI.kobleHurtig(boks, {
    b, melding,
    lagre: async (reg) => { const p = etikettPunkt(b.geometri) || [null, null]; S.registreringer.unshift({ id: nyId('r'), dato: new Date().toISOString(), ...reg, lat: p[1], lon: p[0], bestandId: b.id, kilde: 'bestandspanel' }); endret({ kart: false }); tegnRegistreringer(); },
    etterLagring: (x) => { visDetalj(); aapneRelaskopForslag(x); },
  });
  boks.querySelector('[data-rk-bestand]')?.addEventListener('click', (e) => { const h = e.target.closest('[data-rk]')?.dataset.rk; if (h === 'vis-forslag') aapneRelaskopForslag(b); if (h === 'angre' && confirm('Angre oppdateringen fra relaskopmålingene?')) { RK.angre(b); endret({ kart: true }); visDetalj(); melding('Oppdateringen er angret.'); } });
  const hfKnapp = boks.querySelector('[data-handling="hogstform"]'); if (hfKnapp) hfKnapp.onclick = () => aapneHogstform({ S, b, inn: inn(), endret, nyId, melding, visDetalj });
  const kbKnapp = boks.querySelector('[data-handling="karbon-bestand"]'); if (kbKnapp) kbKnapp.onclick = () => aapneKarbonBestand({ S, b, iAar: IAAR });
  const lhHent = boks.querySelector('[data-handling="laser-hent"]'); if (lhHent) lhHent.onclick = () => beregnLaser({ tving: true });
  for (const k of boks.querySelectorAll('[data-handling="laser-bruk"]')) k.onclick = () => brukLaser([b.id], { bonitet: k.dataset.bonitet === '1' });
  const thHent = boks.querySelector('[data-handling="trehoyde-hent"]'); if (thHent) thHent.onclick = () => beregnTrehoyde({ tving: true });
  const saVis = boks.querySelector('[data-handling="satavvik-vis"]'); if (saVis) saVis.onclick = () => { if (erMobil()) settArk('lav'); visSatAvvik(saVis.dataset.id); };
  const trKnapp = boks.querySelector('[data-handling="tommerraad"]'); if (trKnapp) trKnapp.onclick = () => aapneTommerraad({ S, b, inn: inn(), iAar: IAAR, melding, endret: () => { lagreSnart(); visDetalj(); } });
  boks.querySelector('[data-handling="skog3d"]').onclick = async () => {
    if (!b.geometri) { melding('Bestandet har ingen kartgeometri.'); return; }
    const { aapneVirtuellSkog } = await import('./skog3d.js');
    aapneVirtuellSkog({ S, b, inn: inn(), melding });
  };
  const vegKnapp = boks.querySelector('[data-handling="hent-veg"]'); if (vegKnapp) vegKnapp.onclick = hentVegetasjonForPlan;
  boks.querySelector('[data-handling="del"]').onclick = () => startDeling(b);
  const angre = boks.querySelector('[data-handling="angre-deling"]'); if (angre) angre.onclick = angreDeling;
  boks.querySelector('[data-handling="grense"]').onclick = () => {
    if (redigerMarkorer.length) { avsluttGrenseRedigering(); visDetalj(); return; }
    if (!b.geometri) { melding('Bestandet har ingen geometri. Tegn det med «Tegn bestand» og slett dette, eller importer kart.'); return; }
    startGrenseRedigering(b); visDetalj();
  };
  boks.querySelector('[data-handling="slett"]').onclick = () => {
    if (!confirm(`Slette bestand ${b.nr}?`)) return;
    S.bestand = S.bestand.filter((x) => x.id !== b.id); valgtId = null; avsluttGrenseRedigering();
    endret({ kart: true });
  };
}

// Tetthet a/b (SOSI SP_HKL): registrert, beregnet fra treantall før regulering for HK I–II, hint for HK III–V.
function tetthetFeltHtml(b) {
  const h = hk(b); const t = tetthet(b, { inn: inn(), hk: h });
  const navn = 'Tetthet';
  const tom = t.kilde === 'beregnet' ? `Beregn (${t.klasse} – ${tetthetNavn(h, t.klasse)})` : 'Ikke vurdert';
  return `<label>${navn} <select name="tetthetsklasse"><option value="">${esc(tom)}</option>${['a', 'b'].map((k) => `<option value="${k}" ${b.tetthetsklasse === k ? 'selected' : ''}>${k} – ${esc(tetthetNavn(h, k))}</option>`).join('')}</select><span class="hint" style="font-weight:400">${esc(t.kilde === 'registrert' ? 'Registrert' : t.hint || t.forklaring)}</span></label>`;
}

// Ungskogfelt (HK I–II) og økonomisk effekt av å gjennomføre eller ikke gjennomføre ungskogpleie/planting.
// Treslagsfordeling og volum per treslag i bestandsinfoen. Andelene kan skrives inn (prosent).
const TS_KILDE = { registrert: 'Registrert', import: 'Fra planen', sr16: 'SR16-anslag', hovedtreslag: 'Bare hovedtreslag' };
function treslagSeksjonHtml(b) {
  const v = volumPerTreslag(b, inn()); const avvik = avvikHovedtreslag(b);
  const pst = (x) => Math.round(x * 100);
  return `<div id="treslagSeksjon" class="treslag-seksjon">
    <div class="treslag-topp"><h3>Treslag og volum</h3><span class="ungskog-kilde ${v.kilde === 'registrert' ? 'registrert' : v.kilde === 'hovedtreslag' ? 'beregnet' : 'data'}" title="${esc(v.forklaring)}">${TS_KILDE[v.kilde]}</span></div>
    <div class="treslag-stolpe" role="img" aria-label="Treslagsfordeling: ${TRESLAG_REKKE.map((t) => `${TRESLAG_NAVN[t]} ${pst(v.rader.find((r) => r.t === t).andel)} %`).join(', ')}">${v.rader.filter((r) => r.andel > 0).map((r) => `<span style="flex:${r.andel};background:${TRESLAG_FARGE[r.t]}">${r.andel >= 0.12 ? `${TRESLAG_NAVN[r.t]} ${pst(r.andel)} %` : ''}</span>`).join('')}</div>
    <table class="treslag-tabell"><thead><tr><th>Treslag</th><th>Andel</th><th class="t">m³/daa</th><th class="t">m³</th><th class="t" title="Rotnetto ved hogst nå: pris minus driftskostnad per treslag (Innstillinger)">Rotnetto</th></tr></thead><tbody>
      ${v.rader.map((r) => `<tr><td><i style="background:${TRESLAG_FARGE[r.t]}"></i>${TRESLAG_NAVN[r.t]}</td><td><label class="pst-felt"><input type="text" inputmode="decimal" data-andel="${r.t}" value="${v.kilde === 'hovedtreslag' ? '' : pst(r.andel)}" placeholder="${pst(r.andel)}" aria-label="Andel ${TRESLAG_NAVN[r.t].toLowerCase()} i prosent"> %</label></td><td class="t">${fmt(r.daa, 1)}</td><td class="t"><b>${fmt(r.m3)}</b></td><td class="t">${fmt(r.netto / 1000)}k <small class="hint">(${fmt(r.perM3)}/m³)</small></td></tr>`).join('')}
      <tr class="sum"><td>Sum</td><td>100 %</td><td class="t">${fmt(v.volumDaa, 1)}</td><td class="t"><b>${fmt(v.m3)}</b></td><td class="t"><b>${fmt(v.netto / 1000)}k</b></td></tr></tbody></table>
    <small class="hint">${esc(v.forklaring)}. Volumet er stående volum i dag fordelt etter andelene. Rotnetto (kr) er pris minus driftskostnad per treslag ved hogst nå – verdiberegningen, tiltakene og rapportene bruker samme fordeling.${avvik ? ` <b>${TRESLAG_NAVN[avvik]} dominerer, men hovedtreslaget er ${esc(TRESLAG[b.treslag] || 'gran').toLowerCase()}.</b> <button class="lenkeknapp" type="button" data-hovedtreslag="${avvik}">Sett hovedtreslag til ${TRESLAG_NAVN[avvik].toLowerCase()}</button>` : ''}${v.kilde !== 'hovedtreslag' ? ' <button class="lenkeknapp" type="button" data-andel-nullstill>Nullstill</button>' : ''}</small>
  </div>`;
}
function kobleTreslag(b) {
  const el = $('#treslagSeksjon'); if (!el) return;
  // Lagres når du forlater andelsfeltene (eller trykker Enter), så du kan skrive inn alle tre først. Summen vises mens du skriver.
  const les = () => Object.fromEntries(TRESLAG_REKKE.map((t) => [t, el.querySelector(`[data-andel="${t}"]`).value.trim()]));
  const start = JSON.stringify(les()); const sumCelle = el.querySelector('tr.sum td:nth-child(2)');
  const summer = (v) => TRESLAG_REKKE.reduce((s, t) => s + (Number(String(v[t]).replace(',', '.')) || 0), 0);
  const lagre = () => {
    const verdier = les(); if (JSON.stringify(verdier) === start || TRESLAG_REKKE.every((t) => verdier[t] === '')) return;
    if (!settTreslagAndel(b, verdier)) { melding('Andelen må være et tall mellom 0 og 100.'); return; }
    const sum = summer(verdier); if (Math.abs(sum - 100) > 0.5) melding(`Andelene summerte seg til ${fmt(sum)} % – skalert til 100 %.`);
    endret({ kart: false }); visDetalj();
  };
  el.addEventListener('input', (e) => { if (!e.target.closest('[data-andel]')) return; const s = summer(les()); sumCelle.textContent = `${fmt(s)} %`; sumCelle.classList.toggle('avvik', Math.abs(s - 100) > 0.5); });
  el.addEventListener('focusout', (e) => { if (e.target.closest('[data-andel]') && !e.relatedTarget?.closest?.('[data-andel]')) lagre(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('[data-andel]')) { e.preventDefault(); lagre(); } });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-andel-nullstill]')) { settTreslagAndel(b, {}); endret({ kart: false }); visDetalj(); }
    const h = e.target.closest('[data-hovedtreslag]'); if (h) { b.treslag = h.dataset.hovedtreslag; endret({ kart: true }); visDetalj(); }
  });
}

// Treantall per treslag i hogstklasse II, før og etter regulering.
function treantallTreslagHtml(b) {
  if (!visTreantallTreslag(b, inn())) return '';
  const d = treantallPerTreslag(b, { inn: inn() });
  const kol = (fase) => { const x = d[fase]; return TRESLAG_REKKE.map((t) => `<td><input type="text" inputmode="numeric" data-tt-fase="${fase}" data-tt="${t}" value="${x.kilde === 'registrert' ? x[t] : ''}" placeholder="${fmt(x[t])}" aria-label="${TRESLAG_NAVN[t]} ${fase === 'for' ? 'før' : 'etter'} regulering, trær per daa"></td>`); };
  const f = kol('for'); const e = kol('etter');
  const merke = (x) => `<span class="ungskog-kilde ${x.kilde === 'registrert' ? 'registrert' : 'beregnet'}">${x.kilde === 'registrert' ? 'Registrert' : x.kilde === 'fordelt' ? 'Fordelt' : 'Beregnet'}</span>`;
  return `<div class="treantall-treslag">
    <h4>Treantall per treslag <small>(trær/daa)</small></h4>
    <table class="treslag-tabell tt"><thead><tr><th></th>${TRESLAG_REKKE.map((t) => `<th><i style="background:${TRESLAG_FARGE[t]}"></i>${TRESLAG_NAVN[t]}</th>`).join('')}<th class="t">Sum</th></tr></thead><tbody>
      <tr><td>Før regulering ${merke(d.for)}</td>${f.join('')}<td class="t"><b>${fmt(d.for.sum)}</b></td></tr>
      <tr><td>Etter regulering ${merke(d.etter)}</td>${e.join('')}<td class="t"><b>${fmt(d.etter.sum)}</b></td></tr></tbody></table>
    <small class="hint">${d.for.kilde === 'registrert' && d.etter.kilde === 'registrert' ? 'Registrert i felt. Tøm feltene i en rad for å bruke beregnede verdier.' : esc(d.forklaring)} Anbefalt etter regulering: ca. ${fmt(d.maal)} trær/daa.</small>
  </div>`;
}

// ---------- Rødlistede arter og tiltak (js/artsfilter.js) ----------
// Funn fra Artskart og livsmiljø fra Rødlista 2021 lagres i planen (S.artsfunn) og vurderes per bestand og tiltak.
let artsHenter = false;
async function hentArtsfunnForPlan({ stille = false } = {}) {
  const geom = eiendomGeom(); if (!geom) { if (!stille) melding('Planen har ingen eiendomsgrense eller bestand med kart – kan ikke hente artsfunn.'); return; }
  if (artsHenter) return; artsHenter = true; const planId = S.planId;
  if (!stille) melding('Henter rødlistede artsfunn fra Artskart og livsmiljø fra Rødlista …', 15000);
  if (valgtId) visDetalj();
  try {
    const ny = await AF.hentForEiendom(geom);
    if (S.planId === planId) {
      const { data, nyeNaa } = AF.slaSammen(S.artsfunn, ny, geom); S.artsfunn = data; lagreSnart();
      const n = new Set(data.funn.map((f) => f.sciId)).size;
      if (nyeNaa.length) melding(`🦋 ${nyeNaa.length === 1 ? 'Ny rødlistet art' : `${nyeNaa.length} nye rødlistede arter`} registrert i Artskart i eller nær ${S.eiendom?.navn || 'eiendommen'}: ${nyeNaa.slice(0, 3).map((a) => `${a.navn} (${a.kategori})`).join(', ')}${nyeNaa.length > 3 ? ' …' : ''}`, 9000);
      else if (!stille) melding(`${data.funn.length} rødlistede funn av ${n} arter i og rundt eiendommen.${data.avkortet ? ' (Mange funn – bare de 5000 første er med.)' : ''}`, 6000);
    }
  } catch (e) { if (!stille) melding(`Kunne ikke hente artsfunn: ${e.message}`, 6000); }
  artsHenter = false; if (S.planId !== planId) return; tegnArtsfunn(); tegnLegend(); if (valgtId) visDetalj();
}
// 🦋 Henter artsfunnene automatisk når planen opprettes eller åpnes, og fornyer dem daglig mens appen er åpen.
function sikreArtsfunn() {
  if (artsHenter || navigator.onLine === false || document.visibilityState === 'hidden') return;
  if (!AF.trengerOppdatering(S.artsfunn, eiendomGeom())) return;
  hentArtsfunnForPlan({ stille: true });
}
function tegnArtsfunn() {
  if (!artsfunnLag) return; artsfunnLag.clearLayers(); if (!S.artsfunn?.funn?.length) return;
  const r = tegnArtsfunn.r || (tegnArtsfunn.r = L.canvas({ padding: 0.3 }));
  for (const f of S.artsfunn.funn) {
    const art = S.artsfunn.arter?.[f.sciId]; const kat = String(art?.kategori || f.status || '').replace(/[^A-Z]/g, '').slice(0, 2); const k = AF.KATEGORI[kat] || { farge: '#888', navn: kat };
    L.circleMarker([f.lat, f.lon], { renderer: r, radius: 5, color: '#fff', weight: 1, fillColor: k.farge, fillOpacity: 0.9 }).bindPopup(() => `<b>${esc(art?.navn || f.navn)}</b> <i>${esc(f.vit)}</i><br><span style="color:${k.farge};font-weight:700">${esc(kat)} – ${esc(k.navn)}</span>${art?.gruppe ? ` · ${esc(art.gruppe)}` : ''}<br>${esc(f.dato || 'ukjent dato')}${f.presisjon ? ` · ±${Math.round(f.presisjon)} m` : ''}${f.hekking ? ' · hekking/yngling' : ''}${f.habitat ? `<br><small>Habitat: ${esc(f.habitat)}</small>` : ''}${art ? `<br><small>${esc(AF.profil(art).forklaring)}</small>` : ''}<br>${[f.lenke ? `<a href="${esc(f.lenke)}" target="_blank" rel="noopener">Funnet i Artskart</a>` : '', art?.url ? `<a href="${esc(art.url)}" target="_blank" rel="noopener">Rødlistevurdering</a>` : ''].filter(Boolean).join(' · ')}`, { maxWidth: 300 }).addTo(artsfunnLag);
  }
}
const AS_KAT = (k) => `<span class="as-kat" style="background:${(AF.KATEGORI[k] || {}).farge || '#888'}">${esc(k || '?')}</span>`;
function artRadHtml(a, kompakt = false) {
  return `<div class="as-rad ${a.niva.toLowerCase()}"><span class="as-niva">${a.niva}</span><div><b>${esc(a.navn)}</b> <i>${esc(a.vit)}</i> ${AS_KAT(a.kategori)}${kompakt ? '' : `<small>${esc(a.grunner.join(' · '))}</small><small class="as-lenker">${AF.lenker(a).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.navn)}</a>`).join(' · ')}${a.funn[0]?.lenke ? ` · <a href="${esc(a.funn[0].lenke)}" target="_blank" rel="noopener">Funnet (${a.funn.length})</a>` : ''}</small>`}</div></div>`;
}
function artsSeksjonHtml(b) {
  const d = S.artsfunn; const aapen = visDetalj.artsAapen ? 'open' : '';
  if (!b.geometri) return '';
  if (!d) return `<details class="arts-seksjon" id="artsSeksjon" ${aapen}><summary><b>🦋 Rødlistede arter og tiltak</b> <span class="hint">ikke hentet</span></summary>
    <p class="hint">Henter rødlistede artsfunn fra Artskart i og rundt eiendommen, og hva artene trenger av livsmiljø fra Rødlista 2021. Hver art vurderes mot de planlagte tiltakene i bestandet: <b>S1</b> direkte relevant, <b>S2</b> betinget, <b>S3</b> ikke påvirket.</p>
    <div class="knapperad"><button class="knapp liten primar" type="button" data-arter="hent" ${artsHenter ? 'disabled' : ''}>${artsHenter ? 'Henter fra Artskart …' : 'Hent artsfunn fra Artskart'}</button></div><p class="hint">Funnene hentes automatisk når planen opprettes eller åpnes, og oppdateres hver dag.</p></details>`;
  const v = AF.vurderBestand(d, b, { inn: inn(), iAar: IAAR });
  const pille = (n, k) => (n ? `<span class="as-pille ${k.toLowerCase()}">${k} ${n}</span>` : '');
  const maks = (t) => ({ S1: t.arter.filter((a) => a.niva === 'S1').length, S2: t.arter.filter((a) => a.niva === 'S2').length });
  const sum = v.tiltak.reduce((x, t) => { const m = maks(t); return { S1: Math.max(x.S1, m.S1), S2: Math.max(x.S2, m.S2) }; }, { S1: 0, S2: 0 });
  return `<details class="arts-seksjon" id="artsSeksjon" ${aapen}><summary><b>🦋 Rødlistede arter og tiltak</b> ${pille(sum.S1, 'S1')}${pille(sum.S2, 'S2')}${d.nye?.length ? `<span class="as-pille ny">🆕 ${d.nye.length} ny${d.nye.length === 1 ? '' : 'e'}</span>` : ''}${!sum.S1 && !sum.S2 ? '<span class="hint">ingen relevante funn</span>' : ''}</summary>
    ${v.tiltak.length ? v.tiltak.map((t) => { const s3 = t.arter.filter((a) => a.niva === 'S3'); const rel = t.arter.filter((a) => a.niva !== 'S3'); return `<h4>${esc(TILTAKSTYPER[t.type]?.navn || t.type)}${t.aar ? ` ${t.aar}` : ''}${t.antatt ? ' <span class="hint">(ingen planlagte tiltak – vurdert mot sluttavvirkning)</span>' : ''}</h4>
      ${rel.length ? rel.map((a) => artRadHtml(a)).join('') : '<p class="hint">Ingen kjente rødlistede arter som påvirkes av tiltaket.</p>'}
      ${s3.length ? `<details class="as-s3"><summary>S3 – ikke påvirket av tiltaket (${s3.length})</summary>${s3.map((a) => `<div class="as-rad s3"><span class="as-niva">S3</span><div><b>${esc(a.navn)}</b> ${AS_KAT(a.kategori)}<small>${esc(a.grunner.join(' · '))}</small></div></div>`).join('')}</details>` : ''}`; }).join('') : '<p class="hint">Ingen rødlistede funn innen 1 km fra bestandet.</p>'}
    <p class="hint as-fot">⚠ Ingen kjente funn betyr ikke at arter mangler – Artskart viser bare det som er registrert, og sensitive arter vises grovt eller ikke. Reglene (S1–S3) er et første utkast og skal kvalitetssikres faglig. ${esc(d.kilde || AF.KILDE)} Hentet ${new Date(d.hentet).toLocaleDateString('nb-NO')} – oppdateres automatisk hver dag.${d.nye?.length ? ` <b>Nye siden forrige henting:</b> ${d.nye.map((a) => `${esc(a.navn)} (${esc(a.kategori)})`).join(', ')}.` : ''} <button class="lenkeknapp" type="button" data-arter="hent">${artsHenter ? 'Henter …' : 'Oppdater nå'}</button> · <button class="lenkeknapp" type="button" data-arter="kart">Vis i kartet</button></p>
  </details>`;
}
function kobleArter() {
  const el = $('#artsSeksjon'); if (!el) return;
  el.addEventListener('toggle', () => { visDetalj.artsAapen = el.open; });
  el.addEventListener('click', (e) => { const h = e.target.closest('[data-arter]')?.dataset.arter; if (h === 'hent') { visDetalj.artsAapen = true; hentArtsfunnForPlan(); } if (h === 'kart') { if (!kart.hasLayer(artsfunnLag)) artsfunnLag.addTo(kart); else tegnArtsfunn(); } });
}

function ungskogSeksjonHtml(b) {
  if (!erUngskog(b, inn())) return '';
  const e = effektFor(b, { inn: inn(), vInn: { ...STANDARD_VERDI, ...S.verdi }, iAar: IAAR });
  const planlagt = e && (b.tiltak || []).some((t) => t.type === e.type && t.status !== 'utfort');
  return `<div id="ungskogSeksjon" class="ungskog-seksjon">
    <h3 style="margin-top:14px">${ikkeForynget(b, inn()) ? 'Foryngelse' : 'Ungskog'} (hogstklasse ${HK_ROMERTALL[hk(b)]})</h3>
    <p class="hint" style="margin:0">Tomme felt viser beregnet verdi. Skriv inn målte verdier for å overstyre – de brukes av tiltaksmotoren og effektberegningen.</p>
    ${ungskogHtml(ungskogData(b, { inn: inn() }), { inputs: true })}
    ${treantallTreslagHtml(b)}
    ${e ? `<h3 style="margin-top:10px">Effekt av ${e.type === 'ungskogpleie' ? 'ungskogpleie' : 'planting'}</h3>${effektHtml(e)}
      ${planlagt ? '' : `<div class="knapperad"><button class="knapp liten primar" type="button" data-handling="effekt-tiltak" data-type="${e.type}">Legg til ${e.type === 'ungskogpleie' ? 'ungskogpleie' : 'planting'} ${IAAR}</button></div>`}` : ''}
  </div>`;
}

function kobleUngskog(b) {
  const us = $('#ungskogSeksjon'); if (!us) return;
  // Treantall per treslag: hele raden lagres når du forlater den (eller trykker Enter). Tomme felt får den beregnede
  // verdien, og en helt tom rad fjerner registreringen.
  const startTt = Object.fromEntries(['for', 'etter'].map((fz) => [fz, [...us.querySelectorAll(`[data-tt-fase="${fz}"]`)].map((x) => x.value).join('|')]));
  const lagreTt = (fase) => {
    const felt = [...us.querySelectorAll(`[data-tt-fase="${fase}"]`)]; if (!felt.length || felt.map((x) => x.value).join('|') === startTt[fase]) return;
    const tom = felt.every((x) => x.value.trim() === '');
    const verdier = Object.fromEntries(felt.map((x) => [x.dataset.tt, tom ? '' : (x.value.trim() || x.placeholder.replace(/\s/g, ''))]));
    if (!settTreantallTreslag(b, fase, verdier)) { melding('Ugyldig treantall.'); return; }
    endret(); visDetalj();
  };
  us.addEventListener('focusout', (e) => { const tt = e.target.closest('[data-tt]'); if (tt && e.relatedTarget?.closest?.('[data-tt]')?.dataset.ttFase !== tt.dataset.ttFase) lagreTt(tt.dataset.ttFase); });
  us.addEventListener('keydown', (e) => { const tt = e.target.closest('[data-tt]'); if (tt && e.key === 'Enter') { e.preventDefault(); lagreTt(tt.dataset.ttFase); } });
  us.addEventListener('change', (e) => {
    if (e.target.closest('[data-tt]')) return;
    const f = e.target.closest('[data-ungskog]'); if (!f) return;
    if (!settUngskog(b, f.dataset.ungskog, f.value.trim())) { melding('Ugyldig verdi.'); f.focus(); return; }
    endret(); visDetalj();
  });
  us.querySelector('[data-handling="effekt-tiltak"]')?.addEventListener('click', (e) => {
    b.tiltak = b.tiltak || [];
    b.tiltak.push({ id: nyId('t'), type: e.currentTarget.dataset.type, aar: IAAR, prioritet: 1, status: 'planlagt', kommentar: 'Lagt til fra effektberegningen' });
    endret(); visDetalj();
  });
}

// ---------------------------------------------------------------- tiltak
function alleTiltak() {
  return S.bestand.flatMap((b) => (b.tiltak || []).map((t) => ({ ...t, bestand: b })));
}

function tiltakOkonomi(t) {
  // Tiltak registrert med sporlogg har eget areal (dekningen), ellers hele bestandet.
  const b = t.bestand; const areal = t.arealDaa ?? b.areal ?? 0;
  if (HOGSTTYPER.includes(t.type)) {
    const aarFrem = Math.max(0, (t.aar || IAAR) - IAAR);
    const v = framskriv([b], aarFrem, inn(), { folgPlan: false }).perBestand.get(b.id)[aarFrem].volumDaa * areal;
    const m3 = v * hogstAndel(t.type, inn(), t);
    const netto = m3 * hogstNettoPerM3(t.type, b, inn());
    const brutto = m3 * (inn().pris[b.treslag] ?? inn().pris.G);
    return { m3, netto, skogfond: brutto * inn().skogfondProsent / 100 };
  }
  return { m3: 0, netto: -tiltakKostnad(t.type, areal, inn()), skogfond: 0 };
}

// «Hvorfor?» for tiltak fra tiltaksmotoren: begrunnelse og faglige kilder.
function begrunnelseHtml(t) {
  const tekst = t.begrunnelse || t.motor?.begrunnelse; if (!tekst) return '';
  const kilder = t.kilder || t.motor?.kilder || [];
  return `<details class="begrunnelse"><summary><span class="auto-merke">Auto</span> Hvorfor?${(t.periode || t.motor?.periode) === 'lang' ? ' · lang sikt' : ''}</summary><p>${esc(tekst)}</p>${kilder.length ? `<ul>${kilder.map((k) => MOTOR_KILDER[k]).filter(Boolean).map((k) => `<li>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.navn)}</a>` : esc(k.navn)}</li>`).join('')}</ul>` : ''}</details>`;
}

// Merke på tiltak som ligger i et oppdrag (trykk åpner oppdraget).
function oppdragMerke(t) {
  const o = t.oppdragId && (S.oppdrag || []).find((x) => x.id === t.oppdragId); if (!o) return '';
  const st = OPPDRAGSSTATUS[o.status] || OPPDRAGSSTATUS.utkast;
  return ` <a href="#" class="oppdrag-merke" data-handling="oppdrag" data-oppdrag="${o.id}" style="--farge:${st.farge}">${esc(o.nr)} · ${esc(st.navn)}</a>`;
}

function tiltakRadHtml(t, { velg = false } = {}) {
  const b = t.bestand; const ok = tiltakOkonomi(t);
  const utfort = t.status === 'utfort';
  const kanVelges = velg && !t.forslag && tiltakLedig(t, S.oppdrag) && (!maalOppdrag || oppdragstype(t.type) === oppdragstype(maalOppdrag.type));
  const kanOppdrag = !t.forslag && !utfort && !velg && t.id && tiltakLedig(t, S.oppdrag);
  const tutv = !velg && !t.forslag && t.id && tiltaksutvalgVisning ? tiltaksutvalgVisning.radBoks(t) : '';
  return `<div class="tiltak-rad tr ${utfort ? 'status-utfort' : ''} ${t.forslag ? 'forslag' : ''} ${velg ? 'velgbar' : ''} ${tutv ? 'tutv' : ''} ${valgteTiltak.has(t.id) ? 'valgt' : ''}" data-bestand="${b.id}" data-tiltak="${t.id || ''}">
    ${tutv}
    ${velg && !t.forslag ? `<input type="checkbox" class="velg-tiltak" data-handling="velg" aria-label="Velg ${esc(TILTAKSTYPER[t.type]?.navn || t.type)} i bestand ${esc(b.nr)}" ${valgteTiltak.has(t.id) ? 'checked' : ''} ${kanVelges ? '' : 'disabled'} title="${kanVelges ? 'Ta med i oppdraget' : 'Kan ikke velges: ligger i et aktivt oppdrag, er utført eller er en annen type enn oppdraget'}">` : ''}
    <div class="tr-hoved">
      <div class="tittel">${utfort ? '<span class="tr-ok" title="Utført">✓</span> ' : ''}${esc(TILTAKSTYPER[t.type]?.navn || t.type)} – bestand <a href="#" data-handling="vis" title="Åpne bestandet">${esc(b.nr)}</a> <span class="hint">${t.aar}${!utfort && t.frist && t.frist > t.aar ? ` – senest ${t.frist}` : ''}${utfort && t.utfortDato ? `, utført ${esc(t.utfortDato)}` : ''}</span>${t.prioritet ? ` <span class="prio prio-${t.prioritet}" title="Prioritet ${t.prioritet} (1 er høyest)">P${t.prioritet}</span>` : ''}${oppdragMerke(t)}</div>
      <div class="info">${t.arealDaa != null && t.arealDaa < (b.areal || 0) - 0.05 ? `${fmt(t.arealDaa, 1)} av ${fmt(b.areal, 1)} daa` : `${fmt(b.areal, 1)} daa`} · ${b.treslag || ''}${b.bonitet ?? ''}${ok.m3 ? ` · ca. ${fmt(ok.m3)} m³` : ''} · ${ok.netto >= 0 ? 'netto' : 'kostnad'} ca. ${fmt(Math.abs(ok.netto))} kr${ok.skogfond ? ` · skogfond ${fmt(ok.skogfond)} kr` : ''}${t.kommentar ? ` · ${esc(t.kommentar)}` : ''}</div>
      ${begrunnelseHtml(t)}
      ${stolpe().tiltakHint(t)}
      ${t.status !== 'utfort' && KANT.BERORTE_TILTAK.includes(t.type) && KANT.harKantsone(b) ? `<div class="kantsone-hint">💧 ${esc(String(b.kantsone.daa).replace('.', ','))} daa kantsone mot vann holdes utenfor – flersjiktet og urørt, ingen kjøring</div>` : ''}
      <div class="tr-handlinger">
        ${t.forslag ? `<button class="knapp liten primar" data-handling="godta" type="button">＋ Legg til i planen</button>${t.ajForslag ? '<button class="knapp liten" data-handling="forkast" type="button">Forkast</button>' : ''}` : `<button class="knapp liten utfort-knapp${utfort ? ' er-utfort' : ''}" data-handling="utfort" type="button" aria-pressed="${utfort}" title="${utfort ? 'Angre – sett tilbake til planlagt' : 'Marker tiltaket som utført'}">${utfort ? '↶ Angre utført' : '✓ Marker utført'}</button>`}
        ${kanOppdrag && oppdragstype(t.type) ? `<button class="knapp liten tr-tilbud" data-be-om-tilbud data-tiltak-id="${esc(t.id)}" type="button" title="Få pris på dette tiltaket fra en entreprenør, tømmerkjøper eller planteleverandør">📨 Be om tilbud</button><button class="knapp liten" data-handling="nytt-oppdrag" type="button" title="Lag et oppdrag med dette tiltaket – for bestilling, driftsveg og skiltplan">＋ Oppdrag</button>` : ''}
        <button class="knapp liten" data-handling="zoom" type="button" title="Vis bestand ${esc(b.nr)} i kartet">🔍 Kart</button>
        ${t.forslag ? '' : '<button class="knapp liten" data-handling="endre-tiltak" type="button" title="Endre type, år, areal, prioritet eller kommentar">✎ Endre</button><button class="knapp liten tr-slett" data-handling="slett-tiltak" type="button" title="Slett tiltaket" aria-label="Slett tiltaket">✕</button>'}
      </div>
    </div>
  </div>`;
}

let forslag = [];
function tegnTiltak() {
  const status = $('#tiltakFilterStatus').value; const type = $('#tiltakFilterType').value;
  const liste = alleTiltak().filter((t) => (!status || (status === 'utfort' ? t.status === 'utfort' : t.status !== 'utfort')) && (!type || t.type === type))
    .sort((a, b) => a.aar - b.aar || (a.prioritet || 9) - (b.prioritet || 9) || sortNr(a.bestand.nr, b.bestand.nr));
  const perAar = new Map();
  for (const t of liste) { if (!perAar.has(t.aar)) perAar.set(t.aar, []); perAar.get(t.aar).push(t); }
  $('#tiltakListe').innerHTML = [...perAar].map(([aar, ts]) => {
    const ok = ts.map(tiltakOkonomi);
    const netto = ok.reduce((s, o) => s + o.netto, 0); const m3 = ok.reduce((s, o) => s + o.m3, 0); const fond = ok.reduce((s, o) => s + o.skogfond, 0);
    return `<div class="tiltak-aar"><h4>${aar}${aar < IAAR && status !== 'utfort' ? ' ⚠️ forfalt' : ''}<span>${m3 ? `${fmt(m3)} m³ · ` : ''}netto ${fmt(netto)} kr${fond ? ` · skogfond ${fmt(fond)} kr` : ''}</span></h4>${ts.map((t) => tiltakRadHtml(t, { velg: valgModus })).join('')}</div>`;
  }).join('') || (alleTiltak().length ? '<div class="tom">Ingen tiltak i utvalget. Prøv «Alle» eller «Alle typer» i filtrene over.</div>' : `<div class="tom tom-veiledning"><b>Ingen tiltak i planen ennå</b><ol><li><b>Tiltaksmotor</b> foreslår hogst, tynning, planting og ungskogpleie for alle bestand – velg prinsipp og trykk «Lag forslag».</li><li>Eller åpne et bestand (Bestand-fanen eller trykk i kartet) og legg til tiltak der.</li><li>Når tiltakene er i planen, lager du <b>oppdrag</b> for det som skal bestilles.</li></ol><button type="button" class="knapp liten" data-hjelp="tiltak">Les mer i brukerveiledningen</button></div>`);
  tegnValgLinje(); tiltaksutvalgVisning?.tegn();
  $('#motorPanel').innerHTML = `${foryngelseForslagHtml()}${motorKortHtml()}${endringerHtml()}<div id="flaterBoks">${flaterHtml()}</div>`;
  const motor = forslag.some((f) => f.motorForslag);
  const gruppe = (navn, liste) => (liste.length ? `<h4 class="forslag-gruppe">${navn} <span class="hint">${liste.length} tiltak</span></h4>${liste.map(tiltakRadHtml).join('')}` : '');
  const o = motor ? motorOppsummer(forslag.map((f) => ({ ...f, b: f.bestand })), S) : null;
  $('#forslagListe').innerHTML = forslag.length ? `<div class="kort"><div class="detalj-topp"><h3>${motor ? `Tiltaksmotor – ${esc(PRINSIPPER[motorForhand?.prinsipp]?.navn || '')}` : 'Forslag'} (${forslag.length})</h3><div class="knapperad" style="margin:0"><button class="knapp liten primar" id="godtaAlle" type="button">Legg til alle</button><button class="knapp liten" id="forkastForslag" type="button">Forkast</button></div></div>
    ${o ? `<p class="hint" style="margin:0 0 8px">${esc(o.tekst)}. ${motorForhand?.erstatt ? 'Tidligere automatiske tiltak som ikke er utført, erstattes. ' : ''}Manuelle tiltak beholdes.</p>` : ''}
    ${motor ? gruppe(`Kort sikt (${IAAR}–${IAAR + 9})`, forslag.filter((f) => f.periode === 'kort')) + gruppe(`Lang sikt (${IAAR + 10}–${IAAR + (motorForhand?.horisont || 30) - 1})`, forslag.filter((f) => f.periode !== 'kort')) : forslag.map(tiltakRadHtml).join('')}</div>` : '';
  const ga = $('#godtaAlle'); if (ga) ga.onclick = () => {
    if (motor && motorForhand?.erstatt) for (const b of S.bestand) if (!motorRyddet.has(b.id)) { b.tiltak = (b.tiltak || []).filter((t) => !(t.kilde === 'motor' && t.status !== 'utfort')); motorRyddet.add(b.id); }
    forslag.forEach(godtaForslag);
    if (motor) { for (const b of S.bestand) merkKjort(b, motorForhand.prinsipp); S.motor = { prinsipp: motorForhand.prinsipp, horisont: motorForhand.horisont, kjort: new Date().toISOString().slice(0, 10), versjon: MOTOR_VERSJON }; melding(`${forslag.length} tiltak lagt inn i tiltaksplanen.`); }
    forslag = []; motorRyddet = new Set(); endret();
  };
  const fk = $('#forkastForslag'); if (fk) fk.onclick = () => { forslag = []; tegnTiltak(); };
}

let motorForhand = null; let motorRyddet = new Set();
function godtaForslag(f) {
  if (f.motorForslag) {
    const b = f.bestand;
    // Første gang et bestand får motortiltak: fjern gamle automatiske, planlagte tiltak (ved «erstatt»).
    if (motorForhand?.erstatt && !motorRyddet.has(b.id)) { b.tiltak = (b.tiltak || []).filter((t) => !(t.kilde === 'motor' && t.status !== 'utfort')); motorRyddet.add(b.id); }
    b.tiltak.push(tilTiltak({ ...f, b }));
    delete b.tiltak.at(-1).bestand; delete b.tiltak.at(-1).forslag; delete b.tiltak.at(-1).motorForslag;
    return;
  }
  const { bestand, forslag: _, ...t } = f;
  bestand.tiltak.push({ ...t, id: nyId('t'), status: 'planlagt' });
}

// Kjører tiltaksmotoren og viser forslagene i Tiltak-fanen.
function kjorMotor({ prinsipp = 'balansert', horisont = 30, erstatt = true } = {}) {
  motorForhand = { prinsipp, horisont, erstatt }; motorRyddet = new Set();
  const grunnlag = erstatt ? { ...S, bestand: S.bestand.map((b) => ({ ...b, tiltak: (b.tiltak || []).filter((t) => !(t.kilde === 'motor' && t.status !== 'utfort')) })) } : S;
  const f = genererTiltak(grunnlag, { iAar: IAAR, horisont, prinsipp });
  forslag = f.map(({ b, ...x }) => ({ ...x, id: nyId('f'), bestand: finnBestand(b.id), forslag: true, motorForslag: true }));
  tegnTiltak();
  $('#forslagListe').scrollIntoView({ block: 'start', behavior: 'smooth' });
  melding(forslag.length ? `${forslag.length} forslag fra tiltaksmotoren. Se gjennom og legg til.` : 'Tiltaksmotoren fant ingen nye tiltak.');
}

function motorKortHtml() {
  const v = motorForhand || S.motor || { prinsipp: 'balansert', horisont: 30 };
  return `<details class="kort motor-kort" ${S.motor ? '' : 'open'}><summary><b>Tiltaksmotor</b> <span class="hint">${S.motor ? `sist kjørt ${esc(S.motor.kjort)} (${esc(PRINSIPPER[S.motor.prinsipp]?.navn || '')})` : 'lag tiltak automatisk ut fra biologi, bærekraft og økonomi'}</span></summary>
    <p class="hint">Motoren foreslår flatehogst eller lukket hogst, tynning, markberedning, planting og ungskogpleie for hvert bestand, på kort (0–10 år) og lang sikt. Den bruker bonitet, treslag, alder, høyde, treantall, PEFC-hensyn, stormrisiko og forventningsverdi, og fordeler hogsten slik at avvirkningen holder seg nær tilveksten.</p>
    <div class="motor-prinsipper">${Object.entries(PRINSIPPER).map(([k, p]) => `<label class="motor-prinsipp"><input type="radio" name="motorPrinsipp" value="${k}" ${v.prinsipp === k ? 'checked' : ''}><span><b>${esc(p.navn)}</b><small>${esc(p.beskrivelse)}</small></span></label>`).join('')}</div>
    ${markaMotorHtml(v.prinsipp)}
    <div class="verktoyrad"><label>Horisont <select id="motorHorisont">${[10, 20, 30].map((a) => `<option value="${a}" ${Number(v.horisont) === a ? 'selected' : ''}>${a} år</option>`).join('')}</select></label>
      <label class="avkrysning"><input type="checkbox" id="motorErstatt" checked> Erstatt tidligere automatiske tiltak</label>
      <button class="knapp primar" id="motorKjor" type="button">Lag forslag</button></div>
    <details class="motor-kilder"><summary>Faglig grunnlag</summary><ul>${Object.values(MOTOR_KILDER).map((k) => `<li>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.navn)}</a>` : esc(k.navn)}</li>`).join('')}</ul></details>
  </details>`;
}

// Markaforskriften i tiltaksmotoren: grensa for flatestørrelse (30/50 daa) og flyttekostnad for samdrift.
function markaMotorHtml(prinsipp) {
  if (!MARKAFORSKRIFT.gjelderPlan(S, prinsipp) && !S.markaFlate) return '';
  const g = MARKAFORSKRIFT.flategrense(S); const v = S.markaFlate?.grense || '';
  return `<div class="marka-motor"><b>🌲 Markaforskriften</b> ${S.marka?.iMarka ? 'gjelder for bestandene i Marka uansett prinsipp' : 'brukes fordi prinsippet «Marka og friluftsliv» er valgt'}: største hogstflate <b>${esc(g.tekst)}</b>${g.usikker && !v ? ' – kontroller grensa med kommunen' : ''}.
    <div class="verktoyrad"><label>Største flate <select id="markaGrense"><option value="" ${!v ? 'selected' : ''}>Automatisk (kommune)</option><option value="30" ${Number(v) === 30 ? 'selected' : ''}>30 daa</option><option value="50" ${Number(v) === 50 ? 'selected' : ''}>50 daa</option></select></label>
    <label title="Sparte kostnader når nabobestand hogges i samme drift">Flyttekostnad per drift <input type="text" inputmode="numeric" id="markaFlytte" size="7" value="${esc(String(S.markaFlate?.flytteKost ?? MARKAFORSKRIFT.MARKAFORSKRIFT.flytteKost))}"> kr</label></div>
    <a href="${MARKAFORSKRIFT.MARKAFORSKRIFT.url}" target="_blank" rel="noopener">Markaforskriften (Lovdata)</a></div>`;
}

// Hogstflater år for år: planen slik den er, pluss forslag fra tiltaksmotoren som ikke er lagt til ennå.
let flaterCache = { nokkel: '', t: null }; let flAarValgt = IAAR; let flaterApen = false;
function flaterTidslinje() {
  const mf = forslag.filter((f) => f.motorForslag);
  const nokkel = `${S.bestand.map((b) => `${b.id}:${(b.tiltak || []).map((t) => `${t.type}${t.aar}${t.status}${t.arealDaa ?? ''}`).join(',')}`).join('|')}#${mf.map((f) => `${f.bestand.id}${f.type}${f.aar}`).join(',')}#${S.markaFlate?.grense || ''}`;
  if (nokkel === flaterCache.nokkel) return flaterCache.t;
  const erstatt = mf.length && motorForhand?.erstatt;
  const plan = mf.length ? { ...S, bestand: S.bestand.map((b) => ({ ...b, tiltak: [...(b.tiltak || []).filter((t) => !(erstatt && t.kilde === 'motor' && t.status !== 'utfort')), ...mf.filter((f) => f.bestand.id === b.id).map((f) => tilTiltak({ ...f, b }))] })) } : S;
  const grense = MARKAFORSKRIFT.gjelderPlan(S, (mf.length ? motorForhand?.prinsipp : S.motor?.prinsipp)) ? MARKAFORSKRIFT.flategrense(S).daa : null;
  let t = null;
  try { t = flateTidslinje(plan, { iAar: IAAR, horisont: 30, grense }); t.plan = plan; t.forslag = !!mf.length; } catch (e) { console.warn('Hogstflater', e); }
  flaterCache = { nokkel, t };
  return t;
}
function flaterHtml() {
  const harHogst = S.bestand.some((b) => (b.tiltak || []).some((t) => t.status !== 'utfort' && ['sluttavvirkning', 'lukkethogst', 'tynning'].includes(t.type))) || forslag.some((f) => f.motorForslag);
  if (!harHogst) return '';
  const t = flaterTidslinje(); if (!t) return '';
  const g = t.grense ? MARKAFORSKRIFT.flategrense(S) : null;
  return `${t.forslag ? '<p class="hint" style="margin:8px 0 0">Viser planen med forslagene fra tiltaksmotoren.</p>' : ''}${flaterKortHtml(t, { valgt: flAarValgt, nr: (id) => finnBestand(id)?.nr ?? id, grenseInfo: g, esc, aapen: flaterApen, egneVarsel: (t.forslag ? motorForhand?.prinsipp : S.motor?.prinsipp) === 'marka' })}`;
}
function tegnFlater() { const boks = $('#flaterBoks'); if (boks) boks.innerHTML = flaterHtml(); if ($('#fargeEtter').value === 'flater') { oppdaterStiler(); tegnLegend(); } }

// Endringer på bestand siden motoren sist kjørte.
let endringCache = { nokkel: '', liste: [] };
function aktuelleEndringer() {
  if (!S.motor) return [];
  const nokkel = S.bestand.map((b) => `${b.id}:${b.motor?.signatur || ''}:${motorSignatur(b)}:${(b.tiltak || []).map((t) => `${t.id}${t.status}`).join(',')}`).join('|');
  if (nokkel !== endringCache.nokkel) { endringCache = { nokkel, liste: motorEndringer(S, { iAar: IAAR }) }; }
  return endringCache.liste;
}
function endringTekst(e) {
  return [...e.leggTil.map((f) => `+ ${TILTAKSTYPER[f.type].navn} ${f.aar}`), ...e.fjern.map((t) => `− ${TILTAKSTYPER[t.type].navn} ${t.aar}`)].join(' · ') || 'Ingen endringer i tiltakene';
}
function motorBannerHtml(b) {
  const e = aktuelleEndringer().find((x) => x.b.id === b.id && (x.leggTil.length || x.fjern.length));
  if (!e) return '';
  return `<div class="motor-banner" data-bestand="${b.id}"><div><span class="auto-merke">Auto</span> <b>Bestandet er endret</b> – tiltaksmotoren foreslår: ${esc(endringTekst(e))}</div>
    <div class="knapperad" style="margin:0"><button class="knapp liten primar" data-motor-endring="oppdater" type="button">Oppdater tiltak</button><button class="knapp liten" data-motor-endring="behold" type="button">Behold som det er</button></div></div>`;
}

// Foryngelse etter ajourføring (satellitt) som venter på bekreftelse, og valget mellom automatisk og bekreft.
function foryngelseModusHtml(navn) {
  const m = FY.modus(S);
  return `<div class="fy-modus" role="radiogroup" aria-label="Foryngelse etter hogst">${Object.entries(FY.MODUS).map(([k, v]) => `<label><input type="radio" name="${navn}" data-fy-modus value="${k}" ${m === k ? 'checked' : ''}> ${esc(v)}</label>`).join('')}</div>`;
}
function foryngelseForslagHtml() {
  FY.ryddForslag(S);
  const liste = (S.tiltaksforslag || []).map((t) => ({ ...t, bestand: finnBestand(t.bestandId), forslag: true, ajForslag: true })).filter((t) => t.bestand)
    .sort((a, b) => sortNr(a.bestand.nr, b.bestand.nr) || a.aar - b.aar);
  if (!liste.length) return '';
  const n = new Set(liste.map((t) => t.bestandId)).size;
  return `<div class="kort fy-forslag"><div class="detalj-topp"><h3>Foryngelse etter hogst (${liste.length})</h3><div class="knapperad" style="margin:0"><button class="knapp liten" data-fy="kart" type="button" title="Zoom til bestandene med forslag">🗺 Vis i kartet</button><button class="knapp liten primar" data-fy="alle" type="button">Legg til alle</button><button class="knapp liten" data-fy="forkast" type="button">Forkast alle</button></div></div>
    <p class="hint" style="margin:0 0 6px">Ajourføringen fant hogst i ${n === 1 ? 'ett bestand' : `${n} bestand`}. SkogIQ foreslår markberedning, planting og ungskogpleie med antall flekker og planter, og året hvert tiltak må gjøres. <span class="fy-kant">Bestandene har grønn stiplet kant i kartet.</span></p>
    ${foryngelseModusHtml('fyModusTiltak')}
    ${liste.map((t) => tiltakRadHtml(t)).join('')}</div>`;
}
function settForyngelseModus(v) {
  S.foryngelseModus = v === 'auto' ? 'auto' : 'bekreft'; endret({ kart: false });
  melding(v === 'auto' ? 'Foryngelse etter hogst legges rett inn i planen ved ajourføring. Det kan angres sammen med ajourføringen.' : 'Foryngelse etter hogst foreslås ved ajourføring, og du bekrefter under Tiltak.', 6000);
}

function endringerHtml() {
  const liste = aktuelleEndringer().filter((e) => e.leggTil.length || e.fjern.length);
  if (!liste.length) return '';
  return `<div class="kort motor-endringer"><div class="detalj-topp"><h3>Endrede bestand (${liste.length})</h3><div class="knapperad" style="margin:0"><button class="knapp liten primar" data-motor-endring="alle" type="button">Oppdater alle</button></div></div>
    <p class="hint" style="margin:0 0 6px">Disse bestandene er endret siden tiltaksplanen ble laget. Tiltaksmotoren foreslår:</p>
    ${liste.map((e) => `<div class="motor-endring" data-bestand="${e.b.id}"><a href="#" data-vis="${e.b.id}"><b>${esc(e.b.nr)}</b></a><span>${esc(endringTekst(e))}</span><span class="knapperad" style="margin:0"><button class="knapp liten" data-motor-endring="oppdater" type="button">Oppdater</button><button class="knapp liten" data-motor-endring="behold" type="button">Behold</button></span></div>`).join('')}</div>`;
}
function handterEndring(e) {
  const k = e.target.closest('[data-motor-endring]'); if (!k) return;
  const h = k.dataset.motorEndring;
  const liste = aktuelleEndringer();
  const valgte = h === 'alle' ? liste : liste.filter((x) => x.b.id === k.closest('[data-bestand]')?.dataset.bestand);
  for (const x of valgte) { if (h === 'behold') merkKjort(x.b, S.motor.prinsipp); else motorOppdaterBestand(S, x); }
  endringCache.nokkel = '';
  endret(); if (valgtId) visDetalj();
  melding(h === 'behold' ? 'Tiltakene beholdes som de er.' : `Tiltakene er oppdatert for ${valgte.length} bestand.`);
}

function lagForslag() {
  forslag = foreslaaForEiendom(S.bestand, inn(), IAAR).map(({ b, ...f }) => ({ ...f, id: nyId('f'), bestand: b, forslag: true }))
    .sort((a, b) => a.aar - b.aar || a.prioritet - b.prioritet);
  tegnTiltak();
  melding(forslag.length ? `${forslag.length} forslag basert på alder, bonitet, hogstklasse og treantall. Hogst er spredd over ${inn().hogstFordelingAar} år for jevn avvirkning.` : 'Ingen nye forslag – planen ser komplett ut.');
}

function handterTiltakKlikk(e) {
  const rad = e.target.closest('.tiltak-rad'); if (!rad) return;
  const b = finnBestand(rad.dataset.bestand); const h = e.target.dataset.handling;
  if (!b || !h) return;
  if (h === 'oppdrag') { e.preventDefault(); visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.apne(e.target.dataset.oppdrag); return; }
  if (h === 'velg') { const id = rad.dataset.tiltak; if (kartUtvalg) settValgt(kartUtvalg, id, e.target.checked); else if (e.target.checked) valgteTiltak.add(id); else valgteTiltak.delete(id); rad.classList.toggle('valgt', e.target.checked); tegnValgLinje(); oppdaterStiler(); return; }
  const t = b.tiltak.find((x) => x.id === rad.dataset.tiltak);
  if (h === 'vis') { e.preventDefault(); velgBestand(b.id); visFane('bestand'); return; }
  if (h === 'zoom') { velgBestand(b.id); if (erMobil()) settArk('lav'); return; }
  if ((h === 'godta' || h === 'forkast') && (S.tiltaksforslag || []).some((x) => x.id === rad.dataset.tiltak)) {
    if (h === 'godta') FY.godtaForslag(S, [rad.dataset.tiltak]); else FY.forkastForslag(S, [rad.dataset.tiltak]);
    endret(); if (valgtId) visDetalj(); return;
  }
  if (h === 'godta') { const f = forslag.find((x) => x.id === rad.dataset.tiltak); if (f) { godtaForslag(f); forslag = forslag.filter((x) => x !== f); endret(); } return; }
  if (!t) return;
  if (h === 'slett-tiltak') { if (!confirm(slettTekst(b, t))) return; slettTiltak(S, b, t); endret(); if (valgtId === b.id) visDetalj(); melding('Tiltaket er slettet.'); return; }
  if (h === 'endre-tiltak') { aapneTiltakDialog(b, t); return; }
  if (h === 'utfort') { settUtfort(b, t, t.status !== 'utfort'); endret(); if (valgtId === b.id) visDetalj(); }
  if (h === 'nytt-oppdrag') {
    const r = lagOppdrag(S, [{ bestand: b, tiltak: t }], { nyId, iAar: IAAR }); if (!r.oppdrag.length) { melding('Tiltaket ligger allerede i et aktivt oppdrag.'); return; }
    endret(); visTiltakVisning('oppdrag'); oppdragVisning?.apne(r.oppdrag[0].id);
    melding(`Oppdrag ${r.oppdrag[0].nr} er laget. Følg arbeidsflyten under Oversikt – eller legg til flere tiltak.`);
  }
}

// Dialog for å endre et tiltak (type, status, år/dato, areal, prioritet, kommentar).
function aapneTiltakDialog(b, t, feil = [], utkast = null) {
  const d = $('#tiltakDialog'); const v = { ...skjemaVerdier(b, t), ...(utkast || {}) };
  const utfort = v.status === 'utfort'; const idag = new Date().toISOString().slice(0, 10);
  d.innerHTML = `<form method="dialog" class="skjema to-kol" id="tiltakDialogSkjema">
    <h3 class="hel">Endre tiltak – bestand ${esc(b.nr)}</h3>
    ${t.kilde === 'motor' ? '<p class="hint hel">Laget av tiltaksmotoren. Når du endrer det, blir det et manuelt tiltak som motoren ikke erstatter.</p>' : ''}
    ${feil.length ? `<div class="feilboks hel">${feil.map(esc).join('<br>')}</div>` : ''}
    <label>Tiltak<select name="type">${Object.entries(TILTAKSTYPER).map(([k, x]) => `<option value="${k}" ${k === v.type ? 'selected' : ''}>${esc(x.navn)}</option>`).join('')}</select></label>
    <label>Status<select name="status">${Object.entries(STATUSER).map(([k, n]) => `<option value="${k}" ${k === v.status ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label data-vis-planlagt ${utfort ? 'hidden' : ''}>År<input type="number" name="aar" value="${esc(v.aar)}" min="1950" max="2150"></label>
    <label data-vis-utfort ${utfort ? '' : 'hidden'}>Utført dato<input type="date" name="utfortDato" value="${esc(v.utfortDato || idag)}" max="${idag}"></label>
    <label>Prioritet<select name="prioritet"><option value="">–</option>${[1, 2, 3].map((p) => `<option value="${p}" ${Number(v.prioritet) === p ? 'selected' : ''}>P${p}</option>`).join('')}</select></label>
    <label class="avkryss"><input type="checkbox" name="helt" ${v.helt ? 'checked' : ''}> Hele bestandet (${fmt(b.areal, 1)} daa)</label>
    <label data-areal ${v.helt ? 'hidden' : ''}>Areal (daa)<input type="text" inputmode="decimal" name="arealDaa" value="${esc(String(v.arealDaa ?? '').replace('.', ','))}"></label>
    <label class="hel">Kommentar<textarea name="kommentar" rows="2">${esc(v.kommentar)}</textarea></label>
    <div class="hel knapperad" style="margin:0;align-items:center"><button type="button" class="knapp" data-d="flate">✎ ${t.dekning ? 'Endre flate i kartet' : 'Tegn flate i kartet'}</button><span class="hint">${t.dekning ? `Flate registrert: ${fmt(t.arealDaa ?? b.areal, 1)} daa` : 'Ingen flate – gjelder hele bestandet eller arealet over'}</span></div>
    ${t.dekning ? '<label class="avkryss hel"><input type="checkbox" name="fjernDekning"> Fjern registrert flate</label>' : ''}
    <div class="knapperad hel"><button type="button" class="knapp fare" data-d="slett">Slett</button><span style="flex:1"></span><button type="button" class="knapp" data-d="avbryt">Avbryt</button><button type="submit" class="knapp primar">Lagre</button></div>
  </form>`;
  const f = $('#tiltakDialogSkjema');
  const les = () => { const fd = new FormData(f); return { type: fd.get('type'), status: fd.get('status'), aar: fd.get('aar'), utfortDato: fd.get('utfortDato'), prioritet: fd.get('prioritet'), helt: fd.get('helt') === 'on', arealDaa: fd.get('arealDaa') ?? '', kommentar: fd.get('kommentar'), fjernDekning: fd.get('fjernDekning') === 'on' }; };
  f.elements.status.onchange = () => { const u = f.elements.status.value === 'utfort'; f.querySelector('[data-vis-planlagt]').hidden = u; f.querySelector('[data-vis-utfort]').hidden = !u; };
  f.elements.helt.onchange = () => { f.querySelector('[data-areal]').hidden = f.elements.helt.checked; };
  f.querySelector('[data-d="avbryt"]').onclick = () => d.close();
  f.querySelector('[data-d="flate"]').onclick = async () => {
    const utkastNaa = les(); d.close();
    const PC = await lastKlipping(); if (!PC) { melding('Geometribiblioteket kunne ikke lastes. Sjekk nettforbindelsen.'); aapneTiltakDialog(b, t, [], utkastNaa); return; }
    if (erMobil()) settArk('lav');
    let red = null;
    const ferdig = () => { kartKlikk = null; };
    red = startFlateRedigering({
      L, kart, PC, start: t.dekning || null, bestand: b, tittel: `${TILTAKSTYPER[t.type]?.navn || ''} i ${b.nr}`, plassering: 'full',
      vedFerdig: ({ geometri, daa, andel }) => {
        ferdig();
        if (geometri) { t.dekning = geometri; if (andel >= 0.995) { delete t.arealDaa; utkastNaa.helt = true; } else { t.arealDaa = daa; utkastNaa.helt = false; utkastNaa.arealDaa = daa; } } else delete t.dekning;
        utkastNaa.fjernDekning = false; t.endret = new Date().toISOString().slice(0, 10);
        endret({ kart: true }); tegnTiltaksflater(); melding(geometri ? `Flaten er endret: ${fmt(daa, 1)} daa.` : 'Flaten er fjernet.');
        aapneTiltakDialog(b, t, [], utkastNaa);
      },
      vedAvbryt: () => { ferdig(); aapneTiltakDialog(b, t, [], utkastNaa); },
    });
    kartKlikk = (ll) => red.klikk(ll);
  };
  f.querySelector('[data-d="slett"]').onclick = () => { if (!confirm(slettTekst(b, t))) return; slettTiltak(S, b, t); d.close(); endret(); if (valgtId === b.id) visDetalj(); melding('Tiltaket er slettet.'); };
  f.onsubmit = (e) => {
    e.preventDefault(); const u = les();
    const r = endreTiltak(b, t, u);
    if (!r.ok) { aapneTiltakDialog(b, t, r.feil, u); return; }
    d.close(); endret({ kart: true }); if (valgtId === b.id) visDetalj(); melding('Tiltaket er endret.');
  };
  if (!d.open) d.showModal();
}

// Marker et tiltak som utført (eller tilbake til planlagt), og tilby å oppdatere bestandet etter tiltaket.
function settUtfort(b, t, ferdig) {
  t.status = ferdig ? 'utfort' : 'planlagt';
  t.utfortDato = ferdig ? new Date().toISOString().slice(0, 10) : undefined;
  if (ferdig && t.type === 'sluttavvirkning' && confirm(`Oppdatere bestand ${b.nr} til hogstklasse I (alder 0, volum 0)?`)) {
    b.hogstklasse = null; b.alder = 0; b.volumDaa = 0; b.treantall = null; b.hoyde = null; // alder 0 → beregnet hogstklasse I
  }
  if (ferdig && t.type === 'lukkethogst' && b.volumDaa && confirm(`Redusere volumet i bestand ${b.nr} med uttaket (${Math.round(hogstAndel('lukkethogst', inn(), t) * 100)} %)?`)) b.volumDaa = runde(b.volumDaa * (1 - hogstAndel('lukkethogst', inn(), t)), 1);
  if (ferdig && t.type === 'planting' && confirm(`Sette bestand ${b.nr} til hogstklasse II (ungskog) med alder 1?`)) { b.hogstklasse = 2; b.alder = 1; }
}

// ---------------------------------------------------------------- hva er nytt (endringslogg.js)
// Versjonsloggen åpnes fra versjonsnummeret i menyen, «Hva er nytt?» i Om-boksen og kommandolinjen. Etter en
// oppdatering vises en liten melding én gang med det som er nytt siden sist.
const SETT_VERSJON = 'skogiq-sett-versjon';
const lesSett = () => { try { return localStorage.getItem(SETT_VERSJON); } catch { return null; } };
const merkSett = () => { try { localStorage.setItem(SETT_VERSJON, VERSJON); } catch { /* privat modus */ } };
let nyeForDeg = new Set();
function fjernNyttMelding() { const m = document.querySelector('.nytt-melding'); if (m) m.parentNode.removeChild(m); }
function visEndringslogg() {
  const d = $('#nyttDialog');
  d.innerHTML = `<div class="nytt-topp"><h3>✨ Hva er nytt i ${APPNAVN}</h3><button type="button" class="knapp liten" data-m="lukk" aria-label="Lukk">Lukk</button></div>
    <p class="hint">Du bruker versjon ${VERSJON}. Nyeste først.</p>${endringsloggHtml({ nye: nyeForDeg })}`;
  d.onclick = (e) => { if (e.target.closest('[data-m="lukk"]') || e.target === d) d.close(); };
  if (!d.open) d.showModal();
  merkSett(); fjernNyttMelding();
}
function visNyttSidenSist() {
  const sist = lesSett();
  if (!sist) { merkSett(); return; } // første besøk: ingenting å melde
  if (!nyere(VERSJON, sist)) return;
  const nye = sidenSist(sist); if (!nye.length) { merkSett(); return; }
  nyeForDeg = new Set(nye.map((e) => e.versjon));
  const m = document.createElement('div'); m.className = 'nytt-melding'; m.setAttribute('role', 'status');
  m.innerHTML = `<b>✨ Nytt i ${APPNAVN} ${VERSJON}</b><span>${esc(nye[0].tittel)}${nye.length > 1 ? ` og ${nye.length - 1} til` : ''}</span><div><button type="button" class="knapp liten primar" data-hva-nytt>Se hva som er nytt</button><button type="button" class="knapp liten" data-nytt-lukk>Senere</button></div>`;
  document.body.appendChild(m);
  m.querySelector('[data-nytt-lukk]').onclick = () => { merkSett(); fjernNyttMelding(); };
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-hva-nytt]')) { e.preventDefault(); visEndringslogg(); } });

// ---------------------------------------------------------------- brukerveiledning (hjelp.js)
// Åpnes fra «?» i menyen, kommandolinjen, Om-boksen og «?»-knapper med data-hjelp (kapittel-id) der funksjonene er.
let hjelpKapittel = 'kom-i-gang';
function visHjelp(id = hjelpKapittel) {
  const d = $('#hjelpDialog'); hjelpKapittel = id || 'kom-i-gang';
  if (!d.open || !d.querySelector('.hj-tekst')) {
    d.innerHTML = `<div class="hj-topp"><h3>❓ Brukerveiledning</h3><input type="search" class="hj-sok" placeholder="Søk i veiledningen …" aria-label="Søk i veiledningen"><button type="button" class="knapp liten" data-hj="skriv" title="Skriv ut eller lagre som PDF">🖨 Skriv ut</button><button type="button" class="knapp liten" data-hj="lukk">Lukk</button></div>
      <div class="hj-kropp"><nav class="hj-toc" aria-label="Innhold"></nav><div class="hj-tekst" tabindex="-1"></div></div>`;
    const sok = d.querySelector('.hj-sok');
    sok.oninput = () => { const liste = hjelpSok(sok.value); d.querySelector('.hj-toc').innerHTML = hjelpToc(hjelpKapittel, liste); if (liste.length && !liste.some((k) => k.id === hjelpKapittel)) visHjelp(liste[0].id); };
    d.onclick = (e) => {
      const kap = e.target.closest('[data-hj-kap]'); if (kap) { visHjelp(kap.dataset.hjKap); return; }
      const h = e.target.closest('[data-hj]')?.dataset.hj;
      if (h === 'lukk' || e.target === d) d.close();
      if (h === 'skriv') { const w = window.open('', '_blank'); if (!w) { melding('Nettleseren blokkerte utskriftsvinduet.'); return; } w.document.write(`<!doctype html><meta charset="utf-8"><title>Brukerveiledning – ${APPNAVN}</title><style>body{font:13px/1.5 system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:24px}h2{font-size:18px;margin-top:28px;border-top:1px solid #ddd;padding-top:12px}h4{margin:14px 0 4px}.hj-tips,.hj-obs{background:#f3f6f2;border-radius:8px;padding:6px 10px}kbd{border:1px solid #bbb;border-radius:4px;padding:0 4px;font-size:11px}a{color:inherit;text-decoration:none}@media print{button{display:none}section{break-inside:avoid-page}}</style><button data-skriv-ut>Skriv ut / lagre som PDF</button>${hjelpHele(APPNAVN, VERSJON)}`); w.document.close(); aktiverUtskrift(w); }
    };
  }
  d.querySelector('.hj-toc').innerHTML = hjelpToc(hjelpKapittel, hjelpSok(d.querySelector('.hj-sok').value));
  const t = d.querySelector('.hj-tekst'); t.innerHTML = hjelpInnhold(hjelpKapittel); t.scrollTop = 0;
  if (!d.open) d.showModal();
}
document.addEventListener('click', (e) => { const el = e.target.closest('[data-hjelp]'); if (!el) return; e.preventDefault(); visHjelp(el.dataset.hjelp); });

// ---------------------------------------------------------------- naboeiendommer
// Eiendommene rundt (Kartverket) med status for skogbruksplan: plan i SkogIQ.ai, plan i NIBIOs register, eller mangler.
// Mangler planen, kan den lages med ett klikk i kartet (naboeiendommer.js).
let naboData = null; let naboStatus = ''; let naboHenter = false;
async function visNaboer({ ny = false } = {}) {
  if (!naboLag) return;
  const geom = eiendomGeom();
  if (!geom) { melding('Åpne en plan med eiendomsgrense først – da vises eiendommene rundt.'); return; }
  if (naboData?.planId === S.planId && !ny) { tegnNaboer(); return; }
  if (naboHenter) return; naboHenter = true; const plan = S;
  const status = (t) => { naboStatus = t; tegnLegend(); };
  try {
    status('Henter eiendommene rundt fra Kartverket …');
    const { omrader, bbox } = NABO.sokeomrader(geom);
    const teiger = await NABO.hentTeiger(omrader, { utmTilGeo });
    let eiendommer = NABO.grupper(teiger);
    // Bildet med NIBIO-planer dekker søkeområdet (eiendommer som stikker langt utenfor, sjekkes bare innenfor).
    status(`Sjekker skogbruksplaner (NIBIO) for ${eiendommer.length} eiendommer …`);
    const bildeBbox = NABO.bildeomrade(eiendommer, bbox);
    const { url, w, h } = NABO.planBildeUrl(bildeBbox);
    let raster = null; try { raster = await fuktDekod(url); } catch { /* uten NIBIO: bare SkogIQ-status */ }
    const dekning = new Map(); if (raster && raster.w === w) for (const e of eiendommer) { const d = NABO.planDekning(e, raster, bildeBbox); if (d) dekning.set(e.id, d); }
    // Eiendommen som er åpen: midten av eiendomsflaten ligger innenfor planens grense.
    const egen = new Set(eiendommer.filter((e) => { const c = etikettPunkt(e.geometri); return c && punktIGeometri(c, geom); }).map((e) => e.id));
    const liste = await listPlaner(); const u = innloggetBruker()?.bruker;
    const mine = NABO.planNokler(liste.filter((p) => !u || !p.eier || p.eier === u));
    if (S.eiendom?.kommunenr && S.eiendom?.gnrbnr) for (const k of NABO.planNokler([{ id: S.planId, eiendom: S.eiendom }]).keys()) egen.add(k);
    eiendommer = NABO.settStatus(eiendommer, { egen, mine, dekning });
    if (plan !== S) return;
    naboData = { planId: S.planId, eiendommer, oppsummert: NABO.oppsummer(eiendommer), raster: !!raster };
    const o = naboData.oppsummert; naboStatus = raster ? '' : 'NIBIOs planregister svarte ikke – viser bare planer i SkogIQ.ai.';
    tegnNaboer(); if (naboLag.getLayers().length) kart.fitBounds(naboLag.getBounds(), { padding: [30, 30], maxZoom: 15 });
    melding(`${eiendommer.length} eiendommer rundt: ${o.mangler.antall} mangler skogbruksplan, ${o.nibio.antall} har plan hos NIBIO, ${o.skogiq.antall} har plan i SkogIQ.ai.`, 6000);
  } catch (e) { status(`Klarte ikke å hente eiendommene: ${e.message}`); } finally { naboHenter = false; tegnLegend(); }
}
function tegnNaboer() {
  naboLag.clearLayers(); if (!naboData) return;
  for (const e of naboData.eiendommer) {
    const st = NABO.STATUS[e.status];
    const l = L.geoJSON(e.geometri, { pane: 'analysePane', bubblingMouseEvents: false, interactive: e.status !== 'egen', style: { color: st.farge, weight: e.status === 'egen' ? 3 : 1.6, dashArray: e.status === 'mangler' ? '6 4' : null, fillColor: st.farge, fillOpacity: st.fyll } });
    if (e.status !== 'egen') {
      l.bindTooltip(`${e.tekst}`, { permanent: true, direction: 'center', className: 'nabo-etikett', interactive: false });
      l.bindPopup(() => naboPopup(e), { maxWidth: 300 });
      l.on('popupopen', () => naboTakst(e));
    }
    l.addTo(naboLag);
  }
  oppdaterNaboEtiketter(); tegnLegend();
}
function oppdaterNaboEtiketter() { kart.getContainer().classList.toggle('nabo-lav', kart.getZoom() < 15); }
function naboPopup(e) {
  const st = NABO.STATUS[e.status]; const d = e.dekning;
  return `<div class="nabo-pop"><b>Gnr/bnr ${esc(e.tekst)}</b> <span class="hint">${fmt(e.daa)} daa${e.teiger > 1 ? ` · ${e.teiger} teiger` : ''}</span><br>
    <span class="nabo-status" style="--farge:${st.farge}">${esc(st.navn)}</span>
    ${e.status === 'nibio' ? `<div class="hint" data-nabo-takst="${esc(e.id)}">${d ? `${Math.round(d.andel * 100)} % dekket av skogbruksplan` : ''}${d?.punkt ? ' · henter takstår …' : ''}</div>` : ''}
    ${e.status === 'mangler' ? '<div class="hint">Ingen skogbruksplan funnet hos NIBIO eller i SkogIQ.ai. Eiendommen kan også være uten skog.</div>' : ''}
    ${e.status === 'liten' ? '<div class="hint">Liten eiendom – trolig ikke skogeiendom.</div>' : ''}
    <div class="knapperad" style="margin:6px 0 0">${e.status === 'skogiq' ? `<button type="button" class="knapp liten primar" data-nabo-aapne="${esc(e.planId)}">Åpne planen</button>` : `<button type="button" class="knapp liten primar" data-nabo-lag='${esc(JSON.stringify({ kommunenr: e.kommunenr, gnr: e.gnr, bnr: e.bnr, fnr: e.fnr }))}'>${e.status === 'nibio' ? 'Lag plan i SkogIQ.ai' : 'Lag skogbruksplan'}</button>`}</div></div>`;
}
async function naboTakst(e) {
  if (e.status !== 'nibio' || !e.dekning?.punkt || e.takst !== undefined) { if (e.takst) skrivTakst(e); return; }
  try { const r = await fetch(NABO.planInfoUrl(e.dekning.punkt)); e.takst = r.ok ? NABO.tolkPlanInfo(await r.text()) : null; } catch { e.takst = null; }
  skrivTakst(e);
}
function skrivTakst(e) {
  const el = document.querySelector(`[data-nabo-takst="${CSS.escape(e.id)}"]`); if (!el) return;
  el.textContent = `${Math.round((e.dekning?.andel || 0) * 100)} % dekket av skogbruksplan${e.takst?.aar ? ` · takst ${e.takst.aar}` : ''}${e.takst?.prosjekt ? ` (${e.takst.prosjekt})` : ''}`;
}
document.addEventListener('click', (ev) => {
  const lag = ev.target.closest('[data-nabo-lag]');
  if (lag) { const x = JSON.parse(lag.dataset.naboLag); if (!confirm(`Lage skogbruksplan for gnr/bnr ${NABO.matrikkelTekst(x)}? Planen som er åpen, lagres først.`)) return; kart.closePopup(); lagPlanFor(x); return; }
  const aapne = ev.target.closest('[data-nabo-aapne]'); if (aapne) { kart.closePopup(); aapnePlan(aapne.dataset.naboAapne); }
});

// ---------------------------------------------------------------- kommunale planer
// Kommuneplan, kommunedelplaner og reguleringsplaner over eiendommen (DiBK, arealplan.js): arealformål, hensynssoner,
// muligheter og begrensninger. Hentes automatisk én gang per plan og lagres i planen (S.arealplan).
let planHenter = false; let planForsokFor = null;
const eiendomGeom = () => S.eiendom?.grense || (S.bestand.some((b) => b.geometri) ? { type: 'MultiPolygon', coordinates: S.bestand.filter((b) => b.geometri).flatMap((b) => (b.geometri.type === 'Polygon' ? [b.geometri.coordinates] : b.geometri.coordinates)) } : null);
async function hentPlaner({ stille = false } = {}) {
  const geom = eiendomGeom(); planForsokFor = S;
  if (planHenter || !geom) { if (!geom && !stille) melding('Eiendommen har ingen kartgeometri ennå.'); return; }
  planHenter = true; const plan = S; tegnArealplan();
  try {
    const res = await hentArealplan(geom, { framdrift: (t) => { if (!stille) melding(t); } });
    if (plan !== S) return;
    S.arealplan = analyserArealplan(res, geom, { punktIGeometri, bestand: S.bestand });
    endret({ kart: false }); if (valgtId) visDetalj();
    const v = planVurdering(S.arealplan);
    melding(`Kommunale planer hentet: ${v.tittel}.`, 5000);
  } catch (e) { if (!stille) melding(e.message || 'Klarte ikke å hente planene.', 6000); planFeil = e.message || 'Klarte ikke å hente planene.'; }
  finally { planHenter = false; tegnArealplan(); tegnLegend(); }
}
let planFeil = null;
function tegnArealplan() {
  const el = $('#arealplan'); if (!el) return;
  const a = S.arealplan; const geom = eiendomGeom();
  if (!a) {
    if (geom && !planHenter && planForsokFor !== S) { planFeil = null; queueMicrotask(() => hentPlaner({ stille: true })); }
    el.innerHTML = !geom ? '<p class="hint">Når eiendommen har kartgeometri, hentes kommuneplanen og reguleringsplanene automatisk.</p>'
      : planHenter || planForsokFor !== S ? '<p class="hint">Henter kommuneplan og reguleringsplaner for eiendommen …</p>'
        : `<p class="hint">${esc(planFeil || 'Planene er ikke hentet.')}</p><button type="button" class="knapp liten" data-arealplan-hent>Hent planer</button>`;
    return;
  }
  const v = planVurdering(a);
  const liste = (items, kl) => items.map((m) => `<li class="${kl}${m.alvor >= 2 ? ' viktig' : ''}"><b>${esc(m.om)}</b>${m.tekster.map((t) => `<span>${esc(t)}</span>`).join('')}</li>`).join('');
  const stolpe = (v.grupper || []).map((g) => `<span style="flex:${g.andel};background:${g.farge}" title="${esc(g.navn)}: ${Math.round(g.andel * 100)} %"></span>`).join('');
  const formal = a.formal.slice(0, 8);
  el.innerHTML = `
    <div class="plan-topp plan-${v.niva}"><b>${esc(v.tittel)}</b></div>
    ${stolpe ? `<div class="plan-stolpe">${stolpe}</div>` : ''}
    ${formal.length ? `<table class="plan-formal"><tbody>${formal.map((f) => `<tr><td><i style="background:${f.farge}"></i>${esc(f.navn)}${f.felt?.length ? ` <span class="hint">${esc(f.felt.slice(0, 3).join(', '))}</span>` : ''}</td><td class="hint">${f.plan === 'rp' ? 'Regulering' : f.plan === 'kdp' ? 'Kommunedelplan' : 'Kommuneplan'}</td><td class="tall">${fmt(f.daa)} daa</td><td class="tall">${Math.round(f.andel * 100) || '<1'} %</td></tr>`).join('')}</tbody></table>${a.formal.length > 8 ? `<p class="hint">+ ${a.formal.length - 8} mindre formål (${fmt(a.formal.slice(8).reduce((x, f) => x + f.daa, 0))} daa)</p>` : ''}` : ''}
    <div class="plan-kol">
      ${v.muligheter.length ? `<div><h4>✅ Muligheter</h4><ul class="plan-liste">${liste(v.muligheter, 'mulig')}</ul></div>` : ''}
      ${v.begrensninger.length ? `<div><h4>⚠️ Begrensninger og hensyn</h4><ul class="plan-liste">${liste(v.begrensninger, 'begr')}</ul></div>` : ''}
    </div>
    ${a.planer.length ? `<details class="plan-planer"><summary>Gjeldende planer (${a.planer.length})</summary><ul>${a.planer.slice(0, 40).map((p) => `<li>${p.lenke ? `<a href="${esc(p.lenke)}" target="_blank" rel="noopener">${esc(p.navn)}</a>` : esc(p.navn)} <span class="hint">${esc(p.type)}${p.planId ? ` · ${esc(p.planId)}` : ''}${p.ikraft ? ` · vedtatt ${esc(p.ikraft)}` : ''} · ${Math.round(p.andel * 100) || '<1'} % av eiendommen</span></li>`).join('')}</ul></details>` : ''}
    <ul class="plan-merknad">${v.merknader.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
    <div class="plan-knapper"><button type="button" class="knapp liten primar" data-arealplan-kart>Vis planene i kartet</button><button type="button" class="knapp liten" data-arealplan-hent>Oppdater</button><span class="hint">Kilde: kommunenes planregistre via DiBK (nasjonalt arealplankart), hentet ${esc(a.hentet)}. Ruter på ca. ${a.celleM} m.</span></div>`;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-arealplan-hent]')) { e.preventDefault(); delete S.arealplan; planFeil = null; hentPlaner(); }
  if (e.target.closest('[data-arealplan-kart]')) {
    e.preventDefault(); if (!kart.hasLayer(kpLag)) kpLag.addTo(kart); if (S.arealplan?.dekning?.rp > 0 && !kart.hasLayer(rpLag)) rpLag.addTo(kart);
    tegnLegend(); zoomTilAlle(); melding('Planene vises i kartet. Klikk i kartet for arealformål, hensynssoner og planlenke.', 5000);
  }
});
// ---------------------------------------------------------------- Oslomarka (markaloven)
// Hentes automatisk én gang per plan når eiendommen ligger i området rundt Oslo, og lagres i planen (S.marka).
const MARKA_OMRADE = [10.1, 59.7, 11.1, 60.4]; // grovt område rundt Marka – andre steder hentes ingenting
let markaHenter = false; let markaForsokFor = null; let markaFeil = null;
const nerMarka = (g) => { const [x0, y0, x1, y1] = bbox([g]); return x1 > MARKA_OMRADE[0] && x0 < MARKA_OMRADE[2] && y1 > MARKA_OMRADE[1] && y0 < MARKA_OMRADE[3]; };
async function hentMarka({ stille = false } = {}) {
  const geom = eiendomGeom(); markaForsokFor = S;
  if (markaHenter || !geom) return;
  markaHenter = true; const plan = S; tegnMarka();
  try {
    const g = await MARKA.hent(geom);
    if (plan !== S) return;
    S.marka = MARKA.analyser(g, geom, { punktIGeometri, bestand: S.bestand });
    if (kart.hasLayer(markaLag)) tegnMarkaLag();
    endret({ kart: false }); if (valgtId) visDetalj();
    if (S.marka.iMarka) melding(`🌲 ${MARKA.vurdering(S.marka).tittel}. Se Oversikt › Oslomarka.`, 6000);
  } catch (e) { markaFeil = e.message || 'Klarte ikke å hente markagrensa.'; if (!stille) melding(markaFeil, 6000); }
  finally { markaHenter = false; tegnMarka(); }
}
function tegnMarkaLag() {
  if (!markaLag) return; markaLag.clearLayers();
  const linjer = MARKA.grenselinjer(S.marka);
  if (linjer.length) markaLag.addLayer(L.polyline(linjer.map((l) => l.map(([x, y]) => [y, x])), { color: '#2f7d32', weight: 2, opacity: 0.75, dashArray: '8 6', interactive: false, pane: 'analysePane', attribution: 'Markagrensa © Kartverket / KLD' }));
  else if (!S.marka) markaLag.addLayer(L.tileLayer.wms(MARKA.WMS, { layers: MARKA.WMS_LAG, format: 'image/png', transparent: true, opacity: 0.5, pane: 'analysePane', maxZoom: 20, attribution: 'Markagrensa © Kartverket / KLD' }));
}
function tegnMarka() {
  const kort = $('#markaKort'); const el = $('#marka'); if (!kort || !el) return;
  if (kart?.hasLayer(markaLag)) tegnMarkaLag();
  const geom = eiendomGeom(); const naer = geom && nerMarka(geom);
  if (!S.marka && naer && !markaHenter && markaForsokFor !== S) { markaFeil = null; queueMicrotask(() => hentMarka({ stille: true })); }
  kort.hidden = !naer && !S.marka?.iMarka;
  if (kort.hidden) return;
  if (!S.marka) { el.innerHTML = markaHenter || markaForsokFor !== S ? '<p class="hint">Sjekker markagrensa for eiendommen …</p>' : `<p class="hint">${esc(markaFeil || 'Markagrensa er ikke sjekket.')}</p><button type="button" class="knapp liten" data-marka-hent>Sjekk markagrensa</button>`; return; }
  if (MARKA.oppdaterBestand(S.marka, S.bestand, punktIGeometri)) S.marka.iMarka = S.marka.andel > 0 || Object.keys(S.marka.bestand).length > 0;
  const v = MARKA.vurdering(S.marka); const ib = Object.keys(S.marka.bestand || {}).length;
  el.innerHTML = `<div class="plan-topp${v.niva === 'ok' ? '' : ' plan-begrenset'}"><b>🌲 ${esc(v.tittel)}</b></div>
    <p class="hint"><span>${esc(v.tekst)}</span>${S.marka.iMarka ? ` <span>${ib} bestand ligger helt eller delvis i Marka.</span>` : ''}</p>
    ${v.regler.length ? `<ul class="plan-liste marka-regler">${v.regler.map((r) => `<li class="${r.id === 'skog' ? 'mulig' : 'begr'}"><b>${r.ikon} ${esc(r.tittel)}</b><span>${esc(r.tekst)} <a href="${r.hjemmel.url}" target="_blank" rel="noopener">${esc(r.hjemmel.navn)}</a></span></li>`).join('')}</ul>` : ''}
    <div class="plan-knapper"><button type="button" class="knapp liten primar" data-marka-kart>Vis markagrensa i kartet</button><button type="button" class="knapp liten" data-marka-hent>Oppdater</button><span class="hint">Kilde <a href="${MARKA.HJEMMEL.kart.url}" target="_blank" rel="noopener">${esc(MARKA.HJEMMEL.kart.navn)}</a> <span>sjekket ${esc(S.marka.hentet)}.</span> <span>Juridisk grense er den som er fastsatt i lov og forskrift.</span></span></div>`;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-marka-hent]')) { e.preventDefault(); delete S.marka; markaFeil = null; hentMarka(); }
  if (e.target.closest('[data-marka-kart]')) { e.preventDefault(); if (!kart.hasLayer(markaLag)) markaLag.addTo(kart); zoomTilAlle(); melding('Markagrensa vises som en stiplet grønn linje i kartet.', 5000); }
});
// Klikk i kartet med plankart på: formål, hensynssoner og planer i punktet.
async function planPunktHtml(ll) {
  const lag = [[PLAN_KART.kp.url, 'arealformal_kp,arealformal_kdp,hensynssone-bestemmelsesomrade_kp,hensynssone-bestemmelsesomrade_kdp,kpomrade,kdpomrade'], [PLAN_KART.rp.url, 'arealformal_vn2,hensynssoner_vn2,rpomrade_vn2']];
  try {
    const svar = await Promise.all(lag.map(async ([u, l]) => { try { const r = await fetch(planPunktUrl(u, l, ll.lat, ll.lng)); return r.ok ? (await r.json()).features || [] : []; } catch { return []; } }));
    const p = tolkPlanPunkt(svar.flat());
    const formal = [...p.formal.filter((f) => f.plan === 'rp'), ...p.formal.filter((f) => f.plan !== 'rp')];
    const html = formal.length || p.hensyn.length || p.planer.length ? `
      ${formal.map((f, i) => `<div style="display:flex;gap:6px;align-items:center${i && f.plan !== 'rp' && formal[0].plan === 'rp' ? ';opacity:.6' : ''}"><i style="width:12px;height:12px;border-radius:3px;background:${f.farge};flex:none"></i><span><b>${esc(f.navn)}</b>${f.felt ? ` (${esc(f.felt)})` : ''} <span class="hint">${f.plan === 'rp' ? 'reguleringsplan' : 'kommuneplan'}</span></span></div>`).join('')}
      ${p.hensyn.map((h) => `<div style="margin-top:4px">${h.ikon} <b>${esc(h.navn)}</b>${h.sonenavn ? ` <span class="hint">${esc(h.sonenavn)}</span>` : ''}${h.beskrivelse && h.beskrivelse !== h.navn ? ` – ${esc(h.beskrivelse)}` : ''}<br><small>${esc(h.tekst)}</small></div>`).join('')}
      ${p.planer.map((x) => `<div style="margin-top:4px">📄 ${x.lenke ? `<a href="${esc(x.lenke)}" target="_blank" rel="noopener">${esc(x.navn)}</a>` : esc(x.navn)} <span class="hint">${esc(x.type)}${x.ikraft ? ` · ${esc(x.ikraft)}` : ''}</span></div>`).join('')}`
      : '<span class="hint">Ingen digitale planer i dette punktet.</span>';
    return `<b class="punkt-tittel">🏘 Arealplaner</b>${html}`;
  } catch { return '<span class="hint">Klarte ikke å hente planinformasjon.</span>'; }
}
// NiN-naturtyper og arter i punktet (naturdata.js).
async function naturPunktHtml(ll, type, { stille = false } = {}) {
  try {
    const r = await fetch(NATUR.punktUrl(type, ll.lng, ll.lat)); const liste = r.ok ? NATUR.tolkPunkt(type, await r.json()) : [];
    const tittel = type === 'nin' ? '🌿 Naturtyper (NiN)' : '🦉 Arter av nasjonal forvaltningsinteresse';
    if (!liste.length) return stille ? '' : `<b class="punkt-tittel">${tittel}</b><span class="hint">Ingen registrert i dette punktet.</span>`;
    return `<b class="punkt-tittel">${tittel}</b>${liste.slice(0, 6).map((o) => `<div style="margin-top:3px">${o.lenke ? `<a href="${esc(o.lenke)}" target="_blank" rel="noopener">${esc(o.navn)}</a>` : `<b>${esc(o.navn)}</b>`}<br><small>${esc(o.type === 'nin' ? `${o.kvalitetTekst}${o.truet ? ' · truet naturtype' : o.naerTruet ? ' · nær truet' : ''}${o.aar ? ` · kartlagt ${o.aar}` : ''}${o.omrade ? ` · ${o.omrade}` : ''}` : `${o.funksjonTekst}${o.rodliste ? ` · ${o.rodliste}${o.rodlisteTekst ? ` (${o.rodlisteTekst})` : ''}` : ''}${o.prioritert ? ' · prioritert art' : ''}${o.latin ? ` · ${o.latin}` : ''}`)}</small></div>`).join('')}<div class="hint" style="margin-top:3px">Skal vurderes av skogbiologisk kompetanse før hogst (PEFC krav 22).</div>`;
  } catch { return stille ? '' : '<span class="hint">Klarte ikke å hente data fra Miljødirektoratet.</span>'; }
}
// Klikk i kartet med plan-, naturtype- eller artslag på: én popup med det som finnes i punktet.
const punktLagAktive = () => (kpLag && (kart.hasLayer(kpLag) || kart.hasLayer(rpLag))) || (ninLag && kart.hasLayer(ninLag)) || (artLag && kart.hasLayer(artLag)) || (kulturLag && kart.hasLayer(kulturLag));
// Kulturminner i punktet (Riksantikvaren, GetFeatureInfo).
async function kulturPunktHtml(ll, { stille = false } = {}) {
  try {
    const r = await fetch(KULTUR.punktUrl(ll.lat, ll.lng)); const liste = r.ok ? KULTUR.tolkPunkt(await r.text()) : [];
    if (!liste.length) return stille ? '' : '<b class="punkt-tittel">🏛 Kulturminner</b><span class="hint">Ingen registrert i dette punktet.</span>';
    return `<b class="punkt-tittel">🏛 Kulturminner</b>${liste.slice(0, 5).map((k) => `<div style="margin-top:3px">${k.lenke ? `<a href="${esc(k.lenke)}" target="_blank" rel="noopener">${esc(k.navn)}</a>` : `<b>${esc(k.navn)}</b>`}<br><small>${esc([k.kategori, k.art, k.vern].filter(Boolean).join(' · '))}${k.sikringssone ? ' · sikringssone' : ''}</small></div>`).join('')}<div class="hint" style="margin-top:3px">${liste.some(KULTUR.erFredet) ? 'Fredet: inngrep er forbudt, også i sikringssonen (minst 5 m). Ikke kjør over eller felle trær inn i kulturminnet.' : 'Ta hensyn ved hogst og kjøring (PEFC krav 30).'}</div>`;
  } catch { return stille ? '' : '<span class="hint">Klarte ikke å hente kulturminner.</span>'; }
}

// ---------------------------------------------------------------- bratthet
// Helning fra Kartverkets høydedata over eiendommen, delt i klasser etter hvilke driftsmetoder som virker (bratthet.js).
let bratthetHenter = false; let bratthetFor = null; // bratthetFor: planen kartlaget er tegnet for
async function visBratthet({ ny = false } = {}) {
  if (!bratthetLag) return;
  bratthetFor = S; // én gang per plan, også om noe feiler
  const geom = S.eiendom?.grense || (S.bestand.some((b) => b.geometri) ? { type: 'MultiPolygon', coordinates: S.bestand.filter((b) => b.geometri).flatMap((b) => (b.geometri.type === 'Polygon' ? [b.geometri.coordinates] : b.geometri.coordinates)) } : null);
  if (!geom) { melding('Planen har ingen kartflater ennå.'); return; }
  if ((!S.bratthet || ny) && !bratthetHenter) {
    bratthetHenter = true;
    try {
      const { hentHoyder } = await import('./skog3d-omgivelser.js');
      S.bratthet = await hentBratthet(geom, { hentHoyder, framdrift: (t) => melding(t) });
      for (const b of S.bestand) { if (!b.geometri) continue; const st = brattStat(S.bratthet, b.geometri, punktIGeometri); if (st) b.bratthet = st; else delete b.bratthet; }
      endret({ kart: false }); if (valgtId) visDetalj();
      const ikke = S.bestand.filter((b) => (b.bratthet?.ikkeDrivbar || 0) >= 0.3).length;
      melding(`Bratthet beregnet (${S.bratthet.d} m rutenett).${ikke ? ` ${ikke} bestand har minst 30 % areal som ikke kan drives med vanlige skogsmaskiner.` : ''}`);
    } catch (e) { melding(e.message || 'Klarte ikke å hente høydedata.'); bratthetHenter = false; return; }
    bratthetHenter = false;
  }
  if (!S.bratthet) { bratthetLag.clearLayers(); return; }
  bratthetLag.clearLayers(); bratthetFor = S;
  const fl = brattFlater(S.bratthet);
  for (const k of BRATT_KLASSER) if (fl[k.id]) L.geoJSON(fl[k.id], { interactive: false, pane: 'analysePane', style: { stroke: false, fillColor: k.farge, fillOpacity: 0.6 } }).addTo(bratthetLag);
}

// Markfuktighet per bestand (NIBIO DTW, markfukt.js) – regnes én gang per plan når kartlaget slås på.
let fuktHenter = false;
async function beregnFukt() {
  if (fuktHenter || S.markfuktHentet || !S.bestand.some((b) => b.geometri)) return;
  fuktHenter = true;
  try {
    const st = await fuktPerBestand(S.bestand, { dekod: (u) => fuktDekod(u), framdrift: (t) => melding(t) });
    for (const b of S.bestand) { const x = st.get(b.id); if (x) b.markfukt = x; else delete b.markfukt; }
    S.markfuktHentet = new Date().toISOString().slice(0, 10); endret({ kart: false }); if (valgtId) visDetalj();
    const vate = S.bestand.filter((b) => b.markfukt && ['svart', 'vat'].includes(fuktVurdering(b.markfukt).niva)).length;
    melding(`Markfuktighet beregnet for ${st.size} bestand.${vate ? ` ${vate} bestand har mye våt mark – drives på tele, snø eller i tørre perioder.` : ''}`);
  } catch (e) { melding(e.message || 'Klarte ikke å hente markfuktighetskartet.'); }
  fuktHenter = false;
}

// Trehøyde fra satellitt per bestand (Meta/WRI, trehoyde.js) – regnes for hele planen når kartlaget slås på eller på knappen.
let trehoydeHenter = false;
async function beregnTrehoyde({ tving = false } = {}) {
  if (trehoydeHenter || (S.trehoydeHentet && !tving) || !S.bestand.some((b) => b.geometri)) return;
  trehoydeHenter = true;
  try {
    const st = await TH.perBestand(S.bestand, { hentRa: thRa, hentDato: thDato, framdrift: (t) => melding(t) });
    for (const b of S.bestand) { const x = st.get(b.id); if (x) b.trehoyde = x; else delete b.trehoyde; }
    S.trehoydeHentet = new Date().toISOString().slice(0, 10);
    endret({ kart: false }); if (valgtId) visDetalj();
    if (!st.size) melding('Fant ingen trehøyde fra satellitt for bestandene.', 6000);
  } catch (e) { melding(e.message || 'Klarte ikke å hente trehøyde fra satellitt.'); }
  trehoydeHenter = false;
  // Trehøyden er bare opplysning – den endrer ikke planen og gir ingen avvik (se satellitt-avvik.js).
}
// Trehøyde fra laser og flybilder (Kartverket, laserhoyde.js) – nettleseren henter blokkene direkte fra hoydedata.no.
// Blokkene holdes i minnet (til kartlaget), resultatet per bestand lagres i planen (b.laserhoyde).
const laserBlokker = new Map(); let laserHenter = false;
function laserBlokk(bx, by) {
  const k = `${bx}/${by}`;
  if (!laserBlokker.has(k)) {
    const hentJson = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`Kartverket svarte ${r.status}`); return r.json(); };
    const hentBin = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`Kartverket svarte ${r.status}`); return r.arrayBuffer(); };
    laserBlokker.set(k, LH.hentBlokk(bx, by, { hentJson, hentBin }).catch(() => { laserBlokker.delete(k); return null; }));
    if (laserBlokker.size > 120) laserBlokker.delete(laserBlokker.keys().next().value);
  }
  return laserBlokker.get(k);
}
async function beregnLaser({ tving = false } = {}) {
  if (laserHenter || (S.laserHentet && !tving && S.bestand.some((b) => b.laserhoyde)) || !S.bestand.some((b) => b.geometri)) return;
  laserHenter = true; const planId = S.planId;
  try {
    melding('📡 Henter trehøyde fra laser og flybilder (Kartverket) …');
    const { perBestand } = await LH.perBestand(S.bestand, { hentBlokk: laserBlokk, framdrift: (t) => melding(t) });
    if (S.planId !== planId) return;
    for (const b of S.bestand) { const x = perBestand.get(b.id); if (x) b.laserhoyde = x; else delete b.laserhoyde; }
    S.laserHentet = new Date().toISOString().slice(0, 10);
    endret({ kart: false }); if (valgtId) visDetalj(); tegnLaser();
    if (!perBestand.size) { melding('Fant ingen laser- eller flybildedata for bestandene.', 6000); return; }
    const aar = [...perBestand.values()].map((x) => x.aar); const fs = LH.forslagListe(S, { iAar: IAAR });
    melding(`Trehøyde fra laser/flybilder (${Math.min(...aar)}${Math.max(...aar) !== Math.min(...aar) ? `–${Math.max(...aar)}` : ''}) for ${perBestand.size} bestand.${fs.length ? '' : ' Høydene stemmer med planen.'}`, 7000);
    if (fs.length) visLaserForslag(fs);
  } catch (e) { melding(e.message || 'Klarte ikke å hente trehøyde fra laser.'); } finally { laserHenter = false; }
}
// Kartlaget: én bildeflate per blokk som dekker bestandene (Web Mercator, så den ligger nøyaktig i kartet).
async function tegnLaser() {
  if (!laserLag || !kart.hasLayer(laserLag)) return;
  laserLag.clearLayers(); const sett = new Set();
  for (const b of S.bestand) {
    if (!b.geometri) continue; const pk = (b.geometri.type === 'Polygon' ? [b.geometri.coordinates] : b.geometri.coordinates).flatMap((p) => p[0]).map((c) => TH.tilPiksel(c, LH.ZOOM));
    const xs = pk.map((p) => Math.floor(p[0] / LH.BLOKK)); const ys = pk.map((p) => Math.floor(p[1] / LH.BLOKK));
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) sett.add(`${x}/${y}`);
  }
  if (sett.size > LH.MAKS_BLOKKER) { melding('Planen er for stor til å vise trehøyden fra laser i kartet.'); return; }
  for (const k of sett) {
    const [x, y] = k.split('/').map(Number);
    laserBlokk(x, y).then((bl) => {
      if (!bl || !kart.hasLayer(laserLag)) return;
      const c = document.createElement('canvas'); c.width = c.height = LH.BLOKK;
      c.getContext('2d').putImageData(new ImageData(LH.rgba(bl), LH.BLOKK, LH.BLOKK), 0, 0);
      L.imageOverlay(c.toDataURL('image/png'), LH.blokkGrenser(x, y), { pane: 'analysePane', opacity: 0.85, attribution: LH.ATTRIBUSJON }).addTo(laserLag);
    });
  }
}
// Bestand der laserhøyden avviker fra planen: ajourfør alle med ett trykk (kan angres) eller se dem ett og ett.
function visLaserForslag(fs) {
  if (document.querySelector('.lh-dialog')) return;
  const d = document.createElement('dialog'); d.className = 'dialog lh-dialog';
  const bo = fs.filter((x) => x.v.forslag.bonitet).length;
  d.innerHTML = `<h3>📡 ${fs.length} bestand har annen høyde enn planen</h3>
    <p>Laser og flybilder fra Kartverket viser en middelhøyde som avviker med minst ${LH.AVVIK_M} m (og ${Math.round(LH.AVVIK_ANDEL * 100)} %) fra planen. Høyden er skrevet fram til ${IAAR} med høydekurven. Bare bestand der laser- eller flybildedataene er minst like nye som grunnlaget i planen, er med.</p>
    <div class="tabell-ramme"><table class="tabell"><thead><tr><th>Bestand</th><th class="tall">Planen</th><th class="tall">Laser/bilde</th><th>Kilde</th></tr></thead><tbody>${fs.map(({ b, v }) => `<tr><td>${esc(b.nr)}</td><td class="tall">${v.plan != null ? fmt(v.plan, 1) : '–'} m</td><td class="tall">${fmt(v.forslag.hoyde, 1)} m</td><td>${esc(v.kilde)}</td></tr>`).join('')}</tbody></table></div>
    ${bo ? `<label class="sa-autovalg"><input type="checkbox" data-lh-bonitet> Oppdater også boniteten der overhøyden og alderen tilsier en annen bonitet (${bo} bestand)</label>` : ''}
    <div class="knapperad"><button type="button" class="knapp primar" data-v="alle">Ajourfør høyden i ${fs.length} bestand</button><button type="button" class="knapp" data-v="senere">Senere</button></div>
    <p class="hint">Lagres som én ajourføring som kan angres. Hvert bestand viser også laserhøyden i bestandspanelet.</p>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('click', (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v && e.target !== d) return; if (v === 'alle') brukLaser(fs.map((x) => x.b.id), { bonitet: !!d.querySelector('[data-lh-bonitet]')?.checked }); d.close(); });
  d.addEventListener('close', () => d.remove());
}
function brukLaser(ider, { bonitet = false } = {}) {
  const post = LH.anvend(S, ider, { bonitet, iAar: IAAR }); if (!post) return;
  endret({ kart: true }); if (valgtId) visDetalj();
  melding(`Ajourført fra laser/flybilder: ${post.logg.length === 1 ? post.logg[0] : `${post.logg.length} bestand`} Kan angres under Ajourføring.`, 7000);
}
// Avvikssøket bruker bare Sentinel-2 (siste sommer): hogst etter bestandets grunnlagsår (SR16, takst) kan ajourføres.
let saHenter = false;
async function kjorAvvik({ auto = false } = {}) {
  if (saHenter || !S.bestand.some((b) => b.geometri)) return;
  saHenter = true; const kilde = 's2';
  try {
    const PC = await lastKlipping(); if (!PC) throw new Error('Fikk ikke lastet kartverktøyet. Prøv igjen.');
    melding(`Henter de nyeste satellittbildene (sommeren ${S2AAR}) …`);
    s2Datoer.clear();
    const res = await SA.finnAvvik(S, null, PC, { iAar: IAAR, hentS2: (aar, x, y) => s2Ra(aar, x, y).catch(() => null), hentEfda, aar: S2AAR, framdrift: (t) => melding(t) });
    const datoer = [...s2Datoer].filter((d) => d.startsWith(String(S2AAR))).sort();
    for (const f of res.funn) if (f.kilde === 's2' && datoer.length) f.dato = datoer.at(-1);
    S.satAvvik = { ...res, kilde, aar: S2AAR, datoer };
    endret({ kart: false }); if (valgtId) visDetalj();
    const n = SA.ventende(S).length;
    if (n && satAvvikLag && !kart.hasLayer(satAvvikLag)) kart.addLayer(satAvvikLag);
    tegnSatAvvik();
    const bilder = datoer.length ? ` Satellittbilder fra ${datoer.length === 1 ? datoer[0].split('-').reverse().join('.') : `${datoer[0].split('-').reverse().join('.')} til ${datoer.at(-1).split('-').reverse().join('.')}`}.` : '';
    saNyere = null;
    if (auto && n) { saHenter = false; saAuto({ sporr: false }); return; }
    melding(`${n ? `Fant ${n} ${n === 1 ? 'område' : 'områder'} med hogst, åpen flate eller skade som avviker fra planen. De er markert i kartet – gå gjennom dem manuelt, eller la SkogIQ ajourføre automatisk.` : 'Fant ingen hogst etter grunnlagsåret for bestandene, og ingen skade.'}${bilder}`, 9000);
  } catch (e) { melding(e.message || 'Klarte ikke å lete etter avvik.'); }
  saHenter = false;
}
// Funn som ikke tas med automatisk: hogst der grunnlagsåret er ukjent, og svekket skog (kontrolltiltak).
function saManueltTekst(pl) {
  const d = [];
  if (pl.ukjent.length) d.push(pl.ukjent.length === 1 ? '1 hogd område ligger i et bestand uten kjent grunnlagsår og må gås gjennom manuelt.' : `${pl.ukjent.length} hogde områder ligger i bestand uten kjent grunnlagsår og må gås gjennom manuelt.`);
  if (pl.usikker?.length) d.push(pl.usikker.length === 1 ? '1 eldre hogst er usikker (flaten grodde raskt til, kan være tynning eller ungskogpleie) og må gås gjennom manuelt.' : `${pl.usikker.length} eldre hogster er usikre (flatene grodde raskt til, kan være tynning eller ungskogpleie) og må gås gjennom manuelt.`);
  if (pl.svekket.length) d.push(pl.svekket.length === 1 ? '1 område med svekket skog må gås gjennom manuelt.' : `${pl.svekket.length} områder med svekket skog må gås gjennom manuelt.`);
  return d.join(' ');
}
// Automatisk ajourføring: hogst etter grunnlagsåret, med SkogIQ sitt forslag, som én ajourføring som kan angres.
async function saAuto({ sporr = true } = {}) {
  const pl = SA.automatiskPlan(S);
  if (!pl.bruk.length) { melding(pl.manuelt.length ? `Ingen avvik å ajourføre automatisk. ${saManueltTekst(pl)}` : 'Ingen avvik å ajourføre.', 9000); return; }
  if (sporr && !confirm(`SkogIQ ajourfører ${pl.bestand} bestand automatisk der skogen er hogd etter grunnlagsåret${pl.nye ? `, og lager opptil ${pl.nye} nye bestand der bare en del av bestandet er hogd` : ''}.${pl.manuelt.length ? ` ${saManueltTekst(pl)}` : ''}\n\nAlt lagres som én ajourføring og kan angres. Fortsette?`)) return;
  const res = SA.anvendAlle(S, { iAar: IAAR, PC: await lastKlipping().catch(() => null), T: await lastTurf().catch(() => null) });
  if (!res.post) { melding('Ingen endringer ble gjort.'); return; }
  saSiste = res.post.id; saAapen = null; endret({ kart: true }); if (valgtId) visDetalj();
  const berort = S.bestand.filter((b) => res.post.for.some((x) => x.id === b.id) || res.post.nye.includes(b.id));
  TH.perBestand(berort, { hentRa: thRa, hentDato: thDato }).then((st) => { for (const b of berort) { const x = st.get(b.id); if (x) b.trehoyde = x; } endret({ kart: false }); }).catch(() => {});
  tegnSatAvvik();
  const nye = res.post.nye.length; const igjen = SA.ventende(S).length;
  melding(`SkogIQ har ajourført ${res.brukt.length} ${res.brukt.length === 1 ? 'avvik' : 'avvik'} i planen${nye ? `, med ${nye} nye bestand` : ''}.${igjen ? ` ${igjen} gjenstår å gå gjennom manuelt.` : ''} Trykk «↶ Angre siste» for å angre alt.`, 10000);
}
// Ny plan lest inn (importert, generert eller demo): let etter avvik fra satellitt i bakgrunnen, og la brukeren velge
// mellom å gå gjennom avvikene ett og ett, eller la SkogIQ ajourføre automatisk. Merket «satAvvikVenter» ligger på
// planen til sjekken er gjort, så den prøves igjen neste gang planen åpnes hvis den ikke fikk gjort det.
let saNySjekk = false;
function merkNyPlan() { delete S.satAvvik; delete S.trehoydeHentet; delete S.laserHentet; S.satAvvikVenter = true; saAapen = null; saNyere = null; tegnSatAvvik(); }
async function sjekkNyPlan() {
  if (saNySjekk || !S.bestand.some((b) => b.geometri)) return;
  if (S.satAvvik) { delete S.satAvvikVenter; return; }
  saNySjekk = true; const planId = S.planId;
  try {
    melding('🛰 Ny plan – SkogIQ sjekker den mot de nyeste satellittbildene …', 5000);
    await kjorAvvik();
  } finally { saNySjekk = false; }
  if (S.planId !== planId || !S.satAvvik) return;
  delete S.satAvvikVenter; endret({ kart: false });
  visAvvikValg();
}
function visAvvikValg() {
  const liste = SA.ventende(S); const n = liste.length;
  if (!n || document.querySelector('.sa-valg-dialog')) return;
  const pl = SA.automatiskPlan(S);
  const typer = Object.entries(liste.reduce((m, f) => ({ ...m, [f.type]: (m[f.type] || 0) + 1 }), {}))
    .map(([t, k]) => `<li><span class="sa-merke" style="--f:${SA.TYPER[t]?.farge || '#888'}">${SA.TYPER[t]?.ikon || ''} ${esc(SA.TYPER[t]?.navn || t)}</span> ${k}</li>`).join('');
  const grunnlag = `de nyeste satellittbildene (sommeren ${S.satAvvik?.aar || S2AAR})`;
  const d = document.createElement('dialog'); d.className = 'dialog sa-valg-dialog';
  d.innerHTML = `<h3>🛰 ${n} ${n === 1 ? 'område avviker' : 'områder avviker'} fra satellittbildene</h3>
    <p>SkogIQ har sammenlignet den nye planen med ${esc(grunnlag)}. Disse områdene ser annerledes ut enn planen sier, og er markert i kartet:</p>
    <ul class="sa-valg-typer">${typer}</ul>
    <p class="hint">Bare hogst etter bestandets grunnlagsår (SR16 eller takst) ajourføres automatisk. Trehøyden i planen endres ikke ut fra satellitt.</p>
    ${pl.manuelt.length ? `<p class="hint">${esc(saManueltTekst(pl))}</p>` : ''}
    <p><b>Hvordan vil du gå gjennom avvikene?</b></p>
    <div class="sa-valg-knapper">
      <button type="button" class="knapp primar" data-v="manuell">🔍 Gå gjennom ett og ett<small>Se hvert avvik i kartet, og velg selv om bestandet skal oppdateres, deles eller ignoreres.</small></button>
      <button type="button" class="knapp" data-v="auto" ${pl.bruk.length ? '' : 'disabled'}>⚡ La SkogIQ gjøre det automatisk<small>${pl.bruk.length ? `Ajourfører ${pl.bestand} hogde bestand${pl.nye ? ` og lager opptil ${pl.nye} nye` : ''}. Alt lagres som én ajourføring som kan angres.` : 'Ingen avvik kan ajourføres automatisk.'}</small></button>
    </div>
    <div class="knapperad" style="margin:0"><button type="button" class="lenkeknapp" data-v="senere">Senere – avvikene ligger i kartlaget «🛰 Avvik fra satellitt»</button></div>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('click', (e) => {
    const v = e.target.closest('[data-v]')?.dataset.v; if (!v && e.target !== d) return;
    d.close();
    if (v === 'manuell') visSatAvvik(liste[0].id);
    else if (v === 'auto') saAuto({ sporr: false });
  });
  d.addEventListener('close', () => d.parentNode?.removeChild(d));
}
// Nyere satellittbilder enn de som ble brukt sist? Sjekkes når planen åpnes. Med automatisk ajourføring slått på,
// kjøres søket og ajourføringen med en gang; ellers vises en knapp for å oppdatere.
let saNyere = null;
async function sjekkNyeBilder() {
  try {
    if (!S.satAvvik || S.satAvvik.kilde === 'hoyde') return;
    const b = S.bestand.find((x) => x.geometri); const m = b && TH.midtpunkt(b.geometri); if (!m) return;
    const [px, py] = TH.tilPiksel(m, 14);
    const r = await fetch(`${SYNK_API}/api/sentinel2/info/${S2AAR}/14/${Math.floor(px / 256)}/${Math.floor(py / 256)}`); if (!r.ok) return;
    const info = await r.json(); const siste = (info.scener || []).map((x) => x.dato).sort().at(-1) || null;
    const ny = SA.nyereBilder(S, { aar: S2AAR, sisteDato: siste }); if (!ny) return;
    saNyere = ny;
    // Ny utgave av søket (f.eks. eldre hogst som har grodd til): sjekk planen på nytt, men la eieren se gjennom før noe endres.
    if (ny.grunn === 'metode') { await kjorAvvik({ auto: false }); return; }
    if (S.satAvvikAuto) { melding(`Nyere satellittbilder (${ny.dato ? ny.dato.split('-').reverse().join('.') : `sommeren ${ny.aar}`}). SkogIQ ajourfører planen automatisk …`, 6000); await kjorAvvik({ auto: true }); return; }
    melding(`Det finnes nyere satellittbilder (${ny.dato ? ny.dato.split('-').reverse().join('.') : `sommeren ${ny.aar}`}) enn de som ble brukt sist. Slå på «🛰 Avvik fra satellitt» og trykk «Oppdater med nye bilder».`, 9000);
    oppdaterSaKontroll();
  } catch { /* stille – prøves igjen neste gang planen åpnes */ }
}
// Skogskadeatlaset EFDA (js/skogskade.js): blokker på ca. 61 × 61 km som ligger i appen (data/efda), pakket med gzip.
let efdaMeta = null; const efdaBlokker = new Map();
async function hentEfda(bx, by) {
  if (!efdaMeta) efdaMeta = fetch('data/efda/meta.json').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((m) => { if (!m) efdaMeta = null; return m || { blokker: [] }; });
  const m = await efdaMeta; const k = `${bx}_${by}`;
  if (!m.blokker.includes(k)) return null;
  if (!efdaBlokker.has(k)) {
    efdaBlokker.set(k, fetch(`data/efda/${k}.bin`).then(async (r) => { if (!r.ok) throw new Error('Fikk ikke hentet skogskadeatlaset.'); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }));
    efdaBlokker.get(k).catch(() => efdaBlokker.delete(k));
    if (efdaBlokker.size > 6) efdaBlokker.delete(efdaBlokker.keys().next().value);
  }
  return efdaBlokker.get(k);
}
// Rådata fra de nyeste satellittbildene (Sentinel-2, NBR på zoom 14) med hurtigbuffer. Datoene for scenene samles opp.
const s2Fliser = new Map(); const s2Datoer = new Set();
function s2Ra(aar, x, y) {
  const k = `${aar}/${x}/${y}`;
  if (!s2Fliser.has(k)) {
    s2Fliser.set(k, fetch(`${SYNK_API}/api/sentinel2/ra/${aar}/14/${x}/${y}`).then(async (r) => {
      if (r.status === 204) return null; if (!r.ok) throw new Error(r.status === 429 ? 'For mange forespørsler. Prøv igjen om litt.' : 'Fikk ikke hentet satellittbildene.');
      for (const d of (r.headers.get('X-Datoer') || '').split(',').filter(Boolean)) s2Datoer.add(d);
      return new Uint8Array(await r.arrayBuffer());
    }));
    s2Fliser.get(k).catch(() => s2Fliser.delete(k));
    if (s2Fliser.size > 2000) s2Fliser.delete(s2Fliser.keys().next().value);
  }
  return s2Fliser.get(k);
}
// Rådata for trehøyden (zoom 16) med hurtigbuffer, så beregning per bestand og avvikssøket deler flisene.
const thFliser = new Map();
function thRa(z, x, y) {
  const k = `${z}/${x}/${y}`;
  if (!thFliser.has(k)) {
    thFliser.set(k, fetch(TH.raUrl(SYNK_API, z, x, y)).then(async (r) => { if (r.status === 204) return null; if (!r.ok) throw new Error(r.status === 429 ? 'For mange forespørsler. Prøv igjen om litt.' : 'Fikk ikke hentet trehøyde.'); return new Uint8Array(await r.arrayBuffer()); }));
    thFliser.get(k).catch(() => thFliser.delete(k));
    if (thFliser.size > 3000) thFliser.delete(thFliser.keys().next().value);
  }
  return thFliser.get(k);
}
const thDato = async (z, x, y) => { const r = await fetch(TH.datoUrl(SYNK_API, z, x, y)); return r.ok ? (await r.json()).dato || null : null; };

// ---- Avvik fra satellitt: markert i kartet og gjennomgang ett og ett (js/satellitt-avvik.js) ----
let saKontroll = null; let saAapen = null; let saSiste = null; let saSkjult = null; // funn-id som vises, og siste ajourføring (kan angres)
function saSynk() {
  // Et funn som er brukt, men der ajourføringen er angret, er ventende igjen.
  const aj = new Set((S.ajourforinger || []).map((x) => x.id));
  for (const f of S.satAvvik?.funn || []) if (f.status === 'brukt' && f.brukt?.ajourforing && !aj.has(f.brukt.ajourforing)) { f.status = 'ny'; delete f.brukt; }
  for (const f of S.satAvvik?.funn || []) if (f.status === 'utgatt' && f.utgattAv && !aj.has(f.utgattAv)) { f.status = 'ny'; delete f.utgattAv; }
  if (saSiste && !aj.has(saSiste)) saSiste = null;
}
function tegnSatAvvik() {
  if (!satAvvikLag) return;
  satAvvikLag.clearLayers(); saSynk();
  const liste = SA.ventende(S);
  for (const f of liste) {
    const t = SA.TYPER[f.type]; const valgt = f.id === saAapen;
    L.geoJSON(f.geo, { style: { color: t.farge, weight: valgt ? 4 : 2.5, dashArray: valgt ? null : '6 4', fillColor: t.farge, fillOpacity: valgt ? 0.45 : 0.3 } })
      .bindTooltip(`${t.ikon} ${t.navn} · bestand ${f.nr} · ${fmt(f.areal, 1)} daa`, { sticky: true })
      .on('click', (e) => { L.DomEvent.stopPropagation(e); visSatAvvik(f.id); }).addTo(satAvvikLag);
  }
  oppdaterSaKontroll();
}
const saSignatur = (n) => `${n}|${saNyere?.dato || saNyere?.aar || ''}|${saSiste || ''}`;
function oppdaterSaKontroll() {
  if (!kart) return;
  const n = SA.ventende(S).length; const sign = saSignatur(n);
  if (saSkjult && saSkjult !== sign) saSkjult = null; // Nye avvik, bilder eller ajourføringer viser boksen igjen.
  const vis = (n || saAapen || saSiste || S.satAvvik) && kart.hasLayer(satAvvikLag) && (saAapen || !saSkjult);
  if (!vis) { if (saKontroll) { saKontroll.remove(); saKontroll = null; } return; }
  if (!saKontroll) {
    const K = L.Control.extend({ options: { position: erMobil() ? 'topleft' : 'bottomleft' }, onAdd() { const d = L.DomUtil.create('div', 'sa-kontroll'); L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d); d.addEventListener('click', saKlikk); d.addEventListener('change', saEndre); return d; } });
    saKontroll = new K().addTo(kart);
  }
  saKontroll.getContainer().innerHTML = saAapen ? saKortHtml() : `<div class="sa-start-boks"><button type="button" class="sa-x sa-skjul" data-sa="skjul" aria-label="Lukk" title="Lukk">✕</button>${saNyere ? `<div class="sa-nyere">🆕 Nyere satellittbilder${saNyere.dato ? ` (${esc(saNyere.dato.split('-').reverse().join('.'))})` : ` (sommeren ${saNyere.aar})`} <button type="button" class="knapp liten" data-sa="oppdater">Oppdater med nye bilder</button></div>` : ''}
    ${n ? `<b>🛰 ${n} ${n === 1 ? 'avvik' : 'avvik'} fra satellitt</b><div class="sa-to-valg"><button type="button" class="knapp primar sa-start" data-sa="start" title="Se hvert avvik og velg selv">🔍 Gå gjennom manuelt</button><button type="button" class="knapp sa-auto" data-sa="auto" title="SkogIQ bruker forslagene sine – kan angres">⚡ Ajourfør automatisk</button></div>` : `<span class="hint">Ingen avvik å gå gjennom.</span>`}${saSiste ? '<button type="button" class="knapp liten" data-sa="angre">↶ Angre siste</button>' : ''}
    <label class="sa-autovalg"><input type="checkbox" data-sa-autovalg ${S.satAvvikAuto ? 'checked' : ''}> Ajourfør hogst automatisk når det kommer nye satellittbilder</label>
    <details class="sa-fy"><summary>Foryngelse etter hogst: ${FY.modus(S) === 'auto' ? 'legges inn automatisk' : 'foreslås – du bekrefter'}</summary>${foryngelseModusHtml('fyModusSa')}<span class="hint">Markberedning, planting og ungskogpleie med antall flekker og planter og årstall.</span></details></div>`;
}
// Vegetasjonsindeksen (NBR) per sommer for en tidligere hogst: fallet og gjenveksten som en liten kurve.
function saSerieHtml(f) {
  const d = f.nbrSerie; const W = 260; const H = 76; const x = (i) => 10 + (i * (W - 20)) / (d.length - 1); const y = (v) => 6 + ((0.8 - Math.max(0.1, Math.min(0.8, v))) / 0.7) * (H - 24);
  const sti = d.map(([, v], i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ih = d.findIndex(([a]) => a === f.hogstAar);
  return `<figure class="sa-serie" aria-label="Vegetasjonsindeks per sommer"><svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}"><line x1="8" x2="${W - 8}" y1="${y(SA.STANDARD.aapenNbr).toFixed(1)}" y2="${y(SA.STANDARD.aapenNbr).toFixed(1)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 3"/><path d="${sti}" fill="none" stroke="#2e7d4f" stroke-width="2"/>${ih >= 0 ? `<circle cx="${x(ih).toFixed(1)}" cy="${y(d[ih][1]).toFixed(1)}" r="4" fill="#d9480f"/>` : ''}${d.map(([a], i) => ((i === 0 && ih > 1) || i === d.length - 1 || i === ih ? `<text x="${x(i).toFixed(1)}" y="${H - 4}" font-size="10" text-anchor="${i === 0 ? 'start' : i === d.length - 1 ? 'end' : 'middle'}" fill="currentColor" opacity=".7">${a}</text>` : '')).join('')}</svg><figcaption class="hint">NBR per sommer – stiplet linje: åpen flate. Rødt: hogsten.</figcaption></figure>`;
}
function saKortHtml() {
  const liste = SA.ventende(S); const i = liste.findIndex((x) => x.id === saAapen); const f = liste[i];
  if (!f) return `<div class="sa-kort"><b>✅ Ingen flere avvik å gå gjennom.</b><p class="hint">Endringene er lagret som en ajourføring og kan angres under Data › Ajourføring.</p><div class="knapper">${saSiste ? '<button type="button" class="knapp liten" data-sa="angre">↶ Angre siste</button>' : ''}<button type="button" class="knapp liten" data-sa="lukk">Lukk</button></div></div>`;
  const b = S.bestand.find((x) => x.id === f.bestandId); const t = SA.TYPER[f.type];
  const valg = f.valg === 'del' && f.kanDele ? 'del' : 'hele';
  const maal = valg === 'del' ? { ...b, hoyde: b.hoyde } : b;
  const endr = b ? SA.endringsliste(maal, f, { iAar: IAAR }) : [];
  const ukjent = f.type === 'hogd' && f.motGrunnlag === 'ukjent';
  const kildeTekst = `Sentinel-2 · sommeren ${f.aar}`;
  const v = (k, x) => (x == null ? '–' : typeof x === 'string' && k !== 'hogstklasse' ? x : k === 'hogstklasse' ? (HK_ROMERTALL?.[x] || x) : fmt(x, k === 'hoyde' || k === 'volumDaa' ? 1 : 0));
  return `<div class="sa-kort sa-${f.type}">
    <div class="sa-topp"><span class="sa-merke" style="--f:${t.farge}">${t.ikon} ${esc(t.navn)}</span><span class="hint">${i + 1} av ${liste.length}</span><button type="button" class="sa-x" data-sa="lukk" aria-label="Lukk">✕</button></div>
    <b>Bestand ${esc(f.nr)}</b> <span class="hint">${esc(TRESLAG[b?.treslag] || '')} · HK ${esc(HK_ROMERTALL?.[b?.hogstklasse] || b?.hogstklasse || '–')} · ${fmt(f.arealBestand, 1)} daa</span>
    <p>${esc(SA.tekst(f, { medEfda: false }))}</p>${f.historisk && f.nbrSerie?.length > 2 ? saSerieHtml(f) : ''}${f.efda ? `<p class="sa-efda">${esc(SA.aarsakTekst(f.efda))}</p>` : ''}
    <p class="sa-kildelinje"><span class="sa-kildemerke ${f.kilde === 's2' ? 'ny' : ''}">${esc(kildeTekst)}</span>${f.efda ? ` <span class="sa-kildemerke efda" title="European Forest Disturbance Atlas (Landsat, 1985–2024)">${f.efda.agent === 'brann' ? '🔥' : '🌪'} ${esc(f.efda.agent === 'brann' ? 'Brann' : 'Vindfall/barkbiller')} ${esc(f.efda.aar)}</span>` : ''} <button type="button" class="lenkeknapp" data-sa="bilde">${kart.hasLayer(s2Lag) ? `Skjul bildet fra ${S2AAR}` : `Vis bildet fra ${S2AAR}`}</button></p>
    ${ukjent ? `<p class="sa-varsel">⚠️ Bestandet har ikke kjent grunnlagsår (SR16 eller takst), så SkogIQ vet ikke om hogsten er med i planen fra før. Kontroller i felt eller på flyfoto før du oppdaterer.</p>` : ''}
    ${f.kanDele ? `<fieldset class="sa-valg"><label><input type="radio" name="saValg" value="del" ${valg === 'del' ? 'checked' : ''}> ${f.deler?.length > 1 ? `Lag ${f.deler.length} nye bestand av områdene (${f.deler.map((d) => fmt(d.areal, 1)).join(' + ')} daa)` : `Lag nytt bestand av området (${fmt(f.areal, 1)} daa)`} – resten (${fmt(f.arealRest, 1)} daa) beholder bestand ${esc(f.nr)}${f.restDeler?.length ? ` <span class="hint">${f.restDeler.length === 1 ? '(+ en del som ligger for seg selv, blir eget bestand)' : `(+ ${f.restDeler.length} deler som ligger for seg selv, blir egne bestand)`}</span>` : ''}</label><label><input type="radio" name="saValg" value="hele" ${valg === 'hele' ? 'checked' : ''}> Oppdater hele bestandet</label></fieldset>`
      : f.andel < SA.STANDARD.helBestand ? `<p class="hint">Området kan ikke skilles ut som eget bestand: ${f.arealRest < SA.STANDARD.minDaa ? `resten ville blitt ${fmt(f.arealRest, 1)} daa` : 'det er for lite'} (minst ${SA.STANDARD.minDaa} daa).</p>` : ''}
    ${endr.length ? `<table class="sa-tabell"><thead><tr><th></th><th>Nå</th><th>Etter</th></tr></thead><tbody>${endr.map((e) => `<tr><td>${esc(e.navn)}</td><td>${esc(v(e.felt, e.for))}</td><td><b>${esc(v(e.felt, e.etter))}</b></td></tr>`).join('')}</tbody></table>` : f.type === 'svekket' ? `<p class="sa-tiltak">📋 Legger inn tiltaket <b>«Kontroller skogskade»</b> (${IAAR}, høy prioritet) i ${valg === 'del' ? 'det nye bestandet' : 'bestandet'}. Volum, høyde og alder endres ikke.</p>` : '<p class="hint">Ingen egenskaper endres – bare grensene.</p>'}
    <div class="knapper sa-knapper"><button type="button" class="knapp liten" data-sa="forrige" ${i > 0 ? '' : 'disabled'} aria-label="Forrige">‹</button><button type="button" class="knapp primar" data-sa="bruk">${valg === 'del' ? (f.deler?.length > 1 ? 'Lag nye bestand' : 'Lag nytt bestand') : f.type === 'svekket' ? 'Legg inn kontrolltiltak' : 'Oppdater bestandet'}</button><button type="button" class="knapp liten" data-sa="ignorer">Ignorer</button><button type="button" class="knapp liten" data-sa="neste" ${i < liste.length - 1 ? '' : 'disabled'} aria-label="Neste">›</button></div>
    <small class="hint">${f.type === 'svekket' ? `Copernicus Sentinel-2, 10 m oppløsning. Sommeren ${f.aar} er sammenlignet med sommeren ${f.refAar || f.aar - 2}. Råte og enkelttrær ses ikke fra satellitt.` : f.kilde === 's2' ? `Copernicus Sentinel-2, 10 m oppløsning. Hogde og åpne flater vises tydelig, men ikke trehøyden.` : 'Meta/WRI, beregnet med KI fra satellittbilder.'} Kontroller gjerne i flyfoto før du endrer.${f.efda ? ' Skogskader: European Forest Disturbance Atlas (Viana-Soto & Senf, CC BY 4.0).' : ''}${saSiste ? ' <button type="button" class="lenkeknapp" data-sa="angre">↶ Angre siste</button>' : ''}</small>
  </div>`;
}
function visSatAvvik(id) {
  const f = SA.ventende(S).find((x) => x.id === id) || SA.ventende(S)[0];
  saAapen = f ? f.id : '__ferdig'; if (satAvvikLag && !kart.hasLayer(satAvvikLag)) kart.addLayer(satAvvikLag);
  if (erMobil()) settArk('lav');
  tegnSatAvvik();
  if (f) { const g = L.geoJSON(f.geo).getBounds(); const bl = L.geoJSON(S.bestand.find((b) => b.id === f.bestandId)?.geometri || f.geo).getBounds().extend(g); kart.fitBounds(bl, { ...synligPadding(kart, 50), maxZoom: 17 }); }
}
function saEndre(e) {
  if (e.target.matches('[data-fy-modus]')) { settForyngelseModus(e.target.value); oppdaterSaKontroll(); return; }
  if (e.target.matches('[data-sa-autovalg]')) { S.satAvvikAuto = e.target.checked; endret({ kart: false }); melding(e.target.checked ? 'SkogIQ ser etter nyere satellittbilder når planen åpnes, og ajourfører automatisk. Endringene kan angres.' : 'Nye satellittbilder varsles, men planen endres ikke automatisk.', 6000); return; }
  if (e.target.name !== 'saValg') return;
  const f = SA.ventende(S).find((x) => x.id === saAapen); if (f) { f.valg = e.target.value; oppdaterSaKontroll(); }
}
async function saKlikk(e) {
  const k = e.target.closest('[data-sa]')?.dataset.sa; if (!k) return;
  const liste = SA.ventende(S); const i = liste.findIndex((x) => x.id === saAapen); const f = liste[i];
  if (k === 'start') { visSatAvvik(liste[0]?.id); return; }
  if (k === 'auto') { saAuto(); return; }
  if (k === 'oppdater') { kjorAvvik({ auto: !!S.satAvvikAuto }); return; }
  if (k === 'lukk') { saAapen = null; tegnSatAvvik(); return; }
  if (k === 'skjul') { saSkjult = saSignatur(liste.length); oppdaterSaKontroll(); return; }
  if (k === 'bilde') { if (kart.hasLayer(s2Lag)) kart.removeLayer(s2Lag); else s2Lag.addTo(kart); oppdaterSaKontroll(); return; }
  if (k === 'forrige' && i > 0) { visSatAvvik(liste[i - 1].id); return; }
  if (k === 'neste' && i < liste.length - 1) { visSatAvvik(liste[i + 1].id); return; }
  if (k === 'ignorer' && f) { f.status = 'ignorert'; endret({ kart: false }); visSatAvvik((liste[i + 1] || liste[i - 1])?.id); return; }
  if (k === 'angre' && saSiste) {
    if (!angreAjourforing(S, saSiste)) { melding('Bare den siste ajourføringen kan angres.'); return; }
    saSiste = null; saSynk(); endret({ kart: true }); visDetalj(); tegnSatAvvik(); melding('Endringen er angret.'); return;
  }
  if (k === 'bruk' && f) {
    const post = SA.anvend(S, f, { valg: f.valg, iAar: IAAR, PC: await lastKlipping().catch(() => null), T: await lastTurf().catch(() => null) });
    if (!post) return;
    saSiste = post.id; endret({ kart: true });
    // Ny trehøyde for bestandene som ble endret.
    const berort = S.bestand.filter((b) => b.id === f.bestandId || post.nye.includes(b.id));
    TH.perBestand(berort, { hentRa: thRa, hentDato: thDato }).then((st) => { for (const b of berort) { const x = st.get(b.id); if (x) b.trehoyde = x; } endret({ kart: false }); if (valgtId) visDetalj(); }).catch(() => {});
    melding(post.logg.join(' '), 6000);
    const rest = SA.ventende(S); visSatAvvik((rest[i] || rest[i - 1])?.id);
  }
}
// Linje i bestandspanelet: trehøyden fra laser/flybilder mot planen, med knapp for å ajourføre høyden.
function laserHtml(b) {
  if (!b.geometri) return '';
  if (!b.laserhoyde) return `<button type="button" class="lenkeknapp th-hent" data-handling="laser-hent">📡 Sammenlign høyden med laser og flybilder (Kartverket)</button>`;
  const l = b.laserhoyde; const v = LH.vurdering(b, l, { iAar: IAAR }); if (!v) return '';
  const f = v.forslag;
  return `<div class="bratt-linje th-${v.niva === 'eldre' ? 'ok' : v.niva}"><span>📡 <b>Trehøyde fra ${l.type === 'bilde' ? 'flybilder' : 'laser'} ${l.aar}</b><br>${esc(v.tekst)}</span>
    <small>Overhøyde ≈ ${fmt(l.overhoyde, 1)} m · trær over 2 m på ${Math.round((l.dekning || 0) * 100)} % av flaten · ${esc(l.prosjekt || '')}${l.andel < 0.95 ? ` (${Math.round(l.andel * 100)} % av flaten)` : ''}${v.bonitet ? ` · overhøyde og alder tilsier bonitet ${v.bonitet}` : ''}. Kartverket, CC BY 4.0.</small>
    ${f ? `<div class="knapperad" style="margin:4px 0 0"><button type="button" class="knapp liten" data-handling="laser-bruk">Bruk høyden ${fmt(f.hoyde, 1)} m</button>${f.bonitet ? `<button type="button" class="knapp liten" data-handling="laser-bruk" data-bonitet="1">Bruk høyde og bonitet ${f.bonitet}</button>` : ''}</div>` : ''}</div>`;
}
// Linje i bestandspanelet: satellitthøyden mot planen – bare opplysning, endrer ikke planen.
function trehoydeHtml(b) {
  if (!b.geometri) return '';
  if (!b.trehoyde) return `<button type="button" class="lenkeknapp th-hent" data-handling="trehoyde-hent">🛰 Sammenlign høyden med satellitt (Meta/WRI)</button>`;
  const v = TH.vurdering(b); if (!v) return '';
  const t = b.trehoyde; const fb = SA.ventende(S).filter((f) => f.bestandId === b.id);
  return `<div class="bratt-linje th-${v.niva}"><span>🛰 <b>Trehøyde fra satellitt</b><br>${esc(v.tekst)}</span>
    <small>Overhøyde ≈ ${fmt(t.topp)} m · trær over 2 m på ${Math.round((t.dekning || 0) * 100)} % av flaten${t.dato ? ` · bilde ${esc(t.dato.split('-').reverse().join('.'))}` : ''}. Beregnet med KI fra satellittbilder, mindre nøyaktig enn laser. <a href="${TH.KILDER.meta.url}" target="_blank" rel="noopener">Meta/WRI</a></small>
    ${fb.length ? `<button type="button" class="knapp liten" data-handling="satavvik-vis" data-id="${esc(fb[0].id)}">🗺 Vis ${fb.length === 1 ? 'avviket' : `${fb.length} avvik`} i kartet (${fb.map((f) => `${fmt(f.areal, 1)} daa`).join(', ')})</button>` : ''}</div>`;
}

// ---------------------------------------------------------------- oppdrag
// Produksjonsdata fra hogstmaskinen (StanForD 2010): hogd flate, kjørespor, velteplasser og stammer per treslag.
let stanfordLag = null;
const STAMME_FARGE = { G: '#1f6b4a', F: '#c98500', L: '#8fbf3f' };
// Forslag til driftsveg (driftsveg-ui.js): basvegen, velteplasser og hindrene den gikk utenom.
let driftsvegLag = null;
function visDriftsvegLag(gj, { zoom = false } = {}) {
  if (driftsvegLag) { driftsvegLag.remove(); driftsvegLag = null; }
  if (!gj || !kart) return;
  const FARGE = { kulturminne: '#9a5b2b', miljo: '#1f7a3f', hensyn: '#b5179e' };
  driftsvegLag = L.geoJSON(gj, {
    interactive: false,
    style: (f) => (f.properties.lag === 'velteplass' ? { radius: 8, color: '#fff', weight: 2.5, fillColor: '#2a78d6', fillOpacity: 1 } : f.properties.lag === 'driftsveg'
      ? { color: f.properties.status === 'beholdt' ? '#8a4b00' : '#e07b00', weight: 5, opacity: 0.95, dashArray: f.properties.status === 'beholdt' ? null : '10 6', lineCap: 'round', lineJoin: 'round' }
      : { color: FARGE[f.properties.lag] || '#d03b3b', weight: 1.5, fillColor: FARGE[f.properties.lag] || '#d03b3b', fillOpacity: 0.25 }),
    pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 8, color: '#fff', weight: 2, fillColor: '#2a78d6', fillOpacity: 1 }),
  }).addTo(kart);
  driftsvegLag.eachLayer((l) => { if (l.feature?.properties.lag === 'driftsveg') l.bringToFront(); });
  if (zoom) { const b = driftsvegLag.getBounds(); if (b.isValid()) kart.fitBounds(b, { maxZoom: 17, ...synligPadding(kart, 40) }); }
}
// Hogstmaskindata (ajourforing.js): stammer farget etter treslag, hogd flate, maskinens spor og nye bestandsgrenser.
let hogstdataLag = null;
function visHogstdataLag(gj, { zoom = null } = {}) {
  if (hogstdataLag) { hogstdataLag.remove(); hogstdataLag = null; }
  if (!gj || !kart) return;
  const r = L.canvas({ padding: 0.3 });
  hogstdataLag = L.geoJSON(gj, {
    renderer: r,
    style: (f) => (f.properties.lag === 'hogd' ? { color: '#7a4a1d', weight: 2, fillColor: '#b5651d', fillOpacity: 0.16, dashArray: null }
      : f.properties.lag === 'ny-grense' ? { color: '#e07b00', weight: 3.5, dashArray: '8 5', fill: false }
      : { color: '#d03b3b', weight: 2, dashArray: '4 4' }),
    pointToLayer: (f, ll) => L.circleMarker(ll, { renderer: r, radius: Math.max(1.6, Math.min(4, 1.4 + (f.properties.m3 || 0) * 3)), stroke: false, fillOpacity: 0.85, fillColor: STAMME_FARGE[f.properties.treslag] || '#555', interactive: false }),
    onEachFeature: (f, l) => { if (f.properties.lag === 'hogd') l.bindTooltip(`Hogd flate${f.properties.navn ? ` – ${esc(f.properties.navn)}` : ''}${f.properties.m3 ? `: ${fmt(f.properties.m3)} m³, ${fmt(f.properties.antall)} stammer` : ''}`, { sticky: true }); if (f.properties.lag === 'ny-grense') l.bindTooltip(`Ny bestandsgrense${f.properties.nr ? ` (bestand ${esc(f.properties.nr)})` : ''}`, { sticky: true }); },
  }).addTo(kart);
  hogstdataLag.eachLayer((l) => { if (l.feature?.properties.lag === 'ny-grense') l.bringToFront(); });
  if (zoom) { try { const b = L.geoJSON(zoom).getBounds(); if (b.isValid()) kart.fitBounds(b, { maxZoom: 17, ...synligPadding(kart, 50) }); } catch { /* ingen */ } }
}
// Data › 🔄 Ajourfør planen fra hogstmaskindata.
function tegnAjourPanel() {
  const el = $('#ajourPanel'); if (!el || !ajourVisning) return;
  el.innerHTML = ajourVisning.aktiv('data') ? ajourVisning.html('data') : `<div class="detalj-topp"><h3 style="margin:0">🔄 Ajourfør planen fra hogstmaskindata</h3><button type="button" class="knapp liten" data-hjelp="ajourforing" title="Brukerveiledning" aria-label="Hjelp">?</button></div>
    <p class="hint">Les inn hpr-fila fra hogstmaskinen (StanForD 2010). SkogIQ finner den hogde flaten ut fra stammenes posisjon og foreslår endringer i planen: deling av bestand langs hogstkanten, nye egenskaper (hogstklasse, alder, volum, treantall), utførte hogsttiltak med virkelig volum, nye tiltak (markberedning, planting, ungskogpleie) og rydding i tiltak som ikke lenger er aktuelle. Du går gjennom forslagene og velger hva som skal brukes – og kan angre etterpå.</p>
    <div class="slipp-sone" data-aj-slipp>Dra hpr-fila hit, eller <label class="lenke">velg fil<input type="file" data-aj-fil multiple accept=".hpr,.hprz,.zip,.env,.ogr,.ogrz" hidden></label>${S.bestand?.some((b) => b.geometri) ? ' · <a href="#" data-aj-sim>prøv med simulert hogst</a>' : ''}</div>
    <p class="hint">Hører hogsten til et oppdrag? Les inn filene under oppdraget › Maskin, så oppdateres også oppdraget.</p>
    ${ajourVisning.historikkHtml()}`;
}
async function lesAjourFiler(filer, navn) {
  const el = $('#ajourPanel'); if (el) el.querySelector('.slipp-sone')?.classList.add('arbeider');
  try {
    const { lesProduksjonsfiler } = await import('./stanford.js');
    const data = await lesProduksjonsfiler(filer);
    const hpr = data.meldinger.filter((m) => m.type === 'hpr');
    if (!hpr.length) throw new Error(data.meldinger.some((m) => m.type === 'thp') ? 'Fila er en thp (bare summer, uten stammeposisjoner). Bruk hpr-fila fra hogstmaskinen.' : 'Fant ingen hpr-fil (stammer fra hogstmaskin) i filene.');
    const st = new Map(); for (const m of hpr) for (const s of m.stammer) st.set(s.k, s);
    await ajourVisning.start([...st.values()], { kontekst: 'data', kilde: 'HPR', navn: navn || data.filer.find((f) => /\.hpr/i.test(f)) || 'hpr', spor: (data.spor || []).slice(0, 300), tegn: tegnAjourPanel });
    $('#ajourPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) { melding(e.message || 'Klarte ikke å lese fila.', 'feil'); tegnAjourPanel(); }
}
document.addEventListener('change', (e) => {
  if (!e.target.matches('[data-aj-fil]')) return; const l = [...e.target.files]; e.target.value = '';
  if (l.length) Promise.all(l.map(async (x) => ({ navn: x.name, data: new Uint8Array(await x.arrayBuffer()) }))).then((f) => lesAjourFiler(f));
});
document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-aj-angre]'); if (a) { e.preventDefault(); if (ajourVisning.angre(a.dataset.ajAngre)) { tegnAjourPanel(); oppdragVisning?.tegn(); } return; }
  if (e.target.closest('[data-aj-kart]')) { ajourVisning.visLagret(); return; }
  if (e.target.closest('[data-aj-skjul]')) { ajourVisning.skjul(); return; }
  if (e.target.closest('[data-aj-sim]')) {
    e.preventDefault();
    // Simulert hogst: flatehogst i ca. halve det største hogstmodne bestandet, så deling og nye tiltak kan prøves.
    const { simulerDrift } = await import('./stanford.js');
    const b = [...S.bestand].filter((x) => x.geometri && !x.miljo).sort((x, y) => (y.alder || 0) * (y.areal || 0) - (x.alder || 0) * (x.areal || 0))[0]; if (!b) return;
    const t = { id: 'sim', type: 'sluttavvirkning', aar: IAAR, status: 'planlagt' };
    const kopi = { ...S, bestand: [{ ...b, tiltak: [t] }] }; const o = { id: 'sim', nr: `SIM-${b.nr}`, type: 'sluttavvirkning', linjer: [{ bestandId: b.id, tiltakId: 'sim' }] };
    const filer = simulerDrift(kopi, o, { maksStammer: 8000 }).filter((f) => f.navn.endsWith('.hpr')).map((f) => ({ navn: f.navn, data: new TextEncoder().encode(f.data) }));
    const { lesProduksjonsfiler } = await import('./stanford.js'); const data = await lesProduksjonsfiler(filer);
    const alle = data.meldinger.filter((m) => m.type === 'hpr').flatMap((m) => m.stammer).filter((s) => s.pos);
    // Behold stammene i den vestlige halvdelen, så bestandet blir delvis hogd.
    const xs = alle.map((s) => s.pos[0]).sort((p, q) => p - q); const midt = xs[Math.floor(xs.length * 0.55)];
    await ajourVisning.start(alle.filter((s) => s.pos[0] <= midt), { kontekst: 'data', kilde: 'HPR (simulert)', navn: `Simulert hogst i bestand ${b.nr}`, tegn: tegnAjourPanel });
  }
});
document.addEventListener('dragover', (e) => { const z = e.target.closest?.('[data-aj-slipp]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', (e) => e.target.closest?.('[data-aj-slipp]')?.classList.remove('over'));
document.addEventListener('drop', (e) => { const z = e.target.closest?.('[data-aj-slipp]'); if (!z) return; e.preventDefault(); z.classList.remove('over'); const l = [...e.dataTransfer.files]; Promise.all(l.map(async (x) => ({ navn: x.name, data: new Uint8Array(await x.arrayBuffer()) }))).then((f) => lesAjourFiler(f)); });

// Skiltplan (skiltplan-ui.js): skiltene som små skiltsymboler med nummer, og stedene som krever varsling.
let skiltLag = null;
async function visSkiltLag(d, { zoom = false } = {}) {
  if (skiltLag) { skiltLag.remove(); skiltLag = null; }
  if (!d || !kart) return;
  const SP = await import('./skiltplan.js');
  skiltLag = L.featureGroup().addTo(kart);
  for (const s of d.situasjoner || []) L.circleMarker([s.punkt[1], s.punkt[0]], { radius: 14, color: '#d0021b', weight: 2, dashArray: '4 3', fillOpacity: 0.08 }).bindTooltip(`${esc(s.id)}: ${esc(s.tittel)}`).addTo(skiltLag);
  d.skilt.forEach((s, i) => {
    const ikon = L.divIcon({ className: 'sp-markor', html: `<span class="sp-nr">${i + 1}</span>${SP.skiltSvg(s, 24)}`, iconSize: null, iconAnchor: [10, 34] });
    L.marker([s.punkt[1], s.punkt[0]], { icon: ikon, keyboard: false }).bindPopup(`<b>${i + 1}. ${esc(SP.skiltTekst(s))}</b><br>${esc(s.merknad)}`).addTo(skiltLag);
  });
  if (zoom) { const b = skiltLag.getBounds(); if (b.isValid()) kart.fitBounds(b, { maxZoom: 16, ...synligPadding(kart, 60) }); }
}
function visStanfordLag(gj) {
  if (stanfordLag) { stanfordLag.remove(); stanfordLag = null; }
  if (!gj || !kart) return;
  const r = L.canvas({ padding: 0.3 });
  stanfordLag = L.geoJSON(gj, {
    renderer: r, interactive: false,
    style: (f) => (f.properties.lag === 'hogd' ? { color: f.properties.farge || '#b5651d', weight: 1, fillColor: f.properties.farge || '#f39c4a', fillOpacity: f.properties.farge ? 0.45 : 0.35 }
      : f.properties.lag === 'sr16' ? { color: '#333', weight: 1, dashArray: '3 3', fill: false } : f.properties.lag === 'proveflate' ? { color: '#7b2cbf', weight: 2, fillColor: '#7b2cbf', fillOpacity: 0.12 } : { color: '#d03b3b', weight: 3, dashArray: '6 4' }),
    pointToLayer: (f, ll) => (f.properties.lag === 'stamme'
      ? L.circleMarker(ll, { renderer: r, radius: 2, stroke: false, fillOpacity: 0.85, fillColor: STAMME_FARGE[f.properties.treslag] || '#555' })
      : L.circleMarker(ll, { renderer: r, radius: 7, color: '#fff', weight: 2, fillColor: '#2a78d6', fillOpacity: 1 })),
  }).addTo(kart);
  const b = stanfordLag.getBounds(); if (b.isValid()) kart.fitBounds(b, { maxZoom: 17, ...synligPadding(kart, 40) });
}
function settValgModus(paa, maal = null) {
  if (!paa && kartUtvalg && harEndringer(kartUtvalg)) { rullTilbake(kartUtvalg); endret({ kart: true }); }
  if (paa && utvalgVisning?.plukker()) utvalgVisning.settPlukk(false);
  if (paa && tiltaksutvalgVisning?.plukker()) tiltaksutvalgVisning.settPlukk(false);
  valgModus = paa; maalOppdrag = paa ? maal : null; if (!paa) valgteTiltak = new Set();
  kartUtvalg = paa ? nyttUtvalg({ type: maal?.type || ($('#tiltakFilterType').value ? oppdragstypeNokkel($('#tiltakFilterType').value) : null) }) : null;
  if (kartUtvalg) kartUtvalg.valgte = valgteTiltak;
  oppdaterStiler();
  const k = $('#velgTiltakBtn'); if (k) { k.setAttribute('aria-pressed', String(paa)); k.classList.toggle('aktiv', paa); }
  if (paa && maal) { $('#tiltakFilterStatus').value = 'planlagt'; $('#tiltakFilterType').value = maal.type in TILTAKSTYPER ? maal.type : ''; }
  tegnTiltak();
}
function valgteListe() {
  return [...valgteTiltak].map((id) => { for (const b of S.bestand) { const t = (b.tiltak || []).find((x) => x.id === id); if (t) return { bestand: b, tiltak: t }; } return null; }).filter(Boolean);
}
function tegnValgLinje() {
  const el = $('#valgLinje'); if (!el) return;
  el.hidden = !valgModus;
  if (!valgModus) { el.innerHTML = ''; return; }
  const v = valgteListe(); const typer = [...new Set(v.map((x) => x.tiltak.type))];
  const ku = kartUtvalg; const sum = ku?.type ? oppsummerUtvalg(S, ku, inn()) : null;
  const kartTyper = Object.keys(OPPDRAGSTYPER).filter((k) => kanLageTiltak(k) || utvalgKandidater(S, k).length);
  el.innerHTML = `<p class="hint valg-intro"><b>Slik lager du oppdrag:</b> kryss av tiltakene som skal gjøres samlet – eller velg type og trykk på bestandene i kartet. Trykk så <b>Lag oppdrag</b>. Ulike tiltakstyper blir egne oppdrag. Ett enkelt tiltak? Bruk «＋ Oppdrag» på tiltaket.</p><div class="valg-kart"><label>Velg i kartet <select data-valg-type ${maalOppdrag ? 'disabled' : ''}><option value="">Velg type …</option>${kartTyper.map((k) => `<option value="${k}" ${ku?.type === k ? 'selected' : ''}>${esc(OPPDRAGSTYPER[k].kort)}</option>`).join('')}</select></label>
    <button class="knapp liten" type="button" data-valg="tegn" ${ku?.type && kanLageTiltak(ku.type) ? '' : 'disabled'}>✎ Tegn flate</button><button class="knapp liten" type="button" data-valg="angre" ${ku?.logg.length ? '' : 'disabled'}>↶ Angre</button>
    <span class="hint">${ku?.type ? `Trykk på bestand i kartet for å velge eller ta ut. Stiplet = har planlagt tiltak.${sum?.tiltak ? ` ${fmt(sum.daa, 1)} daa${sum.kost ? ` · ca. ${fmt(Math.round(sum.kost / 100) * 100)} kr` : ''}` : ''}` : 'Velg type for å velge bestand i kartet eller tegne en flate.'}</span></div>
  <span><b>${v.length}</b> tiltak valgt${typer.length > 1 ? ` · ${typer.length} typer → ${typer.length} oppdrag` : typer.length ? ` · ${esc(TILTAKSTYPER[typer[0]]?.navn || typer[0])}` : ''}${maalOppdrag ? ` · legges i ${esc(maalOppdrag.nr)}` : ''}</span>
    <span class="knapperad" style="margin:0"><button class="knapp liten" type="button" data-valg="alle">Velg alle synlige</button><button class="knapp liten primar" type="button" data-valg="lag" ${v.length ? '' : 'disabled'}>${maalOppdrag ? `Legg til i ${esc(maalOppdrag.nr)}` : 'Lag oppdrag'}</button><button class="knapp liten" type="button" data-valg="avbryt">Avbryt</button></span>`;
}
function visTiltakVisning(navn) {
  $$('#tiltakVisning [data-tv]').forEach((b) => b.classList.toggle('aktiv', b.dataset.tv === navn));
  $('#oppdragPanel').hidden = navn !== 'oppdrag'; $('#tiltakPlanPanel').hidden = navn !== 'plan';
  const hk = $('#panelHjelp'); if (hk) hk.dataset.hjelp = navn === 'oppdrag' ? 'oppdrag' : 'tiltak';
  if (navn === 'oppdrag') oppdragVisning?.tegn(); else { oppdragVisning?.lukk(); oppdaterStiler(); }
}
// Trykk på bestand i kartet i velg-modus. Gir true når trykket er brukt.
function kartVelg(b) {
  if (!kartUtvalg?.type) { melding('Velg type i linjen over tiltakslisten for å velge bestand i kartet.'); visFane('tiltak'); return true; }
  const r = trykkBestand(S, kartUtvalg, b, { nyId, iAar: IAAR });
  melding(r.tekst);
  endret(); return true;
}
function settKartType(type) {
  if (!kartUtvalg) return;
  if (harEndringer(kartUtvalg) && kartUtvalg.type !== type) { rullTilbake(kartUtvalg); }
  kartUtvalg = nyttUtvalg({ type: type || null }); kartUtvalg.valgte = valgteTiltak;
  if (type && type in TILTAKSTYPER) { $('#tiltakFilterType').value = type; $('#tiltakFilterStatus').value = 'planlagt'; }
  endret({ kart: true });
}
// Tiltaksbøtta: tegn en flate over ett eller flere bestand (klippet mot eiendommen). Gir { geometri, PC } eller null.
async function tegnFlateOverEiendom(tittel) {
  const PC = await lastKlipping(); if (!PC) { melding('Geometribiblioteket kunne ikke lastes. Sjekk nettforbindelsen.'); return null; }
  const deler = S.bestand.filter((b) => b.geometri).map((b) => mpTilUtm(b.geometri));
  let omriss; try { omriss = S.eiendom?.grense ? mpTilUtm(S.eiendom.grense) : PC.union(...deler); } catch { omriss = deler.flat(); }
  if (erMobil()) settArk('lav');
  return new Promise((svar) => {
    const red = startFlateRedigering({
      L, kart, PC, bestand: { geometri: { type: 'MultiPolygon', coordinates: mpTilGeo(omriss) } }, tittel, plassering: 'full', omrade: 'eiendommen', startTegning: true, zoom: false,
      vedFerdig: ({ geometri }) => { kartKlikk = null; svar({ geometri, PC }); },
      vedAvbryt: () => { kartKlikk = null; svar(null); },
    });
    kartKlikk = (ll) => red.klikk(ll);
  });
}
// Tiltaksbøtta: tegn eller endre flaten til ett tiltak, klippet mot bestandet.
async function endreTiltaksflate(b, t) {
  const PC = await lastKlipping(); if (!PC) { melding('Geometribiblioteket kunne ikke lastes. Sjekk nettforbindelsen.'); return; }
  if (erMobil()) settArk('lav');
  await new Promise((svar) => {
    const red = startFlateRedigering({
      L, kart, PC, start: t.dekning || null, bestand: b, tittel: `${TILTAKSTYPER[t.type]?.navn || ''} i ${b.nr}`, plassering: 'full', startTegning: !t.dekning,
      vedFerdig: (r) => {
        kartKlikk = null; settTiltaksflate(t, r);
        endret({ kart: true }); tegnTiltaksflater(); melding(r.geometri && t.dekning ? `Flaten er ${fmt(t.arealDaa, 1)} daa av ${fmt(b.areal, 1)} daa.` : 'Tiltaket gjelder hele bestandet.'); svar();
      },
      vedAvbryt: () => { kartKlikk = null; svar(); },
    });
    kartKlikk = (ll) => red.klikk(ll);
  });
}
async function tegnUtvalgsflate() {
  const ku = kartUtvalg; if (!ku?.type) return;
  const PC = await lastKlipping(); if (!PC) { melding('Geometribiblioteket kunne ikke lastes. Sjekk nettforbindelsen.'); return; }
  const deler = S.bestand.filter((b) => b.geometri).map((b) => mpTilUtm(b.geometri));
  let omriss; try { omriss = S.eiendom?.grense ? mpTilUtm(S.eiendom.grense) : PC.union(...deler); } catch { omriss = deler.flat(); }
  if (erMobil()) settArk('lav');
  const ferdig = () => { kartKlikk = null; };
  const red = startFlateRedigering({
    L, kart, PC, bestand: { geometri: { type: 'MultiPolygon', coordinates: mpTilGeo(omriss) } }, tittel: `${OPPDRAGSTYPER[ku.type].kort} – oppdrag`, plassering: 'full', omrade: 'eiendommen', startTegning: true, zoom: false,
    vedFerdig: ({ geometri }) => {
      ferdig(); if (kartUtvalg !== ku || !geometri) return;
      const r = brukFlate(S, ku, fordelPaaBestand(mpTilUtm(geometri), S.bestand, PC), { nyId, iAar: IAAR });
      melding(r.tekst); endret({ kart: true }); tegnTiltaksflater();
    },
    vedAvbryt: ferdig,
  });
  kartKlikk = (ll) => red.klikk(ll);
}
function lagOppdragFraValg() {
  const v = valgteListe(); if (!v.length) return;
  if (kartUtvalg) bekreftUtvalg(kartUtvalg);
  if (maalOppdrag) {
    const n = leggTilOppdrag(S, maalOppdrag, v); const id = maalOppdrag.id;
    settValgModus(false); endret(); visTiltakVisning('oppdrag'); oppdragVisning?.apne(id);
    melding(`${n} tiltak lagt til i ${maalOppdrag?.nr || 'oppdraget'}.`); return;
  }
  const r = lagOppdrag(S, v, { nyId, iAar: IAAR });
  settValgModus(false); endret(); visTiltakVisning('oppdrag');
  if (r.oppdrag.length === 1) oppdragVisning?.apne(r.oppdrag[0].id);
  melding(`${r.oppdrag.length} oppdrag laget (${r.oppdrag.map((o) => o.nr).join(', ')})${r.hoppetOver.length ? `. ${r.hoppetOver.length} tiltak lå allerede i et aktivt oppdrag eller var utført.` : '.'}`);
}

// ---------------------------------------------------------------- framskriving
function sikreFramskriving() {
  if (!frResultat) frResultat = framskriv(S.bestand, Number($('#frPeriode').value), inn(), { folgPlan: $('#frFolgPlan').checked, startAar: IAAR });
  return frResultat;
}

function tegnFramskriving() {
  const periode = Number($('#frPeriode').value);
  $('#frAar').max = periode;
  if (Number($('#frAar').value) > periode) $('#frAar').value = periode;
  $('#frAarTekst').textContent = IAAR + Number($('#frAar').value);
  const { aarRader } = sikreFramskriving();
  const x = aarRader.map((r) => r.aar);
  linje($('#frVolum'), { x, serier: [{ navn: 'Stående volum', verdier: aarRader.map((r) => r.staaende), farge: css('--ts-l') }], enhet: 'm³', markerX: IAAR + Number($('#frAar').value) });
  linje($('#frAvv'), {
    x, serier: [
      { navn: 'Tilvekst', verdier: aarRader.map((r) => r.tilvekst), farge: css('--ts-g') },
      { navn: 'Avvirkning', verdier: aarRader.map((r) => r.avvirkning), farge: css('--ts-f') },
    ], enhet: 'm³',
  });
  const steg = periode <= 10 ? 1 : 5;
  const vis = aarRader.filter((_, i) => i % steg === 0 || i === aarRader.length - 1);
  // Summer avvirkning/inntekt for perioden fram til hver rad.
  let forrige = 0;
  const rader = vis.map((r) => {
    const i = aarRader.indexOf(r);
    const del = aarRader.slice(forrige === 0 && i === 0 ? 0 : forrige + 1, i + 1); forrige = i;
    return { ...r, sumAvv: del.reduce((s, x) => s + x.avvirkning, 0), sumNetto: del.reduce((s, x) => s + x.inntekt - x.kostnad, 0), sumCo2: del.reduce((s, x) => s + x.co2, 0) };
  });
  $('#frTabell').innerHTML = `<thead><tr><th>År</th><th class="tall">Stående m³</th><th class="tall">Tilvekst m³/år</th><th class="tall">Avvirket m³</th><th class="tall">Netto kr</th><th class="tall">CO₂ t</th></tr></thead>
    <tbody>${rader.map((r) => `<tr><td>${r.aar}</td><td class="tall">${fmt(r.staaende)}</td><td class="tall">${fmt(r.tilvekst)}</td><td class="tall">${fmt(r.sumAvv)}</td><td class="tall">${fmt(r.sumNetto)}</td><td class="tall">${fmt(r.sumCo2)}</td></tr>`).join('')}</tbody>`;
  if ($('#fargeEtter').value === 'framskrevet') oppdaterStiler();
}

// ---------------------------------------------------------------- felt (GPS + registreringer)
let gpsWatch = null; let sistePos = null;
function startGps() {
  if (!navigator.geolocation) { melding('Enheten støtter ikke GPS i nettleseren.'); return; }
  if (gpsWatch !== null) { navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; $('#gpsBtn').textContent = 'Start GPS'; $('#gpsStatus').textContent = 'GPS er av.'; return; }
  $('#gpsBtn').textContent = 'Stopp GPS';
  $('#gpsStatus').textContent = 'Venter på posisjon …';
  let forste = true;
  gpsWatch = navigator.geolocation.watchPosition((p) => {
    const ll = [p.coords.latitude, p.coords.longitude];
    sistePos = { lat: ll[0], lon: ll[1], noyaktighet: p.coords.accuracy };
    if (!gpsMarkor) {
      gpsMarkor = L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: '#2a78d6', fillOpacity: 1 }).addTo(kart);
      gpsSirkel = L.circle(ll, { radius: p.coords.accuracy, color: '#2a78d6', weight: 1, fillOpacity: 0.08 }).addTo(kart);
    } else { gpsMarkor.setLatLng(ll); gpsSirkel.setLatLng(ll).setRadius(p.coords.accuracy); }
    if (forste) { kart.setView(ll, Math.max(kart.getZoom(), 15)); forste = false; }
    $('#gpsStatus').textContent = `Posisjon ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)} (±${Math.round(p.coords.accuracy)} m)`;
    const b = S.bestand.find((x) => punktIGeometri([ll[1], ll[0]], x.geometri));
    $('#gpsBestand').innerHTML = b ? `<p>Du står i <b>bestand ${esc(b.nr)}</b>: ${TRESLAG[b.treslag] || ''} ${b.bonitet ? `bonitet ${b.bonitet}` : ''}, HK ${hkTekst(b, { inn: inn(), hk: hk(b) }) || '?'}, ${b.alder ?? '?'} år, ${fmt(startTilstand(b).volumDaa, 1)} m³/daa. <a href="#" data-vis="${b.id}">Åpne</a></p>` : '<p class="hint">Du er utenfor registrerte bestand.</p>';
  }, (err) => { $('#gpsStatus').textContent = `GPS-feil: ${err.message}`; }, { enableHighAccuracy: true, maximumAge: 5000 });
}

function skalerBilde(fil, maks = 1280) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, maks / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(fil);
  });
}

async function lagreRegistrering(e) {
  e.preventDefault();
  const d = new FormData(e.target);
  const pos = sistePos ? [sistePos.lat, sistePos.lon] : valgtPunkt ? [valgtPunkt.getLatLng().lat, valgtPunkt.getLatLng().lng] : null;
  if (!pos) { melding('Mangler posisjon: slå på GPS eller klikk i kartet.'); return; }
  const fil = d.get('bilde');
  let bilde = null;
  if (fil && fil.size) { try { bilde = await skalerBilde(fil); } catch { melding('Kunne ikke lese bildet.'); } }
  const b = S.bestand.find((x) => punktIGeometri([pos[1], pos[0]], x.geometri));
  const relaskop = d.get('kategori') === RK.KATEGORI ? (RKUI.lesHoyde($('#regRelaskop'), rkMaaling), JSON.parse(JSON.stringify(rkMaaling))) : null;
  if (relaskop && !RK.beregn(relaskop).antall) { melding('Tell minst ett tre før du lagrer målingen.'); return; }
  if (relaskop && !(Number(relaskop.hoyde) > 0) && !confirm('Uten høyde kan ikke volumet regnes ut, og bestandet kan ikke oppdateres. Lagre bare grunnflaten likevel?')) { $('#regRelaskop [data-rk-hoyde]')?.focus(); return; }
  const tekst = relaskop ? [RKUI.tekstFor(relaskop, b), d.get('tekst')].filter(Boolean).join(' · ') : d.get('tekst');
  S.registreringer.unshift({ id: nyId('r'), dato: new Date().toISOString(), kategori: d.get('kategori'), tekst, ...(relaskop ? { relaskop } : {}), lat: pos[0], lon: pos[1], bestandId: b?.id || null, bilde });
  e.target.reset(); visRelaskopSkjema();
  endret({ kart: false }); tegnRegistreringer();
  if (relaskop && b && RK.forslag(S, b)) { aapneRelaskopForslag(b); return; }
  melding(relaskop && !(Number(relaskop.hoyde) > 0) ? 'Målingen er lagret uten høyde – registrer høyde for å få nytt volum på bestandet.' : relaskop && !b ? 'Målingen er lagret, men posisjonen er utenfor bestandene.' : 'Registrering lagret.');
}
// 📐 Relaskopmåling i registreringsskjemaet (js/relaskop-ui.js)
let rkMaaling = RKUI.nyMaaling();
function rkBestand() { const pos = sistePos ? [sistePos.lat, sistePos.lon] : valgtPunkt ? [valgtPunkt.getLatLng().lat, valgtPunkt.getLatLng().lng] : null; return pos ? S.bestand.find((x) => punktIGeometri([pos[1], pos[0]], x.geometri)) : null; }
function visRelaskopSkjema() {
  const el = $('#regRelaskop'); if (!el) return;
  const paa = $('#regSkjema [name="kategori"]')?.value === RK.KATEGORI;
  el.hidden = !paa; if (!paa) { el.innerHTML = ''; rkMaaling = RKUI.nyMaaling(); return; }
  if (!el.innerHTML) el.innerHTML = RKUI.skjemaHtml(rkMaaling, rkBestand());
}
// Spør om bestandet skal oppdateres ut fra relaskopmålingene.
function aapneRelaskopForslag(b) {
  const f = RK.forslag(S, b); if (!f) return;
  const d = document.createElement('dialog'); d.className = 'dialog rk-dialog';
  d.innerHTML = `<h3>📐 Relaskopmåling – bestand ${esc(b.nr)}</h3>${RKUI.forslagHtml(f, b)}`;
  document.body.append(d);
  d.addEventListener('click', (e) => {
    const h = e.target.closest('[data-rk]')?.dataset.rk; if (!h) return;
    if (h === 'oppdater') { const ny = RK.oppdaterBestand(S, b, RKUI.lesValg(d)); endret({ kart: true }); melding(`Bestand ${b.nr} er oppdatert: ${fmt(ny.sm.volumDaa, 1)} m³/daa.`); }
    d.close();
  });
  d.addEventListener('close', () => { d.remove(); if (valgtId === b.id) visDetalj(); });
  d.showModal();
}

function tegnRegistreringer() {
  regLag.clearLayers();
  for (const r of S.registreringer) {
    L.circleMarker([r.lat, r.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#e34948', fillOpacity: 1 })
      .bindPopup(`<b>${esc(r.kategori)}</b><br>${esc(r.tekst)}<br><small>${new Date(r.dato).toLocaleString('nb-NO')}</small>${r.bilde ? `<br><img src="${r.bilde}" style="max-width:200px;border-radius:6px;margin-top:4px">` : ''}`)
      .addTo(regLag);
  }
  $('#regListe').innerHTML = S.registreringer.map((r) => {
    const b = r.bestandId ? finnBestand(r.bestandId) : null;
    return `<div class="reg" data-id="${r.id}">
      ${r.bilde ? `<img src="${r.bilde}" alt="">` : '<div class="ingen-bilde">📍</div>'}
      <div><b>${esc(r.kategori)}</b>${b ? ` · bestand ${esc(b.nr)}` : ''}<div>${esc(r.tekst)}</div><div class="hint">${new Date(r.dato).toLocaleString('nb-NO')}</div></div>
      <div style="display:flex;flex-direction:column;gap:4px"><button class="knapp liten" data-reg="vis" type="button">Vis</button><button class="knapp liten fare" data-reg="slett" type="button">Slett</button></div>
    </div>`;
  }).join('') || '<div class="tom">Ingen registreringer ennå.</div>';
}

// ---------------------------------------------------------------- import / eksport
async function importerFiler(filer, tvingModus = null) {
  // HPR-filer (hogstmaskin, StanForD 2010) går til sammenligningen med SR16.
  const hpr = filer.filter((f) => /\.hprz?$/i.test(f.name));
  if (hpr.length && hprVisning) { hprVisning.lesFiler(await Promise.all(hpr.map(async (f) => ({ navn: f.name, data: new Uint8Array(await f.arrayBuffer()) })))); filer = filer.filter((f) => !hpr.includes(f)); if (!filer.length) return; }
  // GPX, KML og KMZ blir egne kartlag (📌), ikke bestand.
  const egne = filer.filter((f) => ER_EGET_LAG.test(f.name));
  if (egne.length && egneLagVisning) { await egneLagVisning.importer(egne); $('#impResultat').innerHTML = `<div class="hint">📌 ${egne.length} ${egne.length === 1 ? 'fil' : 'filer'} lagt inn som egne kartlag – se «Egne kartlag» under.</div>`; filer = filer.filter((f) => !egne.includes(f)); if (!filer.length) return; }
  const ut = [];
  let samlet = S.bestand;
  for (const fil of filer) {
    try {
      const r = await lesFil(fil, $('#impKoord').value, IAAR);
      // Data fra et tidligere år skrives fram til i år. Takståret kommer fra filen, ellers fra feltet i skjemaet.
      const oppgitt = Number($('#impAar')?.value) || null;
      if (oppgitt && oppgitt >= 1950 && oppgitt < IAAR) for (const b of r.bestand) if (Number(b.takstAar) >= IAAR) b.takstAar = oppgitt;
      const fr = framskrivListe(r.bestand, IAAR, { kilde: 'importert fil' });
      const modus = ut.length ? 'flett' : (tvingModus || $('#impModus').value);
      const res = slaaSammen(samlet, r.bestand, modus);
      samlet = res.liste;
      ut.push(`<div>✅ <b>${esc(fil.name)}</b>: ${r.bestand.length} bestand lest${r.koordsys ? ` (${r.koordsys})` : ''} – ${res.lagtTil} nye, ${res.oppdatert} oppdatert${r.hoppetOver ? `, ${r.hoppetOver} objekter uten flate hoppet over` : ''}.</div>`);
      if (r.eiendomsgrense) {
        S.eiendom.grense = r.eiendomsgrense;
        const m = r.metadata;
        if (m?.eiendom && !S.eiendom.gnrbnr) S.eiendom.gnrbnr = m.eiendom.split(' ').pop();
        if (m?.merk) ut.push(`<div class="hint">ℹ️ ${esc(m.merk)}</div>`);
        tegnEiendom();
      }
      if (fr.antall) ut.push(`<div class="framskrevet-info">📈 ${esc(framskrivTekst(fr))}</div>`);
      else if (r.bestand.length && !oppgitt && r.bestand.every((b) => Number(b.takstAar) >= IAAR)) ut.push(`<div class="hint">ℹ️ Filen har ikke takstår, så dataene er regnet som årets. Er de eldre, fyll inn «Dataene gjelder år» og importer på nytt – da skrives alder og volum fram til ${IAAR}.</div>`);
      for (const a of (r.advarsler || []).slice(0, 5)) ut.push(`<div class="hint">⚠️ ${esc(a)}</div>`);
    } catch (e) {
      ut.push(`<div>❌ <b>${esc(fil.name)}</b>: ${esc(e.message)}</div>`);
    }
  }
  if (samlet !== S.bestand) { merkNyPlan(); setTimeout(() => S.satAvvikVenter && sjekkNyPlan(), 1500); setTimeout(sikreArtsfunn, 4000); }
  S.bestand = samlet;
  $('#impResultat').innerHTML = ut.join('');
  endret({ kart: true, zoom: true });
}

function bestandTilFeature(b, koordsys = 'WGS84') {
  const s = startTilstand(b);
  return {
    type: 'Feature',
    geometry: b.geometri ? fraWgs84(b.geometri, koordsys) : null,
    properties: {
      BESTANDNR: b.nr, TEIG: b.teig || null, AREAL_DAA: b.areal, TRESLAG: b.treslag, BONITET: b.bonitet, HOGSTKLASSE: hk(b),
      ...(b.tetthetsklasse && hk(b) ? { TETTHETSKLASSE: b.tetthetsklasse, SP_HKL: hk(b) * 10 + (b.tetthetsklasse === 'a' ? 1 : 2) } : {}),
      ...(b.ungskog ? { TREANTALL_FOR_REGULERING: b.ungskog.treantallFor ?? null, TREANTALL_ETTER_REGULERING: b.ungskog.treantallEtter ?? null, HOYDE_BAR: b.ungskog.hoydeBar ?? null, HOYDE_LAUV: b.ungskog.hoydeLauv ?? null } : {}),
      ALDER: b.alder ?? null, VOLUM_DAA: b.volumDaa ?? runde(s.volumDaa, 1), VOLUM_M3: runde(s.volumDaa * (b.areal || 0), 0), TAKSTAAR: b.takstAar ?? null,
      TREANTALL: b.treantall ?? null, MIDDELHOYDE: b.hoyde ?? null, MILJOFIGUR: b.miljo ? 'Ja' : null, VEGETASJONSTYPE: vegTekst(b.vegetasjon) || null, MERKNAD: b.merknad || null,
      TILTAK: (b.tiltak || []).filter((t) => t.status !== 'utfort').map((t) => `${TILTAKSTYPER[t.type]?.navn || t.type} ${t.aar}`).join('; ') || null,
      ...b.ekstra,
    },
  };
}

function csvRad(verdier) { return verdier.map((v) => { const s = v === null || v === undefined ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';'); }

function eksporter(type) {
  if (type === 'arcgis') return arcgisVisning?.lastNedShape();
  if (type === 'backup') return lastNed(filnavn('json'), JSON.stringify({ ...S, eksportert: new Date().toISOString() }), 'application/json');
  if (type === 'geojson') return lastNed(filnavn('geojson'), JSON.stringify({ type: 'FeatureCollection', features: S.bestand.filter((b) => b.geometri).map((b) => bestandTilFeature(b)) }), 'application/geo+json');
  if (type === 'sosi32' || type === 'sosi33') {
    const ks = type === 'sosi32' ? 'UTM32' : 'UTM33';
    return lastNed(filnavn('sos'), lagSosi(S.bestand.filter((b) => b.geometri).map((b) => bestandTilFeature(b, ks)), ks), 'text/plain');
  }
  if (type === 'csv') {
    const f = S.bestand.map((b) => bestandTilFeature(b).properties);
    const kol = ['BESTANDNR', 'TEIG', 'AREAL_DAA', 'TRESLAG', 'BONITET', 'HOGSTKLASSE', 'ALDER', 'VOLUM_DAA', 'VOLUM_M3', 'TREANTALL', 'MIDDELHOYDE', 'MILJOFIGUR', 'VEGETASJONSTYPE', 'TILTAK', 'MERKNAD'];
    return lastNed(filnavn('csv'), `﻿${[kol.join(';'), ...f.map((p) => csvRad(kol.map((k) => p[k])))].join('\n')}`, 'text/csv');
  }
  if (type === 'tiltakcsv') {
    const kol = ['År', 'Bestand', 'Tiltak', 'Status', 'Prioritet', 'Areal daa', 'Volum m3', 'Netto kr', 'Skogfond kr', 'Kommentar'];
    const rader = alleTiltak().sort((a, b) => a.aar - b.aar).map((t) => { const o = tiltakOkonomi(t); return csvRad([t.aar, t.bestand.nr, TILTAKSTYPER[t.type]?.navn, t.status, t.prioritet, t.arealDaa ?? t.bestand.areal, runde(o.m3), runde(o.netto), runde(o.skogfond), t.kommentar]); });
    return lastNed(filnavn('tiltak.csv'), `﻿${[kol.join(';'), ...rader].join('\n')}`, 'text/csv');
  }
  if (type === 'rapport') return skrivRapport();
}

function pefcRapport() {
  if (!pefcVisning) return '';
  const { funn, status, P } = pefcVisning.rapport();
  const navn = { avvik: 'Avvik', varsel: 'Må følges opp', ok: 'Ivaretatt', 'ikke-relevant': 'Ikke relevant', 'ikke-vurdert': 'Ikke vurdert' };
  const aktuelle = funn.filter((f) => f.nivaa === 'avvik' || f.nivaa === 'varsel');
  return `<h2>PEFC – Norsk PEFC Skogstandard (PEFC N 02:2022)</h2>
    <table><tr><th>Nr</th><th>Kravpunkt</th><th>Status</th><th>Dokumentasjon</th></tr>
    ${KRAVPUNKTER.map((k) => `<tr><td>${k.nr}</td><td>${esc(k.tittel)}</td><td>${navn[status[k.nr].status]}</td><td>${esc(P.kravstatus?.[k.nr]?.notat || '')}</td></tr>`).join('')}</table>
    ${aktuelle.length ? `<h3>Avvik og oppfølging</h3><table><tr><th>Krav</th><th>Funn</th><th>Beskrivelse</th></tr>${aktuelle.map((f) => `<tr><td>K${f.krav}</td><td>${esc(f.tittel)}</td><td>${esc(f.tekst)}</td></tr>`).join('')}</table>` : ''}`;
}

function verdiRapport() {
  if (!S.bestand.length) return '';
  const v = { ...STANDARD_VERDI, ...S.verdi };
  const r = verdiberegning(S, v, { iAar: IAAR, utenProduksjonIder: utenProduksjon(S) });
  const m = (x) => `${fmt(x / 1e6, 2)} mill kr`;
  return `<h2>Verdiberegning</h2><table>
    <tr><td>Eiendomsverdi (${fmt(v.rente, 1)} % rente)</td><td class="tall">${m(r.eiendom)}</td></tr>
    <tr><td>Skogverdi (forventningsverdi)</td><td class="tall">${m(r.skog)}</td></tr>
    <tr><td>Slaktverdi, alt stående volum</td><td class="tall">${m(r.slakt)}</td></tr>
    <tr><td>Slaktverdi, hogstklasse V</td><td class="tall">${m(r.hogstmodenSlakt)}</td></tr>
    <tr><td>Jordverdi</td><td class="tall">${m(r.jord)}</td></tr>
    <tr><td>Nåverdi av tiltaksplanen, ${v.horisont} år</td><td class="tall">${m(r.plan)}</td></tr></table>
    <p>Tømmerpriser: gran ${fmt(S.innstillinger.pris.G)}, furu ${fmt(S.innstillinger.pris.F)}, lauv ${fmt(S.innstillinger.pris.L)} kr/m³${v.ssb ? ` (SSB ${v.ssb.aar})` : ''}. Reelle verdier før skatt – et beregnet estimat, ikke en takst.</p>`;
}

// ---------------------------------------------------------------- rapporter
const RAPPORT_IKON = { hovedtall: '◔', bestandsliste: '☰', hogstprognose: '↗', pefc: '◈', landskapsplan: '⛰', landskapsplanOffentlig: '⛰' };
let rapportAar = 30; let aapenRapport = null;
function rapportKontekst() {
  return {
    iAar: IAAR, aar: rapportAar,
    pefc: pefcVisning?.rapport() || null,
    verdi: S.bestand.length ? verdiberegning(S, { ...STANDARD_VERDI, ...S.verdi }, { iAar: IAAR, utenProduksjonIder: utenProduksjon(S) }) : null,
  };
}
function tegnRapportKort() {
  $('#rapportKort').innerHTML = Object.entries(RAPPORTER).map(([k, r]) => `<div class="kort">
    <h3><span class="ikon-r">${RAPPORT_IKON[k]}</span>${esc(r.navn)}</h3>
    <p class="hint" style="margin:0">${esc(r.beskrivelse)}</p>
    ${k === 'hogstprognose' ? `<label>Periode <select id="rapportAar">${[10, 20, 30].map((a) => `<option value="${a}" ${a === rapportAar ? 'selected' : ''}>${a} år</option>`).join('')}</select></label>` : ''}
    <div class="knapperad"><button type="button" class="knapp primar" data-rapport="${k}" data-r-handling="vis">Vis rapport</button><button type="button" class="knapp" data-rapport="${k}" data-r-handling="pdf">Skriv ut / PDF</button><button type="button" class="knapp" data-rapport="${k}" data-r-handling="csv">CSV</button></div>
  </div>`).join('');
}
function visRapport(type, { skrivUt = false } = {}) {
  if (!S.bestand.length) { melding('Planen har ingen bestand ennå.'); return; }
  aapenRapport = type;
  $('#rapportVelg').hidden = false;
  const v = $('#rapportVisning');
  $('#rapportVelg').innerHTML = [...Object.entries(RAPPORTER).map(([k, r]) => [k, r.navn]), ['alle', 'Alle rapporter']].map(([k, n]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(n)}</option>`).join('');
  $('#rapportTittel').textContent = S.eiendom.navn || 'Rapport';
  $('#rapportCsv').hidden = type === 'alle';
  const ramme = $('#rapportRamme');
  ramme.onload = () => { if (skrivUt) setTimeout(() => ramme.contentWindow.print(), 400); skrivUt = false; };
  ramme.srcdoc = lagRapport(type, S, rapportKontekst());
  v.hidden = false;
}
// Ferdig HTML-rapport fra en annen modul (f.eks. kommunens landskapsplanliste), med egen CSV.
function visRapportHtml(html, { tittel = 'Rapport', csv = null, skrivUt = false } = {}) {
  aapenRapport = { egen: true, csv };
  $('#rapportVelg').hidden = true;
  $('#rapportTittel').textContent = tittel;
  $('#rapportCsv').hidden = !csv;
  const ramme = $('#rapportRamme');
  ramme.onload = () => { if (skrivUt) setTimeout(() => ramme.contentWindow.print(), 400); skrivUt = false; };
  ramme.srcdoc = html;
  $('#rapportVisning').hidden = false;
}
function lastNedRapportCsv(type) { lastNed(filnavn(`${type}.csv`), lagRapportCsv(type, S, rapportKontekst()), 'text/csv'); }

function skrivRapport() {
  const s = sammendrag(S.bestand, inn());
  const e = S.eiendom;
  const tiltak = alleTiltak().filter((t) => t.status !== 'utfort').sort((a, b) => a.aar - b.aar);
  $('#rapport').innerHTML = `
    <h1>Skogbruksplan – ${esc(e.navn || 'eiendom')}</h1>
    <div>${esc(e.eier)} ${e.kommune ? `· ${esc(e.kommune)} kommune` : ''} ${e.gnrbnr ? `· gnr/bnr ${esc(e.gnrbnr)}` : ''} · takstår ${esc(e.takstAar)} · utskrevet ${new Date().toLocaleDateString('nb-NO')}</div>
    <h2>Sammendrag</h2>
    <table><tr><td>Produktivt areal</td><td class="tall">${fmt(s.areal)} daa</td><td>Stående volum</td><td class="tall">${fmt(s.volum)} m³</td></tr>
    <tr><td>Tilvekst</td><td class="tall">${fmt(s.tilvekst)} m³/år</td><td>Rotnetto hogstmoden skog</td><td class="tall">${fmt(s.verdiHogstmoden)} kr</td></tr></table>
    <h2>Areal per hogstklasse (daa)</h2>
    <table><tr><th>HK</th>${Object.values(TRESLAG).map((t) => `<th class="tall">${t}</th>`).join('')}<th class="tall">Sum</th></tr>
    ${HOGSTKLASSER.map((h) => `<tr><td>${HK_NAVN[h]}</td>${Object.keys(TRESLAG).map((k) => `<td class="tall">${fmt(s.perHk[h][k], 1)}</td>`).join('')}<td class="tall">${fmt(Object.values(s.perHk[h]).reduce((a, b) => a + b, 0), 1)}</td></tr>`).join('')}</table>
    <h2>Tiltaksplan</h2>
    <table><tr><th>År</th><th>Bestand</th><th>Tiltak</th><th class="tall">Daa</th><th class="tall">m³</th><th class="tall">Netto kr</th><th>Merknad</th></tr>
    ${tiltak.map((t) => { const o = tiltakOkonomi(t); return `<tr><td>${t.aar}</td><td>${esc(t.bestand.nr)}</td><td>${esc(TILTAKSTYPER[t.type]?.navn)}</td><td class="tall">${fmt(t.arealDaa ?? t.bestand.areal, 1)}</td><td class="tall">${o.m3 ? fmt(o.m3) : ''}</td><td class="tall">${fmt(o.netto)}</td><td>${esc(t.kommentar)}</td></tr>`; }).join('')}</table>
    <h2>Bestandsliste</h2>
    <table><tr><th>Nr</th><th class="tall">Daa</th><th>Treslag</th><th class="tall">Bon</th><th>HK</th><th class="tall">Alder</th><th class="tall">m³/daa</th><th class="tall">m³</th><th>Merknad</th></tr>
    ${[...S.bestand].sort((a, b) => sortNr(a.nr, b.nr)).map((b) => { const st = startTilstand(b); return `<tr><td>${esc(b.nr)}</td><td class="tall">${fmt(b.areal, 1)}</td><td>${TRESLAG[b.treslag] || ''}</td><td class="tall">${b.bonitet ?? ''}</td><td>${HK_ROMERTALL[hk(b)] || ''}</td><td class="tall">${b.alder ?? ''}</td><td class="tall">${fmt(st.volumDaa, 1)}</td><td class="tall">${fmt(st.volumDaa * (b.areal || 0))}</td><td>${esc(b.merknad)}</td></tr>`; }).join('')}</table>
    ${(S.veier?.veier || []).length ? `<h2>Veier</h2><table><tr><th>Vei</th><th>Klasse</th><th>Status</th><th class="tall">Lengde m</th><th>Tilstand</th><th>Eiere</th></tr>
    ${S.veier.veier.map((v) => `<tr><td>${esc(v.navn)}</td><td>${esc(VEIKLASSER_NAVN(v.klasse))}</td><td>${esc(v.status)}</td><td class="tall">${fmt(v.lengde)}</td><td>${esc(v.tilstand || '')}</td><td>${esc((v.eiere || []).map((x) => `${x.navn} ${x.andel} %`).join(', '))}</td></tr>`).join('')}</table>
    ${(S.veier.vedlikehold || []).filter((l) => l.status === 'planlagt').length ? `<h3>Planlagt veivedlikehold</h3><table><tr><th>År</th><th>Vei</th><th>Tiltak</th><th class="tall">Kostnad kr</th></tr>${S.veier.vedlikehold.filter((l) => l.status === 'planlagt').sort((a, b) => a.aar - b.aar).map((l) => `<tr><td>${l.aar}</td><td>${esc(S.veier.veier.find((v) => v.id === l.veiId)?.navn)}</td><td>${esc(VEDLIKEHOLD_NAVN(l.type))}</td><td class="tall">${fmt(l.kostnad)}</td></tr>`).join('')}</table>` : ''}` : ''}
    ${verdiRapport()}
    ${pefcRapport()}
    <p style="font-size:9pt;color:#555">Volum- og verdiberegninger er forenklede estimater basert på registrerte data og innstilte priser.</p>`;
  window.print();
}

async function lastNedOfflineKart() {
  const bb = bbox(S.bestand.map((b) => b.geometri));
  if (!bb) { melding('Ingen bestand med kart å laste ned for.'); return; }
  if (!('caches' in window)) { melding('Nettleseren støtter ikke offline-lagring.'); return; }
  const urler = flisUrler(bb);
  if (urler.length > 6000 && !confirm(`Dette er ${urler.length} kartfliser. Fortsette?`)) return;
  const cache = await caches.open(FLIS_CACHE);
  let ferdig = 0; let feil = 0;
  const status = $('#offlineStatus');
  const arbeider = async () => {
    while (urler.length) {
      const u = urler.pop();
      try {
        if (!(await cache.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await cache.put(u, r); else feil++; }
      } catch { feil++; }
      ferdig++;
      if (ferdig % 25 === 0) status.textContent = `${ferdig} fliser lastet …`;
    }
  };
  status.textContent = 'Starter …';
  await Promise.all(Array.from({ length: 6 }, arbeider));
  status.textContent = `Ferdig: ${ferdig - feil} fliser lagret${feil ? `, ${feil} feilet` : ''}. Topografisk kart virker nå offline for eiendommen (zoom 10–17).`;
}

// ---------------------------------------------------------------- innstillinger og eiendom
function tegnInnstillinger() {
  const i = inn();
  const felt = (navn, etikett, verdi, steg = 1) => `<label>${etikett}<input type="number" step="${steg}" data-sti="${navn}" value="${verdi}"></label>`;
  $('#innstSkjema').innerHTML = [
    ...Object.entries(TRESLAG).map(([k, v]) => felt(`pris.${k}`, `Tømmerpris ${v.toLowerCase()} (kr/m³)`, i.pris[k])),
    ...Object.entries(TRESLAG).map(([k, v]) => felt(`drift.${k}`, `Driftskostnad ${v.toLowerCase()} (kr/m³)`, i.drift[k])),
    felt('driftTynning', 'Driftskostnad tynning (kr/m³)', i.driftTynning),
    felt('tynningUttak', 'Uttak i tynning (andel)', i.tynningUttak, 0.05),
    felt('skogfondProsent', 'Skogfond (% av brutto, 4–40)', i.skogfondProsent),
    felt('co2PerM3', 'CO₂ per m³ tilvekst (tonn)', i.co2PerM3, 0.1),
    felt('hogstFordelingAar', 'Spre foreslått hogst over (år)', i.hogstFordelingAar ?? 10),
    ...Object.entries(i.kostPerDaa).map(([k, v]) => felt(`kostPerDaa.${k}`, `${TILTAKSTYPER[k]?.navn || k} (kr/daa)`, v)),
  ].join('');
  $('#hogstalderTabell').innerHTML = `<table class="tabell"><thead><tr><th>Bonitet</th>${Object.values(TRESLAG).map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>
    ${BONITETER.map((bo) => `<tr><td>${bo}</td>${Object.keys(TRESLAG).map((k) => `<td><input type="number" data-sti="hogstalder.${k}.${bo}" value="${i.hogstalder[k][bo]}" style="width:70px"></td>`).join('')}</tr>`).join('')}
    </tbody></table><p class="hint">Standardverdier fra Norsk PEFC Skogstandard: vanlig omløpstid for gran og furu, nedre aldersgrense for lauv. Ikke sett lavere enn PEFCs nedre aldersgrense (45–95 år etter bonitet).</p>`;
}
function settSti(obj, sti, verdi) {
  const deler = sti.split('.'); let o = obj;
  for (const d of deler.slice(0, -1)) o = o[d];
  o[deler.at(-1)] = verdi;
}

function tegnEiendom() {
  brukDrift();
  const f = $('#eiendomSkjema');
  for (const [k, v] of Object.entries(S.eiendom)) if (f.elements[k]) f.elements[k].value = v ?? '';
  $('#eiendomNavn').textContent = S.eiendom.navn || 'SkogIQ.ai';
  $('#kommandoHint').textContent = S.eiendom.navn ? `Søk i ${S.eiendom.navn}, planer, kommuner …` : 'Søk bestand, planer, kommuner eller handlinger';
  document.title = S.eiendom.navn ? `${S.eiendom.navn} · SkogIQ.ai` : 'SkogIQ.ai';
}

// ---------------------------------------------------------------- oppdatering
function endret({ kart: kartEndret = false, zoom = false, bare = null } = {}) {
  // Bare oppdragsdata (felt, sjekkliste, utfører): lagre uten å tegne resten av appen på nytt.
  if (bare === 'oppdrag') { lagreSnart(); if (!$('#fane-eudr').hidden) eudrVisning?.tegn(); return; }
  if (bare === 'arcgis') { lagreSnart(); return; }
  frResultat = null;
  if (maaLagePlan && (harInnhold(S) || S.eiendom?.grense)) settMaaLagePlan(false);
  for (const b of S.bestand) for (const t of b.tiltak || []) if (!t.id) t.id = nyId('t'); // eldre importerte tiltak uten id
  lagreSnart();
  arcgisVisning?.vedEndring(); if (!$('#fane-data')?.hidden) arcgisVisning?.tegn();
  if (kartEndret) { tegnBestandKart(zoom); tegnKantsone(); if (saAapen && !SA.ventende(S).some((f) => f.id === saAapen) && saAapen !== '__ferdig') saAapen = null; tegnSatAvvik(); if (S.eiendom?.grense && !S.kantsone?.bred) setTimeout(() => sikreKantsone(), 0); veiVisning?.oppdater(); pefcVisning?.oppdater(); skogbrandVisning?.oppdater(); skifteplanVisning?.oppdater(); egneLagVisning?.oppdater(); sokVisning?.tegn(); if (!$('#fane-veier').hidden) transportVisning?.oppdater(); } else oppdaterStiler();
  tegnOversikt();
  tegnBestandTabell();
  tegnTiltak();
  if (!$('#oppdragPanel').hidden && !document.activeElement?.closest?.('#oppdragPanel')) oppdragVisning?.tegn();
  kslVisning?.oppdater();
  karbonVisning?.oppdater();
  if (!$('#fane-framskriving').hidden) tegnFramskriving();
  if (!$('#fane-verdi').hidden && !document.activeElement?.closest?.('#fane-verdi')) { verdiVisning?.tegn(); takstVisning?.tegn(); }
  if (valgtId && !finnBestand(valgtId)) { valgtId = null; visDetalj(); }
}

async function lastDemo() {
  window.dispatchEvent(new Event('skogiq-plan-apnet'));
  const d = lagDemo(IAAR);
  await nyArbeidsplan({ ...d.eiendom });
  S.bestand = d.bestand;
  merkNyPlan();
  valgtId = null; forslag = [];
  tegnEiendom(); tegnRegistreringer();
  endret({ kart: true, zoom: true });
  melding('Demo-eiendom lastet. Prøv «Foreslå tiltak» og Framskriving!');
  setTimeout(() => S.satAvvikVenter && sjekkNyPlan(), 2500);
}

// ---------------------------------------------------------------- planer: generering og bytte mellom planer
let kommuner = null;
let genererer = false;

async function lastKommuner() {
  if (kommuner?.length) return kommuner;
  try {
    kommuner = await hentKommuner();
    $('#kommuneListe').innerHTML = kommuner.map((k) => `<option value="${esc(k.navn)} (${k.nr})"></option>`).join('');
  } catch { kommuner = []; } // uten listen kan man fortsatt skrive kommunenummeret
  return kommuner;
}

// Lagrer planen som er åpen (slik at ingenting går tapt) og starter en tom plan med ny id.
async function nyArbeidsplan(eiendom) {
  await lagreAktivPlan();
  S = { versjon: 1, planId: nyId('p'), eiendom: { navn: '', kommune: '', gnrbnr: '', eier: '', takstAar: IAAR, grense: null, ...eiendom }, bestand: [], registreringer: [], innstillinger: S.innstillinger };
  valgtId = null; forslag = []; avsluttGrenseRedigering();
}

async function lagreAktivPlan() {
  clearTimeout(lagreTimer);
  if (!S.bestand.length && !S.registreringer.length) return;
  if (!S.planId) S.planId = nyId('p');
  await lagrePlan(S);
}

// Dødvedkartet fra PathFinder (2.91.0) er fjernet fordi det ga feil bilde: gamle tall i planen slettes.
function fjernDodved() { delete S.dodved; for (const b of S.bestand || []) delete b.dodved; }

// Planer som åpnes et senere år enn de ble taksert: alder og volum skrives frem til i år (én gang, lagres).
function framskrivPlanTilIAar() {
  let n = 0; let aar = 0;
  const f = framskrivListe(S.bestand, IAAR, { kilde: 'planen' }); n = f.antall; aar = f.antall ? IAAR - f.fra : 0;
  if (n) { if (S.eiendom) S.eiendom.takstAar = IAAR; S.metadata = { ...(S.metadata || {}), framskrevet: f }; lagreSnart(); setTimeout(() => melding(`📈 Planen er oppdatert til ${IAAR}. Alder og volum i ${n} bestand er skrevet fram ${aar} år med vekstmodellen. Hvert bestand har en merknad om dette.`, 8000), 400); }
}
// Eldre genererte planer kunne ha «Mulig hogd» på glissen skog med mange trær over 5 cm – rett alder og merknad.
function rettHogdIPlan() {
  const n = rettFeilHogd(S.bestand);
  if (n) { lagreSnart(); setTimeout(() => melding(`${n} bestand var feilaktig satt som hogd (hogstklasse I). SR16 viser mange trær over 5 cm – de er rettet til glissen skog.`, 7000), 900); }
}
// Like naboer etter eldre ajourføringer slås sammen én gang (ryddLikeNaboer i rester.js).
async function ryddLikeNaboerIPlan() {
  if (S.likeNaboerRyddet || !(S.ajourforinger || []).length) return;
  const planId = S.planId; const PC = await lastKlipping(); if (!PC || S.planId !== planId) return;
  const post = ryddLikeNaboer(S, PC); lagreSnart();
  if (post) { endret({ kart: true }); melding(`Bestand med like verdier som grenser mot hverandre, er slått sammen (${post.logg.length}). Se Data › Ajourføring – der kan det angres.`, 9000); }
}

// ---------- skylagring: planene lagres på serveren for brukeren og synkroniseres mellom alle enhetene (sky.js) ----------
const skyKlient = lagSkyKlient({ token: gyldigToken, enhet: matchMedia('(pointer: coarse)').matches ? 'nettbrett/mobil' : 'PC' });
const harInnhold = (p) => !!(p?.bestand?.length || p?.registreringer?.length);
// Lagrer en plan fra skyen lokalt, uten å miste koblingen til mobilen (synk) som bare finnes på denne enheten.
async function lagreFraSky(plan) { const g = await hentPlan(plan.planId); await lagrePlan(g?.synk ? { ...plan, synk: g.synk } : plan); }
// Resultatet for planen som er åpen: hent inn endringer fra andre enheter uten å miste det som er gjort her imens.
async function brukSky(planId, endret0, r) {
  if (r.status === 'lik') return;
  if (r.status === 'tomt') { await tomtAndreSteder(); return; }
  if (planId !== S.planId) { if (r.status !== 'slettet') await lagreFraSky(r.plan); return; }
  if (r.status === 'slettet') { melding('☁ Planen er slettet på en annen enhet. Den ligger i papirkurven i 30 dager – gjenopprett den under Planer hvis du vil beholde den.', 8000); return; }
  if (S.endret !== endret0) { S.sky = r.status === 'sendt' ? { ...r.plan.sky, hash: null } : { ...r.plan.sky, versjon: -1, hash: null }; await lagrePlan(S); return; } // endret underveis – tas neste gang
  if (r.status === 'sendt') { S.eier = r.plan.eier || S.eier; S.sky = r.plan.sky; await lagrePlan(S); return; }
  S = { ...r.plan, synk: S.synk, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...r.plan.innstillinger } };
  await lagrePlan(S); await lagre(S);
  stilleLagring = true; tegnEiendom(); tegnRegistreringer(); endret({ kart: true }); if (valgtId) visDetalj();
  melding(r.status === 'hentet' ? '☁ Planen er oppdatert med endringer fra en annen enhet.' : '☁ Endringer fra en annen enhet er slått sammen med dine.', 5000);
}
// Den åpne planen etter endringer (og hvert minutt).
async function skyAktiv() {
  if (!sky.aktiv || sky.synker || !navigator.onLine || !S.planId || !harInnhold(S)) return;
  sky.synker = true; const id0 = S.planId; const e0 = S.endret;
  try {
    clearTimeout(lagreTimer); await lagre(S); await lagrePlan(S);
    const r = await skySynkPlan(skyKlient, S.eier ? S : { ...S, eier: innloggetBruker()?.bruker });
    await brukSky(id0, e0, r); sky.sist = new Date(); sky.feil = null;
    if (r.status === 'sendt' && (r.plan.sky?.versjon === 1 || !sky.bruk)) sky.bruk = (await skyKlient.liste().catch(() => ({ bruk: sky.bruk }))).bruk; // ny plan i skyen: oppdater bruken
  } catch (e) { sky.feil = [e.message]; } finally { sky.synker = false; tegnPlanListe(); }
}
// Alle planene: last opp nye og endrede, hent planer fra andre enheter. Første gang flyttes planene på enheten til skyen.
async function skyAlle({ stille = true, tving = false } = {}) {
  if (!sky.aktiv || sky.synker || !navigator.onLine) return;
  if (!tving && Date.now() - skySistAlle < 30000) return;
  sky.synker = true; skySistAlle = Date.now(); tegnSkyStatus();
  const id0 = S.planId; const e0 = S.endret; const u = innloggetBruker()?.bruker;
  try {
    if (S.planId && harInnhold(S)) { clearTimeout(lagreTimer); await lagre(S); await lagrePlan(S); }
    const r = await skySynkAlle(skyKlient, { liste: listPlaner, hent: hentPlan, lagre: lagreFraSky, slett: slettPlan }, { aktivId: id0, eier: u, paaAktiv: (x) => brukSky(id0, e0, x) });
    sky.sist = new Date(); sky.bruk = r.bruk; sky.feil = r.feil.length ? r.feil : null;
    if (r.tomtAktiv || (r.tomt && erForTomt(S, r.tomt))) { sky.synker = false; await tomtAndreSteder(); return; }
    const t = skyTekst(r); if (t && (!stille || r.nye || r.hentet || r.flettet || r.slettet)) melding(`☁ ${t}.`, 5000); else if (!stille) melding('☁ Alle planene er lagret i skyen.');
    // Ingen plan åpen (ny enhet): åpne den sist endrede planen.
    if (!harInnhold(S)) { const l = await minePlaner(); if (l[0]) { sky.synker = false; await aapnePlan(l[0].id); } }
  } catch (e) { sky.feil = [e.message]; if (!stille) melding(`☁ Synkronisering feilet: ${e.message}`, 6000); } finally { sky.synker = false; tegnPlanListe(); }
}
// «Slett alle mine data» på en annen enhet: tøm denne også og gå til «Lag skogbruksplan».
async function tomtAndreSteder() {
  if (tommer) return; tommer = true; sky.aktiv = false; clearTimeout(lagreTimer); clearTimeout(skyTimer);
  melding('Alle dataene dine er slettet fra en annen enhet. Denne enheten tømmes også …', 4000);
  (await import('./slett-data.js')).tomEnheten(innloggetBruker()?.bruker || null);
}
// Når brukeren er innlogget: skru på skylagringen. Har en annen bruker brukt enheten, åpnes ikke den brukerens plan.
async function startSky(meg) {
  if (!meg?.bruker || sky.aktiv) return;
  sky.aktiv = true;
  // Kommunen fra profilen foreslås når brukeren lager en ny plan.
  const kInp = $('#genKommune'); if (kInp && !kInp.value && meg.profil?.kommune) kInp.value = meg.profil.kommune;
  if (S.eier && S.eier !== meg.bruker) {
    S = { versjon: 1, planId: null, eiendom: { navn: '', kommune: '', gnrbnr: '', eier: '', takstAar: IAAR, grense: null }, bestand: [], registreringer: [], innstillinger: S.innstillinger };
    valgtId = null; forslag = []; stilleLagring = true; await lagre(S);
    tegnEiendom(); tegnRegistreringer(); endret({ kart: true }); visFane('planer');
  }
  tegnPlanListe(); await skyAlle({ tving: true }); sjekkForstePlan(meg);
}
function tegnSkyStatus() {
  const el = $('#skyStatus'); if (!el) return;
  if (!sky.aktiv) { el.innerHTML = '<p class="hint">Logg inn for å lagre planene i skyen og bruke dem på alle enhetene dine.</p>'; return; }
  const b = sky.bruk; const pst = b ? Math.min(100, (b.bytes / b.kvote) * 100) : 0;
  el.innerHTML = `<div class="sky-status${sky.feil ? ' feil' : ''}">
    <div><b>${sky.synker ? '☁ Synkroniserer …' : sky.feil ? '⚠ Ikke synkronisert' : '☁ Planene er lagret i skyen'}</b>
    <div class="hint">${sky.feil ? esc(sky.feil[0]) : sky.sist ? `Sist synkronisert ${sky.sist.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })}` : 'Kobler til …'}${b ? ` · ${b.antall} plan${b.antall === 1 ? '' : 'er'} · ${skyMb(b.bytes)} av ${skyMb(b.kvote)}${b.papirkurv ? ` · ${b.papirkurv} i papirkurven` : ''}` : ''}</div>
    ${b ? `<div class="sky-maaler"><i style="width:${Math.max(1, pst)}%"></i></div>` : ''}</div>
    <div class="knapperad" style="margin:0"><button class="knapp liten" type="button" data-sky="synk" ${sky.synker ? 'disabled' : ''}>⇅ Synkroniser nå</button><button class="knapp liten" type="button" data-sky="kurv">🗑 Papirkurv</button></div></div>`;
}
// Papirkurven: planer slettet de siste 30 dagene.
async function visPapirkurv() {
  const d = $('#mobilDialog'); d.innerHTML = '<h3>🗑 Papirkurv</h3><p class="hint">Henter …</p>'; if (!d.open) d.showModal();
  try {
    const { planer } = await skyKlient.liste({ slettede: true });
    d.innerHTML = `<h3>🗑 Papirkurv</h3><p class="hint">Slettede planer ligger her i 30 dager før de fjernes for godt.</p>
      ${planer.length ? `<div class="sky-liste">${planer.map((p) => `<div class="plan-rad"><div><div class="navn">${esc(p.navn || 'Plan uten navn')}</div><div class="hint">${fmt(p.meta?.areal || 0)} daa · slettet ${new Date(p.slettet).toLocaleDateString('nb-NO')} · fjernes ${new Date(p.slettet + 30 * 864e5).toLocaleDateString('nb-NO')}</div></div><div class="knapperad" style="margin:0"><button class="knapp liten primar" type="button" data-kurv-gjenopprett="${esc(p.id)}">Gjenopprett</button><button class="knapp liten fare" type="button" data-kurv-slett="${esc(p.id)}">Slett for godt</button></div></div>`).join('')}</div>` : '<p class="tom">Papirkurven er tom.</p>'}
      <div class="knapperad" style="margin:0"><button class="knapp primar" type="button" data-m="lukk">Lukk</button></div>`;
  } catch (e) { d.innerHTML = `<h3>🗑 Papirkurv</h3><p>${esc(e.message)}</p><div class="knapperad" style="margin:0"><button class="knapp primar" type="button" data-m="lukk">Lukk</button></div>`; }
  d.onclick = async (e) => {
    if (e.target.closest('[data-m="lukk"]')) { d.close(); d.onclick = null; return; }
    const g = e.target.closest('[data-kurv-gjenopprett]')?.dataset.kurvGjenopprett; const f = e.target.closest('[data-kurv-slett]')?.dataset.kurvSlett;
    try {
      if (g) { await skyKlient.gjenopprett(g); const { plan, info } = await skyKlient.last(g); await lagreFraSky(merkSky({ ...plan, eier: plan.eier || innloggetBruker()?.bruker }, info)); melding(`☁ «${plan.eiendom?.navn || 'Planen'}» er gjenopprettet.`); tegnPlanListe(); visPapirkurv(); }
      if (f && confirm('Slette planen for godt? Dette kan ikke angres.')) { await skyKlient.slettForGodt(f); visPapirkurv(); }
    } catch (x) { melding(x.message, 6000); }
  };
}
// Tidligere versjoner av en plan i skyen. «Gjenopprett» gjør den eldre versjonen til den gjeldende (som en ny versjon).
async function visSkyVersjoner(id) {
  const d = $('#mobilDialog'); d.innerHTML = '<h3>🕘 Tidligere versjoner</h3><p class="hint">Henter …</p>'; if (!d.open) d.showModal();
  let versjoner = [];
  try { ({ versjoner } = await skyKlient.versjoner(id)); } catch (e) { d.innerHTML = `<h3>🕘 Tidligere versjoner</h3><p>${esc(e.message)}</p><div class="knapperad" style="margin:0"><button class="knapp primar" type="button" data-m="lukk">Lukk</button></div>`; }
  if (versjoner.length) d.innerHTML = `<h3>🕘 Tidligere versjoner</h3><p class="hint">De ${versjoner.length} siste versjonene som er lagret i skyen. Gjenoppretter du en eldre versjon, lagres den som den nyeste – ingenting slettes.</p>
    <div class="sky-liste">${versjoner.map((v, i) => `<div class="plan-rad"><div><div class="navn">Versjon ${v.versjon}${i === 0 ? '<span class="merke-aktiv">Gjeldende</span>' : ''}</div><div class="hint">${new Date(v.endret).toLocaleString('nb-NO', { dateStyle: 'medium', timeStyle: 'short' })}${v.enhet ? ` · fra ${esc(v.enhet)}` : ''} · ${fmt(v.meta?.antall || 0)} bestand · ${skyMb(v.storrelse)}</div></div>${i ? `<button class="knapp liten" type="button" data-versjon="${v.versjon}">Gjenopprett</button>` : ''}</div>`).join('')}</div>
    <div class="knapperad" style="margin:0"><button class="knapp primar" type="button" data-m="lukk">Lukk</button></div>`;
  d.onclick = async (e) => {
    if (e.target.closest('[data-m="lukk"]')) { d.close(); d.onclick = null; return; }
    const v = e.target.closest('[data-versjon]')?.dataset.versjon; if (!v) return;
    if (!confirm(`Gjenopprette versjon ${v}? Den blir den gjeldende planen på alle enhetene dine.`)) return;
    try {
      const { plan: gml } = await skyKlient.last(id, { versjon: Number(v) });
      const info = await skyKlient.info(id);
      const ny = { ...gml, planId: id, eier: gml.eier || innloggetBruker()?.bruker, endret: new Date().toISOString() };
      const lagret = merkSky(ny, await skyKlient.send(ny, { grunnVersjon: info.versjon }));
      if (id === S.planId) { S = { ...lagret, synk: S.synk, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...lagret.innstillinger } }; await lagrePlan(S); await lagre(S); stilleLagring = true; tegnEiendom(); tegnRegistreringer(); endret({ kart: true, zoom: true }); } else await lagreFraSky(lagret);
      d.close(); d.onclick = null; melding(`☁ Versjon ${v} er gjenopprettet.`); tegnPlanListe();
    } catch (x) { melding(x.message, 6000); }
  };
}
document.addEventListener('click', (e) => {
  const k = e.target.closest('[data-sky]')?.dataset.sky; if (!k) return;
  if (k === 'synk') skyAlle({ stille: false, tving: true });
  if (k === 'kurv') visPapirkurv();
});

// ---------- planen på mobilen: send med QR-kode/kode og synkroniser endringer begge veier (plan-synk.js) ----------
const planSynk = lagPlanSynk({ enhet: 'pc' });
let synker = false; let synkTimer = null; let qrLover = null; let synkInfo = null;
const lastQr = () => (qrLover ||= new Promise((ok, nei) => {
  if (window.qrcode) { ok(window.qrcode); return; }
  const sk = cdnSkript('https://unpkg.com/qrcode-generator@2.0.4/dist/qrcode.js');
  sk.onload = () => ok(window.qrcode); sk.onerror = () => { qrLover = null; nei(new Error('QR-biblioteket kunne ikke lastes')); }; document.head.appendChild(sk);
}));
const feltAdresse = () => new URL('felt.html', location.href.split(/[?#]/)[0]).href;
// Resultatet av en synkronisering legges inn uten å miste endringer som ble gjort mens den pågikk.
async function brukSynk(planId, endret0, r) {
  if (planId === S.planId) {
    if (S.endret !== endret0) { S.synk = { ...r.plan.synk, sendtHash: null }; await lagrePlan(S); return; } // endret underveis – sendes neste gang
    if (r.status === 'hentet' || r.status === 'flettet') {
      S = { ...r.plan, sky: S.sky, eier: S.eier || r.plan.eier, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...r.plan.innstillinger } };
      await lagrePlan(S); await lagre(S);
      stilleLagring = true; tegnEiendom(); tegnRegistreringer(); endret({ kart: true }); if (valgtId) visDetalj();
      if (sky.aktiv) { clearTimeout(skyTimer); skyTimer = setTimeout(() => skyAktiv(), 3000); }
      melding(r.status === 'hentet' ? 'Planen er oppdatert med endringer fra mobilen.' : 'Endringer fra mobilen og PC-en er slått sammen.', 5000);
    } else { S.synk = r.plan.synk; await lagrePlan(S); }
  } else {
    const lagret = await hentPlan(planId);
    if (lagret && lagret.endret === endret0) await lagrePlan({ ...r.plan, sky: lagret.sky, eier: lagret.eier || r.plan.eier }); else if (lagret) { lagret.synk = { ...r.plan.synk, sendtHash: null }; await lagrePlan(lagret); }
  }
  synkInfo = { tid: new Date(), status: r.status };
  tegnPlanListe();
}
async function synkAktiv({ stille = true } = {}) {
  if (!S.synk?.id || synker || !navigator.onLine) return;
  synker = true; const id = S.planId; const e0 = S.endret;
  try { const r = await planSynk.synk(S); await brukSynk(id, e0, r); if (!stille) melding({ lik: '✓ Planen er lik på PC og mobil.', sendt: '✓ Endringene er sendt til mobilen.', hentet: '✓ Oppdatert fra mobilen.', flettet: '✓ Endringer slått sammen.' }[r.status]); }
  catch (e) { if (!stille) melding(`Synkronisering feilet: ${e.message}`, 6000); } finally { synker = false; }
}
async function tilMobil(id = S.planId) {
  const d = $('#mobilDialog'); d.onclick = null;
  if (!id) { melding('Åpne eller lag en plan først.'); return; }
  if (id === S.planId) await lagreAktivPlan();
  const plan = id === S.planId ? S : await hentPlan(id); if (!plan) return;
  d.innerHTML = `<h3>📱 ${esc(plan.eiendom?.navn || 'Planen')} på mobilen</h3><p class="hint">Gjør planen klar for mobilen …</p>`;
  if (!d.open) d.showModal();
  const e0 = plan.endret;
  try {
    const [r, qr] = await Promise.all([planSynk.del(plan), lastQr().catch(() => null)]);
    await brukSynk(id, e0, r);
    const lenke = `${feltAdresse()}?kode=${r.kode}`;
    let qrHtml = '';
    if (qr) { const q = qr(0, 'M'); q.addData(lenke); q.make(); qrHtml = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); }
    const til = new Date(r.utloper).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' });
    const lokal = /^(localhost|127\.)/.test(location.hostname);
    d.innerHTML = `<h3>📱 Åpne ${esc(plan.eiendom?.navn || 'planen')} på mobilen</h3>
      <div class="mobil-qr">${qrHtml ? `<div class="qr" aria-label="QR-kode">${qrHtml}</div>` : ''}
        <ol><li>Skann QR-koden med kameraet på mobilen. Planen åpnes i SkogIQ Felt og lagres der.</li>
        <li>Eller åpne <b>SkogIQ Felt</b> på mobilen (${esc(feltAdresse().replace(/^https?:\/\//, ''))}), trykk på planvelgeren øverst → <b>Hent plan fra PC-en</b> og skriv koden:<br><span class="mobil-kode">${esc(r.kode.slice(0, 3))} ${esc(r.kode.slice(3))}</span></li>
        <li>Legg SkogIQ Felt på hjemskjermen og last ned kartet for offline under <b>Mer</b>.</li></ol></div>
      <p class="hint">Koden gjelder til kl. ${til}, og kan brukes på flere mobiler. ${lokal ? '<b>Merk:</b> Du kjører appen lokalt – mobilen må nå samme adresse. ' : ''}Planen virker uten nett på mobilen. Registreringer, utførte tiltak, sporlogger og oppdrag synkroniseres automatisk begge veier når enhetene har nett, og endringer fra begge sider slås sammen. Planen overføres kryptert (HTTPS) og mellomlagres på SkogIQ-serveren (slettes etter 90 dager uten bruk).</p>
      <div class="knapperad" style="margin:0"><button class="knapp" type="button" data-m="synk">⇅ Synkroniser nå</button><button class="knapp" type="button" data-m="kopier">Kopier lenke</button><button class="knapp primar" type="button" data-m="lukk">Ferdig</button></div>`;
    d.querySelector('[data-m="kopier"]').onclick = () => navigator.clipboard?.writeText(lenke).then(() => melding('Lenken er kopiert – send den til mobilen.'), () => melding(lenke, 10000));
  } catch (e) {
    d.innerHTML = `<h3>📱 Planen på mobilen</h3><p>${esc(e.nett ? e.message : `Kunne ikke gjøre planen klar: ${e.message}`)}</p><div class="knapperad" style="margin:0"><button class="knapp primar" type="button" data-m="lukk">Lukk</button></div>`;
  }
  d.querySelector('[data-m="synk"]')?.addEventListener('click', () => synkAktiv({ stille: false }));
  d.querySelector('[data-m="lukk"]').onclick = () => d.close();
}

// 💧 Kantsone 15 m mot vann (js/kantsone.js): hentes automatisk for planer med eiendomsgrense som mangler den.
function tegnKantsone() {
  if (!kantsoneLag) return; kantsoneLag.clearLayers();
  if (S.kantsone?.geometri) L.geoJSON(S.kantsone.geometri, { pane: 'analysePane', interactive: false, style: { color: '#1e6fd9', weight: 1, opacity: 0.9, dashArray: '3 3', fillColor: '#3b8fe8', fillOpacity: 0.32 } }).addTo(kantsoneLag);
}
async function sikreKantsone({ tving = false, stille = false } = {}) {
  const plan = S; if (!plan?.eiendom?.grense || (plan.kantsone?.bred && !tving) || kantsoneHenter || !navigator.onLine || (!tving && kantsoneFeilet.has(plan.planId))) return;
  kantsoneHenter = true;
  try {
    const [turf, PC] = await Promise.all([lastTurf(), lastKlipping()]); if (!PC) return;
    const r = await KANT.oppdaterKantsone(plan, { turf, PC });
    if (S === plan) { endret({ kart: true }); if (!stille) melding(r.daa ? `💧 Kantsone mot vann er lagt inn: ${String(r.daa).replace('.', ',')} daa i ${r.bestand} bestand (15 m, 30 m i edellauv-, høgstaude-, storbregne- og sumpskog).` : '💧 Ingen bekker, elver eller vann på eiendommen – ingen kantsone.'); } else await lagrePlan({ ...plan, endret: new Date().toISOString() });
  } catch (e) { kantsoneFeilet.add(plan.planId); if (tving) melding(`Kunne ikke hente kantsoner: ${e.message}`); } finally { kantsoneHenter = false; }
}

async function aapnePlan(id) {
  window.dispatchEvent(new Event('skogiq-plan-apnet'));
  stoppDeling(); sisteDeling = null;
  if (id === S.planId) { visStart(); zoomTilAlle(); return; }
  const plan = await hentPlan(id);
  if (!plan) { melding('Fant ikke planen. Den kan være slettet.'); tegnPlanListe(); return; }
  await lagreAktivPlan();
  S = { ...plan, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...plan.innstillinger } };
  fjernDodved(); framskrivPlanTilIAar(); rettHogdIPlan(); setTimeout(ryddLikeNaboerIPlan, 1200);
  valgtId = null; forslag = []; avsluttGrenseRedigering();
  valgModus = false; valgteTiltak = new Set(); maalOppdrag = null; uthevet = new Set(); kartUtvalg = null; oppdragVisning?.lukk(); if (utvalgVisning?.plukker()) utvalgVisning.settPlukk(false); if (tiltaksutvalgVisning?.plukker()) tiltaksutvalgVisning.settPlukk(false);
  tegnEiendom(); tegnInnstillinger(); tegnRegistreringer();
  endret({ kart: true, zoom: true });
  visStart();
  andreVisning?.tegn(); tegnPlanListe();
  melding(`Åpnet ${S.eiendom.navn || 'planen'}.`);
  sikreKantsone();
  if (naboLag && kart.hasLayer(naboLag)) visNaboer();
  synkAktiv(); // hent endringer fra mobilen
  setTimeout(() => sporDriftOmNodvendig(), 800);
  saNyere = null; setTimeout(() => (S.satAvvikVenter ? sjekkNyPlan() : sjekkNyeBilder()), 2500);
  setTimeout(sikreArtsfunn, 4000); // 🦋 rødlistede artsfunn
}

// Planene på denne enheten som tilhører den innloggede brukeren (eller ikke har eier ennå).
async function minePlaner() { const u = innloggetBruker()?.bruker; return (await listPlaner()).filter((p) => !u || !p.eier || p.eier === u); }
async function tegnPlanListe() {
  const liste = await minePlaner(); tegnSkyStatus();
  const synligeAndre = andreVisning?.antall() || 0;
  $('#planListe').innerHTML = (liste.length > 1 ? `<div class="plan-kartvalg"><span class="hint">Vis flere eiendommer i kartet samtidig${synligeAndre ? ` – ${synligeAndre} til vises nå` : ''}:</span><div class="knapperad" style="margin:0"><button class="knapp liten" type="button" data-plan-alle="vis">Vis alle</button><button class="knapp liten" type="button" data-plan-alle="skjul" ${synligeAndre ? '' : 'disabled'}>Skjul andre</button><button class="knapp liten" type="button" data-plan-alle="zoom" ${synligeAndre ? '' : 'disabled'}>Zoom til alle</button></div></div>` : '') + (liste.length ? liste.map((p) => `
    <div class="plan-rad" data-plan="${esc(p.id)}">
      <div><div class="navn">${esc(p.navn)}${p.id === S.planId ? '<span class="merke-aktiv">Åpen</span>' : ''}${p.synk ? '<span class="synk-merke" title="Synkroniseres med mobilen">⇅ mobil</span>' : ''}${sky.aktiv ? (p.sky === 'lagret' ? '<span class="sky-merke ok" title="Lagret i skyen – tilgjengelig på alle enhetene dine">☁ lagret</span>' : p.sky === 'endret' ? '<span class="sky-merke venter" title="Endringer sendes til skyen om litt">☁ lagrer …</span>' : '<span class="sky-merke venter" title="Lastes opp til skyen ved neste synkronisering">☁ ikke lagret ennå</span>') : ''}</div>
      <div class="hint">${fmt(p.areal)} daa · ${p.antall} bestand · endret ${new Date(p.endret).toLocaleDateString('nb-NO')}</div></div>
      <div class="knapperad" style="margin:0"><label class="plan-kart" title="${p.id === S.planId ? 'Planen er åpen og vises alltid' : 'Vis eiendommen i kartet sammen med planen som er åpen'}"><input type="checkbox" data-plan-kart ${p.id === S.planId || andreVisning?.erSynlig(p.id) ? 'checked' : ''} ${p.id === S.planId ? 'disabled' : ''}> I kartet</label>${sky.aktiv && p.sky ? '<button class="knapp liten" data-plan-handling="versjoner" type="button" title="Tidligere versjoner i skyen – gjenopprett en eldre versjon">🕘 Versjoner</button>' : ''}<button class="knapp liten" data-plan-handling="mobil" type="button" title="Send planen til SkogIQ Felt på mobilen (QR-kode)">📱 Til mobil</button><button class="knapp liten primar" data-plan-handling="aapne" type="button">Åpne</button><button class="knapp liten fare" data-plan-handling="slett" type="button">Slett</button></div>
    </div>`).join('') : '<div class="tom">Ingen lagrede planer ennå. Lag en over, eller importer en plan under Data.</div>');
}

const GEN_STEG = [
  ['eiendom', 'Eiendomsgrense (Kartverket)'], ['plan', 'Tidligere skogbruksplan (NIBIO)'],
  ['sr16', 'Skogressurskart SR16 (NIBIO)'], ['mis', 'Miljøregistreringer (MiS)'], ['markslag', 'Markslag – uproduktiv mark (AR5, NIBIO)'], ['skifter', 'Skifteinndeling av jordbruksareal (AR5 og jordsmonn)'], ['bygg', 'Bestand og sammenligning'], ['vegetasjon', 'Vegetasjonstype per bestand (NIBIO vegetasjonskart)'],
  ['miljo', 'Miljødata til PEFC (NIBIO, Miljødirektoratet, Riksantikvaren)'], ['nvdb', 'Skogsbilveier (NVDB)'], ['fkb', 'Traktorveier og stier (Kartverket FKB)'], ['ssb', 'Tømmerpriser (SSB)'],
];

// Henter PEFC-miljødata, veier og tømmerpriser for planen som er åpen (fra PEFC-, Veier- og Verdi-fanen).
async function hentDataForAktivPlan(hvilke, logg) {
  let kommunenr = S.eiendom.kommunenr;
  if (!kommunenr && S.eiendom.kommune) kommunenr = finnKommune(S.eiendom.kommune, await lastKommuner())?.nr;
  const r = await hentDatagrunnlag(S, { hvilke, nyId, kommunenr, logg });
  if (kommunenr && !S.eiendom.kommunenr) S.eiendom.kommunenr = kommunenr;
  endret({ kart: true });
  return r;
}

function lastSkript(src, globalNavn) {
  if (window[globalNavn]) return Promise.resolve(window[globalNavn]);
  return new Promise((res, rej) => {
    const sk = cdnSkript(src);
    sk.onload = () => res(window[globalNavn]);
    sk.onerror = () => rej(new Error('Kunne ikke laste geometribiblioteket. Sjekk nettforbindelsen.'));
    document.head.appendChild(sk);
  });
}
const lastTurf = () => lastSkript('https://unpkg.com/@turf/turf@7.5.1/turf.min.js', 'turf');
// Rask polygonklipping (brukes av genereringen); Turf er reserve hvis den ikke lastes.
const lastKlipping = () => lastSkript('https://unpkg.com/polygon-clipping@0.15.7/dist/polygon-clipping.umd.min.js', 'polygonClipping').catch(() => null);

// Brukes fra kommuneanalysen: fyll inn skjemaet og start genereringen for eiendommen.
async function lagPlanFor({ kommunenr, gnr, bnr, fnr }) {
  const k = (await lastKommuner()).find((x) => x.nr === kommunenr);
  visFane('planer');
  $('#genKommune').value = k ? `${k.navn} (${k.nr})` : kommunenr;
  $('#genGnr').value = gnr; $('#genBnr').value = bnr; $('#genFnr').value = fnr || '';
  $('#genSkjema').requestSubmit();
}

async function startGenerering(e) {
  e.preventDefault();
  if (genererer) return;
  const kommune = finnKommune($('#genKommune').value, await lastKommuner());
  const gnr = parseInt($('#genGnr').value, 10); const bnr = parseInt($('#genBnr').value, 10);
  const festenr = parseInt($('#genFnr').value, 10) || 0;
  if (!kommune) { melding('Fant ikke kommunen. Skriv navnet eller det firesifrede kommunenummeret.'); $('#genKommune').focus(); return; }
  if (!gnr || !bnr) { melding('Fyll inn gårds- og bruksnummer.'); return; }

  genererer = true;
  $('#genBtn').disabled = true; $('#genBtn').textContent = 'Lager plan …';
  $('#genFramdrift').hidden = false;
  $('#genTittel').textContent = `Lager skogbruksplan for ${kommune.navn} ${gnr}/${bnr}${festenr ? `/${festenr}` : ''}`;
  $('#genSteg').innerHTML = GEN_STEG.map(([id, navn]) => `<li data-steg="${id}"><span class="ikon">○</span><span><b>${navn}</b><br><span class="tekst hint">Venter</span></span></li>`).join('');
  $('#genResultat').innerHTML = '';
  $('#genFramdrift').scrollIntoView({ behavior: 'smooth', block: 'start' });
  const logg = (steg, status, tekst) => {
    const li = $(`#genSteg [data-steg="${steg}"]`); if (!li) return;
    li.className = status;
    li.querySelector('.ikon').textContent = status === 'ok' ? '✓' : status === 'feil' ? '✕' : '●';
    li.querySelector('.tekst').textContent = tekst;
  };
  let aktivtSteg = 'eiendom';
  try {
    const [turf, klipping] = await Promise.all([lastTurf(), lastKlipping()]);
    const plan = await genererPlan({ kommune, gnr, bnr, festenr }, { turf, klipping, iAar: IAAR, logg: (st, status, t) => { aktivtSteg = st; logg(st, status, t); } });
    const ny = { versjon: 1, planId: nyId('p'), eiendom: plan.eiendom, bestand: plan.bestand, markslag: plan.markslag || [], ...(plan.skifteplan ? { skifteplan: plan.skifteplan } : {}), registreringer: [], innstillinger: klon(S.innstillinger), metadata: plan.metadata, datakilder: { ...plan.kilder } };
    // Planen lagres med en gang. Datagrunnlaget (miljødata til PEFC, veier, traktorveier og tømmerpriser) hentes
    // samtidig i bakgrunnen og legges inn i planen når det kommer – også om planen er åpnet i mellomtiden.
    ny.satAvvikVenter = true; // sjekkes mot satellittbildene når planen åpnes
    await lagrePlan(ny);
    await tegnPlanListe();
    const vol = ny.bestand.reduce((s, b) => s + (b.volumDaa || 0) * b.areal, 0);
    const kontroll = ny.bestand.filter((b) => /hogd/.test(b.merknad)).length;
    const m = plan.metadata;
    const dgSteg = ['miljo', 'nvdb', 'fkb', 'ssb'];
    dgSteg.forEach((st) => logg(st, 'aktiv', 'Henter i bakgrunnen …'));
    const dgLover = hentDatagrunnlag(ny, { hvilke: dgSteg, nyId, kommunenr: kommune.nr, logg: (st, t, ok) => logg(st, ok === true ? 'ok' : ok === false ? 'feil' : 'aktiv', t) });
    dgLover.then(async (dg) => {
      let kalibrert = null;
      if (ny.verdi?.ssb) {
        kalibrert = kalibrerPriser(ny.verdi.ssb, ny.innstillinger.pris);
        if (kalibrert) ny.innstillinger.pris = { ...ny.innstillinger.pris, G: kalibrert.G, F: kalibrert.F, L: kalibrert.L };
      }
      const felter = (x) => { x.pefc = ny.pefc; x.veier = ny.veier; x.verdi = ny.verdi; x.datakilder = { ...x.datakilder, ...ny.datakilder }; if (kalibrert) x.innstillinger = { ...x.innstillinger, pris: { ...x.innstillinger?.pris, G: kalibrert.G, F: kalibrert.F, L: kalibrert.L } }; };
      if (S.planId === ny.planId) { felter(S); endret({ kart: true }); } else { const lagret = await hentPlan(ny.planId); if (lagret) { felter(lagret); lagret.endret = new Date().toISOString(); await lagrePlan(lagret); } }
      const el = $('#genDatagrunnlag');
      if (el) el.innerHTML = `✓ Datagrunnlaget er lagt inn: ${(ny.pefc?.objekter || []).length} miljøobjekter til PEFC, ${fmt((ny.veier?.veier || []).reduce((s, v) => s + (v.lengde || 0), 0) / 1000, 1)} km vei og sti. ${kalibrert ? `Tømmerpriser kalibrert mot SSB (${esc(kalibrert.grunnlag.navn)}, ${fmt(kalibrert.grunnlag.pris)} kr/m³): gran ${fmt(kalibrert.G)}, furu ${fmt(kalibrert.F)}, lauv ${fmt(kalibrert.L)} kr/m³.` : 'Tømmerpriser fra SSB kunne ikke hentes – standardpriser er brukt.'}${dg.feil.length ? ` Noen kilder svarte ikke (${esc(dg.feil.join('; '))}) – prøv «Oppdater alle» i PEFC-fanen senere.` : ''}`;
    }).catch((e) => { const el = $('#genDatagrunnlag'); if (el) el.textContent = `Datagrunnlaget kunne ikke hentes (${e.message}) – prøv «Oppdater alle» i PEFC-fanen.`; });
    $('#genTittel').textContent = `Skogbruksplan for ${ny.eiendom.navn} er klar`;
    $('#genResultat').innerHTML = `<div class="gen-resultat">
      <div class="nokkeltall" style="margin:0">
        <div><b>${fmt(m.skogDaa)} daa</b><span>skog av ${fmt(m.eiendomDaa)} daa</span></div>
        <div><b>${ny.bestand.length}</b><span>bestand</span></div>
        <div><b>${fmt(vol)} m³</b><span>stående volum ${m.framskrevet ? `i ${IAAR} (SR16 skrevet fram)` : '(SR16)'}</span></div>
        <div><b>${kontroll}</b><span>trolig hogd siden forrige takst – kontroller</span></div>
        ${ny.skifteplan?.skifter?.length ? `<div><b>${ny.skifteplan.skifter.length}</b><span>skifter på ${fmt(ny.skifteplan.skifter.reduce((s, x) => s + x.areal, 0))} daa jordbruksareal</span></div>` : ''}
      </div>
      ${m.framskrevet ? `<p class="framskrevet-info" style="margin:0">📈 ${esc(framskrivTekst(m.framskrevet))} SR16 er målt ${m.sr16Aar ? esc(m.sr16Aar.fra === m.sr16Aar.til ? `${m.sr16Aar.fra}` : `${m.sr16Aar.fra}–${m.sr16Aar.til}`) : 'tidligere'}, og trærne har vokst siden.</p>` : ''}
      <p class="hint" style="margin:0" id="genDatagrunnlag">⏳ Miljødata til PEFC, veier, traktorveier og tømmerpriser hentes i bakgrunnen og legges inn i planen når de kommer. Du kan åpne planen nå.</p>
      <p class="hint" style="margin:0">${m.antallFraPlan ? `Bestandsgrenser fra skogbruksplan registrert ${esc(m.planRegistrert || '')}, oppdatert med SR16.` : 'Fant ingen tidligere skogbruksplan – bestandene er laget fra SR16-flater.'} Utkastet må kontrolleres i felt før det brukes som grunnlag for hogst.</p>
      <div class="motor-sporsmal" id="motorSporsmal">
        <div><b>Skal tiltaksplanen lages automatisk?</b><div class="hint">Tiltaksmotoren foreslår flatehogst eller lukket hogst, tynning, markberedning, planting og ungskogpleie for de neste 30 årene, basert på biologi, bærekraft og økonomi. Du kan endre alt etterpå.</div></div>
        <div class="motor-prinsipper">${Object.entries(PRINSIPPER).map(([k, p]) => `<label class="motor-prinsipp"><input type="radio" name="genPrinsipp" value="${k}" ${k === 'balansert' ? 'checked' : ''}><span><b>${esc(p.navn)}</b><small>${esc(p.beskrivelse)}</small></span></label>`).join('')}</div>
        <div class="knapperad" style="margin:0"><button class="knapp primar" type="button" id="motorJa">Ja, lag tiltaksplan</button><button class="knapp" type="button" id="motorNei">Nei takk</button></div>
      </div>
      <div class="knapperad" style="margin:0"><button class="knapp primar" type="button" id="aapneNyPlan">Åpne skogbruksplanen for ${esc(ny.eiendom.navn)} →</button><button class="knapp" type="button" id="nyPlanMobil">📱 Send til mobilen</button></div>
    </div>`;
    $('#nyPlanMobil').onclick = async () => { await dgLover.catch(() => {}); tilMobil(ny.planId); };
    $('#aapneNyPlan').onclick = () => aapnePlan(ny.planId);
    $('#motorNei').onclick = () => { $('#motorSporsmal').innerHTML = '<span class="hint">Ingen tiltak er laget. Du kan kjøre tiltaksmotoren senere under Tiltak.</span>'; $('#aapneNyPlan').focus(); };
    $('#motorJa').onclick = async () => {
      const prinsipp = $('[name="genPrinsipp"]:checked')?.value || 'balansert';
      $('#motorJa').disabled = true; $('#motorJa').textContent = 'Lager tiltak …';
      await new Promise((r) => setTimeout(r, 30));
      const o = anvendMotor(ny, { iAar: IAAR, horisont: 30, prinsipp });
      await lagrePlan(ny);
      if (S.planId === ny.planId) S = { ...ny, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...ny.innstillinger } };
      $('#motorSporsmal').innerHTML = `<div><b>✓ ${o.antall} tiltak lagt inn</b> (${PRINSIPPER[prinsipp].navn.toLowerCase()}): ${o.kort} på kort sikt og ${o.lang} på lang sikt – ${esc(o.tekst)}.</div><div class="hint">Hvert tiltak har en begrunnelse («Hvorfor?») med faglige kilder.</div>`;
      $('#aapneNyPlan').focus();
    };
  } catch (err) {
    logg(aktivtSteg, 'feil', err.message);
    $('#genTittel').textContent = 'Kunne ikke lage planen';
    $('#genResultat').innerHTML = `<p class="hint">${esc(err.message)} Prøv igjen, eller kontroller at eiendommen finnes i Kartverkets eiendomskart.</p>`;
  } finally {
    genererer = false;
    $('#genBtn').disabled = false; $('#genBtn').textContent = 'Lag skogbruksplan';
  }
}

// ---------------------------------------------------------------- kommandopalett
const FANE_IKON = { planer: '▤', nettverk: '💬', kommune: '◫', oversikt: '◔', bestand: '⬡', tiltak: '✓', framskriving: '↗', veier: '‖', verdi: '¤', rapporter: '▦', skogbrand: '🔥', skifteplan: '🌾', karbon: '♲', klima: '🌍', tilskudd: '💰', eudr: '🌍', pefc: '◈', ai: '✦', felt: '◉', data: '⛁' };
let planlisteCache = [];
function kommandoValg(q) {
  listPlaner().then((l) => { planlisteCache = l; });
  const valg = [];
  // «Kommune 29/2» → lag plan for eiendommen
  const m = String(q).match(/^\s*([a-zæøåA-ZÆØÅ][\wæøåÆØÅ .-]*?|\d{4})\s+(\d+)\s*\/\s*(\d+)(?:\s*\/\s*(\d+))?\s*$/);
  if (m) {
    valg.push({ gruppe: 'Lag plan', ikon: '✦', tittel: `Lag skogbruksplan for ${m[1].trim()} ${m[2]}/${m[3]}${m[4] ? `/${m[4]}` : ''}`, under: 'Fra Kartverket, NIBIO og SR16', alltid: true,
      utfor: async () => { const k = finnKommune(m[1], await lastKommuner()); if (!k) { melding('Fant ikke kommunen.'); return; } lagPlanFor({ kommunenr: k.nr, gnr: +m[2], bnr: +m[3], fnr: +(m[4] || 0) }); } });
  }
  for (const [k, t] of Object.entries(FANE_TITLER).filter(([k]) => !driftSkjulte(S).faner.has(k))) valg.push({ gruppe: 'Gå til', ikon: FANE_IKON[k], tittel: t, standard: true, utfor: () => visFane(k) });
  valg.push(
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Kjør tiltaksmotoren', under: 'Flatehogst, lukket hogst, tynning, markberedning, planting og ungskogpleie – kort og lang sikt', sok: 'foreslå tiltak automatisk motor plan', standard: true, utfor: () => { visFane('tiltak'); kjorMotor(motorForhand || S.motor || {}); } },
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Lag ny skogbruksplan', under: 'Fra kommune, gårds- og bruksnummer', sok: 'generer eiendom gnr bnr', standard: true, utfor: () => { visFane('planer'); $('#genKommune').focus(); } },
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Analyser en kommune', under: 'Hogstmoden skog, lukket hogst, ungskogpleie', sok: 'kommuneanalyse', utfor: () => { visFane('kommune'); $('#komKommune').focus(); } },
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Hent veier fra NVDB', sok: 'vei skogsbilvei', utfor: () => { visFane('veier'); $('#veiNvdbBtn').click(); } },
    { gruppe: 'Handlinger', ikon: '◈', tittel: 'Hent miljødata (PEFC)', under: 'Nøkkelbiotoper, naturtyper, friluftsliv, kulturminner', sok: 'pefc sertifisering miljø nøkkelbiotop', utfor: () => { visFane('pefc'); $('#pefcHentBtn').click(); } },
    { gruppe: 'Handlinger', ikon: '◈', tittel: 'Oppdater alt datagrunnlag', under: 'Miljødata, NVDB-veier og SSB-priser', sok: 'pefc data oppdater sist hentet ssb nvdb', utfor: () => { visFane('pefc'); $('#pefcOppdaterAlle')?.click(); } },
    { gruppe: 'Handlinger', ikon: '✦', tittel: `Spør AI: ${q || 'still et spørsmål om planen'}`, under: 'Claude svarer ut fra planens data', sok: 'ai spør chat assistent claude hvorfor hva hvor mye', alltid: !!q && q.length > 12 && /\?$|^(hva|hvor|hvilke|hvilken|hvordan|hvorfor|når|kan|bør|skal)\b/i.test(q.trim()), utfor: () => { visFane('ai'); if (q) aiVisning?.sporr(q); } },
    { gruppe: 'Handlinger', ikon: '🔥', tittel: 'Registrer skade', under: 'Brann, storm, snø, granbarkbille …', sok: 'skogbrand skade stormfelling vindfall snøbrekk barkbille brann forsikring skademelding', utfor: () => { visFane('skogbrand'); setTimeout(() => document.querySelector('[data-sb-under="skader"]')?.click(), 50); } },
    { gruppe: 'Handlinger', ikon: '🔥', tittel: 'Skogbrannfare og farevarsler', under: 'Skogbrannindeks, vind og barkbillevarsel for eiendommen', sok: 'skogbrand brannfare fwi met vind storm varsel barkbille', utfor: () => visFane('skogbrand') },
    { gruppe: 'Handlinger', ikon: '🌾', tittel: 'Gjødslingsplan', under: 'Gjødselbehov per skifte, forslag og utskrift (gjødselforskriften § 26)', sok: 'skifteplan gjødsel gjødsling jordprøve nitrogen fosfor kalium husdyrgjødsel jordbruk', utfor: () => visFane('skifteplan', { under: 'gjodsling' }) },
    { gruppe: 'Handlinger', ikon: '🌾', tittel: 'Sprøytejournal / plantevernjournal', under: 'Registrer sprøyting og skriv ut journalen', sok: 'skifteplan sprøyting plantevern plantevernmidler ugras journal ipv', utfor: () => visFane('skifteplan', { under: 'sproyting' }) },
    { gruppe: 'Handlinger', ikon: '¤', tittel: 'Verdiberegning', under: 'Eiendomsverdi, slaktverdi, jordverdi og nåverdi', sok: 'verdi nåverdi slaktverdi takst lev faustmann', utfor: () => visFane('verdi') },
    ...(erAktor(innloggetBruker()) || innloggetBruker()?.admin ? [{ gruppe: 'Handlinger', ikon: '📊', tittel: 'Produksjonsplan for tømmer (SkogIQ Produksjon)', under: 'Hogst, lassbærer, velteplass, tømmerbil og leveranser til mottak – fullskjerm', sok: 'produksjon produksjonsplan tømmerplan tommerplan logistikk leveranse maskinplan innkjøper entreprenør vsys ordre mottak tømmerbil', utfor: () => { location.href = 'produksjon.html'; } }] : []),
    { gruppe: 'Handlinger', ikon: '📱', tittel: 'Åpne mobilversjonen (SkogIQ Felt)', under: 'Kart i fullskjerm, GPS, registreringer og tiltak – fungerer offline', sok: 'mobil felt mobilversjon offline pwa app installer telefon gps', utfor: () => { location.href = 'felt.html'; } },
    { gruppe: 'Handlinger', ikon: '▤', tittel: 'Vis alle eiendommene mine i kartet', under: 'Andre skogbruksplaner vises sammen med planen som er åpen', sok: 'flere eiendommer kart alle planer vis samtidig naboeiendom', utfor: async () => { await andreVisning.settAlle(true); await andreVisning.zoomAlle(bboxFor()); tegnPlanListe(); } },
    { gruppe: 'Handlinger', ikon: '♲', tittel: 'Karbonkreditter – potensial og prosjekt', under: 'Merlager mot referanse, egnethet, kreditter og verifisering', sok: 'karbon co2 klima kreditter karbonkreditt klimakvote binding vm0045 crcf verra noora', utfor: () => visFane('karbon') },
    { gruppe: 'Handlinger', ikon: '✓', tittel: 'KSL – egenrevisjon og dokumentasjon', under: 'Sjekklister, avvik, kontroller med frister og dokumentarkiv', sok: 'ksl kvalitetssystem landbruk egenrevisjon hms vernerunde avvik dokumentasjon matmerk norsk mat', utfor: () => visFane('ksl') },
    { gruppe: 'Handlinger', ikon: '◈', tittel: 'PEFC-status og avvik', sok: 'pefc skogstandard krav avvik sertifisering', utfor: () => visFane('pefc') },
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Lag rapport / PDF', sok: 'skriv ut print', utfor: () => eksporter('rapport') },
    ...Object.entries(RAPPORTER).map(([k, r]) => ({ gruppe: 'Rapporter', ikon: '▦', tittel: `Rapport: ${r.navn}`, under: r.beskrivelse, sok: 'rapport pdf utskrift skriv ut', utfor: () => visRapport(k) })),
    { gruppe: 'Handlinger', ikon: '📣', tittel: 'Del på sosiale medier', under: 'Lag et flott bilde med tall fra skogen din, med tekstforslag', sok: 'del dele sosiale medier facebook instagram linkedin bilde innlegg inspirasjon', utfor: () => sosialDeling?.apne() },
    { gruppe: 'Handlinger', ikon: '🤝', tittel: 'Del med tømmerkjøper', under: 'Del bestand, volumer og kart og få prisforslag', sok: 'tømmerkjøper tommerkjoper del dele tømmer salg selge hogst pris tilbud andelslag kjøper', utfor: () => { visFane('verdi'); tommerVisning?.apne(null); setTimeout(() => $('#tommerDeling')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); } },
    { gruppe: 'Handlinger', ikon: '💬', tittel: 'Nettverk og chat', under: 'Innkjøpere, entreprenører og skogeiere du er koblet til', sok: 'nettverk chat melding innkjøper entreprenør skogeier kobling koble kontakt', utfor: () => visFane('nettverk') },
    { gruppe: 'Handlinger', ikon: '🔒', tittel: 'Vilkår og personvern', under: 'Les erklæringen, last ned dataene dine eller slett kontoen', sok: 'personvern vilkår gdpr samtykke mine data innsyn slett konto eksport', utfor: () => window.open('personvern.html', '_blank', 'noopener') },
    { gruppe: 'Handlinger', ikon: '📣', tittel: 'Gi tilbakemelding', under: 'Stjerner, ros, barkbiller (feil) og forbedringsforslag', sok: 'tilbakemelding forslag forbedring feil ros klage idé ide stjerner fornøyd', utfor: () => apneTilbakemelding({ fane: aktivFaneNavn() }) },
    { gruppe: 'Handlinger', ikon: '🦋', tittel: 'Rødlistede artsfunn (Artskart)', under: 'Vis funn i kartet og vurder dem mot tiltakene (S1–S3)', sok: 'arter rødliste rødlistet artskart artsdatabanken artsfunn truet sårbar artsfilter hensyn', utfor: () => { if (!kart.hasLayer(artsfunnLag)) artsfunnLag.addTo(kart); else if (!S.artsfunn) hentArtsfunnForPlan(); } },
    { gruppe: 'Handlinger', ikon: '💧', tittel: 'Oppdater kantsoner mot vann', under: 'Hent bekker, elver og vann fra NVE og beregn kantsonen på nytt (15 m, 30 m i edellauv-, høgstaude-, storbregne- og sumpskog)', sok: 'kantsone buffer bekk elv vann vassdrag 15 m', utfor: () => { if (!kart.hasLayer(kantsoneLag)) kantsoneLag.addTo(kart); sikreKantsone({ tving: true }); } },
    { gruppe: 'Handlinger', ikon: '🪵', tittel: 'Stolpepotensial', under: 'Furubestand med sannsynlige stolpetrær – og be om stolpebefaring', sok: 'stolpe stolper stolpevirke furu stolpebefaring stolpekjøper', utfor: () => { lukkJuletrær(); stolpe().vis(); } },
    ...(JUL.erJuletid() ? [{ gruppe: 'Handlinger', ikon: '🎄', tittel: 'Juletresjekken', under: 'Hvor finner du lettest et fint juletre?', sok: 'jul juletre juletrær gran nissen desember', utfor: () => visJuletrær() }] : []),
    { gruppe: 'Kart', ikon: '📏', tittel: 'Mål i kartet', under: 'Lengde, areal, omkrets og volum per treslag', sok: 'mål måle måleverktøy lengde areal avstand omkrets volum treslag kubikk daa linjal', utfor: () => { if (tegning) stoppTegning(); maaling?.start('areal'); } },
    { gruppe: 'Kart', ikon: '📏', tittel: 'Mål avstand (lengde)', sok: 'mål avstand lengde meter linjal', utfor: () => { if (tegning) stoppTegning(); maaling?.start('lengde'); } },
    { gruppe: 'Handlinger', ikon: '📬', tittel: 'Mine tilbudsforespørsler', under: 'Se sendte forespørsler og tilbudene du har fått', sok: 'tilbud svar mine forespørsler mottatt sendt anbud', utfor: () => { visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.lukk(); oppdragVisning?.tegn(); } },
    { gruppe: 'Handlinger', ikon: '📨', tittel: 'Be om tilbud', under: 'Få pris fra entreprenør, tømmerkjøper eller planteleverandør – i tre steg', sok: 'tilbud pris entreprenør tømmerkjøper anbud forespørsel bestille jobb oppdrag hogst planting', utfor: () => hurtigTilbud?.start() },
    { gruppe: 'Handlinger', ikon: '🔎', tittel: 'Egenskapssøk på bestand', under: 'Finn bestand etter treslag, hogstklasse, bonitet, alder, volum, skjøtselsbehov … og lagre søket', sok: 'egenskapssøk søk filter utvalg spørring bestand hogstklasse bonitet treslag lagre søk felt', utfor: () => { visFane('bestand'); sokVisning?.apne('bestand'); } },
    { gruppe: 'Handlinger', ikon: '🔎', tittel: 'Egenskapssøk på tiltak', under: 'Finn tiltak etter type, år, status, prioritet og bestandets egenskaper', sok: 'egenskapssøk søk filter tiltak år status prioritet lagre søk', utfor: () => { visFane('tiltak'); sokVisning?.apne('tiltak'); } },
    { gruppe: 'Handlinger', ikon: '🔄', tittel: 'Ajourfør planen fra hogstmaskindata (HPR)', under: 'Les inn hpr-fil: del bestand, oppdater egenskaper og tiltak', sok: 'hpr hogstmaskin ajourfør ajourføring stanford produksjonsfil hogd flate bestandsgrense oppdater plan', utfor: () => { visFane('data'); setTimeout(() => $('#ajourPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); } },
    { gruppe: 'Kart', ikon: '🌲', tittel: 'Vis hogstmaskindata i kartet', sok: 'hpr stammer hogd flate kartlag hogstmaskin', utfor: () => { if ((S.hogstdata || []).length) ajourVisning?.visLagret(); else melding('Ingen hogstmaskindata er lest inn ennå. Bruk Data › Ajourfør planen fra hogstmaskindata.'); } },
    { gruppe: 'Hjelp', ikon: '❓', tittel: 'Brukerveiledning', under: 'Slik bruker du SkogIQ.ai – steg for steg', sok: 'hjelp brukerveiledning veiledning manual hvordan bruke guide', utfor: () => visHjelp('kom-i-gang') },
    ...HJELP.map((k) => ({ gruppe: 'Hjelp', ikon: k.ikon, tittel: `Hjelp: ${k.tittel}`, sok: `hjelp veiledning hvordan ${k.tittel.toLowerCase()}`, utfor: () => visHjelp(k.id) })),
    { gruppe: 'Handlinger', ikon: '✨', tittel: 'Hva er nytt i SkogIQ.ai', under: `Versjonslogg – sist ${ENDRINGER[0].tittel}`, sok: 'hva er nytt versjonslogg endringer oppdatering nyheter changelog', utfor: () => visEndringslogg() },
    { gruppe: 'Handlinger', ikon: 'ℹ', tittel: `Om ${APPNAVN} – versjon ${VERSJON}`, under: `Utviklet av ${UTVIKLER} · kontakt`, sok: 'om versjon utvikler laget av trond harald sand kontakt erfaring', utfor: () => visOm() },
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Ta sikkerhetskopi', sok: 'backup eksport lagre', utfor: () => eksporter('backup') },
    { gruppe: 'Handlinger', ikon: '✦', tittel: 'Bytt lyst/mørkt tema', sok: 'tema mørk lys dark', utfor: () => $('#temaBtn').click() },
  );
  for (const o of $$('#fargeEtter option')) valg.push({ gruppe: 'Farge i kartet', ikon: '◐', tittel: `Farge etter ${o.textContent.toLowerCase()}`, utfor: () => { $('#fargeEtter').value = o.value; $('#fargeEtter').dispatchEvent(new Event('change')); } });
  for (const p of planlisteCache) valg.push({ gruppe: 'Planer', ikon: '▤', tittel: p.navn, under: `${fmt(p.areal)} daa · ${p.antall} bestand${p.id === S.planId ? ' · åpen' : ''}`, sok: 'plan', utfor: () => aapnePlan(p.id) });
  if (teigListe.length > 1) for (const t of teigListe) valg.push({ gruppe: 'Teiger', ikon: '🧩', tittel: t.navn, under: `${t.bestand.length} bestand · ${fmt(t.arealDaa, 1)} daa`, sok: `teig ${t.nr}`, utfor: () => { visFane('oversikt'); velgTeig(t.id); } });
  for (const b of S.bestand) {
    const st = startTilstand(b);
    valg.push({ gruppe: 'Bestand', ikon: '⬡', tittel: `Bestand ${b.nr}`, under: `${fmt(b.areal, 1)} daa · ${TRESLAG[b.treslag] || ''} ${b.bonitet ?? ''} · ${Math.round(st.alder)} år · ${fmt(st.volumDaa, 1)} m³/daa`, sok: `${b.merknad || ''} ${b.teig || ''}`, utfor: () => { velgBestand(b.id); visFane('bestand'); } });
  }
  for (const v of S.veier?.veier || []) valg.push({ gruppe: 'Veier', ikon: '‖', tittel: v.navn || 'Vei', under: `${fmt(v.lengde)} m`, sok: 'vei', utfor: () => { visFane('veier'); document.querySelector(`[data-vei="${v.id}"]`)?.click(); } });
  return valg;
}

// ---------------------------------------------------------------- oppkobling
function kobleHendelser() {
  $$('.faner button[data-fane]').forEach((b) => b.addEventListener('click', () => visFane(b.dataset.fane, { under: b.dataset.under || null })));
  $$('.omrader [data-omrade]').forEach((b) => b.addEventListener('click', () => settOmrade(b.dataset.omrade, { gaa: true })));
  brukMeny(); if (omrade !== 'skog') visStart();
  // 🧩 Teigvelger og Teiger-kortet
  document.addEventListener('click', (e) => {
    const st = e.target.closest('[data-teig-steg]'); if (st) { stegTeig(Number(st.dataset.teigSteg)); return; }
    const r = e.target.closest('tr[data-teig]'); if (r) velgTeig(r.dataset.teig === aktivTeig ? null : r.dataset.teig);
  });
  document.addEventListener('keydown', (e) => { const r = e.target.closest?.('tr[data-teig]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); velgTeig(r.dataset.teig); } });
  document.addEventListener('change', (e) => { if (e.target.matches('[data-teig-velg]')) velgTeig(e.target.value || null); });
  $('#innsiktListe').addEventListener('click', (e) => { const k = e.target.closest('[data-innsikt]'); if (k) utforHandling(k.dataset.innsikt); });
  // Skjul eller vis panelet. Når det er skjult, viser et trykk hvor som helst på stripen det igjen.
  const settPanelSkjult = (skjult) => {
    document.body.classList.toggle('panel-skjult', skjult);
    const k = $('#panelLukk'); k.title = skjult ? 'Vis panelet' : 'Skjul panelet'; k.setAttribute('aria-label', k.title); k.setAttribute('aria-expanded', String(!skjult));
    setTimeout(() => kart.invalidateSize(), 320);
  };
  $('#panelLukk').addEventListener('click', (e) => { e.stopPropagation(); settPanelSkjult(!document.body.classList.contains('panel-skjult')); });
  $('#panel').addEventListener('click', () => { if (document.body.classList.contains('panel-skjult') && !erMobil()) settPanelSkjult(false); });
  $('#temaBtn').addEventListener('click', () => {
    const naa = document.documentElement.dataset.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const ny = naa === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = ny;
    try { localStorage.setItem('skogiq-tema', ny); } catch { /* valgfritt */ }
    endret({ kart: true });
  });
  // Bunnark på mobil: klikk på hanken bytter høyde, dra for å justere.
  const hank = $('#arkHank'); const panel = $('#panel');
  const nivaer = ['lav', 'halv', 'hoy'];
  let dra = null;
  hank.addEventListener('pointerdown', (e) => { dra = { y: e.clientY, h: panel.getBoundingClientRect().height, flyttet: false }; hank.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
  hank.addEventListener('pointermove', (e) => {
    if (!dra) return;
    const dy = dra.y - e.clientY;
    if (Math.abs(dy) > 4) dra.flyttet = true;
    panel.style.height = `${Math.max(90, Math.min(window.innerHeight - 70, dra.h + dy))}px`;
  });
  hank.addEventListener('pointerup', () => {
    if (!dra) return;
    panel.style.transition = ''; const h = panel.getBoundingClientRect().height; panel.style.height = '';
    if (!dra.flyttet) settArk(nivaer[(nivaer.indexOf(panel.dataset.ark) + 1) % nivaer.length]);
    else { const andel = h / panel.parentElement.getBoundingClientRect().height; settArk(andel < 0.3 ? 'lav' : andel < 0.72 ? 'halv' : 'hoy'); }
    dra = null;
  });
  // Versjon og utvikler
  for (const el of $$('[data-om-app]')) el.innerHTML = `<div class="om-kort"><b>🌲 ${OM.tittel}</b><p>${OM.kort}</p><p><a href="#" data-om-vis>Les mer</a> · Kontakt: ${kontaktHtml()}</p></div><b>${APPNAVN}</b> versjon ${VERSJON} <span>(${UTGITT})</span> · <a href="#" data-hva-nytt>Hva er nytt?</a> · <a href="#" data-hjelp="kom-i-gang">Brukerveiledning</a><br>Utviklet av ${UTVIKLER}<br><span data-bruker-info></span><a href="#" data-logg-ut>Logg ut</a><br><label class="sprak-valg">🌐 Språk / Language <select data-sprak-velg></select></label>`;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-om-vis]')) { e.preventDefault(); visOm(); } });
  visBruker();
  $('#railVersjon').textContent = `v${VERSJON}`; $('#railVersjon').title = `${signatur()} – klikk for å se hva som er nytt`;
  visNyttSidenSist();
  initKommando({ hentValg: kommandoValg });
  $('#genSkjema').addEventListener('submit', startGenerering);
  sokVisning = initSok({
    hentPlan: () => S, endret, melding, nyId, velgBestand: (id) => velgBestand(id), oppdaterListe: () => tegnBestandTabell(),
    uthev: (ider) => { uthevet = new Set(ider); oppdaterStiler(); },
    zoomTil: (ider) => { const l = ider.map((id) => lagPerBestand.get(id)).filter(Boolean); if (l.length) kart.fitBounds(L.featureGroup(l).getBounds(), { ...synligPadding(kart, 40), maxZoom: 16 }); },
  });
  sokVisning.tegn();
  egneLagVisning = initEgneLag({ L, kart, lagKontroll: () => lagKontroll, hentPlan: () => S, endret, melding, nyId, panel: $('#egneLagPanel') });
  egneLagVisning.oppdater();
  transportVisning = initTransport({ kart, hentPlan: () => S, endret, melding, settKartKlikk: (fn) => { kartKlikk = fn; }, padding: () => synligPadding(kart, 40) });
  veiVisning = initVeier({
    kart, hentPlan: () => S, endret, melding, nyId,
    settKartKlikk: (fn) => { kartKlikk = fn; },
    hentKartKlikk: () => (linjeTegning ? kartKlikk : null),
    erAktiv: () => aktivFaneNavn() === 'veier',
    visBestand: (id) => { velgBestand(id); visFane('bestand'); },
  });
  utvalgVisning = lagUtvalgUi({
    hentPlan: () => S, endret, melding, inn, iAar: IAAR, oppdaterKart: oppdaterStiler, lastNed, filnavn: (n) => filnavn(n),
    velgBestand: (id) => velgBestand(id), visFane: (n) => visFane(n),
    apneOppdrag: (id) => { visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.apne(id); },
    vedPlukk: (paa) => { if (paa && tiltaksutvalgVisning?.plukker()) tiltaksutvalgVisning.settPlukk(false); },
  });
  tiltaksutvalgVisning = lagTiltaksutvalgUi({
    hentPlan: () => S, endret: () => { endret({ kart: true }); tegnTiltaksflater(); }, melding, inn, iAar: IAAR, oppdaterKart: oppdaterStiler, lastNed, filnavn: (n) => filnavn(n), nyId,
    visBestand: (id) => velgBestand(id), visPanel: () => { visFane('tiltak'); visTiltakVisning('plan'); },
    apneOppdrag: (id) => { visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.apne(id); },
    filterType: () => $('#tiltakFilterType').value,
    tegnFlate: ({ tittel }) => tegnFlateOverEiendom(tittel), endreFlate: (b, t) => endreTiltaksflate(b, t),
    vedPlukk: (paa) => { if (paa && utvalgVisning?.plukker()) utvalgVisning.settPlukk(false); if (paa && valgModus) settValgModus(false); },
  });
  pefcVisning = initPefc({
    kart, hentPlan: () => S, endret, melding, nyId,
    settKartKlikk: (fn) => { kartKlikk = fn; },
    visBestand: (id) => { velgBestand(id); visFane('bestand'); },
    hentData: hentDataForAktivPlan,
    visRapport: (type, o) => visRapport(type, o),
  });
  skogbrandVisning = initSkogbrand({
    kart, hentPlan: () => S, endret, melding, nyId, iAar: IAAR, lastKlipping, skalerBilde,
    aapneKommunesim: (k) => { visFane('kommune'); kommuneVisning?.simulerFraVarsel(k); },
    settKartKlikk: (fn) => { kartKlikk = fn; },
    visBestand: (id) => { velgBestand(id); visFane('bestand'); },
    hentPosisjon: () => sistePos || (valgtPunkt ? { lat: valgtPunkt.getLatLng().lat, lon: valgtPunkt.getLatLng().lng } : null),
  });
  skifteplanVisning = initSkifteplan({
    kart, hentPlan: () => S, endret, melding, nyId, iAar: IAAR, vedUnderfane,
    settKartKlikk: (fn) => { kartKlikk = fn; },
    // Jordbruksfigurer fra AR5: bruker figurene i planen hvis de finnes, ellers hentes AR5 for eiendommen.
    hentJordbruk: async (logg) => ((S.markslag || []).some((f) => f.kategori === 'jordbruk') ? S.markslag : lastAr5(logg)),
    hentKlipping: lastKlipping,
    lagInndeling: async (logg) => {
      const fig = (S.markslag || []).some((f) => f.kategori === 'jordbruk') ? S.markslag : await lastAr5(logg);
      const klipping = await lastKlipping();
      let jordsmonn = [];
      if (klipping && fig.some((f) => f.kategori === 'jordbruk')) { logg('Henter jordsmonn …'); jordsmonn = await hentJordsmonnFlater(jordbruksBoks(fig), { logg }).catch(() => []); }
      return lagSkifteinndeling(fig, { klipping, jordsmonn, iAar: IAAR, nyId });
    },
  });
  andreVisning = initFlereEiendommer({
    L, kart, hentPlan, listPlaner, hentVerdi, lagreVerdi, aktivId: () => S.planId, aapnePlan,
    padding: () => synligPadding(kart, 20), endretSynlig: () => tegnLegend(), opptatt: () => !!(kartKlikk || deling || tegning),
  });
  lagKontroll.addOverlay(andreVisning.lag, 'Andre eiendommer (mine planer)');
  andreVisning.start().then(() => tegnPlanListe());
  kslVisning = initKsl({ hentPlan: () => S, endret, melding, nyId, iAar: IAAR, visFane });
  klimaVisning = initKlima({ hentPlan: () => S, endret, iAar: IAAR });
  tilskuddVisning = initTilskudd({ hentPlan: () => S, endret, iAar: IAAR });
  eudrVisning = initEudr({ hentPlan: () => S, endret, melding, nyId, iAar: IAAR, apneOppdrag: (id, fane) => { if (!(S.oppdrag || []).some((o) => o.id === id)) { melding('Oppdraget finnes ikke lenger.'); return; } visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.apne(id, fane); } });
  karbonVisning = initKarbon({
    hentPlan: () => S, endret, melding, iAar: IAAR, visFane,
    uthev: (ider) => { uthevet = new Set(ider); oppdaterStiler(); },
    visBestander: (ider) => {
      const lag = ider.map((id) => lagPerBestand.get(id)).filter(Boolean); if (!lag.length) return;
      kart.fitBounds(L.featureGroup(lag).getBounds(), { maxZoom: 16, ...synligPadding(kart, 40) });
      if (erMobil()) settArk('halv');
    },
  });
  // Hogstmaskindata (HPR) mot SR16 i Data-fanen (hpr-sr16-ui.js).
  hprVisning = initHprSr16({ hentPlan: () => S, endret, melding, visKartlag: visStanfordLag, visBestand: (id) => { if (S.bestand.some((b) => b.id === id)) velgBestand(id); } });
  // Ajourføring av planen fra hogstmaskindata (ajourforing-ui.js) – i Data-fanen og i oppdragets Maskin-fane.
  ajourVisning = lagAjourforingUi({
    hentPlan: () => S, endret, melding, iAar: IAAR, lastPC: lastKlipping, lastTurf, visKart: visHogstdataLag,
    visBestander: (ider) => { const lag = ider.map((id) => lagPerBestand.get(id)).filter(Boolean); if (lag.length && erMobil()) settArk('halv'); },
  });
  tegnAjourPanel();
  // Nettverk (nettverk-ui.js): koblinger mellom skogeiere, innkjøpere og entreprenører, med chat.
  nettverk = lagNettverk({
    rot: () => $('#nettverkPanel'), melding, innlogget: () => !!innloggetBruker()?.registrering,
    // Kommunene der brukeren har skog: åpen plan og planene på enheten (serveren legger til skyen og profilen).
    skogKommuner: async () => [...(S?.eiendom?.kommune || S?.eiendom?.kommunenr ? [{ nr: S.eiendom.kommunenr || '', navn: S.eiendom.kommune || '' }] : []), ...(await listPlaner()).filter((p) => p.kommunenr).map((p) => ({ nr: p.kommunenr, navn: '' }))],
    merke: (n) => { const m = $('#nettverkMerke'); if (m) { m.hidden = !n; m.textContent = n > 9 ? '9+' : String(n || ''); } },
    // «Se og sammenlign» på et svar: oppdraget med forespørselen i den åpne planen
    apneNettverk: () => { visFane('nettverk'); if (erMobil()) settArk('halv'); },
    apneTilbud: (rid) => { const o = (S?.oppdrag || []).find((x) => x.tilbud?.relay?.id === rid); if (!o) { melding('Forespørselen hører til en annen plan. Åpne den planen og se under Tiltak › Oppdrag.', 'feil'); return; } visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.apne(o.id, 'utforer'); },
  });
  const startNettverk = (meg) => {
    if (!meg?.registrering) return; nettverk.start();
    // Ny skogeier (registrert i logginn.html): tilby kobling til innkjøpere, entreprenører og rådgivere med en gang.
    let ny = null; try { ny = localStorage.getItem('skogiq-ny-skogeier'); if (ny) localStorage.removeItem('skogiq-ny-skogeier'); } catch { /* privat modus */ }
    if (ny && ny === meg.bruker) (async () => { for (let i = 0; i < 60 && document.querySelector('dialog[open]'); i++) await new Promise((ok) => setTimeout(ok, 1000)); nettverk.komIGang(); })();
  };
  if (innloggetBruker()) startNettverk(innloggetBruker()); else window.addEventListener('skogiq-innlogget', (e) => startNettverk(e.detail), { once: true });
  // «📨 Be om tilbud» – den enkle veien til et oppdrag med tilbudsforespørsel (tilbud-hurtig.js).
  hurtigTilbud = lagHurtigTilbud({
    hentPlan: () => S, endret, melding, okonomi: tiltakOkonomi, iAar: IAAR, nyId,
    tiltakNavn: (k) => TILTAKSTYPER[k]?.navn || k,
    kontakt: () => { const m = innloggetBruker(); return m ? { navn: m.navn || '', epost: m.epost || '', telefon: m.profil?.telefon || '' } : null; },
    apneOppdrag: (id, fane) => { visFane('tiltak'); visTiltakVisning('oppdrag'); oppdragVisning?.apne(id, fane); },
    apneNettverk: () => visFane('nettverk'),
  });
  document.addEventListener('click', (e) => { const k = e.target.closest('[data-be-om-tilbud]'); if (!k) return; e.preventDefault(); hurtigTilbud.start({ tiltakId: k.dataset.tiltakId || null, type: k.dataset.type || null }); });
  oppdragVisning = initOppdrag({
    hentPlan: () => S, endret, melding, okonomi: tiltakOkonomi, settUtfort,
    tiltakNavn: (k) => TILTAKSTYPER[k]?.navn || k,
    uthev: (ider) => { uthevet = new Set(ider); oppdaterStiler(); },
    visBestander: (ider) => {
      const lag = ider.map((id) => lagPerBestand.get(id)).filter(Boolean); if (!lag.length) return;
      kart.fitBounds(L.featureGroup(lag).getBounds(), { maxZoom: 16, ...synligPadding(kart, 40) });
      if (erMobil()) settArk('halv');
    },
    startValg: (o) => { visTiltakVisning('plan'); settValgModus(true, o); },
    visKartlag: visStanfordLag, visDriftsveg: visDriftsvegLag, visSkilt: visSkiltLag, ajourforing: ajourVisning,
    nyId, iAar: IAAR, apneEudr: () => visFane('eudr'),
  });
  $('#tiltakVisning').addEventListener('click', (e) => { const b = e.target.closest('[data-tv]'); if (b) visTiltakVisning(b.dataset.tv); });
  $('#velgTiltakBtn').addEventListener('click', () => settValgModus(!valgModus));
  $('#valgLinje').addEventListener('change', (e) => { if (e.target.matches('[data-valg-type]')) settKartType(e.target.value); });
  $('#valgLinje').addEventListener('click', (e) => {
    const k = e.target.closest('[data-valg]')?.dataset.valg; if (!k) return;
    if (k === 'avbryt') { if (kartUtvalg && harEndringer(kartUtvalg) && !confirm('Avbryte? Nye tiltak og tegnede flater fra valget forkastes.')) return; settValgModus(false); }
    if (k === 'lag') lagOppdragFraValg();
    if (k === 'tegn') tegnUtvalgsflate();
    if (k === 'angre' && kartUtvalg) { if (angreUtvalg(kartUtvalg)) melding('Angret.'); endret({ kart: true }); tegnTiltaksflater(); }
    if (k === 'alle') { $$('#tiltakListe .velg-tiltak:not(:disabled)').forEach((c) => { c.checked = true; valgteTiltak.add(c.closest('.tiltak-rad').dataset.tiltak); c.closest('.tiltak-rad').classList.add('valgt'); }); tegnValgLinje(); oppdaterStiler(); }
  });
  aiVisning = initAssistent({
    hentPlan: () => S, iAar: IAAR,
    hentKontekstData: () => ({ profil: innloggetBruker()?.profil || null, pefcFunn: pefcVisning?.funn() || [], verdi: S.bestand.length ? verdiberegning(S, { ...STANDARD_VERDI, ...S.verdi }, { iAar: IAAR, utenProduksjonIder: utenProduksjon(S) }) : null }),
    visBestand: (id) => { velgBestand(id); if (erMobil()) settArk('lav'); },
  });
  verdiVisning = initVerdi({
    hentPlan: () => S, endret: () => { lagreSnart(); tegnOversikt(); }, melding, iAar: IAAR,
    hentSsb: () => hentDataForAktivPlan(['ssb']),
    visBestand: (id) => { velgBestand(id); visFane('bestand'); },
  });
  // SkogIQ Skogkarakter (skogkarakter-ui.js): hvor godt og bærekraftig skogen drives – øverst i Oversikt.
  skogkarakter = initSkogkarakter({ rot: () => $('#skogkarakter'), hentPlan: () => S, endret: () => lagreSnart(), melding, iAar: IAAR, visBestand: (id) => { visFane('bestand'); velgBestand(id); } , del: () => sosialDeling?.apne('skogkarakter') });
  sosialDeling = lagDeling({ hentPlan: () => S, skogkarakter: () => skogkarakter?.resultat?.(), melding, inn, iAar: IAAR });
  // Landbrukstakst (landbrukstakst-ui.js): beregnet verdivurdering av hele eiendommen – konsesjon, odel og åsete.
  takstVisning = initLandbrukstakst({ rot: () => $('#landbrukstakst'), hentPlan: () => S, endret: () => { lagreSnart(); }, melding, nyId, iAar: IAAR });
  // Felles læring om tømmerpriser (tommerraad-ui.js): sammenstilt statistikk til rådet i bestandspanelet.
  lastTommerpriser().then((ny) => { if (ny && valgtId) visDetalj(); });
  // Del skogdata med tømmerkjøpere (tommerkjoper-ui.js) – øverst i Verdi-fanen.
  tommerVisning = initTommerkjoper({
    rot: () => $('#tommerDeling'), hentPlan: () => S, endret: () => lagreSnart(), melding, inn, iAar: IAAR,
    tiltakNavn: (k) => TILTAKSTYPER[k]?.navn || k,
    kontakt: () => { const m = innloggetBruker(); return m ? { navn: m.navn || '', epost: m.epost || '', telefon: m.profil?.telefon || '' } : null; },
    visBestander: (ider) => {
      const lag = ider.map((id) => lagPerBestand.get(id)).filter(Boolean); if (!lag.length) { melding('Ingen bestand med kartgeometri er valgt.'); return; }
      kart.fitBounds(L.featureGroup(lag).getBounds(), { maxZoom: 16, ...synligPadding(kart, 40) });
      if (erMobil()) settArk('halv');
    },
  });
  arcgisVisning = lagArcgisUi({ hentPlan: () => S, endret, melding }); arcgisVisning.tegn();
  kommuneVisning = initKommune({ kart, melding, innstillinger: inn, lastKommuner, finnKommune, lagPlanFor, visRapportHtml });
  $('#genKommune').addEventListener('focus', lastKommuner, { once: true });
  $('#planListe').addEventListener('change', async (e) => {
    const rad = e.target.closest('.plan-rad'); if (!rad || !e.target.matches('[data-arealplan-kart]')) return;
    andreVisning.settSynlig(rad.dataset.plan, e.target.checked);
    if (e.target.checked) await andreVisning.zoomAlle(S.bestand.length ? bboxFor() : null);
    tegnPlanListe();
  });
  $('#planListe').addEventListener('click', async (e) => {
    const alle = e.target.closest('[data-plan-alle]')?.dataset.planAlle;
    if (alle === 'vis') { await andreVisning.settAlle(true); await andreVisning.zoomAlle(bboxFor()); tegnPlanListe(); return; }
    if (alle === 'skjul') { await andreVisning.settAlle(false); tegnPlanListe(); return; }
    if (alle === 'zoom') { await andreVisning.zoomAlle(bboxFor()); if (erMobil()) settArk('halv'); return; }
    const rad = e.target.closest('.plan-rad'); const h = e.target.dataset.planHandling; if (!rad || !h) return;
    if (h === 'aapne') aapnePlan(rad.dataset.plan);
    if (h === 'mobil') tilMobil(rad.dataset.plan);
    if (h === 'versjoner') visSkyVersjoner(rad.dataset.plan);
    if (h === 'slett') {
      const navn = rad.querySelector('.navn').firstChild.textContent;
      if (!confirm(sky.aktiv ? `Slette planen «${navn}»? Den slettes på alle enhetene dine, men kan gjenopprettes fra papirkurven i 30 dager.` : `Slette planen «${navn}»? Dette kan ikke angres.`)) return;
      await slettPlan(rad.dataset.plan); andreVisning?.glem(rad.dataset.plan);
      if (sky.aktiv) skyKlient.slett(rad.dataset.plan).catch(() => {});
      if (rad.dataset.plan === S.planId) S.planId = null;
      tegnPlanListe();
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-til-mobil]')) { tilMobil(); return; }
    const go = e.target.closest('[data-gaa-omrade]'); if (go) { e.preventDefault(); settOmrade(go.dataset.gaaOmrade, { gaa: true }); return; }
    const g = e.target.closest('[data-gaa]'); if (g) { e.preventDefault(); if (g.classList.contains('logo')) visStart(); else visFane(g.dataset.gaa); }
    const v = e.target.closest('[data-vis]'); if (v) { e.preventDefault(); velgBestand(v.dataset.vis); visFane('bestand'); }
  });
  $('#fargeEtter').addEventListener('change', () => { const v = $('#fargeEtter').value; if (v === 'framskrevet') visFane('framskriving'); if (v === 'flater') { flaterApen = true; visFane('tiltak'); } oppdaterStiler(); });
  $('#melding').addEventListener('click', () => { $('#melding').hidden = true; clearTimeout(meldingTimer); });
  $('#kartLegend').addEventListener('click', (e) => { if (e.target.closest('.legend-knapp')) { legendLukket = !legendLukket; try { localStorage.setItem(LEGEND_LS, legendLukket ? 'lukket' : 'apen'); } catch { /* privat modus */ } tegnLegend(); } });
  L.DomEvent.disableClickPropagation($('#kartLegend'));
  L.DomEvent.disableClickPropagation($('.kartverktoy'));
  L.DomEvent.disableClickPropagation($('#tegnHjelp'));
  // ✏ Tegn-menyen: bestand, traktorvei eller sti. Menyen plasseres under knappen (verktøylinjen kan rulles på mobil).
  const tegnMeny = $('#tegnMeny'); document.body.append(tegnMeny); // utenfor verktøylinjen (backdrop-filter og rulling klipper ellers menyen)
  const lukkTegnMeny = () => { tegnMeny.hidden = true; $('#tegnBtn').setAttribute('aria-expanded', 'false'); };
  $('#tegnBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!tegnMeny.hidden) { lukkTegnMeny(); return; }
    const r = $('#tegnBtn').getBoundingClientRect();
    tegnMeny.style.top = `${Math.round(r.bottom + 6)}px`; tegnMeny.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - 268)))}px`;
    tegnMeny.hidden = false; $('#tegnBtn').setAttribute('aria-expanded', 'true'); tegnMeny.querySelector('button')?.focus();
  });
  tegnMeny.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tegn]')?.dataset.tegn; if (!t) return;
    lukkTegnMeny(); maaling?.stopp();
    if (t === 'bestand') { stoppLinjeTegning(); startTegning(); } else startLinjeTegning(t);
  });
  document.addEventListener('click', (e) => { if (!tegnMeny.hidden && !e.target.closest('.tegn-velger, #tegnMeny')) lukkTegnMeny(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!tegnMeny.hidden) lukkTegnMeny(); else if (linjeTegning) stoppLinjeTegning(); } });
  $('#linjeFerdig').addEventListener('click', fullforLinjeTegning);
  $('#linjeAvbryt').addEventListener('click', stoppLinjeTegning);
  $('#linjeAngre').addEventListener('click', angreLinjepunkt);
  kart.on('dblclick', () => { if (linjeTegning && linjeTegning.punkter.length >= 2) fullforLinjeTegning(); });
  // Måleverktøy (maaling-ui.js): lengde, areal og volum per treslag i kartet.
  maaling = lagMaaling({
    L, kart, rot: () => $('#maalePanel'), hentPlan: () => S, lastPC: lastKlipping, melding,
    settKartKlikk: (fn) => { kartKlikk = fn; },
    visBestand: (id) => { if (S.bestand.some((b) => b.id === id)) { velgBestand(id); visFane('bestand'); } },
  });
  // Georeferert kartbilde (kartbilde-ui.js): dra ut en rute og last ned JPG med verdensfil og projeksjon.
  const kartbilde = lagKartbilde({
    L, kart, rot: () => $('#bildePanel'), hentPlan: () => S, fargeFor, melding, lastNed, app: APPNAVN,
    fargeNavn: () => { const v = $('#fargeEtter'); return v.value ? v.options[v.selectedIndex]?.text || '' : ''; },
    legende: () => fargePoster(),
    // Kulturminnekartet tillater ikke CORS: hentes via serveren (kulturminne-proxy.js), så det kommer med i bildet og PDF-en.
    wmsMellomledd: (url) => (url === KULTUR.KART.url ? `${SYNK_API}/api/kulturminner/wms` : null),
    kartlag: () => kartlagInfo(),
    planNavn: () => S.eiendom?.navn || 'kartbilde',
    settKartKlikk: (fn) => { kartKlikk = fn; },
  });
  $('#bildePanel').addEventListener('click', kartbilde.klikk); $('#bildePanel').addEventListener('change', kartbilde.endre);
  $('#bildeBtn').addEventListener('click', () => { if (kartbilde.aktiv()) { kartbilde.stopp(); return; } if (maaling.aktiv()) maaling.stopp(); if (tegning) stoppTegning(); if (deling) stoppDeling(); avsluttGrenseRedigering(); kartbilde.start(); if (erMobil()) settArk('lav'); });
  $('#maalBtn').addEventListener('click', () => { if (maaling.aktiv()) { maaling.stopp(); return; } if (kartbilde.aktiv()) kartbilde.stopp(); if (tegning) stoppTegning(); if (deling) stoppDeling(); avsluttGrenseRedigering(); maaling.start('areal'); if (erMobil()) settArk('lav'); });
  document.addEventListener('click', (e) => {
    const k = e.target.closest('[data-r-handling]'); if (!k) return;
    const type = k.dataset.rapport; const h = k.dataset.rHandling;
    if (h === 'vis') visRapport(type); else if (h === 'pdf') visRapport(type, { skrivUt: true }); else if (h === 'csv') lastNedRapportCsv(type);
  });
  $('#fane-rapporter').addEventListener('change', (e) => { if (e.target.id === 'rapportAar') rapportAar = Number(e.target.value); });
  $('#rapportVelg').addEventListener('change', (e) => visRapport(e.target.value));
  $('#rapportSkriv').addEventListener('click', () => $('#rapportRamme').contentWindow.print());
  $('#rapportCsv').addEventListener('click', () => (aapenRapport?.egen ? aapenRapport.csv?.() : lastNedRapportCsv(aapenRapport)));
  $('#rapportLukk').addEventListener('click', () => { $('#rapportVisning').hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#rapportVisning').hidden) $('#rapportVisning').hidden = true; });
  $('#delFerdig').addEventListener('click', fullforDeling);
  $('#delAvbryt').addEventListener('click', stoppDeling);
  $('#delAngrePunkt').addEventListener('click', () => { if (deling?.punkter.length) { deling.punkter.pop(); tegnDeling(); } });
  L.DomEvent.disableClickPropagation($('#delHjelp'));
  kart.on('dblclick', () => { if (deling?.res?.deler) fullforDeling(); });
  document.addEventListener('keydown', (e) => {
    if (!deling || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Escape') stoppDeling();
    else if (e.key === 'Enter') fullforDeling();
    else if (e.key === 'Backspace' && deling.punkter.length) { e.preventDefault(); deling.punkter.pop(); tegnDeling(); }
  });
  $('#tegnFerdig').addEventListener('click', fullforTegning);
  $('#tegnAvbryt').addEventListener('click', stoppTegning);
  $('#posBtn').addEventListener('click', () => { visFane('felt'); if (gpsWatch === null) startGps(); });

  $('#bestandFilterHk').innerHTML += HOGSTKLASSER.map((h) => `<option value="${h}">HK ${HK_ROMERTALL[h]}</option>`).join('');
  $('#bestandFilterTs').innerHTML += Object.entries(TRESLAG).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  ['#bestandSok', '#bestandFilterHk', '#bestandFilterTs'].forEach((s) => $(s).addEventListener('input', tegnBestandTabell));
  $('#bestandTabell thead').addEventListener('click', (e) => {
    const f = e.target.dataset.sort; if (!f) return;
    sortering = { felt: f, retning: sortering.felt === f ? -sortering.retning : 1 };
    tegnBestandTabell();
  });
  $('#bestandTabell tbody').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    if (e.target.closest('.utv-kol')) { const cb = e.target.matches('[data-utv-rad]') ? e.target : null; if (cb) utvalgVisning?.sett([tr.dataset.id], cb.checked); return; }
    velgBestand(tr.dataset.id);
  });
  $('#bestandTabell thead').addEventListener('change', (e) => { if (e.target.id === 'utvAlle') utvalgVisning?.sett(bestandRaderVist, e.target.checked); });
  // Lister og tabeller ↔ kart (se BESTAND_ATTR). Bare med mus – på berøringsskjerm brukes «Kart»-knappene.
  document.addEventListener('mouseover', (e) => { if (e.pointerType === 'touch' || !lagPerBestand.size) return; settHover(bestandIdFra(e.target)); });
  document.addEventListener('mouseleave', () => settHover(null));

  $('#tiltakFilterType').innerHTML += Object.entries(TILTAKSTYPER).map(([k, v]) => `<option value="${k}">${v.navn}</option>`).join('');
  ['#tiltakFilterStatus', '#tiltakFilterType'].forEach((s) => $(s).addEventListener('change', tegnTiltak));
  $('#foreslaBtn').addEventListener('click', () => { const k = $('.motor-kort'); if (k) { k.open = true; k.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });
  $('#motorPanel').addEventListener('click', (e) => {
    if (e.target.id === 'motorKjor') kjorMotor({ prinsipp: $('[name="motorPrinsipp"]:checked')?.value || 'balansert', horisont: Number($('#motorHorisont').value), erstatt: $('#motorErstatt').checked });
    handterEndring(e);
    const fy = e.target.closest('[data-fy]')?.dataset.fy;
    if (fy === 'kart') { const lag = [...new Set((S.tiltaksforslag || []).map((t) => t.bestandId))].map((id) => lagPerBestand.get(id)).filter(Boolean); if (lag.length) { kart.fitBounds(L.featureGroup(lag).getBounds(), { maxZoom: 16, ...synligPadding(kart, 40) }); if (erMobil()) settArk('lav'); } return; }
    if (fy) { const n = fy === 'alle' ? FY.godtaForslag(S) : FY.forkastForslag(S); endret(); if (valgtId) visDetalj(); melding(fy === 'alle' ? `${n} tiltak lagt inn i planen.` : `${n} forslag forkastet.`); return; }
    const fa = e.target.closest('[data-fl-aar]'); if (fa) { flAarValgt = Number(fa.dataset.flAar); tegnFlater(); }
    if (e.target.closest('[data-fl-kart]')) { $('#fargeEtter').value = 'flater'; oppdaterStiler(); tegnLegend(); if (erMobil()) settArk('lav'); }
  });
  $('#motorPanel').addEventListener('toggle', (e) => { if (e.target.classList?.contains('flater-kort')) flaterApen = e.target.open; }, true);
  $('#motorPanel').addEventListener('input', (e) => {
    if (e.target.id === 'flAar') { const t = flaterCache.t; if (t) { flAarValgt = t.aar[Number(e.target.value)]?.aar ?? IAAR; tegnFlater(); $('#flAar')?.focus(); } }
  });
  $('#motorPanel').addEventListener('change', (e) => {
    if (e.target.matches('[data-fy-modus]')) { settForyngelseModus(e.target.value); return; }
    if (e.target.id === 'markaGrense' || e.target.id === 'markaFlytte') {
      const g = Number($('#markaGrense').value) || null; const k = Number(String($('#markaFlytte').value).replace(/\s/g, ''));
      S.markaFlate = { ...(S.markaFlate || {}), grense: g, flytteKost: Number.isFinite(k) && k >= 0 ? k : MARKAFORSKRIFT.MARKAFORSKRIFT.flytteKost };
      endret(); melding('Lagret. Kjør tiltaksmotoren på nytt for å bruke de nye verdiene.');
    }
    if (e.target.name === 'motorPrinsipp') { motorForhand = { horisont: Number($('#motorHorisont')?.value) || 30, erstatt: $('#motorErstatt')?.checked ?? true, ...(motorForhand || S.motor || {}), prinsipp: e.target.value }; tegnTiltak(); }
  });
  ['#tiltakListe', '#forslagListe', '#nesteTiltak', '#bestandDetalj', '#motorPanel'].forEach((s) => $(s).addEventListener('click', handterTiltakKlikk));
  // Faner i bestandspanelet: bytt uten å tegne på nytt (skjemaer og fokus beholdes). Fanen huskes mellom bestand.
  $('#bestandDetalj').addEventListener('click', (e) => {
    const f = e.target.closest('[data-bd-fane]'); if (!f) return;
    const boks = $('#bestandDetalj'); visDetalj.fane = f.dataset.bdFane;
    boks.querySelectorAll('.bd-faner [data-bd-fane]').forEach((x) => { const a = x.dataset.bdFane === visDetalj.fane; x.classList.toggle('aktiv', a); x.setAttribute('aria-selected', a); });
    boks.querySelectorAll('[data-bd-panel]').forEach((x) => { x.hidden = x.dataset.bdPanel !== visDetalj.fane; });
    if (visDetalj.fane === 'satellitt') { const st = $('#satStripe'); const b = finnBestand(valgtId); if (st && !st.innerHTML && b) st.innerHTML = bestandStripeHtml(b); }
    if (f.classList.contains('bd-merke')) boks.querySelector('.bd-faner')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  $('#bestandDetalj').addEventListener('click', handterEndring);

  $('#frPeriode').addEventListener('change', () => { frResultat = null; tegnFramskriving(); });
  $('#frFolgPlan').addEventListener('change', () => { frResultat = null; tegnFramskriving(); });
  $('#frAar').addEventListener('input', () => {
    if ($('#fargeEtter').value !== 'framskrevet') $('#fargeEtter').value = 'framskrevet';
    tegnFramskriving();
  });

  $('#gpsBtn').addEventListener('click', startGps);
  $('#regSkjema').addEventListener('submit', lagreRegistrering);
  $('#regSkjema [name="kategori"]')?.addEventListener('change', visRelaskopSkjema);
  $('#regRelaskop')?.addEventListener('click', (e) => { if (RKUI.handterKlikk(e, rkMaaling)) { RKUI.lesHoyde($('#regRelaskop'), rkMaaling); RKUI.oppdaterSkjema($('#regRelaskop'), rkMaaling, rkBestand()); } });
  $('#regRelaskop')?.addEventListener('input', (e) => { if (e.target.dataset.rkHoyde !== undefined) { RKUI.lesHoyde($('#regRelaskop'), rkMaaling); RKUI.oppdaterSkjema($('#regRelaskop'), rkMaaling, rkBestand()); } });
  $('#regListe').addEventListener('click', (e) => {
    const rad = e.target.closest('.reg'); const h = e.target.dataset.reg; if (!rad || !h) return;
    const r = S.registreringer.find((x) => x.id === rad.dataset.id);
    if (h === 'vis') kart.setView([r.lat, r.lon], 17);
    if (h === 'slett' && confirm('Slette registreringen?')) { merkSlettet(S, 'registreringer', r.id); S.registreringer = S.registreringer.filter((x) => x !== r); lagreSnart(); tegnRegistreringer(); }
  });

  $('#eiendomSkjema').addEventListener('input', (e) => {
    const f = e.target; S.eiendom[f.name] = f.type === 'number' ? Number(f.value) : f.value;
    tegnEiendom(); lagreSnart();
  });
  const sone = $('#slippSone');
  sone.addEventListener('dragover', (e) => { e.preventDefault(); sone.classList.add('over'); });
  sone.addEventListener('dragleave', () => sone.classList.remove('over'));
  sone.addEventListener('drop', (e) => { e.preventDefault(); sone.classList.remove('over'); importerFiler([...e.dataTransfer.files]); });
  $('#impFil').addEventListener('change', (e) => { importerFiler([...e.target.files]); e.target.value = ''; });
  $$('[data-eksport]').forEach((b) => b.addEventListener('click', () => eksporter(b.dataset.eksport)));
  $('#gjenopprettFil').addEventListener('change', async (e) => {
    const fil = e.target.files[0]; if (!fil) return;
    try {
      const data = JSON.parse(await fil.text());
      if (!Array.isArray(data.bestand)) throw new Error('Filen er ikke en sikkerhetskopi fra denne appen.');
      if (S.bestand.length && !confirm('Erstatte alle data med sikkerhetskopien?')) return;
      S = { ...S, ...data, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...data.innstillinger } };
      fjernDodved(); framskrivPlanTilIAar();
      valgtId = null; tegnEiendom(); tegnInnstillinger(); tegnRegistreringer(); endret({ kart: true, zoom: true });
      melding('Sikkerhetskopi gjenopprettet.');
    } catch (err) { melding(`Kunne ikke lese filen: ${err.message}`); }
    e.target.value = '';
  });
  $('#demoBtn').addEventListener('click', lastDemo);
  $$('[data-eksempel]').forEach((knapp) => knapp.addEventListener('click', async () => {
    try {
      const svar = await fetch(knapp.dataset.eksempel);
      if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
      const navn = knapp.dataset.eksempel.split('/').pop();
      await nyArbeidsplan({ navn: knapp.dataset.navn, kommune: knapp.dataset.kommune, gnrbnr: '', takstAar: IAAR });
      await importerFiler([new File([await svar.blob()], navn)], 'erstatt');
      tegnEiendom(); tegnRegistreringer(); visStart();
    } catch (e) { melding(`Kunne ikke hente planen: ${e.message}`); }
  }));
  $('#slettMineDataBtn')?.addEventListener('click', async () => (await import('./slett-data.js')).apneSlettAlleData());
  window.addEventListener('skogiq-tommer', () => { tommer = true; sky.aktiv = false; clearTimeout(lagreTimer); clearTimeout(skyTimer); clearTimeout(synkTimer); });
  window.addEventListener('skogiq-tommer-avbrutt', () => { tommer = false; if (innloggetBruker()) sky.aktiv = true; });
  kanal?.addEventListener('message', (m) => { if (m.data?.type === 'data-tomt') { tommer = true; sky.aktiv = false; clearTimeout(lagreTimer); setTimeout(() => { history.replaceState(null, '', 'index.html#ny-plan'); location.reload(); }, 600); } });
  $('#slettAltBtn').addEventListener('click', () => {
    if (!confirm('Slette alle bestand, tiltak og registreringer? Ta gjerne en sikkerhetskopi først.')) return;
    if (S.planId) { slettPlan(S.planId).then(tegnPlanListe); if (sky.aktiv) skyKlient.slett(S.planId).catch(() => {}); }
    S.bestand = []; S.registreringer = []; S.eiendom.grense = null; S.planId = null; valgtId = null; forslag = [];
    tegnRegistreringer(); endret({ kart: true });
  });
  $('#offlineBtn').addEventListener('click', lastNedOfflineKart);
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { tegnOversikt(); if (!$('#fane-framskriving').hidden) tegnFramskriving(); }, 200);
  });
  $('#innstSkjema').addEventListener('change', (e) => { settSti(S.innstillinger, e.target.dataset.sti, Number(e.target.value)); endret(); if (valgtId) visDetalj(); kommuneVisning?.oppdaterPriser(); });
  $('#hogstalderTabell').addEventListener('change', (e) => { settSti(S.innstillinger, e.target.dataset.sti, Number(e.target.value)); endret(); if (valgtId) visDetalj(); });
  $('#innstNullstill').addEventListener('click', () => { S.innstillinger = klon(STANDARD_INNSTILLINGER); tegnInnstillinger(); endret(); });
}

async function start() {
  initKart(); startStolper(); startJuletid(); // 🎄 bare 15. november – 23. desember
  kobleHendelser();
  const lagret = await hent();
  if (lagret) { S = { ...S, ...lagret, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...lagret.innstillinger } }; fjernDodved(); framskrivPlanTilIAar(); rettHogdIPlan(); setTimeout(ryddLikeNaboerIPlan, 1200); }
  tegnEiendom(); tegnInnstillinger(); tegnRegistreringer();
  endret({ kart: true, zoom: true });
  if (!lagret) lagreSnart();
  tegnPlanListe();
  if (!S.bestand.length) visFane('planer');
  else if (lesLs(START_LS, 'hjem') === 'hjem' && !location.hash) visFane('hjem'); // 🏠 startsiden per rolle
  sikreKantsone(); // 💧 kantsone mot vann for planer som mangler den
  setTimeout(() => sporDriftOmNodvendig(), 4000);
  setTimeout(() => (S.satAvvikVenter ? sjekkNyPlan() : sjekkNyeBilder()), 5000); // 🛰 nyere satellittbilder enn sist?
  setTimeout(sikreArtsfunn, 7000); setInterval(sikreArtsfunn, 3 * 3600e3); // 🦋 rødlistede artsfunn: ved start og jevnlig
  window.addEventListener('online', () => setTimeout(sikreArtsfunn, 3000)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(sikreArtsfunn, 3000); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  // Endringer fra SkogIQ Felt (registreringer, utførte tiltak) i planen som er åpen her: last planen inn på nytt.
  kanal?.addEventListener('message', async (m) => {
    if (m.data?.type !== 'plan-endret' || m.data.fra === 'full' || m.data.planId !== S.planId) return;
    const plan = await hentPlan(S.planId); if (!plan) return;
    S = { ...plan, innstillinger: { ...klon(STANDARD_INNSTILLINGER), ...plan.innstillinger } };
    fjernDodved(); stilleLagring = true; tegnRegistreringer(); endret({ kart: true });
    melding('Planen er oppdatert fra SkogIQ Felt.');
  });
  // Synkronisering med mobilen: når vinduet får fokus, når nettet kommer tilbake, og hvert minutt.
  synkAktiv();
  window.addEventListener('focus', () => synkAktiv());
  window.addEventListener('online', () => synkAktiv());
  setInterval(() => { if (document.visibilityState === 'visible') synkAktiv(); }, 60000);
  // Skylagring: alle planene når brukeren er innlogget, og den åpne planen etter hver endring (sky.js).
  if (innloggetBruker()) startSky(innloggetBruker()); else window.addEventListener('skogiq-innlogget', (e) => startSky(e.detail), { once: true });
  window.addEventListener('focus', () => skyAlle());
  window.addEventListener('online', () => skyAlle());
  setInterval(() => { if (document.visibilityState === 'visible') skyAktiv(); }, 60000);
  setInterval(() => { if (document.visibilityState === 'visible') skyAlle(); }, 5 * 60000);
  // Merkedager (merkedager.js): tydelig banner på dagen, også uten innlogging. Kommer etter velkomsten.
  visTema({ hentPlan: () => S, handlinger: {
    markfukt: () => { if (fuktLag && !kart.hasLayer(fuktLag)) { kart.addLayer(fuktLag); kart.fire('overlayadd', { layer: fuktLag, name: 'Markfuktighet' }); } if (erMobil()) settArk('lav'); melding('Markfuktighet (NIBIO) er slått på i kartet. Blått er vått.', 5000); },
    visBestander: (ider) => { const lag = ider.map((id) => lagPerBestand.get(id)).filter(Boolean); if (!lag.length) return; uthevet = new Set(ider); oppdaterStiler(); kart.fitBounds(L.featureGroup(lag).getBounds(), { maxZoom: 16, ...synligPadding(kart, 40) }); if (erMobil()) settArk('halv'); },
  } });
  // Velkomst etter innlogging (velkommen.js): én gang per dag per bruker.
  if (innloggetBruker()) visVelkomst(innloggetBruker()); else window.addEventListener('skogiq-innlogget', (e) => visVelkomst(e.detail), { once: true });
}

// ---------------------------------------------------------------- velkomst
async function visVelkomst(meg, { tving = false } = {}) {
  if (!meg?.bruker || $('#velkomst')) return;
  const nokkel = `skogiq-velkommen-${meg.bruker}`; const idag = new Date().toISOString().slice(0, 10);
  try { if (!tving && localStorage.getItem(nokkel) === idag) return; localStorage.setItem(nokkel, idag); } catch { /* privat modus */ }
  // Været ved eiendommen (midt i bestandene eller eiendomsgrensen)
  let v = null;
  const geom = [S.eiendom?.grense, ...S.bestand.map((b) => b.geometri)].filter(Boolean);
  if (geom.length) {
    try {
      const bb = bbox(geom); const { hentVaer } = await import('./skog3d-vaer.js'); const { geoTilUtm } = await import('./proj.js');
      v = await Promise.race([hentVaer(geoTilUtm((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, 33), { nveBase: `${SYNK_API}/api/nve` }), new Promise((ok) => setTimeout(() => ok(null), 6000))]);
    } catch { v = null; }
  }
  // Vent til andre dialoger (vilkår, roller, driftsområder) er lukket – velkomsten skal ikke legge seg oppå dem.
  for (let i = 0; i < 60 && document.querySelector('dialog[open]'); i++) await new Promise((ok) => setTimeout(ok, 1000));
  if ($('#velkomst')) return;
  const sted = S.eiendom?.navn || S.eiendom?.kommune || '';
  const w = lagVelkomst({ navn: meg.navn || meg.bruker, bruker: meg.bruker, S, v, sted });
  const el = document.createElement('section'); el.id = 'velkomst'; el.className = 'velkomst'; el.setAttribute('role', 'status');
  el.innerHTML = `<button type="button" class="velkomst-lukk" aria-label="Lukk">✕</button>
    <h2>${esc(w.tittel)} 👋</h2>
    <p class="velkomst-humor">${esc(w.humor)}</p>
    ${w.vaer ? `<p class="velkomst-vaer">🌦 ${esc(w.vaer)}${w.raad ? ` <b>${esc(w.raad)}</b>` : ''}</p>` : ''}
    <p class="velkomst-tiltak">🌲 ${esc(w.tiltak.tekst)}</p>
    <p class="velkomst-nettverk" data-velkomst-nett hidden></p>
    <div class="knapperad"><button type="button" class="knapp liten primar" data-velkomst="${w.tiltak.handling}">${w.tiltak.handling === 'planer' ? 'Lag skogbruksplan' : 'Se tiltakene'}</button><button type="button" class="knapp liten" data-velkomst="lukk">Til kartet</button></div>`;
  document.body.appendChild(el);
  const lukk = () => { el.classList.add('borte'); setTimeout(() => el.remove(), 250); };
  // Nettverket: skogeier ser hvor mange innkjøpere og entreprenører som finnes; aktører ser skogeiere og uleste meldinger.
  if (meg.registrering) (async () => {
    try {
      const r = await fetch(`${SYNK_API}/api/nettverk`, { credentials: 'same-origin' }); if (!r.ok) return; const d = await r.json(); const p = el.querySelector('[data-velkomst-nett]'); if (!p) return;
      const roller = d.roller || []; const s = d.statistikk || {}; const aktive = (d.koblinger || []).filter((k) => k.status === 'aktiv');
      const del = [];
      if (roller.includes('skogeier')) {
        const mine = aktive.filter((k) => k.jegEr === 'skogeier'); const m = d.mangler || {};
        del.push(`SkogIQ har <b>${s.innkjopere} ${s.innkjopere === 1 ? 'innkjøper' : 'innkjøpere'}</b> og <b>${s.entreprenorer} ${s.entreprenorer === 1 ? 'entreprenør' : 'entreprenører'}</b>.${mine.length ? ` Du er koblet til ${mine.length}.` : ''}`);
        // Påminnelse hver dag til skogeieren er koblet til (eller har bedt om) både innkjøper og entreprenør.
        const mangler = [m.innkjoper && 'innkjøper', m.entreprenor && 'entreprenør'].filter(Boolean);
        if (mangler.length) del.push(`Du er ikke koblet til ${mangler.length === 2 ? 'en innkjøper eller entreprenør' : `en ${mangler[0]}`} ennå – <b>knytt deg til dem i Nettverk.</b>${d.varsling ? '' : ' Der kan du også be om at aktører i fylket får beskjed (uten navnet ditt) hvis kommunen mangler en.'}`);
        const ii = (d.interesserte || []).length; if (ii) del.push(`${ii} ${ii === 1 ? 'aktør' : 'aktører'} har meldt interesse for å samarbeide med deg.`);
      }
      if (roller.includes('innkjoper') || roller.includes('entreprenor')) {
        const mine = aktive.filter((k) => k.jegEr === 'aktor'); del.push(`Du har <b>${mine.length} skogeier${mine.length === 1 ? '' : 'e'}</b> i nettverket.`);
        const sig = (d.signaler || []).filter((x) => !x.interessert).length; if (sig) del.push(`${sig} skogeier${sig === 1 ? '' : 'e'} i fylket ditt mangler innkjøper eller entreprenør – meld interesse i Nettverk.`);
      }
      if (d.ulest) del.push(`<b>${d.ulest} ulest${d.ulest === 1 ? '' : 'e'} melding${d.ulest === 1 ? '' : 'er'}</b>.`);
      if (d.forespørsler) del.push(`<b>${d.forespørsler} ny${d.forespørsler === 1 ? '' : 'e'} forespørsel${d.forespørsler === 1 ? '' : 'er'}</b> om kobling.`);
      if (!del.length) return;
      p.innerHTML = `🤝 ${del.join(' ')} <button type="button" class="knapp liten" data-velkomst="nettverk">Åpne nettverket</button>`; p.hidden = false;
    } catch { /* uten nett */ }
  })();
  el.addEventListener('click', (e) => {
    const h = e.target.closest('[data-velkomst]')?.dataset.velkomst;
    if (e.target.closest('.velkomst-lukk') || h === 'lukk') lukk();
    else if (h) { lukk(); visFane(h === 'planer' ? 'planer' : h === 'nettverk' ? 'nettverk' : 'tiltak'); if (erMobil()) settArk('halv'); }
  });
  // Velkomsten skal ikke stå i veien: den lukkes når kartet tas i bruk eller en plan åpnes, og etter 25 sekunder.
  const iBruk = () => { if (document.body.contains(el)) lukk(); };
  setTimeout(() => { $('#kart')?.addEventListener('pointerdown', iBruk, { once: true }); }, 800);
  window.addEventListener('skogiq-plan-apnet', iBruk, { once: true });
  setTimeout(iBruk, 25000);
}

start();
try { visJul(); } catch { /* bare pynt */ }
