// Brukervilkår og personvernerklæring for SkogIQ.ai: én kilde for teksten (personvern.html, innloggingssiden,
// godkjenningsdialogen i appen) og for serveren (gjeldende versjon som må godtas).
//
// HOLD DENNE OPPDATERT: Ny funksjon som lagrer, deler eller sender personopplysninger (nye /api-stier, nye
// tredjeparter, ny lagringstid) skal føres inn i BEHANDLINGER eller TREDJEPARTER. Testene stopper endringer som
// ikke er ført inn:
//   * hver /api-sti på serveren må tilhøre en behandling (api-listene under)
//   * innholdet har en sjekksum per versjon i tests/run.mjs. Endres teksten, må VILKAR.versjon økes.
// Settes VILKAR.kreverGodkjenning til den nye versjonen, må alle brukere godta på nytt ved neste innlogging.
// Brukes ved vesentlige endringer: nye formål, nye mottakere eller lengre lagring. Små språkendringer krever det ikke.

export const VILKAR = { versjon: '1.42', dato: '2026-12-26', kreverGodkjenning: '1.40' };

// Behandlingsansvarlig. Fylles ut av eieren av tjenesten (navn, organisasjonsnummer og e-post for personvern).
export const ANSVARLIG = { navn: 'Trond Harald Sand (SkogIQ.ai)', orgnr: '', epost: 'trond@strafferunden.no', adresse: '' };

// Behandlingsgrunnlag etter personvernforordningen (GDPR) artikkel 6 nr. 1.
export const GRUNNLAG = {
  avtale: 'Avtale (art. 6 nr. 1 b): nødvendig for å levere tjenesten du har registrert deg for',
  interesse: 'Berettiget interesse (art. 6 nr. 1 f): drift, sikkerhet og forbedring av tjenesten. Du kan protestere',
  forpliktelse: 'Rettslig forpliktelse (art. 6 nr. 1 c)',
  initiativ: 'Avtale (art. 6 nr. 1 b): skjer bare når du selv velger å bruke funksjonen',
  samtykke: 'Samtykke (art. 6 nr. 1 a): frivillig, og du kan trekke det tilbake når som helst',
};

