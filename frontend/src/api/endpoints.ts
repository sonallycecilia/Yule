// Uma função por rota da API. Detalhes de cada rota em docs/api/*.md.
import { request } from './http.ts'
import type {
  Entry,
  EntryFilter,
  EntryRequest,
  Hemisphere,
  ItemDetail,
  ItemRequest,
  ItemSummary,
  ItemType,
  LoginRequest,
  Page,
  Reading,
  ReadingFilter,
  ReadingRequest,
  ReadingUpdate,
  RegisterRequest,
  Sabbat,
  CalendarMonth,
  DayItem,
  SabbatContent,
  SabbatDetail,
  SabbatNote,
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
  /**
   * Todas as entradas do filtro, juntando as páginas da rota (100 por página, o máximo), para não cortar
   * nenhuma. Usado pelo calendário, que precisa do mês inteiro.
   */
  listAll: async (filter: Omit<EntryFilter, 'page' | 'size'>) => {
    const first = await entriesApi.list({ ...filter, page: 0, size: 100 })
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => entriesApi.list({ ...filter, page: i + 1, size: 100 })),
    )
    // Uma entrada criada entre duas páginas empurra outra para a página seguinte: sem repetir.
    const seen = new Set<string>()
    return [first, ...rest].flatMap((p) => p.items).filter((e) => !seen.has(e.id) && seen.add(e.id))
  },
  tags: () => request<TagCount[]>('/tags'),
}

export const readingsApi = {
  list: (filter: ReadingFilter = {}) => request<Page<Reading>>('/readings', { query: { ...filter } }),
  get: (id: string) => request<Reading>(`/readings/${id}`),
  create: (body: ReadingRequest) => request<Reading>('/readings', { method: 'POST', body }),
  update: (id: string, body: ReadingUpdate) => request<Reading>(`/readings/${id}`, { method: 'PUT', body }),
  remove: (id: string) => request<void>(`/readings/${id}`, { method: 'DELETE' }),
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

export const calendarApi = {
  /** Rota pública: os 8 sabbats do ano, em ordem de data. */
  sabbats: (year: number, hemisphere: Hemisphere) =>
    request<Sabbat[]>('/sabbats', { query: { year, hemisphere }, auth: false }),
  /** Fases, sabbats e rituais de um mês (`month` = AAAA-MM). */
  month: (month: string, hemisphere: Hemisphere) => request<CalendarMonth>('/calendar', { query: { month, hemisphere } }),
  /** Fichas do grimório colocadas nos dias do mês (`month` = AAAA-MM). */
  dayItems: (month: string) => request<DayItem[]>('/calendar/items', { query: { month } }),
  addDayItem: (body: { day: string; itemId: string; note?: string }) =>
    request<DayItem>('/calendar/items', { method: 'POST', body }),
  removeDayItem: (id: string) => request<void>(`/calendar/items/${id}`, { method: 'DELETE' }),
  /** Rota pública: significado e correspondências dos 8 sabbats, na ordem da Roda. */
  sabbatContent: () => request<SabbatContent[]>('/sabbats/content', { auth: false }),
  /** Rota pública: um sabbat pelo slug (ex.: `litha`), com a data no ano e as correspondências por categoria. */
  sabbat: (slug: string, year: number, hemisphere: Hemisphere) =>
    request<SabbatDetail>(`/sabbats/${encodeURIComponent(slug)}`, { query: { year, hemisphere }, auth: false }),
  /** Suas notas sobre os sabbats (uma por sabbat, no máximo). */
  sabbatNotes: () => request<SabbatNote[]>('/sabbats/notes'),
  saveSabbatNote: (sabbat: string, text: string) =>
    request<SabbatNote>(`/sabbats/notes/${encodeURIComponent(sabbat)}`, { method: 'PUT', body: { text } }),
  deleteSabbatNote: (sabbat: string) => request<void>(`/sabbats/notes/${encodeURIComponent(sabbat)}`, { method: 'DELETE' }),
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
