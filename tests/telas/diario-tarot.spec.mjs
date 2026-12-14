// Critérios de aceite do diário do tarô (/tarot/diario): guardar uma tiragem depois de virar as cartas,
// o histórico e a tiragem guardada. Ainda não há tela de referência, então roda só na página real (web-site e web-app).
import { test as base, expect } from '@playwright/test'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro } from '../lib/design.mjs'
import { abrirLogado, novaConta } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

test.beforeEach(({ formato }) => {
  test.skip(formato !== 'web', 'o diário do tarô ainda não tem tela de referência')
})

const mesa = (page) => page.getByTestId('tiragem-mesa')
const cartasNaMesa = (page) => mesa(page).getByTestId('carta-na-mesa')
const leque = (page) => page.getByTestId('leque').getByTestId('carta-do-monte')
const guardar = (page) => page.getByTestId('guardar')

/** Faz a tiragem inteira: embaralha, escolhe as `n` cartas tocando nelas e vira todas. Devolve as cartas da mesa. */
async function fazerTiragem(page, n, jeitos = ['Intercalar']) {
  const grupo = page.getByTestId('embaralhar')
  for (const nome of jeitos) await grupo.getByRole('button', { name: nome, exact: true }).click()
  await page.getByRole('button', { name: 'Abrir o monte' }).click()
  await expect(leque(page)).toHaveCount(78)
  for (let k = 0; k < n; k++) await leque(page).first().click({ position: { x: 6, y: 30 } })
  await expect(cartasNaMesa(page)).toHaveCount(n)
  // na Cruz Celta a carta 2 cobre a 1, então vira todas de uma vez
  await page.getByRole('button', { name: n === 1 ? 'Virar a carta 1, O dia' : 'Virar todas' }).click()
  await expect(mesa(page).locator('[data-carta]')).toHaveCount(n)
  return cartasNaMesa(page).evaluateAll((els) => els.map((el) => ({ code: el.dataset.carta, invertida: el.dataset.invertida === 'true' })))
}

/** Faz e guarda uma tiragem pela página, com a pergunta, e devolve o endereço dela no diário. */
async function guardarTiragem(page, baseURL, tiragem, n, pergunta) {
  // espera a página anterior terminar de entrar: navegar no meio da renovação do login perde o token (é de uso único)
  await expect(page.getByTestId('pagina-tiragens')).toBeVisible()
  await page.goto(`${baseURL}/tarot/tiragens?tiragem=${tiragem}`)
  const cartas = await fazerTiragem(page, n)
  await guardar(page).getByLabel('Pergunta', { exact: true }).fill(pergunta)
  await guardar(page).getByRole('button', { name: 'Salvar no diário' }).click()
  const link = guardar(page).getByRole('link', { name: 'Ver no diário' })
  await expect(link).toBeVisible()
  return { cartas, href: await link.getAttribute('href') }
}

test('sem tiragens guardadas, o diário convida a fazer uma', async ({ page, baseURL }) => {
  const conta = novaConta(baseURL)
  await abrirLogado(page, baseURL, '/tarot/diario', conta)
  await expect(page.getByRole('heading', { name: 'Diário do tarô', level: 1 })).toBeVisible()
  await expect(page.getByTestId('diario-vazio')).toContainText('Nenhuma tiragem guardada ainda')
  await page.getByRole('link', { name: 'Fazer uma tiragem' }).click()
  await expect(page).toHaveURL(/\/tarot\/tiragens$/)
})

