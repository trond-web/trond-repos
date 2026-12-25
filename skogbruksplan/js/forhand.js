// Kjøres før siden tegnes (vanlig skript i <head>, ikke modul): smal meny, start i SkogIQ Felt og valgt tema.
// Ligger i egen fil fordi Content-Security-Policy ikke tillater innebygde skript.
try { if (localStorage.getItem('skogiq-rail-smal') === '1') document.documentElement.classList.add('rail-smal'); } catch (e) { /* */ }
try { if (localStorage.getItem('skogiq-start-felt') === '1' && !/[?&]full\b/.test(location.search)) location.replace('felt.html'); } catch (e) { /* */ }
try { const t = localStorage.getItem('skogiq-tema'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* */ }
