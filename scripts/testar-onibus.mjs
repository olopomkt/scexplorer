// Guia de ônibus: integridade dos dados e validade dos avisos com prazo. Uso: node --test scripts/testar-onibus.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ONIBUS_PRAIA, INTERMUNICIPAL, TERMINAIS, DICAS_ONIBUS, AVISOS_ONIBUS } from '../src/conteudo/transporte.js';
import { DADOS_CIDADE } from '../src/conteudo/cidades-norte.js';
import { onibusDaPraia } from '../src/motor/onibus.js';
import { PRAIAS } from '../src/conteudo/lugares.js';
import { CIDADES } from '../src/conteudo/catalogo.js';

const IDS = new Set(PRAIAS.map((p) => p.id));
const tri = (o, onde) => { for (const l of ['es', 'pt', 'en']) assert.ok(o?.[l], `${onde}: falta ${l}`); };

test('todo item tem fonte e os 3 idiomas; toda praia citada existe', () => {
  for (const [id, o] of Object.entries(ONIBUS_PRAIA)) { assert.ok(IDS.has(id), id); tri(o.texto, id); assert.match(o.fonte, /^https:/); }
  for (const x of INTERMUNICIPAL) { tri(x.destino, x.id); assert.match(x.fonte, /^https:/); for (const p of x.praias) assert.ok(IDS.has(p), `${x.id}: ${p}`); }
  for (const x of [...DICAS_ONIBUS, ...AVISOS_ONIBUS]) { tri(x.titulo, x.id); tri(x.texto, x.id); assert.match(x.fonte, /^https:/); }
  for (const [c, l] of Object.entries(DADOS_CIDADE)) { assert.ok(CIDADES.includes(c), c); for (const x of l) { tri(x.texto, c); assert.match(x.fonte, /^https:/); } }
});

test('a 212 só faz TISAN → TICEN: nunca aparece como ida à praia', () => {
  for (const [id, o] of Object.entries(ONIBUS_PRAIA)) assert.ok(!o.linhas.includes('212'), id);
  assert.match(TERMINAIS.find((x) => x.id === 'tisan').atende.pt, /332/);
});

test('praia de cidade nova devolve o ônibus com texto completo', () => {
  for (const id of ['praiabombas', 'araca', 'sonho', 'cantodosganchos']) { const o = onibusDaPraia(id); tri(o.texto, id); assert.doesNotMatch(o.texto.pt, /undefined|null/); }
});

test('aviso com prazo tem data final e a tela filtra por ela', () => {
  for (const x of AVISOS_ONIBUS) assert.match(x.ate, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(readFileSync(new URL('../src/telas/colectivo.js', import.meta.url), 'utf8'), /x\.ate >= hoje/);
});
