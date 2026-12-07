// Cartão "Instalá la app" (painel do perfil) e convite discreto (início). Só aparece com o app ABERTO NO
// NAVEGADOR. Android/Chrome e computador com o pedido nativo guardado → botão "Instalar". iPhone → passo a passo
// visual do Safari (Compartir → Agregar a inicio). Sem pedido nativo → instrução do menu do navegador.
// Também a pré-tela dos avisos no celular (explica antes de pedir a permissão; iPhone fora do app → instalar antes).
import { t } from '../i18n.js';
import { ic } from '../ui.js';
import { plataforma, navegador, versaoIOS, estaInstalado } from '../dados/plataforma.js';
import { temPedidoNativo, instalarNativo, dispensar, deveConvidar, mostrarNoPerfil } from '../dados/instalar.js';

const COMPARTIR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const MAIS_QUADRADO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
const MENU_V = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/></svg>';
const ICONE_APP = '<img src="/icones/icone-192.png" alt="" width="44" height="44" class="in-app">';

function passosIOS() {
  return `<ol class="in-passos">
    <li><span class="in-n">1</span><span>${t('Tocá')} <span class="in-chip">${COMPARTIR}${t('Compartir')}</span> ${t('en la barra de Safari')}</span></li>
    <li><span class="in-n">2</span><span>${t('Elegí')} <span class="in-chip">${MAIS_QUADRADO}${t('Agregar a inicio')}</span></span></li>
    <li><span class="in-n">3</span><span>${t('Abrí SC Explorer desde el ícono de la pantalla de inicio')}</span></li>
  </ol>`;
}
function passosAndroid() {
  return `<ol class="in-passos">
    <li><span class="in-n">1</span><span>${t('Tocá el menú')} <span class="in-chip">${MENU_V}</span> ${t('del navegador')}</span></li>
    <li><span class="in-n">2</span><span>${t('Elegí')} <span class="in-chip">${ic('baixar')}${t('Instalar app')}</span> ${t('o "Agregar a la pantalla de inicio"')}</span></li>
  </ol>`;
}
function passosDesktop() {
  const nav = navegador();
  return `<p class="in-txt">${nav === 'Safari' ? t('En Safari: menú Archivo → "Agregar al Dock".') : nav === 'Firefox' ? t('Firefox no instala apps web. Abrí este enlace en Chrome o Edge para instalarla.') : t('En Chrome o Edge: tocá el ícono de instalar en la barra de direcciones, o el menú → "Instalar SC Explorer".')}</p>`;
}

/** Cartão completo (Perfil). Vazio se o app já está instalado. */
export function cartaoInstalar() {
  if (!mostrarNoPerfil()) return '';
  const pl = plataforma(), nativo = temPedidoNativo();
  const corpo = nativo
    ? `<button type="button" class="btn-pri" data-in-instalar>${ic('baixar')}${t('Instalar')}</button>`
    : pl === 'ios' ? passosIOS() : pl === 'android' ? passosAndroid() : passosDesktop();
  return `<section class="in-card vidro" id="instalar" aria-labelledby="in-tit">
    <div class="in-cab">${ICONE_APP}<div><h3 id="in-tit">${t('Instalá SC Explorer')}</h3><p>${t(pl === 'desktop' ? 'Abrí la app en una ventana propia, sin pestañas.' : 'Abre en un toque desde la pantalla de inicio, a pantalla completa y más rápido, incluso con poca señal.')}</p></div></div>
    ${pl === 'ios' && !nativo ? `<p class="in-sub">${t('En iPhone, la instalación se hace desde Safari en 3 pasos:')}</p>` : ''}
    ${corpo}
    ${pl === 'ios' ? `<p class="in-nota">${ic('sino')}${t('En iPhone, los avisos en el celular solo funcionan con la app instalada.')}</p>` : ''}
  </section>`;
}

/** Convite discreto do início: uma linha, some se dispensado (14 dias) ou instalado. */
export function conviteInstalar() {
  if (!deveConvidar()) return '';
  return `<div class="in-convite vidro" role="note">${ICONE_APP}<span><b>${t('Instalá la app')}</b><small>${t('Abre en un toque, a pantalla completa.')}</small></span>
    ${temPedidoNativo() ? `<button type="button" class="btn-sec mini" data-in-instalar>${t('Instalar')}</button>` : `<a href="/perfil#instalar" data-link class="btn-sec mini">${t('Cómo')}</a>`}
    <button type="button" class="in-x" data-in-dispensar aria-label="${t('Ahora no')}">${ic('x')}</button></div>`;
}

// Liga os botões (chamado pelo main uma vez: delegação no #app)
export function ligarInstalar(app, redesenhar) {
  app.addEventListener('click', async (e) => {
    if (e.target.closest('[data-in-instalar]')) { const r = await instalarNativo(); if (r !== 'sem-evento') redesenhar(); return; }
    if (e.target.closest('[data-in-dispensar]')) { const el = e.target.closest('.in-convite'); el?.classList.add('saindo'); setTimeout(() => dispensar(), 220); }
  });
}

// ───────────── pré-tela dos avisos no celular ─────────────
// Devolve 'pedir' (pode chamar Notification.requestPermission) | 'cancelar'.
export function preTelaAvisos() {
  const ios = plataforma() === 'ios', fora = ios && !estaInstalado();
  const v = versaoIOS(), velho = ios && v && v < 16.04;
  const bloqueado = 'Notification' in window && Notification.permission === 'denied';
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'pa-folha';
    d.setAttribute('aria-labelledby', 'pa-tit');
    const beneficios = [['chuva', 'Lluvia que llega en las próximas horas'], ['carro', 'Accidentes y rutas cerradas en los tramos'], ['sol', 'UV extremo para cuidarte del sol'], ['ondas', 'Mar agitado en las playas']];
    const corpo = velho ? `<p>${t('Tu iPhone necesita iOS 16.4 o superior para recibir avisos. Actualizalo en Ajustes → General.')}</p>`
      : fora ? `<p>${t('En iPhone, los avisos llegan solo con la app instalada. Instalala primero y activalos desde ahí:')}</p>${passosIOS()}`
        : bloqueado ? `<p>${t('Bloqueaste los avisos para este sitio. Para activarlos:')}</p><p class="pa-como">${t(plataforma() === 'android' ? 'Tocá el candado junto a la dirección → Permisos → Notificaciones → Permitir.' : 'Abrí los ajustes del sitio (el candado junto a la dirección) y permití las notificaciones.')}</p>`
          : `<ul class="pa-lista">${beneficios.map(([i, x]) => `<li>${ic(i)}<span>${t(x)}</span></li>`).join('')}</ul><p class="pa-nota">${t('Pocos avisos y solo cuando importa. Nunca de 22h a 7h. Los desactivás cuando quieras.')}</p>`;
    const pode = !velho && !fora && !bloqueado;
    d.innerHTML = `<div class="pa-c"><span class="pa-sino">${ic('sino')}</span><h2 id="pa-tit">${t('Avisos en el celular')}</h2>${corpo}
      <div class="pa-acoes">${pode ? `<button type="button" class="btn-pri" data-pa="pedir">${t('Activar avisos')}</button>` : ''}<button type="button" class="btn-ter" data-pa="cancelar">${t(pode ? 'Ahora no' : 'Entendido')}</button></div></div>`;
    document.body.appendChild(d);
    const fechar = (r) => { d.close(); d.remove(); resolve(r); };
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-pa]'); if (b) fechar(b.dataset.pa); else if (e.target === d) fechar('cancelar'); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); fechar('cancelar'); });
    d.showModal();
    d.querySelector('[data-pa]')?.focus();
  });
}
