// As 78 cartas do tarô Rider-Waite-Smith. O texto vem de docs/conteudo/tarot.md
// (gerado por `npm run tarot:gerar`) e as imagens de public/img/tarot/<código>.webp.
// É conteúdo fixo, igual para todo mundo, então fica no front e funciona sem rede no app.
import type { Property } from '../api/types.ts'
import data from '../data/tarot.json'

export type Naipe = 'paus' | 'copas' | 'espadas' | 'ouros'

export interface TarotCard {
  /** `ar00`…`ar21` (Maiores), `wa`/`cu`/`sw`/`pe` + `01`…`14` (Menores). */
  code: string
  name: string
  arcana: 'maior' | 'menor'
  /** Maiores: 0 a 21. Menores: 1 (Ás) a 14 (Rei). */
  number: number
  suit: Naipe | null
  keywords: string[]
  /** O que se vê na carta. Parágrafos separados por linha em branco. */
  scene: string
  upright: string
  reversed: string
}

export const CARDS = data as TarotCard[]

export const NAIPES: { suit: Naipe; label: string; element: string; temas: string }[] = [
  { suit: 'paus', label: 'Paus', element: 'Fogo', temas: 'ação, criatividade e vontade' },
  { suit: 'copas', label: 'Copas', element: 'Água', temas: 'emoções, afeto e intuição' },
  { suit: 'espadas', label: 'Espadas', element: 'Ar', temas: 'pensamento, palavra e conflito' },
  { suit: 'ouros', label: 'Ouros', element: 'Terra', temas: 'corpo, trabalho e dinheiro' },
]

/** Filtros da lista (`/tarot?grupo=`). */
export const GRUPOS: { slug: string; label: string; match: (c: TarotCard) => boolean }[] = [
  { slug: 'maiores', label: 'Arcanos Maiores', match: (c) => c.arcana === 'maior' },
  ...NAIPES.map((n) => ({ slug: n.suit, label: n.label, match: (c: TarotCard) => c.suit === n.suit })),
]

/** Sem acento e em minúsculas, para buscar e comparar nomes. */
export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** `Ás de Paus` → `as-de-paus` (o endereço da carta). */
export const cardSlug = (c: TarotCard) => normalize(c.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const cardBySlug = (slug: string) => CARDS.find((c) => cardSlug(c) === slug)

/** A carta com este nome, ignorando acentos e maiúsculas (para achar a carta de uma ficha do grimório). */
export const cardByName = (name: string) => CARDS.find((c) => normalize(c.name) === normalize(name))

export const cardImage = (c: TarotCard) => `${import.meta.env.BASE_URL}img/tarot/${c.code}.webp`

const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']

/** “Arcano Maior · XVII” ou “Arcano Menor · Copas”. */
export function cardLabel(c: TarotCard) {
  if (c.arcana === 'maior') return `Arcano Maior · ${ROMANOS[c.number]}`
  return `Arcano Menor · ${NAIPES.find((n) => n.suit === c.suit)!.label}`
}

export const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((p) => p.trim())

/** Propriedades sugeridas ao criar uma ficha do grimório a partir da carta. */
export function cardProperties(c: TarotCard): Property[] {
  const naipe = NAIPES.find((n) => n.suit === c.suit)
  return [
    { label: 'Arcano', value: c.arcana === 'maior' ? `Maior (${ROMANOS[c.number]})` : 'Menor' },
    ...(naipe ? [{ label: 'Naipe', value: naipe.label }, { label: 'Elemento', value: naipe.element }] : []),
    { label: 'Palavra-chave', value: c.keywords[0] },
  ]
}
