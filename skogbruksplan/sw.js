// Service worker: appen og besøkte/nedlastede kartfliser fungerer uten nett.
const APP = 'skogiq-app-v293';
const FLISER = 'kartfliser-v1';
const SKALL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png', 'ikon-maskerbar-512.png',
  'felt.html', 'felt.css', 'felt.webmanifest', 'js/felt-app.js', 'js/offline-kart.js', 'js/sporlogg.js', 'js/sporlogg-ui.js', 'js/tiltak-endring.js', 'js/flate-geometri.js', 'js/flate-redigering.js', 'js/treff.js', 'js/oppdrag-felt.js', 'js/ungskog.js', 'js/effekt-html.js', 'js/oppdrag-utvalg.js', 'js/tetthet.js', 'js/drone.js', 'js/drone-felt.js', 'js/skog3d.js', 'js/skog3d-data.js', 'js/skog3d-traer.js', 'js/skog3d-veg.js', 'js/skog3d-bunn.js', 'js/skog3d-omgivelser.js', 'js/skog3d-objekter.js', 'js/felt-ar.js', 'js/ar-data.js', 'js/plan-synk.js', 'js/skog3d-vaer.js', 'js/skog3d-vaerlag.js', 'js/skog3d-kart.js', 'js/bratthet.js', 'js/markfukt.js', 'js/admin.js', 'js/admin-api.js', 'js/admin-skog.js', 'js/skogen-ui.js', 'js/skjotsel.js', 'js/sok.js', 'js/sok-ui.js', 'js/leder-svar.js', 'js/skog3d-leder.js', 'js/skog3d-jul.js', 'js/sprak.js', 'js/sprak-en.js', 'js/husdyr.js', 'js/husdyr-ui.js', 'js/mattilsynet.js', 'js/mattilsynet-ui.js', 'js/driftsomrader.js', 'js/omrader-ui.js', 'js/startside.js', 'js/teiger.js', 'js/klima.js', 'js/klima-ui.js', 'js/tilskudd.js', 'js/tilskudd-ui.js', 'js/eudr.js', 'js/eudr-ui.js', 'js/egne-lag.js', 'js/egne-lag-ui.js', 'js/velkommen.js', 'js/arealplan.js', 'js/arealplan-koder.js', 'js/sky.js', 'js/kommune-vei.js', 'js/naboeiendommer.js', 'js/naturdata.js', 'js/kulturminner.js', 'js/endringslogg.js',
  'js/app.js', 'js/model.js', 'js/proj.js', 'js/sosi.js', 'js/importers.js', 'js/store.js', 'js/charts.js', 'js/demo.js', 'js/generator.js', 'js/kommuneanalyse.js', 'js/nibio-vektor.js', 'js/hogstform.js', 'js/hogstform-ui.js', 'js/relaskop.js', 'js/relaskop-ui.js', 'js/relaskop-kamera.js', 'js/relaskop-kamera-ui.js', 'js/tegn-linje.js', 'js/mis-bestand.js', 'js/kartinfo.js', 'js/kommune-ui.js', 'js/veier.js', 'js/veier-ui.js', 'js/innsikt.js', 'js/kommando.js', 'js/pefc.js', 'js/pefc-data.js', 'js/pefc-ui.js', 'js/landskapsplan.js', 'js/turruter.js', 'js/landskapsplan-kommune.js', 'js/landskapsplan-kommune-ui.js', 'js/verdi.js', 'js/verdi-ui.js', 'js/datagrunnlag.js', 'js/del.js', 'js/assistent.js', 'js/skade.js', 'js/skade-data.js', 'js/skogbrand-ui.js', 'js/rapporter.js', 'js/markslag.js', 'js/tiltaksmotor.js', 'js/skifteplan.js', 'js/skifteplan-ui.js', 'js/versjon.js', 'js/driftsforhold.js', 'js/miljokart.js', 'js/kml.js', 'js/vegetasjon.js', 'js/kartutsnitt.js', 'js/oppdrag.js', 'js/oppdrag-ui.js', 'js/ksl.js', 'js/ksl-ui.js', 'js/ksl-standard.js', 'js/karbon.js', 'js/karbon-ui.js', 'js/flere-eiendommer.js', 'js/ai-kontekst.js', 'js/maskindata.js', 'js/maskin-ui.js', 'js/satellitt.js', 'js/innlogging.js', 'js/drenering.js', 'js/drenering-ui.js', 'js/krav.js', 'js/krav-ui.js', 'js/tilbud.js', 'js/tilbud-ui.js', 'js/tilbud-svar.js', 'js/tommerkjoper.js', 'js/driftsveg.js', 'js/driftsveg-ui.js', 'js/skiltplan.js', 'js/skiltplan-ui.js', 'js/hjelp.js', 'js/ajourforing.js', 'js/ajourforing-ui.js', 'js/tilbud-hurtig.js', 'js/maaling.js', 'js/maaling-ui.js', 'js/nettverk-ui.js', 'js/tommerkjoper-ui.js', 'js/tommer-felles.js', 'js/stanford.js', 'js/stanford-ui.js', 'js/hpr-sr16.js', 'js/hpr-sr16-ui.js', 'js/proveflater.js', 'js/transport.js', 'js/marka.js', 'js/samrad.js', 'js/samrad-ui.js', 'js/pdf-enkel.js', 'js/skadesim.js', 'js/skadesim-ui.js', 'js/kommunesim.js', 'js/kommunesim-ui.js', 'js/skadevarsel-ui.js', 'js/arcgis.js', 'js/arcgis-ui.js', 'js/transport-ui.js', 'js/feltoppdrag.js', 'js/feltoppdrag-ui.js', 'js/entreprenor-app.js', 'entreprenor.html', 'produksjon.html', 'produksjon.css', 'js/tp/app.js', 'js/tp/motor.js', 'js/tp/demo.js', 'js/tp/graf.js', 'js/tp/logistikk.js', 'js/tp/ordre.js', 'js/tp/fra-skogiq.js', 'entreprenor.css', 'entreprenor.webmanifest', 'js/personvern.js', 'personvern.html', 'js/treslag.js', 'js/epost.js', 'js/eiendomslag.js', 'js/tilbakemelding-ui.js', 'js/artsfilter.js', 'js/profilbilde-ui.js', 'js/kommunevelger.js', 'js/juletre.js', 'js/tilbud-nettverk.js', 'js/stolpe.js', 'js/stolpe-ui.js', 'js/landbrukstakst.js', 'js/landbrukstakst-ui.js', 'js/bygninger.js', 'js/ok-kart.js', 'js/skogkarakter.js', 'js/skogkarakter-ui.js', 'js/plan-fra-kart.js', 'js/felt-nyplan.js', 'js/kantsone.js', 'js/karbon-bestand.js', 'js/karbon-bestand-ui.js', 'js/merkedager.js', 'js/merkedager-ui.js', 'js/tommerraad.js', 'js/tommerraad-ui.js', 'js/oppgjor-les.js', 'js/oppgjor-les-ui.js', 'js/pdf-tekst.js', 'js/trehoyde.js', 'js/laserhoyde.js', 'js/cdn.js', 'js/hogstkvantum-kommune.js', 'js/hogstkvantum-kommune-ui.js', 'js/passkey.js', 'js/admin-tofaktor.js', 'js/julestemning.js', 'js/nyttaar.js', 'js/kommune-varmekart.js', 'js/delekort.js', 'js/delekort-ui.js', 'js/utskrift.js', 'js/sprak-start.js', 'js/forhand.js', 'js/personvern-side.js', 'js/utvalg.js', 'js/utvalg-ui.js', 'js/tiltaksutvalg.js', 'js/tiltaksutvalg-ui.js', 'js/vei-avstand.js', 'js/satellitt-avvik.js', 'js/skogskade.js', 'js/skjotselsregler.js', 'js/forplan.js', 'js/slett-data.js', 'js/rester.js', 'js/jul.js', 'js/markaforskrift.js', 'js/flater.js', 'js/flater-ui.js', 'js/foryngelse.js', 'js/kartbilde.js', 'js/kartbilde-ui.js', 'js/kartpdf.js', 'js/miljofilter.js', 'js/admin-miljo.js', 'js/miljo-eksterne.js', 'js/admin-miljo-ekstern.js', 'js/nye-hogstflater.js', 'js/nye-hogstflater-ui.js', 'js/miljo-diagnose.js', 'js/admin-miljo-diagnose.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];

