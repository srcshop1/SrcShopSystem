-- Önce traproom-all-in-one.sql çalışmış olmalı.
-- BURAYA_KENDI_SIFREN yerine kendi owner şifreni yaz ve tamamını çalıştır.

do $$
declare
  v_email text := 'srcuveys@gmail.com';
  v_username text := 'Luzy';
  v_password text := 'BURAYA_KENDI_SIFREN';
  v_user_id uuid;
begin
  if v_password = 'BURAYA_KENDI_SIFREN' then
    raise exception 'v_password alanına kendi şifreni yazmalısın';
  end if;

  if char_length(v_password) < 8 then
    raise exception 'Şifre en az 8 karakter olmalı';
  end if;

  select id
  into v_user_id
  from auth.users
  where lower(email) = lower(v_email)
  limit 1;

  if v_user_id is null then
    v_user_id := gen_random_uuid();

    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    )
    values (
      v_user_id,
      '00000000-0000-0000-0000-000000000000'::uuid,
      'authenticated',
      'authenticated',
      lower(v_email),
      crypt(v_password, gen_salt('bf')),
      timezone('utc', now()),
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'username', v_username,
        'country_code', 'TR',
        'language', 'tr'
      ),
      timezone('utc', now()),
      timezone('utc', now())
    );
  else
    update auth.users
    set encrypted_password = crypt(v_password, gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, timezone('utc', now())),
        confirmation_token = '',
        email_change = '',
        email_change_token_new = '',
        recovery_token = '',
        raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
          || '{"provider":"email","providers":["email"]}'::jsonb,
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
          || jsonb_build_object(
            'username', v_username,
            'country_code', 'TR',
            'language', 'tr'
          ),
        updated_at = timezone('utc', now())
    where id = v_user_id;
  end if;

  insert into auth.identities (
    provider_id,
    user_id,
    identity_data,
    provider,
    id,
    created_at,
    updated_at
  )
  values (
    v_user_id::text,
    v_user_id,
    jsonb_build_object(
      'sub', v_user_id::text,
      'email', lower(v_email),
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    gen_random_uuid(),
    timezone('utc', now()),
    timezone('utc', now())
  )
  on conflict do nothing;

  insert into public.profiles (
    id,
    username,
    global_role,
    country_code,
    language
  )
  values (
    v_user_id,
    v_username,
    'owner',
    'TR',
    'tr'
  )
  on conflict (id) do update
  set username = excluded.username,
      global_role = 'owner',
      country_code = excluded.country_code,
      language = excluded.language,
      updated_at = timezone('utc', now());

  raise notice 'Owner hesabı hazır: %', v_email;
end;
$$;
