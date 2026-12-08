// Peças comuns das funções da Vercel em api/ (relatar, inscrever, coletar): resposta JSON, Supabase com a chave secreta e hash do visitante.
import { createHash } from 'node:crypto';

export const resposta = (status, corpo) => new Response(JSON.stringify(corpo), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export function supabase(E = process.env) {
  const url = (E.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const chave = (E.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !chave) return null;
  return async (caminho, { method = 'GET', body, prefer } = {}) => {
    const r = await fetch(`${url}/rest/v1/${caminho}`, {
      method, signal: AbortSignal.timeout(8000),
      headers: { apikey: chave, 'content-type': 'application/json', ...(prefer ? { prefer } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new Error(`supabase ${r.status}: ${(await r.text()).slice(0, 160)}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  };
}

// Quem está logado: confere o JWT do cabeçalho Authorization no próprio Supabase Auth (não confia no conteúdo do
// token sem perguntar). Devolve o usuário ({ id, email, app_metadata, ... }) ou null.
export async function usuarioDoToken(req, E = process.env) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get('authorization') || '');
  const url = (E.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const pub = (E.SUPABASE_PUBLISHABLE_KEY || E.SUPABASE_SECRET_KEY || '').trim();
  if (!m || !url || !pub || m[1].length > 4000) return null;
  try {
    const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: pub, authorization: `Bearer ${m[1]}` }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const u = await r.json();
    return u?.id ? u : null;
  } catch { return null; }
}

// Admin API do Supabase Auth com a chave secreta (só no servidor).
export function authAdmin(E = process.env) {
  const url = (E.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const chave = (E.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !chave) return null;
  return async (caminho, { method = 'GET', body } = {}) => {
    const r = await fetch(`${url}/auth/v1/${caminho}`, {
      method, signal: AbortSignal.timeout(8000),
      headers: { apikey: chave, authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, ok: r.ok, corpo: await r.json().catch(() => null) };
  };
}

// hash do visitante: muda todo dia e não guarda o IP (só limita abuso)
// (na Vercel o IP do visitante vem em x-real-ip; x-forwarded-for fica de reserva, só o primeiro da lista)
// Sal = QUEM_SALT (segredo do servidor). Sem ele, o SUPABASE_URL de reserva — que é público no bundle, então o hash
// de IPv4 + navegador comum dá para reverter por força bruta (LGPD): configure QUEM_SALT na Vercel.
const ipDe = (req) => req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '?';
const sal = () => (process.env.QUEM_SALT || '').trim() || process.env.SUPABASE_URL || '';
export function quem(req) {
  const dia = new Date().toISOString().slice(0, 10);
  return createHash('sha256').update(`${ipDe(req)}|${req.headers.get('user-agent') || ''}|${dia}|${sal()}`).digest('hex').slice(0, 24);
}
// Só IP + dia (sem o navegador): trocar o User-Agent não zera o limite (relatos).
export function quemIp(req) {
  const dia = new Date().toISOString().slice(0, 10);
  return createHash('sha256').update(`ip|${ipDe(req)}|${dia}|${sal()}`).digest('hex').slice(0, 24);
}

// Resumo dos relatos por praia: quantos, a resposta mais dada (lotação e mar), água-viva e o mais recente.
export function resumirRelatos(lista) {
  const out = {};
  for (const r of lista) {
    const o = (out[r.praia] ||= { n: 0, lotacao: {}, mar: {}, aguaviva: 0, ultimo: r.em });
    o.n++;
    if (r.lotacao) o.lotacao[r.lotacao] = (o.lotacao[r.lotacao] || 0) + 1;
    if (r.mar) o.mar[r.mar] = (o.mar[r.mar] || 0) + 1;
    if (r.aguaviva) o.aguaviva++;
    if (r.em > o.ultimo) o.ultimo = r.em;
  }
  const moda = (m) => Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  for (const o of Object.values(out)) { o.lotacao = moda(o.lotacao); o.mar = moda(o.mar); }
  return out;
}

// Só aceita chamadas do próprio app: o mesmo host, app.scexplorer.online, o dev local e os endereços DESTE projeto
// na Vercel (VERCEL_URL, VERCEL_BRANCH_URL, VERCEL_PROJECT_PRODUCTION_URL). Qualquer outro *.vercel.app é recusado.
// Sem Origin: GET/HEAD passam (o navegador não manda Origin em GET do mesmo site); POST/DELETE/PUT são recusados
// (todo navegador atual manda Origin nesses métodos, então quem chega sem é script).
export function origemOk(req, E = process.env) {
  const o = req.headers.get('origin');
  const metodo = String(req.method || 'GET').toUpperCase();
  if (!o) return metodo === 'GET' || metodo === 'HEAD';
  let h;
  try { h = new URL(o).hostname; } catch { return false; }
  if (!h) return false;
  const ok = new Set(['app.scexplorer.online', 'localhost', '127.0.0.1']);
  try { ok.add(new URL(req.url).hostname); } catch { /* sem url */ }
  for (const k of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    const v = String(E[k] || '').trim();
    if (v) { try { ok.add(new URL(v.includes('://') ? v : `https://${v}`).hostname); } catch { /* valor estranho */ } }
  }
  return ok.has(h);
}
