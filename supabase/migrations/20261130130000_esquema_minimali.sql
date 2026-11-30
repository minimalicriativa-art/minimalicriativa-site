-- Esquema completo da loja Minimali (site em React + Vite).
-- Substitui o esquema da versão em HTML puro: a tabela products antiga é recriada no formato novo.
-- Base de segurança: a mesma do site da Maré (RLS em tudo, admin só por convite).

-- =====================================================================
-- LIMPEZA DO ESQUEMA ANTIGO
-- =====================================================================
drop table if exists public.products cascade;

-- =====================================================================
-- BÁSICO
-- =====================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role' and typnamespace = 'public'::regnamespace) then
    create type public.user_role as enum ('cliente', 'admin');
  end if;
  if not exists (select 1 from pg_type where typname = 'media_kind' and typnamespace = 'public'::regnamespace) then
    create type public.media_kind as enum ('imagem', 'video');
  end if;
end $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- =====================================================================
-- PERFIS (cliente ou admin)
-- =====================================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) between 1 and 120),
  phone       text check (phone ~ '^[1-9]{2}9[0-9]{8}$'),  -- celular: DDD + 9 dígitos
  role        public.user_role not null default 'cliente',
  avatar_url  text check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500)),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.profiles is 'Dados de cada conta. role=admin libera o painel da loja (só por convite).';

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Cadastro pelo site: perfil de cliente com nome e WhatsApp (só se for celular válido).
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

-- O convite do Supabase preenche invited_at depois do cadastro; só a chave secreta faz isso.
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
  for each row when (old.invited_at is null and new.invited_at is not null)
  execute function public.handle_user_invited();

alter table public.profiles enable row level security;
create policy "Perfil: ver o próprio (ou admin)" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "Perfil: editar o próprio" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- A pessoa só altera nome, WhatsApp e foto; o papel fica fora do alcance dela.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

-- =====================================================================
-- CONFIGURAÇÕES DA LOJA (linha única, editada no painel)
-- =====================================================================
create table public.store_settings (
  id                smallint primary key default 1 check (id = 1),
  whatsapp          text check (whatsapp is null or whatsapp ~ '^[0-9]{12,13}$'),
  instagram_url     text not null default 'https://www.instagram.com/minimalicriativa/',
  instagram_handle  text not null default '@minimalicriativa',
  announcement      text[] not null default array[]::text[],
  pickup_address    text,
  footer_text       text,
  updated_at        timestamptz not null default now()
);
comment on column public.store_settings.whatsapp is 'DDI + DDD + número, só dígitos. Ex.: 5585999998888';

create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

alter table public.store_settings enable row level security;
create policy "Configurações: leitura pública" on public.store_settings
  for select to anon, authenticated using (true);
create policy "Configurações: admin edita" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;

-- =====================================================================
-- CATEGORIAS
-- =====================================================================
create table public.categories (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null check (char_length(name) between 2 and 60),
  tagline          text,                          -- frase curta do card ("Carinho em cada gole")
  description      text,                          -- texto do topo da página da categoria
  image            text,                          -- foto do card (3:4)
  color            text check (color is null or color ~ '^#[0-9A-Fa-f]{6}$'),  -- cor do card sem foto
  in_menu          boolean not null default false, -- tem página própria no menu
  active           boolean not null default true,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;
create policy "Categorias: leitura pública das ativas" on public.categories
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "Categorias: admin cria" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "Categorias: admin edita" on public.categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Categorias: admin exclui" on public.categories
  for delete to authenticated using ((select public.is_admin()));
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

-- =====================================================================
-- PRODUTOS
-- =====================================================================
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  old_slugs    text[] not null default '{}',     -- endereços antigos: ainda abrem e redirecionam
  category_id  uuid references public.categories (id) on delete set null,
  name         text not null check (char_length(name) between 2 and 120),
  label        text not null default '',          -- frase de apoio acima do nome no card
  description  text not null default '',
  price        numeric(10,2) not null check (price > 0),
  badge        text not null default '',          -- selo no card ("Natal 2026", "Novo"…)
  featured     boolean not null default false,    -- Queridinho
  is_new       boolean not null default false,    -- Novidade
  digital      boolean not null default false,    -- arquivo digital (sem envio físico)
  available    boolean not null default true,     -- false = indisponível no momento
  active       boolean not null default true,     -- false = oculto do site
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index products_listing_idx on public.products (active, sort_order);
create index products_category_idx on public.products (category_id);

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;
create policy "Produtos: leitura pública dos ativos" on public.products
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "Produtos: admin cria" on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy "Produtos: admin edita" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Produtos: admin exclui" on public.products
  for delete to authenticated using ((select public.is_admin()));
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- =====================================================================
-- MÍDIAS DOS PRODUTOS (ordem da pasta: posição 0 = capa)
-- imagem: path = .webp · vídeo: path = .mp4, com .webm e -poster.webp ao lado
-- =====================================================================
create table public.product_media (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  kind        public.media_kind not null default 'imagem',
  path        text not null check (char_length(path) <= 500),
  position    smallint not null default 0,
  created_at  timestamptz not null default now(),
  unique (product_id, position)
);

alter table public.product_media enable row level security;
create policy "Mídias: leitura pública dos produtos ativos" on public.product_media
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.active or (select public.is_admin()))));
create policy "Mídias: admin cria" on public.product_media
  for insert to authenticated with check ((select public.is_admin()));
create policy "Mídias: admin edita" on public.product_media
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Mídias: admin exclui" on public.product_media
  for delete to authenticated using ((select public.is_admin()));
grant select on public.product_media to anon, authenticated;
grant insert, update, delete on public.product_media to authenticated;

