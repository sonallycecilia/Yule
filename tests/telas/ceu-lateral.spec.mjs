// Barra lateral "Céu do mês" do site: aparece em todas as telas, recolhe e lembra a escolha.
// Só na página real (projetos web-site e web-app).
import { test as base, expect } from '@playwright/test'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro } from '../lib/design.mjs'
import { abrirLogado, criarEntrada, criarFicha } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

for (const tema of TEMAS) {
  test.describe(`Céu do mês na lateral, tema ${tema}`, () => {
    test.beforeEach(({ formato }) => {
      test.skip(formato !== 'web', 'só existe na página real')
    })

    test('no site, fica aberta em todas as telas e recolhe sem perder a escolha', async ({ page, baseURL }) => {
      test.skip((page.viewportSize()?.width ?? 0) < 768, 'no celular o céu do mês fica no fim da aba Sabbaths')
      await abrirLogado(page, baseURL, '/')
      await aplicarTema(page, tema)
      const lateral = page.getByTestId('ceu-lateral')
      await expect(lateral).toHaveAttribute('data-aberta', 'true')
      await expect(lateral.getByTestId('ceu-do-mes')).toBeVisible()
      await expect(lateral.getByTestId('ceu-evento').first()).toBeVisible()
      // o detalhe do dia mostra a semana do ano (ISO 8601) acima da data
      await expect(lateral.getByTestId('dia-semana-do-ano')).toHaveText(/^Semana #([1-9]|[1-4]\d|5[0-3])$/)
      expect(await coresForaDosTokens(lateral, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(lateral)).toEqual([])
      expect(await alvosPequenos(lateral)).toEqual([])

      // navegação dentro do app (recarregar a página repetiria o refresh token de uso único dos testes)
      const menu = page.getByRole('navigation', { name: 'Principal' })
      for (const tela of ['Diário', 'Grimório', 'Sabbaths']) {
        await menu.getByRole('link', { name: tela, exact: true }).click()
        await expect(page.getByTestId('ceu-lateral').getByTestId('ceu-do-mes')).toBeVisible()
        await expect(page.getByTestId('ceu-do-mes')).toHaveCount(1)
      }

      // continua visível depois de rolar a página
      await page.mouse.wheel(0, 2000)
      await expect(page.getByTestId('ceu-lateral').getByRole('button', { name: 'Recolher o céu do mês' })).toBeInViewport()

      await page.getByRole('button', { name: 'Recolher o céu do mês' }).click()
      await expect(lateral).toHaveAttribute('data-aberta', 'false')
      await expect(page.getByTestId('ceu-do-mes')).toHaveCount(0)
      expect(await alvosPequenos(lateral)).toEqual([])

      // a escolha vale ao trocar de tela e fica salva no aparelho
      await menu.getByRole('link', { name: 'Diário', exact: true }).click()
      await expect(page.getByTestId('ceu-lateral')).toHaveAttribute('data-aberta', 'false')
      expect(await page.evaluate(() => localStorage.getItem('yule.ceu'))).toBe('fechado')
      await page.getByRole('button', { name: 'Abrir o céu do mês' }).click()
      await expect(page.getByTestId('ceu-lateral').getByTestId('ceu-do-mes')).toBeVisible()
      expect(await page.evaluate(() => localStorage.getItem('yule.ceu'))).toBe('aberto')
    })

    test('no celular, não há barra lateral', async ({ page, baseURL }) => {
      test.skip((page.viewportSize()?.width ?? 0) >= 768, 'só no celular')
      await abrirLogado(page, baseURL, '/')
      await expect(page.getByTestId('ceu-lateral')).toHaveCount(0)
      await page.getByRole('link', { name: 'Sabbaths' }).click()
      await expect(page).toHaveURL(/\/sabbats$/)
      await expect(page.getByTestId('ceu-do-mes')).toBeVisible()
    })

    test('a borda direita muda a largura entre 400 e 640px, e a faixa do topo se alinha ao cabeçalho', async ({ page, baseURL }) => {
      test.skip((page.viewportSize()?.width ?? 0) < 1280, 'precisa de espaço para alargar')
      await abrirLogado(page, baseURL, '/')
      await aplicarTema(page, tema)
      const lateral = page.getByTestId('ceu-lateral')
      await expect(lateral).toHaveAttribute('data-aberta', 'true')

      // o nome aparece uma vez só: na faixa do topo, e o cartão mostra só o mês
      await expect(lateral.getByText('Céu do mês', { exact: true })).toHaveCount(1)
      await expect(lateral.getByText(/^Céu de /)).toHaveCount(0)

      const faixa = await lateral.getByRole('button', { name: 'Recolher o céu do mês' }).locator('..').boundingBox()
      const cabecalho = await page.locator('header').first().boundingBox()
      expect(Math.round(faixa.height)).toBe(Math.round(cabecalho.height))

      const largura = async () => Math.round((await lateral.boundingBox()).width)
      expect(await largura()).toBe(400)
      const alca = lateral.getByRole('separator', { name: 'Largura do céu do mês' })
      const caixa = await alca.boundingBox()
      await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + 200)
      await page.mouse.down()
      await page.mouse.move(caixa.x + 120, caixa.y + 200, { steps: 4 })
      await page.mouse.up()
      expect(await largura()).toBeGreaterThan(500)
      await alca.focus()
      await page.keyboard.press('End')
      expect(await largura()).toBe(640)
      expect(await page.evaluate(() => localStorage.getItem('yule.ceu.largura'))).toBe('640')
      await page.keyboard.press('Home')
      expect(await largura()).toBe(400)
    })

    test('a barra lateral também aparece na aba Calendário', async ({ page, baseURL }) => {
      test.skip((page.viewportSize()?.width ?? 0) < 768, 'no celular não há barra lateral')
      await abrirLogado(page, baseURL, '/calendario')
      await expect(page.getByTestId('pagina-calendario')).toBeVisible()
      await expect(page.getByTestId('ceu-lateral')).toHaveCount(1)
    })

    test('mostra as mesmas fichas da aba Calendário e coloca e tira fichas no dia escolhido', async ({ page, baseURL }) => {
      test.skip((page.viewportSize()?.width ?? 0) < 768, 'no celular não há barra lateral')
      // a ficha existe antes de a página abrir (a lista do grimório fica em cache por 30 s)
      const nomeFicha = `Arruda lateral ${tema} ${Date.now()}`
      await criarFicha(baseURL, { type: 'ERVA', name: nomeFicha, summary: 'Proteção' })
      await abrirLogado(page, baseURL, '/')
      await aplicarTema(page, tema)
      const lateral = page.getByTestId('ceu-lateral')

      const dia = lateral.getByTestId('calendario-dia').nth(9)
      const iso = await dia.getAttribute('data-dia')
      await dia.click()
      await expect(dia).toHaveAttribute('aria-selected', 'true')
      const painel = lateral.getByTestId('ceu-dia')
      await expect(painel.getByRole('heading', { name: 'Do grimório' })).toBeVisible()

      const form = painel.getByTestId('calendario-adicionar')
      await form.getByTestId('calendario-busca').fill(nomeFicha.slice(0, 20))
      await form.getByTestId('calendario-opcao').filter({ hasText: nomeFicha }).click()
      await form.getByTestId('calendario-nota').fill('Pendurar na porta')
      await form.getByTestId('calendario-colocar').click()

      await expect(painel.getByTestId('calendario-dia-fichas')).toContainText(nomeFicha)
      await expect(dia).toHaveAttribute('aria-label', new RegExp(nomeFicha))
      await expect(dia.getByTestId('marca-ametista')).toBeVisible()
      expect(await coresForaDosTokens(lateral, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(lateral)).toEqual([])
      expect(await alvosPequenos(lateral)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)

      // os mesmos dados na aba Calendário (navegação dentro do app: recarregar repetiria o refresh token)
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Calendário' }).click()
      const quadrado = page.getByTestId('pagina-calendario').locator(`[data-testid="calendario-quadrado"][data-dia="${iso}"]`)
      await expect(quadrado).toHaveAttribute('aria-label', new RegExp(nomeFicha))

      // tirar na lateral também tira da aba Calendário
      await lateral.getByTestId('calendario-dia').nth(9).click()
      await lateral.getByTestId('ceu-dia').getByRole('button', { name: `Tirar ${nomeFicha} deste dia` }).click()
      await expect(lateral.getByTestId('calendario-dia').nth(9)).not.toHaveAttribute('aria-label', new RegExp(nomeFicha))
      await expect(quadrado).not.toHaveAttribute('aria-label', new RegExp(nomeFicha))
    })
  })
}

// Comportamentos que não dependem do tema.
test.describe('Céu do mês na lateral, escolhas e transições', () => {
  test.beforeEach(({ formato }) => {
    test.skip(formato !== 'web', 'só existe na página real')
  })

  test('as escolhas salvas (aberta ou recolhida, largura) são lidas de volta ao abrir o site', async ({ page, baseURL }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1280, 'precisa de espaço para alargar')
    await abrirLogado(page, baseURL, '/')
    const lateral = page.getByTestId('ceu-lateral')
    const largura = async () => Math.round((await lateral.boundingBox()).width)
    // Grava como se fosse de uma visita anterior e abre o site de novo. Antes de recarregar, espera a página
    // abrir logada: o refresh token é de uso único, e recarregar no meio do refresh derrubaria a sessão.
    const abrirCom = async (salvo) => {
      await expect(lateral).toBeVisible()
      await page.evaluate((salvo) => {
        for (const [k, v] of Object.entries(salvo)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)
      }, salvo)
      await page.reload()
    }

    // sem nada salvo, numa tela larga: aberta, com 400px
    await abrirCom({ 'yule.ceu': null, 'yule.ceu.largura': null })
    await expect(lateral).toHaveAttribute('data-aberta', 'true')
    expect(await largura()).toBe(400)

    await abrirCom({ 'yule.ceu': 'aberto', 'yule.ceu.largura': '560' })
    await expect(lateral).toHaveAttribute('data-aberta', 'true')
    expect(await largura()).toBe(560)
    await expect(lateral.getByRole('separator', { name: 'Largura do céu do mês' })).toHaveAttribute('aria-valuenow', '560')

    await abrirCom({ 'yule.ceu': 'fechado' })
    await expect(lateral).toHaveAttribute('data-aberta', 'false')
    await expect(page.getByTestId('ceu-do-mes')).toHaveCount(0)

    // reabrir mantém a largura salva
    await page.getByRole('button', { name: 'Abrir o céu do mês' }).click()
    expect(await largura()).toBe(560)

    // um valor fora da faixa salvo no aparelho fica entre 400 e 640
    await abrirCom({ 'yule.ceu.largura': '900' })
    expect(await largura()).toBe(640)
    await abrirCom({ 'yule.ceu.largura': '120' })
    expect(await largura()).toBe(400)
  })

  test('a largura muda pelas setas do teclado, com passo maior segurando Shift', async ({ page, baseURL }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1280, 'precisa de espaço para alargar')
    await abrirLogado(page, baseURL, '/')
    const lateral = page.getByTestId('ceu-lateral')
    const alca = lateral.getByRole('separator', { name: 'Largura do céu do mês' })
    const confere = async (px) => {
      await expect(alca).toHaveAttribute('aria-valuenow', String(px))
      expect(Math.round((await lateral.boundingBox()).width)).toBe(px)
      expect(await page.evaluate(() => localStorage.getItem('yule.ceu.largura'))).toBe(String(px))
    }

    await alca.focus()
    await page.keyboard.press('ArrowRight')
    await confere(416)
    await page.keyboard.press('Shift+ArrowRight')
    await confere(480)
    await page.keyboard.press('ArrowLeft')
    await confere(464)
    await page.keyboard.press('Shift+ArrowLeft')
    await confere(400)
    // não passa dos limites
    await page.keyboard.press('ArrowLeft')
    await confere(400)
    await page.keyboard.press('End')
    await page.keyboard.press('Shift+ArrowRight')
    await confere(640)
  })

  test('a lista mostra as fases com signo e hora, o Sol mudando de signo, eclipses e retrógrados, em ordem', async ({ page, baseURL }) => {
    // no site fica na barra lateral; no celular, no fim da aba Sabbaths
    await abrirLogado(page, baseURL, '/sabbats')
    const ceu = page.getByTestId('ceu-do-mes')
    await expect(ceu).toBeVisible()
    const eventos = ceu.getByTestId('ceu-evento')
    const doTipo = (tipo) => ceu.locator(`[data-testid="ceu-evento"][data-tipo="${tipo}"]`)
    const hora = /\d{2}h\d{2}/

    // fases: "Lua Cheia em Gêmeos", com a hora
    await expect(doTipo('fase').first()).toBeVisible()
    for (const fase of await doTipo('fase').all()) {
      await expect(fase).toContainText(/(Lua Nova|Quarto Crescente|Lua Cheia|Quarto Minguante) em \S+/)
      await expect(fase).toContainText(hora)
    }
    // o Sol muda de signo todo mês
    await expect(doTipo('sol')).toHaveCount(1)
    await expect(doTipo('sol')).toContainText(/Sol entra em \S+/)
    await expect(doTipo('sol')).toContainText(hora)

    // em ordem de data
    const datas = await eventos.locator('time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')))
    expect(datas).toEqual([...datas].sort())

    // eclipses e retrógrados não acontecem todo mês: avança até achar (há os dois em menos de um ano)
    let eclipse = false
    let retrogrado = false
    for (let i = 0; i < 12 && !(eclipse && retrogrado); i++) {
      if (!eclipse && (await doTipo('eclipse').count()) > 0) {
        await expect(doTipo('eclipse').first()).toContainText(/Eclipse (lunar|solar)/)
        await expect(doTipo('eclipse').first()).toContainText(hora)
        eclipse = true
      }
      if (!retrogrado && (await doTipo('retrogrado').count()) > 0) {
        const r = doTipo('retrogrado').first()
        await expect(r).toContainText(/(Mercúrio|Vênus|Marte) fica retrógrado/)
        // estação de planeta é só o dia, sem hora
        await expect(r).not.toContainText(hora)
        retrogrado = true
      }
      if (!(eclipse && retrogrado)) {
        const mes = await ceu.getByTestId('ceu-mes').textContent()
        await ceu.getByRole('button', { name: 'Próximo mês' }).click()
        await expect(ceu.getByTestId('ceu-mes')).not.toHaveText(mes)
        await expect(doTipo('fase').first()).toBeVisible()
      }
    }
    expect(eclipse, 'nenhum eclipse em 12 meses').toBe(true)
    expect(retrogrado, 'nenhum retrógrado em 12 meses').toBe(true)
  })
})

