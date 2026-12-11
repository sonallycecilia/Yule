import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import Button from '../components/Button.tsx'
import TarotGuias from '../components/TarotGuias.tsx'
import { cx } from '../components/cx.ts'
import { CARDS, cardImage, cardSlug, type TarotCard } from '../lib/tarot.ts'
import { embaralhar, monteNovo, tirar, type CartaDoMonte } from '../lib/sorteio.ts'
import { TIRAGENS, quantasCartas, tiragemPorId, type Posicao, type Tiragem } from '../lib/tiragens.ts'

/**
 * /tarot/tiragens?tiragem=cruz-celta. As tiragens ficam no menu lateral (chips no celular), e o centro
 * mostra a escolhida: o monte, que se embaralha, a mesa com o lugar de cada carta e o que cada posição pergunta.
 */
export function TarotTiragens() {
  const [params] = useSearchParams()
  const tiragem = tiragemPorId(params.get('tiragem') ?? '') ?? TIRAGENS[0]

  return (
    <div data-testid="pagina-tiragens" className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 pt-6 md:flex-row md:flex-wrap md:items-start md:gap-8 md:p-8">
      <div className="flex flex-col gap-2 md:basis-full">
        <p className="rotulo">Tarô</p>
        <TarotGuias />
      </div>

      <aside className="flex min-w-0 flex-col gap-4 md:flex-[1_1_220px]">
        <p className="rotulo hidden md:block">Tiragens</p>
        <nav data-testid="tiragens-menu" aria-label="Tiragens">
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0">
            {TIRAGENS.map((t) => {
              const on = t.id === tiragem.id
              return (
                <li key={t.id}>
                  <Link
                    to={`/tarot/tiragens?tiragem=${t.id}`}
                    aria-current={on ? 'page' : undefined}
                    className={cx(
                      'flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-corpo-pequeno max-md:border md:w-full md:rounded-sm md:px-3',
                      on ? 'bg-ametista-suave font-semibold text-luar max-md:border-transparent' : 'text-nevoa hover:text-luar max-md:border-contorno',
                    )}
                  >
                    <span className="md:flex-1">{t.nome}</span>
                    <span className="hidden md:inline">{t.posicoes.length}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <main data-testid="tiragem" data-tiragem={tiragem.id} className="flex min-w-0 flex-col gap-8 max-md:mt-2 md:flex-[999_1_560px]">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h1 className="font-serif text-titulo md:text-display">{tiragem.nome}</h1>
            <span className="text-corpo-pequeno text-nevoa">{quantasCartas(tiragem)}</span>
          </div>
          <p className="max-w-[60ch] text-nevoa">{tiragem.resumo}</p>
        </div>

        <Leitura key={tiragem.id} tiragem={tiragem} />
      </main>
    </div>
  )
}

// ——— Estado da leitura ———

type Fase = 'novo' | 'embaralhado' | 'na-mesa'

interface Estado {
  fase: Fase
  /** O que está no monte, de cima para baixo. */
  monte: CartaDoMonte[]
  /** As cartas na mesa, na ordem das posições. */
  tiradas: CartaDoMonte[]
  /** Quais cartas da mesa já foram viradas. */
  reveladas: boolean[]
}

const CODES = CARDS.map((c) => c.code)
const POR_CODE = new Map(CARDS.map((c) => [c.code, c]))
const estadoNovo = (): Estado => ({ fase: 'novo', monte: monteNovo(CODES), tiradas: [], reveladas: [] })

// A leitura em andamento fica guardada na aba do navegador: abrir uma carta e voltar não perde a mesa.
const CHAVE_LEITURA = 'yule.tarot.leitura'
// Com ou sem invertidas é uma preferência, guardada de vez.
const CHAVE_INVERTIDAS = 'yule.tarot.invertidas'

function lerLeitura(tiragem: Tiragem): Estado | null {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE_LEITURA) ?? 'null') as { tiragem: string; estado: Estado } | null
    if (!salvo || salvo.tiragem !== tiragem.id) return null
    const e = salvo.estado
    const todas = [...e.monte, ...e.tiradas]
    const valida =
      ['novo', 'embaralhado', 'na-mesa'].includes(e.fase) &&
      todas.length === CODES.length &&
      new Set(todas.map((c) => c.code)).size === CODES.length &&
      todas.every((c) => POR_CODE.has(c.code)) &&
      e.tiradas.length === (e.fase === 'na-mesa' ? tiragem.posicoes.length : 0) &&
      e.reveladas.length === e.tiradas.length
    return valida ? e : null
  } catch {
    return null
  }
}

const prefereMenosMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const DURACAO_EMBARALHAR = 900

/** O monte, a mesa e as posições de uma tiragem: embaralhar, tirar as cartas e virar uma a uma. */
function Leitura({ tiragem }: { tiragem: Tiragem }) {
  const [estado, setEstado] = useState<Estado>(() => lerLeitura(tiragem) ?? estadoNovo())
  const [embaralhando, setEmbaralhando] = useState(false)
  const [invertidas, setInvertidas] = useState(() => localStorage.getItem(CHAVE_INVERTIDAS) !== 'nao')
  const timer = useRef<number | undefined>(undefined)
  const n = tiragem.posicoes.length

  useEffect(() => {
    sessionStorage.setItem(CHAVE_LEITURA, JSON.stringify({ tiragem: tiragem.id, estado }))
  }, [tiragem.id, estado])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function alternarInvertidas() {
    localStorage.setItem(CHAVE_INVERTIDAS, invertidas ? 'nao' : 'sim')
    setInvertidas(!invertidas)
  }

  function embaralharMonte() {
    // O sorteio acontece já; a animação só acompanha.
    const monte = embaralhar(estado.monte, invertidas)
    setEmbaralhando(true)
    timer.current = window.setTimeout(
      () => {
        setEstado({ ...estado, fase: 'embaralhado', monte })
        setEmbaralhando(false)
      },
      prefereMenosMovimento() ? 0 : DURACAO_EMBARALHAR,
    )
  }

  function tirarCartas() {
    const { tiradas, resto } = tirar(estado.monte, n)
    setEstado({ fase: 'na-mesa', monte: resto, tiradas, reveladas: tiradas.map(() => false) })
  }

  const virar = (i: number) => setEstado({ ...estado, reveladas: estado.reveladas.map((r, j) => r || j === i) })
  const virarTodas = () => setEstado({ ...estado, reveladas: estado.reveladas.map(() => true) })
  const recomecar = () => setEstado(estadoNovo())

  const naMesa = estado.fase === 'na-mesa'
  const viradas = estado.reveladas.filter(Boolean).length
  const tirarRotulo = n === 1 ? 'Tirar a carta' : `Tirar ${n} cartas`

  let aviso: string
  if (embaralhando) aviso = 'Embaralhando…'
  else if (estado.fase === 'novo') aviso = 'Pense na sua pergunta e embaralhe o monte quando quiser começar.'
  else if (estado.fase === 'embaralhado')
    aviso = `Monte embaralhado. Embaralhe de novo se quiser, ou ${n === 1 ? 'tire a carta' : 'tire as cartas'}.`
  else if (viradas < n) aviso = `${viradas} de ${n} ${n === 1 ? 'carta virada' : 'cartas viradas'}. Toque numa carta para virá-la.`
  else aviso = n === 1 ? 'A carta está virada.' : 'Todas as cartas estão viradas.'

  return (
    <>
      <section aria-label="Mesa" className="flex flex-col gap-4">
        <div data-testid="tiragem-area" className="flex flex-col items-center gap-8 rounded-md bg-noite-elevada p-4 md:p-8">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            <Monte embaralhando={embaralhando} restantes={estado.monte.length} />
            <div className="flex w-[200px] flex-col gap-2">
              {naMesa ? (
                <>
                  {viradas < n && <Button onClick={virarTodas}>Virar todas</Button>}
                  <Button onClick={recomecar}>Recomeçar</Button>
                </>
              ) : (
                <>
                  <Button onClick={embaralharMonte} disabled={embaralhando}>
                    {estado.fase === 'novo' ? 'Embaralhar' : 'Embaralhar de novo'}
                  </Button>
                  {estado.fase === 'embaralhado' && (
                    <Button onClick={tirarCartas} disabled={embaralhando}>
                      {tirarRotulo}
                    </Button>
                  )}
                  <Interruptor ligado={invertidas} onChange={alternarInvertidas} disabled={embaralhando}>
                    Cartas invertidas
                  </Interruptor>
                </>
              )}
            </div>
          </div>
          <Mesa tiragem={tiragem} estado={estado} onVirar={virar} />
        </div>
        <p data-testid="tiragem-aviso" aria-live="polite" className="text-corpo-pequeno text-nevoa">
          {aviso}
        </p>
      </section>

      <section aria-labelledby="posicoes" className="flex flex-col gap-4">
        <h2 id="posicoes" className="font-serif text-subtitulo">
          As posições
        </h2>
        <ol aria-label="Posições" className="flex flex-col gap-4">
          {tiragem.posicoes.map((p, i) => {
            const tirada = estado.reveladas[i] ? estado.tiradas[i] : undefined
            const carta = tirada ? POR_CODE.get(tirada.code) : undefined
            return (
              <li key={i} data-testid="posicao" className="flex gap-2 text-corpo-pequeno">
                <span className="w-6 shrink-0 text-right font-semibold text-nevoa">{i + 1}</span>
                <div className="flex flex-col gap-1">
                  <p>
                    <span className="font-semibold text-luar">{p.nome}.</span> <span className="text-nevoa">{p.sentido}</span>
                  </p>
                  {tirada && carta && (
                    <p data-testid="posicao-carta">
                      <Link to={`/tarot/${cardSlug(carta)}`} className="inline-flex min-h-11 min-w-11 items-center font-semibold text-luar underline underline-offset-4 hover:text-ametista">
                        {carta.name}
                      </Link>
                      {tirada.invertida && <span className="text-nevoa"> · invertida</span>}
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
    </>
  )
}

// ——— Peças da mesa ———

/** O verso das cartas: moldura em ametista e a lua crescente com uma estrela. */
function Verso({ className }: { className?: string }) {
  return (
    <div className={cx('flex h-full w-full items-center justify-center rounded-sm border border-contorno bg-noite p-1', className)}>
      <div className="flex h-full w-full items-center justify-center rounded-[3px] border border-ametista">
        <svg viewBox="0 0 24 24" className="h-auto w-1/2 max-w-8 shrink-0 text-ametista" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5a7 7 0 1 0 0 14 5.5 5.5 0 1 1 0-14z" />
          <path d="m16 9 .8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.3z" fill="currentColor" stroke="none" />
        </svg>
      </div>
    </div>
  )
}

/** O monte virado para baixo. Ao embaralhar, as duas cartas de cima se abrem para os lados e voltam. */
function Monte({ embaralhando, restantes }: { embaralhando: boolean; restantes: number }) {
  return (
    <figure data-testid="baralho" data-embaralhando={embaralhando || undefined} className="flex flex-col items-center gap-2">
      <div className="relative h-[126px] w-[78px]" aria-hidden="true">
        <Verso className="absolute left-1.5 top-1.5 !h-[120px] !w-[72px]" />
        <Verso className="absolute left-1 top-1 !h-[120px] !w-[72px]" />
        <Verso
          className={cx('absolute left-0.5 top-0.5 !h-[120px] !w-[72px]', embaralhando && 'motion-safe:animate-[embaralhar-dir_450ms_ease-in-out_2]')}
        />
        <Verso className={cx('absolute left-0 top-0 !h-[120px] !w-[72px]', embaralhando && 'motion-safe:animate-[embaralhar-esq_450ms_ease-in-out_2]')} />
      </div>
      <figcaption className="text-corpo-pequeno text-nevoa">
        {restantes} {restantes === 1 ? 'carta' : 'cartas'} no monte
      </figcaption>
    </figure>
  )
}

/** Interruptor liga/desliga com área de toque de 44px. */
function Interruptor({ ligado, onChange, disabled, children }: { ligado: boolean; onChange: () => void; disabled?: boolean; children: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={onChange}
      disabled={disabled}
      className="flex min-h-11 items-center justify-between gap-2 rounded-sm px-1 text-corpo-pequeno text-luar disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
      <span className={cx('flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5', ligado ? 'border-ametista bg-ametista' : 'border-contorno')}>
        <span className={cx('h-4 w-4 rounded-full transition-transform', ligado ? 'translate-x-4 bg-noite' : 'bg-nevoa')} />
      </span>
    </button>
  )
}

// Medidas da mesa: cada carta tem 72×120 e ocupa uma célula de 86×134. A mesa encolhe junto com a tela.
const CARTA_L = 72
const CARTA_A = 120
const CELULA_L = 86
const CELULA_A = 134

/** Onde fica a carta da posição, em % da mesa. A carta deitada usa a mesma caixa, girada. */
function lugar(p: Posicao, largura: number, altura: number): CSSProperties {
  return {
    left: `${((p.x * CELULA_L) / largura) * 100}%`,
    top: `${((p.y * CELULA_A) / altura) * 100}%`,
    width: `${(CARTA_L / largura) * 100}%`,
    height: `${(CARTA_A / altura) * 100}%`,
    transform: p.deitada ? 'rotate(90deg)' : undefined,
  }
}

/** Número da posição. Na carta deitada, gira de volta para ficar de pé. */
function Numero({ i, p, className }: { i: number; p: Posicao; className?: string }) {
  return (
    <span
      className={cx('pointer-events-none absolute flex h-6 w-6 items-center justify-center text-corpo-pequeno font-semibold text-luar', className)}
      style={p.deitada ? { transform: 'rotate(-90deg)' } : undefined}
    >
      {i + 1}
    </span>
  )
}

/** A mesa: os lugares vazios antes de tirar e, depois, as cartas, que viram ao toque. */
function Mesa({ tiragem, estado, onVirar }: { tiragem: Tiragem; estado: Estado; onVirar: (i: number) => void }) {
  const largura = Math.max(...tiragem.posicoes.map((p) => p.x)) * CELULA_L + CARTA_L
  const altura = Math.max(...tiragem.posicoes.map((p) => p.y)) * CELULA_A + CARTA_A
  const naMesa = estado.fase === 'na-mesa'

  return (
    <div className="flex w-full min-w-0 justify-center">
      <div data-testid="tiragem-mesa" className="relative w-full" style={{ maxWidth: largura, aspectRatio: `${largura} / ${altura}` }}>
        {tiragem.posicoes.map((p, i) => {
          const tirada = estado.tiradas[i]
          const carta = naMesa && tirada ? POR_CODE.get(tirada.code) : undefined
          return (
            <div key={i} className="absolute" style={lugar(p, largura, altura)}>
              {carta ? (
                <CartaNaMesa i={i} p={p} carta={carta} invertida={tirada.invertida} revelada={estado.reveladas[i]} onVirar={() => onVirar(i)} />
              ) : (
                <div data-testid="lugar" className="relative h-full w-full rounded-sm border border-dashed border-contorno bg-noite">
                  <Numero i={i} p={p} className="left-1/2 top-1 -ml-3" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CartaNaMesa({
  i,
  p,
  carta,
  invertida,
  revelada,
  onVirar,
}: {
  i: number
  p: Posicao
  carta: TarotCard
  invertida: boolean
  revelada: boolean
  onVirar: () => void
}) {
  const faces = (
    <div
      className="relative h-full w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-500"
      style={{ transform: revelada ? 'rotateY(180deg)' : undefined }}
    >
      <div className="absolute inset-0 [backface-visibility:hidden]">
        <Verso />
        <Numero i={i} p={p} className="left-1/2 top-1 -ml-3" />
      </div>
      <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
        <img
          src={cardImage(carta)}
          alt=""
          width={400}
          height={690}
          className="h-full w-full rounded-sm bg-noite object-cover"
          style={invertida ? { transform: 'rotate(180deg)' } : undefined}
        />
        <Numero i={i} p={p} className="left-1 top-1 rounded-full bg-noite" />
      </div>
    </div>
  )

  return (
    <div
      data-testid="carta-na-mesa"
      data-carta={revelada ? carta.code : undefined}
      data-invertida={(revelada && invertida) || undefined}
      role={revelada ? 'img' : undefined}
      aria-label={revelada ? `${i + 1}, ${p.nome}: ${carta.name}${invertida ? ', invertida' : ''}` : undefined}
      className="relative h-full w-full [perspective:800px] motion-safe:animate-[dar-carta_400ms_ease-out_both]"
      style={{ animationDelay: `${i * 90}ms` }}
    >
      {faces}
      {/* Enquanto está para baixo, a carta inteira é o botão de virar. */}
      {!revelada && (
        <button type="button" aria-label={`Virar a carta ${i + 1}, ${p.nome}`} onClick={onVirar} className="absolute inset-0 rounded-sm" />
      )}
    </div>
  )
}
