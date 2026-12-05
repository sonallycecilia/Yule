import MoonPhase from './MoonPhase.tsx'

interface Props {
  illumination: number
  waxing: boolean
  label: string
}

/** Chip redondo com a lua desenhada e o nome da fase: “Minguante · Escorpião”. */
export default function PhaseChip({ illumination, waxing, label }: Props) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ametista-suave py-1 pl-1.5 pr-3 text-corpo-pequeno text-luar">
      <MoonPhase illumination={illumination} waxing={waxing} size={18} surface="ametista-suave" />
      {label}
    </span>
  )
}
