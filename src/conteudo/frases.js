// "Hablá en portugués": temas da tela (lista suspensa), frases por tema e montadores de pedido.
// As frases ficam em frases-situacoes.js; itens, detalhes, combos e a concordância em frases-pedidos.js.
import { FRASES_SIT } from './frases-situacoes.js';
import { MONTADORES, COMBOS, itensDe, combosDe } from './frases-pedidos.js';

export { FRASES_SIT } from './frases-situacoes.js';
export { ITENS, EXTRAS, MONTADORES, COMBOS, PESOS, DUZIAS, MEDIDAS, NUM_PT, NUM_ES, NUM_EN, medida, rotQtd, extraServe, extrasDoItem, itensDe, combosDe, concordancia, linhaPedido, montarFrase } from './frases-pedidos.js';

// Temas da lista suspensa: [id, rótulo (espanhol, vai pelo t()), ícone]. "pedir" = tem montador de pedido.
export const GRUPOS_TEMA = [
  ['pedir', 'Pedir y comprar'],
  ['situ', 'Situaciones'],
];
export const TEMAS = [
  { id: 'praia', rot: 'Playa y vendedores', ic: 'guarda', grupo: 'pedir' },
  { id: 'restaurante', rot: 'Restaurante', ic: 'talher', grupo: 'pedir' },
  { id: 'padaria', rot: 'Panadería y café', ic: 'cafe', grupo: 'pedir' },
  { id: 'sorvete', rot: 'Helado y açaí', ic: 'sol', grupo: 'pedir' },
  { id: 'bar', rot: 'Bar', ic: 'lua', grupo: 'pedir' },
  { id: 'mercado', rot: 'Súper, feria y pescadería', ic: 'sacola', grupo: 'pedir' },
  { id: 'farmacia', rot: 'Farmacia', ic: 'saude', grupo: 'pedir' },
  { id: 'basico', rot: 'Lo básico', ic: 'fala', grupo: 'situ' },
  { id: 'conversa', rot: 'Charla y cortesía', ic: 'gente', grupo: 'situ' },
  { id: 'dinheiro', rot: 'Dinero, Pix y cambio', ic: 'carteira', grupo: 'situ' },
  { id: 'transporte', rot: 'Taxi, Uber y colectivo', ic: 'onibus', grupo: 'situ' },
  { id: 'carro', rot: 'Auto: alquiler y nafta', ic: 'carro', grupo: 'situ' },
  { id: 'hospedagem', rot: 'Alojamiento', ic: 'casa', grupo: 'situ' },
  { id: 'mar', rot: 'Mar y guardavidas', ic: 'ondas', grupo: 'situ' },
  { id: 'passeios', rot: 'Paseos: barco y sendero', ic: 'montanha', grupo: 'situ' },
  { id: 'compras', rot: 'Compras y artesanías', ic: 'loja', grupo: 'situ' },
  { id: 'saude', rot: 'Salud y síntomas', ic: 'termo', grupo: 'situ' },
  { id: 'emergencia', rot: 'Emergencia y policía', ic: 'alerta', grupo: 'situ' },
  { id: 'problemas', rot: 'Problemas y reclamos', ic: 'info', grupo: 'situ' },
  { id: 'criancas', rot: 'Con chicos', ic: 'pessoa', grupo: 'situ' },
  { id: 'pet', rot: 'Con mascota', ic: 'coracao', grupo: 'situ' },
  { id: 'direcoes', rot: 'Direcciones', ic: 'navegar', grupo: 'situ' },
  { id: 'ouvir', rot: 'Lo que vas a escuchar', ic: 'som', grupo: 'situ' },
];
export const TEMA_PADRAO = 'praia';
// formato antigo [id, rótulo, ícone] (compatibilidade)
export const SITUACOES = TEMAS.map((x) => [x.id, x.rot, x.ic]);
export const temaValido = (id) => (TEMAS.some((x) => x.id === id) ? id : TEMA_PADRAO);

// O que a tela mostra para um tema: frases, montador (se houver), itens e combos.
export function conteudoDoTema(id) {
  const tema = TEMAS.find((x) => x.id === temaValido(id));
  return {
    tema,
    frases: FRASES_SIT.filter((x) => x.sit === tema.id),
    montador: MONTADORES[tema.id] || null,
    itens: MONTADORES[tema.id] ? itensDe(tema.id) : [],
    combos: combosDe(tema.id),
  };
}
export const totais = () => ({ temas: TEMAS.length, frases: FRASES_SIT.length, montadores: Object.keys(MONTADORES).length, combos: COMBOS.length });
