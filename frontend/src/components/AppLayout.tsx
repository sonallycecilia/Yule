import { Link, Outlet, useLocation } from 'react-router'
import { Plus } from 'lucide-react'
import SiteHeader from './SiteHeader.tsx'
import AppTabBar from './AppTabBar.tsx'
import { cx } from './cx.ts'
import { isFormRoute } from './formRoutes.ts'
import SkySidebar from './SkySidebar.tsx'
import { DESKTOP, useMediaQuery } from '../lib/skyPanel.ts'

export default function AppLayout() {
  const { pathname } = useLocation()
  // No celular, as telas de formulário são cheias: têm a própria barra com Cancelar/Salvar.
  const fullScreen = isFormRoute(pathname)
  const desktop = useMediaQuery(DESKTOP)

  // No site, cabeçalho e conteúdo dividem a largura com a barra lateral do céu do mês, à esquerda, que vai do topo ao fim.
  return (
    <div className="min-h-screen bg-noite text-luar md:flex md:items-start">
      {desktop && <SkySidebar />}
      <div className="min-w-0 flex-1">
        <div className="hidden md:block">
          <SiteHeader />
        </div>
        <div className={cx(!fullScreen && 'pb-28 md:pb-0')}>
          <Outlet />
        </div>
      </div>
      {!fullScreen && (
        <div className="md:hidden">
          <Link
            to="/nova-entrada"
            aria-label="Nova entrada"
            className="fixed bottom-24 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-ouro text-noite"
          >
            <Plus size={24} strokeWidth={2} aria-hidden="true" />
          </Link>
          <AppTabBar />
        </div>
      )}
    </div>
  )
}
