const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/root/.claude/skills/synced/28093650-8176-4e84-b521-e46ce7e7d89e_b1bbfc5b-8b28-4bf5-85e4-1922cae3ab36/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "Lekestue-Gran-kommune.pptx";
const URL = "lekestue-gran-production.up.railway.app";

const THEME = {
  name: "Lekestue Gran",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F2A37", lt1: "FFFFFF", dk2: "11585B", lt2: "EEF6F5",
    accent1: "11585B", accent2: "EF5B3C", accent3: "FFC93C", accent4: "8FD6BF",
    accent5: "1D7D80", accent6: "C2361B", hlink: "1D7D80", folHlink: "11585B",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "Lekestue Gran kommune";
pres.author = "Gran kommune – IKT";
pres.company = "Gran kommune";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5, M = 0.6;

/* ---------- Ikoner ---------- */
async function ikon(navn, farge) {
  const svg = RDS.renderToStaticMarkup(React.createElement(fa[navn], { color: "#" + farge, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}
async function ikonSirkel(slide, navn, x, y, d, fyll, ikonFarge, id) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fyll }, line: { type: "none" }, objectName: id + "-sirkel" });
  const p = d * 0.25;
  slide.addImage({ data: await ikon(navn, ikonFarge), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: id, objectName: id + "-ikon" });
}
async function sno(slide, punkter) {
  const bilde = await ikon("FaSnowflake", "7FB4C9");
  punkter.forEach(([x, y, d], i) => slide.addImage({ data: bilde, x, y, w: d, h: d, transparency: 40, altText: "snøfnugg", objectName: `sno-${i + 1}` }));
}
const skygge = () => ({ type: "outer", blur: 8, offset: 2, angle: 90, color: "1F2A37", opacity: 0.12 });

/* ---------- Layouter ---------- */
pres.defineSlideMaster({
  title: "Tittel mørk",
  background: { color: C.accent1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.2, w: 9.2, h: 1.6, fontFace: THEME.headFontFace, fontSize: 54, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.95, w: 9.2, h: 1.4, fontSize: 24, color: C.accent4, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "Innhold",
  background: { color: C.background1 },
  margin: [0.5, M, 0.6, M],
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: M, y: 0.35, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent2, charSpacing: 1, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.7, w: W - 2 * M, h: 0.9, fontFace: THEME.headFontFace, fontSize: 36, bold: true, color: C.accent1, valign: "top", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Lekestue Gran kommune", options: { x: M, y: H - 0.45, w: 5, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
  ],
  slideNumber: { x: W - M - 0.6, y: H - 0.45, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});
pres.defineSlideMaster({
  title: "Quiz",
  background: { color: C.background2 },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: M, y: 0.35, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent2, charSpacing: 1, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.8, w: W - 2 * M, h: 1.5, fontFace: THEME.headFontFace, fontSize: 34, bold: true, color: C.accent1, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: W - M - 0.6, y: H - 0.45, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});

function innhold(seksjon, kicker, tittel) {
  const s = pres.addSlide({ masterName: "Innhold", sectionTitle: seksjon });
  s.addText(kicker.toUpperCase(), { placeholder: "kicker" });
  s.addText(tittel, { placeholder: "title" });
  return s;
}
function kort(s, x, y, w, h, fyll, id) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fyll }, line: { type: "none" }, shadow: skygge(), objectName: id });
}
function tekst(s, t, o) { s.addText(t, Object.assign({ isTextBox: true, margin: 0, valign: "top", color: C.text1, fontSize: 16 }, o)); }

/* ---------- Pilflyt ---------- */
function flyt(s, steg, x, y, w, h, fyll, farge, id, fs = 15) {
  const gap = 0.08, bw = (w - gap * (steg.length - 1)) / steg.length;
  steg.forEach((t, i) => {
    s.addText(t, {
      shape: i === 0 ? pres.shapes.PENTAGON : pres.shapes.CHEVRON, x: x + i * (bw + gap), y, w: bw, h,
      fill: { color: fyll[i % fyll.length] }, line: { type: "none" }, color: farge[i % farge.length], fontSize: fs, bold: true,
      align: "center", valign: "middle", margin: [0, 0.25, 0, 0.3], objectName: `${id}-${i + 1}`,
    });
  });
}

