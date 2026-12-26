// Lotação estimada das praias (24/12/2026): calendário, hora, tipo de praia, clima da zona, via de acesso e relatos.
// Uso: node --test scripts/testar-lotacao.mjs
import './_shim-navegador.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimar, viasDeAcesso, motivosLotacao, curvaDoDia, zonaClima } from '../src/motor/lotacao.js';
import { avaliar, decidir, planoB, zonaMar } from '../src/motor/decisor.js';
import { distRota, distKm } from '../src/motor/geo.js';
import { PRAIAS } from '../src/conteudo/lugares.js';

const P = (id) => PRAIAS.find((p) => p.id === id);
const Real = Date;
// roda fn com o relógio parado em `iso`
function em(iso, fn) {
  const t = Real.parse(iso);
  globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } };
  try { return fn(); } finally { globalThis.Date = Real; }
}
const as = (d, h) => `${d}T${String(h).padStart(2, '0')}:00:00-03:00`;
const v = (id, iso, est = null) => em(iso, () => estimar(est, P(id)));

test('calendário: Réveillon > 1ª quinzena > fim de janeiro > começo de dezembro > março', () => {
  const s = ['2026-12-28', '2027-01-06', '2027-01-20', '2026-12-09', '2027-03-03'].map((d) => v('campeche', as(d, 15)));
  for (let i = 1; i < s.length; i++) assert.ok(s[i - 1] > s[i], s.join(' > '));
});
test('fim de semana enche mais que dia útil, menos no pico do ano; Praia do Sonho sente mais que a Mole', () => {
  const dif = (id) => v(id, as('2027-01-23', 15)) - v(id, as('2027-01-20', 15));
  assert.ok(dif('ingleses') > 0);
  assert.ok(dif('sonho') > dif('mole'));
  assert.equal(v('campeche', as('2026-12-28', 15)), v('campeche', as('2026-12-27', 15)), 'Réveillon: segunda = domingo');
});
test('hora: às 10h já está enchendo, o pico é 14–16h e às 20h esvazia; nunca passa de 100', () => {
  em(as('2027-01-20', 9), () => {
    const c = Object.fromEntries(curvaDoDia(null, P('campeche')).map((x) => [x.h, x.v]));
    assert.ok(c[10] >= 55 && c[15] > c[10] && c[18] < c[15] && c[20] < 40, JSON.stringify(c));
  });
  for (const p of PRAIAS) for (let h = 0; h < 24; h++) { const x = em(as('2026-12-31', 12), () => estimar(null, p, h)); assert.ok(x >= 0 && x <= 100 && Number.isInteger(x), `${p.id} ${h}`); }
});
test('trilha esvazia cedo e baía do pôr do sol esvazia tarde', () => {
  const r = (id) => v(id, as('2027-01-20', 18)) / v(id, as('2027-01-20', 15));
  assert.ok(r('lagoinhadoleste') < 0.65 || P('lagoinhadoleste').acesso !== 'trilha');
  assert.ok(r('sepultura') < r('campeche'));
  assert.ok(r('santoantonio') > r('campeche'));
});
test('chuva na ZONA da praia derruba só as praias dela', () => {
  const iso = as('2026-12-28', 15);
  const seco = { temp: 28, cond: 'sol', chuva_prob_3h: 0, chuva_mm_3h: 0, vento_kmh: 5, vento_grau: 0 };
  const est = { zonas: { leste: { ...seco, chovendo: true }, norte: seco } };
  assert.ok(v('mole', iso, est) < v('mole', iso) - 25);
  assert.ok(Math.abs(v('ingleses', iso, est) - v('ingleses', iso)) <= 3);
});
test('fila na via de acesso sobe a estimativa daquela praia; leitura velha não conta', () => {
  const iso = as('2027-01-20', 11), p = P('campeche');
  const via = (min, lido) => ({ corredores: { vias: [{ id: 'x', via: 'Av. Campeche', praia: true, min, livre_min: 10, linha: [[p.lat, p.lon]], lido_em: lido }] } });
  const agora = as('2027-01-20', 10);
  assert.ok(v('campeche', iso, via(18, agora)) > v('campeche', iso, via(10, agora)));
  assert.equal(v('mole', iso, via(18, agora)), v('mole', iso), 'via de outra praia não conta');
  em(iso, () => assert.equal(viasDeAcesso(via(18, as('2027-01-20', 7)), p).length, 0));
});
test('relatos de quem está na praia puxam a estimativa, mais com mais gente', () => {
  const iso = as('2026-12-28', 15), e = (n) => ({ relatos: { praias: { campeche: { n, lotacao: 'baixa' } } } });
  const a = v('campeche', iso), b = v('campeche', iso, e(1)), c = v('campeche', iso, e(3));
  assert.ok(a > b && b > c, `${a} ${b} ${c}`);
});
test('noite de Réveillon: praia com festa anunciada fica cheia, trilha não', () => {
  assert.ok(v('ingleses', as('2026-12-31', 23)) >= 85);
  assert.equal(v('sepultura', as('2026-12-31', 23)), 0);
  assert.equal(v('ingleses', as('2026-12-30', 23)), 0);
});
test('motivos: época e via lenta aparecem; de madrugada não há motivo', () => {
  const p = P('campeche');
  const est = { corredores: { vias: [{ id: 'x', via: 'Av. Campeche', praia: true, min: 18, livre_min: 10, linha: [[p.lat, p.lon]] }] } };
  em(as('2026-12-28', 12), () => { const m = motivosLotacao(est, p); assert.equal(m[0][0], 'calendario'); assert.ok(m.some((x) => x[2]?.n === 8)); });
  em(as('2026-12-28', 4), () => assert.deepEqual(motivosLotacao(est, p), []));
});
test('litoral norte: zona de clima e de mar, e distância por terra (nunca pelo mar)', () => {
  assert.equal(zonaClima(P('praiatijucas')), 'tijucas'); // ponto próprio desde 26/12/2026
  assert.equal(zonaMar(P('pereque')), 'bombinhas');
  assert.ok(distRota(P('palmas'), P('praiabombinhas')) > 1.4 * distKm(P('palmas'), P('praiabombinhas')));
});
test('sugestões: sem hospedagem não manda para Bombinhas; hospedado lá, manda; Tijucas nunca é praia de banho', () => {
  em(as('2027-01-20', 9), () => {
    const est = { clima: { temp: 28, cond: 'sol', horas: [] } };
    const norte = new Set(['tijucas', 'portobelo', 'bombinhas']);
    assert.ok(decidir(est, {}).top.every((x) => !norte.has(x.praia.regiao)), decidir(est, {}).top.map((x) => x.praia.id).join());
    assert.ok(decidir(est, { base: 'bombinhas' }).top.every((x) => norte.has(x.praia.regiao)));
    for (const base of ['tijucas', 'portobelo', 'bombinhas']) assert.ok(!decidir(est, { base }).top.some((x) => x.praia.id === 'praiatijucas'));
    const pb = planoB(est, P('praiabombinhas'), { h: 15 });
    for (const x of pb.praias || pb.lista || []) assert.ok(norte.has(x.praia.regiao));
    assert.ok(Number.isFinite(avaliar(null, P('mariscal')).nota), 'sem estado não quebra');
  });
});
