// Kart som PDF for utskrift: ett ark (A4 eller A3) med kartbildet (JPEG fra js/kartbilde-ui.js) i en ramme, og
// valgfritt tittel, målestokk (målestokkstall og strekmålestokk), tegnforklaring og nordpil, med koordinatsystem,
// kilder og dato i bunnen. Målestokken er ekte når arket skrives ut i 100 % (ikke «tilpass til side»).
// Ingen DOM – kan testes i Node. Tekst skrives med Helvetica (WinAnsi), som pdf-enkel.js.
import { pdfStreng, tekstBredde, rensTekst } from './pdf-enkel.js';
import { geoTilUtm } from './proj.js';

export const PAPIR = { A4: [210, 297], A3: [297, 420] }; // mm, stående
export const MALESTOKKER = [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000, 25000, 35000, 50000, 75000, 100000];
export const DPI = 200; // kartbildet: 200 punkter per tomme gir skarpt trykk uten for store filer
const MARG = 10; const PT = 72 / 25.4; // mm → punkt

// Arket og kartrammen (mm, origo nede til venstre). Rammen gir plass til tittel øverst og en stripe nederst med
// målestokk, tegnforklaring og nordpil – bare det som er valgt.
// Plassering av tegnforklaringen i kolonner: en overskrift står aldri alene nederst i en kolonne.
export function legendePlass(legende, kol) {
  for (let rader = Math.max(1, Math.ceil(legende.length / kol)); ; rader++) {
    const pos = []; let k = 0; let r = 0;
    for (const [i, l] of legende.entries()) {
      if (r >= rader || (l.type === 'overskrift' && r === rader - 1 && i < legende.length - 1)) { k++; r = 0; }
      pos.push({ k, r }); r++;
    }
    if (k < kol) return { rader, pos };
  }
}
export function oppsett({ papir = 'A4', liggende = false, tittel = '', legende = [], malestokk = true, nordpil = true } = {}) {
  const [a, b] = PAPIR[papir] || PAPIR.A4; const W = liggende ? b : a; const H = liggende ? a : b;
  const topp = tittel ? 14 : 0;
  const kol = liggende ? 4 : 3; const rader = legende.length ? legendePlass(legende, kol).rader : 0;
  const stripe = Math.max(malestokk || nordpil ? 16 : 0, legende.length ? 8 + rader * 4.6 : 0) + 7; // + bunntekst
  return { W, H, kol, ramme: { x: MARG, y: MARG + stripe, w: W - 2 * MARG, h: H - 2 * MARG - stripe - topp }, stripe, topp };
}
// Minste standard målestokk der ruta (meter) får plass i rammen (mm).
export function tilpassMalestokk(bredde, hoyde, ramme) {
  const trengs = Math.max(bredde / (ramme.w / 1000), hoyde / (ramme.h / 1000));
  return MALESTOKKER.find((m) => m >= trengs * 0.999) || Math.ceil(trengs / 10000) * 10000;
}
// Utsnittet i UTM for rammen: midt i ruta, i valgt målestokk, med pikselstørrelse for DPI.
export function kartUtsnitt(senter, ramme, malestokk, sone, dpi = DPI) {
  const [cx, cy] = geoTilUtm(senter[0], senter[1], sone);
  const bm = (ramme.w / 1000) * malestokk; const hm = (ramme.h / 1000) * malestokk;
  const bredde = Math.round((ramme.w / 25.4) * dpi); const hoyde = Math.round((ramme.h / 25.4) * dpi);
  const r = bm / bredde;
  return { sone, epsg: { 32: 25832, 33: 25833, 35: 25835 }[sone], opplosning: r, xmin: cx - bm / 2, xmax: cx + bm / 2, ymin: cy - hm / 2, ymax: cy + hm / 2, bredde, hoyde, piksler: bredde * hoyde, meterBredde: bm, meterHoyde: hm };
}
// Strekmålestokk: en rund lengde som tar 20–30 % av rammens bredde, delt i fire.
export function strekMalestokk(malestokk, rammeBredde) {
  const maal = (rammeBredde * 0.25 / 1000) * malestokk;
  const runde = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000];
  const meter = runde.reduce((a, x) => (Math.abs(x - maal) < Math.abs(a - maal) ? x : a), runde[0]);
  return { meter, mm: (meter / malestokk) * 1000, tekst: meter >= 1000 ? `${String(meter / 1000).replace('.', ',')} km` : `${meter} m` };
}
export const malestokkTekst = (m) => `1:${Math.round(m).toLocaleString('nb-NO').replace(/ /g, ' ')}`;

const n = (v) => +v.toFixed(2);
const farge = (rgb) => rgb.map((c) => n(c / 255)).join(' ');
const tekst = (str, x, y, s, fet = false) => `BT /${fet ? 'F2' : 'F1'} ${s} Tf ${n(x)} ${n(y)} Td ${pdfStreng(rensTekst(str))} Tj ET`;
const tekstB = (str, s, fet) => tekstBredde(rensTekst(str), s, fet);

