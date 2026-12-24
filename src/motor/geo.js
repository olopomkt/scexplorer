// Geografia que os motores usam, sem DOM (roda no Node para os testes): centro de cada zona de hospedagem,
// município de cada lugar, de que lado da ponte ele fica, orientação das praias e vento/mar/chuva de um dia.
import { municipioDe } from '../dados/municipio.js';
import FACES from '../conteudo/praias-face.js';

// Centro aproximado de cada zona de hospedagem (para pesar a distância até o primeiro lugar do dia).
export const CENTRO_ZONA = {
  norte: { lat: -27.45, lon: -48.45 }, leste: { lat: -27.60, lon: -48.45 }, sul: { lat: -27.70, lon: -48.50 }, centro: { lat: -27.595, lon: -48.55 },
  continente: { lat: -27.60, lon: -48.63 }, palhoca: { lat: -27.85, lon: -48.62 }, gcr: { lat: -27.33, lon: -48.56 },
  tijucas: { lat: -27.24, lon: -48.63 }, portobelo: { lat: -27.157, lon: -48.56 }, bombinhas: { lat: -27.15, lon: -48.49 },
};

export const distKm = (a, b) => Math.hypot((a.lat - b.lat) * 111.2, (a.lon - b.lon) * 98.6);
export const difAng = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };

// Município pelo contorno do IBGE (offline). O campo `cidade` do lugar, quando existe, vale mais.
const CACHE = new Map();
export function cidadeDe(l) {
  if (l.cidade) return l.cidade;
  const k = `${l.lat},${l.lon}`;
  if (!CACHE.has(k)) CACHE.set(k, municipioDe(l.lat, l.lon));
  // fora do contorno (ilhas, areia na divisa): a região diz a cidade
  return CACHE.get(k) || REGIAO_CIDADE[l.regiao] || null;
}
const REGIAO_CIDADE = { norte: 'Florianópolis', leste: 'Florianópolis', sul: 'Florianópolis', centro: 'Florianópolis', palhoca: 'Palhoça', gcr: 'Gov. Celso Ramos', tijucas: 'Tijucas', portobelo: 'Porto Belo', bombinhas: 'Bombinhas' };

// Lado da ponte: a Ilha ou o continente (São José, Palhoça, Biguaçu, Gov. Celso Ramos e o Estreito/Coqueiros,
// que são Florianópolis mas ficam do lado de lá). A cabeceira insular das pontes fica a leste de −48,563.
export function ladoDe(l) {
  const c = cidadeDe(l);
  if (c && c !== 'Florianópolis') return 'continente';
  return l.lon < -48.563 && l.lat > -27.64 ? 'continente' : 'ilha';
}

// Distância de carro aproximada: em linha reta no mesmo lado; trocando de lado, passa pela cabeceira das pontes
// (a linha reta Palhoça → Ribeirão da Ilha cruza a baía e dá 8 km; pela ponte são mais de 30).
const PONTE = { lat: -27.5935, lon: -48.5650 };
// Porto Belo e Bombinhas só se alcançam pela BR-101: em linha reta, Palmas (GCR) → Bombinhas cruza o mar e dá 18 km; por
// terra são mais de 50. Quem vai de um lado para o outro passa por Tijucas.
const BR_NORTE = { lat: -27.262, lon: -48.6320 }; // BR-101 logo ao sul de Tijucas
const aoNorte = (l) => l.lat > -27.26;
export function distRota(a, b) {
  if (aoNorte(a) !== aoNorte(b)) { const [n, s] = aoNorte(a) ? [a, b] : [b, a]; return distKm(n, BR_NORTE) + distRota(BR_NORTE, s); }
  return ladoDe(a) === ladoDe(b) ? distKm(a, b) : distKm(a, PONTE) + distKm(PONTE, b);
}

// Janelas de trânsito pesado nos acessos às praias (pesquisa 12/2026: a ida trava das 10h às 14h e a volta das
// 16h30 às 20h). Perna longa nessas janelas custa mais.
export const naJanelaPraia = (min) => (min >= 10 * 60 && min <= 14 * 60 + 30) || (min >= 16 * 60 + 30 && min <= 20 * 60);

