/* 365 Ilhas offline: guarda o jogo na primeira abertura.
   O index.html é network-first: versão nova do jogo nunca fica presa
   no cache; sem internet, abre a última versão guardada. */
const CACHE = '365-ilhas-v80';
const ARQUIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon.svg'
];

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(c => c !== CACHE).map(c => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', evento => {
  if (evento.request.method !== 'GET') return;
  const url = new URL(evento.request.url);
  const ehHtml = evento.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (ehHtml) {
    evento.respondWith(
      fetch(evento.request)
        .then(resposta => {
          if (resposta.ok && url.origin === self.location.origin) {
            const copia = resposta.clone();
            caches.open(CACHE).then(cache => cache.put('index.html', copia));
          }
          return resposta;
        })
        .catch(() => caches.match('index.html', { ignoreSearch: true }))
    );
    return;
  }
  evento.respondWith(
    caches.match(evento.request, { ignoreSearch: true }).then(guardado => {
      const rede = fetch(evento.request).then(resposta => {
        if (resposta.ok && url.origin === self.location.origin) {
          const copia = resposta.clone();
          caches.open(CACHE).then(cache => cache.put(evento.request, copia));
        }
        return resposta;
      }).catch(() => guardado);
      return guardado || rede;
    })
  );
});
