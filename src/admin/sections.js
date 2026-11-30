import { CircleHelp, FileText, Gift, House, LayoutDashboard, Mail, Package, PanelsTopLeft, PictureInPicture2, Settings, Star, Tags, Users, Menu } from 'lucide-react'

export const BASE = '/painel-loja'

// Todas as áreas do painel. `stage` = etapa do plano em que a tela fica pronta.
export const sections = {
  inicio:        { label: 'Início',          icon: LayoutDashboard, path: BASE,                          stage: 12, description: 'Resumo da loja e atalhos.' },
  produtos:      { label: 'Produtos',        icon: Package,         path: `${BASE}/produtos`,            stage: 4,  description: 'Cadastrar, editar e organizar as peças.' },
  categorias:    { label: 'Categorias',      icon: Tags,            path: `${BASE}/categorias`,          stage: 7,  description: 'Coleções, tipos de peça e cards.' },
  paginaInicial: { label: 'Página inicial',  icon: House,           path: `${BASE}/pagina-inicial`,      stage: 9,  description: 'Banner, vitrine e textos do Início.' },
  menuSite:      { label: 'Menu do site',    icon: Menu,            path: `${BASE}/menu-do-site`,        stage: 11, description: 'Nomes das páginas no menu.' },
  paginas:       { label: 'Textos das páginas', icon: FileText,     path: `${BASE}/paginas`,             stage: 10, description: 'Sobre, catálogo, promoções e avisos.' },
  clientes:      { label: 'Clientes',        icon: Users,           path: `${BASE}/clientes`,            stage: 12, description: 'Contas e WhatsApp das clientes.' },
  newsletter:    { label: 'Newsletter',      icon: Mail,            path: `${BASE}/newsletter`,          stage: 12, description: 'E-mails inscritos no rodapé.' },
  aparencia:     { label: 'Logo e rodapé',   icon: PanelsTopLeft,   path: `${BASE}/logo-e-rodape`,       stage: 11, description: 'Logo, rodapé e redes sociais.' },
  configuracoes: { label: 'Configurações',   icon: Settings,        path: `${BASE}/configuracoes`,       stage: 11, description: 'WhatsApp, Instagram e parcelas.' },
  ajuda:         { label: 'Ajuda',           icon: CircleHelp,      path: `${BASE}/ajuda`,               stage: 13, description: 'Guia rápido do painel.' },
}

// Configurações fica fixo no rodapé do menu (ver AdminApp).
export const navGroups = [
  { label: null,       items: ['inicio'] },
  { label: 'Loja',     items: ['produtos', 'categorias'] },
  { label: 'Site',     items: ['paginaInicial', 'menuSite', 'paginas', 'aparencia'] },
  { label: 'Clientes', items: ['clientes', 'newsletter'] }, // Avaliações saiu do site em 22/11 (área guardada para o futuro)
]
