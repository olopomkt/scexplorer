// Loja "Guías premium": os guias extras (US$ 7 e US$ 9) e o pack com os 8 (US$ 29); no Brasil, R$ 37, R$ 47 e R$ 147
// (moeda pelo país do IP, decidida pela landing: dados/moeda.js).
// Bloqueado = cadeado, preço e "Comprar" (checkout da landing: POST com o e-mail da conta NO CORPO, nunca na URL).
// Comprado = "Abrir": o HTML vem de /api/produto, que confere a compra NO SERVIDOR (public.meus_produtos) e lê o
// arquivo de um bucket privado. Aqui ele abre num iframe sem scripts, dentro do app (funciona no app instalado).
import { t, tx } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, esc, link, cab } from '../ui.js';
import { CADEADO } from './form.js';
import { GUIAS, PACK, PRODUTOS, produto } from '../conteudo/produtos.js';
import { INSTAGRAM } from '../conteudo/suporte.js';
import { conta, temProduto, tokenAtual, carregarProdutos, ehAdmin, urlTermos } from '../dados/conta.js';
import { compraConcluida, dadosDeRastreio } from '../dados/pixel.js';
import { carregarMoedaLoja, precoLoja, cheioLoja, linhaPackLoja } from '../dados/moeda.js';

export const CHECKOUT_EXTRA = 'https://www.scexplorer.online/api/checkout-extra';
const nome = (p) => tx(p.nome);
// Linha do produto; a do pack cita o preço, então em R$ vem de dados/moeda.js.
const linha = (p) => (p.pack && linhaPackLoja(p, GUIAS, prefs.idioma)) || tx(p.linha);
const estadoDe = (p) => (p.pendente ? 'pendente' : (p.pack ? GUIAS.every((g) => temProduto(g.id)) : temProduto(p.id)) ? 'liberado' : 'bloqueado');

// Aceite e aviso ficam no estado da rota (ctx.ui): a tela se redesenha quando a conta ou o estado ao vivo mudam.
const caixaAviso = (ui) => {
  const tipo = ui.avisoTipo === 'info' ? 'info' : 'erro';
  return `<p class="ct-alerta ${tipo}" data-loja-aviso role="${tipo === 'erro' ? 'alert' : 'status'}"${ui.aviso ? '' : ' hidden'}>${esc(ui.aviso || '')}</p>`;
};
const caixaTermos = (ui) => `<label class="loja-termos"><input type="checkbox" data-termos${ui.termos ? ' checked' : ''}> <span>${t('Acepto los {a}Términos{b} de la compra.', { a: `<a href="${urlTermos()}" target="_blank" rel="noopener">`, b: '</a>' })}</span></label>`;
const blocoIg = () => `<a class="loja-ig vidro" href="${INSTAGRAM}" target="_blank" rel="noopener">${ic('camera')}<span><b>@app.sc.explorer</b><small>${t('Novedades, guías nuevas y Floripa en vivo en Instagram.')}</small></span>${ic('externo', 'seta')}</a>`;

function acao(p, { grande = false } = {}) {
  const e = estadoDe(p);
  if (e === 'pendente') return `<span class="pilula fut">${ic('relogio')}${t('Próximamente')}</span>`;
  if (e === 'liberado') {
    return p.pack ? link(`/guias-premium/${p.id}`, `${t('Ver las 8 guías')}${ic('seta')}`, grande ? 'btn-pri' : 'btn-sec')
      : link(`/guias-premium/${p.id}/leer`, `${t('Abrir')}${ic('seta')}`, grande ? 'btn-pri' : 'btn-sec');
  }
  // Preço na moeda do país do IP (a mesma que o /api/checkout-extra cobra): R$ no Brasil, US$ no resto.
  const cheio = p.pack ? cheioLoja(p, GUIAS, prefs.idioma) : null;
  return `<span class="loja-preco">${cheio ? `<s>${esc(cheio)}</s> ` : ''}<b>${esc(precoLoja(p, prefs.idioma).txt)}</b></span>
    <button type="button" class="${grande ? 'btn-pri' : 'btn-sec'}" data-comprar="${esc(p.id)}">${t('Comprar')}</button>`;
}

