/**
 * Telas de formulário: no celular ocupam a tela toda (têm a própria barra com Cancelar/Salvar),
 * e no site o botão dourado "Nova entrada" some do cabeçalho, porque "Salvar" já é a ação principal.
 */
export const isFormRoute = (pathname: string) =>
  pathname === '/nova-entrada' || pathname === '/grimorio/nova' || pathname.endsWith('/editar')
