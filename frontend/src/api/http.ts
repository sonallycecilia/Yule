import type { Problem, TokenResponse } from './types.ts'

/**
 * Endereço da API. No site (e no `npm run dev`, via proxy do Vite) é o mesmo servidor: `/api`.
 * No app Android, defina VITE_API_URL no build (ex.: `http://192.168.0.10:8080`), porque lá
 * `localhost` é o próprio celular. No GitHub Pages o site e a API ficam em servidores diferentes,
 * então o workflow de deploy passa VITE_API_URL com o endereço HTTPS da VM (ex.: `https://api.exemplo.com`).
 */
export const API_BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`

export const REFRESH_KEY = 'yule.refreshToken'

/** Erro de uma chamada à API, com o corpo Problem Details que o backend devolve. */
export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title ?? `Erro ${problem.status}`)
    this.status = problem.status
    this.problem = problem
  }

  /** Mensagem do campo, se o erro for de validação (400 com `errors`). */
  fieldError(field: string): string | undefined {
    return this.problem.errors?.find((e) => e.field === field)?.message
  }
}

// ——— Sessão ———
// O access token (15 min) fica só em memória. O refresh token fica no localStorage, então a
// sessão continua depois de recarregar a página, fechar o navegador ou reiniciar o celular.
// Ele vale 30 dias e cada renovação devolve um novo com mais 30 dias: quem abre o Yule pelo
// menos uma vez por mês não precisa entrar de novo.

let accessToken: string | null = null
const expiredListeners = new Set<() => void>()

export const session = {
  start(tokens: TokenResponse) {
    accessToken = tokens.accessToken
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
  },
  clear() {
    accessToken = null
    localStorage.removeItem(REFRESH_KEY)
  },
  refreshToken: () => localStorage.getItem(REFRESH_KEY),
  /** Avisa quando a sessão acaba sem a pessoa pedir (refresh token vencido ou já usado). */
  onExpired(listener: () => void) {
    expiredListeners.add(listener)
    return () => void expiredListeners.delete(listener)
  },
}

let refreshing: Promise<boolean> | null = null

/**
 * Uma troca de cada vez entre todas as abas abertas. O refresh token só pode ser usado uma vez:
 * sem a trava, duas abas renovando juntas fariam a segunda receber 401 e encerrar a sessão.
 * Com a trava, a segunda aba espera e lê do localStorage o token novo que a primeira gravou.
 */
function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  return navigator.locks ? (navigator.locks.request('yule-refresh', fn) as Promise<T>) : fn()
}

/** Troca o refresh token por um par novo. Chamadas simultâneas na mesma aba esperam a mesma troca. */
function refreshTokens(): Promise<boolean> {
  refreshing ??= withRefreshLock(async () => {
    // Tenta de novo uma vez se outra aba trocou o token enquanto esta esperava a resposta.
    for (let attempt = 0; attempt < 2; attempt++) {
      const refreshToken = session.refreshToken()
      if (!refreshToken) return false
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => null)
      // Sem resposta (offline ou servidor fora do ar): mantém a sessão para tentar depois.
      if (!res) return false
      if (res.ok) {
        session.start((await res.json()) as TokenResponse)
        return true
      }
      if (session.refreshToken() !== refreshToken) continue
      // 401 com o token mais recente: venceu (30 dias sem uso) ou foi invalidado por um "Sair".
      session.clear()
      expiredListeners.forEach((l) => l())
      return false
    }
    return false
  }).finally(() => {
    refreshing = null
  })
  return refreshing
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** Objeto (vira JSON) ou FormData (upload). */
  body?: unknown
  /** Parâmetros de busca; valores vazios são ignorados. */
  query?: Record<string, string | number | undefined | null>
  /** `false` para rotas públicas (login, cadastro). */
  auth?: boolean
  /** `blob` para baixar arquivos. */
  as?: 'json' | 'blob'
}

/**
 * Faz uma chamada à API. Envia o token, renova-o uma vez se a resposta for 401 e
 * transforma respostas de erro em `ApiError`.
 */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true, as = 'json' } = opts

  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  const search = qs.toString()
  const url = `${API_BASE}${path}${search ? `?${search}` : ''}`

  const isForm = body instanceof FormData
  const send = () => {
    const headers: Record<string, string> = {}
    if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
    if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`
    return fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    })
  }

  // Depois de recarregar a página só existe o refresh token: renova antes da primeira chamada.
  if (auth && !accessToken && session.refreshToken()) await refreshTokens()

  let res: Response
  try {
    res = await send()
    if (res.status === 401 && auth && (await refreshTokens())) res = await send()
  } catch {
    throw new ApiError({ status: 0, title: 'Sem conexão', detail: 'Não foi possível falar com o servidor. Confira sua conexão.' })
  }

  if (!res.ok) {
    const problem = (await res.json().catch(() => null)) as Problem | null
    throw new ApiError(problem ?? { status: res.status, title: res.statusText })
  }
  if (res.status === 204) return undefined as T
  return (as === 'blob' ? res.blob() : res.json()) as Promise<T>
}
