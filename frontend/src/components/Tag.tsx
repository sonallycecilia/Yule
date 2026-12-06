import type { ReactNode } from 'react'
import { cx } from './cx.ts'

/** `destaque`: contorno e texto em ouro sobre `noite` (no Dia, ouro sobre `noite-elevada` não passa de 4.5:1), para palavras-chave (ex.: temas de um sabbat). Não é uma ação. */
export default function Tag({ children, tone = 'padrao' }: { children: ReactNode; tone?: 'padrao' | 'destaque' }) {
  return (
    <span
      className={cx(
        'rounded-sm px-2 py-0.5 text-rotulo font-normal leading-5',
        tone === 'destaque' ? 'border border-ouro bg-noite text-ouro' : 'bg-ametista-suave text-luar',
      )}
    >
      {children}
    </span>
  )
}
