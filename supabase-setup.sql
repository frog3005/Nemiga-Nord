-- Общий каталог дистанций. Выполнить один раз: Supabase → SQL Editor → New query → вставить → Run.

create table public.distances (
  id         uuid primary key,
  name       text not null check (char_length(name) between 1 and 60),
  created    timestamptz not null default now(),
  runners    int  not null default 0 check (runners between 0 and 40),
  cps        int  not null default 0 check (cps between 0 and 300),
  owner_hash text not null check (char_length(owner_hash) = 64),
  base       uuid,   -- номер исходной дистанции, если эта строка является новой версией (добавили бегунов)
  data       jsonb not null check (pg_column_size(data) < 8000000)
);

alter table public.distances enable row level security;

-- читать и добавлять может любой посетитель сайта; изменять и удалять напрямую нельзя
create policy "read all" on public.distances for select to anon using (true);
create policy "add any"  on public.distances for insert to anon with check (true);

revoke all on public.distances from anon, authenticated;
grant select (id, name, created, runners, cps, base, data) on public.distances to anon;
grant insert (id, name, runners, cps, owner_hash, base, data) on public.distances to anon;

-- удаление своей дистанции: нужен секрет, который браузер автора получил при публикации
create or replace function public.delete_distance(p_id uuid, p_token text)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.distances
   where id = p_id and owner_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex');
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.delete_distance(uuid, text) from public;
grant execute on function public.delete_distance(uuid, text) to anon;

-- Фото карты хранится один раз. Выполнить один раз: Supabase → SQL Editor → New query → вставить → Run.
create table public.maps (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'),
  img  text not null check (img like 'data:image/%' and octet_length(img) < 7000000)
);
alter table public.maps enable row level security;
create policy "read maps" on public.maps for select to anon using (true);
create policy "add maps"  on public.maps for insert to anon with check (true);
revoke all on public.maps from anon, authenticated;
grant select, insert on public.maps to anon;
