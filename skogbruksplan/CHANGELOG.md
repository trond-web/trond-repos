# Versjonslogg – SkogIQ.ai

Nyeste først. Vises også i appen under «Hva er nytt».

## 2.111.0 – 🎆 Godt nytt år fra SkogIQ.ai (2026-12-29)

*Nytt.* Fram til 1. januar kl. 23 er SkogIQ.ai pyntet til nyttår: glitterranke langs toppen, diskret fyrverkeri (mer rundt midnatt) og en hilsen med nedtelling til midnatt på nyttårsaften. Fyrverkeriet kan slås av og vises ikke hvis du har valgt redusert bevegelse. Pynten forsvinner av seg selv.

## 2.110.0 – ✏️ Tegn tiltak på en del av bestandet (2026-12-26)

*Nytt.* I tiltaksbøtta kan du nå trykke «Tegn tiltaksflate», velge type og år og tegne området i kartet. Flaten kan gå over flere bestand, og hvert bestand får sin del. Har bestandet allerede et planlagt tiltak av samme type innen to år, får det den nye flaten; ellers lages et nytt tiltak. Du ser hva som endres før det lagres. Med ✎ ved et tiltak i bøtta tegner eller endrer du flaten til det tiltaket. Areal, volum, netto og kostnad regnes av flaten, og bestand med bare delflater får svak farge i kartet, så flaten synes. Virker også i SkogIQ Felt.

## 2.109.0 – 🧺 Tiltaksbøtte (2026-12-26)

*Nytt.* I Tiltak › Tiltaksplan og i SkogIQ Felt kan du nå samle tiltak i navngitte bøtter, f.eks. «Kulturarbeid 2027». Kryss av tiltak i listen, eller slå på «Plukk i kartet» og trykk på bestandene. Bøtta summerer areal, hogstvolum per treslag, netto, kostnad per tiltakstype, fordeling per år, skogfond og anslått tilskudd. Du kan flytte alle til et annet år, merke dem utført, lage oppdrag, laste ned Excel/CSV, kopiere som tekst og skrive ut med kart. Plukking i kartet virker nå også der andre kartlag ligger over bestandene.

## 2.108.0 – 🪣 Utvalgsbøtta i SkogIQ Felt (2026-12-26)

*Nytt.* Utvalgsbøtta finnes nå også i feltløsningen. Trykk på bøtteknappen ved kartet eller gå til Mer › Utvalgsbøtte, slå på «Plukk i kartet» og trykk på bestandene. Du får de samme summene for volum, treslag, hogstklasse og verdi, og kan lage oppdrag, legge inn tiltak, kopiere som tekst og laste ned CSV. Utvalgene er de samme som i fullversjonen.

## 2.107.0 – 📋 Lag oppdrag fra utvalgsbøtta (2026-12-26)

*Nytt.* Under «Tiltak og oppdrag» i utvalgsbøtta kan du nå lage et oppdrag for alle bestandene i utvalget, eller legge dem til et oppdrag som allerede er i gang. Tiltak som er planlagt fra før, brukes; der det mangler, lages et nytt tiltak for hele bestandet i valgt år. Miljøfigurer holdes utenfor hogstoppdrag, og bestand som allerede ligger i et aktivt oppdrag, hoppes over.

## 2.106.0 – 🪣 Utvalgsbøtte for bestand (2026-12-26)

*Nytt.* I Bestand-fanen kan du samle bestand i navngitte utvalg, f.eks. «Hogst vinter 2027». Slå på «Plukk i kartet» og trykk på bestandene, eller kryss av i bestandstabellen. Utvalget summeres på areal, volum (også skrevet fram til i år), m³/daa, volum per treslag, hogstklasse, bonitet, middelalder og verdi. Det kan lastes ned som Excel/CSV, kopieres som tekst, skrives ut med kart, og du kan legge inn samme tiltak for alle bestandene. Utvalgene lagres i planen.

## 2.105.0 – ◈ PEFC: flere punkter, linjer og flater å registrere (2026-12-26)

*Nytt.* Under PEFC → Miljøobjekter kan du nå også registrere drivstofflager og drikkevannskilder (minst 50 m avstand, krav 12), sprøytet område med middel og dato (25 m sprøytefri sone, krav 18), reinbeiteområder med varsel til reindriftsdistriktet ved over 100 daa eller ved gjødsling og markberedning i sårbare områder (krav 7), hekkeplasser for sjeldne revirhevdende fugler (krav 26) og avsatt brent skog som skal stå urørt i 10 år (krav 29). Kulturminner kan registreres som punkt, og nyoppdagede kulturminner får en ferdig melding til fylkeskommunen (krav 30). Vann kan tegnes som flate, og bekker kan merkes som gytebekk eller med elvemusling. Rovfuglreir i bergvegg, begrunnelse for hogst i kantsonen og livsløpstrær i sikringssonen til kulturminner kontrolleres også.

## 2.104.0 – 🦋 Rødlistede arter hentes automatisk og holdes oppdatert (2026-12-26)

*Nytt.* Du trenger ikke lenger trykke «Hent artsfunn fra Artskart». Rødlistede artsfunn hentes automatisk når en plan opprettes eller åpnes, og oppdateres hver dag mens planen er åpen – og på nytt hvis eiendomsgrensen endres. Blir en ny rødlistet art registrert i Artskart i eller nær eiendommen, får du beskjed, og arten merkes 🆕 i 30 dager. Miljøfilteret for Artskart gjelder fortsatt.

## 2.103.1 – 🔒 Strengere sikkerhetsregel mot innskutt kode (2026-12-26)

*Forbedret.* SkogIQ kjører nå bare skript fra egne filer. Innebygde skript er flyttet ut i egne filer, og utskriftsvinduene styres fra hovedvinduet. Dermed kan ikke kode som eventuelt skulle bli smuglet inn i en side, kjøre.

## 2.103.0 – 🔒 Sikrere innlogging og strengere sikkerhetsregler (2026-12-26)

*Forbedret.* Når du logger ut, blir økten nå ugyldig på serveren med en gang – ikke bare i nettleseren. Under profilen finnes «Logg ut på alle enheter», som logger deg ut overalt hvis du har mistet en telefon eller brukt en lånt PC. Serveren sender en Content-Security-Policy som stopper skript fra ukjente nettsteder, og 3D-visningen, PDF-lesingen og KI-funksjonene bruker nå biblioteker fra SkogIQs egen server i stedet for et eksternt CDN. Personvernerklæringen er oppdatert (versjon 1.42): jsDelivr er ikke lenger en tredjepart.

## 2.102.1 – 🌍 EUDR oppdatert etter siste regelverk (2026-12-25)

*Forbedret.* EUDR-fanen er gjennomgått mot endringsforordningen fra desember 2025, Kommisjonens gjennomgang i mai 2026 og Landbruksdirektoratets status fra desember 2026. Kravene gjelder for tømmer i EU fra 30. desember 2026, også for små skogeiere som var omfattet av tømmerforordningen. Anslått årlig mengde i den forenklede erklæringen regnes nå bare fra årene med hogst, slik Kommisjonens veiledning sier. Nytt valg for salg på rot (da er det den som hogger som registrerer), og sjekklisten sier at dokumentert hogst etter storm, brann eller insekter ikke regnes som skogforringelse.

## 2.102.0 – 📣 Del skogen din på sosiale medier (2026-12-25)

*Nytt.* Lag et flott bilde med tall fra skogen din og del det på Facebook, Instagram, LinkedIn eller hvor du vil: hvor mye skogen vokser, hvor mye CO₂ den tar opp, skogen i tall, årets innsats og Skogkarakteren (fra C og oppover). Velg kvadrat, stående eller story-format, og få et tekstforslag med emneknagger. Bildet lages på enheten din og har bare runde tall – ingen kart, adresse eller gnr/bnr. Finn det under 📣 Del i Skogkarakteren på Oversikt, eller søk etter «Del på sosiale medier».

## 2.101.0 – 🔥 Varmekart for hogst og tynning i kommuneanalysen (2026-12-25)

*Nytt.* Kommuneanalysen har fått et varmekart som viser hvor i kommunen den hogstmodne skogen og tynningsbehovet ligger tettest, i m³ per km². Velg hogst og tynning samlet, bare sluttavvirkning eller bare tynning. Filtrene for treslag, avstand til vei, naturtyper og kulturminner gjelder også her, og nøkkelbiotoper og verneområder er holdt utenfor. Trykk i kartet for å se tallene på stedet.

## 2.100.0 – 🎄 God jul fra SkogIQ.ai (2026-12-23)

*Nytt.* Fram til og med første juledag har SkogIQ.ai fått full julestemning: snøfall over kartet, julelys langs toppen, nisselue og en julehilsen med juletre og nedtelling til julaften. Snøen kan slås av i julehilsenen, og den står stille hvis du har valgt redusert bevegelse. Pynten forsvinner av seg selv etter 25. desember.

## 2.99.0 – 🔑 Tofaktor med passkey for administratorer (2026-12-22)

*Nytt.* Administratorer logger nå inn med passord og passkey: Face ID, fingeravtrykk, Windows Hello, en sikkerhetsnøkkel eller mobilen. Passordet alene gir ikke lenger tilgang til en administratorkonto. Første gang en administrator logger inn, lager hen en passkey og får 10 reservekoder som kan brukes én gang hver hvis enheten blir borte. Under Admin › Tofaktor kan du legge til flere passkeys (for eksempel mobil og PC), fjerne en og lage nye reservekoder. En hovedadministrator kan nullstille tofaktor for en annen administrator som har mistet passkeyen. Serveren lagrer bare den offentlige nøkkelen; fingeravtrykk, ansikt og PIN blir på enheten. Ingen nye tredjeparter. Eksisterende administratorøkter logges ut én gang. Personvernerklæringen er oppdatert (versjon 1.41) og trenger ikke godkjennes på nytt.

## 2.98.0 – 🌲 Eiendommer med hogstkvantum i kommuneanalysen (2026-12-21)

*Nytt.* Innkjøpere og rådgivere kan finne eiendommene i en kommune der den hogstmodne skogen til sammen har minst et valgt volum (fra 500 m³), med valg av treslag og filtrene for vei, natur og kulturminner. Listen viser gårds- og bruksnummer, anslått volum per treslag og knappen «Lag skogbruksplan». Eiere vises aldri, listen kan ikke lastes ned og er sortert på matrikkelnummer. Hvem som søker, kommune, grense og antall treff logges i 12 måneder, og skogeiere kan reservere seg. Personvernerklæringen er oppdatert (versjon 1.40) og må godtas på nytt.

## 2.97.0 – 📚 EUDR: EUs verktøy og registre (2026-12-18)

*Forbedret.* EUDR-fanen har fått et nytt kort med lenker til EUs informasjonssystem for erklæringer, lovregisteret, registeret over sertifiseringsordninger og EUs risikoklassifisering av land. Lenken til Kommisjonens EUDR-side er oppdatert til ny adresse. SkogIQ sender ingenting til disse tjenestene.

## 2.96.2 – 🔒 Sikkerhetsforbedringer (2026-12-18)

*Rettet.* Grensene for innloggingsforsøk, registrering og glemt passord kunne omgås ved å sende en falsk avsenderadresse. Nå brukes adressen som Railway selv har registrert. Nettleseren får beskjed om å bare bruke https mot SkogIQ (HSTS). Geometri- og QR-bibliotekene fra unpkg lastes med integritetssjekk, så en endret fil blir stoppet. Mellomleddet for eksterne miljødatatjenester kobler bare til adressen som ble sjekket, så tjenester ikke kan lures til å nå interne nett. «Glemt passord» gir samme svar enten kontoen finnes eller ikke.

## 2.96.1 – 🔒 Sikkerhetsoppdatering av Node.js (2026-12-18)

*Rettet.* Serveren kjører nå Node.js 26.15.1, som retter en kritisk sårbarhet i JSON.parse (CVE-2026-143945). Feilen kunne la noen krasje serveren eller kjøre kode på den ved å sende spesiallaget JSON, også uten å være logget inn. Versjonen er låst, serveren varsler i loggen og på adminsiden hvis den kjører en sårbar versjon, og en test passer på dette.

## 2.96.0 – 📡 Trehøyde fra laser og flybilder (2026-12-17)

*Nytt.* Nytt kartlag «📡 Trehøyde fra laser (Kartverket)» viser høyden på skogen med ca. 1 m oppløsning fra Kartverkets nyeste laserskanning eller flybilder, med årstall. For hvert bestand regnes overhøyde og middelhøyde ut og skrives fram til i år. Avviker høyden med minst 2 m fra planen, og dataene er minst like nye som grunnlaget for bestandet, kan du ajourføre høyden for ett bestand eller alle med ett trykk. Bestandspanelet viser også om overhøyden og alderen tilsier en annen bonitet. Ajourføringen kan angres. Metoden er kalibrert mot laser og SR16 på 187 bestand.

## 2.95.1 – 🪵 Dødvedkartet er fjernet (2026-12-16)

*Rettet.* Kartlaget «Død ved (PathFinder, estimat)» fra versjon 2.91.0 er tatt bort fordi det ga feil bilde av død ved i norsk skog. Dødvedtallene er fjernet fra planene, bestandspanelet, BVO-vurderingen og landskapsplanrapporten, og SkogIQ henter ikke lenger data fra Zenodo for dette.

## 2.95.0 – 👥 Brukere per måned (2026-12-14)

*Forbedret.* Skogen-merket nederst i menyen viser nå også hvor mange som har brukt SkogIQ denne måneden (👥 42/mnd). Trykk på merket, så ser du et søylediagram over aktive brukere per måned det siste året, endringen fra forrige måned og hvor mange som er registrert. Bare antall vises, aldri navn, og brukere som har slått av bruksstatistikken, telles ikke som aktive. Personvernerklæringen (versjon 1.37) er oppdatert.

## 2.94.2 – 🔥 Skogbrand for rådgivere (2026-12-14)

*Forbedret.* Rådgivere og regnskapsførere har nå Skogbrand fast i menyen, i alle områdene (Skog, Jord, Husdyr og Gården), og som snarvei på startsiden. Der finner de risiko, forebygging, forsikring og skaderegistrering for skogeierne de hjelper.

## 2.94.1 – 🗺️ Kommuneanalysen alltid tilgjengelig for innkjøpere (2026-12-14)

*Forbedret.* Innkjøpere og offentlige brukere har nå Kommune fast i menyen, i alle områdene (Skog, Jord, Husdyr og Gården) og også når skog er slått av som driftsområde i planen som er åpen. Kommuneanalysen åpnes uten at området i menyen byttes.

## 2.94.0 – 🏠 Ny startside tilpasset rollen din (2026-12-14)

*Nytt.* SkogIQ åpner nå på en startside som passer rollen din. Skogeiere får «Hva bør jeg gjøre i år?», med forsinkede tiltak, tiltakene i år og neste år, søknadsfrister for tilskudd og verdien av hogstmoden skog, og trykk på en linje for å gå rett til fanen. Entreprenører, innkjøpere, rådgivere og offentlige brukere får sine viktigste verktøy først, og aktørene ser skogeierne og meldingene i nettverket. Har du flere roller, vises alle. Alle verktøyene ligger under «Alle verktøy». Du kan velge at menyen bare viser verktøyene for rollen din, og om SkogIQ skal åpne på startsiden eller kartet. Rollene endrer du i Min profil.

## 2.93.0 – ✉ Inviter brukere med midlertidig passord (2026-12-14)

*Nytt.* Administratorer kan nå invitere brukere fra adminsiden med «➕ Inviter bruker». Du velger brukernavn (e-postadresse eller et kort brukernavn), navn og roller, og SkogIQ lager et tilfeldig midlertidig passord, eller du skriver et selv. Passordet vises bare én gang og kan kopieres som en ferdig melding eller sendes på e-post. Første gang brukeren logger inn, må hen velge sitt eget passord og godta vilkårene. Det midlertidige passordet gjelder i 7 dager og gir ingen tilgang før det er byttet. Brukerlista viser hvem som er invitert og venter, og «Nytt midlertidig passord» lager et nytt for en bruker som har glemt passordet eller ikke rakk å logge inn. Personvernerklæringen (versjon 1.36) beskriver invitasjonen.