function cartao(p) {
  const e = estadoDe(p);
  return `<article class="loja-c vidro${p.pack ? ' pack' : ''} ${e}">
    <a href="/guias-premium/${esc(p.id)}" data-link class="loja-c-t">
      <span class="loja-ic" aria-hidden="true">${e === 'liberado' ? ic('check') : e === 'pendente' ? ic('relogio') : CADEADO}</span>
      <span><b>${esc(nome(p))}</b><small>${esc(linha(p))}</small></span></a>
    <div class="loja-c-a">${e === 'bloqueado' ? `<span class="sr">${t('Bloqueada')}</span>` : ''}${acao(p)}</div>
  </article>`;
}

// Compra: o checkout é da landing (www); a URL do Stripe volta pronta.
async function comprar(id, botao, aviso, termos, ui) {
  if (!conta.usuario?.email) { window.dispatchEvent(new CustomEvent('sce-ir', { detail: '/entrar?volver=/guias-premium' })); return; }
  const avisar = (txt, tipo = 'erro') => {
    ui.aviso = txt; ui.avisoTipo = tipo;
    aviso.textContent = txt; aviso.hidden = !txt; aviso.className = `ct-alerta ${tipo}`;
    aviso.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
  };
  avisar('');
  if (!termos?.checked) { avisar(t('Para comprar, aceptá los términos.')); termos?.focus(); return; }
  botao.disabled = true; botao.setAttribute('aria-busy', 'true');
  try {
    // contrato do /api/checkout-extra da landing: { produto, lang, email?, termos: true, ofertas?, rastreio? } → { url }
    // venda fechada (CHECKOUT_ABERTO≠1 na landing) = 503 { erro: 'cerrado' }
    const r = await fetch(CHECKOUT_EXTRA, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ produto: id, lang: prefs.idioma, email: conta.usuario.email, termos: true, rastreio: dadosDeRastreio() }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && /^https:\/\/checkout\.stripe\.com\//.test(j.url || '')) { location.href = j.url; return; }
    if (r.status === 503 && j.erro === 'cerrado') {
      avisar(`${t('Muy pronto')}. ${t('La venta de las guías abre en breve.')}`, 'info');
      botao.disabled = false; botao.removeAttribute('aria-busy');
      return;
    }
    throw new Error(`checkout ${r.status}`);
  } catch (e) {
    console.warn('[loja]', e?.message);
    avisar(t(navigator.onLine ? 'No pudimos abrir el pago ahora. Probá de nuevo en unos minutos.' : 'Sin conexión. Revisá tu internet y probá de nuevo.'));
  }
  botao.disabled = false; botao.removeAttribute('aria-busy');
}
function ligarCompra(main, ui) {
  const aviso = main.querySelector('[data-loja-aviso]');
  main.querySelector('[data-termos]')?.addEventListener('change', (ev) => { ui.termos = ev.target.checked; });
  main.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-comprar]');
    if (b) comprar(b.dataset.comprar, b, aviso, main.querySelector('[data-termos]'), ui);
  });
}

// Volta do pagamento (?compra=ok): o webhook pode levar alguns segundos; pergunta de novo algumas vezes.
let conferindo = false;
async function conferirCompra(id) {
  if (conferindo) return;
  conferindo = true;
  for (let i = 0; i < 6 && !(id ? temProduto(id) : false); i++) {
    await new Promise((r) => setTimeout(r, 2500));
    await carregarProdutos();
  }
  conferindo = false;
  window.dispatchEvent(new CustomEvent('sce-conta'));
}

