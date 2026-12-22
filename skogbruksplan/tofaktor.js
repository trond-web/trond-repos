// Tofaktor med passkey (WebAuthn) for administratorer – uten eksterne biblioteker. Serveren lagrer bare den offentlige
// nøkkelen til hver passkey; fingeravtrykk, ansikt og PIN blir alltid på brukerens enhet.
//
// Nettleseren sender (base64url): id, clientDataJSON, authenticatorData og – ved registrering – publicKey (SPKI fra
// response.getPublicKey()) og alg (response.getPublicKeyAlgorithm()); ved innlogging signature.
// Kontrollen følger WebAuthn nivå 2: type, utfordring, opprinnelse (origin), rpIdHash, «bruker til stede», signatur
// over authenticatorData ‖ SHA-256(clientDataJSON) og signaturtelleren.
import { createHash, createPublicKey, verify, randomBytes, timingSafeEqual } from 'node:crypto';

export const ALGORITMER = { [-7]: 'ES256', [-8]: 'EdDSA', [-257]: 'RS256' };
export const MAKS_PASSKEYS = 10;
export const ANTALL_RESERVEKODER = 10;
export const STEG_MS = 5 * 60 * 1000; // så lenge et tofaktorsteg (utfordringen) gjelder
// Domener passkeys kan knyttes til. Et eget domene legges til med APP_DOMENE på serveren.
export const STANDARD_DOMENER = ['skogiq-production.up.railway.app', 'localhost'];

const sha = (b) => createHash('sha256').update(b).digest();
const fra64 = (s) => { if (typeof s !== 'string' || !/^[\w-]*={0,2}$/.test(s) || s.length > 4096) throw new Error('Ugyldig koding'); return Buffer.from(s, 'base64url'); };
const likBuf = (a, b) => a.length === b.length && timingSafeEqual(a, b);

// rpId (domenet) for en forespørsel, eller null når domenet ikke er godkjent for passkeys (f.eks. GitHub Pages-adressen).
export function rpFor(req, domener = STANDARD_DOMENER) {
  const host = String(req?.headers?.host || '').toLowerCase().replace(/:\d+$/, '');
  return domener.includes(host) ? host : null;
}
const okOpphav = (origin, rpId) => { try { const u = new URL(origin); return u.hostname === rpId && (u.protocol === 'https:' || (rpId === 'localhost' && u.protocol === 'http:')); } catch { return false; } };

function lesKlientdata(b64, type, utfordring, rpId) {
  const raa = fra64(b64); let c; try { c = JSON.parse(raa.toString('utf8')); } catch { throw new Error('Ugyldige klientdata'); }
  if (c.type !== type) throw new Error('Feil type');
  if (typeof c.challenge !== 'string' || !likBuf(Buffer.from(c.challenge), Buffer.from(utfordring))) throw new Error('Feil utfordring');
  if (!okOpphav(c.origin, rpId)) throw new Error('Feil opphav');
  if (c.crossOrigin === true) throw new Error('Ikke tillatt fra en innebygd side');
  return raa;
}
function lesAutData(b64, rpId) {
  const a = fra64(b64); if (a.length < 37) throw new Error('For kort autentiseringsdata');
  if (!likBuf(a.subarray(0, 32), sha(rpId))) throw new Error('Feil domene');
  const flagg = a[32]; if (!(flagg & 0x01)) throw new Error('Brukeren var ikke til stede');
  return { a, flagg, teller: a.readUInt32BE(33), uv: !!(flagg & 0x04) };
}

// Ny passkey. Gir { id, pk, alg, teller } som lagres hos brukeren, eller kaster en feil.
export function sjekkRegistrering(svar, { utfordring, rpId }) {
  if (!svar || typeof svar !== 'object') throw new Error('Mangler svar');
  lesKlientdata(svar.clientDataJSON, 'webauthn.create', utfordring, rpId);
  const { a, flagg, teller } = lesAutData(svar.authenticatorData, rpId);
  if (!(flagg & 0x40) || a.length < 55) throw new Error('Mangler nøkkeldata');
  const lengde = a.readUInt16BE(53); const credId = a.subarray(55, 55 + lengde);
  const id = fra64(svar.id); if (!id.length || id.length > 1023 || !likBuf(credId, id)) throw new Error('Feil passkey-id');
  const alg = Number(svar.alg); if (!ALGORITMER[alg]) throw new Error('Passkey-typen støttes ikke');
  const spki = fra64(svar.publicKey); let nokkel; try { nokkel = createPublicKey({ key: spki, format: 'der', type: 'spki' }); } catch { throw new Error('Ugyldig offentlig nøkkel'); }
  const type = nokkel.asymmetricKeyType; if ((alg === -7 && type !== 'ec') || (alg === -8 && type !== 'ed25519') || (alg === -257 && type !== 'rsa')) throw new Error('Nøkkeltypen stemmer ikke');
  return { id: id.toString('base64url'), pk: spki.toString('base64url'), alg, teller };
}

