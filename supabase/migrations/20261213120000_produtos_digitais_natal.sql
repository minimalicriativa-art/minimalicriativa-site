-- Cadastro de 5 produtos digitais (Calendário 2027 e Natal). Pode rodar mais de uma vez: não duplica.
with novos (slug, categoria, name, label, description, price, badge, sort_order) as (values
  ('calendario-2027', 'papelaria', 'Calendário 2027', 'Um novo ano para viver grandes histórias',
   'Arte digital de calendário em formato de arco, com laço e detalhes dourados e a frase "Um novo ano para viver grandes histórias". Vem em 6 cores: dourado, preto, off-white, azul, verde e rosa. Imprima, recorte e cole o bloquinho de calendário para presentear clientes e amigos. Arquivo digital; o bloquinho e a impressão não estão inclusos.',
   15.90, '', 20),
  ('caixinha-rena-natal', 'lembrancinhas', 'Caixinha Rena Natal', 'Uma reninha cheia de doçura',
   'Gabarito de caixinha em formato de rena, com carinha sorridente, bochechas rosadas e galhadas que se encontram no topo. É só imprimir, recortar, dobrar e encaixar. Fica linda recheada de balas e bombons. Arquivo digital em PDF e PNG; papel, impressão e doces não estão inclusos.',
   6.90, 'Natal 2026', 30),
  ('caneca-rena-encantada', 'canecas', 'Caneca Rena Encantada', 'O Natal no seu cafezinho',
   'Arte para caneca com uma rena formada por laço e galhadas, nariz vermelho em pompom, estrelinhas e "Feliz Natal". O visual imita bordado e deixa o presente com cara de feito à mão. Arquivo digital em PNG para personalizar canecas; a caneca não está inclusa.',
   6.90, 'Natal 2026', 40),
  ('caneca-so-tu-es-santo', 'canecas', 'Caneca Só Tu És Santo', 'Fé com muita cor',
   'Arte para caneca com "Só Tu És Santo" em letras grandes e coloridas, fundo de galáxia e os balões "Deixa queimar" e "Reino". Uma ideia de presente para jovens, líderes e amigos da igreja. Arquivo digital em PNG; a caneca não está inclusa.',
   6.90, '', 50),
  ('esfera-de-natal', 'lembrancinhas', 'Esfera de Natal', 'Um mimo de Natal para adoçar',
   'Arte de cartela natalina com laço dourado para montar com esfera transparente e bombom. Traz "Feliz Natal" e a mensagem "Que o Natal ilumine sua vida com amor, paz e gratidão", em vermelho e em branco. Arquivo digital; a esfera, o bombom e a impressão não estão inclusos.',
   15.90, 'Natal 2026', 60)
),
criados as (
  insert into public.products (slug, category_id, name, label, description, price, badge, is_new, digital, sort_order)
  select n.slug, c.id, n.name, n.label, n.description, n.price, n.badge, true, true, n.sort_order
  from novos n join public.categories c on c.slug = n.categoria
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.product_media (product_id, kind, path, position)
select p.id, m.kind::public.media_kind, '/catalogo/' || p.slug || '/' || m.arquivo, m.position
from criados p join (values
  ('calendario-2027', 'imagem', '01.webp', 0),
  ('calendario-2027', 'imagem', '02.webp', 1),
  ('caixinha-rena-natal', 'imagem', '01.webp', 0),
  ('caixinha-rena-natal', 'imagem', '02.webp', 1),
  ('caixinha-rena-natal', 'imagem', '03.webp', 2),
  ('caneca-rena-encantada', 'imagem', '01.webp', 0),
  ('caneca-rena-encantada', 'imagem', '02.webp', 1),
  ('caneca-so-tu-es-santo', 'imagem', '01.webp', 0),
  ('caneca-so-tu-es-santo', 'imagem', '02.webp', 1),
  ('esfera-de-natal', 'imagem', '01.webp', 0),
  ('esfera-de-natal', 'video',  '02.mp4', 1),
  ('esfera-de-natal', 'imagem', '03.webp', 2),
  ('esfera-de-natal', 'imagem', '04.webp', 3),
  ('esfera-de-natal', 'imagem', '05.webp', 4)
) as m(slug, kind, arquivo, position) on m.slug = p.slug;

-- conferência
select p.name, p.price, count(m.id) as midias
from public.products p left join public.product_media m on m.product_id = p.id
group by p.id order by p.sort_order;
