# Vurdering av personvernkonsekvenser (DPIA) – SkogIQ.ai

| | |
|---|---|
| **Status** | Utkast til godkjenning hos behandlingsansvarlig |
| **Dato** | 2026-11-11 |
| **Bygger på** | Vilkår og personvernerklæring, erklæring versjon: 1.42 (`js/personvern.js`) |
| **Behandlingsansvarlig** | Trond Harald Sand (SkogIQ.ai), trond@strafferunden.no. Organisasjonsnummer legges inn når foretak er etablert |
| **Neste gjennomgang** | Ved endringene i kapittel 8, og senest 2027-11-11 |

Dokumentet følger strukturen i GDPR artikkel 35 nr. 7 og Datatilsynets veiledning: beskrivelse, nødvendighet og proporsjonalitet, risikovurdering og tiltak. Det er et faglig utkast og ikke juridisk rådgivning. Behandlingsansvarlig må gå gjennom, justere og godkjenne det (kapittel 9).

---

## 1. Er DPIA påkrevd?

GDPR artikkel 35 krever DPIA når en behandling *sannsynligvis vil medføre høy risiko*. Vurderingen bygger på Datatilsynets liste over behandlinger som alltid krever DPIA, og på Personvernrådets (EDPB) ni kriterier. Treffer en behandling to eller flere av kriteriene, er DPIA normalt påkrevd.

| Kriterium (EDPB) | SkogIQ.ai | Treff |
|---|---|---|
| 1. Vurdering eller scoring av personer | Nei. Beregningene gjelder skogen (volum, verdi, tiltak), ikke personen. | Nei |
| 2. Automatiserte avgjørelser med rettsvirkning | Nei. Alle forslag er veiledende, og brukeren bestemmer. | Nei |
| 3. Systematisk overvåking | GPS og sporlogg i SkogIQ Felt starter brukeren selv for ett tiltak. Ingen kontinuerlig sporing på serveren. | Delvis |
| 4. Særlige kategorier eller svært personlige opplysninger | Nei | Nei |
| 5. Stor skala | Nei. Få brukere, regional bruk. | Nei (i dag) |
| 6. Sammenstilling av datasett | Eiendom (matrikkel) kobles med SR16, natur- og kulturminnedata og brukerens egne data. Formålet er skogen, ikke profiler av personer. Felles læring om tømmerpriser (versjon 1.24) sammenstiller oppgjør fra mange skogeiere, men bare med samtykke, uten priser og eiendom, og bare som statistikk om kjøperfirmaene (R22). | Delvis |
| 7. Sårbare registrerte | Nei. Mulig unntak er ansatte hos entreprenører som bruker Felt (kapittel 4, R9). | Nei |
| 8. Ny teknologi | «Spør AI» (KI), droner, AR og VR. KI-en er valgfri og bruker brukerens egen nøkkel. | Delvis |
| 9. Hindrer utøvelse av rettigheter eller tjenester | Nei. Innsyn, sletting og protest er innebygd. | Nei |

**Vurdering:** Ingen kriterier er klart oppfylt, men tre er delvis oppfylt (3, 6 og 8). DPIA er derfor **trolig ikke påkrevd** i dag. Den gjennomføres likevel frivillig fordi:
- Datatilsynet anbefaler DPIA ved tvil.
- KI og sammenstilling av data er grensetilfeller.
- Profesjonelle kunder (skogeierandelslag, tømmerkjøpere og kommuner) vil etterspørre dokumentasjonen.
- Artikkel 24 og 32 krever uansett at risikoen vurderes og dokumenteres.

## 2. Beskrivelse av behandlingen

**Tjenesten:** SkogIQ.ai er et verktøy for skogbruksplanlegging, skogsdrift og samarbeid mellom skogeiere, entreprenører og innkjøpere. Det består av:
- en nettapp (fullversjon)
- SkogIQ Felt for mobil, som også virker uten nett
- en server på Railway (region Amsterdam, EU) med innlogging, skylagring, deling og chat

**Registrerte:**
- skogeiere
- entreprenører
- innkjøpere
- offentlige brukere
- mottakere av tilbudsforespørsler og delingslenker (uten konto)

**Behandlingene** er beskrevet i `BEHANDLINGER` i `js/personvern.js`. Tabellen gir en oversikt.

