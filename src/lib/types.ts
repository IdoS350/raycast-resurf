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
  triage?: string
  createdAt?: Date
  updatedAt?: Date
  filePath?: string
  thumbnail?: string
}

export interface Space {
  id: string
  name: string
}

export interface FindOptions {
  query?: string
  type?: string
  triage?: string
  pinned?: boolean
  limit?: number
}
