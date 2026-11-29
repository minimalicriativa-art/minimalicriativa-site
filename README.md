# Minimali Criativa

Loja demonstrativa em **HTML5, CSS3 e JavaScript puro**, sem frameworks, instalação de dependências ou etapa de build.

## Visualizar

Use `node preview.cjs` e acesse `http://localhost:4173` (com URLs limpas, como na Hostinger). O Apache do XAMPP também serve a pasta, desde que o `.htaccess` esteja habilitado.

## Páginas

Início, Produtos, Categorias, Personalizados, Lembrancinhas, Canecas, Impressos e Contato são páginas próprias, e cada produto tem a sua (`produto?id=...`). Os `.html` da raiz são gerados por `node tools/montar-paginas.cjs` a partir de `src/layout.html` (partes comuns), `src/paginas/` (conteúdo de cada página) e `src/partes/` (trechos reutilizados). Detalhes em `CLAUDE.md`.

## Publicar na Hostinger

O site é publicado pelo Git: o domínio `minimalicriativa.com.br` está vinculado ao repositório `minimalicriativa-art/minimalicriativa-site` (branch `main`). Cada push na `main` dispara o webhook da Hostinger, que atualiza a `public_html`. Não envie arquivos manualmente pelo Gerenciador de Arquivos, porque o próximo deploy pode sobrescrevê-los.

O `.htaccess` impede o acesso público a este README, ao servidor de prévia e às migrações do Supabase.

## O que já funciona

- Layout responsivo, navegação por categorias e menu móvel.
- Busca sem distinção de acentos, abas de queridinhos e novidades e ordenação por nome e preço.
- Detalhes dos produtos, notas de personalização e seleção de quantidade.
- Favoritos e sacola persistidos no `localStorage`, incluindo remoção e atualização de quantidades.
- Revisão da seleção e tratamento de catálogo e sacola vazios.
- Modais com navegação por teclado, fechamento com Escape e foco controlado pelo elemento `dialog` nativo.

## Revisão de UI/UX

A interface recebeu uma revisão completa de hierarquia, contraste, legibilidade, espaçamento e uso no celular. Textos essenciais usam tamanhos mais confortáveis; botões e controles têm áreas de toque maiores; o catálogo exibe contagem de resultados, categorias, ordenação e mensagens específicas para buscas e favoritos vazios. O fluxo entre produto, sacola e revisão preserva o contexto e devolve o foco ao controle de origem para facilitar a navegação por teclado.

## Conteúdo provisório

O catálogo de `js/catalog.js` contém exemplos e valores demonstrativos baseados na referência. Todas as áreas de fotografia usam blocos de cor pastel com o texto `PLACEHOLDER`, incluindo banners, produtos, detalhes e sacola. A cor de cada produto é configurada em `placeholderColor` no catálogo; as cores dos banners ficam no HTML. Alguns exemplos adicionais de canecas e papelaria têm valores apenas ilustrativos. A marca foi representada em texto e formas SVG.

Não existe checkout real, cobrança, cadastro, autenticação ou envio de pedido. Nenhum telefone, prazo de entrega ou política comercial foi inventado. A revisão da sacola informa explicitamente que os pedidos ainda não estão disponíveis.

## Integração com Supabase

O catálogo é carregado da tabela `public.products` do Supabase por `js/supabase.js`, usando somente a chave publicável. A tabela tem RLS habilitado: visitantes podem ler apenas produtos ativos e não podem cadastrar, editar ou excluir registros.

`js/catalog.js` permanece como contingência para manter a vitrine disponível se a API estiver temporariamente indisponível. A migração versionada está em `supabase/migrations/`.

A precificação final, estoque, envio e criação de pedidos ainda precisarão de validação no backend; valores enviados pelo navegador nunca devem autorizar cobranças. A chave `service_role` não deve ser incluída no frontend.

Antes do lançamento comercial, confirmar catálogo, fotos, preços, dados de contato, modalidades de personalização, frete, prazos, políticas e fluxo de pagamento.