| Behandling (id) | Opplysninger | Grunnlag | Lagring |
|---|---|---|---|
| Konto og innlogging (`konto`) | E-post eller brukernavn, navn, passord-hash, roller, godkjenninger. Administrator kan invitere brukere med midlertidig passord (versjon 1.36) | Avtale | Til kontoen slettes. Midlertidig passord gjelder i 7 dager |
| Profil (`profil`) | Kontakt, foretak, adresse, kommune, fritekst, valgfritt profilbilde (vises i Nettverk, bare for innloggede). Rådgivere: rådgivertype, beskrivelse og valg om synlighet i katalogen | Avtale | Til endret eller slettet |
| Bruksstatistikk (`bruk`) | Sidevisninger, kall, aktive minutter og faner per dag. Innloggede brukere ser bare antall: aktive siste døgn og nå, og aktive og registrerte brukere per måned (versjon 1.37) – aldri navn | Berettiget interesse (kan slås av) | 400 dager |
| Tilbakemeldinger og forslag (`tilbakemelding`) | Stjerner, type, fritekst, fane, versjon, navn og e-post; status og svar fra administrator | Brukerens initiativ | Til kontoen slettes, eller administrator sletter |
| Skylagring (`sky`) | Skogbruksplaner med eiendom, notater, bilder og sporlogger, og husdyrjournalene (besøksloggen har navn og firma på besøkende) samrådsskjema ved skogbrannfare (navn og telefon til deltakerne), og virkesoppgjør, tømmerkontrakter og tilbud brukeren registrerer under Tømmersalg (kjøperfirma, volum og priser). Rådet om tømmerkjøper regnes lokalt fra brukerens egne registreringer; det rangerer kjøperfirmaer, ikke skogeiere, og ingen data deles mellom brukere | Avtale | Til brukeren sletter; 10 versjoner og 30 dager i papirkurv |
| Overføring til ArcGIS (`arcgis`) | Skogbruksplanen (eiendom, bestand, tiltak, veier, miljø, skader) til brukerens egen ArcGIS Online- eller Enterprise-organisasjon, på brukerens eget initiativ. Tilgangsnøkkel bare lokalt på enheten | Avtale | I ArcGIS til brukeren sletter; nøkkel til brukeren kobler fra |
| Felles læring om tømmerpriser (`tommerpriser`) | Med samtykke: kjøperfirma, kvartal, landsdel, treslag- og hogstgruppe, terrengklasse, avrundet volum og avvik i netto kr/m³ mot standardreferansen. Ikke priser, dato, eiendom, bestand eller kontaktpersoner. Ut publiseres bare kjøpernes forskjell fra snittet i gruppen, med minst 5 skogeiere bak | Samtykke | Til samtykket trekkes eller kontoen slettes; høyst 3 år |
| Overføring mellom enheter (`synk`) | Plan eller drone-rute med tilfeldig id | Brukerens initiativ | 90 dager (planer) og 14 dager (droneoppdrag) |
| Tilbudsforespørsler (`tilbud`) | Oppdrag, kontakt, mottakere, svar | Brukerens initiativ | 180 dager uten bruk |
| Deling med tømmerkjøper (`tommer`) | Utvalgte bestand, volumer, kontakt | Brukerens initiativ | Til sluttdato, senest 180 dager uten bruk |
| Nettverk og chat (`nettverk`) | Koblinger (også til en eller flere rådgivere), chatmeldinger, lest-status. Frivillig varsling (versjon 1.28): skogeierens valg og tidspunkt, og aktører som har meldt interesse | Avtale | Til koblingen eller kontoen slettes; høyst 2000 meldinger per kobling |
| Oppdrag til entreprenør (`feltoppdrag`) | Oppdraget og hele skogbruksplanen sendt til én valgt entreprenør i nettverket; entreprenørens rapport med framdrift, miljøsjekk, avvik med bilder og posisjon, navn og signatur | Avtale | Til oppdraget trekkes eller en konto slettes; høyst 1 år etter avslutning |
| Produksjonsplan for tømmer (`produksjon`) | Innkjøperens eller entreprenørens produksjonsplan: drifter, maskinlag, mottak og ordre med navn på leverandør eller skogeier, kunde og entreprenør | Avtale | Til planen tømmes eller kontoen slettes |
| Søk etter eiendommer med hogstkvantum (`hogstsok`) | Om skogeiere (også ikke-brukere): gnr/bnr og anslått hogstmodent volum fra SR16 og matrikkelen, beregnet i søkerens nettleser og ikke lagret. Om søkeren: brukernavn, tidspunkt, kommune, grense og antall treff | Berettiget interesse | Resultat lagres ikke; logg 12 måneder; reservasjoner til de trekkes tilbake |
| Tofaktor med passkey for administratorer (`tofaktor`) | Om administratorer: offentlig nøkkel, id, navn og signaturteller per passkey, hash av reservekoder, tidspunkter, og hvem som har nullstilt tofaktor. Biometri og PIN blir på enheten | Berettiget interesse (sikkerhet) | Til passkeyen fjernes, nullstilles eller kontoen slettes |
| John Deere (`jd`) | Tilgangsnøkler til Operations Center | Brukerens initiativ | Til brukeren kobler fra |
| Kart og offentlige data (`offentlig`) | Koordinater og eiendomsnummer i oppslag; IP-adressen hos leverandørene. Trehøyde fra laser og flybilder (versjon 1.39) hentes av nettleseren direkte fra Kartverkets høydedata (hoydedata.no): Kartverket ser kartutsnittet rundt bestandene og brukerens IP-adresse, slik som for kartene ellers. Trehøyde fra satellitt (Meta/WRI, versjon 1.26) og de nyeste Sentinel-2-bildene (Copernicus, versjon 1.27) hentes via SkogIQ-serveren fra AWS Open Data: AWS ser bare kartrutene og bildefilene serveren ber om. Kulturminnekartet fra Riksantikvaren hentes via serveren til kartbilde og PDF (versjon 1.30): Riksantikvaren ser bare kartutsnittet, ikke hvem som spør. Miljøfilteret (versjon 1.31): administrator velger hvilke miljødata som vises for alle, og serveren lagrer når og av hvilken administrator filteret ble endret. Serveren sjekker de offentlige miljødatakildene jevnlig med faste spørringer uten opplysninger om brukere. Eksterne miljødatatjenester som administrator legger til (versjon 1.32), hentes via serveren: tjenesten ser bare kartutsnittet eller området rundt eiendommen. Serveren godtar bare offentlige https-adresser, følger ikke omdirigeringer og avviser interne nett | Avtale | Lagres ikke av SkogIQ.ai (kartrutene bufres midlertidig i minnet, uten opplysninger om hvem som spurte) |
| Spør AI og lesing av PDF med KI (`ai`) | Spørsmål og plansammendrag til Anthropic, med brukerens egen nøkkel. Fra versjon 1.25 også hele PDF-en (virkesoppgjør, kontrakt eller tilbud) når brukeren selv velger «Les med KI» for filer som ikke kan leses i nettleseren. Fra versjon 1.33 kan administrator be KI om årsak og tiltak når en miljødatakilde feiler: bare diagnosen av tjenesten sendes (adresser, svar, lag, felt og historikk), ingen opplysninger om brukere. KI-en endrer ingenting selv | Brukerens initiativ | Lagres ikke på serveren. PDF-er leses i nettleseren og forkastes når dataene er hentet ut |
| Talegjenkjenning (`tale`) | Lyd fra mikrofonen til nettleserleverandørens talegjenkjenning (Google, Apple, Meta), bare etter ja i appen og når brukeren trykker 🎙 | Brukerens initiativ | Lagres ikke av SkogIQ.ai; leverandørens vilkår gjelder |
| Integrasjons-API (`api`) | Planer i skylagringen via API-nøkkel; nøkkelmetadata og logg over kall (uten innhold) | Avtale | Til nøkkelen trekkes tilbake / kontoen slettes; logg 1000 kall |
| SkogIQ Skogkarakter (`skogkarakter`) | Karakter A–E og poeng per område, beregnet i nettleseren fra planens data; ett øyeblikksbilde per år i planen | Avtale | Sammen med planen |
| Lagring i nettleseren (`lokal`) | Planer, kartfliser, innstillinger, økt | Avtale | På enheten |

