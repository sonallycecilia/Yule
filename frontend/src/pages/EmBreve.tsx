import Button from '../components/Button.tsx'
import EmptyState from '../components/EmptyState.tsx'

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
