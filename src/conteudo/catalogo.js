// Catálogo único do Explorar: praias, lugares da base, gastronomia e noite, escondidos, família e bate-volta.
// Tudo com fonte; o que veio da pesquisa de 05/12/2026 está com conferido:false até o dono revisar.
import { PRAIAS, LUGARES } from './lugares.js';
import { COMER } from './comer.js';
import { ESCONDIDOS, FAMILIA, BATE_VOLTA } from './passeios.js';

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
  compras: { es: 'Compras', pt: 'Compras', en: 'Shopping', ic: 'sacola' },
  praia: { es: 'Playa', pt: 'Praia', en: 'Beach', ic: 'guarda' },
};
export const CATS_NOITE = ['bar', 'beach-club', 'balada', 'musica-ao-vivo'];
export const CATS_COMER = ['ostras', 'frutos-do-mar', 'carnes', 'pizza-massa', 'cafe', 'sorvete-acai', 'natural-vegano', 'mercado'];

// lugares da base antiga que agora têm versão mais completa na pesquisa
const SUBSTITUIDOS = new Set(['ostrasribeirao', 'ostrassantoantonio']);

const norm = (x, extra) => ({ conferido: true, perfis: [], ...x, ...extra });
export const CATALOGO = [
  ...PRAIAS.map((p) => norm(p, { tipo: 'praia', cat: 'praia', grupos: ['praia', ...(p.segredo ? ['secreto'] : []), ...(p.criancas ? ['familia'] : [])] })),
  ...LUGARES.filter((l) => !SUBSTITUIDOS.has(l.id)).map((l) => norm(l, {
    cat: l.tipo, grupos: [l.tipo === 'gastronomia' ? 'comer' : 'passeio', ...(l.momentos?.includes('noite') && l.tipo === 'gastronomia' ? ['noite'] : [])],
  })),
  ...COMER.map((c) => norm(c, { grupos: CATS_NOITE.includes(c.cat) ? ['noite'] : ['comer', ...(c.noite ? ['noite'] : [])] })),
  ...ESCONDIDOS.map((x) => norm(x, { cat: x.tipo, grupos: [x.segredo ? 'secreto' : 'passeio', ...(x.top ? ['passeio'] : []), ...(x.criancas ? ['familia'] : [])] })),
  ...FAMILIA.map((x) => norm(x, { cat: x.tipo, grupos: ['familia', 'passeio'] })),
  ...BATE_VOLTA.map((x) => norm(x, { cat: x.tipo, grupos: ['escapada'] })),
];
// ids únicos (o primeiro vence) e grupos sem repetição
{
  const vistos = new Set();
  const unicos = CATALOGO.filter((x) => (vistos.has(x.id) ? false : vistos.add(x.id)));
  CATALOGO.length = 0; CATALOGO.push(...unicos.map((x) => ({ ...x, grupos: [...new Set(x.grupos)] })));
}
export const lugar = (id) => CATALOGO.find((x) => x.id === id);
