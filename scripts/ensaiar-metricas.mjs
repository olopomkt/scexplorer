// Ensaio da migration 009 (métricas) no banco REAL, numa transação que termina em ROLLBACK. Nada fica gravado.
// Uso: node --env-file=.env scripts/ensaiar-metricas.mjs [--json saida.json]
// Cria 2 usuários de mentira, simula o JWT de cada um e confere: RLS do perfil e da pesquisa (só o próprio, nunca o
// do outro), CHECKs (país fora da lista, idade 121, NPS 11, estrelas 0, cidade inventada), 1 pesquisa por temporada,
// anon sem acesso, metricas_planilha() só para service_role e o cruzamento venda × carrinho × perfil × pesquisa
// (carrinho recuperado em 7 dias, cupom do funil, e-mail mascarado, id pseudônimo = hash do fluxo n8n).
// --json grava a saída de metricas_planilha() do cenário (para o harness do fluxo de sincronização).
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, createHash } from 'node:crypto';
import pg from 'pg';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
const iJson = process.argv.indexOf('--json');
const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
let ok = 0, falhas = 0;
const conferir = (nome, cond, extra = '') => { if (cond) { ok++; console.log(`  ok  ${nome}`); } else { falhas++; console.log(`  FALHOU  ${nome} ${extra}`); } };
const q = async (s, v) => (await c.query(s, v)).rows;
const jwt = (uid) => JSON.stringify({ sub: uid, role: 'authenticated' });
async function como(uid, sql, v) { // roda como o usuário; devolve { linhas } ou { erro }
  await c.query('savepoint p');
  try {
    await c.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [jwt(uid)]);
    const r = await c.query(sql, v);
    await c.query('reset role'); await c.query('release savepoint p');
    return { linhas: r.rows, n: r.rowCount };
  } catch (e) { await c.query('rollback to savepoint p'); await c.query('reset role'); return { erro: e.message }; }
}
async function comoPapel(papel, sql, v) {
  await c.query('savepoint r');
  try { await c.query(`set local role ${papel}`); const r = await c.query(sql, v); await c.query('reset role'); await c.query('release savepoint r'); return { linhas: r.rows }; }
  catch (e) { await c.query('rollback to savepoint r'); await c.query('reset role'); return { erro: e.message }; }
}
const hash = (e) => createHash('sha256').update(e.trim().toLowerCase()).digest('hex').slice(0, 32);

