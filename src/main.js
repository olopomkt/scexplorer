// SC Explorer — casca do app: roteador, barra lateral (computador), abas (celular), idioma, tema e dados.
// 1º import: guarda o beforeinstallprompt o quanto antes (antes do login e de qualquer tela) para o botão Instalar.
import './dados/instalar.js';
import './estilo/app.css';
import './estilo/novo.css';
import './estilo/ux.css';
import sprite from './sprite.svg?raw';
import { t, LANG } from './i18n.js';
import { prefs, salvarIdioma, salvarTema, alternarFav, salvarAviso, salvarCidadesAviso, salvarSilencio, temaEfetivo, aoMudarTemaDoAparelho, salvarEscolha, alternarLugarFav, alternarMeuDia, moverMeuDia, adicionarMeuDia, salvarViagem, concluirViagem } from './prefs.js';
import { meuDia } from './telas/meudia.js';
import { sincronizarPush } from './dados/push.js';
import { agora } from './telas/agora.js';
import { sos, dinheiro, guia } from './telas/guias.js';
import { hablar } from './telas/hablar.js';
import { colectivo } from './telas/colectivo.js';
import { ic, esc } from './ui.js';
import { carregarEstado } from './dados/estado.js';
import { climaLocal } from './dados/clima-local.js';
import { montarMapa } from './mapa.js';
import { inicio } from './telas/inicio.js';
import { praias, praiaDetalhe, mapaOc } from './telas/praias.js';
import { transito } from './telas/transito.js';
import { clima } from './telas/clima.js';
import { roteiros, chuva } from './telas/roteiros.js';
import { dicas } from './telas/dicas.js';
import { avisos } from './telas/avisos.js';
import { explorar, lugarDetalhe } from './telas/explorar.js';
import { perfil, boasVindas, configPerfil } from './telas/perfil.js';
import { entrar, olvide, novaClave, criarClave, verificar, dispositivos, passe, minhaConta } from './telas/conta.js';
import { suporte } from './telas/suporte.js';
import { conta, iniciarConta, conferirConta, temAcesso, ehAdmin, EXIGIR_PASSE, sincronizarIdiomaConta } from './dados/conta.js';
import { loja, produtoTela, leitor } from './telas/loja.js';
import { abrirTutorial, tutorialPendente } from './telas/tutorial.js';
import { ligarInstalar } from './telas/instalar.js';
import { registrarSW } from './dados/atualizacao.js';
import { iniciarCidade, nomeLugar } from './dados/cidade.js';
import { hub } from './telas/hub.js';
import './estilo/conta.css';
import './estilo/onda2.css';
import './estilo/onda3.css';
import './estilo/avisos.css';
import { ligarPainelAvisos, painelAposRender } from './telas/painel-avisos.js';
import { meusDados, encuesta } from './telas/metricas.js';
import { carregarMetricas, adiar } from './dados/metricas.js';
import './estilo/metricas.css';
import './estilo/cena.css';
import { ligarCenas } from './telas/cena.js';
import { naoLidos } from './dados/avisos-locais.js';

document.body.insertAdjacentHTML('afterbegin', sprite);

// Links curtos dos e-mails (/#entrar, /#soporte…) viram rota de verdade antes do primeiro desenho.
// (O retorno do Supabase com #access_token=… não é tocado: a biblioteca lê esse hash.)
{
  const ALIAS = { '#entrar': '/entrar', '#soporte': '/soporte', '#cuenta': '/cuenta', '#olvide': '/olvide-clave', '#pase': '/pase', '#instalar': '/perfil#instalar' };
  const a = ALIAS[location.hash];
  if (a && (location.pathname === '/' || location.pathname === '')) history.replaceState(null, '', a);
  // Volta do checkout de extras da landing: /#loja?ok=<guia>&sid=… (pago) ou /#loja (cancelado)
  const loja = /^#loja(?:\?(.*))?$/.exec(location.hash);
  if (loja) {
    const q = new URLSearchParams(loja[1] || ''), ok = q.get('ok'), sid = q.get('sid');
    // sid = id da sessão do Stripe: vira o eventID do Purchase do pixel (dedup com a API de Conversões da landing)
    const comSid = /^cs_(?:test|live)_[A-Za-z0-9]{10,200}$/.test(sid || '') ? `&sid=${sid}` : '';
    history.replaceState(null, '', ok && /^[a-z0-9-]{2,40}$/.test(ok) ? `/guias-premium/${ok}?compra=ok${comSid}` : '/guias-premium');
  }
}

