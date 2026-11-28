import { Action, ActionPanel, Color, Icon, List, openExtensionPreferences } from '@raycast/api'
import { ResurfCLIError } from '../lib/cli'

export function ErrorView({ error, onRetry }: { error: Error; onRetry: () => void }) {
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
