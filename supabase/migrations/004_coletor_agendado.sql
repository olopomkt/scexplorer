-- 004 · Coletor a cada 12 min pelo pg_cron + pg_net do Supabase (07/12/2026).
-- Por quê: o app saiu da Netlify (função agendada) para a Vercel, e o cron da Vercel no plano Hobby roda só 1x por dia.
-- O job chama POST <coletor_url>/api/coletar com `Authorization: Bearer <segredo>`.
--
-- Onde trocar as coisas (sem mexer no job):
--   URL base do app → tabela interno.config, chave 'coletor_url' (sem /api no fim). Ex.:
--     update interno.config set valor = 'https://app.scexplorer.online', atualizado_em = now() where chave = 'coletor_url';
--     ou: npm run agendar -- --url https://app.scexplorer.online
--   Segredo → Vault, nome 'coletor_cron_secret' (o MESMO valor do CRON_SECRET da Vercel). Gravado pelo
--     scripts/agendar-coletor.mjs a partir do .env; nunca escrito neste arquivo.
-- Sem URL ou sem segredo, o job roda e não chama nada.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Schema fora da API do Supabase (o PostgREST só expõe public): nada aqui é lido pelo navegador.
create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;

create table if not exists interno.config (
  chave text primary key,
  valor text,
  atualizado_em timestamptz not null default now()
);
alter table interno.config enable row level security;
revoke all on interno.config from public, anon, authenticated;

insert into interno.config (chave, valor) values ('coletor_url', null) on conflict (chave) do nothing;

-- Dispara uma rodada do coletor. Devolve o id do pedido no pg_net (net._http_response), ou null se faltar URL/segredo.
create or replace function interno.disparar_coletor()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  segredo text;
  pedido bigint;
begin
  select nullif(trim(valor), '') into base from interno.config where chave = 'coletor_url';
  select decrypted_secret into segredo from vault.decrypted_secrets where name = 'coletor_cron_secret' limit 1;
  if base is null or nullif(trim(segredo), '') is null then
    return null;
  end if;
  select net.http_post(
    url := rtrim(base, '/') || '/api/coletar',
    body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || trim(segredo)),
    timeout_milliseconds := 60000
  ) into pedido;
  return pedido;
end;
$$;
revoke all on function interno.disparar_coletor() from public, anon, authenticated;

-- A cada 12 min (mesma cadência da função agendada da Netlify). cron.schedule com o mesmo nome substitui o job.
select cron.schedule('sc-explorer-coletor', '*/12 * * * *', $$select interno.disparar_coletor()$$);

-- Faxina diária do histórico do pg_cron (120 linhas por dia só deste job): guarda 7 dias.
select cron.schedule('sc-explorer-faxina-cron', '17 7 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
