// Critérios de aceite da página de tiragens (/tarot/tiragens) e das guias Cartas/Tiragens/Diário da aba Tarô.
// Ainda não há tela de referência para as tiragens, então tudo roda só na página real (projetos web-site e web-app).
import { test as base, expect } from '@playwright/test'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro } from '../lib/design.mjs'
import { abrirLogado } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

const TIRAGENS = ['carta-do-dia', 'tres-cartas', 'lua-nova', 'lua-cheia', 'cruz-celta']

test.beforeEach(({ formato }) => {
  test.skip(formato !== 'web', 'as tiragens ainda não têm tela de referência')
})

test('as guias Cartas, Tiragens e Diário, abaixo de Tarô, levam de uma página à outra', async ({ page, baseURL }) => {
  await abrirLogado(page, baseURL, '/tarot')
  const guias = page.getByTestId('tarot-guias')
  await expect(guias.getByRole('link')).toHaveText(['Cartas', 'Tiragens', 'Diário'])
  await expect(guias.getByRole('link', { name: 'Cartas' })).toHaveAttribute('aria-current', 'page')

  await guias.getByRole('link', { name: 'Tiragens' }).click()
  await expect(page).toHaveURL(/\/tarot\/tiragens$/)
  await expect(page.getByTestId('pagina-tiragens')).toBeVisible()
  await expect(guias.getByRole('link', { name: 'Tiragens' })).toHaveAttribute('aria-current', 'page')
  await expect(guias.getByRole('link', { name: 'Cartas' })).not.toHaveAttribute('aria-current', 'page')
  // a aba Tarô da navegação principal continua marcada
  await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Tarô' })).toHaveAttribute('aria-current', 'page')

  await guias.getByRole('link', { name: 'Diário' }).click()
  await expect(page).toHaveURL(/\/tarot\/diario$/)
  await expect(page.getByTestId('pagina-diario-tarot')).toBeVisible()
  await expect(guias.getByRole('link', { name: 'Diário' })).toHaveAttribute('aria-current', 'page')

  await guias.getByRole('link', { name: 'Cartas' }).click()
  await expect(page).toHaveURL(/\/tarot$/)
  await expect(page.getByTestId('pagina-tarot')).toBeVisible()
})

test('as tiragens ficam no menu lateral, e o centro mostra a escolhida com o baralho e a mesa', async ({ page, baseURL }) => {
  await abrirLogado(page, baseURL, '/tarot/tiragens')
  const menu = page.getByTestId('tiragens-menu')
  const links = menu.getByRole('link')
  await expect(links).toHaveCount(TIRAGENS.length)
  expect(await links.evaluateAll((els) => els.map((a) => new URL(a.href).searchParams.get('tiragem')))).toEqual(TIRAGENS)

  // sem escolha, abre a Carta do dia
  const centro = page.getByTestId('tiragem')
  await expect(centro).toHaveAttribute('data-tiragem', 'carta-do-dia')
  await expect(menu.getByRole('link', { name: /Carta do dia/ })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Carta do dia', level: 1 })).toBeVisible()
  await expect(page.getByTestId('baralho')).toBeVisible()
  await expect(page.getByTestId('baralho')).toContainText('78 cartas no monte')
  await expect(page.getByTestId('tiragem-mesa').getByTestId('lugar')).toHaveCount(1)

  await menu.getByRole('link', { name: /Cruz Celta/ }).click()
  await expect(page).toHaveURL(/tiragem=cruz-celta/)
  await expect(centro).toHaveAttribute('data-tiragem', 'cruz-celta')
  await expect(menu.getByRole('link', { name: /Cruz Celta/ })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Cruz Celta', level: 1 })).toBeVisible()
  await expect(centro).toContainText('10 cartas')
  await expect(page.getByTestId('tiragem-mesa').getByTestId('lugar')).toHaveCount(10)
  await expect(page.getByRole('list', { name: 'Posições' }).getByRole('listitem')).toHaveCount(10)

  // um endereço com tiragem desconhecida cai na primeira
  await page.goto(baseURL + '/tarot/tiragens?tiragem=nao-existe')
  await expect(centro).toHaveAttribute('data-tiragem', 'carta-do-dia')
})

const mesa = (page) => page.getByTestId('tiragem-mesa')
const cartasNaMesa = (page) => mesa(page).getByTestId('carta-na-mesa')
const naPosicao = (page, n) => mesa(page).locator(`[data-posicao="${n}"]`)
const leque = (page) => page.getByTestId('leque').getByTestId('carta-do-monte')
const aviso = (page) => page.getByTestId('tiragem-aviso')

/** Arrasta com o mouse a carta do monte `de` até o elemento `para` (segura pela faixa visível da carta). */
async function arrastar(page, de, para) {
  await para.scrollIntoViewIfNeeded()
  const a = await de.boundingBox()
  const b = await para.boundingBox()
  await page.mouse.move(a.x + 6, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + 16, a.y + a.height / 2 + 12, { steps: 3 })
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 })
  // perto da borda da tela a página rola sozinha durante o arrasto: segue o alvo até ele parar
  for (let k = 0, antes = b; k < 20; k++) {
    await page.waitForTimeout(50)
    const agora = await para.boundingBox()
    await page.mouse.move(agora.x + agora.width / 2, agora.y + agora.height / 2)
    if (Math.abs(agora.y - antes.y) < 1) break
    antes = agora
  }
  await page.mouse.up()
}

