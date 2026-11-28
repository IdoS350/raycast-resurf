// The CLI's JSON fields for captures aren't documented, so parsing accepts several likely names.
import { Capture, Space } from './types'

type Raw = Record<string, unknown>

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)
const pick = (o: Raw, ...keys: string[]) => keys.map((k) => str(o[k])).find(Boolean)

function names(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v
    .map((x) =>
      typeof x === 'string'
        ? x
        : x && typeof x === 'object'
          ? pick(x as Raw, 'name', 'title', 'id')
          : '',
    )
    .filter((x): x is string => Boolean(x))
}

function date(v: unknown): Date | undefined {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined
  const d = new Date(v)
  return isNaN(d.getTime()) ? undefined : d
}

export /** Finds the list of records in a CLI `data` payload, whichever key it uses. */
function findList(data: unknown, keys: string[]): Raw[] {
  if (Array.isArray(data)) return data as Raw[]
  if (!data || typeof data !== 'object') return []
  const obj = data as Raw
  for (const key of keys) {
    if (Array.isArray(obj[key])) return obj[key] as Raw[]
  }
  const firstArray = Object.values(obj).find(
    (v) => Array.isArray(v) && v.every((x) => x && typeof x === 'object'),
  )
  return (firstArray as Raw[]) ?? []
}

export function toCapture(raw: Raw): Capture | undefined {
  const inner = (raw.capture && typeof raw.capture === 'object' ? raw.capture : raw) as Raw
  const id = pick(inner, 'id', 'captureId', 'captureID')
  if (!id) return undefined

  const url = pick(inner, 'url', 'sourceURL', 'sourceUrl', 'canonicalURL', 'link')
  let domain = pick(inner, 'domain', 'hostName')
  if (!domain && url) {
    try {
      domain = new URL(url).hostname.replace(/^www\./, '')
    } catch {
      // not a URL
    }
  }

  const pinned = inner.pinned ?? inner.isPinned
  const snippet =
    pick(raw, 'snippet', 'excerpt') ??
    pick(inner, 'snippet', 'excerpt', 'description', 'summary', 'text')

  return {
    id,
    title: pick(inner, 'title', 'name') ?? domain ?? snippet?.slice(0, 80) ?? 'Untitled',
    type: pick(inner, 'type', 'kind') ?? 'capture',
    url,
    domain,
    snippet,
    tags: names(inner.tags),
    spaces: names(inner.spaces),
    pinned: pinned === true,
    triage: pick(inner, 'triage', 'triageStatus'),
    createdAt: date(inner.createdAt),
    updatedAt: date(inner.updatedAt),
    filePath: pick(inner, 'filePath', 'path'),
    thumbnail: pick(inner, 'thumbnail', 'thumbnailPath'),
  }
}

export function toSpace(raw: Raw): Space | undefined {
  const id = pick(raw, 'id', 'spaceId', 'spaceID')
  const name = pick(raw, 'name', 'title')
  return id && name ? { id, name } : undefined
}