// ───────────────────────── LISTA ─────────────────────────
export const loja = {
  semEstado: true, usaConta: true,
  render(ctx) {
    const carregando = conta.produtos === null && !ehAdmin();
    return `${cab(t('Guías premium'))}
      <div class="loja">
        <p class="loja-intro">${t('Guías para usar en el viaje, en tu idioma y sin internet. Se pagan una sola vez y quedan en tu cuenta.')}</p>
        ${caixaAviso(ctx.ui)}
        ${carregando ? `<p class="carregando" role="status">${ic('atualizar')}<span>${t('Cargando…')}</span></p>` : ''}
        ${GUIAS.some((g) => estadoDe(g) === 'bloqueado') ? caixaTermos(ctx.ui) : ''}
        ${cartao(PACK)}
        <div class="loja-lista">${GUIAS.map(cartao).join('')}</div>
        ${blocoIg()}
        <p class="nota-m">${ic('info')}${t('El pago se hace en una página segura de Stripe. La guía se abre acá y también te llega por e-mail.')}</p>
      </div>`;
  },
  depois(main, ctx) { ligarCompra(main, ctx.ui); carregarMoedaLoja(prefs.idioma); },
};

// ───────────────────────── FICHA ─────────────────────────
export const produtoTela = {
  semEstado: true, usaConta: true,
  render(ctx) {
    const p = produto(ctx.params.id);
    if (!p) return `${cab(t('Guías premium'))}<p class="vazio">${t('No encontramos esta guía.')}</p>${link('/guias-premium', t('Ver todas las guías'), 'btn-sec')}`;
    const e = estadoDe(p);
    const ok = ctx.query.get('compra') === 'ok';
    const outros = [...GUIAS.filter((g) => g.id !== p.id && !g.pendente), ...(p.pack || PACK.pendente ? [] : [PACK])];
    return `${cab(t('Guías premium'))}
      <div class="loja ficha">
        ${ok && e !== 'liberado' ? `<p class="ct-alerta info" role="status">${t('¡Gracias! Estamos confirmando tu compra. En unos segundos se abre acá.')}</p>` : ''}
        ${ok && e === 'liberado' ? `<p class="ct-alerta ok" role="status">${t('¡Listo! La guía ya es tuya.')}</p>` : ''}
        <div class="ficha-c vidro${p.pack ? ' pack' : ''}">
          <span class="loja-ic grande" aria-hidden="true">${e === 'liberado' ? ic('check') : e === 'pendente' ? ic('relogio') : CADEADO}</span>
          <h2>${esc(nome(p))}</h2>
          <p>${esc(linha(p))}</p>
          ${p.pack ? `<ul class="ficha-l">${GUIAS.map((g) => `<li>${temProduto(g.id) && !g.pendente ? link(`/guias-premium/${g.id}/leer`, `${ic('check')}${esc(nome(g))}`) : `${ic(g.pendente ? 'relogio' : 'sacola')}<span>${esc(nome(g))}</span>`}</li>`).join('')}</ul>` : ''}
          ${e === 'bloqueado' ? caixaTermos(ctx.ui) : ''}
          <div class="ficha-a">${acao(p, { grande: true })}</div>
          ${caixaAviso(ctx.ui)}
          <small>${t('Archivo HTML: se abre en el navegador, en cualquier celular o computadora, y funciona sin internet.')}</small>
        </div>
        ${outros.length ? `<h2 class="sec-t">${t('También te puede servir')}</h2><div class="loja-lista">${outros.map(cartao).join('')}</div>` : ''}
        ${blocoIg()}
      </div>`;
  },
  depois(main, ctx) {
    ligarCompra(main, ctx.ui);
    const moedaPronta = carregarMoedaLoja(prefs.idioma);
    if (ctx.query.get('compra') !== 'ok') return;
    const p = produto(ctx.params.id);
    // Purchase do pixel, eventID = sid (1x), na moeda cobrada: espera a resposta de /api/precos (em pt, pode ser R$).
    if (p) { const sid = ctx.query.get('sid'), lang = prefs.idioma; moedaPronta.then(() => { const pr = precoLoja(p, lang); compraConcluida({ sid, id: p.id, usd: pr.valor, moeda: pr.moeda }); }); }
    if (!temProduto(ctx.params.id)) conferirCompra(ctx.params.id);
  },
};

