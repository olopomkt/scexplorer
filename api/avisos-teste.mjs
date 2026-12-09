// "Enviar notificación de prueba" (Perfil → avisos): manda UM push de verdade só para a inscrição deste aparelho.
// Mesmas travas das outras funções: origem do próprio app (origemOk) e sessão conferida no Supabase Auth.
// A inscrição tem de existir e, com a coluna user_id (migration 005), ser da própria conta.
// Limite: 1 por minuto por inscrição, com um PATCH condicional em ultimo_envio (coluna que já existe): só um pedido
// por minuto consegue "carimbar" a linha, mesmo com dois toques ao mesmo tempo. Sem migration nova.
import webpush from 'web-push';
import { resposta, supabase, origemOk, usuarioDoToken } from './_lib/base.mjs';
import { endpointOk } from './inscrever.mjs';
import { corpoTeste, assinarVapid, TIMEOUT_PUSH_MS } from './_lib/push.mjs';

export const INTERVALO_TESTE_MS = 60e3;

export async function tratar(req, { E = process.env, enviar = (s, corpo, op) => webpush.sendNotification(s, corpo, op), agora = new Date() } = {}) {
  if (req.method !== 'POST') return resposta(405, { erro: 'método' });
  if (!origemOk(req, E)) return resposta(403, { erro: 'origem' });
  if (!E.VAPID_PUBLIC_KEY || !E.VAPID_PRIVATE_KEY) return resposta(503, { erro: 'push não configurado' });
  const db = supabase(E);
  if (!db) return resposta(503, { erro: 'banco não configurado' });
  let b;
  try { b = await req.json(); } catch { return resposta(400, { erro: 'json' }); }
  const endpoint = String(b?.inscricao?.endpoint || '');
  if (!endpointOk(endpoint)) return resposta(400, { erro: 'endpoint' });
  const u = await usuarioDoToken(req, E);
  if (!u) return resposta(401, { erro: 'sessão' });
  try {
    const ep = encodeURIComponent(endpoint);
    let linha;
    try { [linha] = (await db(`push_inscricoes?select=id,p256dh,auth,idioma,user_id&endpoint=eq.${ep}&limit=1`)) || []; }
    catch (e) { // banco sem user_id (migration 005 não aplicada): o endpoint, que só o aparelho conhece, basta
      if (!/user_id|42703|PGRST/.test(String(e.message))) throw e;
      [linha] = (await db(`push_inscricoes?select=id,p256dh,auth,idioma&endpoint=eq.${ep}&limit=1`)) || [];
    }
    if (!linha) return resposta(404, { erro: 'inscrição' });
    if (linha.user_id && linha.user_id !== u.id) return resposta(403, { erro: 'conta' });
    const limite = new Date(agora.getTime() - INTERVALO_TESTE_MS).toISOString();
    const ok = await db(`push_inscricoes?id=eq.${linha.id}&or=(ultimo_envio.is.null,ultimo_envio.lt.${limite})&select=id`,
      { method: 'PATCH', body: { ultimo_envio: agora.toISOString() }, prefer: 'return=representation' });
    if (!ok?.length) return resposta(429, { erro: 'espera', segundos: 60 });
    const idioma = ['es', 'pt', 'en'].includes(b?.idioma) ? b.idioma : ['es', 'pt', 'en'].includes(linha.idioma) ? linha.idioma : 'es';
    assinarVapid(E);
    try {
      await enviar({ endpoint, keys: { p256dh: linha.p256dh, auth: linha.auth } }, JSON.stringify(corpoTeste(idioma)), { TTL: 600, timeout: TIMEOUT_PUSH_MS, urgency: 'high' });
    } catch (e) {
      if ([404, 410].includes(e?.statusCode)) { // o serviço de push esqueceu este aparelho: apaga e pede para reativar
        await db(`push_inscricoes?id=eq.${linha.id}`, { method: 'DELETE', prefer: 'return=minimal' }).catch(() => {});
        return resposta(410, { erro: 'expirada' });
      }
      return resposta(502, { erro: 'envio' });
    }
    return resposta(200, { ok: true });
  } catch (e) {
    console.error('avisos-teste', e);
    return resposta(500, { erro: 'falha' });
  }
}

// Vercel: um export por método aceito
export const POST = (req) => tratar(req);
