import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { usePageTitle, useShop } from '../shop.jsx'
import { PageHero } from '../ui.jsx'
import { Benefits, CategoryCards } from './sections.jsx'

export default function Categories() {
  usePageTitle('Categorias')
  useShop()
  const personalized = (
    <Link key="personalizados" className="category-card" to="/personalizados" data-reveal>
      <span className="category-card-art image-placeholder" style={{ '--placeholder-color': '#d9b5ff' }} />
      <span className="category-card-copy">
        <strong>Do seu jeitinho</strong>
        <small>Vamos criar algo único?</small>
        <span className="category-card-link">Saiba como <ArrowRight /></span>
      </span>
    </Link>
  )
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Categorias' }]}
        eyebrow="Um mundo de possibilidades"
        title="O que combina com seu momento?"
        text="Escolha uma categoria e encontre o mimo certo para a sua ocasião."
      />
      <section className="section section-tight container" aria-label="Categorias">
        <CategoryCards extra={[personalized]} />
      </section>
      <Benefits />
    </>
  )
}
