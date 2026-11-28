import { Icon } from '@raycast/api'

export const TYPE_ICONS: Record<CaptureType, Icon> = {
  note: Icon.Document,
  quote: Icon.QuoteBlock,
  color: Icon.Swatch,
  link: Icon.Link,
  article: Icon.Book,
  product: Icon.Cart,
  pdf: Icon.BlankDocument,
  image: Icon.Image,
  video: Icon.Video,
  audio: Icon.Music,
  voiceNote: Icon.Microphone,
  file: Icon.Folder,
  social: Icon.Bubble,
}

export const FILTER_TYPES = [
  'note',
  'quote',
  'link',
  'article',
  'image',
  'pdf',
  'video',
  'audio',
  'voiceNote',
  'file',
  'product',
  'color',
] as const

export type FilterType = (typeof FILTER_TYPES)[number]

export type CaptureType = FilterType | 'social'

const TYPE_LABELS: Partial<Record<CaptureType, string>> = { voiceNote: 'Voice Note', pdf: 'PDF' }

const lookup = <T>(map: Partial<Record<CaptureType, T>>, type: string): T | undefined =>
  Object.hasOwn(map, type) ? map[type as CaptureType] : undefined

export const typeIcon = (type: string) => lookup(TYPE_ICONS, type)

export const typeLabel = (type: string) =>
  lookup(TYPE_LABELS, type) ?? type.charAt(0).toUpperCase() + type.slice(1)
