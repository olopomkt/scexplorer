// Uma lista só de vias para a tela de Trânsito, o mapa e o resumo: os 14 trechos (TomTom Flow, velocidade num
// ponto) e os 47 corredores (TomTom Routing: avenida, rodovia ou acesso de praia inteiro, com os pedaços parados).
// Quando um corredor cobre a mesma via de um trecho (Beira-Mar Norte, Contorno), o trecho sai da lista: o corredor é mais completo.
const TRECHO_COBERTO = { beiramar: 'fl-beiramar', contorno: 'sj-contorno' };
export const CIDADES = [['floripa', 'Isla'], ['saojose', 'São José'], ['palhoca', 'Palhoça'], ['biguacu', 'Biguaçu'], ['gcr', 'Gob. Celso Ramos']];

// cidade e papel dos trechos antigos (o coletor só guarda a região da Ilha); os avisos usam o mesmo mapa
// (src/dados/avisos-regras.js). Trecho fora daqui = Ilha (Florianópolis).
export const CIDADE_TRECHO ={ br101pal: 'saojose', contorno: 'saojose', br101pinheira: 'palhoca', sc410gcr: 'gcr' };
const PRAIA_TRECHO = new Set(['sc403', 'sc406barra', 'sc406sul', 'br101pinheira', 'sc410gcr']);
const AVENIDA_TRECHO = new Set(['beiramar']);

// Filtro "Centro": o miolo urbano (Centro, Trindade/UFSC, Agronômica, Pontes, Estreito, Campinas). A via entra se
// metade do traçado cai dentro da caixa. É o recorte que mostra as avenidas curtas que somem no mapa da região.
const CAIXA_CENTRO = { s: -27.622, n: -27.565, o: -48.625, l: -48.498 };
const noCentro = (v) => {
  const L = v.linha || [];
  const dentro = L.filter(([la, lo]) => la >= CAIXA_CENTRO.s && la <= CAIXA_CENTRO.n && lo >= CAIXA_CENTRO.o && lo <= CAIXA_CENTRO.l).length;
  return L.length > 0 && dentro / L.length >= 0.5;
};
export const filtrarVias = (l, cid) => l.filter((v) => cid === 'todas' || (cid === 'praias' ? v.praia : cid === 'centro' ? noCentro(v) : v.cidade === cid));

export const placa = (via) => /\b(BR|SC)-\d{3}\b/.exec(via || '')?.[0] || null;

export const VELHO_MIN = 120;
export function vias(estado) {
  const trechos = (estado?.transito?.trechos || []).map((x) => ({
    ...x, fonte: 'trecho', cidade: CIDADE_TRECHO[x.id] || 'floripa', ref: placa(x.via),
    rodovia: !AVENIDA_TRECHO.has(x.id), praia: PRAIA_TRECHO.has(x.id), lentos: [], sentido: 'fixo',
  }));
  // corredor lido há mais de 120 min não entra: a via volta a ser mostrada pelo trecho do Flow (auditoria P0-2)
  const agora = Date.now();
  const corr = (estado?.corredores?.vias || []).filter((x) => !x.lido_em || agora - Date.parse(x.lido_em) <= VELHO_MIN * 6e4)
    .map((x) => ({ ...x, fonte: 'corredor', ref: placa(x.via) }));
  const temCorr = new Set(corr.map((x) => x.id));
  return [...trechos.filter((x) => !temCorr.has(TRECHO_COBERTO[x.id])), ...corr];
}

// grupo na lista: acesso de praia, rodovia (BR/SC) ou avenida da cidade
export const grupoVia = (v) => (v.praia ? 'praia' : v.rodovia ? 'rodovia' : 'avenida');
// quanto pior, mais em cima
const PESO = { fechado: 5, parado: 4, pesado: 3, moderado: 2, livre: 1 };
export const ordenarVias = (l) => l.slice().sort((a, b) => (PESO[b.estado] || 0) - (PESO[a.estado] || 0) || (b.atraso_min || 0) - (a.atraso_min || 0));
export const ruim = (v) => ['pesado', 'parado', 'fechado'].includes(v.estado);
