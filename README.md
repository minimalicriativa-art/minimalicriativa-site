# Minimali Criativa

Loja da Minimali Criativa (personalizados, papelaria e presentes), em React + Vite, conectada ao Supabase. Os pedidos são fechados pelo WhatsApp.

## Desenvolvimento

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/ (site pronto) e dist/sitemap.xml
```

As chaves do Supabase ficam em `.env` (`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`). A chave *publishable* é pública por natureza; quem protege os dados são as regras RLS do banco. **Nunca** coloque a chave `secret`/`service_role` no `.env`.

## Páginas

| Endereço | Página |
| --- | --- |
| `/` | Início |
| `/produtos` | Catálogo com filtros (`?categoria=`, `?busca=`, `?favoritos=1`) |
| `/produto/:slug` | Página de cada produto |
| `/categorias` | Todas as categorias |
| `/lembrancinhas`, `/canecas`… | Categorias marcadas para aparecer no menu |
| `/personalizados`, `/contato` | Como personalizar e canais de contato |
| `/entrar`, `/minha-conta` | Login, cadastro e conta do cliente |
| `/politica-de-privacidade`, `/termos-de-uso` | Páginas institucionais |
| `/painel-loja` | Painel da loja (só administradores) |

## Publicação (Hostinger)

A cada push no `main`, o GitHub Actions (`.github/workflows/publicar-site.yml`) gera o site e coloca a pasta `dist` no ramo `site-publicado`. A Hostinger fica ligada a esse ramo e publica sozinha. O `.htaccess` em `public/` faz as rotas do React abrirem direto pelo link.

## Banco de dados

Todo o esquema está em `supabase/migrations/`. Para aplicar uma migração: `node tools/rodar-sql.mjs supabase/migrations/<arquivo>.sql`.

## Fotos e vídeos dos produtos

Veja `CLAUDE.md`, seção "Mídias de produtos": toda mídia passa por `tools/otimizar-midia.py` antes de ir para o site.
