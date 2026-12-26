// Lotação ESTIMADA das praias. Não existe contagem pública de banhistas: é um modelo, sempre mostrado como estimativa.
// Recalibrado em 24/12/2026 (docs/LOTACAO-2026-12.md, com as fontes): hora × tipo de praia × calendário da temporada ×
// fim de semana × tempo NA ZONA × vento × trânsito da VIA DE ACESSO daquela praia × relatos de quem está lá × fama.
// Resultado 0–100, com saturação suave (praia cheia chega perto de 100 sem travar em 100) → baixa (<40), média (<70), alta.
import { PRAIAS } from '../conteudo/lugares.js';
import FACES from '../conteudo/praias-face.js';
import { partesSP } from '../i18n.js';

// Curvas por hora. Os estacionamentos de Campeche, Joaquina e Mole lotam entre 9h30 e 10h: a subida é cedo.
const CURVAS = {
  padrao: { 7: 6, 8: 16, 9: 35, 10: 55, 11: 70, 12: 78, 13: 80, 14: 84, 15: 85, 16: 80, 17: 66, 18: 45, 19: 22, 20: 8 },
  trilha: { 7: 6, 8: 16, 9: 38, 10: 60, 11: 76, 12: 82, 13: 82, 14: 76, 15: 64, 16: 46, 17: 26, 18: 12, 19: 4, 20: 0 }, // a volta é a pé e com luz
  poente: { 7: 5, 8: 13, 9: 28, 10: 45, 11: 58, 12: 66, 13: 70, 14: 74, 15: 78, 16: 80, 17: 78, 18: 72, 19: 52, 20: 18 }, // baía que vê o pôr do sol
};
// Calendário da temporada 2026/27 (1 = dia comum da 2ª quinzena de janeiro). Fora das faixas vale o mês.
export const CALENDARIO = [
  ['2026-11-21', '2026-12-18', 0.65, null],
  ['2026-12-19', '2026-12-25', 0.85, 'Semana de Navidad'],
  ['2026-12-26', '2026-12-30', 1.2, 'Semana de Año Nuevo'],
  ['2026-12-31', '2027-01-03', 1.3, 'Año Nuevo: el pico del verano'],
  ['2027-01-04', '2027-01-17', 1.1, 'Primera quincena de enero'],
  ['2027-01-18', '2027-01-31', 1, null],
  ['2027-02-01', '2027-02-05', 0.9, null],
  ['2027-02-06', '2027-02-09', 1.15, 'Carnaval'],
  ['2027-02-10', '2027-02-14', 0.85, null],
  ['2027-02-15', '2027-02-28', 0.7, null],
  ['2027-03-01', '2027-03-19', 0.55, null],
  ['2027-03-20', '2027-03-28', 0.75, 'Semana Santa'],
  ['2027-03-29', '2027-04-30', 0.4, null],
];
const MES = { 12: 0.9, 1: 1.05, 2: 0.9, 3: 0.55, 11: 0.6, 4: 0.4, 10: 0.4 };
const FERIADOS = new Set(['2026-12-25', '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-23', '2027-03-26']);
export function epoca(data, mes) {
  const f = CALENDARIO.find(([a, b]) => data >= a && data <= b);
  return f ? { f: f[2], nome: f[3] } : { f: MES[mes] ?? 0.3, nome: null };
}

// Fim de semana × dia útil: +20% nos acessos medidos; Praia do Sonho e Papagaio +50%; Leste e Canasvieiras quase iguais.
const DE_UM_DIA = new Set(['sonho', 'pontapapagaio']);
function fatorSemana(praia, folga, fEpoca) {
  if (fEpoca >= 1.15) return 1; // no pico do ano todo dia é fim de semana
  if (fEpoca < 0.8) return folga ? 1.2 : 0.8; // fora das férias o dia útil cai mais
  if (DE_UM_DIA.has(praia.id)) return folga ? 1.2 : 0.8;
  if (praia.regiao === 'leste' || praia.id === 'canasvieiras') return folga ? 1.03 : 0.97;
  return folga ? 1.09 : 0.91;
}

export const nivel = (p) => (p < 40 ? 'baixa' : p < 70 ? 'media' : 'alta');
const difAng = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };

function curvaDe(praia) {
  if (praia.acesso === 'trilha') return CURVAS.trilha;
  const f = FACES[praia.id] ?? praia.face;
  return praia.mar === 'baia' && (praia.pop ?? 0) < 0.8 && f != null && difAng(f, 243) <= 60 ? CURVAS.poente : CURVAS.padrao;
}

function fatorTempo(hx) {
  if (!hx) return 1;
  let f = 1;
  if (hx.prob >= 60 || hx.mm >= 1) f *= 0.3;
  else if (hx.prob >= 40) f *= 0.7;
  if (['nublado', 'neblina'].includes(hx.cond)) f *= 0.78;
  if (hx.temp < 21) f *= 0.55; else if (hx.temp < 24) f *= 0.8; else if (hx.temp >= 29) f *= 1.06;
  return f;
}

