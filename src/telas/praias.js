// Praias: lista com lotação estimada, detalhe de cada praia e mapa de ocupação.
import { t, tn, tx, num, hh, hora, rumo } from '../i18n.js';
import { prefs } from '../prefs.js';
import { ic, img, link, esc, lot, cab, seg, chips, linkMapa, foto, nivelUV } from '../ui.js';
import { PRAIAS, REGIOES, praia as acharPraia } from '../conteudo/lugares.js';
import { lotacaoAgora, curvaDoDia, nivel, motivosLotacao } from '../motor/lotacao.js';
import { mapaVivo, legendaOcup } from '../mapa.js';
import { seloDado, vazio, selosLugar, ROT_VIBE } from './comum.js';
import { partesSP } from '../i18n.js';
import { optsPerfil } from '../motor/perfil.js';
import { ceu, mar } from './cena.js';
import { zonaMar, ventoNa, relacaoVento, planoB, noEntorno } from '../motor/decisor.js';
import { blocoOnibus } from './colectivo.js';

const VENTO_REL = { abrigada: ['ok', 'Protegida del viento'], frente: ['mid', 'Viento de frente'], lado: ['inf', 'Viento de costado'] };
// "Cómo llegar" busca o nome na cidade certa (antes ia tudo com ", Florianópolis": Praia Grande de GCR caía errado)
const CIDADE_REG = { gcr: 'Governador Celso Ramos', palhoca: 'Palhoça', tijucas: 'Tijucas', portobelo: 'Porto Belo', bombinhas: 'Bombinhas' };
const ACESSO = { trilha: 'Se llega por sendero', barco: 'Se llega en barco', rio: 'Hay que cruzar el río' };