## 2.92.0 – 🚗 Avstand til bilvei i SkogIQ Felt (2026-12-14)

*Nytt.* SkogIQ Felt viser nå hvor langt det er til nærmeste bilvei. Når GPS-en er på, viser stripa øverst «🚗 220 m til bilvei mot sør», farget grønt under 150 m, gult opp til 500 m og rødt over det. Trykk på linja for å tegne veien dit i kartet. Hvert bestand viser også avstanden fra midten av bestandet, med varsel om lang terrengtransport over 500 m og knappen «Vis veien i kartet». Avstanden er i luftlinje til bilveiene i planen og veinettet fra NVDB (Statens vegvesen) rundt eiendommen. Veinettet lagres på enheten, så avstanden virker også uten dekning. Traktorveier og planlagte veier regnes ikke med.

## 2.91.0 – 🪵 Dødvedkart fra PathFinder (2026-12-13)

*Nytt.* Nytt kartlag «Død ved (PathFinder, estimat)» viser død ved i tonn per hektar med 10 m oppløsning, fra det europeiske dødvedkartet til Moreno-Fernández mfl. Kartet er modellert fra prøveflatene i landsskogtakseringene i 11 land, også Norge. Når laget slås på, beregner SkogIQ død ved per bestand, med snitt, høyeste verdi og standardfeil, og markerer områder på eiendommen med mye død ved. Bestand med mye død ved får dette som begrunnelse i forslagene til nye biologisk viktige områder (BVO), og landskapsplanen viser snittet og områdene. Verdiene er estimater: gode til å peke ut hvor det kan være mye død ved, men usikre for små flater, så sjekk i felt. SkogIQ-serveren henter kartet fra Zenodo (CERN) uten opplysninger om deg eller eiendommen. Personvernerklæringen er oppdatert til versjon 1.35, og du blir bedt om å godta den ved neste innlogging.

## 2.90.0 – 📄 BVO-forslag i landskapsplanrapporten (2026-12-13)

*Forbedret.* Når BVO-andelen er under 5 %, har landskapsplanrapporten nå et eget avsnitt med forslag til nye biologisk viktige områder. Avsnittet har et kart der foreslåtte og mulige BVO er markert, og en tabell med bestand, areal, begrunnelse og om arealet er foreslått. Forslagene kommer også med i CSV-filen. Det offentlige sammendraget viser bare hvor mange arealer som er funnet og hvor mye de dekker, fordi begrunnelsene kan avsløre sensitive arter og reir.

## 2.89.0 – 🌿 Forslag til nye biologisk viktige områder (BVO) (2026-12-13)

*Forbedret.* Når BVO-andelen er under 5 % (PEFC krav 23), viser landskapsplankortet i PEFC-fanen nå hvor de manglende arealene kan finnes. SkogIQ rangerer bestand etter kategoriene i kravet: gammel skog over omløpsalder, edellauv- og sumpskog, eldre lauvskog, funn av truede arter, konsentrasjoner av nær truede skogarter, funksjonsområder for arter, andre verneformer og nærhet til rovfugl- og uglereir. Kantsoner mot vann kommer også med. Bestand som grenser til eksisterende BVO, har lav bonitet eller ligger bratt, får høyere poeng. De øverste forslagene dekker mangelen, og du kan sette dem av som BVO med ett trykk. Samtidig regner BVO-andelen nå mer nøyaktig etter kravteksten: verneområder teller automatisk bare når de er naturreservat, landskapsvernområde eller nasjonalpark, og artsområder bare når arten er truet eller prioritert. Det som ikke teller, vises i teksten og kommer med som forslag.

## 2.88.0 – 📄 Rapport over eiendommer som må ha landskapsplan (2026-12-13)

*Forbedret.* Lista over eiendommer som må ha landskapsplan i kommuneanalysen kan nå vises som rapport og skrives ut som PDF. Rapporten har nøkkeltall, kart over kommunen med eiendommene nummerert, tabell med gårds- og bruksnummer, status, skogareal og teiger, og en beskrivelse av metoden og forbeholdene. CSV kan lastes ned fra samme visning. Rapporten inneholder bare matrikkelnummer – ingen eiere.

## 2.87.0 – ⛰ Finn eiendommer som må ha landskapsplan (2026-12-13)

*Nytt.* Nytt kort i kommuneanalysen: «Eiendommer som må ha landskapsplan». SkogIQ legger et rutenett av punkter i skogen fra SR16, slår opp gårds- og bruksnummer hos Kartverket og anslår skogarealet per eiendom. Eiendommer over ca. 6 000 daa sjekkes nøyaktig med teiggrensene, og teiger av samme eiendom som er delt av vei eller bekk, regnes som sammenhengende. Lista viser eiendommene med påkrevd landskapsplan (over 10 000 daa sammenhengende produktiv skog) og dem som er nær grensen (8 000–10 000 daa), med kart, «Lag skogbruksplan» og CSV. Bare matrikkelnummer hentes – ingen eiere.

## 2.86.0 – 🥾 Merkede turruter fra Turrutebasen (2026-12-13)

*Forbedret.* «Hent miljødata» i PEFC-fanen henter nå også merkede fotruter, skiløyper, sykkelruter og andre friluftsruter fra Kartverkets Turrutebasen. Rutene som går gjennom eiendommen, blir sti-objekter i PEFC: de gir varsel ved hogst i bestand de går gjennom, kommer med i klareringen før hogst, og telles under «Mye brukte stier» i landskapsplanen med kilometer per rutetype. Retningslinjene i landskapsplanen nevner rutene når eiendommen har dem.

## 2.85.0 – ⛰ Landskapsplan etter PEFC krav 4 (2026-12-13)

*Nytt.* Nytt kort «Landskapsplan» i PEFC-fanen og to nye rapporter: en full landskapsplan og et offentlig sammendrag. Planen samler de 20 temaene standarden krever (teig, skogressurser, veier, stier, friluftsliv, restriksjoner, nøkkelbiotoper, arter, naturtyper, kulturminner, skred, vann, anadrom fisk, reindrift) og viser hva som kommer fra data, hva som er delvis og hva som mangler. Den beregner mulig gjennomsnittlig hogstkvantum for planperioden, andelen lukket hogst og andelen biologisk viktige områder (krav 23, minst 5 %), og finner mulige konsentrasjoner av nær truede skogarter i Artskart. Forslag til avvirknings-, investerings- og oppfølgingsstrategi og retningslinjer for hogstform lages automatisk og kan redigeres. Tema uten åpne data (anadrom fisk og elvemusling, vannressurser, viltbiotoper, reindrift og sensitive arter) beskrives av skogeier. Det offentlige sammendraget utelater rovfuglreir, tiurleiker, sensitive arter og økonomi. Påkrevd for sammenhengende teiger over 10 000 daa, frivillig ellers.

## 2.84.0 – 🧭 Lettere å finne fram i markoverflatekartet (2026-12-12)

*Forbedret.* Kulturminner i terrenget (beta) har fått en verktøylinje i kartet med Terreng, Kart og Flyfoto, Min posisjon og Til ruta. «❓ Slik leser du kartet» forklarer fargene, sirklene og sikkerhetstallet, og hva som ofte lurer analysen (maurtuer, rotvelter og steiner). Bla gjennom treffene med ◀ ▶, sterkeste først. Hvert treff har tips om hva du ser etter i felt, og et hint i kartet sier hva du kan gjøre nå. På mobil er popupen kompakt og tegnforklaringen kan felles sammen.

## 2.83.1 – 🎅 Rolige nisser og reinsdyr i den virtuelle skogen (2026-12-12)

*Rettet.* Nissene og reinsdyrene i den virtuelle skogen ristet kraftig, særlig i VR. Animasjonen regnet tiden i millisekunder som om det var sekunder, så de vugget tusen ganger for fort. Nå hopper nissene rolig og ser mot deg, og reinsdyrene snur seg sakte mens de beiter.

## 2.83.0 – 🏺 Kulturminner i terrenget (beta) (2026-12-12)

*Nytt.* Nytt frittstående betaverktøy med litt jord på støvlene: «Kulturminner i terrenget» lager markoverflatekart fra laserdata og peker ut mulige gravhauger, rydningsrøyser, kullgroper, fangstgroper og hulveier, og sammenligner med registrerte kulturminner i Askeladden. Åpne det fra sidemenyen eller fra Planer. Foreløpig lever det sitt eget liv, men etter hvert smelter det sammen med eiendommen, skogbruksplanen og hogstplanleggingen i SkogIQ. Test det gjerne og si fra med «💬 Si fra». Spaden blir hjemme: automatisk fredete kulturminner skal ikke røres. Personvernerklæringen er oppdatert (versjon 1.34).

## 2.82.0 – 🔍 Diagnose og KI-forslag for miljødata i admin (2026-12-12)

*Nytt.* Når en miljødatakilde feiler, er treg eller ser rar ut, kan administrator trykke 🔍 i overvåkingen. Serveren undersøker kilden grundig (svar, svartid, lag og felt i tjenesten og historikken) og gir forslag til tiltak. Med «Spør KI» får du årsak og konkrete tiltak fra KI med din egen Anthropic-nøkkel, som i «Spør AI». Tiltakene gjøres bare når du trykker: sjekk igjen, skjul kilden midlertidig, åpne den eksterne tjenesten med rettingen (testes før lagring) eller kopier en melding til leverandøren. Ingen opplysninger om brukere sendes til KI. Personvernerklæringen er oppdatert (versjon 1.33).

## 2.81.0 – 🛰 Nye hogstflater i kommunen (2026-12-11)

*Nytt.* Nytt valg i kommunefanen: «Finn nye hogstflater» finner alle flater i kommunen som er hogd det siste året, eller de siste 2–3 årene, fra satellittbilder (Sentinel-2). Hogstindeksen for sommeren sammenlignes med en tidligere sommer, og jordbruk og annen mark holdes utenfor med AR5. Du får kart, liste med areal og hogstår, satellittbilde før og etter, gårds- og bruksnummer ved klikk og nedlasting som GeoJSON og CSV. Valget er uavhengig av SR16-analysen.

## 2.80.0 – 🌐 Egne miljødatatjenester i admin (2026-12-11)

*Nytt.* Administrator kan nå legge til egne kartjenester med miljødata (WMS, ArcGIS og OGC API Features), for eksempel fra kommunen eller fylket. Velg lag, bygg filter fra feltene og verdiene i tjenesten og test det, og velg visning og hvor tjenesten skal brukes: kartet, SkogIQ Felt og PEFC-miljødata. Tjenestene overvåkes sammen med de andre kildene. Alt hentes via SkogIQ-serveren, så tjenesten ser ikke hvem du er. Personvernerklæringen er oppdatert (versjon 1.32).

## 2.79.0 – 🌿 Miljødata: overvåking og filter i admin (2026-12-11)

*Nytt.* Admin viser nå status for alle miljødatakildene: nøkkelbiotoper, verneområder, naturtyper, arter, friluftsliv, kulturminner, artsfunn og rødlista. Du ser om kilden er i drift, svartid, oppetid og hvor mange objekter som vises. Administrator kan også velge hvilke miljødata som vises i kart, PEFC, kommuneanalyse og artsfilter. Standardfilteret er det samme utvalget som før. Personvernerklæringen er oppdatert (versjon 1.31).

## 2.78.5 – 🖼 Riktig kartlagliste i LES_MEG (2026-12-11)

*Rettet.* Kartlag som ikke kunne tas med i det georefererte kartbildet, sto likevel under «Kartlag» i LES_MEG.txt. Nå står de under «Ikke med».

## 2.78.4 – 🏛 Kulturminner i kartbilde og PDF (2026-12-11)

*Forbedret.* Kulturminner fra Riksantikvaren kommer nå med når du lagrer kartet som bilde eller PDF. Riksantikvaren tillater ikke at nettleseren bruker kartet i bilder, så det hentes via SkogIQ-serveren. Riksantikvaren ser bare kartutsnittet, ikke hvem du er. Personvernerklæringen er oppdatert (versjon 1.30).

## 2.78.3 – 🥽 Lettere virtuell skog (2026-12-11)

*Forbedret.* Den virtuelle skogen tegner nå under halvparten så mange trekanter, så den går jevnere på store eiendommer, på mobil og i VR-briller. Bakkeplantene er detaljerte bare nærmest deg og blir enklere og glissere lenger ut. Trærne får den detaljerte modellen innen 45 m (35 m i VR), og trær som uansett er skjult i tåka tegnes ikke.

## 2.78.2 – 🌲 Bestandene kommer med på store eiendommer (2026-12-11)

*Rettet.* På noen eiendommer med mange bestand ble bare en del av bestandene fra den tidligere skogbruksplanen og SR16 med når planen ble laget. Resten ble fylt inn som store bestand uten data. Flatene fra NIBIO kobles nå riktig til egenskapene sine også når NIBIOs kart tegner dem i en annen rekkefølge enn listen. Lag planen på nytt for å få alle bestandene.

## 2.78.1 – 🗺 Kartbilde og PDF viser det du ser i kartet (2026-12-11)

*Forbedret.* Georeferert bilde og PDF tar nå med alle kartlagene som er slått på i kartet, med samme farger, streker, skravur og rekkefølge: bestand og bestandsnummer, eiendomsgrense, nøkkelbiotoper, uproduktiv mark, kantsoner, veier, naturtyper, arter, SR16, markfuktighet, bratthet, arealplaner, egne lag og mer. Bakgrunnen er som standard grunnkartet du har valgt (også ØK-kart og satellitt). Du kan krysse av hvilke kartlag som skal med. PDF-en får tegnforklaring for hvert kartlag og kildene i bunnteksten. Tillater en tjeneste ikke at kartet brukes i et bilde, får du beskjed om hvilket lag som mangler.

## 2.78.0 – 🖨 Skriv ut kartet som PDF (2026-12-11)

*Nytt.* Kartbilde har fått valget «PDF for utskrift». Dra ut en rute over området, og velg papir (A4 eller A3), retning og målestokk – eller la SkogIQ.ai velge den minste standard målestokken der hele ruta får plass. Den blå rammen i kartet viser hva som kommer på arket. Du velger selv om arket skal ha tittel, målestokk (målestokkstall og strekmålestokk), tegnforklaring og nordpil. Bunnteksten viser koordinatsystem, kilde og dato. Skriv ut i 100 % (ikke «tilpass til side»), så stemmer målestokken.

## 2.77.0 – 🖼 Eksporter georeferert kartbilde (2026-12-11)

*Nytt.* Med «Kartbilde» over kartet drar du ut en rute og laster ned et georeferert JPG-bilde av området. Du velger bakgrunn (topografisk kart, gråtone, flyfoto eller hvit), oppløsning og koordinatsystem (EUREF89 UTM 32, 33 eller 35). Bestandene kan være farget som i kartet, med bestandsnummer og eiendomsgrense. ZIP-fila har bildet, verdensfil (.jgw), projeksjon (.prj og .aux.xml) og en LES_MEG. Pakk ut alt i samme mappe, så legger bildet seg på riktig sted i QGIS, ArcGIS og andre GIS-programmer. Ruta kan også dras ut med fingeren på mobil.

## 2.76.2 – 💚 Gir SkogIQ.ai deg nytte? (2026-12-10)

*Forbedret.* Om SkogIQ.ai spør nå om løsningen gjør skogbruket ditt enklere, og om den bør leve videre. Har du eller virksomheten din lyst til å bidra med et beløp, et sponsorat eller et samarbeid, finner du kontaktinformasjonen der.

## 2.76.1 – 🗺 Lister og kart henger sammen (2026-12-10)

*Forbedret.* Holder du musepekeren over et bestand i en tabell eller liste, utheves bestandet i kartet med blå kant. Det gjelder blant annet bestandstabellen, tiltakslisten og forslagene. Holder du musepekeren over et bestand i kartet, utheves radene for bestandet i listene. Slik ser du lett hvor tiltak og egenskaper hører hjemme. Bestand med foryngelse etter hogst som venter på bekreftelse, har grønn stiplet kant i kartet. Knappen «Vis i kartet» zoomer til dem.

## 2.76.0 – 🌱 Foryngelse etter hogst med antall og årstall når planen ajourføres (2026-12-10)