/** Embaralha do jeito pedido (Aleatório, se nada for dito) e abre o monte na mesa. */
async function embaralharEAbrir(page, ...jeitos) {
  const grupo = page.getByTestId('embaralhar')
  for (const nome of jeitos.length ? jeitos : ['Aleatório']) await grupo.getByRole('button', { name: nome, exact: true }).click()
  await page.getByRole('button', { name: 'Abrir o monte' }).click()
}

/** Embaralha e escolhe as `n` cartas tocando nelas (cada toque vai para o próximo lugar vazio). */
async function embaralharEEscolher(page, n) {
  await embaralharEAbrir(page)
  await expect(leque(page)).toHaveCount(78)
  for (let k = 0; k < n; k++) await leque(page).first().click({ position: { x: 6, y: 30 } })
  await expect(cartasNaMesa(page)).toHaveCount(n)
}

test('embaralhar abre o monte inteiro, e a carta arrastada vai para o lugar onde é solta', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  await expect(page.getByTestId('leque')).toHaveCount(0)
  await embaralharEAbrir(page)
  await expect(leque(page)).toHaveCount(78)
  await expect(page.getByRole('switch', { name: 'Cartas invertidas' })).toHaveCount(0)
  await expect(aviso(page)).toContainText('Escolha 4 cartas')

  // arrastada até o lugar 3, fica no 3
  await arrastar(page, leque(page).nth(3), naPosicao(page, 3))
  await expect(naPosicao(page, 3).getByTestId('carta-na-mesa')).toHaveCount(1)
  await expect(leque(page)).toHaveCount(77)
  await expect(aviso(page)).toContainText('Faltam 3 cartas')

  // lugar ocupado não aceita outra, e soltar fora da mesa devolve a carta ao monte
  await arrastar(page, leque(page).nth(3), naPosicao(page, 3))
  await expect(leque(page)).toHaveCount(77)
  await arrastar(page, leque(page).nth(3), page.getByRole('heading', { level: 1 }))
  await expect(leque(page)).toHaveCount(77)
  await expect(cartasNaMesa(page)).toHaveCount(1)

  // um toque põe no primeiro lugar vazio; pelo teclado, setas andam e Enter escolhe
  await leque(page).first().click({ position: { x: 6, y: 30 } })
  await expect(naPosicao(page, 1).getByTestId('carta-na-mesa')).toHaveCount(1)
  await leque(page).first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(leque(page).nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(naPosicao(page, 2).getByTestId('carta-na-mesa')).toHaveCount(1)
  await leque(page).first().click({ position: { x: 6, y: 30 } })
  await expect(naPosicao(page, 4).getByTestId('carta-na-mesa')).toHaveCount(1)

  // com a tiragem completa, o monte se fecha
  await expect(page.getByTestId('leque')).toHaveCount(0)
  await expect(page.getByTestId('baralho')).toContainText('74 cartas no monte')
  await expect(aviso(page)).toContainText('0 de 4 cartas viradas')
})

