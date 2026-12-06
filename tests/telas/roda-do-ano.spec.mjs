// Critérios de aceite da H1 (tela de referência da Roda do Ano).
// Rodam contra as telas de referência (docs/telas/roda-do-ano-{site,app}.html, projetos site e app)
// e contra a página real em /sabbats (projetos web-site e web-app). As duas usam os mesmos data-testid.
import { test as base, expect } from '@playwright/test'
import { pathToFileURL, fileURLToPath } from 'node:url'
import {
  TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro,
} from '../lib/design.mjs'
import { abrirLogado } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

const SABBATS = ['Yule', 'Imbolc', 'Ostara', 'Beltane', 'Litha', 'Lughnasadh', 'Mabon', 'Samhain']
const DIA_MS = 86_400_000

function urlDaTela(formato) {
  const arquivo = fileURLToPath(new URL(`../../docs/telas/roda-do-ano-${formato}.html`, import.meta.url))
  return pathToFileURL(arquivo).href
}

/** Data de "hoje" da tela: data-hoje na raiz da página (fixa nas telas de referência) ou a data atual. */
async function hojeDaTela(pagina) {
  const iso = (await pagina.getAttribute('data-hoje')) ?? new Date().toISOString().slice(0, 10)
  return Date.parse(`${iso}T00:00:00Z`)
}

