# SkogIQ.ai – forvaltning av skogbruksplandata

**Versjon 2.103.1** (2026-12-26) · [Versjonslogg](CHANGELOG.md) · Utviklet av **Trond Harald Sand**. Versjonsnummeret ligger i `js/versjon.js` og `package.json` (testene sjekker at de er like) og vises i appen (Om-boksen og versjonsmerket), i SkogIQ Felt, på kontroller-siden, i installasjonsbeskrivelsen, i rapportene og i utskrifter.

> **Om SkogIQ.ai:** SkogIQ.ai er utviklet av Trond Harald Sand og bygger på 25 års erfaring med digitalisering i skogbruket. Løsningen er utviklet på fritiden og uten kommersielle formål. Fordi den drives som et privat initiativ, kan det ikke gis garantier for at tjenesten blir videreført eller vil være tilgjengelig i framtiden. Spørsmål eller tilbakemeldinger? Kontakt trond@strafferunden.no.
>
> Teksten ligger i `OM` i `js/versjon.js`. Den vises på innloggingssiden, som kort med «Les mer» nederst i Planer og Innstillinger, i kommandopaletten («Om SkogIQ.ai»), under Mer i SkogIQ Felt og øverst på personvernsiden (`personvern.html#om`).

**Design:** Kartet fyller hele skjermen. Til venstre er en smal ikonliste, og til høyre en flytende arbeidsflate som kan
felles inn. Kommandolinjen (⌘K / Ctrl K eller /) finner bestand, planer, veier og handlinger, og «Kommune 29/2» lager plan
direkte. På mobil blir arbeidsflaten et bunnark som kan dras opp, og ikonlisten en fanerad. Appen har lyst og mørkt tema,
og i mørkt tema blir også topografikartet mørkt. Skrifter: Bricolage Grotesque og Schibsted Grotesk.

**Innsikt** på oversikten er regelbaserte funn fra planens egne data (`js/innsikt.js`). Eksempler er hogstmoden skog uten
planlagt hogst, forfalte tiltak, bestand som trolig er hogd siden takst, ungskogpleie, terrengtransport, veistatus og
CO₂. Hvert funn har en handling som tar deg dit det kan følges opp. Det brukes ingen språkmodell.

**Skjøtselsbehov i Innsikt (`js/skjotsel.js`):** «N bestand trenger trolig ungskogpleie» og «N bestand trenger trolig tynning». Reglene er de samme som i kommuneanalysen:
- **Ungskogpleie:** HK II, 1,5–7 m høy, bonitet ≥ 11, og lauvdominert (≥ 30 % lauv) eller tett.
- **Tynning:** HK III, eller IV før 85 % av hogstalderen, bonitet G14/F11/L17, 10–21 m overhøyde, og ≥ 150 trær/daa eller grunnflate ≥ 28 m²/ha (fra SR16-treantall og middeldiameter).

Miljøfigurer og bestand med tiltaket allerede planlagt telles ikke. Innsikten viser areal, bestandsnummer og anslått uttak og rotnetto ved tynning. Knappene:
- **«Legg inn tiltak»** legger tiltaket inn i bestandene: ungskogpleie i år, og tynning neste år.
- **«Vis i kartet»** farger kartet etter «Skjøtselsbehov». Den fargen kan også velges under «Farge etter».

En nettleserapp for å forvalte egen skogbruksplan: kart, bestandsliste, tiltaksplan,
framskriving av volum og økonomi, og feltregistrering med GPS. Den kjører i nettleseren uten server og
uten innlogging. Dataene lagres bare på din egen enhet (IndexedDB), og du kan når som helst eksportere dem.

## Hva den gjør

| Område | Funksjon |
|---|---|
| **Import** | SOSI (`.sos`), GeoJSON og CSV. Feltnavn som `BESTANDNR`, `TRESLAG`, `BONITET` (`17` eller `G17`), `HOGSTKLASSE` (`5` eller `V`), `ALDER`, `VOLUM`/`VOLUM_DAA`, `TREANTALL`, `TILTAK` gjenkjennes automatisk. Koordinatsystem (EUREF89 UTM32/33/35 eller WGS84) leses fra filen eller gjettes. Ved ny import flettes data på bestandsnummer, så du kan oppdatere planen uten å miste egne tiltak. |
| **Kart** | Kartverkets topografiske kart (farge og gråtone), flyfoto og satellittbilder (Sentinel-2, én skyfri sommermosaikk per år 2018–2025, med glider for å sammenligne to år). Overlegg fra NIBIO: SR16 volum, treslag, bonitet og trehøyde, og AR5 arealtype. Du kan sammenligne planen med nyere fjernmålingsdata. Bestandene kan fargelegges etter hogstklasse, treslag, bonitet, volum, planlagte tiltak eller hogstklasse i et framtidig år. |
| **Bestand** | Tabell som kan sorteres og filtreres, med summer. Alle felt kan redigeres, du kan tegne nye bestand og flytte grenser. Hvert bestand viser beregnet tilvekst, volum om 10 år, når det blir hogstmodent og rotnetto ved hogst nå. Felt fra importen som appen ikke kjenner, tas vare på. |
| **Tiltak** | Tiltaksplan per år med m³, netto og skogfondavsetning. **«Foreslå tiltak»** finner hogstmodne bestand og foreslår sluttavvirkning, planting, ungskogpleie og tynning. Sluttavvirkningen **spres jevnt over N år**. Miljøfigurer får aldri forslag om hogst. Når et tiltak markeres som utført, oppdateres bestandet (f.eks. til HK I etter hogst). |
| **Framskriving** | Simulerer eiendommen år for år i 10–50 år, med eller uten tiltaksplanen. Viser stående volum, tilvekst, avvirkning, netto og CO₂. Glidebryteren viser hogstklassekartet i et valgt år. |
| **Felt** | GPS-posisjon som viser hvilket bestand du står i. Registreringer (skade, barkbille, miljøverdi …) med bilde lagres på kartet. Kartet kan **lastes ned for offline bruk** i skogen, og appen kan installeres på mobilen (PWA). |
| **Eksport** | Full sikkerhetskopi (JSON), GeoJSON, SOSI (UTM32/33), bestandsliste og tiltaksplan som CSV (åpnes i Excel), og en utskriftsvennlig rapport/PDF. |
| **Innstillinger** | Tømmerpriser, driftskostnader, kostnader for kulturtiltak, skogfondsats, uttak i tynning, CO₂-faktor, hvor mange år hogsten spres over, og en tabell for laveste hogstalder. |

## Kom i gang

1. Åpne `index.html` via en webserver, f.eks. `python3 -m http.server` i denne mappen, og gå til <http://localhost:8000>.
   Mappen publiseres også på GitHub Pages under `/skogbruksplan/`.
2. Trykk **Last demo-eiendom** for å prøve, eller gå til **Data** og dra inn SOSI-, GeoJSON- eller CSV-filen fra planen din.
   `tests/eksempel.sos` er en liten eksempelfil.
3. Trykk **Tiltak → Foreslå tiltak**, og se resultatet under **Framskriving**.

## Viktig om modellene

Tilvekst, verdier og CO₂ er **forenklede estimater** til planlegging, ikke takst:

- Volumutviklingen følger en Chapman–Richards-kurve per treslag og bonitet. Den forankres i registrert volum og alder,
  slik at framskrivingen starter fra dine data.
- Hogstmoden alder følger PEFC N 02:2022: vanlig omløpstid for gran og furu, og nedre aldersgrense for lauv. Tabellen kan
  endres under Innstillinger, men bør ikke settes lavere enn PEFCs nedre aldersgrense.
- Priser og kostnader er eksempelverdier. Legg inn tall fra skogeierandelslaget ditt.

## Teknisk

- Ren HTML/CSS/JavaScript (ES-moduler). Eneste eksterne bibliotek er Leaflet.
- `js/proj.js`: EUREF89 UTM ↔ geografiske koordinater, kontrollert mot PROJ på millimeternivå. Inneholder også areal og punkt-i-polygon.
- `js/sosi.js`: SOSI-leser (FLATE/KURVE-referanser, hull, ENHET, ORIGO-NØ, tegnsett) og SOSI-eksport.
- `js/model.js`: normalisering av felt, hogstmodenhet, tilvekst, framskriving, økonomi og tiltaksforslag.
- `sw.js`: service worker som gjør appen og nedlastede kartfliser tilgjengelige offline.
- Tester: `node tests/run.mjs`

## Lag plan fra gårds- og bruksnummer (i appen)

Under **Planer** skriver du inn kommune (navn eller nummer), gårdsnummer, bruksnummer og eventuelt festenummer.
Appen henter dataene direkte fra Kartverket og NIBIO i nettleseren (`js/generator.js`, med Turf til geometri).
Underveis vises fremdriften for hvert steg. Når planen er ferdig, vises et sammendrag og knappen
**«Åpne skogbruksplanen»**. Alle planer lagres lokalt under «Mine skogbruksplaner», og du kan bytte mellom dem.

Store eiendommer støttes:
- **Oppdeling ved 1000-taket:** NIBIOs kartjeneste gir maks 1000 flater per svar. Treffes taket, deles området i fire ruter (gjentatt ved behov). Ruter utenfor teigene hoppes over.
- **Raskere henting:** attributter hentes samlet per rute, ikke én forespørsel per flate.
- **Rask geometri:** polygonklipping gjøres med `polygon-clipping`, med Turf som reserve.
- **Delte bestand:** bestand som NIBIO har lagret som flere flater med samme nummer, slås sammen. Har delene ulike data, får de bokstav etter nummeret (f.eks. 1-45a og 1-45b).
- **Eksempel:** Flå 22/1 (12 teiger, 11 455 daa) gir 563 bestand på 9 822 daa skog.

### 📈 Dataene skrives fram til i år
Alder og volum i en ny plan gjelder alltid for inneværende år, og brukeren får beskjed om at dataene er skrevet fram:
- **Plan fra gnr/bnr** (appen og SkogIQ Felt): SR16 er målt et bestemt år (ofte 5–10 år tilbake). Alder og volum skrives fram fra målingsåret med vekstmodellen. Det gjelder også bestand der bare volumet er kjent. Sammendraget viser for eksempel «Alder og volum i 80 bestand gjaldt 2015 og er skrevet fram 11 år til 2026 med vekstmodellen». Volumet vises som «stående volum i 2026».
- **Import** (SOSI, GeoJSON, CSV): takståret leses fra filen (TAKSTAAR, REGAAR, REGAAR_KORR, REGISTRERINGSAAR, TAKSERINGSAAR, SP_REGAAR, datoer). Mangler det, kan du fylle inn «Dataene gjelder år». Uten takstår regnes dataene som årets, og importen sier fra om det. Eksporten tar med TAKSTAAR, så en plan som importeres igjen, ikke skrives fram to ganger.
- **Sikkerhetskopi og eldre planer:** skrives fram når de gjenopprettes eller åpnes et senere år, med melding.
- Hvert bestand som er skrevet fram, får en merknad («Alder og volum fra … skrevet fram N år fra 2016 til 2026»), og dataåret lagres i `ekstra.DATAAAR`. Fellesfunksjonene er `framskrivListe` og `framskrivTekst` i `js/model.js`.

## Bestandspanelet (høyre side)

Når du trykker på et bestand, viser panelet til høyre:

- **Toppen:** knappene (Zoom, Gå inn i skogen, Rediger grense, Del i to, Slett), en sammendragslinje (areal, treslag og bonitet, hogstklasse, alder, volum per daa) og varselmerker. Merkene er hogstmoden, miljøfigur, kantsone, bratt terreng, våt mark, naturverdier, Marka og arealplan, og et trykk åpner riktig fane.
- **Faner:**
  - **Oversikt:** nøkkeltall, stolpepotensial, ungskog og tiltakene.
  - **Skogdata:** treslag og volum, og skjemaet for bestandsdata.
  - **Terreng og miljø:** kantsone, bratthet, markfuktighet, naturtyper og arter, Marka og arealplan.
  - **Satellitt:** bilder 2018–i dag, som lastes først når fanen åpnes.
- Fanen huskes når du bytter bestand. Tallet på fanen viser åpne tiltak og antall hensyn.
- **❄ Snødybde** (Oversikt): snødybden i dag for bestandet fra NVE seNorge (1 × 1 km, via serverens `/api/nve`), med stolper for 2 dager bakover og prognose 8 dager fram. Teksten forteller om snøen øker eller minker. Skalaen er minst 30 cm, så litt snø ser lite ut. Svaret huskes per kilometerrute.

## Treslag og volum i bestandsinfoen (`js/treslag.js`)

**Treslagsfordeling** for hvert bestand vises som en fargestolpe (gran, furu, lauv) med kilde:
- **registrert:** skrevet inn i prosent
- **fra planen:** import
- **SR16-anslag:** fra skogtypen, andel av arealet
- **bare hovedtreslag:** fordelingen mangler

Andelene skrives inn direkte i tabellen og lagres når du forlater feltene eller trykker Enter. Summen vises mens du skriver, og verdier som ikke blir 100 %, skaleres. Dominerer et annet treslag enn hovedtreslaget, foreslås det å endre hovedtreslaget.

**Volum per treslag:** stående volum i dag fordelt etter andelene, i m³/daa og m³ for bestandet, og **rotnetto per treslag** ved hogst nå (pris minus driftskostnad per treslag fra Innstillinger).

**Økonomien bruker fordelingen.** `rotnettoPerM3` og `hogstNettoPerM3` tar et bestand og vekter netto etter treslagsandelene, for eksempel 0,6 × gran + 0,4 × furu. Bestand uten fordeling bruker hovedtreslaget som før. Dette gjelder:
- nøkkeltallet «kr rotnetto ved hogst nå»
- tiltaksøkonomien
- framskriving og verdi av hogstmoden skog
- tiltaksmotorens forslag
- rapportene
- skadeberegningen
- innsikt
- grunnlaget for «Spør AI»

Jordverdi og ungskogeffekten regner fortsatt per treslag (framtidig bestand).

**SkogIQ Felt** viser «Treslag og volum» (stolpe og tabell med andel, m³ og rotnetto) i bestandskortet. Med «✎ Endre fordeling» kan du endre andelene for gran, furu og lauv i prosent. Det går med −/+ 5 %-knapper som er lette å treffe med hansker, og summen vises underveis. «Lagre» gjør fordelingen registrert og synkroniserer den til fullversjonen, og «Nullstill» fjerner den. I hogstklasse II vises treantall per treslag før og etter regulering. Under «Registrer målte verdier» kan treantallet skrives inn, og det lagres med «Ferdig».

**Treantall per treslag i hogstklasse II**, under Ungskog: gran, furu og lauv før og etter regulering, i trær/daa.
- **Beregnet:**
  - Lauvandelen kommer fra ungskogmodellen, og bartrærne fordeles på gran og furu etter treslagsfordelingen.
  - Etter regulering spares bartrærne først. Ca. 10 % lauv beholdes, ned mot anbefalt treantall.
- **Registrert:** en hel rad lagres. Tomme felt får den beregnede verdien, og summen blir treantallet før eller etter regulering, som brukes av tiltaksmotoren og effektberegningen. En tom rad fjerner registreringen.

## Ungskog (HK I–II) og effekt av tiltak

For bestand i hogstklasse I og II viser bestandet (fullversjonen og SkogIQ Felt) fire felt: **treantall før regulering**, **treantall etter regulering**, **høyde bar** og **høyde lauv**. Tomme felt viser en beregnet verdi med kilde:

- *fra data*: treantall/middelhøyde i bestandsdataene.
- *beregnet*: plantetall × 85 % overlevelse + naturlige lauvtrær (etter bonitet og alder), høydekurve for bonitet og alder, lauv × 1,5 (under 10 år) / 1,25 (under 20 år) av barhøyden, og målet for ungskogpleie etter utført pleie.
- *Treantall etter regulering* beregnes alltid etter bonitet når det ikke er registrert (`maalTetthet` i `js/tiltaksmotor.js`).
  - Grunnlaget er standarden for ungskogpleie (150–250 stammer/daa) og Skogkurs, som anbefaler den øvre delen på høy bonitet.
  - Gran: G6–8 150, G11 160, G14 180, G17 200, G20 220, G23 240 og G26 250 trær/daa.
  - Furu holdes 20 trær/daa tettere, opp til 240. Lauvbestand og stormutsatt skog får 120.
  - Samme mål brukes av tiltaksmotoren («Ungskogpleie ned til ca. … trær/daa») og effektberegningen.
- *registrert*: målte verdier skrevet inn i feltet (i Felt: «✎ Registrer målte verdier»). Tøm feltet for å gå tilbake til beregnet verdi.

Registrert treantall og høyder brukes av tiltaksmotoren (behov for ungskogpleie, høyde om x år).

**Middelhøyde i ungskog:** Registrerte høyder er riktige. Bestandets middelhøyde er snittet av høyde bar og høyde lauv. Er bare den ene målt, fyller appen inn den andre som beregnet verdi. Når du registrerer høyde bar, oppdateres middelhøyden i bestandsdataene. Den nye høyden vises i bestandskortet i feltappen («m høyde (snitt bar/lauv)»), i bestandsskjemaet og i rapportene.

**Delvis ungskogpleie:** Appen summerer arealet av utførte ungskogpleier etter siste hogst (`pleieDekning`).
- Under 90 % av bestandet regnes som delvis.
- Tiltaksmotoren foreslår da «Fullfør ungskogpleien på resterende X daa» med prioritet 1 samme år, med arealet som tiltaksareal.
- Effektkortet regner på resten av arealet («Fullfør resten nå / Utsett resten 5 år / La resten stå») og har overskriften «Fullfør ungskogpleien – bare Y av Z daa er pleiet».
- I SkogIQ Felt viser bestandskortet tiltaksmotorens forslag når bestandet er endret, med knappene «Oppdater tiltak» og «Behold». Det gjelder for eksempel etter at du har målt verdier eller registrert et utført tiltak.
- Merket «best» på et alternativ vises bare når forskjellen er over 5 % av nåverdien. Har en hogd flate (alder 0) fått målt høyde, regnes alderen ut fra høyden (`alderFraHoyde`: år til brysthøyde + høydekurven; 2 m på G11 ≈ 11 år). Et bestand som er forynget, får ikke forslag om planting og markberedning.

**Treantall i ungskog og SR16.** SR16 teller bare trær som er over 5 cm i brysthøyde ([produktarket](https://nibio.no/tema/skog/kart-over-skogressurser/skogressurskart-sr16)). I hogstklasse II mangler derfor de fleste stammene, og på Flå 22/1 viste SR16 49–128 trær/daa. For bestand med treantall fra SR16 (`KILDE` inneholder «SR16») bruker appen derfor en treantallsmodell for alle stammer (`treantallModell` i `js/ungskog.js`). SR16-tallet brukes bare som nedre grense.

Modellen:
- **Bar:** plantet antall × 85 % overlevelse. Antallet er registrert plantetall eller tilrådd plantetall for bonitet. Furu på lav bonitet regnes som naturlig foryngelse, ca. 250 per daa.
- **Lauv:** naturlig oppslag på 120–700 per daa etter bonitet, med mest på høy bonitet. Oppslaget bygges opp over de første ca. 6 årene.
- **Selvtynning:** over ca. 6 m høyde (høydekurven) tas 8 % bort per meter, ned til halvparten.

Modellen gir Flå 22/1 en median på ca. 205 trær/daa i HK II, mot ca. 70 i SR16. På G17–G23 gir den 400–700. Tiltaksmotoren, tetthetsklassen og effektberegningen bruker modellen, og bestandskortet viser «trær/daa (modell)». Takserte treantall og målte verdier i ungskogfeltene går alltid foran. Nivåene er anslag, så mål gjerne i felt.

**Effekt av tiltaket** (ungskogpleie prioriteres, ellers planting i HK I) sammenligner tre alternativer med nåverdi per daa og for bestandet: *gjennomfør nå*, *utsett 5 år* og *ikke gjennomfør*. Nåverdien er hogstinntekt (rotnetto) og jordverdi etter hogst (Faustmann) minus kostnaden, med kalkulasjonsrenten fra Verdi.

- Uten ungskogpleie: 10–40 % lavere barvolum, 8–12 % lavere pris og hogst 5–8 år senere. Tapet er størst når bestandet er tett og lauvet er høyere enn baret. Det er kalibrert mot Bergseng (2016) i Skogtiltaksfondets rapport om ungskogpleie, der rotnettoen er om lag halvert når lauvet ikke ryddes, på både G17 og G11.
- Kostnaden regnes etter tilskudd og skattefordel ved bruk av skogfond. 85 % av beløpet er skattefritt, og skattesatsen er 22 % som standard. Tilskuddet er 0 % som standard, og begge kan endres under Verdi.
- Jordverdien etter hogst settes aldri lavere enn null. Ellers ville en negativ jordverdi på lav bonitet få utsettelse til å se lønnsomt ut.
- **Internrenten** er renten der pleie og ingen pleie gir samme nåverdi. Ved 900 trær/daa er den ca. 2,9 % på G11, 3,8 % på G14, 4,9 % på G17 og 6,1 % på G20.
- Er bestandet tett, men økonomien nær null, sier kortet «Ungskogpleie anbefales», med internrenten og forklaringen at det er lang tid til hogst. Det sier ikke lenger at tiltaket «ikke lønner seg».
- Utsatt pleie: 40 % av tapet, og høyere kostnad fordi trærne er høyere.
- Naturlig foryngelse i stedet for planting: 5–10 år senere etablering, 20–35 % lavere produksjon, lavere pris og forventet suppleringsplanting.

Kortet viser også andre effekter (riktig høydefase, lauv som skygger, stabilitet, PEFC-hensyn) og en knapp for å legge tiltaket i planen. Tallene er anslag. Logikken ligger i `js/ungskog.js` og visningen i `js/effekt-html.js`.

## Endre og slette tiltak

Tiltak kan endres og slettes både i fullversjonen og i SkogIQ Felt (`js/tiltak-endring.js`).

- **Hvor:**
  - I fullversjonen har hver tiltaksrad ✎ (endre) og ✕ (slett) i tiltakslisten og i bestandsdetaljen. ✎ åpner en dialog.
  - I Felt har hvert tiltak ✎ ved siden av utført-avkrysningen, både i bestandskortet og i tiltakslisten.
- **Hva kan endres:**
  - type
  - status (planlagt/utført)
  - år, eller utført-dato for utførte tiltak (året settes fra datoen)
  - areal, eller hele bestandet
  - prioritet (i fullversjonen) og kommentar
  - fjerning av en registrert sporlogg-flate
- **Kontroll:** ukjent type, ugyldig år, dato fram i tid og areal større enn bestandet avvises med melding. Ingenting endres før alt er gyldig.
- **Endre flaten i kartet** (`js/flate-redigering.js`, `js/flate-geometri.js`): knappen «Endre flate i kartet» (eller «Tegn flate i kartet») ligger i endre-skjemaet i begge versjonene.
  - **Hjørner:** dra hjørnene for å flytte dem. Dra eller trykk de små kantpunktene for å lage nye hjørner. Trykk et hjørne og «Slett punkt» for å fjerne det.
  - **Områder:** «＋ Legg til område» og «− Fjern område» tegner et område som slås sammen med eller trekkes fra flaten. Det egner seg godt for sporlogg-flater med mange punkter. «Tegn på nytt» erstatter flaten, og «Hele bestandet» bruker bestandets grense som start.
  - **Angre og avbryt:** Angre har opptil 30 steg. Avbryt eller Esc lar flaten være uendret.
  - **Forenkling:** flaten forenkles til høyst ca. 160 hjørner for redigering (Douglas–Peucker for lukkede ringer), og biter og hull under 10 m² fjernes.
  - **Ferdig:** flaten ryddes med union og klippes mot bestandet. Arealet og andelen regnes ut på nytt. Over 99,5 % regnes som hele bestandet.
  - **I kartet:** fullversjonen viser flatene til tiltakene i bestandet som er valgt.
- **Identifisere i kartet** (`js/treff.js`):
  - **I kartet:** tiltak med egen flate vises over bestandene. Planlagte er blå og stiplet, og utførte de siste to årene er grønne.
  - **Ett treff:** bestandet åpnes som før.
  - **Flere treff:** ligger det tiltaksflater der du trykker, vises «Her ligger», med tiltakene (planlagte først) og bestandet.
  - **I Felt** åpner valget et tiltakskort med status, areal og andel, bestand, kilde og kommentar. Kortet har knappene Merk utført/Angre, Endre, Endre flate, Bestand og Vis i kart, og den valgte flaten utheves med gult. Trykk på et tiltak i en liste åpner også kortet.
  - **I fullversjonen** vises listen og kortet i en popup i kartet. «Tiltaksflater» er eget lag i lagvelgeren og står i tegnforklaringen.
- **Motortiltak:** et tiltak fra tiltaksmotoren som endres for hånd, blir manuelt, slik at motoren ikke erstatter det.
- **Sletting:** du må bekrefte. Bekreftelsen sier fra om tiltaket ligger i et oppdrag eller har en sporlogg-flate. Tiltaket fjernes også fra oppdraget og fra sporloggens bestandsliste.
- **Gamle tiltak:** importerte tiltak uten id får id automatisk, slik at de kan endres.

## Fra PC til mobil – send planen med QR-kode og synkroniser begge veier

1. **På PC-en:** Trykk **📱 Til mobil** på planen i Planer, eller **Send planen til mobilen** i Felt-fanen. Etter at en ny plan er laget, finnes også knappen **📱 Send til mobilen**. Du får en QR-kode og en kode på 6 tegn, som gjelder i 15 minutter og kan brukes på flere mobiler.
2. **På mobilen:** Skann QR-koden med kameraet. Planen åpnes i SkogIQ Felt og lagres på telefonen. Du kan også åpne SkogIQ Felt, trykke på planvelgeren øverst og velge **Hent plan fra PC-en**, og skrive koden.
3. **Etterpå:** Planen virker uten nett på mobilen. Endringene synkroniseres automatisk begge veier når enhetene har nett:
   - Mobilen synkroniserer når appen åpnes, når den kommer fram igjen, når nettet kommer tilbake, og 8 s etter en endring.
   - PC-en synkroniserer når vinduet får fokus, hvert minutt, og 10 s etter en endring.
   - Du kan også trykke **⇅ Synkroniser nå**.
   - Planer som synkroniseres, er merket **⇅ mobil** i planlista.

**Fletting** (`js/plan-synk.js`):
- Det sist endrede eksemplaret er grunnlaget.
- Registreringer, tiltak, sporlogger, oppdrag og droneoppdrag fra begge sider tas med. For samme id vinner den nyeste versjonen, for eksempel et tiltak som er satt som utført i felt.
- Slettede tiltak og registreringer huskes (`plan.slettet`), så de ikke kommer tilbake fra den andre enheten.
- Om en plan er endret siden forrige synkronisering, avgjøres av et fingeravtrykk av innholdet, ikke av klokkeslett.

**Serveren** (`plan-relay.js`, API `/api/plan…`):
- Den er et mellomlager. Planen ligger alltid på enhetene.
- Planen sendes gzip-komprimert over HTTPS (typisk 0,1–0,5 MB) og får en hemmelig synk-id.
- En ny versjon må bygge på den siste. Ellers svarer serveren 409, og enheten fletter.
- Planer slettes etter 90 dager uten bruk. Med `PLAN_FIL` lagres de også på disk.
- Er serveren startet på nytt og har glemt planen, laster enhetene den opp på nytt med samme id. Den siste fletter i stedet for å overskrive.

**Raskere henting av eiendommer:**
- Planen er klar og kan åpnes etter ca. 10 s.
- Datagrunnlaget hentes samtidig i bakgrunnen og legges inn i planen når det kommer, også om planen er åpnet i mellomtiden. Det gjelder miljødata fra 8 kilder, NVDB-veier, traktorveier og stier fra FKB, og tømmerpriser fra SSB.
- Før tok hele hentingen ca. 2,5 minutter for Nannestad 29/2. Nå tar den ca. 30 s.
- SSB får ett nytt forsøk hvis første kall feiler.

## SkogIQ Felt – mobilversjon som fungerer offline (`felt.html`)

En egen mobilversjon der kartet fyller skjermen og bare det du trenger i skogen er med (`felt.html`, `felt.css`, `js/felt-app.js`). Den bruker de samme planene som fullversjonen (IndexedDB i nettleseren). Endringer synkroniseres mellom faner med `BroadcastChannel`.

- **Kart:** bestandene er farget etter hogstklasse med bestandsnummer, og eiendomsgrensen vises. Du kan bytte mellom gråtone, topografisk kart og flyfoto, og zoome til hele eiendommen.
- **GPS:** viser posisjonen med nøyaktighet og følger deg. Stripen øverst viser hvilket bestand du står i. Trykk på den for bestandskortet.
- **Bestandskort:** treslag, bonitet, hogstklasse, areal, alder, volum, treantall, høyde og planlagte tiltak. Tiltak krysses av som utført med dagens dato. Ved sluttavvirkning og planting tilbys oppdatering av bestandet, som i fullversjonen.
- **Registrering:** kategori, beskrivelse og bilde fra kameraet. Posisjonen tas fra GPS, eller fra et sikte midt i kartet. Registreringene vises i kartet og i fullversjonen.
- **Lukke panelene:** du kan lukke et panel på flere måter:
  - med krysset, som er 44 px og reagerer direkte på berøring, også rett etter rulling på iPhone
  - ved å sveipe ned fra toppen, eller fra innholdet når det er rullet helt opp
  - med et trykk i kartet utenfor panelet (ikke midt i et skjema)
  - med tilbakeknappen eller tilbakesveip, som lukker panelet i stedet for å forlate appen
  - med Esc
  Meldinger kan trykkes vekk.
- **Oppdrag** (`js/oppdrag-felt.js`, samme regler og data som fullversjonen i `js/oppdrag.js`): egen fane i bunnmenyen.
  - **Liste:** aktive oppdrag først, med status, antall bestand, areal, utfører og periode.
  - **Oppdragskort:**
    - status med ett trykk (Utkast → Bestilt → Pågår → Utført, eller Avbrutt)
    - utfører med knapper for å ringe (`tel:`) og sende e-post (`mailto:`), og periode
    - tiltakene, som krysses av som utført; når alle er utført, foreslås status Utført
    - oppdragsfeltene og PEFC-sjekklisten, som kan krysses av
    - «Vis i kart», og bestandene i oppdraget utheves i oransje
  - **Nytt oppdrag eller legg til:** velg type. Deretter fyller kart, tegning og liste samme utvalg (se «Velge tiltak til oppdrag» under Oppdrag).
  - **Endre:** fjern tiltak, rediger utfører, periode og merknad, og slett oppdraget. Tiltakene beholdes.
  - **Fra tiltakskortet:** «+ Legg i oppdrag» legger tiltaket i et aktivt oppdrag av samme type eller i et nytt. Merket «Oppdrag O-…» åpner oppdraget.
- **Tiltak:** liste over tiltak i år og neste år, senere tiltak og nylig utførte.
- **Offline:**
  - Service workeren lagrer appen, også Leaflet og bibliotekene, slik at begge versjonene åpner uten nett.
  - «Last ned kart for offline» lagrer Kartverkets topografiske kart for eiendommen (zoom 10–17). Flyfoto krever nett.
  - Registreringer og utførte tiltak lagres på telefonen uten nett. En prikk øverst viser nettstatus.
- **PWA:** egen manifestfil (`felt.webmanifest`) med PNG-ikoner og maskerbart ikon. Den kan installeres som «SkogIQ Felt», og har knapp for installering (Android/Chrome) eller veiledning for iPhone (Del → Legg til på Hjem-skjerm).
- **Sporlogg for utførte tiltak** (`js/sporlogg.js`, `js/sporlogg-ui.js`):
  - **Opptak:** trykk «Sporlogg», velg tiltak og arbeidsbredde, og gå over området mens tiltaket utføres. Standardbredden er for eksempel ungskogpleie 8 m, planting 5 m, markberedning 4 m og hogst med maskin 20 m.
  - **Under opptaket:** unøyaktige punkter, stillestående GPS-støy og urealistiske hopp filtreres bort. Skjermen holdes våken (Wake Lock). Opptaket kan pauses, og det lagres fortløpende, så det kan fortsettes etter omlasting.
  - **Ved Stopp:** sporet × bredde blir en dekningsflate (polygon-clipping i UTM 33), som klippes mot bestandene. Hvert bestand får areal og andel, og tre mulige forslag:
    - et planlagt tiltak av samme type (±3 år) markeres utført
    - et utført tiltak av samme type samme år slås sammen (flatene slås sammen, overlapp telles ikke dobbelt)
    - ellers lages et nytt utført tiltak
  - **Justering:** tiltak, bredde og dato kan endres før lagring. Under 0,1 daa i et bestand er ikke valgt. Over 50 % kan registreres som hele bestandet.
  - **Lagring:** tiltaket får `arealDaa`, `dekning` (GeoJSON) og `sporIder`. Sporet lagres i `plan.sporlogger`. Fullversjonen bruker arealet i økonomi og tiltakslister, og dekningen vises i feltkartet.
  - **Glemte du å starte sporloggen?** Velg «Tegn spor» eller «Tegn område» i Sporlogg:
    - Med «Tegn spor» trykker du punkter i kartet langs der du gikk, og linjen får arbeidsbredden.
    - Med «Tegn område» trykker du rundt flaten som ble behandlet, og polygonet blir dekningen.
    - Angre fjerner siste punkt, og Avbryt forkaster tegningen.
    - Datoen kan settes tilbake i tid før lagring.
    - Videre går det som med et GPS-spor: planlagt → utført, sammenslåing og nytt tiltak. Sporet lagres med kilde «tegnet».
  - **GPX:** nettlesere kan stoppe GPS når skjermen låses. Spor fra en annen app eller klokke kan derfor leses inn som GPX og behandles likt. Sporet kan også lastes ned som GPX.
- **Fullversjonen:** den har lenke til mobilversjonen i Felt-fanen, i Planer på mobil og i kommandopaletten. Fullversjonens manifest har snarveien «Felt».
- **Start i mobilversjonen:** dette kan slås på under «Mer». `./?full` åpner alltid fullversjonen.
- **Test:** testene sjekker at alle moduler som importeres fra `app.js` og `felt-app.js` ligger i service workerens liste. Ellers ville offline-støtten bryte uten at noen merket det.

## Virtuell skog – gå rundt i skogen, også med VR-briller (beta, fullversjonen)

Åpne et bestand og trykk **🥽 Gå inn i skogen**. Du står da i bestandet og kan gå rundt i skogen rundt deg, inn i nabobestandene. Dataene ligger i `js/skog3d-data.js` og visningen i `js/skog3d.js`. Visningen bruker Three.js 0.187 og WebXR.

**Minikart (`js/skog3d-kart.js`)** viser hvor du står og hvilken vei du ser og går. Det ligger nede til høyre i
nettleseren og som en liten flate nede til venstre i synsfeltet i VR-brillene. Kartet viser:
- planens bestand, med bestandet du står i uthevet i oransje og bestandsnummer
- veier, traktorveier, stier, bekker og vann
- en blå pil og en blå synskjegle for blikkretningen
- en grønn strek for retningen du går, regnet ut fra de siste ca. 6 m
- et blått spor som viser hvor du har gått
- nordpil og målestokk

Under kartet står retningen i tekst, for eksempel «Ser Ø 90° · går NØ 45°».

**Bratthet i VR.** Helningen regnes fra terrengets høydenett, med ca. 12 m mellom punktene. Bakken farges etter klassene
over (gult, oransje, rødt og lilla), og minikartet viser de samme fargene. Infoboksen viser helningen der du står, for
eksempel «Helning 61 % (31°) – spesialdrift · bratt nok for snøskred». I VR-brillene kommer en tavle når du går inn i et
område som ikke kan drives med vanlige maskiner. Knappen **⛰ Bratthet** slår fargene av og på, med tegnforklaring.

**Styring av kartet:**
- **+ / −:** zoom (40, 80, 160 eller 320 m radius).
- **🧭:** bytter mellom nord opp og blikket opp.
- **Klikk på kartet:** gjør det mindre eller større.
- **I VR:** trykk på venstre stikke viser eller skjuler kartet, og trykk på høyre stikke zoomer.

**Trærne bygges av dataene i planen:**
- **Treslag og blanding:** grandominert skog er 85 % gran, 10 % lauv og 5 % furu. Furu og lauv har tilsvarende blandinger.
- **Høyde:** registrert høyde, middelhøyde eller høydekurven, med ±25 % variasjon mellom trærne.
- **Treantall:**
  - HK II: fra ungskogfeltene eller treantallsmodellen, med høyde bar og lauv hver for seg.
  - HK III–V: fra takst eller SR16. Mangler tallet, brukes standardtall som justeres mot volumet og tetthetsklasse b.
- **Tremodellene** ligger i `js/skog3d-traer.js`. Hver art har tre varianter med ulik form og fargevariasjon:
  - **Gran:** seks greinkranser i lag med ujevne, litt hengende kanter og spiss topp, i mørk blågrønn. Kronen går helt ned i ung skog og blir kortere med alderen og tettheten.
  - **Furu:** gråbrun stamme nederst og rødoransje øverst. Kronen er flat og klumpete, høyt oppe, med synlige greiner.
  - **Bjørk:** hvit stamme med svarte flekker og mørk, sprukket bark nederst. Kronen er luftig og lys gulgrønn, laget av mange klumper og tynne greiner.
- **Nivå av detaljer:** Trær nærmere enn 45 m (35 m i VR) får den detaljerte modellen, og trær lenger unna får enkle former. Trær bak tåkegrensen (sikten) tegnes ikke, siden de uansett har samme farge som himmelen. Fordelingen oppdateres når du har gått mer enn 6 m. Det er en åpning på 2–3 m rundt startpunktet, så du ikke starter inne i en krone.
- **Hogstflate (HK I):** livsløpstrær, eventuelt plantede småplanter og lauvoppslag.
- **Plassering:** Trærne står tilfeldig, men fast for hvert bestand, innenfor bestandsgrensen. Grensene vises som gule linjer på bakken.
- **Bakkevegetasjon etter vegetasjonstypen** (`js/skog3d-veg.js` og `js/skog3d-bunn.js`):
  - Bakkefargen følger bunnsjiktet: lys lav, brun lyng, grønn mose, gulgrønn torvmose, eng eller stein.
  - Feltsjiktet har egne modeller for lav, røsslyng, blåbær (med bær), tyttebær (med røde bær), mose, torvmose, gras, starr, urter med blomster, bregner, høgstauder, einer og stein. Tetthet (per m²) og høyde følger typen:
    - **Lav- og lyngfuruskog (6a):** reinlav, lyng, tyttebær, einer og stein.
    - **Blåbærskog (7b, 6b, 4b):** tett blåbærlyng og mose, litt tyttebær, bregner og gras.
    - **Småbregne- og storbregneskog, lågurtskog (7c, 6c, 4c, 5a):** gras, urter og bregner.
    - **Høgstaudeskog (5b, 4e, 4f, 3b, 8d):** høgstauder og store bregner.
    - **Kalkskog (6d, 4d):** urter og gras.
    - **Fuktskog, myr og sump (8a, 8b, 9a, 8c, 9c–9e):** torvmose, starr og lyng.
    - **Fjell og annen mark:** lavhei, rishei, grasmark og ur.
  - Mangler vegetasjonstypen, anslås den av treslag og bonitet, og HUD-en viser «(anslått)". Låg bonitet gir lyng- eller lavtype, middels gir blåbærtype og høy gir småbregnetype.
  - **Lys:** Hogstflater får mer gras og urter. Tett ungskog (over 600 trær/daa) har 45 % av feltsjiktet, og tett granskog har 60 %.
  - Plantene lages i ruter på 5 × 5 m innen 35 m fra deg (25 m i VR), med høyst 30 000 planter. Små planter vises bare innen 16 m, og rutene bygges på nytt når du har gått 6 m. Plantene er detaljerte bare innen 10 m. Lenger ut får de en enkel form med samme farger, og fra 16 m blir de gradvis glissere (ytterst står ca. 35 % igjen, litt større). Det holder modellen lett også på store eiendommer og i VR. Plantene står i flekker og er faste for hvert bestand.
- **Antall og terreng:** Det er høyst ca. 30 000 trær. Radiusen (opptil 250 m) krymper i tett ungskog. Terrenget hentes fra Kartverket (DTM1) med et punkt for omtrent hver 12. meter, høyst 41 × 41 punkter. Da kommer koller, søkk og bekkedaler fram. Uten nett blir det flatt.
- **Omgivelser** (`js/skog3d-omgivelser.js` for data og `js/skog3d-objekter.js` for 3D). Alt hentes direkte fra åpne tjenester, samtidig med terrenget. Hver kilde kan feile eller bruke for lang tid (over 25 s) uten at resten stopper:

  | Hva | Kilde | Slik ser det ut |
  |---|---|---|
  | Veier | Planens veiregister og NVDB vegnett (Statens vegvesen), også private veier og skogsbilveier | Asfalt med kantlinjer (E-, R-, F- og K-vei), grusvei med grøftekant, og traktorvei med to hjulspor. Bredden følger vegkategori og -klasse. |
  | Stier | Kartverkets turrutebase (Fotrute, AnnenRute) | Brun sti på 0,7 m. Ruter som følger traktorvei, vises som traktorvei. |
  | Bekker og elver | NVE Elvenett (ELVIS) | Blank vannstripe på 1,4 m (elver med navn 4 m) med mørk kant |
  | Innsjøer | NVE Innsjødatabasen, ellers AR5 vann | Flat, blank vannflate i strandhøyden |
  | Bygninger | Matrikkelen bygningspunkt (Kartverket) | Mål og farge etter bygningstype: bolig, fritidsbolig, koie, garasje/uthus, låve/fjøs, naust, veksthus, industri og næring. Saltak, grunnmur, vinduer med karm og dør, og port på låver. Bygningene vris etter nærmeste vei, og du kan ikke gå gjennom veggene. |
  | Markslag | NIBIO AR5 for hele området, også utenfor eiendommen | Jordbruk blir eng og beite, bebygd blir plen, åpen fastmark blir lyng og ris, og samferdsel blir grus. |
  | Skog utenfor planen | AR5 produktiv skog, impediment og myr | Generelle trær etter AR5-treslag og -bonitet. Impediment og myr får glissen, lav furu. Infoboksen sier at trærne er et anslag. |
  | Eiendomsgrense | Planens eiendomsgrense | Rød stripe på bakken, og grensemerker (rødmalt stake med steinrøys) i knekkpunktene, høyst ett per 10 m |

  - **Trær og planter** står ikke på veier, stier, i vann eller ved bygninger.
  - **Infoboksen** viser hva du står på: bestand, markslag fra AR5, eller skog utenfor planen. Den viser også veinavn når du står på en vei, og om du er ved vann eller en bygning.
  - **Demoeiendommen** har nå en eiendomsgrense. Den ligger på et ekte sted i Løten, så veier, bygninger og markslag rundt er ekte.

**Ungskogpleie og framtidsskog (HK II):** Når du står i et bestand i hogstklasse II, kommer valget **🌲 Ungskogpleie** fram: **I dag**, **✂️ Merket: hva fjernes**, **Etter pleie**, **Hogstmoden med ungskogpleie** eller **Hogstmoden uten pleie**. Bytt med F på tastaturet, eller med A (neste) og B (i dag) på høyre kontroller i VR. I VR vises valget på en tavle foran deg.
  - **Arbeidsinstruks i skogen** (`ungskogpleieVisning` i `js/skog3d-data.js`), etter instruksen «friske og vitale bartrær – rett treslag, rett tetthet og god kvalitet»:
    - **Merket:** ungskogen før tiltaket, med kratt og oppslag. Grønne trær er framtidstrær som beholdes, røde fjernes (lauv og kratt som konkurrerer med bartrærne, og overtallige bartrær), og gule er ROS-trær (rogn, osp og selje, 3 per daa) som beholdes.
    - **Etter pleie:** målet for treslag og bonitet står igjen (f.eks. 150–180 trær/daa) med jevn avstand. ROS-trærne står igjen, og det står stubber etter det som er fjernet. Er det for få bartrær, beholdes de beste lauvtrærne for å nå målet.
    - **Infoboksen:** før og etter (treantall, treslag og høyde), avstand mellom trærne, hva som er fjernet og beholdt, areal, planlagt år (fra tiltaket i planen), kostnad per daa og for hele bestandet, og prinsippene for utførelsen.
- **Tallene** (hogstår, volum, pris og nåverdi per daa) kommer fra samme modell som effektvisningen i bestandet (`effektUngskogpleie`).
- **Infoboksen** viser begge alternativene og forskjellen i nåverdi, per daa og for hele bestandet.
- **Med pleie:** hogst etter omløpstiden. Ca. 38 % av måltettheten står igjen ved hogst (50–110 trær/daa), med ca. 10 % lauv. Trærne er 25 % grovere enn normalt og har lange, brede kroner. Bakken får mer lys.
- **Uten pleie:** hogst 5–8 år senere. Det står 130–260 trær/daa, og lauvandelen følger treantallsmodellen (40–70 % bar). Trærne er tynne, med korte og smale kroner, og 8 % lavere høyde. I tillegg kommer et undertrykt sjikt, og bakken får mindre lys.
- **Høyden** ved hogst tas fra høydekurven (bonitet og alder). Bare det valgte bestandet endres. Resten av skogen er som i dag.

**Vær i skogen (🌦 Vær):** Velg værtype og tid på døgnet. Du kan bytte med V på tastaturet, eller med X (neste vær) og Y (tid på døgnet) på venstre kontroller i VR. I brillene vises valget på tavla.
- **Dagens vær:**
  - Varselet hentes fra MET Locationforecast (det samme som yr) for stedet: temperatur, skydekke, regn, sludd, snø, torden, tåke og vind. Nærmeste time til valgt tid brukes.
  - Snødybden hentes fra seNorge (NVE) gjennom serverens mellomledd `/api/nve`.
  - Uten nett vises overskyet vær.
- **Faste værtyper:** sol, overskyet, regn, snøvær (45 cm snø), tåke og tordenbyger.
- **Tid:** nå, midt på dagen, kveld (når sola står 3° over horisonten) eller natt. Solens høyde og retning regnes ut for stedet og tidspunktet.
- **Slik ser det ut** (`js/skog3d-vaer.js` for data og `js/skog3d-vaerlag.js` for effekter):
  - **Himmel og lys:** Fargen følger skydekke, tid på døgnet (med kvelds- og morgenrødt) og natt. Sola står riktig og er svakere når det er skyet. Lyset dempes fra dagslys ned mot månelys.
  - **Sikt:** Tåke og dis begrenser sikten, fra over 200 m i klarvær ned til 35 m i tett tåke. Regn og snø gir kortere sikt.
  - **Nedbør:** Regn og sludd faller som striper, og snø som fnugg som daler og driver med vinden. Nedbøren følger deg i en boks på 34 × 34 m.
  - **Torden:** Lynglimt med 6–20 sekunders mellomrom, og torden etter.
  - **Snø på bakken:** Bakken blir hvit etter snødybden. Planter forsvinner under snøen: mose og lav ved 10 cm, lyng og bær ved 25 cm, gras, urter og bregner ved 45 cm.
  - **Lyd:** Regn og vind (med vindkast) lages med støy i Web Audio, uten lydfiler. Lyden slås på første gang du velger vær og kan slås av.

**Styring:**
- **PC:** Klikk i bildet og se rundt med musa. Gå med W A S D eller piltastene, og hold Shift for å løpe.
- **Mobil og nettbrett:** Venstre halvdel av skjermen går, og høyre halvdel ser rundt.
- **VR:** Trykk **🥽 VR**. Knappen vises når nettleseren og brillene støtter WebXR, for eksempel Meta Quest-nettleseren. Venstre stikke går, med knapp for å løpe, og høyre stikke snur 30°.
- Øverst til venstre vises dataene for bestandet du står i: treslag, bonitet, hogstklasse med tetthet, alder, høyde, treantall og volum, og vegetasjonstypen.

Dette er en tolkning av dataene, ikke en skanning. Enkelttrær fra laserdata kan legges inn senere.

### 🧑‍🌾 SkogIQ-lederen i den virtuelle skogen (`js/skog3d-leder.js`, `js/leder-svar.js`)

Trykk **«🧑‍🌾 Spør lederen»** i den virtuelle skogen, eller **høyre grep** i VR. Da kommer en skogbruksleder fram foran deg, i refleksvest og med SkogIQ-hjelm. Lederen ser på deg og nikker mens den snakker, og svarer på spørsmål om stedet du står.

- **Spørsmål:** du kan velge mellom sju forslag:
  - Hva står jeg i?
  - Når kan dette hogges?
  - Tynning eller ungskogpleie?
  - Hva er tømmeret verdt?
  - Planlagte tiltak
  - Miljøhensyn
  - Kan jeg kjøre med maskin?

  Du kan også skrive et spørsmål selv. I VR velger du forslag med høyre stikke opp/ned og spør med høyre avtrekker.
- **Svar fra planens data:** svarene regnes ut i nettleseren fra bestandet du står i, med hogstalder, skjøtselsbehov (`js/skjotsel.js`), rotnetto, tiltak, kantsone og miljøfigur, helning og markfuktighet. Det virker uten nett.
- **Med AI-nøkkel** (samme som «Spør AI»): frie spørsmål besvares av Claude (Opus 5.5, lav effort for raske svar, med fallback ved avvisning).
  - Grunnlaget er planens data og stedet du står. Planen sendes bare med i første spørsmål og bufres.
  - Svarene er korte og muntlige, høyst tre setninger, og strømmes ut mens de skrives.
- **Visning:** svaret står på en tavle ved siden av lederen, så det kan leses i brillene, og i panelet på skjermen. Det leses opp med en norsk stemme som kjører på enheten (`localService`). Nettbaserte stemmer brukes ikke, fordi de sender teksten ut.
- **Snakk med lederen (🎙):** trykk 🎙 i panelet, eller hold inne venstre grep i VR, og still spørsmålet med stemmen. Talegjenkjenningen er nettleserens egen (Google i Chrome/Edge/Android, Apple i Safari, Meta i Quest-nettleseren), og lyden sendes dit. Første gang må brukeren si ja i en dialog som forklarer dette (lagres i `skogiq-tale-ok`). I VR ber lederen deg ta av brillene og trykke 🎙 én gang først. SkogIQ.ai lagrer verken lyd eller tekst. Behandlingen `tale` står i personvernerklæringen (versjon 1.13). Språket følger appen (norsk eller engelsk). Nettlesere uten talegjenkjenning (f.eks. Firefox) viser ikke 🎙.

## 🏺 Kulturminner i terrenget (beta, frittstående: `kulturminner-terreng/`)

Et frittstående betaverktøy som lager **markoverflatekart** (skyggerelieff og lokalt relieff) fra laserdata (DTM 1 m fra
Kartverket) og peker ut **mulige kulturminner**: gravhauger, rydningsrøyser, kullgroper, fangstgroper og hulveier. Treffene
sammenlignes med registrerte kulturminner i Askeladden (Riksantikvaren). Åpnes fra sidemenyen (🏺 Kulturminner, BETA) og
fra kortet i «Planer». Siden ligger bak innloggingen som resten av SkogIQ.

- **Beta med humor:** banner («fortsatt litt jord på støvlene»), testoppdrag og «💬 Si fra», som åpner den vanlige
  tilbakemeldingen i SkogIQ med fanen «Kulturminner i terrenget (beta)» (`kulturminner-terreng/js/beta.js`). Banneret kan
  lukkes (huskes i nettleseren).
- **Lettere å finne fram (2.84):** verktøylinje i kartet (⛰️ Terreng / 🗺️ Kart / 📷 Flyfoto, ⌖ Min posisjon, ▢ Til ruta),
  «❓ Slik leser du kartet» (fargene, sirklene, sikkerheten, typiske lurendreiere og hva du gjør ved funn), hint som sier hva
  du gjør nå, ◀ ▶ for å bla gjennom treffene (sterkeste først, også med piltastene), etikett på analyseområdet,
  «👢 I felt»-tips i hvert treff og tegnforklaring som kan felles sammen. På mobil er popupen kompakt og rullbar.
- **Frittstående foreløpig:** verktøyet er en kopi av `../kulturminner-terreng/` (GitHub Pages) med beta-preg. Det skal etter
  hvert smelte sammen med SkogIQ: eiendommen, skogbruksplanen og hogstplanleggingen.
- **Personvern:** alt hentes og beregnes i nettleseren, direkte fra Kartverket (Geonorge) og Riksantikvaren. Ingen ny
  tredjepart og ingen lagring (erklæring 1.34).
- **Lov:** kulturminner eldre enn 1537 og samiske eldre enn 100 år er automatisk fredet. Treffene er en leteliste for
  feltkontroll, ikke en fasit.

## AR i felt – grenser, stier, miljø og kulturminner i terrenget (beta, SkogIQ Felt)

Trykk AR-knappen i kartet (eller **Mer → 🥽 Start AR**). Det du trenger å se, legges over kamerabildet eller over virkeligheten i AR-briller. Koden ligger i `js/felt-ar.js` (visning) og `js/ar-data.js` (data, kan testes i Node).

**Dette vises:**

| Lag | Innhold | Slik ser det ut |
|---|---|---|
| Bestand | Bestandsgrenser og eiendomsgrense | Gult gjerde (1,1 m) med stolper og skilt med bestandsnummer, treslag/bonitet, hogstklasse og areal. Eiendomsgrensen er rød (1,8 m). |
| Stier og veier | Planens veiregister og Kartverkets turrutebase (merkede stier og traktorveier) | Stripe på bakken: grå skogsbilvei, brun traktorvei, oransje sti. Planlagte veier vises ikke. |
| Miljø | Planens miljødata (PEFC-fanen), og miljødata hentet for området rundt deg når du har nett: nøkkelbiotoper, naturtyper, verneområder, artsområder og friluftsområder | Lavt gjerde i farge etter type, med skilt |
| Kulturminner | Sikringssoner fra Riksantikvaren. De hentes først, så de kommer raskt. | Lilla gjerde rundt sikringssonen og en høy stang med skilt («ikke kjør over») |
| Registreringer | Feltregistreringer med posisjon | Blått skilt med kategori og tekst |

**Mens du går:**
- **Infoboksen** øverst viser bestandet du står i, GPS-nøyaktigheten og miljøflatene du er inne i. Den viser også de nærmeste skiltene med avstand, kompassretning og en pil i forhold til der du ser.
- **Varsel:** Rødt varsel når du står i sikringssonen til et kulturminne. Oransje varsel innen 15 m fra sonen og i nøkkelbiotoper, verneområder og artsområder.
- **Lagene** kan slås av og på hver for seg. Kompasskursen vises nederst.
- **Høyden** på grenser og skilt følger terrenget (Kartverkets høydedata) når du har nett. Uten nett regnes bakken som flat.

**Posisjon og retning:**
- **Telefon og nettbrett (iPhone og Android):**
  - Kamerabildet vises bak. Retningen kommer fra kompass og gyro, med misvisning på 4° øst, og posisjonen fra GPS med utjevning.
  - iPhone spør om tilgang til bevegelse og retning når du trykker på knappen.
  - Bommer grensene litt i retning (kompasset påvirkes av metall og magnetfelt), dreier du dem med ◀ ▶. Hvor mye du har justert, vises.
- **Briller (🥽 Briller):**
  - WebXR «immersive-ar» i Meta Quest 3/3S med gjennomsyn, og på Android-telefoner med ARCore.
  - Brillene sporer bevegelsen selv. Ved start legges kartet der GPS-en sier du er, og dreies etter kompasset.
  - GPS-målinger med nøyaktighet bedre enn 15 m drar grensene sakte på plass over tid.
  - Har brillene ikke GPS og kompass (Quest), brukes midten av kartet som startpunkt. Høyre stikke dreier grensene, og venstre stikke flytter dem til de stemmer med terrenget.
- **Uten nett:** Plandataene og 3D-biblioteket ligger i bufferen etter første bruk. Miljødata hentet for området utenfor planen, terreng og turruter krever nett.
- **Nøyaktighet:** GPS i skog er ofte ±3–10 m, og grensene kan derfor ligge noen meter feil. AR er et hjelpemiddel og erstatter ikke oppmåling av eiendomsgrenser.

## Droneoppdrag – ortofoto med DJI Enterprise (beta, SkogIQ Felt)

Feltappen lager flyruter for ortofoto som åpnes i **DJI Pilot 2**. Logikken ligger i `js/drone.js` og skjermbildene i `js/drone-felt.js`.

1. **Område:** Velg «Mer → ✈ Droneoppdrag → Tegn nytt område», eller «✈ Droneoppdrag» på bestandskortet. Området klippes mot eiendommen og kan endres senere.
2. **Plan:** Velg drone, flyhøyde (40–120 m) og overlapp. Standard er 80/80, fordi tretopper er vanskelige å sette sammen i ortofoto. Velg også flyretning; automatisk gir færrest vendinger. Appen beregner:
   - **Flylinjer:** parallelle linjer fram og tilbake over området, med en halv bildelengde ekstra i hver ende.
   - **Avstander:** linjeavstand fra sideoverlappen og bildeavstand fra overlappen fram.
   - **Fart:** høyst 12 m/s og minst 1–2 s mellom bildene.
   - **Resultat:** GSD (cm/px), antall bilder, km, flytid og batterier.
   - **Kartet:** viser linjene og startpunktet.
3. **Terrengsjekk:** Appen henter høyder fra Kartverket (DTM1, `ws.geonorge.no/hoydedata`) i hjørnene og et rutenett. Ruten flyr med fast høyde over startpunktet, så appen advarer når terrenget stiger så mye at dronen kommer nær tretoppene. Råd: start fra et høyt punkt, eller bruk terrengfølging i DJI Pilot 2.
4. **Start:** Kryss av i sjekklisten for regelverket i Norge: operatørregistrering, kompetansebevis A1/A3 og A2, luftrom (Ninox/Avinor), verneområder, maks 120 m, synsvidde, varsling av grunneier, vær og batteri. Last deretter ned ruten:
   - **KMZ i DJI WPML-format:** `wpmz/template.kml` med en kartleggingsmal (`mapping2d`, med polygon, overlapp, høyde, retning, gimbal −90° og høydeoptimalisering) og `wpmz/waylines.wpml` med veipunkter og fotografering med fast avstand (`multipleDistance` og `takePhoto`).
   - **KML:** bare området, for andre programmer.
   - **Del:** «Del …» bruker telefonens delingsmeny.
5. **I DJI Pilot 2:** Velg **Ruter → Importer rute**, kontroller ruten og trykk **Start**. Enklest er å åpne SkogIQ Felt i nettleseren på fjernkontrollen (RC Plus / RC Pro Enterprise). Du kan også overføre filen med USB, minnekort eller FlightHub 2.
6. Til slutt merker du oppdraget som flydd. Ortofotoet lages i DJI Terra, Pix4D, Metashape eller WebODM. Opplasting til SkogIQ kommer senere.

**Send til kontrolleren (uten kabel):**
- **Koble til én gang:** Åpne **/k** (`kontroller.html`) i nettleseren på DJI-fjernkontrolleren (RC Plus / RC Pro Enterprise, Android). Siden viser en kode på 6 tegn. Skriv koden inn i SkogIQ Felt på telefonen under «Start oppdraget → Send til kontrolleren». Kontrolleren husker koblingen, så neste gang trykker du bare **📡 Send til kontrolleren**.
- **Mottak:** Kontrollersiden henter nye oppdrag hvert 5. sekund og viser areal, høyde, GSD, flytid, batterier og bilder. Trykk **⬇ Last ned rute**. Deretter velger du i DJI Pilot 2 **Ruter → Importer rute → Nedlastinger**.
- **Status tilbake:** «Importert» og «Flydd» på kontrolleren vises på telefonen, og «Flydd» merker oppdraget i SkogIQ.
- **Teknisk:** Serveren (`kontroller-relay.js`) er et mellomlager for overføring:
  - Kontrolleren identifiseres med en hemmelig id på 128 bit. Koden gjelder i 15 minutter og kan brukes én gang.
  - En rute kan være opptil 3 MB, og hver kontroller kan ha 30 oppdrag. Oppdrag slettes etter 14 dager.
  - Data ligger i minnet, eller i fil når `KONTROLLER_FIL` er satt. Starter serveren på nytt uten fil, må kontrolleren kobles til på nytt.
  - API: `POST /api/kontroller`, `POST /api/kobling`, `GET|POST /api/kontroller/{id}/oppdrag`, `GET …/{oid}.kmz`, `POST …/{oid}/status`, `DELETE …/{oid}`. CORS er åpnet for Railway-domenet, GitHub Pages og localhost.
- **Planlagt app på kontrolleren:** En egen Android-app med DJI Mobile SDK v5 kan laste ruten rett inn i dronen og starte med ett trykk. Det krever en app-nøkkel fra DJI-utviklerkontoen og må testes på drone. Appen kan bruke det samme API-et.

**Støttede droner** (kodene fra WPML): Mavic 3 Enterprise, Multispectral og Thermal, Matrice 3D, M30 og M350 RTK med H20. Kameraparametrene (sensor, oppløsning, brennvidde) ligger i `DRONER`. Zenmuse P1/L2 og Matrice 4E mangler i WPML-dokumentasjonen og er ikke med ennå.

**Beta:** Ruten er laget etter DJIs offentlige WPML-spesifikasjon, men er ikke testet på alle droner og fastvareversjoner. DJI Pilot 2 kan regenerere linjene fra malen. Kontroller alltid ruten i Pilot 2 før du flyr.

## 🚛 Tømmertransport til terminal (Veier, `js/transport.js`, `js/transport-ui.js`)
Brukeren legger inn velteplass eller hentested i kartet, eller velger en velteplass fra veiregisteret. SkogIQ beregner kjøreruten for tømmerbilen til terminalen og kontrollerer hele ruten mot åpne data, slik at ingen kjører der de ikke har lov.
- **Kjørerute:** [Valhalla](https://valhalla1.openstreetmap.de) med lastebilprofil (lengde, vekt, høyde, bredde 2,55 m), OpenStreetMap og norske kjøreinstruksjoner. Sendes fra nettleseren, med bare koordinatene til velteplass og terminal (FOSSGIS e.V., EU).
- **Bruksklasse for tømmertransport** (NVDB vegobjekttype 900): tillatt totalvekt (for eksempel BkT8 – 60 tonn, Bk10 – 50 tonn) og maks vogntoglengde (12,4 / 15 / 19,5 / 22 / 24 m).
  - Vinterbruksklasse og telerestriksjoner (aksellast) gjelder når dagens dato er innenfor perioden.
  - «Spesiell begrensning» bruker de egne feltene for totalvekt og lengde.
- **Høydebegrensning** (591) og **trafikkreguleringer** (856): «Forbudt for lastebil og trekkbil», «Forbudt for motortrafikk», «kun tillatt for varetransport/kjøring til eiendommer» (usikker), med filter hos NVDB.
- **Skogsbilveiene i planen** (landbruksveiklasse): klasse 4 bare uten henger, klasse 5 bare vinter, klasse 3 bare sommer, og klasse 7–8 er traktorvei. Andre private veier vises som «ukjent».
- **Matching:** punkter hver 25. m langs ruten mot nærmeste NVDB-veglenke innenfor 14 m som går i samme retning, slik at kryssende veier, bruer og undergang ikke telles.
  - Høydehindre teller bare på samme vegnummer.
  - Korte treff på ramper (KD/SD) og kryssende veier med annet vegnummer filtreres bort.
  - NVDB hentes i UTM33 med 2 m geometritoleranse, per rute på ca. 2,2 × 2,2 km, og ruter som er hentet, gjenbrukes.
- **Anbefaling:** hele ruten er tillatt; eller kjør uten henger fra velteplassen til hengerplassen (H) der begrensningen slutter; eller kjør uten henger hele veien; eller omkjøring (Valhalla med `exclude_polygons` rundt strekningene som ikke er tillatt, opptil 3 forsøk).
- **Antall lass:** anslått fra volumet (m³ per lass for hvert kjøretøy) med kjøring tur–retur.
- **Kart:** ruten er farget etter status (grønn, gul, grå, rød), med markører for velteplass, terminal, hengerplass og hindre. Omkjøringen vises blå stiplet.
- **Terminal:** Lierstranda tømmerterminal (Drammen havn, innkjøringen ved Terminalen, 3414 Lierstranda) er standard. Den avvikles etter planen innen utgangen av 2027, og appen sier fra om det. Det står også i den ukentlige kildesjekken (for hånd). Leveringsplassen kan også velges fritt i kartet.
- **Juridisk:** veglistene gjelder, og NVDB er databasen bak dem. Appen viser lenke til veglistene.
- **Personvern:** erklæring 1.17 med FOSSGIS (Valhalla) som ny tredjepart, og alle må godta vilkårene på nytt.

## 📲 SkogIQ Entreprenør – feltløsning for entreprenører (`entreprenor.html`, `js/entreprenor-app.js`, `js/feltoppdrag.js`, `feltoppdrag.js`)
Skogeieren tildeler oppdraget, lager det og gjør miljøsjekken på web. Entreprenøren gjennomfører det i en egen feltløsning på mobilen, uten PDF-skjema. Støtter hogst, tynning og lukket hogst, og skogkultur (planting, suppleringsplanting, markberedning, ungskogpleie og gjødsling).

**Skogeier (web, Oppdrag › Utfører, `js/feltoppdrag-ui.js`):**
- Velg en entreprenør du er koblet til i Nettverk, og send oppdraget.
  - Entreprenøren får oppdraget og hele planen, og en beskjed i chatten.
  - Appen varsler hvis miljøsjekken (sjekklisten) ikke er fullført.
- Følg status, framdrift, avvik og miljøsjekk. Du kan sende en oppdatert plan eller trekke oppdraget tilbake.
- Ferdigmeldte oppdrag vises med tabell per bestand, avvik med bilder og posisjon, merknad og signatur.
  - «Ta inn rapporten i planen og godkjenn»: tiltakene blir utført med dato, areal og mengde (`brukRapport`), og `utfortRapport` lagres.
  - «Åpne igjen» sender oppdraget tilbake til entreprenøren.

**Entreprenør (SkogIQ Entreprenør, `entreprenor.html`):**
- **Oppdrag:** liste over oppdrag fra skogeiere. Kartet viser hele planen, og bestandene i oppdraget er farget etter framdrift. Kartet viser også miljøfigurer og nøkkelbiotoper, kantsone, driftsveg og velteplasser, GPS og tre kartlag.
- **Framdrift:** status per bestand (ikke startet, pågår, ferdig) med datoer, utført areal og mengde (m³, planter, kg, trær per daa) og merknad.
- **Miljø:** oppdragstypens sjekkliste (PEFC) med skogeierens svar fra web og entreprenørens svar i felt: OK, avvik med merknad eller ikke aktuelt.
- **Avvik:** type, beskrivelse, bestand, tidspunkt og posisjon (GPS eller trykk i kartet), og opptil 6 bilder som skaleres ned på telefonen. Avvikene vises som merker i kartet.
- **Ferdig:** sammendrag, det som mangler, timer, merknad, navn og signatur med fingeren, så ferdigmelding.
- **Offline:** alt lagres i IndexedDB og sendes når det er nett. «Last ned kart for offline» lagrer kartflisene for oppdraget. Ved konflikt mot en annen enhet vinner telefonen.

**Server (`feltoppdrag.js`, `/api/feltoppdrag`):**
- Bare de to partene har tilgang, og kobling i Nettverk kreves når oppdraget sendes.
- Rapporten skrives med versjon (409 ved utdatert versjon), og bare kjente felt og bilder lagres (`rensRapport`). Bildene må være data-URL-er som JPEG, PNG eller WebP.
- Beskjeder går i chatten når oppdraget er sendt, oppdatert, ferdigmeldt, trukket eller åpnet igjen.
- Oppdragene slettes med kontoen til begge parter og senest ett år etter at de er avsluttet. De er med i «Last ned mine data».

**Personvern:** erklæring 1.16 med ny behandling `feltoppdrag`. Hele planen deles med en valgt entreprenør, så endringen er vesentlig, og alle må godta vilkårene på nytt. DPIA-en har fått R18.

## 🗺️ Ryddig kart: «Her ligger», tegnforklaring og meldinger
- **«Her ligger»** (`hvaErHer` i `js/app.js`): ett klikk eller trykk i kartet gir én samlet boks.
  - **Med en gang:** tiltak (fra tiltaksflatene), bestandet med treslag, bonitet, hogstklasse, alder, volum og areal, og uproduktiv mark.
  - **Når de er hentet:** naturtyper, arter, kulturminner og arealplan. Tomme kilder vises ikke.
  - Bestandet markeres i kartet og i Bestand-fanen, men panelet bytter ikke fane av seg selv. «Åpne bestandet» gjør det.
  - Uproduktiv mark har ikke lenger et verktøytips som følger musen.
  - **Alle objekter fra planen** (`js/kartinfo.js`, `objekterIPunkt`): under bestandet kommer «Også her (n)», eller «Her ligger (n)» utenfor bestand. Lista tar med:
    - nøkkelbiotoper, BVO, naturtyper, arter, kulturminner, vann og vern fra PEFC-registeret
    - veier, stier og veipunkter
    - registreringer
    - skifter
  - Flater treffes når du klikker inni dem. Linjer og punkter treffes innenfor om lag 14 skjermpiksler, så de er lette å treffe på alle zoomnivåer.
  - Trykk på en rad for detaljer (kilde, status, faktaark). Knappene «Åpne i PEFC», «Åpne i Veier» og «Åpne skifteplanen» går rett til riktig fane, og en tegnet sti kan slettes herfra.
  - Bestandet får merket 🚫 / ⚠ / 🌿 når en nøkkelbiotop ligger i eller inntil det. Et klikk på «MiS»-merket gir også «Her ligger».
  - Veier og stier kan klikkes utenfor Veier-fanen; da kommer de i «Her ligger» i stedet for å åpne veiredigeringen.
  - **SkogIQ Felt:** et trykk der det ligger tiltak eller andre objekter gir arket «Her ligger» med nøkkelbiotopvarsel, bestandet og «Også her». Er det bare bestandet der, åpnes det direkte. Veier og stier fra planen vises nå også i Felt-kartet.
  - **SkogIQ Entreprenør:** et trykk i kartet, også på bestand utenfor oppdraget, gir «Her ligger» med det samme varselet og lista. Veier og stier fra planen vises i kartet.
- **Tegnforklaringen** er lukket som standard og viser antall deler. Valget huskes (`skogiq-tegnforklaring`). Seksjonene er skilt med linjer, og lista får rullefelt når den er lang. På mobil viker den lukkede tegnforklaringen mens en infoboks er åpen.
- **Meldinger** vises én om gangen.
  - Varigheten følger lengden (3,5–9 s), og et trykk lukker meldingen.
  - Lange meldinger får avrundede hjørner i stedet for pilleform. På mobil går de over hele bredden over menyen.
- **Velkomsten** ligger som et lite kort nede til høyre i kartet på PC, og kompakt under søket på mobil.
  - Den venter til andre dialoger er lukket.
  - Den lukkes når kartet tas i bruk eller en plan åpnes, ellers etter 25 s.
- **Mobil:** verktøylinjen over kartet er én rad som kan rulles sidelengs, og zoomknappene er skjult (knip for å zoome). Da ligger ingen knapper oppå hverandre.

## Flere eiendommer i kartet (fanen «Planer»)

Andre skogbruksplaner kan vises i kartet sammen med planen som er åpen (`js/flere-eiendommer.js`).

- Kryss av «I kartet» for hver plan under «Mine skogbruksplaner», eller bruk «Vis alle», «Skjul andre» og «Zoom til alle». Valget huskes i nettleseren.
- Hver eiendom får egen farge på den stiplede grensen og en navnelapp. Bestandene er farget etter hogstklasse og ligger under den åpne planen. Den åpne planen har fortsatt rød stiplet grense.
- Klikk på en annen eiendom for å se areal, antall bestand, volum og hogstmoden skog, med knapper for «Åpne planen» og «Skjul».
- Laget heter «Andre eiendommer (mine planer)» i lagvelgeren, og eiendommene vises i tegnforklaringen. Kommandopaletten har «Vis alle eiendommene mine i kartet».

## Tiltaksmotor – automatiske tiltak (fanen «Tiltak»)

`js/tiltaksmotor.js` lager tiltak for kort sikt (0–10 år) og lang sikt (10–30 år) ut fra biologi, bærekraft og økonomi. Når en plan lages, spør appen om tiltaksplanen skal lages automatisk. Motoren kan også kjøres når som helst fra Tiltak-fanen, med forhåndsvisning.

| Tiltak | Regel | Grunnlag |
|---|---|---|
| Flatehogst | Hogstår ved økonomisk optimum (forventningsverdi, Faustmann), aldri under PEFCs laveste hogstalder. Følges av markberedning, planting, ungskogpleie og tynning. | PEFC N 02:2022, verdiberegningen |
| Lukket hogst | Velges ved gran på middels/lav bonitet, gammel skog, friluftsliv, naturtyper eller kantsone mot vann. Velges ikke ved høy bonitet, høy stormrisiko eller lauv. Uttak 35 %, nytt inngrep hvert 15. år, mer enn 15 trær/daa igjen. | NIBIO/NINA for Miljødirektoratet (2025), Store norske leksikon |
| Frøtrestilling | Furu på middels/lav bonitet: 5–10 frøtrær/daa, markberedning, frøtrærne fjernes etter ca. 10 år. | Forskriften § 6 |
| Planting | Tilrådd plantetall for treslag og bonitet (f.eks. G20: 220/daa, minst 150), våren etter hogst. | Forskrift om bærekraftig skogbruk § 7 |
| Markberedning | Før planting på bonitet 11 og høyere, og ved frøtrestilling. | NIBIOs snutebilleundersøkelse 2017 |
| Ungskogpleie | Ved 1–5 m høyde, ned til 150–250 trær/daa (100–140 i stormutsatte bestand). | Statsforvalteren/Skogkurs, Skogbrand |
| Tynning | Første tynning ved 12–14 m overhøyde (gran G14+, furu F11+), andre i furu ved 16–18 m. Bare når uttaket er minst 3 m³/daa. | NIBIO: Tynning og skogproduksjon |

- **Bærekraft:** sluttavvirkning og lukket hogst fordeles slik at hver femårsperiode holder seg nær tilveksten. Miljøfigurer, nøkkelbiotoper og verneområder får ingen tiltak.
- **Prinsipper:** «balansert», «økonomi først» (mer flatehogst, større rom for tidlig hogst), «biologi og miljø først» (mer lukket hogst, 10 år lengre omløp, avvirkning under tilveksten) , «Marka og friluftsliv» (markaforskriften, se under) og «karbon og klima» (se Karbon under). Bestand i et aktivt karbonprosjekt får alltid karbonreglene.
- **Begrunnelse:** hvert tiltak har en begrunnelse og kilder («Hvorfor?») og er merket som automatisk. Manuelle tiltak endres aldri.
- **Endringer:** når et bestand endres (alder, volum, høyde, treantall, treslag, bonitet, areal eller utførte tiltak), varsler appen i bestandsdetaljen, i Tiltak-fanen og under Innsikt. Du kan oppdatere tiltakene med ett klikk eller beholde dem som de er.
- **Lukket hogst** er en egen tiltakstype. Den er med i framskriving, økonomi, hogstprognose, verdiberegning og PEFC-klarering.

### Marka og friluftsliv – markaforskriften (`js/markaforskrift.js`, `js/flater.js`, `js/flater-ui.js`)

Prinsippet «Marka og friluftsliv» kan velges når planen lages og i Tiltak-fanen, sammen med de andre prinsippene. Ligger bestand innenfor markagrensa, gjelder reglene for disse bestandene uansett prinsipp, fordi de er lov. Reglene kommer fra [markaforskriften (FOR-2021-09-10-2698)](https://lovdata.no/dokument/LF/forskrift/2021-09-10-2698), sist endret 1.7.2024:

- **§ 3 Flatestørrelse:** en sammenhengende flate kan være høyst 30 daa i Oslo, Asker, Bærum, Østmarka, Sørmarka, Gjelleråsmarka og Nittedal vest for rv. 4, og 50 daa i resten av Marka.
  - Hogd areal og ungskog under 2 m middelhøyde som grenser mot hverandre, regnes som én flate når den er over 2 daa.
  - Grensa velges ut fra kommunen. I Nittedal avgjør plasseringen i forhold til rv. 4. Grensa kan også settes for planen i motorkortet.
  - Lukket hogst omfattes ikke av grensa.
- **Flateplanleggeren** legger hogstene år for år:
  - Først kommer hogst som haster. Deretter går hogsten som taper mest på å vente ett år (nåverdi med dine priser og rente) foran.
  - En hogst utsettes når flata, med naboflater og ungskog, ville blitt for stor.
  - Bestand over grensa deles i flere flater. Neste flate hogges når ungskogen på den forrige har nådd 2 m, anslått ut fra boniteten (ca. 11–16 år).
  - Kan en flatehogst ikke legges innen 15 år, blir den lukket hogst.
  - Hogsten fordeles år for år rundt tilveksten, ikke per femårsperiode.
- **Samdrift:** et nabobestand som ellers ville blitt hogd innen 5 år, tas i samme drift når to vilkår er oppfylt:
  - flata holder seg innenfor grensa
  - sparte flyttekostnader (standard 15 000 kr per drift, kan endres) er større enn tapet ved å hogge tidligere
- **§ 4 Foryngelse:** frøtrestilling for furu opp til bonitet 17 der stormrisikoen ikke er høy, og sterkere vekt på lukket hogst. Markberedning skal være flekk eller hauging, fordi sammenhengende striper og plogfurer krever løyve. Det skal ikke plantes på stier, løyper, setervoller eller innmark.
- **§ 5:** ingen plantevernmidler. Bruk mekanisk beskyttede planter.
- **§ 6:** ikke kjør på stier og løyper, og reparer kjøreskader raskt.
- **§ 7:** motoren legger inn «Søk kommunen om godkjenning» året før hver hogst de første 10 årene. Godkjenningen er gyldig i 2 år.
- **Hogstflater år for år** (Tiltak-fanen, og «Farge etter → Hogstflater år for år» i kartet):
  - hogstkvantum per år (flatehogst, lukket hogst og tynning) mot tilveksten
  - største sammenhengende åpne flate per år mot grensa
  - en glider for å velge år, med flatene og bestandene som hogges det året
  - Forslag fra motoren vises før de er lagt til.
- **Hogst du legger inn selv** (planlagt sluttavvirkning som ikke er fra motoren), bare med prinsippet «Marka og friluftsliv»: hogsten flyttes aldri, og motoren planlegger rundt den:
  - Markberedning, planting og ungskogpleie legges inn etter hogsten, på den hogde delen når flaten er tegnet.
  - I Marka legges søknad til kommunen inn året før.
  - Resten av bestandet planlegges som egen hogst (flatehogst eller lukket hogst) når flata ikke blir for stor sammen med den første delen.
  - Nabobestand venter til flata har grodd til.
  - Gir egen hogst en flate over grensa, varsler «Hogstflater år for år» om det.
- Delvis sluttavvirkning (tiltaksareal mindre enn bestandet) tar bare ut volumet på delen i framskrivingen.
- Markaforskriften overvåkes i kildesjekken (`verktoy/kildesjekk.mjs`), slik at endringer i forskriften fanges opp.

## Merkedager (banner på dagen)

`js/merkedager.js` og `js/merkedager-ui.js` viser et tydelig banner i appen og i SkogIQ Felt på merkedager. Banneret kan lukkes for resten av dagen, og det kommer etter velkomsten. Nye dager legges inn i `MERKEDAGER`.

- **Verdens jorddag (5. desember):** forklarer hvorfor skogsjorda er viktig, og gir råd om kjøring, kjørespor, kantsoner, grøfting, markberedning og død ved. Kildene er FAO og NIBIO.
- **I din plan:** viser
  - bestand på myr og sumpskog (8b–d) og på fuktskog (8a)
  - bestand med mye våt mark i markfuktighetskartet, når det er beregnet
  - bestand med planlagt hogst i år og neste år
- **Knapper:** «Vis markfuktighet i kartet» og «Vis i kartet» for bestandene.

## Karbon per bestand (bestandspanelet)

`js/karbon-bestand.js` og `js/karbon-bestand-ui.js` viser karbonet i hvert bestand. Faktorene er de samme som i karbonfanen: levende biomasse over og under bakken, regnet fra stående volum. Vekstmodellen er den samme som i tiltaksplanen og hogstformkalkulatoren.

- **Kortet «🌍 Karbon»** viser:
  - lageret nå (t CO₂ og t/daa)
  - bindingen per år nå (tilvekst × faktor)
  - netto endring per år de neste 10 årene med tiltakene i planen (binding minus uttak ved hogst)
- **Planlagte tiltak:** dialogen «Karbon med tiltak og hogstform» viser lageret år for år de neste 30 årene, med og uten tiltakene i planen. For hvert hogsttiltak vises uttaket i m³ og t CO₂, og andelen av lageret det tar ut.
- **Hogstformer:** flatehogst, skjermstilling, gruppehogst og bledning sammenlignes over 100 år med forutsetningene fra hogstformkalkulatoren. Fri utvikling uten hogst er med som referanse.
  - Målet er gjennomsnittlig lager, fordi karbonet går ut og inn av skogen i hvert omløp.
  - Tabellen viser også laveste lager, lageret om 30 år, hogd tømmer, CO₂ i tømmeret og nåverdi etter skatt, så det går fram hva karbonet koster.
  - Bare gran og furu sammenlignes, fordi modellen er laget for barskog.
- **Avgrensning:** dødt trevirke, jord og treprodukter er holdt utenfor. Hogst vises som uttak, ikke som utslipp. Fri utvikling har ingen naturlig avgang i modellen, og overvurderer derfor lageret i gammel skog.

## Karbon – karbonkreditter fra skogen (fanen «Karbon»)

`js/karbon.js` og `js/karbon-ui.js` viser hva skogen kan gi av karbonkreditter, hva som må til, og følger opp et prosjekt. Alle standarder for forbedret skogforvaltning (IFM) gir kreditter bare for karbon som lagres **utover en referansebane**, etter fradrag for lekkasje og usikkerhet, og med en bufferandel mot tap.

- **Scenario:** tiltaksmotoren lager to baner for de samme bestandene. Referansen er vanlig drift (prinsippet «balansert», kan endres), og prosjektbanen er karbonforvaltning eller tiltaksplanen slik den er. Begge simuleres med framskrivingen, og lageret regnes ved inngangen av hvert år.
- **Lager:** levende biomasse over og under bakken. Gran 1,17, furu 1,15 og lauv 1,40 t CO₂ per m³ stammevolum (basisdensitet fra IPCC 2006 × 0,5 karbon × 44/12 × ekspansjon 1,5–1,6 til hele treet). Dødt trevirke, jord og treprodukter er holdt utenfor, som er konservativt.
- **Kreditter:** økning i merlageret × (1 − lekkasje) × (1 − usikkerhet), minus bufferandelen.
  - Lekkasje følger VM0045: 10, 20, 40 eller 70 %.
  - Usikkerhetsfradraget er halvbredden av 95 %-intervallet fra antall prøveflater minus 15 prosentpoeng (VM0045), men minst 10 % (CRCF).
  - Faller merlageret senere i perioden, vises det som reversering.
- **Økonomi:** nåverdi av tapt tømmerinntekt mot karboninntekt. Appen viser også karbonprisen der karbonforvaltning lønner seg. Den regner både med gruppeprosjekt (80 % til skogeier) og med eget prosjekt (kostnader til validering og verifisering).
- **Egnethet:** en sjekkliste for areal, datagrunnlag, eldre skog, vernede bestand, PEFC, torv, stormrisiko, tilskudd og prøveflater. Juridiske punkter, avtalepartner, statlige tilskudd og dobbelttelling bekrefter skogeier selv.
- **Karbon og klima (tiltaksmotoren):**
  - 20 år lengre omløp, med avvirkning under 60 % av tilveksten.
  - Lukket hogst på organisk jord (vegetasjonstype 8b–8d).
  - Plantetall i øvre del av tilrådd intervall med foredlede planter.
  - Tynning bare på god bonitet.
  - Gjødsling ca. 10 år før hogst. Teksten advarer om at klimatilskudd gjør tiltaket ikke-addisjonelt.
  - Stormutsatt skog hogges fortsatt i tide for å unngå tap.
- **Prosjekt:** status (vurdering → forberedelse → validering → registrert → overvåking → avsluttet), standard, partner, bestand (uthevet i kartet) og «Legg karbontiltakene inn i planen». Appen varsler om hogst i prosjektbestand som ikke er med i karbonbanen, tiltak med tilskudd og forfalt verifisering. Varslene vises i fanen og under Innsikt.
- **Oppfølging:** verifiseringer (verifisert, buffer, utstedt, solgt, pris) og hendelser med tap, med kryss for om de er meldt. Prosjektbeskrivelsen kan skrives ut som utkast til partner eller validering.
- **Status i oktober 2026** (kildene ligger i appen):
  - **EU CRCF:** Metoder er vedtatt for nyplanting, torvmark og landbruk, men ikke for forlenget omløp. Ordningen er ikke tatt inn i EØS-avtalen.
  - **Verra VM0045:** Versjon 1.2 har bare vedlegg for USA. Versjon 1.3 for nasjonale skogtakster (også Norge) var på høring i 2026.
  - **Nordiske gruppeprosjekter:** Aktører som Noora og Arbonics bruker utsatt hogst, ca. 40 års avtaler og 80/20-deling.
  - **Landbruksdirektoratet (2025):** PEFC omfatter ikke kreditter. Avtaler kan kreve delingssamtykke, konsesjon eller være en servitutt. Karboninntekt kan ikke settes på skogfond.
  - **Dobbelttelling:** Uten tilsvarende justering fra staten er kreditten et bidrag, ikke kompensasjon.

## KSL – Kvalitetssystem i landbruket (fanen «KSL»)

Modulen dekker dokumentasjonskravene i KSL-standarden fra Stiftelsen Norsk Mat for gården.

- **Sjekklister:** Disse er hentet fra de offisielle PDF-ene (`js/ksl-standard.js`).
  - Kapittel 1 *Generelle krav til gården* (versjon 2026.8): 44 spørsmål, hvorav 19 krever dokumentasjon.
  - Kapittel 10 *Helse, miljø og sikkerhet* (versjon 2026.9): 56 spørsmål, hvorav 18 krever dokumentasjon.
  - Kapittel 15 *Grovfôr, korn, frø, olje- og belgvekster* (versjon 2024.4): 4 spørsmål. Kapittelet velges automatisk når gården har skifter.
  - Planteproduksjon: kapittel 20 *Potet* (2026.9, 11 spørsmål), 25 *Grønnsaker, frukt og bær* (2026.8, 20 spørsmål), 60 *Honning* (2023.10, 46 spørsmål) og 110 *Juletre* (2024.3, 13 spørsmål). 20 og 25 velges automatisk når skifteplanen har potet eller grønnsaker. Honning og juletre velger du selv.
  - Dokumentasjonssymbolet er lest ut av PDF-ene. «Hva kreves» viser et utdrag av «For å oppfylle dette kravet må du».
- **Egenrevisjon per år:** Hvert spørsmål besvares Ja, Nei eller Ikke aktuelt, med kommentar.
  - «Nei» oppretter et avvik med frist om én måned.
  - «Fullfør egenrevisjon» krever at alle spørsmål er besvart, og registrerer revisjonen som en kontroll. Neste revisjon forfaller etter 12 måneder.
- **Dokumentasjon fra planen** (`appBevis`) vises ved hvert punkt med status ✓, ◐ eller ✕:
  - skifteregistrering (1.1.3)
  - jordprøver maks 8 år (1.2.1)
  - gjødslingsplan med skiftekart (1.2.2)
  - gjødseljournal (1.2.3)
  - spredetidspunkt for husdyrgjødsel (1.3.2)
  - sprøytejournal og IPV (1.5.4)
  - behandlingsfrist (1.5.8)
  - kulturminner fra Riksantikvaren (1.10.1)
  - avstand fra skifte til vann (1.10.2)
  - kontrollene nedenfor
- **Avvik:** avvik, tiltak, ansvarlig, frist og lukking (10.1.2).
- **Periodiske kontroller med frister:** vernerunde, el-egenkontroll, termografering (3 år), brannalarm (månedlig og årlig), brannslokkingsutstyr, tanker, gjødsellager, funksjonstest av sprøyte (3 år), sakkyndig kontroll, autorisasjon for plantevernmidler (10 år), varme arbeider (5 år), HMS-opplæring og førstehjelp.
- **Dokumentarkiv:** dokumenttyper som er koblet til KSL-punkter, med gyldighet. Filer (PDF, bilder, maks 15 MB) lagres lokalt i nettleseren (IndexedDB, nøkkel `fil:<id>`) og følger ikke med i sikkerhetskopien.
- **Innsikt** varsler om forfalt egenrevisjon, avvik og kontroller, og om punkter som mangler dokumentasjon.
- **KSL-mappe:** en utskrift med status, alle spørsmål med svar og dokumentasjon, avvik, kontroller og dokumentliste.
- **Begrensninger:**
  - Husdyr-, potet- og hagebrukskapitlene er ikke med.
  - Egenrevisjonen må fortsatt registreres på ksl.no.

## 🔥 Samråd ved skogbrannfare (hogst- og tynningsoppdrag, `js/samrad.js`, `js/samrad-ui.js`, `js/pdf-enkel.js`)

Hogst- og tynningsoppdrag (sluttavvirkning, tynning og lukket hogst) har en egen fane, «🔥 Samråd». Den følger «Retningslinjer for skogsdrift og skjøtsel i skogbrannsesongen» (Skogbrand m.fl., april 2026).

- **Når er samråd obligatorisk?** Skogbrannfareindeksen (FWI) fra Meteorologisk institutt hentes for oppdragets bestand og vises dag for dag. Perioden er oppdragsperioden, eller de neste 13 dagene hvis den ikke er satt.
  - **Stor fare (rød):** samråd mellom entreprenør/maskinfører og tømmerkjøper/oppdragsgiver er obligatorisk.
  - **Ekstra stor fare (mørkerød):** brannvesenet skal i tillegg forespørres om å delta eller få kopi. Skjemaet må da også ha adkomst, mobildekning og kontaktnumre, vanntilgang, og utstyr og personer som kan bidra ved brann.
- **Varsler:** Oversikten i oppdraget viser et varsel når samråd mangler, når tiden for nytt samråd er passert, eller når siste samråd stanset driften. Det samme gjelder når oppdraget settes til «Pågår».
- **Skjemaet fylles ut digitalt.** Mye hentes fra planen: eiendom, bestand, nøyaktig posisjon, faren i dag og høyeste fare i perioden, mobildekning og vannkilder fra Skogbrand-fanen, og entreprenør og tømmerkjøper fra oppdraget. Innholdet er:
  - risikovurdering i seks punkter
  - utstyr (beredskapspakke, kurs, flyttbar vannkilde)
  - sikringstiltak
  - beslutning (normal, med tiltak, bare i avtalte tidsrom, stans)
  - kostnadsfordeling og tid for nytt samråd
  - brannvesenet
  - deltakere
  Punktene fra MEFs samrådsskjema er også med.
- **Bekreftelse:** Entreprenør og tømmerkjøper/oppdragsgiver må bekrefte digitalt. Endres skjemaet etterpå, nullstilles bekreftelsene.
- **Nytt samråd** bygger på det forrige. Tidligere samråd ligger i historikken med egen PDF.
- **PDF:** Skjemaet lastes ned som en ekte PDF (`js/pdf-enkel.js`, uten avhengigheter). «Send til brannvesenet» deler PDF-en på mobil. På PC lastes den ned, og det åpnes en ferdig e-post til brannvesenet. Dato for kopien registreres.
- **SkogIQ Entreprenør:** viser status for samrådet og har PDF-en. Bruk «Send oppdatert plan» etter samrådet.

## Oppdrag (Tiltak → Oppdrag)

Planlagte tiltak kan samles til **oppdrag** og sendes til en utfører, for eksempel en hogstentreprenør, et plantelag eller en veientreprenør.

- **Lage oppdrag:**
  1. Trykk «Velg til oppdrag» i Tiltaksplan og kryss av ett eller flere tiltak. «Velg alle synlige» tar med alt i gjeldende filter.
  2. Trykk «Lag oppdrag». Velger du flere tiltakstyper, lages ett oppdrag per type.
  3. Oppdragene nummereres O-år-løpenummer, for eksempel O-2026-01.
  - Et tiltak kan bare ligge i ett aktivt oppdrag (utkast, bestilt eller pågår). Utførte tiltak kan ikke velges.
- **Velge tiltak til oppdrag** (felles logikk i `js/oppdrag-utvalg.js` for Felt og fullversjonen). Tre innganger fyller samme utvalg:
  - **Trykk på bestand i kartet.** Har bestandet et ledig planlagt tiltak av typen, velges det. Ellers lages et nytt tiltak for hele bestandet. Et nytt trykk tar bestandet ut igjen, og et tiltak som ble laget i utvalget, slettes da.
  - **«✎ Tegn flate»** når bare en del skal med. Flaten kan gå over flere bestand og deles på dem. Hvert bestand får tiltaket med sin del av flaten og arealet, eller hele bestandet når over 95 % er dekket. Biter under 0,1 daa tas ikke med. Et eksisterende planlagt tiltak gjenbrukes, så det blir aldri dobbelttiltak.
  - **Listen** med avkryssing, som før.
  - Bestand med ledige tiltak av typen er stiplet oransje i kartet, og valgte bestand er fylt oransje. En linje viser antall bestand, areal og anslått kostnad. Bestand der tiltaket allerede ligger i et annet aktivt oppdrag, kan ikke velges.
  - «↶ Angre» tar ett steg tilbake. «Avbryt» fjerner nye tiltak og tegnede flater fra utvalget. Først «Lag oppdrag» gjør endringene varige.
  - I fullversjonen velger du typen i valglinjen («Velg i kartet») etter «Velg til oppdrag». I Felt er kartet standardvisning, og «☰ Liste» viser alle planlagte tiltak.
  - Oppdragets areal er summen av tiltakenes areal (tegnet del eller hele bestandet).
- **Én oppdragstype per tiltakstype** (`OPPDRAGSTYPER` i `js/oppdrag.js`), med egne felt og egen sjekkliste:
  - Sluttavvirkning, tynning og lukket hogst har felt for tømmerkjøper, driftsmetode, sortiment, velteplass, uttak og foryngelse.
  - Planting og suppleringsplanting har felt for treslag, plantetall, proveniens og plantetype.
  - Markberedning, ungskogpleie, stammekvisting, gjødsling, grøfterensk, vei, miljøtiltak og annet har hvert sitt sett med felt.
  - Sjekklistene viser til kravpunktene i Norsk PEFC Skogstandard, for eksempel nøkkelbiotoper (22), vannbeskyttelse (27), livsløpstrær (13), kulturminner (30) og terrengtransport (14).
- **Oppfølging:**
  - Hvert oppdrag har status (utkast, bestilt, pågår, utført eller avbrutt), utfører med kontaktinfo, oppstart og frist, og instruks.
  - Oppdraget viser areal, volum og plantetall, og estimert netto.
  - Når status settes til *utført*, kan alle tiltakene i oppdraget markeres som utført, og bestandene oppdateres som ved enkelttiltak.
  - Tiltak i et oppdrag får et merke med oppdragsnummer og status i tiltakslisten. Bestandene i oppdraget som er åpent, utheves med oransje i kartet.
- **Arbeidsordre:** «Skriv ut arbeidsordre» lager en side for utskrift eller PDF. Den har utfører, periode og omfang, de oppdragsspesifikke feltene og instruksen. Den har også kart med bestandene i oppdraget, bilvei, traktorvei, sti og velteplasser, en bestandstabell, sjekklisten og felt for kvittering.

## Tilbud på oppdrag (Tiltak › Oppdrag › 📨 Be om tilbud)

Fra et oppdrag kan du be én eller flere utførere om tilbud. Hver utfører får en personlig lenke og svarer uten innlogging. Du sammenligner svarene i appen og tildeler oppdraget med ett trykk. Logikken ligger i `js/tilbud.js`, grensesnittet i `js/tilbud-ui.js`, utførerens side i `tilbud.html` og `js/tilbud-svar.js`, og mellomleddet på serveren i `tilbud-relay.js`.

1. **Hva:** Tittel, beskrivelse, prisform, mengde og befaring fylles inn fra oppdraget og kan endres. Beskrivelsen lages av oppdragsfeltene og instruksen.
   - Prisformen er satt etter det utførerne vanligvis priser etter: hogst per m³, planting per plante, markberedning, ungskogpleie og gjødsling per daa, stammekvisting per tre, grøfterensk per meter, og vei og miljøtiltak som fastpris.
   - Mengden regnes fra oppdraget: m³, daa, eller planter fra plantetall × areal.
2. **Krav og frister:**
   - Svarfrist (standard 14 dager), hvor lenge tilbudet skal gjelde (30 dager), ønsket periode og betalingsvilkår. Fakturaen skal spesifisere bestand, areal og mengde, og kan belastes skogfond.
   - Seriøsitetskrav, forhåndsvalgt etter oppdragstypen:
     - org.nr og pris eks. mva
     - skatteattest (ikke eldre enn 6 måneder)
     - HMS-egenerklæring
     - ansvarsforsikring
     - lønns- og arbeidsvilkår minst på nivå med allmenngjort eller landsomfattende tariffavtale
     - Norsk PEFC Skogstandard
     - dokumentert kompetanse for maskinførere
     - SHA-plan etter byggherreforskriften ved bygging av vei
   - Kontaktperson for utførerne.
3. **Mottakere og send:** Legg til utførere med navn, firma, e-post og mobil, eller velg dem fra utførerregisteret, som husker alle du har sendt til før. «📨 Send forespørsel» lager en personlig lenke til hver mottaker. Lenken sendes med «✉ E-post» eller «💬 SMS» med ferdig tekst, eller med «📋 Kopier lenke».

**Utførerens side (`tilbud.html`)** viser:
- oppdraget, svarfristen og omfanget
- prisform og mengde
- betaling, befaring og kontakt
- beskrivelse og kart over bestandene, med lenke til veibeskrivelse
- bestandstabell

Utføreren gir pris per enhet (summen regnes ut) eller fastpris. I tillegg fyller utføreren ut periode, hvor lenge tilbudet gjelder, firma og org.nr, kontakt og kommentar, og bekrefter kravene. Tilbudet kan endres fram til saken er avgjort. Utføreren ser ikke de andre mottakerne. Etter tildeling ser utføreren om tilbudet er akseptert.

**Sammenligning og tildeling:**
- **Status per mottaker:** sendt, åpnet eller svart. «↻ Hent svar» henter svarene, og det skjer også når oppdraget åpnes.
- **Tilbudene sorteres på totalpris eks. mva.** Hvert tilbud viser pris per enhet, pris per daa, periode, krav bekreftet (x av y, og hvilke som mangler), om det kom etter fristen eller er utløpt, org.nr og kommentar.
- **Lavest pris** markeres på det billigste tilbudet som har bekreftet alle krav og fortsatt gjelder.
- **Tilbud på telefon eller papir** kan registreres manuelt.
- **«Velg dette tilbudet»** gir oppdraget utfører, kontakt, avtalt pris og periode, og setter status til «bestilt». Appen lager e-post med aksept til den valgte og takk for tilbudet til de andre.
- **Uten tildeling:** Forespørselen kan avsluttes uten at noen får oppdraget.
- **«Skriv ut forespørsel»** lager en papirversjon for dem som ikke bruker e-post.

**På serveren:**
- **Tilgang:** Oppdragsgiveren har en eiernøkkel. Hver mottaker har sin egen kode (24 hex), som bare gir tilgang til forespørselen og eget svar.
- **Svarene** renses: bare kjente felt tas vare på, med lengdegrenser.
- **Innlogging:** Bare utførerens visning og svar er åpne. Oppdragsgiverens kall krever innlogging når den er slått på.
- **Lagring:** Data slettes etter 180 dager uten bruk. `TILBUD_FIL` lagrer dem mellom omstarter.

## Rødlistede arter og tiltak (🦋 `js/artsfilter.js`)

Forslag fra Frode Mohus (Skogfilter). Rødlistede artsfunn vurderes mot de planlagte tiltakene i hvert bestand, slik at man ikke drukner i funn som ikke er relevante.

**Henting** («Hent artsfunn fra Artskart» i bestandsinfoen, eller kartlaget «🦋 Rødlistede artsfunn»):
- **Artskart** (Artsdatabankens åpne API) gir funn med status CR, EN, VU, NT og DD i en boks rundt eiendommen (200 m buffer, høyst 5000 funn). Innsamlerens navn lagres ikke.
- **Norsk rødliste 2021** (OData) gir hovedhabitat, fagtekst og lenke til vurderingen. Arter som har fått nytt vitenskapelig navn, slås opp på norsk navn, for eksempel hønsehauk.
- Alt lagres i planen (`S.artsfunn`).

**Livsmiljøprofil** fra habitat og fagtekst:
- skogart, og om skog er hovedhabitat (første habitat i listen)
- gammel skog, død ved, på trær, i marka, fuktig og rik mark
- treslag
- hekkende fugl
- mobil art (fugler og pattedyr)

**Tiltaksfilter:** hvert tiltak har en profil for hva det påvirker (hogst, lysåpning, mark, vann og kjemi). Sårbarheten kobles mot tiltaket og mot plasseringen av funnet: i bestandet, kan ligge i (unøyaktig posisjon), nær (under 200 m) eller lenger unna. Resultatet er:
- **S1** direkte relevant
- **S2** betinget
- **S3** ikke påvirket

Hver vurdering har en forklaring. Disse reglene justerer nivået:
- skog er ikke hovedhabitat → høyst S2
- fugler og pattedyr → høyst S2, med mindre hekking eller yngling er registrert i bestandet
- bestandet mangler treslaget arten trenger, eller arten trenger gammel skog i ungskog → ett nivå ned
- funn eldre enn 40 år → høyst S2
- uten planlagte tiltak vurderes sluttavvirkning

**Lenker per art:** rødlistevurdering med kilder, Artsdatabanken, Google Scholar (forskning) og GBIF.

**Forbehold** (vises i appen):
- Ingen funn betyr ikke ingen arter.
- Sensitive arter vises grovt eller ikke.
- Reglene er et første utkast og skal kvalitetssikres faglig.

## Tilbakemelding og forbedringsforslag (📣, `tilbakemelding.js`, `js/tilbakemelding-ui.js`)

Dialogen heter «Si det rett ut». Den åpnes med 📣 nederst i sidemenyen, med «Gi tilbakemelding» i kommandopaletten (Ctrl + K), fra brukerveiledningen, og under **Mer** i SkogIQ Felt. Tonen er lett, med skoghumor.

- **Stjerner (valgfritt, 1–5)** for hvor fornøyd brukeren er. Hvert nivå har sin tekst, fra 🪲 «Barkbille-nivå. Au.» til ✨ «Hogstmoden genialitet!». Teksten vises når musen er over stjernen.
- **Typer:** 💡 Forbedringsforslag, 🪲 Barkbille (feil), 🌸 Ros og 🦉 Annet, hver med sin egen hjelpetekst.
- **Løftet ved forbedringsforslag:** gode forslag som lar seg gjennomføre, løses i løpet av noen dager.
- **Takken** varierer med stjerner og type, for eksempel bålkaffe ved fem stjerner, motorsag ved én stjerne og lupe ved feil.
- **«Mine»** viser status: 🌱 Spirer, 🔍 På befaring, 🪓 På hogstplanen, ✅ Hogd og levert og 🍂 Ble liggende i skogen.
- **Samtale:** hver tilbakemelding er en tråd.
  - Brukeren og administrator kan skrive fram og tilbake, og begge ser hele loggen med tidspunkt.
  - Statusendringer logges i tråden.
  - Svarer brukeren på en løst eller avvist sak, åpnes den igjen («Vurderes»).
  - Eldre svar ble første melding i tråden.
- **Uleste svar:**
  - Brukeren får et rødt merke på 📣 i fullversjonen, og på «Mer» og «Mine tilbakemeldinger» i SkogIQ Felt. Merket sjekkes ved innlogging, hvert 5. minutt og når appen vises igjen.
  - Med uleste svar åpner 📣 rett på «Mine».
- **Admin:**
  - snitt og fordeling av stjerner, og antall åpne og løste
  - filter på status og type, «Uleste svar fra bruker» og «Venter på svar fra oss»
  - hele samtalen per tilbakemelding, med svarfelt (Ctrl+Enter sender), status, «Merk som lest» og e-post via eget e-postprogram
  - et påbegynt svar blir stående når siden oppdateres
  - med hver tilbakemelding følger fanen brukeren var i, og appversjonen
- **Server (`/api/tilbakemelding`, `/mine`, `/uleste`, `/:id/melding`, `/:id/lest`, `/api/admin/tilbakemelding`):**
  - krever innlogging
  - høyst 3000 tegn og 10 per time
  - lagres i `tilbakemeldinger.json` på volumet og er med i sikkerhetskopien
  - slettes og eksporteres sammen med kontoen
  - er med i personvernerklæringen (versjon 1.3, samtalen fra 1.10) og DPIA-en

## Eiendomsgrenser er røde

Alle eiendomsgrenser i kartet er røde (`#d03b3b`):
- den åpne planens grense (stiplet)
- andre eiendommer i «flere eiendommer». Fargen deres skiller fortsatt bestandskanter og navneskilt.
- Kartverkets kartlag «Eiendomsgrenser og gnr/bnr», både i Planer og i Kommune. Laget tegnes i Kartverkets farger, så `js/eiendomslag.js` farger grensene røde med et SVG-filter. Eiendomsnumrene hentes som eget lag uten filter, så de forblir lesbare.
- grensen i Virtuell skog

## E-post (via eget e-postprogram)

Serveren sender ikke e-post så lenge Resend (`EPOST_NOKKEL` og `EPOST_FRA`) ikke er satt opp. I stedet lager løsningen en ferdig utfylt e-post som brukeren sender fra sitt eget e-postprogram (`mailto:`, `js/epost.js`). Dette gjelder:
- **tilbudsforespørsler og deling med tømmerkjøper:** lenken til mottakeren, og svar tilbake
- **lenke for nytt passord på admin-siden**
- **«Glemt passord»:** etter forespørselen kommer knappen «Send e-post til administrator». Den går til adressen i `ANSVARLIG` og inneholder e-postadressen som ba om nytt passord.
- **Nettverk:**
  - Når en innkjøper eller entreprenør inviterer en registrert skogeier, kommer knappen «Gi beskjed på e-post».
  - Er skogeieren ikke registrert, kommer «Inviter på e-post» med lenke til registreringen.
  - Chat og katalog viser aldri e-postadresser, så der finnes det ingen e-postknapp.

Settes `EPOST_NOKKEL` og `EPOST_FRA` senere, sendes «Glemt passord» automatisk.

## 🌲 Skogen siste døgn (admin, `js/admin-skog.js`)

Øverst i admin vises en skog over hvem som har vært pålogget de siste 24 timene. Den bygger på `sistAktiv` fra `/api/admin/oversikt` og bruker ingen nye data.

- **Tidslinjen:** hver bruker er et tre (gran, furu eller bjørk – fast per bruker), plassert etter når brukeren sist var aktiv, fra −24 t til nå. Hold musen over et tre for å se navn og tidspunkt.
- **Lysningen:** brukere som har vært aktive de siste 5 minuttene, står i lysningen «I skogen nå» og svaier i vinden.
- **Gjengen:** antallet får sin egen tekst, fra 🦉 «Stille i skogen» og 🪓 «én ensom tømmerhogger» via elgjaktlag og dugnad til 🎪 årsmøte i skogeierlaget og 🌊 tømmerfløting i Glomma.
- **Himmelen** følger klokka: morgen, dag, kveld og natt med måne og stjerner.
- **For alle brukere (`js/skogen-ui.js`, `GET /api/skogen`):** innloggede brukere ser et lite merke i sidemenyen, for eksempel «🌲 13 · 4 nå». I SkogIQ Felt ligger det som en linje under «Mer», og på smal skjerm i nettleseren er merket skjult.
  - Trykk viser den samme skogen, men anonym.
  - Serveren gir bare antall: `siste24`, `naa` og `timer[24]`. Den gir aldri navn eller e-post.
  - Personvernerklæringen (versjon 1.11) nevner dette under bruksstatistikk.

## 🌿 Miljødata – overvåking og filter (admin, `miljo-overvaking.js`, `js/miljofilter.js`, `js/admin-miljo.js`)

Admin-siden viser status for alle miljødatakildene i løsningen og lar administrator velge hvilke miljødata som vises for alle brukere.

**Kildene** (`KILDER` i `js/miljofilter.js`): nøkkelbiotoper (MiS, NIBIO), verneområder, naturtyper etter DN-håndbok 13, naturtyper (NiN), utvalgte naturtyper, arter av nasjonal forvaltningsinteresse og friluftslivsområder (Miljødirektoratet), kulturminner (Riksantikvaren, både api.ra.no og kartet), artsfunn i Artskart og rødlista (Artsdatabanken).

**Overvåking:** serveren sjekker hver kilde hver halvtime (første gang ett minutt etter oppstart) og husker resultatet i 7 dager i `miljofilter.json` på volumet. For ArcGIS-tjenestene hentes antall objekter totalt og med filteret (`returnCountOnly`), for Riksantikvaren `numberMatched`, for Artskart antall funn i et fast testområde. Admin viser status (i drift, treg over 8 s, feiler), svartid, oppetid siste 24 timer og 7 dager, antall objekter, andel med filteret og de siste sjekkene. «Sjekk nå» kjører en ny runde. Sjekkene sender ingen opplysninger om brukere. `MILJO_OVERVAKING=0` slår av overvåkingen, og da gjelder standardfilteret.

**Filteret:** per kilde «Vis i løsningen», og for naturtyper (HB13 og NiN), arter, friluftsliv og Artskart hvilke verdier, kvaliteter, rødlistekategorier og funksjonsområder som tas med. ★ markerer standarden, som er utvalget slik det var før filteret kom (`STANDARD`). Kilder som avviker fra standarden, merkes. «Tilbakestill til standard» setter alt tilbake.
- Filteret gjelder kartlagene (NiN, arter, kulturminner) i fullversjonen og SkogIQ Felt, PEFC-miljødata, kommuneanalysen, driftsveg, AR i felt og artsfilteret i bestandet.
- Appen henter filteret fra `/api/miljofilter` (åpent) ved oppstart og husker det i nettleseren til bruk uten nett. En skjult kilde tas ut av kartet og lagvelgeren.
- Nøkkelbiotoper og miljøfigurer som eieren har i egen plan, vises alltid. Punktoppslag i kartet viser alt på stedet.
- `GET /api/admin/miljo`, `PUT /api/admin/miljo/filter` og `POST /api/admin/miljo/sjekk` er bare for administrator. Det lagres når og av hvilken administrator filteret sist ble endret (slettes med kontoen og er med i innsynet).

### 🔍 Diagnose og KI-forslag (`js/miljo-diagnose.js`, `js/admin-miljo-diagnose.js`)

Hver kilde i overvåkingen har en 🔍-knapp (og «Finn årsak og tiltak» i varselet når den feiler). `POST /api/admin/miljo/diagnose` (bare administrator) undersøker kilden grundig:

- **Innebygde kilder:** de faste adressene hentes direkte: antall med filteret, laget (feltene) og tjenesten (lagene). Feiler tjenesten, hentes også tjenestelisten. Hvert forsøk gir HTTP-status, svartid, nettverksfeil, omdirigering og et utdrag av svaret.
- **Eksterne tjenester:** går gjennom proxyen, med samme vern mot interne adresser som ellers: lag, felt, antall og om laget finnes.
- **Faste forslag** (`regelForslag`) ut fra feilen: DNS, sertifikat, tidsavbrudd, flyttet (3xx), tilgang (401/403), 404, 429, 5xx, felt i filteret som ikke finnes, lag som er borte, treg, tom, filteret tar bort alt, kraftig fall i antall, og forslag om å skjule kilden når den har feilet i over et døgn.
- **🤖 Spør KI:** diagnosen sendes til Anthropic fra nettleseren med administratorens egen nøkkel (samme som «Spør AI»), uten navn og e-post. Svaret er strukturert (JSON-skjema): årsak, alvorlighet, hvor feilen ligger, tiltak og en melding til leverandøren. Svaret sjekkes (`rensKiSvar`): endringer bare for eksterne tjenester, bare https-adresser og bare lag som finnes.
- **Tiltak bare når administrator trykker:** sjekk igjen, skjul kilden midlertidig (filteret eller tjenesten), åpne den eksterne tjenesten med endringen fylt inn (testes før lagring), eller kopier meldingen til leverandøren.

### Eksterne miljødatatjenester (`js/miljo-eksterne.js`, `js/admin-miljo-ekstern.js`, `miljo-ekstern-proxy.js`)

Administrator kan legge til egne tjenester med miljødata under «Eksterne miljødatatjenester» i admin (høyst 30):
1. **Tjenesten:** type (WMS, ArcGIS REST MapServer/FeatureServer eller OGC API Features) og https-adresse. «Hent lag fra tjenesten» leser GetCapabilities, ArcGIS-tjenestebeskrivelsen eller OGC-samlingene og foreslår navn og eier. Velg ett eller flere lag.
2. **Navn og kilde:** navn i løsningen, eier, ikon, kildetekst og beskrivelse.
3. **Filter:** SQL where (ArcGIS), CQL2-tekst (OGC API) eller CQL_FILTER (WMS fra GeoServer). Filterbyggeren henter feltene og verdiene fra tjenesten: velg felt, hent verdier, kryss av og bruk dem som filter, legg til med OG/ELLER eller utelat dem. «Test tjenesten og filteret» viser antall objekter totalt og med filteret (WMS: om kartbildet virker).
4. **Visning:** gjennomsiktighet, zoomområde, farge (vektor), tegnforklaring, WMS-versjon, stiler og bildeformat, og om laget er slått på som standard.
5. **Bruk:** vis i løsningen, kartlag i fullversjonen (og dermed kartbilde og PDF), SkogIQ Felt, overvåking, og PEFC-miljødata med objekttype (naturtype, artsområde, verneområde, kulturminne …) og felt for navn, lenke og dato.

Alt går via serveren: appen får bare id, navn og visning (ikke adressen) fra `/api/miljofilter`, og henter kartbilder fra `/api/miljodata/ekstern/<id>/kart` (bildetjenester i Web Mercator) og objekter fra `/api/miljodata/ekstern/<id>/objekter?bbox=` (GeoJSON, vektorlag fra zoom 11 og PEFC, høyst 3000 objekter og 1,2° × 0,6°). Serveren bygger adressen hos tjenesten fra det lagrede oppsettet, godtar bare offentlige https-adresser uten port og innlogging, avviser vertsnavn som peker til interne nett (også etter DNS-oppslag), følger ikke omdirigeringer, bufrer svar i 10 minutter og har en grense per IP. Tjenesten ser bare serveren og kartutsnittet, ikke hvem brukeren er. Tjenestene overvåkes sammen med de faste kildene.

## Sikkerhetskopi (`backup.js`, admin.html, `verktoy/gjenopprett-backup.mjs`)

Administrator kan slette enkeltkopier på admin-siden («Slett»). Kopien slettes både på volumet og utenfor Railway (`DELETE /api/admin/backup/fil?navn=…`). Den eneste kopien på volumet kan ikke slettes.


Hele datamappen på Railway-volumet (mappen til `BRUKER_FIL`, `/data`) kopieres én gang i døgnet. Mappen inneholder brukere, skylagrede planer, nettverk og chat, tømmerdeling, tilbudsforespørsler, PC↔mobil-synk, droneoppdrag og John Deere-koblinger. Tilbud, synk, droneoppdrag og John Deere lagres nå også på volumet (`tilbud.json`, `plan-synk.json`, `kontroller.json`, `jd.json`), og forsvinner ikke lenger ved utrulling.

- **Format:** tar + gzip. Med `BACKUP_NOKKEL` krypteres kopien med AES-256-GCM, og nøkkelen avledes med scrypt og et tilfeldig salt.
- **Lokalt:** `/data/backup`, de 7 siste kopiene (`BACKUP_BEHOLD_LOKALT`). Dette beskytter mot feil og sletting, men ikke mot tap av volumet.
- **Utenfor Railway:** S3-kompatibel lagring i EU, de 30 siste kopiene (`BACKUP_BEHOLD_S3`). Kopier sendes aldri ut ukryptert, så `BACKUP_NOKKEL` må være satt.
- **Når:** ved oppstart hvis forrige kopi er eldre enn intervallet, deretter hver time så lenge siste kopi er eldre enn `BACKUP_INTERVALL_TIMER` (24).
- **Admin:** status, varsler, «Ta sikkerhetskopi nå», historikk og nedlasting av lokale kopier.

**Oppsett på Railway (Variables):**

| Variabel | Verdi |
|---|---|
| `BACKUP_NOKKEL` | Lang tilfeldig nøkkel, for eksempel 40 tegn fra en passordbehandler. **Ta vare på den utenfor Railway.** Uten den kan kopiene ikke leses. |
| `BACKUP_S3_ENDPOINT` | Leverandørens S3-adresse, for eksempel `https://fsn1.your-objectstorage.com` (Hetzner) eller `https://s3.fr-par.scw.cloud` (Scaleway) |
| `BACKUP_S3_REGION` | For eksempel `fsn1` eller `fr-par` |
| `BACKUP_S3_BUCKET` | Navnet på bøtten (privat) |
| `BACKUP_S3_NOKKEL_ID` / `BACKUP_S3_HEMMELIG` | Tilgangsnøkkel med rettighet til å lese, skrive, liste og slette i bøtten |

**Gjenoppretting:**
```
BACKUP_NOKKEL=… node verktoy/gjenopprett-backup.mjs <fil> --liste
BACKUP_NOKKEL=… node verktoy/gjenopprett-backup.mjs <fil> --til ./gjenopprettet
BACKUP_NOKKEL=… BACKUP_S3_…=… node verktoy/gjenopprett-backup.mjs --s3 siste --til ./gjenopprettet
```
Etter dekryptering er kopien en vanlig `.tar.gz`. Lange filnavn bruker GNU-formatet LongLink. Testene tar en kopi, laster den opp til en falsk S3, rydder bort gamle kopier og gjenoppretter den med verktøyet. S3-signaturen er sjekket mot AWS sitt referanseeksempel.

## Vilkår og personvern (🔒 `js/personvern.js`, `personvern.html`)

SkogIQ.ai behandler personopplysninger: konto, profil, planer med eiendomsdata, chat, tilbud og deling. Det krever en personvernerklæring etter GDPR artikkel 13 og brukervilkår som brukeren godtar.

Behandlingsgrunnlaget er i hovedsak **avtale** (art. 6 nr. 1 b), ikke samtykke. Brukeren *godtar* derfor vilkårene og personvernerklæringen, og godkjenningen lagres som dokumentasjon. Bruksstatistikken bygger på **berettiget interesse** og kan slås av.

**Én kilde:** `js/personvern.js` har versjon, behandlinger, leverandører, rettigheter og vilkår. Den brukes av:
- `personvern.html` (åpen side, også uten innlogging)
- registreringen
- godkjenningsdialogen
- serveren

**Behandlingene:** konto, profil, bruksstatistikk, skylagring, overføring mellom enheter, tilbud, tømmerkjøper, nettverk og chat, John Deere, kart og offentlige data, Spør AI og lagring i nettleseren. For hver behandling står formål, opplysninger, grunnlag, lagringstid og mottakere.

**Leverandørene:**
- Railway (servere i Amsterdam, EU)
- GitHub Pages
- Resend
- CDN-er og Google Fonts
- Anthropic (bare med egen nøkkel)
- John Deere
- offentlige kartkilder

**Godkjenning:**
- Ved registrering må brukeren krysse av for vilkårene. Serveren avviser registrering uten gjeldende versjon.
- Eldre brukere, og alle etter en vesentlig endring (`VILKAR.kreverGodkjenning`), får en dialog ved innlogging som ikke kan lukkes uten å godta eller logge ut. Dette gjelder både fullversjonen og SkogIQ Felt.
- Brukeren lagrer siste godkjenning (`vilkar`) og en logg (`vilkarLogg`).

**Brukerens rettigheter, under Min profil → Personvern og dine data:**
- **Last ned mine data** (`GET /api/konto/eksport`, GDPR art. 15 og 20): konto uten passord-hash, godkjenninger, bruksstatistikk, planlisten i skyen og nettverk med chat.
- **Bruksstatistikk av/på** (`POST /api/konto/innstillinger`, art. 21): slettes og telles ikke lenger.
- **Slett alle mine data** (`POST /api/konto/tom`): krever passord. Sletter alle planene i skyen (også papirkurv og historikk), oppdrag, produksjonsplan og tømmerprisbidrag, og tømmer enheten (IndexedDB, offline-kart og lokale innstillinger for planene, `js/slett-data.js`). Kontoen, profilen og nettverket beholdes. Tidspunktet lagres (`tomt` i `bruk`), og andre enheter sletter planer som var i skyen før det i stedet for å laste dem opp igjen (410 fra `PUT /api/sky/planer/:id`). Etterpå åpnes «Lag skogbruksplan» (`index.html#ny-plan`).
- **Første plan:** en innlogget skogeier (eller bruker uten roller) uten planer, lokalt og i skyen, ser bare «Lag skogbruksplan» til den første planen er laget (`body.maa-lage-plan`).
- **Slett kontoen min** (`POST /api/konto/slett`, art. 17): krever passord og sletter konto, skylagring, nettverk og statistikk med en gang. Administratorer slettes av en annen administrator.

**Holdes oppdatert** (se `CLAUDE.md`):
- Testene feiler hvis en `/api`-sti på serveren ikke tilhører en behandling i erklæringen.
- Testene feiler også hvis teksten endres uten at versjonen økes (sjekksum per versjon i `tests/run.mjs`).

**DPIA:** `docs/DPIA.md` vurderer om det trengs en vurdering av personvernkonsekvenser. Den trolig ikke påkrevd i dag, men gjøres frivillig. Dokumentet inneholder beskrivelse, nødvendighet og proporsjonalitet, risikovurdering per behandling (R1–R13), handlingsplan (T1–T10) og endringer som gjør den påkrevd. Testene sjekker at den følger versjonen av erklæringen og har med alle behandlingene.

**Behandlingsansvarlig:** Trond Harald Sand (SkogIQ.ai), trond@strafferunden.no (`ANSVARLIG` i `js/personvern.js`). Organisasjonsnummer legges inn når foretak er etablert.

## Tilbudsforespørsler til nettverket (`js/tilbud-nettverk.js`, `tilbud-relay.js`)

Skogeieren velger selv hvilke innkjøpere og entreprenører i nettverket (aktive koblinger) som skal få en tilbudsforespørsel.

**Skogeieren:**
- **«📨 Be om tilbud», steg 2:** kort med avkrysning for koblingene, med bilde, firma, rolle og kommuner. Den rollen som passer oppdraget, står først og er merket «passer»: innkjøper for hogst, entreprenør for kultur og vei.
- **Andre mottakere** legges fortsatt inn med e-post eller mobil og får en lenke.
- **Utfører-fanen i oppdraget** har samme valg. Nettverksmottakere kan også legges til en forespørsel som allerede er sendt.
- **Etter sending:** «✓ Levert i SkogIQ.ai» vises for nettverket, og knapper for e-post, SMS og lenke for de andre.

**Innkjøperen eller entreprenøren:**
- Ser forespørselen under **Nettverk › 📨 Tilbudsforespørsler** med merke på fanen. Hver forespørsel viser tittel, fra hvem, sted, omfang og svarfrist.
- Status: Ny, Åpnet, ✓ Tilbud sendt, 🏆 Du fikk oppdraget, Gikk til en annen, Avsluttet, Svarfristen er ute eller Utløpt.
- Får i tillegg en melding i chatten med skogeieren.
- «Åpne og gi tilbud» åpner svarsiden. Svaret hentes som før under Tiltak › Oppdrag.

**Serveren:**
- En mottaker med `bruker` godtas bare når avsenderen er innlogget og har en aktiv kobling med brukeren (`nettverk.koblingMellom`). Andre blir vanlige lenkemottakere.
- `GET /api/tilbud/innboks` gir forespørslene til den innloggede brukeren.
- Varselet i chatten sendes fra skogeieren i koblingen.

**Svar, avslag og påminnelser:**
- **I appen:** «Åpne og gi tilbud» åpner svarsiden (`tilbud.html?…&inne=1`) i en ramme under Nettverk. Svarsiden gir appen beskjed med `postMessage` når tilbudet er sendt eller avslått.
- **Ikke aktuelt:** mottakeren kan takke nei med en valgfri begrunnelse (`POST /api/tilbud/:id/avslag?k=`). Et tilbud sendt senere opphever avslaget. Skogeieren ser «🙅 Takket nei – «begrunnelse»» blant mottakerne.
- **Beskjed til skogeieren:**
  - Når en nettverksmottaker svarer, endrer tilbudet eller takker nei, kommer det en melding i chatten.
  - Alle nye svar og avslag vises under **Nettverk › 📬 Svar på forespørslene dine**, med merke på fanen. Kilden er `GET /api/tilbud/nye-svar`.
  - «Se og sammenlign» åpner oppdraget. Merket forsvinner når svarene er sett (`…/svar?sett=1`).
- **Påminnelse:** to dager før svarfristen får nettverksmottakere som verken har svart eller takket nei, én automatisk påminnelse i chatten. Serveren sjekker hver time.

## 💰 Tilskudd – hva gården kan søke om (fanen «Tilskudd», `js/tilskudd.js`, `js/tilskudd-ui.js`)

Oversikt over 19 tilskuddsordninger for skog, jord og husdyr. For hver ordning vises status for denne gården (aktuell, kan bli aktuell, ikke aktuell) og hvorfor, et anslag i kroner der det kan regnes ut, krav og vilkår, frist, hvem som forvalter ordningen, og lenker til Landbruksdirektoratet og til Statsforvalteren i fylket.
- **Tilpasset hvor gården ligger:** fylket og Statsforvalteren hentes fra kommunenummeret. Kystfylkene og Nord-Norge får egne vurderinger, og kommunelister (for eksempel vindfall etter stormen Amy) sjekkes.
- **Beløp ut fra planen:**
  - produksjons- og avløsertilskudd (satsene i Husdyr-fanen)
  - drenering, 4 000 kr/daa, fra grøfteplanene
  - gjødsling av skog (40 %) og tettere planting (30 %) av planlagte tiltak
  - skogkultur ut fra kostnaden ved planlagte tiltak og kommunens sats, som du legger inn
- **Regionale ordninger** (RMP, skogkultur, veibygging, beitelag, taubane): satsene fastsettes av Statsforvalteren og kommunen. Appen viser hvilke tiltak som kan være aktuelle for deg, og lenker dit.
- **Kommende frister:** 15. mars og 15. oktober (produksjonstilskudd), 15. oktober (RMP), 20. februar (biogass), 15. november (beitelag) og rundt 1. desember (skogkultur).
- **Følger driftsområdene:** ordninger for skog, jord eller husdyr skjules når området er slått av.
- **Oppdatering:** hver ordning er merket med datoen den sist ble kontrollert (`KONTROLLERT`). Den ukentlige kildesjekken overvåker sidene for alle ordningene. Den melder fra når satser, frister eller krav endres, når det kommer nye ordninger hos Landbruksdirektoratet, og når katalogen ikke er kontrollert på et halvt år.

## 🌍 EUDR – avskogingsfritt og lovlig tømmer (fanen «EUDR», `js/eudr.js`, `js/eudr-ui.js`)

> ⚠️ **Det er usikkert om og når EUDR blir innført i Norge.** EUs avskogingsforordning (EU) 2023/1115 er ikke tatt inn i EØS-avtalen eller norsk rett, og Klima- og miljødepartementet regner det som lite sannsynlig før 2027. I EU gjelder kravene fra 30. desember 2026 (store og mellomstore) og 30. juni 2027 (små og mikroforetak). Tømmer som selges videre til EU kan likevel trenge dokumentasjonen. Fanen viser statusen øverst.

- **Lavrisiko:** Norge er klassifisert som lavrisikoland. Da holder forenklet aktsomhet, som betyr innsamling av informasjon (trinn 1). Skjæringsdatoen er 31.12.2020.
- **Sjekk av planen:**
  - foryngelse etter sluttavvirkning (frist tre år)
  - hogst i bestand med miljøfigur eller vern
  - bestand merket omdisponert
  - kartflater for geolokasjon
- **Sjekkliste du bekrefter selv:**
  - ingen avskoging
  - ingen skogforringelse til plantasje
  - vernskog og Marka
  - eierskap og tredjeparts rettigheter
  - arbeid, HMS og skatt
- **Roller:**
  - fullmakt til tømmerkjøperen (vanligst)
  - mikro- eller liten primærvirksomhet med forenklet engangserklæring (vedlegg III)
  - virksomhet med aktsomhetserklæring
- **Geolokasjon:** GeoJSON med 6 desimaler for eiendommen eller for hogstflatene etter 2020. Formatet er det EUs informasjonssystem bruker (ProducerName, ProducerCountry, ProductionPlace, Area). Områder over 4 ha leveres som polygon.
- **Forenklet erklæring:** utskrift med navn, adresse, HS-koder (4401/4403), treslag med vitenskapelige navn og anslått årlig kvantum i kg. Kvantumet regnes fra planlagt hogst de neste ti årene, eller fra tilveksten. Utskriften har også produksjonsland og den forordningsfastsatte erklæringsteksten.
- **Leveranser:** registrer hva som er solgt, til hvem og fra hvilke bestand, med erklærings- eller referansenummer. Hver leveranse har en utskrift med informasjon til kjøperen og en egen GeoJSON-fil. Dokumentasjonen skal oppbevares i fem år.
- **Henger sammen med hogst- og tynningsoppdragene:** hvert hogstoppdrag (sluttavvirkning, tynning, lukket hogst) har en egen fane, EUDR. Den sjekker bestandene i oppdraget:
  - miljøfigur eller vern
  - omdisponering
  - plan for foryngelse
  - kartflater
  - om tømmerkjøper er fylt ut
  - sjekklisten for eiendommen

  Når oppdraget markeres som utført, lages leveransen automatisk med bestandene, tømmerkjøperen og mengden. Mengden er målt av hogstmaskinen når produksjonsfilene er lest inn, ellers er den planens anslag. Tømmerkjøperen følger med når den endres i oppdraget. Leveransen lenker tilbake til oppdraget. Slettes oppdraget, blir leveransen liggende, fordi den skal oppbevares i fem år. EUDR er også et valgfritt steg i arbeidsflyten og et punkt i sjekklisten for hogst, og arbeidsordren har et avsnitt om EUDR.
- **Overvåking:** den ukentlige kildesjekken følger Landbruksdirektoratets EUDR-side og melder fra når status, frister eller krav endres.

## 🎄 Juletema i den virtuelle skogen (`js/skog3d-jul.js`)

Fra 20. november til og med 31. desember får den virtuelle skogen (også i VR):
- et pyntet juletre med stjerne, kuler, lysslynge og gaver like ved deg
- julepynt på de lave granene og furuene rundt deg
- nisser som snur seg mot deg
- tre reinsdyr, ett av dem med rød mule

Alt følger med når du går. Knappen «🎄 Jul» skjuler og viser pynten. Temaet forsvinner av seg selv 1. januar. Alt er laget av enkle 3D-former, så ingenting hentes utenfra.

## 🌍 Klimabalanse for hele gården (fanen «Klima», `js/klima.js`, `js/klima-ui.js`)

Tonn CO₂-ekvivalenter per år: utslipp fra husdyr, jord, energi og innkjøpte innsatsfaktorer mot bindingen i skogen.
- **Husdyr:** metan fra fordøyelse og gjødsellager, og lystgass fra lager og beite. Nitrogen per dyr er normtallene i vedlegg 2 til gjødselforskriften, og fordelingen mellom inne og beite følger Husdyr-fanen.
- **Jord:** lystgass fra spredt husdyrgjødsel og mineralgjødsel (fra gjødslingsplanen), direkte og indirekte. I tillegg kalk og dyrket myr (IPCC 2013 Wetlands Supplement, boreal).
- **Energi:** diesel (oppgitt, eller anslått fra arealet: eng 7, korn 6 og annet 5 l/daa) og strøm. Diesel i hogst og utkjøring regnes som 1,2 l/m³.
- **Innkjøpt (kan slås av):** produksjon av mineralgjødsel (3,4 kg CO₂e/kg N) og kraftfôr (0,6 kg CO₂e/kg, behov minus eget korn).
- **Skog:** snitt for de neste 10 årene etter planen. Bindingen i tilveksten og karbonet som går ut med hogsten regnes med biomassefaktorene i Karbon (hele treet).
- Viser netto balanse, utslipp og binding per kilde, og tiltak med anslått effekt: metandempende fôrtilsetning, biogass, bedre gjødselutnyttelse, myr, klimatiltak i skog og HVO.
- **Metode:** IPCC 2006/2019 Tier 1 (Vest-Europa, kjølig klima) og GWP100 fra AR5 (CH₄ 28, N₂O 265). Dette er et anslag. Et sertifisert klimaregnskap lages med Klimakalkulatoren.

## 🔗 Slå sammen skifter (`planleggSammenslaing` og `slaaSammenSkifter` i `js/skifteplan.js`)

Under Jord › Skifter: «🔗 Slå sammen», velg to eller flere skifter i tabellen eller kartet, og bekreft. Før bekreftelsen vises det nye skiftets nummer og areal og alt som bør kontrolleres.
- Det største skiftet beholder id, nummer og jordsmonn, slik at lenker til det virker videre. Navn hentes fra et annet skifte hvis det største ikke har navn.
- Flatene forenes med polygon-clipping. Ligger skiftene ikke inntil hverandre, blir skiftet en multipolygon (varsel).
- Vekster per år: felles vekst, ellers veksten med størst areal (varsel). Forventet avling vektes etter areal.
- Jordprøve: den nyeste (varsel når det var flere).
- Gjødsling: like gjødslinger (år, type, produkt, status, dato, spredemåte) slås sammen med arealvektet mengde, så den totale mengden N og P er den samme.
- Sprøytejournal, beiteplan og maskindata peker etterpå til det nye skiftet. Grøfteplaner for de andre skiftene følger ikke med (varsel). Notater slås sammen, og `sammenslaatt` lagrer hvilke skifter det nye skiftet består av.

## 🧩 Teiger – oversikt og navigering (`js/teiger.js`)

En eiendom kan bestå av flere teiger. `finnTeiger(S)` finner dem:
- **Fra eiendomsgrensen:** hver polygon i grensen er én teig (biter under 0,5 daa uten bestand hoppes over). Bestandene knyttes til teigen de ligger i, eller nærmeste teig hvis de ligger litt utenfor grensen.
- **Fra teignummeret:** bestandets `teig`, eller «1» i bestandsnummer «1-5» fra NIBIOs planer. Gir teignumrene flere grupper enn grensen har deler (teiger som grenser til hverandre er slått sammen i grensen, eller planen mangler grense), grupperes det etter teignummeret.
- **Navn:** teignummeret de fleste bestandene i teigen har, ellers fortløpende etter størrelse.

Har eiendommen mer enn én teig, får Skogoversikt og Bestand en teigvelger (‹ teig ›), og Skogoversikt et Teiger-kort med areal, bestand, volum, hogstklasse V og planlagte tiltak per teig. Valgt teig zoomes til og markeres i kartet, og avgrenser nøkkeltallene, hogstklassediagrammet, neste tiltak og bestandslisten. Teignavnene vises i kartet og kan trykkes på, og teigene finnes i søket (Ctrl K).

## 🧭 Driftsområder – vis bare det eiendommen bruker (`js/driftsomrader.js`)

Ikke alle har både skog, jord og husdyr. Hver eiendom (plan) har derfor tre driftsområder, og alle er på som standard:
- **🌲 Skog:** Bestand, Tiltak, Framskriving, Veier, Skogbrand, Karbon og PEFC.
- **🌾 Jord:** Skifteplan med skifter, gjødsling, plantevern og maskin.
- **🐄 Husdyr:** Dyr og fjøs, husdyrgjødsel, fôr og beite, Mattilsynet og produksjonstilskudd.

Skifteplan og KSL vises når jord eller husdyr er på.

### Menylinja: ett område om gangen, hvert med sitt dashboard (`MENY` i `js/driftsomrader.js`, `js/omrader-ui.js`)

Øverst i panelet velger brukeren område. Menylinja viser bare fanene for området, og hvert område starter på sitt eget dashboard:
- **🌲 Skog** – Skogoversikt (Skogkarakter, Innsikt, nøkkeltall, hogstklasser, neste tiltak), Bestand, Tiltak, Prognose, Veier, Skogbrand, Karbon, PEFC, EUDR, Kommune og Felt.
- **🌾 Jord** – Jordoversikt (areal, vekster, planlagt N og P mot behov, sprøytinger, avvik og hva som må følges opp), Skifter, Gjødsling, Plantevern, Maskin og Krav.
- **🐄 Husdyr** – Husdyroversikt (dyrene, husdyrgjødsel, fosfor per daa, lager, fôrbalanse, rundballer, produksjonstilskudd og avvik), Dyr og fjøs, Gjødsel, Fôr og beite, Mattilsynet og Tilskudd.
- **🏡 Gården** (felles) – Gårdsoversikt (driftsområdene, klimabalanse, aktuelle tilskudd, KSL-avvik, kommende frister, arealfordeling, kommunale planer og Marka), Verdi, Klima, Tilskudd, KSL og Rapporter.

Områdevelgeren ligger som faner øverst i panelet. Planer har fast plass øverst i menylinja, og Nettverk, Spør AI og Data har fast plass nederst (på mobil som ikoner). De ruller aldri bort. Eiendomsnavnet øverst i panelet er en knapp til Planer. Skifteplanens underfaner ligger direkte i menylinja (`skifteplan:gjodsling` osv.), så den interne fanerekka er skjult. Går brukeren til en fane i et annet område (søk, lenke, innsikt), byttes området automatisk. Områder som er slått av under driftsområder, vises ikke i velgeren. Sist brukte område huskes i nettleseren (`skogiq-omrade`). 

Første gang en plan åpnes, spør appen «Hva driver du med?». Den viser hva som faktisk finnes på eiendommen (antall bestand og daa skog, jordbruksareal fra kartet eller skifter, dyr eller driftsbygninger) og foreslår ut fra det. Fanene for områder som er slått av, skjules, også i hurtigmenyen (Ctrl K). Dataene blir liggende. Valget lagres i planen (`S.drift`), følger synkroniseringen og endres med «Tilpass» øverst i Gården › Oversikt. Demo-eiendommen spørres ikke.

Rollen «Skogeier» heter nå «Skogeier/gårdbruker».

## 🌿 Nøkkelbiotop i eller inntil bestandet (`js/mis-bestand.js`)

Øverst i bestandspanelet, i både fullversjonen og SkogIQ Felt, vises et tydelig varsel når en nøkkelbiotop (MiS) eller et BVO ligger i bestandet eller innenfor 25 m, med svaret «Kan hogges: Nei / Delvis / Ja, med hensyn». Andelen av bestandet som er nøkkelbiotop, beregnes med et rutenett av punkter.

| Situasjon | Svar |
|---|---|
| Minst 80 % av bestandet er nøkkelbiotop/BVO, eller bestandet er miljøfigur | **Nei**, etter PEFC kravpunkt 22. Varsler også om planlagt hogst. |
| En del av bestandet (minst 5 % eller 1 daa) | **Delvis**: hogst bare utenfor figuren. Viser daa i figuren og resten. |
| Figuren berører kanten (under 5 % og 1 daa), eller ligger innen 25 m | **Ja, med hensyn**: ikke fell eller kjør inn i figuren, og la en kantsone stå. |

«Vis nøkkelbiotopen i kartet» zoomer til figuren og bestandet. Tiltaksmotoren foreslår ikke hogst i bestand med svaret «Nei», men kan foreslå hogst i bestand der bare en del er nøkkelbiotop.

## ✏ Tegn bestand, traktorvei eller sti (`js/tegn-linje.js`)

Knappen «Tegn» i kartverktøyet åpner en meny med tre valg: **Bestand** (flate, som før), **Traktorvei** og **Sti**. En linje tegnes med klikk langs den, ↶ angrer siste punkt, og den fullføres med dobbeltklikk eller «Fullfør». Punkter nærmere enn 8 m fra en eksisterende vei eller sti festes til den. Traktorveier lagres i `S.veier.veier` (klasse 7, `kilde: 'tegnet'`) og redigeres i Veier-fanen. Stier lagres i `S.veier.stier` og slettes ved å klikke på dem. Tegnede linjer beholdes når traktorveier og stier hentes på nytt fra Kartverket (FKB). Veier og stier ligger i et eget kartlag over bestandsflatene, med en usynlig, bred klikksone.

## 📐 Relaskopmåling (`js/relaskop.js`, `js/relaskop-ui.js`)

Registreringstype i SkogIQ Felt og under Felt i fullversjonen. Brukeren teller trærne som er «inne» per treslag (grensetrær teller en halv), velger relaskopfaktor (1, 2 eller 4 m²/ha per tre) og legger inn overhøyde eller middelhøyde. Høyden må registreres for å få volum: uten høyde gir målingen bare grunnflate, og den brukes ikke til å oppdatere bestandet.

- **Rett i bestandspanelet:** under nøkkeltallene ligger én lukket linje, «📐 Registrer grunnflate og høyde». Åpnet viser den grunnflate (m²/ha) og høyde (m) side om side, over- eller middelhøyde, nytt volum mot planen mens du skriver, og «Lagre». Den kan også bytte til telling med relaskop. Lagringen lager en vanlig relaskopmåling midt i bestandet og spør om bestandet skal oppdateres. Finnes både i fullversjonen og i SkogIQ Felt.
- **Kameramåling i SkogIQ Felt:** knappen «📷 Relaskop + høyde» i kartet og «📷 Mål grunnflate og høyde» i bestandet åpner kameraet med en gang, i en relaskopregistrering der du står (eller i bestandet). Etter tellingen fører «↕ Neste: mål høyden ›» videre til høydemåleren, og «✓ Ferdig – se resultatet» lukker kameraet og viser resultatet i skjemaet, klart til å lagres. Skjemaet har «📷 Mål med kameraet» øverst og telleknappene under.
- **Høydemåler** (`js/relaskop-kamera.js`, `js/relaskop-kamera-ui.js`): «↕ Mål med kameraet» ved høydefeltet, eller «↕ Høyde» i kamerarelaskopet. Brukeren sikter med et trådkors på rotfoten og toppen. Helningen kommer fra telefonens retningssensor og er snittet av de siste 250 ms. Høyden er d · (tan(topp) − tan(rot)), der d er vannrett avstand. Avstanden er enten kjent, målt langs bakken og rettet til vannrett ut fra vinkelen til rotfoten og øyehøyden, eller regnet fra øyehøyden (d = øyehøyde / tan(−rot), bare på flat mark). Snittet av trærne blir overhøyden i skjemaet, og høydene lagres i målingen (`hoydeTrar`). Avstandsvalget lagres i nettleseren (`skogiq-rk-hoyde`).
- **Grunnflate** (m²/ha) = antall × faktor, eller registrert direkte.
- **Volum under bark** ≈ grunnflate × middelhøyde × formtall (gran 0,50, furu 0,48, lauv 0,45) × barkfaktor (0,88–0,89). Middelhøyden er 0,88 × overhøyden når overhøyde er målt.
- **Sammendrag per bestand:** middel av målingene de siste tre årene, med standardfeil og avvik mot planen. Under tre punkter, eller med stor spredning, merkes anslaget som usikkert.
- **Oppdatering:** etter lagring spør appen om bestandet skal oppdateres. Da skrives bestandet først fram til i år, volumet settes til målt volum med takstår i år, og tilveksten beregnes på nytt fra det. Treslagsfordelingen og bonitet (fra overhøyde og alder) kan tas med. Forrige verdier lagres i `b.ekstra.RELASKOP`, og oppdateringen kan angres i bestandspanelet.

## ⚖ Hogstformkalkulator – flatehogst eller lukket hogst (`js/hogstform.js`, `js/hogstform-ui.js`)

Sammenligner nåverdi etter skatt (kr/daa og for hele bestandet) for flatehogst og planting, skjermstillingshogst, gruppehogst og bledningshogst i ett bestand. Åpnes fra kortet «⚖ Hogstform» i bestandspanelet.

- **Modell:** bestandet simuleres år for år i 300 år med kohorter. Jevnaldret skog følger SkogIQs vekstkurve, skalert til dagens volum. Etter selektive inngrep vokser gjenstående trær etter volumet de står med, høyst tilveksten før inngrepet nedskalert, ganget med en vekstfaktor og fratrukket dødelighet. Flatehogst bruker beste omløpstid etter skatt (aldri under PEFCs nedre aldersgrense) og beste hogstår.
- **Skatt:** inntekter × (1 − marginalskatt). Kapitalskogeier har 22 % som standard, næringsdrivende 40 %, og begge kan justeres. Skogkultur dekket av skogfond er 85 % skattefri, som ellers i SkogIQ.
- **Brukerverdier:** rente, skatt, pris- og kostnadspåslag ved lukket hogst, tilskudd til planting, svinn og dødelighet. Per hogstform: uttak, intervaller, foryngelsestid, supplering og tilvekst. Forutsetningene lagres i planen (`S.hogstform`).
- **Resultat:** forskjell i kroner og prosent mot flatehogst, stående volum de neste 100 årene, alle inngrepene og en følsomhetsanalyse (rente, tømmerpris, påslag og eiertype). Det beste alternativet kan legges inn som tiltak.

## 🛡 Datavakt – varsel når datakildene slutter å virke (`verktoy/datavakt.mjs`)

Kildesjekken under ser om tjenestene svarer. Datavakten ser om dataene faktisk kan hentes og tolkes. Den kjører appens egne moduler hver tredje time (`.github/workflows/skogiq-datavakt.yml`):

| Sjekk | Hva |
|---|---|
| Skogbruksplan fra gnr/bnr | Lager planen for Asker 37/1: eiendomsgrense (Kartverket), tidligere skogbruksplan, SR16, MiS, AR5, skifter og vegetasjon (NIBIO), bestand og sammenligning. Antall bestand og flater må være over en nedre grense |
| Datagrunnlaget | Miljødata til PEFC (8 kilder), skogsbilveier (NVDB), traktorveier og stier (FKB), tømmerpriser (SSB) |
| Kommuneanalysen | SR16 og MiS for Utsira |
| Hogstmaskindata | SR16 i et fast utsnitt |
| Drift | SkogIQ-serveren (Railway, `/healthz`) og GitHub Pages |

En sjekk som feiler, prøves én gang til etter et minutt. Eieren får varsel på ntfy (`NTFY_TOPIC`, `NTFY_TOKEN`, samme som Snøvill) når noe slutter å virke, én påminnelse i døgnet så lenge det feiler, og beskjed når det virker igjen. Kjøringen blir også rød i GitHub Actions, med en tabell over alle sjekkene. Testvarsel: kjør jobben for hånd med «Send et testvarsel».

```bash
npm install --prefix /tmp/dv @turf/turf@7.5.1 polygon-clipping@0.15.7
DATAVAKT_PREFIX=/tmp/dv node verktoy/datavakt.mjs            # kjør sjekkene
NTFY_TOPIC=... node verktoy/datavakt.mjs --test-varsel        # testvarsel
```

## 🔎 Ukentlig kildesjekk av lover, satser, standarder og priser (`verktoy/kildesjekk.mjs`, `docs/kildesjekk.md`)

En planlagt oppgave kjører hver mandag morgen. Den sjekker:
- om lover og forskrifter er endret eller opphevet (Lovdata)
- om det har kommet nye tilskuddssatser og ordninger (Landbruksdirektoratet)
- om det har kommet nye versjoner av PEFC- og KSL-standardene
- veiledere fra Mattilsynet og NIBIO
- tømmerpriser fra SSB sammenlignet med standardprisene i appen
- om datakildene appen bruker, svarer
- om noen lenker i appen er døde

Eieren får beskjed om det som er endret, og en pull request med forslag til oppdatering. Ingenting flettes inn automatisk. Detaljer og rutine: `docs/kildesjekk.md`.

## 🐄 Husdyr – dyrehold, husdyrgjødsel og fôrbalanse (Skifteplan › Husdyr, `js/husdyr.js`, `js/husdyr-ui.js`)

For gårder med melkekyr, ammekyr, ungdyr, okser, sau, geit, hest, ponni, alpakka/lama, verpehøner, slaktekylling, kalkun og gris.

- **Dyrehold:** antall dyr per dyreslag (gjennomsnittlig antall, eller produsert per år for slaktekylling, kalkun og slaktegris), måneder innefôring, grovfôr og kraftfôr per dyr og fosfor per dyr. Tomme felt bruker typiske tall, og egne tall overstyrer. Lagres i planen (`S.skifteplan.dyrehold`) og følger synkroniseringen.
- **Husdyrgjødsel:** mengde (tonn/år), N, P og K per dyreslag ut fra normtallene for fosfor per dyr i vedlegg 1 til gjødselforskriften og innholdet i gjødseltypen. Gjødsla deles i det som går til lager og det som havner på beitet.
  - Spredeareal: fosfor per daa på skiftene med vekst sammenlignet med fosforgrensen i gjødselforskriften (fra 2027, strammes inn i 2030 og 2033), og hvor mange daa som trengs.
  - Lager: behov for lagerkapasitet (standard 8 måneder, kan endres) sammenlignet med lageret ditt.
  - **Fordel på skiftene:** foreslår husdyrgjødsel per skifte etter fosforbehovet. Tørr fjørfegjødsel samles på de minste skiftene. Mineralgjødsel for resten foreslås som før under Gjødsling.
  - Funnene (for lite spredeareal eller lager, gjødseljournal over 75 kg P, gjødsel som ikke er lagt inn i planen) vises også under Krav.
- **Fôrbalanse:** behov for vinterfôr, beite og kraftfôr sammenlignet med avlingen fra eng og grønnfôr (minus tap ved konservering), innmarksbeite (utnyttelse) og korn. Viser rundballer, overskudd eller underskudd og hvor mange daa eng som mangler. Forutsetningene kan justeres.
- **Beiteplan:** beiteperioder per skifte (innmarksbeite, eller eng som høstbeite med 25 % av årsavlingen) eller i utmark/fellesbeite, med dyr, antall og datoer.
  - Beitetrykk i hver periode: fôrbehovet sammenlignet med det beitet gir. Over ca. 115 % gir et varsel om nedbeiting.
  - Hvor godt hvert innmarksbeite utnyttes gjennom sesongen. Under 40 % gir et varsel om at graset blir gammelt.
  - Om hele beitesesongen for hvert dyreslag er planlagt.
  - Beite i utmark og høstbeite fra beiteplanen regnes med i fôrbalansen.
  - Beitekart for utmark fra NIBIO (`wms.nibio.no/cgi-bin/beite`): beitelag (grenser og navn), tapsprosent for sau og lam, og sau per km². Kartlagene slås på i beiteplanen eller under Skifter › Kartlag fra NIBIO. Lenke til Rovbase for rovviltskader.
- **KSL for husdyr:** sjekklistene for kapittel 30 Drøvtyggere (inkludert lama og alpakka), 31 Storfe, 32 Småfe, 35 Melk, 40 Svin, 50 Fjørfe, 51 Eggproduksjon, 52 Oppal fjørfe, 53 Slaktekylling, 54 Kalkun, ender og gjess og 70 Hest i næring. De er lest ut av de offisielle PDF-ene fra Stiftelsen Norsk Mat (versjon 2026.3–2026.10), og spørsmål som krever dokumentasjon er merket. Kapitlene krysses av automatisk ut fra dyreholdet (melkeku gir 30, 31 og 35, høner gir 50 og 51 osv.). Kapitler brukeren tar bort, kommer ikke tilbake. Selve sjekklistene er bare på norsk.
- **Plass i dyrerommene:** areal per dyr og hvor mange dyr som står inne samtidig. For slaktekylling, kalkun og slaktegris regnes dette fra antall produsert og antall innsett.
  - § = minstekrav i forskriften: kalv 1,5–2,0 m², verpehøner høyst 9 per m², slaktekylling høyst 36 kg/m² (25 kg uten velferdsprogram), kalkun 38/44 kg/m², purker 2,25 m² og slaktegris 0,80 m².
  - ≈ = vanlig anbefaling der forskriften ikke gir et tall per dyr (ku, sau, geit, hest, alpakka).
  - Dyrerom (fjøs, sauehus, stall, hønsehus) legges inn med areal, driftsform og dyr. Driftsbygninger kan hentes fra landbrukstaksten.
  - Viser om det er nok plass, og hvor mange dyr til det er plass til.
  - Varsel for båsfjøs med storfe: løsdriftskravet gjelder fra 1. januar 2034.
- **🏛 Mattilsynet – husdyrhold og matproduksjon** (`js/mattilsynet.js`, `js/mattilsynet-ui.js`): det Mattilsynet kan be om ved tilsyn, vurdert ut fra dyreholdet. Hvert krav har status (OK, delvis, mangler, avvik) og lenke til forskriften på Lovdata.
  - Virksomhet og rutiner: produsentnummer og registrering, tilsynsrutine (storfe inne og fjørfe minst to ganger daglig), smittevern, egen brønn og melkehenting.
  - Husdyrregisteret: antall registrert mot dyreholdet for storfe, småfe og svin, med dato for siste sjekk. Avvik over 10 % eller sjekk eldre enn ett år gir «delvis».
  - Beredskapsplan for strømbrudd, vann, ventilasjon, alarm, brann og kontakter. For fjørfe og svin kreves alarm og aggregat, og testen skal være ført i tilsynsloggen siste år.
  - Journaler: sykdom og dødelighet (mistanke om smittsom sykdom som ikke er meldt gir avvik), tilsyn og teknisk kontroll, temperatur for melk og egg (melk høyst 8 °C ved daglig henting og 6 °C ellers), vannprøver, fôr (sporbarhet), kadaver og besøkslogg. Hver journal kan lastes ned som CSV.
  - Legemiddeljournalen ligger fortsatt under Krav og frister, og er med i vurderingen og tilsynsmappen.
  - **📁 Tilsynsmappe:** én utskrift med status, dyrehold, plass i dyrerom, rutiner, beredskapsplan, legemiddeljournal (5 år), alle journaler og KSL-kapitlene.
- **Produksjonstilskudd – anslag:** de endelige satsene for søknadsåret 2025 fra Landbruksdirektoratet. Tar med husdyrtilskudd (trinnvis), tilskudd til små og mellomstore melkebruk, driftstilskudd (melk, geitemelk, spesialisert storfe), beite- og utmarksbeitetilskudd (fra beiteplanen), arealtilskudd for grovfôr og korn per arealsone, kulturlandskapstilskudd og avløsertilskudd (høyst 139 100 kr). Arealsonen velges, og regionen for gris og høns hentes fra kommunen. Ikke med: økologisk drift, bevaringsverdige raser, RMP, lam og kje, og tak for antall dyr. Satsene ligger i `PT` i `js/husdyr.js` og må oppdateres hvert år.
- Alle tall per dyr er typiske anslag for norske forhold og bør tilpasses egen drift.

## 🌐 Engelsk språk (`js/sprak.js`, `js/sprak-en.js`)

Norsk er standard. Hele løsningen kan byttes til engelsk – fullversjonen, SkogIQ Felt, rapporter og utskrifter, admin, personvern-, tilbud-, tømmer- og kontrollersidene og innloggingen.

- **Bytte språk:** knappen **EN/NO** i sidemenyen (over tema-knappen), **🌐 Språk / Language** i Om-boksen, under *Mer › Innstillinger* i SkogIQ Felt, og EN-knappen øverst på innloggingssiden. Valget lagres i nettleseren (`skogiq-sprak`), og siden lastes på nytt.
- **Slik virker det:** `js/sprak.js` oversetter teksten på siden mens den vises (tekstnoder, `title`, `placeholder`, `aria-label`, knapper), også i rapport-iframes, utskriftsvinduer og dialoger (`alert`/`confirm`/`prompt`). Tall erstattes med plassholdere ({0}, {1} …), lange tekster deles opp i ledd og setninger, og nøkler med `*` er mønstre. Ordboken (`js/sprak-en.js`, ca. 3 350 oppføringer) lastes bare når engelsk er valgt – norsk er uendret og like raskt.
- **Ikke oversatt:** data fra eksterne kilder (stedsnavn, naturtype- og kulturminnebeskrivelser, plan- og eiendomsnavn), tekst tegnet i kart/3D/VR og svar fra AI-assistenten og SkogIQ-lederen.
- **Nye tekster:** kjør `node verktoy/sprak-samle.mjs <lokal adresse> <bruker> <passord> mangler.json` (klikker gjennom løsningen i engelsk samlemodus og lister tekster som mangler), oversett og bygg ordboken med `node verktoy/sprak-bygg.mjs mangler.json <mappe>` (filer `{indeks: engelsk}` eller `*.ord.json` med `{norsk: engelsk}`).

## 🔎 Egenskapssøk på bestand og tiltak (`js/sok.js`, `js/sok-ui.js`)

Øverst i fanene **Bestand** og **Tiltak** ligger «🔎 Egenskapssøk». Det åpnes også fra kommandopaletten (Ctrl + K → «Egenskapssøk»).
- **Vilkår:** et søk bygges av vilkår, og du velger om alle må stemme eller minst ett.
  - Tall: =, ≠, >, ≥, <, ≤ og mellom.
  - Valg: er, er ikke og er en av.
  - Ja/nei.
  - Tekst: inneholder, er og inneholder ikke.
- **Bestand:** treslag, hogstklasse, bonitet, alder, areal, volum per daa og totalt, treantall, middelhøyde, vegetasjonstype, hogstmoden, skjøtselsbehov (ungskogpleie og tynning), har planlagte tiltak, miljøfigur, kantsone, bestandsnummer, teig og merknad.
- **Tiltak:** type, år, status, prioritet, egen flate og kommentar, og alle bestandsegenskapene («Bestand: …»).
- **Treff:** antall, areal og volum. Bestandslisten viser bare treffene, og tiltakssøket har egen liste. «🗺 Vis i kartet» uthever og zoomer.
- **Lagre søk:** søket lagres i planen (`S.sok`) og følger planen ved synkronisering. De lagrede søkene vises som knapper og kan åpnes og slettes.
- **SkogIQ Felt:** «🔎 Lagrede søk» ligger under **Tiltak** og **Mer**. Å åpne et søk uthever treffene i kartet (magenta), zoomer dit og viser listen. Trykk på et bestand eller tiltak for å gå dit, og «Fjern utheving» rydder.

## 📌 Egne kartlag – GPX, KML, KMZ og GeoJSON (`js/egne-lag.js`, `js/egne-lag-ui.js`)

Under **Data › Egne kartlag** kan du legge inn egne data som kartlag, for eksempel mastefester og traséer fra Statnett eller nettselskapet, stier, poster eller grøfter. GPX-, KML- og KMZ-filer som slippes i den vanlige importen, blir også egne kartlag.

- **Filtyper:**
  - GPX: veipunkter, ruter og spor.
  - KML og KMZ: punkter, linjer, flater, MultiGeometry og gx:Track. Navn, beskrivelse, ExtendedData og farger fra stilene følger med.
  - GeoJSON i WGS84.
- **Grenser:** maks 15 MB og 20 000 objekter per fil.
- **Lagring:** lagene lagres i planen (`S.egneLag`) og følger planen ved synkronisering og i skylagringen.
- **Visning:** hvert lag får eget navn og egen farge og ligger i lagvelgeren (📌). Laget vises også i SkogIQ Felt. Trykk på et objekt for navn og opplysninger.
- **Teknisk:** filene tolkes uten DOM (testes i Node), og KMZ pakkes ut med `DecompressionStream`.

## 🔌 API for integrasjoner (`api-v1.js`, `api-nokler.js`, `api-dok.js`, `js/admin-api.js`)

SkogIQ.ai har et REST-API for andre systemer (regnskap, skogeierandelslag, ERP, GIS). Dokumentasjonen er en OpenAPI 3.1-spesifikasjon på `/api/v1/openapi.json`, og den vises også under **Admin › 📖 API-dokumentasjon** med eksempler, curl og «Prøv API-et».

- **Nøkler:** administrator oppretter en nøkkel under **Admin › 🔌 API-nøkler**. Den gjelder én brukers egne planer, med lesetilgang eller lese- og skrivetilgang. Nøkkelen (`skiq_…`) vises én gang, og bare SHA-256 av hemmeligheten lagres. Nøkler kan trekkes tilbake, og de slettes når brukeren slettes.
- **Bruk:** send nøkkelen som `Authorization: Bearer skiq_…` (eller `X-API-Key`). Grensen er 300 kall i minuttet per nøkkel. Hvert kall logges med tid, nøkkel, metode, sti og status, men ikke innholdet.
- **Lese:** planer, hele planen, eiendom (GeoJSON), bestand (også GeoJSON), tiltak, oppdrag, registreringer, kantsone, Skogkarakter og landbrukstakst.
- **Skrive:** du kan opprette, endre og slette tiltak, endre oppdragsstatus og legge inn feltregistreringer.
  - En endring lagres som en ny versjon av planen i skylagringen og synkroniseres til appene.
  - Send `If-Match` med planversjonen, så får du `409` i stedet for å overskrive andres endringer.

```
curl -H "Authorization: Bearer $SKOGIQ_NOKKEL" https://skogiq-production.up.railway.app/api/v1/planer
```

## 💧 Kantsone 15 m mot bekker, elver og vann (`js/kantsone.js`)

Alle planer får en kantsone på 15 m langs bekker, elver og vann. Kantsonen skal være flersjiktet og normalt urørt, og gjelder all aktivitet i skogen. Grunnlaget er PEFC krav 27 («med utgangspunkt i 10–15 m») og vannressursloven § 11.

**Datakilder:**
- NVE Elvenett (ELVIS, også små bekker)
- NVE Innsjødatabasen
- AR5-vann i planen

Vann rett utenfor eiendomsgrensen tas med, med ca. 60 m margin.

**Beregning:**
- Turf lager bufferen og polygon-clipping slår den sammen.
- Selve vannflatene trekkes fra, og sonen klippes mot eiendommen.
- Resultatet lagres per bestand i `b.kantsone` (daa og andel) og for hele eiendommen i `S.kantsone`.

**Når den hentes:** automatisk når planen vises og mangler kantsone, i fullversjonen og i Felt. En ny plan i Felt får kantsonen med en gang. Kommandoen «Oppdater kantsoner mot vann (15 m)» henter den på nytt.

**30 m i sårbare skogtyper:** PEFC krav 27 krever bredere sone i edellauv-, høgstaude-, storbregne- og sumpskog. Disse vegetasjonstypene i bestandet gir derfor 30 m (`BRED_TYPER`):

| Skogtype | Vegetasjonstyper |
|---|---|
| Edellauvskog | 5a, 5b |
| Høgstaude- og storbregneskog | 4c, 4e, 4f, 6c, 7c |
| Sumpskog | 8c, 8d |

Den brede sonen beregnes bare innenfor slike bestand. Sonen beregnes på nytt når vegetasjonstypen endres. Planer med den gamle 15 m-sonen oppgraderes automatisk.

**Vises:**
- **Kart:** kartlaget «💧 Kantsone 15 m» er på som standard, med tegnforklaring. I Felt er det alltid synlig.
- **Bestandsinfo:** areal, andel og hensyn, i fullversjonen og i Felt.
- **Tiltak:** hint på hogst, markberedning, gjødsling, ungskogpleie, sprøyting og veibygging.
- **Arbeidsordre:** egen seksjon og blått felt i kartet.

**Kontroll:** PEFC krav 27 gir varsel for alle berørte tiltak i bestand med kantsone. Varselet teller også med i Skogkarakteren.

## ＋ Ny skogbruksplan i felt (`js/plan-fra-kart.js`, `js/felt-nyplan.js`)

SkogIQ Felt kan lage skogbruksplan rett fra kartet. Under «Velg plan» finnes to valg:
- **«📍 Der jeg står»** bruker GPS-posisjonen.
- **«✛ Velg i kartet»** bruker korset midt i kartet, eller et trykk i kartet.

**Slik lages planen:**
1. **Eiendommen:** Kartverkets `eiendom/v1/punkt` finner gnr/bnr i punktet.
2. **Grensen:** `eiendom/v1/geokoding` viser grensen, uten festetomter. Eventuelle andre eiendommer i punktet kan velges.
3. **Planen:** lages med samme motor som fullversjonen (`genererPlan`).
4. **Lagring:** planen lagres på mobilen og synkroniseres til skyen når brukeren er innlogget.
5. **Datagrunnlaget** (PEFC-miljødata, NVDB, FKB, SSB) hentes i bakgrunnen og legges inn i planen.

**Testet:** Elverum 15/16 ga 96 bestand og 1 423 daa skog på 13 sekunder.

## 🌲 SkogIQ Skogkarakter (`js/skogkarakter.js`, `js/skogkarakter-ui.js`)

Skogkarakteren viser hvor godt og bærekraftig eiendommen drives. Den står øverst i Oversikt og gir karakter A–E (0–100 poeng), med et stempel. Kriteriene bygger på:
- skogbruksloven og forskrift om berekraftig skogbruk (foryngelse innen 3 år, minst 150/100/50 planter per daa)
- Norsk PEFC Skogstandard (`js/pefc.js`)
- Landbruksdirektoratets kontroll av foryngelse og miljøhensyn

| Område | Vekt | Indikatorer |
|---|---|---|
| 🌱 Foryngelse og skogkultur | 25 % | Foryngelse innen 3 år etter hogst, ungskogpleie i tide, tetthetsklasse a |
| ✅ Oppfølging av tiltak | 20 % | Tiltak med passert frist som er utført (vektet etter prioritet), etterslep over 2 år, planens alder |
| 🦋 Miljøverdier | 25 % | PEFC-krav 13, 16, 19, 20 og 22–30, miljøfigurer urørt, S1-konflikter med rødlistede arter |
| 📈 Langsiktig produksjon | 15 % | Hogst siste 10 år mot bærekraftig flateuttak, PEFC-krav 15 (nedre alder), overmoden skog |
| 📋 Dokumentasjon | 10 % | PEFC-krav 3, PEFC-sjekkliste før hogst, planen ajourført etter hogst |
| 🛡️ Skog- og skaderisiko | 5 % | Registrerte skader fulgt opp |

**Karakterskala:** A ≥ 85, B ≥ 70, C ≥ 55, D ≥ 40, E under 40.

**Ukjente indikatorer:** gir ikke minuspoeng. Datadekningen vises, og under 50 % er karakteren foreløpig.

**Forbedringer:** «Slik øker du karakteren» viser hver forbedring med poengene den er verdt, og lenker til bestandet. Tiltak som bare gir mer data, står i en egen liste.

**Lagring:** ett øyeblikksbilde per år lagres i `S.skogkarakter.historikk`.

**Personvern:** karakteren er en egenvurdering. Den beregnes i nettleseren, vises bare for eieren og brukes ikke til sammenligning. Den deles bare når eieren selv skriver ut karakterbeviset eller laster ned stempelet (SVG). Dette er personvernerklæring 1.8 (krever ny godkjenning) og DPIA R15.

## 🗺️ ØK-kart med høydekurver (`js/ok-kart.js`)

Bakgrunnskartet «ØK-kart med høydekurver (N5)» er Kartverkets N5 Raster, etterfølgeren til Økonomisk kartverk 1:5000. Det har høydekurver med 5 m ekvidistanse, eiendomsnummer og bygninger. I tillegg finnes «ØK førsteutgave (historisk)», de skannede førsteutgavene med gamle bonitetsmerker. Begge ligger i fullversjonen, og N5 også i SkogIQ Felt.

**Projeksjon:** tjenesten (`wms.n5raster2`) svarer bare i UTM (EPSG:25832–25835), ikke i Web Mercator. Hver kartflis hentes derfor i sin UTM-sone og rettes inn på et lerret med en affin transformasjon ut fra tre hjørner.

**Visning:** på ØK tegnes bestandsfargene med 50 % dekning, slik at høydekurvene synes.

## 🏡 Landbrukstakst – beregnet (`js/landbrukstakst.js`, `js/landbrukstakst-ui.js`)

Beregnet verdivurdering av hele landbrukseiendommen under **Verdi**. Metoden følger konsesjonsloven §§ 9 og 9a og rundskrivene M-1/2021 og M-3/2002: hver del verdsettes for seg.

**Delene:**
- **Skog:** avkastningsverdi med 4 % per bestand (`skogTakst`), justert slik takstmenn regner:
  - **Utnyttelsesgrad**, standard 80 % (Glommen Mjøsens veiledende tabell forutsetter 80 %). Nettoen per m³ ganges med graden.
  - **Faste kostnader**, standard 10 kr/daa per år, kapitalisert med 4 %.
  - **Hogstmoden skog** fordeles jevnt over flere år: høyst 10 % av skogarealet per år og høyst 10 år.
  - Planlagt veivedlikehold trekkes fra.
  - Kalibrert mot Glommen Mjøsen Skog. En normalskog av god middels bonitet (G14) gir ca. 3 800 kr/daa, mot deres ca. 4 000 kr/daa (4 %, 2023). Uten justeringene ble skogverdien 1,4–1,8 ganger for høy.
- **Fulldyrka, overflatedyrka og innmarksbeite:** arealer fra AR5, som kan overstyres. Verdien er årlig netto per daa ÷ 4 %, med valgfri rasjonaliseringsgevinst. Standard er 140, 90 og 40 kr/daa per år.
- **Utmark, jakt, fiske og rettigheter:** årlig netto ÷ 4 % pluss skjønnsbeløp.
- **Bygninger:** kostnadsverdi = BTA × nybyggpris × restverdi × tilstand × bruksverdi.
  - Restverdien går ned lineært over levetiden, men aldri under 10 %.
  - Renovering gir yngre effektiv alder.
  - Standardpriser og levetid: våningshus 22 000 kr/m² og 80 år, driftsbygning 9 000 kr/m² og 50 år. Prisene er kalibrert mot en ekte landbrukstakst og kan overstyres, med skjønnsverdi per bygning.
- **Boverdi:** høyst 1,5 mill. kr. Fradrag for borett eller kår.

**Varianter:**
- Konsesjonsverdi / markedsverdi (salg, skifte, lån).
- Odelstakst (verdi ved fritt salg med landbruksformål).
- Åsetestakst (uten boverdi, med et skjønnsmessig fradrag på 20 % som standard).

**Vurderinger:**
- **Priskontroll:**
  Reglene følger konsesjonsloven § 9 a slik den er endret ved lov 6. juni 2025 nr. 27 (i kraft 1. juli 2025), kontrollert mot Lovdata:
  - Ubebygd eiendom til landbruksformål har alltid priskontroll, også ren skog.
  - Bebygd eiendom har priskontroll bare med mer enn 35 daa fulldyrka/overflatedyrka jord eller mer enn 500 daa produktiv skog. Unntaket er brukbart bolighus og pris under 3,5 mill. kr (forskrift).
  - Appen nevner bindende forhåndsuttalelse om pris (§ 9 a annet ledd) og at selgeren bærer risikoen ved for høy pris (§ 15 a).
- **Konsesjonsplikt og boplikt:** etter § 4 første ledd nr. 4 og § 5.

**Bygninger fra Kartverket** (`js/bygninger.js`): knappen «🏛 Hent bygninger fra matrikkelen» henter åpne data, uten innlogging.
- **Matrikkelen – bygningspunkt (WFS):** stående bygninger innenfor eiendomsgrensen, med bygningsnummer, bygningstype (NS 3457) og SEFRAK.
- **Grunnflate:** måles i kartbildet fra FKB-Bygning (WMS, 0,1 m per piksel). Appen teller fylte piksler som henger sammen med bygningspunktet, avgrenset av bygningens boks fra GetFeatureInfo, slik at sammenbygde naboer skilles.
- **Typer i taksten:**
  - Første bolig blir våningshus, neste kårbolig.
  - 241 blir driftsbygning, 181 og 249 redskapshus/garasje, lagerbygg blir lager.
- **BTA** anslås som grunnflate × etasjefaktor: bolig 1,6, driftsbygning 1,3, ellers 1,0.
- **Byggeår** finnes ikke i åpne data. SEFRAK-bygg får 1890. Mangler byggeåret, regnes 50 % restverdi til det fylles inn (lenke til seeiendom.no).
- **Ny henting** lager ikke duplikater (samme bygningsnummer). Høyst 40 bygninger per henting.

**Rapport:** utskriftsvennlig takstrapport merket «Beregnet verdivurdering – ikke en sertifisert takst».

**Lagring:** dataene ligger i `S.takst`. Personvernerklæringen er versjon 1.7.

## 🪵 Stolpepotensial (`js/stolpe.js`, `js/stolpe-ui.js`)

Finner furubestandene der det sannsynligvis står stolpetrær. Gran telles ikke.

**Kravene til stolpevirke** (fra skogeierlagene, med den opphevede målingsforskriften fra 1974 som rettesnor):
- Lengde 8–24 m, rotstokk.
- Diameter under bark: 17,5–48 cm i rot og 13–35 cm i topp.
- Rett, uten krok og sleng. Ingen gankvist eller grov kvist. Fri for råte og føyrer.
- Saktevoksende furu.
- 5–10 % av furutrærne blir stolper. Pris ca. 600–1 400 kr/m³.

**Poeng (0–100, 0–5 stjerner):**
- Furuandel: minst 60 %.
- Overhøyde: minst 16 m, fra 20 m gir lange stolper. Kilde er SR16, ellers middelhøyde × 1,1 eller vekstmodellen.
- Middeldiameter: 20–40 cm. Kilde er SR16, ellers beregnet fra middeltreet med formtall 0,45.
- Bonitet: F8–F14.
- Alder: helst over 80 år.
- Hogstklasse: IV–V.
- Avstand til bilvei.

Miljøfigurer utelates. Anslaget er antall stolper, m³ og merverdi mot furu-tømmerprisen.

**Appen:**
- **Kart:** knappen «🪵 Stolper» gir toppliste med markører.
- **Bestand:** kort i bestandsinfoen.
- **Tiltak:** hint på hogsttiltak.
- **Be om stolpebefaring:** melding i chatten til innkjøperne i nettverket, eller e-post. Kjøpere nevnes ikke ved navn, bare som «stolpekjøper».
- **Felt:** «🪵» gir lista. Kategorien «Stolpetre» har sjekkliste (rett, kvist, råte, dimensjon) og antall trær.

**Data:** SR16-overhøyde og middeldiameter lagres nå som `OVERHOYDE` og `MIDDELDIAMETER` når planen lages. Demoplanen har fått realistiske høyder for eldre skog.

## 🎄 Juletresjekken (`js/juletre.js`) – 15. november til 23. desember

En sesongfunksjon som viser hvor på eiendommen det er lettest å finne et fint juletre. Den skrus på automatisk 15. november hvert år og av på julaften, 24. desember (`erJuletid`). Da vises knappen «🎄 Juletrær» i kartverktøyet og «Juletresjekken» i kommandopaletten.

**Hva er et fint juletre?** Det finnes ingen norsk standard med tallgrenser.
- Norsk Juletre gir råd om valg av tre: symmetrisk med jevn, rund omkrets, tett barnål og jevne greiner, naturlig forhold mellom bredde og høyde, rett stamme med én topp, jevn avsmalning og ingen døde greiner.
- Dansk sortering (Prima/standard) krever i tillegg at toppskuddet er minst 25 cm på trær over 1,5 m.
- Begge kildene er lenket i appen.

**Juletrescore per bestand** (0–100 poeng, 1–5 stjerner), med begrunnelse:

| Faktor | Beste verdi | Lavere poeng |
|---|---|---|
| Middelhøyde | 1,5–5 m (mange trær på 1,5–3 m) | Mindre eller større trær. HK IV–V og over 8 m er uegnet. |
| Treslag | Gran | Furu er nest best. Lauv gir ikke juletrær. |
| Bonitet | Moderat, G8–G14 (tette, kompakte trær) | Høy bonitet gir lange skudd og glisne trær. |
| Treantall | 150–500/daa (lys rundt trærne gir grønne greiner helt ned) | Svært tett eller glissent |
| Bilvei | Under 150 m | Lengre å bære |

Ekstra:
- Bonus når ungskogpleie er planlagt, siden treet skulle ut uansett.
- Miljøfigurer og nøkkelbiotoper utelates.

**Visning:**
- Panel med topplisten (klikk for å gå til bestandet).
- 🎄-markører med nummer i kartet.
- Et nissetips og et kort snøfall. Snøfallet vises ikke når nettleseren er satt til redusert bevegelse.
- Har planen ingen gode steder, vises «det nærmeste du kommer».
- Påminnelse om at man bare kan hogge på egen eiendom eller med grunneierens tillatelse.

**SkogIQ Felt** har en rund 🎄-knapp blant kartknappene (i samme periode). Den åpner topplisten i arket, med 🎄-markører i kartet, nissetips og snøfall. Trykk på et bestand for å åpne det. Avstand til bilvei er ikke med i Felt, så den faktoren regnes som ukjent.

## Kommuner i Nettverk (`js/kommunevelger.js`)

**Innkjøpere og entreprenører** oppgir hvilke kommuner de opererer i. Det er påkrevd:
- Mangler kommuner, kommer dialogen «Hvor opererer du?» ved innlogging (etter vilkår og roller). Den kan ikke lukkes uten å lagre eller logge ut.
- Kommunene kan endres i Min profil og direkte i Nettverk («📍 Du opererer i … Endre»).

**Skogeiere** ser i katalogen bare innkjøpere og entreprenører som opererer i minst én av kommunene der skogeieren har skog. Skogkommunene samles fra:
- planene i skyen (`meta.kommunenr`, eller navn for eldre planer)
- planene på enheten og den åpne planen
- profilen (`profil.kommuner` og kommunefeltet)

Er ingen kommune kjent, ber Nettverk skogeieren lage en plan eller legge til kommuner. Eksisterende koblinger vises uansett.

**Treff:** kommunenummeret avgjør, så Våler i Innlandet (3419) er ikke Våler i Østfold (3114). Navn brukes bare for eldre planer uten nummer. Aktører uten kommuner vises ikke i katalogen.

**Velgeren:**
- søk med forslag; uten aksenter og på nummer fungerer også
- piltaster og Enter
- «+ Hele fylket …»
- valgte kommuner som brikker med ×, og «Fjern alle»
- Kommunelisten (357 kommuner og 15 fylker) hentes fra Kartverkets åpne kommuneinfo og huskes i 30 dager.
- Skriver brukeren før listen er hentet, søkes det når den kommer.

**Lagring:** `profil.kommuner = [{ nr, navn }]`, renset på serveren (fire siffer, unike og sortert). Katalogkortene viser «📍 Elverum, Løten …».

## Profilbilde (`profilbilde.js`, `js/profilbilde-ui.js`)

Under **Min profil** kan brukeren velge et bilde («📷 Last opp bilde», på mobil også med kameraet), bytte det eller fjerne det. Bildet er valgfritt.

**Hvor bildet vises:**
- i Nettverk: katalogen, «Mine innkjøpere/entreprenører/skogeiere», forespørsler og chat
- i Min profil og på profilknappen i sidemenyen

**I nettleseren:** bildet beskjæres til et kvadrat (midten) og skaleres til 320 px JPEG før opplasting, typisk 5–30 kB.

**På serveren:**
- Bare JPEG, PNG og WebP godtas, og typen avgjøres av filhodet. SVG og andre filer avvises.
- Høyst 400 kB.
- Bildet lagres som `/data/profilbilder/<tilfeldig id>.bin`, og id-en ligger i profilen (`profil.bilde`).
- Ved bytte eller fjerning slettes det gamle bildet med en gang.

**Tilgang:**
- `GET /api/bilde/<id>` krever innlogging, og id-en er tilfeldig.
- Bildene hentes med `fetch` og vises som blob-URL, så det virker også på GitHub Pages.
- Svaret har `nosniff`, en streng CSP og `Cache-Control: private`.

**Personvern:**
- Bildet slettes sammen med kontoen.
- Det er med i «Last ned mine data» og i sikkerhetskopien.
- Det er tatt inn i personvernerklæringen (versjon 1.5) og DPIA-en.

## Nettverk og chat (💬 Nettverk, `nettverk.js` og `js/nettverk-ui.js`)

Skogeiere kobler seg til innkjøpere, entreprenører og rådgivere, og partene chatter direkte i SkogIQ.ai.

**Rådgivere** (`radgiver`):
- **Profil:** i Min profil oppgir rådgiveren én eller flere rådgivertyper (`RADGIVER_TYPER` i `auth.js` og `js/innlogging.js`: skogbruk, landbruk, regnskap, revisjon, skatt og økonomi, juss, bank og finansiering, forsikring, annet). Rådgiveren skriver også en kort beskrivelse av hva hen hjelper skogeiere og gårdbrukere med.
- **Synlighet:** rådgiveren velger selv om skogeiere og gårdbrukere kan finne hen og be om kobling (`profil.radgiver.synlig`). En skjult rådgiver vises ikke i katalogen, og skogeiere kan ikke be om kobling (403). Rådgiveren kan fortsatt invitere kundene sine med e-post.
- **Flere rådgivere:** en skogeier kan knytte seg til flere rådgivere, som står under «Mine rådgivere».
- **Kommuner** er valgfritt. Uten kommuner vises rådgiveren i hele landet, også for skogeiere uten kjente kommuner.
- **Rådgivere som var registrert fra før,** og nye rådgivere, må fylle inn opplysningene i en dialog ved innlogging (`sporRadgiver`, `radgiverMangler`). Dialogen kan ikke lukkes uten å lagre eller logge ut.
- **Tilbudsforespørsler** går bare til innkjøpere og entreprenører, ikke til rådgivere.

**Velkomst ved innlogging:**
- Skogeiere ser hvor mange innkjøpere og entreprenører som finnes i løsningen, og hvor mange de er koblet til.
- Aktører ser hvor mange skogeiere de har.
- Alle ser uleste meldinger og nye forespørsler, med knappen «Åpne nettverket».

**Fanen Nettverk:**
- **Statistikk:** innkjøpere, entreprenører og skogeiere.
- **Forespørsler:** innkommende med «Godta» og «Avslå», og utgående med «Trekk».
- **Skogeier:**
  - «Mine innkjøpere» og «Mine entreprenører»
  - søk i katalogen etter navn, firma eller kommune
  - «＋ Innkjøper» og «＋ Entreprenør» for å be om kobling
- **Innkjøper og entreprenør:**
  - «Mine skogeiere»
  - invitasjon av skogeier med e-postadressen skogeieren bruker i SkogIQ.ai; aktører kan ikke bla gjennom skogeiere
- **Chat per aktiv kobling:**
  - bobler, dato-skiller og «lest»
  - Enter sender, Shift + Enter gir ny linje
  - oppdateres hvert 4. sekund mens chatten er åpen
- **Merke på fanen** med uleste meldinger og forespørsler. Oversikten hentes hvert minutt, og nye meldinger varsles.

**Server** (`/api/nettverk`, krever innlogging og registrering):
- **Katalog:** viser navn, foretak, kommune og roller, aldri e-post. Sperrede brukere er skjult.
- **Koblinger:** Den andre parten må godta. Ber begge om det samme, godtas koblingen automatisk. Begge kan avslutte, og da stenges chatten.
- **Meldinger:** høyst 2000 tegn, 30 per minutt per bruker og 2000 per kobling. Lest-markør per bruker.
- **Lagring:** i `NETTVERK_FIL`, ellers `nettverk.json` ved siden av `BRUKER_FIL` (Railway-volumet). Når en bruker slettes, slettes også koblinger og meldinger.

## Roller (Skogeier, Entreprenør, Innkjøper, Rådgiver/regnskapsfører, Offentlig)

Hver bruker har én eller flere roller, lagret i profilen som `profil.roller`. Gyldige nøkler er `skogeier`, `entreprenor`, `innkjoper`, `radgiver` (Rådgiver / regnskapsfører – skogfaglig rådgiver, regnskap, skatt) og `offentlig` (`BRUKERROLLER` i `auth.js`). Testene sjekker at registreringen, rolledialogen, admin, Nettverk og KI-konteksten har samme liste.
- **Registrering:** Rollen er obligatorisk. Skjemaet har fem avkrysningskort, og serveren avviser registrering uten gyldig rolle med 400. Ukjente verdier fjernes, og duplikater slås sammen.
- **Brukere uten rolle:** Etter innlogging (`/api/meg` gir `roller: []`) viser `innlogging.js` en enkel dialog. Den kan ikke lukkes med Esc. Rollen er forhåndsvalgt ut fra den eldre enkeltrollen («bonde» og «skogeier» gir Skogeier, «entreprenør» gir Entreprenør). Dialogen vises i alle sider som laster `innlogging.js` (appen, SkogIQ Felt og kontroller-siden).
- **Min profil:** Rollene vises som avkrysningskort. Minst én må være valgt, og andre profilendringer beholder rollene.
- **Admin:** antall brukere per rolle og «uten rolle», og rollene som merker på hver bruker.
- **Spør AI:** Rollene tas med i konteksten om brukeren.

Den eldre enkeltrollen `profil.rolle` beholdes for bakoverkompatibilitet, men vises ikke lenger.

## Måleverktøy i kartet (📏 Mål, `js/maaling.js` og `js/maaling-ui.js`)

«Mål» i verktøylinjen over kartet, eller «mål» i kommandolinjen.
- **Lengde:** total lengde og lengden på hvert strekk, vist i kartet.
- **Areal og volum:** areal (daa, m² og ha) og omkrets. Når flaten lukkes, vises også:
  - **stående volum** innenfor flaten, totalt og per daa skog
  - fordeling på **gran, furu og lauv**, som søyle og tabell
  - areal utenfor bestandene
  - volum i miljøfigurer
  - bestandene flaten dekker, med areal, andel av bestandet og m³; et trykk åpner bestandet

**Slik brukes det:**
- Verdiene oppdateres mens du tegner (strikk og verdi ved markøren).
- Flaten lukkes ved trykk på første punkt, med dobbeltklikk eller med «Ferdig».
- Punktene kan dras etterpå.
- «Kopier» legger resultatet som tekst på utklippstavlen.
- Hurtigtaster: Enter fullfører, Backspace angrer siste punkt, Esc avslutter.
- På mobil er panelet kompakt under verktøylinjen, og arket senkes.

**Volum:**
- Volumet er bestandets volum i dag (`volumDaa`, framskrevet) ganget med overlappet. Overlappet beregnes nøyaktig med polygon-clipping i UTM33.
- Fordelingen på treslag følger bestandets `treslagAndel` når den finnes, ellers hovedtreslaget. Panelet sier hvilken fordeling som er brukt.

**Treslagsandeler (`treslagAndel`):**
- Importerte planer: tas vare på fra GRAN_PST, FURU_PST og LAUV_PST.
- Planer laget fra SR16: arealvektet etter SR16-skogtype (barblanding 50/50, blanding bar/lauv 25/25/50).
- Eldre planer har bare hovedtreslag, til de lages på nytt.

## Be om tilbud – den enkle veien (📨, `js/tilbud-hurtig.js`)

En veiviser i tre steg lar skogeieren få pris på en jobb uten å sette seg inn i oppdrag og tilbudsfaner.

**Steg:**
1. **Hva skal gjøres?** Velg tiltakstype. Bestandene med planlagt tiltak (ikke utført og ikke i et aktivt oppdrag) vises med areal og volum, og årets og neste års tiltak er krysset av. Valgfri melding til utføreren.
2. **Hvem skal gi tilbud?** Skriv firma og e-post eller mobil, eller velg aktører som er brukt før (`S.leverandorer`). Hjelpeteksten sier hvem som vanligvis gjør jobben.
3. **Frist og send.** Svarfristen er satt til 14 dager, og arbeidsperioden er valgfri. Kontakten fylles ut fra profilen eller forrige forespørsel.

**Etter sending:**
- Oppdraget lages automatisk.
- Forespørselen sendes med standardvalgene for typen: prisform, seriøsitetskrav og betaling (`nyForesporsel`).
- Hver mottaker får knapper for e-post, SMS eller «Kopier lenke».
- Svarene kommer inn i oppdraget under Utfører, med sammenligning og tildeling som før.

**Hvor den åpnes:** Tiltak-fanen («📨 Be om tilbud» øverst og på hvert tiltak), oppdragslisten og kommandolinjen («tilbud»). Starter man fra et tiltak som allerede ligger i et oppdrag, åpnes det oppdragets Utfører-fane.

**Mine tilbudsforespørsler** står øverst i Tiltak › Oppdrag og i kommandolinjen («mine tilbud»):
- **Hver forespørsel viser:** mottakerne, hvor mange som har åpnet og svart, svarfristen (merket hvis den er passert) og status.
- **Nye svar:** Svarene hentes automatisk når listen vises (høyst hvert andre minutt), eller med «Hent svar». Svar du ikke har sett i oppdragets Utfører-fane, merkes «nytt», også på fanen Oppdrag.
- **Ferdig:** «Ferdig – se forespørselen» i veiviseren åpner oppdraget i Utfører-fanen.

## Kart som PDF for utskrift (`js/kartpdf.js`)

I Kartbilde-panelet kan du velge «PDF for utskrift» i stedet for georeferert bilde. Du drar ut en rute og velger papir (A4/A3), retning (etter ruta, stående eller liggende), målestokk og bakgrunn. Disse er valgfrie på arket: tittel (standard er eiendomsnavnet), målestokk, tegnforklaring og nordpil.

- **Målestokk:** «Tilpass ruta» velger den minste standard målestokken (1:500 … 1:100 000) der hele ruta får plass i kartrammen (`tilpassMalestokk`). Utsnittet legges midt i ruta (`kartUtsnitt`). Den blå rammen i kartet viser nøyaktig hva som kommer med.
- **Kartbildet:** tegnes på samme måte som det georefererte bildet (se «Det du ser i kartet» under), i 200 dpi i UTM. Ved svært store ark senkes dpi så bildet holder seg innenfor nettleserens grense.
- **Arket:** `lagKartPdf` skriver en PDF uten avhengigheter: kartbildet som JPEG (DCTDecode) i en ramme, og vektortekst og -grafikk (Helvetica, WinAnsi med æøå). Det gir skarp tekst ved utskrift. Under kartet er strekmålestokk med målestokkstall, tegnforklaring i kolonner og nordpil (rutenettnord, siden kartet er i UTM). Nederst står koordinatsystem, kilde og dato.
- **Tegnforklaring:** følger «Farg etter» (`fargePoster` i `app.js`, som også bygger tegnforklaringen i kartet), pluss bestandsgrense og eiendomsgrense, og en egen del per kartlag som er med (`kartlagLegende` i `app.js`). Fargene blandes med hvitt etter gjennomsiktigheten i kartet. En overskrift står aldri alene nederst i en kolonne (`legendePlass`).

### Det du ser i kartet (felles for bilde og PDF)

Bildet tegnes fra kartlagene som er slått på i Leaflet-kartet (`kartlagListe` i `kartbilde-ui.js`), ikke fra planen. Navnene kommer fra lagvelgeren og `kartlagInfo()` i `app.js`; lag uten navn samles som «Andre kartlag». Brukeren kan krysse av hvilke lag som skal med.

- **Rekkefølge:** etter kartets pane (z-indeks), og innenfor en pane i den rekkefølgen lagene ble lagt til – som i kartet.
- **WMS-lag** (SR16, AR5, markfuktighet, naturtyper, arealplaner …) hentes rett i UTM med lagets egne parametre (`wmsUtmUrl`). Støtter ikke tjenesten UTM, brukes kartflisene.
- **Fliser og egne flislag** (ØK-kart, trehøyde, satellitt) hentes i Web Mercator med lagets egen `getTileUrl`/`createTile` og regnes om til UTM med gjennomsiktighet (`omprojiser` med `alfa`). Lagets gjennomsiktighet og CSS-filter brukes som i kartet.
- **Flater, linjer og punkter** tegnes med stilen de har i kartet (farge, strekbredde, stipling, fyll). SVG-skravur (MiS, myr, impediment) tegnes fra de samme mønstrene.
- **Etiketter og merker** (bestandsnummer, teignavn, ikoner) tegnes med teksten, skriften og fargen de har i kartet.
- **Bakgrunn «Som i kartet»:** topografisk, gråtone og flyfoto hentes rett i UTM (skarpere). Andre grunnkart tegnes fra kartlaget.
- Tillater en tjeneste ikke bruk i bilde (CORS), hoppes laget over, og brukeren får beskjed.
- Kulturminner fra Riksantikvaren tillater ikke CORS. De hentes derfor via serveren (`/api/kulturminner/wms`, `kulturminne-proxy.js`). Serveren slipper bare gjennom kartbilder (GetMap, PNG, høyst 2048 × 2048) av de tre kulturminnelagene og bygger parameterne på nytt. Bildene bufres 15 minutter i minnet, og det er en grense per IP. `KULTURMINNER=0` slår det av.

Skriv ut i 100 % (ikke «tilpass til side»), så stemmer målestokken.

## Georeferert kartbilde (`js/kartbilde.js`, `js/kartbilde-ui.js`)

«Kartbilde» i verktøylinja over kartet eksporterer et utsnitt av kartet som georeferert JPG. Dra ut en rute i kartet, med musa eller fingeren. Velg så bakgrunn, oppløsning, koordinatsystem og innhold, og last ned en ZIP med:

- `navn.jpg` – bildet
- `navn.jgw` – verdensfil: pikselstørrelse og koordinaten til midten av pikselen øverst til venstre
- `navn.prj` – projeksjonen (ESRI-WKT), som ArcGIS bruker
- `navn.jpg.aux.xml` – projeksjonen med EPSG-kode, som GDAL og QGIS bruker
- `LES_MEG.txt` – koordinatsystem, utsnitt, oppløsning, kilder og hvordan filene brukes

Detaljer:

- **Koordinatsystem:** Bildet lages i EUREF89 UTM 32, 33 eller 35 (EPSG:25832/25833/25835). Sonen foreslås etter lengdegraden.
- **Utsnitt:** Ruta i kartet er Web Mercator. Bildet dekker den omsluttende UTM-boksen, rundet utover til hele piksler.
- **Bakgrunn:**
  - Kartverkets WMS: topografisk kart og gråtone, hentet direkte i UTM i ruter på opptil 4096 piksler.
  - Esris flyfoto: kartflisene (Web Mercator) hentes seks om gangen og regnes om til UTM i nettleseren (`omprojiser`). Omregningen er nøyaktig i et rutenett hvert 16. piksel og interpoleres imellom, med bilineær fargeinterpolasjon. Den gjøres i striper på 256 rader, så minnebruken holder seg nede. Esris eksporttjeneste ble ikke brukt, fordi den ga tidsavbrudd på store og detaljerte bilder.
  - Hvit bakgrunn.
  - Kartverkets ruter hentes fire om gangen.
- **Oppløsning:** 0,25–10 m per piksel. Den fineste som gir et bilde under 16 millioner piksler og 12 000 piksler per side, velges automatisk. Det er grensen mobilnettlesere klarer.
- **Innhold:** Bestand farget som i kartet (etter valget i «Farge etter»), bestandsnummer og eiendomsgrense. Alt tegnes i nettleseren med samme omregning som verdensfila. Kilden står nederst til høyre i bildet.

## Lister og kart henger sammen

Holder du musepekeren over et bestand i en tabell eller liste, utheves bestandet i kartet med blå kant. Det gjelder blant annet bestandstabellen, tiltakslisten, forslagene og flere av rapportene. Holder du musepekeren over et bestand i kartet, utheves radene for bestandet i listene. Listene finner bestandet gjennom attributtene i `BESTAND_ATTR` i `js/app.js`. Nye lister bør bruke `data-bestand="<bestand-id>"`. På berøringsskjerm brukes «Kart»-knappene.

## Foryngelse etter hogst ved ajourføring (`js/foryngelse.js`)

Når planen ajourføres fra satellitt eller hogstmaskindata, lager SkogIQ de skogkulturtiltakene som passer best på den hogde flaten, helt fram til og med ungskogpleie:

- **Markberedning:** flekker per daa og totalt. Det lages om lag 20 % flere flekker enn planter, rundet opp til nærmeste 10, så planteren kan velge de beste plantestedene. Flekkene skal ha minst 20 × 20 cm mineraljord.
  - Hogd om sommeren: markberedning samme høst. Hogd fra september (dato fra hogstmaskinen): våren etter.
  - Ingen markberedning på organisk jord (vegetasjonstype 8b–8d).
  - PEFC-avstander til bekk, kulturminne og sti står i begrunnelsen.
- **Planting:** treslag, planter per daa og totalt, året og fristen.
  - Treslaget følger voksestedet og råten (`treslagValg`).
  - Plantetallet følger bonitet og markberedning (`plantetallVoksested`), med avgang regnet inn.
  - Fristen er foryngelsesplikten: tre år etter hogsten. Er den passert, plantes det straks, med prioritet 1.
  - Begrunnelsen har plantetype, beskyttelse mot snutebiller og suppleringsgrense.
- **Ungskogpleie:** året når ungskogen er om lag 2,5–3 m (etter treslag og bonitet), senest tre år etter, og treantallet det pleies ned til.
- **Bjørk på svak bonitet:** lett markberedning for naturlig foryngelse, og ungskogpleie.
- **Eldre hogst som alt er ungskog** (hogstklasse II fra satellitt): bare ungskogpleie.
- **Marka:** markaforskriftens krav til markberedning og planting står i begrunnelsen.

Brukeren velger i satellittpanelet eller i Tiltak-fanen om tiltakene legges rett inn i planen (`S.foryngelseModus = 'auto'`), eller foreslås og må bekreftes. Bekreft er standard.

- Forslagene ligger i `S.tiltaksforslag`. De vises i kortet «Foryngelse etter hogst» i Tiltak-fanen, med «Legg til» og «Forkast» per tiltak eller for alle.
- Tiltaksmotoren legger ikke inn egen foryngelse for et bestand mens forslag venter.
- Motorens gamle, planlagte foryngelse for bestandet erstattes når de nye tiltakene legges inn.
- Fra hogstmaskindata er linjene i forhåndsvisningen bekreftelsen. De valgte tiltakene legges rett inn.
- Tallene regnes for bestandet slik det blir etter deling og sammenslåing med like naboer.
- Angre ajourføringen fjerner også forslagene.
- Bestand med forslag som venter, har grønn stiplet kant i kartet. «🗺 Vis i kartet» zoomer til dem.
- Oppdrag laget av tiltakene får flekker, plantetall, treslag og treantall etter pleie fra tiltakene. Har bestandene ulike tall, brukes snittet veid med arealet.

## Ajourføring av planen fra hogstmaskindata (Data › 🔄 og Oppdrag › Maskin)

Hpr-fila fra hogstmaskinen (StanForD 2010) brukes til å ajourføre skogbruksplanen. Brukeren har kontroll hele veien: SkogIQ lager et **endringsforslag per bestand**, viser det i kartet, og ingenting endres før brukeren trykker «Bruk valgte endringer».

**Hogd flate** (`hogdFlate` i `js/ajourforing.js`):
- Hogd flate bygges i et rutenett på 5 m, med 7 m rundt hver stammeposisjon.
- Hull mellom stikkveger tettes, øyer under 300 m² fjernes og hull under 600 m² fylles.
- Flaten slås sammen til polygoner med polygon-clipping og forenkles.

**Forslaget for hvert bestand** (`lagForslag`):
- **Hogsttype:** Over 55 % av volumet tatt ut på den hogde delen regnes som flatehogst, ellers tynning. Mangler volum, brukes planlagt tiltak.
- **Grenser:**
  - **Del bestandet:** hogd del ∩ bestand blir nytt bestand (nytt nummer), og resten beholder nummer, egenskaper og planlagte tiltak.
  - **Oppdater hele bestandet:** brukes når mer enn 85 % er hogd, eller når delen eller resten blir under 1 daa.
  - **Ikke endre.**
- **Egenskaper før → etter:**
  - Flatehogst gir hogstklasse I, alder 0, volum 0, og treantall og høyde tømmes.
  - Tynning reduserer volum og treantall med uttaket per daa.
- **Tiltak:**
  - Planlagt hogst merkes **utført** med m³, stammer og dato. Ved deling flyttes den til den hogde delen, også i oppdraget, og resten får et nytt planlagt tiltak.
  - Ikke-planlagt hogst **registreres** som utført.
  - Tiltak som ikke er aktuelle **fjernes**: etter flatehogst tynning, lukket hogst, sluttavvirkning, ungskogpleie, stammekvisting og gjødsling, og etter tynning ny tynning innen 8 år.
  - **Nye** tiltak etter flatehogst: markberedning og planting året etter (foryngelsesplikt innen tre år), eller kontroll av naturlig foryngelse for furu på bonitet 11 og lavere, og ungskogpleie etter 12 år (8 år for lauv).
- **Hogd flate utenfor bestandene** kan bli nytt bestand. Det er ikke valgt på forhånd.

**Rester etter deling** (`ryddRester` i `js/rester.js`, grenser `REST`). Gjelder flatehogst fra hogstmaskin og hogst fra satellitt (`js/satellitt-avvik.js`):
- **Smale armer:** først skilles smale armer (under 25 m) fra resten med buffer inn og ut igjen (Turf). Bare armer på minst 0,25 daa regnes.
- **Når hele bestandet oppdateres** (`staendeArmer`): armer av bestandet der under halvparten er hogd, skilles ut etter bestandsgrensen. Buen der armen møter resten, forenkles. Armene fordeles som rester, men ingen får stå som eget bestand på forhånd. Rester som går tilbake til hogstflaten, logges ikke.
- **Glatte kanter** (`glattRing` i `js/sporlogg.js`): grensen for det hogde området bygges av ruter (10 m fra satellitt, 5 m fra hogstmaskin). Trappetrinnene fjernes med Douglas–Peucker (0,8 rute), og hjørnene rundes med Chaikin (høyst én rute inn). Området klippes mot bestandet etterpå, så den ytre bestandsgrensen er uendret.
- **Like naboer slås sammen** (`slaaSammenLike` i `js/rester.js`, grenser `LIKE`): etter ajourføringen slås bestand som grenser mot hverandre (minst 5 m) og har like verdier, sammen til ett. Like verdier: samme treslag, bonitet, hogstklasse, tetthetsklasse og miljøfigur, alder ±1 år, og volum, treantall og høyde innenfor 5 %. Bestandet som fantes fra før beholdes, ellers det med lavest nummer. Tiltak (uten duplikater), hogsthistorikk og oppdragslinjer flyttes over. Planer som ble ajourført før regelen kom, ryddes én gang når planen åpnes (`ryddLikeNaboer`, flagget `likeNaboerRyddet`), som en egen ajourføring som kan angres.
- **Rett kutt:** der en smal arm skilles fra resten, erstattes buen fra bufferen med en rett linje mellom punktene der den treffer bestandsgrensen.
- **Satellittrutene:** i smale armer av bestandet (1–2 ruter) glattes ikke klassen mot naboene. Ellers blir en smal stripe skog som står ved en hogstflate, regnet som hogd.
- **Levedyktige rester:** en rest på minst 3 daa og i snitt minst 25 m bred (2 × areal / omkrets) beholder bestandet.
- **Andre rester:**
  1. Grenser resten mot **lik skog**, legges den dit. Lik skog er samme treslag, bonitet innenfor ±3, høyst én hogstklasse forskjell og alder innenfor 15 år.
  2. Ellers legges den til **hogstflaten** (HK I a), med merknad om å kontrollere gjenstående trær.
  3. Flekker under 1 daa som ikke henger fast i resten av bestandet, legges til naboen med lengst felles grense.
  4. Større rester uten slike naboer får stå.
- **Felles grense** regnes som (omkrets A + omkrets B − omkrets A∪B) / 2.
- **Etterpå:** deler som henger sammen, slås sammen igjen, og deler som ligger for seg selv, blir egne bestand. Ingen bestand blir flerdelte.
- **Angre:** nabobestand som får rester, tas med i ajourføringen, så «Angre» setter alt tilbake.

**Angre:** Hver ajourføring lagres i `S.ajourforinger` med kopi av bestandene før endringen. Den siste kan angres: grenser, egenskaper, tiltak og oppdragslinjer settes tilbake, nye bestand fjernes, og oppdrag som var satt til utført går tilbake til «pågår».

**Kartlag** (`S.hogstdata`): stammer farget etter treslag (inntil 15 000 per fil), hogd flate, maskinens spor og nye bestandsgrenser. Kartlaget vises under gjennomgangen og med «Vis hogstmaskindata i kartet».

**I oppdraget** (Maskin): etter innlesing går «Gå gjennom endringer i planen» til samme gjennomgang. Oppdraget får status, resultat og kart (`ajourfor` med `planEndringer: false`). Filer uten posisjoner (thp) bruker den enkle ajourføringen som før.

## Brukerveiledning i appen og arbeidsflyt for oppdrag

**Brukerveiledningen** (`js/hjelp.js`) har kapitler med søk, innholdsliste og utskrift/PDF. Den åpnes fra:
- «?» i panelets overskrift (kapitlet for fanen du står i)
- Om-boksen og kommandolinjen («hjelp», «brukerveiledning», «Hjelp: …»)
- «?»-knappene i Tiltak og i oppdragene

**Tiltaksplanen:**
- Knappene ligger på egen rad under hvert tiltak, med tekst: ✓ Marker utført, ＋ Oppdrag, 🔍 Kart, ✎ Endre, ✕.
- **＋ Oppdrag** lager et oppdrag av ett tiltak direkte.
- «Nytt oppdrag» (flere tiltak) forklarer i velgemodusen hvordan man velger.
- En tom plan viser hvordan man kommer i gang.

**Oppdrag** er delt i faner:
- **Oversikt:** arbeidsflyt, felt og tiltak
- **Planlegging:** driftsveg og skiltplan
- **Utfører:** tilbud og utfører
- **Maskin:** StanForD, bare for hogst
- **Sjekkliste**

Oversikt viser **arbeidsflyten** (`stegFor` i `js/oppdrag.js`) med ✓ for gjort og ➜ for neste steg. Hvert steg leder til riktig fane. «Slett oppdraget» ligger nederst i Oversikt.

## Del med tømmerkjøper (Verdi › 🤝 Del med tømmerkjøper)

Skogeieren deler skogdata med en eller flere tømmerkjøpere, for eksempel andelslaget og et par andre for å sammenligne. Hver kjøper får en personlig lenke (`tommer.html?f=…&k=…`) og trenger ikke innlogging. Funksjonen finnes også i kommandolinjen («Del med tømmerkjøper»).

**Flyten:**
1. **Velg bestand.** Forslaget er bestand med planlagt hogst de neste 5 årene. Finnes ingen, foreslås hogstmoden skog, og ellers alt med volum. Du kan krysse av selv og vise utvalget i kartet.
2. **Velg hva som deles.** Kart, driftsforhold (bratthet og markfuktighet), miljøhensyn (miljøfigurer og merknader) og gnr/bnr.
3. **Velg salgsform og frister.**
   - Salgsform er leveransevirke, rotsalg eller samlet tilbud.
   - Du setter ønsket hogstperiode, svarfrist, hvor lenge lenken virker (90 dager som standard) og en melding.
4. **Legg til kjøperne.** Send lenken med e-post, SMS eller kopier den.

**Det kjøperen ser og kan gjøre:**
- Eiendommen, kart, bestandstabell og volum til salg per treslag og sortiment.
- Nedlasting som CSV (bestandsliste) og GeoJSON (kartdata).
- Prisforslag per sortiment (kr/m³) og driftskostnad, eller en fast sum. Kjøperen oppgir også tidspunkt for hogst, gyldighet og PEFC.

**Det skogeieren ser og kan gjøre:**
- Når hver lenke er åpnet, og hvor mange ganger.
- Forslagene sortert etter anslått netto. Netto er pris × anslått volum per sortiment minus driftskostnad, eller den faste summen.
- Velge kjøper. Kjøperen får beskjed på siden, og de andre kan ikke lenger sende forslag.
- Oppdatere dataene, legge til flere kjøpere, eller stoppe delingen. Lenkene slutter da å virke med en gang, og dataene slettes fra serveren.

**Volumet:**
- Volumet til salg er planlagt uttak der hogst er planlagt, ellers stående volum. Miljøfigurer uten planlagt hogst regnes ikke med.
- Sagtømmerandelen er et grovt anslag: ved sluttavvirkning 60 % for gran og 50 % for furu, og lavere ved tynning.
- Skogeierens egne priser, verdianslag og eiernavn deles aldri. Kjøperne ser ikke hverandre.

**På serveren:**
- Delingen bruker samme mellomledd som tilbudene (`tilbud-relay.js`), under `/api/tommer`, med egne svarfelt fra `js/tommer-felles.js`.
- Lenkene har sluttdato (svarer 410 etter utløp), og serveren teller visninger.
- Bare `tommer.html`, `js/tommer-svar.js` og `js/tommer-felles.js` er åpne uten innlogging.
- Delingene lagres i `TOMMER_FIL`, eller i `tommer.json` ved siden av `BRUKER_FIL` på Railway-volumet.

## Forslag til driftsveg (Tiltak › Oppdrag › 🛤 Driftsveg)

For hogstoppdrag lager SkogIQ et forslag til hvor basvegen for lassbæreren bør gå. Basvegen er hovedkjøresporet fra hogstflatene til velteplass ved bilvei. Målet er minst mulig kjørespor og inngrep i terrenget, og at sporet går der det står mest tømmer. Forslaget vises i kartet, og skogeieren velger **Behold** eller **Slett**. En beholdt driftsveg kommer med på arbeidsordren og kan lastes ned som GPX (til maskinens eller førerens GPS) eller GeoJSON.

**Grunnlag (hentes automatisk for området):**
- **Høyder:** Kartverket DTM1 i et rutenett på 8–20 m, som gir stigning og sidehelling.
- **Markfuktighet:** NIBIO DTW, som gir våt mark og vann.
- **Kulturminner:** Riksantikvaren, med 5 m sikringssone.
- **Naturtyper og arter:** NiN-naturtyper og viktige artsområder fra Miljødirektoratet.
- **Miljøfigurer:** Miljøfigurer og MiS i planen.
- **Veier:** Bilveier fra veiregisteret, eller fra NVDB når registeret ikke har vei i nærheten.
- **Traktorveier og stier:** Eksisterende traktorveier og stier fra Kartverket (FKB).
- **Tømmer:** Volumet som tas ut, fra hogstflatene i oppdraget.

**Metode:** Kostnadsrutenett og minste-kostnads-sti (Dijkstra) i lastet kjøreretning mot velteplassen.
- **Sperret:**
  - vann
  - kulturminner med sikringssone
  - miljøfigurer
  - sidehelling over 35 %
  - stigning over 30 % (lastet oppover) og fall over 45 % (lastet nedover)
- **Økende kostnad:**
  - sidehelling over 15 %, fordi den gir velte- og gravefare
  - stigning over 12 % og fall over 30 %
  - våt mark: ×10 der grunnvannet er nærmere enn 0–25 cm, ×5 ved 25–50 cm og ×2 ved 50–100 cm
  - naturtyper og artsområder (×6)
  - skog utenfor hogstflatene (×2,5)
- **Lavere kostnad:**
  - eksisterende traktorvei eller sti (×0,25)
  - der det står mest tømmer innen kranrekkevidde (opptil 45 % rabatt)
- **Nettet bygges grådig:**
  - Det starter ved bilveien.
  - Hver nye gren går til stedet med mest tømmer som ennå ikke er dekket, og kobles til nettet med billigste sti. Spor som allerede er lagt, koster ingenting å bruke igjen.
  - Det stopper når 96 % av tømmeret ligger innenfor valgt stikkveglengde: 30, 50 (standard) eller 80 m.

**Resultat:**
- **Lengder:** nytt spor, spor på eksisterende traktorvei og sporareal.
- **Tømmer:** andel innen stikkveglengde og innen kranrekkevidde (10 m), og snittavstand til velteplass.
- **Terreng:** meter over fuktig mark, største sidehelling og største stigning.
- **Sammenligning:** en rett linje til nærmeste vei, til sammenligning.
- **Råd til utfører:** risting, tele, kjøreretning og godkjenning.

En permanent traktorveg (klasse 7 og 8) med graving eller planering krever godkjenning fra kommunen etter forskrift om planlegging og godkjenning av veier for landbruksformål. Kjørespor uten terrenginngrep krever det ikke.

Forslaget blir bedre når:
- veiregisteret har riktige bilveier og velteplasser
- miljøfigurer og MiS ligger i planen
- hogstflatene er tegnet nøyaktig

Koden ligger i `js/driftsveg.js` (beregningen, testbar i Node) og `js/driftsveg-ui.js`.

## Skiltplan og arbeidsvarsling (Tiltak › Oppdrag › 🚧 Skiltplan)

Skiltplanen finner hvor oppdraget berører veg og stier, foreslår skilt med plassering, lister søknader og krav, og lager en utskrift som kan legges ved søknaden om arbeidsvarsling. Planen kan beholdes eller slettes.

**Hva som sjekkes (data fra NVDB, veiregisteret, driftsvegen og Kartverket FKB):**
- **A Velteplass ved offentlig veg** (innen 30 m).
  - Skilt: 110 «Vegarbeid» (gul bunn) med 808-underskilt «Tømmerlasting» i begge retninger.
  - Ved 70 km/t eller mer foreslås også midlertidig fartsgrense (362).
  - Et infoskilt markerer selve velteplassen.
- **Velteplass ved privat veg eller skogsbilveg:** Bare infoskilt. Offentlige trafikkskilt på privat veg som er åpen for allmenn ferdsel krever skiltvedtak fra kommunen.
- **B Driftsvegen krysser offentlig veg:** 156 «Annen fare» med «Kryssende tømmertransport» i begge retninger. Et spor som bare ender ved vegen, regnes ikke som kryssing.
- **C Hogst inntil offentlig veg** (innen én trelengde, 30 m): 110 med «Skogsdrift». Trær felles bort fra vegen, og trafikken stanses ved felling som kan nå vegen.
- **D Stier inn i fareområdet** (hogstflatene + 90 m sikkerhetssone rundt maskinene): Infoskilt der stien går inn i fareområdet.
- **Plassering:** Varselskiltene plasseres langs vegnettet (ikke i luftlinje).
  - Avstanden følger fartsgrensen: 75 m ved 50 km/t eller lavere, 150 m ved 60, 200 m ved 70–80 og 250 m ved 90 eller mer.
  - Steder langs samme veg innenfor varslingsstrekningen deler skiltsett.

**Søknad:**
- Riks- og fylkesveg: Statens vegvesen, via Din side (tjenesten «Arbeidsvarsling», krever Altinn-tilgang).
- Kommunal veg: kommunen.
- Planen gjelder hele drifta, til siste lass er hentet.
- Søknaden skal inneholde kontaktperson, byggherre, entreprenør og ansvarlig for arbeidsvarslingen med kompetansebevis (gyldig i 5 år), arbeidsbeskrivelse, risikovurdering og skisse. Utskriften dekker skissen, skiltlisten og risikovurderingen.

**Kravliste (avkrysning, med kilde):**
- **Søknad og ansvar:** godkjent plan før oppstart, kompetansebevis for den ansvarlige.
- **Skilt:** størrelse MS, gul bunn. Skilt fjernes eller tildekkes når de ikke gjelder. Manuell dirigering bare når den er godkjent.
- **Tømmer ved vegen:**
  - minst 3 m fra vegkanten, aldri i skjæring eller på fylling
  - må ikke kunne rulle ut i vegen eller grøfta
  - må ikke redusere sikten
  - bunnfloa høyst ±1 m mot kjørebanen, standplassen høyst 10 % helning
  - ikke under strømførende ledning
  - avkjørselstillatelse ved ny avkjørsel
- **Stier og løyper:** ryddes mens hogsten pågår (PEFC).
- **Varsling:** nettselskapet ved hogst nær kraftledning, og naboer.

**Kilder:** Statens vegvesen (N301, søknad og kurs i arbeidsvarsling), skiltforskriften, Skoghåndboka (tømmer ved offentlig veg, hogst nær elektriske anlegg), Store norske leksikon (skilt 110) og Norsk PEFC Skogstandard. Skiltplanen er et forslag. Endelig plan godkjennes av skiltmyndigheten.

Driftsvegen kan nå også ende ved offentlig veg, men private veger og skogsbilveger foretrekkes, fordi velteplass ved offentlig veg krever arbeidsvarsling.

## Hogstmaskin og lassbærer – StanForD 2010 (Tiltak › Oppdrag › 🌲 Hogstmaskin)

Hogstoppdrag (sluttavvirkning, tynning og lukket hogst) kan sendes til hogstmaskin og lassbærer som et filsett etter
**StanForD 2010**, Skogforsks standard for skogsmaskiner. Etter drift leses produksjonsfilene fra maskinene tilbake, og
oppdraget, bestandene og kartet ajourføres automatisk. Filsettet støtter Komatsu MaxiXT, John Deere TimberMatic, Ponsse
Opti og andre maskiner med StanForD 2010.

**1 · Til maskinen.** «⬇ Last ned filsett (ZIP)» lager en mappe som kopieres til en minnepinne. Mappen inneholder:

| Fil | Melding | Innhold |
|---|---|---|
| `.oin` | ObjectInstruction | Hogstobjektet: oppdragsnummer, skogeier, eiendom (kommune-gnr/bnr), PEFC, hogstform og areal. Hvert bestand er et delobjekt med bestandets ID. Tekst til fører har instruks, kjøper, sortiment, gjensettingstrær og miljøhensyn. Lista over sortimenter som skal apteres står også her. |
| `.ogi` + `.shp/.shx/.dbf/.prj` | ObjectGeographicalInstruction | Kartlag: bestandene i oppdraget, hensynsflater og hensynspunkter med varsel og varselavstand, veier, stier og bekker, velteplasser og et tomt lag for kjørespor (TrackingFile). Varselavstandene følger Norsk PEFC Skogstandard: nøkkelbiotop 10 m, kulturminne 5 m, rovfuglreir 50 m, bekk 10 m og sti 2,5 m. |
| `.spi` | SpeciesGroupInstruction | Treslagsgruppene gran, furu og lauv, med kvaliteter og Skogforsks barkfunksjoner. |
| `.pin` | ProductInstruction | En enkel apteringsinstruks for sagtømmer og massevirke per treslag. Den har diameter- og lengdeklasser og en prismatrise som følger prisene i planen. Har tømmerkjøperen en egen pin, brukes den i stedet. |
| `.foi` / `.fdi` | Forwarding Object/Delivery Instruction | Lassbæreren: leveranser (ett per sortiment, med kjøper) og velteplasser med koordinater. |
| `.env` | StanForD2010Envelope | Kartinstruksen og alle kartfilene samlet i én fil (Base64). |
| `LES_MEG.txt` | – | Hva filene er, og hvordan de legges inn i Komatsu, John Deere og Ponsse. |

Du velger skjemaversjon: **3.6** (anbefalt) eller **3.3** for eldre maskiner. Kartkoordinatene kan være WGS84 eller
EUREF89 UTM 32/33. Filene er validert mot Skogforsks XSD-skjemaer for begge versjonene. Når filsettet lastes ned, lagres
objekt-ID-en på oppdraget, og et utkast får status «Bestilt».

**2 · Etter drift.** «📂 Les inn produksjonsfiler» tar løse filer, ZIP, komprimerte filer (`.hprz` og lignende) og
`.env`. Dette leses:

* **hpr** (HarvestedProduction): hver stamme med posisjon ved kranspissen, treslag, diameter, stokker, sortiment og volum (m³fub og m³pb).
* **thp** (TotalHarvestedProduction): summer per delobjekt, brukt når det ikke finnes hpr.
* **fpr** (ForwardedProduction): lass og dellass per leveranse og velteplass.
* **mom** (OperationalMonitoring): driftstid og drivstoff.
* **hqc** (HarvestingQualityControl): antall kontrollmålte stammer.
* **ogr** (ObjectGeographicalReport): kjørespor og objekter føreren har registrert i maskinkartet.

Stammene fordeles på bestandene etter delobjekt. Mangler det, brukes stammens posisjon i bestandsflaten. Stammer
utenfor oppdraget og filer fra andre objekter vises som advarsel. Før noe endres, får du se hva som skjer med hvert
bestand. «✓ Ajourfør» gjør dette:

* Tiltakene merkes utført, med dato og virkelig volum og stammetall fra maskinen.
* Bestandene oppdateres:
  * **Flatehogst** der minst 60 % av flaten er hogd: hogstklasse I (alder 0, volum 0).
  * **Delvis hogd flate, tynning og lukket hogst:** volumet per daa reduseres med det som faktisk er tatt ut, og treantallet reduseres med antall stammer.
  * Hvert bestand får en hogsthistorikk med volum, sortiment og treslag.
* Oppdraget får status «Utført» når alle hogsttiltakene har stammer, ellers «Pågår».
* Kartet viser:
  * hogd flate (10 m-ruter med stammer)
  * stammene, farget etter treslag
  * kjørespor og velteplasser
* Nye objekter føreren har registrert (fra ogr) kan legges inn i miljøregistreringene.

Resultatet vises i oppdraget:

* m³, stammer og middelstamme
* sortiment og treslag
* tall per bestand
* lassbærer, med andel kjørt fram
* m³ per time og liter per m³

Resultatet kan lastes ned som CSV. Filene kan leses inn flere ganger, for eksempel daglige hpr-filer. Samme stamme
telles bare én gang, og bare endringen siden forrige import trekkes fra volumet. Uten maskin kan flyten prøves med
«Prøv med simulert drift», som lager hpr og fpr for oppdraget.

Neste steg i standarden er versjon 4.0, der kartet sendes som GeoJSON inne i ogi, og den løpende meldingen hpd
(HarvestedDeltaProduction). Produksjonsfiler i 4.0 kan allerede leses. Kilde: [Skogforsk – StanForD 2010](https://www.skogforsk.se/english/projects/stanford/).

## 🎯 Virtuelle prøveflater fra hogstmaskindata (`js/proveflater.js`)

Når en hpr-fil leses inn under Data › Hogstmaskindata, lages det virtuelle prøveflater fra stammene maskinen hogde.
- **Flatene:** sirkler på **400 m²** (radius 11,28 m) i et fast rutenett med 40 m mellomrom. NMBU (Dieset 2017) fant at 400 m² ga minst feil med hogstmaskindata. En flate tas bare med når hele sirkelen, pluss 3 m, ligger i hogd areal (10 m-ruter med stammer). Det er fordi posisjonen ved kranspissen har 1–2 m feil. Flater med færre enn 3 stammer utelates.
- **Verdier per flate:**
  - stammer per ha og per daa
  - grunnflate (m²/ha)
  - grunnflatevektet middeldiameter (dg)
  - Lorey-høyde, anslått fra stokklengdene pluss toppen
  - volum fub per ha og per daa
  - middelstamme og treslagsfordeling etter grunnflate
- **Per bestand:** snitt med standardfeil, mot planens volum og treantall, med avvik og vurdering. Avvik over ±15 % meldes, og appen sier fra når spredningen gjør avviket usikkert.
- **Lokal kalibrering** (bare ved flatehogst): en volumfaktor fra bestand med minst 3 flater, til sammen minst 6. Faktoren kan brukes på bestand som ikke er hogd, er hogstmodne (minst 50 år) og har samme treslag. Bare faktorer mellom 0,7 og 1,3 brukes. Hvert bestand får merknad og `ekstra.KALIBRERT`, og kalibreringen kan angres.
- **Eksport:** CSV (UTM33 og WGS84) og GeoJSON med sirklene. I kartet vises flatene som lilla sirkler.
- **Begrensninger:**
  - Bare hogde trær er med.
  - Ved tynning viser flatene bare uttaket.
  - Utvalget er skjevt (Räty mfl. 2022).
  - Høyden er et anslag.
- **Personvern:** fører-ID i HPR-fila leses ikke.

## Hogstmaskindata mot SR16 (Data › 🌲 Hogstmaskindata mot SR16)

Last opp en HPR-fil (StanForD 2010) fra hogstmaskinen for hele planen, uavhengig av oppdrag. Du kan dra fila inn eller
velge den, og den kan være løs, i ZIP, som `.hprz` eller som `.env`. Du kan også slippe den i den vanlige importsonen.
SkogIQ henter SR16 fra NIBIO for området der stammene står, og viser hvor mange stammer maskinen hogde sammenlignet
med treantallet i SR16.

**Slik regnes det:**

1. **Stammene.** Hver stamme har posisjon fra kranspissen ved felling og brysthøydediameter (DBH) målt av maskinen.
2. **Hogd areal.** Arealet er 10 × 10 m-ruter med stammer. Små hull mellom stammene fylles inn.
3. **SR16-flatene.** Flatene hentes med treantall over 5, 8, 10 og 16 cm (trær per ha). I tillegg hentes volum,
   middeldiameter, høyde, treslagsandeler, målingsår og NIBIOs egen hogstregistrering.
4. **Forventet stammetall.** Hver rute får treantallet i SR16-flaten der den ligger, ganget med ruteareal.
5. **Sammenligning med samme grense.** Hogde stammer telles med samme diametergrense som SR16. Standard er
   10 cm, fordi hogstmaskinen sjelden tar trær under 8–10 cm. Grensen kan endres til 5, 8 eller 16 cm.
6. **Avvik.** Avviket vises som «hogd av SR16»:
   * 80–120 %: godt samsvar
   * over 120 %: SR16 har for få trær
   * 50–80 %: SR16 har for mange trær, eller trær ble stående
   * under 50 %: tynning eller lukket hogst
7. **SR16 oppdatert etter hogsten.** Har NIBIO allerede registrert hogsten i en SR16-flate, viser SR16 skogen etter
   hogst. Det arealet holdes utenfor og vises som ikke sammenlignbart. Det samme gjelder når fila mangler hogstdato.
   For bestandene vises også planens treantall (fra taksten eller SR16 da planen ble laget) på samme areal.

**Hva du får:**

* **Nøkkeltall:**
  * stammer hogd
  * stammer over grensen
  * hva SR16 anslo
  * hogd i % av SR16
  * hogd areal
  * m³fub mot SR16-volum
* **En vurdering i klartekst og varsler om:**
  * stammer utenfor planen
  * areal utenfor SR16-skog
  * SR16 målt lenge før hogsten
* **Fordelinger:** treslag hogd mot SR16, middelstamme og middeldiameter, og diameterfordeling med SR16s
  middeldiameter markert.
* **Tabeller:**
  * per bestand: SR16 og planens treantall
  * per SR16-flate: målingsår, NIBIOs hogstregistrering, trær/ha og avvik
* **Kartlag:** hogd areal farget etter avvik, SR16-omriss og stammene.
* **Eksport:** CSV per bestand og per SR16-flate.

**Tynning.** Når hogsten ser ut som tynning, viser kortet en egen tynningsvurdering. Det gjelder når under 60 % av
stammene SR16 anslo er hogd, eller når tynning er planlagt i bestandene. Du kan også velge hogstform selv:
Automatisk, Tynning eller Flatehogst. Tynningsvurderingen har:

* **Grunnflate før og etter (m²/ha).** «Før» er SR16-grunnflaten. «Tatt ut» er π/4 · d² for hver stamme, fra
  diameteren maskinen målte. Uttaket vises i prosent av grunnflaten.
* **Treantall per daa før og etter**, og m³fub tatt ut per daa. Arealet regnes med stikkveiene, slik Statskog gjør.
* **Tynningskvotient.** Det er middeldiameteren til trærne som er tatt, delt på middeldiameteren i bestandet før
  (grunnflatevektet). Under 1 betyr tynning nedenfra. Over 1,1 betyr høytynning, der de beste trærne er tatt.
* **Uttak per diameterklasse** (5–8, 8–10, 10–16 og over 16 cm). Klassene kommer fra SR16-tersklene. Søyler viser
  trær per daa før og hvor stor del av hver klasse maskinen tok.
* **Stikkveier fra kjøresporet.** Kjøresporet er maskinens egen posisjon (base machine), ikke kranspissen. Små
  flyttinger under 5 m (GPS-flakking mens maskinen feller) telles ikke. Kortet viser:
  * avstanden mellom veiene: tynnet areal delt på lengden
  * arealandelen med 4 m bredde
  * snitt kranavstand

  Stikkveiene vises i kartet.
* **Sjekk mot anbefalingene**, med ✓, ! eller ✗ og lenke til kilden:
  * uttak maks 35 % av grunnflaten ([Statskog](https://statskog.s3.amazonaws.com/pdf_word/skog/Statskogs-kvalitetsstandard-for-hogst-tiltak.pdf))
  * gjenstående grunnflate i gran ved 16–18 m overhøyde minst 24–28 m²/ha, etter bonitet ([Skogkurs](https://www.storfjord.kommune.no/getfile.php/3709256.1229.scexbaefud/Tynning.pdf))
  * tynning nedenfra, der de beste trærne skal stå ([SNL](https://snl.no/tynning_-_skogbruk))
  * stikkveier minst 20 m fra hverandre og maks 4,5 m brede (Statskog; [NIBIO](https://nibio.no/tema/skog/skogbehandling-og-skogskjotsel/tynning/tynning-og-skogproduksjon): 3–4 m og 20–30 m)
  * overhøyde ved tynning: første tynning ved 12–14 m og andre ved 16–18 m (NIBIO), og vindfallsfare over 20 m (SNL)
* **Lauvandel** i uttaket mot SR16.
* **Tabell per bestand** med grunnflate før, uttak, etter, trær/daa, kvotient, stikkveiavstand og status. Bestand
  med under 2 daa tynnet areal er kantruter og vises ikke.

«Prøv med simulert tynning» lager en tynning med stikkveier hver 22. m og tynning nedenfra.

Analysene lagres i planen (de 10 siste). «Prøv med simulert hogst» lager en HPR-fil for det største hogstmodne
bestandet. Treantallet er den mest usikre verdien i SR16, ofte ±30–40 % per flate. Kilder:
[SR16 produktark](https://dokument.geonorge.no/produktark/sr16/20230508/sr16-produktark-20230508.pdf) og
[NIBIOs validering av SR16](https://www.nibio.no/tema/skog/kart-over-skogressurser/skogressurskart-sr16/_/attachment/inline/b1351797-d448-4a67-b099-961efaa6bf80:ee86cfca94ca89db5c17610fd52b04b1fc6290f1/Notat-Validering-av-SR16-med-kontrollm%C3%A5linger-i-Asker-Alver-og-ElverumV%C3%A5ler.pdf).

## Satellittbilder – se endringer siden taksten (Sentinel-2)

Kartverket lager hver sommer en skyfri mosaikk av Norge fra Sentinel-2. Bildene er tatt 1. juni–31. august og har 10 m oppløsning. Mosaikkene er åpne data (CC BY 4.0, WMS `wms.geonorge.no/skwms1/wms.sentinel2`). SkogIQ bruker dem til å se hva som har skjedd i skogen siden forrige takst. Flatehogst, stormfall og skader vises som lyse eller brune felt. Logikken ligger i `js/satellitt.js`.

- **Kartlaget «Satellitt (Sentinel-2, 2018–2025)»** i lagvelgeren:
  - Et panel nederst i kartet lar deg velge år.
  - «Sammenlign med» et annet år deler kartet med en glider: venstre side viser det valgte året, høyre side sammenligningsåret.
  - Bestandene tegnes med gule grenser, som på flyfoto.
- **Per bestand:** «🛰 Satellittbilder 2018–2025» i bestandsdetaljene viser samme utsnitt for hvert år med bestandsgrensen tegnet inn.
  - År til og med takståret er nedtonet, så endringer etter taksten er lette å se.
  - Klikk et år for å vise det i kartet, sammenlignet med året før.
  - Bildene lastes først når delen åpnes.
- **Begrensninger:** Mosaikken kommer én gang i året, og 10 m oppløsning viser flatehogst og stormfall, men sjelden tynning. Bildene viser endringer, ikke volum eller høyde (det gir taksten og SR16).
- **Kreditering:** «Inneholder modifiserte Copernicus Sentinel-data <år>, prosessert av Kartverket».


**Tidligere hogst som har grodd til igjen** (`tidligereHogst` i `js/satellitt-avvik.js`): en hogstflate får grønn vegetasjon igjen etter noen år, så de nyeste bildene alene viser den ikke. SkogIQ ser derfor også på den laveste verdien (NBR) hver sommer siden 2017. Et område regnes som tidligere hogst når det var skog sommeren 2017 (NBR minst 0,55), var åpent (under 0,45) en sommer etter det og fortsatt den neste sommeren, og planen har skog som er minst 10 år eldre enn hogsten. Hogståret er første sommer flaten var åpen. Er flaten åpen (NBR under 0,5) de tre første somrene, er funnet tydelig og brukes automatisk; grodde den raskere til, kan det være tynning eller ungskogpleie, og funnet må gås gjennom manuelt. Er det gått minst 5 år og flaten er grønn igjen (NBR minst 0,5), blir bestandet hogstklasse II med alder lik årene siden hogsten; ellers hogstklasse I a. Kortet viser NBR per sommer som en liten kurve. Planer som er sjekket med en eldre utgave av søket (`METODE`), sjekkes på nytt neste gang de åpnes, og funnene legges fram for gjennomgang før noe endres.

## Takst eller SR16 – urørt eller endret siden taksten?

Når en plan lages fra gårds- og bruksnummer, vurderes hvert bestand fra den gamle skogbruksplanen (`js/generator.js`, steg 5a).
- **Taksten** gir grenser, alder i takståret, bonitet, treslag og hogstklasse, men ikke volum. NIBIOs `alder_korr` er alderen skrevet fram til i dag.
- **SR16** gir volum, høyde, treantall og alder i målingsåret. Medianen for eiendommen brukes.

**Er SR16 målt etter taksten, sammenlignes SR16 med det bestandet skulle vært i målingsåret.** Planens alder skrives fram til målingsåret, og høydekurven gir forventet høyde.

- **Urørt siden taksten:** Grenser, alder og bonitet kommer fra taksten, og alderen skrives fram til i dag. Volumet fra SR16 gjelder målingsåret og skrives fram til i dag med vekstmodellen, sammen med alderen. Tilveksten følger av dette.
- **Gjort noe med siden taksten:** Beregningen skjer fra SR16. Alder, treslag og volum i målingsåret skrives fram til i dag.
  - **Hogd:** Under 3 m³/daa og få eller lave trær, mot HK IV–V i taksten. Bestandet beregnes fra SR16-året, og det står at foryngelsen må kontrolleres i felt.
  - **Hogd og forynget:** SR16-høyden er under halvparten av forventet høyde, der forventet høyde er over 8 m. Alderen tas fra SR16 og kontrolleres mot høyden.
- **Bare en del er hogd:** Er minst 2 daa og 15–70 % av bestandet hogstflate i SR16, skilles den delen ut. Den hogde delen blir eget bestand (12b, beregnet fra SR16), og resten er urørt (12a). Er over 70 % hogd, beregnes hele bestandet fra SR16.
- **Frøtrær over ungskog:** I ungskog fra taksten (HK I–II) viser SR16 ofte 9–13 m høyde, men bare 5–8 m³/daa. SR16 måler de høyeste trærne over 5 cm, og det tyder på frø- eller livsløpstrær. Taksten beholdes, og bestandet får en merknad.
- **SR16 eldre enn taksten:** Taksten gjelder. Volumet fra SR16 skrives fram fra målingsåret.
- **SR16-flater utenfor taksten:** Disse beregnes fra SR16 og skrives fram. Avviker SR16-alderen mye fra høyden og boniteten, brukes alderen fra høyden.
- **Vekstmodellen:**
  - Ligger volumet langt over kurven for alderen (over 1,5 ganger), følges kurven fra punktet med samme volum. Det hindrer urimelig høy tilvekst når alderen er for lav.
  - I svært ung skog legges veksten langs kurven til det målte volumet.
- **Eksempel Nannestad 29/2** (takst 2013, SR16 2013–2015, median 2015):
  - 69 bestand er urørt, og 11 er gjort noe med (hogd, eller hogd og forynget). To av dem er delvis hogde bestand der den hogde delen er skilt ut.
  - Stående volum i dag er 17 946 m³, mot 11 937 da 2015-volumet ble brukt som dagens. Tilveksten er 689 m³/år (0,60 m³/daa).
  - 27 ungskogbestand har merknad om frøtrær.

## Markslag og uproduktiv mark (AR5)

Når planen lages, hentes markslag fra NIBIOs arealressurskart AR5 (`js/markslag.js`).

- **Henting:** AR5 hentes som vektorfliser (MVT) i ruter på 2 × 2 km. Hver flis har geometrien klippet til ruten, med id og alle attributter, og svarer på omtrent ett sekund. Biter av samme flate fra flere ruter slås sammen. Leverer ikke NIBIO vektorfliser, brukes KML som før.
  - **Hvorfor:** KML-utskriften sender hver flate uklippet. Store flater (f.eks. Randsfjorden, ca. 125 000 punkter) gjorde hver kartrute i nærheten flere MB stor og over ett minutt treg, og innlesingen stoppet opp (Gran 125/2).

- **Kategorier:**
  - produktiv skog (skogbonitet lav–særs høy)
  - uproduktiv skog (impediment) og myr
- **Myr:** Hadde forrige takst skog der (et bestand), følges taksten, og den delen regnes som skog. Bestandet får merknaden «AR5 viser myr her, men forrige takst hadde skog her». Der taksten ikke hadde skog, er det fortsatt myr, også om SR16 viser trær. Dekker taksten bare en del av myrfiguren, er resten fortsatt myr. Det gjelder også skogkledd myr med produktiv bonitet i AR5.
  - åpen fastmark, jordbruk, bebyggelse, samferdsel, vann og snø/is
- **Ingen volum på uproduktiv mark:** alt som ikke er produktiv skog, trekkes ut av bestandene før volum beregnes. Merknaden på bestandet sier hvor mye som er trukket ut.
- **Utdatert AR5 overstyres:** Mye av AR5 er feltkartlagt rundt 1990. Gjengrodd mark kan derfor fortsatt stå som impediment eller åpen fastmark (myr: se over). En slik figur regnes som produktiv skog når nyere data viser skog på minst halvparten av den, og trekkes da ikke ut av bestandene. Nyere data betyr enten SR16 med minst 5 m³/daa og bonitet 8 eller høyere, eller en skogbruksplan registrert etter AR5-kartleggingen. Bestandet får en merknad om hvorfor, og loggen viser antall figurer og areal.
- **Kantsoner og hull ved grensene:** SR16-flatene følger ikke grensene i den gamle planen og eiendommen nøyaktig. Det gir smale striper og flekker uten data. Etter at bestandene er satt sammen, ryddes dette opp (`ryddKanterOgHull` i `js/generator.js`):
  - **Smale SR16-rester (kantsoner):** Har resten middelbredde under 15 m, eller er den under 2 daa og under 20 m bred, slås den sammen med nabobestandet den deler lengst grense med. Bestand fra den gamle planen foretrekkes. Grenser stripa bare mot åker, vei eller eiendomsgrensen, blir den markslagsfiguren *Kantsone* i stedet for et eget bestand.
  - **Småbiter og småbestand** (`slaaSammenSmaabiter`, grense `SMAABIT`): biter av et flerdelt bestand og hele bestand under 2 daa eller med middelbredde under 15 m legges til nabobestandet med lengst felles grense (den største delen av et bestand beholdes alltid). Glipper under 2 m mellom flatene lukkes (buffer ut og inn igjen, uten å gå inn i andre bestand), så sammenslåtte bestand henger sammen. Gjentas til ingenting endres. Et lite bestand uten nabobestand får stå. Gjelder bare nye planer; eksempelplanen `data/nannestad-29-2.geojson` er ryddet på samme måte.
  - **Hull i dekningen:** Dette er arealer innenfor eiendommen som verken er bestand eller markslag. Små eller smale flekker legges til naboen med lengst felles grense. Store og brede flater (minst 2 daa og 20 m middelbredde) blir et eget bestand. Treslag og bonitet hentes da fra AR5, og bestandet får en merknad om registrering i felt.
  - Loggen viser hvor mange kantsoner og hull som er behandlet. Eiendommen er da dekket av bestand og markslag.
- **Uproduktive figurer** lagres som U1, U2 … med AR5-treslag, grunnforhold og kartleggingsdato.
- **Kartsymboler:** myr (strek med tuster på blå bunn), impediment (prikker og små trær), åpen fastmark (prikker), jordbruk (skravur), bebygd (kryss), samferdsel (strek) og vann (bølger). Symbolene er med i tegnforklaringen og kan slås av i kartlagsmenyen.
- **Oversikt** viser arealfordelingen per markslag. For planer laget tidligere kan markslag hentes og trekkes ut av bestandene derfra.
- **Rapportene:** hovedtall har arealfordeling og kart med symboler. Bestandslisten har en liste over uproduktive arealer med summer per markslag. Begge finnes også i CSV.
- **Henting:** AR5-tjenesten tegner bare flater i stor målestokk og svarer 500 på ruter med mange flater. Hentingen bruker derfor ruter på maks 4 km og deler dem videre ved behov.
- **Flater med ugyldig geometri hos NIBIO:** Enkelte AR5-flater, oftest myrer, kan ikke skrives ut som KML. Da svarer tjenesten 500 for hver rute som inneholder dem, uansett størrelse, og alle de andre flatene i ruten forsvinner også. Dette skjedde blant annet for Flå 22/1. Ruter som fortsatt feiler ved 250 m, reddes slik:
  1. Egenskapsoppslaget (GetFeatureInfo) gir flatene i ruten med utstrekning.
  2. Hver flate som mangler, hentes med KML filtrert på `sl_sdeid` (`FILTER`), som gir hele flaten.
  3. Gir heller ikke det noe, hentes geometrien fra SVG-utskriften med samme filter (`svgTilGeometri`). Oppløsningen er opptil 4000 px over flatens utstrekning.
- **NIBIO uten KML (`js/nibio-vektor.js`):** NIBIO har fjernet KML. Flatene hentes derfor som SVG-kart, og egenskapene som GetFeatureInfo (GML) for samme utsnitt. Hver sti i SVG-en kobles til figuren med best passende avgrensningsboks, først i listens rekkefølge. Kommer rekkefølgen ut av takt (det skjer på store eiendommer med mange figurer), eller passer ingen figur godt, søkes det blant alle figurene via et rutenett av boksene. Før mistet for eksempel Øvre Eiker 177/2 de fleste bestandene fra den tidligere planen og SR16 (871 daa ble ett bestand uten data). Nå kommer 215 bestand og 414 SR16-flater med, og en kontroll mot NIBIOs punktspørringer ga 40 av 40 riktige.
- **Fart for store eiendommer:** Rutene hos NIBIO (AR5, skogbruksplan, SR16 og MiS) hentes med opptil 6 samtidige kall (`begrens` i `js/markslag.js`), og resultatene settes sammen i fast rekkefølge. Hull i dekningen regnes rute for rute: eiendommen deles i kvadranter ned til ca. 400 m, og bare figurene som overlapper ruten trekkes fra, i én operasjon. Uproduktiv mark og planbestand trekkes også fra i én operasjon (`minusAlle`). For Flå 22/1 (11 455 daa, 12 teiger) gikk dette fra ca. 5,5 til under 2 minutter, med samme resultat.

## Rapporter (fanen «Rapporter»)

Fire rapporter som A4-dokumenter. Hver kan vises i appen, skrives ut eller lagres som PDF, og lastes ned som CSV (`js/rapporter.js`):

- **Hovedtall:** nøkkeltall, arealfordeling per markslag og bestandskart farget etter hogstklasse, med symboler for uproduktiv mark. Areal og volum per hogstklasse og treslag (med diagram), areal per bonitet, tilvekst per hogstklasse, avvirkningsmuligheter (hogstmodent nå og innen 10 år, bærekraftig nivå), verdi og prisforutsetninger.
- **Bestandsliste:** alle bestand per teig med areal, hogstklasse, treslag, bonitet, alder, høyde, treantall, volum, tilvekst, planlagte tiltak og merknader, med delsum per teig. Skrives ut liggende.
- **Hogstprognose:** 10, 20 eller 30 år. Viser planlagt sluttavvirkning og tynning, netto og hogstmodent volum uten plan per femårsperiode (diagram og tabell), tilvekst og stående volum, og lister over planlagt hogst og hogstmodne bestand.
- **PEFC-rapport:** status per kravpunkt (gruppert på tema, med dokumentasjon), samlede avvik og oppfølgingspunkter, kart og liste over miljøobjekter, klarering før hogst, datagrunnlag og eiendomsopplysninger, med signaturfelt.

«Alle rapporter» setter de fire sammen til ett dokument.

## Skogbrand – skadeforebygging og skaderegistrering (fanen «Skogbrand»)

Bygger på Skogbrands råd om forebygging og oppfølging etter skade, vilkårene i skogforsikringen og «Retningslinjer for skogsdrift og skjøtsel i skogbrannsesongen» (april 2026). Data hentes åpent fra Meteorologisk institutt og NIBIO (`js/skade.js`, `js/skade-data.js`, `js/skogbrand-ui.js`).

**Risiko nå**
- **Skogbrannfare:** skogbrannindeks (FWI) for eiendommen i dag og 13 dager frem (met.no THREDDS). Fargene følger met.no, mens grensene er de europeiske EFFIS-klassene og kan avvike litt fra met.no sin norske indeks.
- **Drift ved dagens nivå:** retningslinjene for drift ved nivåene grønn, gul og oransje, rød og mørkerød, med planlagte drifter i år og et utskrivbart samrådsskjema.
- **Farevarsler:** varsler fra met.no (MetAlerts) for eiendommen.
- **Vind:** vindkast per dag de neste 9 dagene.
- **Granbarkbille:** barkbillevarsel for sonen og fangst i de nærmeste fellene, sammenlignet med historisk utbruddsnivå (NIBIO).
- **Kartlag:** skogbrannindeks, barkbillevarsel, skogskader.no og barkbillefeller.

**Forebygging**
- **Risiko per bestand** (0–100) for storm, granbarkbille, snøbrekk og brann, med begrunnelse. Risikoen bygger på treslag, høyde, tetthet, tynning, nye hogstkanter mot fremherskende vind, skader i nærheten og barkbillevarsel. Kartet kan fargelegges etter hver risiko.
- **Forslag til tiltak** etter Skogbrands råd: ungskogpleie ved ca. 4 m, tynning før 14 m, prioritert hogst og korte kanter. Forslagene kan legges rett inn i tiltaksplanen.
- **Beredskap:** sjekkliste (beredskapspakke, kurs, plakater, brannvesen), kontaktperson og brannvannkilder i kartet.
- **Forsikring:** selskap, polise, egenandel og dekninger.

**Skader**
- **Typer:** brann, storm, snø, smågnagere, granbarkbille, sopp og råte, vilt, tørke, flom, ras og annet. Skaden tegnes som område, som punkt i kartet eller ved GPS-posisjonen.
- **Beregning:** berørte bestand med areal, volum og verdi beregnes fra planen.
- **Forsikringsvurdering** etter vilkårene: storm og snø krever over 2 ha og minst 25 % skadde trær, brann dekkes alltid, og følgeskader dekkes ikke.
- **Oppfølging** med frister, for eksempel å vente med opprydding til skaden er taksert og å fjerne vindfelt gran før billesvermingen.
- **Forsikringssak, bilder og timeliste:** skadenummer, takst og erstatning; bilder fra kamera; timeliste for vakthold og slokking ved brann (300 kr/t).
- **Skademelding:** kan kopieres, skrives ut med bilder eller lastes ned som GeoJSON.
- **Kobling til resten av planen:** brann blir en brannflate i PEFC-modulen, og opprydding og foryngelse kan legges inn i tiltaksplanen.


### ⚠ Varsel 5 døgn – skadevarsel for alle kommuner (`skadevarsel.js` på serveren, `js/skadevarsel-ui.js`)

Under Skogbrand › Varsel 5 døgn vises anslått skogskade fra storm og snøbrekk de neste 5 døgnene, og skogbrannfaren, for alle kommuner med skog. Kommunene med størst anslått skade står øverst.

- **Skogprofil per kommune (på serveren, fornyes hver 30. dag):**
  - SR16-rasterkartene fra NIBIO (treslag, middelhøyde og volum) hentes som bilder over kommunen. Oppløsningen er minst 100 m og høyst ca. 1000 piksler.
  - Bildene avgrenses med kommunegrensa fra Kartverket (skannlinjer).
  - Det gir areal per kombinasjon av treslag × høydeklasse × volumklasse, og hvor mye som har åpen kant mot hver av 8 vindretninger.
  - Serveren har en egen liten PNG-dekoder og trenger ingen avhengigheter.
- **Vær hver 3. time:** værprognosen (met.no Locationforecast) og skogbrannindeksen (met.no FWI) i et punkt i hver kommune, med User-Agent som identifiserer SkogIQ.ai.
- **Varsel:**
  - Storm og snøbrekk (snø over to døgn) regnes med modellene fra simuleringen, for hver dag og kombinasjon.
  - Sannsynlighet under 10 % og snø under 10 cm regnes som ingen skade, så rolig vær ikke gir støy over store skogarealer.
  - Brannfaren vises som nivå.
  - Kommuner med mindre enn 2 000 daa skog tas ikke med.
- **Skjermbildet:**
  - kommunene sortert etter samlet skade, storm, snøbrekk eller brannfare
  - søk, og stolper for hver av de 5 døgnene
  - din kommune uthevet
  - kart med kommunene som har varsel
- **«Simuler →»** åpner Kommune-fanen, analyserer kommunen (eller bruker lagret analyse) og starter skadesimuleringen med varslet skadetype og værprognosen i flere punkter.
- `GET /api/skadevarsel` (innlogget) gir varselet som JSON. `SKADEVARSEL=0` slår tjenesten av, for eksempel lokalt.

### 🧪 Simulering – mulig omfang før skaden skjer (`js/skadesim.js`, `js/skadesim-ui.js`)

Velg skadetype og værscenario. Appen anslår hvilke bestand som rammes, hvor stor andel som skades, berørt volum og verditap. Resultatet vises i tabell, i kartet (fargeskala per bestand og vindpil) og som en kurve for hvordan omfanget øker med hovedvariabelen. Scenarioet kan fylles ut med ferdige forslag eller fra værprognosen til Meteorologisk institutt (største verdier de nærmeste dagene).

| Skadetype | Variabler | Modell |
|---|---|---|
| 🌪 Storm / vindfall | vindkast, vindretning, mark (normal, bløt, tele), lauv | Kritisk vindkast per bestand ut fra trehøyde og treslag. Lavere ved nylig tynning, utynnede slanke trær, åpen kant mot vinden, råte og bløt mark, høyere med tele. Logistisk sannsynlighet. Inspirert av ForestGALES, med forenklede tall. |
| ❄ Snøbrekk | nysnø (cm), snøtype, temperatur, vind, lauv | Snølast i kronene (nysnø × tetthet × avskjæring) mot kritisk last etter treslag, slankhet (6–18 m), tetthet og tynning. |
| 🔥 Skogbrann – spredning | tørrhet (FFMC), vind, retning, timer til kontroll, startbestand (også valgt i kartet) | Kanadisk FBP: ISI fra vind og FFMC, spredningshastighet per drivstofftype (C2 gran, C3 moden furu, C4 ung bartreskog, D1/D2 lauv, S1 hogstflate), elliptisk spredning med vinden og korteste vei mellom nabobestand. Gir ankomsttid per bestand og brent areal over tid. Fare for toppbrann over ca. 10 m/min. |
| 🪲 Granbarkbille | dager over 20 °C i sverming, graddager over 5 °C, tørke, ferskt vindfall | Grunnrisiko per granbestand fra risikovurderingen, kombinert med sverming, sjanse for andre generasjon, tørkestress og yngleplass. |
| ☀ Tørke | dager uten nedbør, temperatur, kostnad for suppleringsplanting | Tørkestress for plantefelt og ungskog, høyest for gran og lav bonitet. Tapet regnes som kostnaden med å suppleringsplante. |

- **Volum og verdi** kommer fra planen. Verditapet er rotnetto ganger en tapsfaktor per skadetype: storm 35 %, snø 50 %, brann 70 % og bille 40 %.
- **Forsikring:** hvert scenario viser om skaden trolig dekkes av Skogbrands vilkår. For storm og snø gjelder 20 daa med minst 25 % skade.
- **Tiltak:** hvert scenario viser hva som kan gjøres på forhånd.
- **Lagring:** scenarioet lagres i planen (`S.skogbrand.simulering`).

Modellene er forenklede anslag for planlegging og beredskap, ikke prognoser. Koeffisientene kan kalibreres mot faktiske skader.

## Skifteplan – jordbruksskifter, gjødslingsplan og plantevernjournal (fanen «Skifteplan»)

Skifteplan for jordbruksarealet på eiendommen, bygget rundt kravene i
[forskrift om lagring og bruk av gjødsel mv. (2025)](https://lovdata.no/forskrift/2025-01-29-115) og forskrift om plantevernmidler.

- **Skifter**: hentes fra AR5 (fulldyrka, overflatedyrka og innmarksbeite på eiendommen) eller tegnes i kartet. Per skifte: vekst per år
  (forgrøde, planår og neste år), forventet avling, jordarbeiding, jordprøve (pH, P-AL, K-AL, K-HNO₃, mold) og notat.
  Jordsmonn (tekstur, drenering, organisk materiale, begrensning) og erosjonsrisiko hentes automatisk fra NIBIO (WMS
  `jordsmonn_harmonisert` og `jordsmonn_erosjonsrisiko`), og kan vises som kartlag.
- **Automatisk skifteinndeling** når skogbruksplanen opprettes (eget steg i genereringen), og med «Ny automatisk inndeling» i fanen:
  1. AR5-figurene (fulldyrka, overflatedyrka, innmarksbeite) er utgangspunktet – de er avgrenset av vei, vassdrag, skog og arealtype.
  2. Arealtypene holdes adskilt.
  3. Figurer over 20 daa deles der jordsmonnet skifter (NIBIOs jordsmonnkart, hentet som polygoner med egenskaper): sand/grus,
     silt og lettleire, mellomleire/stiv leire og organisk jord, og god eller svak naturlig drenering – slik at én blandprøve er
     representativ.
  4. Deler under 10 daa (eller 15 % av figuren) slås sammen med naboen; flater under 2 daa og striper under 8 m slås sammen med nabo av
     samme type eller utelates. Restbiter ryddes bort.
  5. Nummerering nord → sør, vest → øst. Hvert skifte får begrunnelse for inndelingen og jordsmonn (dominerende figur, andel,
     erosjonsrisiko). Store skifter får råd om antall delprøver (ca. 1 per 10–15 daa).
- **Gjødselbehov** etter NIBIOs Gjødslingshåndbok: normer for korn og eng/beite/grønnfôr, korrigert for avling, moldinnhold, forgrøde,
  P-AL og K-AL/K-HNO₃. Oljevekster, belgvekster, potet og grønnsaker har veiledende anslag (merket i appen).
- **Gjødslingsplan** (§ 26): mineral- og husdyrgjødsel per skifte med N/P/K, forslag som dekker resten av behovet (delt gjødsling på eng med
  flere slåtter), «Utført»-knapp, sum mot behov, utskrift med kartskisse over skifteinndelingen, og CSV.
- **Plantevernjournal**: integrert plantevern (årlig sjekkliste), sprøytejournal (skifte, kultur, preparat, dose, skadegjører, begrunnelse,
  stadium, vær, behandlingsfrist → tidligste høsting, effekt, utført av) og vannjournal-merknad for skifter under 50 m fra vann (AR5).
- **Krav**: påkrevd gjødslingsplan (> 25 daa, eller > 5 daa potet/grønnsaker), manglende felt, jordprøvealder (8 år, 4 år for
  fosforkrevende kulturer), pH, høy P-AL, N/P over behov, fosforgrense fra 2027 (2,8 → 2,5 → 2,3 kg P/daa i snitt over tre år; Rogaland og
  Troms/Finnmark egne grenser), spredeperiode og nedmolding for husdyrgjødsel, erosjon ved høstpløying og ensidig vekstskifte. Avvik vises
  også under Innsikt i Oversikt.

Kilder: [Landbruksdirektoratet om § 26](https://www.landbruksdirektoratet.no/nb/jordbruk/miljo-og-klima/husdyrgjodsel-og-gjodsling/forskrift-om-lagring-og-bruk-av-gjodsel-mv.-kommentarer-til-regelverk/-26.krav-til-gjodslingsplan),
[NIBIO Gjødslingshåndbok](https://www.nibio.no/tema/jord/gjodslingshandbok),
[Mattilsynet: krav til sprøytejournalen](https://www.mattilsynet.no/planter-og-dyrking/plantevernmidler/veileder-til-forskrift-om-plantevernmidler/journalforing-ved-bruk-av-plantevernmidler/krav-til-sproytejournalen),
[NLR: plantevernjournalen](https://www.nlr.no/nyhetsarkiv/default/2025/slik-fyller-du-ut-plantevernjournalen).
Tallene for husdyrgjødsel er typiske verdier – bruk egen gjødselanalyse når den finnes.

## Grøfteplan – drenering av skifter (Skifteplan › skifte › Grøfteplan)

I hvert skifte kan du lage en systematisk grøfteplan. Logikken ligger i `js/drenering.js` og grensesnittet i `js/drenering-ui.js`.

- **Grøfteavstand og dybde** foreslås fra jordarten (NIBIO jordsmonn) og årsnedbøren, etter NLRs tabell:

  | Jordart | 600–800 mm | 800–1200 mm |
  |---|---|---|
  | Leire og silt | 5–8 m | 4–8 m |
  | Morene | 6–12 m | 6–10 m |
  | Sterkt omdannet myr | 6–8 m | 4–8 m |
  | Lite omdannet myr | 10–12 m | 8–10 m |

  - Sand er et anslag. Der er usystematisk grøfting vanligst.
  - Svak naturlig drenering gir avstand i nedre del av intervallet.
  - Dybden er 0,9–1,0 m på fastmark og 1,2–1,5 m på myr.
  - Alt kan endres.
- **Terrenget** hentes fra Kartverkets høydedata som et rutenett over skiftet. Et plan tilpasset terrenget gir fallretning og helning.
  - **Samlegrøften** legges med fallet, med utløp i laveste ende. Utløpsrøret skal være uslisset og minst 2 m.
  - **Sugegrøftene** legges på tvers av fallet, med så mye vinkel på kotene at de får minst 1:200 fall mot samlegrøften. Vinkelen er maks 35°.
  - **Lange sugegrøfter:** Én samlegrøft betjener sugegrøfter på opptil 200 m på hver side. Er skiftet bredere, legges det flere samlegrøfter.
  - **Lite fall:** Er terrenget for flatt til å gi fall, varsler planen at fallet må lages med dybden.
- **Rør:** Sugegrøftene har 50/60 mm drensrør. Samlegrøften dimensjoneres for 0,1 l/s per daa etter Manning for korrugert rør (n = 0,016). Vanlige dimensjoner er 60, 100, 118, 160 og 200 mm ytre diameter.
- **Økonomi:**
  - Kostnaden regnes per meter grøft (standard 50 kr/m for grøftehjul, plog eller kjedegraver) og per kum.
  - Tilskuddet er 4000 kr/daa for systematisk grøfting.
  - Netto kostnad vises per daa og år over 30 år med 4 % rente, og omregnes til kg korn per daa og år.
- **Søknad og gjennomføring:**
  - Planen har status (plan, søkt, innvilget, utført, ferdigmeldt) og felt for om arealet er grøftet før, utløp, oppstart, ferdig, søknadsdato og faktisk kostnad.
  - «Skriv ut dreneringsplan» lager planen til søknaden: arealet, utførelse, kart over grøftene, kostnad og tilskudd, og miljøvurdering.
  - Søknaden sendes kommunen (Altinn) **før arbeidet starter**. Det gis ikke tilskudd til påbegynt arbeid.
- **Til grøftemaskinen:** grøftene som Shapefile (WGS84) og GeoJSON med type, rør, lengde, fall og dybde.
- **I kartet:** Grøftene vises i skiftekartet med samlegrøft, sugegrøfter og utløp.

## Krav og frister (KSL › Krav og frister)

Alle dokumentasjonskravene for gården er samlet på ett sted. Hvert krav vurderes ut fra dataene i planen og vises med status (mangler, følg opp, OK), tekst, frist, hjemmel med lenke og «Gå til». Logikken ligger i `js/krav.js` og grensesnittet i `js/krav-ui.js`.

- **Gjødsel og jord:**
  - gjødslingsplan med skiftekart
  - gjødseljournal (årlig fra 2026)
  - jordprøver (maks 8 år)
  - fosfor per daa mot grensen (3,5 kg P/daa fram til 2027, deretter lavere)
  - spredetid for husdyrgjødsel
  - lagerkapasitet for husdyrgjødsel (minst 8 måneder)
  - nok spredeareal for fosforet i husdyrgjødsla (beregner hvor mange daa som mangler)
- **Plantevern:** autorisasjonsbevis (10 år), funksjonstest av sprøyte (3 år), plantevernjournal med IPV og karenstid.
- **Søknader og tilskudd:**
  - produksjonstilskudd (15. oktober, og del 1 for husdyr 15. mars), med arealer fra skifteplanen
  - RMP (15. oktober), med forslag til tiltak fra skifteplanen: stubb over vinteren, direktesåing og nedfelling
  - drenering: søknad før oppstart og ferdigmelding etter utførelse
- **Miljø:** vegetasjonssone mot vassdrag, og høstpløying på erosjonsutsatt jord (regionale miljøkrav).
- **Husdyr:**
  - Husdyrregisteret: hendelser innen 7 dager
  - legemiddeljournal, som oppbevares minst 5 år, med tilbakeholdstid for melk og kjøtt og tidligste slaktedato
  - beite for storfe: 8 uker i løsdrift, 16 uker på bås i sone 1–4 og 12 uker på bås i sone 5–7
- **Skog:** foryngelsesplikt innen 3 år etter hogst, per bestand.
- **KSL og HMS:** årlig egenrevisjon, periodiske kontroller og avvik.
- **Årshjul:** frister for de neste 12 månedene. Kravoversikten kan skrives ut.
- **Registre** for det som ikke føres andre steder: husdyrslag og oppstalling, husdyrgjødsel per år, lagervolum og leid spredeareal, søknadsdatoer, beitesesong og legemiddeljournal.
- Regler for spredetid, fosforgrenser, RMP og regionale miljøkrav varierer mellom fylker og vannområder. Kravene er en hjelp til å holde orden, ikke en juridisk vurdering.

## Maskin – John Deere og ISOBUS (Skifteplan › 🚜 Maskin)

Skifteplanen henger sammen med traktoren: data går ut til skjermen, og utført arbeid kommer tilbake til gjødseljournalen, sprøytejournalen, avlingen per skifte og KSL. Logikken ligger i `js/maskindata.js` (ingen DOM), grensesnittet i `js/maskin-ui.js` og mellomleddet til John Deere i `jd-relay.js`.

**Til traktoren** (John Deere Gen4/G5 og andre ISOBUS-terminaler):
- **Skiftegrenser** som Shapefile (WGS84), med kolonnene CLIENT, FARM og FIELD, slik at skjermen kan knytte dem til kunde, gård og skifte.
- **Kjørespor (AB-linjer)** langs den lengste siden av hvert skifte, forlenget over hele skiftet. Linjene kan vises i kartet. De gir mindre overlapp og færre hull.
- **Gjødselkart (Rx)** for en planlagt gjødsling, med kolonnene `RATE_KGHA` (kg/ha) og `RATE_DAA`.
  - Har skiftet avlingskart fra en tidligere høsting, deles det i soner for lav, middels og høy avling.
  - N justeres etter forventet avling i sonen med Gjødslingshåndbokas korreksjon (kg N per 100 kg avling), maks ±25 %.
  - Gjødsel flyttes dit avlingspotensialet er, uten at totalen øker.
- **ISOXML** (ISO 11783-10, `TASKDATA/TASKDATA.XML`) med kunde, gård, skifter (PFD/PLN), AB-linjer (GGP/GPN) og oppgaver med behandlingssoner (TSK/TZN/PDV, DDI 0006 i mg/m²).
- **Overføring:**
  1. **USB:** «Last ned til USB (ZIP)». Pakk ut på rota av en USB-pinne, slik at mappa `Rx` ligger øverst. På skjermen: Data Manager › Import Data. `LES_MEG.txt` i pakka forklarer stegene.
  2. **Trådløst:** «Send til Operations Center» legger ZIP-fila under Filer i organisasjonen. Derfra sendes den til skjermen med Data Sync eller «Send til maskin» (JDLink).

**Fra traktoren:**
- **Kilder:**
  - Shapefile-eksport fra Operations Center (ZIP, også deflate-komprimert), som punkter eller flater.
  - ISOXML TASKDATA med tidslogger (`TLG*.XML/BIN`, DDI 1/2/6/7).
  - Henting rett fra Operations Center (Field Operations → Shapefile, metrisk).
- **Gjenkjenning:** Kolonnene gjenkjennes automatisk (AppliedRate, Yld_Mass_Dry, Product, IsoTime …). Type og enhet kan overstyres før innlesing. UTM-filer (f.eks. EUREF89 UTM 32/33) regnes om.
- **Fordeling på skiftene:** Punktene fordeles på skiftene med snitt, dekning og overlapp.
  - **Gjødsling:** registreres som utført i gjødseljournalen. En planlagt gjødsling med samme produkt merkes utført med faktisk mengde og dato, og den planlagte mengden tas vare på. Produktet kjennes igjen fra navnet («YaraMila 22-3-10», «OPTI-KAS») og NPK leses fra navnet.
  - **Sprøyting:** går til sprøytejournalen med preparat og dose i ml/daa. Skadegjører, begrunnelse og karenstid fylles ut etterpå, og kontrollen varsler til det er gjort.
  - **Høsting:** gir registrert avling per skifte og et avlingskart i 20 m-ruter. Det brukes i neste års gjødselkart.
- **Duplikater:** Samme fil leses ikke inn to ganger.
- **KSL:** 1.1.3 (skifteregistrering), 1.2.3 (gjødseljournal) og 1.5.4 (sprøytejournal) dokumenteres fra maskindataene. KSL viser hvor mange registreringer som kom fra maskinen.

**Økonomi:** Gevinsten regnes ut per år, med egne priser for gjødsel, korn og sprøytemiddel:
- avvik fra gjødslingsplanen i kg og kroner
- overlapp i prosent og kroner, som viser verdien av seksjonskontroll og AB-linjer
- gjødsel flyttet med variabel gjødsling
- avling mot forventet i kroner
- antall journalføringer som ikke måtte føres for hånd

**Oppsett av John Deere Operations Center** (valgfritt; alt over fungerer også med filer):
1. Registrer en applikasjon på [developer.deere.com](https://developer.deere.com). Be om tilgang til Organizations, Fields, Field Operations og Files.
2. Legg inn Redirect URI `https://skogiq-production.up.railway.app/api/jd/callback`.
3. Sett miljøvariablene på Railway:
   - `JD_CLIENT_ID` og `JD_CLIENT_SECRET`
   - `JD_REDIRECT` (som over)
   - `JD_API`: `https://partnerapi.deere.com/platform` når appen er godkjent for produksjon. Standard er sandkassen `https://sandboxapi.deere.com/platform`.
   - `JD_FIL` (valgfri): husker tilkoblingene mellom omstarter.
4. I appen: Skifteplan › Maskin › «Koble til John Deere». Har appen ikke tilgang til organisasjonen ennå, sendes du til Deeres side for å gi tilgang og deretter tilbake.

Klienthemmeligheten og tokenene ligger bare på serveren. Nettleseren har en tilfeldig nøkkel som peker til tilkoblingen. Token fornyes automatisk med refresh token. Tilbake-adressen må være appens egen, så serveren kan ikke brukes til å videresende brukere til andre sider.

## Min profil og skylagring – planene lagres på serveren

Hver bruker har en **profil**, og **planene lagres på SkogIQ-serveren**. Brukeren er da ikke avhengig av data på én
enhet. Logg inn på en ny PC, et nettbrett eller en mobil, så kommer planene automatisk.

### Min profil

Profilen åpnes med avatar-knappen nederst i menyen eller lenken «👤 Min profil». Den lagres med brukeren på serveren
(`/api/konto/profil`, `auth.js`).

- **Felt:** navn, telefon, rolle (skogeier, bonde, rådgiver, entreprenør), gård/foretak, organisasjonsnummer, adresse,
  postnummer/sted, kommune, skogeierandelslag og «om gården og skogen».
- **Kontroll av feltene:** telefon, 9-sifret organisasjonsnummer og 4-sifret postnummer sjekkes. Feltene har
  makslengder.
- **Bruk av profilen:**
  - Kommunen foreslås når brukeren lager en ny plan.
  - «Spør AI» får rollen og teksten om gården.
  - Administrator ser rolle, foretak, kommune og telefon i brukerlisten.
- **Konto:** e-post og passord endres i samme dialog. Det krever nåværende passord.

### Skylagring (`sky-lager.js` på serveren, `js/sky.js` i appen)

- **Lagring:**
  - Én mappe per bruker (sha256 av brukernavnet) under `SKY_MAPPE`. Standard er mappen `sky` ved siden av
    `BRUKER_FIL`, altså `/data/sky` på Railway-volumet.
  - Én JSON-fil per plan (gzip + base64), skrevet via midlertidig fil.
  - De **10 siste versjonene** av hver plan tas vare på.
  - Slettede planer ligger i **papirkurven i 30 dager**.
  - Hver bruker har 300 MB og maks 1000 planer.
- **Synkronisering:** enheten har fortsatt en lokal kopi (IndexedDB), så appen virker uten nett.
  - Planen som er åpen, sendes 5 sekunder etter hver endring og sjekkes hvert minutt.
  - Alle planene synkroniseres ved innlogging, når vinduet får fokus, når nettet kommer tilbake og hvert femte minutt.
  - **Første gang** lastes alle planene på enheten opp. Planer som bare finnes i skyen, lastes ned.
  - Er en plan endret på to enheter (409), slås endringene sammen med samme fletting som PC↔mobil. Registreringer,
    tiltak, sporlogger og oppdrag fra begge sider beholdes.
  - En plan som er slettet på én enhet, fjernes på de andre. Den kan ikke vekkes til live av en enhet som ikke har fått
    med seg slettingen (410). Den kan bare gjenopprettes fra papirkurven.
- **Planer:**
  - Statuskortet viser «☁ Planene er lagret i skyen», sist synkronisert, antall planer og plassen som er brukt.
  - Hver plan er merket «☁ lagret» eller «☁ lagrer …».
  - Knappene er «⇅ Synkroniser nå», «🗑 Papirkurv» (gjenopprett eller slett for godt) og «🕘 Versjoner» per plan.
    Gjenopprettes en eldre versjon, lagres den som den nyeste, så ingenting går tapt.
- **SkogIQ Felt** bruker den samme skylagringen. Med innlogging kommer planene automatisk, uten QR-kode. QR-koden kan
  fortsatt brukes til å dele en plan med en annen person.
- **Flere brukere på samme enhet:** planene merkes med eier, og hver bruker ser bare sine egne.
- **API (krever innlogging):**
  - `GET /api/sky/planer[?slettede=1]`
  - `GET|PUT|DELETE /api/sky/planer/:id`
  - `GET /api/sky/planer/:id/info`
  - `GET /api/sky/planer/:id/versjoner`
  - `POST /api/sky/planer/:id/gjenopprett`
  - `GET|PUT /api/konto/profil`
- **Administrator:** antall planer og plass i skyen vises per bruker. Sletter administrator en bruker, slettes også
  brukerens planer i skyen.

## Innlogging, registrering og admin

Hver bruker registrerer seg med navn, **e-postadresse (brukes som brukernavn)** og passord, og må logge inn for å bruke
løsningen. Eldre brukernavn (som administratoren fra `APP_BRUKER`) virker fortsatt, og e-post kan legges til under
«Min konto».
Innloggingssiden har fanene «Logg inn» og «Registrer deg». Feltene er merket slik at nettleseren tilbyr å huske
brukernavn og passord. Økten varer i 30 dager.

* **Passord** lagres bare som scrypt-hash med eget salt per bruker, aldri i klartekst.
* **Krav:** brukernavnet er en gyldig e-postadresse. Passordet er minst 8 tegn og kan ikke inneholde navnet foran @.
* **Beskyttelse mot misbruk:** høyst 10 feil passord per IP på 15 minutter, og høyst 5 registreringer per IP i timen.
* **Min konto** (i Om-boksen): bytt passord og legg til eller endre e-post. Krever nåværende passord. Nytt passord gjør
  gamle økter ugyldige.
* **Glemt passord** (lenke under innloggingen):
  * Brukeren skriver e-postadressen. Svaret er det samme uansett om adressen finnes, så ingen kan finne ut hvem som
    er registrert. Høyst 5 forsøk per IP i timen.
  * Med e-posttjeneste (`EPOST_NOKKEL` + `EPOST_FRA`, Resend) får brukeren en lenke på e-post som gjelder i én time.
  * Uten e-posttjeneste går forespørselen til administrator. Den vises med 🔑 på adminsiden, der «Lag lenke for nytt
    passord» gir en lenke som gjelder i 24 timer. Lenken kan kopieres eller sendes med «Send e-post».
  * Lenken åpner «Velg nytt passord» på innloggingssiden, kan brukes én gang og logger brukeren inn.
* **Velkomst** etter innlogging, én gang per dag (`js/velkommen.js`):
  * hilsen med fornavnet («God morgen, Kari!»)
  * en humoristisk skogslinje som passer til været
  * dagens vær ved eiendommen fra MET, med driftsråd (frost, mye nedbør, sterk vind, mye snø)
  * en motiverende tekst om tiltakene på eiendommen som er åpen: hva som står for tur i år, hva som har ventet, hvor
    du bør begynne, og hva som er gjort
  * knapp til Tiltak
* **Bruksstatistikk** telles per bruker og dag:
  * sidevisninger
  * kall til serveren
  * aktive minutter, bare når brukeren klikker, taster eller ruller og siden er synlig
  * hvilke moduler (faner) som åpnes

  Planene ligger fortsatt på brukerens egen enhet og sendes ikke til serveren.
* **Adminsiden (`admin.html`)** er bare tilgjengelig for administratorer, og lenken vises i Om-boksen. Den viser:
  * registrerte brukere og aktive brukere i dag, siste 7 og siste 30 dager
  * sidevisninger og aktiv tid
  * aktive brukere per dag i et diagram
  * mest brukte moduler
  * en tabell over brukerne med registreringsdato, sist aktiv, innlogginger, aktive dager, aktiv tid, sider og mest
    brukte moduler

  Administratoren kan sperre og åpne brukere, lage lenke for nytt passord og slette brukere. En sperret bruker logges ut
  med en gang.

  **To administratornivåer:**
  * **Hovedadministrator** (merket «hovedadmin»): brukeren i `APP_BRUKER` og navnene i `APP_ADMIN`. De settes på serveren, så bare eieren av Railway-prosjektet kan endre dem. Er ingen satt, er den eldste administratoren hovedadministrator.
    * Bare hovedadministratorer kan gi og fjerne administratorrettigheter («Gjør til admin» / «Fjern admin»).
    * En hovedadministrator kan ikke sperres, slettes, få passordlenke eller miste admin fra adminsiden.
  * **Administrator** (merket «admin»): utnevnt av en hovedadministrator.
    * Har samme tilgang til adminsiden og kan administrere vanlige brukere.
    * Kan ikke gi admin videre, og kan ikke sperre, slette eller lage passordlenke for andre administratorer. De radene viser 🔒.
  * Reglene sjekkes på serveren (`kanEndre` i `auth.js`), ikke bare i adminsiden.

**Oppsett på Railway (miljøvariabler, aldri i koden):**

| Variabel | Betydning |
|---|---|
| `APP_REGISTRERING=1` | slår på registrering og innlogging |
| `BRUKER_FIL=/data/brukere.json` | lagrer brukere og statistikk på et Railway-volum montert på `/data`. Uten volum forsvinner de ved neste utrulling, og adminsiden varsler om det. |
| `APP_BRUKER` + `APP_PASSORD` | oppretter administratoren første gang serveren starter. Bytt passordet i appen etterpå. |
| `APP_ADMIN` | flere administratornavn, kommaseparert. Navnene er reservert og kan ikke registreres av andre. |
| `APP_REGISTRERINGSKODE` | valgfri kode som må oppgis for å registrere seg |
| `ADMIN_TILBAKESTILL` | nødløsning når en administrator er låst ute: sett den til administratorens e-post/brukernavn. Ved oppstart skriver serveren en lenke for nytt passord i loggen (Railway › Deployments › View logs). Lenken gjelder 24 timer og kan brukes én gang, og den lages bare for administratorer. Fjern variabelen når passordet er byttet. |
| `APP_HEMMELIGHET` | valgfri nøkkel for øktene. Uten den lages en tilfeldig nøkkel som lagres i `BRUKER_FIL`. |
| `EPOST_NOKKEL` + `EPOST_FRA` | valgfritt: API-nøkkel til Resend og avsender (f.eks. `SkogIQ <noreply@ditt-domene.no>`). Da sendes lenken for glemt passord på e-post. |

Uten `APP_REGISTRERING` og uten `APP_BRUKER`/`APP_PASSORD` er innloggingen av. På GitHub Pages logger appen inn mot
Railway-serveren med token.

## Publisering på Railway

I produksjon: **https://skogiq-production.up.railway.app** (Railway-prosjekt `skogiq`, tjenesten er koblet til `main` og publiseres på nytt ved hver endring i `skogbruksplan/`).

Appen er statisk og kjøres med en liten Node-server uten avhengigheter (`server.js`). Den har komprimering, ETag/304,
sikkerhetshoder og helsesjekk på `/healthz`. Testfiler, verktøy og konfigurasjon publiseres ikke.

1. Gå til [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub repo** → velg `trond-web/trond-repos`.
2. Under tjenestens **Settings**:
   - **Root Directory**: `/skogbruksplan`
   - **Branch**: grenen som skal publiseres (f.eks. `main`)
   - **Start Command**: `node server.js`, **Healthcheck Path**: `/healthz`, **Watch Paths**: `/skogbruksplan/**`
     (Railway har faset ut `railway.json` som «Config File»; filen ligger igjen som dokumentasjon av innstillingene)
3. **Networking** → **Generate Domain** for å få en offentlig adresse (`*.up.railway.app`), eller legg til eget domene.

Railway bygger med Railpack (Node ≥ 20) og starter `node server.js` på porten i `PORT`. Ingen miljøvariabler er nødvendige –
AI-nøkkelen legges inn av hver bruker i appen og lagres bare i nettleseren.

Lokalt: `npm start` (port 8080) eller `PORT=3000 npm start`. Tester: `npm test`.

## Bratthet og drivbarhet (kartlaget «⛰ Bratthet – drivbarhet» og den virtuelle skogen)

Viser hvor terrenget er for bratt til at skogen kan drives med vanlige skogsmaskiner. Helningen regnes fra Kartverkets
høydedata (DTM1, punkt-API) i et rutenett over eiendommen. Rutenettet har høyst ca. 3 000 punkter, med 10 m mellom
punktene på små eiendommer og grovere på store. Høydene hentes med 50 punkter og 8 samtidige kall om gangen.

| Helning | Klasse | Driftsmetode |
|---|---|---|
| under 33 % (18°) | vanlig drift | hjulgående hogstmaskin og lassbærer |
| 33–50 % | bratt (gult) | krevende og dyrere for vanlige maskiner |
| 50–75 % | spesialdrift (oransje) | **ikke drivbart med vanlige maskiner**: vinsjstøttet maskin, gravedrift med midlertidige driftsveier (opptil ca. 75 % / 37°) eller taubane |
| 75–85 % | vinsj eller taubane (rødt) | bare vinsjstøttet maskin (opptil ca. 80–85 % / 38–40°) eller taubane |
| over 85 % | bare taubane (lilla) | i praksis ikke drivverdig skog |

Grensene kommer fra NIBIO-rapporten [Skogsmaskiner i stroppen (Belbo og Hoffmann 2024)](https://verdiskapingsfondet.no/wp-content/uploads/2024/06/Skogsmaskiner_i_stroppen_prosjektrapport.pdf):

* Landsskogtakseringen regner terreng under 34 % som tilgjengelig for hjulmaskiner. Over 33 % blir drift med vanlige
  skogsmaskiner «nokså utfordrende».
* Hogstmaskin uten vinsj har en øvre grense rundt 38° (78 %), lassbærer rundt 35° (70 %).
* Over 30° (58 %) kan snøskred løse ut. Det markeres med eget varsel.

**I hovedkartet** slås kartlaget på i lagvelgeren. Første gang regnes brattheten ut, og resultatet lagres i planen.

* Bratte områder vises som fargede ruter, med tegnforklaring.
* Hvert bestand får andel areal per klasse, snitthelning og makshelning.
* Bestandsdetaljen viser en fargestolpe og en vurdering, for eksempel «65 % av arealet er brattere enn 50 % – ikke drivbart
  med vanlige skogsmaskiner».

## Kulturminner i alle kart (kartlaget «🏛 Kulturminner (Riksantikvaren)»)

Kulturminner fra Riksantikvaren vises på samme måte som naturtypene (`js/kulturminner.js`):

- **Kartet:**
  - Kartlaget viser lokaliteter, sikringssoner og ikoner (WMS `kart.ra.no/wms/kulturminner2`). Fredede, listeførte og
    uavklarte vises med Riksantikvarens farger.
  - Laget er på som standard i alle faner, og valget huskes.
  - Klikk i kartet gir navn, kategori, art og vernestatus (for eksempel «Automatisk fredet»), om det finnes en
    sikringssone, og lenke til Kulturminnesøk.
- **SkogIQ Felt:** kartlaget er med sammen med naturtyper og arter (Mer → Kartlag), og bestandskortet viser
  kulturminner i bestandet.
- **Bestand:** kulturminner fra PEFC-datagrunnlaget som ligger i bestandet, vises med råd om å holde sikringssonen
  fri (PEFC krav 30).
- **Rapporter, oppdrag og VR-minikartet:** sikringssonene tegnes i brunt, med tegnforklaring.
- **AR i felt:** varslet om kulturminner fra før.
- **Kommuneanalyse:**
  - Fredede kulturminner (sikringssoner fra api.ra.no) hentes for hele kommunen. For Nannestad er det ca. 570.
  - Hogstflatene som berører dem, merkes «🏛 kulturminne», og popupen viser hvilke.
  - Sikringssonene tegnes i kartet.
  - «Skjul flater med kulturminner» tar dem ut, og eksporten har kolonnen `KULTURMINNER`.
  - Analyser som er lagret før denne versjonen, får kulturminnene første gang de åpnes.

## NiN-naturtyper og arter (kartlagene «🌿 Naturtyper (NiN)» og «🦉 Arter», bestand og kommuneanalysen)

Viser registrerte naturverdier fra Miljødirektoratet (`js/naturdata.js`). Utvalget er det samme som i PEFC-modulen:
- **NiN-naturtyper** med moderat kvalitet eller bedre, eller som er truet eller nær truet.
- **Arter av nasjonal forvaltningsinteresse** som er rødlistet (CR, EN, VU, NT) eller prioriterte, eller som har hi-,
  spill- eller yngleområde.

- **I alle kart:**
  - Hovedkartet i alle faner, inkludert Kommune, PEFC, Veier og Skogbrand. Lagene er på som standard, som
    nøkkelbiotopene, og valget huskes.
  - SkogIQ Felt på mobilen. Lagene og nøkkelbiotopene (MiS) vises der også. De kan slås av under Mer → Kartlag, og
    bestandskortet viser naturverdiene i bestandet.
  - Kartene i rapportene og i oppdragene, med tegnforklaring.
  - Minikartet i den virtuelle skogen (VR).
  - AR i felt viste dem fra før.
- **Kartbildene** hentes fra ArcGIS `export` med samme utvalg som ellers (`layerDefs`). Store funksjonsområder for
  vanlige arter, som trekkveier og beite for elg, og dekningskartet for NiN, legger seg derfor ikke over hele kartet.
  Rødlistestatus som «NTº» (med tegn bak koden) tolkes nå riktig, også i PEFC-kontrollen.
- **Kartet:**
  - NiN-naturtyper er farget etter lokalitetskvalitet, og funksjonsområder for arter vises som eget lag.
  - Klikk i kartet gir naturtype, kvalitet, truethet, kartleggingsår og lenke til faktaark. For arter vises funksjon,
    rødlistestatus og om arten er prioritert.
  - Når planlagene også er på, kommer alt i én popup.
- **Bestand:** naturtyper og artsområder fra PEFC-datagrunnlaget som overlapper bestandet, vises i bestandsdetaljen,
  med påminnelse om skogbiologisk vurdering før hogst (PEFC krav 22).
- **Kommuneanalyse:**
  - Naturtyper og arter hentes for hele kommunen. For Nesodden er det ca. 1 800 naturtyper og 480 artsområder.
  - Hver skogflate som berører en naturtype eller art, merkes med «🌿/🦉 naturverdi» i listen. Popupen viser hvilke
    naturtyper og arter det gjelder, med lenke til faktaark.
  - Polygonene tegnes i kartet.
  - Med «Skjul flater med naturtyper/arter» kan de tas ut av forslagene.
  - Eksporten har kolonnene `NATURTYPER_NIN` og `ARTER`.
  - Data hentes én gang per analyse og lagres.

## Naboeiendommer – har eller mangler skogbruksplan (kartlaget «🏡 Naboeiendommer»)

Kartlaget viser eiendommene rundt eiendommen som er åpen, og om de har skogbruksplan (`js/naboeiendommer.js`).

- **Eiendomsflatene:**
  - Teigene hentes fra Kartverkets eiendom-API (`/eiendom/v1/punkt/omrader`), 500 m rundt eiendommen.
  - Store eiendommer deles i flere søkesirkler (maks 3 km radius og 500 teiger per søk).
  - Teigene slås sammen per matrikkelenhet (gnr/bnr/fnr). Gnr/bnr vises som etikett fra zoom 15.
- **Status og farge:**
  - **Eiendommen din** – rød kant.
  - **Har plan i SkogIQ.ai** – grønn. Matches på kommune og gnr/bnr mot planene dine.
  - **Har skogbruksplan (NIBIO)** – blå. Minst 10 % eller 10 daa av eiendommen er dekket av NIBIOs skogbruksplan
    (`skogbruksplan/hogstklasser`). Dekningen leses piksel for piksel fra ett WMS-bilde (UTM33) over hele området.
    Takståret slås opp ved klikk (GetFeatureInfo, `regaar_korr`).
  - **Mangler skogbruksplan** – oransje, stiplet. Eiendommen kan også være uten skog.
  - **Liten eiendom** – grå. Under 5 daa, regnes ikke som skogeiendom.
- **Klikk:**
  - En eiendom uten plan i SkogIQ.ai får knappen **«Lag skogbruksplan»**. Den lager planen fra gnr/bnr, og planen
    som er åpen, lagres først.
  - En eiendom med plan i SkogIQ.ai får **«Åpne planen»**.
- Tegnforklaringen viser antall per status. Når en annen plan åpnes, hentes naboeiendommene for den.

## 🌲 Oslomarka og markagrensa (`js/marka.js`)

Når eiendommen ligger i området rundt Oslo, sjekkes markagrensa automatisk. Grensa (lovens virkeområde) hentes fra Kartverkets WFS (`wfs.geonorge.no/skwms1/wfs.markagrensen`, Klima- og miljødepartementet). Den klippes til et område på et par kilometer rundt eiendommen og lagres i planen (`S.marka`), slik at sjekkene virker uten nett. Andre steder i landet hentes ingenting.

- **Oversikt › Oslomarka – markaloven:**
  - hvor stor andel av eiendommen som ligger i Marka, og hvor mange bestand
  - hva loven betyr for skogeieren, med lenker til Lovdata:
    - Skogbehandling og hogst er unntatt (§ 2).
    - Bygging er forbudt, også veier (§ 5). Landbrukstiltak kan bare tillates med plan (§ 6) eller dispensasjon (§ 15).
    - Motorferdsel følger markaloven (§ 10), ikke motorferdselloven. Transport i skogbruksnæringen er tillatt, og grusvei regnes som utmark.
    - Det skal tas hensyn til friluftslivet.
- **Kartlag** «🌲 Markagrensa (Oslomarka)»: en tynn, stiplet grønn linje uten fyll, tegnet fra grensa i planen. Er grensa ikke hentet ennå, vises bare grenselinja fra Kartverkets WMS.
- **Bestand:** andel i Marka i bestandsdetaljene.
- **Veier:** en planlagt vei eller en vei under bygging som går gjennom Marka, får varsel om byggeforbudet.
- **Tømmertransport:** når velteplassen ligger i Marka, får du informasjon om § 10.
- **Oppdrag og SkogIQ Entreprenør:** hensyn for bestandene i oppdraget som ligger i Marka (stier og løyper, motorferdsel, nye veier).
- Den ukentlige kildesjekken følger med på markaloven, markalovforskriften og tjenestene til Kartverket.

Kartgrensa er et hjelpemiddel. Juridisk gjelder grensa som er fastsatt i lov og forskrift.

## Kommunale planer og reguleringer – muligheter og begrensninger

Kortet **Kommunale planer** i Oversikt viser hva kommuneplanen, kommunedelplanene og reguleringsplanene sier om
eiendommen, og hva det betyr for skogeieren (`js/arealplan.js`, kodetabell i `js/arealplan-koder.js`).

- **Kilde:** DiBKs nasjonale arealplankart (`nap.ft.dibk.no`, WMS). Det er en kopi av kommunenes planregistre som
  oppdateres jevnlig. Tjenesten har CORS, så den hentes rett fra nettleseren.
- **Henting:** én UTFGrid per tema over eiendommen, med ruter på ca. 10 m (grovere for store eiendommer, maks 2048 px).
  Hver rute har egenskapene til flaten som ligger der. Dette gir arealformål, hensynssoner og planområder uten å laste ned
  tunge geometrier. Ni lag (kommuneplan, kommunedelplan og regulering × formål, hensyn og planområde) hentes parallelt
  på om lag ett sekund. Lag som feiler, hoppes over.
- **Analyse:**
  - Rutene innenfor eiendomsgrensen telles. Gjeldende formål er reguleringsplan foran kommunedelplan foran
    kommuneplan.
  - Hensynssonene telles fra alle plannivåer.
  - Resultatet gir areal og andel per formål, hensynssone og plan, både for eiendommen og for hvert bestand.
  - Det lagres i planen som `S.arealplan`.
- **Muligheter og begrensninger:** arealformålene er samlet i grupper:
  - LNFR
  - LNFR spredt
  - bolig
  - fritid
  - annen bebyggelse
  - råstoff
  - samferdsel
  - grønnstruktur
  - vern
  - sjø og vassdrag
  - forsvar
  - fare

  Gruppene og hver hensynssone (H110–H910) har tekst om hva de betyr for drift, utbygging og verdier. Eksempler: skred
  (H310), flom (H320), høyspent (H370), friluftsliv (H530), landskap (H550), naturmiljø (H560), kulturmiljø (H570) og
  båndlegging (H720/H730). Soner som kan stoppe hogst eller veibygging, eller kreve tillatelse, vises først.
- **Kartet:**
  - Kartlagene «🏘 Kommuneplan – arealformål og hensynssoner» og «📐 Reguleringsplaner» ligger over bestandsfargene.
  - Klikk i kartet gir formål, felt, hensynssoner og lenke til planen i kommunens planinnsyn.
- **Bestand:** bestandsdetaljen har en linje med planformål og hensynssoner. Ved alvorlige soner vises et råd.
- Navn og farger på over 370 arealformålskoder (pbl 2008 og eldre pbl 1985) er hentet fra DiBKs tegnforklaring.
- Planbestemmelsene er juridisk bindende og vises ikke i appen. Kortet lenker derfor til kommunens planinnsyn.

## Markfuktighet – våt mark (kartlaget «💧 Markfuktighet» og den virtuelle skogen)

NIBIOs markfuktighetskart (DTW, «depth-to-water») er laget fra laserdata og viser hvor dypt det er til grunnvannet.
Der grunnvannet står høyt, er marka bløt og tåler lite kjøring. Da blir det sporskader, erosjon og avrenning.
Kartet er statisk: det viser hvor marka *vanligvis* er våt, ikke hvor vått det er i dag. Nedbør, tele og snø finnes i
driftsforhold.

| Dybde til grunnvann | Klasse | Drift |
|---|---|---|
| åpent vann | Vann | ikke kjør, bruk bru eller klopp |
| 0–0,25 m | Svært vått | kjør bare på tele eller snø |
| 0,25–0,5 m | Vått | kjør i tørre perioder eller vinter, og armer sporene med greiner |
| 0,5–0,75 m | Fuktig | vanligvis kjørbart, men unngå etter mye nedbør |
| 0,75–1 m | Lite fuktig | god bæreevne |
| over 1 m | Tørt | ikke farget |

**Hovedkartet:**

* Kartlaget ligger over bestandsfargene. Bekkedrag og sig vises tydelig.
* Når laget slås på første gang, regnes andelen per klasse for hvert bestand fra kartruter på 2 × 2 km (4 m piksler).
  Hver rute hentes inntil tre ganger.
* Bestandsdetaljen viser en fargestolpe og en vurdering, for eksempel «18 % av arealet har grunnvann nærmere enn 25 cm –
  svært bløtt. Drives på tele eller snø».

**VR:**

* Kartet hentes for området (2 m piksler, 5 m-ruter, der den våteste pikselen i hver rute teller).
* Bakken farges blå der marka er våt, og minikartet viser det samme.
* Infoboksen viser dybden til grunnvann der du står.
* I VR-brillene kommer en tavle i svært våte partier.
* Knappen **💧 Fukt** slår fargene av og på, med tegnforklaring. Er bratthet også slått på, vises brattheten øverst.

Kilder:

* [NIBIO – markfuktighetskart (metadata, Geonorge)](https://geonorge.no/geonetworktest/srv/api/records/15b78acd-b9dd-4f9b-9d95-7aec91e63f0e)
* [Skogkurs – Sporløs kjøring](https://www.landbruksdirektoratet.no/nb/filarkiv/rapporter/prosjektresultater/skogbruk/7.1%20Sluttrapport%20Sporl%C3%B8s%20kj%C3%B8ring,%20SKOGKURS%20(Trygve%20%C3%98verg%C3%A5rd).pdf)

## Driftsforhold og kjøreskader (Kommune → Sluttavvirkning)

«Analyser driftsforhold» prioriterer hogstflatene i kommuneanalysen etter hvor og når de kan drives med minst mulig
sporskader fra hogstmaskin og lassbærer.

- **Markfuktighet (55 %)** – NIBIOs markfuktighetskart (DTW, fra laserdata DTM1): andel av flaten med grunnvann 0–1 m under
  overflaten, lest piksel for piksel fra WMS-laget «markfuktighetsklasser» (én PNG per 2 × 2 km). Våte partier vektes opp.
- **Bæreevne (30 %)** – NGU løsmassekart: morene/breelv god, elve-/vindavsetning middels, leire/silt dårlig, torv/myr svært dårlig.
- **Helning (15 %)** – Kartverkets høydedata (3 × 3 punkter per flate, planutjevning) i terrengklasser; > 50 % krever kabel eller
  beltegående maskin.
- **Mark og vær** – NVE seNorge per km²: teledyp, snødybde, vannmetning i jord og nedbør, 3 dager bakover og 9 dager prognose.
  NVE tillater ikke kall fra nettleseren, så `server.js` videresender dem (`/api/nve/GridTimeSeries/...`, kun kjente temaer,
  bufret 30 min). Uten server (GitHub Pages) brukes nedbør fra MET Locationforecast.

Hver flate får grunnrisiko og driftssesong (helårsdrift / tørr barmark eller vinter / vinterdrift / kun tele eller snø), risiko
for valgt dag (gode – akseptable – utsett – ikke kjør), beste dag i prognosen og prioritet (70 % driftbarhet, 30 % rotnetto).
Kartet fargelegges etter risiko, markfuktighetskartet kan vises som kartlag, og alt følger med i GeoJSON/CSV-eksporten.

## Nøkkelbiotoper (MiS) i kartene

Nøkkelbiotoper vises likt i alle kart (plankart i alle faner, Kommuneanalyse og rapportene) via `js/miljokart.js`:
magenta diagonal skravur med hvit halo, kraftig omriss og et «MiS»-merke (fra zoom 12–13, med verktøytips om at figuren settes
av urørt etter PEFC krav 22). Bestand merket som miljøfigur får stiplet magenta omriss. Laget «Nøkkelbiotoper (MiS)» ligger
over bestandene, kan slås av i lagvelgeren og slipper klikk gjennom til bestandene.

NIBIOs MiS-tjeneste leverer figurene som omriss (`LineString`) i KML. `js/kml.js` gjør lukkede linjer om til flater (indre
ringer blir hull), slik at nøkkelbiotopene kommer med ved oppretting av planen (miljøfigurer), i PEFC-data og i kommuneanalysen.
Lagrede kommuneanalyser uten nøkkelbiotoper oppdateres automatisk når de åpnes.

## Vegetasjonstype per bestand

Når en plan lages fra gårds- og bruksnummer, får hvert bestand en vegetasjonstype i steget «Vegetasjonstype per bestand». Typene følger NIBIOs system for vegetasjonskartlegging (Rekdal & Larsson 2005), for eksempel *7b Blåbærgranskog* eller *6a Lav- og lyngrik furuskog*.

- **Kartlagt (NIBIO vegetasjonskart):** WMS-tjenesten `vegetasjon` har lag `Vegetasjonstypar`, med geometri fra KML og egenskaper fra GetFeatureInfo (GML). Dekker kartet minst halvparten av bestandet, og utgjør skogtyper (gruppe 4–8) minst 25 % av det, brukes den dominerende skogtypen. Andelene og kartleggingsåret lagres. Er bestandet kartlagt som hei, myr eller beite (ofte eldre kartlegging eller grove figurer), anslås skogtypen i stedet, og det kartlagte vises som opplysning. Kartet er feltkartlagt, men dekker bare om lag 25 000 km², mest utmark og fjell.
- **Anslått der kartet mangler:** Typen anslås fra treslag og bonitet (H40):
  - Gran: ≤ G8 gir 7a, G11–14 gir 7b og fra G17 gir 7c.
  - Furu og lauv følger samme inndeling, med 6a–6c og 4a–4c.
  - Er minst halve bestandet *organiske jordlag* i AR5, blir det sumpskog: 8b, 8c eller 8d etter bonitet.
  - Detaljen viser grunnlaget og den tilsvarende Larsson-typen, for eksempel «G14 (blåbær-/småbregnetype)». Anslaget bør kontrolleres i felt.
- **Import og manuelt:** Felt som `VEGETASJONSTYPE`, `VEGTYPE` eller `SKOGTYPE` i importerte filer tolkes. Både «7b», «7b Blåbærgranskog» og «blåbær gran» forstås. Typen kan også velges i bestandsdetaljen. Manuelle og importerte typer overskrives ikke.
- **I appen:** Velg «Farge etter → Vegetasjonstype» for å se typene i kartet. Anslåtte bestand har stiplet kant. Typen er også med i GeoJSON-, SOSI- og CSV-eksporten (`VEGETASJONSTYPE`). For eldre planer kan typen hentes fra bestandsdetaljen med «Hent for planen».
- Modulen ligger i `js/vegetasjon.js`.

## Hogstklasse

Hogstklassen beregnes fra dagens alder, treslag og bonitet (H40) med nedre aldersgrenser per klasse (`HK_GRENSER` i
`js/model.js`). Hogstklasse V starter ved laveste hogstalder (innstillingene, 60–120 år for bartrær).

| H40 | 26 | 23 | 20 | 17 | 14 | 11 | 8 | 6 |
|---|---|---|---|---|---|---|---|---|
| Gran/furu III fra | 15 | 15 | 20 | 25 | 30 | 35 | 45 | 55 |
| Gran/furu IV fra | 35 | 40 | 45 | 55 | 60 | 70 | 75 | 85 |
| Gran/furu V fra | 60 | 60 | 70 | 80 | 90 | 100 | 110 | 120 |
| Lauv III / IV / V fra | 10/25/45 | 15/30/45 | 15/30/50 | 20/40/60 | 25/45/70 | 30/55/80 | 35/60/85 | 40/65/95 |

Grensene er kalibrert mot NIBIOs skogbruksplandata (2 790 takserte bestand i hogstklasse II–V): beregnet klasse er lik
takstmannens i 99,9 % av bestandene (før: 97,1 %), og stemmer med Landsskogtakseringen (III fra 15–55 år; G20: III 20, IV 45,
V 70).

**Hogstklasse I** er skog under fornying, altså areal som ennå ikke er tilfredsstillende forynget, uavhengig av alder ([SNL](https://snl.no/hogstklasser), SOSI `SP_HKL` 11/12). Et plantet eller tilstrekkelig naturlig forynget areal går over i hogstklasse II samme dag. Appen bestemmer det slik (`hogstklasseFor` og `foryngelse` i `js/model.js`):

- **Plantet eller supplert etter siste hogst:** HK II, også når alderen er 0.
- **Treantall mot minste plantetall i forskriften § 7:**
  - Grensene er gran 50/100/150 og furu 50/100/150 etter bonitet, og lauv 100.
  - Appen bruker treantall i ungskogfeltene eller fra takst. Ligger tallet under minimum, blir bestandet HK I. Ligger det på eller over, blir det HK II.
  - SR16 teller bare trær over 5 cm og brukes bare når det alene viser nok trær.
- **Hogd uten registrert foryngelse:** HK I, selv om alderen tilsier II.
- **Ellers:** alder under 3 år gir HK I.
- Registrert hogstklasse fra planen eller manuelt går alltid foran.

**Lite volum er ikke det samme som hogd.** Generatoren satte tidligere «Mulig hogd» og alder 0 når SR16 viste under 3 m³/daa mot HK IV–V i en eldre plan. I glissen fjellskog står det likevel mange trær over 5 cm og høy skog. På Flå 22/1 gjaldt det 22 bestand med 40–95 trær/daa og 6–11 m høyde. Nå avgjør SR16-treantallet:

- **Hogd:** under 30 trær/daa over 5 cm.
- **Hogd og forynget:** over 30 trær/daa, under 6 m høyde og SR16-alder under 30 år.
- **Glissen skog:** resten. Appen beholder alderen og hogstklassen og legger inn merknaden «Glissen skog … – ikke hogd».

Eldre genererte planer rettes automatisk når de åpnes. Alderen settes da til SR16-alderen, og appen gir beskjed om hvor mange bestand som er rettet.

- Bonitet som mangler i SR16 anslås fra AR5-skogbonitet (laveste H40 i klassen), ellers fra nærmeste nabobestand innenfor 300 m
  – med merknad på bestandet.
- Manuelt satt eller importert hogstklasse som ikke stemmer med alder og bonitet varsles på bestandet og under Innsikt.
- Når en plan åpnes et senere år, skrives alder og volum frem fra takståret med vekstmodellen (én gang, lagres).

### Tetthetsklasse (a/b)

Hogstklassen har en underklasse a/b, som i SOSI-standarden «Skogbruksplan – bestand» (`SP_HKL`: 11, 12, 21 … 52).

Feltet heter **Tetthet** i alle hogstklasser: a = tilfredsstillende tetthet, b = mindre tilfredsstillende tetthet. «Rydding» for HK I er byttet ut.

**Beregning når klassen ikke er registrert (HK I og II):** treantall før regulering sammenlignes med minste lovlige plantetall i forskrift om bærekraftig skogbruk § 7. Treantallet tas fra ungskogfeltene, takst eller treantallsmodellen.

| Bonitet | Minst per daa |
|---|---|
| G26–G20, F20–F17 | 150 |
| G17–G14, F14–F11 | 100 |
| G11–G6, F8–F6 | 50 |

- I barskog, der bar er over halvparten, teller bare bartrærne (endringen i forskriften fra 2023). Det gjelder når treantallet per treslag er registrert eller modellert. Er bare totalen kjent, brukes totalen, med beskjed om å registrere per treslag.
- Lauvbestand teller alle treslag.
- Registrert klasse (fra import eller valgt i felt) går alltid foran.
- HK III–V beregnes ikke, men får et hint ut fra volum mot vekstmodellen.

Visning:
- Klassen vises som «II a» i bestandet, bestandstabellen og rapportene, og som «2a/ G20» i kartetikettene.
- Bestandslisten (CSV) har en egen kolonne for tetthetsklasse.
- SOSI-eksporten skriver `TETTHETSKLASSE` og `SP_HKL`, men bare når klassen er registrert.

Hvor klassen kommer fra:
- **Import:**
  - Koden `SP_HKL` (for eksempel 22 = II b).
  - En hogstklasse som «2A», «II b» eller «2 B».
  - Et eget felt `TETTHETSKLASSE`.
- **Planfirmaenes SOSI-felt:** Appen kjenner igjen feltnavnene i standarden, også inne i gruppene. I tillegg til `SP_HKL` gjelder det:

  | Felt | Betydning |
  |---|---|
  | `SP_BESTNR` | bestandsnummer |
  | `SP_TEIGNR` | teignummer |
  | `SP_BAREAL` | areal |
  | `SP_ABONTRE` | bonitetstreslag |
  | `SP_AGJBON` | bonitet |
  | `SP_ALDER` | alder |
  | `SP_AVOLPRDA` | volum per daa |
  | `SP_AVOLTOT` | totalvolum |
  | `SP_HOYDE` | middelhøyde |
  | `SP_AAR` | tiltaksår |

  Ungskogfeltene leses også: `SP_TREFREG`/`SP_TREEREG` (treantall før og etter regulering) og `SP_HBAR`/`SP_HLAUV` (høyde bar og lauv). Tidligere ble planer med disse feltnavnene ikke tolket.
- **Registrering:**
  - I fullversjonen velges klassen i bestandsskjemaet.
  - I SkogIQ Felt velges den med ett trykk (a, b eller Tøm) på bestandskortet.
- **Beregnet for HK II:** Treantallet sammenlignes med minste plantetall i forskriften § 7, for eksempel 150 per daa for G20 og 100 for G14. Appen bruker først treantall etter regulering, så treantall før regulering, og til slutt bestandsdataene.
- **HK III–V beregnes ikke.** Appen viser i stedet et hint: hvor mange prosent målt volum er av fullt bestokket skog ved samme alder og bonitet. Under 50 % gir teksten «kan tyde på mindre tilfredsstillende tetthet».
  - Grunnen er at SR16-volumene i fjellskog ofte ligger på 30–40 % av vekstmodellen. På Flå 22/1 ville en grense på 60 % gitt b på nesten tre av fire bestand.
- NIBIOs åpne skogbruksplandata (WMS «hogstklasser») har ikke tetthetsklasse, bare hogstklasse, bonitet, treslag og alder. Klassen må derfor komme fra planfirmaets SOSI-fil eller registreres i felt.

Tiltaksmotoren foreslår **suppleringsplanting** i II b når bestandet er under ca. 12 år. Forslaget kommer bare når klassen er registrert eller treantallet er målt i ungskogfeltene, fordi treantall fra SR16 er for usikkert i ung skog.

## Spør AI (fanen «Spør AI»)

En chat der du stiller spørsmål om skogbruksplanen og får svar fra Claude (Anthropic, modell `claude-opus-5-5`). Svaret strømmes inn mens det skrives.

- **Grunnlag:** assistenten får hele planen som tekst. Det gjelder eiendom, sammendrag, alle bestand (areal, treslag, bonitet, hogstklasse, alder, volum, tilvekst, hogstmoden-år, tiltak og merknader), framskriving i 20 år, verdiberegning, veier, PEFC-avvik, datakilder og feltregistreringer (`js/ai-kontekst.js`).
- **Klikkbare bestand:** bestandsnumre i svaret er knapper som viser bestandet i kartet.
- **Endringer underveis:** endrer du planen midt i samtalen, sendes oppdaterte data med neste spørsmål. Tidligere meldinger i samtalen endres ikke.
- **API-nøkkel:** du trenger din egen nøkkel fra console.anthropic.com. Den lagres bare i nettleseren (localStorage) og sendes bare til api.anthropic.com. Bruken faktureres på din Anthropic-konto.
- **Avslag:** serverside fallback (`fallbacks: "default"`) er slått på, slik at et avslag fra sikkerhetsfiltrene prøves på nytt med en annen modell.
- **Hurtigsøk:** et spørsmål i kommandolinjen, f.eks. «Hvilke bestand er hogstmodne?», kan sendes rett til assistenten.

## Dele et bestand i to

Velg bestandet og trykk «Del i to». Klikk punkter for en linje tvers over bestandet (linjen kan ha knekk). Den kan starte og slutte litt innenfor grensen; da forlenges den ut til grensen. De to delene vises med areal mens du tegner. Dobbeltklikk, Enter eller «Del» avslutter, Backspace eller ↶ fjerner siste punkt, og Esc avbryter. Den største delen beholder nummeret, og den andre får neste ledige nummer i teigen (f.eks. 1-79). Begge delene beholder bestandsdata per daa og planlagte tiltak. «Angre deling» setter bestandet sammen igjen.

## Datagrunnlag (dashboard i PEFC-fanen)

Når en plan lages fra kommune/gnr/bnr hentes alt datagrunnlaget automatisk: eiendomsgrense (Kartverket), tidligere skogbruksplan, SR16 og MiS (NIBIO), verneområder, naturtyper (DN-HB13, NiN, utvalgte), artsområder og friluftslivsområder (Miljødirektoratet), kulturminner (Riksantikvaren), skogsbilveier (NVDB) og tømmerpriser (SSB). Dashboardet «Datagrunnlag» viser for hver kilde når den sist ble hentet, hvor gamle selve dataene er, og hvilke PEFC-kravpunkter den dekker:

- grønn = hentet siste 90 dager, gul = 90–365 dager, rød = eldre, mangler eller feilet
- egne varsler når SR16 er målt for over 10 år siden eller forrige takst er over 15 år gammel
- manuelle registreringer (takst, MiS-år, rovfugl/tiurleik, vurderte kravpunkter, klareringer) vises ved siden av
- «Oppdater alle» henter miljødata, veier og priser på nytt

## Verdiberegning (fanen «Verdi»)

- **Slaktverdi**: stående volum × rotnetto (pris − driftskostnad), totalt og for hogstklasse V.
- **Jordverdi** (Faustmann): LEV = (R(T) − Σ K·(1+r)^(T−t)) / ((1+r)^T − 1), med optimal omløpstid, aldri under PEFCs nedre aldersgrense.
- **Skogverdi** (forventningsverdi): per bestand nåverdien av hogst på beste tidspunkt pluss jordverdien etterpå.
- **Eiendomsverdi**: skogverdi + kapitaliserte andre inntekter og faste kostnader, inkludert planlagt veivedlikehold.
- **Nåverdi av tiltaksplanen** i valgt horisont.
- Følsomhetstabell for renten (2–5 %), verdi per hogstklasse og en sorterbar tabell per bestand med optimalt hogstår.
- Tømmerprisene kalibreres mot SSBs gjennomsnittspris (tabell 03794/03895) for kommunen, eller for fylket når kommunen har solgt under 5000 m³, med samme forhold mellom treslagene som før.
- Bestand i nøkkelbiotoper, BVO og verneområder regnes uten tømmerproduksjon.
- Alle beløp er reelle og før skatt. Dette er et estimat, ikke en takst.

## PEFC skogstandard (fanen «PEFC»)

Bygger på **Norsk PEFC Skogstandard, PEFC N 02:2022** (gjeldende fra 1. mars 2023). Kravpunktene, aldertabellen og
sonene rundt rovfuglreir er hentet fra standardteksten (`js/pefc.js`).

- **Status for alle 30 kravpunkter**, gruppert som i standarden. Statusen kombinerer automatiske kontroller med skogeiers
  egen vurdering, dato og dokumentasjon for hvert kravpunkt.
- **Automatiske kontroller (20 kravpunkter)**:
  - Planens alder og innhold (K3), landskapsplan over 10 000 daa (K4), planlagte veier gjennom miljøverdier (K5) og friluftsliv (K6).
  - Omdisponering over 5 % (K8), verneområder og stier (K11), livsløpstrær med 10 per hektar, kartfestet etter hogst (K13).
  - Nedre aldersgrense for hogst, foryngelse innen 3 år og vurdering av ungskogpleie (K15).
  - Markberedning: forbudte arealer og avstander (K16), gjødslingsfri sone (K19), spredningskontroll for utenlandske treslag (K20).
  - Nøkkelbiotoper og miljøregistrering, og registrerte naturtyper og artsområder (K22), samt 5 % BVO over 1500 daa (K23).
  - Rovfugl og ugler: hensynsområde og buffersone per art (K24), tiurleik (K25), hekketid (K26) og kantsoner (K27).
  - Myr og sumpskog (K28), brannflater (K29) og kulturminner (K30).
- **Klarering før hogst** for hver planlagt sluttavvirkning og tynning. Klareringen viser funnene for bestandet, valg av
  hogstform og foryngelsesmetode, begrunnelse ved hogst under nedre aldersgrense, og sjekkliste for operativ planlegging
  med lenker til Artskart, Naturbase, Kulturminnesøk og NVE.
- **Hent miljødata for eiendommen** fra NIBIO (MiS-nøkkelbiotoper), Miljødirektoratet (verneområder, naturtyper A/B,
  NiN-naturtyper, utvalgte naturtyper, funksjonsområder for rødlistede og prioriterte arter, viktige friluftslivsområder)
  og Riksantikvaren (sikringssoner for kulturminner).
- **Registrer selv**: rovfugl- og uglereir (art og siste hekking gir automatiske soner i kartet), tiurleik, nøkkelbiotop,
  BVO, livsløpstrær, bekker og vann, myr, stier, kulturminner, friluftsområder, brannflater og utenlandske treslag.
- PEFC-avvik vises i innsikten på Oversikt og i rapporten.

Appen kan ikke garantere etterlevelse. Den kontrollerer det som kan kontrolleres med planens data, og gir sjekklister
for resten. Skogeier er ansvarlig, og gruppesertifikatholderen kan ha egne rutiner. Rovfuglreir og tiurleiker er ikke
åpent tilgjengelige, og bekker og stier hentes ikke automatisk.

## Skogsbilveier (fanen «Veier»)

Hver plan har sitt eget veiregister:

- **Hent veier fra NVDB.** Skogsbilveier (vegkategori S) og eventuelt private veier (P) som går på eller inntil eiendommen
  hentes fra Nasjonal vegdatabank. Med dem følger landbruksvegklasse (objekttype 822), bommer, snuplasser og stikkrenner der
  de er registrert. Klassen er ofte ikke registrert. Da settes den manuelt.
- **Traktorveier og stier fra Kartverket.** Disse hentes fra FKB-TraktorvegSti, en åpen WFS med GeoJSON i UTM33 (`wms.traktorveg_skogsbilveger`, lag `ms:traktorveg_sti`). Linjer på eller inntil eiendommen tas med:
  - FKB leverer korte veglenker. Lenker som henger sammen, slås sammen til «Traktorvei 1, 2 …» og «Sti 1, 2 …».
  - Traktorveier blir klasse 7 i veiregisteret, med tilstand, eiere og vedlikehold som andre veier. Stier lagres i en egen liste.
  - Begge hentes automatisk når planen lages (steget «Traktorveier og stier»). De kan også hentes eller oppdateres med «Hent traktorveier og stier» og «Oppdater alle».
  - Ved ny henting beholdes det som er registrert på en traktorvei.
  - I alle kart vises traktorvei som brun stiplet linje og sti som rød prikket linje, med egen del i tegnforklaringen.
  - Terrengtransport regnes fortsatt bare til bilvei.
- **Tegn veier** (eksisterende eller planlagte) og **plasser punkter**: bom, stikkrenne, snuplass, velteplass, møteplass,
  bru og skade.
- **Per vei:** klasse (Landbruksdirektoratets klasse 1–8), tilstand, dekke, bredde, aksellast, totalvekt, åpningstid,
  byggeår, veilag og **eierandeler**.
- **Vedlikehold:** logg over utført vedlikehold og en plan. «Foreslå vedlikehold» bruker intervall per type (høvling,
  grusing, grøfterensk, kantrydding), siste registrerte utførelse og tilstand. Planen viser kostnad per år og hvordan
  kostnadene **fordeles mellom eierne** etter andeler.
- **Planlagte veier:** byggekostnad per meter etter klasse, minus tilskudd.
- **Terrengtransport:** luftlinjeavstand fra midten av hvert bestand til nærmeste bilvei. Bestand over grensen
  (500 m) listes, og kartet kan fargelegges etter «Avstand til bilvei». Bestandsdetaljen viser avstanden.
- Veiene kommer med i sikkerhetskopien og rapporten, og kan lastes ned som GeoJSON. Satser og intervaller kan endres.

## Kommuneanalyse (fanen «Kommune»)

Går gjennom alle SR16-skogflatene i en kommune og finner fire typer områder:

| Kategori | Standardkriterier (kan endres i appen) |
|---|---|
| **Sluttavvirkning** | Alder ≥ laveste hogstalder for treslag og bonitet, og volum ≥ 15 m³/daa. Bartre. Estimert rotnetto vises. |
| **Lukket hogst** | Gran, alder ≥ 80 % av hogstalder, bonitet ≤ 17, volum ≥ 10 m³/daa, og flersjiktet (middelhøyde/overhøyde ≤ 0,84) eller blandingsskog (< 75 % gran). Gir bledning eller gruppehogst. Furu som er hogstmoden på bonitet ≤ 14 gir frøtre- eller skjermstilling. |
| **Ungskogpleie** | Høyde 1,5–7 m, bonitet ≥ 11, og ≥ 30 % lauv eller tett (≥ 100 trær/daa i SR16, som undervurderer småtrær). |
| **Tynning (HK III–IV)** | Hogstklasse III, eller IV med alder under 85 % av laveste hogstalder (HK ut fra alder og bonitet, som i planene). Bonitet ≥ 14 gran, ≥ 11 furu, ≥ 17 lauv. Overhøyde 10–21 m. Tett: ≥ 150 trær/daa (SR16, over 5 cm) eller grunnflate ≥ 28 m²/ha (fra treantall og middeldiameter). Førstegangstynning når overhøyden er under 15 m i HK III. Uttaket er anslått til 25 % av volumet, med rotnetto ut fra tynningskostnaden. |

**Tynning per treslag:** under tynning vises arealet, antall flater, uttaket og andelen for gran, furu og lauv. Trykk på et treslag for å vise bare det. «Sorter: treslag» sorterer listen på gran, furu og lauv, og deretter anbefalt rekkefølge (uttak og grunnflate). Eksporten (GeoJSON og CSV) har hogstklasse, overhøyde, grunnflate og uttak.

Skogflater i naturvernområder (Miljødirektoratet) og MiS-nøkkelbiotoper får aldri forslag om hogst. Klikk på en flate,
velg «Finn eiendom» for å se gårds- og bruksnummer fra matrikkelen, og «Lag skogbruksplan» for å lage plan for eiendommen.
Resultatet kan lastes ned som GeoJSON eller CSV og lagres lokalt per kommune.

Teknisk: kommunen deles i ruter på 2,5 × 2,5 km. For hver rute hentes geometri som KMZ, id-er som `text/plain` og
attributter som gzip-komprimert HTML fra NIBIOs WMS (`RADIUS=bbox`). Det er rundt åtte ganger mindre data enn GML.
Rekkefølgen i HTML- og tekstsvaret er kontrollert mot GML. Hele Nannestad (22 000 flater) tar under ett minutt.
SR16-dataene for Nannestad er stort sett fra 2015. Skog kan være hogd siden, så kontroller mot flyfoto.

**Store kommuner:** romlig rutenett (`lagBoksIndeks` i `js/proj.js`) for nøkkelbiotoper, verneområder, naturtyper og kulturminner, beskjæring i veisøket og stegvis behandling (`stegvis`) med framdrift, så siden svarer underveis. Analysen lagres pakket (`pakkKommunedata`: koordinatene i én `Float64Array`), og nøkkelbiotopene tegnes én gang per analyse. Ringsaker (59 559 flater, 3,8 mill. punkter): lengste frys gikk fra over 2 minutter til ca. 3 sekunder, lokal lagring fra ca. 18 til ca. 1 sekund, og fanebytte fra 3–6 til under 1 sekund.

SR16s treslagskode er 1 grandominert, 2 furudominert, 3 barblanding, 4 blanding og 5 lauvdominert. Der andelen per
treslag finnes, brukes den.

### Avstand til vei og gårds- og bruksnummer (`js/kommune-vei.js`)

- **Avstand til bilvei:**
  - Veinettet for hele kommunen hentes fra NVDB: alle vegkategorier, også private veier og skogsbilveier, men ikke
    gang- og sykkelveier. For Nesodden er det ca. 4 500 veistrekninger på rundt 20 sekunder.
  - Hver flate får korteste avstand fra kanten til nærmeste bilvei. Søket bruker et rutenett på 500 m. Traktorveier
    teller ikke, som i terrengtransporten i Veier-fanen.
  - Avstanden vises i listen og når du klikker på en flate. Over 1 km merkes som «lang terrengtransport».
  - Avstanden kan brukes som filter («Inntil 100 m / 250 m / 500 m / 1 km / 2 km fra vei», også under Kriterier) og
    til sortering («nærmest vei»). Den er med i eksporten (`AVSTAND_BILVEI_M`).
  - Den beregnes én gang per analyse, lagres med den, og kan oppdateres.
- **Gnr/bnr:**
  - Gårds- og bruksnummer slås opp i matrikkelen (Kartverket) i midten av hver flate.
  - Oppslaget skjer automatisk for flatene i listen (fire om gangen) og når du klikker på en flate, og resultatet
    lagres. Det er med i eksporten (`GNR_BNR`).
  - «Lag skogbruksplan» åpner planlagingen for eiendommen.
- **Kartet:** eiendomsgrenser med gnr/bnr fra Kartverkets matrikkel-WMS vises når du zoomer inn (fra ca. 1:40 000).
  Det kan slås av med «Eiendomsgrenser og gnr/bnr i kartet». Laget finnes også i lagvelgeren i hovedkartet.


### 🛰 Nye hogstflater fra satellitt (`js/nye-hogstflater.js`, `js/nye-hogstflater-ui.js`)

Eget valg i kommunefanen («🛰 Finn nye hogstflater»), uavhengig av SR16-analysen. Finner alle flater i kommunen som er hogd i perioden:

- **Satellittdata:** hogstindeksen NBR = (NIR − SWIR2) / (NIR + SWIR2) fra Sentinel-2 (skyfri median for juni–august, `sentinel2.js`). For hele kommuner gir serveren rådata på zoom 12 (ca. 20 m piksler, NIR fra 20 m-oversikten i bildefilene), så en kommune er rundt 100–600 kartruter per sommer. Store kommuner (over 600 ruter) går over på zoom 11.
- **Ny hogst:** det sto skog sommeren før (NBR minst 0,55), flaten er åpen nå (under 0,40), og fallet er minst 0,25. Bare piksler som er skog i AR5 (NIBIO, eller ikke kartlagt) tas med, så åker og eng holdes utenfor. Sammenhengende piksler (4-naboer, også over rutegrensene) blir én flate. Flater under 3 daa tas ikke med.
- **Periode:** siste år, eller de siste 2–3 årene. Ved lengre perioder anslås hogståret fra somrene imellom (bare for rutene med funn).
- **Resultat:** kart med egne farger per hogstår, liste med areal, hogstår og NBR før og nå, satellittbilde fra begge somrene, gårds- og bruksnummer ved klikk (Kartverket) og «Lag skogbruksplan», og nedlasting som GeoJSON og CSV. Resultatet lagres på enheten.
- **Begrensninger:** ca. 20 m oppløsning – smale striper, gjennomhogst og små flater kommer ikke med. Stormfelling, brann og nydyrking gir samme utslag som hogst. Hogst om høsten og vinteren vises først sommeren etter.

Ingen personopplysninger: AWS ser bare hvilke bildefiler serveren ber om, NIBIO bare kartutsnittet, og Kartverket bare punktet når du slår opp gnr/bnr.

### 🧪 Skadesimulering for hele kommunen (`js/kommunesim.js`, `js/kommunesim-ui.js`)

Når kommuneanalysen er hentet, kan du åpne skadesimuleringen. Den bruker de samme modellene som Skogbrand › Simulering, men regner på alle SR16-skogflatene i kommunen.

- **SR16 skrives fram til i år** fra måleåret: alder og høyde øker med årene siden målingen, og volumet øker med 2,5 % i året. Hvis du klikker en flate i kartet, vises framskrevne verdier og simulert skade.
- **Storm, snøbrekk, granbarkbille og tørke** regnes for alle flatene.
  - Åpne kanter mot vinden finnes med en romlig indeks: punktet like oppvinds for flaten ligger ikke i skog over 5 m.
  - Kritisk vindkast og snølast regnes én gang per flate. Derfor tar et nytt scenario og kurven over hovedvariabelen bare brøkdeler av et sekund, også med titusenvis av flater.
- **Værprognosen varierer over kommunen.** «🌦 Værprognose for hele kommunen» henter prognosen fra Meteorologisk institutt i et rutenett av punkter innenfor kommunegrensa: høyst ca. 24 punkter, minst 6 km mellom dem. Hver flate får lokale verdier ved interpolasjon (inverse avstandsvekter):
  - vindkast, snømengde og tørkedager skaleres mot det høyeste punktet
  - vindretningen hentes lokalt
  - temperaturen forskyves lokalt

  Glideren styrer det høyeste punktet, så hele mønsteret kan skrus opp eller ned.
- **Skogbrann regnes på et rutenett** (50 m, grovere for lange branner) rundt startpunktet, som du velger i kartet.
  - Drivstoffet kommer fra SR16-flatene (kanadisk FBP).
  - Arealtypen kommer fra AR5. NIBIOs WMS-bilde hentes i EPSG:3857 med ca. 12 m per piksel, fordi laget ikke tegnes grovere eller i EPSG:4326.
  - Myr brenner dårlig, og jordbruk og åpen fastmark brenner som gress og lyng.
  - Vann, hav, bebyggelse og vei stopper brannen. Areal som ikke er kartlagt (ofte hav), brenner ikke.
  - Spredningen følger korteste vei (Dijkstra) på 8 naboer med elliptisk spredning etter vinden.
  - Resultatet er ankomsttid per celle (kartlag med tidsbånd), brent areal over tid, skog og volum som går tapt, og bebygde områder brannen når fram til, med tidspunkt.
- **Resultat:**
  - varmekart (rasterbilde av flatene, raskt også for store kommuner) med fargeskala og de ti mest utsatte områdene
  - totaler og fordeling på treslag
  - mest utsatte områder i ruter på 2 × 2 km
  - **berørte eiendommer** (gnr/bnr fra Kartverkets matrikkel for de 40 hardest rammede flatene)
  - **rapport som PDF** til kommunen, skogbrukssjefen eller brannvesenet

Anslagene er forenklede. Terreng, slokking og lokale forhold er ikke med.

## Plan fra åpne data med Python (`verktoy/lag_plan_fra_apne_data.py`)

Lager et utkast til skogbruksplan for én eiendom ut fra gårds- og bruksnummer:

| Kilde | Brukes til |
|---|---|
| Kartverket, eiendom-API | Eiendomsgrensen (matrikkelens teiger) |
| NIBIO WMS `skogbruksplan` / `hogstklasser` | Bestandsgrenser, bestandsnr, hogstklasse, bonitet og alder (fremskrevet) fra tidligere skogbruksplan |
| NIBIO SR16 vektor (`SRVTRESLAG`) | Volum u.b., middelhøyde, treantall, treslag og trealder. Verdiene er arealvektet innenfor hvert bestand. Skog som ikke var med i den gamle planen, blir egne bestand (`S1`, `S2` …) |
| NIBIO MiS (`Nokkelbiotop`) | Miljøfigurer |

```
pip install shapely pyproj requests
python3 verktoy/lag_plan_fra_apne_data.py --kommune 3238 --gnr 29 --bnr 2 --ut data/nannestad-29-2.geojson
```

Skriptet sammenligner den gamle planen med SR16. Bestand som var hogstklasse IV–V, men som har lite volum i SR16,
merkes som «mulig hogd» eller «trolig hogd eller glissen». Avvik i treslag merkes også. Hogstklasse skrives ikke
til filen, så appen beregner den fra dagens alder. Hogstklassen fra planen ligger i feltet `PLAN_HOGSTKLASSE`.

`data/nannestad-29-2.geojson` er laget slik (Nannestad 29/2) og kan lastes med knappen under **Data**.
Resultatet er et **utkast** som må kontrolleres i felt.


## 🗺 ArcGIS – overføring av skogbruksplanen (Data › ArcGIS, `js/arcgis.js`, `js/arcgis-ui.js`, `arcgis-callback.html`)

Skogbruksplanen kan overføres til brukerens egen organisasjon i **ArcGIS Online** eller **ArcGIS Enterprise**. Data går én vei: SkogIQ er hovedkilden.

- **Innlogging:**
  - OAuth 2.0 med PKCE direkte mot portalen. Innloggingen skjer i et popup-vindu hos ArcGIS, og koden kommer tilbake via `arcgis-callback.html`.
  - SkogIQ ser aldri passordet, og serveren har ingen hemmeligheter.
  - Tilgangsnøkkelen (med fornyelse) lagres bare på enheten (`localStorage`).
- **Første overføring:**
  - Et *hosted feature layer* opprettes i brukerens innhold (`createService` + `addToDefinition`) med 7 lag i WGS 84: Bestand, Tiltak, Veier, Punkter, Eiendom, Miljø og hensyn, og Skader.
  - Lagene har feltnavn, aliaser og enkel symbolisering, og elementet får tittel, emneord og beskrivelse.
  - Laget er privat til brukeren deler det.
- **Oppdatering:**
  - Med ett trykk, eller automatisk ett minutt etter at planen er endret.
  - Innholdet i lagene erstattes (`deleteFeatures` + `addFeatures`), så ArcGIS alltid speiler planen.
  - Er laget slettet i ArcGIS, eller brukeren bytter konto, lages et nytt lag.
  - Adressen til laget lagres i planen (`S.arcgis`).
- **Shapefile for ArcGIS Pro (.zip)** uten innlogging: alle lag med `.prj` og `.cpg` (ISO-8859-1 for æøå).
- **Oppsett:**
  - *ArcGIS Online:* registrer en OAuth 2.0-app (Innhold › Nytt element › Utviklerlegitimasjon). Legg inn omdirigerings-adressene `https://skogiq-production.up.railway.app/arcgis-callback.html` og `https://trond-web.github.io/trond-repos/skogbruksplan/arcgis-callback.html`, og sett klient-ID-en i miljøvariabelen `ARCGIS_CLIENT_ID` på Railway. Klient-ID-en er ikke hemmelig og hentes fra `GET /api/arcgis/oppsett`.
  - *ArcGIS Enterprise:* portaladministratoren registrerer en app på samme måte, og brukeren skriver inn portal-adresse og klient-ID.
- **Personvern:** Esri er ny tredjepart fra versjon 1.21 av erklæringen. Overføring skjer bare når brukeren selv kobler til, og uten kontaktopplysninger (DPIA R20).
