// Ensaio da migration 013 (limite de 2 aparelhos valendo no servidor) no banco REAL, numa transação que termina em
// ROLLBACK. Nada fica gravado. Uso: node --env-file=.env scripts/ensaiar-aparelhos.mjs
// MUTANTE=limite (volta o limite para 4) ou MUTANTE=lugar (tem_acesso sem exigir o lugar): o ensaio TEM de falhar.
// Simula a API do Supabase (role + request.jwt.claims com sub e session_id) com 1 conta de teste com passe e 4 sessões.
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
const txt = await readFile(join(pasta, '013_limite_2_aparelhos_servidor.sql'), 'utf8');
const MUT = {
  limite: ['if n >= 2 and not interno.e_admin(uid) then', 'if n >= 4 and not interno.e_admin(uid) then'],
  lugar: ['or (interno.sessao_tem_lugar(auth.uid())\n        and exists', 'or (true\n        and exists'],
}[process.env.MUTANTE || ''];
const m013 = MUT ? txt.replace(MUT[0], MUT[1]) : txt;
if (MUT && m013 === txt) throw new Error('mutante não aplicado');

const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
let ok = 0, falhas = 0;
const conferir = (nome, cond, extra = '') => { if (cond) { ok++; console.log(`  ok  ${nome}`); } else { falhas++; console.log(`  FALHOU  ${nome} ${extra}`); } };
const q = async (s, v) => (await c.query(s, v)).rows;

// Roda `sql` como a sessão `sess` do usuário `sub` (como o PostgREST faz). Mantém o efeito (escritas ficam na transação).
async function como(sub, sess, sql, v) {
  await c.query('savepoint como');
  try {
    const claims = JSON.stringify({ sub, role: 'authenticated', ...(sess ? { session_id: sess } : {}) });
    await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [claims]);
    const linhas = await q(sql, v);
    await c.query(`select set_config('role', 'postgres', true)`).catch(() => {});
    await c.query('reset role');
    await c.query('release savepoint como');
    return { linhas };
  } catch (e) {
    await c.query('rollback to savepoint como'); await c.query('release savepoint como');
    return { erro: e.code || e.message };
  }
}
const registrar = async (u, s, ap) => (await como(u, s, 'select public.registrar_aparelho($1, $2) r', [ap, `teste ${ap}`])).linhas?.[0]?.r;
const acesso = async (u, s) => (await como(u, s, 'select public.tem_acesso() a')).linhas?.[0]?.a === true;
const app = async (u, s) => como(u, s, 'select public.estado_app() d');
const produtos = async (u, s) => (await como(u, s, 'select public.meus_produtos() p')).linhas?.[0]?.p || [];

