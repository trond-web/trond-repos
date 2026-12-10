# Lekestue Gran kommune

En leken og lettfattelig opplæring i **tilgangsstyring** for systemansvarlige i Gran kommune. Alt ligger i én
fil (`index.html`): ingen server, ingen innlogging og ingen sporing. Framdriften lagres bare i nettleseren.

Lekestua er laget for å **presenteres** av én person fra egen maskin. Den deles ikke med deltakerne.

## Slik presenterer du

1. Åpne `index.html` i Chrome eller Edge og koble til projektoren som **utvidet skjerm**.
2. Trykk **T** for talerkortet. Det åpnes i et eget vindu som du drar over på din egen skjerm. Tillat
   popup-vinduer hvis nettleseren spør.
3. Dra Lekestua over til projektoren og trykk **F** for fullskjerm.
4. Bla med **→ / PageDown**, eller med en presentasjonsklikker. Hvert rom er delt i skjermfulle sider, så det er
   ingen rulling. Prikkene nederst viser hvor du er, og etter siste side går du videre til neste rom. Innholdet
   fordeles automatisk etter skjermstørrelse og tekststørrelse. Trykk **S** for å bytte til vanlig rulling (på smale
   skjermer og mobil brukes alltid rulling).

Talerkortet viser for hvert rom: mål, hva du bør si, spørsmål til salen, en morsom replikk og overgangen til
neste rom. Det viser også klokka, brukt tid og om du ligger foran eller bak tidsplanen (20 minutter).
Klokka starter når du går inn i Garderoben. Med **Skriv ut manus** får du hele manuset på papir.

| Tast | Funksjon |
|---|---|
| → / PageDown | Neste steg |
| ← / PageUp | Forrige steg |
| Shift + → / ← | Neste / forrige rom |
| 1–5 | Rom 1–5 i hovedløpet |
| H / J | Forsiden / jukselappen |
| T | Talerkort i eget vindu |
| N | Notater nederst på skjermen (bare hvis du har én skjerm og salen ikke ser) |
| F | Fullskjerm |
| + / − | Tekststørrelse: A, A+ (storskjerm) og A++ (stor sal) |
| P | Kaffepause med nedtelling (↑/↓ endrer minutter) |
| B | Svart skjerm |
| ? | Hurtigtaster, og **Ny økt** for å nullstille før neste kurs |
| Esc | Lukk pause, svart skjerm og hjelp |

I spillene har alle svar bokstaver (A, B, C …), så en stor sal kan svare med håndsopprekning. Du klikker på det flertallet sier. Diplomet lages til hele gruppa
(«Systemansvarlige i Gran kommune»), men du kan skrive inn et annet navn.

## Rommene (20 minutter)

| Rom | Min | Tema |
|---|---|---|
| Forside | 1 | Velkommen |
| 1. Garderoben | 3 | Hvorfor, hvem gjør hva, flyten fra sak i Pureservice til logg, og de fem punktene i arkivforskrifta § 5 b |
| 2. Nøkkelknippet | 2 | Seks regler på snukort |
| 3. Hoveddøra og bakdørene | 4 | HRM → eAdm → Entra: leder setter sluttdato i HRM, og eAdm deaktiverer kontoen i Entra automatisk. Demo av hva integrasjonen ikke når (lokale roller, systemer uten Entra-kobling, bakdører) |
| 4. Tilgangsverkstedet | 6 | Øvingssystemet Nøkkelhuset: saker fra Pureservice (Siri, Anne, Lars) og dokumentasjon etter arkivforskrifta |
| 5. Eksamen og diplom | 3 | Sju spørsmål, minst seks riktige gir diplom |
| Jukselappen | 1 | Avslutning |

**Ekstrarom til fordypning** (ikke med i 20-minuttersløpet): Rollespillet, Livets gang, Saksbunken, Superhelt-hjørnet,
Vårrengjøringen, Loggboka og Brannøvelsen.

## Brukerstøtte og integrasjon

- Ledere melder behov for fagtilganger i **Pureservice**. Saksnummeret følger tilgangen, og saken lukkes med hva som ble gjort.
- Kommunekontoen i Entra styres av **HRM via eAdm**. Det viktigste er at lederen setter **sluttdato i HRM**. Da
  deaktiverer eAdm kontoen i Entra automatisk. Systemansvarlig sperrer ikke i Entra selv, men rydder det integrasjonen
  ikke når: lokale roller, systemer uten Entra-kobling og lokale admin-, test- og leverandørkontoer.

## Arkivloven og dokumentasjon

Arkivforskrifta § 5 bokstav b krever beskyttelse mot uautorisert tilgang i systemer med arkivverdig dokumentasjon.
I Lekestua behandles kravet som god praksis for **alle** systemansvarlige. Hver systemansvarlig skal kunne dokumentere,
i kvalitetssystemet:

1. hvilke roller som finnes i systemet
2. hvilke brukere som har tilgang til hvilke opplysninger
3. hvordan tilganger tildeles, endres og fjernes
4. hvordan uautorisert innsyn forhindres
5. hvem som har ansvaret for tilgangsforvaltningen

I Tilgangsverkstedet lager fanen *Dokumentasjon* disse fem punktene automatisk fra øvingssystemet, viser avvik som må
ryddes (roller uten saksnummer, brudd på arbeidsdeling), og kan kopieres som tekst.

## Publisert i claude.ai

I claude.ai-visningen kan siden ikke åpne popup-vinduer eller skrive ut. Talerkortet åpnes da ved å åpne lenken en gang
til med `#talerkort` på slutten. Vinduene kobles automatisk når nettleseren tillater det. For utskrift av diplom,
jukselapp og manus åpner du fila lokalt.

I tillegg finnes en **jukselapp** som kan skrives ut, med sjekklister og ordliste.

Giv-meteret øverst stiger for hvert rom dere fullfører, fra «Lett skeptisk» til «STORT GIV!».

Lekestua er opplæringsmateriell. Kommunens egne rutiner, internkontroll og avtaler gjelder alltid foran det som
står her. Personer og systemnavn i oppgavene er oppdiktet.

## Publisert på Railway

Offentlig adresse: https://lekestue-gran-production.up.railway.app (Railway-prosjektet `lekestue-gran`).
`server.js` og `package.json` er en liten Node-server uten avhengigheter som serverer `index.html`.
For å publisere en ny versjon, kjør `railway up` fra denne mappa.

## PowerPoint-versjon

`Lekestue-Gran-kommune.pptx` er den samme 20-minuttersøkta som lysbilder (23 stykker), med manus og riktige svar i
notatfeltet. Quizen har ett spørsmål per lysbilde, så salen kan svare A–D med håndsopprekning. Fila er laget av
`lag-powerpoint.js` (pptxgenjs).
