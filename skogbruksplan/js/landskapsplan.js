// Landskapsplan etter Norsk PEFC Skogstandard (PEFC N 02:2022), kravpunkt 4, med biologisk viktige områder (BVO, krav 23).
// Samler det SkogIQ vet om eiendommen i temaene standarden krever, beregner hogstkvantum og BVO-andel, og lager
// forslag til strategier som skogeier redigerer. Ren beregning – ingen DOM. Rapporten (PDF) lages i rapporter.js.
import { geoTilUtm, utmTilGeo, punktIGeometri, bbox } from './proj.js';
import { arealDaa, pefcAlder } from './pefc.js';
import { finnTeiger } from './teiger.js';
import { profil } from './artsfilter.js';
import { lengdeM, VEIKLASSER } from './veier.js';
import { TYPER as RUTETYPER } from './turruter.js';
import { hogstklasseFor } from './model.js';

export const PLIKT_DAA = 10000; // sammenhengende teig med mer enn 10 000 daa produktiv skog
export const BVO_KARTFEST_DAA = 1500; // over 1500 daa: minst 5 % kartfestet som BVO
export const BVO_ANDEL = 0.05;
export const REVISJON_AAR = 15;
export const NT_RADIUS_M = Math.sqrt(10000 / Math.PI); // 10 daa som sirkel, ca. 56 m
export const KILDE = 'Norsk PEFC Skogstandard (PEFC N 02:2022), kravpunkt 4 Landskapsplan og kravpunkt 23 Biologisk viktige områder.';

// Typer miljøobjekter som kan regnes som BVO etter krav 23.
export const BVO_TYPER = ['bvo', 'noekkelbiotop', 'vern', 'naturtype', 'artsomrade', 'tiurleik', 'myr', 'brann'];
// Krav 23 regner bare skog vernet som naturreservat, landskapsvernområde eller nasjonalpark med uten videre.
// Andre verneformer (f.eks. biotopvern, plante- eller dyrelivsfredning) og vanlige artsområder blir forslag i stedet.
export const VERN_BVO = /naturreservat|landskapsvern|nasjonalpark/i;
const RL_TRUET = /\((CR|EN|VU)\)/;
export function tellerSomBvo(o) {
  if (!o || !BVO_TYPER.includes(o.type)) return false;
  if (o.type === 'vern') return VERN_BVO.test(o.navn || '');
  if (o.type === 'artsomrade') return /prioritert art/i.test(o.navn || '') || RL_TRUET.test(o.navn || '');
  return true;
}

// Tekstfelt skogeier fyller ut. offentlig = tas med i det offentlige sammendraget.
export const TEKSTER = [
  { id: 'erfaringer', navn: 'Utvikling og erfaringer fra forrige planperiode', offentlig: true, hint: 'Hva er hogd, hvordan har foryngelsen gått, hvilke erfaringer har dere gjort med skogbehandlingen?' },
  { id: 'innspill', navn: 'Innspill fra andre interesser', offentlig: true, hint: 'Kommune, turlag, grunneierlag, reinbeitedistrikt, jeger- og fiskerforening, naboer … Hvem er spurt, og hva sa de?' },
  { id: 'utfordringer', navn: 'Utfordringer, muligheter og interessekonflikter', offentlig: true, hint: 'F.eks. friluftsliv nær tettsted, kulturlandskap, viltinteresser, vann og vassdrag.' },
  { id: 'avvirkning', navn: 'Avvirkningsstrategi', offentlig: true, utkast: true },
  { id: 'investering', navn: 'Investeringsstrategi (infrastruktur, bærekraft og klimabidrag)', offentlig: true, utkast: true },
  { id: 'retningslinjer', navn: 'Retningslinjer for skogbrukstiltak (hogstform og lukket hogst)', offentlig: true, utkast: true },
  { id: 'oppfolging', navn: 'Oppfølging av planen', offentlig: true, utkast: true },
];

