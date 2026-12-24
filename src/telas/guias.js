// Guias práticos: SOS, dinheiro (câmbio ao vivo) e o guia (multidão, dirigir, transporte, mar seguro, frases com áudio).
// Conteúdo de src/conteudo/guias.js (pesquisa com fonte; CONFERIDO=false até o dono revisar).
import { t, tx, num, hora, horaData } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, cab, chips, esc, link } from '../ui.js';
import { EMERGENCIA, MAR_SEGURO, MOTORISTA, DINHEIRO, PRECOS, TRANSPORTE, FRASES, MULTIDAO, CONFERIDO } from '../conteudo/guias.js';
import { distKm } from '../conteudo/lugares.js';
import { CENTRO_ZONA } from '../motor/geo.js';
import { optsPerfil } from '../motor/perfil.js';
import { seloDado } from './comum.js';
import { informarPosicao } from '../dados/cidade.js';
import { ctaHablar } from './hablar.js';

const fonte = (u) => (u ? `<a class="fonte" href="${esc(u)}" target="_blank" rel="noopener">${t('Fuente')} ${ic('externo')}</a>` : '');
const aviso = () => (CONFERIDO ? '' : `<p class="rodape-m">${t('Información reunida de fuentes oficiales y de prensa; puede cambiar. Ante la duda, confirmá en el lugar.')}</p>`);
const item = (x) => `<div class="g-item"><b>${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`;
const numero = (s) => String(s || '').replace(/[^\d+]/g, '');

