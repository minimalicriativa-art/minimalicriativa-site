# Regras do projeto Minimali Loja

## Mídias de produtos (obrigatório)

Toda imagem ou vídeo enviado para o site passa por compressão antes de ser publicado. Nunca publique o arquivo original.

1. Coloque os originais em `assets/Produtos/<Categoria>/<Coleção>/#NN/` (pasta fora do Git).
2. Rode `python tools/otimizar-midia.py "<pasta>" <id-do-produto>` (requer `pip install pillow imageio-ffmpeg`).
3. O script gera em `assets/catalogo/<id-do-produto>/`:
   - **Imagens:** WebP, no máximo 1200 px no lado maior, qualidade 78 (cerca de 80 a 100 KB cada).
   - **Vídeo:** loop mudo no estilo GIF, mas com mais qualidade e muito mais leve: `video.webm` (VP9) e `video.mp4` (H.264, fallback), no máximo 720 px de altura, 24 fps, sem áudio, e `video.webp` como pôster, que aparece na hora enquanto o vídeo carrega.
4. Cadastre os caminhos no produto: `images` (lista de `.webp`) e `video` (caminho base sem extensão), no Supabase e em `js/catalog.js`.

O site exibe o vídeo com `muted loop playsinline` e só o reproduz enquanto ele está visível na tela.

## Publicação

Cada push na `main` publica o site na Hostinger. Durante uma rodada de ajustes, faça commits locais e só envie o push quando o usuário pedir.
Ao mudar CSS/JS, atualize o `?v=` em `index.html` para o CDN não servir a cópia antiga.
