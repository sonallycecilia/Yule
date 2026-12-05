import { Link } from 'react-router'
import Input from './Input.tsx'
import { cx } from './cx.ts'
import { GRIMOIRE_TYPES } from '../lib/codes.ts'

interface Props {
  /** slug do tipo ativo, ou null para “Todos”. */
  active: string | null
  query: string
  onQuery: (q: string) => void
}

export default function GrimorioAside({ active, query, onQuery }: Props) {
  const types = [{ slug: null, label: 'Todos' }, ...GRIMOIRE_TYPES]
  const href = (slug: string | null) => {
    const p = new URLSearchParams()
    if (slug) p.set('tipo', slug)
    if (query) p.set('q', query)
    const s = p.toString()
    return `/grimorio${s ? `?${s}` : ''}`
  }

  return (
    <aside className="flex min-w-0 flex-col gap-4 md:flex-[1_1_220px]">
      <label htmlFor="busca" className="sr-only">
        Buscar no grimório
      </label>
      <Input id="busca" type="search" placeholder="Buscar no grimório" value={query} onChange={(e) => onQuery(e.target.value)} />
      <p className="rotulo mt-2 hidden md:block">Tipos</p>
      <nav aria-label="Tipos de ficha" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0">
        {types.map((t) => {
          const on = active === t.slug
          return (
            <Link
              key={t.label}
              to={href(t.slug)}
              aria-current={on ? 'page' : undefined}
              className={cx(
                'flex min-h-11 shrink-0 items-center whitespace-nowrap px-3 text-corpo-pequeno',
                'rounded-full md:rounded-sm',
                on ? 'bg-ametista-suave font-semibold text-luar' : 'text-nevoa hover:text-luar max-md:border max-md:border-contorno',
              )}
            >
              {t.label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