*Nytt.* Når planen ajourføres fra satellitt eller hogstmaskindata, lager SkogIQ nå de skogkulturtiltakene som passer best på den hogde flaten: markberedning, planting og ungskogpleie. Markberedningen har antall flekker per daa og totalt. Plantingen har treslag og antall planter per daa og totalt, tilpasset bonitet, voksested og råte. Hvert tiltak har året det skal gjøres og fristen. For plantingen er fristen foryngelsesplikten tre år etter hogsten. Ungskogpleien kommer når ungskogen er om lag 2,5–3 m. Du velger selv om tiltakene legges rett inn i planen, eller foreslås og må bekreftes. Valget står i satellittpanelet og i Tiltak-fanen. Forslagene ligger i kortet «Foryngelse etter hogst» i Tiltak-fanen. Oppdrag du lager av tiltakene, får flekker, plantetall og treslag ferdig utfylt.

## 2.75.2 – 🌲 Videre drift etter egen hogst gjelder prinsippet «Marka og friluftsliv» (2026-12-09)

*Forbedret.* Foryngelse, søknad og videre drift av resten av bestandet etter hogst du har lagt inn selv, gjelder nå bare når du velger prinsippet «Marka og friluftsliv» i tiltaksmotoren. Det samme gjelder varselet når den hogsten gir en for stor flate. Med de andre prinsippene virker motoren som før.

## 2.75.1 – 🪓 Legg inn hogsten du har tenkt – tiltaksmotoren planlegger videre drift (2026-12-09)

*Forbedret.* Legg inn hogsten du planlegger nå som et tiltak på bestandet, gjerne med flaten tegnet i kartet hvis bare en del skal hogges. Tiltaksmotoren flytter den ikke, men planlegger rundt den. Etter hogsten legges markberedning, planting og ungskogpleie inn på den hogde delen. I Marka kommer i tillegg søknad til kommunen året før. Resten av bestandet får sin egen hogst senere, når flata sammen med den første delen ikke blir større enn grensa i markaforskriften. Nabobestand venter også til flata har grodd til. Gir hogsten du har lagt inn en flate over 30 eller 50 daa, varsler «Hogstflater år for år» om det.

## 2.75.0 – 🌲 Tiltaksmotor for Marka – markaforskriften og hogstflater år for år (2026-12-09)

*Nytt.* Det nye prinsippet «Marka og friluftsliv» lager tiltaksplanen etter markaforskriften. Du kan velge det når planen lages og i Tiltak-fanen, på samme måte som økonomi og karbon. Ligger bestand innenfor markagrensa, gjelder reglene for dem uansett prinsipp. Ingen sammenhengende flate blir større enn 30 daa (Oslo, Asker, Bærum, Østmarka, Sørmarka, Gjelleråsmarka og Nittedal vest for rv. 4) eller 50 daa i resten av Marka. Ungskog under 2 m som grenser til flata, regnes med. Innenfor grensa legges hogstene der de gir best økonomi for skogeieren. Det som taper mest på å vente, hogges først, og store bestand deles i flere flater. Nabobestand tas i samme drift når det sparer mer enn det koster. Motoren velger frøtre- og lukket hogst der skogen foryngres naturlig, legger inn søknad til kommunen før hver hogst og anbefaler planter uten plantevernmidler. Under Tiltak viser «Hogstflater år for år» hogstkvantum mot tilveksten og den største flata hvert år, og kartet kan farges etter hogstflatene i et valgt år.

## 2.74.0 – 🛰 Satellitten finner også eldre hogst som har grodd til igjen (2026-12-09)

*Nytt.* Hogstflater grønner til igjen etter noen år, så de nyeste satellittbildene alene viser dem ikke. Nå går SkogIQ gjennom bildene fra alle somrene siden 2017. Den finner flater som var skog i 2017, ble åpne et senere år og fortsatt står med eldre skog i planen. Tydelige hogster ajourføres automatisk: flaten får hogstklasse II og riktig alder når den har grodd til, ellers hogstklasse I a. Kort med raskt gjengrodde flater, som kan være tynning eller ungskogpleie, legges fram for gjennomgang. Kortet viser vegetasjonsindeksen for hver sommer som en kurve. Planer som allerede er sjekket, sjekkes på nytt neste gang de åpnes, og du ser gjennom funnene før noe endres.

## 2.73.2 – 🎅 God jul fra SkogIQ (2026-12-09)

*Forbedret.* Fram til 6. januar har logoen nisselue og ønsker god jul. På mobil sitter lua på Planer-knappen. Hold musepekeren over den for en hilsen fra satellitten.

## 2.73.1 – 🔗 Like naboer slås også sammen i planer som er ajourført fra før (2026-12-09)

*Forbedret.* Regelen om å slå sammen like bestand som grenser mot hverandre, gjaldt bare nye ajourføringer. Nå ryddes også planer som ble ajourført tidligere. Når planen åpnes, slås like naboer blant bestandene fra tidligere ajourføringer sammen én gang. Det vises som en egen ajourføring under Data › Ajourføring, og den kan angres.

## 2.73.0 – 🔗 Like bestand side om side slås sammen etter ajourføring (2026-12-09)

*Forbedret.* Ajourføring fra satellitt eller hogstmaskin kunne gi to bestand som ligger inntil hverandre med helt like verdier, for eksempel to nye hogstflater. Nå slås de sammen til ett bestand. Like verdier betyr samme treslag, bonitet, hogstklasse, tetthetsklasse og miljøfigur, alder innenfor ett år, og volum, treantall og høyde innenfor 5 %. Bestandet som fantes fra før, beholdes, ellers det med lavest nummer. Tiltak og hogsthistorikk følger med, og alt kan angres.

## 2.72.2 – 〰 Glatte grenser etter ajourføring – ingen trappetrinn (2026-12-09)

*Forbedret.* Nye bestandsgrenser etter ajourføring fra satellitt eller hogstmaskin fikk skarpe trappetrinn. Grunnen var at det hogde området bygges av ruter, 10 m fra satellitt og 5 m fra hogstmaskin. Nå glattes grensen, mens den ytre bestandsgrensen er uendret. Der en smal arm skilles ut, blir kuttet en rett linje i stedet for en bue.

## 2.72.1 – 🧹 Smale armer med skog som står, skilles ut ved ajourføring (2026-12-09)

*Forbedret.* Når hele bestandet ajourføres etter hogst, fra satellitt eller hogstmaskin, ser SkogIQ nå etter smale armer av bestandet der skogen fortsatt står. De skilles ut langs bestandsgrensen og legges til et nabobestand med lik skog, ellers til hogstflaten. Før ble en smal stripe skog ved en hogstflate regnet som hogd, fordi satellittbildet ble glattet mot naboene. Lik skog tillater nå én hogstklasse forskjell når alderen er innenfor 15 år.

## 2.72.0 – 🧹 Rester etter hogst fordeles etter praktisk skogbruk (2026-12-08)

*Forbedret.* Når et bestand deles etter hogst funnet av satellitt eller hogstmaskin, blir det ofte liggende igjen smale striper og små flekker av det gamle bestandet. Nå fordeler SkogIQ dem automatisk. En rest som grenser mot et bestand med lik skog, legges dit. Lik skog betyr samme treslag, bonitet innenfor én klasse, samme hogstklasse og alder innenfor 15 år. Ellers legges resten til hogstflaten med hogstklasse I a, og får merknad om å kontrollere gjenstående trær. Rester som er store og brede nok, minst 3 daa og i snitt 25 m, beholder bestandet. Ingen bestand blir flerdelte. Alt står i loggen for ajourføringen og kan angres.

## 2.71.1 – 🪓 Nye hogstflater får hogstklasse I a (2026-12-08)

*Rettet.* Ajourføring etter hogst, fra satellitt eller hogstmaskin, satte bestandet til hogstklasse I b. Grunnen var at tettheten ble beregnet ut fra et tomt treantall. Nå får nye hogstflater I a. Tettheten kan endres under bestandet når foryngelsen er kontrollert. Bestand som allerede er ajourført, endres ikke.

## 2.71.0 – 🛰 Hogde områder fra satellitt blir egne bestand – ingen todelte bestand (2026-12-08)

*Forbedret.* Når et bestand deles etter hogst funnet på satellittbildene, blir hvert hogde område nå et eget bestand. Det gjelder også områder som bare henger sammen gjennom en smal hals på opptil 20 m. Før ble alle de hogde områdene i bestandet til ett bestand med flere deler. Deler av resten som blir liggende for seg selv, blir også egne bestand, med de gamle egenskapene og tiltakene. Småbiter under 2 daa legges til nabobiten. Bestand som allerede er delt, endres ikke. Dem kan du dele med «Del i to» i bestandet.

## 2.70.1 – 🛰 Boksen for avvik fra satellitt kan lukkes (2026-12-08)

*Rettet.* Boksen for avvik fra satellitt ble stående i kartet også når gjennomgangen var ferdig. Nå har den en lukkeknapp (✕). Boksen kommer tilbake når det finnes nye avvik eller nyere satellittbilder.

## 2.70.0 – 🧩 Ingen småbiter av bestand i nye planer (2026-12-08)

*Forbedret.* Nye skogbruksplaner får ikke lenger småbiter av bestand, for eksempel flekker og striper langs vei og jernbane. Biter av et bestand som ligger for seg selv, og hele bestand under 2 daa eller smalere enn 15 m i snitt, legges til nabobestandet med lengst felles grense, så bestandene blir driftsmessig forsvarlige. Små glipper mellom flatene fra SR16 og den gamle planen lukkes, så sammenslåtte bestand henger sammen. Bestandet får en merknad om hva som er lagt til. En liten skogholme uten nabobestand får stå. Eksempelplanen Nannestad 29/2 er ryddet på samme måte. Planer du allerede har, endres ikke.

## 2.69.0 – 🗑 Slett alle mine data – og nye brukere starter med å lage skogbruksplanen (2026-12-08)

*Nytt.* Under Planer og i Min profil › Personvern finnes nå «Slett alle mine data». Den sletter for godt alle skogbruksplanene dine, både i skyen (med papirkurven og tidligere versjoner) og på enheten, sammen med oppdrag i SkogIQ Entreprenør, produksjonsplanen, bidragene til felles tømmerpriser, offline-kart og lokale innstillinger for planene. Du må skrive passordet ditt og krysse av for at du forstår at det ikke kan angres. Kontoen, profilen og nettverket beholdes. Andre enheter du er logget inn på, tømmes neste gang de kobler seg til, så planene ikke lastes opp igjen. Etterpå kommer du rett til «Lag skogbruksplan». Nye skogeiere uten data starter også der: resten av SkogIQ.ai åpner seg når den første planen er laget. Innkjøpere, entreprenører og rådgivere uten skogeierrolle kan bruke SkogIQ.ai uten egen plan.

## 2.68.0 – 📷 Relaskop og høydemåler lettere å finne i SkogIQ Felt (2026-12-07)

*Forbedret.* Målingen med kameraet ligger nå rett i kartet i SkogIQ Felt: knappen «📷 Relaskop + høyde» nede til høyre åpner kamerarelaskopet med en gang, der du står. I bestandet finnes knappen «📷 Mål grunnflate og høyde». Flyten henger sammen: når du har talt trærne, tar «↕ Neste: mål høyden» deg til høydemåleren, og «✓ Ferdig – se resultatet» viser grunnflate, høyde og volum i skjemaet, klart til å lagres. Etter lagring spør SkogIQ om bestandet skal oppdateres. I relaskopskjemaet, både i Felt og i fullversjonen, ligger «📷 Mål med kameraet» nå øverst, med telleknappene for vanlig relaskop under.

## 2.67.0 – ↕ Høydemåler i kamerarelaskopet – mål trehøyden med telefonen (2026-12-07)

*Nytt.* Relaskopmålingen har fått en høydemåler. Trykk «↕ Mål med kameraet» ved høydefeltet, eller «↕ Høyde» øverst i kamerarelaskopet. Du sikter med et trådkors i kamerabildet på rotfoten og toppen av treet, og telefonens helningssensor gir vinklene. Avstanden til treet skriver du inn: mål eller skritt opp avstanden langs bakken, for eksempel 15 m. Den rettes til vannrett, så målingen stemmer også i bratt terreng. Med «Øyehøyde» regnes avstanden ut fra hvor høyt du holder telefonen, men det passer bare på flat mark. Mål 2–3 av de grøvste trærne i prøvepunktet. Snittet går inn i skjemaet som overhøyde, og middelhøyden og volumet regnes ut fra den. Bildet og målingene blir værende på telefonen.

## 2.66.0 – 🛰 Satellitt ajourfører bare bestand som er hogd etter at dataene ble etablert (2026-12-07)

*Rettet.* Avvikene fra satellitt endret tidligere trehøyden i bestand som ikke var hogd. Det fungerte dårlig, fordi trehøyden fra Meta/WRI bygger på bilder fra rundt 2018–2020 og ofte er eldre enn dataene i planen. Nå ajourfører SkogIQ bare hele eller deler av bestand som åpenbart er hogd etter at dataene for bestandet ble etablert, for eksempel SR16 eller en takst. Hogståret leses av satellittbildene fra Sentinel-2 og sammenlignes med grunnlagsåret for bestandet. Grunnlagsåret beholdes nå når planen skrives fram år for år. Hogst som skjedde før grunnlagsåret, er allerede med i planen og vises ikke som avvik. Mangler bestandet kjent grunnlagsår, vises funnet for manuell gjennomgang, men tas ikke med i den automatiske ajourføringen. Det samme gjelder svekket skog, som fortsatt kan gi tiltaket «Kontroller skogskade». Trehøyden fra satellitt vises fortsatt i bestandet, men bare som opplysning. Knappen «Sett middelhøyde» og valget «Grunnlag» er fjernet.

## 2.65.0 – 📷 Kamerarelaskop – tell grunnflaten med kameraet på telefonen (2026-12-07)

*Nytt.* Relaskopmålingen i SkogIQ Felt og fullversjonen har fått knappen «📷 Tell med kameraet». Kamerabildet får et rødt målebånd for relaskopfaktoren. Du snur deg rundt i prøvepunktet og trykker «Inne» når stammen er bredere enn båndet og «Grense» når den er like bred. Tellingen går rett inn i skjemaet, per treslag. En kompassring viser hvor mye av sirkelen du har dekket og hvor du har talt trær, og du får et varsel hvis du teller to ganger i nesten samme retning. I hellende terreng blir båndet automatisk smalere, slik som på et speilrelaskop. Kameraet kalibreres én gang per telefon med et A4-ark på kjent avstand. Kamerabildet brukes bare på telefonen og lagres ikke. I tillegg vises relaskopskjemaet nå også når appen er på engelsk.

## 2.64.0 – 🤝 Nye skogeiere kobles til innkjøpere, entreprenører og rådgivere i området (2026-12-06)

*Nytt.* Når du registrerer deg som skogeier, får du med en gang forslag til innkjøpere, entreprenører og rådgivere som opererer i kommunene der du har skog, og kan be om kobling med ett trykk. Så lenge du ikke er koblet til en innkjøper og en entreprenør, minner velkomstmeldingen deg på det hver dag. Under Nettverk kan du nå også krysse av for «Si fra når det mangler innkjøper eller entreprenør der jeg har skog». Har ingen innkjøper eller entreprenør i SkogIQ.ai valgt kommunen din, får de som opererer i samme fylke vite at det finnes en skogeier i kommunen, men aldri navnet ditt. De kan trykke «Meld interesse». Da ser du hvem de er, og du bestemmer selv om du vil be om kobling. Først da får de vite hvem du er. Innkjøpere og entreprenører ser slike skogeiere under Nettverk og i velkomstmeldingen. Varslingen er av til du slår den på, og personvernerklæringen er oppdatert (versjon 1.28).

## 2.63.0 – 🧮 Fôrplan for melkeku, sau og verpehøns (2026-12-06)

