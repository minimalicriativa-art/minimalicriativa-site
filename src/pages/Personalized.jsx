import React from 'react'
import { usePageTitle, useShop } from '../shop.jsx'
import { PageHero, ProductCard, SectionHeading, WhatsApp } from '../ui.jsx'
import { showcase } from '../products.js'
import { helloMessage, whatsappLink } from '../store.js'
import { Benefits } from './sections.jsx'

const STEPS = [
  ['Escolha seu mimo', 'Encontre o produto que combina com a sua ocasião e abra a página dele.'],
  ['Deixe com a sua cara', 'Conte o nome, o tema e as cores que você imaginou para a personalização.'],
  ['Combine pelo WhatsApp', 'A gente confirma os detalhes, o prazo de produção e a retirada com você.'],
]

export default function Personalized() {
  usePageTitle('Personalizados')
  useShop()
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Personalizados' }]}
        eyebrow="Imaginou? A gente cria."
        title={<>Seu tema. Sua história. <em>Um toque Minimali.</em></>}
        text="Do primeiro mesversário àquele presente especial: tem sempre um jeito de deixar o momento mais seu."
      />
      <section className="how-section section container" aria-labelledby="how-title">
        <div className="section-heading centered">
          <p className="eyebrow">Simples, leve e cheio de afeto</p>
          <h2 id="how-title">Do seu sonho para as suas mãos</h2>
        </div>
        <div className="steps">
          {STEPS.map(([title, text], i) => (
            <article key={title} data-reveal style={{ '--i': i }}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </section>
      <section className="section section-tight container" aria-labelledby="ideas-title">
        <SectionHeading eyebrow="Para começar a imaginar" title="Ideias para personalizar" to="/produtos" linkLabel="Ver todos os produtos" id="ideas-title" />
        <div className="product-grid">{showcase().slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
      </section>
      <section className="cta-band container" aria-labelledby="cta-title">
        <div>
          <p className="eyebrow">Tem uma ideia diferente?</p>
          <h2 id="cta-title">Conte pra gente o que você imaginou.</h2>
          <p>Se o que você quer não está no catálogo, a gente conversa e vê como criar.</p>
        </div>
        <a className="button button-whatsapp" href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer"><WhatsApp /> Falar no WhatsApp</a>
      </section>
      <Benefits />
    </>
  )
}
