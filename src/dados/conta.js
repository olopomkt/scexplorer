// Conta do SC Explorer (Supabase Auth, e-mail e senha). A conta nasce na COMPRA (webhook da landing): aqui só se
// entra, troca a senha provisória, recupera a senha e cuida da conta. Não há cadastro público.
// A biblioteca do Supabase só desce quando há sessão guardada ou quando a pessoa abre uma tela de conta.
//
// "Permanecer conectado": marcado = sessão no localStorage (fica depois de fechar o navegador); desmarcado = sessão
// no sessionStorage (some ao fechar a aba). A escolha fica guardada em sce-lembrar.
import { prefs } from '../prefs.js';
import { nomeAparelho } from './plataforma.js';

const SB_URL = (typeof __SB_URL__ !== 'undefined' ? __SB_URL__ : '').replace(/\/$/, '');
const SB_PUB = typeof __SB_PUB__ !== 'undefined' ? __SB_PUB__ : '';
// Trava LIGADA por padrão (vite.config.js): só um build com VITE_EXIGIR_PASSE=0 abre o app sem conta.
export const EXIGIR_PASSE = typeof __EXIGIR_PASSE__ === 'undefined' || __EXIGIR_PASSE__ !== false;
export const contaDisponivel = () => !!(SB_URL && SB_PUB);

// Conta exclusiva do dono: digitar só "admin" no campo de e-mail entra com este endereço (o domínio não recebe
// e-mail; a senha provisória fica num arquivo local do dono, ver scripts/criar-admin.mjs).
export const EMAIL_ADMIN = 'admin@scexplorer.online';
export const emailDeLogin = (s) => { const e = String(s || '').trim().toLowerCase(); return e === 'admin' ? EMAIL_ADMIN : e; };
// Papel admin vem de app_metadata (só a chave secreta grava): acesso total, sem passe e sem limite de aparelhos.
export const ehAdmin = (u = conta.usuario) => u?.app_metadata?.role === 'admin';

const CHAVE_SESSAO = 'sce-sessao', CHAVE_LEMBRAR = 'sce-lembrar', CHAVE_APARELHO = 'sce-aparelho';
const CHAVE_PASSE = 'sce-passe', CHAVE_ESTADO = 'sce-estado';
const LANDING = 'https://www.scexplorer.online';
const CAMINHO = { es: '/', pt: '/pt/', en: '/en/' };
export const urlCompra = () => `${LANDING}${CAMINHO[prefs.idioma] || '/'}#precios`;
export const urlTermos = () => `${LANDING}${{ es: '/terminos/', pt: '/pt/termos/', en: '/en/terms/' }[prefs.idioma] || '/terminos/'}`;
export const urlEliminarDatos = () => `${LANDING}${{ es: '/eliminar-datos/', pt: '/pt/excluir-dados/', en: '/en/data-deletion/' }[prefs.idioma] || '/eliminar-datos/'}`;

// ───────────── armazenamento da sessão ─────────────
const loja = (nome) => { try { const s = window[nome]; s.getItem('x'); return s; } catch { return null; } };
const LS = loja('localStorage'), SS = loja('sessionStorage');
export const lembrar = () => { try { return LS?.getItem(CHAVE_LEMBRAR) !== '0'; } catch { return true; } };
export function definirLembrar(v) { try { LS?.setItem(CHAVE_LEMBRAR, v ? '1' : '0'); } catch { /* modo privado */ } }
const armazem = {
  getItem: (k) => (lembrar() ? LS : SS)?.getItem(k) ?? (lembrar() ? SS : LS)?.getItem(k) ?? null,
  setItem: (k, v) => { const [a, b] = lembrar() ? [LS, SS] : [SS, LS]; try { a?.setItem(k, v); b?.removeItem(k); } catch { /* cheio */ } },
  removeItem: (k) => { LS?.removeItem(k); SS?.removeItem(k); },
};
const temSessaoGuardada = () => !!(LS?.getItem(CHAVE_SESSAO) || SS?.getItem(CHAVE_SESSAO));

