// Transporte público da Grande Florianópolis. Pesquisa de 06/12/2026, cada item com fonte. conferido:false até o dono revisar.
// Números de linha exatamente como a fonte mostra (consulta 06/12/2026). antigo:true = fonte anterior a 2024.
// Fora deste arquivo de propósito (já existem no app): fim do dinheiro a bordo, Pix R$ 7,70, cartão R$ 6,20,
// linhas do aeroporto 431/477/V-468, Uber/táxi, barco da Costa da Lagoa, Tembici.

const CONSULTA = '2026-12-06';

// Fontes usadas mais de uma vez
const FENIX_HORARIOS = 'https://www.consorciofenix.com.br/horarios'; // lista oficial de linhas por terminal (Alimentadora TICAN, TISAN...)
const FENIX_FAQ = 'https://www.consorciofenix.com.br/faq';
const FENIX_HOME = 'https://www.consorciofenix.com.br';
const NSC_PRAIAS_2025 = 'https://www.nsctotal.com.br/?p=7739567'; // NSC Total, 29/11/2025
const NSC_PRAIAS_2024 = 'https://www.nsctotal.com.br/cotidiano/as-praias-mais-acessiveis-para-ir-de-onibus-em-florianopolis'; // NSC Total, 09/01/2024
const JOTUR_HORARIOS_API = 'https://www2.jotur.com.br/map-v2/api.php/v2/route-by-district?start=centro-de-florianopolis&end=kobrasol&service_id=dia_util'; // mapa oficial de horários da Jotur (iframe de jotur.com.br/horarios)
const BIGUACU_HORARIOS = 'https://www.tcbiguacu.com.br/horarios'; // PDF por linha, atualização 18/11/2026

