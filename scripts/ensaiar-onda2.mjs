// Ensaio da Onda 2 no banco REAL, numa transação que termina em ROLLBACK (nada fica gravado).
// Roda as migrations que faltam (003 → 005 → 006 → 007, na ordem do nome) e confere a loja (compras_extras), o papel admin e o passe.
// Uso: node --env-file=.env scripts/ensaiar-onda2.mjs
// Também é chamado pelo scripts/publicar-onda2.mjs antes de aplicar (exportado como ensaiar()).
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
const TODOS = ['guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche'];

export async function ensaiar({ url = process.env.DATABASE_URL, log = console.log } = {}) {
  const c = new pg.Client({ connectionString: (url || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
  let ok = 0, falhas = 0;
  const conferir = (nome, cond, extra = '') => { if (cond) { ok++; log(`  ok  ${nome}`); } else { falhas++; log(`  FALHOU  ${nome} ${extra}`); } };
  const q = async (s, v) => (await c.query(s, v)).rows;
  const claims = (uid, sess) => JSON.stringify({ sub: uid, role: 'authenticated', session_id: sess });
  async function como(uid, sess, fn) {
    await c.query('savepoint p');
    await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [claims(uid, sess)]);
    try { return await fn(); } finally { await c.query('reset role'); await c.query('release savepoint p'); }
  }
  async function erro(sql, v, { uid = null, sess = null, papel = null } = {}) {
    await c.query('savepoint e');
    try {
      if (uid) await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [claims(uid, sess)]);
      if (papel) await c.query(`set local role ${papel}`);
      await c.query(sql, v); await c.query('rollback to savepoint e'); await c.query('reset role'); return null;
    } catch (e) { await c.query('rollback to savepoint e'); await c.query('reset role'); return e.message; }
  }

  await c.connect();
  await c.query('begin');
  try {
    const feitas = new Set((await q("select nome from public._migrations")).map((r) => r.nome));
    const arquivos = (await readdir(pasta)).filter((f) => f.endsWith('.sql')).sort();
    for (const f of arquivos) {
      if (feitas.has(f)) continue;
      await c.query(await readFile(join(pasta, f), 'utf8'));
      log(`migration executada dentro da transação: ${f}`);
    }

    // usuários de mentira (somem no ROLLBACK): A com passe, B com e-mail não confirmado, C só com extra, ADM admin
    const [A, B, C, ADM] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const em = (x, k) => `ensaio+${k}-${x.slice(0, 6)}@scexplorer.online`;
    const users = [[A, em(A, 'a'), true, {}], [B, em(B, 'b'), false, {}], [C, em(C, 'c'), true, {}], [ADM, em(ADM, 'adm'), true, { role: 'admin', trocar_senha: true }]];
    for (const [id, e, conf, app] of users) {
      await q(`insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
               values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2, $3, $4::jsonb, '{}'::jsonb, now(), now())`, [id, e, conf ? new Date() : null, JSON.stringify(app)]);
    }
    const sess = {};
    for (const id of [A, B, C, ADM]) { sess[id] = []; for (let i = 0; i < 6; i++) { const s = randomUUID(); sess[id].push(s); await q('insert into auth.sessions (id, user_id, created_at, updated_at) values ($1, $2, now(), now())', [s, id]); } }

    log('compras:');
    const passe = (sessao, email, guias = [], status = 'paga') => q(`insert into public.compras (stripe_session_id, email, plano, chegada, acesso_de, acesso_ate, guias, moeda, valor_total, status, modo)
      values ($1, $2, 'pase-7', current_date - 1, now() - interval '1 day', now() + interval '5 days', $3, 'usd', 1900, $4, 'test')`, [sessao, email, guias, status]);
    // extra = linha(s) em compras_extras, como grava o webhook da landing (o pack vira 8 linhas)
    const extra = async (sessao, email, guias, status = 'paga', comprado = null) => { for (const g of guias) await q(`insert into public.compras_extras (stripe_session_id, produto, comprado, email, status, modo, valor_total)
      values ($1, $2, $3, $4, $5, 'test', 900)`, [sessao, g, comprado || g, email, status]); };
    await passe('cs_onda2_a1', em(A, 'a'), ['guia-dinero']);
    await extra('cs_onda2_a2', em(A, 'a'), ['noche']);
    await extra('cs_onda2_a3', em(A, 'a'), ['mariscos'], 'reembolsada');
    await extra('cs_onda2_b1', em(B, 'b'), ['escapadas']);
    await extra('cs_onda2_c1', em(C, 'c'), TODOS, 'paga', 'pack-completo');
    conferir('extra com guia inexistente é recusado', !!(await erro(`insert into public.compras_extras (stripe_session_id, produto, comprado, email, modo) values ('cs_x3', 'guia-falsa', 'guia-falsa', 'x@x.com', 'test')`)));
    conferir('a mesma guia 2x na mesma sessão é recusada (idempotência do webhook)', !!(await erro(`insert into public.compras_extras (stripe_session_id, produto, comprado, email, modo) values ('cs_onda2_a2', 'noche', 'noche', 'x@x.com', 'test')`)));
    const tem006 = (await q(`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'compras' and column_name = 'origem'`)).length > 0;
    if (tem006) {
      conferir('plano vitalicio da 006 aceito em compras', !(await erro(`insert into public.compras (stripe_session_id, email, plano, chegada, acesso_de, acesso_ate, moeda, valor_total, modo, origem) values ('admin:x:1', 'x@x.com', 'vitalicio', current_date, now(), now() + interval '1 year', 'usd', 0, 'live', 'admin')`)));
    }

    log('meus_produtos e passe:');
    const prod = async (id) => como(id, sess[id][0], async () => (await q('select public.meus_produtos() p'))[0].p);
    const pa = await prod(A);
    conferir('A: guia do passe + extra pago (sem o reembolsado)', JSON.stringify(pa) === JSON.stringify(['guia-dinero', 'noche']), JSON.stringify(pa));
    conferir('B (e-mail não confirmado) não recebe nada', (await prod(B)).length === 0);
    const pc = await prod(C);
    conferir('C: pack-completo libera os 8', TODOS.every((g) => pc.includes(g)) && pc.includes('pack-completo'), JSON.stringify(pc));
    const padm = await prod(ADM);
    conferir('admin recebe todos os guias', TODOS.every((g) => padm.includes(g)));
    conferir('meu_passe só vê o passe (o extra fica fora)', (await como(A, sess[A][0], () => q('select * from public.meu_passe()'))).length === 1);
    conferir('meus_extras (landing/painel) vê só os de A pagos', JSON.stringify((await como(A, sess[A][0], () => q('select produto from public.meus_extras() order by 1'))).map((r) => r.produto)) === '["noche"]');
    conferir('C (só extra) não tem passe', (await como(C, sess[C][0], () => q('select * from public.meu_passe()'))).length === 0);
    const acesso = async (id) => como(id, sess[id][0], async () => (await q('select public.tem_acesso() a'))[0].a);
    conferir('tem_acesso: A (passe ativo) = sim', (await acesso(A)) === true);
    conferir('tem_acesso: C (só extra) = não', (await acesso(C)) === false);
    conferir('tem_acesso: admin sem passe = sim', (await acesso(ADM)) === true);
    conferir('anon não chama meus_produtos', !!(await erro('select public.meus_produtos()', [], { papel: 'anon' })));
    conferir('authenticated não lê compras direto', !!(await erro('select * from public.compras', [], { uid: A, sess: sess[A][0] })));
    conferir('authenticated não chama interno.e_admin', !!(await erro('select interno.e_admin($1)', [A], { uid: A, sess: sess[A][0] })));

    log('aparelhos:');
    const reg = (id, i) => como(id, sess[id][i], async () => (await q('select public.registrar_aparelho($1, $2) r', [`ap-${id.slice(0, 4)}-${i}-xxxx`, `Teste ${i}`]))[0].r);
    for (let i = 0; i < 4; i++) await reg(A, i);
    const quintoA = await reg(A, 4);
    conferir('conta comum: 5º aparelho recebe limite com a lista de 4', quintoA.ok === false && quintoA.motivo === 'limite' && quintoA.aparelhos.length === 4);
    let todosAdm = true;
    for (let i = 0; i < 6; i++) todosAdm = todosAdm && (await reg(ADM, i)).ok === true;
    conferir('admin: 6 aparelhos entram (sem limite)', todosAdm);

    log('bucket:');
    const b = await q(`select public, allowed_mime_types from storage.buckets where id = 'produtos'`);
    conferir('bucket produtos existe e é privado', b.length === 1 && b[0].public === false);
    conferir('anon não lista storage.objects do bucket', (await como(A, sess[A][0], () => q(`select 1 from storage.objects where bucket_id = 'produtos'`)).catch(() => [])).length === 0);
  } catch (e) {
    falhas++; log(`ERRO no ensaio: ${e.message}`);
  } finally {
    await c.query('rollback');
    const r = await q("select (select count(*) from auth.users where email like 'ensaio+%')::int u, to_regprocedure('public.meus_produtos()') f");
    log(`ROLLBACK feito. Depois do ensaio: usuários de ensaio = ${r[0].u}, meus_produtos = ${r[0].f || 'não existe (ok, não aplicada)'}`);
    await c.end();
  }
  log(`\n${ok} ok · ${falhas} falha(s)`);
  return { ok, falhas };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { falhas } = await ensaiar();
  process.exit(falhas ? 1 : 0);
}
