// Explorar: catálogo por categoria (praias, comer, noite, escondidos, família, passeios, bate-volta, favoritos),
// com busca, região, filtros e "perto de mim". Detalhe de cada lugar em /lugar/:id. Sem IA, sem lugar inventado.
import { t, tx, hora, num } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, img, link, esc, cab, chips, lot } from '../ui.js';
import { REGIOES, distKm } from '../conteudo/lugares.js';
import { CATALOGO, CAT, CATS_COMER, CATS_NOITE, lugar } from '../conteudo/catalogo.js';
import { lotacaoAgora } from '../motor/lotacao.js';
import { vazio } from './comum.js';
import { informarPosicao } from '../dados/cidade.js';

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const GRUPOS = [['todo', 'Todo', 'bussola'], ['praia', 'Playas', 'guarda'], ['comer', 'Comer', 'talher'], ['noite', 'De noche', 'lua'], ['secreto', 'Secretos', 'alvo'],
  ['familia', 'En familia', 'pessoa'], ['passeio', 'Paseos', 'camera'], ['escapada', 'Escapadas', 'carro'], ['favs', 'Favoritos', 'coracao']];
const TIPO_ANTIGO = { gastronomia: 'comer', passeio: 'passeio', mirante: 'passeio', cultura: 'passeio', compras: 'passeio', aventura: 'passeio', trilha: 'secreto' };
const preco = (n) => (n ? '$'.repeat(n) : '');
export const ehFav = (l) => (l.tipo === 'praia' ? prefs.favs.includes(l.id) : prefs.lugaresFav.includes(l.id));

function icone(l) {
  if (l.tipo === 'praia') return `<span class="mini foto">${img(l.foto)}</span>`;
  return `<span class="mini ic-cat c-${esc(CATS_NOITE.includes(l.cat) ? 'noite' : l.grupos[0])}">${ic(CAT[l.cat]?.ic || 'pino')}</span>`;
}