// Hva SkogIQ.ai behandler, hvorfor, hvor lenge og hvem som får det. api = /api-stiene som hører til (se testene).
export const BEHANDLINGER = [
  { id: 'konto', navn: 'Konto og innlogging', formaal: 'Gi deg en egen konto, holde deg innlogget og la deg bytte passord. En administrator kan også invitere deg: da oppretter administratoren kontoen med brukernavnet ditt (e-post eller kort brukernavn), navn og roller, og gir deg et midlertidig passord som du bytter til ditt eget første gang du logger inn.',
    opplysninger: 'E-postadresse (brukernavn), navn, passord (bare som scrypt-hash med eget salt), roller, når du registrerte deg og sist logget inn, og hvilken versjon av vilkårene du har godtatt og når.',
    grunnlag: 'avtale', lagring: 'Til kontoen slettes. Lenker for nytt passord gjelder i 1 time (24 timer når administrator lager dem). Et midlertidig passord fra administrator gjelder i 7 dager og lagres bare som hash; administrator ser det bare idet det lages.',
    mottakere: 'Ingen. Driftsleverandøren lagrer dataene (se Tredjeparter). E-post for glemt passord sendes via Resend når e-post er slått på.',
    api: ['/api/logginn', '/api/loggut', '/api/meg', '/api/registrer', '/api/glemt', '/api/tilbakestill', '/api/passord', '/api/samtykke', '/api/konto'] },
  { id: 'tofaktor', navn: 'Tofaktor med passkey (administratorer)', formaal: 'Beskytte administratorkontoene, som har tilgang til brukerlisten og innstillingene, ved at innlogging krever både passord og en passkey på administratorens egen enhet.',
    opplysninger: 'For hver passkey: den offentlige nøkkelen, en tilfeldig id, et navn du selv velger (f.eks. «Mac»), signaturtelleren og når den ble lagt til og sist brukt. Reservekodene lagres bare som hash. Fingeravtrykk, ansikt og PIN forlater aldri enheten din – SkogIQ.ai får dem aldri. Hvis en annen administrator nullstiller tofaktor for deg, lagres hvem og når.',
    grunnlag: 'interesse', lagring: 'Til du fjerner passkeyen, den nullstilles, eller kontoen slettes. Brukte reservekoder slettes med en gang.',
    mottakere: 'Ingen. Andre administratorer ser bare hvor mange passkeys du har.', api: ['/api/tofaktor', '/api/konto/tofaktor'] },
  { id: 'profil', navn: 'Profil', formaal: 'Tilpasse løsningen til rollen din, fylle ut skjemaer og rapporter, og gi «Spør AI» bakgrunn.',
    opplysninger: 'Det du selv fyller ut: telefon, gård eller foretak, organisasjonsnummer, adresse, kommune, skogeierandelslag, en kort tekst om gården og eventuelt et profilbilde (beskåret og nedskalert i nettleseren). Rådgivere oppgir også hva slags rådgiver de er, en kort beskrivelse og om skogeiere og gårdbrukere kan finne dem i Nettverk.',
    grunnlag: 'avtale', lagring: 'Til du endrer det, eller kontoen slettes. Et byttet eller fjernet profilbilde slettes med en gang.', mottakere: 'Ingen. Navn, foretak, kommune, roller og profilbilde vises i Nettverk for dem du er koblet til, og i katalogen for innkjøpere og entreprenører. Rådgivere vises i katalogen med rådgivertype og beskrivelse bare når de selv har valgt det. Profilbildet kan bare hentes av innloggede brukere.', api: ['/api/bilde'] },
  { id: 'bruk', navn: 'Bruksstatistikk', formaal: 'Se hvilke deler av løsningen som brukes, rette feil og prioritere videre utvikling. Administrator ser statistikken.',
    opplysninger: 'Per dag: antall sidevisninger og serverkall, aktive minutter og hvilke faner du har åpnet, og når du sist var aktiv. Innloggede brukere ser bare hvor mange som har vært aktive siste døgn og akkurat nå («Skogen siste døgn»), og antall aktive og registrerte brukere per måned – aldri navn. Ingen sporing på tvers av nettsteder og ingen reklame.',
    grunnlag: 'interesse', lagring: '400 dager.', mottakere: 'Ingen.', api: ['/api/bruk', '/api/admin', '/api/skogen'] },
  { id: 'tilbakemelding', navn: 'Tilbakemeldinger og forslag', formaal: 'Ta imot ros, feilmeldinger og forbedringsforslag, ha en samtale med deg om dem og forbedre SkogIQ.ai.',
    opplysninger: 'Stjerner (1–5), type, teksten du skriver, hvilken del av appen du var i, appversjon, navnet ditt og e-postadressen (brukernavnet), og samtalen med administrator: meldingene begge veier, statusendringer og når meldingene er lest.',
    grunnlag: 'initiativ', lagring: 'Til du sletter kontoen, eller administrator sletter tilbakemeldingen.', mottakere: 'Bare administrator.', api: ['/api/tilbakemelding'] },
  { id: 'sky', navn: 'Skylagring av skogbruksplaner', formaal: 'Lagre planene dine på serveren, slik at de er tilgjengelige på alle enhetene dine.',
    opplysninger: 'Skogbruksplanene med eiendom, bestand, tiltak, notater, bilder og sporlogger du har lagt inn, verdivurderingen (landbrukstakst) med bygninger, rettigheter og eventuell kjøpesum, og EUDR-dokumentasjon (navn, adresse, e-post og eventuelt EORI-nummer, og navn, adresse og e-post til tømmerkjøpere du registrerer leveranser til), og journalene for husdyrholdet (legemiddeljournal og Mattilsynet-journalene, der besøksloggen har navn og firma på besøkende i dyrerommet), samrådsskjema ved skogbrannfare i hogstoppdrag (navn, firma og telefon til deltakerne og kontakten i brannvesenet), og virkesoppgjør, tømmerkontrakter og tilbud du registrerer under Tømmersalg (kjøper, dato, volum og priser per sortiment og driftskostnad).',
    grunnlag: 'avtale', lagring: 'Til du sletter planen. De 10 siste versjonene tas vare på, og slettede planer ligger 30 dager i papirkurven.',
    mottakere: 'Ingen, med mindre du selv deler (se Tilbud, Tømmerkjøper og Nettverk).', api: ['/api/sky'] },
  { id: 'tommerpriser', navn: 'Felles læring om tømmerpriser', formaal: 'Gi alle skogeiere et tydeligere råd om hvilken tømmerkjøper som gir best netto, ut fra sammenstilte virkesoppgjør fra skogeiere som har samtykket.',
    opplysninger: 'Bare når du har samtykket under Tømmersalg: for hvert virkesoppgjør og hver kontrakt med en kjent kjøperorganisasjon lagres kjøperen, kvartal, landsdel, treslag- og hogstgruppe, terrengklasse (lett eller krevende), volum avrundet til 10 m³ og hvor mye netto per m³ var over eller under SkogIQ sin standardreferanse. Prisene, nøyaktig dato, eiendom, bestand og kontaktpersoner lagres ikke. Samtykket lagres med dato.',
    grunnlag: 'samtykke', lagring: 'Til du trekker samtykket eller sletter kontoen. Oppgjør eldre enn 3 år slettes automatisk.',
    mottakere: 'Andre innloggede brukere ser bare sammenstilt statistikk: hvor mye en kjøper ligger over eller under snittet av kjøperne i samme gruppe, avrundet til 5 kr, med minst 5 skogeiere bak hvert tall og minst 2 kjøpere i gruppen, og bare fra avsluttede kvartaler. Statistikken vises først når SkogIQ.ai har slått den på. Ingen ser enkeltoppgjør, prisnivå eller hvem som har bidratt. Tallene deles ikke med tømmerkjøperne.', api: ['/api/tommerpriser'] },
  { id: 'synk', navn: 'Overføring mellom enheter', formaal: 'Flytte en plan mellom PC og SkogIQ Felt med en kort kode, og sende droneoppdrag til fjernkontrollen.',
    opplysninger: 'Planen eller droneruten som overføres, med en tilfeldig id.', grunnlag: 'initiativ',
    lagring: 'Planer: 90 dager uten bruk. Droneoppdrag: 14 dager. Koder: 15 minutter.', mottakere: 'Bare enhetene du kobler til.', api: ['/api/plan', '/api/plankobling', '/api/kontroller', '/api/kobling'] },
  { id: 'tilbud', navn: 'Tilbudsforespørsler', formaal: 'Sende forespørsel om tilbud på et oppdrag til utførere du velger, og ta imot svarene.',
    opplysninger: 'Oppdraget (område, tiltak, frister og vilkår), kontaktinformasjonen du oppgir, og navnet og e-postadressen til mottakerne du velger. Svarene fra mottakerne, og begrunnelsen når en mottaker svarer «ikke aktuelt». Når mottakeren er en innkjøper eller entreprenør du er koblet til i nettverket, leveres forespørselen i SkogIQ.ai, og det sendes automatiske meldinger i chatten mellom dere (ny forespørsel, svar eller «ikke aktuelt», og påminnelse to dager før svarfristen).',
    grunnlag: 'initiativ', lagring: '180 dager uten bruk.', mottakere: 'Mottakerne du velger. Hver mottaker ser bare forespørselen og sitt eget svar.', api: ['/api/tilbud'] },
  { id: 'tommer', navn: 'Deling med tømmerkjøper', formaal: 'Dele utvalgte bestand og volumer med en tømmerkjøper, som kan svare med pris eller anslag.',
    opplysninger: 'Det du velger å dele: eiendom, bestand, volumer og kart, og kontaktinformasjonen din.',
    grunnlag: 'initiativ', lagring: 'Til lenken utløper (du velger dato), og senest 180 dager uten bruk.', mottakere: 'Tømmerkjøperne du sender lenken til.', api: ['/api/tommer'] },
  { id: 'feltoppdrag', navn: 'Oppdrag til entreprenør (SkogIQ Entreprenør)', formaal: 'Sende et oppdrag som skogeieren har tildelt, til en entreprenør hen er koblet til i Nettverk, slik at entreprenøren kan gjennomføre det i feltløsningen og rapportere tilbake.',
    opplysninger: 'Oppdraget og hele skogbruksplanen for eiendommen slik den var da skogeieren sendte den (eiendom, eier, bestand, tiltak, miljødata og kart), navnet til skogeieren og entreprenøren, og rapporten fra entreprenøren: framdrift og mengder, miljøsjekk, avvik med beskrivelse, bilder og posisjon, timer, navn og signatur ved ferdigmelding. Samrådsskjema ved skogbrannfare følger med oppdraget, med navn og telefon til deltakerne.',
    grunnlag: 'avtale', lagring: 'Til oppdraget trekkes tilbake eller kontoen til en av partene slettes, og høyst ett år etter at oppdraget er godkjent eller trukket.',
    mottakere: 'Bare entreprenøren skogeieren velger, og bare så lenge dere er koblet i Nettverk når oppdraget sendes. Skogeieren ser rapporten. Ikke andre brukere.', api: ['/api/feltoppdrag'] },
  { id: 'produksjon', navn: 'Produksjonsplan for tømmer (SkogIQ Produksjon)', formaal: 'La innkjøpere og entreprenører planlegge hogst, terrengtransport, velteplass, tømmerbil og leveranser til mottak, og ha den samme planen på flere enheter.',
    opplysninger: 'Produksjonsplanen brukeren legger inn: drifter med navn, koordinater, volum og datoer, maskinlag, tømmerbiler, mottak med kvoter, og ordre (innkjøps-, salgs- og produksjonsordre) med ordrenummer, leverandør eller skogeier, kunde og entreprenør. Drifter som hentes fra SkogIQ-oppdrag, får eiendomsnavnet og oppdragsnummeret.',
    grunnlag: 'avtale', lagring: 'Til brukeren tømmer planen, eller kontoen slettes. En kopi ligger i nettleseren på enhetene der planen er åpnet.',
    mottakere: 'Ingen. Bare brukeren selv ser planen.', api: ['/api/produksjon'] },
  { id: 'hogstsok', navn: 'Søk etter eiendommer med hogstkvantum (kommuneanalysen)', formaal: 'La innkjøpere og rådgivere finne eiendommer i en kommune der den hogstmodne skogen til sammen har minst et valgt volum, slik at de kan tilby skogeieren hogst eller rådgivning. Loggen brukes til å kontrollere at søket brukes riktig.',
    opplysninger: 'Om skogeiere (også de som ikke bruker SkogIQ.ai): gårds-, bruks- og festenummer og et anslag over hogstmodent volum, areal og treslag på eiendommen. Alt hentes fra åpne data (SR16 fra NIBIO og Kartverkets matrikkel) i nettleseren til den som søker, og lagres ikke på serveren. Eiernavn hentes aldri. Om den som søker: brukernavn, tidspunkt, kommune, valgt grense og antall treff – ikke hvilke eiendommer som ble funnet.',
    grunnlag: 'interesse', lagring: 'Søkeresultatet lagres ikke og kan ikke lastes ned. Loggen over søk lagres i 12 måneder, eller til kontoen slettes. Reservasjoner gjelder til skogeieren trekker dem tilbake.',
    mottakere: 'Bare brukere med rollen innkjøper eller rådgiver kan søke, og de ser bare matrikkelnummer og anslått volum. Administrator ser loggen. Skogeiere kan protestere og reservere seg mot søket ved å kontakte SkogIQ.ai (se Behandlingsansvarlig) – eiendommen tas da aldri med.', api: ['/api/hogstsok'] },
  { id: 'nettverk', navn: 'Nettverk og chat', formaal: 'Koble skogeiere og gårdbrukere med innkjøpere, entreprenører og rådgivere, og la dem skrive til hverandre i SkogIQ.ai. En skogeier kan knytte seg til flere rådgivere.',
    opplysninger: 'Koblingene dine (hvem, rolle, status og tidspunkter) og chatmeldingene med tidspunkt og når de ble lest. Innkjøpere og entreprenører vises i en katalog med navn, foretak, kommune og roller, aldri e-post. Rådgivere vises der med rådgivertype og beskrivelse bare når de selv har valgt det – ellers inviterer de kundene sine selv. Velger en skogeier varsling, lagres valget og tidspunktet, og hvilke aktører som har meldt interesse.',
    grunnlag: 'avtale', lagring: 'Til koblingen eller kontoen slettes. Høyst 2000 meldinger per kobling (de eldste slettes først).',
    mottakere: 'Den du er koblet til, ser meldingene i samtalen deres. Skogeiere ser ikke andre skogeiere, og aktører kan ikke søke etter skogeiere. Har du valgt varsling og mangler en kommune der du har skog innkjøper eller entreprenør, får innkjøpere og entreprenører i samme fylke vite at det finnes en skogeier i kommunen – aldri navnet ditt eller andre opplysninger om deg. Melder en aktør interesse, ser du aktørens navn og foretak. Aktøren får vite hvem du er først når du ber om kobling.', api: ['/api/nettverk'] },
  { id: 'jd', navn: 'John Deere Operations Center', formaal: 'Hente maskindata (HPR og sporlogger) fra John Deere når du kobler til kontoen din der.',
    opplysninger: 'Tilgangsnøkler (tokens) fra John Deere og hvilken organisasjon du har gitt tilgang til.', grunnlag: 'initiativ',
    lagring: 'Til du kobler fra.', mottakere: 'Deere & Company (USA) – dataene hentes derfra etter din innlogging hos John Deere.', api: ['/api/jd'] },
  { id: 'offentlig', navn: 'Kart og offentlige data', formaal: 'Vise kart, eiendomsgrenser, skogdata, vær, flom og andre fagdata for eiendommen din.',
    opplysninger: 'Kartutsnitt, koordinater og eiendomsnummer som slås opp. Nettleseren sender IP-adressen din til leverandørene, slik den gjør for alle nettsider.',
    grunnlag: 'avtale', lagring: 'SkogIQ.ai lagrer ikke oppslagene. Leverandørene har egne regler for logger.',
    mottakere: 'Offentlige kilder som Kartverket, NIBIO, Meteorologisk institutt, NVE, Miljødirektoratet, Artsdatabanken (artsfunn og rødliste), Statens vegvesen og Riksantikvaren. Trehøyde fra laser og flybilder hentes av nettleseren din direkte fra Kartverkets høydedata (hoydedata.no): Kartverket ser kartutsnittet rundt bestandene og IP-adressen din. Høyden per bestand lagres i planen din. Vær- og flomdata fra NVE hentes via SkogIQ-serveren. Skadevarselet for skog (alle kommuner, de neste 5 døgnene) lages på SkogIQ-serveren fra NIBIO, Meteorologisk institutt og Kartverket, uten opplysninger om deg. Trehøyde fra satellitt (Meta og World Resources Institute) og de nyeste satellittbildene fra Sentinel-2 (Copernicus) hentes via SkogIQ-serveren fra Amazon Web Services: de ser bare hvilke kartruter og bildefiler serveren ber om, ikke hvem du er eller hvilken eiendom det gjelder. Kulturminnekartet fra Riksantikvaren hentes via SkogIQ-serveren når du lager kartbilde eller PDF: Riksantikvaren ser bare kartutsnittet, ikke hvem du er. Hvilke miljødata som vises (naturtyper, arter, kulturminner, artsfunn og annet), bestemmer administrator i et felles miljøfilter. Appen henter filteret fra SkogIQ-serveren uten opplysninger om deg. Serveren sjekker de offentlige miljødatakildene jevnlig med faste spørringer, uten opplysninger om brukere. Når filteret endres, lagres tidspunktet og hvilken administrator som endret det. Administrator kan også legge til eksterne miljødatatjenester (for eksempel kart fra kommunen eller andre etater). De hentes via SkogIQ-serveren: tjenesten ser bare kartutsnittet eller området rundt eiendommen, ikke hvem du er. Betaverktøyet «Kulturminner i terrenget» henter høydemodellen (laserdata), stedsnavn og registrerte kulturminner direkte fra Kartverket (Geonorge) og Riksantikvaren i nettleseren din: de ser området du analyserer, ikke hvem du er. Analysen gjøres i nettleseren og lagres ikke.', api: ['/api/nve', '/api/skadevarsel', '/api/trehoyde', '/api/sentinel2', '/api/kulturminner', '/api/miljofilter', '/api/miljodata'] },
  { id: 'ai', navn: 'Spør AI, SkogIQ-lederen og lesing av PDF med KI', formaal: 'Svare på spørsmål om skogbruksplanen din – i «Spør AI» og fra SkogIQ-lederen i den virtuelle skogen – og lese virkesoppgjør, kontrakter og tilbud (PDF) som ikke kan leses i nettleseren, når du selv velger det under Tømmersalg.',
    opplysninger: 'Spørsmålet ditt og et sammendrag av planen (eiendom, bestand, tiltak, økonomi og profilteksten om gården). Fra SkogIQ-lederen også hvilket bestand du står i, helning og markfuktighet der. Uten AI-nøkkel svarer lederen fra planens data i nettleseren, og ingenting sendes. Ved lesing av PDF med KI: hele dokumentet du velger, som kan inneholde navn, adresse og kontonummer. PDF-er som kan leses i nettleseren, sendes ikke noe sted, og SkogIQ.ai lagrer ingen av filene. Administrator kan også be KI om årsak og tiltak når en miljødatakilde feiler: da sendes bare diagnosen av tjenesten (adresser, svar, lag, felt og historikk fra overvåkingen), ingen opplysninger om brukere.',
    grunnlag: 'initiativ', lagring: 'SkogIQ.ai lagrer ikke samtalen på serveren. Nøkkelen din lagres bare i nettleseren.',
    mottakere: 'Anthropic (USA), direkte fra nettleseren med din egen API-nøkkel, etter Anthropics vilkår. Brukes bare når du selv stiller et spørsmål eller velger «Les med KI» (eller, for administrator, «Spør KI» i diagnosen av en miljødatakilde).', api: [] },
  { id: 'tale', navn: 'Talegjenkjenning hos SkogIQ-lederen', formaal: 'Gjøre om spørsmål du sier til SkogIQ-lederen i den virtuelle skogen (også med VR-briller) til tekst.',
    opplysninger: 'Lyden fra mikrofonen mens du holder inne eller har trykket 🎙. Teksten behandles videre som et vanlig spørsmål (se «Spør AI og SkogIQ-lederen»).',
    grunnlag: 'initiativ', lagring: 'SkogIQ.ai lagrer verken lyd eller tekst. Nettleserleverandøren behandler lyden etter sine egne vilkår.',
    mottakere: 'Nettleserleverandøren sin talegjenkjenning, direkte fra nettleseren: Google (Chrome, Edge, Android), Apple (Safari) eller Meta (Quest-nettleseren). Brukes bare når du har sagt ja og selv trykker 🎙 eller holder inne grepet.', api: [] },
  { id: 'api', navn: 'Integrasjons-API (API-nøkler)', formaal: 'La et system du bruker – for eksempel regnskap, skogeierandelslag, entreprenør eller eget fagsystem – hente og oppdatere dine skogbruksplaner (bestand, tiltak, oppdrag, registreringer og beregninger) automatisk.',
    opplysninger: 'Planene dine i skylagringen, slik de er. For hver nøkkel: navn, hvilken bruker den gjelder, tilgang (lese eller lese og skrive), når den ble laget og av hvilken administrator, og når den sist ble brukt. For hvert kall: tid, nøkkel, metode, adresse og status (ikke innholdet). Selve nøkkelen lagres bare som en kryptografisk sjekksum.',
    grunnlag: 'avtale', lagring: 'Nøkler til de trekkes tilbake eller kontoen slettes. De siste 1000 kallene logges.',
    mottakere: 'Systemet som har fått nøkkelen. En nøkkel opprettes bare av administrator etter avtale med deg, gjelder bare dine egne planer, og kan trekkes tilbake når som helst. Skrivinger lagres som ny versjon av planen.', api: ['/api/v1', '/api/admin/apinokler'] },
  { id: 'skogkarakter', navn: 'SkogIQ Skogkarakter (egenvurdering)', formaal: 'Gi deg en karakter (A–E) for hvor godt og bærekraftig skogeiendommen drives, med forslag til forbedringer og utvikling over tid.',
    opplysninger: 'Beregnes fra opplysningene i planen din (bestand, tiltak og status, miljøregistreringer, PEFC-sjekklister, artsfunn og skader). Karakteren og ett øyeblikksbilde per år lagres i planen.',
    grunnlag: 'avtale', lagring: 'Sammen med planen, til du sletter den.',
    mottakere: 'Ingen. Karakteren beregnes i nettleseren og vises bare for deg. Den brukes ikke til å rangere eller sammenligne skogeiere. Den deles bare når du selv skriver ut karakterbeviset eller laster ned stempelet.', api: [] },
  { id: 'arcgis', navn: 'Overføring til ArcGIS (Esri)', formaal: 'Overføre skogbruksplanen til din egen organisasjon i ArcGIS Online eller ArcGIS Enterprise, når du selv kobler til og velger å overføre, slik at du kan bruke den i ArcGIS Pro, Field Maps og andre ArcGIS-verktøy.',
    opplysninger: 'Skogbruksplanen for eiendommen: eiendomsnavn, gnr/bnr og kommune, bestand med skogdata, tiltak, veier og punkter, miljøfigurer og registrerte skader. Ikke navn, e-post eller annen kontaktinformasjon. Innloggingen hos ArcGIS (tilgangsnøkkel) lagres bare på enheten din, aldri hos SkogIQ.ai.',
    grunnlag: 'avtale', lagring: 'I ArcGIS: til du sletter laget i din ArcGIS-organisasjon. På enheten: til du kobler fra ArcGIS. SkogIQ-serveren lagrer bare adressen til laget i planen din.',
    mottakere: 'Esri (ArcGIS Online) eller din organisasjons egen ArcGIS Enterprise-portal. Dataene går direkte fra nettleseren din til ArcGIS, ikke via SkogIQ-serveren. Esri og din organisasjon er ansvarlige for behandlingen i ArcGIS.', api: ['/api/arcgis'] },
  { id: 'lokal', navn: 'Lagring i nettleseren', formaal: 'Bruke appen uten nett og huske innstillinger.',
    opplysninger: 'Planer, kartfliser, innstillinger og innloggingsøkt lagres på enheten din (IndexedDB, localStorage og én informasjonskapsel for innloggingen). Kobler du til ArcGIS, lagres tilgangsnøkkelen dit også.',
    grunnlag: 'avtale', lagring: 'Til du logger ut, sletter planen eller tømmer nettleseren.',
    mottakere: 'Ingen. Bare strengt nødvendige informasjonskapsler (ekomloven § 3-15), derfor ikke samtykke til informasjonskapsler.', api: [] },
];

