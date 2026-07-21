import { useState, useCallback } from 'react'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastData {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

interface ToastOptions {
  title: string
  description?: string
  variant: ToastVariant
}

let globalAddToast: ((options: ToastOptions) => void) | null = null

export function registerToastHandler(handler: (options: ToastOptions) => void) {
  globalAddToast = handler
}

export function toast(options: ToastOptions) {
  if (globalAddToast) {
    globalAddToast(options)
  }
}

export function useToastState() {
  const [toasts, setToasts] = useState<ToastData[]>([])

  const addToast = useCallback((options: ToastOptions) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setToasts((prev) => {
      const next = [...prev, { id, ...options }]
      // Keep at most 3 visible toasts
      return next.slice(-3)
    })
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return { toasts, addToast, removeToast }
}
