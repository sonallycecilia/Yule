import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme.ts'
import Button from './Button.tsx'
import { cx } from './cx.ts'

/**
 * Alterna entre os temas Noite e Dia.
 * `icone`: botão com borda (cabeçalho do site e login); `nu`: só o ícone (topo da tela Hoje no celular).
 */
export default function ThemeToggle({ appearance = 'icone' }: { appearance?: 'icone' | 'nu' }) {
  const { tema, toggle } = useTheme()
  const dia = tema === 'dia'
  const label = dia ? 'Mudar para o tema escuro' : 'Mudar para o tema claro'
  const Icon = dia ? Moon : Sun

  if (appearance === 'nu') {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className={cx('flex h-11 w-11 items-center justify-center text-nevoa hover:text-luar')}
      >
        <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
      </button>
    )
  }
  return (
    <Button variant="icone" aria-label={label} title={label} onClick={toggle}>
      <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
    </Button>
  )
}