// Plano B + horários + cuidados e origem do dado, no detalhe da praia.
function blocoPlanoB(e, p) {
  const h = partesSP().h;
  if (h >= 20 || h < 7) return '';
  const b = planoB(e, p, { perfil: prefs.perfil });
  const dicas = [
    b.chegarAntes ? t('Llegá antes de las {h}: después se llena (estimación).', { h: hh(b.chegarAntes) }) : '',
    b.esvazia ? t('Se vacía desde las {h} (estimación).', { h: hh(b.esvazia) }) : '',
    b.pico != null && b.pico >= 15 ? t('Para volver sin tránsito, salí antes de las {h} o después de las 19h.', { h: hh(Math.max(16, b.pico + 1)) }) : '',
  ].filter(Boolean);
  if (!b.alternativas.length && !dicas.length) return '';
  return `<div class="det-card vidro"><div class="det-cab"><b>${t('Plan B si está llena')}</b><small>${t('estimación')}</small></div>
    ${dicas.length ? `<ul class="dec-mot">${dicas.map((x) => `<li>${ic('relogio')}${x}</li>`).join('')}</ul>` : ''}
    ${b.alternativas.length ? `<div class="pb-lista">${b.alternativas.map((a) => link(`/playa/${a.praia.id}`, `<span class="mini foto">${img(a.praia.foto)}</span><div><b>${esc(a.praia.nome)}</b><small>${num(a.d, 0)} km · ${esc(tx(a.praia.txt))}</small></div>${lot(a.nivel, true)}`, 'pb-lin')).join('')}</div>` : ''}
    ${link('/consejos?aba=guia&sec=multidao', `${t('Más tips para escapar de la multitud')}${ic('seta')}`, 'pb-mais')}
  </div>`;
}
// "¿Cómo está ahí?": quem está na praia conta (opções fechadas); o resumo das últimas 3 h vem no estado.
const ROT_LOT = { baixa: 'Vacía', media: 'Normal', alta: 'Llena' }, ROT_MAR = { calmo: 'Calmo', mexido: 'Movido', agitado: 'Agitado' };
function blocoRelato(e, p) {
  const h = partesSP().h;
  if (h >= 21 || h < 6) return '';
  const r = e?.relatos?.praias?.[p.id];
  const resumo = r ? `<p class="rel-res">${ic('gente')}${t('{n} personas en las últimas 3 h', { n: r.n })}${r.lotacao ? ` · <b>${t(ROT_LOT[r.lotacao])}</b>` : ''}${r.mar ? ` · ${t('mar')} ${t(ROT_MAR[r.mar]).toLowerCase()}` : ''}${r.aguaviva ? ` · ${t('aguavivas')}` : ''}</p>` : '';
  const bt = (k, v, rot) => `<button type="button" data-rel-${k}="${v}">${t(rot)}</button>`;
  return `<div class="det-card vidro rel" data-relato="${esc(p.id)}"><div class="det-cab"><b>${t('¿Cómo está ahí?')}</b><small>${t('si estás en la playa')}</small></div>
    ${resumo}
    <div class="rel-g"><small>${t('Gente')}</small>${bt('lotacao', 'baixa', 'Vacía')}${bt('lotacao', 'media', 'Normal')}${bt('lotacao', 'alta', 'Llena')}</div>
    <div class="rel-g"><small>${t('Mar')}</small>${bt('mar', 'calmo', 'Calmo')}${bt('mar', 'mexido', 'Movido')}${bt('mar', 'agitado', 'Agitado')}</div>
    <div class="rel-g"><small>&nbsp;</small><button type="button" data-rel-aguaviva="1">${t('Hay aguavivas')}</button></div>
    <button type="button" class="btn-sec rel-env" data-rel-enviar disabled>${t('Enviar')}</button><p class="det-pico" data-rel-msg role="status">${t('Anónimo. Ayuda a quien está por ir.')}</p></div>`;
}
function ligarRelato(raiz) {
  const box = raiz.querySelector('[data-relato]'); if (!box) return;
  const escolha = {};
  const env = box.querySelector('[data-rel-enviar]'), msg = box.querySelector('[data-rel-msg]');
  box.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    for (const k of ['lotacao', 'mar']) {
      const v = b.getAttribute(`data-rel-${k}`);
      if (v) { escolha[k] = escolha[k] === v ? undefined : v; box.querySelectorAll(`[data-rel-${k}]`).forEach((x) => x.classList.toggle('on', x.getAttribute(`data-rel-${k}`) === escolha[k])); }
    }
    if (b.hasAttribute('data-rel-aguaviva')) { escolha.aguaviva = !escolha.aguaviva; b.classList.toggle('on', escolha.aguaviva); }
    env.disabled = !(escolha.lotacao || escolha.mar || escolha.aguaviva);
    if (b !== env) return;
    env.disabled = true;
    try {
      const r = await fetch('/api/relatar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ praia: box.dataset.relato, ...escolha, aguaviva: escolha.aguaviva || undefined }) });
      msg.textContent = r.ok ? t('¡Gracias! Tu aviso ya ayuda a otros.') : r.status === 429 ? t('Ya contaste hace poco. Probá de nuevo en un rato.') : t('No pudimos enviar ahora. Probá más tarde.');
      if (r.ok) box.querySelectorAll('.rel-g button').forEach((x) => { x.disabled = true; });
      else if (r.status !== 429) env.disabled = false; // erro HTTP: deixa tentar de novo (P2-10)
    } catch { msg.textContent = t('No pudimos enviar ahora. Probá más tarde.'); env.disabled = false; }
  });
}

// estrutura vem da pesquisa cruzada (fonte no doc de conferência); sem fonte, o campo não existe e a linha não aparece
const ESTRUTURA = { sim: 'Con estructura: kioscos o restaurantes.', pouca: 'Poca estructura turística.', nao: 'Sin estructura turística.' };
function blocoInfo(p) {
  const itens = [
    p.segredo ? [ic('alvo'), `<b>${t('Playa secreta')}</b> · ${t('Poco conocida: llevá agua y bajá tu basura.')}`] : null,
    p.acesso && ACESSO[p.acesso] ? [ic('montanha'), t(ACESSO[p.acesso])] : null,
    ROT_VIBE[p.vibe] ? [ic('gente'), t(ROT_VIBE[p.vibe])] : null,
    ESTRUTURA[p.estrutura] ? [ic('loja'), t(ESTRUTURA[p.estrutura])] : null,
    p.cuidado ? [ic('alerta'), esc(tx(p.cuidado))] : null,
    p.regiao === 'bombinhas' && partesSP().data <= '2027-04-15' ? [ic('carteira'), link('/consejos#bombinhas-tpa', t('Entrar a Bombinhas en auto cuesta R$ 40 (tasa ambiental, vale 24 h). Ver cómo se paga.'))] : null,
  ].filter(Boolean);
  const origem = p.conferido === false ? `<p class="det-pico">${t('Información nueva, todavía no revisada en el lugar.')}${p.fonte ? ` <a href="${esc(p.fonte)}" target="_blank" rel="noopener">${t('Fuente')} ${ic('externo')}</a>` : ''}</p>` : '';
  if (!itens.length && !origem) return '';
  return `<div class="det-card vidro">${itens.length ? `<ul class="dec-mot">${itens.map(([i, x]) => `<li class="info">${i}${x}</li>`).join('')}</ul>` : ''}${origem}</div>`;
}

