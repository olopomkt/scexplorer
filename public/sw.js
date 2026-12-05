// Service worker do SC Explorer: o app abre sem sinal com a última versão guardada.
// Páginas: rede primeiro (cai no cache sem sinal). Arquivos do app e imagens: cache primeiro.
// Dados (Supabase) não passam por aqui: o app guarda a última cópia boa no próprio aparelho.
// Mapa: tiles vetoriais e fontes do OpenFreeMap num cache próprio (os tiles têm versão na URL, então nunca
// ficam velhos); o índice do mapa (/planet, sem versão) vem da rede e cai no cache sem sinal.
const VERSAO = 'sce-v2';
const MAPA = 'sce-mapa-v1';
const TETO_MAPA = 600; // ~15 MB: a Ilha inteira até o zoom de bairro
const BASE = ['/', '/manifest.webmanifest', '/icones/icone-192.png', '/img/mapa-base-escuro.webp', '/img/mapa-base-claro.webp', '/geo/praias.json'];

async function guardarMapa(req, r) {
  const c = await caches.open(MAPA);
  await c.put(req, r);
  const ks = await c.keys();
  if (ks.length > TETO_MAPA) await Promise.all(ks.slice(0, ks.length - TETO_MAPA).map((k) => c.delete(k)));
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== MAPA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmo = url.origin === location.origin;
  const fonte = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.hostname === 'tiles.openfreemap.org') {
    if (url.pathname === '/planet') {
      e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(MAPA).then((k) => k.put(req, c)); } return r; }).catch(() => caches.match(req)));
    } else {
      e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) guardarMapa(req, r.clone()); return r; })));
    }
    return;
  }
  if (!mesmo && !fonte) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSAO).then((k) => k.put('/', c)); return r; }).catch(() => caches.match('/')));
    return;
  }
  if (fonte || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/img/') || url.pathname.startsWith('/icones/') || url.pathname.startsWith('/geo/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSAO).then((k) => k.put(req, c)); } return r; })));
  }
});
