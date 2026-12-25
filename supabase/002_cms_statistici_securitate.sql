-- Revista de Istorie: administratori, ciorne/programare/coș, setări, statistici, jurnal.
-- Migrarea doar adaugă: niciun articol, proiect sau subiect nu este șters sau rescris.

-- ===== 1. Administratori =====
-- Până acum ORICE cont autentificat putea scrie, iar înregistrarea de conturi este deschisă.
create schema if not exists intern;
create table if not exists public.administratori (
  user_id uuid primary key references auth.users(id) on delete cascade,
  adaugat_la timestamptz not null default now()
);
alter table public.administratori enable row level security;
insert into public.administratori (user_id)
  select id from auth.users where (select count(*) from auth.users) = 1
  on conflict do nothing;

create or replace function intern.este_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.administratori where user_id = (select auth.uid()));
$$;
revoke all on function intern.este_admin() from public;
grant usage on schema intern to anon, authenticated;
grant execute on function intern.este_admin() to anon, authenticated;

create policy "contul propriu" on public.administratori for select to authenticated
  using (user_id = (select auth.uid()));

-- ===== 2. Coloane noi: ciorne, programare, coș, descrieri =====
alter table public.articole
  add column if not exists status text not null default 'publicat' check (status in ('publicat','ciorna','cos')),
  add column if not exists publicat_la timestamptz not null default now(),
  add column if not exists actualizat_la timestamptz not null default now(),
  add column if not exists descriere text;
alter table public.proiecte
  add column if not exists status text not null default 'publicat' check (status in ('publicat','ciorna','cos')),
  add column if not exists publicat_la timestamptz not null default now(),
  add column if not exists actualizat_la timestamptz not null default now(),
  add column if not exists descriere text;
alter table public.subiecte_bac
  add column if not exists status text not null default 'publicat' check (status in ('publicat','ciorna','cos')),
  add column if not exists publicat_la timestamptz not null default now(),
  add column if not exists actualizat_la timestamptz not null default now(),
  add column if not exists descriere text,
  add column if not exists tip text not null default 'subiect' check (tip in ('subiect','barem','resursa'));
update public.articole set publicat_la = created_at, actualizat_la = created_at;
update public.proiecte set publicat_la = created_at, actualizat_la = created_at;
update public.subiecte_bac set publicat_la = created_at, actualizat_la = created_at;

-- Rezumatul scurt evită descărcarea textelor întregi în paginile cu liste.
alter table public.articole add column if not exists rezumat text generated always as
  (left(regexp_replace(coalesce(nullif(btrim(descriere), ''), continut), '[#*>\s]+', ' ', 'g'), 260)) stored;

create index if not exists articole_publicare on public.articole (status, publicat_la desc);

-- ===== 3. Setări =====
create table if not exists public.setari (
  cheie text primary key check (cheie in ('site','panou','liste')),
  valoare jsonb not null check (jsonb_typeof(valoare) = 'object' and pg_column_size(valoare) < 100000),
  actualizat_la timestamptz not null default now()
);
alter table public.setari enable row level security;
create policy "setarile site-ului sunt publice" on public.setari for select to anon, authenticated using (cheie = 'site');
create policy "admin setari" on public.setari for all to authenticated
  using ((select intern.este_admin())) with check ((select intern.este_admin()));

-- ===== 4. Politici RLS pe conținut =====
do $$ declare p record; begin
  for p in select tablename, policyname from pg_policies where schemaname = 'public'
           and tablename in ('articole','proiecte','subiecte_bac','categorii','newsletter_abonati')
  loop execute format('drop policy %I on public.%I', p.policyname, p.tablename); end loop;