await c.connect();
await c.query('begin');
try {
  await c.query(m013);
  await c.query('savepoint id'); await c.query(m013); await c.query('release savepoint id');
  conferir('013 idempotente (2ª execução sem erro)', true);

  const u = randomUUID(), email = `ensaio-ap-${u.slice(0, 8)}@example.com`;
  await q(`insert into auth.users (id, aud, role, email, email_confirmed_at, raw_app_meta_data) values ($1, 'authenticated', 'authenticated', $2, now(), '{}')`, [u, email]);
  await q(`insert into public.compras (stripe_session_id, email, plano, chegada, acesso_de, acesso_ate, guias, moeda, valor_total, modo, teste)
    values ('cs_test_ensaio_ap', $1, 'pase-7', current_date, now() - interval '1 day', now() + interval '6 days', array['guia-dinero'], 'usd', 0, 'test', true)`, [email]);
  const S = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  for (const s of S) await q('insert into auth.sessions (id, user_id, created_at, updated_at) values ($1, $2, now(), now())', [s, u]);
  const vivas = async () => (await q('select count(*)::int n from auth.sessions where user_id = $1', [u]))[0].n;

  conferir('sessão 1 SEM lugar ainda: tem_acesso negado', !(await acesso(u, S[0])));
  conferir('sessão 1 SEM lugar: estado_app negado (42501)', (await app(u, S[0])).erro === '42501');
  conferir('sessão 1 SEM lugar: meus_produtos vazio', (await produtos(u, S[0])).length === 0);
  conferir('1º aparelho: registra', (await registrar(u, S[0], 'aparelho-1-xxxx'))?.ok === true);
  conferir('1º aparelho: tem_acesso + estado_app ok', (await acesso(u, S[0])) && !!(await app(u, S[0])).linhas?.[0]?.d?.clima);
  conferir('1º aparelho: meus_produtos com a guia comprada', (await produtos(u, S[0])).includes('guia-dinero'));
  conferir('2º aparelho: registra', (await registrar(u, S[1], 'aparelho-2-xxxx'))?.ok === true);
  conferir('2º aparelho: tem_acesso ok', await acesso(u, S[1]));
  const r3 = await registrar(u, S[2], 'aparelho-3-xxxx');
  conferir('3º aparelho: BARRADO com motivo limite e a lista dos 2', r3?.ok === false && r3?.motivo === 'limite' && r3?.aparelhos?.length === 2, JSON.stringify(r3));
  conferir('3º aparelho: tem_acesso negado', !(await acesso(u, S[2])));
  conferir('3º aparelho: estado_app negado (42501)', (await app(u, S[2])).erro === '42501');
  conferir('3º aparelho: meus_produtos vazio (/api/produto dá 403)', (await produtos(u, S[2])).length === 0);
  const rTroca = await registrar(u, S[2], 'outro-id-qualquer-123');
  conferir('3º trocando o id do aparelho no navegador: segue barrado', rTroca?.motivo === 'limite' && !(await acesso(u, S[2])), JSON.stringify(rTroca));

  // burla: 3ª sessão manda o id do aparelho 1 → toma o lugar, MAS a sessão 1 cai (nunca 3 com acesso ao mesmo tempo)
  conferir('3º copiando o id do aparelho 1: registra no lugar dele', (await registrar(u, S[2], 'aparelho-1-xxxx'))?.ok === true);
  conferir('… e a sessão 1 foi encerrada (auth.sessions)', (await q('select 1 from auth.sessions where id = $1', [S[0]])).length === 0);
  conferir('… a sessão 1 perdeu o acesso', !(await acesso(u, S[0])));
  let comAcesso = 0;
  for (const s of S) if (await acesso(u, s)) comAcesso++; // em sequência: o mesmo cliente pg não aceita savepoints em paralelo
  conferir('no máximo 2 sessões com acesso ao mesmo tempo', comAcesso === 2, String(comAcesso));
  const rMove = await registrar(u, S[2], 'aparelho-9-xxxx');
  const lugares = (await q('select count(*)::int n from public.aparelhos where user_id = $1', [u]))[0].n;
  conferir('mesma sessão com outro id MOVE o lugar (não cria um 3º)', rMove?.ok === true && lugares === 2, `${JSON.stringify(rMove)} lugares=${lugares}`);

  // remover um aparelho libera o lugar
  const id2 = (await q(`select id from public.aparelhos where user_id = $1 and aparelho = 'aparelho-2-xxxx'`, [u]))[0]?.id;
  const desc = await como(u, S[2], 'select public.desconectar_aparelho($1) r', [id2]);
  conferir('remover o aparelho 2 (Mi cuenta → celulares)', desc.linhas?.[0]?.r === true, JSON.stringify(desc));
  conferir('… a sessão 2 perdeu o acesso', !(await acesso(u, S[1])));
  conferir('4ª sessão agora registra (lugar liberado)', (await registrar(u, S[3], 'aparelho-4-xxxx'))?.ok === true && await acesso(u, S[3]));
  conferir('sessões vivas da conta: 2 (as outras foram encerradas)', (await vivas()) === 2, String(await vivas()));

  conferir('token sem session_id: tem_acesso negado', !(await acesso(u, null)));
  const outra = randomUUID();
  conferir('lugar de OUTRA conta não vale (session_id de outro usuário)', !(await acesso(outra, S[3])));
  const admin = (await q(`select id from auth.users where raw_app_meta_data ->> 'role' = 'admin' limit 1`))[0]?.id;
  if (admin) conferir('admin: acesso sem lugar (papel)', await acesso(admin, randomUUID()));
  const acl = (await q(`select has_function_privilege('authenticated', 'interno.sessao_tem_lugar(uuid)', 'execute') a, has_function_privilege('anon', 'public.registrar_aparelho(text,text)', 'execute') b`))[0];
  conferir('sessao_tem_lugar fechada para o navegador; registrar fechado para anon', !acl.a && !acl.b, JSON.stringify(acl));
} catch (e) { falhas++; console.log('ERRO', e.message); } finally { await c.query('rollback'); await c.end(); }
console.log(`\nensaio aparelhos (013): ${ok} ok · ${falhas} falha(s) · ROLLBACK (nada gravado)`);
process.exit(falhas ? 1 : 0);
