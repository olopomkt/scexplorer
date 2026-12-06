// "Hablá en portugués": o celular fala a frase em pt-BR (voz do aparelho, sem internet nem IA).
// Montador de pedido (item + quantidade + detalhe → frase com concordância), frases por situação,
// "mostrar grande" para enseñar a quien atiende y velocidad lenta.
import { t } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, esc, cab, chips, link } from '../ui.js';
import { SITUACOES, FRASES_SIT, ITENS, EXTRAS, montarFrase, linhaPedido } from '../conteudo/frases.js';

// Atalho grande do guia de voz (painel e guia): a pessoa toca e o celular fala em português.
export const ctaHablar = () => link('/hablar', `<span class="q">${ic('fala')}</span><div><b>${t('Hablá en portugués')}</b><small>${t('Tocá la frase y el celular la dice por vos: pedidos, playa, taxi, farmacia.')}</small></div>${ic('seta', 'seta')}`, 'hablar-cta');

// idioma da tradução: a pessoa troca na própria tela (español ou English); sem escolha, segue o idioma do app
const lingua = (ui = {}) => ui.trd || (prefs.idioma === 'en' ? 'en' : 'es');
const trocaIdioma = (L) => `<div class="hb-idioma" role="group" aria-label="${t('Traducir desde')}"><span>${t('Traducir desde')}</span>
  <button type="button" class="${L === 'es' ? 'on' : ''}" data-hb-trd="es" aria-pressed="${L === 'es'}">Español → Português</button>
  <button type="button" class="${L === 'en' ? 'on' : ''}" data-hb-trd="en" aria-pressed="${L === 'en'}">English → Português</button></div>`;
const podeFalar = () => 'speechSynthesis' in window;

export function falar(texto, lento = false) {
  if (!podeFalar()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto.replace(/\s*\((hombre|mujer)\)/g, '').replace(/…/g, ''));
  u.lang = 'pt-BR'; u.rate = lento ? 0.62 : 0.92;
  const vozes = speechSynthesis.getVoices();
  const voz = vozes.find((v) => v.lang?.toLowerCase() === 'pt-br') || vozes.find((v) => v.lang?.toLowerCase().startsWith('pt'));
  if (voz) u.voice = voz;
  speechSynthesis.speak(u);
}

// botões de uma frase: ouvir, ouvir devagar, mostrar grande
const botoes = (pt, tr, grande = false) => `<div class="hb-bts${grande ? ' grande' : ''}">
  ${podeFalar() ? `<button type="button" class="hb-b pri" data-falar="${esc(pt)}">${ic('som')}<span>${t('Escuchar')}</span></button>
  <button type="button" class="hb-b" data-falar="${esc(pt)}" data-lento>${ic('lento')}<span>${t('Lento')}</span></button>` : ''}
  <button type="button" class="hb-b" data-mostrar="${esc(pt)}" data-tr="${esc(tr)}">${ic('expandir')}<span>${t('Mostrar')}</span></button></div>`;

function montador(ui) {
  const L = lingua(ui);
  const it = ITENS.find((x) => x.id === ui.item) || null; // nada escolhido até a pessoa tocar num produto
  const n = ui.n || 1, extras = ui.extras || [];
  const pedido = ui.pedido || [];
  const frase = montarFrase([...pedido, ...(it ? [{ item: it.id, n, extras }] : [])]); // sempre o pedido inteiro: o que já somou + o que está escolhendo
  const exOk = it ? EXTRAS.filter((e) => e.so(it)) : [];
  return `<section class="hb-ped">
    <div class="hb-ped-cab">${ic('talher')}<div><h2>${t('Armá tu pedido')}</h2><small>${t('Elegí qué querés y cuántos: armamos la frase en portugués.')}</small></div></div>
    <div class="hb-passo"><b>1</b>${t('¿Qué querés?')}</div>
    <div class="hb-itens">${ITENS.map((x) => `<button type="button" class="hb-it${x.id === it?.id ? ' on' : ''}" data-hb-item="${x.id}" aria-pressed="${x.id === it?.id}"><span>${esc(x[L][0])}</span><small>${esc(x.pt[0])}</small></button>`).join('')}</div>
    <div class="hb-linha">
      <div><div class="hb-passo"><b>2</b>${t('¿Cuántos?')}</div>
        <div class="hb-qtd"><button type="button" data-hb-n="-1" aria-label="${t('Menos')}" ${n <= 1 ? 'disabled' : ''}>−</button><output>${n}</output><button type="button" data-hb-n="1" aria-label="${t('Más')}" ${n >= 6 ? 'disabled' : ''}>+</button></div></div>
      ${exOk.length ? `<div><div class="hb-passo"><b>3</b>${t('¿Algún detalle?')}</div>
        <div class="hb-ex">${exOk.map((e) => `<button type="button" class="${extras.includes(e.id) ? 'on' : ''}" data-hb-extra="${e.id}" aria-pressed="${extras.includes(e.id)}">${esc(typeof e[L] === 'string' ? e[L] : e[L].m[0])}</button>`).join('')}</div></div>` : ''}
    </div>
    ${it ? `<button type="button" class="btn-sec hb-add" data-hb-add>${ic('mais')}${t('Sumar otro producto al pedido')}</button>` : ''}
    ${pedido.length ? `<ul class="hb-lista" aria-label="${t('Ya en el pedido')}">${pedido.map((p, i) => { const f = linhaPedido(p); return f ? `<li><span>${esc(f[L])}<small lang="pt-BR">${esc(f.pt)}</small></span><button type="button" data-hb-del="${i}" aria-label="${t('Quitar')}">${ic('x')}</button></li>` : ''; }).join('')}</ul>` : ''}
    ${frase ? `<div class="hb-frase"><span class="hb-rot">${t('En portugués')}</span><p class="pt" lang="pt-BR">${esc(frase.pt)}</p><p class="tr">${esc(frase[L])}</p>${botoes(frase.pt, frase[L], true)}
      ${pedido.length ? `<button type="button" class="btn-ter" data-hb-limpar>${t('Empezar otro pedido')}</button>` : ''}</div>` : `<p class="hb-vazio">${ic('seta')}${t('Tocá un producto para armar la frase.')}</p>`}
  </section>`;
}

