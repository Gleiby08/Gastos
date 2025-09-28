const CACHE_NAME = 'gastos-app-cache-v1.2'; // Incrementa la versión para forzar la actualización
// Lista de archivos que componen el "cascarón" de la aplicación.
const URLS_TO_CACHE = [
  '/',
  'index.html',
  'gastos-app.html',
  'admin.html',
  'styles.css',
  'auth.js',
  'app.js',
  'admin.js',
  'toast.js',
  'modal.js',
  'theme.js',
  'manifest.json',
  'icons/icon-192x192.png',
  'icons/icon-512x512.png',
  // URLs de CDNs para que funcionen offline
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js'
];

// Evento de instalación: se abre la caché y se guardan los archivos de la app.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache abierta y lista para guardar el app shell.');
        // addAll es atómico: si un archivo falla, toda la operación falla.
        return cache.addAll(URLS_TO_CACHE);
      })
  );
});

// Evento de activación: se limpia la caché antigua para mantenerla actualizada.
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Evento fetch: intercepta las peticiones de red.
self.addEventListener('fetch', event => {
  // No interceptar peticiones que no sean GET
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    // Intenta encontrar la respuesta en la caché.
    caches.match(event.request)
      .then(response => {
        // Si la encuentra en caché, la devuelve.
        if (response) {
          return response;
        }

        // Si no está en caché, la busca en la red.
        return fetch(event.request).then(networkResponse => {
            // Y la guarda en caché para la próxima vez.
            return caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, networkResponse.clone());
                return networkResponse;
            });
        });
      })
  );
});