// Entradas do diário no Céu do mês: os mesmos dados da aba Calendário (GET /entries?from=&to=).
for (const tema of TEMAS) {
  test.describe(`Céu do mês, entradas do diário, tema ${tema}`, () => {
    test.beforeEach(({ formato }) => {
      test.skip(formato !== 'web', 'só existe na página real')
    })

    test('mostra as entradas do mês na grade, no dia escolhido e na legenda', async ({ page, baseURL }) => {
      const agora = new Date()
      // 23h50 da hora local: em UTC já é o dia seguinte, então um desvio de fuso mudaria o dia.
      const dia = new Date(agora.getFullYear(), agora.getMonth(), 1, 23, 50)
      const iso = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-01`
      const titulo = `Lua no quintal ${tema} ${Date.now()}`
      const entrada = await criarEntrada(baseURL, { title: titulo, content: '', mood: 'CALMA', entryDate: dia.toISOString() })
      // no site, na barra lateral; no celular, no fim da aba Sabbaths
      await abrirLogado(page, baseURL, (page.viewportSize()?.width ?? 0) < 768 ? '/sabbats' : '/')
      await aplicarTema(page, tema)
      const ceu = page.getByTestId('ceu-do-mes')
      await expect(ceu).toBeVisible()

      const quadrado = ceu.locator(`[data-testid="calendario-dia"][data-dia="${iso}"]`)
      await expect(quadrado).toHaveAttribute('aria-label', new RegExp(`Entrada do diário: ${titulo}`))
      await expect(quadrado.getByTestId('marca-entrada')).toBeVisible()
      await expect(quadrado.getByTestId('marca-entrada')).toHaveCSS('border-top-color', cores[tema].luar)

      await quadrado.click()
      const lista = ceu.getByTestId('ceu-dia').getByTestId('calendario-dia-entradas')
      await expect(lista.getByRole('link', { name: titulo })).toHaveAttribute('href', `/diario/${entrada.id}`)
      await expect(lista.getByRole('listitem').filter({ hasText: titulo })).toContainText('23h50 · Calma')
      await expect(ceu.getByTestId('ceu-dia').getByRole('link', { name: 'Escrever sobre este dia' })).toHaveAttribute('href', `/nova-entrada?data=${iso}`)

      const legenda = ceu.getByTestId('ceu-legenda')
      await legenda.getByRole('button', { name: 'Legenda' }).click()
      await expect(legenda).toContainText('Entrada do diário')

      expect(await coresForaDosTokens(ceu, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(ceu)).toEqual([])
      expect(await alvosPequenos(ceu)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    })
  })
}
