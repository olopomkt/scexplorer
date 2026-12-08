// Testes sem rede do /api/produto (guias premium): sessão, compra conferida no servidor, bucket privado e marcadores.
// Uso: node --test scripts/testar-onda2.mjs
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { GET, trocarMarcadores } from '../api/produto.mjs';

const E = { SUPABASE_URL: 'https://exemplo.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'pub', SUPABASE_SECRET_KEY: 'sec' };
let chamadas, liberados, arquivo, original;
beforeEach(() => {
  chamadas = []; liberados = ['guia-dinero']; arquivo = '<html><a href="{{CHECKOUT:noche}}">x</a><a href="{{CHECKOUT:pack-completo}}">p</a></html>';
  original = globalThis.fetch;
  globalThis.fetch = async (url, op = {}) => {
    const h = new Headers(op.headers || {});
    chamadas.push({ url: String(url), auth: h.get('authorization'), apikey: h.get('apikey') });
    if (String(url).endsWith('/auth/v1/user')) return h.get('authorization') === 'Bearer bom' ? Response.json({ id: 'u1', email: 'a@b.com' }) : new Response('{}', { status: 401 });
    if (String(url).endsWith('/rest/v1/rpc/meus_produtos')) return Response.json(liberados);
    if (String(url).includes('/storage/v1/object/produtos/')) return arquivo ? new Response(arquivo) : new Response('{"statusCode":"404"}', { status: 400 });
    return new Response('?', { status: 500 });
  };
});
afterEach(() => { globalThis.fetch = original; });
const pedir = (q, tk = 'bom') => GET(new Request(`https://app.scexplorer.online/api/produto?${q}`, { headers: tk ? { authorization: `Bearer ${tk}` } : {} }), E);

test('produto ou idioma inválido → 400 sem tocar no banco', async () => {
  assert.equal((await pedir('id=pack-completo&lang=es')).status, 400);
  assert.equal((await pedir('id=guia-dinero&lang=fr')).status, 400);
  assert.equal((await pedir('id=../x&lang=es')).status, 400);
  assert.equal(chamadas.length, 0);
});
test('sem token ou token inválido → 401', async () => {
  assert.equal((await pedir('id=guia-dinero&lang=es', null)).status, 401);
  assert.equal((await pedir('id=guia-dinero&lang=es', 'ruim')).status, 401);
  assert.ok(!chamadas.some((c) => c.url.includes('/storage/')));
});
test('logado sem a compra → 403 e o arquivo nunca é lido', async () => {
  const r = await pedir('id=noche&lang=pt');
  assert.equal(r.status, 403);
  assert.ok(!chamadas.some((c) => c.url.includes('/storage/')));
});
test('a compra é conferida COMO a pessoa (token dela + chave pública), e o arquivo com a chave secreta', async () => {
  const r = await pedir('id=guia-dinero&lang=es');
  assert.equal(r.status, 200);
  const rpc = chamadas.find((c) => c.url.endsWith('/rpc/meus_produtos'));
  assert.equal(rpc.auth, 'Bearer bom'); assert.equal(rpc.apikey, 'pub');
  const st = chamadas.find((c) => c.url.includes('/storage/'));
  assert.ok(st.url.endsWith('/storage/v1/object/produtos/guia-dinero/guia-dinero-es.html'));
  assert.equal(st.auth, 'Bearer sec');
  assert.match(r.headers.get('cache-control'), /no-store/);
  const html = await r.text();
  assert.ok(html.includes('https://app.scexplorer.online/guias-premium/noche'));
  assert.ok(!html.includes('{{CHECKOUT'));
});
test('pack-completo liberado pelo banco (lista já expandida) abre qualquer guia', async () => {
  liberados = ['atardeceres', 'escapadas', 'guia-dinero', 'guia-manejar', 'guia-playa', 'mariscos', 'noche', 'pack-completo', 'sin-estafas'];
  assert.equal((await pedir('id=mariscos&lang=en')).status, 200);
});
test('arquivo ainda não subido → 404 "pendente"', async () => {
  arquivo = null;
  const r = await pedir('id=guia-dinero&lang=es');
  assert.equal(r.status, 404);
  assert.equal((await r.json()).erro, 'pendente');
});
test('trocarMarcadores só troca ids válidos', () => {
  assert.equal(trocarMarcadores('{{CHECKOUT:noche}} {{CHECKOUT:<x>}}', 'https://a.b'), 'https://a.b/guias-premium/noche {{CHECKOUT:<x>}}');
});
