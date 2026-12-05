import { useId } from 'react'

type Surface = 'noite' | 'noite-elevada' | 'ametista-suave'

// Classes literais para o Tailwind encontrar.
const SHADOW: Record<Surface, string> = {
  noite: 'fill-noite',
  'noite-elevada': 'fill-noite-elevada',
  'ametista-suave': 'fill-ametista-suave',
}

interface Props {
  /** Fração iluminada, 0–1. */
  illumination: number
  /** Crescente (luz à direita) ou minguante (luz à esquerda). */
  waxing: boolean
  size?: number
  /** Cor da superfície atrás da lua; a sombra é pintada com ela. */
  surface?: Surface
  /** Lua cheia em ouro (marca a data especial). */
  goldFull?: boolean
  /** Contorno fino em `linha`, como na lua grande da tela Hoje. */
  outline?: boolean
  /** Texto para leitores de tela. Sem ele, o desenho é decorativo. */
  label?: string
}

/** Área iluminada (0–1) quando um círculo de sombra de mesmo raio está deslocado `d` raios. */
function litFraction(d: number) {
  const lens = 2 * Math.acos(d / 2) - (d / 2) * Math.sqrt(4 - d * d)
  return 1 - lens / Math.PI
}

/** Deslocamento (em raios) da sombra para que a área iluminada seja `f`. */
function shadowOffset(f: number) {
  let lo = 0
  let hi = 2
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (litFraction(mid) < f) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Lua desenhada com dois círculos: o disco em `lua` e a sombra na cor da superfície. */
export default function MoonPhase({
  illumination,
  waxing,
  size = 32,
  surface = 'noite-elevada',
  goldFull = false,
  outline = false,
  label,
}: Props) {
  const clip = useId()
  const R = 46
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  let body
  if (illumination <= 0.02) {
    body = <circle cx="50" cy="50" r={R} className="fill-ametista-suave stroke-contorno" strokeWidth={size < 48 ? 3 : 1} />
  } else if (illumination >= 0.98) {
    body = <circle cx="50" cy="50" r={R} className={goldFull ? 'fill-ouro' : 'fill-lua'} />
  } else {
    const d = shadowOffset(illumination) * R
    body = (
      <>
        <clipPath id={clip}>
          <circle cx="50" cy="50" r={R} />
        </clipPath>
        <circle cx="50" cy="50" r={R} className="fill-lua" />
        <circle
          cx={waxing ? 50 - d : 50 + d}
          cy="50"
          r={R + 0.5}
          className={SHADOW[surface]}
          clipPath={`url(#${clip})`}
        />
      </>
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0" {...a11y}>
      {body}
      {outline && <circle cx="50" cy="50" r={R} fill="none" className="stroke-linha" strokeWidth="0.75" />}
    </svg>
  )
}
