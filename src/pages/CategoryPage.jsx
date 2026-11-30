import React from 'react'
import { useParams } from 'react-router-dom'
import { usePageTitle, useShop } from '../shop.jsx'
import { PageHero } from '../ui.jsx'
import { categoryBySlug } from '../products.js'
import { CatalogView } from './Catalog.jsx'
import { CustomBanner } from './sections.jsx'
import NotFound from './NotFound.jsx'

// Página de uma categoria do menu (/lembrancinhas, /canecas…).
// Categoria fora do menu ou inexistente cai na página "não encontrada".
export default function CategoryPage() {
  const { categoria } = useParams()
  useShop() // redesenha quando as categorias do Supabase chegam
  const category = categoryBySlug(categoria)
  const valid = category?.in_menu && category.active
  usePageTitle(valid ? category.name : 'Página não encontrada')
  if (!valid) return <NotFound />
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Categorias', to: '/categorias' }, { label: category.name }]}
        eyebrow={category.tagline}
        title={category.name}
        text={category.description}
        color={category.color ? `${category.color}40` : undefined}
      />
      <CatalogView fixedCategory={category.slug} />
      <CustomBanner />
    </>
  )
}
