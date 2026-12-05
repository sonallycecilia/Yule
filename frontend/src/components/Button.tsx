import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from './cx.ts'

type Variant = 'primario' | 'secundario' | 'icone'

const base =
  'inline-flex items-center justify-center gap-2 min-h-11 rounded-sm text-corpo-pequeno font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed'

const variants: Record<Variant, string> = {
  primario: 'px-5 bg-ouro text-noite hover:brightness-110',
  secundario: 'px-5 border border-contorno text-luar hover:bg-noite-elevada',
  icone: 'w-11 border border-contorno text-luar hover:bg-noite-elevada',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  /** Se informado, renderiza um link do React Router com a aparência de botão. */
  to?: string
  children: ReactNode
}

export default function Button({ variant = 'secundario', to, className, children, type = 'button', ...rest }: Props) {
  const classes = cx(base, variants[variant], className)
  if (to) {
    return (
      <Link to={to} className={classes} aria-label={rest['aria-label']}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  )
}
