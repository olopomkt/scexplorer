// "Hablá en portugués": o celular fala a frase em pt-BR (voz do aparelho, sem internet nem IA).
// Lista suspensa de temas no topo (lembrada no aparelho): cada tema mostra as suas frases e, nos temas de
// pedir e comprar, um montador próprio (item + quantidade + detalhes → frase com concordância) e combos
// prontos que preenchem o pedido de uma vez. "Mostrar" abre a frase grande para enseñar a quien atiende.
import { t } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, esc, cab, link } from '../ui.js';
import { TEMAS, GRUPOS_TEMA, TEMA_PADRAO, temaValido, conteudoDoTema, COMBOS, ITENS, extrasDoItem, concordancia, medida, rotQtd, montarFrase, linhaPedido } from '../conteudo/frases.js';

// Atalho grande do guia de voz (painel e guia): a pessoa toca e o celular fala em português.
export const ctaHablar = () => link('/hablar', `<span class="q">${ic('fala')}</span><div><b>${t('Hablá en portugués')}</b><small>${t('Tocá la frase y el celular la dice por vos: pedidos, playa, taxi, farmacia.')}</small></div>${ic('seta', 'seta')}`, 'hablar-cta');

// idioma da tradução: a pessoa troca na própria tela (español ou English); sem escolha, segue o idioma do app
// a escolha de idioma da tradução também fica guardada no aparelho, como o tema (QA 16/12/2026)
const CHAVE_TRD = 'sce-hablar-trd';
const lerTrd = () => { try { const v = localStorage.getItem(CHAVE_TRD); return v === 'es' || v === 'en' ? v : null; } catch { return null; } };
const lingua = (ui = {}) => ui.trd || lerTrd() || (prefs.idioma === 'en' ? 'en' : 'es');
const trocaIdioma = (L) => `<div class="hb-idioma" role="group" aria-label="${t('Traducir desde')}"><span>${t('Traducir desde')}</span>
  <button type="button" class="${L === 'es' ? 'on' : ''}" data-hb-trd="es" aria-pressed="${L === 'es'}">Español → Português</button>
  <button type="button" class="${L === 'en' ? 'on' : ''}" data-hb-trd="en" aria-pressed="${L === 'en'}">English → Português</button></div>`;
const podeFalar = () => 'speechSynthesis' in window;

// tema escolhido fica guardado no aparelho (localStorage pode falhar: modo privado)
const CHAVE_TEMA = 'sce-hablar-tema';
const lerTema = () => { try { return JSON.parse(localStorage.getItem(CHAVE_TEMA)); } catch { return null; } };
const gravarTema = (v) => { try { localStorage.setItem(CHAVE_TEMA, JSON.stringify(v)); } catch { /* modo privado */ } };
// ?tema= na URL (atalho de outra tela) > o que a pessoa escolheu antes > praia
function temaAtual(ctx) {
  if (!ctx.ui.tema) ctx.ui.tema = temaValido(ctx.query?.get('tema') || lerTema() || TEMA_PADRAO);
  return ctx.ui.tema;
}
// cada tema guarda o seu pedido em montagem (trocar de tema e voltar não apaga)
const estado = (ui, tema) => ((ui.ped ||= {})[tema] ||= { item: null, n: 1, extras: [], pedido: [], combo: null });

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

// Lista suspensa de temas, com rótulo visível, ícone do tema e o que ele traz
function seletorTema(cont) {
  const { tema, frases, montador: m } = cont;
  const info = m ? t('{n} frases y armador de pedido', { n: frases.length }) : t('{n} frases', { n: frases.length });
  return `<div class="hb-tema">
    <label class="hb-tema-rot" for="hb-tema">${ic('bussola')}<span>${t('Elegí el tema')}</span></label>
    <div class="hb-tema-caixa"><span class="hb-tema-ic">${ic(tema.ic)}</span>
      <span class="r-sel"><select id="hb-tema" data-hb-tema aria-describedby="hb-tema-info">${GRUPOS_TEMA.map(([g, r]) => `<optgroup label="${esc(t(r))}">${TEMAS.filter((x) => x.grupo === g).map((x) => `<option value="${x.id}"${x.id === tema.id ? ' selected' : ''}>${esc(t(x.rot))}</option>`).join('')}</optgroup>`).join('')}</select>${ic('seta')}</span></div>
    <small class="hb-tema-info" id="hb-tema-info">${esc(info)}</small></div>`;
}

const nomeItem = (x, L) => (x.med ? x.massa[L] : x[L][0]);
const ptItem = (x) => (x.med ? x.massa.pt : x.pt[0]);
// rótulo do detalhe no idioma da pessoa, já no gênero do produto
function nomeExtra(e, it, L) {
  const v = e[L];
  const { g, pl } = concordancia(it, 1, L === 'es' ? 'es' : 'pt'); // "pelados" para camarones (plural em es)
  const s = typeof v === 'string' ? v : (v[g] || v.m)[pl ? 1 : 0];
  return e.tipo === 'com' ? `+ ${s}` : s;
}

