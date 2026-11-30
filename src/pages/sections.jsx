import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Heart, MapPin, Sparkles } from 'lucide-react'
import { activeCategories, categoryUrl } from '../products.js'

// Blocos usados em mais de uma página.

// Cards de categoria (foto 3:4 ou cor suave). limit: quantos mostrar (Início mostra 4).
export function CategoryCards({ limit, extra = [] }) {
  const list = activeCategories().slice(0, limit)
  return (
    <div className="category-cards">
      {list.map((category, i) => (
        <Link key={category.slug} className="category-card" to={categoryUrl(category.slug)} data-reveal style={{ '--i': i }}>
          {category.image
            ? <span className="category-card-art"><img src={category.image} alt="" loading="lazy" decoding="async" /></span>
            : <span className="category-card-art image-placeholder" style={{ '--placeholder-color': category.color || '#fbdbe8' }} />}
          <span className="category-card-copy">
            <strong>{category.name}</strong>
            {category.tagline && <small>{category.tagline}</small>}
            <span className="category-card-link">Descobrir <ArrowRight /></span>
          </span>
        </Link>
      ))}
      {extra}
    </div>
  )
}

// Banner "Imaginou? A gente cria." que leva para Personalizados.
export function CustomBanner() {
  return (
    <section className="custom-banner" aria-labelledby="custom-title">
      <div className="custom-image image-placeholder" style={{ '--placeholder-color': '#d9b5ff' }} />
      <div className="custom-content">
        <p className="eyebrow">Imaginou? A gente cria.</p>
        <h2 id="custom-title">Seu tema. Sua história.<br /><em>Um toque Minimali.</em></h2>
        <p>Do primeiro mesversário àquele presente especial.<br />Tem sempre um jeito de deixar o momento mais seu.</p>
        <Link to="/personalizados" className="button">Quero personalizar <ArrowRight /></Link>
      </div>
      <span className="custom-flower" aria-hidden="true">✳</span>
    </section>
  )
}

// Faixa de benefícios no fim das páginas.
export function Benefits() {
  return (
    <div className="benefits">
      <div className="container benefits-inner">
        <div><Heart aria-hidden="true" /><span><strong>Feito com carinho</strong><small>Cuidado em cada detalhe</small></span></div>
        <div><Sparkles aria-hidden="true" /><span><strong>Do seu jeitinho</strong><small>Personalização para sua ocasião</small></span></div>
        <div><MapPin aria-hidden="true" /><span><strong>De Fortaleza, com amor</strong><small>Para celebrar perto de você</small></span></div>
      </div>
    </div>
  )
}
