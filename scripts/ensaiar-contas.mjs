// Ensaio das migrations 003 (compras) + 005 (contas) no banco REAL, numa transação que termina em ROLLBACK.
// Nada fica gravado. Uso: node --env-file=.env scripts/ensaiar-contas.mjs
// Cria 2 usuários de mentira dentro da transação, simula o JWT de cada um (role authenticated + request.jwt.claims)
// e confere: RLS dos aparelhos, limite de 4, revogação, meu_passe só do próprio e-mail confirmado, conta_por_email
// só para service_role, push_inscricoes.user_id e suporte_envios fechado.
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
let ok = 0, falhas = 0;
const conferir = (nome, cond, extra = '') => { if (cond) { ok++; console.log(`  ok  ${nome}`); } else { falhas++; console.log(`  FALHOU  ${nome} ${extra}`); } };
const q = async (s, v) => (await c.query(s, v)).rows;
async function como(uid, sess, fn) { // executa fn com o JWT simulado de um usuário
  await c.query('savepoint p');
  await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [JSON.stringify({ sub: uid, role: 'authenticated', session_id: sess })]);
  try { return await fn(); } finally { await c.query('reset role'); await c.query('release savepoint p'); }
}
async function erroComo(uid, sess, sql, v) {
  await c.query('savepoint e');
  try { await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [JSON.stringify({ sub: uid, role: 'authenticated', session_id: sess })]); await c.query(sql, v); await c.query('rollback to savepoint e'); await c.query('reset role'); return null; }
  catch (e) { await c.query('rollback to savepoint e'); await c.query('reset role'); return e.message; }
}

