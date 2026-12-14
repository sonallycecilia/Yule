import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCreateReading } from '../api/queries.ts'
import Button from '../components/Button.tsx'
import Input from '../components/Input.tsx'
import { Mesa, POR_CODE, Posicoes, Significados, Verso } from '../components/MesaTarot.tsx'
import { ErroApi } from '../components/Status.tsx'
import TarotGuias from '../components/TarotGuias.tsx'
import Textarea from '../components/Textarea.tsx'
import { cx } from '../components/cx.ts'
import { CARDS } from '../lib/tarot.ts'
import { cortarEm, embaralharCom, juntar, monteNovo, type CartaDoMonte, type Metodo, type MetodoAutomatico } from '../lib/sorteio.ts'
import { NOME_DO_METODO, TIRAGENS, metodoParaApi, quantasCartas, tiragemPorId, type Tiragem } from '../lib/tiragens.ts'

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

type Fase = 'novo' | 'aberto'

interface Estado {
  /** `novo`: o monte fechado, para embaralhar. `aberto`: o monte aberto na mesa, para escolher as cartas. */
  fase: Fase
  /** As cartas que estão no monte, de cima para baixo. */
  monte: CartaDoMonte[]
  /** Os jeitos de embaralhar usados nesta leitura, em ordem. */
  embaralhadas: Metodo[]
  /** Se as invertidas valem nesta leitura (fixado ao abrir o monte). */
  comInvertidas: boolean
  /** A carta de cada posição (null enquanto o lugar está vazio). */
  tiradas: (CartaDoMonte | null)[]
  /** Quais cartas da mesa já foram viradas. */
  reveladas: boolean[]
  /** Quando o monte foi aberto (ISO): é a hora da tiragem no diário. */
  abertoEm?: string
  /** O que escrever no diário junto com as cartas. */
  pergunta?: string
  notas?: string
  /** Id da tiragem no diário, depois de salva (para não salvar duas vezes). */
  salva?: string
}

const CODES = CARDS.map((c) => c.code)

/** Os botões de embaralhar, na ordem da mesa, e o que contar depois de cada um. */
const METODOS: { id: Metodo; nome: string; feito: (invertidas: boolean) => string }[] = [
  { id: 'aleatorio', nome: NOME_DO_METODO.aleatorio, feito: () => 'Aleatório: o monte inteiro se misturou de uma vez, com a mesma chance para qualquer ordem.' },
  {
    id: 'intercalar',
    nome: NOME_DO_METODO.intercalar,
    feito: (inv) =>
      `Intercalar: o monte se dividiu em duas metades${inv ? ', uma delas girada,' : ''} e as cartas caíram intercaladas. Umas sete vezes deixam o monte bem misturado.`,
  },
  { id: 'por-cima', nome: NOME_DO_METODO['por-cima'], feito: () => 'Por cima: pequenos blocos saíram do topo e foram empilhados na outra mão. Mistura pouco de cada vez.' },
  {
    id: 'cortar',
    nome: NOME_DO_METODO.cortar,
    feito: () => 'Cortar: você cortou o monte onde quis e juntou os montes na ordem que escolheu.',
  },
  {
    id: 'lavar',
    nome: NOME_DO_METODO.lavar,
    feito: (inv) => `Lavar na mesa: as cartas se espalharam viradas para baixo${inv ? ', girando,' : ''} e se misturaram por inteiro.`,
  },
]

// A leitura em andamento fica guardada na aba do navegador: abrir uma carta e voltar não perde a mesa.
const CHAVE_LEITURA = 'yule.tarot.leitura'
// O monte guarda a ordem entre uma leitura e outra, como um baralho de verdade.
const CHAVE_MONTE = 'yule.tarot.monte'
// Com ou sem invertidas é uma preferência, guardada de vez.
const CHAVE_INVERTIDAS = 'yule.tarot.invertidas'

/** O monte é válido se tem as 78 cartas, cada uma uma vez. */
function monteValido(cartas: unknown): cartas is CartaDoMonte[] {
  if (!Array.isArray(cartas) || cartas.length !== CODES.length) return false
  const codes = cartas.map((c) => (c as CartaDoMonte)?.code)
  return new Set(codes).size === CODES.length && codes.every((c) => POR_CODE.has(c)) && cartas.every((c) => typeof c.invertida === 'boolean')
}

