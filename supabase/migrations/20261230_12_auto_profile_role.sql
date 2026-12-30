-- Migration: auto-create profile row with role = 'user' on signup, and require role = 'admin' for admin access

alter table public.admin_profiles
  alter column role set default 'user';

create or replace function public.is_admin() returns boolean as $$
  select exists (
    select 1 from public.admin_profiles
    where is_active = true
      and lower(role) = 'admin'
      and (id = auth.uid() or auth_user_id = auth.uid())
  );
$$ language sql stable security definer;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.admin_profiles (id, auth_user_id, email, name, role, is_active)
  values (
    new.id,
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'user',
    true
  )
  on conflict (email) do update
    set auth_user_id = excluded.auth_user_id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
