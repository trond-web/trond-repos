// Kamerarelaskop – beregningene (ingen DOM, kan testes i Node). Visningen: relaskop-kamera-ui.js.
//
// Vinkeltelling etter Bitterlich: et tre er «inne» når stammen i brysthøyde ser bredere ut enn en fast vinkel α, der
// sin(α/2) = √BAF / 100 (BAF = relaskopfaktoren i m²/ha). BAF 1 gir α ≈ 1,15°, BAF 2 ≈ 1,62°, BAF 4 ≈ 2,29°.
// I hellende terreng smalnes båndet med cos(helning), slik speilrelaskopet gjør, så grunnflaten gjelder per hektar
// horisontalt areal. Kameraet er et vanlig (rektilineært) objektiv: en vinkel v blir 2·f·tan(v/2) piksler, der f er
// brennvidden i piksler. Nettleseren oppgir ikke synsfeltet, så f kalibreres én gang per telefon: sikt på noe med kjent
// bredde på kjent avstand og juster båndet til det er like bredt. Kalibreringen lagres som f / bildebredde.
export const GRAD = Math.PI / 180;
export const STANDARD_FN = 1.07; // f / bildebredde for et typisk hovedkamera i stående format (≈ 50° vannrett synsfelt)
export const SEKTORER = 72; // 5° per sektor i kompassringen
export const SAMME_TRE_GRAD = 2.5; // to tellinger nærmere enn dette i retning er trolig samme tre

// Båndvinkelen (radianer) for relaskopfaktoren.
export const vinkel = (baf) => 2 * Math.asin(Math.sqrt(Math.max(0, Number(baf) || 0)) / 100);
// Helningskorreksjon: siktelinjens helning (grader, + opp, − ned) gir smalere bånd.
export const helningsfaktor = (helningGrad) => Math.cos(Math.min(60, Math.abs(Number(helningGrad) || 0)) * GRAD);
// Båndbredden i skjermpiksler. fn = f / videobredde, vb = videobredde (px), skala = skjermpiksler per videopiksel,
// zoom = forstørrelse i visningen.
export function bandPx({ baf, fn = STANDARD_FN, vb, skala = 1, zoom = 1, helning = 0 }) {
  const v = vinkel(baf) * helningsfaktor(helning);
  return 2 * fn * vb * Math.tan(v / 2) * skala * zoom;
}
// Skala for et bilde som fyller et element med object-fit: cover.
export const dekkSkala = (vb, vh, eb, eh) => (vb > 0 && vh > 0 ? Math.max(eb / vb, eh / vh) : 1);
// Kalibrering: objektet (bredde m, avstand m) dekker p skjermpiksler → fn.
export function kalibrer({ bredde, avstand, px, vb, skala = 1, zoom = 1 }) {
  const b = Number(bredde); const a = Number(avstand); const p = Number(px);
  if (!(b > 0 && a > 0 && p > 0 && vb > 0)) return null;
  const halv = Math.atan(b / (2 * a)); // halve vinkelen objektet dekker
  const fn = p / (2 * Math.tan(halv) * skala * zoom * vb);
  return fn > 0.3 && fn < 6 ? fn : null; // utenfor dette er det trolig feil avstand eller bredde
}
// Synsfeltet (grader, vannrett i bildet) som fn tilsvarer – vises i kalibreringen.
export const synsfelt = (fn) => (2 * Math.atan(0.5 / fn)) / GRAD;

// Retning og helning for kameraet på baksiden av telefonen, fra DeviceOrientation (alpha, beta, gamma i grader, W3C:
// Z-X'-Y''). Kamerets sikteretning er −z i telefonens koordinater; i verden er x øst, y nord og z opp. Retningen er
// bare relativ på telefoner som ikke gir absolutt kompass – det holder for ringen, som bare skal vise hva du har dekket.
export function orientering(e) {
  if (!e || !Number.isFinite(e.alpha) || !Number.isFinite(e.beta)) return null;
  const a = e.alpha * GRAD; const b = e.beta * GRAD; const g = (Number(e.gamma) || 0) * GRAD;
  const vx = -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g));
  const vy = Math.cos(a) * Math.sin(b) * Math.cos(g) - Math.sin(a) * Math.sin(g);
  const vz = -Math.cos(b) * Math.cos(g);
  return { retning: ((Math.atan2(vx, vy) / GRAD) % 360 + 360) % 360, helning: Math.asin(Math.max(-1, Math.min(1, vz))) / GRAD };
}

