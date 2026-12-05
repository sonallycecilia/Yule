// Hooks do TanStack Query: cache, carregamento e atualização das telas depois de cada gravação.
import { useEffect, useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { entriesApi, filesApi, grimoireApi } from './endpoints.ts'
import type { EntryFilter, EntryRequest, ItemRequest, ItemType } from './types.ts'

/** Chaves do cache. Invalidar `keys.entries` recarrega todas as listas de entradas, com qualquer filtro. */
export const keys = {
  entries: ['entries'] as const,
  entryList: (f: EntryFilter) => ['entries', 'list', f] as const,
  entryPages: (f: EntryFilter) => ['entries', 'pages', f] as const,
  entry: (id: string) => ['entries', 'detail', id] as const,
  tags: ['tags'] as const,
  grimoire: ['grimoire'] as const,
  grimoireList: (f: { type?: ItemType; q?: string }) => ['grimoire', 'list', f] as const,
  item: (id: string) => ['grimoire', 'detail', id] as const,
  file: (id: string) => ['file', id] as const,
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
