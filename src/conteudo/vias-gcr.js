// Vias alternativas de Gov. Celso Ramos (09/12/2026, pedido do dono: "dá uma ênfase na questão de trânsito, vias
// alternativas"). Cada item tem fonte; sem fonte, não entra. Pesquisa e conflitos: docs/GCR-PRAIAS-TRANSITO-2026-12.md.
// O que ficou de fora por falta de fonte: fila na entrada de GCR/Palmas, barco como transporte, ônibus
// intermunicipal Florianópolis–GCR, pedágio no Contorno e picos da Arteris no verão (operação 2026/27 ainda não publicada).

// Corredores do coletor (api/_lib/coletor.mjs) comparados ao vivo: mesmo início (BR-101, Palhoça) e mesmo fim
// (acesso Norte de GCR, Rod. Francisco Wollinger). [Contorno, BR-101 urbana].
export const COMPARA_GCR = ['sj-contorno', 'sj-br101gcr'];

export const ALTERNATIVAS_GCR = [
  {
    id: 'contorno', ic: 'rota', confianca: 'alta', data_fonte: '2024-08-10',
    titulo: { es: 'Tomá el Contorno Viário', pt: 'Use o Contorno Viário', en: 'Take the Contorno Viário bypass' },
    texto: {
      es: 'Viniendo del sur, en Palhoça (km 220 de la BR-101) tomá el Contorno: 50 km de doble vía hasta el norte de Biguaçu, sin el tramo urbano de São José. Sale a la BR-101 un poco al norte de las entradas de GCR: el GPS te hace volver unos 2 km.',
      pt: 'Vindo do sul, em Palhoça (km 220 da BR-101), pegue o Contorno: 50 km de pista dupla até o norte de Biguaçu, sem o trecho urbano de São José. Ele sai na BR-101 um pouco ao norte das entradas de GCR: o GPS faz voltar uns 2 km.',
      en: 'Coming from the south, take the bypass at Palhoça (BR-101 km 220): 50 km of divided highway to northern Biguaçu, skipping urban São José. It rejoins BR-101 just north of the GCR exits, so the GPS sends you back about 2 km.',
    },
    fontes: ['https://www.nsctotal.com.br/?p=7250017', 'https://pt.wikipedia.org/wiki/Contorno_Vi%C3%A1rio_da_Grande_Florian%C3%B3polis', 'https://www.openstreetmap.org/way/586082452'],
  },
  {
    id: 'dos-accesos', ic: 'carro', confianca: 'media', data_fonte: '2024-12-13',
    titulo: { es: 'GCR tiene dos entradas', pt: 'GCR tem duas entradas', en: 'GCR has two entrances' },
    texto: {
      es: 'Desde la BR-101 hay un acceso norte (por Ganchos) y uno sur (por la Caieira). La ruta costera rodea la península: si uno está trabado, probá el otro.',
      pt: 'Da BR-101 há um acesso norte (por Ganchos) e um sul (pela Caieira). A rodovia litorânea contorna a península: se um estiver travado, tente o outro.',
      en: 'From BR-101 there is a north entrance (via Ganchos) and a south one (via Caieira). The coastal road loops the peninsula: if one is jammed, try the other.',
    },
    fontes: ['https://www.viagensecaminhos.com/governador-celso-ramos-sc/', 'https://www.nsctotal.com.br/?p=7405388'],
  },
  {
    id: 'salir-temprano', ic: 'nascer', confianca: 'media', data_fonte: '2022-12-22',
    titulo: { es: 'Salí temprano a la playa', pt: 'Saia cedo para a praia', en: 'Leave early for the beach' },
    texto: {
      es: 'La Policía Militar Rodoviaria de SC recomendó ir a la playa antes de las 8h y volver antes de las 15h para evitar los embotellamientos del verano.',
      pt: 'A Polícia Militar Rodoviária de SC recomendou ir à praia antes das 8h e voltar antes das 15h para fugir dos engarrafamentos do verão.',
      en: 'SC State Highway Police advised heading to the beach before 8am and coming back before 3pm to avoid summer traffic jams.',
    },
    fontes: ['https://www.nsctotal.com.br/?p=6674706'],
  },
  {
    id: 'br101-sur-fin-de-ano', ic: 'relogio', confianca: 'alta', data_fonte: '2025-12-18',
    titulo: { es: 'BR-101 sur: viajá fuera del pico', pt: 'BR-101 Sul: viaje fora do pico', en: 'BR-101 south: avoid the peak' },
    texto: {
      es: 'Para el 27/12 al 02/01, la concesionaria del tramo Passo de Torres–Paulo Lopes recomendó viajar antes de las 7h o después de las 20h, y el 31/12 antes de las 12h (temporada 2025/26).',
      pt: 'De 27/12 a 02/01, a concessionária do trecho Passo de Torres–Paulo Lopes recomendou viajar antes das 7h ou depois das 20h, e no dia 31/12 antes das 12h (temporada 2025/26).',
      en: 'For Dec 27–Jan 2, the operator of the Passo de Torres–Paulo Lopes stretch advised driving before 7am or after 8pm, and before noon on Dec 31 (2025/26 season).',
    },
    fontes: ['https://rodovias.motiva.com.br/costeira/noticias/2025/dezembro/viacosteira-inicia-operacao-especial-para-o-fim-de-ano-com-expec/'],
  },
  {
    id: 'circular-gratis', ic: 'onibus', confianca: 'media', data_fonte: '2025-12-03',
    titulo: { es: 'Bus gratis dentro de GCR', pt: 'Ônibus grátis dentro de GCR', en: 'Free bus inside GCR' },
    texto: {
      es: 'Dejá el auto: el Circular Tarifa Zero de GCR tiene líneas Norte y Sur. En la temporada 2025/26 sumó viajes a las 22h todos los días.',
      pt: 'Deixe o carro: o Circular Tarifa Zero de GCR tem linhas Norte e Sul. Na temporada 2025/26 ganhou viagens extras às 22h, todos os dias.',
      en: "Leave the car: GCR's free Circular bus runs North and South lines. In the 2025/26 season it added daily 10pm trips.",
    },
    fontes: ['https://www.nsctotal.com.br/noticias/cidade-queridinha-dos-turistas-em-sc-deve-aumentar-a-populacao-em-quase-10-vezes-no-verao'],
  },
];
