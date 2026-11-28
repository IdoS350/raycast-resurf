import {
  Action,
  ActionPanel,
  Color,
  Form,
  Icon,
  Keyboard,
  List,
  showToast,
  Toast,
  useNavigation,
  openExtensionPreferences,
} from '@raycast/api'
import { showFailureToast, useCachedPromise, useCachedState } from '@raycast/utils'
import { useState } from 'react'
import {
  addComment,
  addTags,
  Capture,
  captureURL,
  findCaptures,
  FindOptions,
  openResurfURL,
  parseTags,
  ResurfCLIError,
  setPinned,
  setTriage,
} from './lib/resurf'

const TYPE_ICONS: Record<string, Icon> = {
  note: Icon.Document,
  quote: Icon.QuoteBlock,
  color: Icon.Swatch,
  link: Icon.Link,
  article: Icon.Book,
  product: Icon.Cart,
  pdf: Icon.BlankDocument,
  image: Icon.Image,
  video: Icon.Video,
  audio: Icon.Music,
  voiceNote: Icon.Microphone,
  file: Icon.Folder,
  social: Icon.Bubble,
}

const TYPES = [
  'note',
  'quote',
  'link',
  'article',
  'image',
  'pdf',
  'video',
  'audio',
  'voiceNote',
  'file',
  'product',
  'color',
]

const TYPE_LABELS: Record<string, string> = { voiceNote: 'Voice Note', pdf: 'PDF' }
const typeLabel = (t: string) => TYPE_LABELS[t] ?? t.charAt(0).toUpperCase() + t.slice(1)

function filterToOptions(filter: string): Omit<FindOptions, 'query'> {
  if (filter === 'inbox' || filter === 'later') return { triage: filter }
  if (filter === 'pinned') return { pinned: true }
  if (filter.startsWith('type:')) return { type: filter.slice(5) }
  return {}
}

export default function SearchCaptures() {
  const [searchText, setSearchText] = useState('')
  const [filter, setFilter] = useCachedState('filter', 'all')
  const [showDetail, setShowDetail] = useCachedState('show-detail', false)

  const { data, isLoading, error, revalidate } = useCachedPromise(
    (query: string, filter: string) => findCaptures({ query, ...filterToOptions(filter) }),
    [searchText, filter],
    { keepPreviousData: true, failureToastOptions: { title: "Couldn't search Resurf" } },
  )

  const captures = data ?? []

  return (
    <List
      isLoading={isLoading}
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
            {TYPES.map((t) => (
              <List.Dropdown.Item
                key={t}
                title={typeLabel(t)}
                value={`type:${t}`}
                icon={TYPE_ICONS[t]}
              />
            ))}
          </List.Dropdown.Section>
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
              onChange={revalidate}
            />
          ))}
        </>
      )}
    </List>
  )
}