// Innlogging med passkey. passkeys: brukerens lagrede. Gir { id, teller } (ny teller lagres), eller kaster en feil.
export function sjekkInnlogging(svar, { utfordring, rpId, passkeys = [] }) {
  if (!svar || typeof svar !== 'object') throw new Error('Mangler svar');
  const pk = passkeys.find((p) => p.id === String(svar.id || '')); if (!pk) throw new Error('Ukjent passkey');
  if (pk.rp && pk.rp !== rpId) throw new Error('Passkeyen hører til et annet domene');
  const klient = lesKlientdata(svar.clientDataJSON, 'webauthn.get', utfordring, rpId);
  const { a, teller } = lesAutData(svar.authenticatorData, rpId);
  const data = Buffer.concat([a, sha(klient)]); const sig = fra64(svar.signature);
  const nokkel = createPublicKey({ key: Buffer.from(pk.pk, 'base64url'), format: 'der', type: 'spki' });
  const ok = pk.alg === -8 ? verify(null, data, nokkel, sig) : verify('sha256', data, pk.alg === -7 ? { key: nokkel, dsaEncoding: 'der' } : nokkel, sig);
  if (!ok) throw new Error('Feil signatur');
  // Signaturtelleren skal øke. Står den stille på et tall over 0 (eller går tilbake), kan passkeyen være kopiert.
  if ((teller > 0 || (pk.teller || 0) > 0) && teller <= (pk.teller || 0)) throw new Error('Passkeyen kan være kopiert');
  return { id: pk.id, teller };
}

// Reservekoder: 10 engangskoder (xxxx-xxxx). Bare hashen lagres.
const ALFABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const normKode = (k) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const hashKode = (k) => createHash('sha256').update(`skogiq-reserve|${normKode(k)}`).digest('hex');
export function lagReservekoder(n = ANTALL_RESERVEKODER) {
  const koder = []; for (let i = 0; i < n; i++) { const r = randomBytes(8); const s = [...r].map((x) => ALFABET[x % ALFABET.length]).join(''); koder.push(`${s.slice(0, 4)}-${s.slice(4)}`); }
  return { koder, hasher: koder.map(hashKode) };
}

// Valg til navigator.credentials (sendes til nettleseren). Binære felt som base64url – logginn.html gjør dem om.
export function valgForRegistrering({ utfordring, rpId, bruker, navn, unnta = [] }) {
  return { challenge: utfordring, rp: { id: rpId, name: 'SkogIQ.ai' }, user: { id: Buffer.from(createHash('sha256').update(`skogiq-bruker|${bruker}`).digest().subarray(0, 16)).toString('base64url'), name: bruker, displayName: navn || bruker }, pubKeyCredParams: Object.keys(ALGORITMER).map((alg) => ({ type: 'public-key', alg: Number(alg) })), timeout: STEG_MS, attestation: 'none', authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' }, excludeCredentials: unnta.map((id) => ({ type: 'public-key', id })) };
}
export function valgForInnlogging({ utfordring, rpId, passkeys = [] }) {
  return { challenge: utfordring, rpId, timeout: STEG_MS, userVerification: 'preferred', allowCredentials: passkeys.map((p) => ({ type: 'public-key', id: p.id, ...(p.transports?.length ? { transports: p.transports } : {}) })) };
}
export const rensTransports = (t) => (Array.isArray(t) ? t.filter((x) => ['usb', 'nfc', 'ble', 'internal', 'hybrid', 'smart-card'].includes(x)).slice(0, 6) : []);