**Dataflyt:**
- Nettleseren snakker med SkogIQ-serveren (HTTPS, Bearer-token eller HttpOnly-kapsel).
- Serveren lagrer data i JSON-filer på et Railway-volum.
- Nettleseren henter kart og fagdata direkte fra offentlige kilder. Fra versjon 1.34 gjelder det også betaverktøyet «Kulturminner i terrenget» (`kulturminner-terreng/`): høydemodell, stedsnavn og registrerte kulturminner hentes fra Kartverket (Geonorge) og Riksantikvaren for området brukeren analyserer. Analysen gjøres i nettleseren og lagres ikke. Ingen ny tredjepart og ingen ny lagring.
- Valgfrie integrasjoner: Anthropic (fra nettleseren), nettleserens talegjenkjenning (Google, Apple eller Meta, fra nettleseren), John Deere (via serveren), Resend (e-post for glemt passord, via serveren) og Valhalla hos FOSSGIS e.V. i Tyskland (kjørerute for tømmerbil, fra nettleseren, bare koordinatene til velteplass og terminal; erklæring 1.17).
- **Sikkerhetskopi** (`backup.js`): hele datamappen pakkes, komprimeres og krypteres (AES-256-GCM) én gang i døgnet. Kopiene ligger på volumet (7 stykker) og, når det er satt opp, i S3-kompatibel lagring i EU utenfor Railway (30 stykker). Nøkkelen (`BACKUP_NOKKEL`) oppbevares utenfor Railway, og kopier sendes aldri ut ukryptert.

