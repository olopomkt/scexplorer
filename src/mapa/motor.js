// Motor do mapa (carregado só quando uma tela com mapa abre). UMA instância do MapLibre para o app todo:
// ao trocar de tela o canvas é movido para o novo lugar, sem recriar o WebGL nem baixar os tiles de novo.
import { Map as MapaGL, Popup, AttributionControl, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { estilo, VAZIO } from './estilo.js';
import { t, tn, tx, hh, num, partesSP } from '../i18n.js';
import { esc, NIVEL, TAG_TRANSITO } from '../ui.js';
import { PRAIAS, REGIOES } from '../conteudo/lugares.js';
import { estimar, nivel } from '../motor/lotacao.js';
import { prefs } from '../prefs.js';
import { vias, filtrarVias } from '../motor/vias.js';

setWorkerUrl(new URL(urlWorker, location.href).href);

// Ilha + continente próximo; o mapa não sai daqui. Largo na horizontal de propósito: com limite estreito,
// numa tela larga o MapLibre aumenta o zoom até caber e corta o norte e o sul da Ilha.
const LIMITE = [[-49.15, -28.0], [-47.85, -26.98]];
const ILHA = [[-48.575, -27.84], [-48.355, -27.38]];
const ZONAS_FIXAS = { palhoca: [[-48.66, -27.96], [-48.55, -27.78]], gcr: [[-48.60, -27.42], [-48.50, -27.28]], continente: [[-48.61, -27.63], [-48.57, -27.60]],
  tijucas: [[-48.66, -27.29], [-48.57, -27.20]], portobelo: [[-48.62, -27.19], [-48.51, -27.11]], bombinhas: [[-48.53, -27.22], [-48.46, -27.12]] };
const ABERTA = 7, FECHA = 20; // janela da estimativa de lotação

let mapa = null, host = null, tema = null, geo = null, geoP = null, pronto = false;
let cfg = null, ctx = null, vista = null, hora = null, pop = null, selecionado = null, aoPronto = null, rota = null;

const carregarGeo = () => geoP || (geoP = fetch('/geo/praias.json').then((r) => r.json()).then((j) => { geo = j.praias; return geo; }));

function cores() {
  const s = getComputedStyle(document.getElementById('app'));
  const v = (n, pad) => s.getPropertyValue(n).trim() || pad;
  return { baixa: v('--a-baixa', '#34D399'), media: v('--a-media', '#FFC542'), alta: v('--a-alta', '#FF5C5C'), marca: v('--a-pri', '#1FE0BE') };
}
const temaAgora = () => (document.getElementById('app').classList.contains('claro') ? 'claro' : 'escuro');

// ---------- caixas de enquadramento ----------
function caixaDe(ids, G) {
  const b = new LngLatBounds();
  for (const id of ids) { const g = G[id]; if (g) { b.extend([g.bbox[0], g.bbox[1]]); b.extend([g.bbox[2], g.bbox[3]]); } }
  return b.isEmpty() ? new LngLatBounds(ILHA[0], ILHA[1]) : b;
}
function caixaVista(v, G) {
  if (v === 'ilha' || !v) return new LngLatBounds(ILHA[0], ILHA[1]);
  if (v.startsWith('praia:')) return caixaDe([v.slice(6)], G);
  if (v === 'transito' || v.startsWith('t:')) {
    // t:<cidade> ou t:praias → só as vias daquele filtro; 'transito' → todas
    const cid = v === 'transito' ? 'todas' : v.slice(2);
    const b = new LngLatBounds();
    for (const tr of filtrarVias(vias(ctx.estado), cid)) for (const [la, lo] of tr.linha || []) b.extend([lo, la]);
    return b.isEmpty() ? new LngLatBounds(ILHA[0], ILHA[1]) : b;
  }
  if (v.startsWith('lista:')) return caixaDe(v.slice(6).split(','), G);
  const ids = PRAIAS.filter((p) => p.regiao === v).map((p) => p.id).filter((id) => G[id]);
  // zonas do continente: caixa fixa enquanto a areia das praias novas não estiver no praias.json
  if (!ids.length && ZONAS_FIXAS[v]) return new LngLatBounds(ZONAS_FIXAS[v][0], ZONAS_FIXAS[v][1]);
  return caixaDe(ids, G);
}
function folga(el) {
  // espaço para os controles que ficam por cima do mapa (barra de regiões em cima, hora/legenda embaixo)
  if (cfg.modo === 'mini') return { top: 8, bottom: 8, left: 8, right: 8 }; // card do painel: a ilha inteira cabe
  const alto = el.clientHeight;
  const cima = el.querySelector('.mapa-reg') ? 58 : 18;
  const baixo = el.querySelector('.mapa-hora') ? 96 : el.querySelector('.legenda-mapa') ? 50 : 18;
  const p = Math.min(28, Math.round(alto * 0.05));
  return { top: cima + p, bottom: baixo + p, left: 22, right: 22 };
}

// ---------- dados ----------
function horaEfetiva() {
  const agora = partesSP().h;
  return hora ?? Math.min(FECHA, Math.max(ABERTA, agora));
}

function aplicarDados() {
  if (!pronto || !geo || !cfg) return;
  const G = geo;
  const e = ctx.estado;
  const h = cfg.hora ? horaEfetiva() : partesSP().h;
  const filtro = cfg.praias ? new Set(cfg.praias) : null;
  const foco = cfg.vista?.startsWith('praia:') ? cfg.vista.slice(6) : null;
  const areia = [], calor = [], rotulo = [];
  for (const p of PRAIAS) {
    const g = G[p.id];
    if (!g || (filtro && !filtro.has(p.id))) continue;
    const v = estimar(e, p, h);
    const n = v > 0 ? nivel(v) : 'zero';
    areia.push({ type: 'Feature', properties: { id: p.id, n, foco: foco === p.id ? 1 : 0 }, geometry: { type: 'Polygon', coordinates: g.aneis } });
    if (v > 0 && cfg.camada !== 'transito') {
      const w = Math.min(1, (v / 100) * (g.peso || 1));
      for (const c of g.pts) calor.push({ type: 'Feature', properties: { n, w }, geometry: { type: 'Point', coordinates: c } });
    }
    const det = v > 0 ? `${t(NIVEL[n])} · ${v}%` : t('Vacía a esta hora');
    rotulo.push({ type: 'Feature', properties: { id: p.id, nome: p.nome.replace('Praia ', ''), n, v, det, pop: p.pop }, geometry: { type: 'Point', coordinates: g.c } });
  }
  // vias (trechos + corredores): a linha (cor pelo estado, rodovia mais larga), um ponto no meio com a placa ou o
  // nome, e os pedaços parados por cima em vermelho
  const tr = [];
  if (cfg.camada === 'transito' || cfg.modo === 'transito') {
    let k = 0;
    vias(e).filter((x) => x.linha?.length > 1).forEach((x, i) => {
      const coords = x.linha.map(([la, lo]) => [lo, la]);
      const props = { id: x.id, via: x.via, estado: x.estado, w: x.rodovia ? 1.35 : 1, rotulo: x.ref || x.via.replace(/^(Av\.|Acceso a(l)?) /, '') };
      tr.push({ type: 'Feature', id: i + 1, properties: props, geometry: { type: 'LineString', coordinates: coords } });
      tr.push({ type: 'Feature', id: 1000 + i, properties: props, geometry: { type: 'Point', coordinates: coords[Math.floor(coords.length / 2)] } });
      for (const l of x.lentos || []) tr.push({ type: 'Feature', id: 5000 + k++, properties: { id: x.id, via: x.via, estado: 'pesado', lento: 1 }, geometry: { type: 'LineString', coordinates: l.linha.map(([la, lo]) => [lo, la]) } });
    });
  }
  mapa.getSource('areia').setData({ type: 'FeatureCollection', features: cfg.camada === 'transito' ? [] : areia });
  mapa.getSource('calor').setData({ type: 'FeatureCollection', features: calor });
  mapa.getSource('rotulo').setData({ type: 'FeatureCollection', features: cfg.camada === 'transito' || cfg.modo === 'transito' ? [] : rotulo });
  mapa.getSource('transito').setData({ type: 'FeatureCollection', features: tr });
  // na tela de trânsito, as praias somem e só as vias contam
  const mostrarCalor = cfg.camada !== 'transito' && cfg.modo !== 'transito' && cfg.modo !== 'praia';
  for (const n of ['baixa', 'media', 'alta']) mapa.setLayoutProperty(`calor-${n}`, 'visibility', mostrarCalor ? 'visible' : 'none');
  // card pequeno do painel: só os nomes das praias mais procuradas, sem cidades por cima
  mapa.setFilter('praia-nome', cfg.modo === 'mini' ? ['>=', ['get', 'pop'], 0.85] : null);
  mapa.setLayoutProperty('nome-cidade', 'visibility', cfg.modo === 'mini' ? 'none' : 'visible');
  atualizarHoraUI();
}

// ---------- enquadramento ----------
function enquadrar(el, animar) {
  // só mexe na câmera quando o assunto muda; voa se a troca foi na mesma tela, pula direto se a tela é outra
  const chave = `${cfg.vista}|${cfg.praias?.join(',') || ''}`;
  if (chave === vista) return;
  vista = chave;
  const v = cfg.praias && (!cfg.vista || cfg.vista === 'ilha') && cfg.praias.length < PRAIAS.length ? `lista:${cfg.praias.join(',')}` : cfg.vista;
  const b = caixaVista(v, geo);
  const maxZoom = v?.startsWith('praia:') ? 13.6 : 14; // na praia, um pouco de vizinhança para se localizar
  mapa.fitBounds(b, { padding: folga(el), maxZoom, duration: animar ? 950 : 0, essential: true, curve: 1.3 });
}

// ---------- controles por cima do mapa ----------
function marcarRegiao(el, v) {
  el.querySelectorAll('[data-mapa-vista]').forEach((b) => { const on = b.dataset.mapaVista === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function atualizarHoraUI() {
  const el = host?.closest('.mapa-vivo');
  const caixa = el?.querySelector('.mapa-hora');
  if (!caixa) return;
  const h = horaEfetiva(), agora = partesSP().h;
  const entrada = caixa.querySelector('input');
  if (entrada && +entrada.value !== h) entrada.value = h;
  const rot = caixa.querySelector('output');
  const ehAgora = h === Math.min(FECHA, Math.max(ABERTA, agora)) && hora == null;
  if (rot) rot.innerHTML = ehAgora && agora >= ABERTA && agora <= FECHA ? `<b>${t('Ahora')}</b> · ${hh(h)}` : `<b>${t('Hoy')}</b> · ${hh(h)}`;
  caixa.querySelector('[data-mapa-agora]')?.toggleAttribute('hidden', hora == null);
  caixa.style.setProperty('--p', `${((h - ABERTA) / (FECHA - ABERTA)) * 100}%`);
}

function ligarControles(el) {
  if (el.dataset.ligado) return;
  el.dataset.ligado = '1';
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !el.contains(b)) return;
    if (b.dataset.mapaVista) {
      cfg.vista = b.dataset.mapaVista; if (ctx.ui) ctx.ui.vistaMapa = cfg.vista;
      marcarRegiao(el, cfg.vista); fecharPop(); enquadrar(el, true);
    } else if (b.dataset.mapaZoom) {
      mapa.easeTo({ zoom: mapa.getZoom() + (b.dataset.mapaZoom === '+' ? 1 : -1), duration: 280 });
    } else if (b.dataset.mapaAgora !== undefined) {
      hora = null; if (ctx.ui) ctx.ui.horaMapa = null; aplicarDados();
    } else if (b.dataset.mapaEu !== undefined) {
      localizar(el, b);
    }
  });
  el.addEventListener('input', (ev) => {
    if (!ev.target.matches('.mapa-hora input')) return;
    hora = +ev.target.value; if (ctx.ui) ctx.ui.horaMapa = hora;
    fecharPop();
    requestAnimationFrame(aplicarDados);
  });
}

function localizar(el, botao) {
  if (!navigator.geolocation) return;
  botao.classList.add('girando');
  navigator.geolocation.getCurrentPosition((pos) => {
    botao.classList.remove('girando');
    const c = [pos.coords.longitude, pos.coords.latitude];
    mapa.getSource('eu').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c } }] });
    const dentro = c[0] > LIMITE[0][0] && c[0] < LIMITE[1][0] && c[1] > LIMITE[0][1] && c[1] < LIMITE[1][1];
    if (dentro) mapa.flyTo({ center: c, zoom: Math.max(mapa.getZoom(), 13.2), duration: 1100, essential: true });
    else aviso(el, t('Estás fuera de la Isla: el mapa muestra solo Florianópolis.'));
  }, () => { botao.classList.remove('girando'); aviso(el, t('No pudimos ver tu ubicación. Revisá el permiso del navegador.')); }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
}
function aviso(el, txt) {
  let a = el.querySelector('.mapa-aviso');
  if (!a) { a = document.createElement('div'); a.className = 'mapa-aviso vidro'; a.setAttribute('role', 'status'); el.appendChild(a); }
  a.textContent = txt; a.hidden = false;
  clearTimeout(a._t); a._t = setTimeout(() => { a.hidden = true; }, 4200);
}

