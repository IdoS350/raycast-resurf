import { Action, ActionPanel, Color, Icon, List, openExtensionPreferences } from '@raycast/api'
import { isLibraryBlocked, ResurfCLIError } from '../lib/cli'

const FULL_DISK_ACCESS_SETTINGS =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles'

export function ErrorView({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const blocked = isLibraryBlocked(error)
  const suggestions = error instanceof ResurfCLIError ? error.suggestions : []
  const retryable = error instanceof ResurfCLIError && error.retryable
  return (
    <List.EmptyView
      icon={{ source: blocked ? Icon.Lock : Icon.Warning, tintColor: Color.Orange }}
      title={blocked ? "Can't read your Resurf library" : error.message}
      description={
        blocked
          ? 'macOS keeps Raycast out of Resurf’s library unless Raycast has Full Disk Access. Search in Resurf instead, or turn on Full Disk Access for Raycast and reopen Raycast. Saving works either way.'
          : [...suggestions, ...(retryable ? ['Try again in a moment.'] : [])].join('\n') ||
            undefined
      }
      actions={
        <ActionPanel>
          {blocked && (
            <Action.Open
              title='Search in Resurf'
              icon={Icon.MagnifyingGlass}
              target='resurf://search'
            />
          )}
          <Action title='Try Again' icon={Icon.ArrowClockwise} onAction={onRetry} />
          <Action.Open title='Open Resurf' icon={Icon.AppWindow} target='resurf://inbox' />
          {blocked ? (
            <Action.Open
              title='Open Full Disk Access Settings'
              icon={Icon.Gear}
              target={FULL_DISK_ACCESS_SETTINGS}
            />
          ) : (
            <Action
              title='Open Extension Preferences'
              icon={Icon.Gear}
              onAction={openExtensionPreferences}
            />
          )}
        </ActionPanel>
      }
    />
  )
}
