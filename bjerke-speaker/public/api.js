// Testside for det åpne grensesnittet. Skriver ut hendelsene slik en annen skjerm vil få dem.
const $ = (id) => document.getElementById(id);
let strom = null;
const tall = {};
const kl = (s) => s?.slice(11, 19) ?? "";

function rad(type, ...celler) {
  tall[type] = (tall[type] ?? 0) + 1;
  $("antall").textContent = Object.entries(tall).map(([t, n]) => `${t} ${n}`).join(", ");
  const tr = document.createElement("tr");
  for (const c of [type, ...celler]) tr.insertCell().textContent = c ?? "";
  $("rader").prepend(tr);
  while ($("rader").rows.length > 60) $("rader").lastChild.remove();
}
function stopp(tekst) { strom?.close(); strom = null; $("koble").textContent = "Koble til"; $("status").textContent = tekst; }

$("skjema").onsubmit = (e) => {
  e.preventDefault();
  if (strom) return stopp("Koblet fra.");
  for (const t in tall) delete tall[t];
  $("rader").replaceChildren();
  const url = new URL(`/api/v1/renn/${Number($("id").value)}/strom`, location.origin);
  if ($("reprise").checked) { url.searchParams.set("reprise", "1"); url.searchParams.set("fra", $("fra").value); }
  $("adresse").textContent = url.href;
  $("status").textContent = "Kobler til …";
  $("koble").textContent = "Koble fra";
  const es = (strom = new EventSource(url));
  const naar = (t, fn) => es.addEventListener(t, (x) => fn(JSON.parse(x.data)));
  es.onerror = async () => {
    if (es.readyState !== EventSource.CLOSED) { $("status").textContent = "Mistet forbindelsen, kobler til igjen …"; return; }
    const svar = await fetch(url).then((s) => s.json()).catch(() => null);
    stopp(svar?.feil ?? "Fikk ikke koblet til.");
  };
  naar("oversikt", (o) => {
    $("status").textContent = `Koblet til ${o.renn.navn} (${o.renn.status}).`;
    rad("oversikt", "", "", `${o.lopere.length} løpere, ${o.passeringer.length} passeringer`);
  });
  naar("passering", (p) => rad("passering", kl(p.klokke), `${p.startnr ?? ""} ${p.navn}`, [p.stasjon, p.tid, p.plass && `plass ${p.plass}`, p.skyting.length && `bom ${p.skyting.join("+")}`].filter(Boolean).join(", ")));
  naar("loper", (l) => rad("loper", kl(l.statusTid), `${l.startnr ?? ""} ${l.navn}`, l.status));
  naar("skive", (s) => rad("skive", "", `${s.startnr ?? ""} ${s.navn}`, `skive ${s.skive}: ${s.blinker.join(" ")}`));
  naar("puls", (p) => rad("puls", "", "", p.push ? "push fra EQ virker" : "uten push"));
  naar("slutt", () => stopp("Reprisen er ferdig."));
};
