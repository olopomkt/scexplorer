// Explorar: catálogo por categoria (praias, comer, noite, escondidos, família, passeios, bate-volta, favoritos),
// com busca, região, filtros e "perto de mim". Detalhe de cada lugar em /lugar/:id. Sem IA, sem lugar inventado.
import { t, tx, hora, num, partesSP } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, img, link, esc, cab, chips, lot, linkMapa } from '../ui.js';
import { distKm } from '../conteudo/lugares.js';
import { CATALOGO, CAT, CATS_COMER, CATS_NOITE, ZONAS, CIDADES, lugar } from '../conteudo/catalogo.js';
import { NOITE_PALMAS } from '../conteudo/gcr-2026-12.js';
import { DADOS_CIDADE } from '../conteudo/cidades-norte.js';

// Explorar › Gob. Celso Ramos (comer/noite/todo): como é a noite e o verão em Palmas, só com o que as fontes dizem
const blocoPalmas = () => (NOITE_PALMAS ? `<details class="vidro ex-palmas"><summary>${ic('lua')}<b>${t('Palmas de noche y en verano')}</b>${ic('seta', 'seta')}</summary>
  <p>${esc(tx(NOITE_PALMAS))}</p><span class="alt-f">${NOITE_PALMAS.fontes.map((f, i) => `<a href="${esc(f)}" target="_blank" rel="noopener">${t('Fuente')} ${i + 1} ${ic('externo')}</a>`).join(' ')}</span></details>` : '');
// Explorar › Tijucas, Porto Belo e Bombinhas: entrada, ônibus, barco, saúde e informação turística
const blocoCidade = (c) => (DADOS_CIDADE[c] ? `<details class="vidro ex-palmas"><summary>${ic('info')}<b>${t('Datos útiles de {c}', { c })}</b>${ic('seta', 'seta')}</summary>
  ${DADOS_CIDADE[c].map((x) => `<p>${ic(x.ic)} ${esc(tx(x.texto))} <a class="fonte" href="${esc(x.fonte)}" target="_blank" rel="noopener">${t('Fuente')} ${ic('externo')}</a></p>`).join('')}</details>` : '');
import { vePorDoSol, CENTRO_ZONA, distRota } from '../motor/geo.js';
import { noEntorno } from '../motor/decisor.js';
import { optsPerfil } from '../motor/perfil.js';

