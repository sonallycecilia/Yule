import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { useDeleteReading, useReading, useReadingPages, useUpdateReading } from '../api/queries.ts'
import type { Reading } from '../api/types.ts'
import Button from '../components/Button.tsx'
import Input from '../components/Input.tsx'
import { Mesa, POR_CODE, Posicoes, Significados } from '../components/MesaTarot.tsx'
import MoonPhase from '../components/MoonPhase.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import TarotGuias from '../components/TarotGuias.tsx'
import Textarea from '../components/Textarea.tsx'
import { getMoonInfo } from '../lib/lunar.ts'
import { cardImage } from '../lib/tarot.ts'
import { NOME_DO_METODO, TIRAGENS, metodoDaApi, tiragemPorId } from '../lib/tiragens.ts'
import { hourMinute, longDate } from '../lib/format.ts'

const selectClass = 'min-h-11 rounded-sm border border-contorno bg-noite-elevada px-3 text-corpo-pequeno text-luar'

/** Nome da tiragem guardada. Se ela sair do app um dia, fica o id. */
const nomeDaTiragem = (spread: string) => tiragemPorId(spread)?.nome ?? spread

/** A Lua da tiragem: fase e signo vêm do servidor; o lado iluminado, do cálculo local. */
function Lua({ r }: { r: Reading }) {
  const { waxing } = getMoonInfo(new Date(r.readingDate))
  return (
    <span className="inline-flex items-center gap-2">
      <MoonPhase illumination={r.moon.illumination} waxing={waxing} size={20} surface="noite" />
      {r.moon.phaseName} em {r.moon.signName}
    </span>
  )
}

