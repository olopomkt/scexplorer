// Avisos no celular: guarda (POST) ou apaga (DELETE) a inscrição de Web Push do aparelho, com idioma e tipos de aviso.
// POST exige login (o app só funciona logado): o token é conferido no Supabase Auth e a inscrição fica ligada à
// conta. No máximo 10 inscrições por conta (passou → saem as mais antigas). DELETE segue sem login (só apaga o
// próprio endpoint, que só o aparelho conhece).
// Só endpoints dos serviços de push de verdade: o coletor faz POST nesses endereços, então host arbitrário = SSRF.
import { resposta, supabase, origemOk, usuarioDoToken } from './_lib/base.mjs';
import { cidadesValidas, TIPOS_AVISO as TIPOS } from '../src/dados/avisos-regras.js';
import { CENTRO_ZONA } from '../src/motor/geo.js';

export const MAX_POR_CONTA = 10;

// FCM (Chrome/Android/Edge novo), Apple (Safari/iPhone), Mozilla (Firefox), WNS (Edge antigo no Windows)
export function endpointOk(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false;
  let u;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  return h === 'fcm.googleapis.com' || h === 'web.push.apple.com' || h.endsWith('.push.apple.com')
    || h === 'updates.push.services.mozilla.com' || h.endsWith('.push.services.mozilla.com') || h.endsWith('.notify.windows.com');
}

async function tratar(req) {
  if (!['POST', 'DELETE'].includes(req.method)) return resposta(405, { erro: 'método' });
  if (!origemOk(req)) return resposta(403, { erro: 'origem' });
  const db = supabase();
  if (!db) return resposta(503, { erro: 'banco não configurado' });
  let b;
  try { b = await req.json(); } catch { return resposta(400, { erro: 'json' }); }
  const s = b?.inscricao;
  const endpoint = String(s?.endpoint || '');
  if (!endpointOk(endpoint)) return resposta(400, { erro: 'endpoint' });
  try {
    if (req.method === 'DELETE') {
      await db(`push_inscricoes?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE', prefer: 'return=minimal' });
      return resposta(200, { ok: true });
    }
    const u = await usuarioDoToken(req);
    if (!u) return resposta(401, { erro: 'sessão' });
    const p256dh = String(s?.keys?.p256dh || ''), auth = String(s?.keys?.auth || '');
    if (!p256dh || !auth || p256dh.length > 200 || auth.length > 100) return resposta(400, { erro: 'chaves' });
    // tipos + horário de silêncio (padrão ligado) + cidades do trânsito (sem a chave = todas), tudo no JSON `avisos`
    // que já existe: funciona sem migration (api/_lib/push.mjs lê daqui)
    const avisos = Object.fromEntries(TIPOS.map((k) => [k, b?.avisos?.[k] !== false]));
    avisos.silencio = b?.silencio !== false;
    const cidades = cidadesValidas(b?.cidades);
    if (cidades) avisos.cidades = cidades;
    // região da hospedagem, praias favoritas e se anda de carro: o aviso sai para o lugar certo
    if (typeof b?.base === 'string' && Object.hasOwn(CENTRO_ZONA, b.base)) avisos.base = b.base;
    const favs = Array.isArray(b?.favs) ? [...new Set(b.favs.filter((x) => typeof x === 'string' && /^[\w-]{2,40}$/.test(x)))].slice(0, 12) : [];
    if (favs.length) avisos.favs = favs;
    if (b?.carro === false) avisos.carro = false;
    const idioma = ['es', 'pt', 'en'].includes(b?.idioma) ? b.idioma : 'es';
    const linha = { endpoint, p256dh, auth, idioma, avisos, falhas: 0, user_id: u.id };
    const gravar = (corpo) => db('push_inscricoes?on_conflict=endpoint', { method: 'POST', body: corpo, prefer: 'resolution=merge-duplicates,return=minimal' });
    let comConta = true;
    try { await gravar(linha); }
    catch (e) { // banco ainda sem a coluna user_id (migration 005 não aplicada): grava como antes
      if (!/user_id|PGRST204/.test(String(e.message))) throw e;
      delete linha.user_id; comConta = false; await gravar(linha);
    }
    if (comConta) {
      // teto por conta: fica com as 10 mais novas (id maior = mais nova)
      const minhas = await db(`push_inscricoes?select=id&user_id=eq.${encodeURIComponent(u.id)}&order=id.desc&limit=200`).catch(() => null);
      const sobra = (minhas || []).slice(MAX_POR_CONTA).map((x) => x.id);
      if (sobra.length) await db(`push_inscricoes?id=in.(${sobra.join(',')})`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {});
    }
    return resposta(200, { ok: true, conta: comConta });
  } catch (e) {
    console.error('inscrever', e);
    return resposta(500, { erro: 'falha ao gravar' });
  }
}

// Vercel: um export por método aceito (os outros levam 405 da própria Vercel).
export const POST = tratar;
export const DELETE = tratar;
