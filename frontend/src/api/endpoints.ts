// Uma função por rota da API. Detalhes de cada rota em docs/api/*.md.
import { request } from './http.ts'
import type {
  Entry,
  EntryFilter,
  EntryRequest,
  ItemDetail,
  ItemRequest,
  ItemSummary,
  ItemType,
  LoginRequest,
  Page,
  RegisterRequest,
  StoredFile,
  TagCount,
  TokenResponse,
  User,
} from './types.ts'

export const authApi = {
  login: (body: LoginRequest) => request<TokenResponse>('/auth/login', { method: 'POST', body, auth: false }),
  register: (body: RegisterRequest) => request<TokenResponse>('/auth/register', { method: 'POST', body, auth: false }),
  logout: (refreshToken: string) => request<void>('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }),
  me: () => request<User>('/auth/me'),
}

export const entriesApi = {
  list: (filter: EntryFilter = {}) => request<Page<Entry>>('/entries', { query: { ...filter } }),
  get: (id: string) => request<Entry>(`/entries/${id}`),
  create: (body: EntryRequest) => request<Entry>('/entries', { method: 'POST', body }),
  update: (id: string, body: EntryRequest) => request<Entry>(`/entries/${id}`, { method: 'PUT', body }),
  remove: (id: string) => request<void>(`/entries/${id}`, { method: 'DELETE' }),
  tags: () => request<TagCount[]>('/tags'),
}

export const grimoireApi = {
  list: (filter: { type?: ItemType; q?: string } = {}) => request<ItemSummary[]>('/grimoire', { query: filter }),
  get: (id: string) => request<ItemDetail>(`/grimoire/${id}`),
  create: (body: ItemRequest) => request<ItemDetail>('/grimoire', { method: 'POST', body }),
  update: (id: string, body: ItemRequest) => request<ItemDetail>(`/grimoire/${id}`, { method: 'PUT', body }),
  remove: (id: string) => request<void>(`/grimoire/${id}`, { method: 'DELETE' }),
  link: (id: string, targetId: string) =>
    request<ItemDetail>(`/grimoire/${id}/links`, { method: 'POST', body: { targetId } }),
  unlink: (id: string, targetId: string) => request<void>(`/grimoire/${id}/links/${targetId}`, { method: 'DELETE' }),
}

export const filesApi = {
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<StoredFile>('/files', { method: 'POST', body: form })
  },
  /** A rota exige o token, então a imagem é baixada como Blob (um <img src> direto não funcionaria). */
  download: (id: string) => request<Blob>(`/files/${id}`, { as: 'blob' }),
}

/** `/api/files/{id}` → `{id}` */
export const fileIdFromUrl = (url: string | null) => url?.split('/').pop() ?? null