for (const tema of TEMAS) {
  test.describe(`Roda do Ano, tema ${tema}`, () => {
    let pagina

    test.beforeEach(async ({ page, formato, baseURL }) => {
      if (formato === 'web') await abrirLogado(page, baseURL, '/sabbats')
      else await page.goto(urlDaTela(formato))
      await aplicarTema(page, tema)
      pagina = page.getByTestId('pagina-roda-do-ano')
      await expect(pagina).toBeVisible()
    })

    test('mostra uma roda com os 8 sabbats', async () => {
      const roda = pagina.getByTestId('roda')
      await expect(roda).toBeVisible()
      const marcas = roda.getByTestId('roda-sabbat')
      await expect(marcas).toHaveCount(8)
      const nomes = await marcas.evaluateAll((els) => els.map((e) => e.dataset.nome))
      expect(nomes.sort()).toEqual([...SABBATS].sort())
    })

    test('marca o dia de hoje na roda', async () => {
      await expect(pagina.getByTestId('roda').getByTestId('roda-hoje')).toHaveCount(1)
      await expect(pagina.getByTestId('roda-hoje')).toBeVisible()
    })

    test('lista os 8 sabbats do ano com as datas em ordem', async () => {
      const ano = (await pagina.getByTestId('ano-atual').textContent()).trim()
      const itens = pagina.getByTestId('lista-sabbats').getByRole('listitem')
      await expect(itens).toHaveCount(8)

      const linhas = await itens.evaluateAll((lis) =>
        lis.map((li) => ({ texto: li.textContent, data: li.querySelector('time')?.getAttribute('datetime') })))
      for (const { texto, data } of linhas) {
        expect(data, `data do item "${texto.trim()}"`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(data.startsWith(ano), `${data} é de ${ano}`).toBe(true)
      }
      const datas = linhas.map((l) => l.data)
      expect(datas).toEqual([...datas].sort())
      for (const nome of SABBATS) expect(linhas.some((l) => l.texto.includes(nome)), nome).toBe(true)
    })

    test('destaca o próximo sabbat com a contagem de dias', async () => {
      const hoje = await hojeDaTela(pagina)
      // Na página real a lista chega da API depois que a página aparece: sem esperar, ela viria vazia
      // e o teste seria pulado com o motivo errado.
      const itens = pagina.getByTestId('lista-sabbats').locator(':scope > li')
      await expect(itens).toHaveCount(8)
      const lista = await itens.evaluateAll((lis) =>
        lis.map((li) => ({ texto: li.textContent, data: li.querySelector('time').getAttribute('datetime') })))
      const proximo = lista.find((s) => Date.parse(`${s.data}T00:00:00Z`) >= hoje)
      test.skip(!proximo, 'o próximo sabbat é do ano seguinte, fora da lista')

      const nome = SABBATS.find((n) => proximo.texto.includes(n))
      const destaque = pagina.getByTestId('proximo-sabbat')
      await expect(destaque).toBeVisible()
      await expect(destaque.getByTestId('proximo-sabbat-nome')).toHaveText(nome)

      const dias = Math.round((Date.parse(`${proximo.data}T00:00:00Z`) - hoje) / DIA_MS)
      // mesmo texto da tela Hoje (countdown em frontend/src/lib/format.ts)
      const esperado = dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : `Faltam ${dias} dias`
      await expect(destaque.getByTestId('contagem')).toHaveText(esperado)

      // a roda destaca o mesmo sabbat
      await expect(pagina.locator('[data-testid="roda-sabbat"][data-proximo]')).toHaveAttribute('data-nome', nome)
    })

    test('com o cursor sobre a roda, mostra a data daquele ponto', async ({ page, formato }) => {
      test.skip(formato !== 'web', 'as telas de referência são estáticas')
      const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto',
        'setembro', 'outubro', 'novembro', 'dezembro']
      const cursor = pagina.getByTestId('roda-data-cursor')
      await expect(cursor).toHaveCount(0)

      for (const nome of ['Yule', 'Litha']) {
        const iso = await pagina.getByTestId('lista-sabbats').getByRole('listitem')
          .filter({ hasText: nome }).locator('time').getAttribute('datetime')
        const [, m, d] = iso.split('-').map(Number)
        // passa o cursor sobre o ponto do sabbat na roda
        const ponto = await pagina.locator(`[data-testid="roda-sabbat"][data-nome="${nome}"] circle`).last().boundingBox()
        await page.mouse.move(ponto.x + ponto.width / 2, ponto.y + ponto.height / 2)
        await expect(cursor).toHaveText(`${d} de ${MESES[m - 1]}`)
      }

      // sem o cursor em cima, a data some e o ano volta
      await page.mouse.move(1, 1)
      await expect(cursor).toHaveCount(0)
      await expect(pagina.getByTestId('roda')).toContainText(/\d{4}/)
    })

    test('tem seletor de ano', async () => {
      const ano = pagina.getByRole('group', { name: 'Ano' })
      await expect(ano.getByRole('button', { name: 'Ano anterior' })).toBeVisible()
      await expect(ano.getByRole('button', { name: 'Próximo ano' })).toBeVisible()
      await expect(ano.getByTestId('ano-atual')).toHaveText(/^\d{4}$/)
    })

    test('tem seletor de hemisfério, com o sul escolhido por padrão', async () => {
      const hemisferio = pagina.getByRole('radiogroup', { name: 'Hemisfério' })
      await expect(hemisferio.getByRole('radio')).toHaveCount(2)
      await expect(hemisferio.getByRole('radio', { name: 'Sul' })).toHaveAttribute('aria-checked', 'true')
      await expect(hemisferio.getByRole('radio', { name: 'Norte' })).toHaveAttribute('aria-checked', 'false')
    })

    test(`usa só as cores dos tokens do tema ${tema}`, async () => {
      // o fundo que aparece atrás da página (no app real ele vem do layout em volta)
      const fundo = await pagina.evaluate((el) => {
        for (let e = el; e; e = e.parentElement) {
          const c = getComputedStyle(e).backgroundColor
          if (c !== 'rgba(0, 0, 0, 0)') return c
        }
      })
      expect(fundo).toBe(cores[tema].noite)
      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
    })

    test('todo texto tem contraste suficiente', async () => {
      expect(await textosSemContraste(pagina)).toEqual([])
    })

    test('tem um único botão ouro na tela', async ({ page }) => {
      // a tela toda, não só a página: no app real o botão fica no cabeçalho ou no botão flutuante
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    })

    test('todos os alvos de toque têm pelo menos 44×44px', async () => {
      expect(await alvosPequenos(pagina)).toEqual([])
    })

    test('a setinha de cada sabbat abre o significado e as correspondências', async ({ formato }) => {
      test.skip(formato !== 'web', 'as telas de referência ainda não têm o conteúdo dos sabbats')
      // só as linhas da lista; o conteúdo aberto tem listas próprias
      const itens = pagina.getByTestId('lista-sabbats').locator(':scope > li')
      const linha = itens.filter({ hasText: 'Samhain' })
      const botao = linha.getByTestId('sabbat-abrir')
      await expect(botao).toHaveAttribute('aria-expanded', 'false')
      await expect(pagina.getByTestId('sabbat-conteudo')).toHaveCount(0)

      await botao.click()
      await expect(botao).toHaveAttribute('aria-expanded', 'true')
      const conteudo = linha.getByTestId('sabbat-conteudo')
      await expect(conteudo).toBeVisible()
      const significado = conteudo.getByTestId('sabbat-significado')
      await expect(significado).toBeVisible() // espera o texto chegar da API
      const paragrafos = await significado.locator('p').count()
      expect(paragrafos).toBeGreaterThanOrEqual(2)
      expect(paragrafos).toBeLessThanOrEqual(4)
      for (const parte of ['colors', 'herbs', 'crystals', 'symbols', 'practices']) {
        await expect(conteudo.getByTestId(`sabbat-${parte}`)).not.toBeEmpty()
      }

      // aberto, continua dentro das regras de design
      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])

      // abrir outro fecha o primeiro
      await itens.filter({ hasText: 'Yule' }).getByTestId('sabbat-abrir').click()
      await expect(botao).toHaveAttribute('aria-expanded', 'false')
      await expect(pagina.getByTestId('sabbat-conteudo')).toHaveCount(1)
    })

    test('mostra o céu do mês: grade com as datas e as transições sempre visíveis', async ({ page, formato }) => {
      test.skip(formato !== 'web', 'as telas de referência ainda não têm o céu do mês')
      // no site fica na barra lateral (fora da página); no celular, no fim da página
      const ceu = page.getByTestId('ceu-do-mes')
      await expect(ceu).toHaveCount(1)
      await expect(ceu).toBeVisible()

      // a grade tem um botão por dia do mês atual, com hoje marcado
      const agora = new Date()
      const diasNoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate()
      await expect(ceu.getByTestId('calendario-dia')).toHaveCount(diasNoMes)
      await expect(ceu.locator('[data-testid="calendario-dia"][data-hoje]')).toHaveCount(1)

      // as transições ficam listadas sem precisar abrir nada: todo mês tem pelo menos 3 fases principais da Lua
      const fases = ceu.locator('[data-testid="ceu-evento"][data-tipo="fase"]')
      await expect(fases.first()).toBeVisible()
      expect(await fases.count()).toBeGreaterThanOrEqual(3)

      // escolher um dia mostra a Lua daquele dia
      await ceu.getByTestId('calendario-dia').first().click()
      const detalhe = ceu.getByTestId('calendario-dia-detalhe')
      await expect(detalhe).toContainText('iluminada')
      await expect(ceu.getByTestId('calendario-dia').first()).toHaveAttribute('aria-selected', 'true')

      // a legenda começa fechada e abre com a setinha
      const legenda = ceu.getByTestId('ceu-legenda').getByRole('button', { name: 'Legenda' })
      await expect(legenda).toHaveAttribute('aria-expanded', 'false')
      await expect(ceu.getByTestId('ceu-legenda')).not.toContainText('Seu ritual')
      await legenda.click()
      await expect(legenda).toHaveAttribute('aria-expanded', 'true')
      await expect(ceu.getByTestId('ceu-legenda')).toContainText('Seu ritual')

      expect(await coresForaDosTokens(ceu, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(ceu)).toEqual([])
      expect(await alvosPequenos(ceu)).toEqual([])

      // o mês seguinte troca a grade
      const mesAntes = await ceu.getByTestId('ceu-mes').textContent()
      await ceu.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(ceu.getByTestId('ceu-mes')).not.toHaveText(mesAntes)
    })

    test('dá para escrever, editar e apagar a sua nota sobre um sabbat', async ({ formato }) => {
      test.skip(formato !== 'web', 'as telas de referência ainda não têm as notas')
      const linha = pagina.getByTestId('lista-sabbats').locator(':scope > li').filter({ hasText: 'Ostara' })
      await linha.getByTestId('sabbat-abrir').click()
      const nota = linha.getByTestId('sabbat-nota')
      await expect(nota.getByTestId('sabbat-nota-editar')).toHaveText('Adicionar nota')

      await nota.getByTestId('sabbat-nota-editar').click()
      await nota.getByTestId('sabbat-nota-campo').fill('Plantei manjericão.\nSenti equilíbrio.')
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      await nota.getByTestId('sabbat-nota-salvar').click()
      await expect(nota.getByTestId('sabbat-nota-texto')).toHaveText('Plantei manjericão.\nSenti equilíbrio.')
      await expect(nota.getByTestId('sabbat-nota-editar')).toHaveText('Editar nota')

      await nota.getByTestId('sabbat-nota-editar').click()
      await expect(nota.getByTestId('sabbat-nota-campo')).toHaveValue('Plantei manjericão.\nSenti equilíbrio.')
      await nota.getByTestId('sabbat-nota-campo').fill('Outra percepção.')
      await nota.getByTestId('sabbat-nota-salvar').click()
      await expect(nota.getByTestId('sabbat-nota-texto')).toHaveText('Outra percepção.')

      await nota.getByRole('button', { name: 'Apagar nota' }).click()
      await nota.getByRole('button', { name: 'Sim, apagar' }).click()
      await expect(nota.getByTestId('sabbat-nota-texto')).toHaveCount(0)
      await expect(nota.getByTestId('sabbat-nota-editar')).toHaveText('Adicionar nota')
    })

    test('tem atalhos para o diário, o grimório e a nota do próximo sabbat', async ({ formato, page }) => {
      test.skip(formato !== 'web', 'as telas de referência ainda não têm os atalhos')
      const atalhos = pagina.getByTestId('atalhos')
      await expect(atalhos.getByTestId('atalho-entrada')).toHaveAttribute('href', '/nova-entrada')
      await expect(atalhos.getByTestId('atalho-ficha')).toHaveAttribute('href', '/grimorio/nova')
      await expect(atalhos.getByTestId('atalho-ritual')).toHaveAttribute('href', '/grimorio/nova?tipo=rituais')

      // "Anotar sobre…" abre, na lista, o próximo sabbat com o campo de nota.
      const proximo = (await pagina.getByTestId('proximo-sabbat-nome').textContent()).trim()
      await atalhos.getByTestId('atalho-nota-sabbat').click()
      const linha = pagina.getByTestId('lista-sabbats').locator(`:scope > li[data-sabbat="${proximo}"]`)
      await expect(linha.getByTestId('sabbat-nota')).toBeVisible()

      await atalhos.getByTestId('atalho-entrada').click()
      await expect(page).toHaveURL(/\/nova-entrada$/)
    })
  })
}
