import { runCLI, runCLIResult, RunOptions } from './cli'
import { itemsFromFindResult, noteFromGetResult, spacesFromListResult, toCapture } from './parse'
import { Capture, FindOptions, Space, TriageStatus } from './types'

export interface CapturePage {
  captures: Capture[]
  hasMore: boolean
  cursor?: string
}

export async function findCaptures(
  options: FindOptions,
  cursor?: string,
  signal?: AbortSignal,
): Promise<CapturePage> {
  const args = ['find']
  if (options.query?.trim()) args.push(options.query.trim())
  if (options.type) args.push('--type', options.type)
  if (options.triage) args.push('--triage', options.triage)
  if (options.space) args.push('--space', options.space)
  if (options.pinned) args.push('--pinned')
  args.push('--limit', String(options.limit ?? 50))
  if (cursor) args.push('--cursor', cursor)

  const { data, page } = await runCLIResult(args, { signal })

  return {
    captures: itemsFromFindResult(data)
      .map(toCapture)
      .filter((c): c is Capture => Boolean(c)),
    hasMore: Boolean(page?.hasMore && page.nextCursor),
    cursor: page?.nextCursor,
  }
}

export async function getNoteBody(id: string): Promise<string> {
  return noteFromGetResult(await runCLI(['capture', 'get', id, '--include', 'content'])) ?? ''
}

export async function listSpaces(options: RunOptions = {}): Promise<Space[]> {
  return spacesFromListResult(await runCLI(['space', 'list'], options))
}

export async function setPinned(id: string, pinned: boolean) {
  await runCLI(['capture', pinned ? 'pin' : 'unpin', id])
}

export async function setTriage(id: string, triage: TriageStatus) {
  await runCLI(['capture', 'update', id, '--triage', triage])
}

export async function addComment(id: string, text: string) {
  await runCLI(['comment', 'add', id, '--text', text])
}

export async function addTags(id: string, tags: string[]) {
  const args = ['capture', 'update', id]
  for (const tag of tags) args.push('--add-tag', tag)
  await runCLI(args)
}
