// Aba Calendário: o céu do mês em grade grande, com fichas do grimório dentro de cada dia.
// Só na página real (projetos web-site e web-app).
import { test as base, expect } from '@playwright/test'
import { TEMAS, cores, aplicarTema, coresForaDosTokens, textosSemContraste, alvosPequenos, acoesOuro } from '../lib/design.mjs'
import { abrirLogado, criarFicha } from '../lib/sessao.mjs'

const test = base.extend({ formato: ['site', { option: true }] })

for (const tema of TEMAS) {
  test.describe(`Calendário, tema ${tema}`, () => {
    let pagina
    let nomeFicha

    test.beforeEach(async ({ page, formato, baseURL }) => {
      test.skip(formato !== 'web', 'só existe na página real')
      // a ficha existe antes de a página abrir (a lista do grimório fica em cache por 30 s)
      nomeFicha = `Quartzo rosa ${tema} ${Date.now()}`
      await criarFicha(baseURL, { type: 'CRISTAL', name: nomeFicha, summary: 'Amor-próprio' })
      await abrirLogado(page, baseURL, '/calendario')
      await aplicarTema(page, tema)
      pagina = page.getByTestId('pagina-calendario')
      await expect(pagina).toBeVisible()
    })

    test('está no menu e mostra a grade do mês com hoje marcado e escolhido', async ({ page }) => {
      await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Calendário' })).toBeVisible()
      const agora = new Date()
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
      // todo mês tem pelo menos 3 fases principais da Lua, marcadas nos quadrados
      expect(await pagina.locator('[data-testid="calendario-quadrado"][aria-label*="Lua Nova"], [data-testid="calendario-quadrado"][aria-label*="Lua Cheia"], [data-testid="calendario-quadrado"][aria-label*="Quarto"]').count()).toBeGreaterThanOrEqual(3)

      expect(await coresForaDosTokens(pagina, Object.values(cores[tema]))).toEqual([])
      expect(await textosSemContraste(pagina)).toEqual([])
      expect(await alvosPequenos(pagina)).toEqual([])
      expect(await acoesOuro(page.locator('body'), cores[tema].ouro)).toHaveLength(1)
    })

    test('troca de mês e volta para hoje', async () => {
      const nome = pagina.getByTestId('calendario-mes-nome')
      const antes = await nome.textContent()
      await pagina.getByRole('button', { name: 'Próximo mês' }).click()
      await expect(nome).not.toHaveText(antes)
      await expect(pagina.locator('[data-testid="calendario-quadrado"][data-hoje]')).toHaveCount(0)
      await pagina.getByRole('button', { name: 'Hoje', exact: true }).click()
      await expect(nome).toHaveText(antes)
    })

    test('coloca uma ficha do grimório num dia e tira de novo', async () => {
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
      await expect(pagina.locator(`[data-testid="calendario-quadrado"][data-dia="${iso}"]`)).toHaveAttribute('aria-label', new RegExp(nomeFicha))
      expect(await textosSemContraste(pagina)).toEqual([])

      // a mesma ficha não aparece de novo na busca deste dia
      await form.getByTestId('calendario-busca').fill(nomeFicha.slice(0, 20))
      await expect(form.getByTestId('calendario-opcao').filter({ hasText: nomeFicha })).toHaveCount(0)

      await fichas.getByRole('button', { name: `Tirar ${nomeFicha} deste dia` }).click()
      await expect(pagina.getByTestId('calendario-dia-fichas')).toHaveCount(0)
      await expect(pagina.locator(`[data-testid="calendario-quadrado"][data-dia="${iso}"]`)).not.toHaveAttribute('aria-label', new RegExp(nomeFicha))
    })
  })
}
