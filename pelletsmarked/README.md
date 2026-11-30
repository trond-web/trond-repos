# Snøvill Pelletsmarked

Oversikt over trepellets i Norge, Sverige og Danmark:

- pris på pellets til bolig i hvert land, omregnet til norske kroner med Norges Banks siste kurs, med Tyskland som referanse
- konkurransepris for Hallingdal Trepellets: høyeste pris per tonn som fortsatt slår importalternativet, for bulk, sekk og industri
- industripriser: fob Baltikum, cif Nordvest-Europa (referanse for Danmark) og EU-importverdi
- tilbud og etterspørsel: forbruk, produksjon og import per land
- logg over markedssignaler, merket med om de presser prisen opp eller ned

Statisk side med d3. Ingen bygging.

## Data

| Fil | Innhold |
|---|---|
| `data/priser.json` | Prisnoteringer: `id, dato, land, segment (bolig/industri), serie, pris, valuta, enhet, eur_t, kilde, url, merknad` |
| `data/signaler.json` | Markedssignaler: `id, dato, land, retning (opp/ned/flat), tekst, kilde, url` |
| `data/marked.json` | Anslag for forbruk, produksjon og import i tusen tonn per år |
| `data/kurser.json` | Reservekurser (NOK per valutaenhet) hvis Norges Banks API ikke svarer |

Nye noteringer legges til som nye rader med neste `id` (`p12`, `s09` …).
Siden regner om fra `pris` og `valuta` til kroner med kurs fra Norges Bank (`data.norges-bank.no`), hentet når siden åpnes. Feltet `eur_t` brukes ikke lenger av siden.

## Konkurransepris for Hallingdal Trepellets

Alle beløp per tonn, ekskl. mva (25 % i alle tre land):

- **Bulk til bolig:** svensk bulkpris uten svensk mva, i kroner, pluss frakt til Hallingdal
- **Sekk på pall:** norsk sekkepris uten mva
- **Industri og fjernvarme:** fob Baltikum pluss sjøfrakt, havn, lossing og bil til Hallingdal

Fra hver av dem trekkes en ønsket avstand under konkurrentene. Standard er frakt 700 kr/t, sjøfrakt 30 €/t, havn og bil 350 kr/t og 3 % under. Alle kan endres på siden og lagres i nettleseren.
Man kan også legge inn Hallingdals egen pris og se om den er under taket.
Hallingdal Trepellets' egne kostnader er ikke med, så tallet er et pristak, ikke en lønnsomhetsberegning.

Tallene i `marked.json` er mest anslag. Bare Norges import (GTAIC) og produksjon (Nibio) bygger på oppgitte kilder.
Den norske boligprisen bygger på én annonse, fordi det ikke finnes noen offentlig norsk prisindeks.

## Kjøre lokalt

```
cd pelletsmarked && python3 -m http.server 8000
```
