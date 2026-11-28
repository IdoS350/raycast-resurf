import { showToast, Toast } from '@raycast/api'
import { showFailureToast, useCachedPromise } from '@raycast/utils'
import { useRef, useState } from 'react'
import { findCaptures } from '../lib/captures'
import { Capture, FindOptions, TriageStatus } from '../lib/types'

export type CaptureChange = (capture: Capture) => Capture | null

export type UpdateCapture = (
  title: string,
  action: () => Promise<unknown>,
  change?: CaptureChange,
) => Promise<void>

interface PageRequest {
  cursor?: string
}

interface Override {
  capture: Capture | null
  settledAt?: number
}

type TriageFilter = NonNullable<FindOptions['triage']>

const isTriageFilter = (filter: string): filter is TriageFilter =>
  filter === 'inbox' || filter === 'later'

function filterToOptions(filter: string): Omit<FindOptions, 'query'> {
  if (isTriageFilter(filter)) return { triage: filter }
  if (filter === 'pinned') return { pinned: true }
  if (filter.startsWith('type:')) return { type: filter.slice('type:'.length) }
  if (filter.startsWith('space:')) return { space: filter.slice('space:'.length) }
  return {}
}

export function useCaptures(searchText: string, filter: string) {
  const abortable = useRef<AbortController>(null)
  const [overrides, setOverrides] = useState<ReadonlyMap<string, Override>>(new Map())
  const clock = useRef(0)
  const firstPageStartedAt = useRef(0)

  const { data, isLoading, error, revalidate, pagination } = useCachedPromise(
    (query: string, filter: string) =>
      async ({ cursor }: PageRequest) => {
        const startedAt = ++clock.current
        const page = await findCaptures(
          { query, ...filterToOptions(filter) },
          cursor,
          abortable.current?.signal,
        )
        if (!cursor) firstPageStartedAt.current = startedAt
        return {
          data: page.captures,
          hasMore: page.hasMore,
          cursor: page.cursor,
        }
      },
    [searchText, filter],
    {
      keepPreviousData: true,
      abortable,
      onData: (_, page) => {
        // Later pages append to the earlier, older data, so only a first page can clear changes.
        if (page?.page !== 0) return
        const startedAt = firstPageStartedAt.current
        setOverrides((prev) => {
          const kept = [...prev].filter(
            ([, o]) => o.settledAt === undefined || o.settledAt > startedAt,
          )
          return kept.length === prev.size ? prev : new Map(kept)
        })
      },
      // Errors are shown in the list's empty view, with suggestions and actions; no toast.
      onError: () => {},
    },
  )

  const captures = (data ?? []).flatMap((c) => {
    const override = overrides.get(c.id)
    return override ? (override.capture ?? []) : [c]
  })

  // Changes are kept locally, not via `mutate`: with paging, `useCachedPromise` only applies
  // optimistic updates to the first page, and revalidating would collapse the list to it.
  async function updateCapture(
    id: string,
    title: string,
    action: () => Promise<unknown>,
    change?: CaptureChange,
  ): Promise<void> {
    const current = captures.find((c) => c.id === id)
    const mine: Override | undefined = change && current ? { capture: change(current) } : undefined
    const before = overrides.get(id)
    if (mine) setOverrides((prev) => new Map(prev).set(id, mine))

    const replaceMine = (next?: Override) =>
      setOverrides((prev) => {
        if (prev.get(id) !== mine) return prev
        const map = new Map(prev)
        if (next) map.set(id, next)
        else map.delete(id)
        return map
      })

    const toast = showToast({ style: Toast.Style.Animated, title: `${title}…` })
    try {
      await action()
      if (mine) replaceMine({ ...mine, settledAt: ++clock.current })
      Object.assign(await toast, { style: Toast.Style.Success, title })
    } catch (error) {
      if (mine) replaceMine(before)
      await toast
      await showFailureToast(error, { title: `Couldn't ${title.toLowerCase()}` })
    }
  }

  const triageChange =
    (triage: TriageStatus): CaptureChange =>
    (c) =>
      isTriageFilter(filter) && triage !== filter ? null : { ...c, triage }

  const pinChange =
    (pinned: boolean): CaptureChange =>
    (c) =>
      filter === 'pinned' && !pinned ? null : { ...c, pinned }

  return {
    captures,
    isLoading,
    error,
    revalidate,
    pagination,
    updateCapture,
    triageChange,
    pinChange,
  }
}