function ErrorView({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const suggestions = error instanceof ResurfCLIError ? error.suggestions : []
  return (
    <List.EmptyView
      icon={{ source: Icon.Warning, tintColor: Color.Orange }}
      title={error.message}
      description={suggestions.join('\n') || undefined}
      actions={
        <ActionPanel>
          <Action title='Try Again' icon={Icon.ArrowClockwise} onAction={onRetry} />
          <Action
            title='Open Extension Preferences'
            icon={Icon.Gear}
            onAction={openExtensionPreferences}
          />
          <Action.Open title='Open Resurf' icon={Icon.AppWindow} target='resurf://inbox' />
        </ActionPanel>
      }
    />
  )
}

function CaptureItem(props: {
  capture: Capture
  showDetail: boolean
  onToggleDetail: () => void
  onChange: () => void
}) {
  const { capture, showDetail } = props

  const accessories: List.Item.Accessory[] = showDetail
    ? []
    : [
        ...(capture.pinned
          ? [{ icon: { source: Icon.Pin, tintColor: Color.Yellow }, tooltip: 'Pinned' }]
          : []),
        ...capture.tags.slice(0, 2).map((tag) => ({ tag: `#${tag}` })),
        ...(capture.createdAt
          ? [{ date: capture.createdAt, tooltip: `Saved ${capture.createdAt.toLocaleString()}` }]
          : []),
      ]

  return (
    <List.Item
      title={capture.title}
      subtitle={showDetail ? undefined : capture.domain}
      icon={{ source: TYPE_ICONS[capture.type] ?? Icon.Circle, tooltip: typeLabel(capture.type) }}
      keywords={[...capture.tags, ...capture.spaces]}
      accessories={accessories}
      detail={<CaptureDetail capture={capture} />}
      actions={<CaptureActions {...props} />}
    />
  )
}

function CaptureDetail({ capture }: { capture: Capture }) {
  const image = capture.thumbnail ?? (capture.type === 'image' ? capture.filePath : undefined)
  const markdown = [
    `## ${capture.title}`,
    image ? `![](${encodeURI(image.startsWith('/') ? `file://${image}` : image)})` : '',
    capture.snippet ?? '',
  ]
    .filter(Boolean)
    .join('\n\n')

  return (
    <List.Item.Detail
      markdown={markdown}
      metadata={
        <List.Item.Detail.Metadata>
          <List.Item.Detail.Metadata.Label
            title='Type'
            text={typeLabel(capture.type)}
            icon={TYPE_ICONS[capture.type]}
          />
          {capture.url && (
            <List.Item.Detail.Metadata.Link
              title='Link'
              text={capture.domain ?? capture.url}
              target={capture.url}
            />
          )}
          {capture.tags.length > 0 && (
            <List.Item.Detail.Metadata.TagList title='Tags'>
              {capture.tags.map((tag) => (
                <List.Item.Detail.Metadata.TagList.Item key={tag} text={tag} />
              ))}
            </List.Item.Detail.Metadata.TagList>
          )}
          {capture.spaces.length > 0 && (
            <List.Item.Detail.Metadata.Label title='Spaces' text={capture.spaces.join(', ')} />
          )}
          {capture.triage && (
            <List.Item.Detail.Metadata.Label title='Status' text={typeLabel(capture.triage)} />
          )}
          {capture.pinned && <List.Item.Detail.Metadata.Label title='Pinned' icon={Icon.Pin} />}
          <List.Item.Detail.Metadata.Separator />
          {capture.createdAt && (
            <List.Item.Detail.Metadata.Label
              title='Saved'
              text={capture.createdAt.toLocaleString()}
            />
          )}
          {capture.updatedAt && (
            <List.Item.Detail.Metadata.Label
              title='Updated'
              text={capture.updatedAt.toLocaleString()}
            />
          )}
        </List.Item.Detail.Metadata>
      }
    />
  )
}

function CaptureActions({
  capture,
  showDetail,
  onToggleDetail,
  onChange,
}: Parameters<typeof CaptureItem>[0]) {
  async function run(title: string, fn: () => Promise<unknown>) {
    const toast = await showToast({ style: Toast.Style.Animated, title: `${title}…` })
    try {
      await fn()
      toast.style = Toast.Style.Success
      toast.title = title
      onChange()
    } catch (error) {
      await showFailureToast(error, { title: `Couldn't ${title.toLowerCase()}` })
    }
  }

  const link = captureURL(capture.id)

  return (
    <ActionPanel title={capture.title}>
      <ActionPanel.Section>
        <Action
          title='Open in Resurf'
          icon={Icon.AppWindow}
          onAction={() => openResurfURL(link, { background: false })}
        />
        {capture.url && <Action.OpenInBrowser url={capture.url} />}
        {capture.filePath && <Action.Open title='Open File' target={capture.filePath} />}
        <Action
          title={showDetail ? 'Hide Details' : 'Show Details'}
          icon={Icon.Sidebar}
          shortcut={{ modifiers: ['cmd'], key: 'd' }}
          onAction={onToggleDetail}
        />
      </ActionPanel.Section>
      <ActionPanel.Section title='Organize'>
        <Action
          title={capture.pinned ? 'Unpin' : 'Pin'}
          icon={capture.pinned ? Icon.PinDisabled : Icon.Pin}
          shortcut={{ modifiers: ['cmd', 'shift'], key: 'p' }}
          onAction={() =>
            run(capture.pinned ? 'Unpin' : 'Pin', () => setPinned(capture.id, !capture.pinned))
          }
        />
        <Action.Push
          title='Add Tags'
          icon={Icon.Tag}
          shortcut={{ modifiers: ['cmd'], key: 't' }}
          target={
            <TextForm
              title='Add Tags'
              placeholder='tag1, tag2'
              capture={capture}
              onSubmit={(text) => run('Add tags', () => addTags(capture.id, parseTags(text)))}
            />
          }
        />
        <Action.Push
          title='Add Comment'
          icon={Icon.Bubble}
          shortcut={{ modifiers: ['cmd', 'shift'], key: 'n' }}
          target={
            <TextForm
              title='Add Comment'
              placeholder='Write a comment…'
              multiline
              capture={capture}
              onSubmit={(text) => run('Add comment', () => addComment(capture.id, text))}
            />
          }
        />
        <Action
          title='Read Later'
          icon={Icon.Clock}
          shortcut={{ modifiers: ['cmd'], key: 'l' }}
          onAction={() => run('Move to Later', () => setTriage(capture.id, 'later'))}
        />
        <Action
          title='Archive'
          icon={Icon.Box}
          shortcut={{ modifiers: ['cmd', 'shift'], key: 'a' }}
          onAction={() => run('Archive', () => setTriage(capture.id, 'archived'))}
        />
        <Action
          title='Move to Inbox'
          icon={Icon.Envelope}
          shortcut={{ modifiers: ['cmd'], key: 'i' }}
          onAction={() => run('Move to Inbox', () => setTriage(capture.id, 'inbox'))}
        />
      </ActionPanel.Section>
      <ActionPanel.Section title='Copy'>
        {capture.url && (
          <Action.CopyToClipboard
            title='Copy Link'
            content={capture.url}
            shortcut={Keyboard.Shortcut.Common.Copy}
          />
        )}
        <Action.CopyToClipboard
          title='Copy Resurf Link'
          content={link}
          shortcut={{ modifiers: ['cmd', 'shift'], key: '.' }}
        />
        {capture.url && (
          <Action.CopyToClipboard
            title='Copy as Markdown Link'
            content={`[${capture.title}](${capture.url})`}
            shortcut={{ modifiers: ['cmd', 'shift'], key: 'm' }}
          />
        )}
        <Action.CopyToClipboard title='Copy Capture ID' content={capture.id} />
      </ActionPanel.Section>
      <ActionPanel.Section>
        <Action
          title='Refresh'
          icon={Icon.ArrowClockwise}
          shortcut={Keyboard.Shortcut.Common.Refresh}
          onAction={onChange}
        />
      </ActionPanel.Section>
    </ActionPanel>
  )
}

function TextForm(props: {
  title: string
  placeholder: string
  multiline?: boolean
  capture: Capture
  onSubmit: (text: string) => Promise<void>
}) {
  const { pop } = useNavigation()
  const [error, setError] = useState<string>()
  const Field = props.multiline ? Form.TextArea : Form.TextField

  return (
    <Form
      navigationTitle={props.title}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={props.title}
            onSubmit={async ({ text }: { text: string }) => {
              if (!text.trim()) return setError('Required')
              pop()
              await props.onSubmit(text.trim())
            }}
          />
        </ActionPanel>
      }
    >
      <Form.Description title='Capture' text={props.capture.title} />
      <Field
        id='text'
        title={props.title.replace('Add ', '')}
        placeholder={props.placeholder}
        error={error}
        onChange={() => setError(undefined)}
        autoFocus
      />
    </Form>
  )
}
