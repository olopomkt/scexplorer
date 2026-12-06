// Estilo do mapa base (vetorial, esquema OpenMapTiles servido pelo OpenFreeMap: grátis, sem chave, uso comercial ok).
// As cores saem da identidade (identidade-visual/cores/tokens.css): noite/Lagoa no escuro, areia/"Sol forte" no claro.
// As camadas do app (areia das praias, calor, trânsito, rótulos) entram por cima, com dados vazios; o motor preenche.

const PALETA = {
  escuro: {
    terra: '#16263A', urbano: '#1B2D43', mata: '#142E2E', grama: '#173030', areia: '#2E3A44', parque: '#153030',
    agua: '#050D18', aguaLinha: '#0B2238', predio: '#22364D',
    via: ['#223650', '#2A4260', '#355475', '#40668C'], casco: '#0E1B2B', trilha: '#3A4F63',
    texto: '#C3D0DD', textoFraco: '#8093A8', textoAgua: '#4F95C2', halo: '#050D18', ilha: '#8FA3B8',
  },
  claro: {
    terra: '#F3EFE7', urbano: '#ECE5D8', mata: '#D8E6CC', grama: '#E1ECD4', areia: '#F4E6C4', parque: '#D6E7C8',
    agua: '#A9D2F0', aguaLinha: '#8EC3E8', predio: '#E3DACB',
    via: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFF6E0'], casco: '#D8CDB8', trilha: '#B9AA8C',
    texto: '#2E3F50', textoFraco: '#5F7286', textoAgua: '#2F6F9F', halo: '#FFFFFF', ilha: '#3A4B5C',
  },
};

const VAZIO = { type: 'FeatureCollection', features: [] };
const F = { r: ['Noto Sans Regular'], b: ['Noto Sans Bold'], i: ['Noto Sans Italic'] };
const z = (...pares) => ['interpolate', ['exponential', 1.5], ['zoom'], ...pares];
const sel = (sim, nao) => ['case', ['boolean', ['feature-state', 'sel'], false], sim, nao]; // via tocada fica mais grossa