## 3. Nødvendighet og proporsjonalitet

- **Formålsbegrensning:** Opplysningene brukes bare til å levere tjenesten. Ingen reklame, ikke salg av data og ingen profilering.
- **Dataminimering:**
  - E-post er eneste obligatoriske kontaktopplysning.
  - Profilfeltene er frivillige.
  - Katalogen i Nettverk viser aldri e-post. Rådgivere vises bare når de selv har valgt det (versjon 1.15).
  - Skogeiere kan ikke ses av andre skogeiere, og aktører kan ikke søke etter skogeiere.
  - Maskinimporten (HPR) bruker ikke førerfeltene (`OperatorDefinition`).
- **Lagringsbegrensning:**
  - Faste lagringstider for delingslenker, mellomlagre og statistikk.
  - Sletting av konto sletter skylagring, nettverk og chat med en gang.
  - «Slett alle mine data» (fra versjon 1.29) sletter planene i skyen med papirkurv og historikk, oppdrag, produksjonsplan og tømmerprisbidrag, men beholder kontoen. Andre enheter tømmer seg ved neste synkronisering.
  - Sikkerhetskopier roteres. Slettede data er borte fra dem etter høyst 30 dager.
- **Riktighet:** Brukeren retter selv profil og roller, og kan registrere målte verdier.
- **Åpenhet:** Personvernerklæringen godtas ved registrering, og på nytt ved vesentlige endringer. Godkjenningene logges.
- **Rettigheter** under Min profil:
  - innsyn og dataportabilitet (nedlasting av egne data)
  - sletting av konto
  - protest mot bruksstatistikk
- **Databehandlere og overføring:**
  - Railway lagrer i EU, men er et amerikansk selskap.
  - Resend og Anthropic er amerikanske selskaper. Overføring krever EUs standardavtaler (SCC) eller EU–US Data Privacy Framework.

## 4. Risikovurdering

**Skalaer:**
- Sannsynlighet: **L** (lav), **M** (middels), **H** (høy).
- Konsekvens for de registrerte: **L**, **M**, **H**.
- **Restrisiko** gjelder etter eksisterende tiltak.

