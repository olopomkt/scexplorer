// SC Explorer — casca do app: roteador, barra lateral (computador), abas (celular), idioma, tema e dados.
import './estilo/app.css';
import './estilo/novo.css';
import './estilo/ux.css';
import sprite from './sprite.svg?raw';
import { t, LANG } from './i18n.js';
import { prefs, salvarIdioma, salvarTema, alternarFav, salvarAviso, temaEfetivo, aoMudarTemaDoAparelho, salvarEscolha, alternarLugarFav, alternarMeuDia, moverMeuDia, adicionarMeuDia, salvarViagem, concluirViagem } from './prefs.js';
import { meuDia } from './telas/meudia.js';
import { sincronizarPush } from './dados/push.js';
import { agora } from './telas/agora.js';
import { sos, dinheiro, guia } from './telas/guias.js';
import { hablar } from './telas/hablar.js';
import { colectivo } from './telas/colectivo.js';
import { ic, esc } from './ui.js';
import { carregarEstado } from './dados/estado.js';
import { montarMapa } from './mapa.js';
import { avisos as gerarAvisos } from './motor/avisos.js';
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
import { conta, iniciarConta, conferirConta, temAcesso, EXIGIR_PASSE, sincronizarIdiomaConta } from './dados/conta.js';
import { ligarInstalar } from './telas/instalar.js';
import './dados/instalar.js';
import { registrarSW } from './dados/atualizacao.js';
import './estilo/conta.css';

document.body.insertAdjacentHTML('afterbegin', sprite);

// Links curtos dos e-mails (/#entrar, /#soporte…) viram rota de verdade antes do primeiro desenho.
// (O retorno do Supabase com #access_token=… não é tocado: a biblioteca lê esse hash.)
{
  const ALIAS = { '#entrar': '/entrar', '#soporte': '/soporte', '#cuenta': '/cuenta', '#olvide': '/olvide-clave', '#pase': '/pase', '#instalar': '/perfil#instalar' };
  const a = ALIAS[location.hash];
  if (a && (location.pathname === '/' || location.pathname === '')) history.replaceState(null, '', a);
}

const ROTAS = [
  ['/', inicio, 'Inicio'], ['/bienvenida', boasVindas, 'Bienvenida'], ['/playas', praias, 'Playas'], ['/playa/:id', praiaDetalhe, 'Playa'],
  ['/mapa', mapaOc, 'Mapa de ocupación'], ['/transito', transito, 'Tránsito'], ['/clima', clima, 'Clima y mar'], ['/mar', clima, 'Clima y mar'],
  ['/itinerarios', roteiros, 'Itinerarios'], ['/lluvia', chuva, 'Día de lluvia'], ['/consejos', dicas, 'Consejos'],
  ['/avisos', avisos, 'Avisos'], ['/explorar', explorar, 'Explorar'], ['/perfil', perfil, 'Perfil'],
  ['/ahora', agora, '¿Adónde voy ahora?'], ['/lugar/:id', lugarDetalhe, 'Explorar'], ['/mi-dia', meuDia, 'Mi día'], ['/sos', sos, 'SOS y seguridad'], ['/dinero', dinheiro, 'Dinero y cambio'], ['/guia', guia, 'Guía práctica'],
  ['/mi-perfil', configPerfil, 'Tu perfil de viaje'], ['/hablar', hablar, 'Hablá en portugués'], ['/colectivo', colectivo, 'Colectivo'],
  ['/entrar', entrar, 'Entrar'], ['/olvide-clave', olvide, 'Recuperá tu contraseña'], ['/nueva-clave', novaClave, 'Contraseña nueva'],
  ['/crear-clave', criarClave, 'Creá tu contraseña'], ['/verificar', verificar, 'Confirmando…'], ['/dispositivos', dispositivos, 'Tus celulares'],
  ['/pase', passe, 'Tu pase'], ['/cuenta', minhaConta, 'Mi cuenta'], ['/soporte', suporte, 'Central de ayuda'],
];
// Rotas que abrem sem conta nem passe, mesmo com VITE_EXIGIR_PASSE ligado (entrar, suporte, emergências).
const LIVRES = new Set(['/bienvenida', '/entrar', '/olvide-clave', '/nueva-clave', '/crear-clave', '/verificar', '/dispositivos', '/pase', '/cuenta', '/soporte', '/sos']);
const SENHA = new Set(['/crear-clave', '/nueva-clave']);
// "Hablar" no meio da barra (destaque); Avisos segue no sino do painel e no menu
const ABAS = [['/', 'casa', 'Inicio'], ['/mapa', 'mapa', 'Mapa'], ['/hablar', 'fala', 'Hablar'], ['/explorar', 'bussola', 'Explorar'], ['/perfil', 'pessoa', 'Perfil']];
const MENU = [['/', 'casa', 'Panel principal'], ['/ahora', 'alvo', '¿Adónde voy ahora?'], ['/hablar', 'fala', 'Hablá en portugués'], ['/playas', 'guarda', 'Playas'], ['/clima', 'sol', 'Clima y mar'], ['/transito', 'carro', 'Tránsito'], ['/colectivo', 'onibus', 'Colectivo'], ['/mapa', 'chama', 'Mapa de ocupación'],
  ['/itinerarios', 'rota', 'Itinerarios'], ['/mi-dia', 'calendario', 'Mi día'], ['/lluvia', 'chuva', 'Día de lluvia'], ['/explorar', 'bussola', 'Explorar'], ['/consejos', 'lampada', 'Consejos'],
  ['/guia', 'info', 'Guía práctica'], ['/dinero', 'carteira', 'Dinero y cambio'], ['/sos', 'saude', 'SOS y seguridad'], ['/avisos', 'sino', 'Avisos'], ['/perfil', 'pessoa', 'Perfil']];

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
  return { tela: inicio, nome: 'Inicio', params: {} };
}
const ativo = (rota, caminho) => (rota === '/' ? caminho === '/' : caminho === rota || caminho.startsWith(`${rota}/`) || (rota === '/playas' && caminho.startsWith('/playa/')) || (rota === '/explorar' && caminho.startsWith('/lugar/')));