// Leverandører som behandler data på vegne av SkogIQ.ai (databehandlere), eller som nettleseren henter innhold fra.
export const TREDJEPARTER = [
  { navn: 'Railway Corporation', rolle: 'Drift av serveren og lagring av data (databehandler)', land: 'Serveren og lagringen er i Railway sin region i Amsterdam (EU). Selskapet er amerikansk, og overføring er sikret med EUs standardavtaler (SCC).' },
  { navn: 'Lagring av sikkerhetskopier', rolle: 'Krypterte sikkerhetskopier av dataene på serveren, utenfor Railway (databehandler). Kopiene krypteres med en nøkkel bare SkogIQ.ai har, før de sendes ut', land: 'S3-kompatibel lagring i EU/EØS.' },
  { navn: 'Esri (ArcGIS Online)', rolle: 'Mottar skogbruksplanen bare når du selv kobler til ArcGIS og overfører den, til din egen ArcGIS-organisasjon. Bruker du ArcGIS Enterprise, går dataene til din organisasjons egen portal i stedet.', land: 'Esri er amerikansk. Hvor dataene lagres i ArcGIS Online, avhenger av regionen til din ArcGIS-organisasjon (USA eller EU), og er regulert av avtalen mellom organisasjonen din og Esri.' },
  { navn: 'GitHub (Microsoft)', rolle: 'Leverer selve appen (filene) fra github.io', land: 'USA/EU. Ser IP-adressen din. Data om skogen din sendes ikke dit.' },
  { navn: 'Resend', rolle: 'Sender e-post for glemt passord, når e-post er slått på (databehandler)', land: 'USA, EUs standardavtaler (SCC).' },
  { navn: 'unpkg og Google Fonts', rolle: 'Programbiblioteker (kartet og kartverktøy, med integritetssjekk) og skrifttyper som nettleseren henter', land: 'Globale nettverk. Ser IP-adressen din.' },
  { navn: 'Anthropic', rolle: 'Spør AI og lesing av PDF med KI, bare med din egen API-nøkkel', land: 'USA.' },
  { navn: 'FOSSGIS e.V. (Valhalla, OpenStreetMap)', rolle: 'Beregner kjøreruten for tømmerbilen fra velteplassen til terminalen (Veier › Tømmertransport), bare når du trykker «Beregn». Får koordinatene til velteplassen og terminalen og bilens mål – ikke navn eller annen informasjon om deg.', land: 'Tyskland (EU). Ser IP-adressen din.' },
  { navn: 'Nettleserens talegjenkjenning (Google, Apple, Meta)', rolle: 'Gjør tale til tekst hos SkogIQ-lederen, bare når du har sagt ja og trykker 🎙', land: 'USA. Etter nettleserleverandørens vilkår.' },
  { navn: 'Deere & Company', rolle: 'John Deere Operations Center, bare når du kobler til', land: 'USA.' },
  { navn: 'Meta og World Resources Institute, og Copernicus Sentinel-2 (via Amazon Web Services)', rolle: 'Åpent trehøydekart fra satellitt (CC BY 4.0) og de nyeste satellittbildene fra Sentinel-2 (Copernicus, ESA, åpne data). SkogIQ-serveren henter kartrutene og bildefilene fra AWS Open Data. Ingen opplysninger om deg eller eiendommen sendes, bare hvilke kartruter og deler av bildefilene som trengs.', land: 'USA/globalt (AWS). Ser bare SkogIQ-serverens adresse.' },
  { navn: 'Offentlige kartkilder', rolle: 'Kartverket, NIBIO, MET, NVE, Miljødirektoratet, Artsdatabanken, Statens vegvesen, Riksantikvaren m.fl.', land: 'Norge.' },
];

