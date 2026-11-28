import { Action, ActionPanel, Icon, Keyboard } from '@raycast/api'
import { addComment, addTags, setPinned, setTriage } from '../lib/captures'
import { captureURL, openResurfURL, parseTags } from '../lib/links'
import type { CaptureItemProps } from './capture-item'
import { TextForm } from './text-form'

export function CaptureActions({
  capture,
  showDetail,
  onToggleDetail,
  onUpdate,
  triageChange,
  onRefresh,
}: CaptureItemProps) {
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
            onUpdate(
              capture.pinned ? 'Unpin' : 'Pin',
              () => setPinned(capture.id, !capture.pinned),
              (c) => ({ ...c, pinned: !c.pinned }),
            )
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
              onSubmit={(text) => {
                const tags = parseTags(text)
                return onUpdate(
                  'Add tags',
                  () => addTags(capture.id, tags),
                  (c) => ({ ...c, tags: [...new Set([...c.tags, ...tags])] }),
                )
              }}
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
              onSubmit={(text) => onUpdate('Add comment', () => addComment(capture.id, text))}
            />
          }
        />
        <Action
          title='Read Later'
          icon={Icon.Clock}
          shortcut={{ modifiers: ['cmd'], key: 'l' }}
          onAction={() =>
            onUpdate('Move to Later', () => setTriage(capture.id, 'later'), triageChange('later'))
          }
        />
        <Action
          title='Archive'
          icon={Icon.Box}
          shortcut={{ modifiers: ['cmd', 'shift'], key: 'a' }}
          onAction={() =>
            onUpdate('Archive', () => setTriage(capture.id, 'archived'), triageChange('archived'))
          }
        />
        <Action
          title='Move to Inbox'
          icon={Icon.Envelope}
          shortcut={{ modifiers: ['cmd'], key: 'i' }}
          onAction={() =>
            onUpdate('Move to Inbox', () => setTriage(capture.id, 'inbox'), triageChange('inbox'))
          }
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
          onAction={onRefresh}
        />
      </ActionPanel.Section>
    </ActionPanel>
  )
}
