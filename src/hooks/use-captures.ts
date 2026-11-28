import { showToast, Toast } from '@raycast/api'
import { showFailureToast, useCachedPromise } from '@raycast/utils'
import { useRef } from 'react'
import { findCaptures } from '../lib/captures'
import { Capture, FindOptions, TriageStatus } from '../lib/types'

/** Updates a capture in the list; return null to drop it from the list. */
export type CaptureChange = (capture: Capture) => Capture | null

export type UpdateCapture = (
  title: string,
  action: () => Promise<unknown>,
  change?: CaptureChange,
) => Promise<void>

interface PageRequest {
  cursor?: string
}

function filterToOptions(filter: string): Omit<FindOptions, 'query'> {
  if (filter === 'inbox' || filter === 'later') return { triage: filter }
  if (filter === 'pinned') return { pinned: true }
  if (filter.startsWith('type:')) return { type: filter.slice('type:'.length) }
  if (filter.startsWith('space:')) return { space: filter.slice('space:'.length) }
  return {}
}

export function useCaptures(searchText: string, filter: string) {
  const abortable = useRef<AbortController>(null)

  const { data, isLoading, error, revalidate, mutate, pagination } = useCachedPromise(
    (query: string, filter: string) =>
      async ({ cursor }: PageRequest) => {
        const page = await findCaptures(
          { query, ...filterToOptions(filter) },
          cursor,
          abortable.current?.signal,
        )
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
      // Errors are shown in the list's empty view, with suggestions and actions; no toast.
      onError: () => {},
    },
  )

  /** `change` is applied right away, then revalidated, and rolled back if `action` fails. */
  async function updateCapture(
    id: string,
    ...[title, action, change]: Parameters<UpdateCapture>
  ): Promise<void> {
    const toast = await showToast({ style: Toast.Style.Animated, title: `${title}…` })
    try {
      await mutate(action(), {
        optimisticUpdate: change
          ? (list) => (list ?? []).flatMap((c) => (c.id === id ? (change(c) ?? []) : [c]))
          : undefined,
        shouldRevalidateAfter: Boolean(change),
      })
      toast.style = Toast.Style.Success
      toast.title = title
    } catch (error) {
      await showFailureToast(error, { title: `Couldn't ${title.toLowerCase()}` })
    }
  }

  // Leaving a triage filter's state removes the capture from that filtered list.
  const triageChange =
    (triage: TriageStatus): CaptureChange =>
    (c) =>
      (filter === 'inbox' || filter === 'later') && triage !== filter ? null : { ...c, triage }

  // Unpinning removes the capture from the Pinned list.
  const pinChange =
    (pinned: boolean): CaptureChange =>
    (c) =>
      filter === 'pinned' && !pinned ? null : { ...c, pinned }

  return {
    captures: data ?? [],
    isLoading,
    error,
    revalidate,
    pagination,
    updateCapture,
    triageChange,
    pinChange,
  }
}