export const RETTIGHETER = [
  ['Innsyn og dataportabilitet', 'Under Min profil → Personvern kan du laste ned alle opplysningene SkogIQ.ai har om deg som en JSON-fil. Planene eksporterer du fra appen.'],
  ['Retting', 'Endre navn, kontaktinformasjon og roller under Min profil.'],
  ['Sletting', 'Under Min profil → Personvern kan du slette kontoen. Da slettes profilen, skylagrede planer, koblinger og chatmeldinger og bruksstatistikken din med en gang. Vil du beholde kontoen, kan du i stedet velge «Slett alle mine data» (under Planer eller Min profil → Personvern): da slettes alle planene dine i skyen (også papirkurven og tidligere versjoner) og på enheten, oppdrag, produksjonsplanen og bidragene til felles tømmerpriser, mens kontoen, profilen og nettverket beholdes. Krypterte sikkerhetskopier slettes fortløpende og er borte etter høyst 30 dager.'],
  ['Protest', 'Under Min profil → Personvern kan du slå av bruksstatistikken for kontoen din. Da slettes også statistikken som er samlet inn. Eier du skog og vil ikke at eiendommen skal kunne vises i søket etter eiendommer med hogstkvantum, kan du reservere deg ved å sende kommune og gårds- og bruksnummer til e-postadressen under Behandlingsansvarlig – du trenger ikke være bruker.'],
  ['Klage', 'Du kan klage til Datatilsynet (datatilsynet.no) hvis du mener vi behandler opplysningene dine i strid med regelverket.'],
];