// Tema som ikke finnes i åpne data SkogIQ bruker, og som må beskrives av skogeier.
export const MANUELLE = [
  { id: 'anadrom', navn: 'Gytebekker for anadrom laksefisk og vassdrag med elvemusling', hint: 'Spør statsforvalteren/kommunen, eller se Lakseregisteret og Vann-nett. Beskriv vassdrag og hensyn (kantsoner, overkjøring).' },
  { id: 'vann', navn: 'Områder viktige for vannressurser', hint: 'Drikkevannskilder, nedbørfelt og grunnvann. Se kommuneplanen (hensynssone drikkevann) og vannverket.' },
  { id: 'vilt', navn: 'Viktige viltbiotoper', hint: 'Vinterbeite, trekkveier, spillplasser, hekkeområder. Spør viltlaget/kommunen. Sensitive lokaliteter beskrives bare i den fortrolige delen.' },
  { id: 'reindrift', navn: 'Reindriftsarealer', hint: 'Beite, flytt- og trekkleier. Se reindriftskart (NIBIO Kilden) og ta kontakt med reinbeitedistriktet.' },
  { id: 'truete', navn: 'Truete og prioriterte arter (fortrolig)', hint: 'Sensitive arter er skjult i åpne data. Beskriv lokaliteter du kjenner til – teksten tas ikke med i det offentlige sammendraget.', fortrolig: true },
];

export function tomLandskapsplan() {
  return { periodeFra: null, periodeAar: REVISJON_AAR, tekster: {}, manuelt: {}, sistRevidert: null };
}
export function landskapsplanFra(P) {
  const lp = { ...tomLandskapsplan(), ...(P?.landskapsplan || {}) };
  lp.tekster = { ...(lp.tekster || {}) }; lp.manuelt = { ...(lp.manuelt || {}) };
  return lp;
}

const sum = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
const rund = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
const flate = (g) => g && /Polygon/.test(g.type);

// Areal (daa) av produktiv skog som ligger innenfor minst én av flatene, ved punktprøving i et rutenett.
// Overlappende flater telles bare én gang.
export function dekningDaa(bestand, flater, { maksPunkter = 20000 } = {}) {
  const med = bestand.filter((b) => flate(b.geometri));
  const fl = flater.filter(flate);
  if (!med.length || !fl.length) return 0;
  const bb = bbox(med.map((b) => b.geometri));
  const [x0, y0] = geoTilUtm(bb[0], bb[1], 33); const [x1, y1] = geoTilUtm(bb[2], bb[3], 33);
  const prodDaa = sum(med, (b) => b.areal);
  // Cellestørrelse: så fint som mulig innen maksPunkter for rektangelet rundt bestandene.
  const d = Math.max(5, Math.sqrt(((x1 - x0) * (y1 - y0)) / maksPunkter));
  const bokser = (liste) => liste.map((g) => ({ g, b: bbox([g]) }));
  const B = bokser(med.map((b) => b.geometri)); const F = bokser(fl);
  const inni = (p, l) => l.some(({ g, b }) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && punktIGeometri(p, g));
  let iSkog = 0; let iBvo = 0;
  for (let y = y0 + d / 2; y < y1; y += d) for (let x = x0 + d / 2; x < x1; x += d) {
    const p = utmTilGeo(x, y, 33);
    if (!inni(p, B)) continue;
    iSkog++;
    if (inni(p, F)) iBvo++;
  }
  return iSkog ? (iBvo / iSkog) * prodDaa : 0;
}

// Konsentrasjoner av minst 4 nær truede (NT) skogarter innenfor 10 daa, fra artsfunn med god nok presisjon.
// Indikativt: rødlista oppgir ikke alltid skogbruk som påvirkningsfaktor, og sensitive funn er skjult.
export function ntKonsentrasjoner(artsfunn, { radius = NT_RADIUS_M, maksPresisjon = 100, minArter = 4 } = {}) {
  const funn = (artsfunn?.funn || []).filter((f) => f.status === 'NT' && Number.isFinite(f.lon) && Number.isFinite(f.lat) && (f.presisjon == null || f.presisjon <= maksPresisjon)
    && profil(artsfunn.arter?.[f.sciId]).skog);
  const pkt = funn.map((f) => ({ f, p: geoTilUtm(f.lon, f.lat, 33) }));
  const ut = []; const brukt = new Set();
  for (const a of pkt) {
    if (brukt.has(a.f.id)) continue;
    const naer = pkt.filter((b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) <= radius);
    const arter = [...new Set(naer.map((x) => x.f.sciId ?? x.f.navn))];
    if (arter.length < minArter) continue;
    for (const x of naer) brukt.add(x.f.id);
    ut.push({ lon: a.f.lon, lat: a.f.lat, arter: arter.length, navn: [...new Set(naer.map((x) => x.f.navn))] });
  }
  return ut;
}

