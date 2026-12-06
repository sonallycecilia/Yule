import { useMemo } from 'react'
import { Link } from 'react-router'
import { BookOpen } from 'lucide-react'
import Button from './Button.tsx'
import { cx } from './cx.ts'
import { Carregando, ErroApi } from './Status.tsx'
import { useEntriesBetween } from '../api/queries.ts'
import type { Entry } from '../api/types.ts'
import { moodLabel } from '../lib/codes.ts'
import { hourMinute, toIsoDate } from '../lib/format.ts'

/**
 * Entradas do diário de um mês (`AAAA-MM`), agrupadas pelo dia local de cada uma.
 * GET /entries?from=&to= converte as datas no fuso do servidor; por isso pede um dia a mais em cada
 * ponta e decide o dia aqui, pela hora local da entrada. Assim nada some nem muda de dia por causa do fuso.
 */
export function useMonthDayEntries(monthIso: string) {
  const [year, month] = monthIso.split('-').map(Number)
  const from = toIsoDate(new Date(year, month - 1, 0))
  const to = toIsoDate(new Date(year, month, 1))
  const query = useEntriesBetween(from, to)

  const byDay = useMemo(() => {
    const map = new Map<string, Entry[]>()
    for (const e of query.data ?? []) {
      const day = toIsoDate(new Date(e.entryDate))
      if (!day.startsWith(monthIso)) continue
      map.set(day, [...(map.get(day) ?? []), e])
    }
    // Dentro do dia, na ordem do relógio.
    for (const list of map.values()) list.sort((a, b) => a.entryDate.localeCompare(b.entryDate))
    return map
  }, [query.data, monthIso])

  /** As entradas de um dia (`AAAA-MM-DD`). */
  const entriesOn = (iso: string) => byDay.get(iso) ?? []
  return { entriesOn, isPending: query.isPending, error: query.error }
}

/** Texto de uma entrada no aria-label de um dia. */
export const entryLabel = (e: Entry) => `Entrada do diário: ${e.title}`

/** "Do diário": as entradas de um dia, com link para cada uma, e o atalho para escrever sobre o dia. */
export function DayEntriesList({
  day,
  entries,
  isPending,
  error,
  className,
}: {
  day: Date
  entries: Entry[]
  isPending: boolean
  error: unknown
  className?: string
}) {
  return (
    <div className={cx('flex flex-col gap-2 rounded-sm border border-ametista p-4', className)}>
      <h3 className="font-semibold">Do diário</h3>
      {isPending ? (
        <Carregando />
      ) : error ? null : entries.length === 0 ? (
        <p className="text-corpo-pequeno text-nevoa">Nenhuma entrada neste dia.</p>
      ) : (
        <ul data-testid="calendario-dia-entradas" className="flex flex-col gap-2">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-col rounded-sm bg-noite p-2">
              {/* min-h-11: o título é o alvo de toque para abrir a entrada */}
              <Link
                to={`/diario/${e.id}`}
                className="flex min-h-11 min-w-0 items-center font-semibold text-luar underline-offset-2 hover:underline"
              >
                <span className="truncate">{e.title}</span>
              </Link>
              <span className="text-corpo-pequeno text-nevoa">
                {[hourMinute(new Date(e.entryDate)), e.mood && moodLabel(e.mood)].filter(Boolean).join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
      <ErroApi error={error} />
      <Button to={`/nova-entrada?data=${toIsoDate(day)}`} className="self-start">
        <BookOpen size={16} strokeWidth={1.75} aria-hidden="true" />
        Escrever sobre este dia
      </Button>
    </div>
  )
}