export const TERMINAIS = [
  {
    id: 'ticen',
    nome: 'TICEN',
    onde: {
      es: 'Centro de Florianópolis, sobre la Av. Paulo Fontes (al lado funciona la oficina del cartão Passe Rápido).',
      pt: 'Centro de Florianópolis, na Av. Paulo Fontes (a sede do cartão Passe Rápido fica anexa).',
      en: 'Downtown Florianópolis, on Av. Paulo Fontes (the Passe Rápido card office is next door).',
    },
    atende: {
      es: 'Terminal central: de acá salen las troncales a TICAN, TISAN, TILAG, TIRIO y TITRI, y los ómnibus intermunicipales de Jotur (Plataforma C) y Biguaçu (Plataforma D).',
      pt: 'Terminal central: daqui saem as troncais para TICAN, TISAN, TILAG, TIRIO e TITRI, e os intermunicipais da Jotur (Plataforma C) e da Biguaçu (Plataforma D).',
      en: 'Main hub: trunk lines to TICAN, TISAN, TILAG, TIRIO and TITRI, plus intercity buses by Jotur (Platform C) and Biguaçu (Platform D).',
    },
    ponto: [-27.599088, -48.553699], // parada "TICEN Plataforma C" no mapa oficial da Jotur
    fonte: FENIX_FAQ,
    fonte_extra: 'https://www2.jotur.com.br/map-v2/api.php/v2/route-stops?service_id=dia_util&route_short_name=11140&trip_id=901678',
  },
  {
    id: 'tecif',
    nome: 'Terminal Cidade de Florianópolis (TECIF)',
    onde: {
      es: 'Centro de Florianópolis (no es el TICEN: es otro terminal).',
      pt: 'Centro de Florianópolis (não é o TICEN: é outro terminal).',
      en: 'Downtown Florianópolis (a different terminal from TICEN).',
    },
    atende: {
      es: 'De acá salen los Executivo ("amarelinhos") a las playas, como 1123 Jurerê, 1121 Ingleses/Santinho y 2120 Barra da Lagoa.',
      pt: 'Daqui saem os Executivos ("amarelinhos") para as praias, como 1123 Jurerê, 1121 Ingleses/Santinho e 2120 Barra da Lagoa.',
      en: 'Starting point of the Executivo ("amarelinho") beach buses, such as 1123 Jurerê, 1121 Ingleses/Santinho and 2120 Barra da Lagoa.',
    },
    ponto: null,
    fonte: 'https://www.consorciofenix.com.br/horarios/executivo-jurere,1123',
  },
  {
    id: 'tican',
    nome: 'TICAN',
    onde: { es: 'Canasvieiras, norte de la isla.', pt: 'Canasvieiras, Norte da Ilha.', en: 'Canasvieiras, north of the island.' },
    atende: {
      es: 'Playas del norte y noreste: Canasvieiras, Ingleses, Santinho, Brava, Ponta das Canas, Cachoeira do Bom Jesus, Forte y Moçambique. Desde el Centro: 210 TICAN / TICEN Direto.',
      pt: 'Praias do Norte e Nordeste: Canasvieiras, Ingleses, Santinho, Brava, Ponta das Canas, Cachoeira do Bom Jesus, Forte e Moçambique. Do Centro: 210 TICAN / TICEN Direto.',
      en: 'North and northeast beaches: Canasvieiras, Ingleses, Santinho, Brava, Ponta das Canas, Cachoeira do Bom Jesus, Forte and Moçambique. From downtown: 210 TICAN / TICEN Direto.',
    },
    ponto: null,
    fonte: FENIX_HORARIOS,
  },
  {
    id: 'tisan',
    nome: 'TISAN',
    onde: { es: 'Santo Antônio de Lisboa, costa oeste de la isla.', pt: 'Santo Antônio de Lisboa, costa oeste da Ilha.', en: 'Santo Antônio de Lisboa, west coast of the island.' },
    atende: {
      es: 'Jurerê, Daniela, Sambaqui y Santo Antônio de Lisboa. Desde el Centro: 212 TISAN / TICEN Direto.',
      pt: 'Jurerê, Daniela, Sambaqui e Santo Antônio de Lisboa. Do Centro: 212 TISAN / TICEN Direto.',
      en: 'Jurerê, Daniela, Sambaqui and Santo Antônio de Lisboa. From downtown: 212 TISAN / TICEN Direto.',
    },
    ponto: null,
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
  },
  {
    id: 'tilag',
    nome: 'TILAG',
    onde: { es: 'Lagoa da Conceição, este de la isla.', pt: 'Lagoa da Conceição, Leste da Ilha.', en: 'Lagoa da Conceição, east of the island.' },
    atende: {
      es: 'Barra da Lagoa, Praia Mole y Joaquina. Desde el Centro: 320 o 330 TILAG / TICEN.',
      pt: 'Barra da Lagoa, Praia Mole e Joaquina. Do Centro: 320 ou 330 TILAG / TICEN.',
      en: 'Barra da Lagoa, Praia Mole and Joaquina. From downtown: 320 or 330 TILAG / TICEN.',
    },
    ponto: null,
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
  },
  {
    id: 'tirio',
    nome: 'TIRIO',
    onde: { es: 'Rio Tavares, sur de la isla.', pt: 'Rio Tavares, Sul da Ilha.', en: 'Rio Tavares, south of the island.' },
    atende: {
      es: 'Campeche, Morro das Pedras, Armação, Pântano do Sul, Ribeirão da Ilha y el aeropuerto. Desde el Centro: 410 TIRIO / TICEN Direto.',
      pt: 'Campeche, Morro das Pedras, Armação, Pântano do Sul, Ribeirão da Ilha e o aeroporto. Do Centro: 410 TIRIO / TICEN Direto.',
      en: 'Campeche, Morro das Pedras, Armação, Pântano do Sul, Ribeirão da Ilha and the airport. From downtown: 410 TIRIO / TICEN Direto.',
    },
    ponto: null,
    fonte: FENIX_HORARIOS,
  },
  {
    id: 'titri',
    nome: 'TITRI',
    onde: { es: 'Trindade, cerca de la UFSC.', pt: 'Trindade, perto da UFSC.', en: 'Trindade, near UFSC university.' },
    atende: {
      es: 'Barrios del centro-norte (Saco Grande, Cacupé, Pantanal). Poco uso para playas. Desde el Centro: 110 TITRI / TICEN Direto.',
      pt: 'Bairros do centro-norte (Saco Grande, Cacupé, Pantanal). Pouco uso para praia. Do Centro: 110 TITRI / TICEN Direto.',
      en: 'Neighborhoods such as Saco Grande, Cacupé and Pantanal. Rarely needed for beaches. From downtown: 110 TITRI / TICEN Direto.',
    },
    ponto: null,
    fonte: FENIX_HORARIOS,
  },
  {
    id: 'ticap',
    nome: 'TICAP',
    onde: { es: 'Capoeiras, parte continental.', pt: 'Capoeiras, parte continental.', en: 'Capoeiras, mainland side.' },
    atende: {
      es: 'Desactivado: no figura entre los terminales de la lista oficial de líneas. Para el continente se sale del TICEN.',
      pt: 'Desativado: não aparece entre os terminais da lista oficial de linhas. Para o continente, saia do TICEN.',
      en: 'Closed: it is not listed among the terminals in the official line list. For the mainland, leave from TICEN.',
    },
    ponto: null,
    fonte: 'https://www.mobilize.org.br/midias/pesquisas/bicicletarios-nos-terminais-do-transporte-publico.pdf', // ViaCiclo, nov/2010: "TICAP Desativado"
    fonte_extra: FENIX_HORARIOS, // 06/12/2026: não existe categoria "Alimentadora TICAP"
    antigo: true,
  },
];

