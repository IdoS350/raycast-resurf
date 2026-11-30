import { Icon, List } from '@raycast/api'
import { useCachedPromise } from '@raycast/utils'
import { typeIcon, typeLabel } from '../lib/capture-types'
import { getNoteBody } from '../lib/captures'
import { escapeMarkdown, stripLeadingTitle, unembedImages } from '../lib/markdown'
import { Capture } from '../lib/types'

interface CaptureDetailProps {
  capture: Capture
  isVisible: boolean
}

export function CaptureDetail({ capture, isVisible }: CaptureDetailProps) {
  const { data: note, isLoading } = useCachedPromise(
    // The timestamp is only a cache key, so an edited note is fetched again.
    (...[id]: [string, number?]) => getNoteBody(id),
    [capture.id, capture.updatedAt?.getTime()],
    { execute: isVisible && capture.type === 'note' },
  )
  const title = escapeMarkdown(capture.title.replace(/\s+/g, ' '))
  const body = note
    ? unembedImages(stripLeadingTitle(note, capture.title))
    : escapeMarkdown(capture.snippet ?? '')
  const markdown = [`## ${title}`, body].filter(Boolean).join('\n\n')

  return (
    <List.Item.Detail
      isLoading={isVisible && capture.type === 'note' && isLoading}
      markdown={markdown}
      metadata={
        <List.Item.Detail.Metadata>
          <List.Item.Detail.Metadata.Label
            title='Type'
            text={typeLabel(capture.type)}
            icon={typeIcon(capture.type)}
          />
          {capture.url && (
            <List.Item.Detail.Metadata.Link
              title='Link'
              text={capture.domain ?? capture.url}
              target={capture.url}
            />
          )}
          {capture.tags.length > 0 && (
            <List.Item.Detail.Metadata.TagList title='Tags'>
              {capture.tags.map((tag) => (
                <List.Item.Detail.Metadata.TagList.Item key={tag} text={tag} />
              ))}
            </List.Item.Detail.Metadata.TagList>
          )}
          {capture.spaces.length > 0 && (
            <List.Item.Detail.Metadata.Label title='Spaces' text={capture.spaces.join(', ')} />
          )}
          {capture.triage && (
            <List.Item.Detail.Metadata.Label title='Status' text={typeLabel(capture.triage)} />
          )}
          {capture.pinned && <List.Item.Detail.Metadata.Label title='Pinned' icon={Icon.Pin} />}
          <List.Item.Detail.Metadata.Separator />
          {capture.createdAt && (
            <List.Item.Detail.Metadata.Label
              title='Saved'
              text={capture.createdAt.toLocaleString()}
            />
          )}
          {capture.updatedAt && (
            <List.Item.Detail.Metadata.Label
              title='Updated'
              text={capture.updatedAt.toLocaleString()}
            />
          )}
        </List.Item.Detail.Metadata>
      }
    />
  )
}
