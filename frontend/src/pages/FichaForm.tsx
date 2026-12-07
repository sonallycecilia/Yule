import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ImagePlus, Plus, X } from 'lucide-react'
import Button from '../components/Button.tsx'
import Input from '../components/Input.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import Textarea from '../components/Textarea.tsx'
import { cx } from '../components/cx.ts'
import { useGrimoireItem, useImage, useSaveItem, useUploadFile } from '../api/queries.ts'
import type { ItemDetail, ItemType, Property } from '../api/types.ts'
import { GRIMOIRE_TYPES, PROPERTY_HINTS } from '../lib/codes.ts'
import { cardBySlug, cardProperties } from '../lib/tarot.ts'

const MAX_PROPERTIES = 12
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/**
 * /grimorio/nova (aceita ?tipo=cristais para já vir com o tipo escolhido).
 * Com ?carta=o-louco (vindo de /tarot/:carta), a ficha já vem como Tarô, com o nome, as palavras-chave e as propriedades da carta.
 */
export function NovaFicha() {
  const [params] = useSearchParams()
  const card = cardBySlug(params.get('carta') ?? '')
  if (card) {
    return (
      <FichaForm
        initialType="TAROT"
        draft={{ name: card.name, summary: card.keywords.join(', '), properties: cardProperties(card) }}
        cancelTo={`/tarot/${params.get('carta')}`}
      />
    )
  }
  const type = GRIMOIRE_TYPES.find((t) => t.slug === params.get('tipo'))?.type ?? 'CRISTAL'
  return <FichaForm initialType={type} />
}

/** /grimorio/:id/editar */
export function EditarFicha() {
  const { id = '' } = useParams()
  const item = useGrimoireItem(id)
  if (item.isPending) return <Carregando className="p-8" />
  if (item.isError) return <ErroApi error={item.error} className="p-8" />
  return <FichaForm key={item.data.id} item={item.data} initialType={item.data.type} />
}

interface FormProps {
  item?: ItemDetail
  initialType: ItemType
  /** Valores iniciais de uma ficha nova (ex.: a partir de uma carta do tarô). */
  draft?: { name: string; summary: string; properties: Property[] }
  /** Para onde “Cancelar” leva numa ficha nova. Padrão: /grimorio. */
  cancelTo?: string
}

