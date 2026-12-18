// Integritetssjekk (SRI) for biblioteker som lastes fra unpkg ved behov. Nettleseren kjører bare filen hvis innholdet
// har nøyaktig denne hashen, så en endret fil på CDN-en blir stoppet. Ny versjon av et bibliotek = ny hash her:
//   curl -sL <adresse> | openssl dgst -sha384 -binary | openssl base64 -A
export const SRI = {
  'https://unpkg.com/qrcode-generator@2.0.4/dist/qrcode.js': 'sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA',
  'https://unpkg.com/@turf/turf@7.5.1/turf.min.js': 'sha384-fGlxiSRJe28xk/Jqxiwk1lJzlwiZLAfpkOuvvnvBwtEyeDyoBW86I0nQK4OLmZ5M',
  'https://unpkg.com/polygon-clipping@0.15.7/dist/polygon-clipping.umd.min.js': 'sha384-2gzcIyrtB96QDjrxsFcJ1O461CWiXJ8fiHgIkJLwTgy4WTktHXTOXt4dviXz9Y5Q',
};

// Lager et <script>-element med adresse og integritetssjekk. Adresser uten kjent hash avvises.
export function cdnSkript(src) {
  const sri = SRI[src];
  if (!sri) throw new Error(`Mangler integritetssjekk for ${src}`);
  const s = document.createElement('script');
  s.src = src; s.integrity = sri; s.crossOrigin = 'anonymous';
  return s;
}
