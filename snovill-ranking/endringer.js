// Versjoner og endringslogg for Snøvill-ranking, nyeste først. Brukes i appen («Hva er nytt?» nederst på siden)
// og av tests/poeng.test.mjs. Ny versjon: legg en ny oppføring øverst og øk tallet
// (store endringer: første tall, nye funksjoner: andre tall, rettelser: tredje tall).
const ENDRINGSLOGG = [
  {
    versjon: "3.25.1",
    dato: "2027-01-02",
    tittel: "Rettet Vasaloppet China og løypekart på kommende renn",
    endringer: [
      "Vasaloppet China brukte Vasaloppets 8 222 menn som antatt startliste. Nå brukes de som fullførte Vasaloppet China i fjor (144 menn og 54 kvinner)",
      "Rennsiden for kommende renn med løypekart (7 renn) åpnet seg ikke. Det er rettet",
    ],
  },
  {
    versjon: "3.25.0",
    dato: "2027-01-02",
    tittel: "Vasaloppet China under Kommende",
    endringer: [
      "Vasaloppet China (4. januar, 50 km klassisk i Changchun) vises nå under Kommende, med favoritter, nivå på feltet og vær",
      "Det finnes ingen offentlig påmeldingsliste, så de som fullførte i fjor brukes som antatt startliste. Det står tydelig på rennet",
      "Dato, distanse og starttid leses fra Ski Classics ved hver innsamling, så neste års utgave kommer med av seg selv. Flere slike renn kan legges inn i innsamling/ekstra-renn.json",
    ],
  },
  {
    versjon: "3.24.1",
    dato: "2027-01-01",
    tittel: "Renn i stedet for løp",
    endringer: [
      "Fanen heter «Renn», og «renn» brukes i stedet for «løp» i hele appen og på delingssidene: «Alle renn», «196 renn», «Søk etter renn», kolonnen «Renn» og Poeng-siden",
      "Også i sammensatte ord: rennpoeng, rennvekt, renndagen og «Rennutvikling» på rennsiden",
    ],
  },
  {
    versjon: "3.24.0",
    dato: "2027-01-01",
    tittel: "Statistikk",
    endringer: [
      "Ny fane «📊 Statistikk»: sesongen så langt mot samme dato i fjor (renn, fullførte, ulike løpere og andel kvinner)",
      "Påmeldt nå: alle kommende renn med påmeldte menn og kvinner, og hvor mange som fullførte forrige gang rennet ble arrangert. Trykk for påmeldingslisten",
      "Sesong for sesong, de 15 største rennene i fjor, og alle renn over tid med menn og kvinner per sesong. Søk, filtrer på nivå, sorter på størst, vekst, nedgang, andel kvinner eller dato, og åpne et renn for distansene",
      "Gi tilbakemelding er mer synlig: en ⭐-knapp øverst, og et kort som inviterer til å gi en karakter fra andre besøk (kan lukkes)",
    ],
  },
  {
    versjon: "3.23.0",
    dato: "2026-12-31",
    tittel: "Gi tilbakemelding",
    endringer: [
      "Ny knapp «⭐ Gi tilbakemelding» nederst på siden: gi 1–5 stjerner, skriv navnet ditt og eventuelt en kommentar",
      "Navnet og kommentaren vises ikke for andre, bare for utvikleren på en egen side med innlogging",
    ],
  },
  {
    versjon: "3.22.1",
    dato: "2026-12-31",
    tittel: "Storybildet for rennet",
    endringer: ["Tallene nederst på storybildet for rennet havnet oppå bronseplassen for kvinner. Pallen er litt tettere, og tallene ligger under"],
  },
  {
    versjon: "3.22.0",
    dato: "2026-12-31",
    tittel: "Del resultater på Instagram",
    endringer: [
      "Ny knapp «Bilde til Instagram» på rennsiden: et storybilde (1080 × 1920) med pallen for menn og kvinner, antall som fullførte og hvor godt rankingen traff",
      "Løperkortet har en Instagram-knapp ved siden av Del: storybilde med plassering, tid, tid bak vinneren, rangert før start mot resultat, rankingen før og etter, og plass i klassen",
      "På mobilen deles bildet som fil, så Instagram (Story eller Innlegg) kommer opp i delemenyen. På PC lastes bildet ned",
    ],
  },
  {
    versjon: "3.21.0",
    dato: "2026-12-31",
    tittel: "Rennet i media",
    endringer: [
      "Resultatsiden har kortet «I media» med saker om rennet fra Google Nyheter og Bing Nyheter: forhåndssaker, referater og resultatlister. Inntil 10 saker, nyeste først, med 🔒 på saker som krever abonnement",
      "Sakene må nevne rennet (eller vinnerne med fullt navn de første dagene) og være fra dagene rundt rennet. Saker om et annet renn med samme navn (Romjulsrennet Rauland) holdes utenfor",
      "Overvåkes ved hver innsamling, sju ganger i døgnet, den første uka etter rennet, deretter to ganger i døgnet i tre uker. Kortet viser når det sist ble sjekket",
      "Kommende renn bruker de samme kildene og reglene: Google og Bing, ikke andre renn med samme navn, ingen tag-sider eller tomme resultatsider. Sjekkes to ganger i døgnet, og ved hver innsamling den siste uka før rennet",
      "Renn med navn av korte, vanlige ord (som «Åk en mil vinn en bil») søkes på hele navnet, så konkurranser av typen «Vinn …» ikke dukker opp",
    ],
  },
  {
    versjon: "3.20.0",
    dato: "2026-12-31",
    tittel: "Ryddigere og enklere",
    endringer: [
      "Rennsiden: resultatlisten kommer rett etter pallen og nøkkeltallene. Ranking mot resultat, løpsutvikling og løypa er nå kort med en kort oppsummering som åpnes ved behov, sammen med vær, fakta og media",
      "Ranking mot resultat forklares i klartekst i stedet for med standardavvik",
      "Kommende renn: «Nivå på feltet» i stedet for «feltstyrke» (som betyr noe annet i resultatene), og det vises bare når minst 10 påmeldte har formpoeng",
      "Kortet for en påmeldt løper viser ikke lenger «i formrankingen»; forventet plass i rennet sier det samme",
      "Samme ord overalt: fanen heter «Ranking», og kolonnene heter «Ranking» og «Forventet»",
    ],
  },
  {
    versjon: "3.19.1",
    dato: "2026-12-31",
    tittel: "Rank-kolonnen på delingssidene",
    endringer: ["Delingssidene for kommende renn: «Rank» har fått overskrift i den fullstendige påmeldingslisten og verdier i favorittlistene"],
  },
  {
    versjon: "3.19.0",
    dato: "2026-12-31",
    tittel: "Plass i rankingen på påmeldingslistene",
    endringer: [
      "Påmeldingslisten for kommende renn har fått kolonnen «Rank»: plassen i den løpende rankingen, også på mobil",
      "Kortet for en påmeldt løper og delingssidene for kommende renn viser den også",
    ],
  },
  {
    versjon: "3.18.1",
    dato: "2026-12-31",
    tittel: "Samme formtrend overalt",
    endringer: [
      "Formtrenden for en påmeldt løper (påmeldingslisten og delingssidene for kommende renn) regnes nå likt som på løperkortet: fra den løpende rankingen med tre år med renn og prognosene fra før start. Før ble den regnet sesong for sesong uten prognosene, og kunne vise fallende form der løperkortet viste jevn form",
    ],
  },
  {
    versjon: "3.18.0",
    dato: "2026-12-31",
    tittel: "Formpoeng med samme aldersvekt som rankingen",
    endringer: [
      "Formpoengene for kommende renn bruker nå resultatene fra de siste tre årene med samme aldersvekting som rankingen: full verdi i 12 måneder, halv etter to år, ingenting etter tre. Før telte hele fjorårssesongen 75 %, også renn som bare var noen måneder gamle",
      "Testet mot fasit fra 66 renn i 2025/26: bedre treff i 50 av dem (rangkorrelasjon 0,863 mot 0,852, topp 50 80,3 % mot 78,8 %)",
      "Formpoeng og rankingpoeng bruker dermed de samme resultatene med samme vekt. Forskjellen er snitt av de 4 beste mot sum av de 8 beste",
    ],
  },
  {
    versjon: "3.17.1",
    dato: "2026-12-30",
    tittel: "Alle reglene på Poeng-siden",
    endringer: [
      "Poeng-siden forklarer nå ranking mot resultat (eksakt treff, godt treff, overraskelser), ranking før og etter et renn, formtrend og Stor framgang",
      "Kildelista har fått Madshus Skimaraton, og det står at resultatene går tilbake til 2024/25",
      "«Rankingpoeng» i stedet for «sesongpoeng» i den løpende rankingen",
    ],
  },
  {
    versjon: "3.17.0",
    dato: "2026-12-30",
    tittel: "Eldre resultater teller i rankingen",
    endringer: [
      "Den løpende rankingen tar med renn fra de siste tre årene. Renn fra de siste 12 månedene teller fullt, eldre teller gradvis mindre: 75 % etter 18 måneder, halv verdi etter to år og ingenting etter tre",
      "Fortsatt summen av de 8 beste resultatene, nå vektet etter alder. Løperkortet viser vekten på hvert eldre resultat",
      "Ranking før og etter et renn og «Stor framgang» regner med samme vekting",
      "Rennlista for den løpende rankingen viser fortsatt de siste 12 månedene",
    ],
  },
  {
    versjon: "3.16.0",
    dato: "2026-12-30",
    tittel: "Løypa på rennsiden",
    endringer: [
      "Rennsiden viser løypa når vi har GPX-spor: kart farget etter stigning, høydeprofil med stasjonene, og høydemeter. Først ute er Romjulsrennet",
      "Spill av rennet: topp 10 og en valgfri løper beveger seg langs løypa ut fra mellomtidene, med stillingen og avstanden underveis",
      "Etappene: høydemeter og de tre raskeste mellom hver stasjon",
    ],
  },
  {
    versjon: "3.15.0",
    dato: "2026-12-30",
    tittel: "Eldre resultater og lengre formkurve",
    endringer: [
      "Løperkortet viser «Eldre resultater» tilbake til 2024/25 under rennene fra de siste 12 månedene. De teller ikke i rankingen",
      "Formkurven bruker alle rennene siden 2024/25. Eldre resultater veier mindre: full verdi de første 12 månedene, halv verdi etter to år og ingenting etter tre",
      "Mange flere løpere får formkurve: rundt 1 600 menn og 250 kvinner har nå minst 6 renn, mot 260 og 86 før",
    ],
  },
  {
    versjon: "3.14.0",
    dato: "2026-12-30",
    tittel: "Sesongen 2024/25",
    endringer: ["Sesongen 2024/25 er med i rankingen: 167 renn, med 39 265 menn og 12 378 kvinner rangert. Velg 2024/25 i sesongvelgeren øverst"],
  },
  {
    versjon: "3.13.2",
    dato: "2026-12-30",
    tittel: "Formtrend med prognosen",
    endringer: [
      "Formtrenden bruker prognosen som ble lagret før start når den finnes. Prognosen tar med fjorårets resultater, så flere renn kan måles",
      "Formtrenden viser hvilke renn som ikke kunne måles, og hvorfor (f.eks. første resultat i rankingen, eller for få i mål med poeng fra før)",
    ],
  },
  {
    versjon: "3.13.1",
    dato: "2026-12-30",
    tittel: "Madshus Skimaraton med i rankingen",
    endringer: ["Madshus Skimaraton 15.2.2026 (36 km klassisk, Gjøvik) er med i rankingen, med 72 menn og 11 kvinner. Resultatene er lest ut av den offisielle PDF-en, fordi rennet ikke er på EQ Timing"],
  },
  {
    versjon: "3.13.0",
    dato: "2026-12-30",
    tittel: "Formtrend mot forventet",
    endringer: [
      "Formtrenden måler nå hvert renn mot plassen rankingen ventet blant de rangerte i mål, ikke løpspoengene. Da teller ikke rennets nivå: 1600. i Marcialonga og 16. i et turrenn måles mot hvert sitt felt",
      "Stigende, jevn eller fallende form vises først når løperen har minst 6 renn som kan måles mot rankingen",
    ],
  },
  {
    versjon: "3.12.0",
    dato: "2026-12-30",
    tittel: "Stor framgang på forsiden",
    endringer: [
      "Ny rad «🚀 Stor framgang» på forsiden: menn og kvinner blant de 300 beste som har klatret mest i rankingen de siste 30 dagene, med plass før → nå og beste resultat i perioden",
      "Trykk på et kort for å åpne løperkortet",
    ],
  },
  {
    versjon: "3.11.0",
    dato: "2026-12-30",
    tittel: "Del en løpers renn",
    endringer: [
      "Del-knapp i rennboksen på løperkortet: hver løper i Romjulsrennet og alle renn etter det har en egen delingsside med forhåndsbilde for Facebook, Messenger, X, LinkedIn og Slack",
      "Bildet viser navn, klubb og klasse, plass og tid, rangering før start, plass i rankingen før og etter rennet og plassene underveis",
      "Rankingen før og etter rennet på delingssiden regnes med den løpende 12-månedersrankingen, som i appen",
    ],
  },
  {
    versjon: "3.10.1",
    dato: "2026-12-30",
    tittel: "Navn uten store bokstaver",
    endringer: ["Navn som EQ Timing skriver med store bokstaver (f.eks. «Runar Skaug MATHISEN»), vises nå som «Runar Skaug Mathisen» i live-stillingen og løpsutviklingen"],
  },
  {
    versjon: "3.10.0",
    dato: "2026-12-30",
    tittel: "Rennet på løperkortet",
    endringer: [
      "Trykker man på en løper i resultatlisten, viser løperkortet rennet øverst: plass, rangering før start mot plassen, og plass i rankingen før og etter rennet",
      "For renn som ble fulgt live: plass, tid og avstand til lederen ved hver stasjon, og en kommentar til løpsutviklingen",
      "Fun facts: poeng mot løperens andre resultater, avstand til vinneren og fart, plass i klassen, hvor mange rangert foran som ble slått og beste fra klubben",
    ],
  },
  {
    versjon: "3.9.0",
    dato: "2026-12-30",
    tittel: "Del resultatene",
    endringer: [
      "Hvert renn de siste 60 dagene får en delingsside for resultatene med eget forhåndsbilde for Facebook, Messenger, X, LinkedIn og Slack: topp 5 for menn og kvinner med tider",
      "Delingssiden viser vinnerne, topp 10 og hvordan rankingen før start traff (pallen, topp 10, eksakte treff, favoritten og største overraskelse)",
      "Den har samme adresse som rennets delingsside før start, så en lenke som ble delt før rennet viser resultatene etterpå",
      "«Del resultatene» på rennsiden i appen",
      "Klassefilteret på rennsiden: plass totalt står nå i linja under navnet, så den ikke legger seg over navnet på mobil",
    ],
  },
  {
    versjon: "3.8.0",
    dato: "2026-12-30",
    tittel: "Filter på rennsiden",
    endringer: [
      "Resultatene og «Hele prognosen» på rennsiden kan filtreres på navn eller klubb",
      "For renn som ble fulgt live, kan de også filtreres på klasse, med plass i klassen og plass totalt",
      "En delt live-lenke åpner rennsiden med resultatene når rennet er ferdig",
    ],
  },
  {
    versjon: "3.7.0",
    dato: "2026-12-30",
    tittel: "Eksakte treff og overraskelser",
    endringer: [
      "«Ranking mot resultat» viser eksakte treff (🎯 nøyaktig riktig plass) og gode treff innenfor ett standardavvik",
      "Overraskelsene er løperne mer enn to standardavvik fra rankingen, både positivt og negativt",
      "Gjelder alle renn med lagret prognose, fra og med Romjulsrennet",
      "Løpsutvikling: live-stillingen viser plassen ved første og siste passering for hver løper (f.eks. 9 km: 25. → 22,5 km: 12. ▲13), og fun fact om største fremgang",
      "Rennsiden for renn som ble fulgt live, viser hvem som ledet ved hver stasjon, sterkest avslutning, hvem som tapte mest og en kommentar til løpsutviklingen for hver løper",
    ],
  },
  {
    versjon: "3.6.0",
    dato: "2026-12-30",
    tittel: "Live: klasse og alle",
    endringer: [
      "Live-stillingen kan filtreres på klasse, med plass i klassen og plass totalt",
      "Velg mellom topp 10 og alle løperne",
      "▲/▼ i live-stillingen er nå rangering før start minus plass nå, så tallet stemmer med «rangert N.»",
    ],
  },
  {
    versjon: "3.5.3",
    dato: "2026-12-30",
    tittel: "Live med mellomtider",
    endringer: [
      "Live-stillingen henter nå også mellomtidene (f.eks. Heramsbekken ved 9 km i Romjulsrennet), ikke bare målpasseringene",
      "Et renn som har startet, forsvant fra live-visningen etter neste innsamling. Nå brukes den lagrede prognosen, så det blir værende",
    ],
  },
  {
    versjon: "3.5.2",
    dato: "2026-12-30",
    tittel: "Del live-stillingen",
    endringer: [
      "Del-knapp på live-boksen: åpner delingsmenyen på mobil (Messenger, SMS, Slack …) eller kopierer lenken på PC",
      "Delt lenke åpner forsiden og går rett til live-stillingen for rennet",
    ],
  },
  {
    versjon: "3.5.1",
    dato: "2026-12-30",
    tittel: "Nedtelling til start",
    endringer: [
      "Renn under «Neste uke» teller ned til start det siste døgnet (⏱ Start om 0:28:40)",
      "Når rennet har startet, står det «🔴 LIVE nå – se stillingen» på kortet, og et trykk går rett til live-stillingen",
      "Live-boksen viser nedtelling før start og løpstid etter start",
    ],
  },
  {
    versjon: "3.5.0",
    dato: "2026-12-29",
    tittel: "Pågår nå: live-resultater",
    endringer: [
      "Mens et renn med tidtaking fra EQ Timing pågår, viser forsiden «Pågår nå» med topp 10 for menn og kvinner, i mål eller ved siste passering",
      "Hver løper sammenlignes med rankingen før start (▲/▼), og fun facts viser hvem som leder, hvordan det går med favoritten og hvem som går bedre enn ventet",
      "Stillingen hentes fra EQ Timing hvert minutt og oppdateres på siden uten at man må laste den på nytt",
    ],
  },
  {
    versjon: "3.4.0",
    dato: "2026-12-29",
    tittel: "Forventet plass",
    endringer: ["Trykker man på en påmeldt løper i et kommende renn, vises forventet plass totalt og i klassen ut fra formpoengene, både i appen og på delingssidene"],
  },
  {
    versjon: "3.3.3",
    dato: "2026-12-29",
    tittel: "Rettelse",
    endringer: ["Grunnlaget for formpoeng i påmeldingslistene: formkurven og forklaringen står over tabellen, ikke inne i tabellrammen"],
  },
  {
    versjon: "3.3.2",
    dato: "2026-12-29",
    tittel: "Færre feil sammenslåtte løpere",
    endringer: [
      "Løpere med samme navn slås ikke lenger sammen når de har gått ulike renn samme dag (f.eks. Moraloppet og Engadin). Birken-helgen og renn i samme arrangement regnes ikke som konflikt",
      "Hver innsamling kontrollerer sammenslåingen og logger løpere som fortsatt har ulike renn samme dag",
    ],
  },
  {
    versjon: "3.3.1",
    dato: "2026-12-29",
    tittel: "Færre doble løpere",
    endringer: [
      "Løpere der ett navneledd mangler i en resultatliste (f.eks. «Lars Halvor Stokstad» i Birken og «Lars Halvor Stokstad Oserud» ellers) slås sammen når klubben er den samme og fødselsåret ikke er ulikt",
    ],
  },
  {
    versjon: "3.3.0",
    dato: "2026-12-29",
    tittel: "Ranking mot resultat",
    endringer: [
      "Rankingen for hvert renn (de påmeldte sortert på formpoeng) lagres før start og låses når rennet starter",
      "Etter rennet viser resultatsiden prognosen mot resultatet: treff på pallen og i topp 10, snittavvik, treffsikkerhet, hvordan det gikk med favoritten, og hvem som gjorde det bedre eller dårligere enn ventet",
      "Gjelder fra og med Romjulsrennet 30. desember 2026",
    ],
  },
  {
    versjon: "3.2.1",
    dato: "2026-12-29",
    tittel: "Rettelse",
    endringer: ["Løpervinduet på delingssidene fyller skjermen på mobil, så toppen ikke havner bak adresselinjen. Tilbake lukker vinduet"],
  },
  {
    versjon: "3.2.0",
    dato: "2026-12-29",
    tittel: "Formtrend på delingssidene",
    endringer: ["Formtrenden vises også når man trykker på en løper på delingssidene og i påmeldingslistene til kommende renn"],
  },
  {
    versjon: "3.1.0",
    dato: "2026-12-29",
    tittel: "Formtrend på løperkortet",
    endringer: [
      "Løperkortet viser en kurve med løpspoengene per renn over tid, med snitt av tre og tre renn",
      "Kort vurdering av formen: stigende, jevn eller fallende, ut fra de siste tre rennene mot rennene før",
    ],
  },
  {
    versjon: "3.0.4",
    dato: "2026-12-29",
    tittel: "Rettelse i formpoeng-grunnlaget",
    endringer: [
      "Grunnlaget for formpoeng viste fjorårets renn to ganger (både i år og i fjor). Rettet",
      "Resultatene i grunnlaget er sortert på dato, nyeste først",
    ],
  },
  {
    versjon: "3.0.3",
    dato: "2026-12-29",
    tittel: "Rettelse",
    endringer: ["Vanlige langrenn som var hentet før reglene ble strammet inn, lå fortsatt i rankingen. De er nå tatt ut"],
  },
  {
    versjon: "3.0.2",
    dato: "2026-12-29",
    tittel: "Uten vanlige langrenn",
    endringer: [
      "Vanlige langrenn på 10–19 km (f.eks. Nyttårsrennet, Kleivanerennet, RM-langrenn) er tatt ut av rankingen",
      "Renn under 20 km tas bare med når navnet sier turrenn (trim, mosjon, maraton, loppet, rundt …) og minst 15 kom i mål",
    ],
  },
  {
    versjon: "3.0.1",
    dato: "2026-12-29",
    tittel: "Rettelse",
    endringer: ["Resultatlisten på mobil: tid med timer og poeng gikk over hverandre. Poengene står nå under tiden"],
  },
  {
    versjon: "3.0.0",
    dato: "2026-12-29",
    tittel: "Løpende ranking og flere renn",
    endringer: [
      "Rankingen gjelder nå de siste 12 månedene, så fjorårets renn teller til de er ett år gamle",
      "Alle turrenn og langløp fra 10 km er med (før minst 20 km). Kortere renn teller mindre",
      "Renn uten oppgitt distanse tas med når vinneren brukte minst 25 minutter (før 50)",
    ],
  },
  {
    versjon: "2.5.0",
    dato: "2026-12-29",
    tittel: "Neste uke og siste resultater på forsiden",
    endringer: [
      "Forsiden viser rennene den neste uken, med dag, starttid, vær og antall påmeldte",
      "Forsiden viser resultatene fra de siste to ukene, med vinnerne",
      "Trykk på et renn for å åpne det direkte",
    ],
  },
  {
    versjon: "2.4.0",
    dato: "2026-12-29",
    tittel: "Enklere å navigere på mobil",
    endringer: [
      "Løp og løpere åpnes i fullskjerm på mobil, og siden bak står stille når du blar",
      "«‹ Tilbake» går til forrige visning, f.eks. fra en løper tilbake til resultatlisten der du var",
      "Telefonens tilbake-knapp og sveip går også tilbake i stedet for å forlate siden",
      "Løperens løpsliste passer på smale skjermer, og «Kort renn»-merket er rettet",
    ],
  },
  {
    versjon: "2.3.1",
    dato: "2026-12-29",
    tittel: "Uten mediebilder",
    endringer: ["Bildene fra mediesakene er fjernet fra resultatsidene. Sakene vises fortsatt som lenker"],
  },
  {
    versjon: "2.3.0",
    dato: "2026-12-29",
    tittel: "Bedre resultatsider",
    endringer: [
      "Pallen øverst med gull, sølv og bronse, lag og laglogo, og medaljer foran de tre første i listen",
      "Nøkkeltall: hvor mange som fullførte og brøt, vinnertid og snittfart",
      "Været under rennet, time for time ved start",
      "«Visste du at …» om resultatene: tetteste spurt, eldste i mål, største klubb og mer",
      "Saker i media fra dagene rundt rennet",
      "Kompakt resultatliste med lag og laglogo på mobil, nettbrett og PC",
    ],
  },
  {
    versjon: "2.2.1",
    dato: "2026-12-28",
    tittel: "Rettelse",
    endringer: ["Boksene under «Mer om rennet» ble for brede på mobil når de ble åpnet, så siden ble zoomet ut"],
  },
  {
    versjon: "2.2.0",
    dato: "2026-12-28",
    tittel: "Kortere rennsider",
    endringer: [
      "Favorittene kommer rett under tittelen på delingssidene, og de 10 beste vises først på mobil",
      "Vær og snø, smøretips, løypa, fakta og media er sammenleggbare bokser med en kort oppsummering",
      "Det samme i rennvisningen på forsiden",
      "Mer kompakt topp og talltavle på mobil",
    ],
  },
  {
    versjon: "2.1.0",
    dato: "2026-12-28",
    tittel: "Installer som app",
    endringer: [
      "Snøvill-ranking kan installeres som app (PWA) på mobil, nettbrett og PC, med eget ikon på hjemskjermen",
      "Installer-knapp øverst, og veiledning for iPhone, Android og PC nederst på siden",
      "Appen viser siste lagrede data uten nett, for eksempel på fjellet",
      "Snarveier til «Kommende renn» og «Nasjoner» ved å holde inne app-ikonet",
    ],
  },
  {
    versjon: "2.0.0",
    dato: "2026-12-28",
    tittel: "Ny mobilopplevelse",
    endringer: [
      "Rankingen kommer opp på første skjerm: kompakt topp og «Visste du at» på én linje",
      "Fast fanelinje nederst på mobil, og knapp for å gå til toppen",
      "Søk, kjønn og filterknapp står fast øverst når du scroller, sammen med kolonneoverskriftene",
      "Tettere lister for løpere og kommende renn",
      "Følg løpere: trykk ☆ Følg på en løper for å se dem øverst i rankingen",
      "Versjonsnummer og endringslogg",
    ],
  },
  {
    versjon: "1.10.0",
    dato: "2026-12-28",
    tittel: "Smøretips",
    endringer: ["Smøretips for glid og feste i kommende renn, med flere alternativer, ut fra værmeldingen og snødata fra NVE"],
  },
  {
    versjon: "1.9.0",
    dato: "2026-12-28",
    tittel: "Løypekart og sidevisninger",
    endringer: ["Løypekart og løypeprofil fra arrangørens nettside", "Besøkstelleren viser også antall sidevisninger"],
  },
  {
    versjon: "1.8.0",
    dato: "2026-12-28",
    tittel: "Snødybde, media og FIS-poeng",
    endringer: [
      "Snødybde fra NVE for kommende renn",
      "Lenke til arrangørens nettside og omtale i media",
      "FIS-poeng i distanse kan løfte formpoengene til løpere som mest går FIS-renn",
    ],
  },
  {
    versjon: "1.7.0",
    dato: "2026-12-28",
    tittel: "Værmelding",
    endringer: ["Værmelding for starttidspunktet og steder langs løypa i kommende renn"],
  },
  {
    versjon: "1.6.1",
    dato: "2026-12-28",
    tittel: "Drift og sikkerhet",
    endringer: [
      "Publisering fra egen server, og mindre last mot EQ Timing",
      "Lenker til nettsteder som er angrepet, skjules automatisk",
      "Påmeldingslenke til Romjulsrennet",
    ],
  },
  {
    versjon: "1.6.0",
    dato: "2026-12-28",
    tittel: "Delbare rennsider",
    endringer: [
      "Egen side for hvert kommende renn som kan deles",
      "Klassefilter og «Vis alle» i påmeldingslistene",
      "Laglogoer for løpere på Ski Classics Pro Teams",
      "Grunnlaget for seedingen ved trykk på en løper",
      "Formpoeng er snittet av de 4 beste resultatene",
      "«Visste du at» for hvert kommende renn",
    ],
  },
  {
    versjon: "1.5.0",
    dato: "2026-12-24",
    tittel: "Nasjonsranking",
    endringer: ["Nasjonsranking for alle, menn og kvinner"],
  },
  {
    versjon: "1.4.1",
    dato: "2026-12-13",
    tittel: "Rettelser",
    endringer: ["Ski Classics-renn tilbake i kommende renn", "Prolog teller med lav vekt", "Siden åpner på inneværende sesong"],
  },
  {
    versjon: "1.4.0",
    dato: "2026-12-05",
    tittel: "Seeding",
    endringer: ["Seeding av påmeldte i startpuljer, med eget navn og antall per pulje"],
  },
  {
    versjon: "1.3.0",
    dato: "2026-11-30",
    tittel: "Ski Classics og «Visste du at»",
    endringer: ["Ski Classics Pro Tour med", "Lagranking for Ski Classics Pro Teams", "«Visste du at …» øverst på siden"],
  },
  {
    versjon: "1.2.0",
    dato: "2026-11-25",
    tittel: "Kommende renn",
    endringer: ["Kommende renn med påmeldte og feltstyrke", "Startlisten til Birkebeinerrennet rangeres", "Søk etter navn i kommende renn", "Antall unike besøk"],
  },
  {
    versjon: "1.1.0",
    dato: "2026-11-21",
    tittel: "Snøvill-ranking",
    endringer: ["Nytt navn, ny adresse og ny logo", "Flere turrenn med"],
  },
  {
    versjon: "1.0.0",
    dato: "2026-11-21",
    tittel: "Første versjon",
    endringer: ["Automatisk rangering av turrenn og langløp på ski, for menn og kvinner"],
  },
];

if (typeof module !== "undefined") module.exports = { ENDRINGSLOGG };