test('a tiragem só pode ser guardada com todas as cartas viradas, e guardada uma vez só', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const conta = novaConta(baseURL)
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas', conta)
  await page.getByTestId('embaralhar').getByRole('button', { name: 'Aleatório' }).click()
  await page.getByRole('button', { name: 'Abrir o monte' }).click()
  for (let k = 0; k < 4; k++) await leque(page).first().click({ position: { x: 6, y: 30 } })
  await expect(guardar(page)).toHaveCount(0)
  await cartasNaMesa(page).nth(0).getByRole('button').click()
  await cartasNaMesa(page).nth(1).getByRole('button').click()
  await expect(guardar(page)).toHaveCount(0)
  await cartasNaMesa(page).nth(2).getByRole('button').click()
  await expect(guardar(page)).toHaveCount(0)
  await cartasNaMesa(page).nth(3).getByRole('button').click()
  await expect(guardar(page)).toBeVisible()

  // o que você escreve sobrevive a recarregar a página
  await guardar(page).getByLabel('Pergunta', { exact: true }).fill('O que pede atenção?')
  await guardar(page).getByLabel('Anotações', { exact: true }).fill('A Lua apareceu de novo.')
  await page.reload()
  await expect(guardar(page).getByLabel('Pergunta', { exact: true })).toHaveValue('O que pede atenção?')
  await expect(guardar(page).getByLabel('Anotações', { exact: true })).toHaveValue('A Lua apareceu de novo.')

  const salvas = []
  page.on('request', (r) => r.method() === 'POST' && r.url().endsWith('/api/readings') && salvas.push(r))
  await guardar(page).getByRole('button', { name: 'Salvar no diário' }).click()
  await expect(guardar(page)).toContainText('Esta tiragem está guardada no seu diário do tarô.')
  await expect(guardar(page).getByRole('button', { name: 'Salvar no diário' })).toHaveCount(0)

  // recarregar não oferece salvar de novo
  await page.reload()
  await expect(guardar(page).getByRole('link', { name: 'Ver no diário' })).toBeVisible()
  expect(salvas).toHaveLength(1)

  // recomeçar abre uma leitura nova, que pode ser guardada de novo
  await page.getByRole('button', { name: 'Recomeçar' }).click()
  await expect(guardar(page)).toHaveCount(0)
})

test('a tiragem guardada aparece no histórico com a mesa, a pergunta e a Lua; as anotações se editam e ela se apaga', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const conta = novaConta(baseURL)
  await abrirLogado(page, baseURL, '/tarot/tiragens', conta)
  const { cartas, href } = await guardarTiragem(page, baseURL, 'tres-cartas', 4, 'Para onde vou?')
  expect(href).toMatch(/^\/tarot\/diario\/[0-9a-f-]{36}$/)

  // no histórico
  await page.getByTestId('tarot-guias').getByRole('link', { name: 'Diário' }).click()
  const itens = page.getByTestId('tiragem-guardada')
  await expect(itens).toHaveCount(1)
  await expect(itens.first()).toHaveAttribute('data-tiragem', 'tres-cartas')
  await expect(itens.first()).toContainText('Passado, presente e futuro')
  await expect(itens.first()).toContainText('Para onde vou?')
  await expect(itens.first()).toContainText(/Lua .+ em /)
  await expect(itens.first().locator('img')).toHaveCount(4)

  // a tiragem guardada, com as mesmas cartas na mesma ordem e de frente
  await itens.first().click()
  await expect(page).toHaveURL(new RegExp(`${href}$`))
  await expect(page.getByRole('heading', { name: 'Passado, presente e futuro', level: 1 })).toBeVisible()
  await expect(page.getByTestId('embaralhadas')).toContainText('Intercalar')
  const guardadas = await cartasNaMesa(page).evaluateAll((els) =>
    els.map((el) => ({ code: el.dataset.carta, invertida: el.dataset.invertida === 'true' })),
  )
  expect(guardadas).toEqual(cartas)
  await expect(page.getByTestId('posicao-carta')).toHaveCount(4)
  // e o significado de cada carta, na ordem da mesa
  const significados = page.getByTestId('significado')
  await expect(significados).toHaveCount(4)
  expect(await significados.evaluateAll((els) => els.map((e) => e.dataset.carta))).toEqual(cartas.map((c) => c.code))
  await expect(significados.first()).toContainText('1 · ')
  await expect(page.getByLabel('Pergunta', { exact: true })).toHaveValue('Para onde vou?')

  // editar as anotações
  const salvar = page.getByRole('button', { name: 'Salvar alterações' })
  await expect(salvar).toBeDisabled()
  await page.getByLabel('Anotações', { exact: true }).fill('O Louco no futuro: começar de novo.')
  await salvar.click()
  await expect(page.getByText('Alterações salvas.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Anotações', { exact: true })).toHaveValue('O Louco no futuro: começar de novo.')

  // apagar pede confirmação e volta para o histórico vazio
  await page.getByRole('button', { name: 'Apagar' }).click()
  await page.getByRole('button', { name: 'Manter' }).click()
  await page.getByRole('button', { name: 'Apagar' }).click()
  await page.getByRole('button', { name: 'Sim, apagar' }).click()
  await expect(page).toHaveURL(/\/tarot\/diario$/)
  await expect(page.getByTestId('diario-vazio')).toBeVisible()
})

