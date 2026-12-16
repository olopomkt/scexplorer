// "Armá tu pedido" por categoria: itens, quantidades, detalhes e combos prontos (dez/2026).
// Concordância: em pt e es o numeral e o adjetivo mudam com o gênero (g = pt, ges = espanhol) e o número;
// em inglês só o substantivo vai ao plural. Medidas: 'un' (1 a 10 unidades), 'peso' (gramas e quilos)
// e 'duzia' (meia dúzia, dúzias). Conteúdo de idioma escrito para o app: português do dia a dia do
// litoral de SC, espanhol rioplatense (voseo) e inglês simples. Sem fonte externa.

export const NUM_PT = {
  m: ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'],
  f: ['uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'],
};
export const NUM_ES = {
  m: ['un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
  f: ['una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
};
export const NUM_EN = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// pesos de balcão (frios, peixaria, açougue, feira)
export const PESOS = [
  { rot: '100 g', pt: 'cem gramas de', es: 'cien gramos de', en: '100 grams of' },
  { rot: '200 g', pt: 'duzentos gramas de', es: 'doscientos gramos de', en: '200 grams of' },
  { rot: '300 g', pt: 'trezentos gramas de', es: 'trescientos gramos de', en: '300 grams of' },
  { rot: '500 g', pt: 'meio quilo de', es: 'medio kilo de', en: 'half a kilo of' },
  { rot: '1 kg', pt: 'um quilo de', es: 'un kilo de', en: 'a kilo of' },
  { rot: '1,5 kg', pt: 'um quilo e meio de', es: 'un kilo y medio de', en: 'a kilo and a half of' },
  { rot: '2 kg', pt: 'dois quilos de', es: 'dos kilos de', en: 'two kilos of' },
];
export const DUZIAS = [
  { rot: { es: 'media docena', en: 'half a dozen' }, pt: 'meia dúzia de', es: 'media docena de', en: 'half a dozen' },
  { rot: { es: '1 docena', en: '1 dozen' }, pt: 'uma dúzia de', es: 'una docena de', en: 'a dozen' },
  { rot: { es: '2 docenas', en: '2 dozen' }, pt: 'duas dúzias de', es: 'dos docenas de', en: 'two dozen' },
  { rot: { es: '3 docenas', en: '3 dozen' }, pt: 'três dúzias de', es: 'tres docenas de', en: 'three dozen' },
];
// passo máximo e valor inicial de cada medida (o "n" do pedido é a posição na lista)
export const MEDIDAS = { un: { max: 10, padrao: 1 }, peso: { max: PESOS.length, padrao: 4 }, duzia: { max: DUZIAS.length, padrao: 2 } };
export const medida = (it) => MEDIDAS[it?.med || 'un'];
// rótulo da quantidade no seletor (−  n  +)
export function rotQtd(it, n, L = 'es') {
  if (it?.med === 'peso') return PESOS[n - 1]?.rot || '';
  if (it?.med === 'duzia') return DUZIAS[n - 1]?.rot[L === 'en' ? 'en' : 'es'] || '';
  return String(n);
}

// Item: cats = montadores onde aparece · tags = detalhes que aceita · dica = explicação curta só na tela
// · med = 'peso' | 'duzia' (então "massa" é o substantivo depois de "meio quilo de"; ptPl/esPl = esse
// substantivo é plural, para o adjetivo concordar) · aluguel = entra em "Quero alugar".
const I = (id, cats, g, pt, ges, es, en, extra = {}) => ({ id, cats, g, pt, ges, es, en, tags: [], ...extra });
const M = (id, cats, med, g, pt, ges, es, en, extra = {}) => ({ id, cats, med, g, ges, massa: { pt, es, en }, tags: [], ...extra });

export const ITENS = [
  // bebidas (aparecem em vários montadores)
  I('cerveja', ['praia', 'bar', 'restaurante'], 'f', ['cerveja', 'cervejas'], 'f', ['cerveza', 'cervezas'], ['beer', 'beers'], { tags: ['fria'] }),
  I('chope', ['bar', 'restaurante'], 'm', ['chope', 'chopes'], 'f', ['cerveza tirada', 'cervezas tiradas'], ['draft beer', 'draft beers'], { tags: ['fria'] }),
  I('caipirinha', ['praia', 'bar', 'restaurante'], 'f', ['caipirinha', 'caipirinhas'], 'f', ['caipiriña', 'caipiriñas'], ['caipirinha', 'caipirinhas'], { tags: ['fria', 'caipi'] }),
  I('gintonica', ['bar'], 'm', ['gin-tônica', 'gin-tônicas'], 'm', ['gin tonic', 'gin tonics'], ['gin and tonic', 'gin and tonics'], { tags: ['fria'] }),
  I('dose', ['bar'], 'f', ['dose de cachaça', 'doses de cachaça'], 'f', ['medida de cachaça', 'medidas de cachaça'], ['shot of cachaça', 'shots of cachaça'], { dica: { es: 'aguardiente de caña', en: 'sugarcane spirit' } }),
  I('balde', ['bar'], 'm', ['balde de cerveja', 'baldes de cerveja'], 'm', ['balde de cervezas', 'baldes de cervezas'], ['bucket of beers', 'buckets of beers']),
  I('agua', ['praia', 'bar', 'restaurante', 'padaria'], 'f', ['água sem gás', 'águas sem gás'], 'f', ['agua sin gas', 'aguas sin gas'], ['still water', 'still waters'], { tags: ['fria'] }),
  I('aguagas', ['bar', 'restaurante'], 'f', ['água com gás', 'águas com gás'], 'f', ['agua con gas', 'aguas con gas'], ['sparkling water', 'sparkling waters'], { tags: ['fria'] }),
  I('coco', ['praia'], 'f', ['água de coco', 'águas de coco'], 'f', ['agua de coco', 'aguas de coco'], ['coconut water', 'coconut waters'], { tags: ['fria'] }),
  I('refri', ['praia', 'bar', 'restaurante', 'padaria'], 'm', ['refrigerante', 'refrigerantes'], 'f', ['gaseosa', 'gaseosas'], ['soda', 'sodas'], { tags: ['fria'] }),
  I('suco', ['restaurante', 'padaria'], 'm', ['suco de laranja', 'sucos de laranja'], 'm', ['jugo de naranja', 'jugos de naranja'], ['orange juice', 'orange juices'], { tags: ['fria', 'doce'] }),
  I('cafe', ['padaria', 'restaurante'], 'm', ['café', 'cafés'], 'm', ['café', 'cafés'], ['coffee', 'coffees'], { tags: ['quente', 'doce'] }),
  I('cafeleite', ['padaria'], 'm', ['café com leite', 'cafés com leite'], 'm', ['café con leche', 'cafés con leche'], ['coffee with milk', 'coffees with milk'], { tags: ['quente', 'doce'] }),
  I('cappuccino', ['padaria'], 'm', ['cappuccino', 'cappuccinos'], 'm', ['capuchino', 'capuchinos'], ['cappuccino', 'cappuccinos'], { tags: ['quente', 'doce'] }),

  // padaria e café
  I('paofrances', ['padaria'], 'm', ['pão francês', 'pães franceses'], 'm', ['pan francés', 'panes franceses'], ['French roll', 'French rolls'], { tags: ['pao', 'comida'] }),
  I('paoqueijo', ['padaria'], 'm', ['pão de queijo', 'pães de queijo'], 'm', ['pan de queso', 'panes de queso'], ['cheese bread', 'cheese breads'], { tags: ['comida'], dica: { es: 'parecido al chipá', en: 'chewy cheese roll' } }),
  I('paochapa', ['padaria'], 'm', ['pão na chapa', 'pães na chapa'], 'm', ['pan tostado con manteca', 'panes tostados con manteca'], ['toasted roll with butter', 'toasted rolls with butter'], { tags: ['comida'] }),
  I('misto', ['padaria'], 'm', ['misto-quente', 'mistos-quentes'], 'm', ['tostado de jamón y queso', 'tostados de jamón y queso'], ['ham and cheese toastie', 'ham and cheese toasties'], { tags: ['comida'] }),
  I('coxinha', ['padaria'], 'f', ['coxinha', 'coxinhas'], 'f', ['coxinha', 'coxinhas'], ['coxinha', 'coxinhas'], { tags: ['comida'], dica: { es: 'croqueta de pollo', en: 'chicken croquette' } }),
  I('sonho', ['padaria'], 'm', ['sonho', 'sonhos'], 'f', ['bola de fraile', 'bolas de fraile'], ['custard doughnut', 'custard doughnuts'], { tags: ['comida'] }),

  // sorvete e açaí
  I('acai', ['sorvete'], 'm', ['açaí', 'açaís'], 'm', ['açaí', 'açaís'], ['açaí bowl', 'açaí bowls'], { tags: ['acai', 'cobertura'], dica: { es: 'pulpa helada de fruta', en: 'frozen berry pulp' } }),
  I('casquinha', ['sorvete'], 'f', ['casquinha', 'casquinhas'], 'm', ['cucurucho', 'cucuruchos'], ['ice cream cone', 'ice cream cones'], { tags: ['sabor', 'bolas', 'cobertura'] }),
  I('copinho', ['sorvete'], 'm', ['copinho de sorvete', 'copinhos de sorvete'], 'm', ['vasito de helado', 'vasitos de helado'], ['cup of ice cream', 'cups of ice cream'], { tags: ['sabor', 'bolas', 'cobertura'] }),
  I('picole', ['sorvete', 'praia'], 'm', ['picolé', 'picolés'], 'm', ['palito helado', 'palitos helados'], ['popsicle', 'popsicles'], { tags: ['sabor'] }),
  I('milkshake', ['sorvete'], 'm', ['milk-shake', 'milk-shakes'], 'm', ['licuado con helado', 'licuados con helado'], ['milkshake', 'milkshakes'], { tags: ['sabor'] }),

  // praia: barraca e ambulante
  I('milho', ['praia'], 'm', ['milho', 'milhos'], 'm', ['choclo', 'choclos'], ['corn on the cob', 'corns on the cob'], { tags: ['milho', 'comida'] }),
  I('pastel', ['praia'], 'm', ['pastel', 'pastéis'], 'm', ['pastel', 'pasteles'], ['pastel', 'pastéis'], { tags: ['pastel', 'comida'], dica: { es: 'empanada frita', en: 'fried pastry' } }),
  I('queijo', ['praia'], 'm', ['espetinho de queijo coalho', 'espetinhos de queijo coalho'], 'm', ['palito de queso asado', 'palitos de queso asado'], ['grilled cheese skewer', 'grilled cheese skewers'], { tags: ['queijo', 'comida'] }),
  I('camarao', ['praia', 'bar', 'restaurante'], 'f', ['porção de camarão', 'porções de camarão'], 'f', ['porción de camarones', 'porciones de camarones'], ['shrimp platter', 'shrimp platters'], { tags: ['comida', 'porcao'] }),
  I('isca', ['praia', 'bar', 'restaurante'], 'f', ['porção de isca de peixe', 'porções de isca de peixe'], 'f', ['porción de pescado frito', 'porciones de pescado frito'], ['portion of fried fish strips', 'portions of fried fish strips'], { tags: ['comida', 'porcao'] }),
  I('batata', ['praia', 'bar', 'restaurante'], 'f', ['porção de batata frita', 'porções de batata frita'], 'f', ['porción de papas fritas', 'porciones de papas fritas'], ['portion of fries', 'portions of fries'], { tags: ['comida', 'porcao'] }),
  I('calabresa', ['bar'], 'f', ['porção de calabresa acebolada', 'porções de calabresa acebolada'], 'f', ['porción de salchicha ahumada con cebolla', 'porciones de salchicha ahumada con cebolla'], ['portion of sausage with onions', 'portions of sausage with onions'], { tags: ['comida', 'porcao'] }),
  I('cadeira', ['praia'], 'f', ['cadeira', 'cadeiras'], 'f', ['silla', 'sillas'], ['beach chair', 'beach chairs'], { aluguel: true }),
  I('guardasol', ['praia'], 'm', ['guarda-sol', 'guarda-sóis'], 'f', ['sombrilla', 'sombrillas'], ['beach umbrella', 'beach umbrellas'], { aluguel: true }),
  I('espreguicadeira', ['praia'], 'f', ['espreguiçadeira', 'espreguiçadeiras'], 'f', ['reposera', 'reposeras'], ['sun lounger', 'sun loungers'], { aluguel: true }),

  // restaurante
  I('sequencia', ['restaurante'], 'f', ['sequência de camarão', 'sequências de camarão'], 'f', ['sequência de camarones', 'sequências de camarones'], ['shrimp feast', 'shrimp feasts'], { tags: ['comida'], dica: { es: 'varios platos de camarón', en: 'several shrimp courses' } }),
  M('ostras', ['restaurante'], 'duzia', 'f', 'ostras', 'f', 'ostras', 'oysters', { tags: ['ostra'], ptPl: true, esPl: true }),
  I('moqueca', ['restaurante'], 'f', ['moqueca de peixe', 'moquecas de peixe'], 'f', ['moqueca de pescado', 'moquecas de pescado'], ['fish moqueca', 'fish moquecas'], { tags: ['comida'], dica: { es: 'guiso de pescado con coco', en: 'fish and coconut stew' } }),
  I('peixe', ['restaurante'], 'm', ['filé de peixe grelhado', 'filés de peixe grelhado'], 'm', ['filet de pescado a la plancha', 'filets de pescado a la plancha'], ['grilled fish fillet', 'grilled fish fillets'], { tags: ['comida'] }),
  I('picanha', ['restaurante'], 'f', ['picanha', 'picanhas'], 'f', ['picaña', 'picañas'], ['picanha steak', 'picanha steaks'], { tags: ['comida', 'carne'], dica: { es: 'tapa de cuadril', en: 'top sirloin cap' } }),
  I('hamburguer', ['restaurante'], 'm', ['hambúrguer', 'hambúrgueres'], 'f', ['hamburguesa', 'hamburguesas'], ['burger', 'burgers'], { tags: ['comida', 'carne'] }),
  I('pf', ['restaurante'], 'm', ['prato feito', 'pratos feitos'], 'm', ['plato del día', 'platos del día'], ['set meal', 'set meals'], { tags: ['comida'], dica: { es: 'arroz, porotos, carne y ensalada', en: 'rice, beans, meat and salad' } }),
  I('salada', ['restaurante'], 'f', ['salada', 'saladas'], 'f', ['ensalada', 'ensaladas'], ['salad', 'salads'], { tags: ['comida'] }),

  // mercado, feira, peixaria e açougue
  M('camaraokg', ['mercado'], 'peso', 'm', 'camarão', 'm', 'camarones', 'shrimp', { tags: ['camarao'], esPl: true }),
  M('peixekg', ['mercado'], 'peso', 'm', 'filé de peixe', 'm', 'filet de pescado', 'fish fillet'),
  M('picanhakg', ['mercado'], 'peso', 'f', 'picanha', 'f', 'picaña', 'picanha'),
  M('linguica', ['mercado'], 'peso', 'f', 'linguiça', 'm', 'chorizo', 'sausage'),
  M('queijokg', ['mercado'], 'peso', 'm', 'queijo muçarela', 'm', 'queso muzzarella', 'mozzarella', { tags: ['fatia'] }),
  M('presunto', ['mercado'], 'peso', 'm', 'presunto', 'm', 'jamón cocido', 'ham', { tags: ['fatia'] }),
  M('tomate', ['mercado'], 'peso', 'm', 'tomate', 'm', 'tomates', 'tomatoes', { esPl: true }),
  M('banana', ['mercado'], 'duzia', 'f', 'bananas', 'f', 'bananas', 'bananas', { ptPl: true, esPl: true }),
  M('ovos', ['mercado'], 'duzia', 'm', 'ovos', 'm', 'huevos', 'eggs', { ptPl: true, esPl: true }),
  I('lata', ['mercado'], 'f', ['lata de cerveja', 'latas de cerveja'], 'f', ['lata de cerveza', 'latas de cerveza'], ['can of beer', 'cans of beer'], { tags: ['fria'] }),
  I('garrafa', ['mercado'], 'f', ['garrafa de água', 'garrafas de água'], 'f', ['botella de agua', 'botellas de agua'], ['bottle of water', 'bottles of water'], { tags: ['fria'] }),
  I('gelo', ['mercado'], 'm', ['saco de gelo', 'sacos de gelo'], 'f', ['bolsa de hielo', 'bolsas de hielo'], ['bag of ice', 'bags of ice']),
  I('carvao', ['mercado'], 'm', ['saco de carvão', 'sacos de carvão'], 'f', ['bolsa de carbón', 'bolsas de carbón'], ['bag of charcoal', 'bags of charcoal']),

  // farmácia
  I('protetor', ['farmacia'], 'm', ['protetor solar', 'protetores solares'], 'm', ['protector solar', 'protectores solares'], ['sunscreen', 'sunscreens'], { tags: ['fator', 'infantil', 'spray'] }),
  I('posol', ['farmacia'], 'f', ['loção pós-sol', 'loções pós-sol'], 'f', ['loción para después del sol', 'lociones para después del sol'], ['after-sun lotion', 'after-sun lotions']),
  I('repelente', ['farmacia'], 'm', ['repelente', 'repelentes'], 'm', ['repelente', 'repelentes'], ['insect repellent', 'insect repellents'], { tags: ['infantil', 'spray'] }),
  I('pomada', ['farmacia'], 'f', ['pomada para picada de inseto', 'pomadas para picada de inseto'], 'f', ['crema para picaduras', 'cremas para picaduras'], ['cream for insect bites', 'creams for insect bites']),
  I('dorcabeca', ['farmacia'], 'm', ['remédio para dor de cabeça', 'remédios para dor de cabeça'], 'm', ['remedio para el dolor de cabeza', 'remedios para el dolor de cabeza'], ['headache medicine', 'headache medicines']),
  I('enjoo', ['farmacia'], 'm', ['remédio para enjoo', 'remédios para enjoo'], 'm', ['remedio para el mareo', 'remedios para el mareo'], ['motion-sickness medicine', 'motion-sickness medicines']),
  I('diarreia', ['farmacia'], 'm', ['remédio para diarreia', 'remédios para diarreia'], 'm', ['remedio para la diarrea', 'remedios para la diarrea'], ['diarrhea medicine', 'diarrhea medicines']),
  I('antialergico', ['farmacia'], 'm', ['antialérgico', 'antialérgicos'], 'm', ['antialérgico', 'antialérgicos'], ['allergy medicine', 'allergy medicines']),
  I('soro', ['farmacia'], 'm', ['soro de reidratação', 'soros de reidratação'], 'm', ['suero de rehidratación', 'sueros de rehidratación'], ['oral rehydration pack', 'oral rehydration packs']),
  I('curativo', ['farmacia'], 'f', ['caixa de curativo', 'caixas de curativo'], 'f', ['caja de curitas', 'cajas de curitas'], ['box of band-aids', 'boxes of band-aids']),
];

// Detalhes. tipo: 'de' (complemento: "de chocolate", "fator 50") · 'adj' (concorda: string = invariável,
// { m: [sg, pl], f: [sg, pl] } = muda) · 'com' (vira uma lista: "com granola, banana e leite em pó")
// · 'fim' (vai no final: "sem gelo", "para viagem"). para = tags do item que aceitam o detalhe.
// grupo = só um por vez (sabor, tamanho, ponto da carne…). enAntes = false põe o inglês depois do nome.
// o = ordem dentro do tipo (menor vem antes).
const E = (id, tipo, para, pt, es, en, extra = {}) => ({ id, tipo, para, pt, es, en, ...extra });
const adjF = (m, f) => ({ m, f }); // formas do adjetivo: [singular, plural] por gênero

export const EXTRAS = [
  // tamanho e sabor
  E('ml300', 'de', ['acai'], 'de 300 ml', 'de 300 ml', '300 ml', { grupo: 'tam' }),
  E('ml500', 'de', ['acai'], 'de 500 ml', 'de 500 ml', '500 ml', { grupo: 'tam' }),
  E('ml700', 'de', ['acai'], 'de 700 ml', 'de 700 ml', '700 ml', { grupo: 'tam' }),
  E('chocolate', 'de', ['sabor'], 'de chocolate', 'de chocolate', 'chocolate', { grupo: 'sabor' }),
  E('morango', 'de', ['sabor', 'caipi'], 'de morango', 'de frutilla', 'strawberry', { grupo: 'sabor' }),
  E('creme', 'de', ['sabor'], 'de creme', 'de crema', 'cream', { grupo: 'sabor' }),
  E('docedeleite', 'de', ['sabor'], 'de doce de leite', 'de dulce de leche', 'dulce de leche', { grupo: 'sabor' }),
  E('limao', 'de', ['sabor', 'caipi'], 'de limão', 'de limón', 'lime', { grupo: 'sabor' }),
  E('maracuja', 'de', ['sabor', 'caipi'], 'de maracujá', 'de maracuyá', 'passion fruit', { grupo: 'sabor' }),
  E('cocosabor', 'de', ['sabor'], 'de coco', 'de coco', 'coconut', { grupo: 'sabor' }),
  E('pcarne', 'de', ['pastel'], 'de carne', 'de carne', 'meat', { grupo: 'sabor' }),
  E('pqueijo', 'de', ['pastel'], 'de queijo', 'de queso', 'cheese', { grupo: 'sabor' }),
  E('pcamarao', 'de', ['pastel'], 'de camarão', 'de camarón', 'shrimp', { grupo: 'sabor' }),
  E('ppalmito', 'de', ['pastel'], 'de palmito', 'de palmito', 'heart of palm', { grupo: 'sabor' }),
  // farmácia
  E('infantil', 'adj', ['infantil'], adjF(['infantil', 'infantis'], ['infantil', 'infantis']), 'para chicos', 'kids’', { o: 0 }),
  E('fator30', 'de', ['fator'], 'fator 30', 'factor 30', 'SPF 30', { grupo: 'fator', o: 1 }),
  E('fator50', 'de', ['fator'], 'fator 50', 'factor 50', 'SPF 50', { grupo: 'fator', o: 1 }),
  E('fator70', 'de', ['fator'], 'fator 70', 'factor 70', 'SPF 70', { grupo: 'fator', o: 1 }),
  E('spray', 'fim', ['spray'], 'em spray', 'en aerosol', 'spray'),
  // concordam com o produto
  E('gelado', 'adj', ['fria'], adjF(['bem gelado', 'bem gelados'], ['bem gelada', 'bem geladas']), adjF(['bien frío', 'bien fríos'], ['bien fría', 'bien frías']), 'ice-cold'),
  E('grande', 'adj', ['camarao'], adjF(['grande', 'grandes'], ['grande', 'grandes']), adjF(['grande', 'grandes'], ['grande', 'grandes']), 'large'),
  E('limpo', 'adj', ['camarao'], adjF(['limpo', 'limpos'], ['limpa', 'limpas']), adjF(['pelado', 'pelados'], ['pelada', 'peladas']), 'peeled'),
  E('fatiado', 'adj', ['fatia'], adjF(['fatiado', 'fatiados'], ['fatiada', 'fatiadas']), 'en fetas', 'sliced'),
  E('malpassado', 'adj', ['carne'], adjF(['mal passado', 'mal passados'], ['mal passada', 'mal passadas']), adjF(['jugoso', 'jugosos'], ['jugosa', 'jugosas']), 'rare', { grupo: 'ponto' }),
  E('aoponto', 'adj', ['carne'], 'ao ponto', 'a punto', 'medium', { grupo: 'ponto' }),
  E('bempassado', 'adj', ['carne'], adjF(['bem passado', 'bem passados'], ['bem passada', 'bem passadas']), adjF(['bien cocido', 'bien cocidos'], ['bien cocida', 'bien cocidas']), 'well-done', { grupo: 'ponto' }),
  E('gratinadas', 'adj', ['ostra'], adjF(['gratinado', 'gratinados'], ['gratinada', 'gratinadas']), adjF(['gratinado', 'gratinados'], ['gratinada', 'gratinadas']), 'au gratin', { grupo: 'preparo', enAntes: false }),
  E('aonatural', 'adj', ['ostra'], 'ao natural', 'al natural', 'raw', { grupo: 'preparo' }),
  E('aobafo', 'adj', ['ostra'], 'ao bafo', 'al vapor', 'steamed', { grupo: 'preparo' }),
  // "com …" (vira lista)
  E('bolas2', 'com', ['bolas'], 'duas bolas', 'dos bochas', 'two scoops', { grupo: 'bolas', o: 0 }),
  E('bolas3', 'com', ['bolas'], 'três bolas', 'tres bochas', 'three scoops', { grupo: 'bolas', o: 0 }),
  E('vodca', 'com', ['caipi'], 'vodca', 'vodka', 'vodka', { o: 0 }),
  E('granola', 'com', ['acai'], 'granola', 'granola', 'granola'),
  E('banana', 'com', ['acai'], 'banana', 'banana', 'banana'),
  E('morangos', 'com', ['acai'], 'morango', 'frutillas', 'strawberries'),
  E('leiteempo', 'com', ['acai'], 'leite em pó', 'leche en polvo', 'powdered milk'),
  E('leitecond', 'com', ['acai', 'cobertura'], 'leite condensado', 'leche condensada', 'condensed milk'),
  E('pacoca', 'com', ['acai'], 'paçoca', 'paçoca (dulce de maní)', 'paçoca (peanut candy)'),
  E('caldachoc', 'com', ['cobertura'], 'calda de chocolate', 'salsa de chocolate', 'chocolate sauce'),
  E('granulado', 'com', ['bolas'], 'granulado', 'granas de colores', 'sprinkles'),
  E('manteiga', 'com', ['pao', 'milho'], 'manteiga', 'manteca', 'butter'),
  E('sal', 'com', ['milho'], 'sal', 'sal', 'salt'),
  E('oregano', 'com', ['queijo'], 'orégano', 'orégano', 'oregano'),
  E('adocante', 'com', ['quente'], 'adoçante', 'edulcorante', 'sweetener', { grupo: 'acucar' }),
  E('poucoacucar', 'com', ['caipi'], 'pouco açúcar', 'poca azúcar', 'less sugar', { grupo: 'acucar' }),
  // no final
  E('semgelo', 'fim', ['fria'], 'sem gelo', 'sin hielo', 'no ice'),
  E('semacucar', 'fim', ['doce', 'caipi', 'acai'], 'sem açúcar', 'sin azúcar', 'no sugar', { grupo: 'acucar' }),
  E('semcebola', 'fim', ['carne', 'porcao'], 'sem cebola', 'sin cebolla', 'no onion'),
  E('dividir', 'fim', ['porcao'], 'para dividir', 'para compartir', 'to share'),
  E('viagem', 'fim', ['comida', 'acai', 'quente'], 'para viagem', 'para llevar', 'to go'),
];
// o detalhe vale para o item? (por tag do item)
export const extraServe = (e, it) => !!it && (e.para || []).some((tg) => it.tags.includes(tg));
export const extrasDoItem = (it) => EXTRAS.filter((e) => extraServe(e, it));

// Como cada montador começa a frase ({x} = a lista do pedido)
const ABRE = {
  ve: { pt: 'Oi! Me vê {x}, por favor.', es: '¡Hola! ¿Me das {x}, por favor?', en: 'Hi! Could I get {x}, please?' },
  garcom: { pt: 'Com licença! Eu vou querer {x}, por favor.', es: '¡Disculpá! Voy a querer {x}, por favor.', en: 'Excuse me! I’ll have {x}, please.' },
  queria: { pt: 'Oi! Eu queria {x}, por favor.', es: '¡Hola! Quería {x}, por favor.', en: 'Hi! I’d like {x}, please.' },
  aluga: { pt: 'Oi! Quero alugar {x}, por favor.', es: '¡Hola! Quiero alquilar {x}, por favor.', en: 'Hi! I’d like to rent {x}, please.' },
  // aluguel + consumo no mesmo pedido (barraca de praia)
  misto: { pt: 'Oi! Quero alugar {a}. E me vê {b}, por favor.', es: '¡Hola! Quiero alquilar {a}. ¿Y me das {b}, por favor?', en: 'Hi! I’d like to rent {a}. And could I get {b}, please?' },
};

// Montadores (um por categoria com pedido). rot e sub = textos da tela (espanhol, traduzidos pelo dicionário).
export const MONTADORES = {
  restaurante: { abre: 'garcom', sub: 'Elegí platos y bebidas: armamos lo que le decís al mozo.' },
  padaria: { abre: 've', sub: 'Pan, café y algo dulce: armamos el pedido para el mostrador.' },
  sorvete: { abre: 've', sub: 'Elegí el tamaño, el gusto y lo que va arriba.' },
  praia: { abre: 've', sub: 'Sillas, sombrilla, bebidas y comida del parador o del vendedor.' },
  bar: { abre: 've', sub: 'Tragos, cervezas y picadas para pedir en la barra.' },
  mercado: { abre: 've', sub: 'Por kilo, por docena o por unidad: fiambrería, pescadería, carnicería y feria.' },
  farmacia: { abre: 'queria', sub: 'Protector, repelente y remedios comunes sin receta.' },
};
export const itensDe = (cat) => ITENS.filter((x) => x.cats.includes(cat));

// Combos prontos: preenchem o pedido inteiro de uma vez. n = unidades, ou a posição em PESOS / DUZIAS.
const C = (id, cat, es, pt, en, pedido) => ({ id, cat, nome: { es, pt, en }, pedido: pedido.map(([item, n, extras = []]) => ({ item, n, extras })) });
export const COMBOS = [
  C('kitpraia', 'praia', 'Kit playa para 2', 'Kit praia para 2', 'Beach kit for 2', [['cadeira', 2], ['guardasol', 1]]),
  C('kitfamilia', 'praia', 'Kit playa en familia', 'Kit praia em família', 'Family beach kit', [['cadeira', 4], ['guardasol', 2]]),
  C('diapraia', 'praia', 'Día de playa completo', 'Dia de praia completo', 'Full beach day', [['cadeira', 2], ['guardasol', 1], ['coco', 2, ['gelado']]]),
  C('picadapraia', 'praia', 'Picada en el parador', 'Petisco na barraca', 'Beach bar snacks', [['camarao', 1], ['batata', 1], ['cerveja', 2, ['gelado']]]),
  C('lanchepraia', 'praia', 'Merienda del vendedor', 'Lanche do ambulante', 'Snack from the vendor', [['milho', 2, ['manteiga', 'sal']], ['queijo', 2, ['oregano']]]),

  C('mariscos', 'restaurante', 'Almuerzo de mariscos', 'Almoço de frutos do mar', 'Seafood lunch', [['sequencia', 1], ['caipirinha', 2], ['agua', 1]]),
  C('ostras', 'restaurante', 'Ostras de la isla', 'Ostras da ilha', 'Island oysters', [['ostras', 2, ['gratinadas']], ['ostras', 2, ['aonatural']], ['chope', 2]]),
  C('picanha2', 'restaurante', 'Picaña para dos', 'Picanha para dois', 'Picanha for two', [['picanha', 1, ['aoponto']], ['batata', 1], ['salada', 1], ['cerveja', 2]]),
  C('economico', 'restaurante', 'Almuerzo económico', 'Almoço econômico', 'Budget lunch', [['pf', 2], ['refri', 2]]),

  C('cafemanha', 'padaria', 'Desayuno para 2', 'Café da manhã para 2', 'Breakfast for 2', [['cafeleite', 2], ['paochapa', 2], ['suco', 1]]),
  C('merienda', 'padaria', 'Merienda', 'Lanche da tarde', 'Afternoon snack', [['cafe', 2], ['paoqueijo', 4]]),
  C('alpaso', 'padaria', 'Al paso', 'Rapidinho', 'Quick bite', [['cafe', 1], ['coxinha', 1]]),

  C('acaicompleto', 'sorvete', 'Açaí completo', 'Açaí completo', 'Loaded açaí', [['acai', 1, ['ml500', 'granola', 'banana', 'leiteempo']]]),
  C('acaidois', 'sorvete', 'Açaí para dos', 'Açaí para dois', 'Açaí for two', [['acai', 2, ['ml300', 'granola', 'leitecond']]]),
  C('chicos', 'sorvete', 'Para los chicos', 'Para as crianças', 'For the kids', [['casquinha', 2, ['chocolate']], ['picole', 1, ['morango']]]),

  C('ronda', 'bar', 'Ronda para cuatro', 'Rodada para quatro', 'Round for four', [['chope', 4, ['gelado']], ['batata', 1]]),
  C('caipis', 'bar', 'Dos caipis', 'Duas caipirinhas', 'Two caipirinhas', [['caipirinha', 2, ['limao', 'poucoacucar']]]),
  C('happy', 'bar', 'Balde y picada', 'Balde e petisco', 'Bucket and snacks', [['balde', 1], ['calabresa', 1]]),

  C('churrasco', 'mercado', 'Asado en la casa', 'Churrasco em casa', 'Barbecue at the house', [['picanhakg', 5], ['linguica', 4], ['carvao', 1], ['gelo', 2]]),
  C('cafecasa', 'mercado', 'Desayuno en la casa', 'Café da manhã em casa', 'Breakfast at the house', [['ovos', 2], ['presunto', 2, ['fatiado']], ['queijokg', 2, ['fatiado']], ['banana', 1]]),
  C('frutosmar', 'mercado', 'Mariscos para cocinar', 'Frutos do mar para cozinhar', 'Seafood to cook', [['camaraokg', 5, ['limpo']], ['peixekg', 4]]),
  C('conservadora', 'mercado', 'Para la conservadora', 'Para o isopor', 'For the cooler', [['lata', 6, ['gelado']], ['garrafa', 2, ['gelado']], ['gelo', 2]]),

  C('kitsol', 'farmacia', 'Kit sol', 'Kit sol', 'Sun kit', [['protetor', 1, ['fator50']], ['posol', 1]]),
  C('kitpicadas', 'farmacia', 'Kit mosquitos', 'Kit mosquito', 'Bug kit', [['repelente', 1, ['spray']], ['pomada', 1]]),
  C('kitcriancas', 'farmacia', 'Kit chicos', 'Kit criança', 'Kids’ kit', [['protetor', 1, ['infantil', 'fator50']], ['repelente', 1, ['infantil']]]),
  C('kitestomago', 'farmacia', 'Kit malestar', 'Kit mal-estar', 'Upset stomach kit', [['enjoo', 1], ['diarreia', 1], ['soro', 2]]),
];
export const combosDe = (cat) => COMBOS.filter((c) => c.cat === cat);

// ---------- concordância e montagem ----------
const forma = (x, pl) => (Array.isArray(x) ? x[pl ? 1 : 0] : x);
// adjetivo invariável (string) ou com gênero e número
const flex = (v, g, pl) => (typeof v === 'string' ? v : forma(v[g] || v.m, pl));
// gênero e número do substantivo que o adjetivo acompanha
export function concordancia(it, n, lang) {
  const g = lang === 'es' ? it.ges : it.g;
  if (it.med) return { g, pl: !!(lang === 'es' ? it.esPl : it.ptPl) };
  return { g, pl: n > 1 };
}
// "duas cervejas" · "meio quilo de camarão" · "uma dúzia de ostras"
function nucleo(it, n, lang) {
  if (it.med === 'peso') return [PESOS[n - 1][lang], it.massa[lang]];
  if (it.med === 'duzia') return [DUZIAS[n - 1][lang], it.massa[lang]];
  const k = n - 1;
  if (lang === 'en') return [NUM_EN[k], forma(it.en, n > 1)];
  // "un agua" (a tônica pede "un" no singular, mesmo sendo feminino)
  if (lang === 'es') return [k === 0 && /^agua/.test(it.es[0]) ? 'un' : NUM_ES[it.ges][k], forma(it.es, n > 1)];
  return [NUM_PT[it.g][k], forma(it.pt, n > 1)];
}
const CONJ = { pt: 'e', es: 'y', en: 'and' };
const COM = { pt: 'com', es: 'con', en: 'with' };
export const juntar = (partes, e) => (partes.length < 2 ? partes[0] || '' : `${partes.slice(0, -1).join(', ')} ${e} ${partes[partes.length - 1]}`);
const ordem = (a, b) => (a.o ?? 5) - (b.o ?? 5);

// uma linha do pedido ({ item, n, extras: [ids] }) nos 3 idiomas
export function linhaPedido(p) {
  const it = ITENS.find((x) => x.id === p?.item); if (!it) return null;
  const max = medida(it).max;
  const n = Math.min(max, Math.max(1, Math.round(+p.n || 1)));
  // um só por grupo (fica o último escolhido) e só os que servem para o item
  const vistos = new Set();
  const ex = EXTRAS.filter((e) => (p.extras || []).includes(e.id) && extraServe(e, it))
    .reverse().filter((e) => (e.grupo ? (vistos.has(e.grupo) ? false : vistos.add(e.grupo)) : true)).reverse();
  const de = ex.filter((e) => e.tipo === 'de').sort(ordem), adj = ex.filter((e) => e.tipo === 'adj').sort(ordem);
  const com = ex.filter((e) => e.tipo === 'com').sort(ordem), fim = ex.filter((e) => e.tipo === 'fim');
  const r = { aluguel: !!it.aluguel };
  for (const lang of ['pt', 'es']) {
    const { g, pl } = concordancia(it, n, lang);
    const [qtd, nome] = nucleo(it, n, lang);
    // em pt e es o adjetivo vem depois; "para chicos" (infantil) vem logo após o nome, antes do fator
    const mods = [...de, ...adj].sort(ordem).map((e) => (e.tipo === 'adj' ? flex(e[lang], g, pl) : e[lang]));
    r[lang] = [qtd, nome, ...mods, com.length ? `${COM[lang]} ${juntar(com.map((e) => e[lang]), CONJ[lang])}` : '', ...fim.map((e) => e[lang])].filter(Boolean).join(' ');
  }
  // em inglês o que qualifica vem antes do nome ("one ice-cold beer"), salvo enAntes: false
  const [qtd, nome] = nucleo(it, n, 'en');
  const antes = [...de, ...adj].filter((e) => e.enAntes !== false).sort(ordem).map((e) => e.en);
  const depois = [...de, ...adj].filter((e) => e.enAntes === false).map((e) => e.en);
  r.en = [qtd, ...antes, nome, ...depois, com.length ? `with ${juntar(com.map((e) => e.en), 'and')}` : '', ...fim.map((e) => e.en)].filter(Boolean).join(' ');
  return r;
}

const encaixe = (modelo, v) => modelo.replace(/\{(\w)\}/g, (_, k) => v[k]);
// pedido = [{ item, n, extras }] → frase pronta nos 3 idiomas, com a abertura do montador da categoria
export function montarFrase(pedido, cat = 'praia') {
  const linhas = (pedido || []).map(linhaPedido).filter(Boolean);
  if (!linhas.length) return null;
  const aluga = linhas.filter((l) => l.aluguel), consome = linhas.filter((l) => !l.aluguel);
  const lista = (ls, lang) => juntar(ls.map((l) => l[lang]), CONJ[lang]);
  const out = {};
  for (const lang of ['pt', 'es', 'en']) {
    if (aluga.length && consome.length) out[lang] = encaixe(ABRE.misto[lang], { a: lista(aluga, lang), b: lista(consome, lang) });
    else out[lang] = encaixe((aluga.length ? ABRE.aluga : ABRE[MONTADORES[cat]?.abre || 've'])[lang], { x: lista(linhas, lang) });
  }
  return out;
}
