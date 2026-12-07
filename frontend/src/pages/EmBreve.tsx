import Button from '../components/Button.tsx'
import EmptyState from '../components/EmptyState.tsx'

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
