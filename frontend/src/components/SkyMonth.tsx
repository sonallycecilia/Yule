import { useId, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Eclipse, Flame, Redo2, Sparkles, Sun, Undo2, type LucideIcon } from 'lucide-react'
import Card from './Card.tsx'
import { DayEntriesList, entryLabel, useMonthDayEntries } from './DayEntries.tsx'
import { AddItemForm, DayItemsList, itemLabel, useMonthDayItems } from './DayItems.tsx'
import MoonPhase from './MoonPhase.tsx'
import { cx } from './cx.ts'
import { Carregando, ErroApi } from './Status.tsx'
import { useCalendarMonth } from '../api/queries.ts'
import type { Entry, Hemisphere, ItemSummary } from '../api/types.ts'
import { useHemisphere } from '../lib/hemisphere.ts'
import { phaseKey } from '../lib/codes.ts'
import { EVENT_SHAPE, PHASE_NAMES, getMoonInfo } from '../lib/lunar.ts'
import { skyEventsOfMonth, moonIngressOn, retrogradesOn, type SkyKind } from '../lib/sky.ts'
import { MONTHS, WEEKDAYS_SHORT, fromIsoDate, hourMinute, longDate, shortDate, toIsoDate, weekOfYear } from '../lib/format.ts'

type Kind = 'fase' | 'sabbat' | 'ritual' | SkyKind

export interface MonthEvent {
  key: string
  kind: Kind
  date: Date
  title: string
  /** Nome curto para quadrados pequenos (fases: "Lua Cheia", sem o signo). */
  short?: string
  detail?: string
  /** Sem hora: sabbats, rituais e estações dos planetas. */
  dayOnly?: boolean
  /** Desenho da lua, nas fases. */
  moon?: { illumination: number; waxing: boolean }
}

const ICONS: Record<Exclude<Kind, 'fase'>, { icon: LucideIcon; className: string }> = {
  sabbat: { icon: Sparkles, className: 'text-ouro' },
  ritual: { icon: Flame, className: 'text-ametista' },
  sol: { icon: Sun, className: 'text-luar' },
  eclipse: { icon: Eclipse, className: 'text-luar' },
  retrogrado: { icon: Undo2, className: 'text-luar' },
  direto: { icon: Redo2, className: 'text-luar' },
}

export const sameDay = (a: Date, b: Date) => toIsoDate(a) === toIsoDate(b)
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Eventos de um mês, em ordem: fases da Lua, sabbats e rituais (de GET /calendar) e as transições
 * calculadas no navegador (lib/sky.ts). Usado pela barra lateral e pela aba Calendário.
 */
export function useMonthEvents(year: number, month: number, hemisphere: Hemisphere) {
  const monthIso = `${year}-${String(month + 1).padStart(2, '0')}`
  const api = useCalendarMonth(monthIso, hemisphere)
  const sky = useMemo(() => skyEventsOfMonth(year, month), [year, month])

  const events = useMemo<MonthEvent[]>(() => {
    const data = api.data?.month === monthIso ? api.data : undefined
    const list: MonthEvent[] = sky.map((e, i) => ({ key: `ceu-${i}`, ...e }))
    for (const e of data?.moonEvents ?? []) {
      list.push({
        key: `fase-${e.at}`,
        kind: 'fase',
        date: new Date(e.at),
        title: `${e.phaseName} em ${e.signName}`,
        short: e.phaseName,
        moon: EVENT_SHAPE[phaseKey(e.phase) as keyof typeof EVENT_SHAPE],
      })
    }
    for (const s of data?.sabbats ?? []) {
      list.push({ key: `sabbat-${s.name}`, kind: 'sabbat', date: fromIsoDate(s.date), title: s.name, detail: s.description, dayOnly: true })
    }
    for (const r of data?.rituals ?? []) {
      list.push({ key: `ritual-${r.id}`, kind: 'ritual', date: fromIsoDate(r.ritualDate), title: r.name, detail: r.intention || undefined, dayOnly: true })
    }
    return list.sort((a, b) => a.date.getTime() - b.date.getTime())
  }, [api.data, monthIso, sky])
  return { monthIso, api, events }
}

