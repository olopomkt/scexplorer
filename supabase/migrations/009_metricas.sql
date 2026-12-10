-- SC Explorer · 009 · métricas: perfil do usuário, pesquisa de fim de temporada e registro do checkout (2026-12-09)
-- ADITIVA: só cria tabelas e funções novas; nada do que existe muda.
--
-- 1. public.perfil_usuario     → 3 perguntas opcionais do /perfil (país, idade, gênero). O próprio usuário lê e grava
--                                (RLS). NULL = não respondeu / prefere não dizer (gênero tem 'nao_dizer' explícito).
-- 2. public.pesquisa_temporada → pesquisa do fim do passe: 1 resposta por usuário e temporada (UNIQUE). O próprio
--                                usuário lê, grava e corrige a sua (RLS).
-- 3. public.metricas_checkout  → 1 linha por Checkout Session do Stripe (venda ou carrinho abandonado), gravada pelo
--                                fluxo n8n "SC Explorer · Stripe" com a chave secreta (forma de pagamento, cupom,
--                                origem, recuperação pelo funil). Sem acesso pelo navegador.
-- 4. public.metricas_planilha() → o que a planilha "SC Explorer · Métricas" espelha (abas Vendas, Carrinhos, Pesquisa e
--                                Perfis), já cruzado e com o e-mail MASCARADO. Só service_role (fluxo n8n de sincronização).
-- LGPD: dado mínimo, finalidade explicada na tela; e-mail nunca vai inteiro para a planilha (máscara + id pseudônimo =
-- 12 primeiros hex do sha256 do e-mail, o mesmo hash do fluxo n8n); excluir a conta apaga perfil e pesquisa (cascade)
-- e a linha some da planilha na sincronização seguinte (espelho, não acúmulo).

