// As tiragens de tarô: cada uma é uma lista de posições, com o nome, o que a posição pergunta e
// onde a carta fica na mesa. É conteúdo fixo, como as cartas, então fica no front.
// O sorteio (embaralhar, invertidas) fica em lib/sorteio.ts.

import type { ShuffleMethodCode } from '../api/types.ts'
import type { Metodo } from './sorteio.ts'

export interface Posicao {
  nome: string
  /** O que a carta desta posição responde. */
  sentido: string
  /** Lugar na mesa, em cartas (coluna e linha; pode ser fracionário). */
  x: number
  y: number
  /** A carta fica deitada, atravessada sobre a anterior (a segunda carta da Cruz Celta). */
  deitada?: boolean
}

export interface Tiragem {
  /** Endereço e chave da tiragem (`tres-cartas`). */
  id: string
  nome: string
  resumo: string
  posicoes: Posicao[]
}

export const TIRAGENS: Tiragem[] = [
  {
    id: 'carta-do-dia',
    nome: 'Carta do dia',
    resumo: 'Uma carta para acompanhar o dia: um tema, um conselho ou algo para observar até a noite.',
    posicoes: [{ nome: 'O dia', sentido: 'O tom do dia e o que vale a pena notar.', x: 0, y: 0 }],
  },
  {
    id: 'tres-cartas',
    nome: 'Passado, presente e futuro',
    resumo: 'Para olhar um caminho: de onde você vem, onde está, para onde as coisas apontam e o que o tarô aconselha.',
    posicoes: [
      { nome: 'Passado', sentido: 'O que trouxe você até aqui.', x: 0, y: 0 },
      { nome: 'Presente', sentido: 'O que está em jogo agora.', x: 1, y: 0 },
      { nome: 'Futuro', sentido: 'Para onde as coisas tendem, se nada mudar.', x: 2, y: 0 },
      { nome: 'Conselho', sentido: 'O que o tarô aconselha para seguir esse caminho.', x: 1, y: 1 },
    ],
  },
  {
    id: 'lua-nova',
    nome: 'Lua nova',
    resumo: 'Para o começo do ciclo lunar, quando é tempo de plantar intenções.',
    posicoes: [
      { nome: 'Semente', sentido: 'A intenção que pede para nascer neste ciclo.', x: 0, y: 0 },
      { nome: 'Raiz', sentido: 'O que vai sustentar essa intenção.', x: 1, y: 0 },
      { nome: 'Cuidado', sentido: 'O que pode atrapalhar o crescimento.', x: 2, y: 0 },
    ],
  },
  {
    id: 'lua-cheia',
    nome: 'Lua cheia',
    resumo: 'Para o ponto alto do ciclo, quando o que estava escondido aparece.',
    posicoes: [
      { nome: 'Colheita', sentido: 'O que floresceu desde a lua nova.', x: 0, y: 0.5 },
      { nome: 'Luz', sentido: 'O que a lua cheia ilumina agora.', x: 1, y: 0 },
      { nome: 'Soltar', sentido: 'O que já pode ir embora.', x: 2, y: 0.5 },
    ],
  },
  {
    id: 'cruz-celta',
    nome: 'Cruz Celta',
    resumo: 'A tiragem clássica de Waite, para olhar uma questão com calma e por inteiro.',
    posicoes: [
      { nome: 'O que cobre você', sentido: 'A situação presente, o centro da questão.', x: 1.25, y: 1.5 },
      { nome: 'O que cruza', sentido: 'O obstáculo ou a força que se opõe.', x: 1.25, y: 1.5, deitada: true },
      { nome: 'O que coroa', sentido: 'O objetivo, o melhor que pode vir.', x: 1.25, y: 0.5 },
      { nome: 'O que está abaixo', sentido: 'A base, o que já faz parte de você.', x: 1.25, y: 2.5 },
      { nome: 'O que ficou para trás', sentido: 'O que está passando.', x: 0, y: 1.5 },
      { nome: 'O que vem à frente', sentido: 'O que se aproxima.', x: 2.5, y: 1.5 },
      { nome: 'Você', sentido: 'Sua atitude diante da questão.', x: 4.1, y: 3 },
      { nome: 'Sua casa', sentido: 'O ambiente, as pessoas e as influências ao redor.', x: 4.1, y: 2 },
      { nome: 'Esperanças e medos', sentido: 'O que você deseja e o que teme.', x: 4.1, y: 1 },
      { nome: 'Resultado', sentido: 'Aonde tudo isso leva.', x: 4.1, y: 0 },
    ],
  },
]

export const tiragemPorId = (id: string) => TIRAGENS.find((t) => t.id === id)

/** “1 carta”, “3 cartas”. */
export const quantasCartas = (t: Tiragem) => `${t.posicoes.length} ${t.posicoes.length === 1 ? 'carta' : 'cartas'}`

/** Os jeitos de embaralhar, na ordem dos botões da mesa. */
export const NOME_DO_METODO: Record<Metodo, string> = {
  aleatorio: 'Aleatório',
  intercalar: 'Intercalar',
  'por-cima': 'Por cima',
  cortar: 'Cortar',
  lavar: 'Lavar na mesa',
}

/** 'por-cima' ↔ 'POR_CIMA': o jeito de embaralhar como a API grava. */
export const metodoParaApi = (m: Metodo) => m.toUpperCase().replace('-', '_') as ShuffleMethodCode
export const metodoDaApi = (c: ShuffleMethodCode) => c.toLowerCase().replace('_', '-') as Metodo
