import { useCallback, useSyncExternalStore } from 'react'

export type Tema = 'noite' | 'dia'

const KEY = 'yule.tema'
/** Cor da barra do navegador e do sistema no celular, igual ao fundo (`--noite`) de cada tema. */
const BAR_COLOR: Record<Tema, string> = { noite: '#12101f', dia: '#f6f1e6' }

const listeners = new Set<() => void>()

/** Tema atual: o que está aplicado no <html> (o script do index.html aplica antes da tela aparecer). */
const read = (): Tema => (document.documentElement.dataset.tema === 'dia' ? 'dia' : 'noite')

function apply(tema: Tema) {
  document.documentElement.dataset.tema = tema
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[tema])
  listeners.forEach((l) => l())
}

// Trocar o tema numa aba troca nas outras abertas também.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) apply(e.newValue === 'dia' ? 'dia' : 'noite')
})

/** Tema Noite (padrão) ou Dia. A escolha fica salva no aparelho. */
export function useTheme() {
  const tema = useSyncExternalStore((l) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }, read)

  const toggle = useCallback(() => {
    const next: Tema = read() === 'dia' ? 'noite' : 'dia'
    localStorage.setItem(KEY, next)
    apply(next)
  }, [])

  return { tema, toggle }
}
