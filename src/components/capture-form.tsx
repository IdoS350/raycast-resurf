import { Action, ActionPanel, Clipboard, Form, Icon, popToRoot, showHUD } from '@raycast/api'
import { showFailureToast, useForm, usePromise } from '@raycast/utils'
import { useEffect } from 'react'
import { isWebURL, listSpaces, parseTags, saveCapture } from '../lib/resurf'

interface Values {
  url: string
  content: string
  title: string
  tags: string
  spaces: string[]
  note: string
  isPinned: boolean
}

export function CaptureForm({ kind }: { kind: 'link' | 'note' }) {
  // Spaces need IDs, which only the CLI can list. If the CLI is unavailable the field is simply hidden.
  const { data: spaces } = usePromise(() => listSpaces().catch(() => []))

  const { handleSubmit, itemProps, setValue } = useForm<Values>({
    initialValues: {
      url: '',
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

  // Prefill the link from the clipboard.
  useEffect(() => {
    if (kind !== 'link') return
    Clipboard.readText().then((text) => {
      if (text && isWebURL(text)) setValue('url', text.trim())
    })
  }, [])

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
      {spaces && spaces.length > 0 && (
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