/** /tarot/diario: as tiragens guardadas, da mais recente para a mais antiga. */
export function TarotDiario() {
  const [params, setParams] = useSearchParams()
  const spread = params.get('tiragem') ?? ''
  const pages = useReadingPages({ spread: spread || undefined, size: 12 })
  const readings = pages.data?.pages.flatMap((p) => p.items) ?? []
  const total = pages.data?.pages[0]?.totalItems ?? 0
  const vazio = pages.isSuccess && total === 0 && !spread

  return (
    <main data-testid="pagina-diario-tarot" className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 pt-6 md:gap-8 md:p-8">
      <div className="flex flex-col gap-2">
        <p className="rotulo">Tarô</p>
        <TarotGuias />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-titulo md:text-display">Diário do tarô</h1>
        <p className="max-w-[60ch] text-nevoa">Cada tiragem que você guarda fica aqui, com as cartas, a pergunta e a Lua daquele momento.</p>
      </div>

      {vazio ? (
        <div data-testid="diario-vazio" className="flex flex-col items-center gap-4 rounded-md border border-dashed border-contorno px-4 py-12 text-center">
          <MoonPhase illumination={0} waxing size={96} surface="noite" outline />
          <h2 className="font-serif text-subtitulo">Nenhuma tiragem guardada ainda</h2>
          <p className="max-w-[44ch] text-nevoa">Faça uma tiragem e, depois de virar as cartas, salve no diário.</p>
          <Button to="/tarot/tiragens">Fazer uma tiragem</Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="filtro-tiragem" className="rotulo">
                Tiragem
              </label>
              <select
                id="filtro-tiragem"
                className={selectClass}
                value={spread}
                onChange={(e) => setParams(e.target.value ? { tiragem: e.target.value } : {}, { replace: true })}
              >
                <option value="">Todas</option>
                {TIRAGENS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {pages.isPending && <Carregando />}
          <ErroApi error={pages.error} />
          {pages.isSuccess && (
            <p className="text-corpo-pequeno text-nevoa" aria-live="polite">
              {total === 0 ? 'Nenhuma tiragem desse tipo.' : `${total} ${total === 1 ? 'tiragem' : 'tiragens'}`}
            </p>
          )}

          <ul data-testid="historico" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {readings.map((r) => (
              <li key={r.id}>
                <ItemDoHistorico r={r} />
              </li>
            ))}
          </ul>

          {pages.hasNextPage && (
            <Button onClick={() => pages.fetchNextPage()} disabled={pages.isFetchingNextPage} className="self-center">
              {pages.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
            </Button>
          )}
        </>
      )}
    </main>
  )
}

/** Uma tiragem na lista: data, nome, pergunta, as cartas em miniatura e a Lua. */
function ItemDoHistorico({ r }: { r: Reading }) {
  const data = new Date(r.readingDate)
  return (
    <Link
      to={`/tarot/diario/${r.id}`}
      data-testid="tiragem-guardada"
      data-tiragem={r.spread}
      className="flex h-full flex-col gap-3 rounded-md bg-noite-elevada p-4 hover:bg-ametista-suave"
    >
      <p className="rotulo">
        {longDate(data)} · {hourMinute(data)}
      </p>
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-subtitulo">{nomeDaTiragem(r.spread)}</h2>
        <p className="line-clamp-2 text-corpo-pequeno text-nevoa">{r.question || 'Sem pergunta escrita.'}</p>
      </div>
      <div className="flex flex-wrap gap-1" aria-hidden="true">
        {r.cards.map((c) => {
          const carta = POR_CODE.get(c.card)
          return carta ? (
            <img
              key={c.position}
              src={cardImage(carta)}
              alt=""
              width={400}
              height={690}
              className="h-14 w-8 rounded-[3px] bg-noite object-cover"
              style={c.reversed ? { transform: 'rotate(180deg)' } : undefined}
            />
          ) : null
        })}
      </div>
      <p className="sr-only">
        {r.cards
          .map((c) => `${POR_CODE.get(c.card)?.name ?? c.card}${c.reversed ? ', invertida' : ''}`)
          .join('; ')}
      </p>
      <p className="mt-auto text-corpo-pequeno text-nevoa">
        <Lua r={r} />
      </p>
    </Link>
  )
}

/** /tarot/diario/:id: uma tiragem guardada, com a mesa, as posições, a pergunta e as anotações. */
export function TarotLeituraSalva() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const leitura = useReading(id)
  const atualizar = useUpdateReading()
  const apagar = useDeleteReading()
  const [pergunta, setPergunta] = useState('')
  const [notas, setNotas] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [salvo, setSalvo] = useState(false)

  // Os campos começam com o que está guardado.
  useEffect(() => {
    if (!leitura.data) return
    setPergunta(leitura.data.question)
    setNotas(leitura.data.notes)
  }, [leitura.data])

  const voltar = (
    <Link to="/tarot/diario" className="-mb-2 flex min-h-11 items-center gap-1 self-start text-corpo-pequeno text-nevoa hover:text-luar">
      <ChevronLeft size={18} aria-hidden="true" />
      Diário do tarô
    </Link>
  )

  if (leitura.isPending) return <Carregando className="mx-auto max-w-[1120px] p-8" />
  if (leitura.isError) {
    return (
      <main className="mx-auto flex max-w-[720px] flex-col gap-4 px-4 pt-4 md:p-8">
        {voltar}
        <h1 className="font-serif text-titulo">Tiragem não encontrada</h1>
        <ErroApi error={leitura.error} />
      </main>
    )
  }

  const r = leitura.data
  const data = new Date(r.readingDate)
  const tiragem = tiragemPorId(r.spread)
  const tiradas = r.cards.map((c) => ({ code: c.card, invertida: c.reversed }))
  // Se a tiragem mudou ou saiu do app, não dá para pôr as cartas na mesa nem dar nome às posições.
  const naMesa = tiragem && tiragem.posicoes.length === tiradas.length ? tiragem : undefined
  const mudou = pergunta.trim() !== r.question || notas.trim() !== r.notes

  function salvar() {
    setSalvo(false)
    atualizar.mutate({ id: r.id, body: { question: pergunta.trim(), notes: notas.trim() } }, { onSuccess: () => setSalvo(true) })
  }

  return (
    <main data-testid="tiragem-salva" data-tiragem={r.spread} className="mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-4 md:p-8">
      <div className="flex flex-col gap-4">
        {voltar}
        <header className="flex flex-col gap-2">
          <p className="rotulo">
            {longDate(data)} · {hourMinute(data)}
          </p>
          <h1 className="font-serif text-titulo md:text-display">{nomeDaTiragem(r.spread)}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-corpo-pequeno text-nevoa">
            <Lua r={r} />
            <span>· {r.withReversed ? 'com invertidas' : 'sem invertidas'}</span>
            {r.shuffles.length > 0 && (
              <span data-testid="embaralhadas">· embaralhado: {r.shuffles.map((s) => NOME_DO_METODO[metodoDaApi(s)]).join(', ')}</span>
            )}
          </div>
        </header>
      </div>

      {naMesa ? (
        <>
          <section aria-label="Mesa" className="rounded-md bg-noite-elevada p-4 md:p-8">
            <Mesa tiragem={naMesa} tiradas={tiradas} reveladas={tiradas.map(() => true)} comInvertidas={r.withReversed} />
          </section>
          <Posicoes tiragem={naMesa} tiradas={tiradas} reveladas={tiradas.map(() => true)} comInvertidas={r.withReversed} />
        </>
      ) : (
        // A tiragem mudou ou saiu do app: as cartas aparecem só em lista.
        <ol aria-label="Cartas" className="flex flex-col gap-2 text-corpo-pequeno">
          {r.cards.map((c) => (
            <li key={c.position} data-testid="posicao">
              {c.position}. {POR_CODE.get(c.card)?.name ?? c.card}
              {c.reversed && <span className="text-nevoa"> · invertida</span>}
            </li>
          ))}
        </ol>
      )}

      <Significados tiragem={naMesa} tiradas={tiradas} reveladas={tiradas.map(() => true)} comInvertidas={r.withReversed} />

      <section aria-labelledby="anotacoes" className="flex max-w-[720px] flex-col gap-4">
        <h2 id="anotacoes" className="font-serif text-subtitulo">
          Pergunta e anotações
        </h2>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            salvar()
          }}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="pergunta" className="rotulo">
              Pergunta
            </label>
            <Input id="pergunta" maxLength={500} value={pergunta} onChange={(e) => (setPergunta(e.target.value), setSalvo(false))} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="notas" className="rotulo">
              Anotações
            </label>
            <Textarea id="notas" rows={6} maxLength={20000} value={notas} onChange={(e) => (setNotas(e.target.value), setSalvo(false))} />
          </div>
          <ErroApi error={atualizar.error} />
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={!mudou || atualizar.isPending}>
              {atualizar.isPending ? 'Salvando…' : 'Salvar alterações'}
            </Button>
            {salvo && !mudou && (
              <p role="status" className="text-corpo-pequeno text-nevoa">
                Alterações salvas.
              </p>
            )}
          </div>
        </form>
      </section>

      <div className="flex max-w-[720px] flex-wrap items-center gap-2 border-t border-linha pt-4">
        {confirmando ? (
          <>
            <span className="text-corpo-pequeno text-nevoa">Apagar esta tiragem de vez?</span>
            <Button
              className="border-brasa text-brasa"
              disabled={apagar.isPending}
              onClick={() => apagar.mutate(r.id, { onSuccess: () => navigate('/tarot/diario', { replace: true }) })}
            >
              Sim, apagar
            </Button>
            <Button onClick={() => setConfirmando(false)}>Manter</Button>
          </>
        ) : (
          <Button onClick={() => setConfirmando(true)}>Apagar</Button>
        )}
        <ErroApi error={apagar.error} className="w-full" />
      </div>
    </main>
  )
}
