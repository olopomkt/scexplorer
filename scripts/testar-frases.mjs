// Testes da aba "Hablar": concordância do montador (pt/es/en), combos prontos e o filtro de temas.
// Uso: node --test scripts/testar-frases.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMAS, GRUPOS_TEMA, TEMA_PADRAO, temaValido, conteudoDoTema, FRASES_SIT, ITENS, EXTRAS, MONTADORES, COMBOS,
  PESOS, DUZIAS, medida, rotQtd, extraServe, extrasDoItem, itensDe, linhaPedido, montarFrase,
} from '../src/conteudo/frases.js';
import { D } from '../src/conteudo/textos.js';

const L = (item, n = 1, extras = []) => linhaPedido({ item, n, extras });

test('numeral concorda em gênero: um/uma, dois/duas (pt) e un/una (es)', () => {
  assert.equal(L('cerveja', 1).pt, 'uma cerveja');
  assert.equal(L('cerveja', 2).pt, 'duas cervejas');
  assert.equal(L('chope', 1).pt, 'um chope');
  assert.equal(L('chope', 2).pt, 'dois chopes');
  assert.equal(L('chope', 1).es, 'una cerveza tirada'); // chope é masculino em pt e feminino em es
  assert.equal(L('guardasol', 2).pt, 'dois guarda-sóis');
  assert.equal(L('guardasol', 2).es, 'dos sombrillas');
  assert.equal(L('casquinha', 1).es, 'un cucurucho'); // feminino em pt, masculino em es
  assert.equal(L('cerveja', 10).pt, 'dez cervejas');
  assert.equal(L('cerveja', 1).en, 'one beer');
  assert.equal(L('cerveja', 3).en, 'three beers');
});

test('plural irregular e "un agua" no espanhol', () => {
  assert.equal(L('paofrances', 2).pt, 'dois pães franceses');
  assert.equal(L('paofrances', 2).es, 'dos panes franceses');
  assert.equal(L('pastel', 3).pt, 'três pastéis');
  assert.equal(L('hamburguer', 2).pt, 'dois hambúrgueres');
  assert.equal(L('agua', 1).es, 'un agua sin gas');
  assert.equal(L('agua', 2).es, 'dos aguas sin gas');
  assert.equal(L('coco', 1).es, 'un agua de coco');
});

test('adjetivo concorda em gênero e número (pt e es); em inglês vem antes do nome', () => {
  assert.equal(L('cerveja', 1, ['gelado']).pt, 'uma cerveja bem gelada');
  assert.equal(L('cerveja', 2, ['gelado']).pt, 'duas cervejas bem geladas');
  assert.equal(L('refri', 1, ['gelado']).pt, 'um refrigerante bem gelado');
  assert.equal(L('refri', 2, ['gelado']).pt, 'dois refrigerantes bem gelados');
  assert.equal(L('refri', 1, ['gelado']).es, 'una gaseosa bien fría'); // gênero do espanhol, não do português
  assert.equal(L('chope', 4, ['gelado']).es, 'cuatro cervezas tiradas bien frías');
  assert.equal(L('cerveja', 2, ['gelado']).en, 'two ice-cold beers');
  assert.equal(L('picanha', 1, ['bempassado']).pt, 'uma picanha bem passada');
  assert.equal(L('hamburguer', 2, ['bempassado']).pt, 'dois hambúrgueres bem passados');
  assert.equal(L('hamburguer', 2, ['bempassado']).es, 'dos hamburguesas bien cocidas');
  assert.equal(L('picanha', 1, ['malpassado']).es, 'una picaña jugosa');
  assert.equal(L('protetor', 2, ['infantil']).pt, 'dois protetores solares infantis');
});

