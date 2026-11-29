-- Admin Authentication System
-- Supports exactly two authorized admin email accounts
-- Uses Supabase Auth for authentication, with an allowlist for authorization

-- ============================================================
-- ADMIN USERS ALLOWLIST
-- Only these two email addresses can access the admin panel
-- ============================================================
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  is_active boolean not null default true,
  last_login timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Only service role can manage admin users
-- No policies for regular users

create index if not exists admin_users_email_idx on public.admin_users (email);
create index if not exists admin_users_active_idx on public.admin_users (is_active);

-- Function to check if a user is an authorized admin
create or replace function public.is_authorized_admin(user_email text)
returns boolean
language plpgsql
security definer
as $$
begin
  return exists (
    select 1 from public.admin_users
    where email = user_email
    and is_active = true
  );
end;
$$;

-- Trigger to update updated_at timestamp
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_admin_users_updated_at on public.admin_users;
create trigger update_admin_users_updated_at
  before update on public.admin_users
  for each row
  execute function public.update_updated_at_column();

-- ============================================================
-- INITIAL DATA: Insert the two authorized admin emails
-- Replace these with actual admin email addresses
-- ============================================================
-- Note: These emails must also be created in Supabase Auth dashboard
-- or via the Supabase CLI: supabase auth admin create-user --email admin1@example.com --password <password>
-- The admin_users table is the authorization layer; Supabase Auth is the authentication layer.

-- Example placeholder entries (replace with real emails):
-- insert into public.admin_users (email, name, role)
-- values
--   ('admin1@globalrsd.org', 'Primary Administrator', 'super_admin'),
--   ('admin2@globalrsd.org', 'Secondary Administrator', 'admin')
-- on conflict (email) do nothing;