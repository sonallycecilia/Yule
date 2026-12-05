import type { ReactNode } from 'react'
import MoonPhase from './MoonPhase.tsx'

interface Props {
  title: string
  heading: string
  text: string
  /** Fase da lua desenhada como ilustração. */
  illumination?: number
  waxing?: boolean
  action?: ReactNode
}

/** Página simples com título e estado vazio — para seções ainda não construídas. */
export default function EmptyState({ title, heading, text, illumination = 0.35, waxing = true, action }: Props) {
  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-8 px-4 pt-6 md:px-8 md:pt-12">
      <h1 className="font-serif text-titulo md:text-display">{title}</h1>
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-contorno px-4 py-12 text-center md:py-16">
        <MoonPhase illumination={illumination} waxing={waxing} size={96} surface="noite" outline />
        <h2 className="font-serif text-subtitulo">{heading}</h2>
        <p className="max-w-[44ch] text-nevoa">{text}</p>
        {action}
      </div>
    </main>
  )
}
