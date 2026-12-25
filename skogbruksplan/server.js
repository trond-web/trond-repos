// Enkel statisk server for SkogIQ.ai (Railway m.fl.). Ingen avhengigheter – kun Node sitt standardbibliotek.
// Kjør: PORT=8080 node server.js
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createGzip } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lagRelay, kontrollerApi } from './kontroller-relay.js';
import { lagPlanRelay, planApi } from './plan-relay.js';
import { lagJdRelay, jdApi, JD_SANDKASSE } from './jd-relay.js';
import { lagInnlogging, innloggingApi, krevInnlogging, corsFor, lagEpostSender, nodLenkeForAdmin, nodeSikker, NODE_MIN } from './auth.js';
import { STANDARD_DOMENER } from './tofaktor.js';
import { lagTilbudRelay, tilbudApi, erMottakerKall } from './tilbud-relay.js';
import { rensSvar as rensTommerSvar, sjekkSvar as sjekkTommerSvar } from './js/tommer-felles.js';
import { lagSkyLager, skyApi } from './sky-lager.js';
import { lagNettverk, nettverkApi } from './nettverk.js';
import { lagFeltoppdrag, feltoppdragApi } from './feltoppdrag.js';
import { lagApiNokler } from './api-nokler.js';
import { apiV1, apiNoklerAdmin } from './api-v1.js';
import { lagBackup, lagS3, backupApi } from './backup.js';
import { lagTilbakemelding, tilbakemeldingApi } from './tilbakemelding.js';
import { lagHogstsok, hogstsokApi } from './hogstsok.js';
import { lagProduksjonsplan, produksjonsplanApi, ROLLER as PRODUKSJON_ROLLER } from './produksjonsplan.js';
import { lagProfilbilder, profilbildeApi } from './profilbilde.js';
import { lagSkadevarsel, skadevarselApi } from './skadevarsel.js';
import { lagTommerpriser, tommerpriserApi } from './tommerpriser.js';
import { lagTrehoyde, trehoydeApi, lagBegrensning } from './trehoyde.js';
import { lagSentinel2, sentinel2Api } from './sentinel2.js';
import { lagKulturminneProxy, kulturminneApi } from './kulturminne-proxy.js';
import { lagMiljoOvervaking, miljoApi } from './miljo-overvaking.js';

const ROT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;

const TYPER = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.geojson': 'application/geo+json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.sos': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream', // skogskadeatlaset EFDA (data/efda, pakket med gzip)
};
// Mapper og filer som ikke skal publiseres.
const SKJULT = /^\/(tests|verktoy|node_modules)(\/|$)|^\/(server\.js|kontroller-relay\.js|plan-relay\.js|jd-relay\.js|auth\.js|tofaktor\.js|tilbud-relay\.js|sky-lager\.js|nettverk\.js|feltoppdrag\.js|skadevarsel\.js|api-v1\.js|api-nokler\.js|api-dok\.js|backup\.js|tilbakemelding\.js|produksjonsplan\.js|tommerpriser\.js|trehoyde\.js|sentinel2\.js|profilbilde\.js|miljo-overvaking\.js|miljo-ekstern-proxy\.js|kulturminne-proxy\.js|klient-ip\.js|hogstsok\.js|package(-lock)?\.json|railway\.json)$|\/\./;
const KOMPRIMER = /^(text\/|application\/(json|geo\+json|manifest\+json)|image\/svg)/;

const SIKKERHET = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'geolocation=(self), camera=(self)',
  // Nettleseren skal bare bruke https mot SkogIQ i ett år fremover (localhost over http ignorerer dette).
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  // Skript bare fra SkogIQ selv og unpkg (Leaflet, Turf, QR og polygon-clipping, alle med SRI); three.js, pdf.js og
  // Anthropic-SDK-et ligger i js/vendor. Ingen plugins, ingen fremmed <base>, ingen innramming fra andre sider og ingen
  // skjemaer som sendes til andre nettsteder. 'unsafe-inline' trengs fordi sidene har innebygde skript (utskriftsvinduer o.l.).
  'Content-Security-Policy': "script-src 'self' 'unsafe-inline' https://unpkg.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'",
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

