// Hooks do TanStack Query: cache, carregamento e atualização das telas depois de cada gravação.
import { useEffect, useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { calendarApi, entriesApi, filesApi, grimoireApi, readingsApi } from './endpoints.ts'
import type { EntryFilter, EntryRequest, Hemisphere, ItemRequest, ItemType, ReadingFilter, ReadingRequest, ReadingUpdate } from './types.ts'

/** Chaves do cache. Invalidar `keys.entries` recarrega todas as listas de entradas, com qualquer filtro. */
export const keys = {
  entries: ['entries'] as const,
  entryList: (f: EntryFilter) => ['entries', 'list', f] as const,
  entryPages: (f: EntryFilter) => ['entries', 'pages', f] as const,
  entry: (id: string) => ['entries', 'detail', id] as const,
  entriesBetween: (from: string, to: string) => ['entries', 'between', from, to] as const,
  tags: ['tags'] as const,
  readings: ['readings'] as const,
  readingPages: (f: ReadingFilter) => ['readings', 'pages', f] as const,
  reading: (id: string) => ['readings', 'detail', id] as const,
  grimoire: ['grimoire'] as const,
  grimoireList: (f: { type?: ItemType; q?: string }) => ['grimoire', 'list', f] as const,
  item: (id: string) => ['grimoire', 'detail', id] as const,
  file: (id: string) => ['file', id] as const,
  sabbats: (year: number, hemisphere: Hemisphere) => ['sabbats', year, hemisphere] as const,
  sabbat: (slug: string, year: number, hemisphere: Hemisphere) => ['sabbats', 'detail', slug.toLowerCase(), year, hemisphere] as const,
  sabbatContent: ['sabbats', 'content'] as const,
  sabbatNotes: ['sabbat-notes'] as const,
  dayItems: ['day-items'] as const,
  dayItemsOf: (month: string) => ['day-items', month] as const,
  calendarMonth: (month: string, hemisphere: Hemisphere) => ['calendar', month, hemisphere] as const,
}

// ——— Diário ———

export const useEntries = (filter: EntryFilter = {}) =>
  useQuery({ queryKey: keys.entryList(filter), queryFn: () => entriesApi.list(filter) })

/** Lista com "Carregar mais", para a tela Diário. */
export const useEntryPages = (filter: Omit<EntryFilter, 'page'>) =>
  useInfiniteQuery({
    queryKey: keys.entryPages(filter),
    queryFn: ({ pageParam }) => entriesApi.list({ ...filter, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })

/** Todas as entradas entre duas datas (AAAA-MM-DD, inclusive), sem paginar. Para o calendário. */
export const useEntriesBetween = (from: string, to: string) =>
  useQuery({ queryKey: keys.entriesBetween(from, to), queryFn: () => entriesApi.listAll({ from, to }) })

export const useEntry = (id: string) => useQuery({ queryKey: keys.entry(id), queryFn: () => entriesApi.get(id) })

export const useTags = () => useQuery({ queryKey: keys.tags, queryFn: entriesApi.tags })

export function useSaveEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: EntryRequest }) =>
      id ? entriesApi.update(id, body) : entriesApi.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.entries })
      void qc.invalidateQueries({ queryKey: keys.tags })
    },
  })
}

export function useDeleteEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: entriesApi.remove,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.entries })
      void qc.invalidateQueries({ queryKey: keys.tags })
    },
  })
}

// ——— Diário do tarô ———

/** Histórico de tiragens com "Carregar mais", da mais recente para a mais antiga. */
export const useReadingPages = (filter: Omit<ReadingFilter, 'page'> = {}) =>
  useInfiniteQuery({
    queryKey: keys.readingPages(filter),
    queryFn: ({ pageParam }) => readingsApi.list({ ...filter, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })

export const useReading = (id: string) => useQuery({ queryKey: keys.reading(id), queryFn: () => readingsApi.get(id) })

export function useCreateReading() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ReadingRequest) => readingsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.readings }),
  })
}

export function useUpdateReading() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ReadingUpdate }) => readingsApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.readings }),
  })
}

export function useDeleteReading() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: readingsApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.readings }),
  })
}

// ——— Grimório ———