*Nytt.* Under Husdyr › Fôr og beite finnes nå en fôrplan for melkeku, sau og verpehøns. Legg inn grovfôrlageret som partier, for eksempel per slått eller lagerplass, med antall rundballer og fôrverdier fra fôranalysen (FEm, AAT og PBV per kg tørrstoff). Uten analyse brukes typiske tall for fôrtypen. Fôrplanen regner ut rasjonen per dag: for melkekyrne i tidlig, midt og sein laktasjon og i tørrperioden, ut fra ytelsen, og for sauene på vedlikehold, siste seks uker før lamming og i laktasjonen. Den viser hvor mye grovfôr og kraftfôr som trengs, og varsler ved for lite protein, negativ PBV eller mye kraftfôr. For verpehøns vises fôrforbruket per dag og måned, og når siloen er tom. Fôrbudsjettet viser om grovfôret rekker til beiteslipp – og ellers når lageret er tomt og hvor mange rundballer som mangler – samt kraftfôr og kraftfôrkostnad måned for måned. Avvik vises under Følg opp på Husdyr-oversikten.

## 2.62.1 – 🛰 Varselet om nyere satellittbilder kom hver gang planen ble åpnet (2026-12-06)

*Rettet.* SkogIQ varslet om nyere satellittbilder hver gang planen ble åpnet, også rett etter at avvikene var oppdatert. Årsaken var at varselet så på alle scenene for området, mens avvikssøket bare bruker scenene som er skyfrie over eiendommen. En scene med skyer over eiendommen ble dermed alltid regnet som ny. Nå varsles det bare om scener som er lagt ut etter at avvikene sist ble søkt fram.

## 2.62.0 – 🌱 Tiltaksforslag etter voksested og råte – treslag, plantetall, pleie og hogsttidspunkt (2026-12-06)

*Forbedret.* Tiltaksforslagene følger nå mer av vanlig skjøtselspraksis. Ved planting etter hogst velger SkogIQ treslag etter voksestedet: furu på tørr og svak mark, gran på frisk og fuktig mark med god bonitet, og begge der begge passer. Markfuktigheten hentes fra markfuktighetskartet eller vegetasjonstypen. Har grana mye råte (35 % eller mer), foreslås skifte til furu, eller bjørk på fuktig mark, og bestandet foreslås hogd tidlig – gjerne alt i hogstklasse IV. Plantetallet er tilpasset bonitet og om feltet markberedes, og markberedning foreslås nå også på svak bonitet. Planteforslaget sier når du bør plante, og hvor få planter som kan stå igjen etter tre år før du bør supplere. Ungskogpleien regulerer til et treantall som passer med om bestandet skal tynnes senere: tettere når det skal tynnes, glissere når det ikke skal det. Tynning foreslås ikke når skogen er høyere enn ca. 18 m (gran) eller 20 m (furu) overhøyde, og forslaget sier hvor mye som kan tas ut og når grana bør stubbebehandles mot rotråte. Gran som er eldre enn yngste alder for hogstklasse V + 10 %, og bestand med svekket helse fra satellitt, foreslås hogd snart. Hogstforslagene sier også hvor mye du normalt bør sette av på skogfond. Bestandet har fått et nytt felt for råte (% av stammene). Det leses også fra merknaden («råte 40 %») og fra importerte planer. I tillegg er en feil rettet der en hogstflate uten foryngelse kunne få doble forslag uten årstall, og lange begrunnelser oversettes nå bedre til engelsk.

## 2.61.0 – 🌪 Årsak til avvikene: vindfall, barkbiller eller brann (EFDA) (2026-12-05)

*Nytt.* Avvikene fra satellitt viser nå sannsynlig årsak når skogskadeatlaset European Forest Disturbance Atlas (Landsat, 1985–2024) har registrert vindfall eller barkbiller, eller brann, i området – med år, og om området ble hogd etterpå. Årsaken vises som et merke i gjennomgangen, står i teksten og blir med i merknaden på bestandet. Dataene for Norge (ca. 3 MB) ligger i SkogIQ, så ingen tredjepart ser hvilke områder du ser på. Vindfall og barkbiller skilles ikke i atlaset. Kildesjekken varsler når det kommer en ny versjon. Data: Viana-Soto & Senf, CC BY 4.0.

## 2.60.0 – 🍂 Svekket skog fra satellitt – tørre trær, barkbiller og vindfall (2026-12-05)

*Nytt.* Avvikene fra satellitt viser nå også svekket skog: områder der skogen fortsatt står, men der vegetasjonsindeksen fra Sentinel-2 har falt tydelig de to siste somrene. Det kan være tørre eller døende trær, barkbiller, vindfall i bestandet eller en tynning. Områder fra 2 daa markeres i lilla i kartet. Når du bruker funnet, legges tiltaket «Kontroller skogskade» inn i bestandet med høy prioritet – du kan også skille området ut som eget bestand. Råte ses ikke fra satellitt; den registreres best fra hogstmaskinens HPR-filer.

## 2.59.0 – 🛰 Ny plan sjekkes mot satellittbildene – velg gjennomgang eller automatisk ajourføring (2026-12-05)

*Nytt.* Når du importerer en plan, lager en ny skogbruksplan eller åpner demo-eiendommen, sjekker SkogIQ den med en gang mot de nyeste satellittbildene og trehøyden fra satellitt. Finner SkogIQ områder som avviker vesentlig fra planen, får du et valg: «🔍 Gå gjennom ett og ett», der du ser hvert avvik i kartet og bestemmer selv, eller «⚡ La SkogIQ gjøre det automatisk», der alle avvikene ajourføres som én ajourføring som kan angres. Velger du «Senere», ligger avvikene i kartlaget «🛰 Avvik fra satellitt».

## 2.58.0 – ⚡ Avvik fra satellitt: gå gjennom manuelt eller ajourfør automatisk (2026-12-05)

*Nytt.* Når SkogIQ har funnet avvik fra satellitt, kan du nå velge mellom to måter. Med «🔍 Gå gjennom manuelt» ser du avvikene ett og ett og bestemmer selv, som før. Med «⚡ Ajourfør automatisk» bruker SkogIQ forslagene sine for alle avvikene på én gang. Bare den delen av bestandet som avviker, blir et nytt bestand når den er minst 4 daa, ellers oppdateres hele bestandet. Avvik der satellittbildet er eldre enn taksten, hoppes over og må gås gjennom manuelt. Du ser hva som vil skje før du bekrefter, og alt lagres som én ajourføring som kan angres med ett trykk. SkogIQ følger nå også med på om det kommer nyere satellittbilder enn de som ble brukt sist. Når du åpner planen, får du beskjed og kan oppdatere. Har du krysset av for «Ajourfør automatisk når det kommer nye satellittbilder», gjøres det av seg selv. Den ukentlige kildesjekken følger dessuten med på nye mosaikker fra Kartverket, nye versjoner av trehøydekartet og endringer i SR16.

## 2.57.0 – 🛰 Nyeste satellittbilder (2026) for å ajourføre planen og lage nye bestand (2026-12-05)

*Nytt.* Gjennomgangen av avvik fra satellitt kan nå bruke de nyeste satellittbildene, fra sommeren 2026. Under «Grunnlag» velger du mellom de nyeste bildene og trehøyde, bare de nyeste bildene, eller bare trehøyden fra Meta/WRI (ca. 2018–2020). De nyeste bildene er fra Sentinel-2 (Copernicus) med 10 m oppløsning. SkogIQ lager et skyfritt sammendrag av sommerens bilder og finner hogde og åpne flater i bestand som er skog etter planen. Bildene fra tidligere somre, tilbake til 2017, viser omtrent når flaten ble hogd, og alderen settes etter det. Grensene for nye bestand lages fra de nyeste bildene, og minstekravet på 4 daa gjelder fortsatt. Med begge grunnlagene brukes de nyeste bildene når de viser hogst i samme område som trehøyden. Viser trehøyden en hogd flate der de nye bildene viser vegetasjon igjen, får du beskjed om at flaten trolig har fått ungskog. Kartlaget «🛰 Satellittbilde sommeren 2026» viser fargebildet, og i gjennomgangen kan du slå det av og på. Bildene hentes via SkogIQ-serveren fra AWS Open Data, slik at ingen opplysninger om deg sendes videre. Personvernerklæringen er oppdatert (versjon 1.27).

## 2.56.0 – 🛰 Avvik fra satellitt markert i kartet – gå gjennom og oppdater planen (2026-12-05)

*Nytt.* Når trehøyden fra satellitt er beregnet, finner SkogIQ områder som avviker vesentlig fra planen: flater som ser hogd ut, og skog som er tydelig lavere eller høyere enn planen sier. Det gjelder også når bare deler av et bestand avviker, for eksempel halve bestandet. Områdene markeres i kartet med farge, og med «🛰 Gå gjennom avvik» tar du dem ett og ett. Du ser hva som endres i hogstklasse, alder, volum, treantall og middelhøyde før du velger. Avviker bare en del av bestandet, kan du lage et nytt bestand av området, og resten beholder det gamle nummeret. Du kan også oppdatere hele bestandet eller ignorere funnet. Ingen bestand blir mindre enn 4 daa: mindre områder foreslås ikke, og en deling som gir en mindre rest, blir et forslag om å oppdatere hele bestandet. Er satellittbildet eldre enn taksten, får du en advarsel. Endringene lagres som en ajourføring og kan angres. Avvikene finner du også under Satellitt i bestandet og i kartlaget «🛰 Avvik fra satellitt – gå gjennom».

## 2.55.0 – 🛰 Trehøyde fra satellitt i SkogIQ Entreprenør (2026-12-05)

*Forbedret.* Trehøyden fra Meta og World Resources Institute vises nå også i SkogIQ Entreprenør. Med 🛰-knappen i kartet slår du trehøydekartet av og på. Under Framdrift ser du overhøyden og hvor mye av flaten som har trær for hvert bestand i oppdraget, og om bestandet ser hogd ut eller avviker fra planen. Har skogeieren beregnet høyden, følger den med oppdraget. Ellers kan du hente den selv, og da lagres den bare på telefonen.

## 2.54.0 – 🛰 Trehøyde fra satellitt i SkogIQ Felt (2026-12-05)

*Forbedret.* Trehøyden fra Meta og World Resources Institute finnes nå også i SkogIQ Felt. Under Mer › Kartlag slår du på «🛰 Trehøyde fra satellitt», med fargeskala for høyden. I bestandet ser du om høyden stemmer med planen, om bestandet ser hogd ut, og du kan sette ny middelhøyde med ett trykk. Er høyden ikke beregnet ennå, trykker du «Sammenlign høyden med satellitt». Resultatet følger med planen mellom mobilen og PC-en.

## 2.53.0 – 🛰 Trehøyde fra satellitt – kontroll av planen (2026-12-05)

*Nytt.* Nytt kartlag: «🛰 Trehøyde fra satellitt (Meta/WRI)» viser høyden på trærne med ned mot enkelttrær, fra det åpne trehøydekartet til Meta og World Resources Institute. Når laget slås på, eller du trykker «Sammenlign høyden med satellitt» under Satellitt i bestandet, sammenlignes høyden med planen for alle bestand. Bestand der høyden avviker mye, får merket «Høyden avviker» og et forslag til ny middelhøyde som du selv godtar. Bestand som ser hogd ut, får merket «Ser hogd ut». Høyden er beregnet med KI fra satellittbilder, ofte fra 2018–2020, og er mindre nøyaktig enn laser, så datoen for bildet vises alltid. Dataene hentes via SkogIQ-serveren, og ingen opplysninger om deg eller eiendommen sendes til Meta eller AWS. Personvernerklæringen er oppdatert (versjon 1.26) og må godtas på nytt.

## 2.52.0 – 📄 Tømmersalg: les virkesoppgjør og tilbud fra PDF (2026-12-05)

*Nytt.* Under Tømmersalg kan du nå slippe virkesoppgjør, kontrakter og tilbud som PDF, mange filer samtidig. SkogIQ leser kjøper, dato, volum og pris per sortiment og driftskostnad maskinelt. Filene leses i nettleseren og lastes ikke opp til SkogIQ-serveren, og innholdet forkastes når dataene er hentet ut. Du ser over og retter tallene før du lagrer, og registreringer som ser ut til å finnes fra før, blir markert. Skannede eller uklare filer kan leses med KI med din egen Anthropic-nøkkel. Da blir du spurt først, fordi filen sendes til Anthropic i USA. Personvernerklæringen er oppdatert (versjon 1.25) og må godtas på nytt.

## 2.51.0 – 🤝 Tømmersalg: felles læring om tømmerkjøpere (2026-12-05)

*Nytt.* Skogeiere kan nå dele virkesoppgjør og kontrakter anonymt, slik at alle får et tydeligere råd om hvilken kjøper som gir best netto. Delingen er frivillig og krever samtykke, som kan trekkes når som helst. Da slettes alt du har delt. Prisene, eiendommen og bestandene deles ikke, bare hvor mye bedre eller dårligere enn referansen oppgjøret var, med kjøper, kvartal og landsdel. Andre ser bare forskjellen mellom kjøpere, med minst 5 skogeiere bak hvert tall og bare fra avsluttede kvartaler, og tømmerkjøperne får ikke tallene. Statistikken vises når nok skogeiere har delt. Personvernerklæringen er oppdatert (versjon 1.24) og må godtas på nytt.

## 2.50.0 – 💰 Tømmersalg (beta) – råd om hvilken kjøper som gir best pris (2026-12-05)

*Nytt.* Bestandspanelet har fått et kort for tømmersalg. Det viser forventet netto etter drift for tømmeret i bestandet, og hvilken kjøper som trolig gir best netto. Registrer virkesoppgjør, kontrakter og tilbud med volum og pris per sortiment og driftskostnad, så lærer modellen hvilke kjøpere som gir best resultat for ulik skog: treslag, hogstform, bratthet og markfuktighet. Hver registrering sammenlignes med det planen regner med for samme skog, og like og ferske registreringer teller mest. Prisforslag fra «Del med tømmerkjøper» tas med automatisk. Når grunnlaget er tynt eller forskjellen er liten, er rådet å innhente tilbud. Registreringene lagres i planen og deles ikke med andre, og personvernerklæringen er oppdatert (versjon 1.23).

## 2.49.0 – 🌱 Verdens jorddag – ansvarlig skogbruk begynner i jorda (2026-12-05)

*Nytt.* På merkedager vises et tydelig banner i appen og i SkogIQ Felt. Det første er Verdens jorddag 5. desember. «Les mer» forklarer hvorfor skogsjorda er viktig, og gir råd om kjøring, kjørespor, kantsoner, grøfting, markberedning og død ved. Under «I din plan» ser du hvilke av dine bestand som står på myr, sumpskog eller fuktskog, hvilke som har mye våt mark i markfuktighetskartet, og hvor du har planlagt hogst. Med ett trykk slår du på markfuktighetskartet eller viser bestandene i kartet. Banneret kan lukkes for resten av dagen.

## 2.48.1 – 🌱 Hogstflater viser foryngelse, ikke ungskogpleie (2026-12-04)

*Rettet.* En hogstflate som ikke var plantet, kunne vise effekten av ungskogpleie, med en gevinst for å rydde skog som ikke fantes ennå. Det skjedde når en senere ungskogpleie allerede lå i planen. Nå viser slike flater «Foryngelse» og effekten av planting, både på web og i SkogIQ Felt. Ungskogpleie viser ingen gevinst når treantallet er under eller nær målet: kortet sier at det ikke er behov for ungskogpleie nå. Treantall etter regulering forklares som mål når flaten er forynget.

## 2.48.0 – 🌍 Karbon per bestand – med tiltak og hogstform (2026-12-04)

*Nytt.* Bestandspanelet har fått et karbonkort. Det viser hvor mye CO₂ bestandet har lagret, hvor mye det binder per år, og netto endring de neste 10 årene med tiltakene i planen. Under «Karbon med tiltak og hogstform» ser du lageret år for år de neste 30 årene, med og uten tiltakene, og hvor mye hvert hogsttiltak tar ut. Der sammenlignes også flatehogst, skjermstilling, gruppehogst og bledning med fri utvikling over 100 år: gjennomsnittlig karbonlager, hogd tømmer og nåverdi side om side, så du ser hva karbonet koster. Tall med tusenskille blir nå også oversatt riktig i den engelske versjonen.

## 2.47.0 – ⬆ Oppdaterte biblioteker og Node 26 (2026-12-03)

