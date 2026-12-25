-- Aplicat deja pe proiectul „Revista istorie” la 25.12.2026. Păstrat aici ca documentație.
create or replace function public.incrementeaza_vizualizari(articol_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.articole set vizualizari = coalesce(vizualizari, 0) + 1 where id = articol_id;
$$;
revoke all on function public.incrementeaza_vizualizari(bigint) from public;
grant execute on function public.incrementeaza_vizualizari(bigint) to anon, authenticated;
