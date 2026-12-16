// Testes sem rede da leitura do estado ao vivo pelo app (auditoria de segurança 🔴-1, 16/12):
// o app pede o estado à RPC estado_app COM o token da conta, nunca à tabela `estado` com a chave publishable.
// A regra no banco (anônimo negado, sem passe negado, com passe ok) é provada em scripts/ensaiar-estado.mjs (ROLLBACK).
// Uso: node --test scripts/testar-estado.mjs
import './_shim-navegador.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doSupabase } from '../src/dados/estado-remoto.js';

const URL = 'https://exemplo.supabase.co', PUB = 'sb_publishable_x';
const ESTADO = { atualizado: '2026-12-16T12:00:00Z', clima: { temp: 25 }, transito: { trechos: [] } };

function falsoFetch(resposta) {
  const chamadas = [];
  const buscar = async (url, op = {}) => { chamadas.push({ url: String(url), op }); return resposta(); };
  return { chamadas, buscar };
}
const json = (status, corpo) => () => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

test('sem sessão (sem token) o app não pede nada e fica sem estado', async () => {
  const f = falsoFetch(json(200, ESTADO));
  assert.equal(await doSupabase({ url: URL, pub: PUB, token: async () => null, buscar: f.buscar }), null);
  assert.equal(f.chamadas.length, 0);
});

test('com sessão: POST na RPC estado_app com o token da conta (nunca a tabela estado)', async () => {
  const f = falsoFetch(json(200, ESTADO));
  const e = await doSupabase({ url: `${URL}/`, pub: PUB, token: async () => 'tok123', buscar: f.buscar });
  assert.deepEqual(e, ESTADO);
  assert.equal(f.chamadas.length, 1);
  const { url, op } = f.chamadas[0];
  assert.equal(url, `${URL}/rest/v1/rpc/estado_app`);
  assert.equal(op.method, 'POST');
  assert.equal(op.headers.authorization, 'Bearer tok123');
  assert.equal(op.headers.apikey, PUB);
  assert.doesNotMatch(url, /\/rest\/v1\/estado\b/);
});

test('sem passe (403/401 da RPC) → null, sem quebrar', async () => {
  for (const s of [401, 403]) {
    const f = falsoFetch(json(s, { code: '42501', message: 'sem passe' }));
    assert.equal(await doSupabase({ url: URL, pub: PUB, token: async () => 't', buscar: f.buscar }), null);
  }
});

test('resposta que não é objeto (lista, null) → null', async () => {
  for (const corpo of [[ESTADO], null, 'x']) {
    const f = falsoFetch(json(200, corpo));
    assert.equal(await doSupabase({ url: URL, pub: PUB, token: async () => 't', buscar: f.buscar }), null);
  }
});

test('nenhum arquivo do app lê a tabela estado direto pela REST', () => {
  for (const arq of ['src/dados/estado.js', 'src/dados/estado-remoto.js', 'src/main.js']) {
    assert.doesNotMatch(readFileSync(new globalThis.URL(`../${arq}`, import.meta.url), 'utf8'), /rest\/v1\/estado\?/, arq);
  }
});

test('migrations 011/012: RPC exige tem_acesso e a 012 tira a policy pública e o GRANT', () => {
  const m011 = readFileSync(new globalThis.URL('../supabase/migrations/011_estado_fontes_protegidas.sql', import.meta.url), 'utf8');
  const m012 = readFileSync(new globalThis.URL('../supabase/migrations/012_estado_fechar_leitura.sql', import.meta.url), 'utf8');
  assert.match(m011, /if not coalesce\(public\.tem_acesso\(\), false\) then/);
  assert.match(m011, /revoke all on function public\.estado_app\(\) from public, anon;/);
  assert.match(m012, /drop policy if exists "estado: leitura pública" on public\.estado;/);
  assert.match(m012, /revoke all on public\.estado from anon, authenticated;/);
});
