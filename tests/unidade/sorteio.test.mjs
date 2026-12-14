// Testes dos jeitos de embaralhar (frontend/src/lib/sorteio.ts). Rodam com o Node puro (node --test),
// que já entende TypeScript; não precisam do Yule no ar. `npm run test:unidade` (aqui ou na raiz).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aleatorio, cortarEm, embaralharCom, intercalar, juntar, lavar, monteNovo, porCima, sorteadorCripto } from '../../frontend/src/lib/sorteio.ts'

const CODES = Array.from({ length: 78 }, (_, i) => `c${String(i).padStart(2, '0')}`)
// os que embaralham sozinhos (o corte é feito à mão, com cortarEm e juntar)
const METODOS = ['aleatorio', 'intercalar', 'por-cima', 'lavar']

/** Sorteador repetível (mulberry32), para testes que olham a ordem. */
function sorteadorFixo(semente) {
  let s = semente >>> 0
  return (n) => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * n)
  }
}

const codigos = (m) => m.map((c) => c.code)
const invertidas = (m) => m.filter((c) => c.invertida).length
/** Quantas cartas vizinhas continuam vizinhas e na mesma ordem (78 cartas têm 77 pares). */
const paresMantidos = (antes, depois) => {
  const pos = new Map(depois.map((c, i) => [c.code, i]))
  let n = 0
  for (let i = 0; i < antes.length - 1; i++) if (pos.get(antes[i + 1].code) === pos.get(antes[i].code) + 1) n++
  return n
}

test('todo jeito devolve as mesmas 78 cartas, sem repetir nem perder, e não mexe no monte recebido', () => {
  for (const metodo of METODOS) {
    for (let k = 0; k < 200; k++) {
      const monte = monteNovo(CODES)
      const novo = embaralharCom(metodo, monte, true)
      assert.equal(novo.length, 78, metodo)
      assert.deepEqual([...codigos(novo)].sort(), CODES, metodo)
      assert.deepEqual(monte, monteNovo(CODES), `${metodo} mexeu no monte recebido`)
    }
  }
})

test('aleatório: cada carta cai no topo com a mesma frequência, e metade sai invertida', () => {
  const N = 15600
  const topo = new Map()
  let inv = 0
  for (let k = 0; k < N; k++) {
    const m = aleatorio(monteNovo(CODES), true)
    topo.set(m[0].code, (topo.get(m[0].code) ?? 0) + 1)
    inv += invertidas(m)
  }
  // qui-quadrado com 77 graus de liberdade: acima de 130 seria muito improvável (p < 0,0001)
  const esperado = N / 78
  const qui = [...topo.values()].reduce((s, v) => s + (v - esperado) ** 2 / esperado, 0)
  assert.equal(topo.size, 78)
  assert.ok(qui < 130, `qui² = ${qui.toFixed(1)}`)
  const proporcao = inv / (N * 78)
  assert.ok(Math.abs(proporcao - 0.5) < 0.01, `invertidas: ${proporcao}`)
})

test('sem invertidas, nenhum jeito gira carta: cada uma fica como estava', () => {
  const metade = monteNovo(CODES).map((c, i) => ({ ...c, invertida: i % 2 === 0 }))
  for (const metodo of METODOS) {
    const novo = embaralharCom(metodo, metade, false)
    const antes = new Map(metade.map((c) => [c.code, c.invertida]))
    for (const c of novo) assert.equal(c.invertida, antes.get(c.code), `${metodo} girou ${c.code}`)
  }
})

test('intercalar: as duas metades mantêm a ordem interna, e com invertidas a de baixo é girada', () => {
  const sortear = sorteadorFixo(7)
  const monte = monteNovo(CODES)
  const novo = intercalar(monte, true, sortear)
  // as cartas de pé vieram de cima e as invertidas, de baixo; cada grupo na ordem original
  const deCima = novo.filter((c) => !c.invertida).map((c) => c.code)
  const deBaixo = novo.filter((c) => c.invertida).map((c) => c.code)
  assert.deepEqual(deCima, CODES.slice(0, deCima.length))
  assert.deepEqual(deBaixo, CODES.slice(deCima.length))
  // um riffle só deixa muitos vizinhos juntos; sete deixam quase nenhum
  let m = monteNovo(CODES)
  m = intercalar(m, false)
  assert.ok(paresMantidos(monte, m) > 20, `pares depois de 1 riffle: ${paresMantidos(monte, m)}`)
  for (let k = 0; k < 6; k++) m = intercalar(m, false)
  assert.ok(paresMantidos(monte, m) < 12, `pares depois de 7 riffles: ${paresMantidos(monte, m)}`)
})

