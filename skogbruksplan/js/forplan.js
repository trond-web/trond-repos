// 🧮 Fôrplan for melkeku, sau og verpehøns: grovfôrlager (partier med fôrverdi), rasjon per fase (energi og protein)
// og fôrbudsjett fram til beiteslipp. Ligger i dyreholdet (S.skifteplan.dyrehold.forplan). Ingen DOM – testes i Node.
// Fôrverdier i FEm (fôrenheter melk), AAT og PBV (g) per kg tørrstoff (TS) for grovfôr, per kg fôr for kraftfôr.
// Behovstallene er typiske normtall for norske forhold, forenklet (melkeku ca. 600 kg, søye ca. 80 kg). De erstatter ikke
// en fôrplan fra rådgiver, men viser om grovfôret rekker, og omtrent hvor mye kraftfôr som trengs.
import { DYRESLAG } from './husdyr.js';

export const GROVFOR = {
  eng1: { navn: '1. slått, tidlig', fem: 0.9, aat: 82, pbv: 25 },
  eng2: { navn: '2. slått', fem: 0.86, aat: 80, pbv: 20 },
  sein: { navn: 'Sein slått / grovt gras', fem: 0.76, aat: 72, pbv: -10 },
  hoy: { navn: 'Høy', fem: 0.72, aat: 70, pbv: 0 },
  helsed: { navn: 'Helsæd (korn)', fem: 0.8, aat: 70, pbv: -30 },
};
export const KRAFTFOR = {
  ku: { navn: 'Kraftfôr til melkeku', fem: 1.05, aat: 115, pbv: 0, pris: 5.5 },
  sau: { navn: 'Kraftfôr til sau', fem: 1.0, aat: 95, pbv: 10, pris: 5.8 },
  hons: { navn: 'Fullfôr til verpehøns', pris: 5.5 },
};
export const STANDARD = {
  kgTsRundball: 280, // ca. 700 kg rundball med 40 % tørrstoff
  svinn: 5, // % svinn ved utfôring
  slipp: '05-20', innsett: '09-20', // beiteslipp og innsett (MM-DD)
  ku: { ytelse: 8500, beiteAndel: 50, maksKraftfor: 12 }, // kg EKM per ku og år; % av grovfôret fra beite i beitesesongen
  sau: { lamming: '04-25', lam: 1.9 },
  hons: { gPerDag: 118, silo: null, beholdning: null },
};

