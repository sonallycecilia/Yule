import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import MoonPhase from './MoonPhase.tsx'
import SkyMonth from './SkyMonth.tsx'
import { SkyIcon } from './icons.tsx'
import { cx } from './cx.ts'
import { getMoonInfo, PHASE_NAMES } from '../lib/lunar.ts'
import { SKY_MAX, SKY_MIN, useSkyPanel, useSkyWidth } from '../lib/skyPanel.ts'

const toggle =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-nevoa hover:bg-noite-elevada hover:text-luar'

// Faixa do topo: mesma altura e mesma linha de baixo do cabeçalho do site (py-4 + botão de 44px).
const bar = 'flex shrink-0 items-center border-b border-linha py-4'

/**
 * Barra lateral do site com o "Céu do mês". Fica à esquerda em todas as telas e acompanha a rolagem.
 * No topo, alinhada ao cabeçalho: a marca e o nome à esquerda, a seta de recolher à direita.
 * Aberta, a largura muda arrastando a borda direita (400–640px, salva no aparelho).
 * Recolhida, vira uma faixa com a seta de abrir e a lua de hoje.
 * Aberta em telas largas (≥1280px), divide o espaço com o conteúdo; abaixo disso, abre por cima dele, como uma gaveta.
 */
export default function SkySidebar() {
  const { open, setOpen } = useSkyPanel()
  const { width, setWidth } = useSkyWidth()
  const drag = useRef<{ x: number; width: number } | null>(null)

  if (!open) {
    const moon = getMoonInfo()
    return (
      <aside
        data-testid="ceu-lateral"
        data-aberta="false"
        aria-label="Céu do mês"
        className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center gap-4 border-r border-linha"
      >
        <div className={cx(bar, 'w-full justify-center')}>
          <button type="button" className={toggle} aria-expanded={false} aria-label="Abrir o céu do mês" title="Abrir o céu do mês" onClick={() => setOpen(true)}>
            <ChevronsRight size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <MoonPhase illumination={moon.illumination} waxing={moon.waxing} size={28} surface="noite" label={`Hoje: ${PHASE_NAMES[moon.phase]} em ${moon.sign}`} />
      </aside>
    )
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, width }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) setWidth(drag.current.width + e.clientX - drag.current.x)
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 64 : 16
    if (e.key === 'ArrowLeft') setWidth(width - step)
    else if (e.key === 'ArrowRight') setWidth(width + step)
    else if (e.key === 'Home') setWidth(SKY_MIN)
    else if (e.key === 'End') setWidth(SKY_MAX)
    else return
    e.preventDefault()
  }

  return (
    <aside
      data-testid="ceu-lateral"
      data-aberta="true"
      aria-label="Céu do mês"
      style={{ width: `min(${width}px, calc(100vw - 64px))` }}
      className="fixed left-0 top-0 z-40 flex h-screen shrink-0 flex-col border-r border-linha bg-noite xl:sticky xl:z-auto"
    >
      <div className={cx(bar, 'gap-2 pl-4 pr-2')}>
        <SkyIcon size={24} className="shrink-0 text-lua" />
        <h2 className="flex-1 font-serif text-subtitulo">Céu do mês</h2>
        <button type="button" className={toggle} aria-expanded aria-label="Recolher o céu do mês" title="Recolher o céu do mês" onClick={() => setOpen(false)}>
          <ChevronsLeft size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {/* Mais largo, o conteúdo cresce junto até 560px e depois fica centrado. */}
        <div className="mx-auto max-w-[560px]">
          <SkyMonth inSidebar />
        </div>
      </div>

      {/* Alça de redimensionar: a borda direita inteira. Pelo teclado, setas (Shift = passo maior), Home e End. */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Largura do céu do mês"
        aria-valuemin={SKY_MIN}
        aria-valuemax={SKY_MAX}
        aria-valuenow={width}
        tabIndex={0}
        title="Arraste para mudar a largura"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => setWidth(SKY_MIN)}
        onKeyDown={onKeyDown}
        className="group absolute -right-1 top-0 flex h-full w-2 cursor-col-resize touch-none justify-center focus-visible:outline-none"
      >
        <span className="h-full w-0.5 transition-colors group-hover:bg-ametista group-focus-visible:bg-ametista group-active:bg-ametista" />
      </div>
    </aside>
  )
}
