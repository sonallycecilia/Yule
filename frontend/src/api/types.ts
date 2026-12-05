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

export type ItemType = 'CRISTAL' | 'ERVA' | 'TAROT' | 'DEIDADE' | 'RITUAL' | 'CORRESPONDENCIA'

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
