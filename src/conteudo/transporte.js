// Transporte público da Grande Florianópolis. Pesquisa de 06/12/2026, revista em 24/12/2026 (quadros do Consórcio Fênix lidos linha a linha), cada item com fonte. conferido:false até o dono revisar.
// Números de linha exatamente como a fonte mostra (consulta 06/12/2026). antigo:true = fonte anterior a 2024.
// Fora deste arquivo de propósito (já existem no app): fim do dinheiro a bordo, Pix R$ 7,70, cartão R$ 6,20,
// linhas do aeroporto 431/477/V-468, Uber/táxi, barco da Costa da Lagoa, Tembici.

const CONSULTA = '2026-12-06';
const REVISTO = '2026-12-24';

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
      es: 'Jurerê, Daniela, Sambaqui y Santo Antônio de Lisboa. Desde el Centro: 332 o 331 (lunes a sábado) o 221 (todos los días). La 212 solo hace la vuelta, en días hábiles.',
      pt: 'Jurerê, Daniela, Sambaqui e Santo Antônio de Lisboa. Do Centro: 332 ou 331 (segunda a sábado) ou 221 (todos os dias). A 212 só faz a volta, em dia útil.',
      en: 'Jurerê, Daniela, Sambaqui and Santo Antônio de Lisboa. From downtown: 332 or 331 (Mon to Sat) or 221 (every day). The 212 only runs back to downtown, on weekdays.',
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
      es: 'Barrios del centro-norte (Saco Grande, Cacupé, Pantanal). Poco uso para playas. Desde el Centro: 110 en días hábiles; 131 el fin de semana.',
      pt: 'Bairros do centro-norte (Saco Grande, Cacupé, Pantanal). Pouco uso para praia. Do Centro: 110 em dia útil; 131 no fim de semana.',
      en: 'Neighborhoods such as Saco Grande, Cacupé and Pantanal. Rarely needed for beaches. From downtown: 110 on weekdays; 131 on weekends.',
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
      es: 'Tomás la 332 o la 331 hasta el TISAN (domingos, la 221) y ahí la 272 Jurerê. Sin trasbordo: el Executivo 1123 sale del Terminal Cidade de Florianópolis (lunes a sábado).',
      pt: 'Pegue a 332 ou a 331 até o TISAN (domingo, a 221) e lá a 272 Jurerê. Sem troca: o Executivo 1123 sai do Terminal Cidade de Florianópolis (segunda a sábado).',
      en: 'Take the 332 or 331 to TISAN (Sundays, the 221), then the 272 Jurerê. No transfer: Executivo 1123 leaves from Terminal Cidade de Florianópolis (Mon to Sat).',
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
      es: 'Del TICAN, la 264 sale todos los días y la 277 Balneário Ingleses en días hábiles. En días hábiles la D-264 va directo desde el TICEN; también está el Executivo 1121.',
      pt: 'Do TICAN, a 264 sai todos os dias e a 277 Balneário Ingleses em dia útil. Em dias úteis a D-264 vai direto do TICEN; há também o Executivo 1121.',
      en: 'From TICAN, the 264 runs every day and the 277 Balneário Ingleses on weekdays. On weekdays the D-264 runs direct from TICEN; there is also Executivo 1121.',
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
      es: 'Tomás la 332 o la 331 hasta el TISAN (domingos, la 221) y ahí la 271 Daniela. Agua calma, ideal para familias.',
      pt: 'Pegue a 332 ou a 331 até o TISAN (domingo, a 221) e lá a 271 Daniela. Água calma, boa para famílias.',
      en: 'Take the 332 or 331 to TISAN (Sundays, the 221), then the 271 Daniela. Calm water, good for families.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  pontadascanas: {
    linhas: ['265'],
    troca: 'tican',
    texto: {
      es: 'Tomás la 210 hasta el TICAN y ahí la 265 Ponta das Canas: solo en días hábiles y con 4 horarios. Mirá la hora antes de salir.',
      pt: 'Pegue a 210 até o TICAN e lá a 265 Ponta das Canas: só em dia útil e com 4 horários. Veja a hora antes de sair.',
      en: 'Take the 210 to TICAN, then the 265 Ponta das Canas: weekdays only, with 4 trips. Check the time before you go.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  bomjesus: {
    linhas: ['260', 'D-260', '1126'],
    troca: 'tican',
    texto: {
      es: 'Del TICAN, la 260 Cachoeira do Bom Jesus, todos los días. Solo en días hábiles: la D-260 desde el TICEN (un horario) y el Executivo 1126 Cachoeira.',
      pt: 'Do TICAN, a 260 Cachoeira do Bom Jesus, todos os dias. Só em dia útil: a D-260 do TICEN (um horário) e o Executivo 1126 Cachoeira.',
      en: 'From TICAN, the 260 Cachoeira do Bom Jesus, every day. Weekdays only: the D-260 from TICEN (one trip) and Executivo 1126 Cachoeira.',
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
      es: 'Del TICAN, la 281 Costa do Moçambique, todos los días, o la 284 (días hábiles, 4 horarios). Executivo: 1128 Costa do Moçambique.',
      pt: 'Do TICAN, a 281 Costa do Moçambique, todos os dias, ou a 284 (dia útil, 4 horários). Executivo: 1128 Costa do Moçambique.',
      en: 'From TICAN, the 281 Costa do Moçambique, every day, or the 284 (weekdays, 4 trips). Executivo: 1128 Costa do Moçambique.',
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
    linhas: ['563', 'V-563', '560', 'D-564'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO, la 563 Costa de Dentro pasa por la Armação (también el fin de semana, cuando además corre la 560). En días hábiles la D-564 va directo desde el TICEN.',
      pt: 'Do TIRIO, a 563 Costa de Dentro passa pela Armação (também no fim de semana, quando roda ainda a 560). Em dias úteis a D-564 vai direto do TICEN.',
      en: 'From TIRIO, the 563 Costa de Dentro passes through Armação (weekends too, when the 560 also runs). On weekdays the D-564 runs direct from TICEN.',
    },
    fonte: NSC_PRAIAS_2025,
    fonte_extra: 'https://www.consorciofenix.com.br/horarios/costa-de-dentro,563',
    consultado: CONSULTA,
  },
  pantano: {
    linhas: ['564', '563', 'D-564', '4125', '4120'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO: en días hábiles la 564 Pântano do Sul; el fin de semana la 563. En días hábiles la D-564 sale directo del TICEN. Executivo: 4125 (días hábiles) y 4120 (sábado).',
      pt: 'Do TIRIO: em dia útil a 564 Pântano do Sul; no fim de semana a 563. Em dias úteis a D-564 sai direto do TICEN. Executivo: 4125 (dia útil) e 4120 (sábado).',
      en: 'From TIRIO: on weekdays the 564 Pântano do Sul; on weekends the 563. On weekdays the D-564 runs direct from TICEN. Executivo: 4125 (weekdays) and 4120 (Saturday).',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  ribeirao: {
    linhas: ['565', '561', 'D-565', '4123'],
    troca: 'tirio',
    texto: {
      es: 'Del TIRIO: la 565 Ribeirão da Ilha en días hábiles y la 561 Caieira da Barra do Sul todos los días. Desde el Centro, en días hábiles: D-565 y Executivo 4123.',
      pt: 'Do TIRIO: a 565 Ribeirão da Ilha em dia útil e a 561 Caieira da Barra do Sul todos os dias. Do Centro, em dia útil: D-565 e Executivo 4123.',
      en: 'From TIRIO: the 565 Ribeirão da Ilha on weekdays and the 561 Caieira da Barra do Sul every day. From downtown, on weekdays: D-565 and Executivo 4123.',
    },
    fonte: FENIX_HORARIOS,
    consultado: CONSULTA,
  },
  // matadeiro, solidao, acores: sem fonte confiável de linha/ponto (não inventar).

  // ---------- Baías ----------
  santoantonio: {
    linhas: ['332', '331', '221'],
    troca: null,
    texto: {
      es: 'La 332 y la 331 (lunes a sábado) o la 221 (todos los días) te dejan en el TISAN, que está en Santo Antônio de Lisboa. Para volver, en días hábiles también está la 212 directa.',
      pt: 'A 332 e a 331 (segunda a sábado) ou a 221 (todos os dias) deixam você no TISAN, que fica em Santo Antônio de Lisboa. Na volta, em dia útil, há também a 212 direta.',
      en: 'The 332 and 331 (Mon to Sat) or the 221 (every day) drop you at TISAN, which is in Santo Antônio de Lisboa. Going back on weekdays, there is also the direct 212.',
    },
    fonte: FENIX_HORARIOS,
    fonte_extra: NSC_PRAIAS_2025,
    consultado: CONSULTA,
  },
  sambaqui: {
    linhas: ['365', '366'],
    troca: 'tisan',
    texto: {
      es: 'Tomás la 332 o la 331 hasta el TISAN (domingos, la 221) y ahí la 365 Sambaqui (o la 366 Barra do Sambaqui).',
      pt: 'Pegue a 332 ou a 331 até o TISAN (domingo, a 221) e lá a 365 Sambaqui (ou a 366 Barra do Sambaqui).',
      en: 'Take the 332 or 331 to TISAN (Sundays, the 221), then the 365 Sambaqui (or the 366 Barra do Sambaqui).',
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
  // 24/12/2026: linhas que faltavam em Palhoça e GCR, e as cidades novas
  {"id":"palhoca-06","destino":{"es":"Pinheira y Guarda do Embaú, desde Palhoça","pt":"Pinheira e Guarda do Embaú, saindo de Palhoça","en":"Pinheira and Guarda do Embaú, from Palhoça"},"empresa":"Jotur (municipal)","linhas":["06"],"sai_de":{"es":"Ponte do Imaruim, en Palhoça","pt":"Ponte do Imaruim, em Palhoça","en":"Ponte do Imaruim, in Palhoça"},"pagamento":{"es":"Cartão (más barato) o efectivo. 18 salidas en días hábiles, de 6:50 a 23:35, también por Praia do Sonho.","pt":"Cartão (mais barato) ou dinheiro. 18 saídas em dia útil, das 6:50 às 23:35, também pela Praia do Sonho.","en":"Card (cheaper) or cash. 18 weekday trips, 6:50 am to 11:35 pm, also via Praia do Sonho."},"tarifa":"R$ 6,66 (cartão) / R$ 7,00 (dinheiro)","praias":["sonho"],"fonte":"https://www2.jotur.com.br/map-v2/api.php/v2/route?service_id=dia_util&route_short_name=06&start=centro-de-palhoca&end=guarda-do-embau&route_id=1177","consultado":"2026-12-24"},
  {"id":"gcr-ganchos","destino":{"es":"Governador Celso Ramos: Ganchos","pt":"Governador Celso Ramos: Ganchos","en":"Governador Celso Ramos: Ganchos"},"empresa":"Biguaçu Transportes Coletivos","linhas":["44700","44600"],"sai_de":{"es":"TICEN, Plataforma D","pt":"TICEN, Plataforma D","en":"TICEN, Platform D"},"pagamento":{"es":"Cartão o efectivo. Cerca de 1 h 30. Todos los días: 13 salidas en días hábiles, 7 el sábado y 6 el domingo.","pt":"Cartão ou dinheiro. Cerca de 1 h 30. Todos os dias: 13 saídas em dia útil, 7 no sábado e 6 no domingo.","en":"Card or cash. About 1 h 30. Every day: 13 weekday trips, 7 on Saturday, 6 on Sunday."},"tarifa":"R$ 12,18 (cartão) / R$ 12,50 (dinheiro)","praias":["cantodosganchos"],"fonte":"https://www.tcbiguacu.com.br/horarios","consultado":"2026-12-24"},
  {"id":"gcr-circular","destino":{"es":"Dentro de Governador Celso Ramos: Circular gratis","pt":"Dentro de Governador Celso Ramos: Circular grátis","en":"Within Governador Celso Ramos: free Circular"},"empresa":"Biguaçu Transportes Coletivos","linhas":["80001"],"sai_de":{"es":"Areias de Cima; sentido norte (por Jordão) y sentido sur (por Armação)","pt":"Areias de Cima; sentido norte (via Jordão) e sentido sul (via Armação)","en":"Areias de Cima; northbound (via Jordão) and southbound (via Armação)"},"pagamento":{"es":"Gratis para todos, sin registro ni documento. Todos los días, de 5:30 a 22:00; la vuelta dura unos 55 minutos.","pt":"Grátis para todos, sem cadastro nem documento. Todos os dias, das 5:30 às 22:00; a volta dura uns 55 minutos.","en":"Free for everyone, no sign-up or ID. Every day, 5:30 am to 10 pm; the loop takes about 55 minutes."},"tarifa":"R$ 0,00","praias":[],"fonte":"https://www.tcbiguacu.com.br/horarios","consultado":"2026-12-24"},
  {"id":"tijucas-rita-maria","destino":{"es":"Tijucas","pt":"Tijucas","en":"Tijucas"},"empresa":"Catarinense / Reunidas","linhas":[],"sai_de":{"es":"Terminal Rita Maria, Florianópolis (rodoviaria)","pt":"Rodoviária Rita Maria, Florianópolis","en":"Rita Maria long-distance station, Florianópolis"},"pagamento":{"es":"Se compra online o en boletería. De 50 min a 1 h 15; unos 20 horarios por día. El precio cambia según la fecha.","pt":"Compra on-line ou no guichê. De 50 min a 1 h 15; cerca de 20 horários por dia. O preço muda com a data.","en":"Buy online or at the counter. 50 min to 1 h 15; about 20 trips a day. Prices vary by date."},"tarifa":"R$ 27,69 a R$ 38,89","praias":[],"fonte":"https://queropassagem.com.br/onibus/florianopolis-sc-para-tijucas-sc","consultado":"2026-12-24"},
  {"id":"itapema-rita-maria","destino":{"es":"Itapema (para seguir a Porto Belo y Bombinhas)","pt":"Itapema (para seguir a Porto Belo e Bombinhas)","en":"Itapema (to continue to Porto Belo and Bombinhas)"},"empresa":"Catarinense","linhas":[],"sai_de":{"es":"Terminal Rita Maria, Florianópolis (rodoviaria)","pt":"Rodoviária Rita Maria, Florianópolis","en":"Rita Maria long-distance station, Florianópolis"},"pagamento":{"es":"Se compra online o en boletería. Es el camino con más horarios: de Itapema seguís a Porto Belo con Praiana.","pt":"Compra on-line ou no guichê. É o caminho com mais horários: de Itapema siga a Porto Belo pela Praiana.","en":"Buy online or at the counter. The route with the most trips: from Itapema continue to Porto Belo with Praiana."},"tarifa":"desde R$ 36,42","praias":[],"fonte":"https://queropassagem.com.br/onibus/florianopolis-sc-para-itapema-sc","consultado":"2026-12-24"},
  {"id":"portobelo-praiana","destino":{"es":"Porto Belo, desde Itapema, Balneário Camboriú o Tijucas","pt":"Porto Belo, saindo de Itapema, Balneário Camboriú ou Tijucas","en":"Porto Belo, from Itapema, Balneário Camboriú or Tijucas"},"empresa":"Viação Praiana","linhas":["0052-01","0052-03"],"sai_de":{"es":"Terminal José Carlos Moreira, en Porto Belo","pt":"Terminal José Carlos Moreira, em Porto Belo","en":"José Carlos Moreira terminal, in Porto Belo"},"pagamento":{"es":"De lunes a sábado. Itapema R$ 4,80, Tijucas R$ 8,10, Balneário Camboriú R$ 8,45. Mirá los horarios en el sitio de Praiana.","pt":"De segunda a sábado. Itapema R$ 4,80, Tijucas R$ 8,10, Balneário Camboriú R$ 8,45. Veja os horários no site da Praiana.","en":"Monday to Saturday. Itapema R$ 4.80, Tijucas R$ 8.10, Balneário Camboriú R$ 8.45. See the timetable on Praiana’s site."},"tarifa":"R$ 4,80 a R$ 8,45","praias":[],"fonte":"https://praiana.com.br/wp-content/uploads/2026/09/Informativo-de-Tarifas-Viacao-Praiana.pdf","consultado":"2026-12-24"},
  {"id":"portobelo-circular","destino":{"es":"Dentro de Porto Belo: Circular gratis","pt":"Dentro de Porto Belo: Circular grátis","en":"Within Porto Belo: free Circular"},"empresa":"Viação Praiana","linhas":["0600"],"sai_de":{"es":"Araçá y Sertão do Valongo; pasa por la terminal, el Centro y Perequê","pt":"Araçá e Sertão do Valongo; passa pela rodoviária, Centro e Perequê","en":"Araçá and Sertão do Valongo; via the terminal, downtown and Perequê"},"pagamento":{"es":"Gratis para todos en 2026, de lunes a sábado. Para 2027 todavía no hay confirmación.","pt":"Grátis para todos em 2026, de segunda a sábado. Para 2027 ainda não há confirmação.","en":"Free for everyone in 2026, Monday to Saturday. Not yet confirmed for 2027."},"tarifa":"R$ 0,00","praias":["araca"],"fonte":"https://www.portalitapema.com/governo-de-porto-belo-amplia-itinerarios-do-circular-praiana-tarifa-zero/","consultado":"2026-12-24"},
  {"id":"bombinhas-gratis","destino":{"es":"Dentro de Bombinhas: colectivo gratis","pt":"Dentro de Bombinhas: ônibus grátis","en":"Within Bombinhas: free bus"},"empresa":"Prefeitura de Bombinhas","linhas":[],"sai_de":{"es":"Costão de Bombas","pt":"Costão de Bombas","en":"Costão de Bombas"},"pagamento":{"es":"Gratis, también para turistas, sin registro. Pasa cada mucho tiempo y no llega a todas las playas: pedí el horario en Información Turística, (47) 3393-7320. De lunes a viernes hay otro, también gratis, a la terminal de Porto Belo.","pt":"Grátis, também para turistas, sem cadastro. Tem intervalos longos e não chega a todas as praias: peça o horário na Informação Turística, (47) 3393-7320. De segunda a sexta há outro, também grátis, até a rodoviária de Porto Belo.","en":"Free, for visitors too, no sign-up. It runs far apart and does not reach every beach: ask Tourist Information for times, +55 47 3393-7320. Monday to Friday there is another free bus to the Porto Belo terminal."},"tarifa":"R$ 0,00","praias":["praiabombas"],"fonte":"https://vivabombinhas.com/blog/como-se-locomover-em-bombinhas-sem-carro-o-onibus-gratuito-e-as-outras-opcoes/","consultado":"2026-12-24"},
  // ganchosdefora: sem fonte que ligue uma linha a Ganchos de Fora.
];

// Avisos com prazo: `ate` = último dia em que aparecem (data de Brasília). A tela mostra no topo e tira sozinha.
export const AVISOS_ONIBUS = [
  {
    id: 'greve-jan-2027', ate: '2027-01-10', revisto: REVISTO,
    titulo: { es: 'Paro de colectivos: suspendido hasta el 4/1', pt: 'Greve de ônibus: suspensa até 4/1', en: 'Bus strike: suspended until Jan 4' },
    texto: {
      es: 'Hubo paro en la Grande Florianópolis del 21 al 23/12. Quedó suspendido hasta el 4/1/2027 y puede volver si no hay acuerdo. Desde esa fecha, confirmá antes de salir.',
      pt: 'Houve greve na Grande Florianópolis de 21 a 23/12. Ela foi suspensa até 4/1/2027 e pode voltar se não houver acordo. A partir dessa data, confirme antes de sair.',
      en: 'There was a strike in Greater Florianópolis from Dec 21 to 23. It is suspended until Jan 4, 2027 and may resume without a deal. From then on, check before you go.',
    },
    fonte: 'https://diariodotransporte.com.br/2026/12/23/rodoviarios-suspendem-greve-de-onibus-na-grande-florianopolis-ate-4-de-janeiro-de-2027/',
  },
  {
    id: 'fim-de-ano-2026', ate: '2027-01-03', revisto: REVISTO,
    titulo: { es: 'Horarios de fin de año (Florianópolis)', pt: 'Horários de fim de ano (Florianópolis)', en: 'Holiday timetables (Florianópolis)' },
    texto: {
      es: '24/12 y 31/12: horario de sábado. 25/12 y 1/1: horario de domingo. 26 al 30/12: normal. 2/1: sábado. 3/1: domingo.',
      pt: '24/12 e 31/12: horário de sábado. 25/12 e 1/1: horário de domingo. 26 a 30/12: normal. 2/1: sábado. 3/1: domingo.',
      en: 'Dec 24 and 31: Saturday timetable. Dec 25 and Jan 1: Sunday timetable. Dec 26 to 30: regular. Jan 2: Saturday. Jan 3: Sunday.',
    },
    fonte: 'https://www.consorciofenix.com.br/noticias/operacao-de-final-de-ano-do-transporte-coletivo-de-florianopolis,815',
  },
  {
    id: 'passe-rapido-fim-de-ano', ate: '2027-01-03', revisto: REVISTO,
    titulo: { es: 'Oficina del cartão Turista: cierra en las fiestas', pt: 'Sede do cartão Turista: fecha nas festas', en: 'Tourist card office: holiday closures' },
    texto: {
      es: '24/12 hasta las 12h, cerrada del 25 al 27/12; 31/12 hasta las 11h, cerrada del 1 al 3/1. La carga se sigue vendiendo en la Plataforma B del TICEN.',
      pt: '24/12 até as 12h, fechada de 25 a 27/12; 31/12 até as 11h, fechada de 1 a 3/1. O crédito segue à venda na Plataforma B do TICEN.',
      en: 'Dec 24 until noon, closed Dec 25 to 27; Dec 31 until 11am, closed Jan 1 to 3. Top-ups are still sold at TICEN Platform B.',
    },
    fonte: 'https://www.consorciofenix.com.br/noticias/horario-de-atendimento-do-passe-rapido-durante-o-final-do-ano,896',
  },
];

export const DICAS_ONIBUS = [
  {
    id: 'interpraias',
    titulo: { es: 'Entre playas del norte: 294 Interpraias', pt: 'Entre praias do norte: 294 Interpraias', en: 'Between northern beaches: 294 Interpraias' },
    texto: {
      es: 'La 294 Interpraias une Forte con Santinho todos los días, sin pasar por el Centro. Son unas 6 salidas por sentido: mirá el horario.',
      pt: 'A 294 Interpraias liga o Forte ao Santinho todos os dias, sem passar pelo Centro. São cerca de 6 saídas por sentido: veja o horário.',
      en: 'The 294 Interpraias links Forte and Santinho every day without going downtown. About 6 trips each way: check the timetable.',
    },
    fonte: 'https://www.consorciofenix.com.br/horarios/interpraias,294',
  },
  {
    id: 'integracao-3h',
    titulo: { es: 'Pagás una vez, cambiás de ómnibus', pt: 'Paga uma vez, troca de ônibus', en: 'Pay once, change buses' },
    texto: {
      es: 'Con el cartão (también el de turista) pagás un pasaje y hacés varios trasbordos en terminales o paradas dentro de 3 horas. El pasaje suelto comprado en el terminal o en la app no incluye integración.',
      pt: 'Com o cartão (também o de turista) você paga uma passagem e faz várias trocas nos terminais ou pontos em até 3 horas. A passagem avulsa comprada no terminal ou no app não inclui integração.',
      en: 'With the transit card (the Tourist one too) one fare covers several transfers at terminals or stops for up to 3 hours. Single tickets bought at the terminal or in the app do not include transfers.',
    },
    fonte: 'https://www.nsctotal.com.br/?p=7768892', // 02/01/2026: integração é dos cartões
    fonte_extra: 'https://www.nsctotal.com.br/?p=7737635',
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
      es: 'Con el cartão de Jotur podés combinar dos ómnibus entre Palhoça, Florianópolis, São José y Biguaçu pagando un solo pasaje intermunicipal, dentro de 120 minutos. El tercero se paga aparte y no vale en los ejecutivos.',
      pt: 'Com o cartão da Jotur você combina dois ônibus entre Palhoça, Florianópolis, São José e Biguaçu pagando uma só tarifa intermunicipal, em até 120 minutos. O terceiro é pago à parte e não vale nos executivos.',
      en: 'With the Jotur card you can combine two buses between Palhoça, Florianópolis, São José and Biguaçu for one intercity fare, within 120 minutes. A third ride is paid separately and executive buses are excluded.',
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