test('vira as cartas uma a uma; a mesa sobrevive a recarregar a página e a abrir uma carta', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=cruz-celta')
  await expect(page.getByRole('switch', { name: 'Cartas invertidas' })).toHaveAttribute('aria-checked', 'true')

  await embaralharEEscolher(page, 10)
  await expect(page.getByTestId('baralho')).toContainText('68 cartas no monte')
  await expect(mesa(page).getByTestId('lugar')).toHaveCount(0)
  await expect(aviso(page)).toContainText('0 de 10 cartas viradas')
  await expect(page.getByTestId('posicao-carta')).toHaveCount(0)
  await expect(page.getByTestId('significados')).toHaveCount(0)

  await page.getByRole('button', { name: 'Virar a carta 3, O que coroa' }).click()
  await expect(cartasNaMesa(page).nth(2)).toHaveAttribute('role', 'img')
  await expect(aviso(page)).toContainText('1 de 10 cartas viradas')
  const posicoes = page.getByTestId('posicao')
  await expect(posicoes.nth(2).getByTestId('posicao-carta')).toBeVisible()
  await expect(page.getByTestId('posicao-carta')).toHaveCount(1)
  // a seção Significados mostra a carta virada, a posição e o texto dela
  const terceira = await cartasNaMesa(page).nth(2).getAttribute('data-carta')
  await expect(page.getByTestId('significado')).toHaveCount(1)
  await expect(page.getByTestId('significado').first()).toHaveAttribute('data-carta', terceira)
  await expect(page.getByTestId('significado').first()).toContainText('3 · O que coroa')

  await page.reload()
  await expect(cartasNaMesa(page)).toHaveCount(10)
  await expect(aviso(page)).toContainText('1 de 10 cartas viradas')

  await page.getByRole('button', { name: 'Virar todas' }).click()
  await expect(aviso(page)).toContainText('Todas as cartas estão viradas')
  await expect(page.getByRole('button', { name: 'Virar todas' })).toHaveCount(0)
  const codes = await cartasNaMesa(page).evaluateAll((els) => els.map((e) => e.dataset.carta))
  expect(codes.every(Boolean)).toBe(true)
  expect(new Set(codes).size).toBe(10)
  await expect(page.getByTestId('posicao-carta')).toHaveCount(10)
  await expect(page.getByTestId('significado')).toHaveCount(10)
  expect(await page.getByTestId('significado').evaluateAll((els) => els.map((e) => e.dataset.carta))).toEqual(codes)

  // o nome na lista leva à carta, e voltar mantém a mesa
  const nome = await posicoes.first().getByRole('link').textContent()
  await posicoes.first().getByRole('link').click()
  await expect(page.getByRole('heading', { name: nome, level: 1 })).toBeVisible()
  await page.goBack()
  await expect(aviso(page)).toContainText('Todas as cartas estão viradas')

  await page.getByRole('button', { name: 'Recomeçar' }).click()
  await expect(mesa(page).getByTestId('lugar')).toHaveCount(10)
  await expect(page.getByTestId('baralho')).toContainText('78 cartas no monte')
  await expect(page.getByTestId('embaralhar')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Abrir o monte' })).toBeDisabled()
})

test('a escolha pode ser interrompida: recarregar mantém o monte aberto e Recomeçar fecha', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  await embaralharEAbrir(page)
  await leque(page).first().click({ position: { x: 6, y: 30 } })
  await page.reload()
  await expect(leque(page)).toHaveCount(77)
  await expect(cartasNaMesa(page)).toHaveCount(1)
  await page.getByRole('button', { name: 'Recomeçar' }).click()
  await expect(page.getByTestId('leque')).toHaveCount(0)
  await expect(mesa(page).getByTestId('lugar')).toHaveCount(4)
})

