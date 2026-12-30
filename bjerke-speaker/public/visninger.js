// Arrangementssidene: standplassleder, start og publikumsskjermer. Får modellen (M) og app-tilstanden (h.S) utenfra.
export function lagVisninger(M, h) {
  const { S, app, esc, sett, egen, klasseNavn, etappeNr, stafett, bomRad, samletStandplass, baneHtml, STATUS, DEMO } = h;
  const tallene = (l) => l.map(([n, navn, obs]) => `<span class="${obs ? "obs" : ""}"><b class="tall">${n}</b>${navn}</span>`).join("");
  const linje = (l, venstre, hoyre, kl = "") => `<button class="linje${egen(l) ? " egen" : ""}${kl}" data-ed="${l.ed}"><span class="tall">${venstre}</span><span><b>${l.nr ?? ""} ${esc(l.navn)}</b><small>${esc(klasseNavn(l))}, ${esc(l.klubb)}</small></span><span class="anslag">${hoyre}</span></button>`;
  const panel = (tittel, id, ekstra = "") => `<section class="panel" id="${id}-panel"><header><h2>${tittel}</h2>${ekstra}</header><div id="${id}"></div></section>`;
  const tom = (t) => `<p class="tom">${t}</p>`;
  const spillAv = 'Rennet er ferdig. Velg «Spill av rennet som direkte» for å se siden i bruk.';

  // ---------- Standplassleder ----------
  const lederRamme = `<div class="nokkeltall" id="l-tall"></div><div class="speaker"><div>${panel("Inne på standplass", "l-inne")}</div>
    <div>${panel("Ventes inn", "l-ventes", '<span class="dempet">Anslag</span>')}${panel("Antall inn per minutt", "l-press", '<span class="dempet">Anslag</span>')}</div>
    <div>${panel("Siste skytinger", "l-siste")}${panel("Igjen å skyte", "l-igjen")}</div></div>`;
  function tegnLeder(t) {
    const r = S.r;
    const direkte = Number.isFinite(t);
    const alle = samletStandplass(t);
    const inne = alle.filter((x) => !x.ferdig);
    const ventet = direkte ? M.ventesInn(r, t, { klasse: S.klasse, framMs: 6 * 60_000 }).filter((x) => !x.mal) : [];
    const igjen = M.igjenPaStandplass(r, t).filter((x) => !S.klasse || x.k.id === S.klasse);
    const typisk = direkte ? M.typiskInne(r, t) : null;
    const grense = typisk ? Math.max(2 * typisk, 90_000) : 3 * 60_000;
    const lenge = inne.filter((x) => x.innMs > grense);
    sett("l-tall", tallene([
      [inne.length, "inne nå"],
      [ventet.filter((x) => x.kl - t <= 120_000).length, "ventes neste 2 minutter"],
      [igjen.reduce((a, x) => a + x.lopere, 0), "løpere har skyting igjen"],
      [typisk ? M.tid(typisk, false) : "–", "typisk tid inne"],
      ...(lenge.length ? [[lenge.length, "lenge inne", true]] : []),
    ]));
    sett("l-inne", inne.map((x) => `<button class="skyter${x.innMs > grense ? " obs" : x.l && egen(x.l) ? " egen" : ""}" ${x.l ? `data-ed="${x.l.ed}"` : ""}>
      <span class="hvem"><b><span class="tall">${x.nr ?? ""}</span> ${esc(x.l ? etappeNr(x.l, x.serie) ?? x.l.navn : x.navn || "Ukjent")}</b><small>${x.l ? esc(klasseNavn(x.l)) : ""}${x.serie ? `, skyting ${x.serie}` : ""}</small></span>
      <span class="anslag">${x.skive ? `<b>Skive ${x.skive}</b>` : ""}${x.antallSkudd != null ? `<small>${x.antallSkudd} skudd</small>` : ""}</span><span class="status"><span>${x.innMs > grense ? "Lenge inne" : ""}</span><span class="tall">${x.tid}</span></span></button>`).join("") || tom(direkte ? "Ingen på standplass nå." : spillAv));
    sett("l-ventes", ventet.slice(0, 14).map((x) => {
      const om = Math.round((x.kl - t) / 1000);
      return linje(x.l, om <= 5 ? '<span class="naa">nå</span>' : M.tid(om * 1000, false), `Skyting ${x.serie}`);
    }).join("") || tom("Ingen ventet de neste minuttene."));
    const per = Array.from({ length: 6 }, (_, i) => ventet.filter((x) => Math.min(5, Math.max(0, Math.floor((x.kl - t) / 60_000))) === i).length);
    const mest = Math.max(1, ...per);
    sett("l-press", ventet.length ? `<table class="press"><tbody>${per.map((n, i) => `<tr><th scope="row">${i ? `om ${i}–${i + 1} min` : "neste minutt"}</th><td><i style="width:${(100 * n) / mest}%"></i></td><td class="h">${n}</td></tr>`).join("")}</tbody></table>` : tom("Anslaget kommer når de første har skutt."));
    sett("l-siste", M.sisteSkytinger(r, t, { klasse: S.klasse, maks: 10 }).map((x) => linje(x.l, M.klokke(x.kl), `${stafett(x.l) ? `EQ viser ${x.bom}` : `<b>${x.bom === 0 ? "Ingen bom" : `${x.bom} bom`}</b>`}<small>skyting ${x.serie}</small>`)).join("") || tom("Ingen har skutt ennå."));
    sett("l-igjen", igjen.map((x) => `<div class="linje to"><span><b>${esc(x.k.navn)}</b><small>${x.serier ? `${x.totalt - x.serier} av ${x.totalt} skytinger er ferdige` : ""}</small></span><span class="anslag">${x.serier ? `${x.lopere} løper${x.lopere === 1 ? "" : "e"}` : "Ferdig på standplass"}</span></div>`).join("") || tom("Ingen klasser med skyting."));
  }

  // ---------- Start ----------
  const startRamme = `<div class="nokkeltall" id="s-tall"></div><div class="speaker"><div>${panel("Neste på start", "s-neste")}</div>
    <div>${panel("Startet ikke", "s-dns")}</div><div>${panel("Burde vært passert", "s-mangler")}${panel("Sist startet", "s-sist")}</div></div>`;
  function grupper(rader) {
    const ut = new Map();
    for (const x of rader) ut.set(x.kl, [...(ut.get(x.kl) ?? []), x]);
    return [...ut];
  }
  function tegnStart(t) {
    const alle = M.startoversikt(S.r, t, S.klasse);
    const har = (...x) => alle.filter((y) => x.includes(y.tilstand));
    const mangler = har("mangler");
    const dns = har("dns").sort((a, b) => (b.l.statusKl ?? 0) - (a.l.statusKl ?? 0) || (a.l.nr ?? 0) - (b.l.nr ?? 0));
    sett("s-tall", tallene([
      [har("skal").length, "skal starte"], [har("gatt", "ute", "mangler").length, "ute i løypa"], [har("mal").length, "i mål"], [dns.length, "startet ikke"],
      ...(mangler.length ? [[mangler.length, "burde vært passert", true]] : []),
    ]));
    // De som er meldt DNS blir stående i køen, så starteren ser at plassen er tom
    const ko = Number.isFinite(t) ? grupper(alle.filter((x) => x.kl > t && ["skal", "dns"].includes(x.tilstand))) : [];
    const [forst] = ko;
    sett("s-neste", (forst ? `<div class="nedtelling"><span>Neste start om</span><b class="tall">${M.tid(Math.ceil((forst[0] - t) / 1000) * 1000, false)}</b></div>` : "") + (ko.slice(0, 15).map(([kl, xs]) => (xs.length > 4
      ? `<div class="linje"><span class="tall">${M.klokke(kl)}</span><span><b>Fellesstart ${esc([...new Set(xs.map((x) => klasseNavn(x.l)))].join(", "))}</b><small>${xs.filter((x) => x.tilstand === "skal").length} løpere${xs.some((x) => x.tilstand === "dns") ? `. Startet ikke: ${xs.filter((x) => x.tilstand === "dns").map((x) => x.l.nr ?? esc(x.l.navn)).join(", ")}` : ""}</small></span></div>`
      : xs.map((x) => linje(x.l, M.klokke(kl), x.tilstand === "dns" ? "Startet ikke" : "", x.tilstand === "dns" ? " strok" : "")).join(""))).join("") || tom(alle.length ? "Ingen flere starter." : "Ingen starttider er satt i EQ.")));
    sett("s-dns", dns.map((x) => linje(x.l, x.l.statusKl ? M.klokke(x.l.statusKl, false) : x.kl ? M.klokke(x.kl) : "", x.l.statusKl ? "<small>meldt</small>" : "")).join("") || tom("Ingen er meldt ennå."));
    sett("s-mangler", mangler.map((x) => linje(x.l, M.klokke(x.kl), "Ikke sett")).join("") || tom("Alle som har startet, er registrert som ventet."));
    const sist = Number.isFinite(t) ? har("gatt", "ute").filter((x) => x.kl && t - x.kl < 10 * 60_000).reverse().slice(0, 8) : [];
    document.getElementById("s-sist-panel").hidden = !sist.length;
    sett("s-sist", sist.map((x) => linje(x.l, M.klokke(x.kl), "")).join(""));
  }

  // ---------- Avvik ----------
  const AVVIK = { mangler: "Burde vært passert", slutt: "Uten sluttresultat", dns: "DNS som er i løypa", skyting: "Skyting ikke registrert", passering: "Mangler passering" };
  function tegnAvvik(t) {
    const alle = M.avvik(S.r, t, S.klasse);
    const typer = Object.entries(AVVIK).map(([n, navn]) => [navn, alle.filter((x) => x.type === n)]).filter(([, x]) => x.length);
    sett("avvik", `<div class="nokkeltall">${tallene(typer.length ? typer.map(([navn, x]) => [x.length, navn.toLowerCase()]) : [[0, "avvik"]])}</div>
      ${typer.length ? `<p class="kildenote">Funnet ved å sammenligne løperne med resten av klassen. Kontroller mot tidtakeren før noe rettes. Rettelser gjøres i EQ og vises her av seg selv.</p><div class="kolonner">${typer.map(([navn, xs]) => `<section class="panel"><header><h2>${navn}</h2><span class="dempet">${xs.length}</span></header>${xs.map((x) => `<button class="linje klokkelinje${egen(x.l) ? " egen" : ""}" data-ed="${x.l.ed}"><span class="tall">${x.kl ? M.klokke(x.kl) : ""}</span><span><b>${x.l.nr ?? ""} ${esc(x.l.navn)}</b><small>${esc(klasseNavn(x.l))}</small></span><span></span><span class="under">${esc(x.tekst)}.</span></button>`).join("")}</section>`).join("")}</div>` : tom("Ingen avvik funnet.")}`);
  }

  // ---------- Premier ----------
  const PALL = ["", "Vinner", "Nummer to", "Nummer tre"];
  function tegnPremier(t) {
    const delt = new Set(h.minne.les(`premier-${S.r.id}`).split(","));
    const alle = M.premier(S.r, t).filter((x) => !S.klasse || x.k.id === S.klasse);
    const flere = new Set(alle.map((x) => x.etappe.id)).size > 1;
    const grupper = [["Klare for premieutdeling", alle.filter((x) => x.klar && !delt.has(x.nokkel))], ["Venter på løpere", alle.filter((x) => !x.klar && !delt.has(x.nokkel))], ["Delt ut", alle.filter((x) => delt.has(x.nokkel))]];
    const kort = (x) => `<section class="panel"><header><h2>${esc(x.k.navn)}${flere ? `, ${esc(x.etappe.navn)}` : ""}</h2><label><input type="checkbox" data-gjor="delt" data-v="${x.nokkel}" ${delt.has(x.nokkel) ? "checked" : ""}> Delt ut</label></header>
      <p class="sammendrag">${x.iMal} i mål${x.klar ? `, den siste ${M.klokke(x.sist, false)}` : x.igjen.length ? `, ${x.igjen.length} gjenstår${x.igjen.length <= 3 ? `: ${x.igjen.map((l) => `${l.nr ?? ""} ${esc(l.navn)}`).join(", ")}` : ""}` : ""}.</p>
      ${x.k.rangert ? [...x.topp].reverse().map((y) => { // tredjeplassen leses opp først
        const fakta = S.krydder && S.komm ? S.komm.om(y.l, true).slice(0, 2) : [];
        const bom = M.skyting(S.r, y.l.ed, t).map((s) => s.bom).filter((b) => b !== null);
        return `<button class="utsagn${egen(y.l) ? " egen" : ""}" data-ed="${y.l.ed}"><span class="meta"><span>${PALL[y.plass]}</span><span class="tall">nr ${y.l.nr ?? "–"}</span></span><span class="si"><b>${esc(y.l.navn)}</b>, ${esc(y.l.klubb)}, ${M.tid(y.tid)}${y.diff ? `, ${M.tid(y.diff)} bak` : ""}${bom.length && !stafett(y.l) ? `, ${M.sum(bom) ? `${M.sum(bom)} bom` : "feilfri skyting"}` : ""}.</span>${y.l.lag ? `<span class="krydder">${y.l.lag.map(esc).join(", ")}</span>` : ""}${fakta.map((f) => `<span class="krydder">${esc(f)}.</span>`).join("")}</button>`;
      }).join("") : '<p class="sammendrag">Klassen rangeres ikke, så alle premieres likt.</p>'}</section>`;
    sett("premier", `<p class="kildenote">En klasse er klar når alle som har startet, er i mål eller har brutt. Vent på godkjent resultatliste før premiene deles ut. «Delt ut» lagres bare på denne enheten.</p>${grupper.filter(([, x]) => x.length).map(([n, x]) => `<h2 class="gruppe">${n} (${x.length})</h2><div class="kolonner">${x.map(kort).join("")}</div>`).join("") || tom("Ingen klasser å vise.")}`);
  }

  // ---------- Oppsett av publikumsskjermer ----------
  const SKJERMER = [["auto", "Automatisk", "Veksler mellom det som skjer: standplass, stilling, siste i mål og neste på start. Passer når du har én skjerm."],
    ["standplass", "Standplass", "Skytterne som er inne, med treff og bom."], ["stilling", "Stilling", "Stillingen i klassen som er i gang, eller i klassen du velger."],
    ["mal", "Siste i mål", "De siste som har gått i mål, med plass og tid."], ["start", "Start", "Neste på start med nedtelling."]];
  function tegnSkjermer() {
    const adresse = (v) => {
      const q = new URLSearchParams({ vis: v });
      if (S.klasse) q.set("klasse", S.klasse);
      if (S.modus === "ferdig" || S.modus === "reprise") { const f = S.klasse ? S.r.alle.find((p) => S.r.L.get(p[0]).klasse === S.klasse) : S.r.alle[0]; if (f) q.set("reprise", M.klokke(f[2] + (v === "start" ? -600_000 : 300_000), false)); }
      return `#skjerm-${S.r.id}?${q}`;
    };
    const ov = S.modus === "ferdig" || S.modus === "reprise";
    sett("skjermer", `<p class="kildenote">Åpne lenken på maskinen som styrer skjermen, og trykk på bildet for fullskjerm. Skjermen oppdaterer seg selv, kobler til igjen etter brudd og går over til direkte når rennet starter. Velg klasse øverst for å låse skjermen til én klasse.${ov ? " Dette rennet er ferdig, så lenkene spiller det av på nytt. Bruk dem til å prøve skjermene." : ""}</p>
      <section class="panel">${SKJERMER.map(([v, n, om]) => { const a = adresse(v); const hel = `${location.origin}${location.pathname}${a}`; return `<div class="skjermvalg"><span><b>${n}</b><small>${om}</small></span>${DEMO ? "" : `<input type="text" readonly value="${esc(hel)}" aria-label="Lenke til ${n}"><button data-gjor="kopier" data-v="${esc(hel)}">Kopier lenke</button>`}<a class="knapp" href="${esc(a)}">Åpne</a></div>`; }).join("")}</section>`);
  }

  // ---------- Publikumsskjerm ----------
  const BYTT = 12_000;
  // Så mange rader som får plass: 10 på en vanlig skjerm, flere på en stående
  const antallRader = () => { const u = Math.min(innerHeight / 100, (innerWidth * 0.75) / 100); return Math.max(5, Math.floor((innerHeight / u - 27) / 7.25)); };
  const sider = (liste) => Math.max(1, Math.ceil(liste.length / antallRader()));
  const side = (liste, n) => liste.slice(n * antallRader(), (n + 1) * antallRader());
  const tabell = (rader, ...hoder) => `<table class="stortabell"><thead><tr>${hoder.map((x, i) => `<th class="${"pnsh"[i]}">${x}</th>`).join("")}</tr></thead><tbody>${rader.join("")}</tbody></table>`;
  const rad = (l, venstre, midt, hoyre, under = "") => `<tr class="${egen(l) ? "egen" : ""}"><td class="p">${venstre}</td><td class="n"><b>${esc(l.navn)}</b><small>${esc(l.klubb)}</small></td><td class="s">${midt}</td><td class="h"><b>${hoyre}</b><small>${under}</small></td></tr>`;

  function apneSkjerm(valg) {
    const vis = SKJERMER.some(([v]) => v === valg.get("vis")) ? valg.get("vis") : "auto";
    const klasse = Number(valg.get("klasse"));
    S.klasse = S.r.K.has(klasse) ? klasse : null;
    S.skjerm = { vis, nr: -1, bytt: 0, scene: null };
    const fra = valg.get("reprise");
    if (/^\d\d:\d\d$/.test(fra ?? "") && S.modus === "ferdig" && S.r.alle.length) {
      const dag = S.r.alle[0][2] - (S.r.alle[0][2] % 86_400_000);
      Object.assign(S, { modus: "reprise", t: dag + Date.parse(`1970-01-01T${fra}Z`), slutt: S.r.alle.at(-1)[2] + 30_000, fart: Math.min(60, Math.max(1, Number(valg.get("fart")) || 1)), spiller: true, forrige: performance.now() });
    }
    tegnSkjermramme();
    holdVaken();
  }
  function tegnSkjermramme() {
    if (!document.getElementById("scene")) app.innerHTML = '<div id="varsel"></div><h1 id="scene-navn"></h1><div id="scene"></div>';
    tegnSkjerm();
  }
  // Hindrer at skjermen går i dvale. Nettleseren slipper låsen når fanen skjules, så den tas på nytt.
  let laas = null;
  async function holdVaken() {
    if (!S.skjerm || laas || document.visibilityState !== "visible") return;
    try { laas = await navigator.wakeLock?.request("screen"); laas?.addEventListener("release", () => { laas = null; }); } catch {}
  }
  document.addEventListener("visibilitychange", holdVaken);

  // Klassene som er i gang: ferskest passering først
  function aktive(t) {
    if (S.klasse) return [S.klasse];
    const ut = [];
    for (let i = S.r.alle.length - 1; i >= 0; i--) {
      const p = S.r.alle[i];
      if (p[2] > t) continue;
      if (t - p[2] > 10 * 60_000) break;
      const k = S.r.L.get(p[0]).klasse;
      if (S.r.K.has(k) && !ut.includes(k)) ut.push(k);
    }
    return ut;
  }
  const stillingRader = (k, t) => {
    const x = M.stilling(S.r, k, t, { bareVis: true }).filter((y) => !y.venter);
    return S.r.K.get(k)?.rangert ? x : x.sort((a, b) => (a.l.nr ?? 0) - (b.l.nr ?? 0));
  };
  function scener(t) {
    const vis = S.skjerm.vis;
    const direkte = Number.isFinite(t);
    const ut = [];
    const starter = direkte ? M.startoversikt(S.r, t, S.klasse).filter((x) => x.tilstand === "skal") : [];
    const stilling = (ks) => ks.flatMap((k) => { const n = sider(stillingRader(k, t)); return stillingRader(k, t).length ? Array.from({ length: vis === "auto" && direkte ? 1 : n }, (_, i) => ({ type: "stilling", k, side: i })) : []; });
    if (vis === "standplass" && direkte) return [{ type: "standplass" }];
    if (vis === "mal" && direkte) return [{ type: "mal" }];
    if (vis === "start" && direkte) return [{ type: "start" }];
    if (vis === "auto" && direkte) {
      const inne = samletStandplass(t).length > 0;
      const resten = [...stilling(aktive(t).slice(0, 4))];
      if (M.sisteIMal(S.r, t, { klasse: S.klasse, maks: 1 }).some((x) => t - x.kl < 5 * 60_000)) resten.push({ type: "mal" });
      if (starter.length && starter[0].kl - t < 10 * 60_000) resten.push({ type: "start" });
      // Skjer det noe på standplass, vises den annenhver gang
      for (const x of resten) { if (inne) ut.push({ type: "standplass" }); ut.push(x); }
      if (!ut.length && inne) ut.push({ type: "standplass" });
      if (ut.length) return ut;
    }
    if (vis === "stilling" && aktive(t).length) { const x = stilling(aktive(t)); if (x.length) return x; }
    // Ingenting skjer akkurat nå: startliste før rennet, resultater etterpå
    const alle = stilling(S.klasse ? [S.klasse] : S.r.klasser.map((k) => k.id));
    if (alle.length) return alle;
    return [{ type: "start" }];
  }
  const TEGN = {
    standplass(t) {
      const b = samletStandplass(t).slice(0, 12);
      const kol = b.length <= 1 ? 1 : b.length <= 4 ? 2 : b.length <= 9 ? 3 : 4;
      return ["På standplass", b.length ? `<div class="baner k${kol}">${b.map(baneHtml).join("")}</div>` : tom("Ingen på standplass akkurat nå.")];
    },
    stilling(t, { k, side: n }) {
      const kl = S.r.K.get(k);
      const alle = stillingRader(k, t);
      const rader = side(alle, n);
      const ferdig = alle.length && alle.every((x) => x.mal || x.l.status);
      let forrige = null;
      return [`${esc(kl.navn)}${ferdig && !Number.isFinite(t) ? ", resultater" : ""}`, tabell(rader.map((x) => {
        const bom = bomRad(x.bom.filter((b) => b !== null));
        if (!kl.rangert) return rad(x.l, x.l.nr ?? "", bom, x.mal ? "I mål" : "");
        const under = x.stasjon.id !== forrige && !x.mal ? esc(x.stasjon.navn) : "";
        forrige = x.stasjon.id;
        return rad(x.l, x.plass ?? "–", bom, x.plass ? M.tid(x.tid) : esc(STATUS[x.l.status] ?? x.l.status), [under, x.diff ? `+${M.tid(x.diff)}` : ""].filter(Boolean).join(" "));
      }), kl.rangert ? "Plass" : "Nr", "Løper", "Skyting", kl.rangert ? "Tid" : "")];
    },
    mal(t) {
      const x = M.sisteIMal(S.r, t, { klasse: S.klasse, maks: antallRader() });
      return ["Siste i mål", x.length ? tabell(x.map((y) => rad(y.l, y.plass ?? "", `${y.bom.join("+")}<small>${esc(klasseNavn(y.l))}</small>`, y.tid ? M.tid(y.tid) : "I mål", y.diff ? `+${M.tid(y.diff)}` : "")), "Plass", "Løper", "Skyting", "Tid") : tom("Ingen er i mål ennå.")];
    },
    start(t) {
      const ko = Number.isFinite(t) ? grupper(M.startoversikt(S.r, t, S.klasse).filter((x) => x.tilstand === "skal")) : [];
      if (!ko.length) return ["Start", tom(!S.r.lopere.length ? "Startlisten kommer." : S.r.lopere.some(M.starttid) ? "Alle har startet." : `Starttidene er ikke klare ennå. Rennet går ${S.r.dato.split("-").reverse().join(".")}.`)];
      const om = ko[0][0] - t;
      const rader = [];
      for (const [kl, xs] of ko) {
        if (rader.length >= antallRader()) break;
        if (xs.length > 4) rader.push(`<tr><td class="p">${M.klokke(kl, false)}</td><td class="n"><b>${esc([...new Set(xs.map((x) => klasseNavn(x.l)))].join(", "))}</b><small>Fellesstart, ${xs.length} løpere</small></td><td class="s"></td><td class="h"></td></tr>`);
        else for (const x of xs) rader.push(rad(x.l, x.l.nr ?? "", `<small>${esc(klasseNavn(x.l))}</small>`, M.klokke(kl)));
      }
      return [om < 3_600_000 ? `Neste start om <span class="tall">${M.tid(Math.ceil(om / 1000) * 1000, false)}</span>` : `Første start kl. ${M.klokke(ko[0][0], false)}`, tabell(rader.slice(0, antallRader()), "Nr", "Løper", "Klasse", "Starttid")];
    },
  };
  function tegnSkjerm() {
    if (!S.skjerm || !document.getElementById("scene")) return;
    const t = S.modus === "reprise" && S.t >= S.slutt ? Infinity : S.modus === "ferdig" ? Infinity : S.modus === "reprise" ? S.t : Date.now() + S.forskyv;
    const k = S.skjerm;
    if (performance.now() >= k.bytt || !k.scene) {
      const alle = scener(t);
      k.nr = (k.nr + 1) % alle.length;
      k.scene = alle[k.nr];
      k.bytt = performance.now() + BYTT;
    }
    const [navn, html] = TEGN[k.scene.type](t, k.scene);
    sett("scene-navn", navn);
    sett("scene", html);
  }

  return { tegnAvvik, tegnPremier, lederRamme, tegnLeder, startRamme, tegnStart, tegnSkjermer, apneSkjerm, tegnSkjermramme, tegnSkjerm };
}
