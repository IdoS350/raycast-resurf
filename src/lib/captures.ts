import { runCLI, runCLIResult, RunOptions } from './cli'
import { findItems, spaceList, toCapture } from './parse'
import { prefs } from './preferences'
import { readVaultSnapshot } from './snapshot'
import { Capture, FindOptions, Space } from './types'

export interface CapturePage {
  captures: Capture[]
  hasMore: boolean
  cursor?: string
}

/**
 * Finds one page of captures. The CLI may return fewer than `limit` to keep pages small; pass the
 * returned `cursor` to get the next page.
 */
export async function findCaptures(
  options: FindOptions,
  cursor?: string,
  signal?: AbortSignal,
): Promise<CapturePage> {
  const args = ['find']
  if (options.query?.trim()) args.push(options.query.trim())
  if (options.type) args.push('--type', options.type)
  if (options.triage) args.push('--triage', options.triage)
  if (options.pinned) args.push('--pinned')
  // Not --compact: the full output adds the description and AI summary used as the snippet.
  args.push('--limit', String(options.limit ?? 50))
  if (cursor) args.push('--cursor', cursor)

  const { data, page } = await runCLIResult(args, { signal })
  return {
    captures: findItems(data)
      .map(toCapture)
      .filter((c): c is Capture => Boolean(c)),
    hasMore: Boolean(page?.hasMore && page.nextCursor),
    cursor: page?.nextCursor,
  }
}

/**
 * Lists Spaces, recently used first. Reads Resurf's snapshot, which needs no permissions; falls
 * back to the CLI when it's missing or a different library is chosen in the preferences.
 */
export async function listSpaces(options: RunOptions = {}): Promise<Space[]> {
  if (!prefs().vault?.trim()) {
    const snapshot = await readVaultSnapshot().catch(() => undefined)
    if (snapshot?.spaces.length) {
      const recent = (s: Space) => {
        const i = snapshot.recentSpaceIds.indexOf(s.id)
        return i === -1 ? Infinity : i
      }
      return [...snapshot.spaces].sort((a, b) => recent(a) - recent(b))
    }
  }
  return spaceList(await runCLI(['space', 'list'], options))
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