// Telas unificadas (um item de menu, abas dentro; src/telas/hub.js). A 1ª aba é a tela que já morava na rota.
const T_TRANSITO = hub('/transito', 'Tránsito y colectivos', [['vias', 'Tránsito', transito], ['colectivos', 'Colectivos', colectivo]]);
const T_EXPLORAR = hub('/explorar', 'Explorar', [['lugares', 'Lugares', explorar], ['itinerarios', 'Itinerarios', roteiros]], { voltar: false });
const T_MI_DIA = hub('/mi-dia', 'Mi día', [['plan', 'Mi plan', meuDia], ['lluvia', 'Día de lluvia', chuva]]);
const T_CONSEJOS = hub('/consejos', 'Consejos y guía', [['consejos', 'Consejos', dicas], ['guia', 'Guía práctica', guia]]);
// Rotas antigas → tela nova já na aba certa (tutorial, avisos no celular, landing e favoritos seguem funcionando).
// Os parâmetros da URL antiga vão junto (ex.: /guia?sec=frases → /consejos?aba=guia&sec=frases).
const REDIRECIONA = { '/colectivo': '/transito?aba=colectivos', '/itinerarios': '/explorar?aba=itinerarios', '/lluvia': '/mi-dia?aba=lluvia', '/guia': '/consejos?aba=guia' };

const ROTAS = [
  ['/', inicio, 'Inicio'], ['/bienvenida', boasVindas, 'Bienvenida'], ['/playas', praias, 'Playas'], ['/playa/:id', praiaDetalhe, 'Playa'],
  ['/mapa', mapaOc, 'Mapa de ocupación'], ['/transito', T_TRANSITO, 'Tránsito y colectivos'], ['/clima', clima, 'Clima y mar'], ['/mar', clima, 'Clima y mar'],
  ['/consejos', T_CONSEJOS, 'Consejos y guía'],
  ['/avisos', avisos, 'Avisos'], ['/explorar', T_EXPLORAR, 'Explorar'], ['/perfil', perfil, 'Perfil'],
  ['/ahora', agora, '¿Adónde voy ahora?'], ['/lugar/:id', lugarDetalhe, 'Explorar'], ['/mi-dia', T_MI_DIA, 'Mi día'], ['/sos', sos, 'SOS y seguridad'], ['/dinero', dinheiro, 'Dinero y cambio'],
  ['/mi-perfil', configPerfil, 'Tu perfil de viaje'], ['/hablar', hablar, 'Hablá en portugués'],
  ['/entrar', entrar, 'Entrar'], ['/olvide-clave', olvide, 'Recuperá tu contraseña'], ['/nueva-clave', novaClave, 'Contraseña nueva'],
  ['/crear-clave', criarClave, 'Creá tu contraseña'], ['/verificar', verificar, 'Confirmando…'], ['/dispositivos', dispositivos, 'Tus celulares'],
  ['/pase', passe, 'Tu pase'], ['/cuenta', minhaConta, 'Mi cuenta'], ['/soporte', suporte, 'Central de ayuda'],
  ['/mis-datos', meusDados, 'Sobre vos'], ['/encuesta', encuesta, 'Encuesta de fin de viaje'],
  ['/guias-premium', loja, 'Guías premium'], ['/guias-premium/:id', produtoTela, 'Guías premium'], ['/guias-premium/:id/leer', leitor, 'Guías premium'],
];
// Rotas que abrem SEM sessão (entrar, recuperar a senha, links dos e-mails e a central de ayuda, que não mostra dado do app).
const LIVRES = new Set(['/entrar', '/olvide-clave', '/nueva-clave', '/crear-clave', '/verificar', '/soporte']);
// Rotas que pedem sessão mas não passe (ver o passe, comprar, cuidar da conta e dos celulares).
const SO_CONTA = new Set(['/pase', '/cuenta', '/dispositivos', '/mis-datos', '/encuesta']); // /encuesta e /mis-datos: também depois do fim do passe
const SENHA = new Set(['/crear-clave', '/nueva-clave']);
// "Hablar" no meio da barra (destaque); Avisos segue no sino do painel e no menu
const ABAS = [['/', 'casa', 'Inicio'], ['/mapa', 'mapa', 'Mapa'], ['/hablar', 'fala', 'Hablar'], ['/explorar', 'bussola', 'Explorar'], ['/perfil', 'pessoa', 'Perfil']];
const MENU = [['/', 'casa', 'Panel principal'], ['/ahora', 'alvo', '¿Adónde voy ahora?'], ['/hablar', 'fala', 'Hablá en portugués'], ['/playas', 'guarda', 'Playas'], ['/clima', 'sol', 'Clima y mar'], ['/transito', 'carro', 'Tránsito y colectivos'], ['/mapa', 'chama', 'Mapa de ocupación'],
  ['/explorar', 'bussola', 'Explorar e itinerarios'], ['/mi-dia', 'calendario', 'Mi día y lluvia'], ['/consejos', 'lampada', 'Consejos y guía'],
  ['/dinero', 'carteira', 'Dinero y cambio'], ['/sos', 'saude', 'SOS y seguridad'], ['/guias-premium', 'sacola', 'Guías premium'], ['/avisos', 'sino', 'Avisos'], ['/perfil', 'pessoa', 'Perfil'], ['/?tutorial=1', 'info', 'Ver tutorial']];

