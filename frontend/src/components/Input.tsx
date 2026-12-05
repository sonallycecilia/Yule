import type { InputHTMLAttributes } from 'react'
import { cx } from './cx.ts'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  /** `caixa`: campo com borda; `linha`: só a linha de baixo, para o título da entrada. */
  appearance?: 'caixa' | 'linha'
}

export default function Input({ appearance = 'caixa', className, ...rest }: Props) {
  return (
    <input
      className={cx(
        'text-luar placeholder:text-nevoa',
        appearance === 'caixa' &&
          'min-h-11 px-3 rounded-sm bg-noite-elevada border border-contorno text-corpo-pequeno',
        appearance === 'linha' &&
          'py-2 bg-transparent border-0 border-b border-contorno font-serif text-subtitulo',
        className,
      )}
      {...rest}
    />
  )
}
