// Beregninger på rennmodellen. Rene funksjoner uten nettleser, brukt av appen og testene.
// Alt regnes "slik det så ut klokka t", så live og reprise går gjennom nøyaktig samme kode.

export const SKUDD = 5;
const MAKS_PA_STANDPLASS = 6 * 60_000;

export const serier = (s) => (s ? String(s).split("+").map((x) => Number(x)).filter(Number.isFinite) : []);
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };

// Rennet med oppslag: løpere, stasjoner, serier og passeringer per løper
export function klargjor(m) {
  const r = { ...m, L: new Map(), S: new Map(), K: new Map(m.klasser.map((k) => [k.id, k])), E: new Map(), P: new Map(), alle: [] };
  for (const l of m.lopere) r.L.set(l.ed, l);
  for (const s of m.stasjoner) r.S.set(s.id, s);
  for (const e of m.etapper) {
    const st = m.stasjoner.filter((s) => s.etappe === e.id).sort((a, b) => a.rekke - b.rekke);
    r.E.set(e.id, { ...e, stasjoner: st, serier: finnSerier(st) });
  }
  leggTil(r, m.pass);
  return r;
}

export function leggTil(r, pass) {
  const nye = [];
  for (const p of pass) {
    if (!r.L.has(p[0]) || !r.S.has(p[1])) continue;
    let rad = r.P.get(p[0]);
    if (!rad) r.P.set(p[0], (rad = []));
    const i = rad.findIndex((q) => q[1] === p[1]);
    if (i >= 0) rad.splice(i, 1); else nye.push(p);
    rad.push(p);
    rad.sort((a, b) => a[2] - b[2] || r.S.get(a[1]).rekke - r.S.get(b[1]).rekke);
  }
  r.alle = [...r.P.values()].flat().sort((a, b) => a[2] - b[2]);
  r.median = new Map();
  return nye;
}

// Nye eller endrede løpere (DNS, DNF, DSQ, starttid, klasse). Returnerer false hvis en klasse eller etappe er ukjent.
export function oppdaterLopere(r, lopere) {
  let kjent = true;
  for (const l of lopere) {
    if (!r.K.has(l.klasse) || !r.E.has(l.etappe)) { kjent = false; continue; }
    const f = r.L.get(l.ed);
    if (f) { delete f.statusKl; delete f.lag; Object.assign(f, l); } else { r.L.set(l.ed, l); r.lopere.push(l); }
  }
  r.median = new Map();
  return kjent;
}

// Stasjonene som hører til hver skyteserie: inn på standplass, skiva, ut igjen.
// En ny serie begynner ved første inn- eller skytestasjon etter at forrige serie er forlatt.
export function finnSerier(stasjoner) {
  const ut = [];
  let s = null;
  let forrige = null;
  const ny = (o = {}) => { ut.push(o); return o; };
  for (const st of stasjoner) {
    if (st.type === "inn") {
      if (!s || s.skyting || s.resultat || s.ut) s = ny();
      s.inn = st.id; // ligger det flere inn-stasjoner etter hverandre, gjelder den nærmest skivene
    } else if (st.type === "skyting") {
      if (!s || s.skyting || s.resultat || s.ut) s = ny();
      s.skyting = st.id;
    } else if (st.type === "resultat") {
      // Målepunkt der bommene kommer, men som ikke er en skive. Uten egen inn-stasjon er forrige målepunkt inngangen.
      if (!s || s.resultat) s = ny();
      s.resultat = st.id;
      s.inn ??= forrige?.id;
    } else if (st.type === "ut") {
      if (s && !s.ut) s.ut = st.id;
    } else {
      forrige = st;
      if (s && (s.skyting || s.ut || s.resultat)) s = null;
    }
  }
  // Startstreken ligger noen ganger ved inngangen til standplass; da er det ingen skyting mellom inn og ut
  const ekte = ut.filter((x) => x.skyting || x.resultat);
  return ekte.length ? ekte : ut;
}

export const passert = (r, ed, t = Infinity) => (r.P.get(ed) ?? []).filter((p) => p[2] <= t);

