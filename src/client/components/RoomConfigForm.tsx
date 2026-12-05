// 房间创建配置：标题 / 日期范围（Temporal）/ 每日窗口 / 会议时长（Glisse Input + Slider）
import { useState } from 'react'
import { Button, Input, Slider } from 'glisse'
import { api, unwrap, ApiError } from '../api/client'
import { MAX_ROOM_DAYS, type RoomDTO } from '../lib/room'
import { dateRange, todayISO } from '../lib/temporal'
import { toast } from './Toast'

interface RoomConfigFormProps {
  onCreated: (room: RoomDTO) => void
}

export function RoomConfigForm({ onCreated }: RoomConfigFormProps) {
  const minDate = todayISO()
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState(60)
  const [startDate, setStartDate] = useState(minDate)
  const [endDate, setEndDate] = useState(minDate)
  const [startHour, setStartHour] = useState(8)
  const [endHour, setEndHour] = useState(22)
  const [submitting, setSubmitting] = useState(false)

  const handleStartHourChange = (next: number) => {
    setStartHour(next)
    if (next >= endHour) setEndHour(Math.min(24, next + 1))
  }

  const handleEndHourChange = (next: number) => {
    setEndHour(next)
    if (next <= startHour) setStartHour(Math.max(0, next - 1))
  }

  const handleSubmit = async () => {
    if (title.trim().length < 2) {
      toast.show({ tone: 'danger', message: '请填写至少2个字符的房间标题。' })
      return
    }
    if (!startDate || !endDate) {
      toast.show({ tone: 'danger', message: '请选择日期范围。' })
      return
    }
    if (startDate > endDate) {
      toast.show({ tone: 'danger', message: '起始日期不能晚于结束日期。' })
      return
    }
    const days = dateRange(startDate, endDate).length
    if (days > MAX_ROOM_DAYS) {
      toast.show({ tone: 'danger', message: `日期跨度最多${MAX_ROOM_DAYS}天（当前${days}天）。` })
      return
    }
    if (endHour - startHour < 1 || duration > (endHour - startHour) * 60) {
      toast.show({ tone: 'danger', message: '会议时长超出每日排程窗口，请扩大窗口或缩短时长。' })
      return
    }
    setSubmitting(true)
    try {
      const data = await unwrap(
        await api.rooms.post({
          title: title.trim(),
          durationMinutes: duration,
          startDate,
          endDate,
          startHour,
          endHour,
        }),
      )
      toast.show({ tone: 'brand', message: `房间「${data.room.title}」已创建` })
      onCreated(data.room)
    } catch (err) {
      toast.show({
        tone: 'danger',
        message: err instanceof ApiError ? err.message : '创建失败，请稍后重试。',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="sc-stack">
      <div className="sc-field">
        <label className="sc-label" htmlFor="sc-room-title">
          房间标题
        </label>
        <Input
          id="sc-room-title"
          placeholder="例如：软件工程大作业每周例会"
          value={title}
          onValueChange={setTitle}
          maxLength={50}
          clearable
        />
      </div>

      <div className="sc-grid-equal-2">
        <div className="sc-field">
          <label className="sc-label" htmlFor="sc-start-date">
            起始日期
          </label>
          <Input
            id="sc-start-date"
            type="date"
            min={minDate}
            value={startDate}
            onValueChange={(v) => {
              setStartDate(v)
              if (v && endDate && v > endDate) setEndDate(v)
            }}
          />
        </div>
        <div className="sc-field">
          <label className="sc-label" htmlFor="sc-end-date">
            结束日期
          </label>
          <Input
            id="sc-end-date"
            type="date"
            min={startDate || minDate}
            value={endDate}
            onValueChange={setEndDate}
          />
        </div>
      </div>
      <div className="sc-text-xs sc-dimmed">
        横轴将按Temporal.PlainDate展开为离散日期列（最多{MAX_ROOM_DAYS}天）
      </div>

      <div className="sc-grid-equal-2">
        <div className="sc-field">
          <div className="sc-label">
            <span>每日开始时间</span>
            <span className="sc-badge sc-badge--brand sc-tabular">{startHour}:00</span>
          </div>
          <Slider
            aria-label="每日开始时间"
            min={0}
            max={23}
            step={1}
            value={startHour}
            onValueChange={handleStartHourChange}
          />
        </div>
        <div className="sc-field">
          <div className="sc-label">
            <span>每日结束时间</span>
            <span className="sc-badge sc-badge--brand sc-tabular">{endHour}:00</span>
          </div>
          <Slider
            aria-label="每日结束时间"
            min={1}
            max={24}
            step={1}
            value={endHour}
            onValueChange={handleEndHourChange}
          />
        </div>
      </div>
      <div className="sc-text-xs sc-dimmed">
        每日排程窗口{startHour}:00–{endHour}:00，纵轴按30分钟粒度离散化为槽位（Slot）
      </div>

      <div className="sc-field">
        <div className="sc-label">
          <span>会议时长</span>
          <span className="sc-badge sc-badge--brand sc-tabular">{duration}分钟</span>
        </div>
        <Slider
          aria-label="会议时长"
          min={30}
          max={240}
          step={30}
          value={duration}
          onValueChange={setDuration}
        />
        <div className="sc-slider-ticks">
          <span>30分</span>
          <span>1时</span>
          <span>2时</span>
          <span>3时</span>
          <span>4时</span>
        </div>
      </div>

      <div className="sc-row sc-row--end">
        <Button variant="filled" loading={submitting} onClick={() => void handleSubmit()}>
          创建协同房间
        </Button>
      </div>
    </div>
  )
}
