import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Gem, X } from 'lucide-react'
import Button from '../components/Button.tsx'
import Input from '../components/Input.tsx'
import PhaseChip from '../components/PhaseChip.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import Textarea from '../components/Textarea.tsx'
import { TarotIcon } from '../components/icons.tsx'
import { cx } from '../components/cx.ts'
import { useEntry, useGrimoire, useSaveEntry, useTags } from '../api/queries.ts'
import type { Entry, MoodCode } from '../api/types.ts'
import { MOODS } from '../lib/codes.ts'
import { PHASE_NAMES, PHASE_SHORT, getMoonInfo } from '../lib/lunar.ts'
import { fromIsoDate, stampDate, toIsoDate } from '../lib/format.ts'

/**
 * /nova-entrada. Com `?data=AAAA-MM-DD` (o "Escrever sobre este dia" do calendário), a entrada fica
 * naquele dia, ao meio-dia (a mesma hora que o painel do dia usa para a Lua). Hoje ou data inválida: agora.
 */
export function NovaEntrada() {
  const [params] = useSearchParams()
  const iso = params.get('data') ?? ''
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(iso) && toIsoDate(fromIsoDate(iso)) === iso
  const day = valid && iso !== toIsoDate(new Date()) ? fromIsoDate(iso) : undefined
  return <EntradaForm day={day && new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12)} />
}

/** /diario/:id/editar */
export function EditarEntrada() {
  const { id = '' } = useParams()
  const entry = useEntry(id)
  if (entry.isPending) return <Carregando className="p-8" />
  if (entry.isError) return <ErroApi error={entry.error} className="p-8" />
  return <EntradaForm key={entry.data.id} entry={entry.data} />
}