// ---------- cartão ao tocar ----------
function fecharPop() {
  pop?.remove(); pop = null;
  if (selecionado) { mapa.setFeatureState(selecionado, { sel: false }); selecionado = null; }
}
function selecionar(alvo) {
  if (selecionado) mapa.setFeatureState(selecionado, { sel: false });
  selecionado = alvo; mapa.setFeatureState(alvo, { sel: true });
}
function popPraia(id, lngLat) {
  const p = PRAIAS.find((x) => x.id === id);
  if (!p) return;
  const h = cfg.hora ? horaEfetiva() : partesSP().h;
  const v = estimar(ctx.estado, p, h), n = v > 0 ? nivel(v) : null;
  const html = `<a href="/playa/${p.id}" data-link class="pop-praia">
      <span class="pop-cab"><b>${esc(p.nome)}</b>${n ? `<span class="lot ${n}">${t(NIVEL[n])}</span>` : ''}</span>
      <small>${esc(tx(REGIOES[p.regiao]))} · ${n ? `${t('Estimación')} ${v}% · ${hh(h)}` : t('Vacía a esta hora')}</small>
      <span class="pop-barra"><i style="width:${Math.max(4, v)}%;background:var(--a-${n || 'baixa'})"></i></span>
      <span class="pop-ver">${t('Ver playa')} →</span></a>`;
  abrirPop(lngLat, html);
  selecionar({ source: 'areia', id });
}
function popVia(f, lngLat) {
  const tr = vias(ctx.estado).find((x) => x.id === f.properties.id);
  if (!tr) return;
  const [cls, rot] = TAG_TRANSITO[tr.estado] || TAG_TRANSITO.livre;
  const onde = tr.de && tr.para ? `${esc(tn(tr.de))} → ${esc(tn(tr.para))}` : tr.bairro ? esc(tr.bairro) : '';
  const num2 = tr.fonte === 'corredor'
    ? `<b>${tr.min}</b> min <i>·</i> ${t('libre')} ${tr.livre_min} min${tr.lentos?.length ? ` <i>·</i> ${tr.lentos.length === 1 ? t('1 punto lento') : t('{n} puntos lentos', { n: tr.lentos.length })}` : ''}`
    : `<b>${tr.vel ?? '–'}</b> km/h <i>·</i> ${t('libre')} ${tr.vel_livre ?? '–'} km/h${tr.atraso_min ? ` <i>·</i> +${tr.atraso_min} min` : ''}`;
  const html = `<div class="pop-via"><span class="pop-cab"><b>${esc(tn(tr.via))}</b><span class="tag ${cls}">${t(rot)}</span></span>
      <small>${[onde, `${num(tr.km)} km`].filter(Boolean).join(' · ')}</small>
      <span class="pop-num">${num2}</span></div>`;
  abrirPop(lngLat, html);
  selecionar({ source: 'transito', id: f.id });
}
function abrirPop(lngLat, html) {
  pop?.remove();
  pop = new Popup({ closeButton: false, offset: 14, maxWidth: '270px', className: 'mapa-pop', focusAfterOpen: false }).setLngLat(lngLat).setHTML(html).addTo(mapa);
}

