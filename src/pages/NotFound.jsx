import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { usePageTitle } from '../shop.jsx'

export default function NotFound() {
  usePageTitle('Página não encontrada')
  return (
    <section className="not-found container">
      <p className="eyebrow">Ops!</p>
      <h1>Essa página não está por aqui.</h1>
      <p>Ela pode ter mudado de lugar. Mas tem muito mimo esperando por você.</p>
      <div className="not-found-actions">
        <Link className="button" to="/produtos">Ver os produtos <ArrowRight /></Link>
        <Link className="button button-light" to="/">Voltar ao início</Link>
      </div>
    </section>
  )
}
