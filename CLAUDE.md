# Regras do projeto Minimali Loja

## Páginas (obrigatório)

Os `.html` da raiz são **gerados**. Nunca edite `index.html`, `produtos.html` etc. diretamente.

- `src/layout.html`: cabeçalho, menu, rodapé, sacola, modais e ícones, iguais em todas as páginas.
- `src/paginas/*.html`: o conteúdo de cada página, com um bloco de dados no início (`title`, `description`, `nav` e, nas páginas de categoria, `category`).
- `src/partes/*.html`: trechos reutilizados, inseridos com `<!-- parte: nome -->`.
- Depois de qualquer mudança em `src/`, `css/` ou `js/`, rode `node tools/montar-paginas.cjs`. O script também atualiza o `?v=` dos arquivos CSS/JS para o CDN não servir a cópia antiga.

URLs limpas (`/produtos`, `/canecas`...) vêm do `.htaccess`. Cada produto tem sua página em `produto?id=<id-do-produto>`. Para testar localmente: `node preview.cjs` e `http://localhost:4173`.

## Mídias de produtos (obrigatório)

Toda imagem ou vídeo enviado para o site passa por compressão antes de ser publicado. Nunca publique o arquivo original.

1. Coloque os originais em `assets/Produtos/<Categoria>/<Coleção>/#NN/`, numerados na ordem desejada: `01`, `02`, `03`... (pasta fora do Git).
2. Rode `python tools/otimizar-midia.py "<pasta>" <id-do-produto>` (requer `pip install pillow imageio-ffmpeg`).
3. O script gera em `assets/catalogo/<id-do-produto>/`, mantendo os números:
   - **Imagens:** `NN.webp`, no máximo 1200 px no lado maior, qualidade 78 (cerca de 80 a 100 KB cada).
   - **Vídeo:** loop mudo, nítido e sem exagero na compressão: `NN.webm` (VP9, CRF 31), `NN.mp4` (H.264, CRF 22, fallback) e `NN-poster.webp`, com no máximo 1280 px de altura, até 30 fps e sem áudio. Só é baixado no hover do card ou na página do produto.
4. Cadastre a lista `media` que o script imprime, na mesma ordem, no Supabase e em `js/catalog.js`. Marque `digital: true` quando o produto for só arquivo digital (o site mostra o selo "Arquivo digital").

Comportamento no site: as fotos são 3:4. O card mostra sempre a mídia 01. Ao passar o mouse, mostra alguns segundos do vídeo (se houver) ou a foto 02 e depois volta para a 01. A página do produto mostra todas as mídias na ordem da pasta.

## Publicação

Cada push na `main` publica o site na Hostinger. Durante uma rodada de ajustes, faça commits locais e só envie o push quando o usuário pedir.
