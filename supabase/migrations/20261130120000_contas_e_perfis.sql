-- Contas do site: perfil de cada pessoa, papel (cliente ou admin) e foto de perfil.
-- Admin só por convite (Supabase → Authentication → Users → Invite user): o cadastro
-- pelo site sempre cria 'cliente'. Base: o mesmo modelo usado no site da Maré.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role' and typnamespace = 'public'::regnamespace) then
    create type public.user_role as enum ('cliente', 'admin');
  end if;
end $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) between 1 and 120),
  -- Celular brasileiro, só dígitos: DDD + 9 dígitos.
  phone       text check (phone ~ '^[1-9]{2}9[0-9]{8}$'),
  role        public.user_role not null default 'cliente',
  avatar_url  text check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500)),
  -- Ids dos produtos favoritos, guardados na conta para valer em qualquer aparelho.
  favorites   text[] not null default '{}' check (cardinality(favorites) <= 200),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.profiles is 'Dados de cada conta do site. role=admin libera as áreas da loja (só por convite).';

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Quem está logado é admin? (usado nas policies das áreas da loja)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Cadastro pelo site: cria o perfil com nome e WhatsApp (só se for celular válido).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '\D', '', 'g');
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120),
    case when v_phone ~ '^[1-9]{2}9[0-9]{8}$' then v_phone end,
    case when new.invited_at is not null then 'admin'::public.user_role else 'cliente'::public.user_role end
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- O convite preenche invited_at depois do INSERT; só a chave secreta do projeto faz isso.
create or replace function public.handle_user_invited()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set role = 'admin'::public.user_role where id = new.id;
  return new;
end $$;
revoke all on function public.handle_user_invited() from public, anon, authenticated;

drop trigger if exists on_auth_user_invited on auth.users;
create trigger on_auth_user_invited
  after update of invited_at on auth.users
  for each row
  when (old.invited_at is null and new.invited_at is not null)
  execute function public.handle_user_invited();

alter table public.profiles enable row level security;

drop policy if exists "Perfil: ver o próprio (ou admin)" on public.profiles;
create policy "Perfil: ver o próprio (ou admin)" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Perfil: editar o próprio" on public.profiles;
create policy "Perfil: editar o próprio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- A pessoa só altera nome, WhatsApp, foto e favoritos; o papel fica fora do alcance dela.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, avatar_url, favorites) on public.profiles to authenticated;

-- Foto de perfil: bucket público, um arquivo leve por pessoa (<id>/avatar.webp ou .jpg, até 256 KB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 262144, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatares: ler a própria pasta" on storage.objects;
create policy "Avatares: ler a própria pasta" on storage.objects for select to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Avatares: enviar a própria foto" on storage.objects;
create policy "Avatares: enviar a própria foto" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and name in ((select auth.uid())::text || '/avatar.webp', (select auth.uid())::text || '/avatar.jpg'));
drop policy if exists "Avatares: trocar a própria foto" on storage.objects;
create policy "Avatares: trocar a própria foto" on storage.objects for update to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatares' and name in ((select auth.uid())::text || '/avatar.webp', (select auth.uid())::text || '/avatar.jpg'));
drop policy if exists "Avatares: apagar a própria foto" on storage.objects;
create policy "Avatares: apagar a própria foto" on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