await c.connect();
await c.query('begin');
try {
  const ja = await q("select 1 from public._migrations where nome = '009_metricas.sql'");
  if (ja.length) console.log('(009 já aplicada: ensaio roda sobre ela)');
  else { await c.query(await readFile(join(pasta, '009_metricas.sql'), 'utf8')); console.log('009 executada dentro da transação'); }
  // a 009 roda 2x sem erro (idempotente: if not exists / drop policy if exists / or replace)
  await c.query('savepoint id'); await c.query(await readFile(join(pasta, '009_metricas.sql'), 'utf8')); await c.query('release savepoint id');
  conferir('009 idempotente (2ª execução sem erro)', true);

  const A = randomUUID(), B = randomUUID();
  const emailA = `ensaio+a-${A.slice(0, 6)}@scexplorer.online`, emailB = `ensaio+b-${B.slice(0, 6)}@scexplorer.online`;
  for (const [id, em] of [[A, emailA], [B, emailB]]) {
    await q(`insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
             values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2, now(), '{}'::jsonb, '{}'::jsonb, now(), now())`, [id, em]);
  }

  // ── perfil ──
  let r = await como(A, "insert into public.perfil_usuario (pais, idade, genero, idioma) values ('AR', 34, 'mulher', 'es') returning user_id");
  conferir('A grava o próprio perfil (user_id = auth.uid() por padrão)', r.linhas?.[0]?.user_id === A, r.erro);
  r = await como(B, 'insert into public.perfil_usuario (user_id, pais) values ($1, $2)', [A, 'BR']);
  conferir('B NÃO grava perfil em nome de A', !!r.erro, JSON.stringify(r));
  r = await como(B, 'select * from public.perfil_usuario');
  conferir('B não lê o perfil de A', r.linhas && r.linhas.length === 0, JSON.stringify(r));
  r = await como(B, 'update public.perfil_usuario set pais = $1 where user_id = $2', ['CL', A]);
  conferir('B não muda o perfil de A (0 linhas)', r.n === 0, JSON.stringify(r));
  r = await como(B, 'delete from public.perfil_usuario where user_id = $1', [A]);
  conferir('B não apaga o perfil de A (0 linhas)', r.n === 0, JSON.stringify(r));
  for (const [rot, sql] of [['país fora da lista', "insert into public.perfil_usuario (pais) values ('US')"], ['idade 121', 'insert into public.perfil_usuario (idade) values (121)'], ['idade -1', 'insert into public.perfil_usuario (idade) values (-1)'], ['gênero inventado', "insert into public.perfil_usuario (genero) values ('x')"]]) {
    r = await como(B, sql); conferir(`CHECK recusa ${rot}`, !!r.erro && /check/i.test(r.erro), JSON.stringify(r));
  }
  r = await como(B, "insert into public.perfil_usuario (pais, idade, genero) values ('OUTRO', null, 'nao_dizer') returning pais");
  conferir("B grava OUTRO + idade vazia + 'nao_dizer'", r.linhas?.[0]?.pais === 'OUTRO', r.erro);
  const t0 = (await q('select atualizado_em from public.perfil_usuario where user_id = $1', [A]))[0].atualizado_em;
  await q("select pg_sleep(0.05)");
  r = await como(A, "update public.perfil_usuario set idade = 35 returning atualizado_em");
  conferir('A corrige a idade e o atualizado_em anda (gatilho)', r.linhas?.[0] && new Date(r.linhas[0].atualizado_em) >= new Date(t0), r.erro);

  // ── pesquisa ──
  const resp = (u, extra = '') => como(u, `insert into public.pesquisa_temporada (temporada, cidade_mais_ficou, cidade_mais_gostou, melhor_praia, melhor_praia_nome, cidade_mais_divertida, ajuda, nps, estrelas, idioma)
    values ('2026-27', 'floripa', 'gcr', 'jurere', 'Jurerê Internacional', 'floripa', 'muito', 10, 5, 'es') ${extra} returning id, user_id`);
  r = await resp(A);
  conferir('A responde a pesquisa', r.linhas?.[0]?.user_id === A, r.erro);
  r = await resp(A);
  conferir('A não responde 2x a mesma temporada (UNIQUE)', !!r.erro && /duplicate|unique/i.test(r.erro), JSON.stringify(r));
  r = await resp(A, 'on conflict (user_id, temporada) do update set nps = 9');
  conferir('A corrige a própria resposta (upsert)', r.linhas?.length === 1, r.erro);
  r = await como(B, 'select * from public.pesquisa_temporada');
  conferir('B não lê a pesquisa de A', r.linhas && r.linhas.length === 0, JSON.stringify(r));
  r = await como(B, "insert into public.pesquisa_temporada (user_id, temporada, ajuda, nps, estrelas) values ($1, '2025-26', 'nada', 0, 1)", [A]);
  conferir('B não grava pesquisa em nome de A', !!r.erro, JSON.stringify(r));
  for (const [rot, campos] of [['NPS 11', "ajuda, nps, estrelas) values ('2026-27', 'nada', 11, 3"], ['estrelas 0', "ajuda, nps, estrelas) values ('2026-27', 'nada', 5, 0"], ['estrelas 6', "ajuda, nps, estrelas) values ('2026-27', 'nada', 5, 6"],
    ['ajuda inventada', "ajuda, nps, estrelas) values ('2026-27', 'mais', 5, 3"], ['temporada mal escrita', "ajuda, nps, estrelas) values ('2026', 'nada', 5, 3"]]) {
    r = await como(B, `insert into public.pesquisa_temporada (temporada, ${campos})`); conferir(`CHECK recusa ${rot}`, !!r.erro && /check/i.test(r.erro), JSON.stringify(r));
  }
  r = await como(B, "insert into public.pesquisa_temporada (temporada, cidade_mais_ficou, ajuda, nps, estrelas) values ('2026-27', 'buenos-aires', 'nada', 5, 3)");
  conferir('CHECK recusa cidade fora das 5', !!r.erro && /check/i.test(r.erro), JSON.stringify(r));
  r = await como(B, "insert into public.pesquisa_temporada (temporada, melhor_praia, ajuda, nps, estrelas) values ('2026-27', 'jurere', 'nada', 5, 3)");
  conferir('CHECK recusa praia sem o nome', !!r.erro && /check/i.test(r.erro), JSON.stringify(r));
  r = await como(B, "insert into public.pesquisa_temporada (temporada, cidade_mais_ficou, cidade_mais_gostou, melhor_praia, melhor_praia_nome, cidade_mais_divertida, ajuda, nps, estrelas, idioma) values ('2026-27', 'palhoca', 'palhoca', 'guarda-do-embau', 'Guarda do Embaú', 'saojose', 'pouco', 4, 3, 'pt') returning id");
  conferir('B responde a própria pesquisa (detrator)', r.linhas?.length === 1, r.erro);

  // ── anon e o que é só do servidor ──
  r = await comoPapel('anon', 'select * from public.perfil_usuario');
  conferir('anon não lê perfil_usuario', !!r.erro, JSON.stringify(r));
  r = await comoPapel('anon', 'select * from public.pesquisa_temporada');
  conferir('anon não lê pesquisa_temporada', !!r.erro, JSON.stringify(r));
  r = await como(A, 'select * from public.metricas_checkout');
  conferir('usuário logado não lê metricas_checkout', !!r.erro, JSON.stringify(r));
  r = await como(A, 'select public.metricas_planilha()');
  conferir('usuário logado não executa metricas_planilha()', !!r.erro, JSON.stringify(r));
  r = await comoPapel('anon', 'select public.metricas_planilha()');
  conferir('anon não executa metricas_planilha()', !!r.erro, JSON.stringify(r));

  // ── cenário de vendas e carrinhos (A comprou pelo funil; um carrinho de C ficou sem recuperar) ──
  const ag = Date.now();
  const iso = (h) => new Date(ag + h * 3600e3).toISOString();
  await q(`insert into public.compras (stripe_session_id, email, nome, pais, plano, chegada, acesso_de, acesso_ate, guias, idioma, moeda, valor_total, valor_desconto, status, modo, teste, pago_em, codigo_promocional)
           values ('cs_test_ensaioA1', $1, 'Ana Ensaio', 'AR', 'pase-14', current_date, now(), now() + interval '14 days', '{guia-playa}', 'es', 'usd', 3600, 360, 'paga', 'test', false, $2, 'promo_ensaio')`, [emailA, iso(-1)]);
  await q(`insert into public.compras_extras (stripe_session_id, produto, comprado, origem, canal, email, idioma, moeda, valor_total, status, modo, pago_em)
           values ('cs_test_ensaioB1', 'noche', 'noche', 'extra', 'app', $1, 'pt', 'brl', 1990, 'paga', 'test', $2)`, [emailB, iso(-2)]);
  const ins = (s) => q(`insert into public.metricas_checkout (stripe_session_id, tipo, status, sessao_criada_em, evento_em, email_hash, email_mascarado, nome, plano, extras, valor_total, desconto, moeda, forma_pagamento, cupom, pais_cobranca, idioma, canal, origem, funil, recuperou_sessao, recuperou_cupom, teste, modo)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
    on conflict (stripe_session_id) do update set forma_pagamento = excluded.forma_pagamento`, s);
  await ins(['cs_test_ensaioCarA', 'abandono', 'expirada', iso(-30), iso(-6), hash(emailA), 'en***@x', null, 'pase-14', ['guia-playa'], 4000, 0, 'usd', null, null, null, 'es', 'landing', null, 'entrou', null, null, false, 'test']);
  await ins(['cs_test_ensaioA1', 'venda', 'paga', iso(-2), iso(-1), hash(emailA), 'en***@x', 'Ana Ensaio', 'pase-14', ['guia-playa'], 3600, 360, 'usd', 'card', 'promo_ensaio', 'AR', 'es', 'landing', 'utm: meta / cpc / verao', null, 'cs_test_ensaioCarA', true, false, 'test']);
  await ins(['cs_test_ensaioA1', 'venda', 'paga', iso(-2), iso(-1), hash(emailA), 'en***@x', 'Ana Ensaio', 'pase-14', ['guia-playa'], 3600, 360, 'usd', 'card', 'promo_ensaio', 'AR', 'es', 'landing', 'utm: meta / cpc / verao', null, 'cs_test_ensaioCarA', true, false, 'test']); // reenvio do Stripe
  await ins(['cs_test_ensaioCarC', 'abandono', 'expirada', iso(-50), iso(-26), hash('ensaio+c@scexplorer.online'), 'en***@scexplorer.online', null, 'pase-7', [], 1900, 0, 'usd', null, null, null, 'en', 'landing', null, 'sem_consentimento', null, null, false, 'test']);
  conferir('reenvio do mesmo evento não duplica (upsert por sessão)', (await q("select count(*)::int n from public.metricas_checkout where stripe_session_id = 'cs_test_ensaioA1'"))[0].n === 1);

  r = await comoPapel('service_role', 'select public.metricas_planilha() j');
  conferir('service_role executa metricas_planilha()', !r.erro, r.erro);
  const j = r.linhas?.[0]?.j || {};
  const so = (l) => (l || []).filter((x) => String(x.sessao || '').includes('ensaio') || String(x.email || '').startsWith('en***@scexplorer') || ['Ana Ensaio'].includes(x.nome) || (x.id && [hash(emailA), hash(emailB)].some((h) => h.startsWith(x.id))));
  const vendas = so(j.vendas), carr = so(j.carrinhos), pesq = so(j.pesquisa), perf = so(j.perfis);
  const vA = vendas.find((v) => v.sessao === 'cs_test_ensaioA1'), vB = vendas.find((v) => v.sessao === 'cs_test_ensaioB1');
  conferir('venda de passe: 1 linha (compras + n8n cruzados), com forma de pagamento e origem do n8n', vendas.filter((v) => v.sessao === 'cs_test_ensaioA1').length === 1 && vA?.forma_pagamento === 'card' && vA?.origem === 'utm: meta / cpc / verao', JSON.stringify(vA));
  conferir('venda de passe: pacote, order bump, valor e moeda', vA?.pacote === 'pase-14' && JSON.stringify(vA?.itens) === '["guia-playa"]' && vA?.eh_passe === true && vA?.valor_total === 3600 && vA?.moeda === 'USD', JSON.stringify(vA));
  conferir('venda: e-mail MASCARADO e id = 12 primeiros do hash do fluxo', vA?.email === emailA.slice(0, 2) + '***@scexplorer.online' && vA?.id === hash(emailA).slice(0, 12), JSON.stringify([vA?.email, vA?.id]));
  conferir('venda: país/idade/gênero vêm do perfil da conta', vA?.pais === 'AR' && vA?.idade === 35 && vA?.genero === 'mulher', JSON.stringify(vA));
  conferir('venda: recuperada do carrinho', vA?.recuperada === true, JSON.stringify(vA));
  conferir('guia avulsa (compras_extras, sem n8n): pacote guia, canal app, R$', vB?.pacote === 'guia' && vB?.canal === 'app' && vB?.moeda === 'BRL' && JSON.stringify(vB?.itens) === '["noche"]' && vB?.eh_passe === false, JSON.stringify(vB));
  const cA = carr.find((x) => x.sessao === 'cs_test_ensaioCarA'), cC = carr.find((x) => x.sessao === 'cs_test_ensaioCarC');
  conferir('carrinho de A: recuperado, com cupom e valor recuperado', cA?.recuperado === true && cA?.cupom_usado === true && cA?.valor_recuperado === 3600, JSON.stringify(cA));
  conferir('carrinho de C: não recuperado, motivo do funil', cC?.recuperado === false && cC?.funil === 'sem_consentimento' && cC?.cupom_usado === false, JSON.stringify(cC));
  const pA = pesq.find((x) => x.id === hash(emailA).slice(0, 12)), pB = pesq.find((x) => x.id === hash(emailB).slice(0, 12));
  conferir('pesquisa de A: nome da compra, praia pelo nome, NPS corrigido, pacote do último passe', pA?.nome === 'Ana Ensaio' && pA?.melhor_praia === 'Jurerê Internacional' && pA?.nps === 9 && pA?.pacote === 'pase-14' && pA?.pais === 'AR', JSON.stringify(pA));
  conferir('pesquisa de B: sem passe (pacote vazio), perfil OUTRO', pB && pB.pacote === null && pB.pais === 'OUTRO' && pB.genero === 'nao_dizer', JSON.stringify(pB));
  const fA = perf.find((x) => x.id === hash(emailA).slice(0, 12));
  conferir('perfil de A: primeira compra e "respondeu a pesquisa"', fA?.primeira_compra && fA?.respondeu_pesquisa === true && fA?.idade === 35, JSON.stringify(fA));
  conferir('nenhum e-mail inteiro na saída da planilha', !JSON.stringify(j).includes(emailA) && !JSON.stringify(j).includes(emailB));

  // ── LGPD: excluir a conta apaga perfil e pesquisa (cascade) ──
  await q('delete from auth.users where id = $1', [B]);
  const sobra = await q('select (select count(*) from public.perfil_usuario where user_id = $1)::int p, (select count(*) from public.pesquisa_temporada where user_id = $1)::int q', [B]);
  conferir('excluir a conta apaga perfil e pesquisa', sobra[0].p === 0 && sobra[0].q === 0, JSON.stringify(sobra));

  if (iJson > -1) {
    await writeFile(process.argv[iJson + 1], JSON.stringify({ vendas, carrinhos: carr, pesquisa: pesq, perfis: perf, gerado_em: j.gerado_em }, null, 1));
    console.log(`(cenário gravado em ${process.argv[iJson + 1]})`);
  }
} catch (e) {
  falhas++; console.error('ERRO', e.message);
} finally {
  await c.query('rollback');
  const resto = await q("select (select count(*) from auth.users where email like 'ensaio+%')::int u, to_regclass('public.perfil_usuario') t");
  console.log(`ROLLBACK feito · sobrou: usuários de ensaio=${resto[0].u}, tabela perfil_usuario=${resto[0].t ?? 'não existe'}`);
  await c.end();
}
console.log(`\n${ok} ok · ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
