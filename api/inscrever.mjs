// Avisos no celular: guarda (POST) ou apaga (DELETE) a inscrição de Web Push do aparelho, com idioma e tipos de aviso.
import { resposta, supabase, origemOk } from './_lib/base.mjs';

const TIPOS = ['chuva', 'uv', 'transito', 'mar'];

async function tratar(req) {
  if (!['POST', 'DELETE'].includes(req.method)) return resposta(405, { erro: 'método' });
  if (!origemOk(req)) return resposta(403, { erro: 'origem' });
  const db = supabase();
  if (!db) return resposta(503, { erro: 'banco não configurado' });
  let b;
  try { b = await req.json(); } catch { return resposta(400, { erro: 'json' }); }
  const s = b?.inscricao;
  const endpoint = String(s?.endpoint || '');
  if (!/^https:\/\/[\w.-]+\//.test(endpoint) || endpoint.length > 1000) return resposta(400, { erro: 'endpoint' });
  try {
    if (req.method === 'DELETE') {
      await db(`push_inscricoes?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE', prefer: 'return=minimal' });
      return resposta(200, { ok: true });
    }
    const p256dh = String(s?.keys?.p256dh || ''), auth = String(s?.keys?.auth || '');
    if (!p256dh || !auth || p256dh.length > 200 || auth.length > 100) return resposta(400, { erro: 'chaves' });
    const avisos = Object.fromEntries(TIPOS.map((k) => [k, b?.avisos?.[k] !== false]));
    const idioma = ['es', 'pt', 'en'].includes(b?.idioma) ? b.idioma : 'es';
    await db('push_inscricoes?on_conflict=endpoint', { method: 'POST', body: { endpoint, p256dh, auth, idioma, avisos, falhas: 0 }, prefer: 'resolution=merge-duplicates,return=minimal' });
    return resposta(200, { ok: true });
  } catch (e) {
    console.error('inscrever', e);
    return resposta(500, { erro: 'falha ao gravar' });
  }
}

// Vercel: um export por método aceito (os outros levam 405 da própria Vercel).
export const POST = tratar;
export const DELETE = tratar;