// ---------- criação e troca de tema ----------
function criar(el) {
  host = document.createElement('div');
  host.className = 'mapa-gl';
  el.querySelector('.mapa-slot').appendChild(host);
  tema = temaAgora();
  mapa = new MapaGL({
    container: host, style: estilo(tema, cores()),
    bounds: ILHA, fitBoundsOptions: { padding: 20 }, maxBounds: LIMITE, minZoom: 7.8, maxZoom: 17.5,
    attributionControl: false, trackResize: false, renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    pixelRatio: Math.min(devicePixelRatio || 1, 2), fadeDuration: 180, maxTileCacheSize: 160, refreshExpiredTiles: false,
    locale: {
      'AttributionControl.ToggleAttribution': t('Créditos del mapa'),
      'CooperativeGesturesHandler.WindowsHelpText': t('Usá Ctrl + rueda del mouse para hacer zoom en el mapa'),
      'CooperativeGesturesHandler.MacHelpText': t('Usá ⌘ + rueda del mouse para hacer zoom en el mapa'),
      'CooperativeGesturesHandler.MobileHelpText': t('Usá dos dedos para mover el mapa'),
    },
  });
  if (import.meta.env.DEV) window.__mapa = mapa;
  mapa.touchZoomRotate.disableRotation();
  mapa.keyboard.disableRotation?.();
  mapa.addControl(new AttributionControl({ compact: true }), 'bottom-right');
  mapa.on('load', () => {
    pronto = true;
    // créditos começam recolhidos no (i): o MapLibre abre expandido e cobre a legenda
    host.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    const f = aoPronto; aoPronto = null;
    if (f) f(); else aplicarDados();
    host.closest('.mapa-vivo')?.classList.add('pronto');
  });
  const clicavel = ['praia-ponto', 'praia-nome', 'areia-fill', 'transito', 'transito-lento'];
  mapa.on('click', (ev) => {
    if (!cfg.interativo) return;
    const f = mapa.queryRenderedFeatures(ev.point, { layers: clicavel }).sort((a, b) => clicavel.indexOf(a.layer.id) - clicavel.indexOf(b.layer.id))[0];
    if (!f) { fecharPop(); return; }
    if (f.layer.id === 'transito' || f.layer.id === 'transito-lento') popVia(f, ev.lngLat);
    else popPraia(f.properties.id, f.layer.id === 'areia-fill' ? ev.lngLat : f.geometry.coordinates);
  });
  for (const l of clicavel) {
    mapa.on('mouseenter', l, () => { if (cfg.interativo) mapa.getCanvas().style.cursor = 'pointer'; });
    mapa.on('mouseleave', l, () => { mapa.getCanvas().style.cursor = ''; });
  }
  addEventListener('resize', () => { if (host?.isConnected) mapa.resize(); }, { passive: true });
  mapa.on('error', (e) => { if (import.meta.env.DEV) console.warn('[mapa]', e.error?.message || e); });
}

