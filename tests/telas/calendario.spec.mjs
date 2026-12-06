// Aba Calendário: o céu do mês em grade grande, com fichas do grimório e entradas do diário dentro de cada dia.
// O que dá para ver numa tela parada roda contra as telas de referência (docs/telas/calendario-{site,app}.html,
// projetos site e app) e contra a página real em /calendario (web-site e web-app). O que precisa de clique
// ou da API roda só na página real.
import { test as base, expect } from '@playwright/test'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro } from '../lib/design.mjs'
import { abrirLogado, criarEntrada, criarFicha, novaConta } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

const urlDaTela = (formato) =>
  pathToFileURL(fileURLToPath(new URL(`../../docs/telas/calendario-${formato}.html`, import.meta.url))).href

/** "Hoje" da tela: data-hoje na raiz (fixo nas telas de referência) ou a data atual. */
async function hojeDaTela(pagina) {
  const iso = await pagina.getAttribute('data-hoje')
  if (!iso) return new Date()
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

const SO_NA_PAGINA = 'precisa de clique ou da API: só na página real'
// Testes que dependem dos dados fixos da tela de referência (um ritual, fichas e entradas em dias conhecidos).
// Na página real, os testes das entradas do diário criam os próprios dados (bloco "Calendário, entradas do diário").
const DADOS_DA_TELA = 'usa os dados fixos da tela de referência; na página real há testes próprios'

for (const tema of TEMAS) {
  test.describe(`Calendário, tema ${tema}`, () => {
    let pagina
    let nomeFicha

    test.beforeEach(async ({ page, formato, baseURL }) => {
      if (formato === 'web') {
        // a ficha existe antes de a página abrir (a lista do grimório fica em cache por 30 s)
        nomeFicha = `Quartzo rosa ${tema} ${Date.now()}`
        await criarFicha(baseURL, { type: 'CRISTAL', name: nomeFicha, summary: 'Amor-próprio' })
        await abrirLogado(page, baseURL, '/calendario')
      } else {
        await page.goto(urlDaTela(formato))
      }
      await aplicarTema(page, tema)
      pagina = page.getByTestId('pagina-calendario')
      await expect(pagina).toBeVisible()
    })

    test('está no menu e mostra a grade do mês com hoje marcado e escolhido', async ({ page }) => {
      await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Calendário' })).toBeVisible()
      const agora = await hojeDaTela(pagina)
      const diasNoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate()
      await expect(pagina.getByTestId('calendario-quadrado')).toHaveCount(diasNoMes)
      // quadrados 1×1, e o painel do dia fica acima da grade
      const caixa = await pagina.getByTestId('calendario-quadrado').first().boundingBox()
      expect(Math.abs(caixa.width - caixa.height)).toBeLessThanOrEqual(1)
      const painel = await pagina.getByTestId('calendario-dia-painel').boundingBox()
      const grade = await pagina.getByTestId('calendario-grade').boundingBox()
      expect(painel.y + painel.height).toBeLessThanOrEqual(grade.y)
      const hoje = pagina.locator('[data-testid="calendario-quadrado"][data-hoje]')
      await expect(hoje).toHaveCount(1)
      await expect(hoje).toHaveAttribute('aria-selected', 'true')
      await expect(pagina.getByTestId('calendario-dia-painel')).toContainText('iluminada')
      // "Semana #N" é o título do painel; embaixo, a data e "Do grimório" começam na mesma altura
      const painelDia = pagina.getByTestId('calendario-dia-painel')
      await expect(painelDia.getByRole('heading', { level: 2 })).toHaveText(/^Semana #([1-9]|[1-4]\d|5[0-3])$/)
      if ((page.viewportSize()?.width ?? 0) >= 768) {
        const data = await painelDia.getByRole('heading', { level: 3 }).first().boundingBox()
        const titulo = await painelDia.getByRole('heading', { name: 'Do grimório' }).boundingBox()
        expect(Math.abs(data.y - titulo.y)).toBeLessThanOrEqual(1)
      }
      // todo mês tem pelo menos 3 fases principais da Lua, marcadas nos quadrados
      expect(await pagina.locator('[data-testid="calendario-quadrado"][aria-label*="Lua Nova"], [data-testid="calendario-quadrado"][aria-label*="Lua Cheia"], [data-testid="calendario-quadrado"][aria-label*="Quarto"]').count()).toBeGreaterThanOrEqual(3)

      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    })

    test('troca de mês e volta para hoje', async ({ formato }) => {
      test.skip(formato !== 'web', SO_NA_PAGINA)
      const nome = pagina.getByTestId('calendario-mes-nome')
      const antes = await nome.textContent()
      await pagina.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(nome).not.toHaveText(antes)
      await expect(pagina.locator('[data-testid="calendario-quadrado"][data-hoje]')).toHaveCount(0)
      await pagina.getByRole('button', { name: 'Hoje', exact: true }).click()
      await expect(nome).toHaveText(antes)
    })

    test('no celular cada dia mostra só marcas; no site, os nomes', async ({ page }) => {
      const celular = (page.viewportSize()?.width ?? 0) < 768
      // Fases da Lua existem em todo mês.
      const comLua = pagina.getByTestId('calendario-quadrado').filter({ has: page.getByTestId('marca-lua') }).first()
      if (celular) {
        await expect(comLua.getByTestId('calendario-marcas')).toBeVisible()
        await expect(comLua.getByTestId('marca-lua')).toBeVisible()
        await expect(comLua.getByTestId('calendario-nomes')).toBeHidden()
      } else {
        await expect(comLua.getByTestId('calendario-marcas')).toBeHidden()
        await expect(comLua.getByTestId('calendario-nomes')).toBeVisible()
        await expect(comLua.getByTestId('calendario-nomes')).toContainText(/Lua|Quarto/)
      }

      // Sabbat: ponto ouro no celular, o nome em ouro no site. Nem todo mês tem um, então avança até achar.
      const comSabbat = pagina.getByTestId('calendario-quadrado').filter({ has: page.getByTestId('marca-sabbat') })
      for (let i = 0; i < 4 && (await comSabbat.count()) === 0; i++) {
        await pagina.getByRole('button', { name: 'Próximo mês' }).click()
      }
      const sabbat = comSabbat.first()
      await expect(sabbat).toBeAttached()
      if (celular) {
        await expect(sabbat.getByTestId('marca-sabbat')).toBeVisible()
        await expect(sabbat.getByTestId('calendario-nomes')).toBeHidden()
      } else {
        await expect(sabbat.getByTestId('marca-sabbat')).toBeHidden()
        const nome = sabbat.getByTestId('calendario-nomes').locator('[data-tipo="sabbat"]')
        await expect(nome).toHaveCSS('color', cores[tema].ouro)
        await expect(nome).toBeVisible()
        // o nome que aparece no quadrado também está no aria-label
        expect(await sabbat.getAttribute('aria-label')).toContain((await nome.textContent()).trim())
      }
    })

    test('em celulares estreitos a grade cabe sem rolagem lateral e com quadrados de 44px', async ({ page, formato }) => {
      test.skip(formato !== 'web', 'a tela de referência do app tem largura fixa (390px)')
      test.skip((page.viewportSize()?.width ?? 0) >= 768, 'só no celular')
      for (const largura of [360, 375, 390]) {
        await page.setViewportSize({ width: largura, height: 800 })
        const quadrados = pagina.getByTestId('calendario-quadrado')
        await expect(quadrados.first()).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `rolagem lateral em ${largura}px`).toBeLessThanOrEqual(largura)
        const grade = await pagina.getByTestId('calendario-grade').boundingBox()
        for (const caixa of await Promise.all((await quadrados.all()).map((q) => q.boundingBox()))) {
          expect(caixa.width).toBeGreaterThanOrEqual(44)
          expect(Math.abs(caixa.width - caixa.height)).toBeLessThanOrEqual(1)
          expect(caixa.x + caixa.width).toBeLessThanOrEqual(grade.x + grade.width + 0.5)
        }
        expect(await alvosPequenos(pagina.getByTestId('calendario-grade'))).toEqual([])
      }
    })

    test('coloca uma ficha do grimório num dia e tira de novo', async ({ page, formato }) => {
      test.skip(formato !== 'web', SO_NA_PAGINA)
      const dia = pagina.getByTestId('calendario-quadrado').nth(14)
      const iso = await dia.getAttribute('data-dia')
      await dia.click()
      await expect(dia).toHaveAttribute('aria-selected', 'true')

      const form = pagina.getByTestId('calendario-adicionar')
      await form.getByTestId('calendario-busca').fill(nomeFicha.slice(0, 20))
      await form.getByTestId('calendario-opcao').filter({ hasText: nomeFicha }).click()
      await form.getByTestId('calendario-nota').fill('Na janela, sob a lua')
      expect(await alvosPequenos(pagina)).toEqual([])
      await form.getByTestId('calendario-colocar').click()

      const fichas = pagina.getByTestId('calendario-dia-fichas')
      await expect(fichas).toContainText(nomeFicha)
      await expect(fichas).toContainText('Na janela, sob a lua')
      expect(await alvosPequenos(pagina)).toEqual([])
      const quadrado = pagina.locator(`[data-testid="calendario-quadrado"][data-dia="${iso}"]`)
      await expect(quadrado).toHaveAttribute('aria-label', new RegExp(nomeFicha))
      // ponto ametista no celular; o nome da ficha no site
      if ((page.viewportSize()?.width ?? 0) < 768) {
        await expect(quadrado.getByTestId('marca-ametista')).toBeVisible()
      } else {
        await expect(quadrado.getByTestId('calendario-ficha').filter({ hasText: nomeFicha })).toBeVisible()
      }
      expect(await textosSemContraste(pagina)).toEqual([])

      // a mesma ficha não aparece de novo na busca deste dia
      await form.getByTestId('calendario-busca').fill(nomeFicha.slice(0, 20))
      await expect(form.getByTestId('calendario-opcao').filter({ hasText: nomeFicha })).toHaveCount(0)

      await fichas.getByRole('button', { name: `Tirar ${nomeFicha} deste dia` }).click()
      await expect(pagina.getByTestId('calendario-dia-fichas')).toHaveCount(0)
      await expect(pagina.locator(`[data-testid="calendario-quadrado"][data-dia="${iso}"]`)).not.toHaveAttribute('aria-label', new RegExp(nomeFicha))
    })

    test('mostra os erros da API ao carregar, colocar e tirar fichas', async ({ page, formato }) => {
      test.skip(formato !== 'web', SO_NA_PAGINA)
      const problema = (detail) => ({
        status: 400,
        contentType: 'application/problem+json',
        body: JSON.stringify({ title: 'Bad Request', status: 400, detail }),
      })
      const form = pagina.getByTestId('calendario-adicionar')

      // colocar: a mensagem aparece no formulário e a ficha não entra no dia
      await page.route('**/api/calendar/items', (route) =>
        route.request().method() === 'POST' ? route.fulfill(problema('Não deu para colocar a ficha agora.')) : route.fallback())
      await form.getByTestId('calendario-busca').fill(nomeFicha.slice(0, 20))
      await form.getByTestId('calendario-opcao').filter({ hasText: nomeFicha }).click()
      await form.getByTestId('calendario-colocar').click()
      await expect(form.getByRole('alert')).toHaveText('Não deu para colocar a ficha agora.')
      await expect(pagina.getByTestId('calendario-dia-fichas')).toHaveCount(0)
      expect(await textosSemContraste(form)).toEqual([])
      await page.unroute('**/api/calendar/items')

      // tirar: a mensagem aparece na lista "Do grimório" e a ficha continua no dia
      await form.getByTestId('calendario-colocar').click()
      const fichas = pagina.getByTestId('calendario-dia-fichas')
      await expect(fichas).toContainText(nomeFicha)
      await page.route('**/api/calendar/items/*', (route) =>
        route.request().method() === 'DELETE' ? route.fulfill(problema('Não deu para tirar a ficha agora.')) : route.fallback())
      await fichas.getByRole('button', { name: `Tirar ${nomeFicha} deste dia` }).click()
      const lista = fichas.locator('..')
      await expect(lista.getByRole('alert')).toHaveText('Não deu para tirar a ficha agora.')
      await expect(fichas).toContainText(nomeFicha)
      expect(await textosSemContraste(lista)).toEqual([])
      await page.unroute('**/api/calendar/items/*')
      await fichas.getByRole('button', { name: `Tirar ${nomeFicha} deste dia` }).click()
      await expect(pagina.getByTestId('calendario-dia-fichas')).toHaveCount(0)

      // carregar: as fichas de outro mês não chegam, e o erro aparece embaixo da grade
      await page.route('**/api/calendar/items?month=*', (route) => route.fulfill(problema('Não deu para ler as fichas do mês.')))
      await pagina.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(pagina.getByTestId('calendario-grade').locator('..').getByRole('alert')).toHaveText('Não deu para ler as fichas do mês.')
    })

    test('a grade mostra fases, sabbats, transições do céu, rituais, fichas e entradas do diário', async ({ formato }) => {
      // Na página real os rituais, as fichas e as entradas dependem da conta; a tela de referência tem um de cada.
      test.skip(formato === 'web', DADOS_DA_TELA)
      const comRotulo = (texto) => pagina.locator(`[data-testid="calendario-quadrado"][aria-label*="${texto}"]`)
      await expect(comRotulo('Lua Nova')).toHaveCount(1)
      await expect(comRotulo('Lua Cheia')).toHaveCount(1)
      await expect(comRotulo('Litha')).toHaveCount(1)
      await expect(comRotulo('Sol entra em')).toHaveCount(1)
      await expect(comRotulo('Ritual de')).toHaveCount(1)
      expect(await comRotulo('Cristal: ').count() + (await comRotulo('Erva: ').count())).toBeGreaterThanOrEqual(1)
      expect(await comRotulo('Entrada do diário: ').count()).toBeGreaterThanOrEqual(1)
      // o rótulo começa pelo dia
      for (const q of await pagina.getByTestId('calendario-quadrado').all()) {
        expect(await q.getAttribute('aria-label')).toMatch(/^[A-ZÁ][a-zçá-]+, \d{1,2} de [a-zç]+/)
      }
    })

    test('as entradas do diário aparecem no dia: anel no celular, título no site', async ({ page, formato }) => {
      test.skip(formato === 'web', DADOS_DA_TELA)
      const celular = (page.viewportSize()?.width ?? 0) < 768
      const comEntrada = pagina.getByTestId('calendario-quadrado').filter({ has: page.getByTestId('marca-entrada') })
      expect(await comEntrada.count()).toBeGreaterThanOrEqual(1)
      for (const q of await comEntrada.all()) {
        const rotulo = await q.getAttribute('aria-label')
        expect(rotulo).toContain('Entrada do diário: ')
        if (celular) {
          await expect(q.getByTestId('marca-entrada')).toBeVisible()
          await expect(q.getByTestId('calendario-nomes')).toBeHidden()
        } else {
          await expect(q.getByTestId('marca-entrada')).toBeHidden()
          // cada título visível no quadrado também está no aria-label
          for (const titulo of await q.getByTestId('calendario-entrada').allTextContents()) {
            expect(rotulo).toContain(`Entrada do diário: ${titulo.trim()}`)
          }
          await expect(q.getByTestId('calendario-entrada').first()).toBeVisible()
        }
      }
      // a marca da entrada é diferente dos pontos cheios (anel vazado na cor do texto)
      const anel = comEntrada.first().getByTestId('marca-entrada')
      await expect(anel).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(anel).toHaveCSS('border-top-color', cores[tema].luar)
    })

    test('o painel do dia mostra o céu, as entradas do diário, as fichas e o formulário de colocar ficha', async ({ page, formato }) => {
      test.skip(formato === 'web', DADOS_DA_TELA)
      const painel = pagina.getByTestId('calendario-dia-painel')
      const escolhido = pagina.locator('[data-testid="calendario-quadrado"][aria-selected="true"]')
      const rotulo = await escolhido.getAttribute('aria-label')

      await expect(painel.getByTestId('calendario-dia-detalhe')).toContainText('iluminada')

      // entradas do dia: link para a entrada, hora e humor; e as mesmas no aria-label do quadrado escolhido
      await expect(painel.getByRole('heading', { name: 'Do diário' })).toBeVisible()
      const entradas = painel.getByTestId('calendario-dia-entradas').getByRole('listitem')
      expect(await entradas.count()).toBeGreaterThanOrEqual(1)
      for (const e of await entradas.all()) {
        const titulo = (await e.getByRole('link').textContent()).trim()
        expect(rotulo).toContain(`Entrada do diário: ${titulo}`)
        await expect(e).toContainText(/\d{2}h\d{2}/)
      }
      await expect(painel.getByRole('link', { name: 'Escrever sobre este dia' })).toBeVisible()

      // fichas do dia, com botão para tirar
      await expect(painel.getByRole('heading', { name: 'Do grimório' })).toBeVisible()
      const fichas = painel.getByTestId('calendario-dia-fichas').getByRole('listitem')
      expect(await fichas.count()).toBeGreaterThanOrEqual(1)
      for (const fi of await fichas.all()) {
        const nome = (await fi.getByRole('link').textContent()).trim()
        await expect(fi.getByRole('button', { name: `Tirar ${nome} deste dia` })).toBeVisible()
      }

      // formulário: busca e opções, sem as fichas que já estão no dia
      const form = painel.getByTestId('calendario-adicionar')
      await expect(form.getByRole('heading', { name: 'Colocar uma ficha neste dia' })).toBeVisible()
      await expect(form.getByLabel('Buscar no grimório')).toBeVisible()
      const opcoes = await form.getByTestId('calendario-opcao').locator('span:first-child').allTextContents()
      expect(opcoes.length).toBeGreaterThanOrEqual(1)
      for (const nome of await painel.getByTestId('calendario-dia-fichas').getByRole('link').allTextContents()) {
        expect(opcoes).not.toContain(nome.trim())
      }

      // no site: o dia (céu e diário) numa coluna, o grimório (lista e formulário) na outra
      if ((page.viewportSize()?.width ?? 0) >= 768) {
        const ceu = await painel.getByTestId('calendario-dia-detalhe').boundingBox()
        const diario = await painel.getByRole('heading', { name: 'Do diário' }).boundingBox()
        const grimorio = await painel.getByRole('heading', { name: 'Do grimório' }).boundingBox()
        expect(Math.abs(diario.x - ceu.x - 17)).toBeLessThanOrEqual(1) // borda de 1px + padding de 16px
        expect(grimorio.x).toBeGreaterThan(ceu.x + ceu.width)
      }

      expect(await coresForaDosTokens(painel, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(painel)).toEqual([])
      expect(await alvosPequenos(painel)).toEqual([])
    })
  })
}

// Comportamentos que não dependem do tema; cada teste usa uma conta só dele quando precisa de um grimório conhecido.
test.describe('Calendário, fichas do grimório', () => {
  test.beforeEach(({ formato }) => {
    test.skip(formato !== 'web', 'só existe na página real')
  })

  test('a busca filtra por nome e por tipo', async ({ page, baseURL }) => {
    const conta = novaConta(baseURL)
    await criarFicha(baseURL, { type: 'CRISTAL', name: 'Quartzo rosa', summary: 'Amor-próprio' }, conta)
    await criarFicha(baseURL, { type: 'ERVA', name: 'Arruda', summary: 'Proteção' }, conta)
    await criarFicha(baseURL, { type: 'ERVA', name: 'Alecrim', summary: 'Memória' }, conta)
    await abrirLogado(page, baseURL, '/calendario', conta)
    const form = page.getByTestId('pagina-calendario').getByTestId('calendario-adicionar')
    const opcoes = form.getByTestId('calendario-opcao')
    const nomes = async () => (await opcoes.locator('span:first-child').allTextContents()).sort()

    await expect(opcoes).toHaveCount(3)
    // pelo tipo, sem diferença de maiúsculas
    await form.getByTestId('calendario-busca').fill('ERVA')
    await expect(opcoes).toHaveCount(2)
    expect(await nomes()).toEqual(['Alecrim', 'Arruda'])
    await form.getByTestId('calendario-busca').fill('cristal')
    await expect(opcoes).toHaveCount(1)
    expect(await nomes()).toEqual(['Quartzo rosa'])
    // pelo nome
    await form.getByTestId('calendario-busca').fill('arr')
    await expect(opcoes).toHaveCount(1)
    expect(await nomes()).toEqual(['Arruda'])
    await form.getByTestId('calendario-busca').fill('lavanda')
    await expect(opcoes).toHaveCount(0)
    await expect(form).toContainText('Nenhuma ficha encontrada.')
  })

  test('com o grimório vazio, convida a criar a primeira ficha', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/calendario', novaConta(baseURL))
    const pagina = page.getByTestId('pagina-calendario')
    const convite = pagina.getByRole('link', { name: 'Criar a primeira ficha' })
    await expect(convite).toBeVisible()
    await expect(pagina).toContainText('Seu grimório ainda está vazio.')
    await expect(pagina.getByTestId('calendario-busca')).toHaveCount(0)
    expect(await alvosPequenos(pagina)).toEqual([])
    await convite.click()
    await expect(page).toHaveURL(/\/grimorio\/nova$/)
  })

  test('uma ficha apagada do grimório some do calendário', async ({ page, baseURL }) => {
    const nomeFicha = `Selenita apagada ${Date.now()}`
    await criarFicha(baseURL, { type: 'CRISTAL', name: nomeFicha, summary: 'Limpeza' })
    await abrirLogado(page, baseURL, '/calendario')
    const pagina = page.getByTestId('pagina-calendario')
    const iso = await pagina.locator('[data-testid="calendario-quadrado"][data-hoje]').getAttribute('data-dia')
    const quadrado = () => page.getByTestId('pagina-calendario').locator(`[data-testid="calendario-quadrado"][data-dia="${iso}"]`)

    // coloca a ficha em hoje (o dia já escolhido ao abrir)
    const form = pagina.getByTestId('calendario-adicionar')
    await form.getByTestId('calendario-busca').fill(nomeFicha)
    await form.getByTestId('calendario-opcao').filter({ hasText: nomeFicha }).click()
    await form.getByTestId('calendario-colocar').click()
    await expect(quadrado()).toHaveAttribute('aria-label', new RegExp(nomeFicha))

    // apaga a ficha pela tela dela (o link em "Do grimório")
    await pagina.getByTestId('calendario-dia-fichas').getByRole('link', { name: nomeFicha }).click()
    await page.getByRole('button', { name: 'Apagar ficha' }).click()
    await page.getByRole('button', { name: 'Sim, apagar' }).click()
    await expect(page).toHaveURL(/\/grimorio/)

    // de volta ao calendário: some do quadrado e do painel do dia
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Calendário' }).click()
    await expect(quadrado()).toBeVisible()
    await expect(quadrado()).not.toHaveAttribute('aria-label', new RegExp(nomeFicha))
    await expect(page.getByTestId('pagina-calendario').getByTestId('calendario-dia-painel')).not.toContainText(nomeFicha)
  })
})

// ——— Entradas do diário na página real (GET /entries?from=&to=). Cada teste cria os próprios dados. ———

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const quadradoDo = (page, dia) => page.getByTestId('pagina-calendario').locator(`[data-testid="calendario-quadrado"][data-dia="${iso(dia)}"]`)
const blocoDiario = (page) =>
  page.getByTestId('pagina-calendario').getByTestId('calendario-dia-painel').getByRole('heading', { name: 'Do diário' }).locator('..')

for (const tema of TEMAS) {
  test.describe(`Calendário, entradas do diário, tema ${tema}`, () => {
    test.beforeEach(({ formato }) => {
      test.skip(formato !== 'web', 'na tela de referência, as entradas são testadas com os dados fixos dela')
    })

    test('uma entrada aparece no dia certo da grade e no painel, com link para ela', async ({ page, baseURL }) => {
      const agora = new Date()
      // 23h50 da hora local: em UTC já é o dia seguinte, então um desvio de fuso mudaria o dia.
      const dia = new Date(agora.getFullYear(), agora.getMonth(), 1, 23, 50)
      const titulo = `Sonho com o mar ${tema} ${Date.now()}`
      const entrada = await criarEntrada(baseURL, { title: titulo, content: 'Ondas calmas.', mood: 'INTUITIVA', entryDate: dia.toISOString() })
      await abrirLogado(page, baseURL, '/calendario')
      await aplicarTema(page, tema)

      const quadrado = quadradoDo(page, dia)
      await expect(quadrado).toHaveAttribute('aria-label', new RegExp(`Entrada do diário: ${titulo}`))
      // o dia seguinte não recebe a entrada
      const seguinte = new Date(dia.getFullYear(), dia.getMonth(), 2)
      await expect(quadradoDo(page, seguinte)).not.toHaveAttribute('aria-label', new RegExp(titulo))
      if ((page.viewportSize()?.width ?? 0) < 768) {
        await expect(quadrado.getByTestId('marca-entrada')).toBeVisible()
        await expect(quadrado.getByTestId('marca-entrada')).toHaveCSS('border-top-color', cores[tema].luar)
      } else {
        await expect(quadrado.getByTestId('calendario-entrada').filter({ hasText: titulo })).toBeVisible()
      }

      await quadrado.click()
      const lista = page.getByTestId('pagina-calendario').getByTestId('calendario-dia-entradas')
      const link = lista.getByRole('link', { name: titulo })
      await expect(link).toHaveAttribute('href', `/diario/${entrada.id}`)
      await expect(lista.getByRole('listitem').filter({ hasText: titulo })).toContainText(/23h50 · Intuitiva/)

      const pagina = page.getByTestId('pagina-calendario')
      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)

      await link.click()
      await expect(page).toHaveURL(new RegExp(`/diario/${entrada.id}$`))
    })
  })
}

