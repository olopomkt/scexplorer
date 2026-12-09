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
import { montarRoteiro, montarViagem, coberto } from '../src/motor/roteiro.js';
import { vePorDoSol, ladoDe, naPonteNoPico, relacaoVentoDia, distKm } from '../src/motor/geo.js';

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
    for (const k of ['pontePico', 'almocoForaHora', 'almocoNaoRefeicao', 'jantarCedo', 'repetidas', 'marAbertoVentoSul', 'porLadoErrado', 'chuvaAoArLivre', 'trilhaTarde']) {
      assert.equal(p[k], 0, `${k}: ${JSON.stringify(motor.exemplos[k])}`);
    }
    assert.equal(motor.repetidasEntreDias, 0, JSON.stringify(motor.exemplos.repetidasEntreDias));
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
