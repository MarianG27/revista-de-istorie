-- Revista de Istorie: publicitate, sursa și încadrarea fotografiilor, categorii noi.
-- Migrarea doar adaugă; cuvintele articolelor nu se schimbă.

-- ===== 1. Setările publicității =====
alter table public.setari drop constraint if exists setari_cheie_check;
alter table public.setari add constraint setari_cheie_check check (cheie in ('site','panou','liste','publicitate'));
drop policy if exists "setarile site-ului sunt publice" on public.setari;
create policy "setarile site-ului sunt publice" on public.setari for select to anon, authenticated
  using (cheie in ('site','publicitate'));

-- ===== 2. Reclame proprii =====
create table if not exists public.reclame (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  titlu text not null check (length(btrim(titlu)) between 1 and 120),
  descriere text check (length(descriere) <= 240),
  imagine text check (imagine ~ '^https?://'),
  link text not null check (link ~* '^https?://[^\s"<>]+$' and length(link) <= 600),
  eticheta text not null default 'Publicitate' check (eticheta in ('Publicitate','Sponsorizat')),
  pozitii text[] not null default '{}' check (pozitii <@ array['sus','grup','text','lateral','final']),
  data_inceput date not null default (now() at time zone 'Europe/Bucharest')::date,
  data_sfarsit date,
  activ boolean not null default false,
  constraint perioada_valida check (data_sfarsit is null or data_sfarsit >= data_inceput)
);
alter table public.reclame enable row level security;
-- Vizitatorii văd numai reclamele active, în perioada lor.
create policy "public: reclame in perioada" on public.reclame for select to anon, authenticated
  using (activ and (now() at time zone 'Europe/Bucharest')::date between data_inceput and coalesce(data_sfarsit, 'infinity'::date));
create policy "admin: reclame" on public.reclame for all to authenticated
  using ((select intern.este_admin())) with check ((select intern.este_admin()));
revoke all on public.reclame from anon, authenticated;
grant select on public.reclame to anon;
grant select, insert, update, delete on public.reclame to authenticated;
create trigger jurnal after insert or update or delete on public.reclame for each row execute function intern.scrie_jurnal();
drop trigger if exists jurnal on public.setari;
create trigger jurnal after insert or update on public.setari for each row
  when (new.cheie in ('site','publicitate')) execute function intern.scrie_jurnal();

-- ===== 3. Fotografii: sursa și punctul important al cadrului =====
alter table public.articole
  add column if not exists sursa_imagine text,
  add column if not exists focalizare text check (focalizare ~ '^\d{1,3}% \d{1,3}%$');

-- Imagini istorice cu licență verificată în locul celor fără legătură cu textul.
-- Se aplică numai dacă articolul are încă poza veche; fișierele vechi rămân în Storage.
update public.articole a set imagine = n.imagine, sursa_imagine = n.sursa, focalizare = n.foc
from (values
  (33, '0.2345870415120045.avif', 'assets/articole/stefan-cel-mare-v.webp', 'Constantin Lecca, „Ștefan cel Mare”, domeniu public, Wikimedia Commons', '50% 24%'),
  (32, '0.8695270950431394.avif', 'assets/articole/alexandru-mozaic-v.webp', 'Mozaicul lui Alexandru, Pompeii (detaliu), domeniu public, Wikimedia Commons', '38% 40%'),
  (31, '0.8173646110718722.avif', 'assets/articole/gara-saint-lazare-v.webp', 'Claude Monet, „Gara Saint-Lazare”, 1877, domeniu public, Wikimedia Commons', '55% 55%'),
  (30, '0.7835035240545845.avif', 'assets/articole/legiuni-testudo-v.webp', 'Foto: Neil Carey, reconstituire a formației testudo, CC BY-SA 2.0, Wikimedia Commons', '50% 45%')
) as n(id, veche, imagine, sursa, foc)
where a.id = n.id and a.imagine like '%' || n.veche;

-- O a doua fotografie, în text, după primul paragraf. Cuvintele articolelor nu se schimbă.
-- La articolul 33 se unește și prima propoziție, ruptă de rânduri goale.
update public.articole set continut = regexp_replace(continut, '^(Ștefan cel Mare, domnitorul Moldovei timp de aproape)\s*\n\s*(jumătate)', '\1 \2') where id = 33;
update public.articole a set continut = regexp_replace(a.continut, '\n\s*\n', E'\n\n![' || n.descriere || '](' || n.fisier || E')\n\n')
from (values
  (33, 'assets/articole/cetatea-suceava-v.webp', 'Cetatea de Scaun a Sucevei. Foto: Cezar Suceveanu, CC BY 3.0, Wikimedia Commons'),
  (32, 'assets/articole/batalia-issus-v.webp', 'Albrecht Altdorfer, „Bătălia lui Alexandru la Issus”, 1529 (detaliu), domeniu public, Wikimedia Commons'),
  (31, 'assets/articole/coalbrookdale-v.webp', 'Philipp Jakob Loutherbourg, „Coalbrookdale noaptea”, 1801, domeniu public, Wikimedia Commons'),
  (30, 'assets/articole/coloana-traian-v.webp', 'Artilerie romană pe car, relief de pe Columna lui Traian, domeniu public, Wikimedia Commons')
) as n(id, fisier, descriere)
where a.id = n.id and a.continut !~ '!\[';

-- ===== 4. Categorii noi (cele existente rămân) =====
insert into public.categorii (nume)
select n from unnest(array['Istoria Universală','Evul Mediu','Personalități istorice','Istorie contemporană']) n
where not exists (select 1 from public.categorii c where lower(c.nume) = lower(n));
