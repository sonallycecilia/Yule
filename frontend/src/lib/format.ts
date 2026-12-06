const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
const WEEKDAYS_SPOKEN = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

const pad = (n: number) => String(n).padStart(2, '0')

/** “sábado, 5 de dezembro” */
export const longDate = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`

/** “21 de dezembro” */
export const dayMonth = (d: Date) => `${d.getDate()} de ${MONTHS[d.getMonth()]}`

/** “3 dez” */
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`

/** “Sáb, 5 dez · 06:53” */
export const stampDate = (d: Date) =>
  `${WEEKDAYS_SHORT[d.getDay()]}, ${shortDate(d)} · ${pad(d.getHours())}:${pad(d.getMinutes())}`

/** “21h51” */
export const hourMinute = (d: Date) => `${pad(d.getHours())}h${pad(d.getMinutes())}`

/** “na terça” / “no sábado” */
export const onWeekday = (d: Date) => {
  const w = WEEKDAYS_SPOKEN[d.getDay()]
  return `${d.getDay() === 0 || d.getDay() === 6 ? 'no' : 'na'} ${w}`
}

/** Dias de calendário entre duas datas (ignora o horário). */
export function daysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((b - a) / 86_400_000)
}

/** “Faltam 16 dias” / “Amanhã” / “Hoje” */
export function countdown(days: number): string {
  if (days === 0) return 'Hoje'
  if (days === 1) return 'Amanhã'
  return `Faltam ${days} dias`
}

/** "2026-12-21" → data local (sem fuso: um dia do calendário). */
export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Data local → "2026-12-21". */
export const toIsoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Semana do ano pela ISO 8601 (começa na segunda; a semana 1 é a que tem a primeira quinta-feira do ano). 5 dez 2026 → 49. */
export function weekOfYear(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)) // a quinta-feira da mesma semana
  const jan1 = Date.UTC(t.getUTCFullYear(), 0, 1)
  return Math.ceil(((t.getTime() - jan1) / 86400000 + 1) / 7)
}
