import { Icon, List } from '@raycast/api'
import { TYPE_ICONS, typeLabel } from '../lib/capture-types'
import { Capture } from '../lib/types'

export function CaptureDetail({ capture }: { capture: Capture }) {
  const image = capture.thumbnail ?? (capture.type === 'image' ? capture.filePath : undefined)
  const markdown = [
    `## ${capture.title}`,
    image ? `![](${encodeURI(image.startsWith('/') ? `file://${image}` : image)})` : '',
    capture.snippet ?? '',
  ]
    .filter(Boolean)
    .join('\n\n')

  return (
    <List.Item.Detail
      markdown={markdown}
      metadata={
        <List.Item.Detail.Metadata>
          <List.Item.Detail.Metadata.Label
            title='Type'
            text={typeLabel(capture.type)}
            icon={TYPE_ICONS[capture.type]}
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