// Biblioteker som lastes ved behov (planlaging, deling av bestand, 3D/AR). Bufres hvis mulig, men stopper ikke installasjonen.
const VALGFRITT = ['js/vendor/three-0.187.0/three.module.js', 'js/vendor/three-0.187.0/three.core.js', 'https://unpkg.com/@turf/turf@7.5.1/turf.min.js', 'https://unpkg.com/polygon-clipping@0.15.7/dist/polygon-clipping.umd.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then(async (c) => {
    await c.addAll(SKALL);
    await Promise.all(VALGFRITT.map((u) => c.add(u).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== APP && n !== FLISER).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin && url.pathname.includes('/api/')) return; // data fra serveren (NVE) bufres ikke her
  if (url.hostname === 'cache.kartverket.no') {
    // Kartfliser: cache først, lagre nye fliser fortløpende.
    e.respondWith(caches.open(FLISER).then(async (c) => {
      const treff = await c.match(e.request.url);
      if (treff) return treff;
      const svar = await fetch(e.request);
      if (svar.ok) c.put(e.request.url, svar.clone());
      return svar;
    }));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(APP).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((svar) => { if (svar.ok) c.put(e.request, svar.clone()); return svar; })));
    return;
  }
  if (url.origin === location.origin || url.hostname === 'unpkg.com') {
    // Appfiler: nett først (får oppdateringer), cache som reserve offline. no-cache: nettleserens HTTP-buffer (GitHub
    // Pages: 10 min) skal ikke gi gamle moduler rett etter en ny versjon. Sidevisninger kan ikke få endret modus.
    const req = url.origin === location.origin && e.request.mode !== 'navigate' ? new Request(e.request, { cache: 'no-cache' }) : e.request;
    e.respondWith(fetch(req).then((svar) => {
      if (svar.ok) { const kopi = svar.clone(); caches.open(APP).then((c) => c.put(e.request, kopi)); }
      return svar;
    }).catch(async () => {
      const r = await caches.match(e.request, { ignoreSearch: true });
      if (r) return r;
      // Uten nett: sidevisninger får riktig side fra cachen (mobilversjonen eller fullversjonen).
      if (e.request.mode === 'navigate') return caches.match(url.pathname.endsWith('felt.html') ? 'felt.html' : 'index.html');
      return Response.error();
    }));
  }
});