end $$;
do $$ declare t text; begin
  foreach t in array array['articole','proiecte','subiecte_bac'] loop
    execute format('create policy "public: doar publicat" on public.%I for select to anon, authenticated
      using (status = ''publicat'' and publicat_la <= now())', t);
  end loop;
  foreach t in array array['articole','proiecte','subiecte_bac','categorii','newsletter_abonati'] loop
    execute format('create policy "admin: control complet" on public.%I for all to authenticated
      using ((select intern.este_admin())) with check ((select intern.este_admin()))', t);
    execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from anon', t);
    execute format('revoke truncate, references, trigger on public.%I from authenticated', t);
  end loop;
end $$;
create policy "public: categorii" on public.categorii for select to anon, authenticated using (true);
revoke all on public.newsletter_abonati from anon;
revoke all on public.administratori, public.setari from anon, authenticated;
grant select on public.administratori to authenticated;
grant select on public.setari to anon;
grant select, insert, update, delete on public.setari to authenticated;

-- ===== 5. Jurnal de activitate =====
create table if not exists public.jurnal (
  id bigint generated always as identity primary key,
  moment timestamptz not null default now(),
  actiune text not null, tabel text not null, element text not null, titlu text
);
alter table public.jurnal enable row level security;
create policy "admin citeste jurnalul" on public.jurnal for select to authenticated using ((select intern.este_admin()));
revoke all on public.jurnal from anon, authenticated;
grant select on public.jurnal to authenticated;
create index if not exists jurnal_moment on public.jurnal (moment desc);

create or replace function intern.actualizeaza_data() returns trigger
language plpgsql set search_path = '' as $$
declare ignora constant text[] := array['vizualizari','rezumat','actualizat_la'];
begin
  -- Contorul de vizualizări nu este o editare; rezumatul e calculat abia după acest trigger.
  if to_jsonb(new) - ignora is distinct from to_jsonb(old) - ignora then new.actualizat_la := now(); end if;
  return new;
end $$;
create or replace function intern.scrie_jurnal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
        v jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
        r jsonb := coalesce(n, v); a text;
begin
  if auth.uid() is null then return null; end if;
  a := case when tg_op = 'INSERT' and n->>'status' = 'ciorna' then 'ciornă nouă'
            when tg_op = 'INSERT' then 'adăugat'
            when tg_op = 'DELETE' then 'șters definitiv'
            when n->>'status' = 'cos' and v->>'status' <> 'cos' then 'mutat la coș'
            when v->>'status' = 'cos' and n->>'status' <> 'cos' then 'restaurat'
            when v->>'status' = 'ciorna' and n->>'status' = 'publicat' then 'publicat'
            else 'modificat' end;
  insert into public.jurnal (actiune, tabel, element, titlu) values (a, tg_table_name,
    coalesce(r->>'id', r->>'cheie'),
    left(coalesce(r->>'titlu', r->>'nume_proiect', r->>'nume', concat_ws(' ', r->>'profil', r->>'an', r->>'sesiune')), 200));
  delete from public.jurnal where moment < now() - interval '1 year';
  return null;
end $$;
revoke all on function intern.actualizeaza_data(), intern.scrie_jurnal() from public;
do $$ declare t text; begin
  foreach t in array array['articole','proiecte','subiecte_bac'] loop
    execute format('create trigger data_modificarii before update on public.%I for each row execute function intern.actualizeaza_data()', t);
  end loop;
  foreach t in array array['articole','proiecte','subiecte_bac','categorii'] loop
    execute format('create trigger jurnal after insert or update or delete on public.%I for each row execute function intern.scrie_jurnal()', t);
  end loop;
end $$;
create trigger jurnal after insert or update on public.setari for each row
  when (new.cheie = 'site') execute function intern.scrie_jurnal();

-- ===== 6. Statistici =====
-- vizitator = număr aleatoriu păstrat în browser cel mult 90 de zile; fără IP, nume, email sau amprentă.
-- sesiune   = vizite ale aceluiași vizitator fără pauză mai mare de 30 de minute.
create table if not exists public.vizite (
  id bigint generated always as identity primary key,
  moment timestamptz not null default now(),
  vizitator uuid not null, sesiune uuid not null,
  pagina text not null, element_id bigint, sursa text
);
alter table public.vizite enable row level security;  -- nicio politică: se accesează doar prin funcțiile de mai jos
revoke all on public.vizite from anon, authenticated;
create index if not exists vizite_moment on public.vizite (moment);
create index if not exists vizite_vizitator on public.vizite (vizitator, moment);
create index if not exists vizite_element on public.vizite (pagina, element_id, moment);

create or replace function public.inregistreaza_vizita(p_vizitator uuid, p_sesiune uuid, p_pagina text,
  p_element bigint default null, p_sursa text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare ua text := coalesce(nullif(current_setting('request.headers', true), '')::json->>'user-agent', ''); prima boolean;
begin
  if p_vizitator is null or p_sesiune is null or intern.este_admin() then return; end if;
  if ua ~* '(bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python)' then return; end if;
  if p_pagina is null or p_pagina not in ('index','articole','articol','proiecte','proiect','bac','vizualizare-subiect','despre','rezultate-cautare','confidentialitate') then return; end if;
  if p_pagina in ('articol','proiect','vizualizare-subiect') then
    if not (case p_pagina
      when 'articol' then exists (select 1 from public.articole where id = p_element and status = 'publicat' and publicat_la <= now())
      when 'proiect' then exists (select 1 from public.proiecte where id = p_element and status = 'publicat' and publicat_la <= now())
      else exists (select 1 from public.subiecte_bac where id = p_element and status = 'publicat' and publicat_la <= now()) end) then return; end if;
  else p_element := null; end if;
  -- Limite împotriva umflării artificiale a cifrelor și a umplerii bazei.
  if (select count(*) from public.vizite where vizitator = p_vizitator and moment > now() - interval '1 minute') >= 30
    or (select count(*) from public.vizite where moment > now() - interval '1 minute') >= 600 then return; end if;
  p_sursa := lower(p_sursa);
  if p_sursa !~ '^[a-z0-9.-]{1,80}$' then p_sursa := null; end if;
  if p_pagina = 'articol' then
    prima := not exists (select 1 from public.vizite where vizitator = p_vizitator and sesiune = p_sesiune and pagina = 'articol' and element_id = p_element);
  end if;
  insert into public.vizite (vizitator, sesiune, pagina, element_id, sursa) values (p_vizitator, p_sesiune, p_pagina, p_element, p_sursa);
  if prima then update public.articole set vizualizari = coalesce(vizualizari, 0) + 1 where id = p_element; end if;
end $$;
revoke all on function public.inregistreaza_vizita(uuid, uuid, text, bigint, text) from public;
grant execute on function public.inregistreaza_vizita(uuid, uuid, text, bigint, text) to anon, authenticated;

create or replace function intern.sumar(de_la timestamptz, pana_la timestamptz) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('vizitatori', count(distinct vizitator), 'sesiuni', count(distinct sesiune), 'vizualizari', count(*))
  from public.vizite where moment >= de_la and moment < pana_la;
$$;
revoke all on function intern.sumar(timestamptz, timestamptz) from public;

create or replace function public.statistici(p_zile int default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare tz constant text := 'Europe/Bucharest'; azi date := (now() at time zone tz)::date;
        z int := least(greatest(coalesce(p_zile, 30), 7), 365); start_azi timestamptz := azi::timestamp at time zone tz;
        inceput timestamptz; per timestamptz; rez jsonb;
begin
  if not intern.este_admin() then raise exception 'Acces permis doar administratorului.' using errcode = '42501'; end if;
  delete from public.vizite where moment < now() - interval '400 days';
  per := (azi - (z - 1))::timestamp at time zone tz;
  select min(moment) into inceput from public.vizite;
  select jsonb_build_object(
    'inceput', inceput, 'zile', z,
    'azi', intern.sumar(start_azi, now() + interval '1 second'),
    -- ieri doar până la aceeași oră, ca o zi neterminată să nu pară o scădere
    'ieri', intern.sumar((azi - 1)::timestamp at time zone tz, now() - interval '1 day'),
    'z7', intern.sumar((azi - 6)::timestamp at time zone tz, now() + interval '1 second'),
    'z7_ant', intern.sumar((azi - 13)::timestamp at time zone tz, now() - interval '7 days'),
    'z30', intern.sumar((azi - 29)::timestamp at time zone tz, now() + interval '1 second'),
    'z30_ant', intern.sumar((azi - 59)::timestamp at time zone tz, now() - interval '30 days'),
    'per', intern.sumar(per, now() + interval '1 second'),
    'per_ant', intern.sumar((azi - (2 * z - 1))::timestamp at time zone tz, now() - make_interval(days => z)),
    'serie', (select jsonb_agg(jsonb_build_object('zi', d.zi, 'vizitatori', coalesce(v.u, 0), 'vizualizari', coalesce(v.n, 0)) order by d.zi)
      from (select (azi - g) as zi from generate_series(0, z - 1) g) d
      left join (select (moment at time zone tz)::date zi, count(distinct vizitator) u, count(*) n
                 from public.vizite where moment >= per group by 1) v on v.zi = d.zi),
    'pagini', (select coalesce(jsonb_agg(x order by x.vizualizari desc), '[]') from (
      select v.pagina, v.element_id, count(*) vizualizari, count(distinct v.vizitator) vizitatori,
        case v.pagina when 'articol' then (select titlu from public.articole where id = v.element_id)
          when 'proiect' then (select nume_proiect from public.proiecte where id = v.element_id)
          when 'vizualizare-subiect' then (select concat_ws(' ', profil, an, sesiune) from public.subiecte_bac where id = v.element_id) end titlu
      from public.vizite v where v.moment >= per group by v.pagina, v.element_id order by count(*) desc limit 15) x),
    'articole', (select coalesce(jsonb_agg(x order by x.vizualizari desc, x.total desc), '[]') from (
      select a.id, a.titlu, coalesce(a.vizualizari, 0) total, count(v.id) vizualizari, count(distinct v.vizitator) cititori
      from public.articole a left join public.vizite v on v.pagina = 'articol' and v.element_id = a.id and v.moment >= per
      where a.status = 'publicat' group by a.id) x),
    'surse', (select coalesce(jsonb_agg(x order by x.sesiuni desc), '[]') from (
      select coalesce(s.sursa, '') sursa, count(*) sesiuni from (
        select distinct on (sesiune) sesiune, sursa from public.vizite where moment >= per order by sesiune, moment) s
      group by 1 order by 2 desc limit 10) x)
  ) into rez;
  return rez;
end $$;
revoke all on function public.statistici(int) from public, anon;
grant execute on function public.statistici(int) to authenticated;

-- ===== 7. Fișiere =====
do $$ declare p text; begin
  foreach p in array array['Permite upload admin 14gq0t5_1','Permite upload admin 14gq0t5_0','citire publica imagini',
    'scriere doar admin imagini','actualizare doar admin imagini','stergere doar admin imagini']
  loop execute format('drop policy if exists %I on storage.objects', p); end loop;
end $$;
create policy "admin: fisiere" on storage.objects for all to authenticated
  using (bucket_id in ('imagini-articole','fisiere-proiecte') and (select intern.este_admin()))
  with check (bucket_id in ('imagini-articole','fisiere-proiecte') and (select intern.este_admin()));
-- Fișierele publice se văd în continuare prin adresa lor; doar listarea lor de către oricine este oprită.
update storage.buckets set file_size_limit = 52428800, allowed_mime_types = array[
  'image/avif','image/webp','image/jpeg','image/png','image/gif','application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation','application/zip','application/x-zip-compressed','video/mp4']
where id in ('imagini-articole','fisiere-proiecte');

revoke all on function public.rls_auto_enable() from public, anon, authenticated;