function lerMonte(): CartaDoMonte[] {
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(CHAVE_MONTE) ?? 'null')
    return monteValido(salvo) ? salvo : monteNovo(CODES)
  } catch {
    return monteNovo(CODES)
  }
}

const estadoNovo = (monte: CartaDoMonte[] = lerMonte()): Estado => ({
  fase: 'novo',
  monte,
  embaralhadas: [],
  comInvertidas: true,
  tiradas: [],
  reveladas: [],
})

function lerLeitura(tiragem: Tiragem): Estado | null {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE_LEITURA) ?? 'null') as { tiragem: string; estado: Estado } | null
    if (!salvo || salvo.tiragem !== tiragem.id) return null
    const e = salvo.estado
    const valida =
      ['novo', 'aberto'].includes(e.fase) &&
      Array.isArray(e.embaralhadas) &&
      e.embaralhadas.every((m) => METODOS.some((x) => x.id === m)) &&
      typeof e.comInvertidas === 'boolean' &&
      monteValido([...e.monte, ...e.tiradas.filter((c) => c !== null)]) &&
      e.tiradas.length === (e.fase === 'aberto' ? tiragem.posicoes.length : 0) &&
      e.reveladas.length === e.tiradas.length
    return valida ? e : null
  } catch {
    return null
  }
}

const prefereMenosMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const DURACAO_GESTO = 900

/**
 * O monte, a mesa e as posições de uma tiragem. Primeiro você embaralha, com os jeitos que quiser e quantas
 * vezes quiser; depois abre o monte na mesa e escolhe as cartas arrastando cada uma até um lugar (ou tocando
 * nela, que vai para o próximo lugar vazio); por fim vira uma a uma.
 */
