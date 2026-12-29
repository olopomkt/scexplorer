// Avisos no celular (Web Push): pede permissão, inscreve o aparelho no service worker e manda a inscrição
// (com idioma e tipos de aviso escolhidos) para a função /api/inscrever. Com login, vai o token e a inscrição
// fica ligada à conta (user_id); sem login, nada de dado pessoal.
import { prefs } from '../prefs.js';
import { tokenAtual } from './conta.js';

const CHAVE = typeof __VAPID_PUB__ !== 'undefined' ? __VAPID_PUB__ : '';
const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };

export function suportaPush() {
  return !!CHAVE && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
export async function inscricaoAtual() {
  if (!suportaPush()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
// Tudo o que decide o que esta pessoa recebe. base (região da hospedagem), favs (praias) e carro deixam o aviso útil:
// fila perto dela, praia favorita enchendo. Nada disso identifica a pessoa.
const escolhas = () => ({
  idioma: prefs.idioma, avisos: prefs.avisos, cidades: prefs.avisoCidades, silencio: prefs.avisoSilencio,
  base: prefs.viagem?.base || null, favs: prefs.favs.slice(0, 12), carro: prefs.carro !== 'nao',
});
const K_ENVIADO = 'sce-push-enviado';
const guardar = (v) => { try { v ? localStorage.setItem(K_ENVIADO, v) : localStorage.removeItem(K_ENVIADO); } catch { /* modo privado */ } };
async function enviar(metodo, inscricao) {
  // A inscrição é sempre ligada à conta: /api/inscrever exige login no POST (401 sem token). O DELETE vai sem conta.
  const tk = await tokenAtual().catch(() => null);
  if (metodo === 'POST' && !tk) throw new Error('sem sessão');
  const r = await fetch('/api/inscrever', {
    method: metodo, headers: { 'content-type': 'application/json', ...(tk ? { authorization: `Bearer ${tk}` } : {}) },
    body: JSON.stringify({ inscricao: inscricao.toJSON(), ...escolhas() }),
  });
  if (!r.ok) throw new Error(`inscrever ${r.status}`);
  guardar(metodo === 'POST' ? JSON.stringify(escolhas()) : null);
}
// Notificação de teste só para ESTE aparelho (api/avisos-teste.mjs, 1 por minuto).
// Devolve 'ok' | 'espera' | 'sem-inscricao' | 'expirada' | 'sem-sessao' | 'erro'.
export async function enviarTeste() {
  const sub = await inscricaoAtual().catch(() => null);
  if (!sub) return 'sem-inscricao';
  const tk = await tokenAtual().catch(() => null);
  if (!tk) return 'sem-sessao';
  try {
    const r = await fetch('/api/avisos-teste', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${tk}` },
      body: JSON.stringify({ inscricao: { endpoint: sub.endpoint }, idioma: prefs.idioma }),
    });
    if (r.ok) return 'ok';
    if (r.status === 429) return 'espera';
    if (r.status === 404) { await enviar('POST', sub).catch(() => {}); return 'sem-inscricao'; } // banco perdeu: reinscreve
    if (r.status === 410) { await sub.unsubscribe().catch(() => {}); return 'expirada'; }
    return 'erro';
  } catch { return 'erro'; }
}
// devolve 'ativo' | 'negado' | 'sem-suporte' | 'erro'
export async function ativarPush() {
  if (!suportaPush()) return 'sem-suporte';
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'negado';
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(CHAVE) }));
    await enviar('POST', sub);
    return 'ativo';
  } catch (e) { console.warn('[push]', e); return 'erro'; }
}
export async function desativarPush() {
  const sub = await inscricaoAtual().catch(() => null);
  if (!sub) return;
  await enviar('DELETE', sub).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}
// Atualiza a inscrição (se existir) quando a pessoa muda idioma, tipos de aviso, hospedagem ou favoritas. O app chama a
// cada leitura do estado; sem mudança desde o último envio, não faz nada.
export async function sincronizarPush() {
  try { if (localStorage.getItem(K_ENVIADO) === JSON.stringify(escolhas())) return; } catch { /* modo privado */ }
  if (!(await tokenAtual().catch(() => null))) return; // sem sessão não há o que atualizar
  const sub = await inscricaoAtual().catch(() => null);
  if (sub) await enviar('POST', sub).catch(() => {});
}