// Mellomledd til NVE GridTimeSeries (seNorge: teledyp, snø, vannmetning, nedbør). NVE tillater ikke kall direkte fra
// nettleseren (CORS). Bare GridTimeSeries-punktkall med kjente temaer slippes gjennom, og svarene bufres i 30 minutter.
const NVE_STI = /^\/api\/nve\/GridTimeSeries\/(\d{5,7})\/(\d{6,7})\/(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})\/(gwb_frd|sd|gwb_sssrel|gwb_sssdev|rr|tm|swe|qsw)\.json$/;
const nveBuffer = new Map();
// Nettleseren på GitHub Pages (og lokalt) får lese svarene (CORS), f.eks. snødybde til været i den virtuelle skogen.
const NVE_OPPHAV = /^(https:\/\/(skogiq-production\.up\.railway\.app|trond-web\.github\.io)|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
async function nve(sti, res, req) {
  const o = req?.headers?.origin; const cors = o && NVE_OPPHAV.test(o) ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {};
  const m = sti.match(NVE_STI);
  if (!m) return svar(res, 400, 'Ugyldig NVE-forespørsel');
  const naa = Date.now(); const lagret = nveBuffer.get(sti);
  if (lagret && naa - lagret.tid < 30 * 60 * 1000) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'max-age=900', 'X-Buffer': 'treff', ...cors, ...SIKKERHET }); return res.end(lagret.body); }
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
    const r = await fetch(`https://gts.nve.no/api/GridTimeSeries/${m[1]}/${m[2]}/${m[3]}/${m[4]}/${m[5]}.json`, { signal: ctrl.signal, headers: { 'User-Agent': 'SkogIQ.ai (skogiq-production.up.railway.app)' } });
    clearTimeout(t);
    const body = await r.text();
    if (!r.ok) return svar(res, 502, `NVE svarte ${r.status}`);
    if (nveBuffer.size > 5000) nveBuffer.delete(nveBuffer.keys().next().value);
    nveBuffer.set(sti, { tid: naa, body });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'max-age=900', ...cors, ...SIKKERHET });
    res.end(body);
  } catch (e) { svar(res, 504, `NVE svarte ikke: ${e.message}`); }
}

