// 登录 / 注册弹窗：Glisse Modal + SegmentedControl + Input + Cloudflare Turnstile
import { useEffect, useState, type FormEvent } from 'react'
import { Button, Input, Modal, SegmentedControl } from 'glisse'
import { IconEye, IconEyeOff, IconInfoCircle } from '@tabler/icons-react'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../api/client'
import { TURNSTILE_ACTIONS } from '../config'
import { toast } from './Toast'
import { TurnstileWidget, type TurnstileHandle } from './TurnstileWidget'

export type AuthMode = 'login' | 'register'

interface AuthModalProps {
  opened: boolean
  onClose: () => void
  initialMode?: AuthMode
}

export function AuthModal({ opened, onClose, initialMode = 'login' }: AuthModalProps) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [token, setToken] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [turnstileRef, setTurnstileRef] = useState<TurnstileHandle | null>(null)

  useEffect(() => {
    if (!opened) return
    setMode(initialMode)
    setError(null)
    setToken('')
    setShowPassword(false)
    setSubmitting(false)
  }, [opened, initialMode])

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setError(null)
    setToken('')
  }

  const handleSubmit = async () => {
    if (!token) {
      setError('请先完成人机验证。')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      if (mode === 'login') await login(username.trim(), password, token)
      else await register(username.trim(), password, token)
      toast.show({
        tone: 'brand',
        message: mode === 'login' ? `欢迎回来，${username.trim()}` : `注册成功，欢迎加入序时，${username.trim()}`,
      })
      setUsername('')
      setPassword('')
      setToken('')
      onClose()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '网络异常，请稍后重试。'
      setError(message)
      toast.show({ tone: 'danger', message })
    } finally {
      turnstileRef?.reset()
      setToken('')
      setSubmitting(false)
    }
  }

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void handleSubmit()
  }

  return (
    <Modal
      open={opened}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <Modal.Header>
        <Modal.Title>{mode === 'login' ? '登录序时' : '注册序时'}</Modal.Title>
        <Modal.Close />
      </Modal.Header>
      <form onSubmit={handleFormSubmit}>
        <Modal.Body>
          <div className="sc-stack">
            <SegmentedControl
              aria-label="认证模式"
              value={mode}
              onValueChange={(v) => switchMode(v as AuthMode)}
              items={[
                { value: 'login', label: '登录' },
                { value: 'register', label: '注册' },
              ]}
              style={{ width: '100%' }}
            />
            <div className="sc-field">
              <label className="sc-label" htmlFor="sc-auth-username">
                用户名
              </label>
              <Input
                id="sc-auth-username"
                placeholder="3–20个字符"
                name="username"
                autoComplete="username"
                spellCheck={false}
                required
                value={username}
                onValueChange={setUsername}
                maxLength={20}
              />
            </div>
            <div className="sc-field">
              <label className="sc-label" htmlFor="sc-auth-password">
                密码
              </label>
              <Input
                id="sc-auth-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={mode === 'register' ? '至少6位' : '你的密码'}
                name="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                value={password}
                onValueChange={setPassword}
                maxLength={32}
                trailing={
                  <Button
                    size="sm"
                    icon={showPassword ? <IconEyeOff /> : <IconEye />}
                    aria-label={showPassword ? '隐藏密码' : '显示密码'}
                    onClick={() => setShowPassword((v) => !v)}
                  />
                }
              />
            </div>
            <TurnstileWidget
              key={mode}
              action={mode === 'login' ? TURNSTILE_ACTIONS.login : TURNSTILE_ACTIONS.register}
              onToken={setToken}
              ref={setTurnstileRef}
            />
            {error && (
              <div className="sc-alert sc-alert--danger" role="alert">
                <IconInfoCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Modal.Close>取消</Modal.Close>
          <Button
            type="submit"
            variant="filled"
            loading={submitting}
            disabled={!token || !username || !password}
          >
            {mode === 'login' ? '登录并继续' : '创建账户'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}
