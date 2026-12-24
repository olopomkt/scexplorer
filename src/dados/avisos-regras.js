// Regras dos avisos, iguais no app (ajustes, painel do sino, tela Avisos) e no servidor (api/_lib/push.mjs).
// Sem DOM: roda no Node (coletor e testes).
//
// SILÊNCIO (22h–7h, horário de Brasília, America/Sao_Paulo): nele só passa alerta GRAVE do INMET, que é
// nível laranja ("Perigo") ou vermelho ("Grande Perigo"). Amarelo ("Perigo Potencial") NÃO é grave: espera.
// O resto espera até as 7h e só sai se ainda fizer sentido na 1ª rodada depois das 7h; se o dado sumiu
// (chuva passou, acidente liberado, alerta acabou), cai sem ser enviado. A pessoa pode desligar o silêncio.
// TETO: 4 notificações por pessoa por dia (dia de Brasília). Alerta grave do INMET fica fora da conta e passa
// mesmo com o teto batido. Uma notificação que agrupa vários avisos conta 1.
// AGRUPAMENTO: 2 ou mais avisos para a mesma pessoa na mesma rodada viram UMA notificação (lista no corpo).
import { municipioDe } from './municipio.js';
import { CIDADE_TRECHO } from '../motor/vias.js';

export const SILENCIO_DE = 22, SILENCIO_ATE = 7;
export const emSilencio = (h) => h >= SILENCIO_DE || h < SILENCIO_ATE;
export const INMET_GRAVE = new Set(['laranja', 'vermelho']);
export const TETO_DIA = 4;

// As 8 cidades do app (as 5 da Grande Florianópolis e, desde 24/12/2026, Tijucas, Porto Belo e Bombinhas), com o mesmo id (slug) dos corredores do coletor (CORREDORES[].cidade) e do
// filtro da tela de Trânsito (src/motor/vias.js CIDADES). O nome é o de src/dados/cidade.js (cidadeAtual()).
export const CIDADES_AVISO = [['floripa', 'Florianópolis'], ['saojose', 'São José'], ['palhoca', 'Palhoça'], ['biguacu', 'Biguaçu'], ['gcr', 'Gov. Celso Ramos'],
  ['tijucas', 'Tijucas'], ['portobelo', 'Porto Belo'], ['bombinhas', 'Bombinhas']];
const SLUGS = new Set(CIDADES_AVISO.map(([s]) => s));
export const slugDeCidade = (nome) => CIDADES_AVISO.find(([, n]) => n === nome)?.[0] || null;
export const nomeDeCidade = (slug) => CIDADES_AVISO.find(([s]) => s === slug)?.[1] || null;
// Litoral ao norte (Tijucas, Porto Belo, Bombinhas): só recebe aviso de trânsito de lá quem ESCOLHE. O teto é de 4 por
// dia; a fila de Itapema não pode gastar os avisos de quem está em Canasvieiras.
export const SO_SE_ESCOLHER = new Set(['tijucas', 'portobelo', 'bombinhas']);
// O aviso de trânsito daquela cidade interessa? cs = cidadesValidas(...): null = a Grande Florianópolis (padrão).
export const cidadeInteressa = (cs, cidade) => (cs ? cs.includes(cidade) : !SO_SE_ESCOLHER.has(cidade));
// Lista de cidades escolhida pela pessoa: null = padrão (a Grande Florianópolis). Lista vazia ou inválida = padrão.
export function cidadesValidas(l) {
  if (!Array.isArray(l)) return null;
  const ok = [...new Set(l.filter((x) => SLUGS.has(x)))];
  return ok.length ? ok : null;
}

// Cidade de um TRECHO do coletor (TRECHOS em api/_lib/coletor.mjs), mapeamento explícito pelo id:
//   br101pal (BR-101 São José → Palhoça) e contorno (Contorno Viário) → São José · br101pinheira → Palhoça ·
//   sc410gcr → Gov. Celso Ramos · todos os outros (regiao norte, leste, sul e centro = a Ilha) → Florianópolis.
// O campo `regiao` não serve sozinho: br101pal tem regiao 'palhoca' mas o ponto lido fica em São José.
// CORREDOR já tem `cidade` (slug) no próprio coletor.
export const cidadeDoTrecho = (id) => CIDADE_TRECHO[id] || 'floripa';

// Cidade de um ponto [lat, lon] (incidente da TomTom): 1º o contorno oficial do município (offline, IBGE);
// fora das 8 (a caixa de incidentes vai de Paulo Lopes à divisa com Itapema), a via monitorada mais perto, até 5 km;
// longe de tudo → null (só recebe quem escolheu "todas").
export function cidadeDoPonto(ponto, estado) {
  if (!Array.isArray(ponto) || ponto.length < 2) return null;
  const [la, lo] = ponto;
  const s = slugDeCidade(municipioDe(la, lo));
  if (s) return s;
  const km = (p) => Math.hypot((p[0] - la) * 110.6, (p[1] - lo) * 98.6);
  let melhor = null, dist = 5;
  const ver = (linha, cid) => { for (const p of linha || []) { const d = km(p); if (d < dist) { dist = d; melhor = cid; } } };
  for (const tr of estado?.transito?.trechos || []) ver(tr.linha, cidadeDoTrecho(tr.id));
  for (const c of estado?.corredores?.vias || []) if (SLUGS.has(c.cidade)) ver(c.linha, c.cidade);
  return melhor;
}

// Para onde cada aviso leva (notificação e lista do app): a tela e a ABA certas.
export const ROTA = {
  avisos: '/avisos',
  horas: '/clima', // hora a hora, radar de chuva, UV, mar e marés ("Clima y mar"; /mar é alias)
  planoChuva: '/mi-dia?aba=lluvia',
  colectivos: '/transito?aba=colectivos',
  ajustes: '/perfil#ajustes-avisos',
};
// Trânsito: mapa já filtrado na cidade do aviso; modo 'incidentes' abre a lista de incidentes.
export function rotaTransito(cidade, modo) {
  const q = new URLSearchParams();
  if (modo && modo !== 'mapa') q.set('modo', modo);
  if (SLUGS.has(cidade)) q.set('cidade', cidade);
  const s = q.toString();
  return s ? `/transito?${s}` : '/transito';
}
