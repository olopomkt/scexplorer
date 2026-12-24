// Município offline (src/dados/municipio.js): centro de cada uma das 5 cidades, praias na borda do contorno e
// pontos fora (vizinhos por terra e Itajaí) → null ("Gran Florianópolis" no app). Coordenadas: OSM/Nominatim, 08/12/2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { municipioDe } from '../src/dados/municipio.js';

const CASOS = [
  ['Centro de Florianópolis', -27.5969, -48.5495, 'Florianópolis'],
  ['Estreito (continente de Floripa)', -27.5900, -48.5800, 'Florianópolis'],
  ['Praia Mole (areia)', -27.6020, -48.4320, 'Florianópolis'],
  ['Lagoinha do Leste (areia)', -27.7750, -48.4870, 'Florianópolis'],
  ['Kobrasol', -27.6009, -48.6163, 'São José'],
  ['Centro de São José', -27.6136, -48.6366, 'São José'],
  ['Centro de Palhoça', -27.6455, -48.6697, 'Palhoça'],
  ['Praia da Pinheira', -27.8664, -48.6022, 'Palhoça'],
  ['Guarda do Embaú', -27.9010, -48.5920, 'Palhoça'],
  ['Centro de Biguaçu', -27.4942, -48.6556, 'Biguaçu'],
  ['Ganchos do Meio (centro de GCR)', -27.3143, -48.5531, 'Gov. Celso Ramos'],
  ['Ganchos de Fora', -27.3076, -48.5457, 'Gov. Celso Ramos'],
  ['Armação da Piedade', -27.2950, -48.5370, 'Gov. Celso Ramos'],
  ['Itajaí', -26.9072, -48.6606, null],
  ['Tijucas', -27.2410, -48.6330, 'Tijucas'],
  ['Centro de Porto Belo', -27.1578, -48.5545, 'Porto Belo'],
  ['Caixa d’Aço', -27.1264, -48.5251, 'Porto Belo'],
  ['Praia de Bombas', -27.1388, -48.5080, 'Bombinhas'],
  ['Praia da Tainha', -27.2160, -48.5100, 'Bombinhas'],
  ['Itapema (Meia Praia)', -27.1330, -48.6020, null],
  ['Santo Amaro da Imperatriz', -27.6880, -48.7790, null],
  ['Paulo Lopes', -27.9620, -48.6840, null],
  ['Garopaba', -28.0250, -48.6150, null],
];

for (const [nome, lat, lon, esperado] of CASOS) {
  test(`município: ${nome} → ${esperado ?? 'fora (Gran Florianópolis)'}`, () => assert.equal(municipioDe(lat, lon), esperado));
}
test('município: coordenada inválida → null', () => {
  assert.equal(municipioDe(undefined, -48.5), null);
  assert.equal(municipioDe('x', 'y'), null);
});