// ───────────────────────── LEITOR ─────────────────────────
const cache = new Map(); // id-lang → html (só na memória desta aba)
const MSG_ERRO = {
  401: 'Tu sesión terminó. Entrá de nuevo.', 403: 'Esta guía todavía no está en tu cuenta.', 404: 'Esta guía se está terminando. Te avisamos por e-mail cuando esté lista.',
};
export const leitor = {
  classe: 'tela-leitor', semEstado: true, formulario: true,
  render(ctx) {
    const p = produto(ctx.params.id);
    if (!p || p.pack) return `${cab(t('Guías premium'))}<p class="vazio">${t('No encontramos esta guía.')}</p>`;
    return `${cab(esc(nome(p)))}
      <div class="leitor">
        <div class="leitor-barra"><button type="button" class="btn-ter" data-baixar disabled>${ic('baixar')}${t('Descargar')}</button>${link(`/guias-premium/${p.id}`, t('Ver ficha'), 'btn-ter')}</div>
        <p class="carregando" data-leitor-msg role="status">${ic('atualizar')}<span>${t('Abriendo tu guía…')}</span></p>
        <iframe class="leitor-f" title="${esc(nome(p))}" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" hidden></iframe>
      </div>`;
  },
  async depois(main, ctx) {
    const p = produto(ctx.params.id); if (!p || p.pack) return;
    const msg = main.querySelector('[data-leitor-msg]'), fr = main.querySelector('iframe'), baixar = main.querySelector('[data-baixar]');
    const lang = prefs.idioma, chave = `${p.id}-${lang}`;
    let html = cache.get(chave);
    if (!html) {
      try {
        const tk = await tokenAtual();
        const r = await fetch(`/api/produto?id=${encodeURIComponent(p.id)}&lang=${lang}`, { headers: tk ? { authorization: `Bearer ${tk}` } : {} });
        if (!r.ok) { msg.innerHTML = `${ic('alerta')}<span>${t(MSG_ERRO[r.status] || 'No pudimos abrir la guía ahora. Probá de nuevo en unos minutos.')}</span>`; return; }
        html = await r.text();
        cache.set(chave, html);
      } catch { msg.innerHTML = `${ic('alerta')}<span>${t('Sin conexión. Revisá tu internet y probá de nuevo.')}</span>`; return; }
    }
    if (!main.isConnected) return;
    fr.srcdoc = html;
    fr.hidden = false; msg.hidden = true;
    baixar.disabled = false;
    baixar.addEventListener('click', () => {
      const u = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      // o arquivo tem os 3 idiomas (abre no idioma do app: data-inicial gravado pelo /api/produto)
      const a = Object.assign(document.createElement('a'), { href: u, download: `sc-explorer-${p.id}.html` });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    });
    // Links do guia: âncoras rolam dentro dele; a loja do app abre aqui; o resto abre fora (nova aba).
    fr.addEventListener('load', () => {
      const doc = fr.contentDocument; if (!doc) return;
      const ajustar = () => { fr.style.height = `${Math.max(600, doc.documentElement.scrollHeight)}px`; };
      ajustar(); setTimeout(ajustar, 400);
      // troca ES · PT · EN dentro do guia (só CSS, o iframe não roda scripts): a altura muda junto
      doc.addEventListener('change', (ev) => { if (ev.target?.name === 'sce-lg') { fr.style.height = '600px'; requestAnimationFrame(ajustar); } });
      doc.addEventListener('click', (ev) => {
        const a = ev.target.closest?.('a[href]'); if (!a) return;
        const href = a.getAttribute('href') || '';
        if (href.startsWith('#')) {
          ev.preventDefault();
          const alvo = doc.getElementById(decodeURIComponent(href.slice(1)));
          if (alvo) window.scrollTo({ top: fr.getBoundingClientRect().top + window.scrollY + alvo.getBoundingClientRect().top - 60, behavior: 'smooth' });
          return;
        }
        ev.preventDefault();
        let u; try { u = new URL(href, location.origin); } catch { return; }
        if (u.origin === location.origin || u.hostname === 'app.scexplorer.online') window.dispatchEvent(new CustomEvent('sce-ir', { detail: u.pathname + u.search }));
        else if (/^https?:$/.test(u.protocol)) window.open(u.href, '_blank', 'noopener');
      });
    }, { once: true });
  },
};

export { PRODUTOS };
