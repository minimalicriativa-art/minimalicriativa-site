import React from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../shop.jsx'
import { Instagram, WhatsApp } from '../ui.jsx'
import { helloMessage, store, whatsappLink } from '../store.js'
import { pageContent } from '../content.js'
import { legalPages } from '../legalPages.js'
import './legal.css'

// Páginas institucionais (links só no rodapé): Política de Privacidade e Termos de Uso.
// Os textos abaixo são o padrão; a loja edita em painel → Textos das páginas
// (chaves legal_privacidade e legal_termos).
//
// Formatação dos textos: linha em branco separa parágrafos; linhas começando com "- " viram lista.

export { legalPages } from '../legalPages.js'

export const privacyDefaults = {
  title: 'Política de Privacidade',
  updated: '29 de novembro de 2026',
  intro: 'Na Minimali Criativa, cuidar de você inclui cuidar dos seus dados. Esta política explica, de forma simples, quais informações coletamos, por que coletamos, com quem compartilhamos e como você pode exercer seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).',
  sections: [
    { title: 'Quais dados coletamos', text: 'Coletamos apenas o necessário para você encomendar e acompanhar a loja:\n\n- Cadastro: nome, e-mail e senha. A senha é guardada criptografada: nem a equipe da Minimali consegue vê-la.\n- Perfil (opcional): WhatsApp e foto de perfil, se você decidir informar.\n- Atividade na loja: produtos favoritos.\n- Newsletter: o e-mail que você cadastrar para receber novidades.\n- Pedido: os produtos, quantidades, valores e as ideias de personalização que vão na mensagem para o nosso WhatsApp, junto com seu nome e e-mail.\n\nNo seu próprio aparelho, o site guarda a sacola, os favoritos e o seu acesso à conta, para que você não perca nada ao voltar. Não usamos cookies de publicidade nem ferramentas de rastreamento de terceiros.' },
    { title: 'Para que usamos seus dados', text: '- Criar e manter sua conta e o seu acesso com segurança.\n- Montar e enviar o seu pedido para o WhatsApp da Minimali e combinar com você a arte, o prazo e a entrega ou retirada.\n- Salvar seus favoritos.\n- Enviar e-mails da sua conta, como redefinição de senha e avisos de segurança.\n- Enviar novidades, apenas se você se inscrever na newsletter.\n- Proteger o site contra fraudes e acessos indevidos.' },
    { title: 'Com quem compartilhamos', text: 'A Minimali não vende nem aluga seus dados. Eles passam apenas por serviços que fazem o site funcionar, todos com medidas de segurança próprias:\n\n- Supabase: banco de dados e sistema de login.\n- Hostinger: hospedagem do site.\n- Resend: envio dos e-mails da sua conta.\n- WhatsApp (Meta): quando você envia o pedido ou conversa com a gente por lá.\n\nTambém podemos compartilhar dados quando a lei ou uma autoridade exigir.' },
    { title: 'Como protegemos seus dados', text: 'O site usa conexão segura (HTTPS), senhas criptografadas e regras de acesso no banco de dados: cada pessoa vê apenas as próprias informações, e somente a equipe autorizada da Minimali acessa o painel da loja.' },
    { title: 'Por quanto tempo guardamos', text: 'Mantemos seus dados enquanto sua conta estiver ativa ou enquanto forem necessários para atender você e cumprir obrigações legais. Se você pedir a exclusão da conta, apagamos seus dados pessoais, exceto aqueles que a lei nos obriga a guardar por um período.' },
    { title: 'Seus direitos', text: 'Pela LGPD, você pode a qualquer momento:\n\n- Saber quais dados temos sobre você e pedir uma cópia.\n- Corrigir dados incompletos ou desatualizados (nome, WhatsApp e foto você mesma altera em Minha conta).\n- Pedir a exclusão da sua conta e dos seus dados.\n- Cancelar a newsletter e retirar consentimentos.\n\nPara qualquer pedido, fale com a gente pelo WhatsApp. Respondemos o quanto antes.' },
    { title: 'Mudanças nesta política', text: 'Esta política pode ser atualizada para refletir melhorias na loja ou mudanças na lei. A data da última atualização fica sempre no topo desta página.' },
  ],
}

