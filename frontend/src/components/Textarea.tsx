import type { TextareaHTMLAttributes } from 'react'
import { cx } from './cx.ts'

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Cor do fundo: deve contrastar com a superfície onde o campo está. */
  surface?: 'noite' | 'noite-elevada'
}

export default function Textarea({ surface = 'noite-elevada', className, ...rest }: Props) {
  return (
    <textarea
      className={cx(
        'w-full rounded-sm border border-contorno px-4 py-3 text-corpo text-luar placeholder:text-nevoa',
        surface === 'noite' ? 'bg-noite' : 'bg-noite-elevada',
        className,
      )}
      {...rest}
    />
  )
}