*Forbedret.* Serveren kjører nå på Node.js 26, som er gjeldende LTS-versjon. «Spør AI» og SkogIQ-lederen i den virtuelle skogen bruker Anthropic sitt SDK versjon 1 med den nye API-versjonen. Den virtuelle skogen og AR bruker Three.js 0.187, kartberegningene Turf 7.5 og QR-koden for å sende planen til mobilen qrcode-generator 2. Feilmeldingene på innloggingssiden vises nå også på engelsk.

## 2.46.0 – 🛡 Hovedadministrator og administrator (2026-12-03)

*Nytt.* Adminsiden har fått to nivåer. Hovedadministratoren kan gjøre andre brukere til administrator og fjerne rettigheten igjen. Administratorer som blir utnevnt, kan administrere vanlige brukere, men kan ikke gi admin videre og kan ikke sperre, slette eller lage passordlenke for andre administratorer. Brukerlista viser hvem som er «hovedadmin» og «admin».

## 2.45.4 – 🛠 Mindre forbedringer (2026-12-03)

*Forbedret.* Mindre rettelser og forbedringer i appen.

## 2.45.2 – 🛠 Mindre forbedringer (2026-12-03)

*Forbedret.* Mindre rettelser og forbedringer i appen.

## 2.45.1 – 🛠 Mindre forbedringer (2026-12-02)

*Forbedret.* Mindre rettelser og forbedringer i appen.

## 2.44.0 – 🔎 Se alt som ligger i kartet med ett trykk (2026-12-02)

*Nytt.* Et klikk eller trykk i kartet viser nå alt planen har i punktet, ikke bare bestandet. Under bestandet kommer «Også her»: nøkkelbiotoper, naturtyper, arter, kulturminner, vann og vern, veier, stier og veipunkter, registreringer og skifter. Linjer og punkter er lette å treffe, også når kartet er zoomet ut. Trykk på en rad for detaljer, eller gå rett til PEFC, Veier eller skifteplanen. Bestand med nøkkelbiotop i eller inntil seg får et tydelig merke, og et klikk på «MiS»-merket virker også. Det samme gjelder i SkogIQ Felt og SkogIQ Entreprenør, der veier og stier fra planen også vises i kartet.

## 2.43.0 – 🌿 Nøkkelbiotoper vises tydelig i bestandet (2026-12-02)

*Nytt.* Ligger det en nøkkelbiotop (MiS) eller et biologisk viktig område i eller inntil bestandet, vises et tydelig varsel øverst i bestandspanelet, både på web og i SkogIQ Felt. Varselet sier om bestandet kan hogges: «Nei» når det meste av bestandet er nøkkelbiotop (PEFC kravpunkt 22), «Delvis» når en del av det er det – med hvor mange dekar som må stå igjen – og «Ja, med hensyn» når figuren grenser til bestandet. Planlagt hogst i et bestand som ikke skal hogges, gir et eget varsel, og knappen «Vis nøkkelbiotopen i kartet» viser figuren. Tiltaksmotoren foreslår nå hogst i resten av et bestand der bare en liten del er nøkkelbiotop.

## 2.42.0 – ✏ Tegn traktorveier og stier i kartet (2026-12-02)

*Nytt.* Knappen «Tegn» i kartet har fått en meny: bestand, traktorvei eller sti. Klikk langs linjen i kartet, angre siste punkt med ↶, og fullfør med dobbeltklikk eller «Fullfør». Punkter nær en eksisterende vei eller sti festes til den, så en ny traktorvei kobles riktig på bilveien. Traktorveier legges i Veier-fanen, der navn, klasse og tilstand kan endres, og brukes til terrengtransport. Tegnede stier kan slettes ved å klikke på dem. Veier og stier ligger nå øverst i kartet og er lettere å treffe.

## 2.41.0 – 📐 Grunnflate og høyde rett i bestandspanelet (2026-12-02)

*Forbedret.* Under nøkkeltallene i bestandet ligger nå en kompakt linje: «Registrer grunnflate og høyde». Trykk på den, skriv inn grunnflate (m²/ha) og høyde, og se nytt volum mot planen med en gang. «Lagre» spør om volumet og tilveksten skal oppdateres. Vil du heller telle trær med relaskop, bytter du med ett trykk. Finnes både i fullversjonen og i SkogIQ Felt.

## 2.40.1 – 📐 Relaskopmåling: høyde kreves for nytt volum (2026-12-02)

*Forbedret.* Volumet regnes nå bare ut fra målt høyde, ikke fra høyden i planen. Uten høyde gir målingen bare grunnflate, og du blir spurt om du vil lagre likevel. Bestandet oppdateres bare fra målinger med høyde, og kortet i bestandspanelet viser hvilke målinger som mangler høyde.

## 2.40.0 – 📐 Relaskopmåling i felt og på web (2026-12-02)

*Nytt.* Ny registreringstype: relaskopmåling. Tell trærne per treslag med store knapper (grensetrær teller en halv), velg relaskopfaktor (1, 2 eller 4) og legg inn overhøyde eller middelhøyde. SkogIQ regner ut grunnflate og volum med en gang. Etter lagring får du se hva alle målingene i bestandet viser mot planen, og blir spurt om volumet og tilveksten skal oppdateres. Treslagsfordelingen og bonitet (fra overhøyde og alder) kan oppdateres samtidig. Fungerer både i SkogIQ Felt på mobilen og i fullversjonen, og målingene synkes mellom dem. Oppdateringen kan angres i bestandspanelet.

## 2.39.2 – 🛠 Mindre forbedringer (2026-12-02)

*Forbedret.* Mindre rettelser og forbedringer i appen.

## 2.38.2 – 🛡 Datavakt, og naturtyper (DN-håndbok 13) virker igjen (2026-12-01)

*Rettet.* En ny datavakt lager en skogbruksplan fra gnr/bnr og henter miljødata, veier, priser og kommuneanalyse hver tredje time. Eieren får varsel på mobilen når noe slutter å virke, og når det virker igjen. Første kjøring fant at Miljødirektoratet har fjernet tjenesten for naturtyper etter DN-håndbok 13. Disse naturtypene hentes nå fra Miljødirektoratets datasett med verdi etter veilederen M-1941. Svært viktige (A) og viktige (B) lokaliteter kommer med i PEFC-miljødataene som før.

## 2.38.1 – 🛠 Skogbruksplan fra gnr/bnr virker igjen (2026-12-01)

*Rettet.* NIBIO har sluttet å levere kartdata som KML og vektorfliser. Derfor stoppet «Lag skogbruksplan» med feilen «Unsupported output format (kml)» ved tidligere skogbruksplan. SkogIQ henter nå flatene som SVG-kart med egenskapene fra NIBIO og setter dem sammen igjen, med samme nøyaktighet som før. Dette gjelder tidligere skogbruksplan, SR16, MiS, markslag (AR5), jordsmonn og vegetasjonskart, og også kommuneanalysen, PEFC-miljødata og SR16 for hogstmaskindata.

## 2.38.0 – 🧭 Hele menyen uten å skrolle (2026-11-30)

*Forbedret.* Sidemenyen på PC er tettere, så alle knappene får plass uten skrolling, også på bærbare med lav skjerm. Tilbakemelding, profil, språk og tema ligger i to kolonner nederst. Med den nye knappen ‹ nederst gjør du menyen smal med bare ikoner, så kartet blir større. Navnet vises når du holder musa over et ikon, og valget huskes til neste gang. På mobil er menyen som før.

## 2.37.1 – 📊 Produksjon rett fra menyen (2026-11-30)

*Forbedret.* Innkjøpere og entreprenører har fått en egen Produksjon-knapp i menyen, ved siden av Nettverk, Spør AI og Data. Den åpner produksjonsplanen for tømmer i fullskjerm med ett trykk, både på PC og mobil.

## 2.37.0 – 📊 SkogIQ Produksjon – produksjonsplan for tømmer (2026-11-30)

*Nytt.* Produksjonsplanleggeren Tømmerplan er nå en del av SkogIQ, som en egen fullskjermside (produksjon.html) uten kart, for innkjøpere og entreprenører. Den planlegger hele kjeden fra hogstmaskin og lassbærer til velteplass, tømmerbil og mottak, og varsler om flaskehalser, full velteplass, lagringstid og stengte veger. Ordre fra Skogdata VSYS (IO, SO og PO) kan leses inn som før. Hogst- og tynningsoppdrag i SkogIQ hentes inn som drifter med volum per sortiment, middelstamme, driftsvanskelighet, koordinater og periode. Planen lagres på kontoen og er den samme på PC og mobil. Lenke under Planer, i kommandopaletten, i Nettverk og i SkogIQ Entreprenør. Personvernerklæringen er oppdatert (versjon 1.22): produksjonsplanen lagres på kontoen, er privat for brukeren og slettes med kontoen.

## 2.36.0 – ❄ Snødybde i bestandspanelet (2026-11-29)

*Nytt.* Under Oversikt i bestandspanelet ser du nå snødybden for bestandet i dag, fra NVE seNorge. Stolper viser de to siste dagene og prognosen 8 dager fram, og teksten forteller om snøen øker eller minker.

## 2.35.0 – 🔗 Slå sammen skifter, og enklere meny (2026-11-27)

*Nytt.* Under Jord › Skifter kan du slå sammen to eller flere skifter til ett. Trykk «🔗 Slå sammen» og velg skiftene i tabellen eller kartet. Det største skiftet beholder nummeret. Flatene slås sammen i kartet. Der skiftene har ulik vekst, brukes veksten med størst areal. Den nyeste jordprøven beholdes. Gjødslingen fordeles på hele skiftet med samme totale mengde, og sprøytejournal, beiteplan og maskindata følger med. Før du bekrefter, ser du hva som skjer, for eksempel om skiftene ikke ligger inntil hverandre. Menyen er også enklere: Skog, Jord, Husdyr og Gården velges med fanene øverst i panelet. Planer har fast plass øverst i menylinja, og Nettverk, Spør AI og Data har fast plass nederst. Trykk på eiendomsnavnet øverst i panelet for å bytte plan.

## 2.34.1 – 🗺 Ingen lyse streker mellom kartflisene (2026-11-27)

*Rettet.* På PC-er med skjermskalering som ikke er et helt tall, for eksempel 125 % i Windows, kunne det komme tynne, lyse streker mellom flisene i kartet, både i bakgrunnskartet og i kartlag som kommuneplaner. Strekene er borte, også i SkogIQ Felt.

## 2.34.0 – 🧩 Oversikt over teigene (2026-11-27)

*Nytt.* Har eiendommen flere teiger, får Skogoversikt og Bestand en teigvelger øverst. Med ‹ og › blar du fra teig til teig, og kartet zoomer til teigen og markerer den. Nøkkeltallene, hogstklassediagrammet, neste tiltak og bestandslisten viser da bare den teigen. Kortet Teiger i Skogoversikt viser alle teigene med areal, antall bestand, volum, hogstmoden skog og planlagte tiltak. Trykk på en teig i kortet eller på teignavnet i kartet for å gå til den. Teigene finnes fra eiendomsgrensen og fra teignummeret på bestandene. Du finner dem også i søket (Ctrl K).

## 2.33.0 – 🧭 Skog, Jord, Husdyr og Gården – hver med sitt dashboard (2026-11-27)

*Forbedret.* Øverst i menylinja velger du område: 🌲 Skog, 🌾 Jord, 🐄 Husdyr eller 🏡 Gården. Menylinja viser da bare fanene for området, og hvert område åpner på sitt eget dashboard med nøkkeltall, det som må følges opp, og snarveier. Jord har Skifter, Gjødsling, Plantevern, Maskin og Krav. Husdyr har Dyr og fjøs, Gjødsel, Fôr og beite, Mattilsynet og Produksjonstilskudd. Gården samler det som gjelder hele eiendommen: Verdi, Klima, Tilskudd, KSL og Rapporter, med klimabalanse, tilskudd, KSL-avvik og kommende frister på dashboardet. Arealfordeling, kommunale planer og Marka ligger nå i Gårdsoversikten. Planer, Nettverk, Spør AI og Data finnes i alle områdene. Appen husker området du sist brukte, og går du til en fane fra søket eller en lenke, bytter området automatisk.

## 2.32.0 – 🌲 Ryddigere bestandspanel (2026-11-27)

*Forbedret.* Bestandspanelet til høyre er delt i faner: Oversikt med nøkkeltall og tiltak, Skogdata med treslag og redigering, Terreng og miljø med kantsone, bratthet, markfuktighet, naturverdier, Marka og arealplan, og Satellitt. Øverst står en kort linje med areal, treslag, bonitet, hogstklasse, alder og volum, og merker for det som krever oppmerksomhet, for eksempel hogstmoden, kantsone eller bratt terreng. Et trykk på et merke åpner riktig fane. Panelet husker fanen du sist brukte, også når du bytter bestand.

## 2.31.0 – 🗺 Skogbruksplanen rett til ArcGIS (2026-11-27)

*Nytt.* Under Data › ArcGIS kobler du til ArcGIS Online eller din organisasjons ArcGIS Enterprise, og overfører skogbruksplanen med ett trykk. Den blir et lag i din egen ArcGIS-organisasjon med bestand, tiltak, veier, punkter, eiendom, miljø og skader, og kan brukes i ArcGIS Pro, Field Maps og Dashboards. Laget kan oppdateres automatisk når planen endres. Innloggingen skjer hos ArcGIS, og SkogIQ ser aldri passordet. Uten innlogging kan du laste ned planen som Shapefile for ArcGIS Pro. Personvernerklæringen er oppdatert til versjon 1.21, fordi Esri (ArcGIS) er en ny mottaker når du selv velger å overføre. Du må godta den nye versjonen.

## 2.30.0 – ⚠ Skadevarsel for skog de neste 5 døgnene (2026-11-27)

*Nytt.* Under Skogbrand › Varsel 5 døgn ser du anslått skogskade fra storm og snøbrekk, og skogbrannfaren, for alle kommuner med skog de neste 5 døgnene. Kommunene med størst skade står øverst. Skogen i hver kommune er beregnet fra skogressurskartet SR16, og været fra Meteorologisk institutt oppdateres hver 3. time. Du kan sortere på storm, snø eller brannfare, søke etter kommune og se kommunene i kartet. Med «Simuler →» går du rett til skadesimuleringen for kommunen, med værprognosen fylt inn. Personvernerklæringen er oppdatert til versjon 1.20, fordi varselet har en ny tjeneste på serveren. Den bruker ingen opplysninger om deg, og du trenger ikke godta på nytt.

## 2.29.0 – 🧪 Skadesimulering for hele kommunen (2026-11-27)

*Nytt.* I fanen Kommune kan du nå simulere storm, snøbrekk, skogbrann, granbarkbille og tørke på alle skogflatene i kommunen. SR16 skrives fram til i år. Værprognosen kan hentes i et rutenett over kommunen, slik at vind og snø varierer fra sted til sted. Skogbrann regnes på et rutenett rundt et startpunkt du velger i kartet, med arealtyper fra AR5. Myr brenner dårlig, og vann, bebyggelse og vei stopper brannen. Du ser hvor brannen er time for time, og hvilken bebyggelse den når fram til. Resultatet vises som varmekart med de mest utsatte områdene, fordelt på treslag. Du kan slå opp berørte eiendommer (gnr/bnr) og laste ned en rapport som PDF.

## 2.28.0 – 🧪 Simuler skade før den skjer (2026-11-27)

*Nytt.* I fanen Skogbrand ligger en ny del for simulering. Du velger skadetype og vær, og ser hvilke bestand som kan rammes, hvor mye, berørt volum, verditap og om forsikringen trolig dekker skaden. Skadetypene er storm (vindkast, vindretning og mark), snøbrekk (nysnø, snøtype og temperatur), skogbrann (tørrhet, vind og tid før brannen er under kontroll, med spredning bestand for bestand), granbarkbille (varme dager, graddager, tørke og vindfall) og tørke (dager uten nedbør og temperatur). Scenarioet kan hentes fra værprognosen. Resultatet vises i kartet med fargeskala og vindpil, og en kurve viser hvordan omfanget øker. Modellene er forenklede anslag for planlegging og beredskap.