// id aleatório do aparelho (fica no aparelho; não identifica a pessoa)
export function idAparelho() {
  let id = null;
  try { id = LS?.getItem(CHAVE_APARELHO); } catch { /* */ }
  if (!id || id.length < 8) { id = (crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`); try { LS?.setItem(CHAVE_APARELHO, id); } catch { /* */ } }
  return id;
}

// ───────────── estado ─────────────
export const conta = {
  pronta: false,        // já se sabe se há sessão
  usuario: null,        // usuário do Supabase (email, app_metadata…)
  trocarSenha: false,   // senha provisória: tela "Creá tu contraseña" antes de tudo
  passe: { estado: 'nenhum' }, // ativo | futuro | vencido | nenhum | indisponivel
  aparelho: { estado: 'ok' },  // ok | limite (com lista) | indisponivel
  produtos: null,       // guias premium liberados (ids) · null = ainda não se sabe
  mensagem: null,       // motivo da última saída forçada (revogado, vencida)
};
const emitir = () => window.dispatchEvent(new CustomEvent('sce-conta'));

let sb = null, carregando = null;
export async function cliente() {
  if (sb) return sb;
  if (!contaDisponivel()) throw Object.assign(new Error('sem supabase'), { code: 'sem_configuracao' });
  carregando ||= import('@supabase/supabase-js').then(({ createClient }) => {
    sb = createClient(SB_URL, SB_PUB, {
      auth: { storage: armazem, storageKey: CHAVE_SESSAO, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
    });
    // não chamar o Supabase de dentro do callback (trava o lock do auth): deixa para o próximo tique
    sb.auth.onAuthStateChange((ev, sessao) => setTimeout(() => aoMudar(ev, sessao), 0));
    return sb;
  });
  return carregando;
}

let ultimoToken = null;
async function aoMudar(ev, sessao) {
  if (ev === 'PASSWORD_RECOVERY') { await aplicarSessao(sessao, { recuperacao: true }); window.dispatchEvent(new CustomEvent('sce-ir', { detail: '/nueva-clave' })); return; }
  if (ev === 'SIGNED_OUT') { limparEstado(); apagarCopias(); window.dispatchEvent(new CustomEvent('sce-saiu')); emitir(); return; }
  if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') { conta.usuario = sessao?.user || conta.usuario; ultimoToken = sessao?.access_token || null; emitir(); }
}

function limparEstado() {
  conta.usuario = null; conta.trocarSenha = false; conta.recuperando = false; conta.passe = { estado: 'nenhum' }; conta.aparelho = { estado: 'ok' }; conta.produtos = null; ultimoToken = null;
}
// Ao sair: nada do app fica no aparelho para quem não tem sessão (última cópia do estado e o passe guardado).
function apagarCopias() { for (const k of [CHAVE_PASSE, CHAVE_ESTADO]) { try { LS?.removeItem(k); } catch { /* */ } } }

// Admin não tem a regra dos 7 dias da senha provisória (a troca continua obrigatória no 1º login).
const provisoriaVencida = (u) => !ehAdmin(u) && !!u?.app_metadata?.trocar_senha && !!u.app_metadata.senha_provisoria_expira && new Date(u.app_metadata.senha_provisoria_expira) < new Date();

// recuperacao = veio do link "crear contraseña nueva": a provisória vencida não barra (é justamente o caminho dela)
async function aplicarSessao(sessao, { recuperacao = false } = {}) {
  conta.usuario = sessao?.user || null;
  ultimoToken = sessao?.access_token || null;
  if (!conta.usuario) { limparEstado(); conta.pronta = true; emitir(); return; }
  if (recuperacao) conta.recuperando = true;
  if (!conta.recuperando && provisoriaVencida(conta.usuario)) { await sair({ motivo: 'vencida' }); return; }
  conta.trocarSenha = !!conta.usuario.app_metadata?.trocar_senha;
  // O aparelho primeiro: desde a migration 013 o servidor só libera guias e ao vivo para a sessão que ocupa um dos
  // 2 lugares (antes do registro, meus_produtos viria vazio).
  await registrarAparelho();
  await Promise.all([carregarPasse(), carregarProdutos()]);
  sincronizarIdiomaConta();
  conta.pronta = true;
  emitir();
}

/** Na abertura do app: só carrega o Supabase se houver sessão guardada ou retorno de link de e-mail. */
export async function iniciarConta() {
  if (!contaDisponivel()) { conta.pronta = true; conta.passe = { estado: 'indisponivel' }; emitir(); return; }
  const doEmail = /access_token=|error_description=|type=recovery/.test(location.hash);
  if (!temSessaoGuardada() && !doEmail) { apagarCopias(); conta.pronta = true; emitir(); return; }
  try {
    const c = await cliente();
    const { data } = await c.auth.getSession();
    await aplicarSessao(data.session);
  } catch (e) { console.warn('[conta]', e); conta.pronta = true; emitir(); }
}
// Ao voltar para o app: o aparelho ainda vale? (desconectado em outro celular → sai aqui também)
export async function conferirConta() {
  if (!sb || !conta.usuario) return;
  await registrarAparelho();
  await Promise.all([carregarPasse(), carregarProdutos()]);
  emitir();
}

// ───────────── erros do Supabase → texto (chave em espanhol, o t() traduz) ─────────────
export function textoErro(e) {
  const c = e?.code || e?.error_code || '';
  const m = String(e?.message || '');
  if (c === 'invalid_credentials' || /invalid login credentials/i.test(m)) return 'E-mail o contraseña incorrectos.';
  if (c === 'email_not_confirmed') return 'Tu e-mail todavía no está confirmado. Abrí el enlace que te mandamos.';
  if (/rate_limit|over_request|over_email/.test(c) || e?.status === 429) return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.';
  if (c === 'same_password' || /should be different/i.test(m)) return 'La contraseña nueva tiene que ser distinta de la actual.';
  if (c === 'weak_password' || /password should|weak/i.test(m)) return 'La contraseña es muy débil. Usá 8 caracteres o más, con letras y números.';
  if (c === 'email_address_invalid' || c === 'validation_failed' || /invalid format|unable to validate email/i.test(m)) return 'Ese e-mail no parece válido. Revisalo.';
  if (c === 'email_exists' || /already (been )?registered/i.test(m)) return 'Ese e-mail ya está en uso en otra cuenta.';
  if (c === 'otp_expired' || /expired|invalid.*(token|otp)|link is invalid/i.test(m)) return 'El enlace venció o ya se usó. Pedí uno nuevo.';
  if (c === 'session_not_found' || c === 'refresh_token_not_found' || /session/i.test(c)) return 'Tu sesión terminó. Entrá de nuevo.';
  if (c === 'user_banned') return 'Esta cuenta está bloqueada. Escribinos desde la central de ayuda.';
  if (c === 'signup_disabled' || c === 'user_not_found') return 'No encontramos una cuenta con ese e-mail. La cuenta se crea con la compra del pase.';
  if (c === 'reauthentication_needed') return 'Por seguridad, entrá de nuevo antes de cambiar la contraseña.';
  if (c === 'sem_configuracao') return 'La cuenta todavía no está disponible en esta versión.';
  if (e?.name === 'AuthRetryableFetchError' || e?.name === 'TypeError' || /fetch|network|Failed to fetch|Load failed/i.test(m)) return 'Sin conexión. Revisá tu internet y probá de nuevo.';
  return 'Algo salió mal. Probá de nuevo en unos minutos.';
}

// ───────────── entrar e sair ─────────────
let senhaDoLogin = null; // só na memória: para recusar "nova senha = provisória" sem perguntar ao servidor
export async function entrar(email, senha, lembrarEu) {
  definirLembrar(lembrarEu);
  try {
    const c = await cliente();
    const { data, error } = await c.auth.signInWithPassword({ email: emailDeLogin(email), password: senha });
    if (error) return { erro: textoErro(error), codigo: error.code };
    if (provisoriaVencida(data.user)) { await c.auth.signOut({ scope: 'local' }).catch(() => {}); limparEstado(); emitir(); return { erro: 'Tu contraseña provisoria venció. Pedí una nueva y te la mandamos por e-mail.', codigo: 'provisoria_vencida' }; }
    senhaDoLogin = senha;
    conta.mensagem = null;
    try { sessionStorage.setItem('sce-acabou-de-entrar', '1'); } catch { /* */ } // tutorial na 1ª abertura depois do login
    await aplicarSessao(data.session);
    return { ok: true };
  } catch (e) { return { erro: textoErro(e) }; }
}

export async function sair({ motivo = null, todos = false } = {}) {
  conta.mensagem = motivo;
  try {
    const c = await cliente();
    if (todos) { const { error } = await c.rpc('sair_de_todos'); if (error) await c.auth.signOut({ scope: 'global' }).catch(() => {}); }
    await c.auth.signOut({ scope: 'local' }).catch(() => {});
  } catch { /* sem rede: a sessão local some mesmo assim */ }
  armazem.removeItem(CHAVE_SESSAO);
  apagarCopias();
  senhaDoLogin = null;
  window.dispatchEvent(new CustomEvent('sce-saiu'));
  limparEstado(); conta.pronta = true; emitir();
}

// ───────────── aparelhos (até 2) ─────────────
const semFuncao = (error) => /PGRST202|PGRST205|42883|42P01|404/.test(`${error?.code} ${error?.message} ${error?.status}`);
export async function registrarAparelho() {
  if (!sb || !conta.usuario) return;
  const { data, error } = await sb.rpc('registrar_aparelho', { p_aparelho: idAparelho(), p_nome: nomeAparelho() });
  if (error) { conta.aparelho = { estado: semFuncao(error) ? 'indisponivel' : 'ok' }; return; } // erro de rede não derruba ninguém
  if (data?.ok) conta.aparelho = { estado: 'ok' };
  else if (data?.motivo === 'limite') conta.aparelho = { estado: 'limite', lista: data.aparelhos || [] };
  else if (data?.motivo === 'revogado') await sair({ motivo: 'revogado' });
}
export async function listarAparelhos() {
  const c = await cliente();
  const { data, error } = await c.from('aparelhos').select('id,aparelho,nome,criado_em,visto_em').order('criado_em');
  if (error) return semFuncao(error) ? [] : Promise.reject(error);
  return data.map((a) => ({ ...a, atual: a.aparelho === idAparelho() }));
}
export async function desconectarAparelho(id) {
  const c = await cliente();
  const { data, error } = await c.rpc('desconectar_aparelho', { p_id: id });
  if (error) return { erro: textoErro(error) };
  if (conta.aparelho.estado === 'limite') {
    await registrarAparelho();
    if (conta.aparelho.estado === 'ok') await carregarProdutos(); // lugar liberado: as guias voltam a sair do servidor
  }
  emitir();
  return { ok: !!data };
}

// ───────────── passe ─────────────
export function resumirPasse(lista, agora = Date.now()) {
  const de = (c) => new Date(c.acesso_de).getTime(), ate = (c) => new Date(c.acesso_ate).getTime();
  const ativo = lista.filter((c) => de(c) <= agora && agora <= ate(c)).sort((a, b) => ate(b) - ate(a))[0];
  if (ativo) return { estado: 'ativo', ...ativo, dias: Math.max(1, Math.ceil((ate(ativo) - agora) / 864e5)) };
  const futuro = lista.filter((c) => de(c) > agora).sort((a, b) => de(a) - de(b))[0];
  if (futuro) return { estado: 'futuro', ...futuro, faltam: Math.max(1, Math.ceil((de(futuro) - agora) / 864e5)) };
  if (lista.length) return { estado: 'vencido', ...lista[lista.length - 1] };
  return { estado: 'nenhum' };
}
// Passe guardado no aparelho (por conta): sem sinal, quem já entrou segue usando até o fim do passe.
function passeGuardado() {
  try {
    const g = JSON.parse(LS?.getItem(CHAVE_PASSE) || 'null');
    return g && g.uid === conta.usuario?.id && Array.isArray(g.lista) ? g.lista : null;
  } catch { return null; }
}
export async function carregarPasse() {
  if (!sb || !conta.usuario) { conta.passe = { estado: 'nenhum' }; return; }
  const { data, error } = await sb.rpc('meu_passe');
  if (error) {
    if (semFuncao(error)) { conta.passe = { estado: 'indisponivel' }; return; }
    const g = passeGuardado(); // sem rede: usa a última resposta do servidor desta conta
    if (g) conta.passe = resumirPasse(g);
    return;
  }
  conta.passe = resumirPasse(data || []);
  try { LS?.setItem(CHAVE_PASSE, JSON.stringify({ uid: conta.usuario.id, lista: data || [] })); } catch { /* */ }
}
// Guias premium liberados (migration 007). Sem a função no banco: lista vazia (a loja mostra tudo bloqueado).
export async function carregarProdutos() {
  if (!sb || !conta.usuario) { conta.produtos = null; return; }
  const { data, error } = await sb.rpc('meus_produtos');
  if (error) { if (semFuncao(error)) conta.produtos = []; return; }
  conta.produtos = Array.isArray(data) ? data : [];
}
export const temProduto = (id) => ehAdmin() || !!conta.produtos?.includes(id);
// Trava do app: login + passe ativo, ou papel admin. Sem a migration 005 (passe indisponível) ninguém além do admin passa.
export const temAcesso = () => !!conta.usuario && (ehAdmin() || conta.passe.estado === 'ativo');

// ───────────── senha e e-mail ─────────────
export async function tokenAtual() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token || null;
}
// Confere uma senha sem mexer na sessão do app: pede um token, e a sessão criada é encerrada na hora.
export async function conferirSenha(email, senha) {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: SB_PUB, 'content-type': 'application/json' }, body: JSON.stringify({ email, password: senha }) });
  if (r.status === 429) throw Object.assign(new Error('rate'), { status: 429 });
  if (!r.ok) return false;
  const j = await r.json().catch(() => ({}));
  if (j.access_token) await fetch(`${SB_URL}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: SB_PUB, authorization: `Bearer ${j.access_token}` } }).catch(() => {});
  return true;
}
/** Nova senha (troca obrigatória, redefinição pelo e-mail ou troca em "Mi cuenta"). Zera trocar_senha no servidor. */
export async function definirSenha(nova) {
  try {
    if (senhaDoLogin && nova === senhaDoLogin && conta.trocarSenha) return { erro: 'La contraseña nueva tiene que ser distinta de la provisoria.' };
    const c = await cliente();
    const { error } = await c.auth.updateUser({ password: nova });
    if (error) {
      const igual = error.code === 'same_password' || /should be different/i.test(error.message || '');
      return { erro: igual && conta.trocarSenha ? 'La contraseña nueva tiene que ser distinta de la provisoria.' : textoErro(error) };
    }
    const tk = await tokenAtual();
    const r = await fetch('/api/senha-definida', { method: 'POST', headers: { authorization: `Bearer ${tk}` } }).catch(() => null);
    if (!r?.ok && conta.trocarSenha) return { erro: 'Guardamos tu contraseña, pero no pudimos terminar. Probá de nuevo.' };
    const { data } = await c.auth.refreshSession();
    senhaDoLogin = null; conta.recuperando = false;
    conta.usuario = data.session?.user || conta.usuario;
    conta.trocarSenha = !!conta.usuario?.app_metadata?.trocar_senha;
    emitir();
    return { ok: true };
  } catch (e) { return { erro: textoErro(e) }; }
}
export async function trocarSenha(atual, nova) {
  try {
    if (atual === nova) return { erro: 'La contraseña nueva tiene que ser distinta de la actual.' };
    if (!(await conferirSenha(conta.usuario.email, atual))) return { erro: 'La contraseña actual no es correcta.', campo: 'atual' };
    return definirSenha(nova);
  } catch (e) { return { erro: textoErro(e) }; }
}
export async function trocarEmail(novo) {
  try {
    const c = await cliente();
    const { error } = await c.auth.updateUser({ email: novo.trim().toLowerCase() }, { emailRedirectTo: `${location.origin}/verificar` });
    return error ? { erro: textoErro(error) } : { ok: true };
  } catch (e) { return { erro: textoErro(e) }; }
}
export async function pedirNovaSenha(email) {
  try {
    const c = await cliente();
    const { error } = await c.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/nueva-clave` });
    return error ? { erro: textoErro(error) } : { ok: true };
  } catch (e) { return { erro: textoErro(e) }; }
}
// Link dos e-mails do Supabase: /verificar?token_hash=…&type=recovery|email_change|signup|magiclink
export async function verificarLink(tokenHash, tipo) {
  try {
    const c = await cliente();
    const { data, error } = await c.auth.verifyOtp({ token_hash: tokenHash, type: tipo });
    if (error) return { erro: textoErro(error) };
    if (data.session) await aplicarSessao(data.session, { recuperacao: tipo === 'recovery' });
    return { ok: true, pendente: !!data.user?.new_email };
  } catch (e) { return { erro: textoErro(e) }; }
}
export async function excluirConta(senha) {
  try {
    if (!(await conferirSenha(conta.usuario.email, senha))) return { erro: 'La contraseña no es correcta.', campo: 'senha' };
    const tk = await tokenAtual();
    const r = await fetch('/api/conta', { method: 'DELETE', headers: { authorization: `Bearer ${tk}`, 'content-type': 'application/json' }, body: JSON.stringify({ confirmar: true }) });
    if (!r.ok) return { erro: 'No pudimos eliminar la cuenta. Probá de nuevo o escribinos.' };
    await sair({ motivo: 'excluida' });
    return { ok: true };
  } catch (e) { return { erro: textoErro(e) }; }
}
// Idioma dos e-mails do Supabase ({{ .Data.idioma }}) acompanha o idioma do app.
export function sincronizarIdiomaConta() {
  if (!sb || !conta.usuario || conta.usuario.user_metadata?.idioma === prefs.idioma) return;
  sb.auth.updateUser({ data: { idioma: prefs.idioma } }).catch(() => {});
}
