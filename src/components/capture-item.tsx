import { Color, Icon, List } from '@raycast/api'
import { CaptureChange, UpdateCapture } from '../hooks/use-captures'
import { typeIcon, typeLabel } from '../lib/capture-types'
import { Capture, TriageStatus } from '../lib/types'
import { CaptureActions } from './capture-actions'
import { CaptureDetail } from './capture-detail'

export interface CaptureItemProps {
  capture: Capture
  showDetail: boolean
  isSelected: boolean
  onToggleDetail: () => void
  onUpdate: UpdateCapture
  triageChange: (triage: TriageStatus) => CaptureChange
  pinChange: (pinned: boolean) => CaptureChange
  onRefresh: () => void
}

function accessoriesFor({ pinned, tags, createdAt }: Capture) {
  const accessories: List.Item.Accessory[] = tags.slice(0, 2).map((tag) => ({ tag: `#${tag}` }))

  if (pinned) {
    accessories.unshift({ icon: { source: Icon.Pin, tintColor: Color.Yellow }, tooltip: 'Pinned' })
  }
  if (createdAt) {
    accessories.push({ date: createdAt, tooltip: `Saved ${createdAt.toLocaleString()}` })
  }

  return accessories
}

export function CaptureItem(props: CaptureItemProps) {
  const { capture, showDetail, isSelected } = props

  return (
    <List.Item
      id={capture.id}
      title={capture.title}
      subtitle={showDetail ? undefined : capture.domain}
      icon={{ source: typeIcon(capture.type) ?? Icon.Circle, tooltip: typeLabel(capture.type) }}
      keywords={[...capture.tags, ...capture.spaces]}
      accessories={showDetail ? [] : accessoriesFor(capture)}
      detail={<CaptureDetail capture={capture} isVisible={showDetail && isSelected} />}
      actions={<CaptureActions {...props} />}
    />
  )
}
