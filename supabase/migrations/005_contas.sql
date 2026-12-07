-- SC Explorer · 005 · contas (login por e-mail e senha), até 4 aparelhos, passe e push por usuário (2026-12-07)
-- DEPENDE da 003 (public.compras). Ordem de aplicação: 003 → 005 (o `npm run migrar` já segue a ordem do nome).
-- Ensaio sem gravar nada: `node --env-file=.env scripts/ensaiar-contas.mjs` (003 + 005 + testes de RLS numa
-- transação que termina em ROLLBACK).
--
-- O navegador fala com o banco SÓ por estas funções (security definer, search_path vazio) e por um SELECT nas
-- próprias linhas de aparelhos. Ninguém lê compras de outro e-mail: meu_passe() usa o e-mail CONFIRMADO de
-- auth.users do próprio usuário (nunca um e-mail vindo do navegador).

-- ───────────────────────── aparelhos (até 4 por conta, como prometem os termos §5) ─────────────────────────
create table if not exists public.aparelhos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  aparelho text not null check (char_length(aparelho) between 8 and 64),  -- id aleatório gerado e guardado no aparelho
  nome text not null default '' check (char_length(nome) <= 80),          -- "iPhone · Safari", "Android · Chrome (app)"
  sessao uuid,                                                             -- auth.sessions.id da sessão deste aparelho
  criado_em timestamptz not null default now(),
  visto_em timestamptz not null default now(),
  unique (user_id, aparelho)
);
create index if not exists aparelhos_user on public.aparelhos (user_id, criado_em);

alter table public.aparelhos enable row level security;
revoke all on public.aparelhos from anon, authenticated;
grant select on public.aparelhos to authenticated;
drop policy if exists aparelhos_ler_os_meus on public.aparelhos;
create policy aparelhos_ler_os_meus on public.aparelhos for select to authenticated using (user_id = (select auth.uid()));

-- Registra (ou renova) o aparelho da sessão atual. Devolve:
--   { ok: true }                                  → liberado
--   { ok: false, motivo: 'limite', aparelhos: [] } → já há 4; o app mostra a lista para desconectar um
--   { ok: false, motivo: 'revogado' }              → a sessão deste aparelho foi encerrada em outro aparelho
create or replace function public.registrar_aparelho(p_aparelho text, p_nome text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  sess uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  n int;
begin
  if uid is null then raise exception 'sem login' using errcode = '28000'; end if;
  if p_aparelho is null or char_length(p_aparelho) not between 8 and 64 then raise exception 'aparelho inválido' using errcode = '22023'; end if;
  p_nome := left(coalesce(p_nome, ''), 80);
  -- a sessão deste token já não existe (desconectado em outro aparelho ou "sair de todos")
  if sess is not null and not exists (select 1 from auth.sessions s where s.id = sess) then
    delete from public.aparelhos where user_id = uid and aparelho = p_aparelho;
    return jsonb_build_object('ok', false, 'motivo', 'revogado');
  end if;
  perform pg_advisory_xact_lock(hashtext('aparelhos:' || uid::text)); -- dois logins ao mesmo tempo não passam de 4
  -- aparelho cuja sessão já morreu (saiu, expirou) não ocupa vaga
  delete from public.aparelhos a where a.user_id = uid and a.aparelho <> p_aparelho and a.sessao is not null
    and not exists (select 1 from auth.sessions s where s.id = a.sessao);
  update public.aparelhos set nome = p_nome, sessao = coalesce(sess, sessao), visto_em = now()
    where user_id = uid and aparelho = p_aparelho;
  if found then return jsonb_build_object('ok', true); end if;
  select count(*) into n from public.aparelhos where user_id = uid;
  if n >= 4 then
    return jsonb_build_object('ok', false, 'motivo', 'limite', 'aparelhos', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.nome, 'criado_em', a.criado_em, 'visto_em', a.visto_em) order by a.criado_em), '[]'::jsonb)
      from public.aparelhos a where a.user_id = uid));
  end if;
  insert into public.aparelhos (user_id, aparelho, nome, sessao) values (uid, p_aparelho, p_nome, sess);
  return jsonb_build_object('ok', true);
end $$;

