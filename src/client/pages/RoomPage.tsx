// 房间页：涂抹 / 热力图 / 决策建议三标签 + 定案导出闭环（Glisse Glass / SegmentedControl / Dialog / Sheet）
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Dialog, Glass, Input, SegmentedControl, Sheet, Spinner } from 'glisse'
import confetti from 'canvas-confetti'
import {
  IconArrowLeft,
  IconCalendar,
  IconClock,
  IconDoorExit,
  IconFlask,
  IconHourglass,
  IconLock,
  IconRefresh,
  IconTrash,
  IconUsers,
} from '@tabler/icons-react'
import { api, unwrap, ApiError, tokenStore } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AgentDecisionDeck } from '../components/AgentDecisionDeck'
import { FinalizedPanel } from '../components/FinalizedPanel'
import { HeatmapBoard } from '../components/HeatmapBoard'
import { SharePopover } from '../components/SharePopover'
import { TimeSlotPainter } from '../components/TimeSlotPainter'
import { toast } from '../components/Toast'
import { nicknameStore } from '../config'
import {
  DEMO_ROOM_ID,
  DEMO_USER_ID,
  finalizeDemo,
  injectDemoMock,
  leaveDemo,
  loadDemoRoom,
  resetDemo,
  saveDemoAvailability,
} from '../lib/demo'
import { emptyMask, maskToNumbers, numbersToMask } from '../lib/mask'
import { MOCK_NAMES, generateMockMask } from '../lib/mock'
import {
  daysOf,
  parseFinalized,
  totalSlots,
  windowRange,
  type ParticipantDTO,
  type RoomDTO,
  type ScoredWindow,
} from '../lib/room'

interface RoomPageProps {
  id: string
  navigate: (to: string) => void
}

interface RoomData {
  room: RoomDTO
  participants: ParticipantDTO[]
  isOwner: boolean
}

const CONFETTI_COLORS = ['#ddaacc', '#c07cad', '#9a5489', '#f3e4ee']

function celebrate() {
  confetti({ particleCount: 130, spread: 100, origin: { y: 0.72 }, colors: CONFETTI_COLORS })
  setTimeout(
    () => confetti({ particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.8 }, colors: CONFETTI_COLORS }),
    180,
  )
  setTimeout(
    () => confetti({ particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.8 }, colors: CONFETTI_COLORS }),
    330,
  )
}

