// Kjør med: node tests/run.mjs
import { VILKAR as PV_VILKAR } from '../js/personvern.js';
import assert from 'node:assert/strict';
import { utmTilGeo, geoTilUtm, arealM2, punktIGeometri, etikettPunkt } from '../js/proj.js';
import { parseSosi, lagSosi } from '../js/sosi.js';
import { hkGrenser, beregnetHogstklasse, hogstklasseAvvik, framskrivTilAar, startTilstand as startT } from '../js/model.js';
import { STANDARD_INNSTILLINGER, normaliserBestand, framskriv, foreslaaForEiendom, treslagFraSR16, foreslaaTiltak, laavesteHogstalder, sammendrag, tolkHogstklasse, tolkTreslag } from '../js/model.js';
import { lesGeojson, lesCsv, lesSosi, slaaSammen } from '../js/importers.js';
import { lagDemo } from '../js/demo.js';
import { finnKommune, ryddKanterOgHull, genererPlan } from '../js/generator.js';
import { klassifiser, parseHtmlAlle, pakkUtKmz, parseKml, STANDARD_KRITERIER as STANDARD_KRIT } from '../js/kommuneanalyse.js';
import zlib from 'node:zlib';
import { pefcAlder, avstand, kontroller, kravStatus, klareringStatus, tomPefc, KRAVPUNKTER, ROVFUGLER, arealDaa } from '../js/pefc.js';
import { jordverdi, bestandsverdi, verdiberegning, kalibrerPriser, folsomhet, STANDARD_VERDI } from '../js/verdi.js';
import { kildeStatus } from '../js/pefc-ui.js';
import { hentDatagrunnlag } from '../js/datagrunnlag.js';
import { delFlate, nyttNr } from '../js/del.js';
import { lagKontekst } from '../js/ai-kontekst.js';
import { markdownTilHtml } from '../js/assistent.js';
import { brannnivaa, retningslinjerFor, risikoPerBestand, forebyggendeTiltak, nySkade, beregnSkade, forsikringsvurdering, oppgaverFor, brannkostnader, skademeldingTekst, naboer, iBrannsesong } from '../js/skade.js';
import { RAPPORTER, lagRapport, lagRapportCsv, hogstprognose } from '../js/rapporter.js';
import { klassifiser as klassifiserMarkslag, lagFigurer, arealfordeling, svgTilGeometri, lesMvt, mvtFlateGeometri, hentAr5 } from '../js/markslag.js';
import { genererTiltak, anvend as anvendMotor, endringer as motorEndringer, plantetall, maalTetthet, oppdaterBestand } from '../js/tiltaksmotor.js';
import * as SP from '../js/skifteplan.js';
import * as DF from '../js/driftsforhold.js';
import { placemarkGeometri } from '../js/kml.js';
import { misFigurer } from '../js/miljokart.js';
import { parseKml as parseKmlKommune, STANDARD_KRITERIER as STANDARD_KRITERIER_KOMMUNE } from '../js/kommuneanalyse.js';
import { VERSJON, UTVIKLER, signatur, UTGITT as UTGITT_APP } from '../js/versjon.js';
import { VEIKLASSER } from '../js/veier.js';
const VEIKLASSER_TEST = (k) => VEIKLASSER[k].bilvei;
import { readFileSync } from 'node:fs';
import * as VEG from '../js/vegetasjon.js';
import * as OPP from '../js/oppdrag.js';
import * as KSL from '../js/ksl.js';
import * as MD from '../js/maskindata.js';
import * as SAT from '../js/satellitt.js';
import * as DREN from '../js/drenering.js';
import * as KRAV from '../js/krav.js';
import * as TB from '../js/tilbud.js';
import * as SF from '../js/stanford.js';
import * as HS from '../js/hpr-sr16.js';
import * as MK from '../js/skog3d-kart.js';
import * as BR from '../js/bratthet.js';
import * as MF from '../js/markfukt.js';
import * as AP from '../js/arealplan.js';
import * as SKY from '../js/sky.js';
import * as KV from '../js/kommune-vei.js';
import * as NABO from '../js/naboeiendommer.js';
import * as NATUR from '../js/naturdata.js';
import * as KULTUR from '../js/kulturminner.js';
import * as LOGG from '../js/endringslogg.js';
import { lagSkyLager, skyApi } from '../sky-lager.js';
import * as KB from '../js/karbon.js';
import { planBoks, hkFor, EIENDOM_FARGER } from '../js/flere-eiendommer.js';
import { flisUrler } from '../js/offline-kart.js';
import * as SPOR from '../js/sporlogg.js';
import * as TE from '../js/tiltak-endring.js';
import * as FG from '../js/flate-geometri.js';
import * as TR from '../js/treff.js';
import * as US from '../js/ungskog.js';
import * as OU from '../js/oppdrag-utvalg.js';
import * as TT from '../js/tetthet.js';
import * as DR from '../js/drone.js';
import * as SK from '../js/skog3d-data.js';
import * as SV from '../js/skog3d-veg.js';
import * as SO from '../js/skog3d-omgivelser.js';
import * as AR from '../js/ar-data.js';
import * as PS from '../js/plan-synk.js';
import * as VR from '../js/skog3d-vaer.js';
import { lagPlanRelay } from '../plan-relay.js';
import { lagRelay, KODE_GYLDIG_MS } from '../kontroller-relay.js';
import { tolkTetthet, alderFraHoyde, startTilstand as startT2, hogstklasseFor, foryngelse, vurderLiteVolum, rettFeilHogd, minForyngelse } from '../js/model.js';
import { ungskogHtml, effektHtml } from '../js/effekt-html.js';
import { genererTiltak as motorTiltak } from '../js/tiltaksmotor.js';
import { TILTAKSTYPER as TILTAKSTYPER_T } from '../js/model.js';
import { lengdeM, avstandTilLinje, terrengtransport, foreslaaVedlikehold, fordelKostnad, wktTilGeo, nyVeiKostnad, STANDARD_VEIINNSTILLINGER, kjedeSammen, hentTraktorveierOgStier, slaaInnFkb, tomtVeiregister } from '../js/veier.js';

let ok = 0;
const venter = [];
const test = (navn, fn) => { venter.push((async () => { try { await fn(); ok++; console.log(`✓ ${navn}`); } catch (e) { console.error(`✗ ${navn}\n  ${e.stack}`); process.exitCode = 1; } })()); };

test('UTM32 -> geo kjent punkt (Hamar-området)', () => {
  // Referanse fra pyproj (EPSG:4326 -> EPSG:25832): Ø 612 648,067, N 6 742 287,364
  const [o, n] = geoTilUtm(11.07, 60.8, 32);
  const [lon, lat] = utmTilGeo(o, n, 32);
  assert.ok(Math.abs(lon - 11.07) < 1e-8 && Math.abs(lat - 60.8) < 1e-8);
  assert.ok(Math.abs(o - 612648.067) < 0.01 && Math.abs(n - 6742287.364) < 0.01, `${o} ${n}`);
});

test('UTM33 rundtur', () => {
  const [o, n] = geoTilUtm(15.5, 68.2, 33);
  assert.ok(Math.abs(o - 520721.661) < 0.01 && Math.abs(n - 7565246.739) < 0.01, `${o} ${n}`);
  const [lon, lat] = utmTilGeo(o, n, 33);
  assert.ok(Math.abs(lon - 15.5) < 1e-8 && Math.abs(lat - 68.2) < 1e-8);
});

test('areal 100x100 m ≈ 10 daa', () => {
  const ring = [[600000, 6700000], [600100, 6700000], [600100, 6700100], [600000, 6700100], [600000, 6700000]]
    .map(([x, y]) => utmTilGeo(x, y, 32));
  const a = arealM2({ type: 'Polygon', coordinates: [ring] });
  assert.ok(Math.abs(a - 10000) < 60, String(a));
  assert.ok(punktIGeometri(utmTilGeo(600050, 6700050, 32), { type: 'Polygon', coordinates: [ring] }));
});

const SOSI = `.HODE
..TEGNSETT UTF-8
..TRANSPAR
...KOORDSYS 22
...ORIGO-NØ 0 0
...ENHET 0.01
.FLATE 1:
..OBJTYPE Bestand
..BESTANDNR 12
..TRESLAG 1
..BONITET 17
..HOGSTKLASSE 5
..ALDER 95
..VOLUM_DAA 32,5
..TILTAK "Sluttavvirkning"
..REF :2 -3 (:4)
..NØ
670005000 60005000
.KURVE 2:
..OBJTYPE Bestandsgrense
..NØ
670000000 60000000
670000000 60010000
670010000 60010000
.KURVE 3:
..NØ
670000000 60000000
670010000 60010000
.KURVE 4:
..NØ
670004000 60004000
670004000 60006000
670006000 60006000
670006000 60004000
670004000 60004000
.SLUTT
`;

test('SOSI: flate med REF, reversert kurve og hull', () => {
  const fc = parseSosi(SOSI);
  assert.equal(fc.koordsys, 'UTM32');
  assert.equal(fc.features.length, 1);
  const g = fc.features[0].geometry;
  assert.equal(g.coordinates.length, 2);
  assert.deepEqual(g.coordinates[0][0], [600000, 6700000]);
  assert.equal(g.coordinates[0].length, 4);
  assert.equal(fc.features[0].properties.BESTANDNR, 12);
});

test('SOSI -> bestand med normaliserte felt og areal fra geometri', () => {
  const r = lesSosi(new TextEncoder().encode(SOSI).buffer, 'auto', 2026);
  const b = r.bestand[0];
  assert.equal(b.nr, '12'); assert.equal(b.treslag, 'G'); assert.equal(b.bonitet, 17);
  assert.equal(b.hogstklasse, 5); assert.equal(b.volumDaa, 32.5);
  assert.ok(Math.abs(b.areal - (5 - 0.4)) < 0.1, String(b.areal)); // trekant 5 daa minus hull 0,4 daa
  assert.equal(b.tiltak[0].type, 'sluttavvirkning');
});

test('SOSI eksport kan leses inn igjen', () => {
  const fc = parseSosi(SOSI);
  const ut = lagSosi(fc.features, 'UTM32');
  const inn = parseSosi(ut);
  assert.equal(inn.features.length, 1);
  assert.equal(inn.features[0].geometry.coordinates.length, 2);
  assert.equal(inn.features[0].properties.BESTANDNR, 12);
});

test('GeoJSON i UTM gjenkjennes automatisk', () => {
  const gj = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { 'Bestand nr': '3', Treslag: 'Furu', Bonitet: 'F14', HKL: 'IV' }, geometry: { type: 'Polygon', coordinates: [[[600000, 6700000], [600200, 6700000], [600200, 6700100], [600000, 6700000]]] } }] };
  const r = lesGeojson(JSON.stringify(gj), 'auto', 2026);
  assert.equal(r.koordsys, 'UTM32');
  const b = r.bestand[0];
  assert.equal(b.nr, '3'); assert.equal(b.treslag, 'F'); assert.equal(b.bonitet, 14); assert.equal(b.hogstklasse, 4);
  assert.ok(Math.abs(b.areal - 10) < 0.2);
});

test('CSV med semikolon og desimalkomma', () => {
  const r = lesCsv('Bestandsnr;Treslag;Bonitet;Areal;Volum m3\n1;G;17;12,5;250\n2;F;11;8;40', 2026);
  assert.equal(r.bestand.length, 2);
  assert.equal(r.bestand[0].volumDaa, 20);
});

test('tolking av koder', () => {
  assert.equal(tolkHogstklasse('III'), 3); assert.equal(tolkHogstklasse('5'), 5);
  assert.equal(tolkTreslag('Bjørk'), 'L'); assert.equal(tolkTreslag(2), 'F');
});

test('flett oppdaterer på bestandsnr', () => {
  const a = normaliserBestand({ nr: '1', areal: 10, bonitet: 14 });
  const b = normaliserBestand({ nr: '1', alder: 50 });
  const r = slaaSammen([a], [b]);
  assert.equal(r.liste.length, 1); assert.equal(r.liste[0].alder, 50); assert.equal(r.liste[0].areal, 10);
});

test('hogstalder, forslag og framskriving', () => {
  const b = normaliserBestand({ nr: '1', treslag: 'G', bonitet: 17, alder: 95, volum_daa: 35, areal: 10, hogstklasse: 5 });
  assert.equal(laavesteHogstalder(b), 80);
  const f = foreslaaTiltak(b, undefined, 2026);
  assert.equal(f[0].type, 'sluttavvirkning');
  b.tiltak.push({ id: 'x', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' });
  const { aarRader } = framskriv([b], 10, undefined, { startAar: 2026 });
  assert.ok(aarRader[1].avvirkning > 340, String(aarRader[1].avvirkning));
  assert.ok(aarRader[2].staaende < 5);
  const uten = framskriv([b], 10, undefined, { startAar: 2026, folgPlan: false });
  assert.ok(uten.aarRader[10].staaende > 350);
});

test('demo-data gir fornuftig sammendrag', () => {
  const d = lagDemo(2026);
  const s = sammendrag(d.bestand);
  assert.ok(d.bestand.length >= 15);
  assert.ok(s.areal > 300 && s.volum > 1000, JSON.stringify(s));
});

test('lite volum i gammel skog gir kontroll, ikke hogst', () => {
  const b = normaliserBestand({ nr: '9', treslag: 'G', bonitet: 14, alder: 93, volum_daa: 6, areal: 5 });
  const f = foreslaaTiltak(b, undefined, 2026);
  assert.equal(f.length, 1); assert.equal(f[0].type, 'annet');
});

test('hogstforslag spres jevnt over år', () => {
  const d = lagDemo(2026);
  const f = foreslaaForEiendom(d.bestand, undefined, 2026);
  const hogst = f.filter((x) => x.type === 'sluttavvirkning');
  assert.ok(hogst.length >= 4);
  assert.ok(new Set(hogst.map((x) => x.aar)).size >= Math.min(hogst.length, 6), 'skal fordeles på flere år');
  assert.ok(hogst.every((x) => x.aar >= 2026 && x.aar < 2036));
  for (const p of f.filter((x) => x.type === 'planting')) {
    const h = hogst.find((x) => x.b === p.b);
    if (h) assert.equal(p.aar, h.aar + 1);
  }
});

test('SR16 treslagskoder', () => {
  assert.equal(treslagFraSR16('1'), 'G'); assert.equal(treslagFraSR16('2'), 'F');
  assert.equal(treslagFraSR16('3'), 'G'); assert.equal(treslagFraSR16('5'), 'L');
  assert.equal(treslagFraSR16('3', { G: 42.9, F: 50, L: 7.1 }), 'F');
});

test('kommune tolkes fra navn eller nummer', () => {
  const k = [{ nr: '3238', navn: 'Nannestad' }, { nr: '3240', navn: 'Eidsvoll' }, { nr: '3901', navn: 'Horten' }];
  assert.equal(finnKommune('nannestad', k).nr, '3238');
  assert.equal(finnKommune('Eidsvoll (3240)', k).nr, '3240');
  assert.equal(finnKommune('3238', k).navn, 'Nannestad');
  assert.equal(finnKommune('Nannestad (3238)', []).navn, 'Nannestad');
  assert.equal(finnKommune('Eid', k).nr, '3240');
  assert.equal(finnKommune('Ukjentby', k), null);
});

const flate = (o) => ({ id: o.id, areal: 10, treslag: 'G', bonitet: 17, alder: 50, volumDaa: 20, hoyde: 16, overhoyde: 18, treantall: 60, andel: { G: 95, F: 0, L: 5 }, mis: false, vern: null, ...o });
test('kommuneanalyse: klassifisering', () => {
  const r = klassifiser([
    flate({ id: 'hogst', alder: 95, volumDaa: 30 }),
    flate({ id: 'lite-volum', alder: 95, volumDaa: 8 }),
    flate({ id: 'vernet', alder: 95, volumDaa: 30, vern: 'Naturreservat: X' }),
    flate({ id: 'lukket-blandet', bonitet: 14, alder: 80, volumDaa: 18, andel: { G: 60, F: 10, L: 30 } }),
    flate({ id: 'ensjiktet', bonitet: 14, alder: 80, volumDaa: 18, hoyde: 16, overhoyde: 18 }),
    flate({ id: 'furu-skjerm', treslag: 'F', bonitet: 11, alder: 110, volumDaa: 12, andel: { G: 0, F: 90, L: 10 } }),
    flate({ id: 'ung-lauv', alder: 12, hoyde: 4, volumDaa: 2, bonitet: 17, andel: { G: 50, F: 0, L: 50 } }),
    flate({ id: 'ung-ren', alder: 12, hoyde: 4, volumDaa: 2, bonitet: 17, treantall: 40, andel: { G: 100, F: 0, L: 0 } }),
    flate({ id: 'liten', areal: 1, alder: 95, volumDaa: 30 }),
  ]);
  const ider = (l) => l.map((f) => f.id).sort();
  assert.deepEqual(ider(r.hogst), ['hogst']);
  assert.deepEqual(ider(r.lukket), ['furu-skjerm', 'lukket-blandet']);
  assert.deepEqual(ider(r.ungskog), ['ung-lauv']);
  assert.ok(r.hogst[0].rotnetto > 0);
});

test('kommuneanalyse: tynningsbehov i hogstklasse III og IV, per treslag og sortering', async () => {
  const { klassifiser: kl, perTreslag, oppsummer: opp, grunnflate, TRESLAG_REKKEFOLGE } = await import('../js/kommuneanalyse.js');
  const { beregnetHogstklasse, hkGrenser, laavesteHogstalder } = await import('../js/model.js');
  const hk = (o) => beregnetHogstklasse(o.alder, laavesteHogstalder(o), o.volumDaa, hkGrenser(o));
  // Finn en alder i HK III for gran G17 og furu F14, og HK IV
  const alderFor = (o, klasse) => { for (let a = 5; a < 150; a++) if (hk({ ...o, alder: a, volumDaa: 20 }) === klasse) return a; return null; };
  const g3 = alderFor({ treslag: 'G', bonitet: 17 }, 3); const g4 = alderFor({ treslag: 'G', bonitet: 17 }, 4); const f3 = alderFor({ treslag: 'F', bonitet: 14 }, 3);
  assert.ok(g3 && g4 && f3);
  const r = kl([
    flate({ id: 'gran-tett', alder: g3 + 2, overhoyde: 13, hoyde: 11, treantall: 220, volumDaa: 18 }),
    flate({ id: 'gran-grunnflate', alder: g3 + 2, overhoyde: 16, treantall: 120, diameter: 18, volumDaa: 22 }),
    flate({ id: 'gran-glissen', alder: g3 + 2, overhoyde: 16, treantall: 80, diameter: 14, volumDaa: 12 }),
    flate({ id: 'gran-lav-bonitet', bonitet: 11, alder: alderFor({ treslag: 'G', bonitet: 11 }, 3) + 1, overhoyde: 12, treantall: 250, volumDaa: 12 }),
    flate({ id: 'gran-for-hoy', alder: g3 + 2, overhoyde: 23, treantall: 250, volumDaa: 30 }),
    flate({ id: 'gran-for-lav', alder: g3, overhoyde: 8, treantall: 300, volumDaa: 8 }),
    flate({ id: 'gran-hk4', alder: g4 + 1, overhoyde: 18, treantall: 200, volumDaa: 25 }),
    flate({ id: 'furu-tett', treslag: 'F', bonitet: 14, alder: f3 + 3, overhoyde: 12, treantall: 200, volumDaa: 14, andel: { G: 5, F: 90, L: 5 } }),
    flate({ id: 'lauv-middels', treslag: 'L', bonitet: 14, alder: 30, overhoyde: 14, treantall: 250, volumDaa: 12 }),
    flate({ id: 'gran-mis', alder: g3 + 2, overhoyde: 13, treantall: 220, volumDaa: 18, mis: true }),
  ]);
  const ider = r.tynning.map((f) => f.id).sort();
  assert.deepEqual(ider, ['furu-tett', 'gran-grunnflate', 'gran-hk4', 'gran-tett']);
  const t = r.tynning.find((f) => f.id === 'gran-tett'); assert.equal(t.hk, 3); assert.equal(t.metode, 'Førstegangstynning'); assert.ok(Math.abs(t.uttakM3 - 18 * 10 * 0.25) < 1e-9); assert.ok(t.rotnetto > 0);
  assert.match(t.grunn, /HK III, gran bonitet 17, overhøyde 13 m, 220 trær\/daa/);
  assert.equal(r.tynning.find((f) => f.id === 'gran-hk4').hk, 4); assert.equal(r.tynning.find((f) => f.id === 'gran-hk4').metode, 'Tynning');
  assert.ok(Math.abs(grunnflate(120, 18) - 30.54) < 0.01); assert.equal(grunnflate(null, 18), null);
  assert.ok(!r.hogst.some((f) => f.id.startsWith('gran-hk4')), 'ikke både tynning og sluttavvirkning');
  // Lauv bare på høy bonitet (standard 17) – kan senkes
  assert.deepEqual(kl([flate({ id: 'l', treslag: 'L', bonitet: 14, alder: 30, overhoyde: 14, treantall: 250, volumDaa: 12 })], { ...STANDARD_KRIT, tynnMinBonitetLauv: 11 }).tynning.map((f) => f.id), hk({ treslag: 'L', bonitet: 14, alder: 30, volumDaa: 12 }) === 3 ? ['l'] : []);
  const pt = perTreslag(r.tynning); assert.equal(pt.G.antall, 3); assert.equal(pt.F.antall, 1); assert.ok(!pt.L); assert.ok(Math.abs(pt.G.areal - 30) < 1e-9);
  assert.ok(opp(r.tynning).uttak > 0); assert.deepEqual(Object.keys(TRESLAG_REKKEFOLGE), ['G', 'F', 'L']);
});

test('Store kommuner: romlig indeks gir samme svar som full gjennomgang, og stegvis matching gir pusterom', async () => {
  const P = await import('../js/proj.js'); const { merkMisOgVern } = await import('../js/kommuneanalyse.js');
  const V = await import('../js/kommune-vei.js'); const N = await import('../js/naturdata.js'); const KU = await import('../js/kulturminner.js');
  const ruteGeo = (x, y, s = 0.004) => ({ type: 'Polygon', coordinates: [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]] });
  // 30 × 30 flater og 25 «MiS»/naturflater spredt over et område på ca. 0,4 × 0,4 grader
  const flater = []; for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) { const x = 10 + i * 0.013; const y = 60 + j * 0.013; flater.push({ id: `${i}-${j}`, geometri: ruteGeo(x, y), senter: [x + 0.002, y + 0.002] }); }
  const mis = []; for (let k = 0; k < 25; k++) mis.push(ruteGeo(10 + (k % 5) * 0.08 + 0.001, 60 + Math.floor(k / 5) * 0.08 + 0.001, 0.02));
  const vern = [{ navn: 'Testreservatet', verneform: 'Naturreservat', geometri: ruteGeo(10.2, 60.2, 0.05) }];
  merkMisOgVern(flater, mis, vern);
  for (const f of flater) { assert.equal(f.mis, mis.some((m) => P.punktIGeometri(f.senter, m)), f.id); assert.equal(f.vern, P.punktIGeometri(f.senter, vern[0].geometri) ? 'Naturreservat: Testreservatet' : null, f.id); }
  assert.ok(flater.some((f) => f.mis) && flater.some((f) => f.vern));
  // Indeksen finner alle som krysser, hver én gang
  const ix = P.lagBoksIndeks(mis, (g) => P.boksFor(g)); const sp = [10.05, 60.05, 10.2, 60.2];
  assert.deepEqual(ix.sok(sp).length, mis.filter((m) => P.kryssBoks(sp, P.boksFor(m))).length);
  assert.deepEqual(P.boksFor({ type: 'MultiPolygon', coordinates: [[[[1, 2], [3, 4], [0, 9]]]] }), [0, 2, 3, 9]);
  const stor = { type: 'Polygon', coordinates: [Array.from({ length: 300000 }, (_, i) => [10 + Math.sin(i) * 0.1, 60 + Math.cos(i) * 0.1])] };
  assert.ok(P.boksFor(stor)[0] < 10, 'ingen RangeError for store geometrier');
  // Stegvis = samme svar, med framdrift
  const n = { nin: mis.slice(0, 10).map((g, i) => ({ id: `n${i}`, type: 'nin', navn: 'X', geometri: g })), art: [] };
  const fr = []; const a = N.merkFlater(flater, n); const b = await N.merkFlaterStegvis(flater, n, { framdrift: (x) => fr.push(x) });
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort()); assert.ok(a.size > 0);
  const km = mis.slice(10, 14).map((g, i) => ({ id: `k${i}`, navn: 'Gravfelt', geometri: g }));
  assert.deepEqual([...KU.merkFlater(flater, km).keys()].sort(), [...(await KU.merkFlaterStegvis(flater, km)).keys()].sort());
  const veier = [[[600000, 6650000], [620000, 6690000]], [[605000, 6700000], [640000, 6660000]]].map((l) => l.map(([x, y]) => [x, y]));
  const v1 = V.avstanderTilVei(flater, veier); const v2 = await V.avstanderTilVeiStegvis(flater, veier);
  assert.deepEqual([...v1.entries()], [...v2.entries()]);
  // Den nye beskjæringen gir samme svar som et rått søk mot alle segmenter
  const seg = veier.flatMap((l) => l.slice(1).map((p, i) => [...l[i], ...p]));
  for (const f of flater.slice(0, 120)) {
    const pk = V.kantpunkter(f.geometri); let best = Infinity;
    for (const [ax, ay, bx, by] of seg) for (const [px, py] of pk) { const dx = bx - ax; const dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy)); }
    assert.equal(v1.get(f.id), best <= V.MAKS_AVSTAND ? Math.round(best / 10) * 10 : null, f.id);
  }
  // Kompakt lagring: geometrien pakkes i typede tabeller og pakkes ut likt
  const { pakkKommunedata, pakkUtKommunedata } = await import('../js/kommuneanalyse.js');
  const multi = { id: 'm', geometri: { type: 'MultiPolygon', coordinates: [[[[1, 2], [3, 4], [5, 6], [1, 2]], [[1.5, 2.5], [2, 3], [1.5, 2.5]]], [[[7, 8], [9, 10], [7, 8]]]] }, senter: [1, 2], treslag: 'G' };
  const d0 = { kommune: { nr: '1' }, flater: [...flater.slice(0, 50), multi], mis };
  const pk = pakkKommunedata(d0); assert.ok(pk.geoPakket.k instanceof Float64Array && pk.geoPakket.st instanceof Int32Array); assert.equal(pk.flater[0].geometri, undefined); assert.ok(d0.flater[0].geometri, 'originalen er urørt');
  const ut = pakkUtKommunedata(structuredClone(pk)); assert.deepEqual(ut.flater, d0.flater); assert.equal(ut.geoPakket, undefined); assert.deepEqual(ut.mis, mis);
  assert.equal(pakkUtKommunedata(d0), d0, 'upakket (eldre lagring) brukes som før'); assert.equal(pakkKommunedata(pk), pk);
  let kall = 0; await P.stegvis(Array.from({ length: 5000 }), () => kall++, { hver: 1000, framdrift: (x) => fr.push(x) }); assert.equal(kall, 5000); assert.ok(fr.includes(1));
});

test('Skjøtselsbehov i planen: ungskogpleie og tynning i innsikten, samme regler som kommuneanalysen, og tiltak', async () => {
  const SK = await import('../js/skjotsel.js'); const { lagInnsikt } = await import('../js/innsikt.js');
  const { STANDARD_INNSTILLINGER: INN, beregnetHogstklasse, hkGrenser, laavesteHogstalder } = await import('../js/model.js');
  const alderFor = (o, klasse) => { for (let x = 5; x < 150; x++) if (beregnetHogstklasse(x, laavesteHogstalder(o), 20, hkGrenser(o)) === klasse) return x; return null; };
  const g3 = alderFor({ treslag: 'G', bonitet: 17 }, 3);
  const best = (o) => ({ id: o.nr, nr: o.nr, areal: 10, treslag: 'G', bonitet: 17, alder: g3 + 2, volumDaa: 18, treantall: 220, hoyde: 12, tiltak: [], ekstra: { OVERHOYDE: 13, MIDDELDIAMETER: 14 }, takstAar: 2026, ...o });
  const S = { innstillinger: INN, bestand: [
    best({ nr: '1' }),                                                         // tynning
    best({ nr: '2', tiltak: [{ id: 't', type: 'tynning', aar: 2027, status: 'planlagt' }] }), // allerede planlagt
    best({ nr: '3', miljo: true }),                                            // miljøfigur
    best({ nr: '4', alder: 12, volumDaa: 2, hoyde: 4, treantall: 40, treslagAndel: { G: 0.5, F: 0, L: 0.5 }, ekstra: { KILDE: 'SR16' } }), // ungskog, lauv
    best({ nr: '5', alder: 12, volumDaa: 2, hoyde: 4, treantall: 40, treslagAndel: { G: 1, F: 0, L: 0 }, ekstra: { KILDE: 'SR16' } }),     // ren, glissen
    best({ nr: '6', treantall: 90, ekstra: { OVERHOYDE: 16, MIDDELDIAMETER: 22 } }), // tynning via grunnflate (90 · 10 · π · 0,11² ≈ 34 m²/ha)
  ] };
  const r = SK.skjotselsbehov(S);
  assert.deepEqual(r.tynning.map((x) => x.b.nr).sort(), ['1', '6']); assert.deepEqual(r.ungskog.map((x) => x.b.nr), ['4']);
  assert.match(r.ungskog[0].grunn, /50 % lauv/); assert.equal(r.tynning.find((x) => x.b.nr === '1').metode, 'Førstegangstynning');
  // Samme regel som kommuneanalysen for samme skog
  const f = SK.bestandSomFlate(S.bestand[0], INN); const k = SK.vurderTynning({ ...f, hk: undefined }, SK.SKJOTSEL_KRITERIER, INN);
  assert.equal(k.hk, f.hk); assert.equal(k.grunn, r.tynning.find((x) => x.b.nr === '1').grunn);
  const ins = lagInnsikt(S, { iAar: 2026 });
  const ty = ins.find((i) => /trenger trolig tynning/.test(i.tittel)); const un = ins.find((i) => /ungskogpleie/.test(i.tittel));
  assert.ok(ty && un); assert.equal(ty.handling.id, 'skjotsel:tynning'); assert.equal(ty.handling2.id, 'farge:skjotsel'); assert.match(ty.tittel, /^2 bestand/); assert.match(ty.tekst, /bestand 1, 6|bestand 6, 1/);
  assert.ok(ins.indexOf(ty) < 4 && ins.indexOf(un) < 4, 'vises blant de fire øverste når det ikke er mer alvorlige funn');
  const tt = SK.skjotselsTiltak(r, 'tynning', 2026); assert.equal(tt.length, 2); assert.equal(tt[0].tiltak.type, 'tynning'); assert.equal(tt[0].tiltak.aar, 2027); assert.equal(tt[0].tiltak.status, 'planlagt');
  assert.equal(SK.skjotselsTiltak(r, 'ungskog', 2026)[0].tiltak.type, 'ungskogpleie');
  // Når tiltakene er lagt inn, forsvinner funnet
  for (const { bid, tiltak } of [...tt, ...SK.skjotselsTiltak(r, 'ungskog', 2026)]) S.bestand.find((b) => b.id === bid).tiltak.push({ ...tiltak, id: `x${bid}` });
  const etter = SK.skjotselsbehov(S); assert.equal(etter.tynning.length + etter.ungskog.length, 0);
});

test('Egenskapssøk: bestand og tiltak, operatorer, alle/minst ett, bestandsfelt i tiltakssøk, beskrivelse og lagring', async () => {
  const SO = await import('../js/sok.js'); const { STANDARD_INNSTILLINGER: INN } = await import('../js/model.js');
  const b = (o) => ({ id: o.nr, areal: 10, treslag: 'G', bonitet: 17, alder: 50, volumDaa: 20, treantall: 120, hoyde: 15, tiltak: [], ekstra: {}, takstAar: 2026, merknad: '', ...o });
  const S = { innstillinger: INN, bestand: [
    b({ nr: '1', treslag: 'G', bonitet: 17, areal: 12, merknad: 'Vindfall langs bekken', tiltak: [{ id: 'a', type: 'tynning', aar: 2027, status: 'planlagt', prioritet: 2 }, { id: 'b', type: 'ungskogpleie', aar: 2020, status: 'utfort' }] }),
    b({ nr: '2', treslag: 'F', bonitet: 11, areal: 30, miljo: true, tiltak: [{ id: 'c', type: 'sluttavvirkning', aar: 2026, status: 'planlagt', prioritet: 1, kommentar: 'Selges til Glommen' }] }),
    b({ nr: '3', treslag: 'L', bonitet: 14, areal: 5, alder: 120, volumDaa: 15 }),
    b({ nr: '4-2', treslag: 'G', bonitet: 20, areal: 8, alder: 90, volumDaa: 40 }),
  ] };
  const ider = (r) => r.bestand.map((x) => x.nr);
  const sok = (vilkar, o = {}) => SO.kjorSok(S, { mal: 'bestand', logikk: 'alle', vilkar, ...o });
  assert.deepEqual(ider(sok([])), ['1', '2', '3', '4-2'], 'tomt søk gir alle');
  assert.deepEqual(ider(sok([{ felt: 'treslag', op: 'er', verdi: 'G' }])), ['1', '4-2']);
  assert.deepEqual(ider(sok([{ felt: 'treslag', op: 'ikke', verdi: 'G' }])), ['2', '3']);
  assert.deepEqual(ider(sok([{ felt: 'treslag', op: 'en av', verdi: ['F', 'L'] }])), ['2', '3']);
  assert.deepEqual(ider(sok([{ felt: 'bonitet', op: '≥', verdi: '14' }, { felt: 'areal', op: '<', verdi: '10' }])), ['3', '4-2']);
  assert.deepEqual(ider(sok([{ felt: 'bonitet', op: '≥', verdi: '20' }, { felt: 'miljo', op: 'ja' }], { logikk: 'minst' })), ['2', '4-2']);
  assert.deepEqual(ider(sok([{ felt: 'areal', op: 'mellom', verdi: '8', verdi2: '12' }])), ['1', '4-2']);
  assert.deepEqual(ider(sok([{ felt: 'areal', op: 'mellom', verdi: '9,5', verdi2: '' }])), ['1', '2'], 'desimalkomma og åpen øvre grense');
  assert.deepEqual(ider(sok([{ felt: 'merknad', op: 'inneholder', verdi: 'BEKK' }])), ['1']);
  assert.deepEqual(ider(sok([{ felt: 'nr', op: 'inneholder', verdi: '4-' }])), ['4-2']);
  assert.deepEqual(ider(sok([{ felt: 'planlagt', op: 'nei' }])), ['3', '4-2']);
  assert.deepEqual(ider(sok([{ felt: 'hogstmoden', op: 'ja' }])).includes('4-2'), true);
  assert.deepEqual(ider(sok([{ felt: 'bonitet', op: '>', verdi: '' }])).length, 4, 'tom verdi begrenser ikke');
  assert.equal(ider(sok([{ felt: 'treslag', op: 'en av', verdi: [] }])).length, 4, '«en av» uten avkrysning begrenser ikke');
  const r = sok([{ felt: 'treslag', op: 'er', verdi: 'G' }]); assert.equal(r.sum.antall, 2); assert.equal(r.sum.areal, 20); assert.ok(r.sum.volum > 0); assert.deepEqual([...r.ider], ['1', '4-2']);
  // Tiltakssøk, også med bestandets egenskaper
  const tr = SO.kjorSok(S, { mal: 'tiltak', vilkar: [{ felt: 'status', op: 'er', verdi: 'planlagt' }, { felt: 'aar', op: '≤', verdi: '2027' }] });
  assert.deepEqual(tr.tiltak.map((x) => x.t.id), ['c', 'a'], 'sortert på år'); assert.equal(tr.sum.bestand, 2); assert.equal(tr.sum.areal, 42);
  assert.deepEqual(SO.kjorSok(S, { mal: 'tiltak', vilkar: [{ felt: 'b.treslag', op: 'er', verdi: 'F' }] }).tiltak.map((x) => x.t.id), ['c']);
  assert.deepEqual(SO.kjorSok(S, { mal: 'tiltak', vilkar: [{ felt: 'kommentar', op: 'inneholder', verdi: 'glommen' }] }).tiltak.map((x) => x.t.id), ['c']);
  assert.deepEqual(SO.kjorSok(S, { mal: 'tiltak', vilkar: [{ felt: 'prioritet', op: 'en av', verdi: ['1', '2'] }] }).tiltak.length, 2);
  // Beskrivelse og lagring
  assert.equal(SO.beskrivSok({ mal: 'bestand', vilkar: [{ felt: 'hogstklasse', op: 'er', verdi: '3' }, { felt: 'bonitet', op: '≥', verdi: '14' }] }), 'Hogstklasse er HK III og Bonitet ≥ 14');
  assert.equal(SO.beskrivSok({ mal: 'tiltak', logikk: 'minst', vilkar: [{ felt: 'type', op: 'en av', verdi: ['tynning', 'ungskogpleie'] }, { felt: 'flate', op: 'nei' }] }), 'Tiltakstype er en av Tynning / Ungskogpleie eller Har egen flate: nei');
  assert.equal(SO.beskrivSok({ mal: 'bestand', vilkar: [] }), 'Alle bestand');
  const lagret = SO.rensSok({ mal: 'bestand', logikk: 'alle', vilkar: [{ felt: 'treslag', op: 'er', verdi: 'G' }, { felt: 'ukjent', op: 'er', verdi: 'x' }] }, { id: 'sok1', navn: '  Granbestand  ', naa: '2026-11-20' });
  assert.deepEqual(lagret, { id: 'sok1', navn: 'Granbestand', mal: 'bestand', logikk: 'alle', vilkar: [{ felt: 'treslag', op: 'er', verdi: 'G' }], laget: '2026-11-20', endret: '2026-11-20' });
  assert.equal(SO.rensSok({ mal: 'tiltak', vilkar: [{ felt: 'aar', op: '=', verdi: '2027' }] }, { id: 'x', navn: '' }).navn, 'År = 2027');
  assert.deepEqual(ider(SO.kjorSok(S, JSON.parse(JSON.stringify(lagret)))), ['1', '4-2'], 'lagret søk (som i Felt) gir samme svar');
  assert.ok(Object.keys(SO.feltFor('tiltak')).includes('b.hogstklasse')); assert.equal(SO.nyttVilkar('tiltak').felt, 'type');
});

test('SkogIQ-lederen (VR): lokale svar om stedet du står, stedstekst til AI og AI-kall med strømming', async () => {
  const LS = await import('../js/leder-svar.js'); const { STANDARD_INNSTILLINGER: INN, beregnetHogstklasse, hkGrenser, laavesteHogstalder } = await import('../js/model.js');
  const alderFor = (o, k) => { for (let x = 5; x < 150; x++) if (beregnetHogstklasse(x, laavesteHogstalder(o), 20, hkGrenser(o)) === k) return x; return null; };
  const b = (o) => ({ id: o.nr, nr: o.nr, areal: 10, treslag: 'G', bonitet: 17, alder: 50, volumDaa: 20, treantall: 220, hoyde: 12, tiltak: [], ekstra: { OVERHOYDE: 13, MIDDELDIAMETER: 14 }, takstAar: 2026, ...o });
  const tynn = b({ nr: '7', alder: alderFor({ treslag: 'G', bonitet: 17 }, 3) + 2, volumDaa: 18, tiltak: [{ id: 't', type: 'gjodsling', aar: 2027, status: 'planlagt' }] });
  const moden = b({ nr: '9', alder: 110, volumDaa: 35, kantsone: { daa: 1.2, andel: 0.12, bredde: 15 } });
  const S = { innstillinger: INN, bestand: [tynn, moden] }; const sted = (x, e = {}) => ({ b: x, S, inn: INN, iAar: 2026, helning: null, fukt: null, ...e });
  assert.match(LS.lokaltSvar('Hva står jeg i?', sted(tynn)).tekst, /bestand 7: gran på bonitet 17, hogstklasse III/);
  assert.match(LS.lokaltSvar('Trenger det tynning eller ungskogpleie?', sted(tynn)).tekst, /^Ja, trolig førstegangstynning: HK III/);
  assert.match(LS.lokaltSvar('Når kan dette hogges?', sted(tynn)).tekst, /^Ikke ennå.*tidligst rundt 20\d\d/);
  assert.match(LS.lokaltSvar('Når kan dette hogges?', sted(moden)).tekst, /^Bestandet er hogstmodent.*ikke planlagt ennå/);
  assert.match(LS.lokaltSvar('Hva er tømmeret her verdt?', sted(moden)).tekst, /350 kubikk.*kroner i rotnetto/);
  assert.match(LS.lokaltSvar('Hvilke tiltak er planlagt her?', sted(tynn)).tekst, /gjødsling 2027/);
  assert.match(LS.lokaltSvar('Hvilke tiltak er planlagt her?', sted(moden)).tekst, /ingen planlagte tiltak/);
  assert.match(LS.lokaltSvar('Er det miljøhensyn jeg må ta?', sted(moden)).tekst, /kantsone mot vann/);
  assert.match(LS.lokaltSvar('Kan jeg kjøre med maskin her?', sted(tynn, { helning: 55, fukt: { navn: 'Våt mark', drift: 'Kjør bare på frossen mark.' } })).tekst, /svært bratt.*55 prosent.*våt mark/i);
  assert.match(LS.lokaltSvar('Fortell noe om fuglene', sted(tynn)).tekst, /Spør meg gjerne om hogst/);
  assert.match(LS.lokaltSvar('Hva står jeg i?', { S, nabo: true }).tekst, /utenfor planen/);
  assert.match(LS.lokaltSvar('Hva står jeg i?', { S, flate: { kategori: 'jordbruk', beskrivelse: 'Fulldyrka jord' } }).tekst, /fulldyrka jord/);
  assert.equal(LS.FORSLAG.length, 7); for (const f of LS.FORSLAG) assert.ok(LS.lokaltSvar(f, sted(moden)).tekst.length > 20, f);
  assert.match(LS.stedTekst(sted(tynn, { helning: 12 })), /står i bestand 7 \(Gran, bonitet 17, HK III.*Helning der brukeren står: 12 %/);
  // AI-kallet: plandata bare i første spørsmål, strømming, kort svar
  const kall = []; const lagKlient = (svar) => ({ beta: { messages: { stream: (p) => { kall.push(p); const ev = svar.split(' ').map((w, i) => ({ type: 'content_block_delta', delta: { type: 'text_delta', text: (i ? ' ' : '') + w } })); return { async *[Symbol.asyncIterator]() { yield* ev; }, finalMessage: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: svar }] }) }; } } } });
  const deler = []; const r1 = await LS.aiSvar(lagKlient('Ja, tynn i år.'), { sporsmal: 'Bør jeg tynne?', kontekst: 'PLAN', sted: sted(tynn), del: (t) => deler.push(t) });
  assert.equal(r1.tekst, 'Ja, tynn i år.'); assert.ok(deler.length >= 3); assert.equal(kall[0].model, 'claude-opus-5-5'); assert.equal(kall[0].output_config.effort, 'low'); assert.equal(kall[0].fallbacks, 'default'); assert.match(kall[0].messages[0].content[0].text, /<plandata>\nPLAN/);
  await LS.aiSvar(lagKlient('Ok.'), { sporsmal: 'Og her?', kontekst: 'PLAN', sted: sted(moden), historikk: [r1.melding, r1.svarMelding] });
  assert.equal(kall[1].messages.length, 3); assert.doesNotMatch(kall[1].messages[2].content[0].text, /plandata/); assert.match(kall[1].messages[2].content[0].text, /bestand 9/);
  await assert.rejects(LS.aiSvar({ beta: { messages: { stream: () => ({ async *[Symbol.asyncIterator]() {}, finalMessage: async () => ({ stop_reason: 'refusal', content: [] }) }) } } }, { sporsmal: 'x', kontekst: '', sted: sted(tynn) }), /avvist/);
});

test('kommuneanalyse: HTML-attributter kobles til id i rekkefølge', () => {
  const tab = (alder, gran) => `<table><tr><td>Bestandsalder</td><td><b>${alder}</b><td></td></tr><tr><td>Volum uten bark (m³/ha)</td><td><b>250</b></td></tr><tr><td>Prosentandel gran</td><td><b>${gran}</b><td></td></tr></table>`;
  const a = parseHtmlAlle(`<html>${tab(80, 90)}${tab(20, 10)}</html>`, ['11', '22']);
  assert.equal(a[1].gid, '22'); assert.equal(a[1].srtrealder, '20'); assert.equal(a[0].srvolub, '250');
  assert.equal(parseHtmlAlle(tab(1, 1), ['1', '2']), null, 'ulikt antall skal gi null');
});

test('kommuneanalyse: KMZ pakkes ut', async () => {
  const kml = '<kml><Placemark><name>SRVTRESLAG.42</name><Polygon><outerBoundaryIs><LinearRing><coordinates>11,60 11.001,60 11.001,60.001 11,60</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></kml>';
  const data = zlib.deflateRawSync(Buffer.from(kml));
  const navn = Buffer.from('doc.kml');
  const lok = Buffer.alloc(30); lok.writeUInt32LE(0x04034b50, 0); lok.writeUInt16LE(8, 8); lok.writeUInt32LE(data.length, 18); lok.writeUInt32LE(kml.length, 22); lok.writeUInt16LE(navn.length, 26);
  const sentral = Buffer.alloc(46); sentral.writeUInt32LE(0x02014b50, 0); sentral.writeUInt16LE(8, 10); sentral.writeUInt32LE(data.length, 20); sentral.writeUInt32LE(kml.length, 24); sentral.writeUInt16LE(navn.length, 28); sentral.writeUInt32LE(0, 42);
  const cdStart = lok.length + navn.length + data.length;
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10); eocd.writeUInt32LE(sentral.length + navn.length, 12); eocd.writeUInt32LE(cdStart, 16);
  const zip = Buffer.concat([lok, navn, data, sentral, navn, eocd]);
  const tekst = await pakkUtKmz(zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.length));
  assert.equal(tekst, kml);
  assert.equal(parseKml(tekst).get('42').type, 'Polygon');
});

test('veier: lengde, avstand og WKT', () => {
  const a = utmTilGeo(280000, 6680000, 33); const b = utmTilGeo(281000, 6680000, 33);
  const vei = { type: 'LineString', coordinates: [a, b] };
  assert.ok(Math.abs(lengdeM(vei) - 1000) < 0.5, String(lengdeM(vei)));
  assert.ok(Math.abs(avstandTilLinje(utmTilGeo(280500, 6680300, 33), vei) - 300) < 0.5);
  assert.ok(Math.abs(avstandTilLinje(utmTilGeo(282000, 6680000, 33), vei) - 1000) < 0.5, 'utenfor enden måles til endepunktet');
  const g = wktTilGeo('LINESTRING Z (280000 6680000 100, 281000 6680000 110)');
  assert.equal(g.type, 'LineString'); assert.ok(Math.abs(g.coordinates[1][0] - b[0]) < 1e-6);
  assert.equal(wktTilGeo('POINT Z (280000 6680000 5)').type, 'Point');
});

test('veier: terrengtransport bruker bare bilveier', () => {
  const kv = (x0, y0) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x0 + 100, y0], [x0 + 100, y0 + 100], [x0, y0 + 100], [x0, y0]].map(([x, y]) => utmTilGeo(x, y, 33))] });
  const bestand = [{ id: 'naer', geometri: kv(280450, 6680050) }, { id: 'langt', geometri: kv(280450, 6680750) }];
  const linje = (y) => ({ type: 'LineString', coordinates: [utmTilGeo(280000, y, 33), utmTilGeo(281000, y, 33)] });
  const veier = [{ id: 'bil', klasse: 3, geometri: linje(6680000) }, { id: 'traktor', klasse: 7, geometri: linje(6680800) }];
  const t = terrengtransport(bestand, veier);
  assert.ok(Math.abs(t.get('naer').meter - 100) < 1);
  assert.ok(Math.abs(t.get('langt').meter - 800) < 1, 'traktorveien skal ikke telle');
});

test('veier: vedlikeholdsforslag og kostnadsfordeling', () => {
  const veier = [{ id: 'v1', klasse: 3, lengde: 1000, tilstand: 'god' }, { id: 'v2', klasse: 7, lengde: 500, tilstand: 'darlig' }];
  const logg = [{ veiId: 'v1', type: 'grusing', aar: 2024, status: 'utfort' }, { veiId: 'v1', type: 'hovling', aar: 2026, status: 'planlagt' }];
  const f = foreslaaVedlikehold(veier, logg, 2026);
  const finn = (v, t) => f.find((x) => x.veiId === v && x.type === t);
  assert.equal(finn('v1', 'grusing').aar, 2030, 'grusing hvert 6. år');
  assert.equal(finn('v1', 'grusing').kostnad, 30000);
  assert.equal(finn('v1', 'hovling'), undefined, 'allerede planlagt');
  assert.equal(finn('v2', 'hovling'), undefined, 'traktorvei høvles ikke');
  assert.equal(finn('v2', 'grofterensk').aar, 2026, 'dårlig tilstand gir tiltak nå');
  const d = fordelKostnad(10000, [{ navn: 'A', andel: 60 }, { navn: 'B', andel: 60 }]);
  assert.equal(d[0].belop, 5000, 'andeler normaliseres');
  assert.equal(fordelKostnad(800, [])[0].belop, 800);
  const ny = nyVeiKostnad({ klasse: 3, lengde: 1000 }, STANDARD_VEIINNSTILLINGER);
  assert.equal(ny.brutto, 900000); assert.equal(ny.netto, 450000);
});

const kv = (x0, y0, s = 100) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s], [x0, y0]].map(([x, y]) => utmTilGeo(x, y, 33))] });
const pkt = (x, y) => ({ type: 'Point', coordinates: utmTilGeo(x, y, 33) });
const plan = (bestand, ekstra = {}) => ({ eiendom: { takstAar: 2024, grense: kv(279000, 6679000, 3000) }, bestand, veier: { veier: [{ id: 'v' }] }, innstillinger: STANDARD_INNSTILLINGER, ...ekstra });
const best = (id, x, y, o = {}) => ({ ...normaliserBestand({ nr: id, treslag: 'G', bonitet: 17, alder: 90, volum_daa: 30, areal: 10 }, kv(x, y), 10, 2026), id, ...o });

test('PEFC: 30 kravpunkter og alderstabell fra standarden', () => {
  assert.equal(KRAVPUNKTER.length, 30);
  assert.deepEqual(KRAVPUNKTER.map((k) => k.nr), Array.from({ length: 30 }, (_, i) => i + 1));
  assert.equal(pefcAlder(17).nedre, 60); assert.equal(pefcAlder(17).omlop, 80);
  assert.equal(pefcAlder(26).nedre, 45); assert.equal(pefcAlder(6).nedre, 95); assert.equal(pefcAlder(11).nedre, 80);
  assert.equal(ROVFUGLER.hubro.buffer, 400); assert.equal(ROVFUGLER.honsehauk.hensyn, 80); assert.equal(ROVFUGLER.musvak.buffer, 50);
});

test('PEFC: avstand og areal', () => {
  assert.equal(avstand(kv(280000, 6680000), kv(280050, 6680050)), 0, 'overlapp');
  assert.ok(Math.abs(avstand(kv(280000, 6680000), kv(280300, 6680000)) - 200) < 0.5);
  assert.ok(Math.abs(avstand(kv(280000, 6680000), pkt(280150, 6680050)) - 50) < 0.5);
  assert.equal(avstand(kv(280000, 6680000), pkt(280050, 6680050)), 0, 'punkt inni');
  assert.ok(Math.abs(arealDaa(kv(280000, 6680000)) - 10) < 0.01);
  assert.equal(avstand(kv(280000, 6680000), kv(281000, 6680000), 100), Infinity, 'rask avvisning');
});

test('PEFC 2.105: registrering av drivstoff, drikkevann, sprøyting, reinbeite, hekkeplass, nyoppdagede kulturminner og avsatt brent skog', async () => {
  const PF = await import('../js/pefc.js');
  const iAar = 2026; const f = (S, P) => PF.kontroller(S, P, { iAar });
  const har = (l, krav, nivaa, re) => l.some((x) => x.krav === krav && x.nivaa === nivaa && (!re || re.test(x.tittel + ' ' + x.tekst)));
  // Nye typer og punkt/flate/linje-valg
  for (const t of ['drivstofflager', 'drikkevann', 'sproyteflate', 'reinbeite', 'hekkeplass', 'brannavsatt']) assert.ok(PF.OBJEKTTYPER[t], t);
  assert.deepEqual(PF.OBJEKTTYPER.kulturminne.geomValg, ['flate', 'punkt']); assert.deepEqual(PF.OBJEKTTYPER.vann.geomValg, ['linje', 'flate']);
  for (const nr of [7, 12, 18]) assert.ok(PF.KRAVPUNKTER.find((k) => k.nr === nr).auto, `K${nr} kontrolleres automatisk`);
  assert.equal(Object.keys(PF.SJELDNE_FUGLER).length, 7); assert.equal(Object.keys(PF.REINOMRADER).join(''), 'abcdefgh');
  // K12 drivstoff 50 m fra drikkevann
  let P = PF.tomPefc(); P.objekter.push({ id: 'd1', type: 'drivstofflager', geometri: pkt(280000, 6680000) });
  assert.ok(har(f(plan([]), P), 12, 'info'), 'uten registrert drikkevann: sjekk');
  P.objekter.push({ id: 'b1', type: 'drikkevann', geometri: pkt(280030, 6680000) });
  assert.ok(har(f(plan([]), P), 12, 'varsel', /30 m/));
  P.objekter[1].geometri = pkt(280080, 6680000); assert.ok(har(f(plan([]), P), 12, 'ok'));
  // K18 sprøyting: 25 m sone og dokumentasjon
  P = PF.tomPefc(); P.objekter.push({ id: 's1', type: 'sproyteflate', geometri: kv(280000, 6680000) }, { id: 'v1', type: 'vann', geometri: { type: 'LineString', coordinates: [utmTilGeo(280120, 6679900, 33), utmTilGeo(280120, 6680200, 33)] } });
  let l = f(plan([]), P); assert.ok(har(l, 18, 'avvik', /25 m/)); assert.ok(har(l, 18, 'varsel', /middel/));
  P.objekter[1].geometri = { type: 'LineString', coordinates: [utmTilGeo(280140, 6679900, 33), utmTilGeo(280140, 6680200, 33)] };
  Object.assign(P.objekter[0], { middel: 'Glyfosat', dato: '2026-06-01' });
  l = f(plan([]), P); assert.ok(!har(l, 18, 'avvik') && har(l, 18, 'ok'));
  // Vann som flate (innsjø) gir også sprøytefri sone
  P.objekter[1].geometri = kv(280110, 6680000, 50); assert.ok(har(f(plan([]), P), 18, 'avvik'));
  // K7 reindrift: over 100 daa samme år, og uansett areal ved markberedning i kalvingsland
  const store = [0, 1].map((i) => best(`r${i}`, 281000 + i * 400, 6680000, { areal: 60, tiltak: [{ id: `rt${i}`, type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] }));
  P = PF.tomPefc(); P.objekter.push({ id: 'rb', type: 'reinbeite', geometri: kv(280900, 6679900, 1200) });
  l = f(plan(store), P); assert.ok(har(l, 7, 'varsel', /120 daa i 2027/)); const v = l.find((x) => x.krav === 7);
  assert.equal(v.vurdering, 'reindrift-2027');
  P.kravstatus['reindrift-2027'] = { status: 'ok', dato: '2026-12-26' }; assert.ok(har(f(plan(store), P), 7, 'ok'));
  const liten = best('lit', 281000, 6680000, { areal: 10, tiltak: [{ id: 'm1', type: 'markberedning', aar: 2027, status: 'planlagt' }] });
  P = PF.tomPefc(); P.objekter.push({ id: 'rb', type: 'reinbeite', omrade: 'f', geometri: kv(280900, 6679900, 1200) });
  assert.ok(har(f(plan([liten]), P), 7, 'varsel', /kalvingsland/));
  P.objekter[0].omrade = 'a'; assert.ok(!har(f(plan([liten]), P), 7, 'varsel'), '10 daa i trekklei: ikke varslingsplikt');
  // K26 hekkeplass
  const hb = best('h', 282000, 6680000, { tiltak: [{ id: 'h1', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] });
  P = PF.tomPefc(); P.objekter.push({ id: 'hp', type: 'hekkeplass', art: 'trelerke', geometri: pkt(282150, 6680050) });
  assert.ok(har(f(plan([hb]), P), 26, 'varsel', /Trelerke/));
  P.objekter[0].geometri = pkt(282300, 6680050); assert.ok(!har(f(plan([hb]), P), 26, 'varsel', /Trelerke/));
  // K30 nyoppdaget kulturminne (punkt) og livsløpstre i sikringssone
  P = PF.tomPefc(); P.objekter.push({ id: 'k1', type: 'kulturminne', nyoppdaget: true, geometri: pkt(283000, 6680000) }, { id: 'k2', type: 'kulturminne', geometri: kv(284000, 6680000, 40) }, { id: 'l1', type: 'livslopstre', antall: 1, geometri: pkt(284010, 6680010) });
  l = f(plan([]), P); assert.ok(har(l, 30, 'varsel', /ikke meldt/)); assert.ok(har(l, 30, 'varsel', /sikringssonen/));
  P.objekter[0].meldt = '2026-12-26'; assert.ok(har(f(plan([]), P), 30, 'ok', /meldt/));
  // K29 avsatt brent skog
  P = PF.tomPefc(); P.objekter.push({ id: 'br', type: 'brann', geometri: kv(285000, 6680000, 100) });
  assert.ok(har(f(plan([]), P), 29, 'varsel', /Sett av 5 daa/));
  P.objekter.push({ id: 'ba', type: 'brannavsatt', registrert: '2026-08-01', geometri: kv(285000, 6680000, 71) });
  assert.ok(har(f(plan([]), P), 29, 'ok'));
  const iBrann = best('bb', 285000, 6680000, { tiltak: [{ id: 'b9', type: 'sluttavvirkning', aar: 2030, status: 'planlagt' }] });
  assert.ok(har(f(plan([iBrann]), P), 29, 'avvik', /urørt til 2036/));
  // K24 bergvegg og K27 gytebekk / begrunnelse
  assert.match(PF.bergveggTekst('hubro'), /100 m til hver side og 50 m fra foten/); assert.equal(PF.bergveggTekst('musvak'), '');
  const kb = best('kb', 286000, 6680000, { tiltak: [{ id: 'kt', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] });
  P = PF.tomPefc(); P.objekter.push({ id: 'g1', type: 'vann', gytebekk: true, geometri: { type: 'LineString', coordinates: [utmTilGeo(286110, 6679900, 33), utmTilGeo(286110, 6680200, 33)] } });
  assert.ok(har(f(plan([kb]), P), 27, 'varsel', /Gytebekk/));
  kb.kantsone = { daa: 1.2, bredde: 15 };
  const k27 = f(plan([kb]), P).find((x) => x.krav === 27 && /Hold kantsonen/.test(x.tittel));
  assert.ok(k27); { assert.equal(k27.tiltakId, 'kt'); P.klareringer.kt = { begrunnelseKantsone: 'Ensjiktet, ustabil granskog' }; assert.ok(har(f(plan([kb]), P), 27, 'ok', /begrunnet/)); }
});

test('Utvalgsbøtte: navngitte utvalg, summer per treslag, hogstklasse og verdi, CSV og tekst', async () => {
  const U = await import('../js/utvalg.js');
  const S = { bestand: [best('a', 280000, 6680000, { areal: 10, volum_daa: 30, treslag: 'G', treslagAndel: { G: 0.6, F: 0.4, L: 0 } }), best('b', 280200, 6680000, { areal: 20, treslag: 'F' }), best('c', 280400, 6680000, { areal: 5 })] };
  S.bestand[1].volumDaa = 10; S.bestand[0].volumDaa = 30; S.bestand[2].volumDaa = 20;
  for (const b of S.bestand) b.takstAar = 2026;
  const ut = U.nyttUtvalg(S, 'Hogst vinter 2027', new Date('2026-12-26'));
  assert.equal(S.utvalg.aktiv, ut.id); assert.equal(U.aktivtUtvalg(S).navn, 'Hogst vinter 2027');
  assert.equal(U.veksle(ut, 'a'), true); U.veksle(ut, 'b'); U.veksle(ut, 'x');
  assert.equal(U.veksle(ut, 'x'), false, 'trykk igjen tar ut');
  const liste = U.bestandI(S, ut); assert.deepEqual(liste.map((b) => b.id), ['a', 'b']);
  const inn = { ...STANDARD_INNSTILLINGER, pris: { G: 600, F: 500, L: 400 }, drift: { G: 200, F: 200, L: 200 } };
  const s = U.oppsummer(liste, { inn, iAar: 2026 });
  assert.equal(s.antall, 2); assert.equal(s.areal, 30); assert.equal(Math.round(s.volum), 500); assert.ok(!s.framskrevet);
  assert.equal(Math.round(s.perTreslag.G), 180); assert.equal(Math.round(s.perTreslag.F), 320, '40 % av 300 + 200');
  assert.equal(Math.round(s.brutto), 180 * 600 + 320 * 500); assert.equal(Math.round(s.netto), 180 * 600 + 320 * 500 - 500 * 200);
  assert.equal(s.arealTreslag.G, 10); assert.equal(s.arealTreslag.F, 20);
  assert.equal(Object.values(s.perHk).reduce((a, b) => a + b, 0) + s.utenHk, 30);
  // Eldre takst skrives fram
  const gammel = { ...S.bestand[2], takstAar: 2016, alder: 40, ekstra: {} };
  const sf = U.oppsummer([gammel], { inn, iAar: 2026 }); assert.ok(sf.framskrevet && sf.fram > sf.volum); assert.equal(gammel.takstAar, 2016, 'bestandet endres ikke');
  U.settMange(ut, ['a', 'b', 'c'], true); assert.equal(U.bestandI(S, ut).length, 3); U.settMange(ut, ['c'], false); assert.equal(U.bestandI(S, ut).length, 2);
  const csv = U.somCsv(liste, { inn, iAar: 2026 }).split('\n'); assert.equal(csv.length, 4); assert.match(csv[0], /Bestand;Teig;Areal daa/); assert.match(csv[3], /^Sum;;30;/);
  assert.match(U.somTekst(ut, liste, s, { eiendom: 'Test', iAar: 2026 }), /Hogst vinter 2027 – Test\n2 bestand, 30,0 daa[\s\S]*Gran 180 m³ \(36 %\)/);
  // Oppdrag fra utvalget: planlagt tiltak gjenbrukes, nytt lages der det mangler, miljøfigur og opptatt hoppes over
  const O = await import('../js/oppdrag.js');
  S.oppdrag = []; S.bestand.push(best('m', 280600, 6680000, { miljo: true }), best('o', 280800, 6680000));
  S.bestand[0].tiltak = [{ id: 'ta', type: 'sluttavvirkning', aar: 2028, status: 'planlagt' }];
  S.bestand[4].tiltak = [{ id: 'to', type: 'sluttavvirkning', aar: 2027, status: 'planlagt', oppdragId: 'o0' }]; S.oppdrag.push({ id: 'o0', nr: 'O-2026-01', status: 'bestilt', type: 'sluttavvirkning', linjer: [] });
  const plan = U.planleggOppdrag(S, S.bestand, 'sluttavvirkning', { aar: 2027 });
  assert.deepEqual([plan.bruk.length, plan.nye.length, plan.miljo.length, plan.opptatt.length], [1, 2, 1, 1]);
  assert.equal((S.bestand[1].tiltak || []).length, 0, 'planlegging endrer ingenting');
  const valgte = U.utforOppdragsplan(plan, { nyId: (p) => `${p}${Math.random()}`, navn: 'Vinter' });
  const r = O.lagOppdrag(S, valgte, { nyId: (p) => `${p}x`, iAar: 2026 });
  assert.equal(r.oppdrag.length, 1); assert.equal(r.oppdrag[0].linjer.length, 3);
  assert.equal(S.bestand[0].tiltak.length, 1, 'gjenbruker planlagt tiltak'); assert.equal(S.bestand[1].tiltak[0].aar, 2027);
  assert.ok(valgte.every((v) => v.tiltak.oppdragId === r.oppdrag[0].id));
  assert.equal(U.planleggOppdrag(S, S.bestand, 'markberedning').miljo.length, 0, 'miljøfigur stoppes bare for hogst');
  U.slettUtvalg(S, ut.id); assert.equal(U.aktivtUtvalg(S), null);
});

test('Tiltaksbøtte: plukk tiltak, summer per type, år og treslag, skogfond og tilskudd, flytt, utført og oppdrag', async () => {
  const T = await import('../js/tiltaksutvalg.js');
  const S = { bestand: [best('a', 280000, 6680000, { areal: 10, treslag: 'G' }), best('b', 280200, 6680000, { areal: 20, treslag: 'F' }), best('m', 280400, 6680000, { areal: 5, miljo: true })], oppdrag: [], utvalg: { liste: [{ id: 'u1', navn: 'Bestand', ider: ['a'] }], aktiv: 'u1' } };
  S.bestand[0].volumDaa = 30; S.bestand[0].alder = 90;
  S.bestand[0].tiltak = [{ id: 'h1', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }, { id: 'p1', type: 'planting', aar: 2028, status: 'planlagt' }];
  S.bestand[1].tiltak = [{ id: 'u2', type: 'ungskogpleie', aar: 2027, status: 'planlagt' }, { id: 'x', type: 'tynning', aar: 2020, status: 'utfort' }];
  S.bestand[2].tiltak = [{ id: 'hm', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }];
  const ut = T.nyttUtvalg(S, 'Vinter', new Date('2026-12-26'));
  assert.equal(S.tiltaksutvalg.aktiv, ut.id); assert.equal(S.utvalg.liste.length, 1, 'bestandsbøtta påvirkes ikke');
  assert.deepEqual(T.trykkBestand(ut, S.bestand[0]), { handling: 'lagt-til', antall: 2 });
  assert.deepEqual(T.trykkBestand(ut, S.bestand[1], { type: 'ungskogpleie' }), { handling: 'lagt-til', antall: 1 }, 'filter på type, utført tas ikke med');
  assert.equal(T.trykkBestand(ut, S.bestand[0]).handling, 'fjernet'); T.trykkBestand(ut, S.bestand[0]);
  ut.ider.push('hm');
  const liste = T.tiltakI(S, ut); assert.deepEqual(liste.map(({ t }) => t.id), ['h1', 'u2', 'hm', 'p1'], 'etter år og bestand');
  const inn = { ...STANDARD_INNSTILLINGER, kostPerDaa: { ...STANDARD_INNSTILLINGER.kostPerDaa, planting: 300, ungskogpleie: 200 } };
  const s = T.oppsummer(liste, { inn, iAar: 2026, satser: { skogkultur: 50 } });
  assert.equal(s.antall, 4); assert.equal(s.antallBestand, 3);
  assert.equal(s.perType.planting.kostnad, 3000); assert.equal(s.perType.ungskogpleie.kostnad, 4000); assert.equal(s.kostnad, 7000);
  assert.ok(s.m3 > 0 && Math.abs(s.perTreslag.G + s.perTreslag.F + s.perTreslag.L - s.m3) < 0.01);
  assert.ok(Math.abs(s.skogfond - (s.brutto * inn.skogfondProsent) / 100) < 0.01);
  assert.equal(Math.round(s.netto), Math.round(s.nettoHogst - 7000));
  assert.deepEqual(Object.keys(s.perAar), ['2027', '2028']); assert.equal(s.perAar[2027].antall, 3);
  const nmsk = s.tilskudd.poster.find((p) => /Skogkultur/.test(p.navn)); assert.equal(nmsk.kr, 3500, '50 % av 7000');
  assert.ok(s.tilskudd.poster.some((p) => /Tettere planting/.test(p.navn) && p.mulig === 900));
  assert.ok(T.oppsummer(liste, { inn, iAar: 2026 }).tilskudd.manglerSats, 'uten kommunens sats');
  // Oppdrag: miljøfigur med hogst hoppes over
  const o = T.tilOppdrag(S, liste); assert.equal(o.valgte.length, 3); assert.equal(o.hopp.miljo, 1);
  // Flytt år og marker utført
  assert.equal(T.flyttAar(liste, 2029), 4); assert.ok(liste.every(({ t }) => t.aar === 2029));
  assert.equal(T.markerUtfort(liste.slice(0, 1), { idag: '2026-12-26', nullstillHogst: true }), 1);
  assert.equal(S.bestand[0].tiltak[0].status, 'utfort'); assert.equal(S.bestand[0].alder, 0);
  assert.equal(T.flyttAar(liste, 2030), 3, 'utførte flyttes ikke');
  const csv = T.somCsv(liste, { inn, iAar: 2026 }).split('\n'); assert.equal(csv.length, 6); assert.match(csv[0], /^\ufeffÅr;Bestand;Tiltak/);
  assert.match(T.somTekst(ut, liste, s), /Vinter\n4 tiltak i 3 bestand/);
  // Delflater: tegnet flate over to bestand. Bestand b har ungskogpleie (får flaten), a får nytt tiltak.
  const geo = { type: 'MultiPolygon', coordinates: [] }; let n = 0; const nyIdT = (p) => `${p}x${++n}`;
  const ut2 = T.nyttUtvalg(S, 'Delflater');
  const r = T.leggFlateIBotte(ut2, [{ b: S.bestand[0], daa: 4, andel: 0.4, geometri: geo }, { b: S.bestand[1], daa: 19.5, andel: 0.975, geometri: geo }, { b: S.bestand[2], daa: 0.05, andel: 0.01, geometri: geo }], { type: 'ungskogpleie', aar: 2029, nyId: nyIdT, idag: '2026-12-26' }); // u2 ligger i 2030 – innen ± 2 år
  assert.equal(r.antall, 2); assert.equal(r.nye, 1); assert.equal(r.endret, 1, 'eksisterende planlagt tiltak av samme type får flaten');
  const ny = S.bestand[0].tiltak.find((t) => t.id === 'tx1'); assert.equal(ny.arealDaa, 4); assert.equal(ny.dekning, geo); assert.equal(ny.type, 'ungskogpleie');
  assert.equal(S.bestand[1].tiltak.find((t) => t.id === 'u2').dekning, undefined, 'over 95 % gjelder hele bestandet');
  assert.equal(S.bestand[1].tiltak.find((t) => t.id === 'u2').aar, 2029, 'får det valgte året');
  assert.equal(T.forhandsvisFlate(ut2, [{ b: S.bestand[1], daa: 5, andel: 0.25 }], { type: 'ungskogpleie', aar: 2040 }).nye, 1, 'langt unna i tid gir nytt tiltak');
  assert.deepEqual(ut2.ider.sort(), ['tx1', 'u2']); assert.match(r.tekst, /1 nye tiltak, 1 fikk ny flate/);
  assert.equal(Math.round(T.oppsummer(T.tiltakI(S, ut2), { inn, iAar: 2026 }).perType.ungskogpleie.areal * 10), 240, '4 daa + hele bestand b (20 daa)');
  T.settFlate(ny, { geometri: geo, daa: 2.345, andel: 0.2 }); assert.equal(ny.arealDaa, 2.35);
  assert.deepEqual(T.forhandsvisFlate(ut2, [{ b: S.bestand[0], daa: 3, andel: 0.3 }, { b: S.bestand[2], daa: 0.2, andel: 0.04 }], { type: 'planting', aar: 2029 }), { bestand: 1, nye: 0, endres: 1, daa: 3 }, 'kantbit tas ikke med');
  T.settFlate(ny, { geometri: null }); assert.equal(ny.dekning, undefined); assert.equal(ny.arealDaa, undefined);
});

test('PEFC: minstealder for sluttavvirkning (K15)', () => {
  const ung = best('ung', 280000, 6680000, { alder: 50 });
  ung.tiltak = [{ id: 't1', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }];
  let f = kontroller(plan([ung]), tomPefc(), { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 15 && x.nivaa === 'avvik' && x.tiltakId === 't1'), 'G17 50 år < 60');
  const P = tomPefc(); P.klareringer.t1 = { begrunnelseMinstealder: 'Utilfredsstillende tetthet' };
  f = kontroller(plan([ung]), P, { iAar: 2026 });
  assert.ok(!f.some((x) => x.krav === 15 && x.nivaa === 'avvik'), 'begrunnelse lukker avviket');
});

test('PEFC: foryngelse innen 3 år (K15)', () => {
  const b = best('h', 280000, 6680000);
  b.tiltak = [{ id: 's', type: 'sluttavvirkning', aar: 2021, status: 'utfort', utfortDato: '2021-05-01' }];
  let f = kontroller(plan([b]), tomPefc(), { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 15 && x.nivaa === 'avvik' && /Foryngelse/.test(x.tittel)));
  b.tiltak.push({ id: 'p', type: 'planting', aar: 2022, status: 'utfort' });
  f = kontroller(plan([b]), tomPefc(), { iAar: 2026 });
  assert.ok(!f.some((x) => x.krav === 15 && /Foryngelse|Planting/.test(x.tittel)));
});

test('PEFC: rovfugl, nøkkelbiotop, BVO og livsløpstrær', () => {
  const b = best('b', 280000, 6680000);
  b.tiltak = [{ id: 's', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }];
  const P = tomPefc();
  P.objekter.push({ id: 'r', type: 'rovfuglreir', art: 'honsehauk', sisteHekking: 2024, geometri: pkt(280150, 6680050) }); // 50 m unna
  P.objekter.push({ id: 'n', type: 'noekkelbiotop', geometri: kv(280080, 6680080, 40) });
  let f = kontroller(plan([b]), P, { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 24 && x.nivaa === 'avvik'), 'innenfor 80 m hensynsområde');
  assert.ok(f.some((x) => x.krav === 24 && x.nivaa === 'varsel' && /1. mars–31. juli/.test(x.tittel)));
  assert.ok(f.some((x) => x.krav === 22 && x.nivaa === 'avvik' && x.bestandId === 'b'), 'hogst i nøkkelbiotop');
  P.objekter[0].sisteHekking = 2010; // over 10 år siden
  f = kontroller(plan([b]), P, { iAar: 2026 });
  assert.ok(!f.some((x) => x.krav === 24), 'hensyn utløpt');
  // BVO-krav over 1500 daa
  const mange = Array.from({ length: 160 }, (_, i) => best(`m${i}`, 282000 + (i % 40) * 100, 6681000 + Math.floor(i / 40) * 100));
  f = kontroller(plan(mange), tomPefc(), { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 23 && x.nivaa === 'avvik'));
  // Livsløpstrær etter utført hogst
  const h = best('h', 280000, 6680000); h.tiltak = [{ id: 'u', type: 'sluttavvirkning', aar: 2025, status: 'utfort', utfortDato: '2025-01-01' }, { id: 'p', type: 'planting', aar: 2026, status: 'planlagt' }];
  const P2 = tomPefc(); P2.objekter.push({ id: 'l', type: 'livslopstre', antall: 9, geometri: pkt(280050, 6680050) });
  f = kontroller(plan([h]), P2, { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 13 && x.nivaa === 'avvik' && /9 av minst 10/.test(x.tekst)));
  P2.objekter[0].antall = 10;
  f = kontroller(plan([h]), P2, { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 13 && x.nivaa === 'ok'));
});

test('PEFC: kantsone, kulturminne og status per kravpunkt', () => {
  const b = best('b', 280000, 6680000); b.tiltak = [{ id: 's', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }, { id: 'm', type: 'markberedning', aar: 2027, status: 'planlagt' }];
  const P = tomPefc();
  P.objekter.push({ id: 'v', type: 'vann', geometri: { type: 'LineString', coordinates: [utmTilGeo(280000, 6680110, 33), utmTilGeo(280100, 6680110, 33)] } });
  P.objekter.push({ id: 'k', type: 'kulturminne', geometri: kv(280040, 6680040, 5) });
  const f = kontroller(plan([b]), P, { iAar: 2026 });
  assert.ok(f.some((x) => x.krav === 27), 'kantsone mot bekk 10 m unna');
  assert.ok(f.some((x) => x.krav === 30));
  assert.ok(f.some((x) => x.krav === 16 && /5 m fra kulturminner/.test(x.tekst)));
  const st = kravStatus(f, P);
  assert.equal(st[27].status, 'varsel'); assert.equal(st[2].status, 'ikke-vurdert');
  P.kravstatus[2] = { status: 'ok' };
  assert.equal(kravStatus(f, P)[2].status, 'ok');
  const kl = klareringStatus(b.tiltak[0], b, f, P);
  assert.equal(kl.klar, false); assert.ok(kl.mangler > 10);
});

test('Verdi: jordverdi følger Faustmann og omløpet respekterer PEFC', () => {
  const inn = STANDARD_INNSTILLINGER;
  const { lev, omlop } = jordverdi('G', 17, inn, STANDARD_VERDI);
  assert.ok(omlop >= pefcAlder(17).nedre, `omløp ${omlop}`);
  assert.ok(lev > 0, `LEV ${lev}`);
  // Høyere rente gir lavere jordverdi
  assert.ok(jordverdi('G', 17, inn, { ...STANDARD_VERDI, rente: 5 }).lev < lev);
});

test('Verdi: bestandsverdi, slaktverdi og eiendomsverdi', () => {
  const inn = STANDARD_INNSTILLINGER;
  const gammel = normaliserBestand({ id: 'a', nr: '1', areal: 10, treslag: 'G', bonitet: 17, alder: 110, volumDaa: 30 });
  const ung = normaliserBestand({ id: 'b', nr: '2', areal: 10, treslag: 'G', bonitet: 17, alder: 20, volumDaa: 3 });
  const vg = bestandsverdi(gammel, inn, STANDARD_VERDI, { iAar: 2026 });
  assert.ok(vg.perDaa >= vg.slaktPerDaa, 'forventningsverdi ≥ slaktverdi for moden skog');
  assert.ok(vg.hogstAar >= 2026 && vg.hogstAar <= 2036, `hogstår ${vg.hogstAar}`);
  const vu = bestandsverdi(ung, inn, STANDARD_VERDI, { iAar: 2026 });
  assert.ok(vu.alderVedHogst >= pefcAlder(17).nedre, 'ikke hogst under nedre aldersgrense');
  assert.ok(vu.perDaa > vu.slaktPerDaa, 'ung skog er verdt mer enn slaktverdien');
  const S = { bestand: [gammel, ung], innstillinger: inn, veier: { vedlikehold: [{ status: 'planlagt', aar: 2027, kostnad: 5000 }] } };
  const r = verdiberegning(S, { ...STANDARD_VERDI, annenInntekt: 3000 }, { iAar: 2026 });
  assert.ok(Math.abs(r.skog - (vg.perDaa + vu.perDaa) * 10) < 1);
  assert.equal(r.veiPerAar, 1000);
  assert.ok(Math.abs(r.eiendom - (r.skog + 2000 / 0.03)) < 1);
  const uten = verdiberegning(S, STANDARD_VERDI, { iAar: 2026, utenProduksjonIder: new Set([gammel.id]) });
  assert.equal(uten.rader[0].verdi, 0);
  const fs = folsomhet(S, STANDARD_VERDI, [2, 4], { iAar: 2026 });
  assert.ok(fs[0].skog > fs[1].skog);
});

test('Verdi: kalibrering mot SSB-pris beholder forholdet mellom treslag', () => {
  const reg = (nr, pris) => ({ nr, navn: nr, pris, volum: 10000, perTreslag: { G: 8000, F: 2000, L: 0 } });
  const d = { aar: 2025, kommune: reg('3238', 500), fylke: reg('32', 480), land: reg('0', 470), grunnlag: '3238' };
  const k = kalibrerPriser(d, { G: 600, F: 400, L: 300 });
  assert.ok(Math.abs((0.8 * k.G + 0.2 * k.F) - 500) < 2);
  assert.ok(Math.abs(k.G / k.F - 1.5) < 0.01);
});

test('Datagrunnlag: alder på kilder og feil som ikke stopper', async () => {
  const naa = Date.parse('2026-10-04T12:00:00Z');
  assert.equal(kildeStatus(null).niva, 'mangler');
  assert.equal(kildeStatus({ hentet: '2026-10-01T12:00:00Z' }, naa).niva, 'fersk');
  assert.equal(kildeStatus({ hentet: '2026-03-01T12:00:00Z' }, naa).niva, 'bor');
  assert.equal(kildeStatus({ hentet: '2024-01-01T12:00:00Z' }, naa).niva, 'gammel');
  assert.equal(kildeStatus({ hentet: '2026-10-01T12:00:00Z', feil: 'x' }, naa).niva, 'feil');
  const plan = { eiendom: { grense: { type: 'Polygon', coordinates: [[[11, 60], [11.01, 60], [11.01, 60.01], [11, 60]]] } }, bestand: [] };
  let n = 0;
  const r = await hentDatagrunnlag(plan, { hvilke: ['nvdb', 'ssb'], kommunenr: '3238', nyId: () => `id${n++}`, hent: async () => { throw new Error('nede'); } });
  assert.equal(r.feil.length, 2);
  assert.ok(plan.datakilder && !plan.datakilder.ssb);
});

test('Etikettpunkt ligger inne i en L-formet flate', () => {
  const L = { type: 'Polygon', coordinates: [[[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10], [0, 0]]].map((r) => r.map(([x, y]) => [11 + x / 1000, 60 + y / 2000])) };
  const p = etikettPunkt(L);
  assert.ok(punktIGeometri(p, L));
  const mp = { type: 'MultiPolygon', coordinates: [L.coordinates, [[[12, 61], [12.0001, 61], [12.0001, 61.0001], [12, 61]]]] };
  assert.ok(punktIGeometri(etikettPunkt(mp), L), 'bruker største del');
});

test('Deling av bestand med linje', () => {
  const g = (pts) => pts.map(([x, y]) => [11 + x / 10000, 60 + y / 20000]);
  const kv = { type: 'Polygon', coordinates: [g([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]])] };
  const hel = arealM2(kv);
  // Linje tvers over, med knekk
  let r = delFlate(kv, g([[3, -2], [4, 5], [3, 12]]));
  assert.ok(r.deler, r.feil);
  assert.ok(Math.abs(arealM2(r.deler[0]) + arealM2(r.deler[1]) - hel) < 0.01);
  assert.ok(arealM2(r.deler[0]) >= arealM2(r.deler[1]));
  // Linje som starter og slutter inne i flaten forlenges til grensen
  r = delFlate(kv, g([[5, 1], [5, 9]]));
  assert.ok(Math.abs(arealM2(r.deler[0]) - hel / 2) / hel < 1e-6);
  // Linje som ikke krysser
  assert.ok(delFlate(kv, g([[20, 0], [20, 10]])).feil);
  // Hull havner i riktig del
  const medHull = { type: 'Polygon', coordinates: [...kv.coordinates, g([[7, 4], [8, 4], [8, 5], [7, 5], [7, 4]])] };
  r = delFlate(medHull, g([[5, -1], [5, 11]]));
  assert.equal(r.deler.reduce((s, d) => s + d.coordinates.length, 0), 3);
  assert.ok(Math.abs(arealM2(r.deler[0]) + arealM2(r.deler[1]) - arealM2(medHull)) < 0.01);
  assert.ok(delFlate(medHull, g([[7.5, -1], [7.5, 11]])).feil, 'krysser hull');
  // L-form der linjen kutter av en arm
  const L = { type: 'Polygon', coordinates: [g([[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10], [0, 0]])] };
  r = delFlate(L, g([[-1, 6], [3, 6]]));
  assert.ok(Math.abs(arealM2(r.deler[0]) + arealM2(r.deler[1]) - arealM2(L)) < 0.01);
  assert.equal(nyttNr('1-9', ['1-9', '1-12', '2-30']), '1-13');
  assert.equal(nyttNr('17', ['17', '3']), '18');
});

test('AI: plankontekst og trygg visning av svar', () => {
  const d = lagDemo(2026);
  const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, registreringer: [] };
  const k = lagKontekst(S, { iAar: 2026 });
  assert.ok(k.includes('## Bestand') && k.includes('Demoskogen'));
  const del = k.split('## Bestand')[1].split('\n\n')[0];
  assert.equal(del.split('\n').length - 2, S.bestand.length, 'én linje per bestand');
  const b = S.bestand[0];
  const html = markdownTilHtml(`**Hogst** i [[${b.nr}]] og [[999]]\n- en <script>alert(1)</script>\n| a | b |\n|---|---|\n| 1 | 2 |`, (nr) => S.bestand.find((x) => String(x.nr) === nr));
  assert.ok(html.includes(`data-ai-bestand="${b.id}"`));
  assert.ok(html.includes('<b>999</b>'), 'ukjent bestand blir ren tekst');
  assert.ok(!html.includes('<script>') && html.includes('&lt;script&gt;'));
  assert.ok(html.includes('<table') && html.includes('<td>2</td>') && html.includes('<li>'));
});

test('Skogbrand: brannfare, retningslinjer og forsikringsvilkår', () => {
  assert.equal(brannnivaa(2).id, 'gronn'); assert.equal(brannnivaa(8).id, 'gul'); assert.equal(brannnivaa(15).id, 'oransje'); assert.equal(brannnivaa(25).id, 'rod'); assert.equal(brannnivaa(45).id, 'morkerod');
  assert.ok(retningslinjerFor('gronn').some((r) => /25 liter/.test(r)));
  assert.ok(!retningslinjerFor('gronn').some((r) => /SAMRÅD/.test(r)));
  assert.ok(retningslinjerFor('morkerod').some((r) => /SAMRÅD/.test(r)) && retningslinjerFor('morkerod').some((r) => /Markberedning/.test(r)));
  assert.ok(iBrannsesong(new Date('2026-07-01')) && !iBrannsesong(new Date('2026-10-01')) && iBrannsesong(new Date('2026-04-15')));
  const storm = { type: 'storm', skadeprosent: 30 };
  assert.equal(forsikringsvurdering(storm, { skadeDaa: 25 }).status, 'ok');
  assert.equal(forsikringsvurdering(storm, { skadeDaa: 15 }).status, 'under');
  assert.equal(forsikringsvurdering({ type: 'storm', skadeprosent: 20 }, { skadeDaa: 40 }).status, 'under');
  assert.equal(forsikringsvurdering({ type: 'bille', skadeprosent: 80 }, { skadeDaa: 40 }).status, 'ikke');
  assert.equal(forsikringsvurdering({ type: 'brann', skadeprosent: 100 }, { skadeDaa: 1 }).status, 'ok');
  assert.deepEqual(brannkostnader({ timer: [{ timer: 4, type: 'vakthold', attestert: true }, { timer: 2, type: 'traktor' }] }), { timer: 6, kr: 2400, attestert: 1200 });
  const o = oppgaverFor({ type: 'storm', dato: '2026-10-04', oppdaget: '2026-10-04' });
  assert.equal(o.find((x) => x.id === 'bille').frist, '2027-05-01');
  assert.ok(o.some((x) => x.id === 'vent'));
});

test('Skogbrand: risiko per bestand, naboer og skadeberegning', () => {
  const kv = (x, y, s = 200) => ({ type: 'Polygon', coordinates: [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]].map(([a, b]) => utmTilGeo(a, b, 33))] });
  const b = (id, x, props) => ({ ...normaliserBestand({ nr: id, areal: 40, ...props }, kv(x, 6680000), 40, 2026), id });
  const hoy = b('1', 280000, { treslag: 'G', bonitet: 20, alder: 75, hoyde: 24, volumDaa: 40 });
  const naboHogd = b('2', 280200, { treslag: 'G', bonitet: 20, alder: 2, volumDaa: 1 });
  const furu = b('3', 280600, { treslag: 'F', bonitet: 8, alder: 90, hoyde: 13, volumDaa: 10 });
  const ung = b('4', 281000, { treslag: 'G', bonitet: 17, alder: 30, hoyde: 13, treantall: 180, volumDaa: 12 });
  const S = { bestand: [hoy, naboHogd, furu, ung], innstillinger: STANDARD_INNSTILLINGER, skogbrand: { skader: [] } };
  const nab = naboer(S.bestand);
  assert.deepEqual(nab.get('1').map((x) => x.id), ['2']);
  assert.equal(nab.get('3').length, 0);
  const r = risikoPerBestand(S, { iAar: 2026 });
  assert.equal(r.get('1').storm.nivaa.id, 'hoy', JSON.stringify(r.get('1').storm));
  assert.ok(r.get('1').storm.grunner.some((g) => /hogstkant/.test(g)));
  assert.ok(r.get('3').brann.p > r.get('1').brann.p, 'tørr furumark brenner lettere');
  assert.ok(r.get('3').bille.p < 10, 'furu: lav billerisiko');
  const forslag = forebyggendeTiltak(S, r, { iAar: 2026 });
  assert.ok(forslag.some((f) => f.b.id === '4' && f.type === 'tynning'), 'ung tett gran skal tynnes');
  // Uryddet stormskade ved siden av gir høyere billerisiko
  const skade = nySkade('storm', kv(280000, 6680000, 150));
  S.skogbrand.skader.push(skade);
  const r2 = risikoPerBestand(S, { iAar: 2026 });
  assert.ok(r2.get('1').bille.p > r.get('1').bille.p);
  const bs = beregnSkade(S, skade);
  assert.equal(bs.rader.length, 1); assert.equal(bs.rader[0].nr, '1');
  assert.ok(Math.abs(bs.skadeDaa - 22.5) < 0.5, `areal ${bs.skadeDaa}`);
  const tekst = skademeldingTekst({ ...S, eiendom: { navn: 'Test 1/1', kommune: 'Testby' } }, skade, bs);
  assert.ok(/STORMFELLING/.test(tekst) && /Bestand 1:/.test(tekst) && /Testby/.test(tekst));
});

test('Rapporter: hovedtall, bestandsliste, hogstprognose og PEFC', () => {
  const d = lagDemo(2026);
  const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, registreringer: [] };
  const b = S.bestand.find((x) => x.alder >= 90);
  b.tiltak.push({ id: 'h1', type: 'sluttavvirkning', aar: 2028, status: 'planlagt' }, { id: 'p1', type: 'planting', aar: 2029, status: 'planlagt' });
  const h = hogstprognose(S, { iAar: 2026, aar: 10 });
  assert.equal(h.perioder.length, 2);
  assert.equal(h.hogst.length, 1); assert.equal(h.hogst[0].aar, 2028);
  assert.ok(h.perioder[0].slutt > 0 && h.perioder[0].kostnad > 0);
  assert.ok(!h.potensial.some((x) => x.b.id === b.id), 'bestand med planlagt hogst er ikke potensial');
  const pf = tomPefc(); const funn = kontroller(S, pf, { iAar: 2026 });
  for (const t of [...Object.keys(RAPPORTER), 'alle']) {
    const html = lagRapport(t, S, { iAar: 2026, pefc: { funn, status: kravStatus(funn, pf), P: pf } });
    assert.ok(html.startsWith('<!doctype html>') && !/NaN|undefined/.test(html), t);
  }
  const csvTekst = lagRapportCsv('bestandsliste', S, { iAar: 2026 });
  assert.equal(csvTekst.split('\n').length, S.bestand.length + 1);
  assert.ok(csvTekst.startsWith('\ufeffTeig;Bestand;Areal daa'));
});

test('Markslag: klassifisering av AR5, figurer og arealfordeling', () => {
  assert.equal(klassifiserMarkslag({ artype: '30', arskogbon: '13' }), 'produktiv');
  assert.equal(klassifiserMarkslag({ artype: '30', arskogbon: '11' }), 'impediment');
  assert.equal(klassifiserMarkslag({ artype: '60', arskogbon: '11' }), 'myr');
  assert.equal(klassifiserMarkslag({ artype: '60', arskogbon: '12' }), 'myr', 'myr skilles alltid ut, også skogkledd myr med bonitet');
  assert.equal(klassifiserMarkslag({ artype: '50' }), 'apen');
  assert.equal(klassifiserMarkslag({ artype: '22' }), 'jordbruk');
  assert.equal(klassifiserMarkslag({ artype: '81' }), 'vann');
  const kv = { type: 'Polygon', coordinates: [[[11, 60], [11.001, 60], [11.001, 60.001], [11, 60]]] };
  const fig = lagFigurer([{ kategori: 'produktiv', areal: 50, geometri: kv }, { kategori: 'myr', areal: 3, geometri: kv }, { kategori: 'impediment', areal: 9, geometri: kv }, { kategori: 'impediment', areal: 12, geometri: kv }]);
  assert.deepEqual(fig.map((f) => [f.nr, f.kategori, f.areal]), [['U1', 'impediment', 12], ['U2', 'impediment', 9], ['U3', 'myr', 3]]);
  const d = lagDemo(2026);
  const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, markslag: fig, metadata: { eiendomDaa: 900 } };
  const a = arealfordeling(S);
  assert.equal(a.rader.impediment.areal, 21); assert.equal(a.rader.myr.antall, 1);
  assert.equal(a.uproduktivSkog, 24); assert.equal(a.total, 900);
  const html = lagRapport('hovedtall', S, { iAar: 2026 });
  assert.ok(html.includes('Arealfordeling (markslag)') && html.includes('Uproduktiv skog (impediment)'));
  const liste = lagRapport('bestandsliste', S, { iAar: 2026 });
  assert.ok(liste.includes('Uproduktive arealer') && liste.includes('U3'));
});

test('Tiltaksmotor: biologi, bærekraft og økonomi – kort og lang sikt, endringer', () => {
  assert.deepEqual([plantetall('G', 20).anbefalt, plantetall('G', 17).min, plantetall('F', 8).intervall], [220, 100, '80–130']);
  assert.equal(maalTetthet('G', 17), 200); assert.equal(maalTetthet('G', 17, true), 120);
  // Etter siste ungskogpleie etter bonitet: tettere når bestandet skal tynnes (gran fra G14), glissere uten tynning
  assert.deepEqual([6, 11, 14, 17, 20, 23, 26].map((bo) => maalTetthet('G', bo)), [110, 130, 190, 200, 220, 240, 250]);
  assert.equal(maalTetthet('G', 20, false, { tynning: false }), 150); assert.equal(maalTetthet('F', 11), 150);
  assert.equal(maalTetthet('L', 23), 120); assert.equal(maalTetthet('G', 18), 200);
  const lag = (props) => normaliserBestand({ areal: 20, ...props }, null, props.areal || 20, 2026);
  const hogstmoden = lag({ nr: '1', treslag: 'G', bonitet: 20, alder: 80, volumDaa: 45, hoyde: 24 });
  const gammelLav = lag({ nr: '2', treslag: 'G', bonitet: 11, alder: 125, volumDaa: 18 });
  const ungTett = lag({ nr: '3', treslag: 'G', bonitet: 17, alder: 12, volumDaa: 2, hoyde: 3, treantall: 320 });
  const tynn = lag({ nr: '4', treslag: 'G', bonitet: 17, alder: 38, volumDaa: 20, hoyde: 13, treantall: 180 });
  const flate = lag({ nr: '5', treslag: 'G', bonitet: 17, alder: 0, volumDaa: 0 });
  const miljo = lag({ nr: '6', treslag: 'G', bonitet: 20, alder: 120, volumDaa: 50, miljo: 'Ja' });
  const S = { bestand: [hogstmoden, gammelLav, ungTett, tynn, flate, miljo], innstillinger: STANDARD_INNSTILLINGER };
  const f = genererTiltak(S, { iAar: 2026, horisont: 30 });
  const av = (b) => f.filter((x) => x.b === b).map((x) => `${x.type}:${x.aar}`);
  assert.ok(av(hogstmoden).some((x) => x.startsWith('sluttavvirkning')), 'hogstmoden G20 hogges (flate)');
  assert.ok(av(hogstmoden).some((x) => x.startsWith('planting')) && av(hogstmoden).some((x) => x.startsWith('markberedning')), 'flatehogst følges av markberedning og planting');
  assert.ok(av(gammelLav).some((x) => x.startsWith('lukkethogst')), 'gammel gran på lav bonitet → lukket hogst');
  assert.ok(av(ungTett).some((x) => x.startsWith('ungskogpleie:2026')), 'tett ungskog → ungskogpleie nå');
  assert.ok(av(tynn).some((x) => x.startsWith('tynning:2026')), '13 m høy gran på G17 → tynning nå');
  assert.ok(av(flate).some((x) => x.startsWith('planting')), 'hogstflate → planting');
  assert.equal(av(miljo).length, 0, 'miljøfigur får ingen tiltak');
  assert.ok(f.some((x) => x.periode === 'lang') && f.some((x) => x.periode === 'kort'));
  assert.ok(f.every((x) => x.begrunnelse && x.kilder.length), 'alle forslag har begrunnelse og kilder');
  // Biologi-prinsippet gir mer lukket hogst og senere hogst enn økonomi
  const bio = genererTiltak(S, { iAar: 2026, prinsipp: 'biologi' }); const oko = genererTiltak(S, { iAar: 2026, prinsipp: 'okonomi' });
  const forste = (l, b) => l.find((x) => x.b === b && ['sluttavvirkning', 'lukkethogst'].includes(x.type))?.aar ?? 9999;
  assert.ok(forste(bio, hogstmoden) >= forste(oko, hogstmoden));
  // Anvend og endringer
  const o = anvendMotor(S, { iAar: 2026 });
  assert.ok(o.antall > 5 && S.motor && S.bestand.every((b) => b.motor));
  assert.equal(motorEndringer(S, { iAar: 2026 }).length, 0, 'ingen endringer rett etter kjøring');
  const sa = tynn.tiltak.find((t) => t.type === 'tynning'); sa.status = 'utfort'; sa.aar = 2026;
  flate.tiltak.filter((t) => t.kilde === 'motor').forEach((t) => { t.status = 'utfort'; });
  ungTett.treantall = 160; // ungskogpleie utført i felt
  const e = motorEndringer(S, { iAar: 2026 });
  const eu = e.find((x) => x.b === ungTett);
  assert.ok(eu && eu.fjern.some((t) => t.type === 'ungskogpleie'), 'ungskogpleie fjernes når treantallet er lavt');
  oppdaterBestand(S, eu);
  assert.ok(!ungTett.tiltak.some((t) => t.type === 'ungskogpleie' && t.status !== 'utfort'));
  assert.equal(motorEndringer(S, { iAar: 2026, bestandIder: [ungTett.id] }).length, 0);
});

test('Skifteplan: gjødselbehov, forslag, fosforgrense, krav og journal', () => {
  const plan = SP.tomSkifteplan(2026, '3238');
  assert.equal(plan.region, 'innland'); assert.equal(SP.regionFraKommune('1103'), 'rogaland'); assert.equal(SP.regionFraKommune('5501'), 'nord');
  // Korreksjonstabeller (NIBIO)
  assert.equal(SP.pAlKorreksjon(1.5), 100); assert.equal(SP.pAlKorreksjon(6), 0); assert.equal(SP.pAlKorreksjon(12), -25); assert.equal(SP.pAlKorreksjon(20), -75);
  assert.equal(SP.kKorreksjon(5, 20), 50); assert.equal(SP.kKorreksjon(20, 120), -25); assert.equal(SP.moldKorreksjon(2), 2); assert.equal(SP.moldKorreksjon(8), 0); assert.equal(SP.moldKorreksjon(30), -2);
  // Fosforgrenser § 20
  assert.equal(SP.fosforgrense(2026), 3.5, 'overgangsgrense fram til 2028'); assert.equal(SP.fosforgrense(2027), 3.5); assert.equal(SP.fosforgrense(2028), 2.8); assert.equal(SP.fosforgrense(2028, 'nord'), 2.5); assert.equal(SP.fosforgrense(2031), 2.5); assert.equal(SP.fosforgrense(2035), 2.3); assert.equal(SP.fosforgrense(2028, 'rogaland'), 3.1);
  // AR5 → skifter (beite får kultur)
  const geo = (x) => ({ type: 'Polygon', coordinates: [[[x, 60.2], [x + 0.004, 60.2], [x + 0.004, 60.202], [x, 60.202], [x, 60.2]]] });
  const fig = [{ id: 'a', kategori: 'jordbruk', geometri: geo(11), areal: 50, ar5: { artype: 'Fulldyrka jord' } }, { id: 'b', kategori: 'jordbruk', geometri: geo(11.01), areal: 20, ar5: { artype: 'Innmarksbeite' } }, { id: 'c', kategori: 'myr', geometri: geo(11.02), areal: 9 }, { id: 'd', kategori: 'jordbruk', geometri: geo(11.03), areal: 0.4, ar5: { artype: 'Fulldyrka jord' } }];
  const nye = SP.skifterFraMarkslag(plan, fig, { iAar: 2026 });
  assert.equal(nye.length, 2); assert.equal(nye[0].artype, 21); assert.equal(nye[1].vekster[2026].kultur, 'beite');
  assert.equal(SP.skifterFraMarkslag(plan, fig, { iAar: 2026 }).length, 0, 'ingen duplikater');
  // Bygg etter eng med jordprøve
  const [a, b] = plan.skifter;
  a.vekster = { 2025: { kultur: 'engInt2' }, 2026: { kultur: 'bygg', avling: 550 } };
  a.jordprove = { dato: '2023-04-01', pH: 6.2, PAL: 12, KAL: 9, KHNO3: 60, mold: 3.5 };
  const be = SP.gjodselbehov(a, 2026);
  assert.equal(be.N, 9.9); assert.equal(be.P, 1.44); assert.equal(be.K, 8.1); // 11,1+0,8+1−3 · 1,925×0,75 · 6,5×1,25
  assert.equal(SP.gjodselbehov(b, 2026).N, 13 - 1.5); // beite 300 FEm: 13 + (300−400)/100 × 1,5
  const f = SP.foreslaGjodsling(a, 2026); assert.equal(f.length, 1);
  const n = SP.naering(f[0]); assert.ok(Math.abs(n.N - be.N) < 1.2, 'forslaget dekker N-behovet');
  a.gjodsling.push(...f.map((x, i) => ({ ...x, id: `g${i}` })));
  assert.equal(SP.foreslaGjodsling(a, 2026).length, 0, 'ikke nye forslag når behovet er dekket');
  // Husdyrgjødsel: plantetilgjengelig N = NH4 × virkningsgrad
  assert.deepEqual(SP.naering({ type: 'husdyr', produkt: 'storfe', mengde: 3, spredemaate: 'nedfelt' }), { N: 3.8, Ntot: 9, P: 1.5, K: 9 });
  // Krav
  b.gjodsling.push({ id: 'h', aar: 2026, type: 'husdyr', produkt: 'storfe', mengde: 3, spredemaate: 'overflate', dato: '2026-10-10', status: 'planlagt' });
  const S = { skifteplan: plan, markslag: [{ kategori: 'vann', geometri: geo(11.0045) }] };
  const k = SP.kontroller(S, 2026); const titler = k.map((x) => x.tittel).join(' | ');
  assert.ok(/påkrevd/.test(titler), 'gjødslingsplan påkrevd over 25 daa');
  assert.ok(k.some((x) => x.nivaa === 'avvik' && /utenfor spredeperioden/.test(x.tittel)), 'spredning i oktober er avvik');
  assert.ok(k.some((x) => x.nivaa === 'avvik' && x.skifteId === b.id && /ufullstendig/.test(x.tittel)), 'beite mangler jordprøve');
  a.jordprove.dato = '2015-04-01';
  assert.ok(SP.kontroller(S, 2026).some((x) => x.nivaa === 'avvik' && /11 år gammel/.test(x.tittel)), 'jordprøve over 8 år er avvik');
  // Fosfor over grensen fra 2027
  for (const x of [a, b]) { x.vekster[2027] = { kultur: 'engInt2', avling: 600 }; x.gjodsling.push({ id: `p${x.nr}`, aar: 2027, type: 'mineral', produkt: 'f22310', mengde: 200, dato: '2027-05-01', status: 'utfort' }); }
  assert.ok(SP.kontroller(S, 2027).some((x) => x.nivaa === 'avvik' && /over grensen/.test(x.tittel)));
  // Plantevern og vannjournal
  const sp = SP.nySproyting({ dato: '2026-06-10', skifter: [a.id] }); Object.assign(sp, { preparat: 'X', dose: 100, skadegjorer: 'ugras', karens: 30 });
  plan.sproyting.push(sp);
  assert.equal(SP.tidligsteHosting(sp), '2026-07-10');
  assert.ok(SP.avstandTilVann(a, S) < 50);
  assert.ok(SP.kontroller(S, 2026).some((x) => /Vannjournal/.test(x.tittel)));
  assert.ok(SP.sproytejournalCsv(S, 2026).split('\n').length === 2 && SP.gjodslingsplanCsv(S, 2026).includes('Bygg'));
  assert.ok(SP.kartskisse(plan, 2026).startsWith('<svg'));
  const o = SP.oppsummer(S, 2026); assert.equal(o.antall, 2); assert.ok(o.avvik >= 1);
});

test('Skifteplan: automatisk skifteinndeling (AR5 + jordsmonn)', async () => {
  assert.equal(SP.teksturGruppe('Siltig mellomsand og siltig finsand, lite grus'), 'sand');
  assert.equal(SP.teksturGruppe('Sandig silt og silt, lite grus'), 'silt');
  assert.equal(SP.teksturGruppe('Siltig lettleire, lite grus'), 'lettleire');
  assert.equal(SP.teksturGruppe('Siltig mellomleire, lite grus'), 'mellomleire');
  assert.equal(SP.jordKlasse({ tekstur: 'Siltig lettleire', drenering: 'Delvis selvdrenert' }), 'siltlett|svak');
  assert.equal(SP.jordKlasse({ tekstur: 'Sandig silt og silt', drenering: 'Selvdrenert' }), 'siltlett|god');
  // Geometri: 1 km × 100 m (= 100 daa) ved 60° N. Lengdegrad er halvparten så lang som breddegrad.
  const dLon = (m) => m / (111320 * 0.5); const dLat = (m) => m / 111320;
  const rekt = (x0, x1, y0 = 0, y1 = 100) => ({ type: 'Polygon', coordinates: [[[10 + dLon(x0), 60 + dLat(y0)], [10 + dLon(x1), 60 + dLat(y0)], [10 + dLon(x1), 60 + dLat(y1)], [10 + dLon(x0), 60 + dLat(y1)], [10 + dLon(x0), 60 + dLat(y0)]]] });
  assert.ok(Math.abs(SP.middelbredde(rekt(0, 1000)) - 2 * 100000 / 2200) < 3);
  const felt = { id: 'a', kategori: 'jordbruk', geometri: rekt(0, 1000), areal: 100, ar5: { artype: 'Fulldyrka jord' } };
  const stripe = { id: 'b', kategori: 'jordbruk', geometri: rekt(1000, 1300, 0, 5), areal: 1.5, ar5: { artype: 'Fulldyrka jord' } };
  const beite = { id: 'c', kategori: 'jordbruk', geometri: rekt(0, 300, 200, 300), areal: 30, ar5: { artype: 'Innmarksbeite' } };
  // Uten klipping: én AR5-figur = ett skifte, stripa utelates
  const u = SP.lagSkifteinndeling([felt, stripe, beite], { iAar: 2026 });
  assert.equal(u.skifter.length, 2); assert.equal(u.logg.utelatt, 1);
  assert.equal(u.skifter[0].artype, 23, 'nordligste (beitet) får nr 1'); assert.equal(u.skifter[0].vekster[2026].kultur, 'beite');
  let pc = null; try { pc = (await import('polygon-clipping')).default; } catch { /* valgfritt i testmiljøet */ }
  if (!pc) return;
  // Jordsmonn: vestre 600 m silt/selvdrenert, østre 400 m leire/ikke selvdrenert, liten organisk flekk (3 daa) i vest
  const jord = [
    { id: 'j1', geometri: rekt(-50, 600, -50, 150), tekstur: 'Sandig silt og silt', drenering: 'Selvdrenert' },
    { id: 'j2', geometri: rekt(600, 1400, -50, 150), tekstur: 'Siltig mellomleire', drenering: 'Ikke selvdrenert' },
  ];
  jord[0].geometri.coordinates.push(rekt(100, 130, 0, 100).coordinates[0].slice().reverse());
  jord.push({ id: 'j3', geometri: rekt(100, 130, 0, 100), tekstur: 'Torv', drenering: 'Ikke selvdrenert' });
  const r = SP.lagSkifteinndeling([felt, beite], { klipping: pc, jordsmonn: jord, iAar: 2026 });
  const fra = r.skifter.filter((x) => x.ar5Id === 'a').sort((x, y) => y.areal - x.areal);
  assert.equal(fra.length, 2, 'feltet deles i to etter jordsmonn; den organiske flekken (3 daa) slås inn');
  assert.ok(Math.abs(fra[0].areal - 60) < 1.5 && Math.abs(fra[1].areal - 40) < 1.5, `${fra.map((x) => x.areal)}`);
  assert.equal(fra[0].inndeling.klasse, 'siltlett|god'); assert.equal(fra[1].inndeling.klasse, 'leire|svak');
  assert.ok(fra[0].jordsmonn.tekstur && fra.every((x) => x.inndeling.delt));
});

test('Versjon og utvikler', () => {
  const pk = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pk.version, VERSJON, 'package.json og js/versjon.js må ha samme versjon');
  assert.equal(pk.author, 'Trond Harald Sand'); assert.equal(UTVIKLER, 'Trond Harald Sand');
  assert.match(VERSJON, /^\d+\.\d+\.\d+$/);
  const S = lagDemo(2026); S.innstillinger = { ...STANDARD_INNSTILLINGER, ...S.innstillinger };
  const html = lagRapport('hovedtall', S, { iAar: 2026 });
  assert.ok(html.includes(signatur()), 'rapporten viser versjon og utvikler');
});

test('Driftsforhold: markfuktighet, bæreevne, helning, vær og prioritering', () => {
  // DTW-farger fra NIBIOs WMS
  assert.equal(DF.dtwKlasse(0, 0, 255, 255), 'd0'); assert.equal(DF.dtwKlasse(135, 206, 250, 255), 'd75'); assert.equal(DF.dtwKlasse(0, 0, 0, 0), 'torr'); assert.equal(DF.dtwKlasse(255, 0, 0, 255), null);
  // Raster 10×10 piksler à 10 m: venstre halvdel 0–0,25 m, høyre halvdel tørr. Flate dekker hele ruten.
  const data = new Uint8ClampedArray(10 * 10 * 4);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 5; i++) { const o = (j * 10 + i) * 4; data[o + 2] = 255; data[o + 3] = 255; }
  const flate = { type: 'Polygon', coordinates: [[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]] };
  const a = DF.dtwForFlate(flate, { w: 10, h: 10, data, bbox: [0, 0, 100, 100] });
  assert.ok(Math.abs(a.d0 - 0.5) < 0.01 && Math.abs(a.torr - 0.5) < 0.01);
  assert.equal(DF.fuktIndeks(a), 0.8);
  // Bæreevne
  assert.equal(DF.baereevne('Torv og myr'), 'svaktDarlig'); assert.equal(DF.baereevne('Hav- og fjordavsetning, sammenhengende dekke'), 'darlig');
  assert.equal(DF.baereevne('Elve- og bekkeavsetning (Fluvial avsetning)'), 'middels'); assert.equal(DF.baereevne('Morenemateriale, sammenhengende dekke'), 'god');
  // Helning: plan som stiger 25 m per 100 m østover
  const pk = []; for (const x of [0, 50, 100]) for (const y of [0, 50, 100]) pk.push({ x, y, z: 0.25 * x + 100 });
  assert.ok(Math.abs(DF.helningProsent(pk) - 25) < 0.01); assert.equal(DF.helningKlasse(25).klasse, 3); assert.equal(DF.helningKlasse(60).klasse, 5);
  // Statisk risiko og sesong
  const torrMorene = DF.statiskRisiko({ dtw: { torr: 0.95, d75: 0.05 }, losmasse: 'Morenemateriale', helning: 8 });
  const vatLeire = DF.statiskRisiko({ dtw: { torr: 0.4, d0: 0.3, d25: 0.3 }, losmasse: 'Hav- og fjordavsetning', helning: 5 });
  const myr = DF.statiskRisiko({ dtw: { d0: 0.8, vann: 0.1, d25: 0.1 }, losmasse: 'Torv og myr', helning: 2 });
  assert.equal(torrMorene.sesong, 'helaar'); assert.ok(['vinter', 'tele'].includes(vatLeire.sesong)); assert.equal(myr.sesong, 'tele');
  assert.ok(torrMorene.poeng < vatLeire.poeng && vatLeire.poeng < myr.poeng);
  // Vær: tele gjør selv myr kjørbar, vannmettet jord og regn gjør leire verre
  assert.equal(DF.risikoNaa(myr, { teledyp: 25, snodybde: 40 }).nivaa.id, 'god');
  const vatt = DF.risikoNaa(vatLeire, { teledyp: 0, vannmetning: 95, nedbor3: 45 });
  assert.ok(vatt.risiko > vatLeire.poeng && ['utsett', 'stopp'].includes(vatt.nivaa.id));
  assert.ok(DF.risikoNaa(vatLeire, { teledyp: 0, vannmetning: 25 }).risiko < vatLeire.poeng, 'tørr mark senker risikoen');
  // NVE-svar og beste dag
  const nve = DF.parseNve({ StartDate: '05.10.2026 06:00:00', NoDataValue: 65535, Data: [1, 65535, 3] });
  assert.deepEqual(nve.map((x) => x.dato), ['2026-10-05', '2026-10-06', '2026-10-07']); assert.equal(nve[1].v, null);
  const dager = DF.medNedbor3([{ dato: '2026-10-06', vannmetning: 95, nedbor: 30 }, { dato: '2026-10-07', vannmetning: 92, nedbor: 20 }, { dato: '2026-10-08', teledyp: 25 }]);
  assert.equal(dager[1].nedbor3, 50);
  assert.equal(DF.besteDag(vatLeire, dager, '2026-10-06').dato, '2026-10-08');
  // Prioritering: kjørbar flate før verdifull, men våt flate
  const fl = [{ id: 'a', rotnetto: 900000, drift: { naa: { risiko: 80 } } }, { id: 'b', rotnetto: 300000, drift: { naa: { risiko: 10 } } }, { id: 'c', rotnetto: 800000, drift: { naa: { risiko: 12 } } }];
  assert.deepEqual(DF.prioriter(fl).map((f) => f.id), ['c', 'b', 'a']);
  assert.equal(DF.celleFor(11.0, 60.2), DF.celleFor(11.0005, 60.2001));
});

test('Nøkkelbiotoper: MiS som linjer i KML blir flater, og vises i rapportkartet', () => {
  const ring = (x0, y0, d) => `${x0},${y0} ${x0 + d},${y0} ${x0 + d},${y0 + d} ${x0},${y0 + d} ${x0},${y0}`;
  // NIBIO leverer MiS som <LineString>; indre ring blir hull
  const pm = `<name>Nokkelbiotop.4071</name><MultiGeometry><LineString><coordinates>${ring(11, 60, 0.01)}</coordinates></LineString><LineString><coordinates>${ring(11.004, 60.004, 0.002)}</coordinates></LineString></MultiGeometry>`;
  const g = placemarkGeometri(pm);
  assert.equal(g.type, 'Polygon'); assert.equal(g.coordinates.length, 2, 'ytre ring + hull');
  const m = parseKmlKommune(`<kml><Placemark>${pm}</Placemark><Placemark><name>Nokkelbiotop.9</name><LineString><coordinates>11.1,60.1 11.11,60.1 11.11,60.11</coordinates></LineString></Placemark></kml>`);
  assert.equal(m.size, 2); assert.equal(m.get('9').coordinates[0].length, 4, 'åpen linje lukkes');
  // Polygoner tolkes som før
  assert.equal(placemarkGeometri(`<Polygon><outerBoundaryIs><LinearRing><coordinates>${ring(10, 59, 0.01)}</coordinates></LinearRing></outerBoundaryIs></Polygon>`).type, 'Polygon');
  // Figurer fra planen og rapportkart
  const S = lagDemo(2026); S.innstillinger = { ...STANDARD_INNSTILLINGER, ...S.innstillinger };
  const b0 = S.bestand.find((b) => b.geometri);
  S.pefc = { objekter: [{ id: 'o1', type: 'noekkelbiotop', navn: 'Nøkkelbiotop (MiS 1)', geometri: b0.geometri }] };
  S.bestand[1].miljo = true;
  const f = misFigurer(S);
  assert.ok(f.some((x) => x.type === 'mis') && f.some((x) => x.type === 'miljofigur'));
  const html = lagRapport('hovedtall', S, { iAar: 2026 });
  assert.ok(html.includes('rkmis-skravur') && html.includes('Nøkkelbiotop (MiS)'), 'rapportkartet viser MiS med skravur');
});

test('Hogstklasse: aldersgrenser etter treslag og bonitet (kalibrert mot NIBIO-planer)', () => {
  const hk = (ts, bon, alder) => { const g = hkGrenser({ treslag: ts, bonitet: bon }); return beregnetHogstklasse(alder, g.V, 10, g); };
  // G20: III fra 20, IV fra 45, V fra 70 år (Landsskogtakseringen / NIBIO)
  assert.deepEqual(hkGrenser({ treslag: 'G', bonitet: 20 }), { III: 20, IV: 45, V: 70 });
  assert.deepEqual([19, 20, 44, 45, 69, 70].map((a) => hk('G', 20, a)), [2, 3, 3, 4, 4, 5]);
  // Takstmennenes klasser i dataene: G11 HK3 opp til 65 år, HK4 fra 70; G6 HK V fra 120; furu som gran
  assert.equal(hk('G', 11, 65), 3); assert.equal(hk('G', 11, 70), 4); assert.equal(hk('G', 11, 100), 5);
  assert.equal(hk('G', 6, 119), 4); assert.equal(hk('F', 6, 120), 5); assert.equal(hk('F', 14, 60), 4);
  // Lauv: L17 III fra 20, IV fra 40, V fra 60
  assert.deepEqual([15, 20, 40, 60].map((a) => hk('L', 17, a)), [2, 3, 4, 5]);
  // Grensene øker jevnt når boniteten synker, og III < IV < V
  for (const ts of ['G', 'F', 'L']) {
    let forrige = null;
    for (const bon of [26, 23, 20, 17, 14, 11, 8, 6]) {
      const g = hkGrenser({ treslag: ts, bonitet: bon });
      assert.ok(g.III < g.IV && g.IV < g.V, `${ts}${bon}`);
      if (forrige) assert.ok(g.III >= forrige.III && g.IV >= forrige.IV && g.V >= forrige.V, `${ts}${bon} monoton`);
      forrige = g;
    }
  }
  // Hogstklasse I ved alder under 3 år eller hogd (volum 0)
  assert.equal(beregnetHogstklasse(0, 70, 0, hkGrenser({ treslag: 'G', bonitet: 20 })), 1);
  // Avvik: registrert HK V på 40 år gammel G17 varsles; HK II på ung skog godtas
  const av = hogstklasseAvvik({ treslag: 'G', bonitet: 17, alder: 40, volumDaa: 12, hogstklasse: 5 });
  assert.equal(av.registrert, 5); assert.equal(av.beregnet, 3);
  assert.equal(hogstklasseAvvik({ treslag: 'G', bonitet: 17, alder: 10, volumDaa: 1, hogstklasse: 2 }), null);
  assert.equal(hogstklasseAvvik({ treslag: 'G', bonitet: 17, alder: 60, volumDaa: 20, hogstklasse: 4 }), null);
  assert.equal(hogstklasseAvvik({ treslag: 'G', bonitet: 17, alder: 60, volumDaa: 20 }), null, 'uten registrert HK – ingen kontroll');
});

test('Hogstklasse: alder og volum skrives frem fra takståret', () => {
  const b = { treslag: 'G', bonitet: 20, alder: 68, volumDaa: 30, takstAar: 2026 };
  const hkNaa = (x) => { const s2 = startT(x); const g = hkGrenser(x); return beregnetHogstklasse(s2.alder, g.V, s2.volumDaa, g); };
  assert.equal(hkNaa(b), 4);
  assert.equal(framskrivTilAar(b, 2026), 0, 'samme år: uendret');
  assert.equal(framskrivTilAar(b, 2028), 2);
  assert.equal(b.alder, 70); assert.equal(b.takstAar, 2028); assert.ok(b.volumDaa > 30, 'volumet har vokst');
  assert.equal(hkNaa(b), 5, '70 år på G20 er hogstklasse V');
  assert.equal(framskrivTilAar(b, 2028), 0, 'skrives ikke frem to ganger');
  const hogd = { treslag: 'G', bonitet: 17, alder: 0, volumDaa: 0, takstAar: 2020 };
  framskrivTilAar(hogd, 2026); assert.equal(hogd.alder, 6, 'hogstflate eldes også');
});

test('Vegetasjonstype: NIBIO vegetasjonskart, anslag fra treslag/bonitet og import', async () => {
  // Anslag: gran blåbær/småbregne, furu lav/lyng, høy bonitet lauv, organisk jord gir sumpskog
  assert.equal(VEG.anslaVegetasjon({ treslag: 'G', bonitet: 14 }).kode, '7b');
  assert.equal(VEG.anslaVegetasjon({ treslag: 'G', bonitet: 20 }).kode, '7c');
  assert.equal(VEG.anslaVegetasjon({ treslag: 'F', bonitet: 8 }).kode, '6a');
  assert.equal(VEG.anslaVegetasjon({ treslag: 'L', bonitet: 17 }).navn, 'Engbjørkeskog');
  assert.equal(VEG.anslaVegetasjon({ treslag: 'G', bonitet: 11, organisk: 0.7 }).kode, '8c');
  assert.equal(VEG.anslaVegetasjon({ treslag: 'G', bonitet: null }), null);
  // Import: kode, kode + navn, navn og fritekst
  assert.equal(VEG.tolkVegetasjon('7b').navn, 'Blåbærgranskog');
  assert.equal(VEG.tolkVegetasjon('6a Lav- og lyngrik furuskog').kode, '6a');
  assert.equal(VEG.tolkVegetasjon('Blåbærbjørkeskog').kode, '4b');
  assert.equal(VEG.tolkVegetasjon('storbregne gran').kode, '7c');
  assert.equal(VEG.tolkVegetasjon('Rik sumpskog').kode, '8d');
  assert.equal(normaliserBestand({ BESTANDNR: '1', VEGETASJONSTYPE: '7c Enggranskog' }, null, 1).vegetasjon.kode, '7c');
  assert.equal(normaliserBestand({ BESTANDNR: '1' }, null, 1).vegetasjon, null);
  // GML-egenskaper fra GetFeatureInfo
  const gml = `<msGMLOutput><Vegetasjonstypar_layer><Vegetasjonstypar_feature><figur_id>11</figur_id><reg_aar>2019</reg_aar><kartleggingsenhet_type1>7b</kartleggingsenhet_type1><type1_beskrivelse>Blåbærgranskog</type1_beskrivelse><hovudtype_beskrivelse>Granskog</hovudtype_beskrivelse></Vegetasjonstypar_feature><Vegetasjonstypar_feature><figur_id>12</figur_id><reg_aar>2019</reg_aar><kartleggingsenhet_type1>9c</kartleggingsenhet_type1><type1_beskrivelse>Grasmyr</type1_beskrivelse></Vegetasjonstypar_feature></Vegetasjonstypar_layer></msGMLOutput>`;
  assert.equal(VEG.parseVkGml(gml).get('12').type1_beskrivelse, 'Grasmyr');
  let pc = null; try { pc = (await import('polygon-clipping')).default; } catch { /* valgfritt i testmiljøet */ }
  if (!pc) return;
  // Kartlagt område: vestre 70 % blåbærgranskog, østre 30 % grasmyr. Bestand 1 ligger der; bestand 2 er utenfor.
  const firkant = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  const kmlPm = (id, g) => `<Placemark><name>Vegetasjonstypar.${id}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${g.coordinates[0].map((p) => p.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`;
  const kml = `<kml><Document>${kmlPm(11, firkant(11.0, 11.007, 60.0, 60.01))}${kmlPm(12, firkant(11.007, 11.02, 60.0, 60.01))}</Document></kml>`;
  const hent = async (url) => ({ ok: true, text: async () => (/GetMap/.test(url) ? kml : gml) });
  const bestand = [
    { nr: '1', treslag: 'G', bonitet: 14, geometri: firkant(11.0, 11.01, 60.0, 60.01) },
    { nr: '2', treslag: 'F', bonitet: 8, geometri: firkant(11.5, 11.51, 60.5, 60.51) },
    { nr: '3', treslag: 'G', bonitet: 20, geometri: firkant(11.5, 11.51, 60.5, 60.51), vegetasjon: { kode: '8d', navn: 'Rik sumpskog', kilde: 'manuell' } },
  ];
  const r = await VEG.settVegetasjon(bestand, { klipping: pc, hent });
  assert.equal(r.kartlagt, 1); assert.equal(r.anslatt, 1); assert.equal(r.aar, 2019);
  assert.equal(bestand[0].vegetasjon.kilde, 'vk'); assert.equal(bestand[0].vegetasjon.kode, '7b');
  assert.ok(Math.abs(bestand[0].vegetasjon.andel - 0.7) < 0.02, `${bestand[0].vegetasjon.andel}`);
  assert.equal(bestand[0].vegetasjon.typer[1].kode, '9c');
  assert.equal(bestand[1].vegetasjon.kilde, 'anslag'); assert.equal(bestand[1].vegetasjon.kode, '6a');
  assert.equal(bestand[2].vegetasjon.kode, '8d', 'manuell type beholdes');
  // Kartlagt som myr/hei (lite skog): skogtypen anslås, det kartlagte følger med
  const ikkeSkog = VEG.velgVegetasjon({ treslag: 'G', bonitet: 11 }, { vk: { dekning: 1, typer: [{ kode: '2e', navn: 'Rishei', andel: 0.8 }, { kode: '7b', navn: 'Blåbærgranskog', andel: 0.2 }] }, aar: 1986 });
  assert.equal(ikkeSkog.kilde, 'anslag'); assert.equal(ikkeSkog.kode, '7b'); assert.equal(ikkeSkog.kartlagt.typer[0].kode, '2e');
  const blandet = VEG.velgVegetasjon({ treslag: 'G', bonitet: 11 }, { vk: { dekning: 1, typer: [{ kode: '9c', navn: 'Grasmyr', andel: 0.6 }, { kode: '7c', navn: 'Enggranskog', andel: 0.4 }] } });
  assert.equal(blandet.kilde, 'vk'); assert.equal(blandet.kode, '7c', 'skogtypen velges når den dekker minst 25 %');
  // Tjenesten svarer ikke: alle anslås, feilen rapporteres
  const b2 = [{ nr: '1', treslag: 'G', bonitet: 17, geometri: firkant(11.0, 11.01, 60.0, 60.01) }];
  const r2 = await VEG.settVegetasjon(b2, { klipping: pc, hent: async () => ({ ok: false, status: 503 }) });
  assert.ok(r2.feil); assert.equal(b2[0].vegetasjon.kode, '7c');
});

test('Traktorveier og stier fra Kartverket FKB: henting, sammenslåing og fletting', async () => {
  // Eiendom ca. 1 × 1 km rundt UTM33 (300000, 6700000)
  const g = (x, y) => utmTilGeo(x, y, 33);
  const grense = { type: 'Polygon', coordinates: [[g(300000, 6700000), g(301000, 6700000), g(301000, 6701000), g(300000, 6701000), g(300000, 6700000)]] };
  // To traktorveilenker som henger sammen, én frittliggende, én sti, og én traktorvei langt utenfor eiendommen
  const f = (typeveg, ...pts) => ({ type: 'Feature', properties: { typeveg, klasselandbruksveg: '' }, geometry: { type: 'LineString', coordinates: pts } });
  const fc = { type: 'FeatureCollection', features: [
    f('traktorveg', [300100, 6700100], [300400, 6700100]), f('traktorveg', [300400, 6700100], [300400, 6700500]),
    f('traktorveg', [300800, 6700800], [300900, 6700900]),
    f('sti', [300200, 6700600], [300600, 6700600]),
    f('traktorveg', [305000, 6705000], [305500, 6705000]),
  ] };
  let url = '';
  const hent = async (u) => { url = u; return { ok: true, json: async () => fc }; };
  const r = await hentTraktorveierOgStier(grense, { hent });
  assert.ok(/typeNames=ms:traktorveg_sti/.test(url) && /srsName=EPSG:25833/.test(url));
  assert.equal(r.traktorveier.length, 2, 'to sammenhengende lenker blir én vei, lenken utenfor er utelatt');
  assert.ok(Math.abs(r.traktorveier[0].lengde - 700) < 3, `${r.traktorveier[0].lengde}`);
  assert.equal(r.traktorveier[0].klasse, 7); assert.equal(r.traktorveier[0].navn, 'Traktorvei 1');
  assert.equal(r.stier.length, 1); assert.ok(Math.abs(r.stier[0].lengde - 400) < 3);
  assert.equal(kjedeSammen([[g(0, 0), g(10, 0)], [g(10, 0), g(20, 0)], [g(50, 0), g(60, 0)]].map((l) => l)).length, 2);
  // Fletting: ny henting beholder tilstand og vedlikehold, legger ikke til duplikater
  let n = 0; const nyId = (p) => `${p}${++n}`;
  const reg = tomtVeiregister();
  reg.veier.push({ id: 'nvdb1', nvdb: true, navn: 'PV1', klasse: 2, geometri: { type: 'LineString', coordinates: [g(300000, 6700000), g(300100, 6700000)] }, lengde: 100 });
  const a = slaaInnFkb(reg, r, nyId);
  assert.equal(a.nye, 2); assert.equal(reg.veier.length, 3); assert.equal(reg.stier.length, 1);
  const v1 = reg.veier.find((v) => v.fkb && v.navn === 'Traktorvei 1');
  v1.tilstand = 'darlig'; reg.vedlikehold.push({ id: 'l1', veiId: v1.id, type: 'grofterensk', aar: 2027 });
  const b = slaaInnFkb(reg, await hentTraktorveierOgStier(grense, { hent }), nyId);
  assert.equal(b.nye, 0); assert.equal(b.oppdatert, 2); assert.equal(reg.veier.length, 3); assert.equal(reg.stier.length, 1);
  assert.equal(reg.veier.find((v) => v.id === v1.id).tilstand, 'darlig', 'tilstand beholdes');
  // Terrengtransport regner bare bilvei – traktorveier endrer ikke avstanden
  assert.equal(VEIKLASSER_TEST(7), false);
});

test('Oppdrag: én oppdragstype per tiltakstype, valg av tiltak, linjer, sammendrag og sletting', () => {
  // Alle tiltakstyper har en oppdragstype med felt og sjekkliste, og PEFC-henvisningene finnes
  for (const k of Object.keys(TILTAKSTYPER_T)) {
    const ot = OPP.OPPDRAGSTYPER[k];
    assert.ok(ot && ot.navn && ot.felt.length && ot.sjekk.length, k);
    for (const sj of ot.sjekk) if (sj.pefc) assert.ok(KRAVPUNKTER.some((kp) => kp.nr === sj.pefc), `${k}: PEFC ${sj.pefc}`);
  }
  let n = 0; const nyId = (p) => `${p}${++n}`;
  const S = { bestand: [
    { id: 'b1', nr: '1-1', areal: 10, tiltak: [{ id: 't1', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }, { id: 't2', type: 'planting', aar: 2028, status: 'planlagt' }] },
    { id: 'b2', nr: '1-2', areal: 5, tiltak: [{ id: 't3', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }, { id: 't4', type: 'tynning', aar: 2026, status: 'utfort' }] },
  ] };
  const v = (bi, ti) => ({ bestand: S.bestand[bi], tiltak: S.bestand[bi].tiltak[ti] });
  const r = OPP.lagOppdrag(S, [v(0, 0), v(1, 0), v(0, 1), v(1, 1)], { nyId, iAar: 2026, idag: '2026-10-08' });
  assert.equal(r.oppdrag.length, 2, 'hogst og planting blir to oppdrag');
  assert.equal(r.hoppetOver.length, 1, 'utført tiltak hoppes over');
  const hogst = r.oppdrag.find((o) => o.type === 'sluttavvirkning');
  assert.equal(hogst.nr, 'O-2026-01'); assert.equal(hogst.status, 'utkast'); assert.equal(hogst.linjer.length, 2);
  assert.equal(hogst.felt.driftsmetode, 'Hogstmaskin og lassbærer', 'standardverdier fylles inn');
  assert.equal(r.oppdrag.find((o) => o.type === 'planting').nr, 'O-2026-02');
  assert.equal(S.bestand[0].tiltak[0].oppdragId, hogst.id);
  // Samme tiltak kan ikke legges i to aktive oppdrag
  const r2 = OPP.lagOppdrag(S, [v(0, 0)], { nyId, iAar: 2026 });
  assert.equal(r2.oppdrag.length, 0); assert.equal(r2.hoppetOver.length, 1);
  // Sammendrag: areal, m³ fra økonomifunksjonen, plantetall fra feltet
  const sm = OPP.sammendrag(S, hogst, (t) => ({ m3: t.bestand.areal * 20, netto: 1000 }));
  assert.equal(sm.areal, 15); assert.equal(sm.m3, 300); assert.equal(sm.aar, 2026); assert.equal(sm.sjekk, 0);
  const pl = r.oppdrag.find((o) => o.type === 'planting');
  assert.equal(OPP.sammendrag(S, pl).antall, 2200, '220 planter per daa × 10 daa');
  // Fjerne linje og slette oppdrag frigjør tiltakene
  OPP.fjernLinje(S, hogst, 't3'); assert.equal(hogst.linjer.length, 1); assert.equal(S.bestand[1].tiltak[0].oppdragId, undefined);
  assert.equal(OPP.leggTil(S, hogst, [v(1, 0), v(0, 1)]), 1, 'bare samme type legges til');
  OPP.slettOppdrag(S, hogst); assert.equal(S.oppdrag.length, 1); assert.equal(S.bestand[0].tiltak[0].oppdragId, undefined);
  // Avsluttet oppdrag frigjør tiltaket for nytt oppdrag
  pl.status = 'avbrutt'; assert.ok(OPP.ledig(S.bestand[0].tiltak[1], S.oppdrag));
  assert.equal(OPP.nesteNr(S.oppdrag, 2026), 'O-2026-03');
});

test('KSL: sjekklister, svar og avvik, kontroller med frister, dokumentasjon fra planen og egenrevisjon', () => {
  // Sjekklistene: kapittel 1 (2026.9d), 10 (2026.10b) og 15 (2026.10) med dokumentasjonskrav
  const k1 = KSL.KSL_KAPITLER.find((k) => k.nr === 1); const k10 = KSL.KSL_KAPITLER.find((k) => k.nr === 10);
  assert.equal(k1.versjon, '2026.9d'); assert.equal(k1.sporsmal.length, 44); assert.equal(k10.sporsmal.length, 65);
  assert.ok(KSL.sporsmal('1.2.1').dok && KSL.sporsmal('10.2.1').dok && !KSL.sporsmal('1.3.1').dok);
  for (const k of KSL.KSL_KAPITLER) for (const q of k.sporsmal) assert.ok(k.seksjoner.some((sk) => q.nr.startsWith(`${sk.nr}.`)), q.nr);
  for (const t of [...Object.values(KSL.KONTROLLTYPER), ...Object.values(KSL.DOKUMENTTYPER)]) for (const nr of t.ksl) assert.ok(KSL.sporsmal(nr), `ukjent KSL-punkt ${nr}`);
  assert.equal(KSL.leggTilMnd('2026-01-31', 1), '2026-02-28');
  let n = 0; const nyId = (p) => `${p}${++n}`;
  const S = { skifteplan: { aar: 2026, skifter: [
    { id: 's1', nr: '1', areal: 20, vekster: { 2026: { kultur: 'engInt3' } }, jordprove: { dato: '2022-05-01' }, gjodsling: [{ id: 'g1', aar: 2026, type: 'mineral', mengde: 40, dato: '2026-05-02', status: 'utfort' }] },
    { id: 's2', nr: '2', areal: 10, vekster: { 2026: { kultur: 'bygg' } }, jordprove: { dato: '2015-05-01' }, gjodsling: [] },
  ], sproyting: [], ipv: {} } };
  const ksl = KSL.sikreKsl(S);
  assert.deepEqual(ksl.kapitler, [1, 10, 15], 'kapittel 15 tas med når gården har skifter');
  // Dokumentasjon fra skifteplanen
  assert.equal(KSL.appBevis(S, '1.2.1', 2026).status, 'delvis', 'skifte 2 har jordprøve eldre enn 8 år');
  assert.equal(KSL.appBevis(S, '1.2.2', 2026).status, 'delvis', 'skifte 2 mangler planlagt gjødsling');
  assert.equal(KSL.appBevis(S, '1.2.3', 2026).status, 'ok');
  assert.equal(KSL.appBevis({ skifteplan: { skifter: [{ id: 'x', nr: '1', vekster: {} }] } }, '1.2.1', 2026).status, 'mangler', 'skifter uten vekst');
  assert.equal(KSL.appBevis(S, '10.2.1', 2026, '2026-10-09').status, 'mangler');
  // Kontroller og frister
  ksl.kontroller.push({ id: 'k1', type: 'vernerunde', dato: '2025-09-01' }, { id: 'k2', type: 'funksjonstest', dato: '2025-04-01' });
  const st = KSL.kontrollStatus(ksl, '2026-10-09');
  assert.equal(st.find((k) => k.type === 'vernerunde').status, 'forfalt'); assert.equal(st.find((k) => k.type === 'vernerunde').neste, '2026-09-01');
  assert.equal(st.find((k) => k.type === 'funksjonstest').neste, '2028-04-01'); assert.equal(st.find((k) => k.type === 'funksjonstest').status, 'ok');
  assert.equal(KSL.appBevis(S, '1.5.7', 2026, '2026-10-09').status, 'ok');
  // Svar «nei» gir avvik, dokument dekker dokumentasjonskravet
  const r = KSL.revisjon(ksl, 2026, { nyId });
  KSL.settSvar(ksl, r, '10.3.1', 'nei', { nyId, idag: '2026-10-09' });
  KSL.settSvar(ksl, r, '10.3.1', 'nei', { nyId, idag: '2026-10-09' });
  assert.equal(ksl.avvik.length, 1, 'ett åpent avvik per punkt'); assert.equal(ksl.avvik[0].frist, '2026-11-09');
  ksl.dokumenter.push({ id: 'd1', type: 'risikovurdering', navn: 'Risikovurdering 2026', dato: '2026-03-01', ksl: [] });
  const v = KSL.vurdering(S, 2026, '2026-10-09');
  assert.ok(v.find((q) => q.nr === '10.3.1').dokumentert, 'dokumenttypen dekker 10.3.1');
  assert.ok(!v.find((q) => q.nr === '1.1.1').dokumentert);
  // Varsler og fullføring
  const vars = KSL.kslVarsler(S, 2026, '2026-10-09');
  assert.ok(vars.some((x) => /egenrevisjon/i.test(x.tittel)) && vars.some((x) => /kontroller/i.test(x.tittel)));
  assert.equal(KSL.fullfor(S, 2026, { dato: '2026-10-09', nyId }).ok, false, 'ubesvarte spørsmål');
  for (const q of KSL.vurdering(S, 2026)) if (!q.svar) KSL.settSvar(ksl, r, q.nr, 'ja', { nyId });
  assert.equal(KSL.fullfor(S, 2026, { dato: '2026-10-09', utfortAv: 'Test', nyId }).ok, true);
  const o = KSL.oppsummering(S, 2026, '2026-10-09');
  assert.ok(o.ferdig && !o.revisjonForfalt); assert.equal(o.nesteRevisjon, '2027-10-09');
  assert.equal(KSL.kontrollStatus(ksl, '2026-10-09').find((k) => k.type === 'egenrevisjon').status, 'ok');
});

test('Kantsoner og hull: smale SR16-rester slås sammen eller blir kantsone, hull fylles og store hull blir bestand', async () => {
  let T = null; let pc = null;
  try { T = await import('@turf/turf'); pc = (await import('polygon-clipping')).default; } catch { return; /* valgfritt i testmiljøet */ }
  const g = (x, y) => utmTilGeo(300000 + x, 6700000 + y, 33);
  const rekt = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]] });
  const feat = (geometry) => ({ type: 'Feature', geometry, properties: {} });
  const fraPC = (mp) => (mp && mp.length ? feat(mp.length === 1 ? { type: 'Polygon', coordinates: mp[0] } : { type: 'MultiPolygon', coordinates: mp }) : null);
  const forening = (l) => fraPC(pc.union(...l.map((f) => f.geometry.coordinates)));
  const snitt = (a, b) => fraPC(pc.intersection(a.geometry.coordinates, b.geometry.coordinates));
  const trygg = (fn) => { try { return fn(); } catch { return null; } };
  // Eiendom 300 × 200 m. Plan: 1-1 (0–200 × 0–200). SR16-stripe S1 8 m bred langs 1-1 (200–208).
  // Stripe S2 (10 m bred) mot åkeren 208–290 × 0–90. Hullet 208–300 × 90–200 (ca. 10 daa, 110 m bredt) blir nytt bestand.
  const bestand = [
    { nr: '1-1', areal: 40, geometri: rekt(0, 200, 0, 200), merknad: '' },
    { nr: 'S1', areal: 1.6, geometri: rekt(200, 208, 0, 200), merknad: '' },
    { nr: 'S2', areal: 0.9, geometri: rekt(290, 300, 0, 90), merknad: '' },
  ];
  const markslag = [{ nr: 'U1', kategori: 'jordbruk', areal: 7.4, geometri: rekt(208, 290, 0, 90) }];
  const eiendom = feat(rekt(0, 300, 0, 200));
  let nye = 0;
  const r = ryddKanterOgHull({ bestand, markslag, eiendom, T, PC: pc, feat, arealM2: (x) => (x ? T.area(x) : 0), forening, snitt, trygg, nyId: (p) => `${p}1`, nyttBestand: (geo) => { nye++; return { nr: 'S', areal: T.area(geo) / 1000, geometri: geo, merknad: 'ny' }; } });
  assert.equal(r.kantsoner, 2, 'S1 slås sammen med 1-1, S2 med det nye bestandet');
  const b11 = bestand.find((b) => b.nr === '1-1');
  assert.ok(Math.abs(b11.areal - 41.6) < 0.5, `${b11.areal}`); assert.match(b11.merknad, /Kantsone/);
  assert.equal(nye, 1, 'stort hull blir nytt bestand');
  assert.equal(r.tilMarkslag, 0, 'S2 grenser mot det nye bestandet og slås sammen med det');
  assert.ok(!bestand.some((b) => b.nr === 'S2' && b.areal < 1), 'ingen smal stripe igjen som eget bestand');
  // Alt er dekket: bestand + markslag = eiendom
  const sum = bestand.reduce((s, b) => s + b.areal, 0) + markslag.reduce((s, m) => s + m.areal, 0);
  assert.ok(Math.abs(sum - 60) < 0.8, `dekning ${sum}`);
  // Isolert stripe mot åker uten nabobestand blir markslagsfigur «Kantsone»
  const b2 = [{ nr: 'S1', areal: 0.9, geometri: rekt(290, 300, 0, 90), merknad: '' }];
  const m2 = [{ nr: 'U1', kategori: 'jordbruk', areal: 26.1, geometri: rekt(0, 290, 0, 90) }];
  const r2 = ryddKanterOgHull({ bestand: b2, markslag: m2, eiendom: feat(rekt(0, 300, 0, 90)), T, PC: pc, feat, arealM2: (x) => (x ? T.area(x) : 0), forening, snitt, trygg, nyId: (p) => `${p}2` });
  assert.equal(r2.tilMarkslag, 1); assert.equal(b2.length, 0); assert.equal(m2.at(-1).kategori, 'kantsone'); assert.equal(m2.at(-1).nr, 'U2');
});

test('Småbiter: biter av flerdelte bestand og bestand under 2 daa eller 15 m legges til naboen med lengst felles grense', async () => {
  let T = null; let pc = null;
  try { T = await import('@turf/turf'); pc = (await import('polygon-clipping')).default; } catch { return; /* valgfritt i testmiljøet */ }
  const { slaaSammenSmaabiter, SMAABIT } = await import('../js/generator.js');
  assert.deepEqual(SMAABIT, { minDaa: 2, minBredde: 15 });
  const g = (x, y) => utmTilGeo(300000 + x, 6700000 + y, 33);
  const ring = (x0, x1, y0, y1) => [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]];
  const rekt = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: ring(x0, x1, y0, y1) });
  const feat = (geometry) => ({ type: 'Feature', geometry, properties: {} });
  const fraPC = (mp) => (mp && mp.length ? feat(mp.length === 1 ? { type: 'Polygon', coordinates: mp[0] } : { type: 'MultiPolygon', coordinates: mp }) : null);
  const forening = (l) => fraPC(pc.union(...l.map((f) => f.geometry.coordinates)));
  const snitt = (a, b) => fraPC(pc.intersection(a.geometry.coordinates, b.geometry.coordinates));
  const trygg = (fn) => { try { return fn(); } catch { return null; } };
  const arealM2 = (x) => (x ? T.area(x) : 0);
  // A: 0–100 × 0–100 (10 daa). B: 100–200 × 0–100 (10 daa), men med en bit på 10 × 20 m (0,2 daa) inne ved A (–10–0 × 40–60)
  // og en bit på 40 × 60 m (2,4 daa, 40 m bred) ved C som skal få stå. C: 0–100 × 100–200 (10 daa).
  // D: 30 × 30 m (0,9 daa) mellom B og C (100–130 × 100–130) grenser mest mot C. E: 12 m bred stripe (200–212 × 0–100)
  // langs B. F: liten skogholme (1 daa) for seg selv (500–525 × 500–540) får stå.
  const bestand = [
    { nr: '1-1', areal: 10, geometri: rekt(0, 100, 0, 100), merknad: '' },
    { nr: '1-2', areal: 12.6, geometri: { type: 'MultiPolygon', coordinates: [ring(100, 200, 0, 100), ring(-10, 0, 40, 60), ring(-40, 0, 100, 160)] }, merknad: '' },
    { nr: '1-3', areal: 10, geometri: rekt(0, 100, 100, 200), merknad: '' },
    { nr: '1-4', areal: 0.9, geometri: rekt(100, 130, 100, 130), merknad: '' },
    { nr: 'S1', areal: 1.2, geometri: rekt(200, 212, 0, 100), merknad: '' },
    { nr: '1-5', areal: 1, geometri: rekt(500, 525, 500, 540), merknad: '' },
  ];
  const for0 = bestand.reduce((s, b) => s + arealM2(b.geometri) / 1000, 0);
  const r = slaaSammenSmaabiter({ bestand, T, feat, arealM2, forening, snitt, trygg });
  const nr = (n) => bestand.find((b) => b.nr === n);
  assert.equal(r.biter, 1, 'biten på 0,2 daa'); assert.equal(r.bestand, 2, '1-4 og S1');
  assert.deepEqual(bestand.map((b) => b.nr), ['1-1', '1-2', '1-3', '1-5']);
  assert.ok(Math.abs(nr('1-1').areal - 10.2) < 0.1, `1-1 ${nr('1-1').areal}`);
  assert.equal(nr('1-2').geometri.coordinates.length, 2, 'den store biten (2,4 daa, 40 m bred) får stå'); assert.match(nr('1-2').merknad, /Småbiter på 0,2 daa/);
  assert.ok(Math.abs(nr('1-2').areal - (10 + 2.4 + 1.2)) < 0.1, `1-2 ${nr('1-2').areal}`); assert.match(nr('1-2').merknad, /S1 \(1,2 daa\)/);
  assert.ok(Math.abs(nr('1-3').areal - 10.9) < 0.1, `1-3 ${nr('1-3').areal}`); assert.match(nr('1-3').merknad, /1-4 \(0,9 daa\) er slått sammen/);
  assert.deepEqual(nr('1-5').geometri, rekt(500, 525, 500, 540), 'skogholme uten nabo får stå');
  const sum = bestand.reduce((s, b) => s + arealM2(b.geometri) / 1000, 0); assert.ok(Math.abs(sum - for0) < 0.05, `arealet er bevart: ${sum} mot ${for0}`);
});

test('AR5: geometri fra SVG-utskriften (flater med ugyldig geometri i KML)', () => {
  // Boks 100 × 100 m tegnet i 1000 × 1000 px: ytre ring 10–90 m med hull 40–60 m, og en egen flate 92–98 m.
  const b = [300000, 6700000, 300100, 6700100];
  const svg = `<svg><g><path style="fill:red" d="M 100 100 L 900 100 L 900 900 L 100 900 Z M 400 400 L 600 400 L 600 600 L 400 600 Z M 400 400 "/><path d="M 920 920 L 980 920 L 980 980 L 920 980 Z"/></g></svg>`;
  const g = svgTilGeometri(svg, b, 1000, 1000);
  assert.equal(g.type, 'MultiPolygon'); assert.equal(g.coordinates.length, 2);
  assert.equal(g.coordinates[0].length, 2, 'hullet hører til den store flaten');
  assert.ok(Math.abs(arealM2(g) - (6400 - 400 + 36)) < 60, `${arealM2(g)}`); // kuleflate mot UTM: under 1 %
  const [x, y] = geoTilUtm(...g.coordinates[0][0][0], 33);
  assert.ok(Math.abs(x - 300010) < 0.5 && Math.abs(y - 6700090) < 0.5, `${x} ${y}`);
  assert.equal(svgTilGeometri('<svg></svg>', b, 1000, 1000), null);
});

test('Markslag: AR5 som vektorflis (MVT) – attributter, hull, klipping mot ruten og henting', async () => {
  // Minimal protobuf-skriver for testflisen.
  const vi = (n) => { const u = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; u.push(b); } while (n); return u; };
  const fld = (f, bytes) => [...vi(f * 8 + 2), ...vi(bytes.length), ...bytes]; const tall = (f, n) => [...vi(f * 8), ...vi(n)];
  const str = (t) => [...new TextEncoder().encode(t)]; const zz = (n) => (n < 0 ? -2 * n - 1 : 2 * n);
  const geom = (...rr) => { let x = 0; let y = 0; return rr.flatMap((pts) => { const g = [...vi((1 & 7) | (1 << 3))]; g.push(...vi(zz(pts[0][0] - x)), ...vi(zz(pts[0][1] - y))); [x, y] = pts[0]; g.push(...vi(2 | ((pts.length - 1) << 3))); for (const [a, b] of pts.slice(1)) { g.push(...vi(zz(a - x)), ...vi(zz(b - y))); x = a; y = b; } g.push(...vi(7 | (1 << 3))); return g; }); };
  // Flate 1: kvadrat fra -160 til 2048 (går ut i bufferen) med et hull; flate 2: lite kvadrat. Attributter som i AR5.
  const g1 = geom([[-160, -160], [2048, -160], [2048, 2048], [-160, 2048]], [[500, 500], [500, 1000], [1000, 1000], [1000, 500]]);
  const g2 = geom([[3000, 3000], [3500, 3000], [3500, 3500], [3000, 3500]]);
  const lag = [...fld(1, str('Arealtype')), ...fld(3, str('artype')), ...fld(3, str('arskogbon')), ...fld(3, str('sl_sdeid')), ...fld(3, str('artype_beskrivelse')),
    ...fld(4, tall(5, 30)), ...fld(4, tall(5, 13)), ...fld(4, tall(5, 111)), ...fld(4, fld(1, str('Skog'))), ...fld(4, tall(5, 60)), ...fld(4, tall(5, 222)), ...fld(4, fld(1, str('Myr'))),
    ...fld(2, [...tall(1, 111), ...fld(2, [0, 0, 1, 1, 2, 2, 3, 3]), ...tall(3, 3), ...fld(4, g1)]),
    ...fld(2, [...tall(1, 222), ...fld(2, [0, 4, 2, 5, 3, 6]), ...tall(3, 3), ...fld(4, g2)]), ...tall(5, 4096), ...tall(15, 2)];
  const u8 = new Uint8Array(fld(3, lag));
  const [l] = lesMvt(u8);
  assert.equal(l.navn, 'Arealtype'); assert.equal(l.utstrekning, 4096); assert.equal(l.flater.length, 2);
  assert.deepEqual(l.flater[0].attributter, { artype: 30, arskogbon: 13, sl_sdeid: 111, artype_beskrivelse: 'Skog' });
  assert.equal(l.flater[1].attributter.artype_beskrivelse, 'Myr'); assert.equal(l.flater[0].ringer.length, 2);
  // Ruten er 2048 × 2048 m → 0,5 m per enhet. Bufferen klippes bort: flate 1 blir 1024 × 1024 m minus hullet 250 × 250 m.
  const b = [300000, 6700000, 302048, 6702048];
  const g = mvtFlateGeometri(l.flater[0], b, 4096);
  assert.equal(g.type, 'Polygon'); assert.equal(g.coordinates.length, 2, 'hullet er med');
  assert.ok(Math.abs(arealM2(g) - (1024 * 1024 - 250 * 250)) / (1024 * 1024) < 0.01, `${arealM2(g)}`);
  const [x, y] = geoTilUtm(...g.coordinates[0].reduce((a, p) => (p[0] < a[0] ? p : a)), 33);
  assert.ok(Math.abs(x - 300000) < 0.5 && y <= 6702048.5 && y >= 6701023, `${x} ${y}`);
  // Henting: én rute dekker en liten eiendom; myra klassifiseres og vann/attributter følger med.
  const [lo0, la0] = utmTilGeo(300100, 6700100, 33); const [lo1, la1] = utmTilGeo(301900, 6701900, 33);
  const grense = { type: 'Polygon', coordinates: [[[lo0, la0], [lo1, la0], [lo1, la1], [lo0, la1], [lo0, la0]]] };
  const urler = [];
  const hent = async (u) => { urler.push(u); return { ok: true, status: 200, arrayBuffer: async () => u8.slice().buffer }; };
  const fl = await hentAr5(grense, { hent });
  assert.ok(urler.every((u) => /FORMAT=mvt/.test(u)) && urler.length >= 1, urler.join('\n'));
  assert.deepEqual(fl.map((f) => f.kategori).sort(), ['myr', 'produktiv']);
  assert.equal(fl.find((f) => f.kategori === 'produktiv').ar5.bonitet, 'Middels');
  // Leverer ikke tjenesten vektorfliser (XML-feilmelding), brukes KML – bygd av SVG-kart og GetFeatureInfo (nibio-vektor.js).
  const kml = []; const hentX = async (u) => { kml.push(u); return /FORMAT=mvt/.test(u) ? { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode('<?xml version="1.0"?><ServiceExceptionReport/>').buffer } : { ok: true, status: 200, text: async () => '<kml></kml>' }; };
  await hentAr5(grense, { hent: hentX }).catch(() => null);
  assert.ok(kml.some((u) => /FORMAT=image%2Fsvg%2Bxml/.test(u)) && kml.some((u) => /REQUEST=GetFeatureInfo/.test(u)), kml.join('\n'));
});

test('Karbon: faktorer, scenarioer mot referanse, usikkerhet, egnethet, prosjekt og varsler', () => {
  // Faktorer: stamme (IPCC-densitet) × ekspansjon til hele treet – innenfor 1,1–1,5 t CO₂/m³.
  for (const v of Object.values(KB.KARBON_FAKTOR)) assert.ok(v > 1.05 && v < 1.5, `${v}`);
  const S = lagDemo(2026);
  const sc = KB.scenarioer(S, { iAar: 2026 });
  assert.equal(sc.rader.length, 31);
  assert.ok(sc.hogstProsjekt < sc.hogstRef, 'karbonbanen hogger mindre enn referansen');
  assert.ok(sc.merSlutt > 0 && sc.kreditter > 0 && sc.kreditter < sc.merSlutt, 'kreditter etter fradrag er mindre enn merlageret');
  // Kreditter: aldri mer enn merlageret × fradragsfaktor, og bufferen er avsatt.
  const f = (1 - sc.k.lekkasje / 100) * (1 - sc.u.fradrag / 100);
  const maks = Math.max(...sc.rader.map((r) => r.mer)) * f;
  assert.ok(Math.abs(sc.kreditter + sc.buffer - maks) < 1, `${sc.kreditter + sc.buffer} vs ${maks}`);
  // Usikkerhet: VM0045 halvbredde − 15, minst 10 % (CRCF); uten prøveflater høyt fradrag.
  assert.equal(KB.usikkerhet({ proveflater: 0, cv: 45 }).fradrag, 30);
  const u = KB.usikkerhet({ proveflater: 20, cv: 45 }); assert.ok(Math.abs(u.halvbredde - 19.72) < 0.05); assert.equal(u.fradrag, 10);
  assert.ok(KB.usikkerhet({ proveflater: 4, cv: 45 }).fradrag > 25);
  assert.equal(KB.proveflaterFor({ cv: 45 }, 10), 13);
  // Vernede bestand er utenfor.
  const vern = S.bestand.find((b) => b.miljo);
  if (vern) assert.ok(!sc.bestandIder.includes(vern.id));
  // Egnethet med manuelle punkter.
  const e = KB.egnethet(S, { iAar: 2026 });
  assert.ok(e.punkter.some((x) => x.id === 'proveflater') && e.punkter.some((x) => x.id === 'juridisk' && x.manuell));
  KB.sikreKarbon(S).sjekk.juridisk = true;
  assert.equal(KB.egnethet(S, { iAar: 2026 }).punkter.find((x) => x.id === 'juridisk').status, 'ok');
  // Prosjekt: karbontiltak i planen, karbonreglene i motoren og varsel ved hogst utenfor karbonbanen.
  const p = KB.nyttProsjekt(S, { iAar: 2026 });
  assert.ok(p.bestand.length > 0 && p.status === 'vurdering');
  KB.settStatus(S, 'forberedelse');
  const n = KB.brukKarbontiltak(S, { iAar: 2026 });
  assert.ok(n > 0);
  assert.ok(S.bestand.some((b) => (b.tiltak || []).some((t) => t.karbon && t.type === 'gjodsling')), 'gjødsling før hogst i karbonbanen');
  assert.equal(KB.karbonVarsler(S, { iAar: 2026 }).length, 0);
  const b = S.bestand.find((x) => p.bestand.includes(x.id));
  b.tiltak.push({ id: 'x', type: 'sluttavvirkning', aar: 2028, status: 'planlagt' });
  assert.ok(KB.karbonVarsler(S, { iAar: 2026 }).some((v) => v.nivaa === 'hoy' && v.bestand === b.id));
  // Verifisering og kredittstatus.
  KB.settStatus(S, 'registrert'); KB.sikreKarbon(S).prosjekt.startAar = 2020;
  assert.ok(KB.karbonVarsler(S, { iAar: 2026 }).some((v) => v.tittel === 'Verifisering forfaller'));
  KB.nyVerifikasjon(S, { aar: 2026, verifisertT: 1000, bufferT: 150, utstedtT: 850, solgtT: 500, prisNok: 290 });
  const st = KB.kredittstatus(S); assert.equal(st.beholdning, 350); assert.equal(st.inntekt, 145000);
});

test('Tiltaksmotor: prinsippet «karbon og klima» og bestand i karbonprosjekt', () => {
  const S = lagDemo(2026);
  const bal = genererTiltak(S, { iAar: 2026, prinsipp: 'balansert' }); const kar = genererTiltak(S, { iAar: 2026, prinsipp: 'karbon' });
  const hogst = (l) => l.filter((f) => f.type === 'sluttavvirkning').length;
  assert.ok(hogst(kar) < hogst(bal), `${hogst(kar)} < ${hogst(bal)}`);
  const pl = kar.find((f) => f.type === 'planting');
  if (pl) assert.match(pl.kommentar, /foredlede planter/);
  // Organisk jord: lukket hogst i stedet for flatehogst.
  const b = S.bestand.find((x) => x.treslag === 'G' && (x.alder || 0) > 70 && !x.miljo);
  b.vegetasjon = { kode: '8c', navn: 'Fuktskog' };
  const f = genererTiltak(S, { iAar: 2026, prinsipp: 'karbon' }).filter((x) => x.b === b && ['sluttavvirkning', 'lukkethogst'].includes(x.type));
  assert.ok(f.length && f.every((x) => x.type === 'lukkethogst'), f.map((x) => x.type).join());
  // Bestand i aktivt karbonprosjekt får karbonreglene selv om planen ellers er «økonomi først».
  S.karbon = { prosjekt: { status: 'registrert', bestand: [b.id] } };
  const oko = genererTiltak(S, { iAar: 2026, prinsipp: 'okonomi' }).filter((x) => x.b === b && ['sluttavvirkning', 'lukkethogst'].includes(x.type));
  assert.ok(oko.every((x) => x.type === 'lukkethogst'));
});

test('Flere eiendommer: avgrensning per plan og hogstklasse med planens egne innstillinger', () => {
  const S = lagDemo(2026);
  const bb = planBoks(S);
  assert.ok(bb && bb[0] < bb[2] && bb[1] < bb[3]);
  const utenGrense = { bestand: S.bestand };
  const bb2 = planBoks(utenGrense); assert.ok(bb2[0] >= bb[0] - 1e-9 && bb2[2] <= bb[2] + 1e-9);
  assert.equal(planBoks({ bestand: [] }), null);
  const b = { ...S.bestand.find((x) => x.alder > 0), hogstklasse: null };
  assert.ok([1, 2, 3, 4, 5].includes(hkFor(b, { ...STANDARD_INNSTILLINGER, ...S.innstillinger })));
  assert.equal(hkFor({ ...b, hogstklasse: 3 }, STANDARD_INNSTILLINGER), 3);
  assert.ok(new Set(EIENDOM_FARGER).size === EIENDOM_FARGER.length);
});

test('Offline (PWA): service workeren bufrer alle moduler for fullversjonen og SkogIQ Felt, og kartfliser for eiendommen', async () => {
  const fs = await import('node:fs'); const path = await import('node:path');
  const rot = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const sw = fs.readFileSync(path.join(rot, 'sw.js'), 'utf8');
  const skall = new Set([...sw.slice(sw.indexOf('const SKALL'), sw.indexOf('];', sw.indexOf('const SKALL'))).matchAll(/'([^']+)'/g)].map((m) => m[1]));
  // Alle moduler som importeres (rekursivt) fra app.js og felt-app.js må ligge i SKALL.
  const besokt = new Set(); const mangler = [];
  const gaa = (fil) => {
    if (besokt.has(fil)) return; besokt.add(fil);
    if (!skall.has(fil)) mangler.push(fil);
    const kode = fs.readFileSync(path.join(rot, fil), 'utf8');
    for (const m of kode.matchAll(/(?:import|export)[^'"]*from\s*['"](\.\/[^'"]+)['"]/g)) gaa(path.posix.join(path.posix.dirname(fil), m[1]));
  };
  gaa('js/app.js'); gaa('js/felt-app.js');
  assert.deepEqual(mangler, [], `mangler i sw.js: ${mangler.join(', ')}`);
  for (const f of ['felt.html', 'felt.css', 'felt.webmanifest', 'index.html', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png']) {
    assert.ok(skall.has(f), f); assert.ok(fs.existsSync(path.join(rot, f)), `${f} finnes`);
  }
  for (const m of ['manifest.webmanifest', 'felt.webmanifest']) {
    const j = JSON.parse(fs.readFileSync(path.join(rot, m), 'utf8'));
    assert.ok(j.icons.some((i) => i.sizes === '512x512') && j.icons.some((i) => i.sizes === '192x192') && j.display === 'standalone', m);
  }
  // Kartfliser: alle zoomnivåer 10–17 og begge kartlag.
  const u = flisUrler([11.0, 60.0, 11.02, 60.01]);
  assert.ok(u.length > 100 && u.every((x) => x.startsWith('https://cache.kartverket.no/')));
  assert.ok(u.some((x) => x.includes('/topo/default/webmercator/17/')) && u.some((x) => x.includes('/topograatone/default/webmercator/10/')));
});

test('Sporlogg: rensing, dekningsflate per bestand, planlagt → utført, sammenslåing uten dobbelttelling og GPX', async () => {
  // GPS-støy: unøyaktige punkter, stillestående og urealistiske hopp fjernes.
  const t0 = Date.parse('2026-10-01T08:00:00Z');
  const rå = [{ lat: 60, lon: 11, noyaktighet: 5, tid: t0 }, { lat: 60, lon: 11.000005, noyaktighet: 5, tid: t0 + 1000 }, { lat: 60.0001, lon: 11, noyaktighet: 80, tid: t0 + 2000 }, { lat: 60.01, lon: 11, noyaktighet: 5, tid: t0 + 3000 }, { lat: 60.00005, lon: 11, noyaktighet: 5, tid: t0 + 4000 }];
  const rene = SPOR.rensSpor(rå);
  assert.equal(rene.length, 2, JSON.stringify(rene));
  // GPX tur–retur
  const gpx = SPOR.tilGpx([rene]); const lest = SPOR.lesGpx(gpx);
  assert.equal(lest.length, 1); assert.equal(lest[0].length, 2); assert.ok(Math.abs(lest[0][1].lat - rene[1].lat) < 1e-6 && lest[0][0].tid === t0);
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; } // geometrien krever polygon-clipping
  const S = lagDemo(2026);
  const b = S.bestand.find((x) => x.nr === '2');
  b.tiltak = [{ id: 'p1', type: 'ungskogpleie', aar: 2026, status: 'planlagt' }];
  const [lon, lat] = etikettPunkt(b.geometri); const [x0, y0] = geoTilUtm(lon, lat, 33);
  const stripe = (dy) => Array.from({ length: 31 }, (_, k) => { const [lo, la] = utmTilGeo(x0 - 60 + k * 4, y0 + dy, 33); return { lat: la, lon: lo, noyaktighet: 5, tid: t0 + k * 3000 }; });
  // To striper 8 m fra hverandre med 8 m bredde: ca. 2 × 120 m × 8 m ≈ 1,9 daa (+ ender)
  const dek = SPOR.dekningUtm([stripe(0), stripe(8)], 8, PC);
  const fd = SPOR.fordelPaaBestand(dek, S.bestand, PC);
  const i2 = fd.find((f) => f.b === b);
  assert.ok(i2 && i2.daa > 1.8 && i2.daa < 2.2, `${i2?.daa}`);
  const f1 = SPOR.foreslaa(fd, 'ungskogpleie', { aar: 2026, PC });
  assert.equal(f1.find((f) => f.b === b).handling, 'utfor-planlagt');
  assert.ok(SPOR.bruk(f1, 'ungskogpleie', { dato: '2026-10-01', sporId: 's1', PC }) >= 1);
  const t = b.tiltak.find((x) => x.id === 'p1');
  assert.equal(t.status, 'utfort'); assert.equal(t.utfortDato, '2026-10-01'); assert.ok(t.dekning && Math.abs(t.arealDaa - i2.daa) < 0.02);
  // Samme stripe en gang til + én ny: slås sammen, og bare den nye stripen øker arealet.
  const fd2 = SPOR.fordelPaaBestand(SPOR.dekningUtm([stripe(8), stripe(16)], 8, PC), S.bestand, PC);
  const f2 = SPOR.foreslaa(fd2, 'ungskogpleie', { aar: 2026, PC });
  const r2 = f2.find((f) => f.b === b);
  assert.equal(r2.handling, 'slaa-sammen');
  assert.ok(r2.nyttDaa > t.arealDaa + 0.8 && r2.nyttDaa < t.arealDaa + 1.1, `${t.arealDaa} → ${r2.nyttDaa}`);
  SPOR.bruk(f2, 'ungskogpleie', { dato: '2026-10-02', sporId: 's2', PC });
  assert.equal(b.tiltak.filter((x) => x.type === 'ungskogpleie' && x.status === 'utfort').length, 1, 'ett sammenslått tiltak');
  assert.deepEqual(t.sporIder, ['s1', 's2']);
  // Annet år eller annen type gir nytt tiltak.
  const f3 = SPOR.foreslaa(fd2, 'markberedning', { aar: 2026, PC }); assert.equal(f3.find((f) => f.b === b).handling, 'nytt');
  const f4 = SPOR.foreslaa(fd2, 'ungskogpleie', { aar: 2027, PC }); assert.equal(f4.find((f) => f.b === b).handling, 'nytt');
  // Tegnet område: polygonet er dekningen (100 × 50 m = 5 daa), også når omrisset krysser seg selv.
  const hj = [[-50, -25], [50, -25], [50, 25], [-50, 25]].map(([dx, dy]) => { const [lo, la] = utmTilGeo(x0 + dx, y0 + dy, 33); return { lat: la, lon: lo }; });
  assert.ok(Math.abs(SPOR.flateArealM2(hj) - 5000) < 5);
  const fdF = SPOR.fordelPaaBestand(SPOR.dekningFlate(hj, PC), S.bestand, PC);
  assert.ok(Math.abs(fdF.reduce((s, f) => s + f.daa, 0) - 5) < 0.1, `${fdF.map((f) => f.daa)}`);
  assert.ok(SPOR.dekningFlate([hj[0], hj[2], hj[1], hj[3]], PC).length >= 1, 'sløyfe ryddes');
  assert.deepEqual(SPOR.dekningFlate(hj.slice(0, 2), PC), []);
  // «Hele bestandet» bruker bestandets areal.
  const f5 = f3.map((f) => ({ ...f, brukHelt: true }));
  SPOR.bruk(f5.filter((f) => f.b === b), 'markberedning', { dato: '2026-10-03', PC });
  assert.equal(b.tiltak.find((x) => x.type === 'markberedning').arealDaa, b.areal);
});

test('Endre og slette tiltak: kontroll av verdier, status, areal, motor → manuell og opprydding i oppdrag/sporlogg', () => {
  const b = { id: 'b1', nr: '7', areal: 20, tiltak: [] };
  const t = { id: 't1', type: 'tynning', aar: 2027, status: 'planlagt', kilde: 'motor', prioritet: 2 };
  b.tiltak.push(t);
  const idag = '2026-10-17';
  // Ugyldige verdier endrer ingenting.
  let r = TE.endreTiltak(b, t, { type: 'tull', aar: 'x' }, { idag });
  assert.equal(r.ok, false); assert.equal(r.feil.length, 2); assert.equal(t.type, 'tynning');
  r = TE.endreTiltak(b, t, { arealDaa: '25', helt: false }, { idag }); assert.equal(r.ok, false, 'større enn bestandet');
  r = TE.endreTiltak(b, t, { status: 'utfort', utfortDato: '2027-01-01' }, { idag }); assert.equal(r.ok, false, 'fram i tid');
  // Gyldig endring: type, år, areal med komma, kommentar. Motorens tiltak blir manuelt.
  r = TE.endreTiltak(b, t, { type: 'ungskogpleie', aar: '2028', arealDaa: '12,5', helt: false, kommentar: ' Østre del ' }, { idag });
  assert.ok(r.ok && r.byttetType);
  assert.deepEqual([t.type, t.aar, t.arealDaa, t.kommentar, t.kilde], ['ungskogpleie', 2028, 12.5, 'Østre del', 'manuell']);
  // Utført med dato setter året fra datoen; tilbake til planlagt fjerner datoen.
  r = TE.endreTiltak(b, t, { status: 'utfort', utfortDato: '2026-06-03' }, { idag });
  assert.ok(r.ok); assert.equal(t.status, 'utfort'); assert.equal(t.aar, 2026); assert.equal(t.utfortDato, '2026-06-03');
  r = TE.endreTiltak(b, t, { status: 'planlagt', aar: 2029 }, { idag });
  assert.ok(r.ok); assert.equal(t.utfortDato, undefined); assert.equal(t.aar, 2029);
  // Hele bestandet fjerner arealet; fjern dekning fjerner flaten.
  t.dekning = { type: 'Polygon', coordinates: [] }; t.sporIder = ['s1'];
  r = TE.endreTiltak(b, t, { helt: true, fjernDekning: true }, { idag });
  assert.ok(r.ok); assert.equal(t.arealDaa, undefined); assert.equal(t.dekning, undefined); assert.equal(t.sporIder, undefined);
  // Skjemaverdier
  assert.equal(TE.skjemaVerdier(b, t).helt, true);
  // Sletting fjerner tiltaket fra bestandet, oppdraget og sporloggen.
  const t2 = { id: 't2', type: 'planting', aar: 2027, status: 'utfort', oppdragId: 'o1', sporIder: ['s9'], dekning: {} }; b.tiltak.push(t2);
  const S = { bestand: [b], oppdrag: [{ id: 'o1', linjer: [{ tiltakId: 't2' }, { tiltakId: 'tx' }] }], sporlogger: [{ id: 's9', bestand: ['b1'] }] };
  assert.match(TE.slettTekst(b, t2), /oppdraget.*flaten/);
  TE.slettTiltak(S, b, t2);
  assert.deepEqual(b.tiltak.map((x) => x.id), ['t1']);
  assert.deepEqual(S.oppdrag[0].linjer, [{ tiltakId: 'tx' }]);
  assert.deepEqual(S.sporlogger[0].bestand, []);
});

test('Endre flate: forenkling til redigerbare punkter, legg til / fjern område og klipping mot bestandet', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  // Sirkel med 400 punkter → høyst 160 punkter, nesten samme areal.
  const sirkel = [Array.from({ length: 401 }, (_, i) => { const v = (i % 400) / 400 * 2 * Math.PI; return [300000 + 50 * Math.cos(v), 6700000 + 50 * Math.sin(v)]; })];
  const f = FG.forenkleForRedigering([sirkel]);
  assert.ok(FG.antallPunkter(f) <= 160 && FG.antallPunkter(f) >= 8, `${FG.antallPunkter(f)}`);
  assert.ok(Math.abs(FG.arealUtm(f) - Math.PI * 2500) / (Math.PI * 2500) < 0.03);
  // Små biter fjernes.
  const smaa = [[[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]], ...f];
  assert.equal(FG.forenkleForRedigering(smaa).length, 1);
  // Kvadrat 100 × 100 m; legg til et 100 × 50 m rektangel inntil, fjern et 20 × 20 m hull.
  const k = (x0, y0, w, h) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
  let mp = FG.kombiner([], k(0, 0, 100, 100), 'ny', PC);
  assert.ok(Math.abs(FG.arealUtm(mp) - 10000) < 1);
  mp = FG.kombiner(mp, k(100, 0, 100, 50), 'legg-til', PC); assert.ok(Math.abs(FG.arealUtm(mp) - 15000) < 1);
  mp = FG.kombiner(mp, k(40, 40, 20, 20), 'fjern', PC); assert.ok(Math.abs(FG.arealUtm(mp) - 14600) < 1);
  assert.equal(mp[0].length, 2, 'hullet er med');
  assert.deepEqual(FG.kombiner(mp, k(0, 0, 1, 1), 'ny', PC).length, 1);
  // Klipping mot et bestand (GeoJSON): flaten går 50 m utenfor på én side.
  const S = lagDemo(2026); const b = S.bestand.find((x) => x.nr === '2');
  const [lon, lat] = etikettPunkt(b.geometri); const [x0, y0] = geoTilUtm(lon, lat, 33);
  const inne = FG.kombiner([], k(x0 - 20, y0 - 20, 40, 40), 'ny', PC);
  const r = FG.klippTilBestand(inne, b.geometri, PC);
  assert.ok(Math.abs(r.daa - 1.6) < 0.02 && r.andel > 0 && r.andel < 1, `${r.daa}`);
  const hele = FG.klippTilBestand(FG.fraGeometri(b.geometri), b.geometri, PC);
  assert.ok(Math.abs(hele.andel - 1) < 0.001);
  // Rundtur GeoJSON → UTM → GeoJSON
  const g = FG.tilGeometri(inne); assert.equal(g.type, 'MultiPolygon'); assert.ok(Math.abs(FG.arealUtm(FG.fraGeometri(g)) - 1600) < 1);
  assert.equal(FG.tilGeometri([]), null);
});

test('Identifisering i kartet: tiltaksflater og bestand i et punkt, synlighet og rekkefølge', () => {
  const S = lagDemo(2026); const b = S.bestand.find((x) => x.nr === '2');
  const [lon, lat] = etikettPunkt(b.geometri); const [x0, y0] = geoTilUtm(lon, lat, 33);
  const kv = (dx0, dy0, w, h) => ({ type: 'Polygon', coordinates: [[[dx0, dy0], [dx0 + w, dy0], [dx0 + w, dy0 + h], [dx0, dy0 + h], [dx0, dy0]].map(([dx, dy]) => utmTilGeo(x0 + dx, y0 + dy, 33))] });
  const g = (dx, dy) => { const [lo, la] = utmTilGeo(x0 + dx, y0 + dy, 33); return [la, lo]; };
  b.tiltak = [
    { id: 'u', type: 'ungskogpleie', status: 'utfort', utfortDato: '2026-09-01', aar: 2026, arealDaa: 4, dekning: kv(-60, -30, 80, 50) },
    { id: 'p', type: 'markberedning', status: 'planlagt', aar: 2027, dekning: kv(0, -30, 60, 50) },
    { id: 'gml', type: 'planting', status: 'utfort', utfortDato: '2019-05-01', aar: 2019, dekning: kv(-60, -30, 120, 50) },
    { id: 'uten', type: 'tynning', status: 'planlagt', aar: 2030 },
  ];
  // Synlige: planlagte og utførte siste 2 år – ikke gamle eller uten flate.
  assert.deepEqual(TR.synligeTiltaksflater(S, { iAar: 2026 }).map(({ t }) => t.id).sort(), ['p', 'u']);
  // Overlapp: planlagt først, så utført, og bestandet.
  let h = TR.treffVed(S, ...g(10, -5), { iAar: 2026 });
  assert.deepEqual(h.tiltak.map(({ t }) => t.id), ['p', 'u']); assert.equal(h.bestand, b);
  h = TR.treffVed(S, ...g(-40, -5), { iAar: 2026 }); assert.deepEqual(h.tiltak.map(({ t }) => t.id), ['u']);
  h = TR.treffVed(S, ...g(0, 60), { iAar: 2026 }); assert.equal(h.tiltak.length, 0); assert.equal(h.bestand, b);
  // Tekster
  assert.match(TR.tiltakLinje(b, b.tiltak[0]), /utført .*4,0 daa/);
  assert.match(TR.tiltakLinje(b, b.tiltak[3]), /planlagt 2030 · hele bestandet/);
  const d = Object.fromEntries(TR.tiltakDetaljer(b, b.tiltak[0]));
  assert.match(d.Areal, /4,0 daa \(\d+ % av bestandet\)/); assert.equal(d.Registrert, 'Tegnet');
  assert.equal(TR.tiltakStil(b.tiltak[1], true).color, '#ffd400'); assert.ok(TR.tiltakStil(b.tiltak[1]).dashArray);
});

test('Ungskog: felt for HK I–II – registrert, fra data eller beregnet', () => {
  const b = { id: 'u1', nr: '9', treslag: 'G', bonitet: 17, alder: 8, areal: 10, hogstklasse: 2, tiltak: [] };
  assert.ok(US.erUngskog(b)); assert.ok(!US.erUngskog({ ...b, hogstklasse: 4 }));
  let d = US.ungskogData(b);
  assert.equal(d.treantallFor.kilde, 'beregnet'); assert.ok(d.treantallFor.verdi > 300, `${d.treantallFor.verdi}`);
  assert.equal(d.treantallEtter.verdi, 200); assert.equal(d.treantallEtter.kilde, 'beregnet'); assert.match(d.treantallEtter.forklaring, /G17.*ikke regulert ennå/);
  assert.equal(d.hoydeBar.kilde, 'beregnet'); assert.ok(d.hoydeLauv.verdi > d.hoydeBar.verdi);
  b.treantall = 520; b.hoyde = 2.4;
  d = US.ungskogData(b);
  assert.equal(d.treantallFor.kilde, 'data'); assert.equal(d.treantallFor.verdi, 520); assert.equal(d.hoydeBar.verdi, 2.4); assert.equal(d.hoydeLauv.kilde, 'beregnet');
  // Registrering: komma godtas, ugyldig avvises, tom verdi fjerner
  assert.ok(US.settUngskog(b, 'hoydeLauv', '3,46')); assert.equal(b.ungskog.hoydeLauv, 3.5);
  assert.ok(US.settUngskog(b, 'treantallFor', '640')); assert.ok(!US.settUngskog(b, 'treantallFor', 'mange')); assert.ok(!US.settUngskog(b, 'hoydeBar', '-1')); assert.ok(!US.settUngskog(b, 'tull', '1'));
  d = US.ungskogData(b);
  assert.equal(d.treantallFor.kilde, 'registrert'); assert.equal(d.treantallFor.verdi, 640); assert.equal(d.hoydeLauv.verdi, 3.5);
  // Motoren bruker registrert treantall før regulering
  assert.ok(motorTiltak({ bestand: [b] }, { iAar: 2026, balanser: false }).some((f) => f.type === 'ungskogpleie' && /640/.test(f.kommentar)));
  // Etter utført pleie
  b.tiltak.push({ id: 't', type: 'ungskogpleie', status: 'utfort', utfortDato: '2025-06-01', aar: 2025 });
  d = US.ungskogData({ ...b, ungskog: undefined, treantall: 200 });
  assert.equal(d.treantallEtter.kilde, 'beregnet'); assert.equal(d.treantallEtter.verdi, 200); assert.equal(d.treantallFor.kilde, 'beregnet');
  US.settUngskog(b, 'treantallFor', ''); US.settUngskog(b, 'hoydeLauv', ''); assert.equal(b.ungskog, undefined);
  const html = ungskogHtml(US.ungskogData(b), { inputs: true });
  assert.equal((html.match(/data-ungskog=/g) || []).length, 4);
});

test('Ungskog: økonomisk effekt av å gjennomføre, utsette eller ikke gjennomføre', () => {
  const b = { id: 'u2', nr: '9', treslag: 'G', bonitet: 17, alder: 10, areal: 12, hogstklasse: 2, treantall: 450, hoyde: 3, tiltak: [] };
  const e = US.effektUngskogpleie(b, { iAar: 2026 });
  assert.equal(e.type, 'ungskogpleie'); assert.ok(e.behov);
  assert.ok(e.alt.naa.nv > e.alt.utsett.nv && e.alt.utsett.nv > e.alt.uten.nv, JSON.stringify(Object.values(e.alt).map((a) => Math.round(a.nv))));
  assert.ok(e.gevinstTotal > 0 && Math.abs(e.gevinstTotal - e.gevinst * 12) < 1e-6);
  assert.ok(e.alt.uten.hogstAar > e.alt.naa.hogstAar);
  // Lauv over bar gir større tap uten pleie
  const lauv = US.effektUngskogpleie({ ...b, ungskog: { hoydeLauv: 5 } }, { iAar: 2026 });
  assert.ok(lauv.lauvOver && lauv.gevinst > e.gevinst); assert.ok(lauv.andre.some((x) => x.type === 'advarsel' && /Lauvet/.test(x.tekst)));
  // Høyere trær gir dyrere pleie
  assert.ok(US.pleieKostPerDaa(6, 800) > US.pleieKostPerDaa(2, 400));
  // Planting på snaumark
  const s = { id: 'u3', nr: '8', treslag: 'G', bonitet: 20, alder: 0, areal: 5, hogstklasse: 1, tiltak: [] };
  const p = US.effektFor(s, { iAar: 2026 });
  assert.equal(p.type, 'planting'); assert.ok(p.alt.naa.nv > p.alt.uten.nv);
  // Hogstflate som ikke er forynget: planting først, selv om en senere ungskogpleie ligger i planen
  const pl = { id: 'x', type: 'ungskogpleie', status: 'planlagt', aar: 2038 };
  assert.equal(US.effektFor({ ...s, tiltak: [pl] }, { iAar: 2026 }).type, 'planting');
  assert.equal(US.effektFor({ ...s, tiltak: [{ id: 'p', type: 'planting', status: 'planlagt', aar: 2027 }, pl] }, { iAar: 2026 }).type, 'planting');
  assert.match(US.ungskogData(s).treantallEtter.forklaring, /plant først/);
  // Er flaten plantet, er det ungskogpleien som vurderes
  const plantet = { ...s, tiltak: [{ id: 'p', type: 'planting', status: 'utfort', aar: 2024, plantetall: 220 }, pl] };
  assert.equal(US.effektFor(plantet, { iAar: 2026 }).type, 'ungskogpleie');
  // Ungskogpleie prioriteres når den er planlagt i etablert ungskog
  assert.equal(US.effektFor({ ...b, tiltak: [{ id: 'y', type: 'ungskogpleie', status: 'planlagt', aar: 2028 }] }, { iAar: 2026 }).type, 'ungskogpleie');
  // Uten behov (treantallet under målet) gir ungskogpleie ingen gevinst, og kortet sier det
  const glissen = US.effektUngskogpleie({ ...b, treantall: 120 }, { iAar: 2026 });
  assert.equal(glissen.behov, false); assert.ok(glissen.gevinstTotal <= 0);
  assert.match(effektHtml(glissen), /Ikke behov for ungskogpleie nå/); assert.doesNotMatch(effektHtml(glissen), /gir ca\./);
  assert.equal(US.effektFor({ ...b, hogstklasse: 4 }, { iAar: 2026 }), null);
  const html = effektHtml(e);
  assert.match(html, /Gjennomfør nå/); assert.match(html, /effekt-best/); assert.match(html, /Utsetter du 5 år/);
  assert.doesNotMatch(effektHtml(e, { kompakt: true }), /Forutsetninger/);
});

test('Oppdrag: utvalg fra liste, trykk i kartet og tegnet flate – med angre og tilbakerulling', () => {
  const S = lagDemo(2026); S.oppdrag = [];
  let n = 0; const nyId = (p) => `${p}${++n}`;
  const by = (nr) => S.bestand.find((x) => x.nr === nr);
  for (const b of S.bestand) b.tiltak = (b.tiltak || []).filter((t) => t.type !== 'ungskogpleie');
  by('2').tiltak.push({ id: 'p2', type: 'ungskogpleie', aar: 2027, status: 'planlagt' });
  by('3').tiltak.push({ id: 'p3', type: 'ungskogpleie', aar: 2026, status: 'planlagt' });
  const u = OU.nyttUtvalg({ type: 'ungskogpleie' });
  assert.deepEqual(OU.kandidater(S, 'ungskogpleie').map(({ t }) => t.id), ['p3', 'p2']);
  assert.equal(OU.bestandStatus(S, u, by('2')), 'kandidat'); assert.equal(OU.bestandStatus(S, u, by('4')), 'tom');
  // Trykk: velger eksisterende, lager nytt, tar ut igjen
  assert.equal(OU.trykkBestand(S, u, by('2'), { nyId, iAar: 2026 }).handling, 'valgt');
  const ant4 = by('4').tiltak.length;
  const r = OU.trykkBestand(S, u, by('4'), { nyId, iAar: 2026 });
  assert.equal(r.handling, 'nytt'); assert.equal(by('4').tiltak.length, ant4 + 1); assert.equal(OU.bestandStatus(S, u, by('4')), 'valgt');
  assert.equal(OU.trykkBestand(S, u, by('4'), { nyId, iAar: 2026 }).handling, 'fjernet'); assert.equal(by('4').tiltak.length, ant4);
  assert.ok(OU.angre(u)); assert.equal(by('4').tiltak.length, ant4 + 1); assert.equal(OU.bestandStatus(S, u, by('4')), 'valgt');
  // Liste
  OU.settValgt(u, 'p3', true);
  assert.equal(OU.oppsummer(S, u).tiltak, 3);
  // Tegnet flate: delvis i 2, nesten hele 3, liten kant i 5 (tas ikke med), nytt i 6
  const g = (b) => b.geometri;
  const fordeling = [{ b: by('2'), daa: 1.5, andel: 0.2, geometri: g(by('2')) }, { b: by('3'), daa: by('3').areal, andel: 0.99, geometri: g(by('3')) }, { b: by('5'), daa: 0.05, andel: 0.01, geometri: g(by('5')) }, { b: by('6'), daa: 2, andel: 0.3, geometri: g(by('6')) }];
  const f = OU.brukFlate(S, u, fordeling, { nyId, iAar: 2026 });
  assert.equal(f.antall, 3); assert.equal(f.nye, 1);
  const t2 = by('2').tiltak.find((t) => t.id === 'p2'); assert.equal(t2.arealDaa, 1.5); assert.ok(t2.dekning);
  assert.equal(by('3').tiltak.find((t) => t.id === 'p3').dekning, undefined);
  assert.ok(Math.abs(OU.oppsummer(S, u).daa - (1.5 + by('3').areal + by('4').areal + 2)) < 1e-9);
  assert.ok(OU.oppsummer(S, u).kost > 0);
  // Angre flaten
  OU.angre(u); assert.equal(t2.arealDaa, undefined); assert.equal(t2.dekning, undefined); assert.equal(OU.bestandStatus(S, u, by('6')), 'tom');
  // Opptatt i et annet oppdrag
  const lag = (S2) => { const v = OU.valgteLinjer(S2, u); return v; };
  assert.equal(lag(S).length, 3);
  assert.ok(OU.harEndringer(u));
  // Avbryt: alt rulles tilbake
  OU.rullTilbake(u); assert.equal(by('4').tiltak.length, ant4); assert.equal(u.valgte.size, 0);
  // Opptatt
  const u2 = OU.nyttUtvalg({ type: 'ungskogpleie' }); OU.trykkBestand(S, u2, by('2'), { nyId });
  S.oppdrag.push({ id: 'o1', nr: 'O-2026-01', status: 'bestilt', type: 'ungskogpleie', linjer: [] }); by('3').tiltak.find((t) => t.id === 'p3').oppdragId = 'o1';
  assert.equal(OU.trykkBestand(S, u2, by('3'), { nyId }).handling, 'opptatt');
  assert.equal(OU.trykkBestand(S, OU.nyttUtvalg({ type: 'annet' }), by('7'), { nyId }).handling, 'ugyldig');
  // Sammendraget i oppdraget bruker tiltakets areal
  const o = { linjer: [{ bestandId: by('2').id, tiltakId: 'p2' }], type: 'ungskogpleie' }; t2.arealDaa = 1.5;
  assert.equal(OPP.sammendrag(S, o).areal, 1.5);
});

test('Tetthetsklasse: SOSI SP_HKL og SP_-felt, «2A»/«II b», beregning for HK II, hint for III–V og supplering', () => {
  for (const [v, h, k] of [['21', 2, 'a'], ['22', 2, 'b'], ['52', 5, 'b'], ['2A', 2, 'a'], ['II b', 2, 'b'], ['2 B', 2, 'b'], ['IIa', 2, 'a'], ['4', 4, null], ['IV', 4, null]]) {
    assert.equal(tolkHogstklasse(v), h, v); assert.equal(tolkTetthet(v), k, v);
  }
  // Planfirmaenes SOSI med SP_-navn og grupper (..SP_BSKRIV / ...SP_HKL)
  const sos = SOSI.replace(/\.\.BESTANDNR 12\n\.\.TRESLAG 1\n\.\.BONITET 17\n\.\.HOGSTKLASSE 5\n\.\.ALDER 95\n\.\.VOLUM_DAA 32,5\n\.\.TILTAK "Sluttavvirkning"\n/,
    '..SP_BESTAND\n...SP_BESTNR 7\n..SP_BSKRIV\n...SP_HKL 22\n...SP_ALDER 9\n...SP_TREFREG 420\n...SP_TREEREG 80\n...SP_HBAR 2,5\n...SP_HLAUV 3,1\n..SP_AKLASS\n...SP_AGJBON 17\n...SP_ABONTRE 1\n');
  const b = lesSosi(new TextEncoder().encode(sos).buffer, 'auto', 2026).bestand[0];
  assert.equal(b.nr, '7'); assert.equal(b.hogstklasse, 2); assert.equal(b.tetthetsklasse, 'b'); assert.equal(b.bonitet, 17); assert.equal(b.treslag, 'G'); assert.equal(b.alder, 9);
  assert.deepEqual(b.ungskog, { treantallFor: 420, treantallEtter: 80, hoydeBar: 2.5, hoydeLauv: 3.1, kilde: 'import' });
  assert.equal(US.ungskogData(b).treantallEtter.forklaring, 'Fra importert skogbruksplan');
  assert.equal(TT.hkTekst(b), 'II b'); assert.equal(TT.sosiHkl(b), 22);
  assert.equal(TT.tetthet(b).kilde, 'registrert');
  // Motoren foreslår supplering i II b (registrert)
  assert.ok(motorTiltak({ bestand: [b] }, { iAar: 2026, balanser: false }).some((f) => f.type === 'suppleringsplanting'));
  // Beregnet for HK I–II fra treantall før regulering; ikke supplering når treantallet bare er fra SR16/takst
  const c = { id: 'c', nr: '8', treslag: 'G', bonitet: 17, alder: 6, hogstklasse: 2, areal: 3, tiltak: [], ungskog: { treantallFor: 70 } };
  assert.deepEqual([TT.tetthet(c).klasse, TT.tetthet(c).kilde, TT.tetthet(c).grunnlag], ['b', 'beregnet', 'ungskog']);
  assert.ok(motorTiltak({ bestand: [c] }, { iAar: 2026, balanser: false }).some((f) => f.type === 'suppleringsplanting'));
  const d = { ...c, ungskog: undefined, treantall: 70 };
  assert.equal(TT.tetthet(d).grunnlag, 'data');
  assert.ok(!motorTiltak({ bestand: [d] }, { iAar: 2026, balanser: false }).some((f) => f.type === 'suppleringsplanting'));
  assert.equal(TT.tetthet({ ...c, ungskog: { treantallFor: 200 } }).klasse, 'a');
  assert.equal(TT.tetthet({ ...c, ungskog: { treantallEtter: 40, treantallFor: 300 } }).klasse, 'a', 'før regulering avgjør');
  assert.match(TT.tetthet(c).forklaring, /70 trær\/daa før regulering \(registrert\) – minst 100 for G17.*per treslag/);
  // Barskog: bare bartrærne teller (lauv er ikke med)
  const lauvrik = { ...c, ungskog: { treslagFor: { G: 60, F: 0, L: 400 }, treantallFor: 460 } };
  assert.equal(TT.tetthet(lauvrik).klasse, 'b'); assert.match(TT.tetthet(lauvrik).forklaring, /Bare bartrær teller i barskog \(400 lauv\/daa/);
  assert.equal(TT.tetthet({ ...lauvrik, treslag: 'L', treslagAndel: { L: 0.8, G: 0.2 } }).klasse, 'a', 'lauvbestand: alle treslag teller');
  // HK I beregnes også (ikke lenger «rydding»): ikke plantet ennå → b, nok planter → a
  const hk1 = { id: 'h1', nr: '10', treslag: 'G', bonitet: 17, alder: 0, hogstklasse: 1, areal: 4, tiltak: [] };
  assert.deepEqual([TT.tetthet(hk1).klasse, TT.tetthet(hk1).kilde], ['b', 'beregnet']); assert.equal(TT.hkTekst(hk1), 'I b');
  assert.equal(TT.tetthet({ ...hk1, ungskog: { treantallFor: 180 } }).klasse, 'a');
  // HK III–V: ikke beregnet, men hint
  const e = { id: 'e', nr: '9', treslag: 'G', bonitet: 14, alder: 80, volumDaa: 9, hogstklasse: 4, areal: 5, tiltak: [] };
  const te = TT.tetthet(e); assert.equal(te.klasse, null); assert.match(te.hint, /kan tyde på mindre tilfredsstillende/);
  assert.equal(TT.hkTekst(e), 'IV');
  assert.equal(TT.tetthetNavn(1, 'b'), 'mindre tilfredsstillende tetthet');
});

test('Ungskog: treantallsmodell for alle stammer – SR16 (bare trær over 5 cm) er bare en nedre grense', () => {
  const sr = { id: 's', nr: '1-4', treslag: 'G', bonitet: 14, alder: 15, hogstklasse: 2, areal: 5, treantall: 92, tiltak: [], ekstra: { KILDE: 'Tidligere skogbruksplan (NIBIO) + SR16' } };
  assert.ok(US.fraSr16(sr)); assert.ok(!US.fraSr16({ ...sr, ekstra: {} }));
  const m = US.treantallModell(sr);
  assert.ok(m.verdi > 350 && m.verdi < 500, `${m.verdi}`); assert.ok(m.lauv > m.bar);
  const d = US.ungskogData(sr).treantallFor;
  assert.equal(d.kilde, 'beregnet'); assert.equal(d.verdi, m.verdi); assert.match(d.forklaring, /SR16 viser 92\/daa/);
  // Høyere bonitet gir mer lauv; høyere og eldre bestand gir selvtynning
  assert.ok(US.treantallModell({ ...sr, bonitet: 23 }).verdi > m.verdi);
  assert.ok(US.treantallModell({ ...sr, alder: 35 }).verdi < m.verdi);
  // Takst (ikke SR16) brukes som den er
  assert.equal(US.ungskogData({ ...sr, ekstra: {} }).treantallFor.verdi, 92);
  // SR16 høyere enn modellen: SR16 brukes
  assert.equal(US.ungskogData({ ...sr, treantall: 900 }).treantallFor.verdi, 900);
  // Hogstflate uten planting: ingen bartrær
  assert.match(US.treantallModell({ ...sr, alder: 0, hogstklasse: 1 }).forklaring, /ikke plantet/);
  // Tiltaksmotoren ser bestandet som tett og foreslår ungskogpleie; tetthetsklassen bruker modellen
  assert.ok(motorTiltak({ bestand: [sr] }, { iAar: 2026, balanser: false }).some((f) => f.type === 'ungskogpleie'));
  assert.deepEqual([TT.tetthet(sr).klasse, TT.tetthet(sr).grunnlag], ['a', 'modell']);
});

test('Hogstklasse I = ikke tilfredsstillende forynget (ikke alder), og glissen skog er ikke hogd', () => {
  const flate = { id: 'f', nr: '1', treslag: 'G', bonitet: 17, alder: 1, areal: 4, tiltak: [] };
  assert.equal(hogstklasseFor(flate), 1); assert.equal(foryngelse(flate), null);
  // Plantet: HK II samme dag, også med alder 0
  assert.equal(hogstklasseFor({ ...flate, alder: 0, tiltak: [{ type: 'planting', status: 'utfort', utfortDato: '2026-05-10' }] }), 2);
  // Hogd for 6 år siden og ikke forynget: fortsatt HK I selv om alderen sier II
  const hogd = { ...flate, alder: 6, tiltak: [{ type: 'sluttavvirkning', status: 'utfort', utfortDato: '2020-03-01' }] };
  assert.equal(hogstklasseFor(hogd), 1); assert.equal(foryngelse(hogd), 'ikke');
  // … men plantet etter hogst gir II
  assert.equal(hogstklasseFor({ ...hogd, tiltak: [...hogd.tiltak, { type: 'planting', status: 'utfort', utfortDato: '2021-05-01' }] }), 2);
  // Treantall mot minste plantetall (forskriften § 7): takst og målt ungskog
  assert.equal(minForyngelse('G', 17), 100); assert.equal(minForyngelse('G', 20), 150); assert.equal(minForyngelse('F', 8), 50);
  assert.equal(hogstklasseFor({ ...flate, treantall: 120 }), 2);
  assert.equal(hogstklasseFor({ ...flate, alder: 5, treantall: 60 }), 1);
  assert.equal(hogstklasseFor({ ...flate, alder: 5, ungskog: { treantallFor: 300 } }), 2);
  // Registrert hogstklasse og eldre skog påvirkes ikke
  assert.equal(hogstklasseFor({ ...flate, hogstklasse: 1, treantall: 500 }), 1);
  assert.equal(hogstklasseFor({ ...flate, alder: 70, treantall: 10 }), 4);
  // SR16 (over 5 cm): lite volum mot HK IV–V i gammel plan
  assert.equal(vurderLiteVolum({ treantall: 12, hoyde: 2.5, srAlder: 25 }), 'hogd');
  assert.equal(vurderLiteVolum({ treantall: 70, hoyde: 10, srAlder: 110 }), 'glissen');
  assert.equal(vurderLiteVolum({ treantall: 60, hoyde: 4.5, srAlder: 18 }), 'gjenvekst');
  const gml = { id: 'g', nr: '1-15', treslag: 'G', bonitet: 6, alder: 0, volumDaa: 2.8, treantall: 79, hoyde: 9.5, areal: 6, tiltak: [], ekstra: { KILDE: 'Tidligere skogbruksplan (NIBIO) + SR16', SR16_ALDER: 110 },
    merknad: 'Mulig hogd etter 2009: SR16 viser 2,8 m³/daa mot HK 4 i planen – kontroller; Overlapper MiS-nøkkelbiotop' };
  const ekte = { ...gml, id: 'h', nr: '2-2147', treantall: 7, hoyde: 1.9, merknad: 'Mulig hogd etter 2009: SR16 viser 0,7 m³/daa mot HK 5 i planen – kontroller' };
  assert.equal(rettFeilHogd([gml, ekte]), 1);
  assert.equal(gml.alder, 110); assert.match(gml.merknad, /^Glissen skog: SR16 viser 2,8 m³\/daa, men 79 trær\/daa over 5 cm og 9,5 m høyde – ikke hogd \(HK 4 i planen 2009\), kontroller; Overlapper MiS/);
  assert.ok(hogstklasseFor(gml) >= 4); assert.equal(ekte.alder, 0); assert.equal(hogstklasseFor(ekte), 1);
  assert.equal(rettFeilHogd([gml]), 0); // bare én gang
});

test('Ungskog på hogd flate (Nannestad 29/2, bestand 1-19): alder fra målt høyde, ungskogpleie anbefales, internrente', () => {
  const b = { id: 'x', nr: '1-19', treslag: 'G', bonitet: 11, alder: 0, volumDaa: 1, treantall: 20, hoyde: 1.1, areal: 48.5, tiltak: [], ekstra: { KILDE: 'Tidligere skogbruksplan (NIBIO) + SR16' },
    merknad: 'Mulig hogd etter 2013: SR16 viser 1,0 m³/daa mot HK 5 i planen – kontroller', ungskog: { treantallFor: 900, treantallEtter: 180, hoydeBar: 2 } };
  assert.ok(alderFraHoyde(2, 11) >= 9 && alderFraHoyde(2, 11) <= 14); assert.ok(alderFraHoyde(2, 20) < alderFraHoyde(2, 11));
  assert.equal(startT2(b).alder, alderFraHoyde(2, 11)); assert.equal(hogstklasseFor(b), 2);
  const f = motorTiltak({ bestand: [b] }, { iAar: 2026, balanser: false });
  assert.deepEqual(f.map((x) => x.type), ['ungskogpleie']); assert.equal(f[0].aar, 2026);
  const e = US.effektUngskogpleie(b, { iAar: 2026 });
  assert.ok(e.behov); assert.ok(e.internrente > 2 && e.internrente < 4, String(e.internrente));
  assert.equal(e.forutsetninger.lev >= 0, true);
  assert.match(effektHtml(e), /Ungskogpleie anbefales/);
  // Lønnsomheten øker med bonitet, og tilskudd gjør tiltaket lønnsomt
  assert.ok(US.effektUngskogpleie({ ...b, bonitet: 17 }, { iAar: 2026 }).gevinst > 500);
  assert.ok(US.effektUngskogpleie(b, { iAar: 2026, vInn: { ...STANDARD_VERDI, tilskuddUngskogpleie: 40 } }).gevinst > 0);
});

test('Delvis ungskogpleie: resten foreslås fullført, middelhøyde = snitt av registrert bar og lauv', () => {
  const b = { id: 'x', nr: '1-19', treslag: 'G', bonitet: 11, alder: 0, volumDaa: 1, treantall: 20, hoyde: 1.1, areal: 48.5, ekstra: { KILDE: 'Tidligere skogbruksplan (NIBIO) + SR16' },
    tiltak: [{ id: 'u', type: 'ungskogpleie', status: 'utfort', utfortDato: '2026-10-17', aar: 2026, arealDaa: 6.2 }], ungskog: { treantallFor: 900, treantallEtter: 180, hoydeBar: 2 } };
  const p = US.pleieDekning(b); assert.equal(p.daa, 6.2); assert.equal(p.rest, 42.3); assert.ok(!p.helt);
  assert.equal(US.ungskogData(b).pleid, null); assert.equal(US.ungskogData(b).delvis.rest, 42.3);
  const f = motorTiltak({ bestand: [b] }, { iAar: 2026, balanser: false });
  assert.equal(f.length, 1); assert.equal(f[0].type, 'ungskogpleie'); assert.equal(f[0].arealDaa, 42.3); assert.equal(f[0].aar, 2026); assert.match(f[0].kommentar, /Fullfør ungskogpleien på resterende 42,3 daa/);
  const e = US.effektFor(b, { iAar: 2026 });
  assert.equal(e.arealDaa, 42.3); assert.ok(e.delvis); assert.equal(e.alt.naa.navn, 'Fullfør resten nå');
  assert.match(effektHtml(e), /Fullfør ungskogpleien.*6,2 av 48,5 daa/); assert.ok(e.andre[0].tekst.includes('bare utført på 6,2 av 48,5 daa'));
  // Hele bestandet pleiet: ingen nye forslag
  const hel = { ...b, tiltak: [{ ...b.tiltak[0], arealDaa: 46 }] };
  assert.ok(US.pleieDekning(hel).helt); assert.ok(!motorTiltak({ bestand: [hel] }, { iAar: 2026, balanser: false }).some((x) => x.type === 'ungskogpleie'));
  // Middelhøyde: registrerte høyder (lauv beregnet når den ikke er målt), og bestandsdataene følger med
  const m = US.middelhoyde(b); assert.equal(m.kilde, 'registrert'); assert.ok(m.verdi > 2 && m.verdi < 2.6, String(m.verdi));
  US.settUngskog(b, 'hoydeLauv', '3'); assert.equal(US.middelhoyde(b).verdi, 2.5); assert.equal(b.hoyde, 2.5);
  assert.equal(US.middelhoyde({ ...b, ungskog: undefined }).verdi, 2.5); // bestandsdataene er oppdatert
});

test('Droneoppdrag: flylinjer over området, GSD/overlapp/flytid og DJI WPML-rute (KMZ)', () => {
  const S = lagDemo(2026); const b = S.bestand.find((x) => x.nr === '17');
  // GSD for Mavic 3 Enterprise: ca. 2,7 cm/px på 100 m, og høyden for 3 cm/px er ca. 113 m
  const k = DR.kamera('m3e', 100); assert.ok(Math.abs(k.gsd - 2.67) < 0.05, String(k.gsd)); assert.ok(Math.abs(DR.hoydeForGsd('m3e', 3) - 112.6) < 1);
  const p = DR.planlegg(b.geometri, { hoyde: 100, overlappFram: 80, overlappSide: 80 });
  assert.ok(Math.abs(p.linjeavstand - k.bredde * 0.2) < 0.01); assert.ok(Math.abs(p.bildeavstand - k.lengde * 0.2) < 0.01);
  assert.ok(Math.abs(p.arealDaa - b.areal) / b.areal < 0.02, `${p.arealDaa} ${b.areal}`);
  assert.ok(p.linjer.length >= 4 && p.bilder > 50 && p.flytid > 3 && p.flytid < 20 && p.batterier === 1, JSON.stringify([p.linjer.length, p.bilder, p.flytid]));
  // Linjene dekker hele området: antall linjer × linjeavstand ≥ bredden på tvers av flyretningen
  const a = ((90 - p.retning) * Math.PI) / 180; const ys = p.linjer.flat().map(([x, y]) => -x * Math.sin(a) + y * Math.cos(a));
  assert.ok(Math.max(...ys) - Math.min(...ys) + p.linjeavstand >= 0.9 * p.linjeavstand * p.linjer.length);
  assert.ok(p.intervall >= 1 - 1e-9 && p.fart <= 12);
  // Lavere høyde → flere linjer og bilder; fast retning brukes
  const lav = DR.planlegg(b.geometri, { hoyde: 60, retning: 0 }); assert.ok(lav.bilder > p.bilder); assert.equal(lav.retning, 0);
  assert.equal(DR.planlegg(b.geometri, { hoyde: 400 }).hoyde, 120);
  // Terreng
  assert.equal(DR.terrengVurdering([200, 205, 210], p).niva, 'ok'); assert.equal(DR.terrengVurdering([200, 260, 270], p).niva, 'fare');
  // KMZ: ZIP med wpmz/template.kml (mapping2d) og wpmz/waylines.wpml (fotografering per avstand)
  const z = DR.lagKmz(p, { naa: 1 }); const tekst = new TextDecoder().decode(z);
  assert.equal(z[0], 0x50); assert.equal(z[1], 0x4b); assert.ok(tekst.includes('wpmz/template.kml') && tekst.includes('wpmz/waylines.wpml'));
  const tpl = DR.lagTemplateKml(p, { naa: 1 }); const wl = DR.lagWaylinesWpml(p);
  assert.match(tpl, /<wpml:templateType>mapping2d<\/wpml:templateType>/); assert.match(tpl, /<wpml:orthoCameraOverlapH>80</); assert.match(tpl, /<wpml:droneEnumValue>77</); assert.match(tpl, /<wpml:payloadEnumValue>66</);
  assert.match(tpl, /<Polygon><outerBoundaryIs><LinearRing><coordinates>[\d.]+,[\d.]+,0 /);
  assert.equal((wl.match(/<Placemark>/g) || []).length, p.linjer.length * 2);
  assert.match(wl, new RegExp(`<wpml:actionTriggerType>multipleDistance</wpml:actionTriggerType><wpml:actionTriggerParam>${p.bildeavstand.toFixed(1).replace(/\.0$/, '')}<`));
  assert.match(wl, /<wpml:gimbalPitchRotateAngle>-90</);
  assert.match(DR.lagOmradeKml(p, 'Test & co'), /<name>Test &amp; co<\/name>/);
  assert.ok(DR.SJEKKLISTE.length >= 8);
});

test('Kontroller-overføring: kobling med kode, sending av KMZ, nedlasting og status', () => {
  let t = 1_000_000; const r = lagRelay({ naa: () => t });
  const k = r.registrer(); assert.match(k.id, /^[a-f0-9]{32}$/); assert.match(k.kode, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(r.kobl('FEIL12'), null);
  assert.deepEqual(r.kobl(`${k.kode.slice(0, 3)} ${k.kode.slice(3).toLowerCase()}`), { id: k.id }); // mellomrom og små bokstaver går fint
  assert.equal(r.kobl(k.kode), null); // bare én gang
  const k2 = r.registrer(k.id); assert.equal(k2.id, k.id); assert.equal(k2.telefoner, 1);
  t += KODE_GYLDIG_MS + 1; assert.equal(r.kobl(k2.kode), null); // utløpt
  const S = lagDemo(2026); const p = DR.planlegg(S.bestand[0].geometri, {});
  const kmz = Buffer.from(DR.lagKmz(p)).toString('base64');
  assert.equal(r.send(k.id, { navn: 'x', kmz: Buffer.from('ikke zip').toString('base64') }).status, 400);
  assert.equal(r.send('0'.repeat(32), { navn: 'x', kmz }).status, 404);
  const { oid } = r.send(k.id, { navn: 'Ortofoto bestand 1', info: { gsd: 2.7 }, kmz });
  let l = r.liste(k.id); assert.equal(l.length, 1); assert.equal(l[0].status, 'sendt'); assert.equal(l[0].info.gsd, 2.7); assert.equal(l[0].kmz, undefined);
  const f = r.hent(k.id, oid); assert.equal(f.data[0], 0x50); assert.equal(f.data.length, Buffer.from(kmz, 'base64').length);
  assert.equal(r.liste(k.id)[0].status, 'hentet');
  assert.ok(r.status(k.id, oid, 'flydd')); assert.ok(!r.status(k.id, oid, 'tull')); assert.equal(r.liste(k.id)[0].status, 'flydd');
  assert.ok(r.slett(k.id, oid)); assert.equal(r.liste(k.id).length, 0);
  assert.equal(r.liste('ugyldig'), null);
});

test('Virtuell skog: trær fra bestandsdataene (treslag, høyde, treantall, hogstklasse), fast tilfeldighet og terreng', () => {
  const S = lagDemo(2026);
  const ung = { id: 'u', nr: 'U', treslag: 'G', bonitet: 17, alder: 10, hogstklasse: 2, areal: 5, tiltak: [], ungskog: { treantallFor: 800, hoydeBar: 2.5, hoydeLauv: 3.5 } };
  const pu = SK.bestandTraer(ung);
  assert.equal(pu.hk, 2); const N = pu.arter.reduce((x, a) => x + a.N, 0); assert.ok(Math.abs(N - 800) < 1);
  assert.equal(pu.arter.find((a) => a.art === 'G').H, 2.5); assert.equal(pu.arter.find((a) => a.art === 'L').H, 3.5);
  assert.ok(pu.arter.find((a) => a.art === 'G').kroneStart <= 0.05); // krone ned til bakken i ungskog
  const gml = SK.bestandTraer({ id: 'g', nr: 'G', treslag: 'G', bonitet: 17, alder: 90, hogstklasse: 5, volumDaa: 35, treantall: 70, hoyde: 22, areal: 5, tiltak: [] });
  assert.ok(Math.abs(gml.arter.reduce((x, a) => x + a.N, 0) - 70) < 1); assert.equal(gml.arter[0].art, 'G'); assert.equal(gml.arter[0].H, 22); assert.ok(gml.arter[0].kroneStart >= 0.25 && gml.arter[0].kroneStart > pu.arter[0].kroneStart * 4);
  assert.ok(SK.bestandTraer({ id: 'f', nr: 'F', treslag: 'G', bonitet: 17, alder: 1, areal: 5, tiltak: [] }).arter.some((a) => a.N <= 5 && a.H > 10)); // hogstflate med livsløpstrær
  // Skogen rundt bestand 17: maks antall, trærne ligger i bestandene, og samme skog hver gang
  const b = S.bestand.find((x) => x.nr === '17'); const start = etikettPunkt(b.geometri);
  const a1 = SK.lagSkog(S, { start, maks: 8000 }); const a2 = SK.lagSkog(S, { start, maks: 8000 });
  assert.ok(a1.traer.length > 1000 && a1.traer.length <= 9600, String(a1.traer.length)); assert.ok(a1.radius < 250);
  assert.deepEqual(a1.traer.slice(0, 20), a2.traer.slice(0, 20));
  const mp = a1.bestand.find((x) => x.b.id === b.id).mp;
  assert.ok(a1.traer.filter((t) => t.bid === b.id).slice(0, 200).every((t) => SK.iPolygon(t.x, t.y, mp)));
  assert.ok(a1.traer.every((t) => Math.hypot(t.x, t.y) <= a1.radius + 1e-6));
  // Terreng: bilineær interpolasjon i rutenettet, laveste punkt = 0
  const h = SK.lagTerreng([100, 110, 120, 130], 50, 2); assert.equal(h(-50, -50), 0); assert.equal(h(0, 0), 15); assert.ok(Math.abs(h(50, 50) - 30) < 0.1);
  assert.equal(SK.terrengPunkter([600000, 6700000], 100, 10).length, 100);
});

test('Virtuell skog: bakkevegetasjon etter vegetasjonstypen', () => {
  const b = (x) => ({ id: 'v', nr: 'V', treslag: 'G', bonitet: 14, alder: 70, hogstklasse: 4, treantall: 100, areal: 5, tiltak: [], ...x });
  const blab = SV.vegProfil(b({ vegetasjon: { kode: '7b' } }));
  assert.equal(blab.kode, '7b'); assert.equal(blab.anslaatt, false);
  assert.ok(blab.elementer.find((e) => e.type === 'blabaer').tetthet >= 2);
  const lav = SV.vegProfil(b({ treslag: 'F', vegetasjon: { kode: '6a' } }));
  assert.ok(lav.elementer[0].type === 'lav' && lav.bakke[0] > 0.6); // lys bakke
  assert.ok(SV.vegProfil(b({ vegetasjon: { kode: '8b' } })).elementer.some((e) => e.type === 'torvmose'));
  assert.ok(SV.vegProfil(b({ vegetasjon: { kode: '5b' } })).elementer.some((e) => e.type === 'hoystaude'));
  // anslag uten vegetasjonstype
  assert.equal(SV.anslaattKode({ treslag: 'F', bonitet: 8 }), '6a'); assert.equal(SV.anslaattKode({ treslag: 'G', bonitet: 14 }), '7b'); assert.equal(SV.anslaattKode({ treslag: 'G', bonitet: 20 }), '7c');
  const ans = SV.vegProfil(b({})); assert.equal(ans.anslaatt, true); assert.equal(ans.kode, '7b');
  // lys: hogstflate mer gras, tett granskog mindre blåbær enn glissen
  const flate = SV.vegProfil(b({ alder: 1, hogstklasse: 1, treantall: 0, vegetasjon: { kode: '7b' } }));
  const tett = SV.vegProfil(b({ treantall: 200, vegetasjon: { kode: '7b' } }));
  const sum = (p, t) => p.elementer.filter((e) => e.type === t).reduce((s, e) => s + e.tetthet, 0);
  assert.ok(sum(flate, 'gras') > sum(blab, 'gras') * 3);
  assert.ok(sum(tett, 'blabaer') < sum(blab, 'blabaer'));
  // rute: fast, innenfor ruta og omtrent riktig tetthet
  const r1 = SV.vegRute(10, 20, 5, blab, 'v'); const r2 = SV.vegRute(10, 20, 5, blab, 'v');
  assert.deepEqual(r1, r2);
  assert.ok(r1.every((p) => p.x >= 10 && p.x <= 15 && p.y >= 20 && p.y <= 25 && p.h > 0));
  const forventet = blab.elementer.reduce((s, e) => s + e.tetthet, 0) * 25;
  assert.ok(Math.abs(r1.length - forventet) <= forventet * 0.1 + 3, `${r1.length} vs ${forventet}`);
  assert.notDeepEqual(SV.vegRute(15, 20, 5, blab, 'v').map((p) => p.x - 5), r1.map((p) => p.x));
});

test('Virtuell skog: omgivelser – bygninger, stier, veier, hindre og skog utenfor planen', async () => {
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  // Matrikkelen bygningspunkt (GML) og turrutebasen
  const byggXml = `<wfs:FeatureCollection><wfs:member><app:Bygning><app:bygningsnummer>1</app:bygningsnummer><app:bygningsstatus>TB</app:bygningsstatus><app:bygningstype>111</app:bygningstype><gml:Point><gml:pos>60.2 11.0</gml:pos></gml:Point></app:Bygning></wfs:member>
    <wfs:member><app:Bygning><app:bygningsnummer>2</app:bygningsnummer><app:bygningsstatus>RA</app:bygningsstatus><app:bygningstype>241</app:bygningstype><gml:Point><gml:pos>60.21 11.01</gml:pos></gml:Point></app:Bygning></wfs:member></wfs:FeatureCollection>`;
  const bygg = SO.parseBygninger(byggXml);
  assert.equal(bygg.length, 1); assert.deepEqual([bygg[0].lon, bygg[0].lat, bygg[0].type], [11, 60.2, 111]); // rammetillatelse (RA) er ikke bygd
  const ruter = SO.parseRuter('<wfs:member><app:Fotrute><app:ruteFølger>TR</app:ruteFølger><gml:posList>60.1 11.1 60.2 11.2</gml:posList></app:Fotrute></wfs:member>');
  assert.deepEqual(ruter[0], { linje: [[11.1, 60.1], [11.2, 60.2]], folger: 'TR', navn: null });
  const nv = SO.parseNvdbVeier([{ type: 'HOVED', topologinivå: 'Vegtrase', typeVeg: 'Enkel bilveg', geometri: { wkt: 'LINESTRING Z (100 200 5, 110 210 6)' }, vegsystemreferanse: { vegsystem: { vegkategori: 'F' } }, adresse: { navn: 'Testvegen' } }, { type: 'HOVED', topologinivå: 'Kjørebane', geometri: { wkt: 'LINESTRING (0 0, 1 1)' } }]);
  assert.equal(nv.length, 1); assert.deepEqual(nv[0].linje, [[100, 200], [110, 210]]); assert.equal(nv[0].navn, 'Testvegen');
  assert.equal(SO.veiProfil({ kat: 'F' }).flate, 'asfalt'); assert.equal(SO.veiProfil({ kat: 'P' }).flate, 'grus'); assert.equal(SO.veiProfil({ klasse: 7 }).flate, 'traktor');
  // Bygningsmal etter type, fast for samme nummer
  assert.equal(SO.byggMal(111, 'a').navn, 'Bolig'); assert.equal(SO.byggMal(241, 'a').navn, 'Driftsbygning (låve/fjøs)'); assert.equal(SO.byggMal(161, 'a').navn, 'Fritidsbolig');
  assert.deepEqual(SO.byggMal(111, 'x'), SO.byggMal(111, 'x')); assert.ok(SO.byggMal(241, 'x').l > SO.byggMal(181, 'x').l);
  // Hindre: vei, sti, bekk, bygning og innsjø
  const omg = { veier: [{ linje: [[-50, 0], [50, 0]], bredde: 4, flate: 'grus' }, { linje: [[0, 20], [0, 60]], bredde: 0.7, flate: 'sti' }], bekker: [{ linje: [[-50, -30], [50, -30]], bredde: 1.4 }], innsjoer: [{ mp: [[[[60, 60], [90, 60], [90, 90], [60, 90], [60, 60]]]] }], bygg: [{ x: 30, y: 30, rot: 0, mal: { l: 10, b: 8 } }] };
  const h = SO.lagHinder(omg);
  assert.equal(h(10, 1), 'vei'); assert.equal(h(10, 5), null); assert.equal(h(0.2, 40), 'sti'); assert.equal(h(0, -30.3), 'vann'); assert.equal(h(75, 75), 'vann'); assert.equal(h(30, 31), 'bygg'); assert.equal(h(-40, 40), null);
  assert.ok(SO.iBygning(omg, 33, 31)); assert.equal(SO.iBygning(omg, 36, 31), null);
  assert.equal(SO.avstandTilLinje(5, 3, [[0, 0], [10, 0]]), 3);
  const opp = SO.lagOppslag([{ id: 'a', mp: [[[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]] }]); assert.equal(opp(5, 5).id, 'a'); assert.equal(opp(15, 5), null);
  // Skog utenfor planen fra AR5, og at planens bestand går foran
  const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([x, y]));
  const plan = { id: 'p', nr: '1', treslag: 'G', bonitet: 14, alder: 70, hogstklasse: 4, treantall: 100, hoyde: 18, areal: 10, tiltak: [], geometri: { type: 'Polygon', coordinates: [ring(600000, 6700000, 600100, 6700100)] } };
  const nabo = SO.naboBestand({ ar5: [{ id: 9, kategori: 'produktiv', treslag: 'L', bonitet: 14, beskrivelse: 'Skog', geometri: { type: 'Polygon', coordinates: [ring(599900, 6699900, 600200, 6700200)] } }, { id: 8, kategori: 'jordbruk', geometri: { type: 'Polygon', coordinates: [ring(0, 0, 1, 1)] } }] });
  assert.equal(nabo.length, 1); assert.ok(nabo[0].nabo && nabo[0].treslag === 'L');
  const start = tilGeoPunkt([600050, 6700050]);
  const skog = SK.lagSkog({ bestand: [plan, ...nabo] }, { start, radius: 140, fri: (x, y) => Math.abs(y) > 3 });
  const iPlan = (t) => Math.abs(t.x) < 50 && Math.abs(t.y) < 50;
  assert.ok(skog.traer.filter((t) => t.bid === 'ar5-9').every((t) => !iPlan(t))); // nabotrær bare utenfor planen
  assert.ok(skog.traer.some((t) => t.bid === 'ar5-9') && skog.traer.some((t) => t.bid === 'p'));
  assert.ok(skog.traer.every((t) => Math.abs(t.y) > 3)); // ingen trær der fri() sier nei (vei)
  assert.equal(SV.markProfil('jordbruk').beskrivelse, 'eng og beite'); assert.equal(SV.markProfil('produktiv'), null);
  // Henting: hver kilde kan feile alene
  const svar = (u) => (u.includes('bygningspunkt') ? byggXml : u.includes('turogfriluft') ? '' : u.includes('Elvenett') ? JSON.stringify({ features: [{ geometry: { type: 'LineString', coordinates: [[10.0, 60.0], [10.001, 60.0]] }, properties: { elvenavn: null } }] }) : u.includes('Innsjo') ? JSON.stringify({ features: [] }) : null);
  const hent = async (u) => { const t = svar(u); if (t == null) { const f = new Error('nede'); f.status = 503; throw f; } return { ok: true, text: async () => t, json: async () => JSON.parse(t) }; };
  const senter = [586000, 6655000];
  const o = await SO.hentOmgivelser(senter, 200, { hent, maksTid: 3000, S: { eiendom: { grense: { type: 'Polygon', coordinates: [ring(585900, 6654900, 586100, 6655100)] } } } });
  assert.equal(o.status.veier, 'feil'); assert.equal(o.status.markslag, 'feil'); assert.equal(o.status.bygninger, 1);
  assert.equal(o.grense.length, 1); assert.ok(Math.abs(o.grense[0][0][0] + 100) < 0.5);
  assert.ok(SO.terrengOppløsning(250) > 10 && SO.terrengOppløsning(250) <= 41);
});

test('Virtuell skog: framtidsskog i ungskog – hogstmoden med og uten ungskogpleie', () => {
  const ung = { id: 'u', nr: 'U', treslag: 'G', bonitet: 17, alder: 12, hogstklasse: 2, areal: 4, tiltak: [], ungskog: { treantallFor: 600, hoydeBar: 3, hoydeLauv: 4 } };
  const med = SK.framtidsskog(ung, 'pleid', { iAar: 2026 }); const uten = SK.framtidsskog(ung, 'upleid', { iAar: 2026 });
  const N = (f) => f.arter.reduce((s, a) => s + a.N, 0); const lauv = (f) => f.arter.filter((a) => a.art === 'L').reduce((s, a) => s + a.N, 0) / N(f);
  assert.equal(med.hk, 5); assert.ok(med.hogstAar < uten.hogstAar); // hogst senere uten pleie
  assert.ok(med.volum > uten.volum && med.nv > uten.nv);
  assert.ok(N(med) < N(uten)); assert.ok(lauv(med) <= 0.2 && lauv(uten) > lauv(med));
  assert.ok(med.arter[0].tykkelse > 1 && uten.arter[0].tykkelse < 1); // grove mot tynne trær
  assert.ok(med.arter[0].kroneStart < uten.arter[0].kroneStart && med.arter[0].kroneBredde > uten.arter[0].kroneBredde);
  assert.ok(med.hoyde > 15 && med.hoyde < 30);
  // lagSkog med overstyring bytter bare trærne i det ene bestandet
  const b2 = { id: 'n', nr: 'N', treslag: 'G', bonitet: 14, alder: 70, hogstklasse: 4, treantall: 100, hoyde: 18, areal: 4, tiltak: [] };
  const geo = (x0) => ({ type: 'Polygon', coordinates: [[[x0, 0], [x0 + 100, 0], [x0 + 100, 100], [x0, 100], [x0, 0]].map(([x, y]) => SK.terrengPunkter([600000 + x + 50, 6700000 + y + 50], 50, 2)[0])] });
  const S2 = { bestand: [{ ...ung, geometri: geo(0) }, { ...b2, geometri: geo(100) }] };
  const start = SK.terrengPunkter([600150, 6700100], 50, 2)[0];
  const idag = SK.lagSkog(S2, { start, radius: 200 }); const fram = SK.lagSkog(S2, { start, radius: 200, overstyr: { u: med } });
  const hU = (x) => x.traer.filter((t) => t.bid === 'u'); const snitt = (l) => l.reduce((s, t) => s + t.h, 0) / l.length;
  assert.ok(snitt(hU(fram)) > snitt(hU(idag)) * 3); // hogstmoden mot ungskog
  assert.equal(fram.traer.filter((t) => t.bid === 'n').length, idag.traer.filter((t) => t.bid === 'n').length);
  assert.equal(fram.bestand.find((x) => x.b.id === 'u').hk, 5);
});

test('Virtuell skog: arbeidsinstruks for ungskogpleie – merket før og rett etter', async () => {
  const ung = { id: 'u', nr: '5', treslag: 'G', bonitet: 14, alder: 10, hogstklasse: 2, areal: 11.87, tiltak: [{ id: 't', type: 'ungskogpleie', aar: 2027, status: 'planlagt' }], ungskog: { treantallFor: 300, hoydeBar: 3, hoydeLauv: 3.5 } };
  const N = (f, filt = () => true) => f.arter.filter(filt).reduce((s, a) => s + a.N, 0);
  const m = SK.ungskogpleieVisning(ung, 'merket', { iAar: 2026 }); const e = SK.ungskogpleieVisning(ung, 'etter', { iAar: 2026 });
  assert.equal(m.hk, 2); assert.equal(m.treantallFor, 300); assert.equal(m.startAar, 2027); assert.ok(m.kostDaa > 0);
  // Merket: alle trærne i dag er med (trær + kratt), og det som beholdes er målet.
  assert.ok(Math.abs(N(m, (a) => a.merke !== 'fjern' || a.H > 1.5) + N(m, (a) => a.merke === 'fjern' && a.H <= 1.5) - (300 + m.kratt)) < 1);
  assert.ok(Math.abs(N(m, (a) => a.merke !== 'fjern') - m.treantall) < 1);
  assert.ok(m.arter.some((a) => a.art === 'R' && a.merke === 'ros') && m.arter.some((a) => a.art === 'L' && a.merke === 'fjern'));
  // Etter: målet står igjen med jevn avstand, ROS-trær beholdt, stubber etter det som er fjernet.
  assert.ok(Math.abs(N(e, (a) => a.art !== 'S') - e.treantall) < 1 && e.treantall < 300);
  assert.ok(e.arter.filter((a) => a.art === 'G').every((a) => a.jevn));
  assert.equal(N(e, (a) => a.art === 'R'), SK.ROS_PER_DAA);
  assert.ok(N(e, (a) => a.art === 'S') > 50 && e.arter.find((a) => a.art === 'S').H < 0.3);
  assert.ok(e.avstand > 2 && e.avstand < 3.2);
  // I scenen: merkingen følger trærne, og jevn avstand gir jevnere nærmeste nabo enn ungskogen i dag.
  const geo = { type: 'Polygon', coordinates: [[[0, 0], [60, 0], [60, 60], [0, 60], [0, 0]].map(([x, y]) => SK.terrengPunkter([600000 + x + 50, 6700000 + y + 50], 50, 2)[0])] };
  const S2 = { bestand: [{ ...ung, geometri: geo }] }; const start = SK.terrengPunkter([600080, 6700080], 50, 2)[0];
  const sm = SK.lagSkog(S2, { start, radius: 100, overstyr: { u: m } });
  assert.ok(sm.traer.some((t) => t.merke === 'fjern') && sm.traer.some((t) => t.merke === 'behold') && sm.traer.some((t) => t.merke === 'ros'));
  const se = SK.lagSkog(S2, { start, radius: 100, overstyr: { u: e } });
  const gran = se.traer.filter((t) => t.art === 'G'); const naer = gran.slice(0, 150).map((t) => Math.min(...gran.filter((u) => u !== t).map((u) => Math.hypot(u.x - t.x, u.y - t.y))));
  assert.ok(Math.min(...naer) > e.avstand * 0.45, `${Math.min(...naer)}`);
  const { MERKE_FARGE } = await import('../js/skog3d-traer.js');
  assert.ok(MERKE_FARGE.fjern[0] > 1 && MERKE_FARGE.fjern[1] < 1 && MERKE_FARGE.behold[1] > 1);
});

test('Maskindata: ZIP, Shapefile, ISOXML og TLG – eksport til traktoren', async () => {
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  const o = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o[0] + x, o[1] + y]));
  // ZIP: lagret og deflate (som Operations Center), også mapper.
  const z = MD.lagZip([{ navn: 'Rx/a.txt', data: 'hei æøå' }, { navn: 'b.bin', data: new Uint8Array([1, 2, 3]) }]);
  const lest = await MD.lesZip(z); assert.deepEqual(lest.map((f) => f.navn), ['Rx/a.txt', 'b.bin']); assert.equal(new TextDecoder().decode(lest[0].data), 'hei æøå');
  assert.equal(MD.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const raw = zlib.deflateRawSync(Buffer.from('komprimert '.repeat(50)));
  const zd = MD.lagZip([{ navn: 'x.txt', data: new Uint8Array(raw) }]); const dv = new DataView(zd.buffer); dv.setUint16(8, 8, true); // metode 8 i lokalt hode
  const cOff = dv.getUint32(zd.length - 6, true); dv.setUint16(cOff + 10, 8, true); dv.setUint32(cOff + 24, 550, true);
  assert.equal(new TextDecoder().decode((await MD.lesZip(zd))[0].data), 'komprimert '.repeat(50));
  // Shapefile: polygon med hull tur–retur, med attributter (æøå i latin1).
  const poly = { type: 'Polygon', coordinates: [ring(0, 0, 200, 100), [...ring(50, 25, 100, 75)].reverse()] };
  const sf = MD.lagShapefile([{ geometri: poly, egenskaper: { FIELD: 'Skifte 1 Nordre jorde', RATE_KGHA: 400 } }], [{ navn: 'FIELD', type: 'C', lengde: 40 }, { navn: 'RATE_KGHA', type: 'N', lengde: 10, des: 0 }]);
  const tilbake = MD.lesShapefile(sf.shp, sf.dbf, sf.prj);
  assert.equal(tilbake.length, 1); assert.equal(tilbake[0].geometri.type, 'Polygon'); assert.equal(tilbake[0].geometri.coordinates.length, 2);
  assert.equal(tilbake[0].egenskaper.FIELD, 'Skifte 1 Nordre jorde'); assert.equal(tilbake[0].egenskaper.RATE_KGHA, 400);
  assert.ok(Math.abs(arealM2(tilbake[0].geometri) - (20000 - 2500)) < 200, `${arealM2(tilbake[0].geometri)}`);
  assert.equal(sf.shx.length, 108); assert.ok(sf.prj.includes('WGS_1984'));
  // UTM-shapefil (EUREF89 UTM 32) leses om til lon/lat.
  const pkt = MD.lagShapefile([{ geometri: { type: 'Point', coordinates: [597000, 6650000] }, egenskaper: { V: 1 } }], [{ navn: 'V', type: 'N', lengde: 3 }], 'punkt');
  const [lon, lat] = MD.lesShapefile(pkt.shp, pkt.dbf, 'PROJCS["ETRS89 / UTM zone 32N"]')[0].geometri.coordinates; assert.ok(lon > 10.6 && lon < 10.8 && lat > 59.9 && lat < 60.1, `${lon} ${lat}`);
  // AB-linje langs den lange siden (øst–vest → retning ca. 90°), forlenget over skiftet.
  const ab = MD.abLinje({ type: 'Polygon', coordinates: [ring(0, 0, 300, 80)] }); assert.ok(Math.abs(ab.retning - 90) <= 1 && Math.abs(ab.lengde - 300) < 2, JSON.stringify(ab));
  // Skifteplan med planlagt gjødsling og avlingskart fra i fjor → variabelt gjødselkart (Rx) og ISOXML.
  const sk = { id: 's1', nr: '1', navn: 'Nordre', geometri: { type: 'Polygon', coordinates: [ring(0, 0, 200, 100)] }, areal: 20, vekster: { 2026: { kultur: 'bygg', avling: 500 } }, jordprove: {}, gjodsling: [{ id: 'g1', aar: 2026, type: 'mineral', produkt: 'f22310', mengde: 50, dato: '2026-05-05', status: 'planlagt' }] };
  sk.avlingskart = { 2025: { rute: 20, ruter: [...Array(50)].map((_, i) => [o[0] + (i % 10) * 20, o[1] + Math.floor(i / 10) * 20, i % 10 < 3 ? 380 : i % 10 > 6 ? 620 : 500]) } };
  const S = { eiendom: { navn: 'Testgard', eier: 'Ola' }, skifteplan: { aar: 2026, skifter: [sk], sproyting: [] } };
  const valg = MD.planlagteGjodslinger(S.skifteplan, 2026); assert.equal(valg.length, 1); assert.equal(valg[0].skifter.length, 1);
  const r = MD.resept(sk, 2026, sk.gjodsling[0]);
  assert.ok(r.variabel && r.soner.length === 3, JSON.stringify(r.soner.map((x) => x.mengde)));
  const lav = r.soner.find((x) => x.id === 'lav'); const hoy = r.soner.find((x) => x.id === 'hoy');
  assert.ok(lav.mengde < 50 && hoy.mengde > 50 && lav.mengde >= 37.5 && hoy.mengde <= 62.5, `${lav.mengde} ${hoy.mengde}`);
  const pk = MD.eksportPakke(S, 2026, { valg: valg[0], versjon: 'test' });
  const navn = pk.filer.map((f) => f.navn);
  for (const n of ['SkogIQ/Testgard_skifter.shp', 'SkogIQ/Testgard_AB_linjer.shp', 'TASKDATA/TASKDATA.XML', 'LES_MEG.txt']) assert.ok(navn.includes(n), `${n} i ${navn}`);
  assert.ok(navn.some((n) => /^Rx\/.*\.shp$/.test(n)) && navn.some((n) => /^Rx\/.*\.dbf$/.test(n)) && navn.some((n) => /^Rx\/.*\.prj$/.test(n)));
  const rx = pk.filer.find((f) => /^Rx\/.*\.shp$/.test(f.navn)); const rxDbf = pk.filer.find((f) => /^Rx\/.*\.dbf$/.test(f.navn));
  const rxObj = MD.lesShapefile(rx.data, rxDbf.data); assert.equal(rxObj.length, 50); assert.ok(rxObj.every((x) => x.egenskaper.RATE_KGHA === x.egenskaper.RATE_DAA * 10));
  const xml = pk.filer.find((f) => f.navn === 'TASKDATA/TASKDATA.XML').data;
  for (const t of ['<ISO11783_TaskData VersionMajor="4"', '<PFD A="PFD1"', '<PLN A="1"', '<LSG A="1">', '<GPN A="GPN1"', '<PNT A="6"', '<TSK A="TSK1"', '<TZN A="1"', '<PDV A="0006"', '<PDT A="PDT1" B="Fullgjødsel 22-3-10"/>']) assert.ok(xml.includes(t), t);
  assert.ok(xml.includes(`B="${hoy.mengde * 1000}"`)); // kg/daa → mg/m²
  const zip = MD.lagZip(pk.filer); assert.equal((await MD.lesZip(zip)).length, pk.filer.length);
  // TLG (ISOXML-tidslogg): posisjon og utført mengde (DDI 7, mg/m²).
  const tlgXml = '<TIM A="" D="4"><PTN A="" B="" D=""/><DLV A="0007" B="" C="DET-1"/></TIM>';
  const rec = (ms, lat0, lon0, v) => { const b = new DataView(new ArrayBuffer(6 + 9 + 1 + 5)); b.setUint32(0, ms, true); b.setUint16(4, 16567, true); b.setInt32(6, Math.round(lat0 * 1e7), true); b.setInt32(10, Math.round(lon0 * 1e7), true); b.setUint8(14, 4); b.setUint8(15, 1); b.setUint8(16, 0); b.setInt32(17, v, true); return new Uint8Array(b.buffer); };
  const [la0, lo0] = [...tilGeoPunkt([o[0] + 50, o[1] + 50])].reverse();
  const bin = new Uint8Array([...rec(36000000, la0, lo0, 45000), ...rec(36001000, la0 + 0.0001, lo0, 47000)]);
  const t = MD.lesTlg(tlgXml, bin); assert.equal(t.length, 2); assert.equal(t[0].verdier[7], 45000); assert.ok(Math.abs(t[0].lat - la0) < 1e-6);
  assert.equal(t[0].tid.slice(0, 10), '2025-05-11');
});

test('Maskindata: import fra Operations Center og ISOXML til gjødseljournal, sprøytejournal, avling, KSL og økonomi', async () => {
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  const o = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o[0] + x, o[1] + y]));
  const sk1 = { id: 's1', nr: '1', geometri: { type: 'Polygon', coordinates: [ring(0, 0, 200, 100)] }, areal: 20, vekster: { 2026: { kultur: 'bygg', avling: 500 } }, jordprove: {}, gjodsling: [{ id: 'g1', aar: 2026, type: 'mineral', produkt: 'f22310', mengde: 50, dato: '2026-05-05', status: 'planlagt' }] };
  const sk2 = { id: 's2', nr: '2', geometri: { type: 'Polygon', coordinates: [ring(300, 0, 400, 100)] }, areal: 10, vekster: { 2026: { kultur: 'bygg' } }, jordprove: {}, gjodsling: [] };
  const S = { eiendom: { navn: 'Testgard' }, skifteplan: { aar: 2026, skifter: [sk1, sk2], sproyting: [], ipv: {} } };
  // Utført gjødsling fra Operations Center: punkter med AppliedRate i kg/ha og produktnavn.
  const pts = []; for (let x = 5; x < 400; x += 10) for (let y = 5; y < 100; y += 10) if (x < 200 || x > 300) pts.push({ geometri: { type: 'Point', coordinates: tilGeoPunkt([o[0] + x, o[1] + y]) }, egenskaper: { AppliedRate: x < 200 ? 520 : 400, Product: 'YaraMila 22-3-10', IsoTime: '2026-05-06T09:12:00Z' } });
  const sf = MD.lagShapefile(pts, [{ navn: 'AppliedRate', type: 'N', lengde: 8, des: 1 }, { navn: 'Product', type: 'C', lengde: 30 }, { navn: 'IsoTime', type: 'C', lengde: 24 }], 'punkt');
  const zip = MD.lagZip([{ navn: 'Testgard_application/doc.shp', data: sf.shp }, { navn: 'Testgard_application/doc.dbf', data: sf.dbf }, { navn: 'Testgard_application/doc.prj', data: sf.prj }]);
  const [op] = await MD.lesMaskinfiler([{ navn: 'export.zip', data: zip }]);
  assert.equal(op.type, 'gjodsling'); assert.equal(op.enhet, 'kg/ha'); assert.equal(op.dato, '2026-05-06'); assert.equal(op.produkt, 'YaraMila 22-3-10');
  const f = MD.forslag(S, op); assert.equal(f.endringer.length, 2); assert.equal(f.endringer[0].snitt, 52); assert.equal(f.endringer[0].planlagt, 'g1'); assert.ok(f.endringer[0].dekning > 0.95);
  const b = MD.brukImport(S, op); assert.equal(b.antall, 2);
  assert.equal(sk1.gjodsling[0].status, 'utfort'); assert.equal(sk1.gjodsling[0].mengde, 52); assert.equal(sk1.gjodsling[0].planlagtMengde, 50); assert.equal(sk1.gjodsling[0].dato, '2026-05-06');
  assert.equal(sk2.gjodsling.length, 1); assert.equal(sk2.gjodsling[0].produkt, 'f22310'); assert.equal(sk2.gjodsling[0].mengde, 40);
  assert.equal(MD.brukImport(S, op).antall, 0, 'samme fil leses ikke inn to ganger');
  // KSL 1.2.3 (gjødseljournal) er nå dokumentert fra maskindataene.
  const bevis = KSL.appBevis(S, '1.2.3', 2026); assert.equal(bevis.status, 'ok'); assert.ok(/maskin/i.test(bevis.tekst), bevis.tekst);
  // Sprøyting (l/ha) → sprøytejournalen med dose i ml/daa, mangler skadegjører (kontrollen varsler).
  const spPts = pts.filter((p, i) => i % 2).map((p) => ({ ...p, egenskaper: { AppliedRate: 2.5, Product: 'Roundup Flex', IsoTime: '2026-06-10T07:00:00Z' } }));
  const spf = MD.lagShapefile(spPts, [{ navn: 'AppliedRate', type: 'N', lengde: 8, des: 2 }, { navn: 'Product', type: 'C', lengde: 30 }, { navn: 'IsoTime', type: 'C', lengde: 24 }], 'punkt');
  const [sp] = await MD.lesMaskinfiler([{ navn: 'sp.shp', data: spf.shp }, { navn: 'sp.dbf', data: spf.dbf }]);
  assert.equal(sp.type, 'sproyting'); MD.brukImport(S, sp);
  const j = S.skifteplan.sproyting[0]; assert.equal(j.preparat, 'Roundup Flex'); assert.equal(j.dose, '250'); assert.equal(j.enhet, 'ml/daa'); assert.deepEqual(j.skifter, ['s1', 's2']);
  assert.equal(KSL.appBevis(S, '1.5.4', 2026).status, 'delvis');
  // Avling (t/ha) → avling per skifte og avlingskart i 20 m-ruter; neste års gjødselkart blir variabelt.
  const hPts = pts.filter((p) => p.egenskaper.AppliedRate === 520).map((p, i) => ({ ...p, egenskaper: { Yld_Mass_D: i % 10 < 3 ? 4.2 : 6.0, Moisture: 16, IsoTime: '2026-08-28T15:00:00Z' } }));
  const hf = MD.lagShapefile(hPts, [{ navn: 'Yld_Mass_D', type: 'N', lengde: 8, des: 2 }, { navn: 'Moisture', type: 'N', lengde: 6, des: 1 }, { navn: 'IsoTime', type: 'C', lengde: 24 }], 'punkt');
  const [h] = await MD.lesMaskinfiler([{ navn: 'h.zip', data: MD.lagZip([{ navn: 'yield.shp', data: hf.shp }, { navn: 'yield.dbf', data: hf.dbf }]) }]);
  assert.equal(h.type, 'hosting'); assert.equal(h.enhet, 't/ha'); MD.brukImport(S, h);
  assert.ok(sk1.vekster[2026].avlingRegistrert > 450 && sk1.vekster[2026].avlingRegistrert < 600, String(sk1.vekster[2026].avlingRegistrert));
  assert.ok(sk1.avlingskart[2026].ruter.length >= 40);
  sk1.vekster[2027] = { kultur: 'bygg', avling: 500 }; sk1.gjodsling.push({ id: 'g2', aar: 2027, type: 'mineral', produkt: 'f22310', mengde: 50, dato: '2027-05-05', status: 'planlagt' });
  assert.ok(MD.resept(sk1, 2027, sk1.gjodsling.at(-1)).variabel);
  // ISOXML-oppgave med tidslogg (DDI 7) leses også.
  const tlgXml = '<TIM A="" D="4"><PTN A="" B=""/><DLV A="0007" B="" C="DET-1"/></TIM>';
  const recs = []; for (let x = 310; x < 400; x += 15) for (let y = 10; y < 100; y += 15) { const [lo, la] = tilGeoPunkt([o[0] + x, o[1] + y]); const d = new DataView(new ArrayBuffer(6 + 8 + 1 + 5)); d.setUint32(0, 40000000, true); d.setUint16(4, Math.round((Date.UTC(2026, 3, 20) - Date.UTC(1980, 0, 1)) / 86400000), true); d.setInt32(6, Math.round(la * 1e7), true); d.setInt32(10, Math.round(lo * 1e7), true); d.setUint8(14, 1); d.setUint8(15, 0); d.setInt32(16, 30000, true); recs.push(...new Uint8Array(d.buffer)); }
  const task = '<ISO11783_TaskData><PDT A="PDT1" B="Kalkammonsalpeter 27-0-0"/><PFD A="PFD1" C="Skifte 2"/><TSK A="TSK1" B="KAS" E="PFD1"><TLG A="TLG00001"/></TSK></ISO11783_TaskData>';
  const iso = await MD.lesMaskinfiler([{ navn: 'TASKDATA/TASKDATA.XML', data: new TextEncoder().encode(task) }, { navn: 'TASKDATA/TLG00001.XML', data: new TextEncoder().encode(tlgXml) }, { navn: 'TASKDATA/TLG00001.BIN', data: new Uint8Array(recs) }]);
  assert.equal(iso.length, 1); assert.equal(iso[0].type, 'gjodsling'); assert.equal(iso[0].enhet, 'kg/daa'); assert.equal(iso[0].dato, '2026-04-20');
  const fi = MD.forslag(S, iso[0]); assert.equal(fi.endringer.length, 1); assert.equal(fi.endringer[0].snitt, 30);
  MD.brukImport(S, iso[0]); assert.equal(sk2.gjodsling.at(-1).produkt, 'kas');
  // Økonomi: avvik fra plan (+2 kg/daa × 20 daa), avling mot forventet, journalføringer.
  const ok = MD.presisjonsOkonomi(S, 2026);
  assert.equal(ok.avvik[0].kg, 40); assert.equal(ok.avvik[0].kr, 300); assert.ok(ok.avling.length === 1 && ok.journal >= 5);
  const ok27 = MD.presisjonsOkonomi(S, 2027); assert.equal(ok27.vra.length, 1); assert.ok(ok27.vra[0].flyttetKg > 0);
  // Produktnavn → gjødseltype
  assert.equal(MD.produktFraNavn('OPTI-KAS 27-0-0').produkt, 'kas'); assert.deepEqual(MD.produktFraNavn('Yara 20-4-11').innhold, { navn: 'Yara 20-4-11', N: 20, P: 4, K: 11 });
  assert.equal(MD.tilDato('5/14/2026 10:00'), '2026-05-14'); assert.equal(MD.tilDato('14.05.2026'), '2026-05-14');
});

test('John Deere Operations Center: innlogging, fornyet token, filer og operasjoner via serveren', async () => {
  const { lagJdRelay, jdApi } = await import('../jd-relay.js');
  let tid = 1_000_000; const kall = [];
  const WK = 'https://signin.example/.well-known';
  const svar = (status, kropp, hoder = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: (k) => hoder[k.toLowerCase()] ?? null }, json: async () => kropp, arrayBuffer: async () => (kropp instanceof Uint8Array ? kropp.buffer : new ArrayBuffer(0)) });
  let tokenNr = 0; let tilgang = false;
  const hent = async (url, o = {}) => {
    kall.push({ url, metode: o.method || 'GET', auth: o.headers?.Authorization, accept: o.headers?.Accept, body: o.body });
    if (url === WK) return svar(200, { authorization_endpoint: 'https://signin.example/authorize', token_endpoint: 'https://signin.example/token' });
    if (url === 'https://signin.example/token') { const p = new URLSearchParams(o.body); assert.ok(o.headers.Authorization.startsWith('Basic ')); tokenNr++; return svar(200, { access_token: `A${tokenNr}`, refresh_token: p.get('grant_type') === 'refresh_token' ? 'R2' : 'R1', expires_in: 3600 }); }
    assert.ok(url.startsWith('https://sandboxapi.deere.com/platform/'), url);
    const sti = url.slice('https://sandboxapi.deere.com/platform'.length);
    if (sti === '/organizations') return svar(200, { values: [{ id: 123, name: 'Testgard', links: tilgang ? [] : [{ rel: 'connections', uri: 'https://connections.deere.com/connections/abc/select-organizations' }] }] });
    if (sti === '/organizations/123/fields') return svar(200, { values: [{ id: 'f1', name: 'Skifte 1' }], links: [{ rel: 'nextPage', uri: 'https://sandboxapi.deere.com/platform/organizations/123/fields?page=2' }] });
    if (sti === '/organizations/123/fields?page=2') return svar(200, { values: [{ id: 'f2', name: 'Skifte 2' }], links: [] });
    if (sti.startsWith('/organizations/123/fields/f1/fieldOperations?')) { assert.ok(sti.includes('startDate=2026-01-01')); return svar(200, { values: [{ id: 'op1', fieldOperationType: 'application', startDate: '2026-05-06T08:00:00Z', products: [{ name: 'YaraMila 22-3-10' }] }] }); }
    if (sti === '/fieldOps/op1') { assert.equal(o.headers.Accept, 'application/zip'); assert.equal(o.headers['Accept-UOM-System'], 'METRIC'); return svar(200, new Uint8Array([0x50, 0x4b, 3, 4])); }
    if (sti === '/fieldOps/op2') return svar(202, {});
    if (sti === '/organizations/123/files' && o.method === 'POST') { assert.deepEqual(JSON.parse(o.body), { name: 'SkogIQ.zip' }); return svar(201, {}, { location: 'https://sandboxapi.deere.com/platform/files/F9' }); }
    if (sti === '/files/F9' && o.method === 'PUT') { assert.equal(o.headers['Content-Type'], 'application/zip'); return svar(204, {}); }
    return svar(404, {});
  };
  const relay = lagJdRelay({ klientId: 'id', hemmelighet: 'hemmelig', tilbakeUrl: 'https://skogiq.example/api/jd/callback', wellKnown: WK, hent, naa: () => tid });
  const n = 'a'.repeat(32);
  assert.deepEqual(relay.status(n), { konfigurert: true, tilkoblet: false, miljo: 'sandkasse' });
  assert.equal(lagJdRelay({}).status(n).konfigurert, false);
  const url = new URL(await relay.startInnlogging(n, 'https://trond-web.github.io/trond-repos/skogbruksplan/?full'));
  assert.equal(url.origin + url.pathname, 'https://signin.example/authorize'); assert.equal(url.searchParams.get('client_id'), 'id'); assert.ok(url.searchParams.get('scope').includes('offline_access'));
  assert.ok(!url.toString().includes('hemmelig'));
  const state = url.searchParams.get('state');
  // Første gang mangler appen tilgang til organisasjonen → Deeres connections-side, deretter tilbake til appen.
  const videre = await relay.callback('KODE', state);
  assert.ok(videre.startsWith('https://connections.deere.com/') && decodeURIComponent(videre).includes('skogbruksplan/?full&jd=tilkoblet'), videre);
  await assert.rejects(relay.callback('KODE', state)); // state kan bare brukes én gang
  assert.equal(relay.status(n).tilkoblet, true);
  tilgang = true;
  assert.deepEqual(await relay.organisasjoner(n), [{ id: '123', navn: 'Testgard', tilgang: true }]);
  assert.deepEqual((await relay.skifter(n, '123')).map((f) => f.id), ['f1', 'f2']); // to sider
  const ops = await relay.operasjoner(n, '123', 'f1', 2026); assert.equal(ops[0].type, 'application'); assert.deepEqual(ops[0].produkter, ['YaraMila 22-3-10']);
  assert.equal((await relay.operasjonFil(n, 'op1')).data[0], 0x50); assert.deepEqual(await relay.operasjonFil(n, 'op2'), { venter: true });
  assert.deepEqual(await relay.lastOppFil(n, '123', 'SkogIQ.zip', Buffer.from([0x50, 0x4b])), { id: 'F9' });
  // Token fornyes med refresh token når det er utløpt.
  tid += 3600 * 1000; await relay.organisasjoner(n);
  assert.ok(kall.some((k) => k.url === 'https://signin.example/token' && String(k.body).includes('grant_type=refresh_token')));
  assert.equal(kall.at(-1).auth, 'Bearer A2');
  // Ukjent nøkkel avvises.
  await assert.rejects(relay.organisasjoner('b'.repeat(32)), /Ikke koblet/);
  // HTTP-laget: tilbake-adressen må være appens egen (ingen åpen videresending).
  const kjor = (sti, url2, metode = 'GET') => new Promise((ok) => { const res = { hoder: null, status: 0, writeHead(s, h) { this.status = s; this.hoder = h; }, end(b) { ok({ status: this.status, hoder: this.hoder, kropp: b }); } }; jdApi(relay, { method: metode, url: url2, headers: { origin: 'https://trond-web.github.io' }, on: () => {} }, res, sti); });
  assert.equal((await kjor('/api/jd/logginn', `/api/jd/logginn?n=${n}&tilbake=${encodeURIComponent('https://ond.example/')}`)).status, 400);
  const ok = await kjor('/api/jd/logginn', `/api/jd/logginn?n=${n}&tilbake=${encodeURIComponent('https://trond-web.github.io/trond-repos/skogbruksplan/')}`);
  assert.equal(ok.status, 302); assert.ok(ok.hoder.Location.startsWith('https://signin.example/authorize'));
  const st = await kjor('/api/jd/status', `/api/jd/status?n=${n}`); assert.equal(JSON.parse(st.kropp).tilkoblet, true); assert.equal(st.hoder['Access-Control-Allow-Origin'], 'https://trond-web.github.io');
  const ukjent = await kjor('/api/jd/organisasjoner', `/api/jd/organisasjoner?n=${'c'.repeat(32)}`); assert.equal(ukjent.status, 401);
  assert.equal(relay.loggUt(n), true); assert.equal(relay.status(n).tilkoblet, false);
});

test('Satellitt: Sentinel-2-utsnitt og bildestripe per bestand', async () => {
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  const o = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o[0] + x, o[1] + y]));
  assert.deepEqual(SAT.SATELLITT_AAR.slice(0, 2), [2018, 2019]); assert.equal(SAT.SISTE_SATELLITTAAR, SAT.SATELLITT_AAR.at(-1));
  const g = { type: 'Polygon', coordinates: [ring(0, 0, 400, 100)] };
  const u = SAT.utsnitt(g, { px: 200, margin: 0.25 });
  assert.ok(Math.abs((u.bbox[2] - u.bbox[0]) - (u.bbox[3] - u.bbox[1])) < 1e-6, 'kvadratisk');
  assert.ok(u.sideM > 550 && u.sideM < 650, String(u.sideM)); // 400 m × 1,5
  const tall = u.sti.match(/-?\d+(\.\d+)?/g).map(Number); assert.ok(tall.every((v) => v >= 0 && v <= 200)); assert.ok(u.sti.startsWith('M') && u.sti.endsWith('Z'));
  // Lite bestand: minst 250 m utsnitt
  assert.ok(SAT.utsnitt({ type: 'Polygon', coordinates: [ring(0, 0, 20, 20)] }, { margin: 0 }).sideM >= 249);
  const url = new URL(SAT.bildeUrl(2025, u.bbox, 300));
  assert.equal(url.origin + url.pathname, 'https://wms.geonorge.no/skwms1/wms.sentinel2');
  assert.equal(url.searchParams.get('LAYERS'), '2025'); assert.equal(url.searchParams.get('CRS'), 'EPSG:3857'); assert.equal(url.searchParams.get('WIDTH'), '300');
  const html = SAT.bestandStripeHtml({ geometri: g, takstAar: 2020 });
  assert.equal((html.match(/data-sat-aar=/g) || []).length, SAT.SATELLITT_AAR.length);
  assert.equal((html.match(/for-takst/g) || []).length, 3); // 2018–2020
  assert.ok(html.includes('CC BY 4.0') && html.includes('loading="lazy"'));
  assert.equal(SAT.bestandStripeHtml({}), '');
});

test('Innlogging: brukernavn og passord, signert økt, sperre og beskyttede sider', async () => {
  const { lagInnlogging, innloggingApi, krevInnlogging, OKT_NAVN } = await import('../auth.js');
  let tid = 1_000_000_000;
  const inn = lagInnlogging({ bruker: 'test', passord: 'hemmelig1', naa: () => tid });
  assert.equal(lagInnlogging({}).aktiv, false);
  assert.ok(inn.sjekk('1', 'Test', 'hemmelig1').ok, 'brukernavn uten store/små bokstaver');
  assert.ok(!inn.sjekk('1', 'test', 'feil').ok);
  const t = inn.lagToken(); assert.equal(inn.lesToken(t).u, 'test');
  assert.equal(inn.lesToken(`${t.split('.')[0]}.forfalsket`), null);
  const [d] = t.split('.'); const endret = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(d, 'base64url')), exp: tid * 10 })).toString('base64url');
  assert.equal(inn.lesToken(`${endret}.${t.split('.')[1]}`), null, 'endret utløp avvises');
  assert.equal(lagInnlogging({ bruker: 'test', passord: 'nytt', naa: () => tid }).lesToken(t), null, 'nytt passord gjør gamle økter ugyldige');
  tid += 31 * 86400000; assert.equal(inn.lesToken(t), null, 'utløpt'); tid -= 31 * 86400000;
  for (let i = 0; i < 10; i++) inn.sjekk('9.9.9.9', 'test', 'galt');
  assert.ok(inn.sjekk('9.9.9.9', 'test', 'hemmelig1').sperret, 'sperret etter 10 feil'); assert.ok(inn.sjekk('8.8.8.8', 'test', 'hemmelig1').ok);
  // HTTP
  const res = () => { const r = { status: 0, hoder: {}, kropp: '', writeHead(s, h = {}) { r.status = s; r.hoder = h; }, end(b = '') { r.kropp = String(b); r.ferdig?.(); } }; return r; };
  const req = (metode, url, { hoder = {}, kropp = null } = {}) => { const h = {}; const q = { method: metode, url, headers: hoder, socket: { remoteAddress: '1.2.3.4' }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(kropp)); f(); }, 0); }, destroy() {} }; return q; };
  const kjorApi = (q) => new Promise((ok) => { const r = res(); r.ferdig = () => ok(r); const sti = new URL(q.url, 'http://x').pathname; if (!innloggingApi(inn, q, r, sti)) ok(null); });
  const feilPw = await kjorApi(req('POST', '/api/logginn', { kropp: JSON.stringify({ bruker: 'test', passord: 'x' }) })); assert.equal(feilPw.status, 401);
  const ok = await kjorApi(req('POST', '/api/logginn', { hoder: { 'x-forwarded-proto': 'https', origin: 'https://trond-web.github.io' }, kropp: JSON.stringify({ bruker: 'test', passord: 'hemmelig1' }) }));
  assert.equal(ok.status, 200); const { token } = JSON.parse(ok.kropp); assert.ok(inn.lesToken(token));
  assert.ok(ok.hoder['Set-Cookie'].startsWith(`${OKT_NAVN}=`) && /HttpOnly/.test(ok.hoder['Set-Cookie']) && /Secure/.test(ok.hoder['Set-Cookie']) && /SameSite=Lax/.test(ok.hoder['Set-Cookie']));
  assert.equal(ok.hoder['Access-Control-Allow-Origin'], 'https://trond-web.github.io');
  assert.equal((await kjorApi(req('GET', '/api/meg'))).status, 401);
  assert.equal(JSON.parse((await kjorApi(req('GET', '/api/meg', { hoder: { authorization: `Bearer ${token}` } }))).kropp).bruker, 'test');
  // Beskyttelse: sider → innloggingen, API → 401, åpne filer og gyldig økt slipper gjennom.
  const sjekk = (q) => { const r = res(); return krevInnlogging(inn, q, r, new URL(q.url, 'http://x').pathname) ? r : null; };
  const side = sjekk(req('GET', '/felt.html?kode=AB', { hoder: { accept: 'text/html' } })); assert.equal(side.status, 302); assert.equal(side.hoder.Location, '/logginn.html?neste=%2Ffelt.html%3Fkode%3DAB');
  assert.equal(sjekk(req('GET', '/js/app.js')).status, 401);
  assert.equal(sjekk(req('GET', '/api/plan/abc')).status, 401);
  assert.equal(sjekk(req('GET', '/api/jd/logginn?n=1', { hoder: { accept: 'text/html' } })).status, 302);
  for (const fri of ['/logginn.html', '/js/innlogging.js', '/healthz', '/icon.svg', '/ikon-192.png', '/manifest.webmanifest']) assert.equal(sjekk(req('GET', fri)), null, fri);
  assert.equal(sjekk(req('OPTIONS', '/api/plan')), null);
  assert.equal(sjekk(req('GET', '/js/app.js', { hoder: { cookie: `a=1; ${OKT_NAVN}=${encodeURIComponent(token)}` } })), null);
  assert.equal(sjekk(req('GET', '/api/plan/abc', { hoder: { authorization: `Bearer ${token}` } })), null);
  assert.equal(krevInnlogging(lagInnlogging({}), req('GET', '/js/app.js'), res(), '/js/app.js'), false, 'uten innlogging satt opp er alt åpent');
  // Klienten leser utløpstiden fra tokenet.
  const { tokenUtloper } = await import('../js/innlogging.js'); assert.equal(tokenUtloper(token), inn.lesToken(token).exp); assert.equal(tokenUtloper('tull'), 0);
});

test('Grøfteplan: avstand fra jordart, fall fra terrenget, rør, utløp, økonomi og eksport', async () => {
  const { tilGeoPunkt, tilUtmPunkt } = await import('../js/flate-geometri.js');
  const o = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o[0] + x, o[1] + y]));
  const sk = { id: 's1', nr: '1', areal: 60, geometri: { type: 'Polygon', coordinates: [ring(0, 0, 300, 200)] }, jordsmonn: { tekstur: 'Siltig mellomleire', drenering: 'Delvis selvdrenert' }, vekster: { 2026: { kultur: 'bygg' } } };
  assert.equal(DREN.jordartFor(sk), 'leire'); assert.equal(DREN.jordartFor({ jordsmonn: { tekstur: 'Sand' } }), 'sand'); assert.equal(DREN.jordartFor({ jordsmonn: { tekstur: 'Torv', organisk: 'Myr' } }), 'myrOmdannet');
  const f = DREN.foreslaParametre(sk); assert.deepEqual(f.intervall, [5, 8]); assert.ok(f.avstand >= 5 && f.avstand <= 6.5, String(f.avstand)); assert.ok(f.dybde >= 0.9 && f.dybde <= 1);
  assert.ok(DREN.foreslaParametre({ ...sk, jordsmonn: { tekstur: 'Torv' } }).dybde >= 1.2);
  assert.deepEqual(DREN.foreslaParametre(sk, { nedbor: '800-1200' }).intervall, [4, 8]);
  // Terreng som faller 2 % mot sør (y-retning).
  const terreng = DREN.lagTerreng({ x0: o[0] - 10, y0: o[1] - 10, x1: o[0] + 310, y1: o[1] + 210, n: 9, z: [...Array(81)].map((_, k) => 100 + Math.floor(k / 9) * (220 / 8) * 0.02) });
  const p = DREN.lagGrofteplan(sk, terreng, { avstand: 8, dybde: 1, pris: 3.9 });
  assert.ok(Math.abs(p.helning - 2) < 0.1, String(p.helning)); assert.equal(p.retning, 180);
  // Samlegrøft med fallet (nord–sør), utløp i sør (laveste ende)
  const [ux, uy] = tilUtmPunkt(p.utlop[0]); assert.ok(uy - o[1] < 5 && Math.abs(ux - o[0] - 150) < 5, `${ux - o[0]} ${uy - o[1]}`);
  assert.ok(p.samle[0].fall > 1.9 && p.samle[0].fall < 2.1); assert.ok(p.samle[0].lengde > 190);
  // Sugegrøfter på tvers av fallet med minst 1:200 fall mot samlegrøften
  assert.ok(p.sug.length > 40 && p.sug.every((g) => g.fall >= 0.5 - 1e-6), p.sug.map((g) => g.fall).join(','));
  assert.ok(p.vinkel > 5 && p.vinkel < 25, String(p.vinkel));
  assert.ok(Math.abs(p.sum.perDaa - 1000 / 8) < 25, String(p.sum.perDaa)); // ca. 125 m grøft per daa ved 8 m avstand
  assert.equal(p.samle[0].ror >= 100, true); assert.ok(Math.abs(p.samle[0].q - 6) < 0.01); // 60 daa × 0,1 l/s
  assert.equal(p.okonomi.tilskudd, 240000); assert.ok(p.okonomi.kostnad > p.okonomi.tilskudd); assert.ok(p.okonomi.breakEvenKg > 0);
  assert.deepEqual(p.varsler, []);
  // Flatt skifte: varsel om at fallet må lages med dybden
  const flat = DREN.lagGrofteplan(sk, DREN.lagTerreng({ x0: o[0] - 10, y0: o[1] - 10, x1: o[0] + 310, y1: o[1] + 210, n: 9, z: Array(81).fill(50) }), { avstand: 8 });
  assert.ok(flat.varsler.some((v) => /flatt/.test(v)) && flat.sug.length > 0);
  // Rør: kapasitet øker med diameter og fall
  assert.ok(DREN.kapasitet(83, 0.005) > DREN.kapasitet(50, 0.005) * 2.5); assert.equal(DREN.velgRor(1, 0.01).ytre, 60); assert.ok(DREN.velgRor(80, 0.003).ytre >= 160);
  // Eksport og status
  sk.drenering = { plan: p, avstand: 8, dybde: 1, status: 'plan' };
  const gj = DREN.grofterGeojson(sk); assert.equal(gj.features.filter((x) => x.properties.type === 'sugegrøft').length, p.sug.length); assert.equal(gj.features.filter((x) => x.properties.type === 'utløp').length, 1);
  assert.ok(DREN.grofteSkisse(sk).startsWith('<svg') && DREN.grofteSkisse(sk).includes('Utløp'));
  assert.deepEqual(DREN.dreneringStatus(sk.drenering).mangler, ['om arealet er grøftet før', 'beskrivelse av utløp', 'planlagt oppstart']);
  // Høydedata fra Kartverket (punkt-API, maks 50 per kall)
  const kall = []; const hent = async (u) => { const pts = JSON.parse(new URL(u).searchParams.get('punkter')); kall.push(pts.length); return { ok: true, json: async () => ({ punkter: pts.map(([, y]) => ({ z: 100 + (y - 60) * 1000 })) }) }; };
  const t2 = await DREN.hentTerreng(sk.geometri, { hent, n: 9 }); assert.deepEqual(kall, [50, 31]); assert.ok(Number.isFinite(t2(o[0] + 10, o[1] + 10)));
});

test('Krav og frister: gjødsel, plantevern, søknader, drenering, husdyr, beite, legemidler og skog', async () => {
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  const o = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o[0] + x, o[1] + y]));
  const sk = { id: 's1', nr: '1', areal: 100, geometri: { type: 'Polygon', coordinates: [ring(0, 0, 400, 250)] }, vekster: { 2026: { kultur: 'bygg', avling: 500, jordarbeiding: 'hostploying' }, 2025: { kultur: 'bygg' } }, jordprove: { dato: '2022-05-01' }, jordsmonn: { erosjon: { klasse: 3, tekst: 'Høy erosjonsrisiko' } }, gjodsling: [{ id: 'g', aar: 2026, type: 'mineral', produkt: 'f22310', mengde: 50, dato: '2026-05-05', status: 'utfort' }] };
  const S = { eiendom: { navn: 'Testgard' }, skifteplan: { aar: 2026, region: 'innland', skifter: [sk], sproyting: [{ id: 'sp', dato: '2026-06-01', skifter: ['s1'], preparat: 'X', dose: '100', skadegjorer: 'ugras', karens: 30 }], ipv: {} }, bestand: [] };
  const k = (id, s = S, idag = '2026-10-24') => KRAV.vurderKrav(s, 2026, idag).find((x) => x.id === id);
  assert.equal(k('gjodseljournal').status, 'ok');
  assert.equal(k('erosjon').status, 'delvis');
  assert.equal(k('funksjonstest').status, 'mangler'); assert.equal(k('autorisasjon').status, 'mangler');
  assert.equal(k('pt').status, 'delvis'); assert.equal(k('pt', S, '2026-11-02').status, 'mangler');
  KRAV.sikreGard(S).soknader[2026] = { pt: '2026-10-10' }; assert.equal(k('pt').status, 'ok');
  assert.equal(k('lager'), undefined, 'uten husdyr gjelder ikke husdyrkravene');
  // Husdyr: lager, spredeareal (fosfor), beite, legemiddeljournal
  const g = KRAV.sikreGard(S); g.husdyr.typer = ['storfe']; g.husdyr.oppstalling = 'bas'; g.husdyr.sone = '1-4';
  g.husdyr.gjodsel = [{ type: 'storfe', tonn: 600 }]; g.husdyr.lager = 300;
  assert.equal(k('lager').status, 'mangler'); g.husdyr.lager = 420; assert.equal(k('lager').status, 'ok'); // 8/12 × 600 = 400 m³
  const sp = k('spredeareal'); assert.equal(sp.status, 'ok', sp.tekst); // 600 t × 0,5 kg P = 300 kg P på 100 daa = 3,0 ≤ 3,5
  g.husdyr.gjodsel[0].tonn = 800; assert.equal(k('spredeareal').status, 'mangler'); assert.ok(/daa mer spredeareal/.test(k('spredeareal').tekst));
  assert.ok(/16 uker/.test(k('beite').navn)); g.beite[2026] = { slipp: '2026-05-20', inn: '2026-09-01' }; assert.equal(k('beite').status, 'mangler'); g.beite[2026].inn = '2026-09-20'; assert.equal(k('beite').status, 'ok');
  assert.equal(k('legemiddel').status, 'delvis'); g.legemiddel.push({ id: 'l', dato: '2026-03-03', dyr: 'Ku 123', legemiddel: 'Penicillin', mengde: '20 ml', tilbakeholdMelk: 5, tilbakeholdKjott: 10 }); assert.equal(k('legemiddel').status, 'ok');
  assert.equal(k('ptVaar').status, 'mangler');
  // RMP: stubb over vinteren gir tiltak
  sk.vekster[2026].jordarbeiding = 'stubb'; assert.deepEqual(KRAV.rmpTiltak(S, 2026).map((t) => t.id), ['stubb']); assert.equal(k('erosjon').status, 'ok');
  // Drenering: oppstart passert uten søknad → mangler
  sk.drenering = { plan: { sum: {} }, status: 'plan', oppstart: '2026-09-01' }; assert.equal(k('drenering-s1').status, 'mangler');
  sk.drenering.sokt = '2026-08-15'; assert.equal(k('drenering-s1').status, 'ok'); sk.drenering.utfort = '2026-10-01'; assert.equal(k('drenering-s1').status, 'delvis');
  // Skog: foryngelsesplikt 3 år etter hogst
  S.bestand = [{ id: 'b1', nr: '7', tiltak: [{ type: 'sluttavvirkning', status: 'utfort', utfortDato: '2022-06-10' }] }];
  assert.equal(k('foryngelse-b1').status, 'mangler'); assert.equal(k('foryngelse-b1').frist, '2025-06-10');
  S.bestand[0].tiltak.push({ type: 'planting', status: 'utfort', utfortDato: '2023-05-20' }); assert.equal(k('foryngelse-b1').status, 'ok');
  // Årshjul: sortert, innen 12 måneder, med faste frister
  const h = KRAV.aarshjul(S, 2026, '2026-10-24'); assert.ok(h.length >= 2 && h.every((x, i) => !i || h[i - 1].dato <= x.dato));
  assert.ok(h.some((x) => x.dato === '2027-03-15') && h.some((x) => x.dato === '2027-04-01'));
  assert.ok(h.every((x) => x.dato >= '2026-10-24' && x.dato <= '2027-10-24'));
});

test('Tilbud: forespørsel fra oppdrag, offentlig innhold, sammenligning og tildeling', async () => {
  const OP = await import('../js/oppdrag.js');
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  const o0 = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o0[0] + x, o0[1] + y]));
  let n = 0; const nyId = (p) => `${p}${++n}`;
  const S = { eiendom: { navn: 'Testskogen', kommune: 'Løten', eier: 'Ola Nordmann' }, bestand: [
    { id: 'b1', nr: '5', areal: 12, treslag: 'G', bonitet: 17, alder: 85, geometri: { type: 'Polygon', coordinates: [ring(0, 0, 100, 120)] }, tiltak: [{ id: 't1', type: 'planting', aar: 2027, status: 'planlagt' }] },
    { id: 'b2', nr: '6', areal: 8, treslag: 'G', bonitet: 14, alder: 90, geometri: { type: 'Polygon', coordinates: [ring(100, 0, 180, 100)] }, tiltak: [{ id: 't2', type: 'planting', aar: 2027, status: 'planlagt' }] }] };
  const { oppdrag: [o] } = OP.lagOppdrag(S, S.bestand.map((b) => ({ bestand: b, tiltak: b.tiltak[0] })), { nyId, iAar: 2026 });
  const f = TB.nyForesporsel(S, o, { idag: '2026-10-28', kontakt: { navn: 'Ola', telefon: '900 00 000' } });
  assert.equal(f.prisform, 'enhet'); assert.equal(f.enhet, 'plante'); assert.equal(f.mengde, 4400); // 220 planter/daa × 20 daa
  assert.equal(f.svarfrist, '2026-11-11'); assert.ok(f.krav.includes('skatteattest') && f.krav.includes('tariff') && f.krav.includes('pefc') && !f.krav.includes('sha'));
  assert.ok(f.beskrivelse.includes('Plantetall: 220 per daa'));
  assert.ok(TB.nyForesporsel(S, { ...o, type: 'vei' }, {}).krav.includes('sha'));
  assert.equal(TB.prisformFor('sluttavvirkning').enhet, 'm³'); assert.equal(TB.prisformFor('vei').form, 'fast');
  assert.deepEqual(TB.mangler(f), ['minst én mottaker']);
  f.mottakere = [{ id: 'm1', navn: 'Kari', firma: 'Plantelaget AS', epost: 'kari@example.no' }, { id: 'm2', navn: 'Per', firma: 'Skogkultur Per', telefon: '+47 911 11 111' }, { id: 'm3', navn: 'Lise', firma: 'Billig & Rask', epost: 'l@example.no' }];
  assert.deepEqual(TB.mangler(f), []);
  // Det utførerne ser: omfang, kart og krav – ikke andre mottakere, nøkler eller eierens interne data.
  const pub = TB.offentligForesporsel(S, o, f, { tiltakNavn: (t) => (t === 'planting' ? 'Planting' : t) });
  assert.equal(pub.omfang.bestand.length, 2); assert.equal(pub.omfang.areal, 20); assert.equal(pub.kart.length, 2); assert.equal(pub.sted, 'Testskogen, Løten');
  const json = JSON.stringify(pub); assert.ok(!json.includes('Plantelaget') && !json.includes('kari@') && !json.includes('mottaker'));
  assert.ok(pub.krav.every((k) => k.tekst));
  // Sammenligning: total fra enhetspris × mengde, krav, frist og gyldighet.
  f.svar = [
    { mottakerId: 'm1', prisform: 'enhet', enhetspris: 4.5, oppstart: '2027-05-10', ferdig: '2027-06-01', gyldigTil: '2099-01-01', krav: Object.fromEntries(f.krav.map((k) => [k, true])), mottatt: '2026-11-05T10:00:00Z' },
    { mottakerId: 'm2', prisform: 'enhet', enhetspris: 4.2, krav: Object.fromEntries(f.krav.map((k) => [k, true])), mottatt: '2026-11-12T10:00:00Z' },
    { mottakerId: 'm3', prisform: 'enhet', enhetspris: 3.1, krav: { mva: true }, mottatt: '2026-11-06T10:00:00Z' }];
  const r = TB.sammenlign(f, 20);
  assert.deepEqual(r.map((x) => x.mottakerId), ['m3', 'm2', 'm1']);
  assert.equal(r.find((x) => x.mottakerId === 'm1').total, 19800); assert.equal(r.find((x) => x.mottakerId === 'm1').perDaa, 990);
  assert.ok(r.find((x) => x.mottakerId === 'm2').billigst, 'billigste med alle krav (m3 mangler krav)');
  assert.ok(r.find((x) => x.mottakerId === 'm2').etterFrist); assert.ok(!r.find((x) => x.mottakerId === 'm3').kravAlle);
  // Tildeling: utfører, avtale, periode og status i oppdraget.
  TB.tildel(o, f, 'm1', { idag: '2026-11-15' });
  assert.equal(f.status, 'tildelt'); assert.equal(o.status, 'bestilt'); assert.equal(o.utforer.navn, 'Plantelaget AS'); assert.equal(o.avtale.pris, 19800); assert.equal(o.periode.fra, '2027-05-10');
  // Meldinger
  const t = TB.foresporselTekst(pub, f.mottakere[0], 'https://x/tilbud.html?f=1&k=2'); assert.ok(t.tekst.includes('https://x/tilbud.html?f=1&k=2') && t.emne.includes(o.nr));
  assert.ok(TB.akseptTekst(o, f, f.svar[0], f.mottakere[0]).tekst.replace(/\s/g, ' ').includes('19 800'));
  assert.ok(TB.mailto('a@b.no', t).startsWith('mailto:a%40b.no?subject=')); assert.ok(TB.smsLenke('+47 911 11 111', 'hei').startsWith('sms:+4791111111?body='));
});

test('Tilbud på serveren: eiernøkkel, personlige koder, svar, avgjort og opprydding', async () => {
  const { lagTilbudRelay, tilbudApi } = await import('../tilbud-relay.js');
  let tid = 1_000_000; const r = lagTilbudRelay({ naa: () => tid });
  const ny = r.opprett({ data: { tittel: 'Planting', svarfrist: '2026-11-11' }, mottakere: [{ id: 'm1', navn: 'Kari' }, { id: 'm2', navn: 'Per' }] });
  assert.match(ny.id, /^[a-f0-9]{16}$/); assert.match(ny.eier, /^[a-f0-9]{32}$/); assert.ok(ny.koder.m1 && ny.koder.m2 && ny.koder.m1 !== ny.koder.m2);
  assert.equal(r.vis(ny.id, 'feil').status, 404); assert.equal(r.svarFor(ny.id, 'feil').status, 404);
  const v = r.vis(ny.id, ny.koder.m1); assert.equal(v.data.tittel, 'Planting'); assert.equal(v.mottaker.navn, 'Kari'); assert.equal(v.svar, null);
  assert.ok(!JSON.stringify(v).includes('Per'), 'mottakeren ser ikke de andre');
  assert.equal(r.svar(ny.id, ny.koder.m1, { kommentar: 'uten pris' }).status, 400);
  assert.ok(r.svar(ny.id, ny.koder.m1, { prisform: 'enhet', enhetspris: '4,5'.replace(',', '.'), firma: 'Plantelaget', orgnr: '912 345 678', krav: { pefc: true, 'ond<script>': true }, ukjent: 'x' }).ok);
  const sv = r.svarFor(ny.id, ny.eier); assert.equal(sv.svar.length, 1); assert.equal(sv.svar[0].enhetspris, 4.5); assert.equal(sv.svar[0].orgnr, '912345678'); assert.deepEqual(sv.svar[0].krav, { pefc: true }); assert.equal(sv.svar[0].ukjent, undefined);
  assert.ok(sv.apnet.m1 && !sv.apnet.m2);
  assert.equal(r.vis(ny.id, ny.koder.m1).svar.enhetspris, 4.5, 'mottakeren ser sitt eget svar');
  // Ny mottaker etter utsending
  const d = r.oppdater(ny.id, ny.eier, { mottakere: [{ id: 'm3', navn: 'Lise' }] }); assert.ok(d.koder.m3);
  // Tildeling: ingen nye svar, vinneren ser at tilbudet er akseptert
  r.oppdater(ny.id, ny.eier, { status: 'tildelt', mottakere: { valgt: 'm1' } });
  assert.equal(r.svar(ny.id, ny.koder.m2, { enhetspris: 3 }).status, 409);
  assert.equal(r.vis(ny.id, ny.koder.m1).vunnet, true); assert.equal(r.vis(ny.id, ny.koder.m2).vunnet, false);
  assert.equal(r.opprett({ data: { x: 'a'.repeat(500 * 1024) } }).status, 413);
  // Rydding etter 180 dager uten bruk
  tid += 181 * 86400000; r.opprett({ data: { tittel: 'ny' } }); assert.equal(r.vis(ny.id, ny.koder.m1).status, 404);
  // HTTP
  const kjor = (metode, url, kropp) => new Promise((ok) => { const h = {}; const req = { method: metode, url, headers: { origin: 'https://trond-web.github.io' }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const res = { writeHead(s, hd) { this.s = s; this.h = hd; }, end(b) { ok({ status: this.s, hoder: this.h, kropp: JSON.parse(b) }); } }; tilbudApi(r, req, res, new URL(url, 'http://x').pathname); });
  const p = await kjor('POST', '/api/tilbud', { data: { tittel: 'Vei' }, mottakere: [{ id: 'a', navn: 'A' }] }); assert.equal(p.status, 200); assert.equal(p.hoder['Access-Control-Allow-Origin'], 'https://trond-web.github.io');
  assert.equal((await kjor('GET', `/api/tilbud/${p.kropp.id}?k=${p.kropp.koder.a}`)).kropp.data.tittel, 'Vei');
  assert.equal((await kjor('POST', `/api/tilbud/${p.kropp.id}/svar?k=${p.kropp.koder.a}`, { pris: 250000 })).status, 200);
  assert.equal((await kjor('GET', `/api/tilbud/${p.kropp.id}/svar?e=${p.kropp.eier}`)).kropp.svar[0].pris, 250000);
  assert.equal((await kjor('GET', `/api/tilbud/${p.kropp.id}/svar?e=feil`)).status, 404);
});

test('AR i felt: grenser, stier, miljø, kulturminner, retning og varsler', async () => {
  const { tilGeoPunkt } = await import('../js/flate-geometri.js');
  const o = [600000, 6700000]; const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => tilGeoPunkt([o[0] + x, o[1] + y]));
  const P = {
    eiendom: { grense: { type: 'Polygon', coordinates: [ring(-200, -200, 200, 200)] } },
    bestand: [{ id: 'b1', nr: '7', treslag: 'G', bonitet: 17, hogstklasse: 3, areal: 12, geometri: { type: 'Polygon', coordinates: [ring(-50, -50, 50, 50)] } }, { id: 'b2', nr: '8', treslag: 'F', geometri: { type: 'Polygon', coordinates: [ring(3000, 3000, 3100, 3100)] } }],
    veier: { veier: [{ klasse: 3, navn: 'Skogsbilvei', geometri: { type: 'LineString', coordinates: [tilGeoPunkt([o[0] - 100, o[1] + 60]), tilGeoPunkt([o[0] + 100, o[1] + 60])] } }, { klasse: 7, status: 'planlagt', geometri: { type: 'LineString', coordinates: [tilGeoPunkt(o), tilGeoPunkt([o[0] + 10, o[1]])] } }] },
    pefc: { objekter: [{ type: 'kulturminne', navn: 'Kulturminne 123: Kullgrop', kildeId: 'ra-123', geometri: { type: 'Polygon', coordinates: [ring(80, -10, 90, 0)] } }, { type: 'noekkelbiotop', navn: 'Nøkkelbiotop (MiS 9)', kildeId: 'mis-9', geometri: { type: 'Polygon', coordinates: [ring(-40, -40, -20, -20)] } }] },
    registreringer: [{ lat: tilGeoPunkt([o[0] + 5, o[1] + 5])[1], lon: tilGeoPunkt([o[0] + 5, o[1] + 5])[0], kategori: 'Barkbille', tekst: 'Angrep' }],
  };
  const inn = AR.arInnhold(P, o, { R: 500, ekstraMiljo: [{ type: 'kulturminne', navn: 'dublett', kildeId: 'ra-123', geometri: P.pefc.objekter[0].geometri }], ruter: [{ linje: [tilGeoPunkt([o[0], o[1] - 100]), tilGeoPunkt([o[0], o[1] + 100])], folger: 'ST', navn: 'Kultursti' }] });
  const typer = (l) => l.map((x) => x.type);
  assert.ok(typer(inn.linjer).includes('bestand') && typer(inn.linjer).includes('eiendom') && typer(inn.linjer).includes('vei') && typer(inn.linjer).includes('sti'));
  assert.equal(inn.linjer.filter((l) => l.type === 'kulturminne').length, 1); // dubletten er fjernet
  assert.ok(!typer(inn.linjer).includes('traktor')); // planlagt vei vises ikke
  assert.equal(inn.punkter.filter((p) => p.type === 'bestand').length, 1); // bestand 8 er utenfor R
  assert.ok(inn.punkter.some((p) => p.type === 'registrering' && p.tittel === 'Barkbille'));
  const b = inn.punkter.find((p) => p.type === 'bestand'); assert.equal(b.under, 'G17 · HK III · 12 daa');
  assert.ok(Math.abs(inn.linjer.find((l) => l.type === 'bestand').punkter[0][0] + 50) < 0.5); // lokale meter
  // Hvor er jeg, nærmeste og varsler
  assert.equal(AR.hvorEr(inn, 0, 0).bestand.nr, '7'); assert.equal(AR.hvorEr(inn, -30, -30).miljo[0].type, 'noekkelbiotop');
  const n = AR.naermeste(inn, 0, 0, { kurs: 90 }); assert.ok(n[0].avstand < n.at(-1).avstand);
  const km = AR.naermeste(inn, 0, 0, { lag: new Set(['kultur']), kurs: 90 })[0]; assert.equal(km.kompass, 'Ø'); assert.ok(Math.abs(km.relativ) < 10);
  assert.equal(AR.varsler(inn, 85, -5)[0].niva, 'stopp'); assert.equal(AR.varsler(inn, 70, -5)[0].niva, 'advarsel'); assert.equal(AR.varsler(inn, 0, 0).length, 0);
  assert.ok(AR.varsler(inn, -30, -30).some((v) => /nøkkelbiotop/.test(v.tekst)));
  assert.ok(Math.abs(AR.avstandTilFlate(100, -5, inn.flater.find((f) => f.type === 'kulturminne').mp) - 10) < 0.01);
  // Kompass: iPhone (webkitCompassHeading) og Android (absolutt alpha), med misvisning
  assert.equal(AR.kursFraOrientering({ webkitCompassHeading: 90 }, { deklinasjon: 4 }), 94);
  assert.equal(AR.kursFraOrientering({ alpha: 270, absolute: true }, { deklinasjon: 0 }), 90);
  assert.equal(AR.kursFraOrientering({ alpha: 10 }), null);
  assert.equal(AR.glattVinkel(350, 10, 0.5), 0); assert.equal(AR.peiling(0, 0, 0, 10).retning, 0); assert.equal(AR.kompassTekst(225), 'SV');
});

test('Plan fra PC til mobil: relé, pakking, fletting og synkronisering begge veier', async () => {
  // Relé: opprett, kode, kobling, versjoner og konflikt
  let klokke = 1e12; const relay = lagPlanRelay({ naa: () => klokke });
  const a = relay.send({ plan: 'QUJD', navn: 'Test' }); assert.equal(a.versjon, 1); assert.match(a.id, /^[a-f0-9]{32}$/);
  const k = relay.kode(a.id); assert.equal(k.kode.length, 6); assert.equal(relay.kobl(k.kode.toLowerCase()).id, a.id); assert.equal(relay.kobl(k.kode).id, a.id); // flere mobiler kan bruke koden
  assert.equal(relay.send({ id: a.id, plan: 'REVG', grunnVersjon: 0 }).status, 409);
  assert.equal(relay.send({ id: a.id, plan: 'REVG', grunnVersjon: 1 }).versjon, 2);
  klokke += 16 * 60 * 1000; assert.equal(relay.kobl(k.kode), null); // utløpt
  assert.equal(relay.send({ plan: '' }).status, 400);
  const ukjent = 'ab'.repeat(16); assert.equal(relay.send({ id: ukjent, plan: 'QUJD' }).id, ukjent); // gjenopprettes etter omstart
  // Pakking (gzip + base64) og fingeravtrykk
  const plan = { planId: 'p1', eiendom: { navn: 'Øvre Skog' }, endret: '2026-10-01T10:00:00Z', bestand: [{ id: 'b1', nr: '1', tiltak: [{ id: 't1', type: 'tynning', aar: 2027, status: 'planlagt' }] }], registreringer: [], synk: { id: 'x' } };
  const pk = await PS.pakk(plan); assert.equal(pk.gzip, true); const ut = await PS.pakkUt(pk); assert.equal(ut.eiendom.navn, 'Øvre Skog'); assert.equal(ut.synk, undefined);
  assert.equal(PS.planHash(plan), PS.planHash({ ...plan, endret: 'annen', synk: null })); assert.notEqual(PS.planHash(plan), PS.planHash({ ...plan, registreringer: [{ id: 'r' }] }));
  // Fletting: registreringer og tiltak fra begge, nyeste versjon per id, slettede kommer ikke tilbake
  const pc = { ...plan, endret: '2026-10-02T10:00:00Z', bestand: [{ id: 'b1', nr: '1', tiltak: [{ id: 't1', type: 'tynning', aar: 2028, status: 'planlagt', endret: '2026-10-02' }, { id: 't2', type: 'planting', aar: 2027 }] }], registreringer: [{ id: 'r1', tekst: 'PC' }] };
  const mob = { ...plan, endret: '2026-10-01T12:00:00Z', bestand: [{ id: 'b1', nr: '1', tiltak: [{ id: 't1', type: 'tynning', aar: 2027, status: 'utfort', utfortDato: '2026-10-03' }, { id: 't3', type: 'ungskogpleie', aar: 2026 }] }], registreringer: [{ id: 'r2', tekst: 'Barkbille' }] };
  PS.merkSlettet(pc, 'tiltak', 't3');
  const f = PS.flettPlaner(pc, mob);
  assert.deepEqual(f.registreringer.map((r) => r.id).sort(), ['r1', 'r2']);
  const tt = f.bestand[0].tiltak; assert.deepEqual(tt.map((t) => t.id).sort(), ['t1', 't2']); // t3 er slettet på PC
  assert.equal(tt.find((t) => t.id === 't1').status, 'utfort'); // nyeste versjon (utført i felt etter PC-endringen)
  assert.deepEqual(f.slettet.tiltak, ['t3']);
  // Synk mot reléet (falsk fetch rett mot planApi-logikken)
  const r2 = lagPlanRelay();
  const hent = async (url, o = {}) => {
    const sti = url.replace(/^https?:\/\/[^/]+/, ''); const kropp = o.body ? JSON.parse(o.body) : {}; const m = sti.match(/^\/api\/plan(?:\/([a-f0-9]{32}))?(\/kode|\/info)?$/);
    let d; let st = 200;
    if (sti === '/api/plankobling') { d = r2.kobl(kropp.kode); if (!d) { st = 404; d = { feil: 'ukjent' }; } }
    else if (!m[1]) d = r2.send(kropp); else if (m[2] === '/kode') d = r2.kode(m[1]); else if (m[2] === '/info') { d = r2.info(m[1]); if (!d) { st = 404; d = {}; } }
    else if (o.method === 'PUT') d = r2.send({ ...kropp, id: m[1] }); else { d = r2.hent(m[1]); if (!d) { st = 404; d = {}; } }
    if (d?.status && d.feil) st = d.status;
    return { ok: st < 300, status: st, json: async () => d };
  };
  const PCs = PS.lagPlanSynk({ hent, api: '', enhet: 'pc' }); const MOBs = PS.lagPlanSynk({ hent, api: '', enhet: 'mobil' });
  const delt = await PCs.del({ ...pc, synk: null }); assert.equal(delt.kode.length, 6); assert.equal(delt.status, 'sendt');
  let paMobil = await MOBs.hentMedKode(delt.kode); assert.equal(paMobil.planId, 'p1'); assert.equal(paMobil.synk.id, delt.plan.synk.id);
  assert.equal((await MOBs.synk(paMobil)).status, 'lik');
  paMobil = { ...paMobil, endret: '2026-10-05T08:00:00Z', registreringer: [...paMobil.registreringer, { id: 'r9', tekst: 'Vindfall' }] };
  const s1 = await MOBs.synk(paMobil); assert.equal(s1.status, 'sendt');
  const s2 = await PCs.synk(delt.plan); assert.equal(s2.status, 'hentet'); assert.ok(s2.plan.registreringer.some((r) => r.id === 'r9'));
  // Begge endrer samtidig → flettes
  const pcEndret = { ...s2.plan, endret: '2026-10-06T08:00:00Z', registreringer: [...s2.plan.registreringer, { id: 'rPC', tekst: 'fra PC' }] };
  const mobEndret = { ...s1.plan, endret: '2026-10-06T09:00:00Z', registreringer: [...s1.plan.registreringer, { id: 'rMOB', tekst: 'fra mobil' }] };
  assert.equal((await PCs.synk(pcEndret)).status, 'sendt');
  const s3 = await MOBs.synk(mobEndret); assert.equal(s3.status, 'flettet'); assert.ok(['rPC', 'rMOB', 'r9'].every((id) => s3.plan.registreringer.some((r) => r.id === id)));
  // Serveren glemmer planen (omstart): begge laster opp på nytt – den siste fletter i stedet for å overskrive
  r2.slett(s3.plan.synk.id);
  const pcEtter = { ...s3.plan, synk: (await PCs.synk(pcEndret)).plan.synk ?? s3.plan.synk, registreringer: [...s3.plan.registreringer, { id: 'rPC2', tekst: 'PC etter omstart' }] };
  r2.slett(s3.plan.synk.id);
  assert.equal((await PCs.synk(pcEtter)).status, 'sendt');
  const mobEtter = { ...s3.plan, registreringer: [...s3.plan.registreringer, { id: 'rMOB2', tekst: 'mobil etter omstart' }] };
  const s4 = await MOBs.synk(mobEtter); assert.equal(s4.status, 'flettet'); assert.ok(['rPC2', 'rMOB2'].every((id) => s4.plan.registreringer.some((r) => r.id === id)));
  assert.equal(PS.lenkeMedKode('ABC123', 'https://x.no/skog/index.html'), 'https://x.no/skog/felt.html?kode=ABC123');
});

test('Framskriving: ung skog med mer volum enn kurven vokser rimelig, og målt volum følges', async () => {
  const M = await import('../js/model.js');
  // Volum langt over kurven for alderen (f.eks. for lav alder): følger kurven fra samme volum, ikke ganget opp
  const a = { treslag: 'G', bonitet: 20, alder: 7, volumDaa: 6.8, takstAar: 2015 }; M.framskrivTilAar(a, 2026);
  assert.equal(a.alder, 18); assert.ok(a.volumDaa > 6.8 && a.volumDaa < 35, `volum ${a.volumDaa}`);
  // Svært ung skog: veksten langs kurven legges til målt volum
  const b = { treslag: 'L', bonitet: 17, alder: 3, volumDaa: 4.7, takstAar: 2015 }; M.framskrivTilAar(b, 2026);
  assert.ok(b.volumDaa > 4.7, `volum ${b.volumDaa}`);
  // Vanlig produksjonsskog: proporsjonal vekst langs kurven som før
  const c = { treslag: 'G', bonitet: 17, alder: 48, volumDaa: 20.1, takstAar: 2015 }; const f0 = M.volumKurve(48, 17, 'G'); const f1 = M.volumKurve(59, 17, 'G'); M.framskrivTilAar(c, 2026);
  assert.ok(Math.abs(c.volumDaa - 20.1 * (f1 / f0)) < 0.2);
  assert.ok(M.arligTilvekstDaa({ treslag: 'G', bonitet: 20, alder: 18, volumDaa: 60 }) < 3); // ingen urimelig tilvekst
});

test('Vær i den virtuelle skogen: sol, MET-varsel, snødybde og værscener', async () => {
  // Sola i Oslo ved sommersolverv kl. 13:15 (sann middag) står ca. 53° over horisonten i sør
  const s = VR.solposisjon(new Date('2026-06-21T11:15:00Z'), 59.91, 10.75); assert.ok(Math.abs(s.hoyde - 53.5) < 1.5, `${s.hoyde}`); assert.ok(Math.abs(s.asimut - 180) < 10, `${s.asimut}`);
  assert.ok(VR.solposisjon(new Date('2026-12-21T23:00:00Z'), 59.91, 10.75).hoyde < -40); // midnatt i desember
  const kveld = VR.tidFor('kveld', 60.2, 11.0, new Date('2026-10-18T09:00:00')); const hk = VR.solposisjon(kveld, 60.2, 11).hoyde; assert.ok(hk < 3 && hk > -2, `${hk}`); assert.ok(VR.solposisjon(new Date(kveld.getTime() - 3 * 3600000), 60.2, 11).hoyde > hk); // ettermiddag, sola på vei ned
  // MET-svar → nærmeste time
  const met = { properties: { timeseries: [
    { time: '2026-10-18T10:00:00Z', data: { instant: { details: { air_temperature: 3.2, wind_speed: 5.1, wind_from_direction: 225, cloud_area_fraction: 100, relative_humidity: 93 } }, next_1_hours: { summary: { symbol_code: 'lightrain' }, details: { precipitation_amount: 0.6 } } } },
    { time: '2026-10-18T11:00:00Z', data: { instant: { details: { air_temperature: -1, wind_speed: 2, wind_from_direction: 10, cloud_area_fraction: 100, relative_humidity: 90 } }, next_1_hours: { summary: { symbol_code: 'snow' }, details: { precipitation_amount: 1.2 } } } }] } };
  const v = VR.tolkMet(met, new Date('2026-10-18T10:10:00Z')); assert.equal(v.symbol, 'lightrain'); assert.equal(v.temp, 3.2);
  assert.equal(VR.tolkMet(met, new Date('2026-10-18T10:50:00Z')).symbol, 'snow');
  // Henting: MET + seNorge, og at feil i én kilde ikke stopper
  const hent = async (u) => ({ ok: true, json: async () => (u.includes('met.no') ? met : { StartDate: '18.10.2026', NoDataValue: 65535, Data: [37] }) });
  const h = await VR.hentVaer([600000, 6700000], { hent, nveBase: '/api/nve', tid: new Date('2026-10-18T10:10:00Z') }); assert.equal(h.snodybde, 37); assert.equal(h.symbol, 'lightrain');
  const uten = await VR.hentVaer([600000, 6700000], { hent: async () => { throw new Error('nede'); } }); assert.equal(uten.ok, false);
  // Scener
  const dag = { hoyde: 30, asimut: 180 }; const natt = { hoyde: -25, asimut: 0 };
  const regn = VR.vaerScene(v, dag); assert.equal(regn.type, 'regn'); assert.ok(regn.mengde > 0 && regn.taake.fjern < 200);
  const sno = VR.vaerScene({ ...VR.forhandsvaer('sno') }, dag); assert.equal(sno.type, 'sno'); assert.equal(sno.snoDekke, 1);
  const taake = VR.vaerScene(VR.forhandsvaer('take'), dag); assert.equal(taake.type, 'taake'); assert.ok(taake.taake.fjern <= 55);
  const klart = VR.vaerScene(VR.forhandsvaer('sol'), dag); assert.equal(klart.type, null); assert.ok(klart.sol.styrke > 1);
  assert.ok(VR.vaerScene(VR.forhandsvaer('sol'), natt).natt); assert.ok(VR.vaerScene(VR.forhandsvaer('sol'), natt).sol.styrke < 0.2);
  assert.ok(VR.vaerScene(VR.forhandsvaer('torden'), dag).torden);
  assert.match(VR.vaerTekst({ ...v, snodybde: 37 }), /3 °C · lett regn · vind 5,1 m\/s fra SV · 0,6 mm\/t · 37 cm snø/);
});

// Plan med tre hogstbestand, miljøobjekter og velteplass for StanForD-testene.
function stanfordPlan() {
  const S = lagDemo(2026);
  const kand = S.bestand.filter((b) => b.geometri).sort((a, b) => (b.volumDaa || 0) - (a.volumDaa || 0)).slice(0, 3);
  kand.forEach((b, i) => { b.tiltak = [{ id: `t${i}`, type: i === 2 ? 'tynning' : 'sluttavvirkning', aar: 2026, status: 'planlagt' }]; b.treantall = 120; });
  const [lx, ly] = kand[0].geometri.coordinates.flat(Infinity);
  S.pefc = { ...tomPefc(), objekter: [
    { id: 'km1', type: 'kulturminne', navn: 'Kullgrop', geometri: { type: 'Polygon', coordinates: [[[lx, ly], [lx + 0.0003, ly], [lx + 0.0003, ly + 0.0002], [lx, ly]]] } },
    { id: 'll1', type: 'livslopstre', navn: 'Gammel osp', geometri: { type: 'Point', coordinates: [lx + 0.0002, ly + 0.0001] } },
    { id: 'b1', type: 'vann', navn: 'Bekk', geometri: { type: 'LineString', coordinates: [[lx, ly], [lx + 0.001, ly + 0.001]] } }] };
  S.veier = { veier: [], stier: [], punkter: [{ id: 'vp1', type: 'velteplass', navn: 'Velteplass ved bommen', geometri: { type: 'Point', coordinates: [lx, ly] } }] };
  const { oppdrag } = OPP.lagOppdrag(S, kand.map((b) => ({ bestand: b, tiltak: b.tiltak[0] })), { nyId: (p) => `${p}${Math.random().toString(36).slice(2, 8)}`, iAar: 2026 });
  const hogst = oppdrag.find((o) => o.type === 'sluttavvirkning'); hogst.felt.kjoper = 'Viken Skog'; hogst.merknad = 'Pass på <bekk> & stier';
  return { S, kand, hogst, tynning: oppdrag.find((o) => o.type === 'tynning') };
}
const tekstFiler = (filer) => filer.map((f) => ({ navn: f.navn, data: typeof f.data === 'string' ? new TextEncoder().encode(f.data) : f.data }));

test('StanForD 2010: filsett til hogstmaskin og lassbærer (oin, ogi med Shapefile, spi, pin, foi, fdi, env)', async () => {
  const { S, kand, hogst } = stanfordPlan();
  const fs = SF.lagFilsett(S, hogst, { versjon: '3.6', naa: new Date('2026-10-28T10:00:00') });
  const navn = fs.filer.map((f) => f.navn);
  for (const e of ['oin', 'ogi', 'spi', 'pin', 'foi', 'fdi']) assert.ok(navn.some((n) => n.endsWith(`.${e}`)), e);
  assert.ok(navn.some((n) => n.endsWith('_kart.env')) && navn.includes('LES_MEG.txt'));
  const fil = (e) => fs.filer.find((f) => f.navn.endsWith(e)).data;
  // oin: objekt-ID, ett delobjekt per bestand, sortimenter og tekst til fører (escapet).
  const oin = SF.lesXml(fil('.oin')).c[0];
  assert.equal(oin.n, 'ObjectInstruction'); assert.equal(oin.a.messageType, 'oin'); assert.equal(oin.a.version, '3.6');
  assert.match(fil('.oin'), /xmlns="urn:skogforsk:stanford2010"/);
  assert.match(fil('.oin'), /<ObjectUserID agency="ForestOwner">SkogIQ-O-2026-01<\/ObjectUserID>/);
  assert.match(fil('.oin'), /<CreationDate>2026-10-28T10:00:00[+-]\d\d:\d\d<\/CreationDate>/);
  const def = oin.c.find((c) => c.n === 'ObjectDefinition');
  const sub = def.c.filter((c) => c.n === 'SubObject').map((c) => c.c.find((x) => x.n === 'SubObjectUserID').t);
  assert.deepEqual(sub.sort(), kand.slice(0, 2).map((b) => b.id).sort());
  assert.ok(def.c.filter((c) => c.n === 'ProductUserID').length >= 4);
  assert.match(def.c.find((c) => c.n === 'TextToMachine').t, /Viken Skog[\s\S]*Pass på <bekk> & stier[\s\S]*Kulturminne/);
  assert.match(fil('.oin'), /Pass på &lt;bekk&gt; &amp; stier/);
  // ogi: kartlag med shapefiler som finnes i filsettet, varsel og sporlag.
  const lag = [...fil('.ogi').matchAll(/<GISFileName>([^<]+)<\/GISFileName>/g)].map((m) => m[1]);
  assert.ok(lag.length >= 5); for (const l of lag) for (const e of ['shp', 'shx', 'dbf', 'prj']) assert.ok(navn.includes(l.replace(/shp$/, e)), l);
  assert.match(fil('.ogi'), /<TrackingFile>true<\/TrackingFile>/); assert.match(fil('.ogi'), /<ColumnNameWarningDistance>VARSELAVST<\/ColumnNameWarningDistance>/);
  const hensyn = MD.lesShapefile(fil('_hensyn.shp'), fil('_hensyn.dbf'), fil('_hensyn.prj'));
  assert.equal(hensyn.find((h) => h.egenskaper.TYPE === 'kulturminne').egenskaper.VARSELAVST, 5);
  const best = MD.lesShapefile(fil('_bestand.shp'), fil('_bestand.dbf'), fil('_bestand.prj'));
  assert.equal(best.length, 2); assert.ok(Math.abs(arealM2(best[0].geometri) - arealM2(kand.find((b) => b.id === best[0].egenskaper.DELOBJEKT).geometri)) < 50);
  assert.equal(MD.lesShapefile(fil('_velteplass.shp'), fil('_velteplass.dbf')).length, 1);
  // UTM: koordinater i meter, .prj med sone.
  const utm = SF.lagFilsett(S, hogst, { versjon: '3.3', koordsys: 'EPSG:25833' });
  const uf = (e) => utm.filer.find((f) => f.navn.endsWith(e)).data;
  assert.match(new TextDecoder().decode(uf('_bestand.prj')), /UTM_Zone_33N/); assert.ok(new DataView(uf('_bestand.shp').buffer).getFloat64(36, true) > 100000);
  assert.doesNotMatch(uf('.oin'), /countryCodeCategory/); // 3.3 har ikke attributtet
  // pin og fdi: sortiment per treslag, prismatrise og leveranse per sortiment med kjøper.
  assert.match(fil('.pin'), /<ProductName>Gran sagtømmer<\/ProductName>[\s\S]*<ProductMatrixItem diameterClassLowerLimit="130" lengthClassLowerLimit="370">/);
  assert.match(fil('.fdi'), /<DeliveryUserID agency="ForestOwner">LEV_GRAN_SAG<\/DeliveryUserID>[\s\S]*<DeliveryDestination>Viken Skog<\/DeliveryDestination>/);
  assert.match(fil('.foi'), /<LocationName>Velteplass ved bommen<\/LocationName>/);
  // env: ogi og kartfilene innebygd – kan pakkes ut igjen.
  const ut = await SF.lesProduksjonsfiler(tekstFiler([...SF.simulerDrift(S, hogst, { maksStammer: 50 }), { navn: 'kart.env', data: fil('_kart.env') }]));
  assert.ok(ut.filer.some((f) => f.endsWith('.ogi')) && ut.filer.filter((f) => f.endsWith('.shp')).length >= 5);
  // ZIP med mappe.
  const zip = await MD.lesZip(SF.zipAv(fs)); assert.equal(zip.length, fs.filer.length); assert.ok(zip.every((z) => z.navn.startsWith(`${fs.mappe}/`)));
  assert.throws(() => SF.lagFilsett(S, { ...hogst, linjer: [] }), /ingen bestand/);
});

test('StanForD 2010: produksjonsfiler tilbake – ajourføring av oppdrag, bestand og kart', async () => {
  const { S, kand, hogst, tynning } = stanfordPlan();
  const sim = tekstFiler(SF.simulerDrift(S, hogst, { naa: new Date('2026-11-02T12:00:00') }));
  const data = await SF.lesProduksjonsfiler(sim);
  assert.deepEqual(data.meldinger.map((m) => m.type).sort(), ['fpr', 'hpr']);
  const res = SF.beregnResultat(S, hogst, data);
  assert.equal(res.bestand.length, 2); assert.equal(res.utenfor, 0);
  assert.ok(res.m3 > 1000 && res.stammer > 2000, `${res.m3} ${res.stammer}`);
  assert.ok(res.sortiment.sagtommer > 0 && res.sortiment.massevirke > 0 && res.treslag.G > res.treslag.F);
  assert.ok(res.bestand.every((b) => b.dekning > 0.6 && b.fra === '2026-10-31' || b.fra === '2026-11-01'));
  assert.ok(Math.abs(res.lassbaerer.m3 - res.m3) < 1);
  const liste = SF.ajourfor(S, hogst, res, data, { importId: SF.importNokkel(sim), naa: new Date('2026-11-02T12:00:00') });
  assert.equal(liste.length, 2);
  for (const b of kand.slice(0, 2)) { assert.equal(b.alder, 0); assert.equal(b.volumDaa, 0); assert.equal(b.tiltak[0].status, 'utfort'); assert.ok(b.tiltak[0].utfortM3 > 100); assert.equal(b.hogsthistorikk.length, 1); }
  assert.equal(hogst.status, 'utfort'); assert.ok(hogst.utfortDato);
  const gj = SF.kartGeojson(hogst);
  assert.ok(gj.features.some((f) => f.properties.lag === 'hogd' && f.geometry.type === 'MultiPolygon'));
  assert.ok(gj.features.filter((f) => f.properties.lag === 'stamme').length > 1000 && gj.features.some((f) => f.properties.lag === 'velteplass'));
  // Samme filer igjen: ingen dobbel ajourføring.
  SF.ajourfor(S, hogst, SF.beregnResultat(S, hogst, await SF.lesProduksjonsfiler(sim)), data, { importId: SF.importNokkel(sim) });
  assert.equal(hogst.stanford.importer.length, 1); assert.equal(kand[0].hogsthistorikk.length, 1);

  // Tynning: volum og treantall reduseres med uttaket; ny fil senere trekker bare fra endringen.
  const b3 = kand[2]; const for_ = b3.volumDaa;
  const d1 = await SF.lesProduksjonsfiler(tekstFiler(SF.simulerDrift(S, tynning, { andel: 0.5, seed: 3 })));
  const r1 = SF.beregnResultat(S, tynning, d1); SF.ajourfor(S, tynning, r1, d1);
  const etter1 = b3.volumDaa; assert.ok(etter1 < for_ && Math.abs(etter1 - (for_ - r1.m3 / b3.areal)) < 0.2, `${for_} ${etter1}`);
  assert.ok(b3.treantall < 120);
  const d2 = await SF.lesProduksjonsfiler(tekstFiler(SF.simulerDrift(S, tynning, { andel: 1, seed: 3 })));
  const r2 = SF.beregnResultat(S, tynning, d2); const e2 = SF.endringer(S, tynning, r2);
  assert.ok(Math.abs(e2[0].delta - (r2.m3 - r1.m3)) < 0.2); SF.ajourfor(S, tynning, r2, d2);
  assert.ok(Math.abs(b3.volumDaa - Math.max(0, for_ - r2.m3 / b3.areal)) < 0.3, `${b3.volumDaa}`);
  assert.equal(tynning.status, 'utfort');
});

test('StanForD 2010: lesing av hpr fra maskin (Komatsu-format), hprz, thp, mom, fpr og ogr', async () => {
  const { S, kand, hogst } = stanfordPlan();
  const [lon, lat] = (() => { const g = kand[0].geometri; const r = (g.type === 'Polygon' ? g.coordinates : g.coordinates[0])[0]; const c = r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]); return MD.iGeometri(c, g) ? c : r[0]; })();
  // Utdrag med samme oppbygging som en hpr fra Komatsu MaxiXT (navnerom-prefiks, ukjent delobjekt, flere volumkategorier).
  const hpr = `<?xml version="1.0" encoding="utf-8"?><sf:HarvestedProduction xmlns:sf="urn:skogforsk:stanford2010" messageType="hpr" version="3.3" versionDate="2017-02-06" areaUnit="ha" diameterUnit="mm" lengthUnit="cm" volumeUnit="m3" weightUnit="kg">
    <sf:Machine machineCategory="Harvester"><sf:MachineKey>637151882044030000</sf:MachineKey><sf:MachineUserID>9013061272</sf:MachineUserID><sf:MachineBaseManufacturer>Komatsu Forest</sf:MachineBaseManufacturer><sf:MachineBaseModel>901XC-6</sf:MachineBaseModel>
    <sf:SpeciesGroupDefinition><sf:SpeciesGroupUserID agency="Seller">NO1_GRAN</sf:SpeciesGroupUserID><sf:SpeciesGroupName>GRAN</sf:SpeciesGroupName><sf:Extension><x>1</x></sf:Extension><sf:SpeciesGroupKey>446</sf:SpeciesGroupKey></sf:SpeciesGroupDefinition>
    <sf:ProductDefinition><sf:ProductKey>8015</sf:ProductKey><sf:ClassifiedProductDefinition><sf:ProductName>197 Massevirke</sf:ProductName><sf:ProductGroupName>Massevirke</sf:ProductGroupName><sf:ProductMatrixes><sf:ProductMatrixItem/></sf:ProductMatrixes></sf:ClassifiedProductDefinition></sf:ProductDefinition>
    <sf:ProductDefinition><sf:ProductKey>8019</sf:ProductKey><sf:ClassifiedProductDefinition><sf:ProductName>140 SCA Sagtømmer</sf:ProductName><sf:ProductGroupName>Tømmer</sf:ProductGroupName></sf:ClassifiedProductDefinition></sf:ProductDefinition>
    <sf:ObjectDefinition><sf:ObjectUserID agency="LoggingOrganisation">61221</sf:ObjectUserID><sf:ObjectName>Kjøpers objekt</sf:ObjectName><sf:ObjectKey>91</sf:ObjectKey><sf:SubObject><sf:SubObjectUserID agency="Other">abc</sf:SubObjectUserID><sf:SubObjectName>Sluttavvirkning</sf:SubObjectName><sf:SubObjectKey>184</sf:SubObjectKey></sf:SubObject></sf:ObjectDefinition>
    ${[0, 1, 2].map((i) => `<sf:Stem><sf:StemKey>${337463 + i}</sf:StemKey><sf:ObjectKey>91</sf:ObjectKey><sf:SubObjectKey>184</sf:SubObjectKey><sf:SpeciesGroupKey>446</sf:SpeciesGroupKey><sf:HarvestDate>2026-10-1${i}T08:00:00+02:00</sf:HarvestDate>
      <sf:StemCoordinates receiverPosition="Base machine position" coordinateReferenceSystem="WGS84"><sf:Latitude latitudeCategory="North">${lat + 0.01}</sf:Latitude><sf:Longitude longitudeCategory="East">${lon}</sf:Longitude><sf:Altitude>537</sf:Altitude></sf:StemCoordinates>
      <sf:StemCoordinates receiverPosition="Crane tip position when felling the tree" coordinateReferenceSystem="WGS84"><sf:Latitude latitudeCategory="North">${lat}</sf:Latitude><sf:Longitude longitudeCategory="East">${lon}</sf:Longitude><sf:Altitude>537</sf:Altitude></sf:StemCoordinates>
      <sf:Extension><sf:Extension>nested</sf:Extension></sf:Extension>
      <sf:SingleTreeProcessedStem><sf:DBH>456</sf:DBH><sf:StemDiameters><sf:DiameterValue diameterPosition="0">559</sf:DiameterValue></sf:StemDiameters>
        <sf:Log><sf:LogKey>1</sf:LogKey><sf:ProductKey>8019</sf:ProductKey><sf:LogVolume logVolumeCategory="m3 (price)" logMeasurementCategory="Machine">0.4589</sf:LogVolume><sf:LogVolume logVolumeCategory="m3sob" logMeasurementCategory="Machine">0.5095</sf:LogVolume><sf:LogVolume logVolumeCategory="m3sub" logMeasurementCategory="Machine">0.4500</sf:LogVolume></sf:Log>
        <sf:Log><sf:LogKey>2</sf:LogKey><sf:ProductKey>8015</sf:ProductKey><sf:LogVolume logVolumeCategory="m3sub" logMeasurementCategory="Machine">0.1000</sf:LogVolume></sf:Log>
      </sf:SingleTreeProcessedStem></sf:Stem>`).join('')}
    </sf:Machine></sf:HarvestedProduction>`;
  const mom = `<OperationalMonitoring xmlns="urn:skogforsk:stanford2010" messageType="mom" version="3.3"><Machine machineCategory="Harvester"><MachineBaseManufacturer>Komatsu Forest</MachineBaseManufacturer><ObjectDefinition><ObjectUserID>61221</ObjectUserID><ObjectKey>91</ObjectKey></ObjectDefinition>
    <CombinedMachineWorkTime><ObjectKey>91</ObjectKey><CombinedMachineRunTime><MachineRunTimeCategory>Processing</MachineRunTimeCategory><TimeLength>5400</TimeLength></CombinedMachineRunTime><CombinedMachineRunTime><MachineRunTimeCategory>Terrain travel</MachineRunTimeCategory><TimeLength>1800</TimeLength></CombinedMachineRunTime><OtherMachineData><FuelConsumption>31</FuelConsumption></OtherMachineData></CombinedMachineWorkTime></Machine></OperationalMonitoring>`;
  const thp = `<TotalHarvestedProduction xmlns="urn:skogforsk:stanford2010" messageType="thp" version="3.6"><Machine machineCategory="Harvester"><SpeciesGroupDefinition><SpeciesGroupName>Furu</SpeciesGroupName><SpeciesGroupKey>2</SpeciesGroupKey></SpeciesGroupDefinition><ProductDefinition><ProductKey>5</ProductKey><ClassifiedProductDefinition><ProductName>Furu sag</ProductName></ClassifiedProductDefinition></ProductDefinition>
    <ObjectDefinition><ObjectUserID>SkogIQ-O-2026-01</ObjectUserID><ObjectKey>1</ObjectKey><SubObject><SubObjectUserID>${kand[1].id}</SubObjectUserID><SubObjectKey>7</SubObjectKey></SubObject></ObjectDefinition>
    <Total><ObjectKey>1</ObjectKey><SubObjectKey>7</SubObjectKey><SpeciesGroupKey>2</SpeciesGroupKey><TotalNumberOfStems>40</TotalNumberOfStems><TotalStemVolume totalStemVolumeCategory="m3sub">22.5</TotalStemVolume><TotalLogs><ProductKey>5</ProductKey><TotalProductNumberOfLogs>80</TotalProductNumberOfLogs><TotalProductVolume totalProductVolumeCategory="m3sub">22.5</TotalProductVolume></TotalLogs></Total></Machine></TotalHarvestedProduction>`;
  const gz = new Uint8Array(zlib.gzipSync(Buffer.from(hpr)));
  const data = await SF.lesProduksjonsfiler([{ navn: 'K901.hprz', data: gz }, { navn: 'K901.mom', data: new TextEncoder().encode(mom) }]);
  const h = data.meldinger.find((m) => m.type === 'hpr');
  assert.equal(h.stammer.length, 3); assert.equal(h.maskiner[0].produsent, 'Komatsu Forest');
  const s0 = h.stammer[0]; assert.equal(s0.treslag, 'G'); assert.deepEqual(s0.pos, [lon, lat]); assert.equal(s0.fub, 0.55); assert.equal(s0.dato, '2026-10-10');
  assert.deepEqual(s0.stokker.map((l) => l.sortiment), ['sagtommer', 'massevirke']);
  const res = SF.beregnResultat(S, hogst, data);
  assert.equal(res.bestand.length, 1); assert.equal(res.bestand[0].bestandId, kand[0].id); assert.equal(res.stammer, 3);
  assert.deepEqual(res.andreObjekter, ['61221']); assert.equal(res.m3, 1.7); assert.equal(res.sortiment.sagtommer, 1.4);
  assert.deepEqual(res.drift, { timer: 2, drivstoff: 31 });
  // Bare thp (ingen posisjoner): summer per delobjekt.
  const d2 = await SF.lesProduksjonsfiler([{ navn: 'a.thp', data: new TextEncoder().encode(thp) }]);
  const r2 = SF.beregnResultat(S, hogst, d2); assert.equal(r2.bestand[0].bestandId, kand[1].id); assert.equal(r2.bestand[0].m3, 22.5); assert.equal(r2.treslag.F, 22.5); assert.equal(r2.bestand[0].dekning, null);
  // ogr med kjørespor og et nytt objekt registrert av føreren.
  const spor = MD.lagShapefile([{ geometri: { type: 'LineString', coordinates: [[lon, lat], [lon + 0.001, lat]] }, egenskaper: {} }], [{ navn: 'ID', type: 'C', lengde: 4 }], 'linje');
  const ny = MD.lagShapefile([{ geometri: { type: 'Point', coordinates: [lon, lat] }, egenskaper: { TYPE: 'kulturminne', ID: 'n1', BESKR: 'Steingard' } }, { geometri: { type: 'Point', coordinates: [lon, lat] }, egenskaper: { TYPE: 'livslopstre', ID: 'll1', BESKR: 'Kjent' } }], [{ navn: 'TYPE', type: 'C', lengde: 16 }, { navn: 'ID', type: 'C', lengde: 8 }, { navn: 'BESKR', type: 'C', lengde: 20 }], 'punkt');
  const ogr = `<ObjectGeographicalReport xmlns="urn:skogforsk:stanford2010" messageType="ogr"><GISLayer><GISFileName>spor.shp</GISFileName><TrackingFile>true</TrackingFile></GISLayer><GISLayer><GISFileName>hensynpkt.shp</GISFileName><GISFileModified>true</GISFileModified></GISLayer></ObjectGeographicalReport>`;
  const pakke = MD.lagZip([{ navn: 'x.ogr', data: ogr }, { navn: 'spor.shp', data: spor.shp }, { navn: 'spor.dbf', data: spor.dbf }, { navn: 'hensynpkt.shp', data: ny.shp }, { navn: 'hensynpkt.dbf', data: ny.dbf }, { navn: 'K901.hpr', data: hpr }]);
  const d3 = await SF.lesProduksjonsfiler([{ navn: 'maskin.zip', data: pakke }]);
  assert.equal(d3.spor.length, 1); const nye = SF.nyeHensyn(S, d3); assert.equal(nye.length, 1); assert.equal(nye[0].type, 'kulturminne');
  const r3 = SF.beregnResultat(S, hogst, d3); SF.ajourfor(S, hogst, r3, d3);
  assert.equal(SF.kartGeojson(hogst).features.filter((f) => f.properties.lag === 'spor').length, 1);
  assert.equal(hogst.status, 'pagar'); // bare ett av to bestand har stammer
  await assert.rejects(() => SF.lesProduksjonsfiler([{ navn: 'tom.txt', data: new TextEncoder().encode('hei') }]), /Fant ingen produksjonsfiler/);
});

test('Plan fra gnr/bnr: lang, smal eiendom – WMS-bildet holdes under NIBIOs grense, og feilsvar blir ikke «0 flater»', async () => {
  let T = null; let pc = null;
  try { T = await import('@turf/turf'); pc = (await import('polygon-clipping')).default; } catch { return; /* valgfritt i testmiljøet */ }
  // Som Øvre Eiker 2/1: ca. 2 × 6 km. Før ga fast bredde 2000 px en høyde på over 5000 px, og NIBIO svarte med feil.
  const g = (x, y) => utmTilGeo(216000 + x, 6628000 + y, 33);
  const teig = { type: 'Polygon', coordinates: [[g(0, 0), g(1800, 0), g(1800, 5600), g(0, 5600), g(0, 0)]] };
  const storrelser = [];
  const mock = (sr16Feil) => async (url) => {
    const u = new URL(url); const q = u.searchParams; const svar = (tekst) => ({ ok: true, status: 200, text: async () => tekst, json: async () => JSON.parse(tekst), arrayBuffer: async () => new ArrayBuffer(0) });
    if (u.host === 'api.kartverket.no') return svar(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: teig, properties: {} }] }));
    const unntak = (m) => svar(`<?xml version='1.0'?><ServiceExceptionReport version="1.1.1"><ServiceException>${m}</ServiceException></ServiceExceptionReport>`);
    if (q.get('REQUEST') === 'GetMap' && q.get('FORMAT') === 'kml') {
      const w = Number(q.get('WIDTH')); const h = Number(q.get('HEIGHT')); storrelser.push(Math.max(w, h));
      if (w > 4096 || h > 4096) return unntak('msWMSLoadGetMapParams(): WMS server error. Image size out of range, WIDTH and HEIGHT must be between 1 and 4096 pixels.');
      if (sr16Feil && u.pathname.endsWith('/sr16')) return unntak('Intern feil');
      return svar('<kml><Document></Document></kml>');
    }
    return svar('');
  };
  const k = { nr: '3314', navn: 'Øvre Eiker' };
  await genererPlan({ kommune: k, gnr: 2, bnr: 1 }, { turf: T, klipping: pc, hent: mock(false), iAar: 2026 }).catch(() => null);
  assert.ok(storrelser.length >= 3 && Math.max(...storrelser) <= 2000, `bildestørrelser ${storrelser}`);
  await assert.rejects(() => genererPlan({ kommune: k, gnr: 2, bnr: 1 }, { turf: T, klipping: pc, hent: mock(true), iAar: 2026 }), /NIBIO \(sr16\) svarte med feil: Intern feil/);
});

test('Hogstmaskindata mot SR16: HPR for planen, SR16-flater, diametergrense, hogst registrert av NIBIO, bestand og CSV', async () => {
  // To bestand side om side (200 × 200 m hver) og to SR16-flater som dekker hvert sitt bestand.
  const g = (x, y) => utmTilGeo(250000 + x, 6650000 + y, 33);
  const rekt = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]] });
  const S = { bestand: [{ id: 'bA', nr: '1', treslag: 'G', bonitet: 14, areal: 40, treantall: 80, geometri: rekt(0, 200, 0, 200) }, { id: 'bB', nr: '2', treslag: 'G', bonitet: 11, areal: 40, treantall: 60, geometri: rekt(200, 400, 0, 200) }] };
  // Stammer: hogst av den vestlige halvdelen i begge bestandene (100 × 200 m = 20 daa hver), 1 stamme per 12,5 m².
  let k = 0; const stammer = [];
  for (let x = 2.5; x < 100; x += 5) for (let y = 2.5; y < 200; y += 5) for (const ox of [0, 200]) for (const dy of [0, 2]) {
    const dbh = (++k % 10 === 0) ? 70 : 180; // 10 % under 8 cm
    stammer.push({ k: `m:${k}`, pos: g(ox + x, y + dy), dbh, fub: 0.3, treslag: 'G', dato: '2026-09-01', stokker: [] });
  }
  stammer.push({ k: 'utenfor', pos: g(-500, -500), dbh: 200, fub: 0.5, treslag: 'F', dato: '2026-09-02', stokker: [] });
  // SR16: flate 1 med 800 trær/ha ≥ 10 cm (= 1600 på 20 daa), flate 2 der NIBIO har registrert hogsten i 2026.
  const kmlPm = (id, r) => `<Placemark><name>SRVTRESLAG.${id}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${r.coordinates[0].map((p) => p.join(',')).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`;
  const gmlF = (gid, a) => `<SRVTRESLAG_feature><gid>${gid}</gid>${Object.entries(a).map(([k2, v]) => `<${k2}>${v}</${k2}>`).join('')}</SRVTRESLAG_feature>`;
  const attrA = { srtrean: 1200, srtrean_ge8: 900, srtrean_ge10: 800, srtrean_ge16: 500, srvolub: 250, srdiam_ge8: 19, srhoydem: 180, srbonitet: 14, gran_prosent: 90, furu_prosent: 5, lauv_prosent: 5, treslag_txt: 'grandominert', d3faar: 2022, hogst: '', areal_da: 40 };
  const urls = [];
  const hent = async (url) => { urls.push(url); const q = new URL(url).searchParams; const ok = (t) => ({ ok: true, status: 200, text: async () => t });
    if (q.get('REQUEST') === 'GetMap') return ok(`<kml><Document>${kmlPm(11, rekt(-5, 200, -5, 205))}${kmlPm(22, rekt(200, 405, -5, 205))}</Document></kml>`);
    return ok(`<msGMLOutput>${gmlF(11, attrA)}${gmlF(22, { ...attrA, srtrean_ge10: 0, hogst: 2026 })}</msGMLOutput>`); };
  const flater = await HS.hentSr16(HS.boksFor(stammer.filter((s) => s.pos)), { hent });
  assert.equal(flater.length, 2); assert.equal(flater[0].trean[10], 800); assert.equal(flater[1].hogst, 2026);
  assert.ok(urls.every((u) => { const q = new URL(u).searchParams; return Math.max(Number(q.get('WIDTH')), Number(q.get('HEIGHT'))) <= 2000; }));
  const res = HS.sammenlign(S, stammer, flater);
  const t = res.total;
  assert.equal(t.stammer, stammer.length); assert.ok(Math.abs(t.hogdDaa - 40.1) < 0.3, `${t.hogdDaa}`);
  // Bare flate 1 er sammenlignbar: 20 daa, 1600 hogde stammer, 90 % over 8 cm.
  assert.ok(Math.abs(t.smlDaa - 20) < 0.3, `${t.smlDaa}`);
  assert.equal(t.stammerTerskel[10], 1440); assert.equal(t.stammerTerskel[5], 1600);
  assert.ok(Math.abs(t.sr16[10] - 1600) < 30, `${t.sr16[10]}`);
  assert.ok(Math.abs(HS.andel(t, 10) - 0.9) < 0.02); assert.equal(HS.vurdering(t, 10).niva, 'ok');
  assert.equal(t.ruterEtterHogst > 0, true); assert.equal(res.utenforPlan, 1); assert.equal(t.ruterUtenSr16, 1);
  const fB = res.flater.find((f) => f.id === '22'); assert.match(fB.varsel.join(), /registrert hogsten \(2026\)/); assert.equal(HS.andel(fB, 10), null);
  assert.match(HS.vurdering(fB, 10).tekst, /oppdatert etter hogsten/);
  // Per bestand: planens treantall (per daa) på hogd areal sammenlignes med alle hogde stammer.
  const bB = res.bestand.find((b) => b.nr === '2'); assert.ok(Math.abs(bB.plan - 1200) < 20, `${bB.plan}`); assert.equal(bB.planStammer, 1600);
  assert.equal(res.bestand.length, 2); assert.ok(res.bestand[0].dbhSnitt > 16);
  // Diametergrense 16 cm og 5 cm.
  assert.equal(HS.vurdering(t, 16).niva, 'hoy'); // 1440 hogd mot 1000 i SR16
  // Kart og CSV.
  const gj = HS.kartGeojson(res, 10); assert.ok(gj.features.some((f) => f.properties.lag === 'hogd' && f.properties.niva === 'ok') && gj.features.some((f) => f.properties.niva === 'ukjent'));
  assert.match(HS.csv(res, 'bestand'), /"Bestand";"Treslag"[\s\S]*"1";"G";40;80;20;20;1600;1440;1600;90;/);
  assert.match(HS.csv(res, 'flater'), /"22";"grandominert";2022;2026;/);
  // Tynning: få stammer gir «uttak».
  const tynn = HS.sammenlign(S, stammer.filter((s, i) => i % 8 === 0), flater); assert.equal(HS.vurdering(tynn.total, 10).niva, 'uttak');
  // Fil uten hpr.
  await assert.rejects(() => HS.lesStammer([{ navn: 'a.thp', data: new TextEncoder().encode('<TotalHarvestedProduction xmlns="urn:skogforsk:stanford2010" messageType="thp"/>') }]), /thp/);
});

test('Tynning med HPR mot SR16: grunnflate før/etter, kvotient, diameterklasser, stikkveier fra maskinposisjon og krav', () => {
  const g = (x, y) => utmTilGeo(250000 + x, 6650000 + y, 33);
  const rekt = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]] });
  const b = { id: 'b1', nr: '7', treslag: 'G', bonitet: 14, areal: 40, treantall: 140, geometri: rekt(0, 200, 0, 200), tiltak: [{ type: 'tynning', status: 'planlagt' }] };
  const st = HS.simulerTynning(b, { dato: '2026-09-01' });
  assert.ok(st.length > 1500 && st.every((s) => s.basePos && s.dbh));
  const gHa = 1400 * (Math.PI / 4) * (0.17 ** 2 + 0.055 ** 2); // samme skog som simuleringen
  const fl = [HS.sr16Flate('1', rekt(-50, 250, -50, 250), { srtrean: 1400, srtrean_ge8: 1330, srtrean_ge10: 1250, srtrean_ge16: 780, srvolub: 180, srgrflate: gHa.toFixed(1), srhoydeo: 165, srbonitet: 14, gran_prosent: 80, furu_prosent: 8, lauv_prosent: 12, treslag_txt: 'grandominert', d3faar: 2023 })];
  const res = HS.sammenlign({ bestand: [b] }, st, fl);
  assert.ok(HS.erTynning(res, { bestand: [b] }));
  assert.ok(res.harBasePos && res.kran > 2 && res.kran < 10 && res.kart.stikkveier.length >= 8);
  const k = HS.tynning(res.total, { treslag: 'G' });
  assert.ok(Math.abs(k.uttakG - 0.3) < 0.03, `uttak ${k.uttakG}`); // simulert ca. 30 % av grunnflaten
  assert.ok(Math.abs(k.gFor - gHa) < 0.2 && Math.abs(k.gEtter - (k.gFor - k.gUttak)) < 0.11);
  assert.ok(k.kvotient > 0.7 && k.kvotient < 1, `kvotient ${k.kvotient}`); // nedenfra
  assert.ok(k.klasser[0].andel > k.klasser[3].andel, 'mer av de små trærne tatt');
  assert.ok(Math.abs(k.avstand - 22) < 3, `stikkveiavstand ${k.avstand}`); // simulert hver 22. m
  assert.ok(k.stikkveiAndel > 0.15 && k.stikkveiAndel < 0.22);
  const krit = Object.fromEntries(k.kriterier.map((c) => [c.id, c]));
  assert.equal(krit.uttak.ok, true); assert.equal(krit.form.ok, true); assert.equal(krit.stikkvei.ok, true); assert.equal(krit.tidspunkt.ok, true);
  assert.equal(krit.grunnflate.ok, false); assert.match(krit.grunnflate.krav, /26 m²\/ha/); // bonitet 14 ved 16,5 m: 26 m²/ha
  // Tette stikkveier (11 m) og kraftig uttak gir avvik.
  const tett = HS.sammenlign({ bestand: [b] }, HS.simulerTynning(b, { avstand: 11, uttak: 0.45 }), fl);
  const k2 = HS.tynning(tett.total); const kr2 = Object.fromEntries(k2.kriterier.map((c) => [c.id, c]));
  assert.equal(kr2.stikkvei.ok, false); assert.equal(kr2.uttak.ok, false);
  // GPS-flakking når maskinen står stille teller ikke som kjøring.
  const stille = Array.from({ length: 40 }, (_, i) => ({ basePos: g(100 + (i % 2) * 1.5, 100 + (i % 3)), pos: g(105, 100) }));
  assert.equal(HS.stikkveier(stille).lengde, 0);
  assert.equal(HS.grunnflateGrense(11), 24); assert.equal(HS.grunnflateGrense(17), 28);
});

test('Virtuell skog: minikart med posisjon, blikkretning, gangretning, spor og bestand', () => {
  // Kompass og retning (x = øst, y = nord)
  assert.equal(MK.retningGrader(0, 1), 0); assert.equal(MK.retningGrader(1, 0), 90); assert.equal(MK.retningGrader(0, -1), 180); assert.equal(MK.retningGrader(-1, 0), 270);
  assert.equal(MK.kompassTekst(44), 'NØ 44°'); assert.equal(MK.kompassTekst(359.6), 'N 0°'); assert.equal(MK.kompassTekst(225), 'SV 225°');
  assert.equal(MK.malestokk(80), 50); assert.equal(MK.malestokk(40), 20);
  // Projeksjon: nord opp – punkt 10 m nord havner rett over midten; blikket opp – det du ser mot havner over midten.
  const P = MK.projeksjon({ x: 0, y: 0, radius: 50, storrelse: 200 });
  assert.deepEqual(P([0, 10]).map(Math.round), [100, 80]); assert.deepEqual(P([10, 0]).map(Math.round), [120, 100]);
  const Q = MK.projeksjon({ x: 0, y: 0, radius: 50, storrelse: 200, retning: 90, nordOpp: false });
  assert.deepEqual(Q([10, 0]).map(Math.round), [100, 80]); // øst er opp når du ser mot øst
  // Spor og gangretning: står stille → ingen retning; går nordøstover → ca. 45°.
  const sp = MK.lagSpor();
  for (let i = 0; i < 5; i++) sp.legg(0.2 * (i % 2), 0.1 * (i % 2)); assert.equal(sp.bevegelse(0.2, 0.1), null); assert.equal(sp.punkter.length, 1);
  for (let i = 1; i <= 10; i++) sp.legg(i, i); assert.ok(Math.abs(sp.bevegelse(10, 10) - 45) < 1);
  // Tegning på et falskt lerret: synlige bestand og veier, uthevet bestand og målestokk.
  const kall = []; const ctx = new Proxy({}, { get: (_, k) => (k in ctx2 ? ctx2[k] : (...a) => kall.push([k, ...a])), set: (_, k, v) => { ctx2[k] = v; kall.push(['=' + String(k), v]); return true; } }); const ctx2 = {};
  const rekt = (x0, x1, y0, y1) => [[[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]];
  const mk = MK.lagMinikart({ bestand: [{ id: 'a', nr: '12', mp: rekt(-40, 0, -40, 40) }, { id: 'b', nr: '13', mp: rekt(0, 40, -40, 40) }, { id: 'c', nr: '99', mp: rekt(900, 950, 900, 950) }], veier: [{ linje: [[-50, 5], [50, 5]], flate: 'sti' }], bekker: [{ linje: [[0, -50], [0, 50]] }] });
  const syn = mk.tegn(ctx, { x: -10, y: 0, retning: 30, bevegelse: 30, spor: sp.punkter, herBid: 'a', radius: 80, storrelse: 384 });
  assert.deepEqual(syn.bestand, ['12', '13']); assert.equal(syn.veier, 1);
  assert.ok(kall.some((k) => k[0] === 'fillText' && k[1] === '12') && kall.some((k) => k[0] === 'fillText' && k[1] === '50 m') && kall.some((k) => k[0] === 'fillText' && k[1] === 'N'));
  assert.ok(kall.some((k) => k[0] === '=strokeStyle' && k[1] === '#c25e10'), 'bestandet du står i er uthevet');
});

test('Bratthet: helning fra høydedata, klasser for drivbarhet, flater, andel per bestand og minikart', async () => {
  // Klasser og grader
  assert.equal(BR.klasseFor(20).id, 'lett'); assert.equal(BR.klasseFor(33).id, 'bratt'); assert.equal(BR.klasseFor(49.9).id, 'bratt');
  assert.equal(BR.klasseFor(50).id, 'svart'); assert.equal(BR.klasseFor(80).id, 'vinsj'); assert.equal(BR.klasseFor(120).id, 'taubane');
  assert.equal(BR.klasseFor(50).drivbar, false); assert.equal(BR.klasseFor(40).drivbar, true);
  assert.equal(Math.round(BR.grader(100)), 45); assert.equal(Math.round(BR.grader(33)), 18);
  assert.match(BR.tekst(62), /62 % \(32°\) – spesialdrift · bratt nok for snøskred/);
  // Helning i et rutenett: plan med 60 % stigning mot nord (z = 0,6·y), 10 m mellom punktene
  const nx = 6; const ny = 5; const z = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(0.6 * j * 10);
  const h = BR.helning(z, nx, ny, 10); assert.ok(h.every((v) => Math.abs(v - 60) < 1e-9));
  const h2 = BR.helning(z.map((v, k) => (k === 7 ? NaN : v)), nx, ny, 10); assert.equal(h2[8], null); // manglende nabo
  // Rutenett og henting: et område 200 × 100 m der vestre halvdel er flat og østre halvdel er bratt (70 %)
  const g = (x, y) => utmTilGeo(300000 + x, 6700000 + y, 33);
  const rekt = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]] });
  const omr = rekt(0, 200, 0, 100);
  const nett = BR.rutenett(omr, { maksPunkter: 6000, kant: 0 }); assert.equal(nett.d, 10); assert.ok(nett.punkter.length <= 6000);
  assert.ok(BR.rutenett(rekt(0, 5000, 0, 5000)).d > 80); // store eiendommer får grovere nett
  const hoyde = ([lon, lat]) => { const [x] = geoTilUtm(lon, lat, 33); const lx = x - 300000; return lx < 100 ? 0 : 0.7 * (lx - 100); };
  let kall = 0; const br = await BR.hentBratthet(omr, { hentHoyder: async (pts) => { kall++; return pts.map(hoyde); } });
  assert.equal(kall, 1); assert.equal(br.d, 10);
  const fl = BR.flater(br); assert.ok(fl.svart && !fl.taubane, Object.keys(fl).join());
  // Bestandene: vest (flatt) og øst (bratt)
  const vest = BR.statistikk(br, rekt(10, 80, 10, 90), punktIGeometri); const ost = BR.statistikk(br, rekt(120, 190, 10, 90), punktIGeometri);
  assert.equal(vest.ikkeDrivbar, 0); assert.equal(BR.vurdering(vest).niva, 'lett');
  assert.equal(ost.ikkeDrivbar, 1); assert.equal(BR.vurdering(ost).niva, 'svart'); assert.match(BR.vurdering(ost).tekst, /100 % av arealet er brattere enn 50 %/);
  await assert.rejects(() => BR.hentBratthet(omr, { hentHoyder: async (pts) => pts.map(() => null) }), /høydedata/);
  // Minikartet tegner bratte ruter
  const kall2 = []; const ctx = new Proxy({}, { get: (_, k) => (k in c2 ? c2[k] : (...a) => kall2.push([k, ...a])), set: (_, k, v) => { c2[k] = v; kall2.push(['=' + String(k), v]); return true; } }); const c2 = {};
  const pst = []; for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) pst.push(i < 5 ? 10 : 65);
  const mk = MK.lagMinikart({ bratthet: { x0: -50, y0: -50, d: 10, nx: 11, ny: 11, pst }, farge: (p) => BR.klasseFor(p)?.farge });
  const syn = mk.tegn(ctx, { x: 0, y: 0, radius: 80, storrelse: 256 });
  assert.equal(syn.bratt, 66); assert.ok(kall2.some((k) => k[0] === '=fillStyle' && k[1] === '#ef8a2c'));
});

test('Markfuktighet: NIBIO-fargene til rutenett, klasse i punkt, andel per bestand, vurdering og minikart', async () => {
  // Syntetisk WMS-bilde 100 × 100 px over 200 × 200 m: vestre halvdel svært vått (0–25 cm), en bekk (vann) i x = 60–62 px,
  // et fuktig belte øverst (nord), resten tørt (gjennomsiktig).
  const w = 100; const h = 100; const data = new Uint8ClampedArray(w * h * 4);
  const sett = (c, r, rgb, a = 255) => { const o = (r * w + c) * 4; data[o] = rgb[0]; data[o + 1] = rgb[1]; data[o + 2] = rgb[2]; data[o + 3] = a; };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (c < 50) sett(c, r, [0, 0, 255]); else if (c >= 60 && c < 62) sett(c, r, [0, 0, 128]); else if (r < 10) sett(c, r, [0, 191, 255]); else sett(c, r, [0, 0, 0], 0);
  }
  const bilde = { w, h, data };
  const g = MF.tilRutenett(bilde, [1000, 2000, 1200, 2200], 10);
  assert.equal(g.nx, 20); assert.equal(g.ny, 20); assert.equal(g.d, 10);
  assert.equal(MF.klasseI(g, 1050, 2100), 'd0'); assert.equal(MF.klasseI(g, 1150, 2100), null); // tørt øst
  assert.equal(MF.klasseI(g, 1122, 2100), 'vann'); // bekken (2 px) forsvinner ikke i 10 m-rutene
  assert.equal(MF.klasseI(g, 1150, 2195), 'd50'); // fuktig belte i nord (bildets øverste rader)
  assert.equal(MF.klasseI(g, 5000, 5000), null);
  assert.match(MF.tekst('d0'), /Svært vått: grunnvann 0–0,25 m/); assert.match(MF.tekst(null), /Tørt/);
  assert.match(MF.url([0, 0, 2000, 2000], 500, 500), /markfuktighetsklasser.*WIDTH=500&HEIGHT=500/);
  // Henting med falsk dekoder og per bestand (ruter på 2 km)
  const vr = await MF.hent([1000, 2000, 1200, 2200], { dekod: async (u) => { assert.match(u, /BBOX=1000\.0,2000\.0,1200\.0,2200\.0/); return bilde; }, celle: 10 });
  assert.equal(vr.k.filter((k) => k === 'd0').length, 200);
  const gU = (x, y) => utmTilGeo(x, y, 33); const rekt = (x0, x1, y0, y1) => ({ type: 'Polygon', coordinates: [[gU(x0, y0), gU(x1, y0), gU(x1, y1), gU(x0, y1), gU(x0, y0)]] });
  const rute = 2000; const stort = new Uint8ClampedArray(500 * 500 * 4); // 4 m piksler, vestre halvdel av ruta svært våt
  for (let r = 0; r < 500; r++) for (let c = 0; c < 500; c++) { const o = (r * 500 + c) * 4; if (c < 250) { stort[o + 2] = 255; stort[o + 3] = 255; } }
  const st = await MF.perBestand([{ id: 'v', geometri: rekt(300100, 300400, 6700100, 6700400) }, { id: 'o', geometri: rekt(301500, 301800, 6700100, 6700400) }], { dekod: async () => ({ w: 500, h: 500, data: stort }), rute });
  assert.equal(st.get('v').andeler.d0, 1); assert.equal(st.get('o').andeler.torr, 1);
  assert.equal(MF.vurdering(st.get('v')).niva, 'svart'); assert.match(MF.vurdering(st.get('v')).tekst, /100 % av arealet har grunnvann nærmere enn 25 cm/);
  assert.equal(MF.vurdering(st.get('o')).niva, 'torr');
  assert.equal(MF.vurdering({ andeler: { d25: 0.3, torr: 0.7 }, vat: 0.3 }).niva, 'vat');
  // Minikartet tegner våt mark under brattheten
  const kall = []; const ctx = new Proxy({}, { get: (_, k) => (k in c2 ? c2[k] : (...a) => kall.push([k, ...a])), set: (_, k, v) => { c2[k] = v; kall.push(['=' + String(k), v]); return true; } }); const c2 = {};
  const lok = { ...g, x0: g.x0 - 1100, y0: g.y0 - 2100 };
  const syn = MK.lagMinikart({ fukt: lok, fuktFarge: (k) => (k && k !== 'd75' ? MF.klasse(k).farge : null) }).tegn(ctx, { x: 0, y: 0, radius: 80, storrelse: 256 });
  assert.ok(syn.fukt > 150); assert.ok(kall.some((k) => k[0] === '=fillStyle' && k[1] === '#0000ff'));
});

test('Registrering: e-post som brukernavn, hashet passord, innlogging, konto, sperring, bruksstatistikk og admin', async () => {
  const { lagInnlogging, innloggingApi, krevInnlogging, hashPassord, lagBrukerlager } = await import('../auth.js');
  const { mkdtempSync, readFileSync: les, rmSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  let tid = Date.UTC(2026, 9, 31, 10); const mappe = mkdtempSync(join(tmpdir(), 'skogiq-')); const fil = join(mappe, 'brukere.json');
  const inn = lagInnlogging({ registrering: true, fil, admin: 'trond,sjef@example.no', bruker: 'trond', passord: 'skog-og-mark', naa: () => tid });
  assert.ok(inn.aktiv && inn.registrering && inn.permanent && !inn.epostAktiv);
  const h1 = hashPassord('abc12345'); const h2 = hashPassord('abc12345'); assert.notEqual(h1.hash, h2.hash); assert.equal(hashPassord('abc12345', h1.salt).hash, h1.hash);
  // Brukernavnet er e-postadressen
  assert.match(inn.registrer('1', { bruker: 'kari', passord: 'langtpassord' }).feil, /e-postadressen/);
  assert.equal(inn.registrer('1', { bruker: 'kari@example.no', passord: 'kort' }).status, 400);
  assert.equal(inn.registrer('1', { bruker: 'kari@example.no', passord: 'kari2026!!' }).status, 400, 'passord med e-postnavnet');
  assert.equal(inn.registrer('1', { bruker: 'Kari@Example.no', passord: 'skogen-2026', navn: 'Kari Skog' }).status, 400, 'rolle er obligatorisk');
  assert.equal(inn.registrer('1', { bruker: 'Kari@Example.no', passord: 'skogen-2026', vilkar: PV_VILKAR.versjon, roller: ['tulling'] }).status, 400, 'ukjent rolle');
  assert.ok(inn.registrer('1', { bruker: 'Kari@Example.no', passord: 'skogen-2026', navn: 'Kari Skog', vilkar: PV_VILKAR.versjon, roller: ['skogeier', 'Innkjoper', 'skogeier'] }).ok);
  assert.deepEqual(inn.lager.hent('kari@example.no').profil.roller, ['skogeier', 'innkjoper'], 'roller renses og lagres i profilen');
  assert.deepEqual(inn.meg('kari@example.no').roller, ['skogeier', 'innkjoper']);
  assert.equal(inn.lagreProfil('kari@example.no', { navn: 'Kari Skog', roller: [] }).status, 400, 'kan ikke fjerne alle roller');
  assert.deepEqual(inn.lagreProfil('kari@example.no', { navn: 'Kari Skog', roller: ['entreprenor', 'offentlig'] }).profil.roller, ['entreprenor', 'offentlig']);
  assert.deepEqual(inn.lagreProfil('kari@example.no', { navn: 'Kari Skog', telefon: '900 00 000' }).profil.roller, ['entreprenor', 'offentlig'], 'andre profilendringer beholder rollene');
  assert.equal(inn.registrer('2', { bruker: 'kari@example.no', passord: 'annet-passord' }).status, 409, 'opptatt');
  assert.equal(inn.registrer('1', { bruker: 'sjef@example.no', passord: 'noe-passord-1' }).status, 403, 'administratornavn er reservert');
  const kari = inn.lager.hent('kari@example.no'); assert.equal(kari.visning, 'Kari Skog'); assert.equal(kari.epost, 'kari@example.no'); assert.ok(kari.hash && kari.salt && !JSON.stringify(kari).includes('skogen-2026'));
  assert.equal(inn.lager.hent(inn.registrer('3', { bruker: 'ola.nordmann@example.no', passord: 'granskog-11', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }).bruker).visning, 'ola.nordmann');
  // Innlogging med e-post (store/små bokstaver) og med eldre brukernavn
  assert.ok(inn.sjekk('1', 'KARI@example.no', 'skogen-2026').ok); assert.ok(!inn.sjekk('1', 'kari@example.no', 'feil').ok);
  assert.ok(inn.erAdmin('trond') && !inn.erAdmin('kari@example.no')); assert.ok(inn.sjekk('1', 'trond', 'skog-og-mark').ok);
  const t = inn.lagToken('kari@example.no'); assert.equal(inn.lesToken(t).u, 'kari@example.no');
  // Min konto: e-post på administratoren (eldre brukernavn), så han kan logge inn med e-post og bruke «glemt passord»
  assert.equal(inn.byttPassord('trond', 'feil', undefined, 'trond@example.no').status, 401);
  assert.equal(inn.byttPassord('trond', 'skog-og-mark', undefined, 'kari@example.no').status, 409, 'e-post brukt av en annen');
  assert.ok(inn.byttPassord('trond', 'skog-og-mark', undefined, 'trond@example.no').ok); assert.ok(inn.sjekk('1', 'trond@example.no', 'skog-og-mark').ok, 'innlogging med e-post');
  const tTrond = inn.lagToken('trond'); assert.ok(inn.lesToken(tTrond), 'bare e-post endret: økten gjelder fortsatt');
  // Passordbytte gjør gamle økter ugyldige
  assert.ok(inn.byttPassord('kari@example.no', 'skogen-2026', 'nytt-passord1').ok); assert.equal(inn.lesToken(t), null); assert.ok(inn.sjekk('1', 'kari@example.no', 'nytt-passord1').ok);
  // Bruk
  inn.bruk('kari@example.no', 'side'); inn.bruk('kari@example.no', 'aktiv'); inn.bruk('kari@example.no', 'aktiv'); inn.bruk('kari@example.no', 'fane', 'tiltak'); inn.bruk('kari@example.no', 'fane', 'tiltak'); inn.bruk('kari@example.no', 'fane', 'veier'); inn.bruk('ukjent', 'side');
  tid += 86400000; inn.bruk('kari@example.no', 'side'); inn.bruk('trond', 'aktiv');
  const o = inn.oversikt({ antallDager: 7 });
  assert.equal(o.totalt, 3); assert.equal(o.aktiveIdag, 2);
  const ko = o.brukere.find((b) => b.bruker === 'kari@example.no'); assert.equal(ko.aktiveDager, 2); assert.equal(ko.sider, 2); assert.equal(ko.minutter, 2); assert.deepEqual(ko.faner, { tiltak: 2, veier: 1 });
  assert.ok(!JSON.stringify(o).includes('"hash"') && !JSON.stringify(o).includes('salt'));
  // Sperring
  const t2 = inn.lagToken('kari@example.no');
  assert.equal(inn.endreBruker('trond', 'trond', 'sperr').status, 400);
  assert.ok(inn.endreBruker('trond', 'kari@example.no', 'sperr').ok); assert.equal(inn.lesToken(t2), null); assert.ok(inn.sjekk('5', 'kari@example.no', 'nytt-passord1').blokkert);
  assert.ok(inn.endreBruker('trond', 'kari@example.no', 'aapne').ok); assert.ok(inn.sjekk('5', 'kari@example.no', 'nytt-passord1').ok);
  // Lagret og lest inn igjen
  inn.lager.flush(); assert.ok(JSON.parse(les(fil, 'utf8')).brukere['kari@example.no']);
  const inn2 = lagInnlogging({ registrering: true, fil, admin: 'trond', naa: () => tid }); assert.ok(inn2.sjekk('1', 'kari@example.no', 'nytt-passord1').ok); assert.equal(inn2.lesToken(inn.lagToken('trond')).u, 'trond');
  // Grenser og kode
  for (let i = 0; i < 5; i++) inn.registrer('7.7.7.7', { bruker: `spam${i}@example.no`, passord: 'passord-123', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] });
  assert.equal(inn.registrer('7.7.7.7', { bruker: 'spam9@example.no', passord: 'passord-123', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }).status, 429);
  const medKode = lagInnlogging({ registrering: true, kode: 'SKOG2026', naa: () => tid }); assert.ok(medKode.kodeKreves && !medKode.permanent);
  assert.equal(medKode.registrer('1', { bruker: 'ola@example.no', passord: 'passord-123' }).status, 403); assert.ok(medKode.registrer('1', { bruker: 'ola@example.no', passord: 'passord-123', kode: 'SKOG2026', vilkar: PV_VILKAR.versjon, roller: ['offentlig'] }).ok);
  // HTTP
  const res = () => { const r = { status: 0, hoder: {}, kropp: '', writeHead(st, hd = {}) { r.status = st; r.hoder = hd; }, end(b = '') { r.kropp = String(b); r.ferdig?.(); } }; return r; };
  const req = (metode, url, { hoder = {}, kropp = null } = {}) => { const h = {}; return { method: metode, url, headers: { host: 'skogiq.test', ...hoder }, socket: { remoteAddress: '3.3.3.3' }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(kropp)); f(); }, 0); }, destroy() {} }; };
  const api = (q, i = inn) => new Promise((ok) => { const r = res(); r.ferdig = () => ok(r); if (!innloggingApi(i, q, r, new URL(q.url, 'http://x').pathname)) ok(null); });
  const ny = await api(req('POST', '/api/registrer', { kropp: JSON.stringify({ bruker: 'per@example.no', passord: 'granskog-77', navn: 'Per', vilkar: PV_VILKAR.versjon, roller: ['entreprenor'] }) })); assert.equal(ny.status, 201);
  const { token, admin } = JSON.parse(ny.kropp); assert.ok(token); assert.equal(admin, false);
  const meg = JSON.parse((await api(req('GET', '/api/meg', { hoder: { authorization: `Bearer ${token}` } }))).kropp); assert.equal(meg.navn, 'Per'); assert.equal(meg.epost, 'per@example.no'); assert.equal(meg.epost === 'per@example.no' && meg.registrering, true);
  assert.equal((await api(req('POST', '/api/bruk', { hoder: { authorization: `Bearer ${token}` }, kropp: JSON.stringify({ type: 'fane', detalj: 'karbon' }) }))).status, 200);
  assert.equal((await api(req('GET', '/api/admin/oversikt', { hoder: { authorization: `Bearer ${token}` } }))).status, 403);
  const adminToken = inn.lagToken('trond');
  assert.equal(JSON.parse((await api(req('GET', '/api/admin/oversikt?dager=14', { hoder: { authorization: `Bearer ${adminToken}` } }))).kropp).dager.length, 14);
  // Glemt passord uten e-posttjeneste: samme svar uansett, forespørselen vises for administrator
  const g1 = JSON.parse((await api(req('POST', '/api/glemt', { kropp: JSON.stringify({ epost: 'per@example.no' }) }))).kropp);
  const g2 = JSON.parse((await api(req('POST', '/api/glemt', { kropp: JSON.stringify({ epost: 'finnes.ikke@example.no' }) }))).kropp);
  assert.deepEqual(g1, g2); assert.deepEqual(g1, { ok: true, epost: false });
  assert.ok(inn.oversikt().brukere.find((b) => b.bruker === 'per@example.no').glemt);
  const ln = JSON.parse((await api(req('POST', '/api/admin/bruker', { hoder: { authorization: `Bearer ${adminToken}`, 'x-forwarded-proto': 'https' }, kropp: JSON.stringify({ bruker: 'per@example.no', handling: 'lenke' }) }))).kropp);
  assert.match(ln.lenke, /^https:\/\/skogiq\.test\/logginn\.html#tilbakestill=[\w-]{20,}$/); assert.equal(ln.epost, 'per@example.no');
  const rt = ln.lenke.split('=')[1];
  assert.equal((await api(req('POST', '/api/tilbakestill', { kropp: JSON.stringify({ token: rt, passord: 'kort' }) }))).status, 400);
  assert.equal((await api(req('POST', '/api/tilbakestill', { kropp: JSON.stringify({ token: 'feil-token', passord: 'nytt-passord-9' }) }))).status, 400);
  const tb = await api(req('POST', '/api/tilbakestill', { kropp: JSON.stringify({ token: rt, passord: 'nytt-passord-9' }) })); assert.equal(tb.status, 200); assert.equal(JSON.parse(tb.kropp).bruker, 'per@example.no');
  assert.equal(inn.lesToken(token), null, 'gamle økter ugyldige'); assert.ok(inn.sjekk('1', 'per@example.no', 'nytt-passord-9').ok);
  assert.ok(!inn.oversikt().brukere.find((b) => b.bruker === 'per@example.no').glemt, 'forespørselen er borte');
  assert.equal((await api(req('POST', '/api/tilbakestill', { kropp: JSON.stringify({ token: rt, passord: 'enda-et-pw-1' }) }))).status, 400, 'lenken kan brukes én gang');
  // Glemt passord med e-posttjeneste: lenke sendes til e-posten, gyldig én time
  const sendt = []; const medEpost = lagInnlogging({ registrering: true, naa: () => tid, sendEpost: async (m) => { sendt.push(m); } });
  medEpost.registrer('1', { bruker: 'lise@example.no', passord: 'bjorkeskog-1', navn: 'Lise', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] });
  const g3 = JSON.parse((await api(req('POST', '/api/glemt', { kropp: JSON.stringify({ epost: 'LISE@example.no' }) }), medEpost)).kropp); assert.deepEqual(g3, { ok: true, epost: true });
  assert.equal(sendt.length, 1); assert.equal(sendt[0].til, 'lise@example.no'); assert.match(sendt[0].tekst, /Hei Lise![\s\S]*logginn\.html#tilbakestill=/);
  await api(req('POST', '/api/glemt', { kropp: JSON.stringify({ epost: 'ukjent@example.no' }) }), medEpost); assert.equal(sendt.length, 1, 'ingen e-post til ukjente');
  const lt = sendt[0].tekst.match(/tilbakestill=([\w-]+)/)[1];
  tid += 61 * 60000; assert.match(medEpost.tilbakestill(lt, 'nytt-pw-123').feil, /utløpt/); tid -= 61 * 60000;
  assert.ok(medEpost.tilbakestill(lt, 'nytt-pw-123').ok);
  for (let i = 0; i < 6; i++) await medEpost.glemt('6.6.6.6', 'lise@example.no', (x) => x); assert.equal((await medEpost.glemt('6.6.6.6', 'lise@example.no', (x) => x)).status, 429);
  // Beskyttelse
  const sjekk = (q) => { const r = res(); return krevInnlogging(inn, q, r, new URL(q.url, 'http://x').pathname) ? r : null; };
  for (const fri of ['/api/registrer', '/api/glemt', '/api/tilbakestill']) assert.equal(sjekk(req('POST', fri)), null, fri);
  const kariT = inn.lagToken('kari@example.no');
  assert.equal(sjekk(req('GET', '/admin.html', { hoder: { accept: 'text/html', authorization: `Bearer ${kariT}` } })).hoder.Location, '/');
  assert.equal(sjekk(req('GET', '/admin.html', { hoder: { accept: 'text/html', authorization: `Bearer ${adminToken}` } })), null);
  rmSync(mappe, { recursive: true, force: true });
  assert.ok(lagBrukerlager().permanent === false);
});

test('Velkomst: hilsen med navn, humor etter været, vær og driftsråd, og motiverende tekst om tiltakene', async () => {
  const VK = await import('../js/velkommen.js');
  const d = new Date(2026, 9, 31, 8, 30);
  assert.equal(VK.fornavn('Trond Harald Sand'), 'Trond'); assert.equal(VK.fornavn('kari.skog@example.no'), 'Kari'); assert.equal(VK.fornavn(''), '');
  assert.equal(VK.hilsen('Trond Harald Sand', d), 'God morgen, Trond!'); assert.equal(VK.hilsen('kari@x.no', new Date(2026, 9, 31, 19)), 'God kveld, Kari!');
  const regn = { ok: true, temp: 6, vind: 4, vindFra: 200, symbol: 'rain', nedbor: 1.4 }; const frost = { ok: true, temp: -6, vind: 2, vindFra: 0, symbol: 'clearsky_day', nedbor: 0 };
  assert.equal(VK.vaerType(regn, d), 'regn'); assert.equal(VK.vaerType(frost, d), 'sol'); assert.equal(VK.vaerType({ ok: true, temp: -1, nedbor: 0.5, symbol: 'snow' }, d), 'sno'); assert.equal(VK.vaerType(null), 'ukjent');
  assert.equal(VK.humor(regn, { bruker: 'a', dato: d }), VK.humor(regn, { bruker: 'a', dato: d }), 'samme tekst hele dagen');
  assert.match(VK.humor(regn, { bruker: 'a', dato: d }), /[Rr]egn|[Vv]åt/);
  assert.match(VK.vaerLinje(regn, 'Demoskogen'), /^Demoskogen nå: 6 °C · /);
  assert.match(VK.driftsraad(frost), /Frost i bakken/); assert.match(VK.driftsraad(regn), /Mye nedbør/); assert.equal(VK.driftsraad({ ok: true, temp: 10, vind: 3, nedbor: 0 }), '');
  // Tiltak
  assert.match(VK.tiltakTekst({ bestand: [] }).tekst, /Lag en skogbruksplan/);
  const S = { bestand: [
    { id: 'a', nr: '5', areal: 12, tiltak: [{ id: 't1', type: 'tynning', aar: 2025, status: 'planlagt', prioritet: 1 }] },
    { id: 'b', nr: '7', areal: 20, tiltak: [{ id: 't2', type: 'tynning', aar: 2026, status: 'planlagt' }, { id: 't3', type: 'planting', aar: 2026, status: 'planlagt' }] },
    { id: 'c', nr: '9', areal: 8, tiltak: [{ id: 't4', type: 'ungskogpleie', aar: 2030, status: 'planlagt' }, { id: 't5', type: 'sluttavvirkning', aar: 2026, status: 'utfort', utfortDato: '2026-03-01' }] },
  ] };
  const tt = VK.tiltakTekst(S, 2026);
  assert.match(tt.tekst, /I år står 2 tynning og 1 planting på planen \(52 daa\)\. 1 av dem har ventet siden 2025\. Start med tynning i bestand 5/);
  assert.match(tt.tekst, /1 tiltak unna i år/); assert.equal(tt.antall, 3);
  const ferdig = VK.tiltakTekst({ bestand: [{ id: 'c', nr: '9', tiltak: [{ type: 'ungskogpleie', aar: 2030, status: 'planlagt' }] }] }, 2026);
  assert.match(ferdig.tekst, /Ingenting står på planen for i år\. Neste er ungskogpleie i bestand 9 i 2030/);
  const v = VK.lagVelkomst({ navn: 'Trond Harald Sand', bruker: 'trond', S, v: frost, sted: 'Demoskogen', dato: d });
  assert.equal(v.tittel, 'God morgen, Trond!'); assert.ok(v.humor && v.vaer && v.raad && v.tiltak.tekst);
  assert.equal(VK.lagVelkomst({ navn: 'x' }).vaer, '');
});

test('Arealplan: koder, grupper og hensynssoner', () => {
  assert.equal(AP.gruppeFor('5100'), 'lnfr'); assert.equal(AP.gruppeFor('5112'), 'lnfr'); assert.equal(AP.gruppeFor('5220'), 'spredt');
  assert.equal(AP.gruppeFor('1110'), 'bolig'); assert.equal(AP.gruppeFor('1120'), 'fritid'); assert.equal(AP.gruppeFor('1201'), 'rastoff');
  assert.equal(AP.gruppeFor('2011'), 'samferdsel'); assert.equal(AP.gruppeFor('3040'), 'gronn'); assert.equal(AP.gruppeFor('5300'), 'vern');
  assert.equal(AP.gruppeFor('6001'), 'vann'); assert.equal(AP.gruppeFor('210'), 'lnfr'); assert.equal(AP.gruppeFor('150'), 'fritid'); assert.equal(AP.gruppeFor('650'), 'vern'); assert.equal(AP.gruppeFor(''), 'annet');
  assert.equal(AP.formalInfo('1120').navn, 'Fritidsbebyggelse'); assert.equal(AP.formalInfo('5112').navn, 'Skogbruk');
  assert.equal(AP.kortFormalNavn(AP.formalInfo('5100').navn), 'LNFR – landbruk, natur og friluftsliv');
  assert.match(AP.formalInfo('9999').navn, /9999/);
  assert.equal(AP.hensynKode({ fare: '310', hensynSonenavn: 'H310_5' }), 310);
  assert.equal(AP.hensynKode({ hensynSonenavn: 'H 320' }), 320);
  assert.equal(AP.hensynKode({ angittHensyn: '560' }), 560);
  assert.equal(AP.hensynKode({ reguleringsformål: '646' }), 110);
  assert.equal(AP.hensynKode({ reguleringsformål: '520' }), 390);
  assert.equal(AP.hensynKode({}), null);
  assert.equal(AP.hensynInfo(720).alvor, 2); assert.equal(AP.hensynInfo(311).navn, 'Ras- og skredfare'); assert.match(AP.hensynInfo(null).navn, /Bestemmelse/);
  // UTFGrid-tegn: hopper over " og \
  assert.equal(AP.utfIndeks(' '), 0); assert.equal(AP.utfIndeks('!'), 1); assert.equal(AP.utfIndeks('#'), 2); assert.equal(AP.utfIndeks(']'), 59);
  const r = AP.rutenettFor({ type: 'Polygon', coordinates: [[[10, 60], [10.02, 60], [10.02, 60.01], [10, 60.01], [10, 60]]] }, { margin: 0 });
  assert.equal(r.w % 4, 0); assert.ok(Math.abs(r.celleM.x - 10) < 1 && Math.abs(r.celleM.y - 10) < 1, JSON.stringify(r.celleM));
  const stor = AP.rutenettFor({ type: 'Polygon', coordinates: [[[10, 60], [10.5, 60], [10.5, 60.2], [10, 60]]] });
  assert.ok(stor.w <= 2048 && stor.h <= 2048);
  assert.match(AP.utfgridUrl(AP.KP_WMS, 'arealformal_kp', r), /request=GetMap.*layers=arealformal_kp.*format=application%2Fjson%3Btype%3Dutfgrid/);
  assert.match(AP.punktUrl(AP.RP_WMS, 'rpomrade_vn2', 60, 10), /GetFeatureInfo.*info_format=application\/json/);
});

test('Arealplan: analyse av rutenett, prioritet regulering > kommuneplan, bestand og vurdering', () => {
  const enc = (i) => { let c = i + 32; if (c >= 34) c++; if (c >= 92) c++; return String.fromCharCode(c); };
  const grid = (rader) => ({ grid: rader.map((r) => r.map(enc).join('')), keys: ['', 'a', 'b', 'c'], data: {} });
  // 4 × 4 ruter à 10 × 10 m (0,1 daa). Eiendommen dekker hele boksen.
  const res = { rutenett: { bbox: [10, 60, 10.004, 60.004], w: 16, h: 16, celleM: { x: 10, y: 10 } }, feil: [], lag: {} };
  const kp = grid([[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 2, 2], [1, 1, 2, 2]]);
  kp.data = { a: { arealformål: '5100', 'arealplanId.planidentifikasjon': 'KP1', områdenavn: 'L' }, b: { arealformål: '1120', 'arealplanId.planidentifikasjon': 'KP1' } };
  const rp = grid([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 1]]);
  rp.data = { a: { arealformål: '3040', feltbetegnelse: 'FRI1', 'arealplanId.planidentifikasjon': 'R1' } };
  const hensyn = grid([[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  hensyn.data = { a: { objekttypenavn: 'KpFareSone', fare: '310', hensynSonenavn: 'H310_1', beskrivelse: 'Kvikkleire' } };
  const omr = grid([[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]);
  omr.data = { a: { plannavn: 'Kommuneplanens arealdel 2024', plantype: '20', planstatus: '3', 'arealplanId.planidentifikasjon': 'KP1', link: 'https://example.no/plan', ikrafttredelsesdato: '2024-12-11Z' } };
  res.lag = { 'kp-formal': kp, 'kp-hensyn': hensyn, 'kp-omrade': omr, 'rp-formal': rp, 'rp-hensyn': null, 'rp-omrade': null };
  const eiendom = { type: 'Polygon', coordinates: [[[10, 60], [10.004, 60], [10.004, 60.004], [10, 60.004], [10, 60]]] };
  const bestand = [{ id: 'b1', geometri: { type: 'Polygon', coordinates: [[[10, 60.002], [10.002, 60.002], [10.002, 60.004], [10, 60.004], [10, 60.002]]] } }];
  const a = AP.analyser(res, eiendom, { punktIGeometri, bestand, hentet: '2026-10-31' });
  assert.equal(a.daa, 1.6);
  const f = Object.fromEntries(a.formal.map((x) => [`${x.plan}|${x.kode}`, x]));
  assert.equal(f['kp|5100'].andel, 0.75); assert.equal(f['kp|1120'].andel, 0.188); assert.equal(f['rp|3040'].andel, 0.063, 'regulering går foran kommuneplanen');
  assert.deepEqual(f['rp|3040'].felt, ['FRI1']);
  assert.equal(a.dekning.kp, 1); assert.equal(a.dekning.rp, 0.063);
  assert.equal(a.hensyn[0].kode, 310); assert.equal(a.hensyn[0].andel, 0.25); assert.equal(a.hensyn[0].beskrivelse, 'Kvikkleire');
  assert.equal(a.planer[0].type, 'Kommuneplanens arealdel'); assert.equal(a.planer[0].status, 'Endelig vedtatt'); assert.equal(a.planer[0].ikraft, '2024-12-11'); assert.equal(a.planer[0].lenke, 'https://example.no/plan');
  // Bestandet ligger i øvre venstre kvadrant: LNFR og skredfare overalt.
  assert.deepEqual(a.bestand.b1, { formal: [{ kode: '5100', andel: 1 }], hensyn: [{ kode: 310, andel: 1 }] });
  const bt = AP.bestandTekst(a.bestand.b1); assert.equal(bt.alvor, 2); assert.match(bt.tekst, /LNFR.*Ras- og skredfare/); assert.match(bt.raad, /skredvurdering/);
  const v = AP.vurdering(a);
  assert.match(v.tittel, /^75 % landbruk.*skogbruk er hovedformålet.*1 hensynssone/); assert.equal(v.niva, 'begrenset');
  assert.ok(v.muligheter.some((m) => m.gruppe === 'fritid' && /hytter/.test(m.tekster[0])));
  assert.equal(v.begrensninger[0].alvor, 2);
  assert.ok(v.begrensninger.some((m) => m.hensyn === 310 && /Kvikkleire/.test(m.om)));
  assert.ok(v.merknader.some((m) => /regulert/.test(m)));
  // Ingen planer
  const tom = AP.vurdering({ formal: [], planer: [], hensyn: [], dekning: { kp: 0, kdp: 0, rp: 0 } });
  assert.equal(tom.niva, 'ukjent'); assert.match(tom.merknader[0], /planinnsyn/);
});

test('Arealplan: henting med feil i enkelt-lag og punktoppslag', async () => {
  const geom = { type: 'Polygon', coordinates: [[[10, 60], [10.002, 60], [10.002, 60.002], [10, 60.002], [10, 60]]] };
  const kall = [];
  const res = await AP.hent(geom, { hentJson: async (u) => { kall.push(u); if (/hensynssoner_vn2/.test(u)) throw new Error('nede'); return { grid: [], keys: [''], data: {} }; } });
  assert.equal(kall.length, AP.LAG.length); assert.equal(res.feil.length, 1); assert.equal(res.lag['rp-hensyn'], null);
  await assert.rejects(AP.hent(geom, { hentJson: async () => { throw new Error('x'); } }), /kontakt med plantjenesten/);
  const p = AP.tolkPunkt([
    { id: 1, properties: { objekttypenavn: 'KpArealformålOmråde', arealformål: '5100', områdenavn: 'L', 'identifikasjon.lokalId': 'x1' } },
    { id: 2, properties: { objekttypenavn: 'KpArealformålOmråde', arealformål: '5100', 'identifikasjon.lokalId': 'x1' } },
    { id: 3, properties: { objekttypenavn: 'RpFareSone', fare: '370', hensynSonenavn: 'H370' } },
    { id: 4, properties: { objekttypenavn: 'RpOmråde', plannavn: 'Detaljplan Ås', plantype: '35', link: 'javascript:alert(1)' } },
  ]);
  assert.equal(p.formal.length, 1); assert.equal(p.formal[0].felt, 'L'); assert.equal(p.hensyn[0].navn, 'Høyspenningsanlegg');
  assert.equal(p.planer[0].type, 'Detaljregulering'); assert.equal(p.planer[0].lenke, null, 'bare http(s)-lenker');
});

test('Skylagring på serveren: versjoner, konflikt, historikk, papirkurv, kvote og filer på disk', async () => {
  const { mkdtempSync, existsSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const path = await import('node:path');
  let t = 1000; const naa = () => t;
  for (const mappe of [null, mkdtempSync(path.join(tmpdir(), 'skogiq-sky-'))]) {
    const L = lagSkyLager({ mappe, naa, kvote: 2000, historikk: 3 });
    assert.equal(L.permanent, !!mappe);
    const a = L.lagre('kari@x.no', 'plan1', { plan: 'QUJD', navn: 'Skogen', meta: { areal: 12.345, antall: 3, kommune: 'Ås' } });
    assert.equal(a.versjon, 1); assert.deepEqual(a.meta, { areal: 12.3, antall: 3, kommune: 'Ås', kommunenr: '', gnrbnr: '' });
    assert.equal(L.lagre('kari@x.no', 'plan1', { plan: 'QUJE' }).status, 409, 'ny plan med samme id uten grunnversjon');
    const k = L.lagre('kari@x.no', 'plan1', { plan: 'QUJE', grunnVersjon: 0 }); assert.equal(k.status, 409); assert.equal(k.gjeldende.versjon, 1);
    t = 2000; assert.equal(L.lagre('kari@x.no', 'plan1', { plan: 'QUJF', grunnVersjon: 1 }).versjon, 2);
    for (let v = 2; v < 6; v++) { t += 1000; L.lagre('kari@x.no', 'plan1', { plan: `QUJ${v}`, grunnVersjon: v }); }
    assert.deepEqual(L.versjoner('kari@x.no', 'plan1').map((x) => x.versjon), [6, 5, 4, 3], 'gjeldende + 3 i historikken');
    assert.equal(L.hent('kari@x.no', 'plan1', { versjon: 4 }).plan, 'QUJ3'); assert.equal(L.hent('kari@x.no', 'plan1').plan, 'QUJ5');
    assert.equal(L.hent('kari@x.no', 'plan1', { versjon: 1 }), null, 'for gammel versjon');
    // Brukerne er skilt fra hverandre
    assert.equal(L.hent('ola@x.no', 'plan1'), null); assert.deepEqual(L.liste('ola@x.no'), []);
    // Ugyldig
    assert.equal(L.lagre('kari@x.no', '../x', { plan: 'QUJD' }).status, 400);
    assert.equal(L.lagre('kari@x.no', 'plan2', { plan: '<script>' }).status, 400);
    assert.equal(L.lagre('kari@x.no', 'plan2', { plan: 'A'.repeat(2500) }).status, 507, 'kvote');
    // Papirkurv
    assert.ok(L.slett('kari@x.no', 'plan1')); assert.equal(L.liste('kari@x.no').length, 0); assert.equal(L.liste('kari@x.no', { slettede: true }).length, 1);
    assert.equal(L.info('kari@x.no', 'plan1').slettet, t);
    assert.equal(L.lagre('kari@x.no', 'plan1', { plan: 'QUJD', grunnVersjon: 6 }).status, 410, 'en annen enhet kan ikke vekke en slettet plan');
    const g = L.gjenopprett('kari@x.no', 'plan1'); assert.equal(g.versjon, 7); assert.equal(L.liste('kari@x.no').length, 1);
    L.slett('kari@x.no', 'plan1'); t += 31 * 864e5; assert.equal(L.liste('kari@x.no', { slettede: true }).length, 0, 'tømt etter 30 dager');
    assert.equal(L.bruk('kari@x.no').antall, 0);
    L.lagre('kari@x.no', 'plan3', { plan: 'QUJD' }); L.slettBruker('kari@x.no'); assert.deepEqual(L.liste('kari@x.no'), []);
    if (mappe) assert.ok(existsSync(mappe));
  }
});

test('Slett alle mine data: serveren tømmes, kontoen beholdes, og andre enheter tømmer seg i stedet for å laste opp igjen', async () => {
  const http = await import('node:http');
  const L = lagSkyLager({});
  const srv = http.createServer((req, res) => { if (!skyApi(L, { bruker: (r) => (r.headers.authorization === 'Bearer kari' ? 'kari@x.no' : null), profil: { hent: () => ({}), lagre: () => ({ ok: true }) } }, req, res, new URL(req.url, 'http://x').pathname)) { res.writeHead(404); res.end(); } });
  await new Promise((ok) => srv.listen(0, ok)); const api = `http://127.0.0.1:${srv.address().port}`;
  try {
    const klient = (navn) => SKY.lagSkyKlient({ api, token: () => 'kari', enhet: navn });
    const enhet = () => { const m = new Map(); return { m, liste: async () => [...m.values()].map((p) => ({ id: p.planId, navn: p.eiendom?.navn, eier: p.eier || null })), hent: async (id) => (m.has(id) ? structuredClone(m.get(id)) : null), lagre: async (p) => { m.set(p.planId, structuredClone(p)); }, slett: async (id) => { m.delete(id); } }; };
    const plan = (id, navn) => ({ planId: id, versjon: 1, eiendom: { navn }, bestand: [{ id: 'b1', nr: '1', areal: 10, tiltak: [] }], registreringer: [], endret: '2026-10-01T10:00:00Z' });
    const pc = enhet(); const mob = enhet(); const kPc = klient('PC'); const kMob = klient('mobil');
    await pc.lagre(plan('planA', 'Nordskogen')); await pc.lagre(plan('planB', 'Sørskogen'));
    await SKY.synkAlle(kPc, pc, { eier: 'kari@x.no' }); await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' });
    assert.equal(mob.m.size, 2); await L.slett('kari@x.no', 'planB');
    await new Promise((ok) => setTimeout(ok, 5));
    // PC-en sletter alle dataene: planene (også papirkurven) er borte, og tidspunktet huskes.
    const tomt = L.tom('kari@x.no');
    assert.deepEqual(L.liste('kari@x.no'), []); assert.deepEqual(L.liste('kari@x.no', { slettede: true }), []); assert.equal(L.bruk('kari@x.no').tomt, tomt); assert.equal(L.bruk('kari@x.no').antall, 0);
    // Mobilen har fortsatt planene: den åpne planen kan ikke lastes opp igjen (410 med «tomt»)…
    const gammel = await mob.hent('planA'); assert.ok(SKY.erForTomt(gammel, tomt));
    const r1 = await SKY.synkPlan(kMob, gammel); assert.equal(r1.status, 'tomt'); assert.equal(r1.tomt, tomt); assert.equal(L.liste('kari@x.no').length, 0);
    // …og ved full synkronisering fjernes de lokalt i stedet for å lastes opp.
    const ny = { ...plan('planC', 'Ny skog'), eier: 'kari@x.no' }; await mob.lagre(ny); // laget etter tømmingen, aldri i skyen
    const r = await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no', aktivId: 'planA' });
    assert.equal(r.tomt, tomt); assert.equal(r.tomtAktiv, true); assert.equal(r.slettet, 2); assert.deepEqual([...mob.m.keys()], ['planC']);
    assert.deepEqual(L.liste('kari@x.no').map((p) => p.id), ['planC'], 'nye planer lastes opp som vanlig');
    // Kontoen slettes: merket forsvinner også.
    L.slettBruker('kari@x.no'); assert.equal(L.bruk('kari@x.no').tomt, undefined);
  } finally { srv.close(); }
  // Innloggingen: krever passordet, kaller vedTom og beholder kontoen.
  const { lagInnlogging } = await import('../auth.js');
  let tomtFor = null; let tid = 1_800_000_000_000;
  const inn = lagInnlogging({ hemmelighet: 'x'.repeat(32), registrering: true, naa: () => tid, vedTom: (u) => { tomtFor = u; } });
  const reg = inn.registrer('1.2.3.4', { bruker: 'per@x.no', passord: 'granskog-1', navn: 'Per', roller: ['skogeier'], vilkar: PV_VILKAR.versjon }); assert.ok(reg.ok, JSON.stringify(reg));
  assert.equal(inn.tomMineData('per@x.no', 'feil-passord').status, 401); assert.equal(tomtFor, null);
  assert.equal(inn.tomMineData('per@x.no', 'granskog-1').ok, true); assert.equal(tomtFor, 'per@x.no'); assert.ok(inn.lager.hent('per@x.no'), 'kontoen beholdes');
  // Over HTTP: /api/konto/tom krever innlogging og passord.
  const { innloggingApi } = await import('../auth.js'); tomtFor = null;
  const kall = (kropp, token) => new Promise((ok) => { const h = {}; const q = { method: 'POST', url: '/api/konto/tom', headers: { host: 'skogiq.test', ...(token ? { authorization: `Bearer ${token}` } : {}) }, socket: { remoteAddress: '4.4.4.4' }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const r = { writeHead(st) { r.status = st; }, end(b = '') { ok({ status: r.status, d: JSON.parse(b || '{}') }); } }; assert.ok(innloggingApi(inn, q, r, '/api/konto/tom')); });
  assert.equal((await kall({ passord: 'granskog-1' })).status, 401); assert.equal(tomtFor, null);
  const tok = inn.lagToken('per@x.no');
  assert.equal((await kall({ passord: 'feil' }, tok)).status, 401);
  const svar = await kall({ passord: 'granskog-1' }, tok); assert.equal(svar.status, 200); assert.equal(svar.d.ok, true); assert.equal(tomtFor, 'per@x.no');
  const feilende = lagInnlogging({ hemmelighet: 'x'.repeat(32), registrering: true, vedTom: () => { throw new Error('disk'); } });
  feilende.registrer('1.2.3.5', { bruker: 'ola@x.no', passord: 'granskog-1', navn: 'Ola', roller: ['skogeier'], vilkar: PV_VILKAR.versjon });
  assert.equal(feilende.tomMineData('ola@x.no', 'granskog-1').status, 500);
  // Lokalt: innstillinger for planene slettes, innlogging, språk og tema beholdes.
  const lagret = new Map([['skogiq-okt', 't'], ['skogiq-tema', 'mork'], ['skogiq-felt-plan', 'p1'], ['skogiq-arcgis', '{}'], ['skogiq-velkommen-per@x.no', 'd'], ['annet', '1']]);
  const { tomNettleserlager } = await import('../js/store.js');
  assert.equal(tomNettleserlager({ get length() { return lagret.size; }, key: (i) => [...lagret.keys()][i] ?? null, removeItem: (k) => lagret.delete(k) }), 2);
  assert.deepEqual([...lagret.keys()].sort(), ['annet', 'skogiq-okt', 'skogiq-tema', 'skogiq-velkommen-per@x.no']);
});

test('Skylagring: synkronisering mellom to enheter – opplasting, nye planer, fletting, sletting og profil (HTTP)', async () => {
  const http = await import('node:http');
  const L = lagSkyLager({});
  const profiler = {};
  const srv = http.createServer((req, res) => {
    const sti = new URL(req.url, 'http://x').pathname;
    if (!skyApi(L, { bruker: (r) => (r.headers.authorization === 'Bearer kari' ? 'kari@x.no' : null), profil: { hent: (u) => profiler[u] || { navn: u }, lagre: (u, d) => ({ ok: true, profil: (profiler[u] = { ...d }) }) } }, req, res, sti)) { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => srv.listen(0, ok)); const api = `http://127.0.0.1:${srv.address().port}`;
  try {
    const klient = (navn, token = 'kari') => SKY.lagSkyKlient({ api, token: () => token, enhet: navn });
    const enhet = () => { const m = new Map(); return { m, liste: async () => [...m.values()].map((p) => ({ id: p.planId, navn: p.eiendom?.navn, eier: p.eier || null })), hent: async (id) => (m.has(id) ? structuredClone(m.get(id)) : null), lagre: async (p) => { m.set(p.planId, structuredClone(p)); }, slett: async (id) => { m.delete(id); } }; };
    const plan = (id, navn) => ({ planId: id, versjon: 1, eiendom: { navn }, bestand: [{ id: 'b1', nr: '1', areal: 10, tiltak: [] }], registreringer: [], endret: '2026-10-01T10:00:00Z' });
    const pc = enhet(); const mob = enhet(); const kPc = klient('PC'); const kMob = klient('mobil');
    await assert.rejects(klient('x', 'feil').liste(), (e) => e.status === 401);
    // 1. PC har to planer lokalt (før skylagring): begge lastes opp og får eier.
    await pc.lagre(plan('planA', 'Nordskogen')); await pc.lagre(plan('planB', 'Sørskogen'));
    let r = await SKY.synkAlle(kPc, pc, { eier: 'kari@x.no' });
    assert.equal(r.sendt, 2); assert.equal(r.bruk.antall, 2);
    assert.equal(pc.m.get('planA').eier, 'kari@x.no'); assert.equal(pc.m.get('planA').sky.versjon, 1);
    assert.equal((await SKY.synkAlle(kPc, pc, { eier: 'kari@x.no' })).lik, 2, 'ingenting nytt');
    // 2. Ny mobil: planene hentes ned.
    r = await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' });
    assert.equal(r.nye, 2); assert.equal(mob.m.get('planB').eiendom.navn, 'Sørskogen'); assert.ok(!SKY.endretLokalt(mob.m.get('planB')));
    // 3. Begge endrer samme plan uten nett: mobilen legger til en registrering, PC-en et tiltak.
    const m = mob.m.get('planA'); m.registreringer.push({ id: 'r1', tekst: 'Barkbille', dato: '2026-10-02' }); m.endret = '2026-10-02T10:00:00Z'; await mob.lagre(m);
    const p = pc.m.get('planA'); p.bestand[0].tiltak.push({ id: 't1', type: 'tynning', aar: 2027 }); p.endret = '2026-10-03T10:00:00Z'; await pc.lagre(p);
    assert.equal((await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' })).sendt, 1);
    r = await SKY.synkAlle(kPc, pc, { eier: 'kari@x.no' }); assert.equal(r.flettet, 1);
    assert.deepEqual(pc.m.get('planA').registreringer.map((x) => x.id), ['r1']); assert.deepEqual(pc.m.get('planA').bestand[0].tiltak.map((x) => x.id), ['t1']);
    r = await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' }); assert.equal(r.hentet, 1);
    assert.deepEqual(mob.m.get('planA').bestand[0].tiltak.map((x) => x.id), ['t1'], 'mobilen får tiltaket fra PC-en');
    // 4. Den åpne planen håndteres av appen (paaAktiv).
    const mp = mob.m.get('planB'); mp.registreringer.push({ id: 'r2' }); mp.endret = '2026-10-04T00:00:00Z'; await mob.lagre(mp);
    await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' });
    const sett = []; await SKY.synkAlle(kPc, pc, { eier: 'kari@x.no', aktivId: 'planB', paaAktiv: (x) => sett.push(x.status) });
    assert.deepEqual(sett, ['hentet']); assert.equal(pc.m.get('planB').registreringer.length, 0, 'appen bestemmer for den åpne planen');
    // 5. Slettet på PC-en → fjernes på mobilen; ligger i papirkurven.
    await kPc.slett('planB'); pc.m.delete('planB');
    r = await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' }); assert.equal(r.slettet, 1); assert.ok(!mob.m.has('planB'));
    assert.deepEqual((await kPc.liste({ slettede: true })).planer.map((x) => x.id), ['planB']);
    // 6. Gjenopprett og tidligere versjoner
    await kPc.gjenopprett('planB'); assert.equal((await SKY.synkAlle(kMob, mob, { eier: 'kari@x.no' })).nye, 1);
    const v = (await kPc.versjoner('planA')).versjoner; assert.ok(v.length >= 3); assert.equal(v[0].enhet, 'PC', 'siste versjon er den flettede fra PC-en'); assert.equal(v[1].enhet, 'mobil');
    const gml = await kPc.last('planA', { versjon: 1 }); assert.equal(gml.plan.registreringer.length, 0);
    // 7. Planer til en annen bruker på samme enhet røres ikke.
    await pc.lagre({ ...plan('planX', 'Olas skog'), eier: 'ola@x.no' });
    r = await SKY.synkAlle(kPc, pc, { eier: 'kari@x.no' }); assert.equal(L.info('kari@x.no', 'planX'), null);
    // 8. Profil
    assert.deepEqual((await kPc.lagreProfil({ navn: 'Kari', rolle: 'skogeier' })).profil, { navn: 'Kari', rolle: 'skogeier' });
    const pr = await kPc.profil(); assert.equal(pr.profil.rolle, 'skogeier'); assert.equal(pr.sky.antall, 2);
    assert.match(SKY.synkTekst({ nye: 2, sendt: 1 }), /2 planer hentet fra skyen, 1 lagret i skyen/);
  } finally { srv.close(); }
});

test('Profil på serveren: felt, validering og navn', async () => {
  const { lagInnlogging } = await import('../auth.js');
  const inn = lagInnlogging({ registrering: true });
  const r = inn.registrer('1.1.1.1', { bruker: 'per@gard.no', passord: 'langtpassord1', navn: 'Per', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }); assert.ok(r.ok);
  assert.deepEqual(inn.hentProfil('per@gard.no'), { navn: 'Per', epost: 'per@gard.no', roller: ['skogeier'] });
  assert.equal(inn.lagreProfil('per@gard.no', { navn: '' }).status, 400);
  assert.equal(inn.lagreProfil('per@gard.no', { navn: 'Per', rolle: 'konge' }).status, 400);
  assert.equal(inn.lagreProfil('per@gard.no', { navn: 'Per', postnr: '12' }).status, 400);
  assert.equal(inn.lagreProfil('per@gard.no', { navn: 'Per', orgnr: '12345' }).status, 400);
  const ok = inn.lagreProfil('per@gard.no', { navn: 'Per Hansen', rolle: 'bonde', telefon: '+47 900 00 000', orgnr: '123 456 789', postnr: '2050', kommune: 'Ullensaker', om: 'x'.repeat(900), ukjent: 'bort' });
  assert.ok(ok.ok); assert.equal(ok.profil.navn, 'Per Hansen'); assert.equal(ok.profil.om.length, 600); assert.equal(ok.profil.ukjent, undefined);
  assert.equal(inn.meg('per@gard.no').navn, 'Per Hansen'); assert.equal(inn.meg('per@gard.no').profil.kommune, 'Ullensaker');
  const sett = []; const inn2 = lagInnlogging({ registrering: true, bruker: 'admin', passord: 'adminpassord9', ekstraBruker: (u) => ({ sky: { antall: u.length } }), vedSlett: (u) => sett.push(u) });
  inn2.registrer('1.1.1.2', { bruker: 'ola@x.no', passord: 'langtpassord2', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] });
  assert.equal(inn2.oversikt().brukere.find((b) => b.bruker === 'ola@x.no').sky.antall, 8);
  inn2.endreBruker('admin', 'ola@x.no', 'slett'); assert.deepEqual(sett, ['ola@x.no'], 'skydata slettes med brukeren');
  // AI-konteksten tar med profilen
  assert.match(lagKontekst({ ...lagDemo(), innstillinger: STANDARD_INNSTILLINGER }, { profil: { rolle: 'bonde', om: 'Melkeproduksjon og 400 daa skog' } }), /Brukeren: rolle bonde.*Melkeproduksjon/);
});

test('Kommuneanalyse: avstand til bilvei fra NVDB (rutenett, kantpunkter, paging og filtrering av veityper)', async () => {
  assert.deepEqual(KV.wktLinjer('LINESTRING Z (0 0 5, 100 0 6)'), [[[0, 0], [100, 0]]]);
  assert.deepEqual(KV.wktLinjer('MULTILINESTRING ((0 0, 1 1), (2 2, 3 3))'), [[[0, 0], [1, 1]], [[2, 2], [3, 3]]]);
  assert.deepEqual(KV.wktLinjer('POINT (1 2)'), []);
  const vei = [[[600000, 6700000], [601000, 6700000]]];
  const ix = KV.lagIndeks(vei, 500);
  assert.equal(Math.round(KV.naermesteVei(ix, [[600500, 6700250]])), 250);
  assert.equal(Math.round(KV.naermesteVei(ix, [[602000, 6700000]])), 1000, 'søker i ringer utover');
  assert.equal(KV.naermesteVei(ix, [[620000, 6700000]]), null, 'over 10 km');
  assert.equal(KV.naermesteVei(KV.lagIndeks([]), [[0, 0]]), null);
  // Flate (lon/lat) 300 m nord for veien
  const { utmTilGeo } = await import('../js/proj.js');
  const ring = [[600400, 6700300], [600600, 6700300], [600600, 6700500], [600400, 6700500], [600400, 6700300]].map(([x, y]) => utmTilGeo(x, y, 33));
  const av = KV.avstanderTilVei([{ id: 'f1', geometri: { type: 'Polygon', coordinates: [ring] } }], vei);
  assert.equal(av.get('f1'), 300, 'korteste avstand fra kanten av flaten, avrundet til 10 m');
  assert.equal(KV.avstandTekst(0), 'ved vei'); assert.equal(KV.avstandTekst(340), '340 m'); assert.equal(KV.avstandTekst(1500), '1,5 km'); assert.equal(KV.avstandTekst(null), 'over 10 km');
  // NVDB: to sider, gang- og sykkelvei og konnektering tas ikke med
  const kall = [];
  const side = (objekter, neste) => ({ ok: true, json: async () => ({ objekter, metadata: { returnert: objekter.length, sidestørrelse: 2, ...(neste ? { neste: { href: neste } } : {}) } }) });
  const hent = async (u) => { kall.push(u); return kall.length === 1
    ? side([{ typeVeg_sosi: 'enkelBilveg', type: 'HOVED', geometri: { wkt: 'LINESTRING Z (0 0 1, 10 0 1)' } }, { typeVeg_sosi: 'gangOgSykkelveg', type: 'HOVED', geometri: { wkt: 'LINESTRING (0 5, 9 5)' } }], 'https://nvdbapiles.atlas.vegvesen.no/vegnett/veglenkesekvenser/segmentert?kommune=3314&start=x')
    : side([{ typeVeg_sosi: 'kanalisertVeg', type: 'KONNEKTERING', geometri: { wkt: 'LINESTRING (0 0, 1 1)' } }]); };
  const n = await KV.hentVeinett('3314', { hent });
  assert.equal(n.antall, 1); assert.equal(kall.length, 2);
  assert.match(kall[0], /kommune=3314&srid=5973/); assert.match(kall[1], /\/vegnett\/api\/v4\/veglenkesekvenser\/segmentert\?kommune=3314&start=x/, 'neste-lenken får api/v4');
  // Kriteriet finnes med 0 = alle
  assert.equal(STANDARD_KRITERIER_KOMMUNE.maksAvstandVei, 0);
});

test('Naboeiendommer: teiger per matrikkelenhet, NIBIO-dekning fra bilde, status og planer i SkogIQ', async () => {
  const { utmTilGeo } = await import('../js/proj.js');
  const kv = (x0, y0, s) => [[x0, y0], [x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s], [x0, y0]].map(([x, y]) => utmTilGeo(x, y, 33));
  const teig = (gnr, bnr, ring, fnr = 0, id) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { kommunenummer: '3238', gardsnummer: gnr, bruksnummer: bnr, festenummer: fnr, lokalid: id } });
  const teiger = [teig(29, 2, kv(600000, 6700000, 400), 0, 1), teig(29, 2, kv(601000, 6700000, 100), 0, 2), teig(30, 1, kv(600400, 6700000, 400), 0, 3), teig(31, 5, kv(600000, 6700400, 400), 0, 4), teig(32, 9, kv(600400, 6700400, 50), 0, 5)];
  const e = NABO.grupper(teiger);
  assert.equal(e.length, 4); const e292 = e.find((x) => x.tekst === '29/2');
  assert.equal(e292.teiger, 2); assert.ok(Math.abs(e292.daa - 170) < 1, `${e292.daa} daa`); assert.equal(e292.id, '3238-29/2');
  // Søkeområder og bildeområde
  const { omrader, bbox } = NABO.sokeomrader({ type: 'Polygon', coordinates: [kv(600000, 6700000, 400)] });
  assert.equal(omrader.length, 1); assert.ok(omrader[0].radius <= 3000 && omrader[0].radius > 900);
  const bb = NABO.bildeomrade(e, bbox); assert.ok(bb[2] >= 601100 - 1, 'tar med teigen øst for søket');
  assert.match(NABO.planBildeUrl(bb).url, /skogbruksplan\?.*LAYERS=hogstklasser.*SRS=EPSG:25833/);
  // Kunstig bilde 100 × 100 px over 599500–601500: venstre halvdel dekket av plan
  const w = 100; const hgt = 100; const data = new Uint8ClampedArray(w * hgt * 4);
  for (let y = 0; y < hgt; y++) for (let x = 0; x < 50; x++) data[(y * w + x) * 4 + 3] = 255;
  const rb = [599500, 6699500, 601500, 6701500];
  const d30 = NABO.planDekning(e.find((x) => x.tekst === '30/1'), { w, h: hgt, data }, rb); // x 600400–600800: delvis til 600500
  assert.ok(d30.andel > 0.15 && d30.andel < 0.35, `andel ${d30.andel}`); assert.ok(d30.punkt);
  const d31 = NABO.planDekning(e.find((x) => x.tekst === '31/5'), { w, h: hgt, data }, rb); assert.equal(d31.andel, 1);
  assert.equal(NABO.planDekning(e292, { w, h: hgt, data }, [0, 0, 10, 10]), null, 'utenfor bildet = ukjent');
  // Status
  const mine = NABO.planNokler([{ id: 'p1', kommunenr: '3238', gnrbnr: '31/5' }, { id: 'p2', eiendom: { kommunenr: '3238', gnrbnr: '40/1/2' } }]);
  assert.deepEqual([...mine.keys()], ['3238-31/5', '3238-40/1/2']);
  const dekning = new Map([['3238-30/1', d30], ['3238-31/5', d31]]);
  const st = Object.fromEntries(NABO.settStatus(e, { egen: new Set(['3238-29/2']), mine, dekning }).map((x) => [x.tekst, x.status]));
  assert.deepEqual(st, { '29/2': 'egen', '30/1': 'nibio', '31/5': 'skogiq', '32/9': 'liten' });
  const st2 = NABO.settStatus([{ ...e.find((x) => x.tekst === '30/1') }], {})[0];
  assert.equal(st2.status, 'mangler');
  const o = NABO.oppsummer(NABO.settStatus(e, { egen: new Set(['3238-29/2']), mine, dekning })); assert.equal(o.nibio.antall, 1); assert.equal(o.liten.antall, 1);
  // Takstår fra GetFeatureInfo
  assert.deepEqual(NABO.tolkPlanInfo('<x><prosjekt>ØvreEike_2008</prosjekt><regaar_korr>2009</regaar_korr></x>'), { aar: 2009, prosjekt: 'ØvreEike_2008' });
  assert.equal(NABO.tolkPlanInfo('<msGMLOutput></msGMLOutput>'), null);
  assert.match(NABO.planInfoUrl([600000, 6700000]), /GetFeatureInfo.*BBOX=599950,6699950,600050,6700050/);
  // Henting: dubletter (samme lokalid) fjernes, flere søk slås sammen
  const kall = []; const hent = async (u) => { kall.push(u); return { ok: true, json: async () => ({ features: teiger.slice(0, 3) }) }; };
  const t = await NABO.hentTeiger([{ utm: [600000, 6700000], radius: 800 }, { utm: [602000, 6700000], radius: 800 }], { hent, utmTilGeo });
  assert.equal(t.length, 3); assert.equal(kall.length, 2); assert.match(kall[0], /punkt\/omrader\?nord=.*radius=800.*maksTreff=500/);
});

test('Naturdata: NiN-naturtyper og arter – tolkning, utvalg, punktoppslag, henting med sider og merking av flater', async () => {
  const n = NATUR.tolkNin({ Naturtype: 'Kalkfuruskog', Lokalitetskvalitet: 1, UK_Truet: 1, 'Områdenavn': 'Vierndroget Ø', 'Kartleggingsår': 2024, Faktaark: 'https://nin-faktaark.miljodirektoratet.no/naturtyper?id=X', NiNID: 'X' });
  assert.equal(n.kvalitetTekst, 'svært høy kvalitet'); assert.ok(n.truet); assert.ok(NATUR.viktigNin(n));
  assert.equal(NATUR.tekst(n), 'Kalkfuruskog (Vierndroget Ø) – svært høy kvalitet, truet naturtype');
  assert.ok(!NATUR.viktigNin(NATUR.tolkNin({ Naturtype: 'x', Lokalitetskvalitet: 4 })), 'lav kvalitet tas ikke med');
  assert.ok(NATUR.viktigNin(NATUR.tolkNin({ Naturtype: 'x', Lokalitetskvalitet: 5, 'UK_NærTruet': 1 })), 'nær truet tas med');
  assert.equal(NATUR.tolkNin({ Faktaark: 'javascript:alert(1)' }).lenke, null);
  const a = NATUR.tolkArt({ norskNavn: 'Hønsehauk', funksjon: 8, roedlisteStatus: 'NT', prioritertArt: 0, faktaark: 'https://faktaark.naturbase.no?id=1' });
  assert.equal(NATUR.tekst(a), 'Hønsehauk – yngleområde (NT, nær truet)'); assert.ok(NATUR.viktigArt(a));
  assert.ok(!NATUR.viktigArt(NATUR.tolkArt({ norskNavn: 'Elg', funksjon: 1 })), 'beiteområde for elg tas ikke med');
  const tl = NATUR.tolkArt({ norskNavn: 'Trelerke', funksjon: 9, roedlisteStatus: 'NTº' });
  assert.equal(tl.rodliste, 'NT', 'tegn bak koden fjernes'); assert.ok(NATUR.viktigArt(tl));
  const eu = new URL(NATUR.eksportUrl('art', [1, 2, 3, 4], 512));
  assert.match(eu.pathname, /artfunksjon\/MapServer\/export$/); assert.equal(eu.searchParams.get('size'), '512,512');
  assert.match(JSON.parse(eu.searchParams.get('layerDefs'))[0], /roedlisteStatus LIKE 'NT%'.*funksjon IN \(3,7,8\)/);
  assert.equal(new URL(NATUR.eksportUrl('nin', [1, 2, 3, 4])).searchParams.get('layers'), 'show:2,3,4,5,6,7', 'uten dekningskartet');
  assert.match(NATUR.punktUrl('nin', 10.5, 59.8), /naturtyper_nin\/MapServer\/0\/query\?geometry=10.5%2C59.8.*distance=15/);
  assert.match(NATUR.punktUrl('art', 10.5, 59.8), /artfunksjon/);
  assert.equal(NATUR.tolkPunkt('art', { features: [{ attributes: { norskNavn: 'Tiur', funksjon: 7 } }] })[0].funksjonTekst, 'spill-/parringsområde');
  // Henting med sider: NiN gir to sider (grensen nådd på første), arter én
  const kv = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const kall = [];
  const hent = async (u) => { kall.push(u); const nin = /naturtyper_nin/.test(u); const off = Number(new URL(u).searchParams.get('resultOffset'));
    const feats = nin ? (off === 0 ? [{ geometry: kv(10, 60, 0.01), properties: { Naturtype: 'Gammel granskog', Lokalitetskvalitet: 2, NiNID: 'a' } }, { geometry: kv(10.5, 60, 0.01), properties: { Naturtype: 'Lav', Lokalitetskvalitet: 5, NiNID: 'b' } }] : [{ geometry: kv(11, 60, 0.01), properties: { Naturtype: 'Rik sumpskog', Lokalitetskvalitet: 3, NiNID: 'c' } }])
      : [{ geometry: kv(10.003, 60.003, 0.002), properties: { norskNavn: 'Hvitryggspett', funksjon: 9, roedlisteStatus: 'VU', artFunksjonId: 7 } }];
    return { ok: true, json: async () => ({ features: feats, exceededTransferLimit: nin && off === 0 }) }; };
  const d = await NATUR.hentForBoks([9.9, 59.9, 11.1, 60.1], { hent });
  assert.equal(d.nin.length, 2, 'lav kvalitet filtrert bort'); assert.equal(d.art.length, 1); assert.equal(kall.length, 3);
  assert.match(kall[0], /maxAllowableOffset=0.00005/);
  const flater = [{ id: 'f1', geometri: kv(10.002, 60.002, 0.004) }, { id: 'f2', geometri: kv(10.8, 60, 0.01) }];
  const m = NATUR.merkFlater(flater, d);
  assert.deepEqual(m.get('f1').map((o) => o.navn), ['Gammel granskog', 'Hvitryggspett']); assert.equal(m.has('f2'), false);
  assert.equal(m.get('f1')[0].geometri, undefined, 'uten geometri i resultatet');
});

test('Kulturminner: klikk-info fra Riksantikvaren (GML), sikringssone, henting for kommunen og merking av flater', async () => {
  const gml = `<msGMLOutput><Lokaliteter_layer><gml:name>Lokaliteter</gml:name><Lokaliteter_feature><kulturminneid>118607</kulturminneid><kommune>Nannestad</kommune>
    <linkaskeladden>https://askeladden.ra.no/askeladden/?kid=118607</linkaskeladden><linkkulturminnesok>https://kulturminnesok.no/ra/lokalitet/118607</linkkulturminnesok>
    <lokalitetsart>Bosetning-aktivitetsområde</lokalitetsart><lokaliteteskategori>Arkeologisk minne</lokaliteteskategori><navn>Engelstad østre</navn><vernetype>Automatisk fredet</vernetype></Lokaliteter_feature>
    <Lokaliteter_feature><kulturminneid>9</kulturminneid><navn>Gamle Rud</navn><vernetype>Listeført</vernetype><linkkulturminnesok>javascript:x</linkkulturminnesok></Lokaliteter_feature></Lokaliteter_layer>
    <Sikringssoner_layer><gml:name>Sikringssoner</gml:name><Sikringssoner_feature><kulturminneid>118607</kulturminneid></Sikringssoner_feature></Sikringssoner_layer></msGMLOutput>`;
  const l = KULTUR.tolkPunkt(gml);
  assert.equal(l.length, 2);
  assert.deepEqual({ navn: l[0].navn, sone: l[0].sikringssone, fredet: KULTUR.erFredet(l[0]), lenke: l[0].lenke }, { navn: 'Engelstad østre', sone: true, fredet: true, lenke: 'https://kulturminnesok.no/ra/lokalitet/118607' });
  assert.equal(l[1].sikringssone, false); assert.equal(l[1].lenke, null); assert.equal(KULTUR.erFredet(l[1]), false);
  assert.equal(KULTUR.tekst(l[0]), 'Engelstad østre – bosetning-aktivitetsområde (automatisk fredet)');
  assert.deepEqual(KULTUR.tolkPunkt(''), []);
  assert.match(KULTUR.punktUrl(60.18, 11.02), /kulturminner2\?.*GetFeatureInfo.*query_layers=Lokaliteter%2CSikringssoner.*vnd.ogc.gml/);
  // Kommunen: sikringssoner fra api.ra.no med neste-lenke, merking av flater
  const kv = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const kall = [];
  const hent = async (u) => { kall.push(u); const side2 = /offset=1/.test(u); return { ok: true, json: async () => ({ features: [{ geometry: side2 ? kv(10.5, 60, 0.001) : kv(10.002, 60.002, 0.0005), properties: { kulturminneId: side2 ? '2' : '1', informasjon: 'R01.1: Gravhaug. Godt synlig' } }], links: side2 ? [] : [{ rel: 'next', href: 'https://api.ra.no/x?offset=1' }] }) }; };
  const km = await KULTUR.hentForBoks([10, 60, 11, 60.1], { hent });
  assert.equal(km.length, 2); assert.equal(kall.length, 2); assert.match(km[0].navn, /Kulturminne 1: Gravhaug/);
  const m = KULTUR.merkFlater([{ id: 'f1', geometri: kv(10, 60, 0.005) }, { id: 'f2', geometri: kv(10.8, 60, 0.005) }], km);
  assert.deepEqual([...m.keys()], ['f1']); assert.equal(m.get('f1')[0].geometri, undefined);
});

test('Del med tømmerkjøper: utvalg, pakke uten eierens data, forslag, sammenligning og nedlasting', async () => {
  const TK = await import('../js/tommerkjoper.js');
  const kv = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const S = { eiendom: { navn: 'Testskogen', kommune: 'Løten', gnrbnr: '12/3', eier: 'Ola Nordmann' }, verdi: { rente: 3 }, bestand: [
    { id: 'b1', nr: '1', areal: 20, treslag: 'G', bonitet: 17, alder: 90, volumDaa: 30, geometri: kv(11, 60.9, 0.002), bratthet: { andel: { taubane: 0, vinsj: 0 }, ikkeDrivbar: 0, bratt: 0, snitt: 8, maks: 20 }, markfukt: { andeler: { d25: 0.3 }, vat: 0.3 }, tiltak: [{ id: 't1', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }] },
    { id: 'b2', nr: '2', areal: 10, treslag: 'F', bonitet: 11, alder: 70, volumDaa: 20, geometri: kv(11.01, 60.9, 0.002), tiltak: [{ id: 't2', type: 'tynning', aar: 2028, status: 'planlagt' }] },
    { id: 'b3', nr: '3', areal: 5, treslag: 'G', bonitet: 14, alder: 10, volumDaa: 1, miljo: true, merknad: 'Bekkekløft', tiltak: [] },
    { id: 'b4', nr: '4', areal: 5, treslag: 'G', bonitet: 14, alder: 95, volumDaa: 25, tiltak: [{ id: 't4', type: 'sluttavvirkning', aar: 2020, status: 'utfort' }] }] };
  assert.deepEqual(TK.foreslaaBestand(S, 'planlagt', { iAar: 2026 }), ['b1', 'b2']);
  assert.ok(TK.foreslaaBestand(S, 'hogstmoden', { iAar: 2026 }).includes('b4'), 'utført hogst teller ikke som planlagt, men gammel skog er hogstmoden');
  assert.ok(!TK.foreslaaBestand(S, 'hogstmoden', { iAar: 2026 }).includes('b3'), 'miljøfigur er ikke hogstmoden');
  const d = TK.nyDeling(S, { idag: '2026-11-09', kontakt: { navn: 'Ola', telefon: '900 00 000' }, iAar: 2026 });
  assert.equal(d.svarfrist, '2026-11-30'); assert.equal(d.utloper, '2027-02-07'); assert.deepEqual(d.bestand, ['b1', 'b2']);
  assert.deepEqual(TK.mangler(d), ['minst én kjøper']);
  d.mottakere = [{ id: 'k1', firma: 'Kjøper A', navn: 'Kari', epost: 'kari@a.no' }, { id: 'k2', firma: 'Kjøper B' }, { id: 'k3', firma: 'Kjøper C' }];
  d.bestand.push('b3');
  const p = TK.delingPakke(S, d, { iAar: 2026, tiltakNavn: (t) => ({ sluttavvirkning: 'Sluttavvirkning', tynning: 'Tynning' }[t]) });
  assert.equal(p.sum.bestand, 3); assert.equal(p.sum.areal, 35); assert.equal(p.sted, 'Testskogen, Løten'); assert.equal(p.gnrbnr, '12/3');
  const b1 = p.bestand.find((b) => b.nr === '1'); const b2 = p.bestand.find((b) => b.nr === '2');
  assert.equal(b1.m3, 600); assert.equal(b1.hogst.m3, 600); assert.equal(b1.hogst.navn, 'Sluttavvirkning');
  assert.equal(b2.hogst.aar, 2028); assert.ok(b2.hogst.m3 > 50 && b2.hogst.m3 < 70, `tynning tar 25 % av framskrevet volum (${b2.hogst.m3})`);
  assert.equal(b1.drift.fukt.niva, 'vat'); assert.equal(b1.drift.bratt.niva, 'lett'); assert.equal(p.bestand.find((b) => b.nr === '3').miljo, true);
  assert.equal(p.sum.salg, 600 + b2.hogst.m3, 'planlagt uttak der hogst er planlagt – miljøfiguren uten hogst selges ikke');
  assert.equal(p.sum.sortiment.gs, 360); assert.equal(p.sum.sortiment.gm, 240); assert.equal(p.sum.sortiment.lm, 0);
  const S4 = { ...S, bestand: [S.bestand[3]] }; const p4 = TK.delingPakke(S4, { ...d, bestand: ['b4'] }, { iAar: 2026 }); assert.equal(p4.sum.salg, p4.bestand[0].m3, 'uten planlagt hogst: stående volum');
  assert.equal(p.kart.length, 2);
  const json = JSON.stringify(p); for (const hemmelig of ['Ola Nordmann', 'rente', 'Kari', 'kari@', 'Kjøper A', 'Kjøper B', 'eier']) assert.ok(!json.includes(hemmelig), `deles ikke: ${hemmelig}`);
  const p2 = TK.delingPakke(S, { ...d, ta: { kart: false, drift: false, hensyn: false, eiendom: false } }, { iAar: 2026 });
  assert.equal(p2.kart.length, 0); assert.equal(p2.gnrbnr, undefined); assert.equal(p2.bestand[0].drift, undefined); assert.equal(p2.bestand[0].miljo, undefined);
  // Svar: rensing og sjekk (samme som serveren bruker)
  assert.equal(TK.sjekkSvar(TK.rensSvar({ firma: 'A' })), 'Oppgi minst én pris eller en fast sum');
  assert.equal(TK.sjekkSvar(TK.rensSvar({ priser: { gs: 500 } })), 'Oppgi firma');
  const r = TK.rensSvar({ firma: 'A', priser: { gs: '520', gm: 300, fs: -5, xx: 9 }, drift: '170', ondsinnet: '<script>' });
  assert.deepEqual(r.priser, { gs: 520, gm: 300, fs: null, fm: null, lm: null }); assert.equal(r.drift, 170); assert.equal(r.ondsinnet, undefined);
  // Netto: pris × sortiment − drift × m³; fast sum; manglende sortiment flagges
  const alle = { gs: 520, gm: 310, fs: 500, fm: 300 };
  const v = TK.vurderSvar(p, { priser: alle, drift: 170 });
  const brutto = Object.entries(alle).reduce((a, [k, x]) => a + x * p.sum.sortiment[k], 0);
  assert.equal(v.brutto, brutto); assert.equal(v.netto, brutto - 170 * p.sum.salg); assert.deepEqual(v.mangler, []);
  assert.deepEqual(TK.vurderSvar(p, { priser: { gs: 520 } }).mangler, ['Gran massevirke', 'Furu sagtømmer', 'Furu massevirke']);
  assert.equal(TK.vurderSvar(p, { priser: {}, fastSum: 200000 }).netto, 200000);
  d.svar = [{ mottakerId: 'k1', firma: 'Kjøper A', priser: alle, drift: 170, gyldigTil: '2099-01-01', mottatt: '2026-11-20T10:00:00Z' },
    { mottakerId: 'k2', firma: 'Kjøper B', priser: { ...alle, gs: 560 }, drift: 175, gyldigTil: '2026-11-10', mottatt: '2026-11-21T10:00:00Z' },
    { mottakerId: 'k3', firma: 'Kjøper C', priser: { gs: 900 }, drift: 100, mottatt: '2026-12-05T10:00:00Z' }];
  const rader = TK.sammenlign(d, p, { idag: '2026-11-25' });
  assert.equal(rader.find((x) => x.best).mottakerId, 'k1', 'B er utløpt, C mangler priser');
  assert.ok(rader.find((x) => x.mottakerId === 'k3').etterFrist); assert.ok(!rader.find((x) => x.mottakerId === 'k2').gyldig);
  TK.velgKjoper(d, 'k1', p, { idag: '2026-11-25' });
  assert.equal(d.status, 'tildelt'); assert.equal(d.valgt, 'k1'); assert.equal(d.solgt.netto, Math.round(v.netto));
  // Nedlasting og meldinger
  const c = TK.csv(p); assert.ok(c.startsWith('﻿Bestand;')); assert.equal(c.trim().split('\r\n').length, 4); assert.ok(c.includes('Bekkekløft'));
  const g = TK.geojson(p); assert.equal(g.features.length, 2); assert.equal(g.features[0].properties.bestand, '1'); assert.equal(g.features[0].properties.uttak_m3, 600);
  const t = TK.delingTekst(p, d.mottakere[0], 'https://x/tommer.html?f=1&k=2'); assert.ok(t.tekst.includes('https://x/tommer.html?f=1&k=2')); assert.match(t.tekst, /planlagt hogst 2026–2028/);
});

test('Del med tømmerkjøper på serveren: egne svarfelt, utløpsdato, visninger og stopp', async () => {
  const { lagTilbudRelay, tilbudApi, erMottakerKall } = await import('../tilbud-relay.js');
  const F = await import('../js/tommer-felles.js');
  let tid = Date.parse('2026-11-09T12:00:00Z');
  const r = lagTilbudRelay({ naa: () => tid, rens: F.rensSvar, sjekk: F.sjekkSvar });
  const { id, eier, koder } = r.opprett({ data: { tittel: 'Tømmer' }, mottakere: [{ id: 'a', navn: 'A' }, { id: 'b', navn: 'B' }], utloper: '2026-12-01' });
  assert.equal(r.vis(id, koder.a).data.tittel, 'Tømmer'); r.vis(id, koder.a);
  assert.equal(r.svar(id, koder.a, { priser: { gs: 500 } }).status, 400, 'firma mangler');
  assert.ok(r.svar(id, koder.a, { firma: 'A AS', priser: { gs: 500 }, drift: 160 }).ok);
  const sv = r.svarFor(id, eier); assert.equal(sv.svar[0].priser.gs, 500); assert.equal(sv.visninger.a.antall, 2); assert.equal(sv.visninger.b.antall, 0); assert.equal(sv.utloper, '2026-12-01');
  tid = Date.parse('2026-12-02T12:00:00Z');
  assert.equal(r.vis(id, koder.b).status, 410, 'utløpt lenke'); assert.equal(r.svar(id, koder.a, { firma: 'A', fastSum: 1 }).status, 410);
  assert.ok(r.oppdater(id, eier, { utloper: '2027-01-01' }).ok); assert.equal(r.vis(id, koder.b).data.tittel, 'Tømmer', 'forlenget');
  assert.ok(r.slett(id, eier).ok); assert.equal(r.vis(id, koder.a).status, 404, 'stoppet deling');
  // HTTP under /api/tommer, og åpne mottakerkall
  assert.ok(erMottakerKall('GET', '/api/tommer/0123456789abcdef', '/api/tommer')); assert.ok(erMottakerKall('POST', '/api/tommer/0123456789abcdef/svar', '/api/tommer'));
  assert.ok(!erMottakerKall('POST', '/api/tommer', '/api/tommer')); assert.ok(!erMottakerKall('GET', '/api/tommer/0123456789abcdef/svar', '/api/tommer')); assert.ok(!erMottakerKall('GET', '/api/tommer/0123456789abcdef', '/api/tilbud'));
  assert.ok(erMottakerKall('GET', '/api/tilbud/0123456789abcdef'));
  const kjor = (metode, url, kropp) => new Promise((ok) => { const h = {}; const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const res = { writeHead(s) { this.s = s; }, end(b) { ok({ status: this.s, kropp: JSON.parse(b) }); } }; assert.ok(tilbudApi(r, req, res, new URL(url, 'http://x').pathname, {}, '/api/tommer')); });
  const p = await kjor('POST', '/api/tommer', { data: { tittel: 'T' }, mottakere: [{ id: 'a', navn: 'A' }] }); assert.equal(p.status, 200);
  assert.equal((await kjor('POST', `/api/tommer/${p.kropp.id}/svar?k=${p.kropp.koder.a}`, { firma: 'A', fastSum: 100000 })).status, 200);
  assert.equal((await kjor('GET', `/api/tommer/${p.kropp.id}/svar?e=${p.kropp.eier}`)).kropp.svar[0].fastSum, 100000);
  const res0 = { writeHead() {}, end() {} }; assert.equal(tilbudApi(r, { method: 'GET', url: '/api/tilbud', headers: {} }, res0, '/api/tilbud', {}, '/api/tommer'), false);
  assert.equal(tilbudApi(r, { method: 'GET', url: '/api/tommerx', headers: {} }, res0, '/api/tommerx', {}, '/api/tommer'), false);
});

test('Driftsveg: unngår våt mark, kulturminner og bratt sideterreng, gjenbruker spor og dekker tømmeret', async () => {
  const DV = await import('../js/driftsveg.js');
  const { geoTilUtm } = await import('../js/proj.js');
  const X = 600000; const Y = 6700000;
  const kv = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[X + x0, Y + y0], [X + x1, Y + y0], [X + x1, Y + y1], [X + x0, Y + y1], [X + x0, Y + y0]]] });
  const felt = [{ geometri: kv(0, 200, 300, 500), m3: 6000 }, { geometri: kv(300, 200, 500, 400), m3: 1000 }];
  const veier = [{ type: 'LineString', coordinates: [[X - 200, Y], [X + 700, Y]] }];
  const g = DV.lagRutenett(felt.map((f) => f.geometri), veier, { celle: 10 });
  assert.equal(g.d, 10); assert.ok(g.y0 <= Y, 'rutenettet tar med bilveien');
  // Myr (y 100–140) med en tørr åpning ved x 380–420, og et kulturminne mellom veien og hogstflaten.
  const fukt = { x0: g.x0, y0: g.y0, d: g.d, nx: g.nx, ny: g.ny, k: Array.from({ length: g.nx * g.ny }, (_, k) => { const [x, y] = DV.senter(g, k); return y - Y > 100 && y - Y < 140 && !(x - X > 380 && x - X < 420) ? 'd0' : null; }) };
  const z = Array.from({ length: g.nx * g.ny }, (_, k) => { const [x, y] = DV.senter(g, k); return 100 + (x - X < 60 ? (60 - (x - X)) * 0.6 : 0) + (y - Y) * 0.05; });
  const sperret = [kv(120, 150, 160, 190)];
  const f = DV.lagForslag(g, { felt, veier, sperret, fukt, z }, {});
  assert.ok(!f.feil, f.feil); assert.equal(f.status, 'forslag');
  const pts = f.geometri.coordinates.flat().map(([lon, lat]) => geoTilUtm(lon, lat, 33)).map(([x, y]) => [x - X, y - Y]);
  assert.equal(f.stat.vaat, 0, 'krysser myra i den tørre åpningen');
  assert.ok(!pts.some(([x, y]) => x > 115 && x < 165 && y > 145 && y < 195), 'går utenom kulturminnet med sikringssone');
  assert.ok(f.stat.dekketAndel >= 90, `dekker tømmeret (${f.stat.dekketAndel} %)`);
  assert.ok(f.stat.maksSide <= DV.STANDARD.maksSide, 'sidehelling innenfor grensen');
  assert.equal(f.velteplasser.length >= 1, true);
  const rett = f.rett; assert.ok(rett.vaat > 0, 'rett linje til veien ville gått over myr');
  // Eksisterende traktorvei gjennom åpningen brukes (ingen nye inngrep der).
  const spor = [{ type: 'LineString', coordinates: [[X + 400, Y], [X + 400, Y + 300]] }];
  const f2 = DV.lagForslag(g, { felt, veier, sperret: [], fukt, z, spor }, {});
  assert.ok(f2.stat.paaSpor > 100, `bruker traktorveien (${f2.stat.paaSpor} m)`); assert.ok(f2.stat.nyttSpor < f.stat.lengde, 'mindre nytt spor');
  // Uten bilvei: feilmelding. Helt sperret: feilmelding.
  assert.match(DV.lagForslag(DV.lagRutenett(felt.map((x) => x.geometri), [], { celle: 20 }), { felt, veier: [] }).feil, /bilvei/);
  assert.match(DV.lagForslag(g, { felt, veier, sperret: [kv(-100, 150, 800, 190)] }).feil, /farbar/);
  // Offentlig veg: sporet kan ende der (og rådet nevner arbeidsvarsling), men en privat veg litt lenger unna foretrekkes.
  const fo = DV.lagForslag(g, { felt, veier: [], offentlige: veier, fukt, z }, {});
  assert.ok(fo.stat.offentligVelteplass); assert.ok(fo.rad.some((r) => /arbeidsvarslingsplan/.test(r)));
  const privat = [{ type: 'LineString', coordinates: [[X - 50, Y + 560], [X + 520, Y + 560]] }];
  const g3 = DV.lagRutenett(felt.map((x) => x.geometri), [...veier, ...privat], { celle: 10 });
  const fp = DV.lagForslag(g3, { felt, veier: privat, offentlige: veier }, {});
  assert.ok(!fp.stat.offentligVelteplass, 'privat veg nord for flatene velges framfor fylkesvegen');
  // Råd og GPX
  assert.ok(f.rad.some((r) => /kommunen/.test(r))); assert.match(DV.lagForslag(g, { felt, veier, fukt, z }, { dekning: 80 }).rad[0], /høyst 80 m/);
  const x = DV.gpx('Driftsveg 2026-1', f.geometri, f.velteplasser); assert.match(x, /<trkseg>/); assert.match(x, /Velteplass 1/);
});

test('Skiltplan: arbeidsvarsling ved velteplass, kryssing og hogst inntil offentlig veg, stier og krav', async () => {
  const SP = await import('../js/skiltplan.js');
  const X = 600000; const Y = 6700000; const P = (x, y) => [X + x, Y + y];
  const kv = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), P(x0, y0)]] });
  const fv = { kategori: 'F', ref: 'FV224', linjer: [[P(-1000, 0), P(-200, 0)], [P(-200, 0), P(1000, 0)]], fartDeler: [{ fart: 80, linjer: [[P(-1000, 0), P(1000, 0)]] }] };
  const g = { felt: [kv(-100, 20, 100, 200)], velteplasser: [P(0, 10)], driftsveg: [[P(300, -100), P(300, 100)]], offentlige: [fv], stier: [[P(-400, 150), P(-50, 150)]], idag: '2026-11-09' };
  const r = SP.lagSkiltplan(g);
  assert.deepEqual(r.situasjoner.map((s) => s.type).sort(), ['hogst-ved-veg', 'kryssing', 'sti', 'velteplass']);
  // Velteplass: 110 Vegarbeid + 808 «Tømmerlasting» 200 m før i begge retninger (80 km/t), og nedsatt fart 60.
  const v = r.skilt.filter((s) => s.situasjon === 'A1' && s.skilt[0] === '110');
  assert.equal(v.length, 2); assert.equal(v[0].tekst, 'Tømmerlasting');
  const xs = v.map((s) => Math.round(SP.utmPunkt(s.punkt)[0] - X)).sort((a, b) => a - b);
  assert.ok(Math.abs(xs[0] + 200) <= 6 && Math.abs(xs[1] - 200) <= 6, `200 m hver vei langs vegen, også over skjøten mellom segmentene (${xs})`);
  assert.equal(r.skilt.filter((s) => s.situasjon === 'A1' && s.skilt[0] === '362').every((s) => s.fart === 60), true);
  // Kryssing: 156 Annen fare med «Kryssende tømmertransport».
  const k = r.skilt.filter((s) => s.skilt[0] === '156'); assert.equal(k.length, 2); assert.equal(k[0].tekst, 'Kryssende tømmertransport');
  // Sti inn i fareområdet (hogstflaten + 90 m).
  const sti = r.skilt.filter((s) => s.situasjon.startsWith('D')); assert.equal(sti.length, 1); assert.match(sti[0].tekst, /90 m/);
  assert.ok(Math.abs(SP.utmPunkt(sti[0].punkt)[0] - X + 190) < 8, 'skiltet står der stien når sikkerhetssonen');
  // Søknad og krav
  assert.equal(r.soknader.length, 1); assert.equal(r.soknader[0].myndighet, 'Statens vegvesen'); assert.match(r.soknader[0].hvordan, /Din side/);
  const krav = r.krav.map((x) => x.id); for (const id of ['plan', 'kompetanse', 'avstand3', 'skjaering', 'bunnflo', 'kryssing', 'felling', 'sti-skilt', 'sti-rydd', 'kraft', 'fjern']) assert.ok(krav.includes(id), id);
  assert.ok(r.krav.every((x) => SP.KILDER[x.kilde]), 'alle krav har kilde');
  // Kommunal veg 40 km/t: kortere avstand, kommunen søkes, ingen fartsreduksjon.
  const r2 = SP.lagSkiltplan({ ...g, driftsveg: [], stier: [], offentlige: [{ kategori: 'K', ref: 'KV1001', linjer: fv.linjer, fart: 40 }] });
  assert.equal(r2.soknader[0].myndighet, 'kommunen'); assert.ok(!r2.skilt.some((s) => s.skilt.includes('362'))); assert.equal(r2.situasjoner[0].avstand, 75);
  // Velteplass ved privat skogsbilveg, langt fra offentlig veg: ingen søknad, infoskilt.
  const r3 = SP.lagSkiltplan({ felt: [kv(-100, 1020, 100, 1200)], velteplasser: [P(0, 1010)], offentlige: [fv], private: [{ kategori: 'S', ref: 'SV12', linjer: [[P(-300, 1005), P(300, 1005)]] }], stier: [] });
  assert.equal(r3.soknader.length, 0); assert.equal(r3.situasjoner[0].type, 'velteplass-privat'); assert.match(r3.skilt[0].merknad, /kommunen/);
  assert.ok(!r3.krav.some((x) => x.id === 'plan'));
  // Avstand etter fart, og vegens ende
  // Spor som bare ender ved vegen er ingen kryssing; to velteplasser tett langs samme veg deler skiltsett.
  assert.equal(SP.krysninger([[P(300, 300), P(300, 2)]], fv.linjer).length, 0); assert.equal(SP.krysninger([[P(300, 100), P(300, -100)]], fv.linjer).length, 1);
  const r4 = SP.lagSkiltplan({ ...g, driftsveg: [], stier: [], velteplasser: [P(0, 10), P(80, 12)] });
  const a2 = r4.situasjoner.find((s) => s.id === 'A2'); assert.equal(a2.sammeSkilt, 'A1'); assert.equal(r4.skilt.filter((s) => s.skilt[0] === '110' && s.tekst === 'Tømmerlasting').length, 2);
  assert.deepEqual([30, 50, 60, 80, 90].map(SP.skiltAvstand), [75, 75, 150, 200, 250]);
  const kort = SP.langsVeg(P(0, 0), [{ linjer: [[P(-50, 0), P(400, 0)]] }], 200).map((x) => x.avstand).sort((a, b) => a - b);
  assert.ok(kort[0] <= 52 && kort[1] >= 195, `vegen slutter etter 50 m den ene veien (${kort})`);
  assert.match(SP.skiltSvg(r.skilt[0]), /<svg/); assert.match(SP.skiltTekst({ skilt: ['362'], fart: 60 }), /362 Fartsgrense 60/);
});

test('Oppdrag: arbeidsflyt med neste steg, og brukerveiledningen dekker alle hjelpelenker', async () => {
  const OP = await import('../js/oppdrag.js'); const HJ = await import('../js/hjelp.js');
  const o = { type: 'sluttavvirkning', status: 'utkast', sjekk: {} };
  let st = OP.stegFor(o);
  assert.deepEqual(st.map((x) => x.id), ['periode', 'driftsveg', 'skiltplan', 'utforer', 'bestilt', 'maskin', 'sjekk', 'utfort', 'eudr']);
  assert.equal(st.find((x) => x.neste).id, 'periode');
  o.periode = { fra: '2027-01-10' }; st = OP.stegFor(o);
  assert.equal(st.find((x) => x.neste).id, 'skiltplan', 'valgfri driftsveg hoppes over når neste velges');
  o.skiltplan = { status: 'beholdt' }; o.utforer = { navn: 'Hogst AS' }; o.status = 'bestilt'; st = OP.stegFor(o);
  assert.equal(st.find((x) => x.neste).id, 'sjekk'); assert.match(st.find((x) => x.id === 'sjekk').tekst, /0 av \d+/);
  for (const k of OP.typeFor('sluttavvirkning').sjekk) o.sjekk[k.id] = true; o.status = 'utfort'; st = OP.stegFor(o);
  assert.ok(!st.some((x) => x.neste), 'ferdig oppdrag har ikke neste steg');
  const p = OP.stegFor({ type: 'planting', status: 'utkast' }); assert.ok(!p.some((x) => x.id === 'driftsveg' || x.id === 'maskin' || x.id === 'eudr')); assert.ok(p.find((x) => x.id === 'skiltplan').valgfri);
  // Hjelpelenker i kode og HTML peker til kapitler som finnes, og søket finner dem.
  const ider = new Set(HJ.KAPITLER.map((k) => k.id)); assert.equal(ider.size, HJ.KAPITLER.length);
  const filer = ['../index.html', '../js/app.js', '../js/oppdrag-ui.js', '../js/hjelp.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  const brukt = [...filer.matchAll(/data-hjelp="([a-z-]+)"/g)].map((m) => m[1]);
  assert.ok(brukt.length >= 6); for (const id of brukt) assert.ok(ider.has(id), `kapittel ${id} finnes`);
  for (const id of ['tiltak', 'oppdrag', 'driftsveg', 'skiltplan', 'tilbud', 'maskin']) assert.ok(ider.has(id));
  assert.equal(HJ.sok('arbeidsvarsling')[0].id, 'skiltplan'); assert.ok(HJ.sok('stikkveg').some((k) => k.id === 'driftsveg')); assert.equal(HJ.sok('xyzzy').length, 0);
  assert.match(HJ.innholdHtml('oppdrag'), /Neste steg|neste steg/); assert.match(HJ.heleHtml('SkogIQ.ai', '1.0'), /<h2>.*Kom i gang/);
});

test('Ajourføring fra HPR: hogd flate, deling, egenskaper, tiltak, rydding, nytt bestand og angre', async () => {
  let PC = null; try { PC = (await import('polygon-clipping')).default; } catch { return; /* valgfritt i testmiljøet */ }
  const AJ = await import('../js/ajourforing.js');
  const X = 600000; const Y = 6700000; const g = (x, y) => utmTilGeo(X + x, Y + y, 33);
  const kv = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]] });
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stammer = [];
  for (let i = 0; i < 2000; i++) stammer.push({ pos: g(rnd() * 100, rnd() * 200), treslag: 'G', fub: 0.25, dato: '2026-10-02' }); // flatehogst i vestre halvdel av A
  for (let i = 0; i < 600; i++) stammer.push({ pos: g(220 + rnd() * 180, rnd() * 170), treslag: 'F', fub: 0.2, dato: '2026-10-05' }); // tynning i B
  for (let i = 0; i < 400; i++) stammer.push({ pos: g(500 + rnd() * 50, rnd() * 50), treslag: 'L', fub: 0.1, dato: '2026-10-06' }); // utenfor planen
  const S = { bestand: [
    { id: 'A', nr: '6', areal: 40, treslag: 'G', bonitet: 17, alder: 90, volumDaa: 25, treantall: 60, hogstklasse: 5, geometri: kv(0, 0, 200, 200), tiltak: [{ id: 't1', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }, { id: 't2', type: 'gjodsling', aar: 2028, status: 'planlagt' }] },
    { id: 'B', nr: '7', areal: 36, treslag: 'F', bonitet: 11, alder: 60, volumDaa: 18, treantall: 90, hogstklasse: 4, geometri: kv(210, 0, 410, 180), tiltak: [{ id: 't3', type: 'tynning', aar: 2027, status: 'planlagt' }, { id: 't4', type: 'tynning', aar: 2032, status: 'planlagt' }, { id: 't5', type: 'sluttavvirkning', aar: 2050, status: 'planlagt' }] },
  ], oppdrag: [{ id: 'o1', linjer: [{ bestandId: 'A', tiltakId: 't1' }] }] };
  const hf = AJ.hogdFlate(stammer.slice(0, 2000), PC); const ha = AJ.hogdFlate(stammer.slice(0, 2000), PC).mp;
  assert.ok(hf.mp.length === 1, 'én sammenhengende hogd flate'); void ha;
  const res = AJ.lagForslag(S, stammer, PC, { iAar: 2026 });
  const [fa, fb] = res.forslag;
  assert.equal(fa.nr, '6'); assert.equal(fa.type, 'flatehogst'); assert.equal(fa.anbefalt, 'del'); assert.ok(fa.dekning > 0.45 && fa.dekning < 0.62, `dekning ${fa.dekning}`);
  assert.ok(fa.arealDel > 19 && fa.arealDel < 24 && Math.abs(fa.arealDel + fa.arealRest - 40) < 0.2, 'del + rest = bestandet');
  assert.deepEqual(AJ.egenskaper(S, fa).map((x) => x.felt), ['hogstklasse', 'alder', 'volumDaa', 'treantall', 'tetthetsklasse']);
  assert.deepEqual(AJ.tiltakFor(fa).map((x) => `${x.handling}:${x.type}`), ['utfort:sluttavvirkning', 'ny:markberedning', 'ny:planting', 'ny:ungskogpleie']);
  assert.match(fa.tiltak.find((x) => x.type === 'markberedning').tekst, /flekker\/daa/);
  // Velger brukeren «hele», ryddes også tiltak som ikke er aktuelle etter flatehogst (gjødsling).
  fa.valg = 'hele'; assert.ok(AJ.tiltakFor(fa).some((x) => x.handling === 'fjern' && x.type === 'gjodsling')); fa.valg = 'del';
  assert.equal(fb.type, 'tynning'); assert.equal(fb.anbefalt, 'hele');
  assert.deepEqual(AJ.tiltakFor(fb).map((x) => `${x.handling}:${x.type}:${x.aar}`), ['utfort:tynning:2027', 'fjern:tynning:2032'], 'sluttavvirkning 2050 beholdes');
  assert.deepEqual(AJ.egenskaper(S, fb).map((x) => [x.felt, x.etter]), [['volumDaa', 14.7], ['treantall', 73]]);
  assert.ok(res.utenfor && res.utenfor.areal > 1.5 && !res.utenfor.valgt, 'hogd flate utenfor planen foreslås, men er ikke valgt');
  // Bruker fjerner ungskogpleie, og vil ha nytt bestand av flaten utenfor.
  fa.tiltak.find((x) => x.type === 'ungskogpleie').valgt = false; res.utenfor.valgt = true;
  let n = 0; const post = AJ.anvend(S, res, { idag: '2026-11-10', nyId: (p) => `${p}${++n}` });
  const ny = S.bestand.find((b) => b.id === 'b1'); const a = S.bestand.find((b) => b.id === 'A'); const b = S.bestand.find((x) => x.id === 'B');
  assert.equal(S.bestand.length, 4); assert.equal(ny.nr, '8'); assert.equal(ny.hogstklasse, 1); assert.equal(ny.alder, 0); assert.equal(ny.volumDaa, 0);
  assert.deepEqual(ny.tiltak.map((x) => `${x.type}:${x.status}`), ['sluttavvirkning:utfort', 'markberedning:planlagt', 'planting:planlagt']);
  assert.equal(ny.tiltak[0].utfortM3, 500); assert.equal(S.oppdrag[0].linjer[0].bestandId, 'b1', 'oppdraget følger det utførte tiltaket');
  assert.equal(a.hogstklasse, 5); assert.equal(a.areal, fa.arealRest); assert.deepEqual(a.tiltak.map((x) => `${x.type}:${x.status}`).sort(), ['gjodsling:planlagt', 'sluttavvirkning:planlagt'], 'resten beholder planlagte tiltak');
  assert.equal(b.volumDaa, 14.7); assert.deepEqual(b.tiltak.map((x) => `${x.type}:${x.aar}:${x.status}`), ['tynning:2027:utfort', 'sluttavvirkning:2050:planlagt']);
  assert.ok(S.bestand.some((x) => /utenfor bestandene/.test(x.merknad || '')), 'nytt bestand av flaten utenfor');
  assert.ok(post.logg.length >= 6); assert.equal(S.ajourforinger.length, 1);
  // Foryngelsen har antall og årstall: hogd i oktober → markberedning og planting våren etter, foryngelsesfrist om tre år.
  const mb = ny.tiltak.find((x) => x.type === 'markberedning'); const pl = ny.tiltak.find((x) => x.type === 'planting');
  assert.equal(mb.aar, 2027); assert.ok(mb.flekkerDaa >= pl.plantetall && mb.flekker > 0, 'flere flekker enn planter');
  assert.equal(pl.aar, 2027); assert.equal(pl.frist, 2029); assert.ok(pl.plantetall >= 190 && pl.planter > 0); assert.match(pl.kommentar, /planter\/daa, totalt ca\. [\d\s ]+ planter/);
  assert.ok(post.logg.some((l) => /Foryngelse for bestand 8 lagt inn/.test(l)));
  // Kart og angre
  AJ.lagreKart(S, { id: post.id, navn: 'test.hpr', stammer, hogd: res.hogd, dato: post.dato });
  const gj = AJ.kartGeojson(S.hogstdata); assert.ok(gj.features.some((f) => f.properties.lag === 'hogd')); assert.equal(gj.features.filter((f) => f.properties.lag === 'stamme').length, 3000);
  S.oppdrag[0].status = 'utfort'; assert.match(AJ.oppsummer(res.forslag[0]), /\(\d+,\d av /, 'desimalkomma');
  assert.ok(AJ.angre(S, post.id)); assert.equal(S.oppdrag[0].status, 'pagar', 'oppdraget er ikke lenger utført'); assert.equal(S.bestand.length, 2); assert.equal(S.bestand.find((x) => x.id === 'A').areal, 40); assert.equal(S.bestand.find((x) => x.id === 'B').tiltak.length, 3);
  assert.equal(S.oppdrag[0].linjer[0].bestandId, 'A'); assert.equal(S.ajourforinger.length, 0);
  // «Ikke endre» gir ingen endringer.
  const r2 = AJ.lagForslag(S, stammer, PC, { iAar: 2026 }); for (const f of r2.forslag) f.valg = 'ingen'; AJ.anvend(S, r2, {}); assert.equal(S.bestand.find((x) => x.id === 'A').hogstklasse, 5);
});

test('Be om tilbud (enkel veiviser): kandidater per type, tiltak i aktive oppdrag holdes utenfor', async () => {
  const HT = await import('../js/tilbud-hurtig.js');
  const S = { bestand: [
    { id: 'a', nr: '2', tiltak: [{ id: 't1', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }, { id: 't2', type: 'planting', aar: 2028, status: 'planlagt' }] },
    { id: 'b', nr: '10', tiltak: [{ id: 't3', type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }, { id: 't4', type: 'tynning', aar: 2026, status: 'utfort' }] },
    { id: 'c', nr: '3', tiltak: [{ id: 't5', type: 'sluttavvirkning', aar: 2026, status: 'planlagt', oppdragId: 'o1' }, { id: 't6', type: 'ungskogpleie', aar: 2030, status: 'planlagt' }] },
  ], oppdrag: [{ id: 'o1', status: 'bestilt', linjer: [{ bestandId: 'c', tiltakId: 't5' }] }] };
  const g = HT.grupper(S, 2026);
  assert.deepEqual(g.map((x) => x.type), ['sluttavvirkning', 'planting', 'ungskogpleie'], 'tidligste år først, utførte tiltak er ikke med');
  assert.deepEqual(g[0].liste.map((x) => x.bestand.nr), ['10', '2'], 'sortert på år, og tiltaket i et aktivt oppdrag er utelatt');
  S.oppdrag[0].status = 'utfort'; assert.equal(HT.grupper(S, 2026)[0].liste.length, 3, 'avsluttet oppdrag binder ikke tiltaket');
});

test('Måleverktøy: lengde, areal, omkrets og volum per bestand og treslag', async () => {
  const MA = await import('../js/maaling.js'); const MO = await import('../js/model.js');
  const X = 600000; const Y = 6700000; const g = (x, y) => utmTilGeo(X + x, Y + y, 33);
  const kv = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1), g(x0, y0)]] });
  const l = MA.lengde([g(0, 0), g(300, 0), g(300, 400)]); assert.ok(Math.abs(l.total - 700) < 0.5); assert.equal(l.deler.length, 2);
  const f = MA.flate([g(0, 0), g(100, 0), g(100, 100), g(0, 100)]); assert.ok(Math.abs(f.areal - 10000) < 5); assert.ok(Math.abs(f.omkrets - 400) < 0.5, 'flaten lukkes automatisk');
  assert.equal(MA.lengdeTekst(1234), '1,23 km'); assert.match(MA.arealTekst(2500), /2,5 daa/); assert.match(MA.arealTekst(150000), /15,0 ha/);
  // Treslagsandeler fra importfelt (prosent) og fra SR16-skogtype.
  assert.deepEqual(MO.treslagAndel({ G: 60, F: 30, L: 10 }), { G: 0.6, F: 0.3, L: 0.1 }); assert.equal(MO.treslagAndel({}), null);
  const nb = MO.normaliserBestand({ BESTANDNR: '1', GRAN_PST: 70, FURU_PST: 30 }, null, 10); assert.deepEqual(nb.treslagAndel, { G: 0.7, F: 0.3, L: 0 });
  let PC = null; try { PC = (await import('polygon-clipping')).default; } catch { return; /* valgfritt i testmiljøet */ }
  const S = { bestand: [
    { id: 'a', nr: '1', treslag: 'G', areal: 20, volumDaa: 20, treslagAndel: { G: 0.6, F: 0.4, L: 0 }, geometri: kv(0, 0, 200, 100) },
    { id: 'b', nr: '2', treslag: 'L', areal: 20, volumDaa: 10, geometri: kv(200, 0, 400, 100) },
    { id: 'c', nr: '3', treslag: 'F', areal: 20, volumDaa: 30, geometri: kv(0, 500, 200, 600) },
  ] };
  // Flate over halve bestand 1 (10 daa) og halve bestand 2 (10 daa), og 5 daa utenfor bestandene.
  const v = MA.volum(S, [g(100, -50), g(300, -50), g(300, 100), g(100, 100)], PC);
  assert.equal(v.rader.length, 2); assert.ok(Math.abs(v.m3 - 300) < 1, `200 + 100 m³ (${v.m3})`);
  assert.ok(Math.abs(v.perTreslag.G - 120) < 1 && Math.abs(v.perTreslag.F - 80) < 1 && Math.abs(v.perTreslag.L - 100) < 1, JSON.stringify(v.perTreslag));
  assert.ok(Math.abs(v.utenfor - 10000) < 20, 'arealet utenfor bestandene'); assert.ok(Math.abs(v.m3Daa - 15) < 0.1, 'm³/daa på skogarealet');
  assert.equal(v.fordelingKilde, 'blandet'); assert.ok(Math.abs(v.rader.find((r) => r.nr === '1').andelAvBestand - 0.5) < 0.01);
  assert.match(MA.sammendrag({ modus: 'areal', len: MA.lengde([]), fl: MA.flate([g(100, -50), g(300, -50), g(300, 100), g(100, 100)]), vol: v }), /Gran: 120 m³/);
  assert.equal(MA.volum(S, [g(0, 0), g(10, 0)], PC), null, 'for få punkter');
});

test('Treslag: fordeling med kilde, volum per treslag, registrering og treantall per treslag i hogstklasse II', async () => {
  const T = await import('../js/treslag.js'); const { normaliserBestand } = await import('../js/model.js');
  // Bare hovedtreslag → alt på det
  const b = { id: 'b1', nr: '1', treslag: 'G', bonitet: 17, areal: 10, alder: 70, volumDaa: 30, hogstklasse: 5, tiltak: [] };
  let v = T.volumPerTreslag(b); assert.equal(v.kilde, 'hovedtreslag'); assert.equal(v.rader[0].m3, 300); assert.equal(v.rader[2].m3, 0);
  // Registrert fordeling (prosent, skaleres til 100 %)
  assert.ok(T.settTreslagAndel(b, { G: '60', F: '30', L: '10' })); v = T.volumPerTreslag(b);
  assert.equal(v.kilde, 'registrert'); assert.deepEqual(v.rader.map((r) => Math.round(r.m3)), [180, 90, 30]); assert.equal(Math.round(v.rader[1].daa), 9);
  assert.ok(T.settTreslagAndel(b, { G: '2', F: '1', L: '1' })); assert.deepEqual(b.treslagAndel, { G: 0.5, F: 0.25, L: 0.25 });
  assert.equal(T.settTreslagAndel(b, { G: 'x' }), false); assert.equal(T.settTreslagAndel(b, { G: '120' }), false);
  assert.ok(T.settTreslagAndel(b, { F: '80', G: '20' })); assert.equal(T.avvikHovedtreslag(b), 'F', 'furu dominerer, men hovedtreslaget er gran');
  assert.ok(T.settTreslagAndel(b, {})); assert.equal(b.treslagAndel, undefined); assert.equal(T.fordeling(b).kilde, 'hovedtreslag');
  // Import fra plan og fra SR16
  const imp = normaliserBestand({ BESTNR: '2', TRESLAG: 'G', AREAL: 5, GRAN_PST: 70, FURU_PST: 20, LAUV_PST: 10, VOLUM_DAA: 20 }); assert.equal(T.fordeling(imp).kilde, 'import'); assert.equal(T.fordeling(imp).andel.G, 0.7);
  const sr = normaliserBestand({ BESTNR: '3', TRESLAG: 'G', AREAL: 5, GRAN_PST: 50, FURU_PST: 50, KILDE: 'SR16' }); assert.equal(T.fordeling(sr).kilde, 'sr16');
  // Rotnetto veies etter fordelingen (verdi, tiltak og rapporter bruker samme)
  const M = await import('../js/model.js'); const I = M.STANDARD_INNSTILLINGER;
  const bl = { ...b, treslagAndel: { G: 0.6, F: 0.4 } };
  assert.equal(Math.round(M.rotnettoPerM3(bl, I) * 100), Math.round((0.6 * M.rotnettoPerM3('G', I) + 0.4 * M.rotnettoPerM3('F', I)) * 100));
  assert.equal(M.rotnettoPerM3({ treslag: 'F' }, I), M.rotnettoPerM3('F', I), 'uten fordeling: hovedtreslaget');
  assert.equal(Math.round(M.hogstNettoPerM3('lukkethogst', bl, I)), Math.round(M.rotnettoPerM3(bl, I) - (I.lukketTillegg ?? 40)));
  const vb = T.volumPerTreslag(bl, I); assert.equal(Math.round(vb.netto), Math.round(vb.m3 * M.rotnettoPerM3(bl, I))); assert.equal(Math.round(vb.rader[1].netto), Math.round(vb.rader[1].m3 * M.rotnettoPerM3('F', I)));
  assert.match(T.treslagKortHtml(vb), /Gran 60 %[\s\S]*Furu 40 %/);
  // Hogstklasse II: treantall per treslag
  const u = { id: 'u', nr: '4', treslag: 'G', bonitet: 17, areal: 8, alder: 12, hogstklasse: 2, treslagAndel: { G: 0.8, F: 0.2 }, tiltak: [] };
  assert.ok(T.visTreantallTreslag(u)); assert.ok(!T.visTreantallTreslag(b));
  let d = T.treantallPerTreslag(u); assert.equal(d.for.kilde, 'beregnet'); assert.ok(d.for.L > 0 && d.for.G > d.for.F, 'gran mer enn furu etter fordelingen');
  assert.ok(Math.abs(d.for.sum - (await import('../js/ungskog.js')).ungskogData(u).treantallFor.verdi) <= 2, 'summen er treantallet før regulering');
  assert.ok(d.etter.sum <= d.maal + 1 && d.etter.G + d.etter.F >= d.etter.L, 'etter regulering: bartrærne spares');
  assert.ok(T.settTreantallTreslag(u, 'for', { G: '900', F: '100', L: '1 400' }, { idag: '2026-11-11' }));
  d = T.treantallPerTreslag(u); assert.deepEqual([d.for.G, d.for.F, d.for.L, d.for.sum, d.for.kilde], [900, 100, 1400, 2400, 'registrert']); assert.equal(u.ungskog.treantallFor, 2400);
  assert.equal(d.etter.kilde, 'beregnet'); assert.ok(d.etter.G > d.etter.F);
  assert.ok(T.settTreantallTreslag(u, 'etter', { G: 180, F: 20, L: 20 })); assert.equal(T.treantallPerTreslag(u).etter.sum, 220); assert.equal(u.ungskog.treantallEtter, 220);
  assert.equal(T.settTreantallTreslag(u, 'for', { G: '-1' }), false); assert.equal(T.settTreantallTreslag(u, 'feil', {}), false);
  // Ny total via ungskogfeltet erstatter fordelingen per treslag
  const { settUngskog } = await import('../js/ungskog.js'); settUngskog(u, 'treantallFor', '1500'); assert.equal(u.ungskog.treslagFor, undefined); assert.equal(T.treantallPerTreslag(u).for.kilde, 'fordelt'); assert.equal(T.treantallPerTreslag(u).for.sum, 1500);
  assert.ok(T.settTreantallTreslag(u, 'etter', { G: '', F: '', L: '' })); assert.equal(u.ungskog.treantallEtter, undefined);
});

test('Artsfilter: Artskart og Rødlista, livsmiljøprofil, plassering og S1–S3 per tiltak', async () => {
  const A = await import('../js/artsfilter.js');
  const grense = { type: 'Polygon', coordinates: [[[11.30, 60.80], [11.32, 60.80], [11.32, 60.81], [11.30, 60.81], [11.30, 60.80]]] };
  const b = A.boks(grense, 200); assert.ok(b[0] < 11.30 && b[1] < 60.80 && b[2] > 11.32 && b[3] > 60.81); assert.match(A.wkt(b), /^POLYGON\(\(/);
  // Falske tjenester: Artskart (2 sider) og Rødlista (id, og norsk navn for arter med nytt vitenskapelig navn)
  const obs = (id, navn, vit, sci, status, lon, lat, ekstra = {}) => ({ Id: id, Name: navn, ScientificName: vit, ScientificNameId: sci, Status: status, klass: ekstra.klass || 'Lecanoromycetes', kingdom: ekstra.kingdom || 'Fungi', East: lon, North: lat, Precision: ekstra.pres ?? '25', CollectedDate: ekstra.dato || '12.06.2021', Habitat: 'gammel granskog', ObsUrl: `https://artskart/${id}`, Behavior: ekstra.atferd || [], Collector: 'Hemmelig Person', PropertyUrls: [{ Type: 'Norsk Rødliste 2021', Url: `https://rl/${sci}` }] });
  const side0 = [obs('a', 'gubbeskjegg', 'Alectoria sarmentosa', 1, 'NT', 11.31, 60.805), obs('b', 'hønsehauk', 'Astur gentilis', 2, 'VUº', 11.311, 60.805, { klass: 'Aves', kingdom: 'Animalia' }), obs('c', 'gråmåke', 'Larus argentatus', 3, 'VU', 11.315, 60.806, { klass: 'Aves', kingdom: 'Animalia' })];
  const side1 = [obs('d', 'rynkeskinn', 'Phlebia centrifuga', 4, 'VU', 11.36, 60.84, { dato: '03.1950' }), obs('e', 'kjempebarkbille', 'Dendroctonus micans', 5, 'NT', 11.3105, 60.8051, { pres: '900' }), obs('f', 'storfugl', 'Tetrao urogallus', 6, 'NT', 11.312, 60.805, { klass: 'Aves', kingdom: 'Animalia', atferd: ['reproductive'] })];
  const RL = { 1: { id: 11, scientificNameId: 1, scientificName: 'Alectoria sarmentosa', popularName: 'gubbeskjegg', category: 'NT', speciesGroup: 'Lav', mainHabitat: ['Fastmarksskogsmark'], expertStatement: '<i>Gubbeskjegg</i> vokser på greiner av gran i gammel skog med lang kontinuitet og høy luftfuktighet.' },
    3: { id: 13, scientificNameId: 3, scientificName: 'Larus argentatus', popularName: 'gråmåke', category: 'VU', speciesGroup: 'Fugler', mainHabitat: ['Saltvannssystemer', 'Ferskvannssystemer'], expertStatement: 'Hekker ved kysten.' },
    4: { id: 14, scientificNameId: 4, scientificName: 'Phlebia centrifuga', popularName: 'rynkeskinn', category: 'VU', speciesGroup: 'Sopper', mainHabitat: ['Fastmarksskogsmark'], expertStatement: 'Vokser på læger av gran i gammel skog.' },
    5: { id: 15, scientificNameId: 5, scientificName: 'Dendroctonus micans', popularName: 'kjempebarkbille', category: 'NT', speciesGroup: 'Biller', mainHabitat: ['Fastmarksskogsmark'], expertStatement: 'Lever under barken på gamle graner.' },
    6: { id: 16, scientificNameId: 6, scientificName: 'Tetrao urogallus', popularName: 'storfugl', category: 'NT', speciesGroup: 'Fugler', mainHabitat: ['Fastmarksskogsmark', 'Våtmarkssystemer'], expertStatement: 'Storfugl hekker i eldre barskog.' } };
  const hauk = { id: 12, scientificNameId: 3853, scientificName: 'Accipiter gentilis', popularName: 'hønsehauk', category: 'VU', speciesGroup: 'Fugler', mainHabitat: ['Fastmarksskogsmark'], expertStatement: 'Hekker i eldre skog.' };
  const kall = [];
  const hent = async (url) => { kall.push(url); const u = new URL(url);
    if (url.startsWith(A.ARTSKART)) { const s = Number(u.searchParams.get('pageIndex')); assert.equal(u.searchParams.get('filter.status'), 'CR,EN,VU,NT,DD'); return { ok: true, json: async () => ({ TotalCount: 6, TotalPages: 2, Observations: s === 0 ? side0 : side1 }) }; }
    const f = u.searchParams.get('$filter'); assert.match(f, /assessmentArea eq 'N'/);
    if (/scientificNameId in/.test(f)) { const ider = f.match(/in \(([^)]+)\)/)[1].split(',').map(Number); return { ok: true, json: async () => ({ value: ider.map((i) => RL[i]).filter(Boolean) }) }; }
    if (/popularName in/.test(f)) return { ok: true, json: async () => ({ value: /hønsehauk/.test(f) ? [hauk] : [] }) };
    return { ok: false, status: 400 }; };
  const d = await A.hentForEiendom(grense, { hent, naa: () => new Date('2026-11-13T10:00:00Z') });
  assert.equal(d.funn.length, 6); assert.ok(!JSON.stringify(d).includes('Hemmelig Person'), 'innsamlerens navn lagres ikke');
  assert.equal(d.funn[1].status, 'VU', 'tegn bak kategorien fjernes'); assert.equal(d.funn[5].hekking, true); assert.equal(d.funn[3].aar, 1950);
  assert.equal(d.arter[2].navn, 'hønsehauk', 'nytt vitenskapelig navn → slått opp på norsk navn'); assert.ok(kall.some((k) => /popularName/.test(decodeURIComponent(k))));
  assert.match(d.arter[1].tekst, /^Gubbeskjegg vokser/, 'HTML fjernet');
  // Profil
  const pg = A.profil(d.arter[1]); assert.ok(pg.skog && pg.skogHoved && pg.trekk.includes('gammel') && pg.trekk.includes('epifytt') && pg.treslag.includes('G'));
  assert.ok(A.profil(d.arter[5]).trekk.includes('dodved') === false && A.profil(d.arter[4]).trekk.includes('dodved'));
  assert.equal(A.profil(d.arter[3]).skog, false); assert.ok(A.profil(d.arter[6]).mobil && A.profil(d.arter[6]).trekk.includes('hekker'));
  // Plassering
  assert.equal(A.plassering({ lon: 11.31, lat: 60.805, presisjon: 25 }, grense).sted, 'i');
  assert.equal(A.plassering({ lon: 11.31, lat: 60.805, presisjon: 900 }, grense).sted, 'kanskje');
  const naer = A.plassering({ lon: 11.3215, lat: 60.805, presisjon: 10 }, grense); assert.equal(naer.sted, 'naer'); assert.ok(naer.avstand > 50 && naer.avstand < 120);
  // Vurdering per tiltak
  const best = { id: 'b', nr: '1', treslag: 'G', bonitet: 17, alder: 110, hogstklasse: 5, areal: 20, geometri: grense, tiltak: [{ type: 'sluttavvirkning', status: 'planlagt', aar: 2027 }, { type: 'groftrensk', status: 'planlagt', aar: 2027 }, { type: 'tynning', status: 'utfort', aar: 2010 }] };
  const v = A.vurderBestand(d, best, { iAar: 2026 }); assert.deepEqual(v.tiltak.map((t) => t.type), ['sluttavvirkning', 'groftrensk'], 'bare planlagte tiltak');
  const s = Object.fromEntries(v.tiltak[0].arter.map((a) => [a.navn, a]));
  assert.equal(s.gubbeskjegg.niva, 'S1'); assert.match(s.gubbeskjegg.grunner.join(' '), /gammel skog.*sårbar for hogst/);
  assert.equal(s.gråmåke.niva, 'S3'); assert.match(s.gråmåke.grunner.join(' '), /lever ikke i skog/);
  assert.equal(s.hønsehauk.niva, 'S2', 'mobil art uten hekking i bestandet'); assert.match(s.hønsehauk.grunner.join(' '), /mobil art/);
  assert.equal(s.storfugl.niva, 'S1', 'hekking registrert i bestandet'); assert.match(s.storfugl.grunner.join(' '), /hekketida/);
  assert.equal(s.kjempebarkbille.funn[0].sted, 'kanskje');
  assert.ok(!s.rynkeskinn, 'funn over 1 km unna tas ikke med');
  assert.equal(v.tiltak[1].arter.find((a) => a.navn === 'gubbeskjegg').niva, 'S2', 'grøfting påvirker gubbeskjegg mindre enn hogst');
  // Ungskog: arten trenger gammel skog, gammelt funn → ned ett nivå
  const ung = { ...best, hogstklasse: 2, alder: 12, tiltak: [{ type: 'sluttavvirkning', status: 'planlagt' }] };
  const dGammel = { ...d, funn: d.funn.map((f) => (f.sciId === 1 ? { ...f, aar: 1990 } : f)) };
  assert.match(A.vurderBestand(dGammel, ung, { iAar: 2026 }).tiltak[0].arter.find((a) => a.navn === 'gubbeskjegg').grunner.join(' '), /hogstklasse 2/);
  // Uten planlagte tiltak vurderes sluttavvirkning; lenker
  assert.equal(A.vurderBestand(d, { ...best, tiltak: [] }).tiltak[0].antatt, true);
  assert.ok(A.lenker(s.gubbeskjegg).some((l) => /scholar/.test(l.url)) && A.lenker(s.gubbeskjegg)[0].url === 'https://artsdatabanken.no/lister/rodlisteforarter/2021/11');
  assert.deepEqual(A.vurderBestand(null, best).antall, { S1: 0, S2: 0, S3: 0 });
});

test('Tilbud til nettverket: bare koblede mottakere, innboks med status, varsel i chatten, og lenke for de andre', async () => {
  const { lagTilbudRelay, tilbudApi } = await import('../tilbud-relay.js'); const { lagNettverk } = await import('../nettverk.js'); const TN = await import('../js/tilbud-nettverk.js');
  const B = { 'ola@x.no': { navn: 'ola@x.no', visning: 'Ola Skog', profil: { roller: ['skogeier'] } }, 'kari@x.no': { navn: 'kari@x.no', visning: 'Kari', profil: { roller: ['innkjoper'], foretak: 'Tømmer AS' } }, 'per@x.no': { navn: 'per@x.no', visning: 'Per', profil: { roller: ['entreprenor'] } } };
  let tid = Date.UTC(2026, 10, 16, 9); const n = lagNettverk({ brukere: { hent: (u) => B[u] || null, alle: () => Object.values(B) }, naa: () => tid });
  const k = n.be('ola@x.no', { til: 'kari@x.no', rolle: 'innkjoper' }); n.svar('kari@x.no', k.kobling, 'godta');
  assert.equal(n.koblingMellom('ola@x.no', 'kari@x.no'), k.kobling); assert.equal(n.koblingMellom('kari@x.no', 'ola@x.no'), k.kobling); assert.equal(n.koblingMellom('ola@x.no', 'per@x.no'), null);
  const relay = lagTilbudRelay({ naa: () => tid }); const varsler = [];
  const ctx = (bruker) => ({ bruker: () => (bruker ? { bruker, navn: B[bruker]?.visning } : null), koblet: (a, b) => !!n.koblingMellom(a, b), varsle: (a, b, d) => { varsler.push([a, b, d.tittel]); const kid = n.koblingMellom(a, b); if (kid) n.send(a, kid, `📨 Ny tilbudsforespørsel: ${d.tittel}`); } });
  const kjor = (metode, url, bruker, kropp) => new Promise((ok) => { const h = {}; const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const res = { writeHead(st) { this.s = st; }, end(b) { ok({ status: this.s, d: JSON.parse(b) }); } }; tilbudApi(relay, req, res, new URL(url, 'http://x').pathname, {}, '/api/tilbud', ctx(bruker)); });
  const data = { tittel: 'Sluttavvirkning bestand 3 og 7', typeNavn: 'Sluttavvirkning', sted: 'Løten', svarfrist: '2026-11-30', omfang: { bestand: [{ nr: '3', areal: 12.5 }, { nr: '7', areal: 8 }] }, kontakt: { navn: 'Ola' } };
  // Per er ikke koblet til Ola → kan ikke være nettverksmottaker (bare lenke)
  const r = await kjor('POST', '/api/tilbud', 'ola@x.no', { data, mottakere: [{ id: 'm1', navn: 'Tømmer AS', bruker: 'KARI@x.no' }, { id: 'm2', navn: 'Per', bruker: 'per@x.no' }, { id: 'm3', navn: 'Ekstern AS' }] });
  assert.equal(r.status, 200); assert.deepEqual(r.d.nettverk, ['kari@x.no'], 'bare koblede brukere godtas');
  assert.deepEqual(varsler.map((v) => v[1]), ['kari@x.no']); assert.equal(n.oversikt('kari@x.no').ulest, 1, 'melding i chatten'); assert.match(n.meldinger('kari@x.no', k.kobling).meldinger.at(-1).tekst, /Ny tilbudsforespørsel: Sluttavvirkning/);
  // Innboks
  assert.equal((await kjor('GET', '/api/tilbud/innboks', null)).status, 401);
  let inn = (await kjor('GET', '/api/tilbud/innboks', 'kari@x.no')).d.innboks; assert.equal(inn.length, 1);
  assert.deepEqual([inn[0].tittel, inn[0].fra, inn[0].bestand, inn[0].areal, inn[0].status, inn[0].apnet, inn[0].svart], ['Sluttavvirkning bestand 3 og 7', 'Ola Skog', 2, 20.5, 'sendt', null, null]);
  assert.equal((await kjor('GET', '/api/tilbud/innboks', 'per@x.no')).d.innboks.length, 0, 'Per får den ikke i innboksen');
  // Kari åpner med koden fra innboksen og svarer
  assert.equal(relay.vis(inn[0].id, inn[0].kode).data.tittel, data.tittel);
  assert.ok(relay.svar(inn[0].id, inn[0].kode, { pris: 120000, prisform: 'fast' }).ok);
  inn = relay.innboks('kari@x.no'); assert.ok(inn[0].apnet && inn[0].svart);
  // Tildelt Kari → «Du fikk oppdraget»
  const m1 = Object.values(relay.innboks('kari@x.no'))[0]; relay.oppdater(r.d.id, r.d.eier, { status: 'tildelt', mottakere: { valgt: 'm1' } }); assert.equal(relay.innboks('kari@x.no')[0].vunnet, true);
  // Legg til en nettverksmottaker senere (PUT) gir varsel bare til den nye
  const p2 = n.be('per@x.no', { til: 'ola@x.no', rolle: 'entreprenor' }); n.svar('ola@x.no', p2.kobling, 'godta'); varsler.length = 0;
  const r2 = await kjor('POST', '/api/tilbud', 'ola@x.no', { data: { ...data, tittel: 'Planting' }, mottakere: [{ id: 'a', navn: 'Kari', bruker: 'kari@x.no' }] });
  const pu = await kjor('PUT', `/api/tilbud/${r2.d.id}?e=${r2.d.eier}`, 'ola@x.no', { mottakere: [{ id: 'b', navn: 'Per', bruker: 'per@x.no' }] }); assert.deepEqual(pu.d.nettverk, ['per@x.no']); assert.deepEqual(varsler.map((v) => v[1]), ['kari@x.no', 'per@x.no']);
  assert.equal(relay.innboks('per@x.no')[0].tittel, 'Planting');
  // Uten innlogging (lenke-mottakere og tømmerdeling): ingen nettverksmottakere
  const r3 = relay.opprett({ data, mottakere: [{ id: 'z', navn: 'X', bruker: 'kari@x.no' }] }); assert.deepEqual(r3.nettverk, []);
  // Klientens hjelpere
  assert.equal(TN.passerRolle('sluttavvirkning'), 'innkjoper'); assert.equal(TN.passerRolle('planting'), 'entreprenor');
  const mt = TN.somMottaker({ bruker: 'kari@x.no', navn: 'Kari', foretak: 'Tømmer AS' }, (p) => `${p}1`); assert.deepEqual([mt.bruker, mt.firma, mt.epost, mt.nettverk], ['kari@x.no', 'Tømmer AS', '', true]);
});

test('Tilbud: svar i appen, «ikke aktuelt», beskjed til skogeieren og påminnelse før fristen', async () => {
  const { lagTilbudRelay, tilbudApi, erMottakerKall } = await import('../tilbud-relay.js');
  let tid = Date.UTC(2026, 10, 16, 9); const relay = lagTilbudRelay({ naa: () => tid });
  const ctx = { fra: { bruker: 'ola@x.no', navn: 'Ola' }, koblet: (a, b) => b !== 'ekstern@x.no' };
  const data = { tittel: 'Planting bestand 4', typeNavn: 'Planting', sted: 'Løten', svarfrist: '2026-11-20', enhet: 'planter' };
  const r = relay.opprett({ data, mottakere: [{ id: 'k', navn: 'Kari', bruker: 'kari@x.no' }, { id: 'p', navn: 'Per', bruker: 'per@x.no' }, { id: 'e', navn: 'Ekstern AS' }] }, ctx);
  const kode = (u) => relay.innboks(u)[0].kode;
  assert.ok(erMottakerKall('POST', `/api/tilbud/${r.id}/avslag`)); assert.ok(!erMottakerKall('PUT', `/api/tilbud/${r.id}/avslag`));
  // Påminnelse: ikke før to dager før fristen, deretter én gang per mottaker som ikke har svart
  assert.deepEqual(relay.paminnelser(), []);
  tid = Date.UTC(2026, 10, 18, 9);
  // Kari svarer, Per takker nei
  const sv = relay.svar(r.id, kode('kari@x.no'), { prisform: 'fast', pris: 50000, firma: 'Plant AS' });
  assert.deepEqual([sv.varsel.type, sv.varsel.fra, sv.varsel.til, sv.varsel.firma, sv.varsel.pris], ['svar', 'kari@x.no', 'ola@x.no', 'Plant AS', 50000]);
  assert.equal(relay.svar(r.id, kode('kari@x.no'), { prisform: 'fast', pris: 48000, firma: 'Plant AS' }).varsel.type, 'endret');
  assert.equal(relay.avslaa(r.id, kode('kari@x.no'), { grunn: 'x' }).status, 409, 'har allerede gitt tilbud');
  const av = relay.avslaa(r.id, kode('per@x.no'), { grunn: 'Full ordrebok i desember' });
  assert.deepEqual([av.varsel.type, av.varsel.grunn], ['avslag', 'Full ordrebok i desember']);
  assert.equal(relay.vis(r.id, kode('per@x.no')).avslag.grunn, 'Full ordrebok i desember');
  assert.ok(relay.innboks('per@x.no')[0].avslatt);
  assert.deepEqual(relay.paminnelser(), [], 'ingen påminnelse når alle i nettverket har svart eller takket nei');
  // Skogeierens «nye svar», og sett=1 fjerner dem
  let ny = relay.nyeSvar('ola@x.no'); assert.equal(ny.length, 1); assert.equal(ny[0].svar[0].pris, 48000); assert.equal(ny[0].avslag[0].navn, 'Per');
  assert.deepEqual(relay.nyeSvar('kari@x.no'), []);
  const sf = relay.svarFor(r.id, r.eier); assert.equal(sf.avslag[0].mottakerId, 'p'); assert.equal(relay.nyeSvar('ola@x.no').length, 1, 'stille henting fjerner ikke merket');
  relay.svarFor(r.id, r.eier, { sett: true }); assert.deepEqual(relay.nyeSvar('ola@x.no'), []);
  // Per ombestemmer seg: tilbud opphever avslaget
  tid += 60000; relay.svar(r.id, kode('per@x.no'), { prisform: 'fast', pris: 52000 }); assert.equal(relay.svarFor(r.id, r.eier).avslag.length, 0); assert.equal(relay.nyeSvar('ola@x.no')[0].svar[0].navn, 'Per');
  // Påminnelse til den som verken har svart eller takket nei
  const r2 = relay.opprett({ data: { ...data, tittel: 'Hogst', svarfrist: '2026-11-20' }, mottakere: [{ id: 'k', navn: 'Kari', bruker: 'kari@x.no' }, { id: 'e', navn: 'Ekstern' }] }, ctx);
  const p = relay.paminnelser(); assert.deepEqual(p.map((x) => [x.fra, x.til, x.tittel]), [['ola@x.no', 'kari@x.no', 'Hogst']]);
  assert.deepEqual(relay.paminnelser(), [], 'bare én påminnelse');
  // HTTP: avslag via åpent kall gir svarVarsel, og varselet sendes ikke til klienten
  const varsler = [];
  const kjor = (url, kropp) => new Promise((ok) => { const h = {}; const req = { method: 'POST', url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const res = { writeHead(st) { this.s = st; }, end(b) { ok({ status: this.s, d: JSON.parse(b) }); } }; tilbudApi(relay, req, res, new URL(url, 'http://x').pathname, {}, '/api/tilbud', null, (v) => varsler.push(v)); });
  const h = await kjor(`/api/tilbud/${r2.id}/avslag?k=${relay.innboks('kari@x.no').find((x) => x.tittel === 'Hogst').kode}`, { grunn: 'For langt unna' });
  assert.equal(h.status, 200); assert.equal(h.d.varsel, undefined); assert.deepEqual(varsler.map((v) => [v.type, v.til, v.grunn]), [['avslag', 'ola@x.no', 'For langt unna']]);
  assert.equal((await kjor(`/api/tilbud/${r2.id}/avslag?k=feil`, {})).status, 404);
  // Svarsiden kan vises i appen og gir beskjed til appen
  const { readFileSync: les } = await import('node:fs'); const js = les(new URL('../js/tilbud-svar.js', import.meta.url), 'utf8');
  assert.match(js, /postMessage\(\{ skogiq: 'tilbud'/); assert.match(js, /\/avslag\?k=/);
});

test('Stolpepotensial: furu med høyde, diameter, sakte vekst og alder; gran telles ikke; anslag, feltsjekk og melding', async () => {
  const ST = await import('../js/stolpe.js'); const { lagDemo } = await import('../js/demo.js');
  const base = { id: 'b1', nr: '7', areal: 20, treslag: 'F', bonitet: 11, alder: 110, hogstklasse: 5, volumDaa: 25, treantall: 60, hoyde: 19, ekstra: { OVERHOYDE: 21.5, MIDDELDIAMETER: 27, FURU_PST: 90 }, tiltak: [] };
  const topp = ST.stolpeScore(base, { avstandVei: 120 });
  assert.equal(topp.stjerner, 5, JSON.stringify(topp)); assert.ok(topp.grunner.some((g) => /21,5 m \(SR16\)/.test(g)) && topp.grunner.some((g) => /27 cm/.test(g)) && topp.grunner.some((g) => /F11: sakte vekst/.test(g)));
  // Gran telles ikke, heller ikke blandingsskog med lite furu
  assert.match(ST.stolpeScore({ ...base, treslag: 'G', ekstra: { ...base.ekstra, FURU_PST: 10 }, treslagAndel: { G: 0.9, F: 0.1 } }).uegnet, /For lite furu/);
  assert.match(ST.stolpeScore({ ...base, treslag: 'G', ekstra: { OVERHOYDE: 22 } }).uegnet, /Ikke furu/);
  // For lav, for ung, miljøfigur
  assert.match(ST.stolpeScore({ ...base, ekstra: { ...base.ekstra, OVERHOYDE: 14 } }).uegnet, /For lave trær/);
  assert.match(ST.stolpeScore({ ...base, alder: 40, hogstklasse: 3 }).uegnet, /for unge/);
  assert.match(ST.stolpeScore({ ...base, miljo: true }).uegnet, /Miljøfigur/);
  // Høy bonitet (rask vekst) og tynne trær trekker ned; lang vei litt
  assert.ok(ST.stolpeScore({ ...base, bonitet: 20 }).score < topp.score * 0.5);
  assert.ok(ST.stolpeScore({ ...base, ekstra: { ...base.ekstra, MIDDELDIAMETER: 16 } }).stjerner <= 2);
  assert.ok(ST.stolpeScore(base, { avstandVei: 1500 }).score < ST.stolpeScore(base, { avstandVei: 100 }).score);
  // Diameter beregnet fra middeltreet når SR16 mangler: 25 m³/daa / 60 trær ≈ 0,42 m³ per tre ved 19 m → ca. 25 cm
  const d = ST.middeldiameter({ ...base, ekstra: {} }); assert.equal(d.kilde, 'beregnet'); assert.ok(d.verdi > 22 && d.verdi < 28, `${d.verdi}`);
  // Anslag: 5–10 % av furutrærne (20 daa × 60 × 0,9 = 1080 trær → 54–108 stolper), merverdi mot furu-tømmerpris
  const a = ST.stolpeAnslag(base, topp); assert.deepEqual(a.stolper, { min: 54, maks: 108 }); assert.ok(a.m3.maks > a.m3.min && a.merverdi.maks > 0);
  // Feltsjekk: alle krav må være oppfylt
  const regs = [{ kategori: 'Stolpetre', bestandId: 'b1', stolpe: { antall: 3, sjekk: { rett: true, kvist: true, rate: true, dim: true } } }, { kategori: 'Stolpetre', bestandId: 'b1', stolpe: { antall: 2, sjekk: { rett: true } } }, { kategori: 'Observasjon', bestandId: 'b1' }];
  assert.deepEqual([ST.feltStolper(regs, 'b1').antall, ST.feltStolper(regs, 'b1').godkjent, ST.feltStolper(regs, 'b2').antall], [5, 3, 0]);
  // Melding til stolpekjøper
  const t = ST.befaringTekst([{ b: base, ...topp, anslag: a }], { eiendom: 'Skogli', kommune: 'Løten', navn: 'Ola' });
  assert.match(t.emne, /Stolpebefaring – Skogli/); assert.match(t.tekst, /Bestand 7: ★★★★★/); assert.match(t.tekst, /54–108 stolper/); assert.doesNotMatch(t.tekst, /Scanpole|WOPAS/);
  // Demoen har ett furubestand med potensial
  const l = ST.toppliste(lagDemo(2026).bestand); assert.ok(l.length >= 1 && l.every((x) => ST.furuAndel(x.b) >= 0.6));
  // Kjøpere nevnes ikke ved navn i appen
  const { readFileSync: les } = await import('node:fs'); for (const f of ['../js/stolpe.js', '../js/stolpe-ui.js']) assert.doesNotMatch(les(new URL(f, import.meta.url), 'utf8').replace(/https?:\/\/\S+/g, ''), /Scanpole|WOPAS/, f);
});

test('Landbrukstakst: delverdier (skog 4 %, jord, bygninger, rettigheter, boverdi), varianter, priskontroll og konsesjonsplikt', async () => {
  const LT = await import('../js/landbrukstakst.js'); const { lagDemo } = await import('../js/demo.js');
  // Bygninger: kostnadsverdi med fradrag for alder, tilstand og bruksverdi; skjønn overstyrer
  const hus = LT.bygningsverdi({ type: 'vaaningshus', bta: 214, byggeaar: 1960, renovert: 2008 }, 2026);
  assert.equal(hus.alder, 34); assert.equal(hus.verdi, Math.round((214 * 22000 * (1 - 34 / 80)) / 1000) * 1000);
  assert.ok(LT.bygningsverdi({ type: 'driftsbygning', bta: 500, byggeaar: 2000, bruksverdi: 'ingen' }, 2026).verdi < LT.bygningsverdi({ type: 'driftsbygning', bta: 500, byggeaar: 2000 }, 2026).verdi * 0.2);
  assert.equal(LT.bygningsverdi({ type: 'lager', bta: 100, byggeaar: 1900 }, 2026).rest, 0.1, 'restverdi aldri under 10 %');
  const ukj = LT.bygningsverdi({ type: 'vaaningshus', bta: 100 }, 2026); assert.deepEqual([ukj.rest, ukj.ukjentAar, ukj.verdi], [0.5, true, 1100000], 'ukjent byggeår: 50 % restverdi');
  assert.deepEqual([LT.bygningsverdi({ type: 'lager', bta: 100, skjonn: 123456 }).verdi, LT.bygningsverdi({ type: 'lager', skjonn: 5000 }).skjonn], [123000, true]);
  // Arealer fra AR5 (fulldyrka/overflatedyrka/innmarksbeite) og overstyring
  const S = { ...lagDemo(2026), markslag: [{ kategori: 'jordbruk', areal: 40, ar5: { artype: 'Fulldyrka jord' } }, { kategori: 'jordbruk', areal: 5, ar5: { artype: 'Overflatedyrka jord' } }, { kategori: 'jordbruk', areal: 3, ar5: { artype: 'Innmarksbeite' } }, { kategori: 'myr', areal: 10 }] };
  let a = LT.arealer(S); assert.deepEqual([a.full, a.overflate, a.beite, a.myr, a.dyrka], [40, 5, 3, 10, 45]);
  S.takst = { arealer: { full: 30 } }; a = LT.arealer(S); assert.deepEqual([a.full, a.fraPlan.full, a.dyrka], [30, 40, 35]);
  // Hele beregningen
  S.takst = { arealer: {}, jord: { full: 140, overflate: 90, beite: 40, rasjonalisering: 50 }, bygninger: [{ id: 'g1', type: 'vaaningshus', bta: 200, byggeaar: 1990 }, { id: 'g2', type: 'driftsbygning', bta: 400, byggeaar: 2010 }], rettigheter: [{ id: 'j', navn: 'Jakt', aarlig: 2000, belop: 0 }, { id: 'f', navn: 'Fiske', aarlig: 0, belop: 20000 }], boverdi: 2000000, borett: 100000, asetefradrag: 20 };
  const r = LT.beregnTakst(S, { iAar: 2026 }); const del = (id) => r.deler.find((d) => d.id === id);
  assert.ok(del('skog').verdi > 0 && /4 %/.test(del('skog').metode));
  assert.equal(del('full').perDaa, Math.round((140 / 0.04) * 1.5)); assert.equal(del('full').verdi, Math.round((40 * 140 / 0.04 * 1.5) / 1000) * 1000);
  assert.equal(del('j').verdi, 50000, 'jakt 2000 kr/år ÷ 4 %'); assert.equal(del('f').verdi, 20000);
  assert.equal(del('boverdi').verdi, LT.BOVERDI_MAKS, 'boverdi høyst 1,5 mill.'); assert.equal(del('borett').verdi, -100000);
  assert.equal(r.sum, r.deler.reduce((s, d) => s + d.verdi, 0));
  assert.equal(r.varianter.konsesjon.verdi, Math.round(r.sum / 10000) * 10000); assert.equal(r.varianter.odel.verdi, r.varianter.konsesjon.verdi);
  assert.equal(r.varianter.asete.verdi, Math.round(((r.sum - LT.BOVERDI_MAKS) * 0.8) / 10000) * 10000, 'åsete: uten boverdi, 20 % fradrag');
  assert.ok(r.varianter.asete.verdi < r.varianter.odel.verdi);
  // Priskontroll og konsesjonsplikt
  assert.equal(r.priskontroll.svar, 'ja'); assert.equal(r.konsesjonsplikt.plikt, true); assert.match(r.konsesjonsplikt.boplikt, /boplikt/);
  assert.equal(LT.priskontroll({ dyrka: 50, beite: 0, produktiv: 0 }, { harBolig: true, verdi: 3000000 }).svar, 'nei', 'under 3,5 mill. med bolighus');
  assert.equal(LT.priskontroll({ dyrka: 20, beite: 0, produktiv: 100 }, { harBolig: true, verdi: 9e6 }).svar, 'nei');
  assert.equal(LT.priskontroll({ dyrka: 10, beite: 0, produktiv: 0 }, { harBolig: false, verdi: 1e6 }).svar, 'ja', 'ubebygd med dyrka jord');
  // § 9 a fra 1. juli 2025: ubebygd alltid (også ren skog), bebygd over 35 daa dyrka eller over 500 daa produktiv skog
  assert.equal(LT.priskontroll({ dyrka: 0, beite: 0, produktiv: 80 }, { harBolig: false, verdi: 5e5 }).svar, 'ja', 'ubebygd ren skog, uansett størrelse');
  assert.match(LT.priskontroll({ dyrka: 0, beite: 0, produktiv: 80 }, { harBolig: false, verdi: 5e5 }).merknad, /forhåndsuttalelse.*§ 15 a/);
  assert.equal(LT.priskontroll({ dyrka: 10, beite: 0, produktiv: 600 }, { harBolig: true, verdi: 6e6 }).svar, 'ja', 'bebygd med over 500 daa skog');
  assert.equal(LT.priskontroll({ dyrka: 10, beite: 0, produktiv: 400 }, { harBolig: true, verdi: 6e6 }).svar, 'nei');
  assert.equal(LT.priskontroll({ dyrka: 0, beite: 0, produktiv: 600 }, { harBolig: true, verdi: 3e6 }).svar, 'nei', 'brukbart bolighus under 3,5 mill.');
  assert.equal(LT.konsesjonsplikt({ total: 90, dyrka: 30, produktiv: 50 }, { harBolig: true }).plikt, false);
  assert.equal(LT.konsesjonsplikt({ total: 90, dyrka: 30, produktiv: 50 }, { harBolig: false }).plikt, true, 'ubebygd er konsesjonspliktig');
  // Skog som i takstpraksis: utnyttelse, faste kostnader og fordeling av hogstmoden skog trekker ned – og normalskog av
  // god middels bonitet (G14) havner rundt Glommen Mjøsens nivå (ca. 4 000 kr/daa ved 4 %)
  const M2 = await import('../js/model.js');
  const normal = (h) => ({ bestand: Array.from({ length: M2.STANDARD_INNSTILLINGER.hogstalder.G[h] }, (_, i) => ({ id: `n${i}`, nr: String(i), treslag: 'G', bonitet: h, alder: i + 1, areal: 1 })), innstillinger: M2.STANDARD_INNSTILLINGER });
  const g14 = LT.skogTakst(normal(14), {}, { iAar: 2026 }); assert.ok(g14.info.perDaa > 3300 && g14.info.perDaa < 4500, `${g14.info.perDaa}`);
  const ren = LT.skogTakst(normal(14), { utnyttelse: 100, fasteKostnader: 0, fordelingAar: 1 }, { iAar: 2026 }); assert.ok(ren.verdi > g14.verdi * 1.3, 'uten takstjusteringer blir verdien klart høyere');
  assert.ok(LT.skogTakst(normal(8), {}, { iAar: 2026 }).info.perDaa < LT.skogTakst(normal(20), {}, { iAar: 2026 }).info.perDaa / 4);
  const dm = lagDemo(2026); const d0 = LT.skogTakst(dm, {}, { iAar: 2026 }); const d1 = LT.skogTakst(dm, { fordelingAar: 1 }, { iAar: 2026 });
  assert.ok(d0.info.fordelingAar > 1 && d0.verdi < d1.verdi, 'hogstmoden skog fordelt over flere år gir lavere verdi'); assert.match(d0.metode, /80 % utnyttelse.*fordelt over \d+ år.*faste kostnader 10 kr\/daa/);
  assert.equal(LT.skogTakst(dm, { fasteKostnader: 20 }, { iAar: 2026 }).info.faste, Math.round(20 * dm.bestand.reduce((s0, b) => s0 + b.areal, 0) / 0.04));
  assert.ok(d0.info.utenJustering > d0.verdi * 1.2, 'uten justeringer (100 % utnyttelse, ingen fordeling eller faste kostnader)');
  // Uten takstdata: standardverdier, ingen bygninger
  const r0 = LT.beregnTakst(lagDemo(2026), { iAar: 2026 }); assert.ok(r0.sum > 0 && r0.deler.every((d) => d.gruppe === 'skog'));
});

test('Bygninger fra Kartverket: matrikkelpunkt, grunnflate fra FKB-kartet, BTA-anslag og sammenslåing i taksten', async () => {
  const B = await import('../js/bygninger.js');
  const xml = `<wfs:FeatureCollection><wfs:member><app:Bygning><app:bygningsnummer>101</app:bygningsnummer><app:bygningstype>113</app:bygningstype><app:bygningsstatus>TB</app:bygningsstatus><app:harSefrakminne>true</app:harSefrakminne><gml:pos>60.835 11.310</gml:pos></app:Bygning></wfs:member>
    <wfs:member><app:Bygning><app:bygningsnummer>102</app:bygningsnummer><app:bygningstype>241</app:bygningstype><app:bygningsstatus>FA</app:bygningsstatus><app:harSefrakminne>false</app:harSefrakminne><gml:pos>60.8351 11.3101</gml:pos></app:Bygning></wfs:member>
    <wfs:member><app:Bygning><app:bygningsnummer>103</app:bygningsnummer><app:bygningstype>111</app:bygningstype><app:bygningsstatus>RA</app:bygningsstatus><gml:pos>60.8352 11.3102</gml:pos></app:Bygning></wfs:member>
    <wfs:member><app:Bygning><app:bygningsnummer>104</app:bygningsnummer><app:bygningstype>181</app:bygningstype><app:bygningsstatus>TB</app:bygningsstatus><gml:pos>61.5 11.9</gml:pos></app:Bygning></wfs:member></wfs:FeatureCollection>`;
  const p = B.parseBygningspunkt(xml); assert.deepEqual(p.map((x) => x.nr), ['101', '102', '104'], 'rammetillatelse (RA) er ikke en stående bygning'); assert.equal(p[0].sefrak, true);
  assert.deepEqual(B.parseBoks('<gml:coordinates decimal="." cs="," ts=" ">299849.38,6749774.78 299860.08,6749783.54</gml:coordinates>'), [299849.38, 6749774.78, 299860.08, 6749783.54]);
  // Pikseltelling: to sammenbygde bygninger skilles med boksen
  const maske = (x, y) => (x >= 10 && x < 30 && y >= 10 && y < 20) || (x >= 30 && x < 50 && y >= 10 && y < 40);
  assert.equal(B.tellFotavtrykk(maske, 60, 60, { senter: [15, 15] }), 200 + 600, 'uten boks: hele klyngen');
  assert.equal(B.tellFotavtrykk(maske, 60, 60, { senter: [15, 15], innenfor: [10, 10, 29, 19] }), 200, 'med boks: bare bygningen');
  assert.equal(B.tellFotavtrykk(maske, 60, 60, { senter: [5, 5], innenfor: [0, 0, 29, 29] }), 200, 'starter i nærmeste fylte piksel');
  assert.equal(B.tellFotavtrykk(() => false, 10, 10), 0);
  // Grunnflate: boks fra GetFeatureInfo + maske fra kartbildet (0,1 m per piksel)
  const hent = async (u) => ({ ok: true, text: async () => (/GetFeatureInfo/.test(u) ? '<gml:coordinates>995,995 1005,1003</gml:coordinates>' : '') });
  const tell = async (url, w, h) => { const res = 60 / w; return (x, y) => { const e = 970 + x * res; const n = 1030 - y * res; return e >= 995 && e < 1005 && n >= 995 && n < 1003; }; };
  const g = await B.grunnflate(1000, 1000, { hent, tellPiksler: tell }); assert.equal(g.metode, 'kart'); assert.ok(Math.abs(g.m2 - 80) <= 2, `${g.m2}`);
  assert.equal((await B.grunnflate(1000, 1000, { hent })).m2, 68, 'uten kartbilde: boks × 0,85');
  // Hele innhentingen innenfor eiendomsgrensen
  const grense = { type: 'Polygon', coordinates: [[[11.30, 60.83], [11.32, 60.83], [11.32, 60.84], [11.30, 60.84], [11.30, 60.83]]] };
  const urler = []; const hent2 = async (u) => { urler.push(u); return { ok: true, text: async () => (/wfs/.test(u) ? xml : '<gml:coordinates>0,0 10,12</gml:coordinates>') }; };
  const l = await B.hentBygninger(grense, { hent: hent2 }); assert.deepEqual(l.map((x) => x.nr), ['101', '102'], 'bygning 104 ligger utenfor grensen'); assert.equal(l.totalt, 2);
  assert.deepEqual([(await B.hentBygninger(grense, { hent: hent2, maks: 1 })).length, (await B.hentBygninger(grense, { hent: hent2, maks: 1 })).totalt], [1, 2]);
  assert.match(urler[0], /wfs\.matrikkelen-bygningspunkt.*bbox=60\.830000,11\.300000,60\.840000,11\.320000/); assert.equal(l[0].grunnflate, 102);
  // Til taksten: våningshus, driftsbygning, BTA-anslag, SEFRAK → før 1900, og ingen dobbel ved ny henting
  let i = 0; const nyId = (x) => `${x}${++i}`;
  const r = B.slaSammen([], [{ ...l[0], grunnflate: 120 }, { ...l[1], grunnflate: 400 }], { nyId });
  assert.deepEqual(r.liste.map((g) => [g.type, g.bta, g.byggeaar, g.bygningsnummer]), [['vaaningshus', 192, 1890, '101'], ['driftsbygning', 520, null, '102']]);
  const r2 = B.slaSammen(r.liste, [{ ...l[0], grunnflate: 150 }, { nr: '105', kode: 111, grunnflate: 90 }], { nyId }); assert.equal(r2.lagtTil, 1); assert.equal(r2.liste.length, 3); assert.equal(r2.liste[2].type, 'kaarbolig'); assert.equal(r2.liste[0].bta, 192, 'BTA som finnes, overskrives ikke');
});

test('ØK-kart: UTM-sone, affin innretting av flisen og WMS-adresse i UTM', async () => {
  const OK = await import('../js/ok-kart.js');
  assert.deepEqual([OK.utmSone(5), OK.utmSone(10.7), OK.utmSone(13), OK.utmSone(25), OK.utmSone(31)], [32, 32, 33, 35, 35]);
  // Affin: tre punkter sendes nøyaktig dit de skal, også med rotasjon
  const m = OK.affin([[10, 20], [110, 30], [5, 120]], [[0, 0], [256, 0], [0, 256]]);
  const T = ([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  for (const [p, t] of [[[10, 20], [0, 0]], [[110, 30], [256, 0]], [[5, 120], [0, 256]]]) { const q = T(p); assert.ok(Math.abs(q[0] - t[0]) < 1e-9 && Math.abs(q[1] - t[1]) < 1e-9, JSON.stringify(q)); }
  assert.equal(OK.affin([[0, 0], [1, 1], [2, 2]], [[0, 0], [1, 0], [0, 1]]), null, 'kolineære punkter');
  // Flis ved Løten (≈ 11,37° Ø): sone 32 (6–12° Ø), boks i meter, og hjørnene innenfor bildet
  const hj = [[11.37, 60.895], [11.38, 60.895], [11.37, 60.89], [11.38, 60.89]];
  const plan = OK.flisPlan(hj, { px: 320 }); assert.equal(plan.sone, 32);
  assert.ok(plan.boks[2] - plan.boks[0] > 500 && plan.boks[2] - plan.boks[0] < 650, `${plan.boks}`);
  for (const [x, y] of plan.bildePunkter) assert.ok(x >= 0 && x <= 320 && y >= 0 && y <= 320);
  assert.match(OK.okUrl('n5raster', plan), /wms\.n5raster2\?.*LAYERS=n5raster&.*CRS=EPSG:25832&BBOX=\d+\.\d,\d+\.\d,\d+\.\d,\d+\.\d&WIDTH=320/);
  // Øst i landet: sone 35
  assert.equal(OK.flisPlan([[29, 70.1], [29.01, 70.1], [29, 70.09], [29.01, 70.09]]).sone, 35);
});

test('SkogIQ Skogkarakter: områder, indikatorer, ukjent gir ikke minuspoeng, forbedringer, historikk og stempel', async () => {
  const K = await import('../js/skogkarakter.js'); const { lagDemo } = await import('../js/demo.js');
  assert.equal(K.OMRADER.reduce((s, o) => s + o.vekt, 0), 100);
  assert.deepEqual([85, 84, 70, 55, 40, 39, 0].map((p) => K.karakterFor(p).k), ['A', 'B', 'B', 'C', 'D', 'E', 'E']);
  const ny = (b) => ({ id: b.id, nr: b.id, areal: 10, treslag: 'G', bonitet: 14, tiltak: [], ...b });
  const base = () => ({ eiendom: { takstAar: 2022, navn: 'Test' }, bestand: [ny({ id: 'a', alder: 60, volumDaa: 20 }), ny({ id: 'b', alder: 95, volumDaa: 30 })] });
  // Foryngelse: hogst 2021 uten planting → mangel; med planting etter hogsten → i orden
  const S1 = base(); S1.bestand.push(ny({ id: 'h', alder: 4, tiltak: [{ id: 't1', type: 'sluttavvirkning', status: 'utfort', aar: 2021 }] }));
  let r = K.beregnSkogkarakter(S1, { iAar: 2026 }); const ind = (r0, o, i) => r0.omrader.find((x) => x.id === o).indikatorer.find((x) => x.id === i);
  assert.equal(ind(r, 'foryngelse', 'foryngelse3').poeng, 0); assert.match(ind(r, 'foryngelse', 'foryngelse3').forbedringer[0].tekst, /Bestand h: hogd 2021 – foryng/);
  S1.bestand[2].tiltak.push({ id: 't2', type: 'planting', status: 'utfort', aar: 2022 }); r = K.beregnSkogkarakter(S1, { iAar: 2026 });
  assert.equal(ind(r, 'foryngelse', 'foryngelse3').poeng, 1);
  // Oppfølging: forfalte tiltak vektet etter prioritet, og langvarig etterslep
  const S2 = base(); S2.bestand[0].tiltak = [{ id: 'x1', type: 'tynning', status: 'utfort', aar: 2024, prioritet: 1 }, { id: 'x2', type: 'tynning', status: 'planlagt', aar: 2022, prioritet: 3 }, { id: 'x3', type: 'ungskogpleie', status: 'planlagt', aar: 2030 }];
  r = K.beregnSkogkarakter(S2, { iAar: 2026 }); assert.equal(ind(r, 'oppfolging', 'itide').poeng, 3 / 4); assert.equal(ind(r, 'oppfolging', 'etterslep').poeng, 0.5);
  assert.ok(r.forbedringer.some((f) => f.tiltakId === 'x2' && f.poeng > 0), 'forsinket tiltak gir forbedring med poeng');
  // Ukjent gir ikke minuspoeng: uten skader er risiko-området ukjent og teller ikke
  assert.equal(r.omrader.find((o) => o.id === 'risiko').poeng, null);
  const S3 = base(); S3.skogbrand = { skader: [{ dato: '2024-05-01', status: 'registrert' }] }; const r3 = K.beregnSkogkarakter(S3, { iAar: 2026 });
  assert.equal(r3.omrader.find((o) => o.id === 'risiko').poeng, 0);
  // Miljøfigur med utført hogst gir 0, urørt gir full score
  const S4 = base(); S4.bestand[1].miljo = true; assert.equal(ind(K.beregnSkogkarakter(S4, { iAar: 2026 }), 'miljo', 'miljofigurer').poeng, 1);
  S4.bestand[1].tiltak = [{ id: 'm', type: 'sluttavvirkning', status: 'utfort', aar: 2025 }]; assert.equal(ind(K.beregnSkogkarakter(S4, { iAar: 2026 }), 'miljo', 'miljofigurer').poeng, 0);
  // Planalder
  assert.equal(ind(K.beregnSkogkarakter({ ...base(), eiendom: { takstAar: 2003 } }, { iAar: 2026 }), 'oppfolging', 'planalder').poeng, 0);
  // Demo: total og karakter, datadekning, datatiltak uten poeng
  const D = lagDemo(2026); const rd = K.beregnSkogkarakter(D, { iAar: 2026 });
  assert.ok(rd.total >= 0 && rd.total <= 100 && rd.karakter); assert.ok(rd.dekning > 0 && rd.dekning <= 100); assert.ok(rd.datatiltak.every((f) => f.poeng === 0));
  // Historikk: ett per år
  K.lagreOyeblikk(D, rd); K.lagreOyeblikk(D, { ...rd, total: 10 }); K.lagreOyeblikk(D, { ...rd, aar: 2027 });
  assert.deepEqual(D.skogkarakter.historikk.map((h) => [h.aar, h.total]), [[2026, 10], [2027, rd.total]]);
  // Stempel
  const svg = K.stempelSvg({ ...rd, karakter: 'B', total: 78, navn: 'God', forelopig: true });
  assert.match(svg, /SKOGIQ SKOGKARAKTER/); assert.match(svg, />B</); assert.match(svg, /78 \/ 100/); assert.match(svg, /FORELØPIG/); assert.match(svg, /aria-label="SkogIQ Skogkarakter B, 78 av 100 poeng"/);
});

test('Ny plan fra kartet (Felt): eiendom i punktet, grense uten festetomter, kommune og planobjekt', async () => {
  const P = await import('../js/plan-fra-kart.js');
  const urler = [];
  const hent = async (u) => { urler.push(u); const j = (o) => ({ ok: true, json: async () => o, text: async () => JSON.stringify(o) });
    if (/eiendom\/v1\/punkt/.test(u)) return j({ eiendom: [{ kommunenummer: '3420', gardsnummer: 15, bruksnummer: 16, festenummer: 0, meterFraPunkt: 0 }, { kommunenummer: '3420', gardsnummer: 15, bruksnummer: 16, festenummer: 0, meterFraPunkt: 3 }, { kommunenummer: '3420', gardsnummer: 15, bruksnummer: 129, festenummer: 0, meterFraPunkt: 1, teigmedflerematrikkelenheter: true }, { kommunenummer: '3420', gardsnummer: 0, bruksnummer: 0 }] });
    if (/geokoding/.test(u)) return j({ features: [{ geometry: { type: 'Polygon', coordinates: [[[11, 60], [11.1, 60], [11.1, 60.1], [11, 60]]] }, properties: { festenummer: 0 } }, { geometry: { type: 'Polygon', coordinates: [[[11.2, 60], [11.3, 60], [11.3, 60.1], [11.2, 60]]] }, properties: { festenummer: 7 } }] });
    if (/kommuneinfo/.test(u)) return j([{ kommunenummer: '3420', kommunenavnNorsk: 'Elverum' }]);
    return { ok: false, status: 404 }; };
  const l = await P.eiendomVed(60.95, 11.45, { hent });
  assert.deepEqual(l.map((x) => [x.kommunenr, x.tekst, x.avstand, x.sameie]), [['3420', '15/16', 0, false], ['3420', '15/129', 1, true]], 'unike matrikkelenheter, nærmeste først, uten ugyldige');
  assert.match(urler[0], /eiendom\/v1\/punkt\?nord=60\.950000&ost=11\.450000&koordsys=4258/);
  const g = await P.eiendomGrense(l[0], { hent }); assert.equal(g.type, 'MultiPolygon'); assert.equal(g.coordinates.length, 1, 'festetomtene er ikke med');
  assert.equal((await P.eiendomGrense({ ...l[0], fnr: 7 }, { hent })).coordinates.length, 1);
  assert.deepEqual(await P.kommuneFor('3420', { hent }), { nr: '3420', navn: 'Elverum' });
  assert.ok(P.GEN_STEG.some(([id]) => id === 'sr16'));
  // Felt-modulen bruker samme motor og henter datagrunnlaget i bakgrunnen
  const { readFileSync: les } = await import('node:fs'); const f = les(new URL('../js/felt-nyplan.js', import.meta.url), 'utf8');
  assert.match(f, /lagSkogbruksplan\(/); assert.match(f, /hentDatagrunnlag\(/); assert.match(les(new URL('../js/felt-app.js', import.meta.url), 'utf8'), /data-np="gps"/);
});

test('Kantsone 15 m mot vann: henting fra NVE, buffer innenfor eiendommen, per bestand, PEFC krav 27 og tekster', async () => {
  const K = await import('../js/kantsone.js'); const PEFC = await import('../js/pefc.js');
  // Henting: bekker (linjer) og vann (flater) i et område litt større enn eiendommen
  const urler = []; const grense = { type: 'Polygon', coordinates: [[[11, 60], [11.01, 60], [11.01, 60.01], [11, 60.01], [11, 60]]] };
  const hent = async (u) => { urler.push(u); return { ok: true, json: async () => (/Elvenett/.test(u) ? { features: [{ geometry: { type: 'LineString', coordinates: [[11.005, 59.99], [11.005, 60.02]] }, properties: { elvenavn: 'Bekken', objekttype: 'ElvBekk' } }, { geometry: null }] } : { features: [{ geometry: { type: 'Polygon', coordinates: [[[11.02, 60], [11.03, 60], [11.03, 60.01], [11.02, 60]]] }, properties: { navn: 'Tjernet' } }] }) }; };
  const v = await K.hentVann(grense, { hent }); assert.deepEqual([v.linjer.length, v.linjer[0].navn, v.flater[0].navn], [1, 'Bekken', 'Tjernet']);
  assert.ok(urler.every((u) => /f=geojson/.test(u)) && /geometry=10\.99/.test(urler[0]), 'boksen har marg rundt eiendommen');
  assert.ok(K.BERORTE_TILTAK.includes('markberedning') && K.BERORTE_TILTAK.includes('sluttavvirkning')); assert.equal(K.BREDDE, 15);
  // Geometri (polygon-clipping + enkel Turf-erstatning: rektangulær buffer og plant areal)
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { PC = null; }
  if (PC) {
    const mLat = 1 / 111320; const mLon = (lat) => 1 / (111320 * Math.cos((lat * Math.PI) / 180));
    const bb = (g) => { const p = JSON.stringify(g.coordinates).match(/-?\d+\.?\d*/g).map(Number); const xs = p.filter((_, i) => i % 2 === 0); const ys = p.filter((_, i) => i % 2 === 1); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const turf = {
      buffer: (f, m) => { const [a, b, c, d] = bb(f.geometry); const dx = m * mLon(b); const dy = m * mLat; return { geometry: { type: 'Polygon', coordinates: [[[a - dx, b - dy], [c + dx, b - dy], [c + dx, d + dy], [a - dx, d + dy], [a - dx, b - dy]]] } }; },
      area: (f) => { let s0 = 0; const ringer = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; for (const poly of ringer) poly.forEach((r, ri) => { let a = 0; for (let i = 0; i < r.length - 1; i++) a += (r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]); s0 += (ri ? -1 : 1) * Math.abs(a / 2) / (mLon(60) * mLat); }); return s0; },
    };
    const sone = K.lagKantsone(v, grense, { turf, PC });
    assert.equal(sone.type, 'MultiPolygon');
    const daa = turf.area({ geometry: sone }) / 1000; const lengde = 0.01 * 111320; // bekken krysser hele eiendommen nord–sør
    assert.ok(Math.abs(daa - (lengde * 30) / 1000) < 3, `ca. 30 m bred stripe langs bekken: ${daa}`);
    // Bestand vest (inntil bekken) og øst (langt unna)
    const vest = { id: 'v', nr: '1', areal: 278, geometri: { type: 'Polygon', coordinates: [[[11, 60], [11.005, 60], [11.005, 60.01], [11, 60.01], [11, 60]]] } };
    const ost = { id: 'o', nr: '2', areal: 100, geometri: { type: 'Polygon', coordinates: [[[11.008, 60], [11.01, 60], [11.01, 60.01], [11.008, 60.01], [11.008, 60]]] } };
    const per = K.kantsonePerBestand([vest, ost], sone, { turf, PC }); assert.ok(per.v && !per.o); assert.ok(per.v.daa > 15 && per.v.daa < 18, `${per.v.daa}`);
    // Hele oppdateringen legger S.kantsone og b.kantsone inn i planen (AR5-vann tas med)
    const S = { eiendom: { grense }, bestand: [vest, ost], markslag: [{ kategori: 'vann', geometri: { type: 'Polygon', coordinates: [[[11.0085, 60.004], [11.0095, 60.004], [11.0095, 60.005], [11.0085, 60.004]]] } }] };
    const r = await K.oppdaterKantsone(S, { turf, PC, hent }); assert.ok(r.daa > 0 && S.kantsone.bekker === 1 && S.kantsone.vann === 2 && S.kantsone.navn.includes('Bekken'));
    assert.ok(K.harKantsone(vest) && K.harKantsone(ost), 'AR5-tjernet gir kantsone også i øst');
    assert.equal(vest.kantsone.bredde, 15);
    // 30 m i edellauv-, høgstaude-, storbregne- og sumpskog (PEFC krav 27): vest som rik edellauvskog får dobbel bredde
    const vest2 = { ...vest, kantsone: undefined, vegetasjon: { kode: '5b', navn: 'Rik edellauvskog' } }; const S2 = { eiendom: { grense }, bestand: [vest2, { ...ost, kantsone: undefined }], markslag: [] };
    await K.oppdaterKantsone(S2, { turf, PC, hent }); assert.equal(vest2.kantsone.bredde, 30); assert.equal(vest2.kantsone.grunn, 'edellauvskog');
    assert.ok(vest2.kantsone.daa > vest.kantsone.daa * 1.8 && vest2.kantsone.daa < vest.kantsone.daa * 2.2, `${vest2.kantsone.daa} mot ${vest.kantsone.daa}`);
    assert.equal(S2.kantsone.bred, 30); assert.equal(S2.kantsone.bredeBestand, 1);
    assert.match(K.kantsoneTekst(vest2), /\(30 m – edellauvskog\)/);
    assert.deepEqual(['5a', '5b', '4c', '4e', '6c', '7c', '8c', '8d', '7b', '8b'].map((k) => K.bredFor({ vegetasjon: { kode: k } })), [30, 30, 30, 30, 30, 30, 30, 30, 15, 15]);
  }
  // Tekster og PEFC krav 27 for alle berørte tiltak (ikke bare hogst)
  const b = { id: 'x', nr: '7', areal: 20, treslag: 'G', bonitet: 14, alder: 60, geometri: { type: 'Polygon', coordinates: [[[11, 60], [11.001, 60], [11.001, 60.001], [11, 60]]] }, kantsone: { daa: 2.4, andel: 0.12 }, tiltak: [{ id: 't', type: 'markberedning', status: 'planlagt', aar: 2027 }] };
  assert.equal(K.kantsoneTekst(b), '2,4 daa kantsone mot vann (15 m) – 12 % av bestandet'); assert.equal(K.kantsoneTekst({}), '');
  const { STANDARD_INNSTILLINGER } = await import('../js/model.js');
  const funn = PEFC.kontroller({ eiendom: {}, bestand: [b], innstillinger: STANDARD_INNSTILLINGER, kantsone: { bredde: 15 } }, PEFC.tomPefc(), { iAar: 2026 });
  const k27 = funn.find((f) => f.krav === 27); assert.ok(k27, 'markberedning i bestand med kantsone gir varsel'); assert.match(k27.tekst, /2,4 daa.*15 m.*ingen kjøring/);
  assert.ok(!PEFC.kontroller({ eiendom: {}, bestand: [{ ...b, tiltak: [] }], innstillinger: STANDARD_INNSTILLINGER }, PEFC.tomPefc(), { iAar: 2026 }).some((f) => f.krav === 27), 'ingen tiltak – ingen varsel');
});

test('Integrasjons-API /api/v1: nøkler per bruker, lese/skrive, versjonering, rate-grense, logg og admin', async () => {
  const { lagApiNokler } = await import('../api-nokler.js'); const { apiV1, apiNoklerAdmin, pakk, pakkUt } = await import('../api-v1.js'); const { lagSkyLager } = await import('../sky-lager.js'); const { openapi } = await import('../api-dok.js');
  let tid = Date.UTC(2026, 10, 19, 10); const nokler = lagApiNokler({ naa: () => tid }); const sky = lagSkyLager({ naa: () => tid });
  const plan = { planId: 'p1', eiendom: { navn: 'Skogli', kommune: 'Løten', grense: { type: 'Polygon', coordinates: [[[11, 60], [11.01, 60], [11.01, 60.01], [11, 60]]] } }, bestand: [{ id: 'b1', nr: '7', areal: 20, treslag: 'G', bonitet: 14, alder: 60, volumDaa: 20, geometri: { type: 'Polygon', coordinates: [[[11, 60], [11.001, 60], [11.001, 60.001], [11, 60]]] }, tiltak: [{ id: 't1', type: 'tynning', aar: 2027, status: 'planlagt' }] }], registreringer: [], oppdrag: [{ id: 'o1', nr: 'O-1', type: 'hogst', status: 'bestilt' }] };
  const lagre = (u, S, grunn = null) => sky.lagre(u, 'plan1', { ...pakk(S), navn: S.eiendom.navn, grunnVersjon: grunn });
  lagre('ola@x.no', plan); lagre('kari@x.no', { ...plan, eiendom: { navn: 'Kari sin' } });
  const kall = (metode, url, { tok, kropp, hoder = {} } = {}) => new Promise((ok) => { const h = {}; const req = { method: metode, url, headers: { ...(tok ? { authorization: `Bearer ${tok}` } : {}), ...hoder }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const res = { writeHead(st, hd) { this.s = st; this.h = hd; }, end(b) { ok({ status: this.s, hoder: this.h, d: b ? JSON.parse(b) : null }); } }; const sti = new URL(url, 'http://x').pathname; if (!apiV1({ nokler, sky }, req, res, sti)) ok(null); });
  // Åpne endepunkter og OpenAPI
  assert.equal((await kall('GET', '/api/v1')).d.navn, 'SkogIQ.ai API'); const spec = (await kall('GET', '/api/v1/openapi.json')).d;
  assert.equal(spec.openapi, '3.1.0'); assert.ok(spec.paths['/api/v1/planer/{planId}/tiltak'].post && spec['x-interne-endepunkter'].some((e) => e.sti === '/api/sky/planer'));
  assert.equal(openapi().components.securitySchemes.apiNokkel.scheme, 'bearer');
  assert.equal((await kall('GET', '/api/v1/planer')).status, 401); assert.equal((await kall('GET', '/api/v1/planer', { tok: 'skiq_0000000000_feilfeilfeilfeilfeilfeil' })).status, 401);
  // Lesenøkkel for Ola: ser bare Olas planer
  const les = nokler.opprett({ bruker: 'OLA@x.no', navn: 'ERP', tilgang: 'les', av: 'admin@x.no' }); assert.match(les.nokkel, /^skiq_[0-9a-f]{10}_[A-Za-z0-9_-]{40,}$/);
  assert.ok(!JSON.stringify(nokler._data()).includes(les.nokkel.replace(/^skiq_[0-9a-f]{10}_/, '')), 'bare hash av hemmeligheten lagres'); // hemmeligheten er base64url og kan selv inneholde «_»
  const pl = await kall('GET', '/api/v1/planer', { tok: les.nokkel }); assert.deepEqual(pl.d.planer.map((p) => p.navn), ['Skogli']);
  const full = await kall('GET', '/api/v1/planer/plan1', { tok: les.nokkel }); assert.equal(full.d.plan.eiendom.navn, 'Skogli'); assert.equal(full.hoder.ETag, '"1"');
  assert.equal((await kall('GET', '/api/v1/planer/plan1/bestand', { tok: les.nokkel })).d.bestand[0].nr, '7');
  assert.equal((await kall('GET', '/api/v1/planer/plan1/bestand?format=geojson', { tok: les.nokkel })).d.type, 'FeatureCollection');
  assert.deepEqual((await kall('GET', '/api/v1/planer/plan1/tiltak?status=planlagt', { tok: les.nokkel })).d.tiltak.map((t) => [t.id, t.navn, t.bestandNr]), [['t1', 'Tynning', '7']]);
  assert.ok((await kall('GET', '/api/v1/planer/plan1/skogkarakter', { tok: les.nokkel })).d.karakter);
  assert.ok((await kall('GET', '/api/v1/planer/plan1/landbrukstakst', { tok: les.nokkel })).d.varianter.konsesjon);
  assert.equal((await kall('POST', '/api/v1/planer/plan1/tiltak', { tok: les.nokkel, kropp: { bestandId: 'b1', type: 'planting', aar: 2027 } })).status, 403, 'lesenøkkel kan ikke skrive');
  assert.equal((await kall('GET', '/api/v1/planer/ukjent', { tok: les.nokkel })).status, 404);
  // Skrivenøkkel: opprett, endre (utført), versjon og If-Match, slett med gravstein
  const skriv = nokler.opprett({ bruker: 'ola@x.no', navn: 'Entreprenør', tilgang: 'skriv' });
  assert.equal((await kall('POST', '/api/v1/planer/plan1/tiltak', { tok: skriv.nokkel, kropp: { bestandId: '7', type: 'tull', aar: 2027 } })).status, 400);
  const ny = await kall('POST', '/api/v1/planer/plan1/tiltak', { tok: skriv.nokkel, kropp: { bestandId: '7', type: 'ungskogpleie', aar: 2028, prioritet: 1 } }); assert.equal(ny.status, 201); assert.equal(ny.d.versjon, 2); assert.equal(ny.d.tiltak.kilde, 'api');
  assert.equal((await kall('PATCH', '/api/v1/planer/plan1/tiltak/t1', { tok: skriv.nokkel, kropp: { status: 'utfort' }, hoder: { 'if-match': '"1"' } })).status, 409, 'If-Match med gammel versjon gir konflikt');
  const ut = await kall('PATCH', '/api/v1/planer/plan1/tiltak/t1', { tok: skriv.nokkel, kropp: { status: 'utfort', utfortDato: '2026-11-18' }, hoder: { 'if-match': '"2"' } }); assert.equal(ut.status, 200); assert.equal(ut.d.tiltak.status, 'utfort');
  let S = pakkUt(sky.hent('ola@x.no', 'plan1')); assert.equal(S.bestand[0].tiltak.find((t) => t.id === 't1').utfortDato, '2026-11-18'); assert.ok(S.bestand[0].tiltak.find((t) => t.id === 't1').endret);
  assert.equal(sky.hent('ola@x.no', 'plan1').enhet, 'api:Entreprenør');
  assert.equal((await kall('DELETE', `/api/v1/planer/plan1/tiltak/${ny.d.tiltak.id}`, { tok: skriv.nokkel })).status, 200); S = pakkUt(sky.hent('ola@x.no', 'plan1')); assert.deepEqual(S.slettet.tiltak, [ny.d.tiltak.id]);
  assert.equal((await kall('PATCH', '/api/v1/planer/plan1/oppdrag/O-1', { tok: skriv.nokkel, kropp: { status: 'pagar' } })).d.oppdrag.status, 'pagar');
  assert.equal((await kall('PATCH', '/api/v1/planer/plan1/oppdrag/o1', { tok: skriv.nokkel, kropp: { status: 'tull' } })).status, 400);
  assert.equal((await kall('POST', '/api/v1/planer/plan1/registreringer', { tok: skriv.nokkel, kropp: { kategori: 'Stormfall', lat: 60.95, lon: 11.45 } })).status, 201);
  assert.equal((await kall('POST', '/api/v1/planer/plan1/registreringer', { tok: skriv.nokkel, kropp: { lat: 10, lon: 10 } })).status, 400);
  // Logg og tilbaketrekking
  assert.ok(nokler.sisteLogg().length >= 10 && nokler.sisteLogg()[0].nokkel === skriv.info.id);
  assert.equal(nokler.liste().find((n) => n.id === les.info.id).antallKall > 5, true);
  nokler.trekk(les.info.id); assert.equal((await kall('GET', '/api/v1/planer', { tok: les.nokkel })).status, 401, 'tilbaketrukket nøkkel avvises');
  // Rate-grense
  const r2 = nokler.opprett({ bruker: 'kari@x.no', tilgang: 'les' }); for (let i = 0; i < 300; i++) nokler.verifiser(r2.nokkel); assert.equal((await kall('GET', '/api/v1/planer', { tok: r2.nokkel })).status, 429);
  // Sletting av bruker fjerner nøklene
  nokler.slettForBruker('ola@x.no'); assert.equal(nokler.forBruker('ola@x.no').length, 0); assert.equal((await kall('GET', '/api/v1/planer', { tok: skriv.nokkel })).status, 401);
  // Admin-endepunktet: bare administrator
  const adminKall = (metode, url, admin, kropp) => new Promise((ok) => { const h = {}; const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); } }; const res = { writeHead(st) { this.s = st; }, end(b) { ok({ status: this.s, d: JSON.parse(b) }); } }; apiNoklerAdmin({ nokler, admin: () => admin, brukere: () => [{ bruker: 'kari@x.no', navn: 'Kari' }] }, req, res, new URL(url, 'http://x').pathname); });
  assert.equal((await adminKall('GET', '/api/admin/apinokler', null)).status, 401); assert.equal((await adminKall('GET', '/api/admin/apinokler', false)).status, 403);
  const opp = await adminKall('POST', '/api/admin/apinokler', 'admin@x.no', { bruker: 'kari@x.no', navn: 'Regnskap', tilgang: 'les' }); assert.equal(opp.status, 201); assert.match(opp.d.nokkel, /^skiq_/);
  assert.equal((await adminKall('POST', '/api/admin/apinokler', 'admin@x.no', { bruker: 'ukjent@x.no' })).status, 400);
  const liste = await adminKall('GET', '/api/admin/apinokler', 'admin@x.no'); assert.ok(liste.d.nokler.some((n) => n.navn === 'Regnskap' && n.lagetAv === 'admin@x.no') && !JSON.stringify(liste.d).includes(opp.d.nokkel));
  assert.equal((await adminKall('DELETE', `/api/admin/apinokler/${opp.d.info.id}`, 'admin@x.no')).d.info.aktiv, false);
});

test('Roller: rådgiver/regnskapsfører, og samme rolleliste på serveren, registreringen, dialogen, admin og nettverk', async () => {
  const A = await import('../auth.js'); const { readFileSync: les } = await import('node:fs');
  const nokler = Object.keys(A.BRUKERROLLER); assert.ok(nokler.includes('radgiver')); assert.equal(A.BRUKERROLLER.radgiver, 'Rådgiver / regnskapsfører');
  assert.deepEqual(A.rensRoller(['Radgiver', 'skogeier', 'tull']), ['radgiver', 'skogeier']);
  const { VILKAR } = await import('../js/personvern.js'); const inn = A.lagInnlogging({ registrering: true });
  assert.ok(inn.registrer('1', { bruker: 'revisor@x.no', passord: 'regnskap-2026', roller: ['radgiver'], vilkar: VILKAR.versjon }).ok); assert.deepEqual(inn.meg('revisor@x.no').roller, ['radgiver']);
  const kilde = (f) => les(new URL(`../${f}`, import.meta.url), 'utf8');
  const fraHtml = [...kilde('logginn.html').matchAll(/name="roller" value="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(fraHtml.sort(), [...nokler].sort(), 'registreringen har alle rollene');
  for (const f of ['js/innlogging.js', 'js/admin.js', 'js/nettverk-ui.js', 'js/ai-kontekst.js']) for (const k of nokler) assert.match(kilde(f), new RegExp(`\\b${k}: [{']`), `${f} mangler rollen ${k}`);
});

test('Juletresjekken: på 15. nov–23. des, av julaften; score etter høyde, gran, bonitet, tetthet, vei og miljø', async () => {
  const J = await import('../js/juletre.js');
  const d = (m, dag) => new Date(2026, m - 1, dag, 12);
  assert.deepEqual([d(11, 14), d(11, 15), d(12, 1), d(12, 23), d(12, 24), d(12, 31), d(1, 10), d(7, 1)].map((x) => J.erJuletid(x)), [false, true, true, true, false, false, false, false]);
  assert.equal(J.dagerTilJul(d(12, 23)), 1); assert.equal(J.dagerTilJul(d(12, 24)), 0); assert.equal(J.dagerTilJul(d(11, 24)), 30);
  const base = { id: 'a', nr: '1', treslag: 'G', bonitet: 11, alder: 14, hogstklasse: 2, areal: 5, hoyde: 2.5, tiltak: [], ungskog: { treantallFor: 300 } };
  const topp = J.juletreScore(base, { avstandVei: 80 });
  assert.equal(topp.stjerner, 5); assert.ok(topp.score >= 95, `${topp.score}`); assert.ok(topp.grunner.some((g) => /juletrehøyde/.test(g)) && topp.grunner.some((g) => /80 m fra bilvei/.test(g)));
  assert.ok(J.juletreScore({ ...base, treslag: 'F' }).score < topp.score, 'furu er nest best');
  assert.equal(J.juletreScore({ ...base, treslag: 'L' }).score < 20, true, 'lauv gir ikke juletrær');
  assert.match(J.glimtTips(0), /hos naboen\. Men ikke stol på AI/); assert.equal(J.glimtTips(5), J.glimtTips(0));
  assert.ok(J.juletreScore({ ...base, bonitet: 23 }).score < topp.score, 'høy bonitet gir glisne trær');
  assert.ok(J.juletreScore({ ...base, ungskog: { treantallFor: 1500 } }).score < topp.score, 'for tett');
  assert.ok(J.juletreScore(base, { avstandVei: 900 }).score < J.juletreScore(base, { avstandVei: 100 }).score, 'langt å bære');
  assert.match(J.juletreScore({ ...base, hogstklasse: 5, alder: 90, hoyde: 22 }).uegnet, /for store/);
  assert.match(J.juletreScore({ ...base, hoyde: 0.4, ungskog: { hoydeBar: 0.4, treantallFor: 300 } }).uegnet, /for små/);
  assert.equal(J.juletreScore({ ...base, miljo: true }).score, 0, 'miljøfigur');
  const pleie = J.juletreScore({ ...base, bonitet: 20, tiltak: [{ type: 'ungskogpleie', status: 'planlagt' }] });
  assert.ok(pleie.bonus && pleie.grunner.some((g) => /skulle uansett ut/.test(g)));
  const liste = J.toppliste([{ ...base, id: 'x', treslag: 'L' }, { ...base, id: 'y' }, { ...base, id: 'z', hogstklasse: 5, alder: 90, hoyde: 22 }, { ...base, id: 'w', treslag: 'F' }], { avstand: () => 100 });
  assert.deepEqual(liste.map((x) => x.b.id), ['y', 'w'], 'sortert; uegnede og svært svake (lauv) er ute');
  assert.ok(J.KRITERIER.length >= 5 && J.KILDER.every((k) => /^https:/.test(k.url))); assert.match(J.nisseTips(1), /lys/);
});

test('Kommuner: velger (søk, rensing), profil, og skogeiere ser bare aktører i sine skogkommuner', async () => {
  const KV = await import('../js/kommunevelger.js');
  assert.deepEqual(KV.rensKommuner([{ nr: '3412', navn: 'Løten' }, { nr: '3412', navn: 'Løten' }, { nr: '34', navn: 'x' }, { nr: '3420', navn: 'Elverum' }, { nr: '3401', navn: '' }]), [{ nr: '3420', navn: 'Elverum' }, { nr: '3412', navn: 'Løten' }]);
  const alle = [{ nr: '3412', navn: 'Løten', fylke: '34' }, { nr: '3420', navn: 'Elverum', fylke: '34' }, { nr: '3419', navn: 'Våler', fylke: '34' }, { nr: '3114', navn: 'Våler', fylke: '31' }, { nr: '3403', navn: 'Hamar', fylke: '34' }, { nr: '1507', navn: 'Ålesund', fylke: '15' }];
  assert.deepEqual(KV.sokKommuner(alle, 'vål').map((k) => k.nr).sort(), ['3114', '3419'], 'begge Våler (ulike fylker)');
  assert.deepEqual(KV.sokKommuner(alle, 'el').map((k) => k.navn), ['Elverum'], 'starter med først'); assert.deepEqual(KV.sokKommuner(alle, 'alesund').map((k) => k.navn), ['Ålesund'], 'uten aksenter');
  assert.deepEqual(KV.sokKommuner(alle, 'l', [{ nr: '3412' }]).map((k) => k.nr).includes('3412'), false, 'valgte vises ikke'); assert.equal(KV.sokKommuner(alle, '34').length, 4, 'søk på nummer');
  assert.equal(KV.kommuneTekst([{ navn: 'A' }, { navn: 'B' }, { navn: 'C' }, { navn: 'D' }, { navn: 'E' }]), 'A, B, C og 2 til');
  // Profil
  const { lagInnlogging } = await import('../auth.js'); const { VILKAR } = await import('../js/personvern.js');
  const inn = lagInnlogging({ registrering: true }); inn.registrer('1', { bruker: 'kari@x.no', passord: 'bjorkeskog-1', roller: ['innkjoper'], vilkar: VILKAR.versjon });
  const r = inn.lagreProfil('kari@x.no', { navn: 'Kari', kommuner: [{ nr: '3420', navn: 'Elverum' }, { nr: 'tull', navn: 'X' }, { nr: '3412', navn: 'Løten' }] });
  assert.deepEqual(r.profil.kommuner, [{ nr: '3420', navn: 'Elverum' }, { nr: '3412', navn: 'Løten' }]); assert.deepEqual(inn.lagreProfil('kari@x.no', { navn: 'Kari', telefon: '900 00 000' }).profil.kommuner.length, 2, 'andre endringer beholder kommunene');
  // Nettverk: filter
  const { lagNettverk, nettverkApi, kommuneSett } = await import('../nettverk.js');
  const B = { 'ola@x.no': { navn: 'ola@x.no', visning: 'Ola', profil: { roller: ['skogeier'] } },
    'liv@x.no': { navn: 'liv@x.no', visning: 'Liv', profil: { roller: ['skogeier'], kommuner: [{ nr: '3419', navn: 'Våler' }] } },
    'kari@x.no': { navn: 'kari@x.no', visning: 'Kari', profil: { roller: ['innkjoper'], kommuner: [{ nr: '3420', navn: 'Elverum' }, { nr: '3412', navn: 'Løten' }] } },
    'per@x.no': { navn: 'per@x.no', visning: 'Per', profil: { roller: ['entreprenor'], kommuner: [{ nr: '3114', navn: 'Våler' }] } },
    'ny@x.no': { navn: 'ny@x.no', visning: 'Ny', profil: { roller: ['entreprenor'] } } };
  const sky = { 'ola@x.no': [{ nr: '3412', navn: 'Løten' }] };
  const n = lagNettverk({ brukere: { hent: (u) => B[u] || null, alle: () => Object.values(B) }, skogKommuner: (u) => sky[u] || [] });
  assert.deepEqual(n.aktorer('ola@x.no', { kommuner: n.skogKommunerFor('ola@x.no') }).map((a) => a.bruker), ['kari@x.no'], 'plan i Løten (skyen) → Kari');
  assert.deepEqual(n.aktorer('liv@x.no', { kommuner: n.skogKommunerFor('liv@x.no') }).map((a) => a.bruker), [], 'Våler i Innlandet ≠ Våler i Østfold (nummer avgjør)');
  assert.deepEqual(n.aktorer('ola@x.no', { kommuner: n.skogKommunerFor('ola@x.no', [{ nr: '3114' }]) }).map((a) => a.bruker).sort(), ['kari@x.no', 'per@x.no'], 'plan på enheten legges til');
  assert.ok(!n.aktorer('ola@x.no', { kommuner: kommuneSett([[{ nr: '3412' }, { nr: '3420' }, { nr: '3114' }]]) }).some((a) => a.bruker === 'ny@x.no'), 'aktører uten kommuner vises ikke');
  assert.deepEqual(n.aktorer('ola@x.no', { kommuner: kommuneSett([[{ navn: 'løten' }]]) }).map((a) => a.bruker), ['kari@x.no'], 'kommunenavn uten nummer (eldre planer)');
  assert.deepEqual(n.aktorer('ola@x.no').length, 3, 'uten filter: alle (brukes ikke i katalogen)');
  assert.deepEqual(n.aktorer('ola@x.no', { kommuner: n.skogKommunerFor('ola@x.no') })[0].kommuner, ['Elverum', 'Løten']);
  // HTTP
  const kjor = (url, bruker) => new Promise((ok) => { const req = { method: 'GET', url, headers: {}, on() {}, destroy() {} }; const res = { writeHead(st) { this.s = st; }, end(b) { ok({ status: this.s, d: JSON.parse(b) }); } }; nettverkApi(n, { bruker: () => bruker }, req, res, new URL(url, 'http://x').pathname); });
  const tom = await kjor('/api/nettverk/aktorer', 'liv@x.no'); assert.equal(tom.d.manglerKommune, false); assert.equal(tom.d.aktorer.length, 0);
  sky['ola@x.no'] = []; const mangler = await kjor('/api/nettverk/aktorer', 'ola@x.no'); assert.equal(mangler.d.manglerKommune, true); assert.equal(mangler.d.aktorer.length, 0);
  const med = await kjor('/api/nettverk/aktorer?kommuner=3114,abc&kommunenavn=L%C3%B8ten', 'ola@x.no'); assert.deepEqual(med.d.aktorer.map((a) => a.bruker).sort(), ['kari@x.no', 'per@x.no']); assert.equal(med.d.mineKommuner.length, 2);
});

test('Kamerarelaskop: båndvinkel, helning, kalibrering, retning fra sensorene og dekning', async () => {
  const K = await import('../js/relaskop-kamera.js');
  const g = (r) => r / K.GRAD;
  assert.ok(Math.abs(g(K.vinkel(1)) - 1.146) < 0.001 && Math.abs(g(K.vinkel(2)) - 1.621) < 0.001 && Math.abs(g(K.vinkel(4)) - 2.292) < 0.001);
  // Et tre med diameter 30 cm er akkurat inne for BAF 1 på 15 m (d/R = 2·√BAF/100)
  assert.ok(Math.abs(2 * Math.atan(0.15 / 15) - K.vinkel(1)) < 1e-5);
  assert.equal(K.helningsfaktor(0), 1); assert.ok(Math.abs(K.helningsfaktor(-20) - Math.cos(20 * K.GRAD)) < 1e-12); assert.equal(K.helningsfaktor(90), K.helningsfaktor(60));
  const px = K.bandPx({ baf: 1, fn: 1, vb: 1000 }); assert.ok(Math.abs(px - 20) < 0.01, `${px}`);
  assert.ok(Math.abs(K.bandPx({ baf: 1, fn: 1, vb: 1000, zoom: 2, skala: 0.5 }) - px) < 1e-9);
  assert.ok(K.bandPx({ baf: 1, fn: 1, vb: 1000, helning: 25 }) < px);
  // Kalibrering: A4 (21 cm) på 2 m dekker 105 px i et 1000 px bilde → fn ≈ 1, og tilbake gir samme båndbredde
  const fn = K.kalibrer({ bredde: 0.21, avstand: 2, px: 105, vb: 1000 }); assert.ok(Math.abs(fn - 1) < 0.001, `${fn}`);
  assert.equal(K.kalibrer({ bredde: 0.21, avstand: 0, px: 105, vb: 1000 }), null); assert.equal(K.kalibrer({ bredde: 0.21, avstand: 2, px: 2, vb: 1000 }), null);
  assert.ok(Math.abs(K.synsfelt(1) - 53.13) < 0.01);
  assert.equal(K.dekkSkala(1080, 1920, 390, 844), Math.max(390 / 1080, 844 / 1920));
  // Telefonen stående: nord, vest (alpha 90), og sikt 10° opp
  const o1 = K.orientering({ alpha: 0, beta: 90, gamma: 0 }); assert.ok(Math.abs(o1.retning) < 1e-9 && Math.abs(o1.helning) < 1e-9);
  assert.ok(Math.abs(K.orientering({ alpha: 90, beta: 90, gamma: 0 }).retning - 270) < 1e-9);
  assert.ok(Math.abs(K.orientering({ alpha: 0, beta: 100, gamma: 0 }).helning - 10) < 1e-9);
  assert.equal(K.orientering({ alpha: null, beta: 90 }), null);
  // Dekning og «samme tre»
  const d = K.nyDekning(); for (let r = 0; r < 180; r += 5) K.merk(d, r); assert.equal(K.dekketGrad(d), 180); K.merk(d, 359.9); assert.equal(K.dekketGrad(d), 185);
  const d2 = K.nyDekning(); K.merkSpenn(d2, 350, 20); assert.equal(K.dekketGrad(d2), 35); K.merkSpenn(d2, 20, 200); assert.equal(K.dekketGrad(d2), 40, 'store hopp fylles ikke');
  assert.ok(K.nesteTre([{ retning: 359 }], 1)); assert.equal(K.nesteTre([{ retning: 10 }], 20), null); assert.equal(K.nesteTre([{ retning: null }], 0), null);
});
test('Høydemåler i kamerarelaskopet: kjent avstand, øyehøyde, bratt terreng og snitt til overhøyde', async () => {
  const K = await import('../js/relaskop-kamera.js');
  // Flat mark, 15 m: øyet 1,6 m over bakken (rot −6,1°), toppen 52° → ca. 20,8 m.
  const a = K.treHoyde({ rot: -Math.atan(1.6 / 15) * 180 / Math.PI, topp: Math.atan((20.8 - 1.6) / 15) * 180 / Math.PI, avstand: 15 });
  assert.ok(Math.abs(a.hoyde - 20.8) < 0.15, `kjent avstand: ${a.hoyde}`);
  const o = K.treHoyde({ rot: -Math.atan(1.6 / 15) * 180 / Math.PI, topp: Math.atan((20.8 - 1.6) / 15) * 180 / Math.PI, modus: 'oye', oyehoyde: 1.6 });
  assert.ok(Math.abs(o.hoyde - 20.8) < 0.05 && Math.abs(o.avstand - 15) < 0.05, 'øyehøyde gir avstand og høyde');
  // Nedoverbakke: treet står 5 m lavere. Vannrett avstand 15 m, målt langs bakken ≈ 15,8 m. Høyde 22 m.
  const d = 15; const bunn = -(1.6 + 5); const s = Math.hypot(d, 5);
  const n = K.treHoyde({ rot: Math.atan(bunn / d) * 180 / Math.PI, topp: Math.atan((bunn + 22) / d) * 180 / Math.PI, avstand: s });
  assert.ok(Math.abs(n.hoyde - 22) < 0.6, `bratt terreng rettes med vinkelen til rotfoten: ${n.hoyde}`);
  assert.match(K.treHoyde({ rot: 5, topp: 4, avstand: 15 }).feil, /høyere/);
  assert.match(K.treHoyde({ rot: -1, topp: 40, modus: 'oye' }).feil, /3°/, 'øyehøyde krever at rotfoten ligger under');
  assert.match(K.treHoyde({ rot: -5, topp: 89, avstand: 15 }).feil, /bratt/);
  assert.ok(K.treHoyde({ rot: -5, topp: 70, avstand: 15 }).feil || K.treHoyde({ rot: -5, topp: 70, avstand: 15 }).rad, 'for nær gir råd eller feil');
  assert.equal(K.snittHoyde([20.5, 21.5, 22]), 21.3); assert.equal(K.snittHoyde([]), null);
  assert.equal(Math.round(K.jevnHelning([{ t: 0, v: 10 }, { t: 900, v: 30 }, { t: 1000, v: 32 }], 1000)), 31, 'bare de siste 250 ms');
  // Overhøyden går inn i skjemaet og teksten for registreringen
  const UI = await import('../js/relaskop-ui.js');
  const m = { ...UI.nyMaaling(), telling: { G: 6, F: 0, L: 0 }, baf: 2, hoyde: 21.3, hoydeType: 'over', hoydeTrar: [20.5, 21.5, 22] };
  assert.match(UI.tekstFor(m, { treslag: 'G' }), /overhøyde 21,3 m \(snitt av 3 trær målt med kameraet\)/);
  assert.doesNotMatch(UI.tekstFor({ ...m, hoyde: 24 }, { treslag: 'G' }), /kameraet/, 'endret høyde etterpå → ikke «målt med kameraet»');
  assert.match(UI.skjemaHtml(m, { treslag: 'G' }), /data-rk-hoydemaaler/);
});

test('Nettverk: frivillig varsling – anonyme signaler i samme fylke, «Meld interesse», navn først ved kobling', async () => {
  const { lagNettverk } = await import('../nettverk.js');
  const B = { 'ola@x.no': { navn: 'ola@x.no', visning: 'Ola Skog', profil: { roller: ['skogeier'] } },
    'kari@x.no': { navn: 'kari@x.no', visning: 'Kari', profil: { roller: ['innkjoper'], foretak: 'Tømmer AS', kommuner: [{ nr: '3420', navn: 'Elverum' }, { nr: '3412', navn: 'Løten' }] } },
    'per@x.no': { navn: 'per@x.no', visning: 'Per', profil: { roller: ['entreprenor'], kommuner: [{ nr: '3401', navn: 'Kongsvinger' }] } },
    'ost@x.no': { navn: 'ost@x.no', visning: 'Østfold', profil: { roller: ['entreprenor'], kommuner: [{ nr: '3114', navn: 'Våler' }] } } };
  const sky = { 'ola@x.no': [{ nr: '3412', navn: 'Løten' }] };
  const n = lagNettverk({ brukere: { hent: (u) => B[u] || null, alle: () => Object.values(B) }, skogKommuner: (u) => sky[u] || [] });
  // Uten varsling: ingen signaler
  assert.deepEqual(n.oversikt('per@x.no').signaler, []); assert.equal(n.oversikt('ola@x.no').varsling, false);
  assert.deepEqual(n.oversikt('ola@x.no').mangler, { innkjoper: true, entreprenor: true });
  assert.equal(n.varsling('kari@x.no', true).status, 403, 'bare skogeiere');
  assert.equal(n.varsling('ola@x.no', true).varsling, true);
  // Løten har innkjøper (Kari), men ingen entreprenør → Per (Innlandet) får signal, Østfold-entreprenøren og Kari ikke.
  const sig = n.oversikt('per@x.no').signaler; assert.equal(sig.length, 1); assert.deepEqual(sig[0].kommuner, ['Løten']); assert.deepEqual(sig[0].roller, ['entreprenor']);
  assert.ok(!JSON.stringify(sig).includes('ola') && !JSON.stringify(sig).includes('Ola'), 'aldri navn eller brukernavn i signalet');
  assert.deepEqual(n.oversikt('ost@x.no').signaler, []); assert.deepEqual(n.oversikt('kari@x.no').signaler, []);
  // Meld interesse → skogeieren ser Per; Per ser fortsatt ikke skogeieren
  assert.equal(n.interesse('ost@x.no', sig[0].id).status, 404, 'bare aktører som får signalet');
  assert.equal(n.interesse('per@x.no', sig[0].id).interessert, true); assert.equal(n.oversikt('per@x.no').signaler[0].interessert, true);
  const ii = n.oversikt('ola@x.no').interesserte; assert.equal(ii.length, 1); assert.equal(ii[0].bruker, 'per@x.no'); assert.deepEqual(ii[0].interesseRoller, ['entreprenor']);
  assert.equal(n.oversikt('per@x.no').koblinger.length, 0);
  // Skogeieren ber om kobling → Per ser navnet i forespørselen; signalet og interessen forsvinner
  const k = n.be('ola@x.no', { til: 'per@x.no', rolle: 'entreprenor' }); assert.equal(k.status, 'foresporsel');
  assert.equal(n.oversikt('per@x.no').koblinger[0].motpart.navn, 'Ola Skog'); assert.deepEqual(n.oversikt('per@x.no').signaler, []); assert.deepEqual(n.oversikt('ola@x.no').interesserte, []);
  assert.equal(n.oversikt('ola@x.no').mangler.entreprenor, false);
  // Skjul og avmelding
  n.svar('ola@x.no', k.kobling, 'trekk'); const s2 = n.oversikt('per@x.no').signaler[0]; assert.ok(s2.interessert);
  n.skjulInteresse('ola@x.no', 'per@x.no'); assert.deepEqual(n.oversikt('ola@x.no').interesserte, []);
  n.interesse('per@x.no', s2.id); n.varsling('ola@x.no', false); assert.deepEqual(n.oversikt('per@x.no').signaler, []); assert.equal(Object.keys(n._data().interesse).length, 0);
  // Ny påmelding gir ny id; eksport og sletting
  n.varsling('ola@x.no', true); const s3 = n.oversikt('per@x.no').signaler[0]; assert.notEqual(s3.id, s2.id); n.interesse('per@x.no', s3.id);
  const eks = n.eksport('ola@x.no'); assert.ok(eks.varsling.pa); assert.equal(eks.interesseFraAktorer[0].aktor, 'Per'); assert.equal(n.eksport('per@x.no').mineInteresser.length, 1);
  n.slettBruker('ola@x.no'); assert.equal(Object.keys(n._data().varsling).length, 0); assert.equal(Object.keys(n._data().interesse).length, 0);
});

test('Profilbilde: filtype fra filhodet, størrelse, lagring, bytte, tilgang og sletting med kontoen', async () => {
  const { lagProfilbilder, profilbildeApi, bildetype, MAKS_BYTES } = await import('../profilbilde.js');
  const { mkdtempSync, readdirSync, rmSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]); const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(50)]);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(20)]); const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.deepEqual([bildetype(jpg), bildetype(png), bildetype(webp), bildetype(svg)], ['image/jpeg', 'image/png', 'image/webp', null]);
  const mappe = mkdtempSync(join(tmpdir(), 'skogiq-pb-')); const pb = lagProfilbilder({ mappe });
  assert.equal(pb.lagre(`data:image/svg+xml;base64,${svg.toString('base64')}`).status, 415, 'SVG avvises (filhodet avgjør)');
  assert.equal(pb.lagre(`data:image/jpeg;base64,${svg.toString('base64')}`).status, 415, 'feil type selv om data-URL sier jpeg');
  assert.equal(pb.lagre(Buffer.concat([jpg, Buffer.alloc(MAKS_BYTES)])).status, 413); assert.equal(pb.lagre('tull').status, 400);
  const r = pb.lagre(`data:image/jpeg;base64,${jpg.toString('base64')}`); assert.match(r.id, /^[a-f0-9]{24}$/);
  assert.ok(pb.hent(r.id).data.equals(jpg)); assert.equal(pb.hent(r.id).type, 'image/jpeg'); assert.equal(pb.hent('../brukere'), null); assert.match(pb.dataUrl(r.id), /^data:image\/jpeg;base64,/);
  // HTTP med en enkel konto
  const profiler = { ola: {} }; const konto = { bruker: (q) => q.u || null, hentProfil: (u) => profiler[u], settBilde: (u, id) => { if (id) profiler[u].bilde = id; else delete profiler[u].bilde; } };
  const kjor = (metode, url, u, kropp) => new Promise((ok) => { const h = {}; const res = { writeHead(st, hd) { res.st = st; res.h = hd; }, end(x) { res.b = x; ok(res); } }; const req = { method: metode, url, headers: {}, u, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; profilbildeApi(pb, konto, req, res, url); });
  assert.equal((await kjor('PUT', '/api/konto/bilde', null, { bilde: 'x' })).st, 401);
  const opp = await kjor('PUT', '/api/konto/bilde', 'ola', { bilde: `data:image/png;base64,${png.toString('base64')}` }); assert.equal(opp.st, 200); const id1 = JSON.parse(opp.b).bilde; assert.equal(profiler.ola.bilde, id1);
  const vis = await kjor('GET', `/api/bilde/${id1}`, 'kari'); assert.equal(vis.st, 200); assert.equal(vis.h['Content-Type'], 'image/png'); assert.match(vis.h['Cache-Control'], /private/); assert.equal(vis.h['X-Content-Type-Options'], 'nosniff');
  assert.equal((await kjor('GET', `/api/bilde/${id1}`, null)).st, 401, 'bare innloggede');
  const bytt = JSON.parse((await kjor('PUT', '/api/konto/bilde', 'ola', { bilde: `data:image/webp;base64,${webp.toString('base64')}` })).b).bilde;
  assert.notEqual(bytt, id1); assert.equal(pb.hent(id1), null, 'gammelt bilde slettes ved bytte'); assert.equal((await kjor('GET', `/api/bilde/${id1}`, 'kari')).st, 404);
  assert.equal((await kjor('DELETE', '/api/konto/bilde', 'ola')).st, 200); assert.equal(profiler.ola.bilde, undefined); assert.equal(pb.hent(bytt), null);
  assert.equal(readdirSync(mappe).length, 1, 'bare bildet fra det første lagre-kallet ligger igjen'); rmSync(mappe, { recursive: true, force: true });
  assert.match(pb.lagre(jpg).id, /^[a-f0-9]{24}$/, 'mappen opprettes på nytt hvis den er borte'); rmSync(mappe, { recursive: true, force: true });
  // Kontosletting sender med brukeren, så bildet kan slettes (auth.js → vedSlett(u, b))
  const { lagInnlogging } = await import('../auth.js'); const { VILKAR } = await import('../js/personvern.js'); let slettet = null;
  const inn = lagInnlogging({ registrering: true, vedSlett: (u, b) => { slettet = b?.profil?.bilde; } });
  inn.registrer('1', { bruker: 'per@x.no', passord: 'granskog-1', roller: ['skogeier'], vilkar: VILKAR.versjon }); inn.lager.lagre({ ...inn.lager.hent('per@x.no'), profil: { roller: ['skogeier'], bilde: 'abc' } });
  inn.slettMeg('per@x.no', 'granskog-1'); assert.equal(slettet, 'abc');
  // Nettverket viser bildet til motparten
  const { lagNettverk } = await import('../nettverk.js'); const B = { 'o@x.no': { navn: 'o@x.no', visning: 'O', profil: { roller: ['skogeier'] } }, 'k@x.no': { navn: 'k@x.no', visning: 'K', profil: { roller: ['innkjoper'], bilde: 'b'.repeat(24) } } };
  const n = lagNettverk({ brukere: { hent: (u) => B[u] || null, alle: () => Object.values(B) } }); assert.equal(n.aktorer('o@x.no')[0].bilde, 'b'.repeat(24));
});

test('Tilbakemelding: stjerner, typer, spamgrense, mine, admin med status og svar, sletting og tilgang', async () => {
  const { lagTilbakemelding, tilbakemeldingApi } = await import('../tilbakemelding.js'); const U = await import('../js/tilbakemelding-ui.js');
  let tid = Date.UTC(2026, 10, 13, 9); const tb = lagTilbakemelding({ naa: () => tid });
  assert.equal(tb.send('ola', { stjerner: 6 }).status, 400); assert.equal(tb.send('ola', { stjerner: 2.5 }).status, 400);
  assert.equal(tb.send('ola', {}).status, 400, 'tom'); assert.equal(tb.send('ola', { type: 'forslag', tekst: 'ja' }).status, 400, 'for kort forslag');
  const a = tb.send('ola', { stjerner: 5, type: 'ros', tekst: '' }, { navn: 'Ola' }); assert.ok(a.ok); assert.equal(a.tilbakemelding.status, 'ny');
  tid += 1000; const b = tb.send('ola', { stjerner: 3, type: 'forslag', tekst: '  Vis treslag i Felt  ', fane: 'bestand', versjon: '1.73.2' }); assert.equal(b.tilbakemelding.tekst, 'Vis treslag i Felt');
  tb.send('kari', { stjerner: 1, type: 'feil', tekst: 'Kartet blinker', fane: 'planer' }); tb.send('kari', { type: 'ukjent', tekst: 'hei' });
  assert.equal(tb.mine('ola').length, 2); assert.equal(tb.mine('ola')[0].tekst, 'Vis treslag i Felt', 'nyeste først');
  const alle = tb.alle(); assert.equal(alle.antall, 4); assert.equal(alle.snitt, 3); assert.deepEqual(alle.fordeling, [1, 0, 1, 0, 1]); assert.equal(alle.status.ny, 4); assert.equal(alle.liste.find((x) => x.tekst === 'hei').type, 'annet');
  assert.equal(tb.oppdater(b.tilbakemelding.id, { status: 'planlagt', svar: 'Kommer i neste versjon!' }).tilbakemelding.svar, 'Kommer i neste versjon!');
  assert.equal(tb.mine('ola')[0].status, 'planlagt'); assert.equal(tb.mine('ola')[0].svarTid, tid); assert.equal(tb.oppdater('x', {}).status, 404); assert.equal(tb.oppdater(b.tilbakemelding.id, { status: 'tull' }).status, 400);
  for (let i = 0; i < 12; i++) tb.send('spam', { stjerner: 4 }); assert.equal(tb.send('spam', { stjerner: 4 }).status, 429);
  tb.slettBruker('ola'); assert.equal(tb.mine('ola').length, 0); assert.equal(tb.eksport('kari').length, 2);
  // HTTP
  const res = () => { const r = { writeHead(st) { r.st = st; }, end(x) { r.d = JSON.parse(x); r.ferdig?.(); } }; return r; };
  const kjor = (metode, url, meg, kropp) => new Promise((ok) => { const h = {}; const r = res(); r.ferdig = () => ok(r); const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; tilbakemeldingApi(tb, { meg: () => meg }, req, r, url.split('?')[0]); });
  const per = { bruker: 'per', navn: 'Per', admin: false }; const sjef = { bruker: 'sjef', navn: 'Sjef', admin: true };
  assert.equal((await kjor('POST', '/api/tilbakemelding', null, { stjerner: 4 })).st, 401);
  const ny = await kjor('POST', '/api/tilbakemelding', per, { stjerner: 4, type: 'forslag', tekst: 'Mørk modus i Felt' }); assert.equal(ny.st, 201);
  assert.equal((await kjor('GET', '/api/tilbakemelding/mine', per)).d.liste[0].tekst, 'Mørk modus i Felt');
  assert.equal((await kjor('GET', '/api/admin/tilbakemelding', per)).st, 403, 'bare administrator ser alle');
  const adm = await kjor('GET', '/api/admin/tilbakemelding', sjef); assert.equal(adm.d.liste[0].bruker, 'per');
  assert.equal((await kjor('PUT', `/api/admin/tilbakemelding/${ny.d.tilbakemelding.id}`, sjef, { status: 'lost', svar: 'Ferdig!' })).d.tilbakemelding.status, 'lost');
  assert.equal((await kjor('PUT', `/api/admin/tilbakemelding/${ny.d.tilbakemelding.id}`, per, { status: 'avvist' })).st, 403);
  assert.equal((await kjor('DELETE', `/api/admin/tilbakemelding/${ny.d.tilbakemelding.id}`, sjef)).st, 200); assert.equal((await kjor('DELETE', '/api/admin/tilbakemelding/finnesikke', sjef)).st, 404);
  // Humoren: stjernetekster og takk
  assert.equal(Object.keys(U.STJERNE_TEKST).length, 5); assert.match(U.takkTekst({ stjerner: 5 }), /Fem stjerner/); assert.match(U.takkTekst({ stjerner: 1 }), /motorsagen/); assert.match(U.takkTekst({ stjerner: 3, type: 'feil' }), /Barkbillen/);
  assert.equal(Object.keys(U.STATUS).join(), 'ny,vurderes,planlagt,lost,avvist');
});

test('Tilbakemelding som samtale: tråd begge veier, statuslogg, uleste, gjenåpning, gamle svar og tilgang', async () => {
  const { lagTilbakemelding, tilbakemeldingApi } = await import('../tilbakemelding.js');
  let tid = Date.UTC(2026, 10, 19, 9); const tb = lagTilbakemelding({ naa: () => tid });
  const x = tb.send('frode', { type: 'forslag', tekst: 'Import av gpx og kmz?' }, { navn: 'Frode' }).tilbakemelding;
  assert.deepEqual(x.traad, []); assert.equal(tb.uleste('frode'), 0); assert.equal(tb.alle().uleste, 0, 'uleste for admin gjelder svar i tråden (nye saker har status «ny»)');
  tid += 1000; tb.oppdater(x.id, { melding: 'Ja – kommer i 1.93.0!', status: 'lost', navn: 'Trond' });
  const t1 = tb.mine('frode')[0].traad; assert.equal(t1.length, 2); assert.deepEqual(t1[0], { fra: 'admin', tekst: 'Ja – kommer i 1.93.0!', tid, navn: 'Trond' }); assert.deepEqual(t1[1], { fra: 'system', tekst: 'Status: Løst', tid });
  assert.equal(tb.uleste('frode'), 1); assert.equal(tb.mine('frode')[0].ulest, 1); assert.equal(tb.alle().uleste, 0, 'lest av admin når admin svarer');
  assert.equal(tb.mine('frode')[0].svar, 'Ja – kommer i 1.93.0!', 'siste svar for eldre klienter');
  // Brukeren leser og svarer – saken åpnes igjen
  tid += 1000; assert.ok(tb.lestBruker('frode', x.id).ok); assert.equal(tb.uleste('frode'), 0);
  tid += 1000; const r = tb.skriv('frode', x.id, '  Kan den også lese GeoJSON?  '); assert.ok(r.ok);
  assert.equal(r.tilbakemelding.status, 'vurderes'); assert.deepEqual(r.tilbakemelding.traad.slice(-2).map((m) => [m.fra, m.tekst]), [['bruker', 'Kan den også lese GeoJSON?'], ['system', 'Status: Vurderes (åpnet igjen)']]);
  assert.equal(tb.alle().uleste, 1); assert.equal(tb.alle().liste[0].ulest, 1); assert.equal(tb.uleste('frode'), 0, 'egne meldinger er ikke uleste');
  tid += 1000; tb.oppdater(x.id, { lest: true }); assert.equal(tb.alle().uleste, 0);
  assert.equal(tb.skriv('kari', x.id, 'hei').status, 404, 'bare egen tråd'); assert.equal(tb.skriv('frode', x.id, '   ').status, 400);
  // Status uten endring logges ikke; samme status to ganger gir én linje
  tb.oppdater(x.id, { status: 'vurderes' }); assert.equal(tb.mine('frode')[0].traad.filter((m) => m.fra === 'system').length, 2);
  // Sortering: siste aktivitet først
  tid += 1000; const y = tb.send('frode', { stjerner: 5, type: 'ros' }).tilbakemelding; assert.equal(tb.mine('frode')[0].id, y.id);
  tid += 1000; tb.oppdater(x.id, { melding: 'Ja, GeoJSON i WGS84 går også.' }); assert.equal(tb.mine('frode')[0].id, x.id);
  // Eldre data med ett svar-felt blir tråd
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const fil = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tb-')), 'tb.json');
  fs.writeFileSync(fil, JSON.stringify({ liste: [{ id: 'abc123abc123', bruker: 'ola', navn: 'Ola', stjerner: 4, type: 'forslag', tekst: 'Mørk modus', tid: 1, status: 'lost', svar: 'Fikset!', svarTid: 5 }] }));
  const gml = lagTilbakemelding({ fil, naa: () => tid });
  assert.deepEqual(gml.mine('ola')[0].traad, [{ fra: 'admin', tekst: 'Fikset!', tid: 5 }]); assert.equal(gml.uleste('ola'), 0, 'gamle svar regnes som lest');
  // HTTP
  const res = () => { const q = { writeHead(st) { q.st = st; }, end(z) { q.d = JSON.parse(z); q.ferdig?.(); } }; return q; };
  const kjor = (metode, url, meg, kropp) => new Promise((ok) => { const h = {}; const q = res(); q.ferdig = () => ok(q); const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; if (!tilbakemeldingApi(tb, { meg: () => meg }, req, q, url)) ok(null); });
  const frode = { bruker: 'frode', navn: 'Frode', admin: false }; const kari = { bruker: 'kari', navn: 'Kari', admin: false }; const sjef = { bruker: 'sjef', navn: 'Trond', admin: true };
  assert.equal((await kjor('GET', '/api/tilbakemelding/uleste', frode)).d.uleste, 1);
  const m = await kjor('GET', '/api/tilbakemelding/mine', frode); assert.equal(m.d.uleste, 1); assert.equal(m.d.liste[0].traad.at(-1).tekst, 'Ja, GeoJSON i WGS84 går også.');
  assert.equal((await kjor('POST', `/api/tilbakemelding/${x.id}/lest`, frode)).st, 200); assert.equal((await kjor('GET', '/api/tilbakemelding/uleste', frode)).d.uleste, 0);
  assert.equal((await kjor('POST', `/api/tilbakemelding/${x.id}/melding`, frode, { tekst: 'Takk!' })).st, 201);
  assert.equal((await kjor('POST', `/api/tilbakemelding/${x.id}/melding`, kari, { tekst: 'Snik' })).st, 404, 'andre kan ikke skrive i tråden');
  assert.equal((await kjor('POST', `/api/tilbakemelding/${x.id}/melding`, null, { tekst: 'x' })).st, 401);
  assert.equal((await kjor('GET', `/api/tilbakemelding/${x.id}/melding`, frode)).st, 405);
  const adm = await kjor('PUT', `/api/admin/tilbakemelding/${x.id}`, sjef, { melding: 'Bare hyggelig!' }); assert.equal(adm.d.tilbakemelding.traad.at(-1).navn, 'Trond');
  assert.equal((await kjor('PUT', `/api/admin/tilbakemelding/${x.id}`, frode, { melding: 'Jeg er admin' })).st, 403);
});

test('Skogen siste døgn (admin): hvem som har vært innom, hvem som er der nå, gjeng-tekst og tre per bruker', async () => {
  const S = await import('../js/admin-skog.js'); const naa = Date.UTC(2026, 10, 20, 12);
  const b = [
    { bruker: 'a@x.no', navn: 'Anne', sistAktiv: naa - 60000 }, { bruker: 'b@x.no', navn: 'Bjørn', sistAktiv: naa - 3 * 3600000 },
    { bruker: 'c@x.no', navn: 'C', sistAktiv: naa - 25 * 3600000 }, { bruker: 'd@x.no', navn: 'D', sistAktiv: null }, { bruker: 'e@x.no', navn: '<Eva>', sistAktiv: naa - 4 * 60000 },
  ];
  const l = S.iSkogen(b, naa); assert.deepEqual(l.map((x) => x.navn), ['Anne', '<Eva>', 'Bjørn']); assert.deepEqual(l.map((x) => x.naa), [true, true, false]);
  assert.equal(S.siden(30000), 'akkurat nå'); assert.equal(S.siden(12 * 60000), 'for 12 min siden'); assert.equal(S.siden(3600000), 'for 1 time siden'); assert.equal(S.siden(5 * 3600000), 'for 5 timer siden');
  assert.match(S.gjeng(0).tekst, /ugla/); assert.match(S.gjeng(1).tekst, /ensom/); assert.match(S.gjeng(6).tekst, /elgjaktlag/); assert.match(S.gjeng(500).tekst, /bygda/);
  const h = S.skogKort(b, { naa, timeNaa: 12 }); assert.match(h, /aria-label="3 brukere siste døgn, 2 pålogget nå"/);
  assert.equal((h.match(/<title>/g) || []).length, 3, 'ett tre per bruker'); assert.equal((h.match(/class="skog-svai"/g) || []).length, 2, 'de som er der nå, svaier');
  assert.match(h, /Bjørn \(b@x\.no\) – for 3 timer siden/); assert.ok(!h.includes('<Eva>') && h.includes('&lt;Eva&gt;'), 'navn escapes');
  assert.match(S.skogKort([], { naa, timeNaa: 2 }), /🦉/); assert.match(S.skogKort([], { naa, timeNaa: 2 }), /#0b1d3a/, 'nattehimmel');
});

test('Skogen siste døgn for alle: /api/skogen gir bare antall (ingen navn), krever innlogging, og anonym skog', async () => {
  const { lagInnlogging, innloggingApi } = await import('../auth.js');
  const { mkdtempSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  let tid = Date.UTC(2026, 10, 20, 12); const fil = join(mkdtempSync(join(tmpdir(), 'skogiq-')), 'brukere.json');
  const inn = lagInnlogging({ registrering: true, fil, bruker: 'trond', passord: 'skog-og-mark', naa: () => tid });
  for (const [u, min] of [['anne@x.no', 2], ['bjorn@x.no', 50], ['carl@x.no', 125], ['dag@x.no', 26 * 60]]) { tid = Date.UTC(2026, 10, 20, 12) - min * 60000; inn.registrer(u, { bruker: u, passord: 'granskogen-77', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }); inn.bruk(u, 'kall'); }
  tid = Date.UTC(2026, 10, 20, 12);
  const s = inn.skogen(); assert.equal(s.siste24, 3); assert.equal(s.naa, 1); assert.equal(s.timer.length, 24); assert.deepEqual(s.timer.slice(0, 3), [2, 0, 1]);
  assert.ok(!JSON.stringify(s).includes('@'), 'ingen e-post eller navn');
  const svar = (sti, cookie) => new Promise((ok) => { const r = { writeHead(st) { r.st = st; }, end(x) { r.d = JSON.parse(x); ok(r); } }; innloggingApi(inn, { method: 'GET', url: sti, headers: cookie ? { cookie } : {}, socket: {} }, r, sti); });
  assert.equal((await svar('/api/skogen')).st, 401);
  const token = inn.lagToken ? inn.lagToken('anne@x.no') : null;
  if (token) { const r = await svar('/api/skogen', `skogiq_okt=${token}`); if (r.st === 200) assert.equal(r.d.siste24, 3); }
  // Brukere per måned: 12 kalendermåneder, aktive fra bruksstatistikken og registrerte ved utgangen av måneden – bare antall
  assert.equal(s.maaneder.length, 12); assert.equal(s.maaneder.at(-1).mnd, '2026-11'); assert.equal(s.maaneder[0].mnd, '2025-12');
  assert.equal(s.maaneder.at(-1).aktive, 4); assert.equal(s.maaneder.at(-1).registrerte, 5); assert.equal(s.registrerte, 5); assert.equal(s.maaneder.at(-2).registrerte, 0);
  inn.lager.data.bruk['2026-10-03'] = { 'anne@x.no': { s: 1, k: 0, m: 0, f: {} }, 'eldre@x.no': { s: 1, k: 0, m: 0, f: {} } };
  assert.equal(inn.skogen().maaneder.at(-2).aktive, 0, 'bufret i 10 minutter');
  tid += 11 * 60000; const s2 = inn.skogen(); assert.equal(s2.maaneder.at(-2).aktive, 2); tid = Date.UTC(2026, 10, 20, 12);
  const SU = await import('../js/skogen-ui.js');
  const kort = SU.maanedKort(s2); assert.match(kort, /Brukere per måned/); assert.match(kort, /aktive i november \(hittil\)/); assert.match(kort, /\(\+100 %\)/); assert.equal((kort.match(/<rect/g) || []).length, 12);
  assert.match(SU.merkeHtml(s2), /👥 4\/mnd/); assert.match(SU.merkeTittel(s2), /4 brukere i november hittil, 5 registrerte/);
  assert.ok(!JSON.stringify(s2).includes('@'), 'ingen e-post eller navn');
  const S = await import('../js/admin-skog.js'); const naa = Date.UTC(2026, 10, 20, 12);
  const anon = S.anonymeBrukere(s, naa); assert.equal(anon.length, 3); assert.equal(S.iSkogen(anon, naa).filter((x) => x.naa).length, 1);
  const h = S.skogKort(anon, { naa, timeNaa: 12, anonym: true }); assert.match(h, /aria-label="3 brukere siste døgn, 1 pålogget nå"/); assert.match(h, /En skogbruker – i skogen nå/); assert.match(h, /En skogbruker – for 2–3 timer siden/);
  assert.ok(!/naa-0|t0-|t2-/.test(h), 'ingen interne id-er i visningen'); assert.match(h, /Ingen navn vises/);
  const U = await import('../js/skogen-ui.js'); assert.match(U.merkeHtml({ siste24: 12, naa: 3 }), /🌲 12[\s\S]*3 nå/); assert.match(U.merkeHtml({ siste24: 2, naa: 0 }), /siste døgn/); assert.match(U.merkeTittel({ siste24: 1, naa: 0 }), /1 skogbruker i SkogIQ/);
});

test('E-post via eget e-postprogram: mailto med riktig koding', async () => {
  const { mailto } = await import('../js/epost.js');
  const u = mailto({ til: 'ola@x.no', emne: 'Glemt passord – SkogIQ.ai', tekst: 'Hei!\n\nLinje 2 & mer?' });
  assert.ok(u.startsWith('mailto:ola@x.no?subject=')); assert.ok(!/[\s]/.test(u), 'ingen rå mellomrom eller linjeskift');
  const q = new URLSearchParams(u.split('?')[1].replace(/\+/g, '%2B')); assert.equal(q.get('subject'), 'Glemt passord – SkogIQ.ai'); assert.equal(q.get('body'), 'Hei!\n\nLinje 2 & mer?');
});

test('Sikkerhetskopi: tar, kryptering, S3-signatur, kopi med opprydding, opplasting og gjenoppretting', async () => {
  const B = await import('../backup.js');
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync: les, readdirSync, rmSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  // tar fram og tilbake (også lange stier og binærdata)
  const lang = `sky/${'a'.repeat(60)}/${'b'.repeat(70)}.json`;
  const filer = [{ navn: 'brukere.json', data: Buffer.from('{"x":1}') }, { navn: lang, data: Buffer.from([0, 1, 2, 255]) }, { navn: 'tom.txt', data: Buffer.alloc(0) }, { navn: `sky/x/${'p'.repeat(150)}.json`, data: Buffer.from('langt navn (GNU LongLink)') }];
  assert.deepEqual(B.lesTar(B.lagTar(filer)).map((f) => [f.navn, f.data.toString('hex')]), filer.map((f) => [f.navn, f.data.toString('hex')]));
  // kryptering
  const k = B.krypter(Buffer.from('hemmelig innhold'), 'riktig-nøkkel'); assert.ok(k.subarray(0, 8).equals(B.MAGI)); assert.ok(!k.includes(Buffer.from('hemmelig')));
  assert.equal(B.dekrypter(k, 'riktig-nøkkel').toString(), 'hemmelig innhold'); assert.throws(() => B.dekrypter(k, 'feil'), /Feil nøkkel/);
  // AWS signatur v4: eksempelet «GET Object» fra AWS-dokumentasjonen
  assert.equal(B.signerS3({ metode: 'GET', sti: '/test.txt', headers: { host: 'examplebucket.s3.amazonaws.com', range: 'bytes=0-9', 'x-amz-content-sha256': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'x-amz-date': '20130524T000000Z' }, payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', amzDato: '20130524T000000Z', region: 'us-east-1', id: 'AKIAIOSFODNN7EXAMPLE', hemmelig: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' }),
    'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41');
  // Falsk S3 i minnet
  const lager = new Map(); const kall = [];
  const hent = async (url, o) => { const u = new URL(url); kall.push({ metode: o.method, url, auth: o.headers.Authorization });
    const svar = (status, body = '') => ({ ok: status < 300, status, text: async () => String(body), arrayBuffer: async () => body });
    if (o.method === 'PUT') { lager.set(decodeURIComponent(u.pathname), Buffer.from(o.body)); return svar(200); }
    if (o.method === 'DELETE') { lager.delete(decodeURIComponent(u.pathname)); return svar(204); }
    if (u.searchParams.get('list-type')) { const pre = `/bøtte/${u.searchParams.get('prefix')}`; return svar(200, `<ListBucketResult>${[...lager.keys()].filter((x) => x.startsWith(pre)).map((x) => `<Contents><Key>${x.slice('/bøtte/'.length)}</Key><Size>${lager.get(x).length}</Size></Contents>`).join('')}<IsTruncated>false</IsTruncated></ListBucketResult>`); }
    const d = lager.get(decodeURIComponent(u.pathname)); return d ? svar(200, d.buffer.slice(d.byteOffset, d.byteOffset + d.length)) : svar(404, '<Code>NoSuchKey</Code>'); };
  let tid = Date.UTC(2026, 10, 11, 3, 0);
  const s3 = B.lagS3({ endpoint: 'https://s3.eu.example', bucket: 'bøtte', id: 'ID', hemmelig: 'HEM', hent, naa: () => tid });
  // Datamappe med filer, backup-mappe og midlertidige filer
  const mappe = mkdtempSync(join(tmpdir(), 'skogiq-bk-')); mkdirSync(join(mappe, 'sky', 'abc', 'h'), { recursive: true });
  writeFileSync(join(mappe, 'brukere.json'), '{"brukere":{"ola":{}}}'); writeFileSync(join(mappe, 'nettverk.json'), '{"koblinger":{}}');
  writeFileSync(join(mappe, 'sky', 'abc', 'p1.json'), 'plan'); writeFileSync(join(mappe, 'sky', 'abc', 'h', '1.json'), 'historikk'); writeFileSync(join(mappe, 'brukere.json.tmp'), 'halv');
  let flushet = 0; const stille = { error() {} };
  const bk = B.lagBackup({ mappe, nokkel: 'test-nøkkel', s3, beholdLokalt: 2, beholdS3: 3, naa: () => tid, forKopi: () => { flushet++; }, logg: stille });
  assert.ok(bk.status().forfalt);
  const r1 = await bk.kjor(); assert.ok(r1.ok, r1.feil); assert.equal(r1.filer, 4, 'backup-mappen og .tmp er ikke med'); assert.equal(r1.s3, 'ok'); assert.ok(r1.kryptert); assert.equal(flushet, 1);
  assert.ok(kall.every((c) => /^AWS4-HMAC-SHA256 Credential=ID\/20261111\/eu-central-1\/s3\/aws4_request/.test(c.auth)), 'alle kall er signert');
  assert.ok(!bk.status().forfalt);
  for (let i = 1; i <= 4; i++) { tid += 24 * 3600 * 1000; writeFileSync(join(mappe, 'nettverk.json'), `{"versjon":${i}}`); assert.ok((await bk.kjor()).ok); }
  assert.equal(bk.lokaleFiler().length, 2, 'beholder 2 lokalt'); assert.equal([...lager.keys()].length, 3, 'beholder 3 i S3');
  assert.equal(bk.status().historikk.length, 5); assert.equal(bk.status().s3Siste, tid);
  // Status overlever omstart
  assert.equal(B.lagBackup({ mappe, nokkel: 'x', logg: stille }).status().siste, tid);
  // Gjenoppretting fra S3 og fra lokal fil gir samme innhold som datamappen
  const siste = (await s3.liste()).at(-1).navn; assert.equal(siste, bk.lokaleFiler().at(-1));
  const ut = B.pakkUt(await s3.hent(siste), 'test-nøkkel'); assert.deepEqual(ut.map((f) => f.navn), ['brukere.json', 'nettverk.json', 'sky/abc/h/1.json', 'sky/abc/p1.json']);
  assert.equal(ut.find((f) => f.navn === 'nettverk.json').data.toString(), '{"versjon":4}');
  assert.throws(() => B.pakkUt(bk.hentLokal(siste), ''), /kryptert/);
  // Kommandolinjeverktøyet
  const { execFileSync } = await import('node:child_process'); const fil = join(mappe, 'backup', siste); const til = join(mappe, '..', `gjenopprettet-${Date.now()}`);
  const o = execFileSync(process.execPath, [new URL('../verktoy/gjenopprett-backup.mjs', import.meta.url).pathname, fil, '--til', til], { env: { ...process.env, BACKUP_NOKKEL: 'test-nøkkel' } }).toString();
  assert.match(o, /4 filer/); assert.equal(les(join(til, 'sky', 'abc', 'p1.json'), 'utf8'), 'plan'); assert.equal(les(join(til, 'brukere.json'), 'utf8'), '{"brukere":{"ola":{}}}');
  // Uten nøkkel: bare lokalt, aldri ukryptert ut
  const n0 = lager.size; const bk2 = B.lagBackup({ mappe: mkdtempSync(join(tmpdir(), 'skogiq-bk2-')), s3, naa: () => tid, logg: stille });
  const r2 = await bk2.kjor(); assert.ok(r2.ok && !r2.kryptert); assert.equal(r2.s3, 'ukryptert'); assert.equal(lager.size, n0); assert.match(bk2.status().s3Feil, /BACKUP_NOKKEL/);
  // Feil i S3 stopper ikke den lokale kopien
  const bk3 = B.lagBackup({ mappe, nokkel: 'k', s3: B.lagS3({ endpoint: 'https://x', bucket: 'b', id: 'i', hemmelig: 'h', hent: async () => ({ ok: false, status: 403, text: async () => '<Code>AccessDenied</Code>' }) }), naa: () => tid + 1, logg: stille });
  const r3 = await bk3.kjor(); assert.ok(r3.ok); assert.equal(r3.s3, 'feil'); assert.match(bk3.status().s3Feil, /403 \(AccessDenied\)/);
  // HTTP: bare administrator
  const res = () => { const r = { writeHead(st, h = {}) { r.st = st; r.h = h; }, end(b) { r.b = b; r.ferdig?.(); } }; return r; };
  const api = (metode, url, adm) => new Promise((ok) => { const r = res(); r.ferdig = () => ok(r); B.backupApi(bk, { erAdmin: () => adm }, { method: metode, url, headers: {} }, r, new URL(url, 'http://x').pathname); });
  assert.equal((await api('GET', '/api/admin/backup', null)).st, 401); assert.equal((await api('GET', '/api/admin/backup', false)).st, 403);
  const st = JSON.parse((await api('GET', '/api/admin/backup', true)).b); assert.ok(st.aktiv && st.kryptert && st.s3); assert.equal(st.lokale.length, 2);
  const dl = await api('GET', `/api/admin/backup/fil?navn=${st.lokale[0].navn}`, true); assert.equal(dl.st, 200); assert.ok(Buffer.from(dl.b).subarray(0, 8).equals(B.MAGI));
  assert.equal((await api('GET', '/api/admin/backup/fil?navn=../brukere.json', true)).st, 404, 'bare kopifiler kan lastes ned');
  // Sletting: bare administrator, lokalt og i S3, men aldri den siste lokale kopien
  assert.equal((await api('DELETE', `/api/admin/backup/fil?navn=${st.lokale[0].navn}`, false)).st, 403);
  const forS3 = lager.size; const sl = await api('DELETE', `/api/admin/backup/fil?navn=${st.lokale[0].navn}`, true); assert.equal(sl.st, 200, sl.b);
  assert.equal(bk.lokaleFiler().length, 1); assert.equal(lager.size, forS3 - 1, 'slettet også utenfor Railway'); assert.ok(!bk.status().historikk.some((h) => h.navn === st.lokale[0].navn));
  assert.equal((await api('DELETE', `/api/admin/backup/fil?navn=${bk.lokaleFiler()[0]}`, true)).st, 409, 'den siste kopien står');
  assert.equal((await api('DELETE', '/api/admin/backup/fil?navn=../brukere.json', true)).st, 400);
  rmSync(mappe, { recursive: true, force: true }); rmSync(til, { recursive: true, force: true });
});

// Sjekksum for innholdet i vilkår og personvernerklæring per versjon (js/personvern.js). Endres teksten, må
// VILKAR.versjon økes og en ny linje legges til her. Gamle linjer blir stående som historikk.
const PERSONVERN_SJEKKSUM = {
  '1.0': '16a230b34f20c608',
  '1.1': 'e0995a4ed43e36bc', // behandlingsansvarlig og kontakt fylt ut
  '1.2': '11b0ad685a83bd45', // krypterte sikkerhetskopier (30 dager) og leverandør for lagring
  '1.3': '43615e4bebe0642f', // tilbakemeldinger og forbedringsforslag
  '1.4': '1d48addaab85b157', // Artsdatabanken (artsfunn og rødliste) som offentlig kilde
  '1.5': '1eee6ddd5e27e456', // profilbilde (valgfritt), vist i Nettverk
  '1.6': 'a0fb42021e2ae582',
  '1.7': 'ad76546af094b915',
  '1.8': '1b41be6f78760f90',
  '1.9': '95e150ddf143b146', '1.10': 'bcad0c3ed7405b42', '1.11': '4fdc156246a1088c', '1.12': '8fb7a699dc9d1298', '1.13': '38aa9b4b7a6eb258', '1.14': '2d39e8a002e753b1', '1.15': '183fc125b92c6976', '1.16': 'a85bfccb66c6fc14', '1.17': 'db0ca4fb428144e9', '1.18': '118453b512546180', '1.19': '6e094b29259ad9e0', '1.20': 'abd683fefb036c95', '1.21': '1e267a87d7044ef0', '1.22': 'f0f5d5f8e8c291f4', '1.23': 'f6e396e57f926f32', '1.24': '276acc7cb66e3648', '1.25': '501293a5dbcdb48e', '1.26': 'e53cc01102c4a693', '1.27': '312e12c05b5c808b', '1.28': '94344bd39b1741b0', '1.29': '8c5bea14dfc242d7', '1.30': 'a74f91393ee53578', '1.31': 'd148f7d93d0f40d7', '1.32': 'cbc5bb275403e28b', '1.33': '4ffe44444d48261c', '1.34': 'e63dc2c558517a62',
  '1.35': '344d4282d51e6bfc', // dødvedkartet fra PathFinder via Zenodo (CERN)
  '1.36': '8274eebf1d20a927', // administrator kan invitere brukere med midlertidig passord
  '1.37': 'e44986772a0b8dbb', // antall aktive og registrerte brukere per måned for innloggede
  '1.38': '28664a003987624d', // dødvedkartet fra PathFinder og Zenodo er fjernet
  '1.39': '1f5d79fd0a6d669a', // trehøyde fra laser og flybilder hentes direkte fra Kartverket
  '1.40': 'bae7d9f893fdb328', // søk etter eiendommer med hogstkvantum (innkjøpere og rådgivere), logg og reservasjon
  '1.41': '9311b71c2ab19657', // tofaktor med passkey for administratorer
  '1.42': '87cfa41b02f3ac20', // jsDelivr fjernet som tredjepart (three.js, pdf.js og Anthropic-SDK på egen server)
};

test('Personvern: erklæringen dekker alle /api-stier, versjon og sjekksum, og sidene lenker til den', async () => {
  const PV = await import('../js/personvern.js'); const { readFileSync: les, readdirSync } = await import('node:fs'); const { createHash } = await import('node:crypto');
  // Hver /api-sti på serveren må tilhøre en behandling i erklæringen (første ledd i stien).
  const filer = ['server.js', 'auth.js', ...readdirSync(new URL('..', import.meta.url)).filter((f) => /^[\w-]+\.js$/.test(f) && f !== 'server.js' && f !== 'auth.js')];
  const ledd = new Set(); for (const f of filer) for (const m of les(new URL(`../${f}`, import.meta.url), 'utf8').matchAll(/['`"]\/api\/([a-z0-9_-]+)/g)) ledd.add(m[1]);
  const dekket = new Set(PV.BEHANDLINGER.flatMap((b) => b.api.map((x) => x.split('/')[2])));
  const mangler = [...ledd].filter((x) => !dekket.has(x));
  assert.deepEqual(mangler, [], `Nye /api-stier må føres inn i BEHANDLINGER i js/personvern.js (formål, opplysninger, lagringstid, mottakere): ${mangler.join(', ')}`);
  for (const b of PV.BEHANDLINGER) { for (const k of ['id', 'navn', 'formaal', 'opplysninger', 'lagring', 'mottakere']) assert.ok(String(b[k] || '').length > 1, `${b.id}: ${k}`); assert.ok(PV.GRUNNLAG[b.grunnlag], `${b.id}: grunnlag`); }
  assert.equal(new Set(PV.BEHANDLINGER.map((b) => b.id)).size, PV.BEHANDLINGER.length);
  // Versjon og sjekksum: tekstendringer krever ny versjon, og kreverGodkjenning kan ikke være nyere enn versjonen.
  const sum = createHash('sha256').update(PV.innhold()).digest('hex').slice(0, 16);
  assert.equal(PERSONVERN_SJEKKSUM[PV.VILKAR.versjon], sum, `Vilkår/personvern er endret uten ny versjon. Øk VILKAR.versjon i js/personvern.js (og kreverGodkjenning ved vesentlige endringer), og legg til '${PV.VILKAR.versjon === Object.keys(PERSONVERN_SJEKKSUM).at(-1) ? 'NY_VERSJON' : PV.VILKAR.versjon}': '${sum}' i PERSONVERN_SJEKKSUM`);
  const { sammenlignVersjon } = await import('../auth.js');
  assert.ok(sammenlignVersjon(PV.VILKAR.kreverGodkjenning, PV.VILKAR.versjon) <= 0); assert.equal(sammenlignVersjon('1.10', '1.9'), 1); assert.equal(sammenlignVersjon('1.0', '1'), 0);
  assert.match(PV.VILKAR.dato, /^\d{4}-\d{2}-\d{2}$/);
  // HTML-en har alle behandlingene og leverandørene, og sidene lenker til erklæringen.
  const h = PV.html(); for (const b of PV.BEHANDLINGER) assert.ok(h.includes(`id="pv-${b.id}"`)); for (const t of PV.TREDJEPARTER) assert.ok(h.includes(t.navn.replace(/&/g, '&amp;')));
  assert.match(les(new URL('../logginn.html', import.meta.url), 'utf8'), /personvern\.html[\s\S]*name="vilkar"|name="vilkar"[\s\S]*personvern\.html/);
  assert.match(les(new URL('../js/innlogging.js', import.meta.url), 'utf8'), /\/api\/samtykke/);
  // DPIA-en følger erklæringen: samme versjon, og alle behandlingene er vurdert.
  const dpia = les(new URL('../docs/DPIA.md', import.meta.url), 'utf8');
  assert.match(dpia, new RegExp(`erklæring versjon: ${PV.VILKAR.versjon.replace('.', '\\.')}\\b`), `docs/DPIA.md bygger på en eldre versjon av erklæringen – oppdater DPIA-en til versjon ${PV.VILKAR.versjon}`);
  for (const b of PV.BEHANDLINGER) assert.ok(dpia.includes(`(\`${b.id}\`)`), `docs/DPIA.md mangler behandlingen «${b.navn}» (${b.id}) i kapittel 2`);
});

test('Personvern: godkjenning ved registrering og innlogging, innsyn, statistikk av og sletting av egen konto', async () => {
  const { lagInnlogging, innloggingApi } = await import('../auth.js'); const { VILKAR } = await import('../js/personvern.js');
  let tid = Date.UTC(2026, 10, 11, 9); let slettet = null;
  const inn = lagInnlogging({ registrering: true, admin: 'sjef@x.no', naa: () => tid, vedSlett: (u) => { slettet = u; }, eksport: (u) => ({ nettverk: [{ med: 'kjop@x.no', meldinger: [{ tekst: `hei ${u}` }] }] }) });
  assert.equal(inn.registrer('1', { bruker: 'ola@x.no', passord: 'granskog-1', roller: ['skogeier'] }).status, 400, 'må godta vilkårene');
  assert.equal(inn.registrer('1', { bruker: 'ola@x.no', passord: 'granskog-1', roller: ['skogeier'], vilkar: '0.1' }).status, 400, 'må godta gjeldende versjon');
  assert.ok(inn.registrer('1', { bruker: 'ola@x.no', passord: 'granskog-1', roller: ['skogeier'], vilkar: VILKAR.versjon }).ok);
  assert.ok(inn.registrer('1', { bruker: 'eldre.side@x.no', passord: 'granskog-1', roller: ['skogeier'], vilkar: VILKAR.kreverGodkjenning }).ok, 'eldre side med versjon ≥ kreverGodkjenning kan registrere');
  assert.equal(inn.registrer('1', { bruker: 'fram@x.no', passord: 'granskog-1', roller: ['skogeier'], vilkar: '99.0' }).status, 400, 'ukjent framtidig versjon');
  const ola = inn.lager.hent('ola@x.no'); assert.equal(ola.vilkar.versjon, VILKAR.versjon); assert.equal(ola.vilkar.tid, tid); assert.equal(ola.vilkarLogg.length, 1); assert.equal(ola.vilkarLogg[0].kilde, 'registrering');
  assert.deepEqual(inn.meg('ola@x.no').vilkar, { godtatt: VILKAR.versjon, tid, gjeldende: VILKAR.versjon, kreves: false });
  // Eldre bruker uten godkjenning (eller med eldre versjon enn kreverGodkjenning) må godta ved innlogging.
  inn.lager.lagre({ ...inn.lager.hent('ola@x.no'), navn: 'gammel@x.no', epost: 'gammel@x.no', vilkar: undefined, vilkarLogg: undefined });
  assert.equal(inn.meg('gammel@x.no').vilkar.kreves, true);
  inn.lager.lagre({ ...inn.lager.hent('gammel@x.no'), vilkar: { versjon: '0.9', tid: 1 } }); assert.equal(inn.meg('gammel@x.no').vilkar.kreves, true, 'eldre versjon');
  assert.equal(inn.godtaVilkar('gammel@x.no', '0.9').status, 409, 'bare gjeldende versjon kan godtas');
  tid += 1000; assert.equal(inn.godtaVilkar('gammel@x.no', VILKAR.versjon).vilkar.kreves, false); assert.equal(inn.lager.hent('gammel@x.no').vilkarLogg.at(-1).kilde, 'innlogging');
  // Over HTTP
  const res = () => { const r = { status: 0, hoder: {}, kropp: '', writeHead(st, hd = {}) { r.status = st; r.hoder = hd; }, end(b = '') { r.kropp = String(b); r.ferdig?.(); } }; return r; };
  const req = (metode, url, { token = null, kropp = null } = {}) => { const h = {}; return { method: metode, url, headers: { host: 'skogiq.test', ...(token ? { authorization: `Bearer ${token}` } : {}) }, socket: { remoteAddress: '4.4.4.4' }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; };
  const api = (q) => new Promise((ok) => { const r = res(); r.ferdig = () => ok({ status: r.status, hoder: r.hoder, d: JSON.parse(r.kropp || '{}') }); if (!innloggingApi(inn, q, r, new URL(q.url, 'http://x').pathname)) ok(null); });
  const reg = await api(req('POST', '/api/registrer', { kropp: { bruker: 'kari@x.no', passord: 'bjorkeskog-2', navn: 'Kari', roller: ['innkjoper'] } })); assert.equal(reg.status, 400);
  const ok = await api(req('POST', '/api/registrer', { kropp: { bruker: 'kari@x.no', passord: 'bjorkeskog-2', navn: 'Kari', roller: ['innkjoper'], vilkar: VILKAR.versjon } })); assert.equal(ok.status, 201); const token = ok.d.token;
  assert.equal((await api(req('POST', '/api/samtykke', { kropp: { versjon: VILKAR.versjon } }))).status, 401);
  assert.equal((await api(req('POST', '/api/samtykke', { token, kropp: { versjon: VILKAR.versjon } }))).d.ok, true);
  // Bruksstatistikk: slås av (og det som er samlet inn, slettes), og telles ikke lenger.
  inn.bruk('kari@x.no', 'fane', 'kart'); assert.ok(Object.values(inn.lager.data.bruk).some((d) => d['kari@x.no']));
  const av = await api(req('POST', '/api/konto/innstillinger', { token, kropp: { statistikk: false } })); assert.equal(av.d.statistikk, false);
  assert.ok(!Object.values(inn.lager.data.bruk).some((d) => d['kari@x.no']), 'statistikken er slettet'); inn.bruk('kari@x.no', 'fane', 'kart'); assert.ok(!Object.values(inn.lager.data.bruk).some((d) => d['kari@x.no']), 'telles ikke');
  assert.equal(inn.meg('kari@x.no').statistikk, false);
  // Innsyn: alt om brukeren, uten passord-hash, med data fra de andre modulene.
  const eks = await api(req('GET', '/api/konto/eksport', { token })); assert.equal(eks.status, 200); assert.match(eks.hoder['Content-Disposition'], /attachment; filename="skogiq-mine-data-/);
  assert.equal(eks.d.konto.epost, 'kari@x.no'); assert.equal(eks.d.konto.vilkar.versjon, VILKAR.versjon); assert.ok(!('hash' in eks.d.konto) && !('salt' in eks.d.konto)); assert.equal(eks.d.nettverk[0].meldinger[0].tekst, 'hei kari@x.no');
  assert.equal((await api(req('GET', '/api/konto/eksport'))).status, 401);
  // Sletting av egen konto: krever passord; administratorer kan ikke slette seg selv.
  assert.equal((await api(req('POST', '/api/konto/slett', { token, kropp: { passord: 'feil-passord' } }))).status, 401); assert.ok(inn.lager.hent('kari@x.no'));
  const sl = await api(req('POST', '/api/konto/slett', { token, kropp: { passord: 'bjorkeskog-2' } })); assert.equal(sl.status, 200); assert.match(sl.hoder['Set-Cookie'], /Max-Age=0/);
  assert.equal(inn.lager.hent('kari@x.no'), null); assert.equal(slettet, 'kari@x.no', 'skylagring og nettverk slettes også'); assert.equal(inn.lesToken(token), null, 'økten er ugyldig');
  inn.lager.lagre({ ...inn.lager.hent('ola@x.no'), navn: 'sjef@x.no', epost: 'sjef@x.no' }); assert.equal(inn.slettMeg('sjef@x.no', 'granskog-1').status, 400);
});

test('Nettverk: rådgivere beskriver seg, velger synlighet, og skogeiere kan knytte seg til flere', async () => {
  const { lagNettverk } = await import('../nettverk.js'); const A = await import('../auth.js'); const K = await import('../js/innlogging.js');
  assert.deepEqual(Object.keys(K.RADGIVER_TYPER), A.RADGIVER_TYPER, 'samme rådgivertyper i klient og server');
  const rg = (typer, synlig, kommuner = []) => ({ roller: ['radgiver'], radgiver: { typer, beskrivelse: 'Hjelper skogeiere med regnskap og skatt', synlig }, kommuner });
  const B = { 'ola@x.no': { navn: 'ola@x.no', visning: 'Ola Skog', profil: { roller: ['skogeier'], kommuner: [{ nr: '3412', navn: 'Løten' }] } },
    'regn@x.no': { navn: 'regn@x.no', visning: 'Rita Regnskap', profil: rg(['regnskap', 'skatt'], true) },
    'skog@x.no': { navn: 'skog@x.no', visning: 'Sverre Skogrådgiver', profil: rg(['skogbruk'], true, [{ nr: '3412', navn: 'Løten' }]) },
    'langt@x.no': { navn: 'langt@x.no', visning: 'Lars Langtvekk', profil: rg(['skogbruk'], true, [{ nr: '5001', navn: 'Trondheim' }]) },
    'skjult@x.no': { navn: 'skjult@x.no', visning: 'Siri Skjult', profil: rg(['revisjon'], false) },
    'gammel@x.no': { navn: 'gammel@x.no', visning: 'Gammel Rådgiver', profil: { roller: ['radgiver'] } } };
  const n = lagNettverk({ brukere: { hent: (u) => B[String(u).toLowerCase()] || null, alle: () => Object.values(B) } });
  assert.equal(n.statistikk().radgivere, 3, 'bare synlige rådgivere telles');
  const sett = n.skogKommunerFor('ola@x.no');
  const kat = n.aktorer('ola@x.no', { kommuner: sett, rolle: 'radgiver' }).map((x) => x.navn);
  assert.deepEqual(kat, ['Rita Regnskap', 'Sverre Skogrådgiver'], 'hele landet + egen kommune; skjulte, andre kommuner og rådgivere uten opplysninger vises ikke');
  const rita = n.aktorer('ola@x.no', { q: 'rita' })[0]; assert.deepEqual(rita.radgiver.typer, ['regnskap', 'skatt']); assert.match(rita.radgiver.beskrivelse, /regnskap/);
  // Flere rådgivere for samme skogeier
  const a = n.be('ola@x.no', { til: 'regn@x.no', rolle: 'radgiver' }); const b = n.be('ola@x.no', { til: 'skog@x.no', rolle: 'radgiver' });
  assert.equal(a.status, 'foresporsel'); assert.equal(b.status, 'foresporsel');
  n.svar('regn@x.no', a.kobling, 'godta'); n.svar('skog@x.no', b.kobling, 'godta');
  assert.equal(n.oversikt('ola@x.no').koblinger.filter((k) => k.rolle === 'radgiver' && k.status === 'aktiv').length, 2);
  // Skjult rådgiver: skogeieren kan ikke be om kobling, men rådgiveren kan invitere skogeieren.
  assert.equal(n.be('ola@x.no', { til: 'skjult@x.no', rolle: 'radgiver' }).status, 403);
  assert.equal(n.be('skjult@x.no', { til: 'ola@x.no', rolle: 'radgiver' }).status, 'foresporsel');
  // Profilen: rådgiveropplysninger valideres, og eldre rådgivere uten dem må fylle inn.
  assert.equal(A.radgiverMangler(B['gammel@x.no'].profil), true); assert.equal(A.radgiverMangler(B['regn@x.no'].profil), false); assert.equal(A.radgiverMangler({ roller: ['skogeier'] }), false);
  assert.equal(K.radgiverMangler(B['gammel@x.no'].profil), true);
  assert.deepEqual(A.rensRadgiver({ typer: ['regnskap', 'tull', 'regnskap'], beskrivelse: ' x ', synlig: 'ja' }), { typer: ['regnskap'], beskrivelse: 'x', synlig: false });
});

test('Nettverk: statistikk, katalog uten e-post, koblinger begge veier, tilgang, chat og uleste', async () => {
  const { lagNettverk, nettverkApi } = await import('../nettverk.js');
  const B = { 'ola@x.no': { navn: 'ola@x.no', visning: 'Ola Skog', epost: 'ola@x.no', profil: { roller: ['skogeier'], kommune: 'Løten' } },
    'kjop@x.no': { navn: 'kjop@x.no', visning: 'Kari Kjøper', epost: 'kjop@x.no', profil: { roller: ['innkjoper'], foretak: 'Tømmer AS', kommune: 'Elverum' } },
    'ent@x.no': { navn: 'ent@x.no', visning: 'Per Entreprenør', epost: 'ent@x.no', profil: { roller: ['entreprenor', 'innkjoper'], foretak: 'Hogst AS', kommuner: [{ nr: '3412', navn: 'Løten' }] } },
    'liv@x.no': { navn: 'liv@x.no', visning: 'Liv Skog', epost: 'liv@x.no', profil: { roller: ['skogeier'] } },
    'off@x.no': { navn: 'off@x.no', visning: 'Kommunen', profil: { roller: ['offentlig'] } },
    'sperret@x.no': { navn: 'sperret@x.no', visning: 'Sperret', sperret: true, profil: { roller: ['innkjoper'] } } };
  let tid = 1e12; const n = lagNettverk({ brukere: { hent: (u) => B[String(u).toLowerCase()] || null, alle: () => Object.values(B) }, naa: () => tid });
  assert.deepEqual(n.statistikk(), { skogeiere: 2, innkjopere: 2, entreprenorer: 1, radgivere: 0 }, 'sperrede brukere telles ikke');
  const kat = n.aktorer('ola@x.no'); assert.deepEqual(kat.map((x) => x.navn), ['Kari Kjøper', 'Per Entreprenør'], 'sortert på navn, sperrede er skjult'); assert.ok(!JSON.stringify(kat).includes('epost'), 'katalogen viser ikke e-post');
  assert.equal(n.aktorer('ola@x.no', { q: 'elverum' }).length, 1); assert.equal(n.aktorer('ola@x.no', { rolle: 'entreprenor' }).length, 1);
  // Skogeier ber om kobling til innkjøper; bare innkjøperen kan godta.
  const k1 = n.be('ola@x.no', { til: 'kjop@x.no', rolle: 'innkjoper' }); assert.equal(k1.status, 'foresporsel');
  assert.equal(n.be('ola@x.no', { til: 'kjop@x.no', rolle: 'innkjoper' }).status, 409, 'ikke to like forespørsler');
  assert.equal(n.svar('ola@x.no', k1.kobling, 'godta').status, 403, 'avsenderen kan ikke godta selv');
  assert.equal(n.send('ola@x.no', k1.kobling, 'hei').status, 409, 'chat bare i aktive koblinger');
  assert.equal(n.oversikt('kjop@x.no').forespørsler, 1);
  assert.equal(n.svar('kjop@x.no', k1.kobling, 'godta').status, 'aktiv');
  // Ugyldige koblinger
  assert.equal(n.be('ola@x.no', { til: 'liv@x.no', rolle: 'innkjoper' }).status, 400, 'skogeier til skogeier');
  assert.equal(n.be('ola@x.no', { til: 'kjop@x.no', rolle: 'entreprenor' }).status, 400, 'innkjøperen er ikke entreprenør');
  assert.equal(n.be('ola@x.no', { til: 'ukjent@x.no', rolle: 'innkjoper' }).status, 404); assert.equal(n.be('ola@x.no', { til: 'ola@x.no', rolle: 'innkjoper' }).status, 400);
  // Entreprenør inviterer skogeier med e-post; skogeieren ber om det samme → godtas automatisk.
  const k2 = n.be('ent@x.no', { til: 'Liv@X.no', rolle: 'entreprenor' }); assert.equal(k2.status, 'foresporsel');
  assert.equal(n.be('liv@x.no', { til: 'ent@x.no', rolle: 'entreprenor' }).status, 'aktiv');
  assert.equal(n.be('off@x.no', { til: 'liv@x.no', rolle: 'innkjoper' }).status, 400, 'offentlig kan ikke koble seg som innkjøper');
  // Chat og uleste
  tid += 1000; assert.ok(n.send('ola@x.no', k1.kobling, '  Hei, har du pris på gran?  ').ok); tid += 1000; n.send('ola@x.no', k1.kobling, 'Ca. 500 m³');
  let o = n.oversikt('kjop@x.no'); assert.equal(o.ulest, 2); assert.equal(o.koblinger[0].siste.tekst, 'Ca. 500 m³'); assert.equal(o.koblinger[0].motpart.navn, 'Ola Skog');
  const m = n.meldinger('kjop@x.no', k1.kobling); assert.equal(m.meldinger.length, 2); assert.equal(m.meldinger[0].tekst, 'Hei, har du pris på gran?'); assert.ok(!m.meldinger[0].fraMeg);
  assert.equal(n.oversikt('kjop@x.no').ulest, 0, 'lest etter henting'); assert.ok(n.meldinger('ola@x.no', k1.kobling).meldinger.every((x) => x.lest), 'avsender ser «lest»');
  assert.equal(n.meldinger('ola@x.no', k1.kobling, { etter: m.meldinger[0].tid }).meldinger.length, 1, 'bare nye meldinger');
  assert.equal(n.meldinger('liv@x.no', k1.kobling).status, 404, 'andre har ikke tilgang'); assert.equal(n.send('ola@x.no', k1.kobling, '   ').status, 400);
  assert.equal(n.send('ola@x.no', k1.kobling, 'x'.repeat(5000)).melding.tekst.length, 2000);
  for (let i = 0; i < 40; i++) n.send('liv@x.no', k2.kobling, `m${i}`); assert.equal(n.send('liv@x.no', k2.kobling, 'for mye').status, 429, 'spamgrense');
  // Avslutt og slett
  assert.equal(n.svar('kjop@x.no', k1.kobling, 'avslutt').status, 'avsluttet'); assert.equal(n.send('ola@x.no', k1.kobling, 'hei').status, 409);
  assert.equal(n.aktorer('ola@x.no').find((x) => x.bruker === 'kjop@x.no').kobling, null, 'kan be om ny kobling etter avslutning');
  n.slettBruker('liv@x.no'); assert.equal(n.oversikt('ent@x.no').koblinger.length, 0);
  // HTTP
  const kjor = (metode, url, bruker, kropp) => new Promise((ok) => { const h = {}; const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const res = { writeHead(st) { this.s = st; }, end(b) { ok({ status: this.s, kropp: JSON.parse(b) }); } }; nettverkApi(n, { bruker: () => bruker }, req, res, new URL(url, 'http://x').pathname); });
  assert.equal((await kjor('GET', '/api/nettverk', null)).status, 401);
  assert.equal((await kjor('GET', '/api/nettverk', 'ola@x.no')).kropp.statistikk.innkjopere, 2);
  const ny = await kjor('POST', '/api/nettverk/koblinger', 'ola@x.no', { til: 'ent@x.no', rolle: 'entreprenor' }); assert.equal(ny.kropp.status, 'foresporsel');
  assert.equal((await kjor('PUT', `/api/nettverk/koblinger/${ny.kropp.kobling}`, 'ent@x.no', { handling: 'godta' })).kropp.status, 'aktiv');
  assert.equal((await kjor('POST', `/api/nettverk/koblinger/${ny.kropp.kobling}/meldinger`, 'ent@x.no', { tekst: 'Hei Ola!' })).status, 200);
  assert.equal((await kjor('GET', `/api/nettverk/koblinger/${ny.kropp.kobling}/meldinger`, 'ola@x.no')).kropp.meldinger[0].tekst, 'Hei Ola!');
  assert.equal((await kjor('GET', '/api/nettverk/aktorer?q=hogst', 'ola@x.no')).kropp.aktorer.length, 1);
});

test('Egne kartlag: GPX, KML og KMZ (med stiler, ExtendedData, MultiGeometry) og GeoJSON blir lag i planen', async () => {
  const EL = await import('../js/egne-lag.js');
  const gpx = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>Mastefester</name></metadata>
    <wpt lat="60.3501" lon="10.5602"><ele>412.3</ele><name>Mast 17</name><desc>Nytt fundament &amp; bardun</desc><sym>Flag</sym></wpt>
    <rte><name>Kjørerute</name><rtept lat="60.1" lon="10.1"><name>A</name></rtept><rtept lat="60.2" lon="10.2"/></rte>
    <trk><name>Trasé</name><trkseg><trkpt lat="60.35" lon="10.56"/><trkpt lat="60.351" lon="10.565"/></trkseg><trkseg><trkpt lat="60.36" lon="10.57"/><trkpt lat="60.37" lon="10.58"/></trkseg></trk></gpx>`;
  const g = await EL.lesEgenFil('master.gpx', new TextEncoder().encode(gpx));
  assert.equal(g.navn, 'Mastefester'); assert.deepEqual(g.antall, { punkt: 1, linjer: 2, flater: 0 });
  const w = g.geojson.features[0]; assert.deepEqual(w.geometry.coordinates, [10.5602, 60.3501]);
  assert.deepEqual(w.properties, { navn: 'Mast 17', beskrivelse: 'Nytt fundament & bardun', symbol: 'Flag', hoyde: 412 });
  assert.equal(g.geojson.features[1].properties.navn, 'Kjørerute'); assert.equal(g.geojson.features[2].geometry.type, 'MultiLineString');
  const kml = `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Statnett tiltak</name>
    <Style id="s1"><IconStyle><color>ff0000ff</color></IconStyle></Style><StyleMap id="m1"><Pair><key>normal</key><styleUrl>#s1</styleUrl></Pair></StyleMap>
    <Folder><name>Master</name><Placemark><name>M1</name><styleUrl>#m1</styleUrl><ExtendedData><Data name="Eier"><value>Statnett</value></Data></ExtendedData><Point><coordinates>10.56,60.35,0</coordinates></Point></Placemark>
    <Placemark><name><![CDATA[Ryddebelte]]></name><description><![CDATA[<b>40 m</b> bredde]]></description><Polygon><outerBoundaryIs><LinearRing><coordinates>10.5,60.3 10.6,60.3 10.6,60.4</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>
    <Placemark><MultiGeometry><Point><coordinates>10.1,60.1</coordinates></Point><LineString><coordinates>10.1,60.1 10.2,60.2</coordinates></LineString></MultiGeometry></Placemark></Folder></Document></kml>`;
  const k = await EL.lesEgenFil('tiltak.kml', new TextEncoder().encode(kml));
  assert.equal(k.navn, 'Statnett tiltak'); assert.deepEqual(k.antall, { punkt: 2, linjer: 1, flater: 1 });
  assert.deepEqual(k.geojson.features[0].properties, { navn: 'M1', data: { Eier: 'Statnett' }, farge: '#ff0000' });
  assert.equal(k.geojson.features[1].properties.beskrivelse, '40 m bredde');
  const ring = k.geojson.features[1].geometry.coordinates[0]; assert.deepEqual(ring[0], ring[ring.length - 1], 'ringen lukkes');
  // KMZ: ZIP med et bilde først og doc.kml (deflate) etterpå
  const zip = (filer) => {
    const lok = []; const sentral = []; let off = 0;
    for (const [navn, data, komp] of filer) {
      const n = Buffer.from(navn); const d = komp ? zlib.deflateRawSync(data) : Buffer.from(data);
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(komp ? 8 : 0, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
      const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(komp ? 8 : 0, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
      lok.push(h, n, d); sentral.push(c, n); off += 30 + n.length + d.length;
    }
    const cd = Buffer.concat(sentral); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(filer.length, 8); e.writeUInt16LE(filer.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
    return new Uint8Array(Buffer.concat([...lok, cd, e]));
  };
  const kmz = await EL.lesEgenFil('tiltak.kmz', zip([['files/ikon.png', Buffer.alloc(50, 1), false], ['doc.kml', Buffer.from(kml), true]]), { inflate: (d) => zlib.inflateRawSync(d) });
  assert.deepEqual(kmz.antall, k.antall);
  await assert.rejects(EL.lesEgenFil('x.kmz', zip([['a.txt', Buffer.from('hei'), false]])), /Fant ingen KML/);
  await assert.rejects(EL.lesEgenFil('tom.gpx', new TextEncoder().encode('<gpx></gpx>')), /Fant ingen/);
  await assert.rejects(EL.lesEgenFil('utm.geojson', new TextEncoder().encode(JSON.stringify({ type: 'Point', coordinates: [600000, 6700000] }))), /WGS84/);
  const gj = await EL.lesEgenFil('poster.geojson', new TextEncoder().encode(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [10, 60] }, properties: { name: 'Post 1', nr: 1 } }] })));
  assert.equal(gj.geojson.features[0].properties.navn, 'Post 1'); assert.equal(gj.geojson.features[0].properties.data.nr, '1');
  const l1 = EL.nyttLag(g, { id: 'lag1', filnavn: 'master.gpx' }); const l2 = EL.nyttLag(k, { id: 'lag2', brukte: [l1.farge] });
  assert.equal(l1.navn, 'Mastefester'); assert.notEqual(l1.farge, l2.farge); assert.equal(l1.synlig, true);
  assert.match(EL.popupHtml(w.properties, l1), /Mast 17[\s\S]*412 moh/); assert.doesNotMatch(EL.popupHtml({ navn: '<script>' }), /<script>/);
  assert.equal(EL.antallTekst(k.antall), '2 punkt, 1 linje, 1 flate');
  assert.ok(EL.ER_EGET_LAG.test('A.KMZ') && !EL.ER_EGET_LAG.test('plan.sos'));
});

test('Versjonslogg: følger versjonsnummeret, er sortert, «nytt siden sist» og CHANGELOG.md er oppdatert', () => {
  assert.equal(LOGG.ENDRINGER[0].versjon, VERSJON, 'første oppføring er gjeldende versjon');
  for (let i = 1; i < LOGG.ENDRINGER.length; i++) { const a = LOGG.ENDRINGER[i - 1]; const b = LOGG.ENDRINGER[i]; assert.ok(LOGG.nyere(a.versjon, b.versjon), `${a.versjon} før ${b.versjon}`); assert.ok(a.dato >= b.dato, `dato ${a.dato} ≥ ${b.dato}`); }
  for (const e of LOGG.ENDRINGER) { assert.ok(LOGG.TYPE[e.type], e.versjon); assert.match(e.dato, /^\d{4}-\d{2}-\d{2}$/); assert.ok(e.tittel && e.tekst); }
  assert.ok(LOGG.nyere('1.10.0', '1.9.0')); assert.ok(!LOGG.nyere('1.9.0', '1.10.0')); assert.ok(!LOGG.nyere('1.5.0', '1.5.0'));
  assert.deepEqual(LOGG.sidenSist('1.56.0').map((e) => e.versjon).slice(-1), ['1.57.0']); assert.deepEqual(LOGG.sidenSist(null), []); assert.deepEqual(LOGG.sidenSist(VERSJON), []);
  const h = LOGG.html({ nye: new Set([VERSJON]), antall: 2 }); assert.equal((h.match(/<li/g) || []).length, 2); assert.match(h, /ny-for-deg/); assert.match(h, /nytt siden sist/);
  assert.equal(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), LOGG.markdown(), 'CHANGELOG.md lages fra js/endringslogg.js');
  assert.equal(UTGITT_APP, LOGG.ENDRINGER[0].dato, 'UTGITT i versjon.js følger loggen');
});

await Promise.all(venter);
console.log(`\n${ok} tester bestått`);

test('Språk: engelsk oversettelse med tall, segmenter, mønstre og setninger', async () => {
  const { lagOversetter, normaliser } = await import('../js/sprak.js');
  const { ORD } = await import('../js/sprak-en.js');
  assert.equal(normaliser('Alder 95 år, 1 200 m³').k, 'Alder {0} år, {1} m³');
  const mangler = new Set();
  const o = lagOversetter({ 'Areal {0} daa': 'Area {0} daa', 'Bestand': 'Stands', 'Åpnet *.': 'Opened *.', 'Hei.': 'Hi.', 'Ha det.': 'Bye.' }, { mangler });
  assert.equal(o.oversett('Areal 12,5 daa'), 'Area 12,5 daa');
  assert.equal(o.oversett('🌲 Bestand'), '🌲 Stands');
  assert.equal(o.oversett('Bestand · Areal 3 daa'), 'Stands · Area 3 daa');
  assert.equal(o.oversett('Åpnet Bestand.'), 'Opened Stands.');
  assert.equal(o.oversett('Hei. Ha det.'), 'Hi. Bye.');
  const o2 = lagOversetter({ 'for lite plass ({0} m²)': 'too little space ({0} m²)' });
  assert.equal(o2.oversett('Fjøset: for lite plass (12 m²)'), 'Fjøset: too little space (12 m²)', 'avsluttende parentes i siste ledd');
  assert.equal(o.oversett('Ukjent tekst'), 'Ukjent tekst');
  assert.ok(mangler.has('Ukjent tekst'));
  // Ordboka: gyldige nøkler, ingen tomme oversettelser og like mange plassholdere.
  const ant = (s) => (s.match(/\{\d+\}/g) || []).length;
  for (const [nb, en] of Object.entries(ORD)) { assert.ok(en && typeof en === 'string', nb); assert.equal(ant(nb), ant(en), `plassholdere: ${nb}`); }
  assert.ok(Object.keys(ORD).length > 3000);
});

test('Husdyr: gjødsel, lager, spredeareal, fôrbalanse og fordeling', async () => {
  const H = await import('../js/husdyr.js'); const SP = await import('../js/skifteplan.js');
  const sk = (id, areal, kultur) => ({ id, nr: id, areal, vekster: { 2027: { kultur } }, jordprove: {}, gjodsling: [] });
  const S = { skifteplan: { aar: 2027, region: 'innland', skifter: [sk('a', 300, 'engNorm2'), sk('b', 80, 'beite'), sk('c', 100, 'bygg')], dyrehold: { dyr: [{ id: 'k', slag: 'melkeku', antall: 30 }, { id: 'h', slag: 'verpehone', antall: 500 }], lager: 300 } } };
  const g = H.husdyrgjodsel(S, 2027);
  assert.equal(g.rader[0].P, 450, 'normtall 15 kg P per melkeku (vedlegg 1)'); assert.equal(g.rader[0].tonn, 900); assert.equal(Math.round(g.rader[0].tonnLager), 675);
  assert.equal(g.areal, 480); assert.equal(g.grense, 3.5, '2027: overgangsgrense'); assert.equal(g.grenseFra, 2.8); assert.ok(Math.abs(g.arealBehovFra - g.P / 2.8) < 1e-9);
  const funn = H.kontrollerHusdyr(S, 2027);
  assert.ok(funn.some((f) => f.nivaa === 'avvik' && /gjødsellager/.test(f.tittel)), 'for lite lager');
  assert.ok(funn.some((f) => /Gjødseljournal/.test(f.tittel)));
  // Egne tall overstyrer standard
  S.skifteplan.dyrehold.dyr[0].P = 10; assert.equal(H.husdyrgjodsel(S, 2027).rader[0].P, 300); delete S.skifteplan.dyrehold.dyr[0].P;
  // Fôrbalanse: eng 300 daa × 500 FEm × 0,85
  const f = H.forbalanse(S, 2027);
  assert.equal(f.prod.vinter, 127500); assert.equal(f.behov.vinter, 30 * 3500 * 9 / 12); assert.equal(f.prod.korn, 50000);
  assert.ok(f.balanse.grovfor > 0 || f.ekstraEngDaa > 0);
  // Fordeling: bare skifter med vekst og ikke beite, innenfor fosforbehovet
  const ford = H.fordelHusdyrgjodsel(S, 2027, { gjodselbehov: SP.gjodselbehov });
  assert.ok(ford.length && ford.every((x) => x.skifteId !== 'b'));
  for (const x of ford) S.skifteplan.skifter.find((s) => s.id === x.skifteId).gjodsling.push({ ...x.gjodsling, id: Math.random() });
  for (const s of S.skifteplan.skifter.filter((x) => x.id !== 'b')) assert.ok(SP.sumGjodsling(s, 2027).P <= SP.gjodselbehov(s, 2027).P + 0.3, `P innenfor behov på ${s.id}`);
  assert.ok(ford.some((x) => x.gjodsling.produkt === 'fjorfe'));
  assert.ok(H.husdyrgjodsel(S, 2027).planTonn > 0);
  // Uten dyr: ingen funn
  assert.deepEqual(H.kontrollerHusdyr({ skifteplan: { skifter: [] } }, 2027), []);
});

test('KSL: husdyrkapitlene og automatisk valg ut fra dyreholdet', async () => {
  for (const nr of [30, 31, 32, 35, 40, 50, 51, 52, 53, 54, 70]) { const k = KSL.KSL_KAPITLER.find((x) => x.nr === nr); assert.ok(k && k.sporsmal.length && k.versjon, `kapittel ${nr}`); for (const q of k.sporsmal) assert.ok(q.tekst.length > 15, q.nr); }
  assert.ok(KSL.sporsmal('31.1.1').dok);
  const S = { skifteplan: { skifter: [], dyrehold: { dyr: [{ slag: 'melkeku', antall: 20 }, { slag: 'verpehone', antall: 300 }, { slag: 'alpakka', antall: 0 }] } } };
  assert.deepEqual(KSL.sikreKsl(S).kapitler, [1, 10, 30, 31, 35, 50, 51]);
  S.ksl.fravalgt = [35]; S.ksl.kapitler = S.ksl.kapitler.filter((x) => x !== 35); S.skifteplan.dyrehold.dyr.push({ slag: 'slaktegris', antall: 100 });
  assert.deepEqual(KSL.sikreKsl(S).kapitler, [1, 10, 30, 31, 40, 50, 51], 'fravalgte kapitler kommer ikke tilbake');
});

test('Husdyr: beiteplan med beitetrykk, utnyttelse og dekning', async () => {
  const H = await import('../js/husdyr.js');
  const S = { skifteplan: { aar: 2027, skifter: [{ id: 'b', nr: '7', areal: 40, vekster: { 2027: { kultur: 'beite' } } }, { id: 'e', nr: '2', areal: 100, vekster: { 2027: { kultur: 'engNorm2' } } }],
    dyrehold: { dyr: [{ id: 's', slag: 'sau', antall: 60 }, { id: 'h', slag: 'verpehone', antall: 100 }], beiting: [
      { id: '1', skifteId: 'b', dyrId: 's', fra: '2027-05-15', til: '2027-06-20' }, { id: '2', skifteId: null, navn: 'Fjellet', dyrId: 's', fra: '2027-06-21', til: '2027-09-05' }, { id: '3', skifteId: 'e', dyrId: 's', antall: 200, fra: '2027-09-06', til: '2027-10-10' }] } } };
  const b = H.beiteplan(S, 2027);
  assert.equal(b.perioder[0].dager, 37); assert.equal(b.perioder[1].kapasitet, null, 'utmark har ingen kapasitet');
  assert.ok(Math.abs(b.perioder[0].behov - 60 * 450 / 365 * 37) < 1e-6);
  assert.ok(Math.abs(H.beitekapasitet(S.skifteplan.skifter[0], 2027) - 300 * 40 * 0.75) < 1e-6);
  assert.equal(b.dekning.length, 1, 'høner på 12 mnd inne har ingen beitesesong');
  const f = H.kontrollerBeite(S, 2027);
  assert.ok(f.some((x) => /Skifte 2: for høyt beitetrykk 6\.9\.–10\.10\./.test(x.tittel)), 'overbeitet høstbeite');
  S.skifteplan.dyrehold.beiting.push({ id: '4', skifteId: 'b', dyrId: null, fra: '2027-07-01', til: '2027-06-01' });
  assert.equal(H.kontrollerBeite(S, 2027).filter((x) => /mangler/.test(x.tittel)).length, 2);
});

test('Husdyr: plass i dyrerom og produksjonstilskudd (satser 2025)', async () => {
  const H = await import('../js/husdyr.js');
  assert.equal(H.trinnvis(30, H.PT.husdyr.melkeku), 14 * 8933 + 16 * 7211);
  assert.equal(H.trinnvis(30, H.PT.smaaMelk), 23 * 3590 - 7 * 2949);
  assert.equal(H.ptRegion('1119'), 'jaeren'); assert.equal(H.ptRegion('1804'), 'nord'); assert.equal(H.ptRegion('3401'), 'ovrig');
  const kl = H.plassFor({ slag: 'slaktekylling', antall: 70000 });
  assert.equal(kl.samtidig, 10000); assert.ok(Math.abs(kl.m2 - 1.9 / 36) < 1e-9); assert.equal(kl.kilde, 'forskrift');
  assert.ok(Math.abs(H.plassFor({ slag: 'verpehone', antall: 900 }).areal - 100) < 1e-9, '9 høner per m²');
  const S = { eiendom: { kommunenr: '3401' }, skifteplan: { aar: 2026, skifter: [{ id: 'a', areal: 300, vekster: { 2026: { kultur: 'engNorm2' } } }, { id: 'c', areal: 100, vekster: { 2026: { kultur: 'bygg' } } }],
    dyrehold: { dyr: [{ id: 'k', slag: 'melkeku', antall: 30 }, { id: 's', slag: 'sau', antall: 80 }], beiting: [{ id: 1, skifteId: null, dyrId: 's', fra: '2026-06-20', til: '2026-09-05' }],
      rom: [{ id: 'r', navn: 'Fjøset', areal: 180, type: 'basfjos', dyr: ['k'] }], tilskudd: { sone: '5A' } } } };
  const d = H.dyrerom(S); assert.equal(d.rom[0].trengs, 210); assert.equal(d.rom[0].ledig, -5);
  const f = H.kontrollerRom(S); assert.ok(f.some((x) => /for lite plass/.test(x.tittel))); assert.ok(f.some((x) => /båsfjøs/.test(x.tittel)));
  const t = H.produksjonstilskudd(S, 2026); const b = (navn) => t.poster.find((p) => p.navn.startsWith(navn))?.belop;
  assert.equal(b('Melkeku'), 14 * 8933 + 16 * 7211); assert.equal(b('Sau'), 75 * 2105 + 5 * 1565);
  assert.equal(b('Driftstilskudd til melkeproduksjon (kumelk)'), 344300, 'sone 5A = sone 5');
  assert.equal(b('Arealtilskudd grovfôr'), 300 * 390); assert.equal(b('Kulturlandskapstilskudd'), 400 * 300);
  assert.equal(b('Utmarksbeitetilskudd, sau'), 80 * 581);
  assert.equal(t.avlosning, 139100, 'avløsertilskudd er begrenset til maks');
  assert.equal(t.sum, t.poster.reduce((s, p) => s + p.belop, 0));
});

test('Kildesjekk: Lovdata-metadata, opphevet og vurdering av endringer', async () => {
  const K = await import('../verktoy/kildesjekk.mjs');
  const side = (ekstra = '') => `<title>Forskrift om hold av storfe - Lovdata</title><table><tr><td>Ikrafttredelse</td><td>22.04.2004</td></tr><tr><td>Sist endret</td><td>FOR-2024-09-02-2054</td></tr></table><p>Hjemmel: Fastsatt av LMD.${ekstra}</p><p>§ 30. (Opphevet)</p>`;
  const m = K.lovdataMeta(side());
  assert.equal(m.tittel, 'Forskrift om hold av storfe'); assert.equal(m.sistEndret, 'FOR-2024-09-02-2054'); assert.equal(m.opphevet, false, '«§ 30. (Opphevet)» er ikke hele forskriften');
  assert.equal(K.lovdataMeta(side(' Opphevet ved forskrift 21 okt 2024 nr. 2533 (i kraft 1 nov 2024).')).opphevet, true);
  const kode = { ksl: { 1: '2026.8' }, pefc: 'PEFC N 02:2022', ptAar: 2025, pris: { G: 620, F: 570, L: 430 }, drift: { G: 180, F: 185, L: 200 } };
  const lov = (sist) => ({ id: 'lov:x', gruppe: 'Lover og forskrifter', navn: 'Gjødselforskriften', url: 'u', lovdata: true, ok: true, sistEndret: sist, opphevet: false, fingeravtrykk: sist });
  const forrige = { kilder: { 'lov:x': lov('FOR-2025-01-01-1') }, kode };
  const naa = { tid: '2026-11-21T00:00:00Z', kode, kilder: {
    'lov:x': lov('FOR-2026-10-06-2005'),
    'ksl:1': { id: 'ksl:1', gruppe: 'Standarder', navn: 'KSL kapittel 1', ok: true, versjon: '2026.9d', iKoden: '2026.8', fingeravtrykk: 'a' },
    'ldir:pt-oversikt': { id: 'ldir:pt-oversikt', gruppe: 'Satser og tilskudd', navn: 'PT', ok: true, utdrag: ['/nb/x/produksjonstilskudd-og-avlosertilskudd--endelige-satser-2026'], fingeravtrykk: 'b' },
    'pris:tommer': { id: 'pris:tommer', gruppe: 'Priser og kostnader', navn: 'Tømmerpris', ok: true, aar: 2025, ssbPris: 847, appSnitt: 603, avvik: 0.4, forslag: { G: 871, F: 801, L: 604 }, fingeravtrykk: 'c' },
  } };
  const funn = K.vurder(naa, forrige);
  assert.ok(funn.some((f) => /FOR-2025-01-01-1 → FOR-2026-10-06-2005/.test(f.tekst)), 'endret forskrift');
  assert.ok(funn.some((f) => /Ny versjon 2026\.9d/.test(f.tekst)), 'ny KSL-versjon');
  assert.ok(funn.some((f) => /satser for 2026/.test(f.tekst)), 'nye PT-satser');
  assert.ok(funn.some((f) => /847 kr\/m³/.test(f.tekst)), 'tømmerpris');
  assert.ok(funn.every((f) => f.nivaa === 'viktig'));
  assert.ok(K.rapport(naa, funn).includes('## Må sjekkes for hånd'));
});

test('Driftsområder: skjulte faner, forslag og minst ett område', async () => {
  const D = await import('../js/driftsomrader.js');
  const S = { bestand: [], skifteplan: { skifter: [{ areal: 40 }], dyrehold: { dyr: [{ slag: 'sau', antall: 30 }] } } };
  assert.deepEqual(D.drift(S), { skog: true, jord: true, husdyr: true }, 'alt på som standard');
  assert.equal(D.harValgt(S), false);
  assert.deepEqual(D.forslag(S), { skog: false, jord: true, husdyr: true });
  D.settDrift(S, { skog: false, jord: false, husdyr: true });
  const sk = D.skjulte(S);
  assert.ok(sk.faner.has('bestand') && sk.faner.has('pefc') && !sk.faner.has('skifteplan') && !sk.faner.has('ksl'));
  assert.ok(sk.underfaner.has('gjodsling') && !sk.underfaner.has('husdyr'));
  D.settDrift(S, { skog: true, jord: false, husdyr: false });
  assert.ok(D.skjulte(S).faner.has('skifteplan') && D.skjulte(S).faner.has('ksl'));
  assert.deepEqual(D.settDrift(S, {}), { skog: true, jord: false, husdyr: false, valgt: true }, 'minst ett område');
  assert.deepEqual(D.forslag({ bestand: [] }), { skog: true, jord: true, husdyr: true }, 'tom plan: alt på');
  // Menylinja: hvert område har et dashboard, og hver knapp i menylinja hører til et område eller er en fellesfane.
  assert.equal(D.omradeFor('bestand'), 'skog'); assert.equal(D.omradeFor('klima'), 'gard'); assert.equal(D.omradeFor('planer'), null);
  assert.equal(D.omradeFor('skifteplan', 'gjodsling'), 'jord'); assert.equal(D.omradeFor('skifteplan', 'husdyr-for'), 'husdyr'); assert.equal(D.omradeFor('skifteplan'), 'jord');
  assert.deepEqual(D.synligeOmrader(S), ['skog', 'gard'], 'Gården vises alltid');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const knapper = [...html.matchAll(/<button role="tab" data-fane="([^"]+)"(?: data-under="([^"]+)")?/g)].map((m) => D.faneNokkel(m[1], m[2]));
  for (const [k, m] of Object.entries(D.MENY)) {
    assert.equal(m.faner[0], m.start, `${k}: dashboardet først`);
    for (const f of m.faner) { assert.ok(knapper.includes(f), `${f} mangler i menylinja`); assert.ok(html.includes(`id="fane-${f.split(':')[0]}"`), `fane-${f}`); }
  }
  for (const k of knapper) assert.ok(D.FELLES_FANER.includes(k) || Object.values(D.MENY).some((m) => m.faner.includes(k)), `${k} hører ikke til noe område`);
  const UI = await import('../js/omrader-ui.js');
  assert.match(UI.jordHtml({ bestand: [] }, 2026), /Kom i gang med skifteplanen/);
  const jord = UI.jordHtml({ bestand: [], skifteplan: { aar: 2026, skifter: [{ id: 'a', nr: '1', areal: 50, vekster: { 2026: { kultur: 'engNorm2' } }, gjodsling: [] }] } }, 2026);
  assert.match(jord, /data-gaa="skifteplan:gjodsling"/); assert.match(jord, /50,0/);
  assert.match(UI.husdyrHtml({ bestand: [], skifteplan: { skifter: [], dyrehold: { dyr: [{ id: 'k', slag: 'sau', antall: 30 }] } } }, 2026), /tonn husdyrgjødsel/);
});

test('Skifteplan: slå sammen skifter', async () => {
  const M = await import('../js/skifteplan.js');
  const kv = (x, d = 0.001) => ({ type: 'Polygon', coordinates: [[[x, 60], [x + d, 60], [x + d, 60 + d], [x, 60 + d], [x, 60]]] });
  const plan = { skifter: [
    { id: 'a', nr: '1', navn: '', areal: 30, geometri: kv(10), vekster: { 2026: { kultur: 'bygg', avling: 400 } }, jordprove: { dato: '2019-04-01', PAL: 5 }, gjodsling: [{ id: 'g1', aar: 2026, type: 'mineral', produkt: 'f22310', mengde: 40 }], notat: 'Stein i nordkant' },
    { id: 'b', nr: '2', navn: 'Bakken', areal: 10, geometri: kv(10.002), vekster: { 2026: { kultur: 'havre', avling: 500 } }, jordprove: { dato: '2024-04-01', PAL: 9 }, gjodsling: [], drenering: { status: 'plan', plan: { grofter: [] } } },
    { id: 'c', nr: '3', areal: 5, geometri: kv(10.01), vekster: {}, gjodsling: [] }],
  sproyting: [{ skifter: ['a', 'b'] }, { skifter: ['c'] }], dyrehold: { beiting: [{ skifteId: 'b' }] }, maskindata: [{ skifter: [{ id: 'b', snitt: 1 }] }] };
  assert.equal(M.planleggSammenslaing(plan, ['a']), null, 'minst to');
  const r = M.planleggSammenslaing(plan, ['a', 'b']);
  assert.equal(r.skifte.id, 'a', 'største skifte beholder id og nummer'); assert.equal(r.skifte.nr, '1'); assert.equal(r.skifte.navn, 'Bakken');
  assert.equal(r.skifte.vekster[2026].kultur, 'bygg', 'vekst med størst areal'); assert.equal(r.skifte.jordprove.dato, '2024-04-01', 'nyeste jordprøve');
  assert.equal(r.skifte.gjodsling.length, 1); assert.equal(r.skifte.gjodsling[0].mengde, 30, '40 kg/daa på 30 av 40 daa = 30 kg/daa – samme totale mengde');
  assert.equal(r.sammenhengende, false, 'uten geometribibliotek: to flater');
  for (const t of ['ulik vekst', 'Jordprøven', 'hele det nye skiftet', 'Grøfteplanen for skifte 2']) assert.ok(r.advarsler.some((x) => x.includes(t)), t);
  assert.equal(plan.skifter.length, 3, 'planlegging endrer ikke planen');
  M.slaaSammenSkifter(plan, ['a', 'b']);
  assert.deepEqual(plan.skifter.map((s) => s.id), ['a', 'c']); assert.equal(plan.skifter[0].areal > 0, true);
  assert.deepEqual(plan.sproyting.map((x) => x.skifter), [['a'], ['c']], 'sprøytejournalen peker til det nye skiftet');
  assert.equal(plan.dyrehold.beiting[0].skifteId, 'a'); assert.equal(plan.maskindata[0].skifter[0].id, 'a');
  assert.equal(plan.skifter[0].sammenslaatt[0].skifter.length, 2, 'historikk');
  // Med geometribibliotek: to flater som grenser til hverandre blir én.
  const pc = { union: () => [[[[10, 60], [10.002, 60], [10.002, 60.001], [10, 60.001], [10, 60]]]] }; // forenklet polygon-clipping
  const p2 = { skifter: [{ id: 'x', nr: '1', areal: 10, geometri: kv(10), gjodsling: [] }, { id: 'y', nr: '2', areal: 10, geometri: kv(10.001), gjodsling: [] }] };
  assert.equal(M.planleggSammenslaing(p2, ['x', 'y'], { klipping: pc }).sammenhengende, true);
});

test('Teiger: fra eiendomsgrensen og fra teignummeret på bestandene', async () => {
  const T = await import('../js/teiger.js');
  const kv = (x, y, d = 0.01) => [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]];
  const best = (id, x, y, ekstra = {}) => ({ id, nr: id, areal: 10, geometri: { type: 'Polygon', coordinates: kv(x, y, 0.002) }, ...ekstra });
  // To atskilte teiger i grensen; den største får nr 1, bestandene knyttes til teigen de ligger i.
  const S = { eiendom: { grense: { type: 'MultiPolygon', coordinates: [kv(11, 60, 0.005), kv(11.1, 60, 0.02)] } }, bestand: [best('a', 11.001, 60.001), best('b', 11.105, 60.005), best('c', 11.11, 60.01), best('d', 11.03, 60.001)] };
  const t = T.finnTeiger(S);
  assert.deepEqual(t.map((x) => x.navn), ['Teig 1', 'Teig 2']);
  assert.deepEqual(t[0].bestand.sort(), ['b', 'c'], 'største teig');
  assert.deepEqual(t[1].bestand.sort(), ['a', 'd'], 'bestand litt utenfor grensen går til nærmeste teig');
  // Teignummer på bestandene gir navnet.
  S.bestand = S.bestand.map((b) => ({ ...b, teig: ['b', 'c'].includes(b.id) ? '7' : '3' }));
  assert.deepEqual(T.finnTeiger(S).map((x) => x.navn), ['Teig 3', 'Teig 7']);
  // Én samlet grense, men tre teignumre (også fra «2-4»): grupperes etter teignummeret.
  const U = { eiendom: { grense: { type: 'Polygon', coordinates: kv(11, 60, 0.05) } }, bestand: [best('1-1', 11.001, 60.001), best('2-4', 11.02, 60.02), best('x', 11.04, 60.04, { teig: '3' })] };
  assert.equal(T.teigEtikett(U.bestand[1]), '2');
  const tu = T.finnTeiger(U); assert.deepEqual(tu.map((x) => x.nr), ['1', '2', '3']); assert.ok(tu.every((x) => x.bbox && x.punkt));
  assert.equal(T.finnTeiger({ eiendom: {}, bestand: [best('q', 11, 60)] }).length, 0, 'én teig uten grense: ingen velger');
});

test('Klima: gårdens klimabalanse (husdyr, jord, energi, skog)', async () => {
  const K = await import('../js/klima.js'); const { lagDemo } = await import('../js/demo.js');
  const tom = K.klimabalanse({ bestand: [] }, 2026); assert.equal(tom.poster.length, 0); assert.equal(tom.netto, 0);
  const S = { bestand: [], skifteplan: { skifter: [{ id: 'a', areal: 100, vekster: { 2026: { kultur: 'engNorm2' } }, gjodsling: [{ aar: 2026, type: 'mineral', produkt: 'kas', mengde: 37 }] }], dyrehold: { dyr: [{ id: 'k', slag: 'melkeku', antall: 10, inne: 12 }] } }, klima: { medInnkjopt: false } };
  const b = K.klimabalanse(S, 2026); const p = (n) => b.poster.find((x) => x.navn === n)?.t;
  assert.ok(Math.abs(p('Metan fra fordøyelsen') - (10 * 117 * 28) / 1000) < 1e-9, 'Tier 1 × GWP');
  assert.ok(Math.abs(p('Metan fra gjødsellageret') - (10 * 21 * 28) / 1000) < 1e-9);
  assert.equal(p('Lystgass fra gjødsel på beite'), undefined, 'hele året inne');
  const nMin = 10 * 100; /* 37 kg KAS ≈ 10 kg N/daa (avrundet i gjødslingsplanen) */ const n2o = nMin * (0.01 + 0.1 * 0.01 + 0.3 * 0.0075) * 44 / 28 * 265 / 1000;
  assert.ok(Math.abs(p('Lystgass fra mineralgjødsel') - n2o) < 1e-6);
  assert.ok(Math.abs(p('Diesel i jordbruket') - (100 * 7 * 2.66) / 1000) < 1e-9, 'diesel anslått fra arealet');
  assert.equal(p('Produksjon av mineralgjødsel'), undefined, 'innkjøpt slått av');
  S.klima = { diesel: 1000, myrEng: 10 }; const b2 = K.klimabalanse(S, 2026);
  assert.ok(Math.abs(b2.poster.find((x) => x.navn === 'Diesel i jordbruket').t - 2.66) < 1e-9);
  assert.ok(b2.poster.find((x) => x.navn === 'Dyrket myr (drenert torv)').t > 2, 'myr');
  const d = lagDemo(2026); const sk = K.klimabalanse({ bestand: d.bestand, innstillinger: {} }, 2026);
  assert.ok(sk.binding > 0 && sk.netto < 0, 'skogen binder');
  assert.ok(Math.abs(sk.utslipp - sk.binding - sk.netto) < 1e-9);
  assert.ok(b.tiltak.some((x) => /melkekyr/.test(x.navn)));
});

test('Juletema i den virtuelle skogen: 20. november – 31. desember', async () => {
  const { erJul3d } = await import('../js/skog3d-jul.js');
  const d = (m, dag) => new Date(2026, m - 1, dag, 12);
  assert.equal(erJul3d(d(11, 19)), false); assert.equal(erJul3d(d(11, 20)), true); assert.equal(erJul3d(d(12, 24)), true);
  assert.equal(erJul3d(d(12, 31)), true); assert.equal(erJul3d(new Date(2027, 0, 1, 0, 1)), false, 'fjernes 1. januar'); assert.equal(erJul3d(d(7, 1)), false);
  // Nissene og reinsdyrene skal bevege seg rolig: tiden fra animasjonsløkka er i millisekunder (ristet før 2.83.1)
  const { nisseBevegelse, reinRetning } = await import('../js/skog3d-jul.js');
  for (const t0 of [1000, 123456.7, 3.6e6]) {
    const a = nisseBevegelse(t0, 1); const b = nisseBevegelse(t0 + 16.7, 1);
    assert.ok(Math.abs(a.hopp - b.hopp) < 0.005 && Math.abs(a.vugg - b.vugg) < 0.005, `nissen rister: ${JSON.stringify([a, b])}`);
    assert.ok(Math.abs(reinRetning(t0, 2) - reinRetning(t0 + 16.7, 2)) < 0.005, 'reinsdyret rister');
  }
});

test('Tilskudd: ordninger, beløp, region og frister tilpasset gården', async () => {
  const T = await import('../js/tilskudd.js'); const { lagDemo } = await import('../js/demo.js');
  assert.equal(T.region({ eiendom: { kommunenr: '3412' } }).fylke, 'Innlandet');
  assert.match(T.region({ eiendom: { kommunenr: '1103' } }).statsforvalter.url, /nn\/rogaland/);
  assert.ok(T.region({ eiendom: { kommunenr: '1804' } }).nord);
  const d = lagDemo(2026); d.bestand[0].tiltak = [{ type: 'ungskogpleie', aar: 2026, status: 'planlagt' }, { type: 'gjodsling', aar: 2027, status: 'planlagt' }];
  const S = { eiendom: { ...d.eiendom, kommunenr: '3412', kommune: 'Løten' }, bestand: d.bestand,
    skifteplan: { skifter: [{ id: 'a', areal: 100, vekster: { 2026: { kultur: 'engNorm2' } }, drenering: { status: 'plan', plan: { okonomi: { areal: 20, tilskudd: 80000 } } } }], dyrehold: { dyr: [{ id: 's', slag: 'sau', antall: 50 }] } } };
  const o = T.tilskuddsoversikt(S, 2026); const f = (id) => o.liste.find((x) => x.id === id);
  assert.equal(f('drenering').status, 'aktuell'); assert.equal(f('drenering').belop.kr, 80000);
  assert.equal(f('gjodsling-skog').status, 'aktuell'); assert.ok(f('gjodsling-skog').belop.kr > 0);
  assert.equal(f('skogkultur').belop.kr, null, 'trenger kommunens sats'); assert.equal(f('skogkultur').belop.sats, 'skogkultur');
  S.tilskudd = { satser: { skogkultur: 40 } }; assert.ok(T.tilskuddsoversikt(S, 2026).liste.find((x) => x.id === 'skogkultur').belop.kr > 0);
  assert.ok(f('produksjonstilskudd').belop.kr > 0); assert.equal(f('vindfall-amy').status, 'ikke');
  assert.equal(T.tilskuddsoversikt({ ...S, eiendom: { kommunenr: '5059', kommune: 'Orkland' } }, 2026).liste.find((x) => x.id === 'vindfall-amy').status, 'aktuell');
  assert.ok(o.sum >= 80000); assert.match(f('rmp').frist, /15\. oktober/);
  // Driftsområder: ordninger for husdyr vises ikke når husdyr er slått av
  S.drift = { skog: true, jord: true, husdyr: false, valgt: true }; assert.ok(!T.tilskuddsoversikt(S, 2026).liste.some((x) => x.id === 'beitelag'));
  const fr = T.kommendeFrister(o, new Date(2026, 10, 25)); assert.equal(fr[0].tekst.startsWith('Skogkultur'), true); assert.ok(fr.every((x) => x.dager >= 0));
  for (const ord of T.ORDNINGER) assert.match(ord.url, /^https:\/\//, ord.id);
});

test('Ny plan: data fra tidligere år skrives fram til i år, med merknad og sammendrag', async () => {
  const M = await import('../js/model.js'); const I = await import('../js/importers.js');
  assert.equal(M.tolkAar('2015-06-01', 2026), 2015); assert.equal(M.tolkAar(20180901, 2026), 2018); assert.equal(M.tolkAar('2031', 2026), null); assert.equal(M.tolkAar('', 2026), null);
  // CSV fra en plan taksert 2016: alder og volum skrives fram ti år.
  const r = I.lesCsv('BESTANDNR;TRESLAG;BONITET;ALDER;VOLUM_DAA;AREAL;REGAAR\n1;G;17;50;20;10;2016\n2;F;11;80;12;5;2016\n3;G;14;40;15;8;', 2026);
  assert.equal(r.bestand[0].takstAar, 2016); assert.equal(r.bestand[2].takstAar, 2026, 'uten takstår regnes dataene som årets');
  const f = M.framskrivListe(r.bestand, 2026, { kilde: 'importert fil' });
  assert.deepEqual([f.antall, f.fra, f.til, f.aar], [2, 2016, 2016, 2026]);
  assert.equal(r.bestand[0].alder, 60); assert.ok(r.bestand[0].volumDaa > 20); assert.equal(r.bestand[0].takstAar, 2026);
  assert.match(r.bestand[0].merknad, /skrevet fram 10 år fra 2016 til 2026/); assert.equal(r.bestand[0].ekstra.DATAAAR, 2016);
  assert.equal(r.bestand[2].alder, 40, 'årets data endres ikke');
  assert.match(M.framskrivTekst(f), /2 bestand gjaldt 2016 og er skrevet fram 10 år til 2026/);
  // Ingen dobbel framskriving: andre runde gjør ingenting, og internt dataår (DATAAAR) leses ikke som takstår.
  assert.equal(M.framskrivListe(r.bestand, 2026).antall, 0);
  const igjen = M.normaliserBestand({ BESTANDNR: '1', ALDER: 60, VOLUM_DAA: 30, TAKSTAAR: 2026, DATAAAR: 2016, PLAN_REGISTRERT: 2012 }, null, 10, 2026);
  assert.equal(igjen.takstAar, 2026);
});

test('Prøveflater: 400 m² fra hogstmaskindata, sammendrag mot planen og kalibrering som kan angres', async () => {
  const P = await import('../js/proveflater.js'); const H = await import('../js/hpr-sr16.js'); const { lagDemo } = await import('../js/demo.js');
  assert.ok(Math.abs(Math.PI * P.RADIUS ** 2 - 400) < 0.01, 'radius gir 400 m²');
  // Høyde fra stokkene: 3 × 5 m + rest fra toppdiameter 80 mm (8 m) + stubbe
  assert.ok(Math.abs(P.hoydeFraStokker({ stokker: [{ lengde: 500, topp: 250 }, { lengde: 500, topp: 160 }, { lengde: 500, topp: 80 }] }) - 23.15) < 0.01);
  // En flate med to kjente stammer: grunnflate, dg, volum per ha.
  const v = P.flateVerdier([{ dbh: 300, fub: 0.6, treslag: 'G' }, { dbh: 200, fub: 0.3, treslag: 'F' }]);
  assert.equal(v.nHa, 50); assert.equal(v.vHa, 22.5); assert.equal(v.gHa, 2.6); assert.equal(v.dg, 26.9); assert.deepEqual(v.andel, { G: 69, F: 31, L: 0 });
  // Simulert flatehogst i et bestand: flatene ligger i bestandet, og alle stammer i hver flate ligger innenfor radius.
  const S = lagDemo(2026); const b = S.bestand.find((x) => x.geometri && x.areal > 30); const st = H.simulerTynning(b, { uttak: 1 });
  const r = P.lagProveflater(st, { S }); assert.ok(r.flater.length >= 5, `nok flater (${r.flater.length})`);
  assert.ok(r.flater.every((f) => f.bestandId === b.id && f.stammer >= P.MIN_STAMMER));
  assert.deepEqual(P.lagProveflater(st, { S }).flater.map((f) => f.id + f.e + f.n), r.flater.map((f) => f.id + f.e + f.n), 'samme flater ved ny innlesing');
  const sm = P.sammendrag(r, S); assert.equal(sm.bestand.length, 1); assert.equal(sm.bestand[0].flater, r.flater.length); assert.ok(sm.bestand[0].vSf > 0);
  assert.ok(P.csv(r).split('\n').length === r.flater.length + 1); assert.equal(P.geojson(r).features[0].geometry.coordinates[0].length, 33);
  // Kalibrering: syntetisk sammendrag med 10 % mer volum enn planen i 2 bestand gir faktor 1,1 og justerer et hogstmodent granbestand.
  const syn = { bestand: [{ bestandId: 'x1', flater: 4, planVDaa: 30, vDaa: 33, treslag: 'G' }, { bestandId: 'x2', flater: 4, planVDaa: 20, vDaa: 22, treslag: 'G' }] };
  const kal = P.kalibrering(syn); assert.equal(kal.faktor, 1.1); assert.equal(P.kalibrering(syn, { tynning: true }), null);
  const S2 = { bestand: [{ id: 'a', treslag: 'G', alder: 80, volumDaa: 25, merknad: '' }, { id: 'b', treslag: 'F', alder: 80, volumDaa: 25 }, { id: 'c', treslag: 'G', alder: 20, volumDaa: 5 }, { id: 'x1', treslag: 'G', alder: 90, volumDaa: 30 }] };
  assert.equal(P.brukKalibrering(S2, syn, kal, { dato: '2026-11-25' }), 1); assert.equal(S2.bestand[0].volumDaa, 27.5); assert.match(S2.bestand[0].merknad, /kalibrert/);
  assert.equal(P.brukKalibrering(S2, syn, kal), 0, 'ikke kalibrert to ganger');
  assert.equal(P.angreKalibrering(S2), 1); assert.equal(S2.bestand[0].volumDaa, 25); assert.equal(S2.bestand[0].merknad, ''); assert.ok(!S2.bestand[0].ekstra.KALIBRERT);
  assert.equal(P.brukKalibrering(S2, syn, { ...kal, faktor: 1.6 }), 0, 'store avvik justeres ikke');
});

test('Tømmertransport: rute kontrolleres mot bruksklasse, høyde og forbud – uten henger og hengerplass der det trengs', async () => {
  const T = await import('../js/transport.js');
  // Polyline (Google-format, 6 desimaler): to punkter
  assert.deepEqual(T.dekodPolyline('_izlhA~rlgdF_{geC~ywl@'), [[-120.2, 38.5], [-120.95, 40.7]]);
  assert.deepEqual(T.wktLinjer('LINESTRING Z (60.1 10.1 5, 60.2 10.2 6)'), [[[10.1, 60.1], [10.2, 60.2]]]);
  // Bruksklasse: vanlig, spesiell, vinter og tele
  const o = (eg, vegref = 'FV1 S1D1 m0-100') => ({ id: Math.random(), egenskaper: Object.entries(eg).map(([navn, verdi]) => ({ navn, verdi })), lokasjon: { vegsystemreferanser: [{ kortform: vegref }] } });
  assert.deepEqual([T.tolkBruksklasse(o({ Bruksklasse: 'BkT8 - 40 tonn', 'Maks vogntoglengde': '15,00' })).vekt, T.tolkBruksklasse(o({ Bruksklasse: 'BkT8 - 40 tonn', 'Maks vogntoglengde': '15,00' })).lengde], [40, 15]);
  assert.equal(T.tolkBruksklasse(o({ Bruksklasse: 'Spesiell begrensning', 'Spesiell begrensning, totalvekt': 24, 'Maks vogntoglengde': '12,40' })).vekt, 24);
  const vint = T.tolkBruksklasse(o({ Bruksklasse: 'Bk10 - 60 tonn', 'Bruksklasse vinter': 'Bk10 - 50 tonn', 'Vinterbruksklasse fra dato': '2026-11-01', 'Vinterbruksklasse til dato': '2027-03-31', 'Telerestriksjon fra dato': '2026-11-20', 'Telerestriksjon til dato': '2026-12-01', 'Aksellast teleløsning': '6 tonn' }), '2026-11-26');
  assert.equal(vint.vekt, 50); assert.ok(vint.vinter); assert.equal(vint.tele.aksellast, 6);
  assert.equal(T.tolkRegulering(o({ Trafikkreguleringer: 'Forbudt for lastebil og trekkbil' })).forbud, true);
  assert.equal(T.tolkRegulering(o({ Trafikkreguleringer: 'Forbudt for lastebil og trekkbil m unntak' })).forbud, false);
  // Rute rett nordover 10 km. De første 2 km: kommunal vei BkT8 – 40 t, 15 m. Resten: Bk10 – 60 t, 24 m.
  const lon = 10.5; const lat0 = 60; const dl = 10000 / 111195; const linje = Array.from({ length: 101 }, (_, i) => [lon, lat0 + (dl * i) / 100]);
  const del = (fra, til) => [[lon, lat0 + dl * fra], [lon, lat0 + dl * til]];
  const bk = [{ ...T.tolkBruksklasse(o({ Bruksklasse: 'BkT8 - 40 tonn', 'Maks vogntoglengde': '15,00' }, 'KV10 S1D1 m0-2000')), linjer: [del(0, 0.2)] }, { ...T.tolkBruksklasse(o({ Bruksklasse: 'Bk10 - 60 tonn', 'Maks vogntoglengde': '24,00' }, 'FV20 S1D1 m0-8000')), linjer: [del(0.2, 1)] }];
  // Kryssende vei med lav bru (øst–vest) ved 5 km: skal ikke regnes som begrensning for ruten.
  const kryss = [[lon - 0.01, lat0 + dl * 0.5], [lon + 0.01, lat0 + dl * 0.5]];
  bk.push({ ...T.tolkBruksklasse(o({ Bruksklasse: 'Bk6 - 28 tonn', 'Maks vogntoglengde': '12,40' }, 'KV99 S1D1 m0-10')), linjer: [kryss] });
  const hoyde = [{ ...T.tolkHoyde(o({ 'Skilta høyde': 3.4 }, 'KV99 S1D1 m5')), linjer: [[[lon, lat0 + dl * 0.5]]] }];
  const data = { bruksklasse: bk, hoyde, regulering: [], planVeier: [] };
  const full = T.analyser(linje, data, T.KJORETOY.vogntog24); const bil = T.analyser(linje, data, T.KJORETOY.bil);
  assert.ok(!full.ok); assert.ok(Math.abs(full.ikkeM - 2000) < 120, `ca. 2 km ikke tillatt (${full.ikkeM})`); assert.equal(full.hindre.length, 0, 'lav bru på kryssende vei teller ikke');
  assert.ok(bil.ok, 'tømmerbil uten henger kan kjøre hele ruten');
  const an = T.anbefaling(full, bil, T.KJORETOY.vogntog24);
  assert.equal(an.niva, 'uten-henger-start'); assert.ok(Math.abs(an.hengerplass.m - 2050) < 100, 'hengerplass rett etter begrensningen');
  // Lastebilforbud midt på ruten: ikke tillatt selv uten henger → omkjøring
  const reg = [{ ...T.tolkRegulering(o({ Trafikkreguleringer: 'Forbudt for lastebil og trekkbil' }, 'FV20 S1D1 m5000')), linjer: [del(0.6, 0.62)] }];
  const d2 = { ...data, regulering: reg };
  assert.equal(T.anbefaling(T.analyser(linje, d2, T.KJORETOY.vogntog24), T.analyser(linje, d2, T.KJORETOY.bil), T.KJORETOY.vogntog24).niva, 'omkjoring');
  assert.ok(T.unngaaPolygoner(T.analyser(linje, d2, T.KJORETOY.vogntog24)).length >= 2);
  // Skogsbilvei i planen, klasse 4: bare uten henger. Ingen data: ukjent.
  const pv = { bruksklasse: [], hoyde: [], regulering: [], planVeier: [{ klasse: 4, navn: 'Lia skogsbilvei', linjer: [del(0, 1)] }] };
  assert.ok(T.analyser(linje, pv, T.KJORETOY.vogntog24).ikkeM > 9000); assert.ok(T.analyser(linje, pv, T.KJORETOY.bil).ok);
  assert.ok(T.analyser(linje, { bruksklasse: [], hoyde: [], regulering: [], planVeier: [] }, T.KJORETOY.bil).ukjentM > 9000);
  assert.deepEqual(T.lass(420, T.KJORETOY.vogntog24, 50000), { lass: 10, km: 1000 });
  assert.ok(T.TERMINALER.lierstranda.merk.includes('2027'));
});

test('Feltoppdrag: skogeier sender oppdrag til entreprenør i nettverket, entreprenøren rapporterer, rapporten tas inn i planen', async () => {
  const { lagFeltoppdrag, rensRapport } = await import('../feltoppdrag.js'); const FO = await import('../js/feltoppdrag.js'); const OP = await import('../js/oppdrag.js'); const { lagDemo } = await import('../js/demo.js');
  const S = lagDemo(2026); S.planId = 'p1'; let n = 0; const nyId = (p) => `${p}${++n}`;
  const b1 = S.bestand[0]; const b2 = S.bestand[1]; const t1 = { id: 't1', type: 'planting', aar: 2026 }; const t2 = { id: 't2', type: 'planting', aar: 2026 }; b1.tiltak = [t1]; b2.tiltak = [t2];
  const { oppdrag: [o] } = OP.lagOppdrag(S, [{ bestand: b1, tiltak: t1 }, { bestand: b2, tiltak: t2 }], { nyId, iAar: 2026 });
  const varsler = []; let tid = 1e12;
  const fo = lagFeltoppdrag({ naa: () => tid, koblet: (a, b) => [a, b].sort().join() === ['ent@x.no', 'ola@x.no'].join(), erEntreprenor: (u) => u === 'ent@x.no' || u === 'annen@x.no', varsle: (f, t2_, h) => varsler.push(h) });
  assert.equal(fo.send('ola@x.no', { utforer: 'annen@x.no', oppdrag: o, plan: S, planId: 'p1' }).status, 403, 'må være koblet i nettverket');
  assert.equal(fo.send('ola@x.no', { utforer: 'ent@x.no', oppdrag: { ...o, type: 'vei' }, plan: S, planId: 'p1' }).status, 400, 'vei støttes ikke ennå');
  const s = fo.send('ola@x.no', { utforer: 'ent@x.no', oppdrag: o, plan: S, planId: 'p1' }); assert.equal(s.status, 'sendt'); assert.deepEqual(varsler, ['ny']);
  assert.equal(fo.send('ola@x.no', { utforer: 'ent@x.no', oppdrag: o, plan: S, planId: 'p1' }).ny, false, 'samme oppdrag sendt på nytt oppdaterer');
  assert.equal(fo.liste('ent@x.no').length, 1); assert.equal(fo.hent('fremmed@x.no', s.id).status, 404, 'andre har ikke tilgang');
  const d = fo.hent('ent@x.no', s.id); assert.equal(d.status, 'mottatt'); assert.equal(d.plan.bestand.length, S.bestand.length, 'entreprenøren får hele planen');
  // Entreprenøren registrerer framdrift, miljøsjekk og avvik
  let r = FO.nyRapport(d.plan, d.oppdrag); assert.ok(FO.mangler(d.plan, d.oppdrag, r).length >= 2);
  r.linjer.t1 = { status: 'ferdig', start: '2026-11-20', ferdig: '2026-11-21', areal: 12.5, mengde: 2600, merknad: '' };
  r.linjer.t2 = { status: 'pagar', start: '2026-11-21', ferdig: '', areal: null, mengde: null, merknad: '' };
  for (const p of FO.miljoPunkter(d.oppdrag, r)) r.miljo[p.id] = { svar: 'ok' };
  r.avvik.push({ id: 'a1', type: 'kjoreskade', beskrivelse: 'Spor ved bekken, utbedret', tid: '2026-11-21T10:00', pos: [11.36, 60.88], bestandId: b1.id, utbedret: true, bilder: ['data:image/jpeg;base64,AAAA', 'javascript:alert(1)'] });
  assert.equal(FO.mangler(d.plan, d.oppdrag, r).length, 1, 'ett bestand gjenstår');
  let x = fo.rapport('ent@x.no', s.id, { rapport: r, grunnVersjon: 0 }); assert.equal(x.status, 'pagar'); assert.equal(x.versjon, 1);
  assert.equal(fo.rapport('ent@x.no', s.id, { rapport: r, grunnVersjon: 0 }).status, 409, 'utdatert versjon');
  assert.equal(fo.rapport('ola@x.no', s.id, { rapport: r, grunnVersjon: 1 }).status, 403, 'bare entreprenøren skriver rapporten');
  assert.deepEqual(fo._data().delinger[s.id].rapport.avvik[0].bilder, ['data:image/jpeg;base64,AAAA'], 'bare bilder (ikke skript) lagres');
  r.linjer.t2 = { status: 'ferdig', start: '2026-11-21', ferdig: '2026-11-22', areal: 8, mengde: 1700, merknad: 'Bratt' };
  assert.deepEqual(FO.mangler(d.plan, d.oppdrag, r), []);
  assert.throws(() => FO.ferdigmeld(r, { navn: '', signatur: '' }));
  r = FO.ferdigmeld(r, { navn: 'Per Planter', signatur: 'data:image/png;base64,iVBOR', merknad: 'Takk', dato: '2026-11-22' });
  x = fo.rapport('ent@x.no', s.id, { rapport: r, grunnVersjon: 1 }); assert.equal(x.status, 'ferdigmeldt'); assert.ok(varsler.includes('ferdigmeldt'));
  // Skogeieren tar rapporten inn i planen og godkjenner
  const fra = fo.hent('ola@x.no', s.id); const endrede = FO.brukRapport(S, o, FO.sikreRapport(fra.plan, fra.oppdrag, fra.rapport), { kilde: 'Plant AS' });
  assert.equal(endrede.length, 2); assert.equal(t1.utfortRapport.mengde, 2600); assert.equal(t1.arealDaa, 12.5); assert.equal(o.status, 'utfort'); assert.equal(o.feltrapport.avvik[0].bilder, 1); assert.equal(o.feltrapport.slutt.navn, 'Per Planter');
  assert.equal(fo.status('ent@x.no', s.id, 'godkjenn').status, 403); assert.equal(fo.status('ola@x.no', s.id, 'godkjenn').status, 'godkjent');
  assert.equal(fo.rapport('ent@x.no', s.id, { rapport: r, grunnVersjon: 2 }).status, 409, 'godkjent rapport kan ikke endres');
  // Rens av rapport og sletting med kontoen
  assert.deepEqual(rensRapport({ linjer: { 'x y': {} }, slutt: { navn: 'A' } }).linjer, {}); assert.equal(rensRapport({ slutt: { navn: 'A' } }).slutt, null, 'ferdigmelding krever signatur');
  assert.equal(fo.eksport('ent@x.no').length, 1); fo.slettBruker('ent@x.no'); assert.equal(fo.liste('ola@x.no').length, 0);
});

test('EUDR: hogstoppdrag blir leveranse med bestand, kjøper og målt mengde', async () => {
  const E = await import('../js/eudr.js'); const OP = await import('../js/oppdrag.js'); const { lagDemo } = await import('../js/demo.js');
  const S = lagDemo(2026); let n = 0; const nyId = (p) => `${p}${++n}`;
  const b = S.bestand.find((x) => x.geometri); const t = { id: 'th1', type: 'sluttavvirkning', aar: 2026 }; b.tiltak = [...(b.tiltak || []), t];
  const { oppdrag: [o] } = OP.lagOppdrag(S, [{ bestand: b, tiltak: t }], { nyId, iAar: 2026 });
  o.felt.kjoper = 'Viken Skog';
  let v = E.oppdragVurdering(S, o, 2026); assert.equal(v.leveranse, null); assert.ok(v.punkter.some((x) => x.id === 'kjoper' && x.nivaa === 'ok'));
  assert.ok(v.punkter.some((x) => x.id === 'geo' && x.nivaa === 'ok'));
  o.status = 'utfort'; o.utfortDato = '2026-11-20';
  assert.equal(E.foreslaLeveranser(S).filter((f) => f.fraOppdrag === o.id).length, 1, 'utført oppdrag foreslås');
  let r = E.synkLeveranse(S, o, { nyId, anslagM3: 412.4 }); assert.equal(r.ny, true);
  assert.deepEqual(r.leveranse.bestandIder, [b.id]); assert.equal(r.leveranse.m3, 412); assert.equal(r.leveranse.kjoper.navn, 'Viken Skog'); assert.equal(r.leveranse.dato, '2026-11-20');
  assert.equal(o.eudr.leveranseId, r.leveranse.id); assert.ok(OP.stegFor(o).find((x) => x.id === 'eudr').ferdig);
  assert.equal(E.foreslaLeveranser(S).filter((f) => f.fraOppdrag === o.id || f.fraTiltak === t.id).length, 0, 'ikke foreslått to ganger');
  // Målt mengde fra produksjonsfilene går foran anslaget, og ny synk lager ikke ny leveranse.
  o.stanford = { resultat: { m3: 455.6, treslag: { G: 400, F: 55.6, L: 0 } } }; r = E.synkLeveranse(S, o, { nyId, anslagM3: 412 });
  assert.equal(r.ny, false); assert.equal(r.leveranse.m3, 456); assert.equal(r.leveranse.maalt, true); assert.equal(S.eudr.leveranser.length, 1);
  // Sletter man oppdraget, blir leveransen liggende (oppbevares i fem år) med oppdragsnummeret.
  OP.slettOppdrag(S, o); assert.equal(S.eudr.leveranser.length, 1); assert.equal(S.eudr.leveranser[0].fraOppdrag, undefined); assert.equal(S.eudr.leveranser[0].oppdragNr, o.nr);
  // Omdisponert bestand gir avvik.
  const { oppdrag: [o2] } = OP.lagOppdrag(S, [{ bestand: b, tiltak: { ...t, id: 'th2' } }].map((x) => { b.tiltak.push(x.tiltak); return x; }), { nyId, iAar: 2026 });
  b.omdisponert = '2023'; assert.ok(E.oppdragVurdering(S, o2, 2026).avvik >= 1);
});

test('EUDR: geolokasjon med 6 desimaler, sjekk, forenklet erklæring og leveranser', async () => {
  const E = await import('../js/eudr.js'); const { lagDemo } = await import('../js/demo.js');
  assert.equal(E.STATUS.innfortNorge, false); assert.match(E.STATUS.tekst, /ikke innført i Norge/);
  const d = lagDemo(2026); d.bestand[0].tiltak = [{ id: 't1', type: 'sluttavvirkning', aar: 2021, status: 'utfort' }];
  const S = { eiendom: { ...d.eiendom, eier: 'Ola Nordmann' }, bestand: d.bestand, innstillinger: {} };
  const g = E.geojson(S); const f0 = g.features[0];
  assert.equal(f0.properties.ProducerCountry, 'NO'); assert.ok(f0.properties.Area > 0);
  assert.ok(f0.geometry.coordinates[0].every(([x, y]) => Math.abs(x * 1e6 - Math.round(x * 1e6)) < 1e-6 && Math.abs(y * 1e6 - Math.round(y * 1e6)) < 1e-6), '6 desimaler');
  const r = f0.geometry.coordinates[0]; assert.deepEqual(r[0], r.at(-1), 'lukket ring');
  assert.equal(E.geojson(S, { bestandIder: [d.bestand[0].id] }).features.length, 1);
  const v = E.vurdering(S, 2026); assert.equal(v.find((x) => x.id === 'foryngelse').nivaa, 'avvik', 'hogd 2021 uten foryngelse');
  d.bestand[0].tiltak.push({ type: 'planting', aar: 2022, status: 'utfort' }); assert.equal(E.vurdering(S, 2026).find((x) => x.id === 'foryngelse').nivaa, 'ok');
  assert.equal(E.samsvar(S, 2026).klar, false, 'manuelle punkter ikke bekreftet');
  S.eudr = { sjekkliste: Object.fromEntries(E.SJEKKLISTE.filter((x) => !x.auto).map((x) => [x.id, 'ja'])) }; assert.equal(E.samsvar(S, 2026).klar, true);
  S.eudr.sjekkliste.omdisponert = 'nei'; assert.equal(E.samsvar(S, 2026).klar, false);
  const k = E.aarligKvantum(S, 2026); assert.ok(k.kg > 0 && k.rader.every((x) => x.vitenskapelig));
  const fe = E.forenkletErklaering(S, 2026); assert.equal(fe.navn, 'Ola Nordmann'); assert.ok(fe.mangler.includes('adresse')); assert.match(fe.tekst, /2023\/1115/);
  const fl = E.foreslaLeveranser(S); assert.equal(fl.length, 1); assert.equal(fl[0].fraTiltak, 't1');
  S.eudr.leveranser = [E.nyLeveranse(null, fl[0])]; assert.equal(E.foreslaLeveranser(S).length, 0, 'ikke foreslått to ganger');
  const info = E.leveranseInfo(S, S.eudr.leveranser[0]); assert.match(info.treslag, /Picea abies/); assert.equal(info.geolokasjon.features.length, 1);
});

test('Mattilsynet: krav ut fra dyreholdet, journaler, Husdyrregisteret, beredskap og KSL for planteproduksjon', async () => {
  const MT = await import('../js/mattilsynet.js');
  assert.equal(MT.vurdering({})[0].id, 'ingen', 'uten dyr vises bare en melding');
  const S = { skifteplan: { dyrehold: { dyr: [{ id: 'd1', slag: 'melkeku', antall: 30 }, { id: 'd2', slag: 'slaktekylling', antall: 1000 }], rom: [{ id: 'r1', navn: 'Gamlefjøset', type: 'basfjos' }] } } };
  const idag = '2026-11-26'; const v = (id) => MT.vurdering(S, { idag }).find((k) => k.id === id);
  assert.equal(v('registrert').status, 'mangler'); assert.equal(v('register-Storfe').status, 'mangler'); assert.equal(v('beredskap').status, 'mangler');
  assert.match(v('tilsyn').navn, /to ganger daglig/); assert.equal(v('losdrift').status, 'delvis'); assert.match(v('losdrift').tekst, /2033/);
  assert.equal(v('sykdom').status, 'delvis', 'slaktekylling krever daglig registrering');
  const m = MT.sikre(S); m.virksomhet.produsentnr = '1234'; m.virksomhet.registrert = true; m.register.Storfe = { antall: 20, dato: '2026-11-01' };
  assert.equal(v('registrert').status, 'ok'); assert.equal(v('register-Storfe').status, 'delvis', '20 mot 30 i dyreholdet'); m.register.Storfe.antall = 30; assert.equal(v('register-Storfe').status, 'ok');
  m.journal.sykdom.push({ id: 'x1', dato: '2026-11-25', hendelse: 'Syk', smitte: true, meldt: false }); assert.equal(v('sykdom').status, 'avvik', 'umeldt smittemistanke');
  m.journal.temperatur.push({ id: 't1', dato: '2026-11-20', sted: 'Melketank', temp: 9 }); assert.equal(v('melk').status, 'avvik');
  assert.equal(MT.vurdering(S, { idag, henting: 'ikke-daglig' }).find((k) => k.id === 'melk').navn, 'Melkekjøling (høyst 6 °C)');
  Object.assign(m.beredskap, { strom: 'Aggregat', vann: 'Tank', brann: 'Plan', kontakter: 'Veterinær', ventilasjon: 'Nød', alarm: 'SMS' });
  assert.equal(v('beredskap').status, 'delvis', 'alarm og aggregat ikke testet siste år'); m.journal.tilsyn.push({ id: 'a', dato: '2026-10-01', hva: 'Test av alarm og aggregat' }); assert.equal(v('beredskap').status, 'ok');
  for (const k of MT.vurdering(S, { idag })) assert.ok(MT.STATUS[k.status] && (!k.hjemmel || k.hjemmel.url.startsWith('https://')), k.id);
  const c = MT.csv(S, 'sykdom').split('\n'); assert.equal(c.length, 2); assert.match(c[1], /"Ja"/);
  // KSL: planteproduksjonen, og potet og grønnsaker legges til fra skifteplanen
  for (const nr of [20, 25, 60, 110]) assert.ok(KSL.KSL_KAPITLER.find((k) => k.nr === nr)?.sporsmal.length > 5, `KSL ${nr}`);
  const pot = Object.entries(SP.KULTURER).find(([, k]) => k.gruppe === 'potet')[0]; const gr = Object.entries(SP.KULTURER).find(([, k]) => k.gruppe === 'gronnsaker')[0];
  const P = { skifteplan: { skifter: [{ id: 's1', vekster: { 2026: { kultur: pot }, 2025: { kultur: gr } } }] } };
  assert.deepEqual(KSL.sikreKsl(P).kapitler, [1, 10, 15, 20, 25]); P.ksl.kapitler = [1, 10, 15]; P.ksl.fravalgt = [25]; assert.deepEqual(KSL.sikreKsl(P).kapitler, [1, 10, 15, 20]);
});

test('Oslomarka: markagrensa fra WFS, andel av eiendom og bestand, varsler for vei, transport og oppdrag', async () => {
  const MK = await import('../js/marka.js'); const { punktIGeometri } = await import('../js/proj.js');
  // Marka = kvadrat 10.0–10.1 / 60.0–60.1 med et hull; GML slik Kartverket leverer (lon lat med srsName=EPSG:4326)
  const ring = (x0, y0, x1, y1) => `${x0} ${y0} ${x1} ${y0} ${x1} ${y1} ${x0} ${y1} ${x0} ${y0}`;
  const gml = `<wfs:FeatureCollection><wfs:member><app:LovVirkeområde><gml:Polygon gml:id="p"><gml:exterior><gml:LinearRing><gml:posList>${ring(10, 60, 10.1, 60.1)}</gml:posList></gml:LinearRing></gml:exterior><gml:interior><gml:LinearRing><gml:posList>${ring(10.06, 60.04, 10.07, 60.05)}</gml:posList></gml:LinearRing></gml:interior></gml:Polygon></app:LovVirkeområde></wfs:member></wfs:FeatureCollection>`;
  assert.equal(MK.tolkGml(gml)[0].length, 2, 'ytre ring og hull');
  const sq = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const eiendom = sq(10.08, 60.02, 0.04); // halvparten innenfor (10.08–10.10), halvparten utenfor
  let url = ''; const g = await MK.hent(eiendom, { hentTekst: async (u) => { url = u; return gml; } });
  assert.match(url, /wfs\.markagrensen.*typeNames=app%3ALovVirkeomr%C3%A5de.*bbox=/);
  assert.ok(g.polygoner[0][0].every(([x, y]) => x >= g.boks[0] - 1e-9 && x <= g.boks[2] + 1e-9 && y >= g.boks[1] - 1e-9 && y <= g.boks[3] + 1e-9), 'klippet til området rundt eiendommen');
  const bestand = [{ id: 'inne', geometri: sq(10.085, 60.03, 0.005) }, { id: 'ute', geometri: sq(10.105, 60.03, 0.005) }, { id: 'hull', geometri: sq(10.062, 60.042, 0.005) }];
  const m = MK.analyser(g, eiendom, { punktIGeometri, bestand });
  assert.ok(m.iMarka && Math.abs(m.andel - 0.5) < 0.05, `andel ${m.andel}`);
  assert.deepEqual(m.bestand, { inne: 1 }, 'bestand i hullet og utenfor er ikke i Marka');
  assert.equal(MK.punktIMarka(m, [10.065, 60.045]), false); assert.equal(MK.punktIMarka(m, [10.09, 60.03]), true); assert.equal(MK.punktIMarka(m, [12, 60]), null, 'utenfor lagret område = ukjent');
  assert.match(MK.vurdering(m).tittel, /50 % av eiendommen/); assert.equal(MK.vurdering(m).regler.length, 4);
  const S = { marka: m };
  assert.equal(MK.bestandAndel(S, 'inne'), 1); assert.equal(MK.bestandAndel(S, 'ute'), 0); assert.equal(MK.bestandAndel({}, 'inne'), null);
  const vei = { status: 'planlagt', geometri: { type: 'LineString', coordinates: [[10.09, 60.03], [10.11, 60.03]] } };
  assert.ok(Math.abs(MK.veiVarsel(S, vei).andel - 0.5) < 0.1); assert.match(MK.veiVarsel(S, vei).tekst, /§ 5/);
  assert.equal(MK.veiVarsel(S, { ...vei, status: 'eksisterende' }), null, 'bare veier som skal bygges');
  assert.match(MK.transportVarsel(S, [10.09, 60.03]).tekst, /§ 10 bokstav c/); assert.equal(MK.transportVarsel(S, [10.11, 60.03]), null);
  assert.equal(MK.oppdragHensyn(S, ['inne', 'ute']).antall, 1); assert.equal(MK.oppdragHensyn(S, ['ute']), null);
  bestand.push({ id: 'ny', geometri: sq(10.09, 60.05, 0.004) }); assert.ok(MK.oppdaterBestand(m, bestand, punktIGeometri)); assert.equal(m.bestand.ny, 1);
  const gl = MK.grenselinjer(m); assert.ok(gl.length >= 1, 'grenselinjer');
  for (const l of gl) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; assert.ok(!(a[0] === b[0] && (a[0] === m.boks[0] || a[0] === m.boks[2])) && !(a[1] === b[1] && (a[1] === m.boks[1] || a[1] === m.boks[3])), 'ingen linjer langs kanten av utsnittet'); }
  assert.ok(gl.some((l) => l.some(([x]) => Math.abs(x - 10.1) < 1e-9)), 'grensa ved 10.1 er med');
  const ute = MK.analyser({ boks: [11, 61, 11.1, 61.1], polygoner: [] }, sq(11.02, 61.02, 0.01), { punktIGeometri, bestand: [] });
  assert.equal(ute.iMarka, false); assert.equal(MK.vurdering(ute).niva, 'ok'); assert.equal(MK.oppdragHensyn({ marka: ute }, ['x']), null);
});

test('Samråd ved skogbrannfare: obligatorisk ved stor fare, skjema, bekreftelse, nytt samråd og PDF', async () => {
  const SR = await import('../js/samrad.js'); const { lagPdf, rensTekst } = await import('../js/pdf-enkel.js');
  const sq = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const S = { eiendom: { navn: 'Øvre Åsen', gnrbnr: '12/3', kommune: 'Løten' }, bestand: [{ id: 'b1', nr: '7', geometri: sq(11.3, 60.8, 0.01), tiltak: [{ id: 't1', type: 'sluttavvirkning', aar: 2027 }] }],
    skogbrand: { beredskap: { kontakt: 'Kari Skogeier', telefon: '900 00 000', mobil: 'God dekning' }, vannkilder: [{ navn: 'Svarttjern', geometri: { type: 'Point', coordinates: [11.31, 60.81] } }] } };
  const o = { id: 'o1', nr: 'O-2027-1', type: 'sluttavvirkning', status: 'bestilt', periode: { fra: '2027-06-10', til: '2027-06-20' }, linjer: [{ bestandId: 'b1', tiltakId: 't1' }], utforer: { navn: 'Skogdrift AS', kontakt: 'Per Maskin', telefon: '911 11 111' }, felt: { kjoper: 'Glommen Mjøsen Skog' } };
  const dag = (dato, fwi) => ({ dato, fwi });
  const idag = '2027-06-08';
  assert.equal(SR.krav(o, [dag('2027-06-12', 8)], { idag }).paakrevd, false, 'gul fare: ikke påkrevd');
  const rod = [dag('2027-06-09', 30), dag('2027-06-12', 25)]; // 09 er før perioden og teller ikke
  const k = SR.krav(o, rod, { idag }); assert.ok(k.paakrevd && !k.brannvesen); assert.equal(k.fare.maks.dato, '2027-06-12'); assert.match(k.tekst, /obligatorisk/);
  assert.ok(SR.krav(o, [dag('2027-06-15', 45)], { idag }).brannvesen, 'ekstra stor fare: brannvesenet');
  assert.equal(SR.krav({ ...o, type: 'ungskogpleie' }, rod, { idag }).gjelder, false, 'bare hogst og tynning');
  assert.equal(SR.krav(o, [], { idag }).ukjent, true);
  assert.equal(SR.status(o, rod, { idag, naa: new Date('2027-06-08T10:00') }).id, 'mangler');
  // Nytt skjema er fylt ut fra planen og oppdraget
  let n = 0; const sk = SR.nytt(S, o, { nyId: (p) => `${p}${++n}`, dager: rod, idag, naa: new Date('2027-06-08T10:00') });
  assert.equal(sk.sted.bestand, '7'); assert.match(sk.sted.posisjon, /60\.80\d+ N, 11\.30\d+ Ø/); assert.match(sk.risiko.vann.merknad, /Svarttjern/); assert.equal(sk.risiko.mobil.merknad, 'God dekning');
  assert.equal(sk.deltakere[0].navn, 'Per Maskin'); assert.equal(sk.deltakere[1].firma, 'Glommen Mjøsen Skog'); assert.equal(sk.fare.maks.nivaa, 'rod');
  assert.ok(SR.mangler(sk).length > 3);
  for (const r of SR.RISIKO) sk.risiko[r.id].ok = true;
  Object.assign(sk, { beslutning: 'begrenset', tidsrom: 'kl. 03–11', nyttSamrad: '2027-06-09T08:00' }); sk.utstyr.pakke = true;
  sk.deltakere[1].navn = 'Ola Innkjøper'; sk.deltakere[0].bekreftet = '2027-06-08T10:05:00Z';
  assert.deepEqual(SR.mangler(sk), ['bekreftelse fra tømmerkjøper / oppdragsgiver']);
  sk.deltakere[1].bekreftet = '2027-06-08T10:06:00Z'; assert.deepEqual(SR.mangler(sk), []);
  assert.ok(SR.mangler(sk, { brannvesen: true }).some((x) => /brannvesenet er forespurt/.test(x)), 'ekstra stor fare krever mer');
  o.samrad = [sk];
  assert.equal(SR.status(o, rod, { idag, naa: new Date('2027-06-08T12:00') }).id, 'ok');
  assert.equal(SR.status(o, rod, { idag, naa: new Date('2027-06-09T09:00') }).id, 'utlopt', 'tid for nytt samråd er passert');
  o.samrad = [{ ...sk, beslutning: 'stans', nyttSamrad: '' }]; assert.equal(SR.status(o, rod, { idag, naa: new Date('2027-06-08T12:00') }).id, 'stans');
  // PDF
  const pdf = SR.pdf(S, o, sk); const tekst = String.fromCharCode(...pdf);
  assert.ok(tekst.startsWith('%PDF-1.4') && tekst.trimEnd().endsWith('%%EOF'));
  assert.match(tekst, /\/Type \/Page /); assert.match(tekst, /Samr\\345dsskjema/, 'å i WinAnsi');
  const xref = Number(tekst.match(/startxref\n(\d+)/)[1]); assert.equal(tekst.slice(xref, xref + 4), 'xref', 'xref-offset stemmer');
  assert.equal(SR.filnavn(S, o, sk), 'samradsskjema-O-2027-1-2027-06-08.pdf');
  assert.equal(rensTekst('🔥 Brann ➜ x'), 'Brann -> x');
  const lang = lagPdf(Array.from({ length: 120 }, (_, i) => ({ type: 'kv', etikett: `Rad ${i}`, verdi: 'x' }))); assert.ok((String.fromCharCode(...lang).match(/\/Type \/Page /g) || []).length >= 3, 'sideskift');
});

test('Skadesimulering: storm, snø, brannspredning, granbarkbille og tørke ut fra værscenario', async () => {
  const SIM = await import('../js/skadesim.js');
  const sq = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  // 4×3 rutenett av bestand à 30 daa; rad 0 er hogstflate/plantefelt, rad 2 er gammel skog
  const best = []; let n = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { n++; best.push({ id: `b${n}`, nr: String(n), treslag: i === 1 ? 'F' : i === 3 ? 'L' : 'G', bonitet: 14, alder: [3, 30, 80][j], areal: 30, geometri: sq(11 + i * 0.004, 60 + j * 0.0025, 0.004), tiltak: [] }); }
  const S = { bestand: best, innstillinger: STANDARD_INNSTILLINGER };
  const o = { iAar: 2026 };
  // Storm: mer skade med sterkere vind, gammel gran rammes mest, plantefelt ikke
  const svak = SIM.simuler(S, 'storm', { kast: 16 }, o); const sterk = SIM.simuler(S, 'storm', { kast: 36 }, o);
  assert.ok(sterk.sum.kr > svak.sum.kr * 5 && sterk.sum.m3 > svak.sum.m3);
  assert.equal(sterk.rader[0].treslag, 'G'); assert.equal(sterk.rader.find((r) => r.id === 'b1').andel, 0, 'plantefelt felles ikke av vind');
  const tele = SIM.simuler(S, 'storm', { kast: 28, mark: 'tele' }, o).sum.kr; const vat = SIM.simuler(S, 'storm', { kast: 28, mark: 'vat' }, o).sum.kr; assert.ok(vat > tele, 'bløt mark gir mer skade enn tele');
  // Kant mot vinden: hogstflate vest for gammel gran gir lavere kritisk vind når vinden kommer fra vest
  const nyHogst = { ...S, bestand: best.map((b) => (b.id === 'b3' ? { ...b, alder: 1 } : b)) };
  const fraVest = SIM.simuler(nyHogst, 'storm', { kast: 26, retning: 270 }, o).rader.find((r) => r.id === 'b6'); const fraOst = SIM.simuler(nyHogst, 'storm', { kast: 26, retning: 90 }, o).rader.find((r) => r.id === 'b6');
  assert.ok(fraVest.andel > fraOst.andel && fraVest.grunner.includes('Åpen kant mot vinden'));
  // Snø: våt snø gir mer enn tørr, og mer snø mer skade
  assert.ok(SIM.simuler(S, 'sno', { nysno: 50, snotype: 'vat' }, o).sum.kr > SIM.simuler(S, 'sno', { nysno: 50, snotype: 'torr', temp: -10 }, o).sum.kr);
  assert.ok(SIM.simuler(S, 'sno', { nysno: 80 }, o).sum.skadetDaa > SIM.simuler(S, 'sno', { nysno: 20 }, o).sum.skadetDaa);
  // Brann: FBP-verdier, spredning med vinden og over tid
  assert.ok(Math.abs(SIM.isi(90, 8) - 18.3) < 0.5, 'ISI'); assert.ok(Math.abs(SIM.ros('C2', 10) - 13.4) < 0.3, 'ROS C2');
  assert.ok(SIM.rosRetning(10, 3, 180) < SIM.rosRetning(10, 3, 90) && SIM.rosRetning(10, 3, 90) < 10 && Math.abs(SIM.rosRetning(10, 3, 0) - 10) < 1e-9, 'ellipse');
  const b6 = SIM.simuler(S, 'brann', { start: 'b5', vind: 8, retning: 270, timer: 2, torrhet: 'torr' }, o); // vind fra vest → sprer seg østover
  const ank = (id) => b6.rader.find((r) => r.id === id).ankomst;
  assert.equal(ank('b5'), 0); assert.ok(ank('b8') < ank('b2'), 'raskere med vinden (øst) enn mot (vest)');
  const kort = SIM.simuler(S, 'brann', { start: 'b5', timer: 1 }, o).sum.skadetDaa; const lang = SIM.simuler(S, 'brann', { start: 'b5', timer: 12 }, o).sum.skadetDaa; assert.ok(lang > kort);
  assert.ok(SIM.simuler(S, 'brann', { start: 'b5', torrhet: 'ekstrem', timer: 3 }, o).sum.skadetDaa > SIM.simuler(S, 'brann', { start: 'b5', torrhet: 'fuktig', timer: 3 }, o).sum.skadetDaa);
  assert.equal(b6.forsikring.dekket, true);
  // Granbarkbille: bare gran, varme og vindfall øker
  const kjolig = SIM.simuler(S, 'bille', { varmeDager: 2, graddager: 900 }, o); const varm = SIM.simuler(S, 'bille', { varmeDager: 25, graddager: 1600, torkeDager: 30, vindfall: 600 }, o);
  assert.ok(varm.sum.kr > kjolig.sum.kr * 3); assert.ok(varm.rader.filter((r) => r.andel > 0).every((r) => r.treslag === 'G')); assert.equal(varm.forsikring.dekket, false);
  // Tørke: rammer plantefelt, kostnad = suppleringsplanting
  const t = SIM.simuler(S, 'torke', { dager: 45, tempMaks: 28, kostnad: 2000 }, o);
  assert.ok(t.rader.filter((r) => r.andel > 0.05).every((r) => ['b1', 'b4', 'b7', 'b10', 'b2', 'b5', 'b8', 'b11'].includes(r.id))); assert.equal(t.sum.m3, 0); assert.ok(t.sum.kr > 0);
  // Sensitivitet og prognose
  const sens = SIM.sensitivitet(S, 'storm', {}, o); assert.ok(sens.length > 10 && sens.at(-1).kr >= sens[0].kr);
  assert.deepEqual(SIM.fraPrognose('storm', { dager: [{ vind: 10, kast: 22, retning: 250 }, { vind: 14, kast: 31, retning: 223 }] }), { kast: 31, retning: 225 });
  assert.equal(SIM.fraPrognose('torke', { dager: [{ nedbor: 0, tempMaks: 20 }, { nedbor: 0.2, tempMaks: 26 }, { nedbor: 5, tempMaks: 18 }] }).dager, 2);
});

test('Skadesimulering for kommunen: alle SR16-flater, værfelt, åpne kanter, brann på rutenett med AR5', async () => {
  const K = await import('../js/kommunesim.js');
  const x0 = 11; const y0 = 60; const dx = 100 / 55800; const dy = 100 / 110540; const N = 40;
  const fl = []; let n = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { n++; const x = x0 + i * dx; const y = y0 + j * dy; fl.push({ id: `f${n}`, geometri: { type: 'Polygon', coordinates: [[[x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy], [x, y]]] }, senter: [x + dx / 2, y + dy / 2], areal: 10, treslag: i < 20 ? 'G' : 'F', bonitet: 14, alder: j < 5 ? 2 : 80, volumDaa: j < 5 ? 0 : 30, hoyde: j < 5 ? 1 : 22, treantall: 100, maaleaar: 2022 }); }
  const grense = { type: 'Polygon', coordinates: [[[x0, y0], [x0 + N * dx, y0], [x0 + N * dx, y0 + N * dy], [x0, y0 + N * dy], [x0, y0]]] };
  const d = { flater: fl, kommune: { navn: 'Test', geometri: grense } }; const idx = K.lagIndeks(fl); const o = { iAar: 2026, idx };
  // Framskriving fra måleåret
  const fi = K.flateInfo(fl[100], 2026); assert.equal(fi.st.alder, 84); assert.ok(fi.h > 22 && fi.volum > 300);
  // Åpen kant: flatene like nord for hogstflatene (j = 5) har åpen kant mot sør
  const kantFlate = K.flateInfo(fl[5], 2026); assert.equal(K.kantMotVind(kantFlate, 180, idx), true); assert.equal(K.kantMotVind(kantFlate, 0, idx), false);
  // Storm: mer med sterkere vind, og kanten mot sør gir mer skade ved sørlig vind
  const svak = K.simulerKommune(d, 'storm', { kast: 18 }, o); const sterk = K.simulerKommune(d, 'storm', { kast: 34 }, o);
  assert.ok(sterk.sum.kr > svak.sum.kr * 5); assert.ok(sterk.perTreslag.G.kr > sterk.perTreslag.F.kr, 'gran rammes mest');
  const sor = K.simulerKommune(d, 'storm', { kast: 26, retning: 180 }, o); assert.ok(sor.andel[5] > sor.andel[15], 'kant mot vinden');
  assert.ok(sterk.omrader.length >= 1 && sterk.omrader[0].kr >= sterk.omrader.at(-1).kr);
  const kurve = K.kurveKommune(sterk); assert.ok(kurve.length > 10 && kurve.at(-1).kr > kurve[0].kr);
  // Værfelt: kast skaleres lokalt (vest 30 m/s, øst 15 m/s) → vestlige flater rammes mer
  const punkter = [{ pos: [x0 + 0.005, y0 + 0.018], vaer: { dager: [{ vind: 15, kast: 30, retning: 270 }] } }, { pos: [x0 + 0.065, y0 + 0.018], vaer: { dager: [{ vind: 8, kast: 15, retning: 270 }] } }];
  const felt = K.lagFelt('storm', punkter); assert.equal(felt.scenario.kast, 30);
  assert.ok(K.lokalParam('storm', { kast: 30, retning: 0 }, felt, [x0 + 0.065, y0 + 0.018]).kast < 18, 'lokal skalering');
  const romlig = K.simulerKommune(d, 'storm', { kast: 30 }, { ...o, felt }); assert.ok(romlig.andel[N * 2 + 30] > romlig.andel[N * 35 + 30], 'vest rammes mer enn øst');
  assert.ok(K.vaerPunkter(grense).length >= 1);
  // Snø, bille og tørke kjører
  for (const t of ['sno', 'bille', 'torke']) assert.ok(K.simulerKommune(d, t, {}, o).sum.flater >= 0);
  assert.ok(K.simulerKommune(d, 'torke', { dager: 50, tempMaks: 28 }, o).sum.flater > 0, 'tørke rammer hogstflatene (plantefelt)');
  // AR5-farger
  assert.equal(K.klassifiserRgb(158, 204, 115), 1); assert.equal(K.klassifiserRgb(255, 209, 110), 2); assert.equal(K.klassifiserRgb(181, 236, 252), 3); assert.equal(K.klassifiserRgb(145, 231, 255), 5); assert.equal(K.klassifiserRgb(252, 219, 214), 6); assert.equal(K.klassifiserRgb(255, 255, 255), 0);
  // Brann: rutenett, rasterisering, spredning med vinden, vann stopper, bebyggelse nås
  const start = [x0 + 20 * dx, y0 + 20 * dy];
  const g = K.lagRutenett(start, 1500, { celleM: 50 }); const fIdx = K.rasteriserFlater(g, fl, idx);
  assert.ok(fIdx.filter((v) => v >= 0).length > 0.2 * g.nx * g.ny);
  const b1 = K.brannKommune(d, { vind: 8, retning: 270, timer: 2, torrhet: 'torr' }, { start, iAar: 2026, idx, grid: g });
  assert.ok(b1.sum.daa > 0 && b1.kurve.at(-1).daa >= b1.kurve[0].daa);
  const celle = (lon, lat) => Math.floor((lat - g.lat0) / g.dlat) * g.nx + Math.floor((lon - g.lon0) / g.dlon);
  assert.ok(b1.tid[celle(start[0] + 0.004, start[1])] < b1.tid[celle(start[0] - 0.004, start[1])], 'raskere med vinden (østover)');
  // En vannstripe øst for startpunktet stopper brannen, og bebyggelse vest blir nådd
  const dekke = new Uint8Array(g.nx * g.ny).fill(1); const iVann = Math.floor((start[0] + 0.002 - g.lon0) / g.dlon);
  for (let j = 0; j < g.ny; j++) { dekke[j * g.nx + iVann] = 5; dekke[j * g.nx + iVann + 1] = 5; }
  const iBy = Math.floor((start[0] - 0.003 - g.lon0) / g.dlon); const jBy = Math.floor((start[1] - g.lat0) / g.dlat); dekke[jBy * g.nx + iBy] = 6;
  const b2 = K.brannKommune(d, { vind: 8, retning: 270, timer: 6, torrhet: 'torr' }, { start, iAar: 2026, idx, grid: g, dekke });
  assert.equal(b2.tid[celle(start[0] + 0.004, start[1])], Infinity, 'vann stopper brannen'); assert.ok(b2.truet.length >= 1 && b2.sum.truetOmrader >= 1, 'bebyggelse nås');
  const ivann = K.brannKommune(d, {}, { start: [g.lon0 + (iVann + 0.5) * g.dlon, start[1]], iAar: 2026, idx, grid: g, dekke }); assert.match(ivann.feil, /vann/);
  // AR5-biter og bilde → dekke
  const biter = K.ar5Biter(g); assert.ok(biter.length >= 1 && /LAYERS=Arealtype/.test(biter[0].url) && /SRS=EPSG:3857/.test(biter[0].url) && biter.every((x) => x.W <= 2000 && x.H <= 2000));
  const bit = biter[0]; const rgba = new Uint8ClampedArray(bit.W * bit.H * 4); for (let q = 0; q < rgba.length; q += 4) { rgba[q] = 145; rgba[q + 1] = 231; rgba[q + 2] = 255; }
  const dk = new Uint8Array(g.nx * g.ny); K.dekkeFraBilde(g, dk, bit, rgba); assert.equal(dk[0], 5);
});

test('Skadevarsel 5 døgn: PNG, skogprofil fra SR16-bilder, varsel per kommune og hele kjeden på serveren', async () => {
  const SV = await import('../skadevarsel.js'); const zlib = await import('node:zlib');
  // Lag en PNG (RGB, filter 0) av et RGBA-bilde
  const png = (w, h, px) => {
    const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
    const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
    const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = y % 2 ? 2 : 1; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) raw[y * (w * 3 + 1) + 1 + x * 3 + c] = px(x, y)[c]; }
    // filter 1 (sub) og 2 (up) på annenhver rad: regn om radene
    for (let y = h - 1; y >= 0; y--) { const s = y * (w * 3 + 1) + 1; const f = raw[s - 1]; for (let i = w * 3 - 1; i >= 0; i--) { const a = i >= 3 ? raw[s + i - 3] : 0; const up = y > 0 ? px(Math.floor(i / 3), y - 1)[i % 3] : 0; raw[s + i] = (raw[s + i] - (f === 1 ? a : up) + 256) & 255; } }
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  };
  const W = 20; const H = 20;
  // Gran i venstre halvdel (høy og tett), åpent (hvitt) i høyre halvdel; furu i nederste rad
  const treslag = (x, y) => (x >= 10 ? [255, 255, 255] : y === H - 1 ? [205, 170, 101] : [82, 176, 56]);
  const hoyde = (x) => (x >= 10 ? [255, 255, 255] : [0, 40, 15]); const volum = (x) => (x >= 10 ? [255, 255, 255] : [44, 162, 95]);
  const d = SV.dekodPng(png(W, H, treslag)); assert.equal(d.w, W); assert.deepEqual([...d.data.slice(0, 4)], [82, 176, 56, 255]); assert.deepEqual([...d.data.slice((H - 1) * W * 4, (H - 1) * W * 4 + 3)], [205, 170, 101]);
  const prof = SV.lagProfil({ w: W, h: H, pikselM: 100, iKommune: () => true, treslag: SV.dekodPng(png(W, H, treslag)).data, hoyde: SV.dekodPng(png(W, H, hoyde)).data, volum: SV.dekodPng(png(W, H, volum)).data });
  assert.equal(prof.skogDaa, 200 * 10); // 200 piksler à 10 daa
  const gran = prof.kombi[SV.kombiNokkel(0, 9, 3)]; assert.equal(gran[0], 190); assert.equal(gran[3], 19, 'åpen kant mot øst: høyre kolonne av granskogen');
  // Varsel: storm fra øst gir skade, rolig vær ingen
  const dager = (kast, sno = 0, retning = 90) => Array.from({ length: 5 }, (_, i) => ({ dato: `2026-12-0${i + 1}`, kast: i === 2 ? kast : 5, vind: 5, retning, sno: i === 3 ? sno : 0, tempMin: -1, tempMaks: 1 }));
  const rolig = SV.varselForKommune(prof, dager(8)); assert.equal(rolig.kr, 0);
  const storm = SV.varselForKommune(prof, dager(34)); assert.ok(storm.storm.kr > 0 && storm.storm.dato === '2026-12-03' && storm.storm.kast === 34);
  assert.ok(SV.varselForKommune(prof, dager(30, 0, 90)).storm.kr > SV.varselForKommune(prof, dager(30, 0, 270)).storm.kr, 'åpen kant mot vinden gir mer skade');
  const sno = SV.varselForKommune(prof, dager(8, 60)); assert.ok(sno.sno.kr > 0 && sno.sno.cm >= 60);
  assert.ok(SV.varselForKommune(prof, dager(8), [{ dato: '2026-12-02', fwi: 25 }]).brann.nivaa === 'rod');
  // Hele kjeden med falske tjenester
  const kall = [];
  const fakeHent = async (url, opt) => {
    kall.push([url, opt?.headers?.['User-Agent']]);
    const j = (o) => ({ ok: true, json: async () => o, text: async () => JSON.stringify(o) });
    if (/kommuneinfo\/v1\/kommuner$/.test(url)) return j([{ kommunenummer: '9999', kommunenavnNorsk: 'Skogby' }]);
    if (/kommuner\/9999\/omrade/.test(url)) return j({ omrade: { type: 'Polygon', coordinates: [[[200000, 6600000], [202000, 6600000], [202000, 6602000], [200000, 6602000], [200000, 6600000]]] } });
    if (/kommuner\/9999$/.test(url)) return j({ fylkesnavn: 'Testfylke', punktIOmrade: { coordinates: [10, 60] } });
    if (/wms\.nibio\.no\/cgi-bin\/sr16/.test(url)) { const u = new URL(url); const l = u.searchParams.get('LAYERS'); const w = Number(u.searchParams.get('WIDTH')); const h = Number(u.searchParams.get('HEIGHT')); const f = { SRRTRESLAG: treslag, SRRHOYDEM: hoyde, SRRVOLUB: volum }[l]; const b = png(w, h, (x, y) => f(Math.floor((x / w) * 20), Math.floor((y / h) * 20))); return { ok: true, arrayBuffer: async () => b }; }
    if (/locationforecast/.test(url)) return j({ properties: { timeseries: Array.from({ length: 5 * 4 }, (_, i) => ({ time: new Date(Date.UTC(2026, 11, 1 + Math.floor(i / 4), 6 * (i % 4))).toISOString(), data: { instant: { details: { wind_speed: 14, wind_speed_of_gust: i === 9 ? 36 : 12, wind_from_direction: 90, air_temperature: 2 } }, next_6_hours: { details: { precipitation_amount: 0 } } } })) } });
    return { ok: false, status: 500, text: async () => '', json: async () => ({}) };
  };
  const sv = SV.lagSkadevarsel({ fil: null, hent: fakeHent, start: false, logg: () => {} });
  await sv.kjor();
  const v = sv.hent(); assert.equal(v.kommuner.length, 1); const k = v.kommuner[0];
  assert.equal(k.navn, 'Skogby'); assert.equal(k.fylke, 'Testfylke'); assert.ok(k.skogDaa > 1000 && k.kr > 0 && k.storm.kast === 36);
  assert.ok(kall.filter(([u]) => /met\.no|nibio|kartverket/.test(u)).every(([, ua]) => /SkogIQ/.test(ua)), 'identifiserer seg med User-Agent');
  // API
  let status = 0; let kropp = ''; const res = { writeHead: (s) => { status = s; }, end: (b) => { kropp = b; } };
  assert.equal(SV.skadevarselApi(sv, { method: 'GET', headers: {} }, res, '/api/skadevarsel'), true); assert.equal(status, 200); assert.equal(JSON.parse(kropp).kommuner[0].nr, '9999');
  assert.equal(SV.skadevarselApi(sv, { method: 'GET', headers: {} }, res, '/api/annet'), false);
});

test('ArcGIS: PKCE, Esri-geometri, lagdefinisjoner, overføring (opprett og oppdater) og Shapefile for ArcGIS Pro', async () => {
  const A = await import('../js/arcgis.js');
  // PKCE
  const p = await A.lagPkce(); assert.match(p.verifier, /^[A-Za-z0-9_-]{43}$/); assert.match(p.challenge, /^[A-Za-z0-9_-]{43}$/);
  const { createHash } = await import('node:crypto'); assert.equal(p.challenge, createHash('sha256').update(p.verifier).digest('base64url'));
  const u = new URL(A.autoriserUrl({ portal: 'https://www.arcgis.com/', klientId: 'abc', tilbake: 'https://x/arcgis-callback.html', challenge: p.challenge, state: p.state }));
  assert.equal(u.origin + u.pathname, 'https://www.arcgis.com/sharing/rest/oauth2/authorize'); assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(A.rensPortal('https://gis.kommune.no/portal/home/'), 'https://gis.kommune.no/portal'); assert.equal(A.rensPortal('https://gis.kommune.no/portal/sharing/rest'), 'https://gis.kommune.no/portal');
  // Geometri: ytre ring med klokka, hull mot klokka
  const mot = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]; const g = A.esriGeometri({ type: 'Polygon', coordinates: [mot, [[0.2, 0.2], [0.2, 0.8], [0.8, 0.8], [0.8, 0.2], [0.2, 0.2]]] });
  const signert = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return s; };
  assert.ok(signert(g.rings[0]) > 0 && signert(g.rings[1]) < 0); assert.equal(g.spatialReference.wkid, 4326);
  assert.deepEqual(A.esriGeometri({ type: 'Point', coordinates: [10, 60] }), { x: 10, y: 60, spatialReference: { wkid: 4326 } });
  // Plan → Esri
  const sq = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const S = { eiendom: { navn: 'Øvre Åsen', gnrbnr: '12/3', kommune: 'Løten', kommunenr: '3412', grense: sq(11, 60, 0.02) }, bestand: [{ id: 'b1', nr: '1', treslag: 'G', bonitet: 17, alder: 70, volumDaa: 30, areal: 20, geometri: sq(11, 60, 0.01), tiltak: [{ id: 't1', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] }],
    veier: { veier: [{ id: 'v1', navn: 'Skogsvei', status: 'eksisterende', klasse: 3, geometri: { type: 'LineString', coordinates: [[11, 60], [11.01, 60.01]] }, lengde: 1200 }], punkter: [{ id: 'p1', type: 'velteplass', navn: 'V1', geometri: { type: 'Point', coordinates: [11, 60] } }] },
    pefc: { objekter: [{ id: 'n1', type: 'noekkelbiotop', navn: 'Bekkekløft', geometri: sq(11.01, 60.01, 0.002) }] }, skogbrand: { skader: [{ id: 's1', type: 'storm', dato: '2026-01-02', status: 'registrert', skadeprosent: 40, geometri: sq(11.002, 60.002, 0.002) }] } };
  const e = A.tilEsri(S, { tid: 1 });
  assert.equal(e[0].length, 1); assert.equal(e[0][0].attributes.treslag_navn, 'Gran'); assert.equal(e[0][0].attributes.volum_m3, 600); assert.equal(e[1][0].attributes.tiltak, 'Sluttavvirkning');
  assert.equal(e[2][0].geometry.paths.length, 1); assert.equal(e[3][0].geometry.x, 11); assert.equal(e[4][0].attributes.gnrbnr, '12/3'); assert.equal(e[5].length, 1); assert.equal(e[6][0].attributes.skadeprosent, 40);
  const defs = A.lagDefinisjoner(A.utstrekning(S)); assert.equal(defs.length, 7);
  for (const d of defs) { for (const f of d.fields) assert.ok(f.name.length <= 31 && /^[A-Za-z_][A-Za-z0-9_]*$/.test(f.name), f.name); for (const a of Object.keys(e[d.id][0]?.attributes || {})) assert.ok(d.fields.some((f) => f.name === a), `${d.name}: ${a}`); }
  assert.match(A.tjenesteNavn(S, 'x1'), /^SkogIQ_Ovre_Asen_x1$/);
  // Overføring mot falsk ArcGIS
  const kall = []; let tjenesteFinnes = true;
  const hent = async (url, opt) => {
    const f = Object.fromEntries(new URLSearchParams(opt.body)); kall.push([url, f]);
    const j = (o) => ({ ok: true, json: async () => o });
    if (url.endsWith('/createService')) return j({ success: true, serviceurl: 'https://services.arcgis.com/ORG/arcgis/rest/services/SkogIQ_x/FeatureServer', itemId: 'item1' });
    if (url.endsWith('/addToDefinition')) return j({ success: true });
    if (/\/items\/item1\/update$/.test(url)) return j({ success: true });
    if (url.endsWith('/deleteFeatures')) return j({ deleteResults: [] });
    if (url.endsWith('/addFeatures')) return j({ addResults: JSON.parse(f.features).map(() => ({ success: true })) });
    if (/FeatureServer$/.test(url)) return tjenesteFinnes ? j({ layers: [] }) : j({ error: { code: 400, message: 'Service not found' } });
    return { ok: false, status: 404, json: async () => ({ error: { code: 404, message: 'ukjent' } }) };
  };
  const klient = A.lagKlient({ hent }); const k = { portal: 'https://www.arcgis.com', token: 'tok', bruker: 'ola' };
  const r1 = await A.overfor(S, k, { klient, tid: 1 });
  assert.equal(r1.itemId, 'item1'); assert.equal(r1.antall.Bestand, 1); assert.equal(r1.antall.Veier, 1);
  const cs = kall.find(([u2]) => u2.endsWith('/createService')); assert.match(cs[0], /content\/users\/ola\/createService$/); assert.equal(JSON.parse(cs[1].createParameters).spatialReference.wkid, 4326);
  const ad = kall.find(([u2]) => u2.endsWith('/addToDefinition')); assert.match(ad[0], /\/rest\/admin\/services\/SkogIQ_x\/FeatureServer\/addToDefinition$/); assert.equal(JSON.parse(ad[1].addToDefinition).layers.length, 7);
  assert.ok(kall.every(([, f2]) => f2.token === 'tok' && f2.f === 'json'));
  // Andre gang: samme tjeneste, bare slett og legg til
  kall.length = 0; S.arcgis = r1; const r2 = await A.overfor(S, k, { klient, tid: 2 });
  assert.equal(r2.itemId, 'item1'); assert.ok(!kall.some(([u2]) => u2.endsWith('/createService'))); assert.equal(kall.filter(([u2]) => u2.endsWith('/deleteFeatures')).length, 7);
  // Slettet i ArcGIS: lager nytt lag
  kall.length = 0; tjenesteFinnes = false; await A.overfor(S, k, { klient, tid: 3 }); assert.ok(kall.some(([u2]) => u2.endsWith('/createService')));
  // Annen bruker: nytt lag
  tjenesteFinnes = true; kall.length = 0; await A.overfor(S, { ...k, bruker: 'kari' }, { klient, tid: 4 }); assert.ok(kall.some(([u2]) => /users\/kari\/createService$/.test(u2)));
  // Feilmelding fra ArcGIS
  await assert.rejects(() => A.lagKlient({ hent: async () => ({ ok: true, json: async () => ({ error: { code: 403, message: 'You do not have permissions', details: ['publish'] } }) }) }).opprettTjeneste(k, { navn: 'x', beskrivelse: '', utstrekning: A.utstrekning(S) }), /ArcGIS: You do not have permissions \(publish\)/);
  // Shapefile-pakke
  const zip = A.shapefilZip(S); const t = Buffer.from(zip).toString('latin1');
  for (const n of ['bestand.shp', 'bestand.dbf', 'bestand.prj', 'tiltak.shp', 'veier.shp', 'punkter.shp', 'eiendom.shp', 'miljo.shp', 'skader.shp', 'LES_MEG.txt']) assert.ok(t.includes(n), n);
});

test('SkogIQ Produksjon: planen lagres per bruker med versjon, tilgang bare for innkjøper og entreprenør, og hogstoppdrag blir drifter', async () => {
  const { lagProduksjonsplan, produksjonsplanApi } = await import('../produksjonsplan.js');
  const { EventEmitter } = await import('node:events');
  const pp = lagProduksjonsplan({ naa: () => 1e12 });
  assert.deepEqual(pp.hent('a@x.no'), { plan: null, versjon: 0, endret: null });
  assert.equal(pp.lagre('a@x.no', { plan: { lag: [] } }).status, 400, 'planen må ha drifter');
  const v1 = pp.lagre('a@x.no', { plan: { drifter: [{ id: 'd1' }] }, grunnVersjon: 0 }); assert.equal(v1.versjon, 1);
  const konflikt = pp.lagre('a@x.no', { plan: { drifter: [] }, grunnVersjon: 0 }); assert.equal(konflikt.status, 409, 'eldre grunnversjon gir konflikt'); assert.equal(konflikt.plan.drifter.length, 1);
  assert.equal(pp.lagre('a@x.no', { plan: { drifter: [] }, grunnVersjon: 1 }).versjon, 2);
  assert.equal(pp.hent('b@x.no').plan, null, 'andre brukere ser ikke planen');
  assert.ok(pp.eksport('a@x.no')); pp.slettBruker('a@x.no'); assert.equal(pp.eksport('a@x.no'), null);
  // HTTP: uten innlogging 401, uten rolle 403, ellers lagring og henting
  const kall = (metode, { u = 'a@x.no', tilgang = true, kropp } = {}) => new Promise((ok) => {
    const req = new EventEmitter(); req.method = metode; req.headers = {}; req.destroy = () => {};
    const res = { writeHead(s) { this.s = s; }, end(b) { ok({ status: this.s, j: JSON.parse(b) }); } };
    assert.equal(produksjonsplanApi(pp, { bruker: () => u, harTilgang: () => tilgang }, req, res, '/api/produksjon'), true);
    if (kropp !== undefined) { req.emit('data', Buffer.from(JSON.stringify(kropp))); req.emit('end'); }
  });
  assert.equal((await kall('GET', { u: null })).status, 401);
  assert.equal((await kall('GET', { tilgang: false })).status, 403);
  const lagret = await kall('PUT', { kropp: { plan: { drifter: [{ id: 'd9' }] }, grunnVersjon: 0 } }); assert.equal(lagret.status, 200); assert.equal(lagret.j.versjon, 1);
  const hentet = await kall('GET'); assert.equal(hentet.j.plan.drifter[0].id, 'd9'); assert.equal(hentet.j.bruker, 'a@x.no');
  assert.equal(produksjonsplanApi(pp, { bruker: () => 'a@x.no' }, { method: 'GET' }, {}, '/api/annet'), false);
  // Hogstoppdrag → drift med volum per sortiment
  const { driftFraOppdrag, leggInnDrifter } = await import('../js/tp/fra-skogiq.js'); const OP = await import('../js/oppdrag.js'); const { lagDemo } = await import('../js/demo.js');
  const S = lagDemo(2026); let n = 0; const nyId = (p) => `${p}${++n}`;
  const b = S.bestand.find((x) => (x.volumDaa || 0) > 10 && x.geometri) || S.bestand[0]; const t = { id: 'th', type: 'sluttavvirkning', aar: 2026 }; b.tiltak = [t];
  const { oppdrag: [o] } = OP.lagOppdrag(S, [{ bestand: b, tiltak: t }], { nyId, iAar: 2026 }); o.periode = { fra: '2026-12-01', til: '2027-03-01' };
  const d = driftFraOppdrag(S, o, { iAar: 2026, kilde: { type: 'plan', id: 'p:o' }, eiendom: 'Demogården' });
  const sum = Object.values(d.volum).reduce((s, v) => s + v, 0);
  assert.ok(sum > 0, 'drifta får volum'); assert.equal(d.hogstform, 'slutt'); assert.equal(d.tidligst, '2026-12-01'); assert.equal(d.frist, '2027-03-01');
  assert.ok(d.navn.startsWith('Demogården')); assert.ok(d.terreng >= 1 && d.terreng <= 5); assert.ok(d.middelstamme >= 0.03 && d.middelstamme <= 3);
  if (b.geometri) assert.ok(d.lat > 57 && d.lat < 72 && d.lon > 4 && d.lon < 32, 'koordinater i Norge');
  assert.equal(driftFraOppdrag(S, { ...o, type: 'planting' }), null, 'bare hogstoppdrag');
  const plan = { lag: [{ id: 'l1' }], drifter: [] };
  assert.deepEqual(leggInnDrifter(plan, [d], { nyId }), { nye: 1, oppdatert: 0 });
  plan.drifter[0].vegklasse = 4; plan.drifter[0].lag = 'l1';
  assert.deepEqual(leggInnDrifter(plan, [{ ...d, volum: { ...d.volum, gs: 1 } }], { nyId }), { nye: 0, oppdatert: 1 }, 'samme oppdrag oppdaterer drifta');
  assert.equal(plan.drifter.length, 1); assert.equal(plan.drifter[0].vegklasse, 4, 'det brukeren har satt, beholdes'); assert.equal(plan.drifter[0].volum.gs, 1);
});

test('NIBIO uten KML: flater fra SVG-kart og GetFeatureInfo kobles i rekkefølge, klippede figurer hentes i større utsnitt', async () => {
  const N = await import('../js/nibio-vektor.js'); const { placemarkGeometri } = await import('../js/kml.js');
  // To figurer i et 100 × 100 px utsnitt (EPSG:4326 for enkel regning: x = lon). B har et hull og tegnes også med symbolmønster.
  const gml = (fs) => `<msGMLOutput><lag_layer>${fs.map(([id, b]) => `<lag_feature><gml:boundedBy><gml:Box srsName="EPSG:4326"><gml:coordinates>${b[0]},${b[1]} ${b[2]},${b[3]}</gml:coordinates></gml:Box></gml:boundedBy><gid>${id}</gid><navn>F${id}</navn></lag_feature>`).join('')}</lag_layer></msGMLOutput>`;
  const sti = (d, fill = 'rgb(10%, 50%, 10%)') => `<path fill-rule="evenodd" fill="${fill}" d="${d}"/><path fill="none" stroke="rgb(0%,0%,0%)" d="${d}"/>`;
  const svg = (s) => `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><defs><clipPath id="c"><path d="M 0 0 L 100 0 L 100 100 Z"/></clipPath></defs>${s}</svg>`;
  const A = 'M 10 90 L 30 90 L 30 70 L 10 70 Z'; const B = 'M 50 50 L 90 50 L 90 10 L 50 10 Z M 60 40 L 80 40 L 80 20 L 60 20 Z';
  const s1 = svg(sti(A) + sti(B) + sti(B, 'url(#pattern-0)') + '<path fill="rgb(0%,0%,0%)" d="M 1 1 L 2 1 L 2 2 Z"/>');
  const g1 = gml([[11, [10, 10, 30, 30]], [12, [50, 50, 90, 90]]]);
  const kml = N.kmlFraSvgOgGml(s1, g1, { lag: 'lag', bbox: [0, 0, 100, 100], w: 100, h: 100, srs: 'EPSG:4326' });
  assert.deepEqual(N.kmlFraSvgOgGml.sist, { figurer: 2, stier: 4, placemarks: 2, ukoblet: 1 }, 'teksten/symbolet uten figur kobles ikke');
  const pm = [...kml.matchAll(/<Placemark>([\s\S]*?)<\/Placemark>/g)].map((m) => m[1]);
  assert.deepEqual(pm.map((p) => p.match(/<name>([^<]+)<\/name>/)[1]), ['lag.11', 'lag.12'], 'id fra gid, som i det gamle KML-navnet');
  const ga = placemarkGeometri(pm[0]); assert.deepEqual(ga.coordinates[0].map((p) => p.map(Math.round)).slice(0, 4), [[10, 10], [30, 10], [30, 30], [10, 30]]);
  const gb = placemarkGeometri(pm[1]); assert.equal(gb.type, 'Polygon'); assert.equal(gb.coordinates.length, 2, 'ringen inni blir hull, og mønsteret tegnet oppå gir ikke dobbel ring');
  // Bare omriss (MiS): omrisset brukes
  const s2 = svg(`<path fill="none" stroke="rgb(0%,0%,90%)" d="${A}"/>`);
  assert.equal(N.kmlFraSvgOgGml(s2, gml([[7, [10, 10, 30, 30]]]), { lag: 'lag', bbox: [0, 0, 100, 100], w: 100, h: 100, srs: 'EPSG:4326' }).match(/<Placemark>/g).length, 1);
  // URL-er og adapteren: en figur som går utenfor utsnittet, hentes i et større utsnitt; bare figurene i utsnittet beholdes
  const url = 'https://wms.nibio.no/cgi-bin/sr16?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=lag&STYLES=&SRS=EPSG:4326&BBOX=0,0,100,100&WIDTH=100&HEIGHT=100&FORMAT=kml';
  assert.ok(N.erNibioKml(url) && !N.erNibioKml(url.replace('kml', 'image/png')) && !N.erNibioKml('https://example.com/x?FORMAT=kml'));
  assert.match(N.svgUrl(url), /FORMAT=image%2Fsvg%2Bxml$/); assert.match(N.gfiUrl(url), /REQUEST=GetFeatureInfo&LAYERS=lag&QUERY_LAYERS=lag&WIDTH=100&HEIGHT=100&X=50&Y=50&RADIUS=bbox/);
  const kall = [];
  const hentTekst = async (u) => {
    kall.push(u); const bb = u.match(/BBOX=([^&]+)/)[1].split(',').map(Number);
    if (/GetFeatureInfo/.test(u)) return bb[2] > 100 ? gml([[11, [10, 10, 30, 30]], [13, [80, 10, 140, 30]], [99, [130, 60, 150, 80]]]) : gml([[11, [10, 10, 30, 30]], [13, [80, 10, 140, 30]]]);
    // Det store utsnittet: 0–152 (med marg), 152 px bredt; y fra -2 til 102
    const px = (x, y) => `${x - bb[0]} ${bb[3] - y}`;
    return svg(sti(`M ${px(10, 10)} L ${px(30, 10)} L ${px(30, 30)} L ${px(10, 30)} Z`) + sti(`M ${px(80, 10)} L ${px(140, 10)} L ${px(140, 30)} L ${px(80, 30)} Z`) + sti(`M ${px(130, 60)} L ${px(150, 60)} L ${px(150, 80)} L ${px(130, 80)} Z`));
  };
  const k2 = await N.hentNibioKml(url, hentTekst);
  assert.ok(kall.some((u) => /FORMAT=image%2Fsvg%2Bxml/.test(u) && /BBOX=-2.00,-2.00,142.00,102.00/.test(u)), kall.join('\n'));
  const p2 = [...k2.matchAll(/<Placemark>([\s\S]*?)<\/Placemark>/g)].map((m) => m[1]);
  assert.deepEqual(p2.map((p) => p.match(/<name>([^<]+)<\/name>/)[1]), ['lag.11', 'lag.13'], 'figur 99 er utenfor det opprinnelige utsnittet');
  assert.equal(Math.round(Math.max(...placemarkGeometri(p2[1]).coordinates[0].map((p) => p[0]))), 140, 'figur 13 er hel, ikke klippet ved 100');
  // Feilsvar sendes videre uendret
  const feil = '<?xml version="1.0"?><ServiceExceptionReport><ServiceException>Image size out of range</ServiceException></ServiceExceptionReport>';
  assert.equal(await N.hentNibioKml(url, async (u) => (/GetFeatureInfo/.test(u) ? gml([]) : feil)), feil);
});

test('Hogstformkalkulator: nåverdi etter skatt for flatehogst, skjerm, gruppe og bledning – skatt, påslag, rente og følsomhet', async () => {
  const H = await import('../js/hogstform.js'); const { lagDemo } = await import('../js/demo.js');
  const S = lagDemo(2026); const inn = S.innstillinger;
  const gammel = { id: 'g', nr: '1', treslag: 'G', bonitet: 17, alder: 92, volumDaa: 47.6, areal: 10 };
  const r = H.sammenlign(gammel, inn);
  assert.deepEqual(Object.keys(r.resultat), ['flate', 'skjerm', 'gruppe', 'bledning']);
  assert.equal(r.flateAar, 0, 'hogstmodent bestand hogges nå ved flatehogst'); assert.ok(r.omlop >= r.nedre, 'omløpet er aldri under PEFCs nedre aldersgrense');
  for (const x of Object.values(r.resultat)) { assert.ok(Number.isFinite(x.npv) && x.npv > 0); assert.equal(x.volum.length, 101); assert.ok(x.flyt.some((f) => f.m3 > 0)); }
  assert.equal(r.resultat.flate.diff, 0); assert.ok(Math.abs(r.resultat.skjerm.npvTotal - r.resultat.skjerm.npv * 10) < 1e-6, 'sum for bestandet = per daa × areal');
  assert.equal(r.beste, r.rangert[0]);
  // Første flatehogst tar hele volumet (etter svinn), skjermhogsten 65 %
  assert.ok(Math.abs(r.resultat.flate.flyt[0].m3 - 47.6) < 0.01); assert.ok(Math.abs(r.resultat.skjerm.flyt[0].m3 - 47.6 * 0.65) < 0.01);
  // Høyere skatt gir lavere nåverdi; næringsdrivende bruker egen sats
  const naering = H.sammenlign(gammel, inn, { eiertype: 'naering', skatt: 40 });
  assert.ok(naering.resultat.flate.npv < r.resultat.flate.npv && naering.resultat.bledning.npv < r.resultat.bledning.npv);
  assert.ok(Math.abs(naering.resultat.flate.flyt[0].kr / r.resultat.flate.flyt[0].kr - 0.6 / 0.78) < 1e-9, 'inntekt etter skatt skalerer med (1 − skatt)');
  // Påslag ved lukket hogst påvirker bare de lukkede formene
  const dyr = H.sammenlign(gammel, inn, { kostPaaslag: 120 });
  assert.equal(Math.round(dyr.resultat.flate.npv), Math.round(r.resultat.flate.npv)); assert.ok(dyr.resultat.bledning.npv < r.resultat.bledning.npv && dyr.resultat.skjerm.npv < r.resultat.skjerm.npv);
  const pris = H.sammenlign(gammel, inn, { prisPaaslag: 15 }); assert.ok(pris.resultat.gruppe.npv > r.resultat.gruppe.npv);
  // Høyere rente gir lavere nåverdi; tilskudd og skogfond gjør planting billigere
  assert.ok(H.sammenlign(gammel, inn, { rente: 5 }).resultat.flate.npv < r.resultat.flate.npv);
  assert.ok(H.sammenlign(gammel, inn, { tilskuddPlanting: 40 }).resultat.flate.npv > r.resultat.flate.npv);
  assert.ok(H.sammenlign(gammel, inn, { skogfond: false }).resultat.flate.npv < r.resultat.flate.npv);
  // Første lukkede inngrep kan settes
  const senere = H.sammenlign(gammel, inn, { forsteAar: 10 }); assert.equal(senere.resultat.bledning.flyt.find((f) => f.m3).aar, 10); assert.equal(senere.resultat.flate.flyt[0].aar, 0);
  // Ungt bestand: flatehogst venter til PEFC-alderen; varsel om gruppeomløp under nedre grense
  const ung = H.sammenlign({ id: 'u', nr: '2', treslag: 'G', bonitet: 14, alder: 50, volumDaa: 16.7, areal: 5 }, inn);
  assert.ok(ung.flateAar > 0 && ung.alder + ung.flateAar >= ung.nedre); assert.ok(ung.varsler.some((v) => /under PEFCs nedre aldersgrense/.test(v)));
  // Følsomhet og grenser for forutsetningene
  const f = H.folsomhet(gammel, inn); assert.equal(f.length, 9); assert.ok(f.every((x) => Object.keys(x.verdier).length === 4));
  const p = H.sikreForutsetninger({ gruppe: { grupper: 50, intervall: 0 }, skjerm: { aar: 0 } }); assert.equal(p.gruppe.grupper, 10); assert.equal(p.gruppe.intervall, 3); assert.equal(p.skjerm.aar, 2); assert.equal(p.bledning.uttak, 30);
});

test('Relaskopmåling: grunnflate og volum fra tellingen, sammendrag per bestand, oppdatering av volum og tilvekst, og angring', async () => {
  const R = await import('../js/relaskop.js'); const UI = await import('../js/relaskop-ui.js'); const { arligTilvekstDaa } = await import('../js/model.js');
  const b = { id: 'b1', nr: '1', treslag: 'G', bonitet: 17, alder: 92, volumDaa: 47.6, areal: 10, takstAar: new Date().getFullYear() };
  // Grunnflate = antall × faktor; grensetrær telles som en halv
  const m = R.beregn({ baf: 2, telling: { G: 14, F: 2, L: 0.5 }, hoyde: 22, hoydeType: 'over' }, b);
  assert.equal(m.antall, 16.5); assert.equal(m.grunnflateHa, 33); assert.equal(m.grunnflateDaa, 3.3);
  assert.equal(m.middelhoyde, Math.round(22 * 0.88 * 10) / 10); assert.equal(m.hoydeKilde, 'målt overhøyde');
  assert.ok(m.volumDaa > 20 && m.volumDaa < 35, `volum ${m.volumDaa}`);
  assert.equal(R.beregn({ baf: 2, telling: { G: 10 }, hoyde: 20, hoydeType: 'middel' }).middelhoyde, 20);
  assert.equal(R.beregn({ baf: 7, telling: { G: 10 } }).baf, R.STANDARD_BAF, 'ukjent faktor gir standard');
  assert.equal(R.beregn({ baf: 1, telling: { G: 10 } }, null).volumDaa, null, 'uten høyde og bestand: ikke volum');
  const uten = R.beregn({ baf: 1, telling: { G: 30 } }, b); assert.equal(uten.volumDaa, null, 'uten målt høyde: ikke volum, heller ikke fra planen'); assert.equal(uten.grunnflateHa, 30);
  assert.match(UI.resultatHtml({ baf: 1, telling: { G: 30, F: 0, L: 0 }, hoyde: '' }, b), /Registrer høyde for å få volum/);
  { // Bare målinger uten høyde: ingen volumforslag, kortet ber om høyde
    const S0 = { bestand: [b], registreringer: [{ id: 'u1', dato: new Date().toISOString(), kategori: R.KATEGORI, bestandId: 'b1', relaskop: { baf: 2, telling: { G: 12 }, hoyde: '' } }] };
    const s0 = R.sammendrag(S0, b); assert.equal(s0.n, 0); assert.equal(s0.utenHoyde, 1); assert.equal(R.forslag(S0, b), null);
    assert.match(UI.bestandKortHtml(S0, b), /mangler høyde og gir ikke volum/); assert.doesNotMatch(UI.bestandKortHtml(S0, b), /data-rk="vis-forslag"/);
  }
  // Sammendrag og forslag
  const S = { bestand: [b], registreringer: [] }; const naa = new Date().toISOString();
  assert.equal(R.sammendrag(S, b), null);
  for (const [g, f] of [[14, 2], [12, 3], [16, 1]]) S.registreringer.push({ id: `r${g}`, dato: naa, kategori: R.KATEGORI, bestandId: 'b1', relaskop: { baf: 2, telling: { G: g, F: f, L: 0 }, hoyde: 22, hoydeType: 'over' } });
  S.registreringer.push({ id: 'gml', dato: '2019-01-01T00:00:00Z', kategori: R.KATEGORI, bestandId: 'b1', relaskop: { baf: 2, telling: { G: 40 }, hoyde: 30 } });
  S.registreringer.push({ id: 'annen', dato: naa, kategori: R.KATEGORI, bestandId: 'b2', relaskop: { baf: 2, telling: { G: 40 }, hoyde: 30 } });
  S.registreringer.push({ id: 'utenH', dato: naa, kategori: R.KATEGORI, bestandId: 'b1', relaskop: { baf: 2, telling: { G: 30 }, hoyde: '' } });
  const sm = R.sammendrag(S, b);
  assert.equal(sm.n, 3, 'gamle målinger, andre bestand og målinger uten høyde regnes ikke med i volumet'); assert.equal(sm.utenHoyde, 1); assert.ok(sm.se > 0 && sm.sikker); assert.ok(sm.avvikPst < 0);
  assert.equal(sm.treslagAndel.G + sm.treslagAndel.F + sm.treslagAndel.L >= 0.99, true);
  const f = R.forslag(S, b); assert.equal(f.for.volumDaa, 47.6); assert.equal(f.etter.volumDaa, sm.volumDaa); assert.ok(f.etter.tilvekstDaa < f.for.tilvekstDaa, 'mindre volum gir mindre tilvekst');
  assert.equal(f.nyBonitet, R.bonitetFraHoyde(22, 92, 'G')); assert.ok(f.nyBonitet < 17);
  assert.match(R.meldingTekst(f), /3 relaskopmålinger i bestandet gir .* m³\/daa/);
  const h = UI.forslagHtml(f, b); assert.match(h, /Skal volumet og tilveksten for bestand 1 oppdateres/); assert.match(h, /data-rk="oppdater"/); assert.match(h, /data-rk-med="bonitet"/);
  // Oppdatering og angring
  const kopi = JSON.stringify(b);
  R.oppdaterBestand(S, b, { treslag: true, bonitet: false });
  assert.equal(b.volumDaa, sm.volumDaa); assert.equal(b.bonitet, 17, 'bonitet endres bare når det er valgt'); assert.deepEqual(b.treslagAndel, sm.treslagAndel); assert.equal(b.hoyde, sm.middelhoyde);
  assert.ok(Math.abs(arligTilvekstDaa(b) - f.etter.tilvekstDaa) < 1e-9); assert.match(b.merknad, /Oppdatert fra 3 relaskopmålinger/); assert.ok(b.ekstra.RELASKOP);
  assert.match(UI.bestandKortHtml(S, b), /Angre oppdateringen/);
  assert.ok(R.angre(b)); const etter = JSON.parse(JSON.stringify(b)); delete etter.endret; assert.deepEqual(etter, JSON.parse(kopi), 'angring gir bestandet tilbake');
  assert.equal(R.angre(b), false);
  R.oppdaterBestand(S, b, { bonitet: true }); assert.equal(b.bonitet, f.nyBonitet);
  // Grunnflate registrert direkte (hurtigregistreringen i bestandspanelet)
  const dir = R.beregn({ grunnflate: 28, hoyde: 22, hoydeType: 'over' }, b);
  assert.equal(dir.kilde, 'direkte'); assert.equal(dir.grunnflateHa, 28); assert.ok(dir.volumDaa > 20 && dir.volumDaa < 30); assert.equal(dir.hovedtreslag, 'G');
  assert.equal(R.beregn({ grunnflate: 28, telling: { G: 5 }, baf: 2 }, b).grunnflateHa, 10, 'telling går foran direkte grunnflate');
  assert.equal(R.beregn({ grunnflate: 28 }, b).volumDaa, null, 'høyde kreves også ved direkte grunnflate');
  assert.match(UI.tekstFor({ grunnflate: 28, hoyde: 22, hoydeType: 'over' }, b), /^Grunnflate 28 m²\/ha → .* m³\/daa · overhøyde 22 m$/);
  assert.ok(R.planVolumNaa(b) > 0);
  const hh = UI.hurtigHtml(b); assert.match(hh, /<details class="rk-hurtig"/); assert.match(hh, /Registrer grunnflate og høyde/); assert.match(hh, /data-rkh-felt="grunnflate"/); assert.match(hh, /data-rkh-felt="hoyde"/); assert.match(hh, /Tell med relaskop i stedet/);
  // Skjemaet: telling med knapper
  const mm = UI.nyMaaling(); const klikk = (sel) => UI.handterKlikk({ target: { closest: (s) => (s === sel.split('=')[0] + ']' || sel.startsWith(s.slice(0, -1)) ? { dataset: Object.fromEntries([[sel.match(/data-([a-z-]+)/)[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase()), sel.match(/"([^"]+)"/)[1]]]) } : null) } }, mm);
  assert.ok(klikk('[data-rk-tell="G|1"]')); assert.ok(klikk('[data-rk-tell="G|0.5"]')); assert.equal(mm.telling.G, 1.5);
  assert.ok(klikk('[data-rk-tell="G|-1"]')); klikk('[data-rk-tell="G|-1"]'); assert.equal(mm.telling.G, 0, 'aldri under null');
  assert.match(UI.skjemaHtml(mm, b), /data-rk-baf="2" aria-pressed="true"/);
  assert.match(UI.tekstFor({ baf: 2, telling: { G: 10, F: 0, L: 0 }, hoyde: 20, hoydeType: 'over' }, b), /^Relaskop 2: 10 trær/);
});

test('Tegn traktorvei og sti: festing til eksisterende linjer og innlegging i veiregisteret', async () => {
  const T = await import('../js/tegn-linje.js'); const { lengdeM } = await import('../js/veier.js');
  const S = {}; let n = 0; const nyId = (p) => `${p}${++n}`;
  assert.equal(T.leggTilLinje(S, 'sti', [[10.5, 60.1]], { nyId }), null, 'minst to punkter');
  assert.throws(() => T.leggTilLinje(S, 'motorvei', [[10.5, 60.1], [10.51, 60.1]], { nyId }));
  const tv = T.leggTilLinje(S, 'traktorvei', [[10.5, 60.1], [10.5, 60.1], [10.505, 60.1]], { nyId, dato: '2026-12-02' });
  assert.equal(tv.liste, 'veier'); assert.equal(S.veier.veier.length, 1); assert.equal(S.veier.veier[0].klasse, 7); assert.equal(S.veier.veier[0].kilde, 'tegnet');
  assert.equal(S.veier.veier[0].geometri.coordinates.length, 2, 'like punkter etter hverandre fjernes'); assert.equal(tv.navn, 'Traktorvei 1');
  assert.ok(Math.abs(tv.lengde - Math.round(lengdeM(tv.geometri))) < 1 && tv.lengde > 250 && tv.lengde < 300);
  const st = T.leggTilLinje(S, 'sti', [[10.5, 60.1], [10.5, 60.102]], { nyId }); assert.equal(st.liste, 'stier'); assert.equal(S.veier.stier.length, 1); assert.equal(st.navn, 'Sti 1');
  assert.equal(T.leggTilLinje(S, 'sti', [[10.6, 60.1], [10.6, 60.102]], { nyId }).navn, 'Sti 2');
  // Festing: punkt 3 m fra traktorveien festes til den, punkt 50 m unna gjør ikke
  const naer = T.festPunkt([10.5025, 60.10003], S.veier); assert.ok(naer.festet); assert.ok(Math.abs(naer.punkt[1] - 60.1) < 1e-6);
  assert.equal(T.festPunkt([10.5025, 60.1005], S.veier).festet, false);
  assert.ok(T.festPunkt([10.50002, 60.1015], S.veier).festet, 'festes også til stier');
  assert.ok(T.festPunkt([10.7, 60.2], null).festet === false);
  // Veiregisteret beholder tegnede linjer når FKB-data hentes på nytt
  const { slaaInnFkb } = await import('../js/veier.js');
  slaaInnFkb(S.veier, { traktorveier: [], stier: [] }, nyId);
  assert.equal(S.veier.veier.length, 1); assert.equal(S.veier.stier.length, 2);
});

test('Nøkkelbiotop i eller inntil bestandet: andel, avstand og om bestandet kan hogges', async () => {
  const M = await import('../js/mis-bestand.js');
  const firkant = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  const b = { id: 'b', nr: '1', areal: 20, geometri: firkant(10.5, 60.1, 10.502, 60.101), tiltak: [] };
  const S = (o) => ({ pefc: { objekter: o } });
  const nb = (g, type = 'noekkelbiotop') => ({ id: Math.random().toString(36), type, navn: 'Nøkkelbiotop (MiS 1)', geometri: g });
  assert.equal(M.misForBestand(S([]), b), null);
  assert.equal(M.misForBestand(S([nb(firkant(10.6, 60.2, 10.601, 60.201))]), b), null, 'langt unna');
  // Hele bestandet i figuren
  const hel = M.misForBestand(S([nb(firkant(10.4999, 60.0999, 10.5021, 60.1011))]), b);
  assert.equal(hel.status, 'nei'); assert.equal(hel.kanHogges, 'Nei'); assert.ok(hel.andel > 0.99); assert.match(hel.tekst, /PEFC kravpunkt 22/);
  // 30 % av bestandet
  const del = M.misForBestand(S([nb(firkant(10.4999, 60.0999, 10.5006, 60.1011))]), b);
  assert.equal(del.status, 'delvis'); assert.ok(Math.abs(del.andel - 0.3) < 0.05, `andel ${del.andel}`); assert.ok(Math.abs(del.daa - 6) < 1); assert.match(del.tekst, /kan hogges/);
  // Inntil: ca. 15 m øst for bestandet
  const inntil = M.misForBestand(S([nb(firkant(10.50227, 60.1, 10.503, 60.101))]), b);
  assert.equal(inntil.status, 'hensyn'); assert.equal(inntil.kanHogges, 'Ja, med hensyn'); assert.ok(inntil.inntil[0].avstandM > 10 && inntil.inntil[0].avstandM < 20); assert.match(inntil.tekst, /\d+ m fra bestandet/);
  assert.equal(M.misForBestand(S([nb(firkant(10.5025, 60.1, 10.503, 60.101))]), b), null, 'mer enn 25 m unna');
  // BVO behandles som nøkkelbiotop; verneområder håndteres andre steder
  assert.equal(M.misForBestand(S([nb(firkant(10.4999, 60.0999, 10.5021, 60.1011), 'bvo')]), b).status, 'nei');
  assert.equal(M.misForBestand(S([nb(firkant(10.4999, 60.0999, 10.5021, 60.1011), 'vern')]), b), null);
  // Miljøfigur uten MiS-data, og varsel om planlagt hogst
  assert.equal(M.misForBestand(S([]), { ...b, miljo: true }).status, 'nei');
  const medHogst = M.misForBestand(S([nb(firkant(10.4999, 60.0999, 10.5021, 60.1011))]), { ...b, tiltak: [{ type: 'sluttavvirkning', status: 'planlagt' }] });
  assert.match(medHogst.advarselHogst, /planlagt sluttavvirkning/);
  const h = M.misHtml(medHogst); assert.match(h, /mis-nei/); assert.match(h, /Kan hogges: <b>Nei<\/b>/); assert.match(h, /data-mis="vis"/);
  assert.doesNotMatch(M.misHtml(del, { knapp: false }), /data-mis/); assert.equal(M.misHtml(null), '');
});

test('Nøkkelbiotop: liten overlapp i kanten regnes som hensyn, ikke delvis', async () => {
  const M = await import('../js/mis-bestand.js');
  const firkant = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  const b = { id: 'b', nr: '1', areal: 20, geometri: firkant(10.5, 60.1, 10.502, 60.101), tiltak: [] };
  const kant = M.misForBestand({ pefc: { objekter: [{ type: 'noekkelbiotop', geometri: firkant(10.50195, 60.1, 10.503, 60.101) }] } }, b);
  assert.equal(kant.status, 'hensyn'); assert.match(kant.tittel, /kanten/); assert.ok(kant.andel > 0 && kant.andel < 0.05);
});

test('Hva er her: alle objekter fra planen i et punkt – flater, linjer og punkter med toleranse', async () => {
  const K = await import('../js/kartinfo.js');
  const firkant = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  const p = [10.501, 60.1005];
  const S = {
    bestand: [{ id: 'b1', nr: '7', treslag: 'G', bonitet: 14, alder: 60, volumDaa: 20, areal: 20, geometri: firkant(10.5, 60.1, 10.502, 60.101) }],
    pefc: { objekter: [
      { type: 'noekkelbiotop', navn: 'Nøkkelbiotop (MiS 9)', kilde: 'offentlig', geometri: firkant(10.5008, 60.1003, 10.5012, 60.1007) },
      { type: 'vann', navn: 'Bekk', geometri: { type: 'LineString', coordinates: [[10.50105, 60.0995], [10.50105, 60.1015]] } },
      { type: 'rovfuglreir', navn: 'Hønsehaukreir', geometri: { type: 'Point', coordinates: [10.5011, 60.1005] } },
      { type: 'kulturminne', navn: 'Langt unna', geometri: firkant(10.6, 60.2, 10.601, 60.201) },
    ] },
    veier: { veier: [{ id: 'v1', navn: 'Traktorvei 1', klasse: 7, lengde: 200, status: 'eksisterende', kilde: 'tegnet', geometri: { type: 'LineString', coordinates: [[10.5009, 60.1], [10.5009, 60.101]] } }],
      stier: [{ id: 's1', navn: 'Sti 1', lengde: 100, kilde: 'tegnet', geometri: { type: 'LineString', coordinates: [[10.5, 60.10052], [10.502, 60.10052]] } }], punkter: [] },
    registreringer: [{ id: 'r1', kategori: 'Relaskopmåling', tekst: 'Grunnflate 28', lat: 60.10051, lon: 10.50101, dato: '2026-12-02T10:00:00Z' }],
    skifteplan: { skifter: [{ id: 'sk1', nr: '3', areal: 4, geometri: firkant(10.5005, 60.1002, 10.5015, 60.1008) }] },
    markslag: [{ id: 'm1', kategori: 'produktiv', areal: 20, geometri: firkant(10.5, 60.1, 10.502, 60.101) }],
  };
  const alle = K.objekterIPunkt(S, p, { toleranse: 15 });
  const typer = alle.map((x) => x.type);
  for (const t of ['bestand', 'noekkelbiotop', 'vann', 'rovfuglreir', 'vei', 'sti', 'registrering', 'skifte', 'markslag']) assert.ok(typer.includes(t), `mangler ${t}: ${typer}`);
  assert.ok(!alle.some((x) => x.tittel === 'Langt unna'));
  const b = alle.find((x) => x.type === 'bestand'); assert.equal(b.tittel, 'Bestand 7'); assert.match(b.under, /Gran · G14/); assert.equal(b.mis.status, 'delvis'); assert.ok(b.detaljer.some(([k, v]) => k === 'Kan hogges' && v === 'Delvis'));
  // Toleranse: med 1 m er linjer/punkter 5–7 m unna ikke med, flatene fortsatt
  const smal = K.objekterIPunkt(S, p, { toleranse: 1 }).map((x) => x.type);
  assert.ok(smal.includes('bestand') && smal.includes('noekkelbiotop') && !smal.includes('vei') && !smal.includes('rovfuglreir'));
  assert.ok(K.objekterIPunkt(S, p, { utelat: new Set(['bestand', 'markslag', 'reg']) }).every((x) => !['bestand', 'markslag', 'registrering'].includes(x.type)));
  assert.ok(Math.abs(K.avstandM([10.5, 60.1], { type: 'Point', coordinates: [10.5, 60.1009] }) - 99.5) < 1);
  assert.ok(Math.abs(K.meterPerPiksel(60, 15) - 2.39) < 0.01);
  const h = K.listeHtml(alle, { knapper: (x) => (x.type === 'vei' ? '<button data-x>Veier</button>' : '') });
  assert.equal((h.match(/<details class="ki-rad/g) || []).length, alle.length); assert.match(h, /ki-mis-delvis/); assert.match(h, /<button data-x>Veier<\/button>/);
  assert.equal(K.listeHtml([]), '');
});

test('Nødlenke for nytt passord til administrator (ADMIN_TILBAKESTILL)', async () => {
  const { lagInnlogging, nodLenkeForAdmin } = await import('../auth.js');
  const inn = lagInnlogging({ registrering: true, bruker: 'Sjef@Example.no', passord: 'gammelt-pw-1', admin: 'annen@example.no' });
  const { VILKAR } = await import('../js/personvern.js');
  inn.registrer('1', { bruker: 'vanlig@example.no', passord: 'bjork-og-gran-3', navn: 'V', vilkar: VILKAR.versjon, roller: ['skogeier'] });
  const r = nodLenkeForAdmin(inn, ' SJEF@example.no ', 'https://skogiq.test/');
  assert.ok(r.ok); assert.equal(r.bruker, 'sjef@example.no'); const m = r.lenke.match(/^https:\/\/skogiq\.test\/logginn\.html#tilbakestill=([\w-]{20,})$/); assert.ok(m, r.lenke);
  assert.ok(inn.tilbakestill(m[1], 'helt-nytt-pw-9').ok); assert.ok(inn.sjekk('1', 'sjef@example.no', 'helt-nytt-pw-9').ok);
  assert.match(inn.tilbakestill(m[1], 'enda-nyere-pw-9').feil, /ugyldig|utløpt/, 'kan brukes én gang');
  assert.match(nodLenkeForAdmin(inn, 'vanlig@example.no', 'https://x').feil, /ikke administrator/);
  assert.match(nodLenkeForAdmin(inn, 'ukjent@example.no', 'https://x').feil, /Finner ikke/);
  assert.match(nodLenkeForAdmin(lagInnlogging({ bruker: 'a', passord: 'b' }), 'a', 'https://x').feil, /APP_REGISTRERING/);
});

test('Administratornivåer: bare hovedadministrator kan gi og fjerne admin, utnevnte admin kan ikke gi det videre', async () => {
  const { lagInnlogging } = await import('../auth.js');
  const { VILKAR } = await import('../js/personvern.js');
  const inn = lagInnlogging({ registrering: true, bruker: 'trond', passord: 'hoved-passord-1', admin: 'eier2@example.no' });
  for (const [u, pw] of [['kari@example.no', 'gran-og-bjork-1'], ['ola@example.no', 'furu-og-osp-22'], ['per@example.no', 'lerk-og-hegg-3']]) inn.registrer('1', { bruker: u, passord: pw, navn: u, vilkar: VILKAR.versjon, roller: ['skogeier'] });
  inn.lager.lagre({ navn: 'eier2@example.no', epost: 'eier2@example.no', rolle: 'bruker', opprettet: 1 }); // APP_ADMIN-navn er reservert ved registrering
  assert.equal(inn.erHovedadmin('trond'), true); assert.equal(inn.erHovedadmin('eier2@example.no'), true); assert.equal(inn.erHovedadmin('kari@example.no'), false);
  // Hovedadmin utnevner Kari
  assert.ok(inn.endreBruker('trond', 'kari@example.no', 'admin').ok); assert.equal(inn.erAdmin('kari@example.no'), true); assert.equal(inn.erHovedadmin('kari@example.no'), false);
  const kari = inn.meg('kari@example.no'); assert.equal(kari.admin, true); assert.equal(kari.hovedadmin, false);
  // Kari kan ikke gi admin videre, ikke fjerne admin, og ikke røre andre administratorer
  assert.match(inn.endreBruker('kari@example.no', 'ola@example.no', 'admin').feil, /hovedadministrator/); assert.equal(inn.erAdmin('ola@example.no'), false);
  assert.ok(inn.endreBruker('trond', 'per@example.no', 'admin').ok);
  assert.match(inn.endreBruker('kari@example.no', 'per@example.no', 'fjern-admin').feil, /hovedadministrator/);
  for (const h of ['sperr', 'slett', 'lenke']) assert.equal(inn.kanEndre('kari@example.no', 'per@example.no', h).status, 403, h);
  for (const h of ['sperr', 'slett', 'lenke', 'fjern-admin']) assert.equal(inn.kanEndre('kari@example.no', 'trond', h).status, 403, `hovedadmin ${h}`);
  // …men kan fortsatt administrere vanlige brukere
  assert.ok(inn.kanEndre('kari@example.no', 'ola@example.no', 'lenke').ok); assert.ok(inn.endreBruker('kari@example.no', 'ola@example.no', 'sperr').ok); assert.ok(inn.endreBruker('kari@example.no', 'ola@example.no', 'aapne').ok);
  // Hovedadmin kan fjerne admin og administrere utnevnte admin, men ikke en annen hovedadmin
  assert.ok(inn.kanEndre('trond', 'kari@example.no', 'lenke').ok); assert.ok(inn.endreBruker('trond', 'per@example.no', 'fjern-admin').ok); assert.equal(inn.erAdmin('per@example.no'), false);
  assert.equal(inn.kanEndre('trond', 'eier2@example.no', 'slett').status, 403);
  // Vanlige brukere kan ingenting
  assert.equal(inn.kanEndre('ola@example.no', 'per@example.no', 'sperr').status, 403);
  // Uten APP_BRUKER/APP_ADMIN er den eldste administratoren hovedadministrator
  let t = 1000; const uten = lagInnlogging({ registrering: true, naa: () => t });
  for (const u of ['ane@example.no', 'bjarne@example.no']) { t += 1000; uten.registrer('2', { bruker: u, passord: 'gran-tre-1234', navn: u, vilkar: VILKAR.versjon, roller: ['skogeier'] }); uten.lager.lagre({ ...uten.lager.hent(u), rolle: 'admin' }); }
  assert.equal(uten.erHovedadmin('ane@example.no'), true); assert.equal(uten.erHovedadmin('bjarne@example.no'), false);
});

test('Tømmersalg (beta): referanse, læring fra oppgjør og råd om kjøper', async () => {
  const T = await import('../js/tommerraad.js'); const { STANDARD_INNSTILLINGER: inn } = await import('../js/model.js');
  // Referanseprisene gir planens snittpris for sluttavvirkning med vanlig sagandel
  const p = T.referansePriser(inn);
  assert.ok(Math.abs(0.6 * p.gs + 0.4 * p.gm - inn.pris.G) < 1e-6 && Math.abs(0.5 * p.fs + 0.5 * p.fm - inn.pris.F) < 1e-6 && p.lm === inn.pris.L);
  assert.ok(T.referanseDrift('sluttavvirkning', 'G', { bratt: 2, fukt: 3 }, inn) > T.referanseDrift('sluttavvirkning', 'G', {}, inn), 'bratt og vått gir dyrere drift');
  assert.equal(T.referanseDrift('lukkethogst', 'G', {}, inn), inn.drift.G + inn.lukketTillegg);
  const b = { id: 'x1', nr: '7', treslag: 'G', bonitet: 17, alder: 92, volumDaa: 30, areal: 10, tiltak: [{ id: 'h', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] };
  const S = { bestand: [b], tommeroppgjor: [] };
  const a0 = T.anbefaling(S, b, { iAar: 2026, idag: '2026-12-05' });
  assert.equal(a0.type, 'ingen'); assert.ok(a0.ref.netto > 0 && a0.salg.planlagt && a0.salg.sortiment.gs > a0.salg.sortiment.gm);
  assert.ok(a0.rader.every((r) => r.vekt === 0 && r.avvik === 0 && r.netto === a0.ref.netto), 'uten data: alle kjøpere er lik planen');
  // Rensing og sjekk
  assert.equal(T.sjekkOppgjor(T.rensOppgjor({ sortiment: { gs: { m3: 10, pris: 700 } } })), 'Oppgi kjøper');
  assert.equal(T.sjekkOppgjor(T.rensOppgjor({ kjoper: 'X', sortiment: { gs: { m3: 10 } } })), 'Oppgi pris for hvert sortiment med volum');
  const r = T.rensOppgjor({ kjoper: '  Viken Skog ', kilde: 'tull', salgsform: 'rot', hogst: 'x', dato: 'i går', sortiment: { fs: { m3: '50', pris: 650 }, gs: { m3: 0, pris: 1 } }, terreng: { bratt: 9 } });
  assert.equal(r.kjoper, 'Viken Skog'); assert.equal(r.kilde, 'oppgjor'); assert.equal(r.hogst, 'sluttavvirkning'); assert.equal(r.treslag, 'F');
  assert.deepEqual(Object.keys(r.sortiment), ['fs']); assert.equal(r.terreng.bratt, null); assert.match(r.dato, /^\d{4}-\d{2}-\d{2}$/);
  // Avvik mot planen: rotsalg trekker ingen drift; leveranse uten drift bruker modellert drift (bare prisen sammenlignes)
  const ref = T.referanseNetto({ gs: 100 }, { inn });
  assert.ok(Math.abs(T.vurderOppgjor(T.rensOppgjor({ kjoper: 'A', sortiment: { gs: { m3: 100, pris: p.gs } } }), inn).avvik) < 1e-9);
  assert.ok(Math.abs(T.vurderOppgjor(T.rensOppgjor({ kjoper: 'A', salgsform: 'rot', sortiment: { gs: { m3: 100, pris: ref.perM3 + 25 } } }), inn).avvik - 25) < 1e-9);
  // Læring: Viken har gitt klart bedre netto i lignende skog, AT dårligere, Allskog bare i bratt furu-tynning
  const ny = (kjoper, dato, gs, gm, drift, felt = {}) => T.nyttOppgjor(S, b, { kjoper, dato, sortiment: { gs: { m3: 180, pris: gs }, gm: { m3: 120, pris: gm } }, drift, ...felt });
  S.tommeroppgjor = [ny('Viken Skog', '2026-03-01', 800, 450, 170), ny('Viken Skog', '2025-09-01', 790, 445, 175), ny('AT Skog', '2026-02-01', 720, 420, 190), ny('AT Skog', '2025-05-01', 725, 420, 185),
    T.rensOppgjor({ kjoper: 'Allskog', dato: '2026-06-01', hogst: 'tynning', treslag: 'F', terreng: { bratt: 2 }, sortiment: { fm: { m3: 100, pris: 520 } }, drift: 200 })];
  const a = T.anbefaling(S, b, { iAar: 2026, idag: '2026-12-05' });
  assert.equal(a.best.navn, 'Viken Skog'); assert.equal(a.nest.navn, 'AT Skog'); assert.equal(a.type, 'tydelig', a.raad);
  assert.ok(a.best.avvik > 0 && a.nest.avvik < 0 && a.best.netto > a.ref.netto);
  const allskog = a.rader.find((x) => x.navn === 'Allskog'); assert.ok(!allskog.relevant && allskog.vekt < 0.2 * a.best.vekt, 'ulik skog teller lite');
  assert.ok(a.rader.find((x) => x.navn === 'Moelven').vekt === 0, 'kjøpere uten data er med');
  // Et eldre oppgjør teller mindre enn et ferskt, et tilbud mindre enn et oppgjør
  const o = S.tommeroppgjor[0]; const mal = { treslag: 'G', hogst: 'sluttavvirkning', terreng: {} };
  assert.ok(Math.abs(T.vekt({ ...o, dato: '2024-12-05' }, mal, '2026-12-05') - 0.5 * T.vekt({ ...o, dato: '2026-12-05' }, mal, '2026-12-05')) < 0.01);
  assert.ok(T.vekt({ ...o, kilde: 'tilbud' }, mal, '2026-12-05') < T.vekt(o, mal, '2026-12-05'));
  // Liten forskjell gir «innhent tilbud»
  S.tommeroppgjor = [ny('Viken Skog', '2026-03-01', 760, 430, 180), ny('AT Skog', '2026-03-01', 758, 430, 180)];
  assert.equal(T.anbefaling(S, b, { iAar: 2026, idag: '2026-12-05' }).type, 'usikker');
  // Profil og tilbud fra Del med tømmerkjøper
  const prof = T.kjoperProfil(S, { iAar: 2026, idag: '2026-12-05' }); assert.equal(prof.length, 2); assert.ok(prof[0].grupper.gran && !prof[0].grupper.tynning);
  S.tommerdeling = [{ id: 'd1', bestand: ['x1'], salgsform: 'leveranse', ta: {}, laget: '2026-10-01', mottakere: [{ id: 'm1', firma: 'Moelven' }], valgt: 'm1',
    svar: [{ mottakerId: 'm1', firma: 'Moelven', mottatt: '2026-10-10T10:00:00Z', priser: { gs: 820, gm: 460 }, drift: 170 }, { mottakerId: 'm2', firma: 'Fast', fastSum: 100000, priser: {} }] }];
  const fra = T.tilbudFraDelinger(S, { iAar: 2026 }); assert.equal(fra.length, 1, 'fast sum uten priser kan ikke sammenlignes');
  assert.equal(fra[0].kilde, 'kontrakt'); assert.equal(fra[0].dato, '2026-10-10'); assert.ok(fra[0].fraDeling);
  assert.equal(T.anbefaling(S, b, { iAar: 2026, idag: '2026-12-05' }).best.navn, 'Moelven');
  // Ikke noe å selge: ingen råd
  assert.equal(T.anbefaling(S, { id: 'u', treslag: 'G', areal: 5, volumDaa: 0, alder: 5, tiltak: [] }, { iAar: 2026 }), null);
});

test('Tømmersalg: felles læring med samtykke, dataminimering, terskler og råd fra felles data', async () => {
  const TP = await import('../tommerpriser.js'); const T = await import('../js/tommerraad.js');
  const naa = Date.parse('2026-12-05T12:00:00Z');
  const opp = (kjoper, dato, gs, felt = {}) => ({ id: `o${Math.random().toString(36).slice(2, 8)}`, kjoper, dato, kilde: 'oppgjor', salgsform: 'leveranse', hogst: 'sluttavvirkning', treslag: 'G', terreng: { bratt: 0, fukt: 1 }, sortiment: { gs: { m3: 180, pris: gs }, gm: { m3: 120, pris: 430 } }, drift: 180, ...felt });
  // Dataminimering: ingen priser, dato, bestand eller eiendom lagres
  const r = TP.lagreBidrag({ ...opp('viken skog', '2026-05-10', 780), bestandId: 'b1', merknad: 'Ola', eiendom: 'x' }, { landsdel: 'ost', naa });
  assert.deepEqual(Object.keys(r).sort(), ['avvik', 'gruppe', 'id', 'kjoper', 'kvartal', 'landsdel', 'm3', 'terreng']);
  assert.equal(r.kjoper, 'Viken Skog'); assert.equal(r.kvartal, '2026-K2'); assert.equal(r.gruppe, 'G-S'); assert.equal(r.terreng, 'L'); assert.equal(r.m3, 300);
  // Avvises: ukjent kjøper (fritekst), tilbud, urimelige priser, for gammelt, ugyldig landsdel blir null
  assert.equal(TP.lagreBidrag(opp('Ola Hansen', '2026-05-10', 780), { naa }), null);
  assert.equal(TP.lagreBidrag(opp('AT Skog', '2026-05-10', 780, { kilde: 'tilbud' }), { naa }), null);
  assert.equal(TP.lagreBidrag(opp('AT Skog', '2026-05-10', 5000), { naa }), null);
  assert.equal(TP.lagreBidrag(opp('AT Skog', '2022-01-10', 780), { naa }), null);
  assert.equal(TP.lagreBidrag(opp('AT Skog', '2026-05-10', 780), { landsdel: 'mars', naa }).landsdel, null);
  // Samtykke kreves, og trekk sletter alt
  const tp = TP.lagTommerpriser({ naa: () => naa, publiser: true });
  assert.equal(tp.del('u0', { bidrag: [opp('AT Skog', '2026-05-10', 780)] }).status, 403);
  // 5 skogeiere for Viken (bedre) og AT (dårligere), 4 for Allskog (for få)
  for (let i = 0; i < 5; i++) tp.del(`u${i}`, { samtykke: TP.SAMTYKKE_VERSJON, planId: 'p', landsdel: 'ost', bidrag: [opp('Viken Skog', '2026-04-10', 800 + i), opp('AT Skog', '2026-03-10', 740 - i), ...(i < 4 ? [opp('Allskog', '2026-05-10', 900)] : [])] });
  // Én skogeier med mange ekstreme oppgjør teller ikke mer enn de andre
  tp.del('u9', { samtykke: TP.SAMTYKKE_VERSJON, planId: 'p', landsdel: 'ost', bidrag: Array.from({ length: 50 }, () => opp('AT Skog', '2026-02-10', 1500)) });
  // Inneværende kvartal publiseres ikke
  tp.del('u8', { samtykke: TP.SAMTYKKE_VERSJON, planId: 'p', landsdel: 'ost', bidrag: [opp('Viken Skog', '2026-11-20', 300)] });
  const st = tp.statistikk(); assert.equal(st.publisert, true);
  const celle = st.celler.filter((c) => c.celle === 'ost|G-S|L');
  assert.deepEqual(celle.map((c) => c.kjoper), ['AT Skog', 'Viken Skog'], 'Allskog har bare 4 skogeiere');
  const viken = celle.find((c) => c.kjoper === 'Viken Skog'); const at = celle.find((c) => c.kjoper === 'AT Skog');
  assert.ok(viken.rel > 0 && at.rel < 0 && viken.rel % 5 === 0 && viken.rel === -at.rel, JSON.stringify(celle));
  assert.equal(viken.bidrag, '5–9'); assert.ok(!st.celler.some((c) => 'avvik' in c || 'pris' in c || 'n' in c), 'ingen prisnivå eller nøyaktig antall');
  assert.ok(st.celler.some((c) => c.celle === '*') && st.celler.some((c) => c.celle === 'ost'));
  assert.ok(viken.rel <= 100, 'ekstreme verdier kappes og hver skogeier teller likt');
  // Publisering av: ingen tall ut
  const av = TP.lagTommerpriser({ naa: () => naa }); av.del('u1', { samtykke: TP.SAMTYKKE_VERSJON, bidrag: [opp('AT Skog', '2026-03-10', 780)] });
  assert.deepEqual(av.statistikk().celler, []); assert.equal(av.statistikk().publisert, false);
  // Trekk og sletting av konto
  assert.equal(tp.mine('u1').antall, 3); tp.trekk('u1'); assert.deepEqual(tp.mine('u1'), { samtykke: null, antall: 0 });
  assert.equal(tp.eksport('u2').bidrag.p.length, 3); tp.slettBruker('u2'); assert.equal(tp.eksport('u2'), null);
  // Grense per bruker
  assert.equal(tp.del('u7', { samtykke: TP.SAMTYKKE_VERSJON, bidrag: Array.from({ length: 400 }, (_, i) => opp('AT Skog', '2026-03-10', 700 + (i % 50))) }).delt, TP.REGLER.maksPerBruker);
  // Klienten: bare egne oppgjør og kontrakter med kjent kjøper deles, uten merknad og bestand
  const S = { planId: 'p1', eiendom: { kommunenr: '3401' }, tommeroppgjor: [T.rensOppgjor({ ...opp('Viken Skog', '2026-04-10', 800), merknad: 'hemmelig', bestandId: 'b1' }), T.rensOppgjor(opp('Per Persen', '2026-04-10', 800)), T.rensOppgjor(opp('AT Skog', '2026-04-10', 800, { kilde: 'tilbud' }))] };
  const bid = T.bidragFra(S); assert.equal(bid.length, 1); assert.equal(bid[0].merknad, undefined); assert.equal(bid[0].bestandId, undefined);
  assert.equal(T.landsdelFor(S), 'ost'); assert.equal(T.landsdelFor({ eiendom: { kommunenr: '4601' } }), 'vest'); assert.equal(T.landsdelFor({}), null);
  // Rådet med felles data: uten egne oppgjør gir felles data et tydelig råd
  const b = { id: 'x1', nr: '7', treslag: 'G', bonitet: 17, alder: 92, volumDaa: 30, areal: 10, tiltak: [{ id: 'h', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] };
  const S2 = { eiendom: { kommunenr: '3401' }, bestand: [b] };
  const felles = { celler: [{ celle: 'ost|G-S', kjoper: 'Viken Skog', rel: 30, bidrag: '20+' }, { celle: 'ost|G-S', kjoper: 'AT Skog', rel: -30, bidrag: '20+' }, { celle: '*', kjoper: 'Moelven', rel: 50, bidrag: '5–9' }] };
  const a = T.anbefaling(S2, b, { iAar: 2026, idag: '2026-12-05', felles });
  assert.equal(a.best.navn, 'Viken Skog'); assert.equal(a.best.felles.celle, 'ost|G-S'); assert.equal(a.best.antall, 0);
  assert.equal(a.best.avvik, 30, 'uten egne oppgjør: kjøperens forskjell fra snittet'); assert.match(a.raad, /sammenstilte oppgjør fra andre skogeiere/);
  assert.ok(!a.rader.find((x) => x.navn === 'Moelven').relevant, 'landsdekkende tall med få skogeiere er for svakt alene');
  assert.equal(T.anbefaling(S2, b, { iAar: 2026 }).type, 'ingen', 'uten felles data: som før');
});

test('Tømmersalg: maskinell lesing av virkesoppgjør og tilbud fra PDF-tekst', async () => {
  const L = await import('../js/oppgjor-les.js'); const P = await import('../js/pdf-tekst.js');
  assert.equal(L.tallNo('1 234,56'), 1234.56); assert.equal(L.tallNo('1.234,5'), 1234.5); assert.equal(L.tallNo('612'), 612); assert.equal(L.tallNo('88.5'), 88.5);
  // Mellomrom som tusenskille og som kolonneskille («kl 1   145,32»)
  assert.deepEqual(L.volumPris('Gran sagtømmer kl 1    145,32       690,00     100 270,80'), { m3: 145.32, pris: 690, sum: 100270.8 });
  assert.deepEqual(L.volumPris('Furu sagtømmer 88,5 m3 612 kr/m3 54 162,00'), { m3: 88.5, pris: 612, sum: 54162 });
  assert.equal(L.sortimentFra('Gran sagtømmer kl 2'), 'gs'); assert.equal(L.sortimentFra('Gran massevirke'), 'gm'); assert.equal(L.sortimentFra('Furu slip'), 'fm'); assert.equal(L.sortimentFra('Bjørk massevirke'), 'lm'); assert.equal(L.sortimentFra('Brutto virkesverdi'), null);
  assert.equal(L.finnKjoper('GLOMMEN MJØSEN SKOG SA, Postboks'), 'Glommen Mjøsen Skog'); assert.equal(L.finnKjoper('Kjøper: AT Skog SA'), 'AT Skog'); assert.equal(L.finnKjoper('Ola Hansen'), '');
  const opp = L.tolkTekst(`Glommen Mjøsen Skog SA
VIRKESOPPGJØR
Oppgjørsnr 123456   Oppgjørsdato: 14.03.2026
Selger: Ola Nordmann   Konto 1234.56.78901
Sortiment   Volum fm3   Pris kr/fm3   Beløp kr
Gran sagtømmer kl 1    145,32   690,00   100 270,80
Gran sagtømmer kl 2     20,10   540,00    10 854,00
Gran massevirke         98,40   425,00    41 820,00
Brutto virkesverdi                       152 944,80
Hogst og framkjøring   263,82   185,00    48 806,70
Skogfond 15 %                             22 941,72
Sum å betale                             81 196,38`);
  assert.equal(opp.kjoper, 'Glommen Mjøsen Skog'); assert.equal(opp.dato, '2026-03-14'); assert.equal(opp.kilde, 'oppgjor'); assert.equal(opp.salgsform, 'leveranse');
  assert.deepEqual(opp.sortiment, { gs: { m3: 165.42, pris: 672 }, gm: { m3: 98.4, pris: 425 } }, 'kvalitetsklasser slås sammen volumvektet');
  assert.equal(opp.drift, 185); assert.ok(opp.sikker && !opp.merknader.length);
  // Tilbud med bare priser på rot: volum må legges inn
  const t = L.tolkTekst('Pristilbud fra Viken Skog\nDato 2026-11-02\nGran sagtømmer   720 kr/m3\nGran massevirke   430 kr/m3\nPris på rot.');
  assert.equal(t.kilde, 'tilbud'); assert.equal(t.salgsform, 'rot'); assert.deepEqual(t.sortiment, { gs: { m3: null, pris: 720 }, gm: { m3: null, pris: 430 } }); assert.ok(!t.sikker && /uten volum/.test(t.merknader[0]));
  // Ukjent dokument: ingenting funnet, ikke sikkert
  const u = L.tolkTekst('Faktura for brøyting 1 500 kr'); assert.ok(!u.sikker && !Object.keys(u.sortiment).length && u.merknader.length >= 2);
  // KI-svar til samme form
  const k = L.fraKi({ kjoper: 'Allskog SA', dato: '2026-05-05', type: 'oppgjor', salgsform: 'leveranse', sortiment: { gs: { m3: 120, prisKrPerM3: 700.4 }, gm: { m3: 0, prisKrPerM3: 0 }, fs: { m3: 0, prisKrPerM3: 0 }, fm: { m3: 0, prisKrPerM3: 0 }, lm: { m3: 0, prisKrPerM3: 0 } }, driftKrPerM3: 190 });
  assert.equal(k.kjoper, 'Allskog'); assert.deepEqual(k.sortiment, { gs: { m3: 120, pris: 700 } }); assert.equal(k.drift, 190); assert.ok(k.sikker && k.ki);
  assert.deepEqual(L.KI_SKJEMA.required, ['kjoper', 'dato', 'type', 'salgsform', 'sortiment', 'driftKrPerM3']); assert.equal(L.KI_SKJEMA.additionalProperties, false);
  // Duplikat: samme kjøper, dato og volum
  assert.ok(L.erDuplikat([{ kjoper: 'Allskog', dato: '2026-05-05', sortiment: { gs: { m3: 120.4, pris: 1 } } }], { kjoper: 'Allskog', dato: '2026-05-05', sortiment: { gs: { m3: 120, pris: 700 } } }));
  assert.ok(!L.erDuplikat([], { kjoper: 'Allskog', dato: '2026-05-05', sortiment: {} }));
  // PDF-tekstbiter blir linjer: samme høyde → én linje, sortert etter x, med kolonneavstand
  assert.deepEqual(P.biterTilLinjer([{ tekst: '690,00', x: 300, y: 700, w: 30, h: 10 }, { tekst: 'Gran sagtømmer', x: 50, y: 700.5, w: 80, h: 10 }, { tekst: 'Oppgjør', x: 50, y: 760, w: 40, h: 12 }]), ['Oppgjør', 'Gran sagtømmer   690,00']);
  assert.match(P.PDFJS_URL, /\/js\/vendor\/pdfjs-\d+\.\d+\.\d+\/pdf\.min\.mjs$/, 'PDF.js fra egen server (js/vendor), med fast versjon');
});

test('Karbon per bestand: lager, binding, effekt av planlagte tiltak og hogstformer', async () => {
  const K = await import('../js/karbon-bestand.js'); const { co2PerM3 } = await import('../js/karbon.js'); const { lagDemo } = await import('../js/demo.js');
  const S = lagDemo(2026);
  const b = { id: 'kb1', nr: '1', treslag: 'G', bonitet: 17, alder: 92, volumDaa: 47.6, areal: 10, tiltak: [] };
  S.bestand.push(b);
  const u = K.karbonBestand(S, b, { iAar: 2026 });
  assert.ok(Math.abs(u.lagerNaa - 47.6 * 10 * co2PerM3('G')) < 1e-6, 'lager = volum × areal × faktor');
  assert.ok(u.bindingNaa > 0 && u.tiltak.length === 0);
  assert.equal(u.slutt.plan, u.slutt.uten); assert.equal(u.tiltakEffekt, 0);
  assert.equal(u.plan.lager.length, 31);
  // Flatehogst om to år: uttaket er hele lageret det året, og lageret om 30 år er mye lavere enn uten hogst
  b.tiltak = [{ id: 'h', type: 'sluttavvirkning', aar: 2028, status: 'planlagt' }, { id: 'p', type: 'planting', aar: 2029, status: 'planlagt' }];
  const m = K.karbonBestand(S, b, { iAar: 2026 });
  assert.equal(m.tiltak.length, 1); assert.equal(m.tiltak[0].aar, 2028);
  assert.ok(Math.abs(m.tiltak[0].uttakT - m.tiltak[0].lagerFor) < 1e-6, 'flatehogst tar hele lageret');
  assert.ok(m.plan.lager[3] < 1, 'nesten tomt året etter flatehogst');
  assert.ok(m.tiltakEffekt < -0.5 * m.lagerNaa && m.netto10 < 0);
  assert.ok(Math.abs(m.sumUttak - m.sumUttakM3 * co2PerM3('G')) < 1e-6);
  // Tynning tar ut en del og gir mindre lager enn uten tiltak; utførte tiltak telles ikke
  b.tiltak = [{ id: 't', type: 'tynning', aar: 2027, status: 'planlagt' }, { id: 'x', type: 'sluttavvirkning', aar: 2030, status: 'utfort' }];
  const ty = K.karbonBestand(S, b, { iAar: 2026 });
  assert.equal(ty.tiltak.length, 1); assert.ok(ty.tiltak[0].uttakT > 0 && ty.tiltak[0].uttakT < ty.tiltak[0].lagerFor && ty.tiltakEffekt < 0);
  // Hogstformer: lukket hogst holder mer karbon i snitt enn flatehogst, og ingen hogst mest
  const h = K.karbonHogstformer(S, b, { iAar: 2026 });
  assert.deepEqual(Object.keys(h.former), ['flate', 'skjerm', 'gruppe', 'bledning', 'fri']);
  assert.equal(h.former.flate.lager.length, 101);
  assert.ok(h.former.bledning.snitt > h.former.flate.snitt && h.former.fri.snitt > h.former.bledning.snitt);
  assert.ok(h.former.flate.hogdT > 0 && h.former.fri.hogdT === 0 && h.former.flate.diff === 0);
  assert.notEqual(h.mestKarbon, 'fri');
  // Lauv og bestand uten areal
  assert.equal(K.karbonHogstformer(S, { ...b, treslag: 'L' }), null);
  assert.equal(K.karbonBestand(S, { ...b, areal: 0 }), null);
});

test('Språk: tall med hardt mellomrom som tusenskille normaliseres, og eldre ordboknøkler virker fortsatt', async () => {
  const { normaliser, lagOversetter } = await import('../js/sprak.js');
  assert.equal(normaliser('Tar ut 1 642 t og 12 000 m³').k, 'Tar ut {0} t og {1} m³');
  const o = lagOversetter({ 'Tar ut {0} t': 'Removes {0} t', 'Gammel {0} {1} kr': 'Old {0} {1} NOK' });
  assert.equal(o.oversett('Tar ut 1 642 t'), 'Removes 1 642 t');
  assert.equal(o.oversett('Gammel 12 345 kr'), 'Old 12 345 NOK');
});

test('Merkedager: Verdens jorddag 5. desember, med råd og det som gjelder planen', async () => {
  const M = await import('../js/merkedager.js'); const { temaDialogHtml } = await import('../js/merkedager-ui.js'); const { lagDemo } = await import('../js/demo.js');
  assert.equal(M.dagensTema(new Date(2026, 11, 4)), null);
  assert.equal(M.dagensTema(new Date(2026, 11, 6)), null);
  const S = lagDemo(2026);
  // Ingen bestand på torv: positiv melding
  for (const b of S.bestand) b.vegetasjon = { kode: '4a' };
  let t = M.dagensTema(new Date(2026, 11, 5, 9), S);
  assert.equal(t.id, 'jorddag'); assert.equal(t.aar, 2026); assert.equal(M.lukketNokkel(t), 'skogiq-tema-jorddag-2026');
  assert.ok(t.raad.length >= 5 && t.kilder.every((k) => /^https:\/\//.test(k.url)));
  assert.deepEqual(t.planpunkter.map((p) => p.type), ['god']);
  // Myrskog, fuktskog og planlagt hogst gir egne punkter med bestandene
  S.bestand[0].vegetasjon = { kode: '8c' }; S.bestand[1].vegetasjon = { kode: '8a' };
  S.bestand[2].tiltak = [{ id: 'h', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }];
  t = M.dagensTema(new Date(2026, 11, 5), S);
  assert.deepEqual(t.planpunkter.map((p) => p.type), ['advarsel', 'info', 'info', 'info']);
  assert.deepEqual(t.planpunkter[0].bestand, [S.bestand[0].id]); assert.match(t.planpunkter[0].tekst, /organisk jord/);
  assert.match(t.planpunkter[2].tekst, /hogst planlagt i 1 bestand/); assert.match(t.planpunkter[3].tekst, /Slå på markfuktighet/);
  // Når markfuktighetskartet er beregnet, vises bestandene med mye våt mark
  S.bestand[3].markfukt = { andeler: { d0: 0.3 }, vat: 0.4 }; S.bestand[4].markfukt = { andeler: {}, vat: 0 };
  t = M.dagensTema(new Date(2026, 11, 5), S);
  const vat = t.planpunkter.find((p) => /Markfuktighetskartet viser/.test(p.tekst));
  assert.deepEqual(vat.bestand, [S.bestand[3].id]); assert.ok(!t.planpunkter.some((p) => /Slå på markfuktighet/.test(p.tekst)));
  // Gjelder hvert år, og uten plan er det ingen planpunkter
  assert.equal(M.dagensTema(new Date(2030, 11, 5)).planpunkter.length, 0);
  const html = temaDialogHtml(t);
  assert.match(html, /Verdens jorddag 2026/); assert.match(html, /I din plan/); assert.match(html, /data-tema="markfukt"/); assert.match(html, /rel="noopener"/);
});

test('Avvik fra satellitt: geometrien (også halve bestand), min. 4 daa, deling til nytt bestand og angre – trehøyden endrer ikke planen', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; } // geometrien krever polygon-clipping
  const SA = await import('../js/satellitt-avvik.js'); const TH = await import('../js/trehoyde.js');
  const { angre } = await import('../js/ajourforing.js');
  // Bestand ca. 200 × 100 m ved 60° N. Satellitten: vestre halvdel uten trær, østre 20 m.
  const lon0 = 10.5; const lat0 = 60.5; const dLon = 200 / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = 100 / 110540;
  const rekt = (a, b, c, d) => ({ type: 'Polygon', coordinates: [[[a, b], [c, b], [c, d], [a, d], [a, b]]] });
  const midtX = TH.tilPiksel([lon0 + dLon / 2, lat0])[0];
  const lagFlis = (grense, lav = 0, hoy = 20) => (fx, fy) => { const d = new Uint8Array(65536); for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) d[py * 256 + px] = fx * 256 + px + 0.5 < grense ? lav : hoy; return Promise.resolve(d); };
  const b = { id: 'b1', nr: '7', treslag: 'G', hogstklasse: 4, alder: 70, hoyde: 18, volumDaa: 25, areal: 20, geometri: rekt(lon0, lat0, lon0 + dLon, lat0 + dLat), tiltak: [] };
  const geo0 = JSON.parse(JSON.stringify(b.geometri)); const orig = JSON.parse(JSON.stringify(b));
  const S = { bestand: [b], ajourforinger: [] };
  // Trehøyden fra Meta/WRI brukes ikke lenger til å endre planen: avvikssøket gir ingen funn fra den.
  assert.equal((await SA.finnAvvik(S, lagFlis(midtX), PC)).funn.length, 0, 'trehøyden alene gir ingen funn');
  // Geometrien (felles for grunnlagene) testes direkte.
  const res = { funn: await SA.avvikIBestand(b, lagFlis(midtX), PC) };
  S.satAvvik = res;
  assert.equal(res.funn.length, 1, 'ett funn');
  const f = res.funn[0];
  assert.equal(f.type, 'hogd'); assert.ok(f.kanDele && f.valg === 'del', 'halve bestandet → del');
  assert.ok(f.areal > 8 && f.areal < 12, `areal ${f.areal}`); assert.ok(f.arealRest > 8 && f.arealRest < 12, `rest ${f.arealRest}`);
  assert.ok(f.andel > 0.4 && f.andel < 0.6);
  assert.match(SA.tekst(f), /ser hogd/);
  assert.deepEqual(SA.endringsliste(b, f, { iAar: 2026 }).map((e) => e.felt).sort(), ['alder', 'hogstklasse', 'hoyde', 'tetthetsklasse', 'treantall' in b ? 'treantall' : 'volumDaa'].filter((x, i, a) => a.indexOf(x) === i).sort());
  const post = SA.anvend(S, f, { iAar: 2026 });
  assert.equal(S.bestand.length, 2); const nb = S.bestand.find((x) => x.id !== 'b1');
  assert.equal(nb.hogstklasse, 1); assert.equal(nb.volumDaa, 0); assert.equal(b.hogstklasse, 4); assert.equal(b.hoyde, 18);
  assert.ok(Math.abs(b.areal - f.arealRest) < 0.01 && Math.abs(nb.areal - f.areal) < 0.01);
  assert.equal(f.status, 'brukt'); assert.equal(SA.ventende(S).length, 0);
  assert.ok(angre(S, post.id)); assert.equal(S.bestand.length, 1); assert.equal(S.bestand[0].areal, 20); assert.deepEqual(S.bestand[0].geometri, geo0);
  // Under 4 daa: et smalt felt på ca. 30 m (3 daa) gir ingen funn.
  const x3 = TH.tilPiksel([lon0 + dLon * 0.15, lat0])[0];
  const S2 = { bestand: [{ ...orig, geometri: geo0 }] };
  assert.equal((await SA.avvikIBestand(S2.bestand[0], lagFlis(x3), PC)).length, 0, 'under 4 daa');
  // Hogd område som gir for liten rest: 85 % av bestandet → hele bestandet.
  const x85 = TH.tilPiksel([lon0 + dLon * 0.85, lat0])[0];
  const f85 = (await SA.avvikIBestand(S2.bestand[0], lagFlis(x85), PC)).filter((x) => x.type === 'hogd');
  assert.equal(f85.length, 1); assert.ok(f85[0].hele && f85[0].valg === 'hele', 'hele');
  // Stemmer med planen: ingen funn.
  assert.equal((await SA.avvikIBestand({ ...orig, geometri: geo0 }, lagFlis(0), PC)).length, 0);
});

test('Avvik fra satellitt: hogde områder som ligger for seg selv eller henger sammen gjennom en smal hals, blir hvert sitt bestand – ingen flerdelte bestand', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  const SA = await import('../js/satellitt-avvik.js'); const TH = await import('../js/trehoyde.js');
  const { angre } = await import('../js/ajourforing.js');
  const lon0 = 10.5; const lat0 = 60.5; const W = 300; const H = 150;
  const dLon = W / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = H / 110540;
  const rekt = (a, b, c, d) => ({ type: 'Polygon', coordinates: [[[a, b], [c, b], [c, d], [a, d], [a, b]]] });
  const [px0, py1] = TH.tilPiksel([lon0, lat0]); const [px1, py0] = TH.tilPiksel([lon0 + dLon, lat0 + dLat]);
  // hogd(u, y): u = andel av bredden fra vest, y = meter fra nord.
  const lagFlis = (hogd) => (fx, fy) => { const d = new Uint8Array(65536); for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) { const u = (fx * 256 + px + 0.5 - px0) / (px1 - px0); const v = (fy * 256 + py + 0.5 - py0) / (py1 - py0); d[py * 256 + px] = hogd(u, v * H) ? 0 : 20; } return Promise.resolve(d); };
  const lag = () => ({ id: 'b1', nr: '1-27', treslag: 'G', hogstklasse: 4, alder: 70, hoyde: 18, volumDaa: 25, areal: 45, geometri: rekt(lon0, lat0, lon0 + dLon, lat0 + dLat), tiltak: [{ id: 't1', type: 'tynning', aar: 2027 }] });
  const enkle = (S) => S.bestand.every((x) => x.geometri.type === 'Polygon');
  // To hogde felt i hver ende: to nye bestand, resten i midten beholder nummeret.
  let b = lag(); let S = { bestand: [b], ajourforinger: [] };
  let f = (await SA.avvikIBestand(b, lagFlis((u) => u < 0.33 || u > 0.67), PC)).find((x) => x.type === 'hogd'); S.satAvvik = { funn: [f] };
  assert.equal(f.deler.length, 2); assert.equal(f.valg, 'del');
  let post = SA.anvend(S, f, { iAar: 2026 });
  assert.deepEqual(S.bestand.map((x) => [x.nr, x.hogstklasse]), [['1-27', 4], ['1-28', 1], ['1-29', 1]]); assert.ok(enkle(S), 'ingen multipolygoner');
  assert.match(post.logg[0], /de 2 hogde områdene .* er nye bestand 1-28, 1-29/);
  { const { hkTekst } = await import('../js/tetthet.js'); assert.equal(hkTekst(S.bestand[1]), 'I a', 'ny hogstflate er I a'); assert.equal(hkTekst(S.bestand[0]), 'IV'); }
  assert.ok(angre(S, post.id)); assert.equal(S.bestand.length, 1); assert.equal(S.bestand[0].areal, 45);
  // To hogde felt som henger sammen gjennom en hals på ca. 20 m: to bestand. Resten over og under halsen ligger for seg
  // selv – den ene beholder nummeret, den andre blir eget bestand med de gamle egenskapene og tiltakene.
  b = lag(); S = { bestand: [b], ajourforinger: [] };
  f = (await SA.avvikIBestand(b, lagFlis((u, y) => u < 0.4 || u > 0.6 || (y > 62 && y < 84)), PC)).find((x) => x.type === 'hogd'); S.satAvvik = { funn: [f] };
  assert.equal(f.deler.length, 2, 'delt ved halsen'); assert.equal(f.restDeler.length, 1);
  post = SA.anvend(S, f, { iAar: 2026, valg: 'del' });
  assert.deepEqual(S.bestand.map((x) => [x.nr, x.hogstklasse, x.tiltak.length]), [['1-27', 4, 1], ['1-28', 1, 0], ['1-29', 1, 0], ['1-30', 4, 1]]); assert.ok(enkle(S));
  assert.notEqual(S.bestand[3].tiltak[0].id, 't1', 'tiltakene får nye id-er');
  assert.ok(Math.abs(S.bestand.reduce((s, x) => s + x.areal, 0) - 45) < 1, 'arealet går opp');
  assert.ok(angre(S, post.id)); assert.equal(S.bestand.length, 1);
  // Småbiter under 2 daa legges til biten de grenser mot.
  const sq = (x, y, w) => [[[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]]];
  const r = SA.ryddBiter([sq(0, 0, 10)], [sq(10, 0, 10), sq(10, 10, 1)], PC, (p) => { const ring = p[0]; return Math.abs(ring.slice(0, -1).reduce((s, [x, y], i) => s + x * ring[i + 1][1] - ring[i + 1][0] * y, 0)) / 2 / 10; });
  assert.equal(r.hogd.length, 1); assert.equal(r.rest.length, 1);
});

test('Glatte kanter: trappetrinn fra rutenettet (satellitt og hogstmaskin) fjernes, uten at lange kanter mister areal', async () => {
  const { glattRing, arealUtm } = await import('../js/sporlogg.js');
  // Trapp med trinn på 10 m langs diagonalen i et 100 × 100 m kvadrat.
  const trapp = [[0, 0]]; for (let i = 0; i < 10; i++) trapp.push([(i + 1) * 10, i * 10], [(i + 1) * 10, (i + 1) * 10]); trapp.push([0, 100]);
  const g = glattRing(trapp, 8);
  const hjorner = g.filter((p, i) => { const a = g[(i + g.length - 1) % g.length]; const b = g[(i + 1) % g.length]; const v1 = Math.atan2(p[1] - a[1], p[0] - a[0]); const v2 = Math.atan2(b[1] - p[1], b[0] - p[0]); let d = Math.abs(v2 - v1); if (d > Math.PI) d = 2 * Math.PI - d; return d > Math.PI / 3; });
  assert.ok(hjorner.length <= 3, `ingen trappetrinn igjen (${hjorner.length} skarpe hjørner)`);
  // Trappa ligger et halvt trinn utenfor diagonalen; den glatte kanten følger diagonalen (trekanten er 5000 m²).
  const A1 = arealUtm([[[...g, g[0]]]]);
  assert.ok(Math.abs(A1 - 5000) / 5000 < 0.05, `arealet følger diagonalen (${A1})`);
  // Et rektangel på 400 × 100 m mister bare hjørnene (høyst ca. 10 m inn), ikke en fjerdedel av kantene.
  const R = glattRing([[0, 0], [400, 0], [400, 100], [0, 100]], 8);
  assert.ok(arealUtm([[[...R, R[0]]]]) > 39500);
});

test('Rester etter ajourføring: smale striper til lik skog eller til hogstflaten, bred rest beholdes, og alt kan angres', async () => {
  let PC; let T; try { PC = (await import('polygon-clipping')).default; T = await import('@turf/turf'); } catch { return; }
  const { ryddRester, likSkog } = await import('../js/rester.js'); const { angre } = await import('../js/ajourforing.js');
  const lon0 = 10.5; const lat0 = 60.5; const mx = 1 / (111320 * Math.cos(lat0 * Math.PI / 180)); const my = 1 / 110540;
  const R = (x0, y0, x1, y1) => [[[lon0 + x0 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y0 * my]]];
  const P = (mp) => (mp.length === 1 ? { type: 'Polygon', coordinates: mp[0] } : { type: 'MultiPolygon', coordinates: mp });
  // Bestand 1-27 (300 × 150 m) er hogd i 0–200 × 15–135 m. Igjen: en 15 m stripe i nord og i sør, og en bred blokk i øst.
  const C = { id: 'c', nr: '1-27', treslag: 'G', bonitet: 17, hogstklasse: 4, alder: 50, geometri: P(PC.difference([R(0, 0, 300, 150)], [R(0, 15, 200, 135)])), tiltak: [] };
  const H = { id: 'h', nr: '1-80', treslag: 'G', bonitet: 17, hogstklasse: 1, tetthetsklasse: 'a', alder: 0, geometri: P([R(0, 15, 200, 135)]) };
  const N1 = { id: 'n1', nr: '1-30', treslag: 'G', bonitet: 20, hogstklasse: 4, alder: 58, geometri: P([R(0, 150, 200, 250)]) }; // lik skog i nord
  const N2 = { id: 'n2', nr: '1-31', treslag: 'F', bonitet: 11, hogstklasse: 2, alder: 15, geometri: P([R(0, -100, 200, 0)]) }; // ulik skog i sør
  const S = { bestand: [C, H, N1, N2], ajourforinger: [] };
  const post = { id: 'p1', for: [{ ...JSON.parse(JSON.stringify(C)), geometri: P([R(0, 0, 300, 150)]) }], nye: ['h'], logg: [], deling: [{ fra: 'c', hogd: ['h'], rest: ['c'] }] };
  S.ajourforinger.push(post);
  assert.ok(likSkog(C, N1)); assert.ok(!likSkog(C, N2)); assert.ok(likSkog(C, { ...N1, hogstklasse: 5 }), 'én hogstklasse forskjell er lik skog'); assert.ok(!likSkog(C, { ...N1, hogstklasse: 2 })); assert.ok(!likSkog(C, { ...N1, alder: 70 }));
  assert.equal(ryddRester(S, post, PC, { T }), 2);
  const daa = (id) => T.area(S.bestand.find((b) => b.id === id).geometri) / 1000;
  assert.ok(Math.abs(daa('c') - 15) < 0.5, `østblokka beholder 1-27 (${daa('c')})`);
  assert.ok(Math.abs(daa('n1') - 23) < 0.5, 'nordstripa til lik skog'); assert.ok(Math.abs(daa('h') - 27) < 0.5, 'sørstripa til hogstflaten');
  assert.ok(Math.abs(daa('n2') - 20) < 0.2, 'ulik skog får ingenting');
  assert.ok(S.bestand.every((b) => b.geometri.type === 'Polygon'), 'ingen flerdelte bestand');
  assert.match(post.logg.join(' '), /lagt til bestand 1-30 \(lik skog\).*lagt til bestand 1-80 \(hogstflaten\)/);
  assert.ok(angre(S, 'p1')); assert.ok(Math.abs(daa('n1') - 20) < 0.2); assert.ok(Math.abs(daa('c') - 45) < 0.5); assert.ok(!S.bestand.some((b) => b.id === 'h'));
  // Bare smale rester: bestandet forsvinner, alt går til hogstflaten.
  const C2 = { ...C, geometri: P(PC.difference([R(0, 0, 200, 150)], [R(0, 15, 200, 135)])) }; const H2 = { ...H };
  const S2 = { bestand: [C2, H2], ajourforinger: [] }; const p2 = { id: 'p2', for: [JSON.parse(JSON.stringify(C2))], nye: ['h'], logg: [], deling: [{ fra: 'c', hogd: ['h'], rest: ['c'] }] };
  ryddRester(S2, p2, PC, { T }); assert.deepEqual(S2.bestand.map((b) => b.id), ['h']); assert.match(p2.logg.at(-1), /1-27 er borte/);
  // Hele bestandet oppdatert: en arm der skogen står (ikke i det hogde området), skilles ut og legges til lik skog.
  const { staendeArmer } = await import('../js/rester.js');
  const kropp = R(0, 0, 150, 150); const arm = R(150, 60, 230, 75); // arm på 80 × 15 m mot øst
  const B = { type: 'Polygon', coordinates: PC.union([kropp], [arm])[0] };
  const sk = staendeArmer(PC, T, B, P([kropp]));
  assert.ok(sk && sk.armer.length === 1, 'armen er funnet'); assert.equal(sk.kjerne.type, 'Polygon');
  assert.ok(Math.abs(T.area(sk.kjerne) / 1000 - 22.5) < 0.6, `kjernen ${T.area(sk.kjerne) / 1000}`);
  assert.equal(staendeArmer(PC, T, B, B), null, 'armen er hogd – ingenting skilles ut');
});

test('Julepynt: vises bare fra 1. desember til og med 6. januar', async () => {
  const { erJul } = await import('../js/jul.js');
  assert.ok(erJul(new Date(2026, 11, 1))); assert.ok(erJul(new Date(2026, 11, 24))); assert.ok(erJul(new Date(2027, 0, 6)));
  assert.ok(!erJul(new Date(2027, 0, 7))); assert.ok(!erJul(new Date(2026, 10, 30))); assert.ok(!erJul(new Date(2026, 6, 1)));
});

test('Like bestand som grenser mot hverandre etter ajourføring, slås sammen', async () => {
  let PC; let T; try { PC = (await import('polygon-clipping')).default; T = await import('@turf/turf'); } catch { return; }
  const { slaaSammenLike, likeVerdier } = await import('../js/rester.js'); const { angre } = await import('../js/ajourforing.js');
  const lon0 = 10.5; const lat0 = 60.5; const mx = 1 / (111320 * Math.cos(lat0 * Math.PI / 180)); const my = 1 / 110540;
  const R = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[lon0 + x0 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y0 * my]]] });
  const hk1 = { treslag: 'G', bonitet: 17, hogstklasse: 1, tetthetsklasse: 'a', alder: 3, tiltak: [] };
  const A = { id: 'a', nr: '1-80', ...hk1, geometri: R(0, 0, 100, 100), tiltak: [{ type: 'Markberedning', aar: 2027, status: 'planlagt' }] };
  const B = { id: 'b', nr: '1-79', ...hk1, alder: 4, geometri: R(100, 0, 200, 100), tiltak: [{ type: 'Markberedning', aar: 2027, status: 'planlagt' }] };
  const C = { id: 'c', nr: '1-81', ...hk1, bonitet: 11, geometri: R(200, 0, 300, 100) }; // ulik bonitet
  const D = { id: 'd', nr: '1-82', ...hk1, geometri: R(0, 200, 100, 300) }; // lik, men grenser ikke
  assert.ok(likeVerdier(A, B)); assert.ok(!likeVerdier(A, C)); assert.ok(!likeVerdier(A, { ...B, alder: 6 })); assert.ok(!likeVerdier(A, { ...B, hogstklasse: 2 }));
  const S = { bestand: [A, B, C, D], ajourforinger: [], oppdrag: [{ linjer: [{ bestandId: 'a' }] }] };
  const post = { id: 'p', for: [], nye: ['a', 'b'], logg: [] }; S.ajourforinger.push(post);
  assert.equal(slaaSammenLike(S, post, PC), 1);
  assert.deepEqual(S.bestand.map((b) => b.id).sort(), ['b', 'c', 'd'], 'lavest nummer beholdes');
  const nb = S.bestand.find((b) => b.id === 'b'); assert.equal(nb.geometri.type, 'Polygon'); assert.ok(Math.abs(T.area(nb.geometri) / 1000 - 20) < 0.3);
  assert.equal(nb.tiltak.length, 1, 'like tiltak dobles ikke'); assert.equal(S.oppdrag[0].linjer[0].bestandId, 'b');
  assert.match(post.logg[0], /Bestand 1-80 og 1-79 grenser mot hverandre og har like verdier – slått sammen til bestand 1-79/);
  // Et bestand som fantes fra før, beholdes framfor et nytt.
  const E = { id: 'e', nr: '1-5', ...hk1, geometri: R(0, 0, 100, 100) }; const F = { id: 'f', nr: '1-2', ...hk1, geometri: R(100, 0, 200, 100) };
  const S2 = { bestand: [E, F], ajourforinger: [] }; const p2 = { id: 'p2', for: [JSON.parse(JSON.stringify(E))], nye: ['f'], logg: [] }; S2.ajourforinger.push(p2);
  slaaSammenLike(S2, p2, PC); assert.deepEqual(S2.bestand.map((b) => b.id), ['e']);
  assert.ok(angre(S2, 'p2')); assert.deepEqual(S2.bestand.map((b) => b.id), ['e']); assert.ok(Math.abs(T.area(S2.bestand[0].geometri) / 1000 - 10) < 0.2, 'angre gir tilbake det gamle bestandet');
  // Planer ajourført før regelen: like naboer fra tidligere ajourføringer slås sammen én gang, og det kan angres.
  const { ryddLikeNaboer } = await import('../js/rester.js');
  const G = { id: 'g', nr: '1-79', ...hk1, geometri: R(0, 0, 100, 100) }; const H = { id: 'h', nr: '1-80', ...hk1, geometri: R(100, 0, 200, 100) }; const K = { id: 'k', nr: '1-9', ...hk1, alder: 40, hogstklasse: 4, geometri: R(200, 0, 300, 100) }; // ulik nabo
  const S3 = { bestand: [G, H, K], ajourforinger: [{ id: 'q1', for: [], nye: ['g'], logg: [] }, { id: 'q2', for: [], nye: ['h'], logg: [] }] };
  const p3 = ryddLikeNaboer(S3, PC, { id: 'q3' }); assert.ok(p3); assert.equal(S3.ajourforinger.at(-1), p3);
  assert.deepEqual(S3.bestand.map((b) => b.id).sort(), ['g', 'k'], '1-79 og 1-80 fra to ajourføringer slås sammen, den ulike naboen står');
  assert.equal(ryddLikeNaboer(S3, PC), null, 'bare én gang');
  assert.ok(angre(S3, 'q3')); assert.deepEqual(S3.bestand.map((b) => b.id).sort(), ['g', 'h', 'k']);
});

test('Avvik fra satellitt med de nyeste bildene (Sentinel-2): hogd halve bestand, hogstår mot grunnlagsåret, nytt bestand', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  const SA = await import('../js/satellitt-avvik.js'); const TH = await import('../js/trehoyde.js');
  const lon0 = 10.5; const lat0 = 60.5; const dLon = 200 / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = 100 / 110540;
  const geo = { type: 'Polygon', coordinates: [[[lon0, lat0], [lon0 + dLon, lat0], [lon0 + dLon, lat0 + dLat], [lon0, lat0 + dLat], [lon0, lat0]]] };
  const b = { id: 'b1', nr: '7', treslag: 'G', hogstklasse: 4, alder: 70, hoyde: 18, volumDaa: 25, areal: 20, takstAar: 2026, ekstra: { DATAAAR: 2019 }, geometri: geo, tiltak: [] };
  // Sentinel-2 (zoom 14): vestre halvdel åpen (NBR 0,2) fra 2023, ellers skog (NBR 0,7).
  const midt14 = TH.tilPiksel([lon0 + dLon / 2, lat0], 14)[0]; let kall = 0;
  const hentS2 = (aar, fx, fy) => { kall++; const d = new Uint8Array(65536); for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) d[py * 256 + px] = aar >= 2023 && fx * 256 + px + 0.5 < midt14 ? 120 : 170; return Promise.resolve(d); };
  const S = { bestand: [b], ajourforinger: [] };
  const r = await SA.finnAvvik(S, null, PC, { kilde: 's2', hentS2, aar: 2026, datoer: ['2026-06-28', '2026-07-23'], iAar: 2026 });
  assert.equal(r.funn.length, 1); const f = r.funn[0];
  assert.equal(f.grunnlagAar, 2019, 'grunnlagsåret er dataåret (SR16), ikke takståret som er skrevet fram'); assert.equal(f.motGrunnlag, 'etter'); assert.ok(SA.automatisk(f));
  assert.match(SA.tekst(f), /Dataene for bestandet er fra 2019, så hogsten har skjedd etter/);
  assert.equal(f.kilde, 's2'); assert.equal(f.type, 'hogd'); assert.equal(f.hogstAar, 2023); assert.equal(f.aar, 2026); assert.equal(f.dato, '2026-07-23');
  assert.ok(f.kanDele && f.valg === 'del' && f.areal > 8 && f.areal < 12, `areal ${f.areal}`);
  assert.match(SA.tekst(f), /Sentinel-2, sommeren 2026.*hogd mellom sommeren 2022 og sommeren 2023/);
  assert.equal(SA.endringer(b, f, { iAar: 2026 }).alder, 3);
  S.satAvvik = r; const post = SA.anvend(S, f, { iAar: 2026 });
  const nb = S.bestand.find((x) => x.id !== 'b1'); assert.equal(nb.hogstklasse, 1); assert.equal(nb.alder, 3); assert.match(nb.merknad, /Sentinel-2.*2023/); assert.equal(post.kilde, 'Satellitt (Sentinel-2)');
  assert.equal(nb.ekstra.DATAAAR, 2026, 'nytt grunnlag etter ajourføringen');
  const b2 = (o = {}) => ({ ...b, id: 'b2', geometri: geo, areal: 20, ekstra: {}, ...o });
  // Trehøyden (Meta/WRI) gir ingen funn, heller ikke sammen med de nye bildene.
  const hentH = () => Promise.resolve(new Uint8Array(65536));
  assert.deepEqual((await SA.finnAvvik({ bestand: [b2({ takstAar: 2019 })] }, hentH, PC, { kilde: 'begge', hentS2, aar: 2026, iAar: 2026 })).funn.map((x) => x.kilde), ['s2']);
  // Hogd før grunnlagsåret (hogst 2022–2023, data fra 2024) og ung skog i planen: dataene viser det – ingen funn.
  assert.equal((await SA.finnAvvik({ bestand: [b2({ takstAar: 2024, alder: 3 })] }, null, PC, { hentS2, aar: 2026, iAar: 2026 })).funn.length, 0);
  // … men har planen fortsatt 70 år gammel skog der, stemmer ikke dataene: funnet vises som tidligere hogst.
  const rf = (await SA.finnAvvik({ bestand: [b2({ takstAar: 2024 })] }, null, PC, { hentS2, aar: 2026, iAar: 2026 })).funn;
  assert.equal(rf.length, 1); assert.ok(rf[0].historisk); assert.equal(rf[0].hogstAar, 2023); assert.match(SA.tekst(rf[0]), /Planen har 70 år gammel skog her/);
  // Ukjent grunnlagsår (takståret er i år og ikke skrevet fram): funnet vises, men bare for manuell gjennomgang.
  const ru = await SA.finnAvvik({ bestand: [b2({ takstAar: 2026 })] }, null, PC, { hentS2, aar: 2026, iAar: 2026 });
  assert.equal(ru.funn[0].motGrunnlag, 'ukjent'); assert.equal(SA.automatisk(ru.funn[0]), false); assert.match(SA.tekst(ru.funn[0]), /vet ikke hvilket år dataene/);
  // Åpen allerede i 2017: hogd etter grunnlaget bare når dataene er fra før 2017.
  const alltid = (aar, fx, fy) => hentS2(2030, fx, fy);
  const ra = await SA.finnAvvik({ bestand: [b2({ takstAar: 2012 })] }, null, PC, { kilde: 's2', hentS2: alltid, aar: 2026, iAar: 2026 });
  assert.equal(ra.funn[0].aapenFra, 2017); assert.equal(ra.funn[0].hogstAar, undefined); assert.match(SA.tekst(ra.funn[0]), /allerede sommeren 2017/); assert.equal(ra.funn[0].motGrunnlag, 'etter');
  assert.equal((await SA.finnAvvik({ bestand: [b2({ takstAar: 2018 })] }, null, PC, { hentS2: alltid, aar: 2026, iAar: 2026 })).funn.length, 0);
  // Grunnlagsåret
  assert.equal(SA.grunnlagAar({ takstAar: 2026, ekstra: { DATAAAR: 2017 } }, { iAar: 2026 }), 2017);
  assert.equal(SA.grunnlagAar({ takstAar: 2021 }, { iAar: 2026 }), 2021); assert.equal(SA.grunnlagAar({ takstAar: 2026 }, { iAar: 2026 }), null); assert.equal(SA.grunnlagAar({}, { iAar: 2026 }), null);
  // Framskriving år etter år beholder det opprinnelige dataåret
  const { framskrivTilAar, framskrivListe } = await import('../js/model.js');
  const fb = { treslag: 'G', bonitet: 14, alder: 40, volumDaa: 15, takstAar: 2018 }; framskrivTilAar(fb, 2025); framskrivListe([fb], 2026);
  assert.equal(fb.takstAar, 2026); assert.equal(fb.ekstra.DATAAAR, 2018); assert.equal(SA.grunnlagAar(fb, { iAar: 2026 }), 2018);
  assert.equal(SA.s2Aar(new Date(2026, 11, 5)), 2026); assert.equal(SA.s2Aar(new Date(2026, 2, 1)), 2025);
});

test('Avvik fra satellitt: svekket skog (NBR har falt, men skogen står) gir kontrolltiltak', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  const SA = await import('../js/satellitt-avvik.js'); const TH = await import('../js/trehoyde.js'); const { angre } = await import('../js/ajourforing.js');
  const lon0 = 10.5; const lat0 = 60.5; const dLon = 200 / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = 100 / 110540;
  const geo = { type: 'Polygon', coordinates: [[[lon0, lat0], [lon0 + dLon, lat0], [lon0 + dLon, lat0 + dLat], [lon0, lat0 + dLat], [lon0, lat0]]] };
  const b = () => ({ id: 'b1', nr: '3', treslag: 'G', hogstklasse: 5, alder: 90, hoyde: 20, volumDaa: 30, areal: 20, geometri: geo, tiltak: [] });
  const midt = TH.tilPiksel([lon0 + dLon / 2, lat0], 14)[0];
  // Østre halvdel: NBR 0,7 fram til 2024, 0,5 i 2026 (tørrere, men fortsatt skog). Vestre halvdel: uendret.
  const lag = (fall) => (aar, fx, fy) => { const d = new Uint8Array(65536); for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) d[py * 256 + px] = aar >= 2026 && fx * 256 + px + 0.5 > midt ? 170 - fall : 170; return Promise.resolve(d); };
  const S = { bestand: [b()], ajourforinger: [] };
  const r = await SA.finnAvvik(S, null, PC, { kilde: 's2', hentS2: lag(20), aar: 2026 });
  assert.equal(r.funn.length, 1); const f = r.funn[0];
  assert.equal(f.type, 'svekket'); assert.equal(f.nbr, 0.5); assert.equal(f.nbrFor, 0.7); assert.equal(f.refAar, 2024); assert.equal(f.hogstAar, undefined);
  assert.ok(f.kanDele && f.areal > 8 && f.areal < 12, `areal ${f.areal}`);
  assert.match(SA.tekst(f), /svekket.*falt fra 0,7 til 0,5 siden sommeren 2024.*barkbiller/);
  assert.deepEqual(SA.endringsliste(S.bestand[0], f), []);
  S.satAvvik = r; const post = SA.anvend(S, f, { valg: 'hele', iAar: 2026 });
  const bb = S.bestand[0]; assert.equal(bb.hogstklasse, 5); assert.equal(bb.tiltak.length, 1); assert.equal(bb.tiltak[0].kilde, 'satellitt'); assert.match(bb.tiltak[0].kommentar, /Kontroller skogskade/); assert.match(bb.merknad, /Svekket skog/);
  assert.match(post.logg.join(' '), /svekket skog/);
  assert.ok(angre(S, post.id)); assert.equal(S.bestand[0].tiltak.length, 0);
  // Lite fall (0,05): ikke svekket. Fall til åpen flate (NBR 0,3): hogd, ikke svekket.
  assert.equal((await SA.finnAvvik({ bestand: [b()] }, null, PC, { kilde: 's2', hentS2: lag(5), aar: 2026 })).funn.length, 0);
  assert.deepEqual((await SA.finnAvvik({ bestand: [b()] }, null, PC, { kilde: 's2', hentS2: lag(40), aar: 2026 })).funn.map((x) => x.type), ['hogd']);
});

test('Skogskader (EFDA): projeksjon, avlesning av blokkene i appen og årsak til avvik', async () => {
  const K = await import('../js/skogskade.js'); const { gunzipSync } = await import('node:zlib'); const fs = await import('node:fs');
  // EPSG:3035 – kontrollert mot PROJ.
  const [x, y] = K.laea([10.5, 60.5]); assert.ok(Math.abs(x - 4348557.904) < 0.01 && Math.abs(y - 4155590.349) < 0.01, `${x} ${y}`);
  assert.deepEqual(K.laea([10, 52]).map((v) => Math.round(v)), [4321000, 3210000]);
  assert.deepEqual(K.dekod(34), { aar: 2018, agent: 'vind', hogdEtter: false }); assert.deepEqual(K.dekod(128 + 64 + 40), { aar: 2024, agent: 'brann', hogdEtter: true }); assert.equal(K.dekod(0), null);
  const meta = JSON.parse(fs.readFileSync(new URL('../data/efda/meta.json', import.meta.url)));
  assert.equal(meta.versjon, K.EFDA.versjon); assert.equal(meta.blokk, K.EFDA.blokk); assert.equal(meta.x0, K.EFDA.x0); assert.equal(meta.y0, K.EFDA.y0);
  assert.ok(meta.blokker.length > 50 && meta.blokker.every((b) => fs.existsSync(new URL(`../data/efda/${b}.bin`, import.meta.url))));
  const hent = async (bx, by) => (meta.blokker.includes(`${bx}_${by}`) ? new Uint8Array(gunzipSync(fs.readFileSync(new URL(`../data/efda/${bx}_${by}.bin`, import.meta.url)))) : null);
  // Kjent område med vind/barkbiller i 2018 (Innlandet, kontrollert mot EFDA-rådata).
  const lon = 12.488237; const lat = 61.287814; const d = 0.0008;
  const geo = { type: 'Polygon', coordinates: [[[lon - d, lat - d / 2], [lon + d, lat - d / 2], [lon + d, lat + d / 2], [lon - d, lat + d / 2], [lon - d, lat - d / 2]]] };
  const st = await K.skaderI(geo, hent); assert.ok(st.n > 4 && st.vind.n > 0, JSON.stringify(st));
  const a = K.aarsak(st); assert.equal(a.agent, 'vind'); assert.equal(a.aar, 2018);
  assert.match(K.aarsakTekst(a), /vindfall eller barkbiller her i 2018/);
  // Uten skader: ingen årsak. Få piksler: ingen årsak.
  assert.equal(K.aarsak({ n: 100, vind: { n: 0, aar: {} }, brann: { n: 0, aar: {} } }), null);
  assert.equal(K.aarsak({ n: 10, vind: { n: 2, aar: { 2018: 2 } }, brann: { n: 0, aar: {} } }), null);
  // I avvikssøket: funnet får årsak fra EFDA.
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  const SA = await import('../js/satellitt-avvik.js');
  const lon0 = 10.5; const lat0 = 60.5; const dLon = 200 / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = 100 / 110540;
  const bg = { type: 'Polygon', coordinates: [[[lon0, lat0], [lon0 + dLon, lat0], [lon0 + dLon, lat0 + dLat], [lon0, lat0 + dLat], [lon0, lat0]]] };
  const b = { id: 'b1', nr: '4', treslag: 'G', hogstklasse: 5, alder: 90, hoyde: 20, volumDaa: 30, areal: 20, geometri: bg, tiltak: [] };
  const hentS2 = (aar) => { const v = new Uint8Array(65536).fill(aar >= 2020 ? 120 : 170); return Promise.resolve(v); };
  const vind = () => Promise.resolve(new Uint8Array(2048 * 2048).fill(128 + 35));
  const r = await SA.finnAvvik({ bestand: [b] }, null, PC, { kilde: 's2', hentS2, aar: 2026, hentEfda: vind });
  assert.equal(r.funn.length, 1); assert.deepEqual(r.funn[0].efda, { agent: 'vind', andel: 1, aar: 2019, hogdEtter: true });
  assert.match(SA.tekst(r.funn[0]), /EFDA.*vindfall eller barkbiller her i 2019 \(100 % av området\), og at området ble hogd etterpå/);
  const S = { bestand: [b], ajourforinger: [], satAvvik: r }; SA.anvend(S, r.funn[0], { iAar: 2026 });
  assert.match(S.bestand[0].merknad, /EFDA: vindfall eller barkbiller 2019/);
});

test('Avvik fra satellitt: tidligere hogst som har grodd til igjen, finnes i bildene fra alle somrene', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  const SA = await import('../js/satellitt-avvik.js');
  const lat0 = 59.8; const dLon = 150 / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = 100 / 110540;
  const geo = (lon0) => ({ type: 'Polygon', coordinates: [[[lon0, lat0], [lon0 + dLon, lat0], [lon0 + dLon, lat0 + dLat], [lon0, lat0 + dLat], [lon0, lat0]]] });
  const b = (id, lon0, o = {}) => ({ id, nr: id, treslag: 'G', bonitet: 23, alder: 35, hoyde: 8.6, volumDaa: 4.5, areal: 15, ekstra: { DATAAAR: 2022 }, geometri: geo(lon0), tiltak: [], ...o });
  // NBR + 1 × 100. Asker 37/1, bestand 1-52: hogd 2019, grodd til (0,62 i 2026). En enkelt dårlig sommer (2021) er ikke hogst.
  const serier = { a: { 2017: 0.67, 2018: 0.65, 2019: 0.22, 2020: 0.24, 2021: 0.31, 2022: 0.46, 2023: 0.43, 2024: 0.53, 2025: 0.55, 2026: 0.62 },
    e: { 2017: 0.66, 2018: 0.64, 2019: 0.62, 2020: 0.66, 2021: 0.3, 2022: 0.64, 2023: 0.65, 2024: 0.66, 2025: 0.66, 2026: 0.67 },
    r: { 2017: 0.66, 2018: 0.64, 2019: 0.62, 2020: 0.33, 2021: 0.42, 2022: 0.52, 2023: 0.55, 2024: 0.58, 2025: 0.6, 2026: 0.62 } };
  const lon = { a: 10.4, e: 10.41, r: 10.42 };
  const { tilPiksel } = await import('../js/trehoyde.js');
  const sone = (x) => { for (const k of Object.keys(lon)) { const [x0] = tilPiksel([lon[k], lat0], 14); const [x1] = tilPiksel([lon[k] + dLon, lat0], 14); if (x >= x0 && x <= x1) return k; } return null; };
  const hentS2 = (aar, fx) => { const d = new Uint8Array(65536); for (let px = 0; px < 256; px++) { const k = sone(fx * 256 + px + 0.5); const v = k ? serier[k][aar] : 0.66; for (let py = 0; py < 256; py++) d[py * 256 + px] = Math.round((v + 1) * 100); } return Promise.resolve(d); };
  const S = { bestand: [b('a', lon.a), b('e', lon.e), b('r', lon.r, { alder: 60 }), b('ung', lon.a + dLon * 4, { alder: 8 })], ajourforinger: [] };
  const r = await SA.finnAvvik(S, null, PC, { hentS2, aar: 2026, iAar: 2026 });
  const fa = r.funn.find((f) => f.bestandId === 'a');
  assert.ok(fa?.historisk, 'gammel hogst funnet selv om flaten er grønn nå'); assert.equal(fa.hogstAar, 2019); assert.ok(fa.tydelig); assert.ok(SA.automatisk(fa));
  assert.ok(!r.funn.some((f) => f.bestandId === 'e'), 'én dårlig sommer er ikke hogst');
  const fr = r.funn.find((f) => f.bestandId === 'r'); assert.ok(fr && !fr.tydelig && !SA.automatisk(fr), 'grodde raskt til: manuell gjennomgang'); assert.match(SA.tekst(fr), /tynning eller ungskogpleie/);
  assert.deepEqual(SA.endringer(S.bestand[0], fa, { iAar: 2026 }), { hogstklasse: 2, alder: 7, volumDaa: 0, treantall: null, hoyde: null, tetthetsklasse: null }, 'grodd til: ungskog, 7 år');
  assert.match(SA.tekst(fa), /hogd mellom sommeren 2018 og sommeren 2019.*Planen har 35 år gammel skog.*grodd til igjen/);
  S.satAvvik = r; const res = SA.anvendAlle(S, { iAar: 2026, PC });
  assert.match(res.post.logg.join(' '), /Bestand a er satt til hogstklasse II, 7 år/);
  assert.equal(SA.automatiskPlan(S).usikker.length, 1);
});

test('Avvik fra satellitt: automatisk ajourføring bare av hogst etter grunnlagsåret, som én ajourføring, og varsel om nyere bilder', async () => {
  let PC; try { PC = (await import('polygon-clipping')).default; } catch { return; }
  const SA = await import('../js/satellitt-avvik.js'); const TH = await import('../js/trehoyde.js'); const { angre } = await import('../js/ajourforing.js');
  const lat0 = 60.5; const dLon = 200 / (111320 * Math.cos(lat0 * Math.PI / 180)); const dLat = 100 / 110540;
  const rekt = (lon0) => ({ type: 'Polygon', coordinates: [[[lon0, lat0], [lon0 + dLon, lat0], [lon0 + dLon, lat0 + dLat], [lon0, lat0 + dLat], [lon0, lat0]]] });
  const best = (id, lon0, takstAar) => ({ id, nr: id.slice(1), treslag: 'G', hogstklasse: 4, alder: 70, hoyde: 18, volumDaa: 25, areal: 20, takstAar, geometri: rekt(lon0), tiltak: [] });
  // b1: halve bestandet hogd. b2: hele hogd. b3: hele hogd, men før dataene (2025) ble etablert. b4: ukjent grunnlagsår.
  const S = { bestand: [best('b1', 10.5, 2020), best('b2', 10.51, 2020), { ...best('b3', 10.52, 2025), alder: 2, hogstklasse: 4 }, best('b4', 10.53, undefined)], ajourforinger: [] };
  const grense1 = TH.tilPiksel([10.5 + dLon / 2, lat0], 14)[0]; const fra2 = TH.tilPiksel([10.51 - dLon * 0.1, lat0], 14)[0];
  const hentS2 = (aar, fx, fy) => { const d = new Uint8Array(65536); for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) { const x = fx * 256 + px + 0.5; d[py * 256 + px] = aar >= 2024 && (x < grense1 || x > fra2) ? 115 : 170; } return Promise.resolve(d); };
  const res = await SA.finnAvvik(S, null, PC, { kilde: 's2', hentS2, aar: 2026, datoer: ['2026-07-23'], iAar: 2026 });
  S.satAvvik = { ...res, kilde: 's2', aar: 2026, datoer: ['2026-07-20', '2026-07-23'] };
  assert.deepEqual(SA.ventende(S).map((f) => f.bestandId).sort(), ['b1', 'b2', 'b4'], 'b3 er hogd før grunnlaget og vises ikke');
  const pl = SA.automatiskPlan(S); assert.equal(pl.bruk.length, 2); assert.equal(pl.manuelt.length, 1); assert.equal(pl.ukjent.length, 1); assert.equal(pl.nye, 1);
  // Gamle lagrede funn fra trehøyden og høydeavvik vises ikke lenger
  S.satAvvik.funn.push({ id: 'gammel', bestandId: 'b3', kilde: 'hoyde', type: 'lavere', status: 'ny' }, { id: 'gammel2', bestandId: 'b3', kilde: 's2', type: 'hoyere', status: 'ny' });
  assert.equal(SA.ventende(S).length, 3);
  const r = SA.anvendAlle(S, { iAar: 2026 });
  assert.equal(S.ajourforinger.length, 1, 'én ajourføring'); assert.ok(r.post.automatisk); assert.equal(r.brukt.length, 2); assert.equal(r.manuelt.length, 1);
  assert.equal(S.bestand.length, 5, 'b1 er delt'); assert.equal(S.bestand.find((b) => b.id === 'b2').hogstklasse, 1); assert.equal(S.bestand.find((b) => b.id === 'b3').hogstklasse, 4, 'b3 er urørt'); assert.equal(S.bestand.find((b) => b.id === 'b4').hogstklasse, 4, 'b4 er urørt');
  assert.equal(S.bestand.find((b) => b.id === 'b2').alder, 2, 'hogd 2024');
  assert.deepEqual(SA.ventende(S).map((f) => f.bestandId), ['b4'], 'b4 gjenstår for manuell gjennomgang');
  assert.ok(res.funn.filter((f) => f.status === 'brukt').every((f) => f.brukt.ajourforing === r.post.id));
  assert.ok(angre(S, r.post.id)); assert.equal(S.bestand.length, 4); assert.ok(S.bestand.every((b) => b.hogstklasse === 4 && b.areal === 20));
  // Nyere bilder
  S.satAvvik.laget = '2026-07-25';
  assert.equal(SA.nyereBilder(S, { aar: 2026, sisteDato: '2026-07-23' }), null);
  assert.deepEqual(SA.nyereBilder(S, { aar: 2026, sisteDato: '2026-08-14' }), { grunn: 'dato', aar: 2026, dato: '2026-08-14' });
  assert.deepEqual(SA.nyereBilder(S, { aar: 2027, sisteDato: '2027-06-30' }), { grunn: 'aar', aar: 2027 });
  // Scene som fantes da søket ble kjørt, men ikke ble brukt (skyer over eiendommen): ikke ny – ellers varsles det hver gang
  assert.equal(SA.nyereBilder({ satAvvik: { kilde: 's2', aar: 2026, metode: SA.METODE, laget: '2026-12-05', datoer: ['2026-06-25', '2026-07-20'] } }, { aar: 2026, sisteDato: '2026-08-03' }), null);
  assert.equal(SA.nyereBilder({ satAvvik: { kilde: 's2', aar: 2026, metode: SA.METODE, laget: '2026-08-05', datoer: ['2026-07-20'] } }, { aar: 2026, sisteDato: '2026-08-03' })?.grunn, 'dato', 'lagt ut rett etter søket: ny');
  assert.equal(SA.nyereBilder({ satAvvik: { kilde: 's2', aar: 2026, laget: '2026-12-05', datoer: ['2026-07-20'] } }, { aar: 2026, sisteDato: '2026-07-20' })?.grunn, 'metode', 'sjekket med en eldre utgave av søket: sjekkes på nytt');
});

test('Kildesjekk: varsler om nyere data for ajourføring (Kartverket-mosaikk, ny sommer, nytt trehøydekart, endret SR16)', async () => {
  const K = await import('../verktoy/kildesjekk.mjs');
  const kilder = (o = {}) => ({
    'data:kartverket-sentinel2': { id: 'data:kartverket-sentinel2', gruppe: 'Data for ajourføring', navn: 'Kartverket', ok: true, siste: 2025, iKoden: 2025, fingeravtrykk: 'a', ...o.kv },
    'data:sentinel2-aws': { id: 'data:sentinel2-aws', gruppe: 'Data for ajourføring', navn: 'S2', ok: true, sommer: 2026, scener: 80, fingeravtrykk: 'b', ...o.s2 },
    'data:meta-chm': { id: 'data:meta-chm', gruppe: 'Data for ajourføring', navn: 'CHM', ok: true, versjoner: ['forests/v1/', 'forests/v2/'], modeller: ['forests/v2/global/dinov3_global_chm_v2_ml3/'], iKoden: 'v2/global/dinov3_global_chm_v2_ml3', fingeravtrykk: 'c', ...o.chm },
    'data:sr16': { id: 'data:sr16', gruppe: 'Data for ajourføring', navn: 'SR16', ok: true, lag: ['SRRHOYDEM', 'SRRVOLMB'], fingeravtrykk: 'd', ...o.sr },
  });
  const naa = (o) => ({ tid: '2027-08-02T06:00:00Z', kilder: kilder(o), kode: {} });
  assert.deepEqual(K.vurder(naa(), naa()), [], 'ingenting nytt');
  assert.deepEqual(K.vurder(naa(), null), [], 'første kjøring uten nyheter');
  const f = K.vurder(naa({ kv: { siste: 2026, fingeravtrykk: 'a2' }, s2: { sommer: 2027, fingeravtrykk: 'b2' }, chm: { versjoner: ['forests/v1/', 'forests/v2/', 'forests/v3/'], fingeravtrykk: 'c2' }, sr: { lag: ['SRRHOYDEM', 'SRRVOLMB', 'SRRALDER'], fingeravtrykk: 'd2' } }), naa());
  assert.equal(f.length, 4);
  assert.match(f.find((x) => x.navn === 'Kartverket').tekst, /2026.*til 2025/); assert.match(f.find((x) => x.navn === 'Kartverket').tiltak, /SATELLITT_AAR/);
  assert.match(f.find((x) => x.navn === 'CHM').tekst, /forests\/v3\//); assert.match(f.find((x) => x.navn === 'SR16').tekst, /Nye: SRRALDER/);
  assert.equal(f.find((x) => x.navn === 'S2').nivaa, 'info');
  assert.match(K.vurder(naa({ sr: { ok: false, status: 503 } }), naa())[0].tekst, /Kunne ikke sjekkes/);
});

test('Nyeste satellittbilder (Sentinel-2): MGRS-ruter, scenevalg, skyfri NBR, fargebilde og API', async () => {
  const S2 = await import('../sentinel2.js'); const { deflateSync, gunzipSync } = await import('node:zlib');
  assert.equal(S2.mgrs(11.37, 60.8).rute, '32VPN'); assert.equal(S2.mgrs(10.75, 59.91).rute, '32VNM'); assert.equal(S2.mgrs(5.32, 60.39).rute, '32VKN'); assert.equal(S2.mgrs(18.95, 69.65).rute, '34WDC');
  // Kunstig COG med ett nivå: alle fliser peker på samme data (konstant verdi).
  const lagTiff = ({ w, flis, bits = 16, spp = 1, verdi }) => {
    const raa = Buffer.alloc(flis * flis * spp * (bits / 8));
    for (let i = 0; i < flis * flis; i++) for (let s = 0; s < spp; s++) { const v = Array.isArray(verdi) ? verdi[s] : verdi; if (bits === 16) raa.writeUInt16LE(v, (i * spp + s) * 2); else raa[i * spp + s] = v; }
    const data = deflateSync(raa); const n = Math.ceil(w / flis) ** 2; const dataPos = 8; const offPos = dataPos + data.length; const lenPos = offPos + n * 4; const ifd = lenPos + n * 4;
    const tagger = [[254, 4, 1, 0], [256, 4, 1, w], [257, 4, 1, w], [258, 3, 1, bits], [259, 3, 1, 8], [277, 3, 1, spp], [317, 3, 1, 1], [322, 3, 1, flis], [323, 3, 1, flis], [324, 4, n, offPos], [325, 4, n, lenPos]];
    const fil = Buffer.alloc(ifd + 2 + tagger.length * 12 + 4); fil.write('II', 0); fil.writeUInt16LE(42, 2); fil.writeUInt32LE(ifd, 4); data.copy(fil, dataPos);
    for (let t = 0; t < n; t++) { fil.writeUInt32LE(dataPos, offPos + t * 4); fil.writeUInt32LE(data.length, lenPos + t * 4); }
    let o = ifd; fil.writeUInt16LE(tagger.length, o); o += 2;
    for (const [tag, type, antall, v] of tagger) { fil.writeUInt16LE(tag, o); fil.writeUInt16LE(type, o + 2); fil.writeUInt32LE(antall, o + 4); if (type === 3 && antall === 1) fil.writeUInt16LE(v, o + 8); else fil.writeUInt32LE(v, o + 8); o += 12; }
    return fil;
  };
  const filer = {
    A: { 'B08.tif': lagTiff({ w: 10980, flis: 1024, verdi: 3000 }), 'B12.tif': lagTiff({ w: 5490, flis: 512, verdi: 500 }), 'SCL.tif': lagTiff({ w: 5490, flis: 512, bits: 8, verdi: 4 }), 'TCI.tif': lagTiff({ w: 10980, flis: 1024, bits: 8, spp: 3, verdi: [10, 20, 30] }) },
    B: { 'B08.tif': lagTiff({ w: 10980, flis: 1024, verdi: 900 }), 'B12.tif': lagTiff({ w: 5490, flis: 512, verdi: 800 }), 'SCL.tif': lagTiff({ w: 5490, flis: 512, bits: 8, verdi: 9 }), 'TCI.tif': lagTiff({ w: 10980, flis: 1024, bits: 8, spp: 3, verdi: [250, 250, 250] }) },
  };
  const item = (id, sky) => ({ properties: { datetime: id === 'A' ? '2026-07-20T10:00:00Z' : '2026-07-10T10:00:00Z', 'eo:cloud_cover': sky, 's2:nodata_pixel_percentage': 0, 'earthsearch:boa_offset_applied': true }, assets: { nir: { 'proj:transform': [10, 0, 600000, 0, -10, 6800040], 'raster:bands': [{ scale: 0.0001, offset: -0.1 }] }, swir22: { 'raster:bands': [{ scale: 0.0001, offset: -0.1 }] } } });
  const kall = [];
  const hent = async (url, o = {}) => {
    kall.push(url);
    if (url.includes('list-type=2')) {
      const p = decodeURIComponent(url.split('prefix=')[1]); const mnd = p.split('/').at(-2);
      const xml = mnd === '7' && p.includes('/32/V/PN/2026/') ? `<ListBucketResult><Prefix>${p}</Prefix><CommonPrefixes><Prefix>${p}S2A_32VPN_A_L2A/</Prefix></CommonPrefixes><CommonPrefixes><Prefix>${p}S2B_32VPN_B_L2A/</Prefix></CommonPrefixes><CommonPrefixes><Prefix>${p}S2B_32VPN_C_L2A/</Prefix></CommonPrefixes></ListBucketResult>` : `<ListBucketResult><Prefix>${p}</Prefix></ListBucketResult>`;
      return { ok: true, status: 200, text: async () => xml };
    }
    const m = url.match(/S2._32VPN_(\w)_L2A\/(.+)$/); if (!m) return { ok: false, status: 404 };
    if (m[2].endsWith('.json')) return m[1] === 'C' ? { ok: true, status: 200, json: async () => item('C', 95) } : { ok: true, status: 200, json: async () => item(m[1], m[1] === 'A' ? 5 : 20) };
    const fil = filer[m[1]]?.[m[2]]; if (!fil) return { ok: false, status: 404 };
    const [, a, b] = o.headers.Range.match(/bytes=(\d+)-(\d+)/); const del = fil.subarray(Number(a), Math.min(fil.length, Number(b) + 1));
    return { ok: true, status: 206, arrayBuffer: async () => del.buffer.slice(del.byteOffset, del.byteOffset + del.length) };
  };
  const s2 = S2.lagSentinel2({ hent, iAar: () => 2026 });
  const n = 2 ** 14; const x = Math.floor(((11.37 + 180) / 360) * n); const s = Math.sin((60.8 * Math.PI) / 180); const y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n);
  const sc = await s2.scener(S2.mgrs(11.37, 60.8), 2026);
  assert.deepEqual(sc.map((x) => x.id), ['S2A_32VPN_A_L2A', 'S2B_32VPN_B_L2A'], 'skyete scene (95 %) tas ikke med, minst skyer først');
  assert.equal(sc[0].offset, 0, 'BOA-forskyvningen er allerede brukt');
  const r = await s2.ra(2026, 14, x, y);
  // Scene B er sky (SCL 9) overalt, så bare A brukes: NBR = (0,30 − 0,05) / (0,30 + 0,05) = 0,714 → 171.
  assert.ok(r.data.every((v) => v === 171), `NBR ${r.data[0]}`); assert.deepEqual(r.datoer, ['2026-07-20']);
  const antall = kall.length; await s2.ra(2026, 14, x, y); assert.equal(kall.length, antall, 'scener, hoder og fliser bufres');
  assert.equal(await s2.ra(2026, 13, x >> 1, y >> 1), null, 'bare zoom 14'); assert.equal(await s2.ra(2016, 14, x, y), null, 'før 2017'); assert.equal(await s2.ra(2027, 14, x, y), null, 'framtiden');
  assert.equal(await s2.ra(2026, 14, 0, 0), null, 'utenfor Norge');
  const png = await s2.bilde(2026, 14, x, y); assert.equal(png.subarray(1, 4).toString(), 'PNG'); assert.ok(png.length > 100);
  assert.equal(await s2.bilde(2026, 12, x >> 2, y >> 2), s2.tomPng, 'bilde bare zoom 13–16');
  const info = await s2.info(2026, 14, x, y); assert.equal(info.rute, '32VPN'); assert.deepEqual(info.scener.map((x) => x.dato), ['2026-07-20', '2026-07-10']);
  // API
  const svar = (sti) => new Promise((ok) => { const res = { hode: null, writeHead(st, h) { this.st = st; this.hode = h; }, end(b) { ok({ st: this.st, hode: this.hode, b }); } }; if (!S2.sentinel2Api(s2, { method: 'GET', headers: {}, socket: {} }, res, sti)) ok(null); });
  assert.equal(await svar('/api/trehoyde/ra/14/1/1'), null);
  const a = await svar(`/api/sentinel2/ra/2026/14/${x}/${y}`); assert.equal(a.st, 200); assert.equal(a.hode['X-Datoer'], '2026-07-20'); assert.equal(gunzipSync(a.b).length, 65536);
  assert.equal((await svar(`/api/sentinel2/ra/2026/14/0/0`)).st, 204);
  assert.equal((await svar(`/api/sentinel2/bilde/2026/14/${x}/${y}.png`)).hode['Content-Type'], 'image/png');
  assert.equal((await svar(`/api/sentinel2/bilde/2026/14/${x}/${y}`)).st, 404);
  assert.equal(JSON.parse((await svar(`/api/sentinel2/info/2026/14/${x}/${y}`)).b).rute, '32VPN');
  assert.equal((await svar('/api/sentinel2/ra/2026/14/1')).st, 404);
  assert.equal((await new Promise((ok) => { const res = { writeHead(st) { this.st = st; }, end() { ok(this.st); } }; S2.sentinel2Api(null, { method: 'GET', headers: {}, socket: {} }, res, `/api/sentinel2/ra/2026/14/${x}/${y}`); })), 503);
  assert.equal((await new Promise((ok) => { const res = { writeHead(st) { this.st = st; }, end() { ok(this.st); } }; S2.sentinel2Api(s2, { method: 'POST', headers: {}, socket: {} }, res, `/api/sentinel2/ra/2026/14/${x}/${y}`); })), 405);
});

test('Trehøyde fra satellitt (Meta/WRI): COG-leser, kartfliser, Norge-grense og vurdering per bestand', async () => {
  const S = await import('../trehoyde.js'); const TH = await import('../js/trehoyde.js');
  const { deflateSync, gunzipSync } = await import('node:zlib');
  // Kunstig COG: nivå k har bredde 32768 >> k, fliser 512, og alle fliser i et nivå peker på samme data (verdi = 10 + k).
  // Pluss en maske (type 4) som skal hoppes over.
  const nivaer = [0, 1, 2, 3, 4, 5, 6].map((k) => ({ k, w: 32768 >> k, data: deflateSync(Buffer.alloc(512 * 512, 10 + k)) }));
  const ifder = [...nivaer.map((n) => ({ ...n, type: n.k ? 1 : 0 })), { k: 0, w: 32768, type: 4, data: deflateSync(Buffer.alloc(512 * 512, 255)) }];
  const deler = []; let pos = 8; const plass = (b) => { const o = pos; deler.push(b); pos += b.length; return o; };
  const ifdPos = [];
  for (const f of ifder) { f.dataPos = plass(f.data); const n = (f.w / 512) ** 2; f.offPos = plass(Buffer.alloc(n * 4)); f.lenPos = plass(Buffer.alloc(n * 4)); }
  for (const f of ifder) { ifdPos.push(pos); plass(Buffer.alloc(2 + 10 * 12 + 4)); }
  const fil = Buffer.alloc(pos); fil.write('II', 0); fil.writeUInt16LE(42, 2); fil.writeUInt32LE(ifdPos[0], 4);
  let p = 8; for (const b of deler) { b.copy(fil, p); p += b.length; }
  ifder.forEach((f, i) => {
    const n = (f.w / 512) ** 2; for (let t = 0; t < n; t++) { fil.writeUInt32LE(f.dataPos, f.offPos + t * 4); fil.writeUInt32LE(f.data.length, f.lenPos + t * 4); }
    const tagger = [[254, 4, 1, f.type], [256, 4, 1, f.w], [257, 4, 1, f.w], [258, 3, 1, 8], [259, 3, 1, 8], [317, 3, 1, 1], [322, 3, 1, 512], [323, 3, 1, 512], [324, 4, n, n === 1 ? f.dataPos : f.offPos], [325, 4, n, n === 1 ? f.data.length : f.lenPos]];
    let o = ifdPos[i]; fil.writeUInt16LE(tagger.length, o); o += 2;
    for (const [tag, type, antall, v] of tagger) { fil.writeUInt16LE(tag, o); fil.writeUInt16LE(type, o + 2); fil.writeUInt32LE(antall, o + 4); if (type === 3 && antall === 1) fil.writeUInt16LE(v, o + 8); else fil.writeUInt32LE(v, o + 8); o += 12; }
    fil.writeUInt32LE(ifdPos[i + 1] || 0, o);
  });
  const kall = []; const meta = { features: [{ properties: { acq_date: '2020-06-23' }, geometry: { type: 'Polygon', coordinates: [[[10, 60], [12, 60], [12, 61.5], [10, 61.5], [10, 60]]] } }] };
  const hent = async (url, o = {}) => {
    kall.push(url);
    if (url.endsWith('.geojson')) return url.includes('1200300202') ? { ok: true, status: 200, json: async () => meta } : { ok: false, status: 404 };
    if (!url.includes('1200300202')) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    const [, a, b] = o.headers.Range.match(/bytes=(\d+)-(\d+)/); const del = fil.subarray(Number(a), Math.min(fil.length, Number(b) + 1));
    return { ok: true, status: 206, arrayBuffer: async () => del.buffer.slice(del.byteOffset, del.byteOffset + del.length) };
  };
  assert.equal(S.quadkey(543, 292, 10), '1200211311');
  assert.deepEqual(S.vinduFor(16, 34870, 18766), { qk: '1200300202', niva: 1, px: 13824, py: 3584 });
  assert.ok(S.flisGyldig(16, 34870, 18766)); assert.ok(!S.flisGyldig(10, 543, 292), 'zoom 10 mangler nivå'); assert.ok(!S.flisGyldig(16, 0, 0), 'utenfor Norge');
  const th = S.lagTrehoyde({ hent });
  for (const z of [11, 13, 16, 17]) {
    const n = 2 ** (z - 10); const v = await th.vindu(z, 544 * n + 1, 293 * n); // innenfor fil 1200300202
    assert.ok(v && v.length === 65536 && v.every((x) => x === 10 + (17 - z)), `zoom ${z} leser riktig nivå`);
  }
  const antall = kall.length; await th.vindu(17, 69741, 37533); await th.vindu(17, 69741, 37533);
  assert.ok(kall.length - antall <= 1, 'hodet og flisene bufres');
  assert.equal(await th.vindu(16, 34000, 18766), null, 'fil som ikke finnes gir null');
  const png = await th.png(16, 34870, 18766); assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual(await th.dato(16, 34870, 18766), { dato: '2020-06-23' });
  assert.equal(S.fargeFor(1), null); assert.deepEqual(S.fargeFor(40), [122, 1, 119]);
  // API: åpen, bare Norge, og grense per IP
  const svar = () => { const r = { hoder: null, status: 0, kropp: null }; return { r, res: { headersSent: false, writeHead(s, h) { r.status = s; r.hoder = h; this.headersSent = true; }, end(b) { r.kropp = b; r.ferdig?.(); } } }; };
  const kjor = (sti, begr) => new Promise((ok) => { const { r, res } = svar(); r.ferdig = () => ok(r); S.trehoydeApi(th, { method: 'GET', headers: { origin: 'https://trond-web.github.io' }, socket: {} }, res, sti, {}, () => ({ 'Access-Control-Allow-Origin': 'x' }), begr); });
  const ra = await kjor('/api/trehoyde/ra/16/34870/18766'); assert.equal(ra.status, 200); assert.equal(gunzipSync(ra.kropp)[0], 11);
  assert.equal((await kjor('/api/trehoyde/ra/16/0/0')).status, 204);
  assert.equal((await kjor('/api/trehoyde/flis/16/0/0.png')).hoder['Content-Type'], 'image/png');
  assert.equal((await kjor('/api/trehoyde/ra/16/1/1.png')).status, 404);
  const grense = S.lagBegrensning({ perMinutt: 1 }); await kjor('/api/trehoyde/dato/16/34870/18766', grense); assert.equal((await kjor('/api/trehoyde/dato/16/34870/18766', grense)).status, 429);

  // Klient: statistikk for et kvadrat der høyden er 0 i venstre halvdel og 20 m i høyre
  const geom = { type: 'Polygon', coordinates: [[[11.5, 60.7], [11.51, 60.7], [11.51, 60.705], [11.5, 60.705], [11.5, 60.7]]] };
  const [mx] = TH.tilPiksel([11.505, 60.7]);
  const hentRa = async (z, x) => { const a = new Uint8Array(65536); for (let i = 0; i < 65536; i++) a[i] = x * 256 + (i % 256) + 0.5 >= mx ? 20 : 0; return a; };
  const st = await TH.statistikk(geom, (x, y) => hentRa(16, x, y));
  assert.equal(st.topp, 20); assert.ok(Math.abs(st.dekning - 0.5) < 0.05, `dekning ${st.dekning}`); assert.ok(st.n > 1000);
  const m = await TH.perBestand([{ id: 'a', geometri: geom }, { id: 'b' }], { hentRa, hentDato: async () => '2020-06-23' });
  assert.equal(m.size, 1); assert.equal(m.get('a').dato, '2020-06-23');
  // Vurdering mot planen
  const t = { topp: 20, snitt: 15, dekning: 0.8, n: 5000, dato: '2020-06-23' };
  const ok = TH.vurdering({ treslag: 'G', hoyde: 17, takstAar: 2019 }, t); assert.equal(ok.niva, 'ok'); assert.equal(ok.middel, 17.6);
  const av = TH.vurdering({ treslag: 'G', hoyde: 12, takstAar: 2010 }, t); assert.equal(av.niva, 'avvik'); assert.equal(av.forslag, null, 'satellitthøyden er bare opplysning'); assert.match(av.tekst, /høyere enn planen/); assert.match(av.tekst, /endrer ikke planen/);
  assert.equal(TH.vurdering({ treslag: 'G', hoyde: 18 }, { ...t, dekning: 0.05 }).niva, 'hogd');
  assert.equal(TH.vurdering({ treslag: 'G', hoyde: 18 }, { ...t, n: 50 }).niva, 'usikker');
  assert.equal(TH.vurdering({ treslag: 'G', hoyde: 18 }, null), null);
});

test('Skjøtselsregler: treslag etter voksested og råte, plantetall, tynningsgrenser og tidlig hogst av gammel og råten gran', async () => {
  const R = await import('../js/skjotselsregler.js');
  // Treslag etter markfuktighet og bonitet
  assert.equal(R.treslagValg({ treslag: 'G', bonitet: 14, vegetasjon: { kode: '4a' } }).treslag, 'F');
  assert.equal(R.treslagValg({ treslag: 'F', bonitet: 23, vegetasjon: { kode: '6c' } }).treslag, 'G');
  const begge = R.treslagValg({ treslag: 'G', bonitet: 17, vegetasjon: { kode: '6b' } }); assert.equal(begge.treslag, 'G'); assert.equal(begge.skifte, false);
  assert.equal(R.treslagValg({ treslag: 'G', bonitet: 17, markfukt: { andeler: { d0: 0.5 } } }).treslag, 'G');
  assert.equal(R.treslagValg({ treslag: 'G', bonitet: 17 }).kilder.length, 0); // ukjent voksested: ingen endring
  // Råte: ≥ 35 % i gran gir skifte til furu, på fuktig mark bjørk
  assert.equal(R.raateAndel({ merknad: 'Mye råte, ca. 40 % i stubbene' }), 40); assert.equal(R.raateAndel({ raate: '20' }), 20);
  const r = R.treslagValg({ treslag: 'G', bonitet: 20, raate: 40 }); assert.equal(r.treslag, 'F'); assert.ok(r.skifte);
  assert.equal(R.treslagValg({ treslag: 'G', bonitet: 20, raate: 40, vegetasjon: { kode: '8a' } }).treslag, 'L');
  assert.equal(R.treslagValg({ treslag: 'G', bonitet: 20, raate: 20 }).skifte, false);
  // Plantetall: færre med markberedning; supplering under 75 %
  assert.equal(R.plantetallVoksested('G', 17), 210); assert.equal(R.plantetallVoksested('G', 17, { markberedt: false }), 230);
  assert.equal(R.plantetallVoksested('F', 11), 150); assert.equal(R.suppleringsgrense('G', 17), 158);
  assert.equal(R.sisteTynningHo('G'), 18); assert.equal(R.sisteTynningHo('F'), 20); assert.equal(R.maksUttak(true), 0.4);
  assert.ok(R.overholdtGran({ treslag: 'G' }, 70, 80)); assert.ok(!R.overholdtGran({ treslag: 'G' }, 70, 75));
  // Motoren: treslagsskifte ved planting etter hogst, glissen pleie uten tynning, tidlig hogst av gammel/råten gran
  const lag = (props) => normaliserBestand({ areal: 20, ...props }, null, props.areal || 20, 2026);
  const torr = lag({ nr: '1', treslag: 'G', bonitet: 14, alder: 0, volumDaa: 0, vegetasjon: '4a' });
  const gammel = lag({ nr: '2', treslag: 'G', bonitet: 17, alder: 140, volumDaa: 40, hoyde: 22 });
  const raaten = lag({ nr: '3', treslag: 'G', bonitet: 20, alder: 58, volumDaa: 35, hoyde: 20, raate: 45 });
  const S = { bestand: [torr, gammel, raaten], innstillinger: {} };
  const f = genererTiltak(S, { iAar: 2026, balanser: false });
  const pl = f.find((x) => x.b === torr && x.type === 'planting');
  assert.match(pl.kommentar, /Planting av furu.*treslagsskifte/); assert.equal(pl.treslagsskifte, 'F'); assert.match(pl.begrunnelse, /suppler/);
  const sg = f.find((x) => x.b === gammel && x.type === 'sluttavvirkning'); assert.ok(sg.aar <= 2027); assert.equal(sg.tidlig, 'overholdt'); assert.match(sg.begrunnelse, /skogfond/);
  const sr = f.find((x) => x.b === raaten && x.type === 'sluttavvirkning'); assert.ok(sr && sr.aar <= 2027, 'råten gran hogges tidlig'); assert.equal(sr.tidlig, 'raate');
  const pr = f.find((x) => x.b === raaten && x.type === 'planting'); assert.match(pr.kommentar, /furu/);
});

test('Fôrplan: grovfôrlager, rasjon for melkeku og sau, hønsefôr og budsjett fram til beiteslipp', async () => {
  const F = await import('../js/forplan.js');
  // Parti: analyse går foran typetall
  const p = F.parti({ type: 'eng1', antall: 10, fem: 0.95 }); assert.equal(p.fem, 0.95); assert.equal(p.aat, 82); assert.equal(p.kgTs, 2800); assert.ok(p.analyse);
  // Rasjon melkeku: energi dekkes, kraftfôr øker med ytelsen, tørrkua får ikke kraftfôr
  const r = F.rasjoner({ partier: [{ type: 'eng1', antall: 100 }] });
  const [tidlig, midt, sein, torr] = r.ku.faser;
  assert.ok(tidlig.kraftfor > midt.kraftfor && midt.kraftfor > sein.kraftfor); assert.equal(torr.kraftfor, 0);
  for (const f of r.ku.faser) assert.ok(Math.abs(f.fem - f.femBehov) < 0.2, f.navn);
  assert.deepEqual(r.ku.faser.flatMap((f) => f.merknader), [], 'god rasjon med tidlig slått');
  // Dårlig grovfôr: mer kraftfôr og merknader om protein / kraftfôrmengde
  const d = F.rasjoner({ partier: [{ type: 'sein', antall: 100 }], ku: { ytelse: 11000 } });
  assert.ok(d.ku.faser[0].kraftfor > tidlig.kraftfor); assert.ok(d.ku.faser[0].merknader.length > 0);
  // Sau: lite kraftfôr på vedlikehold, mer i laktasjon
  assert.equal(r.sau.faser[0].kraftfor, 0); assert.ok(r.sau.faser[2].femBehov > r.sau.faser[1].femBehov);
  // Budsjett: 30 kyr, 100 sau, 500 høner fra 6.12. til beiteslipp 20.5.
  const dh = { dyr: [{ slag: 'melkeku', antall: 30 }, { slag: 'sau', antall: 100 }, { slag: 'verpehone', antall: 500 }], forplan: { lagerDato: '2026-12-06', partier: [{ id: 'a', type: 'eng1', antall: 400 }], hons: { beholdning: 300, silo: 4000 } } };
  const b = F.forbudsjett(dh, { idag: '2026-12-06' });
  assert.equal(b.slipp, '2027-05-20'); assert.equal(b.dager, 165); assert.ok(b.rekker); assert.equal(b.maaneder.length, 12);
  assert.ok(b.maaneder[6].grovTs < b.maaneder[1].grovTs, 'mindre grovfôr i beitesesongen');
  assert.equal(b.silo.perDag, 59); assert.equal(b.silo.dager, 5); assert.equal(b.silo.fyllKg, 3700);
  assert.ok(Math.abs(b.aar.hons - 500 * 0.118 * 365) < 50);
  // For lite grovfôr: tomt før slipp, og kontrollpunkt
  dh.forplan.partier[0].antall = 200;
  const b2 = F.forbudsjett(dh, { idag: '2026-12-06' }); assert.ok(!b2.rekker); assert.ok(b2.tomDato < '2027-05-20'); assert.ok(b2.rundballer.mangler > 0);
  const k = F.kontrollerForplan(dh, { idag: '2026-12-06' });
  assert.ok(k.some((x) => x.nivaa === 'avvik' && /rekker ikke/.test(x.tittel))); assert.ok(k.some((x) => /siloen/.test(x.tittel)));
  assert.deepEqual(F.kontrollerForplan({ dyr: [{ slag: 'hest', antall: 2 }] }), [], 'bare for melkeku, sau og høns');
});

test('Markaforskriften: flategrense etter kommune, Nittedal ved rv. 4 og valgt grense', async () => {
  const M = await import('../js/markaforskrift.js');
  assert.equal(M.flategrense({ eiendom: { kommunenr: '3203' } }).daa, 30); // Asker
  assert.equal(M.flategrense({ eiendom: { kommunenr: '0301' } }).daa, 30); // Oslo
  assert.equal(M.flategrense({ eiendom: { kommune: 'Lunner' } }).daa, 50);
  assert.equal(M.flategrense({ eiendom: { kommunenr: 3036 } }).daa, 50); // Nannestad (gammelt nr.)
  const pt = (lon, lat) => ({ eiendom: { kommune: 'Nittedal' }, bestand: [{ geometri: { type: 'Point', coordinates: [lon, lat] } }] });
  assert.equal(M.flategrense(pt(10.83, 60.05)).daa, 30); assert.equal(M.flategrense(pt(10.95, 60.1)).daa, 50); assert.equal(M.flategrense(pt(10.95, 59.95)).daa, 30);
  assert.ok(M.flategrense(pt(10.95, 60.1)).usikker);
  assert.deepEqual([M.flategrense({ eiendom: { kommune: 'Lunner' }, markaFlate: { grense: 30 } }).daa, M.flategrense({ eiendom: { kommune: 'Lunner' }, markaFlate: { grense: 30 } }).kilde], [30, 'valgt']);
  assert.ok(M.aarTil2m(17) < M.aarTil2m(11) && M.aarTil2m(17, 'F') > M.aarTil2m(17, 'G'));
  assert.ok(M.gjelder({}, { id: 'x' }, 'marka')); assert.ok(!M.gjelder({}, { id: 'x' }, 'balansert'));
  assert.ok(M.gjelder({ marka: { iMarka: true, bestand: { x: 0.4 } } }, { id: 'x' }, 'balansert'));
  assert.ok(!M.gjelder({ marka: { iMarka: true, bestand: {} } }, { id: 'y' }, 'balansert'));
});

test('Hogstflater: planleggeren holder sammenhengende flater under grensa, deler store bestand og slår sammen naboer', async () => {
  const F = await import('../js/flater.js');
  const lon0 = 10.5; const lat0 = 59.9; const mx = 1 / (111320 * Math.cos(lat0 * Math.PI / 180)); const my = 1 / 110540;
  const R = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[lon0 + x0 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y0 * my]]] });
  const moden = { treslag: 'G', bonitet: 17, alder: 90, volumDaa: 30, tiltak: [] };
  // Fire hogstmodne bestand på rad (20 daa hver, 200 × 100 m) og ett stort på 70 daa lenger unna.
  const S = { bestand: [0, 1, 2, 3].map((i) => ({ id: `b${i}`, nr: `${i}`, areal: 20, ...moden, geometri: R(i * 200, 0, i * 200 + 200, 100) })) };
  S.bestand.push({ id: 'stor', nr: 'S', areal: 70, ...moden, geometri: R(0, 1000, 700, 1100) });
  const graf = F.naboGraf(S.bestand);
  assert.ok(graf.get('b0').has('b1') && graf.get('b1').has('b2') && !graf.get('b0').has('b2') && !graf.get('b0').has('stor'));
  const res = F.planleggFlater(S, S.bestand.map((b) => ({ b, aar: 2027, nedreAar: 2027 })), { iAar: 2027, slutt: 2056, grense: 30, graf, flytteKost: 0 });
  const hend = res.hendelser;
  for (let aar = 2027; aar <= 2056; aar++) for (const k of F.klynger(graf, hend, aar)) assert.ok(k.daa <= 30 + 1e-6, `flate ${k.daa} daa i ${aar}`);
  assert.equal(res.plan.get('stor').n, 3); assert.equal(res.plan.get('stor').deler.length, 3);
  const aar = res.plan.get('stor').deler.map((d) => d.aar); assert.ok(aar[1] - aar[0] >= 10 && aar[2] - aar[1] >= 10, `delene må vente på 2 m: ${aar}`);
  assert.equal(res.plan.get('b0').deler[0].aar, 2027); assert.equal(res.plan.get('b2').deler[0].aar, 2027); // annenhver kan tas med en gang
  assert.ok(res.plan.get('b1').deler[0].aar > 2027);
  // Med en ungskogflate på 15 daa ved siden av b0 blir b0 utsatt (20 + 15 > 30).
  const S2 = { bestand: [...S.bestand, { id: 'ung', nr: 'U', areal: 15, treslag: 'G', bonitet: 17, alder: 3, hogstklasse: 1, tiltak: [], geometri: R(-150, 0, 0, 100) }] };
  const g2 = F.naboGraf(S2.bestand);
  const r2 = F.planleggFlater(S2, [{ b: S2.bestand[0], aar: 2027, nedreAar: 2027 }], { iAar: 2027, slutt: 2056, grense: 30, graf: g2, hendelser: F.aapneNaa(S2, { iAar: 2027 }) });
  assert.ok(r2.plan.get('b0').deler[0].aar > 2027 && r2.plan.get('b0').utsatt > 0);
  // Samdrift: to små naboer (10 + 12 daa) der den ene ellers hogges om 3 år, tas sammen når flyttekostnaden er høy.
  const S3 = { bestand: [{ id: 'x', nr: 'X', areal: 10, ...moden, geometri: R(0, 0, 100, 100) }, { id: 'y', nr: 'Y', areal: 12, ...moden, geometri: R(100, 0, 220, 100) }] };
  const g3 = F.naboGraf(S3.bestand);
  const kand = [{ b: S3.bestand[0], aar: 2027, nedreAar: 2027 }, { b: S3.bestand[1], aar: 2030, nedreAar: 2027 }];
  const r3 = F.planleggFlater(S3, kand, { iAar: 2027, slutt: 2056, grense: 30, graf: g3, flytteKost: 20000, verdi: () => 0 });
  assert.equal(r3.plan.get('y').deler[0].aar, 2027); assert.deepEqual(r3.plan.get('y').samdrift, ['x']);
  const r4 = F.planleggFlater(S3, kand, { iAar: 2027, slutt: 2056, grense: 20, graf: g3, flytteKost: 20000, verdi: () => 0 });
  assert.notEqual(r4.plan.get('y').deler[0].aar, 2027, 'samdrift ikke når flata blir for stor');
});

test('Framskriving: sluttavvirkning av en del av bestandet tar ut volumet på delen', async () => {
  const { framskriv } = await import('../js/model.js');
  const b = { id: 'a', treslag: 'G', bonitet: 17, alder: 90, volumDaa: 30, areal: 60, tiltak: [{ type: 'sluttavvirkning', aar: 2027, status: 'planlagt', arealDaa: 30 }, { type: 'sluttavvirkning', aar: 2040, status: 'planlagt' }] };
  const { aarRader } = framskriv([b], 15, undefined, { startAar: 2027 });
  assert.ok(Math.abs(aarRader[0].avvirkning - 900) < 1, `halve volumet: ${aarRader[0].avvirkning}`);
  assert.equal(aarRader[0].avvType.flate, aarRader[0].avvirkning);
  assert.ok(aarRader[13].avvirkning > 0 && aarRader[14].staaende < aarRader[12].staaende / 5);
});

test('Tiltaksmotor «Marka og friluftsliv»: søknad før hogst, ingen plantevernmidler og flater innenfor 30 daa', async () => {
  const M = await import('../js/tiltaksmotor.js'); const F = await import('../js/flater.js');
  const lon0 = 10.5; const lat0 = 59.9; const mx = 1 / (111320 * Math.cos(lat0 * Math.PI / 180)); const my = 1 / 110540;
  const R = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[lon0 + x0 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y0 * my]]] });
  const S = { eiendom: { kommune: 'Bærum' }, innstillinger: {}, bestand: [0, 1, 2, 3, 4].map((i) => ({ id: `b${i}`, nr: `1-${i}`, areal: 20, treslag: 'G', bonitet: 20, alder: 85, volumDaa: 35, tiltak: [], geometri: R(i * 200, 0, i * 200 + 200, 100) })) };
  assert.ok(M.PRINSIPPER.marka);
  const f = M.genererTiltak(S, { iAar: 2027, horisont: 30, prinsipp: 'marka' });
  const hogst = f.filter((x) => x.type === 'sluttavvirkning');
  assert.ok(hogst.length >= 3);
  assert.ok(hogst.every((x) => x.kilder.includes('markaforskrift')));
  assert.ok(f.some((x) => x.regel === 'marka-soknad' && /§ 7/.test(x.kommentar)));
  assert.ok(f.filter((x) => x.type === 'planting').every((x) => /plantevernmidler er ikke tillatt/.test(x.begrunnelse)));
  const kopi = { ...S, bestand: S.bestand.map((b) => ({ ...b, tiltak: f.filter((x) => x.b.id === b.id).map(M.tilTiltak) })) };
  const t = F.flateTidslinje(kopi, { iAar: 2027, horisont: 30, grense: 30 });
  assert.ok(t.aar.every((r) => r.maksFlate <= 30 + 1e-6), `største flate ${Math.max(...t.aar.map((r) => r.maksFlate))}`);
  assert.ok(t.aar.some((r) => r.flate > 0) && t.aar[0].tilvekst > 0);
  // Uten Marka (balansert, utenfor markagrensa) kommer ingen søknader.
  const g = M.genererTiltak(S, { iAar: 2027, horisont: 30, prinsipp: 'balansert' });
  assert.ok(!g.some((x) => x.regel === 'marka-soknad'));
  // Innenfor markagrensa gjelder reglene uansett prinsipp.
  const h = M.genererTiltak({ ...S, marka: { iMarka: true, bestand: Object.fromEntries(S.bestand.map((b) => [b.id, 1])) } }, { iAar: 2027, horisont: 30, prinsipp: 'okonomi' });
  assert.ok(h.some((x) => x.regel === 'marka-soknad'));
  const ui = await import('../js/flater-ui.js');
  const html = ui.flaterKortHtml(t, { valgt: 2027, grenseInfo: { tekst: '30 daa (Bærum)' } });
  assert.ok(/<svg/.test(html) && /grense 30 daa/.test(html) && /id="flAar"/.test(html));
});

test('Tiltaksmotor «Marka»: hogst skogeieren har lagt inn selv får foryngelse, søknad og videre drift av resten', async () => {
  const M = await import('../js/tiltaksmotor.js'); const F = await import('../js/flater.js');
  const lon0 = 10.5; const lat0 = 59.9; const mx = 1 / (111320 * Math.cos(lat0 * Math.PI / 180)); const my = 1 / 110540;
  const R = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[lon0 + x0 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y0 * my], [lon0 + x1 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y1 * my], [lon0 + x0 * mx, lat0 + y0 * my]]] });
  const moden = { treslag: 'G', bonitet: 20, alder: 85, volumDaa: 35 };
  const S = { eiendom: { kommune: 'Bærum' }, innstillinger: {}, bestand: [
    { id: 'a', nr: '1', areal: 40, ...moden, geometri: R(0, 0, 400, 100), tiltak: [{ id: 'e1', type: 'sluttavvirkning', aar: 2027, status: 'planlagt', arealDaa: 20 }] },
    { id: 'b', nr: '2', areal: 15, ...moden, geometri: R(0, 500, 150, 600), tiltak: [{ id: 'e2', type: 'sluttavvirkning', aar: 2028, status: 'planlagt' }] },
  ] };
  const f = M.genererTiltak(S, { iAar: 2027, horisont: 30, prinsipp: 'marka' });
  const fa = f.filter((x) => x.b.id === 'a'); const fb = f.filter((x) => x.b.id === 'b');
  assert.ok(fa.some((x) => x.type === 'planting' && x.arealDaa === 20 && x.aar === 2028 && /Etter hogsten du har lagt inn i 2027/.test(x.begrunnelse)));
  assert.ok(fb.some((x) => x.type === 'planting' && x.aar === 2029 && x.arealDaa == null));
  assert.ok(fa.some((x) => x.regel === 'marka-soknad' && x.soknadFor === 2027) && fb.some((x) => x.regel === 'marka-soknad' && x.soknadFor === 2028));
  const rest = fa.find((x) => ['sluttavvirkning', 'lukkethogst'].includes(x.type) && x.kilde !== 'egen');
  assert.ok(rest && rest.arealDaa === 20 && rest.aar >= 2028, 'resten av bestandet planlegges');
  if (rest.type === 'sluttavvirkning') assert.ok(rest.aar >= 2027 + 10, `resten må vente til den første delen har nådd 2 m (20 + 20 > 30 daa): ${rest.aar}`);
  assert.ok(!f.some((x) => x.b.id === 'b' && x.type === 'sluttavvirkning'), 'ingen ny hogst der hele bestandet alt er lagt inn');
  // Bare med prinsippet «Marka og friluftsliv» – også når bestandene ligger i Marka og et annet prinsipp er valgt.
  for (const prinsipp of ['balansert', 'okonomi']) {
    const g = M.genererTiltak({ ...S, marka: { iMarka: true, bestand: { a: 1, b: 1 } } }, { iAar: 2027, horisont: 30, prinsipp });
    assert.ok(!g.some((x) => x.etterEgenHogst || x.soknadFor === 2027 || x.soknadFor === 2028), prinsipp);
    assert.ok(!g.some((x) => x.b.id === 'a' && ['sluttavvirkning', 'lukkethogst'].includes(x.type)), `${prinsipp}: ingen restdrift`);
  }
  // Egen hogst over grensa varsles i «Hogstflater år for år».
  const S2 = { ...S, bestand: [{ ...S.bestand[0], tiltak: [{ id: 'e3', type: 'sluttavvirkning', aar: 2027, status: 'planlagt' }] }] };
  const t = F.flateTidslinje(S2, { iAar: 2027, horisont: 5, grense: 30 });
  assert.deepEqual(t.aar[0].over[0].egne, ['a']);
  const ui = await import('../js/flater-ui.js');
  assert.ok(/Hogst du har lagt inn selv gir en sammenhengende flate på 40,0 daa i 2027/.test(ui.flaterKortHtml(t, { valgt: 2027, nr: (id) => id })));
  assert.ok(!/Hogst du har lagt inn selv/.test(ui.flaterKortHtml(t, { valgt: 2027, nr: (id) => id, egneVarsel: false })));
});

test('Foryngelse etter hogst ved ajourføring: markberedning, planting og ungskogpleie med antall og årstall, automatisk eller til bekreftelse', async () => {
  const FY = await import('../js/foryngelse.js'); const SA = await import('../js/satellitt-avvik.js'); const TM = await import('../js/tiltaksmotor.js');
  const b = { id: 'g', nr: '3', treslag: 'G', bonitet: 17, areal: 20, vegetasjon: { kode: '4c' } };
  // Gran G17 hogd om høsten: markberedning og planting våren etter, frist tre år etter hogsten, ungskogpleie ca. 3 m.
  const p = FY.foryngelsesplan(b, { hogstAar: 2026, hogstMnd: 10, iAar: 2026 });
  assert.deepEqual(p.map((t) => `${t.type}:${t.aar}:${t.frist}`), ['markberedning:2027:2027', 'planting:2027:2029', 'ungskogpleie:2038:2041']);
  assert.equal(p[1].plantetall, 210); assert.equal(p[1].planter, 4200); assert.equal(p[0].flekkerDaa, 260); assert.equal(p[0].flekker, 5200);
  assert.match(p[0].kommentar, /^Markberedning 2027 \(våren\) – ca\. 260 flekker\/daa, totalt ca\. 5[\s ]200 flekker på 20 daa$/);
  assert.match(p[1].kommentar, /^Planting av gran 2027 – senest 2029: ca\. 210 planter\/daa/);
  assert.match(p[1].begrunnelse, /foryngelsesplikt/i);
  // Hogd om sommeren: markberedning samme høst. Furu på tørr mark (treslagsskifte fra gran). Organisk jord: ingen markberedning.
  assert.equal(FY.foryngelsesplan(b, { hogstAar: 2026, hogstMnd: 6, iAar: 2026 })[0].aar, 2026);
  const tort = FY.foryngelsesplan({ ...b, bonitet: 11, vegetasjon: { kode: '4a' } }, { hogstAar: 2026, iAar: 2026 }); assert.equal(tort.find((t) => t.type === 'planting').treslag, 'F');
  assert.deepEqual(FY.foryngelsesplan({ ...b, vegetasjon: { kode: '8c' } }, { hogstAar: 2026, iAar: 2026 }).map((t) => t.type), ['planting', 'ungskogpleie']);
  // Fristen er passert: planting straks, med høy prioritet.
  const sen = FY.foryngelsesplan(b, { hogstAar: 2020, iAar: 2026 }); assert.deepEqual(sen.map((t) => `${t.type}:${t.aar}`), ['markberedning:2026', 'planting:2026', 'ungskogpleie:2037']); assert.equal(sen[1].prioritet, 1);
  // Bekreft (standard): forslagene venter i S.tiltaksforslag. Motoren legger ikke inn egen foryngelse så lenge.
  const S = { bestand: [{ ...b, hogstklasse: 1, alder: 0, tiltak: [{ id: 'm1', type: 'planting', aar: 2031, status: 'planlagt', kilde: 'motor' }] }] };
  const r = FY.leggForyngelse(S, S.bestand[0], { hogstAar: 2026, hogstMnd: 10, iAar: 2026, ajourId: 'aj1' });
  assert.equal(r.modus, 'bekreft'); assert.equal(S.tiltaksforslag.length, 3); assert.equal(S.bestand[0].tiltak.length, 1);
  assert.ok(!TM.genererTiltak(S, { iAar: 2026, horisont: 20 }).some((f) => f.b.id === 'g' && ['markberedning', 'planting', 'ungskogpleie'].includes(f.type)));
  assert.equal(FY.godtaForslag(S, [S.tiltaksforslag[1].id]), 1);
  assert.deepEqual(S.bestand[0].tiltak.map((t) => `${t.type}:${t.aar}:${t.kilde}`), ['planting:2027:ajourforing'], 'motorens gamle planting erstattes');
  FY.angreForslag(S, 'aj1'); assert.equal(S.tiltaksforslag, undefined);
  // Automatisk: rett inn i planen.
  const S2 = { foryngelseModus: 'auto', bestand: [{ ...b, tiltak: [] }] };
  FY.leggForyngelse(S2, S2.bestand[0], { hogstAar: 2026, iAar: 2026 }); assert.equal(S2.bestand[0].tiltak.length, 3); assert.ok(S2.bestand[0].tiltak.every((t) => t.motor?.begrunnelse && t.status === 'planlagt'));
  // Satellitt: hogstfunn gir foryngelse etter brukerens valg, og angre fjerner forslagene.
  const g = { type: 'Polygon', coordinates: [[[10, 60], [10.01, 60], [10.01, 60.01], [10, 60.01], [10, 60]]] };
  const S3 = { bestand: [{ ...b, id: 's', nr: '5', hogstklasse: 5, alder: 90, volumDaa: 30, geometri: g, tiltak: [] }], satAvvik: { funn: [] } };
  const f = { id: 'f1', bestandId: 's', type: 'hogd', kilde: 's2', status: 'ny', hogstAar: 2026, aar: 2026, valg: 'hele', geo: g, areal: 20 };
  S3.satAvvik.funn.push(f);
  const post = SA.anvend(S3, f, { iAar: 2026, idag: '2026-12-10' });
  assert.equal(S3.tiltaksforslag.length, 3); assert.ok(S3.tiltaksforslag.every((t) => t.ajourId === post.id && t.kilde === 'satellitt'));
  assert.ok(post.logg.some((l) => /Foryngelse for bestand 5 foreslått/.test(l)));
  const { angre } = await import('../js/ajourforing.js'); assert.ok(angre(S3, post.id)); assert.equal(S3.tiltaksforslag, undefined);
  // Eldre hogst som er blitt ungskog: bare ungskogpleie.
  const kp = FY.foryngelsesplan(b, { hogstAar: 2019, iAar: 2026, kunPleie: true, alder: 7 }); assert.deepEqual(kp.map((t) => `${t.type}:${t.aar}`), ['ungskogpleie:2031']);
});

test('Oppdrag fra foryngelsestiltak: flekker, plantetall og treslag hentes fra tiltakene', async () => {
  const OP = await import('../js/oppdrag.js'); let n = 0; const nyId = (p) => `${p}${++n}`;
  const a = { id: 'a', nr: '1', areal: 10, tiltak: [{ id: 'm', type: 'markberedning', aar: 2027, flekkerDaa: 260, arealDaa: 10 }, { id: 'p', type: 'planting', aar: 2027, plantetall: 210, treslag: 'F', arealDaa: 10 }] };
  const b = { id: 'b', nr: '2', areal: 30, tiltak: [{ id: 'm2', type: 'markberedning', aar: 2027, flekkerDaa: 280, arealDaa: 30 }] };
  const S = { bestand: [a, b], oppdrag: [] };
  const { oppdrag } = OP.lagOppdrag(S, [{ bestand: a, tiltak: a.tiltak[0] }, { bestand: b, tiltak: b.tiltak[0] }, { bestand: a, tiltak: a.tiltak[1] }], { nyId, iAar: 2026 });
  assert.equal(oppdrag.find((o) => o.type === 'markberedning').felt.flekker, 280, 'veid snitt (260·10 + 280·30) / 40 = 275 → 280');
  const pl = oppdrag.find((o) => o.type === 'planting'); assert.equal(pl.felt.planter, 210); assert.equal(pl.felt.treslag, 'Furu');
});

test('Kartbilde: georeferert JPG – UTM-utsnitt, verdensfil, projeksjon, ruter og bakgrunn i UTM', async () => {
  const KB = await import('../js/kartbilde.js'); const { geoTilUtm, utmTilGeo } = await import('../js/proj.js');
  assert.equal(KB.standardSone(10.5), 32); assert.equal(KB.standardSone(15), 33); assert.equal(KB.standardSone(25), 35);
  const sv = [10.45, 59.83]; const no = [10.47, 59.84];
  const u = KB.utsnitt(sv, no, { opplosning: 0.5 });
  assert.equal(u.sone, 32); assert.equal(u.epsg, 25832);
  // Utsnittet dekker alle fire hjørnene, og kantene ligger på hele piksler.
  for (const [lon, lat] of [[sv[0], sv[1]], [no[0], sv[1]], [no[0], no[1]], [sv[0], no[1]]]) { const [x, y] = geoTilUtm(lon, lat, 32); assert.ok(x >= u.xmin && x <= u.xmax && y >= u.ymin && y <= u.ymax); }
  assert.equal(u.xmin % 0.5, 0); assert.equal(u.bredde, (u.xmax - u.xmin) / 0.5);
  // Verdensfil: pikselstørrelse, rotasjon 0, og midten av pikselen øverst til venstre.
  const w = KB.verdensfil(u).trim().split(/\r\n/).map(Number);
  assert.deepEqual(w.slice(0, 4), [0.5, 0, 0, -0.5]); assert.equal(w[4], u.xmin + 0.25); assert.equal(w[5], u.ymax - 0.25);
  // Et punkt i kartet havner på riktig piksel.
  const [px, py] = KB.tilPiksel(u)(...geoTilUtm(10.46, 59.835, 32)); const [x, y] = [w[4] + (px - 0.5) * w[0], w[5] + (py - 0.5) * w[3]];
  const fasit = geoTilUtm(10.46, 59.835, 32); assert.ok(Math.abs(x - fasit[0]) < 1e-6 && Math.abs(y - fasit[1]) < 1e-6);
  assert.match(KB.prj(33), /ETRS_1989_UTM_Zone_33N.*Central_Meridian",15\.0/); assert.match(KB.auxXml(35), /AUTHORITY\[&quot;EPSG&quot;,&quot;25835&quot;\]|AUTHORITY\["EPSG","25835"\]/);
  // Store utsnitt: grovere oppløsning så bildet ikke blir for stort for nettleseren.
  const r = KB.bestOpplosning([10.2, 59.7], [10.6, 59.9]); assert.ok(!KB.forStort(KB.utsnitt([10.2, 59.7], [10.6, 59.9], { opplosning: r }))); assert.ok(r >= 2);
  // Bakgrunnen hentes i ruter som dekker hele bildet uten overlapp.
  const ru = KB.ruter({ ...u, bredde: 9000, hoyde: 5000 }, 4000); assert.equal(ru.length, 6); assert.equal(ru.reduce((s, x) => s + x.w * x.h, 0), 9000 * 5000);
  assert.match(KB.bakgrunnUrl('topo', ru[0], 25832), /wms\.topo\?.*CRS=EPSG:25832&BBOX=[\d.]+,[\d.]+,[\d.]+,[\d.]+&WIDTH=4000&HEIGHT=4000/);
  assert.equal(KB.bakgrunnUrl('flyfoto', ru[0], 25832), null, 'flyfoto hentes som fliser');
  // Flyfoto: fliser i Web Mercator regnes om til UTM. Et kunstig flisbilde der fargen er pikselposisjonen, viser at hver
  // UTM-piksel henter fargen fra riktig sted (innenfor en halv flispiksel).
  const liten = { ...u, bredde: 200, hoyde: 120, xmax: u.xmin + 100, ymin: u.ymax - 60 };
  const fp = KB.flisPlan(liten, { maksZoom: 19 }); assert.ok(fp.bakke <= 0.5 && fp.bakke > 0.5 / 2.2, `zoom ${fp.z}, ${fp.bakke} m`);
  assert.ok(KB.flisPlan(u, { maksZoom: 19, maks: 1e6 }).z < fp.z, 'færre fliser når mosaikken blir for stor');
  const kb = fp.bredde; const kh = fp.hoyde; const kilde = new Float32Array(kb * kh * 4);
  for (let y = 0; y < kh; y++) for (let x = 0; x < kb; x++) { const o = (y * kb + x) * 4; kilde[o] = x; kilde[o + 1] = y; }
  const ut = KB.omprojiser(kilde, kb, kh, fp, liten, new Float32Array(200 * 120 * 4));
  for (const [px, py] of [[0, 0], [117, 63], [199, 119]]) {
    const [lon, lat] = utmTilGeo(liten.xmin + (px + 0.5) * 0.5, liten.ymax - (py + 0.5) * 0.5, 32); const [mx, my] = KB.mercPiksel(lon, lat, fp.z);
    const o = (py * 200 + px) * 4; assert.ok(Math.abs(ut[o] - (mx - fp.x0 * 256 - 0.5)) < 0.05 && Math.abs(ut[o + 1] - (my - fp.y0 * 256 - 0.5)) < 0.05, `piksel ${px},${py}`);
  }
  assert.equal(KB.bakgrunnUrl('hvit', ru[0], 25832), null);
  assert.equal(KB.trygtNavn('Asker 37/1 – Sætre'), 'Asker_37_1_Saetre');
  assert.deepEqual(KB.utmFra([10.46, 59.835], 32), geoTilUtm(10.46, 59.835, 32));
  assert.match(KB.lesMeg(u, { navn: 'x', bakgrunn: 'topo' }), /EPSG:25832[\s\S]*x\.jgw[\s\S]*© Kartverket/);
  assert.match(KB.lesMeg(u, { navn: 'x', bakgrunn: 'topo', innhold: ['Veier'], ikkeMed: ['Kulturminner (Riksantikvaren)'] }), /Kartlag: Veier\r\nIkke med[^\r]*: Kulturminner \(Riksantikvaren\)/); // lag som ikke kunne hentes, listes ikke som med
});

test('Kartbilde: PDF for utskrift – målestokk, ramme og gyldig PDF med bilde', async () => {
  const KP = await import('../js/kartpdf.js');
  const leg = [{ rgb: [10, 200, 30], tekst: 'Hogstklasse V – hogstmoden' }, { rgb: [27, 28, 25], tekst: 'Bestandsgrense', type: 'linje' }, { rgb: [208, 59, 59], tekst: 'Eiendomsgrense', type: 'stiplet' }];
  const o = KP.oppsett({ papir: 'A4', tittel: 'Mitt kart', legende: leg });
  assert.ok(o.ramme.w === 190 && o.ramme.h > 200 && o.ramme.y > 20, JSON.stringify(o.ramme));
  const l = KP.oppsett({ papir: 'A3', liggende: true }); assert.equal(l.W, 420); assert.ok(l.ramme.h > KP.oppsett({ papir: 'A3', liggende: true, tittel: 'x' }).ramme.h, 'tittel tar plass');
  // Minste standard målestokk der ruta får plass i rammen.
  assert.equal(KP.tilpassMalestokk(900, 500, { w: 190, h: 240 }), 5000);
  assert.equal(KP.tilpassMalestokk(950, 500, { w: 190, h: 240 }), 5000);
  assert.equal(KP.tilpassMalestokk(960, 500, { w: 190, h: 240 }), 7500);
  // Utsnittet: rammen i målestokk, midt i ruta, med piksler for 200 dpi.
  const u = KP.kartUtsnitt([10.46, 59.835], { w: 190, h: 240 }, 5000, 32);
  assert.ok(Math.abs(u.meterBredde - 950) < 1e-6 && Math.abs(u.meterHoyde - 1200) < 1e-6);
  assert.equal(u.bredde, Math.round(190 / 25.4 * 200)); assert.equal(u.epsg, 25832);
  const [cx, cy] = geoTilUtm(10.46, 59.835, 32); assert.ok(Math.abs((u.xmin + u.xmax) / 2 - cx) < 1e-6 && Math.abs((u.ymin + u.ymax) / 2 - cy) < 1e-6);
  const s = KP.strekMalestokk(5000, 190); assert.equal(s.meter, 250); assert.equal(s.mm, 50); assert.equal(s.tekst, '250 m');
  assert.equal(KP.strekMalestokk(50000, 190).tekst, '2,5 km');
  assert.equal(KP.malestokkTekst(10000), '1:10 000');
  // PDF-en: gyldig oppbygning, riktige xref-posisjoner, JPEG som bilde, æøå og valgfrie deler.
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
  const pdf = KP.lagKartPdf({ jpeg, bilde: [100, 80], oppsett: o, tittel: 'Mitt kart – Sætre', malestokk: 5000, legende: leg, bunntekst: 'EUREF89 UTM 32' });
  const t = Buffer.from(pdf).toString('latin1');
  assert.ok(t.startsWith('%PDF-1.4') && t.trimEnd().endsWith('%%EOF'));
  const xref = Number(t.match(/startxref\n(\d+)/)[1]); assert.equal(t.slice(xref, xref + 4), 'xref');
  const pos = [...t.slice(xref).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  pos.forEach((p, i) => assert.equal(t.slice(p, p + String(i + 1).length + 6), `${i + 1} 0 obj`));
  assert.match(t, /\/Subtype \/Image \/Width 100 \/Height 80 .*\/Filter \/DCTDecode \/Length 9 >>\nstream\n\xff\xd8/);
  assert.match(t, /S\\346tre/); assert.match(t, /M\\345lestokk 1:5 000/); assert.match(t, /\(N\) Tj/); assert.match(t, /Hogstklasse V/);
  const uten = Buffer.from(KP.lagKartPdf({ jpeg, bilde: [100, 80], oppsett: KP.oppsett({}), malestokk: 5000, visMalestokk: false, nordpil: false })).toString('latin1');
  assert.doesNotMatch(uten, /lestokk|\(N\) Tj|Tegnforklaring/);
});

test('Kartbilde: kartlagene som i kartet – WMS i UTM, Leaflet-ringer, gjennomsiktige fliser og tegnforklaring', async () => {
  const KB = await import('../js/kartbilde.js'); const KP = await import('../js/kartpdf.js');
  // WMS-laget fra kartet hentes rett i UTM med samme lag og stil.
  const rute = { boks: [590000.1234, 6630000, 590500, 6630400], w: 1000, h: 800 };
  const u13 = KB.wmsUtmUrl('https://wms.example.no/wms?', { service: 'WMS', request: 'GetMap', layers: 'a,b', styles: '', format: 'image/png', transparent: true, version: '1.3.0', width: 256, height: 256, crs: 'EPSG:3857' }, rute, 25832);
  assert.match(u13, /^https:\/\/wms\.example\.no\/wms\?SERVICE=WMS&REQUEST=GetMap&LAYERS=a%2Cb&STYLES=&FORMAT=image%2Fpng&TRANSPARENT=true&VERSION=1\.3\.0&CRS=EPSG%3A25832&BBOX=590000\.123%2C6630000%2C590500%2C6630400&WIDTH=1000&HEIGHT=800$/);
  const u11 = KB.wmsUtmUrl('https://x.no/wms?map=y', { layers: 'k', version: '1.1.1', srs: 'EPSG:3857' }, rute, 25833);
  assert.match(u11, /\?map=y&LAYERS=k&VERSION=1\.1\.1&SRS=EPSG%3A25833&BBOX=/); assert.doesNotMatch(u11, /CRS=/);
  // Leaflets getLatLngs (polygon, multipolygon, linje) → ringer.
  const ll = (lng, lat) => ({ lng, lat });
  assert.deepEqual(KB.latLngRinger([ll(1, 2), ll(3, 4)]), [[[1, 2], [3, 4]]]);
  assert.deepEqual(KB.latLngRinger([[[ll(1, 2)], [ll(5, 6)]], [[ll(7, 8)]]]), [[[1, 2]], [[5, 6]], [[7, 8]]]);
  // Gjennomsiktige fliser: fargen vektes med gjennomsiktigheten, så kantene ikke blir mørke.
  const u = KB.utsnitt([10.46, 59.835], [10.462, 59.836], { sone: 32, opplosning: 1 });
  const fp = KB.flisPlan(u, { maksZoom: 17 }); const kilde = new Uint8ClampedArray(fp.bredde * fp.hoyde * 4);
  for (let i = 0; i < kilde.length; i += 8) { kilde[i] = 200; kilde[i + 1] = 40; kilde[i + 2] = 10; kilde[i + 3] = 255; } // annenhver piksel rød, resten helt gjennomsiktig (svart)
  const ut = KB.omprojiser(kilde, fp.bredde, fp.hoyde, fp, u, new Uint8ClampedArray(u.bredde * u.hoyde * 4), { alfa: true });
  for (let i = 0; i < ut.length; i += 4) if (ut[i + 3] > 0) assert.ok(ut[i] >= 199 && ut[i + 1] <= 41, `piksel ${i / 4}: ${ut[i]},${ut[i + 1]}`);
  assert.ok(ut.some((v, i) => i % 4 === 3 && v > 60 && v < 200), 'delvis gjennomsiktig');
  // Tegnforklaringen: en overskrift står aldri nederst i en kolonne.
  const leg = [{ tekst: 'a' }, { type: 'overskrift', tekst: 'H' }, { tekst: 'c' }, { tekst: 'd' }];
  const { rader, pos } = KP.legendePlass(leg, 2);
  assert.equal(rader, 3); assert.deepEqual(pos.map((x) => [x.k, x.r]), [[0, 0], [0, 1], [0, 2], [1, 0]]);
  assert.deepEqual(KP.legendePlass([{ tekst: 'a' }, { tekst: 'b' }, { type: 'overskrift', tekst: 'H' }, { tekst: 'c' }], 2).pos[2], { k: 1, r: 0 });
  for (const [i, l] of leg.entries()) if (l.type === 'overskrift') assert.ok(pos[i].r < rader - 1);
});

test('NIBIO uten KML: stiene kobles riktig selv når kartet tegner i en annen rekkefølge enn figurlista', async () => {
  const N = await import('../js/nibio-vektor.js');
  // 30 figurer i et rutenett; GetFeatureInfo lister dem i én rekkefølge, SVG-en tegner dem stokket (slik NIBIO gjør for
  // store eiendommer). Før kom koblingen ut av takt og mistet de fleste figurene.
  const fig = []; for (let i = 0; i < 30; i++) { const x = (i % 6) * 15 + 2; const y = Math.floor(i / 6) * 18 + 2; fig.push({ id: 100 + i, px: [x, y, x + 10 + (i % 3), y + 12 + (i % 4)] }); }
  const gml = `<msGMLOutput><lag_layer>${fig.map((f) => `<lag_feature><gml:boundedBy><gml:Box srsName="EPSG:4326"><gml:coordinates>${f.px[0]},${100 - f.px[3]} ${f.px[2]},${100 - f.px[1]}</gml:coordinates></gml:Box></gml:boundedBy><gid>${f.id}</gid></lag_feature>`).join('')}</lag_layer></msGMLOutput>`;
  const stokket = fig.map((f, i) => ({ f, n: (i * 17) % 30 })).sort((a, b) => a.n - b.n).map((x) => x.f);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">${stokket.map(({ px: [x0, y0, x1, y1] }) => `<path fill="rgb(10%,50%,10%)" d="M ${x0} ${y1} L ${x1} ${y1} L ${x1} ${y0} L ${x0} ${y0} Z"/>`).join('')}</svg>`;
  const kml = N.kmlFraSvgOgGml(svg, gml, { lag: 'lag', bbox: [0, 0, 100, 100], w: 100, h: 100, srs: 'EPSG:4326' });
  assert.equal(N.kmlFraSvgOgGml.sist.ukoblet, 0); assert.equal(N.kmlFraSvgOgGml.sist.placemarks, 30);
  // Hver figur har fått sin egen sti (riktig boks).
  for (const [, id, koord] of kml.matchAll(/<name>lag\.(\d+)<\/name>[\s\S]*?<coordinates>([^<]+)<\/coordinates>/g)) {
    const f = fig.find((x) => x.id === Number(id)); const xs = koord.trim().split(' ').map((p) => Number(p.split(',')[0]));
    assert.equal(Math.round(Math.min(...xs)), f.px[0], `figur ${id}`); assert.equal(Math.round(Math.max(...xs)), f.px[2], `figur ${id}`);
  }
});

test('Kulturminner til kartbilde og PDF: serveren slipper bare gjennom kartbilder av kulturminnelagene', async () => {
  const K = await import('../kulturminne-proxy.js');
  const KB = await import('../js/kartbilde.js');
  // Slik appen bygger adressen (Leaflet-WMS med 1.1.1) mot serveren
  const sok = KB.wmsUtmUrl('/api/kulturminner/wms', { service: 'WMS', request: 'GetMap', version: '1.1.1', layers: 'Lokaliteter,Sikringssoner,Lokalitetsikoner', styles: '', format: 'image/png', transparent: true }, { boks: [590000, 6700000, 591000, 6701000], w: 1000, h: 1000 }, 25832).split('?')[1];
  const url = K.kulturminneUrl(sok);
  assert.ok(url.startsWith('https://kart.ra.no/wms/kulturminner2?'), url);
  const p = new URL(url).searchParams; assert.equal(p.get('SRS'), 'EPSG:25832'); assert.equal(p.get('LAYERS'), 'Lokaliteter,Sikringssoner,Lokalitetsikoner'); assert.equal(p.get('BBOX'), '590000,6700000,591000,6701000');
  // Bare kjente lag, GetMap, PNG og rimelig størrelse; ekstra parametere sendes ikke videre
  const gyldig = 'SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=Lokaliteter&CRS=EPSG:25833&BBOX=1,2,3,4&WIDTH=256&HEIGHT=256&FORMAT=image/png';
  assert.ok(K.kulturminneUrl(gyldig)); assert.ok(!/HEMMELIG/.test(K.kulturminneUrl(`${gyldig}&HEMMELIG=1`)));
  for (const feil of [gyldig.replace('GetMap', 'GetFeatureInfo'), gyldig.replace('LAYERS=Lokaliteter', 'LAYERS=Noe'), gyldig.replace('WIDTH=256', 'WIDTH=5000'), gyldig.replace('BBOX=1,2,3,4', 'BBOX=1,2,3'), gyldig.replace('image/png', 'text/html'), gyldig.replace('EPSG:25833', 'x'), gyldig.replace('BBOX=1,2,3,4', 'BBOX=1,2,3,4e9')]) assert.equal(K.kulturminneUrl(feil), null, feil);
  // Svar bufres, og bare bilder slippes gjennom
  let kall = 0; const hent = async () => { kall++; return { ok: true, headers: new Map([['content-type', 'image/png']]), arrayBuffer: async () => new Uint8Array([137, 80]).buffer }; };
  const proxy = K.lagKulturminneProxy({ hent }); await proxy(url); await proxy(url); assert.equal(kall, 1);
  const html = K.lagKulturminneProxy({ hent: async () => ({ ok: true, headers: new Map([['content-type', 'text/html']]), arrayBuffer: async () => new ArrayBuffer(0) }) });
  await assert.rejects(html(url));
});

test('Miljøfilter: standarden gir samme utvalg som før, og admin kan snevre inn eller skjule kilder', async () => {
  const MF = await import('../js/miljofilter.js');
  const N = await import('../js/naturdata.js');
  const P = await import('../js/pefc-data.js');
  const A = await import('../js/artsfilter.js');
  try {
    MF.settMiljofilter(null);
    // Standarden = utvalget som lå fast i koden før filteret kom
    assert.equal(MF.artWhere(), "roedlisteStatus LIKE 'CR%' OR roedlisteStatus LIKE 'EN%' OR roedlisteStatus LIKE 'VU%' OR roedlisteStatus LIKE 'NT%' OR prioritertArt=1 OR funksjon IN (3,7,8)");
    assert.equal(MF.hb13Where(), "Opphav = 'Naturtyper på land og i ferskvann (HB13)' AND Verdikategori IN ('Svært stor verdi','Stor verdi','Middels verdi')");
    assert.equal(MF.friluftWhere(), "omraadeverdi IN ('sværtViktigFriluftslivsområde','viktigFriluftslivsområde')");
    assert.deepEqual(MF.ninEksport(), { tjeneste: 'naturtyper_nin', lag: 'show:2,3,4,5,6,7', defs: { 5: 'UK_Truet=1 OR UK_NærTruet=1', 6: 'UK_Truet=1 OR UK_NærTruet=1', 7: 'UK_Truet=1 OR UK_NærTruet=1' } });
    assert.equal(MF.artskartStatus(), 'CR,EN,VU,NT,DD');
    assert.deepEqual(MF.avvik(MF.STANDARD), []);
    // Rensing: ukjente kilder og verdier fjernes, manglende felt får standard
    const r = MF.rensFilter({ x: { vis: false }, nin: { maksKvalitet: 9, truet: 'ja' }, art: { rodliste: ['EN', 'XX', 'CR', 'EN'], funksjoner: ['8', 99] }, hb13: { verdier: "'; DROP" } });
    assert.equal(r.x, undefined); assert.equal(r.nin.maksKvalitet, 3); assert.equal(r.nin.truet, true);
    assert.deepEqual(r.art.rodliste, ['CR', 'EN']); assert.deepEqual(r.art.funksjoner, [8]); assert.deepEqual(r.hb13.verdier, MF.STANDARD.hb13.verdier);
    // Snevrere filter: bare svært høy/høy NiN uten truede, bare CR, ingen prioriterte, ingen funksjoner
    MF.settMiljofilter({ nin: { maksKvalitet: 2, truet: false }, art: { rodliste: ['CR'], prioritert: false, funksjoner: [] } });
    assert.equal(N.EKSPORT.nin.lag, 'show:2,3'); assert.deepEqual(N.EKSPORT.nin.defs, {});
    assert.equal(N.EKSPORT.art.defs[0], "roedlisteStatus LIKE 'CR%'");
    assert.equal(N.viktigNin({ kvalitet: 3, truet: true }), false); assert.equal(N.viktigNin({ kvalitet: 2 }), true);
    assert.equal(N.viktigArt({ rodliste: 'EN', prioritert: true, funksjon: 8 }), false); assert.equal(N.viktigArt({ rodliste: 'CR' }), true);
    assert.equal(MF.ninMedPefc(null), true); assert.equal(MF.ninMedPefc(3), false);
    assert.deepEqual(MF.avvik(MF.miljofilter()), ['nin', 'art']);
    // Tomt utvalg gir ingen treff, ikke alt
    MF.settMiljofilter({ art: { rodliste: [], prioritert: false, funksjoner: [] }, friluft: { verdier: [] } });
    assert.equal(MF.artWhere(), '1=0'); assert.equal(MF.friluftWhere(), '1=0');
    // Skjulte kilder hentes ikke
    let kall = 0; const hent = async () => { kall++; return { ok: true, json: async () => ({ features: [] }) }; };
    MF.settMiljofilter({ kultur: { vis: false }, artskart: { vis: false } });
    assert.deepEqual(await P.hentKulturminner([10, 60, 10.1, 60.1], { hent }), []);
    const af = await A.hentForEiendom({ type: 'Polygon', coordinates: [[[10, 60], [10.01, 60], [10.01, 60.01], [10, 60.01], [10, 60]]] }, { hent });
    assert.equal(af.avslatt, true); assert.equal(kall, 0);
    // Appen henter filteret fra serveren og husker det til neste gang uten nett
    const lager = new Map(); const ls = { getItem: (k) => lager.get(k) ?? null, setItem: (k, v) => lager.set(k, v) };
    await MF.hentMiljofilter('https://x', { hent: async (u) => { assert.equal(u, 'https://x/api/miljofilter'); return { ok: true, json: async () => ({ filter: { vern: { vis: false } } }) }; }, lager: ls });
    assert.equal(MF.vis('vern'), false); assert.equal(MF.vis('kultur'), true);
    MF.settMiljofilter(null);
    await MF.hentMiljofilter('', { hent: async () => { throw new Error('uten nett'); }, lager: ls });
    assert.equal(MF.vis('vern'), false);
  } finally { MF.settMiljofilter(null); }
});

test('Miljødata i admin: overvåking av kildene, og bare administrator kan endre filteret', async () => {
  const MO = await import('../miljo-overvaking.js');
  const MF = await import('../js/miljofilter.js');
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const fil = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'miljo-')), 'miljofilter.json');
  const spurt = [];
  const hent = async (url) => {
    spurt.push(url); const u = new URL(url);
    if (u.hostname === 'kart.miljodirektoratet.no') { if (url.includes('vern/')) return { ok: false, status: 503 }; const w = u.searchParams.get('where'); return { ok: true, json: async () => ({ count: w === '1=1' || w.startsWith("Opphav") && !w.includes('AND (') ? 1000 : 250 }) }; }
    if (u.hostname === 'api.ra.no') return { ok: true, json: async () => ({ numberMatched: 42 }) };
    if (u.hostname === 'artskart.artsdatabanken.no') return { ok: true, json: async () => ({ TotalCount: u.searchParams.get('filter.status') ? 7 : 70 }) };
    if (u.hostname === 'kart.ra.no') return { ok: true, headers: new Map([['content-type', 'image/png']]), arrayBuffer: async () => new ArrayBuffer(4) };
    return { ok: true, text: async () => 'Nokkelbiotop "value"' };
  };
  try {
    const m = MO.lagMiljoOvervaking({ fil, hent });
    const s = await m.sjekk();
    const k = Object.fromEntries(s.kilder.map((x) => [x.id, x]));
    assert.equal(k.vern.status, 'feil'); assert.match(k.vern.siste.melding, /503/);
    assert.equal(k.nin.status, 'ok'); assert.equal(k.nin.siste.antall, 1000); assert.equal(k.nin.siste.filtrert, 250);
    assert.equal(k.kultur.siste.antall, 42); assert.equal(k.artskart.siste.filtrert, 7); assert.equal(k.mis.status, 'ok');
    assert.equal(k.nin.oppetid24, 100); assert.equal(k.vern.oppetid24, 0);
    assert.ok(spurt.every((u) => !/bruker|epost|@/.test(u)), 'sjekkene sender ingen brukeropplysninger');
    // API: åpent filter, admin-stier krever administrator
    const kjor = (metode, url, { admin = 'admin@x.no', kropp } = {}) => new Promise((ok) => {
      const h = {}; const req = { method: metode, url, headers: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); } };
      const res = { writeHead(st, hd) { this.status = st; this.hoder = hd; }, end(b) { ok({ status: this.status, hoder: this.hoder, json: JSON.parse(b) }); } };
      const svar = MO.miljoApi(m, { erAdmin: () => admin }, req, res, new URL(url, 'http://x').pathname);
      if (!svar) ok(null);
    });
    assert.equal(await kjor('GET', '/api/annet'), null);
    const apen = await kjor('GET', '/api/miljofilter', { admin: null }); assert.equal(apen.status, 200); assert.deepEqual(apen.json.filter, MF.rensFilter());
    assert.equal((await kjor('GET', '/api/admin/miljo', { admin: null })).status, 401);
    assert.equal((await kjor('PUT', '/api/admin/miljo/filter', { admin: false, kropp: { filter: { vern: { vis: false } } } })).status, 403);
    const lagret = await kjor('PUT', '/api/admin/miljo/filter', { kropp: { filter: { vern: { vis: false }, nin: { maksKvalitet: 2 } } } });
    assert.equal(lagret.status, 200); assert.equal(lagret.json.av, 'admin@x.no'); assert.deepEqual(lagret.json.avvik, ['vern', 'nin']);
    assert.equal((await kjor('GET', '/api/miljofilter', { admin: null })).json.filter.vern.vis, false);
    // Lagret på disk og lest inn igjen ved omstart
    const m2 = MO.lagMiljoOvervaking({ fil, hent }); assert.equal(m2.filter().nin.maksKvalitet, 2); assert.equal(m2.status().av, 'admin@x.no');
    assert.equal(m2.status().kilder.find((x) => x.id === 'nin').historikk.length, 1);
    // Innsyn og sletting av administratoren som endret filteret
    assert.ok(m2.eksport('admin@x.no')); assert.equal(m2.eksport('annen@x.no'), null);
    m2.slettBruker('admin@x.no'); assert.equal(m2.status().av, null);
    const std = await kjor('PUT', '/api/admin/miljo/filter', { kropp: { standard: true } }); assert.deepEqual(std.json.avvik, []);
    assert.equal((await kjor('DELETE', '/api/admin/miljo/filter')).status, 405);
  } finally { MF.settMiljofilter(null); }
});

test('Eksterne miljødatatjenester: admin legger til WMS/ArcGIS/OGC API, alt går via serveren og interne adresser avvises', async () => {
  const E = await import('../js/miljo-eksterne.js');
  const PX = await import('../miljo-ekstern-proxy.js');
  const MO = await import('../miljo-overvaking.js');
  const MF = await import('../js/miljofilter.js');
  const P = await import('../js/pefc-data.js');
  // Validering av oppsettet
  assert.throws(() => E.rensEkstern({ type: 'wms', url: 'http://x.no/wms', navn: 'A', lag: ['a'] }), /https/);
  for (const u of ['https://localhost/wms', 'https://10.0.0.1/wms', 'https://intern.railway.internal/x', 'https://bruker:pw@x.no/wms', 'https://x.no:8080/wms']) assert.throws(() => E.rensEkstern({ type: 'wms', url: u, navn: 'A', lag: ['a'] }), /https/, u);
  assert.throws(() => E.rensEkstern({ type: 'wms', url: 'https://x.no/wms', navn: 'A', lag: [] }), /lag/);
  assert.throws(() => E.rensEkstern({ type: 'arcgis', url: 'https://x.no/arcgis/rest/services/a/MapServer', navn: 'A', lag: ['0'], filter: "a='1'; DROP" }), /;/);
  const ag = E.rensEkstern({ type: 'arcgis', url: 'https://x.no/arcgis/rest/services/a/MapServer/3', navn: 'Viltområder i Gran', lag: ['3'], filter: "Verdi IN ('A')", bruk: { pefc: true }, pefc: { type: 'artsomrade', navnFelt: 'Navn' } });
  assert.equal(ag.url, 'https://x.no/arcgis/rest/services/a/MapServer'); assert.equal(ag.id, 'viltomrader-i-gran'); assert.equal(ag.vektor, false); assert.equal(ag.bruk.pefc, true);
  assert.equal(E.rensEkstern({ type: 'arcgis', url: 'https://x.no/a/FeatureServer/0', navn: 'B', lag: ['0'] }).vektor, true);
  assert.equal(E.rensEkstern({ type: 'wms', url: 'https://x.no/wms', navn: 'Viltområder i Gran', lag: ['a'] }, { eksisterende: [ag] }).id, 'viltomrader-i-gran-2');
  assert.equal(E.offentlig(ag).url, undefined, 'appen får ikke adressen');
  assert.deepEqual(['10.1.2.3', '127.0.0.1', '169.254.169.254', '192.168.0.1', '172.20.0.1', '100.100.1.1', '::1', 'fd00::1', '::ffff:10.0.0.1'].filter((ip) => !PX.erIntern(ip)), []);
  assert.equal(PX.erIntern('151.101.1.1'), false);
  // Adressene bygges fra oppsettet
  const wms = E.rensEkstern({ type: 'wms', url: 'https://x.no/geoserver/wms?map=a', navn: 'W', lag: ['l1', 'l2'], filter: "kat='A'" });
  const tj = { [wms.id]: wms, [ag.id]: ag };
  const kall = [];
  const hent = async (url, o) => { kall.push(url); assert.equal(o.redirect, 'manual');
    if (url.includes('omdiriger')) return { ok: false, status: 302, headers: new Map() };
    if (url.includes('/query?')) return { ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), arrayBuffer: async () => Buffer.from(JSON.stringify(url.includes('returnCountOnly') ? { count: url.includes('Verdi') ? 5 : 50 } : { type: 'FeatureCollection', features: [{ type: 'Feature', id: 7, geometry: { type: 'Polygon', coordinates: [[[10.001, 60.001], [10.009, 60.001], [10.009, 60.009], [10.001, 60.009], [10.001, 60.001]]] }, properties: { Navn: 'Hiområde' } }] })) };
    return { ok: true, status: 200, headers: new Map([['content-type', 'image/png']]), arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer }; };
  const offentligDns = async () => [{ address: '151.101.1.1' }];
  const px = PX.lagEksternProxy({ hent, oppslag: offentligDns, tjeneste: (id) => tj[id] });
  const w = new URL(px.kartUrl(wms, 'bbox=1,2,3,4&crs=3857&w=256&h=256'));
  assert.equal(w.searchParams.get('map'), 'a'); assert.equal(w.searchParams.get('LAYERS'), 'l1,l2'); assert.equal(w.searchParams.get('STYLES'), ''); assert.equal(w.searchParams.get('CRS'), 'EPSG:3857'); assert.equal(w.searchParams.get('CQL_FILTER'), "kat='A'");
  const a = new URL(px.kartUrl(ag, 'bbox=1,2,3,4&crs=25833&w=512&h=512'));
  assert.equal(a.pathname, '/arcgis/rest/services/a/MapServer/export'); assert.equal(a.searchParams.get('layers'), 'show:3'); assert.deepEqual(JSON.parse(a.searchParams.get('layerDefs')), { 3: "Verdi IN ('A')" });
  assert.equal(px.kartUrl(wms, 'bbox=1,2,3&crs=3857'), null); assert.equal(px.kartUrl(wms, 'bbox=1,2,3,4&crs=4326'), null); assert.equal(px.kartUrl(wms, 'bbox=1,2,3,4&w=5000&h=1'), null);
  assert.equal((await px.kart(wms.id, 'bbox=1,2,3,4&crs=3857&w=256&h=256')).ct, 'image/png');
  await assert.rejects(px.objekter(ag.id, 'bbox=10,60,12,61'), /for stort/);
  assert.equal((await px.objekter(ag.id, 'bbox=10,60,10.01,60.01')).features.length, 1);
  assert.deepEqual(await px.antall(ag), { antall: 50, filtrert: 5 });
  await assert.rejects(px.kart('finnes-ikke', 'bbox=1,2,3,4'), /Finner ikke/);
  // Interne nett (DNS) og omdirigeringer avvises
  const intern = PX.lagEksternProxy({ hent, oppslag: async () => [{ address: '10.0.0.5' }], tjeneste: (id) => tj[id] });
  await assert.rejects(intern.kart(wms.id, 'bbox=1,2,3,4&crs=3857&w=256&h=256'), /internt nett/);
  await assert.rejects(px.prov({ type: 'wms', url: 'https://x.no/omdiriger' }), /omdirigerer/);
  // Admin-API, lagring og det åpne filteret
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const fil = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'miljo-e-')), 'miljofilter.json');
  try {
    const m = MO.lagMiljoOvervaking({ fil, hent, oppslag: offentligDns });
    const kjor = (metode, url, { admin = 'admin@x.no', kropp } = {}) => new Promise((ok) => {
      const h = {}; const req = { method: metode, url, headers: {}, socket: {}, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { if (kropp) h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); } };
      const res = { writeHead(st, hd) { this.status = st; this.hoder = hd; }, end(b) { let j = null; try { j = JSON.parse(b); } catch { /* bilde */ } ok({ status: this.status, hoder: this.hoder, json: j, b }); } };
      if (!MO.miljoApi(m, { erAdmin: () => admin }, req, res, new URL(url, 'http://x').pathname)) ok(null);
    });
    assert.equal((await kjor('PUT', '/api/admin/miljo/ekstern', { admin: false, kropp: { tjeneste: ag } })).status, 403);
    const ny = await kjor('PUT', '/api/admin/miljo/ekstern', { kropp: { tjeneste: { type: 'arcgis', url: 'https://x.no/arcgis/rest/services/a/MapServer', navn: 'Viltområder', lag: ['3'], filter: "Verdi IN ('A')", bruk: { kart: true, pefc: true }, pefc: { type: 'artsomrade', navnFelt: 'Navn' } } } });
    assert.equal(ny.status, 200); assert.equal(ny.json.lagret, 'viltomrader'); assert.equal(ny.json.eksterne[0].av, 'admin@x.no');
    assert.equal((await kjor('PUT', '/api/admin/miljo/ekstern', { kropp: { tjeneste: { type: 'wms', url: 'https://127.0.0.1/wms', navn: 'X', lag: ['a'] } } })).status, 400);
    const apen = await kjor('GET', '/api/miljofilter', { admin: null });
    assert.equal(apen.json.eksterne.length, 1); assert.equal(apen.json.eksterne[0].url, undefined);
    const bilde = await kjor('GET', '/api/miljodata/ekstern/viltomrader/kart?bbox=1,2,3,4&crs=3857&w=256&h=256', { admin: null });
    assert.equal(bilde.status, 200); assert.equal(bilde.hoder['Content-Type'], 'image/png');
    assert.equal((await kjor('GET', '/api/miljodata/ekstern/ukjent/kart?bbox=1,2,3,4', { admin: null })).status, 404);
    // Overvåkes som de faste kildene
    const s = await m.sjekk(); const r = s.kilder.find((k) => k.ekstern && k.id === 'viltomrader');
    assert.equal(r.status, 'ok'); assert.equal(r.siste.antall, 50); assert.equal(r.siste.filtrert, 5);
    // Lagret og lest inn igjen; innsyn og sletting av administratoren
    const m2 = MO.lagMiljoOvervaking({ fil, hent, oppslag: offentligDns }); assert.equal(m2.eksterne()[0].navn, 'Viltområder');
    assert.deepEqual(Object.keys(m2.eksport('admin@x.no')), ['eksterneTjenester']); m2.slettBruker('admin@x.no'); assert.equal(m2.status().eksterne[0].av, null);
    // PEFC-miljødata henter objektene på eiendommen via serveren
    MF.settEksterne(apen.json.eksterne, 'https://server.test'); MF.settMiljofilter({ mis: { vis: false }, vern: { vis: false }, hb13: { vis: false }, nin: { vis: false }, utvalgte: { vis: false }, art: { vis: false }, friluft: { vis: false }, kultur: { vis: false } });
    const grense = { type: 'Polygon', coordinates: [[[10, 60], [10.01, 60], [10.01, 60.01], [10, 60.01], [10, 60]]] };
    const pk = []; const d = await P.hentMiljodata(grense, { hent: async (u) => { pk.push(u); return { ok: true, json: async () => ({ type: 'FeatureCollection', features: [{ type: 'Feature', id: 7, geometry: grense, properties: { Navn: 'Hiområde' } }] }) }; } });
    // Turrutene (2.86.0) hentes også; se etter kallet til den eksterne tjenesten
    assert.ok(pk.some((u) => /^https:\/\/server\.test\/api\/miljodata\/ekstern\/viltomrader\/objekter\?bbox=/.test(u)), pk.join(' | '));
    assert.equal(d.objekter.length, 1); assert.equal(d.objekter[0].type, 'artsomrade'); assert.equal(d.objekter[0].navn, 'Hiområde (Viltområder)'); assert.deepEqual(d.kilder['ekst-viltomrader'].krav, [3, 22]);
    assert.equal((await kjor('DELETE', '/api/admin/miljo/ekstern?id=viltomrader')).json.eksterne.length, 0);
  } finally { MF.settEksterne([], ''); MF.settMiljofilter(null); }
});

test('Nye hogstflater i kommunen fra satellitt (Sentinel-2 + AR5)', async () => {
  const H = await import('../js/nye-hogstflater.js');
  assert.equal(H.sisteSommer(new Date('2026-12-11')), 2026); assert.equal(H.sisteSommer(new Date('2026-03-01')), 2025);
  // Kommune: 0,04° × 0,02° ved 60° N (ca. 2,2 × 2,2 km) – noen få fliser på zoom 12
  const geo = { type: 'Polygon', coordinates: [[[10.50, 60.30], [10.54, 60.30], [10.54, 60.32], [10.50, 60.32], [10.50, 60.30]]] };
  const z = 12; const N = 256 * 2 ** z; const fl = H.fliserFor(geo, z); assert.ok(fl.length >= 1 && fl.length <= 4, `fliser ${fl.length}`);
  assert.equal(H.velgZoom(geo), 12);
  // Hogstflate: 20 × 20 piksler midt i kommunen (ca. 19 m piksler → ca. 145 daa); en liten flate på 2 × 2 piksler; og åker (AR5)
  const cx = Math.floor(H.pikselX(10.52, N)); const cy = Math.floor(H.pikselY(60.31, N));
  const hogd = (gx, gy) => (gx >= cx && gx < cx + 20 && gy >= cy && gy < cy + 20) || (gx >= cx + 40 && gx < cx + 42 && gy >= cy && gy < cy + 2);
  const aker = (gx, gy) => gx >= cx - 30 && gx < cx - 20 && gy >= cy && gy < cy + 10;
  const ra = (aar, zz, x, y) => { const d = new Uint8Array(65536); for (let i = 0; i < d.length; i++) { const gx = x * 256 + (i % 256); const gy = y * 256 + Math.floor(i / 256); d[i] = aar >= 2026 && (hogd(gx, gy) || aker(gx, gy)) ? 120 : aar === 2025 && hogd(gx, gy) && gx < cx + 5 ? 115 : 175; } return d; };
  const ar5 = async (zz, x, y) => { const m = new Uint8Array(65536).fill(1); for (let i = 0; i < m.length; i++) if (aker(x * 256 + (i % 256), y * 256 + Math.floor(i / 256))) m[i] = 0; return m; };
  const kall = [];
  const r = await H.finnNyeHogstflater(geo, { naaAar: 2026, periode: 1, z, hentRa: async (a, zz, x, y) => { kall.push(a); return ra(a, zz, x, y); }, hentAr5: ar5, nr: '9999' });
  assert.equal(r.forAar, 2025); assert.equal(r.flater.length, 1, 'åkeren (AR5) og den lille flaten (under 3 daa) er ikke med');
  const f = r.flater[0]; assert.ok(f.areal > 90 && f.areal < 130, `areal ${f.areal}`); assert.equal(f.hogstAar, 2026);
  assert.equal(f.nbrFor, 0.75); assert.equal(f.nbrNaa, 0.2); assert.equal(f.geometri.type, 'Polygon');
  assert.ok(Math.abs(f.senter[0] - 10.52) < 0.01 && Math.abs(f.senter[1] - 60.31) < 0.01);
  assert.ok(!kall.includes(2024));
  // Uten AR5-masken kommer åkeren med
  const u = await H.finnNyeHogstflater(geo, { naaAar: 2026, periode: 1, z, hentRa: async (a, zz, x, y) => ra(a, zz, x, y), hentAr5: ar5, o: { ...H.STANDARD, bareSkog: false } });
  assert.equal(u.flater.length, 2);
  // Tre år: hogståret anslås fra somrene imellom (2024: skog, 2025: en del allerede åpen, 2026: alt åpent)
  const t = await H.finnNyeHogstflater(geo, { naaAar: 2026, periode: 3, z, hentRa: async (a, zz, x, y) => ra(a, zz, x, y), hentAr5: ar5 });
  assert.equal(t.forAar, 2023); assert.equal(t.flater.length, 1); assert.equal(t.flater[0].hogstAar, 2026);
  assert.deepEqual(Object.keys(t.oppsummering.perAar), ['2026']);
  await assert.rejects(H.finnNyeHogstflater(geo, { naaAar: 2018, periode: 3, hentRa: async () => null }), /2017/);
  // Omriss: ring med hull og to deler som bare møtes i et hjørne
  const p = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!(x === 2 && y === 2)) p.push([x, y]);
  const o = H.omriss(p); assert.equal(o.length, 1); assert.equal(o[0].length, 2, 'ytre ring og hull'); assert.equal(o[0][0].length, 5); assert.equal(o[0][1].length, 5);
  assert.equal(H.omriss([[0, 0], [1, 1]]).length, 2);
  assert.equal(H.grupper(new Map([['0/0', Object.assign(new Uint8Array(65536), { 0: 1, 257: 1 })]])).length, 2, '4-naboer: diagonale piksler er hver sin flate');
  // Over flisgrensen blir det én flate
  const a = new Uint8Array(65536); a[255] = 1; const b2 = new Uint8Array(65536); b2[0] = 1;
  assert.equal(H.grupper(new Map([['0/0', a], ['1/0', b2]])).length, 1);
  // Kommunemasken følger grensen; AR5-fargene gir skog og annet
  const m = H.kommuneMaske(H.ringerFor(geo, z), fl[0][0], fl[0][1]); assert.ok(m.some((v) => v === 1) && m.some((v) => v === 0));
  const rgba = new Uint8Array(1024 * 1024 * 4); for (let i = 0; i < 1024 * 1024; i++) { const x = i % 1024; rgba.set(x < 512 ? [158, 204, 115, 255] : [255, 255, 76, 255], i * 4); }
  const sk = H.ar5Skog(rgba, 1024); assert.equal(sk[0], 1); assert.equal(sk[255], 0);
  assert.match(H.ar5Url(12, 2168, 1181), /^https:\/\/wms\.nibio\.no\/cgi-bin\/ar5\?.*SRS=EPSG:3857&BBOX=[-\d.,]+&WIDTH=1024&HEIGHT=1024/);
  // Serveren gir grovere rådata på zoom 12–13 (hele kommuner)
  const S2 = await import('../sentinel2.js'); assert.deepEqual(S2.RA_ZOOM, { min: 12, maks: 14 });
  const e = H.egenskaper({ ...f, eiendom: [{ tekst: '20/1' }] }, { nr: '9999', navn: 'Test' }); assert.equal(e.GNR_BNR, '20/1'); assert.equal(e.PERIODE, '2025–2026');
});

test('Miljødata: diagnose med forslag til tiltak og KI-svar som sjekkes', async () => {
  const D = await import('../js/miljo-diagnose.js');
  const MO = await import('../miljo-overvaking.js');
  assert.deepEqual(D.filterFelt("Lokalitetskvalitet <= 3 OR UK_Truet=1 OR Navn IN ('a = b', 'c')"), ['Lokalitetskvalitet', 'UK_Truet', 'Navn']);
  const naa = Date.parse('2026-12-12T10:00:00Z');
  // Faste regler
  const f = (proever, ekstra = {}) => D.regelForslag({ type: 'innebygd', vises: true, proever, ...ekstra }, { naa });
  assert.equal(f([{ ok: false, status: 503 }])[0].id, '5xx');
  assert.equal(f([{ ok: false, status: 503 }], { historikk: { sistOk: naa - 3 * 86400000 } }).find((x) => x.id === '5xx').handling, 'kontakt_leverandor');
  assert.ok(f([{ ok: false, status: 503 }], { historikk: { sistOk: naa - 3 * 86400000 } }).some((x) => x.handling === 'skjul_kilde'), 'lang nedetid: foreslå å skjule');
  assert.equal(f([{ ok: false, nettfeil: 'ENOTFOUND', vert: 'x.no' }])[0].id, 'dns');
  assert.equal(f([{ ok: false, tidsavbrudd: true }])[0].handling, 'sjekk_igjen');
  assert.equal(f([{ ok: false, tjenestefeil: 'Invalid query' }], { filterFelt: ['Verdi'], felter: ['verdikategori'] })[0].id, 'felt');
  const ex = D.regelForslag({ type: 'ekstern', proever: [{ ok: false, status: 301, flyttetTil: 'https://ny.no/wms' }] }, { naa });
  assert.equal(ex[0].handling, 'endre_tjeneste'); assert.deepEqual(ex[0].endring, { url: 'https://ny.no/wms' });
  assert.equal(f([{ ok: true }], { siste: { ok: true, ms: 200, antall: 500, filtrert: 0 } })[0].id, 'filtertomt');
  assert.equal(f([{ ok: true }])[0].id, 'ok');
  // KI-svaret sjekkes mot diagnosen: endringer bare for eksterne tjenester og bare lag som finnes
  const svar = { arsak: 'Laget har fått ny id', alvorlighet: 'hoy', hvor: 'leverandor', meldingTilLeverandor: '', tiltak: [
    { tittel: 'Bytt lag', beskrivelse: '…', handling: 'endre_tjeneste', endring: { endrer: ['lag', 'url'], url: 'http://usikker.no', lag: ['3', '99'], filter: '' } },
    { tittel: 'Ukjent', beskrivelse: '', handling: 'slett_alt', endring: { endrer: [], url: '', lag: [], filter: '' } }] };
  const r = D.rensKiSvar(svar, { type: 'ekstern', lagliste: [{ id: '3' }] });
  assert.deepEqual(r.tiltak[0].endring, { lag: ['3'] }, 'http-adresse og ukjent lag tas bort'); assert.equal(r.tiltak[1].handling, 'ingen');
  assert.equal(D.rensKiSvar(svar, { type: 'innebygd', lagliste: [{ id: '3' }] }).tiltak[0].handling, 'kontakt_leverandor');
  assert.deepEqual(D.KI_SKJEMA.required, ['arsak', 'alvorlighet', 'hvor', 'tiltak', 'meldingTilLeverandor']);
  const k = D.tilKi({ av: 'admin@x.no', tjeneste: { navn: 'X', av: 'admin@x.no', endret: 1 }, proever: [{ utdrag: 'x'.repeat(2000) }] });
  assert.ok(!JSON.stringify(k).includes('admin@x.no'), 'ingen e-post til KI'); assert.ok(k.proever[0].utdrag.length < 900);
  // Serveren undersøker en innebygd kilde: laget er borte og tjenesten svarer 500
  const hent = async (url) => {
    const u = String(url);
    if (u.includes('naturtyper_nin/MapServer/0/query')) return new Response(JSON.stringify({ error: { code: 400, message: 'Invalid or missing input parameters.', details: ["'Lokalitetskvalitet' is not a valid field"] } }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('naturtyper_nin/MapServer/0?')) return new Response(JSON.stringify({ name: 'nin', fields: [{ name: 'lokalitetskvalitet_ny' }, { name: 'UK_Truet' }] }), { status: 200 });
    if (u.includes('naturtyper_nin/MapServer?')) return new Response(JSON.stringify({ layers: [{ id: 1, name: 'NiN alle' }] }), { status: 200 });
    if (u.includes('vern/MapServer')) return new Response('<html>Internal error</html>', { status: 500 });
    return new Response('{}', { status: 200 });
  };
  const m = MO.lagMiljoOvervaking({ hent, naa: () => naa });
  const d = await m.diagnose('nin');
  assert.equal(d.type, 'innebygd'); assert.equal(d.nokkel, 'nin'); assert.deepEqual(d.lagMangler, ['naturtyper_nin/MapServer/0']);
  assert.ok(d.proever[0].tjenestefeil.includes('not a valid field'));
  assert.ok(d.forslag.some((x) => x.id === 'felt' && x.tekst.includes('Lokalitetskvalitet')), JSON.stringify(d.forslag));
  assert.ok(d.forslag.some((x) => x.id === 'lag'));
  const v = await m.diagnose('vern'); assert.equal(v.proever[0].status, 500); assert.equal(v.forslag[0].id, '5xx'); assert.match(v.proever[0].utdrag, /Internal error/);
  await assert.rejects(m.diagnose('finnesikke'), /Finner ikke/);
  // API-et: bare administrator
  const kjor = (admin, kropp) => new Promise((ok) => {
    const h = {}; const req = { method: 'POST', url: '/api/admin/miljo/diagnose', headers: {}, socket: {}, on: (e, fn) => { h[e] = fn; if (e === 'end') setTimeout(() => { h.data?.(Buffer.from(JSON.stringify(kropp))); fn(); }, 0); } };
    const res = { writeHead(s) { this.status = s; }, end(b) { ok({ status: this.status, json: JSON.parse(b) }); } };
    MO.miljoApi(m, { erAdmin: () => admin }, req, res, '/api/admin/miljo/diagnose');
  });
  assert.equal((await kjor(false, { id: 'vern' })).status, 403);
  const a = await kjor('admin@x.no', { id: 'vern' }); assert.equal(a.status, 200); assert.equal(a.json.id, 'vern');
  // Standardmeldingen til leverandøren
  const { standardMelding } = await import('../js/admin-miljo-diagnose.js');
  assert.match(standardMelding(v), /HTTP 500/);
});

test('Kulturminner i terrenget (beta): frittstående side med beta-preg, lenker fra SkogIQ og analysen virker', async () => {
  const { readFileSync: les, existsSync: finnes } = await import('node:fs');
  const html = les(new URL('../kulturminner-terreng/index.html', import.meta.url), 'utf8');
  assert.match(html, /BETA/); assert.match(html, /frittstående prøveversjon/); assert.match(html, /smelte sammen med resten av SkogIQ/);
  assert.match(html, /data-si-fra/); assert.match(html, /href="\.\.\/"/); assert.match(html, /kulturminneloven § 4/);
  assert.match(html, /src="js\/beta\.js"/);
  assert.match(html, /id="guide"/); assert.match(html, /id="neste"/); assert.match(html, /data-grunnkart="Flyfoto"/); assert.match(html, /id="minPos"/);
  const beta = les(new URL('../kulturminner-terreng/js/beta.js', import.meta.url), 'utf8');
  assert.match(beta, /from '\.\.\/\.\.\/js\/tilbakemelding-ui\.js'/); assert.ok(finnes(new URL('../js/tilbakemelding-ui.js', import.meta.url)));
  assert.ok('Kulturminner i terrenget (beta)'.length <= 40, 'fanen får plass i tilbakemeldingen');
  const idx = les(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(idx, /data-beta-lenke data-href="kulturminner-terreng\/"/); assert.match(idx, /href="kulturminner-terreng\/"/);
  // Analysen: en gravhaug (Ø 14 m, h 1,2 m) i et skrått terreng
  const { analyser } = await import('../kulturminner-terreng/js/terreng.js');
  const w = 200; const h = 200; const z = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - 100, y - 100) / 7; z[y * w + x] = 300 + 0.04 * x + 0.02 * y + (r < 1 ? 1.2 * (1 - r * r) : 0); }
  const res = analyser(z, w, h, { dx: 1, dy: 1 }, {});
  assert.ok(res.kandidater.some((k) => k.type === 'haug' && Math.hypot(k.x - 100, k.y - 100) < 4), JSON.stringify(res.kandidater.slice(0, 3)));
});

test('Landskapsplan (PEFC krav 4): tema, BVO-andel, hogstkvantum, utkast og offentlig sammendrag uten sensitive data', async () => {
  const LP = await import('../js/landskapsplan.js');
  const { landskapsplanData } = await import('../js/rapporter.js');
  const d = lagDemo(2026);
  const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, registreringer: [] };
  const b = S.bestand.find((x) => x.alder >= 90);
  b.tiltak.push({ id: 'lh', type: 'lukkethogst', aar: 2028, status: 'planlagt' });
  const pf = tomPefc();
  // Et BVO som dekker et helt bestand, og et rovfuglreir som ikke skal med i det offentlige sammendraget.
  const bvoB = S.bestand.find((x) => x.geometri && !x.miljo);
  pf.objekter.push({ id: 'o1', type: 'bvo', navn: 'Gammel granskog', geometri: bvoB.geometri, kilde: 'egen' });
  const c = bvoB.geometri.coordinates[0][0];
  pf.objekter.push({ id: 'o2', type: 'rovfuglreir', navn: 'Hønsehaukreir ved Hemmelig-tjern', art: 'honsehauk', geometri: { type: 'Point', coordinates: c }, kilde: 'egen' });
  pf.landskapsplan = { periodeFra: 2026, periodeAar: 15, tekster: { innspill: 'Turlaget ønsker stien skjermet.' }, manuelt: { truete: 'Fortrolig lokalitet X', anadrom: 'Ingen anadrome bekker.' } };
  S.pefc = pf;
  const { g, utkast } = landskapsplanData(S, { iAar: 2026, pefc: { P: pf } });
  assert.equal(g.tema.length, 20);
  assert.ok(!g.pliktig, 'demo er under 10 000 daa');
  assert.ok(g.bvo.daa > (bvoB.areal || 0) * 0.7, `BVO ${g.bvo.daa} vs ${bvoB.areal}`);
  assert.ok(g.avvirkning.mulig > 0 && g.avvirkning.mulig <= g.avvirkning.tilvekst + 1e-6);
  assert.ok(g.avvirkning.lukketAndel > 0);
  assert.equal(g.tema.find((t) => t.id === 'anadrom').status, 'manuell');
  assert.equal(g.tema.find((t) => t.id === 'vilt').status, 'mangler');
  assert.match(utkast.avvirkning, /hogstkvantum/);
  const full = lagRapport('landskapsplan', S, { iAar: 2026, pefc: { P: pf } });
  const off = lagRapport('landskapsplanOffentlig', S, { iAar: 2026, pefc: { P: pf } });
  for (const h of [full, off]) assert.ok(!/NaN|undefined/.test(h));
  assert.match(full, /Turlaget ønsker/); assert.match(full, /Fortrolig lokalitet X/); assert.match(full, /Ingen anadrome bekker/);
  assert.match(off, /Turlaget ønsker/); assert.doesNotMatch(off, /Fortrolig lokalitet X/); assert.doesNotMatch(off, /Hemmelig-tjern|Hønsehauk/);
  { const fu = kontroller(S, pf, { iAar: 2026 }); assert.doesNotMatch(lagRapport('alle', S, { iAar: 2026, pefc: { funn: fu, status: kravStatus(fu, pf), P: pf } }), /Landskapsplan –/); }
  // NT-konsentrasjon: 4 ulike NT-skogarter innen 10 daa
  const arter = {}; const funn = [];
  for (let i = 0; i < 4; i++) { arter[i] = { habitat: ['Skog'], gruppe: 'Lav' }; funn.push({ id: `f${i}`, sciId: i, navn: `Art ${i}`, status: 'NT', lon: 10 + i * 0.0002, lat: 60, presisjon: 10 }); }
  assert.equal(LP.ntKonsentrasjoner({ funn, arter }).length, 1);
  assert.equal(LP.ntKonsentrasjoner({ funn: funn.slice(0, 3), arter }).length, 0);
});

test('Turrutebasen: GML tolkes, ruter slås sammen per type og teller med i landskapsplanen', async () => {
  const T = await import('../js/turruter.js');
  const gml = (lag, linjer) => `<wfs:FeatureCollection>${linjer.map((l) => `<wfs:member><ms:${lag}><ms:msGeometry><gml:LineString srsName="urn:ogc:def:crs:EPSG::25833"><gml:posList srsDimension="2">${l.flat().join(' ')} </gml:posList></gml:LineString></ms:msGeometry></ms:${lag}></wfs:member>`).join('')}</wfs:FeatureCollection>`;
  const l1 = [[250000, 6700000], [250500, 6700000]]; const l2 = [[250500, 6700000], [251000, 6700000]]; const l3 = [[260000, 6710000], [260000, 6710300]];
  assert.equal(T.tolkGml(gml('Fotrute', [l1])).length, 1);
  assert.ok(Math.abs(T.tolkGml(gml('Fotrute', [l1]))[0][0][1] - 60.3) < 0.2);
  const url = T.turruteUrl('Skiloype', [10.1, 60.2, 10.3, 60.4]);
  assert.match(url, /typeNames=ms:Skiloype/); assert.match(url, /bbox=60\.200000,10\.100000,60\.400000,10\.300000,urn:ogc:def:crs:EPSG::4326/);
  const hent = async (u) => ({ ok: true, text: async () => (/Fotrute/.test(u) ? gml('Fotrute', [l1, l2]) : /Skiloype/.test(u) ? gml('Skiloype', [l3]) : gml('X', [])) });
  const r = await T.hentTurruter([10, 60, 11, 61], { hent });
  assert.equal(r.length, 2, 'to fotrute-biter som henger sammen blir én rute');
  assert.equal(r[0].lag, 'Fotrute'); assert.ok(Math.abs(r[0].lengde - 1000) < 15, String(r[0].lengde));
  const { KILDE_KRAV } = await import('../js/pefc-data.js'); assert.deepEqual(KILDE_KRAV.turrute, [3, 6, 11]);
  const { KILDEREKKEFOLGE } = await import('../js/datagrunnlag.js'); assert.ok(KILDEREKKEFOLGE.includes('turrute'));
  const LP = await import('../js/landskapsplan.js');
  const d = lagDemo(2026); const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, registreringer: [] };
  const pf = tomPefc(); pf.hentet = '2026-12-13'; pf.objekter.push({ id: 't1', type: 'sti', navn: 'Merket fotrute (Turrutebasen)', geometri: r[0].geometri, kilde: 'offentlig', kildeNokkel: 'turrute', rutetype: 'Fotrute' });
  const g = LP.grunnlag(S, pf, { iAar: 2026 });
  const sti = g.tema.find((x) => x.id === 'stier');
  assert.equal(sti.status, 'auto'); assert.match(sti.tekst, /1 km merkede turruter i Turrutebasen \(fotrute 1 km\)/);
  assert.match(LP.utkast(g, S).retningslinjer, /merkede turrutene/);
});

test('Landskapsplan i kommunen: finner eiendom med sammenhengende teig over 10 000 daa skog, uten eiere', async () => {
  const K = await import('../js/landskapsplan-kommune.js');
  const { utmTilGeo, arealM2 } = await import('../js/proj.js');
  // Rektangler i UTM33 som lon/lat-polygoner.
  const rekt = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => utmTilGeo(x, y, 33))] });
  // Eiendom 1/1: to teiger delt av en 10 m bred vei (6 km² + 6 km² skog). Eiendom 2/1: 3 km² skog.
  const tA = rekt(300000, 6700000, 303000, 6702000); const tB = rekt(300000, 6702010, 303000, 6704010); const tC = rekt(310000, 6700000, 313000, 6701000);
  const flater = [];
  for (const [x0, y0, x1, y1] of [[300000, 6700000, 303000, 6702000], [300000, 6702010, 303000, 6704010], [310000, 6700000, 313000, 6701000]]) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const xa = x0 + (x1 - x0) * i / 6; const xb = x0 + (x1 - x0) * (i + 1) / 6; const ya = y0 + (y1 - y0) * j / 4; const yb = y0 + (y1 - y0) * (j + 1) / 4; const g = rekt(xa, ya, xb, yb); flater.push({ geometri: g, areal: arealM2(g) / 1000, senter: utmTilGeo((xa + xb) / 2, (ya + yb) / 2, 33) }); }
  }
  const { punktIGeometri } = await import('../js/proj.js');
  const teiger = [{ id: 11, g: tA, gnr: 1 }, { id: 12, g: tB, gnr: 1 }, { id: 21, g: tC, gnr: 2 }];
  const kall = []; const hent = async (u) => {
    kall.push(u); const q = new URL(u).searchParams;
    if (/punkt/.test(u)) { const p = [Number(q.get('ost')), Number(q.get('nord'))]; const t = teiger.find((x) => punktIGeometri(p, x.g)); return { ok: true, json: async () => ({ eiendom: t ? [{ gardsnummer: t.gnr, bruksnummer: 1, festenummer: 0, kommunenummer: '3446', lokalid: t.id, meterFraPunkt: 0 }] : [] }) }; }
    const gnr = Number(q.get('gardsnummer')); return { ok: true, json: async () => ({ features: teiger.filter((t) => t.gnr === gnr).map((t) => ({ geometry: t.g, properties: { lokalid: t.id, festenummer: 0 } })) }) };
  };
  assert.ok(K.velgAvstand(flater) >= 500);
  const r = await K.finnLandskapsplanEiendommer({ kommune: { navn: 'Test' }, flater }, { hent, parallelle: 4 });
  assert.equal(r.eiendommer.length, 1, JSON.stringify(r.eiendommer.map((e) => [e.tekst, e.storsteDaa])));
  const e = r.eiendommer[0];
  assert.equal(e.tekst, '1/1'); assert.equal(e.status, 'pliktig'); assert.equal(e.teigerIGruppe, 2, 'teiger delt av vei er sammenhengende');
  { const fasit = (arealM2(tA) + arealM2(tB)) / 1000; assert.ok(Math.abs(e.storsteDaa - fasit) < fasit * 0.02, `${e.storsteDaa} vs ${fasit}`); }
  assert.ok(!kall.some((u) => /eier|grunnbok/i.test(u)), 'henter ikke eiere');
  assert.equal(K.status(9000), 'naer'); assert.equal(K.status(5000), 'under');
  const idx = (await import('node:fs')).readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.match(idx, /id="komLp"/);
});

test('Landskapsplan i kommunen: lista eksporteres som rapport (kart, tabell, metode) uten eiere', async () => {
  const { lagLandskapsplanKommuneRapport } = await import('../js/rapporter.js');
  const sq = (x, y, d) => ({ type: 'Polygon', coordinates: [[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]] });
  const res = { hentet: '2026-12-13T10:00:00Z', d: 500, punkter: 880, kandidater: 3, feil: 0, eiendommer: [
    { tekst: '115/2', kommunenr: '3447', status: 'pliktig', storsteDaa: 44241, skogDaa: 44499, antallTeiger: 14, teigerIGruppe: 3, sameie: true, geometri: sq(10.5, 60.3, 0.1) },
    { tekst: '116/4', kommunenr: '3447', status: 'naer', storsteDaa: 9100, skogDaa: 9100, antallTeiger: 2, teigerIGruppe: 1, geometri: sq(10.65, 60.35, 0.05) }] };
  const html = lagLandskapsplanKommuneRapport(res, { navn: 'Lunner', nr: '3447', geometri: sq(10.4, 60.2, 0.4) });
  assert.ok(html.startsWith('<!doctype html>') && !/NaN|undefined/.test(html));
  assert.match(html, /Eiendommer som må ha landskapsplan/); assert.match(html, /Lunner kommune/); assert.match(html, /<svg class="r-kart"/);
  assert.match(html, /115\/2/); assert.match(html, /44[\s ]241/); assert.match(html, /Nær grensen/); assert.match(html, /Sameie/);
  assert.match(html, /880 punkter/); assert.match(html, /ingen opplysninger om eiere/);
  assert.ok(!/eier:/i.test(html));
  const tom = lagLandskapsplanKommuneRapport({ eiendommer: [] }, { navn: 'Tom' });
  assert.match(tom, /Ingen eiendommer i kommunen/); assert.ok(!/NaN|undefined/.test(tom));
});

test('BVO etter krav 23: bare naturreservat/landskapsvern/nasjonalpark og truede/prioriterte artsområder teller, og forslag dekker mangelen', async () => {
  const LP = await import('../js/landskapsplan.js');
  assert.ok(LP.tellerSomBvo({ type: 'vern', navn: 'Naturreservat: Myra' }));
  assert.ok(LP.tellerSomBvo({ type: 'vern', navn: 'Landskapsvernområde: Dalen' }));
  assert.ok(!LP.tellerSomBvo({ type: 'vern', navn: 'Biotopvern: Tjernet' }));
  assert.ok(LP.tellerSomBvo({ type: 'artsomrade', navn: 'Hubro – yngleområde (EN)' }));
  assert.ok(LP.tellerSomBvo({ type: 'artsomrade', navn: 'Elvemusling – leveområde, prioritert art' }));
  assert.ok(!LP.tellerSomBvo({ type: 'artsomrade', navn: 'Storfugl – leik (NT)' }));
  assert.ok(!LP.tellerSomBvo({ type: 'sti', navn: 'Sti' }));
  const d = lagDemo(2026); const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, registreringer: [] };
  for (const b of S.bestand) b.miljo = false;
  const pf = tomPefc(); pf.hentet = '2026-12-13';
  const med = S.bestand.filter((b) => b.geometri);
  // Et biotopvern over et bestand teller ikke, men gir forslag.
  const vb = med[0]; pf.objekter.push({ id: 'v1', type: 'vern', navn: 'Biotopvern: Tjernet', geometri: vb.geometri, kilde: 'offentlig' });
  const g = LP.grunnlag(S, pf, { iAar: 2026 });
  assert.ok(g.bvo.daa < 0.01, String(g.bvo.daa)); assert.ok(!g.bvo.ok); assert.ok(g.bvo.mangler > 0);
  assert.match(g.tema.find((t) => t.id === 'bvo').tekst, /1 verneområder som ikke er naturreservat/);
  // Et gammelt bestand og et sumpskogbestand blir kandidater; et ungt bestand uten grunner blir det ikke.
  const gam = med[1]; gam.alder = 200; gam.bonitet = 8;
  const sump = med[2]; sump.alder = 20; sump.vegetasjon = { kode: '8c' };
  const ung = med[3]; ung.alder = 10; ung.vegetasjon = null; ung.treslag = 'G';
  const f = LP.bvoForslag(S, pf, { iAar: 2026 });
  const ids = f.kandidater.map((k) => k.id);
  assert.ok(ids.includes(vb.id) && ids.includes(gam.id) && ids.includes(sump.id), ids.join());
  assert.ok(!ids.includes(ung.id));
  assert.match(f.kandidater.find((k) => k.id === gam.id).grunner.join(), /Gammel skog \(2\d\d år/);
  assert.match(f.kandidater.find((k) => k.id === gam.id).grunner.join(), /Lav bonitet/);
  assert.match(f.kandidater.find((k) => k.id === sump.id).grunner.join(), /Sumpskog/);
  assert.ok(f.kandidater.some((k) => k.anbefalt));
  for (let i = 1; i < f.kandidater.length; i++) assert.ok(f.kandidater[i - 1].poeng >= f.kandidater[i].poeng);
  // Å sette av de anbefalte øker BVO-andelen, og de blir ikke foreslått igjen.
  for (const k of f.kandidater.filter((x) => x.anbefalt)) pf.objekter.push(LP.bvoObjektFra(S, k, { id: `n${k.id}`, iDag: '2026-12-13' }));
  const g2 = LP.grunnlag(S, pf, { iAar: 2026 });
  assert.ok(g2.bvo.daa >= f.anbefaltDaa * 0.9, `${g2.bvo.daa} vs ${f.anbefaltDaa}`);
  assert.equal(pf.objekter.at(-1).type, 'bvo'); assert.match(pf.objekter.at(-1).merknad, /BVO-forslag/);
  const f2 = LP.bvoForslag(S, pf, { iAar: 2026 });
  for (const k of f.kandidater.filter((x) => x.anbefalt)) assert.ok(!f2.kandidater.some((x) => x.id === k.id));
});

test('Landskapsplan-rapporten tar med BVO-forslag (kart, tabell og CSV), men bare omfanget i det offentlige sammendraget', async () => {
  const d = lagDemo(2026); const S = { ...d, innstillinger: STANDARD_INNSTILLINGER, registreringer: [] };
  for (const b of S.bestand) b.miljo = false;
  const pf = tomPefc(); pf.hentet = '2026-12-13';
  const med = S.bestand.filter((b) => b.geometri);
  med[1].alder = 200;
  pf.objekter.push({ id: 'r1', type: 'rovfuglreir', navn: 'Reir', art: 'honsehauk', geometri: { type: 'Point', coordinates: med[1].geometri.coordinates[0][0] }, kilde: 'egen' });
  S.pefc = pf;
  const o = { iAar: 2026, pefc: { P: pf } };
  const full = lagRapport('landskapsplan', S, o);
  const off = lagRapport('landskapsplanOffentlig', S, o);
  assert.match(full, /Forslag til nye biologisk viktige områder/); assert.match(full, /Foreslått BVO/);
  assert.match(full, new RegExp(`<td>${med[1].nr}</td>`)); assert.match(full, /Gammel skog/); assert.match(full, /rovfugl eller ugle/);
  assert.match(off, /Forslag til nye biologisk viktige områder/);
  assert.doesNotMatch(off, /rovfugl eller ugle|Foreslått BVO|Gammel skog \(/);
  for (const h of [full, off]) assert.ok(!/NaN|undefined/.test(h));
  const csv = lagRapportCsv('landskapsplan', S, o); const csvOff = lagRapportCsv('landskapsplanOffentlig', S, o);
  assert.match(csv, /Forslag til nye BVO/); assert.doesNotMatch(csvOff, /Forslag til nye BVO/);
  // Når kravet er oppfylt, er det ingen forslag.
  for (const b of med) pf.objekter.push({ id: `b${b.id}`, type: 'bvo', navn: 'BVO', geometri: b.geometri, kilde: 'egen' });
  assert.doesNotMatch(lagRapport('landskapsplan', S, o), /Forslag til nye biologisk viktige områder/);
});

test('Avstand til bilvei i Felt: nærmeste bilvei fra GPS og bestand, retning, bare bilveier, og veinettet huskes uten nett', async () => {
  const VA = await import('../js/vei-avstand.js');
  const { utmTilGeo, geoTilUtm } = await import('../js/proj.js');
  const g = (x, y) => utmTilGeo(x, y, 33);
  const vei = (x0, y0, x1, y1, ekstra = {}) => ({ geometri: { type: 'LineString', coordinates: [g(x0, y0), g(x1, y1)] }, ...ekstra });
  const P = { planId: 'va1', eiendom: { grense: { type: 'Polygon', coordinates: [[g(600000, 6700000), g(601000, 6700000), g(601000, 6701000), g(600000, 6701000), g(600000, 6700000)]] } },
    bestand: [{ id: 'b1', geometri: { type: 'Polygon', coordinates: [[g(600400, 6700400), g(600600, 6700400), g(600600, 6700600), g(600400, 6700600), g(600400, 6700400)]] } }],
    veier: { veier: [vei(600000, 6700000, 601000, 6700000, { klasse: 3, navn: 'Skogsbilvei' }), vei(600000, 6700800, 601000, 6700800, { klasse: 7, navn: 'Traktorvei' }), vei(600000, 6700700, 601000, 6700700, { klasse: 3, status: 'planlagt' })] } };
  const L = VA.bilveiLinjer(P); assert.equal(L.length, 1); assert.equal(L[0].navn, 'Skogsbilvei');
  const fraGps = VA.naermesteBilvei(g(600500, 6700340), L);
  assert.ok(Math.abs(fraGps.meter - 340) <= 2, fraGps.meter); assert.equal(fraGps.retning.tekst, 'sør'); assert.equal(VA.niva(fraGps.meter), 'middels');
  const b = VA.bestandAvstand(P.bestand[0], L); assert.ok(Math.abs(b.meter - 500) <= 3, b.meter);
  assert.equal(VA.avstandTekst(8), 'ved veien'); assert.equal(VA.avstandTekst(343), '340 m'); assert.equal(VA.avstandTekst(1260), '1,3 km');
  assert.equal(VA.niva(100), 'naer'); assert.equal(VA.niva(800), 'lang'); assert.equal(VA.naermesteBilvei(g(600500, 6700500), []), null);
  assert.equal(VA.retning([0, 0], [10, 10]).tekst, 'nordøst');
  // NVDB-veinettet: hentes på nett, lagres, brukes uten nett, og gang-/sykkelveier og konnekteringer tas ikke med.
  const lager = new Map(); const les = async (k) => lager.get(k); const skriv = async (k, v) => { lager.set(k, v); };
  let kall = 0; const hent = async (url) => { kall++; assert.match(String(url), /veglenkesekvenser\/segmentert\?kartutsnitt=\d+,\d+,\d+,\d+&srid=5973/);
    return { ok: true, json: async () => ({ objekter: [
      { typeVeg: 'Enkel bilveg', vegsystemreferanse: { kortform: 'FV245 S1D1' }, geometri: { wkt: 'LINESTRING Z (600900 6700500 100, 600900 6700600 100)' } },
      { typeVeg: 'Gang- og sykkelveg', geometri: { wkt: 'LINESTRING (600700 6700500, 600700 6700600)' } },
      { type: 'KONNEKTERING', typeVeg: 'Enkel bilveg', geometri: { wkt: 'LINESTRING (600650 6700500, 600650 6700600)' } }], metadata: { returnert: 3 } }) }; };
  const n = await VA.veinettFor(P, { les, skriv, hent, naa: 1000 });
  assert.equal(kall, 1); assert.equal(n.veier.length, 1); assert.equal(n.veier[0].navn, 'FV245'); assert.ok(lager.has('veinett:va1'));
  const L2 = VA.bilveiLinjer(P, n.veier); const v2 = VA.bestandAvstand(P.bestand[0], L2);
  assert.equal(v2.navn, 'FV245'); assert.ok(Math.abs(v2.meter - 400) <= 3, v2.meter); assert.equal(v2.retning.tekst, 'øst');
  const uten = await VA.veinettFor(P, { les, skriv, hent: async () => { throw new Error('uten nett'); }, naa: 2000, paaNett: false }); assert.equal(uten.veier.length, 1);
  await VA.veinettFor(P, { les, skriv, hent, naa: 5000 }); assert.equal(kall, 1, 'fersk kopi brukes');
  const feil = await VA.veinettFor(P, { les, skriv, hent: async () => { throw new Error('nede'); }, naa: 1000 + 91 * 86400000 }); assert.equal(feil.veier.length, 1, 'faller tilbake til lagret kopi');
  const { readFileSync } = await import('node:fs'); const felt = readFileSync(new URL('../js/felt-app.js', import.meta.url), 'utf8');
  assert.match(felt, /til bilvei/); assert.match(felt, /data-h="vei-vis"/);
});

test('Invitasjon: administrator inviterer med brukernavn og midlertidig passord, som byttes ved første innlogging', async () => {
  const { lagInnlogging, innloggingApi, lagMidlertidigPassord, INVITASJON_DAGER } = await import('../auth.js');
  let tid = Date.UTC(2026, 11, 14, 10);
  const inn = lagInnlogging({ registrering: true, admin: 'sjef@example.no', bruker: 'sjef@example.no', passord: 'hoved-passord-1', naa: () => tid });
  const res = () => { const r = { status: 0, hoder: {}, kropp: '', writeHead(s, h = {}) { r.status = s; r.hoder = h; }, end(b = '') { r.kropp = String(b); r.d = JSON.parse(r.kropp || '{}'); r.ferdig?.(); } }; return r; };
  const req = (url, kropp, token) => { const h = {}; return { method: 'POST', url, headers: { host: 'skogiq.test', ...(token ? { authorization: `Bearer ${token}` } : {}) }, socket: { remoteAddress: '7.7.7.7' }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; };
  const api = (url, kropp, token) => new Promise((ok) => { const r = res(); r.ferdig = () => ok(r); assert.ok(innloggingApi(inn, req(url, kropp, token), r, url)); });
  const pw = lagMidlertidigPassord(); assert.match(pw, /^[a-km-z2-9]{4}-[a-km-z2-9]{4}-[a-km-z2-9]{4}$/); assert.notEqual(pw, lagMidlertidigPassord());
  const sjef = inn.lagToken('sjef@example.no');
  assert.ok(inn.registrer('1', { bruker: 'kari@example.no', passord: 'skogen-2026', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }).ok);
  const kari = inn.lagToken('kari@example.no');
  // Bare administrator kan invitere
  assert.equal((await api('/api/admin/bruker', { handling: 'inviter', bruker: 'ola@example.no', roller: ['skogeier'] }, kari)).status, 403);
  assert.equal((await api('/api/admin/bruker', { handling: 'inviter', bruker: 'ola@example.no', roller: ['skogeier'] })).status, 401);
  // Valideringer
  assert.equal(inn.inviter('sjef@example.no', { bruker: 'x', roller: ['skogeier'] }).status, 400, 'for kort brukernavn');
  assert.equal(inn.inviter('sjef@example.no', { bruker: 'kari@example.no', roller: ['skogeier'] }).status, 409, 'finnes');
  assert.equal(inn.inviter('sjef@example.no', { bruker: 'ny@example.no', roller: [] }).status, 400, 'rolle');
  assert.equal(inn.inviter('sjef@example.no', { bruker: 'ny@example.no', roller: ['skogeier'], passord: 'kort' }).status, 400);
  // Invitasjon med e-post: passordet lages på serveren, vises én gang og lagres bare som hash
  const r = await api('/api/admin/bruker', { handling: 'inviter', bruker: 'Ola@Example.no', navn: 'Ola Skog', roller: ['skogeier', 'entreprenor'] }, sjef);
  assert.equal(r.status, 201); assert.equal(r.d.bruker, 'ola@example.no'); assert.ok(r.d.passord.length >= 12); assert.equal(r.d.utloper, tid + INVITASJON_DAGER * 86400000);
  const ola = inn.lager.hent('ola@example.no'); assert.equal(ola.visning, 'Ola Skog'); assert.equal(ola.epost, 'ola@example.no'); assert.deepEqual(ola.profil.roller, ['skogeier', 'entreprenor']); assert.ok(!JSON.stringify(ola).includes(r.d.passord)); assert.ok(ola.midlertidig);
  assert.ok(inn.meg('ola@example.no').vilkar.kreves, 'må godta vilkårene ved første innlogging');
  assert.ok(inn.oversikt().brukere.find((b) => b.bruker === 'ola@example.no').invitert);
  // Første innlogging: riktig midlertidig passord gir ingen økt, bare beskjed om å velge eget passord
  const f1 = await api('/api/logginn', { bruker: 'ola@example.no', passord: r.d.passord });
  assert.equal(f1.status, 200); assert.equal(f1.d.maaBytte, true); assert.equal(f1.d.token, null); assert.ok(!f1.hoder['Set-Cookie'] || !/skogiq_okt=[^;]/.test(f1.hoder['Set-Cookie']));
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: 'feil-passord' })).status, 401);
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: r.d.passord, nytt: 'kort' })).status, 400);
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: r.d.passord, nytt: r.d.passord })).status, 400, 'samme som det midlertidige');
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: r.d.passord, nytt: 'ola-sitt-pw1' })).status, 400, 'inneholder brukernavnet');
  const f2 = await api('/api/logginn', { bruker: 'ola@example.no', passord: r.d.passord, nytt: 'granskogen-77' });
  assert.equal(f2.status, 200); assert.ok(inn.lesToken(f2.d.token)); assert.ok(!inn.lager.hent('ola@example.no').midlertidig); assert.equal(inn.lager.hent('ola@example.no').innlogginger, 1);
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: r.d.passord })).status, 401, 'det midlertidige virker ikke lenger');
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: 'granskogen-77' })).d.maaBytte, undefined);
  // Kort brukernavn uten e-post, valgt passord, og utløp etter 7 dager
  const k = inn.inviter('sjef@example.no', { bruker: 'per.hansen', roller: ['radgiver'], passord: 'velkommen-123' }); assert.ok(k.ok); assert.equal(inn.lager.hent('per.hansen').epost, '');
  tid += (INVITASJON_DAGER + 1) * 86400000;
  const u = await api('/api/logginn', { bruker: 'per.hansen', passord: 'velkommen-123' }); assert.equal(u.status, 403); assert.match(u.d.feil, /utløpt/);
  assert.ok(inn.oversikt().brukere.find((b) => b.bruker === 'per.hansen').invitert.utlopt);
  // Nytt midlertidig passord: gamle økter slutter å virke, og en vanlig administrator kan ikke gjøre det for en annen administrator
  const olaTok = inn.lagToken('ola@example.no'); assert.ok(inn.lesToken(olaTok));
  const m = await api('/api/admin/bruker', { handling: 'midlertidig', bruker: 'ola@example.no' }, sjef); assert.equal(m.status, 200); assert.ok(m.d.passord);
  assert.equal(inn.lesToken(olaTok), null, 'gammel økt er ugyldig');
  assert.equal((await api('/api/logginn', { bruker: 'ola@example.no', passord: m.d.passord })).d.maaBytte, true);
  assert.ok(inn.nyttMidlertidig('sjef@example.no', 'per.hansen').ok); assert.ok(!inn.oversikt().brukere.find((b) => b.bruker === 'per.hansen').invitert.utlopt);
  inn.endreBruker('sjef@example.no', 'kari@example.no', 'admin');
  assert.ok(inn.registrer('2', { bruker: 'lise@example.no', passord: 'granskog-99x', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }).ok); inn.endreBruker('sjef@example.no', 'lise@example.no', 'admin');
  assert.equal(inn.nyttMidlertidig('kari@example.no', 'lise@example.no').status, 403, 'admin mot admin');
  assert.equal(inn.nyttMidlertidig('kari@example.no', 'sjef@example.no').status, 403, 'hovedadmin');
  assert.equal(inn.nyttMidlertidig('sjef@example.no', 'sjef@example.no').status, 400, 'seg selv');
  // Lenke for nytt passord fjerner også det midlertidige
  const lenke = inn.adminLenke('per.hansen'); assert.ok(inn.tilbakestill(lenke.token, 'mitt-eget-pw').ok); assert.ok(!inn.lager.hent('per.hansen').midlertidig);
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../js/admin.js', import.meta.url), 'utf8'), /handling: 'inviter'/);
  assert.match(readFileSync(new URL('../js/logginn-side.js', import.meta.url), 'utf8'), /maaBytte/);
});

test('Startside per rolle: «Hva bør jeg gjøre i år?», snarveier per rolle, kompakt meny og koblingen i appen', async () => {
  const ST = await import('../js/startside.js');
  const D = await import('../js/driftsomrader.js');
  const { readFileSync } = await import('node:fs');
  // Roller: fra kontoen, i fast rekkefølge; uten rolle vises skogeier med beskjed om å velge
  assert.deepEqual(ST.rollerFor({ roller: ['offentlig', 'skogeier', 'tull'] }), { roller: ['skogeier', 'offentlig'], valgt: true });
  assert.deepEqual(ST.rollerFor({ profil: { roller: ['entreprenor'] } }).roller, ['entreprenor']);
  assert.deepEqual(ST.rollerFor({}), { roller: ['skogeier'], valgt: false });
  // Hver rolle har snarveier og faner som finnes i menyen
  const kjente = new Set([...D.FELLES_FANER, ...Object.values(D.MENY).flatMap((m) => m.faner)]);
  for (const [r, R] of Object.entries(ST.ROLLER)) {
    assert.ok(R.snarveier.length >= 4, r);
    for (const [f] of R.snarveier) assert.ok(f.startsWith('side:') || kjente.has(f), `${r}: ukjent fane ${f}`);
    for (const f of R.faner) assert.ok(kjente.has(f), `${r}: ukjent fane ${f}`);
  }
  assert.ok(ST.kjerneFaner(['entreprenor']).has('veier') && !ST.kjerneFaner(['entreprenor']).has('karbon'));
  // Kommuneanalysen er alltid i menyen for innkjøpere og offentlige brukere (alle områder, uavhengig av driftsområdene)
  assert.ok(ST.alltidFaner(['innkjoper']).has('kommune') && ST.alltidFaner(['offentlig']).has('kommune') && !ST.alltidFaner(['skogeier']).size);
  assert.ok(ST.alltidFaner(['radgiver']).has('skogbrand') && ST.ROLLER.radgiver.snarveier.some(([f]) => f === 'skogbrand') && ST.ROLLER.radgiver.faner.includes('skogbrand'));
  assert.ok(ST.ROLLER.innkjoper.snarveier.some(([f]) => f === 'kommune') && ST.ROLLER.innkjoper.faner.includes('kommune'));
  // «Hva bør jeg gjøre i år?»
  assert.equal(ST.aarsliste({ bestand: [] })[0].gaa, 'planer');
  const b = (nr, areal, tiltak) => ({ id: nr, nr, areal, treslag: 'gran', bonitet: 14, alder: 60, tiltak });
  const { STANDARD_INNSTILLINGER: SI } = await import('../js/model.js');
  const S = { eiendom: { navn: 'Test' }, innstillinger: structuredClone(SI), bestand: [
    b('1', 20, [{ type: 'tynning', aar: 2024, status: 'planlagt' }]),
    b('2', 30, [{ type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }, { type: 'planting', aar: 2027, status: 'planlagt' }]),
    b('3', 10, [{ type: 'sluttavvirkning', aar: 2026, status: 'planlagt' }, { type: 'ungskogpleie', aar: 2026, status: 'utfort' }]),
    b('<x>', 5, [])] };
  const l = ST.aarsliste(S, { iAar: 2026, idag: new Date(2026, 11, 14), medVerdi: false });
  assert.equal(l[0].niva, 'varsel'); assert.match(l[0].tittel, /1 tiltak er forsinket/); assert.match(l[0].tekst, /Tynning: 1 bestand, 20 daa/);
  const hogst = l.find((x) => /Sluttavvirkning i 2026/.test(x.tittel)); assert.ok(hogst); assert.match(hogst.tekst, /2 bestand, 40 daa \(2, 3\)/);
  assert.ok(!l.some((x) => /Ungskogpleie/.test(x.tittel)), 'utførte tiltak er ikke med');
  assert.ok(l.some((x) => /1 tiltak neste år \(2027\)/.test(x.tittel)));
  assert.ok(l.every((x) => x.gaa));
  const tom = ST.aarsliste({ ...S, bestand: [b('9', 5, [])] }, { iAar: 2026, medVerdi: false }); assert.ok(tom.some((x) => /Ingen tiltak planlagt i 2026 eller 2027/.test(x.tittel)));
  // HTML: skogeier får årslista, aktører får sine verktøy og nettverkslinje; navn escapes
  const h1 = ST.startsideHtml({ meg: { navn: '<b>Kari</b> Skog', roller: ['skogeier'] }, S, iAar: 2026, alleFaner: [['verdi', 'Verdi']] });
  assert.match(h1, /Hva bør jeg gjøre i år\?/); assert.match(h1, /Hei, &lt;b&gt;Kari&lt;\/b&gt;!/); assert.match(h1, /Alle verktøy \(1\)/); assert.match(h1, /data-gaa="tiltak"/);
  const h2 = ST.startsideHtml({ meg: { roller: ['entreprenor', 'innkjoper'] }, S, iAar: 2026 });
  assert.ok(!/Hva bør jeg gjøre i år/.test(h2)); assert.match(h2, /🚜 Entreprenør/); assert.match(h2, /🪵 Innkjøper/); assert.match(h2, /href="produksjon\.html"/); assert.match(h2, /data-hjem-nett="entreprenor"/);
  assert.match(ST.startsideHtml({ meg: {}, S }), /Velg rollen din/);
  // Koblingen i appen
  assert.ok(D.FELLES_FANER.includes('hjem')); assert.equal(D.omradeFor('hjem'), null);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.match(html, /data-fane="hjem"/); assert.match(html, /id="fane-hjem"/);
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'); assert.match(app, /if \(navn === 'hjem'\) tegnHjem\(\)/); assert.match(app, /kompaktSkjuler\(f\)/); assert.match(app, /if \(rolleAlltid\.has\(f\)\)/); assert.match(app, /rolleFane \? null : omradeFor/);
});

test('Trehøyde fra laser og flybilder (Kartverket): TIFF leses, nyeste prosjekt fyller blokken, overhøyde per bestand, forslag bare når dataene er nye nok, og ajourføringen kan angres', async () => {
  const LH = await import('../js/laserhoyde.js'); const AJ = await import('../js/ajourforing.js');
  // Liten TIFF-skriver: 32-bit flyttall, ukomprimert, fliser på 128 × 128 (som hoydedata.no) eller én stripe.
  const lagTiff = (w, h, verdi, { fliser = true } = {}) => {
    const T = 128; const tx = fliser ? Math.ceil(w / T) : 1; const ty = fliser ? Math.ceil(h / T) : 1; const n = tx * ty;
    const bw = fliser ? T : w; const bh = fliser ? T : h; const blokk = bw * bh * 4;
    const tags = [[256, 3, 1, w], [257, 3, 1, h], [258, 3, 1, 32], [259, 3, 1, 1], [262, 3, 1, 1], [277, 3, 1, 1],
      ...(fliser ? [[322, 3, 1, T], [323, 3, 1, T], [324, 4, n, null], [325, 4, n, blokk]] : [[273, 4, 1, null], [278, 3, 1, h], [279, 4, 1, blokk]]), [339, 3, 1, 3]];
    const ifdLen = 2 + tags.length * 12 + 4; const offArr = 8 + ifdLen; const data0 = offArr + n * 4;
    const buf = new ArrayBuffer(data0 + n * blokk); const dv = new DataView(buf);
    dv.setUint16(0, 0x4949); dv.setUint16(2, 42, true); dv.setUint32(4, 8, true); dv.setUint16(8, tags.length, true);
    tags.forEach(([t, ty2, c, v], i) => {
      const o = 10 + i * 12; dv.setUint16(o, t, true); dv.setUint16(o + 2, ty2, true); dv.setUint32(o + 4, c, true);
      if (t === 324 || t === 273) { if (c === 1) dv.setUint32(o + 8, data0, true); else { dv.setUint32(o + 8, offArr, true); for (let k = 0; k < n; k++) dv.setUint32(offArr + k * 4, data0 + k * blokk, true); } } else if (t === 325 && c > 1) { dv.setUint32(o + 8, offArr, true); } else if (ty2 === 3) dv.setUint16(o + 8, v, true); else dv.setUint32(o + 8, v, true);
    });
    for (let k = 0; k < n; k++) for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const X = (fliser ? (k % tx) * T : 0) + x; const Y = (fliser ? Math.floor(k / tx) * T : 0) + y; dv.setFloat32(data0 + k * blokk + (y * bw + x) * 4, X < w && Y < h ? verdi(X, Y) : -9999, true); }
    return buf;
  };
  const t1 = LH.lesTiff(lagTiff(300, 200, (x, y) => x + y / 1000)); assert.equal(t1.w, 300); assert.equal(t1.h, 200); assert.ok(Math.abs(t1.data[150 * 300 + 299] - 299.15) < 1e-3);
  const t2 = LH.lesTiff(lagTiff(40, 30, (x) => x, { fliser: false })); assert.equal(t2.data[29 * 40 + 39], 39);
  // Prosjektene: nyeste først, laser foran bilde ved likt år.
  assert.deepEqual(LH.sorterProsjekter([{ attributes: { OBJECTID: 1, AARSTALL: 2015, TYPE: '1' } }, { attributes: { OBJECTID: 2, AARSTALL: 2025, TYPE: '2' } }, { attributes: { OBJECTID: 3, AARSTALL: 2025, TYPE: '1' } }]).map((x) => x.id), [3, 2, 1]);
  assert.match(decodeURIComponent(LH.eksportUrl(LH.DOM, [0, 0, 1, 1], 7)), /lockRasterIds":\[7\]/);
  assert.match(decodeURIComponent(LH.prosjektUrl([0, 0, 1, 1])), /AARSTALL>=2010/);
  // Blokk: bilde 2025 dekker venstre halvdel (20 m skog), laser 2015 hele (15 m). Terreng 100 m.
  const B = LH.BLOKK; const kall = [];
  const hentJson = async () => ({ features: [{ attributes: { OBJECTID: 1, AARSTALL: 2015, TYPE: '1', LAS_PROJECT_NAME: 'Laser 2015', PUNKTTETTHET: 5 } }, { attributes: { OBJECTID: 2, AARSTALL: 2025, TYPE: '2', LAS_PROJECT_NAME: 'Bilde 2025', PUNKTTETTHET: 25 } }] });
  const hentBin = async (u) => {
    kall.push(u); const d = decodeURIComponent(u);
    if (d.includes('NHM_DTM')) return lagTiff(B, B, () => 100);
    if (d.includes('[2]')) return lagTiff(B, B, (x, y) => (x < B / 2 ? (x % 8 === 0 && y % 8 === 0 ? 121 : 116) : -9999));
    return lagTiff(B, B, (x) => (x < 20 && x > 10 ? 160 : 115)); // 60 m i en stripe: ikke trær
  };
  const bx = 34800; const by = 18500;
  const bl = await LH.hentBlokk(bx, by, { hentJson, hentBin });
  assert.deepEqual(bl.prosjekter.map((p) => p.aar), [2025, 2015]);
  assert.equal(bl.kilde[10 * B + 5], 1); assert.equal(bl.kilde[10 * B + B - 5], 2);
  assert.ok(Number.isNaN(bl.h[10 * B + 15]) === false && bl.h[10 * B + 15] >= 16 - 1e-6, 'venstre halvdel fra bildet');
  assert.ok(Number.isNaN(bl.h[10 * B + 15 + B / 2]) || bl.h[10 * B + B / 2 + 15] <= 15.01);
  // Bestand inne i venstre halvdel.
  const [[sor, vest], [nord, ost]] = LH.blokkGrenser(bx, by);
  const lon = (f) => vest + (ost - vest) * f; const lat = (f) => nord - (nord - sor) * f;
  const geo = { type: 'Polygon', coordinates: [[[lon(0.1), lat(0.2)], [lon(0.4), lat(0.2)], [lon(0.4), lat(0.8)], [lon(0.1), lat(0.8)], [lon(0.1), lat(0.2)]]] };
  const st = await LH.statistikk(geo, async () => bl);
  assert.equal(st.aar, 2025); assert.equal(st.type, 'bilde'); assert.equal(st.dekning, 1);
  assert.ok(st.overhoyde >= 19 && st.overhoyde <= 21, `overhøyde ${st.overhoyde}`); assert.ok(st.n > 10000);
  // Vurdering mot planen.
  const iAar = 2026; const l = { ...st, n: st.n };
  const b = { id: 'b1', nr: '1', treslag: 'G', bonitet: 14, alder: 60, takstAar: 2026, hoyde: 12, ekstra: { DATAAAR: 2015 }, laserhoyde: l };
  const v = LH.vurdering(b, l, { iAar });
  assert.equal(v.niva, 'avvik'); assert.ok(v.forslag.hoyde > 17 && v.forslag.hoyde < 19.5, `forslag ${v.forslag.hoyde}`); assert.match(v.tekst, /Flybildene \(2025\)/);
  assert.ok(LH.framskrivOverhoyde(20, b, 2015, iAar) > 20, 'høyden vokser fram til i år');
  assert.equal(LH.framskrivOverhoyde(20, { ...b, alder: null }, 2015, iAar), 20, 'uten alder skrives den ikke fram');
  assert.equal(LH.vurdering({ ...b, hoyde: 18 }, l, { iAar }).niva, 'ok');
  const nyere = LH.vurdering({ ...b, ekstra: { DATAAAR: 2026 } }, l, { iAar }); assert.equal(nyere.niva, 'eldre'); assert.equal(nyere.forslag, null);
  const hogd = LH.vurdering({ ...b, hoyde: 18 }, { ...l, dekning: 0.05 }, { iAar }); assert.equal(hogd.niva, 'hogd'); assert.equal(hogd.forslag, null);
  assert.equal(LH.vurdering(b, { ...l, n: 50 }, { iAar }).niva, 'usikker');
  // Ajourføring og angre.
  const S = { bestand: [b, { id: 'b2', nr: '2', hoyde: 5 }], ajourforinger: [] };
  assert.equal(LH.forslagListe(S, { iAar }).length, 1);
  const post = LH.anvend(S, ['b1', 'b2'], { iAar, idag: '2026-12-17' });
  assert.equal(post.for.length, 1); assert.equal(S.bestand[0].hoyde, v.forslag.hoyde); assert.match(S.bestand[0].merknad, /Ajourført fra flybilder 2025 \(Kartverket\)/);
  assert.ok(AJ.angre(S, post.id)); assert.equal(S.bestand.find((x) => x.id === 'b1').hoyde, 12); assert.equal(S.ajourforinger.length, 0);
  // Kartlaget: under 2 m er gjennomsiktig.
  const px = LH.rgba(bl); assert.equal(px[3], 210); assert.equal(LH.fargeFor(1), null);
  // Appen: kartlag, bestandslinje, knapper, og modulen i appskallet.
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  for (const s of ["'📡 Trehøyde fra laser (Kartverket)': laserLag", 'function laserHtml(b)', 'data-handling="laser-bruk"', 'LH.anvend(S, ider']) assert.ok(app.includes(s), s);
  assert.match(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /'js\/laserhoyde\.js'/);
  assert.match(readFileSync(new URL('../js/personvern.js', import.meta.url), 'utf8'), /Trehøyde fra laser og flybilder hentes av nettleseren din direkte fra Kartverkets høydedata/);
});

test('Node.js-versjon: Railway bygger med 26.15.1 eller nyere (CVE-2026-143945 i JSON.parse), og serveren varsler om sårbar versjon', async () => {
  const { readFileSync } = await import('node:fs');
  const A = await import('../auth.js');
  const pk = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(A.nodeSikker(pk.engines.node), `engines.node ${pk.engines.node} må være minst ${A.NODE_MIN}`);
  assert.match(pk.engines.node, /^\d+\.\d+\.\d+$/, 'eksakt versjon, så Railway ikke bygger med en eldre 26.x');
  for (const v of ['26.0.0', '26.13.1', '26.15.0', 'v26.15.0', '27.0.0-alpha.0.3.0']) assert.equal(A.nodeSikker(v), false, v);
  for (const v of ['26.15.1', '26.16.0', '24.11.0', '22.23.5', '27.0.0-alpha.0.4.0']) assert.equal(A.nodeSikker(v), true, v);
  const srv = readFileSync(new URL('../server.js', import.meta.url), 'utf8'); assert.match(srv, /if \(!nodeSikker\(\)\) console\.error/);
  assert.match(readFileSync(new URL('../js/admin.js', import.meta.url), 'utf8'), /CVE-2026-143945/);
});

test('Sikkerhet 2.96.2: IP fra Railways proxy (siste X-Forwarded-For), HSTS, SRI på CDN-skript, låst DNS i mellomleddet og likt svar ved glemt passord', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const les = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const { klientIp } = await import('../klient-ip.js');
  // Den siste adressen er den Railway la til. Det klienten skriver foran, teller ikke.
  assert.equal(klientIp({ headers: { 'x-forwarded-for': '1.1.1.1, 9.9.9.9' } }), '9.9.9.9');
  assert.equal(klientIp({ headers: { 'x-forwarded-for': `${Math.random()}, 9.9.9.9` } }), '9.9.9.9', 'falsk første verdi gir samme nøkkel');
  assert.equal(klientIp({ headers: { 'x-forwarded-for': ' 9.9.9.9 ' } }), '9.9.9.9');
  assert.equal(klientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } }), '127.0.0.1');
  assert.equal(klientIp({ headers: {} }), '?');
  for (const f of readdirSync(new URL('..', import.meta.url)).filter((x) => x.endsWith('.js') && x !== 'klient-ip.js')) assert.doesNotMatch(les(f), /x-forwarded-for/i, `${f} skal bruke klientIp`);
  // Grensen for innlogging virker selv om angriperen bytter falsk adresse foran
  const { lagInnlogging, innloggingApi } = await import('../auth.js');
  const inn = lagInnlogging({ bruker: 'test', passord: 'hemmelig1' });
  const kall = (xff) => new Promise((ok) => { const body = JSON.stringify({ bruker: 'test', passord: 'feil-feil' }); const q = { method: 'POST', url: '/api/logginn', headers: { 'x-forwarded-for': xff, 'content-type': 'application/json' }, socket: {}, on(ev, fn) { if (ev === 'data') setImmediate(() => fn(Buffer.from(body))); if (ev === 'end') setImmediate(() => setImmediate(fn)); return q; } }; const r = { status: 0, setHeader() {}, writeHead(s) { r.status = s; return r; }, end() { ok(r.status); } }; innloggingApi(inn, q, r, '/api/logginn'); });
  const st = []; for (let i = 0; i < 12; i++) st.push(await kall(`10.0.0.${i}, 5.5.5.5`));
  assert.equal(st.at(-1), 429, `bytte av falsk adresse skal ikke omgå grensen: ${st}`);
  // HSTS og skjulte servermoduler
  const srv = les('server.js'); assert.match(srv, /'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'/);
  for (const m of ['kulturminne-proxy', 'klient-ip', 'miljo-ekstern-proxy']) assert.ok(srv.includes(`|${m}\\.js|`), m);
  // Alle klassiske CDN-skript lastes med integritetssjekk
  const { SRI } = await import('../js/cdn.js');
  for (const f of ['js/app.js', 'js/felt-nyplan.js', 'js/sporlogg-ui.js']) {
    const s = les(f); assert.doesNotMatch(s, /createElement\('script'\)/, `${f} skal bruke cdnSkript`);
    for (const u of s.match(/https:\/\/unpkg\.com\/[^'"`\s]+\.js/g) || []) if (!/three/.test(u)) assert.ok(SRI[u], `${f}: ${u} mangler SRI`);
  }
  for (const v of Object.values(SRI)) assert.match(v, /^sha384-[A-Za-z0-9+/]{64}$/);
  assert.match(les('sw.js'), /'js\/cdn\.js'/);
  // Mellomleddet kobler til adressen som ble sjekket (ikke et nytt oppslag)
  const PX = await import('../miljo-ekstern-proxy.js');
  await assert.rejects(PX.laastHent('https://localhost:9/'), /internt nett/);
  assert.match(les('miljo-ekstern-proxy.js'), /hent = laastHent/);
  // Glemt passord: samme svar om kontoen finnes eller ikke
  assert.doesNotMatch(les('auth.js'), /return \{ \.\.\.svar, epost: false \}/);
});

test('EUDR: lenker til EUs informasjonssystem, lovregister, sertifiseringsregister og landklassifisering', async () => {
  const { readFileSync } = await import('node:fs');
  const E = await import('../js/eudr.js');
  assert.deepEqual(E.RESSURSER.map((r) => r.id), ['system', 'lover', 'sertifisering', 'land']);
  for (const r of E.RESSURSER) { assert.match(r.url, /^https:\/\//); assert.ok(r.navn && r.tekst, r.id); }
  assert.equal(E.RESSURSER.find((r) => r.id === 'system').url, 'https://eudr.webcloud.ec.europa.eu/tracesnt/login');
  assert.equal(E.RESSURSER.find((r) => r.id === 'sertifisering').url, 'https://lcr.intracen.org/certifications');
  assert.match(E.STATUS.kommisjonen.url, /^https:\/\/green-forum\.ec\.europa\.eu\//, 'ny adresse etter omdirigering');
  assert.match(E.RESSURSER_KONTROLLERT, /^\d{4}-\d{2}-\d{2}$/);
  const ui = readFileSync(new URL('../js/eudr-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /EUs verktøy og registre/); assert.match(ui, /RESSURSER\.map/); assert.match(ui, /SkogIQ sender ingenting dit/);
});

test('Eiendommer med hogstkvantum: volum per gnr/bnr, grense, reservasjon, ingen rangering, og serveren gir bare innkjøpere og rådgivere tilgang og logger uten eiendommer', async () => {
  const { readFileSync } = await import('node:fs');
  const H = await import('../js/hogstkvantum-kommune.js');
  const HS = await import('../hogstsok.js');
  // To eiendommer: 1/1 vest for 10.62 (stor flate), 2/1 øst (liten flate), 3/1 øst for 10.64 (reservert)
  const kvadrat = (x0, y0, x1, y1) => ({ type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  const flate = (id, x0, x1, vol, ts = 'G') => ({ id, geometri: kvadrat(x0, 60.30, x1, 60.32), senter: [(x0 + x1) / 2, 60.31], areal: (x1 - x0) * 55500 * 2222 / 1000, volumDaa: vol, treslag: ts });
  const flater = [flate('a', 10.58, 10.615, 30), flate('b', 10.625, 10.63, 1.2, 'F'), flate('c', 10.645, 10.68, 30)];
  const eiendom = (lon) => (lon < 10.62 ? { gnr: 1, bnr: 1 } : lon < 10.64 ? { gnr: 2, bnr: 1 } : { gnr: 3, bnr: 1 });
  const teig = { 1: kvadrat(10.57, 60.29, 10.62, 60.33), 2: kvadrat(10.62, 60.29, 10.64, 60.33), 3: kvadrat(10.64, 60.29, 10.70, 60.33) };
  const kall = [];
  const hent = async (u) => {
    kall.push(u); const q = new URL(u).searchParams;
    if (u.includes('/punkt')) { const e = eiendom(Number(q.get('ost'))); return { ok: true, json: async () => ({ eiendom: [{ lokalid: `t${e.gnr}`, kommunenummer: '3035', gardsnummer: e.gnr, bruksnummer: e.bnr, festenummer: 0, meterFraPunkt: 0 }] }) }; }
    const g = Number(q.get('gardsnummer')); return { ok: true, json: async () => ({ features: [{ geometry: teig[g], properties: { lokalid: `t${g}`, festenummer: 0 } }] }) };
  };
  await assert.rejects(H.finnEiendommer(flater, { minM3: 100, hent }), /500/);
  const r = await H.finnEiendommer(flater, { minM3: 1000, hent, reservert: ['3035-3/1'] });
  assert.deepEqual(r.eiendommer.map((e) => e.tekst), ['1/1'], 'bare eiendommen over grensen, og ikke den reserverte');
  const e = r.eiendommer[0]; assert.ok(Math.abs(e.m3 - H.volum(flater[0])) < 1, `nøyaktig volum: ${e.m3}`); assert.ok(e.perTreslag.G > 0 && !e.perTreslag.F);
  assert.ok(!kall.some((u) => u.includes('gardsnummer=3')), 'reservert eiendom hentes ikke');
  assert.ok(!JSON.stringify(r).match(/eier|navn/i), 'ingen eiere i resultatet');
  const lav = await H.finnEiendommer(flater, { minM3: 500, hent });
  assert.deepEqual(lav.eiendommer.map((x) => x.tekst), ['1/1', '2/1', '3/1'], 'sortert på matrikkelnummer, ikke volum; små flater kommer med via midtpunktet');
  assert.deepEqual(H.velgFlater(flater, { treslag: ['F'] }).map((f) => f.id), ['b']);
  // Serveren: tilgang, grense, logg uten eiendommer, døgngrense, reservasjon, sletting og 12 måneder
  let tid = Date.UTC(2026, 0, 1);
  const hs = HS.lagHogstsok({ naa: () => tid });
  assert.equal(hs.start('kari', { kommunenr: '3035', minM3: 100 }).status, 400);
  assert.equal(hs.start('kari', { kommunenr: '30x5', minM3: 1000 }).status, 400);
  const s = hs.start('kari', { kommunenr: '3035', minM3: 1000 }); assert.ok(s.ok);
  assert.ok(hs.ferdig('kari', s.id, 7).ok); assert.equal(hs.ferdig('ola', s.id, 7).status, 404);
  assert.deepEqual(Object.keys(hs.mine('kari')[0]).sort(), ['id', 'kommunenr', 'minM3', 'tid', 'treff']);
  for (let i = 0; i < 29; i++) hs.start('kari', { kommunenr: '3035', minM3: 1000 });
  assert.equal(hs.start('kari', { kommunenr: '3035', minM3: 1000 }).status, 429);
  assert.equal(hs.reserver('feil').status, 400); assert.deepEqual(hs.reserver('3035-12/3').reservert, ['3035-12/3']); assert.deepEqual(hs.reserver('3035-12/3', false).reservert, []);
  tid += 366 * 24 * 3600 * 1000; hs.rydd(); assert.equal(hs.mine('kari').length, 0, 'loggen slettes etter 12 måneder');
  hs.start('kari', { kommunenr: '3035', minM3: 1000 }); hs.slettBruker('kari'); assert.equal(hs.eksport('kari').length, 0);
  const api = (m, metode, kropp, url = '/api/hogstsok') => new Promise((ok) => {
    const q = { method: metode, url, headers: {}, on(ev, fn) { if (ev === 'data' && kropp) setImmediate(() => fn(Buffer.from(JSON.stringify(kropp)))); if (ev === 'end') setImmediate(() => setImmediate(fn)); return q; } };
    const res = { writeHead(st) { res.st = st; }, end(b) { ok({ status: res.st, json: JSON.parse(b) }); } };
    HS.hogstsokApi(hs, { meg: () => m }, q, res, '/api/hogstsok');
  });
  assert.equal((await api(null, 'GET')).status, 401);
  assert.equal((await api({ bruker: 'per', roller: ['skogeier', 'entreprenor'] }, 'GET')).status, 403, 'skogeiere og entreprenører får ikke søke');
  assert.equal((await api({ bruker: 'lise', roller: ['innkjoper'] }, 'POST', { kommunenr: '3035', minM3: 2000 })).status, 200);
  assert.equal((await api({ bruker: 'rune', roller: ['radgiver'] }, 'GET')).status, 200);
  assert.equal((await api({ bruker: 'lise', roller: ['innkjoper'] }, 'POST', { reserver: '3035-1/1' })).status, 403, 'bare admin reserverer');
  assert.deepEqual((await api({ bruker: 'adm', admin: true, roller: [] }, 'POST', { reserver: '3035-1/1' })).json.reservert, ['3035-1/1']);
  assert.equal((await api({ bruker: 'adm', admin: true, roller: [] }, 'GET', null, '/api/hogstsok?alle=1')).json.sok.length, 1);
  // Personvern, server og UI
  const PV = await import('../js/personvern.js');
  const b = PV.BEHANDLINGER.find((x) => x.id === 'hogstsok'); assert.ok(b && b.api.includes('/api/hogstsok')); assert.match(b.opplysninger, /Eiernavn hentes aldri/);
  assert.equal(PV.VILKAR.kreverGodkjenning, '1.40');
  const srv = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(srv, /hogstsok\?\.slettBruker\(u\)/); assert.match(srv, /hogstsok: hogstsok\?\.eksport\(u\)/); assert.ok(srv.includes('|hogstsok\\.js|'));
  const ui = readFileSync(new URL('../js/hogstkvantum-kommune-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /csv|download|Blob/i, 'listen kan ikke lastes ned'); assert.match(ui, /\/api\/hogstsok/);
  assert.match(readFileSync(new URL('../docs/DPIA.md', import.meta.url), 'utf8'), /\| R24 \|[\s\S]*\| T12 \|/);
});

test('Tofaktor med passkey for administratorer (WebAuthn, reservekoder, nullstilling)', async () => {
  const { lagInnlogging, innloggingApi } = await import('../auth.js');
  const T = await import('../tofaktor.js');
  const { generateKeyPairSync, createHash, sign } = await import('node:crypto');
  const inn = lagInnlogging({ registrering: true, admin: 'sjef@skog.no', tofaktorAdmin: true });
  const L = inn.lager; const { hashPassord } = await import('../auth.js');
  L.lagre({ navn: 'sjef@skog.no', visning: 'Sjef', epost: 'sjef@skog.no', ...hashPassord('hemmelig-1'), pv: 0, rolle: 'admin', opprettet: 1 });
  L.lagre({ navn: 'adm2@skog.no', visning: 'Adm2', epost: 'adm2@skog.no', ...hashPassord('hemmelig-2'), pv: 0, rolle: 'admin', opprettet: 2 });
  L.lagre({ navn: 'ola@skog.no', visning: 'Ola', epost: 'ola@skog.no', ...hashPassord('hemmelig-3'), pv: 0, rolle: 'bruker', opprettet: 3 });
  const kall = (sti, kropp, { token, host = 'localhost:8803', ipa = '5.5.5.5' } = {}) => new Promise((ok) => { const h = {}; const q = { method: 'POST', url: sti, headers: { host, ...(token ? { authorization: `Bearer ${token}` } : {}) }, socket: { remoteAddress: ipa }, on: (e, f) => { h[e] = f; if (e === 'end') setTimeout(() => { h.data?.(Buffer.from(JSON.stringify(kropp))); f(); }, 0); }, destroy() {} }; const r = { writeHead(st) { r.status = st; }, end(b = '') { ok({ status: r.status, d: JSON.parse(b || '{}') }); } }; assert.ok(innloggingApi(inn, q, r, sti)); });
  // Simulert passkey-enhet (som en telefon eller Windows Hello): lager nøkkel, svarer på utfordringer.
  const enhet = (type = 'ec') => {
    const { publicKey, privateKey } = type === 'ec' ? generateKeyPairSync('ec', { namedCurve: 'P-256' }) : generateKeyPairSync('ed25519');
    const alg = type === 'ec' ? -7 : -8; const id = createHash('sha256').update(String(Math.random())).digest(); let teller = type === 'ec' ? 5 : 0;
    const klient = (t, ch, origin = 'http://localhost:8803') => Buffer.from(JSON.stringify({ type: t, challenge: ch, origin, crossOrigin: false }));
    const aut = (rp, flagg, ekstra = Buffer.alloc(0)) => { const a = Buffer.alloc(37); createHash('sha256').update(rp).digest().copy(a, 0); a[32] = flagg; a.writeUInt32BE(teller, 33); return Buffer.concat([a, ekstra]); };
    return {
      lag(valg, { origin } = {}) { const cid = Buffer.alloc(18); cid.writeUInt16BE(id.length, 16); const a = aut(valg.rp.id, 0x45, Buffer.concat([cid, id])); return { id: id.toString('base64url'), clientDataJSON: klient('webauthn.create', valg.challenge, origin).toString('base64url'), authenticatorData: a.toString('base64url'), publicKey: publicKey.export({ format: 'der', type: 'spki' }).toString('base64url'), alg, transports: ['internal'] }; },
      bruk(valg, { origin, okTeller = true } = {}) { if (okTeller && teller) teller++; const c = klient('webauthn.get', valg.challenge, origin); const a = aut(valg.rpId, 0x05); const data = Buffer.concat([a, createHash('sha256').update(c).digest()]); const sig = type === 'ec' ? sign('sha256', data, privateKey) : sign(null, data, privateKey); return { id: id.toString('base64url'), clientDataJSON: c.toString('base64url'), authenticatorData: a.toString('base64url'), signature: sig.toString('base64url') }; },
    };
  };
  // 1) Vanlig bruker: ingen tofaktor.
  let r = await kall('/api/logginn', { bruker: 'ola@skog.no', passord: 'hemmelig-3' }); assert.equal(r.status, 200); assert.ok(r.d.token); assert.ok(!r.d.tofaktor);
  // 2) Administrator uten passkey: passord gir oppsett, ingen økt.
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); assert.equal(r.status, 200); assert.equal(r.d.tofaktor, 'oppsett'); assert.equal(r.d.token, null); assert.equal(r.d.valg.rp.id, 'localhost');
  assert.equal(inn.lesToken(r.d.steg), null, 'steget kan ikke brukes som økt');
  const mob = enhet('ec');
  // Feil opphav (phishing-side) avvises
  let x = await kall('/api/tofaktor', { steg: r.d.steg, svar: mob.lag(r.d.valg, { origin: 'https://skogiq-falsk.example' }) }); assert.equal(x.status, 400); assert.match(x.d.feil, /opphav/);
  x = await kall('/api/tofaktor', { steg: r.d.steg, svar: mob.lag(r.d.valg), navn: 'Mobil' }); assert.equal(x.status, 200, JSON.stringify(x.d)); assert.ok(x.d.token); assert.equal(x.d.reservekoder.length, 10);
  const koder = x.d.reservekoder; assert.ok(inn.lesToken(x.d.token)?.mfa);
  // Steget kan ikke brukes to ganger
  assert.equal((await kall('/api/tofaktor', { steg: r.d.steg, svar: mob.lag(r.d.valg) })).status, 401);
  // 3) Neste innlogging: passkey kreves
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); assert.equal(r.d.tofaktor, 'passkey'); assert.equal(r.d.valg.allowCredentials.length, 1);
  const annen = enhet('ec'); x = await kall('/api/tofaktor', { steg: r.d.steg, svar: annen.bruk(r.d.valg) }); assert.equal(x.status, 401, 'ukjent passkey');
  x = await kall('/api/tofaktor', { steg: r.d.steg, svar: mob.bruk(r.d.valg) }); assert.equal(x.status, 200); const okt = x.d.token; assert.ok(inn.lesToken(okt).mfa);
  // Gjentatt svar (samme teller) avvises
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); const gammel = mob.bruk(r.d.valg, { okTeller: false }); x = await kall('/api/tofaktor', { steg: r.d.steg, svar: gammel }); assert.equal(x.status, 401); assert.match(x.d.feil, /kopiert/);
  // Reservekode virker én gang
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); x = await kall('/api/tofaktor', { steg: r.d.steg, reservekode: koder[0].toUpperCase() }); assert.equal(x.status, 200); assert.equal(x.d.reservekoderIgjen, 9);
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); x = await kall('/api/tofaktor', { steg: r.d.steg, reservekode: koder[0] }); assert.equal(x.status, 401);
  // 4) Økt uten tofaktor for en administrator virker ikke (f.eks. gammel økt fra før 2.99.0)
  assert.equal(inn.lesToken(inn.lagToken('sjef@skog.no')), null); assert.ok(inn.lesToken(inn.lagToken('ola@skog.no')));
  // 5) Konto: legg til en passkey til (Ed25519), kan ikke fjerne den siste, nye reservekoder
  let k = await kall('/api/konto/tofaktor', { handling: 'status' }, { token: okt }); assert.equal(k.d.passkeys.length, 1); assert.equal(k.d.reservekoder, 9); assert.ok(k.d.kreves);
  assert.equal((await kall('/api/konto/tofaktor', { handling: 'fjern', id: k.d.passkeys[0].id }, { token: okt })).status, 400);
  const pc = enhet('ed'); const s = await kall('/api/konto/tofaktor', { handling: 'start' }, { token: okt });
  k = await kall('/api/konto/tofaktor', { handling: 'legg-til', steg: s.d.steg, svar: pc.lag(s.d.valg), navn: 'PC' }, { token: okt }); assert.equal(k.status, 200, JSON.stringify(k.d)); assert.equal(k.d.passkeys.length, 2);
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); x = await kall('/api/tofaktor', { steg: r.d.steg, svar: pc.bruk(r.d.valg) }); assert.equal(x.status, 200, 'Ed25519-passkey virker');
  k = await kall('/api/konto/tofaktor', { handling: 'fjern', id: k.d.passkeys[0].id }, { token: okt }); assert.equal(k.d.passkeys.length, 1);
  k = await kall('/api/konto/tofaktor', { handling: 'nye-koder' }, { token: okt }); assert.equal(k.d.reservekoderNye.length, 10); assert.equal(k.d.reservekoder, 10);
  // 6) Feil domene (GitHub Pages / ukjent vert): ingen passkey der
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }, { host: 'evil.example' }); assert.equal(r.status, 400); assert.equal(r.d.tofaktor, 'feil-domene');
  // 7) Innsyn uten hemmeligheter; nullstilling av en annen administrator
  const d = inn.mineData('sjef@skog.no'); assert.equal(d.konto.tofaktor.passkeys.length, 1); assert.ok(!JSON.stringify(d).includes('"pk"')); assert.ok(!JSON.stringify(d).includes(L.hent('sjef@skog.no').tofaktor.koder[0]));
  assert.equal(inn.nullstillTofaktor('adm2@skog.no', 'sjef@skog.no').status, 403, 'hovedadministrator kan ikke nullstilles av andre');
  assert.equal(inn.nullstillTofaktor('sjef@skog.no', 'sjef@skog.no').status, 400);
  r = await kall('/api/logginn', { bruker: 'adm2@skog.no', passord: 'hemmelig-2' }); const a2 = enhet('ec'); x = await kall('/api/tofaktor', { steg: r.d.steg, svar: a2.lag(r.d.valg) }); const okt2 = x.d.token; assert.ok(okt2);
  x = await kall('/api/admin/bruker', { handling: 'nullstill-tofaktor', bruker: 'adm2@skog.no' }, { token: okt }); assert.equal(x.status, 200);
  assert.equal(inn.lesToken(okt2), null, 'nullstilling logger ut'); assert.equal(L.hent('adm2@skog.no').tofaktorNullstilt.av, 'sjef@skog.no');
  r = await kall('/api/logginn', { bruker: 'adm2@skog.no', passord: 'hemmelig-2' }); assert.equal(r.d.tofaktor, 'oppsett');
  // 8) For mange feil gir sperre
  for (let i = 0; i < 10; i++) await kall('/api/tofaktor', { steg: 'x.y', reservekode: 'aaaa-aaaa' }, { ipa: '9.9.9.9' });
  r = await kall('/api/logginn', { bruker: 'sjef@skog.no', passord: 'hemmelig-1' }); for (let i = 0; i < 10; i++) await kall('/api/tofaktor', { steg: r.d.steg, reservekode: 'aaaa-aaaa' }, { ipa: '8.8.8.8' });
  assert.equal((await kall('/api/tofaktor', { steg: r.d.steg, reservekode: koder[1] }, { ipa: '8.8.8.8' })).status, 429);
  // 9) Uten tofaktorAdmin (lokalt/test): som før
  const inn2 = lagInnlogging({ registrering: true, admin: 'sjef@skog.no' }); inn2.lager.lagre({ ...L.hent('sjef@skog.no') }); assert.ok(inn2.lesToken(inn2.lagToken('sjef@skog.no')));
  // rpFor
  assert.equal(T.rpFor({ headers: { host: 'skogiq-production.up.railway.app' } }), 'skogiq-production.up.railway.app'); assert.equal(T.rpFor({ headers: { host: 'trond-web.github.io' } }), null);
});

test('Julestemning: bare 22.–25. desember 2026 (lokal dato), hilsen per dag, ?jul styrer, og på alle hovedsidene', async () => {
  const J = await import('../js/julestemning.js'); const fs = await import('node:fs');
  assert.equal(J.julestemningAktiv(new Date(2026, 11, 21, 23, 59)), false);
  assert.equal(J.julestemningAktiv(new Date(2026, 11, 22, 0, 0)), true);
  assert.equal(J.julestemningAktiv(new Date(2026, 11, 25, 23, 59)), true);
  assert.equal(J.julestemningAktiv(new Date(2026, 11, 26, 0, 0)), false, 'forsvinner av seg selv etter 1. juledag');
  assert.equal(J.julestemningAktiv(new Date(2027, 11, 24)), false, 'bare i år');
  assert.equal(J.julestemningAktiv(new Date(2026, 6, 1), '?jul=1'), true); assert.equal(J.julestemningAktiv(new Date(2026, 11, 24), '?jul=0'), false);
  assert.match(J.julehilsen(new Date(2026, 11, 22)).tekst, /^2 dager til julaften/);
  assert.match(J.julehilsen(new Date(2026, 11, 23)).tekst, /I morgen er det julaften/);
  assert.match(J.julehilsen(new Date(2026, 11, 24)).tekst, /Det er julaften/);
  assert.match(J.julehilsen(new Date(2026, 11, 25)).tekst, /første juledag/);
  for (const f of ['index.html', 'logginn.html', 'admin.html', 'felt.html', 'entreprenor.html']) assert.ok(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes('js/julestemning.js'), f);
  const kilde = fs.readFileSync(new URL('../js/julestemning.js', import.meta.url), 'utf8');
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(kilde), 'ingen nettverkskall'); assert.ok(/prefers-reduced-motion/.test(kilde));
});

test('Nyttårspynt: fra 29.12.2026 til 1.1.2027 kl. 23 norsk tid, nedtelling til midnatt, ?nyttaar styrer, og på alle hovedsidene', async () => {
  const N = await import('../js/nyttaar.js'); const fs = await import('node:fs');
  const t = (iso) => new Date(iso);
  assert.equal(N.nyttaarAktiv(t('2026-12-28T23:59:00+01:00')), false);
  assert.equal(N.nyttaarAktiv(t('2026-12-29T00:00:00+01:00')), true);
  assert.equal(N.nyttaarAktiv(t('2027-01-01T22:59:00+01:00')), true);
  assert.equal(N.nyttaarAktiv(t('2027-01-01T23:00:00+01:00')), false, 'forsvinner kl. 23 første nyttårsdag');
  assert.equal(N.nyttaarAktiv(t('2027-12-31T20:00:00+01:00')), false, 'bare i år');
  assert.equal(N.nyttaarAktiv(t('2026-07-01T12:00:00+02:00'), '?nyttaar=1'), true); assert.equal(N.nyttaarAktiv(t('2026-12-31T12:00:00+01:00'), '?nyttaar=0'), false);
  assert.match(N.nyttaarshilsen(t('2026-12-29T10:00:00+01:00')).tekst, /^2 dager til nyttårsaften/);
  assert.match(N.nyttaarshilsen(t('2026-12-30T10:00:00+01:00')).tekst, /^I morgen er det nyttårsaften/);
  const aften = N.nyttaarshilsen(t('2026-12-31T21:30:00+01:00')); assert.match(aften.tekst, /Det er nyttårsaften/); assert.equal(N.formaterNedtelling(aften.nedtelling), '02:30:00');
  assert.match(N.nyttaarshilsen(t('2027-01-01T00:10:00+01:00')).tittel, /Godt nytt år!/);
  assert.match(N.nyttaarshilsen(t('2027-01-01T12:00:00+01:00')).tekst, /Første dag i 2027/);
  for (const f of ['index.html', 'logginn.html', 'admin.html', 'felt.html', 'entreprenor.html']) assert.ok(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes('js/nyttaar.js'), f);
  const kilde = fs.readFileSync(new URL('../js/nyttaar.js', import.meta.url), 'utf8');
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(kilde), 'ingen nettverkskall'); assert.ok(/prefers-reduced-motion/.test(kilde));
  assert.ok(/js\\\/nyttaar\\\.js/.test(fs.readFileSync(new URL('../auth.js', import.meta.url), 'utf8')), 'åpen for innloggingssiden');
});

test('Kommune-varmekart: hogst og tynning fordeles som m³/km² og summen bevares', async () => {
  const V = await import('../js/kommune-varmekart.js');
  const hogst = [{ senter: [11.0, 60.1], volumDaa: 30, areal: 20 }, { senter: [11.2, 60.2], volumDaa: 20, areal: 10 }];
  const tynning = [{ senter: [11.1, 60.15], uttakM3: 100 }, { senter: [11.1, 60.15], volumDaa: 20, areal: 10 }];
  const vk = V.lagVarmekart([10.9, 60.0, 11.3, 60.3], { hogst, tynning });
  assert.ok(vk.nx <= 220 && vk.ny <= 220 && vk.radiusM >= 800);
  const km2 = (vk.celleM ** 2) / 1e6; const sum = (g) => g.reduce((s, x) => s + x * km2, 0);
  assert.ok(Math.abs(sum(vk.hogst) - 800) < 0.5, `hogst ${sum(vk.hogst)}`);
  assert.ok(Math.abs(sum(vk.tynning) - 150) < 0.5, 'tynning: uttakM3, ellers 25 % av volumet');
  assert.equal(vk.totalHogst, 800); assert.equal(vk.totalTynning, 150);
  const her = V.verdiI(vk, [11.0, 60.1]); assert.ok(her.hogst > 0 && her.tynning === 0);
  assert.equal(V.verdiI(vk, [12, 61]), null);
  const begge = V.verdier(vk, 'begge'); assert.ok(Math.abs(sum(begge) - 950) < 1);
  assert.ok(V.skalaMaks(begge) > 0 && V.skalaMaks(new Float32Array(4)) === 0);
  assert.equal(V.fargeFor(0)[3], 0); assert.ok(V.fargeFor(1)[3] >= 0.75);
});

test('Delekort: inspirerende kort fra planen, runde tall, ingen gnr/bnr, og skogkarakter bare fra C', async () => {
  const D = await import('../js/delekort.js'); const { lagDemo } = await import('../js/demo.js'); const fs = await import('node:fs');
  const S = lagDemo(2026); S.eiendom = { ...(S.eiendom || {}), navn: 'Testgården', gnrbnr: '12/34' };
  const k = D.lagDelekort(S, { iAar: 2026 });
  assert.deepEqual(k.map((x) => x.id), ['tilvekst', 'co2', 'tall']);
  for (const x of k) {
    const alt = JSON.stringify(x) + D.innleggTekst(x);
    assert.ok(!/12\/34|Testgården|gnr/.test(alt), `${x.id} røper eiendommen`);
    assert.ok(x.tall && x.enhet && x.tekst && x.innlegg);
  }
  assert.equal(D.rundt(1234), 1200); assert.equal(D.rundt(56789), 57000); assert.equal(D.rundt(87), 87);
  const sk = (total, karakter) => D.lagDelekort(S, { iAar: 2026, skogkarakter: { total, karakter, navn: 'X' } }).some((x) => x.id === 'skogkarakter');
  assert.equal(sk(63, 'C'), true); assert.equal(sk(50, 'D'), false, 'en svak karakter er ikke noe man deler');
  // Årets innsats: utført planting i år gir anslag på nye trær
  const S2 = lagDemo(2026); S2.bestand[0].tiltak = [{ type: 'planting', status: 'utfort', utfortDato: '2026-05-10', areal: 10 }];
  const inns = D.lagDelekort(S2, { iAar: 2026 }).find((x) => x.id === 'innsats');
  assert.ok(inns && /^ca\. 2\s000$/.test(inns.tall) && /plantet 10 daa/.test(inns.tekst), JSON.stringify(inns));
  assert.match(D.innleggTekst(k[0], { lenke: 'eksempel.no' }), /Laget med SkogIQ\.ai – eksempel\.no\n\n#skogbruk/);
  assert.ok(!/#/.test(D.innleggTekst(k[0], { emneknagger: false })));
  assert.deepEqual(D.lagDelekort({ bestand: [] }), []);
  const ui = fs.readFileSync(new URL('../js/delekort-ui.js', import.meta.url), 'utf8');
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(ui), 'ingen nettverkskall: bildet lages på enheten');
});

test('EUDR 2.102.1: tømmerdato 30.12.2026, årlig mengde bare fra år med hogst, salg på rot og skadehogst', async () => {
  const E = await import('../js/eudr.js'); const { lagDemo } = await import('../js/demo.js');
  assert.equal(E.STATUS.euFra.tommer, '2026-12-30'); assert.match(E.STATUS.tekst, /tømmerforordningen/);
  assert.ok(E.ROLLER.rotsalg && /C-370\/23/.test(E.ROLLER.rotsalg.tekst));
  assert.match(E.SJEKKLISTE.find((x) => x.id === 'forringelse').tekst, /storm, brann eller insektangrep/);
  const S = lagDemo(2026); const k = E.aarligKvantum(S, 2026);
  assert.match(k.kilde, /årene med hogst|tilvekst/);
  // Snittet over år med hogst er minst like stort som snittet over alle ti år
  const { framskriv, STANDARD_INNSTILLINGER } = await import('../js/model.js');
  const b = S.bestand.filter((x) => (x.treslag || 'G') === 'G'); const { aarRader } = framskriv(b, 10, { ...STANDARD_INNSTILLINGER, ...(S.innstillinger || {}) }, { startAar: 2026 });
  const alle = aarRader.reduce((s, r) => s + r.avvirkning, 0) / aarRader.length;
  const gran = k.rader.find((r) => r.treslag === 'G'); if (gran && alle > 0.5) assert.ok(gran.m3 >= Math.round(alle), `${gran.m3} < ${alle}`);
});

test('Sikkerhet 2.103.0: utlogging tilbakekaller økten, «alle enheter», CSP, og three.js/pdf.js/SDK fra egen server', async () => {
  const { lagInnlogging } = await import('../auth.js'); const fs = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path'); const crypto = await import('node:crypto');
  const tid = Date.UTC(2026, 11, 26, 10); const mappe = fs.mkdtempSync(join(tmpdir(), 'skogiq-')); const fil = join(mappe, 'brukere.json');
  const inn = lagInnlogging({ registrering: true, fil, bruker: 'trond', passord: 'skog-og-mark', naa: () => tid });
  assert.ok(inn.registrer('1', { bruker: 'kari@example.no', passord: 'skogen-2026', navn: 'Kari', vilkar: PV_VILKAR.versjon, roller: ['skogeier'] }).ok);
  const a = inn.lagToken('kari@example.no'); const b = inn.lagToken('kari@example.no');
  const oa = inn.lesToken(a); assert.ok(oa && oa.n && inn.lesToken(b));
  assert.equal(inn.tilbakekall(oa), true);
  assert.equal(inn.lesToken(a), null, 'utlogget token virker ikke lenger');
  assert.ok(inn.lesToken(b), 'andre økter (andre enheter) virker fortsatt');
  assert.equal(inn.lager.hent('kari@example.no').utlogget.length, 1);
  assert.equal(inn.tilbakekall(inn.lesToken(b), { overalt: true }), true);
  assert.equal(inn.lesToken(b), null, 'logg ut på alle enheter'); assert.deepEqual(inn.lager.hent('kari@example.no').utlogget, []);
  assert.ok(inn.lesToken(inn.lagToken('kari@example.no')), 'ny innlogging virker');
  fs.rmSync(mappe, { recursive: true, force: true });
  // Serveren sender CSP og COOP
  const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const csp = server.match(/'Content-Security-Policy': "([^"]+)"/)?.[1] || '';
  for (const d of ["object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'", "form-action 'self'", "script-src 'self'"]) assert.ok(csp.includes(d), d);
  assert.ok(!/jsdelivr|\*/.test(csp));
  // Ingen kode lastes fra jsDelivr; bibliotekene i js/vendor stemmer med sjekksummene i KILDER.md
  const filer = fs.readdirSync(new URL('../js/', import.meta.url)).filter((f) => f.endsWith('.js'));
  for (const f of filer) assert.ok(!fs.readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8').includes('cdn.jsdelivr.net'), `${f} bruker jsDelivr`);
  const kilder = fs.readFileSync(new URL('../js/vendor/KILDER.md', import.meta.url), 'utf8');
  for (const v of ['three-0.187.0/three.module.js', 'three-0.187.0/three.core.js', 'pdfjs-4.10.38/pdf.min.mjs', 'pdfjs-4.10.38/pdf.worker.min.mjs', 'anthropic-sdk-1.17.0.mjs']) {
    const h = crypto.createHash('sha256').update(fs.readFileSync(new URL(`../js/vendor/${v}`, import.meta.url))).digest('hex');
    assert.ok(kilder.includes(h), `sjekksum for ${v} mangler i KILDER.md`);
  }
  assert.ok(!/\bimport\(['"]https?:/.test(fs.readFileSync(new URL('../js/vendor/anthropic-sdk-1.17.0.mjs', import.meta.url), 'utf8')), 'SDK-et henter ingen moduler utenfra');
});

test('Sikkerhet 2.103.1: CSP uten unsafe-inline – ingen innebygde skript, onclick-attributter eller utskriftsskript', async () => {
  const fs = await import('node:fs'); const path = await import('node:path');
  const rot = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const server = fs.readFileSync(path.join(rot, 'server.js'), 'utf8');
  const csp = server.match(/'Content-Security-Policy': "([^"]+)"/)?.[1] || '';
  assert.ok(!csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'), csp);
  assert.ok(!server.includes('Cross-Origin-Opener-Policy'), 'COOP ville kutte koblingen tilbake fra ArcGIS-innloggingen');
  const html = [...fs.readdirSync(rot).filter((f) => f.endsWith('.html')), 'kulturminner-terreng/index.html'];
  for (const f of html) {
    const s = fs.readFileSync(path.join(rot, f), 'utf8');
    for (const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) assert.ok(/\bsrc=/.test(m[1]) && !m[2].trim(), `${f}: innebygd skript`);
    assert.ok(!/\son[a-z]+\s*=\s*["']/i.test(s), `${f}: on*-attributt`);
  }
  for (const f of fs.readdirSync(path.join(rot, 'js')).filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(rot, 'js', f), 'utf8');
    assert.ok(!/<script>[^<-]/.test(s), `${f}: innebygd skript i HTML-mal`);
    assert.ok(!/\son(click|load|error|change|input|submit)\s*=\s*["\\]/.test(s), `${f}: on*-attributt i HTML-mal`);
  }
  // Utskriftsvinduer: knappen og utskriften styres fra SkogIQ-vinduet
  const { aktiverUtskrift } = await import('../js/utskrift.js');
  let lytter = null; let skrevet = 0; let fokus = 0;
  const w = { closed: false, focus: () => { fokus++; }, print: () => { skrevet++; }, document: { addEventListener: (t, f) => { if (t === 'click') lytter = f; } } };
  aktiverUtskrift(w);
  lytter({ target: { closest: (sel) => (sel === '[data-skriv-ut]' ? {} : null) }, preventDefault() {} });
  assert.equal(skrevet, 1); assert.equal(fokus, 1);
  lytter({ target: { closest: () => null }, preventDefault() {} }); assert.equal(skrevet, 1);
  aktiverUtskrift(null); aktiverUtskrift({ closed: true });
});

test('Rødlistede artsfunn hentes automatisk: ved ny/åpnet plan, daglig, ved ny grense, og nye arter merkes', async () => {
  const AF = await import('../js/artsfilter.js');
  const g = { type: 'Polygon', coordinates: [[[11, 60], [11.01, 60], [11.01, 60.01], [11, 60.01], [11, 60]]] };
  const g2 = { type: 'Polygon', coordinates: [[[11, 60], [11.02, 60], [11.02, 60.01], [11, 60.01], [11, 60]]] };
  const naa = new Date('2026-12-26T10:00:00Z');
  assert.equal(AF.trengerOppdatering(null, g, naa), 'mangler');
  assert.equal(AF.trengerOppdatering({ hentet: '2026-12-26T01:00:00Z' }, null, naa), null, 'uten kart hentes ingenting');
  assert.equal(AF.trengerOppdatering({ hentet: '2026-12-26T01:00:00Z', nokkel: AF.nokkel(g) }, g, naa), null, 'fersk');
  assert.equal(AF.trengerOppdatering({ hentet: '2026-12-24T01:00:00Z', nokkel: AF.nokkel(g) }, g, naa), 'gammel');
  assert.equal(AF.trengerOppdatering({ hentet: '2026-12-26T01:00:00Z', nokkel: AF.nokkel(g) }, g2, naa), 'ny-grense');
  assert.equal(AF.trengerOppdatering({ hentet: '2026-12-26T01:00:00Z' }, g, naa), null, 'eldre data uten nøkkel godtas til de er gamle');
  const funn = (ider) => ider.map((id) => ({ id: `f${id}`, sciId: id, navn: `art ${id}`, status: 'VU', lat: 60, lon: 11 }));
  const forste = AF.slaSammen(null, { hentet: naa.toISOString(), funn: funn([1, 2]), arter: { 1: { navn: 'Huldrestry', kategori: 'VU' } } }, g, naa);
  assert.deepEqual(forste.nyeNaa, [], 'første henting gir ingen «nye»'); assert.equal(forste.data.nokkel, AF.nokkel(g));
  const andre = AF.slaSammen(forste.data, { hentet: naa.toISOString(), funn: funn([1, 2, 3, 3]), arter: { 3: { navn: 'Gubbeskjegg', kategori: 'NT' } } }, g, naa);
  assert.deepEqual(andre.nyeNaa.map((a) => [a.sciId, a.navn, a.kategori, a.fra]), [[3, 'Gubbeskjegg', 'NT', '2026-12-26']]);
  const senere = new Date('2027-01-10T10:00:00Z');
  const tredje = AF.slaSammen(andre.data, { hentet: senere.toISOString(), funn: funn([1, 2, 3]), arter: {} }, g, senere);
  assert.deepEqual(tredje.nyeNaa, []); assert.equal(tredje.data.nye.length, 1, 'beholdes i 30 dager');
  const etter = new Date('2027-02-01T10:00:00Z');
  assert.equal(AF.slaSammen(tredje.data, { hentet: etter.toISOString(), funn: funn([1, 2, 3]), arter: {} }, g, etter).data.nye.length, 0, 'utløper etter 30 dager');
  assert.deepEqual(AF.slaSammen(andre.data, { hentet: naa.toISOString(), funn: funn([1, 2, 3, 4]), arter: {} }, g2, naa).nyeNaa, [], 'ny grense gir ikke falske «nye»');
  assert.deepEqual(AF.slaSammen(andre.data, { hentet: naa.toISOString(), funn: [], arter: {}, avslatt: true }, g, naa).nyeNaa, []);
});
