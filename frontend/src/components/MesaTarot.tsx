import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { cx } from './cx.ts'
import { CARDS, cardImage, cardSlug, type TarotCard } from '../lib/tarot.ts'
import type { Posicao, Tiragem } from '../lib/tiragens.ts'

// As peças da mesa de tarô, usadas na leitura em andamento (/tarot/tiragens) e nas tiragens guardadas
// no diário (/tarot/diario/:id).

export const POR_CODE = new Map(CARDS.map((c) => [c.code, c]))

/** Uma carta posta na mesa. */
export interface CartaPosta {
  code: string
  /** Só conta se a leitura vale com invertidas. */
  invertida: boolean
}

/** O verso das cartas: moldura em ametista e a lua crescente com uma estrela. */
export function Verso({ className }: { className?: string }) {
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

/**
 * A mesa: os lugares vazios (onde as cartas do monte caem) e as cartas já postas, que viram ao toque.
 * `tiradas[i]` é a carta da posição i (null enquanto vazia); `reveladas[i]`, se já foi virada.
 */
export function Mesa({
  tiragem,
  tiradas,
  reveladas,
  comInvertidas,
  alvo = null,
  onVirar,
}: {
  tiragem: Tiragem
  tiradas: (CartaPosta | null)[]
  reveladas: boolean[]
  comInvertidas: boolean
  alvo?: number | null
  onVirar?: (i: number) => void
}) {
  const largura = Math.max(...tiragem.posicoes.map((p) => p.x)) * CELULA_L + CARTA_L
  const altura = Math.max(...tiragem.posicoes.map((p) => p.y)) * CELULA_A + CARTA_A

  return (
    <div className="flex w-full min-w-0 justify-center">
      <div data-testid="tiragem-mesa" className="relative w-full" style={{ maxWidth: largura, aspectRatio: `${largura} / ${altura}` }}>
        {tiragem.posicoes.map((p, i) => {
          const tirada = tiradas[i]
          const carta = tirada ? POR_CODE.get(tirada.code) : undefined
          return (
            <div key={i} data-posicao={i + 1} className="absolute" style={lugar(p, largura, altura)}>
              {tirada && carta ? (
                <CartaNaMesa i={i} p={p} carta={carta} invertida={comInvertidas && tirada.invertida} revelada={reveladas[i]} onVirar={() => onVirar?.(i)} />
              ) : (
                <div
                  data-testid="lugar"
                  data-lugar={i}
                  className={cx(
                    'relative h-full w-full rounded-sm border transition-colors',
                    alvo === i ? 'border-solid border-ametista bg-ametista-suave' : 'border-dashed border-contorno bg-noite',
                  )}
                >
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
  return (
    <div
      data-testid="carta-na-mesa"
      data-carta={revelada ? carta.code : undefined}
      data-invertida={(revelada && invertida) || undefined}
      role={revelada ? 'img' : undefined}
      aria-label={revelada ? `${i + 1}, ${p.nome}: ${carta.name}${invertida ? ', invertida' : ''}` : undefined}
      className="relative h-full w-full [perspective:800px] motion-safe:animate-[dar-carta_300ms_ease-out_both]"
    >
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
      {/* Enquanto está para baixo, a carta inteira é o botão de virar. */}
      {!revelada && (
        <button type="button" aria-label={`Virar a carta ${i + 1}, ${p.nome}`} onClick={onVirar} className="absolute inset-0 rounded-sm" />
      )}
    </div>
  )
}

/** O que cada posição pergunta e, depois de virada, a carta que caiu nela (com link para a carta). */
export function Posicoes({
  tiragem,
  tiradas,
  reveladas,
  comInvertidas,
}: {
  tiragem: Tiragem
  tiradas: (CartaPosta | null)[]
  reveladas: boolean[]
  comInvertidas: boolean
}) {
  return (
    <section aria-labelledby="posicoes" className="flex flex-col gap-4">
      <h2 id="posicoes" className="font-serif text-subtitulo">
        As posições
      </h2>
      <ol aria-label="Posições" className="flex flex-col gap-4">
        {tiragem.posicoes.map((p, i) => {
          const tirada = reveladas[i] ? tiradas[i] : null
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
                    <Link
                      to={`/tarot/${cardSlug(carta)}`}
                      className="inline-flex min-h-11 min-w-11 items-center font-semibold text-luar underline underline-offset-4 hover:text-ametista"
                    >
                      {carta.name}
                    </Link>
                    {comInvertidas && tirada.invertida && <span className="text-nevoa"> · invertida</span>}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/**
 * O significado de cada carta já virada, na ordem das posições: a carta, a posição em que caiu,
 * as palavras-chave e o texto da carta de pé ou invertida. Só aparece depois da primeira carta virada.
 * Sem a tiragem (uma tiragem guardada que saiu do app), as posições ficam só com o número.
 */
export function Significados({
  tiragem,
  tiradas,
  reveladas,
  comInvertidas,
}: {
  tiragem?: Tiragem
  tiradas: (CartaPosta | null)[]
  reveladas: boolean[]
  comInvertidas: boolean
}) {
  const viradas = tiradas.flatMap((tirada, i) => {
    const carta = tirada && reveladas[i] ? POR_CODE.get(tirada.code) : undefined
    return tirada && carta ? [{ i, posicao: tiragem?.posicoes[i]?.nome, carta, invertida: comInvertidas && tirada.invertida }] : []
  })
  if (viradas.length === 0) return null

  return (
    <section data-testid="significados" aria-labelledby="significados" className="flex flex-col gap-4">
      <h2 id="significados" className="font-serif text-subtitulo">
        Significados
      </h2>
      <ol className="flex flex-col gap-4">
        {viradas.map(({ i, posicao, carta, invertida }) => (
          <li
            key={i}
            data-testid="significado"
            data-carta={carta.code}
            className="flex gap-4 rounded-md bg-noite-elevada p-4 motion-safe:animate-[dar-carta_300ms_ease-out_both]"
          >
            <img
              src={cardImage(carta)}
              alt=""
              width={400}
              height={690}
              className="h-[138px] w-20 shrink-0 rounded-sm bg-noite object-cover"
              style={invertida ? { transform: 'rotate(180deg)' } : undefined}
            />
            <div className="flex min-w-0 flex-col gap-2">
              <p className="rotulo">
                {posicao ? `${i + 1} · ${posicao}` : `Posição ${i + 1}`}
              </p>
              <h3 className="flex flex-wrap items-center gap-x-2 font-serif text-subtitulo">
                <Link to={`/tarot/${cardSlug(carta)}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ametista hover:underline">
                  {carta.name}
                </Link>
                {invertida && <span className="font-sans text-corpo-pequeno text-nevoa">invertida</span>}
              </h3>
              <p className="text-corpo-pequeno text-nevoa">{carta.keywords.join(' · ')}</p>
              <p className="max-w-[65ch]">{invertida ? carta.reversed : carta.upright}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