// Janelas de pico nas pontes Pedro Ivo e Colombo Salles (minutos do dia). Fonte e números: docs/PESQUISA-LUGARES-2026-12.md §Trânsito.
export const PICO_PONTE = [[7 * 60, 9 * 60 + 30], [17 * 60, 19 * 60 + 30]];
export const naPonteNoPico = (min) => PICO_PONTE.some(([a, b]) => min >= a && min <= b);

export const faceDe = (p) => FACES[p.id] ?? p.face ?? null;
// No verão o sol se põe a ~243° (OSO) em Florianópolis: a praia "vê" o pôr do sol sobre a água se o mar dela
// estiver a até 70° dessa direção. Lugar que não é praia depende da marca `oeste` (conferida na pesquisa).
export const AZIMUTE_POR_VERAO = 243;
export const vePorDoSol = (l) => !!l.oeste || (l.tipo === 'praia' && faceDe(l) != null && difAng(faceDe(l), AZIMUTE_POR_VERAO) <= 70);

const horasDoDia = (estado, data) => (estado?.clima?.horas || []).filter((h) => h.t && h.t.slice(0, 10) === data);
const horaDe = (h) => +h.t.slice(11, 13);

// Vento do dia entre 9h e 18h: direção média (vetor, ponderada pela força) e força média. Sem as horas (dia 3 em
// diante), só a força máxima do resumo do dia e direção desconhecida.
export function ventoDoDia(estado, dia) {
  const data = dia?.data;
  const hs = horasDoDia(estado, data).filter((h) => horaDe(h) >= 9 && horaDe(h) <= 18 && h.grau != null);
  if (hs.length >= 3) {
    let x = 0, y = 0, s = 0;
    for (const h of hs) { const r = (h.grau * Math.PI) / 180, v = h.vento || 0; x += Math.sin(r) * v; y += Math.cos(r) * v; s += v; }
    const grau = Math.round(((Math.atan2(x, y) * 180) / Math.PI + 360) % 360);
    return { grau, kmh: Math.round(s / hs.length) };
  }
  const hoje = estado?.clima?.dias?.[0]?.data;
  if (data && data === hoje && estado?.clima?.vento_grau != null) return { grau: estado.clima.vento_grau, kmh: estado.clima.vento_kmh ?? 0 };
  return { grau: null, kmh: dia?.vento_max ?? 0 };
}

// 'frente' (vento do mar para a areia: mar picado, areia voando), 'abrigada' (vento da terra), 'lado' ou null.
export function relacaoVentoDia(vento, l) {
  const f = faceDe(l);
  if (!vento || vento.grau == null || f == null || vento.kmh < 18) return null;
  // até 75° já conta como de frente: o vento sul entra em diagonal nas praias de mar aberto voltadas para o leste
  const d = difAng(vento.grau, f);
  return d < 75 ? 'frente' : d > 120 ? 'abrigada' : 'lado';
}

// Onda máxima prevista para o dia (leste da Ilha), quando existe.
export function ondaDoDia(estado, dia) {
  const d = (estado?.mar?.dias || []).find((x) => x.data === dia?.data);
  return d?.onda_max ?? null;
}

// Chuva numa janela de horas daquele dia: true/false pelas horas da previsão, ou null se não há horas.
export function chuvaNaJanela(estado, dia, h0, h1) {
  const hs = horasDoDia(estado, dia?.data).filter((h) => horaDe(h) >= h0 && horaDe(h) < h1);
  if (!hs.length) return null;
  return hs.some((h) => (h.prob ?? 0) >= 60 || (h.mm ?? 0) >= 1);
}

// Primeira hora seca depois da chuva (prob < 40 e sem mm) a partir de `h0`, no dia; null se não há.
export function estiaAs(estado, dia, h0 = 0) {
  const hs = horasDoDia(estado, dia?.data).filter((h) => horaDe(h) >= h0).sort((a, b) => horaDe(a) - horaDe(b));
  const chove = (h) => (h.prob ?? 0) >= 60 || (h.mm ?? 0) >= 1;
  const i = hs.findIndex(chove);
  if (i < 0) return null;
  const seca = hs.slice(i).find((h) => !chove(h) && (h.prob ?? 0) < 40);
  return seca ? horaDe(seca) : null;
}
