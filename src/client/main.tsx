import React from 'react'
import { createRoot } from 'react-dom/client'
import 'glisse/styles.css'
import './index.css'
import { App } from './App'
import { ThemeProvider } from './theme'
import { ToastViewport } from './components/Toast'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastViewport />
      <App />
    </ThemeProvider>
  </React.StrictMode>,
)

// PWA：仅在部署域名上注册 Service Worker（localhost 开发/预览不注册，避免缓存干扰热更新）
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* 离线能力降级：注册失败不影响主流程 */
    })
  })
}
