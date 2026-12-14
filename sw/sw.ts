/// <reference lib="webworker" />
// Service worker: precaches the app shell and every prerendered page (notes,
// games, practice, progress), serves solver files cache-first (they are
// immutable), and never caches /api/*.
import { CacheFirst, ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist, StaleWhileRevalidate, type PrecacheEntry } from 'serwist';

declare const self: ServiceWorkerGlobalScope & { __SW_MANIFEST: (PrecacheEntry | string)[] };

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: { cleanupOutdatedCaches: true, ignoreURLParametersMatching: [/.*/] },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    { matcher: ({ url }) => url.pathname.startsWith('/api/'), handler: new NetworkOnly() },
    {
      matcher: ({ url }) => /^\/solutions\/[0-9a-f]{16}\.json\.gz$/.test(url.pathname),
      handler: new CacheFirst({ cacheName: 'solutions', plugins: [new ExpirationPlugin({ maxEntries: 4000 })] }),
    },
    { matcher: ({ url }) => url.pathname === '/solutions/manifest.json.gz', handler: new StaleWhileRevalidate({ cacheName: 'solutions-manifest' }) },
    { matcher: ({ url }) => url.pathname.startsWith('/_next/static/'), handler: new CacheFirst({ cacheName: 'next-static' }) },
    { matcher: ({ request }) => request.mode === 'navigate', handler: new NetworkFirst({ cacheName: 'pages', networkTimeoutSeconds: 3 }) },
  ],
  fallbacks: { entries: [{ url: '/', matcher: ({ request }) => request.mode === 'navigate' }] },
});

// The app asks the worker to cache the solver files for unlocked stages.
self.addEventListener('message', (e) => {
  const d = e.data as { type?: string; urls?: string[] } | undefined;
  if (d?.type === 'CACHE_SOLUTIONS' && Array.isArray(d.urls)) {
    e.waitUntil(
      caches.open('solutions').then(async (c) => {
        for (const u of d.urls!) {
          if (!(await c.match(u))) await c.add(u).catch(() => undefined);
        }
      }),
    );
  }
});

serwist.addEventListeners();