-- =====================================================================
-- FAVORITOS (conta logada)
-- =====================================================================
create table public.favorites (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index favorites_product_idx on public.favorites (product_id);

alter table public.favorites enable row level security;
create policy "Favoritos: ver os próprios" on public.favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Favoritos: adicionar os próprios" on public.favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Favoritos: remover os próprios" on public.favorites
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.favorites to authenticated;

-- =====================================================================
-- TEXTOS DO SITE (editados no painel; o código tem o texto padrão)
-- =====================================================================
create table public.site_content (
  key         text primary key check (key ~ '^[a-z0-9_-]{2,40}$'),
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create trigger site_content_updated_at before update on public.site_content
  for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;
create policy "Textos: leitura pública" on public.site_content
  for select to anon, authenticated using (true);
create policy "Textos: admin cria" on public.site_content
  for insert to authenticated with check ((select public.is_admin()));
create policy "Textos: admin edita" on public.site_content
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;

-- =====================================================================
-- NEWSLETTER
-- =====================================================================
create table public.newsletter_subscribers (
  id               uuid primary key default gen_random_uuid(),
  email            text not null check (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' and char_length(email) <= 254),
  source           text not null default 'site',
  created_at       timestamptz not null default now(),
  unsubscribed_at  timestamptz
);
create unique index newsletter_email_unique on public.newsletter_subscribers (lower(email));

alter table public.newsletter_subscribers enable row level security;
create policy "Newsletter: só admin lê" on public.newsletter_subscribers
  for select to authenticated using ((select public.is_admin()));
create policy "Newsletter: só admin exclui" on public.newsletter_subscribers
  for delete to authenticated using ((select public.is_admin()));
revoke all on public.newsletter_subscribers from anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;

-- Cadastro pelo site: não revela se o e-mail já existia e reativa quem tinha saído.
create or replace function public.subscribe_newsletter(p_email text, p_source text default 'site')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
begin
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or char_length(v_email) > 254 then
    raise exception 'E-mail inválido' using errcode = '22023';
  end if;
  insert into public.newsletter_subscribers (email, source)
  values (v_email, left(coalesce(p_source, 'site'), 40))
  on conflict (lower(email)) do update set unsubscribed_at = null;
end $$;
revoke all on function public.subscribe_newsletter(text, text) from public;
grant execute on function public.subscribe_newsletter(text, text) to anon, authenticated;

-- =====================================================================
-- STORAGE
-- produtos → fotos e vídeos do catálogo (leitura pública, só admin envia)
-- avatares → foto de perfil (um arquivo leve por pessoa: <id>/avatar.webp ou .jpg)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('produtos', 'produtos', true, 10485760, array['image/webp', 'video/mp4', 'video/webm']),
  ('avatares', 'avatares', true, 262144,   array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Storage produtos: admin envia" on storage.objects
  for insert to authenticated with check (bucket_id = 'produtos' and (select public.is_admin()));
create policy "Storage produtos: admin atualiza" on storage.objects
  for update to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));
create policy "Storage produtos: admin exclui" on storage.objects
  for delete to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));

create policy "Storage avatares: ler a própria pasta" on storage.objects for select to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Storage avatares: enviar a própria foto" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and name in ((select auth.uid())::text || '/avatar.webp', (select auth.uid())::text || '/avatar.jpg'));
create policy "Storage avatares: trocar a própria foto" on storage.objects for update to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatares' and name in ((select auth.uid())::text || '/avatar.webp', (select auth.uid())::text || '/avatar.jpg'));
create policy "Storage avatares: apagar a própria foto" on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- =====================================================================
-- DADOS INICIAIS
-- =====================================================================
insert into public.store_settings (id, whatsapp, announcement, pickup_address, footer_text) values (
  1,
  '5585996853848',
  array['Enviamos para Fortaleza – CE e região', 'Produtos personalizados com carinho', 'Atendimento pelo WhatsApp', 'Detalhes feitos para tornar momentos especiais'],
  'Rua Angela Diniz, Conj. Palmeiras, Jangurussu — Fortaleza – CE, 60870-230',
  'Personalizados feitos com afeto para transformar pequenos detalhes em memórias que ficam.'
);

insert into public.categories (slug, name, tagline, color, in_menu, sort_order) values
  ('lembrancinhas', 'Lembrancinhas', 'Para guardar na memória',   '#ffe394', true,  10),
  ('canecas',       'Canecas',       'Carinho em cada gole',      '#aee7ff', true,  20),
  ('papelaria',     'Papelaria',     'Ideias que ganham forma',   '#f4b6b6', false, 30),
  ('impressos',     'Impressos',     'Seu toque em cada detalhe', '#aeeec8', false, 40),
  ('topos',         'Topos de bolo', 'Uma festa com a sua cara',  '#ffb1d1', false, 50);

with luva as (
  insert into public.products (slug, category_id, name, label, description, price, badge, featured, is_new, digital, sort_order)
  select 'luva-natalina', c.id, 'Luva Natalina 🎄', 'Um abraço quentinho de Natal',
         'Uma luvinha de papel com rena, gorrinho e flocos de neve que abraça um chocolate. Um mimo de Natal para clientes, professores, amigos e família. Conte o nome ou a mensagem que deseja.',
         14.90, 'Natal 2026', true, true, true, 10
  from public.categories c where c.slug = 'papelaria'
  returning id
)
insert into public.product_media (product_id, kind, path, position)
select luva.id, m.kind::public.media_kind, m.path, m.position from luva, (values
  ('imagem', '/catalogo/luva-natalina/01.webp', 0),
  ('imagem', '/catalogo/luva-natalina/02.webp', 1),
  ('imagem', '/catalogo/luva-natalina/03.webp', 2),
  ('video',  '/catalogo/luva-natalina/04.mp4',  3)
) as m(kind, path, position);
