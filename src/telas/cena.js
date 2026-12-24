// Cena viva: sol, calor, nuvens, chuva, raios, estrelas, vento e ondas em movimento, sempre a partir do dado real do
// estado (condição, km/h do vento, altura da onda, sensação). Sem dado, o elemento não aparece. Só CSS (transform e
// opacity), sem script por quadro: parado fora da tela (ligarCenas) e sem movimento com prefers-reduced-motion.
import { t, partesSP } from '../i18n.js';
import { ic } from '../ui.js';

// Fase contínua: o app redesenha a tela a cada atualização; o atraso negativo pelo relógio impede a animação de "pular".
const fase = () => `--t0:-${(Date.now() / 1000 % 3600).toFixed(2)}s`;
// número estável 0–1 por índice (sem sorteio: a mesma cena em todo redesenho)
const r = (i, k = 1) => { const x = Math.sin(i * 12.9898 * k + 78.233) * 43758.5453; return x - Math.floor(x); };

export function eDia(estado) {
  const c = estado?.clima;
  const { h, m } = partesSP(), agora = h * 60 + m;
  const min = (x) => { const g = /(\d{1,2}):(\d{2})/.exec(x || ''); return g ? +g[1] * 60 + +g[2] : null; };
  const a = min(c?.astro?.nascer), b = min(c?.astro?.por);
  return a != null && b != null ? agora >= a - 10 && agora <= b + 10 : h >= 6 && h < 19;
}

// Uma onda do mar: caminho periódico (período 600 em 1200), desloca meia largura sem emenda.
const caminhoOnda = (amp) => { let d = `M0 40`; for (let x = 0; x < 1200; x += 150) d += `q37.5 ${-amp} 75 0t75 0`; return `${d}V90H0Z`; };
// onda_m real → altura desenhada; nº de camadas fixo. `cls` muda a cor (frente = fundo da página).
export function mar(ondaM, cls = '') {
  const o = Math.max(0.15, Math.min(3, ondaM ?? 0.5));
  const amp = 8 + o * 15;
  return `<div class="mar-v ${cls}" style="${fase()};--sobe:${(2 + o * 4).toFixed(1)}px" aria-hidden="true">${[[1, 1, 17], [2, 0.8, 12], [3, 0.6, 8]].map(([n, f, s]) => `<svg class="mo mo${n}" viewBox="0 0 1200 90" preserveAspectRatio="none" style="--d:${(s / (0.8 + o * 0.25)).toFixed(1)}s"><path d="${caminhoOnda(amp * f)}"/></svg>`).join('')}</div>`;
}

// Céu animado do herói e da capa. Fica entre a foto e o texto; não recebe toque nem é lido pelo leitor de tela.
export function ceu(estado) {
  const c = estado?.clima;
  if (!c) return '';
  const dia = eDia(estado), cond = c.cond, v = Math.min(70, c.vento_kmh ?? 8);
  const chove = ['chuva', 'chuvisco', 'tormenta'].includes(cond);
  const nNuv = { despejado: 0, parcial: 2, nublado: 4, neblina: 3, chuvisco: 3, chuva: 4, tormenta: 5 }[cond] ?? 2;
  const nGota = { chuvisco: 16, chuva: 34, tormenta: 44 }[cond] || 0;
  const partes = [];
  if (dia && !chove && cond !== 'neblina' && cond !== 'nublado') partes.push('<i class="c-sol"></i><i class="c-raios"></i>');
  if (!dia && ['despejado', 'parcial'].includes(cond)) partes.push(Array.from({ length: cond === 'parcial' ? 12 : 22 }, (_, i) => `<i class="c-est" style="left:${(r(i) * 100).toFixed(1)}%;top:${(r(i, 2) * 46).toFixed(1)}%;--k:${(r(i, 3) * 4).toFixed(2)}s;--e:${(1 + r(i, 5) * 1.6).toFixed(1)}px"></i>`).join(''), '<i class="c-cad"></i>');
  // vento forte = nuvem mais rápida (de 95 s com brisa a 28 s com ventania)
  const dur = Math.round(95 - v * 0.95);
  for (let i = 0; i < nNuv; i++) partes.push(`<i class="c-nuv${chove ? ' esc' : ''}" style="top:${(4 + r(i + 1, 2) * 30).toFixed(0)}%;--w:${(150 + r(i + 1, 3) * 150).toFixed(0)}px;--d:${Math.round(dur * (0.8 + r(i + 1) * 0.5))}s;--k:${(-(i / nNuv) * dur).toFixed(0)}s"></i>`);
  if (cond === 'neblina') partes.push('<i class="c-neb"></i>');
  if (nGota) {
    const incl = Math.min(28, v * 0.6).toFixed(0);
    partes.push(`<span class="c-chuva" style="--i:${incl}deg">${Array.from({ length: nGota }, (_, i) => `<i style="left:${(r(i, 4) * 116 - 8).toFixed(1)}%;--k:${(-r(i, 6) * 2).toFixed(2)}s;--d:${(cond === 'chuvisco' ? 1.1 + r(i, 7) * 0.5 : 0.6 + r(i, 7) * 0.35).toFixed(2)}s"></i>`).join('')}</span>`);
  }
  if (cond === 'tormenta') partes.push('<i class="c-raio"></i>');
  if (dia && !chove && v < 45) partes.push(`<svg class="c-ave" viewBox="0 0 60 20"><path d="M2 12Q9 3 15 11Q21 3 28 12"/><path d="M34 16q4-5 8-.5q4-5 9 .5"/></svg>`);
  return `<div class="ceu" style="${fase()}" data-anim aria-hidden="true">${partes.join('')}</div>`;
}

