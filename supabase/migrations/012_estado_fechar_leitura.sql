-- SC Explorer · 012 · fecha a leitura direta da tabela `estado` (2026-12-16, auditoria de segurança 🔴-1)
-- Aplicar SÓ DEPOIS do deploy do app (lê public.estado_app()) e da landing (lê public.estado_vitrine()), migration 011.
-- Depois desta: anon e authenticated não leem mais a tabela (sem policy + sem GRANT). O coletor e o push seguem
-- lendo e gravando com a chave secreta (service_role ignora RLS e mantém o GRANT).
drop policy if exists "estado: leitura pública" on public.estado;
revoke all on public.estado from anon, authenticated;
alter table public.estado enable row level security;
