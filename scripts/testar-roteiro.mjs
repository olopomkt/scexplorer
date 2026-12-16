// Testes do motor de roteiro (pesquisa de 12/2026), sem rede e sem DOM.
// 1) a grade do diagnóstico (scripts/diagnostico-roteiros.mjs --rapido) não pode ter as sequências ruins da Fase 1;
// 2) regras pontuais: chuva por janela de horas, vento, vários dias sem repetir, jantar no lugar do pôr do sol.
// Antes × depois (grade completa): docs/PESQUISA-LUGARES-2026-12.md §Diagnóstico.
// Uso: node --test scripts/testar-roteiro.mjs
import './_shim-navegador.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { montarRoteiro, montarViagem, coberto, cobertosPerto, ordenarPorCaminho, minutosDeViagem } from '../src/motor/roteiro.js';
import { vePorDoSol, ladoDe, naPonteNoPico, relacaoVentoDia, distKm, distRota } from '../src/motor/geo.js';
import { lerHorario, abertoAs, faixasNoDia } from '../src/motor/horario.js';
import { CATALOGO } from '../src/conteudo/catalogo.js';

const DATA = '2027-01-16'; // sábado
const SOL = { data: DATA, prob: 10, mm: 0, uv: 11, max: 30, por: '19:12' };
const horas = (fn) => ({ clima: { horas: Array.from({ length: 24 }, (_, h) => ({ t: `${DATA}T${String(h).padStart(2, '0')}:00:00-03:00`, ...fn(h) })) } });
const min = (s) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
const lugares = (r) => r.paradas.filter((p) => p.lugar);