// Bom per serie slik det var kjent klokka t. Noen renn har en kunstig skytepassering 15 sekunder etter inngang,
// så resultatet av en serie holdes tilbake til løperen er registrert ut (når rennet har ut-stasjon og han faktisk kom dit).
export function skyting(r, ed, t = Infinity) {
  const e = r.E.get(r.L.get(ed).etappe);
  const alle = r.P.get(ed) ?? [];
  const kjent = alle.filter((p) => p[2] <= t);
  const ut = [];
  for (const [i, serie] of e.serier.entries()) {
    const med = (id) => id && alle.find((p) => p[1] === id);
    const inn = med(serie.inn) ?? null;
    const forlot = med(serie.ut) ?? med(serie.resultat) ?? null;
    const gitt = kjent.find((p) => serier(p[5]).length > i);
    const synlig = gitt && (!forlot || forlot[2] <= t);
    ut.push({
      nr: i + 1,
      inn: inn && inn[2] <= t ? inn[2] : null,
      ut: forlot && forlot[2] <= t ? forlot[2] : null,
      bom: synlig ? serier(gitt[5])[i] : null,
      varighet: inn && forlot && forlot[2] <= t && forlot[2] > inn[2] ? forlot[2] - inn[2] : null,
    });
  }
  return ut;
}

// Rekkefølgen i klassen ved en stasjon klokka t. EQ rangerer på eksakt tid, så bare helt lik tid gir delt plass.
export function rangering(r, klasse, stasjon, t = Infinity) {
  const rader = [];
  for (const l of r.lopere) {
    if (l.klasse !== klasse || l.status === "DSQ" || l.status === "DNS") continue;
    const p = (r.P.get(l.ed) ?? []).find((q) => q[1] === stasjon);
    if (p && p[2] <= t) rader.push({ l, tid: p[3], rang: p[6] ?? p[3], kl: p[2], skyting: p[5] });
  }
  rader.sort((a, b) => a.rang - b.rang);
  rader.forEach((x, i) => {
    x.plass = i && rader[i - 1].rang === x.rang ? rader[i - 1].plass : i + 1;
    x.diff = x.tid - rader[0].tid;
  });
  return rader;
}

// Stillingen i en klasse: lengst kommet først, deretter tid ved siste felles målepunkt
// bareVis utelater stasjoner arrangøren ikke har gjort offentlige (for publikumsskjermer).
export function stilling(r, klasse, t = Infinity, { bareVis = false } = {}) {
  const rader = [];
  const lagret = new Map();
  for (const l of r.lopere.filter((x) => x.klasse === klasse)) {
    const ps = passert(r, l.ed, t).filter((p) => { const s = r.S.get(p[1]); return s.type !== "skyting" && (!bareVis || s.vis || s.type === "mal"); });
    const siste = ps.at(-1);
    if (!siste) { rader.push({ l, venter: true, rekke: -1, tid: l.start ?? Infinity }); continue; }
    const s = r.S.get(siste[1]);
    if (!lagret.has(s.id)) lagret.set(s.id, rangering(r, klasse, s.id, t));
    const her = lagret.get(s.id).find((x) => x.l === l);
    rader.push({ l, stasjon: s, mal: s.type === "mal", rekke: s.rekke, tid: siste[3], kl: siste[2], plass: her?.plass ?? null, diff: her?.diff ?? null, bom: skyting(r, l.ed, t).map((x) => x.bom) });
  }
  // Løpere som er diskvalifisert eller har brutt, havner nederst
  const ute = (x) => (x.l.status && x.l.status !== "LAP" && !x.mal ? 1 : 0) + (x.l.status === "DSQ" ? 1 : 0);
  return rader.sort((a, b) => ute(a) - ute(b) || b.rekke - a.rekke || a.tid - b.tid);
}

// Hvem står på standplass klokka t, ut fra passeringene inn og ut
export function paStandplass(r, t, klasse = null) {
  const inne = [];
  const nyss = [];
  for (const l of r.lopere) {
    if (klasse && l.klasse !== klasse) continue;
    const ps = passert(r, l.ed, t);
    if (!ps.length || t - ps.at(-1)[2] > MAKS_PA_STANDPLASS) continue;
    const siste = ps.at(-1);
    const serie = skyting(r, l.ed, t);
    for (const s of serie) {
      if (!s.inn) continue;
      const def = r.E.get(l.etappe).serier[s.nr - 1];
      const rad = { l, serie: s.nr, inn: s.inn, bom: s.bom, tidligere: serie.slice(0, s.nr - 1).map((x) => x.bom), varighet: s.varighet };
      if (!s.ut && [def.inn, def.skyting].includes(siste[1]) && t - s.inn <= MAKS_PA_STANDPLASS) {
        if (def.ut || def.resultat || t - s.inn < 60_000) inne.push(rad);
      } else if (s.ut && s.bom !== null && t - s.ut < 20_000) nyss.push(rad);
    }
  }
  return [...inne.sort((a, b) => a.inn - b.inn), ...nyss.sort((a, b) => b.inn - a.inn)];
}