function Leitura({ tiragem }: { tiragem: Tiragem }) {
  const [estado, setEstado] = useState<Estado>(() => lerLeitura(tiragem) ?? estadoNovo())
  const [invertidas, setInvertidas] = useState(() => localStorage.getItem(CHAVE_INVERTIDAS) !== 'nao')
  const [gesto, setGesto] = useState<Metodo | null>(null)
  const [cortando, setCortando] = useState(false)
  const [alvo, setAlvo] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const n = tiragem.posicoes.length

  useEffect(() => {
    sessionStorage.setItem(CHAVE_LEITURA, JSON.stringify({ tiragem: tiragem.id, estado }))
    // Com o monte inteiro na mão, ele fica guardado para a próxima leitura.
    if (estado.fase === 'novo') localStorage.setItem(CHAVE_MONTE, JSON.stringify(estado.monte))
  }, [tiragem.id, estado])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function alternarInvertidas() {
    localStorage.setItem(CHAVE_INVERTIDAS, invertidas ? 'nao' : 'sim')
    setInvertidas(!invertidas)
  }

  function embaralhar(metodo: MetodoAutomatico) {
    if (gesto) return
    // O monte muda já; a animação do gesto só acompanha.
    const monte = embaralharCom(metodo, estado.monte, invertidas)
    setGesto(metodo)
    timer.current = window.setTimeout(
      () => {
        setEstado((e) => ({ ...e, monte, embaralhadas: [...e.embaralhadas, metodo] }))
        setGesto(null)
      },
      prefereMenosMovimento() ? 0 : DURACAO_GESTO,
    )
  }

  function terminarCorte(monte: CartaDoMonte[]) {
    setEstado((e) => ({ ...e, monte, embaralhadas: [...e.embaralhadas, 'cortar'] }))
    setCortando(false)
  }

  function abrir() {
    const tiradas = tiragem.posicoes.map(() => null)
    setEstado((e) => ({
      ...e,
      fase: 'aberto',
      comInvertidas: invertidas,
      tiradas,
      reveladas: tiradas.map(() => false),
      abertoEm: new Date().toISOString(),
    }))
  }

  /** Põe a carta na posição `pos` (ou na primeira vazia). Lugar ocupado não aceita outra carta. */
  function colocar(code: string, pos?: number) {
    setEstado((e) => {
      const i = pos ?? e.tiradas.findIndex((t) => t === null)
      const carta = e.monte.find((c) => c.code === code)
      if (!carta || i < 0 || i >= e.tiradas.length || e.tiradas[i]) return e
      return { ...e, monte: e.monte.filter((c) => c.code !== code), tiradas: e.tiradas.map((t, j) => (j === i ? carta : t)) }
    })
  }

  const virar = (i: number) => setEstado((e) => ({ ...e, reveladas: e.reveladas.map((r, j) => r || (j === i && e.tiradas[j] !== null)) }))
  const virarTodas = () => setEstado((e) => ({ ...e, reveladas: e.tiradas.map((t) => t !== null) }))
  // As cartas da mesa voltam para cima do monte, na ordem das posições.
  const recomecar = () => setEstado((e) => estadoNovo([...e.tiradas.filter((c) => c !== null), ...e.monte]))

  const postas = estado.tiradas.filter(Boolean).length
  const escolhendo = estado.fase === 'aberto' && postas < n
  const completa = estado.fase === 'aberto' && postas === n
  const viradas = estado.reveladas.filter(Boolean).length
  const faltam = n - postas
  const vezes = estado.embaralhadas.length
  const ultimo = METODOS.find((m) => m.id === estado.embaralhadas[vezes - 1])

  let aviso: string
  if (gesto) aviso = 'Embaralhando…'
  else if (cortando) aviso = 'Cortando o monte.'
  else if (estado.fase === 'novo' && !ultimo) aviso = 'Pense na sua pergunta e embaralhe do jeito que quiser, quantas vezes quiser. Depois, abra o monte.'
  else if (estado.fase === 'novo' && ultimo)
    aviso = `${ultimo.feito(invertidas)} Você embaralhou ${vezes === 1 ? '1 vez' : `${vezes} vezes`}. Embaralhe de novo ou abra o monte.`
  else if (postas === 0)
    aviso = `Escolha ${n === 1 ? 'uma carta' : `${n} cartas`}: arraste uma carta do monte até um lugar da mesa, ou toque nela para colocá-la no próximo lugar vazio.`
  else if (escolhendo) aviso = `${faltam === 1 ? 'Falta 1 carta' : `Faltam ${faltam} cartas`}. Toque numa carta da mesa para virá-la.`
  else if (viradas < n) aviso = `${viradas} de ${n} ${n === 1 ? 'carta virada' : 'cartas viradas'}. Toque numa carta para virá-la.`
  else aviso = n === 1 ? 'A carta está virada.' : 'Todas as cartas estão viradas.'

  return (
    <>
      <section aria-label="Mesa" className="flex flex-col gap-4">
        <div data-testid="tiragem-area" className="flex flex-col items-center gap-8 rounded-md bg-noite-elevada p-4 md:p-8">
          {/* Vale para a leitura inteira, então fica no canto, antes de abrir o monte. */}
          {estado.fase === 'novo' && !cortando && (
            <div className="-mb-4 self-start">
              <Interruptor ligado={invertidas} onChange={alternarInvertidas} disabled={gesto !== null}>
                Cartas invertidas
              </Interruptor>
            </div>
          )}
          {cortando ? (
            <Corte monte={estado.monte} invertidas={invertidas} onJuntar={terminarCorte} onCancelar={() => setCortando(false)} />
          ) : escolhendo ? (
            // No celular o monte aberto vem depois da mesa, para os dois caberem na tela.
            <div className="flex w-full flex-col items-center gap-4 max-md:order-last">
              <Leque cartas={estado.monte} onColocar={colocar} onAlvo={setAlvo} />
              <Button onClick={recomecar}>Recomeçar</Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              <Monte restantes={estado.monte.length} gesto={gesto} vezes={estado.fase === 'novo' ? vezes : null} />
              {completa ? (
                <div className="flex w-[200px] flex-col gap-2">
                  {viradas < n && <Button onClick={virarTodas}>Virar todas</Button>}
                  <Button onClick={recomecar}>Recomeçar</Button>
                </div>
              ) : (
                <div className="flex w-[296px] max-w-full flex-col gap-4">
                  <div role="group" aria-labelledby="embaralhar-rotulo" data-testid="embaralhar" className="flex flex-col gap-2">
                    <p id="embaralhar-rotulo" className="rotulo">
                      Embaralhar
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {METODOS.map((m) => (
                        <Button
                          key={m.id}
                          onClick={() => (m.id === 'cortar' ? setCortando(true) : embaralhar(m.id))}
                          disabled={gesto !== null}
                          data-metodo={m.id}
                          className={cx('px-3', m.id === 'lavar' && 'col-span-2')}
                        >
                          {m.nome}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <Button onClick={abrir} disabled={vezes === 0 || gesto !== null}>
                    Abrir o monte
                  </Button>
                </div>
              )}
            </div>
          )}
          <Mesa
            tiragem={tiragem}
            tiradas={estado.tiradas}
            reveladas={estado.reveladas}
            comInvertidas={estado.comInvertidas}
            alvo={alvo}
            onVirar={virar}
          />
        </div>
        <p data-testid="tiragem-aviso" aria-live="polite" className="text-corpo-pequeno text-nevoa">
          {aviso}
        </p>
      </section>

      <Posicoes tiragem={tiragem} tiradas={estado.tiradas} reveladas={estado.reveladas} comInvertidas={estado.comInvertidas} />

      <Significados tiragem={tiragem} tiradas={estado.tiradas} reveladas={estado.reveladas} comInvertidas={estado.comInvertidas} />

      {completa && viradas === n && <Guardar tiragem={tiragem} estado={estado} onMudar={(m) => setEstado((e) => ({ ...e, ...m }))} />}
    </>
  )
}

/**
 * Com todas as cartas viradas, a tiragem pode ir para o diário do tarô, com a pergunta e as anotações.
 * A Lua do momento é calculada pelo servidor. Depois de salva, vira um link para ela no diário.
 */
function Guardar({ tiragem, estado, onMudar }: { tiragem: Tiragem; estado: Estado; onMudar: (m: Partial<Estado>) => void }) {
  const salvar = useCreateReading()

  if (estado.salva) {
    return (
      <section data-testid="guardar" aria-labelledby="guardar" className="flex flex-wrap items-center gap-4 rounded-md border border-contorno p-4">
        <h2 id="guardar" className="sr-only">
          Guardar no diário
        </h2>
        <p role="status" className="flex-1 text-corpo-pequeno text-nevoa">
          Esta tiragem está guardada no seu diário do tarô.
        </p>
        <Button to={`/tarot/diario/${estado.salva}`}>Ver no diário</Button>
      </section>
    )
  }

  function enviar() {
    salvar.mutate(
      {
        spread: tiragem.id,
        question: (estado.pergunta ?? '').trim(),
        notes: (estado.notas ?? '').trim(),
        readingDate: estado.abertoEm,
        withReversed: estado.comInvertidas,
        shuffles: estado.embaralhadas.map(metodoParaApi),
        cards: estado.tiradas.map((c, i) => ({ position: i + 1, card: c!.code, reversed: estado.comInvertidas && c!.invertida })),
      },
      { onSuccess: (r) => onMudar({ salva: r.id }) },
    )
  }

  return (
    <section data-testid="guardar" aria-labelledby="guardar" className="flex flex-col gap-4">
      <h2 id="guardar" className="font-serif text-subtitulo">
        Guardar no diário
      </h2>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          enviar()
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="pergunta" className="rotulo">
            Pergunta
          </label>
          <Input
            id="pergunta"
            maxLength={500}
            value={estado.pergunta ?? ''}
            onChange={(e) => onMudar({ pergunta: e.target.value })}
            placeholder="O que você perguntou às cartas"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="notas" className="rotulo">
            Anotações
          </label>
          <Textarea
            id="notas"
            rows={4}
            maxLength={20000}
            value={estado.notas ?? ''}
            onChange={(e) => onMudar({ notas: e.target.value })}
            placeholder="O que a tiragem disse para você"
          />
        </div>
        <ErroApi error={salvar.error} />
        <Button type="submit" disabled={salvar.isPending} className="self-start">
          {salvar.isPending ? 'Salvando…' : 'Salvar no diário'}
        </Button>
      </form>
    </section>
  )
}


/** Animação de cada camada do monte (de cima para baixo) em cada gesto. */
// O corte não tem gesto automático: é você quem corta (veja Corte).
const ANIMACAO: Record<MetodoAutomatico, (string | undefined)[]> = {
  aleatorio: ['motion-safe:animate-[gesto-agitar_300ms_ease-in-out_3]', 'motion-safe:animate-[gesto-agitar_300ms_ease-in-out_3_reverse]'],
  intercalar: ['motion-safe:animate-[gesto-abrir-esq_450ms_ease-in-out_2]', 'motion-safe:animate-[gesto-abrir-dir_450ms_ease-in-out_2]'],
  'por-cima': [
    'motion-safe:animate-[gesto-subir_300ms_ease-in-out_3]',
    'motion-safe:animate-[gesto-subir_300ms_ease-in-out_3] [animation-delay:150ms]',
  ],
  lavar: [
    'motion-safe:animate-[gesto-lavar-a_900ms_ease-in-out]',
    'motion-safe:animate-[gesto-lavar-b_900ms_ease-in-out]',
    'motion-safe:animate-[gesto-lavar-c_900ms_ease-in-out]',
  ],
}

/** O monte fechado, virado para baixo. Cada jeito de embaralhar tem o seu gesto. */
function Monte({ restantes, gesto, vezes }: { restantes: number; gesto?: Metodo | null; vezes?: number | null }) {
  const camadas = gesto && gesto !== 'cortar' ? ANIMACAO[gesto] : []
  return (
    <figure data-testid="baralho" data-gesto={gesto ?? undefined} className="flex flex-col items-center gap-2">
      <div className="relative h-[126px] w-[78px]" aria-hidden="true">
        <Verso className="absolute left-1.5 top-1.5 !h-[120px] !w-[72px]" />
        <Verso className={cx('absolute left-1 top-1 !h-[120px] !w-[72px]', camadas[2])} />
        <Verso className={cx('absolute left-0.5 top-0.5 !h-[120px] !w-[72px]', camadas[1])} />
        <Verso className={cx('absolute left-0 top-0 !h-[120px] !w-[72px]', camadas[0])} />
      </div>
      <figcaption className="flex flex-col items-center text-corpo-pequeno text-nevoa">
        <span>
          {restantes} {restantes === 1 ? 'carta' : 'cartas'} no monte
        </span>
        {vezes != null && (
          <span data-testid="vezes">{vezes === 0 ? 'ainda não embaralhado' : `embaralhado ${vezes === 1 ? '1 vez' : `${vezes} vezes`}`}</span>
        )}
      </figcaption>
    </figure>
  )
}

// ——— Cortar à mão ———

/** Altura de cada carta no monte visto de lado (78 cartas = 234px). */
const ALTURA_CARTA = 3
const MAX_MONTES = 3

/**
 * O corte feito por você: o monte aparece de lado, você escolhe a altura (tocando ou arrastando para o lado)
 * e as cartas de cima viram outro monte, até três. Depois toca nos montes na ordem em que quer juntá-los.
 */
function Corte({
  monte,
  invertidas,
  onJuntar,
  onCancelar,
}: {
  monte: CartaDoMonte[]
  invertidas: boolean
  onJuntar: (novo: CartaDoMonte[]) => void
  onCancelar: () => void
}) {
  const [montes, setMontes] = useState<CartaDoMonte[][]>([monte])
  const [girados, setGirados] = useState<boolean[]>([false])
  const [juntando, setJuntando] = useState(false)
  const [ordem, setOrdem] = useState<number[]>([])

  // As cartas de cima saem para a direita do monte cortado.
  function cortarMonte(i: number, k: number) {
    if (montes.length >= MAX_MONTES) return
    const [cima, baixo] = cortarEm(montes[i], k)
    setMontes((m) => [...m.slice(0, i), baixo, cima, ...m.slice(i + 1)])
    setGirados((g) => [...g.slice(0, i), g[i], g[i], ...g.slice(i + 1)])
  }

  function escolher(i: number) {
    if (ordem.includes(i)) return
    const nova = [...ordem, i]
    if (nova.length === montes.length) onJuntar(juntar(montes, nova, girados))
    else setOrdem(nova)
  }

  const instrucao = juntando
    ? 'Toque nos montes na ordem em que quer juntá-los: o primeiro fica por cima.'
    : montes.length === 1
      ? 'Toque no monte na altura em que quer cortar, ou segure ali e arraste para o lado. A linha mostra quantas cartas ficam por cima.'
      : montes.length < MAX_MONTES
        ? 'Corte um dos montes de novo, se quiser três, ou junte os montes.'
        : 'Três montes. Agora junte os montes.'

  return (
    <div data-testid="corte" className="flex w-full flex-col items-center gap-4">
      <p className="rotulo">Cortar</p>
      <ul className="flex flex-wrap items-end justify-center gap-8">
        {montes.map((m, i) => (
          <li key={`${i}-${m.length}-${m[0]?.code}`}>
            <Pilha
              i={i}
              cartas={m.length}
              girado={girados[i]}
              invertidas={invertidas}
              cortavel={!juntando && montes.length < MAX_MONTES && m.length > 1}
              juntando={juntando}
              posicao={ordem.includes(i) ? ordem.indexOf(i) + 1 : null}
              onCortar={(k) => cortarMonte(i, k)}
              onEscolher={() => escolher(i)}
              onGirar={() => setGirados((g) => g.map((x, j) => (j === i ? !x : x)))}
            />
          </li>
        ))}
      </ul>
      <p data-testid="corte-instrucao" aria-live="polite" className="max-w-[48ch] text-center text-corpo-pequeno text-nevoa">
        {instrucao}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {juntando ? (
          ordem.length > 0 && <Button onClick={() => setOrdem([])}>Escolher a ordem de novo</Button>
        ) : (
          <Button onClick={() => setJuntando(true)} disabled={montes.length < 2}>
            Juntar os montes
          </Button>
        )}
        <Button onClick={onCancelar}>Cancelar o corte</Button>
      </div>
    </div>
  )
}

/**
 * Um monte visto de lado, com a borda de cada carta. Para cortar, é um controle deslizante: o ponteiro (ou as
 * setas) escolhe a altura, e soltar (ou Enter) corta ali. Na hora de juntar, vira um botão.
 */
function Pilha({
  i,
  cartas,
  girado,
  invertidas,
  cortavel,
  juntando,
  posicao,
  onCortar,
  onEscolher,
  onGirar,
}: {
  i: number
  cartas: number
  girado: boolean
  invertidas: boolean
  cortavel: boolean
  juntando: boolean
  posicao: number | null
  onCortar: (k: number) => void
  onEscolher: () => void
  onGirar: () => void
}) {
  const [k, setK] = useState(Math.floor(cartas / 2))
  const [linha, setLinha] = useState(false)
  const [puxando, setPuxando] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null)
  const pilha = useRef<HTMLDivElement>(null)
  const altura = cartas * ALTURA_CARTA
  const limitar = (v: number) => Math.max(1, Math.min(cartas - 1, v))
  const kEm = (clientY: number) => limitar(Math.round((clientY - pilha.current!.getBoundingClientRect().top) / ALTURA_CARTA))

  function pressionar(e: PointerEvent<HTMLDivElement>) {
    if (!cortavel || e.button !== 0) return
    setK(kEm(e.clientY))
    setLinha(true)
    setPuxando({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    if (!cortavel) return
    if (puxando) setPuxando({ ...puxando, dx: e.clientX - puxando.x, dy: e.clientY - puxando.y })
    else if (e.pointerType === 'mouse') {
      setK(kEm(e.clientY))
      setLinha(true)
    }
  }

  function soltar() {
    if (!puxando) return
    setPuxando(null)
    setLinha(false)
    onCortar(k)
  }

  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1, PageUp: -5, PageDown: 5 }[e.key]
    if (passo) setK(limitar(k + passo))
    else if (e.key === 'Home') setK(1)
    else if (e.key === 'End') setK(cartas - 1)
    else if (e.key === 'Enter' || e.key === ' ') onCortar(k)
    else return
    e.preventDefault()
    setLinha(true)
  }

  const mostraCorte = cortavel && linha
  const corteEm = mostraCorte ? k * ALTURA_CARTA : 0
  const bordas: CSSProperties = { backgroundImage: 'repeating-linear-gradient(to bottom, var(--contorno) 0 1px, transparent 1px 3px)' }
  const legenda = mostraCorte ? `${k} por cima` : `${cartas} ${cartas === 1 ? 'carta' : 'cartas'}`

  const desenho = (
    <div ref={pilha} className="relative w-[72px]" style={{ height: altura }}>
      {/* a parte de baixo, que fica */}
      <div className="absolute inset-x-0 bottom-0 rounded-sm border border-contorno bg-noite" style={{ ...bordas, top: corteEm }} />
      {/* a parte de cima, que sai quando você puxa */}
      {corteEm > 0 && (
        <div
          className={cx('absolute inset-x-0 top-0 rounded-sm border bg-noite', puxando ? 'border-ametista' : 'border-contorno')}
          style={{ ...bordas, height: corteEm, transform: puxando ? `translate(${puxando.dx}px, ${puxando.dy}px)` : undefined }}
        />
      )}
      {mostraCorte && !puxando && <div className="absolute -inset-x-2 h-0.5 bg-ametista" style={{ top: corteEm - 1 }} />}
      {posicao !== null && (
        <span className="absolute -top-3 left-1/2 -ml-3 flex h-6 w-6 items-center justify-center rounded-full bg-ametista text-corpo-pequeno font-semibold text-noite">
          {posicao}
        </span>
      )}
    </div>
  )

  const nome = `Monte ${i + 1}, ${cartas} ${cartas === 1 ? 'carta' : 'cartas'}${girado ? ', girado' : ''}`

  return (
    <div data-testid="pilha" data-cartas={cartas} className="flex flex-col items-center gap-2">
      {juntando ? (
        <button
          type="button"
          aria-label={posicao ? `${nome}: ${posicao}º` : nome}
          aria-pressed={posicao !== null}
          onClick={onEscolher}
          className="flex min-h-11 min-w-11 items-end justify-center rounded-sm p-2 pt-4 hover:bg-noite"
        >
          {desenho}
        </button>
      ) : cortavel ? (
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${nome}. Escolha onde cortar`}
          aria-valuemin={1}
          aria-valuemax={cartas - 1}
          aria-valuenow={k}
          aria-valuetext={`${k} ${k === 1 ? 'carta' : 'cartas'} por cima`}
          onPointerDown={pressionar}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={() => {
            setPuxando(null)
            setLinha(false)
          }}
          onPointerLeave={() => !puxando && setLinha(false)}
          onKeyDown={tecla}
          onBlur={() => setLinha(false)}
          className="flex min-h-11 min-w-11 cursor-row-resize touch-none select-none items-end justify-center rounded-sm p-2 pt-4"
        >
          {desenho}
        </div>
      ) : (
        <div className="flex items-end justify-center p-2 pt-4">{desenho}</div>
      )}
      <span className="text-corpo-pequeno text-nevoa">{legenda}</span>
      {invertidas && (
        <button
          type="button"
          aria-pressed={girado}
          onClick={onGirar}
          className={cx(
            'flex min-h-11 items-center rounded-sm border px-3 text-corpo-pequeno',
            girado ? 'border-ametista bg-ametista-suave font-semibold text-luar' : 'border-contorno text-luar hover:bg-noite',
          )}
        >
          {girado ? 'Girado' : 'Girar'}
        </button>
      )}
    </div>
  )
}

interface Arrasto {
  code: string
  /** Canto da carta que acompanha o ponteiro, na tela. */
  x: number
  y: number
  largura: number
  altura: number
}

/** O lugar vazio da mesa que está sob o ponto (x, y), se houver. */
function lugarEm(x: number, y: number): number | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-lugar]')
  return el ? Number(el.dataset.lugar) : null
}

/**
 * O monte aberto: as cartas lado a lado, sobrepostas e viradas para baixo. Cada uma se arrasta até um lugar
 * da mesa (mouse ou dedo, por pointer events) ou, num toque ou Enter, vai para o próximo lugar vazio.
 * No teclado é um só ponto de parada: as setas andam pelo monte.
 */
function Leque({ cartas, onColocar, onAlvo }: { cartas: CartaDoMonte[]; onColocar: (code: string, pos?: number) => void; onAlvo: (i: number | null) => void }) {
  const [foco, setFoco] = useState(0)
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const inicio = useRef<{ code: string; x: number; y: number; dx: number; dy: number; largura: number; altura: number; moveu: boolean } | null>(null)
  // Depois de um arrasto o navegador ainda dispara um clique, que não deve pôr a carta no próximo lugar.
  const ignorarClique = useRef(false)
  const botoes = useRef<(HTMLButtonElement | null)[]>([])
  const ponteiro = useRef({ x: 0, y: 0 })
  const quadro = useRef<number | undefined>(undefined)
  const focoAtual = Math.min(foco, cartas.length - 1)

  useEffect(() => () => cancelAnimationFrame(quadro.current ?? 0), [])

  // Enquanto arrasta perto da borda de cima ou de baixo da tela, a página rola sozinha (a mesa pode não caber).
  // Embaixo a faixa é maior, por causa da barra de abas do celular.
  function rolarNaBorda() {
    const s = inicio.current
    if (!s) return
    if (s.moveu) {
      const { x, y } = ponteiro.current
      const alto = window.innerHeight
      const v = y < 80 ? -(80 - y) / 4 : y > alto - 140 ? (y - (alto - 140)) / 4 : 0
      if (v) {
        window.scrollBy(0, v)
        onAlvo(lugarEm(x, y))
      }
    }
    quadro.current = requestAnimationFrame(rolarNaBorda)
  }

  function focar(i: number) {
    const j = Math.max(0, Math.min(i, cartas.length - 1))
    setFoco(j)
    botoes.current[j]?.focus()
  }

  function pressionar(e: PointerEvent<HTMLButtonElement>, code: string) {
    if (e.button !== 0) return
    ignorarClique.current = false
    const r = e.currentTarget.getBoundingClientRect()
    inicio.current = { code, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, largura: r.width, altura: r.height, moveu: false }
    e.currentTarget.setPointerCapture(e.pointerId)
    ponteiro.current = { x: e.clientX, y: e.clientY }
    cancelAnimationFrame(quadro.current ?? 0)
    quadro.current = requestAnimationFrame(rolarNaBorda)
  }

  function mover(e: PointerEvent<HTMLButtonElement>) {
    const s = inicio.current
    if (!s) return
    ponteiro.current = { x: e.clientX, y: e.clientY }
    if (!s.moveu && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6) return
    s.moveu = true
    setArrasto({ code: s.code, x: e.clientX - s.dx, y: e.clientY - s.dy, largura: s.largura, altura: s.altura })
    onAlvo(lugarEm(e.clientX, e.clientY))
  }

  function soltar(e: PointerEvent<HTMLButtonElement>) {
    const s = inicio.current
    inicio.current = null
    cancelAnimationFrame(quadro.current ?? 0)
    if (s?.moveu) {
      ignorarClique.current = true
      const i = lugarEm(e.clientX, e.clientY)
      if (i !== null) onColocar(s.code, i)
    }
    setArrasto(null)
    onAlvo(null)
  }

  function cancelar() {
    inicio.current = null
    cancelAnimationFrame(quadro.current ?? 0)
    setArrasto(null)
    onAlvo(null)
  }

  function clicar(e: MouseEvent<HTMLButtonElement>, code: string, i: number) {
    if (ignorarClique.current) {
      ignorarClique.current = false
      return
    }
    onColocar(code)
    // Pelo teclado (detail 0), o foco segue para a carta que ocupa o lugar da que saiu.
    if (e.detail === 0) requestAnimationFrame(() => focar(Math.min(i, cartas.length - 2)))
  }

  function tecla(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (passo) focar(i + passo)
    else if (e.key === 'Home') focar(0)
    else if (e.key === 'End') focar(cartas.length - 1)
    else return
    e.preventDefault()
  }

  return (
    <>
      <ul data-testid="leque" aria-label="Monte aberto" className="flex flex-wrap justify-center gap-y-2 pl-[30px]">
        {cartas.map((c, i) => (
          <li key={c.code} className="-ml-[30px]">
            <button
              type="button"
              ref={(el) => {
                botoes.current[i] = el
              }}
              data-testid="carta-do-monte"
              tabIndex={i === focoAtual ? 0 : -1}
              aria-label={`Escolher a carta ${i + 1} do monte`}
              onPointerDown={(e) => pressionar(e, c.code)}
              onPointerMove={mover}
              onPointerUp={soltar}
              onPointerCancel={cancelar}
              onClick={(e) => clicar(e, c.code, i)}
              onKeyDown={(e) => tecla(e, i)}
              onFocus={() => setFoco(i)}
              className={cx(
                'block h-[74px] w-11 cursor-grab touch-none select-none rounded-sm transition-transform hover:-translate-y-1.5 focus-visible:-translate-y-1.5 md:h-20 md:w-12',
                'motion-safe:animate-[dar-carta_300ms_ease-out_both]',
                arrasto?.code === c.code && 'opacity-30',
              )}
              style={{ animationDelay: `${i * 6}ms` }}
            >
              <Verso />
            </button>
          </li>
        ))}
      </ul>
      {arrasto && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 rotate-3 cursor-grabbing"
          style={{ left: arrasto.x, top: arrasto.y, width: arrasto.largura, height: arrasto.altura }}
        >
          <Verso className="!border-ametista" />
        </div>
      )}
    </>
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
