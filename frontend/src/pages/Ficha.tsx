import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ChevronLeft, X } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import EmptyState from '../components/EmptyState.tsx'
import GrimorioAside from '../components/GrimorioAside.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import { cx } from '../components/cx.ts'
import { useDeleteItem, useEntries, useGrimoire, useGrimoireItem, useImage, useLinkItems } from '../api/queries.ts'
import type { ItemDetail } from '../api/types.ts'
import { shortDate } from '../lib/format.ts'
import { typeInfo } from '../lib/codes.ts'
import { cardByName, cardImage, cardSlug } from '../lib/tarot.ts'

/** /grimorio/:id */
export default function Ficha() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const item = useGrimoireItem(id)

  const aside = (slug: string | null) => (
    <div className="hidden md:contents">
      <GrimorioAside
        active={slug}
        query=""
        onQuery={(q) => navigate(`/grimorio?${slug ? `tipo=${slug}&` : ''}q=${encodeURIComponent(q)}`)}
      />
    </div>
  )

  if (item.isError) {
    return (
      <EmptyState
        title="Grimório"
        heading="Ficha não encontrada"
        text={item.error.message}
        illumination={0}
        action={<Button to="/grimorio">Voltar para o grimório</Button>}
      />
    )
  }

  return (
    <div className="mx-auto flex max-w-[1120px] flex-wrap items-start gap-8 px-4 pt-4 md:p-8">
      {aside(item.data ? typeInfo(item.data.type).slug : null)}
      <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-8">
        {item.isPending ? <Carregando /> : <FichaConteudo item={item.data} />}
      </main>
    </div>
  )
}

function FichaConteudo({ item }: { item: ItemDetail }) {
  const navigate = useNavigate()
  const info = typeInfo(item.type)
  const image = useImage(item.imageFileId)
  // Uma ficha de Tarô com o nome de uma das 78 cartas mostra a imagem da carta quando não tem foto própria.
  const card = item.type === 'TAROT' ? cardByName(item.name) : undefined
  const cited = useEntries({ grimoireItem: item.id, size: 20 })
  const remove = useDeleteItem()
  const [linking, setLinking] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const paragraphs = item.notes.split(/\n\s*\n/).filter((p) => p.trim())

  return (
    <>
      <Link to={`/grimorio?tipo=${info.slug}`} className="-mb-4 flex min-h-11 items-center gap-1 text-corpo-pequeno text-nevoa hover:text-luar md:hidden">
        <ChevronLeft size={18} aria-hidden="true" />
        {info.label}
      </Link>

      <div className="flex flex-wrap items-start gap-6">
        {image ? (
          <img src={image} alt={item.name} className="h-[200px] flex-[0_0_200px] rounded-md object-cover max-md:w-full max-md:flex-auto" />
        ) : card && !item.imageFileId ? (
          <img
            src={cardImage(card)}
            alt={`${card.name}, no tarô Rider-Waite-Smith`}
            width={400}
            height={690}
            className="aspect-[4/7] w-[160px] flex-[0_0_160px] rounded-md object-cover max-md:mx-auto"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-[200px] flex-[0_0_200px] items-center justify-center rounded-md border border-dashed border-contorno bg-noite-elevada px-4 text-center text-corpo-pequeno text-nevoa max-md:flex-auto"
          >
            {item.imageFileId ? 'Carregando foto…' : 'Sem foto. Você pode pôr uma em Editar.'}
          </div>
        )}
        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2">
          <p className={cx('rotulo', item.type === 'ERVA' && 'text-salvia')}>{info.singular}</p>
          <h1 className="font-serif text-titulo md:text-display">{item.name}</h1>
          {item.summary && <p className="text-nevoa">{item.summary}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button to={`/grimorio/${item.id}/editar`}>Editar</Button>
            <Button aria-expanded={linking} onClick={() => setLinking((l) => !l)}>
              Ligar a outra ficha
            </Button>
            {card && <Button to={`/tarot/${cardSlug(card)}`}>Ver a carta no tarô</Button>}
          </div>
        </div>
      </div>

      {linking && <LinkPicker item={item} onDone={() => setLinking(false)} />}

      {item.properties.length > 0 && (
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {item.properties.map((p, i) => (
            <Card key={`${p.label}-${i}`}>
              <dt className="rotulo">{p.label}</dt>
              <dd className="mt-1">{p.value}</dd>
            </Card>
          ))}
        </dl>
      )}

      <section className="flex max-w-[68ch] flex-col gap-2">
        <h2 className="font-serif text-titulo">Minhas anotações</h2>
        {paragraphs.length === 0 ? (
          <p className="text-nevoa">Nenhuma anotação ainda.</p>
        ) : (
          paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-wrap text-nevoa">
              {p}
            </p>
          ))
        )}
      </section>

      <section className="flex flex-wrap gap-4">
        <Card className="flex flex-[1_1_280px] flex-col gap-3">
          <h2 className="font-serif text-subtitulo">Ligado a</h2>
          {item.links.length === 0 ? (
            <p className="text-corpo-pequeno text-nevoa">Nenhuma ficha ligada ainda.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {item.links.map((l) => (
                <LinkChip key={l.id} itemId={item.id} targetId={l.id} name={l.name} />
              ))}
            </div>
          )}
        </Card>
        <Card className="flex flex-[1_1_280px] flex-col gap-2">
          <h2 className="font-serif text-subtitulo">Citado no diário</h2>
          {cited.isPending && <Carregando />}
          <ErroApi error={cited.error} />
          {cited.data?.items.length === 0 && <p className="text-corpo-pequeno text-nevoa">Ainda não aparece em nenhuma entrada.</p>}
          {cited.data?.items.map((e) => (
            <Link
              key={e.id}
              to={`/diario/${e.id}`}
              className="flex min-h-11 items-center justify-between gap-3 border-t border-linha py-2 text-corpo-pequeno text-luar hover:text-ametista"
            >
              <span>{e.title}</span>
              <span className="shrink-0 text-nevoa">{shortDate(new Date(e.entryDate))}</span>
            </Link>
          ))}
        </Card>
      </section>

      <div className="flex flex-wrap items-center gap-2 border-t border-linha pt-4">
        {confirming ? (
          <>
            <span className="text-corpo-pequeno text-nevoa">Apagar a ficha e as ligações dela?</span>
            <Button
              className="border-brasa text-brasa"
              disabled={remove.isPending}
              onClick={() => remove.mutate(item.id, { onSuccess: () => navigate(`/grimorio?tipo=${info.slug}`, { replace: true }) })}
            >
              Sim, apagar
            </Button>
            <Button onClick={() => setConfirming(false)}>Manter</Button>
          </>
        ) : (
          <Button onClick={() => setConfirming(true)}>Apagar ficha</Button>
        )}
        <ErroApi error={remove.error} className="w-full" />
      </div>
    </>
  )
}