## 2.27.0 – 🔥 Samrådsskjema ved skogbrannfare i hogstoppdrag (2026-11-26)

*Nytt.* Hogst- og tynningsoppdrag har fått fanen «🔥 Samråd». Skogbrannfaren fra Meteorologisk institutt hentes for oppdragets bestand. Ved stor fare er samråd mellom entreprenør og tømmerkjøper eller oppdragsgiver obligatorisk, og ved ekstra stor fare skal brannvesenet forespørres. Skjemaet fylles ut digitalt, og mye hentes fra planen. Det dekker risikovurdering, utstyr, sikringstiltak, beslutning, tid for nytt samråd og deltakere. Entreprenør og oppdragsgiver bekrefter skjemaet digitalt. Det ferdige skjemaet lastes ned som PDF eller sendes rett til brannvesenet. Du får varsel når samråd mangler eller tiden for nytt samråd er passert, også når oppdraget settes i gang. Personvernerklæringen er oppdatert til versjon 1.19, fordi skjemaet lagrer navn og telefon til deltakerne. Du trenger ikke godta på nytt.

## 2.26.1 – 🌲 Diskret markagrense i kartet (2026-11-26)

*Forbedret.* Markagrensa vises nå som en tynn, stiplet grønn linje uten fyllfarge, slik at bestandene og kartet under er lette å se.

## 2.26.0 – 🌲 Oslomarka og markagrensa (2026-11-26)

*Nytt.* Ligger eiendommen i området rundt Oslo, sjekkes markagrensa automatisk mot Kartverkets kartdata. Under Oversikt ser du hvor stor del av eiendommen og hvilke bestand som ligger i Marka, og hva markaloven betyr for deg. Hogst og skogkultur er tillatt. Bygging er forbudt, også veier, med mindre en kommunal plan åpner for det eller kommunen gir dispensasjon. Motorferdsel følger markaloven, men transport i skogbruket er tillatt. Det skal også tas hensyn til friluftslivet. Markagrensa er et eget kartlag. Du får varsel når en planlagt vei går gjennom Marka, informasjon når velteplassen for tømmertransport ligger i Marka, og hensynene følger med i oppdragene til entreprenøren.

## 2.25.0 – 🏛 Mattilsynet-krav for husdyrhold og KSL for planteproduksjon (2026-11-26)

*Nytt.* Under Skifteplan › Husdyr ligger en ny del for Mattilsynet. Den viser hvilke krav som gjelder for dyreholdet ditt, med status og lenke til forskriften. Der fører du journalene Mattilsynet kan be om ved tilsyn, som sykdom og dødelighet, tilsyn og teknisk kontroll, temperatur for melk og egg, vannprøver, fôr, kadaver og besøkslogg. Du legger også inn produsentnummer, tilsynsrutine, smittevern og beredskapsplan, og avstemmer mot Husdyrregisteret. Umeldt mistanke om smittsom sykdom og melk over 8 °C varsles. Knappen 📁 Tilsynsmappe skriver ut alt samlet, også legemiddeljournalen. KSL har fått kapitlene Potet, Grønnsaker, frukt og bær, Honning og Juletre. Potet og grønnsaker velges automatisk ut fra skifteplanen. Personvernerklæringen er oppdatert til versjon 1.18, fordi besøksloggen lagrer navn på besøkende i planen din. Du trenger ikke godta på nytt.

## 2.24.0 – 🚛 Tømmertransport til terminal – uten blemmer (2026-11-26)

*Nytt.* Under Veier › Tømmertransport legger du inn velteplass eller hentested i kartet. SkogIQ beregner kjøreruten for tømmerbilen til Lierstranda tømmerterminal (eller en annen leveringsplass) og kontrollerer hele ruten mot åpne data fra NVDB: bruksklasse for tømmertransport (totalvekt og vogntoglengde), vinterbruksklasse og telerestriksjoner som gjelder i dag, høydebegrensninger og lastebilforbud. Skogsbilveiene i planen er også med. Der fullt vogntog ikke er tillatt, viser appen om det går uten henger, og hvor hengeren kan kobles på, eller den finner en omkjøring. Du ser også antall lass. Lierstranda avvikles etter planen innen utgangen av 2027, og det står i appen. Personvernerklæringen er oppdatert (versjon 1.17) med rutetjenesten Valhalla (FOSSGIS, EU), og alle må godta vilkårene på nytt.

## 2.23.0 – 📲 SkogIQ Entreprenør – feltløsning for entreprenører (2026-11-26)

*Nytt.* Skogeieren tildeler oppdraget og gjør miljøsjekken på web, og sender det med hele planen til en entreprenør i Nettverk (Oppdrag › Utfører). Entreprenøren gjennomfører oppdraget i SkogIQ Entreprenør på mobilen. Der registreres framdrift og mengde per bestand, miljøsjekken i felt, avvik med bilde og posisjon, og ferdigmelding med signatur – uten PDF-skjema, og det fungerer uten nett. Rapporten går tilbake til skogeieren, som tar den inn i planen med ett trykk: tiltakene blir utført med dato, areal og mengde. Støtter hogst, tynning og skogkultur. Personvernerklæringen er oppdatert (versjon 1.16), og alle må godta vilkårene på nytt fordi planen nå kan deles med en entreprenør.

## 2.22.1 – Panelet kan vises igjen etter at det er skjult (2026-11-26)

*Rettet.* Når panelet til høyre ble skjult med pila, havnet pila utenfor skjermen, så panelet ikke kunne åpnes igjen. Nå ligger pila i stripen som er igjen, og et trykk hvor som helst på stripen viser panelet. Panelet åpnes også når du velger en fane i menyen.

## 2.22.0 – 🗺️ Ryddigere kart (2026-11-26)

*Forbedret.* Mindre som ligger oppå kartet. Trykk i kartet gir nå én samlet boks, «Her ligger», med bestandet, tiltak, uproduktiv mark, naturtyper, arter, kulturminner og arealplan – i stedet for flere bokser og verktøytips oppå hverandre. Panelet bytter ikke lenger fane av seg selv; trykk «Åpne bestandet» for detaljene. Tegnforklaringen er lukket fra start, har ryddige seksjoner og husker om du har åpnet den. Meldingene vises én om gangen, forsvinner av seg selv og lukkes med et trykk. Velkomsten er et lite kort i hjørnet som lukkes når du tar kartet i bruk. På mobil er verktøylinjen én rad, og zoomknappene ligger ikke lenger oppå knappene.

## 2.21.0 – 🎯 Virtuelle prøveflater fra hogstmaskindata (2026-11-25)

*Nytt.* Når du leser inn en hpr-fil fra hogstmaskinen under Data › Hogstmaskindata, lages det prøveflater på 400 m² med 40 m mellomrom over arealet som er hogd. Stammene på hver flate gir stammetall, grunnflate, middeldiameter, anslått høyde, volum og treslag – som en prøveflate i takst, men målt av maskinen. Per bestand sammenlignes volumet med planen, med avvik og vurdering. Ved flatehogst kan volumet i andre hogstmodne bestand med samme treslag kalibreres med samme faktor, og det kan angres. Flatene kan vises i kartet og lastes ned som CSV eller GeoJSON. Ved tynning viser flatene bare uttaket. Fører-ID i fila leses ikke.

## 2.20.0 – 📊 Rådgivere i nettverket (2026-11-25)

*Nytt.* Rådgivere beskriver nå i Min profil hva slags rådgiver de er – skogbruk, landbruk, regnskap, revisjon, skatt og økonomi, juss, bank eller forsikring – med en kort tekst. De velger selv om skogeiere og gårdbrukere kan finne dem og be om kobling under Nettverk, eller om de vil være skjult og invitere kundene sine selv. En skogeier kan knytte seg til flere rådgivere, som står under «Mine rådgivere» med chat. Rådgivere uten kommuner vises i hele landet. Rådgivere som var registrert fra før, blir bedt om å fylle inn opplysningene ved neste innlogging. Personvernerklæringen er oppdatert (versjon 1.15).

## 2.19.0 – 📈 Nye planer skrives fram til i år – og du får vite det (2026-11-25)

*Forbedret.* Alder og volum i en ny plan gjelder nå alltid for i år. Planer fra gnr/bnr: SR16 er målt for flere år siden, og alder og volum skrives fram med vekstmodellen, også der bare volumet er kjent. Sammendraget sier nå tydelig hvor mange bestand som er skrevet fram og fra hvilket år, og volumet vises som stående volum i år. Import av SOSI, GeoJSON og CSV: takståret leses fra filen (TAKSTAAR, REGAAR o.l.), eller du fyller det inn i det nye feltet «Dataene gjelder år». Før ble importerte data alltid regnet som årets. Sikkerhetskopier skrives også fram. Hvert bestand får en merknad om framskrivingen.

## 2.18.0 – 🪓 EUDR i hogstoppdragene – og raskere oppdrag (2026-11-25)

*Forbedret.* EUDR henger nå sammen med hogst- og tynningsoppdragene. Hvert hogstoppdrag har en egen EUDR-fane som sjekker bestandene i oppdraget: miljøfigur, omdisponering, plan for foryngelse, kartflater, tømmerkjøper og sjekklisten. Når oppdraget markeres som utført, lages leveransen automatisk med bestand, tømmerkjøper og mengde – målt av hogstmaskinen når produksjonsfilene er lest inn. Du kan skrive ut informasjonen til kjøperen og laste ned geolokasjonen rett fra oppdraget. Det er fortsatt usikkert om og når EUDR blir innført i Norge. Oppdragene er også mye raskere: på en eiendom med 720 bestand tok et fanebytte før rundt ett sekund, og å endre et felt tok 2,5–6 sekunder. Nå skjer begge deler med en gang. Kartet tegner bare bestandene som faktisk er endret, og skjemaet beholder fokuset mens du skriver.

## 2.17.0 – 🌍 EUDR – avskogingsfritt og lovlig tømmer (2026-11-25)

*Nytt.* Den nye fanen EUDR hjelper deg å dokumentere at tømmeret er avskogingsfritt og lovlig etter EUs avskogingsforordning. NB: Det er usikkert om og når EUDR blir innført i Norge – forordningen er ikke tatt inn i EØS-avtalen, men gjelder i EU fra 30. desember 2026, så tømmer som selges til EU kan likevel trenge dokumentasjon. Fanen sjekker foryngelse, miljøfigurer og kartflater i planen. Den har en sjekkliste du bekrefter selv, GeoJSON med geolokasjon av eiendommen og hogstflatene, forenklet engangserklæring for små skogeiere og en oversikt over leveranser med informasjon til kjøperen. Den ukentlige kildesjekken følger med på statusen i Norge. Personvernerklæringen er oppdatert (versjon 1.14) fordi EUDR-dokumentasjonen kan inneholde kontaktinfo til kjøpere.

## 2.16.0 – 💰 Tilskudd du kan søke om (2026-11-25)

*Nytt.* Den nye fanen Tilskudd viser hvilke ordninger gården kan søke om – produksjonstilskudd, avløsning, regionalt miljøtilskudd, drenering, SMIL, skogkultur, klimatiltak i skog, veibygging, beitelag og flere. For hver ordning ser du om den er aktuell for deg og hvorfor, hva den kan gi i kroner ut fra planen, krav og vilkår, frist og hvem du søker hos. Alt tilpasses fylket og kommunen gården ligger i, med lenke til Statsforvalteren der satsene er regionale, og du får en oversikt over de neste fristene. Satser og krav sjekkes hver uke mot Landbruksdirektoratet, så du får beskjed når noe endres eller det kommer nye ordninger.

## 2.15.0 – 🎄 Jul i den virtuelle skogen (2026-11-21)

*Nytt.* Fra 20. november til nyttår står det et pyntet juletre med stjerne, lys og gaver i den virtuelle skogen. Nisser og reinsdyr holder deg med selskap, og de lave granene rundt deg har fått julepynt. Det virker også med VR-briller. Knappen 🎄 Jul skjuler pynten, og temaet forsvinner av seg selv 1. januar. Administrator kan nå også slette enkelte sikkerhetskopier på admin-siden.

## 2.14.0 – 🌍 Klimabalansen for hele gården (2026-11-21)

*Nytt.* Den nye fanen Klima regner ut gårdens samlede CO₂-balanse i tonn CO₂-ekvivalenter per år. Utslipp fra husdyr (metan og lystgass), gjødsling, kalk, dyrket myr, diesel, strøm og innkjøpt gjødsel og kraftfôr stilles opp mot bindingen i skogen (tilvekst minus planlagt hogst). Du ser netto balanse, hva som teller mest, og hvilke tiltak som gir størst effekt. Dyr, skifter, gjødsling og skog hentes fra planen, og diesel, strøm, kalk og myr fyller du inn selv. Metoden er IPCC med de samme faktorene som Norges klimagassregnskap.

## 2.13.0 – 🧭 Vis bare det du driver med (2026-11-21)

*Nytt.* Ikke alle har både skog, jord og husdyr. Første gang du åpner en eiendom, spør SkogIQ.ai nå hva du driver med: 🌲 skog, 🌾 jord og/eller 🐄 husdyr. Alt står på som standard, og appen foreslår ut fra hva som finnes på eiendommen (bestand, jordbruksareal, dyr og driftsbygninger). Fanene for det du ikke bruker, skjules, og dataene blir liggende. Du endrer valget når som helst med «Tilpass» øverst i Oversikt. Valget gjelder per eiendom og følger med til andre enheter. Rollen Skogeier heter nå Skogeier/gårdbruker.

## 2.12.0 – 🔎 Ukentlig sjekk av lover, satser og priser (2026-11-21)

*Forbedret.* SkogIQ.ai sjekker nå hver uke om lover og forskrifter, tilskuddssatser, PEFC og KSL, veiledere, tømmerpriser fra SSB og datakildene er endret. Eieren får beskjed og et forslag til oppdatering. Første sjekk fant flere endringer som nå er rettet. Gjødselforskriften ble endret 6. oktober 2026: fosforgrensene gjelder fra 2028, og fram til da er grensen 3,5 kg P/daa. Fosfor per dyr følger nå normtallene i forskriften (melkeku 15 kg, ammeku 8 kg, verpehøne 120 g osv.). KSL kapittel 1, 10 og 15 er oppdatert til nye versjoner (2026.9d, 2026.10b og 2026.10). I tillegg er lenkene til forskriftene om hest, landbruksveier og allmenngjøring av tariff rettet, og rundt 20 døde lenker er byttet ut.

## 2.11.0 – 🏠 Plass i fjøset og 💰 produksjonstilskudd (2026-11-21)

*Nytt.* Husdyr-fanen viser nå om det er plass nok i fjøset, sauehuset, stallen eller hønsehuset. Kravene er hentet fra forskriftene om storfe, småfe, høns og kalkun og svin, og der forskriften ikke har tall per dyr, brukes vanlige anbefalinger. Du ser hvor mange dyr til det er plass til, og får varsel om båsfjøs som må legges om til løsdrift innen 2034. Driftsbygninger kan hentes fra landbrukstaksten. Nytt er også et anslag på produksjonstilskudd med Landbruksdirektoratets satser for 2025: husdyr, driftstilskudd, beite og utmarksbeite, areal per sone, kulturlandskap og avløsning. I tillegg er det rettet en feil i den engelske versjonen: tekster med kolon og parentes, som «Fjøset: for lite plass (…)», ble ikke oversatt.

## 2.10.0 – 🌿 Beiteplan og KSL for husdyr (2026-11-20)

*Nytt.* Husdyr-fanen i Skifteplan har fått beiteplan: legg inn når og hvor dyrene beiter – på innmarksbeite, eng (høstbeite) eller i utmark – og se beitetrykket i hver periode, hvor godt beitene utnyttes, og om hele beitesesongen er dekket. Beitekart fra NIBIO viser beitelagene i utmark, tapsprosent for sau og lam og antall sau per km². KSL har fått sjekklistene for husdyr: drøvtyggere (også lama og alpakka), storfe, småfe, melk, svin, fjørfe, egg, oppal, slaktekylling, kalkun og hest i næring. De krysses av automatisk ut fra dyreholdet.

## 2.9.0 – 🐄 Husdyr: gjødsel og fôrbalanse (2026-11-20)

