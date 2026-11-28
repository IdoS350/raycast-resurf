import { execFile } from 'node:child_process'
import { access, constants } from 'node:fs/promises'
import { promisify } from 'node:util'
import { prefs } from './preferences'

const execFileAsync = promisify(execFile)

const DEFAULT_CLI_PATH = '/Applications/Resurf.app/Contents/Helpers/resurf'

export class ResurfCLIError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly suggestions: string[] = [],
  ) {
    super(message)
    this.name = 'ResurfCLIError'
  }
}

function cliPath(): string {
  return prefs().cliPath?.trim() || DEFAULT_CLI_PATH
}

interface CLIEnvelope<T> {
  ok: boolean
  data?: T
  error?: { code?: string; message?: string; suggestions?: string[] }
}

export interface RunOptions {
  signal?: AbortSignal
  /** Kill the CLI after this many milliseconds. */
  timeout?: number
}

/** Runs the resurf CLI with `--json` and returns the envelope's `data`. */
export async function runCLI<T = unknown>(args: string[], options: RunOptions = {}): Promise<T> {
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

  let stdout: string
  try {
    ;({ stdout } = await execFileAsync(path, fullArgs, {
      signal: options.signal,
      timeout: options.timeout,
      maxBuffer: 32 * 1024 * 1024,
    }))
  } catch (error) {
    // The CLI exits non-zero on errors but still prints the JSON envelope on stdout.
    const out = (error as { stdout?: string }).stdout
    if (!out) throw error
    stdout = out
  }

  let envelope: CLIEnvelope<T>
  try {
    envelope = JSON.parse(stdout)
  } catch {
    throw new ResurfCLIError("Couldn't read the Resurf CLI output")
  }
  if (!envelope.ok) {
    const e = envelope.error ?? {}
    throw new ResurfCLIError(e.message ?? 'Resurf CLI failed', e.code, e.suggestions)
  }
  return envelope.data as T
}
