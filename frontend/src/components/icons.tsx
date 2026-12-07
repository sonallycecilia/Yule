import type { ReactNode } from 'react'
import { BookOpen, CalendarDays, Gem, Moon, Sparkles, type LucideProps } from 'lucide-react'

/** Carta com estrela — o Lucide não tem um ícone de tarô; mesmo estilo de traço. */
export function TarotIcon({ size = 24, strokeWidth = 1.75, ...rest }: LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <path d="m12 8 1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" />
    </svg>
  )
}

/** Símbolo de cada naipe do tarô (bastão, taça, espada, pentáculo). O Lucide não tem; mesmo traço. */
const NAIPE_PATHS: Record<'paus' | 'copas' | 'espadas' | 'ouros', ReactNode> = {
  paus: (
    <>
      <path d="m5 20 13-13" />
      <path d="M15 4c2.5-.5 4.5.5 5 3-2.5.5-4.5-.5-5-3z" />
      <path d="M10 10c-1.5-1.5-1.5-4 0-6 1.5 2 1.5 4.5 0 6z" />
    </>
  ),
  copas: (
    <>
      <path d="M6 3h12v4a6 6 0 0 1-12 0z" />
      <path d="M12 13v5M8 21h8" />
    </>
  ),
  espadas: (
    <>
      <path d="M12 2 10 5v11h4V5z" />
      <path d="M7 16h10M12 16v6" />
    </>
  ),
  ouros: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 5 16.1 17.7 5.3 9.8h13.4L7.9 17.7z" />
    </>
  ),
}

export function NaipeIcon({ naipe, size = 20, strokeWidth = 1.75, ...rest }: LucideProps & { naipe: keyof typeof NAIPE_PATHS }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {NAIPE_PATHS[naipe]}
    </svg>
  )
}

export const NAV_ITEMS = [
  { to: '/', label: 'Hoje', Icon: Moon, end: true },
  { to: '/diario', label: 'Diário', Icon: BookOpen, end: false },
  { to: '/grimorio', label: 'Grimório', Icon: Gem, end: false },
  { to: '/tarot', label: 'Tarô', Icon: TarotIcon, end: false },
  { to: '/sabbats', label: 'Sabbaths', Icon: Sparkles, end: false },
  { to: '/calendario', label: 'Calendário', Icon: CalendarDays, end: false },
] as const

/** Lua crescente com estrelas, a marca da barra do céu do mês. Mesmo traço do Lucide. */
export function SkyIcon({ size = 24, strokeWidth = 1.75, ...rest }: LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d="M14.5 4.5a8 8 0 1 0 5 13.8 6.5 6.5 0 0 1-5-13.8z" />
      <path d="m18 2.5.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
      <path d="M21 9.5v2M20 10.5h2" />
      <circle cx="9" cy="12" r=".6" fill="currentColor" stroke="none" />
      <circle cx="11.5" cy="16" r=".6" fill="currentColor" stroke="none" />
    </svg>
  )
}
