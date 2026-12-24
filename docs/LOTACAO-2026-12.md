# Lotação das praias: calibração de 24/12/2026

Não existe contagem pública de banhistas por praia. O número do app é uma **estimativa** (0–100) e assim é mostrado.
As intensidades abaixo são inferência a partir de notícias de ocupação hoteleira, fluxo nas rodovias e reportagens de praia cheia.

Código: `src/motor/lotacao.js` · testes: `scripts/testar-lotacao.mjs`.

## Fórmula
hora × calendário × fim de semana × tempo na zona × vento × via de acesso × fama, com saturação suave; por fim, os relatos de quem está na praia (até 65% de peso).

| Fator | Regra |
|---|---|
| Hora | três curvas: padrão (pico 14–16h), trilha (esvazia a partir das 15h) e baía do pôr do sol (cheia até as 18h) |
| Calendário | 21/11–18/12 0,65 · 19–25/12 0,85 · 26–30/12 1,2 · 31/12–3/01 1,3 · 4–17/01 1,1 · 18–31/01 1 · 1–5/02 0,9 · Carnaval 6–9/02 1,15 · 10–14/02 0,85 · 15–28/02 0,7 · 1–19/03 0,55 · 20–28/03 0,75 · 29/03–30/04 0,4 |
| Fim de semana | 1,09 / 0,91; Praia do Sonho e Papagaio 1,20 / 0,80; Leste e Canasvieiras 1,03 / 0,97; no pico do ano, todo dia é igual |
| Tempo | chuva na zona da praia 0,3; possível 0,7; nublado 0,78; frio 0,55–0,8; 29 °C ou mais 1,06 |
| Via de acesso | até 2 corredores de praia a menos de 3 km, lidos há menos de 2 h: fila sobe até 25%; via livre no pico desce 7% |
| Réveillon | 31/12 das 20h às 2h: praias com festa anunciada pelas prefeituras = 92 |

## O que mudou em relação à fórmula anterior
O modelo antigo dava o mesmo valor em 5/12 e em 28/12, dava desconto de dia útil no Réveillon, travava em 100 e ignorava as vias de acesso, o clima da zona e os relatos.

## Rever a cada temporada
`CALENDARIO`, `FERIADOS` e `FESTA` têm datas de 2026/27.

