import { useEffect, useId, useMemo, useState } from 'react'
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Flame, Gem, NotebookPen, PenLine } from 'lucide-react'
import { Link } from 'react-router'
import Button from '../components/Button.tsx'
import Textarea from '../components/Textarea.tsx'
import Card from '../components/Card.tsx'
import Tag from '../components/Tag.tsx'
import SkyMonth from '../components/SkyMonth.tsx'
import { DESKTOP, useMediaQuery } from '../lib/skyPanel.ts'
import { cx } from '../components/cx.ts'
import { Carregando, ErroApi } from '../components/Status.tsx'
import { useDeleteSabbatNote, useSabbatContent, useSabbatNotes, useSabbats, useSaveSabbatNote } from '../api/queries.ts'
import type { Correspondence, Hemisphere, Sabbat, SabbatContent } from '../api/types.ts'
import { useHemisphere } from '../lib/hemisphere.ts'
import { countdown, dayMonth, daysBetween, fromIsoDate, shortDate, toIsoDate } from '../lib/format.ts'

// Os data-testid seguem a tela de referência (docs/telas/roda-do-ano-*.html):
// os testes em tests/telas rodam contra as duas.

/** Ordem dos sabbats na roda, a partir de Yule no topo, no sentido horário. Vale para os dois hemisférios. */
const WHEEL = ['Yule', 'Imbolc', 'Ostara', 'Beltane', 'Litha', 'Lughnasadh', 'Mabon', 'Samhain']

const HEMISPHERE_NAME: Record<Hemisphere, string> = { SUL: 'sul', NORTE: 'norte' }

