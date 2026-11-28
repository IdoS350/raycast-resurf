import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { prefs } from './preferences'

const execFileAsync = promisify(execFile)

export interface NewCapture {
  url?: string
  content?: string
  title?: string
  tags?: string[]
  spaces?: string[]
  note?: string
  isPinned?: boolean
}

/** Builds a `resurf://new` link. See https://resurf.so/guides/share-menu */
export function buildNewCaptureURL(capture: NewCapture): string {
  const params = new URLSearchParams()
  const add = (key: string, value?: string) => {
    const trimmed = value?.trim()
    if (trimmed) params.set(key, trimmed)
  }

  add('url', capture.url)
  if (!capture.url?.trim()) add('content', capture.content)
  add('title', capture.title)
  add('tags', cleanList(capture.tags).join(','))
  add('spaces', cleanList(capture.spaces).join(','))
  add('note', capture.note)
  if (capture.isPinned !== undefined) params.set('isPinned', String(capture.isPinned))

  // URLSearchParams encodes spaces as "+"; use %20 so text survives any decoder.
  return `resurf://new?${params.toString().replace(/\+/g, '%20')}`
}

function cleanList(values?: string[]): string[] {
  return (values ?? []).map((v) => v.trim()).filter(Boolean)
}

export function parseTags(input: string): string[] {
  return cleanList(input.split(','))
}

interface OpenOptions {
  background?: boolean
}

/** Opens a resurf:// link with macOS `open`, optionally leaving Resurf in the background. */
export async function openResurfURL(url: string, options: OpenOptions = {}) {
  const background = options.background ?? prefs().openInBackground
  await execFileAsync('/usr/bin/open', background ? ['-g', url] : [url])
}

export async function saveCapture(capture: NewCapture) {
  if (!capture.url?.trim() && !capture.content?.trim()) {
    throw new Error('Nothing to save: add a link or some text')
  }
  await openResurfURL(buildNewCaptureURL(capture))
}

export function captureURL(id: string) {
  return `resurf://open/${encodeURIComponent(id)}`
}

export function isWebURL(text: string): boolean {
  const trimmed = text.trim()
  if (/\s/.test(trimmed)) return false
  try {
    const url = new URL(trimmed)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
