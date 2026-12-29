-- SC Explorer · 015 · avisos no celular por pessoa (2026-12-29)
-- Cada inscrição guarda o que ELA já recebeu nas últimas 48 h ({ chave: hora ISO, _u: último aviso não grave }).
-- Antes a lista era uma só para todos (estado.push_enviados): quem estava no silêncio, no teto ou em outra cidade
-- perdia o aviso. Teto agora: 6 por dia (3 fixos + até 3 por acontecimento); ver src/dados/avisos-regras.js.
alter table public.push_inscricoes add column if not exists enviados jsonb not null default '{}'::jsonb;
comment on column public.push_inscricoes.enviados is 'Avisos já entregues a esta inscrição (48 h): { chave: hora ISO }. _u = último aviso não grave.';
comment on column public.push_inscricoes.envios_dia is 'Notificações entregues em envios_data (dia de Brasília), sem contar alerta grave do INMET. Teto: 6.';

-- push_perfil (ritmo de cada via por hora) é interno do servidor: não vai para o app
create or replace function public.estado_app()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare d jsonb;
begin
  if not coalesce(public.tem_acesso(), false) then
    raise exception 'sem passe' using errcode = '42501';
  end if;
  select e.dados - array['falhas', 'push_enviados', 'push_adiados', 'push_dia', 'push_perfil', 'cambio_tentado_em'] into d
  from public.estado e where e.id = 1;
  return d;
end $$;
revoke all on function public.estado_app() from public, anon;
grant execute on function public.estado_app() to authenticated;
