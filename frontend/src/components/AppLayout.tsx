import { Link, Outlet, useLocation } from 'react-router'
import { Plus } from 'lucide-react'
import SiteHeader from './SiteHeader.tsx'
import AppTabBar from './AppTabBar.tsx'
import { cx } from './cx.ts'
import { isFormRoute } from './formRoutes.ts'

export default function AppLayout() {
  const { pathname } = useLocation()
  // No celular, as telas de formulário são cheias: têm a própria barra com Cancelar/Salvar.
  const fullScreen = isFormRoute(pathname)

  return (
    <div className="min-h-screen bg-noite text-luar">
      <div className="hidden md:block">
        <SiteHeader />
      </div>
      <div className={cx(!fullScreen && 'pb-28 md:pb-0')}>
        <Outlet />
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
