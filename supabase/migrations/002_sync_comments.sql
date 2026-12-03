-- Run after 001_init.sql
create policy p_read on profiles for select using (true);
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles(id,username,avatar_url) values(new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''),split_part(new.email,'@',1)), new.raw_user_meta_data->>'avatar_url') on conflict do nothing;
  insert into user_settings(user_id) values(new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
insert into profiles(id,username) select id,split_part(email,'@',1) from auth.users on conflict do nothing;

create table comments(
  id uuid primary key default gen_random_uuid(),
  video_id text not null,
  user_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz default now());
create index on comments(video_id, created_at desc);
alter table comments enable row level security;
create policy c_read on comments for select using (true);
create policy c_ins on comments for insert with check (user_id=auth.uid());
create policy c_del on comments for delete using (user_id=auth.uid());
alter publication supabase_realtime add table comments;

create or replace function delete_my_account() returns void language sql security definer set search_path=public as $$
  delete from auth.users where id=auth.uid(); $$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;
