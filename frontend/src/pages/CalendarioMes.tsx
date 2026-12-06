import { useMemo, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import { DayEntriesList, entryLabel, useMonthDayEntries } from '../components/DayEntries.tsx'
import { AddItemForm, DayItemsList, itemLabel, useMonthDayItems } from '../components/DayItems.tsx'
import MoonPhase from '../components/MoonPhase.tsx'
import { cx } from '../components/cx.ts'
import { Carregando, ErroApi } from '../components/Status.tsx'
import { DayDetails, dayLabel, sameDay, useMonthEvents, type MonthEvent } from '../components/SkyMonth.tsx'
import type { DayItem, Entry, ItemSummary } from '../api/types.ts'
import { useHemisphere } from '../lib/hemisphere.ts'
import { MONTHS, WEEKDAYS_SHORT, fromIsoDate, toIsoDate, weekOfYear } from '../lib/format.ts'

/**
 * Aba Calendário: o céu do mês em grade grande. Cada dia mostra a Lua, os sabbats, as transições
 * do céu, os seus rituais, as fichas do grimório que você colocou nele e as suas entradas do diário.
 * Escolha um dia para ver o detalhe, abrir as entradas e colocar ou tirar fichas.
 * Segue a tela de referência docs/telas/calendario-{site,app}.html.
 */
export function CalendarioMes() {
  const today = useMemo(() => new Date(), [])
  const { hemisphere } = useHemisphere()
  const [{ year, month }, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const [picked, setPicked] = useState<string>(toIsoDate(today))

  const { monthIso, api, events } = useMonthEvents(year, month, hemisphere)
  const { placed, byId, itemsOn, grimoire, error: itemsError } = useMonthDayItems(monthIso)
  const diary = useMonthDayEntries(monthIso)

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
  const navButton = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-contorno text-luar hover:bg-noite-elevada'

  return (
    <main data-testid="pagina-calendario" className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 pt-8 pb-8 md:gap-8 md:px-8 md:pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-titulo md:text-display">Calendário</h1>
        {/* No celular os controles ocupam a linha toda e o nome do mês encolhe (cabe em 360px). */}
        <div className="flex w-full items-center gap-2 md:w-auto">
          <button type="button" className={navButton} aria-label="Mês anterior" onClick={() => go(-1)}>
            <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span data-testid="calendario-mes-nome" aria-live="polite" className="min-w-0 flex-1 text-center font-serif text-subtitulo md:min-w-44 md:flex-none">
            {MONTHS[month]} de {year}
          </span>
          <button type="button" className={navButton} aria-label="Próximo mês" onClick={() => go(1)}>
            <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <Button className="shrink-0" onClick={goToday} disabled={sameMonth(first, today) && picked === toIsoDate(today)}>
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
          entries={diary.entriesOn(picked)}
          entriesPending={diary.isPending}
          entriesError={diary.error}
        />

        {/* No celular a grade vai de borda a borda (sangra o px-4 do main) para os 7 quadrados de 44px
            caberem até em 360px sem rolagem lateral. Não usa Card: o p-4 dele venceria o p-2. */}
        <div className="-mx-4 flex flex-col gap-2 bg-noite-elevada p-2 md:mx-0 md:rounded-md md:p-4">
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
                  items={itemsOn(iso)}
                  entries={diary.entriesOn(iso)}
                  isToday={sameDay(date, today)}
                  isSelected={iso === picked}
                  onPick={() => setPicked(iso)}
                />
              )
            })}
          </div>
          <ErroApi error={api.error ?? itemsError ?? diary.error} />
        </div>
      </section>
    </main>
  )
}

const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()

function DayCell({
  date,
  events,
  items,
  entries,
  isToday,
  isSelected,
  onPick,
}: {
  date: Date
  events: MonthEvent[]
  items: ItemSummary[]
  entries: Entry[]
  isToday: boolean
  isSelected: boolean
  onPick: () => void
}) {
  const phase = events.find((e) => e.kind === 'fase')
  const label = [dayLabel(date), ...events.map((e) => e.title), ...items.map(itemLabel), ...entries.map(entryLabel)].join(', ')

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
      <span data-testid="calendario-marcas" className="flex h-3 items-center gap-0.5 md:hidden" aria-hidden="true">
        {phase?.moon && (
          <span data-testid="marca-lua" className="inline-flex">
            <MoonPhase illumination={phase.moon.illumination} waxing={phase.moon.waxing} size={10} surface={isSelected ? 'ametista-suave' : 'noite'} />
          </span>
        )}
        {events.some((e) => e.kind === 'sabbat') && <span data-testid="marca-sabbat" className="h-1.5 w-1.5 rounded-full bg-ouro" />}
        {(items.length > 0 || events.some((e) => e.kind === 'ritual')) && <span data-testid="marca-ametista" className="h-1.5 w-1.5 rounded-full bg-ametista" />}
        {/* Entrada do diário: anel vazado, diferente dos pontos cheios. */}
        {entries.length > 0 && <span data-testid="marca-entrada" className="h-1.5 w-1.5 rounded-full border-[1.5px] border-luar" />}
      </span>

      <span data-testid="calendario-nomes" className="hidden min-w-0 flex-col gap-1 md:flex" aria-hidden="true">
        {events.map((e) => (
          <span
            key={e.key}
            data-tipo={e.kind}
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
        {entries.map((e) => (
          <span key={e.id} data-testid="calendario-entrada" className="flex min-w-0 items-center gap-1 text-[12px] leading-4 text-luar">
            <BookOpen size={12} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{e.title}</span>
          </span>
        ))}
      </span>
    </button>
  )
}

/** O dia escolhido: o céu daquele dia, as entradas do diário e as fichas do grimório que estão nele. */
function DayPanel({
  day,
  events,
  placed,
  byId,
  grimoire,
  grimoireLoading,
  entries,
  entriesPending,
  entriesError,
}: {
  day: Date
  events: MonthEvent[]
  placed: DayItem[]
  byId: Map<string, ItemSummary>
  grimoire?: ItemSummary[]
  grimoireLoading: boolean
  entries: Entry[]
  entriesPending: boolean
  entriesError: unknown
}) {
  return (
    <Card data-testid="calendario-dia-painel" className="flex flex-col gap-4">
      {/* A semana do ano é o título do painel inteiro. */}
      <h2 data-testid="dia-semana-do-ano" className="font-serif text-subtitulo">
        Semana #{weekOfYear(day)}
      </h2>
      {/* Celular: um bloco embaixo do outro, nesta ordem. Site: duas colunas, o dia (céu e diário) à
          esquerda e o grimório (lista e formulário) à direita. */}
      <div className="grid gap-4 md:grid-cols-2 md:items-start md:gap-8">
        <div className="md:col-start-1 md:row-start-1">
          <DayDetails day={day} events={events} plain />
        </div>

        <DayEntriesList
          day={day}
          entries={entries}
          isPending={entriesPending}
          error={entriesError}
          className="md:col-start-1 md:row-start-2"
        />

        <DayItemsList placed={placed} byId={byId} className="md:col-start-2 md:row-start-1" />

        <div className="md:col-start-2 md:row-start-2">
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
        </div>
      </div>
    </Card>
  )
}
