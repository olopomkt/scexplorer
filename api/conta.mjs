// Excluir a própria conta (DELETE). O app já conferiu a senha atual e a palavra digitada pela pessoa; aqui o JWT
// é validado no Supabase Auth e o usuário é apagado pela Admin API. Em cascata somem os aparelhos e as inscrições
// de push da conta (migration 005). As compras ficam (registro fiscal do pagamento, ver /eliminar-datos/).
import { resposta, origemOk, usuarioDoToken, authAdmin } from './_lib/base.mjs';

export async function DELETE(req) {
  if (!origemOk(req)) return resposta(403, { erro: 'origem' });
  const admin = authAdmin();
  if (!admin) return resposta(503, { erro: 'auth não configurado' });
  const u = await usuarioDoToken(req);
  if (!u) return resposta(401, { erro: 'sessão' });
  let b = {};
  try { b = await req.json(); } catch { /* corpo opcional */ }
  if (b?.confirmar !== true) return resposta(400, { erro: 'confirmação' });
  const r = await admin(`admin/users/${encodeURIComponent(u.id)}`, { method: 'DELETE' });
  if (!r.ok) { console.error('excluir conta', r.status); return resposta(502, { erro: 'auth' }); }
  return resposta(200, { ok: true });
}
