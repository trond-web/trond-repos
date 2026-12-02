// Nøkkelbiotoper (MiS) og biologisk viktige områder (BVO) i eller inntil et bestand, med et tydelig svar på om
// bestandet kan hogges. Grunnlaget er Norsk PEFC Skogstandard kravpunkt 22: nøkkelbiotoper settes av urørt eller
// skjøttes etter egen plan – ingen ordinær hogst eller kjøring i figuren. Brukes i bestandspanelet (fullversjonen og
// SkogIQ Felt) og av tiltaksmotoren. Ingen DOM – kan testes i Node.
import { avstand } from './pefc.js';
import { punktIGeometri, arealM2 } from './proj.js';

export const NAER_M = 25;      // figurer nærmere enn dette regnes som «inntil» bestandet
export const HELT_ANDEL = 0.8; // så stor del av bestandet i figuren → hele bestandet settes av
export const KANT = { andel: 0.05, daa: 1 }; // mindre overlapp enn dette er trolig bare ulik kartlegging av grensen
const TYPER = { noekkelbiotop: 'nøkkelbiotop (MiS)', bvo: 'biologisk viktig område (BVO)' };
const erFlate = (g) => g && /Polygon/.test(g.type);
const fmt = (v, d = 0) => Number(v).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d });

// Rutenett av punkter i bestandet (omtrent n × n punkter i boksen, bare de som ligger inni bestandet).
function punkterI(g, n = 28) {
  const ringer = g.type === 'Polygon' ? g.coordinates : g.coordinates.flat();
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const r of ringer) for (const [x, y] of r) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const ut = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = [x0 + ((i + 0.5) / n) * (x1 - x0), y0 + ((j + 0.5) / n) * (y1 - y0)]; if (punktIGeometri(p, g)) ut.push(p); }
  return ut;
}

// Figurene i og inntil bestandet, andelen av bestandet som ligger i dem, og vurderingen.
// Gir null når bestandet verken er miljøfigur eller har nøkkelbiotop/BVO i eller inntil seg.
export function misForBestand(S, b, { naer = NAER_M } = {}) {
  if (!b) return null;
  const objekter = (S?.pefc?.objekter || []).filter((o) => TYPER[o.type] && erFlate(o.geometri));
  const inni = []; const inntil = [];
  let pkt = null; let andel = 0;
  if (b.geometri && erFlate(b.geometri)) {
    for (const o of objekter) {
      const d = avstand(b.geometri, o.geometri, naer);
      if (d === Infinity || d > naer) continue;
      if (d === 0) {
        pkt = pkt || punkterI(b.geometri);
        const treff = pkt.filter((p) => punktIGeometri(p, o.geometri)).length;
        const a = pkt.length ? treff / pkt.length : 0;
        if (a >= 0.01) inni.push({ o, andel: a }); else inntil.push({ o, avstandM: 0 });
      } else inntil.push({ o, avstandM: Math.round(d) });
    }
    // Samlet andel (punkter i minst én figur – overlappende figurer telles ikke dobbelt)
    if (inni.length && pkt?.length) andel = pkt.filter((p) => inni.some(({ o }) => punktIGeometri(p, o.geometri))).length / pkt.length;
  }
  const areal = b.areal ?? (b.geometri ? arealM2(b.geometri) / 1000 : 0);
  const daa = andel * areal; const navn = (x) => TYPER[x.o.type];
  const hogst = (b.tiltak || []).filter((t) => t.status !== 'utfort' && ['sluttavvirkning', 'tynning', 'lukkethogst'].includes(t.type));
  let r = null;
  if (b.miljo || andel >= HELT_ANDEL) {
    r = { status: 'nei', kanHogges: 'Nei', tittel: 'Nøkkelbiotop – skal ikke hogges',
      tekst: b.miljo && andel < HELT_ANDEL ? 'Bestandet er merket som miljøfigur og settes av urørt. Ingen hogst eller kjøring.'
        : `${fmt(andel * 100)} % av bestandet${areal ? ` (${fmt(daa, 1)} daa)` : ''} er ${navn(inni[0])}. Etter PEFC kravpunkt 22 settes nøkkelbiotoper av urørt eller skjøttes etter en egen plan – ingen ordinær hogst eller kjøring.` };
  } else if (andel > 0 && (andel >= KANT.andel || daa >= KANT.daa)) {
    r = { status: 'delvis', kanHogges: 'Delvis', tittel: 'Delvis nøkkelbiotop – hogst bare utenfor figuren',
      tekst: `${fmt(daa, 1)} daa (${fmt(andel * 100)} %) av bestandet er ${navn(inni[0])} og skal ikke hogges eller kjøres i. Resten, ${fmt(Math.max(0, areal - daa), 1)} daa, kan hogges. Merk grensen i felt og gi beskjed til entreprenøren.` };
  } else if (andel > 0) {
    r = { status: 'hensyn', kanHogges: 'Ja, med hensyn', tittel: 'Nøkkelbiotop i kanten av bestandet',
      tekst: `En ${navn(inni[0])} berører kanten av bestandet (ca. ${fmt(daa, 1)} daa). Bestandet kan hogges, men ikke inn i figuren – sjekk grensen i felt, ikke fell trær inn i den eller kjør gjennom den.` };
  } else if (inntil.length) {
    const naermest = inntil.reduce((a, x) => (x.avstandM < a.avstandM ? x : a));
    r = { status: 'hensyn', kanHogges: 'Ja, med hensyn', tittel: 'Nøkkelbiotop inntil bestandet',
      tekst: `En ${navn(naermest)} ligger ${naermest.avstandM ? `${fmt(naermest.avstandM)} m fra` : 'helt inntil'} bestandet. Bestandet kan hogges, men ikke fell trær inn i figuren eller kjør gjennom den, og la gjerne en kantsone stå mot den.` };
  }
  if (!r) return null;
  const planlagtHogst = r.status === 'nei' ? hogst : [];
  return { ...r, andel, daa, inni, inntil, planlagtHogst, figurer: [...inni.map((x) => x.o), ...inntil.map((x) => x.o)],
    advarselHogst: r.status === 'nei' && hogst.length ? `Bestandet har planlagt ${hogst.map((t) => ({ sluttavvirkning: 'sluttavvirkning', tynning: 'tynning', lukkethogst: 'lukket hogst' }[t.type])).join(' og ')} – fjern eller endre tiltaket.` : null };
}

// Kort for bestandspanelet. knapp = true gir «Vis i kartet».
export function misHtml(m, { esc = (s) => String(s ?? ''), knapp = true } = {}) {
  if (!m) return '';
  const ikon = { nei: '🚫', delvis: '⚠️', hensyn: '🌿' }[m.status];
  return `<div class="mis-varsel mis-${m.status}" role="note">
    <div class="mis-topp"><span class="mis-ikon" aria-hidden="true">${ikon}</span><b>${esc(m.tittel)}</b><span class="mis-svar">Kan hogges: <b>${esc(m.kanHogges)}</b></span></div>
    <p>${esc(m.tekst)}</p>
    ${m.advarselHogst ? `<p class="mis-advar">⛔ ${esc(m.advarselHogst)}</p>` : ''}
    ${knapp && m.figurer.length ? '<button type="button" class="knapp liten" data-mis="vis">Vis nøkkelbiotopen i kartet</button>' : ''}
  </div>`;
}