-- ───────────────────────── 1. perfil do usuário ─────────────────────────
create table if not exists public.perfil_usuario (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  pais text check (pais in ('AR', 'BO', 'BR', 'CL', 'CO', 'CR', 'CU', 'EC', 'SV', 'GT', 'HN', 'MX', 'NI', 'PA', 'PY', 'PE', 'DO', 'UY', 'VE', 'OUTRO')),
  idade smallint check (idade between 0 and 120),
  genero text check (genero in ('homem', 'mulher', 'outro', 'nao_dizer')),
  idioma text check (idioma in ('es', 'pt', 'en')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table public.perfil_usuario is 'Perguntas opcionais do /perfil (país, idade, gênero). NULL = não respondeu. Finalidade: estatística de público.';

create or replace function interno.carimbar_atualizado_em()
returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
revoke all on function interno.carimbar_atualizado_em() from public, anon, authenticated;

drop trigger if exists perfil_usuario_atualizado on public.perfil_usuario;
create trigger perfil_usuario_atualizado before update on public.perfil_usuario
  for each row execute function interno.carimbar_atualizado_em();

alter table public.perfil_usuario enable row level security;
revoke all on public.perfil_usuario from public, anon, authenticated;
grant select, insert, update, delete on public.perfil_usuario to authenticated;
drop policy if exists perfil_usuario_ler on public.perfil_usuario;
drop policy if exists perfil_usuario_criar on public.perfil_usuario;
drop policy if exists perfil_usuario_mudar on public.perfil_usuario;
drop policy if exists perfil_usuario_apagar on public.perfil_usuario;
create policy perfil_usuario_ler on public.perfil_usuario for select to authenticated using (user_id = (select auth.uid()));
create policy perfil_usuario_criar on public.perfil_usuario for insert to authenticated with check (user_id = (select auth.uid()));
create policy perfil_usuario_mudar on public.perfil_usuario for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy perfil_usuario_apagar on public.perfil_usuario for delete to authenticated using (user_id = (select auth.uid()));

-- ───────────────────────── 2. pesquisa de fim de temporada ─────────────────────────
-- Cidades = as 5 do app (src/dados/avisos-regras.js CIDADES_AVISO). Praia = id do catálogo do app (lista fechada na
-- tela, com busca) + o nome no idioma em que foi respondida (a planilha não conhece o catálogo).
create table if not exists public.pesquisa_temporada (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  temporada text not null check (temporada ~ '^20[0-9]{2}-[0-9]{2}$'),           -- '2026-27' (dez a mar)
  cidade_mais_ficou text check (cidade_mais_ficou in ('floripa', 'saojose', 'palhoca', 'biguacu', 'gcr')),
  cidade_mais_gostou text check (cidade_mais_gostou in ('floripa', 'saojose', 'palhoca', 'biguacu', 'gcr')),
  melhor_praia text check (melhor_praia ~ '^[a-z0-9-]{2,60}$'),
  melhor_praia_nome text check (char_length(melhor_praia_nome) <= 80),
  cidade_mais_divertida text check (cidade_mais_divertida in ('floripa', 'saojose', 'palhoca', 'biguacu', 'gcr')),
  ajuda text not null check (ajuda in ('nada', 'pouco', 'normal', 'muito')),
  nps smallint not null check (nps between 0 and 10),
  estrelas smallint not null check (estrelas between 1 and 5),
  idioma text check (idioma in ('es', 'pt', 'en')),
  respondida_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, temporada),
  check ((melhor_praia is null) = (melhor_praia_nome is null))
);
comment on table public.pesquisa_temporada is 'Pesquisa do fim do passe (1 por usuário e temporada): cidades, melhor praia, ajuda do app, NPS 0–10 e estrelas 1–5.';

drop trigger if exists pesquisa_temporada_atualizada on public.pesquisa_temporada;
create trigger pesquisa_temporada_atualizada before update on public.pesquisa_temporada
  for each row execute function interno.carimbar_atualizado_em();

alter table public.pesquisa_temporada enable row level security;
revoke all on public.pesquisa_temporada from public, anon, authenticated;
revoke all on sequence public.pesquisa_temporada_id_seq from public, anon, authenticated;
grant select, insert, update on public.pesquisa_temporada to authenticated;
grant usage on sequence public.pesquisa_temporada_id_seq to authenticated;
drop policy if exists pesquisa_ler on public.pesquisa_temporada;
drop policy if exists pesquisa_criar on public.pesquisa_temporada;
drop policy if exists pesquisa_mudar on public.pesquisa_temporada;
create policy pesquisa_ler on public.pesquisa_temporada for select to authenticated using (user_id = (select auth.uid()));
create policy pesquisa_criar on public.pesquisa_temporada for insert to authenticated with check (user_id = (select auth.uid()));
create policy pesquisa_mudar on public.pesquisa_temporada for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ───────────────────────── 3. registro do checkout (n8n) ─────────────────────────
create table if not exists public.metricas_checkout (
  stripe_session_id text primary key check (stripe_session_id ~ '^cs_(live|test)_[A-Za-z0-9]+$'),
  tipo text not null check (tipo in ('venda', 'abandono')),
  status text not null check (status in ('paga', 'bloqueada', 'expirada')),
  sessao_criada_em timestamptz,
  evento_em timestamptz not null,
  email_hash text check (email_hash ~ '^[0-9a-f]{32}$'),        -- sha256(e-mail minúsculo) · 32 hex (igual ao fluxo n8n)
  email_mascarado text check (char_length(email_mascarado) <= 120),
  nome text check (char_length(nome) <= 120),
  plano text check (plano in ('pase-7', 'pase-14', 'pase-temporada')),
  extras text[] not null default '{}',
  valor_total integer check (valor_total >= 0),                 -- centavos da moeda
  desconto integer not null default 0 check (desconto >= 0),
  moeda text check (moeda ~ '^[a-z]{3}$'),
  forma_pagamento text check (char_length(forma_pagamento) <= 40), -- card, pix, boleto, link… (payment_method_details.type)
  cupom text check (char_length(cupom) <= 80),                   -- promotion code (id) aplicado
  ponto text check (char_length(ponto) <= 80),                   -- QR do ponto parceiro
  pais_cobranca text check (pais_cobranca ~ '^[A-Z]{2}$'),
  idioma text check (idioma in ('es', 'pt', 'en')),
  canal text check (canal in ('landing', 'app', 'link')),
  origem text check (char_length(origem) <= 120),                -- utm_source/medium/campaign, QR ou anúncio da Meta
  funil text check (char_length(funil) <= 40),                   -- abandono: 'entrou' ou o motivo de ficar fora
  recuperou_sessao text,                                          -- venda: carrinho que ela recuperou (funil)
  recuperou_cupom boolean,                                        -- venda: usou o cupom do funil
  teste boolean not null default false,
  modo text check (modo in ('live', 'test')),
  atualizado_em timestamptz not null default now()
);
create index if not exists metricas_checkout_tipo_em on public.metricas_checkout (tipo, evento_em);
create index if not exists metricas_checkout_hash on public.metricas_checkout (email_hash);
comment on table public.metricas_checkout is 'Uma linha por Checkout Session (venda ou abandono), gravada pelo fluxo n8n SC Explorer · Stripe (upsert por stripe_session_id).';

drop trigger if exists metricas_checkout_atualizada on public.metricas_checkout;
create trigger metricas_checkout_atualizada before update on public.metricas_checkout
  for each row execute function interno.carimbar_atualizado_em();
alter table public.metricas_checkout enable row level security;
revoke all on public.metricas_checkout from public, anon, authenticated;

-- ───────────────────────── 4. o que a planilha espelha ─────────────────────────
create or replace function interno.hash_email(p text)
returns text language sql immutable set search_path = '' as $$
  select left(encode(pg_catalog.sha256(convert_to(lower(trim(coalesce(p, ''))), 'UTF8')), 'hex'), 32)
$$;
create or replace function interno.mascarar_email(p text)
returns text language sql immutable set search_path = '' as $$
  select case when position('@' in coalesce(p, '')) = 0 then null
    else (case when char_length(split_part(p, '@', 1)) <= 2 then left(split_part(p, '@', 1), 1) || '*' else left(split_part(p, '@', 1), 2) || '***' end)
      || '@' || split_part(p, '@', 2) end
$$;
revoke all on function interno.hash_email(text), interno.mascarar_email(text) from public, anon, authenticated;

create or replace function public.metricas_planilha()
returns jsonb language sql stable security definer set search_path = '' as $$
with
-- quem é quem: conta (auth) ↔ e-mail ↔ hash; nome = o da compra mais recente
contas as (
  select u.id user_id, lower(u.email) email, interno.hash_email(u.email) h from auth.users u where u.email is not null
),
nomes as (
  select distinct on (h) h, nome from (
    select interno.hash_email(c.email) h, c.nome, coalesce(c.pago_em, c.criada_em) em from public.compras c where nullif(trim(c.nome), '') is not null
    union all
    select m.email_hash, m.nome, m.evento_em from public.metricas_checkout m where m.email_hash is not null and nullif(trim(m.nome), '') is not null
  ) x order by h, em desc
),
perfis as (
  select ct.h, p.* from public.perfil_usuario p join contas ct on ct.user_id = p.user_id
),
-- vendas: passe (compras) + guias avulsas (compras_extras de origem 'extra', 1 linha por sessão) + o que só o n8n viu
passes as (
  select c.stripe_session_id sessao, coalesce(c.pago_em, c.criada_em) em, c.email, c.nome, c.plano pacote, c.guias bumps,
    c.valor_total, c.valor_desconto desconto, c.moeda, c.codigo_promocional cupom, c.ponto, c.idioma, c.pais, c.status, c.teste, c.modo
  from public.compras c
),
avulsas as (
  select x.stripe_session_id sessao, min(coalesce(x.pago_em, x.criada_em)) em, min(x.email) email, null::text nome,
    case when bool_or(x.comprado = 'pack-completo') then 'pack-completo' else 'guia' end pacote,
    array_agg(distinct x.comprado) filter (where x.comprado <> 'pack-completo') guias,
    max(x.valor_total) valor_total, max(x.moeda) moeda, max(x.idioma) idioma, min(x.status) status, bool_or(x.teste) teste, max(x.modo) modo, max(x.canal) canal
  from public.compras_extras x where x.origem = 'extra' group by x.stripe_session_id
),
vendas as (
  select coalesce(p.sessao, a.sessao, m.stripe_session_id) sessao,
    coalesce(p.em, a.em, m.evento_em) em,
    coalesce(interno.hash_email(coalesce(p.email, a.email)), m.email_hash) h,
    coalesce(interno.mascarar_email(coalesce(p.email, a.email)), m.email_mascarado) email_mascarado,
    coalesce(nullif(trim(p.nome), ''), nullif(trim(m.nome), '')) nome,
    coalesce(p.pacote, a.pacote, m.plano, case when 'pack-completo' = any (m.extras) then 'pack-completo' when cardinality(m.extras) > 0 then 'guia' end) pacote,
    case when p.sessao is not null then coalesce(p.bumps, '{}') when a.sessao is not null then coalesce(a.guias, '{}')
      when m.plano is not null then m.extras else m.extras end itens,
    (p.sessao is not null or m.plano is not null) eh_passe,
    coalesce(p.valor_total, a.valor_total, m.valor_total) valor_total,
    coalesce(p.desconto, m.desconto, 0) desconto,
    upper(coalesce(p.moeda, a.moeda, m.moeda)) moeda,
    m.forma_pagamento,
    coalesce(m.cupom, p.cupom) cupom, coalesce(p.ponto, m.ponto) ponto,
    coalesce(m.origem, case when coalesce(p.ponto, m.ponto) is not null then 'QR ' || coalesce(p.ponto, m.ponto) end) origem,
    coalesce(m.canal, a.canal, case when p.sessao is not null then 'landing' end) canal,
    coalesce(p.idioma, a.idioma, m.idioma) idioma,
    coalesce(m.pais_cobranca, p.pais) pais_cobranca,
    coalesce(p.status, a.status, case m.status when 'paga' then 'paga' when 'bloqueada' then 'bloqueada' end) status,
    coalesce(p.teste, a.teste, m.teste, false) teste,
    m.recuperou_sessao, m.recuperou_cupom
  from passes p
  full join avulsas a on a.sessao = p.sessao
  full join (select * from public.metricas_checkout where tipo = 'venda') m on m.stripe_session_id = coalesce(p.sessao, a.sessao)
),
carrinhos as (
  select m.*, r.sessao rec_sessao, r.em rec_em, r.valor_total rec_valor, coalesce(r.recuperou_cupom, false) rec_cupom
  from public.metricas_checkout m
  left join lateral (
    select v.* from vendas v
    where v.status = 'paga' and (v.recuperou_sessao = m.stripe_session_id
      or (m.email_hash is not null and v.h = m.email_hash and v.em > coalesce(m.sessao_criada_em, m.evento_em) and v.em <= coalesce(m.sessao_criada_em, m.evento_em) + interval '7 days'))
    order by (v.recuperou_sessao = m.stripe_session_id) desc nulls last, v.em limit 1
  ) r on true
  where m.tipo = 'abandono'
),
ultimo_passe as (
  select distinct on (h) h, pacote, em from vendas where status = 'paga' and eh_passe order by h, em desc
),
primeira_compra as (
  select h, min(em) em from vendas where status = 'paga' group by h
)
select jsonb_build_object(
  'gerado_em', now(),
  'vendas', coalesce((select jsonb_agg(jsonb_build_object(
      'sessao', v.sessao, 'em', v.em, 'id', left(v.h, 12), 'nome', v.nome, 'email', v.email_mascarado,
      'pacote', v.pacote, 'itens', to_jsonb(v.itens), 'eh_passe', v.eh_passe, 'valor_total', v.valor_total, 'desconto', v.desconto, 'moeda', v.moeda,
      'forma_pagamento', v.forma_pagamento, 'cupom', v.cupom, 'ponto', v.ponto, 'origem', v.origem, 'canal', v.canal, 'idioma', v.idioma,
      'pais', pf.pais, 'idade', pf.idade, 'genero', pf.genero, 'pais_cobranca', v.pais_cobranca, 'status', v.status, 'teste', v.teste,
      'recuperada', (v.recuperou_sessao is not null or exists (select 1 from carrinhos c where c.rec_sessao = v.sessao)))
      order by v.em) from vendas v left join perfis pf on pf.h = v.h), '[]'::jsonb),
  'carrinhos', coalesce((select jsonb_agg(jsonb_build_object(
      'sessao', c.stripe_session_id, 'em', coalesce(c.sessao_criada_em, c.evento_em), 'id', left(c.email_hash, 12), 'plano', c.plano, 'extras', to_jsonb(c.extras),
      'valor_total', c.valor_total, 'moeda', upper(c.moeda), 'idioma', c.idioma, 'canal', c.canal, 'funil', c.funil,
      'recuperado', c.rec_sessao is not null, 'recuperado_em', c.rec_em, 'valor_recuperado', c.rec_valor, 'cupom_usado', c.rec_cupom, 'teste', c.teste)
      order by coalesce(c.sessao_criada_em, c.evento_em)) from carrinhos c), '[]'::jsonb),
  'pesquisa', coalesce((select jsonb_agg(jsonb_build_object(
      'id_resposta', q.id, 'em', q.respondida_em, 'temporada', q.temporada, 'id', left(ct.h, 12), 'nome', n.nome, 'email', interno.mascarar_email(ct.email),
      'cidade_mais_ficou', q.cidade_mais_ficou, 'cidade_mais_gostou', q.cidade_mais_gostou, 'melhor_praia', q.melhor_praia_nome,
      'cidade_mais_divertida', q.cidade_mais_divertida, 'ajuda', q.ajuda, 'nps', q.nps, 'estrelas', q.estrelas, 'idioma', q.idioma,
      'pais', pf.pais, 'idade', pf.idade, 'genero', pf.genero, 'pacote', up.pacote)
      order by q.respondida_em) from public.pesquisa_temporada q join contas ct on ct.user_id = q.user_id
      left join nomes n on n.h = ct.h left join perfis pf on pf.h = ct.h left join ultimo_passe up on up.h = ct.h), '[]'::jsonb),
  'perfis', coalesce((select jsonb_agg(jsonb_build_object(
      'em', p.atualizado_em, 'id', left(p.h, 12), 'nome', n.nome, 'email', interno.mascarar_email(ct.email),
      'pais', p.pais, 'idade', p.idade, 'genero', p.genero, 'idioma', p.idioma, 'pacote', up.pacote, 'primeira_compra', fc.em,
      'respondeu_pesquisa', exists (select 1 from public.pesquisa_temporada q where q.user_id = p.user_id))
      order by p.atualizado_em) from perfis p join contas ct on ct.user_id = p.user_id
      left join nomes n on n.h = p.h left join ultimo_passe up on up.h = p.h left join primeira_compra fc on fc.h = p.h), '[]'::jsonb)
)
$$;
revoke all on function public.metricas_planilha() from public, anon, authenticated;
grant execute on function public.metricas_planilha() to service_role;
