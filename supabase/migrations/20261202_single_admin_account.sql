-- Keep a single active CMS administrator and label the account "admin".
insert into public.admin_users (email, name, role, is_active)
values ('shahulofficial16@gmail.com', 'admin', 'admin', true)
on conflict (email) do update
set name = excluded.name,
    role = excluded.role,
    is_active = true;

update public.admin_users
set is_active = false
where lower(email) <> 'shahulofficial16@gmail.com';