export const ONIBUS_PRAIA = {
  // ---------- Norte ----------
  jurere: {
    linhas: ['272', '940', '1123'],
    troca: 'tisan',
    texto: {
      es: 'Tomás la 212 hasta el TISAN y ahí la 272 Jurerê. Sin trasbordo: el Executivo 1123 sale del Terminal Cidade de Florianópolis (lunes a sábado).',
      pt: 'Pegue a 212 até o TISAN e lá a 272 Jurerê. Sem troca: o Executivo 1123 sai do Terminal Cidade de Florianópolis (segunda a sábado).',
      en: 'Take the 212 to TISAN, then the 272 Jurerê. No transfer: Executivo 1123 leaves from Terminal Cidade de Florianópolis (Mon to Sat).',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/executivo-jurere,1123',
    consultado: CONSULTA,
  },
  canasvieiras: {
    linhas: ['276', '262', '1120'],
    troca: 'tican',
    texto: {
      es: 'Tomás la 210 hasta el TICAN y ahí la 276 Balneário Canasvieiras, la de más frecuencia. Executivo directo: 1120.',
      pt: 'Pegue a 210 até o TICAN e lá a 276 Balneário Canasvieiras, a mais frequente. Executivo direto: 1120.',
      en: 'Take the 210 to TICAN, then the 276 Balneário Canasvieiras, the most frequent. Direct Executivo: 1120.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  ingleses: {
    linhas: ['264', '277', 'D-264', '1121'],
    troca: 'tican',
    texto: {
      es: 'Del TICAN salen la 264 y la 277 Balneário Ingleses. En días hábiles la D-264 va directo desde el TICEN; también está el Executivo 1121.',
      pt: 'Do TICAN saem a 264 e a 277 Balneário Ingleses. Em dias úteis a D-264 vai direto do TICEN; há também o Executivo 1121.',
      en: 'From TICAN take the 264 or 277 Balneário Ingleses. On weekdays the D-264 runs direct from TICEN; there is also Executivo 1121.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  santinho: {
    linhas: ['264', '1121'],
    troca: 'tican',
    texto: {
      es: 'Del TICAN, la 264 Santinho via Ingleses. Directo desde el Centro: Executivo 1121 Ingleses / Santinho (lunes a sábado).',
      pt: 'Do TICAN, a 264 Santinho via Ingleses. Direto do Centro: Executivo 1121 Ingleses / Santinho (segunda a sábado).',
      en: 'From TICAN, the 264 Santinho via Ingleses. Direct from downtown: Executivo 1121 Ingleses / Santinho (Mon to Sat).',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/executivo-ingleses-santinho,1121',
    consultado: CONSULTA,
  },
  brava: {
    linhas: ['266', 'D-266', '1122'],
    troca: 'tican',
    texto: {
      es: 'Del TICAN, la 266 Praia Brava. En días hábiles la D-266 va directo desde el TICEN; Executivo: 1122.',
      pt: 'Do TICAN, a 266 Praia Brava. Em dias úteis a D-266 vai direto do TICEN; Executivo: 1122.',
      en: 'From TICAN, the 266 Praia Brava. On weekdays the D-266 runs direct from TICEN; Executivo: 1122.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  daniela: {
    linhas: ['271'],
    troca: 'tisan',
    texto: {
      es: 'Tomás la 212 hasta el TISAN y ahí la 271 Daniela. Agua calma, ideal para familias.',
      pt: 'Pegue a 212 até o TISAN e lá a 271 Daniela. Água calma, boa para famílias.',
      en: 'Take the 212 to TISAN, then the 271 Daniela. Calm water, good for families.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  pontadascanas: {
    linhas: ['265'],
    troca: 'tican',
    texto: {
      es: 'Tomás la 210 hasta el TICAN y ahí la 265 Ponta das Canas.',
      pt: 'Pegue a 210 até o TICAN e lá a 265 Ponta das Canas.',
      en: 'Take the 210 to TICAN, then the 265 Ponta das Canas.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  bomjesus: {
    linhas: ['260', 'D-260', '1126'],
    troca: 'tican',
    texto: {
      es: 'Del TICAN, la 260 Cachoeira do Bom Jesus. Desde el TICEN también está la D-260 (via Mauro Ramos) y el Executivo 1126 Cachoeira.',
      pt: 'Do TICAN, a 260 Cachoeira do Bom Jesus. Do TICEN há também a D-260 (via Mauro Ramos) e o Executivo 1126 Cachoeira.',
      en: 'From TICAN, the 260 Cachoeira do Bom Jesus. From TICEN there is also the D-260 (via Mauro Ramos) and Executivo 1126 Cachoeira.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  forte: {
    linhas: ['250', 'V-250'],
    troca: 'tican',
    texto: {
      es: 'Tomás la 210 hasta el TICAN y ahí la 250 Forte / Canasvieiras.',
      pt: 'Pegue a 210 até o TICAN e lá a 250 Forte / Canasvieiras.',
      en: 'Take the 210 to TICAN, then the 250 Forte / Canasvieiras.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  // lagoinhanorte: sem linha com esse nome e sem fonte que diga qual linha passa lá.

  // ---------- Leste ----------
  mocambique: {
    linhas: ['281', '284', '1128'],
    troca: 'tican',
    texto: {
      es: 'Del TICAN, la 281 Costa do Moçambique o la 284 (via Vargem Grande). Executivo: 1128 Costa do Moçambique.',
      pt: 'Do TICAN, a 281 Costa do Moçambique ou a 284 (via Vargem Grande). Executivo: 1128 Costa do Moçambique.',
      en: 'From TICAN, the 281 Costa do Moçambique or the 284 (via Vargem Grande). Executivo: 1128 Costa do Moçambique.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  barra: {
    linhas: ['360', '840', '2120'],
    troca: 'tilag',
    texto: {
      es: 'Tomás la 320 o 330 hasta el TILAG y ahí la 360 Barra da Lagoa. Executivo directo: 2120 (lunes a sábado).',
      pt: 'Pegue a 320 ou 330 até o TILAG e lá a 360 Barra da Lagoa. Executivo direto: 2120 (segunda a sábado).',
      en: 'Take the 320 or 330 to TILAG, then the 360 Barra da Lagoa. Direct Executivo: 2120 (Mon to Sat).',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/executivo-barra-da-lagoa,2120',
    consultado: CONSULTA,
  },
  mole: {
    linhas: ['360', '840'],
    troca: 'tilag',
    texto: {
      es: 'Del TILAG, la 360 Barra da Lagoa: bajás en el camino, en la Praia Mole.',
      pt: 'Do TILAG, a 360 Barra da Lagoa: desça no trajeto, na Praia Mole.',
      en: 'From TILAG, take the 360 Barra da Lagoa and get off on the way, at Praia Mole.',
    },
    fonte: NSC_PRAIAS_2025,
    fonte_extra: NSC_PRAIAS_2024,
    consultado: CONSULTA,
  },
  joaquina: {
    linhas: ['363'],
    troca: 'tilag',
    texto: {
      es: 'Tomás la 320 o 330 hasta el TILAG y ahí la 363 Joaquina.',
      pt: 'Pegue a 320 ou 330 até o TILAG e lá a 363 Joaquina.',
      en: 'Take the 320 or 330 to TILAG, then the 363 Joaquina.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  // galheta: sem fonte de linha (acesso por trilha a partir da Mole).

  // ---------- Sul ----------
  campeche: {
    linhas: ['462', '473'],
    troca: 'tirio',
    texto: {
      es: 'Tomás la 410 hasta el TIRIO y ahí la 462 Campeche (la 473 también sirve).',
      pt: 'Pegue a 410 até o TIRIO e lá a 462 Campeche (a 473 também serve).',
      en: 'Take the 410 to TIRIO, then the 462 Campeche (the 473 also works).',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  morrodaspedras: {
    linhas: ['473', '474'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO, la 473 Morro das Pedras via Eucaliptos o la 474 via Gramal.',
      pt: 'Do TIRIO, a 473 Morro das Pedras via Eucaliptos ou a 474 via Gramal.',
      en: 'From TIRIO, the 473 Morro das Pedras via Eucaliptos or the 474 via Gramal.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  armacao: {
    linhas: ['563', 'V-563', 'D-564'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO, la 563 Costa de Dentro pasa por la Armação (también el fin de semana). En días hábiles la D-564 va directo desde el TICEN.',
      pt: 'Do TIRIO, a 563 Costa de Dentro passa pela Armação (também no fim de semana). Em dias úteis a D-564 vai direto do TICEN.',
      en: 'From TIRIO, the 563 Costa de Dentro passes through Armação (weekends too). On weekdays the D-564 runs direct from TICEN.',
    },
    fonte: NSC_PRAIAS_2025,
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/costa-de-dentro,563',
    consultado: CONSULTA,
  },
  pantano: {
    linhas: ['564', 'D-564', '4120', '4125'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO, la 564 Pântano do Sul. En días hábiles la D-564 sale directo del TICEN; Executivo: 4120 o 4125.',
      pt: 'Do TIRIO, a 564 Pântano do Sul. Em dias úteis a D-564 sai direto do TICEN; Executivo: 4120 ou 4125.',
      en: 'From TIRIO, the 564 Pântano do Sul. On weekdays the D-564 runs direct from TICEN; Executivo: 4120 or 4125.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  ribeirao: {
    linhas: ['565', 'D-565', '4123'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO, la 565 Ribeirão da Ilha. Desde el Centro también están la D-565 y el Executivo 4123.',
      pt: 'Do TIRIO, a 565 Ribeirão da Ilha. Do Centro há também a D-565 e o Executivo 4123.',
      en: 'From TIRIO, the 565 Ribeirão da Ilha. From downtown there is also the D-565 and Executivo 4123.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  // matadeiro, solidao, acores: sem fonte confiável de linha/ponto (não inventar).

  // ---------- Baías ----------
  santoantonio: {
    linhas: ['212'],
    troca: null,
    texto: {
      es: 'La 212 TISAN / TICEN Direto te deja en el TISAN, que está en Santo Antônio de Lisboa.',
      pt: 'A 212 TISAN / TICEN Direto deixa você no TISAN, que fica em Santo Antônio de Lisboa.',
      en: 'The 212 TISAN / TICEN Direto drops you at TISAN, which is in Santo Antônio de Lisboa.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  sambaqui: {
    linhas: ['365', '366'],
    troca: 'tisan',
    texto: {
      es: 'Tomás la 212 hasta el TISAN y ahí la 365 Sambaqui (o la 366 Barra do Sambaqui).',
      pt: 'Pegue a 212 até o TISAN e lá a 365 Sambaqui (ou a 366 Barra do Sambaqui).',
      en: 'Take the 212 to TISAN, then the 365 Sambaqui (or the 366 Barra do Sambaqui).',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
};

export const INTERMUNICIPAL = [
  {
    id: 'sao-jose',
    destino: { es: 'São José (Campinas y Kobrasol)', pt: 'São José (Campinas e Kobrasol)', en: 'São José (Campinas and Kobrasol)' },
    empresa: 'Jotur',
    linhas: ['0372'],
    sai_de: { es: 'TICEN, Plataforma C', pt: 'TICEN, Plataforma C', en: 'TICEN, Platform C' },
    pagamento: {
      es: 'Cartão (más barato) o efectivo. Recarga del cartão en la app Cittamobi.',
      pt: 'Cartão (mais barato) ou dinheiro. Recarga do cartão no app Cittamobi.',
      en: 'Card (cheaper) or cash. Top up the card in the Cittamobi app.',
    },
    tarifa: 'R$ 7,24 (cartão) / R$ 7,50 (dinheiro)',
    praias: [],
    fonte: 'https://www2.jotur.com.br/map-v2/api.php/v2/route?service_id=dia_util&route_short_name=0372&start=centro-de-florianopolis&end=kobrasol&route_id=',
    fonte_extra: JOTUR_HORARIOS_API,
    consultado: CONSULTA,
  },
  {
    id: 'sao-jose-estrela',
    destino: { es: 'São José (Kobrasol)', pt: 'São José (Kobrasol)', en: 'São José (Kobrasol)' },
    empresa: 'Estrela',
    linhas: [],
    sai_de: null, // fonte não diz o ponto de embarque em Florianópolis
    pagamento: { es: 'Cartão o efectivo.', pt: 'Cartão ou dinheiro.', en: 'Card or cash.' },
    tarifa: null, // tabela de reajuste (R$ 13,31 cartão) não deixa claro se é serviço executivo
    praias: [],
    fonte: 'https://diariodotransporte.com.br/2026/07/21/tarifas-do-transporte-publico-intermunicipal-sofrem-reajuste-na-grande-florianopolis-sc-a-partir-desta-quarta-feira-22/',
    consultado: CONSULTA,
  },
  {
    id: 'palhoca-centro',
    destino: { es: 'Palhoça (Centro)', pt: 'Palhoça (Centro)', en: 'Palhoça (downtown)' },
    empresa: 'Jotur',
    linhas: ['0380'],
    sai_de: { es: 'TICEN, Plataforma C', pt: 'TICEN, Plataforma C', en: 'TICEN, Platform C' },
    pagamento: {
      es: 'Cartão (más barato) o efectivo. Recarga del cartão en la app Cittamobi.',
      pt: 'Cartão (mais barato) ou dinheiro. Recarga do cartão no app Cittamobi.',
      en: 'Card (cheaper) or cash. Top up the card in the Cittamobi app.',
    },
    tarifa: 'R$ 10,10 (cartão) / R$ 10,50 (dinheiro)',
    praias: [],
    fonte: 'https://www2.jotur.com.br/map-v2/api.php/v2/route?service_id=dia_util&route_short_name=0380&start=centro-de-florianopolis&end=centro-de-palhoca&route_id=',
    consultado: CONSULTA,
  },
  {
    id: 'pinheira-guarda',
    destino: { es: 'Pinheira y Guarda do Embaú (Palhoça)', pt: 'Pinheira e Guarda do Embaú (Palhoça)', en: 'Pinheira and Guarda do Embaú (Palhoça)' },
    empresa: 'Jotur',
    linhas: ['11140'],
    sai_de: { es: 'TICEN, Plataforma C', pt: 'TICEN, Plataforma C', en: 'TICEN, Platform C' },
    pagamento: {
      es: 'Ómnibus de línea común (no hace falta ir a la rodoviária). Cartão o efectivo; pocas salidas: 12 en día hábil, 4 el sábado y 3 el domingo.',
      pt: 'Ônibus de linha comum (não precisa ir à rodoviária). Cartão ou dinheiro; poucas saídas: 12 em dia útil, 4 no sábado e 3 no domingo.',
      en: 'Regular line bus (no need for the long-distance station). Card or cash; few departures: 12 on weekdays, 4 on Saturday, 3 on Sunday.',
    },
    tarifa: 'R$ 19,20 (cartão) / R$ 19,75 (dinheiro)',
    praias: ['pinheira', 'guarda'],
    nota: {
      es: 'Ojo: los ómnibus que dicen solo "Guarda" (ej. 0352) van a Guarda do Cubatão, no a la Guarda do Embaú.',
      pt: 'Atenção: os ônibus que dizem só "Guarda" (ex.: 0352) vão para a Guarda do Cubatão, não para a Guarda do Embaú.',
      en: 'Careful: buses signed just "Guarda" (e.g. 0352) go to Guarda do Cubatão, not Guarda do Embaú.',
    },
    fonte: 'https://www2.jotur.com.br/map-v2/api.php/v2/route?service_id=dia_util&route_short_name=11140&start=centro-de-florianopolis&end=guarda-do-embau&route_id=176',
    fonte_extra: 'https://www2.jotur.com.br/map-v2/api.php/v2/route-by-district?start=centro-de-florianopolis&end=guarda-do-embau&service_id=dia_util',
    consultado: CONSULTA,
  },
  {
    id: 'enseada-brito',
    destino: { es: 'Enseada de Brito (Palhoça)', pt: 'Enseada de Brito (Palhoça)', en: 'Enseada de Brito (Palhoça)' },
    empresa: 'Jotur',
    linhas: ['11120'],
    sai_de: { es: 'TICEN, Plataforma C', pt: 'TICEN, Plataforma C', en: 'TICEN, Platform C' },
    pagamento: {
      es: 'Cartão (más barato) o efectivo. Pocas salidas por día.',
      pt: 'Cartão (mais barato) ou dinheiro. Poucas saídas por dia.',
      en: 'Card (cheaper) or cash. Few departures per day.',
    },
    tarifa: 'R$ 10,10 (cartão) / R$ 10,50 (dinheiro)',
    praias: ['enseadabrito'],
    fonte: 'https://www2.jotur.com.br/map-v2/api.php/v2/route?service_id=dia_util&route_short_name=11120&start=centro-de-florianopolis&end=enseada-do-brito&route_id=526',
    consultado: CONSULTA,
  },
  {
    id: 'biguacu',
    destino: { es: 'Biguaçu (Centro)', pt: 'Biguaçu (Centro)', en: 'Biguaçu (downtown)' },
    empresa: 'Biguaçu Transportes Coletivos',
    linhas: ['44300'],
    sai_de: { es: 'TICEN, Plataforma D', pt: 'TICEN, Plataforma D', en: 'TICEN, Platform D' },
    pagamento: { es: 'Cartão (más barato) o efectivo.', pt: 'Cartão (mais barato) ou dinheiro.', en: 'Card (cheaper) or cash.' },
    tarifa: 'R$ 10,10 (cartão) / R$ 10,50 (dinheiro)',
    praias: [],
    fonte: BIGUACU_HORARIOS,
    consultado: CONSULTA,
  },
  {
    id: 'gcr-palmas',
    destino: { es: 'Governador Celso Ramos: Palmas', pt: 'Governador Celso Ramos: Palmas', en: 'Governador Celso Ramos: Palmas' },
    empresa: 'Biguaçu Transportes Coletivos',
    linhas: ['43300'],
    sai_de: { es: 'TICEN, Plataforma D', pt: 'TICEN, Plataforma D', en: 'TICEN, Platform D' },
    pagamento: {
      es: 'Cartão (más barato) o efectivo. Hay salidas todos los días, pero pocas.',
      pt: 'Cartão (mais barato) ou dinheiro. Tem saídas todos os dias, mas poucas.',
      en: 'Card (cheaper) or cash. Runs every day, but with few departures.',
    },
    tarifa: 'R$ 12,08 (cartão) / R$ 12,50 (dinheiro)',
    praias: ['palmas'],
    fonte: BIGUACU_HORARIOS,
    consultado: CONSULTA,
  },
  {
    id: 'gcr-armacao',
    destino: { es: 'Governador Celso Ramos: Armação da Piedade', pt: 'Governador Celso Ramos: Armação da Piedade', en: 'Governador Celso Ramos: Armação da Piedade' },
    empresa: 'Biguaçu Transportes Coletivos',
    linhas: ['10300'],
    sai_de: { es: 'TICEN, Plataforma D', pt: 'TICEN, Plataforma D', en: 'TICEN, Platform D' },
    pagamento: {
      es: 'Cartão o efectivo. Muy pocas salidas y solo en días hábiles.',
      pt: 'Cartão ou dinheiro. Pouquíssimas saídas e só em dias úteis.',
      en: 'Card or cash. Very few departures, weekdays only.',
    },
    tarifa: 'R$ 12,08 (cartão) / R$ 12,50 (dinheiro)',
    praias: ['armacaopiedade'],
    fonte: BIGUACU_HORARIOS,
    consultado: CONSULTA,
  },
  // ganchosdefora: sem fonte que ligue uma linha a Ganchos de Fora.
];

export const DICAS_ONIBUS = [
  {
    id: 'integracao-3h',
    titulo: { es: 'Pagás una vez, cambiás de ómnibus', pt: 'Paga uma vez, troca de ônibus', en: 'Pay once, change buses' },
    texto: {
      es: 'El sistema es integrado: pagás un pasaje y podés hacer varios trasbordos en los terminales o paradas dentro de 3 horas.',
      pt: 'O sistema é integrado: você paga uma passagem e pode fazer várias trocas nos terminais ou pontos em até 3 horas.',
      en: 'The network is integrated: one fare lets you transfer at terminals or stops for up to 3 hours.',
    },
    fonte: NSC_PRAIAS_2025,
  },
  {
    id: 'ir-ao-terminal',
    titulo: { es: 'Pensá en terminales', pt: 'Pense em terminais', en: 'Think in terminals' },
    texto: {
      es: 'Casi ninguna playa tiene ómnibus directo desde el Centro: vas al terminal de la región (TICAN, TISAN, TILAG o TIRIO) y ahí tomás la línea de la playa.',
      pt: 'Quase nenhuma praia tem ônibus direto do Centro: vá ao terminal da região (TICAN, TISAN, TILAG ou TIRIO) e lá pegue a linha da praia.',
      en: 'Few beaches have a direct bus from downtown: ride to the area terminal (TICAN, TISAN, TILAG or TIRIO) and take the beach line there.',
    },
    fonte: NSC_PRAIAS_2025,
  },
  {
    id: 'diretos-so-dia-util',
    titulo: { es: 'Líneas "D-" directas', pt: 'Linhas "D-" diretas', en: '"D-" direct lines' },
    texto: {
      es: 'Las líneas con "D-" (D-264, D-266, D-564) van del TICEN directo a la playa, pero solo en días hábiles.',
      pt: 'As linhas com "D-" (D-264, D-266, D-564) vão do TICEN direto à praia, mas só em dias úteis.',
      en: 'Lines starting with "D-" (D-264, D-266, D-564) go straight from TICEN to the beach, but only on weekdays.',
    },
    fonte: NSC_PRAIAS_2025,
  },
  {
    id: 'executivo',
    titulo: { es: 'Executivo ("amarelinho")', pt: 'Executivo ("amarelinho")', en: 'Executivo ("amarelinho")' },
    texto: {
      es: 'Ómnibus con aire y asientos más cómodos que van directo a varias playas. Cuesta R$ 20,00 (cartão, QR Code o Pix) y sale del Terminal Cidade de Florianópolis.',
      pt: 'Ônibus com ar-condicionado e bancos mais confortáveis, direto para várias praias. Custa R$ 20,00 (cartão, QR Code ou Pix) e sai do Terminal Cidade de Florianópolis.',
      en: 'Air-conditioned bus with comfier seats, direct to several beaches. R$ 20.00 (card, QR Code or Pix), leaving from Terminal Cidade de Florianópolis.',
    },
    fonte: FENIX_HOME,
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/executivo-jurere,1123',
  },
  {
    id: 'executivo-sem-domingo',
    titulo: { es: 'Domingo, menos ómnibus', pt: 'Domingo, menos ônibus', en: 'Sundays: fewer buses' },
    texto: {
      es: 'Los Executivo a Jurerê, Ingleses/Santinho y Barra da Lagoa corren de lunes a sábado; el domingo no aparecen horarios. El sábado ya hay pocas salidas.',
      pt: 'Os Executivos para Jurerê, Ingleses/Santinho e Barra da Lagoa rodam de segunda a sábado; no domingo não há horários. No sábado já são poucas saídas.',
      en: 'Executivo buses to Jurerê, Ingleses/Santinho and Barra da Lagoa run Monday to Saturday, with no Sunday times. Saturdays already have few trips.',
    },
    fonte: 'https://www.consorciofenix.com.br/horarios/executivo-ingleses-santinho,1121',
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/executivo-barra-da-lagoa,2120',
  },
  {
    id: 'madrugadao',
    titulo: { es: 'Ómnibus de madrugada: Madrugadão', pt: 'Ônibus de madrugada: Madrugadão', en: 'Late-night buses: Madrugadão' },
    texto: {
      es: 'De madrugada corren las líneas Madrugadão, con muy pocos horarios. Ej.: la 201 (Jurerê / Canasvieiras) sale del TICAN a las 02:20 y 03:45.',
      pt: 'De madrugada rodam as linhas Madrugadão, com pouquíssimos horários. Ex.: a 201 (Jurerê / Canasvieiras) sai do TICAN às 02:20 e 03:45.',
      en: 'Late at night the Madrugadão lines run, with very few trips. E.g. the 201 (Jurerê / Canasvieiras) leaves TICAN at 02:20 and 03:45.',
    },
    fonte: 'https://www.consorciofenix.com.br/horarios/madrugadao-norte-jurere-canasvieiras,201',
    fonte_extra: FENIX_HORARIOS, // lista: 100, 102, 200, 201, 300, 301, 500, 501, 600, 604
  },
  {
    id: 'domingo-na-faixa',
    titulo: { es: 'Domingo gratis ("Domingo na Faixa")', pt: 'Domingo grátis ("Domingo na Faixa")', en: 'Free Sundays ("Domingo na Faixa")' },
    texto: {
      es: 'El último domingo de cada mes los ómnibus convencionales son gratis. En el verano 2025/26 valió todos los domingos del 28/12 al 22/02 (menos Carnaval); confirmá si se repite.',
      pt: 'No último domingo de cada mês os ônibus convencionais são grátis. No verão 2025/26 valeu em todos os domingos de 28/12 a 22/02 (menos Carnaval); confirme se se repete.',
      en: 'On the last Sunday of each month regular buses are free. In summer 2025/26 it applied every Sunday from Dec 28 to Feb 22 (except Carnival); check if it repeats.',
    },
    fonte: 'https://diariodotransporte.com.br/2025/12/24/transporte-coletivo-de-florianopolis-sc-sera-gratuito-em-oito-domingos-durante-o-verao/',
  },
  {
    id: 'cartao-turista',
    titulo: { es: 'Cartão para turista', pt: 'Cartão para turista', en: 'Tourist card' },
    texto: {
      es: 'Existe la modalidad Turista del cartão Passe Rápido: el pasaje sale R$ 7,20 y la primera vía, a diferencia de las otras, no es gratis. Se hace en la oficina al lado del TICEN con documento.',
      pt: 'Existe a modalidade Turista do cartão Passe Rápido: a passagem sai R$ 7,20 e a primeira via, ao contrário das outras, não é grátis. Faz na sede ao lado do TICEN com documento.',
      en: 'There is a Tourist version of the Passe Rápido card: R$ 7.20 per ride, and unlike other cards the first one is not free. Get it at the office next to TICEN with ID.',
    },
    fonte: FENIX_FAQ,
  },
  {
    id: 'recarga-terminal',
    titulo: { es: 'Recargá en el terminal', pt: 'Recarregue no terminal', en: 'Top up at the terminal' },
    texto: {
      es: 'En las boleterías de los terminales todavía aceptan efectivo para recargar el cartão, y hay máquinas de autoatención con Pix.',
      pt: 'Nas bilheterias dos terminais ainda aceitam dinheiro para recarregar o cartão, e há terminais de autoatendimento com Pix.',
      en: 'Terminal ticket offices still take cash to top up your card, and there are self-service machines with Pix.',
    },
    fonte: 'https://diariodotransporte.com.br/2025/12/27/florianopolis-sc-acaba-com-pagamento-em-dinheiro-nos-onibus-a-partir-de-janeiro-de-2026/',
  },
  {
    id: 'elevador',
    titulo: { es: 'Accesibilidad: horarios con "E"', pt: 'Acessibilidade: horários com "E"', en: 'Accessibility: times marked "E"' },
    texto: {
      es: 'En la tabla de horarios del Consórcio Fênix, la "E" al lado de la hora indica ómnibus con elevador para silla de ruedas.',
      pt: 'Na tabela de horários do Consórcio Fênix, o "E" ao lado da hora indica ônibus com elevador para cadeira de rodas.',
      en: 'In the Consórcio Fênix timetables, an "E" next to the time means the bus has a wheelchair lift.',
    },
    fonte: 'https://www.consorciofenix.com.br/horarios/madrugadao-norte-jurere-canasvieiras,201',
  },
  {
    id: 'integracao-metropolitana',
    titulo: { es: 'Intermunicipal: 120 minutos', pt: 'Intermunicipal: 120 minutos', en: 'Intercity: 120 minutes' },
    texto: {
      es: 'Con el cartão de Jotur podés combinar ómnibus entre Palhoça, Florianópolis, São José y Biguaçu pagando un solo pasaje intermunicipal, dentro de 120 minutos.',
      pt: 'Com o cartão da Jotur você combina ônibus entre Palhoça, Florianópolis, São José e Biguaçu pagando uma só tarifa intermunicipal, em até 120 minutos.',
      en: 'With the Jotur card you can combine buses between Palhoça, Florianópolis, São José and Biguaçu for one intercity fare, within 120 minutes.',
    },
    fonte: 'https://www.jotur.com.br/',
  },
];

export const APPS_ONIBUS = [
  {
    id: 'floripa-no-ponto',
    nome: 'Floripa no Ponto 2.0',
    texto: {
      es: 'App oficial de los ómnibus de Florianópolis: previsión de llegada, mapa de líneas, planificador, horarios y recarga del cartão.',
      pt: 'App oficial dos ônibus de Florianópolis: previsão de chegada, mapa das linhas, planejador, horários e recarga do cartão.',
      en: 'Official Florianópolis bus app: arrival predictions, line maps, trip planner, timetables and card top-up.',
    },
    fonte: 'https://www.consorciofenix.com.br/app',
  },
  {
    id: 'cittamobi',
    nome: 'Cittamobi',
    texto: {
      es: 'Para los ómnibus intermunicipales (São José, Palhoça, Biguaçu, Gov. Celso Ramos): ómnibus en tiempo real, rutas y recarga del cartão.',
      pt: 'Para os ônibus intermunicipais (São José, Palhoça, Biguaçu, Gov. Celso Ramos): ônibus em tempo real, rotas e recarga do cartão.',
      en: 'For intercity buses (São José, Palhoça, Biguaçu, Gov. Celso Ramos): real-time buses, routes and card top-up.',
    },
    fonte: 'https://diariodotransporte.com.br/2026/09/07/grande-floripa-cittamobi-permite-acompanhar-onibus-intermunicipais-em-tempo-real/',
  },
  {
    id: 'google-moovit',
    nome: 'Google Maps / Moovit',
    texto: {
      es: 'Muchos locales los usan como alternativa, pero el horario oficial es el del Floripa no Ponto o el sitio del Consórcio Fênix.',
      pt: 'Muitos moradores usam como alternativa, mas o horário oficial é o do Floripa no Ponto ou do site do Consórcio Fênix.',
      en: 'Many locals use them as a backup, but official times are in Floripa no Ponto or on the Consórcio Fênix site.',
    },
    fonte: 'https://www.nsctotal.com.br/?p=6853328', // NSC Total, 16/05/2023
    antigo: true,
  },
];

export const CONFERIDO = false;
