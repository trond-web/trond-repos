# Skogskadeatlaset EFDA i SkogIQ

**European Forest Disturbance Atlas** (Viana-Soto & Senf, Zenodo, CC BY 4.0) viser skader i skogen per år fra 1985 og årsaken til dem: vind/barkbiller, brann eller hogst. Kartene er laget fra Landsat med 30 m oppløsning.

SkogIQ bruker atlaset til å angi sannsynlig årsak til avvikene fra satellitt (`js/skogskade.js`, `js/satellitt-avvik.js`).

## Data i appen
`data/efda/` inneholder:
- **Innhold:** den siste skaden av vind/barkbiller eller brann for hver piksel i Norge, og om området ble hogd senere. Hogst alene er ikke med, fordi Sentinel-2-søket allerede finner hogst.
- **Format:** blokker på 2048 × 2048 piksler (ca. 61 × 61 km) i EPSG:3035, pakket med gzip. Til sammen ca. 3 MB.
- **Oversikt:** `meta.json` beskriver kodingen og lister blokkene.

Filene ligger i appen. Nettleseren henter dem fra SkogIQ, så ingen tredjepart ser hvilke områder brukerne ser på.

## Ny versjon
Kildesjekken (`verktoy/kildesjekk.mjs`, `data:efda`) varsler når en ny versjon er publisert på Zenodo. Slik oppdaterer du:
1. Installer verktøyene: `pip install numpy tifffile imagecodecs`.
2. Bygg dataene: `python3 verktoy/efda-bygg.py <zenodo-post-id> <arbeidsmappe>`. Skriptet leser bare agentlaget fra `Norway.zip` (ca. 80 MB) og skriver `data/efda` på nytt.
3. Oppdater `EFDA.versjon`, `EFDA.zenodo` og eventuelt `tilAar` i `js/skogskade.js`. Kjør `node tests/run.mjs`.
   - Testen sjekker blant annet et kjent område med vind/barkbiller i 2018. Har den nye versjonen endret dette, velg et nytt testområde.

## Begrensninger
- Vindfall og barkbiller skilles ikke.
- Atlaset har kjente falske skader i nord og på myr.
- Det oppdateres om lag én gang i året.
- Råte og enkelttrær ses ikke.
