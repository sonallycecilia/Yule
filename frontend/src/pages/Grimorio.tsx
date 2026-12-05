import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import GrimorioAside from '../components/GrimorioAside.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import { cx } from '../components/cx.ts'
import { useGrimoire } from '../api/queries.ts'
import { GRIMOIRE_TYPES, typeInfo } from '../lib/codes.ts'

/** Espera a pessoa parar de digitar antes de buscar no servidor. */
function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

export default function Grimorio() {
  const [params, setParams] = useSearchParams()
  const slug = params.get('tipo')
  const q = params.get('q') ?? ''
  const type = GRIMOIRE_TYPES.find((t) => t.slug === slug)
  const search = useDebounced(q.trim())
  const list = useGrimoire({ type: type?.type, q: search || undefined })
  const items = list.data ?? []

  function setQuery(value: string) {
    const p = new URLSearchParams(params)
    if (value) p.set('q', value)
    else p.delete('q')
    setParams(p, { replace: true })
  }

  const newHref = `/grimorio/nova${type ? `?tipo=${type.slug}` : ''}`

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 pt-6 md:flex-row md:flex-wrap md:items-start md:gap-8 md:p-8">
      <div className="flex items-center justify-between md:hidden">
        <h1 className="font-serif text-titulo">Grimório</h1>
        <Button to={newHref} className="px-3">
          <Plus size={16} aria-hidden="true" />
          Nova ficha
        </Button>
      </div>
      <GrimorioAside active={type?.slug ?? null} query={q} onQuery={setQuery} />

      <main className="flex min-w-0 flex-col gap-6 md:flex-[999_1_560px]">
        <div className="hidden items-end justify-between gap-4 md:flex">
          <div>
            <p className="rotulo mb-2">Grimório</p>
            <h1 className="font-serif text-display">{type?.label ?? 'Todas as fichas'}</h1>
          </div>
          <Button to={newHref}>
            <Plus size={16} aria-hidden="true" />
            Nova ficha
          </Button>
        </div>

        {list.isPending && <Carregando />}
        <ErroApi error={list.error} />
        {list.isSuccess && (
          <p className="text-corpo-pequeno text-nevoa" aria-live="polite">
            {items.length > 0
              ? `${items.length} ${items.length === 1 ? 'ficha' : 'fichas'}`
              : q || type
                ? 'Nenhuma ficha encontrada. Tente outra palavra ou outro tipo.'
                : 'Seu grimório ainda está vazio. Comece por um cristal, uma erva ou uma carta que você usa sempre.'}
          </p>
        )}
        <div className={cx('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', list.isPlaceholderData && 'opacity-60')}>
          {items.map((item) => (
            <Link key={item.id} to={`/grimorio/${item.id}`} className="group">
              <Card as="article" className="flex h-full flex-col gap-2 transition-colors group-hover:bg-ametista-suave">
                <p className={cx('rotulo', item.type === 'ERVA' && 'text-salvia')}>{typeInfo(item.type).singular}</p>
                <h2 className="font-serif text-subtitulo text-luar">{item.name}</h2>
                {item.summary && <p className="text-corpo-pequeno text-nevoa">{item.summary}</p>}
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
