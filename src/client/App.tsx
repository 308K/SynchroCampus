// 应用外壳：Liquid Glass 环境光晕背景 + 悬浮 Toolbar + ScrollArea 路由分发
import { useCallback, useState } from 'react'
import { ScrollArea } from 'glisse'
import { AuthProvider } from './auth/AuthContext'
import { AuthUIProvider } from './auth/AuthUIContext'
import { AppNavbar } from './components/AppNavbar'
import { AuthModal, type AuthMode } from './components/AuthModal'
import { HomePage } from './pages/HomePage'
import { RoomPage } from './pages/RoomPage'
import { useHashRoute } from './hooks/useHashRoute'

function Shell() {
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [authOpen, setAuthOpen] = useState(false)
  const { path, navigate } = useHashRoute()

  const openAuth = useCallback((mode: AuthMode = 'login') => {
    setAuthMode(mode)
    setAuthOpen(true)
  }, [])

  const roomMatch = path.match(/^\/room\/([A-Za-z0-9_-]+)/)

  return (
    <AuthUIProvider onOpen={openAuth}>
      <div className="sc-backdrop" data-glisse-backdrop="" aria-hidden="true" />
      <div className="sc-app-shell">
        <header className="sc-navbar-wrap">
          <AppNavbar onOpenAuth={openAuth} onNavigateHome={() => navigate('/')} />
        </header>
        <ScrollArea bar={80} className="sc-scroll-area">
          <main className="sc-main">
            {roomMatch ? (
              <RoomPage key={roomMatch[1]} id={roomMatch[1]} navigate={navigate} />
            ) : (
              <HomePage navigate={navigate} />
            )}
          </main>
        </ScrollArea>
      </div>
      <AuthModal opened={authOpen} onClose={() => setAuthOpen(false)} initialMode={authMode} />
    </AuthUIProvider>
  )
}

export function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}