test('intercalar: o corte cai perto do meio (como 78 caras ou coroas)', () => {
  let soma = 0
  const N = 4000
  for (let k = 0; k < N; k++) {
    const novo = intercalar(monteNovo(CODES), true)
    soma += novo.filter((c) => !c.invertida).length
  }
  assert.ok(Math.abs(soma / N - 39) < 0.5, `média do corte: ${soma / N}`)
})

test('por cima: inverte a ordem dos blocos e mantém a ordem dentro deles; mistura pouco', () => {
  const monte = monteNovo(CODES)
  const novo = porCima(monte, sorteadorFixo(3))
  assert.equal(invertidas(novo), 0)
  // os blocos aparecem do último para o primeiro: a primeira carta do monte novo é o começo do último bloco
  const ultimoBloco = codigos(novo).slice(0, codigos(novo).indexOf('c77') + 1)
  assert.deepEqual(ultimoBloco, CODES.slice(78 - ultimoBloco.length))
  assert.ok(paresMantidos(monte, novo) > 50, `pares mantidos: ${paresMantidos(monte, novo)}`)
})

test('cortar: divide onde você escolhe, e juntar empilha na ordem escolhida', () => {
  const monte = monteNovo(CODES)
  const [cima, baixo] = cortarEm(monte, 20)
  assert.deepEqual(codigos(cima), CODES.slice(0, 20))
  assert.deepEqual(codigos(baixo), CODES.slice(20))
  // o corte clássico: o de baixo vai para cima
  assert.deepEqual(codigos(juntar([baixo, cima], [0, 1])), [...CODES.slice(20), ...CODES.slice(0, 20)])
  // três montes, juntados do jeito que você tocar: o primeiro tocado fica por cima
  const [a, resto] = cortarEm(monte, 10)
  const [b, c] = cortarEm(resto, 30)
  assert.deepEqual(codigos(juntar([a, b, c], [2, 0, 1])), [...codigos(c), ...codigos(a), ...codigos(b)])
  assert.deepEqual(monte, monteNovo(CODES), 'mexeu no monte recebido')
})

test('cortar: o monte girado entra com as cartas invertidas, na mesma ordem', () => {
  const [cima, baixo] = cortarEm(monteNovo(CODES), 30)
  const novo = juntar([baixo, cima], [0, 1], [false, true])
  assert.deepEqual(codigos(novo), [...CODES.slice(30), ...CODES.slice(0, 30)])
  assert.equal(novo.slice(0, 48).filter((c) => c.invertida).length, 0)
  assert.equal(novo.slice(48).filter((c) => c.invertida).length, 30)
})

test('cortar: recusa cortes e ordens impossíveis', () => {
  const monte = monteNovo(CODES)
  for (const k of [0, 78, 2.5, -1]) assert.throws(() => cortarEm(monte, k), RangeError)
  const [a, b] = cortarEm(monte, 39)
  for (const ordem of [[0], [0, 0], [0, 2], [1, 0, 2]]) assert.throws(() => juntar([a, b], ordem), RangeError)
})

test('lavar mistura como o aleatório', () => {
  assert.equal(lavar, aleatorio)
})

test('o sorteador não tem viés e recusa intervalos impossíveis', () => {
  const h = [0, 0, 0]
  for (let k = 0; k < 90000; k++) h[sorteadorCripto(3)]++
  for (const v of h) assert.ok(Math.abs(v - 30000) < 900, `contagens: ${h}`)
  assert.throws(() => sorteadorCripto(0), RangeError)
  assert.throws(() => sorteadorCripto(1.5), RangeError)
})