// cores: { baixa, media, alta, marca } lidas das variáveis CSS do tema em uso
export function estilo(tema, cores) {
  const C = PALETA[tema === 'claro' ? 'claro' : 'escuro'];
  const claro = tema === 'claro';
  const via = (classes, cor, largura, extra = {}) => ({ type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['match', ['get', 'class'], classes, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': cor, 'line-width': largura }, ...extra });
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  // calor: uma camada por nível, cada uma com a SUA cor. A densidade só mexe na força, nunca troca a cor
  // (senão uma praia "média" cheia de pontos viraria vermelha).
  const calor = (n, cor, forte) => ({
    id: `calor-${n}`, type: 'heatmap', source: 'calor', filter: ['==', ['get', 'n'], n],
    paint: {
      'heatmap-weight': ['get', 'w'],
      'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 11, 0.9, 13, 1.4, 15, 2],
      'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 9, 5, 11, 13, 13, 30, 15, 70],
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, rgba(cor, 0), 0.15, rgba(cor, 0.25), 0.45, rgba(cor, 0.62), 0.8, rgba(forte, 0.85), 1, rgba(forte, 0.95)],
      'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 12.5, claro ? 0.85 : 0.95, 14.5, 0.35, 16, 0.12],
    },
  });
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' },
      areia: { type: 'geojson', data: VAZIO, promoteId: 'id' },
      calor: { type: 'geojson', data: VAZIO },
      rotulo: { type: 'geojson', data: VAZIO, promoteId: 'id' },
      transito: { type: 'geojson', data: VAZIO, lineMetrics: false },
      eu: { type: 'geojson', data: VAZIO },
    },
    layers: [
      { id: 'fundo', type: 'background', paint: { 'background-color': C.terra } },
      { id: 'urbano', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['residential', 'commercial', 'retail', 'industrial', 'neighbourhood', 'suburb'], true, false], paint: { 'fill-color': C.urbano, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 14, 1] } },
      { id: 'mata', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': C.mata, 'fill-antialias': false } },
      { id: 'grama', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'wetland', 'farmland'], true, false], paint: { 'fill-color': C.grama, 'fill-antialias': false } },
      { id: 'areia-base', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': C.areia } },
      { id: 'parque', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.parque, 'fill-opacity': 0.7 } },
      { id: 'agua', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.agua } },
      { id: 'rio', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 11, paint: { 'line-color': C.aguaLinha, 'line-width': z(11, 0.6, 16, 3) } },
      { id: 'pista', type: 'fill', source: 'omt', 'source-layer': 'aeroway', filter: ['match', ['get', 'class'], ['runway', 'taxiway'], true, false], paint: { 'fill-color': C.via[1] } },
      { id: 'predio', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': C.predio, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 0.8] } },
      via(['path', 'track'], C.trilha, z(13, 0.5, 17, 1.6), { id: 'trilha', minzoom: 13, paint: { 'line-color': C.trilha, 'line-width': z(13, 0.5, 17, 1.6), 'line-dasharray': [2, 2] } }),
      via(['minor', 'service'], C.casco, z(12, 0.5, 16, 9), { id: 'menor-casco', minzoom: 12.5 }),
      via(['secondary', 'tertiary'], C.casco, z(9, 0.6, 16, 14), { id: 'media-casco' }),
      via(['motorway', 'trunk', 'primary'], C.casco, z(8, 1, 16, 18), { id: 'principal-casco' }),
      via(['minor', 'service'], C.via[0], z(12, 0.3, 16, 7), { id: 'menor', minzoom: 12.5 }),
      via(['secondary', 'tertiary'], C.via[1], z(9, 0.4, 16, 11), { id: 'media' }),
      via(['primary'], C.via[2], z(8, 0.6, 16, 14), { id: 'primaria' }),
      via(['motorway', 'trunk'], C.via[3], z(8, 0.8, 16, 15), { id: 'expressa' }),

      // ---- camadas do app ----
      { id: 'areia-fill', type: 'fill', source: 'areia', paint: {
        'fill-color': ['match', ['get', 'n'], 'alta', cores.alta, 'media', cores.media, 'baixa', cores.baixa, C.textoFraco],
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 11, ['case', ['==', ['get', 'foco'], 1], 0.55, 0.12], 13.5, ['case', ['==', ['get', 'foco'], 1], 0.75, 0.45], 15, 0.6],
      } },
      { id: 'areia-borda', type: 'line', source: 'areia', minzoom: 12, paint: {
        'line-color': ['match', ['get', 'n'], 'alta', cores.alta, 'media', cores.media, 'baixa', cores.baixa, C.textoFraco],
        'line-width': ['case', ['boolean', ['feature-state', 'sel'], false], 3, ['==', ['get', 'foco'], 1], 2, 1], 'line-opacity': 0.9,
      } },
      calor('baixa', cores.baixa, cores.baixa),
      calor('media', cores.media, cores.media),
      calor('alta', cores.media, cores.alta),
      // rodovias (w = 1.35) mais largas que avenidas (w = 1); pedaço parado (lento = 1) por cima, vermelho e mais grosso
      { id: 'transito-casco', type: 'line', source: 'transito', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.halo, 'line-width': z(9, ['*', ['coalesce', ['get', 'w'], 1], 4], 13, ['*', ['coalesce', ['get', 'w'], 1], 10], 16, ['*', ['coalesce', ['get', 'w'], 1], 18]), 'line-opacity': claro ? 0.9 : 0.75 } },
      { id: 'transito', type: 'line', source: 'transito', filter: ['!=', ['get', 'lento'], 1], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: {
        'line-color': ['match', ['get', 'estado'], 'livre', cores.baixa, 'moderado', cores.media, cores.alta],
        'line-width': z(9, ['*', ['coalesce', ['get', 'w'], 1], sel(4, 2.4)], 13, ['*', ['coalesce', ['get', 'w'], 1], sel(9, 6)], 16, ['*', ['coalesce', ['get', 'w'], 1], sel(15, 11)]),
      } },
      { id: 'transito-lento', type: 'line', source: 'transito', filter: ['==', ['get', 'lento'], 1], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: {
        'line-color': cores.alta, 'line-width': z(9, 4.5, 13, 9, 16, 16),
      } },
      { id: 'eu-halo', type: 'circle', source: 'eu', paint: { 'circle-radius': 16, 'circle-color': cores.marca, 'circle-opacity': 0.18 } },
      { id: 'eu', type: 'circle', source: 'eu', paint: { 'circle-radius': 6.5, 'circle-color': cores.marca, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2.5 } },

      // ---- nomes ----
      { id: 'nome-agua', type: 'symbol', source: 'omt', 'source-layer': 'water_name', layout: { 'text-field': ['get', 'name'], 'text-font': F.i, 'text-size': z(9, 10, 14, 13), 'text-letter-spacing': 0.08, 'text-max-width': 8 }, paint: { 'text-color': C.textoAgua, 'text-halo-color': C.halo, 'text-halo-width': 1.2 } },
      { id: 'nome-via', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13, layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': F.r, 'text-size': z(13, 10, 16, 12.5), 'text-max-angle': 30 }, paint: { 'text-color': C.textoFraco, 'text-halo-color': C.halo, 'text-halo-width': 1.4 } },
      { id: 'nome-bairro', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 12.5, filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter', 'village'], true, false], layout: { 'text-field': ['get', 'name'], 'text-font': F.r, 'text-size': z(12.5, 10, 15, 12.5), 'text-transform': 'uppercase', 'text-letter-spacing': 0.06, 'text-max-width': 7, 'text-padding': 6 }, paint: { 'text-color': C.textoFraco, 'text-halo-color': C.halo, 'text-halo-width': 1.4 } },
      { id: 'nome-cidade', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: ['match', ['get', 'class'], ['city', 'town'], true, false], layout: { 'text-field': ['get', 'name'], 'text-font': F.b, 'text-size': z(8, 11, 13, 15), 'text-max-width': 8 }, paint: { 'text-color': C.texto, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } },
      { id: 'transito-nome', type: 'symbol', source: 'transito', minzoom: 9.5, filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['coalesce', ['get', 'rotulo'], ['get', 'via']], 'symbol-sort-key': ['-', 0, ['coalesce', ['get', 'w'], 1]], 'text-font': F.b, 'text-size': 11.5, 'text-letter-spacing': 0.03, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.8 }, paint: { 'text-color': C.texto, 'text-halo-color': C.halo, 'text-halo-width': 2 } },
      { id: 'praia-ponto', type: 'circle', source: 'rotulo', paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 3.5, 12, 5.5, 15, 7],
        'circle-color': ['match', ['get', 'n'], 'alta', cores.alta, 'media', cores.media, 'baixa', cores.baixa, C.textoFraco],
        'circle-stroke-color': C.halo, 'circle-stroke-width': 2,
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 1, 14.5, 0], 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 1, 14.5, 0],
      } },
      { id: 'praia-nome', type: 'symbol', source: 'rotulo', layout: {
        'text-field': ['step', ['zoom'], ['get', 'nome'], 12, ['format', ['get', 'nome'], { 'font-scale': 1 }, '\n', {}, ['get', 'det'], { 'font-scale': 0.82, 'text-font': ['literal', F.r] }]],
        'text-font': F.b, 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 13, 13, 16, 15], 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.75, 'text-justify': 'auto',
        'symbol-sort-key': ['-', 0, ['get', 'pop']], 'text-padding': 4, 'text-max-width': 9,
      }, paint: { 'text-color': C.texto, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } },
    ],
  };
}

export { VAZIO };
