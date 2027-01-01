/* Macht das Programm ohne Internet verfügbar. Bei jeder Änderung am Programm VERSION erhöhen. */
const VERSION='taefer-2';
const DATEIEN=['./','index.html','app.css','team.css','config.js','merge.js','server.js','app.js','demo.js','team.js','manifest.webmanifest','symbole/icon-180.png','symbole/icon-192.png','symbole/icon-512.png',
  'vendor/jspdf.umd.min.js','vendor/jspdf.plugin.autotable.min.js','vendor/exceljs.min.js',
  ...[400,500,600].map(w=>`vendor/barlow-latin-${w}-normal.woff2`),...[500,600,700].map(w=>`vendor/barlow-condensed-latin-${w}-normal.woff2`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(DATEIEN.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('taefer-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||/\/(rest|auth)\/v1\//.test(u.pathname))return;
  e.respondWith(caches.open(VERSION).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('index.html'))||fetch(e.request)))});
