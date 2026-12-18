// Klientens IP-adresse for grenser på antall forsøk (innlogging, registrering, glemt passord og mellomleddene).
// Railways proxy legger den virkelige adressen til SIST i X-Forwarded-For. Det som står foran, kan klienten skrive selv,
// så den første verdien må aldri brukes: da kunne man bytte «adresse» for hver forespørsel og omgå grensene.
export function klientIp(req) {
  const xff = String(req?.headers?.['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : (req?.socket?.remoteAddress || '?');
}
