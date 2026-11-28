import { Color, Icon, List } from '@raycast/api'
import { CaptureChange, UpdateCapture } from '../hooks/use-captures'
import { typeIcon, typeLabel } from '../lib/capture-types'
import { Capture, TriageStatus } from '../lib/types'
import { CaptureActions } from './capture-actions'
import { CaptureDetail } from './capture-detail'

export interface CaptureItemProps {
  capture: Capture
  showDetail: boolean
  onToggleDetail: () => void
  onUpdate: UpdateCapture
  triageChange: (triage: TriageStatus) => CaptureChange
  pinChange: (pinned: boolean) => CaptureChange
  onRefresh: () => void
}

export function CaptureItem(props: CaptureItemProps) {
  const { capture, showDetail } = props

  const accessories: List.Item.Accessory[] = showDetail
    ? []
    : [
        ...(capture.pinned
          ? [{ icon: { source: Icon.Pin, tintColor: Color.Yellow }, tooltip: 'Pinned' }]
          : []),
        ...capture.tags.slice(0, 2).map((tag) => ({ tag: `#${tag}` })),
        ...(capture.createdAt
          ? [{ date: capture.createdAt, tooltip: `Saved ${capture.createdAt.toLocaleString()}` }]
          : []),
      ]

  return (
    <List.Item
      title={capture.title}
      subtitle={showDetail ? undefined : capture.domain}
      icon={{ source: typeIcon(capture.type) ?? Icon.Circle, tooltip: typeLabel(capture.type) }}
      keywords={[...capture.tags, ...capture.spaces]}
      accessories={accessories}
      detail={<CaptureDetail capture={capture} />}
      actions={<CaptureActions {...props} />}
    />
  )
}