// Starttid med klokkeslett. EQ bruker midnatt når tiden ikke er satt.
export const starttid = (l) => (l.start && l.start % 86_400_000 ? l.start : null);

// Typisk tid mellom to stasjoner (fra = null er starten): median i klassen, ellers i hele etappen. Bruker bare det som er kjent klokka t.
function typisk(r, l, fra, til, t) {
  const mal = (lik) => {
    const d = [];
    for (const x of r.lopere) {
      if (!lik(x)) continue;
      const ps = r.P.get(x.ed) ?? [];
      const a = fra === null ? starttid(x) : ps.find((p) => p[1] === fra)?.[2];
      const b = ps.find((p) => p[1] === til)?.[2];
      if (a != null && b != null && b <= t && b > a) d.push(b - a);
    }
    return d;
  };
  const nokkel = `${l.klasse}-${fra}-${til}`;
  const f = r.median.get(nokkel);
  if (f && t >= f.t && t - f.t < 15_000) return f.verdi;
  let d = mal((x) => x.klasse === l.klasse);
  if (d.length < 2) d = mal((x) => x.etappe === l.etappe);
  const verdi = d.length >= 2 ? median(d) : null;
  r.median.set(nokkel, { t, verdi });
  return verdi;
}

// Hvem ventes inn til standplass eller mål de neste minuttene, med anslått plass. Før første målepunkt regnes det fra starten.
export function ventesInn(r, t, { klasse = null, framMs = 4 * 60_000 } = {}) {
  const ut = [];
  for (const l of r.lopere) {
    if ((klasse && l.klasse !== klasse) || l.status === "DSQ" || l.status === "DNS" || (l.status === "DNF" && l.statusKl <= t)) continue;
    const ps = passert(r, l.ed, t);
    const fra = starttid(l);
    const siste = ps.at(-1) ?? (fra && fra <= t + framMs ? [l.ed, null, fra, 0] : null);
    if (!siste || t - siste[2] > 30 * 60_000) continue;
    const e = r.E.get(l.etappe);
    const her = siste[1] === null ? { id: null, type: "start", rekke: -Infinity } : r.S.get(siste[1]);
    if (her.type === "mal") continue;
    const inn = new Set(e.serier.map((s) => s.inn));
    const neste = e.stasjoner.find((s) => s.rekke > her.rekke && s.type !== "start" && (s.type === "mal" || inn.has(s.id)));
    if (!neste || inn.has(her.id)) continue;
    const bruk = typisk(r, l, her.id, neste.id, t);
    if (!bruk) continue;
    const kl = siste[2] + bruk;
    if (kl - t > framMs || t - kl > 60_000) continue;
    const tid = siste[3] + bruk;
    const foran = r.K.get(l.klasse)?.rangert ? rangering(r, l.klasse, neste.id, t).filter((x) => x.tid < tid).length : null;
    ut.push({ l, tid, neste, mal: neste.type === "mal", serie: e.serier.findIndex((s) => s.inn === neste.id) + 1, kl, plass: foran === null ? null : foran + 1, bom: skyting(r, l.ed, t).map((x) => x.bom).filter((x) => x !== null) });
  }
  // Ved fellesstart kommer andre ventede løpere inn først, og de skal også telle med i anslaget
  for (const x of ut) x.foran = x.plass === null ? 0 : ut.filter((y) => y !== x && y.l.klasse === x.l.klasse && y.neste === x.neste && y.kl < x.kl && y.tid < x.tid).length;
  for (const x of ut) if (x.plass !== null) x.plass += x.foran;
  return ut.sort((a, b) => a.kl - b.kl);
}

// ---------- Arrangement: start og standplass ----------