// ---------- SOS ----------
export const sos = {
  render(ctx) {
    const pos = ctx.ui.pos;
    const perto = pos || CENTRO_ZONA[optsPerfil().base]; // sem GPS, a ordem parte da hospedagem
    const ordem = (s) => (perto && s.lat ? distKm(perto, s) : 0);
    const saude = EMERGENCIA.saude.map((s) => ({ ...s, d: pos && s.lat ? distKm(pos, s) : null })).sort((a, b) => ordem(a) - ordem(b));
    const cons = EMERGENCIA.consulados;
    return `${cab(t('SOS y seguridad'))}
      <div class="sos-nums">${EMERGENCIA.numeros.map((n) => `<a class="sos-n vidro${n.n === '193' || n.n === '192' ? ' forte' : ''}" href="tel:${n.n}"><b>${n.n}</b><span>${esc(n[prefs.idioma] || n.es)}</span></a>`).join('')}</div>
      <p class="nota-m">${ic('info')}${t('Las llamadas a estos números son gratis, también desde celular extranjero.')}</p>
      <div class="sub-linha"><h2 class="sub-t">${t('Salud 24 horas')}</h2><button type="button" class="btn-sec" data-perto>${ic('alvo')}${t('Más cerca de mí')}</button></div>
      <div class="card-lista vidro">${saude.map((s) => `<div class="trecho"><span class="q">${ic('saude', '', 'color:var(--a-alta)')}</span><div><b>${esc(s.nome)}</b><small>${esc(s.bairro || '')} · ${esc(s.endereco || '')}${s.d != null ? ` · ${num(s.d)} km` : ''}${s.h24 ? ` · ${t('24 h')}` : ''}</small></div>${s.tel ? `<a class="tag inf" href="tel:${numero(s.tel.split(/[/(]/)[0])}" aria-label="${t('Llamar')}">${ic('telefone')}</a>` : `<a class="tag inf" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.lat},${s.lon}`)}" target="_blank" rel="noopener">${ic('navegar')}</a>`}</div>`).join('')}</div>
      <h2 class="sub-t">${t('Consulados')}</h2>
      <div class="card-lista vidro">${cons.map((c) => `<div class="g-item"><b>${c.pais === 'AR' ? '🇦🇷' : c.pais === 'CL' ? '🇨🇱' : ''} ${esc(c.nome)}</b><p>${esc(c.endereco || '')}</p>${c.tel ? `<p>${t('Teléfono')}: <span class="sel">${esc(c.tel)}</span></p>` : ''}${c.emergencia ? `<p>${t('Emergencias')}: <a href="tel:${numero(c.emergencia.split(/[/(]/)[0])}">${esc(c.emergencia)}</a></p>` : ''}${fonte(c.fonte)}</div>`).join('')}</div>
      <h2 class="sub-t">${t('Mar seguro')}</h2>
      <div class="card-lista vidro">${MAR_SEGURO.map((x) => `<div class="g-item">${x.cor ? `<i class="band ${esc(x.cor)}"></i>` : ''}<b>${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>
      ${link('/consejos?aba=guia&sec=frases', `${ic('celular')}${t('Frases útiles con audio')}${ic('seta')}`, 'pb-mais solto')}
      ${aviso()}`;
  },
  depois(raiz, ctx) {
    raiz.querySelector('[data-perto]')?.addEventListener('click', (ev) => {
      const b = ev.currentTarget;
      b.setAttribute('aria-live', 'polite');
      if (!navigator.geolocation) { b.textContent = t('No pudimos ver tu ubicación. Revisá el permiso del navegador.'); return; }
      b.disabled = true;
      navigator.geolocation.getCurrentPosition((p) => { ctx.ui.pos = { lat: p.coords.latitude, lon: p.coords.longitude }; informarPosicao(ctx.ui.pos, { silencioso: true }); b.dispatchEvent(new CustomEvent('sce-render', { bubbles: true })); },
        () => { b.disabled = false; b.textContent = t('No pudimos ver tu ubicación. Revisá el permiso del navegador.'); }, { timeout: 8000, maximumAge: 300000 });
    });
  },
};

// ---------- Dinheiro ----------
const MOEDAS = { ars: ['ARS', 'Peso argentino'], clp: ['CLP', 'Peso chileno'], usd: ['USD', 'Dólar'], uyu: ['UYU', 'Peso uruguayo'], eur: ['EUR', 'Euro'] };
const fmt = (v, cod) => new Intl.NumberFormat(prefs.idioma === 'en' ? 'en' : prefs.idioma === 'pt' ? 'pt-BR' : 'es-AR', { style: 'currency', currency: cod, maximumFractionDigits: ['ARS', 'CLP'].includes(cod) ? 0 : 2 }).format(v);

// Aviso junto dos preços de referência (média de base, não oficial nem atual). A cotação ao vivo NÃO leva este aviso.
export const avisoPrecos = () => `<p class="aviso-precos" role="note">${ic('info')}<span>${t('Valores de referencia: un promedio para que tengas una base. No son precios oficiales ni actualizados; cambian según el lugar y la fecha.')}</span></p>`;

export const dinheiro = {
  render(ctx) {
    const cb = ctx.estado?.cambio;
    const moeda = ctx.ui.moeda || prefs.moeda || (prefs.idioma === 'es' ? 'ars' : 'usd');
    const taxa = cb?.[moeda];
    const [cod] = MOEDAS[moeda];
    const tabela = [10, 25, 50, 100, 200, 500];
    return `${cab(t('Dinero y cambio'))}
      ${chips('moeda', Object.entries(MOEDAS).map(([k, [c]]) => [k, c]), moeda)}
      ${taxa ? `<div class="conv vidro" data-taxa="${taxa}" data-cod="${cod}">
        <div class="det-cab"><b>${t('Conversor')}${cb.fonte === 'demo' ? '' : ` <span class="tag ok">${t('En vivo')}</span>`}</b><small>${cb.fonte === 'demo' ? t('Datos de ejemplo') : `${t('Cotización')} ${horaData(cb.cotado_em ? (/T/.test(cb.cotado_em) ? cb.cotado_em : cb.cotado_em.replace(' ', 'T') + '-03:00') : cb.lido_em)}${cb.fonte && cb.fonte !== 'AwesomeAPI' ? ` · ${esc(cb.fonte)}` : ''}`}</small></div>
        <label class="conv-l"><span>R$</span><input type="number" inputmode="decimal" min="0" step="any" value="100" data-conv="brl" aria-label="${t('Reales')}"></label>
        <div class="conv-seta">${ic('atualizar')}</div>
        <label class="conv-l"><span>${cod}</span><input type="number" inputmode="decimal" min="0" step="any" value="${Math.round(100 / taxa)}" data-conv="x" aria-label="${esc(t(MOEDAS[moeda][1]))}"></label>
        <p class="det-pico">${t('1 real = {v}', { v: fmt(1 / taxa, cod) })} · ${t('Cotización comercial de referencia: en casas de cambio y tarjetas el valor cambia.')}</p>
      </div>
      <div class="card-lista vidro tab-conv">${tabela.map((v) => `<div><span>R$ ${v}</span><b>${fmt(v / taxa, cod)}</b></div>`).join('')}</div>`
      : `<p class="vazio">${t('Sin cotización por ahora.')}</p>`}
      <h2 class="sub-t">${t('Cómo pagar')}</h2>
      <div class="card-lista vidro">${DINHEIRO.map(item).join('')}</div>
      <h2 class="sub-t">${t('Precios de referencia')} <span class="tag media-tag">${t('Promedio')}</span></h2>
      ${avisoPrecos()}
      <div class="card-lista vidro">${PRECOS.map((p) => `<div class="trecho"><span class="q">${ic('carteira')}</span><div><b>${esc(tx(p.item))}</b><small>${p.ano || ''} ${fonte(p.fonte)}</small></div><span class="preco">${esc(p.faixa)}</span></div>`).join('')}</div>
      <p class="rodape-m">${t('Cotización: AwesomeAPI (comercial), actualizada cada hora.')}</p>${aviso()}${seloDado(ctx.estado, 'baixo')}`;
  },
  depois(raiz) {
    const box = raiz.querySelector('.conv'); if (!box) return;
    const taxa = +box.dataset.taxa;
    const brl = box.querySelector('[data-conv=brl]'), x = box.querySelector('[data-conv=x]');
    const casas = ['ARS', 'CLP'].includes(box.dataset.cod) ? 0 : 2;
    const r = (v) => (Number.isFinite(v) ? +v.toFixed(casas) : '');
    brl.addEventListener('input', () => { x.value = r(+brl.value / taxa); });
    x.addEventListener('input', () => { brl.value = r(+x.value * taxa); });
  },
};

// ---------- Guia ----------
const SECOES = [['multidao', 'Escapar de la multitud', 'gente'], ['motorista', 'Manejar en Brasil', 'carro'], ['transporte', 'Transporte', 'onibus'], ['mar', 'Mar seguro', 'ondas'], ['frases', 'Frases útiles', 'celular']];
export const guia = {
  render(ctx) {
    const sec = ctx.ui.sec || ctx.query.get('sec') || 'multidao';
    const lista = { multidao: MULTIDAO, motorista: MOTORISTA, transporte: TRANSPORTE, mar: MAR_SEGURO }[sec];
    const fala = 'speechSynthesis' in window;
    const corpo = sec === 'frases'
      ? `${ctaHablar()}<p class="nota-m">${ic('info')}${fala ? t('Tocá el parlante para escuchar la frase en portugués.') : t('Mostrale la frase en portugués a quien te atienda.')}</p>
        <div class="card-lista vidro">${FRASES.map((f) => `<div class="frase"><div><b>${esc(f.pt)}</b>${prefs.idioma === 'pt' ? '' : `<small>${esc(f[prefs.idioma] || f.es)}</small>`}</div>${fala ? `<button type="button" class="btn-c vidro" data-falar="${esc(f.pt)}" aria-label="${t('Escuchar')}">${ic('som')}</button>` : ''}</div>`).join('')}</div>`
      : sec === 'transporte' ? `${link('/transito?aba=colectivos', `<span class="q">${ic('onibus')}</span><div><b>${t('Colectivo: cómo llegar a cada playa')}</b><small>${t('Líneas, terminales, tarifas y buses a las otras ciudades, de Palhoça a Bombinhas.')}</small></div>${ic('seta', 'seta')}`, 'dec-cta vidro')}
        <div class="card-lista vidro">${TRANSPORTE.map((x) => `<div class="g-item"><b>${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>`
      : `<div class="card-lista vidro">${(lista || []).map((x) => `<div class="g-item">${x.cor ? `<i class="band ${esc(x.cor)}"></i>` : ''}<b>${esc(tx(x.titulo))}</b><p>${esc(tx(x.texto))}</p>${fonte(x.fonte)}</div>`).join('')}</div>
        ${sec === 'multidao' ? `<div class="g-links">${link('/ahora', `${ic('alvo')}${t('¿Adónde voy ahora?')}`, 'btn-sec')}${link('/transito', `${ic('carro')}${t('Tránsito y tramos')}`, 'btn-sec')}</div>` : ''}`;
    return `${cab(t('Guía práctica'))}
      ${chips('sec', SECOES.map(([k, r]) => [k, t(r)]), sec)}
      ${corpo}${aviso()}`;
  },
  depois(raiz) {
    raiz.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-falar]'); if (!b) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(b.dataset.falar);
      u.lang = 'pt-BR'; u.rate = 0.9;
      const voz = speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('pt'));
      if (voz) u.voice = voz;
      speechSynthesis.speak(u);
    });
  },
};
