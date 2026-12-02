// Innlogging for SkogIQ.ai på serveren. Bare Node sitt standardbibliotek.
//
// To måter (miljøvariabler på serveren, aldri i koden):
//   * Registrering (APP_REGISTRERING=1): alle registrerer seg med brukernavn og passord. Passordene lagres bare som
//     scrypt-hash med eget salt. Brukere og bruksstatistikk lagres i BRUKER_FIL (JSON, f.eks. på et Railway-volum
//     /data/brukere.json); uten BRUKER_FIL holdes de bare i minnet til serveren startes på nytt.
//     APP_BRUKER/APP_PASSORD oppretter administratoren første gang serveren starter (passordet byttes deretter i appen).
//     APP_ADMIN = flere administratornavn (kommaseparert); de er reservert og kan ikke registreres av andre.
//     APP_REGISTRERINGSKODE (valgfri) må oppgis for å registrere seg.
//     Brukernavnet ved registrering er e-postadressen. Glemt passord: lenke på e-post når EPOST_NOKKEL (Resend) og
//     EPOST_FRA er satt; ellers går forespørselen til administrator, som lager en lenke på adminsiden.
//   * Én bruker (APP_BRUKER + APP_PASSORD uten APP_REGISTRERING): som før.
//   Uten noen av dem er innloggingen av.
// Økten er signert (HMAC) og ligger i en HttpOnly-informasjonskapsel, og som Bearer-token for appen på GitHub Pages
// (annen adresse, informasjonskapselen følger ikke med). Nytt passord eller sperring gjør gamle økter ugyldige.
import { createHmac, createHash, timingSafeEqual, randomBytes, scryptSync } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { VILKAR } from './js/personvern.js';
import { rensKommuner } from './js/kommunevelger.js';

export const OKT_NAVN = 'skogiq_okt';
const DAG = 24 * 3600 * 1000;
const b64 = (s) => Buffer.from(s).toString('base64url');
const lik = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
export const GYLDIG_BRUKERNAVN = /^[a-z0-9][a-z0-9._-]{2,31}$/; // eldre brukernavn (f.eks. administratoren fra APP_BRUKER)
export const GYLDIG_EPOST = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const RESET_MS = 60 * 60 * 1000; const RESET_ADMIN_MS = 24 * 3600 * 1000;
// E-postbekreftelse ved registrering: lenken gjelder i 48 timer, og ubekreftede kontoer slettes etter 7 dager.
export const BEKREFT_MS = 48 * 3600000;
export const UBEKREFTET_SLETTES_MS = 7 * 24 * 3600000;
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
export const MIN_PASSORD = 8;
// Profilfelt og maks lengde. Rollen brukes til å tilpasse løsningen (skogeier, bonde, rådgiver, entreprenør).
export const PROFILFELT = { telefon: 30, rolle: 20, foretak: 120, orgnr: 11, adresse: 120, postnr: 4, poststed: 60, kommune: 60, andelslag: 80, om: 600 };
export const ROLLER = ['skogeier', 'bonde', 'radgiver', 'entreprenor', 'annet'];
// Brukerroller (én eller flere per bruker, obligatorisk ved registrering). Lagres i profilen som «roller».
// Den eldre enkeltrollen «rolle» over beholdes bare for å foreslå roller til brukere som ble registrert før.
export const BRUKERROLLER = { skogeier: 'Skogeier/gårdbruker', entreprenor: 'Entreprenør', innkjoper: 'Innkjøper', radgiver: 'Rådgiver / regnskapsfører', offentlig: 'Offentlig' };
// Rådgivere beskriver hva slags rådgiver de er (én eller flere typer og en kort tekst), og velger om skogeiere og
// gårdbrukere kan finne dem og knytte seg til dem under Nettverk (synlig). Lagres i profilen som «radgiver».
export const RADGIVER_TYPER = ['skogbruk', 'landbruk', 'regnskap', 'revisjon', 'skatt', 'juridisk', 'finans', 'forsikring', 'annet'];
export const RADGIVER_MAKS = 600;
export function rensRadgiver(r) {
  if (!r || typeof r !== 'object') return null;
  const typer = [...new Set((Array.isArray(r.typer) ? r.typer : []).map((x) => String(x || '').trim().toLowerCase()).filter((x) => RADGIVER_TYPER.includes(x)))];
  return { typer, beskrivelse: String(r.beskrivelse ?? '').trim().slice(0, RADGIVER_MAKS), synlig: r.synlig === true };
}
// Mangler rådgiveren opplysningene (registrert før de ble innført)? Da må de fylles inn ved innlogging.
export const radgiverMangler = (profil) => (profil?.roller || []).includes('radgiver') && !(profil?.radgiver?.typer?.length && profil.radgiver.beskrivelse && typeof profil.radgiver.synlig === 'boolean');
export const rensRoller = (r) => [...new Set((Array.isArray(r) ? r : r == null ? [] : [r]).map((x) => String(x || '').trim().toLowerCase()).filter((x) => BRUKERROLLER[x]))];
// Versjoner som «1.10» sammenlignes tall for tall. Brukeren må godta på nytt når godtatt versjon er eldre enn kreverGodkjenning.
export const sammenlignVersjon = (a, b) => { const x = String(a || '0').split('.').map(Number); const y = String(b || '0').split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return Math.sign(d); } return 0; };
// En godkjent versjon er gyldig fra og med kreverGodkjenning til og med gjeldende versjon (små endringer krever ikke ny
// godkjenning, og en nettleser med eldre side kan fortsatt registrere seg).
export const gyldigVilkarVersjon = (v) => typeof v === 'string' && sammenlignVersjon(v, VILKAR.kreverGodkjenning) >= 0 && sammenlignVersjon(v, VILKAR.versjon) <= 0;
export const maaGodta = (b) => !!b && (!b.vilkar?.versjon || sammenlignVersjon(b.vilkar.versjon, VILKAR.kreverGodkjenning) < 0);
const dagNokkel = (t) => new Date(t).toISOString().slice(0, 10);
const tekst = (v, n) => String(v ?? '').trim().slice(0, n);

