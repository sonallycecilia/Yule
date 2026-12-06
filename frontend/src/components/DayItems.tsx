import { useId, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { X } from 'lucide-react'
import Button from './Button.tsx'
import Input from './Input.tsx'
import { cx } from './cx.ts'
import { ErroApi } from './Status.tsx'
import { useAddDayItem, useDayItems, useGrimoire, useRemoveDayItem } from '../api/queries.ts'
import type { DayItem, ItemSummary } from '../api/types.ts'
import { toIsoDate } from '../lib/format.ts'

/**
 * Fichas do grimório colocadas nos dias de um mês: GET /calendar/items?month= com os nomes vindos de
 * GET /grimoire. Usado pela aba Calendário e pelo Céu do mês (barra lateral), que assim mostram os mesmos dados.
 */
export function useMonthDayItems(monthIso: string) {
  const dayItems = useDayItems(monthIso)
  const grimoire = useGrimoire()
  const byId = useMemo(() => new Map((grimoire.data ?? []).map((i) => [i.id, i])), [grimoire.data])
  // Fichas apagadas do grimório somem do calendário também.
  const placed = (dayItems.data ?? []).filter((d) => byId.has(d.itemId) && d.day.startsWith(monthIso))
  /** As fichas de um dia (`yyyy-mm-dd`), já com nome e tipo. */
  const itemsOn = (iso: string) => placed.filter((d) => d.day === iso).map((d) => byId.get(d.itemId)!)
  return { placed, byId, itemsOn, grimoire, error: dayItems.error }
}

/** Texto de uma ficha no aria-label de um dia. */
export const itemLabel = (i: ItemSummary) => `${i.typeName}: ${i.name}`

/** "Do grimório": as fichas de um dia, com link e botão para tirar. */
export function DayItemsList({ placed, byId, className }: { placed: DayItem[]; byId: Map<string, ItemSummary>; className?: string }) {
  const remove = useRemoveDayItem()
  return (
    <div className={cx('flex flex-col gap-2 rounded-sm border border-ametista p-4', className)}>
      <h3 className="font-semibold">Do grimório</h3>
      {placed.length === 0 ? (
        <p className="text-corpo-pequeno text-nevoa">Nenhuma ficha neste dia ainda.</p>
      ) : (
        <ul data-testid="calendario-dia-fichas" className="flex flex-col gap-2">
          {placed.map((d) => {
            const item = byId.get(d.itemId)!
            return (
              <li key={d.id} className="flex items-start justify-between gap-2 rounded-sm bg-noite p-2">
                <span className="flex min-w-0 flex-col">
                  {/* min-h-11: o nome é o alvo de toque para abrir a ficha */}
                  <Link
                    to={`/grimorio/${item.id}`}
                    className="flex min-h-11 min-w-0 items-center font-semibold text-luar underline-offset-2 hover:underline"
                  >
                    <span className="truncate">{item.name}</span>
                  </Link>
                  <span className="text-corpo-pequeno text-nevoa">{item.typeName}</span>
                  {d.note && <span className="text-corpo-pequeno">{d.note}</span>}
                </span>
                <button
                  type="button"
                  aria-label={`Tirar ${item.name} deste dia`}
                  title="Tirar deste dia"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(d.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-nevoa hover:bg-noite-elevada hover:text-luar"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <ErroApi error={remove.error} />
    </div>
  )
}

/** Busca uma ficha do grimório e a coloca no dia, com uma nota curta opcional. */
export function AddItemForm({
  day,
  grimoire,
  alreadyPlaced,
  className,
}: {
  day: Date
  grimoire: ItemSummary[]
  alreadyPlaced: Set<string>
  className?: string
}) {
  const add = useAddDayItem()
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<ItemSummary | null>(null)
  const [note, setNote] = useState('')
  const id = useId()

  if (grimoire.length === 0) {
    return (
      <div className={cx('flex flex-col items-start gap-2 rounded-sm border border-ametista p-4', className)}>
        <p className="text-corpo-pequeno text-nevoa">Seu grimório ainda está vazio. Crie uma ficha para poder colocá-la nos dias.</p>
        <Button to="/grimorio/nova">Criar a primeira ficha</Button>
      </div>
    )
  }

  const q = query.trim().toLocaleLowerCase('pt-BR')
  const matches = grimoire
    .filter((i) => !alreadyPlaced.has(i.id) && (!q || i.name.toLocaleLowerCase('pt-BR').includes(q) || i.typeName.toLocaleLowerCase('pt-BR').includes(q)))
    .slice(0, 6)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!chosen) return
    add.mutate(
      { day: toIsoDate(day), itemId: chosen.id, note: note.trim() },
      {
        onSuccess: () => {
          setChosen(null)
          setQuery('')
          setNote('')
        },
      },
    )
  }

  return (
    <form data-testid="calendario-adicionar" onSubmit={submit} className={cx('flex flex-col gap-2 rounded-sm border border-ametista p-4', className)}>
      <h3 className="font-semibold">Colocar uma ficha neste dia</h3>
      {chosen ? (
        <div className="flex items-center justify-between gap-2 rounded-sm bg-noite p-2">
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-semibold">{chosen.name}</span>
            <span className="text-corpo-pequeno text-nevoa">{chosen.typeName}</span>
          </span>
          <Button onClick={() => setChosen(null)}>Trocar</Button>
        </div>
      ) : (
        <>
          <label htmlFor={`${id}-busca`} className="sr-only">
            Buscar no grimório
          </label>
          <Input
            id={`${id}-busca`}
            data-testid="calendario-busca"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar no grimório…"
            className="w-full"
          />
          {matches.length === 0 ? (
            <p className="text-corpo-pequeno text-nevoa">Nenhuma ficha encontrada.</p>
          ) : (
            <ul className="flex flex-col">
              {matches.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    data-testid="calendario-opcao"
                    onClick={() => setChosen(i)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-sm px-2 text-left text-corpo-pequeno hover:bg-noite"
                  >
                    <span className="truncate">{i.name}</span>
                    <span className="shrink-0 text-nevoa">{i.typeName}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {chosen && (
        <>
          <label htmlFor={`${id}-nota`} className="text-corpo-pequeno text-nevoa">
            Nota (opcional)
          </label>
          <Input
            id={`${id}-nota`}
            data-testid="calendario-nota"
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex.: usar no banho da lua cheia"
            className="w-full"
          />
          <Button type="submit" data-testid="calendario-colocar" disabled={add.isPending}>
            Colocar no dia
          </Button>
        </>
      )}
      <ErroApi error={add.error} />
    </form>
  )
}