// Dekning av sirkelen: sektorene du har pekt mot.
export const nyDekning = () => new Array(SEKTORER).fill(false);
export function merk(dekning, grad) { if (grad == null) return dekning; dekning[Math.floor((((grad % 360) + 360) % 360) / (360 / SEKTORER)) % SEKTORER] = true; return dekning; }
// Fyller også sektorene mellom to målinger (sensoren kan hoppe når du snur deg fort). Store hopp (> 45°) er trolig
// støy fra kompasset og fylles ikke.
export function merkSpenn(dekning, fra, til) {
  if (til == null) return dekning; if (fra == null) return merk(dekning, til);
  let d = ((til - fra) % 360 + 540) % 360 - 180; if (Math.abs(d) > 45) return merk(dekning, til);
  const steg = Math.sign(d) * 2; for (let x = 0; Math.abs(x) < Math.abs(d); x += steg) merk(dekning, fra + x);
  return merk(dekning, til);
}
export const dekketGrad = (dekning) => Math.round((dekning.filter(Boolean).length * 360) / SEKTORER);
const diff = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.min(d, 360 - d); };
// Er det talt et tre i nesten samme retning? (gir et varsel – kanskje samme tre)
export const nesteTre = (tellinger, grad) => (grad == null ? null : tellinger.find((t) => t.retning != null && diff(t.retning, grad) < SAMME_TRE_GRAD) || null);

// ---------- Høydemåler (prinsippet i en Suunto-høydemåler) ----------
// Du sikter med trådkorset midt i bildet mot rotfoten og toppen. Vinklene er siktelinjens helning (grader, + opp) fra
// orientering(). Med vannrett avstand d er høyden d · (tan(topp) − tan(rot)) – det gjelder også når du står høyere
// eller lavere enn treet. To måter å få avstanden på:
//   'avstand'  kjent avstand målt eller skrittet langs bakken til stammen. Den rettes til vannrett ut fra vinkelen til
//              rotfoten og øyehøyden, så det stemmer også i bratt terreng.
//   'oye'      øyehøyde: telefonen holdes i kjent høyde over bakken, og avstanden regnes fra vinkelen ned til rotfoten
//              (d = øyehøyde / tan(−rot)). Bare på flat mark – grovere, men uten oppmåling.
export const HOYDE = { avstand: 15, oyehoyde: 1.6, minH: 1.3, maksH: 60 };
const tan = (g) => Math.tan(g * GRAD);
export function vannrettAvstand({ modus = 'avstand', avstand = HOYDE.avstand, oyehoyde = HOYDE.oyehoyde, rot }) {
  if (!Number.isFinite(rot)) return null;
  if (modus === 'oye') { const e = Number(oyehoyde); if (!(e > 0) || rot > -3) return null; return e / tan(-rot); } // for flatt sikte gir ingen avstand
  const s = Number(avstand); if (!(s > 0)) return null;
  // Avstanden s er langs bakken fra føttene til stammen. Rotfoten ligger d·tan(rot) under/over øyet, og øyet er e over
  // bakken, så s² = d² + (d·tan(rot) + e)². Løst for d (vannrett avstand).
  const e = Number(oyehoyde) > 0 ? Number(oyehoyde) : HOYDE.oyehoyde; const k = tan(rot);
  const a = 1 + k * k; const bb = 2 * k * e; const c = e * e - s * s; const disk = bb * bb - 4 * a * c;
  return disk > 0 ? Math.max(0.5, (-bb + Math.sqrt(disk)) / (2 * a)) : s;
}
// Høyden på ett tre, eller { feil } når vinklene ikke henger sammen.
export function treHoyde({ rot, topp, ...a }) {
  if (!Number.isFinite(rot) || !Number.isFinite(topp)) return { feil: 'Sikt på både rotfoten og toppen.' };
  if (topp <= rot + 2) return { feil: 'Toppen må ligge høyere i bildet enn rotfoten.' };
  if (topp > 85 || rot < -80) return { feil: 'Vinkelen er for bratt – gå lenger fra treet.' };
  const d = vannrettAvstand({ ...a, rot });
  if (d == null) return { feil: a.modus === 'oye' ? 'Rotfoten må ligge minst 3° under deg – bruk kjent avstand i stedet.' : 'Skriv inn avstanden til treet.' };
  const h = d * (tan(topp) - tan(rot));
  if (!(h >= HOYDE.minH && h <= HOYDE.maksH)) return { feil: `Fikk ${Math.round(h * 10) / 10} m – sjekk avstanden og sikt på nytt.` };
  // Råd: best nøyaktighet når toppvinkelen er 30–55°. Står du for nær eller for langt unna, sier vi fra.
  const rad = topp > 60 ? 'Du står nær treet – lenger unna gir sikrere toppvinkel.' : topp < 15 ? 'Du står langt unna – gå nærmere hvis du ikke ser toppen tydelig.' : null;
  return { hoyde: Math.round(h * 10) / 10, avstand: Math.round(d * 10) / 10, rad };
}
// Overhøyden i prøvepunktet: snittet av de målte (grøvste) trærne.
export const snittHoyde = (liste) => { const h = (liste || []).map(Number).filter((x) => x > 0); return h.length ? Math.round((h.reduce((a, x) => a + x, 0) / h.length) * 10) / 10 : null; };
// Jevner ut helningen: snittet av målingene de siste ms millisekundene (sensoren skjelver litt).
export function jevnHelning(hist, naa, ms = 250) { const x = hist.filter((p) => naa - p.t <= ms); return x.length ? x.reduce((a, p) => a + p.v, 0) / x.length : null; }
