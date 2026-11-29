-- Fotos (WebP) e vídeo em loop (base sem extensão: .webm, .mp4 e .webp de pôster).
alter table public.products
  add column if not exists images text[] not null default '{}',
  add column if not exists video text;

insert into public.products
  (id, name, category, label, price, placeholder_color, badge, featured, is_new, description, sort_order, images, video)
values
  ('luva-natal-chocolate', 'Luva natalina para chocolate', 'papelaria', 'Um abraço quentinho de Natal', 14.90, '#f4b6b6', 'Natal 2026', true, true,
   'Uma luvinha de papel com rena, gorrinho e flocos de neve que abraça um chocolate. Um mimo de Natal para clientes, professores, amigos e família. Conte o nome ou a mensagem que deseja.', 5,
   array['assets/catalogo/luva-natal-chocolate/01.webp', 'assets/catalogo/luva-natal-chocolate/02.webp', 'assets/catalogo/luva-natal-chocolate/03.webp'],
   'assets/catalogo/luva-natal-chocolate/video')
on conflict (id) do nothing;