(async () => {
  /* ============ 1. Tittel ============ */
  pres.addSection({ title: "Velkommen" });
  let s = pres.addSlide({ masterName: "Tittel mørk", sectionTitle: "Velkommen" });
  s.addText("Lekestue Gran kommune", { placeholder: "title" });
  s.addText("Tilgangsstyring for systemansvarlige – på 20 minutter", { placeholder: "body" });
  await ikonSirkel(s, "FaKey", 10.15, 2.35, 2.5, HEX.accent3, HEX.accent1, "nokkel");
  s.addText("JULEUTGAVE", { shape: pres.shapes.ROUNDED_RECTANGLE, x: M, y: 1.55, w: 2.2, h: 0.45, rectRadius: 0.1, fill: { color: "D62828" }, line: { type: "none" }, color: "FFFFFF", fontSize: 14, bold: true, charSpacing: 2, align: "center", valign: "middle", margin: 0, objectName: "juleutgave" });
  await sno(s, [[9.3, 0.5, 0.45], [11.9, 0.9, 0.6], [12.4, 5.3, 0.4], [9.7, 5.6, 0.55], [7.6, 0.7, 0.35], [11.2, 6.4, 0.3], [5.9, 6.0, 0.3]]);
  tekst(s, "Målet: at du går herfra og lager en rutine for tilgangsstyring for systemet ditt", { x: M, y: 6.35, w: 11, h: 0.4, fontSize: 16, italic: true, color: C.background1 });
  s.addNotes("1 min. Ønsk velkommen. «Tjue minutter, fem rom, null kjedelig. Målet er at alle går herfra og lager en rutine for tilgangsstyring for systemet sitt – trygge og med stort giv.» Si at alle spørsmål kommer med håndsopprekning, så alle er med.");

  /* ============ 2. Plan ============ */
  s = innhold("Velkommen", "Dagens plan", "Fem rom, tjue minutter");
  const rom = [
    ["FaDoorOpen", "Garderoben", "Hvorfor – og ditt oppdrag: rutinen", "4 min"],
    ["FaKey", "Nøkkelknippet", "Seks regler", "2 min"],
    ["FaIdCard", "Hoveddøra og bakdørene", "Innlogging, Samsvar og når noen slutter", "5 min"],
    ["FaTools", "Tilgangsverkstedet", "Fra bestilling til ferdig tilgang", "4 min"],
    ["FaGraduationCap", "Eksamen og diplom", "Sju spørsmål til salen", "3 min"],
  ];
  const rw = 2.25, rg = (W - 2 * M - 5 * rw) / 4;
  for (let i = 0; i < rom.length; i++) {
    const [ik, t, u, m] = rom[i], x = M + i * (rw + rg);
    kort(s, x, 2.0, rw, 4.3, HEX.lt2, `rom-${i + 1}`);
    await ikonSirkel(s, ik, x + (rw - 1.1) / 2, 2.35, 1.1, i === 0 ? HEX.accent2 : HEX.accent1, "FFFFFF", `rom-${i + 1}`);
    tekst(s, `${i + 1}`, { x, y: 3.6, w: rw, h: 0.4, fontSize: 14, bold: true, color: C.accent2, align: "center" });
    tekst(s, t, { x: x + 0.1, y: 3.95, w: rw - 0.2, h: 0.9, fontSize: 16, bold: true, color: C.accent1, align: "center", fontFace: THEME.headFontFace });
    tekst(s, u, { x: x + 0.15, y: 4.85, w: rw - 0.3, h: 0.8, fontSize: 14, align: "center" });
    tekst(s, m, { x, y: 5.75, w: rw, h: 0.4, fontSize: 16, bold: true, color: C.accent2, align: "center" });
  }
  tekst(s, "+ 1 min velkommen og 1 min jukselapp til slutt", { x: M, y: 6.5, w: 8, h: 0.35, fontSize: 13, italic: true, color: C.accent5 });
  s.addNotes("Vis veien gjennom dagen. Pek på rom 1: «Her kommer dagens viktigste budskap – rutinen for tilgangsstyring.»");

  /* ============ Rom 1: Garderoben ============ */
  pres.addSection({ title: "1 Garderoben" });
  s = innhold("1 Garderoben", "Rom 1 · Garderoben", "Tilganger er nøkler");
  tekst(s, "Ingen ville gitt sommervikaren hovednøkkelen til hele rådhuset «sånn i tilfelle». Tilgangsstyring er bare god nøkkelforvaltning – i digital form.", { x: M, y: 1.6, w: 11.5, h: 0.8, fontSize: 18 });
  const nokler = [
    ["FaUser", "Konto = nøkkelknippet", "Én person, én konto. Kontoen viser hvem du er."],
    ["FaBuilding", "System = bygningen", "Journal, økonomi, sak/arkiv, skolesystemet …"],
    ["FaTag", "Rolle = dørene nøkkelen passer i", "«Saksbehandler barnevern» åpner andre dører enn «Lærer 5. trinn»."],
    ["FaBook", "Logg = gjesteboka", "Hvem gikk inn, når – og hva gjorde de der?"],
  ];
  const kw = (W - 2 * M - 3 * 0.3) / 4;
  for (let i = 0; i < 4; i++) {
    const x = M + i * (kw + 0.3);
    kort(s, x, 2.7, kw, 3.6, HEX.lt2, `nokkel-${i + 1}`);
    await ikonSirkel(s, nokler[i][0], x + 0.3, 3.0, 0.9, HEX.accent1, "FFFFFF", `nokkel-${i + 1}`);
    tekst(s, nokler[i][1], { x: x + 0.3, y: 4.1, w: kw - 0.6, h: 0.8, fontSize: 18, bold: true, color: C.accent1 });
    tekst(s, nokler[i][2], { x: x + 0.3, y: 4.95, w: kw - 0.6, h: 1.2, fontSize: 15 });
  }
  s.addNotes("Garderoben – 4 min totalt for de fire neste lysbildene. Si: «Tilganger er nøkler.» Ikke dvel – metaforen bærer resten av økta.");

  s = innhold("1 Garderoben", "Rom 1 · Garderoben", "De tre klassiske tabbene");
  const tabber = [
    ["FaLayerGroup" in fa ? "FaLayerGroup" : "FaKey", "1. For mye", "Gunnar-syndromet", "Gunnar har jobbet i fem avdelinger på 30 år og beholdt tilgangene fra alle. Han er nå i praksis superbruker – uten å vite det selv.", HEX.accent3, HEX.dk1],
    ["FaGhost", "2. For lenge", "Spøkelseskontoer", "Sommervikaren fra 2019 har fortsatt aktiv konto. Ingen vet passordet. Bortsett fra kanskje noen.", HEX.accent4, HEX.dk1],
    ["FaStickyNote", "3. Feil person", "Gule lapper", "Passordet til felleskontoen henger under tastaturet i resepsjonen. Det er «Sommer2024!». Det har vært det siden 2024.", HEX.accent2, "FFFFFF"],
  ];
  const tw = (W - 2 * M - 2 * 0.4) / 3;
  for (let i = 0; i < 3; i++) {
    const [ik, t, u, b, f] = tabber[i], x = M + i * (tw + 0.4);
    kort(s, x, 1.9, tw, 4.6, HEX.lt2, `tabbe-${i + 1}`);
    await ikonSirkel(s, ik, x + 0.35, 2.2, 1.0, f, i === 2 ? "FFFFFF" : HEX.dk1, `tabbe-${i + 1}`);
    tekst(s, t, { x: x + 1.55, y: 2.3, w: tw - 1.8, h: 0.45, fontSize: 22, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
    tekst(s, u, { x: x + 1.55, y: 2.8, w: tw - 1.8, h: 0.4, fontSize: 16, bold: true, color: C.accent2 });
    tekst(s, b, { x: x + 0.35, y: 3.55, w: tw - 0.7, h: 2.7, fontSize: 16 });
  }
  s.addNotes("«Hvem her kjenner en Gunnar?» (Alle gjør det. Ikke be om navn.) Humor: «Passordet ‘Sommer2024!’ – hvis noen rødmet nå, bytter vi det i pausen. Å nei, vi har ikke pause.»");

  /* Dagens viktigste budskap: rutinen */
  s = pres.addSlide({ masterName: "Tittel mørk", sectionTitle: "1 Garderoben" });
  tekst(s, "ROM 1 · DITT OPPDRAG", { x: M, y: 0.5, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent3, charSpacing: 1 });
  tekst(s, "Alle systemansvarlige skal ha en skriftlig rutine for tilgangsstyring for sitt system – lagt i kvalitetssystemet", { x: M, y: 0.95, w: W - 2 * M, h: 1.9, fontSize: 34, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle" });
  tekst(s, "Rutinen beskriver:", { x: M, y: 3.05, w: 6, h: 0.4, fontSize: 18, bold: true, color: C.accent3 });
  const fem = ["Hvilke roller som finnes i systemet", "Hvilke brukere som har tilgang til hva", "Hvordan tilganger gis, endres og fjernes", "Hvem som har ansvaret"];
  fem.forEach((t, i) => {
    const x = M + (i < 2 ? 0 : 6.2), y = 3.7 + (i % 2) * 0.9;
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x, y, w: 0.55, h: 0.55, fill: { color: C.accent3 }, line: { type: "none" }, color: C.accent1, fontSize: 18, bold: true, align: "center", valign: "middle", margin: 0, objectName: `punkt-${i + 1}` });
    tekst(s, t, { x: x + 0.75, y, w: 5.2, h: 0.55, fontSize: 19, color: C.background1, valign: "middle" });
  });
  tekst(s, [{ text: "Hvorfor? ", options: { bold: true, color: C.accent3 } }, { text: "Arkivforskrifta § 5 b krever at systemer med arkivverdig dokumentasjon er beskyttet mot uautorisert tilgang – og at det kan dokumenteres. I Gran gjør vi det for alle systemer." }], { x: M, y: 6.05, w: W - 2 * M, h: 0.8, fontSize: 15, color: C.accent4 });
  s.addNotes("DAGENS VIKTIGSTE BUDSKAP – stopp her og ta tid. «Alle systemansvarlige skal ha en skriftlig rutine for tilgangsstyring for sitt system, lagt i kvalitetssystemet.» Les de fire punktene høyt. «I verkstedet om litt ser dere hvordan en slik rutine ser ut.» Spør: «Hvem har en slik rutine i dag?»");

  s = innhold("1 Garderoben", "Rom 1 · Garderoben", "Hvem gjør hva?");
  const roller = [
    ["FaTools", "Systemansvarlig", "Dere! Lager rutinen, gir og fjerner tilganger, rydder og dokumenterer.", HEX.accent3, HEX.accent2],
    ["FaCrown", "Systemeier", "Eier systemet og risikoen. Godkjenner rollene og rutinen.", HEX.lt2, HEX.accent1],
    ["FaUserTie", "Leder", "Bestiller tilgang skriftlig og sier fra når noen bytter jobb eller slutter.", HEX.lt2, HEX.accent1],
    ["FaUser", "Ansatt", "Bruker tilgangen bare til jobb, og sier fra ved for mye.", HEX.lt2, HEX.accent1],
  ];
  const ow = (W - 2 * M - 3 * 0.3) / 4;
  for (let i = 0; i < 4; i++) {
    const [ik, t, b, f, ic] = roller[i], x = M + i * (ow + 0.3);
    kort(s, x, 1.75, ow, 3.3, f, `rolle-${i + 1}`);
    await ikonSirkel(s, ik, x + 0.3, 2.0, 0.85, ic, "FFFFFF", `rolle-${i + 1}`);
    tekst(s, t, { x: x + 0.3, y: 3.0, w: ow - 0.6, h: 0.5, fontSize: 20, bold: true, color: C.accent1 });
    tekst(s, b, { x: x + 0.3, y: 3.55, w: ow - 0.55, h: 1.4, fontSize: 15 });
  }
  flyt(s, ["Skriftlig bestilling", "Kontroll", "Bruker", "Rolle + sak + sluttdato", "Svar til bestiller", "Dokumentert"], M, 5.25, W - 2 * M, 0.75, [HEX.accent1], ["FFFFFF"], "flyt-tilgang", 14);
  tekst(s, [{ text: "Neste steg – logg: ", options: { bold: true, color: C.accent2 } }, { text: "Noen systemer logger selv når tilganger gis, endres og tas bort, men det varierer. Ideelt sett bør alle ha en måte å dokumentere dette på. Undersøk om systemet ditt har slik logging." }], { x: M, y: 6.15, w: W - 2 * M, h: 0.7, fontSize: 15 });
  s.addNotes("Logg: si noe generelt – noen systemer logger tilgangsendringer selv, men det varierer og står ikke i noen rutine i dag. Oppfordre alle til å undersøke om systemet deres har slik logging. Stopp ved systemansvarlig: «Det er dere!» Les flyten høyt: skriftlig bestilling → kontroll → bruker → rolle med saksnummer og sluttdato → svar til bestiller → dokumentert. Overgang: «Nå vet vi hvorfor. Her er de seks nøklene vi jobber med.»");

  /* ============ Rom 2: Nøkkelknippet ============ */
  pres.addSection({ title: "2 Nøkkelknippet" });
  s = innhold("2 Nøkkelknippet", "Rom 2 · Nøkkelknippet", "Seks regler som bærer alt");
  const regler = [
    ["FaClipboardList", "Tjenstlig behov", "Tilgang fordi jobben krever det – ikke «kjekt å ha»."],
    ["FaUtensilSpoon", "Minste privilegium", "Gi en teskje, ikke en suppeøse."],
    ["FaCut", "Arbeidsdeling", "Ingen skal kunne gjøre hele jobben alene der det kan misbrukes."],
    ["FaTag", "Rolle, ikke person", "Tilgangen følger stillingen – ikke «det samme som Gunnar»."],
    ["FaHourglassHalf", "Tidsbegrensning", "Midlertidig uten sluttdato = permanent."],
    ["FaFeatherAlt", "Sporbarhet", "Ikke dokumentert? Da har det ikke skjedd. Bestilling og saksnummer skal kunne finnes igjen."],
  ];
  const gw = (W - 2 * M - 2 * 0.35) / 3, gh = 2.2;
  for (let i = 0; i < 6; i++) {
    const x = M + (i % 3) * (gw + 0.35), y = 1.8 + Math.floor(i / 3) * (gh + 0.3);
    kort(s, x, y, gw, gh, HEX.lt2, `regel-${i + 1}`);
    await ikonSirkel(s, regler[i][0], x + 0.3, y + 0.3, 0.85, i % 2 ? HEX.accent2 : HEX.accent1, "FFFFFF", `regel-${i + 1}`);
    tekst(s, regler[i][1], { x: x + 1.35, y: y + 0.4, w: gw - 1.6, h: 0.6, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace, valign: "middle" });
    tekst(s, regler[i][2], { x: x + 0.3, y: y + 1.3, w: gw - 0.6, h: 0.8, fontSize: 15 });
  }
  s.addNotes("2 min. Én setning per regel. Tjenstlig behov og minste privilegium er grunnmuren. Spør: «Hvilken regel bryter vi oftest?» – ta ett svar. Humor: «Ingen har noen gang trengt en suppeøse med lesetilgang.» Overgang: «Og når noen slutter – hvem stenger da? Spoiler: det er dere.»");

  /* ============ Rom 3: Hoveddøra og bakdørene ============ */
  pres.addSection({ title: "3 Hoveddøra og bakdørene" });
  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Hoveddøra", "Hvordan logger brukerne inn?");
  kort(s, M, 1.65, (W - 2 * M - 0.3) / 2, 0.85, HEX.lt2, "def-autentisering");
  tekst(s, [{ text: "Autentisering = hvem er du? ", options: { bold: true, color: C.accent1 } }, { text: "Vekteren som sjekker legitimasjonen." }], { x: M + 0.25, y: 1.65, w: (W - 2 * M - 0.3) / 2 - 0.4, h: 0.85, fontSize: 16, valign: "middle" });
  kort(s, M + (W - 2 * M + 0.3) / 2, 1.65, (W - 2 * M - 0.3) / 2, 0.85, "FFF4CF", "def-tilgangsstyring");
  tekst(s, [{ text: "Tilgangsstyring = hva får du gjøre? ", options: { bold: true, color: C.accent1 } }, { text: "Nøkkelknippet – rollene i systemet." }], { x: M + (W - 2 * M + 0.3) / 2 + 0.25, y: 1.65, w: (W - 2 * M - 0.3) / 2 - 0.4, h: 0.85, fontSize: 16, valign: "middle" });
  const inn = [
    ["FaBuilding", "Entra", "Kommunekontoen. Én innlogging til mange systemer (SSO)."],
    ["FaMobileAlt", "Microsoft Authenticator", "Tofaktor til kommunekontoen: passord + godkjenning på mobilen."],
    ["FaPassport", "ID-porten", "Nasjonal innlogging med BankID, MinID o.l. I helse også HelseID."],
    ["FaKey", "Egen pålogging", "Brukernavn og passord i systemet eller hos leverandøren. Krev tofaktor der det går."],
  ];
  const iw = (W - 2 * M - 3 * 0.3) / 4;
  for (let i = 0; i < 4; i++) {
    const x = M + i * (iw + 0.3);
    kort(s, x, 2.75, iw, 2.3, HEX.lt2, `innlogging-${i + 1}`);
    await ikonSirkel(s, inn[i][0], x + 0.25, 2.95, 0.7, HEX.accent1, "FFFFFF", `innlogging-${i + 1}`);
    tekst(s, inn[i][1], { x: x + 1.05, y: 2.95, w: iw - 1.2, h: 0.7, fontSize: 16, bold: true, color: C.accent1, valign: "middle" });
    tekst(s, inn[i][2], { x: x + 0.25, y: 3.8, w: iw - 0.45, h: 1.15, fontSize: 14 });
  }
  s.addShape(pres.shapes.RECTANGLE, { x: M, y: 5.3, w: W - 2 * M, h: 1.35, fill: { color: "FFF4CF" }, line: { color: HEX.accent2, width: 2 }, objectName: "samsvar-boks" });
  tekst(s, [{ text: "Kjenn ditt system: ", options: { bold: true, color: C.accent2 } }, { text: "Alle systemansvarlige må kjenne godt til autentisering og tilgangsstyring for sitt system – og beskrive det i systemoversikten i Samsvar.", options: { bold: true, color: C.accent1, breakLine: true } }, { text: "Hvordan logger brukerne inn? · Tofaktor? · Hvor opprettes brukere og roller? · Hvem kan gi tilganger? · Logger systemet endringer?", options: { fontSize: 14 } }], { x: M + 0.25, y: 5.3, w: W - 2 * M - 0.5, h: 1.35, fontSize: 18, valign: "middle" });
  s.addNotes("Rom 3 – 5 min totalt. Hoveddøra (1 min): autentisering = hvem er du – Entra, Microsoft Authenticator, ID-porten eller egen pålogging. Tilgangsstyring = hva får du gjøre. Humor: «Autentisering er vekteren i døra. Tilgangsstyring er hvilke rom du får gå inn i etterpå.» Pek på boksen: alle må kjenne sitt eget system og beskrive det i systemoversikten i Samsvar. Spør: «Hvem vet i dag hvordan brukerne logger inn i systemet sitt – og om det står i Samsvar?»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Samsvar", "Samsvar: har du gjort hjemmeleksa?");
  const fx = M, fw = 7.3;
  kort(s, fx, 1.6, fw, 5.25, "FFFFFF", "samsvar-skjema");
  tekst(s, "Systemoversikten i Samsvar – eksempel (oppdiktet)", { x: fx + 0.25, y: 1.7, w: fw - 0.5, h: 0.45, fontSize: 15, bold: true, color: C.accent1 });
  const felt = [["Systemnavn", "Nøkkelhuset – journal for hjemmetjenesten"], ["Systemeier", "Kommunalsjef helse og omsorg"], ["Systemansvarlig", "Deg"], ["Brukergruppe og antall", "Sykepleiere og helsefagarbeidere · ca. 120"], ["Arkivverdig informasjon?", "Ja"]];
  felt.forEach(([l, v], i) => {
    const y = 2.2 + i * 0.5;
    tekst(s, l, { x: fx + 0.25, y, w: 2.6, h: 0.42, fontSize: 12, bold: true, color: "4A5560", valign: "middle" });
    s.addText(v, { x: fx + 2.9, y, w: fw - 3.15, h: 0.42, fontSize: 13, lineSpacingMultiple: 0.9, fontFace: THEME.bodyFontFace, color: HEX.dk1, fill: { color: "FBFCFD" }, line: { color: "B7C2CA", width: 1 }, valign: "middle", margin: [0, 6, 0, 6], objectName: `felt-${i + 1}` });
  });
  s.addShape(pres.shapes.RECTANGLE, { x: fx + 0.15, y: 4.75, w: fw - 0.3, h: 1.95, fill: { color: "FFF4CF" }, line: { color: HEX.accent2, width: 2.5 }, objectName: "viktig-felt" });
  tekst(s, "Har systemet egen brukeradministrasjon? Finnes tilgangsstyring med ident/passord og/eller single sign-on? Evt. beskriv brukertilgang.", { x: fx + 0.3, y: 4.8, w: fw - 0.6, h: 0.65, fontSize: 12, bold: true, color: HEX.dk1 });
  s.addText("Egen brukeradministrasjon. Innlogging med kommunekontoen (Entra, SSO) og tofaktor med Microsoft Authenticator. Brukere og roller opprettes av systemansvarlig etter skriftlig bestilling fra nærmeste leder. Rutine for tilgangsstyring ligger i kvalitetssystemet.", { x: fx + 0.3, y: 5.45, w: fw - 0.6, h: 1.15, fontSize: 13, fontFace: THEME.bodyFontFace, color: HEX.dk1, fill: { color: "FFFFFF" }, line: { color: "B7C2CA", width: 1 }, valign: "top", margin: [4, 6, 4, 6], objectName: "godt-svar" });
  const rx = fx + fw + 0.35, rw2 = W - M - rx;
  kort(s, rx, 1.6, rw2, 1.65, HEX.lt2, "hva-er-samsvar");
  tekst(s, [{ text: "Hva er Samsvar? ", options: { bold: true, color: C.accent1, breakLine: true } }, { text: "Kommunens oversikt over alle systemene: eier, systemansvarlig, innhold – og hvordan tilgangen styres." }], { x: rx + 0.2, y: 1.65, w: rw2 - 0.4, h: 1.55, fontSize: 14, valign: "middle" });
  kort(s, rx, 3.4, rw2, 2.35, HEX.lt2, "godt-svar-liste");
  tekst(s, [{ text: "Et godt svar i det gule feltet sier:", options: { bold: true, color: C.accent1, breakLine: true } }, { text: "Egen brukeradministrasjon – ja/nei", options: { bullet: true, breakLine: true } }, { text: "Innlogging: Entra/SSO, ID-porten eller egen", options: { bullet: true, breakLine: true } }, { text: "Tofaktor – ja/nei", options: { bullet: true, breakLine: true } }, { text: "Hvem oppretter brukere og gir roller", options: { bullet: true, breakLine: true } }, { text: "Hvor rutinen ligger", options: { bullet: true } }], { x: rx + 0.2, y: 3.45, w: rw2 - 0.4, h: 2.25, fontSize: 15, valign: "middle" });
  tekst(s, [{ text: "Hjemmelekse: ", options: { bold: true, color: C.accent2 } }, { text: "sjekk at systemet ditt er beskrevet i Samsvar – og at det gule feltet er fylt ut." }], { x: rx, y: 5.9, w: rw2, h: 0.9, fontSize: 14 });
  s.addNotes("1 min. «Dette gikk vi gjennom på forrige læringsverksted. Rekk opp hånda: hvem har gjort hjemmeleksa?» Pek på det gule feltet om brukeradministrasjon – her mangler det hos mange. Les det gode svaret høyt. Har systemet arkivverdig informasjon, gjelder arkivforskrifta § 5 b.");

  s = pres.addSlide({ masterName: "Tittel mørk", sectionTitle: "3 Hoveddøra og bakdørene" });
  tekst(s, "ROM 3 · HOVEDDØRA OG BAKDØRENE", { x: M, y: 0.5, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent3, charSpacing: 1 });
  tekst(s, "Når noen slutter, er det du som stenger", { x: M, y: 1.0, w: W - 2 * M, h: 1.2, fontSize: 40, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle" });
  const typer = [
    ["FaKey", "Egne brukere – de aller fleste av kommunens rundt 170 systemer", "Ingenting skjer av seg selv. Du stenger kontoen og fjerner rollene – hver gang.", HEX.accent2],
    ["FaIdCard", "Kommunekontoen (Entra) – noen få systemer", "Innloggingen stenges automatisk når leder har satt sluttdato i HRM. Rollene i systemet ligger igjen – dem fjerner du.", HEX.accent4],
  ];
  for (let i = 0; i < 2; i++) {
    const y = 2.55 + i * 1.55;
    await ikonSirkel(s, typer[i][0], M, y, 1.1, typer[i][3], i === 0 ? "FFFFFF" : HEX.accent1, `type-${i + 1}`);
    tekst(s, typer[i][1], { x: M + 1.4, y: y - 0.05, w: 10.5, h: 0.5, fontSize: 22, bold: true, color: C.background1 });
    tekst(s, typer[i][2], { x: M + 1.4, y: y + 0.5, w: 10.5, h: 0.7, fontSize: 17, color: C.accent4 });
  }
  tekst(s, "Uansett system: det er systemansvarlig som sørger for at kontoen stenges og rollene fjernes.", { x: M, y: 5.9, w: W - 2 * M, h: 0.7, fontSize: 20, bold: true, color: C.accent3 });
  s.addNotes("Hovedbudskapet: «De fleste av våre rundt 170 systemer har egne brukere. Når noen slutter, er det du som stenger.» Spør: «Hvordan får dere vite i dag at noen har sluttet?»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Uten tilgangsløsning", "Ingen automatikk? Jobb systematisk");
  tekst(s, "De fleste systemene oppretter og sletter ikke brukere av seg selv. Da gjør du det – likt hver gang, uansett hvem som er på jobb.", { x: M, y: 1.55, w: 11.8, h: 0.6, fontSize: 17 });
  const sys = [
    ["FaUserPlus", "1. Opprett", "Bare etter skriftlig bestilling. Standardrolle, saksnummer og sluttdato."],
    ["FaListAlt", "2. Hold oversikt", "Viser ikke systemet det selv: før en liste over hvem, rolle, saksnummer og fra–til."],
    ["FaExchangeAlt", "3. Endre", "Bytter noen jobb? Gamle roller ut, nye inn – på ny bestilling."],
    ["FaUserMinus", "4. Slett", "Steng kontoen og fjern rollene senest siste arbeidsdag."],
    ["FaSearch", "5. Kontroller", "Gå gjennom brukerlista mot ansattlista minst en gang i året."],
    ["FaClipboardList", "Skriv det ned", "Alt dette står i rutinen din – så det ikke bare bor i hodet ditt."],
  ];
  const yw = (W - 2 * M - 2 * 0.35) / 3, yh = 2.05;
  for (let i = 0; i < 6; i++) {
    const x = M + (i % 3) * (yw + 0.35), y = 2.35 + Math.floor(i / 3) * (yh + 0.25);
    kort(s, x, y, yw, yh, i === 5 ? "FFF4CF" : HEX.lt2, `system-${i + 1}`);
    await ikonSirkel(s, sys[i][0], x + 0.3, y + 0.3, 0.8, i === 5 ? HEX.accent2 : HEX.accent1, "FFFFFF", `system-${i + 1}`);
    tekst(s, sys[i][1], { x: x + 1.3, y: y + 0.3, w: yw - 1.5, h: 0.8, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace, valign: "middle" });
    tekst(s, sys[i][2], { x: x + 0.3, y: y + 1.2, w: yw - 0.6, h: 0.8, fontSize: 15 });
  }
  s.addNotes("30 sekunder. «Har systemet ditt ingen tilgangsløsning, er det du som er automatikken. Da må det gjøres likt hver gang: opprett, hold oversikt, endre, slett, kontroller – og skriv det i rutinen.»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Demo", "Lars slutter i dag");
  const lst = [["1", "Leder", "sier fra og setter sluttdato", HEX.accent1], ["2", "Automatikken", "stenger kommunekontoen", HEX.accent5], ["3", "Systemansvarlig", "stenger kontoene i systemene", HEX.accent2], ["4", "Systemansvarlig", "fjerner rollene og dokumenterer", HEX.accent2]];
  lst.forEach(([n, hvem, hva, f], i) => {
    const y = 1.85 + i * 1.12;
    s.addText(n, { shape: pres.shapes.OVAL, x: M, y, w: 0.75, h: 0.75, fill: { color: f }, line: { type: "none" }, color: "FFFFFF", fontSize: 22, bold: true, align: "center", valign: "middle", margin: 0, objectName: `lars-steg-${n}` });
    tekst(s, [{ text: hvem, options: { bold: true, color: C.accent1, breakLine: true } }, { text: hva }], { x: M + 0.95, y: y - 0.05, w: 3.8, h: 0.9, fontSize: 17, valign: "middle" });
  });
  const hdr = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HEX.accent1 }, fontSize: 15 } });
  const rad = (cells, fyll) => cells.map((t, j) => ({ text: t, options: { fontSize: 15, bold: j === 0, fill: { color: fyll }, color: HEX.dk1 } }));
  const dorer = [
    ["Skolesekken", "egne brukere", "FORTSATT ÅPEN – ingen automatikk", "FCE3DC"],
    ["Bibliotekssystemet", "egne brukere", "FORTSATT ÅPEN – ingen automatikk", "FCE3DC"],
    ["Leverandørportalen", "hos leverandøren", "FORTSATT ÅPEN – ingen automatikk", "FCE3DC"],
    ["Kroner & Øre", "kommunekontoen", "Kan ikke logge inn – rollene ligger igjen", "FFF3CC"],
    ["E-post og Teams", "kommunekontoen", "Stengt automatisk", "E3F4EC"],
  ];
  const tx = 5.6;
  s.addTable([
    [hdr("System"), hdr("Brukere"), hdr("Etter steg 2 (automatikken)")],
    ...dorer.map(([a, b, c, f]) => rad([a, b, c], f)),
  ], { x: tx, y: 1.85, w: W - M - tx, colW: [2.0, 2.15, 2.98], rowH: 0.62, border: { type: "solid", pt: 1, color: "FFFFFF" }, valign: "middle", margin: [0.05, 0.12, 0.05, 0.12], objectName: "dortabell" });
  tekst(s, [{ text: "Automatikken lukket én av fem dører. ", options: { bold: true, color: C.accent2 } }, { text: "Resten er systemansvarlig sin jobb." }], { x: tx, y: 5.95, w: W - M - tx, h: 0.5, fontSize: 20 });
  s.addNotes("Vis gjerne den interaktive versjonen på " + URL + "/#/entra: trykk steg 1 og 2, og stopp. Spør: «Hvor mange dører står fortsatt åpne?» Fire av fem. Så steg 3–4: «Det er dere.» Humor: «Å stole på at noen andre stenger, er som å bytte lås på hoveddøra og la kjellervinduet stå på gløtt.»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Hoveddøra og bakdørene", "Vær obs på");
  const obs = [
    ["FaUserCheck", "Hvordan får du vite at noen slutter?", "Avtal med lederne hvem som sier fra til deg – og skriv det i rutinen."],
    ["FaDoorOpen", "Bakdører", "Felles-, test-, admin- og leverandørkontoer. Finn dem og rydd."],
    ["FaHandshake" in fa ? "FaHandshake" : "FaUserTie", "Leverandøren styrer brukerne?", "Avtal skriftlig hvem som stenger, og hvor fort."],
    ["FaIdCard", "Kommunekonto-innlogging?", "Rollene i systemet må fortsatt fjernes av deg."],
  ];
  for (let i = 0; i < obs.length; i++) {
    const y = 1.75 + i * 0.95;
    await ikonSirkel(s, obs[i][0], M, y, 0.75, i % 2 ? HEX.accent2 : HEX.accent1, "FFFFFF", `obs-${i + 1}`);
    tekst(s, [{ text: obs[i][1] + " ", options: { bold: true, color: C.accent1 } }, { text: obs[i][2] }], { x: M + 1.0, y, w: W - 2 * M - 1.0, h: 0.75, fontSize: 19, valign: "middle" });
  }
  s.addNotes("Nevn to: avtal med lederne hvordan du får beskjed, og finn bakdørene. Overgang: «Nå går vi inn i verkstedet og ser hvordan en bestilling blir til en tilgang – og hvordan rutinen ser ut.»");

  /* ============ Rom 4: Verkstedet ============ */
  pres.addSection({ title: "4 Tilgangsverkstedet" });
  s = innhold("4 Tilgangsverkstedet", "Rom 4 · Tilgangsverkstedet", "Fra bestilling til ferdig tilgang");
  flyt(s, ["Skriftlig bestilling", "Kontroll", "Bruker", "Rolle + sak + sluttdato", "Svar til bestiller", "Dokumentert"], M, 1.75, W - 2 * M, 0.7, [HEX.accent1], ["FFFFFF"], "verk-flyt", 15);
  const saker = [
    ["FaUserPlus", "Bestilling 48213 · Siri Sykepleier", "Ny ansatt", "Skriftlig bestilt av leder. Du gir standardrollen «Sykepleier» med tofaktor og saksnummer, og gir lederen svar.", HEX.accent1],
    ["FaCut", "Bestilling 48240 · Anne Andersen", "Arbeidsdeling", "Ber om både Leverandørregister og Anvisning. Systemet sier nei. Send bestillingen tilbake til lederen.", HEX.accent2],
    ["FaUserMinus", "Bestilling 48236 · Lars Lærer", "Slutter", "Leder har sagt fra. Du stenger kontoen og fjerner rollene – Skolesekken har egne brukere.", HEX.accent5],
  ];
  const sw = (W - 2 * M - 2 * 0.35) / 3;
  for (let i = 0; i < 3; i++) {
    const [ik, t, u, b, f] = saker[i], x = M + i * (sw + 0.35);
    kort(s, x, 2.8, sw, 3.35, HEX.lt2, `sak-${i + 1}`);
    await ikonSirkel(s, ik, x + 0.3, 3.05, 0.8, f, "FFFFFF", `sak-${i + 1}`);
    tekst(s, u, { x: x + 1.3, y: 3.05, w: sw - 1.5, h: 0.4, fontSize: 14, bold: true, color: C.accent2 });
    tekst(s, t, { x: x + 1.3, y: 3.42, w: sw - 1.5, h: 0.6, fontSize: 16, bold: true, color: C.accent1 });
    tekst(s, b, { x: x + 0.3, y: 4.15, w: sw - 0.6, h: 1.9, fontSize: 15 });
  }
  tekst(s, [{ text: "Live-demo i øvingssystemet Nøkkelhuset: ", options: { bold: true } }, { text: URL + "/#/verkstedet" }], { x: M, y: 6.4, w: 11, h: 0.4, fontSize: 14, color: C.accent5 });
  s.addNotes("4 min. Nøkkelhuset er et oppdiktet øvingssystem; stegene er de samme som i de ekte systemene. Bytt gjerne til nettversjonen (" + URL + "/#/verkstedet) og gjør bestillingene live:\n• 48213 Siri (1,5 min): «Opprett bruker fra bestillingen» → vis at tofaktor er påkrevd → gi Sykepleier i Omsorgsjournalen. «Nå gir jeg lederen svar om hva jeg gjorde.»\n• 48240 Anne (1 min): prøv å gi Leverandørregister – arbeidsdelingen stopper deg. Trykk «Send tilbake».\n• 48236 Lars (30 sek): «Deaktiver». Pek på meldingen: Skolesekken har egne brukere.\n• Rutinen (1 min): fanen «Rutine» viser de fire punktene, laget automatisk.");

  s = innhold("4 Tilgangsverkstedet", "Rom 4 · Tilgangsverkstedet", "Slik kan rutinen din se ut");
  const dok = [
    ["Roller", "Rollene i systemet – med hva hver rolle gir tilgang til."],
    ["Hvem har tilgang", "Hver aktiv bruker med rollene sine og saksnummeret fra bestillingen."],
    ["Gis, endres, fjernes", "Skriftlig bestilling · kontroll · tofaktor · sluttdato · stenges senest siste arbeidsdag · svar til bestiller."],
    ["Ansvar", "Systemeier, systemansvarlig, nærmeste leder og arkiv/dokumentforvaltning."],
  ];
  dok.forEach(([t, b], i) => {
    const y = 1.8 + i * 0.93;
    kort(s, M, y, W - 2 * M, 0.8, i % 2 ? "FFFFFF" : HEX.lt2, `dok-${i + 1}`);
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: M + 0.15, y: y + 0.1, w: 0.6, h: 0.6, fill: { color: C.accent1 }, line: { type: "none" }, color: "FFFFFF", fontSize: 18, bold: true, align: "center", valign: "middle", margin: 0, objectName: `dok-nr-${i + 1}` });
    tekst(s, t, { x: M + 1.0, y, w: 3.2, h: 0.8, fontSize: 18, bold: true, color: C.accent1, valign: "middle" });
    tekst(s, b, { x: M + 4.3, y, w: W - 2 * M - 4.5, h: 0.8, fontSize: 15, valign: "middle" });
  });
  s.addNotes("«Slik ser rutinen dere skal lage, ut. Den legges i kvalitetssystemet, og systemeier godkjenner.» Spør: «Har dere dette liggende for systemet deres i dag?» Overgang: «Da er dere klare for eksamen. Sju spørsmål – flertallet bestemmer.»");

  /* ============ Rom 5: Eksamen ============ */
  pres.addSection({ title: "5 Eksamen" });
  const QUIZ = [
    ["En ny sykepleier starter om en uke. Hvordan skal tilgangen bestilles?", ["Hun sender e-post til IT selv", "Nærmeste leder bestiller skriftlig", "Kollegaen ringer systemansvarlig", "Hun får låne Gunnars passord"], 1],
    ["Hva er forskjellen på autentisering og tilgangsstyring?", ["Ingen – det er to ord for det samme", "Autentisering sjekker hvem du er – tilgangsstyring bestemmer hva du får gjøre", "Autentisering er bare for ledere", "Tilgangsstyring er passordet ditt"], 1],
    ["Lars slutter fredag. Hva er din jobb som systemansvarlig?", ["Ingenting – IT tar det", "Stenge kontoen og fjerne rollene i systemet ditt – og dokumentere det", "Vente til noen klager", "Bytte passordet hans til «Ha det bra»"], 1],
    ["Hva skal alle systemansvarlige ha for systemet sitt?", ["En gul lapp med passordene", "En skriftlig rutine for tilgangsstyring, lagt i kvalitetssystemet", "En kopi av Gunnars tilganger", "Ingenting – det står jo i systemet"], 1],
    ["Hvor finner vi dokumentasjonen på hvem som ba om en tilgang, og hva som ble gjort?", ["I innboksen til systemansvarlig", "I bestillingen (saksnummeret) – og i systemets logg der den finnes", "I hukommelsen til Gunnar", "På en gul lapp"], 1],
    ["Hva skal rutinen beskrive?", ["Bare hvem som har admin", "Roller, hvem som har tilgang til hva, hvordan tilganger gis, endres og fjernes, og hvem som har ansvaret", "Passordene til alle brukerne", "Lunsjmenyen"], 1],
    ["Hva er den beste måten å behandle en som melder sin egen tabbe på?", ["Kjeft", "Ignorer det", "Takk dem – og kanskje kake", "Legg tabben ut på intranettet"], 2],
  ];
  const BOKST = ["A", "B", "C", "D"];
  QUIZ.forEach(([q, alt, r], n) => {
    const s = pres.addSlide({ masterName: "Quiz", sectionTitle: "5 Eksamen" });
    s.addText(`EKSAMEN · SPØRSMÅL ${n + 1} AV ${QUIZ.length}`, { placeholder: "kicker" });
    s.addText(q, { placeholder: "title" });
    const bw = (W - 2 * M - 0.4) / 2, bh = 1.75;
    alt.forEach((t, i) => {
      const x = M + (i % 2) * (bw + 0.4), y = 2.65 + Math.floor(i / 2) * (bh + 0.3);
      kort(s, x, y, bw, bh, "FFFFFF", `svar-${BOKST[i]}`);
      s.addText(BOKST[i], { shape: pres.shapes.OVAL, x: x + 0.3, y: y + (bh - 0.9) / 2, w: 0.9, h: 0.9, fill: { color: [HEX.accent1, HEX.accent2, HEX.accent5, HEX.accent6][i] }, line: { type: "none" }, color: "FFFFFF", fontSize: 30, bold: true, align: "center", valign: "middle", margin: 0, objectName: `bokstav-${BOKST[i]}` });
      tekst(s, t, { x: x + 1.45, y, w: bw - 1.7, h: bh, fontSize: alt[i].length > 80 ? 17 : 20, valign: "middle" });
    });
    s.addNotes(`Riktig svar: ${BOKST[r]} – ${alt[r]}. «Rekk opp hånda for A … B … C … D.» Ca. 25 sekunder. Ved feil svar: le, forklar med én setning, gå videre.`);
  });

  s = innhold("5 Eksamen", "Eksamen · Fasit", "Seks av sju? Da er dere tilgangsmestere");
  QUIZ.forEach(([q, alt, r], i) => {
    const y = 1.75 + i * 0.66;
    s.addText(BOKST[r], { shape: pres.shapes.OVAL, x: M, y, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { type: "none" }, color: "FFFFFF", fontSize: 16, bold: true, align: "center", valign: "middle", margin: 0, objectName: `fasit-${i + 1}` });
    tekst(s, [{ text: `${i + 1}. `, options: { bold: true } }, { text: alt[r] }], { x: M + 0.7, y, w: 7.6, h: 0.5, fontSize: 14, valign: "middle" });
  });
  kort(s, 9.0, 1.75, W - M - 9.0, 4.5, HEX.accent3, "diplom");
  await ikonSirkel(s, "FaGraduationCap", 9.0 + (W - M - 9.0 - 1.3) / 2, 2.05, 1.3, HEX.accent1, "FFFFFF", "diplom");
  tekst(s, "Tilgangsmestere i Gran kommune", { x: 9.25, y: 3.55, w: W - M - 9.5, h: 1.0, fontSize: 22, bold: true, color: C.accent1, align: "center", fontFace: THEME.headFontFace });
  tekst(s, "Med diplomet følger retten til å spørre «Har du en skriftlig bestilling på det?» – med et lurt smil.", { x: 9.25, y: 4.6, w: W - M - 9.5, h: 1.5, fontSize: 15, align: "center" });
  s.addNotes("Gratulér salen. Diplomet kan skrives ut fra nettversjonen. Spør: «Hva er det ene dere tar med dere tilbake til jobben i morgen?» (Håper på: rutinen!)");

  /* ============ Avslutning ============ */
  pres.addSection({ title: "Jukselappen" });
  s = pres.addSlide({ masterName: "Tittel mørk", sectionTitle: "Jukselappen" });
  tekst(s, "JUKSELAPPEN", { x: M, y: 0.5, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent3, charSpacing: 1 });
  await sno(s, [[11.4, 0.45, 0.55], [12.3, 1.3, 0.4], [10.5, 1.2, 0.3], [12.5, 4.6, 0.35]]);
  tekst(s, "Tre hjemmelekser", { x: M, y: 0.95, w: W - 2 * M, h: 0.9, fontSize: 40, bold: true, color: C.background1, fontFace: THEME.headFontFace });
  const hjem = [
    ["FaClipboardList", "1. Lag rutinen for systemet ditt", "Skriftlig, i kvalitetssystemet. Fire punkter: roller · hvem har tilgang til hva · gis, endres og fjernes · ansvar."],
    ["FaFolderOpen", "2. Beskriv systemet i Samsvar", "Fyll ut feltet om brukeradministrasjon: innlogging, tofaktor og hvem som gir tilgang."],
    ["FaSearch", "3. Sjekk om systemet logger", "Logges det når tilganger gis, endres og tas bort? Finn det ut."],
  ];
  for (let i = 0; i < 3; i++) {
    const y = 2.15 + i * 1.3;
    await ikonSirkel(s, hjem[i][0], M, y, 0.95, HEX.accent3, HEX.accent1, `hjem-${i + 1}`);
    tekst(s, hjem[i][1], { x: M + 1.25, y: y - 0.02, w: 10.8, h: 0.5, fontSize: 24, bold: true, color: C.background1 });
    tekst(s, hjem[i][2], { x: M + 1.25, y: y + 0.48, w: 10.8, h: 0.6, fontSize: 16, color: C.accent4 });
  }
  tekst(s, [{ text: "God jul! Skriftlig bestilling på alt – og når noen slutter, er det du som stenger.", options: { bold: true, breakLine: true } }, { text: "Interaktiv versjon og jukselapp til utskrift: " + URL, options: { fontSize: 14, color: C.accent4 } }], { x: M, y: 6.1, w: W - 2 * M, h: 0.9, fontSize: 18, color: C.background1 });
  s.addNotes("1 min. Gå gjennom de tre hjemmeleksene: rutinen med fire punkter, Samsvar-feltet og sjekk av logging. Takk for innsatsen. «Gå tilbake til jobben med stort giv – og start på rutinen for systemet ditt denne måneden.» Avtal gjerne en frist. Jukselappen kan skrives ut fra nettversjonen.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("skrev", OUT);
})();