function FichaForm({ item, initialType, draft, cancelTo = '/grimorio' }: FormProps) {
  const navigate = useNavigate()
  const save = useSaveItem()
  const upload = useUploadFile()

  const [type, setType] = useState<ItemType>(initialType)
  const [name, setName] = useState(item?.name ?? draft?.name ?? '')
  const [summary, setSummary] = useState(item?.summary ?? draft?.summary ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [properties, setProperties] = useState<Property[]>(
    item?.properties ?? draft?.properties ?? PROPERTY_HINTS[initialType].map((label) => ({ label, value: '' })),
  )
  const [imageFileId, setImageFileId] = useState<string | null>(item?.imageFileId ?? null)
  const [imageError, setImageError] = useState<string | null>(null)
  const preview = useImage(imageFileId)

  const back = item ? `/grimorio/${item.id}` : cancelTo
  const canSave = name.trim() !== '' && !save.isPending && !upload.isPending

  function changeType(t: ItemType) {
    setType(t)
    // Numa ficha nova ainda sem nada preenchido, troca as sugestões de propriedades pelas do tipo.
    if (!item && properties.every((p) => !p.value.trim())) {
      setProperties(PROPERTY_HINTS[t].map((label) => ({ label, value: '' })))
    }
  }

  function setProperty(i: number, patch: Partial<Property>) {
    setProperties(properties.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  }

  function pickImage(file: File | undefined) {
    setImageError(null)
    if (!file) return
    if (!file.type.startsWith('image/')) return setImageError('Escolha uma imagem (JPEG, PNG, WebP ou GIF).')
    if (file.size > MAX_IMAGE_BYTES) return setImageError('A imagem pode ter no máximo 5 MB.')
    upload.mutate(file, { onSuccess: (f) => setImageFileId(f.id) })
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!canSave) return
    save.mutate(
      {
        id: item?.id,
        body: {
          type,
          name: name.trim(),
          summary: summary.trim(),
          notes: notes.trim(),
          // Propriedades sem rótulo ou sem valor não são salvas.
          properties: properties
            .map((p) => ({ label: p.label.trim(), value: p.value.trim() }))
            .filter((p) => p.label && p.value),
          imageFileId,
        },
      },
      { onSuccess: (saved) => navigate(`/grimorio/${saved.id}`) },
    )
  }

  return (
    <form onSubmit={submit} className="mx-auto flex min-h-screen max-w-[720px] flex-col md:min-h-0 md:py-8">
      <div className="flex items-center justify-between border-b border-linha p-4 md:px-0">
        <Link to={back} className="flex min-h-11 items-center text-corpo-pequeno text-nevoa hover:text-luar">
          Cancelar
        </Link>
        <h1 className="font-serif text-subtitulo">{item ? 'Editar ficha' : 'Nova ficha'}</h1>
        <Button type="submit" variant="primario" className="px-4" disabled={!canSave}>
          {save.isPending ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>

      <div className="flex flex-col gap-6 p-4 md:px-0 md:pt-6">
        <ErroApi error={save.error} />

        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo mb-2">Tipo</legend>
          <div className="flex flex-wrap gap-2">
            {GRIMOIRE_TYPES.map((t) => {
              const on = type === t.type
              return (
                <button
                  key={t.type}
                  type="button"
                  aria-pressed={on}
                  onClick={() => changeType(t.type)}
                  className={cx(
                    'min-h-11 rounded-full border px-4 text-corpo-pequeno',
                    on ? 'border-ametista bg-ametista font-semibold text-noite' : 'border-contorno text-luar hover:bg-noite-elevada',
                  )}
                >
                  {t.singular}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1">
          <label htmlFor="nome" className="rotulo">
            Nome
          </label>
          <Input id="nome" appearance="linha" required maxLength={120} placeholder="Selenita, Alecrim, A Lua…" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="resumo" className="rotulo">
            Resumo
          </label>
          <Input id="resumo" maxLength={300} placeholder="Para que serve, em uma linha" value={summary} onChange={(e) => setSummary(e.target.value)} />
        </div>

        <div className="flex flex-col gap-2">
          <p className="rotulo">Foto</p>
          <div className="flex flex-wrap items-center gap-4">
            {preview ? (
              <img src={preview} alt="Foto da ficha" className="h-24 w-24 rounded-md object-cover" />
            ) : (
              <div aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-contorno text-nevoa">
                <ImagePlus size={24} strokeWidth={1.75} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-sm border border-contorno px-5 text-corpo-pequeno font-semibold text-luar focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ametista hover:bg-noite-elevada">
                {upload.isPending ? 'Enviando…' : imageFileId ? 'Trocar foto' : 'Escolher foto'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => pickImage(e.target.files?.[0])}
                />
              </label>
              {imageFileId && (
                <Button onClick={() => setImageFileId(null)}>Tirar foto</Button>
              )}
            </div>
          </div>
          {imageError && <p className="text-corpo-pequeno text-brasa">{imageError}</p>}
          <ErroApi error={upload.error} />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo mb-2">Propriedades</legend>
          {properties.map((p, i) => (
            <div key={i} className="flex gap-2">
              <Input
                aria-label={`Rótulo da propriedade ${i + 1}`}
                placeholder="Elemento"
                maxLength={40}
                className="w-36 shrink-0 md:w-44"
                value={p.label}
                onChange={(e) => setProperty(i, { label: e.target.value })}
              />
              <Input
                aria-label={p.label ? `Valor de ${p.label}` : `Valor da propriedade ${i + 1}`}
                placeholder="Ar"
                maxLength={120}
                className="min-w-0 flex-1"
                value={p.value}
                onChange={(e) => setProperty(i, { value: e.target.value })}
              />
              <Button
                variant="icone"
                aria-label={`Remover propriedade ${p.label || i + 1}`}
                onClick={() => setProperties(properties.filter((_, j) => j !== i))}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
          ))}
          {properties.length < MAX_PROPERTIES && (
            <button
              type="button"
              onClick={() => setProperties([...properties, { label: '', value: '' }])}
              className="flex min-h-11 items-center gap-1 self-start text-corpo-pequeno font-semibold text-ametista hover:text-luar"
            >
              <Plus size={16} aria-hidden="true" />
              Adicionar propriedade
            </button>
          )}
          <p className="text-corpo-pequeno text-nevoa">Propriedades sem valor não são salvas.</p>
        </fieldset>

        <div className="flex flex-col gap-1">
          <label htmlFor="notas" className="rotulo">
            Minhas anotações
          </label>
          <Textarea
            id="notas"
            rows={8}
            className="resize-y"
            placeholder="Como você usa, o que percebeu, cuidados… Deixe uma linha em branco entre parágrafos."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>
    </form>
  )
}
