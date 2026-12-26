// Brukerveiledning i appen: kapitler med søk, innholdsliste og utskrift. Åpnes fra «?» i menyen, kommandolinjen
// («hjelp») og fra «?»-knapper med data-hjelp (kapittel-id) der funksjonene er. Ingen DOM i innholdet – kan testes i Node.

const steg = (liste) => `<ol class="hj-steg">${liste.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const tips = (t) => `<p class="hj-tips">💡 ${t}</p>`;
const obs = (t) => `<p class="hj-obs">⚠️ ${t}</p>`;

export const KAPITLER = [
  {
    id: 'kom-i-gang', ikon: '🚀', tittel: 'Kom i gang',
    tekst: `<p>SkogIQ.ai er skogbruksplanen din i kart: bestand, tiltak, økonomi og oppdrag på ett sted – på PC, nettbrett og mobil.</p>
      ${steg([
        '<b>Lag eller åpne en plan</b> under <b>Planer</b> i menyen til venstre. Skriv kommune og gårds-/bruksnummer, så henter SkogIQ eiendomsgrensen og skogdata (skogbruksplan, SR16 og markslag). Småbiter og bestand under 2 daa, eller smalere enn 15 m, legges til nabobestandet med lengst felles grense, så bestandene blir driftsmessig forsvarlige. Du kan også importere en plan (SOSI, GeoJSON, CSV) eller prøve <b>demoskogen</b>.',
        '<b>Se over bestandene</b> i <b>Oversikt</b> og <b>Bestand</b>. Trykk på et bestand i kartet for detaljer.',
        '<b>Lag tiltaksplanen</b> under <b>Tiltak</b> – med tiltaksmotoren eller for hånd.',
        '<b>Lag oppdrag</b> av det som skal gjøres, og følg arbeidsflyten: driftsveg, skiltplan, tilbud, maskin og sjekkliste.',
        '<b>Rapporter</b> gir utskrifter og PDF til banken, kommunen, tømmerkjøperen eller sertifiseringen.',
      ])}
      ${tips('Trykk <kbd>Ctrl</kbd> + <kbd>K</kbd> (eller søkefeltet øverst) for å søke etter bestand, funksjoner og handlinger – det er ofte den raskeste veien.')}
      <p>Planene lagres på enheten og i skyen når du er logget inn, så du har dem på alle enhetene dine.</p>`,
  },
  {
    id: 'kart', ikon: '🗺️', tittel: 'Kart og kartlag',
    tekst: `<p>Kartet viser bestandene farget etter valget i <b>Farge etter</b> (hogstklasse, treslag, bonitet, alder, tiltak …).</p>
      <ul><li><b>Kartlag</b> (knappen med lag-ikonet) slår på bakgrunnskart, flyfoto, bratthet, markfuktighet, naturtyper, arter, kulturminner, naboeiendommer, kommunale planer og mer.</li>
      <li><b>💧 Kantsone</b> langs alle bekker, elver og vann (NVE) – 15 m, og 30 m i bestand med edellauv-, høgstaude-, storbregne- og sumpskog (vegetasjonstypen) – vises blått i kartet og i SkogIQ Felt. Den skal være flersjiktet og urørt: ingen flatehogst, markberedning, gjødsling eller sprøyting, og ingen kjøring. Bestandet og tiltakene viser hvor mye kantsone som berøres, og den kommer med på arbeidsordren. Søk «kantsone» for å hente den på nytt.</li>
      <li><b>ØK-kart med høydekurver</b>: velg «ØK-kart med høydekurver (N5)» (eller den historiske førsteutgaven av ØK) under Kartlag. Bestandsfargene blir gjennomsiktige, så høydekurvene (5 m) synes. I SkogIQ Felt bytter du til ØK med kartlag-knappen.</li>
      <li><b>Trykk i kartet</b> for å se hva som ligger der. Du får én samlet boks med bestandet (treslag, bonitet, hogstklasse, alder og volum), tiltak og uproduktiv mark, og naturtyper, arter, kulturminner og arealplan når de er hentet. Bestandet markeres. Trykk <b>Åpne bestandet</b> for alle detaljene.</li>
      <li><b>Tegnforklaringen</b> nede til venstre (øverst til høyre på mobil) er lukket fra start og viser hvor mange deler den har. Trykk for å åpne den. Appen husker valget ditt.</li>
      <li><b>Meldinger</b> vises nederst én om gangen og forsvinner av seg selv. Trykk på en melding for å lukke den.</li>
      <li><b>Tegn bestand</b> lar deg tegne et nytt bestand; i bestandsvisningen kan du endre grensen eller dele bestandet i to.</li></ul>
      <h4>📏 Mål i kartet</h4>
      ${steg(['Trykk <b>Mål</b> i verktøylinjen over kartet (eller søk «mål»).', 'Velg <b>Lengde</b> (avstand langs en linje) eller <b>Areal og volum</b> (en flate).', 'Trykk punkter i kartet. Tallene oppdateres mens du tegner. Trykk på første punkt, dobbeltklikk eller <b>Ferdig</b> for å lukke flaten.', 'For en flate ser du areal (daa, m² og ha), omkrets og <b>stående volum</b> – totalt, per daa og fordelt på <b>gran, furu og lauv</b> – og hvilke bestand flaten dekker.', 'Dra punktene for å justere – alt regnes ut på nytt. <b>Kopier</b> legger resultatet på utklippstavlen.'])}
      ${tips('Hurtigtaster: <kbd>Enter</kbd> ferdig, <kbd>Backspace</kbd> angre siste punkt, <kbd>Esc</kbd> avslutt.')}
      <p>Volumet er planens volum i dag (framskrevet) for den delen av hvert bestand som ligger i flaten. Det fordeles på treslag etter bestandets treslagsandeler (fra planen eller SR16) når de finnes, ellers etter hovedtreslaget.</p>
      ${tips('Knappen med sikte-ikonet viser hvor du står (GPS) – nyttig ute i skogen.')}`,
  },
  {
    id: 'bestand', ikon: '🌲', tittel: 'Bestand',
    tekst: `<p>Et bestand er en del av skogen med noenlunde lik skog. Bestandsvisningen viser treslag, bonitet, alder, volum, hogstklasse, tetthet, driftsforhold (bratthet og markfuktighet), miljøfigur og tiltak.</p>
      <ul><li><b>Endre</b> verdiene direkte i skjemaet – alt lagres automatisk.</li>
      <li><b>Legg til tiltak</b> i bestandet; de havner i tiltaksplanen.</li>
      <li><b>🥽 Gå inn i skogen</b> viser bestandet i 3D – også med VR-briller.</li>
      <li><b>Rediger grense</b> og <b>Del i to</b> endrer kartet.</li></ul>
      <h4>🪣 Utvalgsbøtte</h4>
      <p>Samle bestand i et navngitt utvalg, f.eks. «Hogst vinter 2027». Trykk <b>＋ Nytt</b> og deretter <b>🖱 Plukk i kartet</b>, og trykk på bestandene i kartet – trykk igjen for å ta et bestand ut. Du kan også krysse av i bestandstabellen (avkrysningen øverst tar med alle viste bestand, så du kan filtrere på hogstklasse eller treslag først). Bestand i utvalget vises lilla i kartet.</p>
      <p>Utvalget summeres på areal, volum (også skrevet fram til i år), m³/daa, volum per treslag, hogstklasse, bonitet, middelalder og verdi. Det kan lastes ned som Excel/CSV, kopieres som tekst, skrives ut med kart, og du kan legge inn samme tiltak for alle bestandene. Utvalgene lagres i planen.</p>
      <p><b>📋 Lag oppdrag</b> under «Tiltak og oppdrag» lager et oppdrag av valgt type for hele utvalget – eller legger bestandene til et oppdrag som allerede er i gang. Tiltak som er planlagt fra før, brukes; der det mangler, lages et nytt tiltak for hele bestandet i valgt år. Miljøfigurer holdes utenfor hogstoppdrag.</p>
      <p>Utvalgsbøtta finnes også i <b>SkogIQ Felt</b>: trykk på 🪣-knappen ved kartet (eller <b>Mer › Utvalgsbøtte</b>), og plukk bestandene mens du går i skogen. Utvalgene er de samme som i fullversjonen.</p>
      ${tips('Miljøfigurer (🦉) får aldri forslag om hogst, og holdes utenfor driftsveger og oppdrag.')}`,
  },
  {
    id: 'tiltak', ikon: '✅', tittel: 'Tiltak og tiltaksplan',
    tekst: `<p>Tiltaksplanen (<b>Tiltak › Tiltaksplan</b>) er listen over alt som skal gjøres i skogen, sortert på år. Hvert tiltak viser bestand, areal, volum og anslått netto eller kostnad.</p>
      <h4>Få tiltak inn i planen</h4>
      ${steg([
        '<b>Tiltaksmotor</b>: velg prinsipp (balansert, økonomi først, biologi og miljø først, karbon og klima) og horisont, og trykk <b>Lag forslag</b>. Forslagene vises med begrunnelse («Hvorfor?»).',
        'Gå gjennom forslagene og trykk <b>＋ Legg til i planen</b> på dem du vil ha – eller <b>Legg til alle</b>.',
        'Eller legg til tiltak for hånd fra bestandsvisningen.',
      ])}
      <h4>🧺 Tiltaksbøtte</h4>
      <p>Samle tiltak i en navngitt bøtte, f.eks. «Kulturarbeid 2027». Trykk <b>＋ Nytt</b> i Tiltaksbøtte over tiltakslisten – da får hvert tiltak en avkrysningsboks. Med <b>🖱 Plukk i kartet</b> legger et trykk på et bestand alle planlagte tiltak der i bøtta (bare typen i filteret over listen, hvis du har valgt en); trykk igjen for å ta dem ut.</p>
      <p>Bøtta summerer areal, hogstvolum per treslag, netto, kostnad per tiltakstype, fordeling per år, avsetning til skogfond og anslått tilskudd. Under <b>Endre alle og lag oppdrag</b> kan du flytte alle til et annet år, merke dem utført eller lage oppdrag. Den kan også lastes ned som Excel/CSV, kopieres som tekst og skrives ut med kart. Tiltaksbøtta finnes også i SkogIQ Felt (Tiltak eller Mer).</p>
      <p><b>Tiltak på en del av bestandet:</b> Trykk <b>✏️ Tegn tiltaksflate</b> i bøtta, velg type og år og tegn området i kartet. Flaten kan gå over flere bestand – hvert bestand får sin del. Har bestandet allerede et planlagt tiltak av samme type innen to år, får det den nye flaten og året; ellers lages et nytt tiltak. Du får se hva som endres før det lagres. Med <b>✎</b> ved et tiltak i bøtta tegner eller endrer du flaten til akkurat det tiltaket. Bøtta viser «◐ x av y daa», og areal, volum og kostnad regnes av flaten. Flatene ligger i kartlaget «Tiltaksflater».</p>
      <h4>Knappene på hvert tiltak</h4>
      <ul><li><b>✓ Marker utført</b> – når tiltaket er gjort (trykk igjen for å angre).</li>
      <li><b>＋ Oppdrag</b> – lag et oppdrag med dette ene tiltaket.</li>
      <li><b>🔍 Kart</b> – vis bestandet i kartet. <b>✎ Endre</b> – type, år, areal, prioritet og kommentar. <b>✕</b> – slett.</li>
      <li>Merket <b>O-2026-01 · Utkast</b> viser at tiltaket ligger i et oppdrag – trykk for å åpne det.</li>
      <li><b>P1–P3</b> er prioritet (P1 er viktigst). <b>⚠️ forfalt</b> betyr at året er passert uten at tiltaket er utført.</li></ul>
      <h4>Filtre</h4><p>Velg <b>Planlagte</b>, <b>Utførte</b> eller <b>Alle</b>, og en tiltakstype, for å korte ned listen.</p>
      ${tips('Tiltak med sporlogg (fra SkogIQ Felt) har eget areal – bare den delen av bestandet som faktisk er behandlet.')}`,
  },
  {
    id: 'oppdrag', ikon: '📋', tittel: 'Oppdrag – fra plan til utført jobb',
    tekst: `<p>Et <b>oppdrag</b> samler ett eller flere tiltak av samme type til en bestilling til en utfører: hogstentreprenør, tømmerkjøper, planteleverandør eller ungskogpleier. Oppdraget har sin egen arbeidsflyt.</p>
      <h4>Lage oppdrag</h4>
      ${steg([
        '<b>Ett tiltak:</b> trykk <b>＋ Oppdrag</b> på tiltaket i tiltaksplanen.',
        '<b>Flere tiltak:</b> trykk <b>Nytt oppdrag</b>, kryss av tiltakene (eller velg type og trykk på bestandene i kartet), og trykk <b>Lag oppdrag</b>. Ulike typer blir egne oppdrag.',
        'Oppdraget åpnes under <b>Tiltak › Oppdrag</b>.',
      ])}
      <h4>Fanene i oppdraget</h4>
      <ul><li><b>Oversikt</b> – arbeidsflyten (neste steg er markert), tittel, status, periode, felt for oppdragstypen, instruks til utfører og tiltakene i oppdraget.</li>
      <li><b>Planlegging</b> – <a href="#" data-hjelp="driftsveg">forslag til driftsveg</a> og <a href="#" data-hjelp="skiltplan">skiltplan</a>.</li>
      <li><b>Utfører</b> – <a href="#" data-hjelp="tilbud">be om tilbud</a>, eller skriv inn utføreren direkte.</li>
      <li><b>Maskin</b> (hogst) – <a href="#" data-hjelp="maskin">filsett til hogstmaskinen</a> og produksjonsfiler tilbake.</li>
      <li><b>EUDR</b> (hogst) – sjekk av bestandene etter EUs avskogingsforordning, og en leveranse med geolokasjon og informasjon til tømmerkjøperen. Leveransen lages automatisk når oppdraget markeres som utført, og mengden hentes fra produksjonsfilene når de er lest inn. Det er usikkert om og når EUDR blir innført i Norge.</li>
      <li><b>Sjekkliste</b> – PEFC-krav og praktiske punkter for oppdragstypen.</li></ul>
      <h4>Arbeidsflyten</h4>
      <p>Øverst i Oversikt ser du stegene i rekkefølge, med ✓ for det som er gjort og ➜ for <b>neste steg</b>. Trykk på et steg for å gå dit. Valgfrie steg kan hoppes over.</p>
      ${steg(['Sett periode', 'Lag driftsveg (hogst, valgfritt)', 'Lag skiltplan', 'Be om tilbud eller velg utfører', 'Marker som bestilt', 'Send filsett til maskin (hogst, valgfritt)', 'Gå gjennom sjekklisten', 'Marker som utført – tiltakene i planen merkes utført', 'Dokumenter tømmeret for EUDR (hogst, valgfritt – lages automatisk)'])}
      <h4>Status</h4><p><b>Utkast</b> → <b>Bestilt</b> → <b>Pågår</b> → <b>Utført</b> (eller <b>Avbrutt</b>). Et tiltak kan bare ligge i ett aktivt oppdrag om gangen.</p>
      ${tips('<b>Skriv ut arbeidsordre</b> gir utføreren kart, tiltak, instruks, sjekkliste – og driftsvegen hvis du har beholdt den.')}
      ${obs('<b>Slett oppdraget</b> (nederst i Oversikt) sletter bare oppdraget – tiltakene blir liggende i tiltaksplanen.')}`,
  },
  {
    id: 'driftsveg', ikon: '🛤️', tittel: 'Driftsveg',
    tekst: `<p>For hogstoppdrag lager SkogIQ et forslag til <b>basveg</b> for lassbæreren: fra hogstflatene til velteplass ved bilvei, med minst mulig kjørespor og inngrep i terrenget, og der det står mest tømmer.</p>
      ${steg(['Åpne oppdraget › <b>Planlegging</b>.', 'Velg lengste stikkveg (50 m anbefales; 30 m gir tettere nett, 80 m færre spor).', 'Trykk <b>Foreslå driftsveg</b>. Høydedata, markfuktighet, kulturminner, naturtyper og veier hentes – det tar et halvt minutt.', 'Se forslaget i kartet (oransje stiplet linje, blå velteplasser) og tallene: nytt spor, dekning, våt mark, helning.', '<b>Behold</b> eller <b>Slett</b>. Et beholdt forslag kommer på arbeidsordren og kan lastes ned som <b>GPX</b> til GPS-en i maskinen.'])}
      <p>Forslaget unngår vann, kulturminner (med sikringssone), miljøfigurer og terreng som er for bratt sidelengs eller i stigning, går helst utenom våt mark og naturtyper, og bruker eksisterende traktorveier. Private veier foretrekkes som endepunkt, fordi velteplass ved offentlig vei krever arbeidsvarsling.</p>
      ${obs('Forslaget er et utgangspunkt – entreprenøren justerer i terrenget. Permanent traktorveg med graving eller planering krever godkjenning fra kommunen.')}
      ${tips('Legg inn bilveier og velteplasser i <b>Veier</b>-fanen og miljøfigurer i bestandene – da blir forslaget bedre.')}`,
  },
  {
    id: 'skiltplan', ikon: '🚧', tittel: 'Skiltplan og arbeidsvarsling',
    tekst: `<p>Skiltplanen finner ut om oppdraget berører offentlig vei eller stier, og hvilke skilt og søknader som trengs.</p>
      ${steg(['Lag gjerne driftsveg først (eller legg inn velteplassen i Veier-fanen).', 'Åpne oppdraget › <b>Planlegging</b> › <b>Lag skiltplan</b>.', 'Se stedene som krever varsling, skiltene med plassering (også i kartet), søknaden og kravlisten.', 'Fyll inn <b>ansvarlig for arbeidsvarslingen</b> med kompetansebevis, og når skiltene settes opp og tas ned.', '<b>Skriv ut skiltplan</b> og legg den ved søknaden. Kryss av kravene etter hvert.'])}
      <h4>Når trengs arbeidsvarslingsplan?</h4>
      <ul><li>Tømmer legges ved <b>offentlig vei</b> (velteplass).</li><li>Tømmertransport <b>krysser</b> offentlig vei.</li><li>Det hogges <b>inntil</b> offentlig vei.</li></ul>
      <p>Riks- og fylkesvei: søk hos Statens vegvesen på Din side (tjenesten «Arbeidsvarsling»). Kommunal vei: søk hos kommunen. Planen gjelder til siste lass er hentet. Den ansvarlige må ha kurs i arbeidsvarsling (kompetansebevis gyldig i 5 år).</p>
      <h4>Tømmer ved offentlig vei</h4>
      <ul><li>Minst 3 m fra vegkanten, aldri i skjæring eller på fylling.</li><li>Må ikke kunne rulle ut i veien eller grøfta, eller ta sikten i kryss.</li><li>Bunnfloa høyst 1 m over eller under kjørebanen. Ikke under strømførende ledninger.</li></ul>
      ${obs('Skiltplanen er et forslag. Endelig plan godkjennes av Statens vegvesen eller kommunen.')}`,
  },
  {
    id: 'tilbud', ikon: '📨', tittel: 'Be om tilbud fra utførere',
    tekst: `<h4>Den enkle veien – tre steg</h4>
      <p>Trykk <b>📨 Be om tilbud</b> – øverst under Tiltak, på et tiltak, i oppdragslisten eller i søket (Ctrl K).</p>
      ${steg(['<b>Hva skal gjøres?</b> Velg type (f.eks. sluttavvirkning eller planting). Bestandene med planlagt tiltak er krysset av – ta bort eller legg til. Skriv gjerne noe utføreren bør vite.', '<b>Hvem skal gi tilbud?</b> Skriv firma og e-post eller mobil, og trykk «Legg til». Aktører du har brukt før, legges til med ett trykk. Flere tilbud gir bedre pris.', '<b>Frist og send.</b> Svarfristen er satt til 14 dager. Sjekk at navn og mobil eller e-post stemmer, og trykk <b>Send forespørsel</b>.', 'Send lenken til hver mottaker med <b>E-post</b>, <b>SMS</b> eller <b>Kopier lenke</b>. De svarer i et enkelt skjema uten innlogging.'])}
      <p>Oppdraget lages automatisk. <b>Sendte forespørsler og svar</b> finner du under <b>Tiltak › Oppdrag › Mine tilbudsforespørsler</b> (eller søk «mine tilbud»). Der ser du hvem som har åpnet og svart, og nye svar er merket. Trykk på forespørselen for å sammenligne tilbudene og velge utfører.</p>
      <h4>Med flere valg (i oppdraget)</h4>
      ${steg(['Åpne oppdraget › <b>Utfører</b> › <b>Be om tilbud</b>.', 'Fyll inn beskrivelse, prisform (enhetspris eller fastpris), frister, betaling og seriøsitetskrav.', 'Legg til mottakerne og send hver sin <b>personlige lenke</b> på e-post, SMS eller kopier lenken. Mottakerne trenger ikke innlogging.', 'Trykk <b>Hent svar</b>. Tilbudene sammenlignes på pris, krav og frister – det billigste fullstendige er markert.', '<b>Tildel</b> oppdraget. Utføreren, prisen og perioden føres inn i oppdraget, og du kan sende aksept og avslag.'])}
      ${tips('Har du allerede avtale, skriv bare inn utføreren i feltene under tilbudsdelen.')}`,
  },
  {
    id: 'maskin', ikon: '🌲', tittel: 'Hogstmaskin og lassbærer (StanForD)',
    tekst: `<p>For hogstoppdrag kan du laste ned et <b>filsett</b> som hogstmaskin og lassbærer åpner (StanForD 2010): oppdraget, bestandene, kart med hensyn og velteplasser, og apteringsinstruks.</p>
      ${steg(['Åpne oppdraget › <b>Maskin</b>.', 'Velg versjon og koordinatsystem (standardvalgene passer de fleste maskiner).', '<b>Last ned filsett (ZIP)</b>, kopier til minnepinne og importer i maskinen (se LES_MEG.txt).', 'Etter drift: <b>Les inn produksjonsfiler</b> (.hpr, .fpr …) og trykk <b>Gå gjennom endringer i planen</b> – se <a href="#" data-hjelp="ajourforing">Ajourføring fra hogstmaskindata</a>.'])}`,
  },
  {
    id: 'transport', ikon: '🚛', tittel: 'Tømmertransport til terminal – kjørerute uten blemmer',
    tekst: `<p>Under <b>Veier › Tømmertransport til terminal</b> beregner SkogIQ kjøreruten for tømmerbilen fra velteplassen til terminalen og kontrollerer hver veistrekning mot <b>bruksklasse for tømmertransport</b> (tillatt totalvekt og vogntoglengde), <b>vinterbruksklasse og telerestriksjoner</b> som gjelder i dag, <b>høydebegrensninger</b> og <b>lastebilforbud</b> i NVDB, og mot skogsbilveiene i planen.</p>
      ${steg(['Velg velteplass (fra veiregisteret) eller trykk <b>Velg i kartet</b>.', 'Velg terminal – Lierstranda er standard – eller en annen leveringsplass i kartet.', 'Velg kjøretøy (fullt tømmervogntog 24 m / 60 t er standard) og høyde med last. Skriv gjerne inn volumet for å få antall lass.', 'Trykk <b>Beregn og kontroller ruten</b>. Ruten farges i kartet: grønn tillatt, gul sesong (tele/vinter), grå ukjent (privat vei), rød ikke tillatt.', 'Les anbefalingen: kjør uten henger til <b>hengerplassen</b> (H i kartet) og koble på der, kjør uten henger hele veien, eller bruk <b>omkjøringen</b> (blå stiplet).'])}
      ${tips('Veglistene fra Statens vegvesen og skiltingen på stedet gjelder juridisk. Private veier som ikke er registrert, vises som «ukjent» – avklar med veieier. Lierstranda tømmerterminal avvikles etter planen innen utgangen av 2027.')}`,
  },
  {
    id: 'entreprenor', ikon: '📲', tittel: 'SkogIQ Entreprenør – oppdrag i felt for entreprenører',
    tekst: `<p>Skogeieren tildeler oppdraget og gjør miljøsjekken på web. Entreprenøren gjennomfører det i <b>SkogIQ Entreprenør</b> (entreprenor.html) på mobilen – uten PDF-skjema. Støtter hogst, tynning og skogkultur.</p>
      <h4>Som skogeier</h4>
      ${steg(['Lag oppdraget og gå gjennom <b>Sjekkliste</b>-fanen (miljøsjekken).', 'Under <b>Utfører</b>: velg en entreprenør du er koblet til i Nettverk, og trykk <b>📲 Send oppdraget</b>. Entreprenøren får hele planen og en beskjed i chatten.', 'Følg framdriften under Utfører (🔄 Oppdater). Du kan sende en oppdatert plan eller trekke oppdraget tilbake.', 'Når oppdraget er ferdigmeldt: se rapporten med avvik, bilder og signatur, og trykk <b>Ta inn rapporten i planen og godkjenn</b>. Tiltakene blir utført med dato, areal og mengde. <b>Åpne igjen</b> sender det tilbake til entreprenøren.'])}
      <h4>Som entreprenør</h4>
      ${steg(['Åpne SkogIQ Entreprenør (lenke under Nettverk) og velg oppdraget. Kartet viser hele planen, bestandene i oppdraget, miljøfigurer, kantsone og driftsveg. Trykk <b>Last ned kart for offline</b> før du drar ut.', '<b>Framdrift</b>: sett hvert bestand til Pågår eller Ferdig, med datoer, utført areal og mengde (m³, planter …).', '<b>Miljø</b>: svar OK, Avvik eller Ikke aktuelt på hvert punkt. ✓ web viser hva skogeieren har bekreftet.', '<b>Avvik</b>: type, beskrivelse, bilder og posisjon (GPS eller trykk i kartet).', '<b>Ferdig</b>: skriv navn, signer med fingeren og ferdigmeld. Alt lagres på telefonen og sendes når du har nett.'])}
      ${tips('Entreprenøren må være koblet til skogeieren i Nettverk og registrert med rollen entreprenør.')}`,
  },
  {
    id: 'proveflater', ikon: '🎯', tittel: 'Virtuelle prøveflater fra hogstmaskindata',
    tekst: `<p>Når du leser inn en hpr-fil under <b>Data › Hogstmaskindata</b>, lages det prøveflater på 400 m² (radius 11,3 m) i et nett med 40 m mellomrom over arealet maskinen hogde. Stammene på hver flate gir stammetall, grunnflate, middeldiameter, anslått høyde, volum og treslag – som en prøveflate i takst, men målt av maskinen.</p>
      ${steg(['Les inn hpr-fila (eller prøv med simulert hogst).', 'Se tabellen per bestand: volum fra prøveflatene mot planens volum, med avvik og vurdering.', 'Ved flatehogst kan planens volum i andre hogstmodne bestand med samme treslag justeres med samme faktor – <b>Juster</b>. Det kan angres.', 'Last ned flatene som CSV eller GeoJSON til takstfirma eller rådgiver, eller vis dem i kartet.'])}
      ${tips('Ved tynning viser flatene bare uttaket. Hogstmaskinen ser bare trærne som er hogd, så tallene er en etterkontroll av planen, ikke en takst av hele eiendommen.')}`,
  },
  {
    id: 'ajourforing', ikon: '🔄', tittel: 'Ajourføring fra hogstmaskindata (HPR)',
    tekst: `<p>Etter hogst kan hpr-fila fra hogstmaskinen brukes til å ajourføre skogbruksplanen. Stammene har posisjon, så SkogIQ ser hvor det er hogd og hvor mye.</p>
      <h4>Slik gjør du det</h4>
      ${steg(['<b>Hogst i et oppdrag:</b> åpne oppdraget › <b>Maskin</b> › <b>Les inn produksjonsfiler</b>, og trykk <b>Gå gjennom endringer i planen</b>. Oppdraget får status og resultat samtidig.', '<b>Uten oppdrag:</b> gå til <b>Data</b> › <b>Ajourfør planen fra hogstmaskindata</b> og les inn hpr-fila (eller prøv med simulert hogst).', 'Gå gjennom forslaget for hvert bestand (se under). Kartet viser hogd flate, stammene og nye bestandsgrenser.', 'Trykk <b>Bruk valgte endringer</b>. Ingenting endres før dette.'])}
      <h4>Hva som foreslås for hvert bestand</h4>
      <ul><li><b>Grenser:</b> er bare en del av bestandet hogd, foreslås det å <b>dele bestandet</b> langs hogstkanten – den hogde delen blir et nytt bestand. Du kan i stedet velge å oppdatere hele bestandet, eller la det være.</li>
      <li><b>Egenskaper:</b> ved flatehogst blir den hogde delen hogstklasse I (alder 0, volum 0). Ved tynning reduseres volum og treantall med det som ble tatt ut. Du ser før → etter.</li>
      <li><b>Tiltak:</b> planlagt hogst merkes <b>utført</b> med virkelig volum og dato (ellers registreres hogsten som utført). Tiltak som ikke lenger er aktuelle – for eksempel tynning eller gjødsling i et flatehogd bestand – foreslås <b>fjernet</b>. Etter flatehogst foreslås <b>markberedning</b>, <b>planting</b> (eller kontroll av naturlig foryngelse for furu på lav bonitet) og <b>ungskogpleie</b>.</li>
      <li><b>Hogd flate utenfor bestandene</b> kan bli et nytt bestand – kontroller først at den hører til eiendommen.</li></ul>
      <p>Om hogsten er flatehogst eller tynning, avgjøres av hvor stor del av bestandets volum som ble tatt ut på den hogde flaten (over ca. 55 % regnes som flatehogst).</p>
      ${tips('Kryss av og på for hver enkelt endring. Trykk på bestandet for å åpne og lukke det, og <b>Vis i kartet</b> for å se det.')}
      ${obs('Den siste ajourføringen kan angres under <b>Data › Tidligere ajourføringer</b>. Grenser, egenskaper og tiltak settes da tilbake, og nye bestand fjernes.')}
      <p><b>Vis hogstmaskindata i kartet</b> (i Data-kortet eller kommandolinjen) viser stammene farget etter treslag, hogd flate og maskinens kjørespor.</p>`,
  },
  {
    id: 'nettverk', ikon: '💬', tittel: 'Nettverk og chat',
    tekst: `<p>I <b>Nettverk</b> kobler skogeiere seg til innkjøpere og entreprenører – og partene kan skrive sammen direkte i SkogIQ.ai.</p>
      <h4>Som skogeier</h4>
      ${steg(['Øverst ser du hvor mange innkjøpere og entreprenører som er i SkogIQ.ai.', 'Søk etter navn, firma eller kommune under <b>Finn innkjøpere og entreprenører</b>, og trykk <b>＋ Innkjøper</b> eller <b>＋ Entreprenør</b>.', 'Når de godtar, står de under <b>Mine innkjøpere</b> og <b>Mine entreprenører</b>. Trykk <b>💬 Chat</b> for å skrive.'])}
      <h4>Som innkjøper eller entreprenør</h4>
      ${steg(['Skogeiere som ber om kobling, ser du under <b>Forespørsler til deg</b> – trykk <b>Godta</b>.', 'Du kan også invitere en skogeier med e-postadressen vedkommende bruker i SkogIQ.ai.', 'Skogeierne dine står under <b>Mine skogeiere</b>, med chat.'])}
      <h4>Rådgivere</h4>
      <p>Rådgivere (skogbruk, landbruk, regnskap, revisjon, skatt, juss, bank, forsikring) beskriver i Min profil hva slags rådgiver de er, og velger om skogeiere og gårdbrukere kan finne dem og be om kobling. En skogeier kan knytte seg til flere rådgivere – de står under <b>Mine rådgivere</b>, med chat. En skjult rådgiver inviterer kundene sine selv med e-post. Rådgivere uten kommuner vises i hele landet.</p>
      <h4>Chat</h4>
      <p><kbd>Enter</kbd> sender, <kbd>Shift</kbd> + <kbd>Enter</kbd> gir ny linje. Nye meldinger vises som et tall på fanen Nettverk og som et varsel. «Lest» vises når mottakeren har sett meldingen.</p>
      ${tips('Rollene dine (skogeier, innkjøper, entreprenør) bestemmer hva du ser. Endre dem i Min profil.')}
      <h4>Tilbudsforespørsler</h4>
      <p>Når du som skogeier trykker <b>📨 Be om tilbud</b>, kan du velge innkjøpere og entreprenører du er koblet til. De får forespørselen i SkogIQ.ai – under <b>Nettverk › 📨 Tilbudsforespørsler</b> (med merke på fanen) og som melding i chatten – og svarer med «Åpne og gi tilbud». Andre kan du fortsatt sende en lenke på e-post eller SMS. Svarene ser du under Tiltak › Oppdrag.</p>
      <p>Som innkjøper eller entreprenør åpner du forespørselen rett i appen og gir tilbud, eller trykker <b>🙅 Ikke aktuelt</b> med en kort begrunnelse. Skogeieren får beskjed i chatten og ser svarene under <b>Nettverk › 📬 Svar på forespørslene dine</b>. Har du ikke svart to dager før fristen, får du en påminnelse.</p>
      <h4>Mangler det innkjøper eller entreprenør der du har skog?</h4>
      <p>Når du registrerer deg som skogeier, får du forslag til innkjøpere, entreprenører og rådgivere i kommunene dine. Så lenge du ikke er koblet til en innkjøper og en entreprenør, minner velkomstmeldingen deg på det.</p>
      <p>Kryss av for <b>Si fra når det mangler innkjøper eller entreprenør der jeg har skog</b> (under Nettverk). Har ingen innkjøper eller entreprenør i SkogIQ.ai valgt kommunen din, får de som opererer i samme fylke vite at det finnes en skogeier i kommunen – aldri navnet ditt. De kan trykke <b>🙋 Meld interesse</b>. Da ser du dem under <b>Har meldt interesse</b>, og du bestemmer selv om du vil be om kobling. Først da får de vite hvem du er. Fjerner du krysset, forsvinner signalet og interessene.</p>
      <h4>Kommuner</h4>
      <p>Innkjøpere og entreprenører velger hvilke kommuner de opererer i (påkrevd – du blir spurt ved innlogging, og kan endre under Nettverk eller Min profil). Skogeiere ser bare aktører som opererer i kommunene der de har skog: kommunene til planene dine teller automatisk, og du kan legge til flere. Søk på navn, eller legg til et helt fylke.</p>
      ${tips('Legg inn et profilbilde under Min profil (📷 Last opp bilde), så ser de du samhandler med hvem du er.')}
      ${obs('Andre brukere ser navnet ditt, firma, kommune og eventuelt profilbildet – aldri e-postadressen. Begge kan avslutte en kobling; da stenges chatten.')}`,
  },
  {
    id: 'skogkarakter', ikon: '🌲', tittel: 'SkogIQ Skogkarakter',
    tekst: `<p><b>SkogIQ Skogkarakter</b> øverst i Oversikt viser hvor godt og bærekraftig skogeiendommen drives – en karakter fra A til E (0–100 poeng) med et stempel.</p>
      ${steg(['Karakteren settes sammen av seks områder: foryngelse og skogkultur (25 %), oppfølging av tiltak (20 %), miljøverdier (25 %), langsiktig produksjon (15 %), dokumentasjon (10 %) og skog- og skaderisiko (5 %).', 'Trykk <b>Detaljer</b> for å se hver indikator og <b>Slik øker du karakteren</b> – konkrete tiltak med poeng. Trykk på et forslag for å gå til bestandet.', '<b>Datadekning</b> viser hvor mye av vurderingen som bygger på faktiske data. Indikatorer uten data gir ikke minuspoeng; under 50 % er karakteren foreløpig.', 'Karakteren lagres én gang per år, så du ser utviklingen over tid.', '<b>🖨 Karakterbevis</b> og <b>⬇ Stempel</b> lar deg dele karakteren når du selv vil – for eksempel med tømmerkjøper, bank eller sertifiseringsorgan.'])}
      ${obs('Karakteren er din egen vurdering, beregnet fra planen. Den vises ikke for andre og brukes ikke til å sammenligne eller rangere skogeiere. Kriteriene bygger på skogbruksloven og forskrift om berekraftig skogbruk (foryngelse innen 3 år), Norsk PEFC Skogstandard og Landbruksdirektoratets kontroll av foryngelse og miljøhensyn.')}`,
  },
  {
    id: 'landbrukstakst', ikon: '🏡', tittel: 'Landbrukstakst (beregnet)',
    tekst: `<p>Under <b>Verdi › 🏡 Landbrukstakst</b> beregner SkogIQ.ai verdien av hele landbrukseiendommen etter samme metode som konsesjonsmyndighetene og landbrukstakstmenn bruker: hver del for seg, og så summen.</p>
      ${steg(['<b>Skog</b> og <b>jord</b> får avkastningsverdi med 4 % kapitaliseringsrente. Skogen regnes fra bestandene som i takstpraksis: 80 % utnyttelsesgrad, faste kostnader og hogstmoden skog fordelt over flere år (alt kan endres under 🌲 Skog). Jorda regnes fra AR5-arealene og årlig netto per daa.', 'Trykk <b>🏛 Hent bygninger fra matrikkelen</b>: bygningstype og bygningsnummer hentes fra Kartverket, og grunnflaten måles i kartet (BTA anslås). Fyll inn byggeår (seeiendom.no) og tilstand – appen foreslår kostnadsverdi. Du kan også legge til bygninger selv og sette skjønnsverdi.', 'Legg inn <b>jakt, fiske, utmarksbeite og andre rettigheter</b>, <b>boverdi</b> (høyst 1,5 mill. kr) og eventuelle fradrag.', 'Du får <b>konsesjonsverdi/markedsverdi</b>, <b>odelstakst</b> og <b>åsetestakst</b>, om det er priskontroll og konsesjonsplikt, og en takstrapport du kan skrive ut.'])}
      ${obs('Dette er en beregnet verdivurdering, ikke en sertifisert takst. Til salg, odelsløsning, skifte og lån trengs takst fra sertifisert landbrukstakstmann. Priskontrollen følger konsesjonsloven § 9 a slik den gjelder fra 1. juli 2025: ubebygd eiendom alltid (også ren skog), bebygd med over 35 daa dyrka jord eller over 500 daa produktiv skog.')}`,
  },
  {
    id: 'stolper', ikon: '🪵', tittel: 'Stolpepotensial (furu)',
    tekst: `<p>Stolper av furu betales godt over sagtømmer. SkogIQ.ai finner furubestandene der det sannsynligvis står stolpetrær, ut fra furuandel, overhøyde, middeldiameter, bonitet, alder og avstand til vei (plandata og SR16). Gran telles ikke.</p>
      ${steg(['Trykk <b>🪵 Stolper</b> i kartet. De beste bestandene får stjerner, nummer i kartet og et anslag på antall stolper og merverdi.', 'I bestandet ser du <b>🪵 Stolpepotensial</b>. Hogsttiltak i slike bestand får et hint om å be om stolpebefaring før hogst.', 'Trykk <b>📨 Be om stolpebefaring</b>: meldingen går i chatten til innkjøperne du er koblet til, eller som e-post til en stolpekjøper.', 'I SkogIQ Felt (🪵) registrerer du stolpetrær med sjekkliste: rett, kvist, råte og dimensjon.'])}
      ${obs('Anslaget bygger på plandata og laserdata. Krok, kvist og råte kan bare sjekkes i skogen – stolpekjøperens stolpesyner avgjør. Stolpesynerne går fra oktober til juni.')}`,
  },
  {
    id: 'arter', ikon: '🦋', tittel: 'Rødlistede arter og tiltak',
    tekst: `<p>For hvert bestand kan du se rødlistede arter som er funnet i og rundt bestandet (Artskart), og om de påvirkes av tiltakene du planlegger.</p>
      ${steg(['Åpne et bestand og <b>🦋 Rødlistede arter og tiltak</b>. Funnene hentes automatisk når planen opprettes eller åpnes, og oppdateres hver dag mens planen er åpen. Nye rødlistede arter siden forrige henting varsles og merkes 🆕 i 30 dager. Du kan også trykke <b>Oppdater nå</b>.', 'Hver art vurderes mot hvert planlagt tiltak: <b>S1</b> direkte relevant (må vurderes før tiltaket), <b>S2</b> betinget (sjekk forholdene) og <b>S3</b> ikke påvirket. Uten planlagte tiltak vurderes sluttavvirkning.', 'Under hver art står <i>hvorfor</i>: hvor funnet er, hva arten trenger (gammel skog, død ved, på trær, fuktig …) og hva tiltaket påvirker. Lenkene går til rødlistevurderingen med kilder, Artsdatabanken, forskning og GBIF.', 'Kartlaget <b>🦋 Rødlistede artsfunn (Artskart)</b> viser funnene farget etter rødlistekategori.'])}
      ${obs('Ingen kjente funn betyr ikke at arter mangler. Artskart viser bare det som er registrert, og sensitive arter vises grovt eller ikke. Reglene er et første utkast og skal kvalitetssikres faglig.')}
      ${tips('Fugler og pattedyr beveger seg: de blir bare S1 når hekking eller yngling er registrert i bestandet.')}`,
  },
  {
    id: 'tilbakemelding', ikon: '📣', tittel: 'Tilbakemelding og forslag',
    tekst: `<p>Trykk <b>📣</b> nederst i sidemenyen (eller søk «tilbakemelding» med <kbd>Ctrl</kbd> + <kbd>K</kbd>). I SkogIQ Felt ligger det under <b>Mer</b>.</p>
      ${steg(['Gi inntil fem stjerner for hvor fornøyd du er – fra 🪲 «Barkbille-nivå» til ✨ «Hogstmoden genialitet».', 'Velg <b>💡 Forbedringsforslag</b>, <b>🪲 Barkbille (feil)</b>, <b>🌸 Ros</b> eller <b>🦉 Annet</b>, og skriv noen ord.', 'Under <b>Mine</b> ser du status – 🌱 Spirer, 🔍 På befaring, 🪓 På hogstplanen, ✅ Hogd og levert – og svar fra oss.'])}
      ${tips('Gode forslag som lar seg gjennomføre, løses i løpet av noen dager.')}
      <p><button type="button" class="knapp primar" data-tilbakemelding>📣 Gi tilbakemelding nå</button></p>`,
  },
  {
    id: 'personvern', ikon: '🔒', tittel: 'Vilkår, personvern og dine data',
    tekst: `<p>Du eier dataene dine. SkogIQ.ai bruker dem bare til å levere tjenesten, og selger dem aldri. Les hele <a href="personvern.html" target="_blank" rel="noopener">brukervilkårene og personvernerklæringen</a>.</p>
      <h4>Under Min profil → Personvern og dine data</h4>
      ${steg(['<b>Last ned mine data</b> gir en fil med alt som er lagret om deg: kontoen, profilen, godkjenningene, bruksstatistikken, planlisten i skyen og nettverket med chatmeldinger.', '<b>Tillat bruksstatistikk</b> kan slås av. Da slettes statistikken som er samlet inn, og ingen ny telles.', '<b>Slett alle mine data</b> sletter alle planene dine i skyen og på enheten, med oppdrag, produksjonsplan og tømmerprisbidrag, men beholder kontoen. Du må skrive passordet ditt og krysse av for at du forstår at det ikke kan angres. Etterpå kommer du rett til «Lag skogbruksplan». Knappen finnes også nederst under Planer.', '<b>Slett kontoen min</b> sletter profilen, skylagrede planer, koblinger, chat og statistikk med en gang. Du må skrive passordet ditt.'])}
      ${tips('Endres vilkårene vesentlig, får du beskjed neste gang du logger inn, og må godta på nytt.')}
      ${obs('Planer du deler med tømmerkjøpere eller sender som tilbudsforespørsel, ser mottakerne til lenken utløper (senest 180 dager uten bruk).')}`,
  },
  {
    id: 'tommerkjoper', ikon: '🤝', tittel: 'Del med tømmerkjøper',
    tekst: `<p>Under <b>Verdi › Del med tømmerkjøper</b> deler du bestand, volumer, kart og driftsforhold med en eller flere tømmerkjøpere – og får prisforslag tilbake.</p>
      ${steg(['Trykk <b>Ny deling</b> og velg bestand (planlagt hogst, hogstmoden skog eller egne valg).', 'Velg hva som deles, salgsform og frister, og legg til kjøperne.', 'Send den personlige lenken. Du ser når hver kjøper har åpnet den.', '<b>Hent forslag</b>: forslagene sorteres etter anslått netto til deg. <b>Velg</b> kjøper – eller <b>Stopp delingen</b>, så slutter lenkene å virke.'])}
      ${tips('Dine egne priser og verdianslag deles aldri, og kjøperne ser ikke hverandre.')}`,
  },
  {
    id: 'verdi', ikon: '💰', tittel: 'Verdi og økonomi',
    tekst: `<p><b>Verdi</b> viser slaktverdi, jordverdi, bestandsverdi og eiendomsverdi med dine forutsetninger (rente, priser, kostnader). Tømmerprisene kan kalibreres mot SSB for kommunen. <b>Følsomhet</b> viser hvordan verdien endrer seg med renten.</p>
      <p><b>Prognose</b> (framskriving) viser stående volum, tilvekst, avvirkning og økonomi år for år med tiltaksplanen.</p>`,
  },
  {
    id: 'veier', ikon: '🛣️', tittel: 'Veier',
    tekst: `<p><b>Veier</b> er registeret over skogsbilveier og traktorveier på eiendommen, med punkter (bom, stikkrenne, snuplass, velteplass), vedlikeholdslogg og -plan, kostnadsfordeling mellom eiere og terrengtransport. Veier kan hentes fra NVDB og Kartverket.</p>
      ${tips('Velteplasser du legger inn her, brukes av driftsvegen, skiltplanen og filsettet til hogstmaskinen.')}`,
  },
  {
    id: 'rapporter', ikon: '🖨️', tittel: 'Rapporter og utskrift',
    tekst: `<p><b>Rapporter</b> lager utskrifter og PDF: skogbruksplan, bestandsliste, tiltaksplan, verdi, miljø, PEFC og mer. Velg rapport, se forhåndsvisning og skriv ut eller lagre som PDF.</p>`,
  },
  {
    id: 'felt', ikon: '📍', tittel: 'SkogIQ Felt (mobil)',
    tekst: `<h4>＋ Ny skogbruksplan i felt</h4><p>Under <b>Velg plan</b> trykker du <b>📍 Der jeg står</b> (bruker GPS) eller <b>✛ Velg i kartet</b> (flytt korset til eiendommen, eller trykk på den). Appen finner gårds- og bruksnummer hos Kartverket, viser grensen, og lager planen med samme data som fullversjonen. Miljødata, veier og tømmerpriser kommer i bakgrunnen. Krever nett.</p>
      <p><b>SkogIQ Felt</b> er planen på mobilen ute i skogen: kart med din posisjon, bestandsinfo, registrering av tiltak og skader med bilde, sporlogg av utført arbeid, og kart som virker uten dekning (lagre kartutsnitt før du går ut).</p>
      <h4>📷 Kamerarelaskop</h4><p>I SkogIQ Felt trykker du <b>📷 Relaskop + høyde</b> nede til høyre i kartet, eller <b>📷 Mål grunnflate og høyde</b> i bestandet. Kameraet åpnes med en gang. Du kan også velge <b>Relaskopmåling</b> når du registrerer og trykke <b>📷 Mål med kameraet</b>. Kamerabildet får et rødt målebånd for relaskopfaktoren. Stå i prøvepunktet, hold telefonen nær øyet og snu deg rundt. Sikt på hver stamme i brysthøyde (den stiplede linjen): er stammen bredere enn båndet, trykker du <b>Inne +1</b>, og er den like bred, trykker du <b>Grense ½</b>. Velg treslag før du teller. Ringen øverst til høyre blir grønn der du har pekt og viser prikker der du har talt trær. Får du et varsel om at du har talt et tre i nesten samme retning, kan du trykke <b>↶ Angre</b>. I hellende terreng blir båndet automatisk smalere, så grunnflaten gjelder per hektar flatt areal. Bruk zoom 2× eller 3× for å se stammene langt unna tydeligere.</p>
      <p><b>Kalibrer én gang per telefon:</b> trykk <b>📏 Kalibrer</b>, hold et A4-ark på tvers (21 cm) for eksempel 2 meter unna, og dra glidebryteren til båndet er like bredt som arket. Kamerabildet brukes bare på telefonen og lagres ikke.</p>
      <h4>↕ Høydemåler</h4><p>Når du har talt, trykker du <b>↕ Neste: mål høyden</b> nederst i kamerabildet. Du kan også trykke <b>↕ Høyde</b> øverst, eller <b>↕ Mål med kameraet</b> ved høydefeltet i skjemaet. Velg et av de grøvste trærne rundt prøvepunktet. Med <b>Kjent avstand</b> måler eller skritter du opp avstanden langs bakken til stammen, for eksempel 15 m. Med <b>Øyehøyde</b> regnes avstanden ut fra hvor høyt du holder telefonen, men det passer bare på flat mark. Sikt med trådkorset på rotfoten og trykk <b>Rot</b>, og sikt på toppen og trykk <b>Topp</b>. Hold telefonen i ro et øyeblikk før du trykker. Mål 2–3 trær. Snittet blir overhøyden i skjemaet, og middelhøyden og volumet regnes ut fra den. Du får best resultat når du står omtrent like langt unna som treet er høyt.</p>
      <p><b>Når du er ferdig</b>, trykker du <b>✓ Ferdig – se resultatet</b>. Skjemaet viser grunnflate, høyde og volum. Trykk <b>Lagre</b>, så spør SkogIQ om bestandet skal oppdateres med målingen.</p>
      ${tips('Under <b>Felt</b> i menyen trykker du <b>Send planen til mobilen</b> og skanner QR-koden med telefonen. Registreringer kommer tilbake automatisk.')}`,
  },
  {
    id: 'vr', ikon: '🥽', tittel: 'Virtuell skog (3D og VR)',
    tekst: `<p>Fra et bestand trykker du <b>🥽 Gå inn i skogen</b> for å gå rundt i en 3D-modell av skogen – med terreng, veier, bygninger, vær og minikart. Med VR-briller kan du gå inn i modellen. Markfuktighet (💧) kan vises på bakken i skog og på myr.</p>`,
  },
  {
    id: 'kommune', ikon: '🏘️', tittel: 'Kommune og naboeiendommer',
    tekst: `<p><b>Kommune</b> analyserer hogstflater og skog i hele kommunen, med avstand til vei, gårds- og bruksnummer, naturtyper og kulturminner. Kartlaget <b>Naboeiendommer</b> viser eiendommene rundt og om de har skogbruksplan – trykk for å lage plan der den mangler.</p>`,
  },
  {
    id: 'miljo', ikon: '🛡️', tittel: 'PEFC, KSL, karbon og skogbrand',
    tekst: `<ul><li><b>PEFC</b> kontrollerer planen mot de 30 kravpunktene i Norsk PEFC Skogstandard og gir sjekklister for resten.</li>
      <li><b>KSL</b> er egenrevisjon, avvik og dokumentasjon for gården.</li>
      <li><b>Karbon</b> viser potensial for karbonkreditter og følger opp prosjekt.</li>
      <li><b>Skogbrand</b> gir skadeforebygging og skaderegistrering.</li>
      <li><b>Skifteplan</b> dekker jordbruksskifter, gjødslingsplan og plantevernjournal.</li></ul>`,
  },
  {
    id: 'data', ikon: '💾', tittel: 'Data, lagring og deling',
    tekst: `<h4>Roller</h4><p>Hver bruker har én eller flere roller: <b>Skogeier</b>, <b>Entreprenør</b>, <b>Innkjøper</b> eller <b>Offentlig</b>. Rollen velges når du registrerer deg, og kan endres i <b>Min profil</b> (navnet ditt nederst i menyen). Har du ikke valgt rolle, blir du bedt om det ved neste innlogging.</p>
      <ul><li><b>Lagring:</b> alt lagres automatisk på enheten, og i skyen når du er logget inn (Min profil).</li>
      <li><b>Data</b>-fanen viser datagrunnlaget (kilder og hvor gamle de er), import av hogstmaskindata og eksport.</li>
      <li><b>Sikkerhetskopi:</b> søk «sikkerhetskopi» i kommandolinjen for å laste ned hele planen.</li>
      <li><b>Spør AI</b> svarer på spørsmål om planen din.</li></ul>`,
  },
  {
    id: 'tips', ikon: '⌨️', tittel: 'Tips og snarveier',
    tekst: `<ul><li><kbd>Ctrl</kbd> + <kbd>K</kbd> – søk etter alt (bestand, funksjoner, handlinger, hjelp).</li>
      <li>Trykk på versjonsnummeret nederst i menyen for å se <b>hva som er nytt</b>.</li>
      <li>«?»-knappene i Tiltak og i oppdragene åpner riktig kapittel i denne veiledningen.</li>
      <li>På mobil drar du panelet opp og ned for å se mer av kartet.</li></ul>`,
  },
];

const finn = (id) => KAPITLER.find((k) => k.id === id) || KAPITLER[0];
const ren = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
// Kapitler som matcher søket, best først: treff i tittelen teller mest, deretter hvor ofte ordene står i teksten.
export function sok(q) {
  const ord = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!ord.length) return KAPITLER;
  const antall = (t, o) => t.split(o).length - 1;
  return KAPITLER.map((k) => { const tit = k.tittel.toLowerCase(); const t = ren(k.tekst); const ok = ord.every((o) => tit.includes(o) || t.includes(o)); return { k, ok, poeng: ord.reduce((s, o) => s + antall(tit, o) * 10 + antall(t, o), 0) }; })
    .filter((x) => x.ok).sort((a, b) => b.poeng - a.poeng).map((x) => x.k);
}
export function innholdHtml(id) {
  const k = finn(id);
  return `<article class="hj-kapittel" data-kapittel="${k.id}"><h3>${k.ikon} ${k.tittel}</h3>${k.tekst}</article>`;
}
export function tocHtml(aktiv, liste = KAPITLER) {
  return liste.length ? liste.map((k) => `<button type="button" class="${k.id === aktiv ? 'aktiv' : ''}" data-hj-kap="${k.id}"><span aria-hidden="true">${k.ikon}</span> ${k.tittel}</button>`).join('') : '<p class="hint">Ingen treff.</p>';
}
// Hele veiledningen som én side (utskrift/PDF).
export function heleHtml(app = 'SkogIQ.ai', versjon = '') {
  return `<h1>Brukerveiledning – ${app}${versjon ? ` ${versjon}` : ''}</h1><nav><ol>${KAPITLER.map((k) => `<li>${k.tittel}</li>`).join('')}</ol></nav>${KAPITLER.map((k) => `<section><h2>${k.ikon} ${k.tittel}</h2>${k.tekst}</section>`).join('')}`;
}
