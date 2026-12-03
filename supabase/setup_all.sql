-- Spotify From Meesho: ONE-SHOT database setup. Safe to run many times.
-- Supabase Dashboard -> SQL Editor -> New query -> paste all -> Run.
create extension if not exists pgcrypto;

create or replace function set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;

create table if not exists profiles(id uuid primary key references auth.users(id) on delete cascade, username text, avatar_url text, created_at timestamptz default now());
create table if not exists playlists(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, name text not null, description text, cover_url text, visibility text not null default 'private' check (visibility in ('private','public')), created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists playlist_songs(id uuid primary key default gen_random_uuid(), playlist_id uuid not null references playlists(id) on delete cascade, video_id text not null, title text, artist text, thumbnail_url text, position int not null default 0, added_at timestamptz default now(), unique(playlist_id,video_id));
create table if not exists favorites(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, video_id text not null, title text, artist text, thumbnail_url text, created_at timestamptz default now(), unique(user_id,video_id));
create table if not exists recently_played(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, video_id text not null, title text, artist text, thumbnail_url text, played_at timestamptz default now());
create table if not exists user_settings(user_id uuid primary key references auth.users(id) on delete cascade, theme text default 'dark', preferred_language text default 'en', updated_at timestamptz default now());
create table if not exists comments(id uuid primary key default gen_random_uuid(), video_id text not null, user_id uuid not null references profiles(id) on delete cascade, body text not null check (char_length(body) between 1 and 500), created_at timestamptz default now());

create index if not exists i_pl_user on playlists(user_id);
create index if not exists i_ps_pl on playlist_songs(playlist_id,position);
create index if not exists i_fav_user on favorites(user_id);
create index if not exists i_rp_user on recently_played(user_id,played_at desc);
create index if not exists i_cm_video on comments(video_id,created_at desc);

drop trigger if exists t_pl on playlists; create trigger t_pl before update on playlists for each row execute function set_updated_at();
drop trigger if exists t_us on user_settings; create trigger t_us before update on user_settings for each row execute function set_updated_at();

alter table profiles enable row level security; alter table playlists enable row level security; alter table playlist_songs enable row level security;
alter table favorites enable row level security; alter table recently_played enable row level security; alter table user_settings enable row level security; alter table comments enable row level security;

drop policy if exists p_own on profiles;   create policy p_own on profiles for all using (id=auth.uid()) with check (id=auth.uid());
drop policy if exists p_read on profiles;  create policy p_read on profiles for select using (true);
drop policy if exists pl_read on playlists;  create policy pl_read on playlists for select using (user_id=auth.uid() or visibility='public');
drop policy if exists pl_write on playlists; create policy pl_write on playlists for all using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists ps_read on playlist_songs;  create policy ps_read on playlist_songs for select using (exists(select 1 from playlists p where p.id=playlist_id and (p.user_id=auth.uid() or p.visibility='public')));
drop policy if exists ps_write on playlist_songs; create policy ps_write on playlist_songs for all using (exists(select 1 from playlists p where p.id=playlist_id and p.user_id=auth.uid())) with check (exists(select 1 from playlists p where p.id=playlist_id and p.user_id=auth.uid()));
drop policy if exists fav_own on favorites; create policy fav_own on favorites for all using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists rp_own on recently_played; create policy rp_own on recently_played for all using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists us_own on user_settings; create policy us_own on user_settings for all using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists c_read on comments; create policy c_read on comments for select using (true);
drop policy if exists c_ins on comments;  create policy c_ins on comments for insert with check (user_id=auth.uid());
drop policy if exists c_del on comments;  create policy c_del on comments for delete using (user_id=auth.uid());

-- Auto-create a profile (username) for every new signup
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles(id,username,avatar_url) values(new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''),split_part(new.email,'@',1)), new.raw_user_meta_data->>'avatar_url') on conflict (id) do nothing;
  insert into user_settings(user_id) values(new.id) on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Profiles for users who signed up BEFORE this script ran
insert into profiles(id,username) select id, coalesce(nullif(raw_user_meta_data->>'full_name',''),split_part(email,'@',1)) from auth.users on conflict (id) do nothing;
insert into user_settings(user_id) select id from auth.users on conflict (user_id) do nothing;

-- Live comments
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='comments') then
    alter publication supabase_realtime add table comments;
  end if;
end $$;

-- Account deletion
create or replace function delete_my_account() returns void language sql security definer set search_path=public as $$ delete from auth.users where id=auth.uid(); $$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;

notify pgrst, 'reload schema';

-- CHECK (run separately): should list 7 tables
-- select table_name from information_schema.tables where table_schema='public' order by 1;
