// Critérios de aceite da aba Tarô.
// A lista (divisão em Arcanos Maiores e naipes, menu expansível dos naipes, design system) roda contra as telas
// de referência (docs/telas/tarot-{site,app}.html, projetos site e app) e contra a página real em /tarot
// (projetos web-site e web-app); as duas usam os mesmos data-testid.
// Filtro, busca, a página de cada carta (/tarot/:carta) e a ficha do grimório rodam só na página real.
import { test as base, expect } from '@playwright/test'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro } from '../lib/design.mjs'
import { abrirLogado, novaConta } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

const SECOES = ['maiores', 'paus', 'copas', 'espadas', 'ouros']
const NAIPES = ['Paus', 'Copas', 'Espadas', 'Ouros']

function urlDaTela(formato) {
  const arquivo = fileURLToPath(new URL(`../../docs/telas/tarot-${formato}.html`, import.meta.url))
  return pathToFileURL(arquivo).href
}

const cartas = (page) => page.getByTestId('tarot-cartas').getByRole('listitem')
const secoes = (page) => page.getByTestId('tarot-secao')
const secao = (page, grupo) => page.locator(`[data-testid="tarot-secao"][data-grupo="${grupo}"]`)
const grupos = (page) => secoes(page).evaluateAll((els) => els.map((e) => e.dataset.grupo))
const botaoNaipes = (page) => page.getByTestId('tarot-naipes-botao')
const menuNaipes = (page) => page.getByTestId('tarot-naipes')

/** Abre o menu dos naipes, se estiver fechado. */
async function abrirNaipes(page) {
  if ((await botaoNaipes(page).getAttribute('aria-expanded')) !== 'true') await botaoNaipes(page).click()
  await expect(menuNaipes(page)).toBeVisible()
}

/** Todas as imagens carregaram (naturalWidth > 0). */
const imagensCarregadas = (raiz) =>
  raiz.evaluate(async (root) => {
    const imgs = [...root.querySelectorAll('img')]
    await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => i.addEventListener('load', r, { once: true })))))
    return imgs.filter((i) => i.naturalWidth === 0).map((i) => i.src)
  })

for (const tema of TEMAS) {
  test.describe(`Tarô, tema ${tema}`, () => {
    let pagina

    test.beforeEach(async ({ page, formato, baseURL }) => {
      if (formato === 'web') await abrirLogado(page, baseURL, '/tarot')
      else await page.goto(urlDaTela(formato))
      await aplicarTema(page, tema)
      pagina = page.getByTestId('pagina-tarot')
      await expect(pagina).toBeVisible()
    })

    test('segue o design system, com o menu dos naipes aberto e fechado', async ({ page }) => {
      await abrirNaipes(page)
      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)

      await botaoNaipes(page).click()
      await expect(menuNaipes(page)).toBeHidden()
      expect(await alvosPequenos(pagina)).toEqual([])
    })

    test('divide as 78 cartas em Arcanos Maiores e nos quatro naipes', async ({ page }) => {
      await expect(cartas(page)).toHaveCount(78)
      expect(await grupos(page)).toEqual(SECOES)
      const contagens = await secoes(page).evaluateAll((els) => els.map((e) => e.querySelectorAll('li').length))
      expect(contagens).toEqual([22, 14, 14, 14, 14])

      await expect(pagina.getByRole('heading', { name: 'Arcanos Maiores', level: 2 })).toBeVisible()
      await expect(pagina.getByRole('heading', { name: 'Arcanos Menores', level: 2 })).toBeVisible()
      for (const n of NAIPES) await expect(pagina.getByRole('heading', { name: n, exact: true, level: 3 })).toBeVisible()

      await expect(secao(page, 'maiores').getByRole('listitem').first()).toHaveText('O Louco')
      await expect(secao(page, 'maiores').getByRole('listitem').last()).toHaveText('O Mundo')
      await expect(secao(page, 'copas').getByRole('listitem').first()).toHaveText('Ás de Copas')
      await expect(secao(page, 'copas').getByRole('listitem').last()).toHaveText('Rei de Copas')
    })

    test('o botão Naipes abre e fecha o menu com os quatro naipes', async ({ page }) => {
      const nav = page.getByTestId('tarot-grupos')
      await expect(nav.getByRole('link', { name: /^Todas/ })).toBeVisible()
      await expect(nav.getByRole('link', { name: /^Arcanos Maiores/ })).toBeVisible()
      await expect(botaoNaipes(page)).toHaveAttribute('aria-controls', 'tarot-naipes')

      await abrirNaipes(page)
      await expect(botaoNaipes(page)).toHaveAttribute('aria-expanded', 'true')
      const links = menuNaipes(page).getByRole('link')
      await expect(links).toHaveCount(4)
      for (const [i, n] of NAIPES.entries()) await expect(links.nth(i)).toContainText(n)
      await expect(menuNaipes(page)).toContainText('Fogo')

      await botaoNaipes(page).click()
      await expect(botaoNaipes(page)).toHaveAttribute('aria-expanded', 'false')
      await expect(menuNaipes(page)).toBeHidden()

      await botaoNaipes(page).click()
      await expect(botaoNaipes(page)).toHaveAttribute('aria-expanded', 'true')
      await expect(links.first()).toBeVisible()
    })
  })
}

