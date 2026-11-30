import React, { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Download, Heart, Plus } from 'lucide-react'
import { useShop } from './shop.jsx'
import { helloMessage, store, whatsappLink } from './store.js'
import { formatPrice, productUrl } from './products.js'

// Links escolhidos no painel: '/página' (dentro do site), 'https://…' (outro site, nova aba),
// '{instagram}' (Instagram da loja) e '{whatsapp}' (conversa no WhatsApp da loja).
export const resolveLink = link => link === '{instagram}' ? store.instagram : link === '{whatsapp}' ? whatsappLink(helloMessage) : link
export function SmartLink({ to, className, children, fallback = '/produtos', ...rest }) {
  const href = resolveLink(to) || fallback
  if (/^(https?:|mailto:)/.test(href)) return <a className={className} href={href} target="_blank" rel="noreferrer" {...rest}>{children}</a>
  return <Link className={className} to={href} {...rest}>{children}</Link>
}

export function Instagram() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" />
    </svg>
  )
}

export function WhatsApp() {
  return (
    <svg className="icon-whatsapp" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  )
}

export function Brand({ onClick, footer = false }) {
  return (
    <Link to="/" className={`brand ${footer ? 'footer-brand' : ''}`} aria-label="Minimali Criativa, página inicial" onClick={onClick}>
      <img src="/logo-minimali.webp" width="720" height="412" alt="Minimali Criativa" />
    </Link>
  )
}

export function Price({ product, className = '' }) {
  if (!product.available) return <span className={`product-price is-unavailable ${className}`}>Indisponível no momento</span>
  return <span className={`product-price ${className}`}><small>A partir de</small>{formatPrice(product.price)}</span>
}

export function DigitalTag({ className = 'digital-tag' }) {
  return <span className={className}><Download aria-hidden="true" /> Arquivo digital</span>
}

// Foto ou vídeo do produto. Vídeo: loop mudo (WebM leve, MP4 de reserva) com pôster.
export function MediaView({ item, className, alt = '', eager = false, autoPlay = false }) {
  if (item.type === 'video') return (
    <video className={className} muted loop playsInline autoPlay={autoPlay} preload={autoPlay ? 'auto' : 'none'} poster={item.still} aria-label={alt}>
      <source src={item.webm} type="video/webm" />
      <source src={item.src} type="video/mp4" />
    </video>
  )
  return <img className={className} src={item.src} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
}

// Card do produto. A capa é sempre a mídia 01. Ao passar o mouse, mostra alguns segundos do vídeo
// (se houver) ou a foto 02 e volta para a capa. O vídeo só baixa quando o mouse chega.
const HOVER_VIDEO_MS = 5000
export function ProductCard({ product, index = 0 }) {
  const { liked, toggleLike, addToBag } = useShop()
  const navigate = useNavigate()
  const isLiked = liked.includes(product.id)
  const url = productUrl(product)
  const cover = product.media[0]
  const hover = product.media.find(m => m.type === 'video') || product.media[1]
  const picture = useRef(null)
  const timer = useRef(null)

  const stop = () => {
    clearTimeout(timer.current)
    picture.current?.classList.remove('is-hovering')
    const video = picture.current?.querySelector('video.product-hover')
    if (video) setTimeout(() => video.pause(), 350)
  }
  const start = event => {
    if (event.pointerType !== 'mouse' || !hover) return
    picture.current.classList.add('is-hovering')
    const video = picture.current.querySelector('video.product-hover')
    if (!video) return
    video.currentTime = 0
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {})
    clearTimeout(timer.current)
    timer.current = setTimeout(stop, HOVER_VIDEO_MS)
  }

  return (
    // O card inteiro abre a página do produto; o coração e o + têm ação própria.
    <article className="product-card" data-reveal style={{ '--i': index % 8 }}
      onClick={event => { if (!event.target.closest('a, button')) navigate(url) }}>
      <Link ref={picture} className="product-picture" to={url} aria-label={`Ver ${product.name}`} onPointerEnter={start} onPointerLeave={stop}>
        {cover
          ? <img className="product-media" src={cover.still} alt="" loading="lazy" decoding="async" />
          : <span className="product-media image-placeholder" />}
        {hover && (hover.type === 'video'
          ? <video className="product-hover" muted playsInline preload="none" poster={hover.still}>
              <source src={hover.webm} type="video/webm" /><source src={hover.src} type="video/mp4" />
            </video>
          : <img className="product-hover" src={hover.src} alt="" loading="lazy" decoding="async" />)}
        {product.digital && <DigitalTag />}
      </Link>
      {product.badge && <span className={`product-badge ${product.isNew ? 'new' : ''}`}>{product.badge}</span>}
      <button className="favorite-toggle" type="button" onClick={() => toggleLike(product.id)} aria-pressed={isLiked}
        aria-label={isLiked ? `Remover ${product.name} dos favoritos` : `Adicionar ${product.name} aos favoritos`}>
        <Heart fill={isLiked ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      <div className="product-info">
        {product.label && <p className="product-label">{product.label}</p>}
        <h3 className="product-title"><Link to={url}>{product.name}</Link></h3>
        <div className="product-price-row">
          <Price product={product} />
          {product.available && (
            <button type="button" className="quick-add" onClick={() => addToBag(product)} aria-label={`Adicionar ${product.name} à sacola`}><Plus aria-hidden="true" /></button>
          )}
        </div>
      </div>
    </article>
  )
}

export function SectionHeading({ eyebrow, title, to, linkLabel = 'Ver todos', id }) {
  return (
    <div className="section-heading split-heading" data-reveal>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id}>{title}</h2>
      </div>
      {to && <Link className="text-link" to={to}>{linkLabel} <ArrowRight aria-hidden="true" /></Link>}
    </div>
  )
}

// Caminho no topo das páginas internas. crumbs: [{ label, to }]; o último é a página atual.
export function Breadcrumb({ crumbs }) {
  return (
    <nav className="breadcrumb" aria-label="Você está em">
      {crumbs.map((crumb, i) => (
        <React.Fragment key={crumb.label}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {i < crumbs.length - 1 ? <Link to={crumb.to}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  )
}

// Cabeçalho das páginas internas: caminho, selo, título e texto, sobre uma cor suave.
export function PageHero({ crumbs, eyebrow, title, text, color }) {
  return (
    <header className="page-hero" style={color ? { '--page-hero-bg': color } : undefined}>
      <div className="container">
        <Breadcrumb crumbs={crumbs} />
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </header>
  )
}