| # | Risiko (behandling) | Eksisterende tiltak | S | K | Restrisiko |
|---|---|---|---|---|---|
| R1 | Uautorisert tilgang til konto ved gjetting eller lekket passord (`konto`) | scrypt-hash med eget salt; minst 8 tegn og ikke e-postnavnet; høyst 10 feil per IP per 15 min; signerte økter; passordbytte og sperring gjør gamle økter ugyldige; HttpOnly og Secure på informasjonskapselen. Midlertidige passord fra administrator (versjon 1.36) er tilfeldige (12 tegn), lagres bare som hash, gjelder i 7 dager, gir ingen økt før brukeren har valgt sitt eget passord, og vilkårene må godtas ved første innlogging; en administrator kan ikke lage midlertidig passord for en annen administrator uten å være hovedadministrator ; administratorer logger inn med passord og passkey (tofaktor, versjon 2.99.0), med reservekoder som engangskoder | L | M | **Lav**. En administrator uten passkey (ny eller nullstilt) setter opp passkey med passordet alene ved neste innlogging. |
| R2 | Administrator ser mer enn nødvendig (`bruk`, `profil`) | Bare administratorrollen har brukeroversikten; statistikken kan slås av av brukeren; 400 dagers lagring | L | L | **Lav**. Ingen logg over admininnsyn (T6). |
| R3 | Lekkasje av skogdata via delingslenker (`tilbud`, `tommer`) | Lange tilfeldige koder; hver mottaker ser bare sitt; sluttdato; sletting etter 180 dager uten bruk; delingen skjer bare på brukerens initiativ | L | M | **Lav**. Lenker kan videresendes. Forespørsler er ikke knyttet til kontoen og slettes ikke ved kontosletting (T4). |
| R4 | Kartlegging av skogeiere, for eksempel innkjøpere som finner hvem som har hogstmoden skog (`nettverk`, `tommer`) | Skogeiere vises ikke i katalogen; aktører når bare skogeiere som har bedt om kobling eller som de kjenner e-posten til; skogeieren styrer all deling. Varsling (versjon 1.28) er frivillig og av som standard: aktører i samme fylke ser bare kommunenavnet og hvilken rolle som mangler, aldri navn, eiendom eller skogdata; signal-id-en er tilfeldig og byttes ved ny påmelding; aktøren får vite hvem skogeieren er først når skogeieren ber om kobling | L | M | **Lav**. Se trigger 8.2. Varsling med navn, eiendom, skogdata eller hogstmodenhet, eller uten skogeierens valg, krever ny vurdering |
| R5 | Trakassering eller spam i chat (`nettverk`) | Den andre parten må godta koblingen; høyst 30 meldinger/min og 2000 tegn; koblingen kan avsluttes; administrator kan sperre kontoer | L | M | **Lav**. Mangler «Rapporter»-knapp (T5). |
| R6 | Tap av data eller manglende tilgjengelighet (`sky`) | Versjonshistorikk (10), papirkurv (30 dager), lokal kopi på enhetene, eksport av planer; daglig kryptert sikkerhetskopi på volumet og utenfor Railway (`backup.js`), gjenoppretting testet med `verktoy/gjenopprett-backup.mjs`; alle mellomlagre lagres på volumet (ikke bare i minnet) | L | M | **Lav** når lagring utenfor Railway og `BACKUP_NOKKEL` er satt. **Middels** til da (T2). Mistes nøkkelen, kan kopiene ikke leses, så den må oppbevares sikkert utenfor Railway. |
| R7 | Overføring til tredjeland og leverandørtilgang (alle) | Lagring i EU (Amsterdam); Anthropic bare med brukerens egen nøkkel; e-post bare når slått på | L | M | **Lav–middels** til databehandleravtaler er inngått (T3). Google Fonts og CDN-er ser IP-adressen (T7). Valhalla (FOSSGIS, EU) får bare koordinatene til velteplass og terminal når brukeren beregner en tømmerrute. |
| R8 | Plandata og PDF-er til KI-leverandør (`ai`) | Skjer bare når brukeren stiller et spørsmål eller velger «Les med KI», med egen nøkkel og etter Anthropics vilkår; opplyst i erklæringen. Før en PDF sendes, får brukeren beskjed om at den kan inneholde navn, adresse og kontonummer, og må bekrefte. PDF-er med tekst leses i nettleseren og sendes ikke noe sted; filene lastes aldri opp til SkogIQ-serveren | L | L | **Lav** |
| R9 | Overvåking av ansatte via GPS og sporlogg i Felt (`sky`, `lokal`) | Sporlogg startes og stoppes av brukeren, knyttes til ett tiltak, og er ingen kontinuerlig sporing | L | M | **Lav**. Arbeidsgivere som bruker Felt på ansatte, er selv ansvarlige og må informere (T8). |
| R10 | Kobling av maskindata (HPR, John Deere) til fører (`jd`) | Importen bruker ikke førerfeltene; John Deere-nøkler bare på serveren | L | M | **Lav**. Endres dette, kreves ny DPIA (8.1). |
| R11 | Injeksjon eller XSS som lekker data (alle) | Escaping av all brukertekst; `nosniff`, `X-Frame-Options`, `Referrer-Policy`; CORS begrenset til egne adresser | L | H | **Lav**. Content-Security-Policy innført (T9); utlogging tilbakekaller økten på serveren, og «Logg ut på alle enheter» finnes. |
| R12 | Ufullstendig sletting (`synk`, `tilbud`, `tommer`) | Kontosletting fjerner skylagring, nettverk og chat; mellomlagre har faste lagringstider; sikkerhetskopier roteres etter høyst 30 dager | M | L | **Lav** (T4) |
| R13 | Feil i modeller gir feil beslutninger (ikke personvern, men tillit) | Vilkårene sier at beregninger er veiledende; kilder og «beregnet/registrert» vises | M | M | Håndteres i vilkårene |
| R14 | Fritekst i tilbakemeldinger kan inneholde personopplysninger om andre (`tilbakemelding`) | Bare administrator ser tilbakemeldingene; teksten er begrenset til 3000 tegn og 10 per time; slettes med kontoen; administrator kan slette enkeltmeldinger | L | L | **Lav** |
| R15 | Skogkarakteren brukes som rangering eller profilering av skogeieren (`skogkarakter`) | Beregnes i nettleseren fra eierens egne data og vises bare for eieren; ingen sammenligning med andre og ingen visning for kjøpere, kommune eller andre; deles bare når eieren selv skriver ut karakterbeviset eller laster ned stempelet; forklarbare indikatorer, «ukjent» gir ikke minuspoeng; erklæringen 1.8 krever ny godkjenning | L | M | **Lav**. Deling uten eierens handling, sammenligning eller bruk for andre krever ny vurdering (kap. 8 punkt 2) |
| R16 | Uautorisert tilgang til en skogeiers planer via integrasjons-API-et, lekket nøkkel eller for vid tilgang (`api`) | Nøkkel opprettes bare av administrator etter avtale med brukeren og gjelder én brukers egne planer; lese- eller skrivetilgang; bare SHA-256 av hemmeligheten lagres; vises én gang; kan trekkes tilbake; 300 kall/min; alle kall logges (uten innhold); skrivinger blir ny planversjon (kan rulles tilbake fra historikken); If-Match mot overskriving; slettes med kontoen; erklæring 1.9 krever ny godkjenning | L | M | **Lav–middels**. Systemnøkler med tilgang til flere brukere, eller utlevering til nye mottakere uten brukerens avtale, krever ny vurdering og databehandleravtale |
| R18 | Hele skogbruksplanen hos en entreprenør, og entreprenørens bilder, posisjon og signatur hos skogeieren (`feltoppdrag`) | Sendes bare på skogeierens initiativ, til én entreprenør hen er koblet til i Nettverk; tilgang bare for de to partene; skogeieren kan trekke oppdraget tilbake; slettes med begge kontoer og senest ett år etter avslutning; bilder nedskalert i nettleseren; posisjon bare for avvik entreprenøren registrerer (ingen sporing); erklæring 1.16 krever ny godkjenning | L | M | **Lav**. Planen ligger også på entreprenørens telefon (lokal kopi) til oppdraget fjernes der. |
| R19 | Navn og telefon til tredjepersoner i samrådsskjema ved skogbrannfare (`sky`, `feltoppdrag`) | Bare deltakerne i samrådet og kontakten i brannvesenet, med formål brannberedskap (retningslinjene for skogsdrift i skogbrannsesongen). Skjemaet deles bare av brukeren selv (PDF), og følger med oppdraget til entreprenøren som allerede er part | L | L | **Lav**. Deltakerne kjenner til og bekrefter skjemaet selv. |
| R20 | Skogbruksplanen overføres til Esri / ArcGIS, mulig lagring utenfor EU/EØS (`arcgis`) | Skjer bare når brukeren selv kobler til og overfører, til brukerens egen organisasjon (som har egen avtale med Esri og velger region). Ingen kontaktopplysninger sendes. OAuth 2.0 med PKCE: SkogIQ ser aldri passordet, og tilgangsnøkkelen lagres bare på enheten. Data går direkte fra nettleseren, ikke via serveren. Laget er privat til brukeren deler det | L | M | **Lav**. Brukeren og organisasjonen styrer overføringen og lagringen. |
| R21 | Navn på skogeiere, kunder og entreprenører i innkjøperens eller entreprenørens produksjonsplan (`produksjon`) | Bare for brukere med rollen innkjøper eller entreprenør. Planen er privat for brukeren og deles ikke. Henting av oppdrag tar bare med eiendomsnavn og oppdragsnummer. Slettes og eksporteres med kontoen | L | L | **Lav**. Samme opplysninger som brukeren har i sitt eget ordresystem. |
| R22 | Tilbakeføring av en skogeiers tømmeroppgjør fra den felles statistikken, eller at statistikken brukes til å rangere skogeiere (`tommerpriser`) | Frivillig samtykke som kan trekkes (alt slettes). Lagres uten priser, dato, eiendom og bestand, bare med kvartal og landsdel. Publiseres bare som forskjell mellom kjøpere, avrundet til 5 kr, med minst 5 skogeiere per kjøper og minst 2 kjøpere per gruppe, og bare fra avsluttede kvartaler. Hver skogeier teller likt, ekstreme verdier kappes, og medianen brukes. Bare kjente kjøperorganisasjoner, ikke fritekst. Statistikken handler om kjøperfirmaene, ikke om skogeierne, og deles ikke med kjøperne. Publisering er av til eieren slår den på (T11) | L | L | **Lav**. Konkurranserettslig risiko (prisutveksling) er vurdert separat i `docs/tommerpriser.md`. |
| R23 | Trehøydekartet fra Meta/WRI og Sentinel-2-bildene avslører hvilke områder SkogIQ-brukere ser på, eller tjenesten misbrukes til massenedlasting (`offentlig`, `/api/trehoyde`, `/api/sentinel2`; dødvedkartet fra PathFinder og `/api/dodved` er fjernet i versjon 1.38) | Serveren henter dataene, så nettleseren kontakter ikke Meta, Copernicus eller AWS. For Sentinel-2 ser AWS bare hvilke 100 × 100 km-ruter og deler av bildefilene som leses. AWS ser bare SkogIQ-serverens adresse og hvilke kartruter (ca. 40 × 40 km filer og deler av dem) som leses, ikke bruker eller eiendom. Bare Norge, grense per IP-adresse, ingen lagring av oppslag. Dataene er åpne (CC BY 4.0) og beregnet med KI, og vises som kontroll og forslag som brukeren selv godtar | L | L | **Lav** |
| R24 | Kartlegging og rangering av skogeiere for innkjøpere og rådgivere: eiendommer med minst X m³ hogstmoden skog (`hogstsok`). Skogeierne er ikke informert direkte og er ofte ikke brukere (art. 14), og gnr/bnr kan kobles til eier via grunnboka | Bare rollene innkjøper og rådgiver (sjekkes på serveren); bare gnr/bnr, aldri navn; nedre grense 500 m³; ingen rangering (sortert på matrikkelnummer, bare med/ikke med); ingen nedlasting; resultat lagres ikke; logg over hvem, når, kommune, grense og antall treff i 12 måneder; høyst 30 søk per døgn; reservasjonsliste for skogeiere som protesterer (art. 21); informasjon i personvernerklæringen og vilkår om saklig kontakt; data fra åpne offentlige kilder | M | M | **Middels.** Dette er endringen i kapittel 8 punkt 2. Interesseavveiningen (art. 6 nr. 1 f) og informasjon etter art. 14 bør vurderes juridisk (T12) før funksjonen markedsføres. |
| R25 | Tofaktor for administratorer (`tofaktor`): en administrator blir låst ute, eller en annen administrator nullstiller tofaktor for å komme inn på kontoen | Bare offentlige nøkler lagres, ingen biometri; reservekoder lagres som hash og kan brukes én gang; nullstilling følger samme regler som passordlenker (hovedadministratorer kan ikke nullstilles av andre), logger brukeren ut og lagres med hvem og når; passordet kreves fortsatt; eieren av serveren kan nullstille via `ADMIN_TILBAKESTILL` eller slå av kravet med `ADMIN_TOFAKTOR=av` | L | L | **Lav** |
| R17 | Stemmeopptak til nettleserleverandør i USA (`tale`) | Av til brukeren sier ja i en egen dialog som forklarer hvor lyden går; lytter bare mens brukeren trykker 🎙 eller holder inne grepet; SkogIQ.ai lagrer verken lyd eller tekst; tekstfelt og forslag virker uten tale | L | M | **Lav**. Ikke særlige kategorier; stemmen brukes ikke til å identifisere noen. |
| R18 | Navn på tredjepersoner i besøksloggen for husdyrholdet (`sky`, `lokal`) | Bare navn, firma og om personen har vært i dyrerommet eller hatt dyrekontakt i utlandet; formålet er smittevern (dyrehelseforskriften), brukeren fører selv og kan slette føringer; deles ikke | L | L | **Lav**. Gården er ansvarlig for å informere besøkende om loggen. |