/** Ficha ligada, com botão para desligar. */
function LinkChip({ itemId, targetId, name }: { itemId: string; targetId: string; name: string }) {
  const unlink = useLinkItems()
  return (
    <span className="inline-flex min-h-11 items-center rounded-full bg-ametista-suave text-corpo-pequeno text-luar">
      <Link to={`/grimorio/${targetId}`} className="flex min-h-11 items-center pl-3 pr-1 hover:text-ametista">
        {name}
      </Link>
      <button
        type="button"
        aria-label={`Desligar de ${name}`}
        disabled={unlink.isPending}
        onClick={() => unlink.mutate({ id: itemId, targetId, linked: false })}
        className="flex h-11 w-9 items-center justify-center text-nevoa hover:text-luar"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </span>
  )
}

/** Lista as outras fichas para ligar a esta. */
function LinkPicker({ item, onDone }: { item: ItemDetail; onDone: () => void }) {
  const all = useGrimoire()
  const link = useLinkItems()
  const linked = new Set(item.links.map((l) => l.id))
  const options = (all.data ?? []).filter((i) => i.id !== item.id && !linked.has(i.id))

  return (
    <Card className="flex flex-col gap-3">
      <p className="rotulo">Escolha a ficha para ligar a {item.name}</p>
      {all.isPending && <Carregando />}
      {all.isSuccess && options.length === 0 && (
        <p className="text-corpo-pequeno text-nevoa">Não há outras fichas para ligar. Crie mais fichas no grimório.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={link.isPending}
            onClick={() => link.mutate({ id: item.id, targetId: o.id, linked: true }, { onSuccess: onDone })}
            className="min-h-11 rounded-full border border-contorno px-3 text-corpo-pequeno text-luar hover:bg-ametista-suave"
          >
            {o.name} <span className="text-nevoa">· {o.typeName}</span>
          </button>
        ))}
      </div>
      <ErroApi error={link.error} />
    </Card>
  )
}
