import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import EmptyState from '../components/EmptyState.tsx'
import EntryCard from '../components/EntryCard.tsx'
import MoonPhase from '../components/MoonPhase.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import Tag from '../components/Tag.tsx'
import { useDeleteEntry, useEntry, useEntryPages, useGrimoire, useTags } from '../api/queries.ts'
import type { MoonPhaseCode } from '../api/types.ts'
import { PHASES, moodLabel } from '../lib/codes.ts'
import { getMoonInfo } from '../lib/lunar.ts'
import { longDate, hourMinute } from '../lib/format.ts'

const selectClass =
  'min-h-11 rounded-sm border border-contorno bg-noite-elevada px-3 text-corpo-pequeno text-luar'

/** /diario: todas as entradas, filtráveis por tag e fase da Lua. */
export function Diario() {
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag') ?? ''
  const phase = (params.get('fase') ?? '') as MoonPhaseCode | ''
  const tags = useTags()
  const pages = useEntryPages({ tag: tag || undefined, phase: phase || undefined, size: 12 })

  const entries = pages.data?.pages.flatMap((p) => p.items) ?? []
  const total = pages.data?.pages[0]?.totalItems ?? 0
  const filtered = !!(tag || phase)

  function setFilter(key: 'tag' | 'fase', value: string) {
    const p = new URLSearchParams(params)
    if (value) p.set(key, value)
    else p.delete(key)
    setParams(p, { replace: true })
  }

  if (pages.isSuccess && total === 0 && !filtered) {
    return (
      <EmptyState
        title="Diário"
        heading="Seu diário ainda está em branco"
        text="Cada entrada guarda sozinha a fase da Lua e o signo do momento em que foi escrita."
        illumination={0.3}
        waxing
        action={<Button to="/nova-entrada">Escrever a primeira entrada</Button>}
      />
    )
  }

  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 pt-6 md:gap-8 md:px-8 md:pt-12">
      <h1 className="font-serif text-titulo md:text-display">Diário</h1>

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="filtro-tag" className="rotulo">
            Tag
          </label>
          <select id="filtro-tag" className={selectClass} value={tag} onChange={(e) => setFilter('tag', e.target.value)}>
            <option value="">Todas</option>
            {tags.data?.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name} ({t.count})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="filtro-fase" className="rotulo">
            Fase da Lua
          </label>
          <select id="filtro-fase" className={selectClass} value={phase} onChange={(e) => setFilter('fase', e.target.value)}>
            <option value="">Todas</option>
            {PHASES.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        {filtered && (
          <Button onClick={() => setParams({}, { replace: true })} className="px-3">
            Limpar filtros
          </Button>
        )}
      </div>

      {pages.isPending && <Carregando />}
      <ErroApi error={pages.error} />
      {pages.isSuccess && (
        <p className="text-corpo-pequeno text-nevoa" aria-live="polite">
          {total === 0
            ? 'Nenhuma entrada com esses filtros.'
            : `${total} ${total === 1 ? 'entrada' : 'entradas'}`}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((e) => (
          <EntryCard key={e.id} entry={e} />
        ))}
      </div>

      {pages.hasNextPage && (
        <Button onClick={() => pages.fetchNextPage()} disabled={pages.isFetchingNextPage} className="self-center">
          {pages.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
        </Button>
      )}
    </main>
  )
}

/** /diario/:id: uma entrada inteira. */
export function EntradaDetalhe() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const entry = useEntry(id)
  const grimoire = useGrimoire()
  const remove = useDeleteEntry()
  const [confirming, setConfirming] = useState(false)

  if (entry.isPending) return <Carregando className="mx-auto max-w-[720px] p-8" />
  if (entry.isError) {
    return (
      <EmptyState
        title="Diário"
        heading="Entrada não encontrada"
        text={entry.error.message}
        illumination={0}
        action={<Button to="/diario">Voltar para o diário</Button>}
      />
    )
  }

  const e = entry.data
  const date = new Date(e.entryDate)
  // A forma do desenho (lado iluminado) vem do cálculo local; fase e signo, do servidor.
  const { waxing } = getMoonInfo(date)
  const cited = e.grimoireRefs.map((ref) => grimoire.data?.find((i) => i.id === ref)).filter((i) => i !== undefined)

  return (
    <main className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 pt-4 md:px-8 md:pt-8">
      <Link to="/diario" className="-mb-2 flex min-h-11 items-center gap-1 text-corpo-pequeno text-nevoa hover:text-luar">
        <ChevronLeft size={18} aria-hidden="true" />
        Diário
      </Link>

      <header className="flex flex-col gap-3">
        <p className="rotulo">
          {longDate(date)} · {hourMinute(date)}
        </p>
        <h1 className="font-serif text-titulo md:text-display">{e.title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-corpo-pequeno text-nevoa">
          <span className="inline-flex items-center gap-2">
            <MoonPhase illumination={e.moon.illumination} waxing={waxing} size={20} surface="noite" />
            {e.moon.phaseName} em {e.moon.signName} · {Math.round(e.moon.illumination * 100)}%
          </span>
          {e.mood && <span>· {moodLabel(e.mood)}</span>}
        </div>
      </header>

      {e.content ? (
        <p className="whitespace-pre-wrap text-luar">{e.content}</p>
      ) : (
        <p className="text-nevoa">Esta entrada não tem texto.</p>
      )}

      {e.tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {e.tags.map((t) => (
            <Link key={t} to={`/diario?tag=${encodeURIComponent(t)}`} className="flex min-h-11 items-center">
              <Tag>{t}</Tag>
            </Link>
          ))}
        </div>
      )}

      {cited.length > 0 && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-serif text-subtitulo">Do grimório</h2>
          <div className="flex flex-wrap gap-2">
            {cited.map((i) => (
              <Link
                key={i.id}
                to={`/grimorio/${i.id}`}
                className="flex min-h-11 items-center rounded-full bg-ametista-suave px-3 text-corpo-pequeno text-luar hover:bg-ametista hover:text-noite"
              >
                {i.name}
              </Link>
            ))}
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-linha pt-4">
        <Button to={`/diario/${e.id}/editar`}>Editar</Button>
        {confirming ? (
          <>
            <span className="text-corpo-pequeno text-nevoa">Apagar esta entrada de vez?</span>
            <Button
              className="border-brasa text-brasa"
              disabled={remove.isPending}
              onClick={() => remove.mutate(e.id, { onSuccess: () => navigate('/diario', { replace: true }) })}
            >
              Sim, apagar
            </Button>
            <Button onClick={() => setConfirming(false)}>Manter</Button>
          </>
        ) : (
          <Button onClick={() => setConfirming(true)}>Apagar</Button>
        )}
        <ErroApi error={remove.error} className="w-full" />
      </div>
    </main>
  )
}