test('o histórico filtra por tiragem, e um endereço que não existe avisa', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const conta = novaConta(baseURL)
  await abrirLogado(page, baseURL, '/tarot/tiragens', conta)
  await guardarTiragem(page, baseURL, 'carta-do-dia', 1, 'Hoje')
  await guardarTiragem(page, baseURL, 'tres-cartas', 4, 'Esta semana')

  await page.goto(baseURL + '/tarot/diario')
  const itens = page.getByTestId('tiragem-guardada')
  await expect(itens).toHaveCount(2)
  // a mais recente primeiro
  await expect(itens.first()).toHaveAttribute('data-tiragem', 'tres-cartas')
  await page.getByLabel('Tiragem').selectOption('carta-do-dia')
  await expect(page).toHaveURL(/tiragem=carta-do-dia/)
  await expect(itens).toHaveCount(1)
  await expect(itens.first()).toContainText('Hoje')
  await page.getByLabel('Tiragem').selectOption('cruz-celta')
  await expect(page.getByText('Nenhuma tiragem desse tipo.')).toBeVisible()

  await page.goto(baseURL + '/tarot/diario/00000000-0000-0000-0000-000000000000')
  await expect(page.getByRole('heading', { name: 'Tiragem não encontrada' })).toBeVisible()
})

for (const tema of TEMAS) {
  test(`segue o design system, tema ${tema}`, async ({ page, baseURL }) => {
    test.setTimeout(90_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const conta = novaConta(baseURL)
    await abrirLogado(page, baseURL, '/tarot/diario', conta)
    await aplicarTema(page, tema)
    const conferir = async (pagina) => {
      await page.mouse.move(0, 0)
      await page.waitForTimeout(250)
      await expect(pagina).toBeVisible()
      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    }
    // vazio
    await conferir(page.getByTestId('pagina-diario-tarot'))

    // o painel de guardar, antes e depois (a página anterior já carregou: conferir esperou por ela)
    await page.goto(baseURL + '/tarot/tiragens?tiragem=cruz-celta')
    await aplicarTema(page, tema)
    await fazerTiragem(page, 10)
    await conferir(page.getByTestId('pagina-tiragens'))
    await guardar(page).getByRole('button', { name: 'Salvar no diário' }).click()
    await expect(guardar(page).getByRole('link', { name: 'Ver no diário' })).toBeVisible()
    await conferir(page.getByTestId('pagina-tiragens'))

    // o histórico e a tiragem guardada
    await page.goto(baseURL + '/tarot/diario')
    await aplicarTema(page, tema)
    await expect(page.getByTestId('tiragem-guardada')).toHaveCount(1)
    await conferir(page.getByTestId('pagina-diario-tarot'))
    await page.getByTestId('tiragem-guardada').click()
    await conferir(page.getByTestId('tiragem-salva'))
    await page.getByRole('button', { name: 'Apagar' }).click()
    await conferir(page.getByTestId('tiragem-salva'))
  })
}
