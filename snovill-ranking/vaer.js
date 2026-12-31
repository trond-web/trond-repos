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

// Snødybde: i dag, endring siste uke og prognose for renndagen (NVE seNorge / Open-Meteo)
function snoHtml(s, esc, { tittel = "h3" } = {}) {
  if (!s || s.idag == null) return "";
  const cm = (n) => (n == null ? "–" : `${n} cm`);
  const endring = s.uke == null ? "" : s.uke === 0 ? "uendret siste uke" : `${s.uke > 0 ? "+" : "−"}${Math.abs(s.uke)} cm siste uke`;
  const medRenndag = s.punkter?.some((p) => p.renndag != null);
  const punkter = s.punkter?.length
    ? `<table class="vaer-langs"><caption>Langs løypa</caption><thead><tr><th>Sted</th><th class="tall">km</th><th class="tall">moh.</th><th class="tall">I dag</th>${medRenndag ? '<th class="tall">Renndagen</th>' : ""}</tr></thead><tbody>${s.punkter
        .map((p) => `<tr><td>${esc(p.navn)}</td><td class="tall">${esc(String(p.km))}</td><td class="tall">${p.hoyde == null ? "–" : esc(String(Math.round(p.hoyde)))}</td><td class="tall">${cm(p.idag)}</td>${medRenndag ? `<td class="tall">${p.renndag == null ? "–" : cm(p.renndag)}</td>` : ""}</tr>`)
        .join("")}</tbody></table>`
    : "";
  return `<section class="vaer sno" aria-label="Snødybde"><${tittel}>Snødybde</${tittel}>
    <div class="vaer-hoved"><span class="vaer-ikon" aria-hidden="true">❄️</span><span class="vaer-temp">${esc(cm(s.idag))}</span><span class="vaer-info"><b>i dag${endring ? `, ${esc(endring)}` : ""}</b>${s.renndag != null ? `<span>Ventet på renndagen: ${esc(cm(s.renndag))}</span>` : ""}<span class="liten">${esc(s.sted ?? "")}${s.hoyde != null ? `, ${esc(String(Math.round(s.hoyde)))} moh.` : ""}</span></span></div>
    ${punkter}
    <p class="hint">Beregnet snødybde fra ${s.kilde === "NVE seNorge" ? '<a href="https://www.senorge.no/" target="_blank" rel="noopener">NVE / seNorge</a> for en rute på 1 km' : "Open-Meteo (værmodell)"}. Løypa kan ha mer eller mindre snø, særlig der arrangøren lager kunstsnø eller løypa ligger høyere.</p>
  </section>`;
}

// Rennet i media (Google Nyheter og Bing Nyheter)
function mediaHtml(media, esc, { tittel = "h3", sjekket = null } = {}) {
  if (!media?.length) return "";
  const dato = (d) => new Date(d).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Oslo" });
  const sist = sjekket ? ` Sist sjekket ${new Date(sjekket).toLocaleDateString("nb-NO", { day: "numeric", month: "short", timeZone: "Europe/Oslo" })} kl. ${new Date(sjekket).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" })}.` : "";
  return `<section class="media" aria-label="I media"><${tittel}>I media</${tittel}><ul>${media
    .map((m) => `<li><a href="${esc(m.lenke)}" target="_blank" rel="noopener nofollow">${m.pluss ? '<span class="pluss" title="Krever abonnement">🔒</span> ' : ""}${esc(m.tittel)}</a><span class="liten">${esc([m.kilde, dato(m.dato)].filter(Boolean).join(" · "))}</span></li>`)
    .join("")}</ul><p class="hint">Saker fra Google Nyheter og Bing Nyheter som nevner rennet, fra det siste halvåret. Sjekkes to ganger i døgnet, og flere ganger i døgnet den siste uka før rennet.${sist}</p></section>`;
}

// Løypekart og løypeprofil fra arrangørens nettside: bilder vises, PDF-er som lenker
function loypeHtml(loype, esc, { tittel = "h3", prefiks = "data/" } = {}) {
  if (!loype || (!loype.kart && !loype.profil)) return "";
  let kildeNavn = "";
  try {
    kildeNavn = new URL(loype.kilde).hostname.replace(/^www\./, "");
  } catch {}
  const del = (f, navn) => {
    if (!f) return "";
    // PDF, eller bilde vi ikke fikk lastet ned: lenke til arrangøren
    if (f.pdf || !f.bilde) return `<a class="loype-pdf" href="${esc(f.url)}" target="_blank" rel="noopener"><span aria-hidden="true">${f.pdf ? "📄" : "🗺️"}</span> ${navn}${f.pdf ? " (PDF)" : ""}</a>`;
    const src = esc(prefiks + f.bilde);
    return `<figure><a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="${navn}" loading="lazy"></a><figcaption>${navn}</figcaption></figure>`;
  };
  return `<section class="loype" aria-label="Løypa"><${tittel}>Løypa</${tittel}>
    <div class="loype-bilder">${del(loype.kart, "Løypekart")}${del(loype.profil, "Løypeprofil")}</div>
    <p class="hint">Fra arrangørens nettside${kildeNavn ? ` (<a href="${esc(loype.kilde)}" target="_blank" rel="noopener">${esc(kildeNavn)}</a>)` : ""}. Trykk for full størrelse. Sjekk arrangøren for endringer.</p>
  </section>`;
}