function montador(cont, st, L) {
  const { tema, montador: m, itens, combos } = cont;
  const it = itens.find((x) => x.id === st.item) || null; // nada escolhido até a pessoa tocar num produto
  const med = medida(it);
  const n = Math.min(med.max, Math.max(1, st.n || med.padrao));
  const extras = st.extras || [];
  const frase = montarFrase([...st.pedido, ...(it ? [{ item: it.id, n, extras }] : [])], tema.id); // o pedido inteiro: o que já somou + o que está escolhendo
  const exOk = extrasDoItem(it);
  const temGrupo = exOk.some((e) => e.grupo && exOk.filter((x) => x.grupo === e.grupo).length > 1);
  return `<section class="hb-ped" aria-labelledby="hb-ped-t">
    <div class="hb-ped-cab">${ic(tema.ic)}<div><h2 id="hb-ped-t">${t('Armá tu pedido')} · ${esc(t(tema.rot))}</h2><small>${t(m.sub)}</small></div></div>
    ${combos.length ? `<div class="hb-combos"><div class="hb-passo">${ic('check')}${t('Combos listos')}</div>
      <p class="hb-combos-nota">${t('Tocá un combo y el pedido se arma solo. Después podés sumar o quitar.')}</p>
      <div class="hb-combo-l">${combos.map((c) => `<button type="button" class="hb-combo${st.combo === c.id ? ' on' : ''}" data-hb-combo="${c.id}" aria-pressed="${st.combo === c.id}"><b>${esc(c.nome[L])}</b><small lang="pt-BR">${esc(c.nome.pt)}</small></button>`).join('')}</div></div>` : ''}
    <div class="hb-passo"><b>1</b>${t('¿Qué querés?')}</div>
    <div class="hb-itens">${itens.map((x) => `<button type="button" class="hb-it${x.id === it?.id ? ' on' : ''}" data-hb-item="${x.id}" aria-pressed="${x.id === it?.id}"><span>${esc(nomeItem(x, L))}</span><small lang="pt-BR">${esc(ptItem(x))}</small>${x.dica ? `<em>${esc(x.dica[L])}</em>` : ''}</button>`).join('')}</div>
    <div class="hb-linha">
      <div><div class="hb-passo"><b>2</b>${it?.med ? t('¿Cuánto?') : t('¿Cuántos?')}</div>
        <div class="hb-qtd"><button type="button" data-hb-n="-1" aria-label="${t('Menos')}" ${n <= 1 ? 'disabled' : ''}>−</button><output class="${it?.med ? 'med' : ''}" aria-live="polite">${esc(rotQtd(it, n, L))}</output><button type="button" data-hb-n="1" aria-label="${t('Más')}" ${n >= med.max ? 'disabled' : ''}>+</button></div></div>
      ${exOk.length ? `<div><div class="hb-passo"><b>3</b>${t('¿Algún detalle?')}</div>
        <div class="hb-ex">${exOk.map((e) => `<button type="button" class="${extras.includes(e.id) ? 'on' : ''}" data-hb-extra="${e.id}" aria-pressed="${extras.includes(e.id)}">${esc(nomeExtra(e, it, L))}</button>`).join('')}</div>
        ${temGrupo ? `<p class="hb-ex-nota">${t('Uno por grupo: tamaño, gusto o punto se reemplazan.')}</p>` : ''}</div>` : ''}
    </div>
    ${it ? `<button type="button" class="btn-sec hb-add" data-hb-add>${ic('mais')}${t('Sumar otro producto al pedido')}</button>` : ''}
    ${st.pedido.length ? `<ul class="hb-lista" aria-label="${t('Ya en el pedido')}">${st.pedido.map((p, i) => { const f = linhaPedido(p); return f ? `<li><span>${esc(f[L])}<small lang="pt-BR">${esc(f.pt)}</small></span><button type="button" data-hb-del="${i}" aria-label="${t('Quitar')}">${ic('x')}</button></li>` : ''; }).join('')}</ul>` : ''}
    ${frase ? `<div class="hb-frase"><span class="hb-rot">${t('En portugués')}</span><p class="pt" lang="pt-BR">${esc(frase.pt)}</p><p class="tr">${esc(frase[L])}</p>${botoes(frase.pt, frase[L], true)}
      ${st.pedido.length ? `<button type="button" class="btn-ter" data-hb-limpar>${t('Empezar otro pedido')}</button>` : ''}</div>` : `<p class="hb-vazio">${ic('seta')}${t('Tocá un producto o un combo para armar la frase.')}</p>`}
  </section>`;
}