// scrypt med eget salt per bruker (N = 2^14, r = 8, p = 1 → ca. 16 MB og noen titalls millisekunder).
export function hashPassord(passord, salt = randomBytes(16).toString('hex')) { return { salt, hash: scryptSync(String(passord), salt, 32, { N: 16384, r: 8, p: 1 }).toString('hex') }; }
const riktigPassord = (passord, b) => b?.hash && lik(hashPassord(passord, b.salt).hash, b.hash);

// Brukere og bruk i én JSON-fil. Skrives samlet etter et halvt sekund, via midlertidig fil (aldri halvskrevet).
export function lagBrukerlager({ fil = null, naa = () => Date.now() } = {}) {
  let data = { hemmelighet: randomBytes(32).toString('hex'), brukere: {}, bruk: {} };
  let lest = false;
  if (fil) { try { data = { ...data, ...JSON.parse(readFileSync(fil, 'utf8')) }; lest = true; } catch { /* ny fil */ } }
  let timer = null;
  const lagre = () => { if (!fil) return; clearTimeout(timer); timer = setTimeout(() => { try { writeFileSync(`${fil}.tmp`, JSON.stringify(data)); renameSync(`${fil}.tmp`, fil); } catch (e) { console.error('Klarte ikke å lagre brukerne:', e.message); } }, 500); };
  if (fil && !lest) lagre();
  return {
    permanent: !!fil, data,
    hent: (u) => data.brukere[String(u || '').toLowerCase()] || null,
    // Brukernavn eller e-post (eldre brukere kan ha et brukernavn og e-post i tillegg).
    finn(u) { const k = String(u || '').trim().toLowerCase(); return data.brukere[k] || Object.values(data.brukere).find((b) => b.epost && b.epost.toLowerCase() === k) || null; },
    finnReset(h) { return Object.values(data.brukere).find((b) => b.reset?.hash && lik(b.reset.hash, h)) || null; },
    alle: () => Object.values(data.brukere),
    lagre(b) { data.brukere[b.navn] = b; lagre(); return b; },
    slett(u) { delete data.brukere[u]; for (const d of Object.values(data.bruk)) delete d[u]; lagre(); },
    // Bruk per dag og bruker: s = sidevisninger, k = kall til serveren, m = aktive minutter, f = faner/moduler.
    bruk(u, type, detalj = '') {
      if (data.brukere[u]?.ingenStatistikk) { const b = data.brukere[u]; b.sistAktiv = naa(); return; }
      const dag = dagNokkel(naa()); const d = data.bruk[dag] || (data.bruk[dag] = {}); const x = d[u] || (d[u] = { s: 0, k: 0, m: 0, f: {} });
      if (type === 'side') x.s++; else if (type === 'kall') x.k++; else if (type === 'aktiv') x.m += 1; else if (type === 'fane' && detalj) x.f[detalj] = (x.f[detalj] || 0) + 1;
      const b = data.brukere[u]; if (b) b.sistAktiv = naa();
      // Hold 400 dager
      const dager = Object.keys(data.bruk); if (dager.length > 400) for (const k of dager.sort().slice(0, dager.length - 400)) delete data.bruk[k];
      lagre();
    },
    flush() { if (fil) { clearTimeout(timer); writeFileSync(`${fil}.tmp`, JSON.stringify(data)); renameSync(`${fil}.tmp`, fil); } },
  };
}

