# Bjerke IL Speakertjeneste

Speakerstøtte og live standplass for skiskyting. Alle data kommer fra EQ Timing.

## Hva den gjør

- **Velg renn:** pågående, neste og tidligere skiskytterrenn fra 2025 og 2026 (kommende renn også inn i 2027). Bjerkes egne renn er merket med gult.
- **Speaker:** ferdige setninger å si («skyter fullt hus på andre skyting og har 10 av 10. Ut i ledelsen, 5,7 sekunder foran …»), hvem som er på standplass, hvem som ventes inn til skyting og mål med anslått plass, neste på start, og stillingen. Trykk på en setning når den er sagt.
- **Kommentarer fra andre renn:** under setningene står det noe om løperen fra tidligere renn, som seire, plasser i NM, pallplasser, treffprosent og innbyrdes oppgjør. Bare positive ting nevnes, og samme løper får en ny kommentar hver gang. Kan slås av med «Fra andre renn».
- **Standplass:** én rute per skytter, med storskjermvisning og mulighet for å legge inn en videolenke.
- **Standplassleder:** hvem som er inne og hvor lenge, hvem som er lenge inne, hvem som ventes de neste minuttene, antall inn per minutt, siste skytinger og hvor mye skyting som gjenstår i hver klasse.
- **Start:** nedtelling, neste på start med DNS strøket ut, hvem som ikke har startet, og løpere som burde vært passert og kanskje er en DNS som ikke er meldt.
- **Avvik:** løpere uten sluttresultat, manglende passeringer, skyting som ikke er registrert, og DNS som likevel er i løypa. Sammenlignes med resten av klassen.
- **Premier:** hvilke klasser som er klare, de tre beste fra tredjeplass til vinner, og noe å si om hver.
- **Finn løper:** søk på startnummer, navn eller klubb fra alle sidene. Tasten «/» åpner søket.
- **Skjermer:** ferdige lenker til publikumsskjermer (automatisk veksling, standplass, stilling, siste i mål, start), eventuelt låst til én klasse. Skjermen kan åpnes før rennet og går selv over til direkte og til resultater. Den viser ikke tider fra stasjoner arrangøren har skjult.
- **Resultater, startliste og løperkort:** passeringer, tid inne på standplass, og tidligere resultater med treffprosent siden januar 2025.
- **Reprise:** ferdige renn kan spilles av som direkte med de virkelige passeringstidene, i 1–60 ganger fart.

## Hvordan standplass virker

1. Har arrangøren elektroniske skiver koblet til EQ, vises hvert skudd i det det går: treff, bom, rekkefølge og skivenummer.
2. Uten skivedata vises hvem som har passert inn på standplass, og resultatet når løperen er registrert ut igjen.

EQ lagrer antall bom per serie, men ikke hvilke blinker det gjaldt. I reprise vises bommene derfor alltid til høyre. Tall for bom i stafett vises slik EQ oppgir dem, uten å skille mellom ekstraskudd og strafferunder.

Klasser som ikke rangeres hos EQ (de yngste), får verken plass, tid eller historikk. Historikk vises heller ikke for utøvere under 13 år.

## Koble til andre skjermer

Alt appen vet direkte, kan strømmes til andre løsninger: passeringer, mellomtider, skyting, DNS/DNF/DSQ og skiver. Se [API.md](API.md), eller prøv det på `/api.html`.

## Kjøre

Krever Node 22 eller nyere, ingen pakker.

    npm start                      # http://localhost:3000
    npm test                       # modell, push-klient og live-strøm mot en etterlignet EQ-server
    npm run test:live              # sammenligner plass og skyting med EQ sin fasit i 14 renn (krever nett)
    node verktoy/lag-demo.mjs      # demo.html: alt i én fil, med tre ferdige renn

| Variabel | Betydning |
| --- | --- |
| `PORT` | Port, standard 3000 |
| `DATA_DIR` | Der historikken lagres. På Railway brukes volumet automatisk hvis det finnes; ellers bygges historikken på nytt ved hver utrulling |
| `HISTORIKK=av` | Slår av innsamlingen av tidligere resultater |

På Railway: rotmappe `/bjerke-speaker`, oppsettet ligger i `railway.json`.

## Oppbygning

- `lib/eq.mjs` henter fra JSON-API-et til EQ og lager en kompakt modell. Nettsidene til EQ lastes eller lenkes aldri.
- `lib/hub.mjs` tar imot push fra EQ (passeringer og skiver). Kobler seg opp igjen selv.
- `lib/historikk.mjs` leser inn tidligere resultater i bakgrunnen, høyst tre renn om gangen.
- `lib/kanal.mjs` holder ett renn oppdatert mens det pågår: push fra EQ, reserve med tette kall når push er nede, og full kontroll hvert minutt.
- `lib/apent.mjs` er det åpne grensesnittet (v1).
- `server.mjs` deler én forbindelse til EQ på alle som ser på samme renn, og sender videre til nettleserne.
- `public/visninger.js` tegner standplassleder, start og publikumsskjermer.
- `public/modell.js` regner ut stilling, skyting, setninger og anslag «slik det så ut klokka t». Live og reprise bruker samme kode.

Utviklet av Trond Harald Sand. Versjonsnummeret står i `package.json` og nederst på sidene.