// Zona de clima da praia (estado.zonas). As baías da região "centro" vão de Sambaqui ao Ribeirão: valem o norte, o Centro
// ou o sul, pela latitude. Zona que o coletor não trouxe → clima geral.
export const zonaClima = (p) => (p.regiao === 'centro' ? (p.lat > -27.53 ? 'norte' : p.lat < -27.65 ? 'sul' : 'centro') : p.regiao);

const naHora = (l, data, h) => (l || []).find((x) => x.t.slice(0, 10) === data && +x.t.slice(11, 13) === h);
// previsão da ZONA da praia; além das horas dela, a geral
const previsaoDaHora = (estado, praia, data, h) => naHora(estado?.zonas?.[zonaClima(praia)]?.horas, data, h) || naHora(estado?.clima?.horas, data, h);
// Tempo naquela hora: a previsão geral; de agora até +2 h, corrigida pelo que a ZONA da praia mostra.
function tempoNaHora(estado, praia, data, h, agoraH) {
  const c = estado?.clima;
  const geral = previsaoDaHora(estado, praia, data, h) || (h === agoraH && c ? { ...(c.horas?.[0] || { prob: 0, mm: 0 }), cond: c.cond, temp: c.temp ?? 25 } : null);
  const z = estado?.zonas?.[zonaClima(praia)];
  if (!z || h < agoraH || h > agoraH + 2 || (h > agoraH && z.horas)) return geral;
  if (h === agoraH && z.chovendo) return { prob: 100, mm: 1, cond: 'chuva', temp: z.temp };
  // seca agora (conferido): a chance das próximas horas não esvazia a praia nesta hora
  if (h === agoraH && z.chovendo === false && z.certeza) return { prob: 0, mm: 0, cond: z.cond, temp: z.temp };
  return { prob: z.chuva_prob_3h ?? geral?.prob ?? 0, mm: z.chuva_mm_3h >= 3 ? 1 : 0, cond: h === agoraH ? z.cond : geral?.cond ?? z.cond, temp: h === agoraH ? z.temp : geral?.temp ?? z.temp };
}
function fatorVento(estado, praia, h, agoraH) {
  const z = estado?.zonas?.[zonaClima(praia)], f = FACES[praia.id] ?? praia.face;
  if (!z || f == null || z.vento_grau == null || h < agoraH || h > agoraH + 2) return 1;
  return z.vento_kmh >= 25 && difAng(z.vento_grau, f) < 60 ? 0.85 : 1; // vento forte do mar: areia voando
}

// Vias de acesso da praia: os até 2 corredores `praia` que passam mais perto (até 3 km). Guardado por leitura do coletor.
const ACESSOS = new WeakMap();
const VELHO_MS = 120 * 6e4;
export function viasDeAcesso(estado, praia) {
  const co = estado?.corredores;
  if (!co?.vias?.length) return [];
  let m = ACESSOS.get(co);
  if (!m) ACESSOS.set(co, (m = new Map()));
  if (!m.has(praia.id)) {
    const perto = [];
    for (const v of co.vias) {
      if (!v.praia || !v.linha?.length) continue;
      let d = Infinity;
      for (const [la, lo] of v.linha) d = Math.min(d, Math.hypot((la - praia.lat) * 111, (lo - praia.lon) * 98.6));
      if (d <= 3) perto.push({ v, d });
    }
    m.set(praia.id, perto.sort((a, b) => a.d - b.d).slice(0, 2).map((x) => x.v));
  }
  return m.get(praia.id).filter((v) => !v.lido_em || Date.now() - Date.parse(v.lido_em) <= VELHO_MS);
}
const lentidao = (v) => (v.livre_min ? Math.max(1, v.min / Math.max(3, v.livre_min)) : 1);
// Fila na via de acesso = mais gente chegando (ida) ou muita gente saindo (volta). Via livre em hora de pico = menos gente.
function fatorTransito(estado, praia, h, agoraH, fEpoca) {
  if (h < agoraH || h > agoraH + 1) return 1;
  const vs = viasDeAcesso(estado, praia);
  let f = 1;
  if (vs.length) {
    const pior = Math.max(...vs.map(lentidao));
    if (pior >= 1.15) f = 1 + Math.min(0.25, (pior - 1) * 0.35);
    else if (agoraH >= 10 && agoraH <= 14 && fEpoca >= 0.85) f = 0.93;
  } else {
    const tr = (estado?.transito?.trechos || []).filter((x) => x.regiao === praia.regiao);
    f = tr.some((x) => ['pesado', 'parado'].includes(x.estado)) ? 1.12 : tr.some((x) => x.estado === 'moderado') ? 1.05 : 1;
  }
  return h === agoraH ? f : 1 + (f - 1) / 2;
}

// Relatos de quem está na praia (últimas 3 h): puxam a estimativa, mais quanto mais gente concordar.
const ALVO = { baixa: 22, media: 55, alta: 86 };
function comRelatos(v, estado, praia, h, agoraH) {
  const r = estado?.relatos?.praias?.[praia.id];
  if (!r?.lotacao || ALVO[r.lotacao] == null || h < agoraH || h > agoraH + 1) return v;
  const peso = Math.min(0.65, 0.2 * (r.n || 1)) * (h === agoraH ? 1 : 0.5);
  return v * (1 - peso) + ALVO[r.lotacao] * peso;
}