test('sem cartas invertidas, nenhuma carta sai invertida, e a escolha fica guardada', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=cruz-celta')
  const interruptor = page.getByRole('switch', { name: 'Cartas invertidas' })
  await interruptor.click()
  await expect(interruptor).toHaveAttribute('aria-checked', 'false')
  // 3 rodadas de 10 cartas: com invertidas ligadas, a chance de nenhuma sair invertida seria de 1 em 10^9
  for (let r = 0; r < 3; r++) {
    await embaralharEEscolher(page, 10)
    await page.getByRole('button', { name: 'Virar todas' }).click()
    await expect(cartasNaMesa(page).and(page.locator('[data-invertida]'))).toHaveCount(0)
    await expect(page.getByTestId('posicao-carta').filter({ hasText: 'invertida' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Recomeçar' }).click()
  }
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Cartas invertidas' })).toHaveAttribute('aria-checked', 'false')
})

test('trocar de tiragem começa uma leitura nova', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  await embaralharEEscolher(page, 4)
  await page.getByTestId('tiragens-menu').getByRole('link', { name: /Carta do dia/ }).click()
  await expect(mesa(page).getByTestId('lugar')).toHaveCount(1)
  await expect(page.getByTestId('baralho')).toContainText('78 cartas no monte')
  await embaralharEEscolher(page, 1)
  await page.getByRole('button', { name: 'Virar a carta 1, O dia' }).click()
  await expect(aviso(page)).toContainText('A carta está virada')
})

test('os cinco jeitos de embaralhar ficam na mesa; só dá para abrir o monte depois de embaralhar', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  const grupo = page.getByTestId('embaralhar')
  await expect(grupo.getByRole('button')).toHaveText(['Aleatório', 'Intercalar', 'Por cima', 'Cortar', 'Lavar na mesa'])
  // o corte é feito à mão; os outros quatro embaralham sozinhos
  const abrir = page.getByRole('button', { name: 'Abrir o monte' })
  await expect(abrir).toBeDisabled()
  await expect(page.getByTestId('vezes')).toHaveText('ainda não embaralhado')

  const contar = [
    ['Intercalar', 'Intercalar: o monte se dividiu em duas metades'],
    ['Por cima', 'Por cima: pequenos blocos'],
    ['Lavar na mesa', 'Lavar na mesa: as cartas se espalharam'],
    ['Aleatório', 'Aleatório: o monte inteiro se misturou'],
  ]
  for (const [i, [nome, texto]] of contar.entries()) {
    await grupo.getByRole('button', { name: nome, exact: true }).click()
    await expect(aviso(page)).toContainText(texto)
    await expect(page.getByTestId('vezes')).toHaveText(i === 0 ? 'embaralhado 1 vez' : `embaralhado ${i + 1} vezes`)
  }
  await expect(aviso(page)).toContainText('Você embaralhou 4 vezes')
  await expect(abrir).toBeEnabled()

  // a ordem do monte guardado é sempre as 78 cartas, cada uma uma vez
  const monte = await page.evaluate(() => JSON.parse(localStorage.getItem('yule.tarot.monte')))
  expect(monte).toHaveLength(78)
  expect(new Set(monte.map((c) => c.code)).size).toBe(78)
})

/** O monte guardado no aparelho (espera a página gravá-lo). */
async function monteGuardado(page) {
  await expect.poll(() => page.evaluate(() => localStorage.getItem('yule.tarot.monte'))).not.toBeNull()
  return page.evaluate(() => JSON.parse(localStorage.getItem('yule.tarot.monte')))
}
const pilhas = (page) => page.getByTestId('corte').getByTestId('pilha')
const tamanhos = (page) => pilhas(page).evaluateAll((els) => els.map((e) => Number(e.dataset.cartas)))