export const explorar = {
  render(ctx) {
    const q0 = ctx.query.get('tipo');
    const grupo = ctx.ui.grupo || ctx.query.get('cat') || TIPO_ANTIGO[q0] || 'todo';
    const sub = ctx.ui.sub || 'todas';
    const reg = ctx.ui.reg || 'todas';
    const filtro = ctx.ui.filtro || 'nada';
    const busca = ctx.ui.busca || '';
    const chuva = (ctx.estado?.clima?.chuva_prob_6h ?? 0) >= 60;
    const lotP = Object.fromEntries(lotacaoAgora(ctx.estado).map((p) => [p.id, p]));
    let l = CATALOGO;
    if (grupo === 'favs') l = l.filter(ehFav);
    else if (grupo !== 'todo') l = l.filter((x) => x.grupos.includes(grupo));
    const subs = grupo === 'comer' ? CATS_COMER : grupo === 'noite' ? CATS_NOITE : null;
    const presentes = subs ? subs.filter((c) => l.some((x) => x.cat === c)) : [];
    if (subs && sub !== 'todas') l = l.filter((x) => x.cat === sub);
    if (reg !== 'todas') l = l.filter((x) => x.regiao === reg);
    if (filtro === 'chicos') l = l.filter((x) => x.criancas || x.grupos.includes('familia') || (x.tags || []).includes('familia'));
    if (filtro === 'lluvia') l = l.filter((x) => x.chuva);
    if (filtro === 'top') l = l.filter((x) => x.top || (x.pop ?? 0) >= 0.85);
    if (busca) { const q = norm(busca); l = l.filter((x) => norm(`${x.nome} ${x.bairro || ''} ${tx(x.txt)} ${tx(CAT[x.cat])} ${tx(REGIOES[x.regiao])}`).includes(q)); }
    const pos = ctx.ui.pos;
    l = l.map((x) => ({ ...x, d: pos && x.lat ? distKm(pos, x) : null }))
      .sort((a, b) => (pos ? (a.d ?? 99) - (b.d ?? 99) : (b.top ? 1 : 0) - (a.top ? 1 : 0) || (a.conferido === b.conferido ? 0 : a.conferido ? -1 : 1)));

    const etiqueta = (x) => {
      if (x.tipo === 'praia') { const p = lotP[x.id]; return p?.valor ? lot(p.nivel, true) : ''; }
      if (chuva && x.chuva) return `<span class="tag inf">${t('Bajo techo')}</span>`;
      if (x.oeste && ctx.estado?.clima?.astro?.por) return `<span class="tag inf">${ic('sol')}${hora(ctx.estado.clima.astro.por)}</span>`;
      if (x.segredo) return `<span class="tag mid">${t('Secreto')}</span>`;
      if (x.top) return `<span class="tag ok">${t('Top')}</span>`;
      return x.preco ? `<span class="tag">${preco(x.preco)}</span>` : '';
    };
    const linha = (x) => {
      const sub2 = [tx(CAT[x.cat]), x.bairro || tx(REGIOES[x.regiao]), x.d != null ? `${num(x.d)} km` : x.km ? `${x.km} km` : ''].filter(Boolean).join(' · ');
      return link(x.tipo === 'praia' ? `/playa/${x.id}` : `/lugar/${x.id}`, `${icone(x)}<div><b>${esc(x.nome)}</b><small>${esc(sub2)}</small></div>${etiqueta(x)}${ic('seta', 'seta')}`, 'mlin vidro');
    };
    return `${cab(t('Explorar'), { voltar: false })}
      <label class="busca-m vidro">${ic('busca')}<input type="search" data-busca value="${esc(busca)}" placeholder="${t('Playas, restaurantes, bares, senderos…')}" aria-label="${t('Buscar')}"></label>
      <div class="grupos">${GRUPOS.map(([k, r, i]) => `<button type="button" data-chip="grupo" data-v="${k}" aria-pressed="${k === grupo}" class="${k === grupo ? 'on' : ''}">${ic(i)}<span>${t(r)}</span></button>`).join('')}</div>
      ${presentes.length > 1 ? chips('sub', [['todas', t('Todas')], ...presentes.map((c) => [c, tx(CAT[c])])], sub) : ''}
      ${grupo !== 'escapada' ? chips('reg', [['todas', t('Toda la región')], ...Object.entries(REGIOES).map(([k, v]) => [k, tx(v)])], reg) : ''}
      <div class="filtros">${chips('filtro', [['nada', t('Sin filtro')], ['chicos', t('Para chicos')], ['lluvia', t('Con lluvia')], ['top', t('Los más elegidos')]], filtro)}<button type="button" class="btn-sec" data-perto>${ic('alvo')}${pos ? t('Ordenado por distancia') : t('Cerca de mí')}</button></div>
      <p class="nota-m">${ic('info')}${t('{n} lugares', { n: l.length })}${grupo === 'escapada' ? ` · ${t('Distancias y tiempos aproximados desde Florianópolis.')}` : ''}</p>
      <div class="mlista">${l.length ? l.map(linha).join('') : vazio(grupo === 'favs' ? t('Todavía no tenés favoritos. Tocá el corazón en una playa o lugar.') : t('Nada encontrado. Probá con otra palabra.'))}</div>
      <p class="rodape-m">${t('Lugares con fuente pública. Lo marcado como nuevo todavía no fue revisado en el lugar: confirmá horarios antes de ir.')}</p>`;
  },
  depois(raiz, ctx) {
    const inp = raiz.querySelector('[data-busca]');
    if (inp && (ctx.query.get('buscar') || ctx.ui.busca)) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    pedirPerto(raiz, ctx);
  },
};

// "Cerca de mí": pede a localização uma vez e redesenha a tela
export function pedirPerto(raiz, ctx) {
  raiz.querySelector('[data-perto]')?.addEventListener('click', (ev) => {
    const b = ev.currentTarget;
    if (ctx.ui.pos) { ctx.ui.pos = null; b.dispatchEvent(new CustomEvent('sce-render', { bubbles: true })); return; }
    b.setAttribute('aria-live', 'polite');
    if (!navigator.geolocation) { b.textContent = t('No pudimos ver tu ubicación. Revisá el permiso del navegador.'); return; }
    b.disabled = true;
    navigator.geolocation.getCurrentPosition((p) => { ctx.ui.pos = { lat: p.coords.latitude, lon: p.coords.longitude }; informarPosicao(ctx.ui.pos, { silencioso: true }); b.dispatchEvent(new CustomEvent('sce-render', { bubbles: true })); },
      () => { b.disabled = false; b.textContent = t('No pudimos ver tu ubicación. Revisá el permiso del navegador.'); }, { timeout: 8000, maximumAge: 300000 });
  });
}

