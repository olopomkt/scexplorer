// O tempo agora por zona: medição × modelos. Uso: node --test scripts/testar-tempo.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { decidirTempo, lerMetar, lerPluviometros, misturarProb } from '../api/_lib/tempo.mjs';
import { climaDoCentro } from '../api/_lib/coletor.mjs';
import { climaNaZona, zonasComChuva } from '../src/motor/clima-zona.js';
import { avisosDaRodada } from '../api/_lib/push.mjs';

const agora = Date.UTC(2026, 11, 26, 22, 4);
const P = { sul: [-27.73, -48.5], gcr: [-27.32, -48.56], bombinhas: [-27.16, -48.49], norte: [-27.45, -48.45], portobelo: [-27.16, -48.57] };
const cem = (id, v, h) => ({ idestacao: id, ultimovalor: v, datahoraUltimovalor: `26/12/26 ${h}` });
const chuvaWA = { code: 1240, mm: 1.05, nuvens: 100 }, solWA = { code: 1000, mm: 0, nuvens: 5 };
const chuvaOW = { id: 501, mm1h: 2, nuvens: 90 }, solOW = { id: 800, mm1h: 0, nuvens: 5 };

test('caso real de 26/12: WeatherAPI dizia chuva no Campeche; pluviômetro 0 e aeroporto sem chuva', () => {
  const metar = lerMetar('METAR SBFL 262200Z 14008KT 090V190 9999 FEW033 BKN100 29/20 Q1009', Date.UTC(2026, 11, 26, 22, 0), agora);
  const r = decidirTempo({ ponto: P.sul, wa: chuvaWA, ow: { id: 803, mm1h: 0, nuvens: 75 }, pluvs: lerPluviometros([cem(6291, 0, '22:10')], agora), metar });
  assert.equal(r.chovendo, false); assert.equal(r.certeza, 'medida'); assert.equal(r.medidor.nome, 'Areias do Campeche');
  assert.ok(!['chuva', 'chuvisco', 'tormenta'].includes(r.cond));
});
test('sol nas duas fontes boas: o cinza do modelo que errou a chuva não tapa o sol', () => {
  const metar = lerMetar('METAR SBFL 262200Z 14008KT CAVOK 29/20 Q1009', agora, agora);
  assert.equal(decidirTempo({ ponto: P.sul, wa: chuvaWA, ow: solOW, pluvs: lerPluviometros([cem(6291, 0, '22:00')], agora), metar }).cond, 'despejado');
});
test('pluviômetro ao lado marcando chuva vence os dois modelos secos', () => {
  const r = decidirTempo({ ponto: P.bombinhas, wa: solWA, ow: solOW, pluvs: lerPluviometros([cem(8480, 1.2, '21:55')], agora) });
  assert.equal(r.chovendo, true); assert.equal(r.cond, 'chuva'); assert.equal(r.certeza, 'medida');
});
test('chuva em Bombinhas não vira chuva no sul nem em Gov. Celso Ramos', () => {
  const pluvs = lerPluviometros([cem(8480, 2, '22:00'), cem(6291, 0, '22:00')], agora);
  assert.equal(decidirTempo({ ponto: P.sul, wa: solWA, ow: solOW, pluvs }).chovendo, false);
  assert.equal(decidirTempo({ ponto: P.gcr, wa: solWA, ow: solOW, pluvs }).chovendo, false);
});
test('sem medidor perto (GCR): uma fonte sozinha não basta; as duas juntas sim', () => {
  assert.equal(decidirTempo({ ponto: P.gcr, wa: chuvaWA, ow: solOW }).chovendo, false);
  assert.equal(decidirTempo({ ponto: P.gcr, wa: solWA, ow: chuvaOW }).chovendo, false);
  assert.equal(decidirTempo({ ponto: P.gcr, wa: chuvaWA, ow: solOW }).certeza, 'incerta');
  const r = decidirTempo({ ponto: P.gcr, wa: chuvaWA, ow: chuvaOW });
  assert.equal(r.chovendo, true); assert.equal(r.certeza, 'estimada');
});
test('só a WeatherAPI no ar: vale o que ela diz, marcado como incerto', () => {
  const r = decidirTempo({ ponto: P.gcr, wa: chuvaWA, ow: null });
  assert.equal(r.chovendo, true); assert.equal(r.certeza, 'incerta');
  // caso real de 26/12 às 19h24 em Gov. Celso Ramos: chuvisco de uma fonte só não vira chuva
  assert.equal(decidirTempo({ ponto: P.gcr, wa: { code: 1153, mm: 0.55, nuvens: 93 }, ow: null }).chovendo, false);
  assert.equal(lerPluviometros([cem(6291, 0, '22:40')], agora)[0].min, null);
});
test('leitura velha não conta: chuva até 25 min, seco até 75 min', () => {
  assert.equal(lerPluviometros([cem(8480, 1, '21:30')], agora).length, 0);
  assert.equal(lerPluviometros([cem(8480, 0, '21:00')], agora).length, 1);
  assert.equal(lerPluviometros([cem(8480, 0, '20:00')], agora).length, 0);
  assert.equal(lerPluviometros([{ idestacao: 8480, ultimovalor: null, datahoraUltimovalor: '26/12/26 22:00' }], agora).length, 0);
});
test('METAR: chuva no lugar conta; vizinhança (VCSH) e recente (RERA) não; TS avisa trovoada', () => {
  const m = (r) => lerMetar(r, agora, agora);
  assert.equal(m('SPECI SBFL 261934Z 21011G25KT 180V250 9999 -TSRA BKN032 FEW034CB BKN100 27/21 Q1008').chuva, true);
  const v = m('METAR SBFL 262100Z 08009KT 9999 VCSH VCTS BKN035 FEW038CB 28/21 Q1008 RETS');
  assert.equal(v.chuva, false); assert.equal(v.trovoada, true);
  assert.equal(m('METAR SBFL 262100Z 08009KT 9999 BKN035 28/21 Q1008 RERA').chuva, false);
  assert.equal(m('METAR SBFL 262100Z 08009KT CAVOK 28/21 Q1008').nuvens, 5);
  assert.equal(lerMetar('METAR SBFL 262000Z 08009KT 9999 RA OVC020 28/21 Q1008', agora - 90 * 6e4, agora), null);
});
test('chance de chuva: média das duas fontes no bloco de 3 h', () => {
  assert.equal(misturarProb(90, 1000, [{ ini: 0, pop: 10 }]), 50);
  assert.equal(misturarProb(90, 4 * 36e5, [{ ini: 0, pop: 10 }]), 90);
});
const h = (hh, prob, mm) => ({ t: `2026-12-26T${hh}:00:00-03:00`, prob, mm, cond: 'x' });
test('o app mostra o clima da zona da pessoa; coletor antigo (sem horas) segue no geral', () => {
  const e = { clima: { cond: 'chuva', temp: 20, uv_max_hoje: 9, horas: [h(19, 90, 2), h(20, 90, 2)] }, zonas: { bombinhas: { cond: 'despejado', temp: 29, chovendo: false, horas: [h(19, 10, 0)] }, centro: { chovendo: true } } };
  const l = climaNaZona(e, 'bombinhas');
  assert.equal(l.clima.cond, 'despejado'); assert.equal(l.clima.uv_max_hoje, 9); assert.deepEqual(l.clima.horas.map((x) => x.prob), [10, 90]);
  assert.equal(e.clima.cond, 'chuva', 'não altera o original'); assert.deepEqual(zonasComChuva(e, 'bombinhas'), ['centro']);
  assert.equal(climaNaZona({ clima: e.clima, zonas: { gcr: { cond: 'sol' } } }, 'gcr').clima.cond, 'chuva');
  assert.equal(climaDoCentro(e.clima, { cond: 'nublado', horas: [h(19, 5, 0)] }).horas[0].prob, 5);
});
test('aviso de chuva no celular diz onde; litoral norte só para quem escolhe; já chovendo não avisa', () => {
  const ag = new Date('2026-12-26T18:30:00-03:00');
  const seca = { chovendo: false, horas: [h(19, 10, 0)] }, vem = { chovendo: false, horas: [h(19, 80, 3)] };
  const a = avisosDaRodada({ zonas: { norte: vem, sul: seca, centro: seca, bombinhas: vem, gcr: { ...vem, chovendo: true } } }, ag).filter((x) => x.tipo === 'chuva');
  assert.deepEqual(a.map((x) => x.cidade), [undefined, 'bombinhas']);
  assert.match(a[0].texto('pt'), /norte da Ilha/); assert.doesNotMatch(a[0].texto('pt'), /Celso|sul/);
});