-- Desconecta UM aparelho da própria conta: apaga a linha e encerra a sessão dele (o token que ele tem para de
-- renovar; o app dele percebe na próxima conferência e sai).
create or replace function public.desconectar_aparelho(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); s uuid;
begin
  if uid is null then raise exception 'sem login' using errcode = '28000'; end if;
  delete from public.aparelhos where id = p_id and user_id = uid returning sessao into s;
  if not found then return false; end if;
  if s is not null then delete from auth.sessions where id = s and user_id = uid; end if;
  return true;
end $$;

-- "Sair de todos os aparelhos": apaga todas as linhas e encerra TODAS as sessões da conta (inclusive a atual).
create or replace function public.sair_de_todos()
returns integer language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'sem login' using errcode = '28000'; end if;
  delete from public.aparelhos where user_id = uid;
  get diagnostics n = row_count;
  delete from auth.sessions where user_id = uid;
  return n;
end $$;

-- ───────────────────────── conta criada na compra (webhook do Stripe na landing) ─────────────────────────
-- Um registro por evento do Stripe: o reenvio do mesmo evento não cria usuário de novo nem manda 2 e-mails.
-- Quem grava: lib/stripe-webhook.mjs da landing, com a chave secreta. Sem acesso pelo navegador.
create table if not exists public.stripe_eventos (
  event_id text primary key,
  tipo text not null,
  sessao text not null,                         -- stripe_session_id (liga a compra à conta)
  user_id uuid references auth.users (id) on delete set null,
  conta text check (conta in ('nova', 'existente')),
  email_tipo text check (email_tipo in ('boas-vindas', 'passe-ativado')),
  email_enviado_em timestamptz,
  email_erro text,                              -- falha do e-mail não derruba a venda: fica aqui para reenviar
  finalizado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists stripe_eventos_sessao on public.stripe_eventos (sessao);
create index if not exists stripe_eventos_user on public.stripe_eventos (user_id) where user_id is not null;
create index if not exists stripe_eventos_email_erro on public.stripe_eventos (criado_em) where email_erro is not null;
alter table public.stripe_eventos enable row level security;
revoke all on public.stripe_eventos from anon, authenticated;

-- O webhook descobre se o e-mail já tem conta (a Admin API do Auth não busca por e-mail). Só service_role.
create or replace function public.conta_por_email(p_email text)
returns table (id uuid, nunca_entrou boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, u.last_sign_in_at is null from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1
$$;
revoke all on function public.conta_por_email(text) from public, anon, authenticated;
grant execute on function public.conta_por_email(text) to service_role;

-- ───────────────────────── passe (compras pagas da conta) ─────────────────────────
-- Vale a compra feita com o e-mail CONFIRMADO da conta OU a compra que o webhook ligou a esta conta (assim
-- trocar o e-mail da conta não perde o passe).
create or replace function public.meu_passe()
returns table (plano text, chegada date, acesso_de timestamptz, acesso_ate timestamptz, guias text[], teste boolean)
language sql stable security definer set search_path = '' as $$
  select c.plano, c.chegada, c.acesso_de, c.acesso_ate, c.guias, c.teste
  from public.compras c
  where c.status = 'paga' and auth.uid() is not null and (
    c.email = (select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null)
    or c.stripe_session_id in (select e.sessao from public.stripe_eventos e where e.user_id = auth.uid()))
  order by c.acesso_de
  limit 20
$$;

revoke all on function public.registrar_aparelho(text, text), public.desconectar_aparelho(uuid), public.sair_de_todos(), public.meu_passe() from public, anon;
grant execute on function public.registrar_aparelho(text, text), public.desconectar_aparelho(uuid), public.sair_de_todos(), public.meu_passe() to authenticated;

-- ───────────────────────── push ligado à conta (opcional: quem não entrou segue recebendo) ─────────────────────────
alter table public.push_inscricoes add column if not exists user_id uuid references auth.users (id) on delete cascade;
create index if not exists push_inscricoes_user on public.push_inscricoes (user_id) where user_id is not null;

-- ───────────────────────── suporte: só o limite de envios (sem nome, e-mail nem mensagem) ─────────────────────────
create table if not exists public.suporte_envios (
  id bigserial primary key,
  quem text not null,                 -- mesmo hash diário de api/_lib/base.mjs quem() (não volta ao IP)
  em timestamptz not null default now()
);
create index if not exists suporte_envios_quem_em on public.suporte_envios (quem, em desc);
alter table public.suporte_envios enable row level security;
revoke all on public.suporte_envios from anon, authenticated;
revoke all on sequence public.suporte_envios_id_seq from anon, authenticated;
