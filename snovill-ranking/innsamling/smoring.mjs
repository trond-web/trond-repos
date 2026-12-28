// Smøretips for glid og feste, ut fra værmeldingen i løpstiden (l.vaer) og snøhistorikken fra NVE/Open-Meteo
// (l.sno.fore). Enkle tommelfingerregler etter fargekodene som alle smøreprodusenter bruker; produkteksemplene
// er fra Swix fordi serien er lett å få tak i. Tipsene er veiledende: test alltid før start.

const FART_KMT = 15;

const minutter = (k) => {
  const [t, m] = String(k).split(":").map(Number);
  return t * 60 + (m || 0);
};

// Temperaturene i løpstiden: alle punkter langs løypa og timene fra start til anslått målgang
export function lopstemperaturer(l) {
  const v = l.vaer;
  if (!v) return null;
  const temp = [];
  for (const p of v.punkter ?? []) if (Number.isFinite(p.temp)) temp.push(p.temp);
  const fra = minutter(v.start ?? "10:00");
  const til = fra + Math.max(60, ((l.km ?? 30) / FART_KMT) * 60);
  for (const t of v.timer ?? []) {
    const m = minutter(t.klokke);
    if (m >= fra && m <= til && Number.isFinite(t.temp)) temp.push(t.temp);
  }
  if (!temp.length) return null;
  const nedbor = [...(v.punkter ?? []), ...(v.timer ?? []).filter((t) => minutter(t.klokke) >= fra && minutter(t.klokke) <= til)];
  const sno = nedbor.some((t) => (t.nedbor ?? 0) > 0.2 && /snow|sleet/.test(t.symbol ?? "") && !/rain/.test(t.symbol ?? ""));
  const regn = nedbor.some((t) => (t.nedbor ?? 0) > 0.2 && /rain|sleet/.test(t.symbol ?? ""));
  return { min: Math.min(...temp), max: Math.max(...temp), snitt: temp.reduce((a, b) => a + b, 0) / temp.length, sno, regn };
}

// Klassisk, fri teknikk eller ukjent, ut fra navnet (Ski Classics og Birken-rennene er klassisk)
export function teknikk(l) {
  const n = `${l.navn ?? ""} ${l.side ?? ""}`;
  if (/(^|[^a-zæøå])(fri|fritt|fristil|freestyle|skate|skating)([^a-zæøå]|$)/i.test(n) || /skøyt|skoyt/i.test(n)) return "fri";
  if (/klassisk|classic|diagonal/i.test(n) || ["pro", "challengers"].includes(l.niva) || /birken|birkebeiner|ski classics/i.test(`${n} ${l.arrangor ?? ""}`)) return "klassisk";
  return null;
}

// Føret: «nysno» (fersk eller finkornet), «frossen» (omdannet snø som har vært mild og frosset på nytt) eller «vat»
export function foretype(t, fore) {
  if (t.regn || t.max > 1 || (fore?.vatRenndag && t.snitt > -2)) return "vat";
  if (t.sno || (fore?.nysno3 ?? 0) >= 3 || fore?.sidenNysno === 0) return "nysno";
  if (fore?.mild) return "frossen";
  return "nysno";
}

const FORETEKST = {
  nysno: "Ny eller finkornet snø",
  frossen: "Gammel, omdannet snø som har vært mild og frosset igjen",
  vat: "Våt snø",
};

function glid(t, type) {
  const T = type === "vat" ? Math.max(t.snitt, 0) : t.snitt;
  const trinn = [
    { maks: -10, farge: "Grønn/turkis (kald, hard)", ex: "Swix PS5" },
    { maks: -4, farge: "Blå", ex: "Swix PS6" },
    { maks: 0, farge: "Fiolett", ex: "Swix PS7" },
    { maks: 4, farge: "Rød", ex: "Swix PS8" },
    { maks: 99, farge: "Gul (varm, våt)", ex: "Swix PS10" },
  ];
  const i = trinn.findIndex((s) => T <= s.maks);
  const hoved = trinn[i];
  const ut = [{ navn: `${hoved.farge} fluorfri glider`, detalj: `f.eks. ${hoved.ex}` }];
  // Stort temperaturspenn: bland med nabofargen
  const kaldest = trinn.findIndex((s) => t.min <= s.maks);
  const varmest = trinn.findIndex((s) => t.max <= s.maks);
  const nabo = kaldest < i ? trinn[kaldest] : varmest > i ? trinn[varmest] : null;
  if (nabo) ut.push({ navn: `Bland ${hoved.farge.split(" ")[0].toLowerCase()} og ${nabo.farge.split(" ")[0].toLowerCase()}`, detalj: `temperaturen går fra ${fmt(t.min)} til ${fmt(t.max)} i løpet av rennet` });
  ut.push({ navn: "Flytende glider", detalj: `for samme temperatur, raskt å legge på${type === "nysno" && T <= -4 ? "; en kald, hard topping hjelper i kald nysnø" : ""}` });
  const struktur = type === "vat" ? "Grov struktur (våt snø)" : type === "frossen" ? "Middels struktur" : T <= -8 ? "Fin struktur (kald snø)" : "Fin til middels struktur";
  return { alternativer: ut, struktur };
}