// sendEpost({ til, emne, tekst }) → Promise: sender e-post (glemt passord). Uten den går forespørselen til administrator.
export function lagInnlogging({ bruker = '', passord = '', hemmelighet = '', registrering = false, fil = null, admin = '', kode = '', dager = 30, naa = () => Date.now(), lager = null, sendEpost = null, ekstraBruker = null, vedSlett = null, eksport = null, bekreftEpost = !!sendEpost } = {}) {
  const enkel = !!(bruker && passord);
  const aktiv = enkel || !!registrering;
  const store = registrering ? (lager || lagBrukerlager({ fil, naa })) : null;
  const admins = new Set(String(admin || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
  // Administratoren fra APP_BRUKER/APP_PASSORD opprettes første gang (endres ikke senere – passordet byttes i appen).
  if (store && enkel && !store.hent(bruker)) { store.lagre({ navn: bruker.toLowerCase(), visning: bruker, epost: '', ...hashPassord(passord), pv: 0, rolle: 'admin', sperret: false, opprettet: naa(), innlogginger: 0 }); admins.add(bruker.toLowerCase()); }
  // Uten egen hemmelighet: tilfeldig og lagret med brukerne (registrering), eller avledet av brukernavn og passord (én bruker).
  const nokkel = hemmelighet || (store ? store.data.hemmelighet : createHash('sha256').update(`skogiq|${bruker}|${passord}`).digest('hex'));
  const signer = (data) => createHmac('sha256', nokkel).update(data).digest('base64url');
  const feil = new Map(); // ip → [tidspunkter for feil passord]
  const reg = new Map(); // ip → [tidspunkter for registreringer]
  const glemtIp = new Map(); // ip → [tidspunkter for «glemt passord»]
  const nyReset = (b, ms) => { const token = randomBytes(24).toString('base64url'); store.lagre({ ...b, reset: { hash: sha(token), exp: naa() + ms } }); return token; };
  const erAdmin = (u) => { const b = store?.hent(u); return !!(store ? b && (b.rolle === 'admin' || admins.has(b.navn)) : enkel && u === bruker); };
  const offentlig = (b) => ({ bruker: b.navn, navn: b.visning || b.navn, epost: b.epost || '', admin: erAdmin(b.navn), roller: b.profil?.roller || [], ...(b.profil ? { profil: b.profil } : {}), radgiverMangler: radgiverMangler(b.profil), vilkar: { godtatt: b.vilkar?.versjon || null, tid: b.vilkar?.tid || null, gjeldende: VILKAR.versjon, kreves: maaGodta(b) }, statistikk: !b.ingenStatistikk });
  // Godkjenning av vilkår og personvernerklæring: siste godkjenning, og en logg over alle (dokumentasjon).
  const godkjenning = (b, versjon, kilde) => { const v = { versjon, tid: naa(), kilde }; return { vilkar: v, vilkarLogg: [...(b.vilkarLogg || []), v].slice(-20) }; };
  const finn = (u) => store?.finn(u) || null;
  // E-postbekreftelse: krever at e-post kan sendes. Kontoer fra før funksjonen kom (uten «ubekreftet») er gyldige.
  const bekreft = !!(bekreftEpost && sendEpost && store);
  const bekreftIp = new Map(); // ip → [tidspunkter for «send ny lenke»]
  const nyBekreftKode = (b) => { const token = randomBytes(24).toString('base64url'); store.lagre({ ...b, ubekreftet: { hash: sha(token), exp: naa() + BEKREFT_MS, sendt: naa() } }); return token; };
  const sendBekreftelse = (b, token, lagLenke) => sendEpost({ til: b.epost, emne: 'Bekreft e-postadressen din – SkogIQ.ai', tekst: `Hei ${b.visning || ''}!\n\nTakk for at du registrerte deg i SkogIQ.ai. Åpne lenken for å bekrefte e-postadressen din og ta i bruk kontoen. Lenken gjelder i 48 timer:\n\n${lagLenke(token)}\n\nHar du ikke registrert deg, kan du se bort fra e-posten. Kontoen slettes da automatisk etter 7 dager.\n\nHilsen SkogIQ.ai` });
  // Ubekreftede kontoer slettes etter 7 dager (personvern: lagres ikke lenger enn nødvendig).
  const ryddUbekreftede = () => { if (!store) return; const t = naa(); for (const b of store.alle()) if (b.ubekreftet && t - (b.opprettet || 0) > UBEKREFTET_SLETTES_MS) store.slett(b.navn); };
  return {
    aktiv, registrering: !!store, permanent: store ? store.permanent : true, kodeKreves: !!(store && kode), epostAktiv: !!sendEpost, bekreftEpost: bekreft, dager, lager: store,
    erAdmin,
    lagToken(u = bruker) { const b = store?.hent(u); const data = b64(JSON.stringify({ u: b ? b.navn : u, pv: b?.pv || 0, exp: naa() + dager * DAG, n: randomBytes(6).toString('hex') })); return `${data}.${signer(data)}`; },
    lesToken(t) {
      if (typeof t !== 'string' || !t.includes('.')) return null;
      const [data, sig] = t.split('.');
      if (!sig || !lik(sig, signer(data))) return null;
      let o; try { o = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')); } catch { return null; }
      if (!(o.exp > naa())) return null;
      if (!store) return o.u === bruker ? o : null;
      const b = store.hent(o.u); return b && !b.sperret && !b.ubekreftet && (b.pv || 0) === (o.pv || 0) ? o : null;
    },
    // Høyst 10 feil passord per IP-adresse på 15 minutter.
    sperret(ip) { const t = naa(); const l = (feil.get(ip) || []).filter((x) => t - x < 15 * 60000); feil.set(ip, l); return l.length >= 10; },
    sjekk(ip, b, p) {
      if (this.sperret(ip)) return { ok: false, sperret: true };
      const navn = String(b || '').trim().toLowerCase();
      let ok = false; let blokkert = false; let ubekreftet = false;
      let funnet = null;
      if (store) { const x = finn(navn); ok = !!x && riktigPassord(String(p || ''), x); if (ok && x.sperret) { ok = false; blokkert = true; } if (ok && x.ubekreftet) { ok = false; blokkert = true; ubekreftet = true; } if (ok) { funnet = x.navn; store.lagre({ ...x, sistInnlogget: naa(), innlogginger: (x.innlogginger || 0) + 1 }); } }
      else ok = aktiv && lik(navn, bruker.toLowerCase()) && lik(String(p || ''), passord);
      if (!ok && !blokkert) { feil.get(ip).push(naa()); if (feil.size > 10000) feil.delete(feil.keys().next().value); }
      return { ok, blokkert, ubekreftet, bruker: ok ? (store ? funnet : bruker) : null };
    },
    registrer(ip, { bruker: b, passord: p, navn, kode: k, roller, vilkar } = {}) {
      if (!store) return { feil: 'Registrering er ikke slått på', status: 403 };
      const t = naa(); const l = (reg.get(ip) || []).filter((x) => t - x < 3600000); reg.set(ip, l);
      if (l.length >= 5) return { feil: 'For mange registreringer fra denne adressen – prøv igjen om en time', status: 429 };
      if (kode && !lik(String(k || '').trim(), kode)) return { feil: 'Feil registreringskode', status: 403 };
      const u = String(b || '').trim().toLowerCase();
      if (u.length > 120 || !GYLDIG_EPOST.test(u)) return { feil: 'Brukernavnet er e-postadressen din – skriv en gyldig e-postadresse', status: 400 };
      if (String(p || '').length < MIN_PASSORD) return { feil: `Passordet må ha minst ${MIN_PASSORD} tegn`, status: 400 };
      if (String(p).toLowerCase().includes(u.split('@')[0])) return { feil: 'Passordet kan ikke inneholde e-postnavnet ditt', status: 400 };
      ryddUbekreftede();
      // Ubekreftet konto med utløpt lenke: registreringen kan gjøres på nytt (noen kan ha skrevet feil adresse).
      { const x = finn(u); if (x?.ubekreftet && !(x.ubekreftet.exp > t)) store.slett(x.navn); }
      if (finn(u)?.ubekreftet) return { feil: 'E-postadressen venter på bekreftelse – sjekk innboksen (også søppelpost), eller be om en ny lenke', status: 409, ubekreftet: true };
      if (finn(u)) return { feil: 'E-postadressen er allerede registrert – bruk «Glemt passord» hvis du ikke husker passordet', status: 409 };
      // Administratornavnene (APP_ADMIN) er reservert: ellers kunne hvem som helst registrere dem først og bli admin.
      if (admins.has(u)) return { feil: 'Brukernavnet er reservert', status: 403 };
      const rr = rensRoller(roller); if (!rr.length) return { feil: 'Velg minst én rolle (skogeier, entreprenør, innkjøper, rådgiver/regnskapsfører eller offentlig)', status: 400 };
      if (!gyldigVilkarVersjon(vilkar)) return { feil: 'Du må godta brukervilkårene og personvernerklæringen for å registrere deg', status: 400 };
      l.push(t);
      const ny = store.lagre({ navn: u, visning: tekst(navn, 80) || u.split('@')[0], epost: u, ...hashPassord(p), pv: 0, rolle: 'bruker', sperret: false, opprettet: t, sistInnlogget: bekreft ? null : t, innlogginger: bekreft ? 0 : 1, profil: { roller: rr }, ...godkjenning({}, vilkar, 'registrering') });
      if (bekreft) return { ok: true, bruker: ny.navn, bekreft: true, kode: nyBekreftKode(ny) };
      return { ok: true, bruker: ny.navn };
    },
    // Sender bekreftelsen etter registrering. Feiler sendingen, slettes kontoen igjen, så brukeren kan prøve på nytt.
    async sendRegistreringsbekreftelse(u, kode, lagLenke) {
      const b = store?.hent(u); if (!b) return { feil: 'Finner ikke brukeren', status: 404 };
      try { await sendBekreftelse(b, kode, lagLenke); return { ok: true, bekreft: true, epost: b.epost }; } catch (e) { console.error('E-post feilet:', e.message); store.slett(b.navn); return { feil: 'Klarte ikke å sende e-post til adressen – sjekk at den er riktig, og prøv igjen om litt', status: 502 }; }
    },
    // Lenken fra e-posten: kontoen blir gyldig, og brukeren logges inn.
    bekreft(token) {
      if (!store) return { feil: 'Registrering er ikke slått på', status: 400 };
      const h = token ? sha(String(token)) : ''; const b = h ? store.alle().find((x) => x.ubekreftet?.hash && lik(x.ubekreftet.hash, h)) : null;
      if (!b) return { feil: 'Lenken er ugyldig eller allerede brukt. Prøv å logge inn.', status: 400 };
      if (!(b.ubekreftet.exp > naa())) return { feil: 'Lenken er utløpt – be om en ny lenke', status: 400, utlopt: true };
      const { ubekreftet, ...rest } = b; const t = naa();
      store.lagre({ ...rest, bekreftet: t, sistInnlogget: t, innlogginger: (b.innlogginger || 0) + 1 });
      return { ok: true, bruker: b.navn };
    },
    // Ny bekreftelseslenke. Svarer likt uansett om adressen finnes, så ingen kan finne ut hvem som er registrert.
    async nyBekreftelse(ip, adresse, lagLenke) {
      if (!bekreft) return { feil: 'E-postbekreftelse er ikke slått på', status: 400 };
      const t = naa(); const l = (bekreftIp.get(ip) || []).filter((x) => t - x < 3600000); bekreftIp.set(ip, l);
      if (l.length >= 5) return { feil: 'For mange forsøk – prøv igjen om en time', status: 429 }; l.push(t);
      const b = finn(adresse);
      if (b?.ubekreftet && !b.sperret && !(t - (b.ubekreftet.sendt || 0) < 60000)) { try { await sendBekreftelse(b, nyBekreftKode(b), lagLenke); } catch (e) { console.error('E-post feilet:', e.message); } }
      return { ok: true };
    },
    // Bytt passord og/eller e-post (e-posten brukes til «glemt passord»). Krever nåværende passord.
    byttPassord(u, gammelt, nytt, epost) {
      const b = store?.hent(u); if (!b) return { feil: 'Passord kan bare byttes når registrering er slått på', status: 400 };
      if (!riktigPassord(String(gammelt || ''), b)) return { feil: 'Feil nåværende passord', status: 401 };
      let ny = { ...b };
      if (epost !== undefined && String(epost).trim().toLowerCase() !== (b.epost || '')) {
        const e = String(epost || '').trim().toLowerCase();
        if (e && !GYLDIG_EPOST.test(e)) return { feil: 'Ugyldig e-postadresse', status: 400 };
        if (e && finn(e) && finn(e).navn !== b.navn) return { feil: 'E-postadressen brukes av en annen bruker', status: 409 };
        ny.epost = e;
      }
      if (nytt) {
        if (String(nytt).length < MIN_PASSORD) return { feil: `Passordet må ha minst ${MIN_PASSORD} tegn`, status: 400 };
        ny = { ...ny, ...hashPassord(nytt), pv: (b.pv || 0) + 1 };
      }
      store.lagre(ny); return { ok: true };
    },
    // Glemt passord: lenke på e-post (gyldig 1 time), eller forespørsel til administrator. Svarer likt uansett om
    // adressen finnes, så ingen kan finne ut hvem som er registrert.
    async glemt(ip, adresse, lagLenke) {
      if (!store) return { feil: 'Registrering er ikke slått på', status: 400 };
      const t = naa(); const l = (glemtIp.get(ip) || []).filter((x) => t - x < 3600000); glemtIp.set(ip, l);
      if (l.length >= 5) return { feil: 'For mange forsøk – prøv igjen om en time', status: 429 }; l.push(t);
      const b = finn(adresse); const svar = { ok: true, epost: !!sendEpost };
      if (!b || b.sperret) return svar;
      if (sendEpost && b.epost) {
        const token = nyReset(b, RESET_MS);
        try { await sendEpost({ til: b.epost, emne: 'Nytt passord til SkogIQ.ai', tekst: `Hei ${b.visning || ''}!\n\nNoen (forhåpentlig du) ba om nytt passord til SkogIQ.ai. Åpne lenken for å velge et nytt passord. Den gjelder i én time:\n\n${lagLenke(token)}\n\nBa du ikke om dette, kan du se bort fra e-posten. Passordet ditt er ikke endret.\n\nHilsen SkogIQ.ai` }); return svar; } catch (e) { console.error('E-post feilet:', e.message); }
      }
      store.lagre({ ...store.hent(b.navn), glemt: t }); return { ...svar, epost: false };
    },
    tilbakestill(token, nytt) {
      if (!store) return { feil: 'Registrering er ikke slått på', status: 400 };
      const b = token ? store.finnReset(sha(token)) : null;
      if (!b || !(b.reset.exp > naa())) return { feil: 'Lenken er ugyldig eller utløpt – be om en ny', status: 400 };
      if (String(nytt || '').length < MIN_PASSORD) return { feil: `Passordet må ha minst ${MIN_PASSORD} tegn`, status: 400 };
      const { reset, glemt, ubekreftet, ...rest } = b; if (ubekreftet) rest.bekreftet = naa(); if (b.sperret) return { feil: 'Brukeren er sperret. Kontakt administrator.', status: 403 };
      store.lagre({ ...rest, ...hashPassord(nytt), pv: (b.pv || 0) + 1 });
      return { ok: true, bruker: b.navn };
    },
    // Administrator lager lenke for nytt passord (gyldig 24 timer) når e-post ikke er satt opp.
    adminLenke(u) { const b = store?.hent(u); if (!b) return { feil: 'Finner ikke brukeren', status: 404 }; return { ok: true, token: nyReset(b, RESET_ADMIN_MS), epost: b.epost || '', navn: b.visning || b.navn }; },
    // Godta gjeldende vilkår (ved neste innlogging etter en vesentlig endring, eller for eldre brukere).
    godtaVilkar(u, versjon) {
      const b = store?.hent(u); if (!b) return { feil: 'Krever registrering', status: 400 };
      if (!gyldigVilkarVersjon(versjon)) return { feil: 'Vilkårene er oppdatert – last siden på nytt', status: 409 };
      store.lagre({ ...b, ...godkjenning(b, versjon, 'innlogging') }); return { ok: true, vilkar: offentlig(store.hent(u)).vilkar };
    },
    // Personverninnstillinger: statistikk = false slår av bruksstatistikken for brukeren (protest, GDPR art. 21).
    innstillinger(u, { statistikk } = {}) {
      const b = store?.hent(u); if (!b) return { feil: 'Krever registrering', status: 400 };
      if (typeof statistikk === 'boolean') { const ny = { ...b, ingenStatistikk: !statistikk }; if (!statistikk) for (const d of Object.values(store.data.bruk)) delete d[b.navn]; store.lagre(ny); }
      return { ok: true, statistikk: !store.hent(u).ingenStatistikk };
    },
    // Innsyn og dataportabilitet (GDPR art. 15 og 20): alt som er lagret om brukeren, uten passord-hash.
    mineData(u) {
      const b = store?.hent(u); if (!b) return null;
      const { hash, salt, reset, pv, ubekreftet, ...konto } = b;
      const bruk = Object.fromEntries(Object.entries(store.data.bruk).filter(([, d]) => d[b.navn]).map(([dag, d]) => [dag, d[b.navn]]));
      let ekstra = {}; try { ekstra = eksport ? eksport(b.navn) || {} : {}; } catch (e) { console.error('Eksport feilet:', e.message); }
      return { eksportert: new Date(naa()).toISOString(), tjeneste: 'SkogIQ.ai', vilkarGjeldende: VILKAR.versjon, konto, bruksstatistikk: bruk, ...ekstra };
    },
    // Slett egen konto (GDPR art. 17). Krever passordet. Administratorer slettes av en annen administrator.
    slettMeg(u, passord) {
      const b = store?.hent(u); if (!b) return { feil: 'Krever registrering', status: 400 };
      if (!riktigPassord(String(passord || ''), b)) return { feil: 'Feil passord', status: 401 };
      if (erAdmin(b.navn)) return { feil: 'Administratorer kan ikke slette seg selv. Be en annen administrator om å gjøre det.', status: 400 };
      store.slett(b.navn); try { vedSlett?.(b.navn, b); } catch (e) { console.error('Sletting av brukerdata feilet:', e.message); }
      return { ok: true };
    },
    bruk(u, type, detalj) { if (store?.hent(u)) store.bruk(store.hent(u).navn, type, tekst(detalj, 40)); },
    // Profil: navn og kontaktinformasjon, rolle og gård/foretak. Lagres sammen med brukeren.
    hentProfil(u) { const b = store?.hent(u); return b ? { navn: b.visning || b.navn, epost: b.epost || '', ...(b.profil || {}) } : null; },
    lagreProfil(u, data = {}) {
      const b = store?.hent(u); if (!b) return { feil: 'Profil krever at registrering er slått på', status: 400 };
      const navn = tekst(data.navn, 80); if (!navn) return { feil: 'Skriv navnet ditt', status: 400 };
      const p = {};
      for (const [k, n] of Object.entries(PROFILFELT)) if (data[k] != null) p[k] = tekst(data[k], n);
      if (p.rolle && !ROLLER.includes(p.rolle)) return { feil: 'Ukjent rolle', status: 400 };
      if (data.roller !== undefined) { const rr = rensRoller(data.roller); if (!rr.length) return { feil: 'Velg minst én rolle', status: 400 }; p.roller = rr; }
      // Kommuner (innkjøpere og entreprenører: hvor de opererer; skogeiere: hvor de har skog). [{ nr, navn }].
      if (data.kommuner !== undefined) p.kommuner = rensKommuner(data.kommuner);
      if (data.radgiver !== undefined) {
        const rg = rensRadgiver(data.radgiver); if (!rg) return { feil: 'Ugyldige rådgiveropplysninger', status: 400 };
        if (!rg.typer.length) return { feil: 'Velg hva slags rådgiver du er', status: 400 };
        if (rg.beskrivelse.length < 10) return { feil: 'Beskriv kort hva du hjelper skogeiere og gårdbrukere med', status: 400 };
        if (typeof data.radgiver.synlig !== 'boolean') return { feil: 'Velg om skogeiere og gårdbrukere kan knytte seg til deg', status: 400 };
        p.radgiver = rg;
      }
      if (p.telefon && !/^[+\d\s()-]{5,30}$/.test(p.telefon)) return { feil: 'Ugyldig telefonnummer', status: 400 };
      if (p.orgnr && !/^\d{3}\s?\d{3}\s?\d{3}$/.test(p.orgnr)) return { feil: 'Organisasjonsnummer har 9 siffer', status: 400 };
      if (p.postnr && !/^\d{4}$/.test(p.postnr)) return { feil: 'Postnummer har 4 siffer', status: 400 };
      store.lagre({ ...b, visning: navn, profil: { ...(b.profil || {}), ...p, endret: naa() } });
      return { ok: true, profil: this.hentProfil(u) };
    },
    meg(u) { const b = store?.hent(u); return b ? offentlig(b) : u ? { bruker: u, navn: u, epost: '', admin: erAdmin(u) } : null; },
    // Oversikt for administratoren: brukerne med bruk, og bruk per dag og per modul de siste «dager» dagene.
    // «Skogen siste døgn» for alle innloggede: bare antall – ingen navn. timer[i] = antall med siste aktivitet for i–i+1 timer siden.
    skogen() {
      const t = naa(); const timer = Array(24).fill(0); let siste24 = 0; let naaAntall = 0;
      for (const b of store ? store.alle() : []) { const d = t - (b.sistAktiv || 0); if (!b.sistAktiv || d > DAG || d < -60000) continue; siste24++; if (d <= 5 * 60000) naaAntall++; timer[Math.min(23, Math.max(0, Math.floor(d / 3600000)))]++; }
      return { siste24, naa: naaAntall, timer };
    },
    oversikt({ antallDager = 30 } = {}) {
      if (!store) return { brukere: [], dager: [], faner: {}, permanent: true };
      ryddUbekreftede();
      const dagliste = []; for (let i = antallDager - 1; i >= 0; i--) dagliste.push(dagNokkel(naa() - i * DAG));
      const perBruker = {}; const faner = {};
      const dagRader = dagliste.map((d) => {
        const x = store.data.bruk[d] || {}; let s = 0; let k = 0; let m = 0;
        for (const [u, v] of Object.entries(x)) { s += v.s; k += v.k; m += v.m; const p = perBruker[u] || (perBruker[u] = { dager: 0, s: 0, k: 0, m: 0, f: {} }); p.dager++; p.s += v.s; p.k += v.k; p.m += v.m; for (const [f, n] of Object.entries(v.f || {})) { p.f[f] = (p.f[f] || 0) + n; faner[f] = (faner[f] || 0) + n; } }
        return { dag: d, aktive: Object.keys(x).length, sider: s, kall: k, minutter: m };
      });
      const iDag = dagNokkel(naa()); const aktiveSiden = (n) => store.alle().filter((b) => b.sistAktiv && b.sistAktiv > naa() - n * DAG).length;
      return {
        permanent: store.permanent, totalt: store.alle().length, aktiveIdag: (store.data.bruk[iDag] && Object.keys(store.data.bruk[iDag]).length) || 0, aktive7: aktiveSiden(7), aktive30: aktiveSiden(30),
        dager: dagRader, faner,
        brukere: store.alle().map((b) => ({ ...offentlig(b), ...(ekstraBruker ? ekstraBruker(b.navn) : {}), profil: b.profil || null, rolle: b.rolle, sperret: !!b.sperret, ubekreftet: !!b.ubekreftet, glemt: b.glemt || null, opprettet: b.opprettet, sistInnlogget: b.sistInnlogget || null, sistAktiv: b.sistAktiv || null, innlogginger: b.innlogginger || 0, ...(perBruker[b.navn] ? { aktiveDager: perBruker[b.navn].dager, sider: perBruker[b.navn].s, kall: perBruker[b.navn].k, minutter: perBruker[b.navn].m, faner: perBruker[b.navn].f } : { aktiveDager: 0, sider: 0, kall: 0, minutter: 0, faner: {} }) })).sort((a, b) => (b.sistAktiv || 0) - (a.sistAktiv || 0)),
      };
    },
    endreBruker(adminU, u, handling) {
      const b = store?.hent(u); if (!b) return { feil: 'Finner ikke brukeren', status: 404 };
      if (b.navn === String(adminU).toLowerCase() && ['sperr', 'slett', 'fjern-admin'].includes(handling)) return { feil: 'Du kan ikke sperre, slette eller fjerne admin for deg selv', status: 400 };
      if (handling === 'sperr') store.lagre({ ...b, sperret: true, pv: (b.pv || 0) + 1 });
      else if (handling === 'aapne') store.lagre({ ...b, sperret: false });
      else if (handling === 'bekreft') { if (!b.ubekreftet) return { feil: 'Brukeren er allerede bekreftet', status: 400 }; const { ubekreftet, ...rest } = b; store.lagre({ ...rest, bekreftet: naa(), bekreftetAv: String(adminU).toLowerCase() }); }
      else if (handling === 'admin') store.lagre({ ...b, rolle: 'admin' });
      else if (handling === 'fjern-admin') { if (admins.has(b.navn)) return { feil: 'Brukeren er admin via APP_ADMIN på serveren', status: 400 }; store.lagre({ ...b, rolle: 'bruker' }); }
      else if (handling === 'slett') { store.slett(b.navn); try { vedSlett?.(b.navn, b); } catch (e) { console.error('Sletting av brukerdata feilet:', e.message); } }
      else return { feil: 'Ukjent handling', status: 400 };
      return { ok: true };
    },
    fraForesporsel(req) {
      const a = req.headers.authorization || ''; if (a.startsWith('Bearer ')) return this.lesToken(a.slice(7).trim());
      const c = String(req.headers.cookie || '').split(/;\s*/).find((x) => x.startsWith(`${OKT_NAVN}=`));
      return c ? this.lesToken(decodeURIComponent(c.slice(OKT_NAVN.length + 1))) : null;
    },
  };
}

// Det som kan hentes uten innlogging: innloggingssiden, helsesjekken, ikoner og manifester (lastes uten
// informasjonskapsel når appen installeres).
const APENT = /^\/(logginn\.html|personvern\.html|js\/personvern\.js|js\/epost\.js|js\/profilbilde-ui\.js|js\/kommunevelger\.js|js\/versjon\.js|js\/sprak\.js|js\/sprak-en\.js|tilbud\.html|js\/tilbud-svar\.js|tommer\.html|js\/tommer-svar\.js|js\/tommer-felles\.js|js\/innlogging\.js|healthz|api\/logginn|api\/registrer|api\/bekreft|api\/bekreft\/ny|api\/glemt|api\/tilbakestill|api\/meg|icon\.svg|ikon-[\w-]+\.png|manifest\.webmanifest|felt\.webmanifest|favicon\.ico)$/;
const TILLATT_OPPHAV = /^(https:\/\/(skogiq-production\.up\.railway\.app|trond-web\.github\.io)|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
export const corsFor = (req) => { const o = req.headers.origin; return o && TILLATT_OPPHAV.test(o) ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {}; };
const ip = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || '?';
const kapsel = (req, verdi, maxAlder) => `${OKT_NAVN}=${encodeURIComponent(verdi)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAlder}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;
const API_STIER = ['/api/logginn', '/api/loggut', '/api/meg', '/api/registrer', '/api/bekreft', '/api/bekreft/ny', '/api/glemt', '/api/tilbakestill', '/api/passord', '/api/bruk', '/api/admin/oversikt', '/api/admin/bruker', '/api/samtykke', '/api/konto/eksport', '/api/konto/slett', '/api/konto/innstillinger', '/api/skogen'];
// Lenke for nytt passord på samme adresse som forespørselen kom til (Railway), ikke en adresse klienten oppgir.
const bekreftLenke = (req, token) => resetLenke(req, token).replace('#tilbakestill=', '#bekreft=');
const resetLenke = (req, token) => `${req.headers['x-forwarded-proto'] === 'https' || /railway\.app$/.test(req.headers.host || '') ? 'https' : 'http'}://${req.headers.host || 'localhost'}/logginn.html#tilbakestill=${token}`;

// Innlogging, registrering, passord, bruk og admin. Gir true når forespørselen er håndtert.
export function innloggingApi(inn, req, res, sti, ekstraHoder = {}) {
  if (!API_STIER.includes(sti)) return false;
  const json = (status, obj, hoder = {}) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsFor(req), ...ekstraHoder, ...hoder }); res.end(JSON.stringify(obj)); };
  const okt = inn.fraForesporsel(req);
  if (sti === '/api/meg') { return json(inn.aktiv && !okt ? 401 : 200, { aktiv: inn.aktiv, registrering: inn.registrering, kodeKreves: inn.kodeKreves, epost: inn.epostAktiv, bekreftEpost: inn.bekreftEpost, ...(okt ? inn.meg(okt.u) : { bruker: null }), utloper: okt?.exp || null }), true; }
  if (sti === '/api/skogen') return json(okt ? 200 : 401, okt ? inn.skogen() : { feil: 'Logg inn i SkogIQ.ai', innlogging: true }), true;
  if (sti === '/api/admin/oversikt') {
    if (!okt || !inn.erAdmin(okt.u)) return json(okt ? 403 : 401, { feil: 'Bare for administrator', innlogging: !okt }), true;
    const n = Math.min(400, Math.max(7, Number(new URL(req.url, 'http://x').searchParams.get('dager')) || 30));
    return json(200, inn.oversikt({ antallDager: n })), true;
  }
  if (sti === '/api/konto/eksport') {
    if (!okt) return json(401, { feil: 'Logg inn i SkogIQ.ai', innlogging: true }), true;
    const d = inn.mineData(okt.u); if (!d) return json(400, { feil: 'Krever registrering' }), true;
    return json(200, d, { 'Content-Disposition': `attachment; filename="skogiq-mine-data-${new Date().toISOString().slice(0, 10)}.json"` }), true;
  }
  if (req.method !== 'POST') return json(405, { feil: 'Metoden er ikke tillatt' }), true;
  if (sti === '/api/loggut') return json(200, { ok: true }, { 'Set-Cookie': kapsel(req, '', 0) }), true;
  let len = 0; const deler = [];
  req.on('data', (d) => { len += d.length; if (len > 4096) req.destroy(); else deler.push(d); });
  req.on('end', async () => {
    let b = {}; try { b = JSON.parse(Buffer.concat(deler).toString('utf8') || '{}'); } catch { /* tom */ }
    const loggInn = (u, status = 200) => { const token = inn.lagToken(u); json(status, { token, utloper: Date.now() + inn.dager * DAG, ...inn.meg(u) }, { 'Set-Cookie': kapsel(req, token, inn.dager * 86400) }); };
    if (sti === '/api/logginn') {
      if (!inn.aktiv) return json(200, { aktiv: false, token: null });
      const r = inn.sjekk(ip(req), b.bruker, b.passord);
      if (r.sperret) return json(429, { feil: 'For mange forsøk – vent 15 minutter' });
      if (r.ubekreftet) return json(403, { feil: 'Bekreft e-postadressen din først. Vi har sendt deg en e-post med en lenke – sjekk også søppelpost.', ubekreftet: true });
      if (r.blokkert) return json(403, { feil: 'Brukeren er sperret. Kontakt administrator.' });
      if (!r.ok) return json(401, { feil: 'Feil brukernavn eller passord' });
      inn.bruk(r.bruker, 'side'); return loggInn(r.bruker);
    }
    if (sti === '/api/registrer') {
      const r = inn.registrer(ip(req), b); if (r.feil) return json(r.status || 400, { feil: r.feil, ...(r.ubekreftet ? { ubekreftet: true } : {}) });
      if (!r.bekreft) return loggInn(r.bruker, 201);
      const s = await inn.sendRegistreringsbekreftelse(r.bruker, r.kode, (t) => bekreftLenke(req, t));
      return s.feil ? json(s.status || 400, { feil: s.feil }) : json(201, { ok: true, bekreft: true, epost: s.epost });
    }
    if (sti === '/api/bekreft') { const r = inn.bekreft(b.token); if (r.feil) return json(r.status || 400, { feil: r.feil, ...(r.utlopt ? { utlopt: true } : {}) }); inn.bruk(r.bruker, 'side'); return loggInn(r.bruker); }
    if (sti === '/api/bekreft/ny') { const r = await inn.nyBekreftelse(ip(req), b.epost, (t) => bekreftLenke(req, t)); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r); }
    if (sti === '/api/glemt') { const r = await inn.glemt(ip(req), b.epost, (t) => resetLenke(req, t)); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r); }
    if (sti === '/api/tilbakestill') { const r = inn.tilbakestill(b.token, b.passord); if (r.feil) return json(r.status || 400, { feil: r.feil }); inn.bruk(r.bruker, 'side'); return loggInn(r.bruker); }
    if (!okt) return json(401, { feil: 'Logg inn i SkogIQ.ai', innlogging: true });
    if (sti === '/api/passord') { const r = inn.byttPassord(okt.u, b.gammelt, b.nytt, b.epost); if (r.feil) return json(r.status || 400, { feil: r.feil }); return loggInn(okt.u); }
    if (sti === '/api/samtykke') { const r = inn.godtaVilkar(okt.u, b.versjon); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r); }
    if (sti === '/api/konto/innstillinger') { const r = inn.innstillinger(okt.u, b); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, r); }
    if (sti === '/api/konto/slett') { const r = inn.slettMeg(okt.u, b.passord); if (r.feil) return json(r.status || 400, { feil: r.feil }); return json(200, { ok: true }, { 'Set-Cookie': kapsel(req, '', 0) }); }
    if (sti === '/api/bruk') { if (['aktiv', 'fane'].includes(b.type)) inn.bruk(okt.u, b.type, b.detalj); return json(200, { ok: true }); }
    if (sti === '/api/admin/bruker') {
      if (!inn.erAdmin(okt.u)) return json(403, { feil: 'Bare for administrator' });
      if (b.handling === 'lenke') { const r = inn.adminLenke(b.bruker); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, { ok: true, lenke: resetLenke(req, r.token), epost: r.epost, navn: r.navn }); }
      const r = inn.endreBruker(okt.u, b.bruker, b.handling); return r.feil ? json(r.status || 400, { feil: r.feil }) : json(200, { ok: true });
    }
    return json(404, { feil: 'Finnes ikke' });
  });
  return true;
}