// ---------- detalhe de um lugar ----------
const DIFIC = { facil: 'Fácil', 'fácil': 'Fácil', media: 'Media', 'média': 'Media', moderada: 'Media', dificil: 'Difícil', 'difícil': 'Difícil', alta: 'Difícil' };
const PERFIL = { familia: 'En familia', casal: 'En pareja', sozinho: 'Solo', amigos: 'Con amigos' };
export const lugarDetalhe = {
  render(ctx) {
    const x = lugar(ctx.params.id);
    if (!x) return `${cab(t('Explorar'))}${vazio(t('No encontramos este lugar.'))}`;
    const fav = ehFav(x), noDia = prefs.meuDia.includes(x.id);
    const consulta = encodeURIComponent(`${x.nome}, ${x.bairro || ''} ${x.regiao === 'palhoca' ? 'Palhoça' : x.regiao === 'gcr' ? 'Governador Celso Ramos' : 'Florianópolis'}, SC`);
    const dados = [
      x.duracao ? [ic('relogio'), esc(x.duracao)] : null,
      x.dificuldade ? [ic('montanha'), t(DIFIC[norm(x.dificuldade)] || 'Media')] : null,
      x.km ? [ic('carro'), `${esc(x.km)} km${x.tempo ? ` · ${esc(x.tempo)}` : ''}`] : null,
      x.preco ? [ic('carteira'), preco(x.preco)] : null,
      x.criancas ? [ic('pessoa'), t('Para chicos')] : null,
      x.chuva ? [ic('chuva'), t('Sirve con lluvia')] : null,
    ].filter(Boolean);
    return `${cab(esc(x.nome))}
      <div class="lg-topo vidro"><span class="mini ic-cat grande c-${esc(CATS_NOITE.includes(x.cat) ? 'noite' : x.grupos[0])}">${ic(CAT[x.cat]?.ic || 'pino')}</span>
        <div><small>${esc(tx(CAT[x.cat]))} · ${esc(x.bairro || tx(REGIOES[x.regiao]) || '')}</small><p>${esc(tx(x.txt))}</p>
        ${x.perfis?.length ? `<div class="lg-perfis">${x.perfis.map((p) => `<span class="tag inf">${t(PERFIL[p] || p)}</span>`).join('')}</div>` : ''}</div></div>
      ${dados.length ? `<div class="lg-dados">${dados.map(([i, v]) => `<span class="vidro">${i}${v}</span>`).join('')}</div>` : ''}
      ${x.cuidado ? `<p class="dec-aviso vidro lg-cuidado">${ic('alerta')}<span>${esc(tx(x.cuidado))}</span></p>` : ''}
      <div class="lg-acoes">
        <a class="btn-pri" href="https://www.google.com/maps/search/?api=1&query=${consulta}" target="_blank" rel="noopener">${ic('navegar')}${t('Cómo llegar')}</a>
        <div class="lg-bts">
          <button type="button" class="btn-sec${fav ? ' on' : ''}" data-fav-lugar="${esc(x.id)}" aria-pressed="${fav}">${ic('coracao')}${fav ? t('En favoritos') : t('Favorito')}</button>
          <button type="button" class="btn-sec${noDia ? ' on' : ''}" data-meu-dia="${esc(x.id)}" aria-pressed="${noDia}">${ic(noDia ? 'check' : 'mais')}${t('Mi día')}</button>
          <button type="button" class="btn-sec" data-compartilhar="/lugar/${esc(x.id)}" data-titulo="${esc(x.nome)}" data-texto="${esc(tx(x.txt))}">${ic('externo')}${t('Compartir')}</button>
        </div>
      </div>
      <p class="rodape-m">${x.conferido === false ? `${t('Información nueva, todavía no revisada en el lugar.')} ` : ''}${x.fonte ? `<a href="${esc(x.fonte)}" target="_blank" rel="noopener">${t('Fuente')} ${ic('externo')}</a>` : ''}</p>`;
  },
};