// "Secretas" (12/2026): praias com segredo:true (só trilha ou barco, ou pouco conhecidas), de todas as regiões
const OPC_REG = () => [['todas', t('Todas')], ['secretas', t('Secretas')], ...Object.entries(REGIOES).map(([k, v]) => [k, tx(v)]), ['favs', t('Favoritas')]];

function marPraia(estado, p) {
  if (p.mar === 'baia') return t('bahía · agua calma');
  const o = estado?.mar?.regioes?.[zonaMar(p)]?.onda_m ?? estado?.mar?.onda_m;
  return o != null ? t('olas {m} m', { m: num(o) }) : t('mar abierto');
}
function aguaIMA(estado, p) {
  const b = estado?.balneabilidade?.pontos?.[p.id];
  return b === 'propria' ? t('agua apta') : b === 'impropria' ? t('agua no apta') : '';
}

function lista(ctx) {
  const reg = ctx.ui.regiao || ctx.query.get('regiao') || 'todas';
  const modo = ctx.ui.modo || 'lista';
  let ps = lotacaoAgora(ctx.estado);
  if (reg === 'favs') ps = ps.filter((p) => prefs.favs.includes(p.id));
  else if (reg === 'secretas') ps = ps.filter((p) => p.segredo);
  else if (reg !== 'todas') ps = ps.filter((p) => p.regiao === reg);
  const soLista = reg === 'favs' || reg === 'secretas'; // no mapa, só os pinos da lista
  const base = optsPerfil().base;
  // em "Todas", primeiro as praias da região de quem usa (Bombinhas fica a mais de 1 h de Floripa)
  ps.sort((a, b) => (reg === 'todas' ? noEntorno(b, base) - noEntorno(a, base) : 0) || b.valor - a.valor || a.nome.localeCompare(b.nome));
  const noite = partesSP().h >= 20 || partesSP().h < 7;
  const notaSec = reg === 'secretas' ? `<p class="nota-m">${ic('alvo')}${t('Playas secretas: se llega por sendero o en barco, o casi nadie las conoce. Llevá agua y bajá tu basura.')}</p>` : '';
  const corpo = modo === 'mapa'
    ? `<div class="mapa-m alto">${mapaVivo({ modo: 'praias', vista: REGIOES[reg] ? reg : 'ilha', praias: soLista ? ps.map((p) => p.id) : null, interativo: true, extra: `${legendaOcup()}<span class="pilula est canto">${t('Estimación')}</span>` })}</div>`
    : `<div class="mlista">${ps.length ? ps.map((p) => {
      // localidade (quando difere do nome) e a região só fora do filtro da própria região
      const loc = p.bairro && p.bairro !== p.nome ? p.bairro : '';
      const extra = [loc, !loc || reg !== p.regiao ? tx(REGIOES[p.regiao]) : '', aguaIMA(ctx.estado, p) || marPraia(ctx.estado, p)].filter(Boolean).join(' · ');
      return link(`/playa/${p.id}`, `<span class="mini foto">${img(p.foto)}</span><div><b>${esc(p.nome)}</b><small>${esc(extra)}</small>${selosLugar(p, { praia: true })}</div>${noite ? `<span class="lotv lot">${ic('lua')}</span>` : `<span class="lotv lot ${p.nivel}">${ic('gente')}${t({ baixa: 'Baja', media: 'Media', alta: 'Alta' }[p.nivel])}</span>`}${ic('seta', 'seta')}`, 'mlin vidro');
    }).join('') : vazio(reg === 'favs' ? t('Todavía no tenés playas favoritas. Tocá el corazón en una playa.') : t('Ninguna playa en esta zona.'))}</div>`;
  return `${cab(t('Playas y ocupación'))}
    ${seg('modo', [['lista', t('Lista')], ['mapa', t('Mapa')]], modo)}
    ${chips('regiao', OPC_REG(), reg)}
    ${noite ? `<p class="nota-m">${ic('lua')}${t('De noche las playas están vacías. La estimación vuelve a las 7h.')}</p>` : `<p class="nota-m">${ic('info')}${t('Ocupación estimada por hora, día, clima y tránsito. No es una medición.')}</p>`}
    ${notaSec}${corpo}${seloDado(ctx.estado, 'baixo')}`;
}

