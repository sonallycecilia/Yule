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