// Stopper forespørsler uten gyldig økt. Sider sendes til innloggingen, alt annet får 401. Gir true når stoppet.
// For innloggede brukere telles sidevisninger og kall til serveren (bruksstatistikken).
export function krevInnlogging(inn, req, res, sti, ekstraHoder = {}) {
  if (!inn.aktiv || req.method === 'OPTIONS' || APENT.test(sti)) return false;
  const okt = inn.fraForesporsel(req);
  const side = req.method === 'GET' && /text\/html/.test(req.headers.accept || '') && !sti.startsWith('/api/');
  if (okt) {
    if (side && /(^\/$|\.html$)/.test(sti)) inn.bruk(okt.u, 'side'); else if (sti.startsWith('/api/')) inn.bruk(okt.u, 'kall');
    if (sti === '/admin.html' && !inn.erAdmin(okt.u)) { res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store', ...ekstraHoder }); res.end(); return true; }
    return false;
  }
  if (side || (req.method === 'GET' && sti.startsWith('/api/jd/') && /text\/html/.test(req.headers.accept || ''))) {
    const neste = new URL(req.url, 'http://x'); res.writeHead(302, { Location: `/logginn.html?neste=${encodeURIComponent(neste.pathname + neste.search)}`, 'Cache-Control': 'no-store', ...ekstraHoder }); res.end(); return true;
  }
  res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsFor(req), ...ekstraHoder }); res.end(JSON.stringify({ feil: 'Logg inn i SkogIQ.ai', innlogging: true })); return true;
}

// E-post via Resend (https://resend.com) når EPOST_NOKKEL og EPOST_FRA er satt. Gir null ellers.
export function lagEpostSender({ nokkel = '', fra = '', hent = fetch } = {}) {
  if (!nokkel || !fra) return null;
  return async ({ til, emne, tekst }) => {
    const r = await hent('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${nokkel}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: fra, to: [til], subject: emne, text: tekst }) });
    if (!r.ok) throw new Error(`Resend svarte ${r.status}`);
  };
}