// Por que a estimativa está assim: época, tempo na zona, via de acesso e avisos de quem está lá.
const IC_MOTIVO = { calendario: 'calendario', chuva: 'chuva', nuvem: 'gota', vento: 'vento', carro: 'carro', gente: 'gente' };
function porQue(estado, p) {
  const l = motivosLotacao(estado, p);
  return l.length ? `<ul class="lot-pq" aria-label="${t('Por qué esta estimación')}">${l.map(([i, txt, v]) => `<li>${ic(IC_MOTIVO[i])}<span>${esc(t(txt, v?.v ? { ...v, v: tn(v.v) } : v))}</span></li>`).join('')}</ul>` : '';
}

function detalhe(ctx) {
  const p = acharPraia(ctx.params.id);
  if (!p) return `${cab(t('Playa'))}${vazio(t('No encontramos esta playa.'))}`;
  const e = ctx.estado, c = e?.clima || {}, m = e?.mar || {};
  const curva = curvaDoDia(e, p);
  const agoraH = partesSP().h;
  const pico = curva.reduce((a, b) => (b.v > a.v ? b : a), curva[0]);
  const agora = curva.find((x) => x.h === agoraH);
  const regMar = m.regioes?.[zonaMar(p)] || {};
  const vt = ventoNa(e, p), rv = relacaoVento(e, p);
  const fav = prefs.favs.includes(p.id);
  const ima = e?.balneabilidade?.pontos?.[p.id];
  return `
  <div class="det-foto foto escuro-fixo"><img src="${foto(p.foto, 1200)}" alt="">${ceu(e)}${mar(p.mar === 'baia' ? 0.2 : regMar.onda_m ?? m.onda_m)}
    <div class="det-bt"><button type="button" class="btn-c vidro" data-voltar aria-label="${t('Volver')}">${ic('voltar')}</button>
      <span class="det-bt-d"><button type="button" class="btn-c vidro" data-compartilhar="/playa/${p.id}" data-titulo="${esc(p.nome)}" aria-label="${t('Compartir')}">${ic('externo')}</button>
      <button type="button" class="btn-c vidro${fav ? ' fav' : ''}" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${t('Favorita')}">${ic('coracao')}</button></span></div>
    <div class="det-tit"><span class="pilula est">${t('Estimación')}</span><h1>${esc(p.nome)}</h1><small>${esc(tx(REGIOES[p.regiao]))} · ${esc(tx(p.txt))}</small></div>
    <span class="credito-foto">${t('Foto ilustrativa')}</span>
  </div>
  <div class="det-corpo">
    <div class="det-card vidro">
      <div class="det-cab"><b>${t('Ocupación por hora')}</b>${agora && agora.v ? `${lot(nivel(agora.v), true)}` : `<small>${t('Fuera de horario')}</small>`}</div>
      <div class="horas">${curva.map((x) => `<i class="${x.h > agoraH ? 'fut' : ''} ${x.h === agoraH ? 'ag' : ''}" style="height:${Math.max(4, x.v)}%;background:var(--a-${nivel(x.v)})" title="${hh(x.h)}: ${x.v}%"></i>`).join('')}</div>
      <div class="eixo"><span>${hh(8)}</span><span>${hh(11)}</span><span>${hh(14)}</span><span>${hh(17)}</span><span>${hh(20)}</span></div>
      <p class="det-pico">${pico.v ? t('Pico estimado a las {h}', { h: hh(pico.h) }) : ''}</p>
      ${porQue(e, p)}
    </div>
    <div class="det-dados">
      <div class="vidro">${ic('ondas')}<b>${p.mar === 'baia' ? t('Calmo') : `${num(regMar.onda_m ?? m.onda_m)} m`}</b><small>${t('Olas')}</small></div>
      <div class="vidro">${ic('termo')}<b>${regMar.agua_c ?? m.agua_c ?? '–'}°</b><small>${t('Agua')}</small></div>
      <div class="vidro">${ic('vento')}<b>${vt.kmh ?? '–'}</b><small>km/h ${esc(rumo(vt.dir))}</small></div>
      <div class="vidro">${ic('sol')}<b>${c.uv_max_hoje ?? '–'}</b><small>${t('UV máx.')}</small></div>
    </div>
    ${rv ? `<p class="nota-m solta det-vento">${ic('vento')}<span class="tag ${VENTO_REL[rv][0]}">${t(VENTO_REL[rv][1])}</span>${rv === 'abrigada' ? t('El viento sopla desde la tierra: arena sin viento y mar más liso.') : rv === 'frente' ? t('El viento viene del mar: más viento en la arena y mar picado.') : t('Viento de costado: algo de arena volando.')}</p>` : ''}
    ${blocoRelato(e, p)}
    ${blocoPlanoB(e, p)}
    ${blocoInfo(p)}
    ${blocoOnibus(p)}
    <div class="det-mapa">${mapaVivo({ modo: 'praia', vista: `praia:${p.id}`, interativo: true, cooperativo: true })}</div>
    <div class="det-ima vidro">${ic('gota')}<span><b>${ima === 'propria' ? t('Apta para baño') : ima === 'impropria' ? t('No apta para baño') : t('Calidad del agua')}</b><small>${ima ? t('IMA · último informe') : t('Consultá el informe del IMA antes de bañarte.')}</small></span>${ima ? `<span class="tag ${ima === 'propria' ? 'ok' : 'bad'}">${t(ima === 'propria' ? 'Apta' : 'No apta')}</span>` : `<a class="tag inf" href="https://balneabilidade.ima.sc.gov.br/" target="_blank" rel="noopener">IMA ${ic('externo')}</a>`}</div>
    ${c.astro?.por ? `<div class="det-ima vidro">${ic('nascer')}<span><b>${t('Sol')}: ${hora(c.astro.nascer)} · ${hora(c.astro.por)}</b><small>${t('UV {n} · {nivel}', { n: c.uv_max_hoje ?? '–', nivel: t(nivelUV(c.uv_max_hoje ?? 0)) })}</small></span></div>` : ''}
    <a class="btn-pri" href="${linkMapa(p, CIDADE_REG[p.regiao])}" target="_blank" rel="noopener">${ic('navegar')}${t('Cómo llegar')}</a>
  </div>`;
}

