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
