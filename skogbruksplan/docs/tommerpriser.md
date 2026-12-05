# Felles læring om tømmerpriser – vern for personvern og konkurranserett

Tømmersalg i SkogIQ.ai gir skogeieren råd om hvilken kjøper som trolig gir best netto. Rådet bygger på
skogeierens egne virkesoppgjør. Skogeiere som samtykker, kan også dele oppgjørene sine, slik at alle får bedre råd.
Dette dokumentet beskriver hvordan delingen er sikret. Det er grunnlaget for den juridiske vurderingen som må gjøres
før statistikken publiseres (DPIA, tiltak T11).

## Hvorfor det trengs vern

Utveksling av prisinformasjon kan være i strid med konkurranseloven § 10 og EØS-avtalen artikkel 53. Det gjelder
særlig ferske, detaljerte og individuelle priser som kan gjøre markedet mer forutsigbart for konkurrentene.
SkogIQ.ai er ikke en kjøper eller selger av tømmer. Tallene deles bare med skogeiere, ikke med tømmerkjøperne.
Delingen er bygget etter de vanlige kjennetegnene på lav risiko: sammenstilte, historiske og anonymiserte data.

## Vernet (tommerpriser.js og js/tommerraad.js)

| Vern | Slik er det løst |
|---|---|
| Frivillig | Skogeieren må aktivt samtykke under Tømmersalg. Samtykket kan trekkes, og da slettes alt brukeren har delt. |
| Dataminimering | Serveren lagrer ikke priser, nøyaktig dato, eiendom, bestand eller kontaktpersoner. Den lagrer kjøperfirma, kvartal, landsdel, treslag- og hogstgruppe, terrengklasse, volum avrundet til 10 m³, og hvor mye netto per m³ lå over eller under SkogIQ sin standardreferanse. |
| Ikke prisnivå | Det publiseres bare hvor mye en kjøper ligger over eller under snittet av kjøperne i samme gruppe. Prisnivået i markedet kommer ikke fram. |
| Sammenstilt | Minst 5 ulike skogeiere bak hver kjøper i en gruppe, og minst 2 kjøpere med nok data i gruppen. Antall skogeiere vises bare i intervaller (5–9, 10–19, 20+). |
| Avrundet | Forskjellene avrundes til nærmeste 5 kr/m³. |
| Historisk | Bare avsluttede kvartaler. Data eldre enn 3 år brukes ikke og slettes. |
| Grovt geografisk | Landsdel (Østlandet, Sørlandet, Vestlandet, Trøndelag, Nord-Norge), ikke kommune eller fylke. |
| Kjente kjøpere | Bare kjente kjøperorganisasjoner deles. Fritekst, som kan være navn på personer, deles ikke. |
| Kvalitet | Urimelige priser, volum og driftskostnader avvises. Ekstreme avvik kappes ved ±250 kr/m³. Hver skogeier teller likt, uansett antall oppgjør, og tallet er medianen av skogeierne, så én ytterliggående skogeier ikke flytter det. Høyst 300 oppgjør per bruker. |
| Av til vurdert | Statistikken publiseres først når eieren setter `TOMMERPRISER_PUBLISER=1` på serveren. Til da samles bare bidrag inn med samtykke. |

## Før publisering

1. Få en juridisk vurdering av konkurranseretten, gjerne med Konkurransetilsynets veiledning om informasjonsutveksling.
   Vurder også om skogeierandelslagene, som både representerer selgere og kjøper tømmer, skal behandles særskilt.
2. Vurder om tersklene skal skjerpes, for eksempel til 10 skogeiere eller et halvt års forsinkelse.
3. Sett `TOMMERPRISER_PUBLISER=1` på Railway og oppdater T11 i `docs/DPIA.md`.
