-- SC Explorer · 010 · id pseudônimo de quem não tem e-mail (2026-12-09)
-- CORRETIVA da 009. interno.hash_email(NULL) devolvia o sha256 de '' (e3b0c44298fc…), nunca NULL. Em
-- metricas_planilha(), a venda que só o fluxo n8n viu (sem linha em compras/compras_extras) calcula
-- coalesce(interno.hash_email(NULL), m.email_hash): o hash de '' ganhava sempre e o hash real gravado pelo n8n
-- nunca era usado. Efeito na planilha: todas essas vendas com o MESMO "ID cliente" (e3b0c44298fc), sem perfil
-- cruzado e sem marcar o carrinho abandonado da mesma pessoa como recuperado.
-- Agora e-mail NULL ou em branco → NULL (o coalesce cai no hash do n8n). E-mail preenchido: hash idêntico ao de antes
-- e ao do fluxo n8n (sha256 de trim+minúsculas, 32 hex). Só troca o corpo da função; assinatura e permissões iguais.
-- Ensaio: node --env-file=.env scripts/ensaiar-010.mjs (transação com ROLLBACK, mostra o erro antes e o acerto depois).
create or replace function interno.hash_email(p text)
returns text language sql immutable set search_path = '' as $$
  select case when nullif(trim(p), '') is null then null
    else left(encode(pg_catalog.sha256(convert_to(lower(trim(p)), 'UTF8')), 'hex'), 32) end
$$;
revoke all on function interno.hash_email(text) from public, anon, authenticated;
