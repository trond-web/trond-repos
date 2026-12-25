// Tekst fra PDF i nettleseren med PDF.js (Mozilla). Filen leses lokalt og sendes ikke noe sted.
// Linjene bygges fra posisjonen til tekstbitene, slik at tabellrader i et virkesoppgjør blir én linje.
// Egen kopi av npm-pakken pdfjs-dist@4.10.38 (js/vendor/KILDER.md) – ikke fra CDN.
export const PDFJS_URL = new URL('./vendor/pdfjs-4.10.38/pdf.min.mjs', import.meta.url).href;
export const PDFJS_WORKER = new URL('./vendor/pdfjs-4.10.38/pdf.worker.min.mjs', import.meta.url).href;
export const MAKS_SIDER = 20;
export const MAKS_BYTE = 15 * 1024 * 1024;

let pdfjs = null;
async function last() {
  if (!pdfjs) { pdfjs = await import(PDFJS_URL); pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; }
  return pdfjs;
}

// Tekstbiter (x, y, bredde, tekst) til linjer: samme y (± toleranse) blir én linje, sortert etter x.
export function biterTilLinjer(biter) {
  const rader = [];
  for (const b of biter.filter((x) => x.tekst.trim()).sort((p, q) => q.y - p.y || p.x - q.x)) {
    const r = rader.find((x) => Math.abs(x.y - b.y) <= Math.max(2, b.h * 0.4));
    if (r) r.biter.push(b); else rader.push({ y: b.y, biter: [b] });
  }
  return rader.sort((p, q) => q.y - p.y).map((r) => {
    const s = r.biter.sort((p, q) => p.x - q.x); let ut = ''; let slutt = null;
    for (const b of s) { if (slutt != null) ut += b.x - slutt > Math.max(3, b.h * 0.8) ? '   ' : b.x - slutt > 0.5 ? ' ' : ''; ut += b.tekst; slutt = b.x + b.w; }
    return ut.trim();
  });
}

// Gir { tekst, sider, harTekst }. Skannede PDF-er (bilder) har ingen tekst.
export async function pdfTekst(data) {
  const lib = await last();
  const doc = await lib.getDocument({ data, isEvalSupported: false }).promise;
  try {
    const linjer = []; const n = Math.min(doc.numPages, MAKS_SIDER);
    for (let i = 1; i <= n; i++) {
      const side = await doc.getPage(i); const innhold = await side.getTextContent();
      linjer.push(...biterTilLinjer(innhold.items.filter((x) => 'str' in x).map((x) => ({ tekst: x.str, x: x.transform[4], y: x.transform[5], w: x.width, h: Math.abs(x.transform[3]) || x.height || 10 }))));
      side.cleanup();
    }
    const tekst = linjer.join('\n');
    return { tekst, sider: doc.numPages, harTekst: tekst.replace(/\s/g, '').length > 40 };
  } finally { await doc.destroy(); }
}
