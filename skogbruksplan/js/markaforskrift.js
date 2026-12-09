// Markaforskriften (FOR-2021-09-10-2698, forskrift om skogbehandling og skogsdrift i Marka, Oslo og nærliggende
// kommuner). Hjemmel: skogbrukslova § 13. Gjelder i Marka slik den er avgrenset i markaloven § 2.
// Reglene her styrer tiltaksmotoren når planen ligger i Marka (eller når prinsippet «Marka» er valgt):
//  • § 3: hogstflater på høyst 30 daa (Gjelleråsmarka, Østmarka, Sørmarka, resten av Oslo, Asker og Bærum, og Nittedal
//    vest for rv. 4) eller 50 daa (resten av Marka). Hogd areal og ungskog under 2 m middelhøyde regnes som én flate
//    når det henger sammen og er over 2 daa. Lukkede hogster omfattes ikke av arealgrensene.
//  • § 4: frøtre-, skjerm-, småflate-, kant- eller gjennomhogst der gjenstående trær står stabilt og naturlig
//    foryngelse er god nok. Ikke planting på stier, løyper, setervoller og innmark. Markberedning som gir sammenhengende
//    striper eller plogfurer krever løyve fra kommunen.
//  • § 5: plantevernmidler er ikke tillatt (unntak etter løyve på gras- og urterik mark).
//  • § 6: terrengtransport – unngå skader, ikke kjør på stier, løyper og kulturhistoriske hesteveier; reparer skader raskt.
//  • § 7: all planlagt hogst skal godkjennes av kommunen (skjema LDIR-900). Godkjenningen faller bort etter 2 år.
// Regelsettet er versjonert og kontrolleres mot Lovdata i verktoy/kildesjekk.mjs. Ingen DOM – kan testes i Node.

export const MARKAFORSKRIFT = {
  id: 'marka',
  navn: 'Markaforskriften',
  hjemmel: 'FOR-2021-09-10-2698',
  sistEndret: 'FOR-2024-06-18-1172 (i kraft 1.7.2024)',
  kontrollert: '2026-12-09',
  url: 'https://lovdata.no/dokument/LF/forskrift/2021-09-10-2698',
  minFlateDaa: 2, // åpent areal under 2 daa regnes ikke som flate (§ 3)
  ungskogHoyde: 2, // ungskog under 2 m middelhøyde regnes med i flata (§ 3)
  soknadGyldigAar: 2, // godkjenning faller bort etter 2 år (§ 7)
  flytteKost: 15000, // kr per hogstdrift (flytting av hogstmaskin og lassbærer, oppstart) – brukes til samdrift av naboflater
};

export const KILDE = { navn: 'Markaforskriften (FOR-2021-09-10-2698) §§ 3–7: hogstflater på høyst 30/50 daa medregnet ungskog under 2 m, naturlig foryngelse der det går, ingen plantevernmidler, søknad til kommunen før hogst', url: MARKAFORSKRIFT.url };
export const PARAGRAF = (n) => ({ navn: `Markaforskriften § ${n}`, url: `${MARKAFORSKRIFT.url}/§${n}` });

// Kommuner med Marka. Grense 30 daa der hele kommunens Marka er i 30-dekarsområdet (Oslo, Asker, Bærum, Gjelleråsmarka,
// Østmarka, Sørmarka). Nittedal deles av rv. 4: vest for veien og Gjelleråsmarka 30 daa, Romeriksåsene ellers 50 daa.
const K30 = ['oslo', 'asker', 'bærum', 'rælingen', 'enebakk', 'nordre follo', 'lørenskog', 'lillestrøm', 'indre østfold'];
const K50 = ['lier', 'hole', 'ringerike', 'jevnaker', 'lunner', 'nannestad', 'gjerdrum'];
const NR = {
  '0301': 'oslo', 3203: 'asker', 3025: 'asker', 3201: 'bærum', 3024: 'bærum', 3224: 'rælingen', 3027: 'rælingen', 3220: 'enebakk', 3028: 'enebakk',
  3207: 'nordre follo', 3020: 'nordre follo', 3222: 'lørenskog', 3029: 'lørenskog', 3205: 'lillestrøm', 3030: 'lillestrøm', 3101: 'indre østfold', 3014: 'indre østfold',
  3312: 'lier', 3049: 'lier', 3310: 'hole', 3038: 'hole', 3305: 'ringerike', 3007: 'ringerike', 3236: 'jevnaker', 3053: 'jevnaker', 3234: 'lunner', 3054: 'lunner',
  3238: 'nannestad', 3036: 'nannestad', 3230: 'gjerdrum', 3032: 'gjerdrum', 3232: 'nittedal', 3031: 'nittedal',
};
export const kommuneNavn = (e = {}) => NR[String(e.kommunenr || '').padStart(4, '0')] || NR[Number(e.kommunenr)] || String(e.kommune || '').toLowerCase().replace(/\s+kommune$/, '').trim() || null;