## Fontes
- https://www.correiosc.com.br/operacao-verao-2026-2027-florianopolis/
- https://ndmais.com.br/transito/mais-de-4-milhoes-de-veiculos-devem-invadir-rodovias-de-sc-e-pr-entre-natal-e-ano-novo-veja-os-dias-criticos/
- https://www.nsctotal.com.br/cotidiano/temporada-de-verao-historica-em-sc-deve-ter-fila-para-todo-lado-ja-antes-do-natal
- https://www.nsctotal.com.br/cotidiano/turistas-invadem-florianopolis-e-aumentam-transito-na-sc-401-em-ate-30
- https://www.nsctotal.com.br/cotidiano/dia-de-sol-leva-milhares-de-turistas-e-moradores-as-praias-de-florianopolis-e-agita-comercio
- https://www.nsctotal.com.br/cotidiano/hoteis-em-regioes-turisticas-de-sc-esperam-ocupacao-de-100-para-o-ano-novo
- https://rodovias.motiva.com.br/costeira/noticias/2026/janeiro/fluxo-na-br-101-sul-sc-continua-intenso-durante-os-primeiros-dia/
- https://www.iprofesional.com/actualidad/471649-vuelta-a-clases-2027-las-fechas-de-inicio-que-ya-estan-confirmadas
- https://www.emol.com/noticias/Nacional/2026/11/27/1218421/calendario-escolar-2027-vacaciones-invierno.html
- https://querobolsa.com.br/revista/inicio-aulas-2027
- https://querobolsa.com.br/revista/data-de-volta-as-aulas-de-cada-estado-do-brasil
- https://www.nsctotal.com.br/economia/rede-hoteleira-deve-atingir-mais-de-80-de-ocupacao-durante-carnaval-em-santa-catarina
- https://www.ambito.com/informacion-general/feriados-carnaval-2027-argentina-cuando-caen-y-como-queda-el-primer-finde-xl-del-ano-n6358132
- https://rodovias.motiva.com.br/costeira/noticias/2026/fevereiro/viacosteira-se-prepara-para-operacao-carnaval-na-br-101-sul-sc/
- https://agorafloripa.com.br/florianopolis-tera-restricao-para-caminhoes-na-sc-401-durante-o-verao-veja-horarios-e-rota-alternativa/
- https://www.nsctotal.com.br/turismo-em-sc-na-pascoa-deve-se-aproximar-do-periodo-pre-pandemia
- https://guia.melhoresdestinos.com.br/praia-da-joaquina-65-433-l.html
- https://lorenzigo.com/best-beaches-florianopolis/
- https://tripmundao.com/florianopolis/guia-completo/
- https://www.nsctotal.com.br/cotidiano/rodovias-de-sc-terao-fiscalizacao-reforcada-congestionamento-muito-grande
- https://www.nsctotal.com.br/colunista/anderson-silva/florianopolis-no-verao-tem-as-praias-da-hora/
- https://www.nsctotal.com.br/cotidiano/mapa-mostra-florianopolis-travada-em-dia-de-sol-com-praias-lotadas-e-rodovias-congestionadas
- https://www.nsctotal.com.br/cotidiano/dia-de-sol-e-calor-tem-transito-intenso-e-filas-em-rodovias-na-volta-da-praia-em-florianopolis
- https://observatoriodamobilidadeurbana.ufsc.br/wp-content/uploads/2019/03/PLAMUS_Produto-8-1-Resultado-das-Pesquisas-Veraneio.pdf
- https://cbntotal.com.br/cidades/transito-toma-conta-das-praias-na-vespera-do-reveillon-em-florianopolis-veja-rotas/
- https://www.nsctotal.com.br/cotidiano/mar-raivoso-e-retorno-esta-praia-de-florianopolis-liderou-afogamentos-no-apice-do-verao
- https://www.nsctotal.com.br/cotidiano/quais-sao-as-praias-com-menos-casos-de-afogamentos-em-florianopolis
- https://www.nsctotal.com.br/cotidiano/saiba-quais-as-praias-mais-buscadas-para-a-temporada-em-florianopolis
- https://www.nsctotal.com.br/cotidiano/reveillon-2027-de-florianopolis-sera-o-maior-evento-de-santa-catarina-e-da-historia-da-cidade-confira-a-programacao-completa
- https://www.nsctotal.com.br/colunista/felipe-carneiro/as-praias-mais-cheias-de-florianopolis/
- https://guia.melhoresdestinos.com.br/praia-daniela-florianopolis.html
- https://ndmais.com.br/turismo/9-motivos-para-curtir-o-verao-em-governador-celso-ramos/
- https://www.nsctotal.com.br/cotidiano/cidade-queridinha-dos-turistas-em-sc-deve-aumentar-a-populacao-em-quase-10-vezes-no-verao
- https://curtalitoralsc.com.br/o-que-fazer-em-governador-celso-ramos-sc/
- https://www.lanacion.com.ar/sociedad/asi-nos-ven-lo-que-dejo-un-verano-plagado-de-argentinos-en-florianopolis-nid14042025/
- https://guia.melhoresdestinos.com.br/praia-mole-florianopolis.html
- https://tripmundao.com/guarda-do-embau/quando-ir/
- https://www.correiosc.com.br/reveillon-2027-florianopolis-ana-castela-sorriso-maroto-fogos/
- https://cbntotal.com.br/cidades/reveillon-causa-alteracoes-no-transito-de-florianopolis-veja-rotas/
- https://www.tvbv.com.br/transito-em-florianopolis-tera-alteracoes-para-o-reveillon-veja-pontos-de-bloqueio/
- https://hojesc.com/palhoca-verao-2026-2027-programacao/
- https://agorafloripa.com.br/palhoca-tera-verao-com-shows-reveillons-e-esportes-nas-praias-confira-a-programacao-ate-marco/
- https://jornalrazao.com/entretenimento/reveillon-tijucas-2027-programacao-prefeito-convida-shakira-bc
- https://visornoticias.com.br/reveillon-em-porto-belo-reune-multidao/
- https://www.vipsocial.com.br/noticia/praias-da-regiao%C2%A0se-preparam-para-a-virada-do-ano-com-shows-e-queima-de-fogos/55642
- https://portalcanaa.com.br/brasil/reveillon-2027-em-santa-catarina-shakira-em-balneario-camboriu-ana-castela-em-floripa-e-a-programacao-dos-principais-destinos/
- https://visornoticias.com.br/reveillon-bombinhas-2027-shows-fogos/
- https://bombinhas.sc.gov.br/reveillon-2027-tera-shows-em-quatro-praias-e-queima-de-fogos-de-baixo-estampido-em-bombinhas/
- https://www.nsctotal.com.br/cotidiano/de-mobilidade-a-saneamento-os-desafios-do-turismo-de-sc-apos-festas-e-apice-da-temporada
- https://www.bemparana.com.br/noticias/parana/previsao-transito-verao-litoral-sc-pr-br101-br-277/
- https://rodovias.motiva.com.br/costeira/noticias/2026/dezembro/feriado-de-natal-deve-levar-mais-de-1-milhao-de-veiculos-ao-trec/
- https://rodovias.motiva.com.br/costeira/noticias/2026/dezembro/motiva-costeira-inicia-operacao-especial-para-o-fim-de-ano-com-e/
- https://www.topelegance.com.br/noticia/transito-entra-em-colapso-em-porto-belo-e-motoristas-enfrentam-horas-de-filas
- https://vitrinetourvirtual.com.br/guias/guia-bombinhas/
- https://www.nsctotal.com.br/colunista/dagmara-spautz/turistas-levam-mais-de-sete-horas-para-sair-de-bombinhas-nesta-segunda/
- https://agorafloripa.com.br/governador-celso-ramos-proibe-caminhoes-betoneira-durante-o-verao-veja-as-datas/
- https://www.nsctotal.com.br/entretenimento/guarda-do-embau-se-prepara-para-receber-show-do-armandinho-em-encerramento-do-verao
