import { Icon, List } from '@raycast/api'
import { useCachedPromise, useCachedState } from '@raycast/utils'
import { useEffect, useState } from 'react'
import { CaptureItem } from './components/capture-item'
import { ErrorView } from './components/error-view'
import { useCaptures } from './hooks/use-captures'
import { FILTER_TYPES, TYPE_ICONS, typeLabel } from './lib/capture-types'
import { listSpaces } from './lib/captures'
import { Space } from './lib/types'

/** Spaces for the filter; if they can't be listed, the section is just left out. */
const loadSpaces = (): Promise<Space[]> => listSpaces().catch(() => [])

export default function SearchCaptures() {
  const [searchText, setSearchText] = useState('')
  const [filter, setFilter] = useCachedState('filter', 'all')
  const [showDetail, setShowDetail] = useCachedState('show-detail', false)

  const { data: spaces, isLoading: spacesLoading } = useCachedPromise(loadSpaces, [])

  // A remembered Space filter whose Space is gone falls back to everything.
  useEffect(() => {
    if (spacesLoading || !filter.startsWith('space:')) return
    if (!spaces?.some((s) => `space:${s.id}` === filter)) setFilter('all')
  }, [spaces, spacesLoading, filter])

  const {
    captures,
    isLoading,
    error,
    revalidate,
    pagination,
    updateCapture,
    triageChange,
    pinChange,
  } = useCaptures(searchText, filter)

  return (
    <List
      isLoading={isLoading}
      pagination={pagination}
      onSearchTextChange={setSearchText}
      throttle
      searchBarPlaceholder='Search Resurf by words or meaning…'
      isShowingDetail={showDetail && captures.length > 0}
      searchBarAccessory={
        <List.Dropdown tooltip='Filter' value={filter} onChange={setFilter}>
          <List.Dropdown.Item title='All Captures' value='all' icon={Icon.Tray} />
          <List.Dropdown.Item title='Inbox' value='inbox' icon={Icon.Envelope} />
          <List.Dropdown.Item title='Later' value='later' icon={Icon.Clock} />
          <List.Dropdown.Item title='Pinned' value='pinned' icon={Icon.Pin} />
          <List.Dropdown.Section title='Type'>
            {FILTER_TYPES.map((t) => (
              <List.Dropdown.Item
                key={t}
                title={typeLabel(t)}
                value={`type:${t}`}
                icon={TYPE_ICONS[t]}
              />
            ))}
          </List.Dropdown.Section>
          {spaces && spaces.length > 0 && (
            <List.Dropdown.Section title='Space'>
              {spaces.map((space) => (
                <List.Dropdown.Item
                  key={space.id}
                  title={space.name}
                  value={`space:${space.id}`}
                  icon={Icon.Folder}
                />
              ))}
            </List.Dropdown.Section>
          )}
        </List.Dropdown>
      }
    >
      {error ? (
        <ErrorView error={error} onRetry={revalidate} />
      ) : (
        <>
          <List.EmptyView
            icon={Icon.MagnifyingGlass}
            title={searchText ? 'No Matching Captures' : 'No Captures'}
            description={
              searchText
                ? 'Try other words or another filter.'
                : 'Save something to Resurf to see it here.'
            }
          />
          {captures.map((capture) => (
            <CaptureItem
              key={capture.id}
              capture={capture}
              showDetail={showDetail}
              onToggleDetail={() => setShowDetail((v) => !v)}
              onUpdate={(...args) => updateCapture(capture.id, ...args)}
              triageChange={triageChange}
              pinChange={pinChange}
              onRefresh={revalidate}
            />
          ))}
        </>
      )}
    </List>
  )
}