await c.connect();
await c.query('begin');
try {
  for (const f of ['003_compras.sql', '005_contas.sql']) {
    const ja = await q('select 1 from public._migrations where nome = $1', [f]);
    if (ja.length) { console.log(`(já aplicada: ${f})`); continue; }
    await c.query(await readFile(join(pasta, f), 'utf8'));
    console.log(`migration executada dentro da transação: ${f}`);
  }
  // 2 usuários de mentira (somem no ROLLBACK)
  const A = randomUUID(), B = randomUUID();
  const emailA = `ensaio+a-${A.slice(0, 6)}@scexplorer.online`, emailB = `ensaio+b-${B.slice(0, 6)}@scexplorer.online`;
  for (const [id, em, conf] of [[A, emailA, true], [B, emailB, false]]) {
    await q(`insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
             values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2, $3, '{}'::jsonb, '{}'::jsonb, now(), now())`, [id, em, conf ? new Date() : null]);
  }
  const sessA = [], sessB = randomUUID();
  for (let i = 0; i < 6; i++) { const s = randomUUID(); sessA.push(s); await q('insert into auth.sessions (id, user_id, created_at, updated_at) values ($1, $2, now(), now())', [s, A]); }
  await q('insert into auth.sessions (id, user_id, created_at, updated_at) values ($1, $2, now(), now())', [sessB, B]);

  console.log('aparelhos:');
  const reg = (i) => como(A, sessA[i], async () => (await q('select public.registrar_aparelho($1, $2) r', [`aparelho-${i}-xxxx`, `Teste ${i}`]))[0].r);
  for (let i = 0; i < 4; i++) conferir(`aparelho ${i + 1} entra`, (await reg(i)).ok === true);
  conferir('o mesmo aparelho de novo só renova', (await reg(0)).ok === true);
  const quinto = await reg(4);
  conferir('5º aparelho recebe limite + lista de 4', quinto.ok === false && quinto.motivo === 'limite' && quinto.aparelhos.length === 4, JSON.stringify(quinto));
  const vistos = await como(A, sessA[4], () => q('select id, nome from public.aparelhos'));
  conferir('A só enxerga os próprios 4 aparelhos (RLS)', vistos.length === 4);
  conferir('B não enxerga os aparelhos de A (RLS)', (await como(B, sessB, () => q('select id from public.aparelhos'))).length === 0);
  conferir('B não desconecta aparelho de A', (await como(B, sessB, async () => (await q('select public.desconectar_aparelho($1) r', [vistos[0].id]))[0].r)) === false);
  conferir('INSERT direto na tabela é recusado', !!(await erroComo(A, sessA[0], `insert into public.aparelhos (user_id, aparelho) values ($1, 'burlar-limite-1')`, [A])));
  conferir('DELETE direto na tabela não apaga nada', (await como(A, sessA[0], async () => { await c.query('savepoint d'); try { const r = await c.query('delete from public.aparelhos'); await c.query('release savepoint d'); return r.rowCount; } catch { await c.query('rollback to savepoint d'); return 0; } })) === 0);
  const desc = await como(A, sessA[4], async () => (await q('select public.desconectar_aparelho($1) r', [quinto.aparelhos[0].id]))[0].r);
  conferir('A desconecta o mais antigo', desc === true);
  conferir('a sessão do desconectado foi encerrada', (await q('select 1 from auth.sessions where id = $1', [sessA[0]])).length === 0);
  conferir('o aparelho desconectado recebe "revogado"', (await reg(0)).motivo === 'revogado');
  conferir('agora o 5º aparelho entra', (await reg(4)).ok === true);
  await q('delete from auth.sessions where id = $1', [sessA[1]]); // sessão que expirou/saiu sozinha
  conferir('aparelho com sessão morta libera vaga', (await reg(5)).ok === true);
  conferir('anon não executa registrar_aparelho', !!(await (async () => { await c.query('savepoint an'); try { await c.query("set local role anon"); await c.query("select public.registrar_aparelho('aparelho-anon-1','x')"); await c.query('rollback to savepoint an'); await c.query('reset role'); return null; } catch (e) { await c.query('rollback to savepoint an'); await c.query('reset role'); return e.message; } })()));

  console.log('passe:');
  const compra = (sessao, email, de, ate, status = 'paga') => q(`insert into public.compras (stripe_session_id, email, plano, chegada, acesso_de, acesso_ate, moeda, valor_total, status, modo)
    values ($1, $2, 'pase-7', $3::date, $3::timestamptz, $4::timestamptz, 'usd', 1900, $5, 'test')`, [sessao, email, de, ate, status]);
  await compra('cs_ensaio_a1', emailA, '2026-12-01', '2026-12-08 23:59-03');
  await compra('cs_ensaio_a2', emailA, '2026-12-01', '2026-12-08 23:59-03', 'reembolsada');
  await compra('cs_ensaio_b1', emailB, '2026-12-01', '2026-12-08 23:59-03');
  await compra('cs_ensaio_x1', 'outro@exemplo.com', '2026-12-01', '2026-12-08 23:59-03');
  const pa = await como(A, sessA[2], () => q('select * from public.meu_passe()'));
  conferir('A vê só a própria compra paga (não a reembolsada, nem a de outro e-mail)', pa.length === 1);
  conferir('B (e-mail NÃO confirmado) não vê a compra do e-mail dele', (await como(B, sessB, () => q('select * from public.meu_passe()'))).length === 0);
  await q(`insert into public.stripe_eventos (event_id, tipo, sessao, user_id, conta) values ('evt_ensaio_1', 'checkout.session.completed', 'cs_ensaio_x1', $1, 'nova')`, [A]);
  conferir('compra ligada à conta pelo webhook também conta (troca de e-mail não perde o passe)', (await como(A, sessA[2], () => q('select * from public.meu_passe()'))).length === 2);
  conferir('authenticated não lê compras direto', !!(await erroComo(A, sessA[2], 'select * from public.compras')));
  conferir('authenticated não lê stripe_eventos', !!(await erroComo(A, sessA[2], 'select * from public.stripe_eventos')));
  conferir('authenticated não chama conta_por_email', !!(await erroComo(A, sessA[2], 'select * from public.conta_por_email($1)', [emailB])));
  await c.query('savepoint sr'); await c.query('set local role service_role');
  const cpe = await q('select * from public.conta_por_email($1)', [emailA.toUpperCase()]);
  await c.query('reset role'); await c.query('release savepoint sr');
  conferir('service_role acha a conta pelo e-mail (sem diferença de maiúsculas)', cpe.length === 1 && cpe[0].id === A && cpe[0].nunca_entrou === true);

  console.log('push e suporte:');
  await q(`insert into public.push_inscricoes (endpoint, p256dh, auth, user_id) values ('https://push.exemplo/ensaio', 'p', 'a', $1)`, [A]);
  conferir('push_inscricoes aceita user_id', (await q('select user_id from public.push_inscricoes where endpoint = $1', ['https://push.exemplo/ensaio']))[0].user_id === A);
  conferir('authenticated não lê suporte_envios', !!(await erroComo(A, sessA[2], 'select * from public.suporte_envios')));

  console.log('sair de todos:');
  const n = await como(A, sessA[2], async () => (await q('select public.sair_de_todos() n'))[0].n);
  conferir('apaga os aparelhos e todas as sessões de A', n >= 1 && (await q('select 1 from auth.sessions where user_id = $1', [A])).length === 0);
  conferir('sessões de B continuam', (await q('select 1 from auth.sessions where user_id = $1', [B])).length === 1);
  await q('delete from auth.users where id = $1', [A]);
  conferir('excluir a conta apaga aparelhos e push (cascade)', (await q('select 1 from public.aparelhos where user_id = $1 union all select 1 from public.push_inscricoes where user_id = $1', [A])).length === 0);
} catch (e) {
  falhas++; console.error('ERRO no ensaio:', e.message);
} finally {
  await c.query('rollback');
  const sobrou = await q("select (select count(*) from auth.users where email like 'ensaio+%') u, to_regclass('public.aparelhos') t, to_regclass('public.compras') cp");
  console.log(`ROLLBACK feito. Depois do ensaio: usuários de ensaio = ${sobrou[0].u}, tabela aparelhos = ${sobrou[0].t}, compras = ${sobrou[0].cp}`);
  await c.end();
}
console.log(`\n${ok} ok · ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
