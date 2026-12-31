// Always use the current build, especially when joining a room after a deployment.
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => {
    const fr = self.navigator.language.startsWith('fr');
    return new Response(`<!doctype html><html lang="${fr ? 'fr' : 'en'}">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Sperm Racer</title>
      <style>html:lang(en) [lang=fr],html:lang(fr) [lang=en]{display:none}a{color:#ffc93c}</style>
      <script>
        try {
          const lang = JSON.parse(localStorage.getItem('sperm-racer-1'))?.lang;
          if (lang === 'en' || lang === 'fr') document.documentElement.lang = lang;
        } catch {}
      </script>
      <body style="background:#20123f;color:#fff3df;text-align:center;padding:20vh 1em;font:20px system-ui">
      <h1>Sperm Racer</h1>
      <div lang="fr"><p>Vérifie ta connexion Internet.</p><a href="">Réessayer</a></div>
      <div lang="en"><p>Check your internet connection.</p><a href="">Try again</a></div>`,
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }));
});