function feste(t, type, fore) {
  const T = t.snitt;
  // Litt nysnø oppå gammel snø som har frosset: festevoks, men klister i bunn holder lenger
  if (type === "nysno" && fore?.mild && (fore.nysno3 ?? 0) < 5 && T <= -1) {
    const alt = feste(t, type, null);
    alt.splice(1, 1, { navn: `Tynt blått klister i bunn + ${alt[0].navn.toLowerCase()} over`, detalj: "lite nysnø oppå frossen gammel snø: klisteret holder når voksen slites av" });
    return alt;
  }
  const felle = { navn: "Felleski", detalj: "tryggest når føret er vanskelig, men gir litt dårligere glid" };
  if (type === "vat") {
    return [
      { navn: "Universalklister", detalj: "f.eks. Swix K22; tynt lag, varm inn" },
      { navn: T > 2 ? "Rød klister" : "Fiolett klister", detalj: T > 2 ? "for mye vann i snøen" : "hvis snøen er fuktig, men ikke bløt" },
      felle,
    ];
  }
  if (type === "frossen") {
    if (T <= -5) return [{ navn: "Blå klister", detalj: "f.eks. Swix KX30 (isklister); tynt lag" }, { navn: "Blå klister i bunn + blå festevoks over", detalj: "hvis det ligger litt løs snø oppå skaren" }, felle];
    return [{ navn: "Fiolett klister", detalj: "for omdannet snø rundt null" }, { navn: "Universalklister", detalj: "f.eks. Swix K22; tåler at det blir mildere" }, felle];
  }
  // Ny eller finkornet snø: festevoks
  if (T <= -10) return [{ navn: "Grønn festevoks", detalj: "f.eks. Swix V20" }, { navn: "Blå festevoks", detalj: "f.eks. Swix V30; mer feste hvis grønn glipper" }, felle];
  if (T <= -4) return [{ navn: "Blå festevoks", detalj: "f.eks. Swix V30" }, { navn: "Blå extra", detalj: "f.eks. Swix V40; mer feste, litt større fare for ising" }, felle];
  if (T <= -1) return [{ navn: "Blå extra", detalj: "f.eks. Swix V40" }, { navn: "Fiolett festevoks", detalj: "f.eks. Swix V45; mer feste, men kan ise hvis det er kaldere enn ventet" }, felle];
  return [
    { navn: "Fiolett eller rød festevoks", detalj: "f.eks. Swix V50 eller V55; rundt null er føret vanskelig" },
    { navn: "Tynt universalklister i bunn + fiolett voks over", detalj: "holder bedre hvis snøen blir fuktig" },
    { ...felle, detalj: "ofte det beste valget rundt null grader" },
  ];
}

const fmt = (t) => `${t > 0 ? "+" : ""}${Math.round(t)} °C`.replace("-", "−");

// Legger l.smoring = { temp: {min,max}, fore, foretekst, teknikk, glid: { alternativer, struktur }, feste: [...] | null, grunnlag }
export function lagSmoretips(l) {
  const t = lopstemperaturer(l);
  if (!t) return null;
  const fore = l.sno?.fore ?? null;
  const type = foretype(t, fore);
  const tek = teknikk(l);
  const grunnlag = [];
  grunnlag.push(`${fmt(t.min)}${Math.round(t.min) !== Math.round(t.max) ? ` til ${fmt(t.max)}` : ""} i løpstiden`);
  if (t.sno) grunnlag.push("snøvær meldt");
  if (t.regn) grunnlag.push("regn eller sludd meldt");
  if (fore) {
    if (fore.nysno3 >= 1) grunnlag.push(`${String(Math.round(fore.nysno3)).replace(".", ",")} cm nysnø siste tre døgn`);
    else if (fore.sidenNysno != null) grunnlag.push(`${fore.sidenNysno} døgn siden nysnø`);
    if (fore.mild) grunnlag.push("mildvær siste uke");
  }
  return {
    temp: { min: Math.round(t.min), max: Math.round(t.max) },
    fore: type,
    foretekst: FORETEKST[type],
    teknikk: tek,
    glid: glid(t, type),
    feste: tek === "fri" ? null : feste(t, type, fore),
    grunnlag,
  };
}

export function leggTilSmoring(lop) {
  let n = 0;
  for (const l of lop) {
    const s = lagSmoretips(l);
    if (s) {
      l.smoring = s;
      n++;
    }
  }
  return n;
}
