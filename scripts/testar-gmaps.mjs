// Links do Google Maps do catálogo (auditoria de 16/12/2026, src/conteudo/gmaps.js).
// Uso: node --test scripts/testar-gmaps.mjs
import './_shim-navegador.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { CATALOGO, lugar } = await import('../src/conteudo/catalogo.js');
const { PLACE_ID, POR_COORDENADA, INATIVOS, linkMapa } = await import('../src/conteudo/gmaps.js');

test('fechados e lugares que não existem mais ficam fora do catálogo', () => {
  assert.ok(Object.keys(INATIVOS).length > 0);
  for (const id of Object.keys(INATIVOS)) assert.equal(lugar(id), undefined, id);
});

test('todo lugar do catálogo foi auditado no Maps (lugar novo: rode scripts/auditar-maps.py e regere gmaps.js)', () => {
  const faltam = CATALOGO.filter((x) => !PLACE_ID[x.id] && !POR_COORDENADA.has(x.id)).map((x) => x.id);
  assert.deepEqual(faltam, []);
});

test('linkMapa: ficha exata pelo place_id, coordenada quando o Maps não tem ficha, busca de texto como reserva', () => {
  const comPid = CATALOGO.find((x) => PLACE_ID[x.id]);
  const u = new URL(linkMapa(comPid));
  assert.equal(u.searchParams.get('api'), '1');
  assert.equal(u.searchParams.get('query'), comPid.nome);
  assert.equal(u.searchParams.get('query_place_id'), PLACE_ID[comPid.id]);
  const semFicha = CATALOGO.find((x) => POR_COORDENADA.has(x.id));
  assert.equal(new URL(linkMapa(semFicha)).searchParams.get('query'), `${semFicha.lat},${semFicha.lon}`);
  const novo = { id: 'nao-auditado', nome: 'Bar X', bairro: 'Centro', cidade: 'Palhoça' };
  assert.equal(new URL(linkMapa(novo)).searchParams.get('query'), 'Bar X, Centro, Palhoça, SC');
  assert.ok(Object.values(PLACE_ID).every((p) => /^ChIJ[\w-]+$/.test(p)), 'place_id no formato do Google');
});
