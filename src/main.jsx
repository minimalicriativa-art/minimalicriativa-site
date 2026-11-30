import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './fonts.css'
import './styles.css'
import { ShopProvider } from './shop.jsx'
import Layout from './Layout.jsx'
import Home from './pages/Home.jsx'
import { legalPages } from './legalPages.js'

// Desempenho: só o Início vem no pacote principal. As outras páginas são baixadas quando
// abertas (o Suspense fica no Layout).
const loadCatalog = () => import('./pages/Catalog.jsx')
const loadProduct = () => import('./pages/Product.jsx')
const Catalog = lazy(loadCatalog)
const Product = lazy(loadProduct)
const Categories = lazy(() => import('./pages/Categories.jsx'))
const CategoryPage = lazy(() => import('./pages/CategoryPage.jsx'))
const Personalized = lazy(() => import('./pages/Personalized.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const LegalPage = lazy(() => import('./pages/Legal.jsx'))

// Pré-carga do catálogo e da página de produto na primeira interação (toque, rolagem, mouse,
// tecla): não disputa banda com a primeira tela e já está pronta quando a pessoa clicar.
const prefetchEvents = ['pointerdown', 'pointermove', 'scroll', 'keydown', 'touchstart']
const prefetch = () => {
  prefetchEvents.forEach(e => window.removeEventListener(e, prefetch))
  const later = window.requestIdleCallback || (fn => setTimeout(fn, 200))
  later(() => { loadCatalog(); loadProduct() })
}
prefetchEvents.forEach(e => window.addEventListener(e, prefetch, { once: true, passive: true }))

// Painel da loja: só é baixado quando alguém abre /painel-loja.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

// Páginas do site:
//   /                     Início
//   /produtos             Catálogo completo (?categoria=, ?busca=, ?favoritos=1)
//   /produto/:slug        Página de cada produto
//   /categorias           Todas as categorias
//   /:categoria           Página de uma categoria do menu (Lembrancinhas, Canecas…)
//   /personalizados       Como funciona a personalização
//   /contato              WhatsApp, Instagram e retirada
//   /entrar               Login / criar conta (logada: Minha conta). /minha-conta abre o mesmo.
//   /politica-de-privacidade, /termos-de-uso   (links só no rodapé)
//   /painel-loja          Painel de administração (só contas admin)
// O CSS principal baixa sem travar a tela (ver vite.config.js), em paralelo com este código.
// O site só é desenhado quando ele já está aplicado, para nada aparecer sem estilo.
const cssReady = new Promise(resolve => {
  const link = document.getElementById('css-principal')
  if (!link) return resolve()
  const applied = () => [...document.styleSheets].some(sheet => sheet.href === link.href)
  if (link.rel === 'stylesheet' && applied()) return resolve()
  link.addEventListener('load', () => resolve())
  link.addEventListener('error', () => resolve())
  link.rel = 'stylesheet' // já baixado pelo preload: aplica na hora
  if (applied()) resolve()
  setTimeout(resolve, 3000) // garantia: nunca deixa o site em branco
})

cssReady.then(() => createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/painel-loja/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
        <Route path="/*" element={
          <ShopProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="produtos" element={<Catalog />} />
                <Route path="produto/:slug" element={<Product />} />
                <Route path="categorias" element={<Categories />} />
                <Route path="personalizados" element={<Personalized />} />
                <Route path="contato" element={<Contact />} />
                <Route path="entrar" element={<Login />} />
                <Route path="minha-conta" element={<Login />} />
                {legalPages.map(p => <Route key={p.path} path={p.path.slice(1)} element={<LegalPage contentKey={p.contentKey} />} />)}
                <Route path=":categoria" element={<CategoryPage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </ShopProvider>
        } />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
))