// Hogstkvantum for planperioden. h = hogstprognose(S, { iAar, aar }) fra rapporter.js.
export function avvirkning(h) {
  const aar = h.aar || 1;
  const s = (f) => sum(h.perioder, (p) => p[f]);
  const tilvekst = s('tilvekst') / aar;
  const planlagt = (s('slutt') + s('tynning')) / aar;
  const potensial = (s('slutt') + s('tynning') + s('modent')) / aar;
  const perType = {}; for (const x of h.hogst) perType[x.type] = (perType[x.type] || 0) + x.m3;
  const foryngelse = (perType.sluttavvirkning || 0) + (perType.lukkethogst || 0);
  return {
    aar, tilvekst, planlagt, potensial,
    // Mulig gjennomsnittlig hogstkvantum: det som er hogstmodent eller planlagt, men ikke mer enn tilveksten,
    // slik at stående volum ikke går ned over perioden.
    mulig: Math.min(potensial, tilvekst),
    lukketAndel: foryngelse ? (perType.lukkethogst || 0) / foryngelse : 0,
    perType,
    staaendeStart: h.perioder[0]?.staaende ?? 0, staaendeSlutt: h.perioder.at(-1)?.staaendeSlutt ?? 0,
  };
}

// Alt landskapsplanen trenger. P = S.pefc. h = hogstprognose for planperioden.
export function grunnlag(S, P, { iAar = new Date().getFullYear(), h = null } = {}) {
  const lp = landskapsplanFra(P);
  const obj = P?.objekter || [];
  const av = (type) => obj.filter((o) => o.type === type);
  const daaAv = (l) => sum(l.filter((o) => flate(o.geometri)), (o) => arealDaa(o.geometri));
  const bestand = S.bestand || [];
  const produktivDaa = sum(bestand, (b) => b.areal);
  const teiger = finnTeiger(S).map((t) => ({ nr: t.nr, navn: t.navn, daa: sum(bestand.filter((b) => t.bestand.includes(b.id)), (b) => b.areal) }));
  const storsteTeig = teiger.length ? Math.max(...teiger.map((t) => t.daa)) : produktivDaa;
  const pliktig = storsteTeig > PLIKT_DAA;
  const hensyn = S.arealplan?.hensyn || [];
  const hensynDaa = (koder) => sum(hensyn.filter((x) => koder.includes(x.kode)), (x) => x.daa);
  const vr = S.veier || {};
  const veier = (vr.veier || []).filter((v) => v.status !== 'planlagt' && v.geometri);
  const bilveiM = sum(veier.filter((v) => (VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei), (v) => lengdeM(v.geometri));
  const traktorM = sum(veier.filter((v) => !(VEIKLASSER[v.klasse] || VEIKLASSER[0]).bilvei), (v) => lengdeM(v.geometri));
  const planlagteVeier = (vr.veier || []).filter((v) => v.status === 'planlagt');
  const turruter = av('sti').filter((o) => o.kildeNokkel === 'turrute' && o.geometri);
  const ruteKm = {}; for (const o of turruter) ruteKm[o.rutetype] = (ruteKm[o.rutetype] || 0) + lengdeM(o.geometri) / 1000;
  const turruterM = sum(turruter, (o) => lengdeM(o.geometri));
  const stierM = sum((vr.stier || []).filter((s) => s.geometri), (s) => lengdeM(s.geometri)) + sum(av('sti').filter((o) => o.geometri && o.kildeNokkel !== 'turrute'), (o) => lengdeM(o.geometri));
  const naturtyper = av('naturtype');
  const hb13 = naturtyper.filter((o) => o.kildeNokkel === 'hb13' || o.verdi);
  const nin = naturtyper.filter((o) => o.kildeNokkel === 'nin');
  const utvalgte = naturtyper.filter((o) => o.kildeNokkel === 'utvalgte' || o.utvalgt);
  const artsomr = av('artsomrade');
  const prioritert = artsomr.filter((o) => /prioritert art/i.test(o.navn || ''));
  const af = S.artsfunn?.funn || [];
  const truete = af.filter((f) => ['CR', 'EN', 'VU'].includes(f.status));
  const nt = ntKonsentrasjoner(S.artsfunn);
  const brattDaa = sum(bestand.filter((b) => b.bratthet), (b) => (b.areal || 0) * (b.bratthet.andel?.svart + b.bratthet.andel?.vinsj + b.bratthet.andel?.taubane || 0));
  const bvoFlater = [...obj.filter(tellerSomBvo).map((o) => o.geometri), ...bestand.filter((b) => b.miljo).map((b) => b.geometri)];
  const ikkeTalt = obj.filter((o) => BVO_TYPER.includes(o.type) && flate(o.geometri) && !tellerSomBvo(o));
  const bvoDaa = dekningDaa(bestand, bvoFlater);
  const bvo = { daa: bvoDaa, andel: produktivDaa ? bvoDaa / produktivDaa : 0, maal: produktivDaa * BVO_ANDEL, kartfest: produktivDaa > BVO_KARTFEST_DAA };
  bvo.ok = bvo.andel >= BVO_ANDEL;
  bvo.mangler = Math.max(0, bvo.maal - bvo.daa);
  bvo.ikkeTalt = { vern: ikkeTalt.filter((o) => o.type === 'vern').length, artsomrade: ikkeTalt.filter((o) => o.type === 'artsomrade').length };
  const hentet = !!P?.hentet;
  const m = lp.manuelt;
  const har = (id) => !!String(m[id] || '').trim();

  // status: auto = fra data, delvis = data finnes men er ufullstendig, manuell = beskrevet av skogeier, mangler = må fylles inn.
  const t = (id, navn, status, tekst, ekstra = {}) => ({ id, navn, status, tekst, ...ekstra });
  const tema = [
    t('avgrensning', 'Avgrensning av teigen', S.eiendom?.grense ? 'auto' : 'mangler', S.eiendom?.grense ? `${teiger.length || 1} ${teiger.length === 1 ? 'teig' : 'teiger'}, ${rund(produktivDaa)} daa produktiv skog (største teig ${rund(storsteTeig)} daa).` : 'Eiendomsgrensen mangler.'),
    t('skogressurser', 'Skogressursene', bestand.length ? 'auto' : 'mangler', bestand.length ? `${bestand.length} bestand fra skogbruksplanen${S.eiendom?.takstAar ? ` (takst ${S.eiendom.takstAar})` : ''}.` : 'Ingen bestand.'),
    t('veier', 'Skogsveier', veier.length ? 'auto' : 'mangler', veier.length ? `${rund(bilveiM / 1000, 1)} km bilvei og ${rund(traktorM / 1000, 1)} km traktorvei${planlagteVeier.length ? `, ${planlagteVeier.length} planlagte` : ''}.` : 'Ingen veier registrert. Hent fra NVDB i Veier-fanen.'),
    t('stier', 'Mye brukte stier', stierM || turruterM ? 'auto' : 'mangler', [
      turruterM ? `${rund(turruterM / 1000, 1)} km merkede turruter i Turrutebasen (${Object.keys(RUTETYPER).filter((k) => ruteKm[k]).map((k) => `${RUTETYPER[k].kort} ${rund(ruteKm[k], 1)} km`).join(', ')}).` : hentet ? 'Ingen merkede turruter i Turrutebasen.' : '',
      stierM ? `${rund(stierM / 1000, 1)} km andre stier og løyper (FKB og egne).` : 'Ingen andre stier registrert – hent fra FKB eller tegn inn de mest brukte.',
    ].filter(Boolean).join(' ')),
    t('friluft', 'Spesielt viktige friluftsområder', av('friluftsomrade').length ? 'auto' : hentet ? 'auto' : 'mangler', av('friluftsomrade').length ? `${av('friluftsomrade').length} områder (${rund(daaAv(av('friluftsomrade')))} daa)${hensynDaa([530]) ? `, hensynssone friluftsliv ${rund(hensynDaa([530]))} daa` : ''}.` : hentet ? 'Ingen kartlagte viktige friluftslivsområder.' : 'Hent offentlige miljødata.'),
    t('restriksjoner', 'Områder med spesielle restriksjoner', hentet ? 'auto' : 'mangler', hentet ? `${av('vern').length} verneområder (${rund(daaAv(av('vern')))} daa)${hensynDaa([560, 720]) ? `, ${rund(hensynDaa([560, 720]))} daa bevaring naturmiljø i arealplan` : ''}.` : 'Hent offentlige miljødata.'),
    t('mis', 'Nøkkelbiotoper', av('noekkelbiotop').length || bestand.some((b) => b.miljo) ? 'auto' : hentet ? 'auto' : 'mangler', `${av('noekkelbiotop').length} nøkkelbiotoper (${rund(daaAv(av('noekkelbiotop')))} daa) og ${bestand.filter((b) => b.miljo).length} miljøfigurer i bestandene.`),
    t('truete', 'Truete arter', har('truete') ? 'manuell' : af.length ? 'delvis' : 'mangler', `${truete.length} funn av truede arter (CR/EN/VU) i Artskart${S.artsfunn ? '' : ' – ikke hentet'}. Sensitive arter er skjult i åpne data.`, { manuell: 'truete' }),
    t('prioriterte', 'Prioriterte arter', prioritert.length ? 'auto' : hentet ? 'delvis' : 'mangler', `${prioritert.length} funksjonsområder for prioriterte arter, ${artsomr.length} artsområder i alt.`),
    t('nt', 'Konsentrasjoner av nær truede skogarter (≥4 NT innen 10 daa)', S.artsfunn ? 'delvis' : 'mangler', S.artsfunn ? `${nt.length} mulige konsentrasjoner funnet i Artskart (indikativt – må vurderes av fagperson).` : 'Hent rødlistede artsfunn (kartlaget «Rødlistede artsfunn»).', { nt }),
    t('ab', 'A- og B-naturtyper (DN-håndbok 13)', hentet ? 'auto' : 'mangler', `${hb13.filter((o) => o.verdi === 'A').length} A-lokaliteter og ${hb13.filter((o) => o.verdi === 'B').length} B-lokaliteter (${rund(daaAv(hb13))} daa).`),
    t('nin', 'Naturtyper med sentral økosystemfunksjon (NiN)', hentet ? 'delvis' : 'mangler', `${nin.length} NiN-lokaliteter (${rund(daaAv(nin))} daa). Hvilke som har sentral økosystemfunksjon, må vurderes.`),
    t('vilt', 'Viktige viltbiotoper', har('vilt') ? 'manuell' : av('tiurleik').length ? 'delvis' : 'mangler', `${av('tiurleik').length} tiurleiker registrert.`, { manuell: 'vilt' }),
    t('utvalgte', 'Truete og utvalgte naturtyper', hentet ? 'auto' : 'mangler', `${utvalgte.length} utvalgte naturtyper.`),
    t('kultur', 'Viktige kulturminner', hentet ? 'auto' : 'mangler', `${av('kulturminne').length} kulturminner${hensynDaa([570, 730]) ? `, ${rund(hensynDaa([570, 730]))} daa hensynssone kulturmiljø` : ''}.`),
    t('skred', 'Områder med fare for erosjon og ras', S.bratthet ? 'auto' : hensyn.length ? 'delvis' : 'mangler', `${S.bratthet ? `${rund(brattDaa)} daa skog brattere enn 50 %` : 'Bratthetsanalysen er ikke kjørt'}${hensynDaa([310]) ? `, ${rund(hensynDaa([310]))} daa faresone ras/skred i arealplan` : ''}. Se NVEs aktsomhetskart.`),
    t('vann', 'Områder viktige for vannressurser', har('vann') ? 'manuell' : hensynDaa([110, 120]) ? 'delvis' : 'mangler', `${hensynDaa([110, 120]) ? `${rund(hensynDaa([110, 120]))} daa hensynssone drikkevann/grunnvann i arealplan. ` : ''}${av('vann').length} bekker/vann registrert.`, { manuell: 'vann' }),
    t('anadrom', 'Gytebekker for anadrom laksefisk og vassdrag med elvemusling', har('anadrom') ? 'manuell' : 'mangler', 'Ingen åpen kilde i SkogIQ – beskriv manuelt.', { manuell: 'anadrom' }),
    t('reindrift', 'Reindriftsarealer', har('reindrift') ? 'manuell' : hensynDaa([520]) ? 'delvis' : 'mangler', hensynDaa([520]) ? `${rund(hensynDaa([520]))} daa hensynssone reindrift i arealplan.` : 'Ingen hensynssone reindrift i arealplanen – beskriv manuelt om eiendommen ligger i reinbeiteområde.', { manuell: 'reindrift' }),
    t('bvo', 'Biologisk viktige områder (minst 5 %)', bvo.ok ? 'auto' : 'delvis', `${rund(bvo.daa)} daa = ${rund(bvo.andel * 100, 1)} % av produktiv skog (mål: ${rund(bvo.maal)} daa${bvo.ok ? '' : `, mangler ${rund(bvo.mangler)} daa`}).${bvo.ikkeTalt.vern || bvo.ikkeTalt.artsomrade ? ` Ikke medregnet: ${[bvo.ikkeTalt.vern ? `${bvo.ikkeTalt.vern} verneområder som ikke er naturreservat, landskapsvernområde eller nasjonalpark` : '', bvo.ikkeTalt.artsomrade ? `${bvo.ikkeTalt.artsomrade} artsområder uten truet eller prioritert art` : ''].filter(Boolean).join(' og ')}.` : ''}${bvo.kartfest ? '' : ' Under 1500 daa: kan dokumenteres med Landsskogtakseringens statistikk.'}${S.dodved && !S.dodved.tom ? ` Død ved (PathFinder-estimat): ${tall(S.dodved.snitt, 1)} tonn/ha i snitt, ${S.dodved.flekker.length} områder med mye død ved (${tall(S.dodved.flekkDaa, 1)} daa).` : ''}`),
  ];
  const av2 = h ? avvirkning(h) : null;
  return {
    lp, produktivDaa, teiger, storsteTeig, pliktig, tema, bvo, avvirkning: av2, nt,
    veier: { bilveiM, traktorM, planlagte: planlagteVeier.length, stierM, turruterM },
    revisjon: P?.eiendom?.landskapsplanAar ? { aar: P.eiendom.landskapsplanAar, forfaller: P.eiendom.landskapsplanAar + REVISJON_AAR, utlopt: iAar - P.eiendom.landskapsplanAar > REVISJON_AAR } : null,
    mangler: tema.filter((x) => x.status === 'mangler'),
    tellere: Object.fromEntries(['auto', 'delvis', 'manuell', 'mangler'].map((s) => [s, tema.filter((x) => x.status === s).length])),
  };
}

// Forslag til nye BVO når andelen er under 5 %. Rangerer bestand ut fra kategoriene i krav 23, med tillegg for
// bestand som grenser til eksisterende BVO og som har lav tømmerverdi. Indikativt – må vurderes i felt.
export const REIR_AVSTAND_M = 200;
export function bvoForslag(S, P, { mangler = null, iAar = new Date().getFullYear() } = {}) {
  const obj = P?.objekter || [];
  const bestand = (S.bestand || []).filter((b) => flate(b.geometri) && b.areal > 0);
  const bvoFlater = [...obj.filter((o) => tellerSomBvo(o) && flate(o.geometri)).map((o) => o.geometri), ...bestand.filter((b) => b.miljo).map((b) => b.geometri)];
  const harBvo = dekningDaa(bestand, bvoFlater);
  const maal = sum(bestand, (b) => b.areal) * BVO_ANDEL;
  const mangel = mangler ?? Math.max(0, maal - harBvo);
  const medBoks = (l) => l.map((g) => ({ g, b: bbox([g.geometri ?? g]) }));
  const overlapper = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
  const bvoB = bvoFlater.map((g) => ({ g, b: bbox([g]) }));
  const andreVern = medBoks(obj.filter((o) => o.type === 'vern' && flate(o.geometri) && !tellerSomBvo(o)));
  const andreArt = medBoks(obj.filter((o) => o.type === 'artsomrade' && flate(o.geometri) && !tellerSomBvo(o)));
  const reir = obj.filter((o) => o.type === 'rovfuglreir' && o.geometri?.type === 'Point').map((o) => geoTilUtm(o.geometri.coordinates[0], o.geometri.coordinates[1], 33));
  const truete = (S.artsfunn?.funn || []).filter((f) => ['CR', 'EN', 'VU'].includes(f.status) && Number.isFinite(f.lon) && Number.isFinite(f.lat) && (f.presisjon == null || f.presisjon <= 100));
  const nt = ntKonsentrasjoner(S.artsfunn);
  const hjorner = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flatMap((p) => p[0]);
  const treffer = (b, l) => { const bb = bbox([b.geometri]); return l.filter(({ g, b: ob }) => overlapper(bb, ob) && dekningDaa([b], [g.geometri], { maksPunkter: 300 }) > 0); };
  const kandidater = [];
  for (const b of bestand) {
    if (b.miljo) continue;
    const dekket = dekningDaa([b], bvoFlater, { maksPunkter: 300 });
    const ledig = b.areal - dekket;
    if (ledig < b.areal * 0.5) continue;
    const grunner = []; let poeng = 0;
    const gi = (tekst, p) => { grunner.push(tekst); poeng += p; };
    const veg = b.vegetasjon?.kode;
    if (veg === '5a' || veg === '5b') gi('Edellauvskog', 4);
    if (veg === '8c' || veg === '8d') gi('Sumpskog', 4);
    const pa = pefcAlder(b.bonitet);
    const alder = b.alder != null && S.eiendom?.takstAar ? b.alder + Math.max(0, iAar - S.eiendom.takstAar) : b.alder;
    if (pa && alder >= pa.omlop) gi(`Gammel skog (${alder} år, omløpsalder ${pa.omlop})`, alder >= pa.omlop + 30 ? 5 : 3);
    else if (b.treslag === 'L' && alder >= (pa?.nedre ?? 40) && !(veg === '5a' || veg === '5b')) gi(`Eldre lauvskog (${alder} år)`, 2);
    for (const { g } of treffer(b, andreVern).slice(0, 1)) gi(`Ligger i ${g.navn || 'verneområde'}`, 3);
    for (const { g } of treffer(b, andreArt).slice(0, 2)) gi(`Funksjonsområde: ${g.navn || 'art'}`, 2);
    const tf = truete.filter((f) => punktIGeometri([f.lon, f.lat], b.geometri));
    if (tf.length) gi(`${tf.length} funn av truede arter (${[...new Set(tf.map((f) => f.navn))].slice(0, 3).join(', ')})`, 4);
    if (nt.some((k) => punktIGeometri([k.lon, k.lat], b.geometri))) gi('Konsentrasjon av nær truede skogarter (≥4 NT innen 10 daa)', 4);
    if (reir.length) {
      const pts = hjorner(b.geometri).map(([x, y]) => geoTilUtm(x, y, 33));
      if (reir.some((r) => pts.some((p) => Math.hypot(p[0] - r[0], p[1] - r[1]) <= REIR_AVSTAND_M))) gi('Nær hekkelokalitet for rovfugl eller ugle', 3);
    }
    if (b.dodved && (b.dodved.rikAndel >= 0.25 || b.dodved.snitt >= (S.dodved?.terskel ?? 5))) gi(`Mye død ved (${String(b.dodved.snitt).replace('.', ',')} tonn/ha i snitt, estimat)`, 2);
    if (!poeng) continue; // bare bestand med minst én økologisk grunn
    const bb = bbox([b.geometri]); const marg = 0.0005;
    const nabo = bvoB.some(({ g, b: ob }) => overlapper([bb[0] - marg, bb[1] - marg, bb[2] + marg, bb[3] + marg], ob) && hjorner(b.geometri).some((p) => punktIGeometri(p, g) || hjorner(g).some((q) => Math.abs(p[0] - q[0]) < 0.0003 && Math.abs(p[1] - q[1]) < 0.00015)));
    if (nabo) gi('Grenser til eksisterende BVO', 2);
    if (b.bonitet && b.bonitet <= 8) gi(`Lav bonitet (H40 ${b.bonitet}) – lite tømmertap`, 1);
    const bratt = b.bratthet?.andel ? (b.bratthet.andel.svart || 0) + (b.bratthet.andel.vinsj || 0) + (b.bratthet.andel.taubane || 0) : 0;
    if (bratt >= 0.5) gi('Bratt terreng – kostbar drift', 1);
    kandidater.push({ id: b.id, nr: b.nr, daa: rund(ledig, 1), poeng, grunner, alder, treslag: b.treslag, bonitet: b.bonitet });
  }
  // Kantsoner mot vann skal uansett være normalt urørte (krav 27), og kan kartfestes som BVO.
  if (flate(S.kantsone?.geometri)) {
    const ny = dekningDaa(bestand, [...bvoFlater, S.kantsone.geometri]) - harBvo;
    if (ny >= 0.5) kandidater.push({ id: 'kantsone', nr: 'Kantsoner', daa: rund(ny, 1), poeng: 4, grunner: ['Kantsone mot vann – skal uansett være normalt urørt (krav 27)'] });
  }
  kandidater.sort((a, b) => b.poeng - a.poeng || (b.alder || 0) - (a.alder || 0) || b.daa - a.daa);
  let sumDaa = 0;
  for (const k of kandidater) { k.anbefalt = sumDaa < mangel; if (k.anbefalt) sumDaa += k.daa; }
  return { mangler: rund(mangel, 1), maal: rund(maal, 1), harBvo: rund(harBvo, 1), kandidater, anbefaltDaa: rund(sumDaa, 1), nok: sumDaa >= mangel };
}

// Lager et BVO-objekt fra et forslag. Skogeier vurderer det i felt før det godkjennes.
export function bvoObjektFra(S, k, { id, iDag = new Date().toISOString().slice(0, 10) }) {
  const geometri = k.id === 'kantsone' ? S.kantsone?.geometri : (S.bestand || []).find((b) => b.id === k.id)?.geometri;
  if (!geometri) return null;
  return { id, type: 'bvo', navn: k.id === 'kantsone' ? 'BVO – kantsoner mot vann' : `BVO – bestand ${k.nr}`, geometri, kilde: 'egen', registrert: iDag, bestandId: k.id === 'kantsone' ? null : k.id, merknad: `Valgt fra SkogIQs BVO-forslag: ${k.grunner.join('; ')}.` };
}

const tall = (v, d = 0) => Number(v || 0).toLocaleString('nb-NO', { maximumFractionDigits: d, minimumFractionDigits: d });

// Forslag til strategitekster ut fra dataene. Skogeier redigerer dem.
export function utkast(g, S) {
  const a = g.avvirkning;
  const andelHk5 = (() => { const b = S.bestand || []; const tot = sum(b, (x) => x.areal); return tot ? sum(b.filter((x) => hogstklasseFor(x, S.innstillinger) === 5), (x) => x.areal) / tot : 0; })();
  return {
    avvirkning: a
      ? `Beregnet mulig gjennomsnittlig hogstkvantum i planperioden er ca. ${tall(a.mulig)} m³ per år. Tilveksten er i snitt ${tall(a.tilvekst)} m³ per år, og planlagt hogst utgjør ${tall(a.planlagt)} m³ per år. Avvirkningen skal over tid ikke overstige tilveksten, slik at stående volum opprettholdes (${tall(a.staaendeStart)} m³ ved start, ${tall(a.staaendeSlutt)} m³ ved slutten av perioden med dagens plan). Hogsten prioriteres i hogstmodne bestand${andelHk5 ? ` (hogstklasse V utgjør ${tall(andelHk5 * 100)} % av arealet)` : ''}, og fordeles slik at det ikke oppstår store sammenhengende hogstflater.`
      : '',
    investering: `Skogsveinettet består i dag av ${tall(g.veier.bilveiM / 1000, 1)} km bilvei og ${tall(g.veier.traktorM / 1000, 1)} km traktorvei${g.veier.planlagte ? `, og ${g.veier.planlagte} nye veier er planlagt` : ''}. Investeringer i vei vurderes mot hensyn til friluftsliv, kulturminner, naturmangfold og fare for flom og skred (krav 5), og bygges ikke i nøkkelbiotoper eller BVO. Foryngelse, ungskogpleie og tynning prioriteres for å sikre god tilvekst og et positivt klimabidrag. Skogfond brukes til skogkultur og vei.`,
    retningslinjer: `Hogstform velges ut fra bestandets tilstand, terreng, vindfasthet og miljøverdier. ${a && a.lukketAndel ? `I planperioden er ${tall(a.lukketAndel * 100)} % av foryngelseshogsten planlagt som lukket hogst. ` : ''}Lukket hogst (skjerm-, gruppe- og bledningshogst) vurderes særlig i friluftsområder, nær stier og bebyggelse, i bratt terreng, i kantsoner og der det finnes kjente miljøverdier. ${g.veier.turruterM ? `Langs de ${tall(g.veier.turruterM / 1000, 1)} km merkede turrutene og skiløypene ryddes hogstavfall straks, ruta brukes ikke som kjørevei, og hogst varsles med skilt. ` : ''}Hogstflater tilpasses landskapet, livsløpstrær settes igjen, og kantsoner mot bekker, vann og myr bevares.`,
    oppfolging: `Planen følges opp årlig i SkogIQ ved ajourføring av hogst og tiltak, og revideres senest etter ${REVISJON_AAR} år. Nye miljødata hentes før hver hogst (klarering etter krav 3), og BVO-andelen kontrolleres når planen revideres.`,
  };
}