// jpeg: Uint8Array, bilde: [bredde, hoyde] i piksler. legende: [{ rgb:[r,g,b], tekst, type: 'flate'|'linje'|'stiplet'|'overskrift', kant?:[r,g,b] }].
export function lagKartPdf({ jpeg, bilde, oppsett: o, tittel = '', undertittel = '', malestokk = null, visMalestokk = true, legende = [], legendeTittel = 'Tegnforklaring', nordpil = true, bunntekst = '', dokTittel = 'Kart' }) {
  const p = (mm) => n(mm * PT); const c = []; const R = o.ramme;
  // Kartbildet og rammen
  c.push(`q ${p(R.w)} 0 0 ${p(R.h)} ${p(R.x)} ${p(R.y)} cm /Im1 Do Q`);
  c.push(`0.15 0.15 0.15 RG 0.8 w ${p(R.x)} ${p(R.y)} ${p(R.w)} ${p(R.h)} re S`);
  // Tittel
  if (tittel) {
    c.push(`0.1 0.1 0.1 rg ${tekst(tittel, p(MARG), p(o.H - MARG - 7), 16, true)}`);
    if (undertittel) c.push(`0.35 0.35 0.35 rg ${tekst(undertittel, p(MARG), p(o.H - MARG - 12), 8.5)}`);
  }
  const bunnY = MARG + 7; // stripen begynner over bunnteksten
  let x = MARG;
  // Målestokk
  if (visMalestokk && malestokk) {
    const s = strekMalestokk(malestokk, R.w); const y = bunnY + 4; const del = s.mm / 4;
    for (let i = 0; i < 4; i++) c.push(`${i % 2 ? '1 1 1' : '0.1 0.1 0.1'} rg 0.1 0.1 0.1 RG 0.5 w ${p(x + i * del)} ${p(y)} ${p(del)} ${p(1.8)} re B`);
    c.push(`0.1 0.1 0.1 rg ${tekst('0', p(x) - 2, p(y - 3.4), 7)}`);
    c.push(tekst(s.tekst, p(x + s.mm) - tekstB(s.tekst, 7) / 2, p(y - 3.4), 7));
    c.push(tekst(`Målestokk ${malestokkTekst(malestokk)}`, p(x), p(y + 4), 9, true));
    x += Math.max(s.mm, 34) + 10;
  }
  // Nordpil (rutenettnord – kartet er i UTM) helt til høyre
  let hoyre = o.W - MARG;
  if (nordpil) {
    const cx = hoyre - 5; const y0 = bunnY + 2;
    c.push(`0.1 0.1 0.1 rg ${p(cx)} ${p(y0 + 9)} m ${p(cx - 3)} ${p(y0)} l ${p(cx)} ${p(y0 + 2.5)} l h f`);
    c.push(`0.1 0.1 0.1 RG 0.6 w 1 1 1 rg ${p(cx)} ${p(y0 + 9)} m ${p(cx + 3)} ${p(y0)} l ${p(cx)} ${p(y0 + 2.5)} l h B`);
    c.push(`0.1 0.1 0.1 rg ${tekst('N', p(cx) - tekstB('N', 9, true) / 2, p(y0 + 10.5), 9, true)}`);
    hoyre -= 14;
  }
  // Tegnforklaring i kolonner mellom målestokken og nordpila
  if (legende.length) {
    const bredde = hoyre - x; const kb = bredde / o.kol; const { pos } = legendePlass(legende, o.kol);
    const topp = bunnY + o.stripe - 7 - 2;
    c.push(`0.1 0.1 0.1 rg ${tekst(legendeTittel, p(x), p(topp - 3), 8, true)}`);
    legende.forEach((l, i) => {
      const { k, r } = pos[i]; const lx = x + k * kb; const ly = topp - 8 - r * 4.6;
      if (l.type === 'overskrift') { let t = rensTekst(l.tekst); const maks = (kb - 1) * PT; while (t.length > 3 && tekstB(t, 7, true) > maks) t = `${t.slice(0, -2)}…`; c.push(`0.1 0.1 0.1 rg ${tekst(t, p(lx), p(ly + 0.3), 7, true)}`); return; }
      if (l.type === 'linje' || l.type === 'stiplet') c.push(`q ${farge(l.rgb)} RG 1.4 w ${l.type === 'stiplet' ? '[3 2] 0 d' : ''} ${p(lx)} ${p(ly + 1.4)} m ${p(lx + 6)} ${p(ly + 1.4)} l S Q`);
      else c.push(`${farge(l.rgb)} rg ${farge(l.kant || [40, 40, 40])} RG 0.4 w ${p(lx)} ${p(ly)} ${p(6)} ${p(3)} re B`);
      let t = rensTekst(l.tekst); const maks = (kb - 9) * PT; while (t.length > 3 && tekstB(t, 7) > maks) t = `${t.slice(0, -2)}…`;
      c.push(`0.15 0.15 0.15 rg ${tekst(t, p(lx + 8), p(ly + 0.3), 7)}`);
    });
  }
  // Bunntekst: koordinatsystem, kilder, dato
  if (bunntekst) c.push(`0.4 0.4 0.4 rg ${tekst(bunntekst, p(MARG), p(MARG), 6.5)}`);
  const innhold = c.join('\n');
  // ---------- PDF ----------
  const W = p(o.W); const H = p(o.H);
  const obj = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${innhold.length} >>\nstream\n${innhold}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    null, // bildet (binært)
    `<< /Title ${pdfStreng(rensTekst(dokTittel))} /Producer (SkogIQ.ai) >>`,
  ];
  const deler = []; const pos = []; let len = 0;
  const legg = (s) => { const b = typeof s === 'string' ? latin(s) : s; deler.push(b); len += b.length; };
  legg('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj.forEach((o2, i) => {
    pos.push(len);
    if (o2 === null) { legg(`${i + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${bilde[0]} /Height ${bilde[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`); legg(jpeg); legg('\nendstream\nendobj\n'); }
    else legg(`${i + 1} 0 obj\n${o2}\nendobj\n`);
  });
  const xref = len;
  legg(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((x2) => `${String(x2).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const ut = new Uint8Array(len); let i = 0; for (const d of deler) { ut.set(d, i); i += d.length; }
  return ut;
}
// Strengene i PDF-en er rene byte (WinAnsi er allerede kodet som \ooo i pdfStreng).
function latin(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