export const VILKAAR = [
  ['Tjenesten', 'SkogIQ.ai er et verktøy for skogbruksplanlegging, skogsdrift og samarbeid mellom skogeiere, entreprenører og innkjøpere. Funksjoner kan endres, legges til eller fjernes.'],
  ['Beregninger er veiledende', 'Prognoser, volum, verdier, tilvekst, driftsveier, skiltplaner, kart og AI-svar bygger på modeller og offentlige data med usikkerhet. De erstatter ikke befaring i felt, fagkyndige vurderinger eller lovpålagte søknader og meldinger. Du er selv ansvarlig for beslutningene du tar.'],
  ['Ditt innhold', 'Du eier dataene du legger inn. Du gir SkogIQ.ai rett til å lagre og behandle dem for å levere tjenesten, og ikke til noe annet. Du skal ha rett til å bruke dataene du laster opp og deler.'],
  ['Søk etter eiendommer med hogstkvantum', 'Innkjøpere og rådgivere som bruker søket, skal ta kontakt med skogeiere på en saklig og respektfull måte, respektere et nei og ikke lagre eller dele listen videre. Misbruk kan føre til at kontoen sperres.'],
  ['Deling og chat', 'Du bestemmer selv hva du deler og med hvem. Opptre saklig i chat og forespørsler. Spam, trakassering eller misbruk kan føre til at kontoen sperres.'],
  ['Konto og sikkerhet', 'Kontoen er personlig. Hold passordet hemmelig, og si fra hvis du tror noen andre har fått tilgang.'],
  ['Tilgjengelighet og ansvar', 'Vi gjør vårt beste for at tjenesten er tilgjengelig og at data ikke går tapt, men kan ikke garantere det. Ta jevnlig eksport av viktige planer. SkogIQ.ai er ikke ansvarlig for indirekte tap.'],
  ['Endringer', 'Ved vesentlige endringer i vilkårene eller personvernerklæringen får du beskjed ved neste innlogging og må godta på nytt for å fortsette.'],
  ['Avslutning', 'Du kan slette kontoen når som helst. Kontoer som bryter vilkårene, kan sperres.'],
];

