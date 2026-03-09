const CACHE_NAME = 'toan-lop-4-cache-v1';
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/index.tsx',
  '/App.tsx',
  '/components/Header.tsx',
  '/components/Footer.tsx',
  '/components/ProblemInput.tsx',
  '/components/ExampleProblems.tsx',
  '/components/ResultDisplay.tsx',
  '/components/LoadingSpinner.tsx',
  '/components/SavedItemsModal.tsx',
  '/components/StudentLoginModal.tsx',
  '/components/TeacherNotification.tsx',
  '/components/Toast.tsx',
  '/components/AssignmentList.tsx',
  '/components/AssignmentManagerModal.tsx',
  '/components/LoginScreen.tsx',
  '/services/geminiService.ts',
  '/utils/audioUtils.ts',
  '/utils/imageUtils.ts',
  '/components/SimilarProblemsDisplay.tsx',
  '/components/StudentPracticeView.tsx',
  '/components/Confetti.tsx',
  '/metadata.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  // Fonts and external scripts
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap',
  'https://cdn.sheetjs.com/xlsx-latest/package/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js'
];

// On install, cache the app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache and caching app shell');
        // Use addAll with a catch block to handle potential individual failures
        return cache.addAll(APP_SHELL_URLS).catch(error => {
            console.error('Failed to cache one or more resources:', error);
        });
      })
  );
});

// On activate, clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// On fetch, use a cache-first, then network strategy
self.addEventListener('fetch', (event) => {
  // Let browser handle non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Use a cache-first strategy
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((cachedResponse) => {
        // Return cached response if found
        if (cachedResponse) {
          return cachedResponse;
        }

        // Otherwise, fetch from network, cache, and return
        return fetch(event.request).then((networkResponse) => {
          // Do not cache API responses from Gemini
          if (event.request.url.includes('generativelanguage.googleapis.com')) {
              return networkResponse;
          }
            
          // Cache the new response for future use
          if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        });
      });
    })
  );
});