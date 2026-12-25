// Tilbakekall for innlogging til ArcGIS (OAuth 2.0 + PKCE). Sender koden til SkogIQ-vinduet og lukker seg.
// Koden er bare gyldig sammen med PKCE-nøkkelen som ligger i appen, og fjernes fra adresselinja med en gang.
(function () {
  var q = new URLSearchParams(location.search);
  var svar = { code: q.get('code'), state: q.get('state'), error: q.get('error'), error_description: q.get('error_description') };
  history.replaceState(null, '', location.pathname);
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage({ arcgis: svar }, location.origin);
    document.getElementById('t').textContent = svar.error ? 'Tilkoblingen ble avbrutt. Du kan lukke vinduet.' : 'Koblet til. Du kan lukke vinduet.';
    setTimeout(function () { window.close(); }, 300);
  } else {
    try { localStorage.setItem('skogiq-arcgis-svar', JSON.stringify(svar)); } catch (e) { /* */ }
    location.replace('./index.html');
  }
})();
