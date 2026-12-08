// Cria a conta ADMIN do app (o dono entra digitando só "admin" no campo de e-mail).
// ⛔ Em produção, só com o ok do dono (roda dentro de scripts/publicar-onda2.mjs).
// Uso: node --env-file=.env scripts/criar-admin.mjs [--email <e-mail>] [--arquivo <caminho>]
//
// - Cria pela Admin API do Supabase Auth (chave secreta), já confirmada, com app_metadata { role: 'admin', trocar_senha: true }.
//   Sem senha_provisoria_expira: o admin não tem a regra dos 7 dias; a troca da senha no 1º login continua obrigatória.
// - Senha provisória forte, gravada SÓ no arquivo (padrão C:\Users\lopom\.sce-admin-provisoria.txt). Nunca é impressa.
// - Se a conta já existir: garante o papel admin e NÃO troca a senha (nada é sobrescrito).
import { writeFileSync } from 'node:fs';
import { randomBytes, randomInt } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const EMAIL_ADMIN = 'admin@scexplorer.online';
export const ARQUIVO_PADRAO = 'C:\\Users\\lopom\\.sce-admin-provisoria.txt';

// 20 caracteres de base64url + 1 de cada classe (maiúscula, minúscula, dígito, símbolo) em posições aleatórias
export function senhaForte() {
  const base = randomBytes(15).toString('base64url').split('');
  for (const grupo of ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!#%+=?@']) base.splice(randomInt(base.length + 1), 0, grupo[randomInt(grupo.length)]);
  return base.join('');
}

export async function criarAdmin({ email = EMAIL_ADMIN, arquivo = ARQUIVO_PADRAO, E = process.env, log = console.log } = {}) {
  const url = (E.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const chave = (E.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !chave) throw new Error('SUPABASE_URL e SUPABASE_SECRET_KEY são obrigatórias');
  const api = async (caminho, { method = 'GET', body } = {}) => {
    const r = await fetch(`${url}${caminho}`, { method, signal: AbortSignal.timeout(15000), headers: { apikey: chave, authorization: `Bearer ${chave}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, ok: r.ok, corpo: await r.json().catch(() => null) };
  };
  email = email.trim().toLowerCase();

  // já existe? (conta_por_email é da migration 005; sem ela, procura na lista do Auth)
  let id = null;
  const porEmail = await api('/rest/v1/rpc/conta_por_email', { method: 'POST', body: { p_email: email } });
  if (porEmail.ok) id = porEmail.corpo?.[0]?.id || null;
  else {
    for (let p = 1; p <= 20 && !id; p++) {
      const l = await api(`/auth/v1/admin/users?page=${p}&per_page=200`);
      if (!l.ok) throw new Error(`Admin API ${l.status}`);
      const us = l.corpo?.users || [];
      id = us.find((u) => (u.email || '').toLowerCase() === email)?.id || null;
      if (us.length < 200) break;
    }
  }
  if (id) {
    const r = await api(`/auth/v1/admin/users/${id}`, { method: 'PUT', body: { app_metadata: { role: 'admin' } } });
    if (!r.ok) throw new Error(`não consegui marcar o papel admin (${r.status})`);
    log(`admin: a conta ${email} já existia — papel admin garantido, senha NÃO mexida.`);
    return { id, criada: false };
  }
  const senha = senhaForte();
  const r = await api('/auth/v1/admin/users', {
    method: 'POST',
    body: { email, password: senha, email_confirm: true, app_metadata: { role: 'admin', trocar_senha: true }, user_metadata: { idioma: 'pt' } },
  });
  if (!r.ok || !r.corpo?.id) throw new Error(`Admin API recusou a criação (${r.status}: ${r.corpo?.error_code || r.corpo?.msg || ''})`);
  writeFileSync(arquivo, `SC Explorer · conta admin (criada em ${new Date().toISOString()})\nNo app: digite "admin" no campo de e-mail.\nSenha provisória (troca obrigatória no 1º login):\n${senha}\n`, { mode: 0o600 });
  log(`admin: conta ${email} criada. Senha provisória gravada SÓ em ${arquivo} (não impressa).`);
  return { id: r.corpo.id, criada: true };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : undefined; };
  try { await criarAdmin({ email: arg('--email') || EMAIL_ADMIN, arquivo: arg('--arquivo') || ARQUIVO_PADRAO }); }
  catch (e) { console.error('FALHOU:', e.message); process.exit(1); }
}