test.describe('Tarô na página real', () => {
  test.beforeEach(({ formato }) => {
    test.skip(formato !== 'web', 'filtro, busca e cartas só existem na página real')
  })

  test('filtra por Arcanos Maiores e por naipe, e busca por nome ou palavra-chave', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/tarot')
    await expect(cartas(page)).toHaveCount(78)
    await expect(page.getByText('78 cartas', { exact: true })).toBeVisible()
    // o menu começa fechado quando nenhum naipe está escolhido
    await expect(botaoNaipes(page)).toHaveAttribute('aria-expanded', 'false')

    const nav = page.getByTestId('tarot-grupos')
    await nav.getByRole('link', { name: /^Arcanos Maiores/ }).click()
    await expect(page).toHaveURL(/grupo=maiores/)
    await expect(cartas(page)).toHaveCount(22)
    expect(await grupos(page)).toEqual(['maiores'])
    await expect(nav.getByRole('link', { name: /^Arcanos Maiores/ })).toHaveAttribute('aria-current', 'page')

    await abrirNaipes(page)
    await menuNaipes(page).getByRole('link', { name: /Copas/ }).click()
    await expect(page).toHaveURL(/grupo=copas/)
    await expect(cartas(page)).toHaveCount(14)
    expect(await grupos(page)).toEqual(['copas'])
    // com um naipe escolhido o menu fica aberto e marca o naipe
    await expect(botaoNaipes(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(menuNaipes(page).getByRole('link', { name: /Copas/ })).toHaveAttribute('aria-current', 'page')

    // a página aberta direto num naipe já vem com o menu aberto
    await page.reload()
    await expect(menuNaipes(page)).toBeVisible()

    // busca sem acento e por palavra-chave, dentro do grupo
    await page.getByRole('searchbox', { name: 'Buscar carta' }).fill('uniao')
    await expect(cartas(page)).toHaveCount(1)
    await expect(cartas(page).first()).toHaveText('Dois de Copas')

    await nav.getByRole('link', { name: /^Todas/ }).click()
    await page.getByRole('searchbox', { name: 'Buscar carta' }).fill('estrela')
    await expect(cartas(page)).toHaveCount(1)
    // seções sem nenhuma carta somem
    expect(await grupos(page)).toEqual(['maiores'])
    await expect(page.getByRole('heading', { name: 'Arcanos Menores' })).toHaveCount(0)
    await page.getByRole('searchbox', { name: 'Buscar carta' }).fill('xyzw')
    await expect(page.getByText('Nenhuma carta encontrada')).toBeVisible()
    await expect(secoes(page)).toHaveCount(0)
  })

  test('as imagens das cartas carregam', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/tarot')
    await expect(cartas(page)).toHaveCount(78)
    // loading="lazy": rola até o fim para todas entrarem na tela
    for (const item of await cartas(page).all()) await item.scrollIntoViewIfNeeded()
    expect(await imagensCarregadas(page.getByTestId('tarot-cartas'))).toEqual([])
  })

  for (const tema of TEMAS) {
    test(`a página da carta segue o design system no tema ${tema}`, async ({ page, baseURL }) => {
      await abrirLogado(page, baseURL, '/tarot/a-estrela')
      await aplicarTema(page, tema)
      const carta = page.getByTestId('pagina-carta')
      await expect(carta.getByRole('link', { name: /ficha/ })).toBeVisible()
      expect(await coresForaDosTokens(carta, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(carta)).toEqual([])
      expect(await alvosPequenos(carta)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    })
  }

  test('a página da carta tem imagem, palavras-chave, os três textos e as cartas vizinhas', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/tarot')
    await cartas(page).filter({ hasText: 'A Estrela' }).click()
    await expect(page).toHaveURL(/\/tarot\/a-estrela$/)

    const carta = page.getByTestId('pagina-carta')
    await expect(carta.getByRole('heading', { level: 1 })).toHaveText('A Estrela')
    await expect(carta.getByText('Arcano Maior · XVII')).toBeVisible()
    await expect(carta.getByRole('list', { name: 'Palavras-chave' }).getByRole('listitem')).toContainText(['esperança'])
    for (const h of ['Na imagem', 'Significado', 'Invertida']) await expect(carta.getByRole('heading', { name: h, level: 2 })).toBeVisible()
    await expect(carta.getByTestId('carta-imagem')).toHaveAttribute('alt', /A Estrela/)
    expect(await imagensCarregadas(carta)).toEqual([])
    await expect(carta.getByText(/domínio público/)).toBeVisible()

    const vizinhas = carta.getByRole('navigation', { name: 'Outras cartas' })
    await vizinhas.getByRole('link', { name: /Próxima carta/ }).click()
    await expect(carta.getByRole('heading', { level: 1 })).toHaveText('A Lua')
    await vizinhas.getByRole('link', { name: /Carta anterior/ }).click()
    await expect(carta.getByRole('heading', { level: 1 })).toHaveText('A Estrela')

    // menor: rótulo com o naipe, e o link de volta leva ao naipe
    await page.goto('/tarot/rainha-de-espadas')
    await expect(carta.getByText('Arcano Menor · Espadas')).toBeVisible()
    await carta.getByRole('link', { name: 'Espadas', exact: true }).click()
    await expect(page).toHaveURL(/grupo=espadas/)
    await expect(cartas(page)).toHaveCount(14)
  })

  test('endereço de carta que não existe mostra aviso', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/tarot/carta-que-nao-existe')
    await expect(page.getByRole('heading', { name: 'Carta não encontrada' })).toBeVisible()
    await page.getByRole('link', { name: 'Ver todas as cartas' }).click()
    await expect(cartas(page)).toHaveCount(78)
  })

  test('cria a ficha do grimório a partir da carta e depois abre a mesma ficha', async ({ page, baseURL }) => {
    const conta = novaConta(baseURL)
    await abrirLogado(page, baseURL, '/tarot/o-mago', conta)
    const carta = page.getByTestId('pagina-carta')
    await carta.getByRole('link', { name: 'Criar ficha da carta' }).click()

    // o formulário já vem preenchido como Tarô
    await expect(page).toHaveURL(/\/grimorio\/nova\?tipo=taro&carta=o-mago/)
    await expect(page.getByRole('button', { name: 'Tarô', exact: true, pressed: true })).toBeVisible()
    await expect(page.getByLabel('Nome')).toHaveValue('O Mago')
    await expect(page.getByLabel('Resumo')).toHaveValue(/habilidade, vontade/)
    await expect(page.getByLabel('Valor de Arcano')).toHaveValue('Maior (I)')
    await page.getByRole('button', { name: 'Salvar' }).click()

    // a ficha sem foto mostra a imagem da carta e leva de volta ao tarô
    await expect(page.getByRole('heading', { level: 1, name: 'O Mago' })).toBeVisible()
    await expect(page.getByRole('img', { name: /O Mago, no tarô Rider-Waite-Smith/ })).toBeVisible()
    await page.getByRole('link', { name: 'Ver a carta no tarô' }).click()
    await expect(page).toHaveURL(/\/tarot\/o-mago$/)
    await expect(carta.getByRole('link', { name: 'Abrir minha ficha' })).toBeVisible()
  })

  test('cancelar a ficha nova volta para a carta', async ({ page, baseURL }) => {
    await abrirLogado(page, baseURL, '/grimorio/nova?tipo=taro&carta=a-lua')
    await expect(page.getByLabel('Nome')).toHaveValue('A Lua')
    await page.getByRole('link', { name: 'Cancelar' }).click()
    await expect(page).toHaveURL(/\/tarot\/a-lua$/)
  })
})
