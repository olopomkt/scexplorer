-- SC Explorer · 003 · compras do checkout (Stripe) (2026-12-07)
-- Quem grava: o webhook da landing (netlify/functions/stripe-webhook.mjs do repo scexplorer-site), com a chave
-- secreta. Nada aqui é lido pelo navegador: sem política para anon/authenticated.
-- Uma linha por Checkout Session paga. O acesso vale de acesso_de (0h da chegada, Brasília) a acesso_ate
-- (23h59 do último dia; nunca depois de 15/03/2027). O app ainda não tem conta nem paywall: quando tiver,
-- o acesso de um e-mail é "existe compra paga com now() entre acesso_de e acesso_ate".

create table if not exists public.compras (
  id bigserial primary key,
  stripe_session_id text not null unique,
  stripe_payment_intent text,
  stripe_customer text,
  email text not null check (email <> '' and email = lower(email)),
  nome text,
  pais text,
  plano text not null check (plano in ('pase-7', 'pase-14', 'pase-temporada')),
  chegada date not null,
  acesso_de timestamptz not null,
  acesso_ate timestamptz not null,
  guias text[] not null default '{}' check (guias <@ array['guia-dinero', 'guia-manejar', 'guia-playa']::text[]),
  ponto text,                 -- código do ponto do QR (?o=) quando houve desconto
  codigo_promocional text,    -- id do promotion code do Stripe
  idioma text check (idioma in ('es', 'pt', 'en')),
  moeda text not null,
  valor_total integer not null check (valor_total >= 0),       -- em centavos da moeda
  valor_desconto integer not null default 0 check (valor_desconto >= 0),
  status text not null default 'paga' check (status in ('paga', 'reembolsada', 'reembolso_parcial')),
  modo text not null check (modo in ('live', 'test')),
  teste boolean not null default false,                         -- compra de teste (código promocional de teste)
  pago_em timestamptz,
  reembolsado_em timestamptz,
  criada_em timestamptz not null default now(),
  check (acesso_ate > acesso_de)
);
create index if not exists compras_email on public.compras (email);
create index if not exists compras_payment_intent on public.compras (stripe_payment_intent);
create index if not exists compras_acesso on public.compras (acesso_de, acesso_ate) where status = 'paga';

alter table public.compras enable row level security;
revoke all on public.compras from anon, authenticated;
revoke all on sequence public.compras_id_seq from anon, authenticated;
