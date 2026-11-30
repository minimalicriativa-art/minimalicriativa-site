import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { usePageTitle, useShop } from '../shop.jsx'
import { Instagram, PageHero, WhatsApp } from '../ui.jsx'
import { helloMessage, store, whatsappLink } from '../store.js'

export default function Contact() {
  usePageTitle('Contato')
  useShop()
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Contato' }]}
        eyebrow="Vamos conversar?"
        title="Estamos aqui para criar com você."
        text="Encomendas, dúvidas e ideias: fale com a gente pelo canal que preferir."
      />
      <section className="section section-tight container" aria-label="Canais de contato">
        <div className="contact-cards">
          <a className="contact-card" href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer">
            <span className="contact-icon whatsapp"><WhatsApp /></span>
            <h2>WhatsApp</h2>
            <p>{store.whatsappLabel}</p>
            <small>Encomendas, orçamentos e dúvidas.</small>
            <span className="text-link">Iniciar conversa <ArrowRight /></span>
          </a>
          <a className="contact-card" href={store.instagram} target="_blank" rel="noreferrer">
            <span className="contact-icon instagram"><Instagram /></span>
            <h2>Instagram</h2>
            <p>{store.instagramHandle}</p>
            <small>Novidades, bastidores e inspirações.</small>
            <span className="text-link">Seguir <ArrowRight /></span>
          </a>
          {store.pickupAddress && (
            <div className="contact-card">
              <span className="contact-icon pin"><MapPin /></span>
              <h2>Retirada</h2>
              <address>{store.pickupAddress}</address>
              <small>Combine o dia e o horário da retirada pelo WhatsApp.</small>
            </div>
          )}
        </div>
      </section>
      <section className="cta-band container" aria-labelledby="cta-title">
        <div>
          <p className="eyebrow">Produção e entrega</p>
          <h2 id="cta-title">Cada personalizado começa com uma ideia sua.</h2>
          <p>Os prazos de produção e os valores de entrega são combinados no atendimento, conforme o produto e a quantidade.</p>
        </div>
        <Link className="button" to="/produtos">Ver os produtos <ArrowRight /></Link>
      </section>
    </>
  )
}
