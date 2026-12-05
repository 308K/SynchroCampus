// 首页：演示模式 / 创建 / 加入协同房间，我的房间列表（Glisse Glass + Button + Input）
import { useEffect, useState } from 'react'
import { Button, Glass, Input } from 'glisse'
import {
  IconArrowRight,
  IconCheck,
  IconCopy,
  IconDoorEnter,
  IconFlask,
  IconGridDots,
  IconPalette,
  IconSparkles,
} from '@tabler/icons-react'
import { HERO_TITLE_DARK, HERO_TITLE_LIGHT, useThemeMode } from '../theme'
import { api, unwrap, ApiError, tokenStore } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useAuthUI } from '../auth/AuthUIContext'
import { RoomConfigForm } from '../components/RoomConfigForm'
import { toast } from '../components/Toast'
import { DEMO_ROOM_ID, DEMO_TOKEN, DEMO_USER_ID, DEMO_USERNAME, loadDemoRoom } from '../lib/demo'
import { copyText } from '../lib/notice'
import { parseFinalized, type RoomDTO } from '../lib/room'
import { Temporal, dateRange, fmtDateFull } from '../lib/temporal'

interface HomePageProps {
  navigate: (to: string) => void
}

interface MyRoom extends RoomDTO {
  participantCount: number
}

const FEATURES = [
  { icon: IconGridDots, title: '2D时空涂抹', desc: '拖拽标记忙碌/空闲/勉强三态偏好' },
  { icon: IconPalette, title: 'OKLCH热力图', desc: '知觉均匀的群体空闲度透视' },
  { icon: IconSparkles, title: '端侧毫秒决策', desc: '启发式约束规划求解最优时段' },
]

function extractRoomCode(input: string): string | null {
  const trimmed = input.trim()
  if (/^[A-Za-z0-9_-]{4,32}$/.test(trimmed)) return trimmed
  const m = trimmed.match(/room\/([A-Za-z0-9_-]{4,32})/)
  return m ? m[1] : null
}