export const hablar = {
  render(ctx) {
    const L = lingua(ctx.ui);
    const sit = ctx.ui.sit || 'basico';
    const lista = FRASES_SIT.filter((f) => f.sit === sit);
    return `${cab(t('Hablá en portugués'))}
      ${trocaIdioma(L)}
      <p class="nota-m">${ic('som')}${podeFalar() ? t('Tocá "Escuchar" y el celular dice la frase en portugués. Con "Mostrar" la ves en grande para enseñarla.') : t('Tu navegador no tiene voz: tocá "Mostrar" y enseñá la frase en grande.')}</p>
      ${montador(ctx.ui)}
      <h2 class="sec-t">${ic('fala')}${t('Frases por situación')}</h2>
      ${chips('sit', SITUACOES.map(([k, r]) => [k, t(r)]), sit)}
      ${sit === 'ouvir' ? `<p class="nota-m">${ic('info')}${t('Respuestas comunes que te van a decir, con lo que significan.')}</p>` : ''}
      <div class="hb-frases">${lista.map((f) => `<div class="hb-f vidro"><p class="pt" lang="pt-BR">${esc(f.pt)}</p><p class="tr">${esc(f[L])}</p>${botoes(f.pt, f[L])}</div>`).join('')}</div>
      <div class="hb-grande" hidden role="dialog" aria-modal="true" aria-label="${t('Frase en grande')}"><div class="hb-g-in"><p class="pt" lang="pt-BR"></p><p class="tr"></p>
        <div class="hb-bts grande">${podeFalar() ? `<button type="button" class="hb-b pri" data-g-falar>${ic('som')}<span>${t('Escuchar')}</span></button>` : ''}<button type="button" class="hb-b" data-g-fechar>${ic('x')}<span>${t('Cerrar')}</span></button></div></div></div>
      <p class="rodape-m">${t('La voz es la del propio celular: funciona sin internet si tu teléfono tiene la voz en portugués instalada.')}</p>`;
  },
  depois(raiz, ctx) {
    const ui = ctx.ui;
    const redesenhar = (el) => el.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
    const grande = raiz.querySelector('.hb-grande');
    raiz.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b || !raiz.contains(b)) return;
      const d = b.dataset;
      if (d.falar) { falar(d.falar, d.lento !== undefined); return; }
      if (d.mostrar) {
        grande.querySelector('.pt').textContent = d.mostrar; grande.querySelector('.tr').textContent = d.tr || '';
        grande.dataset.pt = d.mostrar; grande.hidden = false; grande.querySelector('[data-g-fechar]')?.focus(); return;
      }
      if (d.gFalar !== undefined) { falar(grande.dataset.pt || ''); return; }
      if (d.gFechar !== undefined) { grande.hidden = true; return; }
      if (d.hbTrd) ui.trd = d.hbTrd;
      else if (d.hbItem) { ui.item = d.hbItem; ui.extras = (ui.extras || []).filter((x) => EXTRAS.find((e) => e.id === x)?.so(ITENS.find((i) => i.id === d.hbItem))); }
      else if (d.hbN) ui.n = Math.min(6, Math.max(1, (ui.n || 1) + +d.hbN));
      else if (d.hbExtra) { const l = ui.extras || []; ui.extras = l.includes(d.hbExtra) ? l.filter((x) => x !== d.hbExtra) : [...l, d.hbExtra]; }
      else if (d.hbAdd !== undefined) {
        // o que está montado entra na lista e o montador volta ao começo para o próximo produto
        if (!ui.item) return;
        ui.pedido = [...(ui.pedido || []), { item: ui.item, n: ui.n || 1, extras: ui.extras || [] }];
        ui.item = null; ui.n = 1; ui.extras = [];
      } else if (d.hbDel) ui.pedido = (ui.pedido || []).filter((_, i) => i !== +d.hbDel);
      else if (d.hbLimpar !== undefined) { ui.pedido = []; ui.item = null; ui.n = 1; ui.extras = []; }
      else return;
      redesenhar(b);
    });
    grande?.addEventListener('click', (ev) => { if (ev.target === grande) grande.hidden = true; });
  },
};
