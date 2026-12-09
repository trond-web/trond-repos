# Kulturminner i terrenget

Et enkelt kart som lager **markoverflatekart** fra laserdata og peker ut **mulige kulturminner** i et område du velger.

1. Søk etter et sted (eller klikk i kartet) og velg størrelse på ruta (300 m – 1 km).
2. «Analyser området» henter høydemodellen (DTM, 1 m) for ruta og lager:
   - **Skyggerelieff** fra fire lysretninger, så små former synes uansett hvilken vei de ligger.
   - **Lokalt relieff** (terrenget minus et utjevnet terreng): forhøyninger blir røde, forsenkninger blå,
     mens åser og daler forsvinner. Det gjør hauger, groper og hulveier lette å se.
   - **Mulige kulturminner**, markert med sirkel i riktig størrelse og et poeng for hvor sikkert treffet er.
3. Treffene sammenlignes med **registrerte kulturminner** i Askeladden (lokaliteter og enkeltminner). Treff
   nærmere enn 10 m merkes «registrert»; resten kan være nye funn – eller noe naturlig.
4. Filtrer på sikkerhet og type, klikk i lista for å gå til treffet, og last ned som GeoJSON (til GPS/QGIS).

Lenker kan deles: `…/kulturminner-terreng/#60.35150,10.50250,700` åpner og analyserer et område direkte.

## Hva som letes etter

| Type | Form i lokalt relieff |
|---|---|
| Mulig gravhaug | Rund/oval forhøyning, 7–35 m, minst 0,25 m høy |
| Mulig rydningsrøys / gravrøys | Rund forhøyning, 2,5–7 m |
| Mulig kullgrop | Rund grop med voll rundt |
| Mulig fangstgrop / grop | Rund grop, 2–10 m, uten tydelig voll |
| Mulig hulvei / gammel vei | Lang, smal forsenkning (minst 25 m lang, høyst 8 m bred) |
| Mulig voll / steingjerde | Lang, smal forhøyning (skjult som standard – gir mange treff på veifyllinger) |

Hauger og groper finnes fra topp- og bunnpunkter: fra hvert punkt måles avstanden ut til kanten i 16 retninger
(kanten er der relieffet har falt til 30 %, eller der det stiger igjen mot en nabohaug). Det skiller hauger som
ligger tett i gravfelt. Poenget (0–100) bygger på hvor rund og lukket formen er, høyden/dybden og hvor bratt det er
rundt (bratt terreng gir mange falske treff).

**Treffsikkerhet:** Testet mot 83 registrerte gravhauger og røyser i fem områder i Gran (5 × 0,64 km²) fant analysen
22 av dem med standard minste sikkerhet (55) og 34 med sikkerhet 45 (da med ca. 140 treff per km²). Det er omtrent
tre ganger så mange treff nær registrerte hauger som tilfeldige punkter ville gitt, men mange treff er naturlige
koller, steiner, moderne fyllinger eller groper, og gamle registreringer har ofte unøyaktig posisjon. Bruk kartet som en
**leteliste for feltkontroll**, ikke som fasit.

## Datakilder

Alt hentes direkte i nettleseren (tjenestene tillater CORS). Ingen server, ingen innlogging.

| Data | Tjeneste |
|---|---|
| Høydemodell DTM 1 m (Nasjonal detaljert høydemodell), levert i EPSG:4326 | Kartverket WCS `wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833` |
| Terrengskygge for hele landet (bakgrunnskart) | Kartverket WMS `wms.hoyde-dtm-nhm-25833` |
| Registrerte lokaliteter og enkeltminner (Askeladden) | Geonorge WFS `wfs.geonorge.no/skwms1/wfs.kulturminner` |
| Kulturminner som kartlag | Riksantikvaren WMS `kart.ra.no/wms/kulturminner2` |
| Stedsnavn og adresser | Kartverket `ws.geonorge.no` |
| Bakgrunnskart | Kartverket topografisk/gråtone, Esri flyfoto |

## Lov og hensyn

Kulturminner eldre enn 1537 og samiske kulturminner eldre enn 100 år er automatisk fredet (kulturminneloven § 4).
Ikke grav, bruk metallsøker eller kjør over mulige kulturminner. Nye funn meldes til fylkeskommunen.

## Filer

- `js/terreng.js` – lokalt relieff, skyggerelieff og kandidatsøk (ingen DOM)
- `js/tiff.js` – minimal GeoTIFF-leser for høydemodellen
- `js/kilder.js` – adresser til tjenestene, henting og tolkning av WFS-svar, søk
- `js/geo.js` – avstand og punkt-i-polygon
- `js/app.js` – kart og brukerflate (Leaflet)

## Tester

```
node tests/run.mjs          # syntetisk terreng, TIFF-leser og WFS-tolkning
LIVE=1 node tests/run.mjs   # også mot de ekte tjenestene
```
