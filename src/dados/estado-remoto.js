// Estado ao vivo do Supabase (auditoria de segurança 🔴-1, 16/12; migrations 011/012).
// A tabela `estado` não é mais legível com a chave publishable: o estado completo vem da RPC public.estado_app(), que
// exige o token da conta com passe válido (ou admin), a mesma regra do /api/produto. Sem token ou sem passe → null
// (o app nem pede: main.js só chama com liberado()). Arquivo à parte para o teste sem rede (scripts/testar-estado.mjs).
import { tokenAtual } from './conta.js';

const SB_URL = typeof __SB_URL__ === 'undefined' ? '' : __SB_URL__, SB_PUB = typeof __SB_PUB__ === 'undefined' ? '' : __SB_PUB__;

export async function doSupabase({ url = SB_URL, pub = SB_PUB, token = tokenAtual, buscar = fetch } = {}) {
  if (!url || !pub) return null;
  const t = await token();
  if (!t) return null;
  const r = await buscar(`${url.replace(/\/$/, '')}/rest/v1/rpc/estado_app`, {
    method: 'POST', body: '{}', signal: AbortSignal.timeout(8000),
    headers: { apikey: pub, authorization: `Bearer ${t}`, 'content-type': 'application/json' },
  });
  if (!r.ok) return null;
  const d = await r.json();
  return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
}