// Nível de calor pela SENSAÇÃO térmica. Faixas de cuidado do NWS (27 °C atenção, 32 °C cuidado extremo, 41 °C perigo).
export const NIVEIS_CALOR = [[20, 'Fresco', 'fresco'], [27, 'Agradable', 'ok'], [32, 'Calor', 'calor'], [41, 'Mucho calor', 'muito'], [99, 'Calor peligroso', 'perigo']];
export const nivelCalor = (s) => NIVEIS_CALOR.find(([ate]) => s < ate) || NIVEIS_CALOR.at(-1);
export function calor(estado) {
  const s = estado?.clima?.sensacao;
  if (s == null) return '';
  const [, nome, cls] = nivelCalor(s);
  const pos = Math.max(2, Math.min(98, ((s - 10) / 35) * 100)); // régua de 10° a 45°
  return `<div class="calor-v cv-${cls}" style="${fase()};--p:${pos.toFixed(0)}%" data-anim><span class="cv-t">${ic('termo')}${t('Nivel de calor')} <b>${t(nome)}</b></span><span class="cv-r" aria-hidden="true"><i></i></span></div>`;
}

// Ícone grande do tempo com partes que se mexem (os pequenos das listas continuam parados: leves e legíveis).
const NUV = 'M22 54h28a10 10 0 0 0 1.6-19.9A14 14 0 0 0 25 32.5 10.8 10.8 0 0 0 22 54Z';
const SOL = '<g class="tv-raios" stroke="#FFC24A" stroke-width="3.2" stroke-linecap="round"><path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M13.6 50.4l5-5M45.4 18.6l5-5"/></g><circle class="tv-sol" cx="32" cy="32" r="13" fill="url(#g-sol-t)"/>';
export function tempoVivo(icone) {
  const lua = '<path class="tv-lua" d="M38 10a22 22 0 1 0 16 34A18 18 0 0 1 38 10Z" style="fill:var(--lua,#F4EBD0);stroke:var(--lua-borda,none);stroke-width:2"/>';
  const nuv = (dy = 0, esc = false) => `<g transform="translate(0 ${dy})"><path class="tv-nuv" d="${NUV}" style="fill:var(${esc ? '--nuvem-esc,#C7D6E4' : '--nuvem,#fff'})"/></g>`;
  const corpo = {
    sol: SOL, lua,
    'sol-nuvem': `<g transform="translate(-3 0) scale(.8)">${SOL}</g>${nuv()}`,
    'lua-nuvem': `<g transform="translate(4 0) scale(.66)">${lua}</g>${nuv()}`,
    chuva: `${nuv(-14, true)}<g class="tv-gotas" stroke="#46C2FF" stroke-width="3" stroke-linecap="round"><path d="M26 45l-3 8"/><path d="M36 45l-3 8"/><path d="M46 45l-3 8"/></g>`,
    tormenta: `${nuv(-16, true)}<path class="tv-raio" d="M36 40l-7 11h7l-4 9 11-14h-7l4-6z" fill="#FFC24A"/>`,
  }[icone] || nuv(-6);
  return `<svg class="ico-tempo tv" viewBox="0 0 64 64" style="${fase()}" data-anim aria-hidden="true">${corpo}</svg>`;
}

// Fluxo da via: um ponto que corre pela linha; quanto pior o trânsito, mais devagar. Via fechada não tem ponto.
const FLUXO = { livre: 2.6, moderado: 6, pesado: 12, parado: 22 };
export const fluxo = (est) => (FLUXO[est] ? `<i class="fluxo" style="${fase()};--d:${FLUXO[est]}s" data-anim aria-hidden="true"></i>` : '');

// Para as animações do que está fora da tela (bateria e fluidez). Chamado depois de cada desenho da tela.
let olho = null;
export function ligarCenas(raiz) {
  olho?.disconnect();
  if (!('IntersectionObserver' in window)) return;
  olho = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('parada', !e.isIntersecting)), { rootMargin: '80px' });
  raiz.querySelectorAll('[data-anim]').forEach((x) => olho.observe(x));
}
