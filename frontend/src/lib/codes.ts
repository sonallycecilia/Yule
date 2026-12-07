// Textos de interface para os códigos (enums) da API.
import type { ItemType, MoodCode, MoonPhaseCode } from '../api/types.ts'
import { PHASE_NAMES, type PhaseKey } from './lunar.ts'

export const MOODS: { code: MoodCode; label: string }[] = [
  { code: 'CALMA', label: 'Calma' },
  { code: 'INTUITIVA', label: 'Intuitiva' },
  { code: 'CANSADA', label: 'Cansada' },
  { code: 'INQUIETA', label: 'Inquieta' },
  { code: 'RADIANTE', label: 'Radiante' },
]

export const moodLabel = (code: MoodCode) => MOODS.find((m) => m.code === code)!.label

/** `QUARTO_CRESCENTE` → `quarto-crescente` (chave usada em lib/lunar). */
export const phaseKey = (code: MoonPhaseCode) => code.toLowerCase().replace('_', '-') as PhaseKey

/** `quarto-crescente` → `QUARTO_CRESCENTE` */
export const phaseCode = (key: PhaseKey) => key.toUpperCase().replace('-', '_') as MoonPhaseCode

export const PHASES: { code: MoonPhaseCode; label: string }[] = (Object.keys(PHASE_NAMES) as PhaseKey[]).map((k) => ({
  code: phaseCode(k),
  label: PHASE_NAMES[k],
}))

export const GRIMOIRE_TYPES: { type: ItemType; slug: string; label: string; singular: string }[] = [
  { type: 'CRISTAL', slug: 'cristais', label: 'Cristais', singular: 'Cristal' },
  { type: 'ERVA', slug: 'ervas', label: 'Ervas', singular: 'Erva' },
  { type: 'TAROT', slug: 'taro', label: 'Tarô', singular: 'Tarô' },
  { type: 'DEIDADE', slug: 'deidades', label: 'Deidades', singular: 'Deidade' },
  { type: 'RITUAL', slug: 'rituais', label: 'Rituais', singular: 'Ritual' },
  { type: 'CORRESPONDENCIA', slug: 'correspondencias', label: 'Correspondências', singular: 'Correspondência' },
  { type: 'CROCHE', slug: 'croche', label: 'Crochê', singular: 'Crochê' },
]

export const typeInfo = (type: ItemType) => GRIMOIRE_TYPES.find((t) => t.type === type)!

/** Sugestões de propriedades ao criar uma ficha nova, por tipo. */
export const PROPERTY_HINTS: Record<ItemType, string[]> = {
  CRISTAL: ['Elemento', 'Astro', 'Chakra', 'Melhor fase'],
  ERVA: ['Elemento', 'Astro', 'Uso', 'Cuidados'],
  TAROT: ['Arcano', 'Elemento', 'Astro', 'Palavra-chave'],
  DEIDADE: ['Panteão', 'Domínio', 'Oferendas', 'Dia'],
  RITUAL: ['Fase', 'Duração', 'Intenção'],
  CORRESPONDENCIA: ['Cor', 'Elemento', 'Dia'],
  CROCHE: ['Linha', 'Agulha', 'Pontos', 'Intenção'],
}
