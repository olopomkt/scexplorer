-- SC Explorer · 006 · painel admin: registro de ações, passe concedido à mão e desconexão de aparelhos (2026-12-07)
-- DEPENDE da 003 (compras) e da 005 (aparelhos). Ordem: 003 → 005 → 006 (o `npm run migrar` segue a ordem do nome).
-- Quem usa: o painel admin (repo olopomkt/scexplorer-admin), SÓ pelas funções do servidor, com a chave secreta.
-- O navegador não lê nem grava nada daqui. Ensaio sem gravar: SC-EXPLORER-ADMIN → `npm run ensaiar` (ROLLBACK).
--
-- Papel admin = auth.users.raw_app_meta_data.role = 'admin' (app_metadata). Só a chave secreta muda app_metadata:
-- ninguém se promove pelo navegador. Não há coluna nova para isso.

-- ───────────────────────── registro de toda ação do painel ─────────────────────────
-- Sem FK para auth.users: o registro sobrevive à exclusão da conta (fica o e-mail de quem foi excluído).
create table if not exists public.admin_log (
  id bigserial primary key,
  em timestamptz not null default now(),
  admin_id uuid not null,
  admin_email text,
  acao text not null check (char_length(acao) between 2 and 60),
  alvo_id uuid,
  alvo_email text,
  detalhe jsonb not null default '{}'::jsonb,   -- nunca senha, link nem token (o painel não manda)
  quem text                                      -- hash diário do IP + navegador (não volta ao IP)
);
create index if not exists admin_log_em on public.admin_log (em desc);
create index if not exists admin_log_alvo on public.admin_log (alvo_id, em desc) where alvo_id is not null;

alter table public.admin_log enable row level security;
revoke all on public.admin_log from public, anon, authenticated;
revoke all on sequence public.admin_log_id_seq from public, anon, authenticated;

-- Só acrescenta: ninguém edita nem apaga uma linha do registro (nem a chave secreta).
create or replace function interno.admin_log_imutavel()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'admin_log só aceita INSERT' using errcode = '42501';
end $$;
drop trigger if exists admin_log_imutavel on public.admin_log;
create trigger admin_log_imutavel before update or delete on public.admin_log
  for each row execute function interno.admin_log_imutavel();
revoke all on function interno.admin_log_imutavel() from public, anon, authenticated;

-- ───────────────────────── passe concedido, estendido ou revogado pelo painel ─────────────────────────
alter table public.compras add column if not exists origem text not null default 'stripe';
alter table public.compras add column if not exists concedido_por uuid;  -- id do admin (sem FK: o registro fica)
alter table public.compras drop constraint if exists compras_origem_check;
alter table public.compras add constraint compras_origem_check check (origem in ('stripe', 'admin'));
-- 'revogada' = o admin encerrou o acesso (meu_passe() só considera status = 'paga')
alter table public.compras drop constraint if exists compras_status_check;
alter table public.compras add constraint compras_status_check check (status in ('paga', 'reembolsada', 'reembolso_parcial', 'revogada'));
-- 'vitalicio' = passe concedido à mão sem fim de temporada (a conta do dono, por exemplo)
alter table public.compras drop constraint if exists compras_plano_check;
alter table public.compras add constraint compras_plano_check check (plano in ('pase-7', 'pase-14', 'pase-temporada', 'vitalicio'));
-- Passe da Stripe tem sessão de verdade; o do painel usa 'admin:<user>:<ms>' e nasce com valor 0
alter table public.compras drop constraint if exists compras_admin_sem_valor;
alter table public.compras add constraint compras_admin_sem_valor check (origem <> 'admin' or (valor_total = 0 and stripe_session_id like 'admin:%'));

-- ───────────────────────── desconectar aparelhos de uma conta (painel) ─────────────────────────
-- p_aparelho = id de public.aparelhos (um) ou null (todos). Apaga a linha e encerra a sessão do Auth daquele
-- aparelho; com null, encerra TODAS as sessões da conta. Devolve quantos aparelhos saíram.
create or replace function public.admin_desconectar_aparelhos(p_user uuid, p_aparelho uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare n int := 0; s uuid;
begin
  if p_user is null then raise exception 'conta obrigatória' using errcode = '22023'; end if;
  if p_aparelho is null then
    delete from public.aparelhos where user_id = p_user;
    get diagnostics n = row_count;
    delete from auth.sessions where user_id = p_user;
  else
    delete from public.aparelhos where id = p_aparelho and user_id = p_user returning sessao into s;
    if found then
      n := 1;
      if s is not null then delete from auth.sessions where id = s and user_id = p_user; end if;
    end if;
  end if;
  return n;
end $$;
revoke all on function public.admin_desconectar_aparelhos(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_desconectar_aparelhos(uuid, uuid) to service_role;