const e = (v) => String(v ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
export const datoTekst = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
export const kontaktTekst = () => (ANSVARLIG.epost ? `<a href="mailto:${e(ANSVARLIG.epost)}">${e(ANSVARLIG.epost)}</a>` : 'administratoren for SkogIQ.ai');

// Innholdet som har sjekksum (testene): endres noe av dette, må versjonen økes.
export const innhold = () => JSON.stringify({ ANSVARLIG, GRUNNLAG, BEHANDLINGER, TREDJEPARTER, RETTIGHETER, VILKAAR, kreverGodkjenning: VILKAR.kreverGodkjenning });

// Kort sammendrag for godkjenningsdialogen.
export const KORT = [
  'Du eier dataene dine. Vi bruker dem bare til å levere SkogIQ.ai, og selger dem aldri.',
  'Du bestemmer selv hva du deler med entreprenører, innkjøpere og andre.',
  'Beregninger og kart er veiledende og må kontrolleres i felt.',
  'Du kan laste ned dataene dine og slette kontoen når som helst under Min profil.',
];

// Hele erklæringen som HTML (personvern.html og dialogen «Les hele»).
export function html() {
  const ans = ANSVARLIG;
  return `<p class="pv-meta">Versjon ${e(VILKAR.versjon)} · gjelder fra ${e(datoTekst(VILKAR.dato))}</p>
<h2 id="vilkar">Brukervilkår</h2>
${VILKAAR.map(([t, x]) => `<h3>${e(t)}</h3><p>${e(x)}</p>`).join('')}
<h2 id="personvern">Personvernerklæring</h2>
<p><b>Behandlingsansvarlig</b> er ${e(ans.navn)}${ans.orgnr ? ` (org.nr. ${e(ans.orgnr)})` : ''}${ans.adresse ? `, ${e(ans.adresse)}` : ''}. Spørsmål om personvern: ${kontaktTekst()}.</p>
<p>Vi behandler så lite personopplysninger som mulig, bare for å levere tjenesten, og aldri for reklame. Vi selger ikke data.</p>
<h3>Hva vi behandler</h3>
<div class="pv-liste">${BEHANDLINGER.map((b) => `<details class="pv-beh" id="pv-${e(b.id)}"><summary><b>${e(b.navn)}</b><span>${e(b.formaal)}</span></summary><dl>
<dt>Opplysninger</dt><dd>${e(b.opplysninger)}</dd><dt>Grunnlag</dt><dd>${e(GRUNNLAG[b.grunnlag])}</dd><dt>Lagringstid</dt><dd>${e(b.lagring)}</dd><dt>Mottakere</dt><dd>${e(b.mottakere)}</dd></dl></details>`).join('')}</div>
<h3>Leverandører og overføring</h3>
<table class="pv-tabell"><thead><tr><th>Leverandør</th><th>Rolle</th><th>Hvor</th></tr></thead><tbody>${TREDJEPARTER.map((t) => `<tr><td>${e(t.navn)}</td><td>${e(t.rolle)}</td><td>${e(t.land)}</td></tr>`).join('')}</tbody></table>
<h3>Sikkerhet</h3><p>All trafikk er kryptert (HTTPS). Passord lagres bare som hash. Det tas daglig kryptert sikkerhetskopi (AES-256), som oppbevares i høyst 30 dager. Delingslenker har tilfeldige, hemmelige koder, og innloggingen er beskyttet mot gjentatte gjetteforsøk. Bare administrator har tilgang til brukeroversikten.</p>
<h3>Dine rettigheter</h3>
<dl class="pv-rett">${RETTIGHETER.map(([t, x]) => `<dt>${e(t)}</dt><dd>${e(x)}</dd>`).join('')}</dl>`;
}
