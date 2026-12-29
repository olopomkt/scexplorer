// Ensaio das migrations 011 (estado_vitrine + estado_app) e 012 (fecha a leitura direta do `estado`) no banco REAL,
// numa transação que termina em ROLLBACK. Nada fica gravado.
// Uso: node --env-file=.env scripts/ensaiar-estado.mjs
// Prova a regra nos dois sentidos, como a API do Supabase faz (set local role + request.jwt.claims):
//   anônimo: vitrine ok (só a amostra) · estado_app negado · tabela aberta ANTES da 012 e fechada DEPOIS;
//   logado SEM passe: estado_app negado · logado COM passe (compra de teste) e admin: estado_app completo.
// Também confere que o service_role (coletor) segue lendo e gravando a tabela depois da 012.
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
// MUTANTE=1 tira a trava do passe da estado_app: o ensaio TEM de falhar (prova de que ele pega o erro).
const m011Txt = await readFile(join(pasta, '011_estado_fontes_protegidas.sql'), 'utf8');
const m011 = process.env.MUTANTE === '1' ? m011Txt.replace('if not coalesce(public.tem_acesso(), false) then', 'if false then') : m011Txt;
if (process.env.MUTANTE === '1' && m011 === m011Txt) throw new Error('mutante não aplicado');
const m012 = await readFile(join(pasta, '012_estado_fechar_leitura.sql'), 'utf8');
const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
let ok = 0, falhas = 0;
const conferir = (nome, cond, extra = '') => { if (cond) { ok++; console.log(`  ok  ${nome}`); } else { falhas++; console.log(`  FALHOU  ${nome} ${extra}`); } };
const q = async (s, v) => (await c.query(s, v)).rows;

