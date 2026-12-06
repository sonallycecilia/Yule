// Barra lateral "Céu do mês" do site: aparece em todas as telas, recolhe e lembra a escolha.
// Só na página real (projetos web-site e web-app).
import { test as base, expect } from '@playwright/test'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos } from '../lib/design.mjs'
import { abrirLogado } from '../lib/sessao.mjs'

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

    test('a barra lateral também aparece na aba Calendário', async ({ page, baseURL }) => {
      test.skip((page.viewportSize()?.width ?? 0) < 768, 'no celular não há barra lateral')
      await abrirLogado(page, baseURL, '/calendario')
      await expect(page.getByTestId('pagina-calendario')).toBeVisible()
      await expect(page.getByTestId('ceu-lateral')).toHaveCount(1)
    })
  })
}
