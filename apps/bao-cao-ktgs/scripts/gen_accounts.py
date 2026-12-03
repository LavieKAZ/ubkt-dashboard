"""Sinh supabase/05_accounts.sql tu private/tai_khoan.csv. Tao moi hoac cap nhat mat khau."""
import csv, sys
src, out = sys.argv[1], sys.argv[2]
DOMAIN = '@tdk-tanmy.local'
q = lambda s: "'" + s.replace("'", "''") + "'"
rows = [r for r in csv.DictReader(open(src, encoding='utf-8')) if r['role'] == 'ubkt']  # don vi nop khong can tai khoan; chi UBKT dang nhap
vals = ',\n'.join(f"({q(r['tai_khoan'] + DOMAIN)},{q(r['mat_khau'])},{q(r['unit_id'])},{q(r['role'])})" for r in rows)
sql = f"""-- KHONG dua tep nay len git (chua mat khau).
create temp table tdk_acc(email text, pw text, unit_id text, role text);
insert into tdk_acc values
{vals};

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', a.email,
  extensions.crypt(a.pw, extensions.gen_salt('bf')), now(),
  '{{"provider":"email","providers":["email"]}}'::jsonb, '{{}}'::jsonb, now(), now(), '', '', '', '', '', '', '', ''
from tdk_acc a where not exists (select 1 from auth.users u where u.email = a.email);

update auth.users u set encrypted_password = extensions.crypt(a.pw, extensions.gen_salt('bf')), updated_at = now()
from tdk_acc a where u.email = a.email;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now()
from auth.users u join tdk_acc a on a.email = u.email
where not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

insert into public.tdk_profiles(user_id, unit_id, role)
select u.id, a.unit_id, a.role from auth.users u join tdk_acc a on a.email = u.email
on conflict (user_id) do update set unit_id = excluded.unit_id, role = excluded.role;

drop table tdk_acc;
"""
open(out, 'w', encoding='utf-8').write(sql)
print(len(rows), 'accounts')
