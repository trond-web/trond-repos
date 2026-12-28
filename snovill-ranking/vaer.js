// Værmelding for et kommende renn (felles for forsiden og delingssidene). Data fra innsamling/vaer.mjs.
function vaerHtml(v, esc, { tittel = "h3", dato = null } = {}) {
  if (!v?.punkter?.length) {
    return dato ? `<section class="vaer"><${tittel}>Vær</${tittel}><p class="hint">Værmeldingen kommer når det er under 10 dager til rennet.</p></section>` : "";
  }
  const grad = (t) => (t == null ? "–" : `${Math.round(t) === 0 ? 0 : Math.round(t)}°`);
  const mm = (n) => (n == null ? "" : n >= 0.1 ? `${String(Math.round(n * 10) / 10).replace(".", ",")} mm` : "Opphold");
  const vind = (s) => (s == null ? "" : `${Math.round(s)} m/s`);
  const s = v.punkter[0];
  const start = `${v.startAnslatt ? "antatt " : ""}start kl. ${esc(v.start)}`;
  const hoved = `<div class="vaer-hoved"><span class="vaer-ikon" aria-hidden="true">${esc(s.ikon)}</span><span class="vaer-temp${s.temp < 0 ? " kald" : " varm"}">${grad(s.temp)}</span><span class="vaer-info"><b>${esc(s.tekst || "")}</b><span>${esc([vind(s.vind), mm(s.nedbor)].filter(Boolean).join(" · "))}</span><span class="liten">${esc(s.navn)}, ${start}</span></span></div>`;
  const timer = v.timer?.length
    ? `<div class="vaer-timer" aria-label="Time for time ved start">${v.timer
        .map((t) => `<div class="vaer-time${t.klokke === v.start ? " na" : ""}"><span class="liten">${esc(t.klokke)}</span><span aria-hidden="true">${esc(t.ikon)}</span><b>${grad(t.temp)}</b><span class="liten">${esc(vind(t.vind))}</span></div>`)
        .join("")}</div>`
    : "";
  const langs =
    v.punkter.length > 1
      ? `<table class="vaer-langs"><caption>Langs løypa, omtrent når feltet passerer</caption><thead><tr><th>Sted</th><th class="tall">km</th><th class="tall">Kl.</th><th class="tall">Vær</th><th class="tall">Vind</th></tr></thead><tbody>${v.punkter
          .map((p) => `<tr><td>${esc(p.navn)}</td><td class="tall">${esc(String(p.km))}</td><td class="tall">${esc(p.klokke)}</td><td class="tall" title="${esc(p.tekst || "")}"><span aria-hidden="true">${esc(p.ikon)}</span> ${grad(p.temp)}</td><td class="tall">${esc(vind(p.vind))}</td></tr>`)
          .join("")}</tbody></table>`
      : "";
  const oppdatert = v.oppdatert ? new Date(v.oppdatert).toLocaleString("nb-NO", { timeZone: "Europe/Oslo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;
  return `<section class="vaer" aria-label="Værmelding"><${tittel}>Vær ved ${start}</${tittel}>
    ${hoved}${timer}${langs}
    ${v.tips ? `<p class="vaer-tips"><span aria-hidden="true">🎿</span> ${esc(v.tips)}</p>` : ""}
    <p class="hint">Værdata fra <a href="https://www.yr.no/" target="_blank" rel="noopener">MET Norway / yr</a>${oppdatert ? `, oppdatert ${esc(oppdatert)}` : ""}.${v.punkter.length > 1 ? " Tidene langs løypa er regnet med et snittempo på 15 km/t." : ""}${v.startAnslatt ? " Starttiden er ikke kjent, så kl. 10 er brukt." : ""}</p>
  </section>`;
}

if (typeof module !== "undefined") module.exports = { vaerHtml };