// Filtro em lista suspensa (o mesmo desenho dos filtros de Itinerarios), com rótulo visível.
const filtroSel = (nome, rotulo, opcoes, atual) => `<label class="r-filtro"><span>${rotulo}</span><span class="r-sel">
  <select data-filtro="${nome}">${opcoes.map(([v, r]) => `<option value="${esc(v)}"${v === atual ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>${ic('seta')}</span></label>`;
import { lotacaoAgora } from '../motor/lotacao.js';
import { vazio, selosLugar } from './comum.js';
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
    const cid = CIDADES.includes(ctx.ui.cid) ? ctx.ui.cid : 'todas';
    const reg = cid === 'Florianópolis' && ZONAS[ctx.ui.reg] ? ctx.ui.reg : 'todas';
    const ordem = ['rec', 'agora', 'az'].includes(ctx.ui.ordem) ? ctx.ui.ordem : 'rec';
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
    if (cid !== 'todas' && grupo !== 'escapada') l = l.filter((x) => x.cidade === cid);
    if (reg !== 'todas') l = l.filter((x) => x.regiao === reg);
    if (filtro === 'chicos') l = l.filter((x) => x.criancas || x.grupos.includes('familia') || (x.tags || []).includes('familia'));
    if (filtro === 'lluvia') l = l.filter((x) => x.chuva && x.cobertura !== 'ar-livre');
    if (filtro === 'top') l = l.filter((x) => x.top || (x.pop ?? 0) >= 0.85);
    if (busca) { const q = norm(busca); l = l.filter((x) => norm(`${x.nome} ${x.bairro || ''} ${x.cidade || ''} ${tx(x.txt)} ${tx(CAT[x.cat])} ${tx(ZONAS[x.regiao])}`).includes(q)); }
    const pos = ctx.ui.pos;
    // "Para ahora": o que combina com o momento do dia (e, chovendo, o que é coberto) vem primeiro
    const h = partesSP().h;
    const momAgora = h < 12 ? 'manha' : h < 15 ? 'almoco' : h < 18 ? 'tarde' : h < 20 ? 'por' : 'noite';
    const serveAgora = (x) => (chuva ? x.chuva && x.cobertura !== 'ar-livre' : true) && (momAgora === 'por' ? vePorDoSol(x) || (x.momentos || []).includes('por') : (x.momentos || (x.tipo === 'praia' ? ['manha', 'tarde'] : [])).includes(momAgora));
    // recomendados: primeiro o que fica perto da hospedagem (até 12 km, até 30 km); sem hospedagem, a Grande Florianópolis
    const base = CENTRO_ZONA[optsPerfil().base];
    const faixa = (x) => { if (!base) return noEntorno(x, null) ? 1 : 0; const d = distRota(base, x); return d <= 12 ? 2 : d <= 30 ? 1 : 0; };
    const FAIXA = new Map(l.map((x) => [x.id, faixa(x)]));
    const rec = (a, b) => FAIXA.get(b.id) - FAIXA.get(a.id) || (b.top ? 1 : 0) - (a.top ? 1 : 0) || (a.conferido === b.conferido ? 0 : a.conferido ? -1 : 1);
    l = l.map((x) => ({ ...x, d: pos && x.lat ? distKm(pos, x) : null, agora: ordem === 'agora' && serveAgora(x) }))
      .sort((a, b) => (pos ? (a.d ?? 99) - (b.d ?? 99) : ordem === 'az' ? a.nome.localeCompare(b.nome) : ordem === 'agora' ? (b.agora ? 1 : 0) - (a.agora ? 1 : 0) || rec(a, b) : rec(a, b)));

    const etiqueta = (x) => {
      if (x.tipo === 'praia') { const p = lotP[x.id]; return p?.valor ? lot(p.nivel, true) : ''; }
      if (chuva && x.chuva) return `<span class="tag inf">${t('Bajo techo')}</span>`;
      if (x.oeste && ctx.estado?.clima?.astro?.por) return `<span class="tag inf">${ic('sol')}${hora(ctx.estado.clima.astro.por)}</span>`;
      if (x.segredo && x.cat !== 'praia') return `<span class="tag mid">${t('Secreto')}</span>`; // praia secreta leva o selo no texto
      if (x.top) return `<span class="tag ok">${t('Top')}</span>`;
      return x.preco ? `<span class="tag">${preco(x.preco)}</span>` : '';
    };
    // cartão: nome, categoria · lugar · distância; o "por qué ir" em 2 linhas; o cuidado em 1 linha, quando há
    const linha = (x) => {
      const onde = x.bairro || tx(ZONAS[x.regiao]);
      const sub2 = [tx(CAT[x.cat]), cid === 'todas' && x.cidade && x.cidade !== 'Florianópolis' && !String(onde).includes(x.cidade) ? `${onde}, ${x.cidade}` : onde, x.d != null ? `${num(x.d)} km` : x.km ? `${x.km} km` : ''].filter(Boolean).join(' · ');
      const pq = tx(x.txt) ? `<small class="ml-pq">${esc(tx(x.txt))}</small>` : '';
      const ojo = x.cuidado ? `<small class="ml-ojo">${ic('alerta')}${esc(tx(x.cuidado))}</small>` : '';
      return link(x.tipo === 'praia' ? `/playa/${x.id}` : `/lugar/${x.id}`, `${icone(x)}<div><b>${esc(x.nome)}</b><small>${esc(sub2)}</small>${selosLugar(x)}${pq}${ojo}</div>${etiqueta(x)}${ic('seta', 'seta')}`, 'mlin vidro');
    };
    return `${cab(t('Explorar'), { voltar: false })}
      <label class="busca-m vidro">${ic('busca')}<input type="search" data-busca value="${esc(busca)}" placeholder="${t('Playas, restaurantes, bares, senderos…')}" aria-label="${t('Buscar')}"></label>
      <div class="grupos">${GRUPOS.map(([k, r, i]) => `<button type="button" data-chip="grupo" data-v="${k}" aria-pressed="${k === grupo}" class="${k === grupo ? 'on' : ''}">${ic(i)}<span>${t(r)}</span></button>`).join('')}</div>
      ${presentes.length > 1 ? chips('sub', [['todas', t('Todas')], ...presentes.map((c) => [c, tx(CAT[c])])], sub) : ''}
      <div class="r-filtros ex-filtros">
        ${grupo !== 'escapada' ? filtroSel('cid', t('Ciudad'), [['todas', t('Toda la región')], ...CIDADES.map((c) => [c, c === 'Gov. Celso Ramos' ? t('Gob. Celso Ramos') : c])], cid) : ''}
        ${cid === 'Florianópolis' ? filtroSel('reg', t('Zona'), [['todas', t('Toda la ciudad')], ...['norte', 'leste', 'sul', 'centro', 'continente'].map((k) => [k, tx(ZONAS[k])])], reg) : ''}
        ${pos ? '' : filtroSel('ordem', t('Ordenar'), [['rec', t('Recomendados')], ['agora', t('Para ahora')], ['az', t('A–Z')]], ordem)}
      </div>
      <div class="filtros">${chips('filtro', [['nada', t('Sin filtro')], ['chicos', t('Para chicos')], ['lluvia', t('Bajo techo')], ['top', t('Los más elegidos')]], filtro)}<button type="button" class="btn-sec" data-perto>${ic('alvo')}${pos ? t('Ordenado por distancia') : t('Cerca de mí')}</button></div>
      ${cid === 'Gov. Celso Ramos' && ['todo', 'comer', 'noite'].includes(grupo) ? blocoPalmas() : ''}
      ${blocoCidade(cid)}
      <p class="nota-m">${ic('info')}${t('{n} lugares', { n: l.length })}${grupo === 'escapada' ? ` · ${t('Distancias y tiempos aproximados desde Florianópolis.')}` : ''}</p>
      <div class="mlista">${l.length ? l.map(linha).join('') : vazio(grupo === 'favs' ? t('Todavía no tenés favoritos. Tocá el corazón en una playa o lugar.') : t('Nada encontrado. Probá con otra palabra.'))}</div>
      <p class="rodape-m">${t('Lugares con fuente pública. Lo marcado como nuevo todavía no fue revisado en el lugar: confirmá horarios antes de ir.')}</p>`;
  },
  depois(raiz, ctx) {
    const inp = raiz.querySelector('[data-busca]');
    if (inp && (ctx.query.get('buscar') || ctx.ui.busca)) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    pedirPerto(raiz, ctx);
    raiz.querySelectorAll('select[data-filtro]').forEach((s) => s.addEventListener('change', () => {
      ctx.ui[s.dataset.filtro] = s.value;
      if (s.dataset.filtro === 'cid') ctx.ui.reg = 'todas';
      s.dispatchEvent(new CustomEvent('sce-render', { bubbles: true }));
    }));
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
    const cidade = x.cidade === 'Gov. Celso Ramos' ? 'Governador Celso Ramos' : x.cidade || 'Florianópolis';
    const dados = [
      x.duracao ? [ic('relogio'), esc(x.duracao)] : null,
      x.dificuldade ? [ic('montanha'), t(DIFIC[norm(x.dificuldade)] || 'Media')] : null,
      x.km ? [ic('carro'), `${esc(x.km)} km${x.tempo ? ` · ${esc(x.tempo)}` : ''}`] : null,
      x.preco ? [ic('carteira'), preco(x.preco)] : null,
      x.criancas ? [ic('pessoa'), t('Para chicos')] : null,
      x.chuva ? [ic('chuva'), x.cobertura === 'parcial' ? t('Con lluvia, en parte bajo techo') : t('Sirve con lluvia')] : null,
    ].filter(Boolean);
    return `${cab(esc(x.nome))}
      <div class="lg-topo vidro"><span class="mini ic-cat grande c-${esc(CATS_NOITE.includes(x.cat) ? 'noite' : x.grupos[0])}">${ic(CAT[x.cat]?.ic || 'pino')}</span>
        <div><small>${esc(tx(CAT[x.cat]))} · ${esc([x.bairro || tx(ZONAS[x.regiao]) || '', x.cidade && x.cidade !== 'Florianópolis' ? x.cidade : ''].filter(Boolean).join(', '))}</small><p>${esc(tx(x.txt))}</p>
        ${x.perfis?.length ? `<div class="lg-perfis">${x.perfis.map((p) => `<span class="tag inf">${t(PERFIL[p] || p)}</span>`).join('')}</div>` : ''}</div></div>
      ${dados.length ? `<div class="lg-dados">${dados.map(([i, v]) => `<span class="vidro">${i}${v}</span>`).join('')}</div>` : ''}
      ${x.cuidado ? `<p class="dec-aviso vidro lg-cuidado">${ic('alerta')}<span>${esc(tx(x.cuidado))}</span></p>` : ''}
      <div class="lg-acoes">
        <a class="btn-pri" href="${linkMapa(x, cidade)}" target="_blank" rel="noopener">${ic('navegar')}${t('Cómo llegar')}</a>
        <div class="lg-bts">
          <button type="button" class="btn-sec${fav ? ' on' : ''}" data-fav-lugar="${esc(x.id)}" aria-pressed="${fav}">${ic('coracao')}${fav ? t('En favoritos') : t('Favorito')}</button>
          <button type="button" class="btn-sec${noDia ? ' on' : ''}" data-meu-dia="${esc(x.id)}" aria-pressed="${noDia}">${ic(noDia ? 'check' : 'mais')}${t('Mi día')}</button>
          <button type="button" class="btn-sec" data-compartilhar="/lugar/${esc(x.id)}" data-titulo="${esc(x.nome)}" data-texto="${esc(tx(x.txt))}">${ic('externo')}${t('Compartir')}</button>
        </div>
      </div>
      <p class="rodape-m">${x.conferido === false ? `${t('Información nueva, todavía no revisada en el lugar.')} ` : ''}${x.fonte ? `<a href="${esc(x.fonte)}" target="_blank" rel="noopener">${t('Fuente')} ${ic('externo')}</a>` : ''}</p>`;
  },
};
