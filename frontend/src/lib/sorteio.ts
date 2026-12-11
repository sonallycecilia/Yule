// O sorteio das tiragens: embaralhar o monte e tirar as cartas de cima.
// Funções puras e sem dependências: o acaso entra por um `Sorteador`, então dá para testar com um sorteador fixo.

/** Devolve um inteiro em [0, n). */
export type Sorteador = (n: number) => number

const LIMITE = 2 ** 32

/**
 * Sorteador do navegador (`crypto.getRandomValues`), imprevisível e sem viés: os valores que cairiam
 * no "resto" da divisão são descartados e sorteados de novo, para que todo número tenha a mesma chance.
 */
export const sorteadorCripto: Sorteador = (n) => {
  if (!Number.isInteger(n) || n < 1 || n > LIMITE) throw new RangeError(`n fora do intervalo: ${n}`)
  const teto = LIMITE - (LIMITE % n)
  const buf = new Uint32Array(1)
  for (;;) {
    crypto.getRandomValues(buf)
    if (buf[0] < teto) return buf[0] % n
  }
}

export interface CartaDoMonte {
  code: string
  invertida: boolean
}

/** O monte na ordem do baralho, todas de pé. */
export const monteNovo = (codes: readonly string[]): CartaDoMonte[] => codes.map((code) => ({ code, invertida: false }))

/**
 * Embaralha (Fisher-Yates: toda ordem tem a mesma chance) e devolve um monte novo, sem mexer no recebido.
 * Com `invertidas`, cada carta sai de pé ou invertida, meio a meio; sem, todas ficam de pé.
 */
export function embaralhar(monte: readonly CartaDoMonte[], invertidas: boolean, sortear: Sorteador = sorteadorCripto): CartaDoMonte[] {
  const novo = monte.map((c) => ({ code: c.code, invertida: invertidas ? sortear(2) === 1 : false }))
  for (let i = novo.length - 1; i > 0; i--) {
    const j = sortear(i + 1)
    ;[novo[i], novo[j]] = [novo[j], novo[i]]
  }
  return novo
}

/** Tira `n` cartas de cima do monte: as tiradas, na ordem das posições, e o que sobra. */
export function tirar(monte: readonly CartaDoMonte[], n: number): { tiradas: CartaDoMonte[]; resto: CartaDoMonte[] } {
  if (n > monte.length) throw new RangeError(`O monte tem ${monte.length} cartas, não dá para tirar ${n}.`)
  return { tiradas: monte.slice(0, n), resto: monte.slice(n) }
}
