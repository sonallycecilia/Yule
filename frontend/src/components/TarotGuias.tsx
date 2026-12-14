import { NavLink } from 'react-router'
import { cx } from './cx.ts'

const GUIAS = [
  { to: '/tarot', label: 'Cartas' },
  { to: '/tarot/tiragens', label: 'Tiragens' },
  { to: '/tarot/diario', label: 'Diário' },
]

/** As guias da aba Tarô (Cartas, Tiragens e Diário), logo abaixo do nome da aba. */
export default function TarotGuias() {
  return (
    <nav data-testid="tarot-guias" aria-label="Seções do tarô" className="border-b border-linha">
      <ul className="flex gap-6">
        {GUIAS.map((g) => (
          <li key={g.to}>
            <NavLink
              to={g.to}
              end
              className={({ isActive }) =>
                cx(
                  '-mb-px flex min-h-11 items-center border-b-2 px-1 text-corpo-pequeno',
                  isActive ? 'border-ametista font-semibold text-luar' : 'border-transparent text-nevoa hover:text-luar',
                )
              }
            >
              {g.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
