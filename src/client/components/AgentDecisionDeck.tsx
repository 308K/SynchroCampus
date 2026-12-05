// 智能体决策甲板：Top-3 最优排程窗口 + 解释性加扣分指标 + 房主采纳（Glisse Glass + Progress + Button）
import { useMemo } from 'react'
import { Button, Glass, Progress } from 'glisse'
import { IconCrown, IconMedal, IconMedal2, IconSparkles, IconTrophy } from '@tabler/icons-react'
import { computeTopWindows, scoreBreakdownText, windowTags } from '../lib/scheduler'
import { windowRange, type ParticipantDTO, type RoomDTO, type ScoredWindow } from '../lib/room'
import { fmtDateFull } from '../lib/temporal'

const RANK_ICONS = [IconTrophy, IconMedal2, IconMedal] as const

interface AgentDecisionDeckProps {
  room: RoomDTO
  participants: ParticipantDTO[]
  isOwner: boolean
  finalizedJson: string | null
  onFinalize: (w: ScoredWindow) => void
  finalizing: ScoredWindow | null
}

function mapTagTone(color: string): string {
  switch (color) {
    case 'brand':
    case 'pink':
    case 'violet':
      return 'brand'
    case 'green':
    case 'teal':
      return 'green'
    case 'orange':
    case 'yellow':
      return 'orange'
    case 'red':
      return 'red'
    case 'grape':
      return 'grape'
    default:
      return 'gray'
  }
}

function AttendanceRing({ ratio }: { ratio: number }) {
  const pct = Math.round(ratio * 100)
  const r = 34
  const c = 2 * Math.PI * r
  const offset = c * (1 - Math.min(Math.max(ratio, 0), 1))
  return (
    <div className="sc-ring" aria-label={`平均到场率${pct}%`}>
      <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--sc-border)" strokeWidth="7" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="var(--lg-fill)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="sc-ring-label">{pct}%</span>
    </div>
  )
}

export function AgentDecisionDeck({
  room,
  participants,
  isOwner,
  finalizedJson,
  onFinalize,
  finalizing,
}: AgentDecisionDeckProps) {
  const windows = useMemo(() => computeTopWindows(room, participants, 3), [room, participants])

  if (participants.length === 0) {
    return (
      <Glass variant="regular" className="sc-glass-card" style={{ borderRadius: 22 }}>
        <div className="sc-stack sc-stack--xs">
          <div className="sc-fw-700">等待群体时空数据</div>
          <div className="sc-text-sm sc-dimmed">
            目前还没有人提交时间偏好。先在「我的时间」标签页涂抹你的空闲时段，或点击顶部「注入Mock数据」一键生成多方冲突演示。
          </div>
        </div>
      </Glass>
    )
  }

  return (
    <div className="sc-stack">
      <div className="sc-row" style={{ gap: 8 }}>
        <IconSparkles size={18} style={{ color: 'var(--sc-brand-accent)', flexShrink: 0 }} />
        <span className="sc-text-sm sc-dimmed">
          端侧启发式约束规划已遍历全部候选窗口（到场率×100/餐时−25/夜间−40/连续性+8），以下为全局最优Top 3：
        </span>
      </div>
      <div className="sc-grid-3">
        {windows.map((w, i) => {
          const range = windowRange(room, w.dayIndex, w.startSlot, w.slotCount)
          const tags = windowTags(w, i)
          const RankIcon = RANK_ICONS[i] ?? IconMedal
          const payload = {
            date: range.date.toString(),
            startTime: range.startTime,
            endTime: range.endTime,
          }
          const adopted = finalizedJson != null && finalizedJson === JSON.stringify(payload)
          const busy = finalizing != null && finalizing.dayIndex === w.dayIndex && finalizing.startSlot === w.startSlot
          return (
            <Glass
              key={`${w.dayIndex}-${w.startSlot}`}
              variant="regular"
              tint={i === 0 ? 'rgba(221, 170, 204, 0.16)' : undefined}
              className="sc-glass-card"
              style={{ borderRadius: 22 }}
            >
              <div className="sc-stack sc-stack--sm" style={{ height: '100%' }}>
                <div className="sc-row sc-row--between sc-row--nowrap">
                  <div className="sc-row sc-row--nowrap" style={{ gap: 6 }}>
                    <RankIcon
                      size={18}
                      style={{ color: i === 0 ? 'var(--sc-brand-accent)' : 'var(--sc-dimmed)', flexShrink: 0 }}
                    />
                    <span className="sc-text-lg sc-fw-700">{fmtDateFull(range.date)}</span>
                  </div>
                  {adopted && <span className="sc-badge sc-badge--brand-filled">已采纳</span>}
                </div>

                <div className="sc-text-xl sc-fw-700 sc-tabular">
                  {range.startTime}–{range.endTime}
                </div>

                <div className="sc-row" style={{ gap: 6 }}>
                  {tags.map((tag) => (
                    <span key={tag.label} className={`sc-badge sc-badge--${mapTagTone(tag.color)}`}>
                      {tag.label}
                    </span>
                  ))}
                </div>

                <div className="sc-row sc-row--nowrap" style={{ gap: 12, marginTop: 'auto' }}>
                  <AttendanceRing ratio={w.avgR} />
                  <div className="sc-stack sc-stack--xs" style={{ flex: 1 }}>
                    <span className="sc-text-xs sc-dimmed">平均到场率{Math.round(w.avgR * 100)}%</span>
                    <Progress aria-label={`方案${i + 1}平均到场率`} value={w.avgR} />
                    <span className="sc-text-xs sc-dimmed">{scoreBreakdownText(w)}</span>
                  </div>
                </div>

                {isOwner && finalizedJson == null && (
                  <Button
                    icon={<IconCrown />}
                    variant={i === 0 ? 'filled' : 'glass'}
                    loading={busy}
                    onClick={() => onFinalize(w)}
                    style={{ width: '100%' }}
                  >
                    采纳此方案
                  </Button>
                )}
              </div>
            </Glass>
          )
        })}
      </div>
      {!isOwner && finalizedJson == null && (
        <div className="sc-text-xs sc-dimmed" style={{ textAlign: 'center' }}>
          推荐方案由房间所有者确认定案；当前你以参与者身份查看。
        </div>
      )}
    </div>
  )
}