/**
 * Céu do mês: grade com as datas importantes (e as fichas do grimório e as entradas do diário de cada dia,
 * os mesmos dados da aba Calendário; no dia escolhido dá para abrir as entradas e colocar e tirar fichas) e a lista, sempre aberta, das transições do céu
 * (fases da Lua, Sol mudando de signo, eclipses, planetas retrógrados), dos sabbats e dos seus rituais.
 * No site fica na barra lateral (SkySidebar, `inSidebar`: o título mostra só o mês); no celular, no fim da aba Sabbaths.
 */
export default function SkyMonth({ inSidebar = false }: { inSidebar?: boolean }) {
  const today = useMemo(() => new Date(), [])
  const { hemisphere } = useHemisphere()
  const [{ year, month }, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const { monthIso, api, events } = useMonthEvents(year, month, hemisphere)
  // As mesmas fichas da aba Calendário (GET /calendar/items + GET /grimoire).
  const { placed, byId, itemsOn, grimoire, error: itemsError } = useMonthDayItems(monthIso)
  // As mesmas entradas do diário da aba Calendário (GET /entries?from=&to=).
  const diary = useMonthDayEntries(monthIso)

  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month
  const [picked, setPicked] = useState<string | null>(null)
  // O dia escolhido só vale dentro do mês aberto; sem escolha, é hoje (no mês atual) ou nenhum.
  const selected = picked?.startsWith(monthIso) ? fromIsoDate(picked) : isCurrentMonth ? today : null

  const go = (delta: number) => {
    const d = new Date(year, month + delta, 1)
    setPicked(null)
    setShown({ year: d.getFullYear(), month: d.getMonth() })
  }

  const monthName = `${MONTHS[month]} de ${year}`
  const navButton = 'flex h-11 w-11 items-center justify-center rounded-sm border border-contorno text-luar hover:bg-noite'

  return (
    <Card data-testid="ceu-do-mes" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        {inSidebar ? (
          // Na barra lateral, o nome "Céu do mês" já está na faixa do topo; aqui fica só o mês.
          <h3 className="font-serif text-subtitulo">
            <span data-testid="ceu-mes">{capitalize(monthName)}</span>
          </h3>
        ) : (
          <h2 className="font-serif text-subtitulo">
            Céu de <span data-testid="ceu-mes">{monthName}</span>
          </h2>
        )}
        <div className="flex gap-2">
          <button type="button" className={navButton} aria-label="Mês anterior" onClick={() => go(-1)}>
            <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button type="button" className={navButton} aria-label="Próximo mês" onClick={() => go(1)}>
            <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <MonthGrid
        year={year}
        month={month}
        today={today}
        selected={selected}
        events={events}
        itemsOn={itemsOn}
        entriesOn={diary.entriesOn}
        onPick={(d) => setPicked(toIsoDate(d))}
      />
      <Legend />
      <ErroApi error={api.error ?? itemsError ?? diary.error} />

      {selected && (
        <div data-testid="ceu-dia" className="flex flex-col gap-2">
          <DayDetails day={selected} events={events.filter((e) => sameDay(e.date, selected))} />
          <DayEntriesList day={selected} entries={diary.entriesOn(toIsoDate(selected))} isPending={diary.isPending} error={diary.error} />
          <DayItemsList placed={placed.filter((d) => d.day === toIsoDate(selected))} byId={byId} />
          {grimoire.isPending ? (
            <Carregando />
          ) : (
            <AddItemForm
              key={toIsoDate(selected)}
              day={selected}
              grimoire={grimoire.data ?? []}
              alreadyPlaced={new Set(placed.filter((d) => d.day === toIsoDate(selected)).map((d) => d.itemId))}
            />
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-linha pt-4">
        <h3 className="rotulo">Transições de {MONTHS[month]}</h3>
        {api.isPending && <Carregando>Lendo o céu…</Carregando>}
        <ol data-testid="ceu-eventos" className="flex flex-col gap-2">
          {events.map((e) => (
            <li key={e.key} data-testid="ceu-evento" data-tipo={e.kind} className="flex items-start gap-2">
              <time dateTime={toIsoDate(e.date)} className="w-14 shrink-0 pt-0.5 text-corpo-pequeno text-nevoa">
                {shortDate(e.date)}
              </time>
              <EventIcon event={e} />
              <span className="flex flex-col">
                <span className="text-corpo-pequeno text-luar">{e.title}</span>
                {(e.detail || !e.dayOnly) && (
                  <span className="text-corpo-pequeno text-nevoa">
                    {[e.dayOnly ? null : hourMinute(e.date), e.detail].filter(Boolean).join(' · ')}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  )
}

export function EventIcon({ event, surface = 'noite-elevada' }: { event: MonthEvent; surface?: 'noite-elevada' | 'ametista-suave' }) {
  if (event.moon) {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
        <MoonPhase illumination={event.moon.illumination} waxing={event.moon.waxing} size={16} surface={surface} />
      </span>
    )
  }
  const { icon: Icon, className } = ICONS[event.kind as Exclude<Kind, 'fase'>]
  return <Icon size={20} strokeWidth={1.75} aria-hidden="true" className={cx('shrink-0', className)} />
}

function MonthGrid({
  year,
  month,
  today,
  selected,
  events,
  itemsOn,
  entriesOn,
  onPick,
}: {
  year: number
  month: number
  today: Date
  selected: Date | null
  events: MonthEvent[]
  itemsOn: (iso: string) => ItemSummary[]
  entriesOn: (iso: string) => Entry[]
  onPick: (d: Date) => void
}) {
  const first = new Date(year, month, 1)
  const days = new Date(year, month + 1, 0).getDate()
  const blanks = first.getDay()

  return (
    <div role="grid" aria-label={`${MONTHS[month]} de ${year}`} data-testid="calendario-mes" className="grid grid-cols-7 gap-1">
      {WEEKDAYS_SHORT.map((w) => (
        <span key={w} role="columnheader" className="pb-1 text-center text-corpo-pequeno text-nevoa">
          {w}
        </span>
      ))}
      {Array.from({ length: blanks }, (_, i) => (
        <span key={`vazio-${i}`} aria-hidden="true" />
      ))}
      {Array.from({ length: days }, (_, i) => {
        const date = new Date(year, month, i + 1)
        const own = events.filter((e) => sameDay(e.date, date))
        const items = itemsOn(toIsoDate(date))
        const entries = entriesOn(toIsoDate(date))
        const phase = own.find((e) => e.kind === 'fase')
        const isToday = sameDay(date, today)
        const isSelected = selected !== null && sameDay(date, selected)
        const label = [dayLabel(date), [...own.map((e) => e.title), ...items.map(itemLabel), ...entries.map(entryLabel)].join(', ')].filter(Boolean).join(': ')
        return (
          <button
            key={i}
            type="button"
            role="gridcell"
            data-testid="calendario-dia"
            data-dia={toIsoDate(date)}
            data-hoje={isToday || undefined}
            aria-selected={isSelected}
            aria-label={label}
            title={label}
            onClick={() => onPick(date)}
            className={cx(
              'flex min-h-11 flex-col items-center justify-start gap-0.5 rounded-sm pt-1 pb-1 text-corpo-pequeno',
              isSelected ? 'bg-ametista-suave text-luar' : 'text-luar hover:bg-noite',
              isToday && 'border border-ametista font-semibold',
            )}
          >
            <span>{i + 1}</span>
            <span className="flex h-3 items-center gap-0.5" aria-hidden="true">
              {phase?.moon && (
                <MoonPhase
                  illumination={phase.moon.illumination}
                  waxing={phase.moon.waxing}
                  size={12}
                  surface={isSelected ? 'ametista-suave' : 'noite-elevada'}
                />
              )}
              {own.some((e) => e.kind === 'sabbat') && <span className="h-1.5 w-1.5 rounded-full bg-ouro" />}
              {(items.length > 0 || own.some((e) => e.kind === 'ritual')) && (
                <span data-testid="marca-ametista" className="h-1.5 w-1.5 rounded-full bg-ametista" />
              )}
              {own.some((e) => e.kind !== 'fase' && e.kind !== 'sabbat' && e.kind !== 'ritual') && (
                <span className="h-1.5 w-1.5 rounded-full bg-luar" />
              )}
              {/* Entrada do diário: anel vazado, diferente dos pontos cheios. */}
              {entries.length > 0 && <span data-testid="marca-entrada" className="h-1.5 w-1.5 rounded-full border-[1.5px] border-luar" />}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export const dayLabel = (d: Date) => capitalize(longDate(d))

/** Legenda das marcas da grade. Fica fechada; abre e fecha com a setinha. */
function Legend() {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const dot = 'inline-block h-1.5 w-1.5 rounded-full'
  return (
    <div data-testid="ceu-legenda" className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center justify-between gap-2 rounded-sm px-2 text-corpo-pequeno text-nevoa hover:bg-noite hover:text-luar"
      >
        Legenda
        <ChevronDown
          size={20}
          strokeWidth={1.75}
          aria-hidden="true"
          className={cx('shrink-0 transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <ul id={panelId} className="flex flex-col gap-2 px-2 pt-2 pb-2 text-corpo-pequeno text-nevoa">
          <li className="flex items-center gap-2">
            <MoonPhase illumination={1} waxing size={12} /> Fase da Lua
          </li>
          <li className="flex items-center gap-2">
            <span className={cx(dot, 'bg-ouro')} /> Sabbat
          </li>
          <li className="flex items-center gap-2">
            <span className={cx(dot, 'bg-ametista')} /> Seu ritual ou ficha do grimório
          </li>
          <li className="flex items-center gap-2">
            <span className={cx(dot, 'bg-luar')} /> Sol, eclipse ou planeta
          </li>
          <li className="flex items-center gap-2">
            <span className={cx(dot, 'border-[1.5px] border-luar')} /> Entrada do diário
          </li>
        </ul>
      )}
    </div>
  )
}

/**
 * O dia escolhido na grade: a Lua daquele dia, se ela muda de signo, os retrógrados e os eventos.
 * Na barra lateral é um quadro em ametista-suave com a semana do ano acima da data.
 * `plain` (aba Calendário): cartão com borda ametista e sem a semana, que lá é o título do painel inteiro.
 */
export function DayDetails({ day, events, plain = false }: { day: Date; events: MonthEvent[]; plain?: boolean }) {
  // Hoje: a Lua de agora, como na tela Hoje. Outros dias: ao meio-dia.
  const now = new Date()
  const moon = getMoonInfo(sameDay(day, now) ? now : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12))
  const ingress = moonIngressOn(day)
  const retro = retrogradesOn(day)
  const surface = plain ? 'noite-elevada' : 'ametista-suave'

  return (
    <div data-testid="calendario-dia-detalhe" className={cx('flex flex-col gap-2', 'rounded-sm p-4', plain ? 'border border-ametista' : 'bg-ametista-suave')}>
      {plain ? (
        <h3 className="font-semibold">{dayLabel(day)}</h3>
      ) : (
        <div className="flex flex-col">
          <p data-testid="dia-semana-do-ano" className="text-rotulo text-nevoa">Semana #{weekOfYear(day)}</p>
          <p className="font-semibold">{dayLabel(day)}</p>
        </div>
      )}
      <p className="flex items-center gap-2 text-corpo-pequeno">
        <MoonPhase illumination={moon.illumination} waxing={moon.waxing} size={20} surface={surface} />
        {PHASE_NAMES[moon.phase]} em {moon.sign} · {Math.round(moon.illumination * 100)}% iluminada
      </p>
      {ingress && (
        <p className="text-corpo-pequeno">A Lua entra em {ingress.sign} às {hourMinute(ingress.date)}.</p>
      )}
      {retro.length > 0 && (
        <p className="text-corpo-pequeno">
          {retro.length === 1 ? `${retro[0]} está retrógrado.` : `${retro.slice(0, -1).join(', ')} e ${retro.at(-1)} estão retrógrados.`}
        </p>
      )}
      {events.length > 0 && (
        <ul className="flex flex-col gap-2">
          {events.map((e) => (
            <li key={e.key} className="flex items-center gap-2 text-corpo-pequeno">
              <EventIcon event={e} surface={surface} />
              <span>
                {e.title}
                {!e.dayOnly && <span className="text-nevoa"> · {hourMinute(e.date)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
