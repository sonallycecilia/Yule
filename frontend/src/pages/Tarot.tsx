import { useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import EmptyState from '../components/EmptyState.tsx'
import Input from '../components/Input.tsx'
import Tag from '../components/Tag.tsx'
import TarotGuias from '../components/TarotGuias.tsx'
import { NaipeIcon } from '../components/icons.tsx'
import { cx } from '../components/cx.ts'
import { useGrimoire } from '../api/queries.ts'
import {
  CARDS,
  GRUPOS,
  NAIPES,
  cardBySlug,
  cardImage,
  cardLabel,
  cardSlug,
  normalize,
  paragraphs,
  type TarotCard,
} from '../lib/tarot.ts'

/** Crédito das imagens e dos textos, no pé das duas páginas. */
function Fonte() {
  return (
    <p className="max-w-[68ch] text-corpo-pequeno text-nevoa">
      Imagens do tarô Rider-Waite-Smith (1909), com arte de Pamela Colman Smith. Textos adaptados de <cite>The Pictorial Key to the Tarot</cite> (1910), de A. E. Waite. Os dois estão em domínio público.
    </p>
  )
}

/** /tarot (aceita ?grupo=maiores|paus|copas|espadas|ouros e ?q=). Segue docs/telas/tarot-{site,app}.html. */
export function TarotLista() {
  const [params, setParams] = useSearchParams()
  const grupo = GRUPOS.find((g) => g.slug === params.get('grupo'))
  const naipeAtivo = NAIPES.find((n) => n.suit === grupo?.slug)
  const q = params.get('q') ?? ''
  const term = normalize(q)
  const visible = (c: TarotCard) =>
    (!grupo || grupo.match(c)) && (!term || normalize(c.name).includes(term) || c.keywords.some((k) => normalize(k).includes(term)))
  const cards = CARDS.filter(visible)
  const maiores = cards.filter((c) => c.arcana === 'maior')
  const naipes = NAIPES.map((n) => ({ ...n, cards: cards.filter((c) => c.suit === n.suit) })).filter((n) => n.cards.length > 0)
  const menores = naipes.reduce((s, n) => s + n.cards.length, 0)

  // O menu dos naipes começa aberto quando um naipe está escolhido.
  const [abertoManual, setAberto] = useState<boolean | null>(null)
  const aberto = abertoManual ?? Boolean(naipeAtivo)

  function setQuery(value: string) {
    const p = new URLSearchParams(params)
    if (value) p.set('q', value)
    else p.delete('q')
    setParams(p, { replace: true })
  }

  const href = (slug: string | null) => {
    const p = new URLSearchParams()
    if (slug) p.set('grupo', slug)
    if (q) p.set('q', q)
    const s = p.toString()
    return `/tarot${s ? `?${s}` : ''}`
  }

  const grupoClasse = (on: boolean) =>
    cx(
      'flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 text-corpo-pequeno md:w-full md:rounded-sm md:px-3',
      'rounded-full max-md:border',
      on ? 'bg-ametista-suave font-semibold text-luar max-md:border-transparent' : 'text-nevoa hover:text-luar max-md:border-contorno',
    )

  return (
    <div data-testid="pagina-tarot" className="mx-auto flex max-w-[1120px] flex-col gap-4 px-4 pt-6 md:flex-row md:flex-wrap md:items-start md:gap-8 md:p-8">
      <div className="flex flex-col gap-2 md:basis-full">
        <h1 className="font-serif text-titulo md:hidden">Tarô</h1>
        <p className="rotulo hidden md:block">Tarô</p>
        <TarotGuias />
        <p className="text-corpo-pequeno text-nevoa md:hidden">As 78 cartas do Rider-Waite-Smith: a imagem, o significado e a carta invertida.</p>
      </div>

      <aside className="flex min-w-0 flex-col gap-4 md:flex-[1_1_220px]">
        <label htmlFor="busca-tarot" className="sr-only">
          Buscar carta
        </label>
        <Input id="busca-tarot" type="search" placeholder="Buscar por nome ou palavra-chave" value={q} onChange={(e) => setQuery(e.target.value)} />
        <p className="rotulo mt-2 hidden md:block">Cartas</p>
        <nav data-testid="tarot-grupos" aria-label="Grupos de cartas" className="flex flex-col gap-2 md:gap-0.5">
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0">
            <li>
              <Link to={href(null)} aria-current={!grupo ? 'page' : undefined} className={grupoClasse(!grupo)}>
                <span className="md:flex-1">Todas</span>
                <span className="hidden md:inline">78</span>
              </Link>
            </li>
            <li>
              <Link to={href('maiores')} aria-current={grupo?.slug === 'maiores' ? 'page' : undefined} className={grupoClasse(grupo?.slug === 'maiores')}>
                <span className="md:flex-1">Arcanos Maiores</span>
                <span className="hidden md:inline">22</span>
              </Link>
            </li>
            <li>
              <button
                type="button"
                data-testid="tarot-naipes-botao"
                aria-expanded={aberto}
                aria-controls="tarot-naipes"
                onClick={() => setAberto(!aberto)}
                className={cx(grupoClasse(false), aberto && 'text-luar max-md:border-ametista')}
              >
                <span className="md:flex-1 md:text-left">Naipes</span>
                <span className="hidden md:inline">56</span>
                <ChevronDown size={18} aria-hidden="true" className={cx('transition-transform', aberto && 'rotate-180')} />
              </button>
            </li>
          </ul>
          <ul
            id="tarot-naipes"
            data-testid="tarot-naipes"
            aria-label="Naipes"
            hidden={!aberto}
            // A classe de display venceria o atributo hidden, então fechado fica só "hidden".
            className={aberto ? 'grid grid-cols-2 gap-2 md:ml-3 md:flex md:flex-col md:gap-0.5 md:border-l md:border-linha md:pl-2' : 'hidden'}
          >
            {NAIPES.map((n) => {
              const on = naipeAtivo?.suit === n.suit
              return (
                <li key={n.suit}>
                  <Link
                    to={href(n.suit)}
                    aria-current={on ? 'page' : undefined}
                    className={cx(
                      'flex min-h-14 items-center gap-3 rounded-md px-3 py-2 text-corpo-pequeno md:min-h-11 md:gap-2 md:rounded-sm md:py-0',
                      on ? 'bg-ametista-suave font-semibold text-luar' : 'text-nevoa hover:text-luar max-md:bg-noite-elevada',
                    )}
                  >
                    <NaipeIcon naipe={n.suit} size={22} className="shrink-0 text-ametista md:h-5 md:w-5" />
                    <span className="flex flex-1 flex-col md:flex-row md:items-center md:justify-between">
                      <span className="font-semibold text-luar md:font-normal md:text-inherit">{n.label}</span>
                      <span className="text-rotulo font-normal">
                        {n.element}
                        <span className="md:hidden"> · 14 cartas</span>
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

      </aside>

      <main className="flex min-w-0 flex-col gap-8 max-md:mt-2 md:flex-[999_1_560px]">
        <div className="hidden flex-col gap-2 md:flex">
          <h1 className="font-serif text-display">{grupo?.label ?? 'As 78 cartas'}</h1>
          <p className="max-w-[60ch] text-nevoa">
            O baralho Rider-Waite-Smith, carta por carta: o que se vê na imagem, o significado e o que muda quando ela sai invertida.
          </p>
        </div>

        <p className="-mb-4 text-corpo-pequeno text-nevoa" aria-live="polite">
          {cards.length > 0
            ? `${cards.length} ${cards.length === 1 ? 'carta' : 'cartas'}`
            : 'Nenhuma carta encontrada. Tente outra palavra ou outro grupo.'}
        </p>

        <div data-testid="tarot-cartas" className="flex flex-col gap-8">
          {maiores.length > 0 && (
            <section data-testid="tarot-secao" data-grupo="maiores" aria-labelledby="secao-maiores" className="flex flex-col gap-4">
              <CabecaSecao id="secao-maiores" titulo="Arcanos Maiores" nivel={2} detalhe={contagem(maiores.length)} />
              <p className="-mt-2 text-corpo-pequeno text-nevoa">Do Louco ao Mundo: os grandes temas e passagens da vida.</p>
              <Grade cards={maiores} />
            </section>
          )}
          {naipes.length > 0 && (
            <section aria-labelledby="secao-menores" className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <CabecaSecao id="secao-menores" titulo="Arcanos Menores" nivel={2} detalhe={contagem(menores)} />
                <p className="text-corpo-pequeno text-nevoa">
                  Quatro naipes de 14 cartas, do Ás ao Rei. Cada naipe é um elemento e fala de uma parte do dia a dia.
                </p>
              </div>
              {naipes.map((n) => (
                <section key={n.suit} data-testid="tarot-secao" data-grupo={n.suit} aria-labelledby={`secao-${n.suit}`} className="flex flex-col gap-4">
                  <CabecaSecao
                    id={`secao-${n.suit}`}
                    titulo={n.label}
                    nivel={3}
                    icone={<NaipeIcon naipe={n.suit} size={22} className="text-ametista" />}
                    detalhe={`${n.element} · ${n.temas}`}
                  />
                  <Grade cards={n.cards} />
                </section>
              ))}
            </section>
          )}
        </div>

        <Fonte />
      </main>
    </div>
  )
}

const contagem = (n: number) => `${n} ${n === 1 ? 'carta' : 'cartas'}`

function CabecaSecao({ id, titulo, nivel, detalhe, icone }: { id: string; titulo: string; nivel: 2 | 3; detalhe: string; icone?: ReactNode }) {
  const H = nivel === 2 ? 'h2' : 'h3'
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
      <H id={id} className={cx('flex items-center gap-2 font-serif', nivel === 2 ? 'text-subtitulo md:text-titulo' : 'text-subtitulo')}>
        {icone}
        {titulo}
      </H>
      <span className="text-corpo-pequeno text-nevoa">{detalhe}</span>
    </div>
  )
}

function Grade({ cards }: { cards: TarotCard[] }) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] sm:gap-4">
      {cards.map((c) => (
        <li key={c.code}>
          <Link to={`/tarot/${cardSlug(c)}`} className="group flex flex-col gap-2">
            <img
              src={cardImage(c)}
              alt=""
              loading="lazy"
              width={400}
              height={690}
              className="aspect-[4/7] w-full rounded-sm bg-noite-elevada object-cover transition-opacity group-hover:opacity-80"
            />
            <span className="text-corpo-pequeno text-luar group-hover:text-ametista">{c.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** /tarot/:carta */
export function TarotCarta() {
  const { carta = '' } = useParams()
  const card = cardBySlug(carta)
  if (!card) {
    return (
      <EmptyState
        title="Tarô"
        heading="Carta não encontrada"
        text="Este endereço não leva a nenhuma das 78 cartas."
        illumination={0}
        action={<Button to="/tarot">Ver todas as cartas</Button>}
      />
    )
  }
  return <CartaConteudo key={card.code} card={card} />
}

function CartaConteudo({ card }: { card: TarotCard }) {
  const i = CARDS.indexOf(card)
  const prev = CARDS[(i + CARDS.length - 1) % CARDS.length]
  const next = CARDS[(i + 1) % CARDS.length]
  const grupo = GRUPOS.find((g) => g.match(card))!

  return (
    <main data-testid="pagina-carta" className="mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-4 md:p-8">
      <Link to={`/tarot?grupo=${grupo.slug}`} className="-mb-4 flex min-h-11 items-center gap-1 self-start text-corpo-pequeno text-nevoa hover:text-luar">
        <ChevronLeft size={18} aria-hidden="true" />
        {grupo.label}
      </Link>

      <div className="flex flex-wrap items-start gap-8">
        <img
          src={cardImage(card)}
          alt={`${card.name}, no tarô Rider-Waite-Smith`}
          width={400}
          height={690}
          data-testid="carta-imagem"
          className="aspect-[4/7] w-[200px] rounded-md bg-noite-elevada object-cover max-md:mx-auto md:w-[280px]"
        />
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="rotulo">{cardLabel(card)}</p>
            <h1 className="font-serif text-titulo md:text-display">{card.name}</h1>
            <ul aria-label="Palavras-chave" className="mt-2 flex flex-wrap gap-2">
              {card.keywords.map((k) => (
                <li key={k}>
                  <Tag>{k}</Tag>
                </li>
              ))}
            </ul>
          </div>

          <FichaDaCarta card={card} />

          <Secao titulo="Na imagem" texto={card.scene} />
          <Secao titulo="Significado" texto={card.upright} />
          <Secao titulo="Invertida" texto={card.reversed} />
        </div>
      </div>

      <nav aria-label="Outras cartas" className="flex flex-wrap justify-between gap-4 border-t border-linha pt-4">
        <Link to={`/tarot/${cardSlug(prev)}`} className="flex min-h-11 items-center gap-1 text-corpo-pequeno text-nevoa hover:text-luar">
          <ChevronLeft size={18} aria-hidden="true" />
          <span className="sr-only">Carta anterior:</span>
          {prev.name}
        </Link>
        <Link to={`/tarot/${cardSlug(next)}`} className="flex min-h-11 items-center gap-1 text-corpo-pequeno text-nevoa hover:text-luar">
          <span className="sr-only">Próxima carta:</span>
          {next.name}
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      </nav>

      <Fonte />
    </main>
  )
}

function Secao({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <section className="flex max-w-[68ch] flex-col gap-2">
      <h2 className="font-serif text-subtitulo">{titulo}</h2>
      {paragraphs(texto).map((p, i) => (
        <p key={i} className="text-nevoa">
          {p}
        </p>
      ))}
    </section>
  )
}

/** Liga a carta às suas anotações: abre a ficha do grimório com o mesmo nome, ou cria uma já preenchida. */
function FichaDaCarta({ card }: { card: TarotCard }) {
  const fichas = useGrimoire({ type: 'TAROT' })
  const ficha = fichas.data?.find((f) => normalize(f.name) === normalize(card.name))

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-corpo-pequeno text-nevoa">
        {ficha ? 'Você já tem uma ficha desta carta no grimório.' : 'Guarde no grimório o que esta carta diz para você.'}
      </p>
      {fichas.isSuccess &&
        (ficha ? (
          <Button to={`/grimorio/${ficha.id}`}>Abrir minha ficha</Button>
        ) : (
          <Button to={`/grimorio/nova?tipo=taro&carta=${cardSlug(card)}`}>Criar ficha da carta</Button>
        ))}
    </Card>
  )
}
