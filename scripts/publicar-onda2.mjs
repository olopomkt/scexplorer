// Publicação da Onda 2 no Supabase de PRODUÇÃO. ⛔ Só roda com o ok do dono.
// Uso:  node --env-file=.env scripts/publicar-onda2.mjs --seco   (só ensaia e mostra o que faria; nada grava)
//       node --env-file=.env scripts/publicar-onda2.mjs          (ensaia; se passar, aplica e sobe tudo)
//
// Passos:
//  1. Ensaio de TODAS as migrations pendentes (003 → 005 → 006 → 007) numa transação com ROLLBACK + 20 conferências.
//     Qualquer falha para aqui, sem gravar nada.
//  2. Aplica as pendentes em ordem, cada uma na sua transação, registrando em public._migrations.
//  3. Sobe os guias que existirem em D:\INFOPRODUTOS\SC Explorer\PRODUTOS\<id>\<id>-<lang>.html para o bucket privado
//     `produtos` (criado pela 007), substituindo a versão anterior.
//  4. Conta admin (admin@scexplorer.online): cria se faltar (senha provisória SÓ no arquivo local) ou garante o papel.
//  5. Resumo. Depois: commit vazio com [deploy] no título + push (ver CHECKPOINT.md).
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { ensaiar } from './ensaiar-onda2.mjs';
import { criarAdmin } from './criar-admin.mjs';

const seco = process.argv.includes('--seco');
const PRODUTOS = process.env.SCE_PRODUTOS_DIR || 'D:/INFOPRODUTOS/SC Explorer/PRODUTOS';
const GUIAS = ['guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche'];
const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
const E = process.env;
for (const k of ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY']) if (!(E[k] || '').trim()) { console.error(`falta ${k} no .env`); process.exit(1); }
const resumo = { migrations: [], guias: [], faltando: [], admin: null };

console.log(`\n== 1/4 ensaio (ROLLBACK) ==`);
const { falhas } = await ensaiar({ log: (m) => console.log(m) });
if (falhas) { console.error('\nEnsaio FALHOU: nada foi aplicado.'); process.exit(1); }

console.log(`\n== 2/4 migrations ${seco ? '(seco: só lista)' : ''} ==`);
const c = new pg.Client({ connectionString: E.DATABASE_URL.trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
await c.connect();
try {
  const feitas = new Set((await c.query('select nome from public._migrations')).rows.map((r) => r.nome));
  for (const f of (await readdir(pasta)).filter((x) => x.endsWith('.sql')).sort()) {
    if (feitas.has(f)) continue;
    if (seco) { console.log(`  aplicaria: ${f}`); resumo.migrations.push(`${f} (seco)`); continue; }
    await c.query('begin');
    try {
      await c.query(await readFile(join(pasta, f), 'utf8'));
      await c.query('insert into public._migrations (nome) values ($1)', [f]);
      await c.query('commit');
      console.log(`  aplicada: ${f}`); resumo.migrations.push(f);
    } catch (e) { await c.query('rollback'); console.error(`  FALHOU ${f}: ${e.message}`); process.exit(1); }
  }
  if (!seco && resumo.migrations.length) await c.query("notify pgrst, 'reload schema'");
  if (!resumo.migrations.length) console.log('  nada pendente');
} finally { await c.end(); }

console.log(`\n== 3/4 guias para o bucket privado "produtos" ==`);
const base = E.SUPABASE_URL.trim().replace(/\/$/, ''), chave = E.SUPABASE_SECRET_KEY.trim();
for (const id of GUIAS) { // desde 10/12: 1 arquivo por guia com es/pt/en (<id>/<id>.html); ver também scripts/subir-guias.mjs
  const arq = join(PRODUTOS, id, `${id}.html`);
  if (!existsSync(arq)) { resumo.faltando.push(id); continue; }
  if (seco) { resumo.guias.push(`${id} (seco)`); continue; }
  const r = await fetch(`${base}/storage/v1/object/produtos/${id}/${id}.html`, {
    method: 'POST', body: await readFile(arq), signal: AbortSignal.timeout(30000),
    headers: { apikey: chave, authorization: `Bearer ${chave}`, 'content-type': 'text/html', 'x-upsert': 'true', 'cache-control': 'no-cache' },
  });
  if (!r.ok) { console.error(`  FALHOU ${id}: ${r.status} ${(await r.text()).slice(0, 120)}`); process.exit(1); }
  resumo.guias.push(id);
}
console.log(`  ${seco ? 'subiria' : 'subiram'}: ${resumo.guias.length} · faltam: ${resumo.faltando.length}`);

console.log(`\n== 4/4 conta admin ==`);
if (seco) { console.log('  (seco) criaria admin@scexplorer.online se faltar, ou garantiria o papel admin'); resumo.admin = 'seco'; }
else { const a = await criarAdmin({ E }); resumo.admin = a.criada ? 'criada (senha no arquivo local)' : 'já existia (papel garantido)'; }

console.log(`\n== RESUMO ${seco ? '(SECO: nada gravado)' : ''} ==`);
console.log(`  migrations: ${resumo.migrations.join(', ') || 'nenhuma pendente'}`);
console.log(`  guias no bucket: ${resumo.guias.length} arquivo(s)`);
if (resumo.faltando.length) console.log(`  guias ainda sem arquivo: ${resumo.faltando.join(', ')}`);
console.log(`  admin: ${resumo.admin}`);
console.log(`\nPróximo: git commit --allow-empty -m "Publicar Onda 2 do app [deploy]" && git push  (ver CHECKPOINT.md)`);
