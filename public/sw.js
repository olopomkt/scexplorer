// Service worker do SC Explorer: o app abre sem sinal com a última versão guardada.
// Páginas: rede primeiro (cai no cache sem sinal). Arquivos do app e imagens: cache primeiro.
// Dados (Supabase) e /api não passam por aqui: o app guarda a última cópia boa no próprio aparelho.
// Mapa: tiles vetoriais e fontes do OpenFreeMap num cache próprio (os tiles têm versão na URL, então nunca
// ficam velhos); o índice do mapa (/planet, sem versão) vem da rede e cai no cache sem sinal.
//
// Atualização: o build troca __BUILD__ (vite.config.js), então todo deploy muda este arquivo e o navegador baixa
// o SW novo. Ele ESPERA (não assume no meio do uso); o app mostra "Hay una versión nueva" e, no toque, manda
// { tipo: 'atualizar' } → skipWaiting → o app recarrega. Na 1ª instalação ele assume direto.
const BUILD = '__BUILD__';
const VERSAO = 'sce-v4'; // imagens, ícones, geo e a página inicial (sobrevivem aos deploys)
const ASSETS = `sce-assets-${BUILD}`; // JS e CSS com hash: um cache por build, o velho é apagado ao ativar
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
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASE)).then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
self.addEventListener('message', (e) => { if (e.data?.tipo === 'atualizar') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![VERSAO, ASSETS, MAPA].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
  if (mesmo && url.pathname.startsWith('/api/')) return; // nunca cachear a API
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then((k) => k.put('/', c)); } return r; }).catch(() => caches.match('/')));
    return;
  }
  const cache = url.pathname.startsWith('/assets/') ? ASSETS : VERSAO;
  if (fonte || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/img/') || url.pathname.startsWith('/icones/') || url.pathname.startsWith('/geo/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(cache).then((k) => k.put(req, c)); } return r; })));
  }
});

// Avisos no celular (Web Push): o coletor manda { titulo, texto, url, tag, idioma }; tocar abre a tela certa.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'SC Explorer', {
    body: d.texto || '', tag: d.tag || 'sce', renotify: false, icon: '/icones/icone-192.png', badge: '/icones/badge-96.png',
    data: { url: d.url || '/' }, lang: d.idioma === 'pt' ? 'pt-BR' : d.idioma === 'en' ? 'en' : 'es-AR', timestamp: Date.now(),
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (ws) => {
    const w = ws.find((x) => x.url.startsWith(self.location.origin));
    if (w) {
      await w.focus().catch(() => {});
      // navigate() só funciona em janela controlada por este SW; sem isso, pede ao app para trocar de tela
      if ('navigate' in w && w.url !== url) { try { await w.navigate(url); return; } catch { /* segue */ } }
      w.postMessage({ tipo: 'abrir', url });
      return;
    }
    return self.clients.openWindow(url);
  }));
});
