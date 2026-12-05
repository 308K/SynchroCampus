// 定案面板：.ics 日历导出 + Markdown 通告一键复制（Glisse Button）
import { useState } from 'react'
import { Button } from 'glisse'
import { IconCalendarDown, IconCheck, IconClipboardText } from '@tabler/icons-react'
import { buildIcs, downloadIcs } from '../lib/ics'
import { buildNoticeMarkdown, copyText } from '../lib/notice'
import { Temporal, fmtDateFull } from '../lib/temporal'
import type { FinalizedSlot, ParticipantDTO, RoomDTO } from '../lib/room'

interface FinalizedPanelProps {
  room: RoomDTO
  slot: FinalizedSlot
  participants: ParticipantDTO[]
  inviteLink: string
}

export function FinalizedPanel({ room, slot, participants, inviteLink }: FinalizedPanelProps) {
  const [copied, setCopied] = useState(false)
  const date = Temporal.PlainDate.from(slot.date)
  const names = participants.map((p) => p.nickname)
  const icsContent = buildIcs({
    uid: `${room.id}-${slot.date}-${slot.startTime.replace(':', '')}@synchrocampus`,
    title: room.title,
    description: `由「序时SynchroCampus」群体日程自协同智能体定案，参与人：${names.join('、')}，房间：${inviteLink}`,
    date: slot.date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    alarmMinutes: 15,
  })
  const notice = buildNoticeMarkdown(room, slot, names)

  const handleCopy = async () => {
    const ok = await copyText(notice)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="sc-stack sc-stack--sm">
      <div className="sc-row sc-row--between sc-row--nowrap">
        <div className="sc-stack sc-stack--xs" style={{ gap: 2 }}>
          <div className="sc-text-lg sc-fw-700 sc-tabular">
            {fmtDateFull(date)}·{slot.startTime}–{slot.endTime}
          </div>
          <div className="sc-text-xs sc-dimmed">时区Asia/Shanghai，内置提前15分钟提醒</div>
        </div>
        <span className="sc-badge sc-badge--brand">{room.durationMinutes}分钟</span>
      </div>
      <div className="sc-row">
        <Button
          variant="filled"
          icon={<IconCalendarDown />}
          onClick={() => downloadIcs(`synchrocampus-${room.id}.ics`, icsContent)}
        >
          下载日历（.ics）
        </Button>
        <Button
          icon={copied ? <IconCheck /> : <IconClipboardText />}
          onClick={() => void handleCopy()}
        >
          {copied ? '已复制' : '复制群通告'}
        </Button>
      </div>
      <div className="sc-text-xs sc-dimmed">
        .ics为RFC 5545标准格式，点击即可唤起Apple Calendar、Google Calendar、华为/小米日历；通告文本可直接粘贴至微信或QQ群。
      </div>
    </div>
  )
}
