export const TRIAGE_STATUSES = ['inbox', 'later', 'archived'] as const

export type TriageStatus = (typeof TRIAGE_STATUSES)[number]

export const isTriageStatus = (v: unknown): v is TriageStatus =>
  TRIAGE_STATUSES.includes(v as TriageStatus)

export interface Capture {
  id: string
  title: string
  type: string
  url?: string
  domain?: string
  snippet?: string
  tags: string[]
  spaces: string[]
  pinned: boolean
  triage?: TriageStatus
  createdAt?: Date
  updatedAt?: Date
}

export interface Space {
  id: string
  name: string
  /** Resurf's own color name, e.g. `color18`. */
  color?: string
  /** Resurf's own icon name, e.g. `IconPageText`. */
  icon?: string
  /** Position in Resurf's sidebar, lowest first. */
  sortOrder?: number
  createdAt?: Date
  updatedAt?: Date
}

export interface FindOptions {
  query?: string
  type?: string
  /** `find` filters by the active states only. */
  triage?: Exclude<TriageStatus, 'archived'>
  /** A Space ID. */
  space?: string
  pinned?: boolean
  limit?: number
}
