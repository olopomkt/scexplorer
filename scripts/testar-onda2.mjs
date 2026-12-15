// Testes sem rede do /api/produto (guias premium): sessão, compra conferida no servidor, bucket privado e marcadores.
// Uso: node --test scripts/testar-onda2.mjs
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { GET, tratarProduto, trocarMarcadores, idiomaInicial } from '../api/produto.mjs';
import { POST as suportePOST } from '../api/suporte.mjs';

const E = { SUPABASE_URL: 'https://exemplo.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'pub', SUPABASE_SECRET_KEY: 'sec' };
// Amostra no formato do arquivo trilíngue (10/12): rádios do seletor + links da rota de compra do site.
const RADIOS = ['es', 'pt', 'en'].map((l) => `<input type="radio" name="sce-lg" id="lg-${l}" value="${l}" autocomplete="off"${l === 'es' ? ' checked' : ''}><label for="lg-${l}">${l}</label>`).join('');
const AMOSTRA = `<!DOCTYPE html>\n<html lang="es-AR">\n<body>${RADIOS}<a href="https://www.scexplorer.online/comprar?p=noche&amp;lang=pt">x</a><a href="https://www.scexplorer.online/comprar?p=pack-completo&amp;lang=es">p</a><a href="{{CHECKOUT:mariscos}}">m</a></body></html>`;
const marcado = (html) => [...html.matchAll(/id="lg-(es|pt|en)" value="\1" autocomplete="off"( checked)?>/g)].filter((m) => m[2]).map((m) => m[1]);
let chamadas, liberados, arquivo, original;
beforeEach(() => {
  chamadas = []; liberados = ['guia-dinero']; arquivo = AMOSTRA;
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
const pedir = (q, tk = 'bom') => tratarProduto(new Request(`https://app.scexplorer.online/api/produto?${q}`, { headers: tk ? { authorization: `Bearer ${tk}` } : {} }), E);

// Regressão (15/12): a Vercel chama o export como GET(req, contexto). O contexto não pode virar o "ambiente",
// senão o leitor responde 503 "não configurado" com as variáveis certas na Vercel.
test('export da Vercel lê process.env mesmo recebendo um contexto como 2º argumento', async () => {
  const antes = { ...process.env };
  Object.assign(process.env, E, { RESEND_API_KEY: 're_teste' });
  try {
    const ctx = { waitUntil() {} };
    const r = await GET(new Request('https://app.scexplorer.online/api/produto?id=noche&lang=es'), ctx);
    assert.notEqual(r.status, 503, 'produto não pode dizer "não configurado" com o ambiente preenchido');
    assert.equal(r.status, 401); // passou da checagem do ambiente e parou na sessão (sem token)
    const s = await suportePOST(new Request('https://app.scexplorer.online/api/suporte', { method: 'POST', headers: { origin: 'https://app.scexplorer.online', 'content-type': 'application/json' }, body: '{' }), ctx);
    assert.notEqual(s.status, 503, 'suporte não pode dizer "não configurado" com o ambiente preenchido');
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in antes)) delete process.env[k];
    Object.assign(process.env, antes);
  }
});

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
  assert.ok(st.url.endsWith('/storage/v1/object/produtos/guia-dinero/guia-dinero.html'));
  assert.equal(st.auth, 'Bearer sec');
  assert.match(r.headers.get('cache-control'), /no-store/);
  const html = await r.text();
  assert.ok(html.includes('https://app.scexplorer.online/guias-premium/noche'));
  assert.ok(html.includes('https://app.scexplorer.online/guias-premium/pack-completo'));
  assert.ok(html.includes('https://app.scexplorer.online/guias-premium/mariscos'));
  assert.ok(!html.includes('{{CHECKOUT') && !html.includes('scexplorer.online/comprar'));
});
test('o mesmo arquivo trilíngue abre no idioma do app (rádio marcado + data-inicial)', async () => {
  for (const [l, h] of [['pt', 'pt-BR'], ['en', 'en'], ['es', 'es-AR']]) {
    liberados = ['guia-dinero'];
    const html = await (await pedir(`id=guia-dinero&lang=${l}`)).text();
    assert.deepEqual(marcado(html), [l], l);
    assert.ok(html.includes(`<html lang="${h}" data-inicial="${l}">`), l);
  }
  const st = chamadas.filter((c) => c.url.includes('/storage/')).map((c) => c.url.split('/produtos/')[1]);
  assert.deepEqual([...new Set(st)], ['guia-dinero/guia-dinero.html']);
});
test('idiomaInicial no arquivo REAL gerado (se existir nesta máquina): 1 rádio marcado, o do idioma', () => {
  const arq = 'D:/INFOPRODUTOS/SC Explorer/PRODUTOS/noche/noche.html';
  if (!existsSync(arq)) return;
  const real = readFileSync(arq, 'utf8');
  assert.deepEqual(marcado(real), ['es']);
  for (const l of ['pt', 'en', 'es']) {
    const h = idiomaInicial(trocarMarcadores(real, 'https://app.scexplorer.online'), l);
    assert.deepEqual(marcado(h), [l]);
    assert.equal((h.match(/data-inicial="/g) || []).length, 1);
    assert.ok(!h.includes('scexplorer.online/comprar'));
    assert.equal((h.match(/https:\/\/app\.scexplorer\.online\/guias-premium\/[a-z-]+"/g) || []).length, 8 * 3);
  }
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
  assert.equal(trocarMarcadores('https://www.scexplorer.online/comprar?p=noche&amp;lang=en https://www.scexplorer.online/comprar?p=<x>&amp;lang=en https://evil.example/comprar?p=noche&amp;lang=en', 'https://a.b'),
    'https://a.b/guias-premium/noche https://www.scexplorer.online/comprar?p=<x>&amp;lang=en https://evil.example/comprar?p=noche&amp;lang=en');
});
