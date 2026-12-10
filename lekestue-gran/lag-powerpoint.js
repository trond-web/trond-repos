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
  tekst(s, "Riktig person · riktig tilgang · riktig tid – og spor av alt", { x: M, y: 6.35, w: 10, h: 0.4, fontSize: 16, italic: true, color: C.background1 });
  s.addNotes("1 min. Ønsk velkommen. «Tjue minutter, fem rom, null kjedelig. Målet er at dere går ut herfra trygge – og med stort giv.» Si at alle spørsmål kommer med håndsopprekning, så alle 60 er med.");

  /* ============ 2. Plan ============ */
  s = innhold("Velkommen", "Dagens plan", "Fem rom, tjue minutter");
  const rom = [
    ["FaDoorOpen", "Garderoben", "Hvorfor, hvem og hva vi dokumenterer", "3 min"],
    ["FaKey", "Nøkkelknippet", "Seks regler", "2 min"],
    ["FaIdCard", "Hoveddøra og bakdørene", "HRM → eAdm → Entra", "4 min"],
    ["FaTools", "Tilgangsverkstedet", "Fra Pureservice-sak til ferdig tilgang", "6 min"],
    ["FaGraduationCap", "Eksamen og diplom", "Sju spørsmål til salen", "3 min"],
  ];
  const rw = 2.25, rg = (W - 2 * M - 5 * rw) / 4;
  for (let i = 0; i < rom.length; i++) {
    const [ik, t, u, m] = rom[i], x = M + i * (rw + rg);
    kort(s, x, 2.0, rw, 4.3, HEX.lt2, `rom-${i + 1}`);
    await ikonSirkel(s, ik, x + (rw - 1.1) / 2, 2.35, 1.1, i === 2 ? HEX.accent2 : HEX.accent1, "FFFFFF", `rom-${i + 1}`);
    tekst(s, `${i + 1}`, { x, y: 3.6, w: rw, h: 0.4, fontSize: 14, bold: true, color: C.accent2, align: "center" });
    tekst(s, t, { x: x + 0.1, y: 3.95, w: rw - 0.2, h: 0.9, fontSize: 16, bold: true, color: C.accent1, align: "center", fontFace: THEME.headFontFace });
    tekst(s, u, { x: x + 0.15, y: 4.85, w: rw - 0.3, h: 0.8, fontSize: 14, align: "center" });
    tekst(s, m, { x, y: 5.75, w: rw, h: 0.4, fontSize: 16, bold: true, color: C.accent2, align: "center" });
  }
  tekst(s, "+ 1 min velkommen og 1 min jukselapp til slutt", { x: M, y: 6.5, w: 8, h: 0.35, fontSize: 13, italic: true, color: C.accent5 });
  s.addNotes("Vis veien gjennom dagen. Pek på rom 3: «Her kommer det viktigste budskapet i dag – sluttdato i HRM.»");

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
  s.addNotes("Garderoben – 3 min totalt for de fire neste lysbildene. Si: «Tilganger er nøkler.» Ikke dvel – metaforen bærer resten av økta.");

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

  s = innhold("1 Garderoben", "Rom 1 · Garderoben · Arkivforskrifta § 5 b", "Dette skal dokumenteres – for alle systemer");
  const fem = ["Hvilke roller som finnes i systemet", "Hvilke brukere som har tilgang til hvilke opplysninger", "Hvordan tilganger tildeles, endres og fjernes", "Hvordan uautorisert innsyn forhindres", "Hvem som har ansvaret for tilgangsforvaltningen"];
  fem.forEach((t, i) => {
    const y = 1.85 + i * 0.92;
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: M, y, w: 0.7, h: 0.7, fill: { color: C.accent1 }, line: { type: "none" }, color: C.background1, fontSize: 22, bold: true, align: "center", valign: "middle", margin: 0, objectName: `punkt-${i + 1}` });
    tekst(s, t, { x: M + 0.95, y, w: 6.6, h: 0.7, fontSize: 20, valign: "middle" });
  });
  kort(s, 8.6, 1.85, W - M - 8.6, 4.4, HEX.accent3, "arkiv-kort");
  await ikonSirkel(s, "FaArchive", 8.9, 2.15, 0.9, HEX.accent1, "FFFFFF", "arkiv");
  tekst(s, [
    { text: "Kravet gjelder systemer med arkivverdig dokumentasjon.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "I Gran gjør vi det for alle systemer", options: { bold: true, breakLine: true } },
    { text: " ", options: { breakLine: true, fontSize: 8 } },
    { text: "– da slipper vi å diskutere hvilke som «teller». Dokumentasjonen legges i kvalitetssystemet." },
  ], { x: 8.9, y: 3.25, w: W - M - 9.2, h: 2.8, fontSize: 17 });
  s.addNotes("Arkivforskrifta § 5 bokstav b: beskyttelse mot uautorisert tilgang – og det må kunne dokumenteres. Fem punkter. «Vi lager alle fem på ekte i verkstedet om litt.»");

  s = innhold("1 Garderoben", "Rom 1 · Garderoben", "Hvem gjør hva?");
  const roller = [
    ["FaUserTie", "Leder", "Setter start, bytte og sluttdato i HRM. Melder fagtilganger i Pureservice.", HEX.lt2, HEX.accent1],
    ["FaCogs", "HRM → eAdm", "Lager, endrer og deaktiverer kommunekontoen i Entra – automatisk.", HEX.lt2, HEX.accent5],
    ["FaCrown", "Systemeier", "Eier systemet, rollene og risikoen. Godkjenner oppsett og dokumentasjon.", HEX.lt2, HEX.accent1],
    ["FaTools", "Systemansvarlig", "Dere! Utfører, dokumenterer, rydder – og lukker saken i Pureservice.", HEX.accent3, HEX.accent2],
    ["FaUser", "Ansatt", "Bruker tilgangen bare til jobb, og sier fra ved for mye.", HEX.lt2, HEX.accent1],
  ];
  const ow = (W - 2 * M - 4 * 0.25) / 5;
  for (let i = 0; i < 5; i++) {
    const [ik, t, b, f, ic] = roller[i], x = M + i * (ow + 0.25);
    kort(s, x, 1.75, ow, 3.15, f, `rolle-${i + 1}`);
    await ikonSirkel(s, ik, x + 0.25, 1.95, 0.75, ic, "FFFFFF", `rolle-${i + 1}`);
    tekst(s, t, { x: x + 0.25, y: 2.85, w: ow - 0.5, h: 0.45, fontSize: 18, bold: true, color: C.accent1 });
    tekst(s, b, { x: x + 0.25, y: 3.35, w: ow - 0.45, h: 1.5, fontSize: 14 });
  }
  flyt(s, ["Sak i Pureservice", "Kontroll", "Bruker", "Rolle + sak + sluttdato", "Lukk saken", "Logg"], M, 5.2, W - 2 * M, 0.65, [HEX.accent1], ["FFFFFF"], "flyt-tilgang", 14);
  flyt(s, ["Leder: sluttdato i HRM", "eAdm", "Entra-kontoen deaktiveres", "Du rydder resten"], M, 6.0, W - 2 * M, 0.65, [HEX.accent3, HEX.accent3, HEX.accent3, HEX.accent2], [HEX.dk1, HEX.dk1, HEX.dk1, "FFFFFF"], "flyt-slutt", 14);
  s.addNotes("Stopp ved systemansvarlig: «Det er dere!» Les den øverste flyten høyt: sak i Pureservice → kontroll → bruker → rolle med saksnummer og sluttdato → lukk saken → logg. Den nederste kommer vi tilbake til i rom 3. Overgang: «Nå vet vi hvorfor. Her er de seks nøklene vi jobber med.»");

  /* ============ Rom 2: Nøkkelknippet ============ */
  pres.addSection({ title: "2 Nøkkelknippet" });
  s = innhold("2 Nøkkelknippet", "Rom 2 · Nøkkelknippet", "Seks regler som bærer alt");
  const regler = [
    ["FaClipboardList", "Tjenstlig behov", "Tilgang fordi jobben krever det – ikke «kjekt å ha»."],
    ["FaUtensilSpoon", "Minste privilegium", "Gi en teskje, ikke en suppeøse."],
    ["FaCut", "Arbeidsdeling", "Ingen skal kunne gjøre hele jobben alene der det kan misbrukes."],
    ["FaTag", "Rolle, ikke person", "Tilgangen følger stillingen – ikke «det samme som Gunnar»."],
    ["FaHourglassHalf", "Tidsbegrensning", "Midlertidig uten sluttdato = permanent."],
    ["FaFeatherAlt", "Sporbarhet", "Ikke dokumentert? Da har det ikke skjedd. Saken i Pureservice er dokumentasjonen."],
  ];
  const gw = (W - 2 * M - 2 * 0.35) / 3, gh = 2.2;
  for (let i = 0; i < 6; i++) {
    const x = M + (i % 3) * (gw + 0.35), y = 1.8 + Math.floor(i / 3) * (gh + 0.3);
    kort(s, x, y, gw, gh, HEX.lt2, `regel-${i + 1}`);
    await ikonSirkel(s, regler[i][0], x + 0.3, y + 0.3, 0.85, i % 2 ? HEX.accent2 : HEX.accent1, "FFFFFF", `regel-${i + 1}`);
    tekst(s, regler[i][1], { x: x + 1.35, y: y + 0.4, w: gw - 1.6, h: 0.6, fontSize: 20, bold: true, color: C.accent1, fontFace: THEME.headFontFace, valign: "middle" });
    tekst(s, regler[i][2], { x: x + 0.3, y: y + 1.3, w: gw - 0.6, h: 0.8, fontSize: 15 });
  }
  s.addNotes("2 min. Én setning per regel. Tjenstlig behov og minste privilegium er grunnmuren. Spør: «Hvilken regel bryter vi oftest?» – ta ett svar. Humor: «Ingen har noen gang trengt en suppeøse med lesetilgang.» Overgang: «Når noen slutter, setter lederen sluttdato i HRM, og eAdm deaktiverer kontoen i Entra. Da er alt i orden. Eller …?»");

  /* ============ Rom 3: Hoveddøra og bakdørene ============ */
  pres.addSection({ title: "3 Hoveddøra og bakdørene" });
  s = pres.addSlide({ masterName: "Tittel mørk", sectionTitle: "3 Hoveddøra og bakdørene" });
  tekst(s, "ROM 3 · HOVEDDØRA OG BAKDØRENE", { x: M, y: 0.5, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent3, charSpacing: 1 });
  tekst(s, "Leder setter sluttdato i HRM – så deaktiverer eAdm tilgangen i Entra", { x: M, y: 1.1, w: W - 2 * M, h: 2.0, fontSize: 40, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle" });
  const fl = [["FaUserTie", "Leder", "setter sluttdato i HRM"], ["FaCogs", "eAdm", "integrasjonen gjør jobben"], ["FaIdCard", "Entra", "kontoen deaktiveres automatisk"]];
  for (let i = 0; i < 3; i++) {
    const x = M + i * 4.1;
    await ikonSirkel(s, fl[i][0], x, 3.6, 1.3, i === 1 ? HEX.accent3 : HEX.accent4, HEX.accent1, `hrm-${i + 1}`);
    tekst(s, fl[i][1], { x: x + 1.5, y: 3.7, w: 2.3, h: 0.5, fontSize: 24, bold: true, color: C.background1 });
    tekst(s, fl[i][2], { x: x + 1.5, y: 4.2, w: 1.95, h: 0.8, fontSize: 15, color: C.accent4 });
    if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 3.55, y: 4.05, w: 0.45, h: 0.4, fill: { color: C.accent3 }, line: { type: "none" }, objectName: `hrm-pil-${i + 1}` });
  }
  tekst(s, [
    { text: "Systemansvarlig sperrer ikke i Entra selv. ", options: { bold: true, color: C.accent3 } },
    { text: "Din jobb er det integrasjonen ikke når: lokale roller, systemer uten Entra-kobling og bakdører." },
  ], { x: M, y: 5.6, w: W - 2 * M, h: 0.9, fontSize: 20, color: C.background1 });
  s.addNotes("Rom 3 – 4 min for de fem neste lysbildene. Dette er hovedbudskapet: «Leder setter sluttdato i HRM – så deaktiverer eAdm tilgangen i Entra.» Si det to ganger. Systemansvarlig sperrer ikke i Entra selv. Spør: «Rekk opp hånda: hvem har et system som IKKE er koblet til Entra?»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Hoveddøra og bakdørene", "Entra sier hvem du er – fagsystemet sier hva");
  const hdr = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HEX.accent1 }, fontSize: 15 } });
  const rad = (cells, fyll) => cells.map((t, j) => ({ text: t, options: { fontSize: 15, bold: j === 0, fill: { color: fyll }, color: HEX.dk1 } }));
  s.addTable([
    [hdr("Type"), hdr("Innlogging"), hdr("Roller"), hdr("Når sluttdatoen i HRM er nådd")],
    rad(["A · Full kobling", "Kommunekontoen (Entra)", "Via Entra-grupper", "Stengt – eAdm deaktiverer kontoen (hvis gruppene er riktige)"], "E3F4EC"),
    rad(["B · Halv kobling", "Kommunekontoen (Entra)", "Settes i fagsystemet", "Kommer ikke inn – men rollene ligger igjen og må ryddes"], "FFF3CC"),
    rad(["C · Ingen kobling", "Egne kontoer i systemet eller hos leverandøren", "I fagsystemet", "Integrasjonen når ikke hit – må stenges manuelt"], "FCE3DC"),
  ], { x: M, y: 1.85, w: W - 2 * M, colW: [2.3, 3.0, 2.4, 4.43], rowH: [0.55, 0.9, 0.9, 0.9], border: { type: "solid", pt: 1, color: "FFFFFF" }, valign: "middle", margin: [0.08, 0.12, 0.08, 0.12], objectName: "typetabell" });
  kort(s, M, 5.6, W - 2 * M, 0.95, HEX.lt2, "deaktivert-kort");
  await ikonSirkel(s, "FaExclamationTriangle", M + 0.2, 5.72, 0.7, HEX.accent2, "FFFFFF", "obs");
  tekst(s, [{ text: "Deaktivert er ikke det samme som ryddet. ", options: { bold: true, color: C.accent1 } }, { text: "De fleste fagsystemer er type B. Type C er der spøkelseskontoene bor." }], { x: M + 1.15, y: 5.6, w: W - 2 * M - 1.4, h: 0.95, fontSize: 18, valign: "middle" });
  s.addNotes("Tabellen kort: A (full kobling), B (Entra-innlogging, lokale roller), C (ingen kobling). Spør: «Hvilken type er systemet ditt?»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Demo", "Lars slutter i dag");
  const lst = [["1", "Leder", "setter sluttdato i HRM", HEX.accent1], ["2", "eAdm", "deaktiverer kontoen i Entra", HEX.accent5], ["3", "Du", "stenger lokale kontoer", HEX.accent2], ["4", "Du", "fjerner lokale roller", HEX.accent2]];
  lst.forEach(([n, hvem, hva, f], i) => {
    const y = 1.85 + i * 1.12;
    s.addText(n, { shape: pres.shapes.OVAL, x: M, y, w: 0.75, h: 0.75, fill: { color: f }, line: { type: "none" }, color: "FFFFFF", fontSize: 22, bold: true, align: "center", valign: "middle", margin: 0, objectName: `lars-steg-${n}` });
    tekst(s, [{ text: hvem, options: { bold: true, color: C.accent1, breakLine: true } }, { text: hva }], { x: M + 0.95, y: y - 0.05, w: 3.6, h: 0.9, fontSize: 17, valign: "middle" });
  });
  const dorer = [
    ["E-post, Teams og OneDrive", "A", "Deaktivert av eAdm", "E3F4EC"],
    ["Kroner & Øre (økonomi)", "A", "Deaktivert av eAdm", "E3F4EC"],
    ["Omsorgsjournalen", "B", "Kan ikke logge inn – 2 roller ligger igjen", "FFF3CC"],
    ["Skolesekken", "C", "FORTSATT ÅPEN – sluttdatoen når aldri hit", "FCE3DC"],
    ["Leverandørportalen", "C", "FORTSATT ÅPEN – konto hos leverandøren", "FCE3DC"],
  ];
  const tx = 5.6;
  s.addTable([
    [hdr("System"), hdr("Type"), hdr("Etter steg 2 (integrasjonen)")],
    ...dorer.map(([a, b, c, f]) => rad([a, b, c], f)),
  ], { x: tx, y: 1.85, w: W - M - tx, colW: [2.75, 0.75, 3.63], rowH: 0.62, border: { type: "solid", pt: 1, color: "FFFFFF" }, valign: "middle", margin: [0.05, 0.12, 0.05, 0.12], objectName: "dortabell" });
  tekst(s, [{ text: "Integrasjonen lukket to av fem dører. ", options: { bold: true, color: C.accent2 } }, { text: "Resten er din jobb." }], { x: tx, y: 5.95, w: W - M - tx, h: 0.5, fontSize: 20 });
  s.addNotes("Demoen er rommets høydepunkt. Vis gjerne den interaktive versjonen på " + URL + "/#/entra og trykk steg 1 og 2, og stopp. Spør: «Hvor mange dører står fortsatt åpne?» Så steg 3–4: «Det er dere.» Humor: «Å stole på at eAdm tar alt, er som å bytte lås på hoveddøra og la kjellervinduet stå på gløtt.»");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Hoveddøra og bakdørene", "Vær obs på");
  const kol = [
    ["FaIdCard", "Med Entra-kobling", HEX.accent1, [
      ["Sluttdato i HRM er nøkkelen.", "Ingen sluttdato = ingen deaktivering."],
      ["Du sperrer ikke i Entra selv.", "Noe galt med kontoen? Sak til IT i Pureservice."],
      ["Feil i HRM blir feil i Entra.", "Rett i kilden, ikke i Entra."],
      ["Lokale roller lever videre.", "Deaktivert ≠ ryddet."],
      ["Akutt slutt?", "Leder melder til IT i Pureservice straks."],
    ]],
    ["FaKey", "Uten Entra-kobling", HEX.accent2, [
      ["Ingen automatikk.", "Sluttdatoen i HRM når aldri hit – du stenger, hver gang."],
      ["Stå på sjekklisten.", "Systemet må med i sluttrutinen."],
      ["Bakdører og gjester.", "Lokale admin-, test- og leverandørkontoer er ikke i HRM."],
      ["Oftere gjennomgang.", "Sammenlign brukerlista med HRM minst to ganger i året."],
      ["Mål:", "koble til Entra der det er mulig."],
    ]],
  ];
  const cw = (W - 2 * M - 0.4) / 2;
  for (let k = 0; k < 2; k++) {
    const [ik, t, f, punkter] = kol[k], x = M + k * (cw + 0.4);
    kort(s, x, 1.75, cw, 4.85, HEX.lt2, `obs-${k + 1}`);
    await ikonSirkel(s, ik, x + 0.3, 1.95, 0.75, f, "FFFFFF", `obs-${k + 1}`);
    tekst(s, t, { x: x + 1.25, y: 1.95, w: cw - 1.5, h: 0.75, fontSize: 22, bold: true, color: C.accent1, fontFace: THEME.headFontFace, valign: "middle" });
    tekst(s, punkter.map(([a, b], i) => [
      { text: a + " ", options: { bold: true, color: C.accent1 } },
      { text: b, options: { breakLine: i < punkter.length - 1 } },
    ]).flat(), { x: x + 0.3, y: 2.9, w: cw - 0.6, h: 3.55, fontSize: 18, paraSpaceAfter: 12 });
  }
  s.addNotes("Nevn bare tre: ingen sluttdato i HRM = ingen deaktivering, lokale roller lever videre, og bakdørene som eAdm aldri rører.");

  s = innhold("3 Hoveddøra og bakdørene", "Rom 3 · Hjemmelekse", "Seks spørsmål du må kunne svare på for ditt system");
  const spm = [
    "Logger brukerne inn med kommunekontoen (Entra), eller har systemet egne kontoer?",
    "Gis rollene via Entra-grupper eller i selve fagsystemet?",
    "Hvem eier gruppene, og hvem kan legge folk inn i dem?",
    "Finnes det lokale kontoer ved siden av – admin, nød, leverandør eller test?",
    "Hva skjer i systemet når eAdm deaktiverer kontoen i Entra?",
    "Hvordan får du vite at noen har fått sluttdato i HRM, hvis systemet ikke er koblet?",
  ];
  spm.forEach((t, i) => {
    const x = M + (i % 2) * 6.15, y = 1.85 + Math.floor(i / 2) * 1.35;
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x, y, w: 0.65, h: 0.65, fill: { color: C.accent3 }, line: { type: "none" }, color: C.text1, fontSize: 20, bold: true, align: "center", valign: "middle", margin: 0, objectName: `hjemme-${i + 1}` });
    tekst(s, t, { x: x + 0.85, y: y - 0.1, w: 5.1, h: 1.1, fontSize: 17 });
  });
  tekst(s, "Svarene hører hjemme i tilgangsdokumentasjonen i kvalitetssystemet.", { x: M, y: 6.05, w: 11, h: 0.4, fontSize: 15, italic: true, color: C.accent5 });
  s.addNotes("Ikke les alle. «Dette må dere kunne svare på for deres system – svarene går inn i dokumentasjonen.» Overgang: «Nå går vi inn i verkstedet og ser hvordan en sak fra Pureservice blir til en tilgang.»");

  /* ============ Rom 4: Verkstedet ============ */
  pres.addSection({ title: "4 Tilgangsverkstedet" });
  s = innhold("4 Tilgangsverkstedet", "Rom 4 · Tilgangsverkstedet", "Fra Pureservice-sak til ferdig tilgang");
  flyt(s, ["Sak i Pureservice", "Kontroll", "Bruker", "Rolle + sak + sluttdato", "Lukk saken", "Logg"], M, 1.75, W - 2 * M, 0.7, [HEX.accent1], ["FFFFFF"], "verk-flyt", 15);
  const saker = [
    ["FaUserPlus", "Sak 48213 · Siri Sykepleier", "Ny ansatt", "Registrert i HRM – kommunekontoen kommer fra eAdm. Du gir standardrollen «Sykepleier» med tofaktor og saksnummer.", HEX.accent1],
    ["FaCut", "Sak 48240 · Anne Andersen", "Arbeidsdeling", "Ber om både Leverandørregister og Anvisning. Systemet sier nei. Send saken tilbake til lederen i Pureservice.", HEX.accent2],
    ["FaUserMinus", "Sak 48236 · Lars Lærer", "Slutter", "Sluttdato satt i HRM, og eAdm deaktiverer Entra. Du fjerner rollene og stenger Skolesekken – den er ikke koblet.", HEX.accent5],
  ];
  const sw = (W - 2 * M - 2 * 0.35) / 3;
  for (let i = 0; i < 3; i++) {
    const [ik, t, u, b, f] = saker[i], x = M + i * (sw + 0.35);
    kort(s, x, 2.8, sw, 3.35, HEX.lt2, `sak-${i + 1}`);
    await ikonSirkel(s, ik, x + 0.3, 3.05, 0.8, f, "FFFFFF", `sak-${i + 1}`);
    tekst(s, u, { x: x + 1.3, y: 3.05, w: sw - 1.5, h: 0.4, fontSize: 14, bold: true, color: C.accent2 });
    tekst(s, t, { x: x + 1.3, y: 3.42, w: sw - 1.5, h: 0.5, fontSize: 16, bold: true, color: C.accent1 });
    tekst(s, b, { x: x + 0.3, y: 4.1, w: sw - 0.6, h: 1.95, fontSize: 15 });
  }
  tekst(s, [{ text: "Live-demo i øvingssystemet Nøkkelhuset: ", options: { bold: true } }, { text: URL + "/#/verkstedet" }], { x: M, y: 6.4, w: 11, h: 0.4, fontSize: 14, color: C.accent5 });
  s.addNotes("6 min. Nøkkelhuset er et oppdiktet øvingssystem; stegene er de samme som i de ekte systemene. Bytt gjerne til nettversjonen (" + URL + "/#/verkstedet) og gjør sakene live:\n• Sak 48213 Siri (2 min): «Opprett bruker fra saken» → vis at tofaktor er påkrevd → gi Sykepleier i Omsorgsjournalen. «Nå lukker jeg saken i Pureservice og skriver hva jeg gjorde.»\n• Sak 48240 Anne (1 min): prøv å gi Leverandørregister – arbeidsdelingen stopper deg. Trykk «Send tilbake».\n• Sak 48236 Lars (1 min): «Deaktiver». Pek på meldingen: eAdm tar Entra, men Skolesekken er ikke koblet.\n• Dokumentasjon (1,5 min): fanen viser de fem punktene fra arkivforskrifta, laget automatisk.");

  s = innhold("4 Tilgangsverkstedet", "Rom 4 · Tilgangsverkstedet", "Slik ser dokumentasjonen ut");
  const dok = [
    ["Roller", "Omsorgsjournalen, Kroner & Øre og Skolesekken – med rollene i hver, og hvordan brukerne logger inn."],
    ["Hvem har tilgang", "Hver aktiv bruker med rollene sine og saksnummeret fra Pureservice."],
    ["Tildeling, endring, fjerning", "Leder melder i Pureservice · kontroll · tofaktor · sluttdato · slutt via HRM og eAdm · saken lukkes."],
    ["Uautorisert innsyn", "Minste privilegium, tofaktor, arbeidsdeling, egen admin-konto, revisjonslogg og årlig gjennomgang."],
    ["Ansvar", "Systemeier, systemansvarlig, nærmeste leder og arkiv/dokumentforvaltning."],
  ];
  dok.forEach(([t, b], i) => {
    const y = 1.8 + i * 0.93;
    kort(s, M, y, W - 2 * M, 0.8, i % 2 ? "FFFFFF" : HEX.lt2, `dok-${i + 1}`);
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: M + 0.15, y: y + 0.1, w: 0.6, h: 0.6, fill: { color: C.accent1 }, line: { type: "none" }, color: "FFFFFF", fontSize: 18, bold: true, align: "center", valign: "middle", margin: 0, objectName: `dok-nr-${i + 1}` });
    tekst(s, t, { x: M + 1.0, y, w: 3.2, h: 0.8, fontSize: 18, bold: true, color: C.accent1, valign: "middle" });
    tekst(s, b, { x: M + 4.3, y, w: W - 2 * M - 4.5, h: 0.8, fontSize: 15, valign: "middle" });
  });
  s.addNotes("«Har dere de fem punktene liggende i kvalitetssystemet for systemet deres i dag?» Humor: «Nøkkelhuset er det strengeste systemet i kommunen. Det har aldri gitt noen admin på Teams.» Overgang: «Da er dere klare for eksamen. Sju spørsmål – flertallet bestemmer.»");

  /* ============ Rom 5: Eksamen ============ */
  pres.addSection({ title: "5 Eksamen" });
  const QUIZ = [
    ["En ny sykepleier starter om en uke. Hvordan skal tilgangen bestilles?", ["Hun sender e-post til IT selv", "Nærmeste leder melder behovet i Pureservice", "Kollegaen ringer systemansvarlig", "Hun får låne Gunnars passord"], 1],
    ["Hva betyr «minste privilegium»?", ["Ledere får mest tilgang", "Gi bare den tilgangen som trengs for jobben", "Nyansatte får minst lønn", "At admin har minst å gjøre"], 1],
    ["Lars skal slutte. Hva er det viktigste lederen hans gjør?", ["Sender systemansvarlig en SMS", "Setter sluttdato i HRM – da deaktiverer eAdm kontoen i Entra", "Ber IT slette e-posten hans", "Ingenting – kontoen går ut av seg selv"], 1],
    ["eAdm har deaktivert Lars i Entra. Hva kan fortsatt være åpent?", ["Ingenting – integrasjonen tar alt", "Systemer med egne kontoer og roller i fagsystemene", "Bare e-posten", "Kantina"], 1],
    ["Hvor finner vi dokumentasjonen på hvem som ba om en tilgang, og hva som ble gjort?", ["I innboksen til systemansvarlig", "I saken i Pureservice og i revisjonsloggen", "I hukommelsen til Gunnar", "På en gul lapp"], 1],
    ["Hva skal en systemansvarlig kunne dokumentere i kvalitetssystemet?", ["Bare hvem som har admin", "Roller, hvem som har tilgang til hva, rutinene, hvordan innsyn hindres, og hvem som har ansvaret", "Passordene til alle brukerne", "Ingenting – det står jo i systemet"], 1],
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
      tekst(s, t, { x: x + 1.45, y, w: bw - 1.7, h: bh, fontSize: 20, valign: "middle" });
    });
    s.addNotes(`Riktig svar: ${BOKST[r]} – ${alt[r]}. «Rekk opp hånda for A … B … C … D.» Ca. 25 sekunder. Ved feil svar: le, forklar med én setning, gå videre.`);
  });

  s = innhold("5 Eksamen", "Eksamen · Fasit", "Seks av sju? Da er dere tilgangsmestere");
  QUIZ.forEach(([q, alt, r], i) => {
    const y = 1.75 + i * 0.66;
    s.addText(BOKST[r], { shape: pres.shapes.OVAL, x: M, y, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { type: "none" }, color: "FFFFFF", fontSize: 16, bold: true, align: "center", valign: "middle", margin: 0, objectName: `fasit-${i + 1}` });
    tekst(s, [{ text: `${i + 1}. `, options: { bold: true } }, { text: alt[r] }], { x: M + 0.7, y, w: 7.6, h: 0.5, fontSize: 15, valign: "middle" });
  });
  kort(s, 9.0, 1.75, W - M - 9.0, 4.5, HEX.accent3, "diplom");
  await ikonSirkel(s, "FaGraduationCap", 9.0 + (W - M - 9.0 - 1.3) / 2, 2.05, 1.3, HEX.accent1, "FFFFFF", "diplom");
  tekst(s, "Tilgangsmestere i Gran kommune", { x: 9.25, y: 3.55, w: W - M - 9.5, h: 1.0, fontSize: 22, bold: true, color: C.accent1, align: "center", fontFace: THEME.headFontFace });
  tekst(s, "Med diplomet følger retten til å spørre «Har du en sak i Pureservice på det?» – med et lurt smil.", { x: 9.25, y: 4.6, w: W - M - 9.5, h: 1.5, fontSize: 15, align: "center" });
  s.addNotes("Gratulér salen. Diplomet kan skrives ut fra nettversjonen. Spør: «Hva er det ene dere tar med dere tilbake til jobben i morgen?»");

  /* ============ Avslutning ============ */
  pres.addSection({ title: "Jukselappen" });
  s = pres.addSlide({ masterName: "Tittel mørk", sectionTitle: "Jukselappen" });
  tekst(s, "JUKSELAPPEN", { x: M, y: 0.5, w: 9, h: 0.35, fontSize: 13, bold: true, color: C.accent3, charSpacing: 1 });
  tekst(s, "Tre ting å ta med hjem", { x: M, y: 0.95, w: W - 2 * M, h: 0.9, fontSize: 40, bold: true, color: C.background1, fontFace: THEME.headFontFace });
  const hjem = [
    ["FaTicketAlt", "Alt starter med en sak i Pureservice", "Saksnummeret følger tilgangen, og saken lukkes med hva som ble gjort."],
    ["FaUserTie", "Sluttdato i HRM", "Leder setter den – eAdm deaktiverer Entra. Du rydder det integrasjonen ikke når."],
    ["FaArchive", "De fem punktene i kvalitetssystemet", "Roller · hvem har hva · rutinene · innsyn · ansvar. For alle systemer."],
  ];
  for (let i = 0; i < 3; i++) {
    const y = 2.15 + i * 1.3;
    await ikonSirkel(s, hjem[i][0], M, y, 0.95, HEX.accent3, HEX.accent1, `hjem-${i + 1}`);
    tekst(s, hjem[i][1], { x: M + 1.25, y: y - 0.02, w: 10.5, h: 0.5, fontSize: 24, bold: true, color: C.background1 });
    tekst(s, hjem[i][2], { x: M + 1.25, y: y + 0.48, w: 10.5, h: 0.5, fontSize: 17, color: C.accent4 });
  }
  tekst(s, [{ text: "Riktig person · riktig tilgang · riktig tid – og spor av alt.", options: { bold: true, breakLine: true } }, { text: "Interaktiv versjon og jukselapp til utskrift: " + URL, options: { fontSize: 14, color: C.accent4 } }], { x: M, y: 6.1, w: W - 2 * M, h: 0.9, fontSize: 18, color: C.background1 });
  s.addNotes("1 min. Takk for innsatsen. «Gå tilbake til jobben med stort giv – og husk: har du en sak i Pureservice på det?» Jukselappen kan skrives ut fra nettversjonen.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("skrev", OUT);
})();