const MANGLER_ETTER = 2 * 60_000;
// Alle med starttid, sortert, med tilstand klokka t: "skal", "gatt" (ingen passering ennå), "mangler" (burde vært passert), "ute", "mal" eller "dns"
export function startoversikt(r, t, klasse = null) {
  const ut = [];
  for (const l of r.lopere) {
    const kl = starttid(l);
    if ((klasse && l.klasse !== klasse) || (!kl && l.status !== "DNS")) continue;
    const ps = passert(r, l.ed, t);
    let tilstand;
    if (ps.length) tilstand = r.S.get(ps.at(-1)[1]).type === "mal" ? "mal" : "ute";
    else if (l.status === "DNS") tilstand = "dns";
    else if (kl > t) tilstand = "skal";
    else {
      const forste = r.E.get(l.etappe).stasjoner.find((s) => s.type !== "start" && r.alle.some((p) => p[1] === s.id && p[2] <= t));
      const bruk = forste ? typisk(r, l, null, forste.id, t) : null;
      tilstand = l.status || (bruk && t - kl > bruk * 1.3 + MANGLER_ETTER) ? "mangler" : "gatt";
    }
    ut.push({ l, kl, tilstand });
  }
  return ut.sort((a, b) => (a.kl ?? 0) - (b.kl ?? 0) || (a.l.nr ?? 1e9) - (b.l.nr ?? 1e9));
}

// Hvor mye skyting som gjenstår i hver klasse, så standplass vet når en klasse er ferdig
export function igjenPaStandplass(r, t) {
  const ut = [];
  for (const k of r.klasser) {
    const x = { k, lopere: 0, serier: 0, totalt: 0 };
    for (const l of r.lopere) {
      if (l.klasse !== k.id || l.status === "DNS" || l.status === "DSQ" || (l.status === "DNF" && !(l.statusKl > t))) continue;
      const e = r.E.get(l.etappe);
      const naadd = passert(r, l.ed, t).reduce((a, p) => Math.max(a, r.S.get(p[1]).rekke), -Infinity);
      const igjen = e.serier.filter((s) => r.S.get(s.ut ?? s.resultat ?? s.skyting ?? s.inn).rekke > naadd).length;
      x.totalt += e.serier.length;
      x.serier += igjen;
      if (igjen) x.lopere++;
    }
    if (x.totalt) ut.push(x);
  }
  return ut;
}

// De siste ferdige skytingene, nyeste først
export function sisteSkytinger(r, t, { klasse = null, maks = 12 } = {}) {
  const ut = [];
  const sett = new Set();
  for (let i = r.alle.length - 1; i >= 0 && ut.length < maks; i--) {
    const p = r.alle[i];
    if (p[2] > t || sett.has(p[0])) continue;
    const l = r.L.get(p[0]);
    if (klasse && l.klasse !== klasse) continue;
    sett.add(p[0]);
    for (const s of skyting(r, p[0], t)) if (s.bom !== null) ut.push({ l, serie: s.nr, bom: s.bom, kl: s.ut ?? p[2], varighet: s.varighet });
  }
  return ut.sort((a, b) => b.kl - a.kl).slice(0, maks);
}

// Typisk tid inne på standplass i rennet så langt
export function typiskInne(r, t) {
  const d = [];
  for (const l of r.lopere) for (const s of skyting(r, l.ed, t)) if (s.varighet && s.varighet < MAKS_PA_STANDPLASS) d.push(s.varighet);
  return d.length >= 5 ? median(d) : null;
}

// Hvor stor del av klassen som er i mål, av dem som har startet eller skal starte
export function andelIMal(r, klasse, t) {
  const med = r.lopere.filter((l) => l.klasse === klasse && !["DNS", "DNF", "DSQ"].includes(l.status));
  return med.length ? med.filter((l) => (r.P.get(l.ed) ?? []).some((p) => p[2] <= t && r.S.get(p[1]).type === "mal")).length / med.length : 0;
}

export function sisteIMal(r, t, { klasse = null, maks = 10 } = {}) {
  const ut = [];
  for (let i = r.alle.length - 1; i >= 0 && ut.length < maks; i--) {
    const p = r.alle[i];
    const l = r.L.get(p[0]);
    if (p[2] > t || r.S.get(p[1]).type !== "mal" || (klasse && l.klasse !== klasse) || l.status === "DSQ") continue;
    const k = r.K.get(l.klasse);
    const x = k?.rangert ? rangering(r, l.klasse, p[1], t).find((y) => y.l === l) : null;
    ut.push({ l, kl: p[2], tid: x ? p[3] : null, plass: x?.plass ?? null, diff: x?.diff ?? null, bom: skyting(r, l.ed, t).map((y) => y.bom).filter((y) => y !== null) });
  }
  return ut;
}

