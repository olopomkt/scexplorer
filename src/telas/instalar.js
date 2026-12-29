// Cartão "Instalá la app" (painel do perfil) e botão "Instalar aplicación" (início, boas-vindas e tutorial). Só aparece com o app ABERTO NO
// NAVEGADOR. Android/Chrome e computador com o pedido nativo guardado → botão "Instalar". iPhone → passo a passo
// visual do Safari (Compartir → Agregar a inicio). Sem pedido nativo → instrução do menu do navegador.
// Também a pré-tela dos avisos no celular (explica antes de pedir a permissão; iPhone fora do app → instalar antes).
import { t } from '../i18n.js';
import { ic } from '../ui.js';
import { plataforma, navegador, versaoIOS, estaInstalado } from '../dados/plataforma.js';
import { temPedidoNativo, instalarNativo, mostrarNoPerfil, mostrarBotao } from '../dados/instalar.js';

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

/** Botão "Instalar aplicación" da 1ª tela depois do login (início, boas-vindas e tutorial). Vazio se instalado. */
export function botaoInstalar(classe = '') {
  if (!mostrarBotao()) return '';
  return `<button type="button" class="in-botao${classe ? ` ${classe}` : ''}" data-in-botao>${ic('baixar')}<span>${t('Instalar aplicación')}</span></button>`;
}

/** Folha com o passo a passo quando não há pedido nativo: iPhone (Compartir → Agregar a inicio), Android sem o
 * evento (menu do navegador) e computador (ícone da barra; Firefox/Safari com a instrução própria). */
export function folhaInstalar() {
  document.querySelector('dialog.in-folha')?.remove();
  const pl = plataforma();
  const d = document.createElement('dialog');
  d.className = 'pa-folha in-folha';
  d.setAttribute('aria-labelledby', 'inf-tit');
  const corpo = pl === 'ios' ? `<p class="in-sub">${t('En iPhone, la instalación se hace desde Safari en 3 pasos:')}</p>${passosIOS()}`
    : pl === 'android' ? passosAndroid() : passosDesktop();
  d.innerHTML = `<div class="pa-c"><div class="in-cab">${ICONE_APP}<div><h2 id="inf-tit">${t('Instalar aplicación')}</h2><p>${t(pl === 'desktop' ? 'Abrí la app en una ventana propia, sin pestañas.' : 'Abre en un toque desde la pantalla de inicio, a pantalla completa y más rápido, incluso con poca señal.')}</p></div></div>
    ${corpo}<div class="pa-acoes"><button type="button" class="btn-pri" data-inf-ok>${t('Entendido')}</button></div></div>`;
  document.body.appendChild(d);
  const fechar = () => { d.close(); d.remove(); };
  d.addEventListener('click', (e) => { if (e.target.closest('[data-inf-ok]') || e.target === d) fechar(); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  d.showModal();
  d.querySelector('[data-inf-ok]')?.focus();
  return d;
}

// Toque no botão: pedido nativo guardado (Android/Chrome/Edge) → prompt(); sem ele → folha com o passo a passo.
export async function acaoInstalar() {
  if (!temPedidoNativo()) { folhaInstalar(); return 'folha'; }
  const r = await instalarNativo();
  if (r === 'accepted') document.querySelectorAll('[data-in-botao]').forEach((b) => b.remove()); // o tutorial fica fora do redesenho
  return r;
}

// Liga os botões (chamado pelo main uma vez). O botão novo vive também no tutorial (fora do #app): delegação no document.
export function ligarInstalar(app, redesenhar) {
  app.addEventListener('click', async (e) => {
    if (e.target.closest('[data-in-instalar]')) { const r = await instalarNativo(); if (r !== 'sem-evento') redesenhar(); }
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-in-botao]')) acaoInstalar(); });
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
    const beneficios = [['carro', 'Filas y accidentes, con el desvío'], ['guarda', 'Playas casi llenas y adónde ir'], ['calendario', 'Plan del día: mañana, vuelta y noche'], ['chuva', 'Lluvia, tormentas, UV y mar agitado']];
    const corpo = velho ? `<p>${t('Tu iPhone necesita iOS 16.4 o superior para recibir avisos. Actualizalo en Ajustes → General.')}</p>`
      : fora ? `<p>${t('En iPhone, los avisos llegan solo con la app instalada. Instalala primero y activalos desde ahí:')}</p>${passosIOS()}`
        : bloqueado ? `<p>${t('Bloqueaste los avisos para este sitio. Para activarlos:')}</p><p class="pa-como">${t(plataforma() === 'android' ? 'Tocá el candado junto a la dirección → Permisos → Notificaciones → Permitir.' : 'Abrí los ajustes del sitio (el candado junto a la dirección) y permití las notificaciones.')}</p>`
          : `<ul class="pa-lista">${beneficios.map(([i, x]) => `<li>${ic(i)}<span>${t(x)}</span></li>`).join('')}</ul><p class="pa-nota">${t('De 3 a 6 avisos por día, cada uno con la salida lista. De 22h a 7h, solo alertas oficiales graves. Los desactivás cuando quieras.')}</p>`;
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
