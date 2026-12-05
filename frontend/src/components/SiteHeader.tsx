import { Link, NavLink, useLocation } from 'react-router'
import { LogOut, Plus } from 'lucide-react'
import Button from './Button.tsx'
import { NAV_ITEMS } from './icons.tsx'
import { cx } from './cx.ts'
import { isFormRoute } from './formRoutes.ts'
import ThemeToggle from './ThemeToggle.tsx'
import { useAuth } from '../state/AuthContext.tsx'

/** Cabeçalho do site (≥768px). */
export default function SiteHeader() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  // Uma só ação em ouro por tela: nos formulários, “Salvar” é a ação.
  const showNew = !isFormRoute(pathname)

  return (
    <header className="border-b border-linha">
      <nav className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-8 px-8 py-4" aria-label="Principal">
        <Link to="/" className="font-serif text-[28px] font-semibold text-luar">
          Yule
        </Link>
        <div className="flex flex-auto flex-wrap gap-6 text-corpo-pequeno">
          {NAV_ITEMS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cx(isActive ? 'font-semibold text-luar' : 'text-nevoa hover:text-luar')}
            >
              {label}
            </NavLink>
          ))}
        </div>
        {showNew && (
          <Button variant="primario" to="/nova-entrada">
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            Nova entrada
          </Button>
        )}
        <div className={cx('flex gap-2', showNew && '-ml-4')}>
          <ThemeToggle />
          <Button variant="icone" aria-label={user ? `Sair (${user.displayName})` : 'Sair'} title="Sair" onClick={logout}>
            <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </nav>
    </header>
  )
}
