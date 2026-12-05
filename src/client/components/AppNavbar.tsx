// 顶栏导航：Glisse Toolbar + 品牌标识、主题三态切换、账号菜单/登录态
import { Button, Menu, Toolbar } from 'glisse'
import {
  IconDeviceDesktop,
  IconLogin,
  IconLogout,
  IconMoonFilled,
  IconSunFilled,
  IconUserPlus,
} from '@tabler/icons-react'
import { useAuth } from '../auth/AuthContext'
import { APP_NAME } from '../config'
import { useThemeMode, type ColorMode } from '../theme'
import type { AuthMode } from './AuthModal'

/** 循环顺序：系统 → 深 → 浅 → 系统 */
const NEXT_MODE: Record<ColorMode, ColorMode> = { auto: 'dark', dark: 'light', light: 'auto' }

const MODE_META: Record<ColorMode, { label: string; icon: typeof IconSunFilled }> = {
  auto: { label: '跟随系统', icon: IconDeviceDesktop },
  dark: { label: '深色', icon: IconMoonFilled },
  light: { label: '浅色', icon: IconSunFilled },
}

interface AppNavbarProps {
  onOpenAuth: (mode: AuthMode) => void
  onNavigateHome: () => void
}

export function AppNavbar({ onOpenAuth, onNavigateHome }: AppNavbarProps) {
  const { user, logout } = useAuth()
  const { mode, setMode } = useThemeMode()

  const cycleMode = () => {
    setMode(NEXT_MODE[mode])
  }

  const meta = MODE_META[mode]
  const nextLabel = MODE_META[NEXT_MODE[mode]].label
  const ModeIcon = meta.icon

  const brandElement = (
    <a
      key="brand"
      href="#/"
      className="sc-brand-pill"
      onClick={(e) => {
        e.preventDefault()
        onNavigateHome()
      }}
    >
      <span className="sc-brand-logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3.5 2" />
        </svg>
      </span>
      <span>
        <div className="sc-brand-name">{APP_NAME}</div>
        <div className="sc-brand-tagline">群体日程自协同决策智能体</div>
      </span>
    </a>
  )

  const authControls = user ? (
    <div key="user-menu" className="sc-row sc-row--nowrap" style={{ gap: 6 }}>
      <span className="sc-hide-mobile sc-text-sm sc-fw-600 sc-truncate" style={{ maxWidth: 110 }}>
        {user.username}
      </span>
      <Menu
        aria-label={`账号菜单（${user.username}）`}
        icon={
          <span className="sc-avatar-badge" aria-hidden="true">
            {user.username.slice(0, 1).toUpperCase()}
          </span>
        }
        items={[
          { label: user.username, disabled: true },
          'separator',
          { label: '退出登录', icon: <IconLogout />, destructive: true, onSelect: logout },
        ]}
      />
    </div>
  ) : (
    <div key="auth-actions" className="sc-row sc-row--nowrap" style={{ gap: 6 }}>
      <span className="sc-show-mobile" style={{ gap: 6 }}>
        <Button icon={<IconLogin />} aria-label="登录" onClick={() => onOpenAuth('login')} />
        <Button variant="filled" icon={<IconUserPlus />} aria-label="注册" onClick={() => onOpenAuth('register')} />
      </span>
      <span className="sc-hide-mobile" style={{ gap: 6 }}>
        <Button onClick={() => onOpenAuth('login')}>登录</Button>
        <Button variant="filled" onClick={() => onOpenAuth('register')}>
          注册
        </Button>
      </span>
    </div>
  )

  return (
    <Toolbar
      aria-label="主导航"
      className="sc-navbar-toolbar"
      items={[
        brandElement,
        'spacer',
        [
          {
            label: `当前：${meta.label}（点击切换为${nextLabel}）`,
            icon: <ModeIcon />,
            onSelect: cycleMode,
          },
        ],
        authControls,
      ]}
    />
  )
}
