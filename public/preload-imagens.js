// Pré-carrega o logo (fora do painel) e, no Início, a foto principal do topo.
// Arquivo separado porque a política de segurança do site (CSP) não permite script dentro do HTML.
(function () {
  var p = location.pathname, h = document.head
  if (p.indexOf('/painel-loja') === 0) return
  function pre(href, extra) {
    var l = document.createElement('link')
    l.rel = 'preload'; l.as = 'image'; l.href = href
    for (var k in extra || {}) l.setAttribute(k, extra[k])
    h.appendChild(l)
  }
  pre('/logo-minimali.webp')
  if (p === '/') pre('/catalogo/luva-natalina/01.webp', { fetchpriority: 'high' })
})()
