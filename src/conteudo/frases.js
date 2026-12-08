// "Hablá en portugués": frases por situação (o celular fala em pt-BR) e o montador de pedido.
// Português do Brasil do dia a dia (como se fala no litoral de SC). Espanhol com voseo; inglês simples.
// Sem fonte externa: é conteúdo de idioma, escrito para o app.

export const SITUACOES = [
  ['basico', 'Lo básico', 'fala'], ['praia', 'Playa y vendedores', 'guarda'], ['restaurante', 'Restaurante', 'talher'], ['bar', 'Bar', 'lua'],
  ['compras', 'Compras y mercado', 'sacola'], ['transporte', 'Taxi, Uber y colectivo', 'onibus'], ['hospedagem', 'Alojamiento', 'casa'],
  ['saude', 'Farmacia y salud', 'saude'], ['direcoes', 'Direcciones', 'navegar'], ['ouvir', 'Lo que vas a escuchar', 'som'],
];

const f = (sit, pt, es, en) => ({ sit, pt, es, en });
export const FRASES_SIT = [
  // básico
  f('basico', 'Oi, tudo bem?', 'Hola, ¿cómo estás?', 'Hi, how are you?'),
  f('basico', 'Bom dia! / Boa tarde! / Boa noite!', '¡Buen día! / ¡Buenas tardes! / ¡Buenas noches!', 'Good morning! / Good afternoon! / Good evening!'),
  f('basico', 'Por favor.', 'Por favor.', 'Please.'),
  f('basico', 'Obrigado! (hombre) / Obrigada! (mujer)', '¡Gracias!', 'Thank you!'),
  f('basico', 'Com licença.', 'Permiso.', 'Excuse me.'),
  f('basico', 'Desculpa.', 'Perdón.', 'Sorry.'),
  f('basico', 'Eu não falo português. Você fala espanhol?', 'No hablo portugués. ¿Hablás español?', 'I don’t speak Portuguese. Do you speak Spanish?'),
  f('basico', 'Pode falar mais devagar, por favor?', '¿Podés hablar más despacio, por favor?', 'Could you speak more slowly, please?'),
  f('basico', 'Não entendi. Pode repetir?', 'No entendí. ¿Podés repetir?', 'I didn’t understand. Could you repeat?'),
  f('basico', 'Pode escrever aqui, por favor?', '¿Me lo escribís acá, por favor?', 'Could you write it down here, please?'),
  // praia e ambulantes
  f('praia', 'Quanto custa?', '¿Cuánto cuesta?', 'How much is it?'),
  f('praia', 'Quanto é o aluguel do guarda-sol e de duas cadeiras?', '¿Cuánto sale alquilar la sombrilla y dos sillas?', 'How much to rent the umbrella and two chairs?'),
  f('praia', 'Tem água de coco gelada?', '¿Tenés agua de coco fría?', 'Do you have cold coconut water?'),
  f('praia', 'Tem troco para cinquenta?', '¿Tenés cambio de cincuenta?', 'Do you have change for fifty?'),
  f('praia', 'Aceita Pix ou cartão?', '¿Aceptás Pix o tarjeta?', 'Do you take Pix or card?'),
  f('praia', 'O mar está bom para nadar hoje?', '¿El mar está bien para nadar hoy?', 'Is the sea OK for swimming today?'),
  f('praia', 'Onde fica o posto do salva-vidas?', '¿Dónde está el puesto del guardavidas?', 'Where is the lifeguard station?'),
  f('praia', 'Tem banheiro aqui perto?', '¿Hay un baño cerca?', 'Is there a bathroom nearby?'),
  f('praia', 'Pode tirar uma foto da gente?', '¿Nos sacás una foto?', 'Could you take a photo of us?'),
  // restaurante
  f('restaurante', 'Uma mesa para quatro, por favor.', 'Una mesa para cuatro, por favor.', 'A table for four, please.'),
  f('restaurante', 'Pode trazer o cardápio?', '¿Me traés la carta?', 'Could you bring the menu?'),
  f('restaurante', 'O que você recomenda?', '¿Qué me recomendás?', 'What do you recommend?'),
  f('restaurante', 'Essa porção serve quantas pessoas?', '¿Para cuántas personas es esta porción?', 'How many people does this portion serve?'),
  f('restaurante', 'Sem cebola, por favor.', 'Sin cebolla, por favor.', 'No onion, please.'),
  f('restaurante', 'Eu sou vegetariano.', 'Soy vegetariano.', 'I’m vegetarian.'),
  f('restaurante', 'Tenho alergia a camarão.', 'Soy alérgico a los camarones.', 'I’m allergic to shrimp.'),
  f('restaurante', 'A conta, por favor.', 'La cuenta, por favor.', 'The check, please.'),
  f('restaurante', 'A taxa de serviço está incluída?', '¿Está incluido el servicio?', 'Is the service charge included?'),
  f('restaurante', 'Pode dividir a conta em duas?', '¿Podés dividir la cuenta en dos?', 'Can you split the bill in two?'),
  f('restaurante', 'Pode embalar para viagem?', '¿Me lo envolvés para llevar?', 'Can you pack it to go?'),
  // bar
  f('bar', 'Uma cerveja bem gelada, por favor.', 'Una cerveza bien fría, por favor.', 'A really cold beer, please.'),
  f('bar', 'Uma caipirinha de limão, com pouco açúcar.', 'Una caipiriña de limón, con poca azúcar.', 'A lime caipirinha, not too sweet.'),
  f('bar', 'Tem chope?', '¿Tenés cerveza tirada?', 'Do you have draft beer?'),
  f('bar', 'Mais uma, por favor.', 'Otra más, por favor.', 'One more, please.'),
  f('bar', 'Que horas fecha?', '¿A qué hora cierran?', 'What time do you close?'),
  // compras
  f('compras', 'Quanto custa isto?', '¿Cuánto cuesta esto?', 'How much is this?'),
  f('compras', 'Tem em outro tamanho?', '¿Lo tenés en otro talle?', 'Do you have it in another size?'),
  f('compras', 'Pode fazer um desconto?', '¿Me hacés un descuento?', 'Can you give me a discount?'),
  f('compras', 'Posso pagar com Pix?', '¿Puedo pagar con Pix?', 'Can I pay with Pix?'),
  f('compras', 'Aceita cartão de crédito?', '¿Aceptás tarjeta de crédito?', 'Do you take credit cards?'),
  f('compras', 'Pode me dar uma sacola?', '¿Me das una bolsa?', 'Could I have a bag?'),
  // transporte
  f('transporte', 'Quanto fica a corrida até o aeroporto?', '¿Cuánto sale el viaje hasta el aeropuerto?', 'How much is the ride to the airport?'),
  f('transporte', 'Pode parar aqui, por favor.', 'Pará acá, por favor.', 'Please stop here.'),
  f('transporte', 'Pode ligar o ar-condicionado?', '¿Podés prender el aire acondicionado?', 'Could you turn on the AC?'),
  f('transporte', 'Este ônibus vai para o TICEN?', '¿Este colectivo va al TICEN?', 'Does this bus go to TICEN?'),
  f('transporte', 'Onde eu desço para ir à praia?', '¿Dónde me bajo para ir a la playa?', 'Where do I get off for the beach?'),
  f('transporte', 'Me avisa quando chegar, por favor?', '¿Me avisás cuando lleguemos, por favor?', 'Could you tell me when we get there?'),
  f('transporte', 'Onde fica o ponto de ônibus?', '¿Dónde está la parada del colectivo?', 'Where is the bus stop?'),
  // hospedagem
  f('hospedagem', 'Tenho uma reserva no nome de…', 'Tengo una reserva a nombre de…', 'I have a reservation under the name…'),
  f('hospedagem', 'Que horas é o check-out?', '¿A qué hora es el check-out?', 'What time is check-out?'),
  f('hospedagem', 'Qual é a senha do wi-fi?', '¿Cuál es la clave del wifi?', 'What’s the wifi password?'),
  f('hospedagem', 'O ar-condicionado não está funcionando.', 'El aire acondicionado no funciona.', 'The AC isn’t working.'),
  f('hospedagem', 'Pode chamar um táxi para mim?', '¿Me pedís un taxi?', 'Could you call me a taxi?'),
  // saúde
  f('saude', 'Preciso de protetor solar fator cinquenta.', 'Necesito protector solar factor cincuenta.', 'I need sunscreen SPF fifty.'),
  f('saude', 'Tem alguma coisa para queimadura de sol?', '¿Tenés algo para la quemadura de sol?', 'Do you have something for sunburn?'),
  f('saude', 'Fui queimado por uma água-viva.', 'Me quemó una aguaviva.', 'I got stung by a jellyfish.'),
  f('saude', 'Tem remédio para dor de cabeça?', '¿Tenés algo para el dolor de cabeza?', 'Do you have something for a headache?'),
  f('saude', 'Preciso de um médico.', 'Necesito un médico.', 'I need a doctor.'),
  f('saude', 'Chame uma ambulância!', '¡Llamen a una ambulancia!', 'Call an ambulance!'),
  f('saude', 'Onde fica o hospital mais próximo?', '¿Dónde está el hospital más cercano?', 'Where is the nearest hospital?'),
  f('saude', 'Socorro!', '¡Ayuda!', 'Help!'),
  // direções
  f('direcoes', 'Onde fica…?', '¿Dónde queda…?', 'Where is…?'),
  f('direcoes', 'É longe daqui?', '¿Queda lejos de acá?', 'Is it far from here?'),
  f('direcoes', 'Dá para ir a pé?', '¿Se puede ir caminando?', 'Can I walk there?'),
  f('direcoes', 'À direita. / À esquerda. / Em frente.', 'A la derecha. / A la izquierda. / Derecho.', 'Right. / Left. / Straight ahead.'),
  f('direcoes', 'Como eu chego na praia?', '¿Cómo llego a la playa?', 'How do I get to the beach?'),
  // o que se ouve (para entender a resposta)
  f('ouvir', 'CPF na nota?', '¿Querés poner tu CPF en la factura? (número de documento brasileño: respondé "não, obrigado")', 'Want your CPF on the receipt? (Brazilian ID number: answer "não, obrigado")'),
  f('ouvir', 'Débito ou crédito?', '¿Débito o crédito?', 'Debit or credit?'),
  f('ouvir', 'Vai querer mais alguma coisa?', '¿Algo más?', 'Anything else?'),
  f('ouvir', 'Acabou. / Não tem.', 'Se terminó. / No hay.', 'We’re out. / We don’t have it.'),
  f('ouvir', 'É por quilo.', 'Se paga por kilo (balanza).', 'It’s priced by weight.'),
  f('ouvir', 'Beleza! / Tá bom!', '¡Dale! / ¡Está bien!', 'Cool! / OK!'),
  f('ouvir', 'Pode ser.', 'Puede ser / Dale.', 'Sure / Could be.'),
  f('ouvir', 'Fica à vontade.', 'Ponete cómodo / Estás en tu casa.', 'Make yourself at home.'),
];

