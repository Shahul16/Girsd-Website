-- Limit admin access to the two approved accounts.
insert into public.admin_users (email, name, role, is_active)
values
  ('shahulofficial16@gmail.com', 'Primary Administrator', 'admin', true),
  ('mail2kchandrakumar@gmail.com', 'Secondary Administrator', 'admin', true)
on conflict (email) do update
set role = excluded.role,
    is_active = true;

update public.admin_users
set is_active = false
where email not in (
  'shahulofficial16@gmail.com',
  'mail2kchandrakumar@gmail.com'
);
