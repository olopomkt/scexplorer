// A pessoa trocou a senha provisória (ou redefiniu pelo e-mail): zera app_metadata.trocar_senha.
// app_metadata só muda com a chave secreta, por isso a troca obrigatória não dá para pular pelo navegador.
// Chamado pelo app logo depois do updateUser({ password }); em seguida o app faz refreshSession().
import { resposta, origemOk, usuarioDoToken, authAdmin } from './_lib/base.mjs';

export async function POST(req) {
  if (!origemOk(req)) return resposta(403, { erro: 'origem' });
  const admin = authAdmin();
  if (!admin) return resposta(503, { erro: 'auth não configurado' });
  const u = await usuarioDoToken(req);
  if (!u) return resposta(401, { erro: 'sessão' });
  if (!u.app_metadata?.trocar_senha) return resposta(200, { ok: true, jaEstava: true });
  const r = await admin(`admin/users/${encodeURIComponent(u.id)}`, { method: 'PUT', body: { app_metadata: { trocar_senha: false, senha_provisoria_expira: null } } });
  if (!r.ok) { console.error('senha-definida', r.status); return resposta(502, { erro: 'auth' }); }
  return resposta(200, { ok: true });
}
