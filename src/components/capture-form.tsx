import { Action, ActionPanel, Clipboard, Form, Icon, popToRoot, showHUD } from '@raycast/api'
import { showFailureToast, useForm, usePromise } from '@raycast/utils'
import { listSpaces } from '../lib/captures'
import { isWebURL, parseTags, saveCapture } from '../lib/links'
import { Space } from '../lib/types'

interface Values {
  url: string
  content: string
  title: string
  tags: string
  spaces: string[]
  note: string
  isPinned: boolean
}

type Kind = 'link' | 'note'

/** Loads everything the form starts with, so it renders once, complete, with nothing shifting in later. */
async function loadInitialData(kind: Kind): Promise<{ url: string; spaces: Space[] }> {
  const [clipboard, spaces] = await Promise.all([
    kind === 'link' ? Clipboard.readText() : undefined,
    // Spaces need IDs. If neither Resurf's snapshot nor the CLI has them, the field is hidden.
    listSpaces({ timeout: 2000 }).catch(() => []),
  ])
  return { url: clipboard && isWebURL(clipboard) ? clipboard.trim() : '', spaces }
}

export function CaptureForm({ kind }: { kind: Kind }) {
  const { data } = usePromise(loadInitialData, [kind])
  if (!data) return <Form isLoading />
  return <CaptureFormFields kind={kind} initialURL={data.url} spaces={data.spaces} />
}

function CaptureFormFields({
  kind,
  initialURL,
  spaces,
}: {
  kind: Kind
  initialURL: string
  spaces: Space[]
}) {
  const { handleSubmit, itemProps } = useForm<Values>({
    initialValues: {
      url: initialURL,
      content: '',
      title: '',
      tags: '',
      spaces: [],
      note: '',
      isPinned: false,
    },
    validation: {
      url: (v) => {
        if (kind !== 'link') return
        if (!v?.trim()) return 'Required'
        if (!isWebURL(v)) return 'Enter a full http(s) link'
      },
      content: (v) => (kind === 'note' && !v?.trim() ? 'Required' : undefined),
    },
    async onSubmit(values) {
      try {
        await saveCapture({
          url: kind === 'link' ? values.url : undefined,
          content: kind === 'note' ? values.content : undefined,
          title: values.title,
          tags: parseTags(values.tags),
          spaces: values.spaces,
          note: values.note,
          isPinned: values.isPinned || undefined,
        })
        await showHUD(kind === 'link' ? 'Link saved to Resurf' : 'Note saved to Resurf')
        await popToRoot()
      } catch (error) {
        await showFailureToast(error, { title: "Couldn't save to Resurf" })
      }
    },
  })

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={kind === 'link' ? 'Save Link' : 'Save Note'}
            icon={Icon.SaveDocument}
            onSubmit={handleSubmit}
          />
        </ActionPanel>
      }
    >
      {kind === 'link' ? (
        <Form.TextField title='Link' placeholder='https://…' autoFocus {...itemProps.url} />
      ) : (
        <Form.TextArea
          title='Note'
          placeholder='Write something…'
          enableMarkdown
          autoFocus
          {...itemProps.content}
        />
      )}
      <Form.TextField title='Title' placeholder='Optional' {...itemProps.title} />
      <Form.TextField
        title='Tags'
        placeholder='reading, later'
        info='Comma-separated'
        {...itemProps.tags}
      />
      {spaces.length > 0 && (
        <Form.TagPicker title='Spaces' {...itemProps.spaces}>
          {spaces.map((space) => (
            <Form.TagPicker.Item key={space.id} value={space.id} title={space.name} />
          ))}
        </Form.TagPicker>
      )}
      {kind === 'link' && (
        <Form.TextArea
          title='Comment'
          placeholder='Optional comment on the capture'
          {...itemProps.note}
        />
      )}
      <Form.Checkbox label='Pin' {...itemProps.isPinned} />
    </Form>
  )
}
