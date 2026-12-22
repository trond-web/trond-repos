// Passkey (WebAuthn) i nettleseren: gjør serverens valg om til det navigator.credentials trenger, og svaret tilbake til
// JSON for tofaktor.js på serveren. Brukes av logginn.html (innlogging og oppsett) og adminsiden (legg til passkey).
const tilBuf = (s) => { const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const til64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

export const passkeyStottes = () => typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials;

// Ny passkey (oppsett). Gir { id, clientDataJSON, authenticatorData, publicKey, alg, transports }.
export async function lagPasskey(valg) {
  const pk = { ...valg, challenge: tilBuf(valg.challenge), user: { ...valg.user, id: tilBuf(valg.user.id) }, excludeCredentials: (valg.excludeCredentials || []).map((c) => ({ ...c, id: tilBuf(c.id) })) };
  const k = await navigator.credentials.create({ publicKey: pk });
  const r = k.response;
  if (typeof r.getPublicKey !== 'function' || typeof r.getAuthenticatorData !== 'function') throw new Error('Nettleseren er for gammel for passkeys. Oppdater den, eller bruk en annen.');
  const publicKey = r.getPublicKey(); if (!publicKey) throw new Error('Passkey-typen støttes ikke av denne nettleseren');
  return { id: til64(k.rawId), clientDataJSON: til64(r.clientDataJSON), authenticatorData: til64(r.getAuthenticatorData()), publicKey: til64(publicKey), alg: r.getPublicKeyAlgorithm(), transports: typeof r.getTransports === 'function' ? r.getTransports() : [] };
}

// Bekreft med passkey (innlogging). Gir { id, clientDataJSON, authenticatorData, signature }.
export async function brukPasskey(valg) {
  const pk = { ...valg, challenge: tilBuf(valg.challenge), allowCredentials: (valg.allowCredentials || []).map((c) => ({ ...c, id: tilBuf(c.id) })) };
  const k = await navigator.credentials.get({ publicKey: pk });
  const r = k.response;
  return { id: til64(k.rawId), clientDataJSON: til64(r.clientDataJSON), authenticatorData: til64(r.authenticatorData), signature: til64(r.signature) };
}

// Lesbar feilmelding når brukeren avbryter eller enheten ikke kan.
export function passkeyFeil(e) {
  if (e?.name === 'NotAllowedError') return 'Passkey ble avbrutt eller tok for lang tid. Prøv igjen.';
  if (e?.name === 'InvalidStateError') return 'Denne enheten har allerede en passkey for kontoen din.';
  if (e?.name === 'SecurityError') return 'Passkeys virker bare på SkogIQs egen adresse.';
  return e?.message || 'Passkey virket ikke';
}

// Foreslått navn på passkeyen ut fra enheten (kan endres av brukeren).
export function enhetsnavn() {
  const u = navigator.userAgent || '';
  if (/iPhone/.test(u)) return 'iPhone'; if (/iPad/.test(u)) return 'iPad'; if (/Android/.test(u)) return 'Android';
  if (/Mac OS X/.test(u)) return 'Mac'; if (/Windows/.test(u)) return 'Windows-PC'; if (/Linux/.test(u)) return 'Linux-PC'; return 'Passkey';
}
