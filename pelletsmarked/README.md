# Pelletsmarkedet i Skandinavia

Oversikt over trepellets i Norge, Sverige og Danmark:

- pris på pellets til bolig i hvert land (lokal valuta og omregnet til €/t), med Tyskland som referanse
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

Nye noteringer legges til som nye rader med neste `id` (`p12`, `s09` …).
Omregning til €/t: 1 € ≈ 11,0 SEK ≈ 11,7 NOK ≈ 7,46 DKK ≈ 1,15 USD (omtrentlig).

Tallene i `marked.json` er mest anslag. Bare Norges import (GTAIC) og produksjon (Nibio) bygger på oppgitte kilder.
Den norske boligprisen bygger på én annonse, fordi det ikke finnes noen offentlig norsk prisindeks.

## Kjøre lokalt

```
cd pelletsmarked && python3 -m http.server 8000
```
