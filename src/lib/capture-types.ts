import { Icon } from '@raycast/api'

export const TYPE_ICONS: Record<string, Icon> = {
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

/** Capture types offered in the search filter. */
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
]

const TYPE_LABELS: Record<string, string> = { voiceNote: 'Voice Note', pdf: 'PDF' }

export const typeLabel = (type: string) =>
  TYPE_LABELS[type] ?? type.charAt(0).toUpperCase() + type.slice(1)