test('peso e dúzia: "meio quilo de", "uma dúzia de" e adjetivo no número do substantivo', () => {
  assert.equal(L('camaraokg', 4, ['limpo']).pt, 'meio quilo de camarão limpo');
  assert.equal(L('camaraokg', 4, ['limpo']).es, 'medio kilo de camarones pelados'); // "camarones" é plural em es
  assert.equal(L('camaraokg', 4, ['limpo']).en, 'half a kilo of peeled shrimp');
  assert.equal(L('presunto', 2, ['fatiado']).pt, 'duzentos gramas de presunto fatiado');
  assert.equal(L('picanhakg', 5).pt, 'um quilo de picanha');
  assert.equal(L('picanhakg', 6).es, 'un kilo y medio de picaña');
  assert.equal(L('ovos', 1).pt, 'meia dúzia de ovos');
  assert.equal(L('ovos', 3).pt, 'duas dúzias de ovos');
  assert.equal(L('ovos', 2).en, 'a dozen eggs');
  assert.equal(L('ostras', 2, ['gratinadas']).pt, 'uma dúzia de ostras gratinadas');
  assert.equal(L('ostras', 2, ['gratinadas']).en, 'a dozen oysters au gratin');
  assert.equal(L('ostras', 99).pt, 'três dúzias de ostras'); // passo além do máximo é limitado
  assert.equal(rotQtd(ITENS.find((x) => x.id === 'presunto'), 4), '500 g');
  assert.equal(rotQtd(ITENS.find((x) => x.id === 'ovos'), 1, 'es'), 'media docena');
  assert.equal(medida(ITENS.find((x) => x.id === 'ovos')).max, DUZIAS.length);
  assert.equal(medida(ITENS.find((x) => x.id === 'presunto')).max, PESOS.length);
});

test('detalhes: lista com "com", um por grupo e só os que servem para o item', () => {
  assert.equal(L('acai', 1, ['ml500', 'granola', 'banana', 'leiteempo']).pt, 'um açaí de 500 ml com granola, banana e leite em pó');
  assert.equal(L('acai', 1, ['ml500', 'granola', 'banana', 'leiteempo']).es, 'un açaí de 500 ml con granola, banana y leche en polvo');
  assert.equal(L('acai', 1, ['ml500', 'granola']).en, 'one 500 ml açaí bowl with granola');
  assert.equal(L('acai', 1, ['ml300', 'ml700']).pt, 'um açaí de 700 ml'); // grupo "tam": fica o último
  assert.equal(L('cerveja', 1, ['granola']).pt, 'uma cerveja'); // detalhe que não serve é ignorado
  assert.equal(L('protetor', 1, ['fator50', 'infantil']).pt, 'um protetor solar infantil fator 50');
  assert.equal(L('protetor', 1, ['fator50', 'infantil']).en, 'one kids’ SPF 50 sunscreen');
  assert.equal(L('caipirinha', 2, ['morango', 'vodca']).pt, 'duas caipirinhas de morango com vodca');
  assert.equal(L('caipirinha', 2, ['morango', 'vodca']).es, 'dos caipiriñas de frutilla con vodka');
  assert.ok(extrasDoItem(ITENS.find((x) => x.id === 'cadeira')).length === 0);
  for (const e of EXTRAS) assert.ok(ITENS.some((i) => extraServe(e, i)), `detalhe sem item: ${e.id}`);
});

test('abertura da frase por montador e aluguel na praia', () => {
  const ped = [{ item: 'cerveja', n: 2, extras: ['gelado'] }];
  assert.equal(montarFrase(ped, 'praia').pt, 'Oi! Me vê duas cervejas bem geladas, por favor.');
  assert.equal(montarFrase(ped, 'praia').es, '¡Hola! ¿Me das dos cervezas bien frías, por favor?');
  assert.equal(montarFrase(ped, 'restaurante').pt, 'Com licença! Eu vou querer duas cervejas bem geladas, por favor.');
  assert.equal(montarFrase([{ item: 'protetor', n: 1, extras: ['fator50'] }], 'farmacia').pt, 'Oi! Eu queria um protetor solar fator 50, por favor.');
  assert.equal(montarFrase([{ item: 'cadeira', n: 2 }, { item: 'guardasol', n: 1 }], 'praia').pt, 'Oi! Quero alugar duas cadeiras e um guarda-sol, por favor.');
  const misto = montarFrase([{ item: 'cadeira', n: 2 }, { item: 'coco', n: 1 }], 'praia');
  assert.equal(misto.pt, 'Oi! Quero alugar duas cadeiras. E me vê uma água de coco, por favor.');
  assert.equal(misto.es, '¡Hola! Quiero alquilar dos sillas. ¿Y me das un agua de coco, por favor?');
  assert.equal(montarFrase([], 'bar'), null);
  assert.equal(montarFrase([{ item: 'inexistente', n: 1 }], 'bar'), null);
});

