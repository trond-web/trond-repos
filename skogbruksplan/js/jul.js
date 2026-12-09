// Julepynt i menylinja fra 1. desember til og med 6. januar: nisselue på logoen og en liten hilsen under.
// Ingen data, ingen lagring – bare pynt. Skrus av ved å fjerne kallet i app.js.
export const erJul = (d = new Date()) => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6);

const LUE = '<svg class="jul-lue" viewBox="0 0 32 24" aria-hidden="true"><path d="M4 20C8 7 17 2 27 7l-4 4c-6-3-11 0-13 9Z" fill="#d42a35"/><rect x="2" y="18" width="18" height="5" rx="2.5" fill="#fff"/><circle cx="27" cy="7.5" r="3.5" fill="#fff"/></svg>';
const HILSEN = 'God jul fra SkogIQ! Satellitten har sjekket: juletreet ditt er ikke registrert som hogst. Det er for lite for 10-metersrutene.';

export function visJul(doc = document, d = new Date()) {
  if (!erJul(d)) return false;
  const logo = doc.querySelector('.rail .logo'); if (!logo || logo.querySelector('.jul-lue')) return false;
  logo.classList.add('jul'); logo.insertAdjacentHTML('beforeend', LUE); logo.title = HILSEN;
  const t = doc.createElement('div'); t.className = 'jul-tekst'; t.textContent = 'God jul'; t.title = HILSEN;
  logo.after(t);
  // På mobil er logoen skjult: der får Planer-knappen i menylinja lua i stedet.
  const planer = doc.querySelector('.rail [data-fane="planer"]');
  if (planer) { planer.classList.add('jul-mobil'); planer.insertAdjacentHTML('beforeend', LUE.replace('class="jul-lue"', 'class="jul-lue jul-lue-liten"')); planer.title = HILSEN; }
  return true;
}
