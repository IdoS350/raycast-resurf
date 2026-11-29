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

// `change` is replayed on every render, so it must be idempotent.
interface Edit {
  change: CaptureChange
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

const leaveErrorsToEmptyView = () => {}

export function useCaptures(searchText: string, filter: string) {
  const abortable = useRef<AbortController>(null)
  const clock = useRef(0)
  const firstPageStartedAt = useRef(0)

  const [edits, setEdits] = useState<ReadonlyMap<string, readonly Edit[]>>(new Map())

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
        setEdits((prev) => {
          const next = new Map<string, readonly Edit[]>()
          let dropped = false
          for (const [id, list] of prev) {
            const kept = list.filter((e) => e.settledAt === undefined || e.settledAt > startedAt)
            if (kept.length < list.length) dropped = true
            if (kept.length > 0) next.set(id, kept)
          }
          return dropped ? next : prev
        })
      },
      onError: leaveErrorsToEmptyView,
    },
  )

  const captures = (data ?? []).flatMap((c) => {
    const shown = (edits.get(c.id) ?? []).reduce<Capture | null>(
      (capture, edit) => capture && edit.change(capture),
      c,
    )
    return shown ?? []
  })

  // Changes are kept locally, not via `mutate`: with paging, `useCachedPromise` only applies
  // optimistic updates to the first page, and revalidating would collapse the list to it.
  async function updateCapture(
    id: string,
    title: string,
    action: () => Promise<unknown>,
    change?: CaptureChange,
  ): Promise<void> {
    const mine: Edit | undefined = change && { change }

    const replaceMine = (next?: Edit) =>
      setEdits((prev) => {
        const list = (prev.get(id) ?? []).flatMap((e) => (e === mine ? (next ?? []) : [e]))
        const map = new Map(prev)
        if (list.length > 0) map.set(id, list)
        else map.delete(id)
        return map
      })

    if (mine) setEdits((prev) => new Map(prev).set(id, [...(prev.get(id) ?? []), mine]))

    const toast = showToast({ style: Toast.Style.Animated, title: `${title}…` })
    try {
      await action()
      if (mine) replaceMine({ ...mine, settledAt: ++clock.current })
      const shownToast = await toast
      shownToast.style = Toast.Style.Success
      shownToast.title = title
    } catch (error) {
      if (mine) replaceMine()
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