*Nytt.* Skifteplanen har fått fanen Husdyr. Legg inn dyrene på gården – melkekyr, ammekyr, ungdyr, sau, geit, hest, alpakka, høner, kylling, kalkun eller gris – så beregnes husdyrgjødsla: mengde, fosfor, om spredearealet holder mot fosforgrensen i gjødselforskriften, og om gjødsellageret er stort nok. «Fordel på skiftene» legger husdyrgjødsla inn i gjødslingsplanen etter fosforbehovet. Fôrbalansen viser behovet for vinterfôr, beite og kraftfôr mot avlingene på skiftene, med antall rundballer og hvor mye eng som eventuelt mangler. Tallene per dyr er typiske og kan justeres.

## 2.8.0 – 🎙 Snakk med SkogIQ-lederen (2026-11-20)

*Nytt.* I den virtuelle skogen kan du nå stille spørsmål til SkogIQ-lederen med stemmen: trykk 🎙 i panelet, eller hold inne venstre grep med VR-briller. Talen gjøres om til tekst av nettleserens egen talegjenkjenning (Google, Apple eller Meta). Første gang må du si ja til det. SkogIQ.ai lagrer verken lyd eller tekst. Personvernerklæringen er oppdatert til versjon 1.13 med den nye behandlingen og tredjeparten, så alle må godta den på nytt ved neste innlogging.

## 2.7.0 – 🌐 SkogIQ.ai på engelsk (2026-11-20)

*Nytt.* Hele løsningen kan nå brukes på engelsk – fullversjonen, SkogIQ Felt, rapporter, utskrifter, admin og innloggingen. Norsk er fortsatt standard. Bytt med EN/NO-knappen i sidemenyen, under 🌐 Språk / Language i Om-boksen, i SkogIQ Felt under Mer › Innstillinger, eller med EN-knappen på innloggingssiden. Valget huskes i nettleseren. Data fra eksterne kilder (stedsnavn, naturtype- og kulturminnebeskrivelser), tekst i 3D/VR og AI-svar er fortsatt på norsk. Ingen nye tredjeparter – ordboken ligger i appen.

## 2.6.0 – 🧑‍🌾 SkogIQ-lederen i den virtuelle skogen (2026-11-20)

*Nytt.* I den virtuelle skogen (og med VR-briller) kan du hente fram SkogIQ-lederen og spørre om stedet du står: hva som står her, når det kan hogges, om det trenger tynning eller ungskogpleie, hva tømmeret er verdt, planlagte tiltak, miljøhensyn og om du kan kjøre med maskin. Svarene kommer fra planens data – og med AI-nøkkel kan du stille frie spørsmål. Svaret står på en tavle ved lederen og leses opp. I VR: høyre grep henter lederen, høyre stikke og avtrekker velger spørsmål. Personvernerklæringen er oppdatert (versjon 1.12).

## 2.5.0 – 🔎 Egenskapssøk på bestand og tiltak (2026-11-20)

*Nytt.* Finn bestand og tiltak etter egenskaper – f.eks. «gran i hogstklasse III–IV på bonitet 14 eller bedre» eller «planlagte tynninger i år». Øverst i fanene Bestand og Tiltak: legg til vilkår, se antall, areal og volum, vis treffene i kartet og lagre søket. Lagrede søk følger planen og kan åpnes i SkogIQ Felt under Tiltak og Mer, der treffene utheves i kartet.

## 2.4.0 – 🌱 Ungskogpleie og tynning i Innsikt (2026-11-20)

*Nytt.* Oversikten foreslår nå hvilke bestand som trolig trenger ungskogpleie (HK II) og tynning (HK III–IV) – med areal, bestandsnummer og anslått uttak og rotnetto. «Legg inn tiltak» legger tiltakene rett inn i planen, og «Vis i kartet» farger bestandene etter skjøtselsbehov. Reglene er de samme som i kommuneanalysen. Takk for forslaget!

## 2.3.1 – 🏎 Kommuneanalysen tåler store kommuner (2026-11-20)

*Rettet.* Kommuneanalysen kunne få siden til å henge i flere minutter – og krasje, særlig på mobil – i store skogkommuner. Sjekken mot nøkkelbiotoper, verneområder, naturtyper, kulturminner og avstand til vei bruker nå et romlig rutenett og går i biter, analysen lagres kompakt, og bytte mellom fanene går mange ganger raskere. Ringsaker (60 000 skogflater): fra over to minutter frys til et par sekunder. Takk for meldingen!

## 2.3.0 – 🌲 Tynningsbehov i kommuneanalysen (2026-11-20)

*Nytt.* Kommuneanalysen har fått en fjerde kategori: tynning i hogstklasse III og IV. Den finner tett produksjonsskog på god nok bonitet (ut fra treantall og grunnflate i SR16) før skogen blir for høy, og anslår uttak og rotnetto. Fordelingen på gran, furu og lauv vises øverst – trykk for å se bare ett treslag – og listen kan sorteres på treslag. Kriteriene kan justeres.

## 2.2.0 – 🌲 Hvor mange er i skogen? (2026-11-20)

*Nytt.* Nederst i sidemenyen ser du nå hvor mange som har vært i SkogIQ.ai siste døgn, og hvor mange som er der akkurat nå (🌲 13 · 4 nå). Trykk for å se den lille skogen. I SkogIQ Felt ligger den under «Mer». Bare antall vises – aldri navn. Personvernerklæringen er oppdatert (versjon 1.11).

## 2.1.0 – 🌲 Skogen siste døgn (admin) (2026-11-20)

*Nytt.* Admin-siden viser nå hvor mange som har vært pålogget de siste 24 timene – som en skog. Hver bruker er et tre langs en tidslinje, og de som er i skogen akkurat nå, står i lysningen og svaier i vinden. Himmelen følger klokka, og gjengen får sin egen beskrivelse, fra «én ensom tømmerhogger» til «årsmøte i skogeierlaget».

## 2.0.0 – 🌲 SkogIQ.ai 2.0 (2026-11-19)

*Nytt.* Ny hovedversjon. SkogIQ.ai har vokst fra skogbruksplan til en komplett plattform for skogeiendommen: plan fra gårds- og bruksnummer på under ett minutt, også rett fra kartet i SkogIQ Felt; tiltak, oppdrag og tilbud i nettverket; kantsone mot vann (15/30 m) og PEFC-kontroll; SkogIQ Skogkarakter, landbrukstakst og stolpepotensial; ØK-kart, egne kartlag fra GPX/KML/KMZ, virtuell skog og AR; skylagring på alle enhetene dine – og nå et åpent API for integrasjoner og tilbakemeldinger som en samtale. Takk til alle som har testet og kommet med forslag underveis!

## 1.94.0 – 💬 Tilbakemeldinger blir en samtale (2026-11-19)

*Forbedret.* Du kan nå svare tilbake på svar fra SkogIQ.ai, og hele samtalen vises med tidspunkt under 📣 › Mine – også når statusen endres. Nye svar gir et rødt merke på 📣 (og på «Mer» i SkogIQ Felt). Svarer du på en sak som er løst, åpnes den igjen. Personvernerklæringen er oppdatert (versjon 1.10).

## 1.93.0 – 📌 Egne kartlag fra GPX, KML og KMZ (2026-11-19)

*Nytt.* Legg inn egne data som kartlag: mastefester og traséer fra Statnett eller nettselskapet, stier, poster, grøfter og annet. GPX (GPS/Garmin), KML/KMZ (Google Earth, Norgeskart) og GeoJSON leses inn under Data › Egne kartlag. Lagene lagres i planen, kan få navn og farge, slås av og på i lagvelgeren og vises også i SkogIQ Felt. Trykk på et objekt for navn og opplysninger. Takk for forslaget!

## 1.92.0 – 🔌 API for integrasjoner (2026-11-19)

*Nytt.* SkogIQ.ai har nå et dokumentert REST-API (/api/v1, OpenAPI 3.1) for regnskap, skogeierandelslag, ERP og andre systemer: planer, bestand (også GeoJSON), tiltak, oppdrag, feltregistreringer, kantsone, Skogkarakter og landbrukstakst. Administrator oppretter API-nøkler per bruker med lese- eller skrivetilgang, ser alle kall og kan trekke nøkler tilbake under Admin. Endringer fra API-et synkroniseres til appene. Personvernerklæringen er oppdatert (versjon 1.9) og må godtas på nytt.

## 1.91.0 – 💧 30 m kantsone i edellauv-, høgstaude-, storbregne- og sumpskog (2026-11-19)

*Forbedret.* Kantsonen mot vann er nå 30 m i bestand med edellauvskog, høgstaude- og storbregneskog (eng-, ore- og flommarkskog) og sumpskog, slik PEFC krever – ellers 15 m. Den beregnes på nytt når du endrer vegetasjonstype, og eksisterende planer oppgraderes automatisk.

## 1.90.0 – 💧 Kantsone 15 m mot bekker, elver og vann (2026-11-19)

*Nytt.* Alle planer får nå automatisk 15 m kantsone langs bekker, elver og vann (NVE og AR5) – også vann rett utenfor eiendomsgrensen. Kantsonen vises i kartet og i SkogIQ Felt, i bestandsinfo, på tiltakene og på arbeidsordren, og PEFC-kontrollen varsler for hogst, markberedning, gjødsling, ungskogpleie og sprøyting i kantsonen.

## 1.89.0 – ＋ Ny skogbruksplan rett fra kartet i SkogIQ Felt (2026-11-18)

*Nytt.* Ute i skogen kan du nå lage skogbruksplan i SkogIQ Felt: trykk «📍 Der jeg står» eller «✛ Velg i kartet». Appen finner eiendommen hos Kartverket, viser grensen og lager planen med samme data som fullversjonen – vanligvis på under ett minutt.

## 1.88.1 – 🌲 Nytt stempel for Skogkarakteren (2026-11-18)

*Forbedret.* Stempelet er tegnet på nytt som et klassisk segl: farget bånd med «SKOGIQ SKOGKARAKTER» og vurderingen med årstall, gran-symboler, stor karakter og poeng i midten. Tydeligere og lettere å lese, også i små størrelser.

## 1.88.0 – 🌲 SkogIQ Skogkarakter (2026-11-18)

*Nytt.* Ny karakter A–E for hvor godt og bærekraftig skogeiendommen drives, med eget stempel. Den bygger på foryngelse, oppfølging av tiltak, miljøverdier, langsiktig produksjon, dokumentasjon og skaderisiko, viser hva som gir flere poeng, og lagres per år. Karakteren er din egen og deles bare når du selv skriver ut karakterbeviset eller laster ned stempelet. Personvernerklæringen er oppdatert (versjon 1.8) og må godtas på nytt.

## 1.87.0 – 🏡 Landbrukstakst: skogverdien regnes som i takstpraksis (2026-11-18)

*Forbedret.* Skogverdien i landbrukstaksten ble for høy. Nå regnes den som takstmenn gjør: 80 % utnyttelsesgrad, faste kostnader (10 kr/daa per år) og hogstmoden skog fordelt over flere år. Normalskog av god middels bonitet gir ca. 3 800 kr/daa, på nivå med skogeierlagets anslag (ca. 4 000 kr/daa ved 4 %). Forutsetningene kan endres under 🌲 Skog.

## 1.86.0 – 🗺️ ØK-kart med høydekurver (2026-11-18)

*Nytt.* Nytt bakgrunnskart: ØK-kart (Kartverkets N5 Raster) med høydekurver for hver 5. meter, eiendomsnummer og bygninger – og den historiske førsteutgaven av ØK. Bestandsfargene blir gjennomsiktige, så terrenget synes. Også i SkogIQ Felt. Takk for tipset!

## 1.85.0 – 🏛 Bygninger hentes automatisk til landbrukstaksten (2026-11-16)

*Nytt.* Med ett trykk hentes bygningene på eiendommen fra Matrikkelen (Kartverket) – type, bygningsnummer og SEFRAK – og grunnflaten måles i kartet (FKB-Bygning). BTA anslås fra grunnflaten. Byggeår finnes ikke i åpne data og fylles inn selv; til da regnes 50 % restverdi.

## 1.84.1 – 🏡 Landbrukstakst: priskontroll etter lovendringen fra 1. juli 2025 (2026-11-16)

*Forbedret.* Priskontrollen følger nå konsesjonsloven § 9 a slik den gjelder fra 1. juli 2025: ubebygd eiendom alltid (også ren skog), bebygd med over 35 daa dyrka jord eller over 500 daa produktiv skog. Appen opplyser også om bindende forhåndsuttalelse om pris og at selgeren bærer risikoen ved for høy pris (§ 15 a).

## 1.84.0 – 🏡 Landbrukstakst (beregnet) (2026-11-16)

*Nytt.* Verdi-fanen beregner nå verdien av hele landbrukseiendommen etter metoden i konsesjonsloven og rundskrivene: skog og jord med avkastningsverdi (4 %), bygninger med kostnadsverdi, rettigheter og boverdi. Du får konsesjonsverdi/markedsverdi, odelstakst og åsetestakst, vurdering av priskontroll og konsesjonsplikt, og en takstrapport til utskrift. Personvernerklæringen er oppdatert (versjon 1.7).

## 1.83.0 – 🪵 Stolpepotensial for furu (2026-11-16)

*Nytt.* SkogIQ.ai finner furubestandene der det sannsynligvis står stolpetrær – ut fra furuandel, høyde, diameter, bonitet, alder og vei – med stjerner, kart og anslag på antall stolper og merverdi. Be om stolpebefaring i chatten til innkjøperne dine eller på e-post, få hint på hogsttiltak, og registrer stolpetrær med sjekkliste i felt.

## 1.82.0 – 🎄 Juletresjekken: et tips med glimt i øyet (2026-11-16)

*Forbedret.* Juletresjekken avslutter med et lite tips med glimt i øyet, for eksempel «SkogIQ har hørt at de beste juletrærne nesten alltid står hos naboen. Men ikke stol på AI.» Takk for tipset!

## 1.81.0 – Tilbud: svar i appen, «ikke aktuelt», varsel og påminnelse (2026-11-16)

*Nytt.* Innkjøpere og entreprenører åpner og svarer på tilbudsforespørsler direkte under Nettverk, og kan takke nei med «Ikke aktuelt» og en kort begrunnelse. Skogeieren får beskjed i chatten og ser nye svar under Nettverk › Svar på forespørslene dine, med merke på fanen. To dager før svarfristen får de som ikke har svart, en påminnelse. Personvernerklæringen er oppdatert (versjon 1.6).

## 1.80.0 – Tilbudsforespørsler til nettverket (2026-11-16)

*Nytt.* Be om tilbud fra innkjøperne og entreprenørene du er koblet til – du velger selv hvem. De får forespørselen i SkogIQ.ai under Nettverk › Tilbudsforespørsler og som melding i chatten, og ser status til de har fått svar. Andre kan fortsatt få en lenke på e-post eller SMS.

## 1.79.0 – Ny rolle: Rådgiver / regnskapsfører (2026-11-16)

*Nytt.* Du kan nå velge rollen Rådgiver / regnskapsfører (skogfaglig rådgiver, regnskap, skatt) når du registrerer deg eller i Min profil – alene eller sammen med andre roller.

## 1.78.1 – 🎄 Juletresjekken i SkogIQ Felt (2026-11-15)

*Forbedret.* Juletresjekken finnes nå også i SkogIQ Felt: trykk den runde 🎄-knappen i kartet for å se hvor du lettest finner et fint juletre – med markører i kartet, nissetips og snø.

## 1.78.0 – 🎄 Juletresjekken (2026-11-15)

*Nytt.* Fra 15. november til lille julaften viser knappen «🎄 Juletrær» i kartet hvor på eiendommen du lettest finner et fint juletre: ungskog med gran i passe høyde, moderat bonitet, lys rundt trærne og kort vei til bilvei. Med juletremarkører, nissetips og litt snø. God jul!

## 1.77.1 – Om SkogIQ.ai (2026-11-15)

*Forbedret.* Informasjon om hvem som har utviklet løsningen, at den er laget på fritiden og uten kommersielle formål, og hvordan du kan ta kontakt. Står på innloggingssiden, i appen, i SkogIQ Felt og på personvernsiden.

