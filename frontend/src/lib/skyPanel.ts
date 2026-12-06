import { useCallback, useSyncExternalStore } from 'react'

// Barra lateral "Céu do mês" (site, ≥768px): aberta ou recolhida, salvo no aparelho.
// Sem escolha salva, abre sozinha em telas largas (≥1280px), onde sobra espaço para o conteúdo.

const KEY = 'yule.ceu'
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

const read = (): boolean => {
  const saved = localStorage.getItem(KEY)
  return saved === null ? window.matchMedia('(min-width: 1280px)').matches : saved === 'aberto'
}

// Abrir ou recolher numa aba vale para as outras abertas também.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) notify()
})

export function useSkyPanel() {
  const open = useSyncExternalStore((l) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }, read)

  const setOpen = useCallback((value: boolean) => {
    localStorage.setItem(KEY, value ? 'aberto' : 'fechado')
    notify()
  }, [])

  return { open, setOpen }
}

/** true enquanto a media query casar (ex.: '(min-width: 768px)'). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (l) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', l)
      return () => mq.removeEventListener('change', l)
    },
    () => window.matchMedia(query).matches,
  )
}

/** Mesmo breakpoint do Tailwind (`md`) que troca o layout de celular para site. */
export const DESKTOP = '(min-width: 768px)'

// Largura da barra aberta, arrastando a borda direita: de 400px (o mínimo, que cabe a grade) a 640px.
const WIDTH_KEY = 'yule.ceu.largura'
export const SKY_MIN = 400
export const SKY_MAX = 640
const widthListeners = new Set<() => void>()

export const clampSkyWidth = (w: number) => Math.round(Math.min(SKY_MAX, Math.max(SKY_MIN, w)))

const readWidth = (): number => {
  const saved = Number(localStorage.getItem(WIDTH_KEY))
  return saved ? clampSkyWidth(saved) : SKY_MIN
}

window.addEventListener('storage', (e) => {
  if (e.key === WIDTH_KEY) widthListeners.forEach((l) => l())
})

export function useSkyWidth() {
  const width = useSyncExternalStore((l) => {
    widthListeners.add(l)
    return () => void widthListeners.delete(l)
  }, readWidth)

  const setWidth = useCallback((value: number) => {
    localStorage.setItem(WIDTH_KEY, String(clampSkyWidth(value)))
    widthListeners.forEach((l) => l())
  }, [])

  return { width, setWidth }
}
