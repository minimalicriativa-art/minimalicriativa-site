import React from 'react'
import { useParams } from 'react-router-dom'
import { Download } from 'lucide-react'
import { usePageTitle } from '../shop.jsx'
import { Instagram, PageHero } from '../ui.jsx'
import { store } from '../store.js'
import { freeFiles } from '../freeFiles.js'
import NotFound from './NotFound.jsx'
import './free.css'

export default function Free() {
  const { slug } = useParams()
  const item = freeFiles.find(f => f.slug === slug)
  if (!item) return <NotFound />
  return <FreeFile item={item} />
}

function FreeFile({ item }) {
  usePageTitle(item.title)
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Início', to: '/' }, { label: item.title }]}
        eyebrow="Presente para você ♡"
        title={item.title}
        text={item.text}
      />
      <section className="section section-tight container free-file" aria-label="Baixar arquivo">
        <img src={item.image} alt={item.title} />
        {item.downloads.map(d => <a key={d.file} className="button" href={d.file} download><Download aria-hidden="true" /> {d.label}</a>)}
        <p>Gostou? Siga a gente para receber os próximos.</p>
        <a className="button button-light" href={store.instagram} target="_blank" rel="noreferrer"><Instagram /> {store.instagramHandle}</a>
      </section>
    </>
  )
}
