import { runCLI, RunOptions } from './cli'
import { findList, toCapture, toSpace } from './parse'
import { Capture, FindOptions, Space } from './types'

export async function findCaptures(options: FindOptions, signal?: AbortSignal): Promise<Capture[]> {
  const args = ['find']
  if (options.query?.trim()) args.push(options.query.trim())
  if (options.type) args.push('--type', options.type)
  if (options.triage) args.push('--triage', options.triage)
  if (options.pinned) args.push('--pinned')
  args.push('--limit', String(options.limit ?? 50), '--compact')

  const data = await runCLI(args, { signal })
  return findList(data, ['captures', 'results', 'items', 'hits'])
    .map(toCapture)
    .filter((c): c is Capture => Boolean(c))
}

export async function listSpaces(options: RunOptions = {}): Promise<Space[]> {
  const data = await runCLI(['space', 'list'], options)
  return findList(data, ['spaces', 'items'])
    .map(toSpace)
    .filter((s): s is Space => Boolean(s))
}

export async function setPinned(id: string, pinned: boolean) {
  await runCLI(['capture', pinned ? 'pin' : 'unpin', id])
}

export async function setTriage(id: string, triage: 'inbox' | 'later' | 'archived') {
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