export const termsDefaults = {
  title: 'Termos de Uso',
  updated: '29 de novembro de 2026',
  intro: 'Bem-vinda à Minimali Criativa! Estes termos explicam as regras de uso do site minimalicriativa.com.br. Ao navegar, criar uma conta ou enviar um pedido, você concorda com eles.',
  sections: [
    { title: 'Sobre a Minimali', text: 'A Minimali Criativa cria personalizados, papelaria e presentes, em produtos físicos e em arquivos digitais. O site funciona como vitrine e para montar o seu pedido; a encomenda é concluída na conversa pelo WhatsApp, onde combinamos a arte, o prazo, o pagamento e a entrega ou retirada.' },
    { title: 'Sua conta', text: '- Para enviar um pedido pelo site, é preciso ter uma conta na Minimali.\n- Use informações verdadeiras e mantenha seu e-mail atualizado: é por ele que você recupera o acesso.\n- Sua senha é pessoal. Não a compartilhe; se suspeitar de uso indevido, troque a senha em Minha conta.\n- Podemos suspender contas usadas de forma indevida ou que desrespeitem estes termos.' },
    { title: 'Pedidos, personalização e preços', text: '- O pedido enviado pelo site é uma solicitação. Ele só é confirmado depois que combinamos os detalhes e o pagamento pelo WhatsApp.\n- Os valores mostrados são a partir de: o valor final, o prazo de produção e a entrega são confirmados na conversa, conforme a personalização e a quantidade.\n- Produtos personalizados são feitos a partir das informações que você nos passa (nomes, temas, cores, mensagens). Confira tudo antes de aprovar a arte.\n- Fazemos o possível para que as fotos mostrem os produtos com fidelidade, mas as cores podem variar um pouco de acordo com a tela de cada aparelho.' },
    { title: 'Arquivos digitais', text: 'Produtos marcados como Arquivo digital são entregues como arquivo, sem envio de produto físico. O arquivo é para uso pessoal; não é permitido revender ou distribuir sem autorização.' },
    { title: 'Uso do site', text: 'Não é permitido usar o site para fins ilegais, tentar acessar áreas restritas ou contas de outras pessoas, copiar o conteúdo em massa ou prejudicar o funcionamento da loja.' },
    { title: 'Propriedade intelectual', text: 'A marca Minimali Criativa, o logotipo, as artes, as fotos, os textos e o visual do site pertencem à Minimali e não podem ser copiados ou usados sem autorização.' },
    { title: 'Links para outros sites', text: 'O site tem links para o WhatsApp, Instagram e outras redes. Esses serviços têm suas próprias regras e políticas de privacidade. O uso dos seus dados na Minimali está explicado na nossa Política de Privacidade.' },
    { title: 'Alterações e legislação', text: 'Estes termos podem ser atualizados a qualquer momento; a data da última atualização fica no topo da página. Eles seguem as leis brasileiras, em especial o Código de Defesa do Consumidor.' },
  ],
}

const defaultsFor = { legal_privacidade: privacyDefaults, legal_termos: termsDefaults }

// Texto simples → parágrafos e listas ("- " no começo da linha).
function RichText({ text }) {
  return String(text || '').split(/\n\s*\n/).map((block, i) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length && lines.every(l => l.startsWith('- '))) {
      return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>
    }
    return <p key={i}>{lines.map((l, j) => <React.Fragment key={j}>{j > 0 && <br />}{l.replace(/^- /, '• ')}</React.Fragment>)}</p>
  })
}

const slug = (text, i) => `${i + 1}-${String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

export default function LegalPage({ contentKey }) {
  const page = pageContent(contentKey, defaultsFor[contentKey])
  usePageTitle(page.title)
  const sections = (page.sections || []).filter(s => s?.title || s?.text)
  const others = legalPages.filter(p => p.contentKey !== contentKey)

  return (
    <article className="legal container">
      <header className="legal-head">
        <p className="eyebrow">Minimali Criativa · Institucional</p>
        <h1>{page.title}</h1>
        {page.updated && <p className="legal-updated">Atualizada em {page.updated}</p>}
        {page.intro && <p className="legal-intro">{page.intro}</p>}
      </header>

      {sections.length > 2 && (
        <nav className="legal-toc" aria-label="Nesta página">
          <p>Nesta página</p>
          <ol>{sections.map((s, i) => <li key={i}><a href={`#${slug(s.title, i)}`}>{s.title}</a></li>)}</ol>
        </nav>
      )}

      <div className="legal-body">
        {sections.map((s, i) => (
          <section key={i} id={slug(s.title, i)}>
            <h2>{s.title}</h2>
            <RichText text={s.text} />
          </section>
        ))}
      </div>

      <aside className="legal-contact">
        <div>
          <h2>Ficou com alguma dúvida?</h2>
          <p>Fale com a gente. Respondemos com carinho e o quanto antes.</p>
        </div>
        <div className="legal-contact-actions">
          <a className="button button-whatsapp" href={whatsappLink(helloMessage)} target="_blank" rel="noreferrer"><WhatsApp /> WhatsApp</a>
          <a className="button button-light" href={store.instagram} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>
        </div>
      </aside>

      <p className="legal-others">Veja também: {others.map((p, i) => <React.Fragment key={p.path}>{i > 0 && ' · '}<Link to={p.path}>{p.label}</Link></React.Fragment>)}</p>
    </article>
  )
}
