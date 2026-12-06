import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import MoonPhase from './MoonPhase.tsx'
import SkyMonth from './SkyMonth.tsx'
import { getMoonInfo, PHASE_NAMES } from '../lib/lunar.ts'
import { useSkyPanel } from '../lib/skyPanel.ts'

const toggle =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-contorno text-luar hover:bg-noite-elevada'

/**
 * Barra lateral do site com o "Céu do mês". Fica à esquerda em todas as telas e acompanha a rolagem.
 * Recolhida, vira uma faixa com a lua de hoje e o botão de abrir.
 * Aberta em telas largas (≥1280px), divide o espaço com o conteúdo; abaixo disso, abre por cima dele, como uma gaveta.
 */
export default function SkySidebar() {
  const { open, setOpen } = useSkyPanel()

  if (!open) {
    const moon = getMoonInfo()
    return (
      <aside
        data-testid="ceu-lateral"
        data-aberta="false"
        aria-label="Céu do mês"
        className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center gap-4 border-r border-linha py-4"
      >
        <button type="button" className={toggle} aria-expanded={false} aria-label="Abrir o céu do mês" title="Abrir o céu do mês" onClick={() => setOpen(true)}>
          <PanelLeftOpen size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <MoonPhase illumination={moon.illumination} waxing={moon.waxing} size={28} surface="noite" label={`Hoje: ${PHASE_NAMES[moon.phase]} em ${moon.sign}`} />
      </aside>
    )
  }

  return (
    <aside
      data-testid="ceu-lateral"
      data-aberta="true"
      aria-label="Céu do mês"
      className="fixed left-0 top-0 z-40 flex h-screen w-[400px] shrink-0 flex-col gap-2 overflow-y-auto border-r border-linha bg-noite p-2 xl:sticky xl:z-auto"
    >
      <div className="flex justify-start">
        <button type="button" className={toggle} aria-expanded aria-label="Recolher o céu do mês" title="Recolher o céu do mês" onClick={() => setOpen(false)}>
          <PanelLeftClose size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <SkyMonth />
    </aside>
  )
}