## 1.77.0 – Kommuner i Nettverk (2026-11-15)

*Nytt.* Innkjøpere og entreprenører velger kommunene de opererer i (spørres ved innlogging, kan endres i Min profil og Nettverk). Skogeiere ser bare aktører som opererer der de har skog – kommunene til planene teller automatisk, og flere kan legges til. Søk på navn eller velg et helt fylke.

## 1.76.0 – Profilbilde (2026-11-13)

*Nytt.* Last opp et bilde av deg selv under Min profil. Bildet vises i Nettverk – i katalogen, blant koblingene og i chatten – så du ser hvem du samhandler med. Du kan bytte eller fjerne det når som helst.

## 1.75.1 – Tetthet (a/b) fra treantall før regulering (2026-11-13)

*Forbedret.* «Rydding» heter nå «Tetthet» i hogstklasse I også. Der klassen mangler, beregnes a eller b fra treantall før regulering mot minste lovlige plantetall i forskriften (150, 100 eller 50 per daa etter bonitet). I barskog teller bare bartrærne.

## 1.75.0 – Rødlistede arter vurdert mot tiltak (2026-11-13)

*Nytt.* Bestandsinfoen viser rødlistede artsfunn fra Artskart, og om de påvirkes av de planlagte tiltakene: S1 direkte relevant, S2 betinget eller S3 ikke påvirket, med forklaring og lenker til rødlistevurdering og forskning. Nytt kartlag med funnene.

## 1.74.0 – Si det rett ut – tilbakemelding og forslag (2026-11-13)

*Nytt.* Trykk 📣 i sidemenyen (eller Mer i SkogIQ Felt) for å gi inntil fem stjerner og sende ros, barkbiller (feil) eller forbedringsforslag. Gode forslag som lar seg gjennomføre, løses i løpet av noen dager. Under «Mine» ser du status og svar.

## 1.73.2 – Røde eiendomsgrenser (2026-11-11)

*Forbedret.* Alle eiendomsgrenser i kartet er nå røde: planens egen grense, andre eiendommer og Kartverkets kartlag for eiendomsgrenser.

## 1.73.1 – E-post fra ditt eget e-postprogram (2026-11-11)

*Forbedret.* Ved «Glemt passord» kan du sende en ferdig e-post til administrator. Når innkjøpere og entreprenører inviterer en skogeier i Nettverk, får de en ferdig e-post med beskjed om forespørselen, eller en invitasjon til å registrere seg.

## 1.73.0 – Sikkerhetskopi (2026-11-11)

*Nytt.* Alle data på serveren kopieres kryptert hver natt, på serveren og utenfor Railway i EU. Tilbudsforespørsler, synk mellom PC og mobil, droneoppdrag og John Deere-koblinger lagres nå permanent og forsvinner ikke lenger ved oppdateringer.

## 1.72.1 – Kontakt for personvern (2026-11-11)

*Forbedret.* Personvernerklæringen (versjon 1.1) oppgir nå behandlingsansvarlig og e-post for spørsmål om personvern.

## 1.72.0 – Endre treslagsfordeling i SkogIQ Felt (2026-11-11)

*Forbedret.* I bestandskortet i SkogIQ Felt kan du endre andelene for gran, furu og lauv med «✎ Endre fordeling». Store −/+ 5 %-knapper gjør det lett med hansker, og summen vises underveis. Fordelingen synkroniseres til fullversjonen og brukes i volum og verdi.

## 1.71.0 – Rotnetto per treslag, og treslag i SkogIQ Felt (2026-11-11)

*Forbedret.* Verdiberegning, tiltak, rapporter og skadeberegning vekter rotnettoen etter treslagsfordelingen i bestandet. Bestandsinfoen viser rotnetto per treslag. SkogIQ Felt viser treslag og volum, og treantall per treslag i hogstklasse II kan registreres i felt.

## 1.70.0 – Treslag og volum i bestandsinfoen (2026-11-11)

*Nytt.* Bestandsinfoen viser treslagsfordeling (gran, furu, lauv) med kilde og volum per treslag, og andelene kan skrives inn. I hogstklasse II vises treantall per treslag før og etter regulering, beregnet eller registrert i felt.

## 1.69.0 – Vilkår og personvern (2026-11-11)

*Nytt.* Brukervilkår og personvernerklæring som godtas ved registrering, og ved neste innlogging for eksisterende brukere. Under Min profil kan du laste ned alle dataene dine, slå av bruksstatistikken og slette kontoen.

## 1.68.0 – Nettverk og chat (2026-11-11)

*Nytt.* Skogeiere kobler seg til innkjøpere og entreprenører under Nettverk, og partene chatter direkte i SkogIQ.ai. Ved innlogging ser skogeieren hvor mange innkjøpere og entreprenører som er med.

## 1.67.0 – Roller (2026-11-11)

*Nytt.* Velg én eller flere roller – skogeier, entreprenør, innkjøper eller offentlig – når du registrerer deg. Har du ikke valgt, blir du bedt om det ved neste innlogging. Endres i Min profil.

## 1.66.0 – Måleverktøy i kartet (2026-11-11)

*Nytt.* Trykk «Mål» over kartet: mål lengde, eller tegn en flate og få areal, omkrets og stående volum – totalt og fordelt på gran, furu og lauv – med bestandene flaten dekker.

## 1.65.1 – Finn igjen tilbudene du har bedt om (2026-11-11)

*Forbedret.* «Mine tilbudsforespørsler» øverst under Tiltak › Oppdrag viser hvem som har åpnet og svart, og nye svar merkes. «Ferdig» etter sending åpner forespørselen direkte.

## 1.65.0 – Be om tilbud i tre enkle steg (2026-11-10)

*Nytt.* Trykk «📨 Be om tilbud»: velg hva som skal gjøres, hvem som skal gi pris, og send. Oppdraget lages automatisk, og du sender lenken på e-post eller SMS.

## 1.64.0 – Ajourfør planen fra hogstmaskindata (2026-11-10)

*Nytt.* Les inn hpr-fila: SkogIQ finner hogd flate og foreslår deling av bestand, nye egenskaper, utførte og nye tiltak og rydding i tiltak som ikke er aktuelle. Du velger hva som brukes, ser alt i kartet og kan angre.

## 1.63.0 – Enklere tiltak og oppdrag – og brukerveiledning (2026-11-10)

*Forbedret.* Tydelige knapper på hvert tiltak og «＋ Oppdrag» rett fra tiltaket. Oppdragene er delt i faner med en arbeidsflyt som viser neste steg. Ny brukerveiledning i appen: trykk «?» øverst i panelet.

## 1.62.0 – Skiltplan og arbeidsvarsling (2026-11-09)

*Nytt.* For hvert oppdrag: skilt med plassering der tømmeret skal ut til offentlig veg, der driftsvegen krysser veg, der det hogges inntil vegen og der stier går inn i fareområdet – med søknad, kravliste og utskrift til søknaden om arbeidsvarsling.

## 1.61.0 – Forslag til driftsveg (2026-11-09)

*Nytt.* For hogstoppdrag foreslår SkogIQ hvor basvegen for lassbæreren bør gå: minst mulig kjørespor og terrenginngrep, utenom våt mark, bratt sideterreng, kulturminner og miljøfigurer – og der det står mest tømmer. Behold eller slett forslaget, og last det ned som GPX.

## 1.60.0 – Del med tømmerkjøper (2026-11-09)

*Nytt.* Del bestand, volumer, kart og driftsforhold med tømmerkjøpere via personlige lenker. Kjøperne gir prisforslag per sortiment, og du sammenligner netto, velger kjøper eller stopper delingen.

## 1.59.0 – Ingen blå jorder i VR (2026-11-08)

*Rettet.* Markfuktighet vises nå bare i skog og på myr i den virtuelle skogen. Jorder, fotballbaner, tomter og veier får sin vanlige farge og forveksles ikke lenger med vann – også i minikartet.

## 1.58.0 – Versjonslogg i appen (2026-11-05)

*Nytt.* Klikk på versjonsnummeret nederst i menyen, eller «Hva er nytt» i Om-boksen og i SkogIQ Felt, for å se hva som er nytt. Etter en oppdatering vises det nyeste én gang.

## 1.57.0 – Kulturminner i alle kart (2026-11-05)

*Nytt.* Kulturminner fra Riksantikvaren i hovedkartet, SkogIQ Felt, rapporter, oppdrag og VR, med vernestatus og lenke ved klikk. Kommuneanalysen merker hogstflater med fredede kulturminner og kan skjule dem.

## 1.56.0 – Naturtyper og arter i alle kart (2026-11-05)

*Forbedret.* NiN-naturtyper og arter vises som standard i alle kart, også i SkogIQ Felt, rapportene og VR. Rødlistede arter merket «NTº» tolkes nå riktig, også i PEFC.

## 1.55.0 – NiN-naturtyper og arter (2026-11-05)

*Nytt.* Kartlag for naturtyper (NiN) og arter av nasjonal forvaltningsinteresse, i bestandsinfo og i kommuneanalysen med merking, filter og eksport.

## 1.54.0 – Naboeiendommer og skogbruksplan (2026-11-05)

*Nytt.* Se eiendommene rundt og om de har skogbruksplan – og lag planen med ett klikk der den mangler.

## 1.53.0 – Avstand til vei og gnr/bnr i kommuneanalysen (2026-11-05)

*Nytt.* Avstand til nærmeste bilvei for hver flate, med filter og sortering. Gårds- og bruksnummer i listen, ved klikk og som eiendomsgrenser i kartet.

## 1.52.0 – Min profil og skylagring (2026-10-31)

*Nytt.* Hver bruker har en profil, og planene lagres i skyen – tilgjengelige på alle enhetene du logger inn på, med versjoner og papirkurv.

## 1.51.0 – Kommunale planer og reguleringer (2026-10-31)

*Nytt.* Arealformål, hensynssoner og planer for eiendommen, med muligheter og begrensninger for skogeieren.

## 1.50.0 – Velkomst, e-post som brukernavn og glemt passord (2026-10-31)

*Nytt.* Velkomst med vær og dagens råd, e-post som brukernavn og lenke for nytt passord.

## 1.49.0 – Registrering og admin (2026-10-31)

*Nytt.* Egne brukere med passord, innlogging, bruksstatistikk og adminside.

## 1.48.0 – Markfuktighet (2026-10-30)

*Nytt.* Kartlag og andel våt mark per bestand fra NIBIOs markfuktighetskart – også som blå bakke i VR.

## 1.47.0 – Bratthet og drivbarhet (2026-10-30)

*Nytt.* Kartlag og vurdering per bestand av hva som kan drives med vanlige skogsmaskiner, vinsj eller taubane.

## 1.46.0 – Minikart i den virtuelle skogen (2026-10-30)

*Nytt.* Viser hvor du står, hvilken vei du ser og går – også i VR-brillene.

## 1.45.0 – Tynning: hogstmaskindata mot SR16 (2026-10-30)

*Nytt.* Grunnflate før og etter, tynningskvotient, diameterklasser og stikkveier fra HPR-filen.

## 1.44.0 – Hogstmaskindata mot SR16 (2026-10-30)

*Nytt.* Last opp en HPR-fil og sammenlign stammeuttaket med treantallet i SR16.

## 1.43.1 – Plan for lange, smale eiendommer (2026-10-30)

*Rettet.* Eiendommer som Øvre Eiker 2/1 fikk ingen skogdata – rettet.

## 1.43.0 – StanForD 2010 – hogstmaskin og lassbærer (2026-10-28)

*Nytt.* Filsett til maskinen, og automatisk ajourføring av oppdrag, bestand og kart fra produksjonsfilene.

## 1.42.0 – Be om tilbud på oppdrag (2026-10-28)

*Nytt.* Send oppdrag til entreprenører, få svar via lenke, sammenlign og tildel.

## 1.41.0 – Grøfteplan og krav og frister (2026-10-24)

*Nytt.* Grøfteplan per skifte og alle dokumentasjonskrav for gården samlet.

## 1.40.1 – ⚖ Sammenlign hogstformer – flatehogst eller lukket hogst (2026-10-23)

*Nytt.* Bestandspanelet har fått en kalkulator som sammenligner nåverdi etter skatt for flatehogst og planting med skjermstillingshogst, gruppehogst og bledningshogst i det konkrete bestandet. Velg kapitalskogeier eller næringsdrivende og sett marginalskatt, rente, påslag i pris og kostnad ved lukket hogst, tilskudd til planting og om skogkultur dekkes av skogfond. Hver hogstform har egne forutsetninger for uttak, intervaller og foryngelse. Du ser forskjellen i kroner og prosent, stående volum de neste 100 årene, alle inngrepene og en følsomhetsanalyse. Det beste alternativet kan legges inn som tiltak.

## 1.40.0 – Innlogging (2026-10-23)

*Nytt.* Løsningen krever innlogging med brukernavn og passord.

## 1.39.0 – Satellittbilder (Sentinel-2) (2026-10-23)

*Nytt.* Se endringer i skogen siden taksten, år for år.

## 1.38.0 – John Deere og ISOBUS (2026-10-19)

*Nytt.* Skiftegrenser, kjørespor og gjødselkart til traktoren, og utført arbeid tilbake til journalene.

## 1.37.0 – Arbeidsinstruks for ungskogpleie i VR (2026-10-19)

*Nytt.* Se hva som skal fjernes og hvordan bestandet ser ut etter pleie.

## 1.36.0 – Raskere markslag (AR5) (2026-10-19)

*Forbedret.* Markslag hentes som vektorfliser – store eiendommer stoppet ikke lenger opp.

## 1.35.0 – Smartere import fra takst og SR16 (2026-10-18)

*Forbedret.* SR16 brukes når den er nyere enn taksten, urørte bestand skrives fram, og myr skilles riktig ut (1.32–1.35).

## 1.34.0 – Vær i den virtuelle skogen (2026-10-18)

*Nytt.* Dagens vær fra MET og seNorge, og faste værtyper.

## 1.31.0 – Fra PC til mobil med QR-kode (2026-10-18)

*Nytt.* Send planen til SkogIQ Felt og synkroniser begge veier.

## 1.30.0 – AR i felt (2026-10-18)

*Nytt.* Grenser, stier, miljø og kulturminner lagt over kamerabildet.

## 1.25.0 – Virtuell skog og VR (2026-10-18)

*Nytt.* Gå rundt i skogen fra bakkenivå, også med VR-briller – med realistiske trær, vegetasjon, veier, vann og framtidsskog (1.25–1.29).

## 1.23.0 – Droneoppdrag (2026-10-18)

*Nytt.* Flyruter for ortofoto til DJI Enterprise, også trådløst til fjernkontrollen (1.23–1.24).

## 1.15.0 – Ungskog og tetthetsklasse (2026-10-18)

*Nytt.* Ungskogfelt, økonomisk effekt av ungskogpleie og planting, tetthetsklasse a/b og treantallsmodell (1.15–1.22).

## 1.8.0 – SkogIQ Felt (2026-10-17)

*Nytt.* Mobilversjon som virker uten nett, med sporlogg, oppdrag og endring av tiltak i felt (1.8–1.14).

## 1.7.0 – Flere eiendommer i kartet (2026-10-15)

*Nytt.* Vis alle eiendommene dine samtidig.

## 1.6.0 – Karbon (2026-10-13)

*Nytt.* Karbonkreditter fra skogen og karbonprinsipp i tiltaksmotoren.

## 1.5.0 – KSL (2026-10-09)

*Nytt.* Egenrevisjon, avvik, kontroller og dokumentarkiv for gården.

## 1.4.0 – Oppdrag (2026-10-08)

*Nytt.* Samle tiltak til oppdrag for utførere.

## 1.2.0 – Vegetasjonstype, traktorveier og stier (2026-10-08)

*Nytt.* Vegetasjonstype per bestand fra NIBIO, og traktorveier og stier fra Kartverket (1.2–1.3).

## 1.0.0 – SkogIQ.ai lanseres (2026-10-06)

*Nytt.* Skogbruksplan fra gårds- og bruksnummer, kommuneanalyse, veier, PEFC, verdi, rapporter, tiltaksmotor, skifteplan, Skogbrand og Spør AI – publisert på nett.
