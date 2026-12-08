// Tutorial guiado (7 passos) na 1ª abertura depois do login e em "Ver tutorial" (/?tutorial=1).
// Diálogo acessível: role="dialog" + aria-modal, foco preso dentro, Esc fecha, o foco volta para onde estava.
// "Saltar" fecha agora (volta no próximo login); "No mostrar de nuevo" ou chegar ao fim não mostra mais neste aparelho.
import { t } from '../i18n.js';
import { ic, esc } from '../ui.js';
import { INSTAGRAM } from '../conteudo/suporte.js';
import { botaoInstalar } from './instalar.js';

const VISTO = 'sce-tutorial';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };
const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const ssDel = (k) => { try { sessionStorage.removeItem(k); } catch { /* */ } };

const PASSOS = [
  { i: 'alvo', titulo: '¿Adónde voy ahora?', txt: 'Tocá y la app cruza clima, mar, tránsito y gente para recomendarte la mejor playa para este momento.', rota: '/ahora' },
  { i: 'carro', titulo: 'Tránsito y colectivos', txt: 'Rutas y caminos a las playas con el tiempo de ahora. En la pestaña Colectivos: qué línea tomar y cómo pagar.', rota: '/transito' },
  { i: 'guarda', titulo: 'Playas', txt: 'Cuánta gente hay, cómo está el mar y qué te conviene en cada playa. Contá cómo está y ayudás a otros.', rota: '/playas' },
  { i: 'sol', titulo: 'Clima y mar', txt: 'Lluvia por hora, UV, viento, olas y mareas, en el horario de Florianópolis.', rota: '/clima' },
  { i: 'fala', titulo: 'Hablá en portugués', txt: 'Frases listas para el restaurante, la playa y una emergencia, con el audio en portugués.', rota: '/hablar' },
  { i: 'sino', titulo: 'Avisos', txt: 'Alertas oficiales y avisos de lluvia, UV y tránsito. Activalos en el celular para recibirlos aunque la app esté cerrada.', rota: '/avisos' },
  { i: 'celular', titulo: 'Instalala en tu celular', txt: 'Agregala a la pantalla de inicio: abre como una app y funciona incluso sin señal.', rota: '/perfil#instalar', ig: true },
];

/** Deve abrir sozinho? Só na 1ª abertura depois de um login, e se a pessoa não pediu para não mostrar mais. */
export function tutorialPendente() {
  return ssGet('sce-acabou-de-entrar') === '1' && lsGet(VISTO) !== 'ok';
}

let aberto = null;
export function abrirTutorial({ inicio = 0 } = {}) {
  ssDel('sce-acabou-de-entrar');
  if (aberto) return;
  const antes = document.activeElement;
  const raiz = document.createElement('div');
  raiz.className = 'tut-fundo';
  raiz.innerHTML = `<div class="tut vidro" role="dialog" aria-modal="true" aria-labelledby="tut-t" aria-describedby="tut-x"><div data-tut></div></div>`;
  document.body.appendChild(raiz);
  document.body.classList.add('tut-aberto');
  let passo = inicio;

  const fechar = () => {
    if (raiz.querySelector('#tut-nunca')?.checked) lsSet(VISTO, 'ok');
    document.removeEventListener('keydown', teclas, true);
    raiz.remove(); document.body.classList.remove('tut-aberto'); aberto = null;
    if (antes && document.contains(antes)) antes.focus?.({ preventScroll: true });
  };
  const desenhar = () => {
    const p = PASSOS[passo], ultimo = passo === PASSOS.length - 1;
    const nunca = raiz.querySelector('#tut-nunca')?.checked || false;
    raiz.querySelector('[data-tut]').innerHTML = `
      <div class="tut-topo"><span class="tut-n" aria-live="polite">${t('Paso {n} de {t}', { n: passo + 1, t: PASSOS.length })}</span>${botaoInstalar('tut-in')}
        <button type="button" class="tut-x" data-tut-fechar aria-label="${t('Cerrar el tutorial')}">${ic('x')}</button></div>
      <span class="tut-ic" aria-hidden="true">${ic(p.i)}</span>
      <h2 id="tut-t" tabindex="-1">${t(p.titulo)}</h2>
      <p id="tut-x">${t(p.txt)}</p>
      ${p.ig ? `<a class="tut-ig" href="${INSTAGRAM}" target="_blank" rel="noopener">${ic('camera')}<span>${t('Seguinos en Instagram')} <b>@app.sc.explorer</b></span>${ic('externo')}</a>` : ''}
      <a class="tut-ver" href="${esc(p.rota)}" data-tut-ir>${t('Ver ahora')}${ic('seta')}</a>
      <div class="tut-pontos" aria-hidden="true">${PASSOS.map((_, i) => `<i class="${i === passo ? 'on' : ''}"></i>`).join('')}</div>
      <label class="tut-nunca"><input type="checkbox" id="tut-nunca"${nunca ? ' checked' : ''}> <span>${t('No mostrar de nuevo')}</span></label>
      <div class="tut-acoes">
        ${passo > 0 ? `<button type="button" class="btn-ter" data-tut-voltar>${ic('voltar')}${t('Atrás')}</button>` : `<button type="button" class="btn-ter" data-tut-fechar>${t('Saltar')}</button>`}
        <button type="button" class="btn-pri" data-tut-${ultimo ? 'fim' : 'prox'}>${t(ultimo ? 'Empezar' : 'Siguiente')}${ultimo ? '' : ic('seta')}</button>
      </div>`;
    raiz.querySelector('#tut-t').focus({ preventScroll: true });
  };
  const focaveis = () => [...raiz.querySelectorAll('a[href], button, input')].filter((x) => !x.disabled);
  function teclas(e) {
    if (document.querySelector('dialog[open]')) return; // folha de instalar aberta por cima: ela cuida do Esc e do Tab
    if (e.key === 'Escape') { e.preventDefault(); fechar(); return; }
    if (e.key !== 'Tab') return;
    const l = focaveis(); if (!l.length) return;
    const [a, z] = [l[0], l[l.length - 1]];
    if (e.shiftKey && (document.activeElement === a || !raiz.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  raiz.addEventListener('click', (e) => {
    if (e.target === raiz) { fechar(); return; }
    const b = e.target.closest('button, a[data-tut-ir]'); if (!b) return;
    if (b.matches('[data-tut-fechar]')) fechar();
    else if (b.matches('[data-tut-voltar]')) { passo = Math.max(0, passo - 1); desenhar(); }
    else if (b.matches('[data-tut-prox]')) { passo = Math.min(PASSOS.length - 1, passo + 1); desenhar(); }
    else if (b.matches('[data-tut-fim]')) { lsSet(VISTO, 'ok'); fechar(); }
    else if (b.matches('[data-tut-ir]')) { e.preventDefault(); const r = b.getAttribute('href'); fechar(); window.dispatchEvent(new CustomEvent('sce-ir', { detail: r })); }
  });
  document.addEventListener('keydown', teclas, true);
  aberto = raiz;
  desenhar();
}
