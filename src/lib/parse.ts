import { Capture, isTriageStatus, Space } from './types'

type Raw = Record<string, unknown>

const obj = (v: unknown): Raw | undefined =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : undefined

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)

const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => Boolean(str(x))) : []

function date(v: unknown): Date | undefined {
  if (typeof v !== 'string') return undefined
  const d = new Date(v)
  return isNaN(d.getTime()) ? undefined : d
}

export function itemsFromFindResult(data: unknown): Raw[] {
  const items = obj(data)?.items
  return Array.isArray(items) ? items.filter((x): x is Raw => Boolean(obj(x))) : []
}

export function noteFromGetResult(data: unknown): string | undefined {
  const [item] = itemsFromFindResult(data)
  return str(obj(obj(item?.capture)?.content)?.note)
}

export function toCapture(item: Raw): Capture | undefined {
  const capture = obj(item.capture)
  const id = str(capture?.id)
  if (!capture || !id) return undefined

  const source = obj(capture.source) ?? {}
  const url = str(source.url)
  const domain = str(source.domain)?.replace(/^www\./, '')
  const extractedDescription = str(obj(obj(obj(source.metadata)?.fields)?.description)?.value)
  const snippet = str(capture.tldr) ?? str(capture.description) ?? extractedDescription

  return {
    id,
    title: str(capture.title) ?? domain ?? snippet?.slice(0, 80) ?? 'Untitled',
    type: str(capture.type) ?? 'capture',
    url,
    domain,
    snippet,
    tags: strings(capture.tags),
    spaces: Array.isArray(item.spaces)
      ? item.spaces.map((s) => str(obj(s)?.name)).filter((s): s is string => Boolean(s))
      : [],
    pinned: capture.pinned === true,
    triage: isTriageStatus(capture.triage) ? capture.triage : undefined,
    createdAt: date(capture.createdAt),
    updatedAt: date(capture.updatedAt),
  }
}

export function toSpace(raw: unknown): Space | undefined {
  const o = obj(raw)
  const id = str(o?.id)
  const name = str(o?.name)

  if (!id || !name) return undefined

  return {
    id,
    name,
    color: str(o?.color),
    icon: str(o?.icon),
    sortOrder: num(o?.sortOrder),
    createdAt: date(o?.createdAt),
    updatedAt: date(o?.updatedAt),
  }
}

export function spacesFromListResult(data: unknown): Space[] {
  const list = Array.isArray(data) ? data : obj(data)?.spaces
  return Array.isArray(list) ? list.map(toSpace).filter((s): s is Space => Boolean(s)) : []
}