export function RoomPage({ id, navigate }: RoomPageProps) {
  const { user } = useAuth()
  const [data, setData] = useState<RoomData | null>(null)
  const [notFound, setNotFound] = useState<string | null>(null)
  const [nickname, setNickname] = useState(() => nicknameStore.get())
  const [mask, setMask] = useState<number[] | null>(null)
  const [activeTab, setActiveTab] = useState('paint')
  const [saving, setSaving] = useState(false)
  const [injecting, setInjecting] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [finalizing, setFinalizing] = useState<ScoredWindow | null>(null)
  const [confirmAction, setConfirmAction] = useState<'delete' | 'leave' | null>(null)
  const [acting, setActing] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const maskInitRef = useRef(false)

  const isDemoRoom = id === DEMO_ROOM_ID

  const applyDemoData = (userId: string | null) => {
    const d = loadDemoRoom(userId)
    setData({ room: d.room, participants: d.participants, isOwner: d.isOwner })
    setNotFound(null)
  }

  const fetchRoom = useCallback(
    async (silent = false) => {
      if (isDemoRoom) return
      try {
        const res = await unwrap(await api.rooms({ id }).get())
        setData({ room: res.room as RoomDTO, participants: res.participants, isOwner: res.isOwner })
        setNotFound(null)
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 404) setNotFound(err.message)
          else if (err.status === 401) tokenStore.clear()
          else if (!silent) toast.show({ tone: 'danger', message: err.message })
        } else if (!silent) {
          toast.show({ tone: 'danger', message: '房间数据同步失败' })
        }
      }
    },
    [id, isDemoRoom],
  )

  useEffect(() => {
    maskInitRef.current = false
    setMask(null)
    setData(null)
    void fetchRoom()
  }, [id, fetchRoom])

  useEffect(() => {
    if (isDemoRoom) applyDemoData(user?.id ?? null)
  }, [id, isDemoRoom, user])

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchRoom(true)
    }, 8000)
    return () => clearInterval(timer)
  }, [fetchRoom])

  useEffect(() => {
    if (!data || mask !== null || maskInitRef.current) return
    const mine =
      data.participants.find((p) => p.isSelf) ??
      data.participants.find((p) => p.nickname === nickname.trim() && !p.isSelf && nickname.trim() !== '')
    if (mine) {
      setMask(maskToNumbers(mine.availabilityMask))
      if (!nickname) setNickname(mine.nickname)
    } else {
      setMask(emptyMask(totalSlots(data.room)))
    }
    maskInitRef.current = true
  }, [data, mask, nickname])

  const finalized = useMemo(() => parseFinalized(data?.room.finalizedSlot), [data?.room.finalizedSlot])

  const handleSave = async () => {
    if (!data || !mask) return
    const name = nickname.trim() || user?.username || '匿名同学'
    setSaving(true)
    try {
      if (isDemoRoom) {
        saveDemoAvailability(user?.id ?? null, name, numbersToMask(mask))
        applyDemoData(user?.id ?? null)
      } else {
        await unwrap(
          await api.rooms({ id: data.room.id }).availability.post({
            nickname: name,
            availabilityMask: numbersToMask(mask),
          }),
        )
        await fetchRoom(true)
      }
      nicknameStore.set(name)
      toast.show({ tone: 'brand', message: '时间偏好已提交，全员热力图已同步' })
    } catch (err) {
      toast.show({ tone: 'danger', message: err instanceof ApiError ? err.message : '提交失败' })
    } finally {
      setSaving(false)
    }
  }

  const handleInjectMock = async () => {
    if (!data) return
    setInjecting(true)
    try {
      if (isDemoRoom) {
        injectDemoMock()
        applyDemoData(user?.id ?? null)
      } else {
        for (const name of MOCK_NAMES) {
          await unwrap(
            await api.rooms({ id: data.room.id }).availability.post({
              nickname: name,
              availabilityMask: generateMockMask(data.room, `${data.room.id}:${name}`),
            }),
          )
        }
        await fetchRoom(true)
      }
      toast.show({ tone: 'brand', message: `已注入${MOCK_NAMES.length}位模拟参与者的冲突日程` })
    } catch (err) {
      toast.show({ tone: 'danger', message: err instanceof ApiError ? err.message : 'Mock注入失败' })
    } finally {
      setInjecting(false)
    }
  }

  const handleResetDemo = async () => {
    if (!data) return
    setResetting(true)
    try {
      if (isDemoRoom) {
        resetDemo()
        maskInitRef.current = false
        setMask(null)
        applyDemoData(user?.id ?? null)
      } else {
        await unwrap(await api.demo.reset.post())
        maskInitRef.current = false
        setMask(null)
        await fetchRoom(true)
      }
      toast.show({ tone: 'brand', message: '演示数据已重置为初始示例状态' })
    } catch (err) {
      toast.show({ tone: 'danger', message: err instanceof ApiError ? err.message : '重置失败' })
    } finally {
      setResetting(false)
    }
  }

  const isParticipant =
    data?.participants.some((p) => p.isSelf) ||
    (Boolean(nickname.trim()) && Boolean(data?.participants.some((p) => !p.isSelf && p.nickname === nickname.trim())))

  const handleDeleteRoom = async () => {
    if (!data) return
    setActing(true)
    try {
      await unwrap(await api.rooms({ id: data.room.id }).delete())
      toast.show({ tone: 'brand', message: `房间「${data.room.title}」已删除` })
      setConfirmAction(null)
      navigate('/')
    } catch (err) {
      toast.show({ tone: 'danger', message: err instanceof ApiError ? err.message : '删除失败' })
    } finally {
      setActing(false)
    }
  }

  const handleLeaveRoom = async () => {
    if (!data) return
    setActing(true)
    try {
      if (isDemoRoom) {
        leaveDemo(user?.id ?? null, (nickname.trim() || user?.username || '').slice(0, 20))
      } else {
        await unwrap(
          await api.rooms({ id: data.room.id }).leave.post(
            user ? {} : { nickname: nickname.trim().slice(0, 20) || undefined },
          ),
        )
      }
      toast.show({ tone: 'brand', message: `已退出「${data.room.title}」` })
      setConfirmAction(null)
      maskInitRef.current = false
      setMask(null)
      navigate('/')
    } catch (err) {
      toast.show({ tone: 'danger', message: err instanceof ApiError ? err.message : '退出失败' })
    } finally {
      setActing(false)
    }
  }

  const handleFinalize = async (w: ScoredWindow) => {
    if (!data) return
    const range = windowRange(data.room, w.dayIndex, w.startSlot, w.slotCount)
    const selectedSlot = JSON.stringify({
      date: range.date.toString(),
      startTime: range.startTime,
      endTime: range.endTime,
    })
    setFinalizing(w)
    try {
      if (isDemoRoom) {
        finalizeDemo(selectedSlot)
        applyDemoData(user?.id ?? null)
      } else {
        await unwrap(await api.rooms({ id: data.room.id }).finalize.post({ selectedSlot }))
        await fetchRoom(true)
      }
      celebrate()
      setSheetOpen(true)
    } catch (err) {
      toast.show({ tone: 'danger', message: err instanceof ApiError ? err.message : '定案失败' })
    } finally {
      setFinalizing(null)
    }
  }

  if (notFound) {
    return (
      <div className="sc-container" style={{ maxWidth: 640, paddingBlock: 32 }}>
        <Glass variant="regular" className="sc-glass-card" style={{ borderRadius: 22 }}>
          <div className="sc-stack">
            <div className="sc-alert sc-alert--danger">
              <div>
                <div className="sc-fw-700">房间不存在</div>
                <div>{notFound}</div>
              </div>
            </div>
            <div>
              <Button icon={<IconArrowLeft />} onClick={() => navigate('/')}>
                返回首页
              </Button>
            </div>
          </div>
        </Glass>
      </div>
    )
  }

  if (!data || !mask) {
    return (
      <div className="sc-row" style={{ justifyContent: 'center', paddingBlock: 64 }}>
        <Spinner aria-label="正在加载房间时空配置" />
        <span className="sc-text-sm sc-dimmed">正在加载房间时空配置…</span>
      </div>
    )
  }

  const { room, participants, isOwner } = data
  const isDemo = user?.id === DEMO_USER_ID
  const inviteLink = `${window.location.origin}/#/room/${room.id}`
  const myNickname = nickname.trim() || user?.username
  const dateSpan = `${room.startDate}~${room.endDate}（${daysOf(room)}天）`

  return (
    <div className="sc-container sc-container--wide sc-stack">
      <div className="sc-row sc-row--between" style={{ alignItems: 'flex-start' }}>
        <div className="sc-row">
          <Button size="sm" icon={<IconArrowLeft />} onClick={() => navigate('/')}>
            首页
          </Button>
          <h1 className="sc-room-title">{room.title}</h1>
          {isDemo && <span className="sc-badge sc-badge--grape">演示会话</span>}
          {finalized ? (
            <span className="sc-badge sc-badge--brand">
              <IconLock size={12} />
              已定案
            </span>
          ) : (
            <span className="sc-badge sc-badge--green">协同中</span>
          )}
        </div>
        <div className="sc-row">
          {isDemo && (
            <Button icon={<IconRefresh />} loading={resetting} onClick={() => void handleResetDemo()}>
              重置演示
            </Button>
          )}
          {!finalized && (
            <Button icon={<IconFlask />} loading={injecting} onClick={() => void handleInjectMock()}>
              注入Mock数据
            </Button>
          )}
          {isOwner && !isDemo && (
            <Button destructive icon={<IconTrash />} onClick={() => setConfirmAction('delete')}>
              删除房间
            </Button>
          )}
          {!isOwner && isParticipant && (
            <Button destructive icon={<IconDoorExit />} onClick={() => setConfirmAction('leave')}>
              退出房间
            </Button>
          )}
          <SharePopover roomId={room.id} />
        </div>
      </div>

      <Dialog
        open={confirmAction != null}
        onOpenChange={(o) => {
          if (!o) setConfirmAction(null)
        }}
        title={confirmAction === 'delete' ? '删除房间' : '退出房间'}
        description={
          confirmAction === 'delete'
            ? `将永久删除「${room.title}」及全部${participants.length}位参与者的时间数据，不可恢复。确认删除？`
            : `退出后你的时间偏好将从「${room.title}」移除，可重新加入。确认退出？`
        }
        actions={
          <>
            <Button onClick={() => setConfirmAction(null)}>取消</Button>
            <Button
              destructive
              loading={acting}
              onClick={() => void (confirmAction === 'delete' ? handleDeleteRoom() : handleLeaveRoom())}
            >
              {confirmAction === 'delete' ? '永久删除' : '确认退出'}
            </Button>
          </>
        }
      />

      <Glass variant="regular" className="sc-glass-card--compact" style={{ borderRadius: 18 }}>
        <div className="sc-row" style={{ gap: 18 }}>
          <span className="sc-row sc-row--nowrap sc-text-sm sc-dimmed" style={{ gap: 6 }}>
            <IconCalendar size={15} />
            {dateSpan}
          </span>
          <span className="sc-row sc-row--nowrap sc-text-sm sc-dimmed" style={{ gap: 6 }}>
            <IconClock size={15} />
            每日{room.startHour}:00–{room.endHour}:00
          </span>
          <span className="sc-row sc-row--nowrap sc-text-sm sc-dimmed" style={{ gap: 6 }}>
            <IconHourglass size={15} />
            时长{room.durationMinutes}分钟
          </span>
          <span className="sc-row sc-row--nowrap sc-text-sm sc-dimmed" style={{ gap: 6 }}>
            <IconUsers size={15} />
            {participants.length}人已提交
          </span>
          {isOwner && !isDemo && (
            <span className="sc-text-sm sc-fw-600" style={{ color: 'var(--sc-brand-accent)' }}>
              你是房主
            </span>
          )}
        </div>
      </Glass>

      {finalized && (
        <Glass
          variant="regular"
          tint="rgba(221, 170, 204, 0.16)"
          className="sc-glass-card"
          style={{ borderRadius: 22 }}
        >
          <div className="sc-stack sc-stack--sm">
            <div className="sc-row sc-row--between">
              <div className="sc-row sc-fw-700" style={{ gap: 6 }}>
                <IconLock size={15} />
                定案时段
              </div>
              {isOwner && (
                <Button size="sm" onClick={() => setSheetOpen(true)}>
                  查看导出
                </Button>
              )}
            </div>
            <FinalizedPanel room={room} slot={finalized} participants={participants} inviteLink={inviteLink} />
          </div>
        </Glass>
      )}

      <div className="sc-stack">
        <div>
          <SegmentedControl
            aria-label="房间视图"
            value={activeTab}
            onValueChange={setActiveTab}
            items={[
              { value: 'paint', label: '我的时间' },
              { value: 'heat', label: '全员热力图' },
              { value: 'agent', label: '决策建议' },
            ]}
          />
        </div>

        {activeTab === 'paint' && (
          <Glass variant="regular" className="sc-glass-card" style={{ borderRadius: 22 }}>
            <div className="sc-stack">
              {finalized && (
                <div className="sc-alert sc-alert--brand">
                  <IconLock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>房间已定案锁定，时间矩阵仅供回看。</span>
                </div>
              )}
              <div className="sc-row sc-row--align-end">
                <div className="sc-field" style={{ width: 220 }}>
                  <label className="sc-label" htmlFor="sc-my-nickname">
                    我的昵称
                  </label>
                  <Input
                    id="sc-my-nickname"
                    placeholder="展示在热力图与名单中"
                    value={nickname}
                    onValueChange={setNickname}
                    maxLength={20}
                  />
                </div>
                <Button
                  variant="filled"
                  loading={saving}
                  disabled={finalized != null}
                  onClick={() => void handleSave()}
                >
                  保存我的时间
                </Button>
                <span className="sc-text-xs sc-dimmed" style={{ paddingBottom: 6 }}>
                  掩码将序列化为等长位图传输（当前{mask.length}槽位）
                </span>
              </div>
              <TimeSlotPainter
                room={room}
                mask={mask}
                onMaskChange={setMask}
                locked={finalized != null}
              />
            </div>
          </Glass>
        )}

        {activeTab === 'heat' && (
          <Glass variant="regular" className="sc-glass-card" style={{ borderRadius: 22 }}>
            <HeatmapBoard room={room} participants={participants} myNickname={myNickname} />
          </Glass>
        )}

        {activeTab === 'agent' && (
          <AgentDecisionDeck
            room={room}
            participants={participants}
            isOwner={isOwner}
            finalizedJson={room.finalizedSlot}
            onFinalize={(w) => void handleFinalize(w)}
            finalizing={finalizing}
          />
        )}
      </div>

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="定案完成"
        closeButton
        snapPoints={[0.6, 0.9]}
      >
        <div style={{ padding: '4px 20px 24px' }}>
          {finalized ? (
            <div className="sc-stack">
              <div className="sc-text-sm sc-dimmed">
                房间「{room.title}」已锁定，以下为派发入口：
              </div>
              <FinalizedPanel room={room} slot={finalized} participants={participants} inviteLink={inviteLink} />
              <div className="sc-divider">后续</div>
              <div className="sc-text-xs sc-dimmed">
                共{daysOf(room)}天窗口·{participants.length}位参与者完成涂抹；定案数据持久化于房间记录，可随时回看。
              </div>
            </div>
          ) : (
            <div className="sc-text-sm sc-dimmed">暂无定案数据</div>
          )}
        </div>
      </Sheet>
    </div>
  )
}
