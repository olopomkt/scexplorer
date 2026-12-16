-- SC Explorer · 011 · fontes novas do estado ao vivo (2026-12-16, auditoria de segurança 🔴-1)
-- ADITIVA: só cria duas funções; a tabela `estado` e a policy pública seguem como estão (fecham na 012, DEPOIS do
-- deploy do app e da landing lendo daqui).
--
-- Problema: a policy "estado: leitura pública" entregava a linha inteira (~79 KB: clima, mar, trânsito, corredores,
-- rotas, relatos…) a qualquer um com a chave publishable do bundle. O passe era trava só de tela.
--
-- 1. public.estado_vitrine()  → a AMOSTRA que a faixa "Ahora en Floripa" da landing mostra, e nada mais:
--                               hora da coleta, vento e rajada, janela (início/fim) dos avisos do INMET e o atraso
--                               de 2 trechos (ponte e SC-401). Mesmos nomes de campo que a landing já lia
--                               (at, vento, rajada, avisos, trechos). anon + authenticated.
-- 2. public.estado_app()      → o estado completo para o app, SÓ com passe válido ou papel admin (a mesma regra de
--                               public.tem_acesso(), migration 007, que o /api/produto usa). Sem isso: erro 42501.
--                               Sai sem os campos internos do coletor (falhas, push_*, cambio_tentado_em).
-- O coletor e o push usam a chave secreta (service_role) e leem/gravam a tabela direto: nada muda para eles.

create or replace function public.estado_vitrine()
returns table (at text, vento jsonb, rajada jsonb, avisos jsonb, trechos jsonb)
language sql stable security definer set search_path = '' as $$
  select
    e.dados ->> 'atualizado',
    e.dados -> 'clima' -> 'vento_kmh',
    e.dados -> 'clima' -> 'rajada_kmh',
    coalesce((select jsonb_agg(jsonb_build_object('inicio', a -> 'inicio', 'fim', a -> 'fim'))
              from jsonb_array_elements(case when jsonb_typeof(e.dados -> 'avisos_inmet') = 'array' then e.dados -> 'avisos_inmet' else '[]'::jsonb end) a), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('id', t -> 'id', 'atraso_min', t -> 'atraso_min'))
              from jsonb_array_elements(case when jsonb_typeof(e.dados -> 'transito' -> 'trechos') = 'array' then e.dados -> 'transito' -> 'trechos' else '[]'::jsonb end) t
              where t ->> 'id' in ('ponte', 'sc401')), '[]'::jsonb)
  from public.estado e
  where e.id = 1
$$;
revoke all on function public.estado_vitrine() from public;
grant execute on function public.estado_vitrine() to anon, authenticated;

create or replace function public.estado_app()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare d jsonb;
begin
  if not coalesce(public.tem_acesso(), false) then
    raise exception 'sem passe' using errcode = '42501';
  end if;
  select e.dados - array['falhas', 'push_enviados', 'push_adiados', 'push_dia', 'cambio_tentado_em'] into d
  from public.estado e where e.id = 1;
  return d;
end $$;
revoke all on function public.estado_app() from public, anon;
grant execute on function public.estado_app() to authenticated;
