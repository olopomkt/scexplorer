// Instalação do app (PWA). Android/Chrome e computador: o evento beforeinstallprompt fica guardado e o botão
// "Instalar" abre o pedido nativo. iPhone/iPad: não existe esse evento; o app mostra o passo a passo do Safari.
// O convite some quando o app está instalado, quando a pessoa instala (appinstalled) ou por 14 dias se dispensar.
import { estaInstalado } from './plataforma.js';

const CHAVE_DISPENSA = 'sce-instalar-dispensado', CHAVE_INSTALOU = 'sce-instalado';
export const DIAS_DISPENSA = 14;
let evento = null;
const emitir = () => window.dispatchEvent(new CustomEvent('sce-instalar'));

// O Chrome só manda o evento com o app NÃO instalado: se ele chegou, a marca antiga de "instalou" (app removido
// depois) deixa de valer e o botão volta.
export function guardarEvento(e) { e.preventDefault(); evento = e; try { localStorage.removeItem(CHAVE_INSTALOU); } catch { /* */ } emitir(); }
export const temPedidoNativo = () => !!evento;
/** 'accepted' | 'dismissed' | 'sem-evento' */
export async function instalarNativo() {
  if (!evento) return 'sem-evento';
  const e = evento; evento = null;
  await e.prompt();
  const r = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  if (r.outcome === 'accepted') marcarInstalado();
  emitir();
  return r.outcome;
}
function marcarInstalado() { try { localStorage.setItem(CHAVE_INSTALOU, String(Date.now())); } catch { /* */ } }
export function jaInstalou() { try { return !!localStorage.getItem(CHAVE_INSTALOU); } catch { return false; } }
export function dispensado() {
  try { const t = +localStorage.getItem(CHAVE_DISPENSA); return !!t && Date.now() - t < DIAS_DISPENSA * 864e5; } catch { return false; }
}
export function dispensar() { try { localStorage.setItem(CHAVE_DISPENSA, String(Date.now())); } catch { /* */ } emitir(); }
export function desfazerDispensa() { try { localStorage.removeItem(CHAVE_DISPENSA); } catch { /* */ } emitir(); }
// Convite: só no navegador, sem dispensa recente. No painel do perfil o cartão aparece mesmo dispensado
// (é lá que a pessoa vai procurar), mas some se o app já está instalado.
export const deveConvidar = () => !estaInstalado() && !dispensado() && !jaInstalou();
export const mostrarNoPerfil = () => !estaInstalado();
// Botão "Instalar aplicación" da 1ª tela depois do login: some aberto pelo ícone (standalone) ou depois do
// appinstalled/aceite neste navegador. Não respeita a dispensa do convite: é o atalho fixo para instalar.
export const mostrarBotao = () => !estaInstalado() && (!jaInstalou() || !!evento);

addEventListener('beforeinstallprompt', guardarEvento);
addEventListener('appinstalled', () => { evento = null; marcarInstalado(); emitir(); });
// abrir/fechar o app instalado muda o display-mode
try { matchMedia('(display-mode: standalone)').addEventListener('change', emitir); } catch { /* */ }