export function Calendario() {
  const today = useMemo(() => new Date(), [])
  const todayIso = toIsoDate(today)
  const currentYear = today.getFullYear()
  const [year, setYear] = useState(currentYear)
  // No site, o céu do mês fica na barra lateral (AppLayout); no celular, no fim desta página.
  const desktop = useMediaQuery(DESKTOP)
  const { hemisphere, setHemisphere } = useHemisphere()

  const shown = useSabbats(year, hemisphere)
  // O próximo sabbat é sempre a partir de hoje, qualquer que seja o ano aberto.
  const thisYear = useSabbats(currentYear, hemisphere)
  const nextYear = useSabbats(currentYear + 1, hemisphere)
  const next = [...(thisYear.data ?? []), ...(nextYear.data ?? [])].find((s) => s.date >= todayIso)

  const sabbats = shown.data ?? []
  const isCurrentYear = year === currentYear
  const nextInView = next && next.date.startsWith(String(year)) ? next.name : undefined

  // Qual sabbat está aberto na lista (um por vez). Fica aqui para o atalho "Anotar sobre…" poder abrir um.
  const [open, setOpen] = useState<string | null>(null)
  const [scrollTo, setScrollTo] = useState<string | null>(null)
  useEffect(() => {
    if (!scrollTo || !shown.isSuccess) return
    const row = document.querySelector<HTMLElement>(`[data-testid="lista-sabbats"] [data-sabbat="${scrollTo}"]`)
    if (!row) return
    row.scrollIntoView({ behavior: 'smooth', block: 'start' })
    row.querySelector<HTMLElement>('[data-testid="sabbat-abrir"]')?.focus({ preventScroll: true })
    setScrollTo(null)
  }, [scrollTo, shown.isSuccess, year])

  const noteAboutNext = () => {
    if (!next) return
    setYear(Number(next.date.slice(0, 4)))
    setOpen(next.name)
    setScrollTo(next.name)
  }

  return (
    <main
      data-testid="pagina-roda-do-ano"
      data-hoje={todayIso}
      className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 pt-8 pb-8 md:gap-8 md:px-8 md:pb-16"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-titulo md:text-display">Roda do Ano</h1>
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-start">
          <YearPicker year={year} onChange={setYear} />
          <HemispherePicker value={hemisphere} onChange={setHemisphere} />
        </div>
      </div>

      {/* Celular: próximo sabbat, roda, lista, atalhos, céu do mês. Site: lista e atalhos à esquerda; próximo sabbat
          e roda à direita. Com a lista fechada, a coluna da direita estica até o fim dos atalhos (o card da roda
          absorve a sobra); com um sabbat aberto, ela volta ao tamanho natural, para a roda não boiar num card enorme. */}
      <section className="grid gap-4 md:grid-cols-2 md:items-start md:gap-8">
        <div
          className={cx(
            'flex flex-col gap-4 md:col-start-2 md:row-start-1 md:gap-8',
            open === null && 'md:self-stretch',
          )}
        >
          <NextSabbat sabbat={next} today={today} loading={thisYear.isPending || nextYear.isPending} error={thisYear.error ?? nextYear.error} />
          <Card className="flex flex-1 flex-col items-center justify-center md:p-8">
            {shown.isPending && <Carregando className="py-8">Calculando a roda…</Carregando>}
            <ErroApi error={shown.error} className="py-8" />
            {shown.isSuccess && (
              <Wheel
                sabbats={sabbats}
                year={year}
                hemisphere={hemisphere}
                today={isCurrentYear ? today : undefined}
                next={nextInView}
              />
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4 md:col-start-1 md:row-start-1 md:gap-8">
          {shown.isSuccess && (
            <Card className="flex flex-col gap-2">
              <h2 className="ml-4 font-serif text-subtitulo">Sabbats de {year}</h2>
              <SabbatList
                sabbats={sabbats}
                nextInView={nextInView}
                pastBefore={isCurrentYear ? todayIso : undefined}
                open={open}
                onToggle={(name) => setOpen(open === name ? null : name)}
              />
            </Card>
          )}
          <QuickActions next={next?.name} onNoteAboutNext={noteAboutNext} />
        </div>

        {!desktop && <SkyMonth />}
      </section>
    </main>
  )
}

/** Lista do ano. Cada linha abre (uma por vez) o significado e as correspondências do sabbat. */
function SabbatList({
  sabbats,
  nextInView,
  pastBefore,
  open,
  onToggle,
}: {
  sabbats: Sabbat[]
  nextInView?: string
  pastBefore?: string
  open: string | null
  onToggle: (name: string) => void
}) {
  const baseId = useId()
  return (
    <ol data-testid="lista-sabbats" className="flex flex-col">
      {sabbats.map((s) => {
        const isNext = s.name === nextInView
        const past = pastBefore !== undefined && s.date < pastBefore
        const expanded = open === s.name
        const panelId = `${baseId}-${s.name}`
        return (
          <li
            key={s.name}
            data-sabbat={s.name}
            data-proximo={isNext || undefined}
            data-aberto={expanded || undefined}
            className={cx('rounded-sm', isNext && 'bg-ametista-suave')}
          >
            <button
              type="button"
              data-testid="sabbat-abrir"
              aria-expanded={expanded}
              aria-controls={expanded ? panelId : undefined}
              onClick={() => onToggle(s.name)}
              className={cx(
                'flex min-h-11 w-full items-center justify-between gap-4 rounded-sm px-4 py-2 text-left',
                !isNext && 'hover:bg-ametista-suave',
              )}
            >
              <span>
                <span className="block font-semibold">{s.name}</span>
                <span className="block text-corpo-pequeno text-nevoa">{s.description}</span>
              </span>
              <span className="flex items-center gap-2">
                <time
                  dateTime={s.date}
                  className={cx(
                    'whitespace-nowrap text-corpo-pequeno',
                    isNext ? 'font-semibold text-luar' : past ? 'text-nevoa' : 'text-luar',
                  )}
                >
                  <span className="md:hidden">{shortDate(fromIsoDate(s.date))}</span>
                  <span className="hidden md:inline">{dayMonth(fromIsoDate(s.date))}</span>
                </time>
                <ChevronDown
                  size={20}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className={cx('shrink-0 text-nevoa transition-transform', expanded && 'rotate-180')}
                />
              </span>
            </button>
            {/* Só entra no DOM quando aberto: o texto cita outros sabbats e não deve confundir a linha fechada. */}
            {expanded && <SabbatDetails id={panelId} name={s.name} />}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * Atalhos para registrar algo sem sair da roda. Todos secundários: a ação em ouro da tela
 * continua sendo a "Nova entrada" do cabeçalho.
 */
function QuickActions({ next, onNoteAboutNext }: { next?: string; onNoteAboutNext: () => void }) {
  const tile =
    'flex min-h-11 items-center gap-2 rounded-sm border border-contorno px-4 py-2 text-left text-corpo-pequeno font-semibold text-luar hover:bg-ametista-suave'
  const icon = { size: 20, strokeWidth: 1.75, 'aria-hidden': true, className: 'shrink-0 text-ametista' } as const
  return (
    <Card data-testid="atalhos" className="flex flex-col gap-4">
      <h2 className="font-serif text-subtitulo">Atalhos</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        <li>
          <Link to="/nova-entrada" data-testid="atalho-entrada" className={tile}>
            <BookOpen {...icon} />
            Escrever no diário
          </Link>
        </li>
        <li>
          <Link to="/grimorio/nova" data-testid="atalho-ficha" className={tile}>
            <Gem {...icon} />
            Nova ficha no grimório
          </Link>
        </li>
        <li>
          <Link to="/grimorio/nova?tipo=rituais" data-testid="atalho-ritual" className={tile}>
            <Flame {...icon} />
            Registrar um ritual
          </Link>
        </li>
        {next && (
          <li>
            <button type="button" data-testid="atalho-nota-sabbat" onClick={onNoteAboutNext} className={cx(tile, 'w-full')}>
              <NotebookPen {...icon} />
              Anotar sobre {next}
            </button>
          </li>
        )}
      </ul>
    </Card>
  )
}

const CATEGORIES: { key: 'colors' | 'herbs' | 'crystals' | 'symbols'; label: string }[] = [
  { key: 'colors', label: 'Cores' },
  { key: 'herbs', label: 'Ervas' },
  { key: 'crystals', label: 'Cristais' },
  { key: 'symbols', label: 'Símbolos' },
]

function SabbatDetails({ id, name }: { id: string; name: string }) {
  const content = useSabbatContent()
  const c: SabbatContent | undefined = content.data?.find((x) => x.name === name)
  return (
    <div id={id} data-testid="sabbat-conteudo" className="flex flex-col gap-4 px-4 pt-2 pb-4 text-justify hyphens-auto">
      {content.isPending && <Carregando>Abrindo o grimório…</Carregando>}
      <ErroApi error={content.error} />
      {content.isSuccess && !c && <p className="text-corpo-pequeno text-nevoa">O texto deste sabbat ainda não foi escrito.</p>}
      {c && (
        <>
          <div className="flex flex-col gap-2">
            <p className="text-corpo-pequeno text-nevoa">Também chamado: {c.alsoCalled.join(', ')}</p>
            <ul aria-label="Temas" className="flex flex-wrap gap-2">
              {c.themes.map((t) => (
                <li key={t}>
                  <Tag tone="destaque">{t}</Tag>
                </li>
              ))}
            </ul>
          </div>

          <div data-testid="sabbat-significado" className="flex flex-col gap-2">
            {c.meaning.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="font-serif text-subtitulo">Correspondências</h3>
            {CATEGORIES.map(({ key, label }) => (
              <div key={key} data-testid={`sabbat-${key}`} className="flex flex-col gap-2">
                <p className="rotulo">{label}</p>
                <p className="text-corpo-pequeno">
                  {c[key].map((item, i) => (
                    <span key={item.name}>
                      {i > 0 && ', '}
                      <CorrespondenceText item={item} />
                    </span>
                  ))}
                </p>
              </div>
            ))}
            <div data-testid="sabbat-practices" className="flex flex-col gap-2">
              <p className="rotulo">Práticas</p>
              <ul className="flex list-disc flex-col gap-2 pl-4 text-corpo-pequeno">
                {c.practices.map((item) => (
                  <li key={item.name}>
                    <CorrespondenceText item={item} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="rotulo">Para o diário</p>
            <p className="font-serif text-subtitulo">{c.journalPrompt}</p>
          </div>

          <SabbatNoteEditor sabbat={c.name} />
        </>
      )}
    </div>
  )
}

/** "Minhas percepções": a nota pessoal da conta sobre o sabbat, ao lado do texto base (que não muda). */
function SabbatNoteEditor({ sabbat }: { sabbat: string }) {
  const notes = useSabbatNotes()
  const save = useSaveSabbatNote()
  const remove = useDeleteSabbatNote()
  const note = notes.data?.find((n) => n.sabbat === sabbat)
  const [draft, setDraft] = useState<string | null>(null) // null = sem editar
  const [confirming, setConfirming] = useState(false)
  const fieldId = useId()

  const startEditing = () => {
    save.reset()
    setDraft(note?.text ?? '')
  }

  return (
    <section data-testid="sabbat-nota" aria-labelledby={`${fieldId}-titulo`} className="flex flex-col gap-2 border-t border-linha pt-4">
      <h3 id={`${fieldId}-titulo`} className="font-serif text-subtitulo">Minhas percepções</h3>
      {notes.isPending && <Carregando />}
      <ErroApi error={notes.error} />

      {notes.isSuccess && draft === null && (
        <>
          {note ? (
            <p data-testid="sabbat-nota-texto" className="whitespace-pre-wrap">{note.text}</p>
          ) : (
            <p className="text-corpo-pequeno text-nevoa">Anote aqui o que este sabbat desperta em você.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button data-testid="sabbat-nota-editar" onClick={startEditing}>
              <PenLine size={16} strokeWidth={1.75} aria-hidden="true" />
              {note ? 'Editar nota' : 'Adicionar nota'}
            </Button>
            {note &&
              (confirming ? (
                <>
                  <span className="text-corpo-pequeno text-nevoa">Apagar esta nota de vez?</span>
                  <Button
                    className="border-brasa text-brasa"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(sabbat, { onSuccess: () => setConfirming(false) })}
                  >
                    Sim, apagar
                  </Button>
                  <Button onClick={() => setConfirming(false)}>Manter</Button>
                </>
              ) : (
                <Button onClick={() => setConfirming(true)}>Apagar nota</Button>
              ))}
          </div>
          <ErroApi error={remove.error} />
        </>
      )}

      {draft !== null && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!draft.trim()) return
            save.mutate({ sabbat, text: draft }, { onSuccess: () => setDraft(null) })
          }}
        >
          <label htmlFor={fieldId} className="rotulo">Sua nota sobre {sabbat}</label>
          <Textarea
            id={fieldId}
            data-testid="sabbat-nota-campo"
            surface="noite"
            rows={5}
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="O que você sentiu, fez ou percebeu neste sabbat…"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" data-testid="sabbat-nota-salvar" disabled={save.isPending || !draft.trim()}>
              Salvar nota
            </Button>
            <Button onClick={() => setDraft(null)}>Cancelar</Button>
          </div>
          <ErroApi error={save.error} />
        </form>
      )}
    </section>
  )
}

function CorrespondenceText({ item }: { item: Correspondence }) {
  return (
    <>
      {item.name}
      {item.note && <span className="text-nevoa"> ({item.note})</span>}
    </>
  )
}

function YearPicker({ year, onChange }: { year: number; onChange: (y: number) => void }) {
  const button = 'flex h-11 w-11 items-center justify-center rounded-sm border border-contorno text-luar hover:bg-noite-elevada'
  return (
    <div data-testid="seletor-ano" role="group" aria-label="Ano" className="flex items-center gap-2">
      <button type="button" className={button} aria-label="Ano anterior" onClick={() => onChange(year - 1)}>
        <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <span data-testid="ano-atual" aria-live="polite" className="min-w-14 text-center font-serif text-subtitulo">
        {year}
      </span>
      <button type="button" className={button} aria-label="Próximo ano" onClick={() => onChange(year + 1)}>
        <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  )
}

function HemispherePicker({ value, onChange }: { value: Hemisphere; onChange: (h: Hemisphere) => void }) {
  const options: { value: Hemisphere; label: string }[] = [
    { value: 'SUL', label: 'Sul' },
    { value: 'NORTE', label: 'Norte' },
  ]
  return (
    <div
      data-testid="seletor-hemisferio"
      role="radiogroup"
      aria-label="Hemisfério"
      className="inline-flex overflow-hidden rounded-sm border border-contorno"
    >
      {options.map((o) => {
        const checked = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(o.value)}
            className={cx(
              'min-h-11 px-4 text-corpo-pequeno font-semibold',
              checked ? 'bg-ametista text-noite' : 'text-nevoa hover:text-luar',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

function NextSabbat({
  sabbat,
  today,
  loading,
  error,
}: {
  sabbat?: Sabbat
  today: Date
  loading: boolean
  error: unknown
}) {
  if (loading) return <Carregando />
  if (error) return <ErroApi error={error} />
  if (!sabbat) return null
  const date = fromIsoDate(sabbat.date)
  return (
    <Card data-testid="proximo-sabbat" className="flex flex-col gap-2">
      <p className="rotulo">Próximo sabbat</p>
      <p data-testid="proximo-sabbat-nome" className="font-serif text-titulo text-ouro">
        {sabbat.name}
      </p>
      <p className="text-corpo-pequeno">
        {sabbat.description} · <time dateTime={sabbat.date}>{dayMonth(date)}</time>
      </p>
      <p data-testid="contagem" className="text-corpo-pequeno text-nevoa">
        {countdown(daysBetween(today, date))}
      </p>
    </Card>
  )
}

// ——— A roda ———

const C = 180 // centro
const R = 120 // raio do círculo

/** Ponto no círculo de raio `r`, a `deg` graus do topo, no sentido horário. */
function point(r: number, deg: number) {
  const a = (deg * Math.PI) / 180
  return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) }
}

/** Onde fica o nome de cada sabbat, por fora do círculo (mesma ordem de WHEEL). */
const LABELS: { x: number; y: number; anchor: 'start' | 'middle' | 'end' }[] = [
  { x: 180, y: 36, anchor: 'middle' },
  { x: 287, y: 76, anchor: 'middle' },
  { x: 312, y: 185, anchor: 'start' },
  { x: 290, y: 296, anchor: 'middle' },
  { x: 180, y: 334, anchor: 'middle' },
  { x: 66, y: 296, anchor: 'middle' },
  { x: 48, y: 185, anchor: 'end' },
  { x: 73, y: 76, anchor: 'middle' },
]

/**
 * Posição de hoje na roda, em graus a partir de Yule. Fica entre os dois sabbats vizinhos,
 * proporcional aos dias. Antes do primeiro ou depois do último sabbat do ano, o vizinho que falta
 * é o mesmo sabbat um ano antes ou depois (365 dias; erra no máximo um dia nos solares).
 */
function todayAngle(sabbats: Sabbat[], today: Date): number {
  const dated = sabbats.map((s) => ({ name: s.name, date: fromIsoDate(s.date) }))
  const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
  const after = dated.findIndex((s) => daysBetween(today, s.date) > 0)
  const prev = after === 0 ? { ...dated[dated.length - 1], date: shift(dated[dated.length - 1].date, -365) }
    : after === -1 ? dated[dated.length - 1] : dated[after - 1]
  const next = after === -1 ? { ...dated[0], date: shift(dated[0].date, 365) } : dated[after]
  const span = daysBetween(prev.date, next.date)
  const fraction = span > 0 ? daysBetween(prev.date, today) / span : 0
  return WHEEL.indexOf(prev.name) * 45 + fraction * 45
}

/**
 * O caminho inverso de todayAngle: o dia que fica num ponto da roda. Entre dois sabbats vizinhos,
 * os dias se distribuem por igual. Só o dia e o mês importam; o ano pode sair trocado.
 */
function dateAtAngle(sabbats: Sabbat[], deg: number): Date {
  const dateOf = (name: string) => fromIsoDate(sabbats.find((s) => s.name === name)!.date)
  const i = Math.min(Math.floor(deg / 45), 7)
  const from = dateOf(WHEEL[i])
  let to = dateOf(WHEEL[(i + 1) % 8])
  if (to <= from) to = new Date(to.getFullYear() + 1, to.getMonth(), to.getDate())
  const days = Math.round(((deg - i * 45) / 45) * daysBetween(from, to))
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + days)
}

/** Ângulo (graus a partir do topo, sentido horário) do ponteiro sobre a roda, ou null perto do centro. */
function pointerAngle(svg: SVGSVGElement, clientX: number, clientY: number): number | null {
  const ctm = svg.getScreenCTM()
  if (!ctm) return null
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
  const dx = p.x - C
  const dy = p.y - C
  if (Math.hypot(dx, dy) < 24) return null
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
}

function Wheel({
  sabbats,
  year,
  hemisphere,
  today,
  next,
}: {
  sabbats: Sabbat[]
  year: number
  hemisphere: Hemisphere
  /** Só no ano atual. */
  today?: Date
  next?: string
}) {
  const angle = today ? todayAngle(sabbats, today) : undefined
  const marker = angle === undefined ? undefined : point(R, angle)
  const markerLabel = angle === undefined ? undefined : point(R - 30, angle)
  const label = [
    `Roda do Ano de ${year} no hemisfério ${HEMISPHERE_NAME[hemisphere]}.`,
    today ? ` Hoje, ${dayMonth(today)}.` : '',
    next ? ` O próximo sabbat é ${next}.` : '',
  ].join('')

  // Com o cursor em cima, um ponto segue o círculo e o centro mostra o dia daquele ponto.
  const [hover, setHover] = useState<number | null>(null)
  const hoverPoint = hover === null ? undefined : point(R, hover)
  const gradientId = useId()

  return (
    <svg
      data-testid="roda"
      viewBox="-8 0 376 360"
      role="img"
      aria-label={label}
      className="w-full max-w-[480px] shrink-0 cursor-crosshair"
      onPointerMove={(e) => setHover(pointerAngle(e.currentTarget, e.clientX, e.clientY))}
      onPointerLeave={() => setHover(null)}
    >
      <circle cx={C} cy={C} r={R} className="fill-none stroke-linha" strokeWidth={2} />
      {marker && angle !== undefined && (
        <path
          d={`M${C} ${C - R} A${R} ${R} 0 ${angle > 180 ? 1 : 0} 1 ${marker.x} ${marker.y}`}
          className="fill-none stroke-ametista"
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {hover === null ? (
        <>
          <text x={C} y={176} textAnchor="middle" className="fill-luar font-serif" fontSize={32} fontWeight={500}>
            {year}
          </text>
          <text x={C} y={200} textAnchor="middle" className="fill-nevoa" fontSize={14}>
            Hemisfério {HEMISPHERE_NAME[hemisphere]}
          </text>
        </>
      ) : (
        <text data-testid="roda-data-cursor" x={C} y={190} textAnchor="middle" className="fill-luar font-serif" fontSize={28} fontWeight={500}>
          {dayMonth(dateAtAngle(sabbats, hover))}
        </text>
      )}

      {WHEEL.map((name, i) => {
        const p = point(R, i * 45)
        const isNext = name === next
        return (
          <g key={name} data-testid="roda-sabbat" data-nome={name} data-proximo={isNext || undefined}>
            {isNext && <circle cx={p.x} cy={p.y} r={10} className="fill-none stroke-ouro" strokeWidth={2} />}
            <circle cx={p.x} cy={p.y} r={6} className="fill-ouro" />
            <text
              x={LABELS[i].x}
              y={LABELS[i].y}
              textAnchor={LABELS[i].anchor}
              className="fill-luar"
              fontSize={15}
              fontWeight={isNext ? 600 : 400}
            >
              {name}
            </text>
          </g>
        )
      })}

      {marker && markerLabel && (
        <g data-testid="roda-hoje">
          <circle cx={marker.x} cy={marker.y} r={7} className="fill-ametista stroke-noite-elevada" strokeWidth={3} />
          <text x={markerLabel.x} y={markerLabel.y + 4} textAnchor="middle" className="fill-nevoa" fontSize={13} fontWeight={600}>
            Hoje
          </text>
        </g>
      )}

      {hoverPoint && (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="30%" style={{ stopColor: 'var(--ametista)' }} />
              <stop offset="70%" style={{ stopColor: 'var(--ouro)' }} />
            </linearGradient>
          </defs>
          <circle
            cx={hoverPoint.x}
            cy={hoverPoint.y}
            r={6.5}
            fill={`url(#${gradientId})`}
            className="pointer-events-none stroke-noite-elevada"
            strokeWidth={1.5}
          />
        </>
      )}
    </svg>
  )
}