test('cortar: você escolhe onde cortar (teclado, toque ou arrastando), em até três montes, e a ordem de juntar', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  const M = (await monteGuardado(page)).map((c) => c.code)
  expect(M).toHaveLength(78)

  await page.getByTestId('embaralhar').getByRole('button', { name: 'Cortar' }).click()
  await expect(page.getByTestId('corte')).toBeVisible()
  await expect(page.getByTestId('embaralhar')).toHaveCount(0)
  await expect(pilhas(page)).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Juntar os montes' })).toBeDisabled()

  // pelo teclado: Home leva a linha para 1 carta por cima, as setas descem, Enter corta
  const corte = page.getByRole('slider')
  await corte.focus()
  await page.keyboard.press('Home')
  await expect(corte).toHaveAttribute('aria-valuenow', '1')
  for (let k = 0; k < 19; k++) await page.keyboard.press('ArrowDown')
  await expect(corte).toHaveAttribute('aria-valuetext', '20 cartas por cima')
  await page.keyboard.press('Enter')
  // as 20 de cima viram um monte à direita
  expect(await tamanhos(page)).toEqual([58, 20])

  // com o mouse, arrastando a parte de cima para o lado: 10 cartas por cima do primeiro monte
  const primeiro = page.getByRole('slider').first()
  const caixa = await primeiro.boundingBox()
  const y = caixa.y + 16 + 10 * 3 // o desenho começa 16px abaixo do topo, 3px por carta
  await page.mouse.move(caixa.x + caixa.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(caixa.x + caixa.width / 2 + 60, y - 20, { steps: 5 })
  await page.mouse.up()
  expect(await tamanhos(page)).toEqual([48, 10, 20])
  // três montes: não corta mais
  await expect(page.getByRole('slider')).toHaveCount(0)

  // juntar: o primeiro tocado fica por cima
  await page.getByRole('button', { name: 'Juntar os montes' }).click()
  await expect(page.getByTestId('corte-instrucao')).toContainText('o primeiro fica por cima')
  await page.getByRole('button', { name: /^Monte 3,/ }).click()
  await expect(page.getByRole('button', { name: /^Monte 3,/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /^Monte 1,/ }).click()
  await page.getByRole('button', { name: /^Monte 2,/ }).click()

  await expect(page.getByTestId('corte')).toHaveCount(0)
  await expect(page.getByTestId('vezes')).toHaveText('embaralhado 1 vez')
  await expect(aviso(page)).toContainText('Cortar: você cortou o monte onde quis')
  // montes: [M[30:], M[20:30], M[:20]]; ordem 3, 1, 2
  expect((await monteGuardado(page)).map((c) => c.code)).toEqual([...M.slice(0, 20), ...M.slice(30), ...M.slice(20, 30)])
  await expect(page.getByRole('button', { name: 'Abrir o monte' })).toBeEnabled()
})

test('cortar: um toque corta na altura tocada; girar um monte inverte as cartas dele; cancelar não mexe no monte', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  const antes = await monteGuardado(page)
  const M = antes.map((c) => c.code)

  // cancelar
  await page.getByTestId('embaralhar').getByRole('button', { name: 'Cortar' }).click()
  await page.getByRole('slider').focus()
  await page.keyboard.press('Enter')
  expect(await tamanhos(page)).toEqual([39, 39])
  await page.getByRole('button', { name: 'Cancelar o corte' }).click()
  await expect(page.getByTestId('corte')).toHaveCount(0)
  await expect(page.getByTestId('vezes')).toHaveText('ainda não embaralhado')
  expect(await monteGuardado(page)).toEqual(antes)

  // um toque a 30 cartas do topo, girando o monte de cima
  await page.getByTestId('embaralhar').getByRole('button', { name: 'Cortar' }).click()
  await page.getByRole('slider').click({ position: { x: 44, y: 16 + 30 * 3 } })
  expect(await tamanhos(page)).toEqual([48, 30])
  const girar = pilhas(page).nth(1).getByRole('button', { name: /Girar|Girado/ })
  await girar.click()
  await expect(girar).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Juntar os montes' }).click()
  await page.getByRole('button', { name: /^Monte 1,/ }).click()
  await page.getByRole('button', { name: /^Monte 2,/ }).click()
  const depois = await monteGuardado(page)
  expect(depois.map((c) => c.code)).toEqual([...M.slice(30), ...M.slice(0, 30)])
  const inv = new Map(antes.map((c) => [c.code, c.invertida]))
  depois.forEach((c, i) => expect(c.invertida).toBe(i < 48 ? inv.get(c.code) : !inv.get(c.code)))
})