**Samlet restrisiko:** lav, bortsett fra **R6** (middels til lagring utenfor Railway er satt opp) og **R7/R11** (lav–middels) inntil tiltakene under er gjennomført, og **R24** (middels) til den juridiske vurderingen i T12 er gjort. Ingen restrisiko er høy, så forhåndsdrøfting med Datatilsynet (art. 36) er ikke nødvendig.

## 5. Tiltak og handlingsplan

| # | Tiltak | Risiko | Prioritet | Status |
|---|---|---|---|---|
| T1 | Tofaktor for administratorkontoer | R1 | Middels | Gjennomført (versjon 2.99.0): passkey (WebAuthn) i stedet for TOTP, med 10 reservekoder |
| T2 | Automatisk sikkerhetskopi av Railway-volumet til lagring utenfor Railway i EU, med test av gjenoppretting | R6 | Høy | Bygget (versjon 1.73.0): daglig kryptert kopi lokalt og til S3 i EU, gjenopprettingsverktøy og test. Gjenstår: opprette lagring i EU, sette `BACKUP_NOKKEL` og `BACKUP_S3_*` på Railway, og prøve en gjenoppretting |
| T3 | Inngå databehandleravtale (DPA) med Railway, og med Resend når e-post slås på | R7 | Høy | Åpen |
| T4 | Knytte tilbuds- og tømmerforespørsler til kontoen, slik at de slettes ved kontosletting og tas med i innsyn | R3, R12 | Middels | Åpen |
| T5 | «Rapporter»-knapp i chat og varsel til administrator | R5 | Lav | Åpen |
| T6 | Logg over administratorhandlinger (sperring, sletting, lenker for nytt passord) | R2 | Lav | Åpen |
| T7 | Levere skrifttyper og biblioteker fra egen server (ikke Google Fonts eller CDN) | R7 | Lav | Delvis (versjon 2.103.0): three.js, pdf.js og Anthropic-SDK ligger på egen server, jsDelivr er ikke lenger i bruk. Leaflet, Turf, QR og polygon-clipping fra unpkg (med SRI) og Google Fonts gjenstår. |
| T8 | Tekst i brukerveiledningen: arbeidsgiver må informere ansatte som bruker sporlogg | R9 | Lav | Åpen |
| T9 | Content-Security-Policy på serveren | R11 | Middels | Gjennomført (versjon 2.103.0): skript bare fra egen server og unpkg (med SRI), ingen plugins, `base-uri`/`form-action`/`frame-ancestors` låst. Fra versjon 2.103.1 er også `'unsafe-inline'` fjernet: ingen innebygde skript eller onclick-attributter. |
| T11 | Juridisk vurdering av konkurranseretten før felles tømmerprisstatistikk publiseres (`TOMMERPRISER_PUBLISER=1`) | R22 | Høy | Åpen: innsamling med samtykke er bygget (versjon 2.51.0), publisering er av |
| T12 | Juridisk vurdering av interesseavveining og informasjonsplikt (art. 14) for søket etter eiendommer med hogstkvantum, eventuelt forhåndsdrøfting med Datatilsynet (art. 36) | R24 | Høy | Åpen: tiltakene i R24 er bygget (versjon 1.40) |
| T10 | Fylle ut behandlingsansvarlig (`ANSVARLIG`) med navn, organisasjonsnummer og e-post | Åpenhet | Høy | Navn og e-post er gjennomført (versjon 1.72.1); organisasjonsnummer legges inn når foretak er etablert |

