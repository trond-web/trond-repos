# Snøvill-ranking

Rangering av løpere i turrenn og langløp på ski, med egne lister for menn og kvinner.
Resultatene samles inn automatisk, og rankingen regnes ut på nytt hver gang siden publiseres
(flere ganger i døgnet via `.github/workflows/deploy-pages.yml`).

## Kilder

| Kilde | Hva | Hvordan |
| --- | --- | --- |
| [EQ Timing](https://live.eqtiming.com) | De fleste norske turrenn og mange svenske langløp | Åpent JSON-API (`/api/Events`, `/api/Event/{id}`, `/api/Result/Gender/...`) |
| [Birken](https://birken.no/no/resultatservice) | Birkebeinerrennet, SkøyteBirken, HalvBirken | `tiur.birken.no/embed/result.ashx` (maks 750 rader per søk, deles opp på klasse og pulje) |
| [Vasaloppet](https://results.vasaloppet.se) | Vasaloppet, Vasaloppet 45 og 30, Tjejvasan | Resultatlistene (HTML, 100 per side) |
| [Ski Classics](https://skiclassics.com/results/) | Pro Tour og Challengers over hele verden | Resultatsidene; løper-ID-en er FIS-koden |

Rankingen for inneværende sesong er **løpende**: den regnes ut fra alle renn de siste 12 månedene, også
fjorårets (`ranking-<sesong>.json` har da `periode: { fra, til, rullerende: true }`). Tidligere sesonger
publiseres som hele sesonger. Formpoeng, fun facts og lagranking bruker fortsatt rene sesonger.

Med i rankingen er alle turrenn og langløp på minst 10 km (kortere renn får lavere distansevekt). Under 20 km
må navnet på rennet eller klassen si turrenn (trim, mosjon, maraton, loppet, rundt …), og minst 15 må komme i mål,
så vanlige langrenn holdes utenfor. Mangler
distansen hos arrangøren, tas klassen med når vinneren brukte minst 25 minutter. Ordinære langrenn (krets-, sone- og landsrenn med intervallstart),
karuseller, mesterskap, sprint, stafetter, ungdomsrenn, klasser uten tidtaking, rulleski og alt fra mai
til oktober (unntatt skiløp på den sørlige halvkule) er holdt utenfor. Klasser i samme løype samme dag
(konkurranse, trim med tid, elite) slås sammen til én resultatliste.

Når samme løp finnes både hos tidtakeren og hos Ski Classics, brukes tidtakerens fullstendige liste,
mens nivået (Pro Tour / Challengers), datoen og FIS-kodene hentes fra Ski Classics.

## Poengsystemet

```
Løpspoeng = Løpsvekt × (Tidspoeng + Plasseringsbonus)
Tidspoeng = 100 × (vinnertid / egen tid)^3
Plasseringsbonus = 50, 40, 32, 26, 22, 18, 15, 12, 10, 8, 6, 5, 4, 3, 2 for plass 1–15
Løpsvekt = Nivå × Distanse × Feltstyrke
  Nivå:       Pro Tour 1,0 · Challengers 0,8 · FIS-løp 0,7 · øvrige turrenn 0,6 · kort renn 0,3
              (Ski Classics-prolog og kort tempo: vinnertid under 40 minutter)
  Distanse:   20–29 km 0,8 · 30–49 km 0,9 · 50 km og lengre 1,0
  Feltstyrke: 0,8–1,0 ut fra rankingpoengene til de ti beste i løpet (regnes i tre runder)
Sesongpoeng = summen av de 8 beste løpspoengene
```

Alle tall ligger i `REGLER` i `innsamling/poeng.mjs`.

Løperne kobles på tvers av løp med FIS-kode, NIF-ID og EQ Timings person-ID. Ellers kobles de på navn,
og fødselsår og klubb skiller personer med samme navn.

## Kommende renn

Påmeldingslistene til kommende turrenn hentes fra EQ Timing (`/api/Contestants/{id}`) og Birken
(`start.birk.run/embed/result.ashx`, der påmeldingslisten også er startlisten for Birkebeinerrennet,
SkøyteBirken og SkiBirken 28 km). Vasaloppet har ikke åpne påmeldingslister ennå.

Ski Classics publiserer ikke startlister før rennene. For kommende Pro Tour-renn (unntatt Grand Finale, som
krever kvalifisering) brukes derfor alle løpere registrert på et Pro Team denne sesongen som **antatt
startliste** (`skiclassics.com/pro-teams/`, løper-ID = FIS-kode). Kjønn hentes fra rankingen eller fra
løpersiden. Siden har en botsjekk ved mange kall, så innhentingen går rolig, og siste vellykkede liste brukes
hvis Ski Classics ikke svarer (`data/kommende/sc-lopere.json`, `sc-kjonn.json`). Hver påmeldt kobles til rankingen med EQ-ID, FIS-kode, NIF-ID eller navn
og fødselsår, og får formpoeng:

```
Formpoeng  = snittet av de 4 beste løpspoengene i fjor og i år, der fjorårets løp teller 75 %
            (snitt måler nivået; testet mot 24 store renn i 2025/26: rangkorrelasjon 0,854 mot 0,796 for sum av 8 beste)
Feltstyrke = formpoengene til de 10 beste påmeldte, i prosent av de 10 beste i hele rankingen
```

De påmeldte sorteres etter formpoeng (forventet resultatliste), og rennene kan sorteres etter feltstyrke.
Resultatet skrives til `data/kommende.json`. Siste nedlastede påmeldingslister lagres i `data/kommende/pameldte.json`.

## Grunnlaget for seedingen

Trykk på en påmeldt løper (påmeldingslisten, seedingen eller delingssiden) for å se grunnlaget for formpoengene:
alle løpspoeng i fjor og i år, vektingen (fjoråret 75 %), hvilke 4 som teller og snittet. Utregningen ligger i
`grunnlag.js`, som brukes både av forsiden og delingssidene. Sesongrankingene hentes først når noen trykker.

## «Visste du at …» for hvert kommende renn

Hvert kommende renn får egne fakta (`innsamling/rennfakta.mjs`), som vises i rennvisningen og på delingssiden:
påmeldte og kjønnsfordeling, fjorårsvinnere som stiller igjen, hvor mange som gikk i fjor, storfavoritt eller tett
i toppen, løpere fra topp 100 i formrankingen, eldste, yngste og snittalder, nasjoner, største klubb, Pro Team-løpere,
kilometer til sammen, største klasse og vanligste fornavn. Fakta uten nok grunnlag utelates.

## Delingssider for kommende renn

Hvert kommende renn får en egen side som kan deles på sosiale medier, for eksempel
`renn/romjulsrennet-sjusjoen-2026-12-30/`. Delingstjenestene (Facebook, Messenger, X, LinkedIn, Slack) kjører
ikke JavaScript, så sidene lages ferdig ved publisering (`innsamling/delesider.mjs`, `--sider <mappe>`):

- Open Graph- og Twitter-tagger med tittel, beskrivelse (dato, distanse, påmeldte, favoritter) og bilde
- Delingsbilde 1200 × 630 (`bilde.png`) med topp 5 for begge kjønn, laget med `@resvg/resvg-js`
  (installeres i publiseringen; uten den brukes logoen som bilde)
- Topp 20 favoritter per kjønn, feltstyrke, påmeldte og delingsknapper (Facebook, WhatsApp, X, LinkedIn,
  kopier lenke og telefonens egen deleknapp)
- Filter på klasse (klassene hos arrangøren, fra EQ Timing og Birken), søk og «Vis alle». Med valgt klasse vises
  forventet plassering både i klassen og totalt. Uten JavaScript vises topp 20 per kjønn
- Lenke tilbake til forsiden med rennet åpent (`?renn=<id>`), og «Del rennet» i rennvisningen der
- Oversikt over alle delingssidene i `renn/`

## Nasjonsranking

Fanen «Nasjoner» rangerer nasjonene for valgt sesong (`nasjoner.js`, regnes ut i nettleseren fra rankingen):

```
Nasjonspoeng per kjønn = sesongpoengene til nasjonens 10 beste løpere av det kjønnet
Nasjonspoeng for alle  = nasjonspoeng menn + nasjonspoeng kvinner (begge kjønn teller like mye)
```

Topp 10 belønner både toppnivå og bredde, uten at nasjonen med flest deltakere vinner bare på antall. Antall
løpere, seire og pallplasser vises også, men gir ikke egne poeng. Løpere uten kjent nasjon (blant annet dem som
bare har resultater fra Birken) er ikke med.

## Seeding i puljer

I påmeldingslisten for hvert kommende renn kan brukeren seede løperne i startpuljer (`seeding.js`, kjøres i
nettleseren). Brukeren velger antall puljer, maks antall per pulje og kjønn (felles eller bare menn/kvinner), og kan gi puljene egne navn og antall:

- Løperne sorteres etter formpoeng, og de sterkeste havner i pulje 1.
- Puljene blir like store (forskjellen er høyst én løper), og ingen pulje får flere enn maks.
- Får ikke alle plass, vises de som er uten plass, og hvor mange puljer som trengs.
- Påmeldte uten resultater i fjor og i år kan ikke seedes, og kommer sist (sortert på navn).
- Med «Eget navn og antall per pulje» får hver pulje eget navn (f.eks. «Elite» eller «Bølge 1 – 08:30») og egen
  kapasitet. Puljene fylles i rekkefølge, de sterkeste først. Puljer uten eget antall deler resten likt.
- Puljene kan lastes ned som CSV (semikolon, åpnes direkte i Excel), med puljenavnene.

## FIS-poeng i formpoengene

Løpere med FIS-poeng i distanse får dem regnet om til løpspoeng, som teller som ett av de 4 beste resultatene i
formpoengene for seeding. Lista er den offisielle FIS-poenglista for langrenn. Sesongrankingen for langløp påvirkes ikke.

- **Omregning:** formpoeng = a + b·ln(FIS-poeng), begrenset til 10–140.
  - Menn: a = 159,9 og b = −16,4. Kvinner: a = 212,5 og b = −24,3.
  - Kalibrert på løpere med både FIS-poeng og minst 3 langløp i 2025/26.
- **Vekt:** 70 %. Tillegget teller bare når det løfter snittet, så ingen får lavere formpoeng.
- **Kobling:** FIS-koden fra EQ Timing og Ski Classics, ellers navn og fødselsår.
- **Backtest:** testet mot fasit med FIS-lista som gjaldt da hvert renn gikk.
  - 2025/26 (103 renn): rangkorrelasjon 0,352 → 0,386, treff blant topp 50 66,1 % → 68,2 %, snittavvik for topp 100 44,4 → 41,1 plasser.
  - 2026/27 hittil (12 renn): 0,462 → 0,470.
- **Oppdatering:** lista sjekkes én gang i døgnet og lagres i `DATA/fis/fis-poeng.json`.

## Værmelding

Kommende renn som er under 10 dager unna, får værmelding fra MET Norway (api.met.no, samme data som yr.no,
lisens CC BY 4.0). Den viser været ved start, time for time rundt starten, og et grovt smøretips.

- **Starttid:** første start fra EQ Timing. Ellers brukes `start` i `innsamling/vaer-steder.json`, eller kl. 10 (vises som antatt).
- **Sted:** punkter langs løypa fra `innsamling/vaer-steder.json`, for eksempel Birken fra Rena til Lillehammer.
  - Ellers finnes stedet fra stedsnavnet, med Kartverket i Norge og OpenStreetMap ellers.
  - «A–B» blir start og mål når det passer med distansen.
- **Langs løypa:** tidspunktet er regnet med et snittempo på 15 km/t.
- **Mellomlagring:** prognoser lagres i `DATA/kommende/vaer-lager.json` til MET sier at de går ut. Stedsoppslag lagres for godt.

### Mobil, nettbrett og PC

- **Mobil (opptil 640 px):**
  - Kompakt topp.
  - «Visste du at» på én linje, med knapp til neste fakta og trykk for å vise alle.
  - Fast fanelinje nederst og knapp for å gå til toppen.
  - Søk, kjønn og filterknapp står fast øverst når man scroller, sammen med kolonneoverskriftene. Nasjon, alder
    og sortering ligger bak filterknappen.
  - Tettere rader i rankingen og kortere kort for kommende renn.
- **Nettbrett (opptil 900 px):** «Visste du at» vises også som én linje.
- **PC:** «Visste du at» viser én rad, med «Vis alle».
- **Følg løpere:** Trykk «☆ Følg» på en løper. Løperne man følger, vises øverst i rankingen. Valget lagres bare i
  nettleseren (`localStorage`).

### App (PWA)

Siden kan installeres som app med `manifest.webmanifest` og `sw.js`. Ikonene `icon-192.png`, `icon-512.png` og
`icon-maskert-512.png` lages fra `icon.svg`.

- **Installering:**
  - På Android og PC vises «Installer» øverst når nettleseren tilbyr det.
  - På iPhone og iPad installeres appen fra Del-menyen. Knappen åpner en veiledning.
  - Nederst på siden ligger en veiledning for alle plattformer.
- **Uten nett:** Service workeren henter side og data fra nettet først, og bruker siste lagrede versjon når det
  ikke er dekning. Filer med versjonsnummer (`?v=`) hentes fra lageret. Høyst 400 filer lagres. Teksten under
  tittelen viser når appen er uten nett.
- **Snarveier:** `?fane=kommende` og `?fane=nasjoner` åpner riktig fane. De ligger også som snarveier på app-ikonet.

### Versjon og endringslogg

Versjonen og endringsloggen står i `endringer.js`, med nyeste versjon øverst. Versjonsnummeret har tre deler:

- første tall for store endringer
- andre tall for nye funksjoner
- tredje tall for rettelser

Nederst på siden vises «Versjon X · Hva er nytt?», som åpner loggen. Kommer en ny versjon siden sist besøk, vises
merket «Nytt». En test sjekker at versjonene er gyldige og står i riktig rekkefølge.

### Forsiden: neste uke og siste resultater

Øverst på forsiden vises rennene den neste uken (dag, starttid, vær ved start, påmeldte) og resultatene fra de
siste to ukene (vinnerne og antall i mål). Et trykk åpner rennet. Dataene ligger i den lille filen
`data/aktuelt.json`, så forsiden slipper å laste hele `kommende.json`.

## Resultatsidene

Et avsluttet renn (fanen «Løp») viser pallen med medaljer, lag og laglogo, nøkkeltall (fullførte, brøt,
vinnertid og snittfart), været under rennet, «Visste du at …» og saker i media. Dataene ligger i
`data/lopinfo-<sesong>.json` og lages av `innsamling/resultatinfo.mjs`:

| Del | Kilde |
|---|---|
| Brøt | EQ Timing (status DNF per løper). Andre kilder oppgir ikke brutte, så da vises bare fullførte |
| Været | Open-Meteo, historiske modelldata for startstedet (fra `vaer-steder.json` eller stedsnavnet), time for time fra en time før start. Starttiden er anslått til kl. 10 hvis den ikke står i `vaer-steder.json`. Renn uten stedsnavn (Ski Classics) får ikke vær |
| Visste du at | Regnet ut fra resultatene: avstand mellom nummer én og to, snittfart, nasjoner, største klubb, eldste i mål, km til sammen |
| I media | Bing Nyheter (RSS), saker fra to dager før til tre uker etter rennet som nevner rennet i tittelen. Bare tittel, kilde og lenke vises, ingen bilder av løpere (vi har ikke rettigheter til dem) |

Vær og saker mellomlagres i `DATA/resultat-lager.json`. Renn som er over tre uker gamle hentes ikke på nytt.
Per kjøring hentes vær for høyst 60 og saker for høyst 40 renn, så eldre renn fylles på over noen kjøringer.

### Ranking mot resultat

Ved hver innsamling fram til start lagres rankingen for hvert kommende renn: de påmeldte med formpoeng, sortert
(`DATA/prognoser/<id>.json`). Når starttiden er passert (uten starttid: fra renndagen), oppdateres den ikke lenger,
så den viser rankingen slik den var før rennet. Prognosene publiseres i `data/prognoser/` med oversikten
`data/prognoser.json`. Resultatsiden sammenligner prognosen med resultatet blant løperne som er med i begge
(plassene regnes om blant dem): treff på pallen og i topp 10, snittavvik i plasser, rangkorrelasjon (Spearman),
favoritten og de største overraskelsene. Første renn med prognose er Romjulsrennet 30. desember 2026.

### Pågår nå (live)

Serveren på Railway henter stillingen fra EQ Timing hvert minutt for renn som pågår (`innsamling/live.mjs`):
EQ-renn med starttid, fra et kvarter før start til forventet slutt (omtrent 10 km/t for de siste, 2–9 timer,
pluss en halvtime). Stillingen holdes i minnet og serveres på `/live.json` (med CORS, så GitHub Pages-utgaven
kan hente den), sammen med prognosen for rennet. Rekkefølgen er lengst kommet (km ved siste passering) og så tid.
Forsiden viser «Pågår nå» med topp 10, ▲/▼ mot rankingen før start og fun facts, og henter på nytt hvert
minutt mens siden er synlig. `LIVE=av` slår hentingen av; `LIVE_SIMULER="<id>|<lokal tid>"` viser et ferdig
renn som om klokka var den gitte tiden (til testing).

## Smøretips

Renn som har værmelding, får forslag til glid og feste i `innsamling/smoring.mjs`, med to eller tre alternativer
for hver. Tipsene vises i rennvisningen og på delingssidene.

- **Grunnlag:** Temperaturen og nedbøren i løpstiden kommer fra værmeldingen. Snøhistorikken kommer fra NVE seNorge
  (døgntemperatur, nysnø og hvor våt snøen er), eller fra Open-Meteo utenfor Norge.
- **Føretype:** Snøen deles i tre typer:
  - Ny eller finkornet snø gir festevoks.
  - Gammel snø som har vært mild og frosset igjen, gir klister.
  - Våt snø gir universalklister eller rødt klister.
- **Glid og struktur:** Fluorfri glider velges etter temperaturen. Blir rennet både kaldt og mildt, foreslås en
  blanding. Strukturen følger snøtypen.
- **Teknikk:** Teknikken leses fra navnet. Fri teknikk får bare glidtips.
- **Produkter:** Fargekodene er felles for produsentene. Swix-numrene er bare eksempler.

Tipsene er veiledende. Teksten ber løperne teste før start.

### Løypekart og løypeprofil

Løypekart og løypeprofil hentes fra arrangørens nettside og undersider om løypa. Søket ser etter bilder og PDF-er
med «kart», «profil», «løype» og lignende i filnavnet.

- **Visning:** Bildene lastes ned og vises fra egen side, med kreditering og lenke til arrangøren. Mange
  nettsteder blokkerer at bildene vises direkte fra andre sider. PDF-er vises som lenker.
- **Utvalg:** Kart eldre enn seks år hoppes over. Finnes samme bilde i flere størrelser, brukes den største.
- **Lagring:** Treff lagres en uke og søk uten treff ett døgn, i `DATA/kommende/loype-lager.json`. Bildene lagres i
  `DATA/kommende/loype/`.
- **Overstyring:** `loypekart` og `profil` i `innsamling/lenker.json` overstyrer søket, og `null` skjuler det som
  ble funnet.
- **Kilder som ikke brukes:** Strava har ikke åpne data for skiløyper, og OpenStreetMap har bare noen få av
  rennløypene.

### Snødybde, nettside og medieomtale

- **Snødybde:** beregnet snødybde fra NVE seNorge (1 km-rute) for steder i Norge, med prognose ca. 9 dager fram.
  - Andre land, og Svalbard, bruker Open-Meteo.
  - Viser snødybden i dag, endringen siste uke og snødybden ventet på renndagen. Har rennet punkter langs løypa, vises de også.
  - Mellomlagres per punkt og døgn i `DATA/kommende/sno-lager.json`.
- **Arrangør og nettside:** fra EQ Timing (`Arrangor`, `Url`), Birken og Ski Classics. Kan overstyres med `nettside` i `innsamling/lenker.json`.
- **I media:** de siste fem sakene om rennet fra Google Nyheter, de siste 180 dagene.
  - Alle ordene i navnet må stå i tittelen. Et særpreget første ord, som «Romjulsrennet», holder.
  - Sykkel- og løpeutgaver og tomme resultatsider hoppes over.
  - Søkene mellomlagres i 12 timer i `DATA/kommende/omtale-lager.json`.

## Angrepne kildesider

`innsamling/sikkerhet.mjs` sjekker ved hver innsamling om kildenes nettsider er angrepet. EQ Timing ble i desember
2026 rammet av ClickFix: et overlegg over hele siden med en falsk «Verify you are human»-side som ber brukeren lime inn en
kommando i PowerShell. Så lenge kjennetegnene finnes, skjules alle lenker til eqtiming.com på forsiden og delingssidene
(`data/sikkerhet.json`). Lenkene kommer tilbake av seg selv når siden har vært ren i 12 timer (angrep kommer
ofte tilbake). Kan siden ikke hentes, beholdes forrige svar. Påmeldingen (signup.eqtiming.com) er et eget system og
sjekkes for seg.

Faste lenker for kommende renn legges i `innsamling/lenker.json`. Nøkkelen er starten på rennets adresse under `renn/`
uten dato, så lenken gjelder hvert år. Eksempel: `"romjulsrennet-sjusjoen": { "pamelding": "https://..." }`. Innsamlingen bruker bare JSON-API-et og kjører aldri noe fra sidene.

## Laglogoer

Løpere som er på et Ski Classics Pro Team denne sesongen, vises med lagets logo (rangering, løperprofil,
kommende renn, lagfanen, nasjonsdetaljer og delingssidene). Logoene lastes ned fra lagsidene hos Ski Classics
ved publisering og legges i `data/lag/` (lagres mellom kjøringene, og hentes bare på nytt når adressen endres).
`data/lag.json` har lagene, og løperne kobles til lagene med FIS-kode. Bare inneværende sesong får logoer, siden
lagene endres fra sesong til sesong.

## Lagranking for Ski Classics

Fanen «Ski Classics-lag» rangerer Pro Teamene før sesongen etter Ski Classics' egen modell for Pro Team-
konkurransen (Rules & Regulations sesong XVIII, punkt 57 og vedlegg 2):

```
Lagsum per renn = Champion-poeng for lagets 2 beste menn og 2 beste kvinner
                + 50 % av beste ungdomsløper (26 år eller yngre) + 50 % av beste løper fra et "emerging" land
Pro Team-poeng  = 200, 180, 160, 140, 120, 100, 90, 85 ... etter plassering på lagsum
```

Forventet plassering er rekkefølgen etter formpoeng blant alle Pro Team-løpere av samme kjønn, og Champion-
poengene følger tabellen for vanlige Pro Tour-renn (Pro Event 300). Sprint- og klatrepoeng er utelatt. Norge og
Sverige regnes som etablerte land (regelverket oppgir ikke grensen). Fjorårets offisielle Pro Team-stilling
hentes fra skiclassics.com til sammenligning. Utregningen ligger i `innsamling/lagranking.mjs`, og resultatet i
`data/lag-ranking.json`.

## Visste du at …

Øverst på siden vises fakta som regnes ut ved hver publisering (`innsamling/funfacts.mjs`, `data/fun-facts.json`):
påmeldinger fordelt på kjønn, eldste påmeldte, største felt, kilometer med konkurranser, hvor langt og hvor
lenge alle gikk til sammen i fjor, flest renn, raskeste vinnerfart og antall nasjoner. En distanse som gir
vinnerfart over 32 km/t regnes som feil og brukes ikke.

## Besøksteller

Antall unike besøk og sidevisninger vises nederst på siden. Tellerne ligger hos [Abacus](https://abacus.jasoncameron.dev),
en gratis teller uten innlogging:

- **`trond-web-snovill-ranking/unike-besok`:** hver nettleser telles første gang den besøker siden eller en
  delingsside (merket i `localStorage`).
- **`trond-web-snovill-ranking/sidevisninger`:** hver lasting av forsiden eller en delingsside.

Bare de publiserte sidene telles, både på github.io og på Railway. Sidevisninger telles fra 28. desember 2026, og
Railway og delingssidene telles fra samme dag.

## Filer

- `innsamling/hent.mjs` – finner nye løp, henter resultatene og skriver rankingen
- `innsamling/kilder/*.mjs` – én fil per kilde
- `innsamling/poeng.mjs` – poengsystemet, sammenslåing av like løp og kobling av løpere
- `innsamling/kommende.mjs` – kommende renn: formpoeng for påmeldte og feltstyrke
- `innsamling/lagranking.mjs` – lagranking for Ski Classics Pro Teams
- `innsamling/funfacts.mjs` – «Visste du at …»-fakta
- `innsamling/delesider.mjs` – delingssider og delingsbilder for kommende renn
- `data/lop/<sesong>/*.json` – resultatene per løp (sesongen 2025/26 ligger i repoet)
- `data/ranking-<sesong>.json`, `data/sesonger.json` – det siden viser
- `index.html`, `app.js`, `seeding.js`, `nasjoner.js`, `style.css` – siden (`seeding.js` er seedingmotoren, `nasjoner.js` nasjonsrankingen)

## Kjøre lokalt

```sh
node snovill-ranking/innsamling/hent.mjs                 # hent nye resultater og regn ut rankingen
node snovill-ranking/innsamling/hent.mjs --uten-nett     # bare regn ut på nytt fra lagrede løp
node snovill-ranking/innsamling/hent.mjs --sesong 2025-26
node --test snovill-ranking/tests/*.test.mjs
python3 -m http.server -d snovill-ranking 8080           # åpne http://localhost:8080
```

Et løp hentes på nytt de første tre dagene etter løpsdagen (i tilfelle listene rettes). Deretter regnes
det som ferdig og hentes ikke igjen. I GitHub Actions tas resultatene vare på i Actions-cachen mellom
kjøringene, med resultatene i repoet som utgangspunkt.

## Publisering på Railway

Snøvill-ranking kan også kjøres på Railway med en liten Node-server uten avhengigheter (`server.mjs`). Serveren henter
nye resultater selv, i tillegg til publiseringen på GitHub Pages:

- Appen serveres fra denne mappen, rankingfilene fra `DATA_DIR/ut/data` og delingssidene fra `DATA_DIR/ut/renn`.
  Innsamlingen, testene og rådataene publiseres ikke.
- Innsamlingen (`innsamling/hent.mjs`) kjøres ved oppstart og kl. 02:17, 05:17, 10:17, 13:17, 16:47, 19:17 og 22:17 UTC
  (`INNSAMLING_TIDER`, `INNSAMLING=av` slår den av). Løpsresultatene lagres i `DATA_DIR/lager`, så bare nye løp hentes.
- Ny utgave bygges i en egen mappe og byttes inn når den er ferdig. Feiler innsamlingen, vises forrige utgave.
- Til første innsamling er ferdig, sendes data og delingssider videre til GitHub Pages-utgaven.
- Delingssidene får Railway-adressen (`RAILWAY_PUBLIC_DOMAIN`, eller `SIDE_URL`). Delingsbildene lages med
  `@resvg/resvg-js`, som installeres fra `package.json`.
- `/status.json` viser når innsamlingen sist gikk, hvor lang tid den tok og når den går neste gang. Helsesjekk: `/healthz`.

**Bare Railway henter fra kildene.** GitHub Pages speiler de ferdige filene fra Railway (`innsamling/speil.mjs`, via
`/filer.json`). Er Railway nede eller dataene eldre enn 12 timer, samler Pages inn selv som før.

**EQ Timing skånes:** etappene for et kommende renn hentes én gang i døgnet, og påmeldingslistene etter hvor nært rennet
er: hver gang den siste uka, hver 6. time inntil en måned unna, ellers én gang i døgnet (`kommende/eq-lager.json`).
En vanlig innsamling bruker da rundt 7 kall mot EQ Timing, mot 92 før.

Oppsett: tjeneste fra GitHub-repoet `trond-web/trond-repos` med **Root Directory** `/snovill-ranking`, et volum montert
på `/data` og miljøvariabelen `DATA_DIR=/data`. Railway bygger med Railpack og starter `node server.mjs` (`railway.json`).

