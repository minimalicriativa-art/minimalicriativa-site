// Catálogo da loja: produtos e categorias.
// Ao abrir, o site usa a cópia salva da última visita (ou este catálogo local) e, em seguida,
// a versão atual do Supabase (src/data.js chama setProducts / setCategories).

// Categorias padrão (iguais às do banco). in_menu = tem página própria no menu do site.
const localCategories = [
  { slug: 'lembrancinhas', name: 'Lembrancinhas', tagline: 'Para guardar na memória', color: '#ffe394', in_menu: true, sort_order: 10 },
  { slug: 'canecas', name: 'Canecas', tagline: 'Carinho em cada gole', color: '#aee7ff', in_menu: true, sort_order: 20 },
  { slug: 'papelaria', name: 'Papelaria', tagline: 'Ideias que ganham forma', color: '#f4b6b6', in_menu: false, sort_order: 30 },
  { slug: 'impressos', name: 'Impressos', tagline: 'Seu toque em cada detalhe', color: '#aeeec8', in_menu: false, sort_order: 40 },
  { slug: 'topos', name: 'Topos de bolo', tagline: 'Uma festa com a sua cara', color: '#ffb1d1', in_menu: false, sort_order: 50 },
].map(c => ({ description: '', image: '', active: true, ...c }))

// Mídias na ordem da pasta (posição 0 = capa). Vídeo: .mp4 com .webm e -poster.webp ao lado.
const localProducts = [
  {
    slug: 'luva-natalina',
    categorySlug: 'papelaria',
    name: 'Luva Natalina 🎄',
    label: 'Um abraço quentinho de Natal',
    description: 'Uma luvinha de papel com rena, gorrinho e flocos de neve que abraça um chocolate. Um mimo de Natal para clientes, professores, amigos e família. Conte o nome ou a mensagem que deseja.',
    price: 14.9,
    badge: 'Natal 2026',
    featured: true,
    isNew: true,
    digital: true,
    media: [
      { kind: 'imagem', path: '/catalogo/luva-natalina/01.webp' },
      { kind: 'imagem', path: '/catalogo/luva-natalina/02.webp' },
      { kind: 'imagem', path: '/catalogo/luva-natalina/03.webp' },
      { kind: 'video', path: '/catalogo/luva-natalina/04.mp4' },
    ],
  },
]

// Mídia pronta para a tela: src (arquivo principal), still (imagem parada) e webm (vídeo leve).
export const toMedia = ({ kind, path }) => {
  if (kind !== 'video') return { type: 'image', src: path, still: path }
  const base = path.replace(/\.mp4$/i, '')
  return { type: 'video', src: path, webm: `${base}.webm`, still: `${base}-poster.webp` }
}

const enrich = product => ({
  id: product.slug,          // chave usada na sacola e nos favoritos do aparelho
  uuid: product.uuid,        // id do banco (favoritos da conta)
  oldSlugs: [],
  available: true,
  label: '',
  badge: '',
  featured: false,
  isNew: false,
  digital: false,
  ...product,
  media: (product.media || []).map(toMedia),
})

export const formatPrice = value => `R$ ${Number(value).toFixed(2).replace('.', ',')}`

const bySort = (a, b) => (a.sort_order - b.sort_order) || a.name.localeCompare(b.name, 'pt-BR')

export const categories = [...localCategories]
export const products = localProducts.map(enrich)

export function setProducts(list) {
  products.splice(0, products.length, ...list.map(enrich))
}

export function setCategories(list) {
  categories.splice(0, categories.length, ...[...list].sort(bySort))
}

export const activeCategories = () => categories.filter(c => c.active).sort(bySort)
export const categoryBySlug = slug => categories.find(c => c.slug === slug)

// Categorias do menu têm página própria (/lembrancinhas); as outras abrem o catálogo filtrado.
export const categoryUrl = slug => categoryBySlug(slug)?.in_menu ? `/${slug}` : `/produtos?categoria=${slug}`
export const productUrl = product => `/produto/${product.slug}`

// Também encontra pelo endereço antigo (o site redireciona para o atual).
export const findProduct = slug => products.find(p => p.slug === slug || p.oldSlugs.includes(slug))

// Vitrine: queridinhos primeiro, depois novidades, depois o resto.
export const showcase = () => [
  ...products.filter(p => p.featured),
  ...products.filter(p => !p.featured && p.isNew),
  ...products.filter(p => !p.featured && !p.isNew),
]
