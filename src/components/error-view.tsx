import { Action, ActionPanel, Color, Icon, List, openExtensionPreferences } from '@raycast/api'
import { isLibraryBlocked, ResurfCLIError } from '../lib/cli'

const FULL_DISK_ACCESS_SETTINGS =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles'

/** The action that fixes the error, shown first. */
type Fix = 'searchInResurf' | 'openResurf' | 'preferences' | 'retry'

interface ErrorInfo {
  icon: Icon
  title: string
  description?: string
  fix: Fix
}

interface ErrorViewProps {
  error: Error
  onRetry: () => void
}

/** The CLI's own hints, plus a nudge to retry when it says that may help. */
function cliHints(error: Error): string[] {
  if (!(error instanceof ResurfCLIError)) return []
  return [...error.suggestions, ...(error.retryable ? ['Try again in a moment.'] : [])]
}

const join = (...lines: (string | undefined)[]) => lines.filter(Boolean).join('\n') || undefined

function describe(error: Error): ErrorInfo {
  const hints = cliHints(error)

  if (isLibraryBlocked(error)) {
    return {
      icon: Icon.Lock,
      title: "Can't read your Resurf library",
      description:
        'macOS keeps Raycast out of Resurf’s library unless Raycast has Full Disk Access. Search in Resurf instead, or turn on Full Disk Access for Raycast and reopen Raycast. Saving works either way.',
      fix: 'searchInResurf',
    }
  }

  switch (error instanceof ResurfCLIError ? error.code : undefined) {
    case 'vault_too_new':
      return {
        icon: Icon.Download,
        title: 'Update Resurf',
        description: join(
          'Your library was saved by a newer version of Resurf than this one. Update Resurf, then try again.',
          ...hints,
        ),
        fix: 'openResurf',
      }
    case 'ambiguous_vault':
      return {
        icon: Icon.HardDrive,
        title: 'More than one Resurf library found',
        description: join('Choose which one to use in the extension preferences.', ...hints),
        fix: 'preferences',
      }
    case 'license_gate':
      return {
        icon: Icon.Key,
        title: 'This needs a Resurf license',
        description: join('Open Resurf to check your license.', ...hints),
        fix: 'openResurf',
      }
    case 'sync_blocked':
      return {
        icon: Icon.ArrowClockwise,
        title: 'Resurf can’t sync right now',
        description: join('Open Resurf to see what’s blocking sync, then try again.', ...hints),
        fix: 'openResurf',
      }
    case 'cli_missing':
      return {
        icon: Icon.Warning,
        title: error.message,
        description: join(...hints),
        fix: 'preferences',
      }
    default:
      return { icon: Icon.Warning, title: error.message, description: join(...hints), fix: 'retry' }
  }
}

export function ErrorView({ error, onRetry }: ErrorViewProps) {
  const { icon, title, description, fix } = describe(error)

  const actions: Record<Fix, React.JSX.Element> = {
    searchInResurf: (
      <Action.Open
        key='search'
        title='Search in Resurf'
        icon={Icon.MagnifyingGlass}
        target='resurf://search'
      />
    ),
    retry: <Action key='retry' title='Try Again' icon={Icon.ArrowClockwise} onAction={onRetry} />,
    openResurf: (
      <Action.Open key='open' title='Open Resurf' icon={Icon.AppWindow} target='resurf://inbox' />
    ),
    preferences:
      fix === 'searchInResurf' ? (
        <Action.Open
          key='fda'
          title='Open Full Disk Access Settings'
          icon={Icon.Gear}
          target={FULL_DISK_ACCESS_SETTINGS}
        />
      ) : (
        <Action
          key='prefs'
          title='Open Extension Preferences'
          icon={Icon.Gear}
          onAction={openExtensionPreferences}
        />
      ),
  }

  // The fix first, then the rest in a stable order. "Search in Resurf" only helps when blocked.
  const order: Fix[] = ['retry', 'openResurf', 'preferences']
  const shown = [fix, ...order.filter((f) => f !== fix)]

  return (
    <List.EmptyView
      icon={{ source: icon, tintColor: Color.Orange }}
      title={title}
      description={description}
      actions={<ActionPanel>{shown.map((f) => actions[f])}</ActionPanel>}
    />
  )
}
