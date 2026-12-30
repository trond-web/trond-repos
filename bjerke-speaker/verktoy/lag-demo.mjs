// Lager demo.html: hele appen i én fil med noen ferdige renn innebygd, så den kan prøves uten server.
// Bruk: node verktoy/lag-demo.mjs [renn-id ...]
import { readFile, writeFile } from "node:fs/promises";
import { hentRenn, hentRennliste } from "../lib/eq.mjs";
const rot = new URL("..", import.meta.url);
const les = (f) => readFile(new URL(`public/${f}`, rot), "utf8");
const ider = process.argv.slice(2).map(Number);
const valgt = ider.length ? ider : [83959, 82561, 74417]; // bare seniorrenn
const demo = { "/api/renn": { naa: 0, renn: (await hentRennliste()).filter((r) => valgt.includes(r.id)) } };
for (const id of valgt) demo[`/api/renn/${id}`] = { ...(await hentRenn(id)), status: "ferdig", naa: 0 };
const stil = await les("style.css");
const modell = await les("modell.js");
const navn = [...modell.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
const visninger = `${(await les("kommentarer.js"))}\n${await les("visninger.js")}`.replace(/^export /gm, "");
const app = (await les("app.js")).replace(/^import .*(?:visninger|kommentarer)\.js.*\n/gm, "").replace(/^import .*modell.*\n/m, () => `const M = (() => {\n${modell.replace(/^export /gm, "")}\nreturn { ${navn.join(", ")} };\n})();\n${visninger}\n`);
const html = (await les("index.html"))
  .replace(/<link rel="(icon|manifest)".*\n/g, "")
  .replace("</title>", '</title>\n<meta name="claude:search" content="Demo av en speakertjeneste for skiskyting. Velg et ferdig renn og spill det av som direkte: ferdige setninger for speakeren, hvem som står på standplass, hvem som ventes inn, stilling og resultater.">')
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>\n@STIL@</style>")
  .replace("@STIL@", () => stil)
  .replace('<script type="module" src="app.js"></script>', () => `<script>window.__DEMO__ = ${JSON.stringify(demo).replace(/</g, "\\u003c")};</script>\n<script type="module">\n${app}</script>`);
await writeFile(new URL("demo.html", rot), html);
console.log(`demo.html: ${(html.length / 1e6).toFixed(1)} MB,`, demo["/api/renn"].renn.map((r) => `${r.dato} ${r.navn}`).join(" | "));
for (const id of valgt) console.log(id, demo[`/api/renn/${id}`].klasser.map((k) => k.navn).join(", "));
