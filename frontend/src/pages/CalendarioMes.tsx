import { useId, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import Input from '../components/Input.tsx'
import MoonPhase from '../components/MoonPhase.tsx'
import { cx } from '../components/cx.ts'
import { Carregando, ErroApi } from '../components/Status.tsx'
import { DayDetails, dayLabel, sameDay, useMonthEvents, type MonthEvent } from '../components/SkyMonth.tsx'
import { useAddDayItem, useDayItems, useGrimoire, useRemoveDayItem } from '../api/queries.ts'
import type { DayItem, ItemSummary } from '../api/types.ts'
import { useHemisphere } from '../lib/hemisphere.ts'
import { MONTHS, WEEKDAYS_SHORT, fromIsoDate, toIsoDate } from '../lib/format.ts'

/**
 * Aba Calendário: o céu do mês em grade grande. Cada dia mostra a Lua, os sabbats, as transições
 * do céu, os seus rituais e as fichas do grimório que você colocou nele. Escolha um dia para ver
 * o detalhe e colocar ou tirar fichas.
 */
export function CalendarioMes() {
  const today = useMemo(() => new Date(), [])
  const { hemisphere } = useHemisphere()
  const [{ year, month }, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const [picked, setPicked] = useState<string>(toIsoDate(today))

  const { monthIso, api, events } = useMonthEvents(year, month, hemisphere)
  const dayItems = useDayItems(monthIso)
  const grimoire = useGrimoire()
  const byId = useMemo(() => new Map((grimoire.data ?? []).map((i) => [i.id, i])), [grimoire.data])
  // Fichas apagadas do grimório somem do calendário também.
  const placed = (dayItems.data ?? []).filter((d) => byId.has(d.itemId) && d.day.startsWith(monthIso))

  const go = (delta: number) => {
    const d = new Date(year, month + delta, 1)
    setShown({ year: d.getFullYear(), month: d.getMonth() })
    setPicked(toIsoDate(sameMonth(d, today) ? today : d))
  }
  const goToday = () => {
    setShown({ year: today.getFullYear(), month: today.getMonth() })
    setPicked(toIsoDate(today))
  }

  const selected = fromIsoDate(picked)
  const first = new Date(year, month, 1)
  const days = new Date(year, month + 1, 0).getDate()
  const navButton = 'flex h-11 w-11 items-center justify-center rounded-sm border border-contorno text-luar hover:bg-noite-elevada'

  return (
    <main data-testid="pagina-calendario" className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 pt-8 pb-8 md:gap-8 md:px-8 md:pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-titulo md:text-display">Calendário</h1>
        <div className="flex items-center gap-2">
          <button type="button" className={navButton} aria-label="Mês anterior" onClick={() => go(-1)}>
            <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span data-testid="calendario-mes-nome" aria-live="polite" className="min-w-44 text-center font-serif text-subtitulo">
            {MONTHS[month]} de {year}
          </span>
          <button type="button" className={navButton} aria-label="Próximo mês" onClick={() => go(1)}>
            <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <Button onClick={goToday} disabled={sameMonth(first, today) && picked === toIsoDate(today)}>
            Hoje
          </Button>
        </div>
      </div>

      {/* O dia escolhido fica em cima; a grade embaixo usa a largura toda, com quadrados 1×1. */}
      <section className="flex flex-col gap-4 md:gap-8">
        <DayPanel
          day={selected}
          events={events.filter((e) => sameDay(e.date, selected))}
          placed={placed.filter((d) => d.day === picked)}
          byId={byId}
          grimoire={grimoire.data}
          grimoireLoading={grimoire.isPending}
        />

        <Card className="flex flex-col gap-2 p-2 md:p-4">
          <div role="grid" aria-label={`${MONTHS[month]} de ${year}`} data-testid="calendario-grade" className="grid grid-cols-7 gap-1">
            {WEEKDAYS_SHORT.map((w) => (
              <span key={w} role="columnheader" className="pb-1 text-center text-corpo-pequeno text-nevoa">
                {w}
              </span>
            ))}
            {Array.from({ length: first.getDay() }, (_, i) => (
              <span key={`vazio-${i}`} aria-hidden="true" />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = new Date(year, month, i + 1)
              const iso = toIsoDate(date)
              return (
                <DayCell
                  key={iso}
                  date={date}
                  events={events.filter((e) => sameDay(e.date, date))}
                  items={placed.filter((d) => d.day === iso).map((d) => byId.get(d.itemId)!)}
                  isToday={sameDay(date, today)}
                  isSelected={iso === picked}
                  onPick={() => setPicked(iso)}
                />
              )
            })}
          </div>
          <ErroApi error={api.error ?? dayItems.error} />
        </Card>
      </section>
    </main>
  )
}

const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()

function DayCell({
  date,
  events,
  items,
  isToday,
  isSelected,
  onPick,
}: {
  date: Date
  events: MonthEvent[]
  items: ItemSummary[]
  isToday: boolean
  isSelected: boolean
  onPick: () => void
}) {
  const phase = events.find((e) => e.kind === 'fase')
  const label = [dayLabel(date), ...events.map((e) => e.title), ...items.map((i) => `${i.typeName}: ${i.name}`)].join(', ')

  return (
    <button
      type="button"
      role="gridcell"
      data-testid="calendario-quadrado"
      data-dia={toIsoDate(date)}
      data-hoje={isToday || undefined}
      aria-selected={isSelected}
      aria-label={label}
      onClick={onPick}
      className={cx(
        'flex aspect-square min-h-11 min-w-0 flex-col items-center gap-1 overflow-hidden rounded-sm p-1 text-left text-corpo-pequeno md:items-stretch md:p-2',
        isSelected ? 'bg-ametista-suave' : 'bg-noite hover:bg-ametista-suave',
        isToday && 'border border-ametista',
      )}
    >
      <span className="flex items-center justify-between gap-1">
        <span className={cx(isToday && 'font-semibold')}>{date.getDate()}</span>
        {phase?.moon && (
          <span className="hidden md:inline-flex">
            <MoonPhase illumination={phase.moon.illumination} waxing={phase.moon.waxing} size={16} surface={isSelected ? 'ametista-suave' : 'noite'} />
          </span>
        )}
      </span>

      {/* Celular: só marcas. Site: os nomes. */}
      <span className="flex h-3 items-center gap-0.5 md:hidden" aria-hidden="true">
        {phase?.moon && (
          <MoonPhase illumination={phase.moon.illumination} waxing={phase.moon.waxing} size={10} surface={isSelected ? 'ametista-suave' : 'noite'} />
        )}
        {events.some((e) => e.kind === 'sabbat') && <span className="h-1.5 w-1.5 rounded-full bg-ouro" />}
        {(items.length > 0 || events.some((e) => e.kind === 'ritual')) && <span className="h-1.5 w-1.5 rounded-full bg-ametista" />}
      </span>

      <span className="hidden min-w-0 flex-col gap-1 md:flex" aria-hidden="true">
        {events.map((e) => (
          <span
            key={e.key}
            className={cx(
              'break-words text-[12px] leading-4',
              e.kind === 'sabbat' ? 'font-semibold text-ouro' : e.kind === 'ritual' ? 'text-luar' : 'text-nevoa',
            )}
          >
            {e.short ?? e.title}
          </span>
        ))}
        {items.map((i) => (
          <span
            key={i.id}
            data-testid="calendario-ficha"
            className="truncate rounded-sm bg-noite-elevada px-1 text-[12px] leading-5 text-luar"
          >
            {i.name}
          </span>
        ))}
      </span>
    </button>
  )
}

/** O dia escolhido: o céu daquele dia e as fichas do grimório que estão nele. */
function DayPanel({
  day,
  events,
  placed,
  byId,
  grimoire,
  grimoireLoading,
}: {
  day: Date
  events: MonthEvent[]
  placed: DayItem[]
  byId: Map<string, ItemSummary>
  grimoire?: ItemSummary[]
  grimoireLoading: boolean
}) {
  const remove = useRemoveDayItem()
  return (
    <Card data-testid="calendario-dia-painel" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      <DayDetails day={day} events={events} />

      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-subtitulo">Do grimório</h2>
        {placed.length === 0 ? (
          <p className="text-corpo-pequeno text-nevoa">Nenhuma ficha neste dia ainda.</p>
        ) : (
          <ul data-testid="calendario-dia-fichas" className="flex flex-col gap-2">
            {placed.map((d) => {
              const item = byId.get(d.itemId)!
              return (
                <li key={d.id} className="flex items-start justify-between gap-2 rounded-sm bg-noite p-2">
                  <span className="flex min-w-0 flex-col">
                    <Link to={`/grimorio/${item.id}`} className="truncate font-semibold text-luar underline-offset-2 hover:underline">
                      {item.name}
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

      {grimoireLoading ? (
        <Carregando />
      ) : (
        <AddItemForm
          key={toIsoDate(day)}
          day={day}
          grimoire={grimoire ?? []}
          alreadyPlaced={new Set(placed.map((d) => d.itemId))}
        />
      )}
    </Card>
  )
}

/** Busca uma ficha do grimório e a coloca no dia, com uma nota curta opcional. */
function AddItemForm({ day, grimoire, alreadyPlaced }: { day: Date; grimoire: ItemSummary[]; alreadyPlaced: Set<string> }) {
  const add = useAddDayItem()
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<ItemSummary | null>(null)
  const [note, setNote] = useState('')
  const id = useId()

  if (grimoire.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 border-t border-linha pt-4 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:pt-0">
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
    <form data-testid="calendario-adicionar" onSubmit={submit} className="flex flex-col gap-2 border-t border-linha pt-4 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:pt-0">
      <h3 className="rotulo">Colocar uma ficha neste dia</h3>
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
