import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ContentEditor from '../components/ContentEditor.jsx'
import { useConfirm } from '../ui.jsx'
import { catalogDefaults } from '../../pages/Catalog.jsx'
import { announcementDefaults } from '../../Layout.jsx'
import { exchangeDefaults, legalPages, privacyDefaults, termsDefaults } from '../../pages/Legal.jsx'

// Textos das páginas: uma aba por página. Cada aba é um esquema de campos (ver ContentEditor).

const ENTER = 'Enter = quebra de linha.'
const TITLE_HINT = 'Enter = quebra de linha. A última linha aparece em itálico.'

const tabs = [
  {
    key: 'catalogo', label: 'Catálogo', contentKey: 'catalog', defaults: catalogDefaults, previewUrl: '/produtos',
    intro: 'Topo do catálogo de produtos.', info: 'Vale para "Todos". Cada categoria pode ter o próprio texto (Categorias → editar → Banner).',
    schema: [
      { key: 'eyebrow', label: 'Texto pequeno', type: 'text', max: 60 },
      { key: 'title', label: 'Título', type: 'textarea', rows: 2, required: true, max: 80, hint: TITLE_HINT },
      { key: 'text', label: 'Texto', type: 'textarea', rows: 3, max: 300 },
      { key: 'script', label: 'Frase em letra cursiva (ao lado das fotos)', type: 'text', max: 30 },
      { key: 'shippingBadge', label: 'Selo de envio', type: 'text', max: 40 },
      { key: 'whatsappBadge', label: 'Selo do WhatsApp', type: 'text', max: 40 },
    ],
  },
  {
    key: 'faixa', label: 'Faixa do topo', contentKey: 'announcement', defaults: announcementDefaults, previewUrl: '/',
    intro: 'Faixa de avisos acima do menu.', info: 'Aparece em todas as páginas. No celular só o primeiro aviso aparece.',
    schema: [
      { key: 'items', label: 'Avisos', type: 'list', min: 1, max: 4, itemLabel: 'Aviso', addLabel: 'Adicionar aviso', columns: 3,
        hint: 'Use {parcelas} para o número de parcelas das Configurações (ex.: "Parcele em até {parcelas}x sem juros").', item: [
          { key: 'icon', label: 'Ícone', type: 'icon' },
          { key: 'text', label: 'Texto', type: 'text', required: true, max: 50 },
          { key: 'link', label: 'Link (opcional)', type: 'link', allowNone: true },
        ] },
    ],
  },
  ...[
    { key: 'privacidade', contentKey: 'legal_privacidade', defaults: privacyDefaults },
    { key: 'trocas', contentKey: 'legal_trocas', defaults: exchangeDefaults },
    { key: 'termos', contentKey: 'legal_termos', defaults: termsDefaults },
  ].map(t => {
    const page = legalPages.find(p => p.contentKey === t.contentKey)
    return {
      ...t, label: page.label, previewUrl: page.path,
      intro: `Página "${page.label}" (${page.path}).`, info: 'O link fica só no rodapé, na linha de baixo. Ao mudar regras, atualize também a data.',
      schema: [
        { key: 'title', label: 'Título', type: 'text', required: true, max: 60 },
        { key: 'updated', label: 'Atualizada em', type: 'text', max: 40, hint: 'Ex.: 22 de novembro de 2026.' },
        { key: 'intro', label: 'Introdução', type: 'textarea', rows: 4, max: 800 },
        { key: 'sections', label: 'Seções', type: 'list', min: 1, max: 15, itemLabel: 'Seção', addLabel: 'Adicionar seção',
          hint: 'Linha em branco separa parágrafos. Comece a linha com "- " para virar item de lista.', item: [
            { key: 'title', label: 'Título da seção', type: 'text', required: true, max: 80 },
            { key: 'text', label: 'Texto', type: 'textarea', rows: 8, required: true, max: 3000 },
          ] },
      ],
    }
  }),
]

export default function PageTexts() {
  const [params, setParams] = useSearchParams()
  const confirm = useConfirm()
  const [dirty, setDirty] = useState(false)
  const current = tabs.find(t => t.key === params.get('aba')) || tabs[0]

  const open = async tab => {
    if (tab.key === current.key) return
    if (dirty && !(await confirm({ title: 'Trocar de aba sem salvar?', text: 'As alterações desta aba ainda não foram salvas e serão perdidas.', confirmLabel: 'Trocar sem salvar', cancelLabel: 'Continuar editando', danger: true }))) return
    setDirty(false)
    setParams({ aba: tab.key })
  }

  return (
    <>
      <nav className="adm-tabs" aria-label="Páginas">
        {tabs.map(tab => (
          <button key={tab.key} type="button" className={tab.key === current.key ? 'active' : ''} aria-current={tab.key === current.key ? 'page' : undefined} onClick={() => open(tab)}>{tab.label}</button>
        ))}
      </nav>
      <ContentEditor key={current.key} contentKey={current.contentKey} defaults={current.defaults} schema={current.schema}
        intro={current.intro} info={current.info} previewUrl={current.previewUrl} saveLabel="Salvar textos" onDirtyChange={setDirty} />
    </>
  )
}