// Overføring av droneoppdrag til fjernkontrollen (se kontroller-relay.js).
// Datamappen (Railway-volumet): mappen til BRUKER_FIL. Alle mellomlagre lagres der, så de overlever omstart og utrulling
// og blir med i sikkerhetskopien (backup.js). Egen *_FIL-variabel overstyrer.
const DATA = process.env.BRUKER_FIL ? path.dirname(process.env.BRUKER_FIL) : null;
const iData = (navn) => (DATA ? path.join(DATA, navn) : null);
const relay = lagRelay({ fil: process.env.KONTROLLER_FIL || iData('kontroller.json') });
// Overføring og synkronisering av planer mellom PC og mobil (se plan-relay.js).
const planRelay = lagPlanRelay({ fil: process.env.PLAN_FIL || iData('plan-synk.json') });
// Tilbudsforespørsler til utførere (tilbud-relay.js). Mottakerne svarer via lenke uten innlogging.
const tilbudRelay = lagTilbudRelay({ fil: process.env.TILBUD_FIL || iData('tilbud.json') });
const datoNo = (d) => String(d || '').split('-').reverse().join('.');
const krNo = (v) => `${Math.round(Number(v)).toLocaleString('nb-NO')} kr`;
// Svar og «Ikke aktuelt» fra en innkjøper/entreprenør i nettverket: beskjed til skogeieren i chatten (fra mottakeren).
function tilbudSvarVarsel(v) {
  const kid = nettverk?.koblingMellom(v.fra, v.til); if (!kid) return;
  const pris = v.pris != null ? krNo(v.pris) : v.enhetspris != null ? `${Number(v.enhetspris).toLocaleString('nb-NO')} kr per ${v.enhet || 'enhet'}` : '';
  const tekst = v.type === 'avslag' ? `🙅 ${v.firma} kan ikke ta oppdraget «${v.tittel}»${v.grunn ? `: «${v.grunn}»` : '.'}`
    : `${v.type === 'endret' ? '✏️ Endret tilbud' : '✅ Nytt tilbud'} fra ${v.firma} på «${v.tittel}»${pris ? `: ${pris} eks. mva` : ''}. Sammenlign under Tiltak › Oppdrag.`;
  nettverk.send(v.fra, kid, tekst);
}
// Påminnelse to dager før svarfristen til nettverksmottakere som ikke har svart (sjekkes hver time).
function tilbudPaminnelser() {
  if (!nettverk) return;
  for (const p of tilbudRelay.paminnelser()) { const kid = nettverk.koblingMellom(p.fra, p.til); if (kid) nettverk.send(p.fra, kid, `⏰ Påminnelse (automatisk): svarfristen for «${p.tittel}»${p.sted ? ` (${p.sted})` : ''} er ${datoNo(p.svarfrist)}. Gi tilbud eller trykk «Ikke aktuelt» under Nettverk › Tilbudsforespørsler.`); }
}
setTimeout(tilbudPaminnelser, 60000).unref(); setInterval(tilbudPaminnelser, 3600000).unref();
// Deling med tømmerkjøpere (js/tommerkjoper.js). Lagres ved siden av BRUKER_FIL (Railway-volumet) når TOMMER_FIL ikke er satt.
const tommerRelay = lagTilbudRelay({ fil: process.env.TOMMER_FIL || (process.env.BRUKER_FIL ? path.join(path.dirname(process.env.BRUKER_FIL), 'tommer.json') : null), rens: rensTommerSvar, sjekk: sjekkTommerSvar });
// Innlogging (auth.js): brukernavn og passord settes som miljøvariabler på serveren, aldri i koden.
// Med APP_REGISTRERING=1 registrerer brukerne seg selv; brukere og bruksstatistikk lagres i BRUKER_FIL (Railway-volum).
// Skylagring av planene per bruker (sky-lager.js). SKY_MAPPE, eller mappen «sky» ved siden av BRUKER_FIL (Railway-volumet).
const SKY_MAPPE = process.env.SKY_MAPPE || (process.env.BRUKER_FIL ? path.join(path.dirname(process.env.BRUKER_FIL), 'sky') : null);
const sky = lagSkyLager({ mappe: SKY_MAPPE });
// API-nøkler for integrasjons-API-et (/api/v1, api-v1.js) – opprettes av administrator, én bruker per nøkkel.
const apiNokler = lagApiNokler({ fil: process.env.API_NOKKEL_FIL || iData('api-nokler.json') });
if (!sky.permanent) console.warn('SKY_MAPPE er ikke satt – planene i skyen forsvinner når serveren startes på nytt.');
const innlogging = lagInnlogging({
  bruker: process.env.APP_BRUKER || '', passord: process.env.APP_PASSORD || '', hemmelighet: process.env.APP_HEMMELIGHET || '',
  // Tofaktor med passkey for administratorer. ADMIN_TOFAKTOR=av slår det av i en nødsituasjon (bare eieren av serveren kan).
  // APP_DOMENE: eget domene som passkeys også kan knyttes til (f.eks. app.skogiq.ai).
  tofaktorAdmin: process.env.ADMIN_TOFAKTOR !== 'av', domener: [...STANDARD_DOMENER, ...String(process.env.APP_DOMENE || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)],
  registrering: process.env.APP_REGISTRERING === '1', fil: process.env.BRUKER_FIL || null, admin: process.env.APP_ADMIN || '', kode: process.env.APP_REGISTRERINGSKODE || '',
  sendEpost: lagEpostSender({ nokkel: process.env.EPOST_NOKKEL || '', fra: process.env.EPOST_FRA || '' }),
  ekstraBruker: (u) => ({ sky: sky.bruk(u) }), vedSlett: (u, b) => { sky.slettBruker(u); feltoppdrag?.slettBruker(u); apiNokler.slettForBruker(u); nettverk?.slettBruker(u); tilbakemelding?.slettBruker(u); produksjonsplan?.slettBruker(u); tommerpriser?.slettBruker(u); miljo?.slettBruker(u); hogstsok?.slettBruker(u); if (b?.profil?.bilde) profilbilder.slett(b.profil.bilde); },
  // «Slett alle mine data» (kontoen beholdes): planer i skyen med papirkurv og historikk, oppdrag, produksjonsplan og tømmerprisbidrag.
  vedTom: (u) => { sky.tom(u); feltoppdrag?.slettBruker(u); produksjonsplan?.slettBruker(u); tommerpriser?.slettBruker(u); },
  // Innsyn/dataportabilitet: planlisten i skyen (planene eksporteres fra appen) og nettverket med chat.
  eksport: (u) => ({ apiNokler: apiNokler.forBruker(u), miljofilter: miljo?.eksport(u) || null, skylagring: { ...sky.bruk(u), planer: [...sky.liste(u), ...sky.liste(u, { slettede: true })] }, nettverk: nettverk?.eksport(u) || null, feltoppdrag: feltoppdrag?.eksport(u) || [], tilbakemeldinger: tilbakemelding?.eksport(u) || [], produksjonsplan: produksjonsplan?.eksport(u) || null, tommerpriser: tommerpriser?.eksport(u) || null, hogstsok: hogstsok?.eksport(u) || [], profilbilde: (() => { const id = innlogging.lager?.hent(u)?.profil?.bilde; return id ? profilbilder.dataUrl(id) : null; })() }),
});
// Låst ute som administrator? Sett ADMIN_TILBAKESTILL=<e-post/brukernavn> på Railway. Ved oppstart skrives en lenke for
// nytt passord (24 timer, én gang) i loggen. Fjern variabelen etterpå – hver omstart lager en ny lenke.
if (process.env.ADMIN_TOFAKTOR === 'av') console.warn('ADMIN_TOFAKTOR=av: administratorer logger inn uten passkey. Fjern variabelen så snart som mulig.');
if (process.env.ADMIN_TILBAKESTILL) {
  const base = process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${PORT}`;
  const r = nodLenkeForAdmin(innlogging, process.env.ADMIN_TILBAKESTILL, base);
  console.log(r.feil ? `ADMIN_TILBAKESTILL: ${r.feil}` : `ADMIN_TILBAKESTILL: lenke for nytt passord til ${r.bruker} (gjelder 24 timer, kan brukes én gang):\n${r.lenke}\nLenken nullstiller også tofaktor, så du setter opp ny passkey etterpå. Fjern ADMIN_TILBAKESTILL i Railway når passordet er byttet.`);
}
// Uten innlogging (lokal utvikling) brukes én lokal bruker med profil i minnet.
const lokalProfil = { navn: 'Lokal bruker', epost: '' };
const skyOppsett = {
  bruker: (req) => (innlogging.aktiv ? innlogging.fraForesporsel(req)?.u || null : 'lokal'),
  profil: innlogging.registrering ? { hent: (u) => innlogging.hentProfil(u), lagre: (u, d) => innlogging.lagreProfil(u, d) } : { hent: () => lokalProfil, lagre: (u, d) => { Object.assign(lokalProfil, d); return { ok: true, profil: lokalProfil }; } },
  cors: corsFor,
};
// Nettverk mellom skogeiere, innkjøpere og entreprenører med chat (nettverk.js). Krever registrering av brukere.
const nettverk = innlogging.registrering ? lagNettverk({ skogKommuner: (u) => sky.liste(u).map((p) => ({ nr: p.meta?.kommunenr || '', navn: p.meta?.kommune || '' })), fil: process.env.NETTVERK_FIL || (process.env.BRUKER_FIL ? path.join(path.dirname(process.env.BRUKER_FIL), 'nettverk.json') : null), brukere: { hent: (u) => innlogging.lager.hent(u), alle: () => innlogging.lager.alle() } }) : null;
// Feltoppdrag til entreprenører (feltoppdrag.js): skogeieren sender oppdrag med planen til en entreprenør i nettverket,
// entreprenøren rapporterer fra SkogIQ Entreprenør. Beskjeder går i chatten deres.
const feltoppdrag = innlogging.registrering ? lagFeltoppdrag({
  fil: process.env.FELTOPPDRAG_FIL || iData('feltoppdrag.json'),
  koblet: (a, b) => !!nettverk?.koblingMellom(a, b),
  erEntreprenor: (u) => (innlogging.lager.hent(u)?.profil?.roller || []).includes('entreprenor'),
  varsle: (fra, til, hva, d) => {
    const kid = nettverk?.koblingMellom(fra, til); if (!kid) return;
    const t = { ny: `🚜 Nytt oppdrag i SkogIQ Entreprenør: ${d.nr} ${d.tittel} (${d.eiendom}). Åpne entreprenor.html for å gjennomføre det.`, oppdatert: `🔄 Oppdraget ${d.nr} er oppdatert av skogeieren – åpne det på nytt i SkogIQ Entreprenør.`, ferdigmeldt: `✅ Oppdraget ${d.nr} ${d.tittel} er ferdigmeldt med signatur. Se rapporten under oppdraget › Utfører.`, trukket: `↩️ Oppdraget ${d.nr} er trukket tilbake av skogeieren.`, gjenapnet: `🔁 Oppdraget ${d.nr} er åpnet igjen av skogeieren – se merknadene og ferdigmeld på nytt.` }[hva];
    if (t) nettverk.send(fra, kid, t);
  },
}) : null;
// Skadevarsel for skog de neste 5 døgnene for alle kommuner (skadevarsel.js): skogprofil fra SR16 og vær fra met.no,
// oppdatert hver 3. time i bakgrunnen. Ingen personopplysninger. SKADEVARSEL=0 slår det av (f.eks. lokalt).
const skadevarsel = process.env.SKADEVARSEL === '0' ? null : lagSkadevarsel({ fil: iData('skadevarsel.json') });
// Profilbilder (profilbilde.js) i <datamappe>/profilbilder; id-en ligger i profilen.
const profilbilder = lagProfilbilder({ mappe: iData('profilbilder') });
// Tilbakemeldinger og forbedringsforslag (tilbakemelding.js), på volumet.
const tilbakemelding = innlogging.registrering ? lagTilbakemelding({ fil: process.env.TILBAKEMELDING_FIL || iData('tilbakemeldinger.json') }) : null;
// Logg over søk etter eiendommer med hogstkvantum (hogstsok.js), på volumet. Bare hvem, når, kommune, grense og antall treff.
const hogstsok = innlogging.registrering ? lagHogstsok({ fil: process.env.HOGSTSOK_FIL || iData('hogstsok.json') }) : null;
// Produksjonsplanen for tømmer (produksjonsplan.js, produksjon.html) for innkjøpere og entreprenører, på volumet.
const produksjonsplan = innlogging.registrering ? lagProduksjonsplan({ fil: process.env.PRODUKSJON_FIL || iData('produksjonsplaner.json') }) : null;
// Felles læring om tømmerpriser (tommerpriser.js): bare med samtykke, bare sammenstilt statistikk ut, på volumet.
// Statistikken vises først når TOMMERPRISER_PUBLISER=1 (etter juridisk vurdering av konkurranseretten); til da samles bare bidrag inn.
const tommerpriser = lagTommerpriser({ fil: process.env.TOMMERPRISER_FIL || iData('tommerpriser.json'), publiser: process.env.TOMMERPRISER_PUBLISER === '1' });
// Trehøyde fra satellitt (trehoyde.js): Meta/WRI sitt trehøydekart på AWS Open Data, lest bit for bit og levert som kartfliser.
// Åpent (kartfliser lastes som bilder uten innlogging), bare Norge og med grense per IP. TREHOYDE=0 slår det av.
const trehoyde = process.env.TREHOYDE === '0' ? null : lagTrehoyde();
const trehoydeGrense = lagBegrensning();
// Nyeste satellittbilder (sentinel2.js): Sentinel-2-scener fra AWS Open Data, skyfri sammenstilling per sommer.
const sentinel2 = process.env.SENTINEL2 === '0' ? null : lagSentinel2();
const sentinel2Grense = lagBegrensning({ perMinutt: 600 });
// Kulturminner fra Riksantikvaren til kartbilde og PDF (kulturminne-proxy.js): kart.ra.no tillater ikke CORS. KULTURMINNER=0 slår det av.
const kulturminner = process.env.KULTURMINNER === '0' ? null : lagKulturminneProxy();
const kulturminneGrense = lagBegrensning({ perMinutt: 300 });
// Overvåking av miljødatakildene og miljøfilteret som administrator styrer (miljo-overvaking.js). MILJO_OVERVAKING=0 slår av
// sjekkene; filteret er da standard.
const miljo = process.env.MILJO_OVERVAKING === '0' ? null : lagMiljoOvervaking({ fil: process.env.MILJOFILTER_FIL || iData('miljofilter.json') });
miljo?.start();
const miljoGrense = lagBegrensning({ perMinutt: 900 }); // kartbilder og objekter fra eksterne miljøtjenester
if (innlogging.registrering && !innlogging.permanent) console.warn('BRUKER_FIL er ikke satt – registrerte brukere forsvinner når serveren startes på nytt.');
// John Deere Operations Center (se jd-relay.js). Uten JD_CLIENT_ID/JD_CLIENT_SECRET svarer /api/jd/status at det ikke er satt opp.
const jdRelay = lagJdRelay({ klientId: process.env.JD_CLIENT_ID || '', hemmelighet: process.env.JD_CLIENT_SECRET || '', tilbakeUrl: process.env.JD_REDIRECT || '', api: process.env.JD_API || JD_SANDKASSE, fil: process.env.JD_FIL || iData('jd.json') });

// Sikkerhetskopi av datamappen (backup.js): lokalt på volumet, og kryptert til S3-kompatibel lagring i EU når den er satt opp.
const s3Oppsett = process.env.BACKUP_S3_ENDPOINT && process.env.BACKUP_S3_BUCKET && process.env.BACKUP_S3_NOKKEL_ID && process.env.BACKUP_S3_HEMMELIG;
const backup = lagBackup({
  mappe: DATA, nokkel: process.env.BACKUP_NOKKEL || '',
  s3: s3Oppsett ? lagS3({ endpoint: process.env.BACKUP_S3_ENDPOINT, bucket: process.env.BACKUP_S3_BUCKET, region: process.env.BACKUP_S3_REGION || 'eu-central-1', id: process.env.BACKUP_S3_NOKKEL_ID, hemmelig: process.env.BACKUP_S3_HEMMELIG, prefiks: process.env.BACKUP_S3_PREFIKS || 'skogiq/' }) : null,
  beholdLokalt: Number(process.env.BACKUP_BEHOLD_LOKALT) || 7, beholdS3: Number(process.env.BACKUP_BEHOLD_S3) || 30, intervallTimer: Number(process.env.BACKUP_INTERVALL_TIMER) || 24,
  forKopi: () => { innlogging.lager?.flush?.(); tilbakemelding?.flush(); hogstsok?.flush(); feltoppdrag?.flush(); produksjonsplan?.flush(); tommerpriser.flush(); },
});
backup.start();
if (DATA && !process.env.BACKUP_NOKKEL) console.warn('BACKUP_NOKKEL er ikke satt – sikkerhetskopiene lagres ukryptert og bare på volumet.');
else if (DATA && !s3Oppsett) console.warn('BACKUP_S3_* er ikke satt – sikkerhetskopiene lagres bare på volumet, ikke utenfor Railway.');

function svar(res, status, tekst) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...SIKKERHET });
  res.end(tekst);
}

const server = http.createServer(async (req, res) => {
  let sti;
  try { sti = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return svar(res, 400, 'Ugyldig adresse'); }
  // Integrasjons-API med API-nøkkel (api-v1.js): egen autentisering, åpen CORS (ingen informasjonskapsler).
  if (apiV1({ nokler: apiNokler, sky, ekstraHoder: SIKKERHET }, req, res, sti)) return;
  // Forhåndssjekk (CORS) fra appen på GitHub Pages: Authorization-hodet bærer innloggingen.
  if (req.method === 'OPTIONS' && sti.startsWith('/api/')) { const c = corsFor(req); res.writeHead(204, { ...c, ...(c['Access-Control-Allow-Origin'] ? { 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '600' } : {}) }); return res.end(); }
  if (innloggingApi(innlogging, req, res, sti, SIKKERHET)) return;
  if (apiNoklerAdmin({ nokler: apiNokler, cors: corsFor, admin: (q) => { const o = innlogging.fraForesporsel(q); return o ? (innlogging.erAdmin(o.u) ? o.u : false) : null; }, brukere: () => innlogging.lager.alle().map((b) => ({ bruker: b.navn, navn: b.visning || b.navn })) }, req, res, sti, SIKKERHET)) return;
  if (backupApi(backup, { erAdmin: (q) => { const o = innlogging.fraForesporsel(q); return o ? innlogging.erAdmin(o.u) : null; }, cors: corsFor }, req, res, sti, SIKKERHET)) return;
  // Utførernes visning og svar er åpne (personlig kode i lenken). Oppdragsgiverens kall (opprette, hente svar, tildele)
  // krever innlogging når den er slått på, og eiernøkkelen.
  if (erMottakerKall(req.method, sti) && tilbudApi(tilbudRelay, req, res, sti, SIKKERHET, '/api/tilbud', null, tilbudSvarVarsel)) return;
  if (erMottakerKall(req.method, sti, '/api/tommer') && tilbudApi(tommerRelay, req, res, sti, SIKKERHET, '/api/tommer')) return;
  if (trehoydeApi(trehoyde, req, res, sti, SIKKERHET, corsFor, trehoydeGrense)) return;
  if (sentinel2Api(sentinel2, req, res, sti, SIKKERHET, corsFor, sentinel2Grense)) return;
  if (miljoApi(miljo, { erAdmin: (q) => { const o = innlogging.fraForesporsel(q); return o ? (innlogging.erAdmin(o.u) ? o.u : false) : null; }, cors: corsFor, begrens: miljoGrense }, req, res, sti, SIKKERHET)) return;
  if (kulturminneApi(kulturminner, req, res, sti, SIKKERHET, corsFor, kulturminneGrense)) return;
  if (krevInnlogging(innlogging, req, res, sti, SIKKERHET)) return;
  // Tilbudsforespørsler kan gå til innkjøpere/entreprenører i nettverket: de får dem i innboksen og som melding i chatten.
  if (tilbudApi(tilbudRelay, req, res, sti, SIKKERHET, '/api/tilbud', {
    bruker: (q) => { const o = innlogging.aktiv ? innlogging.fraForesporsel(q) : null; return o ? { bruker: o.u, navn: innlogging.meg(o.u)?.navn || o.u } : null; },
    koblet: (a, b) => !!nettverk?.koblingMellom(a, b),
    varsle: (a, b, d) => { const kid = nettverk?.koblingMellom(a, b); if (kid) nettverk.send(a, kid, `📨 Ny tilbudsforespørsel: ${d?.tittel || d?.typeNavn || 'oppdrag'}${d?.sted ? ` (${d.sted})` : ''}${d?.svarfrist ? `. Svarfrist ${String(d.svarfrist).split('-').reverse().join('.')}` : ''}. Du finner den under Nettverk › Tilbudsforespørsler.`); },
  }, tilbudSvarVarsel)) return;
  if (tilbudApi(tommerRelay, req, res, sti, SIKKERHET, '/api/tommer')) return;
  if (kontrollerApi(relay, req, res, sti, SIKKERHET)) return;
  if (innlogging.registrering && profilbildeApi(profilbilder, {
    bruker: (q) => innlogging.fraForesporsel(q)?.u || null,
    hentProfil: (u) => innlogging.lager.hent(u)?.profil || null,
    settBilde: (u, id) => { const b = innlogging.lager.hent(u); if (!b) return; const p = { ...(b.profil || {}) }; if (id) { p.bilde = id; p.bildeTid = Date.now(); } else { delete p.bilde; delete p.bildeTid; } innlogging.lager.lagre({ ...b, profil: p }); },
  }, req, res, sti, { cors: corsFor, ekstraHoder: SIKKERHET })) return;
  if (skyApi(sky, skyOppsett, req, res, sti, SIKKERHET)) return;
  if (nettverkApi(nettverk, skyOppsett, req, res, sti, SIKKERHET)) return;
  if (feltoppdragApi(feltoppdrag, { ...skyOppsett, navn: (u) => innlogging.meg(u)?.navn || u }, req, res, sti, SIKKERHET)) return;
  if (tilbakemeldingApi(tilbakemelding, { meg: (q) => { const o = innlogging.fraForesporsel(q); if (!o) return null; const m = innlogging.meg(o.u); return { bruker: o.u, navn: m?.navn || o.u, admin: innlogging.erAdmin(o.u) }; }, cors: corsFor }, req, res, sti, SIKKERHET)) return;
  if (produksjonsplanApi(produksjonsplan, { bruker: (q) => innlogging.fraForesporsel(q)?.u || null, harTilgang: (u) => innlogging.erAdmin(u) || (innlogging.meg(u)?.roller || []).some((r) => PRODUKSJON_ROLLER.includes(r)), cors: corsFor }, req, res, sti, SIKKERHET)) return;
  if (hogstsokApi(hogstsok, { meg: (q) => { const o = innlogging.fraForesporsel(q); if (!o) return null; return { bruker: o.u, admin: innlogging.erAdmin(o.u), roller: innlogging.meg(o.u)?.roller || [] }; }, cors: corsFor }, req, res, sti, SIKKERHET)) return;
  if (tommerpriserApi(tommerpriser, { bruker: skyOppsett.bruker, cors: corsFor }, req, res, sti, SIKKERHET)) return;
  if (skadevarselApi(skadevarsel, req, res, sti, SIKKERHET, corsFor)) return;
  // ArcGIS-tilkobling: klient-ID for SkogIQ-appen i ArcGIS Online (offentlig, ingen hemmelighet). Se js/arcgis.js.
  if (sti === '/api/arcgis/oppsett' && req.method === 'GET') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, max-age=3600', ...corsFor(req), ...SIKKERHET }); return res.end(JSON.stringify({ klientId: process.env.ARCGIS_CLIENT_ID || '' })); }
  if (planApi(planRelay, req, res, sti, SIKKERHET)) return;
  if (jdApi(jdRelay, req, res, sti, SIKKERHET)) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') return svar(res, 405, 'Metoden er ikke tillatt');
  if (sti === '/k' || sti === '/kontroller') { res.writeHead(302, { Location: '/kontroller.html', ...SIKKERHET }); return res.end(); }
  if (sti === '/healthz') return svar(res, 200, 'ok');
  if (sti.startsWith('/api/nve/')) return nve(sti, res, req);
  if (sti.endsWith('/')) sti += 'index.html';
  if (SKJULT.test(sti)) return svar(res, 404, 'Finnes ikke');
  const fil = path.join(ROT, path.normalize(sti));
  if (!fil.startsWith(ROT + path.sep)) return svar(res, 403, 'Ikke tillatt');
  const type = TYPER[path.extname(fil).toLowerCase()];
  let info;
  try { info = await stat(fil); } catch { info = null; }
  if (!info?.isFile() || !type) return svar(res, 404, 'Finnes ikke');

  // Alle appfiler valideres ved hver last (ETag), slik at nye versjoner kommer fram med en gang.
  // Service workeren håndterer offline-bruk.
  const etag = `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
  const hoder = { 'Content-Type': type, ETag: etag, 'Last-Modified': info.mtime.toUTCString(), 'Cache-Control': 'no-cache', ...SIKKERHET };
  if (path.basename(fil) === 'sw.js') hoder['Service-Worker-Allowed'] = '/';
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, hoder); return res.end(); }
  const gzip = KOMPRIMER.test(type) && info.size > 1024 && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (gzip) { hoder['Content-Encoding'] = 'gzip'; hoder.Vary = 'Accept-Encoding'; } else hoder['Content-Length'] = info.size;
  res.writeHead(200, hoder);
  if (req.method === 'HEAD') return res.end();
  const strom = createReadStream(fil);
  strom.on('error', () => res.destroy());
  (gzip ? strom.pipe(createGzip()) : strom).pipe(res);
});

server.listen(PORT, () => {
  console.log(`SkogIQ.ai kjører på port ${PORT} (Node.js ${process.versions.node})`);
  if (!nodeSikker()) console.error(`⚠ Node.js ${process.versions.node} har en kritisk sårbarhet i JSON.parse (CVE-2026-143945). Oppdater til ${NODE_MIN} eller nyere.`);
});
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { try { innlogging.lager?.flush(); produksjonsplan?.flush(); tommerpriser.flush(); } catch { /* ignorer */ } server.close(() => process.exit(0)); });
