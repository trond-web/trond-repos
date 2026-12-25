// Utskriftsvinduer (window.open + document.write) arver SkogIQs Content-Security-Policy, som ikke tillater innebygde
// skript eller onclick-attributter. Derfor startes utskriften og «Skriv ut»-knappene herfra, fra vinduet som åpnet dem.
export function aktiverUtskrift(w, { ms = 0 } = {}) {
  if (!w || w.closed) return;
  try {
    w.document.addEventListener('click', (e) => { if (e.target.closest?.('[data-skriv-ut]')) { e.preventDefault(); w.focus(); w.print(); } });
    if (ms > 0) setTimeout(() => { try { if (!w.closed) { w.focus(); w.print(); } } catch { /* vinduet er lukket */ } }, ms);
  } catch { /* vinduet er lukket */ }
}