function aplicarInteracao() {
  const on = !!cfg.interativo;
  for (const h of ['dragPan', 'scrollZoom', 'touchZoomRotate', 'doubleClickZoom', 'keyboard', 'boxZoom']) mapa[h][on ? 'enable' : 'disable']();
  if (on) mapa.touchZoomRotate.disableRotation();
  // no celular, rolar a página com um dedo não pode virar arrasto do mapa embutido (detalhe da praia)
  mapa.cooperativeGestures?.[cfg.cooperativo ? 'enable' : 'disable']?.();
}

// ---------- entrada ----------
export async function montar(el, novoCfg, novoCtx) {
  cfg = novoCfg; ctx = novoCtx;
  hora = cfg.hora ? (ctx.ui?.horaMapa ?? null) : null;
  if (ctx.ui?.vistaMapa && cfg.regioes) cfg.vista = ctx.ui.vistaMapa;
  await carregarGeo();
  if (!el.isConnected) return; // a pessoa já saiu da tela
  fecharPop();
  if (!mapa) criar(el);
  else {
    el.querySelector('.mapa-slot').appendChild(host);
    mapa.resize();
    if (pronto) el.classList.add('pronto');
    const tNovo = temaAgora();
    if (tNovo !== tema) {
      tema = tNovo; pronto = false;
      mapa.once('style.load', () => { pronto = true; const f = aoPronto; aoPronto = null; if (f) f(); else aplicarDados(); });
      mapa.setStyle(estilo(tema, cores()), { diff: false });
    }
  }
  ligarControles(el);
  if (cfg.regioes) marcarRegiao(el, cfg.vista || 'ilha');
  aplicarInteracao();
  const mesmaTela = rota === location.pathname;
  rota = location.pathname;
  const fazer = () => { aplicarDados(); enquadrar(el, mesmaTela); };
  if (pronto) fazer(); else aoPronto = fazer;
}