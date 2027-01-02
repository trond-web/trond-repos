# Åpent grensesnitt (v1)

Sanntidsdata fra skiskytterrenn hos EQ Timing, klare til bruk i speakerskjermer, publikumsskjermer og andre løsninger. Bare lesing, ingen nøkkel, og åpent for alle nettsider (CORS).

Adresse: `https://bjerke-speaker-production.up.railway.app`

| Kall | Gir |
| --- | --- |
| `GET /api/v1/renn` | Alle skiskytterrenn med `id` og `status` (`pagar`, `kommende`, `ferdig`) |
| `GET /api/v1/renn/{id}` | Alt om ett renn nå: klasser, stasjoner, løpere, passeringer og skiver |
| `GET /api/v1/renn/{id}/strom` | Direktestrøm (Server-Sent Events). Åpen hele renndagen, fra midnatt til midnatt, uansett hvilken starttid som står i EQ |
| `GET /api/v1/renn/{id}/strom?reprise=1&fra=09:45&fart=5` | Et ferdig renn sendt på nytt i samme format. `fart` er 1–60, `fra` er klokkeslett. Begge kan utelates |
| `GET /api/v1/renn/{id}/maling` | Målt forsinkelse, mens noen ser på rennet direkte |
| `GET /api/v1/tid` | Serverens klokke, til å stille egen klokke etter |

BAMA på Nordåsen 2027 har id `84900` (lørdag 20. februar) og `84901` (søndag 21. februar).

## Eksempel

```js
const BASE = "https://bjerke-speaker-production.up.railway.app/api/v1";
const lopere = new Map(), passeringer = new Map();

// Test med ferdig renn: 83959 og ?reprise=1&fra=09:45. På renndagen: 84900 uten noe bak.
const strom = new EventSource(`${BASE}/renn/83959/strom?reprise=1&fra=09:45`);
const naar = (type, fn) => strom.addEventListener(type, (e) => fn(JSON.parse(e.data)));

naar("oversikt", (o) => {            // først, etter hvert brudd, og når EQ har slettet noe: bytt ut alt
  lopere.clear(); passeringer.clear();
  o.lopere.forEach((l) => lopere.set(l.id, l));
  o.passeringer.forEach((p) => passeringer.set(p.id, p));
});
naar("passering", (p) => {           // ny eller rettet: samme id erstatter
  passeringer.set(p.id, p);
  console.log(p.klokke, p.stasjon, p.startnr, p.navn, p.tid, "plass", p.plass, "bom", p.skyting.join("+"));
});
naar("loper", (l) => {               // DNS, DNF, DSQ, ny starttid eller ny løper
  lopere.set(l.id, l);
  if (l.status === "DNS") console.log(l.startnr, l.navn, "startet ikke");
});
naar("skive", (s) => console.log("Skive", s.skive, s.navn, s.blinker)); // skudd for skudd
```

Nettleseren kobler til igjen selv etter et brudd og får da en ny `oversikt`. Ikke koble til på nytt i en løkke.

## Hendelser

| Hendelse | Når | Viktigste felt |
| --- | --- | --- |
| `oversikt` | Ved tilkobling og når noe er slettet | `renn`, `klasser`, `stasjoner`, `lopere`, `passeringer`, `skiver` |
| `passering` | Ny eller rettet passering | `id`, `loperId`, `startnr`, `navn`, `klasse`, `stasjon`, `type`, `serie`, `klokke`, `tidMs`, `tid`, `straffMs`, `skyting`, `plass`, `bakMs` |
| `loper` | Ny eller endret løper | `id`, `startnr`, `start`, `status`, `statusTid` |
| `skive` | Hvert skudd, når skivene sender til EQ | `skive`, `startnr`, `serie`, `blinker`, `skudd`, `ferdig` |
| `puls` | Hvert 10. sekund | `tid`, `push` |
| `slutt` | Bare i reprise, når alt er sendt. Lukk strømmen da, ellers starter nettleseren reprisen på nytt ved neste brudd | |

- **`type`** på en passering er `mellomtid`, `inn-standplass`, `skyting`, `ut-standplass`, `veksling`, `start` eller `mal`.
- **`skyting`** er bom per serie så langt: `[1, 0]` betyr én bom på første og ingen på andre.
- **`status`** er `OK`, `DNS`, `DNF`, `DSQ`, `DNQ`, `LAP` eller annet EQ måtte sende.
- **`klokke`, `start` og `statusTid`** er lokal tid på arrangementet, uten tidssone. `mottatt` er UTC.
- **`plass` og `bakMs`** gjelder da passeringen ble sendt. Kommer noen raskere senere, sendes ikke gamle passeringer på nytt. Regn derfor ut stillingen fra `tidMs`, eller hent `GET /api/v1/renn/{id}`.
- **`offentlig: false`** er stasjoner arrangøren har valgt å ikke vise. Ikke vis dem på publikumsskjermer.
- **Urangerte klasser** (de yngste): `tidMs`, `tid`, `plass` og `bakMs` er `null`. Ikke regn ut tider fra `klokke` for dem.
- **Kunstig klokkeslett:** noen renn har `type: "skyting"` satt 15 sekunder etter inngang. Vent med å vise resultatet til `ut-standplass`.

## Forsinkelse

Alle hendelser har `mottatt` (da serveren fikk den fra EQ) og `kilde`: `push`, `reserve` eller `kontroll`. Serveren sender videre med en gang.

- **Med push** (`puls.push: true`) kommer data i samme øyeblikk som EQ sender dem til EQ Live.
- **Uten push** hentes nye passeringer omtrent hvert sekund og skiver litt oftere. DNS kan da ta rundt fem sekunder.

`/maling` viser hvor lang tid det går fra registrering i løypa til serveren har fått passeringen. Den tiden styres av tidtakeren og EQ, og forutsetter at klokkene går likt.

## Direkte mot EQ

Dette er kildene serveren bruker, for den som vil koble seg til selv:

- **JSON:** `https://live.eqtiming.com/api`, for eksempel `/Event/{id}`, `/Startlist/{id}`, `/Scroll/Total/{id}?count=200&justTimeData=true` og `/LiveShooting/{stasjon}`. Beskrevet på `https://api.eqtiming.com/docs`. Kan ikke kalles fra en nettside, bare fra en server.
- **Push:** SignalR på `https://livehub.eqtiming.com/signalr`. Kall `Subscribe(type, nøkkel, prefiks)` og lytt på `DataReceived`:
  - `("EQLive", rennId, "JTDRankedRecentTimes")`: passeringer og skyting
  - `("EQLive", rennId, "ContestantsChanged")`: løperendringer, også DNS
  - `("EQLiveLiveShooting", stasjonsId, "")`: skudd for skudd

Push-delen er ikke dokumentert av EQ og kan endres uten varsel. Avklar bruken med EQ Timing før et arrangement.