// ---------- Avvik og premier ----------

const TELLER = { mangler: 1, slutt: 2, dns: 3, skyting: 4, passering: 5 };
// Det rennkontoret bør se på. Sammenligner med resten av klassen, så stasjoner som ikke er i bruk, ikke gir varsel.
export function avvik(r, t, klasse = null) {
  const ut = [];
  const slutt = !Number.isFinite(t);
  const si = (type, l, kl, tekst) => ut.push({ type, l, kl, tekst });
  const grupper = new Map();
  for (const l of r.lopere) {
    if (klasse && l.klasse !== klasse) continue;
    const n = `${l.klasse}-${l.etappe}`;
    grupper.set(n, [...(grupper.get(n) ?? []), l]);
  }
  for (const x of startoversikt(r, slutt ? Number.MAX_SAFE_INTEGER : t, klasse)) if (x.tilstand === "mangler" && !x.l.status) si("mangler", x.l, x.kl, "Har starttid, men ingen passering. Kan være en DNS som ikke er meldt");
  for (const ls of grupper.values()) {
    const e = r.E.get(ls[0].etappe);
    if (!e) continue;
    const mal = e.stasjoner.find((s) => s.type === "mal");
    const rader = ls.map((l) => {
      const ps = passert(r, l.ed, t);
      return { l, ps, har: new Set(ps.map((p) => p[1])), langst: ps.reduce((a, p) => Math.max(a, r.S.get(p[1]).rekke), -Infinity) };
    }).filter((x) => x.ps.length);
    // En stasjon er i bruk når minst fire av fem som er kommet forbi, er registrert der
    const iBruk = e.stasjoner.filter((s) => {
      if (["start", "skyting", "resultat", "mal"].includes(s.type) || /^(etter|for|før)? ?start$/i.test(s.navn)) return false;
      const forbi = rader.filter((x) => x.langst > s.rekke);
      return forbi.length >= 5 && forbi.filter((x) => x.har.has(s.id)).length >= forbi.length * 0.8;
    });
    const skutt = rader.map((x) => ({ x, sk: skyting(r, x.l.ed, t) }));
    const skyteBruk = e.serier.map((s, i) => {
      const ferdige = skutt.filter(({ x }) => x.langst > r.S.get(s.ut ?? s.resultat ?? s.skyting ?? s.inn).rekke);
      return ferdige.length >= 5 && ferdige.filter(({ sk }) => sk[i].bom !== null).length >= ferdige.length * 0.8;
    });
    for (const { x, sk } of skutt) {
      const { l, ps, har, langst } = x;
      const siste = ps.at(-1);
      if (l.status === "DNS") { si("dns", l, siste[2], "Meldt som ikke startet, men er registrert i løypa"); continue; }
      if (["DSQ", "DNF"].includes(l.status)) continue;
      const mangler = iBruk.filter((s) => s.rekke < langst && !har.has(s.id));
      if (mangler.length) si("passering", l, siste[2], `Mangler ${mangler.map((s) => s.navn).join(", ")}`);
      const skyt = e.serier.map((s, i) => (skyteBruk[i] && langst > r.S.get(s.ut ?? s.resultat ?? s.skyting ?? s.inn).rekke && sk[i].bom === null ? i + 1 : 0)).filter(Boolean);
      if (skyt.length) si("skyting", l, siste[2], `Mangler resultat fra skyting ${skyt.join(" og ")}`);
      if (mal && !har.has(mal.id) && !l.status) {
        const neste = [...iBruk, mal].filter((s) => s.rekke > langst).sort((a, b) => a.rekke - b.rekke)[0];
        const bruk = typisk(r, l, siste[1], neste.id, t);
        if (slutt || (bruk && t - siste[2] > bruk * 1.5 + 3 * 60_000)) si("slutt", l, siste[2], `Uten sluttresultat. Sist sett ved ${r.S.get(siste[1]).navn}`);
      }
    }
  }
  return ut.sort((a, b) => TELLER[a.type] - TELLER[b.type] || (b.kl ?? 0) - (a.kl ?? 0));
}

