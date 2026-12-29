// O que está dificultando a vida do turista AGORA, e a saída pronta para cada caso. Sem DOM: o mesmo motor serve a
// lista de avisos do app (src/motor/avisos.js) e as notificações do celular (api/_lib/push.mjs).
// Fila = tempo da via inteira agora × o normal DAQUELE horário (TomTom: usual_min), e não × a via vazia: a Beira-Mar
// lenta às 18h é rotina e não vira aviso; a Av. das Rendeiras em 40 min quando o normal são 8, sim.
// Textos em L3 { es, pt, en }. Praia cheia é sempre "estimación" (não existe contagem de gente).
import { vias, placa } from './vias.js';
import { viasDeAcesso, estimar, curvaDoDia } from './lotacao.js';
import { decidir, noEntorno, zonaDe, ondaNa } from './decisor.js';
import { CENTRO_ZONA } from './geo.js';
import { PRAIAS, LITORAL_NORTE } from '../conteudo/lugares.js';
import { D } from '../conteudo/textos.js';
import { cidadeDoPonto, cidadeInteressa, cidadesValidas } from '../dados/avisos-regras.js';

export const L3 = (es, pt, en) => ({ es, pt, en });
export const f = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const l3 = (o, vars) => Object.fromEntries(['es', 'pt', 'en'].map((l) => [l, f(o[l], typeof vars === 'function' ? vars(l) : vars || {})]));
// nome de via ou de praia vindo do dado (em espanhol) no idioma pedido
export const nomeEm = (s, l) => (l === 'es' || !D[s] ? s || '' : D[s][l === 'pt' ? 0 : 1]);
const hSP = (d) => new Date(new Date(d).getTime() - 3 * 36e5).getUTCHours();
export const horaTxt = (h, l) => (l === 'en' ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${h}h`);

// Caminhos que substituem a via, com leitura ao vivo. Só entram pares conferidos no mapa; a sugestão só aparece se o
// caminho estiver sem fila naquele momento. `se` = para quem serve.
const DESVIOS = {
  'fl-rendeiras': [['fl-riovermelho']], 'fl-mole': [['fl-riovermelho']],
  'fl-avcampeche': [['fl-campeche']], 'fl-campeche': [['fl-avcampeche']],
  'fl-sc404': [['fl-tavares', 'fl-expsul']],
  'sj-br101': [['sj-contorno']], 'big-br101': [['sj-contorno']], 'big-gcr': [['sj-contorno']],
  'sj-br101v': [['sj-contornov']], 'big-volta': [['sj-contornov']],
  'pb-sc412': [['pb-pedroteia']], 'pb-itapema': [['pb-marginal']],
};
const SE = {
  'fl-riovermelho': L3('Si vas al norte, andá', 'Se for para o norte, vá', 'If you are heading north, take'),
  'sj-contorno': L3('Si estás de paso, andá', 'Se estiver só de passagem, vá', 'If you are just passing through, take'), 'sj-contornov': L3('Si estás de paso, andá', 'Se estiver só de passagem, vá', 'If you are just passing through, take'),
};
const ANDA = L3('Andá', 'Vá', 'Take');
// a placa sozinha não diz qual pedaço é
const NOME_DESVIO = { 'fl-riovermelho': 'SC-406 (Rio Vermelho)', 'fl-tavares': 'SC-406 (Rio Tavares)' };
const nomeDesvio = (v, l) => NOME_DESVIO[v.id] || nomeEm(v.via, l);
const S = {
  desvio: L3('{se} por {v}: {n} min, sin fila.', '{se} por {v}: {n} min, sem fila.', '{se} {v}: {n} min, no queue.'),
  troca: L3('Cambiá de playa: {p} tiene menos gente (estimación) y acceso sin fila.', 'Troque de praia: {p} tem menos gente (estimativa) e acesso sem fila.', 'Switch beaches: {p} is less crowded (estimate), with no queue to get there.'),
  alivia: L3('Suele aflojar cerca de las {h}.', 'Costuma aliviar perto das {h}.', 'It usually eases around {h}.'),
  fica: L3('Si estás en la playa, quedate un rato más y mirá el mapa antes de salir.', 'Se estiver na praia, fique mais um pouco e veja o mapa antes de sair.', 'If you are at the beach, stay a bit longer and check the map before leaving.'),
  espera: L3('Si podés, esperá un rato y mirá el mapa antes de salir.', 'Se puder, espere um pouco e veja o mapa antes de sair.', 'If you can, wait a while and check the map before leaving.'),
};

const kmEntre = (a, b) => Math.hypot((a[0] - b[0]) * 110.6, (a[1] - b[1]) * 98.6);
const FRESCO_MIN = 60;

// Filas de agora, a pior primeiro: { id, via, de, para, cidade, praia, min, normal, extra, forte, tende, lido_em, ponto }
const CACHE = new WeakMap();
export function filas(estado, agora = new Date()) {
  if (!estado) return [];
  const min5 = Math.floor(+agora / 3e5), c = CACHE.get(estado);
  if (c?.min5 === min5) return c.l;
  const l = [];
  for (const v of vias(estado)) {
    if (v.fonte !== 'corredor' || v.min == null || v.livre_min == null) continue;
    if (v.lido_em && agora - Date.parse(v.lido_em) > FRESCO_MIN * 6e4) continue;
    const normal = Math.max(v.usual_min ?? 0, v.livre_min), extra = v.min - normal, raz = v.min / Math.max(3, normal);
    if (!(extra >= 10 || (extra >= 6 && raz >= 1.5))) continue;
    const dif = v.antes_min == null ? 0 : v.min - v.antes_min;
    // "SC-400" sozinha não diz nada ao turista: leva a praia ou o bairro da ponta (só nome próprio, igual nos 3 idiomas)
    const ponta = v.sentido === 'volta' ? v.de : v.para, via = /^(SC|BR|GCR)-\d+$/.test(v.via) && ponta && !D[ponta] ? `${v.via} (${ponta})` : v.via;
    l.push({ id: v.id, via, de: v.de, para: v.para, cidade: v.cidade, praia: !!v.praia, sentido: v.sentido, min: v.min, normal, extra, forte: extra >= 15 || (extra >= 8 && raz >= 2), tende: dif >= 4 ? 'sobe' : dif <= -4 ? 'desce' : null, lido_em: v.lido_em, linha: v.linha || [], ponto: v.linha?.[Math.floor(v.linha.length / 2)] || null });
  }
  // Rodovia parada que os corredores não cobrem: congestionamento de 12+ min da TomTom, longe das filas já listadas
  for (const i of estado.transito?.incidentes || []) {
    if (i.tipo !== 'congestionamento' || !(i.atraso_min >= 12) || !i.vias?.length || !Array.isArray(i.ponto)) continue;
    if (l.some((x) => x.linha.some((p) => kmEntre(p, i.ponto) < 1.2))) continue;
    const cidade = cidadeDoPonto(i.ponto, estado);
    if (!cidade) continue;
    const curto = (s) => String(s || '').split(' / ')[0];
    l.push({ id: `inc-${i.vias[0]}-${cidade}`, via: i.vias.join('/'), de: curto(i.de), para: curto(i.para), cidade, praia: false, sentido: 'fixo', min: null, normal: null, extra: i.atraso_min, forte: i.atraso_min >= 15, tende: null, lido_em: estado.transito.lido_em, linha: [i.ponto], ponto: i.ponto });
  }
  l.sort((a, b) => b.extra - a.extra);
  CACHE.set(estado, { min5, l });
  return l;
}

// Cidades que interessam: a escolha da pessoa; sem escolha, a região onde ela se hospeda (litoral norte ou Grande Florianópolis).
export const cidadesDe = (p = {}) => cidadesValidas(p.cidades) || (LITORAL_NORTE.includes(p.base) ? ['tijucas', 'portobelo', 'bombinhas'] : null);
const CIDADE_BASE = { palhoca: 'palhoca', gcr: 'gcr', continente: 'saojose', tijucas: 'tijucas', portobelo: 'portobelo', bombinhas: 'bombinhas' };
export function filasDe(estado, p = {}, agora = new Date()) {
  const cs = cidadesDe(p), minha = CIDADE_BASE[p.base] || (p.base ? 'floripa' : null);
  const z = CENTRO_ZONA[p.base];
  const peso = (x) => x.extra + (x.cidade === minha ? 5 : 0) + (z && x.ponto && kmEntre(x.ponto, [z.lat, z.lon]) < 12 ? 12 : 0); // perto da hospedagem pesa mais
  return filas(estado, agora).filter((x) => cidadeInteressa(cs, x.cidade)).sort((a, b) => peso(b) - peso(a));
}

// Praias para ir agora: sem chuva, sem mar bravo, com gente abaixo de "alta" e sem fila no acesso.
const podeIr = (estado, p, comFila) => {
  const z = estado?.zonas?.[zonaDe(p)];
  return !p.soPasseio && !['barco', 'trilha'].includes(p.acesso) && !(p.tags || []).includes('naturista') && p.conferido !== false
    && !z?.chovendo && !((z?.chuva_prob_3h ?? 0) >= 60) && !z?.trovoada_perto && !((ondaNa(estado, p) ?? 0) >= 2) && !viasDeAcesso(estado, p).some((v) => comFila.has(v.id));
};
export function praiasBoas(estado, p = {}, agora = new Date(), { h = hSP(agora), n = 2, excluir = [] } = {}) {
  const comFila = new Set(filas(estado, agora).map((x) => x.id));
  return decidir(estado, { base: p.base || null, carro: p.carro !== false, h }).lista
    // nem cheia agora nem enchendo nas próximas 2 h: quem recebe a dica ainda precisa chegar lá
    .filter((x) => x.valor < 70 && Math.max(estimar(estado, x.praia, Math.min(20, h + 1)), estimar(estado, x.praia, Math.min(20, h + 2))) < 75 && !excluir.includes(x.praia.id) && noEntorno(x.praia, p.base) && podeIr(estado, x.praia, comFila)).slice(0, n);
}

// Famosas do entorno e favoritas da pessoa que já estão cheias, ou que enchem até `ate` horas à frente.
export function praiasCheias(estado, p = {}, agora = new Date(), ate = 0) {
  const h = hSP(agora), favs = new Set(p.favs || []);
  if (h < 7 || h > 17) return [];
  const perto = (x) => (LITORAL_NORTE.includes(p.base) ? LITORAL_NORTE.includes(x.regiao) : ['palhoca', 'gcr'].includes(p.base) ? x.regiao === p.base : ['norte', 'leste', 'sul'].includes(x.regiao));
  return PRAIAS.filter((x) => favs.has(x.id) || ((x.pop ?? 0) >= 0.9 && !x.soPasseio && perto(x)))
    .map((x) => {
      const v = estimar(estado, x), enche = v >= 75 ? h : curvaDoDia(estado, x).find((c) => c.h > h && c.v >= 75)?.h ?? null;
      return { praia: x, valor: v, enche, fav: favs.has(x.id) };
    })
    .filter((x) => x.enche != null && x.enche <= h + ate)
    .sort((a, b) => b.fav - a.fav || (b.praia.regiao === p.base) - (a.praia.regiao === p.base) || a.enche - b.enche || b.valor - a.valor);
}

// Hora em que a via costuma aliviar, pelo que o próprio app já leu dela (perfil = estado.push_perfil, só no servidor)
const chavePerfil = (v) => (v.sentido === 'volta' ? `${v.id}:v` : v.id);
export function aprenderPerfil(perfil, viasLidas, lidoEm) {
  const out = { ...(perfil || {}) }, h = hSP(lidoEm);
  for (const v of viasLidas || []) {
    if (v.lido_em !== lidoEm || !v.livre_min || v.min == null) continue;
    const k = chavePerfil(v), r = Math.round((v.min / v.livre_min) * 100), a = out[k]?.[h];
    out[k] = { ...(out[k] || {}), [h]: a ? [Math.round(a[0] * 0.7 + r * 0.3), Math.min(99, a[1] + 1)] : [r, 1] };
  }
  return out;
}
export function alivia(perfil, v, h) {
  const p = perfil?.[chavePerfil(v)];
  if (!p || !(p[h]?.[1] >= 2 && p[h][0] > 140)) return null;
  for (let j = h + 1; j <= 22; j++) if (p[j]?.[1] >= 2 && p[j][0] <= 130) return j;
  return null;
}

// A saída pronta para uma fila, da mais útil para a mais geral (L3)
export function saida(estado, x, p = {}, agora = new Date(), perfil = null) {
  const h = hSP(agora), vs = vias(estado), comFila = new Set(filas(estado, agora).map((y) => y.id));
  if (p.carro !== false) for (const ids of DESVIOS[x.id] || []) {
    const c = ids.map((id) => vs.find((v) => v.id === id));
    if (c.some((v) => !v || v.min == null || comFila.has(v.id) || v.estado === 'fechado' || v.min - Math.max(v.usual_min ?? 0, v.livre_min ?? 0) >= 4 || (v.lido_em && agora - Date.parse(v.lido_em) > FRESCO_MIN * 6e4))) continue;
    return l3(S.desvio, (l) => { const se = (SE[ids[0]] || ANDA)[l]; return { se, v: c.map((v) => nomeDesvio(v, l)).join(' + '), n: c.reduce((s, v) => s + v.min, 0) }; });
  }
  if (x.praia && h >= 7 && h < 15) {
    const b = praiasBoas(estado, p, agora, { n: 1 })[0];
    if (b) return l3(S.troca, { p: b.praia.nome });
  }
  const j = alivia(perfil, x, h);
  if (j) return l3(S.alivia, (l) => ({ h: horaTxt(j, l) }));
  return x.praia && h >= 15 && h < 20 ? S.fica : S.espera;
}
// Caminho livre para quem ia passar por uma rodovia com acidente ou fechada (hoje, só o Contorno para a BR-101)
export function desvioDaPlaca(estado, ref, cidade, agora = new Date()) {
  if (placa(ref) !== 'BR-101' || !['saojose', 'biguacu'].includes(cidade)) return null;
  const v = vias(estado).find((y) => y.id === 'sj-contorno');
  if (!v || v.min == null || v.min - Math.max(v.usual_min ?? 0, v.livre_min ?? 0) >= 4 || (v.lido_em && agora - Date.parse(v.lido_em) > FRESCO_MIN * 6e4)) return null;
  return l3(S.desvio, (l) => ({ se: SE['sj-contorno'][l], v: nomeEm(v.via, l), n: v.min }));
}