export const useGrimoire = (filter: { type?: ItemType; q?: string } = {}) =>
  useQuery({
    queryKey: keys.grimoireList(filter),
    queryFn: () => grimoireApi.list(filter),
    // Durante a busca, mantém a lista anterior na tela até a nova chegar.
    placeholderData: keepPreviousData,
  })

export const useGrimoireItem = (id: string) =>
  useQuery({ queryKey: keys.item(id), queryFn: () => grimoireApi.get(id) })

export function useSaveItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: ItemRequest }) =>
      id ? grimoireApi.update(id, body) : grimoireApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.grimoire }),
  })
}

export function useDeleteItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: grimoireApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.grimoire }),
  })
}

/** Liga (`linked: true`) ou desliga duas fichas. A ligação aparece nas duas, então recarrega o grimório todo. */
export function useLinkItems() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, targetId, linked }: { id: string; targetId: string; linked: boolean }) =>
      linked ? grimoireApi.link(id, targetId).then(() => undefined) : grimoireApi.unlink(id, targetId),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.grimoire }),
  })
}

// ——— Calendário ———

/** As datas de um ano não mudam, então ficam em cache enquanto o app estiver aberto. */
export const useSabbats = (year: number, hemisphere: Hemisphere) =>
  useQuery({
    queryKey: keys.sabbats(year, hemisphere),
    queryFn: () => calendarApi.sabbats(year, hemisphere),
    staleTime: Infinity,
  })

/**
 * Um sabbat pelo slug (`litha`), com a data no ano, o significado e as correspondências.
 * Data e texto não mudam durante o ano, então fica em cache enquanto o app estiver aberto.
 * Com `slug` vazio a consulta não roda (útil enquanto a rota ainda não tem o parâmetro).
 */
export const useSabbat = (slug: string | undefined, year: number, hemisphere: Hemisphere) =>
  useQuery({
    queryKey: keys.sabbat(slug ?? '', year, hemisphere),
    queryFn: () => calendarApi.sabbat(slug!, year, hemisphere),
    enabled: Boolean(slug),
    staleTime: Infinity,
  })

/** O texto dos sabbats só muda com uma migration nova, então fica em cache enquanto o app estiver aberto. */
export const useSabbatContent = () =>
  useQuery({ queryKey: keys.sabbatContent, queryFn: calendarApi.sabbatContent, staleTime: Infinity })

/** Mês do calendário. Mantém o mês anterior na tela enquanto o novo carrega. */
export const useCalendarMonth = (month: string, hemisphere: Hemisphere) =>
  useQuery({
    queryKey: keys.calendarMonth(month, hemisphere),
    queryFn: () => calendarApi.month(month, hemisphere),
    placeholderData: keepPreviousData,
  })

export const useDayItems = (month: string) =>
  useQuery({ queryKey: keys.dayItemsOf(month), queryFn: () => calendarApi.dayItems(month), placeholderData: keepPreviousData })

export function useAddDayItem() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: calendarApi.addDayItem, onSuccess: () => qc.invalidateQueries({ queryKey: keys.dayItems }) })
}

export function useRemoveDayItem() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: calendarApi.removeDayItem, onSuccess: () => qc.invalidateQueries({ queryKey: keys.dayItems }) })
}

export const useSabbatNotes = () => useQuery({ queryKey: keys.sabbatNotes, queryFn: calendarApi.sabbatNotes })

export function useSaveSabbatNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sabbat, text }: { sabbat: string; text: string }) => calendarApi.saveSabbatNote(sabbat, text),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.sabbatNotes }),
  })
}

export function useDeleteSabbatNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: calendarApi.deleteSabbatNote,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.sabbatNotes }),
  })
}

// ——— Imagens ———

export const useUploadFile = () => useMutation({ mutationFn: filesApi.upload })

/** Baixa a imagem com o token e devolve uma URL local (`blob:`) para usar em <img src>. */
export function useImage(fileId: string | null | undefined): string | null {
  const { data } = useQuery({
    queryKey: keys.file(fileId ?? ''),
    queryFn: () => filesApi.download(fileId!),
    enabled: !!fileId,
    staleTime: Infinity,
  })
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!data) return setUrl(null)
    const u = URL.createObjectURL(data)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [data])
  return fileId ? url : null
}
