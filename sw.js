// La sala como app. Con internet, siempre lo más nuevo; sin internet (o si tarda demasiado), la última copia. sala.bin se guarda tal cual, cifrada.
const CACHE = 'sala-blanca-1', FILES = ['./', 'puerta.js', 'sala.bin', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];   // el nombre no puede empezar por «marea-»: el juego borra esas copias
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sala-blanca-') && k !== CACHE).map(k => caches.delete(k)))).then(() => caches.open(CACHE)).then(c => Promise.all([1, 2, 3].map(n => c.delete(new URL('cd' + n + '.bin', self.location).href)))) /* los discos quitados en la 7.2 */.then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.location); if (e.request.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  if (/^cd\d+\.bin$/.test(u.pathname.slice(root.pathname.length))) return e.respondWith(disco(e.request)); /* las canciones: no cambian, se guardan la primera vez */
  const n = u.pathname.slice(root.pathname.length).replace(/^index\.html$/, '') || './'; if (FILES.includes(n)) e.respondWith(trae(e, u.href, new URL(n, root).href));
});
async function disco(q) { const c = await caches.open(CACHE), k = q.url.split('?')[0], v = await c.match(k); if (v) return v; const r = await fetch(q); if (r.ok) await c.put(k, r.clone()).catch(() => {}); return r; }
async function trae(e, url, clave) {
  const c = await caches.open(CACHE), vieja = await c.match(clave), red = fetch(url, { cache: 'no-cache' }).then(async r => { if (!r.ok) throw Error(r.status); await c.put(clave, r.clone()); return r; });
  e.waitUntil(red.catch(() => {})); return vieja && !new URL(url).searchParams.has('nueva') /* al actualizar desde la pausa, solo vale lo nuevo */ ? Promise.race([red.catch(() => vieja), new Promise(ok => setTimeout(ok, 3000, vieja))]) : red;
}