// Klassene med de tre beste, og om alle er ferdige slik at premiene kan deles ut
export function premier(r, t = Infinity) {
  const ut = [];
  for (const k of r.klasser) for (const e of r.E.values()) {
    const ls = r.lopere.filter((l) => l.klasse === k.id && l.etappe === e.id && l.status !== "DNS");
    const mal = e.stasjoner.find((s) => s.type === "mal");
    if (!ls.length || !mal) continue;
    const inne = ls.map((l) => (r.P.get(l.ed) ?? []).find((p) => p[1] === mal.id)).filter((p) => p && p[2] <= t);
    const ferdig = new Set(inne.map((p) => p[0]));
    const igjen = ls.filter((l) => !ferdig.has(l.ed) && !l.status);
    ut.push({
      nokkel: `${k.id}-${e.id}`, k, etappe: e, iMal: inne.length, igjen, klar: inne.length > 0 && !igjen.length,
      sist: inne.reduce((a, p) => Math.max(a, p[2]), 0) || null, topp: k.rangert ? rangering(r, k.id, mal.id, t).filter((x) => x.plass <= 3) : [],
    });
  }
  return ut.sort((a, b) => b.klar - a.klar || (a.klar ? a.sist - b.sist : a.igjen.length - b.igjen.length));
}

// Søk på startnummer, navn, klubb og klasse. Alle ordene må passe; likt startnummer kommer først.
export function finnLoper(r, sok, maks = 30) {
  const ord = sok.toLowerCase().split(/\s+/).filter(Boolean);
  if (!ord.length) return [];
  const verdi = (l) => (String(l.nr ?? "") === ord[0] ? 0 : l.navn.toLowerCase().startsWith(ord[0]) ? 1 : l.navn.toLowerCase().includes(ord[0]) ? 2 : 3);
  return r.lopere.filter((l) => {
    const tekst = `${l.navn} ${l.klubb} ${r.K.get(l.klasse)?.navn ?? ""} ${(l.lag ?? []).join(" ")}`.toLowerCase();
    return ord.every((o) => (/^\d+$/.test(o) ? String(l.nr ?? "") === o : tekst.includes(o)));
  }).sort((a, b) => verdi(a) - verdi(b) || (a.nr ?? 1e9) - (b.nr ?? 1e9)).slice(0, maks);
}

// ---------- Tekst ----------

export function tid(ms, tideler = true) {
  if (ms == null || !Number.isFinite(ms)) return "";
  const d = Math.floor(ms / 100 + 1e-6);
  const s = Math.floor(d / 10);
  const t = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return (t ? `${t}:${String(mm).padStart(2, "0")}` : mm) + `:${ss}` + (tideler ? `,${d % 10}` : "");
}
export const klokke = (ms, sek = true) => (ms == null ? "" : new Date(ms).toISOString().slice(11, sek ? 19 : 16));
const tall = ["null", "én", "to", "tre", "fire", "fem"];
export const bomTekst = (n) => (n === 0 ? "full pott" : `${tall[n] ?? n} bom`);
const ordinal = (n) => ["", "første", "andre", "tredje", "fjerde"][n] ?? `${n}.`;
const sekunder = (ms) => (ms < 60_000 ? `${tid(ms).slice(2).replace(/^0(?=\d)/, "")} sekunder` : tid(ms));

