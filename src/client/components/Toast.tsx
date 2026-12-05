// Liquid Glass 顶部轻提示系统（替代 @mantine/notifications）
import { useEffect, useState } from 'react'
import { Glass } from 'glisse'
import { IconAlertCircle, IconCheck, IconInfoCircle, IconX } from '@tabler/icons-react'

export type ToastTone = 'brand' | 'danger' | 'neutral'

export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

type Listener = (items: ToastItem[]) => void

const listeners = new Set<Listener>()
let items: ToastItem[] = []
let nextId = 1

function emit() {
  for (const fn of listeners) fn(items)
}

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id)
  emit()
}

export const toast = {
  show(opts: { message: string; tone?: ToastTone; duration?: number }) {
    const id = nextId++
    const tone = opts.tone ?? 'neutral'
    items = [...items.slice(-3), { id, message: opts.message, tone }]
    emit()
    window.setTimeout(() => dismiss(id), opts.duration ?? 3600)
  },
}

const TONE_TINT: Record<ToastTone, string | undefined> = {
  brand: 'rgba(221, 170, 204, 0.18)',
  danger: 'rgba(239, 68, 68, 0.2)',
  neutral: undefined,
}

export function ToastViewport() {
  const [list, setList] = useState<ToastItem[]>(items)

  useEffect(() => {
    listeners.add(setList)
    return () => {
      listeners.delete(setList)
    }
  }, [])

  if (list.length === 0) return null

  return (
    <div className="sc-toast-viewport" role="status" aria-live="polite">
      {list.map((item) => (
        <Glass
          key={item.id}
          variant="regular"
          tint={TONE_TINT[item.tone]}
          className="sc-toast-item"
          style={{ borderRadius: 20 }}
        >
          <span className={`sc-toast-icon sc-toast-icon--${item.tone}`} aria-hidden="true">
            {item.tone === 'danger' ? (
              <IconAlertCircle size={17} />
            ) : item.tone === 'brand' ? (
              <IconCheck size={17} />
            ) : (
              <IconInfoCircle size={17} />
            )}
          </span>
          <span className="sc-toast-msg">{item.message}</span>
          <button
            type="button"
            className="sc-toast-close"
            aria-label="关闭提示"
            onClick={() => dismiss(item.id)}
          >
            <IconX size={14} />
          </button>
        </Glass>
      ))}
    </div>
  )
}
