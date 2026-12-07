// Regras do design system que valem para qualquer tela: tokens de cor por tema,
// contraste, alvos de toque e ação principal. Lê docs/design-system/tokens.json,
// que é a fonte dos tokens, para não duplicar valores aqui.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const tokensJson = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../docs/design-system/tokens.json', import.meta.url)), 'utf8'),
)

export const TEMAS = ['noite', 'dia']

/** { noite: { ouro: 'rgb(217, 178, 106)', … }, dia: { … } } no formato do getComputedStyle. */
export const cores = Object.fromEntries(
  TEMAS.map((tema) => [
    tema,
    Object.fromEntries(
      tokensJson.color.tokens.map((t) => [t.name, hexParaRgb(tema === 'noite' ? t.value : t.dia)]),
    ),
  ]),
)

function hexParaRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
}

/** Aplica o tema como o front faz (data-tema no <html>). */
export async function aplicarTema(page, tema) {
  await page.evaluate((t) => {
    if (t === 'dia') document.documentElement.dataset.tema = 'dia'
    else delete document.documentElement.dataset.tema
  }, tema)
}

/**
 * Cores calculadas que não são tokens do tema, e cores escritas à mão no HTML.
 * Olha color, background, bordas (só as que existem) e fill/stroke de SVG.
 */
export async function coresForaDosTokens(raiz, permitidas) {
  return raiz.evaluate((root, permitidas) => {
    const ok = new Set([...permitidas, 'rgba(0, 0, 0, 0)', 'transparent', 'none'])
    const problemas = []
    const corCrua = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i
    const nome = (el) =>
      el.tagName.toLowerCase() + (el.dataset.testid ? `[${el.dataset.testid}]` : '') +
      ` "${(el.textContent || '').trim().slice(0, 30)}"`
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const attr of ['style', 'fill', 'stroke', 'color', 'bgcolor']) {
        const v = el.getAttribute(attr)
        if (v && corCrua.test(v)) problemas.push(`${nome(el)}: cor escrita à mão em ${attr}="${v}"`)
      }
      const cs = getComputedStyle(el)
      const props = ['color', 'background-color']
      for (const lado of ['top', 'right', 'bottom', 'left']) {
        if (parseFloat(cs.getPropertyValue(`border-${lado}-width`)) > 0 && cs.getPropertyValue(`border-${lado}-style`) !== 'none')
          props.push(`border-${lado}-color`)
      }
      // <svg> e <g> só agrupam; quem pinta são as formas e os textos.
      // Formas dentro de <clipPath>/<mask>/<defs> só recortam e nunca são pintadas (ex.: a lua do MoonPhase).
      if ((el instanceof SVGGeometryElement || el instanceof SVGTextContentElement) && !el.closest('clipPath, mask, defs'))
        props.push('fill', 'stroke')
      for (const p of props) {
        const v = cs.getPropertyValue(p)
        if (!ok.has(v)) problemas.push(`${nome(el)}: ${p} = ${v}`)
      }
    }
    return [...new Set(problemas)]
  }, permitidas)
}

/**
 * Textos com contraste abaixo do mínimo (WCAG AA): 4,5:1, ou 3:1 para texto grande
 * (a partir de 24px, ou 18,66px em negrito).
 */
export async function textosSemContraste(raiz) {
  return raiz.evaluate((root) => {
    const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number)
    const lum = ([r, g, b]) => {
      const c = [r, g, b].map((v) => {
        v /= 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    }
    const razao = (a, b) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x)
      return (l1 + 0.05) / (l2 + 0.05)
    }
    const fundo = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = rgb(getComputedStyle(e).backgroundColor)
        if (c.length === 3 || (c.length === 4 && c[3] > 0)) return c.slice(0, 3)
      }
      return [255, 255, 255]
    }
    const problemas = []
    for (const el of root.querySelectorAll('*')) {
      if (['SCRIPT', 'STYLE', 'TITLE'].includes(el.tagName)) continue
      const temTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
      if (!temTexto) continue
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue
      const tamanho = parseFloat(cs.fontSize)
      const negrito = parseInt(cs.fontWeight, 10) >= 700
      const grande = tamanho >= 24 || (negrito && tamanho >= 18.66)
      const minimo = grande ? 3 : 4.5
      const cor = rgb(el instanceof SVGElement ? cs.fill : cs.color).slice(0, 3)
      const valor = razao(cor, fundo(el))
      if (valor < minimo)
        problemas.push(`"${el.textContent.trim().slice(0, 30)}": ${valor.toFixed(2)}:1 (mínimo ${minimo}:1)`)
    }
    return problemas
  })
}

/** Controles visíveis com menos de 44×44px. */
export async function alvosPequenos(raiz) {
  return raiz.evaluate((root) => {
    const seletor = 'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=radio], [role=link], [role=checkbox]'
    return [...root.querySelectorAll(seletor)]
      // checkVisibility também descarta o que está dentro de um pai escondido (ex.: um menu fechado com hidden).
      .filter((el) => el.checkVisibility({ visibilityProperty: true }))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el, r }) =>
        `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30)}": ${Math.round(r.width)}×${Math.round(r.height)}px`)
  })
}

/** Textos dos controles visíveis cujo fundo é ouro (a ação principal). */
export async function acoesOuro(raiz, ouro) {
  return raiz.evaluate((root, ouro) => {
    const seletor = 'a[href], button, [role=button], [role=tab], [role=radio], [role=link]'
    return [...root.querySelectorAll(seletor)]
      .filter((el) => el.checkVisibility() && getComputedStyle(el).backgroundColor === ouro)
      .map((el) => (el.getAttribute('aria-label') || el.textContent).trim())
  }, ouro)
}
