// Runs after `next build`: bundles sw/sw.ts with esbuild, then injects the precache
// manifest (hashed /_next/static assets + every prerendered page) into public/sw.js.
import { build } from 'esbuild';
import { injectManifest } from '@serwist/build';
import fs from 'node:fs';
import path from 'node:path';

const tmp = '.next/sw-src.js';
await build({ entryPoints: ['sw/sw.ts'], bundle: true, format: 'iife', minify: true, outfile: tmp, target: 'es2020' });

const buildId = fs.readFileSync('.next/BUILD_ID', 'utf8').trim();
// prerendered pages: .next/server/app/**/*.html -> route URLs
const pages = [];
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.html') && !f.startsWith('_')) {
      let url = '/' + path.relative('.next/server/app', p).replace(/\\/g, '/').replace(/\.html$/, '');
      if (url === '/index') url = '/';
      if (!url.includes('_not-found')) pages.push(url);
    }
  }
};
walk('.next/server/app');

const { count, size, warnings } = await injectManifest({
  swSrc: tmp,
  swDest: 'public/sw.js',
  globDirectory: '.next/static',
  globPatterns: ['**/*.{js,css,woff2}'],
  modifyURLPrefix: { '': '/_next/static/' },
  additionalPrecacheEntries: [
    ...pages.map((url) => ({ url, revision: buildId })),
    { url: '/manifest.webmanifest', revision: buildId },
    { url: '/icons/icon.svg', revision: buildId },
    { url: '/icons/icon-192.png', revision: buildId },
  ],
  injectionPoint: 'self.__SW_MANIFEST',
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
});
if (warnings.length) console.warn(warnings.join('\n'));
console.log(`sw.js: precaching ${count} files (${(size / 1024).toFixed(0)} KB), ${pages.length} pages`);
