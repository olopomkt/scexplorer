// Mapa da Ilha: as telas pedem um lugar de mapa com mapaVivo(cfg); depois do render, montarMapa() traz o
// motor (MapLibre, WebGL, vetorial) sob demanda e pluga a instância única nesse lugar.
// Enquanto o motor não chega, aparece a imagem estática do mapa (e ela fica, se o aparelho não tiver WebGL).
import { t } from './i18n.js';
import { ic } from './ui.js';
import { REGIOES } from './conteudo/lugares.js';
import { tx } from './i18n.js';

let seq = 0;
const pedidos = new Map();
let motor = null;
const carregarMotor = () => motor || (motor = import('./mapa/motor.js'));

// cfg: {
//   modo: 'ocupacao' | 'praias' | 'transito' | 'praia' | 'mini'
//   vista: 'ilha' | 'norte' | 'leste' | 'sul' | 'centro' | 'transito' | 'praia:<id>'
//   camada: 'praias' | 'transito'   (só no mapa de ocupação)
//   praias: [ids] filtro (lista de praias por região / favoritas)
//   interativo, regioes (barra Ilha/Norte/…), hora (linha do tempo), cooperativo (rolar a página com 1 dedo)
//   extra: HTML por cima (legenda, selo "Estimación")
// }
export function mapaVivo(cfg) {
  const id = `m${++seq}`;
  pedidos.clear();
  pedidos.set(id, cfg);
  const regioes = cfg.regioes ? `<div class="mapa-reg vidro" role="group" aria-label="${t('Zona del mapa')}">${[['ilha', t('Isla')], ...Object.entries(REGIOES).map(([k, v]) => [k, k === 'centro' ? t('Bahías') : tx(v)])].map(([k, r]) => `<button type="button" data-mapa-vista="${k}" aria-pressed="false">${r}</button>`).join('')}</div>` : '';
  const zoom = cfg.interativo && cfg.modo !== 'praia' ? `<div class="mapa-ctl">
      <button type="button" class="vidro" data-mapa-zoom="+" aria-label="${t('Acercar')}">${ic('zoom-mais')}</button>
      <button type="button" class="vidro" data-mapa-zoom="-" aria-label="${t('Alejar')}">${ic('zoom-menos')}</button>
      <button type="button" class="vidro" data-mapa-eu aria-label="${t('Mi ubicación')}">${ic('alvo')}</button></div>` : '';
  const hora = cfg.hora ? `<div class="mapa-hora vidro">
      <div class="mh-topo">${ic('relogio')}<output>${t('Ahora')}</output><button type="button" class="mh-agora" data-mapa-agora hidden>${t('Volver a ahora')}</button></div>
      <input type="range" min="7" max="20" step="1" value="12" aria-label="${t('Hora del día')}">
      <div class="mh-eixo"><span>7h</span><span>10h</span><span>13h</span><span>16h</span><span>20h</span></div></div>` : '';
  return `<div class="mapa-vivo m-${cfg.modo}" data-mapa="${id}">
    <img class="poster so-e" src="/img/mapa-base-escuro.webp" alt="" decoding="async">
    <img class="poster so-c" src="/img/mapa-base-claro.webp" alt="" decoding="async">
    <div class="mapa-slot" role="region" aria-label="${t('Mapa de la Isla de Santa Catarina')}"></div>
    ${regioes}${zoom}${hora}${cfg.extra || ''}
  </div>`;
}

export function montarMapa(raiz, ctx) {
  const el = raiz.querySelector('[data-mapa]');
  if (!el) return;
  const cfg = pedidos.get(el.dataset.mapa);
  if (!cfg) return;
  const ir = () => carregarMotor().then((m) => m.montar(el, cfg, ctx)).catch((e) => {
    el.classList.add('sem-gl');
    // sem sinal e sem o motor guardado: o pôster fica, com o aviso (antes caía no pôster calado)
    if (!navigator.onLine && !el.querySelector('.mapa-off')) el.insertAdjacentHTML('beforeend', `<p class="mapa-off" role="status">${t('Mapa no disponible sin conexión')}</p>`);
    if (import.meta.env.DEV) console.warn('[mapa]', e);
  });
  if (cfg.modo !== 'mini' || motor) { ir(); return; }
  // card do painel: só baixa o motor quando o card aparece e o navegador está livre
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(ir, { timeout: 1500 });
  }, { rootMargin: '200px' });
  io.observe(el);
}

// Legenda com as três cores de verdade (o calor de cada praia usa a cor do SEU nível)
export const legendaOcup = () => `<div class="legenda-mapa vidro"><span><i class="baixa"></i>${t('Baja')}</span><span><i class="media"></i>${t('Media')}</span><span><i class="alta"></i>${t('Alta')}</span></div>`;