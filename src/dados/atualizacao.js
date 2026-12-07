// Service worker com atualização em vista: quando sai versão nova, o SW novo espera (não troca sozinho no meio do
// uso) e o app mostra "Hay una versión nueva · Actualizar". Tocar = o SW novo assume e a página recarrega.
// Confere atualização ao voltar para o app (no máximo a cada 30 min) e a cada 1 h com o app aberto.
import { t } from '../i18n.js';

let reg = null, ultimaConferencia = 0, recarregando = false, pediu = false; // recarrega só quando a pessoa tocou em Atualizar

function avisar() {
  if (document.getElementById('sce-atualizar')) return;
  const el = document.createElement('div');
  el.id = 'sce-atualizar';
  el.className = 'atu';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="atu-i" aria-hidden="true"><svg class="ic"><use href="#i-atualizar"/></svg></span><p><b>${t('Hay una versión nueva')}</b><small>${t('Tocá para actualizar. Tarda un segundo.')}</small></p><button type="button" class="atu-b">${t('Actualizar')}</button><button type="button" class="atu-x" aria-label="${t('Cerrar')}"><svg class="ic"><use href="#i-x"/></svg></button>`;
  el.querySelector('.atu-b').addEventListener('click', () => {
    el.querySelector('.atu-b').disabled = true;
    pediu = true;
    if (reg?.waiting) reg.waiting.postMessage({ tipo: 'atualizar' });
    else location.reload();
  });
  el.querySelector('.atu-x').addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
}

function vigiar(r) {
  if (r.waiting && navigator.serviceWorker.controller) avisar();
  r.addEventListener('updatefound', () => {
    const novo = r.installing;
    novo?.addEventListener('statechange', () => { if (novo.state === 'installed' && navigator.serviceWorker.controller) avisar(); });
  });
}
function conferir(forcar = false) {
  if (!reg || (!forcar && Date.now() - ultimaConferencia < 30 * 6e4)) return;
  ultimaConferencia = Date.now();
  reg.update().catch(() => {});
}

export function registrarSW() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recarregando || !pediu) return; recarregando = true; location.reload(); });
  navigator.serviceWorker.register('/sw.js').then((r) => { reg = r; ultimaConferencia = Date.now(); vigiar(r); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') conferir(); });
  setInterval(() => conferir(true), 60 * 6e4);
}