test.describe('Calendário, entradas do diário', () => {
  test.beforeEach(({ formato }) => {
    test.skip(formato !== 'web', 'só na página real')
  })

  test('busca o mês inteiro, com um dia de folga em cada ponta, e junta todas as páginas', async ({ page, baseURL }) => {
    const agora = new Date()
    const [a, m] = [agora.getFullYear(), agora.getMonth()]
    const pedidos = []
    // Respostas falsas em duas páginas; a segunda tem uma entrada que a primeira não tem.
    const falsa = (id, dia, title) => ({
      id, title, entryDate: new Date(a, m, dia, 10).toISOString(), content: '', mood: null, tags: [], grimoireRefs: [],
      moon: { phase: 'CHEIA', sign: 'LEAO', illumination: 1 }, createdAt: agora.toISOString(), updatedAt: agora.toISOString(),
    })
    await page.route('**/api/entries?*', (route) => {
      const url = new URL(route.request().url())
      pedidos.push(url)
      const pagina = Number(url.searchParams.get('page'))
      const items = pagina === 0 ? [falsa('e1', 3, 'Primeira página')] : [falsa('e2', 4, 'Segunda página')]
      return route.fulfill({ json: { items, page: pagina, size: 100, totalItems: 2, totalPages: 2 } })
    })
    await abrirLogado(page, baseURL, '/calendario')

    await expect(quadradoDo(page, new Date(a, m, 3))).toHaveAttribute('aria-label', /Entrada do diário: Primeira página/)
    await expect(quadradoDo(page, new Date(a, m, 4))).toHaveAttribute('aria-label', /Entrada do diário: Segunda página/)
    const doMes = pedidos.filter((u) => u.searchParams.get('from') === iso(new Date(a, m, 0)))
    expect(doMes.map((u) => u.searchParams.get('page')).sort()).toEqual(['0', '1'])
    for (const u of doMes) {
      expect(u.searchParams.get('to')).toBe(iso(new Date(a, m + 1, 1)))
      expect(u.searchParams.get('size')).toBe('100')
    }
  })

  test('trocar de mês busca as entradas do novo mês', async ({ page, baseURL }) => {
    const agora = new Date()
    const dia = new Date(agora.getFullYear(), agora.getMonth() - 1, 15, 12)
    const titulo = `Mês passado ${Date.now()}`
    await criarEntrada(baseURL, { title: titulo, content: '', entryDate: dia.toISOString() })
    await abrirLogado(page, baseURL, '/calendario')
    await expect(page.getByTestId('pagina-calendario').getByTestId('calendario-quadrado').first()).toBeVisible()

    const pedido = page.waitForRequest((r) => r.url().includes('/api/entries?') && new URL(r.url()).searchParams.get('from') === iso(new Date(dia.getFullYear(), dia.getMonth(), 0)))
    await page.getByTestId('pagina-calendario').getByRole('button', { name: 'Mês anterior' }).click()
    await pedido
    await expect(quadradoDo(page, dia)).toHaveAttribute('aria-label', new RegExp(`Entrada do diário: ${titulo}`))
  })

  test('sem entradas no dia, o painel mostra uma mensagem curta', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/calendario', novaConta(baseURL))
    const bloco = blocoDiario(page)
    await expect(bloco).toContainText('Nenhuma entrada neste dia.')
    await expect(page.getByTestId('pagina-calendario').getByTestId('calendario-dia-entradas')).toHaveCount(0)
  })

  test('mostra o carregando e depois o erro da API', async ({ page, baseURL }) => {
    let soltar
    const espera = new Promise((r) => { soltar = r })
    await page.route('**/api/entries?*', async (route) => {
      await espera
      await route.fulfill({
        status: 400,
        contentType: 'application/problem+json',
        body: JSON.stringify({ title: 'Bad Request', status: 400, detail: 'Não deu para ler o diário agora.' }),
      })
    })
    await abrirLogado(page, baseURL, '/calendario')
    const bloco = blocoDiario(page)
    await expect(bloco.getByRole('status')).toHaveText('Carregando…')
    soltar()
    await expect(bloco.getByRole('alert')).toHaveText('Não deu para ler o diário agora.')
    await expect(bloco.getByRole('status')).toHaveCount(0)
    // o erro também aparece embaixo da grade
    await expect(page.getByTestId('pagina-calendario').getByTestId('calendario-grade').locator('..').getByRole('alert')).toHaveText('Não deu para ler o diário agora.')
  })

  test('"Escrever sobre este dia" cria a entrada naquele dia', async ({ page, baseURL }) => {
    const agora = new Date()
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() === 1 ? 2 : 1)
    const titulo = `Escrito depois ${Date.now()}`
    await abrirLogado(page, baseURL, '/calendario', novaConta(baseURL))
    await quadradoDo(page, dia).click()
    await blocoDiario(page).getByRole('link', { name: 'Escrever sobre este dia' }).click()
    await expect(page).toHaveURL(new RegExp(`/nova-entrada\\?data=${iso(dia)}$`))
    // a data mostrada é a do dia escolhido, ao meio-dia
    await expect(page.getByText(new RegExp(`, ${dia.getDate()} [a-zç]{3} · 12:00$`))).toBeVisible()
    await page.getByPlaceholder('Dê um nome a este momento').fill(titulo)
    await page.getByRole('button', { name: 'Salvar' }).click()
    await expect(page).not.toHaveURL(/nova-entrada/)

    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Calendário' }).click()
    await expect(quadradoDo(page, dia)).toHaveAttribute('aria-label', new RegExp(`Entrada do diário: ${titulo}`))
  })
})
