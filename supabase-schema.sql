-- CIYAN IMUT Supabase schema
-- Jalankan semua script ini di Supabase Dashboard > SQL Editor > New Query > Run.

create extension if not exists "pgcrypto";

-- =========================
-- TABLES
-- =========================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Ciyan Imut',
  bio text,
  avatar_url text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('music', 'favorite', 'photo', 'note', 'activity')),
  name text not null,
  icon text default '🌸',
  color text default 'pink',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, type, name)
);

create table if not exists public.music (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  artist text,
  source_type text not null default 'link' check (source_type in ('link', 'upload')),
  audio_url text,
  file_path text,
  cover_url text,
  notes text,
  is_favorite boolean not null default false,
  play_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text,
  emoji text default '💗',
  image_url text,
  link_url text,
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  caption text,
  image_url text not null,
  file_path text,
  taken_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  content text not null,
  mood text,
  color text default 'pink',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text,
  activity_date date not null default current_date,
  activity_time time,
  status text not null default 'plan' check (status in ('plan', 'progress', 'done', 'cancel')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================
-- UPDATED_AT TRIGGER
-- =========================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at before update on public.categories for each row execute function public.set_updated_at();

drop trigger if exists set_music_updated_at on public.music;
create trigger set_music_updated_at before update on public.music for each row execute function public.set_updated_at();

drop trigger if exists set_favorites_updated_at on public.favorites;
create trigger set_favorites_updated_at before update on public.favorites for each row execute function public.set_updated_at();

drop trigger if exists set_photos_updated_at on public.photos;
create trigger set_photos_updated_at before update on public.photos for each row execute function public.set_updated_at();

drop trigger if exists set_notes_updated_at on public.notes;
create trigger set_notes_updated_at before update on public.notes for each row execute function public.set_updated_at();

drop trigger if exists set_activities_updated_at on public.activities;
create trigger set_activities_updated_at before update on public.activities for each row execute function public.set_updated_at();

-- Auto membuat profile saat user register.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- =========================
-- ROW LEVEL SECURITY
-- =========================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.music enable row level security;
alter table public.favorites enable row level security;
alter table public.photos enable row level security;
alter table public.notes enable row level security;
alter table public.activities enable row level security;

-- Profile policies
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
for select using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
for update using (auth.uid() = id) with check (auth.uid() = id);

-- Generic owner policies

drop policy if exists "Users can CRUD own categories" on public.categories;
create policy "Users can CRUD own categories" on public.categories
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can CRUD own music" on public.music;
create policy "Users can CRUD own music" on public.music
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can CRUD own favorites" on public.favorites;
create policy "Users can CRUD own favorites" on public.favorites
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can CRUD own photos" on public.photos;
create policy "Users can CRUD own photos" on public.photos
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can CRUD own notes" on public.notes;
create policy "Users can CRUD own notes" on public.notes
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can CRUD own activities" on public.activities;
create policy "Users can CRUD own activities" on public.activities
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =========================
-- STORAGE BUCKETS + POLICIES
-- =========================
-- Bucket dibuat public agar file yang diupload bisa langsung tampil lewat public URL.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('ciyan-avatars', 'ciyan-avatars', true, 5242880, array['image/png','image/jpeg','image/jpg','image/webp','image/gif']),
  ('ciyan-photos', 'ciyan-photos', true, 10485760, array['image/png','image/jpeg','image/jpg','image/webp','image/gif']),
  ('ciyan-music', 'ciyan-music', true, 52428800, array['audio/mpeg','audio/mp3','audio/wav','audio/ogg','audio/webm','audio/aac','audio/x-m4a','audio/mp4'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Supabase Storage RLS policies.
-- Path file selalu: user_id/nama-file.ext

drop policy if exists "Public can read CIYAN files" on storage.objects;
create policy "Public can read CIYAN files" on storage.objects
for select using (bucket_id in ('ciyan-avatars', 'ciyan-photos', 'ciyan-music'));

drop policy if exists "Users can upload own CIYAN files" on storage.objects;
create policy "Users can upload own CIYAN files" on storage.objects
for insert with check (
  bucket_id in ('ciyan-avatars', 'ciyan-photos', 'ciyan-music')
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update own CIYAN files" on storage.objects;
create policy "Users can update own CIYAN files" on storage.objects
for update using (
  bucket_id in ('ciyan-avatars', 'ciyan-photos', 'ciyan-music')
  and auth.uid()::text = (storage.foldername(name))[1]
) with check (
  bucket_id in ('ciyan-avatars', 'ciyan-photos', 'ciyan-music')
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own CIYAN files" on storage.objects;
create policy "Users can delete own CIYAN files" on storage.objects
for delete using (
  bucket_id in ('ciyan-avatars', 'ciyan-photos', 'ciyan-music')
  and auth.uid()::text = (storage.foldername(name))[1]
);