const app = document.getElementById('app');
const mqDesk = matchMedia('(min-width: 1024px)');
let estado = null;
const uiPorRota = new Map();

function achar(caminho) {
  for (const [padrao, tela, nome] of ROTAS) {
    const p = padrao.split('/'), c = caminho.split('/');
    if (p.length !== c.length) continue;
    const params = {};
    if (p.every((s, i) => (s.startsWith(':') ? ((params[s.slice(1)] = decodeURIComponent(c[i])), true) : s === c[i]))) return { tela, nome, params };
  }
  return null; // rota inexistente: render() troca a URL por / (antes mostrava o Início com a URL errada)
}
const ativo = (rota, caminho) => (rota === '/' ? caminho === '/' : caminho === rota || caminho.startsWith(`${rota}/`) || (rota === '/playas' && caminho.startsWith('/playa/')) || (rota === '/explorar' && caminho.startsWith('/lugar/')));

function casca(caminho) {
  const nAvisos = naoLidos(climaLocal(estado)); // não lidos (zera ao abrir o painel do sino ou a tela Avisos)
  return `
  <aside class="lat" aria-label="${t('Menú')}">
    <a href="/" data-link class="lock"><svg class="so-e" viewBox="0 0 128 72" aria-hidden="true"><use href="#marca"/></svg><svg class="so-c" viewBox="0 0 128 72" aria-hidden="true"><use href="#marca-c"/></svg><span class="wm"><b>SC</b> Explorer</span><span class="sub">${esc(nomeLugar())} · ${t('Litoral SC')}</span></a>
    <nav class="menu">${MENU.map(([r, i, n]) => `<a href="${r}" data-link class="${ativo(r, caminho) ? 'on' : ''}"${ativo(r, caminho) ? ' aria-current="page"' : ''}>${ic(i)}${t(n)}${r === '/avisos' && nAvisos ? `<span class="cont cont-avisos">${nAvisos}</span>` : ''}</a>`).join('')}</nav>
    <div class="leve vidro">${ic('celular', 'grad', 'width:28px;height:28px')}<b>${t('Llevalo en tu celular')}</b><p>${t('Abrí el enlace en el celular y tocá "Agregar a inicio". Funciona como una app, incluso sin señal.')}</p><code>${location.host}</code></div>
    <a href="${conta.usuario ? '/cuenta' : '/entrar'}" data-link class="lat-conta${caminho === '/cuenta' || caminho === '/entrar' ? ' on' : ''}">${ic('pessoa')}<span>${conta.usuario ? esc(conta.usuario.email) : t('Entrar')}</span></a>
  </aside>
  <main id="tela" tabindex="-1"></main>
  <nav class="abas" aria-label="${t('Secciones')}">${ABAS.map(([r, i, n]) => `<a href="${r}" data-link class="aba${ativo(r, caminho) ? ' on' : ''}"${ativo(r, caminho) ? ' aria-current="page"' : ''}>${ic(i)}${t(n)}${r === '/avisos' && nAvisos ? '<i class="ponto"></i>' : ''}</a>`).join('')}</nav>`;
}

