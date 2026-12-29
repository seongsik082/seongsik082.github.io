// Cache only public application assets. Never cache cloud API or user records.
const CACHE = 'personal-workspace-static-v10';
const FILES = ['/workspace/', '/workspace/index.html','/workspace/style.css','/workspace/design.css','/workspace/ux.css','/workspace/app.mjs','/workspace/views.mjs','/workspace/scan.mjs','/workspace/quality.mjs','/workspace/ax.mjs','/workspace/ax-evaluate.mjs','/workspace/transfer.mjs','/workspace/model.mjs','/workspace/storage.mjs','/workspace/config.mjs','/workspace/manifest.webmanifest','/workspace/pwa.js','/workspace/icon-192.png','/workspace/icon-512.png'];
const ALLOWED = new Set(FILES);
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('personal-workspace-static-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch', event => {
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!ALLOWED.has(url.pathname))return;
  // Fetch the latest deployed version when available, fall back to the static cache offline.
  event.respondWith(fetch(request,{cache:'no-cache'}).then(response=>{if(response.ok&&response.type==='basic'){const clone=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(url.pathname,clone)));}return response;}).catch(async()=>{const cached=await caches.match(url.pathname);return cached||new Response('Workspace is offline.',{status:503,headers:{'Content-Type':'text/plain'}});}));
});
