import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../state/AuthContext.tsx'
import MoonPhase from './MoonPhase.tsx'

/** Mostra o conteúdo só com sessão ativa; sem sessão, manda para /entrar e volta depois do login. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'carregando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-noite" role="status" aria-label="Carregando">
        <MoonPhase illumination={0.5} waxing size={48} surface="noite" outline />
      </div>
    )
  }
  if (status === 'fora') {
    const back = location.pathname + location.search
    return <Navigate to={back === '/' ? '/entrar' : `/entrar?volta=${encodeURIComponent(back)}`} replace />
  }
  return <>{children}</>
}
