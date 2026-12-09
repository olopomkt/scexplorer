// Sino do cabeçalho (início no celular e no computador) e o painel flutuante dos avisos ancorado nele.
// O painel mostra os 5 avisos mais recentes (vigentes primeiro) com o MESMO cartão da tela Avisos, e "Ver más" → /avisos.
// Fecha com toque fora, Esc, o X, ao sair com o Tab e ao navegar; o foco vai para o painel ao abrir e volta ao sino.
// Abrir o painel marca os avisos como vistos (o badge de não lidos zera): src/dados/avisos-locais.js.
import { t, haTempo, hora } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, esc } from '../ui.js';
import { avisosRecentes, naoLidos, marcarVistos } from '../dados/avisos-locais.js';

// "Ver más" é "See more" no dicionário geral; aqui o pedido é "See all" (leva à lista completa)
export const rotuloVerMais = () => (prefs.idioma === 'en' ? 'See all' : t('Ver más'));

// Hora do cartão: vigente = quando o dado foi lido ("hace 20 min"); alerta que ainda vai começar = "desde las 15:00";
// já passou = há quanto tempo saiu da lista.
function quando(a) {
  if (a.passado) return t('Terminó {q}', { q: haTempo(a.ate) });
  if (a.inicio && Date.parse(a.inicio) > Date.now()) return t('Empieza a las {h}', { h: hora(a.inicio) });
  return a.desde ? haTempo(a.desde) : '';
}

// Cartão de aviso (painel e tela Avisos). resumo = só título e hora (painel).
export function cartaoAviso(a, { resumo = false } = {}) {
  const cls = `av-c${a.lido ? '' : ' nl'}${a.passado ? ' passado' : ''}${a.grave ? ' grave' : ''}${resumo ? ' resumo' : ''}`;
  const corpo = `<span class="av-q">${ic(a.icone || 'alerta')}</span><span class="av-t"><b>${esc(a.titulo)}</b>${resumo || !a.texto ? '' : `<small>${esc(a.texto)}</small>`}<time>${esc(quando(a))}</time></span>${a.lido ? '' : `<span class="av-nl"><span class="sr">${t('Sin leer')}</span></span>`}${a.rota ? ic('seta', 'av-seta') : ''}`;
  return a.rota ? `<a href="${a.rota}" data-link class="${cls}" style="--cor:${a.cor}">${corpo}</a>` : `<div class="${cls}" style="--cor:${a.cor}">${corpo}</div>`;
}

// Botão do sino com o número de não lidos. `cls` = classes do botão em cada cabeçalho.
export function sinoAvisos(estado, cls) {
  const n = naoLidos(estado);
  return `<button type="button" class="${cls} sino-b" data-sino aria-haspopup="dialog" aria-expanded="false" aria-controls="painel-avisos" aria-label="${n ? t('Avisos: {n} sin leer', { n }) : t('Avisos')}">${ic('sino')}${n ? `<span class="sino-n" aria-hidden="true">${n > 9 ? '9+' : n}</span>` : ''}</button>`;
}

let app = null, estadoDe = () => null, aberto = false, rotaAberta = null;
const painel = () => document.getElementById('painel-avisos');
const sino = () => app?.querySelector('[data-sino]');

function conteudo(estado) {
  const l = avisosRecentes(estado, 5);
  return `<div class="pav-cab"><h2 id="pav-tit">${t('Avisos')}</h2><button type="button" class="pav-x" data-pav-fechar aria-label="${t('Cerrar')}">${ic('x')}</button></div>
    ${l.length ? `<div class="pav-l">${l.map((a) => cartaoAviso(a, { resumo: true })).join('')}</div>` : `<p class="pav-vazio">${ic('check')}<span>${t('Sin avisos por ahora')}</span></p>`}
    <a href="/avisos" data-link class="pav-mais">${rotuloVerMais()}${ic('seta')}</a>`;
}
function posicionar(p, s) {
  const r = s.getBoundingClientRect();
  p.style.setProperty('--pav-top', `${Math.round(r.bottom + 8)}px`);
  p.style.setProperty('--pav-dir', `${Math.max(8, Math.round(innerWidth - r.right))}px`);
}
function montar(s) {
  painel()?.remove();
  const estado = estadoDe();
  const p = document.createElement('div');
  p.id = 'painel-avisos'; p.className = 'pav vidro'; p.tabIndex = -1;
  p.setAttribute('role', 'dialog'); p.setAttribute('aria-labelledby', 'pav-tit');
  p.innerHTML = conteudo(estado); // desenha com o estado lido/não lido de antes de abrir…
  marcarVistos(estado); // …e só então marca como visto
  posicionar(p, s);
  app.appendChild(p);
  s.setAttribute('aria-expanded', 'true');
  s.setAttribute('aria-label', t('Avisos'));
  s.querySelector('.sino-n')?.remove();
  app.querySelectorAll('.menu .cont-avisos').forEach((x) => x.remove()); // número da barra lateral também zera
  return p;
}
function abrir(s) {
  aberto = true; rotaAberta = location.pathname;
  montar(s).focus({ preventScroll: true });
}
export function fecharPainelAvisos({ foco = true } = {}) {
  if (!aberto) return;
  aberto = false;
  painel()?.remove();
  const s = sino();
  s?.setAttribute('aria-expanded', 'false');
  if (foco) s?.focus({ preventScroll: true });
}
// Depois de cada desenho do app (main.js render): trocou de tela → fecha; mesma tela (dado novo) → redesenha aberto.
export function painelAposRender() {
  if (!aberto) return;
  const s = sino();
  if (location.pathname !== rotaAberta || !s) { aberto = false; painel()?.remove(); return; }
  const semFoco = !document.activeElement || document.activeElement === document.body;
  const p = montar(s);
  if (semFoco) p.focus({ preventScroll: true });
}

// Liga os eventos uma vez (main.js). `estado` = função que devolve o estado atual.
export function ligarPainelAvisos(raiz, estado) {
  app = raiz; estadoDe = estado;
  app.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sino]');
    if (s) { if (aberto) fecharPainelAvisos(); else abrir(s); return; }
    if (e.target.closest('[data-pav-fechar]')) fecharPainelAvisos();
    else if (aberto && e.target.closest('#painel-avisos a')) fecharPainelAvisos({ foco: false }); // o link segue (main.js ir())
  });
  // toque fora fecha (captura: antes de o toque virar clique em outra coisa)
  document.addEventListener('pointerdown', (e) => {
    if (!aberto || painel()?.contains(e.target) || e.target.closest?.('[data-sino]')) return;
    fecharPainelAvisos();
  }, true);
  document.addEventListener('keydown', (e) => { if (aberto && e.key === 'Escape') { e.preventDefault(); fecharPainelAvisos(); } });
  // Tab para fora do painel (sem ser para o sino) fecha sem roubar o foco
  document.addEventListener('focusin', (e) => {
    if (aberto && !painel()?.contains(e.target) && !e.target.closest?.('[data-sino]')) fecharPainelAvisos({ foco: false });
  });
  addEventListener('resize', () => { if (aberto && painel() && sino()) posicionar(painel(), sino()); });
}
