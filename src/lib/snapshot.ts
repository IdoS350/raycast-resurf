// Resurf keeps a summary of the library (Spaces and tags) in its app-group folder for its share
// extension. Unlike the library itself, macOS lets any app read it, so it works without permissions.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { toSpace } from './parse'
import { Space } from './types'

const SNAPSHOT_PATH = join(
  homedir(),
  'Library/Group Containers/group.so.resurf.app/vault-snapshot.json',
)

export interface VaultSnapshot {
  spaces: Space[]
  tags: string[]
  recentSpaceIds: string[]
  recentTags: string[]
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && Boolean(x.trim())) : []

/** Reads the snapshot of the app's current library; throws if it's missing or unreadable. */
export async function readVaultSnapshot(): Promise<VaultSnapshot> {
  const raw = JSON.parse(await readFile(SNAPSHOT_PATH, 'utf8')) as Record<string, unknown>
  return {
    spaces: Array.isArray(raw.spaces)
      ? raw.spaces.map(toSpace).filter((s): s is Space => Boolean(s))
      : [],
    tags: strings(raw.tags),
    recentSpaceIds: strings(raw.recentSpaceIds),
    recentTags: strings(raw.recentTags),
  }
}