const legendaTransito = () => `<div class="legenda-mapa vidro"><span><i class="baixa"></i>${t('Libre')}</span><span><i class="media"></i>${t('Moderado')}</span><span><i class="alta"></i>${t('Lento')}</span></div>`;

function mapaOcupacao(ctx) {
  const camada = ctx.ui.camada || 'praias';
  const noite = (() => { const h = partesSP().h; return h >= 20 || h < 7; })();
  return `${cab(t('Mapa de ocupación'))}
    ${chips('camada', [['praias', t('Playas')], ['transito', t('Tránsito')]], camada)}
    ${camada === 'praias' && noite ? `<p class="nota-m">${ic('lua')}${t('De noche las playas están vacías. Mové la hora para ver cómo se llenan de día.')}</p>` : ''}
    <div class="mapa-m alto">${mapaVivo({
      modo: 'ocupacao', camada, vista: 'ilha', interativo: true, regioes: true, hora: camada === 'praias',
      extra: camada === 'praias' ? `${legendaOcup()}<span class="pilula est canto">${t('Estimación')}</span>` : legendaTransito(),
    })}</div>${seloDado(ctx.estado, 'baixo')}`;
}

export const praias = { render: lista };
export const praiaDetalhe = { render: detalhe, classe: 'sem-topo', depois: (raiz) => ligarRelato(raiz) };
export const mapaOc = { render: mapaOcupacao };
export { PRAIAS };
