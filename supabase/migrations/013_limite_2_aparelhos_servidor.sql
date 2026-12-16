-- SC Explorer · 013 · limite de 2 aparelhos por conta, valendo NO SERVIDOR (2026-12-16, auditoria de segurança 🟡-2)
-- Decisão do dono (16/12): "limite de 2 aparelhos é o máximo". Admin segue sem limite (papel em app_metadata).
--
-- Antes: registrar_aparelho() só AVISAVA o limite (4) e quem barrava era a tela; tem_acesso() e meus_produtos() não
-- olhavam os aparelhos, então qualquer sessão logada da conta via o ao vivo e abria as guias.
--
-- Como o aparelho é identificado: pela SESSÃO do Supabase Auth (claim `session_id` do JWT, assinado pelo servidor; não dá
-- para inventar). Cada login abre uma sessão nova. Um "lugar" em public.aparelhos guarda a sessão que o ocupa (coluna
-- `sessao`, migration 005). O id do aparelho que o navegador manda (p_aparelho, guardado no localStorage) serve só para
-- reaproveitar o lugar quando o MESMO celular entra de novo; trocar esse id não dá lugar extra:
--   - a mesma sessão nunca ocupa 2 lugares (registrar de novo com outro id move o lugar);
--   - ocupar um lugar que tem OUTRA sessão viva derruba essa sessão (auth.sessions) — o celular antigo sai.
-- Conteúdo pago só sai para a sessão que ocupa um lugar:
--   - interno.sessao_tem_lugar(uid)  → admin ou a sessão do JWT está em public.aparelhos;
--   - public.tem_acesso()            → passe válido E sessao_tem_lugar (estado_app da 011 usa esta);
--   - public.meus_produtos()         → sem lugar = nenhuma guia (o /api/produto usa esta).
-- public.meu_passe() NÃO muda: a tela precisa saber que existe passe para mostrar "Llegaste a 2 celulares".

create or replace function interno.sessao_tem_lugar(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(interno.e_admin(p_user), false) or exists (
    select 1 from public.aparelhos a
    where a.user_id = p_user and a.sessao is not null
      and a.sessao = nullif(auth.jwt() ->> 'session_id', '')::uuid)
$$;
revoke all on function interno.sessao_tem_lugar(uuid) from public, anon, authenticated;

create or replace function public.registrar_aparelho(p_aparelho text, p_nome text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  sess uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  antiga uuid;
  achou boolean;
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
  -- lugares de sessões que já acabaram (saiu, expirou, desconectado) ficam livres
  delete from public.aparelhos a where a.user_id = uid and a.aparelho <> p_aparelho and a.sessao is not null
    and not exists (select 1 from auth.sessions s where s.id = a.sessao);
  -- a mesma sessão nunca ocupa 2 lugares: registrar com outro id de aparelho MOVE o lugar
  if sess is not null then
    delete from public.aparelhos a where a.user_id = uid and a.sessao = sess and a.aparelho <> p_aparelho;
  end if;
  select a.sessao, true into antiga, achou from public.aparelhos a where a.user_id = uid and a.aparelho = p_aparelho;
  if coalesce(achou, false) then
    -- mesmo id de aparelho com OUTRA sessão ainda viva: o lugar é de uma sessão só, a antiga sai
    if antiga is not null and sess is not null and antiga <> sess then
      delete from auth.sessions s where s.id = antiga and s.user_id = uid;
    end if;
    update public.aparelhos set nome = p_nome, sessao = coalesce(sess, sessao), visto_em = now()
      where user_id = uid and aparelho = p_aparelho;
    return jsonb_build_object('ok', true);
  end if;
  select count(*) into n from public.aparelhos where user_id = uid;
  if n >= 2 and not interno.e_admin(uid) then
    return jsonb_build_object('ok', false, 'motivo', 'limite', 'aparelhos', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.nome, 'criado_em', a.criado_em, 'visto_em', a.visto_em) order by a.criado_em), '[]'::jsonb)
      from public.aparelhos a where a.user_id = uid));
  end if;
  insert into public.aparelhos (user_id, aparelho, nome, sessao) values (uid, p_aparelho, p_nome, sess);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.registrar_aparelho(text, text) from public, anon;
grant execute on function public.registrar_aparelho(text, text) to authenticated;

create or replace function public.tem_acesso()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    interno.e_admin(auth.uid())
    or (interno.sessao_tem_lugar(auth.uid())
        and exists (select 1 from public.meu_passe() p where p.acesso_de <= now() and now() <= p.acesso_ate)))
$$;
revoke all on function public.tem_acesso() from public, anon;
grant execute on function public.tem_acesso() to authenticated;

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
  if not coalesce(interno.sessao_tem_lugar(uid), false) then return '{}'::text[]; end if;
  select lower(u.email) into meu_email from auth.users u where u.id = uid and u.email_confirmed_at is not null;
  select coalesce(array_agg(distinct g order by g), '{}'::text[]) into r from (
    select x.produto g from public.meus_extras() x
    union
    select gg from public.compras c cross join lateral unnest(c.guias) gg
      where c.status = 'paga' and (c.email = meu_email or c.stripe_session_id in (select e.sessao from public.stripe_eventos e where e.user_id = uid))
  ) s where g = any (todos);
  if r @> todos then r := r || array['pack-completo']; end if;
  return r;
end $$;
revoke all on function public.meus_produtos() from public, anon;
grant execute on function public.meus_produtos() to authenticated;