test('grade do diagnóstico: sem ponte no pico, refeição fora de hora, pôr do sol errado, chuva ao ar livre nem repetição', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sce-rot-'));
  try {
    execFileSync(process.execPath, ['scripts/diagnostico-roteiros.mjs', '--rapido', '--json', join(dir, 'd.json')], { stdio: 'pipe' });
    const { motor } = JSON.parse(readFileSync(join(dir, 'd.json'), 'utf8'));
    const p = motor.problemas;
    for (const k of ['pontePico', 'almocoForaHora', 'almocoNaoRefeicao', 'jantarCedo', 'repetidas', 'marAbertoVentoSul', 'porLadoErrado', 'chuvaAoArLivre', 'trilhaTarde', 'fechado']) {
      assert.equal(p[k], 0, `${k}: ${JSON.stringify(motor.exemplos[k])}`);
    }
    assert.equal(motor.repetidasEntreDias, 0, JSON.stringify(motor.exemplos.repetidasEntreDias));
    // "Hoy" aberto 7 dias seguidos com o mesmo tempo (a tela passa os lugares dos últimos dias): antes, 99% igual
    assert.ok(motor.repeticaoDiaADia <= 15, `repetição dia a dia ${motor.repeticaoDiaADia}%`);
    // ida e volta e perna > 30 km: residuais (antes: 194 e 490 em 3.840 dias), no máximo 1% dos dias
    assert.ok(p.idaVolta <= motor.roteiros * 0.01, `idaVolta ${p.idaVolta}: ${JSON.stringify(motor.exemplos.idaVolta)}`);
    assert.ok(p.pernaLonga <= motor.roteiros * 0.01, `pernaLonga ${p.pernaLonga}`);
    assert.ok(motor.kmMedioPorDia < 16, `km/dia ${motor.kmMedioPorDia}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('horário rioplatense: almoço 13h30 e jantar 20h30; com crianças pequenas 13h e 20h', () => {
  const r = montarRoteiro({ dia: SOL, por: SOL.por });
  assert.equal(r.paradas.find((p) => p.momento === 'almoco').hora, '13:30');
  const jantar = r.paradas.find((p) => p.momento === 'noite' || p.momento === 'porjanta');
  assert.ok(jantar);
  const k = montarRoteiro({ dia: SOL, por: SOL.por, perfil: 'familia', pequenos: true });
  assert.equal(k.paradas.find((p) => p.momento === 'almoco').hora, '13:00');
  const n = k.paradas.find((p) => p.momento === 'noite');
  if (n) assert.equal(n.hora, '20:00');
});

test('pôr do sol: sempre num lugar que vê o sol cair sobre a água, 40 min antes', () => {
  for (const base of [null, 'norte', 'leste', 'sul', 'centro', 'continente']) {
    const r = montarRoteiro({ dia: SOL, por: SOL.por, base });
    const p = r.paradas.find((x) => x.momento === 'por' || x.momento === 'porjanta');
    if (!p?.lugar) continue;
    assert.ok(vePorDoSol(p.lugar), `${base}: ${p.lugar.nome}`);
    assert.equal(p.hora, '18:32');
  }
});

test('chuva por janela: manhã seca deixa praia de manhã e cobre a tarde', () => {
  const estado = horas((h) => ({ prob: h >= 13 ? 90 : 5, mm: h >= 13 ? 4 : 0, vento: 8, grau: 90 }));
  const r = montarRoteiro({ dia: { ...SOL, prob: 80, mm: 12 }, por: SOL.por, estado });
  const manha = r.paradas.find((p) => p.momento === 'manha');
  assert.equal(manha.chuva, false);
  for (const p of lugares(r).filter((x) => x.chuva)) assert.ok(coberto(p.lugar), `${p.momento}: ${p.lugar.nome}`);
  assert.ok(!r.paradas.some((p) => p.momento === 'por'), 'com chuva à tarde o pôr do sol vira fim de tarde coberto');
});

test('chuva forçada (Día de lluvia): todas as paradas cobertas e perto umas das outras', () => {
  for (const zona of ['centro', 'norte', 'continente']) {
    const r = montarRoteiro({ dia: SOL, chuvaForcada: true, zona, base: zona });
    const ls = lugares(r);
    assert.ok(ls.length >= 3, zona);
    for (const p of ls) assert.ok(coberto(p.lugar), `${zona}: ${p.lugar.nome}`);
  }
});

test('vento sul forte: nenhuma praia com o vento de frente; alerta quando não há opção', () => {
  const estado = horas(() => ({ prob: 5, mm: 0, vento: 35, grau: 190 }));
  for (const base of [null, 'leste', 'sul']) {
    const r = montarRoteiro({ dia: SOL, por: SOL.por, base, estado });
    for (const p of lugares(r).filter((x) => x.lugar.tipo === 'praia')) {
      if (relacaoVentoDia(r.vento, p.lugar) === 'frente') assert.ok(p.alertas.includes('vento'), p.lugar.nome);
      assert.notEqual(relacaoVentoDia(r.vento, p.lugar) === 'frente' && p.lugar.mar === 'aberto', true, `${base}: ${p.lugar.nome}`);
    }
  }
});

test('ponte: quem se hospeda no continente não cruza para a Ilha no pico sem alerta', () => {
  for (const base of ['continente', 'palhoca', 'gcr']) {
    const r = montarRoteiro({ dia: SOL, por: SOL.por, base });
    let ant = null;
    for (const p of lugares(r)) {
      if (ant && ladoDe(ant) !== ladoDe(p.lugar)) assert.ok(!naPonteNoPico(min(p.hora)), `${base}: ${p.hora} ${ant.nome} → ${p.lugar.nome}`);
      ant = p.lugar;
    }
  }
});

test('chance média de chuva: parada ao ar livre ganha plano B coberto', () => {
  const r = montarRoteiro({ dia: { ...SOL, prob: 40 }, por: SOL.por, base: 'centro' });
  assert.equal(r.talvezChuva, true);
  const ar = lugares(r).filter((p) => !coberto(p.lugar));
  assert.ok(ar.some((p) => p.planoB), 'nenhum plano B');
  for (const p of ar.filter((x) => x.planoB)) assert.ok(coberto(p.planoB));
});

test('vários dias: sem repetir lugar nem ponto, e o dia de chuva vai para a zona com mais lugares cobertos', () => {
  const dias = [SOL, { ...SOL, data: '2027-01-17', prob: 90, mm: 20 }, { ...SOL, data: '2027-01-18' }, { ...SOL, data: '2027-01-19' }, { ...SOL, data: '2027-01-20' }];
  for (const variante of [0, 1, 2]) {
    const v = montarViagem({ nDias: 5, dias, estilo: 'clasico', carro: true, variante });
    const todos = v.flatMap((r) => lugares(r).map((p) => p.lugar));
    assert.equal(new Set(todos.map((l) => l.id)).size, todos.length, `opção ${variante}: id repetido`);
    for (let i = 0; i < todos.length; i++) for (let j = i + 1; j < todos.length; j++) {
      const a = todos[i], b = todos[j];
      if (distKm(a, b) < 0.2) assert.ok(a.papel !== b.papel && (a.papel === 'praia' || b.papel === 'praia'), `${a.nome} × ${b.nome}`);
    }
    assert.equal(new Set(v.map((r) => r.zona)).size, 5, 'cinco zonas diferentes');
    assert.ok(v[1].chuva);
  }
});

test('mesmos dados → mesmo roteiro (sem sorteio)', () => {
  const a = montarRoteiro({ dia: SOL, por: SOL.por, variante: 7, base: 'norte' });
  const b = montarRoteiro({ dia: SOL, por: SOL.por, variante: 7, base: 'norte' });
  assert.deepEqual(a.paradas.map((p) => p.lugar?.id), b.paradas.map((p) => p.lugar?.id));
});

// ---------- revisão de 16/12/2026: horário, relógio, variedade, trânsito ao vivo, vento da zona, INMET, "por qué" ----------
const SEG = '2027-01-11'; // segunda
const lido = (h) => `${DATA}T${String(h).padStart(2, '0')}:00:00-03:00`;
const calmo = () => horas(() => ({ prob: 5, mm: 0, vento: 8, grau: 90 })).clima.horas;

test('horário: lê os formatos do catálogo (dias, faixas, fecha às terças, 1º domingo, datas fechadas)', () => {
  const a = lerHorario('Ter–sex 10h–18h; sáb 10h–15h; fecha feriados. Entrada gratuita');
  assert.deepEqual([a.dias[1], a.dias[0], a.dias[2], a.dias[6]], [[], [], [[600, 1080]], [[600, 900]]]);
  const b = lerHorario('Dez–fev: seg–sex 10h–20h; fins de semana e feriados 10h–16h; fecha às terças. Ingresso R$ 12');
  assert.deepEqual([b.dias[2], b.dias[1], b.dias[0]], [[], [[600, 1200]], [[600, 960]]]);
  const c = lerHorario('seg a sex, 8h–18h; fechado sáb e dom (fonte de terceiros)');
  assert.deepEqual([c.dias[6], c.dias[0], c.dias[3]], [[], [], [[480, 1080]]]);
  assert.deepEqual(lerHorario('Ter–sáb 18h–0h; dom 16h–23h').dias[2], [[1080, 1440]]);
  assert.deepEqual(lerHorario('Seg–sex 11h–15h, 18h30–23h; dom 11h–16h').dias[4], [[660, 900], [1110, 1380]]);
  assert.equal(lerHorario('Conforme a agenda (dez/2026: espetáculos entre 16h e 20h)'), null);
  assert.deepEqual(lerHorario('Ter–sex 11h–19h; sáb 10h–18h; feriados 10h–14h; um domingo por mês (a confirmar)').dias[0], []);
  const feira = { horario: { texto: '1º domingo do mês, 11h–22h (outra fonte cita 2º domingo)' } };
  assert.equal(abertoAs(feira, '2027-01-03', 12 * 60).aberto, true);
  assert.equal(abertoAs(feira, '2027-01-10', 12 * 60).aberto, false);
  assert.deepEqual(faixasNoDia({ horario: { texto: 'Seg–sáb 10h–22h; fecha 25/12 e 01/01' } }, '2026-12-25'), []);
  assert.equal(abertoAs({ horario: { texto: 'Seg–sáb 10h–22h' } }, SEG, 21 * 60 + 30).aberto, false, 'a 30 min de fechar não vale');
  assert.equal(abertoAs({}, SEG, 600), null);
});

test('horário: na segunda de chuva nenhuma parada em lugar fechado; a lista coberta tira o museu fechado', () => {
  for (const zona of ['centro', 'continente', 'norte']) for (const perfil of [null, 'familia', 'casal']) {
    const r = montarRoteiro({ dia: { ...SOL, data: SEG }, chuvaForcada: true, zona, base: zona, perfil });
    for (const p of lugares(r)) assert.notEqual(abertoAs(p.lugar, SEG, min(p.hora), 45)?.aberto, false, `${zona}: ${p.hora} ${p.lugar.nome} (${p.lugar.horario?.texto})`);
  }
  const fechadoSeg = CATALOGO.find((l) => l.horario && faixasNoDia(l, SEG)?.length === 0 && coberto({ ...l, momentos: [], tags: [], perfis: [], chuva: !!l.chuva }));
  assert.ok(fechadoSeg, 'o catálogo tem um lugar coberto que fecha na segunda');
  assert.ok(!cobertosPerto({ zona: 'centro', limite: 999, data: SEG }).some(({ l }) => l.id === fechadoSeg.id), fechadoSeg.nome);
  assert.ok(cobertosPerto({ zona: 'centro', limite: 999 }).some(({ l }) => l.id === fechadoSeg.id), 'sem data, segue na lista');
});

test('hoje com relógio: às 15h10 o roteiro começa depois de agora; às 22h o dia acabou; outro dia ignora o relógio', () => {
  const r = montarRoteiro({ dia: SOL, por: SOL.por, base: 'centro', agora: { data: DATA, min: 15 * 60 + 10 } });
  assert.ok(lugares(r).length >= 2);
  for (const p of r.paradas) assert.ok(min(p.hora) >= 15 * 60 + 10, `${p.momento} ${p.hora}`);
  assert.equal(r.desde, 15 * 60 + 30);
  const fim = montarRoteiro({ dia: SOL, por: SOL.por, base: 'centro', agora: { data: DATA, min: 22 * 60 } });
  assert.equal(fim.acabou, true);
  assert.equal(fim.paradas.length, 0);
  const outro = montarRoteiro({ dia: SOL, por: SOL.por, base: 'centro', agora: { data: '2027-01-15', min: 15 * 60 } });
  assert.deepEqual(outro.paradas.map((p) => p.hora), montarRoteiro({ dia: SOL, por: SOL.por, base: 'centro' }).paradas.map((p) => p.hora));
});

test('variedade: cada data tem o seu roteiro, e os lugares dos últimos dias dão lugar a outros', () => {
  let difDatas = 0, rep = 0, tot = 0;
  for (const base of ['norte', 'leste', 'sul', 'centro']) {
    const a = montarRoteiro({ dia: SOL, por: SOL.por, base });
    const ida = lugares(a).map((p) => p.lugar.id);
    const b = montarRoteiro({ dia: { ...SOL, data: '2027-01-17' }, por: SOL.por, base });
    if (lugares(b).some((p) => !ida.includes(p.lugar.id))) difDatas++;
    const c = montarRoteiro({ dia: { ...SOL, data: '2027-01-17' }, por: SOL.por, base, recentes: ida });
    rep += lugares(c).filter((p) => ida.includes(p.lugar.id)).length; tot += lugares(c).length;
  }
  assert.ok(difDatas >= 2, `só ${difDatas} de 4 bases mudam de um dia para o outro`);
  assert.ok(rep <= tot * 0.15, `repetiu ${rep} de ${tot}`);
});

// pontas do lado da praia de alguns acessos medidos (mesmas do motor; o teste procura o que serve à 1ª parada)
const ACESSO_PRAIA = { 'fl-pantano': [-27.7799, -48.5075], 'fl-barra': [-27.57534, -48.42593], 'fl-avcampeche': [-27.68692, -48.48313], 'fl-jurere': [-27.4398, -48.4865],
  'fl-riovermelho': [-27.4395, -48.4023], 'fl-santinho': [-27.44398, -48.3775], 'fl-rendeiras': [-27.6246, -48.4487], 'fl-canasvieiras': [-27.3965, -48.4269] };
test('trânsito ao vivo: acesso de praia parado agora troca a 1ª parada ou avisa; dado velho não conta', () => {
  const agora = { data: DATA, min: 9 * 60 };
  let testados = 0;
  for (const base of ['sul', 'leste', 'norte', 'centro']) {
    const r0 = montarRoteiro({ dia: SOL, por: SOL.por, base, agora, estado: { clima: { horas: calmo() } } });
    const p0 = lugares(r0)[0];
    const id = Object.keys(ACESSO_PRAIA).find((k) => { const [la, lo] = ACESSO_PRAIA[k]; return distKm({ lat: la, lon: lo }, p0.lugar) <= 2.5; });
    if (!id) continue;
    testados++;
    const via = (h) => ({ clima: { horas: calmo() }, corredores: { vias: [{ id, via: 'Acceso X', estado: 'parado', atraso_min: 25, sentido: 'ida', lido_em: lido(h) }] } });
    const r1 = montarRoteiro({ dia: SOL, por: SOL.por, base, agora, estado: via(9) });
    const p1 = lugares(r1)[0];
    assert.ok(p1.lugar.id !== p0.lugar.id || (p1.alertas.includes('transito') && p1.transito.atraso === 25), `${base}: seguiu em ${p0.lugar.nome} sem aviso`);
    const velho = montarRoteiro({ dia: SOL, por: SOL.por, base, agora, estado: via(5) }); // lido 4 h antes
    assert.equal(lugares(velho)[0].lugar.id, p0.lugar.id, `${base}: dado velho mudou o roteiro`);
  }
  assert.ok(testados >= 1, 'nenhuma 1ª parada perto de um acesso medido: o teste não testou nada');
});

test('vento da zona agora: leste com vento leste forte tira a praia de frente para ele nas próximas horas', () => {
  const agora = { data: DATA, min: 9 * 60 };
  const zonas = { lido_em: lido(9), leste: { vento_kmh: 32, vento_grau: 90 }, norte: { vento_kmh: 32, vento_grau: 90 }, sul: { vento_kmh: 32, vento_grau: 90 } };
  const V = { grau: 90, kmh: 32 };
  let antes = 0;
  for (const base of ['leste', 'norte', 'sul']) {
    const r0 = montarRoteiro({ dia: SOL, por: SOL.por, base, agora, estado: { clima: { horas: calmo() } } });
    antes += lugares(r0).filter((p) => min(p.hora) <= 11 * 60 && p.lugar.tipo === 'praia' && relacaoVentoDia(V, p.lugar) === 'frente').length;
    const r = montarRoteiro({ dia: SOL, por: SOL.por, base, agora, estado: { clima: { horas: calmo() }, zonas } });
    for (const p of lugares(r).filter((x) => min(x.hora) <= 11 * 60 && x.lugar.tipo === 'praia')) {
      assert.ok(relacaoVentoDia(V, p.lugar) !== 'frente' || p.alertas.includes('vento'), `${base}: ${p.lugar.nome}`);
      assert.notEqual(relacaoVentoDia(V, p.lugar) === 'frente' && p.lugar.mar === 'aberto', true, `${base}: ${p.lugar.nome} (mar aberto de frente)`);
    }
  }
  assert.ok(antes >= 1, 'sem o vento da zona, alguma praia da manhã estaria de frente para ele (senão o teste não prova nada)');
});

test('alerta laranja do INMET (tempestade): sem trilha, cachoeira, barco nem travessia, e com plano B', () => {
  const aviso = { avisos_inmet: [{ id: 1, nivel: 'laranja', evento: 'Tempestade', inicio: `${DATA}T00:00:00-03:00`, fim: `${DATA}T23:59:00-03:00` }] };
  const perigoso = (l) => ['trilha', 'cachoeira', 'barco', 'ilha'].includes(l.cat) || ['trilha', 'barco', 'rio'].includes(l.acesso);
  let semAviso = 0;
  for (const base of [null, 'norte', 'leste', 'sul', 'gcr', 'palhoca']) {
    semAviso += lugares(montarRoteiro({ dia: SOL, por: SOL.por, base, estilo: 'aventura', perfil: 'amigos' })).filter((p) => perigoso(p.lugar)).length;
    const r = montarRoteiro({ dia: SOL, por: SOL.por, base, estilo: 'aventura', perfil: 'amigos', estado: aviso });
    assert.ok(r.inmet?.chuva && r.talvezChuva, `${base}: sem marca do aviso`);
    for (const p of lugares(r)) assert.ok(!perigoso(p.lugar), `${base}: ${p.lugar.nome} (${p.lugar.cat})`);
  }
  assert.ok(semAviso >= 1, 'sem aviso, o estilo aventura tem trilha/barco (senão o teste não prova nada)');
  const amarelo = montarRoteiro({ dia: SOL, por: SOL.por, estado: { avisos_inmet: [{ ...aviso.avisos_inmet[0], nivel: 'amarelo' }] } });
  assert.equal(amarelo.inmet, null, 'amarelo (perigo potencial) não muda o roteiro');
});

test('por qué: quase toda parada diz o motivo; o pôr do sol diz a hora de sair; praia abrigada do vento sul diz isso', () => {
  let com = 0, tot = 0, saida = 0, abrigo = 0;
  const sul = horas(() => ({ prob: 5, mm: 0, vento: 35, grau: 190 }));
  for (const base of [null, 'norte', 'leste', 'sul', 'centro', 'continente', 'palhoca', 'gcr']) for (const perfil of [null, 'familia', 'casal']) {
    const r = montarRoteiro({ dia: SOL, por: SOL.por, base, perfil });
    for (const p of lugares(r)) {
      tot++; if (p.motivo?.k) com++;
      if (p.motivo?.k === 'por-saida') { saida++; assert.ok(min(p.motivo.h) < min(p.hora), `${p.motivo.h} < ${p.hora}`); }
    }
    abrigo += lugares(montarRoteiro({ dia: SOL, por: SOL.por, base, perfil, estado: sul })).filter((p) => p.motivo?.k === 'vento' && relacaoVentoDia({ grau: 190, kmh: 35 }, p.lugar) === 'abrigada').length;
  }
  assert.ok(com >= tot * 0.8, `só ${com} de ${tot} paradas com motivo`);
  assert.ok(saida >= 1, 'nenhum pôr do sol com hora de sair');
  assert.ok(abrigo >= 1, 'nenhuma praia abrigada explicada com o vento sul');
});

test('Mi día: ordenar pelo caminho encurta o trajeto, café primeiro e bar por último', () => {
  const cafe = CATALOGO.find((l) => l.cat === 'cafe' && Number.isFinite(l.lat));
  const bar = CATALOGO.find((l) => l.cat === 'bar' && Number.isFinite(l.lat));
  const praia = (r) => CATALOGO.filter((l) => l.tipo === 'praia' && l.regiao === r).slice(0, 2);
  const [n1, n2] = praia('norte'), [s1, s2] = praia('sul');
  const baguncado = [bar, n1, s1, n2, cafe, s2];
  const comp = (l) => l.reduce((s, x, i) => s + (i ? distRota(l[i - 1], x) : 0), 0);
  const o = ordenarPorCaminho(baguncado);
  assert.deepEqual(new Set(o.map((x) => x.id)), new Set(baguncado.map((x) => x.id)));
  assert.equal(o[0].id, cafe.id);
  assert.equal(o.at(-1).id, bar.id);
  assert.ok(comp(o) < comp(baguncado), `${comp(o)} >= ${comp(baguncado)}`);
  // as praias do mesmo lado ficam juntas (norte, norte, sul, sul ou o contrário)
  const regioes = o.filter((x) => x.tipo === 'praia').map((x) => x.regiao).join(',');
  assert.ok(['norte,norte,sul,sul', 'sul,sul,norte,norte'].includes(regioes), regioes);
});

test('tempo de viagem: cruzar a ponte no pico custa mais que fora dele', () => {
  const ilha = { lat: -27.595, lon: -48.548 }, cont = { lat: -27.60, lon: -48.63 };
  assert.equal(minutosDeViagem(ilha, cont, { min: 18 * 60 }) - minutosDeViagem(ilha, cont, { min: 12 * 60 }), 15);
  assert.ok(minutosDeViagem(ilha, cont, { carro: false }) > minutosDeViagem(ilha, cont));
});

test('sem hospedagem nem zona, o roteiro de carro fica na Ilha; com hospedagem em GCR, GCR vale (QA 16/12/2026)', () => {
  const dia = { data: '2026-12-19', max: 29, prob: 10, mm: 0, uv: 9, por: '19:40' };
  const FORA = ['gcr', 'palhoca', 'continente'];
  for (const estilo of ['clasico', 'tranquilo']) for (const perfil of [null, 'casal']) for (const variante of [0, 7, 14]) {
    const r = montarRoteiro({ dia, estilo, perfil, carro: true, variante });
    const fora = r.paradas.filter((p) => p.lugar && FORA.includes(p.lugar.regiao)).map((p) => p.lugar.id);
    assert.deepEqual(fora, [], `${estilo}/${perfil}/${variante}`);
  }
  const gcr = montarRoteiro({ dia, estilo: 'clasico', carro: true, base: 'gcr' });
  assert.ok(gcr.paradas.some((p) => p.lugar?.regiao === 'gcr'), 'hospedado em GCR, o dia pode ficar em GCR');
});
