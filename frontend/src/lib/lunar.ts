import {
  Body,
  EclipticGeoMoon,
  Illumination,
  MoonPhase,
  NextMoonQuarter,
  SearchMoonQuarter,
  Seasons,
} from 'astronomy-engine'
import { daysBetween } from './format.ts'

export type PhaseKey =
  | 'nova'
  | 'crescente'
  | 'quarto-crescente'
  | 'gibosa-crescente'
  | 'cheia'
  | 'gibosa-minguante'
  | 'quarto-minguante'
  | 'minguante'

/** Nome completo, para títulos: “Lua Minguante”, “Quarto Crescente”. */
export const PHASE_NAMES: Record<PhaseKey, string> = {
  nova: 'Lua Nova',
  crescente: 'Lua Crescente',
  'quarto-crescente': 'Quarto Crescente',
  'gibosa-crescente': 'Lua Gibosa Crescente',
  cheia: 'Lua Cheia',
  'gibosa-minguante': 'Lua Gibosa Minguante',
  'quarto-minguante': 'Quarto Minguante',
  minguante: 'Lua Minguante',
}

/** Nome curto, para metadados: “Minguante em Libra”. */
export const PHASE_SHORT: Record<PhaseKey, string> = {
  nova: 'Nova',
  crescente: 'Crescente',
  'quarto-crescente': 'Quarto Crescente',
  'gibosa-crescente': 'Gibosa Crescente',
  cheia: 'Cheia',
  'gibosa-minguante': 'Gibosa Minguante',
  'quarto-minguante': 'Quarto Minguante',
  minguante: 'Minguante',
}

export const SIGNS = [
  'Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem',
  'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes',
] as const
export type Sign = (typeof SIGNS)[number]

export interface MoonInfo {
  /** Diferença de longitude eclíptica Lua–Sol, 0–360° (0 = nova, 180 = cheia). */
  angle: number
  /** Fração iluminada do disco, 0–1. */
  illumination: number
  waxing: boolean
  phase: PhaseKey
  sign: Sign
}

// Janela de ±7° (~meio dia) em torno das fases principais.
const WINDOW = 7

function phaseFromAngle(a: number): PhaseKey {
  if (a < WINDOW || a >= 360 - WINDOW) return 'nova'
  if (Math.abs(a - 90) < WINDOW) return 'quarto-crescente'
  if (Math.abs(a - 180) < WINDOW) return 'cheia'
  if (Math.abs(a - 270) < WINDOW) return 'quarto-minguante'
  if (a < 90) return 'crescente'
  if (a < 180) return 'gibosa-crescente'
  if (a < 270) return 'gibosa-minguante'
  return 'minguante'
}

/** Signo tropical em que a Lua está no instante dado. */
export function moonSign(date: Date): Sign {
  const lon = EclipticGeoMoon(date).lon
  return SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]
}

export function getMoonInfo(date: Date = new Date()): MoonInfo {
  const angle = MoonPhase(date)
  return {
    angle,
    illumination: Illumination(Body.Moon, date).phase_fraction,
    waxing: angle < 180,
    phase: phaseFromAngle(angle),
    sign: moonSign(date),
  }
}

export interface MoonEvent {
  phase: Extract<PhaseKey, 'nova' | 'quarto-crescente' | 'cheia' | 'quarto-minguante'>
  date: Date
  sign: Sign
}

const QUARTERS: MoonEvent['phase'][] = ['nova', 'quarto-crescente', 'cheia', 'quarto-minguante']

/** As próximas `count` fases principais (nova, quartos, cheia) a partir da data. */
export function nextMoonEvents(from: Date = new Date(), count = 4): MoonEvent[] {
  const events: MoonEvent[] = []
  let mq = SearchMoonQuarter(from)
  for (let i = 0; i < count; i++) {
    const date = mq.time.date
    events.push({ phase: QUARTERS[mq.quarter], date, sign: moonSign(date) })
    mq = NextMoonQuarter(mq)
  }
  return events
}

/** Iluminação e lado iluminado de cada fase principal, para desenhar o ícone. */
export const EVENT_SHAPE: Record<MoonEvent['phase'], { illumination: number; waxing: boolean }> = {
  nova: { illumination: 0, waxing: true },
  'quarto-crescente': { illumination: 0.5, waxing: true },
  cheia: { illumination: 1, waxing: true },
  'quarto-minguante': { illumination: 0.5, waxing: false },
}

// ——— Roda do Ano (hemisfério sul) ———

export interface Sabbat {
  name: string
  description: string
  date: Date
}

function sabbatsOfYear(year: number): Sabbat[] {
  const s = Seasons(year)
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  return [
    { name: 'Lughnasadh', description: 'Primeira colheita', date: new Date(year, 1, 1) },
    { name: 'Mabon', description: 'Equinócio de outono', date: day(s.mar_equinox.date) },
    { name: 'Samhain', description: 'Ano-novo das bruxas', date: new Date(year, 4, 1) },
    { name: 'Yule', description: 'Solstício de inverno', date: day(s.jun_solstice.date) },
    { name: 'Imbolc', description: 'Despertar da luz', date: new Date(year, 7, 1) },
    { name: 'Ostara', description: 'Equinócio de primavera', date: day(s.sep_equinox.date) },
    { name: 'Beltane', description: 'Festa do fogo', date: new Date(year, 9, 31) },
    { name: 'Litha', description: 'Solstício de verão', date: day(s.dec_solstice.date) },
  ]
}

/** Próximo sabbat (hoje incluso) e quantos dias faltam. */
export function nextSabbat(from: Date = new Date()): Sabbat & { daysLeft: number } {
  const all = [...sabbatsOfYear(from.getFullYear()), ...sabbatsOfYear(from.getFullYear() + 1)]
  const next = all.find((s) => daysBetween(from, s.date) >= 0)!
  return { ...next, daysLeft: daysBetween(from, next.date) }
}
