-- SC Explorer · 007 · guias extras compradas (loja do app) (2026-12-07)
-- Por que não em public.compras (003): compra de extra não tem plano nem data de chegada, e um extra existe sem
-- passe. Uma linha por (sessão do Stripe, guia LIBERADA): o pack vira as 8 guias; as guias somadas na compra do passe
-- (compras.guias) também entram aqui, com origem = 'passe', para a loja ter uma fonte só.
-- Quem grava: lib/stripe-webhook.mjs da landing (scexplorer-site), com a chave secreta. Idempotente pelo UNIQUE
-- (stripe_session_id, produto) e, por evento, pela public.stripe_eventos (005).
-- Quem lê: a loja do app, por public.meus_extras() (só o próprio usuário). Nada de leitura direta da tabela.

create table if not exists public.compras_extras (
  id bigserial primary key,
  stripe_session_id text not null,
  produto text not null check (produto in ('guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche')),
  comprado text not null check (comprado in ('guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche', 'pack-completo')),
  origem text not null default 'extra' check (origem in ('extra', 'passe', 'admin')),
  canal text check (canal in ('link', 'app', 'landing', 'admin')),  -- link de pagamento, checkout do app ou passe da landing
  email text not null check (email <> '' and email = lower(email)),
  idioma text check (idioma in ('es', 'pt', 'en')),
  moeda text,
  valor_total integer check (valor_total >= 0),                     -- total da SESSÃO em centavos (o pack: 2900 em 8 linhas)
  stripe_payment_intent text,
  status text not null default 'paga' check (status in ('paga', 'reembolsada', 'reembolso_parcial', 'revogada')),
  modo text not null check (modo in ('live', 'test')),
  teste boolean not null default false,
  pago_em timestamptz,
  reembolsado_em timestamptz,
  criada_em timestamptz not null default now(),
  unique (stripe_session_id, produto)
);
create index if not exists compras_extras_email on public.compras_extras (email);
create index if not exists compras_extras_payment_intent on public.compras_extras (stripe_payment_intent);

alter table public.compras_extras enable row level security;
revoke all on public.compras_extras from public, anon, authenticated;
revoke all on sequence public.compras_extras_id_seq from public, anon, authenticated;

-- Guias liberadas para o usuário logado: compra paga com o e-mail CONFIRMADO da conta OU ligada à conta pelo
-- webhook (stripe_eventos.user_id), igual ao meu_passe() da 005.
create or replace function public.meus_extras()
returns table (produto text, comprado text, pago_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (x.produto) x.produto, x.comprado, x.pago_em
  from public.compras_extras x
  where x.status = 'paga' and auth.uid() is not null and (
    x.email = (select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null)
    or x.stripe_session_id in (select e.sessao from public.stripe_eventos e where e.user_id = auth.uid()))
  order by x.produto, x.pago_em
$$;
revoke all on function public.meus_extras() from public, anon;
grant execute on function public.meus_extras() to authenticated;

-- ═════════════════════════ loja do app e papel admin (squad do app, 07/12) ═════════════════════════
-- Fonte de verdade dos guias = public.compras_extras (acima; é o que o webhook da landing grava). Uma 2ª 007 que
-- punha os extras em compras.guias com plano 'extra' foi DESCARTADA: o painel libera guia avulsa gravando aqui
-- (origem = 'admin', canal = 'admin'), nunca em compras.
-- Papel admin = auth.users.raw_app_meta_data.role = 'admin' (só a chave secreta muda app_metadata).

create schema if not exists interno;
create or replace function interno.e_admin(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select u.raw_app_meta_data ->> 'role' = 'admin' from auth.users u where u.id = p_user), false)
$$;
revoke all on function interno.e_admin(uuid) from public, anon, authenticated;

-- Ids dos guias que a conta logada pode abrir (loja do app e /api/produto): compras_extras pagas + guias somadas em
-- passe antigo (compras.guias) + 'pack-completo' quando tem os 8. Admin recebe todos.
create or replace function public.meus_produtos()
returns text[] language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  todos constant text[] := array['guia-dinero', 'guia-manejar', 'guia-playa', 'escapadas', 'mariscos', 'atardeceres', 'sin-estafas', 'noche'];
  meu_email text;
  r text[];
begin
  if uid is null then return '{}'::text[]; end if;
  if interno.e_admin(uid) then return todos || array['pack-completo']; end if;
  select lower(u.email) into meu_email from auth.users u where u.id = uid and u.email_confirmed_at is not null;
  select coalesce(array_agg(distinct g order by g), '{}'::text[]) into r from (
    select x.produto g from public.compras_extras x
      where x.status = 'paga' and (x.email = meu_email or x.stripe_session_id in (select e.sessao from public.stripe_eventos e where e.user_id = uid))
    union
    select gg from public.compras c cross join lateral unnest(c.guias) gg
      where c.status = 'paga' and (c.email = meu_email or c.stripe_session_id in (select e.sessao from public.stripe_eventos e where e.user_id = uid))
  ) s where g = any (todos);
  if r @> todos then r := r || array['pack-completo']; end if;
  return r;
end $$;

-- Acesso ao app agora (passe ativo ou admin). Para RLS futura e funções do servidor.
create or replace function public.tem_acesso()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    interno.e_admin(auth.uid())
    or exists (select 1 from public.meu_passe() p where p.acesso_de <= now() and now() <= p.acesso_ate))
$$;
revoke all on function public.meus_produtos(), public.tem_acesso() from public, anon;
grant execute on function public.meus_produtos(), public.tem_acesso() to authenticated;

-- Aparelhos: igual à 005, só que o admin não para em 4.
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
  if sess is not null and not exists (select 1 from auth.sessions s where s.id = sess) then
    delete from public.aparelhos where user_id = uid and aparelho = p_aparelho;
    return jsonb_build_object('ok', false, 'motivo', 'revogado');
  end if;
  perform pg_advisory_xact_lock(hashtext('aparelhos:' || uid::text));
  delete from public.aparelhos a where a.user_id = uid and a.aparelho <> p_aparelho and a.sessao is not null
    and not exists (select 1 from auth.sessions s where s.id = a.sessao);
  update public.aparelhos set nome = p_nome, sessao = coalesce(sess, sessao), visto_em = now()
    where user_id = uid and aparelho = p_aparelho;
  if found then return jsonb_build_object('ok', true); end if;
  select count(*) into n from public.aparelhos where user_id = uid;
  if n >= 4 and not interno.e_admin(uid) then
    return jsonb_build_object('ok', false, 'motivo', 'limite', 'aparelhos', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.nome, 'criado_em', a.criado_em, 'visto_em', a.visto_em) order by a.criado_em), '[]'::jsonb)
      from public.aparelhos a where a.user_id = uid));
  end if;
  insert into public.aparelhos (user_id, aparelho, nome, sessao) values (uid, p_aparelho, p_nome, sess);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.registrar_aparelho(text, text) from public, anon;
grant execute on function public.registrar_aparelho(text, text) to authenticated;

-- Bucket PRIVADO dos guias: produtos/<id>/<id>-<lang>.html. Sem política em storage.objects: só a chave secreta
-- (api/produto.mjs, depois de conferir meus_produtos() como a própria pessoa) lê.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produtos', 'produtos', false, 5242880, array['text/html'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