const r1 = (x) => Math.round(x * 10) / 10;
const dag = (iso) => new Date(`${iso}T12:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const md = (d) => iso(d).slice(5);
const leggTil = (d, n) => new Date(d.getTime() + n * 864e5);

export const tomForplan = () => ({ partier: [], kraftfor: {}, ku: {}, sau: {}, hons: {} });
export const nyttParti = (nyId, type = 'eng1') => ({ id: nyId ? nyId('fp') : `fp${Math.random().toString(36).slice(2, 9)}`, navn: '', type, antall: null, kgTs: null, fem: null, aat: null, pbv: null, til: '' });

// Innstillingene med standardverdier fylt inn.
export function innstillinger(fp = {}) {
  return {
    kgTsRundball: fp.kgTsRundball ?? STANDARD.kgTsRundball, svinn: fp.svinn ?? STANDARD.svinn, slipp: fp.slipp || STANDARD.slipp, innsett: fp.innsett || STANDARD.innsett,
    ku: { ...STANDARD.ku, ...Object.fromEntries(Object.entries(fp.ku || {}).filter(([, v]) => v != null && v !== '')) },
    sau: { ...STANDARD.sau, ...Object.fromEntries(Object.entries(fp.sau || {}).filter(([, v]) => v != null && v !== '')) },
    hons: { ...STANDARD.hons, ...Object.fromEntries(Object.entries(fp.hons || {}).filter(([, v]) => v != null && v !== '')) },
    kraftfor: Object.fromEntries(Object.entries(KRAFTFOR).map(([k, v]) => [k, { ...v, ...Object.fromEntries(Object.entries(fp.kraftfor?.[k] || {}).filter(([, x]) => x != null && x !== '')) }])),
  };
}

// Et grovfôrparti med verdier: egne analysetall går foran typetallene.
export function parti(p, inn = innstillinger()) {
  const t = GROVFOR[p.type] || GROVFOR.eng2; const v = (k) => (p[k] != null && p[k] !== '' ? Number(p[k]) : t[k]);
  const kgTs = p.kgTs != null && p.kgTs !== '' ? Number(p.kgTs) : inn.kgTsRundball;
  const antall = Number(p.antall) || 0;
  return { ...p, typeNavn: t.navn, fem: v('fem'), aat: v('aat'), pbv: v('pbv'), kgTsPer: kgTs, kgTs: antall * kgTs, femSum: antall * kgTs * v('fem'), analyse: ['fem', 'aat', 'pbv'].some((k) => p[k] != null && p[k] !== '') };
}

// Gjennomsnittlig fôrverdi for grovfôret et dyreslag får (partier merket for dyreslaget, ellers felles). Uten lager: 2. slått.
export function grovforKvalitet(fp, til, inn = innstillinger(fp)) {
  const alle = (fp?.partier || []).map((p) => parti(p, inn)).filter((p) => p.kgTs > 0);
  const egne = alle.filter((p) => p.til === til); const liste = egne.length ? egne : alle.filter((p) => !p.til);
  const ts = liste.reduce((s, p) => s + p.kgTs, 0);
  if (!ts) return { ...GROVFOR.eng2, standard: true };
  const snitt = (k) => liste.reduce((s, p) => s + p[k] * p.kgTs, 0) / ts;
  return { navn: liste.length === 1 ? liste[0].navn || liste[0].typeNavn : `${liste.length} partier`, fem: snitt('fem'), aat: snitt('aat'), pbv: snitt('pbv'), standard: false };
}

// Én fase: behov (FEm og AAT per dag), største grovfôropptak (kg TS) → grovfôr og kraftfôr per dag og balansen.
function rasjon({ navn, dager, femBehov, aatBehov, opptak, g, k, maksKraftfor = Infinity, begrensGrov = false }) {
  let grovTs = begrensGrov ? Math.min(opptak, femBehov / g.fem) : opptak;
  let kraftfor = Math.max(0, (femBehov - grovTs * g.fem) / k.fem);
  // For lite protein: bytt litt grovfôr mot kraftfôr (samme energi) når kraftfôret har mer AAT per FEm enn grovfôret.
  const aatMangel = aatBehov - (grovTs * g.aat + kraftfor * k.aat); const gevinst = k.aat - (g.aat * k.fem) / g.fem;
  // Bare ved merkbar mangel (over 3 %), og høyst en firedel av grovfôrenergien.
  if (aatMangel > aatBehov * 0.03 && gevinst > 10) { const ekstra = Math.min(aatMangel / gevinst, ((grovTs * g.fem) / k.fem) * 0.25); kraftfor += ekstra; grovTs -= (ekstra * k.fem) / g.fem; }
  const fem = grovTs * g.fem + kraftfor * k.fem; const aat = grovTs * g.aat + kraftfor * k.aat; const pbv = grovTs * g.pbv + kraftfor * k.pbv;
  const merknader = [];
  if (kraftfor > maksKraftfor) merknader.push(`Over ${maksKraftfor} kg kraftfôr per dag – bedre grovfôr gir sunnere vom og lavere kostnad.`);
  if (aat < aatBehov * 0.97) merknader.push(`For lite protein (AAT ${Math.round(aat)} av ${Math.round(aatBehov)} g) – bruk et kraftfôr med mer protein, eller grovfôr som er høstet tidligere.`);
  if (pbv < 0) merknader.push(`Negativ PBV (${Math.round(pbv)} g) – for lite nitrogen til vommikrobene. Gi grovfôr eller kraftfôr med høyere PBV.`);
  return { navn, dager, femBehov: r1(femBehov), aatBehov: Math.round(aatBehov), grovTs: r1(grovTs), kraftfor: r1(kraftfor), fem: r1(fem), aat: Math.round(aat), pbv: Math.round(pbv), merknader };
}

// Opptak av grovfôr øker med kvaliteten (fôrverdi per kg TS).
const kuOpptak = (g) => Math.max(9, Math.min(16, 12.5 + (g.fem - 0.86) * 20));

// Rasjonene per fase. Melkeku: ytelse fordelt på 305 dager laktasjon (tidlig 125 %, midt 100 %, sein 75 % av snittet)
// og 60 dager tørrperiode. Sau: vedlikehold, siste 6 uker av drektigheten og laktasjon fram til beiteslipp.
export function rasjoner(fp = {}) {
  const inn = innstillinger(fp); const ut = {};
  const gk = grovforKvalitet(fp, 'ku', inn); const kk = inn.kraftfor.ku;
  const snitt = (Number(inn.ku.ytelse) || 0) / 305;
  const lakt = (navn, dager, f) => { const ekm = snitt * f; return rasjon({ navn: `${navn} (${Math.round(ekm)} kg EKM)`, dager, femBehov: 5 + 0.45 * ekm, aatBehov: 350 + 48 * ekm, opptak: kuOpptak(gk), g: gk, k: kk, maksKraftfor: inn.ku.maksKraftfor }); };
  ut.ku = { grovfor: gk, kraftfor: kk, faser: [lakt('Tidlig laktasjon', 100, 1.25), lakt('Midt i laktasjonen', 100, 1), lakt('Sein laktasjon', 105, 0.75),
    rasjon({ navn: 'Tørrperiode', dager: 60, femBehov: 7, aatBehov: 650, opptak: 11, g: gk, k: kk, begrensGrov: true })] };
  const gs = grovforKvalitet(fp, 'sau', inn); const ks = inn.kraftfor.sau; const lam = Number(inn.sau.lam) || 1.9;
  ut.sau = { grovfor: gs, kraftfor: ks, faser: [
    rasjon({ navn: 'Vedlikehold (høst og vinter)', dager: null, femBehov: 0.75, aatBehov: 60, opptak: 1.4, g: gs, k: ks, begrensGrov: true }),
    rasjon({ navn: 'Siste 6 uker før lamming', dager: 42, femBehov: 0.9 + 0.17 * lam, aatBehov: 60 + 30 * lam, opptak: 1.5, g: gs, k: ks }),
    rasjon({ navn: `Laktasjon (${String(lam).replace('.', ',')} lam)`, dager: null, femBehov: 1.6 + 0.3 * lam, aatBehov: 120 + 45 * lam, opptak: 2.4, g: gs, k: ks }),
  ] };
  ut.hons = { gPerDag: Number(inn.hons.gPerDag) || 118, kraftfor: inn.kraftfor.hons };
  return ut;
}

// Antall dyr fra dyreholdet.
export function antallDyr(dh) {
  const sum = (slag) => (dh?.dyr || []).filter((r) => r.slag === slag).reduce((s, r) => s + (Number(r.antall) || 0), 0);
  return { ku: sum('melkeku'), sau: sum('sau'), hons: sum('verpehone') };
}
export const harForplan = (dh) => { const a = antallDyr(dh); return a.ku > 0 || a.sau > 0 || a.hons > 0; };

const iPeriode = (m, fra, til) => (fra <= til ? m >= fra && m < til : m >= fra || m < til);
// Fôr per dag for hele besetningen på en gitt dato: { grovTs, kraft: { ku, sau, hons } } (kg).
function perDag(d, inn, ras, n) {
  const m = md(d); const ute = iPeriode(m, inn.slipp, inn.innsett);
  let grovTs = 0; const kraft = { ku: 0, sau: 0, hons: 0 };
  if (n.ku) {
    // Kalvingen spres over året: snittet av fasene vektet med lengden.
    const fa = ras.ku.faser; const tot = fa.reduce((s, f) => s + f.dager, 0);
    const g = fa.reduce((s, f) => s + f.grovTs * f.dager, 0) / tot; const k = fa.reduce((s, f) => s + f.kraftfor * f.dager, 0) / tot;
    grovTs += n.ku * g * (ute ? 1 - (Number(inn.ku.beiteAndel) || 0) / 100 : 1); kraft.ku = n.ku * k;
  }
  if (n.sau && !ute) {
    const l = dag(`2000-${inn.sau.lamming}`); const fd = md(leggTil(l, -42));
    const fase = iPeriode(m, inn.sau.lamming, inn.slipp) ? ras.sau.faser[2] : iPeriode(m, fd, inn.sau.lamming) ? ras.sau.faser[1] : ras.sau.faser[0];
    grovTs += n.sau * fase.grovTs; kraft.sau = n.sau * fase.kraftfor;
  }
  if (n.hons) kraft.hons = (n.hons * ras.hons.gPerDag) / 1000;
  return { grovTs, kraft };
}

// Neste beiteslipp etter en dato.
export function nesteSlipp(fra, inn) { const d = dag(`${iso(fra).slice(0, 4)}-${inn.slipp}`); return d > fra ? d : dag(`${Number(iso(fra).slice(0, 4)) + 1}-${inn.slipp}`); }

// Fôrbudsjett fra lagerdatoen til neste beiteslipp (og et helt år per måned). idag: 'ÅÅÅÅ-MM-DD'.
export function forbudsjett(dh, { idag = iso(new Date()) } = {}) {
  const fp = dh?.forplan || {}; const inn = innstillinger(fp); const ras = rasjoner(fp); const n = antallDyr(dh);
  const start = dag(fp.lagerDato || idag); const slipp = nesteSlipp(start, inn);
  const partier = (fp.partier || []).map((p) => parti(p, inn));
  const lager = partier.reduce((s, p) => s + p.kgTs, 0) * (1 - inn.svinn / 100);
  let brukt = 0; let tomDato = null; const kraft = { ku: 0, sau: 0, hons: 0 }; let behovTs = 0;
  for (let d = start; d < slipp; d = leggTil(d, 1)) {
    const x = perDag(d, inn, ras, n); behovTs += x.grovTs; for (const k in kraft) kraft[k] += x.kraft[k];
    brukt += x.grovTs; if (!tomDato && brukt > lager) tomDato = iso(d);
  }
  const balanse = lager - behovTs;
  // Måned for måned, ett år fra lagerdatoen.
  const maaneder = [];
  for (let i = 0; i < 12; i++) {
    const a = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1, 12)); const b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 1, 12));
    const m = { maaned: iso(a).slice(0, 7), grovTs: 0, ku: 0, sau: 0, hons: 0 };
    for (let d = a; d < b; d = leggTil(d, 1)) { const x = perDag(d, inn, ras, n); m.grovTs += x.grovTs; m.ku += x.kraft.ku; m.sau += x.kraft.sau; m.hons += x.kraft.hons; }
    maaneder.push(m);
  }
  const aar = maaneder.reduce((s, m) => ({ grovTs: s.grovTs + m.grovTs, ku: s.ku + m.ku, sau: s.sau + m.sau, hons: s.hons + m.hons }), { grovTs: 0, ku: 0, sau: 0, hons: 0 });
  const kost = { ku: aar.ku * inn.kraftfor.ku.pris, sau: aar.sau * inn.kraftfor.sau.pris, hons: aar.hons * inn.kraftfor.hons.pris };
  // Hønsefôr i silo: dager til tom.
  const honsDag = n.hons ? (n.hons * ras.hons.gPerDag) / 1000 : 0;
  const silo = inn.hons.beholdning != null && honsDag ? { dager: Math.floor(Number(inn.hons.beholdning) / honsDag), tom: iso(leggTil(start, Math.floor(Number(inn.hons.beholdning) / honsDag))), perDag: r1(honsDag), fyllKg: inn.hons.silo ? Math.max(0, Number(inn.hons.silo) - Number(inn.hons.beholdning)) : null } : null;
  return {
    n, inn, ras, partier, start: iso(start), slipp: iso(slipp), dager: Math.round((slipp - start) / 864e5),
    lagerTs: Math.round(lager), behovTs: Math.round(behovTs), balanse: Math.round(balanse), rekker: balanse >= 0, tomDato,
    rundballer: { lager: partier.reduce((s, p) => s + (Number(p.antall) || 0), 0), mangler: balanse < 0 ? Math.ceil(-balanse / (inn.kgTsRundball * (1 - inn.svinn / 100))) : 0 },
    kraftTilSlipp: { ku: Math.round(kraft.ku), sau: Math.round(kraft.sau), hons: Math.round(kraft.hons) },
    maaneder: maaneder.map((m) => ({ ...m, grovTs: Math.round(m.grovTs), ku: Math.round(m.ku), sau: Math.round(m.sau), hons: Math.round(m.hons) })),
    aar: { grovTs: Math.round(aar.grovTs), ku: Math.round(aar.ku), sau: Math.round(aar.sau), hons: Math.round(aar.hons) },
    kostnad: { ...Object.fromEntries(Object.entries(kost).map(([k, v]) => [k, Math.round(v)])), sum: Math.round(kost.ku + kost.sau + kost.hons) },
    silo,
  };
}

// Kontrollpunkter (samme format som kontrollerHusdyr i husdyr.js).
export function kontrollerForplan(dh, { idag } = {}) {
  if (!harForplan(dh)) return [];
  const b = forbudsjett(dh, { idag }); const ut = [];
  const push = (nivaa, tittel, tekst) => ut.push({ nivaa, tema: 'husdyr', tittel, tekst, skifteId: null, kilde: 'forplan' });
  const dm = (x) => `${Number(x.slice(8, 10))}.${Number(x.slice(5, 7))}.`;
  if (b.partier.length && b.behovTs > 0 && !b.rekker) push('avvik', `Grovfôret rekker ikke til beiteslipp (${dm(b.slipp)})`, `Lageret er tomt rundt ${dm(b.tomDato)}. Det mangler ca. ${Math.round(-b.balanse / 100) / 10} tonn tørrstoff (ca. ${b.rundballer.mangler} rundballer). Kjøp grovfôr i tide, eller juster rasjonen.`);
  for (const [dyr, navn] of [['ku', 'melkekyrne'], ['sau', 'sauene']]) {
    if (!b.n[dyr]) continue;
    const typer = (x) => (/^For lite protein/.test(x) ? 'for lite protein (AAT)' : /^Negativ PBV/.test(x) ? 'negativ PBV' : 'mye kraftfôr');
    const faser = b.ras[dyr].faser.filter((f) => f.merknader.length);
    const m = [...new Set(faser.flatMap((f) => f.merknader.map(typer)))];
    if (m.length) push('varsel', `Fôrrasjonen til ${navn}: ${m.join(', ')}`, `Gjelder ${faser.map((f) => f.navn.split(' (')[0].toLowerCase()).join(', ')}. Se rasjonen under Fôr og beite › Fôrplan.`);
  }
  if (b.silo && b.silo.dager <= 7) push('varsel', `Hønsefôret i siloen er tomt om ${b.silo.dager} dager`, `Forbruket er ca. ${b.silo.perDag} kg per dag. Bestill fôr nå.`);
  return ut;
}

export const FORPLAN_DYR = ['melkeku', 'sau', 'verpehone'].map((id) => ({ id, ...DYRESLAG[id] }));
