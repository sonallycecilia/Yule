// Login na página real: cria uma conta descartável por processo de teste (como o smoke test)
// e, a cada teste, faz login pela API e põe o refresh token no localStorage antes de abrir a página.
// O refresh token é de uso único, por isso cada teste precisa do seu.

const REFRESH_KEY = 'yule.refreshToken'
let conta

async function api(baseURL, caminho, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${baseURL}/api${caminho}`, { method: 'POST', headers, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`${caminho} respondeu ${res.status}. O Yule está rodando em ${baseURL}? (npm start)`)
  return res.json()
}

async function criarConta(baseURL) {
  const email = `teste-telas-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@yule.test`
  const password = `senha-${Math.random().toString(36).slice(2, 12)}`
  await api(baseURL, '/auth/register', { email, password, displayName: 'Teste' })
  return { email, password }
}

/**
 * Uma conta só para um teste (ex.: grimório vazio), sem as fichas que os outros testes criam.
 * Passe o resultado como último argumento de `abrirLogado` e `criarFicha`.
 */
export const novaConta = (baseURL) => criarConta(baseURL)

/** Abre `caminho` já com uma sessão válida (na conta do processo ou em `propria`, de `novaConta`). */
export async function abrirLogado(page, baseURL, caminho, propria) {
  conta ??= criarConta(baseURL)
  const { email, password } = await (propria ?? conta)
  const { refreshToken } = await api(baseURL, '/auth/login', { email, password })
  // O script roda a cada navegação (recarregar, outra aba do mesmo contexto). Só grava se não houver
  // token: depois do primeiro refresh, o salvo é o novo, e o deste login já foi usado.
  await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v) }, [REFRESH_KEY, refreshToken])
  await page.goto(caminho)
}

/** Cria uma entrada do diário na conta de teste (ou em `propria`), pela API, e devolve a entrada. */
export async function criarEntrada(baseURL, entrada, propria) {
  conta ??= criarConta(baseURL)
  const { email, password } = await (propria ?? conta)
  const { accessToken } = await api(baseURL, '/auth/login', { email, password })
  return api(baseURL, '/entries', entrada, accessToken)
}

/** Cria uma ficha no grimório da conta de teste (ou de `propria`), pela API, e devolve a ficha. */
export async function criarFicha(baseURL, ficha, propria) {
  conta ??= criarConta(baseURL)
  const { email, password } = await (propria ?? conta)
  const { accessToken } = await api(baseURL, '/auth/login', { email, password })
  return api(baseURL, '/grimoire', ficha, accessToken)
}
