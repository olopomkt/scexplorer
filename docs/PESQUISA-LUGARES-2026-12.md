# Pesquisa de lugares, roteiros e dia de chuva (12/2026)

Pedido do dono: melhorar as opções e os roteiros, pesquisar mais a fundo, achar padrões e trabalhar melhor os lugares no Explorar, nos Roteiros e no Dia de chuva.

Como medir de novo: `node scripts/diagnostico-roteiros.mjs` (base + motor em 3.840 dias simulados). Para comparar com outra versão: `--motor <pasta src de um git worktree>`. O teste `scripts/testar-roteiro.mjs` (no `npm test`) roda a grade reduzida e trava as regressões.

## 1. Diagnóstico: antes × depois

A régua é a mesma nas duas colunas: o mesmo script roda sobre o commit anterior (`0b01e45`, via `git worktree`) e sobre o atual.
- Grade: 4 estilos × 5 perfis × com e sem carro × 8 bases × 3 opções × (sol, chuva, vento sul de 32 km/h).
- Viagens: 3 e 5 dias, com um dia de chuva no meio.
- Pôr do sol: 19h12 (15/01).
- Distância: em linha reta no mesmo lado; trocando de lado, passa pela cabeceira das pontes.

### Base

| | Antes | Depois |
|---|---|---|
| Lugares (sem escapadas) | 182 | 241 |
| Florianópolis · São José · Palhoça · Biguaçu · Gov. Celso Ramos | 142 · **0** · 19 · **0** · 19 | 158 · 17 · 32 · 6 · 28 |
| Servem com chuva | 70 (60 na Ilha, 0 no continente) | 109 (São José 11, Palhoça 14, Biguaçu 3, GCR 7) |
| Com crianças | 102 | 157 |
| Pedra Branca · Pinheira · Guarda do Embaú | 0 · 3 · 5 | 4 · 4 · 8 |
| Ganchos · Palmas · Armação da Piedade | 1 · 4 · 2 | 3 · 4 · 4 |
| Com horário | 0 | 22 (todos com fonte; ainda não aparecem na tela, ver §5) |
| `conferido:false` | 151 | 210 |

Campos que faltavam na base antiga:
- Nenhum lugar tinha horário.
- 75 lugares que não são praia estavam sem preço.
- 145 lugares estavam sem `cuidado`.
- 57 lugares estavam sem `momentos` (as praias usam o padrão manhã/tarde).
- 70 lugares estavam sem `perfis`.
- 8 lugares do continente (Coqueiros e Estreito) estavam marcados como região "centro"; viraram "continente".

### Motor de roteiro (3.840 dias)

| Sequência ruim | Antes | Depois |
|---|---|---|
| Cruzar a ponte no pico (7h–9h30 e 17h–19h30) | 883 | **0** |
| Almoço fora da janela 13h–14h30 | 3.840 (sempre 12h30) | **0** |
| Jantar antes das 20h30 | 790 (19h30 no plano de chuva) | **0** |
| Praia de mar aberto com vento sul de frente | 50 | **0** |
| Pôr do sol num lugar que não vê o sol cair na água | 306 | **0** |
| Trilha puxada à tarde | 36 | **0** |
| Ida e volta (A → longe → perto de A) | 194 | 14 |
| Perna de mais de 30 km | 490 | 2 |
| Mesmo lugar em dias diferentes da viagem | 42 | **0** |
| Duas refeições coladas no mesmo ponto | 1.942 | 5 |
| Chuva com parada ao ar livre | 0 | 0 |
| Momento vazio | 0 | 18 (pôr do sol para quem está em Palhoça: ver §5) |
| Km por dia | 21,7 | **12,4** |

Exemplos reais do motor antigo:
- **Ida e volta:** "Canasvieiras → Freguesia Oyster Bar → Floripa Shopping".
- **Repetição entre dias:** o Mercado Público num dia e a Marisqueira Sintra, que fica dentro dele, em outro.
- **Ponte no pico:** "19:30 Beiramar Shopping → Rancho Açoriano (Coqueiros)".
- **Pôr do sol errado:** o "Mirante da Praia Brava", virado para o leste.
- **Vento sul:** a "Praia Mole" escolhida com vento sul de 32 km/h.