function aplicarTema() {
  const claro = temaEfetivo() === 'claro';
  app.classList.toggle('claro', claro);
  document.documentElement.dataset.theme = claro ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', claro ? '#F3EFE7' : '#050D18');
  document.documentElement.lang = LANG[prefs.idioma];
}

// Para onde a conta manda antes de qualquer tela: senha provisória → "Creá tu contraseña" (não dá para pular nem
// pela URL). Trava (LIGADA por padrão): sem sessão → entrar; 5º aparelho → escolher; sem passe (e sem papel admin) → /pase.
// Enquanto a conta não responde ('espera') nenhuma tela do app é desenhada: só "Cargando…".
function desvio(caminho) {
  if (conta.usuario && conta.trocarSenha && !SENHA.has(caminho)) return '/crear-clave';
  if (!EXIGIR_PASSE || LIVRES.has(caminho)) return null;
  if (!conta.pronta) return 'espera';
  if (!conta.usuario) return `/entrar?volver=${encodeURIComponent(caminho)}`;
  if (conta.aparelho.estado === 'limite' && !ehAdmin()) return caminho === '/dispositivos' ? null : '/dispositivos';
  if (SO_CONTA.has(caminho)) return null;
  if (!temAcesso()) return '/pase';
  return null;
}
const liberado = () => !EXIGIR_PASSE || temAcesso();

