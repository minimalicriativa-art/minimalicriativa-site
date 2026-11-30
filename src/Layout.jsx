import React, { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { ArrowRight, Heart, MapPin, Menu, Minus, Plus, Search, ShoppingBag, Trash2, UserRound, X } from 'lucide-react'
import { useRevealObserver, useShop } from './shop.jsx'
import { Brand, DigitalTag, Instagram, WhatsApp } from './ui.jsx'
import { helloMessage, store, whatsappLink } from './store.js'
import { CheckoutButton } from './checkout.jsx'
import { activeCategories, categoryUrl, formatPrice, productUrl } from './products.js'
import { hasSupabase, restRpc } from './supabaseLazy.js'
import { legalPages } from './legalPages.js'
import AlphaCredit from './alpha-credit/AlphaCredit.jsx'

// Menu: páginas fixas + categorias marcadas "no menu" no painel (Lembrancinhas, Canecas…).
const navItems = () => [
  { label: 'Início', to: '/' },
  { label: 'Produtos', to: '/produtos' },
  { label: 'Categorias', to: '/categorias' },
  { label: 'Personalizados', to: '/personalizados' },
  ...activeCategories().filter(c => c.in_menu).map(c => ({ label: c.name, to: `/${c.slug}` })),
  { label: 'Contato', to: '/contato' },
]

function SearchBox({ onDone }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [term, setTerm] = useState(params.get('busca') || '')
  useEffect(() => { setTerm(params.get('busca') || '') }, [params])
  const submit = event => {
    event.preventDefault()
    navigate(term.trim() ? `/produtos?busca=${encodeURIComponent(term.trim())}` : '/produtos')
    onDone?.()
  }
  return (
    <form className="search-form" role="search" onSubmit={submit}>
      <input type="search" value={term} onChange={e => setTerm(e.target.value)} maxLength={100} enterKeyHint="search"
        aria-label="Buscar produtos" placeholder="O que vamos criar para você?" />
      <button aria-label="Buscar"><Search aria-hidden="true" /></button>
    </form>
  )
}

function BagDrawer() {
  const { bagItems, bagOpen, closeBag, changeQuantity, removeFromBag } = useShop()
  const total = bagItems.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0)
  useEffect(() => {
    if (!bagOpen) return
    const onKey = event => { if (event.key === 'Escape') closeBag() }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('modal-open')
    return () => { window.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open') }
  }, [bagOpen, closeBag])

  return (
    <>
      <aside className={`cart-drawer ${bagOpen ? 'open' : ''}`} inert={!bagOpen} aria-label="Sua sacola">
        <div className="cart-header">
          <div><p className="eyebrow">Seus próximos mimos</p><h2>Sua sacola <span>♡</span></h2></div>
          <button className="icon-button" onClick={closeBag} aria-label="Fechar sacola"><X /></button>
        </div>
        {bagItems.length === 0 ? (
          <div className="empty-cart">
            <ShoppingBag aria-hidden="true" />
            <h3>Uma sacola de possibilidades.</h3>
            <p>Escolha seu primeiro mimo e comece<br />a imaginar algo especial.</p>
            <Link className="button button-light" to="/produtos" onClick={closeBag}>Explorar os produtos <ArrowRight /></Link>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {bagItems.map(({ key, product, quantity, note }) => (
                <article className="cart-item" key={key}>
                  <Link to={productUrl(product)} onClick={closeBag} aria-label={`Ver ${product.name}`}>
                    {product.media[0] ? <img className="cart-item-photo" src={product.media[0].still} alt="" /> : <span className="cart-item-photo image-placeholder" />}
                  </Link>
                  <div>
                    <h3><Link to={productUrl(product)} onClick={closeBag}>{product.name}</Link></h3>
                    {product.digital && <DigitalTag className="cart-digital" />}
                    <span className="cart-item-price">{formatPrice(product.price * quantity)}</span>
                    {note && <p className="cart-item-note">{note}</p>}
                    <div className="quantity-control">
                      <button onClick={() => changeQuantity(key, quantity - 1)} aria-label={`Diminuir quantidade de ${product.name}`} disabled={quantity === 1}><Minus /></button>
                      <output aria-live="polite">{quantity}</output>
                      <button onClick={() => changeQuantity(key, quantity + 1)} aria-label={`Aumentar quantidade de ${product.name}`} disabled={quantity === 99}><Plus /></button>
                    </div>
                  </div>
                  <button className="icon-button remove-item" onClick={() => removeFromBag(key)} aria-label={`Remover ${product.name} da sacola`}><Trash2 /></button>
                </article>
              ))}
            </div>
            <div className="cart-bottom">
              <div className="cart-total"><span>Subtotal</span><strong>{formatPrice(total)}</strong></div>
              <p>Arte, prazo e retirada são combinados pelo WhatsApp.</p>
              <CheckoutButton items={bagItems} onLeave={closeBag} className="button button-whatsapp" />
              <button className="button button-light continue-shopping" onClick={closeBag}>Continuar escolhendo</button>
            </div>
          </>
        )}
      </aside>
      {bagOpen && <button className="cart-backdrop" onClick={closeBag} aria-label="Fechar sacola" />}
    </>
  )
}

// Faixa de avisos do topo: esteira infinita (duas metades iguais de 0 a -50%).
// Para leitores de tela vai uma lista simples; a esteira é decorativa.
function Announcement() {
  const items = store.announcement.filter(Boolean)
  if (!items.length) return null
  const run = Array.from({ length: items.length >= 4 ? 2 : 4 }, () => items).flat()
  return (
    <div className="announcement">
      <ul className="sr-only">{items.map(text => <li key={text}>{text}</li>)}</ul>
      <div className="announcement-track" aria-hidden="true">
        {[0, 1].map(half => <div className="announcement-group" key={half}>{run.map((text, i) => <span key={i}>{text}</span>)}</div>)}
      </div>
    </div>
  )
}

// Newsletter do rodapé: grava o e-mail no Supabase (função subscribe_newsletter).
export function Newsletter({ source = 'rodape', className = 'newsletter-form', placeholder = 'Seu e-mail', button = 'Assinar' }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState(null) // null | 'sending' | 'ok' | 'error'
  const submit = async event => {
    event.preventDefault()
    if (!hasSupabase) { setStatus('error'); return }
    setStatus('sending')
    const { error } = await restRpc('subscribe_newsletter', { p_email: email, p_source: source })
    setStatus(error ? 'error' : 'ok')
    if (!error) setEmail('')
  }
  if (status === 'ok') return <p className="newsletter-ok" role="status">Prontinho! Você vai receber as novidades da Minimali em primeira mão. ♡</p>
  return (
    <>
      <form className={className} onSubmit={submit}>
        <input type="email" value={email} onChange={e => { setEmail(e.target.value); if (status === 'error') setStatus(null) }}
          aria-label="Seu e-mail" autoComplete="email" placeholder={placeholder} required disabled={status === 'sending'} />
        <button type="submit" disabled={status === 'sending'}>{button}</button>
      </form>
      {status === 'error' && <p className="newsletter-error" role="alert">Não deu certo agora. Confere o e-mail e tenta de novo?</p>}
    </>
  )
}

export default function Layout() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const [menuOpen, setMenuOpen] = useState(false)
  const { bagCount, bagOpen, openBag, toast, dismissToast, user, profile, liked } = useShop()
  const firstName = (profile?.full_name || user?.user_metadata?.full_name || '').trim().split(/\s+/)[0]
  useRevealObserver()

  // Ao trocar de página: volta ao topo (ou rola até a âncora #) e fecha o menu.
  // Filtros do catálogo atualizam a URL com "replace": nesses casos a página fica onde está.
  useEffect(() => {
    setMenuOpen(false)
    if (navigationType === 'REPLACE') return
    if (location.hash) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth' }))
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname, location.search, location.hash])

  const isActive = to => to === '/' ? location.pathname === '/' : location.pathname === to

  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Announcement />

      <header className="site-header">
        <div className="header-main container">
          <button className="mobile-menu" type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-controls="main-nav" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}>
            {menuOpen ? <X /> : <Menu />}
          </button>
          <Brand />
          <SearchBox />
          <div className="header-actions">
            {/* Favoritos > Sacola > Minha conta. Mesma estrutura: caixa do ícone (com contador) + nome.
                No celular fica só a Sacola (os outros estão no menu). */}
            <Link to="/produtos?favoritos=1" className="header-action hide-phone" aria-label={`Ver favoritos, ${liked.length}`}>
              <span className="header-icon"><Heart />{liked.length > 0 && <span className="header-count">{liked.length}</span>}</span>
              <span className="action-label">Favoritos</span>
            </Link>
            <button type="button" className="header-action" onClick={openBag} aria-label={`Abrir sacola, ${bagCount} ${bagCount === 1 ? 'item' : 'itens'}`}>
              <span className="header-icon"><ShoppingBag />{bagCount > 0 && <span className="header-count">{bagCount}</span>}</span>
              <span className="action-label">Sacola</span>
            </button>
            <Link to={user ? '/minha-conta' : '/entrar'} className="header-action hide-phone" aria-label={user ? `Minha conta (${firstName})` : 'Entrar na minha conta'}>
              <span className={`header-icon ${user ? 'signed-in' : ''}`}>
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : user && firstName ? <b>{firstName[0].toUpperCase()}</b> : <UserRound />}
              </span>
              <span className="action-label">{user && firstName ? firstName : 'Minha conta'}</span>
            </Link>
          </div>
        </div>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} id="main-nav" aria-label="Navegação principal">
          <div className="container nav-inner">
            {navItems().map(item => (
              <NavLink key={item.to} to={item.to} end className={() => isActive(item.to) ? 'active' : ''}>{item.label}</NavLink>
            ))}
            {/* No celular, Favoritos e Minha conta saem do topo e ficam aqui no menu. */}
            <Link className="nav-phone-only" to="/produtos?favoritos=1"><Heart aria-hidden="true" /> Favoritos {liked.length > 0 && `(${liked.length})`}</Link>
            <Link className="nav-phone-only" to={user ? '/minha-conta' : '/entrar'}><UserRound aria-hidden="true" /> {user ? 'Minha conta' : 'Entrar / criar conta'}</Link>
          </div>
        </nav>
      </header>

      <main id="conteudo" tabIndex={-1} key={location.pathname} className="page-enter">
        {/* As páginas (menos o Início) baixam só quando abertas. */}
        <React.Suspense fallback={<div className="page-loading" aria-busy="true" />}><Outlet /></React.Suspense>
      </main>

      <footer>
        <div className="container footer-main">
          <div className="footer-about">
            <Brand footer />
            {store.footerText && <p>{store.footerText}</p>}
            <div className="social-links" aria-label="Redes sociais da Minimali">
              <a href={store.instagram} target="_blank" rel="noreferrer" aria-label="Instagram da Minimali (abre em nova aba)"><Instagram /></a>
              <a href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer" aria-label="WhatsApp da Minimali (abre em nova aba)"><WhatsApp /></a>
            </div>
          </div>
          <div className="footer-column">
            <h3>Categorias</h3>
            {activeCategories().map(c => <Link key={c.slug} to={categoryUrl(c.slug)}>{c.name}</Link>)}
          </div>
          <div className="footer-column">
            <h3>Links rápidos</h3>
            <Link to="/">Início</Link>
            <Link to="/produtos">Produtos</Link>
            <button type="button" onClick={openBag}>Sua sacola</button>
            <Link to={user ? '/minha-conta' : '/entrar'}>Minha conta</Link>
            <Link to="/personalizados">Como personalizar</Link>
            <Link to="/contato">Contato</Link>
          </div>
          <div className="footer-newsletter">
            <h3>Newsletter</h3>
            <p>Receba novidades, ideias e lançamentos da Minimali diretamente no seu e-mail.</p>
            <Newsletter />
            <a className="footer-contact-link" href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer">
              <span><WhatsApp /></span>
              <span className="footer-contact-text"><strong>{store.whatsappLabel}</strong><small>Encomendas pelo WhatsApp</small></span>
            </a>
            {store.pickupAddress && <address className="footer-location"><MapPin aria-hidden="true" /><span><strong>Retirada</strong><br />{store.pickupAddress}</span></address>}
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Minimali Criativa. Todos os direitos reservados.</span>
          <nav aria-label="Links legais">{legalPages.map(p => <Link key={p.path} to={p.path}>{p.label}</Link>)}</nav>
        </div>
        <div className="container footer-credit"><AlphaCredit /></div>
      </footer>

      <a className="whatsapp-float" href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer" aria-label="Falar com a Minimali pelo WhatsApp (abre em nova aba)"><WhatsApp /></a>

      <BagDrawer />

      {toast && !bagOpen && (
        <div className="toast visible" key={toast.key} role="status">
          <span><b>{toast.name}</b> foi para a sacola</span>
          <button onClick={() => { dismissToast(); openBag() }}>Ver sacola</button>
        </div>
      )}
    </>
  )
}
