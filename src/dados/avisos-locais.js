// Avisos neste aparelho: quais já foram vistos (badge do sino) e o histórico dos últimos 3 dias (tela Avisos,
// "Ya pasaron"). Fica só no localStorage, no mesmo jeito de src/prefs.js. Nada inventado: o histórico guarda só
// avisos que o próprio app gerou (src/motor/avisos.js sobre o estado), com título e texto nos 3 idiomas daquele momento.
// Visto = a pessoa abriu o painel do sino ou a tela Avisos com o aviso na lista.
import { prefs } from '../prefs.js';
import { avisos as gerar } from '../motor/avisos.js';

const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v == null ? padrao : JSON.parse(v); } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado ou cheio */ } };
const K_VISTOS = 'sce-avisos-vistos', K_HIST = 'sce-avisos-hist';
const DIAS = 3, MAX_HIST = 40, IDIOMAS = ['es', 'pt', 'en'];

let vistos = ler(K_VISTOS, {}); // chave → quando foi visto (ms)
let hist = ler(K_HIST, []); // [{ chave, cat, icone, cor, rota, oficial, grave, desde, ultimo, txt: { es: [titulo, texto], pt, en } }]
if (!Array.isArray(hist)) hist = [];
let gravadoEm = 0;

function podar() {
  const lim = Date.now() - DIAS * 864e5;
  for (const [k, v] of Object.entries(vistos)) if (v < lim) delete vistos[k];
  hist = hist.filter((h) => h.ultimo >= lim).slice(-MAX_HIST);
}

// Título e texto do aviso nos 3 idiomas: gera a lista de novo com cada idioma (síncrono, só quando surge aviso novo).
function emTresIdiomas(estado) {
  const l0 = prefs.idioma, out = {};
  try {
    for (const l of IDIOMAS) { prefs.idioma = l; for (const a of gerar(estado)) (out[a.chave] ||= {})[l] = [a.titulo, a.texto]; }
  } finally { prefs.idioma = l0; }
  return out;
}

function registrar(estado, lista) {
  const agora = Date.now();
  const novos = lista.filter((a) => !hist.some((h) => h.chave === a.chave));
  const txt = novos.length ? emTresIdiomas(estado) : {};
  for (const a of lista) {
    const h = hist.find((x) => x.chave === a.chave);
    if (h) { h.ultimo = agora; continue; }
    hist.push({ chave: a.chave, cat: a.cat, icone: a.icone, cor: a.cor, rota: a.rota || null, oficial: !!a.oficial, grave: !!a.grave, desde: a.desde || new Date(agora).toISOString(), ultimo: agora, txt: txt[a.chave] || { [prefs.idioma]: [a.titulo, a.texto] } });
  }
  // grava se entrou aviso novo ou a cada 5 min (o "último visto" decide quando o aviso passou)
  if (novos.length || agora - gravadoEm > 5 * 60e3) { podar(); gravar(K_HIST, hist); gravadoEm = agora; }
}

// Avisos de agora (com `lido`), já registrados no histórico. Cache curto: o casca, o sino e o painel pedem a mesma lista.
let cache = { estado: null, assin: '', lista: [] };
export function avisosAgora(estado) {
  if (!estado) return [];
  const assin = `${prefs.idioma}|${JSON.stringify([prefs.avisos, prefs.avisoCidades, prefs.viagem?.base, prefs.favs])}|${Math.floor(Date.now() / 60e3)}`;
  if (cache.estado !== estado || cache.assin !== assin) {
    const lista = gerar(estado).filter((a) => a.chave);
    if (estado.fonte !== 'demo') registrar(estado, lista); // dado de exemplo nunca entra no histórico
    cache = { estado, assin, lista };
  }
  return cache.lista.map((a) => ({ ...a, lido: !!vistos[a.chave] }));
}

// Avisos que já passaram (no histórico e fora da lista de agora), o mais recente primeiro.
export function avisosPassados(estado) {
  if (!estado || estado.fonte === 'demo') return [];
  const agora = new Set(avisosAgora(estado).map((a) => a.chave));
  return hist.filter((h) => !agora.has(h.chave) && prefs.avisos[h.cat] !== false).sort((a, b) => b.ultimo - a.ultimo).map((h) => {
    const [titulo, texto] = h.txt[prefs.idioma] || h.txt.es || Object.values(h.txt)[0] || ['', ''];
    return { ...h, id: h.chave, titulo, texto, passado: true, ate: new Date(h.ultimo).toISOString(), lido: !!vistos[h.chave] };
  });
}

// Vigente primeiro (grave antes), depois os que já passaram; no máximo n (painel do sino).
export function avisosRecentes(estado, n = 5) {
  const ag = avisosAgora(estado).sort((a, b) => (b.grave ? 1 : 0) - (a.grave ? 1 : 0) || Date.parse(b.desde || 0) - Date.parse(a.desde || 0));
  return [...ag, ...avisosPassados(estado)].slice(0, n);
}

export const naoLidos = (estado) => (estado ? [...avisosAgora(estado), ...avisosPassados(estado)].filter((a) => !a.lido).length : 0);

// Abriu o painel ou a tela Avisos: tudo o que está na lista vira visto (o badge zera).
export function marcarVistos(estado) {
  if (!estado) return;
  const agora = Date.now();
  for (const a of [...avisosAgora(estado), ...avisosPassados(estado)]) if (!vistos[a.chave]) vistos[a.chave] = agora;
  podar(); gravar(K_VISTOS, vistos);
}
