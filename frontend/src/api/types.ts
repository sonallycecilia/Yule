// Formatos de dados da API. Espelham os DTOs do backend; a documentação de cada campo está em docs/api/*.md.

// ——— auth-service ———

export interface User {
  id: string
  email: string
  displayName: string
  createdAt: string
}

export interface TokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  /** segundos até o accessToken expirar */
  expiresIn: number
  user: User
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest extends LoginRequest {
  displayName: string
}

// ——— diary-service ———

export type MoonPhaseCode =
  | 'NOVA'
  | 'CRESCENTE'
  | 'QUARTO_CRESCENTE'
  | 'GIBOSA_CRESCENTE'
  | 'CHEIA'
  | 'GIBOSA_MINGUANTE'
  | 'QUARTO_MINGUANTE'
  | 'MINGUANTE'

export type MoodCode = 'CALMA' | 'INTUITIVA' | 'CANSADA' | 'INQUIETA' | 'RADIANTE'

export interface MoonSnapshot {
  phase: MoonPhaseCode
  phaseName: string
  sign: string
  signName: string
  /** 0 a 1 */
  illumination: number
}

export interface Entry {
  id: string
  /** instante ISO 8601 a que a entrada se refere */
  entryDate: string
  title: string
  content: string
  mood: MoodCode | null
  tags: string[]
  grimoireRefs: string[]
  /** calculado pelo servidor a partir de entryDate */
  moon: MoonSnapshot
  createdAt: string
  updatedAt: string
}

/** Corpo de POST /entries e PUT /entries/{id}. Não leva a Lua: o servidor calcula. */
export interface EntryRequest {
  title: string
  content?: string
  mood?: MoodCode | null
  entryDate?: string
  tags?: string[]
  grimoireRefs?: string[]
}

export interface EntryFilter {
  tag?: string
  phase?: MoonPhaseCode
  /** AAAA-MM-DD, inclusive */
  from?: string
  /** AAAA-MM-DD, inclusive */
  to?: string
  grimoireItem?: string
  page?: number
  size?: number
}

// ——— Diário do tarô (diary-service, /readings) ———

/** Jeitos de embaralhar, como a API grava (ver lib/sorteio.ts, que usa 'por-cima' etc.). */
export type ShuffleMethodCode = 'ALEATORIO' | 'INTERCALAR' | 'POR_CIMA' | 'CORTAR' | 'LAVAR'

export interface ReadingCard {
  /** posição na tiragem, a partir de 1 */
  position: number
  /** código da carta (ar00, cu03…) */
  card: string
  reversed: boolean
}

export interface Reading {
  id: string
  readingDate: string
  /** id da tiragem em lib/tiragens.ts (ex.: cruz-celta) */
  spread: string
  question: string
  notes: string
  withReversed: boolean
  shuffles: ShuffleMethodCode[]
  cards: ReadingCard[]
  /** calculado pelo servidor a partir de readingDate */
  moon: MoonSnapshot
  createdAt: string
  updatedAt: string
}

/** Corpo de POST /readings. Não leva a Lua: o servidor calcula. */
export interface ReadingRequest {
  spread: string
  question?: string
  notes?: string
  readingDate?: string
  withReversed: boolean
  shuffles: ShuffleMethodCode[]
  cards: ReadingCard[]
}

/** Corpo de PUT /readings/{id}: as cartas ficam como saíram. */
export interface ReadingUpdate {
  question: string
  notes: string
}

export interface ReadingFilter {
  spread?: string
  card?: string
  page?: number
  size?: number
}

export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface TagCount {
  name: string
  count: number
}

// ——— grimoire-service ———

export type ItemType = 'CRISTAL' | 'ERVA' | 'TAROT' | 'DEIDADE' | 'RITUAL' | 'CORRESPONDENCIA' | 'CROCHE'

export interface Property {
  label: string
  value: string
}

export interface ItemSummary {
  id: string
  type: ItemType
  typeName: string
  name: string
  summary: string
  imageUrl: string | null
}