// Noite de Réveillon (31/12 das 20h às 2h): as praias não estão vazias. Festa = programação publicada pelas prefeituras
// (fontes em docs/LOTACAO-2026-12.md); as outras, só as mais procuradas e com acesso de carro.
const FESTA = new Set(['ingleses', 'pinheira', 'pontapapagaio', 'forapalhoca', 'palmas', 'praiabombas', 'praiabombinhas', 'zimbros', 'cantograndefora', 'cantograndedentro', 'praiatijucas']);
export function noiteDeFesta(p = partesSP()) {
  return (p.data.slice(5) === '12-31' && p.h >= 20) || (p.data.slice(5) === '01-01' && p.h < 2);
}
function valorFesta(praia) {
  if (FESTA.has(praia.id)) return 92;
  return ['trilha', 'barco'].includes(praia.acesso) ? 0 : Math.round((praia.pop ?? 0) * 68);
}

const S = 48; // escala da saturação: dia útil de janeiro com sol, praia famosa às 15h ≈ 80
export function estimar(estado, praia, h = partesSP().h) {
  const p = partesSP();
  if (h === p.h && noiteDeFesta(p)) return valorFesta(praia);
  let base = curvaDe(praia)[h] ?? 0;
  if (!base) return 0;
  const ep = epoca(p.data, p.mes);
  if (p.data.slice(5) === '01-01' && h < 11) base *= 0.55; // manhã de 1º de janeiro: todo mundo dorme
  if (p.data.slice(5, 7) === '12' && ep.f >= 1.2 && h >= 8 && h <= 10) base *= 1.12; // no Réveillon a fila começa às 8h
  const folga = p.dow === 0 || p.dow === 6 || FERIADOS.has(p.data);
  const x = base * ep.f * fatorSemana(praia, folga, ep.f) * fatorTempo(tempoNaHora(estado, praia, p.data, h, p.h))
    * fatorVento(estado, praia, h, p.h) * fatorTransito(estado, praia, h, p.h, ep.f) * (praia.pop ?? 0.4);
  return Math.max(0, Math.min(100, Math.round(comRelatos(100 * (1 - Math.exp(-x / S)), estado, praia, h, p.h))));
}

// Por que a estimativa está assim agora: motivos curtos [texto, variáveis] para a tela da praia.
export function motivosLotacao(estado, praia) {
  const p = partesSP(), h = p.h, out = [];
  if (h < 7 || h > 20) return out;
  const ep = epoca(p.data, p.mes);
  if (ep.nome) out.push(['calendario', ep.nome]);
  else if (p.dow === 0 || p.dow === 6 || FERIADOS.has(p.data)) out.push(['calendario', 'Fin de semana o feriado']);
  const ft = fatorTempo(tempoNaHora(estado, praia, p.data, h, h));
  if (ft <= 0.35) out.push(['chuva', 'Lluvia en la zona: menos gente']);
  else if (ft < 0.8) out.push(['nuvem', 'El tiempo no ayuda: menos gente']);
  if (fatorVento(estado, praia, h, h) < 1) out.push(['vento', 'Viento fuerte desde el mar: menos gente']);
  const v = viasDeAcesso(estado, praia).slice().sort((a, b) => lentidao(b) - lentidao(a))[0];
  if (v) {
    const extra = v.min - (v.livre_min ?? v.min);
    if (lentidao(v) >= 1.15 && extra >= 2) out.push(['carro', 'Acceso lento por {v}: +{n} min', { v: v.via, n: extra }]);
    else out.push(['carro', 'Acceso libre por {v}', { v: v.via }]);
  }
  const r = estado?.relatos?.praias?.[praia.id];
  if (r?.lotacao) out.push(['gente', '{n} avisos de gente en la playa', { n: r.n }]);
  return out;
}

export function lotacaoAgora(estado) {
  return PRAIAS.map((pr) => { const v = estimar(estado, pr); return { ...pr, valor: v, nivel: nivel(v) }; });
}

// Curva de 8h a 20h de hoje para uma praia.
export function curvaDoDia(estado, praia) {
  const out = [];
  for (let h = 8; h <= 20; h++) out.push({ h, v: estimar(estado, praia, h) });
  return out;
}

export function nivelRegiao(estado, regiao) {
  const lista = lotacaoAgora(estado).filter((x) => x.regiao === regiao);
  const media = lista.reduce((s, x) => s + x.valor, 0) / (lista.length || 1);
  // a região vale o que valem as praias mais cheias dela
  const top = lista.sort((a, b) => b.valor - a.valor).slice(0, 3);
  const v = Math.round((media + top.reduce((s, x) => s + x.valor, 0) / (top.length || 1)) / 2);
  return { valor: v, nivel: nivel(v) };
}
