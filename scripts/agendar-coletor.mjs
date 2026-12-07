// Agendamento do coletor no Supabase (pg_cron + pg_net, migration 004). Nunca imprime o segredo.
// Uso: npm run agendar                       mostra o estado (URL, segredo no Vault, job, últimas chamadas)
//      npm run agendar -- --segredo          grava o CRON_SECRET do .env no Vault (nome coletor_cron_secret)
//      npm run agendar -- --url https://app.scexplorer.online   troca a URL base do app (sem /api)
//      npm run agendar -- --url ''           limpa a URL (o job passa a não chamar nada)
//      npm run agendar -- --testar           dispara 1 rodada agora e espera a resposta (gasta cota da TomTom)
// Lê DATABASE_URL e CRON_SECRET do .env.
import pg from 'pg';

const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? (process.argv[i + 1] ?? '') : null; };
const url = arg('--url');
const gravarSegredo = process.argv.includes('--segredo');
const testar = process.argv.includes('--testar');
const NOME = 'coletor_cron_secret';

const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;

if (gravarSegredo) {
  const segredo = (process.env.CRON_SECRET || '').trim();
  if (segredo.length < 32) { console.error('CRON_SECRET ausente ou curto no .env'); process.exit(1); }
  const [ja] = await q('select id from vault.secrets where name = $1', [NOME]);
  if (ja) await q('select vault.update_secret($1, $2)', [ja.id, segredo]);
  else await q('select vault.create_secret($1, $2, $3)', [segredo, NOME, 'SC Explorer: Bearer do /api/coletar (= CRON_SECRET da Vercel)']);
  console.log(`segredo ${ja ? 'atualizado' : 'gravado'} no Vault (${NOME})`);
}

if (url !== null) {
  const limpa = url.trim().replace(/\/+$/, '').replace(/\/api\/coletar$/, '');
  if (limpa && !/^https:\/\/[\w.-]+$/.test(limpa)) { console.error('URL precisa ser https://dominio, sem caminho'); process.exit(1); }
  await q("update interno.config set valor = $1, atualizado_em = now() where chave = 'coletor_url'", [limpa || null]);
  console.log(limpa ? `URL do coletor: ${limpa}/api/coletar` : 'URL do coletor limpa (job não chama nada)');
}

if (testar) {
  const [{ id }] = await q('select interno.disparar_coletor() as id');
  if (!id) console.log('teste: nada disparado (falta URL ou segredo)');
  else {
    let r = null;
    for (let i = 0; i < 70 && !r; i++) {
      await new Promise((ok) => setTimeout(ok, 1000));
      [r] = await q('select status_code, timed_out, error_msg, left(content, 300) as corpo from net._http_response where id = $1', [id]);
    }
    console.log('teste:', r ? JSON.stringify(r) : 'sem resposta em 70 s');
  }
}

const [cfg] = await q("select valor, atualizado_em from interno.config where chave = 'coletor_url'");
const [seg] = await q('select count(*)::int as n from vault.secrets where name = $1', [NOME]);
const jobs = await q("select jobname, schedule, active from cron.job where jobname like 'sc-explorer-%' order by 1");
const ult = await q(`select d.status, d.start_time, left(d.return_message, 80) as msg from cron.job_run_details d
  join cron.job j on j.jobid = d.jobid where j.jobname = 'sc-explorer-coletor' order by d.start_time desc limit 3`);
console.log('URL base:', cfg?.valor || '(vazia: o job não chama nada)');
console.log('segredo no Vault:', seg.n ? 'sim' : 'NÃO');
console.log('jobs:', JSON.stringify(jobs));
console.log('últimas rodadas do job:', JSON.stringify(ult));
await c.end();
