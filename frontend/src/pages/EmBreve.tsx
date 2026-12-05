import Button from '../components/Button.tsx'
import EmptyState from '../components/EmptyState.tsx'
import { dayMonth } from '../lib/format.ts'
import { nextSabbat } from '../lib/lunar.ts'

export function Tarot() {
  return (
    <EmptyState
      title="Tarô"
      heading="As cartas ainda estão embaralhadas"
      text="Aqui você vai registrar tiragens e acompanhar quais Arcanos têm aparecido para você."
      illumination={0.65}
      waxing={false}
    />
  )
}

export function Calendario() {
  const s = nextSabbat()
  return (
    <EmptyState
      title="Calendário"
      heading="A Roda do Ano está girando"
      text={`O calendário com as fases do mês, os sabbats e suas entradas chega em breve. Enquanto isso: ${s.name} em ${dayMonth(s.date)}.`}
      illumination={0.85}
      waxing
    />
  )
}

export function NaoEncontrado() {
  return (
    <EmptyState
      title="Página perdida"
      heading="Nada por aqui nesta lua"
      text="O endereço não leva a nenhuma página do Yule."
      illumination={0}
      action={<Button to="/">Voltar para Hoje</Button>}
    />
  )
}
