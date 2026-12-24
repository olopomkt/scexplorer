// Service worker do SC Explorer: o app abre sem sinal com a última versão guardada.
// Páginas: rede primeiro com prazo de 3 s (cai no cache sem sinal ou com sinal fraco). Arquivos do app com hash
// e ícones: cache primeiro. /geo e /img: cache e atualização por trás (stale-while-revalidate).
// Dados (Supabase) e /api não passam por aqui: o app guarda a última cópia boa no próprio aparelho.
// Mapa: tiles vetoriais e fontes do OpenFreeMap num cache próprio (os tiles têm versão na URL, então nunca
// ficam velhos); o índice do mapa (/planet, sem versão) vem da rede e cai no cache sem sinal.
//
// Atualização: o build troca __BUILD__ (vite.config.js), então todo deploy muda este arquivo e o navegador baixa
// o SW novo. Ele ESPERA (não assume no meio do uso); o app mostra "Hay una versión nueva" e, no toque, manda
// { tipo: 'atualizar' } → skipWaiting → o app recarrega. Na 1ª instalação ele assume direto.
const BUILD = '__BUILD__';
const VERSAO = 'sce-v6'; // v6 (24/12): praias.json com Tijucas, Porto Belo e Bombinhas · imagens, ícones, geo e a página inicial (sobrevivem aos deploys)
const ASSETS = `sce-assets-${BUILD}`; // JS e CSS com hash: um cache por build, o velho é apagado ao ativar
const MAPA = 'sce-mapa-v1';
const TETO_MAPA = 600; // ~15 MB: a Ilha inteira até o zoom de bairro
const BASE = ['/', '/tema.js', '/manifest.webmanifest', '/icones/icone-192.png', '/img/mapa-base-escuro.webp', '/img/mapa-base-claro.webp', '/geo/praias.json'];
// Chunk do motor do mapa (MapLibre: JS + CSS com hash). O build troca o marcador pela lista (vite.config.js,
// plugin sce-sw-build); sem ele o mapa não abria offline. Em dev o marcador fica e a lista é vazia.
const PRECACHE = '__PRECACHE__';
const MOTOR = Array.isArray(PRECACHE) ? PRECACHE : [];
const PRAZO_REDE_MS = 3000; // navegação: sinal fraco → depois de 3 s abre a cópia guardada

async function guardarMapa(req, r) {
  const c = await caches.open(MAPA);
  await c.put(req, r);
  const ks = await c.keys();
  if (ks.length > TETO_MAPA) await Promise.all(ks.slice(0, ks.length - TETO_MAPA).map((k) => c.delete(k)));
}

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(VERSAO).then((c) => c.addAll(BASE)),
    // o motor é tolerante: um arquivo que falhe não impede a instalação (ele desce na 1ª tela de mapa com sinal)
    caches.open(ASSETS).then((c) => Promise.all(MOTOR.map((u) => c.add(u).catch(() => {})))),
  ]).then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
// recados do app: 'atualizar' (versão nova) e 'aberto' (o app confirmou que abriu a tela pedida pela notificação)
const esperandoApp = new Map();
self.addEventListener('message', (e) => {
  if (e.data?.tipo === 'atualizar') self.skipWaiting();
  if (e.data?.tipo === 'aberto') esperandoApp.get(e.data.id)?.();
});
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
    // rede primeiro, mas com prazo: sem resposta em 3 s (ou erro 5xx) abre a cópia guardada; só guarda resposta ok
    e.respondWith((async () => {
      const rede = fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then((k) => k.put('/', c)); } return r; });
      rede.catch(() => {});
      const guardada = await caches.match('/');
      if (!guardada) return rede;
      const prazo = new Promise((ok) => setTimeout(() => ok(null), PRAZO_REDE_MS));
      try { const r = await Promise.race([rede, prazo]); if (r && r.status < 500) return r; } catch { /* sem rede */ }
      return guardada;
    })());
    return;
  }
  // geo e imagens (sem hash no nome): responde do cache e atualiza por trás (stale-while-revalidate),
  // assim uma correção chega na visita seguinte sem precisar trocar VERSAO à mão
  if (mesmo && (url.pathname.startsWith('/geo/') || url.pathname.startsWith('/img/') || url.pathname === '/tema.js')) {
    e.respondWith(caches.open(VERSAO).then(async (k) => {
      const hit = await k.match(req);
      const rede = fetch(req).then((r) => { if (r.ok) k.put(req, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(rede); return hit; }
      return (await rede) || Response.error();
    }));
    return;
  }
  const cache = url.pathname.startsWith('/assets/') ? ASSETS : VERSAO;
  if (fonte || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icones/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(cache).then((k) => k.put(req, c)); } return r; })));
  }
});

// Avisos no celular (Web Push): o coletor manda { titulo, texto, url, tag, ts, idioma, acoes: [{ action, title, url }] }
// (api/_lib/push.mjs). Ícone do app + selo monocromático (badge-96: branco com transparência, a barra do Android
// pinta). timestamp = hora do dado, não a da entrega.
// renotify: mesma tag que já está na bandeja → só toca/vibra de novo se o texto mudou (informação nova); igual = troca calada.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data?.text() }; }
  const tag = d.tag || 'sce', body = d.texto || '';
  const max = self.Notification?.maxActions ?? 2;
  const acoes = (Array.isArray(d.acoes) ? d.acoes : []).filter((a) => a?.action && a.title && a.url).slice(0, Math.min(2, max));
  e.waitUntil((async () => {
    const antes = await self.registration.getNotifications({ tag }).catch(() => []);
    return self.registration.showNotification(d.titulo || 'SC Explorer', {
      body, tag, renotify: antes.some((n) => n.body !== body), icon: '/icones/icone-192.png', badge: '/icones/badge-96.png',
      actions: acoes.map(({ action, title }) => ({ action, title })),
      data: { url: d.url || '/', acoes }, lang: d.idioma === 'pt' ? 'pt-BR' : d.idioma === 'en' ? 'en' : 'es-AR',
      timestamp: Number.isFinite(d.ts) ? d.ts : Date.now(),
    });
  })());
});
// Pede ao app aberto para trocar de tela sem recarregar (main.js responde 'aberto'); sem resposta em 1,5 s → false.
function abrirNoApp(w, url) {
  return new Promise((ok) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const fim = (v) => { esperandoApp.delete(id); ok(v); };
    esperandoApp.set(id, () => fim(true));
    setTimeout(() => fim(false), 1500);
    try { w.postMessage({ tipo: 'abrir', url, id }); } catch { fim(false); }
  });
}
// Toque: no corpo → url principal; num botão → a url do botão. Janela do app já aberta = foca e navega nela;
// janela nova só se não houver nenhuma.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const botao = e.action ? (d.acoes || []).find((a) => a.action === e.action) : null;
  const url = new URL(botao?.url || d.url || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const ws = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((x) => x.url.startsWith(self.location.origin));
    const w = ws.find((x) => x.focused) || ws.find((x) => x.visibilityState === 'visible') || ws[0];
    if (!w) return self.clients.openWindow(url);
    await w.focus().catch(() => {});
    if (await abrirNoApp(w, url)) return;
    // o app não respondeu (ainda carregando): navigate() troca a página (só em janela controlada por este SW)
    if ('navigate' in w) await w.navigate(url).catch(() => {});
  })());
});
