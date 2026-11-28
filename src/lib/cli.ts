import { execFile } from 'node:child_process'
import { access, constants } from 'node:fs/promises'
import { promisify } from 'node:util'
import { prefs } from './preferences'

const execFileAsync = promisify(execFile)

const DEFAULT_CLI_PATH = '/Applications/Resurf.app/Contents/Helpers/resurf'

/**
 * Error codes the CLI returns when it can't read Resurf's library. When the error isn't retryable,
 * that's usually macOS blocking Raycast from Resurf's sandbox container: the CLI runs as Raycast's
 * child, so it only gets in when Raycast has Full Disk Access. A retryable one means the library is
 * busy, and trying again is the fix.
 */
const BLOCKED_CODES = new Set(['vault_unavailable', 'vault_invalid'])

export const isLibraryBlocked = (error: unknown) =>
  error instanceof ResurfCLIError &&
  !error.retryable &&
  Boolean(error.code && BLOCKED_CODES.has(error.code))

export class ResurfCLIError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly suggestions: string[] = [],
    readonly retryable = false,
  ) {
    super(message)
    this.name = 'ResurfCLIError'
  }
}

function cliPath(): string {
  return prefs().cliPath?.trim() || DEFAULT_CLI_PATH
}

export interface CLIPage {
  hasMore?: boolean
  nextCursor?: string
}

export interface CLIResult<T> {
  data: T
  page?: CLIPage
}

interface CLIError {
  code?: string
  message?: string
  suggestions?: string[]
  retryable?: boolean
}

interface CLISuccess<T> {
  ok: true
  data: T
  page?: CLIPage | null
}

interface CLIFailure {
  ok: false
  error: CLIError
}

type CLIEnvelope<T> = CLISuccess<T> | CLIFailure

export interface RunOptions {
  signal?: AbortSignal
  timeout?: number
}

/** What `execFile` rejects with: the child's output rides along on the error. */
interface ExecError {
  stdout?: string
}

async function runDirect(path: string, args: string[], options: RunOptions): Promise<string> {
  try {
    const { stdout } = await execFileAsync(path, args, {
      signal: options.signal,
      timeout: options.timeout,
      maxBuffer: 32 * 1024 * 1024,
    })
    return stdout
  } catch (error) {
    // The CLI exits non-zero on errors but still prints the JSON envelope on stdout.
    const out = (error as ExecError).stdout
    if (!out) throw error
    return out
  }
}

function parseEnvelope<T>(stdout: string): CLIResult<T> {
  let envelope: CLIEnvelope<T>
  try {
    envelope = JSON.parse(stdout)
  } catch {
    throw new ResurfCLIError("Couldn't read the Resurf CLI output")
  }
  if (!envelope.ok) {
    // The JSON isn't validated, so don't trust the error to be there.
    const e: CLIError = envelope.error ?? {}
    throw new ResurfCLIError(
      e.message ?? 'Resurf CLI failed',
      e.code,
      e.suggestions,
      e.retryable === true,
    )
  }
  return {
    data: envelope.data,
    page: envelope.page ?? undefined,
  }
}

export async function runCLI<T = unknown>(args: string[], options: RunOptions = {}): Promise<T> {
  return (await runCLIResult<T>(args, options)).data
}

export async function runCLIResult<T = unknown>(
  args: string[],
  options: RunOptions = {},
): Promise<CLIResult<T>> {
  const path = cliPath()
  const executable = await access(path, constants.X_OK).then(
    () => true,
    () => false,
  )
  if (!executable) {
    throw new ResurfCLIError(`Resurf CLI not found at ${path}`, 'cli_missing', [
      'Install Resurf, or set the CLI path in the extension preferences.',
    ])
  }

  const vault = prefs().vault?.trim()
  const fullArgs = [...args, '--json', '--non-interactive', ...(vault ? ['--vault', vault] : [])]
  return parseEnvelope<T>(await runDirect(path, fullArgs, options))
}