export function HomePage({ navigate }: HomePageProps) {
  const { user, ready, adoptSession } = useAuth()
  const { openAuth } = useAuthUI()
  const { resolvedScheme } = useThemeMode()
  const [rooms, setRooms] = useState<MyRoom[]>([])
  const [joinCode, setJoinCode] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      setRooms([])
      setLoaded(true)
      return
    }
    // 演示会话：房间列表端侧直读，零后端参与
    if (user.id === DEMO_USER_ID) {
      const d = loadDemoRoom(user.id)
      setRooms([{ ...d.room, participantCount: d.participants.length }])
      setLoaded(true)
      return
    }
    let cancelled = false
    const load = async () => {
      setLoaded(false)
      try {
        const data = await unwrap(await api.rooms.get())
        if (!cancelled) setRooms(data.rooms as MyRoom[])
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          tokenStore.clear()
          setRooms([])
        } else {
          toast.show({ tone: 'danger', message: '房间列表加载失败' })
        }
      } finally {
        if (!cancelled) setLoaded(true)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user])

  const handleJoin = () => {
    const code = extractRoomCode(joinCode)
    if (!code) {
      toast.show({ tone: 'danger', message: '请输入6–8位房间短码或完整邀请链接。' })
      return
    }
    navigate(`/room/${code}`)
  }

  const handleDemo = () => {
    adoptSession(DEMO_TOKEN, { id: DEMO_USER_ID, username: DEMO_USERNAME })
    toast.show({ tone: 'brand', message: '已进入演示模式，示例数据加载完成' })
    navigate(`/room/${DEMO_ROOM_ID}`)
  }

  const handleCopyInvite = async (roomId: string) => {
    const ok = await copyText(`${window.location.origin}/#/room/${roomId}`)
    if (ok) {
      setCopiedId(roomId)
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === roomId ? null : cur))
      }, 2000)
    }
  }

  return (
    <div className="sc-container sc-stack sc-stack--lg">
      <div className="sc-stack sc-stack--sm" style={{ marginTop: 8 }}>
        <header>
          <h1
            className="sc-hero-title"
            style={{ color: resolvedScheme === 'dark' ? HERO_TITLE_DARK : HERO_TITLE_LIGHT }}
          >
            序时
          </h1>
          <div className="sc-hero-title">SynchroCampus</div>
        </header>
        <p className="sc-lead">
          序时以离散时空碰撞与启发式约束规划替代群内接龙与课表导入：成员在2D时间矩阵上涂抹偏好，智能体在端侧毫秒级求解Top-K最优排程，一键定案并派发系统日历。
        </p>
        <div className="sc-row">
          <Button variant="filled" size="lg" icon={<IconFlask />} onClick={handleDemo}>
            进入演示模式
          </Button>
          <span className="sc-text-xs sc-dimmed" style={{ maxWidth: 420 }}>
            免注册载入示例房间与6位模拟成员的全周冲突数据，完整体验涂抹→热力图→决策→定案闭环
          </span>
        </div>
        <div className="sc-grid-3" style={{ marginTop: 6 }}>
          {FEATURES.map((f) => (
            <Glass key={f.title} variant="regular" className="sc-glass-card--compact" style={{ borderRadius: 18 }}>
              <div className="sc-row sc-row--nowrap" style={{ alignItems: 'flex-start' }}>
                <span className="sc-feature-icon" aria-hidden="true">
                  <f.icon size={18} />
                </span>
                <div>
                  <div className="sc-text-sm sc-fw-600">{f.title}</div>
                  <div className="sc-text-xs sc-dimmed">{f.desc}</div>
                </div>
              </div>
            </Glass>
          ))}
        </div>
      </div>

      <div className="sc-divider">发起或加入协同</div>

      <div className="sc-grid-2">
        <Glass variant="regular" className="sc-glass-card" style={{ borderRadius: 24 }}>
          <div className="sc-stack sc-stack--sm">
            <div className="sc-row sc-row--between">
              <h2 className="sc-heading">创建协同房间</h2>
              {!user && (
                <Button size="sm" onClick={() => openAuth('register')}>
                  登录后创建
                </Button>
              )}
            </div>
            {user ? (
              <RoomConfigForm onCreated={(room) => navigate(`/room/${room.id}`)} />
            ) : (
              <div className="sc-alert sc-alert--brand">
                创建房间需要一个极简账号（仅用户名+密码，注册经Turnstile人机验证）。{ready ? '' : '（会话恢复中…）'}
              </div>
            )}
          </div>
        </Glass>

        <Glass variant="regular" className="sc-glass-card" style={{ borderRadius: 24 }}>
          <div className="sc-stack sc-stack--sm">
            <h2 className="sc-heading">加入房间</h2>
            <div className="sc-text-xs sc-dimmed">
              粘贴邀请链接或输入短码；成员无需注册即可涂抹时间
            </div>
            <Input
              aria-label="房间短码或邀请链接"
              placeholder="如Ab3xK9aQ或完整链接"
              value={joinCode}
              onValueChange={setJoinCode}
              clearable
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) handleJoin()
              }}
              trailing={
                <Button
                  size="sm"
                  variant="filled"
                  icon={<IconArrowRight />}
                  aria-label="进入房间"
                  onClick={handleJoin}
                  disabled={!joinCode.trim()}
                />
              }
            />
          </div>
        </Glass>
      </div>

      {user && (
        <>
          <div className="sc-divider">我的房间（{loaded ? rooms.length : '…'}）</div>
          {rooms.length === 0 ? (
            <Glass variant="regular" className="sc-glass-card--compact" style={{ borderRadius: 18 }}>
              <div className="sc-row">
                <IconFlask size={16} style={{ color: 'var(--sc-dimmed)', flexShrink: 0 }} />
                <span className="sc-text-sm sc-dimmed">
                  还没有房间。创建一个，或进入演示模式体验多方碰撞决策全流程。
                </span>
              </div>
            </Glass>
          ) : (
            <div className="sc-grid-3">
              {rooms.map((r) => {
                const finalized = parseFinalized(r.finalizedSlot)
                const start = Temporal.PlainDate.from(r.startDate)
                const end = Temporal.PlainDate.from(r.endDate)
                const copied = copiedId === r.id
                return (
                  <Glass key={r.id} variant="regular" className="sc-glass-card" style={{ borderRadius: 22 }}>
                    <div className="sc-stack sc-stack--sm" style={{ height: '100%' }}>
                      <div className="sc-row sc-row--between sc-row--nowrap">
                        <span className="sc-fw-700 sc-truncate">{r.title}</span>
                        <span className={`sc-badge ${finalized ? 'sc-badge--brand' : 'sc-badge--green'}`}>
                          {finalized ? '已定案' : '进行中'}
                        </span>
                      </div>
                      <div className="sc-row sc-text-xs sc-dimmed" style={{ gap: 8 }}>
                        <span>
                          {fmtDateFull(start)}~{fmtDateFull(end)}
                        </span>
                        <span>{dateRange(r.startDate, r.endDate).length}天</span>
                      </div>
                      <div className="sc-row sc-text-xs sc-dimmed" style={{ gap: 8 }}>
                        <span>
                          每日{r.startHour}:00–{r.endHour}:00
                        </span>
                        <span>{r.durationMinutes}分钟</span>
                        <span>{r.participantCount}人已提交</span>
                      </div>
                      <div className="sc-row sc-row--between" style={{ marginTop: 'auto', paddingTop: 4 }}>
                        <Button
                          size="sm"
                          icon={copied ? <IconCheck /> : <IconCopy />}
                          onClick={() => void handleCopyInvite(r.id)}
                        >
                          {copied ? '已复制' : '复制邀请'}
                        </Button>
                        <Button
                          size="sm"
                          variant="filled"
                          icon={<IconDoorEnter />}
                          onClick={() => navigate(`/room/${r.id}`)}
                        >
                          打开
                        </Button>
                      </div>
                    </div>
                  </Glass>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
