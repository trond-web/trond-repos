// Lager Lekestue-manus.docx fra notatene i index.html.
// Bruk: hent NOTATER, ROM og QUIZ fra siden til manus.json (se README), så: node lag-manus.js manus.json Lekestue-manus.docx
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle, LevelFormat, AlignmentType, Footer, PageNumber } = require("docx");
const d = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const N = d.N, Q = d.Q;
const URL = "lekestue-gran-production.up.railway.app";
const TEAL = "12595B", KORALL = "E4572E", FONT = "Calibri";

// HTML-light (<b>, <i>, <u>) to runs
function runs(html, base = {}) {
  const out = []; let b = false, i = false;
  const deler = html.replace(/&nbsp;/g, " ").split(/(<\/?[biu]>)/);
  for (const p of deler) {
    if (p === "<b>") b = true; else if (p === "</b>") b = false;
    else if (p === "<i>") i = true; else if (p === "</i>") i = false;
    else if (/^<\/?u>$/.test(p)) continue;
    else if (p) out.push(new TextRun({ text: p.replace(/<[^>]+>/g, ""), bold: b || base.bold, italics: i || base.italics, color: base.color }));
  }
  return out;
}
const p = (children, opt = {}) => new Paragraph({ children, spacing: { after: 80 }, ...opt });
const etikett = (t, farge) => new TextRun({ text: t + " ", bold: true, color: farge || TEAL });

const REKKE = ["forside", "garderoben", "nokkelknippet", "entra", "verkstedet", "eksamen", "jukselapp"];
const ROMNR = { garderoben: "Rom 1", nokkelknippet: "Rom 2", entra: "Rom 3", verkstedet: "Rom 4", eksamen: "Rom 5" };
const mm = m => `${m}:00`;
let start = 0; const tider = {};
for (const id of REKKE) { tider[id] = [start, start + N[id].min]; start += N[id].min; }

const kant = { style: BorderStyle.SINGLE, size: 4, color: "BFD8D7" };
const celle = (t, w, opt = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA }, borders: { top: kant, bottom: kant, left: kant, right: kant },
  shading: opt.fyll ? { type: ShadingType.CLEAR, fill: opt.fyll, color: "auto" } : undefined,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  children: [new Paragraph({ children: [new TextRun({ text: t, bold: opt.bold, color: opt.farge })] })],
});
const W = 9638; // A4 med 2 cm marger

const barn = [];
barn.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Lekestue Gran kommune")] }));
barn.push(p([new TextRun({ text: "Manus for presentatør – tilgangsstyring for systemansvarlige, 20 minutter", italics: true, color: "555555" })], { spacing: { after: 200 } }));
barn.push(p([etikett("Målet:"), new TextRun("at alle går herfra og lager en rutine for tilgangsstyring for systemet sitt – trygge og med stort giv.")]));
barn.push(p([etikett("Nettsiden:"), new TextRun(URL)]));
barn.push(p([etikett("Taster:"), new TextRun("PageDown/→ neste · PageUp/← forrige · F fullskjerm · M lyd av/på · X julestemning av/på · + / − tekststørrelse · P pause · B svart skjerm · 🔄 start på nytt før kurset.")], { spacing: { after: 200 } }));

barn.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Tidsplan")] }));
const cw = [1300, 3600, 1300, 3438];
barn.push(new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cw, rows: [
  new TableRow({ tableHeader: true, children: ["Klokka", "Rom", "Minutter", "Hovedpoeng"].map((t, i) => celle(t, cw[i], { bold: true, fyll: TEAL, farge: "FFFFFF" })) }),
  ...REKKE.map((id, n) => { const f = n % 2 ? undefined : "EEF6F5"; return new TableRow({ children: [
    celle(`${mm(tider[id][0])}–${mm(tider[id][1])}`, cw[0], { fyll: f }),
    celle(`${ROMNR[id] ? ROMNR[id] + " · " : ""}${N[id].tittel}`, cw[1], { bold: true, fyll: f }),
    celle(`${N[id].min} min`, cw[2], { fyll: f }),
    celle(N[id].mal.replace(/<[^>]+>/g, ""), cw[3], { fyll: f }),
  ] }); }),
] }));

for (const id of REKKE) {
  const n = N[id];
  barn.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: ["verkstedet", "eksamen"].includes(id), children: [new TextRun(`${ROMNR[id] ? ROMNR[id] + " · " : ""}${n.tittel}`)] }));
  barn.push(p([new TextRun({ text: `${n.min} min · klokka ${mm(tider[id][0])}–${mm(tider[id][1])}`, bold: true, color: KORALL })], { keepNext: true }));
  barn.push(p([etikett("Mål:"), ...runs(n.mal)], { keepNext: true }));
  barn.push(p([etikett("Si dette:")], { keepNext: true, spacing: { after: 40 } }));
  for (const s of n.si) barn.push(new Paragraph({ numbering: { reference: "kule", level: 0 }, spacing: { after: 60 }, keepNext: true, children: runs(s) }));
  if (n.sporr) barn.push(p([etikett("Spør salen:"), ...runs(n.sporr)], { spacing: { before: 80, after: 80 }, keepNext: true }));
  if (n.humor) barn.push(p([etikett("Humor:", KORALL), ...runs(n.humor, { italics: true })], { keepNext: true }));
  if (n.videre) barn.push(p([etikett("Videre:"), ...runs(n.videre)]));
  if (id === "eksamen") {
    barn.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Fasit")] }));
    const B = ["A", "B", "C", "D"], qw = [500, 5338, 3800];
    barn.push(new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: qw, rows: [
      new TableRow({ tableHeader: true, children: ["#", "Spørsmål", "Riktig svar"].map((t, i) => celle(t, qw[i], { bold: true, fyll: TEAL, farge: "FFFFFF" })) }),
      ...Q.map((q, i) => new TableRow({ cantSplit: true, children: [celle(String(i + 1), qw[0]), celle(q.q, qw[1]), celle(`${B[q.r]} – ${q.a[q.r]}`, qw[2], { bold: true })] })),
    ] }));
  }
}

barn.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Hvis tida tillater: ekstrarom")] }));
barn.push(p([new TextRun("Ekstrarommene ligger på forsiden av nettsiden og er ikke med i 20-minuttersløpet. Bruk dem til fordypning eller spørsmål:")]));
for (const id of ["rollespillet", "livetsgang", "bestillingsluka", "superhelt", "varrengjoring", "loggboka", "brannovelse"]) {
  if (!N[id]) continue;
  barn.push(new Paragraph({ numbering: { reference: "kule", level: 0 }, spacing: { after: 60 }, children: [new TextRun({ text: `${N[id].tittel.replace(/^\d+\.\s*/, "")} (${N[id].min} min): `, bold: true }), ...runs(N[id].mal)] }));
}

const doc = new Document({
  creator: "Lekestue Gran kommune", title: "Lekestue Gran kommune – manus",
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 48, bold: true, color: TEAL }, paragraph: { spacing: { before: 0, after: 60 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: TEAL }, paragraph: { spacing: { before: 360, after: 80 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "BFD8D7", space: 2 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: TEAL }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: "kule", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 500, hanging: 300 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Lekestue Gran kommune · manus · side ", color: "888888", size: 18 }), new TextRun({ children: [PageNumber.CURRENT], color: "888888", size: 18 })] })] }) },
    children: barn,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(process.argv[3], b); console.log("skrev", process.argv[3]); });
