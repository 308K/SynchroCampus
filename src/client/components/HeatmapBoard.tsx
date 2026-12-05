// OKLCH 动态知觉热力图 + Liquid Glass 人员透视面板
import { useMemo, useState, type CSSProperties } from 'react'
import { Button, Glass } from 'glisse'
import { IconX } from '@tabler/icons-react'
import { SlotGrid } from './SlotGrid'
import { availabilityRatios, slotCensus } from '../lib/mask'
import { heatComponents, heatGradient, neutralHeat } from '../lib/oklch'
import { datesOf, slotsPerDay, slotLabel, totalSlots, type ParticipantDTO, type RoomDTO } from '../lib/room'
import { fmtDateLabel } from '../lib/temporal'
import { useThemeMode } from '../theme'

interface HeatmapBoardProps {
  room: RoomDTO
  participants: ParticipantDTO[]
  myNickname?: string
}

function NameBadges({
  names,
  tone,
  highlight,
}: {
  names: string[]
  tone: 'brand' | 'orange' | 'gray'
  highlight?: string
}) {
  return (
    <div className="sc-row" style={{ gap: 6, marginTop: 4 }}>
      {names.map((n) => (
        <span
          key={n}
          className={`sc-badge sc-badge--${tone}`}
          style={{ fontWeight: n === highlight ? 700 : 500 }}
        >
          {n}
        </span>
      ))}
    </div>
  )
}

export function HeatmapBoard({ room, participants, myNickname }: HeatmapBoardProps) {
  const { resolvedScheme } = useThemeMode()
  const dark = resolvedScheme === 'dark'
  const [active, setActive] = useState<number | null>(null)
  const spd = slotsPerDay(room)
  const days = datesOf(room)
  const R = useMemo(() => availabilityRatios(participants, totalSlots(room)), [participants, room])

  const cellStyle = (r: number): CSSProperties => {
    const comp = participants.length ? heatComponents(r, dark) : neutralHeat(dark)
    return { '--cell-l': String(comp.l), '--cell-c': String(comp.c), '--cell-h': String(comp.h) } as CSSProperties
  }

  const activeDetail = useMemo(() => {
    if (active == null || participants.length === 0) return null
    const di = Math.floor(active / spd)
    const s = active % spd
    const day = days[di]
    if (!day) return null
    return {
      label: `${fmtDateLabel(day)} ${slotLabel(room, s)}`,
      ratio: R[active] ?? 0,
      census: slotCensus(participants, active),
    }
  }, [active, participants, spd, days, room, R])

  return (
    <div className="sc-stack sc-stack--sm">
      <div>
        <SlotGrid
          room={room}
          renderCell={(_di, _s, maskIndex) => (
            <div
              className={`sc-cell heatmap-cell${active === maskIndex ? ' heatmap-cell--active' : ''}`}
              style={cellStyle(R[maskIndex] ?? 0)}
              onClick={() => setActive(active === maskIndex ? null : maskIndex)}
            />
          )}
        />
      </div>

      {activeDetail && (
        <Glass variant="regular" className="sc-glass-card--compact" style={{ borderRadius: 18 }}>
          <div className="sc-stack sc-stack--xs">
            <div className="sc-row sc-row--between sc-row--nowrap">
              <div className="sc-row" style={{ gap: 8 }}>
                <span className="sc-text-sm sc-fw-700">{activeDetail.label}</span>
                <span className="sc-badge sc-badge--brand sc-tabular">
                  综合空闲率{(activeDetail.ratio * 100).toFixed(0)}%
                </span>
              </div>
              <Button size="sm" icon={<IconX />} aria-label="关闭人员透视" onClick={() => setActive(null)} />
            </div>

            {activeDetail.census.available.length > 0 && (
              <div>
                <div className="sc-text-xs sc-fw-600" style={{ color: 'var(--sc-brand-text)' }}>
                  空闲（{activeDetail.census.available.length}）
                </div>
                <NameBadges names={activeDetail.census.available} tone="brand" highlight={myNickname} />
              </div>
            )}
            {activeDetail.census.tentative.length > 0 && (
              <div>
                <div className="sc-text-xs sc-fw-600" style={{ color: 'var(--sc-orange-text)' }}>
                  勉强（{activeDetail.census.tentative.length}）
                </div>
                <NameBadges names={activeDetail.census.tentative} tone="orange" highlight={myNickname} />
              </div>
            )}
            {activeDetail.census.busy.length > 0 && (
              <div>
                <div className="sc-text-xs sc-fw-600 sc-dimmed">
                  冲突（{activeDetail.census.busy.length}）
                </div>
                <NameBadges names={activeDetail.census.busy} tone="gray" highlight={myNickname} />
              </div>
            )}
          </div>
        </Glass>
      )}

      <div className="sc-row sc-row--between">
        <div className="sc-row" style={{ gap: 8 }}>
          <div style={{ width: 160, height: 12, borderRadius: 6, background: heatGradient(dark) }} />
          <span className="sc-text-xs sc-dimmed">无人空闲→全员有空（OKLCH色阶）</span>
        </div>
        <span className="sc-text-xs sc-dimmed">
          在场{participants.length}人，点击格子查看人员透视，每8秒自动同步
        </span>
      </div>
    </div>
  )
}
