// Diagnóstico SÓ LEITURA das rodadas do coletor (tabela coletas) e da idade de cada seção do estado.
// Uso: node --env-file=.env scripts/diagnostico-coletas.mjs [horas=6]
// Roda numa transação "read only": não grava nada. Não imprime segredo nenhum.
import pg from 'pg';

const horas = Number(process.argv[2]) || 6;
const c = new pg.Client({ connectionString: (process.env.DATABASE_URL || '').trim(), ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
await c.connect();
try {
  await c.query('begin read only');
  const { rows } = await c.query(
    `select to_char(em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') as hora, ok, duracao_ms, detalhes, left(erro, 160) as erro
       from public.coletas where em > now() - make_interval(hours => $1) order by em`, [horas]);
  for (const r of rows) console.log(r.hora, r.ok ? 'ok ' : 'ERR', String(r.duracao_ms).padStart(6), JSON.stringify(r.detalhes), r.erro || '');
  const n = rows.length, comLeitura = rows.filter((r) => (r.detalhes?.leituras || 0) > 0).length;
  console.log(`\n${n} rodadas em ${horas} h · ${comLeitura} com leituras de trânsito > 0`);
  const e = (await c.query(`select dados from public.estado where id = 1`)).rows[0]?.dados;
  if (e) {
    const idade = (iso) => (iso ? `${Math.round((Date.now() - Date.parse(iso)) / 6e4)} min` : '—');
    console.log('\nidade das seções do estado:');
    console.log('  atualizado', idade(e.atualizado));
    for (const k of ['clima', 'mar', 'transito', 'zonas', 'rotas', 'corredores', 'cambio']) console.log(`  ${k.padEnd(10)}`, idade(e[k]?.lido_em));
    console.log('  falhas', JSON.stringify(e.falhas || {}));
  }
  const lt = await c.query(`select count(*)::int n, max(lido_em) ultimo from public.leituras_transito where lido_em > now() - make_interval(hours => $1)`, [horas]);
  console.log('\nleituras_transito no período:', lt.rows[0].n, 'última:', lt.rows[0].ultimo);
} finally {
  await c.query('rollback').catch(() => {});
  await c.end();
}
