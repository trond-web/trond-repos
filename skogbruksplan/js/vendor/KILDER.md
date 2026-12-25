# Tredjepartsbiblioteker på egen server

Kopiert fra de offisielle npm-pakkene, slik at ingen CDN kan endre koden (se Content-Security-Policy i server.js).
Sjekksummene kontrolleres av testene. Oppdater filene og sjekksummene sammen.

| Fil | Kilde | Lisens | SHA-256 |
|---|---|---|---|
| three-0.187.0/three.module.js | npm `three@0.187.0` build/three.module.js | MIT (three-0.187.0/LICENSE.txt) | 104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341 |
| three-0.187.0/three.core.js | npm `three@0.187.0` build/three.core.js | MIT | 613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578 |
| pdfjs-4.10.38/pdf.min.mjs | npm `pdfjs-dist@4.10.38` build/pdf.min.mjs | Apache-2.0 (pdfjs-4.10.38/LICENSE.txt) | 27fc2a057a00f92a4334ad06e17dbd7259912954e9fb7f76400bcca5fd190a9c |
| pdfjs-4.10.38/pdf.worker.min.mjs | npm `pdfjs-dist@4.10.38` build/pdf.worker.min.mjs | Apache-2.0 | 1baa1844c89c80a5b2797c916e75ab29254be46d8e9cb53cb6364d7aad84be36 |
| anthropic-sdk-1.17.0.mjs | npm `@anthropic-ai/sdk@1.17.0`, bygd til én ES-modul med `esbuild --bundle --format=esm --platform=browser --minify --target=es2022` | MIT (anthropic-sdk-LICENSE.txt) | af43a574c5d2d176e9f7c9526f76dabe8e33c01d6a706dbd4078cd6391beb17e |

Filene fra three og pdfjs-dist er kontrollert byte for byte mot npm-pakkene (2026-12-26).
