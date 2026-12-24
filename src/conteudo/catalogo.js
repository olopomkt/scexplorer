// Catálogo único do Explorar: praias, lugares da base, gastronomia e noite, escondidos, família e bate-volta.
// Tudo com fonte; o que veio da pesquisa de 05/12/2026 está com conferido:false até o dono revisar.
import { PRAIAS, LUGARES, REGIOES } from './lugares.js';
import { COMER } from './comer.js';
import { ESCONDIDOS, FAMILIA, BATE_VOLTA } from './passeios.js';
import { NOVOS } from './lugares-2026-12.js';
import { PRAIAS_GCR, TRILHAS_GCR, LUGARES_GCR } from './gcr-2026-12.js';
import { LUGARES_NORTE, REFORCO } from './norte-2026-12.js';
import { cidadeDe } from '../motor/geo.js';
import { INATIVOS } from './gmaps.js';

// Zonas do Explorar e dos roteiros: as mesmas regiões das praias. O continente (São José, Biguaçu e o Estreito/Coqueiros)
// virou região de praia em 16/12/2026 (Coqueiros, Itaguaçu, Bom Abrigo).
export const ZONAS = { ...REGIOES };
export const CIDADES = ['Florianópolis', 'São José', 'Palhoça', 'Biguaçu', 'Gov. Celso Ramos', 'Tijucas', 'Porto Belo', 'Bombinhas'];

export const CAT = {
  // comer
  ostras: { es: 'Ostras', pt: 'Ostras', en: 'Oysters', ic: 'talher' },
  'frutos-do-mar': { es: 'Pescados y mariscos', pt: 'Frutos do mar', en: 'Seafood', ic: 'talher' },
  carnes: { es: 'Carnes y parrilla', pt: 'Carnes e churrasco', en: 'Steak & grill', ic: 'chama' },
  'pizza-massa': { es: 'Pizza y pastas', pt: 'Pizza e massas', en: 'Pizza & pasta', ic: 'talher' },
  cafe: { es: 'Cafés y desayunos', pt: 'Cafés e padarias', en: 'Cafés & breakfast', ic: 'cafe' },
  'sorvete-acai': { es: 'Helados y açaí', pt: 'Sorvete e açaí', en: 'Ice cream & açaí', ic: 'sol' },
  'natural-vegano': { es: 'Natural y vegano', pt: 'Natural e vegano', en: 'Healthy & vegan', ic: 'gota' },
  mercado: { es: 'Mercados y ferias', pt: 'Mercados e feiras', en: 'Markets', ic: 'loja' },
  // noite
  bar: { es: 'Bares y cervecerías', pt: 'Bares e cervejarias', en: 'Bars & breweries', ic: 'lua' },
  'beach-club': { es: 'Beach clubs', pt: 'Beach clubs', en: 'Beach clubs', ic: 'guarda' },
  balada: { es: 'Boliches', pt: 'Baladas', en: 'Nightclubs', ic: 'chama' },
  'musica-ao-vivo': { es: 'Música en vivo', pt: 'Música ao vivo', en: 'Live music', ic: 'ondas' },
  // passeios
  trilha: { es: 'Sendero', pt: 'Trilha', en: 'Trail', ic: 'montanha' },
  cachoeira: { es: 'Cascada', pt: 'Cachoeira', en: 'Waterfall', ic: 'gota' },
  natureza: { es: 'Naturaleza', pt: 'Natureza', en: 'Nature', ic: 'montanha' },
  ilha: { es: 'Isla', pt: 'Ilha', en: 'Island', ic: 'ondas' },
  cultura: { es: 'Cultura e historia', pt: 'Cultura e história', en: 'Culture & history', ic: 'predio' },
  mirante: { es: 'Mirador', pt: 'Mirante', en: 'Viewpoint', ic: 'camera' },
  parque: { es: 'Parque', pt: 'Parque', en: 'Park', ic: 'pessoa' },
  barco: { es: 'Paseo en barco', pt: 'Passeio de barco', en: 'Boat trip', ic: 'ondas' },
  museu: { es: 'Museo', pt: 'Museu', en: 'Museum', ic: 'predio' },
  passeio: { es: 'Paseo', pt: 'Passeio', en: 'Outing', ic: 'camera' },
  gastronomia: { es: 'Gastronomía', pt: 'Gastronomia', en: 'Food', ic: 'talher' },
  aventura: { es: 'Aventura', pt: 'Aventura', en: 'Adventure', ic: 'bandeira' },
  diversao: { es: 'Diversión bajo techo', pt: 'Diversão coberta', en: 'Indoor fun', ic: 'lampada' },
  compras: { es: 'Compras', pt: 'Compras', en: 'Shopping', ic: 'sacola' },
  praia: { es: 'Playa', pt: 'Praia', en: 'Beach', ic: 'guarda' },
};
export const CATS_NOITE = ['bar', 'beach-club', 'balada', 'musica-ao-vivo'];
export const CATS_COMER = ['ostras', 'frutos-do-mar', 'carnes', 'pizza-massa', 'cafe', 'sorvete-acai', 'natural-vegano', 'mercado'];

