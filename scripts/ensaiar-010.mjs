// Ensaio da migration 010 (id pseudônimo de quem não tem e-mail) no banco REAL, numa transação que termina em
// ROLLBACK. Nada fica gravado. Uso: node --env-file=.env scripts/ensaiar-010.mjs
// Monta 1 venda que só o fluxo n8n viu (metricas_checkout, sem linha em compras) + o carrinho abandonado da mesma
// pessoa no dia anterior, e lê metricas_planilha() ANTES e DEPOIS da 010: antes o id é o hash de '' e o carrinho não
// aparece recuperado; depois o id é o hash do e-mail e o carrinho aparece recuperado.
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import pg from 'pg';

const arq = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations', '010_metricas_hash_vazio.sql');
const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
let ok = 0, falhas = 0;
const conferir = (nome, cond, extra = '') => { if (cond) { ok++; console.log(`  ok  ${nome}`); } else { falhas++; console.log(`  FALHOU  ${nome} ${extra}`); } };
const q = async (s, v) => (await c.query(s, v)).rows;
const hash = (e) => createHash('sha256').update(e.trim().toLowerCase()).digest('hex').slice(0, 32);
const VAZIO = hash('').slice(0, 12);

await c.connect();
await c.query('begin');
try {
  const email = 'ensaio-010@scexplorer.online', h = hash(email);
  await q(`insert into public.metricas_checkout (stripe_session_id, tipo, status, sessao_criada_em, evento_em, email_hash, email_mascarado, plano, valor_total, moeda, teste, modo)
           values ('cs_test_ensaio010carrinho', 'abandono', 'expirada', now() - interval '2 days', now() - interval '1 day', $1, 'en***@scexplorer.online', 'pase-7', 1900, 'usd', true, 'test'),
                  ('cs_test_ensaio010venda', 'venda', 'paga', now() - interval '1 hour', now(), $1, 'en***@scexplorer.online', 'pase-7', 1900, 'usd', true, 'test')`, [h]);
  const ler = async () => {
    const j = (await q('select public.metricas_planilha() j'))[0].j;
    return { v: j.vendas.find((x) => x.sessao === 'cs_test_ensaio010venda'), cr: j.carrinhos.find((x) => x.sessao === 'cs_test_ensaio010carrinho') };
  };

  const antes = await ler();
  console.log(`antes da 010: id da venda = ${antes.v?.id} · carrinho recuperado = ${antes.cr?.recuperado}`);
  const jaAplicada = (await q("select 1 from public._migrations where nome = '010_metricas_hash_vazio.sql'")).length > 0;
  if (!jaAplicada) conferir('sem a 010 o erro aparece (id = hash de vazio, carrinho não recuperado)', antes.v?.id === VAZIO && antes.cr?.recuperado === false, JSON.stringify(antes));

  await c.query(await readFile(arq, 'utf8'));
  await c.query('savepoint id'); await c.query(await readFile(arq, 'utf8')); await c.query('release savepoint id');
  conferir('010 idempotente (2ª execução sem erro)', true);

  const f = (await q(`select interno.hash_email(null) a, interno.hash_email('   ') b, interno.hash_email('  Ensaio-010@SCExplorer.online ') c`))[0];
  conferir('hash_email(NULL) e em branco → NULL', f.a === null && f.b === null, JSON.stringify(f));
  conferir('hash_email de e-mail preenchido = hash do fluxo n8n (trim + minúsculas)', f.c === h, f.c);

  const depois = await ler();
  console.log(`depois da 010: id da venda = ${depois.v?.id} · carrinho recuperado = ${depois.cr?.recuperado}`);
  conferir('venda só do n8n usa o hash gravado pelo n8n', depois.v?.id === h.slice(0, 12), JSON.stringify(depois.v));
  conferir('carrinho da mesma pessoa aparece recuperado', depois.cr?.recuperado === true && depois.cr?.valor_recuperado === 1900, JSON.stringify(depois.cr));
  conferir('e-mail segue mascarado', /\*\*\*@/.test(depois.v?.email || ''), depois.v?.email);

  const acl = (await q(`select has_function_privilege('anon', 'interno.hash_email(text)', 'execute') a, has_function_privilege('authenticated', 'interno.hash_email(text)', 'execute') b,
    has_function_privilege('anon', 'public.metricas_planilha()', 'execute') c, has_function_privilege('authenticated', 'public.metricas_planilha()', 'execute') d`))[0];
  conferir('anon/authenticated seguem sem executar hash_email e metricas_planilha', !acl.a && !acl.b && !acl.c && !acl.d, JSON.stringify(acl));
} catch (e) { falhas++; console.log('ERRO', e.message); } finally { await c.query('rollback'); await c.end(); }
console.log(`\nensaio 010: ${ok} ok · ${falhas} falha(s) · ROLLBACK (nada gravado)`);
process.exit(falhas ? 1 : 0);
