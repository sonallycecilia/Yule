// Transições do céu que não vêm da API: Sol mudando de signo, eclipses, planetas retrógrados
// e a Lua mudando de signo. Tudo calculado no navegador com o astronomy-engine, no fuso do aparelho.
// As fases da Lua, os sabbats e os rituais vêm de GET /calendar (ver Calendario.tsx).
import {
  Body,
  Ecliptic,
  GeoVector,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  SearchGlobalSolarEclipse,
  SearchLunarEclipse,
  SearchSunLongitude,
} from 'astronomy-engine'
import { SIGNS, moonSign, type Sign } from './lunar.ts'

export type SkyKind = 'sol' | 'eclipse' | 'retrogrado' | 'direto'

export interface SkyEvent {
  kind: SkyKind
  date: Date
  title: string
  /** Detalhe curto, opcional: "Visível só em parte do mundo". */
  detail?: string
  /** true quando o instante é só o dia (sem hora confiável). */
  dayOnly?: boolean
}

const DAY_MS = 86_400_000

/** Primeiro instante do mês e do mês seguinte, no fuso do aparelho. */
export function monthRange(year: number, month: number): [Date, Date] {
  return [new Date(year, month, 1), new Date(year, month + 1, 1)]
}

/** Sol entrando em cada signo (a cada 30° de longitude eclíptica). */
function sunIngresses(from: Date, to: Date): SkyEvent[] {
  const events: SkyEvent[] = []
  for (let i = 0; i < 12; i++) {
    const t = SearchSunLongitude(i * 30, from, (to.getTime() - from.getTime()) / DAY_MS)
    if (t && t.date < to) events.push({ kind: 'sol', date: t.date, title: `Sol entra em ${SIGNS[i]}` })
  }
  return events
}

const LUNAR_KIND: Record<string, string> = { penumbral: 'penumbral', partial: 'parcial', total: 'total' }
const SOLAR_KIND: Record<string, string> = { partial: 'parcial', annular: 'anular', total: 'total' }

function eclipses(from: Date, to: Date): SkyEvent[] {
  const events: SkyEvent[] = []
  for (let e = SearchLunarEclipse(from); e.peak.date < to; e = NextLunarEclipse(e.peak)) {
    events.push({ kind: 'eclipse', date: e.peak.date, title: `Eclipse lunar ${LUNAR_KIND[e.kind] ?? ''}`.trim() })
  }
  for (let e = SearchGlobalSolarEclipse(from); e.peak.date < to; e = NextGlobalSolarEclipse(e.peak)) {
    events.push({
      kind: 'eclipse',
      date: e.peak.date,
      title: `Eclipse solar ${SOLAR_KIND[e.kind] ?? ''}`.trim(),
      detail: 'Visível só em parte do mundo',
    })
  }
  return events
}

const PLANETS: { body: Body; name: string }[] = [
  { body: Body.Mercury, name: 'Mercúrio' },
  { body: Body.Venus, name: 'Vênus' },
  { body: Body.Mars, name: 'Marte' },
]

/** Longitude eclíptica vista da Terra, 0–360°. */
const geoLongitude = (body: Body, date: Date) => Ecliptic(GeoVector(body, date, true)).elon

/** Movimento aparente em graus por dia (negativo = retrógrado). */
function dailyMotion(body: Body, date: Date) {
  let d = geoLongitude(body, new Date(date.getTime() + DAY_MS / 2)) - geoLongitude(body, new Date(date.getTime() - DAY_MS / 2))
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return d
}

/** Dia em que Mercúrio, Vênus ou Marte param e ficam retrógrados ou voltam ao movimento direto. */
function stations(from: Date, to: Date): SkyEvent[] {
  const events: SkyEvent[] = []
  for (const { body, name } of PLANETS) {
    let prev = dailyMotion(body, from)
    for (let t = from.getTime() + DAY_MS; t < to.getTime() + DAY_MS; t += DAY_MS) {
      const day = new Date(t - DAY_MS) // a mudança aconteceu entre o dia anterior e este
      const motion = dailyMotion(body, new Date(t))
      if (day < to && prev >= 0 && motion < 0) events.push({ kind: 'retrogrado', date: day, title: `${name} fica retrógrado`, dayOnly: true })
      if (day < to && prev < 0 && motion >= 0) events.push({ kind: 'direto', date: day, title: `${name} volta ao movimento direto`, dayOnly: true })
      prev = motion
    }
  }
  return events
}

/** Transições do céu do mês (sem as fases da Lua), em ordem. */
export function skyEventsOfMonth(year: number, month: number): SkyEvent[] {
  const [from, to] = monthRange(year, month)
  return [...sunIngresses(from, to), ...eclipses(from, to), ...stations(from, to)].sort((a, b) => a.date.getTime() - b.date.getTime())
}

/** Planetas retrógrados num dia (ao meio-dia). */
export function retrogradesOn(day: Date): string[] {
  const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12)
  return PLANETS.filter(({ body }) => dailyMotion(body, noon) < 0).map((p) => p.name)
}

/** Se a Lua muda de signo neste dia, o instante e o novo signo (busca binária, precisão de ~1 minuto). */
export function moonIngressOn(day: Date): { date: Date; sign: Sign } | null {
  let lo = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()
  let hi = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime()
  const start = moonSign(new Date(lo))
  if (moonSign(new Date(hi)) === start) return null
  while (hi - lo > 60_000) {
    const mid = (lo + hi) / 2
    if (moonSign(new Date(mid)) === start) lo = mid
    else hi = mid
  }
  return { date: new Date(hi), sign: moonSign(new Date(hi)) }
}