function EntradaForm({ entry, day }: { entry?: Entry; day?: Date }) {
  const navigate = useNavigate()
  const save = useSaveEntry()
  const grimoire = useGrimoire()
  const knownTags = useTags()

  // Ao editar, a Lua mostrada é a do momento da entrada; o servidor recalcula ao salvar.
  const date = useMemo(() => (entry ? new Date(entry.entryDate) : (day ?? new Date())), [entry, day])
  const moon = useMemo(() => getMoonInfo(date), [date])

  const [title, setTitle] = useState(entry?.title ?? '')
  const [content, setContent] = useState(entry?.content ?? '')
  const [mood, setMood] = useState<MoodCode | null>(entry?.mood ?? null)
  const [tags, setTags] = useState<string[]>(entry?.tags ?? [PHASE_NAMES[moon.phase].toLowerCase()])
  const [tagDraft, setTagDraft] = useState<string | null>(null)
  const [refs, setRefs] = useState<string[]>(entry?.grimoireRefs ?? [])
  const [picking, setPicking] = useState(false)

  const canSave = (title.trim() !== '' || content.trim() !== '') && !save.isPending
  const items = grimoire.data ?? []
  const back = entry ? `/diario/${entry.id}` : '/'

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!canSave) return
    save.mutate(
      {
        id: entry?.id,
        body: {
          title: title.trim() || 'Sem título',
          content: content.trim(),
          mood,
          entryDate: date.toISOString(),
          tags,
          grimoireRefs: refs,
        },
      },
      { onSuccess: (saved) => navigate(entry ? `/diario/${saved.id}` : '/') },
    )
  }

  function commitTag() {
    const t = tagDraft?.trim().toLowerCase().slice(0, 40)
    if (t && !tags.includes(t) && tags.length < 20) setTags([...tags, t])
    setTagDraft(null)
  }

  return (
    <form onSubmit={submit} className="mx-auto flex min-h-screen max-w-[640px] flex-col md:min-h-0 md:py-8">
      <div className="flex items-center justify-between border-b border-linha p-4 md:px-0">
        <Link to={back} className="flex min-h-11 items-center text-corpo-pequeno text-nevoa hover:text-luar">
          Cancelar
        </Link>
        <h1 className="font-serif text-subtitulo">{entry ? 'Editar entrada' : 'Nova entrada'}</h1>
        <Button type="submit" variant="primario" className="px-4" disabled={!canSave}>
          {save.isPending ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>

      <div className="flex flex-col gap-5 p-4 md:px-0 md:pt-6">
        <ErroApi error={save.error} />

        <div className="flex flex-wrap items-center gap-2">
          <PhaseChip illumination={moon.illumination} waxing={moon.waxing} label={`${PHASE_SHORT[moon.phase]} · ${moon.sign}`} />
          <span className="text-corpo-pequeno text-nevoa">{stampDate(date)}</span>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="titulo" className="rotulo">
            Título
          </label>
          <Input
            id="titulo"
            appearance="linha"
            maxLength={200}
            placeholder="Dê um nome a este momento"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="texto" className="rotulo">
            Entrada
          </label>
          <Textarea
            id="texto"
            rows={7}
            className="resize-none px-3 md:resize-y"
            placeholder="O que você sentiu, sonhou ou percebeu hoje?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo mb-2">Como você está</legend>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => {
              const on = mood === m.code
              return (
                <button
                  key={m.code}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setMood(on ? null : m.code)}
                  className={cx(
                    'min-h-11 rounded-full border px-4 text-corpo-pequeno',
                    on ? 'border-ametista bg-ametista font-semibold text-noite' : 'border-contorno text-luar hover:bg-noite-elevada',
                  )}
                >
                  {m.label}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled
            className="flex min-h-12 items-center gap-3 rounded-md border border-dashed border-contorno px-4 text-left text-corpo-pequeno text-luar disabled:cursor-not-allowed"
          >
            <TarotIcon size={20} className="text-ouro" />
            <span className="flex-1">Tirar ou registrar carta de tarô</span>
            <span className="text-rotulo font-normal text-nevoa">Em breve</span>
          </button>
          <button
            type="button"
            aria-expanded={picking}
            onClick={() => setPicking((p) => !p)}
            className="flex min-h-12 items-center gap-3 rounded-md border border-dashed border-contorno px-4 text-left text-corpo-pequeno text-luar hover:bg-noite-elevada"
          >
            <Gem size={20} strokeWidth={1.75} className="text-salvia" aria-hidden="true" />
            Citar algo do grimório
          </button>
          {picking && (
            <div className="flex flex-wrap gap-2 rounded-md bg-noite-elevada p-4">
              {grimoire.isPending && <Carregando />}
              {grimoire.isSuccess && items.length === 0 && (
                <p className="text-corpo-pequeno text-nevoa">
                  Seu grimório ainda está vazio.{' '}
                  <Link to="/grimorio/nova" className="font-semibold text-ametista hover:text-luar">
                    Criar uma ficha
                  </Link>
                </p>
              )}
              {items.map((item) => {
                const on = refs.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRefs(on ? refs.filter((r) => r !== item.id) : [...refs, item.id])}
                    className={cx(
                      'min-h-11 rounded-full px-3 text-corpo-pequeno',
                      on ? 'bg-ametista font-semibold text-noite' : 'bg-ametista-suave text-luar',
                    )}
                  >
                    {item.name}
                  </button>
                )
              })}
            </div>
          )}
          {!picking && refs.length > 0 && (
            <p className="text-corpo-pequeno text-nevoa">
              Citando: {refs.map((r) => items.find((i) => i.id === r)?.name ?? 'ficha apagada').join(', ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-sm bg-ametista-suave py-0.5 pl-2 pr-1 text-rotulo font-normal leading-5">
              {t}
              <button
                type="button"
                onClick={() => setTags(tags.filter((x) => x !== t))}
                aria-label={`Remover tag ${t}`}
                className="text-nevoa hover:text-luar"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          ))}
          {tagDraft === null ? (
            <button
              type="button"
              onClick={() => setTagDraft('')}
              className="min-h-11 px-1 text-rotulo font-semibold leading-5 text-ametista hover:text-luar"
            >
              + Tag
            </button>
          ) : (
            <>
              <Input
                autoFocus
                aria-label="Nova tag"
                placeholder="nome da tag"
                className="w-40"
                list="tags-conhecidas"
                maxLength={40}
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onBlur={commitTag}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    commitTag()
                  }
                  if (e.key === 'Escape') setTagDraft(null)
                }}
              />
              {/* Sugere as tags que você já usou. */}
              <datalist id="tags-conhecidas">
                {knownTags.data?.filter((t) => !tags.includes(t.name)).map((t) => <option key={t.name} value={t.name} />)}
              </datalist>
            </>
          )}
        </div>
      </div>
    </form>
  )
}
