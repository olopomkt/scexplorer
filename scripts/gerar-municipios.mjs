// Gera src/dados/municipios-malha.js: contorno dos 5 municípios do app e dos vizinhos por terra, para o app saber
// OFFLINE em que cidade a pessoa está (src/dados/municipio.js). Rodar só se o IBGE mudar a malha:
//   node scripts/gerar-municipios.mjs
// Fonte: API de malhas do IBGE (pública e grátis) — https://servicodados.ibge.gov.br/api/docs/malhas?versao=3
//   .../api/v3/malhas/municipios/{codigo}?formato=application/vnd.geo+json&qualidade=...
// Qualidade: "intermediaria" para os 5 (a "minima" deixa o centro de Gov. Celso Ramos fora do contorno, testado em
// 08/12/2026) e "minima" para os vizinhos, que só servem para dizer "aqui já não é nenhuma das 5".
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const NOSSAS = { 'Florianópolis': 4205407, 'São José': 4216602, 'Palhoça': 4211900, 'Biguaçu': 4202305, 'Gov. Celso Ramos': 4206009,
  'Tijucas': 4218004, 'Porto Belo': 4213500, 'Bombinhas': 4202453 };
// Vizinhos por terra (códigos conferidos na API de localidades do IBGE em 08/12/2026).
const VIZINHOS = { 'Itapema': 4208302, 'Camboriú': 4203204, 'São João Batista': 4216305, 'Canelinha': 4203709, 'Antônio Carlos': 4201208, 'São Pedro de Alcântara': 4217253,
  'Santo Amaro da Imperatriz': 4215703, 'Águas Mornas': 4200606, 'Paulo Lopes': 4212304, 'Garopaba': 4205704 };

const r4 = (n) => Math.round(n * 1e4) / 1e4; // ~11 m
async function malha(codigo, qualidade) {
  const url = `https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${codigo}?formato=application/vnd.geo+json&qualidade=${qualidade}`;
  const r = await fetch(url, { headers: { 'user-agent': 'sc-explorer-malhas/1.0' } });
  if (!r.ok) throw new Error(`IBGE ${codigo} ${r.status}`);
  const j = await r.json();
  const g = j.features?.[0]?.geometry || j.geometry;
  const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  // Só o anel externo de cada polígono (os municípios daqui não têm buracos); [lon, lat] com 4 casas.
  return poligonos.map((p) => p[0].map(([lon, lat]) => [r4(lon), r4(lat)]));
}

const saida = { cidades: {}, vizinhos: {} };
for (const [n, c] of Object.entries(NOSSAS)) saida.cidades[n] = await malha(c, 'intermediaria');
for (const [n, c] of Object.entries(VIZINHOS)) saida.vizinhos[n] = await malha(c, 'minima');

const arq = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'dados', 'municipios-malha.js');
const linhas = (o) => Object.entries(o).map(([n, p]) => `  ${JSON.stringify(n)}: ${JSON.stringify(p)},`).join('\n');
writeFileSync(arq, `// GERADO por scripts/gerar-municipios.mjs em ${new Date().toISOString().slice(0, 10)}. Não editar à mão.
// Fonte: IBGE, API de malhas v3 (https://servicodados.ibge.gov.br/api/v3/malhas/municipios/{codigo}?formato=application/vnd.geo+json).
// Cada cidade = lista de polígonos; cada polígono = anel externo em [lon, lat].
// cidades: qualidade "intermediaria" · vizinhos (só para excluir): qualidade "minima".
export const CIDADES = {
${linhas(saida.cidades)}
};
export const VIZINHOS = {
${linhas(saida.vizinhos)}
};
`);
console.log('ok', arq);
