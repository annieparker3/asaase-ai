-- Earth AI — Supabase setup
-- Run this in the Supabase SQL Editor (Dashboard → SQL → New query)

-- Waitlist (used by /api/waitlist in production)
create table if not exists public.waitlist (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  created_at timestamptz default now()
);

alter table public.waitlist enable row level security;

-- Only the service role can read/write waitlist (via API routes)
-- No public policies needed — inserts go through serverless functions

-- Optional: profiles table synced with auth.users
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  email text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(trim(concat(
        new.raw_user_meta_data->>'given_name',
        ' ',
        new.raw_user_meta_data->>'family_name'
      )), ''),
      ''
    ),
    new.email
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- If you already ran an older version of this script, re-run only the
-- handle_new_user function above so Google display names are saved correctly.
