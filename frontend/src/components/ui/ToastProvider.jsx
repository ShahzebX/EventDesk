import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert } from './Alert.jsx'
import { ToastContext } from './toastContext.js'

const DEFAULT_DURATION_MS = 4500

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const push = useCallback(
    ({ tone = 'info', title = '', message, duration = DEFAULT_DURATION_MS }) => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`

      setToasts((prev) => [...prev.slice(-3), { id, tone, title, message }])

      if (duration > 0) {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id)
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }, duration)
        timersRef.current.set(id, timer)
      }

      return id
    },
    [],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer)
      }
      timers.clear()
    }
  }, [])

  const value = useMemo(
    () => ({
      push,
      dismiss,
      info: (message, opts = {}) => push({ ...opts, tone: 'info', message }),
      success: (message, opts = {}) =>
        push({ ...opts, tone: 'success', message }),
      warning: (message, opts = {}) =>
        push({ ...opts, tone: 'warning', message }),
      error: (message, opts = {}) => push({ ...opts, tone: 'danger', message }),
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="ed-toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((item) => (
          <Alert
            key={item.id}
            tone={item.tone}
            title={item.title}
            onDismiss={() => dismiss(item.id)}
            className="ed-toast"
            role={item.tone === 'danger' ? 'alert' : 'status'}
          >
            {item.message}
          </Alert>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
