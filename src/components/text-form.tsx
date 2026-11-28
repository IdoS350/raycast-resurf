import { Action, ActionPanel, Form, useNavigation } from '@raycast/api'
import { useState } from 'react'
import { Capture } from '../lib/types'

interface TextFormProps {
  title: string
  placeholder: string
  multiline?: boolean
  capture: Capture
  onSubmit: (text: string) => Promise<void>
}

interface TextFormValues {
  text: string
}

/** A one-field form for adding text (tags, a comment) to a capture. */
export function TextForm(props: TextFormProps) {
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
            onSubmit={async ({ text }: TextFormValues) => {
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