// Midtpunkt for eiendommen (lengde, bredde) – brukes for å dele Nittedal ved rv. 4.
function midtpunkt(S) {
  let x = 0; let y = 0; let n = 0;
  const gaa = (c) => { if (typeof c[0] === 'number') { x += c[0]; y += c[1]; n++; } else c.forEach(gaa); };
  for (const b of S.bestand || []) if (b.geometri) gaa(b.geometri.coordinates);
  if (!n && S.eiendom?.grense) gaa(S.eiendom.grense.coordinates || S.eiendom.grense.geometry?.coordinates || []);
  return n ? [x / n, y / n] : null;
}

// Største tillatte flate for planen: { daa, kilde: 'kommune'|'valgt'|'standard', tekst, usikker }.
export function flategrense(S) {
  const valgt = Number(S.markaFlate?.grense);
  if (valgt === 30 || valgt === 50) return { daa: valgt, kilde: 'valgt', usikker: false, tekst: `${valgt} daa (valgt for planen)` };
  const k = kommuneNavn(S.eiendom || {});
  if (k === 'nittedal') {
    const p = midtpunkt(S);
    // Rv. 4 går om lag langs 10,87° Ø gjennom Nittedal. Øst for veien: Gjelleråsmarka (sør, 30 daa) og Romeriksåsene (50 daa).
    if (p && p[0] < 10.87) return { daa: 30, kilde: 'kommune', usikker: true, tekst: '30 daa (Nittedal vest for rv. 4)' };
    if (p && p[1] < 60.0) return { daa: 30, kilde: 'kommune', usikker: true, tekst: '30 daa (Gjelleråsmarka, Nittedal)' };
    return { daa: 50, kilde: 'kommune', usikker: true, tekst: '50 daa (Nittedal øst for rv. 4, Romeriksåsene)' };
  }
  if (K30.includes(k)) return { daa: 30, kilde: 'kommune', usikker: false, tekst: `30 daa (${k[0].toUpperCase()}${k.slice(1)})` };
  if (K50.includes(k)) return { daa: 50, kilde: 'kommune', usikker: false, tekst: `50 daa (${k[0].toUpperCase()}${k.slice(1)})` };
  return { daa: 30, kilde: 'standard', usikker: true, tekst: '30 daa (kommunen er ikke en Marka-kommune – strengeste grense brukt)' };
}

// Gjelder Marka-reglene for bestandet? Ja når bestandet ligger (helt eller delvis) innenfor markagrensa, eller når
// prinsippet «Marka» er valgt for planen. Reglene er lov – de gjelder uansett prinsipp når bestandet er i Marka.
export function gjelder(S, b, prinsipp) {
  if (prinsipp === 'marka') return true;
  if (!S?.marka?.iMarka) return false;
  return (S.marka.bestand?.[b.id] || 0) > 0;
}
export const gjelderPlan = (S, prinsipp) => prinsipp === 'marka' || !!S?.marka?.iMarka;

// År fra hogst til ny skog har 2 m middelhøyde (da teller den ikke lenger med i flata). Anslag ut fra bonitet:
// planting året etter hogst, gran G17 ca. 11 år, G14 ca. 13 år, G11 ca. 16 år; furu og lauv om lag 10 % lenger.
export function aarTil2m(h40 = 11, treslag = 'G') {
  const bo = Math.max(6, Number(h40) || 11);
  return Math.round((170 / bo) * (treslag === 'G' ? 1 : 1.1)) + 1;
}

// Tekster som legges til forslagene i Marka.
export const TEKST = {
  soknad: 'Hogst i Marka skal godkjennes av kommunen før den starter (markaforskriften § 7, skjema LDIR-900 hos Landbruksdirektoratet). Godkjenningen faller bort etter 2 år. Kommunen kan nekte eller sette vilkår ved vesentlige ulemper for friluftsliv, naturmiljø, landskap eller kulturminner.',
  markberedning: 'I Marka: bruk flekkmarkberedning eller hauging. Markberedning som gir sammenhengende striper eller plogfurer krever løyve fra kommunen (markaforskriften § 4).',
  planting: 'I Marka: ikke plant på stier, løyper, setervoller eller innmark, og bruk mekanisk beskyttede planter (voks, lim eller hylse) – plantevernmidler er ikke tillatt (markaforskriften §§ 4–5).',
  drift: 'Kjør ikke på stier, løyper eller kulturhistoriske hesteveier der det er praktisk mulig, og reparer kjøreskader raskt (markaforskriften § 6).',
  foryngelse: 'Markaforskriften § 4: frøtre-, skjerm-, småflate-, kant- eller gjennomhogst skal brukes der gjenstående trær står stabilt og naturlig foryngelse blir god nok.',
};
