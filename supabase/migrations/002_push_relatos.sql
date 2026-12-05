-- SC Explorer · 002 · avisos no celular (Web Push) e relatos "¿Cómo está ahí?" (2026-12-05)
-- Nada aqui é lido ou escrito pelo navegador direto: só as funções da Netlify e o coletor, com a chave secreta.

-- Inscrições de push (uma por aparelho/navegador). Sem nome, e-mail ou telefone: só o endereço técnico do push.
create table if not exists public.push_inscricoes (
  id bigserial primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  idioma text not null default 'es' check (idioma in ('es', 'pt', 'en')),
  avisos jsonb not null default '{"chuva": true, "uv": true, "transito": true, "mar": true}'::jsonb,
  criada_em timestamptz not null default now(),
  ultimo_envio timestamptz,
  falhas smallint not null default 0
);

-- Relatos de quem está na praia. Só opções fechadas (sem texto livre = sem moderação).
-- quem = hash diário do IP + navegador (não dá para voltar ao IP); serve só para limitar abuso.
create table if not exists public.relatos (
  id bigserial primary key,
  praia text not null,
  lotacao text check (lotacao in ('baixa', 'media', 'alta')),
  mar text check (mar in ('calmo', 'mexido', 'agitado')),
  aguaviva boolean,
  quem text not null,
  em timestamptz not null default now()
);
create index if not exists relatos_praia_em on public.relatos (praia, em desc);
create index if not exists relatos_quem_em on public.relatos (quem, em desc);

alter table public.push_inscricoes enable row level security;
alter table public.relatos enable row level security;
revoke all on public.push_inscricoes, public.relatos from anon, authenticated;
revoke all on sequence public.push_inscricoes_id_seq, public.relatos_id_seq from anon, authenticated;

-- Limpeza: relato só vale no dia; o coletor apaga os de mais de 2 dias.