// lugares da base antiga que agora têm versão mais completa na pesquisa
const SUBSTITUIDOS = new Set(['ostrasribeirao', 'ostrassantoantonio']);

const norm = (x, extra) => ({ conferido: true, perfis: [], ...x, ...extra });
const GCR_VIRARAM_PRAIA = new Set(PRAIAS_GCR.map((p) => p.id));
export const CATALOGO = [
  ...PRAIAS.map((p) => norm(p, { tipo: 'praia', cat: 'praia', grupos: ['praia', ...(p.segredo ? ['secreto'] : []), ...(p.criancas ? ['familia'] : [])] })),
  ...LUGARES.filter((l) => !SUBSTITUIDOS.has(l.id)).map((l) => norm(l, {
    cat: l.tipo, grupos: [l.tipo === 'gastronomia' ? 'comer' : 'passeio', ...(l.momentos?.includes('noite') && l.tipo === 'gastronomia' ? ['noite'] : [])],
  })),
  ...COMER.map((c) => norm(c, { grupos: CATS_NOITE.includes(c.cat) ? ['noite'] : ['comer', ...(c.noite ? ['noite'] : [])] })),
  ...ESCONDIDOS.map((x) => norm(x, { cat: x.tipo, grupos: [x.segredo ? 'secreto' : 'passeio', ...(x.top ? ['passeio'] : []), ...(x.criancas ? ['familia'] : [])] })),
  ...FAMILIA.map((x) => norm(x, { cat: x.tipo, grupos: ['familia', 'passeio'] })),
  ...BATE_VOLTA.map((x) => norm(x, { cat: x.tipo, grupos: ['escapada'] })),
  // pesquisa de 12/2026 (docs/PESQUISA-LUGARES-2026-12.md): cidades fracas e dia de chuva
  // (as 4 praias de GCR que estavam aqui viraram praias de verdade em gcr-2026-12.js: saem desta lista)
  ...NOVOS.filter((x) => !GCR_VIRARAM_PRAIA.has(x.id)).map((x) => norm(x, { grupos: x.grupos || [x.tipo === 'gastronomia' ? 'comer' : 'passeio', ...(CATS_NOITE.includes(x.cat) || x.noite ? ['noite'] : []), ...(x.criancas ? ['familia'] : [])] })),
  // Gov. Celso Ramos 12/2026 (gcr-2026-12.js): trilhas como os escondidos; comer, noite e barco com grupos explícitos
  ...TRILHAS_GCR.map((x) => norm(x, { cat: x.tipo, grupos: ['secreto', ...(x.criancas ? ['familia'] : [])] })),
  ...LUGARES_GCR.map((x) => norm(x, { grupos: [...x.grupos, ...(x.criancas && x.grupos.includes('comer') ? ['familia'] : [])] })),
  // 24/12/2026 (norte-2026-12.js): Tijucas, Porto Belo e Bombinhas, e reforço das cidades que já estavam
  ...[...LUGARES_NORTE, ...REFORCO].map((x) => norm(x, { grupos: [CATS_NOITE.includes(x.cat) ? 'noite' : x.tipo === 'gastronomia' ? 'comer' : 'passeio', ...(x.noite ? ['noite'] : []), ...(x.segredo ? ['secreto'] : []), ...(x.criancas ? ['familia'] : [])] })),
];
// ids únicos (o primeiro vence) e grupos sem repetição
{
  const vistos = new Set();
  // INATIVOS: fechado (permanente ou temporário) ou que não existe mais no Google Maps (auditoria de 16/12/2026, gmaps.js)
  const unicos = CATALOGO.filter((x) => !INATIVOS[x.id] && (vistos.has(x.id) ? false : vistos.add(x.id)));
  // cidade pelo contorno do IBGE (offline); as escapadas ficam sem cidade
  CATALOGO.length = 0; CATALOGO.push(...unicos.map((x) => ({ ...x, grupos: [...new Set(x.grupos)], cidade: x.regiao === 'fora' ? null : cidadeDe(x) })));
}
export const lugar = (id) => CATALOGO.find((x) => x.id === id);
