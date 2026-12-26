// Versjon og opphav for SkogIQ.ai – én kilde for appen, rapportene og package.json (sjekkes i testene).
export const VERSJON = '2.104.0';
export const UTGITT = '2026-12-26';
export const UTVIKLER = 'Trond Harald Sand';
export const APPNAVN = 'SkogIQ.ai';
export const versjonTekst = () => `${APPNAVN} versjon ${VERSJON}`;
export const signatur = () => `${versjonTekst()} · Utviklet av ${UTVIKLER}`;

// «Om SkogIQ.ai» – én kilde for innloggingssiden, appen, SkogIQ Felt og personvernsiden.
export const KONTAKT_EPOST = 'trond@strafferunden.no';
export const OM = {
  tittel: `Om ${APPNAVN}`,
  avsnitt: [
    `${APPNAVN} er utviklet av ${UTVIKLER} og bygger på 25 års erfaring med digitalisering i skogbruket.`,
    'Bak løsningen ligger også en personlig historie. Sist sommer mistet jeg søsteren min, altfor tidlig. Hun ble bare 43 år. Etterpå var det tungt å finne energien, og livet føltes vanskelig. Det som har hjulpet, er å trene og å bygge noe eget. Kveld etter kveld har arbeidet med SkogIQ.ai gitt meg et sted å legge tankene og en grunn til å se framover. Derfor betyr denne løsningen mer for meg enn kart og tall. Den er laget med savn, men også med håp. Takk for at du bruker den. – Trond',
    'Løsningen er utviklet på fritiden og uten kommersielle formål. Målet er å vise hvordan åpne data og moderne teknologi kan gjøre skogbruksplanlegging, skogsdrift og samarbeid i skogbruket enklere.',
    `Fordi ${APPNAVN} drives som et privat initiativ, kan det ikke gis garantier for at tjenesten blir videreført eller vil være tilgjengelig i framtiden. Ta derfor jevnlig eksport av planene dine.`,
    'Gir SkogIQ.ai deg nytte? Jeg vil gjerne høre om løsningen gjør skogbruket ditt enklere, og om du synes den bør leve videre. Det koster både tid og penger å drive den og utvikle den videre. Kunne du eller virksomheten din tenke deg å bidra litt – med et beløp, et sponsorat eller et samarbeid – blir jeg veldig glad for å høre fra deg. Selv et lite bidrag gjør det lettere å holde SkogIQ.ai i gang og i utvikling for alle som bruker den.',
  ],
  kontakt: 'Tilbakemeldinger, spørsmål eller lyst til å bidra?',
  kort: `Utviklet av ${UTVIKLER} på bakgrunn av 25 års erfaring med digitalisering i skogbruket – på fritiden og uten kommersielle formål. Det kan ikke garanteres at tjenesten videreføres.`,
};
const escOm = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const kontaktHtml = () => `<a href="mailto:${KONTAKT_EPOST}">${KONTAKT_EPOST}</a>`;
// Hele teksten som HTML (avsnitt + kontakt).
export const omHtml = () => `${OM.avsnitt.map((a) => `<p>${escOm(a)}</p>`).join('')}<p>${escOm(OM.kontakt)} Kontakt ${escOm(UTVIKLER)} på ${kontaktHtml()}.</p>`;
