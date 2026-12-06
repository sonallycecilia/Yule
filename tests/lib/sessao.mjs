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

/** Abre `caminho` já com uma sessão válida. */
export async function abrirLogado(page, baseURL, caminho) {
  conta ??= criarConta(baseURL)
  const { email, password } = await conta
  const { refreshToken } = await api(baseURL, '/auth/login', { email, password })
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [REFRESH_KEY, refreshToken])
  await page.goto(caminho)
}

/** Cria uma ficha no grimório da conta de teste (pela API) e devolve a ficha. */
export async function criarFicha(baseURL, ficha) {
  conta ??= criarConta(baseURL)
  const { email, password } = await conta
  const { accessToken } = await api(baseURL, '/auth/login', { email, password })
  return api(baseURL, '/grimoire', ficha, accessToken)
}