// Smøretips for glid og feste (fra innsamling/smoring.mjs)
function smoreHtml(s, esc, { tittel = "h3" } = {}) {
  if (!s) return "";
  const liste = (alt) =>
    `<ol>${alt.map((a, i) => `<li${i === 0 ? ' class="smore-forst"' : ""}><strong>${esc(a.navn)}</strong>${a.detalj ? `<span>${esc(a.detalj)}</span>` : ""}</li>`).join("")}</ol>`;
  const festeDel = s.feste
    ? `<div class="smore-del"><h4>Feste${s.teknikk === "klassisk" ? "" : " (klassisk)"}</h4>${liste(s.feste)}</div>`
    : `<div class="smore-del"><h4>Feste</h4><p class="hint">Fri teknikk: bare glid.</p></div>`;
  return `<section class="smoring" aria-label="Smøretips"><${tittel}>Smøretips</${tittel}>
    <p class="smore-fore"><strong>${esc(s.foretekst)}</strong> · ${esc(s.grunnlag.join(", "))}</p>
    <div class="smore-deler">
      <div class="smore-del"><h4>Glid</h4>${liste(s.glid.alternativer)}<p class="hint">${esc(s.glid.struktur)}.</p></div>
      ${festeDel}
    </div>
    <p class="hint">Automatiske tips fra værmeldingen og snødata fra NVE. Det første alternativet er hovedforslaget. Test alltid før start, og sjekk gjerne smøretipsene til arrangøren eller produsentene.</p>
  </section>`;
}

// «Mer om rennet»: vær og snø, smøretips, løypa, fakta og media som sammenleggbare bokser, hver med en kort
// oppsummering, så favorittene og påmeldte kommer høyt opp også på mobil (forsiden og delingssidene)
function merOmRennetHtml(l, esc, { tittel = "h3", prefiks = "data/", fakta = "", dato = null } = {}) {
  const grad = (t) => `${Math.round(t) > 0 ? "+" : ""}${Math.round(t)} °C`.replace("-", "−");
  const deler = [];
  const vaer = vaerHtml(l.vaer, esc, { tittel, dato }) + snoHtml(l.sno, esc, { tittel });
  if (vaer.trim()) {
    const s = l.vaer?.punkter?.[0];
    const sno = l.sno ? (l.sno.renndag ?? l.sno.idag) : null;
    const teaser = [s ? `${s.ikon} ${grad(s.temp)} kl. ${l.vaer.start}${s.tekst ? `, ${s.tekst.toLowerCase()}` : ""}` : "Kommer 10 dager før", sno != null ? `${sno} cm snø` : null].filter(Boolean).join(" · ");
    deler.push({ id: "vaer", ikon: "🌤️", navn: "Vær og snø", teaser, html: vaer });
  }
  if (l.smoring) {
    const s = l.smoring;
    deler.push({ id: "smoring", ikon: "🎿", navn: "Smøretips", teaser: [s.glid.alternativer[0].navn.replace(" fluorfri glider", " glider"), s.feste ? s.feste[0].navn : "bare glid"].join(" · "), html: smoreHtml(s, esc, { tittel }) });
  }
  if (l.loype?.kart || l.loype?.profil) {
    deler.push({ id: "loype", ikon: "🗺️", navn: "Løypa", teaser: l.loype.kart && l.loype.profil ? "Løypekart og profil" : l.loype.kart ? "Løypekart" : "Løypeprofil", html: loypeHtml(l.loype, esc, { tittel, prefiks }) });
  }
  if (fakta && l.fakta?.length) deler.push({ id: "fakta", ikon: "💡", navn: "Visste du at …", teaser: `${l.fakta.length} fakta om feltet`, html: fakta });
  if (l.media?.length) deler.push({ id: "media", ikon: "📰", navn: `I media (${l.media.length})`, teaser: l.media[0].tittel, html: mediaHtml(l.media, esc, { tittel, sjekket: l.mediaSjekket }) });
  if (!deler.length) return "";
  return `<div class="mer-om" aria-label="Mer om rennet">${deler
    .map(
      (d) => `<details class="mer-del" data-del="${d.id}"><summary><span class="mer-ikon" aria-hidden="true">${d.ikon}</span><span class="mer-tekst"><b>${esc(d.navn)}</b><span>${esc(d.teaser)}</span></span></summary><div class="mer-innhold">${d.html}</div></details>`,
    )
    .join("")}</div>`;
}

if (typeof module !== "undefined") module.exports = { vaerHtml, snoHtml, mediaHtml, loypeHtml, smoreHtml, merOmRennetHtml };