// Montador de pedido. g = gênero em pt (m/f); ges = gênero em espanhol; pl = plurais.
export const ITENS = [
  { id: 'cerveja', g: 'f', pt: ['cerveja', 'cervejas'], ges: 'f', es: ['cerveza', 'cervezas'], en: ['beer', 'beers'], bebida: true },
  { id: 'chope', g: 'm', pt: ['chope', 'chopes'], ges: 'f', es: ['cerveza tirada', 'cervezas tiradas'], en: ['draft beer', 'draft beers'], bebida: true },
  { id: 'caipirinha', g: 'f', pt: ['caipirinha', 'caipirinhas'], ges: 'f', es: ['caipiriña', 'caipiriñas'], en: ['caipirinha', 'caipirinhas'], bebida: true },
  { id: 'agua', g: 'f', pt: ['água sem gás', 'águas sem gás'], ges: 'f', es: ['agua sin gas', 'aguas sin gas'], en: ['still water', 'still waters'], bebida: true },
  { id: 'coco', g: 'f', pt: ['água de coco', 'águas de coco'], ges: 'f', es: ['agua de coco', 'aguas de coco'], en: ['coconut water', 'coconut waters'], bebida: true },
  { id: 'refri', g: 'm', pt: ['refrigerante', 'refrigerantes'], ges: 'f', es: ['gaseosa', 'gaseosas'], en: ['soda', 'sodas'], bebida: true },
  { id: 'suco', g: 'm', pt: ['suco de laranja', 'sucos de laranja'], ges: 'm', es: ['jugo de naranja', 'jugos de naranja'], en: ['orange juice', 'orange juices'], bebida: true },
  { id: 'cafe', g: 'm', pt: ['café', 'cafés'], ges: 'm', es: ['café', 'cafés'], en: ['coffee', 'coffees'], bebida: true, quente: true },
  { id: 'milho', g: 'm', pt: ['milho', 'milhos'], ges: 'm', es: ['choclo', 'choclos'], en: ['corn on the cob', 'corns on the cob'] },
  { id: 'pastel', g: 'm', pt: ['pastel', 'pastéis'], ges: 'm', es: ['pastel (empanada frita)', 'pasteles (empanadas fritas)'], en: ['pastel (fried pastry)', 'pastéis (fried pastries)'] },
  { id: 'queijo', g: 'm', pt: ['espetinho de queijo coalho', 'espetinhos de queijo coalho'], ges: 'm', es: ['palito de queso asado', 'palitos de queso asado'], en: ['grilled cheese skewer', 'grilled cheese skewers'] },
  { id: 'acai', g: 'm', pt: ['açaí', 'açaís'], ges: 'm', es: ['açaí', 'açaís'], en: ['açaí bowl', 'açaí bowls'] },
  { id: 'picole', g: 'm', pt: ['picolé', 'picolés'], ges: 'm', es: ['palito helado', 'palitos helados'], en: ['popsicle', 'popsicles'] },
  { id: 'camarao', g: 'f', pt: ['porção de camarão', 'porções de camarão'], ges: 'f', es: ['porción de camarones', 'porciones de camarones'], en: ['shrimp platter', 'shrimp platters'] },
  { id: 'batata', g: 'f', pt: ['porção de batata frita', 'porções de batata frita'], ges: 'f', es: ['porción de papas fritas', 'porciones de papas fritas'], en: ['portion of fries', 'portions of fries'] },
  { id: 'cadeira', g: 'f', pt: ['cadeira', 'cadeiras'], ges: 'f', es: ['silla', 'sillas'], en: ['beach chair', 'beach chairs'], aluguel: true },
  { id: 'guardasol', g: 'm', pt: ['guarda-sol', 'guarda-sóis'], ges: 'f', es: ['sombrilla', 'sombrillas'], en: ['beach umbrella', 'beach umbrellas'], aluguel: true },
];
// número por extenso com gênero (1 e 2 mudam no masculino/feminino)
export const NUM_PT = { m: ['um', 'dois', 'três', 'quatro', 'cinco', 'seis'], f: ['uma', 'duas', 'três', 'quatro', 'cinco', 'seis'] };
export const NUM_ES = { m: ['un', 'dos', 'tres', 'cuatro', 'cinco', 'seis'], f: ['una', 'dos', 'tres', 'cuatro', 'cinco', 'seis'] };
export const NUM_EN = ['one', 'two', 'three', 'four', 'five', 'six'];
// detalhes do pedido; adj = concorda em gênero e número
export const EXTRAS = [
  { id: 'gelado', so: (i) => i.bebida && !i.quente, adj: true, pt: { m: ['bem gelado', 'bem gelados'], f: ['bem gelada', 'bem geladas'] }, es: { m: ['bien frío', 'bien fríos'], f: ['bien fría', 'bien frías'] }, en: 'ice-cold' },
  { id: 'semgelo', so: (i) => i.bebida && !i.quente, pt: 'sem gelo', es: 'sin hielo', en: 'no ice' },
  { id: 'semacucar', so: (i) => ['caipirinha', 'suco', 'cafe', 'acai'].includes(i.id), pt: 'sem açúcar', es: 'sin azúcar', en: 'no sugar' },
  { id: 'viagem', so: (i) => !i.aluguel, pt: 'para viagem', es: 'para llevar', en: 'to go' },
];

