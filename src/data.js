import { hasSupabase, restGet } from './supabaseLazy.js'
import { setCategories, setProducts } from './products.js'
import { store } from './store.js'
import { setContent } from './content.js'

// Catálogo, categorias, textos e configurações vindos do Supabase.
// 1) Ao abrir, o site usa na hora a cópia salva da última visita (ou o catálogo local).
// 2) Em seguida busca a versão atual no banco, atualiza a tela e guarda a nova cópia.
// Se o Supabase estiver fora do ar, nada quebra: segue com o que já tinha.

const CACHE_KEY = 'minimali-catalogo-v1'

const PRODUCT_FIELDS = `id, slug, old_slugs, name, label, description, price, badge, featured, is_new, digital,
  available, sort_order, category_id, product_media ( kind, path, position )`

const CATEGORY_FIELDS = 'id, slug, name, tagline, description, image, color, in_menu, active, sort_order'

const SETTINGS_FIELDS = 'whatsapp, instagram_url, instagram_handle, announcement, pickup_address, footer_text'

// Linha do banco → mesmo formato do catálogo local.
const fromRow = (row, slugById) => ({
  uuid: row.id,
  slug: row.slug,
  oldSlugs: row.old_slugs || [],
  categorySlug: slugById[row.category_id] || '',
  name: row.name,
  label: row.label,
  description: row.description,
  price: Number(row.price),
  badge: row.badge,
  featured: row.featured,
  isNew: row.is_new,
  digital: row.digital,
  available: row.available,
  media: [...(row.product_media || [])].sort((a, b) => a.position - b.position),
})

const applySettings = settings => {
  if (!settings) return
  store.whatsapp = settings.whatsapp || store.whatsapp
  store.instagram = settings.instagram_url || store.instagram
  store.instagramHandle = settings.instagram_handle || store.instagramHandle
  if (settings.announcement?.length) store.announcement = settings.announcement
  store.pickupAddress = settings.pickup_address || store.pickupAddress
  if (settings.footer_text) store.footerText = settings.footer_text
}

const apply = ({ rows, categories, settings, content }) => {
  applySettings(settings)
  if (categories?.length) setCategories(categories)
  setContent(content)
  const slugById = Object.fromEntries((categories || []).map(c => [c.id, c.slug]))
  setProducts(rows.map(row => fromRow(row, slugById)))
}

// Usa a cópia da última visita já no carregamento do módulo (antes da primeira tela).
try {
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY))
  if (cached?.rows?.length) apply(cached)
} catch { /* sem cache: segue com o catálogo local */ }

export async function refreshCatalog() {
  if (!hasSupabase) return false
  const q = fields => encodeURIComponent(fields.replace(/\s+/g, ''))
  let rows, categories, settings, content
  try {
    ;[rows, categories, settings, content] = await Promise.all([
      restGet(`products?select=${q(PRODUCT_FIELDS)}&active=eq.true&order=sort_order,name`),
      restGet(`categories?select=${q(CATEGORY_FIELDS)}&active=eq.true&order=sort_order`).catch(() => []),
      restGet(`store_settings?select=${q(SETTINGS_FIELDS)}&limit=1`).then(r => r[0] || null).catch(() => null),
      restGet('site_content?select=key,value').catch(() => []),
    ])
  } catch (error) {
    console.warn('Não foi possível carregar o catálogo do Supabase.', error)
    return false
  }
  if (!rows?.length) return false
  const payload = {
    rows,
    categories: categories || [],
    settings,
    content: Object.fromEntries((content || []).map(r => [r.key, r.value])),
  }
  apply(payload)
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(payload)) } catch { /* navegação privada */ }
  return true
}
