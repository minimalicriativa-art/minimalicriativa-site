// Configurações da loja: contato e mensagens do WhatsApp.
// Os pedidos são fechados no WhatsApp: arte, prazo e retirada são combinados na conversa.
// Estes são os valores padrão; os oficiais vêm da tabela public.store_settings
// (src/data.js copia para cá assim que carrega; a loja edita pelo painel /painel-loja).
import { formatPrice } from './products.js'

export const store = {
  whatsapp: '5585996853848', // DDI + DDD + número, só dígitos
  whatsappLabel: '(85) 99685-3848',
  instagram: 'https://www.instagram.com/minimalicriativa/',
  instagramHandle: '@minimalicriativa',
  announcement: [
    'Enviamos para Fortaleza – CE e região',
    'Produtos personalizados com carinho',
    'Atendimento pelo WhatsApp',
    'Detalhes feitos para tornar momentos especiais',
  ],
  pickupAddress: 'Rua Angela Diniz, Conj. Palmeiras, Jangurussu — Fortaleza – CE, 60870-230',
  footerText: 'Personalizados feitos com afeto para transformar pequenos detalhes em memórias que ficam.',
}

// Usa api.whatsapp.com direto: o atalho wa.me redireciona e, nesse caminho,
// o WhatsApp corrompe os emojis. Indo direto, a mensagem chega intacta.
export const whatsappLink = text => {
  const params = new URLSearchParams()
  if (store.whatsapp) params.set('phone', store.whatsapp)
  params.set('text', text)
  return `https://api.whatsapp.com/send?${params.toString().replace(/\+/g, '%20')}`
}

// Mensagem do pedido (sacola ou "Encomendar" da página do produto).
// items: [{ product, quantity, note }] · customer: { name, email, phone }
// *negrito* e _itálico_ são a formatação do próprio WhatsApp.
export const orderMessage = (items, customer = {}) => {
  const total = items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0)
  const count = items.reduce((sum, { quantity }) => sum + quantity, 0)
  const site = window.location.host || 'minimalicriativa.com.br'

  const lines = items.map(({ product, quantity, note }, index) => [
    `*${index + 1}) ${product.name}*`,
    product.digital && '• Arquivo digital',
    `• Quantidade: ${quantity}`,
    `• Valor: ${formatPrice(product.price)}${quantity > 1 ? ' cada' : ''}`,
    note && `• Personalização: _${note}_`,
    `🔗 ${site}/produto/${product.slug}`,
  ].filter(Boolean).join('\n'))

  const data = [
    customer.name && `• Nome: ${customer.name}`,
    customer.email && `• E-mail: ${customer.email}`,
    customer.phone && `• WhatsApp: ${customer.phone}`,
  ].filter(Boolean)

  return [
    'Olá, Minimali! ✨ Montei meu pedido pelo site:',
    '',
    lines.join('\n\n'),
    '',
    `💗 *Total: ${formatPrice(total)}* (${count} ${count === 1 ? 'item' : 'itens'})`,
    data.length ? `\n👤 *Meus dados*\n${data.join('\n')}` : null,
    '',
    'Podemos combinar a arte, o prazo e a retirada? 🥰',
  ].filter(line => line !== null).join('\n')
}

export const helloMessage = 'Olá, Minimali! ✨ Vim pelo site e queria tirar uma dúvida.'
