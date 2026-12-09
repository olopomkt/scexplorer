-- SC Explorer · 008 · teto diário de avisos no celular POR PESSOA (2026-12-08)
-- Regra (src/dados/avisos-regras.js): no máximo 4 notificações por inscrição por dia de Brasília; alerta grave do
-- INMET (laranja/vermelho) fica fora da conta. Quem conta é o coletor (api/_lib/push.mjs), com a chave secreta.
--
-- O app funciona ANTES desta migration: sem as colunas o coletor cai no teto pela rodada inteira (estado.push_dia:
-- rodadas do dia que entregaram aviso não grave), que nunca deixa ninguém passar de 4, mas corta também quem filtrou
-- tipos ou cidades. Depois dela, cada inscrição tem o próprio contador.
-- Cidades do trânsito e horário de silêncio NÃO precisam de coluna: ficam no JSON `avisos` que já existe
-- ({ chuva, uv, transito, mar, silencio, cidades }).
-- O limite do botão "Enviar notificación de prueba" (1 por minuto) usa a coluna ultimo_envio, que já existe (002).

alter table public.push_inscricoes add column if not exists envios_dia smallint not null default 0 check (envios_dia >= 0);
alter table public.push_inscricoes add column if not exists envios_data date; -- dia (Brasília) a que envios_dia se refere

comment on column public.push_inscricoes.envios_dia is 'Notificações entregues em envios_data (dia de Brasília), sem contar alerta grave do INMET. Teto: 4.';
comment on column public.push_inscricoes.envios_data is 'Dia (America/Sao_Paulo) do contador envios_dia; outro dia = contador zerado.';
