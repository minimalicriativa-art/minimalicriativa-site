import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Heart, Sparkles } from 'lucide-react'
import { usePageTitle, useShop } from '../shop.jsx'
import { ProductCard, SectionHeading, WhatsApp } from '../ui.jsx'
import { products, showcase } from '../products.js'
import { CategoryCards, CustomBanner } from './sections.jsx'
import { Newsletter } from '../Layout.jsx'

export default function Home() {
  usePageTitle(null)
  useShop() // redesenha quando o catálogo do Supabase chega
  const highlight = products.find(p => p.featured && p.media.length) || products.find(p => p.media.length)

  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="eyebrow">Personalizados com afeto</p>
          <h1 id="home-title">Pequenos detalhes.<br />Grandes <em>memórias.</em></h1>
          <p>Um nome, uma ideia, uma ocasião especial. A gente transforma em algo só seu.</p>
          <div className="home-hero-actions">
            <Link className="button" to="/produtos">Encontre seu próximo mimo <ArrowRight /></Link>
            <Link className="text-link" to="/personalizados">Como funciona <ArrowRight /></Link>
          </div>
          <ul className="hero-benefits">
            <li><Heart aria-hidden="true" /><span>Feito com carinho<br />em cada detalhe</span></li>
            <li><Sparkles aria-hidden="true" /><span>Personalizado<br />do seu jeitinho</span></li>
            <li><WhatsApp /><span>Atendimento<br />pelo WhatsApp</span></li>
          </ul>
        </div>
        {highlight && (
          <div className="home-hero-photo">
            <img src={highlight.media[0].still} width="896" height="1200" alt={highlight.name} fetchPriority="high" />
            <Link className="home-hero-tag" to={`/produto/${highlight.slug}`}>
              {highlight.badge && <small>{highlight.badge}</small>}{highlight.name}
            </Link>
          </div>
        )}
      </section>

      <section className="section container" aria-labelledby="home-categories">
        <SectionHeading eyebrow="Encontre o seu mimo" title="Escolha por categoria" to="/categorias" linkLabel="Ver todas" id="home-categories" />
        <CategoryCards limit={4} />
      </section>

      <section className="section section-tight container" aria-labelledby="home-highlights">
        <SectionHeading eyebrow="Escolhidos para encantar" title="Queridinhos da Minimali" to="/produtos" linkLabel="Ver todos os produtos" id="home-highlights" />
        <div className="product-grid">
          {showcase().slice(0, 4).map((product, i) => <ProductCard key={product.id} product={product} index={i} />)}
        </div>
      </section>

      <CustomBanner />

      <section className="newsletter-band container" aria-labelledby="newsletter-title">
        <div>
          <p className="eyebrow">Fique por dentro</p>
          <h2 id="newsletter-title">Novidades e ideias para<br />cada momento especial.</h2>
        </div>
        <Newsletter source="inicio" className="newsletter-form newsletter-inline" placeholder="Seu melhor e-mail" button="Quero receber" />
      </section>
    </>
  )
}
