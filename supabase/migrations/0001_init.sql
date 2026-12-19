-- Courage Hub website schema. Run once in the Supabase SQL editor (or `supabase db push`).
-- Visitors read published scripts; only users listed in `admins` can write.
-- Showcases come from the YouTube channel and executors from the WEAO tracker (scripts/fetch-data.mjs), so they have no tables.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.scripts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,          -- the game's folder name, e.g. "dbog"
  name text not null,
  cover_url text,                     -- optional; the Roblox thumbnail is used without one
  ui jsonb,                           -- the menu, from Template/tools/script-ui (shown by "View features")
  controls int not null default 0,    -- number of options in `ui`, shown as "features"
  sort_order int not null default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

alter table public.admins enable row level security;
alter table public.scripts enable row level security;

create policy "admins read own row" on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy "public read" on public.scripts for select using (published or (select public.is_admin()));
create policy "admin write" on public.scripts for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Cover images: public read, admin write.
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media admin write" on storage.objects for all to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

-- After creating your login in Authentication > Users, make it an admin:
--   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
-- Then turn off "Allow new users to sign up" in Authentication > Sign In / Providers.
-- The admin panel can import the nine menus shipped with the site.
