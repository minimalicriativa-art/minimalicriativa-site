-- Mídias do produto em uma lista ordenada (a ordem da pasta: 01 é a capa).
-- Imagens em .webp; vídeos em .mp4, com .webm e -poster.webp ao lado.
-- digital = produto entregue como arquivo digital (o site mostra um selo).
alter table public.products
  add column if not exists media text[] not null default '{}',
  add column if not exists digital boolean not null default false;

insert into public.products
  (id, name, category, label, price, placeholder_color, badge, featured, is_new, description, sort_order, media, digital)
values
  ('luva-natal-chocolate', 'Luva Natalina 🎄', 'papelaria', 'Um abraço quentinho de Natal', 14.90, '#f4b6b6', 'Natal 2026', true, true,
   'Uma luvinha de papel com rena, gorrinho e flocos de neve que abraça um chocolate. Um mimo de Natal para clientes, professores, amigos e família. Conte o nome ou a mensagem que deseja.', 5,
   array['assets/catalogo/luva-natal-chocolate/01.webp', 'assets/catalogo/luva-natal-chocolate/02.webp', 'assets/catalogo/luva-natal-chocolate/03.webp', 'assets/catalogo/luva-natal-chocolate/04.mp4'],
   false)
on conflict (id) do nothing;