// Én setning speakeren kan si om en passering, med vekt for hvor viktig den er. null når det ikke er noe å si.
export function utsagn(r, p, { klubb = "" } = {}) {
  const l = r.L.get(p[0]);
  const s = r.S.get(p[1]);
  const k = r.K.get(l.klasse);
  const e = r.E.get(l.etappe);
  if (!k || l.status === "DSQ") return null;
  const t = p[2];
  const egen = Boolean(klubb) && l.klubb.toLowerCase().includes(klubb.toLowerCase());
  const har = (id) => id && (r.P.get(l.ed) ?? []).some((q) => q[1] === id);
  const nr = e.serier.findIndex((x) => [x.ut, x.resultat, x.skyting].find(har) === s.id);
  const ferdig = s.type === "mal";
  if (nr < 0 && !ferdig && !s.vis) return null;
  const skudd = skyting(r, l.ed, t);
  const kjent = skudd.map((x) => x.bom).filter((x) => x !== null);
  const rang = k.rangert ? rangering(r, l.klasse, s.id, t) : [];
  const her = rang.find((x) => x.l === l);
  const plass = her?.plass ?? null;
  const best = rang.find((x) => x.l !== l);
  let vekt = (egen ? 3 : 0) + (plass === 1 ? 3 : plass && plass <= 3 ? 2 : 0);
  let tekst = "";
  let merke = "";
  if (ferdig) {
    merke = "Mål";
    vekt += 1;
    if (!k.rangert) tekst = "er i mål";
    else if (plass === 1 && rang.length > 1) tekst = `går i mål til ny ledelse, ${sekunder(best.tid - her.tid)} foran ${best.l.navn}`;
    else if (plass === 1) tekst = `er første i mål i klassen, på ${tid(her.tid)}`;
    else tekst = `er i mål som foreløpig nummer ${plass}, ${sekunder(her.diff)} bak ${rang[0].l.navn}`;
    if (!e.stafett && kjent.length && kjent.length === e.serier.length && sum(kjent) === 0) { tekst += `, med ${kjent.length * SKUDD} av ${kjent.length * SKUDD} treff`; vekt += 2; }
    else if (!e.stafett && kjent.length && k.rangert) tekst += `, ${bomTekst(sum(kjent)).replace("full pott", "uten bom")} totalt`;
  } else if (nr >= 0) {
    const bom = skudd[nr].bom;
    if (bom === null) return null;
    merke = `Skyting ${nr + 1}`;
    // Bom nevnes ikke for de yngste, som ikke rangeres
    if (!k.rangert && bom > 0) tekst = `er ferdig på ${ordinal(nr + 1)} skyting`;
    else if (e.stafett) tekst = `er ferdig på ${ordinal(nr + 1)} skyting${bom ? `, EQ viser ${bom}` : " uten bom"}`;
    else {
      tekst = bom === 0 ? `skyter fullt hus på ${ordinal(nr + 1)} skyting` : `får ${bomTekst(bom)} på ${ordinal(nr + 1)} skyting`;
      if (bom === 0) vekt += 1;
      if (nr > 0 && kjent.length === nr + 1 && sum(kjent) === 0) { tekst += ` og har ${(nr + 1) * SKUDD} av ${(nr + 1) * SKUDD}`; vekt += 1; }
    }
    if (plass === 1 && rang.length > 1) tekst += `. Ut i ledelsen, ${sekunder(best.tid - her.tid)} foran ${best.l.navn}`;
    else if (plass > 1) tekst += `. Ut som nummer ${plass}, ${sekunder(her.diff)} bak ${rang[0].l.navn}`;
  } else {
    if (["inn", "ut", "skyting", "resultat"].includes(s.type)) return null;
    if (!plass || (plass > 3 && !egen) || rang.length < 2) return null;
    merke = s.navn;
    vekt -= 1;
    tekst = plass === 1 ? `har beste passering, ${sekunder(best.tid - her.tid)} foran ${best.l.navn}` : `passerer som nummer ${plass}, ${sekunder(her.diff)} bak ${rang[0].l.navn}`;
  }
  return { nokkel: `${p[0]}-${p[1]}`, kl: t, l, klasse: k, merke, tekst, vekt, egen, plass, ferdig, mot: (plass === 1 ? best?.l : rang[0]?.l) ?? null };
}

export function utsagnFor(r, t, { klasse = null, klubb = "", vinduMs = 6 * 60_000, maks = 40 } = {}) {
  const ut = [];
  for (let i = r.alle.length - 1; i >= 0 && ut.length < maks; i--) {
    const p = r.alle[i];
    if (p[2] > t) continue;
    if (p[2] < t - vinduMs) break;
    if (klasse && r.L.get(p[0]).klasse !== klasse) continue;
    const u = utsagn(r, p, { klubb });
    if (u) ut.push(u);
  }
  return ut;
}

export function skytestatistikk(r, klasse, t = Infinity) {
  let skudd = 0, treff = 0, feilfrie = 0;
  for (const l of r.lopere) {
    if (l.klasse !== klasse || r.E.get(l.etappe).stafett) continue;
    const b = skyting(r, l.ed, t).map((x) => x.bom).filter((x) => x !== null);
    skudd += b.length * SKUDD;
    treff += sum(b.map((x) => Math.max(0, SKUDD - x)));
    if (b.length && b.length === r.E.get(l.etappe).serier.length && sum(b) === 0) feilfrie++;
  }
  return { skudd, treff, feilfrie, prosent: skudd ? Math.round((100 * treff) / skudd) : null };
}
