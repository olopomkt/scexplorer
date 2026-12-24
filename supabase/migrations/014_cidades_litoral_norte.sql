-- 014 · A pesquisa de fim de viagem aceita Tijucas, Porto Belo e Bombinhas (24/12/2026).
-- Só alarga a lista aceita; nenhuma linha muda. Aplicar ANTES do deploy do app com as 8 cidades:
-- sem ela, quem escolher uma das 3 cidades novas recebe erro ao enviar a pesquisa.
do $$
declare col text; nome text;
begin
  foreach col in array array['cidade_mais_ficou', 'cidade_mais_gostou', 'cidade_mais_divertida'] loop
    for nome in
      select c.conname from pg_constraint c
       where c.conrelid = 'public.pesquisa_temporada'::regclass and c.contype = 'c'
         and pg_get_constraintdef(c.oid) like '%' || col || '%'
    loop
      execute format('alter table public.pesquisa_temporada drop constraint %I', nome);
    end loop;
    execute format('alter table public.pesquisa_temporada add constraint %I check (%I in (''floripa'', ''saojose'', ''palhoca'', ''biguacu'', ''gcr'', ''tijucas'', ''portobelo'', ''bombinhas''))',
      'pesquisa_temporada_' || col || '_check', col);
  end loop;
end $$;