test('combos: todos montam a frase nos 3 idiomas, com itens do próprio montador', () => {
  assert.ok(COMBOS.length >= 20);
  const ids = new Set();
  for (const c of COMBOS) {
    assert.ok(!ids.has(c.id), `combo repetido: ${c.id}`); ids.add(c.id);
    assert.ok(MONTADORES[c.cat], `combo sem montador: ${c.id}`);
    assert.ok(c.nome.es && c.nome.pt && c.nome.en, `combo sem nome: ${c.id}`);
    for (const p of c.pedido) {
      const it = ITENS.find((x) => x.id === p.item);
      assert.ok(it, `${c.id}: item ${p.item} não existe`);
      assert.ok(it.cats.includes(c.cat), `${c.id}: ${p.item} não aparece no montador ${c.cat}`);
      assert.ok(p.n >= 1 && p.n <= medida(it).max, `${c.id}: quantidade fora da medida`);
      for (const x of p.extras) assert.ok(extrasDoItem(it).some((e) => e.id === x), `${c.id}: detalhe ${x} não serve para ${p.item}`);
    }
    const f = montarFrase(c.pedido, c.cat);
    for (const l of ['pt', 'es', 'en']) assert.ok(f?.[l] && !/undefined|null|\{/.test(f[l]), `${c.id} (${l}): ${f?.[l]}`);
  }
  assert.equal(montarFrase(COMBOS.find((c) => c.id === 'kitfamilia').pedido, 'praia').pt, 'Oi! Quero alugar quatro cadeiras e dois guarda-sóis, por favor.');
  assert.equal(montarFrase(COMBOS.find((c) => c.id === 'churrasco').pedido, 'mercado').pt,
    'Oi! Me vê um quilo de picanha, meio quilo de linguiça, um saco de carvão e dois sacos de gelo, por favor.');
});

test('filtro de temas: cada tema traz só as suas frases, montador, itens e combos', () => {
  assert.equal(temaValido('bar'), 'bar');
  assert.equal(temaValido('nada'), TEMA_PADRAO);
  assert.equal(temaValido(null), TEMA_PADRAO);
  const temIds = new Set(TEMAS.map((x) => x.id));
  assert.equal(temIds.size, TEMAS.length, 'tema repetido');
  for (const x of TEMAS) assert.ok(GRUPOS_TEMA.some(([g]) => g === x.grupo), `tema sem grupo: ${x.id}`);
  for (const fr of FRASES_SIT) assert.ok(temIds.has(fr.sit), `frase com tema que não existe: ${fr.sit}`);
  for (const x of TEMAS) {
    const c = conteudoDoTema(x.id);
    assert.equal(c.tema.id, x.id);
    assert.ok(c.frases.length >= 6, `poucas frases em ${x.id}`);
    assert.ok(c.frases.every((fr) => fr.sit === x.id));
    assert.equal(!!c.montador, x.grupo === 'pedir', `${x.id}: montador só nos temas de pedir`);
    assert.ok(c.itens.every((it) => it.cats.includes(x.id)));
    assert.ok(c.combos.every((cb) => cb.cat === x.id));
    if (c.montador) { assert.ok(c.itens.length >= 5); assert.ok(c.combos.length >= 3); }
  }
  assert.deepEqual(conteudoDoTema('nada').tema.id, TEMA_PADRAO);
  for (const cat of Object.keys(MONTADORES)) assert.ok(TEMAS.some((x) => x.id === cat), `montador sem tema: ${cat}`);
  assert.ok(itensDe('mercado').some((x) => x.med === 'peso'));
});

test('frases: completas nos 3 idiomas e sem repetição dentro do tema', () => {
  assert.ok(FRASES_SIT.length >= 250);
  const vistos = new Set();
  for (const fr of FRASES_SIT) {
    assert.ok(fr.pt && fr.es && fr.en, `frase incompleta: ${fr.pt}`);
    const k = `${fr.sit}|${fr.pt}`;
    assert.ok(!vistos.has(k), `repetida: ${k}`); vistos.add(k);
  }
});

test('dicionário: rótulos de temas, grupos e subtítulos têm pt e en', () => {
  const chaves = [...TEMAS.map((x) => x.rot), ...GRUPOS_TEMA.map(([, r]) => r), ...Object.values(MONTADORES).map((m) => m.sub)];
  for (const k of chaves) {
    assert.ok(Array.isArray(D[k]) && D[k][0] && D[k][1], `sem tradução: ${k}`);
  }
});
