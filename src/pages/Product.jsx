import React, { useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download, Heart, MapPin, Minus, Plus, ShoppingBag, Sparkles } from 'lucide-react'
import { usePageTitle, useShop } from '../shop.jsx'
import { Breadcrumb, DigitalTag, MediaView, Price, ProductCard, SectionHeading, WhatsApp } from '../ui.jsx'
import { categoryBySlug, categoryUrl, findProduct, products } from '../products.js'
import { store } from '../store.js'
import { CheckoutButton } from '../checkout.jsx'
import NotFound from './NotFound.jsx'

// Galeria: miniaturas na ordem da pasta e faixa de mídias lado a lado.
// Dá para trocar pelas setas, pelas miniaturas ou clicando e arrastando (mouse ou dedo).
// Só o vídeo da posição atual toca; nas outras posições aparece o pôster.
const SWIPE_MIN = 50 // px arrastados para trocar de mídia
function Gallery({ product }) {
  const [active, setActive] = useState(0)
  const [offset, setOffset] = useState(0) // quanto a faixa está deslocada pelo arraste (px)
  const drag = useRef(null)
  const media = product.media
  const total = media.length
  if (!total) return <div className="pdp-gallery single"><div className="pdp-main image-placeholder" role="img" aria-label={product.name} /></div>
  const go = step => setActive(i => (i + step + total) % total)

  const onPointerDown = event => {
    if (total < 2 || event.button > 0 || event.target.closest('button')) return
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false }
  }
  const onPointerMove = event => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const dx = event.clientX - d.x
    if (!d.moved) {
      if (Math.abs(dx) < 6) return
      if (Math.abs(event.clientY - d.y) > Math.abs(dx)) { drag.current = null; return } // gesto vertical: deixa a página rolar
      d.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    // Nas pontas a faixa resiste um pouco (não há mídia antes da primeira nem depois da última).
    const edge = (active === 0 && dx > 0) || (active === total - 1 && dx < 0)
    setOffset(edge ? dx / 3 : dx)
  }
  const onPointerEnd = event => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    const dx = event.clientX - d.x
    if (dx <= -SWIPE_MIN && active < total - 1) setActive(active + 1)
    else if (dx >= SWIPE_MIN && active > 0) setActive(active - 1)
    setOffset(0)
  }

  return (
    <div className={`pdp-gallery ${total > 1 ? '' : 'single'}`}>
      {total > 1 && (
        <div className="pdp-thumbs">
          {media.map((item, i) => (
            <button key={item.src} type="button" aria-pressed={i === active} onClick={() => setActive(i)}
              aria-label={item.type === 'video' ? 'Ver vídeo' : `Ver foto ${i + 1}`}>
              <img src={item.still} alt="" loading="lazy" decoding="async" />
              {item.type === 'video' && <span className="thumb-video" aria-hidden="true"><span className="thumb-video-icon"><svg viewBox="0 0 24 24"><path d="M8.5 5.5v13l10-6.5z" /></svg></span><span className="thumb-video-label">Vídeo</span></span>}
            </button>
          ))}
        </div>
      )}
      <div className={`pdp-main ${total > 1 ? 'is-draggable' : ''} ${offset ? 'is-dragging' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
        <div className="pdp-track" style={{ transform: `translateX(calc(${-active * 100}% + ${offset}px))` }}>
          {media.map((item, i) => (
            <div className="pdp-slide" key={item.src} aria-hidden={i !== active}>
              {i === active
                ? <MediaView key={item.src} item={item} className="pdp-media" alt={`${product.name}${total > 1 ? `, ${i + 1} de ${total}` : ''}`} eager={i === 0} autoPlay />
                : <img className="pdp-media" src={item.still} alt="" loading="lazy" decoding="async" draggable={false} />}
            </div>
          ))}
        </div>
        {product.badge && <span className={`product-badge ${product.isNew ? 'new' : ''}`}>{product.badge}</span>}
        {total > 1 && <>
          <button className="gallery-arrow prev" type="button" onClick={() => go(-1)} aria-label="Mídia anterior"><ChevronLeft /></button>
          <button className="gallery-arrow next" type="button" onClick={() => go(1)} aria-label="Próxima mídia"><ChevronRight /></button>
        </>}
      </div>
    </div>
  )
}

const TABS = [
  { key: 'sobre', label: 'Sobre o produto' },
  { key: 'encomendar', label: 'Como encomendar' },
  { key: 'entrega', label: 'Produção e retirada' },
]

function InfoTabs({ product, categoryName }) {
  const [tab, setTab] = useState('sobre')
  const onKey = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const i = TABS.findIndex(t => t.key === tab)
    const next = TABS[(i + (event.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length]
    setTab(next.key)
    document.getElementById(`tab-${next.key}`)?.focus()
  }
  return (
    <div className="pdp-details">
      <div className="pdp-tab-list" role="tablist" aria-label="Informações do produto" onKeyDown={onKey}>
        {TABS.map(t => (
          <button key={t.key} id={`tab-${t.key}`} role="tab" aria-selected={tab === t.key} aria-controls="pdp-panel" tabIndex={tab === t.key ? 0 : -1} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      <div className="pdp-tab-panel" role="tabpanel" id="pdp-panel" aria-labelledby={`tab-${tab}`}>
        {tab === 'sobre' && <>
          <p>{product.description}</p>
          <ul className="spec-list">
            <li><span>Categoria</span><strong>{categoryName}</strong></li>
            <li><span>Formato</span><strong>{product.digital ? 'Arquivo digital' : 'Produto físico'}</strong></li>
            {product.badge && <li><span>Coleção</span><strong>{product.badge}</strong></li>}
            <li><span>Personalização</span><strong>Nome, tema, cores e mensagem</strong></li>
          </ul>
        </>}
        {tab === 'encomendar' && (
          <ol className="steps-mini">
            <li><b>1</b><span>Conte como você imagina o seu mimo e escolha a quantidade.</span></li>
            <li><b>2</b><span>Toque em <strong>Encomendar pelo WhatsApp</strong>: a mensagem já vai pronta com o produto.</span></li>
            <li><b>3</b><span>A gente confirma a arte, o prazo e a {product.digital ? 'entrega do arquivo' : 'retirada'} com você.</span></li>
          </ol>
        )}
        {tab === 'entrega' && <>
          <p>Cada personalizado começa com uma ideia sua. Os prazos de produção e os valores de entrega são combinados no atendimento, conforme o produto e a quantidade.</p>
          {product.digital
            ? <p><strong>Arquivo digital:</strong> você recebe o arquivo, sem envio de produto físico.</p>
            : store.pickupAddress && <p><strong>Retirada:</strong> {store.pickupAddress}.</p>}
        </>}
      </div>
    </div>
  )
}

export default function Product() {
  const { slug } = useParams()
  const product = findProduct(slug)
  const { addToBag, liked, toggleLike } = useShop()
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')
  usePageTitle(product?.name)
  if (!product) return <NotFound />
  if (product.slug !== slug) return <Navigate to={`/produto/${product.slug}`} replace />

  const isLiked = liked.includes(product.id)
  const category = categoryBySlug(product.categorySlug)
  const categoryName = category?.name || 'Produtos'
  const others = products.filter(p => p.id !== product.id)
  const related = [...others.filter(p => p.categorySlug === product.categorySlug), ...others.filter(p => p.categorySlug !== product.categorySlug)].slice(0, 4)

  return (
    <>
      <div className="product-page container" key={product.id}>
        <Breadcrumb crumbs={[
          { label: 'Início', to: '/' },
          { label: 'Produtos', to: '/produtos' },
          ...(category ? [{ label: category.name, to: categoryUrl(category.slug) }] : []),
          { label: product.name },
        ]} />
        <div className="pdp">
          <Gallery product={product} />
          <div className="pdp-info">
            <div className="pdp-tags">
              {category && <Link className="pdp-tag" to={categoryUrl(category.slug)}>{category.name}</Link>}
              {product.digital && <DigitalTag className="pdp-tag pdp-tag-digital" />}
            </div>
            <h1>{product.name}</h1>
            {product.label && <p className="pdp-label">{product.label}</p>}
            <p className="pdp-price"><Price product={product} /></p>
            <div className="pdp-body">
              <p className="pdp-description">{product.description}</p>
              {product.digital && (
                <p className="pdp-digital-note"><Download aria-hidden="true" /><span><strong>Este produto é um arquivo digital.</strong> Você recebe o arquivo, sem envio de produto físico.</span></p>
              )}
            </div>
            {product.available ? <>
              <label className="personalize-label" htmlFor="personalization">Como você imagina seu mimo? <span>(opcional)</span></label>
              <textarea id="personalization" maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Nome, tema, cores… conte sua ideia." />
              <p className="field-note">Até 300 caracteres. Você pode combinar os detalhes depois.</p>
              <div className="pdp-actions">
                <CheckoutButton items={[{ product, quantity, note: note.trim() }]} className="button button-whatsapp pdp-whatsapp">
                  <WhatsApp /> Encomendar pelo WhatsApp
                </CheckoutButton>
                <div className="detail-add-row">
                  <div className="quantity-control" aria-label="Quantidade">
                    <button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity === 1} aria-label="Diminuir quantidade"><Minus /></button>
                    <output aria-live="polite">{quantity}</output>
                    <button type="button" onClick={() => setQuantity(q => Math.min(99, q + 1))} disabled={quantity === 99} aria-label="Aumentar quantidade"><Plus /></button>
                  </div>
                  <button type="button" className="button button-light" onClick={() => addToBag(product, { quantity, note })}><ShoppingBag /> Adicionar à sacola</button>
                  <button type="button" className="pdp-like" onClick={() => toggleLike(product.id)} aria-pressed={isLiked} aria-label={isLiked ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}>
                    <Heart fill={isLiked ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <p className="pdp-note">Arte, prazo e {product.digital ? 'entrega do arquivo' : 'retirada'} você combina com a gente direto no WhatsApp.</p>
              </div>
            </> : (
              <p className="pdp-unavailable" role="status">Este produto está indisponível no momento. Fale com a gente pelo WhatsApp para saber quando volta.</p>
            )}
            <ul className="pdp-perks">
              <li><Sparkles /><span><strong>Do seu jeitinho</strong>Nome, tema e cores</span></li>
              <li><WhatsApp /><span><strong>Atendimento humano</strong>Detalhes pelo WhatsApp</span></li>
              {product.digital
                ? <li><Download /><span><strong>Arquivo digital</strong>Sem envio físico</span></li>
                : <li><MapPin /><span><strong>Retirada em Fortaleza</strong>Prazo combinado no atendimento</span></li>}
            </ul>
          </div>
        </div>
        <InfoTabs product={product} categoryName={categoryName} />
      </div>

      {related.length > 0 && (
        <section className="section section-tight container" aria-labelledby="related-title">
          <SectionHeading eyebrow="Para completar o carinho" title="Você também pode gostar" to="/produtos" id="related-title" />
          <div className="product-grid">{related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
        </section>
      )}
    </>
  )
}