test('a animação do gesto acompanha o embaralhar, e os botões esperam ela terminar', async ({ page, baseURL }) => {
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=carta-do-dia')
  await page.getByTestId('embaralhar').getByRole('button', { name: 'Intercalar' }).click()
  await expect(page.getByTestId('baralho')).toHaveAttribute('data-gesto', 'intercalar')
  await expect(page.getByTestId('embaralhar').getByRole('button', { name: 'Cortar' })).toBeDisabled()
  await expect(aviso(page)).toContainText('Embaralhando')
  await expect(page.getByTestId('baralho')).not.toHaveAttribute('data-gesto')
  await expect(page.getByTestId('vezes')).toHaveText('embaralhado 1 vez')
})

test('o monte guarda a ordem: ao recomeçar, as cartas da mesa voltam para cima dele', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=tres-cartas')
  await embaralharEEscolher(page, 4)
  // as que sobraram no monte, na ordem em que estão
  await page.getByRole('button', { name: 'Virar todas' }).click()
  const naMesa = await cartasNaMesa(page).evaluateAll((els) => els.map((e) => e.dataset.carta))
  const leitura = await page.evaluate(() => JSON.parse(sessionStorage.getItem('yule.tarot.leitura')).estado.monte.map((c) => c.code))
  await page.getByRole('button', { name: 'Recomeçar' }).click()
  const monte = await page.evaluate(() => JSON.parse(localStorage.getItem('yule.tarot.monte')).map((c) => c.code))
  expect(monte).toEqual([...naMesa, ...leitura])
  // e continua assim na próxima leitura, até embaralhar
  await page.reload()
  await expect(page.getByTestId('vezes')).toHaveText('ainda não embaralhado')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('yule.tarot.monte')).map((c) => c.code))).toEqual(monte)
})

for (const tema of TEMAS) {
  test(`segue o design system, tema ${tema}`, async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrirLogado(page, baseURL, '/tarot/tiragens?tiragem=cruz-celta')
    await aplicarTema(page, tema)
    const pagina = page.getByTestId('pagina-tiragens')
    const conferir = async () => {
      // tira o ponteiro de cima dos botões e espera a transição do hover acabar, para ler as cores finais
      await page.mouse.move(0, 0)
      await page.waitForTimeout(250)
      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    }
    await expect(pagina).toBeVisible()
    await conferir()

    // cortando, com dois montes e depois na hora de juntar
    await page.getByTestId('embaralhar').getByRole('button', { name: 'Cortar' }).click()
    await page.getByRole('slider').focus()
    await page.keyboard.press('Enter')
    await conferir()
    await page.getByRole('button', { name: 'Juntar os montes' }).click()
    await page.getByRole('button', { name: /^Monte 2,/ }).click()
    await conferir()
    await page.getByRole('button', { name: 'Cancelar o corte' }).click()

    // com o monte aberto e algumas cartas na mesa
    await embaralharEAbrir(page)
    for (let k = 0; k < 4; k++) await leque(page).first().click({ position: { x: 6, y: 30 } })
    await expect(leque(page)).toHaveCount(74)
    await conferir()

    // com a tiragem completa e metade das cartas viradas
    for (let k = 0; k < 6; k++) await leque(page).first().click({ position: { x: 6, y: 30 } })
    for (const i of [3, 5, 6, 8, 10]) await cartasNaMesa(page).nth(i - 1).getByRole('button').click()
    await expect(aviso(page)).toContainText('5 de 10')
    await conferir()
  })
}
