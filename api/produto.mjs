// Guia premium comprado (GET /api/produto?id=<guia>&lang=es|pt|en, com Authorization: Bearer <token da conta>).
// 1) confere o token no Supabase Auth; 2) pergunta ao banco, COMO a própria pessoa, quais guias ela liberou
// (public.meus_produtos(): compra paga com o e-mail confirmado, pack ou papel admin — migration 007);
// 3) só então lê o HTML do bucket PRIVADO `produtos` (produtos/<id>/<id>-<lang>.html) com a chave secreta.
// Os botões "Comprar" do fim de cada guia ({{CHECKOUT:<id>}}) viram a ficha do produto na loja do app.
import { resposta, usuarioDoToken } from './_lib/base.mjs';

export const GUIAS = ['guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche'];
const LINGUAS = ['es', 'pt', 'en'];

export function trocarMarcadores(html, origem) {
  return html.replace(/\{\{CHECKOUT:([a-z0-9-]{2,40})\}\}/g, (_, id) => `${origem}/guias-premium/${id}`);
}

export async function GET(req, E = process.env) {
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
    const r = await fetch(`${url}/storage/v1/object/produtos/${id}/${id}-${lang}.html`, {
      signal: AbortSignal.timeout(10000), headers: { apikey: sec, authorization: `Bearer ${sec}` },
    });
    if (r.status === 404 || r.status === 400) return resposta(404, { erro: 'pendente' });
    if (!r.ok) { console.error('produto: storage', r.status); return resposta(502, { erro: 'arquivo' }); }
    const html = trocarMarcadores(await r.text(), u.origin);
    return new Response(html, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
    });
  } catch (e) { console.error('produto: storage', e?.message); return resposta(502, { erro: 'arquivo' }); }
}