const forma = (x, n) => (n > 1 ? x[1] : x[0]);
const extraTxt = (e, lang, it, n) => (e.adj ? (lang === 'en' ? e.en : forma(e[lang][lang === 'pt' ? it.g : it.ges], n)) : e[lang]);
const juntar = (partes, e) => (partes.length < 2 ? partes[0] || '' : `${partes.slice(0, -1).join(', ')} ${e} ${partes[partes.length - 1]}`);

// pedido = [{ item, n, extras: [ids] }] → frase pronta nos 3 idiomas
export const linhaPedido = (p) => montarLinhas([p])[0] || null;
function montarLinhas(pedido) {
  return pedido.map(({ item, n, extras = [] }) => {
    const it = ITENS.find((x) => x.id === item); if (!it) return null;
    const ex = EXTRAS.filter((e) => extras.includes(e.id) && e.so(it));
    const k = Math.min(6, Math.max(1, n)) - 1;
    return {
      pt: [NUM_PT[it.g][k], forma(it.pt, n), ...ex.map((e) => extraTxt(e, 'pt', it, n))].join(' '),
      // "un agua" (a tônica pede "un" no singular, mesmo sendo feminino)
      es: [k === 0 && /^agua/.test(it.es[0]) ? 'un' : NUM_ES[it.ges][k], forma(it.es, n), ...ex.map((e) => extraTxt(e, 'es', it, n))].join(' '),
      // em inglês o "ice-cold" vem antes do nome
      en: [NUM_EN[k], ...ex.filter((e) => e.adj).map((e) => e.en), forma(it.en, n), ...ex.filter((e) => !e.adj).map((e) => e.en)].join(' '),
      aluguel: !!it.aluguel,
    };
  }).filter(Boolean);
}
export function montarFrase(pedido) {
  const linhas = montarLinhas(pedido);
  if (!linhas.length) return null;
  const aluga = linhas.every((l) => l.aluguel);
  return {
    pt: `${aluga ? 'Oi! Quero alugar' : 'Oi! Me vê'} ${juntar(linhas.map((l) => l.pt), 'e')}, por favor.`,
    es: `${aluga ? '¡Hola! Quiero alquilar' : '¡Hola! ¿Me das'} ${juntar(linhas.map((l) => l.es), 'y')}${aluga ? ', por favor.' : ', por favor?'}`,
    en: `${aluga ? 'Hi! I’d like to rent' : 'Hi! Could I get'} ${juntar(linhas.map((l) => l.en), 'and')}, please${aluga ? '.' : '?'}`,
  };
}
