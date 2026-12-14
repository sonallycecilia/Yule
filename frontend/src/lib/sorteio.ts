// Os jeitos de embaralhar o monte do tarô. Cada um imita um gesto de verdade e mistura o tanto que esse gesto
// mistura: o monte guarda a ordem de um embaralhamento para o outro, como um baralho físico.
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

export type Metodo = 'aleatorio' | 'intercalar' | 'por-cima' | 'cortar' | 'lavar'

/** O monte na ordem do baralho, todas de pé. */
export const monteNovo = (codes: readonly string[]): CartaDoMonte[] => codes.map((code) => ({ code, invertida: false }))

const copia = (c: CartaDoMonte): CartaDoMonte => ({ code: c.code, invertida: c.invertida })
const girada = (c: CartaDoMonte): CartaDoMonte => ({ code: c.code, invertida: !c.invertida })

/** Fisher-Yates no lugar: toda ordem tem a mesma chance. */
function fisherYates<T>(lista: T[], sortear: Sorteador): T[] {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = sortear(i + 1)
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
  }
  return lista
}

/**
 * Aleatório: mistura perfeita de uma vez (Fisher-Yates). Com `invertidas`, cada carta sai de pé ou
 * invertida meio a meio; sem, cada uma fica como estava.
 */
export function aleatorio(monte: readonly CartaDoMonte[], invertidas: boolean, sortear: Sorteador = sorteadorCripto): CartaDoMonte[] {
  return fisherYates(
    monte.map((c) => ({ code: c.code, invertida: invertidas ? sortear(2) === 1 : c.invertida })),
    sortear,
  )
}

/**
 * Lavar na mesa: as cartas se espalham viradas para baixo e se misturam, cada uma podendo girar.
 * Bem feita, a lavagem mistura tudo, então a conta é a mesma do aleatório; muda o gesto.
 */
export const lavar = aleatorio

/**
 * Intercalar (riffle), no modelo de Gilbert-Shannon-Reeds, o que descreve bem o riffle de verdade:
 * o monte se divide em duas metades de tamanho ao acaso (como 78 caras ou coroas), e as cartas caem
 * intercaladas, cada uma da metade que tem mais cartas com mais chance. Com `invertidas`, a metade de
 * baixo é girada antes de intercalar (sem inverter a ordem dela). Umas sete vezes deixam o monte bem misturado.
 */
export function intercalar(monte: readonly CartaDoMonte[], invertidas: boolean, sortear: Sorteador = sorteadorCripto): CartaDoMonte[] {
  let corte = 0
  for (let i = 0; i < monte.length; i++) corte += sortear(2)
  const cima = monte.slice(0, corte).map(copia)
  const baixo = monte.slice(corte).map(invertidas ? girada : copia)
  const novo: CartaDoMonte[] = []
  let i = 0
  let j = 0
  while (i < cima.length || j < baixo.length) {
    const restamCima = cima.length - i
    const restamBaixo = baixo.length - j
    novo.push(sortear(restamCima + restamBaixo) < restamCima ? cima[i++] : baixo[j++])
  }
  return novo
}

/**
 * Por cima (overhand): blocos pequenos (de 1 a 10 cartas) saem do topo e vão sendo empilhados na outra mão.
 * A ordem dos blocos se inverte, e dentro de cada bloco nada muda. Mistura pouco: precisa de muitas vezes.
 * Não gira nenhuma carta.
 */
export function porCima(monte: readonly CartaDoMonte[], sortear: Sorteador = sorteadorCripto): CartaDoMonte[] {
  const blocos: CartaDoMonte[][] = []
  for (let i = 0; i < monte.length; ) {
    const tamanho = Math.min(1 + sortear(10), monte.length - i)
    blocos.push(monte.slice(i, i + tamanho).map(copia))
    i += tamanho
  }
  return blocos.reverse().flat()
}

/**
 * Cortar, primeiro passo: divide um monte em dois, as `k` cartas de cima e o resto. Quem escolhe onde cortar
 * é você, na mesa; nada aqui é sorteado.
 */
export function cortarEm(monte: readonly CartaDoMonte[], k: number): [CartaDoMonte[], CartaDoMonte[]] {
  if (!Number.isInteger(k) || k < 1 || k >= monte.length) throw new RangeError(`Não dá para cortar ${monte.length} cartas com ${k} por cima.`)
  return [monte.slice(0, k).map(copia), monte.slice(k).map(copia)]
}

/**
 * Cortar, segundo passo: junta os montes na ordem escolhida (o primeiro da `ordem` fica por cima).
 * Os montes marcados em `girados` entram de cabeça para baixo (cada carta inverte; a ordem do monte não muda).
 */
export function juntar(montes: readonly (readonly CartaDoMonte[])[], ordem: readonly number[], girados: readonly boolean[] = []): CartaDoMonte[] {
  const valida = ordem.length === montes.length && new Set(ordem).size === montes.length && ordem.every((i) => Number.isInteger(i) && i >= 0 && i < montes.length)
  if (!valida) throw new RangeError(`Ordem inválida para ${montes.length} montes: ${ordem.join(', ')}`)
  return ordem.flatMap((i) => montes[i].map(girados[i] ? girada : copia))
}

/** Os jeitos que embaralham sozinhos (o corte depende de onde você corta). */
export type MetodoAutomatico = Exclude<Metodo, 'cortar'>

/** Embaralha o monte do jeito escolhido e devolve um monte novo, sem mexer no recebido. */
export function embaralharCom(
  metodo: MetodoAutomatico,
  monte: readonly CartaDoMonte[],
  invertidas: boolean,
  sortear: Sorteador = sorteadorCripto,
): CartaDoMonte[] {
  switch (metodo) {
    case 'aleatorio':
      return aleatorio(monte, invertidas, sortear)
    case 'lavar':
      return lavar(monte, invertidas, sortear)
    case 'intercalar':
      return intercalar(monte, invertidas, sortear)
    case 'por-cima':
      return porCima(monte, sortear)
  }
}
