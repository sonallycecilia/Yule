import { NavLink } from 'react-router'
import { NAV_ITEMS } from './icons.tsx'
import { cx } from './cx.ts'

/** Barra de abas fixa do app (<768px). */
export default function AppTabBar() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-linha bg-noite-elevada px-2 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]"
    >
      {NAV_ITEMS.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cx(
              'flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-rotulo',
              isActive ? 'font-semibold text-ametista' : 'font-normal text-nevoa hover:text-luar',
            )
          }
        >
          <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