function casca(caminho) {
  const nAvisos = estado ? gerarAvisos(estado).length : 0;
  return `
  <aside class="lat" aria-label="${t('Menú')}">
    <a href="/" data-link class="lock"><svg class="so-e" viewBox="0 0 128 72" aria-hidden="true"><use href="#marca"/></svg><svg class="so-c" viewBox="0 0 128 72" aria-hidden="true"><use href="#marca-c"/></svg><span class="wm"><b>SC</b> Explorer</span><span class="sub">Florianópolis · ${t('Litoral SC')}</span></a>
    <nav class="menu">${MENU.map(([r, i, n]) => `<a href="${r}" data-link class="${ativo(r, caminho) ? 'on' : ''}"${ativo(r, caminho) ? ' aria-current="page"' : ''}>${ic(i)}${t(n)}${r === '/avisos' && nAvisos ? `<span class="cont">${nAvisos}</span>` : ''}</a>`).join('')}</nav>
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
// pela URL); com VITE_EXIGIR_PASSE: sem conta → entrar, 5º aparelho → escolher, sem passe → /pase.
function desvio(caminho) {
  if (conta.usuario && conta.trocarSenha && !SENHA.has(caminho)) return '/crear-clave';
  if (!EXIGIR_PASSE || LIVRES.has(caminho)) return null;
  if (!conta.pronta) return 'espera';
  if (!conta.usuario) return `/entrar?volver=${encodeURIComponent(caminho)}`;
  if (conta.aparelho.estado === 'limite') return '/dispositivos';
  if (conta.passe.estado === 'indisponivel') return null; // banco sem a migration: não trava ninguém
  if (!temAcesso()) return '/pase';
  return null;
}

let telaAtual = null;
function render({ manterScroll = false } = {}) {
  let caminho = location.pathname.replace(/\/+$/, '') || '/';
  if (!prefs.jaEscolheu && caminho === '/') { history.replaceState(null, '', '/bienvenida'); caminho = '/bienvenida'; }
  const d = desvio(caminho);
  if (d && d !== 'espera') { history.replaceState(null, '', d); caminho = d.split('?')[0]; }
  const { tela, nome, params } = achar(caminho);
  telaAtual = tela;
  if (!uiPorRota.has(caminho)) uiPorRota.set(caminho, {});
  const ctx = { estado, params, query: new URLSearchParams(location.search), ui: uiPorRota.get(caminho), desktop: mqDesk.matches };
  const y = window.scrollY;
  aplicarTema();
  app.className = `app${app.classList.contains('claro') ? ' claro' : ''} ${tela.classe || ''} ${ctx.desktop ? 'desk' : 'cel'}`.trim();
  app.innerHTML = casca(caminho);
  const main = app.querySelector('#tela');
  const pode = (estado || tela.semEstado) && d !== 'espera';
  main.innerHTML = pode ? tela.render(ctx) : `<div class="carregando">${ic('atualizar')}<span>${t('Cargando…')}</span></div>`;
  document.title = caminho === '/' ? 'SC Explorer · Florianópolis' : `${t(nome)} · SC Explorer`;
  if (pode) { tela.depois?.(main, ctx); if (estado) montarMapa(main, ctx); }
  if (location.hash === '#instalar') main.querySelector('#instalar')?.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, manterScroll ? y : 0);
}

function ir(url, { substituir = false } = {}) {
  const u = new URL(url, location.origin);
  if (u.origin !== location.origin) { location.href = url; return; }
  if (u.pathname !== location.pathname) uiPorRota.delete(u.pathname.replace(/\/+$/, '') || '/');
  history[substituir ? 'replaceState' : 'pushState']({ app: true }, '', u.pathname + u.search + u.hash);
  render();
  app.querySelector('#tela')?.focus({ preventScroll: true });
}

app.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[data-link]');
  if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) { ev.preventDefault(); ir(a.getAttribute('href')); return; }
  const b = ev.target.closest('button');
  if (!b) return;
  const ui = uiPorRota.get(location.pathname.replace(/\/+$/, '') || '/') || {};
  if (b.dataset.voltar !== undefined) { history.state?.app ? history.back() : ir('/', { substituir: true }); }
  else if (b.dataset.seg) { ui[b.dataset.seg] = b.dataset.v; salvarEscolha(b.dataset.seg, b.dataset.v); render({ manterScroll: true }); }
  else if (b.dataset.chip) { ui[b.dataset.chip] = b.dataset.v; salvarEscolha(b.dataset.chip, b.dataset.v); render({ manterScroll: true }); }
  else if (b.dataset.compartilhar) { compartilhar(b.dataset.titulo || 'SC Explorer', new URL(b.dataset.compartilhar, location.origin).href, b.dataset.texto); }
  else if (b.dataset.favLugar) { alternarLugarFav(b.dataset.favLugar); render({ manterScroll: true }); }
  else if (b.dataset.meuDia) { alternarMeuDia(b.dataset.meuDia); render({ manterScroll: true }); }
  else if (b.dataset.meuDiaVarios) { adicionarMeuDia(b.dataset.meuDiaVarios.split(',')); ir('/mi-dia'); }
  else if (b.dataset.mover) { moverMeuDia(b.dataset.mover, +b.dataset.passo); render({ manterScroll: true }); }
  else if (b.dataset.setIdioma) { salvarIdioma(b.dataset.setIdioma); sincronizarPush(); sincronizarIdiomaConta(); render({ manterScroll: true }); }
  else if (b.dataset.setTema) { salvarTema(b.dataset.setTema); render({ manterScroll: true }); }
  else if (b.dataset.cicloIdioma !== undefined) { const o = ['es', 'pt', 'en']; salvarIdioma(o[(o.indexOf(prefs.idioma) + 1) % 3]); sincronizarIdiomaConta(); render({ manterScroll: true }); }
  else if (b.dataset.fav) { alternarFav(b.dataset.fav); render({ manterScroll: true }); }
  else if (b.dataset.aviso) { salvarAviso(b.dataset.aviso, prefs.avisos[b.dataset.aviso] === false); sincronizarPush(); render({ manterScroll: true }); }
  else if (b.dataset.comecar !== undefined) { salvarIdioma(prefs.idioma); if (!prefs.tema) salvarTema('escuro'); ir(prefs.viagem?.feito ? '/' : '/mi-perfil?paso=1', { substituir: true }); }
  else if (b.dataset.pv) { salvarViagem(b.dataset.pv, b.dataset.v, b.dataset.multi !== undefined); render({ manterScroll: true }); }
  else if (b.dataset.pvFim) { concluirViagem(); ir(b.dataset.pvFim, { substituir: true }); }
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
  const ui = uiPorRota.get(location.pathname) || {};
  ui.busca = ev.target.value;
  clearTimeout(espera);
  espera = setTimeout(() => render({ manterScroll: true }), 180);
});

addEventListener('popstate', () => render());
app.addEventListener('sce-render', () => render({ manterScroll: true })); // telas pedem novo desenho (ex.: localização chegou)
mqDesk.addEventListener?.('change', () => render({ manterScroll: true }));
aoMudarTemaDoAparelho(() => render({ manterScroll: true }));

// Conta: telas que mostram a conta se redesenham quando ela muda; formulário nunca é apagado no meio da digitação.
// Desvio novo (senha provisória, trava do passe) sempre redesenha.
addEventListener('sce-conta', () => {
  const caminho = location.pathname.replace(/\/+$/, '') || '/';
  const d = desvio(caminho);
  if ((d && d !== 'espera') || telaAtual?.usaConta || (EXIGIR_PASSE && !telaAtual?.formulario)) render({ manterScroll: true });
});
addEventListener('sce-ir', (e) => ir(e.detail));
addEventListener('sce-instalar', () => { if (!telaAtual?.formulario) render({ manterScroll: true }); });
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.tipo === 'abrir' && e.data.url) ir(e.data.url); }); // toque na notificação
ligarInstalar(app, () => render({ manterScroll: true }));

async function atualizar() {
  try { estado = await carregarEstado(); } catch (e) { console.error(e); }
  if (!telaAtual?.formulario) render({ manterScroll: true });
}
render();
atualizar();
iniciarConta();
setInterval(() => { if (document.visibilityState === 'visible') atualizar(); }, 6 * 60e3);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (estado && Date.now() - new Date(estado.atualizado) > 12 * 60e3) atualizar();
  conferirConta(); // desconectado em outro celular? passe mudou?
});

registrarSW();
