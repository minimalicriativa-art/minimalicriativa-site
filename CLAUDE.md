# Regras do projeto Minimali Loja

## Stack

React 19 + Vite 8 + react-router 7, com Supabase (banco, login e storage). Base estrutural: o site da Maré (`c:/xampp/htdocs/Diversos/MARÉ`), sempre com o visual da Minimali.

- `npm run dev`: site local em `http://localhost:5173` (atualiza sozinho).
- `npm run build`: gera `dist/` e o `sitemap.xml`. Precisa passar antes de qualquer push.
- `src/products.js`: catálogo local de reserva (o site lê o Supabase em `src/data.js`).
- `src/styles.css`: estilos do site; `src/pages/*.css` só carregam com a própria página.
- Tokens visuais: cores em `--brand`, `--ink`, `--soft`…; raio de borda só `--radius` (botões, campos, cards, banners) e `--radius-sm` (miniaturas). A sacola lateral não tem cantos arredondados.

## Sem restos de código (obrigatório)

Ao trocar ou remover um recurso, apague tudo o que era dele: componentes, CSS, colunas do banco, textos e documentação. Nada da Maré que a Minimali não usa (tamanhos, cores, sabores, parcelamento, promoções, avaliações) entra no projeto.

## Banco de dados (Supabase "Minimali Site", ref `hzexkztjbistmudgoqnr`)

- Migrações em `supabase/migrations/`. Rode com `node tools/rodar-sql.mjs <arquivo.sql>` (usa o token pessoal da variável `SUPABASE_ACCESS_TOKEN` do Windows; a integração do Supabase recusa qualquer SQL com `drop`).
- Tabelas: `products` + `product_media` (ordem = posição), `categories` (`in_menu` = tem página no menu), `profiles` (cliente/admin), `favorites`, `site_content`, `store_settings`, `newsletter_subscribers`.
- Admin só por convite do Supabase; o cadastro pelo site sempre cria cliente.

## Mídias de produtos (obrigatório)

Toda imagem ou vídeo passa por compressão antes de ir para o site. Nunca publique o arquivo original.

1. Originais em `assets/Produtos/<Categoria>/<Coleção>/#NN/`, numerados na ordem desejada: `01`, `02`, `03`... (`assets/` fica fora do Git).
2. Rode `python tools/otimizar-midia.py "<pasta>" <slug-do-produto>` (requer `pip install pillow imageio-ffmpeg`).
3. Saída em `public/catalogo/<slug>/`, mantendo os números:
   - **Imagens:** `NN.webp`, até 1200 px no lado maior, qualidade 78.
   - **Vídeo:** loop mudo e nítido: `NN.webm` (VP9, CRF 31), `NN.mp4` (H.264, CRF 22) e `NN-poster.webp`, até 1280 px de altura, até 30 fps.
4. Cadastre as mídias na tabela `product_media` na mesma ordem (posição 0 = capa). Marque `digital = true` quando o produto for só arquivo digital.

No site: fotos 3:4; o card mostra a mídia 01 e, ao passar o mouse, alguns segundos do vídeo (ou a foto 02); a página do produto mostra tudo na ordem, com galeria arrastável. Miniatura de vídeo tem o selo de play rosa "VÍDEO".

## Arquivos grátis

`/gratis/<slug>` entrega um arquivo sem login (link divulgado no Instagram). Cadastro em `src/freeFiles.js`, arquivos em `public/downloads/`. O repositório é público: só entra ali o que a loja decidiu dar de graça.

## Publicação

Push no `main` → GitHub Actions gera o site → ramo `site-publicado` → Hostinger. Durante uma rodada de ajustes, faça commits locais e só envie o push quando o usuário pedir.