// Roda `sql` como o papel da API (anon ou authenticated com o sub dado). Devolve { linhas } ou { erro: código }.
async function como(papel, sub, sql) {
  await c.query('savepoint como');
  try {
    const claims = JSON.stringify(sub ? { sub, role: papel, ...(SESSAO[sub] ? { session_id: SESSAO[sub] } : {}) } : { role: papel });
    await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`, [claims, papel]);
    const linhas = await q(sql);
    await c.query('rollback to savepoint como');
    return { linhas };
  } catch (e) {
    await c.query('rollback to savepoint como');
    return { erro: e.code || e.message };
  } finally { await c.query('release savepoint como').catch(() => {}); }
}

const SESSAO = {}; // sub → session_id do JWT simulado (lugar em aparelhos, migration 013)
const CAMPOS_INTERNOS = ['falhas', 'push_enviados', 'push_adiados', 'push_dia', 'push_perfil', 'cambio_tentado_em'];

await c.connect();
await c.query('begin');
try {
  const comPasse = randomUUID(), semPasse = randomUUID();
  const emailCom = `ensaio-estado-${comPasse.slice(0, 8)}@example.com`;
  await q(`insert into auth.users (id, aud, role, email, email_confirmed_at, raw_app_meta_data) values
    ($1, 'authenticated', 'authenticated', $2, now(), '{}'), ($3, 'authenticated', 'authenticated', $4, now(), '{}')`,
  [comPasse, emailCom, semPasse, `ensaio-estado-${semPasse.slice(0, 8)}@example.com`]);
  await q(`insert into public.compras (stripe_session_id, email, plano, chegada, acesso_de, acesso_ate, moeda, valor_total, modo, teste)
    values ('cs_test_ensaio_estado', $1, 'pase-7', current_date, now() - interval '1 day', now() + interval '6 days', 'usd', 0, 'test', true)`, [emailCom]);
  // desde a 013 o passe só vale na sessão que ocupa um lugar em aparelhos: a conta com passe tem 1 sessão registrada
  for (const [uid, s] of [[comPasse, SESSAO[comPasse] = randomUUID()], [semPasse, SESSAO[semPasse] = randomUUID()]]) {
    await q('insert into auth.sessions (id, user_id, created_at, updated_at) values ($1, $2, now(), now())', [s, uid]);
    await q(`insert into public.aparelhos (user_id, aparelho, nome, sessao) values ($1, $2, 'ensaio', $3)`, [uid, `ensaio-${s.slice(0, 8)}`, s]);
  }
  const admin = (await q(`select id from auth.users where raw_app_meta_data ->> 'role' = 'admin' limit 1`))[0]?.id;

  const ja012 = (await q("select 1 from public._migrations where nome = '012_estado_fechar_leitura.sql'")).length > 0;
  const antes = await como('anon', null, 'select count(*)::int n from public.estado');
  if (ja012) conferir('012 já aplicada (16/12): anônimo já NÃO lê a tabela estado', antes.erro === '42501', JSON.stringify(antes));
  else conferir('ANTES da 012: anônimo lê a tabela estado (o problema)', antes.linhas?.[0]?.n === 1, JSON.stringify(antes));

  await c.query(m011);
  await c.query('savepoint id'); await c.query(m011); await c.query('release savepoint id');
  conferir('011 idempotente (2ª execução sem erro)', true);

  const vit = await como('anon', null, 'select * from public.estado_vitrine()');
  const v = vit.linhas?.[0];
  conferir('anônimo: estado_vitrine devolve a amostra', !!v && typeof v.at === 'string' && Array.isArray(v.avisos) && Array.isArray(v.trechos), JSON.stringify(vit).slice(0, 200));
  conferir('vitrine só tem ponte e sc401, só id + atraso_min', (v?.trechos || []).every((t) => ['ponte', 'sc401'].includes(t.id) && Object.keys(t).sort().join() === 'atraso_min,id'), JSON.stringify(v?.trechos));
  conferir('vitrine: avisos só com início e fim', (v?.avisos || []).every((a) => Object.keys(a).sort().join() === 'fim,inicio'), JSON.stringify(v?.avisos).slice(0, 200));
  conferir('vitrine pesa menos de 2 KB', JSON.stringify(v || {}).length < 2048, String(JSON.stringify(v || {}).length));

  const anonApp = await como('anon', null, 'select public.estado_app() d');
  conferir('anônimo: estado_app negado (42501)', anonApp.erro === '42501', JSON.stringify(anonApp).slice(0, 120));
  const sem = await como('authenticated', semPasse, 'select public.estado_app() d');
  conferir('logado SEM passe: estado_app negado (42501)', sem.erro === '42501', JSON.stringify(sem).slice(0, 120));
  const com = await como('authenticated', comPasse, 'select public.estado_app() d');
  const d = com.linhas?.[0]?.d;
  conferir('logado COM passe (compra de teste): estado_app completo', !!d?.clima && !!d?.transito && !!d?.atualizado, JSON.stringify(com).slice(0, 160));
  conferir('estado_app sem os campos internos do coletor', d && CAMPOS_INTERNOS.every((k) => !(k in d)), Object.keys(d || {}).join(','));
  if (admin) {
    const ad = await como('authenticated', admin, 'select public.estado_app() d');
    conferir('admin: estado_app completo', !!ad.linhas?.[0]?.d?.clima, JSON.stringify(ad).slice(0, 120));
  }
  await q(`update public.compras set acesso_ate = now() - interval '1 minute', acesso_de = now() - interval '8 days' where stripe_session_id = 'cs_test_ensaio_estado'`);
  const venc = await como('authenticated', comPasse, 'select public.estado_app() d');
  conferir('passe VENCIDO: estado_app negado', venc.erro === '42501', JSON.stringify(venc).slice(0, 120));

  await c.query(m012);
  await c.query('savepoint id2'); await c.query(m012); await c.query('release savepoint id2');
  conferir('012 idempotente (2ª execução sem erro)', true);
  const depoisAnon = await como('anon', null, 'select count(*)::int n from public.estado');
  conferir('DEPOIS da 012: anônimo NÃO lê a tabela estado (42501)', depoisAnon.erro === '42501', JSON.stringify(depoisAnon));
  const depoisAuth = await como('authenticated', semPasse, 'select count(*)::int n from public.estado');
  conferir('DEPOIS da 012: logado NÃO lê a tabela estado (42501)', depoisAuth.erro === '42501', JSON.stringify(depoisAuth));
  const vit2 = await como('anon', null, 'select * from public.estado_vitrine()');
  conferir('DEPOIS da 012: vitrine segue respondendo ao anônimo', !!vit2.linhas?.[0]?.at, JSON.stringify(vit2).slice(0, 120));
  await q(`update public.compras set acesso_ate = now() + interval '6 days', acesso_de = now() - interval '1 day' where stripe_session_id = 'cs_test_ensaio_estado'`);
  const com2 = await como('authenticated', comPasse, 'select public.estado_app() d');
  conferir('DEPOIS da 012: com passe segue completo', !!com2.linhas?.[0]?.d?.clima, JSON.stringify(com2).slice(0, 120));
  const srv = await como('service_role', null, `select count(*)::int n from public.estado`);
  const srvGrava = await como('service_role', null, `update public.estado set atualizado_em = atualizado_em where id = 1 returning id`);
  conferir('DEPOIS da 012: service_role (coletor) lê e grava', srv.linhas?.[0]?.n === 1 && srvGrava.linhas?.length === 1, JSON.stringify({ srv, srvGrava }));
} catch (e) { falhas++; console.log('ERRO', e.message); } finally { await c.query('rollback'); await c.end(); }
console.log(`\nensaio estado (011 + 012): ${ok} ok · ${falhas} falha(s) · ROLLBACK (nada gravado)`);
process.exit(falhas ? 1 : 0);
