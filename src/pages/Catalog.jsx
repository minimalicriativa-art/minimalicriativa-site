import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search, SlidersHorizontal } from 'lucide-react'
import { usePageTitle, useShop } from '../shop.jsx'
import { Breadcrumb, ProductCard, WhatsApp } from '../ui.jsx'
import { activeCategories, categoryBySlug, formatPrice, products, showcase } from '../products.js'
import { helloMessage, whatsappLink } from '../store.js'
import { Benefits } from './sections.jsx'

const normalize = text => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const SORTS = { padrao: 'Seleção Minimali', 'menor-preco': 'Menor preço', 'maior-preco': 'Maior preço', nome: 'Nome: A–Z' }
const SELECTIONS = { todos: 'Todos', queridinhos: 'Queridinhos', novidades: 'Novidades', favoritos: 'Meus favoritos' }

// Teto do filtro de preço: o maior preço do catálogo, arredondado para cima de 5 em 5.
const priceCeiling = () => Math.max(10, Math.ceil(Math.max(0, ...products.map(p => p.price)) / 5) * 5)

// Lista de produtos com filtros. Todos os filtros ficam no endereço (?categoria=, ?busca=…),
// trocados com "replace" para a página não pular para o topo.
// fixedCategory: página de uma categoria (sem os atalhos de categoria).
export function CatalogView({ fixedCategory }) {
  const { liked } = useShop()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const ceiling = priceCeiling()

  const category = fixedCategory || (categoryBySlug(params.get('categoria')) ? params.get('categoria') : '')
  const query = (params.get('busca') || '').slice(0, 100)
  const selection = params.get('favoritos') === '1' ? 'favoritos' : (SELECTIONS[params.get('selecao')] ? params.get('selecao') : 'todos')
  const formats = params.get('formato') === 'digital' ? ['digital'] : params.get('formato') === 'fisico' ? ['fisico'] : ['fisico', 'digital']
  const maxPrice = Math.min(ceiling, Number(params.get('ate')) || ceiling)
  const sort = SORTS[params.get('ordem')] ? params.get('ordem') : 'padrao'

  const update = changes => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key))
    if ('selecao' in changes) next.delete('favoritos')
    setParams(next, { replace: true })
  }
  const setFormat = (format, on) => {
    const list = on ? [...new Set([...formats, format])] : formats.filter(f => f !== format)
    update({ formato: list.length === 1 ? list[0] : '' })
  }
  const clear = () => setParams(fixedCategory ? {} : category ? { categoria: category } : {}, { replace: true })

  // Filtros que não dependem da categoria (a contagem dos atalhos usa estes).
  const base = useMemo(() => products.filter(p =>
    (selection !== 'novidades' || p.isNew) &&
    (selection !== 'queridinhos' || p.featured) &&
    (selection !== 'favoritos' || liked.includes(p.id)) &&
    formats.includes(p.digital ? 'digital' : 'fisico') &&
    p.price <= maxPrice &&
    (!query || normalize(`${p.name} ${p.label} ${p.description} ${categoryBySlug(p.categorySlug)?.name}`).includes(normalize(query)))
  ), [selection, liked, formats.join(), maxPrice, query, products.length])

  const visible = useMemo(() => {
    const list = (sort === 'padrao' ? showcase() : [...products]).filter(p => base.includes(p) && (!category || p.categorySlug === category))
    if (sort === 'menor-preco') list.sort((a, b) => a.price - b.price)
    if (sort === 'maior-preco') list.sort((a, b) => b.price - a.price)
    if (sort === 'nome') list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return list
  }, [base, category, sort])

  const scoped = products.filter(p => !category || p.categorySlug === category)
  const parts = [
    selection !== 'todos' && SELECTIONS[selection],
    formats.length === 1 && (formats[0] === 'digital' ? 'Arquivo digital' : 'Produto físico'),
    maxPrice < ceiling && `Até ${formatPrice(maxPrice)}`,
    query && `Busca: “${query}”`,
  ].filter(Boolean)
  const favoritesEmpty = selection === 'favoritos' && liked.length === 0
  const title = selection === 'favoritos' ? 'Seus favoritos' : category ? categoryBySlug(category)?.name : 'Todos os produtos'

  return (
    <section className="catalog container" id="produtos" aria-labelledby="catalog-title">
      {!fixedCategory && (
        <nav className="category-chips" aria-label="Categorias">
          {[{ slug: '', name: 'Todos' }, ...activeCategories()].map(c => (
            <button key={c.slug || 'todos'} type="button" aria-pressed={category === c.slug} onClick={() => update({ categoria: c.slug })}>
              {c.name} <span>{c.slug ? base.filter(p => p.categorySlug === c.slug).length : base.length}</span>
            </button>
          ))}
        </nav>
      )}
      <div className="catalog-body">
        <aside className={`catalog-filters ${filtersOpen ? 'is-open' : ''}`} id="catalog-filters" aria-label="Filtros">
          <p className="filters-title">Filtros</p>
          <details className="filter-group" open>
            <summary>Seleção</summary>
            {Object.entries(SELECTIONS).map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="selecao" checked={selection === value} onChange={() => update({ selecao: value === 'todos' ? '' : value })} />
                {label} {value === 'favoritos' && liked.length > 0 && <span>({liked.length})</span>}
              </label>
            ))}
          </details>
          <details className="filter-group" open>
            <summary>Formato</summary>
            <label><input type="checkbox" checked={formats.includes('fisico')} onChange={e => setFormat('fisico', e.target.checked)} /> Produto físico <small>{scoped.filter(p => !p.digital).length}</small></label>
            <label><input type="checkbox" checked={formats.includes('digital')} onChange={e => setFormat('digital', e.target.checked)} /> Arquivo digital <small>{scoped.filter(p => p.digital).length}</small></label>
          </details>
          <details className="filter-group" open>
            <summary>Preço</summary>
            <input type="range" min="0" max={ceiling} step="1" value={maxPrice} aria-label="Preço máximo"
              onChange={e => update({ ate: Number(e.target.value) >= ceiling ? '' : e.target.value })} />
            <p className="price-range-label"><span>R$ 0</span><strong>até {formatPrice(maxPrice).replace(',00', '')}</strong></p>
          </details>
          <div className="filter-help">
            <p>Ficou com dúvida sobre personalização ou prazo?</p>
            <a href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer"><WhatsApp /> Chama a gente no WhatsApp</a>
          </div>
        </aside>
        <div className="catalog-main">
          <div className="catalog-head">
            <div>
              <h2 id="catalog-title">{title}</h2>
              <p className="results-count" role="status" aria-live="polite">{visible.length} {visible.length === 1 ? 'produto encontrado' : 'produtos encontrados'}</p>
            </div>
            <div className="catalog-head-actions">
              <button className="filters-toggle" type="button" aria-controls="catalog-filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(open => !open)}>
                <SlidersHorizontal aria-hidden="true" /> Filtros
              </button>
              <label className="sort-control"><span>Ordenar</span>
                <select value={sort} onChange={e => update({ ordem: e.target.value === 'padrao' ? '' : e.target.value })}>
                  {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
          </div>
          {parts.length > 0 && (
            <div className="filter-status">
              <p>{parts.join(' · ')} — {visible.length} {visible.length === 1 ? 'produto' : 'produtos'}</p>
              <button className="text-link" onClick={clear}>Limpar filtros <span aria-hidden="true">×</span></button>
            </div>
          )}
          {visible.length > 0 ? (
            <div className="product-grid catalog-grid">
              {visible.map((product, i) => <ProductCard key={product.id} product={product} index={i} />)}
            </div>
          ) : (
            <div className="empty-state">
              <Search aria-hidden="true" />
              <h3>{favoritesEmpty ? 'Seus favoritos estão esperando por você.' : 'Nenhum mimo encontrado.'}</h3>
              <p>{favoritesEmpty
                ? 'Toque no coração de um produto para guardar suas ideias preferidas.'
                : fixedCategory && !parts.length ? 'Em breve teremos novidades nesta categoria. Explore os outros produtos.' : 'Tente outro termo ou limpe os filtros para ver todo o catálogo.'}</p>
              {parts.length > 0 ? <button className="button button-light" onClick={clear}>Limpar filtros</button> : <Link className="button button-light" to="/produtos">Ver todos os produtos</Link>}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default function Catalog() {
  usePageTitle('Produtos')
  const highlight = showcase().find(p => p.media.length > 1) || showcase().find(p => p.media.length)
  return (
    <>
      <div className="container catalog-top">
        <Breadcrumb crumbs={[{ label: 'Início', to: '/' }, { label: 'Produtos' }]} />
        <section className="shop-banner" aria-labelledby="shop-banner-title">
          <div className="shop-banner-copy">
            <p className="eyebrow">{highlight?.badge || 'Escolhidos para encantar'}</p>
            <h1 id="shop-banner-title">Pequenos mimos, <br /><em>muito carinho.</em></h1>
            <p>Personalizados para presentear clientes, professores, amigos e a família.</p>
            {highlight && <Link className="button" to={`/produto/${highlight.slug}`}>Conhecer {highlight.name} <ArrowRight /></Link>}
          </div>
          {highlight && (
            <div className="shop-banner-art" aria-hidden="true">
              {highlight.media[1] && <img className="shop-banner-photo back" src={highlight.media[1].still} alt="" width="896" height="1200" />}
              <img className="shop-banner-photo front" src={highlight.media[0].still} alt="" width="896" height="1200" fetchPriority="high" />
              <span className="shop-banner-stamp">feito com<br />carinho ♡</span>
            </div>
          )}
        </section>
      </div>
      <CatalogView />
      <Benefits />
    </>
  )
}