// Foco depois do redesenho (P1-9): o app troca o HTML inteiro a cada toque; guarda a "assinatura" do elemento
// focado (data-* + valor) e devolve o foco a ele, para teclado e leitor de tela não voltarem ao topo.
function assinaturaFoco() {
  const a = document.activeElement;
  if (!a || a === document.body || !app.contains(a) || a.id === 'tela') return null;
  if (a.id) return `#${CSS.escape(a.id)}`;
  const ds = Object.entries(a.dataset || {});
  if (!ds.length) return null;
  return a.tagName.toLowerCase() + ds.map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}="${CSS.escape(v)}"]`).join('');
}

// Estado de tela (filtros, abas internas) por rota; nas telas unificadas, por rota + aba (cada aba guarda o seu).
function chaveUi() {
  const c = location.pathname.replace(/\/+$/, '') || '/';
  const aba = new URLSearchParams(location.search).get('aba');
  return aba && achar(c)?.tela.hub ? `${c}?aba=${aba}` : c;
}

let telaAtual = null, desenhouEspera = false;
function render({ manterScroll = false } = {}) {
  let caminho = location.pathname.replace(/\/+$/, '') || '/';
  if (REDIRECIONA[caminho]) { // rota antiga → tela unificada na aba certa, com os parâmetros que a URL já tinha
    const u = new URL(REDIRECIONA[caminho], location.origin);
    for (const [k, v] of new URLSearchParams(location.search)) if (!u.searchParams.has(k)) u.searchParams.set(k, v);
    history.replaceState(history.state, '', u.pathname + u.search + location.hash);
    caminho = u.pathname;
  }
  if (!achar(caminho)) { history.replaceState(null, '', '/'); caminho = '/'; }
  if (!prefs.jaEscolheu && caminho === '/' && (!EXIGIR_PASSE || temAcesso())) { history.replaceState(null, '', '/bienvenida'); caminho = '/bienvenida'; }
  const d = desvio(caminho);
  if (d && d !== 'espera') { history.replaceState(null, '', d); caminho = d.split('?')[0]; }
  const { tela, nome, params } = achar(caminho);
  const foco = manterScroll ? assinaturaFoco() : null;
  telaAtual = tela;
  const chave = chaveUi();
  if (!uiPorRota.has(chave)) uiPorRota.set(chave, {});
  const ctx = { estado: climaLocal(estado), params, query: new URLSearchParams(location.search), ui: uiPorRota.get(chave), desktop: mqDesk.matches };
  const y = window.scrollY;
  aplicarTema();
  const classe = tela.hub ? tela.classeDe(ctx.query) : tela.classe || '';
  app.className = `app${app.classList.contains('claro') ? ' claro' : ''} ${classe} ${ctx.desktop ? 'desk' : 'cel'}${manterScroll ? '' : ' entra'}`.trim();
  app.innerHTML = casca(caminho);
  const main = app.querySelector('#tela');
  const pode = (estado || tela.semEstado) && d !== 'espera';
  desenhouEspera = !pode; // tela de formulário desenhada como "Cargando…" precisa redesenhar quando a conta chegar
  main.innerHTML = pode ? tela.render(ctx)
    : estadoFalhou && d !== 'espera' ? `<div class="sem-dados" role="status">${ic('alerta')}<h2>${t('Sin datos en vivo ahora')}</h2><p>${t('No pudimos traer clima, mar y tránsito. Las guías, Hablar y tu cuenta siguen funcionando.')}</p><button type="button" class="btn-pri" data-recarregar>${ic('atualizar')}${t('Probar de nuevo')}</button></div>`
      : `<div class="carregando" role="status">${ic('atualizar')}<span>${t('Cargando…')}</span></div>`;
  document.title = caminho === '/' ? `SC Explorer · ${nomeLugar()}` : `${t(nome)} · SC Explorer`;
  if (pode) { tela.depois?.(main, ctx); if (estado) montarMapa(main, ctx); ligarCenas(main); }
  painelAposRender(); // painel do sino: fecha se trocou de tela, redesenha aberto se é a mesma
  // âncoras de seção vindas de link (#instalar; #ajustes-avisos da tela Avisos e das notificações)
  // (só na chegada: redesenho que mantém o scroll, como ligar um interruptor, não pula de volta para a âncora)
  const ancora = !manterScroll && ['#instalar', '#ajustes-avisos'].includes(location.hash) && main.querySelector(location.hash);
  if (ancora) ancora.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, manterScroll ? y : 0);
  if (foco) app.querySelector(foco)?.focus({ preventScroll: true });
  // Tutorial: "Ver tutorial" (/?tutorial=1) ou a 1ª abertura depois do login, só com o app liberado.
  if (pode && liberado() && !LIVRES.has(caminho) && !SO_CONTA.has(caminho) && caminho !== '/bienvenida' && caminho !== '/mi-perfil') {
    const pedido = ctx.query.get('tutorial') === '1';
    if (pedido) history.replaceState(history.state, '', location.pathname);
    if (pedido || tutorialPendente()) abrirTutorial();
  }
}

function ir(url, { substituir = false } = {}) {
  const u = new URL(url, location.origin);
  if (u.origin !== location.origin) { location.href = url; return; }
  if (u.pathname !== location.pathname) { // estado novo para a rota de destino (e para todas as abas dela)
    const p = u.pathname.replace(/\/+$/, '') || '/';
    for (const k of [...uiPorRota.keys()]) if (k === p || k.startsWith(`${p}?aba=`)) uiPorRota.delete(k);
  }
  history[substituir ? 'replaceState' : 'pushState']({ app: true }, '', u.pathname + u.search + u.hash);
  render();
  app.querySelector('#tela')?.focus({ preventScroll: true });
}

app.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[data-link]');
  if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) { ev.preventDefault(); ir(a.getAttribute('href')); return; }
  const b = ev.target.closest('button');
  if (!b) return;
  const ui = uiPorRota.get(chaveUi()) || {};
  if (b.dataset.voltar !== undefined) { history.state?.app ? history.back() : ir('/', { substituir: true }); }
  else if (b.dataset.seg) { ui[b.dataset.seg] = b.dataset.v; salvarEscolha(b.dataset.seg, b.dataset.v); render({ manterScroll: true }); }
  else if (b.dataset.chip) { ui[b.dataset.chip] = b.dataset.v; salvarEscolha(b.dataset.chip, b.dataset.v); render({ manterScroll: true }); }
  else if (b.dataset.compartilhar) { compartilhar(b.dataset.titulo || 'SC Explorer', new URL(b.dataset.compartilhar, location.origin).href, b.dataset.texto); }
  else if (b.dataset.favLugar) { alternarLugarFav(b.dataset.favLugar); render({ manterScroll: true }); }
  else if (b.dataset.meuDia) { alternarMeuDia(b.dataset.meuDia); render({ manterScroll: true }); }
  else if (b.dataset.meuDiaVarios) { adicionarMeuDia(b.dataset.meuDiaVarios.split(',')); ir('/mi-dia'); } // aba "Mi plan"
  else if (b.dataset.mover) { moverMeuDia(b.dataset.mover, +b.dataset.passo); render({ manterScroll: true }); }
  else if (b.dataset.setIdioma) { salvarIdioma(b.dataset.setIdioma); sincronizarPush(); sincronizarIdiomaConta(); render({ manterScroll: true }); }
  else if (b.dataset.setTema) { salvarTema(b.dataset.setTema); render({ manterScroll: true }); }
  else if (b.dataset.cicloIdioma !== undefined) { const o = ['es', 'pt', 'en']; salvarIdioma(o[(o.indexOf(prefs.idioma) + 1) % 3]); sincronizarPush(); sincronizarIdiomaConta(); render({ manterScroll: true }); }
  else if (b.dataset.recarregar !== undefined) { estadoFalhou = false; render({ manterScroll: true }); atualizar(); }
  else if (b.dataset.fav) { alternarFav(b.dataset.fav); render({ manterScroll: true }); }
  else if (b.dataset.aviso) { salvarAviso(b.dataset.aviso, prefs.avisos[b.dataset.aviso] === false); sincronizarPush(); render({ manterScroll: true }); }
  else if (b.dataset.avisoCidade) { // trânsito no celular: "todas" = a Grande Florianópolis (padrão), ou liga/desliga uma cidade
    const c = b.dataset.avisoCidade, atual = prefs.avisoCidades;
    const l = c === 'todas' ? null : !atual ? [c] : atual.includes(c) ? atual.filter((x) => x !== c) : [...atual, c];
    salvarCidadesAviso(l); sincronizarPush(); render({ manterScroll: true });
  }
  else if (b.dataset.avisoSilencio !== undefined) { salvarSilencio(!prefs.avisoSilencio); sincronizarPush(); render({ manterScroll: true }); }
  else if (b.dataset.comecar !== undefined) { salvarIdioma(prefs.idioma); if (!prefs.tema) salvarTema('escuro'); ir(prefs.viagem?.feito ? '/' : '/mi-perfil?paso=1', { substituir: true }); }
  else if (b.dataset.pv) { salvarViagem(b.dataset.pv, b.dataset.v, b.dataset.multi !== undefined); render({ manterScroll: true }); }
  else if (b.dataset.pvFim) { concluirViagem(); ir(b.dataset.pvFim, { substituir: true }); }
  else if (b.dataset.adiarConvite) { adiar(b.dataset.adiarConvite, b.dataset.adiarConvite === 'pesquisa' ? 1 : 30); render({ manterScroll: true }); } // convite do Início: "Ahora no"
});

// Compartilhar: menu nativo do celular (Web Share) e, sem ele, WhatsApp com o link.
async function compartilhar(titulo, url, texto = '') {
  const msg = `${titulo}${texto ? ` · ${texto}` : ''}`;
  if (navigator.share) { try { await navigator.share({ title: titulo, text: msg, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${msg}\n${url}`)}`, '_blank', 'noopener');
}

let espera;
app.addEventListener('input', (ev) => {
  if (!ev.target.matches('[data-busca]')) return;
  const ui = uiPorRota.get(chaveUi()) || {};
  ui.busca = ev.target.value;
  clearTimeout(espera);
  espera = setTimeout(() => render({ manterScroll: true }), 180);
});

addEventListener('popstate', () => render());
// Telas pedem novo desenho (ex.: localização chegou). A troca de cidade (dados/cidade.js) nunca apaga formulário em digitação.
app.addEventListener('sce-render', (e) => {
  if (e.detail?.cidade && telaAtual?.formulario) return;
  if (e.detail?.metricas && telaAtual?.formulario && !desenhouEspera && !app.querySelector('#tela > .carregando')) return; // métricas chegaram: só redesenha formulário que ainda está em "Cargando…"
  render({ manterScroll: true });
});
mqDesk.addEventListener?.('change', () => render({ manterScroll: true }));
aoMudarTemaDoAparelho(() => render({ manterScroll: true }));

// Conta: telas que mostram a conta se redesenham quando ela muda; formulário nunca é apagado no meio da digitação.
// Desvio novo (senha provisória, trava do passe) sempre redesenha.
addEventListener('sce-conta', () => {
  const caminho = location.pathname.replace(/\/+$/, '') || '/';
  const d = desvio(caminho);
  if ((d && d !== 'espera') || desenhouEspera || telaAtual?.usaConta || (EXIGIR_PASSE && !telaAtual?.formulario)) render({ manterScroll: true });
  if (liberado() && !estado && !buscando) atualizar(); // o estado só desce com o app liberado
  if (conta.pronta) carregarMetricas(); // perfil e pesquisa da conta (1x por conta; relê se o passe mudar de fase)
});
addEventListener('sce-ir', (e) => ir(e.detail));
addEventListener('sce-instalar', () => { if (!telaAtual?.formulario) render({ manterScroll: true }); });
// Toque na notificação com o app aberto: o service worker pede a tela; o app confirma ('aberto') e troca sem recarregar.
// Estado de tela da rota de destino é zerado, para os filtros da URL (?cidade=, ?modo=, ?aba=) valerem.
navigator.serviceWorker?.addEventListener('message', (e) => {
  if (e.data?.tipo !== 'abrir' || !e.data.url) return;
  e.source?.postMessage?.({ tipo: 'aberto', id: e.data.id });
  const u = new URL(e.data.url, location.origin);
  if (u.origin !== location.origin) return;
  const p = u.pathname.replace(/\/+$/, '') || '/';
  for (const k of [...uiPorRota.keys()]) if (k === p || k.startsWith(`${p}?aba=`)) uiPorRota.delete(k);
  ir(u.pathname + u.search + u.hash);
});
ligarPainelAvisos(app, () => climaLocal(estado));
ligarInstalar(app, () => render({ manterScroll: true }));

// Estado ao vivo (clima, mar, trânsito): só com sessão e passe (ou admin). Sem isso nada é pedido nem desenhado.
let buscando = false, estadoFalhou = false;
async function atualizar() {
  if (!liberado() || buscando) return;
  buscando = true;
  try { estado = await carregarEstado(); estadoFalhou = !estado; } catch (e) { console.error(e); estadoFalhou = !estado; }
  buscando = false;
  sincronizarPush(); // hospedagem, favoritas ou carro mudaram? a inscrição dos avisos acompanha (sem mudança, não envia)
  if (!telaAtual?.formulario || desenhouEspera) render({ manterScroll: true });
}
addEventListener('sce-saiu', () => { estado = null; uiPorRota.clear(); });
render();
iniciarConta();
iniciarCidade(); // cidade atual só com a localização JÁ permitida: nunca abre o pedido de permissão
setInterval(() => { if (document.visibilityState === 'visible') atualizar(); }, 6 * 60e3);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (estado && Date.now() - new Date(estado.atualizado) > 12 * 60e3) atualizar();
  conferirConta(); // desconectado em outro celular? passe mudou?
});

registrarSW();
// Deploy novo trocou os arquivos com hash e esta aba ainda pede os antigos (404): recarrega UMA vez (auditoria P1-6).
addEventListener('vite:preloadError', (e) => {
  try { if (sessionStorage.getItem('sce-recarregou')) return; sessionStorage.setItem('sce-recarregou', '1'); } catch { return; }
  e.preventDefault(); location.reload();
});
