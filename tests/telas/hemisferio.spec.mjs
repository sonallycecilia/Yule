// Critérios de aceite da preferência de hemisfério (Roda do Ano, /sabbats).
// Só na página real (projetos web-site e web-app): as telas de referência são estáticas e não guardam nada.
// A escolha fica no localStorage, chave yule.hemisferio (src/lib/hemisphere.ts).
import { test as base, expect } from '@playwright/test'
import { abrirLogado } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

const KEY = 'yule.hemisferio'

const seletor = (page) => page.getByRole('radiogroup', { name: 'Hemisfério' })
const opcao = (page, nome) => seletor(page).getByRole('radio', { name: nome })

/** Data (AAAA-MM-DD) do Yule na lista do ano. No sul cai em junho, no norte em dezembro. */
const dataDoYule = (page) =>
  page.getByTestId('lista-sabbats').getByRole('listitem').filter({ hasText: 'Yule' }).locator('time').getAttribute('datetime')

test.describe('Preferência de hemisfério', () => {
  test.beforeEach(async ({ page, formato, baseURL }) => {
    test.skip(formato !== 'web', 'só a página real guarda a escolha')
    await abrirLogado(page, baseURL, '/sabbats')
    await expect(page.getByTestId('pagina-roda-do-ano')).toBeVisible()
  })

  test('começa no sul, com o Yule em junho', async ({ page }) => {
    await expect(opcao(page, 'Sul')).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull()
    await expect.poll(() => dataDoYule(page)).toMatch(/-06-/)
  })

  test('a escolha continua depois de recarregar a página', async ({ page }) => {
    await opcao(page, 'Norte').click()
    await expect(opcao(page, 'Norte')).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('NORTE')
    await expect.poll(() => dataDoYule(page)).toMatch(/-12-/)

    await page.reload()
    await expect(page.getByTestId('pagina-roda-do-ano')).toBeVisible()
    await expect(opcao(page, 'Norte')).toHaveAttribute('aria-checked', 'true')
    await expect(opcao(page, 'Sul')).toHaveAttribute('aria-checked', 'false')
    await expect.poll(() => dataDoYule(page)).toMatch(/-12-/)
  })

  test('a escolha é sincronizada entre abas', async ({ page, context }) => {
    const outra = await context.newPage()
    await outra.goto('/sabbats')
    await expect(outra.getByTestId('pagina-roda-do-ano')).toBeVisible()
    await expect(opcao(outra, 'Sul')).toHaveAttribute('aria-checked', 'true')

    await opcao(page, 'Norte').click()
    await expect(opcao(outra, 'Norte')).toHaveAttribute('aria-checked', 'true')
    await expect.poll(() => dataDoYule(outra)).toMatch(/-12-/)

    await opcao(outra, 'Sul').click()
    await expect(opcao(page, 'Sul')).toHaveAttribute('aria-checked', 'true')
    await expect.poll(() => dataDoYule(page)).toMatch(/-06-/)
  })
})
