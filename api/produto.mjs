// Guia premium comprado (GET /api/produto?id=<guia>&lang=es|pt|en, com Authorization: Bearer <token da conta>).
// 1) confere o token no Supabase Auth; 2) pergunta ao banco, COMO a própria pessoa, quais guias ela liberou
// (public.meus_produtos(): compra paga com o e-mail confirmado, pack ou papel admin — migration 007);
// 3) só então lê o HTML do bucket PRIVADO `produtos` (produtos/<id>/<id>.html, desde 10/12 um arquivo só com es/pt/en)
// com a chave secreta. O app abre o arquivo num iframe SEM scripts: o idioma vem marcado aqui no servidor (rádio do
// seletor + data-inicial do <html>); a troca ES · PT · EN dentro do app segue funcionando só com CSS.
// Os botões "Comprar" do fim de cada guia (rota de compra do site /comprar?p=<id>, ou o marcador antigo
// {{CHECKOUT:<id>}}) viram a ficha do produto na loja do app (compra ligada à conta).
import { resposta, usuarioDoToken } from './_lib/base.mjs';

export const GUIAS = ['guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche'];
const LINGUAS = ['es', 'pt', 'en'];
const HTML_LANG = { es: 'es-AR', pt: 'pt-BR', en: 'en' };

export function trocarMarcadores(html, origem) {
  return html
    .replace(/\{\{CHECKOUT:([a-z0-9-]{2,40})\}\}/g, (_, id) => `${origem}/guias-premium/${id}`)
    .replace(/https:\/\/www\.scexplorer\.online\/comprar\?p=([a-z0-9-]{2,40})(?:&amp;|&)lang=(?:es|pt|en)/g, (_, id) => `${origem}/guias-premium/${id}`);
}

// Abre o arquivo trilíngue no idioma do app: marca o rádio desse idioma (o CSS mostra o bloco dele, sem JS) e grava
// data-inicial/lang no <html> (com JS, p.ex. no arquivo baixado pelo botão "Descargar", ele vale quando não há # nem
// escolha salva).
export function idiomaInicial(html, lang) {
  const l = LINGUAS.includes(lang) ? lang : 'es';
  return html
    .replace(/(<input type="radio" name="sce-lg" id="lg-(es|pt|en)" value="\2" autocomplete="off")( checked)?>/g, (_, a, x) => `${a}${x === l ? ' checked' : ''}>`)
    .replace(/<html lang="[^"]*"( data-inicial="[^"]*")?>/, `<html lang="${HTML_LANG[l]}" data-inicial="${l}">`);
}

// A Vercel chama GET(req, contexto): o 2º argumento NÃO é o ambiente. Por isso o export só repassa o pedido
// (o `E = process.env` como 2º parâmetro do export recebia o contexto e respondia 503 "não configurado").
export const GET = (req) => tratarProduto(req);

export async function tratarProduto(req, E = process.env) {
  const u = new URL(req.url);
  const id = u.searchParams.get('id') || '', lang = u.searchParams.get('lang') || 'es';
  if (!GUIAS.includes(id) || !LINGUAS.includes(lang)) return resposta(400, { erro: 'produto' });
  const url = (E.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const pub = (E.SUPABASE_PUBLISHABLE_KEY || '').trim(), sec = (E.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !pub || !sec) return resposta(503, { erro: 'não configurado' });
  const user = await usuarioDoToken(req, E);
  if (!user) return resposta(401, { erro: 'sessão' });

  // como a própria pessoa (o banco usa auth.uid() do token; nada de e-mail vindo do navegador)
  let liberados;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/meus_produtos`, {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { apikey: pub, authorization: req.headers.get('authorization'), 'content-type': 'application/json' }, body: '{}',
    });
    if (!r.ok) { console.error('produto: meus_produtos', r.status); return resposta(r.status === 404 ? 503 : 502, { erro: 'banco' }); }
    liberados = await r.json();
  } catch (e) { console.error('produto: meus_produtos', e?.message); return resposta(502, { erro: 'banco' }); }
  if (!Array.isArray(liberados) || !liberados.includes(id)) return resposta(403, { erro: 'sem compra' });

  try {
    const r = await fetch(`${url}/storage/v1/object/produtos/${id}/${id}.html`, {
      signal: AbortSignal.timeout(10000), headers: { apikey: sec, authorization: `Bearer ${sec}` },
    });
    if (r.status === 404 || r.status === 400) return resposta(404, { erro: 'pendente' });
    if (!r.ok) { console.error('produto: storage', r.status); return resposta(502, { erro: 'arquivo' }); }
    const html = idiomaInicial(trocarMarcadores(await r.text(), u.origin), lang);
    return new Response(html, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
    });
  } catch (e) { console.error('produto: storage', e?.message); return resposta(502, { erro: 'arquivo' }); }
}
