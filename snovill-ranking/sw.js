// Service worker for Snøvill-ranking som app (PWA). Siden og dataene hentes fra nettet når det går,
// ellers vises siste lagrede versjon, så appen virker også uten dekning, for eksempel på fjellet.
const LAGER = "snovill-ranking-v1";
const SKALL = ["./", "index.html", "app.js", "seeding.js", "nasjoner.js", "grunnlag.js", "vaer.js", "endringer.js", "style.css", "icon.svg", "icon-192.png", "manifest.webmanifest"];
const MAKS_DATA = 400; // antall lagrede datafiler, bilder og rennsider før de eldste ryddes

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(LAGER)
      .then((c) => c.addAll(SKALL))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((navn) => Promise.all(navn.filter((n) => n !== LAGER).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function rydd(lager) {
  const nokler = await lager.keys();
  for (const n of nokler.slice(0, Math.max(0, nokler.length - MAKS_DATA - SKALL.length))) await lager.delete(n);
}

// Nettet først, lager som reserve
async function nettForst(req, reserve) {
  const lager = await caches.open(LAGER);
  try {
    const svar = await fetch(req);
    if (svar.ok) {
      lager.put(req, svar.clone()).then(() => rydd(lager)).catch(() => {});
    }
    return svar;
  } catch (feil) {
    const lagret = (await lager.match(req, { ignoreSearch: req.mode === "navigate" })) ?? (reserve ? await lager.match(reserve) : null);
    if (lagret) return lagret;
    throw feil;
  }
}

// Filer med versjonsnummer (?v=) endres aldri: lager først
async function lagerForst(req) {
  const lager = await caches.open(LAGER);
  const lagret = await lager.match(req);
  if (lagret) return lagret;
  const svar = await fetch(req);
  if (svar.ok) lager.put(req, svar.clone()).catch(() => {});
  return svar;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // tellere, skrifter og eksterne lenker går rett til nettet
  if (url.pathname.endsWith("/status.json") || url.pathname.endsWith("/filer.json")) return;
  if (req.mode === "navigate") return e.respondWith(nettForst(req, "index.html"));
  if (url.searchParams.has("v")) return e.respondWith(lagerForst(req));
  e.respondWith(nettForst(req));
});
