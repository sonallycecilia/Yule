import { useCallback, useSyncExternalStore } from 'react'
import type { Hemisphere } from '../api/types.ts'

const KEY = 'yule.hemisferio'

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

/** Sul é o padrão; só o valor NORTE salvo muda isso. */
const read = (): Hemisphere => (localStorage.getItem(KEY) === 'NORTE' ? 'NORTE' : 'SUL')

// Trocar o hemisfério numa aba troca nas outras abertas também.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) notify()
})

/** Hemisfério da Roda do Ano. A escolha fica salva no aparelho. */
export function useHemisphere() {
  const hemisphere = useSyncExternalStore((l) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }, read)

  const setHemisphere = useCallback((h: Hemisphere) => {
    localStorage.setItem(KEY, h)
    notify()
  }, [])

  return { hemisphere, setHemisphere }
}
