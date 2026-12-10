// Catálogo da loja "Guías premium" do app. GERADO por scripts/sincronizar-produtos.mjs a partir de
// D:\INFOPRODUTOS\SC Explorer\PRODUTOS\_fonte\linha.mjs — não edite à mão: rode o script de novo.
// pendente = ainda não à venda (sem LINHA.md ou sem o HTML trilíngue). Preço em dólar (US$). O pack libera os 8 guias.
// Gerado em 2026-12-10 · LINHA.md presente.

export const GUIAS = [
  {
    "id": "guia-dinero",
    "usd": 7,
    "nome": {
      "es": "Dinero en Brasil sin sorpresas",
      "pt": "Dinheiro no Brasil sem surpresas",
      "en": "Money in Brazil, No Surprises"
    },
    "linha": {
      "es": "Cómo pagar sin pagar de más: Pix, el 10% del servicio, el cubierto y el cambio.",
      "pt": "Como pagar sem pagar a mais: Pix, os 10% do serviço, o couvert e o câmbio.",
      "en": "How to pay without overpaying: Pix, the 10% service charge, cover charges and exchange."
    },
    "pendente": false
  },
  {
    "id": "guia-manejar",
    "usd": 7,
    "nome": {
      "es": "Manejar en Brasil",
      "pt": "Dirigir no Brasil",
      "en": "Driving in Brazil"
    },
    "linha": {
      "es": "Para quien viene en auto: lo que cambia en las reglas y cómo evitar multas.",
      "pt": "Para quem vem de carro: o que muda nas regras e como evitar multas.",
      "en": "For those coming by car: what is different on the road and how to avoid fines."
    },
    "pendente": false
  },
  {
    "id": "guia-playa",
    "usd": 7,
    "nome": {
      "es": "Playa segura: salud y emergencias",
      "pt": "Praia segura: saúde e emergências",
      "en": "Safe Beach: Health & Emergencies"
    },
    "linha": {
      "es": "Banderas, corrientes, sol fuerte y a dónde ir si algo pasa.",
      "pt": "Bandeiras, correntes, sol forte e aonde ir se algo acontecer.",
      "en": "Flags, rip currents, strong sun and where to go if something happens."
    },
    "pendente": false
  },
  {
    "id": "escapadas",
    "usd": 9,
    "nome": {
      "es": "Escapadas de un día desde Floripa",
      "pt": "Bate-voltas de um dia saindo de Floripa",
      "en": "Day Trips from Floripa"
    },
    "linha": {
      "es": "Guarda do Embaú, Praia do Rosa, Bombinhas y más: a qué hora salir, dónde dejar el auto y qué hacer.",
      "pt": "Guarda do Embaú, Praia do Rosa, Bombinhas e mais: que horas sair, onde parar o carro e o que fazer.",
      "en": "Guarda do Embaú, Praia do Rosa, Bombinhas and more: when to leave, where to park and what to do."
    },
    "pendente": false
  },
  {
    "id": "mariscos",
    "usd": 9,
    "nome": {
      "es": "Ostras y mariscos: la carta traducida",
      "pt": "Ostras e frutos do mar: o cardápio decifrado",
      "en": "Oysters & Seafood: The Menu Decoded"
    },
    "linha": {
      "es": "Entendé la carta, pedí la porción justa y comé ostras y mariscos sin pagar de más.",
      "pt": "Entenda o cardápio, peça a porção certa e coma ostras e frutos do mar sem pagar a mais.",
      "en": "Read the menu, order the right portion and enjoy oysters and seafood without overpaying."
    },
    "pendente": false
  },
  {
    "id": "atardeceres",
    "usd": 9,
    "nome": {
      "es": "Atardeceres y fotos en Floripa",
      "pt": "Pôr do sol e fotos em Floripa",
      "en": "Sunsets & Photo Spots in Floripa"
    },
    "linha": {
      "es": "Dónde ver caer el sol, a qué hora exacta cada día de la temporada y cómo llegar antes que todos.",
      "pt": "Onde ver o sol se pôr, a hora exata de cada dia da temporada e como chegar antes de todo mundo.",
      "en": "Where to watch the sun go down, the exact time for every day of the season and how to get there first."
    },
    "pendente": false
  },
  {
    "id": "sin-estafas",
    "usd": 9,
    "nome": {
      "es": "Floripa sin estafas ni sustos",
      "pt": "Floripa sem golpes nem sustos",
      "en": "Floripa Without Scams or Scares"
    },
    "linha": {
      "es": "Los golpes más comunes con turistas y qué hacer en el primer minuto si te pasa algo.",
      "pt": "Os golpes mais comuns com turistas e o que fazer no primeiro minuto se algo acontecer.",
      "en": "The most common scams on tourists and what to do in the first minute if something happens."
    },
    "pendente": false
  },
  {
    "id": "noche",
    "usd": 9,
    "nome": {
      "es": "Noche, Año Nuevo y Carnaval 2027",
      "pt": "Noite, Réveillon e Carnaval 2027",
      "en": "Nightlife, New Year’s Eve & Carnival 2027"
    },
    "linha": {
      "es": "Cómo funciona la noche en Floripa, dónde pasar el 31 y el Carnaval, y cómo volver seguro.",
      "pt": "Como funciona a noite em Floripa, onde passar a virada e o Carnaval, e como voltar com segurança.",
      "en": "How Floripa’s nightlife works, where to spend New Year’s Eve and Carnival, and how to get home safely."
    },
    "pendente": false
  }
];

export const PACK = {
  "id": "pack-completo",
  "usd": 29,
  "cheio": 66,
  "nome": {
    "es": "Pack completo SC Explorer",
    "pt": "Pack completo SC Explorer",
    "en": "SC Explorer Complete Pack"
  },
  "linha": {
    "es": "Las 8 guías por US$ 29: ahorrás US$ 37 sobre comprarlas una por una.",
    "pt": "Os 8 guias por US$ 29: você economiza US$ 37 sobre comprar um por um.",
    "en": "All 8 guides for US$ 29: you save US$ 37 versus buying them one by one."
  },
  "pack": true,
  "pendente": false
};

export const PRODUTOS = [...GUIAS, PACK];
export const produto = (id) => PRODUTOS.find((p) => p.id === id) || null;