## 6. Rådføring

- **Personvernombud:** ikke pålagt (art. 37). Ingen kjernevirksomhet med storskala overvåking eller særlige kategorier.
- **Registrerte:** Erklæringen godtas av alle brukere, og tilbakemeldinger tas imot via administrator. Ved store endringer bør et utvalg brukere spørres, for eksempel et skogeierandelslag.

## 7. Konklusjon

Behandlingen gir ikke høy risiko for de registrertes rettigheter og friheter. Det forutsetter at dagens tiltak opprettholdes og at handlingsplanen følges. Høyest prioritet har T2 og T3. Behandlingen kan fortsette.

## 8. Når DPIA-en må gjøres på nytt

Vurderingen skal oppdateres, og vil trolig bli **påkrevd**, hvis noe av dette innføres:

1. **Maskindata knyttet til fører:** førernavn eller ID, arbeidstid eller produktivitet per person (HPR `OperatorDefinition`, John Deere).
2. **Profilering eller rangering av skogeiere** for innkjøpere eller entreprenører (søket etter eiendommer med hogstkvantum, versjon 1.40, er vurdert i R24 og T12), for eksempel «skogeiere med hogstmoden skog nær deg» eller anbefalinger og leads. SkogIQ Skogkarakter (versjon 1.8) er vurdert som egenvurdering med lav risiko (R15) så lenge den bare vises for eieren og deles på eierens eget initiativ. Skal karakteren vises for andre, sammenlignes mellom eiendommer eller brukes av kjøpere, kommuner eller sertifiseringsorgan uten eierens handling, må DPIA-en vurderes på nytt. Felles læring om tømmerpriser (versjon 1.24) rangerer kjøperfirmaene, ikke skogeierne, og er vurdert i R22.
3. **KI på serveren** med SkogIQ.ai sin nøkkel og brukernes data, eller KI som tar avgjørelser.
4. **Kontinuerlig posisjonssporing** av personer eller maskiner.
5. **Stor skala**, for eksempel avtaler med skogeierandelslag eller kommuner som omfatter mange tusen skogeiere, eller import av eierregistre.
6. **Nye tredjeparter** som mottar personopplysninger, eller lagring utenfor EU/EØS. Integrasjons-API-et (versjon 1.9) gir bare tilgang til én brukers egne planer etter avtale med brukeren (R16). Overføringen til ArcGIS (versjon 1.21) er vurdert i R20: den skjer bare når brukeren selv kobler til, til brukerens egen organisasjon, og uten kontaktopplysninger. Den utløser derfor ikke krav om full DPIA. Nøkler som gir tilgang til flere brukeres data, for eksempel for skogeierandelslag, krever ny DPIA-vurdering og databehandleravtale. Talegjenkjenning hos SkogIQ-lederen (versjon 1.13) sender lyd til nettleserleverandøren bare etter ja fra brukeren og lagres ikke av SkogIQ.ai (R17).
7. **Særlige kategorier** eller opplysninger om barn.
8. **Vesentlige endringer** i vilkår og personvernerklæring, det vil si ny `VILKAR.versjon` med `kreverGodkjenning`.

Endres erklæringen (`VILKAR.versjon`), skal tabellen øverst oppdateres. Testene sjekker at versjonen her er lik `js/personvern.js`, og at alle behandlingene er med.

## 9. Godkjenning

| Rolle | Navn | Dato | Signatur |
|---|---|---|---|
| Behandlingsansvarlig | Trond Harald Sand | | |
| Utarbeidet av | Utviklingsteamet (utkast) | 2026-11-11 | |
