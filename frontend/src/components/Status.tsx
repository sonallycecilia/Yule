import { ApiError } from '../api/http.ts'
import { cx } from './cx.ts'

/** Texto discreto enquanto os dados chegam. */
export function Carregando({ className, children = 'Carregando…' }: { className?: string; children?: string }) {
  return (
    <p className={cx('text-corpo-pequeno text-nevoa', className)} role="status">
      {children}
    </p>
  )
}

/** Mensagem de erro de uma chamada à API. Erros de validação listam os campos. */
export function ErroApi({ error, className }: { error: unknown; className?: string }) {
  if (!error) return null
  const api = error instanceof ApiError ? error : null
  const fields = api?.problem.errors ?? []
  return (
    <div className={cx('text-corpo-pequeno text-brasa', className)} role="alert">
      <p>{api?.message ?? 'Algo deu errado. Tente de novo.'}</p>
      {fields.length > 0 && (
        <ul className="mt-1 list-inside list-disc">
          {fields.map((f) => (
            <li key={f.field + f.message}>{f.message}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
