// "Hablá en portugués": frases por situação (o celular fala em pt-BR) e o montador de pedido.
// Português do Brasil do dia a dia (como se fala no litoral de SC). Espanhol com voseo; inglês simples.
// Sem fonte externa: é conteúdo de idioma, escrito para o app.

export const SITUACOES = [
  ['basico', 'Lo básico', 'fala'], ['praia', 'Playa y vendedores', 'guarda'], ['restaurante', 'Restaurante', 'talher'], ['bar', 'Bar', 'lua'],
  ['compras', 'Compras y mercado', 'sacola'], ['dinheiro', 'Dinero, Pix y cambio', 'carteira'], ['transporte', 'Taxi, Uber y colectivo', 'onibus'], ['hospedagem', 'Alojamiento', 'casa'],
  ['saude', 'Farmacia y salud', 'saude'], ['emergencia', 'Emergencia y policía', 'alerta'], ['direcoes', 'Direcciones', 'navegar'], ['ouvir', 'Lo que vas a escuchar', 'som'],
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
  f('basico', 'Sou da Argentina. / Sou do Chile.', 'Soy de Argentina. / Soy de Chile.', 'I’m from Argentina. / I’m from Chile.'),
  f('basico', 'Como se diz… em português?', '¿Cómo se dice… en portugués?', 'How do you say… in Portuguese?'),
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
  f('praia', 'Agora não, obrigado.', 'Ahora no, gracias.', 'Not now, thanks.'),
  f('praia', 'Pode olhar nossas coisas um minutinho?', '¿Nos cuidás las cosas un ratito?', 'Could you watch our things for a minute?'),
  f('praia', 'Onde tem ducha para tirar a areia?', '¿Dónde hay una ducha para sacarse la arena?', 'Where’s a shower to rinse off the sand?'),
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
  f('restaurante', 'Quanto é a sequência de camarão?', '¿Cuánto sale la "sequência" de camarones (varios platos de camarón)?', 'How much is the shrimp feast (several shrimp courses)?'),
  // bar
  f('bar', 'Uma cerveja bem gelada, por favor.', 'Una cerveza bien fría, por favor.', 'A really cold beer, please.'),
  f('bar', 'Uma caipirinha de limão, com pouco açúcar.', 'Una caipiriña de limón, con poca azúcar.', 'A lime caipirinha, not too sweet.'),
  f('bar', 'Tem chope?', '¿Tenés cerveza tirada?', 'Do you have draft beer?'),
  f('bar', 'Mais uma, por favor.', 'Otra más, por favor.', 'One more, please.'),
  f('bar', 'Que horas fecha?', '¿A qué hora cierran?', 'What time do you close?'),
  f('bar', 'Um balde de cerveja, por favor.', 'Un balde de cervezas, por favor.', 'A bucket of beers, please.'),
  f('bar', 'Tem cerveja sem álcool?', '¿Tenés cerveza sin alcohol?', 'Do you have alcohol-free beer?'),
  f('bar', 'Quais petiscos vocês têm?', '¿Qué picadas tienen?', 'What snacks do you have?'),
  f('bar', 'Pode trazer mais dois copos?', '¿Nos traés dos vasos más?', 'Could you bring two more glasses?'),
  f('bar', 'Pode marcar na minha comanda?', '¿Me lo anotás en la comanda?', 'Can you put it on my tab?'),
  f('bar', 'Hoje tem música ao vivo?', '¿Hoy hay música en vivo?', 'Is there live music tonight?'),
  f('bar', 'Saúde!', '¡Salud!', 'Cheers!'),
  // compras
  f('compras', 'Quanto custa isto?', '¿Cuánto cuesta esto?', 'How much is this?'),
  f('compras', 'Tem em outro tamanho?', '¿Lo tenés en otro talle?', 'Do you have it in another size?'),
  f('compras', 'Pode fazer um desconto?', '¿Me hacés un descuento?', 'Can you give me a discount?'),
  f('compras', 'Posso pagar com Pix?', '¿Puedo pagar con Pix?', 'Can I pay with Pix?'),
  f('compras', 'Aceita cartão de crédito?', '¿Aceptás tarjeta de crédito?', 'Do you take credit cards?'),
  f('compras', 'Pode me dar uma sacola?', '¿Me das una bolsa?', 'Could I have a bag?'),
  f('compras', 'Só estou olhando, obrigado.', 'Solo estoy mirando, gracias.', 'Just looking, thanks.'),
  f('compras', 'Posso experimentar?', '¿Me lo puedo probar?', 'Can I try it on?'),
  f('compras', 'Vou levar este.', 'Me llevo este.', 'I’ll take this one.'),
  f('compras', 'Pode pesar para mim?', '¿Me lo pesás?', 'Can you weigh it for me?'),
  f('compras', 'Tem gelo?', '¿Tenés hielo?', 'Do you have ice?'),
  f('compras', 'O mercado abre no domingo?', '¿El súper abre el domingo?', 'Is the supermarket open on Sunday?'),
  // dinheiro, Pix e câmbio
  f('dinheiro', 'Onde tem uma casa de câmbio?', '¿Dónde hay una casa de cambio?', 'Where can I exchange money?'),
  f('dinheiro', 'Qual é a cotação do peso hoje?', '¿A cuánto está el peso hoy?', 'What’s the peso rate today?'),
  f('dinheiro', 'Vocês aceitam peso ou dólar?', '¿Aceptan pesos o dólares?', 'Do you take pesos or dollars?'),
  f('dinheiro', 'Onde tem um caixa eletrônico?', '¿Dónde hay un cajero automático?', 'Where is an ATM?'),
  f('dinheiro', 'Aceita cartão internacional?', '¿Aceptás tarjeta del exterior?', 'Do you take foreign cards?'),
  f('dinheiro', 'Tem taxa para pagar no cartão?', '¿Hay recargo por pagar con tarjeta?', 'Is there a fee to pay by card?'),
  f('dinheiro', 'No crédito, à vista, por favor.', 'Con crédito, en un pago, por favor.', 'Credit, one payment, please.'),
  f('dinheiro', 'Qual é a chave Pix?', '¿Cuál es la clave Pix?', 'What’s the Pix key?'),
  f('dinheiro', 'Pode me mostrar o QR code do Pix?', '¿Me mostrás el QR del Pix?', 'Can you show me the Pix QR code?'),
  f('dinheiro', 'Já fiz o Pix. Caiu aí?', 'Ya te mandé el Pix. ¿Te llegó?', 'I sent the Pix. Did you get it?'),
  f('dinheiro', 'Só tenho nota de cem.', 'Solo tengo billete de cien.', 'I only have a hundred bill.'),
  f('dinheiro', 'Acho que o troco está errado.', 'Creo que el vuelto está mal.', 'I think the change is wrong.'),
  // transporte
  f('transporte', 'Quanto fica a corrida até o aeroporto?', '¿Cuánto sale el viaje hasta el aeropuerto?', 'How much is the ride to the airport?'),
  f('transporte', 'Pode parar aqui, por favor.', 'Pará acá, por favor.', 'Please stop here.'),
  f('transporte', 'Pode ligar o ar-condicionado?', '¿Podés prender el aire acondicionado?', 'Could you turn on the AC?'),
  f('transporte', 'Este ônibus vai para o TICEN?', '¿Este colectivo va al TICEN?', 'Does this bus go to TICEN?'),
  f('transporte', 'Onde eu desço para ir à praia?', '¿Dónde me bajo para ir a la playa?', 'Where do I get off for the beach?'),
  f('transporte', 'Me avisa quando chegar, por favor?', '¿Me avisás cuando lleguemos, por favor?', 'Could you tell me when we get there?'),
  f('transporte', 'Onde fica o ponto de ônibus?', '¿Dónde está la parada del colectivo?', 'Where is the bus stop?'),
  f('transporte', 'Qual linha vai para…?', '¿Qué línea va a…?', 'Which line goes to…?'),
  f('transporte', 'Quanto é a passagem?', '¿Cuánto sale el boleto?', 'How much is the fare?'),
  f('transporte', 'Meu Uber está chegando.', 'Mi Uber está llegando.', 'My Uber is almost here.'),
  f('transporte', 'Você é o motorista do Uber? A placa é…', '¿Sos el chofer del Uber? La patente es…', 'Are you the Uber driver? The plate is…'),
  f('transporte', 'Pode abrir o porta-malas?', '¿Me abrís el baúl?', 'Could you open the trunk?'),
  // hospedagem
  f('hospedagem', 'Tenho uma reserva no nome de…', 'Tengo una reserva a nombre de…', 'I have a reservation under the name…'),
  f('hospedagem', 'Que horas é o check-out?', '¿A qué hora es el check-out?', 'What time is check-out?'),
  f('hospedagem', 'Qual é a senha do wi-fi?', '¿Cuál es la clave del wifi?', 'What’s the wifi password?'),
  f('hospedagem', 'O ar-condicionado não está funcionando.', 'El aire acondicionado no funciona.', 'The AC isn’t working.'),
  f('hospedagem', 'Pode chamar um táxi para mim?', '¿Me pedís un taxi?', 'Could you call me a taxi?'),
  f('hospedagem', 'Posso fazer o check-in mais cedo?', '¿Puedo hacer el check-in más temprano?', 'Can I check in early?'),
  f('hospedagem', 'Posso deixar as malas aqui depois do check-out?', '¿Puedo dejar las valijas acá después del check-out?', 'Can I leave my bags here after check-out?'),
  f('hospedagem', 'Pode trazer mais toalhas?', '¿Me traés más toallas?', 'Could you bring more towels?'),
  f('hospedagem', 'O café da manhã está incluído?', '¿El desayuno está incluido?', 'Is breakfast included?'),
  f('hospedagem', 'Tem estacionamento?', '¿Hay estacionamiento?', 'Is there parking?'),
  f('hospedagem', 'O chuveiro está sem água quente.', 'La ducha no tiene agua caliente.', 'The shower has no hot water.'),
  // saúde
  f('saude', 'Preciso de protetor solar fator cinquenta.', 'Necesito protector solar factor cincuenta.', 'I need sunscreen SPF fifty.'),
  f('saude', 'Tem alguma coisa para queimadura de sol?', '¿Tenés algo para la quemadura de sol?', 'Do you have something for sunburn?'),
  f('saude', 'Fui queimado por uma água-viva.', 'Me quemó una aguaviva.', 'I got stung by a jellyfish.'),
  f('saude', 'Tem remédio para dor de cabeça?', '¿Tenés algo para el dolor de cabeza?', 'Do you have something for a headache?'),
  f('saude', 'Preciso de um médico.', 'Necesito un médico.', 'I need a doctor.'),
  f('saude', 'Chame uma ambulância!', '¡Llamen a una ambulancia!', 'Call an ambulance!'),
  f('saude', 'Onde fica o hospital mais próximo?', '¿Dónde está el hospital más cercano?', 'Where is the nearest hospital?'),
  f('saude', 'Socorro!', '¡Ayuda!', 'Help!'),
  f('saude', 'Tem farmácia de plantão aqui perto?', '¿Hay una farmacia de turno cerca?', 'Is there an all-night pharmacy nearby?'),
  f('saude', 'Tenho alergia a penicilina.', 'Soy alérgico a la penicilina.', 'I’m allergic to penicillin.'),
  f('saude', 'Precisa de receita?', '¿Hace falta receta?', 'Do I need a prescription?'),
  f('saude', 'Tem repelente?', '¿Tenés repelente?', 'Do you have bug spray?'),
  // emergência e polícia
  f('emergencia', 'É uma emergência!', '¡Es una emergencia!', 'It’s an emergency!'),
  f('emergencia', 'Chamem a polícia!', '¡Llamen a la policía!', 'Call the police!'),
  f('emergencia', 'Fui assaltado.', 'Me asaltaron.', 'I was mugged.'),
  f('emergencia', 'Roubaram meu celular.', 'Me robaron el celular.', 'My phone was stolen.'),
  f('emergencia', 'Perdi meu passaporte. / Perdi meu documento.', 'Perdí el pasaporte. / Perdí el documento.', 'I lost my passport. / I lost my ID.'),
  f('emergencia', 'Onde fica a delegacia mais próxima?', '¿Dónde está la comisaría más cercana?', 'Where is the nearest police station?'),
  f('emergencia', 'Preciso fazer um boletim de ocorrência.', 'Necesito hacer una denuncia.', 'I need to file a police report.'),
  f('emergencia', 'Meu filho se perdeu na praia.', 'Mi hijo se perdió en la playa.', 'My child is lost on the beach.'),
  f('emergencia', 'Tem alguém se afogando!', '¡Hay alguien ahogándose!', 'Someone is drowning!'),
  f('emergencia', 'Bateram no meu carro.', 'Me chocaron el auto.', 'Someone hit my car.'),
  f('emergencia', 'Preciso falar com o consulado da Argentina. / do Chile.', 'Necesito hablar con el consulado argentino. / chileno.', 'I need to contact the Argentine / Chilean consulate.'),
  f('emergencia', 'Pode me emprestar o celular para uma ligação?', '¿Me prestás el celular para hacer una llamada?', 'Could I borrow your phone to make a call?'),
  // direções
  f('direcoes', 'Onde fica…?', '¿Dónde queda…?', 'Where is…?'),
  f('direcoes', 'É longe daqui?', '¿Queda lejos de acá?', 'Is it far from here?'),
  f('direcoes', 'Dá para ir a pé?', '¿Se puede ir caminando?', 'Can I walk there?'),
  f('direcoes', 'À direita. / À esquerda. / Em frente.', 'A la derecha. / A la izquierda. / Derecho.', 'Right. / Left. / Straight ahead.'),
  f('direcoes', 'Como eu chego na praia?', '¿Cómo llego a la playa?', 'How do I get to the beach?'),
  f('direcoes', 'Estou perdido. (hombre) / Estou perdida. (mujer)', 'Estoy perdido. / Estoy perdida.', 'I’m lost.'),
  f('direcoes', 'Pode me mostrar no mapa?', '¿Me lo mostrás en el mapa?', 'Can you show me on the map?'),
  f('direcoes', 'É nessa rua?', '¿Es en esta calle?', 'Is it on this street?'),
  f('direcoes', 'Tem um mercado por aqui?', '¿Hay un súper por acá?', 'Is there a supermarket around here?'),
  f('direcoes', 'Quanto tempo leva de carro?', '¿Cuánto se tarda en auto?', 'How long does it take by car?'),
  f('direcoes', 'Na próxima rua. / Na esquina.', 'En la próxima calle. / En la esquina.', 'Next street. / At the corner.'),
  // o que se ouve (para entender a resposta)
  f('ouvir', 'CPF na nota?', '¿Querés poner tu CPF en la factura? (número de documento brasileño: respondé "não, obrigado")', 'Want your CPF on the receipt? (Brazilian ID number: answer "não, obrigado")'),
  f('ouvir', 'Débito ou crédito?', '¿Débito o crédito?', 'Debit or credit?'),
  f('ouvir', 'Vai querer mais alguma coisa?', '¿Algo más?', 'Anything else?'),
  f('ouvir', 'Acabou. / Não tem.', 'Se terminó. / No hay.', 'We’re out. / We don’t have it.'),
  f('ouvir', 'É por quilo.', 'Se paga por kilo (balanza).', 'It’s priced by weight.'),
  f('ouvir', 'Beleza! / Tá bom!', '¡Dale! / ¡Está bien!', 'Cool! / OK!'),
  f('ouvir', 'Pode ser.', 'Puede ser / Dale.', 'Sure / Could be.'),
  f('ouvir', 'Fica à vontade.', 'Ponete cómodo / Estás en tu casa.', 'Make yourself at home.'),
  f('ouvir', 'Pois não?', '¿Sí? ¿En qué te ayudo?', 'Yes? How can I help?'),
  f('ouvir', 'Posso incluir os 10%?', '¿Te sumo el 10 %? (servicio del mozo: es opcional)', 'Shall I add the 10%? (service charge: it’s optional)'),
  f('ouvir', 'Vai querer parcelar?', '¿Querés pagar en cuotas?', 'Do you want to pay in installments?'),
  f('ouvir', 'Pode aproximar o cartão.', 'Podés apoyar la tarjeta (pago sin contacto).', 'You can tap your card.'),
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