export const hablar = {
  render(ctx) {
    const L = lingua(ctx.ui);
    const cont = conteudoDoTema(temaAtual(ctx));
    const st = estado(ctx.ui, cont.tema.id);
    return `${cab(t('Hablá en portugués'))}
      ${seletorTema(cont)}
      ${trocaIdioma(L)}
      <p class="nota-m">${ic('som')}${podeFalar() ? t('Tocá "Escuchar" y el celular dice la frase en portugués. Con "Mostrar" la ves en grande para enseñarla.') : t('Tu navegador no tiene voz: tocá "Mostrar" y enseñá la frase en grande.')}</p>
      ${cont.montador ? montador(cont, st, L) : ''}
      <h2 class="sec-t">${ic(cont.tema.ic)}${esc(t(cont.tema.rot))}</h2>
      ${cont.tema.id === 'ouvir' ? `<p class="nota-m">${ic('info')}${t('Respuestas comunes que te van a decir, con lo que significan.')}</p>` : ''}
      <div class="hb-frases">${cont.frases.map((f) => `<div class="hb-f vidro"><p class="pt" lang="pt-BR">${esc(f.pt)}</p><p class="tr">${esc(f[L])}</p>${botoes(f.pt, f[L])}</div>`).join('')}</div>
      <div class="hb-grande" hidden role="dialog" aria-modal="true" aria-label="${t('Frase en grande')}"><div class="hb-g-in"><p class="pt" lang="pt-BR"></p><p class="tr"></p>
        <div class="hb-bts grande">${podeFalar() ? `<button type="button" class="hb-b pri" data-g-falar>${ic('som')}<span>${t('Escuchar')}</span></button>` : ''}<button type="button" class="hb-b" data-g-fechar>${ic('x')}<span>${t('Cerrar')}</span></button></div></div></div>
      <p class="rodape-m">${t('La voz es la del propio celular: funciona sin internet si tu teléfono tiene la voz en portugués instalada.')}</p>`;
  },
  depois(raiz, ctx) {
    const ui = ctx.ui;
    const redesenhar = (el) => el.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
    const grande = raiz.querySelector('.hb-grande');
    // troca de tema pela lista suspensa: guarda a escolha e redesenha (o montador de cada tema fica como estava)
    raiz.querySelector('[data-hb-tema]')?.addEventListener('change', (ev) => {
      ui.tema = temaValido(ev.target.value); gravarTema(ui.tema);
      if (podeFalar()) speechSynthesis.cancel();
      redesenhar(ev.target);
    });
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
      const st = estado(ui, temaAtual(ctx));
      if (d.hbTrd) { ui.trd = d.hbTrd; try { localStorage.setItem(CHAVE_TRD, d.hbTrd); } catch { /* modo privado */ } }
      else if (d.hbCombo) {
        // combo pronto: o pedido inteiro é trocado pelo do combo; o montador volta ao começo
        const c = COMBOS.find((x) => x.id === d.hbCombo); if (!c) return;
        st.pedido = c.pedido.map((p) => ({ ...p, extras: [...p.extras] })); st.combo = c.id;
        st.item = null; st.n = 1; st.extras = [];
      } else if (d.hbItem) {
        const novo = ITENS.find((i) => i.id === d.hbItem), antes = ITENS.find((i) => i.id === st.item);
        if (!novo) return;
        if ((novo.med || 'un') !== (antes?.med || 'un')) st.n = medida(novo).padrao; // medida nova começa no valor típico
        st.item = novo.id; st.combo = null;
        st.extras = (st.extras || []).filter((x) => extrasDoItem(novo).some((e) => e.id === x)); // só os detalhes que servem para o novo
      } else if (d.hbN) {
        const it = ITENS.find((i) => i.id === st.item);
        st.n = Math.min(medida(it).max, Math.max(1, (st.n || 1) + +d.hbN));
      } else if (d.hbExtra) {
        const it = ITENS.find((i) => i.id === st.item);
        const e = extrasDoItem(it).find((x) => x.id === d.hbExtra); if (!e) return;
        const l = st.extras || [];
        if (l.includes(e.id)) st.extras = l.filter((x) => x !== e.id);
        else st.extras = [...l.filter((x) => !e.grupo || extrasDoItem(it).find((y) => y.id === x)?.grupo !== e.grupo), e.id]; // um por grupo
      } else if (d.hbAdd !== undefined) {
        // o que está montado entra na lista e o montador volta ao começo para o próximo produto
        if (!st.item) return;
        const it = ITENS.find((i) => i.id === st.item);
        st.pedido = [...st.pedido, { item: st.item, n: Math.min(medida(it).max, st.n || medida(it).padrao), extras: st.extras || [] }];
        st.item = null; st.n = 1; st.extras = []; st.combo = null;
      } else if (d.hbDel) { st.pedido = st.pedido.filter((_, i) => i !== +d.hbDel); st.combo = null; }
      else if (d.hbLimpar !== undefined) { st.pedido = []; st.item = null; st.n = 1; st.extras = []; st.combo = null; }
      else return;
      redesenhar(b);
    });
    grande?.addEventListener('click', (ev) => { if (ev.target === grande) grande.hidden = true; });
  },
};