export interface ItemDetail extends ItemSummary {
  notes: string
  properties: Property[]
  imageFileId: string | null
  links: ItemSummary[]
  createdAt: string
  updatedAt: string
}

/** Corpo de POST /grimoire e PUT /grimoire/{id}. */
export interface ItemRequest {
  type: ItemType
  name: string
  summary?: string
  notes?: string
  properties?: Property[]
  imageFileId?: string | null
}

export interface StoredFile {
  id: string
  url: string
  originalName: string
  contentType: string
  sizeBytes: number
  createdAt: string
}

// ——— erros (Problem Details, RFC 9457) ———

export interface Problem {
  title?: string
  status: number
  detail?: string
  instance?: string
  errors?: { field: string; message: string }[]
}

// ——— Calendário (calendar-service) ———

export type Hemisphere = 'SUL' | 'NORTE'

/** `FIXO`: mesmo dia todo ano. `SOLAR`: calculado pela posição do Sol no ano. */
export type SabbatKind = 'FIXO' | 'SOLAR'

/** Um sabbat com a data calculada para o ano pedido (`GET /sabbats`). */
export interface Sabbat {
  /** nome em minúsculas, usado em `GET /sabbats/{slug}` (ex.: `litha`) */
  slug: string
  name: string
  description: string
  /** AAAA-MM-DD */
  date: string
  kind: SabbatKind
}

/** Um item de correspondência. `note` é a observação curta que vinha entre parênteses. */
export interface Correspondence {
  name: string
  note: string | null
}

/** Significado e correspondências de um sabbat (`GET /sabbats/content`). Igual nos dois hemisférios. */
export interface SabbatContent {
  name: string
  alsoCalled: string[]
  themes: string[]
  /** Parágrafos, em ordem. */
  meaning: string[]
  colors: Correspondence[]
  herbs: Correspondence[]
  crystals: Correspondence[]
  symbols: Correspondence[]
  practices: Correspondence[]
  journalPrompt: string
}

/** Categorias de correspondência devolvidas por `GET /sabbats/{slug}`. */
export type CorrespondenceCategory = 'colors' | 'herbs' | 'crystals' | 'symbols' | 'practices'

/** Um sabbat pelo slug, com a data no ano pedido (`GET /sabbats/{slug}?year=&hemisphere=`). */
export interface SabbatDetail {
  slug: string
  name: string
  description: string
  hemisphere: Hemisphere
  kind: SabbatKind
  /** AAAA-MM-DD */
  date: string
  /** Parágrafos, em ordem. */
  meaning: string[]
  correspondences: Partial<Record<CorrespondenceCategory, Correspondence[]>>
}

/** Uma fase principal da Lua (nova, quartos, cheia) com o instante exato. */
export interface MoonEvent {
  phase: MoonPhaseCode
  phaseName: string
  /** Instante ISO em UTC */
  at: string
  sign: string
  signName: string
}

export interface Ritual {
  id: string
  name: string
  /** AAAA-MM-DD */
  ritualDate: string
  intention: string
  materials: string
  notes: string
  entryId: string | null
  createdAt: string
  updatedAt: string
}

/** `GET /calendar?month=`: fases, sabbats e rituais de um mês. */
export interface CalendarMonth {
  /** AAAA-MM */
  month: string
  hemisphere: Hemisphere
  moonEvents: MoonEvent[]
  sabbats: Sabbat[]
  rituals: Ritual[]
}

/** Uma ficha do grimório colocada num dia do calendário (`GET /calendar/items`). */
export interface DayItem {
  id: string
  /** AAAA-MM-DD */
  day: string
  /** Id da ficha no grimório. */
  itemId: string
  note: string
  createdAt: string
}

/** Sua nota pessoal sobre um sabbat (`GET /sabbats/notes`). */
export interface SabbatNote {
  /** Nome do sabbat, ex.: "Litha". */
  sabbat: string
  text: string
  createdAt: string
  updatedAt: string
}
