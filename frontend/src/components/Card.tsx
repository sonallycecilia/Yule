import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from './cx.ts'

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section' | 'aside'
  /** `destaque` usa ametista-suave, para o item em foco (ex.: próxima Lua Cheia). */
  tone?: 'padrao' | 'destaque'
  children: ReactNode
}

export default function Card({ as: Tag = 'div', tone = 'padrao', className, children, ...rest }: Props) {
  return (
    <Tag
      className={cx('rounded-md p-4', tone === 'destaque' ? 'bg-ametista-suave' : 'bg-noite-elevada', className)}
      {...rest}
    >
      {children}
    </Tag>
  )
}