## 2. Padrões encontrados (com fonte)

| Tema | Achado | Virou regra | Confiança |
|---|---|---|---|
| Comportamento | Argentinos se concentram em Canasvieiras, Ingleses, Jurerê, Ponta das Canas, Brava, Lagoinha e Barra da Lagoa; buscam mar calmo e água quente; Ilha do Campeche e Bombinhas são os passeios mais citados. [La Nación](https://www.lanacion.com.ar/sociedad/asi-nos-ven-lo-que-dejo-un-verano-plagado-de-argentinos-en-florianopolis-nid14042025/) · [NSC](https://www.nsctotal.com.br/?p=7432506) | — (já é o padrão do decisor) | alta |
| Reclamações | Dia de praia em Canasvieiras pode passar de R$ 360 (estacionamento R$ 70); ônibus exige até 3 baldeações; "mar frio". [NSC](https://www.nsctotal.com.br/?p=7397738) · [La Nación](https://www.lanacion.com.ar/sociedad/asi-nos-ven-lo-que-dejo-un-verano-plagado-de-argentinos-en-florianopolis-nid14042025/) | sem carro = km pesa o dobro e só a Ilha | alta/média |
| Horários | Almoço até ~13h30 (algumas cozinhas fecham 14h30–18h); jantar a partir das 19h; cozinha fecha ~22h. [Quanto custa viajar](https://quantocustaviajar.com/brasil/florianopolis/alimentacao) · [Restaurant Guru](https://es.restaurantguru.com/great-location-Florianopolis-m9642) | almoço 13h30 (13h com crianças pequenas), jantar 20h30 (20h) | média |
| Trânsito (ida) | Dia de sol (02/01/2026, 13h): SC-401 parada rumo ao Norte e a 10 km/h rumo ao Sul; SC-403/406, SC-404, Rendeiras e Morro da Lagoa travados. [NSC](https://www.nsctotal.com.br/?p=7770225) | perna > 8 km entre 10h e 14h30 custa mais | alta |
| Trânsito (volta) | Jurerê intenso às 16h30; às 19h parados SC-402, Lagoa/Rendeiras e SC-406. [NSC](https://www.nsctotal.com.br/?p=7770581) | praia + pôr do sol + jantar na mesma região; perna longa 16h30–20h custa mais | alta |
| Ano Novo | SC-401 com 20–30% mais carros (até ~93 mil/dia); PMRv trata 7h–20h como pico. [NSC](https://www.nsctotal.com.br/?p=7035959) | — (pendente: multiplicar tempos de 26/12 a 01/01) | alta |
| Pontes | A contagem PLAMUS (2014) não mostra pico acentuado nas pontes; de manhã há mais fluxo rumo à Ilha. [PLAMUS](https://observatoriodamobilidadeurbana.ufsc.br/wp-content/uploads/2019/03/PLAMUS_Produto-8-1-Resultado-das-Pesquisas-Veraneio.pdf) | janela de pico das pontes (7h–9h30 e 17h–19h30) mantida como cautela | média |
| BR-101 Palhoça | O gargalo é o Morro dos Cavalos: para Guarda e Pinheira, sair cedo e voltar antes das 17h. [NSC](https://www.nsctotal.com.br/?p=7770225) | coberto pela regra da volta 16h30–20h | média |
| Vento | O Nordeste predomina, entra no fim da manhã e cresce à tarde. [Windfinder](https://www.windfinder.com/windstatistics/florianopolis) | mar aberto virado para o NE fica para a manhã | média |
| Vento sul | Com vento sul, as praias voltadas para o sul ficam "batidas" e as voltadas para o norte e as baías ficam protegidas. Fonte regional (Garopaba/Imbituba): [NSC](https://www.nsctotal.com.br/?p=7771106) | praia com vento de frente (até 75° da orientação) perde pontos; com vento forte e mar aberto, sai do roteiro | baixa (regra por orientação, a conferir) |
| Pôr do sol | 19h05 (15/12), 19h14 (15/01) e 18h59 (15/02), a OSO (~243° a 255°). [sunrise-sunset](https://api.sunrise-sunset.org/json?lat=-27.59&lng=-48.55&date=2027-01-15&formatted=0) | o pôr do sol só vai para onde o mar fica a até 70° de 243° ou para lugar com `oeste` | alta |
| Pôr do sol (lugares) | Santo Antônio de Lisboa, Beira-Mar, Ponte Hercílio Luz, Dunas, Lagoa e Pontal da Daniela (com fila na saída). [NSC](https://www.nsctotal.com.br/?p=7166610) · [Substack](https://comigoemflorianopolis.substack.com/p/16-daniela) | Pontal da Daniela entrou na base | alta |
| Campeche | 2026/27: R$ 35 (meia R$ 17,50), 800 pessoas/dia, embarque 9h–17h, autorização no site da Prefeitura; fecha com mar ruim. [Click Petróleo](https://clickpetroleoegas.com.br/ilha-do-campeche-entrada-35-reais-verao-davila/) | a ilha saiu do roteiro automático (`acesso: 'barco'`), continua no Explorar | média (valor de fonte única) |
| Costa da Lagoa | Barco do Centrinho das 7h10 às 23h30; última volta da Costa às 21h30; R$ 15 o trecho. [Guia Floripa](https://en.guiafloripa.com.br/city/urban-mobility/waterway-transport) | — (a conferir para a temporada) | média |
| Escunas | De Canasvieiras: 11h às 16h, com almoço na Caieira (GCR). De GCR: Maresia, Aventura Pirata e Palmas Passeios, R$ 50–150; a fortaleza custa R$ 18. [ACIF](https://acontecendoaqui.com.br/marketing/nucleo-de-escunas-de-canasvieras-da-acif-promove-passeios-de-barco-em-comemoracao-ao-dia/) · [NSC](https://www.nsctotal.com.br/?p=7875892) | passeio de dia inteiro: Anhatomirim e escuna fora do roteiro automático | média |
| Guarda do Embaú | Travessia do Rio da Madre a pé na maré baixa, a nado ou de barqueiro; correnteza; já houve laudo de imprópria pelo IMA. [NSC](https://www.nsctotal.com.br/?p=8021451) | alerta "cruzar o rio" na parada | alta |
| Dia de chuva | Os shoppings lotam e a saída do estacionamento do Beiramar trava. [Viaje na Viagem](https://www.viajenaviagem.com/floripa-o-que-fazer-dias-frios-nublados-chuvosos) | dica na tela de chuva | média |
| Dia de chuva | Chuva forte alaga a SC-405 no Rio Tavares e os acessos das pontes. [NSC](https://www.nsctotal.com.br/?p=2600096) | — (o dia de chuva fica numa zona só) | média |
| Dia de chuva | Domingo e feriado: lojas dos shoppings só às 14h. Cada museu fecha num dia diferente. Fontes: sites oficiais (ver itens) | dica na tela de chuva; manhã de chuva prefere museu | alta |
| Dia de chuva | Não há aquário na região (o mais perto é em Balneário Camboriú). O planetário da UFSC só abre com céu aberto. Não há escalada nem kart indoor confirmados. [Oceanic](https://oceanicaquarium.com.br/en) · [NSC](https://www.nsctotal.com.br/?p=7130811) | — | alta |
| Cidades | Nenhum lugar novo do continente vê o sol se pôr sobre a água: São José e Biguaçu olham para a Ilha (leste), Ganchos e Cordas para o norte (medido pela costa do OSM) | Palhoça e continente ficam sem pôr do sol "na água" (§5) | alta |

Ficou **sem fonte** e fora das regras:
- o horário típico de almoço e jantar do argentino e do chileno, além das fontes gerais de Floripa;
- foros em espanhol com reclamações;
- melhor época e horário das ostras;
- passeio a Ratones;
- escunas saindo de Ganchos e Palmas em 2026/27;
- horário atual das pontes e da Via Expressa.

## 3. O que mudou

### Motor (`src/motor/roteiro.js` + `src/motor/geo.js`, novo e sem DOM)
- **Busca em feixe** no lugar da escolha parada a parada. O dia inteiro é montado guardando os 40 melhores caminhos, e o caminho conta inteiro. Foi isso que acabou com a ida e volta e pôs o jantar perto do pôr do sol.
- **Distância pela ponte** quando a perna troca de lado (a linha reta Palhoça → Ribeirão atravessava a baía).
- **Ponte no pico:** custa caro; quando não há alternativa, a parada ganha um alerta.
- **Trânsito das praias:** perna longa das 10h às 14h30 e das 16h30 às 20h custa mais.
- **Horário rioplatense:** almoço às 13h30 e jantar às 20h30 (13h e 20h com crianças pequenas). A agenda tem "cedo", "normal" e "tarde".
- **Pôr do sol:** só em lugar que vê o sol cair na água, nunca por trilha ou barco no escuro. Se o pôr do sol é num restaurante que serve jantar, o jantar fica ali ("Atardecer y cena").
- **Vento do dia:** direção média das horas 9h–18h da previsão. Praia com vento de frente perde pontos; mar aberto com vento forte de frente sai do roteiro. O Nordeste à tarde manda o mar aberto virado para o NE para a manhã.
- **Mar grande** (onda ≥ 2 m, ou ≥ 1,5 m com crianças) tira o mar aberto.
- **Lotação:** praia famosa à tarde perde pontos, mais no fim de semana. Praia famosa de manhã no fim de semana ganha o alerta "llegá temprano".
- **Chuva por janela de horas:** com previsão hora a hora, a manhã seca pode ter praia e a tarde ficar coberta. Com chuva, o pôr do sol vira "Fin de tarde" coberto. Com chance média (≥ 30%), cada parada ao ar livre ganha um **plano B coberto** a até 12 km.
- **Variedade:**
  - nunca duas paradas da mesma categoria;
  - nunca dois lugares no mesmo ponto, como o Mercado e um box dentro dele;
  - nada de café e almoço colados;
  - sorveteria não conta como programa da tarde;
  - shopping e diversão coberta só com chuva.
- **Trilha:** a puxada só de manhã. A Ilha do Campeche, o Arvoredo e Anhatomirim (com barco ou autorização) saem do roteiro automático.
- **Vários dias:** cada dia vai para a zona que combina com o tempo daquele dia (dia de chuva vai para a zona com mais lugares cobertos), sem repetir lugar nem ponto. O continente vira uma zona.

### Explorar (`src/telas/explorar.js`)
- Cidade (Florianópolis, São José, Palhoça, Biguaçu, Gob. Celso Ramos) e, dentro de Florianópolis, zona (Norte, Leste, Sul, Centro e baías, Continente), em listas suspensas.
- Ordenar: Recomendados, Para ahora (o que combina com a hora; chovendo, o coberto) e A–Z. "Cerca de mí" segue como botão.
- Cartão com o "por qué ir" em 2 linhas e o cuidado em 1 linha. O filtro "Con lluvia" virou "Bajo techo" e só conta o que é coberto de verdade.
- Detalhe: cidade no endereço e no "Cómo llegar"; "en parte bajo techo" para o que é parcialmente coberto.

### Dia de chuva (`/mi-dia?aba=lluvia`)
- "¿Dónde estás?" (7 zonas) e "Quién viaja".
- Itinerario bajo techo: um mini-roteiro coberto, com todas as paradas perto umas das outras. Começa por museu de manhã, porque shopping só abre às 10h.
- "Bajo techo cerca": filtro por Museos y cultura, Shoppings y cine, Comer y cervecerías, Para divertirse e Para chicos, com distância.
- "Si para de llover": passeio curto ao ar livre perto e o melhor pôr do sol da zona, mais três avisos: trilha só no dia seguinte, balneabilidade depois de chuva forte, e shopping lotado e domingo às 14h.
- Mostra a hora em que a chuva afloja, quando a previsão hora a hora indica.

## 4. Lugares novos (`src/conteudo/lugares-2026-12.js`, 59 itens, todos `conferido:false`)

- **Dia de chuva (21):**
  - shoppings: Villa Romana (ex-Iguatemi), Continente, Itaguaçu, ViaCatarina e o CineMulti;
  - museus: Museu de Florianópolis (Sesc), Victor Meirelles, Naufrágio, Instituto Collaço Paulo, Gilberto Gerlach (São José) e Casa dos Açores (Biguaçu);
  - Casa da Alfândega, TAC, Teatro Pedro Ivo e Livraria Divertida;
  - boliche, Pinball Space, Escape One, Muve Indoor e Wow Park (2).
- **São José (12):**
  - Beira-Mar, Centro Histórico e Feira da Freguesia;
  - Ponta de Baixo e 2 restaurantes de lá;
  - Cantina Zabot e Coco Bambu;
  - no Kobrasol: food park, Café Paris e churrascaria;
  - Trilha da Pedra Branca.
- **Biguaçu (5):** Igreja de São Miguel, cachoeira e aqueduto, Balneário de São Miguel, Aqueduto e Bucaneiros.
- **Palhoça (11):**
  - Pedra Branca: Passeio, Bendito Boteco e Temakin;
  - Enseada de Brito: igreja e Casa de Cultura;
  - Guarda do Embaú: Garapeira, La Madre e Los Frick;
  - Engenho Novo (Pinheira), Panela de Barro (Ponta do Papagaio) e Buda (Tomé).
- **Gov. Celso Ramos (9):**
  - Igreja da Piedade e escuna para Anhatomirim;
  - praias das Cordas, Antenor, Ganchos do Meio e João de Campo;
  - Mar à Vista, Claudir e Porto da Pirataria.
- **Ilha (1):** Pontal da Daniela (pôr do sol).
- **Cortados pela curadoria:**
  - Costão SPA: não confirma acesso para quem não é hóspede.
  - MArquE/UFSC: técnicos parados desde 04/2026.
  - Liffey: domínio fora do ar.
  - Museu Histórico de São José: repetido; ficou o Gilberto Gerlach.
  - Restaurante do Edu (Ganchos): temporariamente fechado.
  - Seis casas fechadas de vez (lista nas observações da pesquisa).

Praias novas do continente e de GCR entram como **lugar** (`tipo: 'passeio'`, `cat: 'praia'`, grupo Playas no Explorar). Assim não mexem na lotação, no mapa nem no decisor de praias.

## 5. Para o dono conferir

1. **Os 59 lugares novos** (`conferido:false`), principalmente:
   - **Coordenada aproximada:** Meu Jardim Food Park, Balneário de São Miguel, Mar à Vista e Claudir não têm ponto no OSM. O Escape One, o Museu de Florianópolis e a Livraria Divertida foram localizados pelo endereço.
   - **Fontes fracas:** restaurantes tirados de listas do Wanderlog (set–nov/2026) e textos com nota do Google ("4,6 com 1.400 avaliações"), que envelhecem.
   - **Exposição temporária no texto:** o do Instituto Collaço Paulo cita a mostra "Em Nome Próprio".
   - **Igreja da Piedade:** fechada para reforma (está no cuidado).
   - **Feira da Freguesia:** 1º ou 2º domingo? As fontes divergem.
2. **Horários (22 itens com fonte) ainda não aparecem na tela.** O texto da fonte está só em português, e Muve, Pinball, Casa da Alfândega e Naufrágio vêm de 2023-2024 ou do OSM. Depois de conferidos, dá para mostrar nos 3 idiomas.
3. **Regra do vento:** a orientação "vento de frente até 75°" vem de fonte regional (Garopaba e Imbituba). Vale o olho do dono num dia de vento sul.
4. **Janela de pico das pontes** (7h–9h30 e 17h–19h30): a contagem PLAMUS de 2014 não mostra pico forte. A regra que tem fonte é a da volta da praia (16h30–20h).
5. **Pôr do sol para quem está em Palhoça e no continente:** nenhum lugar de lá vê o sol cair na água. Hoje o roteiro mostra "Libre" (18 dos 3.840 dias simulados) ou leva à Ilha fora do pico. Se o dono conhecer um ponto (Enseada de Brito? Ponta do Papagaio?), basta marcar `oeste: true`.
6. **Campeche:** taxa de R$ 35 de fonte única (24/11/2026), sem data de início. O item da base ainda fala só do limite de 800 por dia.
7. **Ainda falta** (sem fonte nesta rodada):
   - fator do trânsito na semana do Ano Novo (26/12–01/01);
   - "rotisseria do supermercado" como almoço econômico;
   - Ratones;
   - escunas de Ganchos e Palmas;
   - trilhas oficiais da Serra do Tabuleiro;
   - restaurantes da Pinheira com sequência de camarão.
