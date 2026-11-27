-- Uruchom w Supabase: SQL Editor -> New query -> Run.
-- Uwaga: zgodnie z ustaleniem aplikacja nie wymaga logowania.
-- Każda osoba mająca URL projektu i klucz publiczny może czytać/zmieniać listę.

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  author text not null default 'Nieznany',
  purchased boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.shopping_items enable row level security;

drop policy if exists "public can read shopping list" on public.shopping_items;
create policy "public can read shopping list"
on public.shopping_items for select to anon, authenticated using (true);

drop policy if exists "public can add shopping items" on public.shopping_items;
create policy "public can add shopping items"
on public.shopping_items for insert to anon, authenticated with check (true);

drop policy if exists "public can edit shopping items" on public.shopping_items;
create policy "public can edit shopping items"
on public.shopping_items for update to anon, authenticated using (true) with check (true);

drop policy if exists "public can delete shopping items" on public.shopping_items;
create policy "public can delete shopping items"
on public.shopping_items for delete to anon, authenticated using (true);

-- Realtime: odświeżanie listy na wszystkich telefonach.
do $$
begin
  alter publication supabase_realtime add table public.shopping_items;
exception when duplicate_object then
  null;
end $$;
