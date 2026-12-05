import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authApi } from '../api/endpoints.ts'
import { type ApiError, REFRESH_KEY, session } from '../api/http.ts'
import type { LoginRequest, RegisterRequest, TokenResponse, User } from '../api/types.ts'

type Status = 'carregando' | 'dentro' | 'fora'

interface AuthState {
  status: Status
  user: User | null
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  // Com refresh token guardado, a sessão pode continuar: confirma com /auth/me antes de decidir.
  const [status, setStatus] = useState<Status>(() => (session.refreshToken() ? 'carregando' : 'fora'))
  const [user, setUser] = useState<User | null>(null)

  const end = useCallback(() => {
    session.clear()
    qc.clear()
    setUser(null)
    setStatus('fora')
  }, [qc])

  useEffect(() => {
    if (status !== 'carregando') return
    authApi
      .me()
      .then((u) => {
        setUser(u)
        setStatus('dentro')
      })
      // Servidor fora do ar (status 0): mostra o login, mas guarda o refresh token para a próxima vez.
      .catch((err: ApiError) => (err.status === 0 ? setStatus('fora') : end()))
  }, [status, end])

  useEffect(() => session.onExpired(end), [end])

  // Mantém as abas abertas em acordo: sair numa aba sai em todas; entrar numa aba entra nas outras.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== REFRESH_KEY) return
      if (e.newValue === null) end()
      else if (e.oldValue === null) setStatus('carregando')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [end])

  const begin = useCallback((tokens: TokenResponse) => {
    session.start(tokens)
    setUser(tokens.user)
    setStatus('dentro')
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      login: async (body) => begin(await authApi.login(body)),
      register: async (body) => begin(await authApi.register(body)),
      logout: async () => {
        const token = session.refreshToken()
        if (token) await authApi.logout(token).catch(() => undefined)
        end()
      },
    }),
    [status, user, begin, end],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
