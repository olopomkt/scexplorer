// Uma lista só de vias para a tela de Trânsito, o mapa e o resumo: os 14 trechos (TomTom Flow, velocidade num
// ponto) e os 20 corredores (TomTom Routing: avenida, rodovia ou acesso de praia inteiro, com os pedaços parados).
export const CIDADES = [['floripa', 'Isla'], ['saojose', 'São José'], ['palhoca', 'Palhoça'], ['biguacu', 'Biguaçu'], ['gcr', 'Gob. Celso Ramos']];

// cidade e papel dos trechos antigos (o coletor só guarda a região da Ilha)
const CIDADE_TRECHO = { br101pal: 'saojose', contorno: 'saojose', br101pinheira: 'palhoca', sc410gcr: 'gcr' };
const PRAIA_TRECHO = new Set(['sc403', 'sc406barra', 'sc406sul', 'br101pinheira', 'sc410gcr']);
const AVENIDA_TRECHO = new Set(['beiramar']);

export const placa = (via) => /\b(BR|SC)-\d{3}\b/.exec(via || '')?.[0] || null;

export function vias(estado) {
  const trechos = (estado?.transito?.trechos || []).map((x) => ({
    ...x, fonte: 'trecho', cidade: CIDADE_TRECHO[x.id] || 'floripa', ref: placa(x.via),
    rodovia: !AVENIDA_TRECHO.has(x.id), praia: PRAIA_TRECHO.has(x.id), lentos: [], sentido: 'fixo',
  }));
  const corr = (estado?.corredores?.vias || []).map((x) => ({ ...x, fonte: 'corredor', ref: placa(x.via) }));
  return [...trechos, ...corr];
}

// grupo na lista: acesso de praia, rodovia (BR/SC) ou avenida da cidade
export const grupoVia = (v) => (v.praia ? 'praia' : v.rodovia ? 'rodovia' : 'avenida');
// quanto pior, mais em cima
const PESO = { fechado: 5, parado: 4, pesado: 3, moderado: 2, livre: 1 };
export const ordenarVias = (l) => l.slice().sort((a, b) => (PESO[b.estado] || 0) - (PESO[a.estado] || 0) || (b.atraso_min || 0) - (a.atraso_min || 0));
export const ruim = (v) => ['pesado', 'parado', 'fechado'].includes(v.estado);
