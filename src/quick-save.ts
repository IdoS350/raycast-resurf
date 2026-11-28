import { Clipboard, getSelectedText, LaunchProps, showHUD } from '@raycast/api'
import { showFailureToast } from '@raycast/utils'
import { isWebURL, saveCapture } from './lib/links'

interface ResolvedText {
  text: string
  source: 'selection' | 'clipboard' | null
}

async function readSelectedText(): Promise<string | undefined> {
  try {
    return (await getSelectedText()).trim() || undefined
  } catch {
    return undefined
  }
}

async function resolveText(argument?: string): Promise<ResolvedText | undefined> {
  if (argument?.trim()) return { text: argument.trim(), source: null }
  const selected = await readSelectedText()
  if (selected) return { text: selected, source: 'selection' }
  const clipboard = (await Clipboard.readText())?.trim()
  if (clipboard) return { text: clipboard, source: 'clipboard' }
}

export default async function QuickSave(props: LaunchProps<{ arguments: Arguments.QuickSave }>) {
  try {
    const resolved = await resolveText(props.arguments.text)
    if (!resolved) {
      await showHUD('Nothing to save: no text, selection, or clipboard')
      return
    }

    const isLink = isWebURL(resolved.text)
    await saveCapture(isLink ? { url: resolved.text } : { content: resolved.text })

    const what = isLink ? 'Link' : 'Note'
    await showHUD(
      resolved.source
        ? `${what} from ${resolved.source} saved to Resurf`
        : `${what} saved to Resurf`,
    )
  } catch (error) {
    await showFailureToast(error, { title: "Couldn't save to Resurf" })
  }
}
